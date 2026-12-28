import {
  type V3,
  type M4,
  type ColorIn,
  add,
  sub,
  mul,
  dot,
  cross,
  len,
  dist,
  norm,
  clamp,
  DEG,
  TAU,
  srgb,
  rotationEuler,
  invert,
  translation,
  mmul,
  xf,
  rotationAxis,
} from './math.ts';
import { Mesh } from './mesh.ts';
import { bvhOf } from './bvh.ts';
import { Curve, toCurve, type CPt } from './curve.ts';
import { Shape } from './shape2d.ts';
import { noise3, fbm, Rng } from './noise.ts';
import { meshSdf, type MeshOpts } from './sdfmesh.ts';

type F = Float32Array;
export type Box = [V3, V3] | null;
export interface Pr {
  n: Node;
  lo: number;
  hi: number;
}
export const CH = 1024;
const pool: F[] = [];
let top = 0;
const get = (): F => ((pool[top] ??= new Float32Array(CH * 5)), pool[top++]);
const INF: Box = null,
  grow = (b: Box, k: number): Box => b && [add(b[0], [-k, -k, -k]), add(b[1], [k, k, k])],
  uni = (a: Box, b: Box): Box =>
    a && b && [[0, 1, 2].map((i) => Math.min(a[0][i], b[0][i])) as V3, [0, 1, 2].map((i) => Math.max(a[1][i], b[1][i])) as V3],
  corners = (b: [V3, V3]): V3[] => Array.from({ length: 8 }, (_, i) => [b[i & 1][0], b[(i >> 1) & 1][1], b[i >> 2][2]] as V3),
  boxOf = (P: V3[]): Box => [
    [0, 1, 2].map((k) => Math.min(...P.map((p) => p[k]))) as V3,
    [0, 1, 2].map((k) => Math.max(...P.map((p) => p[k]))) as V3,
  ];

/** Nó de campo de distância. ev avalia em lote; prune devolve uma versão mais simples válida numa esfera. */
export abstract class Node {
  L = 1;
  abstract ev(n: number, X: F, Y: F, Z: F, o: F): void;
  abstract box(): Box;
  at(x: number, y: number, z: number): number {
    const s = top,
      X = get(),
      Y = get(),
      Z = get(),
      O = get();
    X[0] = x;
    Y[0] = y;
    Z[0] = z;
    this.ev(1, X, Y, Z, O);
    top = s;
    return O[0];
  }
  prune(x: number, y: number, z: number, r: number): Pr {
    const d = this.at(x, y, z),
      k = r * this.L;
    return { n: this, lo: d - k, hi: d + k };
  }
  /** cor (r,g,b,peso) e etiqueta por ponto; d já calculado em o */
  col(n: number, X: F, Y: F, Z: F, o: F, c: F) {
    this.ev(n, X, Y, Z, o);
    c.fill(0, 0, n * 5);
  }
}
class Fn extends Node {
  f: (x: number, y: number, z: number) => number;
  b: Box;
  constructor(f: (x: number, y: number, z: number) => number, b: Box, L = 1) {
    super();
    this.f = f;
    this.b = b;
    this.L = L;
  }
  ev(n: number, X: F, Y: F, Z: F, o: F) {
    const f = this.f;
    for (let i = 0; i < n; i++) o[i] = f(X[i], Y[i], Z[i]);
  }
  box() {
    return this.b;
  }
}
/** Muitos cones arredondados encadeados (membros, chifres, fios); une com suavidade k. */
class Chain extends Node {
  A: F;
  n: number;
  k: number;
  b: Box;
  constructor(A: F, k: number, b?: Box) {
    super();
    this.A = A;
    this.n = A.length / 8;
    this.k = k;
    if (b) this.b = b;
    else {
      const P: V3[] = [];
      for (let i = 0; i < this.n; i++) {
        const a = A.subarray(8 * i, 8 * i + 8);
        P.push(
          [a[0] - a[3], a[1] - a[3], a[2] - a[3]],
          [a[0] + a[3], a[1] + a[3], a[2] + a[3]],
          [a[4] - a[7], a[5] - a[7], a[6] - a[7]],
          [a[4] + a[7], a[5] + a[7], a[6] + a[7]],
        );
      }
      this.b = boxOf(P);
    }
  }
  static seg(A: F, i: number, x: number, y: number, z: number): number {
    const o = 8 * i,
      bx = A[o + 4] - A[o],
      by = A[o + 5] - A[o + 1],
      bz = A[o + 6] - A[o + 2],
      r1 = A[o + 3],
      r2 = A[o + 7],
      l2 = bx * bx + by * by + bz * bz,
      rr = r1 - r2,
      a2 = l2 - rr * rr,
      px = x - A[o],
      py = y - A[o + 1],
      pz = z - A[o + 2];
    if (a2 <= 1e-14) {
      const d1 = Math.sqrt(px * px + py * py + pz * pz) - r1,
        qx = px - bx,
        qy = py - by,
        qz = pz - bz;
      return Math.min(d1, Math.sqrt(qx * qx + qy * qy + qz * qz) - r2);
    }
    const il = 1 / l2,
      Y = px * bx + py * by + pz * bz,
      Z = Y - l2,
      vx = px * l2 - bx * Y,
      vy = py * l2 - by * Y,
      vz = pz * l2 - bz * Y,
      x2 = vx * vx + vy * vy + vz * vz,
      y2 = Y * Y * l2,
      z2 = Z * Z * l2,
      k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(Z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il - r2;
    if (Math.sign(Y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il - r1;
    return (Math.sqrt(x2 * a2 * il) + Y * rr) * il - r1;
  }
  ev(n: number, X: F, Y: F, Z: F, o: F) {
    const { A, n: m, k } = this;
    for (let i = 0; i < n; i++) {
      let d = Infinity;
      for (let s = 0; s < m; s++) {
        const q = Chain.seg(A, s, X[i], Y[i], Z[i]);
        if (k > 0 && s) {
          const h = k - Math.abs(d - q);
          d = Math.min(d, q) - (h > 0 ? (h * h) / (4 * k) : 0);
        } else if (q < d) d = q;
      }
      o[i] = d;
    }
  }
  prune(x: number, y: number, z: number, r: number): Pr {
    const { A, n, k } = this,
      D: number[] = [];
    let m = Infinity;
    for (let s = 0; s < n; s++) {
      const d = Chain.seg(A, s, x, y, z);
      D.push(d);
      if (d < m) m = d;
    }
    const keep: number[] = [];
    for (let s = 0; s < n; s++) if (D[s] - r <= m + r + k) keep.push(s);
    const d =
      keep.length === n ? this : new Chain(Float32Array.from(keep.flatMap((s) => Array.from(A.subarray(8 * s, 8 * s + 8)))), k, this.b);
    return { n: d, lo: m - r - (k * keep.length) / 4, hi: m + r };
  }
  box() {
    return this.b;
  }
}
type Mode = 'smooth' | 'round' | 'chamfer' | 'groove' | 'tongue' | 'pipe';
const OPS = { union: 0, sub: 1, and: 2 } as const;
/** Booleana entre dois campos com junção viva, suave, arredondada ou chanfrada. */
class Bool extends Node {
  a: Node;
  b: Node;
  op: 0 | 1 | 2;
  k: number;
  mode: Mode;
  w: number;
  kc: number;
  constructor(a: Node, b: Node, op: 0 | 1 | 2, k: number, mode: Mode, w = 0, kc = k) {
    super();
    this.a = a;
    this.b = b;
    this.op = op;
    this.k = k;
    this.mode = mode;
    this.w = w;
    this.kc = kc;
    this.L = Math.max(a.L, b.L) * (mode === 'round' || mode === 'pipe' ? 1.42 : 1);
  }
  mixd(n: number, o: F, q: F) {
    const { op, k, mode, w } = this;
    for (let i = 0; i < n; i++) {
      let a = o[i],
        b = q[i];
      if (mode === 'pipe') {
        o[i] = Math.min(op === 1 ? Math.max(a, -b) : a, Math.sqrt(a * a + b * b) - k);
        continue;
      }
      if (mode === 'groove') {
        o[i] = Math.max(a, Math.min(a + k, w - Math.abs(b)));
        continue;
      }
      if (mode === 'tongue') {
        o[i] = Math.min(a, Math.max(a - k, Math.abs(b) - w));
        continue;
      }
      const s = op === 0 ? 1 : -1;
      if (op) a = -a;
      if (op === 2) b = -b;
      let d: number;
      if (k <= 0) d = a < b ? a : b;
      else if (mode === 'smooth') {
        const h = k - Math.abs(a - b);
        d = (a < b ? a : b) - (h > 0 ? (h * h) / (4 * k) : 0);
      } else if (mode === 'round') {
        const u = Math.max(k - a, 0),
          v = Math.max(k - b, 0);
        d = Math.max(k, Math.min(a, b)) - Math.sqrt(u * u + v * v);
      } else d = Math.min(a, b, (a - k + b) * Math.SQRT1_2);
      o[i] = s * d;
    }
  }
  ev(n: number, X: F, Y: F, Z: F, o: F) {
    const s = top,
      q = get();
    this.a.ev(n, X, Y, Z, o);
    this.b.ev(n, X, Y, Z, q);
    this.mixd(n, o, q);
    top = s;
  }
  col(n: number, X: F, Y: F, Z: F, o: F, c: F) {
    const s = top,
      q = get(),
      e = get();
    this.a.col(n, X, Y, Z, o, c);
    this.b.col(n, X, Y, Z, q, e);
    const A = get();
    A.set(o.subarray(0, n));
    this.mixd(n, o, q);
    const { op, kc } = this;
    for (let i = 0; i < n; i++) {
      let a = A[i],
        b = q[i];
      if (this.mode === 'groove') {
        a = 0;
        b = a - o[i] < -1e-6 || o[i] > A[i] + 1e-7 ? -1 : 1;
      } else if (this.mode === 'tongue' || this.mode === 'pipe') {
        b = o[i] < A[i] - 1e-7 ? -1 : 1;
        a = 0;
      } else {
        if (op) a = -a;
        if (op === 2) b = -b;
      }
      if (op && this.mode !== 'pipe' && !c[5 * i + 3] && !e[5 * i + 3]) {
        if (b < a && e[5 * i + 4]) c[5 * i + 4] = e[5 * i + 4];
        continue;
      }
      const h = kc > 0 && this.mode === 'smooth' ? clamp(0.5 + (0.5 * (a - b)) / kc) : b < a ? 1 : 0;
      if (h <= 0) continue;
      const j = 5 * i,
        wa = c[j + 3] * (1 - h),
        wb = e[j + 3] * h,
        w = wa + wb;
      if (op && !e[j + 3] && c[j + 3]) {
        if (h > 0.5 && e[j + 4]) c[j + 4] = e[j + 4];
        continue;
      }
      if (w > 0) for (let k = 0; k < 3; k++) c[j + k] = (c[j + k] * wa + e[j + k] * wb) / w;
      c[j + 3] = w > 0 ? Math.max(c[j + 3] * (1 - h) + e[j + 3] * h, 1e-3) : 0;
      if (h > 0.5) c[j + 4] = op ? e[j + 4] || c[j + 4] : e[j + 4];
    }
    top = s;
  }
  prune(x: number, y: number, z: number, r: number): Pr {
    const a = this.a.prune(x, y, z, r),
      b = this.b.prune(x, y, z, r),
      { op, k, mode } = this,
      m = mode === 'smooth' ? k : mode === 'chamfer' ? k * 1.5 : k * 1.5;
    if (mode === 'groove' || mode === 'tongue' || mode === 'pipe') {
      const e = k + this.w,
        far = mode === 'groove' ? b.lo > this.w || b.hi < -this.w : mode === 'pipe' ? false : b.lo > e || b.hi < -e;
      if (far && !(op === 1 && mode === 'pipe')) return a;
      return {
        n: a.n === this.a && b.n === this.b ? this : new Bool(a.n, b.n, op, k, mode, this.w, this.kc),
        lo: Math.min(a.lo - e, op === 1 ? -b.hi : a.lo - e),
        hi: Math.max(a.hi + k, op === 1 ? -b.lo : a.hi + k),
      };
    }
    let al = a.lo,
      ah = a.hi,
      bl = b.lo,
      bh = b.hi;
    if (op) [al, ah] = [-ah, -al];
    if (op === 2) [bl, bh] = [-bh, -bl];
    /* agora é sempre um min(a,b) */ let g = m;
    if (mode === 'round') g = Math.max(0, 0);
    if (al > bh + g && (mode !== 'round' || al > k)) {
      if (op === 1) return { n: new Neg(b.n), lo: -b.hi, hi: -b.lo };
      return op === 0 ? b : b;
    }
    if (bl > ah + g && (mode !== 'round' || bl > k)) return a;
    const lo = Math.min(al, bl) - k * (mode === 'smooth' ? 0.25 : 0.6),
      hi = Math.min(ah, bh),
      n = a.n === this.a && b.n === this.b ? this : new Bool(a.n, b.n, op, k, mode, this.w, this.kc);
    return op ? { n, lo: -hi, hi: -lo } : { n, lo, hi };
  }
  box(): Box {
    const a = this.a.box();
    if (this.mode === 'pipe' || this.mode === 'tongue') return grow(a, this.k);
    if (this.mode === 'groove' || this.op === 1) return a;
    const b = this.b.box();
    if (this.op === 0) return grow(uni(a, b), this.mode === 'smooth' ? this.k / 4 : this.k * 0.3);
    if (!a) return b;
    if (!b) return a;
    return [[0, 1, 2].map((i) => Math.max(a[0][i], b[0][i])) as V3, [0, 1, 2].map((i) => Math.min(a[1][i], b[1][i])) as V3];
  }
}
class Neg extends Node {
  a: Node;
  constructor(a: Node) {
    super();
    this.a = a;
    this.L = a.L;
  }
  ev(n: number, X: F, Y: F, Z: F, o: F) {
    this.a.ev(n, X, Y, Z, o);
    for (let i = 0; i < n; i++) o[i] = -o[i];
  }
  col(n: number, X: F, Y: F, Z: F, o: F, c: F) {
    this.a.col(n, X, Y, Z, o, c);
    for (let i = 0; i < n; i++) o[i] = -o[i];
  }
  prune(x: number, y: number, z: number, r: number): Pr {
    const a = this.a.prune(x, y, z, r);
    return { n: new Neg(a.n), lo: -a.hi, hi: -a.lo };
  }
  box(): Box {
    return INF;
  }
}
/** Transformação afim: Mi leva o ponto do mundo para o espaço do filho; s corrige a distância. */
class Xf extends Node {
  a: Node;
  M: M4;
  I: M4;
  s: number;
  g: number;
  constructor(a: Node, M: M4) {
    super();
    this.a = a;
    this.M = M;
    this.I = invert(M);
    const I = this.I,
      l = [0, 1, 2].map((c) => Math.hypot(M[4 * c], M[4 * c + 1], M[4 * c + 2]));
    this.s = Math.min(...l);
    this.g = 1 / this.s;
    void I;
    this.L = a.L;
  }
  map(n: number, X: F, Y: F, Z: F, A: F, B: F, C: F) {
    const m = this.I;
    for (let i = 0; i < n; i++) {
      const x = X[i],
        y = Y[i],
        z = Z[i];
      A[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
      B[i] = m[1] * x + m[5] * y + m[9] * z + m[13];
      C[i] = m[2] * x + m[6] * y + m[10] * z + m[14];
    }
  }
  ev(n: number, X: F, Y: F, Z: F, o: F) {
    const s = top,
      A = get(),
      B = get(),
      C = get();
    this.map(n, X, Y, Z, A, B, C);
    this.a.ev(n, A, B, C, o);
    if (this.s !== 1) for (let i = 0; i < n; i++) o[i] *= this.s;
    top = s;
  }
  col(n: number, X: F, Y: F, Z: F, o: F, c: F) {
    const s = top,
      A = get(),
      B = get(),
      C = get();
    this.map(n, X, Y, Z, A, B, C);
    this.a.col(n, A, B, C, o, c);
    if (this.s !== 1) for (let i = 0; i < n; i++) o[i] *= this.s;
    top = s;
  }
  prune(x: number, y: number, z: number, r: number): Pr {
    const q = xf(this.I, [x, y, z]),
      a = this.a.prune(q[0], q[1], q[2], r * this.g);
    if (a.n === this.a) return { n: this, lo: a.lo * this.s, hi: a.hi * this.s };
    const n = Object.assign(Object.create(Xf.prototype), this, { a: a.n });
    return { n, lo: a.lo * this.s, hi: a.hi * this.s };
  }
  box(): Box {
    const b = this.a.box();
    return b && boxOf(corners(b).map((p) => xf(this.M, p)));
  }
}
/** Deformação arbitrária do espaço: f leva o ponto do mundo para o espaço do filho; amp = quanto o ponto pode andar. */
class Warp extends Node {
  a: Node;
  f: (x: number, y: number, z: number, o: F, i: number) => void;
  g: number;
  b: Box;
  constructor(a: Node, f: (x: number, y: number, z: number, o: F, i: number) => void, g: number, b: Box) {
    super();
    this.a = a;
    this.f = f;
    this.g = g;
    this.b = b;
    this.L = a.L;
  }
  map(n: number, X: F, Y: F, Z: F, A: F, B: F, C: F) {
    const t = new Float32Array(3);
    for (let i = 0; i < n; i++) {
      this.f(X[i], Y[i], Z[i], t, 0);
      A[i] = t[0];
      B[i] = t[1];
      C[i] = t[2];
    }
  }
  ev(n: number, X: F, Y: F, Z: F, o: F) {
    const s = top,
      A = get(),
      B = get(),
      C = get();
    this.map(n, X, Y, Z, A, B, C);
    this.a.ev(n, A, B, C, o);
    const k = 1 / this.g;
    if (k !== 1) for (let i = 0; i < n; i++) o[i] *= k;
    top = s;
  }
  col(n: number, X: F, Y: F, Z: F, o: F, c: F) {
    const s = top,
      A = get(),
      B = get(),
      C = get();
    this.map(n, X, Y, Z, A, B, C);
    this.a.col(n, A, B, C, o, c);
    const k = 1 / this.g;
    if (k !== 1) for (let i = 0; i < n; i++) o[i] *= k;
    top = s;
  }
  prune(x: number, y: number, z: number, r: number): Pr {
    const t = new Float32Array(3);
    this.f(x, y, z, t, 0);
    const a = this.a.prune(t[0], t[1], t[2], r * this.g),
      k = 1 / this.g;
    return { n: a.n === this.a ? this : new Warp(a.n, this.f, this.g, this.b), lo: a.lo * k, hi: a.hi * k };
  }
  box() {
    return this.b;
  }
}
/** Pós-processa a distância: arredonda, engrossa, casca, desloca. */
class Post extends Node {
  a: Node;
  f: (d: number, x: number, y: number, z: number) => number;
  lo: number;
  hi: number;
  e: number;
  amp: number;
  constructor(a: Node, f: (d: number, x: number, y: number, z: number) => number, amp: number, e = 0, L = 1) {
    super();
    this.a = a;
    this.f = f;
    this.amp = amp;
    this.e = e;
    this.lo = 0;
    this.hi = 0;
    this.L = a.L * L;
  }
  post(n: number, X: F, Y: F, Z: F, o: F) {
    const f = this.f,
      m = this.amp * 4;
    for (let i = 0; i < n; i++) o[i] = this.amp && Math.abs(o[i]) > m ? o[i] - Math.sign(o[i]) * this.amp : f(o[i], X[i], Y[i], Z[i]);
  }
  ev(n: number, X: F, Y: F, Z: F, o: F) {
    this.a.ev(n, X, Y, Z, o);
    this.post(n, X, Y, Z, o);
  }
  col(n: number, X: F, Y: F, Z: F, o: F, c: F) {
    this.a.col(n, X, Y, Z, o, c);
    this.post(n, X, Y, Z, o);
  }
  prune(x: number, y: number, z: number, r: number): Pr {
    const a = this.a.prune(x, y, z, r);
    let lo: number, hi: number;
    if (this.amp) {
      lo = a.lo - this.amp;
      hi = a.hi + this.amp;
    } else {
      const p = this.f(a.lo, x, y, z),
        q = this.f(a.hi, x, y, z),
        m = this.f((a.lo + a.hi) / 2, x, y, z),
        w = (a.hi - a.lo) / 2;
      lo = Math.min(p, q, m - w);
      hi = Math.max(p, q, m);
    }
    return { n: a.n === this.a ? this : new Post(a.n, this.f, this.amp, this.e), lo, hi };
  }
  box() {
    return grow(this.a.box(), this.e);
  }
}
class Paint extends Node {
  a: Node;
  c: V3 | null;
  t: number;
  over: boolean;
  f: ((x: number, y: number, z: number) => ColorIn | null) | null;
  constructor(a: Node, c: V3 | null, t: number, over: boolean, f: Paint['f'] = null) {
    super();
    this.a = a;
    this.c = c;
    this.t = t;
    this.over = over;
    this.f = f;
    this.L = a.L;
  }
  ev(n: number, X: F, Y: F, Z: F, o: F) {
    this.a.ev(n, X, Y, Z, o);
  }
  col(n: number, X: F, Y: F, Z: F, o: F, c: F) {
    this.a.col(n, X, Y, Z, o, c);
    for (let i = 0; i < n; i++) {
      const j = 5 * i;
      if (this.f) {
        const r = this.f(X[i], Y[i], Z[i]);
        if (r !== null && r !== undefined) {
          const q = srgb(r);
          c[j] = q[0];
          c[j + 1] = q[1];
          c[j + 2] = q[2];
          c[j + 3] = 1;
        }
      } else if (this.c && (this.over || !c[j + 3])) {
        c[j] = this.c[0];
        c[j + 1] = this.c[1];
        c[j + 2] = this.c[2];
        c[j + 3] = 1;
      }
      if (this.t && (this.over || !c[j + 4])) c[j + 4] = this.t;
    }
  }
  prune(x: number, y: number, z: number, r: number): Pr {
    const a = this.a.prune(x, y, z, r);
    return { n: a.n === this.a ? this : new Paint(a.n, this.c, this.t, this.over, this.f), lo: a.lo, hi: a.hi };
  }
  box() {
    return this.a.box();
  }
}

const TAGS: string[] = [''];
export const tagName = (i: number) => TAGS[Math.round(i)] ?? '';
const tagId = (s: string) => {
  let i = TAGS.indexOf(s);
  if (i < 0) {
    i = TAGS.length;
    TAGS.push(s);
  }
  return i;
};
type Join = number | { k?: number; round?: number; chamfer?: number; color?: number };
const jn = (o?: Join): [number, Mode, number | undefined] =>
  o === undefined
    ? [0, 'smooth', undefined]
    : typeof o === 'number'
      ? [o, 'smooth', undefined]
      : o.round
        ? [o.round, 'round', o.color]
        : o.chamfer
          ? [o.chamfer, 'chamfer', o.color]
          : [o.k ?? 0, 'smooth', o.color];
const AX = { x: 0, y: 1, z: 2 } as const,
  sampleBox = (b: Box, n: number, fn: (x: number, y: number, z: number) => void) => {
    const R = new Rng(5),
      [a, c] = b ?? [
        [-1, -1, -1],
        [1, 1, 1],
      ];
    for (let i = 0; i < n; i++) fn(R.range(a[0], c[0]), R.range(a[1], c[1]), R.range(a[2], c[2]));
  };

/** Sólido implícito com API encadeável. Todas as operações devolvem um novo sólido. */
export class Sdf {
  n: Node;
  constructor(n: Node) {
    this.n = n;
  }
  private x(M: M4) {
    return new Sdf(this.n instanceof Xf ? new Xf(this.n.a, mmul(M, this.n.M)) : new Xf(this.n, M));
  }
  at(x: number | V3, y = 0, z = 0): Sdf {
    const p = Array.isArray(x) ? x : ([x, y, z] as V3);
    return this.x(translation(p));
  }
  move(x: number | V3, y = 0, z = 0): Sdf {
    return this.at(x, y, z);
  }
  rotate(x: number | V3, y = 0, z = 0): Sdf {
    return this.x(rotationEuler(Array.isArray(x) ? x : [x, y, z]));
  }
  rotateAxis(axis: V3, deg: number): Sdf {
    return this.x(rotationAxis(axis, deg * DEG));
  }
  scale(x: number | V3, y?: number, z?: number): Sdf {
    const s: V3 = Array.isArray(x) ? x : [x, y ?? x, z ?? x];
    return this.x([s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0, 0, 0, 0, 1]);
  }
  transform(M: M4): Sdf {
    return this.x(M);
  }
  /** une; k = raio da fusão suave (ou {round},{chamfer}) */
  add(b: Sdf | Sdf[], k?: Join): Sdf {
    let n = this.n;
    const [r, m, c] = jn(k);
    for (const q of [b].flat()) n = new Bool(n, q.n, 0, r, m, 0, c ?? r);
    return new Sdf(n);
  }
  sub(b: Sdf | Sdf[], k?: Join): Sdf {
    let n = this.n;
    const [r, m, c] = jn(k);
    for (const q of [b].flat()) n = new Bool(n, q.n, 1, r, m, 0, c ?? r);
    return new Sdf(n);
  }
  and(b: Sdf | Sdf[], k?: Join): Sdf {
    let n = this.n;
    const [r, m, c] = jn(k);
    for (const q of [b].flat()) n = new Bool(n, q.n, 2, r, m, 0, c ?? r);
    return new Sdf(n);
  }
  /** sulco (depth×width) onde a superfície de b cruza a desta */
  groove(b: Sdf, depth = 0.01, width = 0.01): Sdf {
    return new Sdf(new Bool(this.n, b.n, 0, depth, 'groove', width / 2));
  }
  tongue(b: Sdf, height = 0.01, width = 0.01): Sdf {
    return new Sdf(new Bool(this.n, b.n, 0, height, 'tongue', width / 2));
  }
  /** cordão redondo ao longo da interseção com b */
  pipe(b: Sdf, r = 0.01): Sdf {
    return new Sdf(new Bool(this.n, b.n, 0, r, 'pipe'));
  }
  offset(r: number): Sdf {
    return new Sdf(new Post(this.n, (d) => d - r, 0, r));
  }
  round(r: number): Sdf {
    return this.offset(r);
  }
  /** casca com espessura t para dentro */
  shell(t: number): Sdf {
    return new Sdf(new Post(this.n, (d) => Math.max(d, -(d + t)), 0, 0));
  }
  onion(t: number): Sdf {
    return new Sdf(new Post(this.n, (d) => Math.abs(d) - t / 2, 0, t / 2));
  }
  /** desloca a superfície por uma função (positivo = para fora) ou por ruído {amp,scale,oct} */
  displace(
    f: ((x: number, y: number, z: number) => number) | { amp: number; scale?: number; oct?: number; seed?: number },
    o: { amp?: number } = {},
  ): Sdf {
    let g: (x: number, y: number, z: number) => number, A: number;
    if (typeof f === 'function') {
      g = f;
      let m = 0;
      sampleBox(this.n.box(), 600, (x, y, z) => (m = Math.max(m, Math.abs(g(x, y, z)))));
      A = o.amp ?? m * 1.25 + 1e-6;
    } else {
      const s = 1 / (f.scale ?? 0.1),
        q = (f.seed ?? 0) * 17.3,
        oc = f.oct ?? 3;
      A = f.amp;
      g = oc <= 1 ? (x, y, z) => noise3(x * s + q, y * s, z * s) * f.amp : (x, y, z) => fbm(x * s + q, y * s, z * s, oc) * f.amp;
    }
    return new Sdf(new Post(this.n, (d, x, y, z) => d - clamp(g(x, y, z), -A, A), A, A, 1.5));
  }
  /** espelha e funde com a cópia (k = suavidade na emenda) */
  mirror(axis: 'x' | 'y' | 'z' = 'x', k: Join = 0): Sdf {
    const s: V3 = [1, 1, 1];
    s[AX[axis]] = -1;
    return this.add(this.scale(s), k);
  }
  radial(n: number, o: { axis?: 'x' | 'y' | 'z'; k?: Join } = {}): Sdf {
    let r: Sdf = this;
    const a: V3 = [0, 0, 0];
    a[AX[o.axis ?? 'y']] = 1;
    for (let i = 1; i < n; i++) r = r.add(this.rotateAxis(a, (360 * i) / n), o.k);
    return r;
  }
  repeat(step: V3, count: V3, k: Join = 0): Sdf {
    let r: Sdf | null = null;
    for (let i = 0; i < count[0]; i++)
      for (let j = 0; j < count[1]; j++)
        for (let l = 0; l < count[2]; l++) {
          const q = this.at(step[0] * i, step[1] * j, step[2] * l);
          r = r ? r.add(q, k) : q;
        }
    return r!;
  }
  /** torce graus por metro em torno do eixo */
  twist(deg: number, axis: 'x' | 'y' | 'z' = 'y'): Sdf {
    const a = AX[axis],
      i = (a + 1) % 3,
      j = (a + 2) % 3,
      k = deg * DEG,
      b = this.n.box();
    if (!b) throw new Error('twist precisa de um sólido limitado.');
    const R = Math.max(...corners(b).map((p) => Math.hypot(p[i], p[j]))),
      nb: [V3, V3] = [b[0].slice() as V3, b[1].slice() as V3];
    nb[0][i] = nb[0][j] = -R;
    nb[1][i] = nb[1][j] = R;
    const p = [0, 0, 0];
    return new Sdf(
      new Warp(
        this.n,
        (x, y, z, o, q) => {
          p[0] = x;
          p[1] = y;
          p[2] = z;
          const c = Math.cos(-p[a] * k),
            s = Math.sin(-p[a] * k),
            u = p[i] * c - p[j] * s,
            v = p[i] * s + p[j] * c;
          p[i] = u;
          p[j] = v;
          o[q] = p[0];
          o[q + 1] = p[1];
          o[q + 2] = p[2];
        },
        Math.sqrt(1 + (k * R) ** 2),
        nb,
      ),
    );
  }
  /** deforma o espaço: fn(x,y,z) => [x,y,z] de onde ler a forma original */
  warp(fn: (x: number, y: number, z: number) => V3, o: { lipschitz?: number; grow?: number } = {}): Sdf {
    return new Sdf(
      new Warp(
        this.n,
        (x, y, z, q, i) => {
          const r = fn(x, y, z);
          q[i] = r[0];
          q[i + 1] = r[1];
          q[i + 2] = r[2];
        },
        o.lipschitz ?? 1.4,
        grow(this.n.box(), o.grow ?? 0.2),
      ),
    );
  }
  elongate(v: V3): Sdf {
    const h = v.map((x) => x / 2) as V3,
      b = this.n.box();
    return new Sdf(
      new Warp(
        this.n,
        (x, y, z, o, i) => {
          o[i] = x - clamp(x, -h[0], h[0]);
          o[i + 1] = y - clamp(y, -h[1], h[1]);
          o[i + 2] = z - clamp(z, -h[2], h[2]);
        },
        1,
        b && [sub(b[0], h), add(b[1], h)],
      ),
    );
  }
  /** cor da peça (só onde ainda não há cor, a menos que over) ou função (x,y,z)=>cor|null */
  color(c: ColorIn | ((x: number, y: number, z: number) => ColorIn | null), over = false): Sdf {
    return typeof c === 'function' ? new Sdf(new Paint(this.n, null, 0, over, c as any)) : new Sdf(new Paint(this.n, srgb(c), 0, over));
  }
  /** nome do grupo de faces: permite um material por parte */
  tag(s: string, over = false): Sdf {
    return new Sdf(new Paint(this.n, null, tagId(s), over));
  }
  group(s: string, over = false): Sdf {
    return this.tag(s, over);
  }
  dist(x: number | V3, y = 0, z = 0): number {
    const p = Array.isArray(x) ? x : [x, y, z];
    return this.n.at(p[0], p[1], p[2]);
  }
  bounds() {
    return this.n.box();
  }
  mesh(o: MeshOpts = {}): Mesh {
    return meshSdf(this.n, o);
  }
}
const S = (f: (x: number, y: number, z: number) => number, b: Box, L = 1) => new Sdf(new Fn(f, b, L)),
  { sqrt, abs, max, min, hypot } = Math,
  cube = (r: number): Box => [
    [-r, -r, -r],
    [r, r, r],
  ];
const chain = (P: [number, number, number, number][], k = 0) => {
  const A = new Float32Array(Math.max(1, P.length - 1) * 8);
  if (P.length === 1) P = [P[0], P[0]];
  for (let i = 0; i + 1 < P.length; i++) {
    A.set(P[i], 8 * i);
    A.set(P[i + 1], 8 * i + 4);
  }
  return new Sdf(new Chain(A, k));
};
/**
 * Distância com sinal até laços 2D (negativo dentro). Os segmentos andam em grupos de oito com a caixa de cada grupo:
 * só entra na conta o grupo que ainda pode ganhar, e o último vencedor é testado primeiro.
 */
function loopsDist(s: Shape) {
  const E: number[] = [],
    G: number[] = [];
  for (const l of s.loops)
    for (let i = 0; i < l.length; i += 8) {
      const from = E.length,
        end = Math.min(l.length, i + 8);
      let x0 = Infinity,
        x1 = -Infinity,
        y0 = Infinity,
        y1 = -Infinity;
      for (let k = i; k < end; k++) {
        const a = l[k],
          b = l[(k + 1) % l.length];
        E.push(a[0], a[1], b[0], b[1]);
        x0 = Math.min(x0, a[0], b[0]);
        x1 = Math.max(x1, a[0], b[0]);
        y0 = Math.min(y0, a[1], b[1]);
        y1 = Math.max(y1, a[1], b[1]);
      }
      G.push(from, E.length, x0, x1, y0, y1, l[i][1], l[end % l.length][1]);
    }
  const A = Float64Array.from(E),
    B = Float64Array.from(G),
    n = B.length,
    near2 = (g: number, x: number, y: number, d: number) => {
      for (let i = B[g], e = B[g + 1]; i < e; i += 4) {
        const ax = A[i],
          ay = A[i + 1],
          bx = A[i + 2] - ax,
          by = A[i + 3] - ay,
          px = x - ax,
          py = y - ay,
          t = clamp((px * bx + py * by) / (bx * bx + by * by || 1e-30)),
          qx = px - bx * t,
          qy = py - by * t,
          q = qx * qx + qy * qy;
        if (q < d) d = q;
      }
      return d;
    };
  let last = 0;
  return (x: number, y: number) => {
    if (!n) return Infinity;
    let d = near2(last, x, y, Infinity),
      ins = false,
      win = last;
    for (let g = 0; g < n; g += 8) {
      const x0 = B[g + 2],
        x1 = B[g + 3],
        y0 = B[g + 4],
        y1 = B[g + 5],
        u = x < x0 ? x0 - x : x > x1 ? x - x1 : 0,
        v = y < y0 ? y0 - y : y > y1 ? y - y1 : 0;
      if (g !== last && u * u + v * v < d) {
        const q = near2(g, x, y, d);
        if (q < d) {
          d = q;
          win = g;
        }
      }
      // cruzamentos à direita do ponto: grupo inteiro à direita só depende da altura das duas pontas
      if (v === 0 && x < x1) {
        if (x < x0) {
          if (B[g + 6] > y !== B[g + 7] > y) ins = !ins;
        } else
          for (let i = B[g], e = B[g + 1]; i < e; i += 4) {
            const ay = A[i + 1],
              cy = A[i + 3];
            if (ay > y !== cy > y && x < ((A[i + 2] - A[i]) * (y - ay)) / (cy - ay) + A[i]) ins = !ins;
          }
      }
    }
    last = win;
    return ins ? -sqrt(d) : sqrt(d);
  };
}
export const sdf = {
  sphere: (r = 0.5) => S((x, y, z) => sqrt(x * x + y * y + z * z) - r, cube(r)),
  ellipsoid: (a: number | V3 = 0.5, b = 0.3, c = b) => {
    const [p, q, r] = Array.isArray(a) ? a : [a, b, c],
      f = (x: number, y: number, z: number) => {
        const k0 = sqrt((x / p) ** 2 + (y / q) ** 2 + (z / r) ** 2),
          k1 = sqrt((x / (p * p)) ** 2 + (y / (q * q)) ** 2 + (z / (r * r)) ** 2);
        return k1 < 1e-9 ? -min(p, q, r) : (k0 * (k0 - 1)) / k1;
      },
      B: Box = [
        [-p, -q, -r],
        [p, q, r],
      ];
    let L = 1;
    sampleBox(grow(B, max(p, q, r)), 300, (x, y, z) => {
      const e = 1e-4 * max(p, q, r),
        d = f(x, y, z);
      L = max(L, hypot(f(x + e, y, z) - d, f(x, y + e, z) - d, f(x, y, z + e) - d) / e);
    });
    return S(f, B, min(3, L * 1.08));
  },
  /** caixa w×h×d com cantos de raio r (dimensões externas) */
  box: (w = 1, h = w, d = w, r = 0) => {
    const a = w / 2 - r,
      b = h / 2 - r,
      c = d / 2 - r;
    return S(
      (x, y, z) => {
        const p = abs(x) - a,
          q = abs(y) - b,
          s = abs(z) - c,
          u = max(p, 0),
          v = max(q, 0),
          t = max(s, 0);
        return sqrt(u * u + v * v + t * t) + min(max(p, q, s), 0) - r;
      },
      [
        [-w / 2, -h / 2, -d / 2],
        [w / 2, h / 2, d / 2],
      ],
    );
  },
  /** superelipsoide: caixa↔esfera (exp 2 = elipsoide, 4+ = almofada) */
  superbox: (w = 1, h = w, d = w, exp = 4) => {
    const a = w / 2,
      b = h / 2,
      c = d / 2,
      m = min(a, b, c);
    return S(
      (x, y, z) => {
        const k = (abs(x / a) ** exp + abs(y / b) ** exp + abs(z / c) ** exp) ** (1 / exp);
        return (k - 1) * m;
      },
      [
        [-a, -b, -c],
        [a, b, c],
      ],
      1.05,
    );
  },
  cylinder: (r = 0.5, h = 1, round = 0) => {
    const R = r - round,
      H = h / 2 - round;
    return S(
      (x, y, z) => {
        const a = sqrt(x * x + z * z) - R,
          b = abs(y) - H,
          u = max(a, 0),
          v = max(b, 0);
        return min(max(a, b), 0) + sqrt(u * u + v * v) - round;
      },
      [
        [-r, -h / 2, -r],
        [r, h / 2, r],
      ],
    );
  },
  cone: (r1 = 0.5, r2 = 0, h = 1) => {
    const H = h / 2,
      kx = r2 - r1,
      ky = 2 * H,
      kk = kx * kx + ky * ky;
    return S(
      (x, y, z) => {
        const q = sqrt(x * x + z * z),
          ax = q - min(q, y < 0 ? r1 : r2),
          ay = abs(y) - H,
          t = clamp(((r2 - q) * kx + (H - y) * ky) / kk),
          bx = q - r2 + kx * t,
          by = y - H + ky * t;
        return (bx < 0 && ay < 0 ? -1 : 1) * sqrt(min(ax * ax + ay * ay, bx * bx + by * by));
      },
      [
        [-max(r1, r2), -H, -max(r1, r2)],
        [max(r1, r2), H, max(r1, r2)],
      ],
    );
  },
  torus: (R = 0.5, r = 0.15) =>
    S(
      (x, y, z) => {
        const q = sqrt(x * x + z * z) - R;
        return sqrt(q * q + y * y) - r;
      },
      [
        [-R - r, -r, -R - r],
        [R + r, r, R + r],
      ],
    ),
  capsule: (a: V3 = [0, -0.25, 0], b: V3 = [0, 0.25, 0], r = 0.1, r2 = r) =>
    chain([
      [...a, r],
      [...b, r2],
    ]),
  /** membro/tentáculo: pontos [x,y,z,raio] interpolados numa curva suave */
  limb: (pts: CPt[] | Curve, o: { r?: number; steps?: number; k?: number; smooth?: boolean; closed?: boolean } = {}) => {
    if (Array.isArray(pts) && o.smooth === false)
      return chain(
        pts.map((p) => [p[0], p[1], p[2], p[3] ?? o.r ?? 0.05]),
        o.k ?? 0,
      );
    const c = toCurve(pts as any, { closed: o.closed }),
      n = o.steps ?? Math.max(8, (Array.isArray(pts) ? pts.length : 6) * 5),
      P: [number, number, number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const p = c.at(i / n);
      P.push([p[0], p[1], p[2], (Array.isArray(pts) ? pts[0].length > 3 : true) ? (c.radius(i / n) ?? o.r ?? 0.05) : (o.r ?? 0.05)]);
    }
    return chain(P, o.k ?? 0);
  },
  plane: (n: V3 = [0, 1, 0], h = 0) => {
    const q = norm(n);
    return S((x, y, z) => x * q[0] + y * q[1] + z * q[2] - h, null);
  },
  /** perfil 2D (x=raio, y=altura) girado em Y */
  revolve: (s: Shape | [number, number][]) => {
    const q = Shape.of(s as any),
      f = loopsDist(q),
      b = q.bounds() as any,
      R = max(abs(b.min[0]), abs(b.max[0]));
    return S(
      (x, y, z) => f(sqrt(x * x + z * z), y),
      [
        [-R, b.min[1], -R],
        [R, b.max[1], R],
      ],
    );
  },
  /** forma 2D (plano XY) com profundidade em Z */
  extrude: (s: Shape | [number, number][], depth = 0.1, round = 0) => {
    const q = Shape.of(s as any),
      f = loopsDist(q),
      b = q.bounds() as any,
      h = depth / 2 - round,
      // a malha visita a mesma coluna (x, y) em várias profundidades: as últimas contas ficam guardadas
      KX = new Float64Array(1024).fill(NaN),
      KY = new Float64Array(1024),
      KD = new Float64Array(1024);
    return S(
      (x, y, z) => {
        const k = ((x * 8191.3) ^ (y * 524287.7)) & 1023;
        if (KX[k] !== x || KY[k] !== y) {
          KX[k] = x;
          KY[k] = y;
          KD[k] = f(x, y) + round;
        }
        const a = KD[k],
          c = abs(z) - h,
          u = max(a, 0),
          v = max(c, 0);
        return min(max(a, c), 0) + sqrt(u * u + v * v) - round;
      },
      [
        [b.min[0], b.min[1], -depth / 2],
        [b.max[0], b.max[1], depth / 2],
      ],
    );
  },
  gyroid: (cell = 0.2, t = 0.03) => {
    const k = TAU / cell;
    return S(
      (x, y, z) =>
        abs(Math.sin(k * x) * Math.cos(k * y) + Math.sin(k * y) * Math.cos(k * z) + Math.sin(k * z) * Math.cos(k * x)) / (k * 1.6) - t / 2,
      null,
      1.1,
    );
  },
  /** poliedro convexo: lista de planos [nx,ny,nz,distância] com fusão k */
  planes: (P: [number, number, number, number][], k = 0) => {
    const Q = P.map((p) => {
        const l = hypot(p[0], p[1], p[2]);
        return [p[0] / l, p[1] / l, p[2] / l, p[3] / l];
      }),
      R = max(...Q.map((q) => abs(q[3]))) * 2.2;
    return S((x, y, z) => {
      let d = -Infinity;
      for (const q of Q) {
        const e = x * q[0] + y * q[1] + z * q[2] - q[3];
        if (k > 0) {
          const h = max(k - abs(d - e), 0);
          d = max(d, e) + (h * h) / (4 * k);
        } else if (e > d) d = e;
      }
      return d;
    }, cube(R));
  },
  /** malha fechada vira campo (para fundir, engrossar, recortar suave) */
  mesh: (m: Mesh) => {
    const b = bvhOf(m),
      q = m.bounds();
    return S((x, y, z) => b.signed([x, y, z]), [q.min, q.max]);
  },
  /** função própria (x,y,z)=>distância. bounds [[min],[max]] obrigatório */
  fn: (f: (x: number, y: number, z: number) => number, bounds: [V3, V3], lipschitz = 1) => S(f, bounds, lipschitz),
  union: (list: Sdf[], k?: Join) => list.slice(1).reduce((a, b) => a.add(b, k), list[0]),
};
export type { Curve, CPt };
export { dot, cross, len, dist, mul };
