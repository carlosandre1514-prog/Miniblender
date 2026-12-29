/** Leva os efeitos para a janela 3D: partículas ordenadas, luzes, objetos e o brilho por cima da pele das peças. */
import * as THREE from 'three';
import { type M4, type V3, mmul, norm, xf } from '../kernel/math.ts';
import { inverse, localOf } from '../doc/copies.ts';
import type { Obj } from '../doc/types.ts';
import type { Packed } from '../runtime/pack.ts';
import { type AuraOut, type Effect, Frame, type FxPlace, STRIDE, type Surface, evaluate, frameOf } from './engine.ts';
import { Slices, airTexture, auraField, auraMaterial, fieldTexture, soak, windBase } from './aura.ts';
import { FXL, type FxLights } from './lights.ts';
import { NOISE_FRAG, SKIN_FRAG, SKIN_VERT, SPRITE_FRAG, SPRITE_VERT } from './shader.ts';
import { SOLIDS } from './solids.ts';

/** um efeito tocando: qual e há quantos segundos */
export interface Live {
  e: Effect;
  t: number;
  /** lugar já resolvido, do efeito para a cena; sem ele o efeito acompanha a peça */ m?: M4;
}
/** o que os efeitos precisam saber de cada peça da janela */
export interface FxNode {
  o: Obj;
  g: THREE.Group;
  m: THREE.Mesh | THREE.InstancedMesh | null;
  /** as texturas que o brilho consulta; sem elas ele vale para a peça toda */ a: {
    tex: { map: THREE.Texture; orm: THREE.Texture; normal: THREE.Texture; emissive: THREE.Texture | null } | null;
    tiles?: unknown;
  } | null;
  inst: Float32Array | null;
}
export interface FxHost {
  nodes: Map<string, FxNode>;
  mesh: (key: string) => Pick<Packed, 'P' | 'S' | 'C'> | undefined;
  /** material dos objetos que os efeitos jogam na cena, já sabendo receber as luzes deles */ solid: (
    color: string,
  ) => THREE.MeshStandardMaterial;
}
/** onde os efeitos aparecem: a janela da ferramenta ou o jogo */
export interface FxStage {
  r: THREE.WebGLRenderer;
  U: FxLights & { uSH: THREE.IUniform<THREE.Vector3[]> };
  es: { floor: boolean };
  floorY: number;
  root: THREE.Object3D;
  env: { key: { dir: V3; color: V3 } };
}
/** só profundidade: tapa sem aparecer */
const DEEP = new THREE.MeshBasicMaterial({ colorWrite: false });
/** aura pronta para desenhar: a grade do vapor e as fatias dela */
interface Mist {
  o: THREE.Mesh;
  m: THREE.ShaderMaterial;
  s: Slices;
  field: string;
}
/** vapor desenhado à parte, numa folha menor, e posto por cima do quadro */
interface Veil {
  /** as fatias, com a trama do granulado */ rt: THREE.WebGLRenderTarget;
  /** a mesma folha, com a trama já somada */ liso: THREE.WebGLRenderTarget;
  scene: THREE.Scene;
  passa: THREE.Scene;
  quad: THREE.Mesh;
  uT: THREE.Vector2;
  uPx: THREE.Vector2;
  /** cópias só de profundidade das malhas que tapam o vapor */ who: Map<THREE.Mesh, THREE.Mesh>;
}
interface Cloud {
  area: number;
  /** ponto e normal, seis números cada */ d: Float32Array;
}
const PER = 1200,
  MANY = 6000;
/** pontos sorteados na superfície de uma malha, por área */
export function scatter(p: Pick<Packed, 'P' | 'S' | 'C'>, n = PER): Cloud {
  const nF = p.S.length - 1,
    sum = new Float64Array(nF + 1),
    P = p.P,
    C = p.C,
    tri: number[] = [];
  // cada face vira um leque; a área acumulada diz em qual triângulo cai o sorteio
  const areas: number[] = [];
  let total = 0;
  for (let f = 0; f < nF; f++) {
    const a = C[p.S[f]] * 3;
    for (let i = p.S[f] + 1; i + 1 < p.S[f + 1]; i++) {
      const b = C[i] * 3,
        c = C[i + 1] * 3,
        ux = P[b] - P[a],
        uy = P[b + 1] - P[a + 1],
        uz = P[b + 2] - P[a + 2],
        vx = P[c] - P[a],
        vy = P[c + 1] - P[a + 1],
        vz = P[c + 2] - P[a + 2];
      total += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
      areas.push(total);
      tri.push(a, b, c);
    }
    sum[f + 1] = total;
  }
  const d = new Float32Array(areas.length ? n * 6 : 0);
  let s = 12345;
  const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < d.length / 6; i++) {
    const w = ((i + r()) / n) * total;
    let lo = 0,
      hi = areas.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (areas[m] < w) lo = m + 1;
      else hi = m;
    }
    const [a, b, c] = [tri[3 * lo], tri[3 * lo + 1], tri[3 * lo + 2]],
      q = Math.sqrt(r()),
      v = r(),
      x = 1 - q,
      y = q * (1 - v),
      z = q * v,
      u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]] as V3,
      t = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]] as V3,
      nn = norm([u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]]);
    for (let k = 0; k < 3; k++) {
      d[6 * i + k] = P[a + k] * x + P[b + k] * y + P[c + k] * z;
      d[6 * i + 3 + k] = nn[k];
    }
  }
  return { area: total, d };
}

const noiseSize = 64;
const quad = () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};
export class FxScene {
  group = new THREE.Group();
  /** quanto tempo o obturador fica aberto numa foto, em segundos: borra o que corre */ shutter = 0;
  frame = new Frame();
  /** efeitos cuja peça não existe mais */ lost: string[] = [];
  private stage: FxStage;
  private host: FxHost;
  private list: Live[] = [];
  private noise: THREE.WebGL3DRenderTarget | null = null;
  private geo: THREE.InstancedBufferGeometry;
  private buf: THREE.InstancedInterleavedBuffer;
  private sprites: THREE.Mesh;
  private mat: THREE.ShaderMaterial;
  private order: number[] = [];
  private dirty = true;
  private tick = 0;
  private seen = '';
  private clouds = new Map<string, Cloud>();
  private surfaces = new Map<string, Surface | null>();
  private skins = new Map<string, { o: THREE.Mesh; src: THREE.Object3D; m: THREE.ShaderMaterial }>();
  private solid = new Map<string, THREE.InstancedMesh>();
  private fields = new Map<string, { tex: THREE.Data3DTexture; min: V3; max: V3 } | null>();
  private mists: Mist[] = [];
  private air?: THREE.IUniform<THREE.Data3DTexture>;
  /** em quantas fatias uma aura é cortada */ slices = 26;
  private veu: Veil | null = null;
  private white: THREE.Texture;
  private U: Record<string, THREE.IUniform>;
  constructor(stage: FxStage, host: FxHost) {
    this.stage = stage;
    this.host = host;
    this.group.renderOrder = 1e4;
    this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    this.white.needsUpdate = true;
    const S = stage.U;
    this.U = {
      uN3: { value: null },
      uPx: { value: 0.001 },
      uJit: { value: -1 },
      uFloor: { value: -1e6 },
      uKeyD: { value: new THREE.Vector3(0, 1, 0) },
      uKeyC: { value: new THREE.Vector3() },
      uSH: S.uSH,
      uFxN: S.uFxN,
      uFxP: S.uFxP,
      uFxC: S.uFxC,
    };
    this.geo = new THREE.InstancedBufferGeometry();
    const q = quad();
    this.geo.setAttribute('position', q.getAttribute('position'));
    this.geo.setIndex(q.getIndex());
    this.buf = this.room(256);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: SPRITE_VERT,
      fragmentShader: SPRITE_FRAG,
      uniforms: this.U,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      toneMapped: false,
    });
    this.sprites = new THREE.Mesh(this.geo, this.mat);
    this.sprites.frustumCulled = false;
    this.sprites.renderOrder = 1e4 + 1;
    this.group.add(this.sprites);
  }
  private room(n: number): THREE.InstancedInterleavedBuffer {
    const b = new THREE.InstancedInterleavedBuffer(new Float32Array(n * STRIDE), STRIDE, 1);
    b.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < 5; i++) this.geo.setAttribute('a' + i, new THREE.InterleavedBufferAttribute(b, 4, 4 * i));
    return b;
  }
  /** textura de ruído feita na própria placa, uma vez */
  private cook() {
    const r = this.stage.r,
      n = noiseSize,
      rt = new THREE.WebGL3DRenderTarget(n, n, n, {
        depthBuffer: false,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
      });
    rt.texture.wrapR = THREE.RepeatWrapping;
    const m = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader:
          'precision highp float; in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*0.5+0.5; gl_Position=vec4(position.xy,0.0,1.0); }',
        fragmentShader: NOISE_FRAG,
        uniforms: { uZ: { value: 0 } },
        depthTest: false,
        depthWrite: false,
      }),
      s = new THREE.Scene(),
      c = new THREE.OrthographicCamera(),
      o = new THREE.Mesh(quad(), m),
      was = r.getRenderTarget(),
      au = r.autoClear,
      sh = r.shadowMap.needsUpdate;
    o.frustumCulled = false;
    s.add(o);
    r.autoClear = false;
    r.shadowMap.needsUpdate = false;
    for (let i = 0; i < n; i++) {
      m.uniforms.uZ.value = (i + 0.5) / n;
      r.setRenderTarget(rt, i);
      r.render(s, c);
    }
    r.setRenderTarget(was);
    r.autoClear = au;
    r.shadowMap.needsUpdate = sh;
    m.dispose();
    o.geometry.dispose();
    this.noise = rt;
    this.U.uN3.value = rt.texture;
  }
  /** o ruído 3D dos efeitos, para quem mais quiser desenhar com ele */
  grain(): THREE.Data3DTexture {
    if (!this.noise) this.cook();
    return this.noise!.texture as THREE.Data3DTexture;
  }
  /** outro modelo no lugar do que estava: esquece os pontos, as superfícies e os brilhos do antigo */
  swap(host: FxHost) {
    this.host = host;
    this.list = [];
    this.clouds.clear();
    this.surfaces.clear();
    for (const s of this.skins.values()) {
      s.o.removeFromParent();
      s.m.dispose();
    }
    this.skins.clear();
    this.dry();
    this.dirty = true;
  }
  /** a placa perdeu o que tinha: refaz no próximo desenho */
  reset() {
    this.noise = null;
  }
  get busy() {
    return this.list.length > 0;
  }
  set(list: Live[]) {
    this.list = list;
    this.dirty = true;
  }
  /** as peças mudaram de forma ou de lugar */
  touch(shape = false) {
    this.dirty = true;
    if (shape) {
      this.surfaces.clear();
      this.dry();
    }
  }
  get playing() {
    return this.list;
  }

  /* ---------- onde o efeito está ---------- */
  /** matriz de repouso da peça na cena, sem a pose da animação */
  private rest(id: string): M4 {
    let m: M4 | null = null,
      n = this.host.nodes.get(id),
      g = 0;
    while (n && g++ < 60) {
      const l = localOf(n.o);
      m = m ? mmul(l, m) : l;
      n = n.o.parent ? this.host.nodes.get(n.o.parent) : undefined;
    }
    return m ?? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  }
  /** a peça e tudo o que está dentro dela */
  private family(ids: string[] | undefined): FxNode[] {
    const all = [...this.host.nodes.values()];
    if (!ids) return all.filter((n) => n.o.mesh);
    const want = new Set(ids);
    return all.filter((n) => {
      if (!n.o.mesh) return false;
      let q: FxNode | undefined = n,
        g = 0;
      while (q && g++ < 60) {
        if (want.has(q.o.id)) return true;
        q = q.o.parent ? this.host.nodes.get(q.o.parent) : undefined;
      }
      return false;
    });
  }
  /** caixa das peças na cena em repouso */
  box(ids: string[] | undefined): { min: V3; max: V3 } | null {
    const min: V3 = [Infinity, Infinity, Infinity],
      max: V3 = [-Infinity, -Infinity, -Infinity];
    for (const n of this.family(ids)) {
      const p = this.host.mesh(n.o.mesh!);
      if (!p) continue;
      const m = this.rest(n.o.id),
        st = Math.max(1, Math.floor(p.P.length / 3 / 6000)) * 3;
      for (let i = 0; i < p.P.length; i += st) {
        const q = xf(m, [p.P[i], p.P[i + 1], p.P[i + 2]]);
        for (let k = 0; k < 3; k++) {
          if (q[k] < min[k]) min[k] = q[k];
          if (q[k] > max[k]) max[k] = q[k];
        }
      }
    }
    return min[0] <= max[0] ? { min, max } : null;
  }
  /** ponto e direção do efeito, na cena em repouso */
  anchor(e: Effect): { at: V3; dir: V3; found: boolean } {
    const n = e.peca ? this.host.nodes.get(e.peca) : undefined,
      R = n ? this.rest(e.peca!) : null,
      dir = e.dir ?? (R ? norm([R[0], R[1], R[2]]) : ([1, 0, 0] as V3));
    if (Array.isArray(e.em)) return { at: e.em, dir, found: !e.peca || !!n };
    if (R && !e.em && !n!.o.mesh) return { at: [R[12], R[13], R[14]], dir, found: true };
    const b = this.box(n ? [e.peca!] : undefined);
    if (!b) return { at: R ? [R[12], R[13], R[14]] : [0, 0, 0], dir, found: !e.peca || !!n };
    const at = [0, 1, 2].map((k) => (b.min[k] + b.max[k]) / 2) as V3,
      s = typeof e.em === 'string' ? e.em : 'centro',
      k = 'xyz'.indexOf(s[1]);
    if (s !== 'centro' && k >= 0) at[k] = s[0] === '+' ? b.max[k] : b.min[k];
    return { at, dir, found: !e.peca || !!n };
  }
  /** do efeito para a cena, já acompanhando a peça na pose do momento */
  matrix(e: Effect): M4 {
    const { at, dir } = this.anchor(e),
      F = frameOf(at, dir),
      n = e.peca ? this.host.nodes.get(e.peca) : undefined;
    if (!n) return F;
    n.g.updateWorldMatrix(true, false);
    return mmul(mmul(n.g.matrixWorld.elements as unknown as M4, inverse(this.rest(e.peca!))), F);
  }
  private surface = (pecas: string[] | undefined): Surface | null => {
    const key = pecas ? pecas.join('\n') : '*',
      had = this.surfaces.get(key);
    if (had !== undefined) return had;
    const L = this.family(pecas)
      .map((n) => {
        const p = this.host.mesh(n.o.mesh!);
        if (!p) return null;
        let c = this.clouds.get(n.o.mesh!);
        if (!c) {
          if (this.clouds.size > 400) this.clouds.clear();
          this.clouds.set(n.o.mesh!, (c = scatter(p)));
        }
        const m = this.rest(n.o.id),
          k = Math.hypot(m[0], m[1], m[2]) * Math.hypot(m[4], m[5], m[6]),
          copies = n.inst ? n.inst.length / 16 : 1;
        return c.d.length ? { n, c, w: c.area * k * copies, copies } : null;
      })
      .filter((x) => !!x);
    const total = L.reduce((a, q) => a + q.w, 0);
    let S: Surface | null = null;
    if (total > 0) {
      const who = new Uint16Array(MANY),
        idx = new Uint16Array(MANY);
      let j = 0,
        acc = L[0].w;
      for (let i = 0; i < MANY; i++) {
        while (j < L.length - 1 && ((i + 0.5) / MANY) * total > acc) acc += L[++j].w;
        who[i] = j;
        idx[i] = (i * 397) % (L[j].c.d.length / 6);
      }
      S = {
        n: MANY,
        at: (i, o) => {
          // sorteio embaralhado: vizinhos no índice caem longe um do outro
          const q = L[who[i]],
            d = q.c.d,
            k = idx[i] * 6,
            W = q.n.g.matrixWorld.elements;
          let x = d[k],
            y = d[k + 1],
            z = d[k + 2],
            a = d[k + 3],
            b = d[k + 4],
            c = d[k + 5];
          if (q.n.inst && q.copies > 0) {
            const I = q.n.inst,
              s = ((i * 7919) % q.copies) * 16,
              X = x,
              Y = y,
              Z = z,
              A = a,
              B = b,
              C = c;
            x = I[s] * X + I[s + 4] * Y + I[s + 8] * Z + I[s + 12];
            y = I[s + 1] * X + I[s + 5] * Y + I[s + 9] * Z + I[s + 13];
            z = I[s + 2] * X + I[s + 6] * Y + I[s + 10] * Z + I[s + 14];
            a = I[s] * A + I[s + 4] * B + I[s + 8] * C;
            b = I[s + 1] * A + I[s + 5] * B + I[s + 9] * C;
            c = I[s + 2] * A + I[s + 6] * B + I[s + 10] * C;
          }
          o[0] = W[0] * x + W[4] * y + W[8] * z + W[12];
          o[1] = W[1] * x + W[5] * y + W[9] * z + W[13];
          o[2] = W[2] * x + W[6] * y + W[10] * z + W[14];
          const nx = W[0] * a + W[4] * b + W[8] * c,
            ny = W[1] * a + W[5] * b + W[9] * c,
            nz = W[2] * a + W[6] * b + W[10] * c,
            l = Math.hypot(nx, ny, nz) || 1;
          o[3] = nx / l;
          o[4] = ny / l;
          o[5] = nz / l;
        },
      };
    }
    this.surfaces.set(key, S);
    return S;
  };
  /** o que cada efeito desenha dt segundos em volta do instante pedido */
  private think(dt: number) {
    const F = this.frame,
      floor = this.stage.es.floor ? this.stage.floorY : null;
    F.clear();
    this.lost = [];
    this.stage.root.updateMatrixWorld(true);
    for (const { e, t, m } of this.list) {
      if (e.peca && !this.host.nodes.has(e.peca)) this.lost.push(e.nome);
      const place: FxPlace = { m: m ?? this.matrix(e), floor, surface: this.surface };
      evaluate(e, t + dt, place, F);
    }
  }
  /** pontos que o efeito ocupa num instante, para enquadrar a câmera */
  reach(list: Live[]): Float32Array {
    const was = this.list,
      o: number[] = [];
    this.list = list;
    this.think(0);
    const A = this.frame.a;
    for (let i = 0; i < this.frame.n; i++) {
      const k = i * STRIDE,
        r = A[k + 3] * 0.6;
      // o brilho muito fraco e a fumaça quase invisível não contam
      if (A[k + 11] < 0.05) continue;
      for (const s of [-1, 1])
        o.push(A[k] + s * (A[k + 4] * 0.9 || r), A[k + 1] + s * (A[k + 5] * 0.9 || r), A[k + 2] + s * (A[k + 6] * 0.9 || r));
    }
    for (const s of this.frame.solids) o.push(s.m[12], s.m[13], s.m[14]);
    this.list = was;
    this.dirty = true;
    return Float32Array.from(o);
  }

  /* ---------- desenho ---------- */
  /** antes de cada desenho. n = amostra do acúmulo, ou −1 no desenho em movimento */
  prepare(cam: THREE.Camera, n: number, height: number) {
    const S = this.stage.U;
    if (!this.list.length) return this.hide();
    this.group.visible = true;
    if (!this.noise) this.cook();
    const blur = this.shutter > 0 && n >= 0,
      c = cam.matrixWorld.elements,
      look = `${c[12].toFixed(5)},${c[13].toFixed(5)},${c[14].toFixed(5)},${c[8].toFixed(4)},${c[9].toFixed(4)},${c[10].toFixed(4)}`;
    if (this.dirty || blur) {
      this.think(blur ? this.shutter * (((n + 0.5) * 0.618034) % 1) : 0);
      this.lights();
      this.solids();
      this.seen = '';
    }
    this.dress();
    this.mist(cam);
    const e = this.stage.env,
      U = this.U,
      P = (cam as THREE.PerspectiveCamera).projectionMatrix.elements;
    // em movimento o granulado muda a cada quadro e o olho faz a média
    U.uJit.value = n < 0 ? -1 - (((this.tick = (this.tick + 1) % 64) * 0.618034) % 1) : (n * 0.754877 + 0.31) % 1;
    U.uPx.value = 2 / (P[5] * Math.max(1, height));
    U.uFloor.value = this.stage.es.floor ? this.stage.floorY : -1e6;
    U.uKeyD.value.set(...e.key.dir);
    U.uKeyC.value.set(...e.key.color);
    if (look !== this.seen) {
      this.sort(c);
      this.seen = look;
    }
    this.dirty = false;
  }
  private sort(c: ArrayLike<number>) {
    const F = this.frame,
      n = F.n,
      A = F.a,
      O = this.order;
    this.sprites.visible = n > 0;
    if (!n) return;
    if (this.buf.array.length < n * STRIDE) {
      this.geo.dispose();
      this.buf = this.room(Math.ceil(n * 1.5));
    }
    O.length = n;
    const d = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      O[i] = i;
      const k = i * STRIDE;
      d[i] = (A[k] - c[12]) * c[8] + (A[k + 1] - c[13]) * c[9] + (A[k + 2] - c[14]) * c[10];
    }
    // de trás para a frente: +z da câmera aponta para quem olha
    O.sort((x, y) => d[x] - d[y]);
    const B = this.buf.array as Float32Array;
    for (let i = 0; i < n; i++) B.set(A.subarray(O[i] * STRIDE, (O[i] + 1) * STRIDE), i * STRIDE);
    this.buf.clearUpdateRanges();
    this.buf.addUpdateRange(0, n * STRIDE);
    this.buf.needsUpdate = true;
    this.geo.instanceCount = n;
  }
  /** as luzes mais fortes entram no sombreador do modelo e do chão */
  private lights() {
    const S = this.stage.U,
      L = [...this.frame.lights].sort((a, b) => Math.max(...b.c) - Math.max(...a.c)).slice(0, FXL);
    S.uFxN.value = L.length;
    L.forEach((l, i) => {
      (S.uFxP.value as THREE.Vector4[])[i].set(...l.p, l.r * l.r);
      (S.uFxC.value as THREE.Vector3[])[i].set(...l.c);
    });
  }
  private solids() {
    const by = new Map<string, (typeof this.frame.solids)[number][]>();
    for (const s of this.frame.solids) {
      const k = `${s.modelo}|${s.cor?.map((x) => x.toFixed(4)) ?? ''}|${s.brilho.toFixed(3)}`,
        l = by.get(k);
      l ? l.push(s) : by.set(k, [s]);
    }
    for (const [k, m] of this.solid)
      if (!by.has(k)) {
        m.visible = false;
        if (this.solid.size > 40) {
          m.removeFromParent();
          m.dispose();
          this.solid.delete(k);
        }
      }
    for (const [k, L] of by) {
      let m = this.solid.get(k);
      if (!m || m.instanceMatrix.count < L.length) {
        if (m) {
          m.removeFromParent();
          m.dispose();
        }
        m = this.solidMesh(L[0], Math.max(8, L.length * 2));
        this.solid.set(k, m);
        this.group.add(m);
      }
      m.visible = true;
      m.count = L.length;
      L.forEach((s, i) => (m!.instanceMatrix.array as Float32Array).set(s.m, i * 16));
      m.instanceMatrix.needsUpdate = true;
    }
  }
  private solidMesh(s: { modelo: string; cor: V3 | null; brilho: number }, n: number): THREE.InstancedMesh {
    const K = SOLIDS[s.modelo],
      { P, I } = K.mesh();
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
    g.setIndex(I);
    if (K.flat) g = g.toNonIndexed();
    g.computeVertexNormals();
    const k = g.getAttribute('position').count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(k * 2), 2));
    const m = this.host.solid(K.color);
    if (s.cor) m.color.setRGB(s.cor[0], s.cor[1], s.cor[2], THREE.LinearSRGBColorSpace);
    m.metalness = K.metal;
    m.roughness = K.rough;
    m.side = THREE.DoubleSide;
    m.flatShading = !!K.flat;
    if (K.glow || s.brilho) {
      m.emissive.copy(m.color);
      m.emissiveIntensity = Math.max(s.brilho, K.glow ? 0.6 : 0);
    }
    if (K.glass) {
      m.transparent = true;
      m.opacity = 0.32;
      m.depthWrite = false;
    }
    const o = new THREE.InstancedMesh(g, m, n);
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = !K.glass;
    o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    return o;
  }
  /** esquece as grades de vapor: as peças mudaram */
  private dry() {
    for (const f of this.fields.values()) f?.tex.dispose();
    this.fields.clear();
  }
  /** do repouso para a cena, por uma peça que não se mexe sozinha */
  private still(id?: string): M4 {
    const all = [...this.host.nodes.values()],
      n = (id && this.host.nodes.get(id)) || all.find((q) => !q.o.parent && q.o.mesh) || all.find((q) => !q.o.parent);
    if (!n) return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    n.g.updateWorldMatrix(true, false);
    return mmul(n.g.matrixWorld.elements as unknown as M4, inverse(this.rest(n.o.id)));
  }
  private field(a: AuraOut) {
    const key = [a.pecas?.join('\n') ?? '*', a.altura.toFixed(4), a.colada.toFixed(2), ...a.vento.map((x) => x.toFixed(2))].join('|');
    let f = this.fields.get(key);
    if (f === undefined) {
      const src = this.family(a.pecas),
        all = this.family(undefined),
        step = Math.max(a.altura / 26, 0.0005),
        pts = (L: FxNode[]) => {
          const o: number[] = [];
          for (const n of L) {
            const p = this.host.mesh(n.o.mesh!);
            if (!p) continue;
            const m = this.rest(n.o.id);
            if (!n.inst) soak(p, m, step, o);
            else for (let i = 0; i < Math.min(n.inst.length, 16 * 400); i += 16) soak(p, mmul(m, [...n.inst.subarray(i, i + 16)] as unknown as M4), step, o);
          }
          return o;
        },
        g = auraField(pts(src), pts(all), a);
      f = g && { tex: fieldTexture(g), min: g.min, max: g.min.map((x, k) => x + g.n[k] * g.h) as V3 };
      if (this.fields.size > 12) this.dry();
      this.fields.set(key, f);
    }
    return { key, f };
  }
  private mist(cam: THREE.Camera) {
    const L = this.frame.auras,
      orto = !!(cam as THREE.OrthographicCamera).isOrthographicCamera;
    L.forEach((a, i) => {
      let q = this.mists[i];
      if (!q) {
        const m = auraMaterial((this.air ??= { value: airTexture() }), this.U.uJit),
          s = new Slices(),
          o = new THREE.Mesh(s.geo, m);
        o.frustumCulled = false;
        o.matrixAutoUpdate = false;
        o.renderOrder = 1e4;
        o.raycast = () => {};
        (this.veu?.scene ?? this.group).add(o);
        this.mists.push((q = { o, m, s, field: '' }));
      }
      const { key, f } = this.field(a);
      q.o.visible = !!f;
      if (!f) return;
      const u = q.m.uniforms;
      if (q.field !== key || u.uF.value !== f.tex) {
        q.field = key;
        u.uF.value = f.tex;
        u.uMin.value.set(...f.min);
        u.uInv.value.set(...f.max.map((x, k) => 1 / (x - f.min[k])));
      }
      const M = this.still(),
        I = inverse(M),
        c = cam.matrixWorld.elements,
        eye = xf(I, [c[12], c[13], c[14]]),
        to = xf(I, [c[12] - c[8], c[13] - c[9], c[14] - c[10]]),
        dir = norm([to[0] - eye[0], to[1] - eye[1], to[2] - eye[2]]),
        [w, x, y] = windBase(a.vento),
        sh = this.stage.U.uSH.value[0];
      q.s.cut(f.min, f.max, eye, dir, (cam as THREE.PerspectiveCamera).near, orto, this.slices);
      q.o.matrix.fromArray(M);
      q.o.matrixWorldNeedsUpdate = true;
      u.uEye.value.set(...eye);
      u.uVista.value.set(...dir);
      u.uOrto.value = orto ? 1 : 0;
      u.uCor.value.set(...a.cor);
      u.uCor2.value.set(...a.cor2);
      u.uLuz.value.set(sh.x, sh.y, sh.z).multiplyScalar(0.28);
      u.uK.value = a.forca;
      // opacidade pedida para um vapor cheio, atravessado por toda a altura: aqui vira densidade por metro
      u.uOp.value = -Math.log(1 - Math.min(a.opacidade, 0.985)) / a.altura;
      u.uFreq.value = 0.25 / a.escala;
      u.uTurb.value = a.turbulencia;
      u.uFios.value = a.fios;
      u.uDet.value = a.detalhe;
      u.uTapa.value = a.tapa;
      u.uPerto.value = a.altura * 1.6;
      u.uAnda.value.set(...a.anda);
      u.uVento.value.fromArray([...w, ...x, ...y]);
      u.uSem.value.set((a.semente * 0.137) % 1, (a.semente * 0.291) % 1, (a.semente * 0.613) % 1);
    });
    for (let i = L.length; i < this.mists.length; i++) this.mists[i].o.visible = false;
  }
  /**
   * Para aparelho fraco: o vapor sai numa folha k vezes o tamanho do quadro e entra por cima dele, com a trama das fatias já somada.
   * Chame entre prepare() e o desenho da cena. `who` são as malhas que tapam o vapor: entram na folha só com a profundidade.
   */
  veil(cam: THREE.Camera, w: number, h: number, who: Iterable<THREE.Mesh>, k = 0.5) {
    const r = this.stage.r;
    if (!this.veu) {
      const scene = new THREE.Scene(),
        passa = new THREE.Scene(),
        rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: false }),
        liso = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: false, depthBuffer: false }),
        g = new THREE.BufferGeometry(),
        uT = new THREE.Vector2(),
        uPx = new THREE.Vector2(),
        tela = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, o: THREE.ShaderMaterialParameters) => {
          const m = new THREE.Mesh(
            g,
            new THREE.ShaderMaterial({
              uniforms,
              vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.0,1.0); }',
              fragmentShader,
              depthTest: false,
              depthWrite: false,
              toneMapped: false,
              ...o,
            }),
          );
          m.frustumCulled = false;
          m.raycast = () => {};
          return m;
        };
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
      // cinco por cinco com as pontas pela metade: soma por igual as dezesseis alturas da trama, em nove leituras
      passa.add(
        tela(
          'uniform sampler2D tV; uniform vec2 uT; vec4 l(vec2 u,float y){ return (texture2D(tV,u+uT*vec2(-1.33333,y))+texture2D(tV,u+uT*vec2(1.33333,y)))*0.375+texture2D(tV,u+uT*vec2(0.0,y))*0.25; } void main(){ vec2 u=gl_FragCoord.xy*uT; gl_FragColor=(l(u,-1.33333)+l(u,1.33333))*0.375+l(u,0.0)*0.25; }',
          { tV: { value: rt.texture }, uT: { value: uT } },
          { blending: THREE.NoBlending },
        ),
      );
      const quad = tela(
        'uniform sampler2D tV; uniform vec2 uPx; void main(){ vec4 c=texture2D(tV,gl_FragCoord.xy*uPx); if(max(max(c.r,c.g),max(c.b,c.a))<2e-4) discard; gl_FragColor=c; }',
        { tV: { value: liso.texture }, uPx: { value: uPx } },
        { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor },
      );
      quad.renderOrder = 1e4;
      this.group.add(quad);
      scene.matrixWorldAutoUpdate = passa.matrixWorldAutoUpdate = false;
      this.veu = { rt, liso, scene, passa, quad, uT, uPx, who: new Map() };
      for (const q of this.mists) scene.add(q.o);
    }
    const v = this.veu;
    v.quad.visible = this.group.visible && this.mists.some((q) => q.o.visible);
    if (!v.quad.visible) return;
    const W = Math.max(2, Math.round(w * k)),
      H = Math.max(2, Math.round(h * k));
    v.rt.setSize(W, H);
    v.liso.setSize(W, H);
    v.uT.set(1 / W, 1 / H);
    v.uPx.set(1 / w, 1 / h);
    for (const q of v.who.values()) q.visible = false;
    for (const m of who) {
      let q = v.who.get(m);
      if (!q) {
        q = new THREE.Mesh(m.geometry, DEEP);
        q.matrixAutoUpdate = false;
        q.frustumCulled = false;
        q.renderOrder = -1;
        v.scene.add(q);
        v.who.set(m, q);
      }
      q.visible = m.visible;
      q.matrixWorld.copy(m.matrixWorld);
    }
    for (const q of this.mists) {
      q.o.matrixWorld.copy(q.o.matrix);
      q.m.uniforms.uGrade.value = 1;
    }
    const rt = r.getRenderTarget(),
      c = r.getClearColor(new THREE.Color()),
      a = r.getClearAlpha();
    r.setClearColor(0, 0);
    r.setRenderTarget(v.rt);
    r.clear();
    r.render(v.scene, cam);
    r.setRenderTarget(v.liso);
    r.render(v.passa, cam);
    r.setRenderTarget(rt);
    r.setClearColor(c, a);
  }
  /** a folha do vapor no quadro: esconda no desenho de outra câmera, como a do reflexo */
  get sheet(): THREE.Object3D | null {
    return this.veu?.quad ?? null;
  }
  /** brilho por cima das peças: mesma malha, só luz somada */
  private dress() {
    const G = this.frame.glows,
      used = new Set<string>();
    G.forEach((g, i) => {
      const L = this.family(g.pecas),
        // pediu só onde já há luz e nada acende: vale para a peça toda, em vez de não aparecer
        dark = g.onde === 1 && !L.some((n) => n.a?.tex?.emissive),
        onde = dark ? 0 : g.onde;
      for (const n of L) {
        const M = n.m;
        if (!M || !n.a) continue;
        const key = `${n.o.id}\n${i}`;
        used.add(key);
        let s = this.skins.get(key);
        if (!s || s.src !== M) {
          s?.o.removeFromParent();
          const m = s?.m ?? this.skinMat();
          let o: THREE.Mesh;
          if ((M as THREE.InstancedMesh).isInstancedMesh) {
            const q = M as THREE.InstancedMesh,
              z = new THREE.InstancedMesh(M.geometry, m, q.instanceMatrix.count);
            z.instanceMatrix = q.instanceMatrix;
            z.count = q.count;
            o = z;
          } else if ((M as THREE.SkinnedMesh).isSkinnedMesh) {
            const z = new THREE.SkinnedMesh(M.geometry, m);
            z.bind((M as THREE.SkinnedMesh).skeleton, new THREE.Matrix4());
            o = z;
          } else o = new THREE.Mesh(M.geometry, m);
          o.frustumCulled = false;
          o.renderOrder = 1e4 - 1;
          o.userData.helper = true;
          o.raycast = () => {};
          n.g.add(o);
          s = { o, src: M, m };
          this.skins.set(key, s);
        }
        // a peça pode baixar a própria luz: um pente que se desfaz, por exemplo
        const vida = M.userData.brilho ?? 1;
        s.o.visible = M.visible && vida > 0;
        const u = s.m.uniforms,
          t = n.a.tex;
        (u.uRest.value as THREE.Matrix4).fromArray(this.rest(n.o.id));
        u.uN3.value = this.U.uN3.value;
        // peça com textura em repetição tem um mapa por grupo: aí o brilho não consulta o material
        const own = t && !n.a.tiles ? t : null;
        u.tMap.value = own?.map ?? this.white;
        u.tOrm.value = own?.orm ?? this.white;
        u.tEmi.value = own?.emissive ?? this.white;
        u.tNor.value = own?.normal ?? this.white;
        (u.uHas.value as boolean[]).splice(0, 4, !!own, !!own, !!own?.emissive, !!own);
        u.uPat.value = g.padrao;
        u.uOnde.value = onde;
        u.uCor.value.set(...g.cor);
        u.uCor2.value.set(...g.cor2);
        u.uAlvo.value.set(...g.alvo);
        // numa peça inteira a mesma força ofuscaria: era para uns veios só
        u.uK.value = g.forca * (dark ? 0.35 : 1) * vida;
        u.uAnda.value = g.anda;
        u.uFase.value = g.fase;
        u.uEsc.value = g.escala;
        u.uLarg.value = g.largura;
        u.uFundo.value = g.fundo;
        u.uBorda.value = g.borda;
        u.uFunda.value = g.fundura;
        u.uDir.value.set(...g.dir);
        u.uSeed.value = g.semente % 97;
      }
    });
    for (const [k, s] of this.skins)
      if (!used.has(k)) {
        s.o.removeFromParent();
        s.m.dispose();
        this.skins.delete(k);
      }
  }
  private skinMat() {
    const v = (value: any) => ({ value });
    return new THREE.ShaderMaterial({
      vertexShader: SKIN_VERT,
      fragmentShader: SKIN_FRAG,
      uniforms: {
        uRest: v(new THREE.Matrix4()),
        uN3: v(null),
        tMap: v(null),
        tOrm: v(null),
        tEmi: v(null),
        tNor: v(null),
        uHas: v([false, false, false, false]),
        uPat: v(0),
        uOnde: v(0),
        uCor: v(new THREE.Vector3()),
        uCor2: v(new THREE.Vector3()),
        uAlvo: v(new THREE.Vector3()),
        uK: v(1),
        uAnda: v(0),
        uFase: v(0),
        uEsc: v(1),
        uLarg: v(0.3),
        uFundo: v(0),
        uBorda: v(0),
        uFunda: v(0.02),
        uJit: this.U.uJit,
        uDir: v(new THREE.Vector3(1, 0, 0)),
        uSeed: v(0),
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
      toneMapped: false,
    });
  }
  /** some com tudo o que é efeito (modos de inspeção, seleção, máscara) */
  hide() {
    this.group.visible = false;
    this.stage.U.uFxN.value = 0;
    for (const s of this.skins.values()) s.o.visible = false;
    this.dirty = true;
  }
}
