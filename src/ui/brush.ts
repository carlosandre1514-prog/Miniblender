import * as THREE from 'three';
import { batch, signal } from '@preact/signals';
import { deflateSync, inflateSync } from 'fflate';
import type { V3 } from '../kernel/math.ts';
import type { Mesh } from '../kernel/mesh.ts';
import { BVH } from '../kernel/bvh.ts';
import { type BrushKind, Clay } from '../kernel/sculpt.ts';
import type { PaintData } from '../doc/file.ts';
import { repeated } from '../doc/copies.ts';
import type { Obj } from '../doc/types.ts';
import type { Studio } from '../doc/studio.ts';
import { type Cooked, type Packed, digest, meshId, pack, unpack } from '../runtime/pack.ts';
import { type Asset, flatColor } from '../render/assets.ts';
import { applyTextures, paintable, surface } from '../render/surface.ts';
import type { View } from '../render/view.ts';

export type Kind = 'esculpir' | 'pintar';
export type PaintTool = 'pincel' | 'borracha' | 'gotas' | 'balde';
/** ajustes dos pincéis, guardados entre uma sessão e outra */
export const B = {
  sculpt: signal<BrushKind>('clay'),
  paint: signal<PaintTool>('pincel'),
  /** raio na tela, em pixels */ size: signal(38),
  force: signal(0.5),
  dig: signal(false),
  mirror: signal(false),
  color: signal('#c8452f'),
  cover: signal(1),
  hard: signal(0.55),
  /** o pincel também muda o brilho */ surf: signal(false),
  rough: signal(0.35),
  metal: signal(0),
};
const VERT = /* glsl */ `precision highp float; in vec3 position; in vec3 normal; in vec2 uv; uniform float uPx; out vec3 vP; out vec3 vN;
void main(){ vP=position; vN=normal; int i=gl_InstanceID; vec2 o=i==0?vec2(0):vec2(float((i-1)%3)-1.0,float((i-1)/3)-1.0); gl_Position=vec4(uv*2.0-1.0+o*uPx,0.0,1.0); }`;
const DAB = /* glsl */ `precision highp float; in vec3 vP; in vec3 vN; uniform vec3 uA; uniform vec3 uB; uniform vec3 uEye; uniform float uR; uniform float uHard; uniform float uAll; out vec4 o;
void main(){ if(uAll>0.5){ o=vec4(1.0); return; } vec3 ab=uB-uA; float l=dot(ab,ab), t=l>0.0?clamp(dot(vP-uA,ab)/l,0.0,1.0):0.0, d=length(vP-uA-ab*t)/uR, a=1.0-smoothstep(uHard,1.0,d);
  a*=smoothstep(-0.05,0.22,dot(normalize(vN),normalize(uEye-vP))); if(a<=0.0) discard; o=vec4(a); }`;
const FULL = 'precision highp float; in vec3 position; void main(){ gl_Position=vec4(position.xy,0.0,1.0); }';
const MERGE = /* glsl */ `precision highp float; precision highp sampler2D; uniform sampler2D tC; uniform sampler2D tS; uniform sampler2D tM; uniform vec4 uPcol; uniform vec4 uPsurf; layout(location=0) out vec4 oC; layout(location=1) out vec4 oS;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); float m=texelFetch(tM,p,0).r*uPcol.w; oC=texelFetch(tC,p,0)*(1.0-m); oS=texelFetch(tS,p,0)*(1.0-m*uPsurf.z);
  if(uPsurf.w<0.5){ oC+=vec4(uPcol.rgb,1.0)*m; oS+=vec4(uPsurf.xy,0.0,1.0)*m*uPsurf.z; } }`;
const COPY = /* glsl */ `precision highp float; precision highp sampler2D; uniform sampler2D tC; uniform sampler2D tS; uniform vec2 uHas; uniform vec2 uSz; layout(location=0) out vec4 oC; layout(location=1) out vec4 oS;
void main(){ vec2 u=gl_FragCoord.xy/uSz; oC=uHas.x>0.5?texture(tC,u):vec4(0.0); oS=uHas.y>0.5?texture(tS,u):vec4(0.0); }`;
const raw = (v: string, f: string, uniforms: Record<string, THREE.IUniform>, o: Partial<THREE.ShaderMaterialParameters> = {}) =>
  new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: v,
    fragmentShader: f,
    uniforms,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NoBlending,
    ...o,
  });
const hex = (c: string): V3 => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as V3;
/** comprimento de aresta que a peça precisa para ser esculpida, ou 0 se já basta */
function grain(p: Packed, faces = 26000): number {
  const m = unpack(p),
    N = m.faceNormals(),
    t = m.topo;
  let area = 0,
    long = 0,
    all = 0;
  for (let f = 0; f < m.nF; f++) area += N[4 * f + 3];
  const e = Math.sqrt(area / faces);
  for (let i = 0; i < t.nE; i++) {
    const a = 3 * t.ea[i],
      b = 3 * t.eb[i],
      l = Math.hypot(m.P[a] - m.P[b], m.P[a + 1] - m.P[b + 1], m.P[a + 2] - m.P[b + 2]);
    all += l;
    if (l > e * 1.6) long += l;
  }
  return long > all * 0.12 ? e : 0;
}
interface Touch {
  p: V3;
  n: V3;
  f: number;
  /** raio do pincel em metros, na escala da peça */ r: number;
}

/** Uma peça sendo esculpida ou pintada. Nada vai para o projeto até concluir. */
export class Session {
  kind: Kind;
  id: string;
  can = signal({ undo: false, redo: false });
  private s: Studio;
  private v: View;
  private o: Obj;
  private src: Packed;
  private m: Mesh;
  private c: Cooked;
  private bvh: BVH;
  private mesh: THREE.Mesh;
  private geo: THREE.BufferGeometry;
  private mats: THREE.MeshPhysicalMaterial[];
  private asset: Asset;
  private tex: unknown = null;
  private ring: HTMLElement;
  private grab0: (e: PointerEvent) => boolean;
  private inv = new THREE.Matrix4();
  private scale = 1;
  private stroke: { id: number; x: number; y: number; last: Touch | null; x0: number; y0: number } | null = null;
  private timer = 0;
  private live = true;
  /** documento logo após refinar a malha: some se a pessoa cancelar */ private prep: unknown = null;
  /* escultura */
  private clay!: Clay;
  private rs!: Int32Array;
  private rv!: Int32Array;
  private gid!: Int32Array;
  private gs!: Int32Array;
  private gf!: Int32Array;
  private past: { i: Int32Array; p: Float32Array }[] = [];
  private future: { i: Int32Array; p: Float32Array }[] = [];
  private mark = new Map<number, V3>();
  private plane = new THREE.Plane();
  private from = new THREE.Vector3();
  private stale = 0;
  /* pintura */
  private res = 1024;
  private layer!: THREE.WebGLRenderTarget;
  private mask!: THREE.WebGLRenderTarget;
  private old: THREE.WebGLRenderTarget[] = [];
  private next: THREE.WebGLRenderTarget[] = [];
  private U!: Record<string, THREE.IUniform>;
  private dab!: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.RawShaderMaterial>;
  private tris!: Int32Array;
  private triS!: Int32Array;
  private quad = new THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial>();
  private flat = new THREE.Camera();
  private strokes = 0;

  /** prepara a peça; pode demorar o tempo de assar as texturas dela */
  static async open(s: Studio, id: string, kind: Kind, faces = 26000): Promise<Session> {
    let o = s.objs.value.find((q) => q.id === id);
    const v = s.view;
    if (!o?.mesh || !v) throw new Error('Escolha uma peça com forma.');
    if (o.inst || repeated((k) => s.objs.value.find((q) => q.id === k), o))
      throw new Error('Esta peça é feita de cópias repetidas. Para trabalhar à mão, escolha uma peça única.');
    let p = s.data.get(o.mesh) as Packed,
      prep: unknown = null;
    const even = async (edge: number) => {
      const r = await s.edit(`const p = get(${JSON.stringify(id)});\np.mesh = p.mesh.refine({ edge: ${edge.toPrecision(3)} });`, {
        label: 'Refinando a malha',
      });
      if (!r.ok) throw new Error(r.error);
      o = s.objs.value.find((q) => q.id === id)!;
      p = s.data.get(o.mesh!) as Packed;
      prep = s.doc.value;
    };
    if (kind === 'esculpir') {
      // pontos por igual, para o pincel ter o que mover em qualquer lugar
      const e = grain(p, faces);
      if (e) await even(e);
    }
    await v.cooked;
    if (kind === 'pintar') await s.settle();
    const n = v.nodes.get(id),
      a = n?.next ?? n?.a;
    if (!a) throw new Error('A peça ainda está sendo preparada.');
    let base = a;
    if (kind === 'pintar' && o.paint) {
      // a textura de baixo sem a pintura antiga, que volta como camada viva
      const key = o.mesh + '|' + digest([JSON.stringify(a.src.mats), undefined]);
      base = v.assets.ensure({ ...a.src, key, paintKey: undefined });
      v.hold.add(key);
      await v.bake();
    }
    const q = new Session(s, v, o, p, base, kind);
    q.prep = prep;
    return q;
  }
  private constructor(s: Studio, v: View, o: Obj, p: Packed, a: Asset, kind: Kind) {
    this.s = s;
    this.v = v;
    this.o = o;
    this.id = o.id;
    this.kind = kind;
    this.src = p;
    this.asset = a;
    v.hold.add(a.key);
    const c = (this.c = a.src.geo as Cooked);
    this.m = unpack(p);
    this.geo = v.assets.baker.geometry({ ...c, position: c.position.slice(), normal: c.normal.slice() });
    const d = Math.hypot(...c.size);
    this.mats = a.src.mats.map((m) => surface(m, v.stage.U, d, c.density, flatColor(m)));
    this.mesh = new THREE.Mesh(this.geo, this.mats);
    if (kind === 'esculpir') {
      this.clay = new Clay(this.m);
      this.bvh = new BVH(this.m.share({ P: this.clay.P }));
      this.fans();
    } else {
      this.bvh = new BVH(this.m);
      this.canvas(o.paint ? (s.data.get(o.paint) as PaintData) : null);
    }
    this.dress();
    v.stand(o.id, this.mesh);
    v.select([]);
    this.timer = setInterval(() => this.dress(), 400) as any;
    this.ring = document.createElement('div');
    this.ring.className = 'ring';
    v.canvas.parentElement!.append(this.ring);
    this.grab0 = v.cam.grab;
    v.cam.grab = this.down;
    v.canvas.addEventListener('pointermove', this.move);
    v.canvas.addEventListener('pointerup', this.up);
    v.canvas.addEventListener('pointercancel', this.up);
    v.canvas.addEventListener('pointerleave', this.leave);
  }
  /** veste as texturas assim que ficam prontas */
  private dress() {
    const t = this.asset.tex;
    if (!t || t === this.tex) return;
    this.tex = t;
    for (const m of this.mats) applyTextures(m, t);
    this.v.invalidate();
  }
  /** faces da malha em trabalho */
  get faces() {
    return this.m.nF;
  }
  /** a peça mudou por fora (receita, desfazer)? */
  get lost() {
    const o = this.s.objs.value.find((q) => q.id === this.id);
    return (
      this.live && (!o || o.mesh !== this.o.mesh || o.paint !== this.o.paint || JSON.stringify(o.mats) !== JSON.stringify(this.o.mats))
    );
  }

  /* ---------- gestos ---------- */
  private aim() {
    const g = this.v.nodes.get(this.id)!.g;
    g.updateWorldMatrix(true, false);
    this.inv.copy(g.matrixWorld).invert();
    this.scale = Math.cbrt(Math.abs(g.matrixWorld.determinant())) || 1;
  }
  private touch(x: number, y: number): Touch | null {
    const r = this.v.ray(x, y),
      o = r.o.clone().applyMatrix4(this.inv),
      d = r.d.clone().applyMatrix3(new THREE.Matrix3().setFromMatrix4(this.inv)),
      h = this.bvh.raycast([o.x, o.y, o.z], [d.x, d.y, d.z]);
    if (!h) return null;
    const cam = this.v.cam.cam,
      f = new THREE.Vector3(0, 0, -1).transformDirection(cam.matrixWorld),
      px = (2 * Math.tan((cam.fov * Math.PI) / 360) * h.d * f.dot(r.d)) / (this.v.canvas.clientHeight || 1);
    return { p: h.p, n: h.n, f: h.face, r: (B.size.value * px) / this.scale };
  }
  private halo(x: number, y: number, on: boolean) {
    const b = this.v.canvas.getBoundingClientRect(),
      r = B.size.value,
      s = this.ring.style;
    s.display = on && !(this.kind === 'pintar' && (B.paint.value === 'gotas' || B.paint.value === 'balde')) ? 'block' : 'none';
    s.width = s.height = 2 * r + 'px';
    s.transform = `translate(${x - b.left - r}px,${y - b.top - r}px)`;
  }
  private down = (e: PointerEvent): boolean => {
    if (this.stroke) {
      // segundo dedo: o traço vira movimento de câmera
      const q = this.stroke;
      this.abort();
      this.v.cam.take(q.id, q.x, q.y);
      return false;
    }
    if (e.button !== 0) return false;
    this.aim();
    const t = this.touch(e.clientX, e.clientY);
    if (!t) return false;
    try {
      this.v.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* ponteiro sintético */
    }
    this.halo(e.clientX, e.clientY, true);
    if (this.kind === 'pintar' && B.paint.value === 'gotas') {
      this.pickColor(t);
      return true;
    }
    this.stroke = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, last: t };
    if (this.kind === 'esculpir') {
      this.mark.clear();
      if (B.sculpt.value === 'grab' && !e.shiftKey) {
        const w = new THREE.Vector3(...t.p).applyMatrix4(this.v.nodes.get(this.id)!.g.matrixWorld),
          f = new THREE.Vector3(0, 0, -1).transformDirection(this.v.cam.cam.matrixWorld);
        this.plane.setFromNormalAndCoplanarPoint(f, w);
        this.from.copy(w);
        const o = { r: t.r, k: B.force.value * 0.8 + 0.2, n: t.n };
        this.note(this.clay.hold(t.p, o));
        if (B.mirror.value) this.note(this.clay.hold([-t.p[0], t.p[1], t.p[2]], { ...o, n: [-t.n[0], t.n[1], t.n[2]] }, true));
      } else this.press(t, e);
    } else {
      this.wipe();
      this.tint();
      if (B.paint.value === 'balde') {
        this.brush(null, null);
        this.finishStroke();
      } else this.brush(t, t);
    }
    return true;
  };
  private move = (e: PointerEvent) => {
    const q = this.stroke;
    if (!q) {
      if (e.pointerType !== 'touch') this.halo(e.clientX, e.clientY, e.buttons === 0);
      return;
    }
    if (e.pointerId !== q.id) return;
    this.halo(e.clientX, e.clientY, true);
    const L = e.getCoalescedEvents?.() ?? [];
    for (const c of L.length ? L : [e]) this.trail(c, e);
    q.x = e.clientX;
    q.y = e.clientY;
    this.v.invalidate(true);
  };
  private trail(c: PointerEvent, e: PointerEvent) {
    const q = this.stroke!;
    if (this.kind === 'pintar') {
      const t = this.touch(c.clientX, c.clientY);
      if (t) {
        // salto por cima de um vão: começa outro trecho em vez de riscar o vazio
        const far = q.last && Math.hypot(t.p[0] - q.last.p[0], t.p[1] - q.last.p[1], t.p[2] - q.last.p[2]) > t.r * 6 + 1e-6;
        this.brush(q.last && !far ? q.last : t, t);
      }
      q.last = t;
      q.x = c.clientX;
      q.y = c.clientY;
      return;
    }
    if (B.sculpt.value === 'grab' && !e.shiftKey) {
      const r = this.v.ray(c.clientX, c.clientY),
        p = new THREE.Ray(r.o, r.d).intersectPlane(this.plane, new THREE.Vector3());
      if (!p) return;
      const d = p.sub(this.from).applyMatrix3(new THREE.Matrix3().setFromMatrix4(this.inv));
      this.flush(this.clay.update(this.clay.pull([d.x, d.y, d.z])));
      return;
    }
    const dx = c.clientX - q.x,
      dy = c.clientY - q.y,
      step = Math.max(2, B.size.value * 0.2),
      n = Math.min(24, Math.floor(Math.hypot(dx, dy) / step));
    if (!n) return;
    const x = q.x,
      y = q.y;
    for (let i = 1; i <= n; i++) {
      q.x = x + (dx * i) / n;
      q.y = y + (dy * i) / n;
      const t = this.touch(q.x, q.y);
      if (t) this.press(t, c);
    }
  }
  private up = (e: PointerEvent) => {
    if (!this.stroke || e.pointerId !== this.stroke.id) return;
    if (e.pointerType === 'touch') this.halo(0, 0, false);
    this.finishStroke();
  };
  private leave = () => this.halo(0, 0, false);
  private finishStroke() {
    this.stroke = null;
    if (this.kind === 'esculpir') {
      this.clay.drop();
      if (this.mark.size) {
        const i = Int32Array.from(this.mark.keys()),
          p = new Float32Array(i.length * 3);
        let k = 0;
        for (const v of this.mark.values()) p.set(v, 3 * k++);
        this.past.push({ i, p });
        this.future = [];
        this.mark.clear();
      }
      this.rebound();
    } else this.merge();
    this.tell();
    this.v.invalidate();
  }
  private abort() {
    this.stroke = null;
    this.halo(0, 0, false);
    if (this.kind === 'esculpir') {
      this.clay.drop();
      const L = [...this.mark.keys()];
      for (const [i, p] of this.mark) this.clay.P.set(p, 3 * i);
      this.mark.clear();
      this.flush(this.clay.update(L));
      this.rebound();
    } else this.wipe();
    this.v.invalidate();
  }
  private tell() {
    const [a, b] = this.kind === 'esculpir' ? [this.past, this.future] : [this.old, this.next];
    this.can.value = { undo: a.length > 0, redo: b.length > 0 };
  }

  /* ---------- escultura ---------- */
  /** liga cada vértice da malha aos vértices desenhados, e cada normal às faces que a formam */
  private fans() {
    const { src, index, triFace, normal } = this.c,
      nR = src.length,
      nV = this.m.nV,
      rs = new Int32Array(nV + 1),
      gid = new Int32Array(nR);
    for (let i = 0; i < nR; i++) rs[src[i] + 1]++;
    for (let i = 0; i < nV; i++) rs[i + 1] += rs[i];
    const o = rs.slice(),
      rv = new Int32Array(nR);
    for (let i = 0; i < nR; i++) rv[o[src[i]]++] = i;
    let ng = 0;
    for (let v = 0; v < nV; v++)
      for (let a = rs[v]; a < rs[v + 1]; a++) {
        const i = 3 * rv[a];
        let g = -1;
        for (let b = rs[v]; b < a && g < 0; b++) {
          const j = 3 * rv[b];
          if (normal[i] * normal[j] + normal[i + 1] * normal[j + 1] + normal[i + 2] * normal[j + 2] > 0.9995) g = gid[rv[b]];
        }
        gid[rv[a]] = g < 0 ? ng++ : g;
      }
    const gs = new Int32Array(ng + 1),
      last = new Int32Array(ng).fill(-1),
      each = (f: (g: number, t: number) => void) => {
        last.fill(-1);
        for (let t = 0; t < triFace.length; t++)
          for (let k = 0; k < 3; k++) {
            const g = gid[index[3 * t + k]];
            if (last[g] === triFace[t]) continue;
            last[g] = triFace[t];
            f(g, triFace[t]);
          }
      };
    each((g) => gs[g + 1]++);
    for (let i = 0; i < ng; i++) gs[i + 1] += gs[i];
    const w = gs.slice(),
      gf = new Int32Array(gs[ng]);
    each((g, f) => (gf[w[g]++] = f));
    Object.assign(this, { rs, rv, gid, gs, gf });
  }
  private note(L: number[]) {
    for (const i of L) if (!this.mark.has(i)) this.mark.set(i, this.clay.at(i));
  }
  private press(t: Touch, e: PointerEvent) {
    const pen = e.pointerType === 'pen' ? 0.25 + 0.95 * e.pressure : 1,
      kind: BrushKind = e.shiftKey ? 'smooth' : B.sculpt.value,
      o = { r: t.r, k: Math.min(1, B.force.value * pen), sign: B.dig.value !== (e.ctrlKey || e.metaKey) ? -1 : 1, n: t.n },
      l = this.stroke?.last?.p ?? t.p,
      d: V3 = [t.p[0] - l[0], t.p[1] - l[1], t.p[2] - l[2]],
      go = (p: V3, n: V3, dir: V3) => {
        this.note(this.clay.near(p, o.r, n).i);
        this.flush(this.clay.update(this.clay.dab(kind, p, { ...o, n, dir })));
      };
    go(t.p, t.n, d);
    if (B.mirror.value && Math.abs(t.p[0]) > 1e-6) go([-t.p[0], t.p[1], t.p[2]], [-t.n[0], t.n[1], t.n[2]], [-d[0], d[1], d[2]]);
    if (this.stroke) this.stroke.last = t;
    if (performance.now() - this.stale > 90) this.rebound();
  }
  /** leva os vértices mudados para a placa de vídeo */
  private flush(L: number[]) {
    if (!L.length) return;
    const { rs, rv, gid, gs, gf } = this,
      { P, FN } = this.clay,
      A = this.geo.getAttribute('position') as THREE.BufferAttribute,
      N = this.geo.getAttribute('normal') as THREE.BufferAttribute,
      a = A.array as Float32Array,
      n = N.array as Float32Array;
    for (const v of L)
      for (let q = rs[v]; q < rs[v + 1]; q++) {
        const r = 3 * rv[q],
          g = gid[rv[q]];
        a[r] = P[3 * v];
        a[r + 1] = P[3 * v + 1];
        a[r + 2] = P[3 * v + 2];
        let x = 0,
          y = 0,
          z = 0;
        for (let k = gs[g]; k < gs[g + 1]; k++) {
          const f = 3 * gf[k];
          x += FN[f];
          y += FN[f + 1];
          z += FN[f + 2];
        }
        const l = Math.sqrt(x * x + y * y + z * z);
        if (l > 1e-20) {
          n[r] = x / l;
          n[r + 1] = y / l;
          n[r + 2] = z / l;
        }
      }
    A.needsUpdate = N.needsUpdate = true;
    this.v.invalidate(true);
  }
  private rebound() {
    this.bvh.refit();
    this.stale = performance.now();
    this.geo.boundingBox = this.geo.boundingSphere = null;
  }
  private swapStroke(from: typeof this.past, to: typeof this.past) {
    const s = from.pop();
    if (!s) return;
    const now = new Float32Array(s.p.length);
    for (let k = 0; k < s.i.length; k++) {
      now.set(this.clay.at(s.i[k]), 3 * k);
      this.clay.P.set(s.p.subarray(3 * k, 3 * k + 3), 3 * s.i[k]);
    }
    to.push({ i: s.i, p: now });
    this.flush(this.clay.update([...s.i]));
    this.rebound();
  }

  /* ---------- pintura ---------- */
  private target() {
    return new THREE.WebGLRenderTarget(this.res, this.res, {
      count: 2,
      depthBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
  }
  private draw(m: THREE.RawShaderMaterial, to: THREE.WebGLRenderTarget) {
    const r = this.v.r,
      was = r.getRenderTarget(),
      auto = r.autoClear;
    this.quad.material = m;
    r.autoClear = false;
    r.setRenderTarget(to);
    r.render(this.quad, this.flat);
    r.setRenderTarget(was);
    r.autoClear = auto;
  }
  private canvas(old: PaintData | null) {
    const { index, triFace, uv } = this.c,
      want = Math.max(old?.res ?? 0, Math.min(2048, Math.max(512, this.asset.tex?.res ?? 1024)));
    this.res = want;
    this.quad.geometry = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    );
    this.quad.frustumCulled = false;
    this.layer = this.target();
    this.mask = new THREE.WebGLRenderTarget(want, want, {
      depthBuffer: false,
      format: THREE.RedFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
    const load = (u: Uint8Array | null) => {
        if (!old || !u) return null;
        const t = new THREE.DataTexture(inflateSync(u), old.res, old.res);
        t.minFilter = t.magFilter = THREE.LinearFilter;
        t.needsUpdate = true;
        return t;
      },
      a = load(old?.color ?? null),
      b = load(old?.surf ?? null),
      cp = raw(FULL, COPY, {
        tC: { value: a },
        tS: { value: b },
        uHas: { value: new THREE.Vector2(a ? 1 : 0, b ? 1 : 0) },
        uSz: { value: new THREE.Vector2(want, want) },
      });
    this.draw(cp, this.layer);
    cp.dispose();
    a?.dispose();
    b?.dispose();
    // triângulos de cada face, para redesenhar só o que o pincel toca
    const nF = this.m.nF,
      s = new Int32Array(nF + 1);
    for (const f of triFace) s[f + 1]++;
    for (let i = 0; i < nF; i++) s[i + 1] += s[i];
    const w = s.slice();
    this.triS = s;
    this.tris = new Int32Array(triFace.length);
    for (let t = 0; t < triFace.length; t++) this.tris[w[triFace[t]]++] = t;
    const g = new THREE.InstancedBufferGeometry();
    g.instanceCount = 10;
    g.setAttribute('position', new THREE.BufferAttribute(this.c.position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.c.normal, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(index.length), 1));
    this.dab = new THREE.Mesh(
      g,
      raw(
        VERT,
        DAB,
        {
          uA: { value: new THREE.Vector3() },
          uB: { value: new THREE.Vector3() },
          uEye: { value: new THREE.Vector3() },
          uR: { value: 1 },
          uHard: { value: 0.5 },
          uAll: { value: 0 },
          uPx: { value: 2 / want },
        },
        {
          blending: THREE.CustomBlending,
          blendEquation: THREE.MaxEquation,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneFactor,
          transparent: true,
        },
      ),
    );
    this.dab.frustumCulled = false;
    this.U = {
      uPc: { value: this.layer.textures[0] },
      uPs: { value: this.layer.textures[1] },
      uPm: { value: this.mask.texture },
      uPcol: { value: new THREE.Vector4() },
      uPsurf: { value: new THREE.Vector4() },
    };
    for (const m of this.mats) paintable(m, this.U);
    this.wipe();
  }
  private wipe() {
    const r = this.v.r,
      was = r.getRenderTarget();
    r.setRenderTarget(this.mask);
    r.setClearColor(0, 0);
    r.clear(true, false, false);
    r.setRenderTarget(was);
  }
  private tint() {
    const [r, g, b] = hex(B.color.value);
    this.U.uPcol.value.set(r, g, b, B.cover.value);
    this.U.uPsurf.value.set(
      B.rough.value,
      B.metal.value,
      B.surf.value || B.paint.value === 'borracha' ? 1 : 0,
      B.paint.value === 'borracha' ? 1 : 0,
    );
  }
  /** pinta o trecho a–b na máscara do traço; sem pontos, a peça inteira */
  private brush(a: Touch | null, b: Touch | null) {
    const g = this.dab.geometry,
      u = this.dab.material.uniforms,
      I = g.index!,
      out = I.array as Uint32Array,
      r = this.v.r,
      { index } = this.c,
      shot = () => {
        const was = r.getRenderTarget(),
          auto = r.autoClear;
        r.autoClear = false;
        r.setRenderTarget(this.mask);
        r.render(this.dab, this.flat);
        r.setRenderTarget(was);
        r.autoClear = auto;
      };
    if (!a || !b) {
      out.set(index);
      I.clearUpdateRanges();
      I.needsUpdate = true;
      g.setDrawRange(0, index.length);
      u.uAll.value = 1;
      shot();
      u.uAll.value = 0;
      this.v.invalidate();
      return;
    }
    const eye = this.v.cam.cam.position.clone().applyMatrix4(this.inv),
      texel = 1 / (this.c.density * this.res),
      R = Math.max(b.r, texel);
    for (const f of B.mirror.value ? [1, -1] : [1]) {
      const p: V3 = [a.p[0] * f, a.p[1], a.p[2]],
        q: V3 = [b.p[0] * f, b.p[1], b.p[2]];
      let n = 0;
      for (const F of this.bvh.around(p, q, R))
        for (let t = this.triS[F]; t < this.triS[F + 1]; t++) for (let k = 0; k < 3; k++) out[n++] = index[3 * this.tris[t] + k];
      if (!n) continue;
      I.clearUpdateRanges();
      I.addUpdateRange(0, n);
      I.needsUpdate = true;
      g.setDrawRange(0, n);
      u.uA.value.set(...p);
      u.uB.value.set(...q);
      u.uEye.value.set(eye.x * f, eye.y, eye.z);
      u.uR.value = R;
      u.uHard.value = Math.min(B.hard.value * 0.98, Math.max(0, 1 - (texel * 1.5) / R));
      shot();
    }
    this.v.invalidate(true);
  }
  /** junta o traço à camada, guardando a anterior para desfazer */
  private merge() {
    const to = this.target(),
      m = raw(FULL, MERGE, {
        tC: { value: this.layer.textures[0] },
        tS: { value: this.layer.textures[1] },
        tM: { value: this.mask.texture },
        uPcol: { value: this.U.uPcol.value },
        uPsurf: { value: this.U.uPsurf.value },
      });
    this.draw(m, to);
    m.dispose();
    this.old.push(this.layer);
    this.next.forEach((t) => t.dispose());
    this.next = [];
    const max = Math.max(4, Math.floor(2e8 / (this.res * this.res * 8)));
    while (this.old.length > max) this.old.shift()!.dispose();
    this.show(to);
    this.wipe();
    this.strokes++;
  }
  private show(t: THREE.WebGLRenderTarget) {
    this.layer = t;
    this.U.uPc.value = t.textures[0];
    this.U.uPs.value = t.textures[1];
  }
  /** conta-gotas: a cor que está na peça, com a pintura por cima */
  private pickColor(t: Touch) {
    const T = this.asset.tex;
    if (!T) return;
    const { index, position: P, uv } = this.c;
    for (let k = this.triS[t.f]; k < this.triS[t.f + 1]; k++) {
      const [a, b, c] = [0, 1, 2].map((q) => index[3 * this.tris[k] + q]),
        A = new THREE.Vector3().fromArray(P, 3 * a),
        w = THREE.Triangle.getBarycoord(
          new THREE.Vector3(...t.p),
          A,
          new THREE.Vector3().fromArray(P, 3 * b),
          new THREE.Vector3().fromArray(P, 3 * c),
          new THREE.Vector3(),
        );
      if (!w || Math.min(w.x, w.y, w.z) < -0.01) continue;
      const u = uv[2 * a] * w.x + uv[2 * b] * w.y + uv[2 * c] * w.z,
        v = uv[2 * a + 1] * w.x + uv[2 * b + 1] * w.y + uv[2 * c + 1] * w.z,
        rd = (rt: THREE.WebGLRenderTarget, n: number) => {
          const o = new Uint8Array(4);
          this.v.r.readRenderTargetPixels(
            rt,
            Math.min(n - 1, Math.floor(u * n)),
            Math.min(n - 1, Math.floor(v * n)),
            1,
            1,
            o,
            undefined,
            0,
          );
          return o;
        },
        x = rd(T.rt, T.res),
        l = rd(this.layer, this.res);
      B.color.value =
        '#' +
        [0, 1, 2]
          .map((i) =>
            Math.min(255, Math.round(x[i] * (1 - l[3] / 255) + l[i]))
              .toString(16)
              .padStart(2, '0'),
          )
          .join('');
      B.paint.value = 'pincel';
      return;
    }
  }

  /* ---------- fim ---------- */
  undo() {
    if (this.stroke) return;
    if (this.kind === 'esculpir') this.swapStroke(this.past, this.future);
    else {
      const t = this.old.pop();
      if (!t) return;
      this.next.push(this.layer);
      this.show(t);
      this.strokes++;
    }
    this.tell();
    this.v.invalidate();
  }
  redo() {
    if (this.stroke) return;
    if (this.kind === 'esculpir') this.swapStroke(this.future, this.past);
    else {
      const t = this.next.pop();
      if (!t) return;
      this.old.push(this.layer);
      this.show(t);
      this.strokes++;
    }
    this.tell();
    this.v.invalidate();
  }
  /** a malha com a abertura de textura presa a ela, para a pintura continuar no lugar */
  private pinned(m: Mesh): Mesh {
    if (this.src.uvKeep) return m;
    const { S, C } = m,
      { src, index, triFace, uv } = this.c,
      out = new Float32Array(C.length * 2);
    for (let t = 0; t < triFace.length; t++)
      for (let k = 0; k < 3; k++) {
        const r = index[3 * t + k];
        for (let c = S[triFace[t]]; c < S[triFace[t] + 1]; c++)
          if (C[c] === src[r]) {
            out[2 * c] = uv[2 * r];
            out[2 * c + 1] = uv[2 * r + 1];
          }
      }
    const q = m.share({ uv: out });
    q.uvKeep = -1;
    return q;
  }
  /** guarda o trabalho no projeto; um passo só de desfazer */
  async finish() {
    if (!this.live) return;
    const s = this.s,
      id = this.id;
    if (this.kind === 'esculpir') {
      if (!this.past.length) return this.close();
      const m = this.clay.mesh(),
        p = pack(this.o.paint ? this.pinned(m) : m);
      this.detach();
      batch(() => {
        // refinar e esculpir contam como um passo só
        if (this.prep === s.doc.value) s.undo();
        s.put(id, p, meshId(p));
      });
    } else {
      if (!this.strokes) return this.close();
      const n = this.res,
        rd = (i: number) => {
          const b = new Uint8Array(n * n * 4);
          this.v.r.readRenderTargetPixels(this.layer, 0, 0, n, n, b, undefined, i);
          return b;
        },
        c = rd(0),
        q = rd(1),
        has = (b: Uint8Array) => {
          for (let i = 3; i < b.length; i += 4) if (b[i]) return true;
          return false;
        },
        any = has(c),
        sf = has(q),
        d: PaintData | null =
          any || sf ? { kind: 'paint', res: n, color: deflateSync(c, { level: 6 }), surf: sf ? deflateSync(q, { level: 6 }) : null } : null,
        p = this.src.uvKeep ? this.src : pack(this.pinned(this.m));
      this.detach();
      if (d) {
        const k = 'p' + digest([d.color, d.surf, d.res]);
        s.data.set(k, d);
        s.put(id, p, this.src.uvKeep ? this.o.mesh! : meshId(p), { paint: k });
      } else s.patch(id, { paint: undefined });
    }
    // a provisória fica na tela até a definitiva ter textura
    await s.settle();
    this.free();
  }
  /** sai sem guardar */
  close() {
    if (!this.live) return;
    this.detach();
    if (this.prep === this.s.doc.value) this.s.undo();
    this.free();
  }
  private detach() {
    this.live = false;
    clearInterval(this.timer);
    this.ring.remove();
    const c = this.v.canvas;
    this.v.cam.grab = this.grab0;
    c.removeEventListener('pointermove', this.move);
    c.removeEventListener('pointerup', this.up);
    c.removeEventListener('pointercancel', this.up);
    c.removeEventListener('pointerleave', this.leave);
  }
  private free() {
    const v = this.v;
    if (v.nodes.get(this.id)?.own === this.mesh) v.stand(this.id, null);
    v.hold.delete(this.asset.key);
    this.geo.dispose();
    this.mats.forEach((m) => m.dispose());
    if (this.kind === 'pintar') {
      [this.layer, this.mask, ...this.old, ...this.next].forEach((t) => t.dispose());
      this.dab.geometry.dispose();
      this.dab.material.dispose();
      this.quad.geometry.dispose();
    }
    v.invalidate();
  }
}
