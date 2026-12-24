import { type V3, add, sub, mul, mad, dot, cross, len, dist, norm, clamp, smoothstep, basis, rotateAround, TAU, DEG } from './math.ts';
import { Mesh, Builder, join, triangulate, remapVerts, type FaceSel, type VertSel } from './mesh.ts';
import { Curve, toCurve, type CPt } from './curve.ts';
import { Shape } from './shape2d.ts';
import { type Spot } from './bvh.ts';
import { sdf } from './sdf.ts';
import { Rng, noise3 } from './noise.ts';
import { MeshoptSimplifier } from 'meshoptimizer';

/* =============== entalhe e relevo =============== */
export interface CarveOpts {
  width?: number | ((t: number) => number);
  depth?: number | ((t: number) => number);
  profile?: 'round' | 'v' | 'flat' | 'ridge';
  dir?: V3;
  sel?: VertSel;
  mirror?: 'x' | 'z';
  soft?: number;
}
/** Entalha (depth>0) ou levanta (depth<0) um traço que segue a curva: rugas, pálpebras, frisos, veias. Precisa de malha densa. */
export function carve(m: Mesh, curve: Curve | CPt[] | (Curve | CPt[])[], o: CarveOpts = {}): Mesh {
  const L = Array.isArray(curve) && !(typeof (curve as any)[0]?.[0] === 'number') ? (curve as (Curve | CPt[])[]) : [curve as Curve | CPt[]],
    N = m.vertNormals(),
    D = new Float32Array(m.nV),
    list = L.flatMap((c) => {
      const q = toCurve(c as any);
      return o.mirror ? [q, q.mirror(o.mirror)] : [q];
    }),
    ok = o.sel ? new Uint8Array(m.nV) : null;
  if (ok) for (const v of m.selVerts(o.sel)) ok[v] = 1;
  for (const c of list) {
    const n = Math.max(12, Math.min(200, Math.ceil(c.length / 0.01))),
      pts = Array.from({ length: n + 1 }, (_, i) => c.at(i / n)),
      wf = typeof o.width === 'function' ? o.width : () => (o.width as number) ?? 0.02,
      df = typeof o.depth === 'function' ? o.depth : () => (o.depth as number) ?? 0.01;
    let wm = 0;
    for (let i = 0; i <= n; i++) wm = Math.max(wm, wf(i / n));
    const lo = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k])) - wm),
      hi = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])) + wm);
    for (let v = 0; v < m.nV; v++) {
      if (ok && !ok[v]) continue;
      const x = m.P[3 * v],
        y = m.P[3 * v + 1],
        z = m.P[3 * v + 2];
      if (x < lo[0] || y < lo[1] || z < lo[2] || x > hi[0] || y > hi[1] || z > hi[2]) continue;
      let bd = Infinity,
        bt = 0;
      for (let i = 0; i < n; i++) {
        const a = pts[i],
          b = pts[i + 1],
          bx = b[0] - a[0],
          by = b[1] - a[1],
          bz = b[2] - a[2],
          px = x - a[0],
          py = y - a[1],
          pz = z - a[2],
          t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1e-30)),
          qx = px - bx * t,
          qy = py - by * t,
          qz = pz - bz * t,
          d = qx * qx + qy * qy + qz * qz;
        if (d < bd) {
          bd = d;
          bt = (i + t) / n;
        }
      }
      const w = wf(bt),
        d = Math.sqrt(bd) / (w || 1e-9);
      if (d >= 1) continue;
      const k =
          o.profile === 'v'
            ? 1 - d
            : o.profile === 'flat'
              ? 1 - smoothstep(1 - (o.soft ?? 0.4), 1, d)
              : o.profile === 'ridge'
                ? (1 - d * d) ** 2 - 0.45 * Math.exp(-((d - 0.75) ** 2) / 0.02)
                : (1 - d * d) ** 2,
        h = -df(bt) * k;
      if (Math.abs(h) > Math.abs(D[v])) D[v] = h;
    }
  }
  const P = m.P.slice(),
    dir = o.dir && norm(o.dir);
  for (let v = 0; v < m.nV; v++) if (D[v]) for (let k = 0; k < 3; k++) P[3 * v + k] += (dir ? -dir[k] : N[3 * v + k]) * D[v];
  return m.share({ P });
}
/** Carimba uma forma 2D em relevo na superfície (depth>0 levanta). Precisa de malha densa. */
export function emboss(
  m: Mesh,
  shape: Shape,
  o: { at: V3; normal?: V3; up?: V3; scale?: number; depth?: number; soft?: number; reach?: number },
): Mesh {
  const n = norm(o.normal ?? [0, 0, 1]),
    [t, b] = basis(n, o.up ?? [0, 1, 0]),
    s = o.scale ?? 1,
    soft = o.soft ?? 0.004,
    E = shape.loops,
    N = m.vertNormals(),
    P = m.P.slice(),
    bb = shape.bounds() as any,
    rc = o.reach ?? 0.3 * s;
  for (let v = 0; v < m.nV; v++) {
    const q = sub(m.p(v), o.at),
      h = dot(q, n);
    if (Math.abs(h) > rc || N[3 * v] * n[0] + N[3 * v + 1] * n[1] + N[3 * v + 2] * n[2] < 0.1) continue;
    const x = dot(q, t) / s,
      y = dot(q, b) / s;
    if (x < bb.min[0] - soft || y < bb.min[1] - soft || x > bb.max[0] + soft || y > bb.max[1] + soft) continue;
    let d = Infinity,
      ins = false;
    for (const l of E)
      for (let i = 0; i < l.length; i++) {
        const a = l[i],
          c = l[(i + 1) % l.length],
          ex = c[0] - a[0],
          ey = c[1] - a[1],
          px = x - a[0],
          py = y - a[1],
          k = clamp((px * ex + py * ey) / (ex * ex + ey * ey || 1e-30));
        d = Math.min(d, Math.hypot(px - ex * k, py - ey * k));
        if (a[1] > y !== c[1] > y && x < (ex * (y - a[1])) / ey + a[0]) ins = !ins;
      }
    const w = smoothstep(-soft, soft, (ins ? d : -d) * s) * (o.depth ?? 0.01);
    for (let k = 0; k < 3; k++) P[3 * v + k] += N[3 * v + k] * w;
  }
  return m.share({ P });
}

/* =============== densidade =============== */
/** Refaz a malha em quads uniformes (voxel). Funde partes que se cruzam. */
export const remesh = (m: Mesh, o: { res?: number; detail?: number; smooth?: number } = {}): Mesh => {
  const r = sdf.mesh(m).mesh({ detail: 120, ...o });
  return r;
};
let simpReady = false;
export const initSimplifier = async () => {
  await MeshoptSimplifier.ready;
  simpReady = true;
};
/** Reduz triângulos mantendo silhueta, grupos e emendas de UV. ratio 0..1 ou {tris}. */
export function decimate(m: Mesh, ratio = 0.5, o: { tris?: number; error?: number; lockBorder?: boolean; quads?: boolean } = {}): Mesh {
  if (!simpReady) throw new Error('Simplificador ainda não carregou.');
  const { tri, face } = triangulateCornersOf(m),
    key = new Map<string, number>(),
    rep: number[] = [],
    idx = new Uint32Array(tri.length),
    { C, uv } = m;
  for (let i = 0; i < tri.length; i++) {
    const c = tri[i],
      k = C[c] + '|' + m.G[face[(i / 3) | 0]] + (uv ? '|' + Math.round(uv[2 * c] * 1e5) + '|' + Math.round(uv[2 * c + 1] * 1e5) : '');
    let id = key.get(k);
    if (id === undefined) {
      id = rep.length;
      rep.push(c);
      key.set(k, id);
    }
    idx[i] = id;
  }
  const P = new Float32Array(rep.length * 3),
    g = new Uint16Array(rep.length);
  for (let i = 0; i < tri.length; i++) g[idx[i]] = m.G[face[(i / 3) | 0]];
  rep.forEach((c, i) => {
    for (let k = 0; k < 3; k++) P[3 * i + k] = m.P[3 * C[c] + k];
  });
  const target = Math.max(4, Math.round(o.tris ?? (tri.length / 3) * ratio)) * 3,
    [ni] = MeshoptSimplifier.simplify(idx, P, 3, Math.min(target, idx.length), o.error ?? 0.05, o.lockBorder ? ['LockBorder'] : []);
  const nT = ni.length / 3,
    S = new Uint32Array(nT + 1),
    CC = new Uint32Array(ni.length),
    G = new Uint16Array(nT),
    UV = uv && new Float32Array(ni.length * 2);
  for (let t = 0; t < nT; t++) {
    S[t + 1] = 3 * t + 3;
    G[t] = g[ni[3 * t]];
    for (let k = 0; k < 3; k++) {
      const c = rep[ni[3 * t + k]];
      CC[3 * t + k] = C[c];
      if (UV) {
        UV[2 * (3 * t + k)] = uv![2 * c];
        UV[2 * (3 * t + k) + 1] = uv![2 * c + 1];
      }
    }
  }
  const r = new Mesh(m.P, S, CC, G);
  r.groups = m.groups;
  r.uv = UV;
  r.attrs = m.attrs;
  r.smooth = m.smooth;
  const id = new Int32Array(m.nV);
  for (let i = 0; i < id.length; i++) id[i] = i;
  return remapVerts(r, id);
}
import { triangulateCorners as triangulateCornersOf } from './mesh.ts';

/* =============== fios, pelos, penas =============== */
export interface StrandOpts {
  length?: number | ((s: Spot, i: number) => number);
  width?: number;
  tip?: number;
  segments?: number;
  sides?: number;
  gravity?: number;
  curl?: number;
  curlFreq?: number;
  frizz?: number;
  clump?: number;
  clumpSize?: number;
  comb?: V3 | ((p: V3, n: V3) => V3);
  lift?: number;
  seed?: number;
  collide?: Mesh;
  flat?: boolean;
  vary?: number;
}
/** atlas próprio dos fios: cada um ocupa uma célula alta e estreita, da raiz à ponta. sides = lados do tubinho (0 = fita) */
export function strandAtlas(m: Mesh, count: number, segments: number, sides: number, width = 0.001): Mesh {
  let R = 256;
  while (R < 2048 && R * R < count * 60) R *= 2;
  const nx = Math.max(1, Math.min(count, Math.floor(R / Math.max(3, Math.sqrt((R * R) / count / 7))))),
    ny = Math.ceil(count / nx),
    uv = new Float32Array(m.C.length * 2),
    st = new Float32Array(m.C.length * 2),
    q = sides || 1,
    per = segments * q;
  let len = 0;
  for (let f = 0; f < m.nF; f++) {
    const k = Math.floor(f / per),
      l = f - k * per,
      i = Math.floor(l / q),
      j = l % q,
      cx = (k % nx) / nx,
      cy = Math.floor(k / nx) / ny,
      c = m.S[f],
      u0 = cx + (0.14 + (0.72 * j) / q) / nx,
      u1 = cx + (0.14 + (0.72 * (j + 1)) / q) / nx,
      v0 = cy + (0.04 + (0.92 * i) / segments) / ny,
      v1 = cy + (0.04 + (0.92 * (i + 1)) / segments) / ny;
    uv.set([u0, v0, u1, v0, u1, v1, u0, v1], 2 * c);
    // st em metros: atravessado e ao longo do fio
    const s0 = (k % 997) * 0.0213 + j * width,
      a = 3 * m.C[c],
      b = 3 * m.C[c + 3],
      dl = Math.hypot(m.P[a] - m.P[b], m.P[a + 1] - m.P[b + 1], m.P[a + 2] - m.P[b + 2]);
    if (!l) len = 0;
    st.set([s0, len, s0 + width, len, s0 + width, len + dl, s0, len + dl], 2 * c);
    if (j === q - 1) len += dl;
  }
  m.uv = uv;
  m.st = st;
  m.uvKeep = R;
  return m;
}
/** junta penteados mantendo o atlas dos fios: cada parte ganha uma faixa da textura */
export function joinStrands(list: Mesh[]): Mesh {
  list = list.filter((m) => m.nF);
  if (list.length < 2 || !list.every((m) => m.uvKeep && m.uv)) return join(list);
  const all = list.reduce((a, m) => a + m.nF, 0),
    r = join(list);
  let x = 0,
    c = 0;
  const uv = new Float32Array(r.C.length * 2);
  for (const m of list) {
    const w = m.nF / all;
    for (let i = 0; i < m.C.length; i++) {
      uv[2 * (c + i)] = x + w * m.uv![2 * i];
      uv[2 * (c + i) + 1] = m.uv![2 * i + 1];
    }
    x += w;
    c += m.C.length;
  }
  r.uv = uv;
  r.uvKeep = Math.max(...list.map((m) => m.uvKeep));
  return r;
}
/** Fios a partir de pontos de scatter(). sides 3+ = tubinho, flat = fita. Grupo "strand", atributo root (0 raiz, 1 ponta). */
export function strands(spots: Spot[], o: StrandOpts = {}): Mesh {
  const R = new Rng(o.seed ?? 3),
    n = o.segments ?? 6,
    q = o.flat ? 2 : (o.sides ?? 3),
    w0 = o.width ?? 0.0012,
    tip = o.tip ?? 0.15,
    cs = o.clumpSize ?? 0.03,
    guide = new Map<string, Spot>(),
    P = new Float32Array(spots.length * (n + 1) * q * 3),
    at = new Float32Array(spots.length * (n + 1) * q),
    who = new Float32Array(spots.length * (n + 1) * q),
    F: number[] = [],
    lift = o.lift ?? 0.5;
  let v = 0;
  const path = (s: Spot, L: number, r1: number, r2: number): V3[] => {
    const comb = o.comb ? (typeof o.comb === 'function' ? o.comb(s.p, s.n) : o.comb) : s.n;
    let d = norm(add(mul(s.n, lift), mul(norm(sub(comb, mul(s.n, dot(comb, s.n)))), 1 - lift)));
    if (len(d) < 0.5) d = s.n;
    const pts: V3[] = [s.p],
      st = L / n,
      [cx, cy] = basis(d);
    let p = s.p;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      d = norm(add(d, [0, -(o.gravity ?? 0.3) * t * 0.6, 0]));
      if (o.frizz)
        d = norm(
          add(
            d,
            mul(
              [
                noise3(p[0] * 40 + r1 * 9, p[1] * 40, p[2] * 40),
                noise3(p[0] * 40, p[1] * 40 + r1 * 9, p[2] * 40 + 5),
                noise3(p[0] * 40 + 9, p[1] * 40, p[2] * 40 + r1 * 9),
              ],
              o.frizz,
            ),
          ),
        );
      p = mad(p, d, st);
      let e = p;
      if (o.curl) {
        const a = t * (o.curlFreq ?? 3) * TAU + r2 * TAU,
          k = o.curl * Math.min(1, t * 2);
        e = add(p, add(mul(cx, Math.cos(a) * k), mul(cy, Math.sin(a) * k)));
      }
      pts.push(e);
    }
    return pts;
  };
  for (const s of spots) {
    const L = (typeof o.length === 'function' ? o.length(s, s.i) : (o.length ?? 0.05)) * (1 + R.range(-1, 1) * (o.vary ?? 0.15));
    let pts = path(s, L, s.r, R.next());
    if (o.clump) {
      const k = s.p.map((x) => Math.floor(x / cs)).join();
      let g = guide.get(k);
      if (!g) guide.set(k, (g = s));
      if (g !== s) {
        const gp = path(g, L, g.r, g.r);
        pts = pts.map((p, i) => {
          const t = (i / n) * o.clump!;
          return [p[0] + (gp[i][0] - p[0]) * t, p[1] + (gp[i][1] - p[1]) * t, p[2] + (gp[i][2] - p[2]) * t];
        });
      }
    }
    let pn: V3 = s.t;
    const b0 = v;
    for (let i = 0; i <= n; i++) {
      const T = norm(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]));
      pn = norm(sub(pn, mul(T, dot(pn, T))));
      if (len(pn) < 0.5) pn = basis(T)[0];
      const bn = cross(T, pn),
        t = i / n,
        w = (w0 / 2) * (t < 0.12 ? 0.75 + t * 2.08 : 1 - (1 - tip) * ((t - 0.12) / 0.88) ** 1.6);
      for (let j = 0; j < q; j++) {
        const a = (j / q) * TAU,
          c = o.flat ? (j ? -1 : 1) : Math.cos(a),
          z = o.flat ? 0 : Math.sin(a);
        for (let k = 0; k < 3; k++) P[3 * v + k] = pts[i][k] + (pn[k] * c + bn[k] * z) * w;
        at[v] = t;
        who[v] = s.r;
        v++;
      }
    }
    for (let i = 0; i < n; i++)
      if (o.flat) {
        const a = b0 + 2 * i;
        F.push(a, a + 1, a + 3, a + 2);
      } else
        for (let j = 0; j < q; j++) {
          const a = b0 + i * q + j,
            b = b0 + i * q + ((j + 1) % q);
          F.push(a, b, b + q, a + q);
        }
  }
  const nF = F.length / 4,
    S = new Uint32Array(nF + 1);
  for (let i = 0; i <= nF; i++) S[i] = 4 * i;
  const m = new Mesh(P, S, F);
  m.groups = ['strand'];
  m.attrs.root = { size: 1, data: at };
  m.attrs.strand = { size: 1, data: who };
  m.smooth = 80;
  return nF ? strandAtlas(m, spots.length, n, o.flat ? 0 : q, o.flat ? w0 : (w0 * 3) / q) : m;
}
/** Folha/pétala/pena: lâmina com nervura. shape(t)=largura relativa. */
export function blade(
  o: {
    length?: number;
    width?: number;
    shape?: (t: number) => number;
    bend?: number;
    cup?: number;
    segments?: number;
    across?: number;
    thickness?: number;
    tip?: number;
    wave?: number;
    seed?: number;
  } = {},
): Mesh {
  const { length: L = 0.1, width: W = 0.04, bend = 30, cup = 0.25, segments: n = 10, across: q = 4, wave = 0 } = o,
    sh = o.shape ?? ((t: number) => Math.sin(Math.PI * Math.min(1, t * 1.02) ** 0.75) ** 0.8),
    P: V3[] = [],
    F: number[][] = [],
    st: number[] = [];
  const b = bend * DEG;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = b * t,
      y = Math.abs(b) < 1e-4 ? L * t : (L / b) * Math.sin(a),
      z = Math.abs(b) < 1e-4 ? 0 : (L / b) * (1 - Math.cos(a)),
      w = Math.max(0.0005 * W, sh(t) * W);
    for (let j = 0; j <= q; j++) {
      const u = (j / q) * 2 - 1,
        up = cup * w * u * u * 0.5 + Math.sin(t * 14 + (o.seed ?? 0)) * wave * w * u * u;
      P.push([(u * w) / 2, y - Math.sin(a) * up * -1, z + Math.cos(a) * up]);
      st.push((u * W) / 2, L * t);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < q; j++) {
      const a = i * (q + 1) + j;
      F.push([a, a + 1, a + q + 2, a + q + 1]);
    }
  let m = Mesh.from(P, F);
  m.st = Float32Array.from(F.flatMap((f) => f.flatMap((v) => [st[2 * v], st[2 * v + 1]])));
  m.groups = ['blade'];
  m.smooth = 70;
  m.attrs.root = { size: 1, data: Float32Array.from(P.map((_, i) => Math.floor(i / (q + 1)) / n)) };
  return m;
}
export { join, triangulate, Builder, dist, rotateAround };
export type { FaceSel };
