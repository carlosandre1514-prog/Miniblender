import {
  type V3,
  type V2,
  type M4,
  add,
  sub,
  mul,
  dot,
  cross,
  len,
  dist,
  norm,
  mix,
  perp,
  rotateAround,
  clamp,
  lerp,
  xf,
  DEG,
  TAU,
} from './math.ts';

export type CurveKind = 'smooth' | 'linear' | 'bezier' | 'bspline';
export interface CurveOpts {
  closed?: boolean;
  kind?: CurveKind;
  tension?: number;
}
/** Ponto de curva: [x,y,z] ou [x,y,z,raio]. */
export type CPt = V3 | [number, number, number, number];

/** Curva 3D parametrizada por comprimento de arco (t de 0 a 1). O 4º valor de cada ponto, se houver, é o raio e também é interpolado. */
export class Curve {
  closed: boolean;
  kind: CurveKind;
  tension: number;
  pts: CPt[];
  hasRadius: boolean;
  private D!: Float64Array;
  private L!: Float64Array;
  private n = 0;
  constructor(pts: CPt[], o: CurveOpts = {}) {
    if (!pts || pts.length < 2) throw new Error('curve(): são necessários pelo menos 2 pontos.');
    this.pts = pts.map((p) => p.slice() as CPt);
    this.closed = !!o.closed;
    this.kind = o.kind ?? 'smooth';
    this.tension = o.tension ?? 0.5;
    this.hasRadius = pts.some((p) => p.length > 3);
    this.bake();
  }
  private raw(seg: number, u: number): [number, number, number, number] {
    const P = this.pts,
      n = P.length,
      g = (i: number) => {
        if (this.closed) return P[((i % n) + n) % n];
        if (i < 0) {
          const a = P[0],
            b = P[1];
          return [2 * a[0] - b[0], 2 * a[1] - b[1], 2 * a[2] - b[2], a[3] ?? 0];
        }
        if (i >= n) {
          const a = P[n - 1],
            b = P[n - 2];
          return [2 * a[0] - b[0], 2 * a[1] - b[1], 2 * a[2] - b[2], a[3] ?? 0];
        }
        return P[i];
      };
    const o: number[] = [0, 0, 0, 0];
    if (this.kind === 'linear') {
      const a = g(seg),
        b = g(seg + 1);
      for (let k = 0; k < 4; k++) o[k] = lerp((a[k] as number) ?? 0, (b[k] as number) ?? 0, u);
    } else if (this.kind === 'bezier') {
      const a = P[seg * 3],
        b = P[seg * 3 + 1],
        c = P[seg * 3 + 2],
        d = P[(seg * 3 + 3) % n],
        w = 1 - u;
      for (let k = 0; k < 4; k++)
        o[k] =
          w * w * w * ((a[k] as number) ?? 0) +
          3 * w * w * u * ((b[k] as number) ?? 0) +
          3 * w * u * u * ((c[k] as number) ?? 0) +
          u * u * u * ((d[k] as number) ?? 0);
    } else {
      const a = g(seg - 1),
        b = g(seg),
        c = g(seg + 1),
        d = g(seg + 2);
      if (this.kind === 'bspline') {
        const w0 = (1 - u) ** 3 / 6,
          w1 = (3 * u ** 3 - 6 * u * u + 4) / 6,
          w2 = (-3 * u ** 3 + 3 * u * u + 3 * u + 1) / 6,
          w3 = u ** 3 / 6;
        for (let k = 0; k < 4; k++)
          o[k] = w0 * ((a[k] as number) ?? 0) + w1 * ((b[k] as number) ?? 0) + w2 * ((c[k] as number) ?? 0) + w3 * ((d[k] as number) ?? 0);
      } else {
        // Catmull-Rom centrípeta: não faz laços nem ultrapassa pontos próximos
        const al = this.tension,
          dt = (p: any, q: any) => Math.max(1e-6, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) ** al),
          t0 = 0,
          t1 = t0 + dt(a, b),
          t2 = t1 + dt(b, c),
          t3 = t2 + dt(c, d),
          t = lerp(t1, t2, u);
        for (let k = 0; k < 4; k++) {
          const p0 = (a[k] as number) ?? 0,
            p1 = (b[k] as number) ?? 0,
            p2 = (c[k] as number) ?? 0,
            p3 = (d[k] as number) ?? 0;
          if (k === 3) {
            const m1 = (p2 - p0) / 2,
              m2 = (p3 - p1) / 2,
              lo = Math.min(p1, p2),
              hi = Math.max(p1, p2),
              h =
                (2 * u ** 3 - 3 * u * u + 1) * p1 + (u ** 3 - 2 * u * u + u) * m1 + (-2 * u ** 3 + 3 * u * u) * p2 + (u ** 3 - u * u) * m2;
            o[3] = clamp(h, lo, hi);
            continue;
          }
          const A1 = ((t1 - t) * p0 + (t - t0) * p1) / (t1 - t0),
            A2 = ((t2 - t) * p1 + (t - t1) * p2) / (t2 - t1),
            A3 = ((t3 - t) * p2 + (t - t2) * p3) / (t3 - t2);
          const B1 = ((t2 - t) * A1 + (t - t0) * A2) / (t2 - t0),
            B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1);
          o[k] = ((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1);
        }
      }
    }
    return o as any;
  }
  get segs() {
    const n = this.pts.length;
    return this.kind === 'bezier' ? Math.floor((this.closed ? n : n - 1) / 3) : this.closed ? n : n - 1;
  }
  private bake() {
    const segs = this.segs,
      per = this.kind === 'linear' ? 1 : Math.max(8, Math.min(64, Math.ceil(1200 / segs)));
    this.n = segs * per + 1;
    const D = new Float64Array(this.n * 4),
      L = new Float64Array(this.n);
    for (let i = 0; i < this.n; i++) {
      const s = Math.min(segs - 1, Math.floor(i / per)),
        p = this.raw(s, (i - s * per) / per);
      D.set(p, i * 4);
      if (i) L[i] = L[i - 1] + Math.hypot(D[4 * i] - D[4 * i - 4], D[4 * i + 1] - D[4 * i - 3], D[4 * i + 2] - D[4 * i - 2]);
    }
    this.D = D;
    this.L = L;
  }
  get length() {
    return this.L[this.n - 1];
  }
  private find(t: number): [number, number] {
    const L = this.L,
      n = this.n,
      tot = L[n - 1];
    if (this.closed) t = t - Math.floor(t === 1 ? 0 : t);
    const s = clamp(t) * tot;
    let a = 0,
      b = n - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (L[m] <= s) a = m;
      else b = m;
    }
    const d = L[b] - L[a];
    return [a, d > 0 ? (s - L[a]) / d : 0];
  }
  at(t: number): V3 {
    const [i, u] = this.find(t),
      D = this.D,
      a = 4 * i,
      b = a + 4;
    return [lerp(D[a], D[b], u), lerp(D[a + 1], D[b + 1], u), lerp(D[a + 2], D[b + 2], u)];
  }
  radius(t: number): number {
    const [i, u] = this.find(t),
      D = this.D;
    return lerp(D[4 * i + 3], D[4 * i + 7], u);
  }
  tangent(t: number): V3 {
    const e = 1e-3,
      a = this.closed ? this.at((t - e + 1) % 1) : this.at(Math.max(0, t - e)),
      b = this.closed ? this.at((t + e) % 1) : this.at(Math.min(1, t + e));
    return norm(sub(b, a));
  }
  /** n pontos igualmente espaçados ao longo do comprimento */
  points(n: number): V3[] {
    const o: V3[] = [];
    for (let i = 0; i < n; i++) o.push(this.at(this.closed ? i / n : i / (n - 1 || 1)));
    return o;
  }
  /** parâmetros t mais densos onde a curva dobra mais (malha adaptada) */
  adaptive(n: number): number[] {
    const K = 256,
      W = new Float64Array(K + 1),
      ts: number[] = [];
    let prev = this.tangent(0);
    for (let i = 1; i <= K; i++) {
      const t = this.tangent(i / K),
        a = Math.acos(clamp(dot(prev, t), -1, 1));
      W[i] = W[i - 1] + 1 / K + a / 3;
      prev = t;
    }
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * W[K];
      let a = 0,
        b = K;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        if (W[m] <= s) a = m;
        else b = m;
      }
      ts.push((a + (W[b] > W[a] ? (s - W[a]) / (W[b] - W[a]) : 0)) / K);
    }
    ts[0] = 0;
    ts[n] = 1;
    return ts;
  }
  /** referenciais sem torção (dupla reflexão): {p, t, n, b} por parâmetro */
  frames(ts: number[], up?: V3): { p: V3; t: V3; n: V3; b: V3; r: number }[] {
    const T0 = this.tangent(ts[0]);
    let n: V3 = up ? sub(up, mul(T0, dot(up, T0))) : [0, 0, 0];
    n = len(n) < 1e-6 ? perp(T0) : norm(n);
    const o = [{ p: this.at(ts[0]), t: T0, n, b: cross(T0, n), r: this.radius(ts[0]) }];
    for (let i = 1; i < ts.length; i++) {
      const p = this.at(ts[i]),
        t = this.tangent(ts[i]),
        a = o[i - 1],
        v1 = sub(p, a.p),
        c1 = dot(v1, v1);
      let r = a.n;
      if (c1 > 1e-18) {
        const rl = sub(a.n, mul(v1, (2 / c1) * dot(v1, a.n))),
          tl = sub(a.t, mul(v1, (2 / c1) * dot(v1, a.t))),
          v2 = sub(t, tl),
          c2 = dot(v2, v2);
        r = c2 > 1e-18 ? sub(rl, mul(v2, (2 / c2) * dot(v2, rl))) : rl;
      }
      r = norm(sub(r, mul(t, dot(r, t))));
      if (len(r) < 0.5) r = perp(t);
      o.push({ p, t, n: r, b: cross(t, r), r: this.radius(ts[i]) });
    }
    if (this.closed && ts.length > 2) {
      // distribui a torção residual
      const f = o[0],
        l = o[o.length - 1];
      let a = Math.atan2(dot(cross(l.n, f.n), l.t), dot(l.n, f.n));
      for (let i = 1; i < o.length; i++) {
        const k = o[i],
          q = (a * i) / (o.length - 1);
        k.n = rotateAround(k.n, k.t, q);
        k.b = cross(k.t, k.n);
      }
    }
    return o;
  }
  map(fn: (p: V3, t: number) => V3): Curve {
    const n = this.pts.length;
    return new Curve(
      this.pts.map((p, i) => {
        const q = fn([p[0], p[1], p[2]], i / (n - 1 || 1));
        return p.length > 3 ? ([...q, p[3]] as CPt) : q;
      }),
      this,
    );
  }
  transform(m: M4) {
    return this.map((p) => xf(m, p));
  }
  move(x: number, y: number, z: number) {
    return this.map((p) => [p[0] + x, p[1] + y, p[2] + z]);
  }
  mirror(axis: 'x' | 'y' | 'z' = 'x') {
    const k = 'xyz'.indexOf(axis);
    return this.map((p) => {
      const q = p.slice() as V3;
      q[k] = -q[k];
      return q;
    });
  }
  reversed() {
    return new Curve(this.pts.slice().reverse(), this);
  }
  /** ponto mais próximo: {t, p, d} */
  closest(q: V3): { t: number; p: V3; d: number } {
    const { D, L, n } = this;
    let bd = Infinity,
      bt = 0,
      bp: V3 = [0, 0, 0];
    for (let i = 0; i < n - 1; i++) {
      const a: V3 = [D[4 * i], D[4 * i + 1], D[4 * i + 2]],
        b: V3 = [D[4 * i + 4], D[4 * i + 5], D[4 * i + 6]],
        ab = sub(b, a),
        l2 = dot(ab, ab),
        u = l2 > 0 ? clamp(dot(sub(q, a), ab) / l2) : 0,
        p = mix(a, b, u),
        d = dist(p, q);
      if (d < bd) {
        bd = d;
        bt = lerp(L[i], L[i + 1], u) / (this.length || 1);
        bp = p;
      }
    }
    return { t: bt, p: bp, d: bd };
  }
}
export const isCurve = (x: any): x is Curve => x instanceof Curve;
export const toCurve = (x: Curve | CPt[], o?: CurveOpts): Curve => (isCurve(x) ? x : new Curve(x, o));

/** Hélice em torno de Y. */
export function helix(
  o: { radius?: number; radiusTop?: number; height?: number; turns?: number; points?: number; start?: number } = {},
): Curve {
  const { radius = 0.5, height = 1, turns = 3 } = o,
    r2 = o.radiusTop ?? radius,
    n = o.points ?? Math.max(8, Math.ceil(turns * 16)),
    st = (o.start ?? 0) * DEG;
  const p: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = st + t * turns * TAU,
      r = lerp(radius, r2, t);
    p.push([Math.cos(a) * r, t * height, Math.sin(a) * r]);
  }
  return new Curve(p);
}
/** Arco no plano XY (ou no plano com a normal dada). */
export function arc(o: { radius?: number; from?: number; to?: number; center?: V3; plane?: 'xy' | 'xz' | 'yz'; points?: number }): Curve {
  const { radius = 1, from = 0, to = 180, center = [0, 0, 0], plane = 'xy' } = o,
    n = o.points ?? Math.max(4, Math.ceil(Math.abs(to - from) / 12)),
    full = Math.abs(to - from) >= 359.999,
    p: V3[] = [];
  for (let i = 0; i <= n - (full ? 1 : 0); i++) {
    const a = lerp(from, to, i / n) * DEG,
      c = Math.cos(a) * radius,
      s = Math.sin(a) * radius;
    p.push(add(center as V3, plane === 'xy' ? [c, s, 0] : plane === 'xz' ? [c, 0, s] : [0, c, s]));
  }
  return new Curve(p, { closed: full });
}

/** Suaviza um perfil 2D [[x,y],...] com Catmull-Rom; pontos repetidos viram quina. */
export function smooth2(pts: V2[], per = 6, closed = false): V2[] {
  const out: V2[] = [],
    n = pts.length,
    runs: V2[][] = [];
  let cur: V2[] = [];
  const same = (a: V2, b: V2) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9;
  if (closed && !pts.some((p, i) => same(p, pts[(i + 1) % n]))) {
    const c = new Curve(
      pts.map((p) => [p[0], p[1], 0] as V3),
      { closed: true },
    );
    return c.points(n * per).map((p) => [p[0], p[1]]);
  }
  const L = closed ? [...pts, pts[0]] : pts;
  for (let i = 0; i < L.length; i++) {
    cur.push(L[i]);
    if (i + 1 < L.length && same(L[i], L[i + 1])) {
      runs.push(cur);
      cur = [];
    }
  }
  runs.push(cur);
  for (const r of runs) {
    if (r.length === 1) {
      out.push(r[0]);
      continue;
    }
    if (r.length === 2) {
      if (!out.length || !same(out[out.length - 1], r[0])) out.push(r[0]);
      out.push(r[1]);
      continue;
    }
    const c = new Curve(r.map((p) => [p[0], p[1], 0] as V3)),
      k = (r.length - 1) * per;
    for (let i = 0; i <= k; i++) {
      const p = c.at(i / k),
        q: V2 = [p[0], p[1]];
      if (!out.length || !same(out[out.length - 1], q)) out.push(q);
    }
  }
  if (closed && out.length > 1 && same(out[0], out[out.length - 1])) out.pop();
  return out;
}
