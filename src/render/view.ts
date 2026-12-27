import * as THREE from 'three';
import type { V3 } from '../kernel/math.ts';
import { copies, copyKey } from '../doc/copies.ts';
import type { Pose } from '../doc/anim.ts';
import { type Obj, dress } from '../doc/types.ts';
import type { Runtime } from '../runtime/client.ts';
import { type Cooked, type Packed, digest } from '../runtime/pack.ts';
import type { MatSpec } from '../material/spec.ts';
import { type Asset, Assets, QUALITY, type Quality } from './assets.ts';
import { type CamState, OrbitCam, applyCam, frame } from './camera.ts';
import { type Accum, type EnvState, type Mode, Stage, lit } from './stage.ts';
import { surface } from './surface.ts';
import { FxScene, type Live } from '../fx/render.ts';

export interface Bank {
  meshes: Map<string, Packed>;
  blobs: Map<string, Float32Array>;
}
/** até uns 400 vértices, o bastante para enquadrar antes de a malha ficar pronta */
function sample(P: Float32Array): Float32Array {
  const k = P.length / 3,
    st = Math.max(1, Math.floor(k / 400)),
    o = new Float32Array(3 * Math.ceil(k / st));
  for (let i = 0, j = 0; i < k; i += st) for (let c = 0; c < 3; c++) o[j++] = P[3 * i + c];
  return o;
}
interface Node {
  o: Obj;
  g: THREE.Group;
  m: THREE.Mesh | THREE.InstancedMesh | null;
  /** peça provisória, no lugar da verdadeira enquanto se esculpe ou pinta */ own?: THREE.Mesh | null;
  a: Asset | null;
  next: Asset | null;
  seq: number;
  pts: Float32Array | null;
  /** cópias, já contando grupos repetidos por cima */ inst: Float32Array | null;
  ck: string;
}
export interface ShotView {
  az: number;
  el: number;
  label?: string;
  only?: string[];
  focus?: string[];
  dist?: number;
  fov?: number;
  margin?: number;
  target?: V3;
  /** recorte do quadro no plano do alvo, em metros a partir dele: esquerda, baixo, direita, alto */ crop?: [
    number,
    number,
    number,
    number,
  ];
  /** pose de animação desta vista */ pose?: Map<string, Pose> | null;
  /** efeitos desta vista, cada um no seu instante; sem isto valem os que estão na janela */ fx?: Live[];
  /** efeitos que também precisam caber no quadro */ hug?: Live[];
}
export interface ShotOpts {
  w: number;
  h: number;
  samples?: number;
  /** tempo máximo por vista: aparelhos lentos param antes de completar as amostras */
  ms?: number;
  mode?: Mode;
  alpha?: boolean;
  cam?: Partial<CamState>;
  /** segundos de obturador aberto para os efeitos: borra o que corre */ shutter?: number;
  /** ambiente só desta sessão de fotos */ env?: Partial<EnvState>;
}
const plain: MatSpec = { layers: [{ glsl: 's.color=$c; s.rough=0.55;', p: { c: '#cbc6bb' }, label: 'Base' }], phys: {} };
const D = Math.PI / 180;

/** Janela 3D: mantém a cena em dia com o documento, desenha e responde a toques. */
export class View {
  canvas: HTMLCanvasElement;
  r: THREE.WebGLRenderer;
  stage: Stage;
  assets: Assets;
  cam: OrbitCam;
  rt: Runtime;
  nodes = new Map<string, Node>();
  fx: FxScene;
  /** onde ficam as peças da cena; some quando a malha de jogo está à mostra */ private home0 = new THREE.Group();
  /** malha de jogo no lugar da cena detalhada */ game: THREE.Object3D | null = null;
  bank!: Bank;
  sel: string[] = [];
  maxN = 96;
  overlay = new THREE.Scene();
  dead = false;
  /** texturas que não podem sair da memória (usadas por uma sessão de pincel) */ hold = new Set<string>();
  onPick: (id: string | null, e: PointerEvent) => void = () => {};
  onStatus: (s: { cooking: number; baking: [number, number] | null; samples: number; errors: string[] }) => void = () => {};
  /** desenho extra por cima (alças) */ onOverlay: ((cam: THREE.Camera) => void) | null = null;
  status = { cooking: 0, baking: null as [number, number] | null, samples: 0, errors: [] as string[] };
  private A: Accum | null = null;
  private live: THREE.WebGLRenderTarget | null = null;
  private maskRT: THREE.WebGLRenderTarget | null = null;
  private maskKey = '';
  private raf = 0;
  private dirty = true;
  private still = 0;
  private q = 1;
  private lastT = 0;
  private w = 0;
  private h = 0;
  private paused = 0;
  private seq = 0;
  private baking: Promise<void> = Promise.resolve();
  private epoch = 0;
  private pickRT = new THREE.WebGLRenderTarget(1, 1);
  private msaa: number;
  constructor(
    canvas: HTMLCanvasElement,
    rt: Runtime,
    o: { quality?: Quality; lights?: number; shadow?: number; samples?: number; loop?: boolean } = {},
  ) {
    this.canvas = canvas;
    this.rt = rt;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
    this.stage = new Stage(this.r, { lights: o.lights ?? 4, shadow: o.shadow ?? 2048 });
    this.home0.userData.top = true;
    this.stage.root.add(this.home0);
    this.assets = new Assets(this.r, this.stage.U, o.quality ?? QUALITY.alta);
    this.fx = new FxScene(this.stage, {
      nodes: this.nodes,
      mesh: (k) => this.bank?.meshes.get(k),
      solid: (color) => surface({ layers: [], phys: {} }, this.stage.U, 0.03, 1, color),
    });
    this.stage.scene.add(this.fx.group);
    this.stage.fx = this.fx;
    this.cam = new OrbitCam(canvas);
    this.maxN = o.samples ?? 96;
    this.msaa = 4;
    this.assets.onChange = () => {
      this.swap();
      this.invalidate();
    };
    this.assets.onProgress = (d, t) => {
      this.status.baking = d < t ? [d, t] : null;
      this.emit();
    };
    this.cam.onChange = () => this.invalidate(true);
    this.cam.onTap = (e) => {
      const p = this.pick(e.clientX, e.clientY);
      this.onPick(p, e);
    };
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.dead = true;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.dead = false;
      this.reset();
    });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.resize()).observe(canvas.parentElement ?? canvas);
    this.resize();
    if (o.loop !== false) this.tick(0);
  }
  private emit() {
    this.onStatus({ ...this.status });
  }
  resize() {
    const p = this.canvas.parentElement ?? this.canvas,
      w = Math.max(2, p.clientWidth),
      h = Math.max(2, p.clientHeight),
      pr = Math.min(window.devicePixelRatio || 1, 2),
      W = Math.round(w * pr),
      H = Math.round(h * pr);
    if (W === this.w && H === this.h) return;
    this.w = W;
    this.h = H;
    this.r.setPixelRatio(1);
    this.r.setSize(W, H, false);
    this.A?.dispose();
    this.A = null;
    this.live?.dispose();
    this.live = null;
    if (this.home && this.home.at === JSON.stringify(this.cam.state)) this.focus(this.home.ids, this.home.o);
    this.maskRT?.dispose();
    this.maskRT = null;
    this.maskKey = '';
    this.invalidate();
  }
  /** pede novo desenho; moving = a câmera ou as peças estão em movimento */
  invalidate(moving = false) {
    this.dirty = true;
    if (moving) this.still = performance.now();
    this.maskKey = '';
  }
  setEnv(e: Partial<EnvState>) {
    this.stage.setEnv(e);
    if (e.floor !== undefined) this.stage.fit();
    this.invalidate();
  }
  setMode(m: Mode) {
    this.stage.mode = m;
    this.wires(m === 'malha');
    this.invalidate();
  }
  select(ids: string[]) {
    this.sel = ids;
    this.maskKey = '';
    this.dirty = this.dirty || !this.A || this.A.n >= this.maxN;
  }

  /* ---------- cena ---------- */
  /** cumprida quando todas as malhas da última cena já estão na janela, antes das texturas */
  cooked: Promise<void> = Promise.resolve();
  /** iguala a janela à lista de peças; resolve quando as texturas finais estiverem prontas */
  async sync(objs: Obj[], bank: Bank, o: { bake?: boolean } = {}): Promise<void> {
    this.bank = bank;
    const seq = ++this.seq,
      seen = new Set<string>(),
      jobs: Promise<void>[] = [];
    const E = this.status,
      by = new Map(objs.map((q) => [q.id, q])),
      get = (id: string) => by.get(id),
      blob = (id: string) => bank.blobs.get(id);
    E.errors = [];
    for (const b of objs) {
      seen.add(b.id);
      let n = this.nodes.get(b.id);
      if (!n) {
        n = { o: b, g: new THREE.Group(), m: null, a: null, next: null, seq, pts: null, inst: null, ck: '-' };
        n.g.name = b.id;
        n.g.matrixAutoUpdate = false;
        this.nodes.set(b.id, n);
      }
      const old = n.o,
        fresh = n.seq === seq;
      n.o = b;
      n.seq = seq;
      this.place(n);
      n.g.visible = !b.hidden && (this.pose?.get(b.id)?.show ?? true);
      if (!b.mesh) {
        if (n.m) {
          n.g.remove(n.m);
          n.m = null;
        }
        n.a = n.next = null;
        continue;
      }
      const ck = copyKey(get, b),
        moved = ck !== n.ck;
      if (moved) {
        n.ck = ck;
        n.inst = copies(get, blob, b);
      }
      if (!fresh && old.mesh === b.mesh && old.mats === b.mats && !moved && old.paint === b.paint && n.a) continue;
      const p = bank.meshes.get(b.mesh);
      if (!p) {
        E.errors.push(`${b.id}: malha perdida`);
        continue;
      }
      n.pts = sample(p.P);
      E.cooking++;
      jobs.push(
        this.rt
          .cook(b.mesh, p)
          .then((c) => {
            if (n!.o === b) this.attach(n!, c);
          })
          .catch((e) => {
            if (e?.name !== 'AbortError') E.errors.push(`${b.id}: ${e.message ?? e}`);
          })
          .finally(() => {
            E.cooking--;
            this.emit();
          }),
      );
    }
    for (const [k, n] of this.nodes)
      if (!seen.has(k)) {
        n.g.removeFromParent();
        this.nodes.delete(k);
      }
    for (const n of this.nodes.values()) {
      const p = n.o.parent ? this.nodes.get(n.o.parent)?.g : null,
        to = p ?? this.home0;
      if (n.g.parent !== to) to.add(n.g);
    }
    for (const n of this.nodes.values()) if (n.o.skin) this.link(n);
    this.fx.touch(true);
    this.emit();
    this.invalidate();
    this.cooked = Promise.all(jobs).then(() => {});
    if (jobs.length) await this.cooked;
    if (seq !== this.seq) return this.baking;
    this.refit();
    if (o.bake !== false) await this.bake();
  }
  private pose: Map<string, Pose> | null = null;
  /** desloca as peças animadas a partir do repouso; null devolve tudo ao lugar */
  setPose(p: Map<string, Pose> | null) {
    // no meio de uma foto a animação da janela espera
    if (this.paused) this.later.pose = p;
    else this.posed(p);
  }
  private later: { pose?: Map<string, Pose> | null; fx?: Live[] } = {};
  private posed(p: Map<string, Pose> | null) {
    const ids = new Set([...(this.pose?.keys() ?? []), ...(p?.keys() ?? [])]);
    this.pose = p;
    this.fx.touch();
    for (const k of ids) {
      const n = this.nodes.get(k);
      if (!n) continue;
      this.place(n);
      n.g.visible = !n.o.hidden && (p?.get(k)?.show ?? true);
    }
    if (ids.size) this.invalidate(true);
  }
  /** efeitos que aparecem na janela, cada um no seu instante; running = estão correndo */
  setFx(list: Live[], running = false) {
    if (this.paused) {
      this.later.fx = list;
      return;
    }
    if (!list.length && !this.fx.busy) return;
    this.fx.set(list);
    this.invalidate(running);
  }
  private place(n: Node) {
    const { at, rot, scale } = n.o,
      p = this.pose?.get(n.o.id);
    if (p) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * D, rot[1] * D, rot[2] * D, 'ZYX'));
      q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rot[0] * D, p.rot[1] * D, p.rot[2] * D, 'ZYX')));
      n.g.matrix.compose(new THREE.Vector3(at[0] + p.at[0], at[1] + p.at[1], at[2] + p.at[2]), q, new THREE.Vector3(...scale));
      n.g.matrixWorldNeedsUpdate = true;
      return;
    }
    n.g.matrix.compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * D, rot[1] * D, rot[2] * D, 'ZYX')),
      new THREE.Vector3(...scale),
    );
    n.g.matrixWorldNeedsUpdate = true;
  }
  /** move uma peça sem passar pelo documento (durante o arrasto) */
  nudge(id: string, at: V3, rot: V3, scale: V3) {
    const n = this.nodes.get(id);
    if (!n) return;
    n.o = { ...n.o, at, rot, scale };
    this.place(n);
    this.fx.touch();
    // dentro de um grupo repetido, mexer numa peça muda todas as cópias dela
    const get = (k: string) => this.nodes.get(k)?.o;
    for (const q of this.nodes.values()) {
      if (!q.inst || !q.o.parent) continue;
      const ck = copyKey(get, q.o);
      if (ck === q.ck) continue;
      q.ck = ck;
      q.inst = copies(get, (k) => this.bank.blobs.get(k), q.o);
      if (q.m instanceof THREE.InstancedMesh && q.inst && q.inst.length === q.m.instanceMatrix.array.length) {
        q.m.instanceMatrix.array.set(q.inst);
        q.m.instanceMatrix.needsUpdate = true;
      } else if (q.a) {
        q.next ??= q.a;
        this.show(q);
      }
    }
    this.invalidate(true);
  }
  /** liga a malha aos ossos: as peças que hoje têm aqueles nomes */
  private link(n: Node) {
    const M = n.m as THREE.SkinnedMesh | null,
      k = n.o.skin;
    if (!k || !M?.isSkinnedMesh) return;
    const L = k.joints.map((j) => (this.nodes.get(j)?.g ?? this.home0) as unknown as THREE.Bone),
      q = M.skeleton;
    if (q && q.bones.length === L.length && L.every((b, i) => q.bones[i] === b) && M.userData.bind === k.bind) return;
    q?.dispose();
    // as linhas da malha foram ligadas aos ossos antigos
    for (const w of M.children.filter((c) => c.userData.wire)) w.removeFromParent();
    M.userData.bind = k.bind;
    // cada matriz leva a malha direto para o espaço do osso, então a da malha é a identidade
    M.bind(
      new THREE.Skeleton(
        L,
        L.map((_, i) => new THREE.Matrix4().fromArray(k.bind, 16 * i)),
      ),
      new THREE.Matrix4(),
    );
    this.invalidate(true);
  }
  private attach(n: Node, c: Cooked) {
    const b = n.o,
      own = dress(
        c.groups.map((g) => g.name),
        b.mats,
      ),
      mats = c.groups.map((g) => own[g.name] ?? own['*'] ?? plain);
    n.g.updateWorldMatrix(true, false);
    const s = new THREE.Vector3().setFromMatrixScale(n.g.matrixWorld),
      sc = Math.max(s.x, s.y, s.z);
    let is = 1;
    if (n.inst) {
      is = 0;
      for (let i = 0; i < n.inst.length; i += 16) is = Math.max(is, Math.hypot(n.inst[i], n.inst[i + 1], n.inst[i + 2]));
    }
    const key = b.mesh + '|' + digest([JSON.stringify(mats), b.paint]),
      a = this.assets.ensure({ key, geo: c, mats, scale: sc * is, paintKey: b.paint });
    a.src.scale = Math.max(a.src.scale, sc * is);
    n.next = a;
    if (!n.a || a.tex || n.m === null) this.show(n);
  }
  /** coloca a versão mais nova da peça na cena */
  private show(n: Node) {
    const a = n.next;
    if (!a) return;
    n.a = a;
    n.next = null;
    const b = n.o,
      A = n.inst;
    if (n.m) {
      n.g.remove(n.m);
      (n.m as THREE.SkinnedMesh).skeleton?.dispose();
    }
    if (A) {
      const im = new THREE.InstancedMesh(a.geometry, a.materials, A.length / 16);
      im.instanceMatrix.array.set(A);
      im.instanceMatrix.needsUpdate = true;
      im.frustumCulled = false;
      n.m = im;
    } else if (b.skin && a.geometry.getAttribute('skinIndex')) {
      n.m = new THREE.SkinnedMesh(a.geometry, a.materials);
      // os limites mudam com a pose e recalcular custa mais do que desenhar
      n.m.frustumCulled = false;
      this.link(n);
    } else {
      n.m = new THREE.Mesh(a.geometry, a.materials);
    }
    const M = n.m,
      th = a.src.mats.some((m) => m.phys.transmission || m.phys.alpha === 'blend');
    M.castShadow = M.receiveShadow = true;
    M.userData.id = b.id;
    M.userData.thin = th;
    // adesivo e vidro pintado não fazem sombra: ela cairia na parede em que estão colados
    M.userData.density = a.src.mats.some((m) => m.phys.transmission) ? 0.3 : 0;
    if (A) (M as THREE.InstancedMesh).computeBoundingBox();
    if (n.own) M.visible = false;
    n.g.add(M);
    this.stage.thin = [...this.nodes.values()].filter((q) => q.m?.userData.thin).map((q) => q.m!);
    if (this.stage.mode === 'malha') this.wires(true);
  }
  stand(id: string, m: THREE.Mesh | null) {
    const n = this.nodes.get(id);
    if (!n) return;
    if (n.own) n.g.remove(n.own);
    n.own = m;
    if (m) {
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      Object.assign(m.userData, { ...n.m?.userData, id });
      n.g.add(m);
    }
    if (n.m) n.m.visible = !m;
    this.fx.touch();
    if (this.stage.mode === 'malha') this.wires(true);
    this.invalidate();
  }
  private swap() {
    for (const n of this.nodes.values()) if (n.next && (n.next.tex || n.next.error)) this.show(n);
    for (const n of this.nodes.values()) if (n.m && n.a && n.m.material !== n.a.materials) n.m.material = n.a.materials;
  }
  refit() {
    this.stage.fit();
    this.invalidate();
  }
  /** assa o que estiver velho; chamadas seguidas continuam de onde pararam */
  bake(): Promise<void> {
    const e = ++this.epoch;
    return (this.baking = (async () => {
      const keep = new Set<string>(this.hold);
      for (const n of this.nodes.values()) {
        if (n.a) keep.add(n.a.key);
        if (n.next) keep.add(n.next.key);
      }
      this.assets.prune(keep);
      const er = await this.assets.bake(this.stage.radius);
      if (e !== this.epoch) return;
      this.swap();
      this.status.baking = null;
      if (er.length) this.status.errors = [...new Set([...this.status.errors, ...er])];
      this.emit();
      this.invalidate();
    })());
  }
  /** espera só as malhas e para de assar: serve para olhar a forma sem demora */
  async shape(): Promise<void> {
    await this.cooked;
    this.assets.cancel();
    for (const n of this.nodes.values()) if (n.next) this.show(n);
    this.invalidate();
  }
  /** retoma as texturas que ficaram pela metade */
  async finish(): Promise<void> {
    if (this.assets.stale.length) await this.bake();
  }
  /** espera as texturas do que está na cena */
  async settle(): Promise<void> {
    await this.cooked;
    let b: Promise<void> | null = null;
    while (b !== this.baking) await (b = this.baking).catch(() => {});
  }
  /** mostra a malha de jogo no lugar da cena detalhada; null volta */
  showGame(g: THREE.Object3D | null) {
    if (g === this.game) return;
    this.game?.removeFromParent();
    this.game = g;
    this.home0.visible = !g;
    this.stage.thin = [];
    if (g) {
      this.stage.root.add(g);
      g.traverse((o) => o.userData.thin && this.stage.thin.push(o));
    } else this.stage.thin = [...this.nodes.values()].filter((q) => q.m?.userData.thin).map((q) => q.m!);
    if (this.stage.mode === 'malha') this.wires(true);
    this.refit();
  }
  setQuality(q: Quality) {
    this.assets.q = q;
    void this.bake();
  }
  private reset() {
    for (const a of this.assets.map.values()) {
      a.tex = null;
      a.ao = null;
      a.aoq = 0;
      a.baked = '';
    }
    this.fx.reset();
    this.stage.forget();
    this.stage.setEnv({});
    this.A?.dispose();
    this.A = null;
    void this.bake();
  }

  /* ---------- enquadramento ---------- */
  points(ids?: string[]): Float32Array {
    const out: number[] = [],
      v = new THREE.Vector3(),
      want = ids && new Set(ids);
    this.stage.root.updateMatrixWorld(true);
    const inSel = (n: Node) => {
      if (!want) return true;
      let q: Node | undefined = n;
      while (q) {
        if (want.has(q.o.id)) return true;
        q = q.o.parent ? this.nodes.get(q.o.parent) : undefined;
      }
      return false;
    };
    for (const n of this.nodes.values()) {
      if (!n.pts || !inSel(n) || !vis(n.g)) continue;
      const A = n.inst,
        m = new THREE.Matrix4();
      if (A) {
        const st = Math.max(1, Math.floor(A.length / 16 / 200));
        for (let k = 0; k < A.length / 16; k += st) {
          m.fromArray(A, 16 * k).premultiply(n.g.matrixWorld);
          for (let i = 0; i < n.pts.length; i += 60) {
            v.fromArray(n.pts, i).applyMatrix4(m);
            out.push(v.x, v.y, v.z);
          }
        }
      } else
        for (let i = 0; i < n.pts.length; i += 3) {
          v.fromArray(n.pts, i).applyMatrix4(n.g.matrixWorld);
          out.push(v.x, v.y, v.z);
        }
    }
    return Float32Array.from(out);
  }
  /** pontos das peças e, junto, até onde os efeitos vão. Uma bala que voa 30 metros não pode sumir com a arma: o alcance tem teto */
  private around(ids: string[] | undefined, hug?: Live[]): Float32Array {
    const P = this.points(ids);
    if (!hug?.length) return P;
    const Q = this.fx.reach(hug),
      b = new THREE.Box3().setFromArray(P.length ? P : Q),
      c = b.getCenter(new THREE.Vector3()),
      R = P.length ? 1.6 * Math.max(b.getSize(new THREE.Vector3()).length() / 2, 0.02) : Infinity,
      out = new Float32Array(P.length + Q.length);
    out.set(P);
    for (let i = 0; i < Q.length; i += 3) {
      const d = [Q[i] - c.x, Q[i + 1] - c.y, Q[i + 2] - c.z],
        k = Math.min(1, R / (Math.hypot(...d) || 1));
      out[P.length + i] = c.x + d[0] * k;
      out[P.length + i + 1] = c.y + d[1] * k;
      out[P.length + i + 2] = c.z + d[2] * k;
    }
    return out;
  }
  /** pad: faixa de baixo coberta pela interface, em pixels; hug: efeitos que também precisam caber */
  focus(ids?: string[], o: Partial<CamState> & { fit?: number; now?: boolean; pad?: number; hug?: Live[] } = {}) {
    const s = this.cam.state,
      { fit, now, pad = 0, hug, ...c } = o,
      az = c.az ?? s.az,
      el = c.el ?? s.el,
      fov = c.fov ?? s.fov,
      f = frame(
        this.around(ids, hug),
        az,
        el,
        fov,
        this.w / this.h,
        1.14 * (fit ?? 1),
        Math.min(0.6, pad / (this.canvas.parentElement ?? this.canvas).clientHeight),
      );
    this.cam.set(
      { az, el, fov, target: c.target ?? f.target, dist: c.dist ?? f.dist, blur: c.blur ?? s.blur, focus: c.focus ?? s.focus },
      now,
    );
    this.home = { ids, o: { ...o, now: true }, at: JSON.stringify(this.cam.state) };
    this.invalidate(true);
  }
  /** último enquadramento: refeito quando a janela muda de tamanho e a pessoa ainda não girou */
  private home: { ids?: string[]; o: Parameters<View['focus']>[1]; at: string } | null = null;

  /* ---------- laço de desenho ---------- */
  private lens(c: CamState) {
    return c.blur ? { aperture: c.dist * Math.tan((c.blur * D) / 2), focus: c.focus ?? c.dist } : undefined;
  }
  // ritmo: a placa só recebe trabalho novo quando terminou o anterior, e o custo medido decide a resolução
  private fence: WebGLSync | null = null;
  private sentAt = 0;
  private sent: 'live' | 'full' = 'live';
  private cost = { live: 0, full: 0 };
  private rest = 0;
  private aq = 1;
  private send(k: 'live' | 'full') {
    const gl = this.r.getContext() as WebGL2RenderingContext;
    this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    this.sentAt = performance.now();
    this.sent = k;
  }
  private free(moving: boolean): boolean {
    if (this.fence) {
      const gl = this.r.getContext() as WebGL2RenderingContext;
      if (gl.clientWaitSync(this.fence, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
      gl.deleteSync(this.fence);
      this.fence = null;
      const c = performance.now() - this.sentAt,
        k = this.sent;
      if (k === 'live') {
        this.cost.live = c;
        if (c > 45) this.q = Math.max(0.35, this.q * Math.min(0.94, Math.max(0.6, Math.sqrt(34 / c))));
        else if (c < 24 && this.q < 1) this.q = Math.min(1, this.q * 1.08);
      } else {
        const f = c / (this.aq * this.aq);
        this.cost.full = this.cost.full ? this.cost.full * 0.6 + f * 0.4 : f;
        if (this.A && this.A.n < 3 && c > 260 && this.aq > 0.5) {
          this.aq = Math.max(0.5, this.aq * Math.sqrt(140 / c));
          this.A.dispose();
          this.A = null;
        }
      }
      this.rest = performance.now() + (c > 50 ? Math.min(300, c * 0.6) : 0);
    }
    return moving || performance.now() >= this.rest;
  }
  private tick = (t: number) => {
    this.raf = requestAnimationFrame(this.tick);
    if (this.paused || this.dead || document.hidden) return;
    const dt = Math.min(0.1, (t - this.lastT) / 1000);
    this.lastT = t;
    if (this.cam.step(dt)) this.invalidate(true);
    const moving = performance.now() - this.still < 160,
      S = this.stage;
    if (!this.free(moving)) return;
    const each = this.cost.full * this.aq * this.aq,
      hold = (this.status.baking || this.status.cooking) && each > 24,
      N = hold ? 3 : Math.max(10, Math.min(this.maxN, Math.round(7000 / Math.max(1, each))));
    if (!this.dirty && !moving && this.A && this.A.n >= N && !this.maskStale()) return;
    const { w, h } = this;
    this.cam.apply(w / h, S.radius);
    const cam = this.cam.cam;
    cam.updateMatrixWorld();
    if (this.dirty || moving) {
      this.dirty = false;
      const lw = Math.max(2, Math.round(w * this.q)),
        lh = Math.max(2, Math.round(h * this.q));
      if (!this.live || this.live.width !== lw || this.live.height !== lh) {
        this.live?.dispose();
        this.live = new THREE.WebGLRenderTarget(lw, lh, {
          type: THREE.HalfFloatType,
          samples: this.msaa,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
        });
      }
      S.live();
      S.frame(cam, this.live);
      if (this.A) this.A.n = 0;
      this.status.samples = 0;
      this.out(this.live.texture, 1, lw, lh, cam);
      this.send('live');
      return;
    }
    const flat = !lit(S.mode);
    if (!this.A || this.A.n === 0) {
      const full = this.cost.full || (this.cost.live / Math.max(0.1, this.q * this.q)) * 1.4,
        z = full > 140 ? Math.max(0.5, Math.sqrt(140 / full)) : 1;
      if (!this.A || Math.abs(z - this.aq) > 0.08) {
        this.A?.dispose();
        this.aq = z;
        this.A = S.accum(Math.max(2, Math.round(w * z)), Math.max(2, Math.round(h * z)));
      }
    }
    const A = this.A,
      aw = A.w,
      ah = A.h;
    if (flat) {
      if (A.n < 4) S.sample(cam, A);
      if (A.n >= 4) A.n = Math.max(A.n, N);
      this.out(A.a.texture, Math.min(A.n, 4), aw, ah, cam, {});
      this.send('full');
      return;
    }
    if (A.n < N) {
      S.sample(cam, A, this.lens(this.cam.s));
      this.status.samples = A.n;
      if (A.n >= N) this.emit();
    }
    const k = Math.min(1, Math.max(0, (A.n - 5) / Math.min(14, N * 0.4)));
    this.out(A.a.texture, A.n, aw, ah, cam, { live: this.live?.texture, mix: k });
    this.send('full');
  };
  private maskStale() {
    return this.sel.length > 0 ? this.maskKey === '' : this.maskKey !== 'off';
  }
  private out(src: THREE.Texture, n: number, w: number, h: number, cam: THREE.Camera, o: { live?: THREE.Texture; mix?: number } = {}) {
    let mask: THREE.Texture | null = null;
    if (this.sel.length) {
      if (this.maskKey === '') {
        if (!this.maskRT) this.maskRT = new THREE.WebGLRenderTarget(this.w, this.h, { samples: 4 });
        this.stage.mask(cam, this.sel.map((i) => this.nodes.get(i)?.g).filter(Boolean) as any, this.maskRT);
        this.maskKey = 'on';
      }
      mask = this.maskRT!.texture;
    } else this.maskKey = 'off';
    this.stage.present(src, n, w, h, null, { ...o, mask });
    if (this.onOverlay) {
      this.r.setRenderTarget(null);
      this.r.autoClear = false;
      this.onOverlay(cam);
      this.r.autoClear = true;
    }
  }

  /* ---------- toque ---------- */
  ray(x: number, y: number): { o: THREE.Vector3; d: THREE.Vector3 } {
    const b = this.canvas.getBoundingClientRect(),
      v = new THREE.Vector2(((x - b.left) / b.width) * 2 - 1, -((y - b.top) / b.height) * 2 + 1),
      rc = new THREE.Raycaster();
    this.cam.apply(this.w / this.h, this.stage.radius);
    this.cam.cam.updateMatrixWorld();
    rc.setFromCamera(v, this.cam.cam);
    return { o: rc.ray.origin, d: rc.ray.direction };
  }
  /** peça sob o ponto da tela, lida da própria GPU */
  pick(x: number, y: number): string | null {
    const b = this.canvas.getBoundingClientRect(),
      px = Math.floor(((x - b.left) / b.width) * this.w),
      py = Math.floor(((y - b.top) / b.height) * this.h);
    if (px < 0 || py < 0 || px >= this.w || py >= this.h) return null;
    this.cam.apply(this.w / this.h, this.stage.radius);
    const c = this.cam.cam.clone();
    c.setViewOffset(this.w, this.h, px, py, 1, 1);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    const old = new Map<THREE.Mesh, any>(),
      ids: string[] = [],
      vis2: THREE.Object3D[] = [];
    this.stage.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (o.userData.wire && o.visible) {
        vis2.push(o);
        o.visible = false;
      }
      if (!m.isMesh) return;
      if (!m.userData.id) {
        if (m.visible) {
          vis2.push(m);
          m.visible = false;
        }
        return;
      }
      old.set(m, m.material);
      ids.push(m.userData.id);
      const k = ids.length,
        mt = new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide, fog: false });
      mt.color.setRGB((k & 255) / 255, ((k >> 8) & 255) / 255, ((k >> 16) & 255) / 255, THREE.LinearSRGBColorSpace);
      m.material = Array.isArray(m.material) ? m.material.map(() => mt) : mt;
    });
    const e = this.stage.scene.environment;
    this.stage.scene.environment = null;
    const ac = this.r.shadowMap.needsUpdate;
    this.r.shadowMap.needsUpdate = false;
    this.r.setRenderTarget(this.pickRT);
    this.r.setClearColor(0, 0);
    this.r.render(this.stage.scene, c);
    const p = new Uint8Array(4);
    this.r.readRenderTargetPixels(this.pickRT, 0, 0, 1, 1, p);
    this.r.setRenderTarget(null);
    this.stage.scene.environment = e;
    this.r.shadowMap.needsUpdate = ac;
    vis2.forEach((m) => (m.visible = true));
    for (const [m, t] of old) {
      const x = m.material as any;
      (Array.isArray(x) ? x[0] : x).dispose();
      m.material = t;
    }
    const k = p[0] + (p[1] << 8) + (p[2] << 16);
    return k ? (ids[k - 1] ?? null) : null;
  }

  /* ---------- fotos ---------- */
  /** renderiza uma ou mais vistas fora da tela e devolve pixels (sRGB, linha de cima primeiro) */
  shots(views: ShotView[], o: ShotOpts, step?: (i: number, n: number) => void): Promise<ImageData[]> {
    // uma sessão de fotos por vez: elas trocam o modo e o chão da cena
    const p = this.queue.catch(() => {}).then(() => this.shoot(views, o, step));
    this.queue = p;
    return p;
  }
  private queue: Promise<unknown> = Promise.resolve();
  private async shoot(views: ShotView[], o: ShotOpts, step?: (i: number, n: number) => void): Promise<ImageData[]> {
    this.paused++;
    this.later = {};
    const was = this.pose,
      wasFx = this.fx.playing,
      out: ImageData[] = [],
      S = this.stage,
      md = S.mode,
      es = { ...S.es },
      N = o.samples ?? 32;
    try {
      await this.baking.catch(() => {});
      if (o.env) S.setEnv(o.env);
      S.mode = o.mode ?? 'final';
      this.wires(S.mode === 'malha');
      const flat = !lit(S.mode),
        fl = S.floor.visible;
      const w = o.w,
        h = o.h,
        A = S.accum(w, h),
        F = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
      F.texture.colorSpace = THREE.NoColorSpace;
      const cam = new THREE.PerspectiveCamera();
      try {
        for (let i = 0; i < views.length; i++) {
          const v = views[i],
            hid: THREE.Object3D[] = [];
          if (v.only) {
            const keep = new Set<string>();
            for (const n of this.nodes.values()) {
              let q: Node | undefined = n;
              while (q) {
                if (v.only.includes(q.o.id)) {
                  keep.add(n.o.id);
                  break;
                }
                q = q.o.parent ? this.nodes.get(q.o.parent) : undefined;
              }
            }
            for (const n of this.nodes.values())
              if (!keep.has(n.o.id))
                for (const q of [n.m, n.own])
                  if (q?.visible) {
                    q.visible = false;
                    hid.push(q);
                  }
          }
          S.floor.visible = fl && !o.alpha && v.el > -1;
          S.fit();
          const fov = v.fov ?? o.cam?.fov ?? 30,
            f = frame(this.around(v.focus ?? v.only, v.hug), v.az, v.el, fov, w / h, v.margin ?? 1.1),
            c: CamState = {
              az: v.az,
              el: v.el,
              fov,
              dist: v.dist ?? f.dist,
              target: v.target ?? f.target,
              blur: o.cam?.blur,
              focus: o.cam?.focus,
            };
          applyCam(cam, c, w / h, S.radius);
          if (v.crop) {
            // a mesma perspectiva, só com a janela deslocada: dá para sobrepor a uma foto
            const k = cam.near / c.dist;
            cam.projectionMatrix.makePerspective(v.crop[0] * k, v.crop[2] * k, v.crop[3] * k, v.crop[1] * k, cam.near, cam.far);
            cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
          }
          cam.updateMatrixWorld();
          // o quadro vem do repouso, para a câmera não pular entre os instantes
          if (v.pose !== undefined) {
            this.posed(v.pose);
            this.home0.updateMatrixWorld(true);
          }
          if (v.fx) this.fx.set(v.fx);
          this.fx.shutter = o.shutter ?? 0;
          A.n = 0;
          const t0 = performance.now();
          for (let k = 0; k < (flat ? 4 : N); k++) {
            S.sample(cam, A, flat ? undefined : this.lens(c));
            if (k % 4 !== 3) continue;
            await this.idle();
            // sem placa de vídeo cada amostra pesa: para quando a imagem já está boa
            if (o.ms && k > 6 && performance.now() - t0 > o.ms) break;
          }
          S.present(A.a.texture, A.n, w, h, F, { alpha: o.alpha });
          const px = new Uint8Array(w * h * 4);
          this.r.readRenderTargetPixels(F, 0, 0, w, h, px);
          const im = new ImageData(w, h);
          for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
          out.push(im);
          hid.forEach((m) => (m.visible = true));
          step?.(i + 1, views.length);
        }
      } finally {
        A.dispose();
        F.dispose();
        S.floor.visible = fl;
      }
    } finally {
      const L = this.later;
      this.later = {};
      if (L.pose !== undefined || views.some((v) => v.pose !== undefined)) this.posed(L.pose !== undefined ? L.pose : was);
      this.fx.shutter = 0;
      this.fx.set(L.fx ?? wasFx);
      if (o.env) S.setEnv(es);
      S.mode = md;
      this.wires(md === 'malha');
      S.fit();
      this.paused--;
      this.invalidate();
    }
    return out;
  }
  /** espera a placa terminar o que recebeu, sem travar a página */
  private async idle() {
    const gl = this.r.getContext() as WebGL2RenderingContext,
      f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (!f) return;
    do await new Promise((z) => setTimeout(z, 0));
    while (gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED);
    gl.deleteSync(f);
  }
  /** linhas da malha por cima de cada peça */
  private wires(on: boolean) {
    this.game?.traverse((o) => {
      if (o.userData.wire) o.visible = on && o.userData.wire === true;
    });
    for (const n of this.nodes.values())
      for (const M of [n.m, n.own]) {
        if (!M || !n.a) continue;
        let w = M.children.find((c) => c.userData.wire) as THREE.LineSegments | undefined;
        if (on && !w && (n.a.src.geo as Cooked).edges) {
          const A = n.inst,
            g = new THREE.InstancedBufferGeometry();
          g.setAttribute('position', M.geometry.getAttribute('position'));
          g.setIndex(new THREE.BufferAttribute(Uint32Array.from((n.a.src.geo as Cooked).edges!), 1));
          g.setAttribute('im', new THREE.InstancedBufferAttribute(A ?? new Float32Array(new THREE.Matrix4().elements), 16));
          g.instanceCount = A ? A.length / 16 : 1;
          const k = M as THREE.SkinnedMesh;
          if (k.isSkinnedMesh) {
            // linhas que dobram junto: uma malha com ossos desenhada como segmentos
            for (const a of ['skinIndex', 'skinWeight']) g.setAttribute(a, M.geometry.getAttribute(a));
            const q = new THREE.SkinnedMesh(g, WIRE);
            Object.assign(q, { isMesh: false, isLine: true, isLineSegments: true });
            q.bind(k.skeleton, new THREE.Matrix4());
            w = q as unknown as THREE.LineSegments;
          } else w = new THREE.LineSegments(g, WIRE);
          w.frustumCulled = false;
          w.userData.wire = w.userData.helper = true;
          M.add(w);
        }
        if (w) w.visible = on;
      }
  }
  dispose() {
    cancelAnimationFrame(this.raf);
    this.r.dispose();
  }
}
const WIRE = new THREE.ShaderMaterial({
  vertexShader: `attribute mat4 im;
#include <common>
#include <skinning_pars_vertex>
void main(){
#include <skinbase_vertex>
#include <begin_vertex>
#include <skinning_vertex>
gl_Position=projectionMatrix*modelViewMatrix*im*vec4(transformed,1.0); gl_Position.z-=0.0002*gl_Position.w; }`,
  fragmentShader: 'void main(){ gl_FragColor=vec4(0.012,0.02,0.024,1.0); }',
});
const vis = (o: THREE.Object3D | null): boolean => {
  while (o && !o.userData.top) {
    if (!o.visible) return false;
    o = o.parent;
  }
  return true;
};
