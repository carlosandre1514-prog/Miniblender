import {
  type V3,
  type V2,
  add,
  sub,
  mul,
  dot,
  cross,
  norm,
  mad,
  basis,
  perp,
  rotateAround,
  clamp,
  fromFrame,
  mmul,
  scaling,
  translation,
  rotationEuler,
  TAU,
  DEG,
  type M4,
} from './math.ts';
import { Mesh, Builder, triangulateCorners, join, type FaceSel, type VertSel } from './mesh.ts';
import { Rng } from './noise.ts';

export interface Hit {
  d: number;
  p: V3;
  n: V3;
  face: number;
  tri: number;
  u: number;
  v: number;
}

/** Árvore de volumes sobre os triângulos: ponto mais próximo, raio, dentro/fora. */
export class BVH {
  m: Mesh;
  T: Uint32Array;
  F: Uint32Array;
  B: Float32Array;
  L: Int32Array;
  N: Int32Array;
  order: Uint32Array;
  private vn: Float32Array | null = null;
  constructor(m: Mesh) {
    this.m = m;
    const { tri, face } = triangulateCorners(m),
      n = face.length,
      P = m.P,
      T = new Uint32Array(tri.length);
    for (let i = 0; i < T.length; i++) T[i] = m.C[tri[i]];
    const cen = new Float32Array(n * 3),
      lo = new Float32Array(n * 3),
      hi = new Float32Array(n * 3);
    for (let t = 0; t < n; t++)
      for (let k = 0; k < 3; k++) {
        const a = P[3 * T[3 * t] + k],
          b = P[3 * T[3 * t + 1] + k],
          c = P[3 * T[3 * t + 2] + k];
        lo[3 * t + k] = Math.min(a, b, c);
        hi[3 * t + k] = Math.max(a, b, c);
        cen[3 * t + k] = (a + b + c) / 3;
      }
    const order = new Uint32Array(n);
    for (let i = 0; i < n; i++) order[i] = i;
    const cap = Math.max(1, 2 * n),
      B = new Float32Array(cap * 6),
      L = new Int32Array(cap),
      N = new Int32Array(cap);
    let nn = 1;
    const st: [number, number, number][] = [[0, 0, n]];
    while (st.length) {
      const [id, s, e] = st.pop()!;
      let x0 = Infinity,
        y0 = Infinity,
        z0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity,
        z1 = -Infinity;
      const c0 = [Infinity, Infinity, Infinity],
        c1 = [-Infinity, -Infinity, -Infinity];
      for (let i = s; i < e; i++) {
        const t = 3 * order[i];
        if (lo[t] < x0) x0 = lo[t];
        if (lo[t + 1] < y0) y0 = lo[t + 1];
        if (lo[t + 2] < z0) z0 = lo[t + 2];
        if (hi[t] > x1) x1 = hi[t];
        if (hi[t + 1] > y1) y1 = hi[t + 1];
        if (hi[t + 2] > z1) z1 = hi[t + 2];
        for (let k = 0; k < 3; k++) {
          const c = cen[t + k];
          if (c < c0[k]) c0[k] = c;
          if (c > c1[k]) c1[k] = c;
        }
      }
      B.set([x0, y0, z0, x1, y1, z1], id * 6);
      if (e - s <= 4) {
        L[id] = s;
        N[id] = e - s;
        continue;
      }
      let ax = 0;
      if (c1[1] - c0[1] > c1[ax] - c0[ax]) ax = 1;
      if (c1[2] - c0[2] > c1[ax] - c0[ax]) ax = 2;
      const mid = (c0[ax] + c1[ax]) / 2;
      let i = s,
        j = e - 1;
      while (i <= j) {
        if (cen[3 * order[i] + ax] < mid) i++;
        else {
          const q = order[i];
          order[i] = order[j];
          order[j] = q;
          j--;
        }
      }
      if (i === s || i === e) i = (s + e) >> 1;
      const l = nn;
      nn += 2;
      L[id] = l;
      N[id] = 0;
      st.push([l, s, i], [l + 1, i, e]);
    }
    this.T = new Uint32Array(n * 3);
    this.F = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      const t = order[i];
      this.T[3 * i] = T[3 * t];
      this.T[3 * i + 1] = T[3 * t + 1];
      this.T[3 * i + 2] = T[3 * t + 2];
      this.F[i] = face[t];
    }
    this.order = order;
    this.B = B.slice(0, nn * 6);
    this.L = L.slice(0, nn);
    this.N = N.slice(0, nn);
  }
  /** refaz as caixas depois que os pontos se moveram, sem refazer a árvore */
  refit() {
    const { B, L, N, T } = this,
      P = this.m.P;
    this.vn = null;
    // filhos sempre têm número maior que o pai
    for (let id = N.length - 1; id >= 0; id--) {
      const o = 6 * id;
      if (N[id]) {
        for (let k = 0; k < 3; k++) {
          let a = Infinity,
            b = -Infinity;
          for (let q = 3 * L[id]; q < 3 * (L[id] + N[id]); q++) {
            const x = P[3 * T[q] + k];
            if (x < a) a = x;
            if (x > b) b = x;
          }
          B[o + k] = a;
          B[o + 3 + k] = b;
        }
      } else {
        const a = 6 * L[id];
        for (let k = 0; k < 3; k++) {
          B[o + k] = Math.min(B[a + k], B[a + 6 + k]);
          B[o + 3 + k] = Math.max(B[a + 3 + k], B[a + 9 + k]);
        }
      }
    }
  }
  /** faces cuja caixa chega a menos de r do trecho a–b */
  around(a: V3, b: V3, r: number): Set<number> {
    const { L, N, B, F } = this,
      out = new Set<number>(),
      lo = [0, 1, 2].map((k) => Math.min(a[k], b[k]) - r),
      hi = [0, 1, 2].map((k) => Math.max(a[k], b[k]) + r),
      st = [0];
    if (!F.length) return out;
    while (st.length) {
      const id = st.pop()!,
        i = 6 * id;
      if (B[i] > hi[0] || B[i + 1] > hi[1] || B[i + 2] > hi[2] || B[i + 3] < lo[0] || B[i + 4] < lo[1] || B[i + 5] < lo[2]) continue;
      if (N[id]) for (let t = L[id]; t < L[id] + N[id]; t++) out.add(F[t]);
      else st.push(L[id], L[id] + 1);
    }
    return out;
  }
  private boxD(id: number, x: number, y: number, z: number) {
    const B = this.B,
      i = id * 6,
      a = Math.max(B[i] - x, 0, x - B[i + 3]),
      b = Math.max(B[i + 1] - y, 0, y - B[i + 4]),
      c = Math.max(B[i + 2] - z, 0, z - B[i + 5]);
    return a * a + b * b + c * c;
  }
  /** ponto mais próximo; ok(face) pode recusar faces, como as que olham para o outro lado */
  closest(p: V3, max = Infinity, ok?: (face: number) => boolean): Hit | null {
    const { L, N, T } = this,
      P = this.m.P,
      [x, y, z] = p;
    if (!this.F.length) return null;
    let best = max * max,
      bt = -1,
      bu = 0,
      bv = 0;
    const st = [0],
      sd = [this.boxD(0, x, y, z)];
    while (st.length) {
      const id = st.pop()!;
      if (sd.pop()! >= best) continue;
      if (N[id]) {
        for (let t = L[id]; t < L[id] + N[id]; t++) {
          if (ok && !ok(this.F[t])) continue;
          // ponto mais próximo no triângulo (Ericson)
          const a = 3 * T[3 * t],
            b = 3 * T[3 * t + 1],
            c = 3 * T[3 * t + 2],
            ax = P[a],
            ay = P[a + 1],
            az = P[a + 2],
            e1x = P[b] - ax,
            e1y = P[b + 1] - ay,
            e1z = P[b + 2] - az,
            e2x = P[c] - ax,
            e2y = P[c + 1] - ay,
            e2z = P[c + 2] - az,
            px = x - ax,
            py = y - ay,
            pz = z - az;
          const d1 = e1x * px + e1y * py + e1z * pz,
            d2 = e2x * px + e2y * py + e2z * pz;
          let u = 0,
            v = 0;
          const g11 = e1x * e1x + e1y * e1y + e1z * e1z,
            g12 = e1x * e2x + e1y * e2y + e1z * e2z,
            g22 = e2x * e2x + e2y * e2y + e2z * e2z;
          if (d1 <= 0 && d2 <= 0) {
            /* vértice a */
          } else {
            const d3 = d1 - g11,
              d4 = d2 - g12,
              d5 = d1 - g12,
              d6 = d2 - g22;
            if (d3 >= 0 && d4 <= d3) u = 1;
            else {
              const vc = d1 * d4 - d3 * d2;
              if (vc <= 0 && d1 >= 0 && d3 <= 0) u = d1 / (d1 - d3 || 1e-30);
              else if (d6 >= 0 && d5 <= d6) v = 1;
              else {
                const vb = d5 * d2 - d1 * d6;
                if (vb <= 0 && d2 >= 0 && d6 <= 0) v = d2 / (d2 - d6 || 1e-30);
                else {
                  const va = d3 * d6 - d5 * d4;
                  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
                    v = (d4 - d3) / (d4 - d3 + (d5 - d6) || 1e-30);
                    u = 1 - v;
                  } else {
                    const dn = 1 / (va + vb + vc || 1e-30);
                    u = vb * dn;
                    v = vc * dn;
                  }
                }
              }
            }
          }
          const qx = e1x * u + e2x * v - px,
            qy = e1y * u + e2y * v - py,
            qz = e1z * u + e2z * v - pz,
            d = qx * qx + qy * qy + qz * qz;
          if (d < best) {
            best = d;
            bt = t;
            bu = u;
            bv = v;
          }
        }
        continue;
      }
      const l = L[id],
        a = this.boxD(l, x, y, z),
        b = this.boxD(l + 1, x, y, z);
      if (a < b) {
        if (b < best) {
          st.push(l + 1);
          sd.push(b);
        }
        if (a < best) {
          st.push(l);
          sd.push(a);
        }
      } else {
        if (a < best) {
          st.push(l);
          sd.push(a);
        }
        if (b < best) {
          st.push(l + 1);
          sd.push(b);
        }
      }
    }
    if (bt < 0) return null;
    return this.hit(bt, bu, bv, Math.sqrt(best));
  }
  private hit(t: number, u: number, v: number, d: number): Hit {
    const m = this.m,
      a = m.p(this.T[3 * t]),
      e1 = sub(m.p(this.T[3 * t + 1]), a),
      e2 = sub(m.p(this.T[3 * t + 2]), a);
    return { d, p: add(a, add(mul(e1, u), mul(e2, v))), n: norm(cross(e1, e2)), face: this.F[t], tri: t, u, v };
  }
  raycast(o: V3, d: V3, max = Infinity, both = true): Hit | null {
    const { B, L, N, T } = this,
      P = this.m.P;
    if (!this.F.length) return null;
    let best = max,
      bt = -1,
      bu = 0,
      bv = 0;
    const ix = 1 / (d[0] || 1e-30),
      iy = 1 / (d[1] || 1e-30),
      iz = 1 / (d[2] || 1e-30),
      st = [0];
    while (st.length) {
      const id = st.pop()!,
        i = id * 6,
        t0 = (B[i] - o[0]) * ix,
        t1 = (B[i + 3] - o[0]) * ix,
        t2 = (B[i + 1] - o[1]) * iy,
        t3 = (B[i + 4] - o[1]) * iy,
        t4 = (B[i + 2] - o[2]) * iz,
        t5 = (B[i + 5] - o[2]) * iz,
        tn = Math.max(Math.min(t0, t1), Math.min(t2, t3), Math.min(t4, t5), 0),
        tf = Math.min(Math.max(t0, t1), Math.max(t2, t3), Math.max(t4, t5));
      if (tn > tf || tn > best) continue;
      if (!N[id]) {
        st.push(L[id], L[id] + 1);
        continue;
      }
      for (let t = L[id]; t < L[id] + N[id]; t++) {
        const a = 3 * T[3 * t],
          b = 3 * T[3 * t + 1],
          c = 3 * T[3 * t + 2],
          ax = P[b] - P[a],
          ay = P[b + 1] - P[a + 1],
          az = P[b + 2] - P[a + 2],
          bx = P[c] - P[a],
          by = P[c + 1] - P[a + 1],
          bz = P[c + 2] - P[a + 2],
          hx = d[1] * bz - d[2] * by,
          hy = d[2] * bx - d[0] * bz,
          hz = d[0] * by - d[1] * bx,
          det = ax * hx + ay * hy + az * hz;
        if (Math.abs(det) < 1e-20 || (!both && det < 0)) continue;
        const f = 1 / det,
          sx = o[0] - P[a],
          sy = o[1] - P[a + 1],
          sz = o[2] - P[a + 2],
          u = f * (sx * hx + sy * hy + sz * hz);
        if (u < 0 || u > 1) continue;
        const qx = sy * az - sz * ay,
          qy = sz * ax - sx * az,
          qz = sx * ay - sy * ax,
          v = f * (d[0] * qx + d[1] * qy + d[2] * qz);
        if (v < 0 || u + v > 1) continue;
        const q = f * (bx * qx + by * qy + bz * qz);
        if (q > 1e-9 && q < best) {
          best = q;
          bt = t;
          bu = u;
          bv = v;
        }
      }
    }
    return bt < 0 ? null : this.hit(bt, bu, bv, best);
  }
  /** distância com sinal (negativa dentro). Usa a pseudo-normal, estável em arestas e vértices. */
  signed(p: V3, max = Infinity): number {
    const h = this.closest(p, max);
    if (!h) return max;
    if (h.d < 1e-12) return 0;
    this.vn ??= this.m.vertNormals();
    let n = h.n;
    const w = 1 - h.u - h.v,
      e = 1e-5,
      z = [w, h.u, h.v].map((q) => (q < e ? 0 : 1));
    if (z[0] + z[1] + z[2] < 3) {
      n = [0, 0, 0];
      for (let k = 0; k < 3; k++)
        if (z[k]) {
          const i = 3 * this.T[3 * h.tri + k];
          n = add(n, [this.vn[i], this.vn[i + 1], this.vn[i + 2]]);
        }
      if (z[0] + z[1] + z[2] === 2) n = add(mul(n, 0.5), h.n);
    }
    return dot(sub(p, h.p), n) < 0 ? -h.d : h.d;
  }
  inside(p: V3): boolean {
    return this.signed(p) < 0;
  }
}
const cache = new WeakMap<Mesh, BVH>();
export const bvhOf = (m: Mesh): BVH => {
  let b = cache.get(m);
  if (!b) cache.set(m, (b = new BVH(m)));
  return b;
};

/* =============== projeção e espalhamento =============== */
/** Cola os vértices na superfície de outra malha (offset acima dela). dir: projeta só nessa direção. */
export function shrinkwrap(m: Mesh, to: Mesh, o: { offset?: number; dir?: V3; sel?: VertSel; strength?: number; max?: number } = {}): Mesh {
  const b = bvhOf(to),
    P = m.P.slice(),
    k = o.strength ?? 1,
    d = o.dir && norm(o.dir);
  for (const i of m.selVerts(o.sel ?? null)) {
    const p = m.p(i);
    let h: Hit | null;
    if (d) {
      const a = b.raycast(p, d, o.max),
        c = b.raycast(p, mul(d, -1), o.max);
      h = !a ? c : !c ? a : a.d < c.d ? a : c;
    } else h = b.closest(p, o.max);
    if (!h) continue;
    const q = mad(h.p, d ? mul(d, -1) : h.n, o.offset ?? 0);
    for (let j = 0; j < 3; j++) P[3 * i + j] += (q[j] - p[j]) * k;
  }
  return m.share({ P });
}
export interface Spot {
  p: V3;
  n: V3;
  t: V3;
  face: number;
  i: number;
  r: number;
}
/** Espalha pontos na superfície. density(p)=0..1 controla onde; dist é a distância mínima entre eles. */
export function scatter(
  m: Mesh,
  count: number,
  o: {
    seed?: number;
    dist?: number;
    density?: (v: { x: number; y: number; z: number; nx: number; ny: number; nz: number; attr(name: string): number }) => number;
    sel?: FaceSel;
    group?: string;
  } = {},
): Spot[] {
  const R = new Rng(o.seed ?? 1),
    { tri, face } = triangulateCorners(m),
    ok = new Uint8Array(m.nF);
  for (const f of m.selFaces(o.group ?? o.sel ?? null)) ok[f] = 1;
  const cum: number[] = [],
    id: number[] = [];
  let A = 0;
  const FN = m.faceNormals(),
    VN = m.vertNormals();
  for (let t = 0; t < face.length; t++) {
    if (!ok[face[t]]) continue;
    const a = m.p(m.C[tri[3 * t]]),
      b = m.p(m.C[tri[3 * t + 1]]),
      c = m.p(m.C[tri[3 * t + 2]]);
    A += Math.hypot(...cross(sub(b, a), sub(c, a))) / 2;
    cum.push(A);
    id.push(t);
  }
  if (!cum.length) return [];
  const out: Spot[] = [],
    md = o.dist ?? 0,
    H = new Map<string, V3[]>(),
    key = (p: V3) => p.map((x) => Math.floor(x / (md || 1)));
  const tries = count * (md || o.density ? 24 : 1);
  for (let q = 0; q < tries && out.length < count; q++) {
    const x = R.next() * A;
    let lo = 0,
      hi = cum.length - 1;
    while (lo < hi) {
      const k = (lo + hi) >> 1;
      if (cum[k] < x) lo = k + 1;
      else hi = k;
    }
    const t = id[lo],
      s = Math.sqrt(R.next()),
      v = R.next(),
      w = [1 - s, s * (1 - v), s * v];
    let p: V3 = [0, 0, 0],
      n: V3 = [0, 0, 0];
    const f = face[t];
    for (let k = 0; k < 3; k++) {
      const i = m.C[tri[3 * t + k]];
      p = mad(p, m.p(i), w[k]);
      n = mad(n, [VN[3 * i], VN[3 * i + 1], VN[3 * i + 2]], w[k]);
    }
    const fn: V3 = [FN[4 * f], FN[4 * f + 1], FN[4 * f + 2]];
    n = norm(n);
    if (dot(n, fn) < Math.cos(m.smooth * DEG)) n = fn;
    if (o.density) {
      const attr = (name: string) => {
        const a = m.attrs[name];
        return a ? w.reduce((s, x, k) => s + x * a.data[m.C[tri[3 * t + k]] * a.size], 0) : 0;
      };
      if (R.next() > o.density({ x: p[0], y: p[1], z: p[2], nx: n[0], ny: n[1], nz: n[2], attr })) continue;
    }
    if (md) {
      const c = key(p);
      let bad = false;
      for (let i = -1; i <= 1 && !bad; i++)
        for (let j = -1; j <= 1 && !bad; j++)
          for (let k = -1; k <= 1 && !bad; k++)
            for (const z of H.get(`${c[0] + i},${c[1] + j},${c[2] + k}`) ?? [])
              if ((z[0] - p[0]) ** 2 + (z[1] - p[1]) ** 2 + (z[2] - p[2]) ** 2 < md * md) {
                bad = true;
                break;
              }
      if (bad) continue;
      const ks = c.join();
      const l = H.get(ks);
      l ? l.push(p) : H.set(ks, [p]);
    }
    out.push({ p, n, t: rotateAround(perp(n), n, R.next() * TAU), face: f, i: out.length, r: R.next() });
  }
  return out;
}
export type InstOpts = {
  scale?: number | [number, number] | ((s: Spot, i: number) => number | V3);
  align?: number;
  up?: V3;
  spin?: boolean | number;
  offset?: number;
  tilt?: number;
  seed?: number;
  fn?: (m: Mesh, s: Spot, i: number) => Mesh;
};
/** Matrizes de posicionamento de cada ponto. O eixo Y da peça segue a normal conforme align (0..1). */
export function placements(spots: (Spot | V3)[], o: InstOpts = {}, kinds = 1): { s: Spot; kind: number; M: M4 }[] {
  const R = new Rng(o.seed ?? 7),
    al = o.align ?? 1,
    up = o.up ?? ([0, 1, 0] as V3);
  return spots.map((q, i) => {
    const s: Spot = Array.isArray(q) ? { p: q as V3, n: up, t: [1, 0, 0], face: -1, i, r: R.next() } : q,
      kind = kinds > 1 ? R.int(0, kinds - 1) : 0;
    const y = norm(add(mul(s.n, al), mul(up, 1 - al))),
      [, , yy] = basis(y);
    let x = norm(sub(s.t, mul(yy, dot(s.t, yy))));
    if (o.spin === false) x = basis(yy, [0, 0, 1])[0];
    else if (typeof o.spin === 'number') x = rotateAround(x, yy, R.range(-o.spin, o.spin) * DEG);
    const z = cross(x, yy);
    let M = fromFrame(x, yy, z, mad(s.p, yy, o.offset ?? 0));
    if (o.tilt) M = mmul(M, rotationEuler([R.range(-o.tilt, o.tilt), 0, R.range(-o.tilt, o.tilt)]));
    const k = typeof o.scale === 'function' ? o.scale(s, i) : Array.isArray(o.scale) ? R.range(o.scale[0], o.scale[1]) : (o.scale ?? 1);
    return { s, kind, M: mmul(M, scaling(typeof k === 'number' ? [k, k, k] : k)) };
  });
}
/** Copia uma malha (ou sorteia entre várias) em cada ponto e junta tudo. */
export function instance(src: Mesh | Mesh[], spots: (Spot | V3)[], o: InstOpts = {}): Mesh {
  const S = Array.isArray(src) ? src : [src];
  return join(placements(spots, o, S.length).map((q, i) => (o.fn ? o.fn(S[q.kind], q.s, i) : S[q.kind]).transform(q.M)));
}
export { translation, clamp };
export type { V2 };
export { Builder };
