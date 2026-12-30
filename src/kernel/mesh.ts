import { type V3, type M4, det3, invert, xf, DEG } from './math.ts';

/** Vetor tipado que cresce sozinho. */
export class GrowF {
  a: Float32Array;
  n = 0;
  constructor(cap = 64) {
    this.a = new Float32Array(cap);
  }
  need(k: number) {
    if (this.n + k > this.a.length) {
      const b = new Float32Array(Math.max(this.a.length * 2, this.n + k));
      b.set(this.a.subarray(0, this.n));
      this.a = b;
    }
  }
  push1(x: number) {
    this.need(1);
    this.a[this.n++] = x;
  }
  push2(x: number, y: number) {
    this.need(2);
    this.a[this.n++] = x;
    this.a[this.n++] = y;
  }
  push3(x: number, y: number, z: number) {
    this.need(3);
    this.a[this.n++] = x;
    this.a[this.n++] = y;
    this.a[this.n++] = z;
  }
  out() {
    return this.a.slice(0, this.n);
  }
}
export class GrowI {
  a: Uint32Array;
  n = 0;
  constructor(cap = 64) {
    this.a = new Uint32Array(cap);
  }
  need(k: number) {
    if (this.n + k > this.a.length) {
      const b = new Uint32Array(Math.max(this.a.length * 2, this.n + k));
      b.set(this.a.subarray(0, this.n));
      this.a = b;
    }
  }
  push(x: number) {
    this.need(1);
    this.a[this.n++] = x;
  }
  out() {
    return this.a.slice(0, this.n);
  }
}

export interface Attr {
  size: number;
  data: Float32Array;
}
export interface FaceInfo {
  i: number;
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  area: number;
  group: string;
  sides: number;
  center: V3;
  normal: V3;
  verts: number[];
}
export interface VertInfo {
  i: number;
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  boundary: boolean;
  /** lê uma máscara da malha neste ponto, de 0 a 1 */ attr(name: string): number;
}
export interface EdgeInfo {
  i: number;
  a: number;
  b: number;
  pa: V3;
  pb: V3;
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  length: number;
  angle: number;
  convex: boolean;
  boundary: boolean;
  f0: number;
  f1: number;
  crease: number;
}
export type FaceSel = ArrayLike<number> | ((f: FaceInfo) => any) | string | null | undefined;
export type VertSel = ArrayLike<number> | ((v: VertInfo) => any) | null | undefined;
export type EdgeSel = ArrayLike<number> | ((e: EdgeInfo) => any) | null | undefined;

/** ponto da malha entregue às funções de seleção, cor, máscara e deslocamento */
export class Vtx implements VertInfo {
  i: number;
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  boundary: boolean;
  private m: Mesh;
  constructor(m: Mesh, i: number, P: Float32Array, N: Float32Array, boundary = false) {
    this.m = m;
    this.i = i;
    this.x = P[3 * i];
    this.y = P[3 * i + 1];
    this.z = P[3 * i + 2];
    this.nx = N[3 * i];
    this.ny = N[3 * i + 1];
    this.nz = N[3 * i + 2];
    this.boundary = boundary;
  }
  attr(name: string): number {
    const a = this.m.attrs[name];
    return a ? a.data[this.i * a.size] : 0;
  }
}
export const ekey = (a: number, b: number) => (a < b ? a * 134217728 + b : b * 134217728 + a);
export const ekeyA = (k: number) => Math.floor(k / 134217728);
export const ekeyB = (k: number) => k % 134217728;

/** Topologia: tabela de arestas e vizinhanças. */
export class Topo {
  nE = 0;
  ea: Int32Array;
  eb: Int32Array;
  f0: Int32Array;
  f1: Int32Array;
  cnt: Uint8Array;
  /** aresta que sai de cada canto (canto c -> próximo canto) */ ce: Int32Array;
  /** face de cada canto */ cf: Int32Array;
  private vfS?: Int32Array;
  private vfC?: Int32Array;
  m: Mesh;
  constructor(m: Mesh) {
    this.m = m;
    const { S, C } = m,
      nC = C.length,
      nF = m.nF;
    let cap = 16;
    while (cap < nC * 2 + 8) cap <<= 1;
    const tab = new Int32Array(cap).fill(-1),
      mask = cap - 1;
    const ea = new Int32Array(nC),
      eb = new Int32Array(nC),
      f0 = new Int32Array(nC).fill(-1),
      f1 = new Int32Array(nC).fill(-1),
      cnt = new Uint8Array(nC);
    const ce = new Int32Array(nC),
      cf = new Int32Array(nC);
    let nE = 0;
    for (let f = 0; f < nF; f++)
      for (let s = S[f], e = S[f + 1], c = s; c < e; c++) {
        cf[c] = f;
        let a = C[c],
          b = C[c + 1 < e ? c + 1 : s];
        if (a > b) {
          const t = a;
          a = b;
          b = t;
        }
        let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) & mask,
          id = tab[h];
        while (id >= 0 && (ea[id] !== a || eb[id] !== b)) {
          h = (h + 1) & mask;
          id = tab[h];
        }
        if (id < 0) {
          id = nE++;
          tab[h] = id;
          ea[id] = a;
          eb[id] = b;
        }
        if (cnt[id] === 0) f0[id] = f;
        else if (cnt[id] === 1) f1[id] = f;
        if (cnt[id] < 255) cnt[id]++;
        ce[c] = id;
      }
    this.nE = nE;
    this.ea = ea.slice(0, nE);
    this.eb = eb.slice(0, nE);
    this.f0 = f0.slice(0, nE);
    this.f1 = f1.slice(0, nE);
    this.cnt = cnt.slice(0, nE);
    this.ce = ce;
    this.cf = cf;
  }
  /** cantos ao redor de cada vértice (CSR) */
  vc(): { s: Int32Array; c: Int32Array } {
    if (!this.vfS) {
      const nV = this.m.nV,
        C = this.m.C,
        s = new Int32Array(nV + 1);
      for (let i = 0; i < C.length; i++) s[C[i] + 1]++;
      for (let i = 0; i < nV; i++) s[i + 1] += s[i];
      const o = s.slice(),
        c = new Int32Array(C.length);
      for (let i = 0; i < C.length; i++) c[o[C[i]]++] = i;
      this.vfS = s;
      this.vfC = c;
    }
    return { s: this.vfS!, c: this.vfC! };
  }
  edge(a: number, b: number): number {
    const { s, c } = this.vc(),
      { S, C } = this.m;
    for (const v of [a, b])
      for (let i = s[v]; i < s[v + 1]; i++) {
        const e = this.ce[c[i]];
        if ((this.ea[e] === a && this.eb[e] === b) || (this.ea[e] === b && this.eb[e] === a)) return e;
      }
    return -1;
  }
  next(c: number) {
    const f = this.cf[c],
      { S } = this.m;
    return c + 1 < S[f + 1] ? c + 1 : S[f];
  }
  prev(c: number) {
    const f = this.cf[c],
      { S } = this.m;
    return c > S[f] ? c - 1 : S[f + 1] - 1;
  }
  get closed() {
    for (let e = 0; e < this.nE; e++) if (this.cnt[e] !== 2) return false;
    return true;
  }
}

/** Malha poligonal (n-gons). Imutável por convenção: toda operação devolve outra malha. */
export class Mesh {
  P: Float32Array;
  S: Uint32Array;
  C: Uint32Array;
  G: Uint16Array;
  uv: Float32Array | null = null;
  st: Float32Array | null = null;
  groups: string[] = [''];
  attrs: Record<string, Attr> = {};
  crease: Map<number, number> | null = null;
  /** st veio de um arquivo (coordenadas de imagem), não está em metros */
  stRaw = false;
  /** uv já é um atlas pronto (fios); o valor é o lado de textura que basta */
  uvKeep = 0;
  /** as cascas que são espelho uma da outra em z dividem a mesma área da textura */
  twin = false;
  /** ângulo (graus) acima do qual a aresta fica viva no sombreamento */
  smooth = 40;
  /** faces criadas pela última operação (topo, lados…) */
  last: Record<string, number[]> = {};
  private _t?: Topo;
  private _fn?: Float32Array;
  private _vn?: Float32Array;
  constructor(P: ArrayLike<number>, S: ArrayLike<number>, C: ArrayLike<number>, G?: ArrayLike<number>) {
    this.P = P instanceof Float32Array ? P : Float32Array.from(P);
    this.S = S instanceof Uint32Array ? S : Uint32Array.from(S);
    this.C = C instanceof Uint32Array ? C : Uint32Array.from(C);
    this.G = G ? (G instanceof Uint16Array ? G : Uint16Array.from(G)) : new Uint16Array(this.S.length - 1);
  }
  static from(verts: V3[] | ArrayLike<number>, faces: number[][]): Mesh {
    const P =
      typeof (verts as any)[0] === 'number' || verts.length === 0
        ? Float32Array.from(verts as ArrayLike<number>)
        : Float32Array.from((verts as V3[]).flat());
    const S = new Uint32Array(faces.length + 1);
    let n = 0;
    faces.forEach((f, i) => {
      n += f.length;
      S[i + 1] = n;
    });
    const C = new Uint32Array(n);
    let k = 0;
    for (const f of faces)
      for (const v of f) {
        if (!(v >= 0 && v < P.length / 3)) throw new Error(`Face usa o vértice ${v}, mas só existem ${P.length / 3}.`);
        C[k++] = v;
      }
    return new Mesh(P, S, C);
  }
  static empty() {
    return new Mesh(new Float32Array(0), new Uint32Array(1), new Uint32Array(0));
  }
  get nV() {
    return this.P.length / 3;
  }
  get nF() {
    return this.S.length - 1;
  }
  get nT() {
    return this.C.length - 2 * this.nF;
  }
  get topo(): Topo {
    return (this._t ??= new Topo(this));
  }
  /** cópia rasa: compartilha buffers que não mudam */
  share(over: Partial<Pick<Mesh, 'P' | 'S' | 'C' | 'G' | 'uv' | 'st' | 'groups' | 'attrs' | 'crease' | 'smooth' | 'last'>> = {}): Mesh {
    const m = new Mesh(over.P ?? this.P, over.S ?? this.S, over.C ?? this.C, over.G ?? this.G);
    m.uv = over.uv !== undefined ? over.uv : this.uv;
    m.st = over.st !== undefined ? over.st : this.st;
    m.groups = over.groups ?? this.groups;
    m.attrs = over.attrs ?? this.attrs;
    m.crease = over.crease !== undefined ? over.crease : this.crease;
    m.smooth = over.smooth ?? this.smooth;
    m.stRaw = this.stRaw;
    m.twin = this.twin;
    m.uvKeep = over.C || over.S || over.uv ? 0 : this.uvKeep;
    m.last = over.last ?? {};
    if (!over.S && !over.C) m._t = this._t && Object.assign(Object.create(Topo.prototype), this._t, { m });
    return m;
  }
  p(i: number): V3 {
    return [this.P[3 * i], this.P[3 * i + 1], this.P[3 * i + 2]];
  }
  face(f: number): number[] {
    return Array.from(this.C.subarray(this.S[f], this.S[f + 1]));
  }
  /** normal de Newell por face (não normalizada = 2*área) já dividida em unitária + área */
  faceNormals(): Float32Array {
    if (this._fn) return this._fn;
    const { P, S, C, nF } = this,
      N = new Float32Array(nF * 4);
    for (let f = 0; f < nF; f++) {
      let x = 0,
        y = 0,
        z = 0;
      const s = S[f],
        e = S[f + 1];
      const o = 3 * C[s],
        ox = P[o],
        oy = P[o + 1],
        oz = P[o + 2];
      for (let c = s + 1; c < e - 1; c++) {
        const a = 3 * C[c],
          b = 3 * C[c + 1];
        const ax = P[a] - ox,
          ay = P[a + 1] - oy,
          az = P[a + 2] - oz,
          bx = P[b] - ox,
          by = P[b + 1] - oy,
          bz = P[b + 2] - oz;
        x += ay * bz - az * by;
        y += az * bx - ax * bz;
        z += ax * by - ay * bx;
      }
      const l = Math.sqrt(x * x + y * y + z * z);
      if (l > 1e-30) {
        N[4 * f] = x / l;
        N[4 * f + 1] = y / l;
        N[4 * f + 2] = z / l;
      }
      N[4 * f + 3] = l / 2;
    }
    return (this._fn = N);
  }
  /** normais por vértice ponderadas por ângulo */
  vertNormals(): Float32Array {
    if (this._vn) return this._vn;
    const { P, S, C, nF } = this,
      FN = this.faceNormals(),
      N = new Float32Array(this.P.length);
    for (let f = 0; f < nF; f++) {
      const s = S[f],
        e = S[f + 1],
        nx = FN[4 * f],
        ny = FN[4 * f + 1],
        nz = FN[4 * f + 2];
      for (let c = s; c < e; c++) {
        const v = 3 * C[c],
          a = 3 * C[c > s ? c - 1 : e - 1],
          b = 3 * C[c + 1 < e ? c + 1 : s];
        let ax = P[a] - P[v],
          ay = P[a + 1] - P[v + 1],
          az = P[a + 2] - P[v + 2],
          bx = P[b] - P[v],
          by = P[b + 1] - P[v + 1],
          bz = P[b + 2] - P[v + 2];
        const la = Math.sqrt(ax * ax + ay * ay + az * az),
          lb = Math.sqrt(bx * bx + by * by + bz * bz);
        if (la < 1e-20 || lb < 1e-20) continue;
        const d = (ax * bx + ay * by + az * bz) / (la * lb),
          w = Math.acos(d < -1 ? -1 : d > 1 ? 1 : d);
        N[v] += nx * w;
        N[v + 1] += ny * w;
        N[v + 2] += nz * w;
      }
    }
    for (let i = 0; i < N.length; i += 3) {
      const l = Math.sqrt(N[i] ** 2 + N[i + 1] ** 2 + N[i + 2] ** 2) || 1;
      N[i] /= l;
      N[i + 1] /= l;
      N[i + 2] /= l;
    }
    return (this._vn = N);
  }
  faceCenter(f: number): V3 {
    let x = 0,
      y = 0,
      z = 0;
    const s = this.S[f],
      e = this.S[f + 1];
    for (let c = s; c < e; c++) {
      const v = 3 * this.C[c];
      x += this.P[v];
      y += this.P[v + 1];
      z += this.P[v + 2];
    }
    const n = e - s || 1;
    return [x / n, y / n, z / n];
  }
  faceInfo(f: number): FaceInfo {
    const N = this.faceNormals(),
      c = this.faceCenter(f),
      n: V3 = [N[4 * f], N[4 * f + 1], N[4 * f + 2]];
    return {
      i: f,
      x: c[0],
      y: c[1],
      z: c[2],
      nx: n[0],
      ny: n[1],
      nz: n[2],
      area: N[4 * f + 3],
      group: this.groups[this.G[f]] ?? '',
      sides: this.S[f + 1] - this.S[f],
      center: c,
      normal: n,
      verts: this.face(f),
    };
  }
  edgeInfo(e: number): EdgeInfo {
    const t = this.topo,
      N = this.faceNormals(),
      a = t.ea[e],
      b = t.eb[e],
      pa = this.p(a),
      pb = this.p(b),
      l = Math.hypot(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]) || 1e-12,
      f0 = t.f0[e],
      f1 = t.f1[e];
    let angle = 180,
      convex = true;
    if (f1 >= 0) {
      const d = N[4 * f0] * N[4 * f1] + N[4 * f0 + 1] * N[4 * f1 + 1] + N[4 * f0 + 2] * N[4 * f1 + 2];
      angle = Math.acos(Math.max(-1, Math.min(1, d))) / DEG;
      const c1 = this.faceCenter(f1);
      convex = (c1[0] - pa[0]) * N[4 * f0] + (c1[1] - pa[1]) * N[4 * f0 + 1] + (c1[2] - pa[2]) * N[4 * f0 + 2] <= 1e-9;
    }
    return {
      i: e,
      a,
      b,
      pa,
      pb,
      x: (pa[0] + pb[0]) / 2,
      y: (pa[1] + pb[1]) / 2,
      z: (pa[2] + pb[2]) / 2,
      dx: (pb[0] - pa[0]) / l,
      dy: (pb[1] - pa[1]) / l,
      dz: (pb[2] - pa[2]) / l,
      length: l,
      angle,
      convex,
      boundary: t.cnt[e] === 1,
      f0,
      f1,
      crease: this.crease?.get(ekey(a, b)) ?? 0,
    };
  }
  /* ---------- seleção ---------- */
  selFaces(sel: FaceSel): number[] {
    if (sel === null || sel === undefined || sel === 'all') return Array.from({ length: this.nF }, (_, i) => i);
    if (typeof sel === 'string') {
      const g = this.groups.indexOf(sel);
      const o: number[] = [];
      if (g < 0) {
        if (this.last[sel]) return this.last[sel];
        throw new Error(
          `Grupo de faces "${sel}" não existe. Grupos: ${this.groups.filter(Boolean).join(', ') || '(nenhum)'}; últimas: ${Object.keys(this.last).join(', ') || '(nenhuma)'}`,
        );
      }
      for (let f = 0; f < this.nF; f++) if (this.G[f] === g) o.push(f);
      return o;
    }
    if (typeof sel === 'function') {
      const o: number[] = [];
      for (let f = 0; f < this.nF; f++) if (this.S[f + 1] > this.S[f] && sel(this.faceInfo(f))) o.push(f);
      return o;
    }
    return Array.from(sel).filter((f) => f >= 0 && f < this.nF);
  }
  selVerts(sel: VertSel): number[] {
    if (sel === null || sel === undefined) return Array.from({ length: this.nV }, (_, i) => i);
    if (typeof sel === 'function') {
      const N = this.vertNormals(),
        P = this.P,
        t = this.topo,
        B = new Uint8Array(this.nV);
      for (let e = 0; e < t.nE; e++) if (t.cnt[e] === 1) B[t.ea[e]] = B[t.eb[e]] = 1;
      const o: number[] = [];
      for (let i = 0; i < this.nV; i++) if (sel(new Vtx(this, i, P, N, !!B[i]))) o.push(i);
      return o;
    }
    return Array.from(sel).filter((v) => v >= 0 && v < this.nV);
  }
  selEdges(sel: EdgeSel): number[] {
    const n = this.topo.nE;
    if (sel === null || sel === undefined) return Array.from({ length: n }, (_, i) => i);
    if (typeof sel === 'function') {
      const o: number[] = [];
      for (let e = 0; e < n; e++) if (sel(this.edgeInfo(e))) o.push(e);
      return o;
    }
    return Array.from(sel).filter((e) => e >= 0 && e < n);
  }
  /* ---------- medidas ---------- */
  bounds(): { min: V3; max: V3; size: V3; center: V3 } {
    const mn: V3 = [Infinity, Infinity, Infinity],
      mx: V3 = [-Infinity, -Infinity, -Infinity],
      P = this.P;
    for (let i = 0; i < P.length; i += 3)
      for (let k = 0; k < 3; k++) {
        const x = P[i + k];
        if (x < mn[k]) mn[k] = x;
        if (x > mx[k]) mx[k] = x;
      }
    if (!P.length) return { min: [0, 0, 0], max: [0, 0, 0], size: [0, 0, 0], center: [0, 0, 0] };
    return {
      min: mn,
      max: mx,
      size: [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]],
      center: [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2],
    };
  }
  volume(): number {
    let v = 0;
    const { P, S, C } = this;
    for (let f = 0; f < this.nF; f++) {
      const o = 3 * C[S[f]];
      for (let c = S[f] + 1; c < S[f + 1] - 1; c++) {
        const a = 3 * C[c],
          b = 3 * C[c + 1];
        v +=
          P[o] * (P[a + 1] * P[b + 2] - P[a + 2] * P[b + 1]) -
          P[o + 1] * (P[a] * P[b + 2] - P[a + 2] * P[b]) +
          P[o + 2] * (P[a] * P[b + 1] - P[a + 1] * P[b]);
      }
    }
    return v / 6;
  }
  area(): number {
    const N = this.faceNormals();
    let a = 0;
    for (let f = 0; f < this.nF; f++) a += N[4 * f + 3];
    return a;
  }
  /* ---------- transformações ---------- */
  transform(M: M4): Mesh {
    const P = new Float32Array(this.P.length),
      Q = this.P;
    for (let i = 0; i < P.length; i += 3) {
      const x = Q[i],
        y = Q[i + 1],
        z = Q[i + 2];
      P[i] = M[0] * x + M[4] * y + M[8] * z + M[12];
      P[i + 1] = M[1] * x + M[5] * y + M[9] * z + M[13];
      P[i + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
    }
    const own = this.attrs.normal;
    const m = this.share({
      P,
      last: this.last,
      ...(own ? { attrs: { ...this.attrs, normal: { size: 3, data: turn(own.data, M) } } } : {}),
    });
    return det3(M) < 0 ? flipFaces(m) : m;
  }
  /** nomeia faces: group(faces, nome), ou group(nome) para a malha toda. São as regiões usadas por materiais e seleções futuras */
  group(a: FaceSel | string, b?: FaceSel | string): Mesh {
    const named = typeof b === 'string',
      name = (named ? b : a) as string,
      sel = (named ? a : b) as FaceSel;
    if (typeof name !== 'string') throw new Error("group espera as faces e um nome: .group((f) => f.ny > 0.9, 'tampa')");
    const groups = this.groups.slice();
    let g = groups.indexOf(name);
    if (g < 0) {
      g = groups.length;
      groups.push(name);
    }
    const G = this.G.slice();
    for (const f of this.selFaces(sel)) G[f] = g;
    return this.share({ G, groups, last: this.last });
  }
  /** as cascas que são espelho uma da outra (z ↔ −z) passam a dividir a mesma área da textura: mais nitidez na mesma folha */
  twins(on = true): Mesh {
    const m = this.share({ last: this.last });
    m.twin = on;
    return m;
  }
  /** atributo por vértice: size 1 (máscara) ou 3 (cor linear) */
  attr(name: string, size: number, fn: (v: VertInfo, old: number[]) => number | ArrayLike<number>): Mesh {
    const n = this.nV,
      old = this.attrs[name],
      D = new Float32Array(n * size),
      N = this.vertNormals(),
      P = this.P;
    for (let i = 0; i < n; i++) {
      const o: number[] = [];
      for (let k = 0; k < size; k++) o.push(old && old.size === size ? old.data[i * size + k] : 0);
      const r = fn(new Vtx(this, i, P, N), o);
      if (typeof r === 'number') D[i * size] = r;
      else for (let k = 0; k < size; k++) D[i * size + k] = r[k];
    }
    return this.share({ attrs: { ...this.attrs, [name]: { size, data: D } }, last: this.last });
  }
}

/** gira normais guardadas na malha pela inversa transposta */
function turn(N: Float32Array, M: M4): Float32Array {
  const s = Math.sign(det3(M)) || 1,
    a = M[5] * M[10] - M[6] * M[9],
    b = M[6] * M[8] - M[4] * M[10],
    c = M[4] * M[9] - M[5] * M[8],
    d = M[2] * M[9] - M[1] * M[10],
    e = M[0] * M[10] - M[2] * M[8],
    f = M[1] * M[8] - M[0] * M[9],
    g = M[1] * M[6] - M[2] * M[5],
    h = M[2] * M[4] - M[0] * M[6],
    i = M[0] * M[5] - M[1] * M[4],
    o = new Float32Array(N.length);
  for (let k = 0; k < N.length; k += 3) {
    const x = (a * N[k] + d * N[k + 1] + g * N[k + 2]) * s,
      y = (b * N[k] + e * N[k + 1] + h * N[k + 2]) * s,
      z = (c * N[k] + f * N[k + 1] + i * N[k + 2]) * s,
      l = Math.sqrt(x * x + y * y + z * z) || 1;
    o[k] = x / l;
    o[k + 1] = y / l;
    o[k + 2] = z / l;
  }
  return o;
}
/** Inverte o sentido das faces. */
export function flipFaces(m: Mesh, sel?: FaceSel): Mesh {
  const C = m.C.slice(),
    S = m.S,
    uv = m.uv?.slice() ?? null,
    st = m.st?.slice() ?? null,
    list = sel ? m.selFaces(sel) : null,
    n = list ? list.length : m.nF;
  const swap2 = (a: Float32Array, i: number, j: number) => {
    let t = a[2 * i];
    a[2 * i] = a[2 * j];
    a[2 * j] = t;
    t = a[2 * i + 1];
    a[2 * i + 1] = a[2 * j + 1];
    a[2 * j + 1] = t;
  };
  for (let k = 0; k < n; k++) {
    const f = list ? list[k] : k;
    for (let i = S[f], j = S[f + 1] - 1; i < j; i++, j--) {
      const t = C[i];
      C[i] = C[j];
      C[j] = t;
      if (uv) swap2(uv, i, j);
      if (st) swap2(st, i, j);
    }
  }
  return m.share({ C, uv, st, last: m.last });
}

/** Montador de malhas: começa de uma malha existente (vértices + atributos) e recebe faces novas. */
export class Builder {
  p = new GrowF();
  s = new GrowI();
  c = new GrowI();
  g = new GrowI();
  uv: GrowF | null = null;
  st: GrowF | null = null;
  groups: string[];
  at: Record<string, { size: number; d: GrowF }> = {};
  crease = new Map<number, number>();
  smooth = 40;
  src?: Mesh;
  constructor(src?: Mesh) {
    this.src = src;
    this.s.push(0);
    this.groups = src ? src.groups.slice() : [''];
    if (src) {
      this.p.a = src.P.slice();
      this.p.n = src.P.length;
      this.smooth = src.smooth;
      for (const k in src.attrs) {
        const d = new GrowF(1);
        d.a = src.attrs[k].data.slice();
        d.n = d.a.length;
        this.at[k] = { size: src.attrs[k].size, d };
      }
      if (src.uv) this.uv = new GrowF(src.uv.length + 16);
      if (src.st) this.st = new GrowF(src.st.length + 16);
      if (src.crease) for (const [k, v] of src.crease) this.crease.set(k, v);
    }
  }
  get nV() {
    return this.p.n / 3;
  }
  get nF() {
    return this.s.n - 1;
  }
  gid(name: string) {
    let g = this.groups.indexOf(name);
    if (g < 0) {
      g = this.groups.length;
      this.groups.push(name);
    }
    return g;
  }
  vert(x: number, y: number, z: number): number {
    const i = this.nV;
    this.p.push3(x, y, z);
    for (const k in this.at) for (let j = 0; j < this.at[k].size; j++) this.at[k].d.push1(0);
    return i;
  }
  /** vértice = combinação de outros (posição e atributos) */
  mix(ids: ArrayLike<number>, w: ArrayLike<number>, pos?: V3): number {
    let x = 0,
      y = 0,
      z = 0;
    const P = this.p.a;
    for (let i = 0; i < ids.length; i++) {
      const v = 3 * ids[i];
      x += P[v] * w[i];
      y += P[v + 1] * w[i];
      z += P[v + 2] * w[i];
    }
    const id = this.nV;
    if (pos) this.p.push3(pos[0], pos[1], pos[2]);
    else this.p.push3(x, y, z);
    for (const k in this.at) {
      const { size, d } = this.at[k];
      for (let j = 0; j < size; j++) {
        let s = 0;
        for (let i = 0; i < ids.length; i++) s += d.a[ids[i] * size + j] * w[i];
        d.push1(s);
      }
    }
    return id;
  }
  copy(v: number, pos?: V3): number {
    return this.mix([v], [1], pos);
  }
  pos(v: number): V3 {
    const P = this.p.a;
    return [P[3 * v], P[3 * v + 1], P[3 * v + 2]];
  }
  setPos(v: number, p: V3) {
    const P = this.p.a;
    P[3 * v] = p[0];
    P[3 * v + 1] = p[1];
    P[3 * v + 2] = p[2];
  }
  face(loop: ArrayLike<number>, group = 0, uv?: ArrayLike<number> | null, st?: ArrayLike<number> | null): number {
    const f = this.nF;
    for (let i = 0; i < loop.length; i++) this.c.push(loop[i]);
    this.s.push(this.c.n);
    this.g.push(group);
    if (this.uv) for (let i = 0; i < loop.length; i++) this.uv.push2(uv ? uv[2 * i] : 0, uv ? uv[2 * i + 1] : 0);
    if (this.st) for (let i = 0; i < loop.length; i++) this.st.push2(st ? st[2 * i] : 0, st ? st[2 * i + 1] : 0);
    return f;
  }
  /** copia a face f da malha de origem, trocando vértices com o mapa dado */
  keep(f: number, map?: (v: number, c: number) => number): number {
    const m = this.src!,
      s = m.S[f],
      e = m.S[f + 1];
    for (let c = s; c < e; c++) this.c.push(map ? map(m.C[c], c) : m.C[c]);
    this.s.push(this.c.n);
    this.g.push(m.G[f]);
    if (this.uv) for (let c = s; c < e; c++) this.uv.push2(m.uv![2 * c], m.uv![2 * c + 1]);
    if (this.st) for (let c = s; c < e; c++) this.st.push2(m.st![2 * c], m.st![2 * c + 1]);
    return this.nF - 1;
  }
  build(last: Record<string, number[]> = {}, compactVerts = true): Mesh {
    const m = new Mesh(this.p.out(), this.s.out(), this.c.out(), Uint16Array.from(this.g.out()));
    m.groups = this.groups;
    m.smooth = this.smooth;
    m.stRaw = !!this.src?.stRaw;
    m.twin = !!this.src?.twin;
    m.uv = this.uv ? this.uv.out() : null;
    m.st = this.st ? this.st.out() : null;
    for (const k in this.at) m.attrs[k] = { size: this.at[k].size, data: this.at[k].d.out() };
    m.crease = this.crease.size ? this.crease : null;
    m.last = last;
    return compactVerts ? compact(m) : m;
  }
}

/** Remove vértices sem uso (os índices de face não mudam). */
export function compact(m: Mesh): Mesh {
  const nV = m.nV,
    map = new Int32Array(nV).fill(-1),
    { C } = m;
  let n = 0,
    used = 0;
  for (let i = 0; i < C.length; i++)
    if (map[C[i]] < 0) {
      map[C[i]] = 1;
      used++;
    }
  if (used === nV) return m;
  for (let i = 0; i < nV; i++) if (map[i] >= 0) map[i] = n++;
  const P = new Float32Array(n * 3),
    attrs: Record<string, Attr> = {};
  for (let i = 0; i < nV; i++)
    if (map[i] >= 0) {
      const j = map[i];
      P[3 * j] = m.P[3 * i];
      P[3 * j + 1] = m.P[3 * i + 1];
      P[3 * j + 2] = m.P[3 * i + 2];
    }
  for (const k in m.attrs) {
    const { size, data } = m.attrs[k],
      d = new Float32Array(n * size);
    for (let i = 0; i < nV; i++) if (map[i] >= 0) for (let j = 0; j < size; j++) d[map[i] * size + j] = data[i * size + j];
    attrs[k] = { size, data: d };
  }
  const C2 = new Uint32Array(C.length);
  for (let i = 0; i < C.length; i++) C2[i] = map[C[i]];
  let crease: Map<number, number> | null = null;
  if (m.crease) {
    crease = new Map();
    for (const [k, v] of m.crease) {
      const a = map[ekeyA(k)],
        b = map[ekeyB(k)];
      if (a >= 0 && b >= 0) crease.set(ekey(a, b), v);
    }
  }
  return m.share({ P, C: C2, attrs, crease, last: m.last });
}

/** Mantém só as faces dadas (na ordem dada). */
export function pickFaces(m: Mesh, list: ArrayLike<number>): Mesh {
  let n = 0;
  for (let i = 0; i < list.length; i++) n += m.S[list[i] + 1] - m.S[list[i]];
  const S = new Uint32Array(list.length + 1),
    C = new Uint32Array(n),
    G = new Uint16Array(list.length),
    uv = m.uv && new Float32Array(n * 2),
    st = m.st && new Float32Array(n * 2);
  let k = 0;
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    G[i] = m.G[f];
    for (let c = m.S[f]; c < m.S[f + 1]; c++, k++) {
      C[k] = m.C[c];
      if (uv) {
        uv[2 * k] = m.uv![2 * c];
        uv[2 * k + 1] = m.uv![2 * c + 1];
      }
      if (st) {
        st[2 * k] = m.st![2 * c];
        st[2 * k + 1] = m.st![2 * c + 1];
      }
    }
    S[i + 1] = k;
  }
  return compact(m.share({ S, C, G, uv, st }));
}

/** Junta várias malhas numa só (sem fundir superfícies). */
export function join(list: Mesh[]): Mesh {
  list = list.filter((m) => m && m.nF > 0);
  if (!list.length) return Mesh.empty();
  if (list.length === 1) return list[0];
  let nP = 0,
    nC = 0,
    nF = 0;
  for (const m of list) {
    nP += m.P.length;
    nC += m.C.length;
    nF += m.nF;
  }
  const P = new Float32Array(nP),
    S = new Uint32Array(nF + 1),
    C = new Uint32Array(nC),
    G = new Uint16Array(nF),
    groups = [''];
  const hasUv = list.some((m) => m.uv),
    hasSt = list.some((m) => m.st),
    uv = hasUv ? new Float32Array(nC * 2) : null,
    st = hasSt ? new Float32Array(nC * 2) : null;
  const names = new Map<string, number>();
  for (const m of list) for (const k in m.attrs) names.set(k, m.attrs[k].size);
  const attrs: Record<string, Attr> = {};
  for (const [k, size] of names) attrs[k] = { size, data: new Float32Array((nP / 3) * size) };
  if (attrs.color) attrs.color.data.fill(1);
  let crease: Map<number, number> | null = null,
    vo = 0,
    co = 0,
    fo = 0;
  for (const m of list) {
    P.set(m.P, vo * 3);
    const gm = m.groups.map((g) => {
      let i = groups.indexOf(g);
      if (i < 0) {
        i = groups.length;
        groups.push(g);
      }
      return i;
    });
    for (let i = 0; i < m.C.length; i++) C[co + i] = m.C[i] + vo;
    for (let f = 0; f < m.nF; f++) {
      S[fo + f + 1] = m.S[f + 1] + co;
      G[fo + f] = gm[m.G[f]];
    }
    if (uv && m.uv) uv.set(m.uv, co * 2);
    if (st && m.st) st.set(m.st, co * 2);
    for (const k in m.attrs) attrs[k].data.set(m.attrs[k].data, vo * m.attrs[k].size);
    if (m.crease) {
      crease ??= new Map();
      for (const [k, v] of m.crease) crease.set(ekey(ekeyA(k) + vo, ekeyB(k) + vo), v);
    }
    vo += m.nV;
    co += m.C.length;
    fo += m.nF;
  }
  const r = new Mesh(P, S, C, G);
  r.groups = groups;
  r.uv = uv;
  r.st = st;
  r.attrs = attrs;
  r.crease = crease;
  r.smooth = Math.min(...list.map((m) => m.smooth));
  return r;
}

/** Funde vértices próximos e remove faces degeneradas. */
export function weld(m: Mesh, eps = 1e-5): Mesh {
  const n = m.nV,
    P = m.P,
    map = new Int32Array(n),
    cell = Math.max(eps * 2, 1e-9),
    grid = new Map<string, number[]>();
  let changed = false;
  const inv = 1 / cell,
    e2 = eps * eps;
  for (let i = 0; i < n; i++) {
    const x = P[3 * i],
      y = P[3 * i + 1],
      z = P[3 * i + 2],
      gx = Math.floor(x * inv),
      gy = Math.floor(y * inv),
      gz = Math.floor(z * inv);
    let hit = -1;
    for (let a = -1; a <= 1 && hit < 0; a++)
      for (let b = -1; b <= 1 && hit < 0; b++)
        for (let c = -1; c <= 1 && hit < 0; c++) {
          const L = grid.get(gx + a + ',' + (gy + b) + ',' + (gz + c));
          if (L)
            for (const j of L)
              if ((P[3 * j] - x) ** 2 + (P[3 * j + 1] - y) ** 2 + (P[3 * j + 2] - z) ** 2 <= e2) {
                hit = j;
                break;
              }
        }
    if (hit >= 0) {
      map[i] = hit;
      changed = true;
    } else {
      map[i] = i;
      const k = gx + ',' + gy + ',' + gz,
        L = grid.get(k);
      if (L) L.push(i);
      else grid.set(k, [i]);
    }
  }
  return changed ? remapVerts(m, map) : m;
}
/** Aplica um mapa vértice->vértice, limpando cantos repetidos e faces degeneradas. */
export function remapVerts(m: Mesh, map: ArrayLike<number>): Mesh {
  const b = new Builder(m);
  b.crease.clear();
  for (let f = 0; f < m.nF; f++) {
    const loop: number[] = [],
      uv: number[] = [],
      st: number[] = [];
    for (let c = m.S[f]; c < m.S[f + 1]; c++) {
      const v = map[m.C[c]];
      if (loop.length && loop[loop.length - 1] === v) continue;
      loop.push(v);
      if (m.uv) uv.push(m.uv[2 * c], m.uv[2 * c + 1]);
      if (m.st) st.push(m.st[2 * c], m.st[2 * c + 1]);
    }
    while (loop.length > 1 && loop[0] === loop[loop.length - 1]) {
      loop.pop();
      uv.length = Math.max(0, uv.length - 2);
      st.length = Math.max(0, st.length - 2);
    }
    if (loop.length >= 3 && new Set(loop).size >= 3) b.face(loop, m.G[f], uv, st);
  }
  if (m.crease)
    for (const [k, v] of m.crease) {
      const a = map[ekeyA(k)],
        c = map[ekeyB(k)];
      if (a !== c) b.crease.set(ekey(a, c), v);
    }
  return b.build();
}
/** Partes desconexas -> rótulo por face. */
export function components(m: Mesh): { label: Int32Array; count: number } {
  const p = new Int32Array(m.nV);
  for (let i = 0; i < p.length; i++) p[i] = i;
  const find = (x: number) => {
    while (p[x] !== x) {
      p[x] = p[p[x]];
      x = p[x];
    }
    return x;
  };
  for (let f = 0; f < m.nF; f++) {
    const a = m.C[m.S[f]];
    for (let c = m.S[f] + 1; c < m.S[f + 1]; c++) {
      const x = find(a),
        y = find(m.C[c]);
      if (x !== y) p[x] = y;
    }
  }
  const id = new Map<number, number>(),
    label = new Int32Array(m.nF);
  for (let f = 0; f < m.nF; f++) {
    const r = find(m.C[m.S[f]]);
    let i = id.get(r);
    if (i === undefined) {
      i = id.size;
      id.set(r, i);
    }
    label[f] = i;
  }
  return { label, count: id.size };
}
export function separate(m: Mesh): Mesh[] {
  const { label, count } = components(m),
    L: number[][] = Array.from({ length: count }, () => []);
  for (let f = 0; f < m.nF; f++) L[label[f]].push(f);
  return L.map((l) => pickFaces(m, l));
}

/** Triangula n-gons (orelhas para côncavos). Devolve índices de CANTO por triângulo. */
export function triangulateCorners(m: Mesh): { tri: Uint32Array; face: Uint32Array } {
  const nT = Math.max(0, m.nT),
    tri = new Uint32Array(nT * 3),
    face = new Uint32Array(nT),
    { S, C, P } = m;
  let k = 0;
  const FN = m.faceNormals();
  for (let f = 0; f < m.nF; f++) {
    const s = S[f],
      n = S[f + 1] - s;
    if (n < 3) continue;
    if (n === 3) {
      tri[3 * k] = s;
      tri[3 * k + 1] = s + 1;
      tri[3 * k + 2] = s + 2;
      face[k++] = f;
      continue;
    }
    if (n === 4) {
      // diagonal que não cria triângulo invertido; empate -> a mais curta
      const a = 3 * C[s],
        b = 3 * C[s + 1],
        c = 3 * C[s + 2],
        d = 3 * C[s + 3],
        N = (i: number, j: number, l: number) => {
          const ux = P[j] - P[i],
            uy = P[j + 1] - P[i + 1],
            uz = P[j + 2] - P[i + 2],
            vx = P[l] - P[i],
            vy = P[l + 1] - P[i + 1],
            vz = P[l + 2] - P[i + 2];
          return (uy * vz - uz * vy) * FN[4 * f] + (uz * vx - ux * vz) * FN[4 * f + 1] + (ux * vy - uy * vx) * FN[4 * f + 2];
        };
      const ac = Math.min(N(a, b, c), N(a, c, d)),
        bd = Math.min(N(b, c, d), N(b, d, a)),
        lac = (P[a] - P[c]) ** 2 + (P[a + 1] - P[c + 1]) ** 2 + (P[a + 2] - P[c + 2]) ** 2,
        lbd = (P[b] - P[d]) ** 2 + (P[b + 1] - P[d + 1]) ** 2 + (P[b + 2] - P[d + 2]) ** 2;
      const useAC = ac > 0 && bd > 0 ? lac <= lbd * 1.0001 : ac >= bd;
      const o = useAC ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0];
      for (let i = 0; i < 6; i++) tri[3 * k + i] = s + o[i];
      face[k] = face[k + 1] = f;
      k += 2;
      continue;
    }
    const nx = Math.abs(FN[4 * f]),
      ny = Math.abs(FN[4 * f + 1]),
      nz = Math.abs(FN[4 * f + 2]);
    // projeta no plano dominante preservando orientação
    let ax = 0,
      ay = 1,
      sg = 1;
    if (nx >= ny && nx >= nz) {
      ax = 1;
      ay = 2;
      sg = FN[4 * f] < 0 ? -1 : 1;
    } else if (ny >= nz) {
      ax = 2;
      ay = 0;
      sg = FN[4 * f + 1] < 0 ? -1 : 1;
    } else sg = FN[4 * f + 2] < 0 ? -1 : 1;
    const X: number[] = [],
      Y: number[] = [];
    for (let i = 0; i < n; i++) {
      X.push(P[3 * C[s + i] + ax] * sg);
      Y.push(P[3 * C[s + i] + ay]);
    }
    const L = Array.from({ length: n }, (_, i) => i);
    let guard = n * n;
    const cr = (a: number, b: number, c: number) => (X[b] - X[a]) * (Y[c] - Y[a]) - (Y[b] - Y[a]) * (X[c] - X[a]);
    let i = 0;
    while (L.length > 3 && guard-- > 0) {
      const q = L.length,
        a = L[(i + q - 1) % q],
        b = L[i % q],
        c = L[(i + 1) % q];
      let ok = cr(a, b, c) > 0;
      if (ok)
        for (const p of L) {
          if (p === a || p === b || p === c) continue;
          if (
            cr(a, b, p) >= 0 &&
            cr(b, c, p) >= 0 &&
            cr(c, a, p) >= 0 &&
            !((X[p] === X[a] && Y[p] === Y[a]) || (X[p] === X[b] && Y[p] === Y[b]) || (X[p] === X[c] && Y[p] === Y[c]))
          ) {
            ok = false;
            break;
          }
        }
      if (ok) {
        tri[3 * k] = s + a;
        tri[3 * k + 1] = s + b;
        tri[3 * k + 2] = s + c;
        face[k++] = f;
        L.splice(i % q, 1);
        i = i % q;
        if (i > 0 && guard & 1) i--;
      } else i = (i + 1) % q;
    }
    while (L.length >= 3) {
      tri[3 * k] = s + L[0];
      tri[3 * k + 1] = s + L[1];
      tri[3 * k + 2] = s + L[2];
      face[k++] = f;
      L.splice(1, 1);
    }
  }
  return { tri: k < nT ? tri.slice(0, 3 * k) : tri, face: k < nT ? face.slice(0, k) : face };
}
export function triangulate(m: Mesh): Mesh {
  const { tri, face } = triangulateCorners(m),
    n = tri.length,
    C = new Uint32Array(n),
    S = new Uint32Array(n / 3 + 1),
    G = new Uint16Array(n / 3),
    uv = m.uv && new Float32Array(n * 2),
    st = m.st && new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const c = tri[i];
    C[i] = m.C[c];
    if (uv) {
      uv[2 * i] = m.uv![2 * c];
      uv[2 * i + 1] = m.uv![2 * c + 1];
    }
    if (st) {
      st[2 * i] = m.st![2 * c];
      st[2 * i + 1] = m.st![2 * c + 1];
    }
  }
  for (let i = 0; i < n / 3; i++) {
    S[i + 1] = 3 * i + 3;
    G[i] = m.G[face[i]];
  }
  return m.share({ C, S, G, uv, st });
}
export { invert, xf };
