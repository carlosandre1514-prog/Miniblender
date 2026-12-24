import {
  type V3,
  add,
  sub,
  mul,
  mad,
  dot,
  cross,
  len,
  dist,
  norm,
  mix,
  clamp,
  lerp,
  DEG,
  rotateAround,
  translation,
  scaling,
  mmul,
  rotationAxis,
} from './math.ts';
import {
  Mesh,
  Builder,
  Topo,
  Vtx,
  ekey,
  type FaceSel,
  type EdgeSel,
  type VertSel,
  compact,
  pickFaces,
  join,
  weld,
  remapVerts,
  flipFaces,
  components,
  triangulateCorners,
} from './mesh.ts';

/* =============== extrusão, inset, exclusão =============== */
export interface ExtrudeOpts {
  dir?: V3;
  scale?: number | V3;
  individual?: boolean;
  steps?: number;
  twist?: number;
  group?: string;
  curve?: (t: number) => number;
}
/** Extruda faces. dist > 0 sai da superfície, < 0 entra. As faces de topo mantêm os mesmos índices. */
export function extrude(m: Mesh, sel: FaceSel, distv = 0.1, o: ExtrudeOpts = {}): Mesh {
  const F = m.selFaces(sel);
  if (!F.length) return m;
  const steps = Math.max(1, Math.round(o.steps ?? 1)),
    side: number[] = [];
  let cur = m,
    prevT = 0;
  const sc: V3 = o.scale === undefined ? [1, 1, 1] : typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : o.scale,
    at = (t: number): V3 => {
      const k = o.curve ? o.curve(t) : -1;
      return k >= 0 ? [k, k, k] : [lerp(1, sc[0], t), lerp(1, sc[1], t), lerp(1, sc[2], t)];
    };
  for (let s = 1; s <= steps; s++) {
    const t = s / steps,
      a = at(prevT),
      b = at(t),
      rel: V3 = [b[0] / (a[0] || 1e-6), b[1] / (a[1] || 1e-6), b[2] / (a[2] || 1e-6)];
    const before = cur.nF;
    cur = (o.individual ? extrudeEach : extrudeRegion)(cur, F, distv / steps, o.dir, rel, (o.twist ?? 0) / steps, o.group, s);
    for (let f = before; f < cur.nF; f++) side.push(f);
    prevT = t;
  }
  cur.last = { top: F, side };
  return cur;
}
function regionInfo(m: Mesh, F: number[]) {
  const t = m.topo,
    inS = new Uint8Array(m.nF),
    cs = new Uint8Array(t.nE);
  for (const f of F) inS[f] = 1;
  for (const f of F) for (let c = m.S[f]; c < m.S[f + 1]; c++) if (cs[t.ce[c]] < 3) cs[t.ce[c]]++;
  const bc: number[] = [];
  for (const f of F) for (let c = m.S[f]; c < m.S[f + 1]; c++) if (cs[t.ce[c]] === 1) bc.push(c);
  return { t, inS, cs, bc };
}
function regionNormals(m: Mesh, F: number[]): Map<number, V3> {
  const FN = m.faceNormals(),
    N = new Map<number, V3>(),
    L = new Map<number, V3[]>();
  for (const f of F) {
    const s = m.S[f],
      e = m.S[f + 1],
      n: V3 = [FN[4 * f], FN[4 * f + 1], FN[4 * f + 2]];
    for (let c = s; c < e; c++) {
      const v = m.C[c],
        p = m.p(v),
        a = norm(sub(m.p(m.C[c > s ? c - 1 : e - 1]), p)),
        b = norm(sub(m.p(m.C[c + 1 < e ? c + 1 : s]), p)),
        w = Math.acos(clamp(dot(a, b), -1, 1));
      N.set(v, add(N.get(v) ?? [0, 0, 0], mul(n, w)));
      const l = L.get(v);
      if (l) l.push(n);
      else L.set(v, [n]);
    }
  }
  for (const [v, n] of N) {
    const u = norm(n),
      l = L.get(v)!;
    let k = Infinity;
    for (const q of l) k = Math.min(k, dot(u, q));
    N.set(v, mul(u, 1 / Math.max(0.35, k)));
  }
  return N;
}
function xformRegion(p: V3, c: V3, axis: V3, sc: V3, tw: number): V3 {
  let q = sub(p, c);
  if (sc[0] !== 1 || sc[1] !== 1 || sc[2] !== 1) {
    const h = mul(axis, dot(q, axis)),
      r = sub(q, h);
    q = sc[0] === sc[1] && sc[1] === sc[2] ? add(h, mul(r, sc[0])) : [q[0] * sc[0], q[1] * sc[1], q[2] * sc[2]];
  }
  if (tw) q = rotateAround(q, axis, tw * DEG);
  return add(c, q);
}
function centerOf(m: Mesh, F: number[]): { c: V3; n: V3 } {
  const FN = m.faceNormals();
  let c: V3 = [0, 0, 0],
    n: V3 = [0, 0, 0],
    a = 0;
  for (const f of F) {
    const w = FN[4 * f + 3] || 1e-12;
    c = add(c, mul(m.faceCenter(f), w));
    n = add(n, mul([FN[4 * f], FN[4 * f + 1], FN[4 * f + 2]], w));
    a += w;
  }
  return { c: mul(c, 1 / a), n: norm(n) };
}
function extrudeRegion(
  m: Mesh,
  F: number[],
  d: number,
  dir: V3 | undefined,
  sc: V3,
  tw: number,
  group: string | undefined,
  step: number,
): Mesh {
  const { inS, bc } = regionInfo(m, F),
    N = regionNormals(m, F),
    b = new Builder(m),
    dup = new Map<number, number>(),
    { c, n } = centerOf(m, F),
    plain = sc[0] === 1 && sc[1] === 1 && sc[2] === 1 && !tw;
  for (const [v, nv] of N) {
    let p = m.p(v);
    if (!plain) p = xformRegion(p, c, len(n) > 0.5 ? n : [0, 1, 0], sc, tw);
    dup.set(v, b.copy(v, dir ? mad(p, dir, d) : mad(p, nv, d)));
  }
  for (let f = 0; f < m.nF; f++) inS[f] ? b.keep(f, (v) => dup.get(v)!) : b.keep(f);
  const g = group !== undefined ? b.gid(group) : -1,
    t = m.topo;
  let u = 0;
  for (const c0 of bc) {
    const v = m.C[c0],
      w = m.C[t.next(c0)],
      l = dist(m.p(v), m.p(w)),
      h0 = (step - 1) * Math.abs(d),
      h1 = step * Math.abs(d);
    b.face([v, w, dup.get(w)!, dup.get(v)!], g >= 0 ? g : m.G[t.cf[c0]], null, [u, h0, u + l, h0, u + l, h1, u, h1]);
    u += l;
  }
  return b.build();
}
function extrudeEach(
  m: Mesh,
  F: number[],
  d: number,
  dir: V3 | undefined,
  sc: V3,
  tw: number,
  group: string | undefined,
  step: number,
): Mesh {
  const b = new Builder(m),
    inS = new Uint8Array(m.nF),
    FN = m.faceNormals();
  for (const f of F) inS[f] = 1;
  const sides: [number[], number, number[]][] = [],
    g = group !== undefined ? b.gid(group) : -1;
  for (let f = 0; f < m.nF; f++) {
    if (!inS[f]) {
      b.keep(f);
      continue;
    }
    const n: V3 = [FN[4 * f], FN[4 * f + 1], FN[4 * f + 2]],
      c = m.faceCenter(f),
      L = m.face(f),
      D = L.map((v) => b.copy(v, mad(xformRegion(m.p(v), c, n, sc, tw), dir ?? n, d)));
    let k = 0;
    b.keep(f, () => D[k++]);
    let u = 0;
    for (let i = 0; i < L.length; i++) {
      const j = (i + 1) % L.length,
        l = dist(m.p(L[i]), m.p(L[j])),
        h0 = (step - 1) * Math.abs(d),
        h1 = step * Math.abs(d);
      sides.push([[L[i], L[j], D[j], D[i]], g >= 0 ? g : m.G[f], [u, h0, u + l, h0, u + l, h1, u, h1]]);
      u += l;
    }
  }
  for (const [l, gr, st] of sides) b.face(l, gr, null, st);
  return b.build();
}
/** Recuo das bordas para dentro da região (ou de cada face). depth afunda (<0) ou levanta (>0) o miolo. */
export function inset(m: Mesh, sel: FaceSel, width = 0.05, o: { depth?: number; individual?: boolean; group?: string } = {}): Mesh {
  const F = m.selFaces(sel);
  if (!F.length) return m;
  const b = new Builder(m),
    FN = m.faceNormals(),
    g = o.group !== undefined ? b.gid(o.group) : -1,
    inS = new Uint8Array(m.nF),
    t = m.topo,
    ring: [number[], number][] = [],
    N = (f: number): V3 => [FN[4 * f], FN[4 * f + 1], FN[4 * f + 2]],
    dep = o.depth ?? 0;
  for (const f of F) inS[f] = 1;
  const off = (p: V3, a: V3, q: V3, n1: V3, n2: V3): V3 => {
    const d1 = cross(n1, norm(sub(p, a))),
      d2 = cross(n2, norm(sub(q, p))),
      k = width / Math.max(0.2, 1 + dot(d1, d2));
    return add(p, mul(add(d1, d2), k));
  };
  if (o.individual) {
    for (let f = 0; f < m.nF; f++) {
      if (!inS[f]) {
        b.keep(f);
        continue;
      }
      const L = m.face(f),
        n = N(f),
        k = L.length,
        D = L.map((v, i) => b.copy(v, mad(off(m.p(v), m.p(L[(i + k - 1) % k]), m.p(L[(i + 1) % k]), n, n), n, dep)));
      let i = 0;
      b.keep(f, () => D[i++]);
      for (let j = 0; j < k; j++) ring.push([[L[j], L[(j + 1) % k], D[(j + 1) % k], D[j]], g >= 0 ? g : m.G[f]]);
    }
  } else {
    const { bc } = regionInfo(m, F),
      inc = new Map<number, number>(),
      out = new Map<number, number>();
    for (const c of bc) {
      out.set(m.C[c], c);
      inc.set(m.C[t.next(c)], c);
    }
    const RN = dep ? regionNormals(m, F) : null,
      dup = new Map<number, number>();
    for (const [v, co] of out) {
      const ci = inc.get(v);
      if (ci === undefined) continue;
      let p = off(m.p(v), m.p(m.C[ci]), m.p(m.C[t.next(co)]), N(t.cf[ci]), N(t.cf[co]));
      if (RN) p = mad(p, RN.get(v)!, dep);
      dup.set(v, b.copy(v, p));
    }
    if (RN) for (const [v, n] of RN) if (!dup.has(v)) dup.set(v, b.copy(v, mad(m.p(v), n, dep)));
    for (let f = 0; f < m.nF; f++) inS[f] ? b.keep(f, (v) => dup.get(v) ?? v) : b.keep(f);
    for (const c of bc) {
      const v = m.C[c],
        w = m.C[t.next(c)];
      if (dup.has(v) && dup.has(w)) ring.push([[v, w, dup.get(w)!, dup.get(v)!], g >= 0 ? g : m.G[t.cf[c]]]);
    }
  }
  const s0 = b.nF;
  for (const [l, gr] of ring) b.face(l, gr);
  return b.build({ top: F, inner: F, ring: Array.from({ length: ring.length }, (_, i) => s0 + i) });
}
export function deleteFaces(m: Mesh, sel: FaceSel): Mesh {
  const D = new Uint8Array(m.nF);
  for (const f of m.selFaces(sel)) D[f] = 1;
  const k: number[] = [];
  for (let f = 0; f < m.nF; f++) if (!D[f]) k.push(f);
  return pickFaces(m, k);
}
export const keepFaces = (m: Mesh, sel: FaceSel): Mesh => pickFaces(m, m.selFaces(sel));
/** Cada face vira triângulos em leque com um vértice central (elevado por h). */
export function poke(m: Mesh, sel: FaceSel, h = 0): Mesh {
  const b = new Builder(m),
    inS = new Uint8Array(m.nF),
    FN = m.faceNormals();
  for (const f of m.selFaces(sel)) inS[f] = 1;
  const nw: number[] = [];
  for (let f = 0; f < m.nF; f++) {
    if (!inS[f]) {
      b.keep(f);
      continue;
    }
    const L = m.face(f),
      c = b.mix(
        L,
        L.map(() => 1 / L.length),
        mad(m.faceCenter(f), [FN[4 * f], FN[4 * f + 1], FN[4 * f + 2]], h),
      );
    for (let i = 0; i < L.length; i++) nw.push(b.face([L[i], L[(i + 1) % L.length], c], m.G[f]));
  }
  return b.build({ top: nw });
}

/** Laços de borda aberta: listas de vértices na direção em que um preenchimento deve percorrer. */
export function boundaryLoops(m: Mesh): number[][] {
  const t = m.topo,
    nx = new Map<number, number[]>();
  for (let c = 0; c < m.C.length; c++)
    if (t.cnt[t.ce[c]] === 1) {
      const a = m.C[c],
        b = m.C[t.next(c)],
        l = nx.get(b);
      if (l) l.push(a);
      else nx.set(b, [a]);
    }
  const out: number[][] = [];
  for (const [s] of nx) {
    let v = s;
    const L: number[] = [];
    while (nx.get(v)?.length) {
      L.push(v);
      v = nx.get(v)!.pop()!;
      if (v === s) break;
    }
    if (L.length >= 3) out.push(L);
  }
  return out;
}
export function fillHoles(m: Mesh, o: { max?: number; kind?: 'ngon' | 'fan' | 'grid'; group?: string } = {}): Mesh {
  const L = boundaryLoops(m);
  if (!L.length) return m;
  const b = new Builder(m);
  for (let f = 0; f < m.nF; f++) b.keep(f);
  const g = b.gid(o.group ?? 'cap'),
    nw: number[] = [];
  for (const l of L) {
    if (o.max && l.length > o.max) continue;
    if (o.kind === 'fan') {
      const c = b.mix(
        l,
        l.map(() => 1 / l.length),
      );
      for (let i = 0; i < l.length; i++) nw.push(b.face([l[i], l[(i + 1) % l.length], c], g));
    } else nw.push(b.face(l, g));
  }
  return b.build({ cap: nw });
}
/** Liga duas regiões de faces (apaga as faces e une as bordas com quads): alças, túneis, dedos. */
export function bridge(
  m: Mesh,
  selA: FaceSel,
  selB: FaceSel,
  o: { steps?: number; twist?: number; smooth?: number; group?: string } = {},
): Mesh {
  const loopOf = (F: number[]) => {
    const { bc, t } = regionInfo(m, F),
      nx = new Map<number, number>();
    for (const c of bc) nx.set(m.C[c], m.C[t.next(c)]);
    const s = nx.keys().next().value as number,
      L = [s];
    let v = nx.get(s)!;
    while (v !== s && L.length <= nx.size) {
      L.push(v);
      v = nx.get(v)!;
    }
    return L;
  };
  const FA = m.selFaces(selA),
    FB = m.selFaces(selB);
  if (!FA.length || !FB.length) throw new Error('bridge(): uma das seleções está vazia.');
  const A = loopOf(FA),
    B0 = loopOf(FB).reverse(),
    na = centerOf(m, FA).n,
    nb = centerOf(m, FB).n,
    n = A.length;
  let B = B0;
  if (B.length !== n) throw new Error(`bridge(): as bordas têm ${n} e ${B.length} vértices; precisam ser iguais.`);
  let best = 0,
    bd = Infinity;
  for (let s = 0; s < n; s++) {
    let d = 0;
    for (let i = 0; i < n; i++) d += dist(m.p(A[i]), m.p(B[(i + s) % n])) ** 2;
    if (d < bd) {
      bd = d;
      best = s;
    }
  }
  best += o.twist ?? 0;
  B = A.map((_, i) => B0[(((i + best) % n) + n) % n]);
  const b = new Builder(m),
    del = new Uint8Array(m.nF);
  for (const f of [...FA, ...FB]) del[f] = 1;
  for (let f = 0; f < m.nF; f++) if (!del[f]) b.keep(f);
  const st = Math.max(1, o.steps ?? 1),
    g = b.gid(o.group ?? 'bridge'),
    nw: number[] = [];
  let prev = A;
  for (let k = 1; k <= st; k++) {
    const u = k / st;
    const cur =
      k === st
        ? B
        : A.map((a, i) => {
            const p = m.p(a),
              q = m.p(B[i]);
            let r = mix(p, q, u);
            if (o.smooth) {
              const L = dist(p, q) * o.smooth,
                w = 1 - u,
                c1 = mad(p, na, L),
                c2 = mad(q, nb, L);
              r = [0, 1, 2].map((j) => w ** 3 * p[j] + 3 * w * w * u * c1[j] + 3 * w * u * u * c2[j] + u ** 3 * q[j]) as V3;
            }
            return b.mix([a, B[i]], [1 - u, u], r);
          });
    for (let i = 0; i < n; i++) nw.push(b.face([prev[i], prev[(i + 1) % n], cur[(i + 1) % n], cur[i]], g));
    prev = cur;
  }
  return b.build({ side: nw });
}

/* =============== cortes =============== */
type Side = 'both' | 'above' | 'below';
/** Divide as faces onde D troca de sinal e guarda o lado pedido. line dá a direção do corte em cada face. */
function split(m: Mesh, D: Float32Array, keep: Side, line?: (f: number) => V3): { b: Builder; made: number[]; side: Int8Array } {
  const b = new Builder(m),
    t = m.topo,
    em = new Map<number, number>(),
    used = (s: number) => keep === 'both' || (keep === 'above' ? s > 0 : s < 0),
    made: number[] = [],
    side: number[] = [];
  const at = (a: number, c: number, e: number) => {
    let v = em.get(e);
    if (v === undefined) {
      const w = D[a] / (D[a] - D[c]);
      v = b.mix([a, c], [1 - w, w]);
      em.set(e, v);
      const cr = m.crease?.get(ekey(a, c));
      if (cr) {
        b.crease.set(ekey(a, v), cr);
        b.crease.set(ekey(v, c), cr);
      }
    }
    return v;
  };
  for (let f = 0; f < m.nF; f++) {
    const s = m.S[f],
      e = m.S[f + 1];
    let pos = false,
      neg = false;
    for (let c = s; c < e; c++) {
      if (D[m.C[c]] > 0) pos = true;
      if (D[m.C[c]] < 0) neg = true;
    }
    if (!(pos && neg)) {
      if (pos ? used(1) : neg ? used(-1) : keep === 'both') {
        b.keep(f);
        side.push(pos ? 1 : neg ? -1 : 0);
      }
      continue;
    }
    // percorre inserindo os pontos de corte
    const L: { v: number; d: number; uv: number[]; st: number[] }[] = [];
    const g2 = (A: Float32Array | null, c: number) => (A ? [A[2 * c], A[2 * c + 1]] : []);
    for (let c = s; c < e; c++) {
      const v = m.C[c],
        cn = c + 1 < e ? c + 1 : s,
        w = m.C[cn];
      L.push({ v, d: Math.sign(D[v]), uv: g2(m.uv, c), st: g2(m.st, c) });
      if (D[v] * D[w] < 0) {
        const k = D[v] / (D[v] - D[w]),
          l2 = (A: Float32Array | null) => (A ? [lerp(A[2 * c], A[2 * cn], k), lerp(A[2 * c + 1], A[2 * cn + 1], k)] : []);
        L.push({ v: at(v, w, t.ce[c]), d: 0, uv: l2(m.uv), st: l2(m.st) });
      }
    }
    // divide pelos pontos no corte, ordenados ao longo da linha
    const zeros = L.filter((q) => q.d === 0);
    let polys = [L];
    if (zeros.length > 1) {
      let dir = line?.(f);
      if (!dir) {
        let far = -1;
        for (const x of zeros)
          for (const y of zeros) {
            const q = sub(b.pos(y.v), b.pos(x.v)),
              l = len(q);
            if (l > far) {
              far = l;
              dir = q;
            }
          }
      }
      zeros.sort((x, y) => dot(b.pos(x.v), dir!) - dot(b.pos(y.v), dir!));
    }
    for (let i = 0; i + 1 < zeros.length; i++) {
      const A = zeros[i],
        B = zeros[i + 1];
      for (let q = 0; q < polys.length; q++) {
        const P = polys[q],
          ia = P.indexOf(A),
          ib = P.indexOf(B);
        if (ia < 0 || ib < 0) continue;
        const lo = Math.min(ia, ib),
          hi = Math.max(ia, ib);
        if (hi - lo < 2 || lo + P.length - hi < 2) break;
        const p1 = P.slice(lo, hi + 1),
          p2 = [...P.slice(hi), ...P.slice(0, lo + 1)],
          s1 = p1.some((x) => x.d > 0) ? 1 : p1.some((x) => x.d < 0) ? -1 : 0,
          s2 = p2.some((x) => x.d > 0) ? 1 : p2.some((x) => x.d < 0) ? -1 : 0;
        if (s1 === s2 && s1 !== 0) break;
        polys.splice(q, 1, p1, p2);
        break;
      }
    }
    for (const P of polys) {
      const sg = P.some((x) => x.d > 0) ? 1 : -1;
      if (used(sg)) {
        made.push(
          b.face(
            P.map((x) => x.v),
            m.G[f],
            P.flatMap((x) => x.uv),
            P.flatMap((x) => x.st),
          ),
        );
        side.push(sg);
      }
    }
  }
  return { b, made, side: Int8Array.from(side) };
}
/** valores do campo por vértice; quem está quase no corte desliza até ele, para a borda sair limpa */
function field(m: Mesh, fn: (v: Vtx) => number): { m: Mesh; D: Float32Array } {
  const N = m.vertNormals(),
    n = m.nV,
    D = new Float32Array(n),
    t = m.topo,
    best = new Float32Array(n).fill(0.3),
    to = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const d = +fn(new Vtx(m, i, m.P, N));
    if (!Number.isFinite(d)) throw new Error('clip/region: a função precisa devolver um número em todos os pontos.');
    D[i] = Math.abs(d) < 1e-9 ? 0 : d;
  }
  for (let e = 0; e < t.nE; e++) {
    const a = t.ea[e],
      b = t.eb[e];
    if (D[a] * D[b] >= 0) continue;
    const w = D[a] / (D[a] - D[b]);
    if (w < best[a]) {
      best[a] = w;
      to[a] = b;
    }
    if (1 - w < best[b]) {
      best[b] = 1 - w;
      to[b] = a;
    }
  }
  const P = m.P.slice(),
    attrs: Mesh['attrs'] = {};
  for (const k in m.attrs) attrs[k] = { size: m.attrs[k].size, data: m.attrs[k].data.slice() };
  for (let i = 0; i < n; i++) {
    const j = to[i];
    if (j < 0) continue;
    // o vizinho pode ter deslizado também: usa sempre os valores originais
    const w = best[i];
    for (let k = 0; k < 3; k++) P[3 * i + k] = lerp(m.P[3 * i + k], m.P[3 * j + k], w);
    for (const k in attrs) {
      const { size, data } = m.attrs[k];
      for (let q = 0; q < size; q++) attrs[k].data[i * size + q] = lerp(data[i * size + q], data[j * size + q], w);
    }
  }
  for (let i = 0; i < n; i++) if (to[i] >= 0) D[i] = 0;
  return { m: m.share({ P, attrs, last: m.last }), D };
}
/** Fica com a parte da superfície onde fn(v) > 0, com a borda exatamente em fn = 0 (barras, decotes, janelas curvas). */
export function clip(m: Mesh, fn: (v: Vtx) => number): Mesh {
  const q = field(m, fn),
    { b, made } = split(q.m, q.D, 'above');
  return b.build({ cut: made });
}
/** Dá nome à parte onde fn(v) > 0 e põe arestas exatamente na divisa: separa materiais em qualquer superfície. */
export function region(m: Mesh, fn: (v: Vtx) => number, name: string): Mesh {
  if (typeof name !== 'string') throw new Error("region espera a função e o nome do grupo: .region((v) => v.y - 0.1, 'faixa')");
  const q = field(m, fn),
    { b, made, side } = split(q.m, q.D, 'both'),
    g = b.gid(name);
  for (let f = 0; f < side.length; f++) if (side[f] > 0) b.g.a[f] = g;
  return b.build({ cut: made });
}
/** Corta por um plano (ponto + normal). keep: 'both' só adiciona o laço; 'above'/'below' descarta o outro lado e tampa. */
export function cut(m: Mesh, o: { normal?: V3; point?: V3; offset?: number; keep?: Side; cap?: boolean; group?: string }): Mesh {
  const n = norm(o.normal ?? [0, 1, 0]),
    h = o.offset ?? (o.point ? dot(n, o.point) : 0),
    D = new Float32Array(m.nV),
    scale = len(m.bounds().size) || 1,
    eps = scale * 1e-6,
    keep = o.keep ?? 'both';
  for (let i = 0; i < m.nV; i++) {
    const d = dot(n, m.p(i)) - h;
    D[i] = Math.abs(d) < eps ? 0 : d;
  }
  const fn = m.faceNormals(),
    { b, made } = split(m, D, keep, (f) => norm(cross(n, [fn[4 * f], fn[4 * f + 1], fn[4 * f + 2]])));
  let r = b.build({ cut: made });
  if (keep !== 'both' && o.cap !== false) {
    // tampa só os laços que estão no plano
    const loops = boundaryLoops(r).filter((l) => l.every((v) => Math.abs(dot(n, r.p(v)) - h) < eps * 20));
    if (loops.length) {
      const bb = new Builder(r);
      for (let f = 0; f < r.nF; f++) bb.keep(f);
      const g = bb.gid(o.group ?? 'cut'),
        nw: number[] = [];
      for (const l of loops)
        nw.push(
          bb.face(
            l,
            g,
            null,
            r.st
              ? l.flatMap((v) => {
                  const p = r.p(v),
                    a = Math.abs(n[1]) > 0.9 ? [p[0], p[2]] : Math.abs(n[0]) > 0.7 ? [p[2], p[1]] : [p[0], p[1]];
                  return a;
                })
              : null,
          ),
        );
      r = bb.build({ cut: nw });
    }
  }
  return r;
}
/** Laço de corte: atravessa o anel de quads que passa pela aresta escolhida (a primeira que o filtro aceitar). */
export function loopCut(m: Mesh, sel: EdgeSel, o: { cuts?: number; at?: number | number[] } = {}): Mesh {
  const E = m.selEdges(sel);
  if (!E.length) throw new Error('loopCut(): nenhuma aresta atende ao filtro.');
  const t = m.topo,
    k = Math.max(1, o.cuts ?? 1),
    at = Array.isArray(o.at) ? o.at : o.at !== undefined ? [o.at] : Array.from({ length: k }, (_, i) => (i + 1) / (k + 1));
  const e0 = E[0],
    dirOf = new Map<number, number>();
  dirOf.set(e0, t.ea[e0]);
  const facesCut = new Set<number>(),
    st = [e0],
    cornerOf = (f: number, e: number) => {
      for (let c = m.S[f]; c < m.S[f + 1]; c++) if (t.ce[c] === e) return c;
      return -1;
    };
  while (st.length) {
    const e = st.pop()!,
      from = dirOf.get(e)!;
    for (const f of [t.f0[e], t.f1[e]]) {
      if (f < 0 || facesCut.has(f) || m.S[f + 1] - m.S[f] !== 4) continue;
      facesCut.add(f);
      const c = cornerOf(f, e),
        op = t.next(t.next(c)),
        oe = t.ce[op],
        startsFrom = m.C[c] === from;
      if (!dirOf.has(oe)) {
        dirOf.set(oe, startsFrom ? m.C[t.next(op)] : m.C[op]);
        st.push(oe);
      }
    }
  }
  const b = new Builder(m),
    pts = new Map<number, number[]>();
  for (const [e, a] of dirOf) {
    const c = t.ea[e] === a ? t.eb[e] : t.ea[e];
    pts.set(
      e,
      at.map((u) => b.mix([a, c], [1 - u, u])),
    );
  }
  const nw: number[] = [];
  for (let f = 0; f < m.nF; f++) {
    if (facesCut.has(f)) {
      let c = m.S[f];
      while (!dirOf.has(t.ce[c]) || !dirOf.has(t.ce[t.next(t.next(c))])) c++;
      const c1 = t.next(c),
        c2 = t.next(c1),
        c3 = t.next(c2),
        v = [c, c1, c2, c3].map((x) => m.C[x]),
        pa = pts.get(t.ce[c])!.slice(),
        pb = pts.get(t.ce[c2])!.slice();
      const fa = dirOf.get(t.ce[c]) === v[0],
        A = fa ? pa : pa.reverse(),
        fb = dirOf.get(t.ce[c2]) === v[3],
        B = fb ? pb : pb.reverse(),
        U = fa ? at : at.map((x) => 1 - x).reverse();
      const row0 = [v[0], ...A, v[1]],
        row1 = [v[3], ...B, v[2]],
        T = [0, ...U, 1],
        ip = (X: Float32Array | null, i: number, j: number, u: number) =>
          X ? [lerp(X[2 * i], X[2 * j], u), lerp(X[2 * i + 1], X[2 * j + 1], u)] : [];
      for (let i = 0; i + 1 < row0.length; i++)
        nw.push(
          b.face(
            [row0[i], row0[i + 1], row1[i + 1], row1[i]],
            m.G[f],
            [...ip(m.uv, c, c1, T[i]), ...ip(m.uv, c, c1, T[i + 1]), ...ip(m.uv, c3, c2, T[i + 1]), ...ip(m.uv, c3, c2, T[i])],
            [...ip(m.st, c, c1, T[i]), ...ip(m.st, c, c1, T[i + 1]), ...ip(m.st, c3, c2, T[i + 1]), ...ip(m.st, c3, c2, T[i])],
          ),
        );
      continue;
    }
    let touch = false;
    for (let c = m.S[f]; c < m.S[f + 1]; c++) if (dirOf.has(t.ce[c])) touch = true;
    if (!touch) {
      b.keep(f);
      continue;
    }
    const L: number[] = [],
      uv: number[] = [],
      stt: number[] = [];
    for (let c = m.S[f]; c < m.S[f + 1]; c++) {
      const v = m.C[c],
        cn = t.next(c);
      L.push(v);
      if (m.uv) uv.push(m.uv[2 * c], m.uv[2 * c + 1]);
      if (m.st) stt.push(m.st[2 * c], m.st[2 * c + 1]);
      const e = t.ce[c];
      if (dirOf.has(e)) {
        const fw = dirOf.get(e) === v,
          p = fw ? pts.get(e)! : pts.get(e)!.slice().reverse(),
          U = fw ? at : at.map((x) => 1 - x).reverse();
        p.forEach((q, i) => {
          L.push(q);
          if (m.uv) uv.push(lerp(m.uv[2 * c], m.uv[2 * cn], U[i]), lerp(m.uv[2 * c + 1], m.uv[2 * cn + 1], U[i]));
          if (m.st) stt.push(lerp(m.st[2 * c], m.st[2 * cn], U[i]), lerp(m.st[2 * c + 1], m.st[2 * cn + 1], U[i]));
        });
      }
    }
    b.face(L, m.G[f], uv, stt);
  }
  return b.build({ cut: nw });
}

/* =============== subdivisão =============== */
/** Catmull-Clark com vincos semiafiados. simple:true só divide, sem alisar. */
/** polígono convexo de muitos lados (tampa, disco) em anéis de quadriláteros até o centro */
function rings(B: Builder, m: Mesh, f: number, edge: number): boolean {
  const s = m.S[f],
    n = m.S[f + 1] - s,
    N = m.faceNormals(),
    nr: V3 = [N[4 * f], N[4 * f + 1], N[4 * f + 2]],
    V = m.face(f),
    P = V.map((v) => m.p(v)),
    w = new Array(n).fill(1 / n),
    c = P.reduce((a, p) => mad(a, p, 1 / n), [0, 0, 0] as V3);
  let R = 0;
  for (let k = 0; k < n; k++) {
    const a = P[k],
      b = P[(k + 1) % n],
      z = P[(k + 2) % n];
    if (dot(cross(sub(b, a), sub(z, b)), nr) < -1e-9 || dot(cross(sub(b, a), sub(c, a)), nr) <= 1e-12) return false;
    R = Math.max(R, dist(a, c));
  }
  const rows = Math.max(1, Math.round(R / edge)),
    mid = B.mix(V, w),
    tex = (A: Float32Array | null) => {
      if (!A) return null;
      const q = [0, 0];
      for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) q[j] += A[2 * (s + k) + j] / n;
      return (k: number, t: number) => [0, 1].map((j) => lerp(A[2 * (s + (k % n)) + j], q[j], t));
    },
    uv = tex(m.uv),
    st = tex(m.st);
  let prev = V;
  for (let r = 1; r <= rows; r++) {
    const t0 = (r - 1) / rows,
      t = r / rows,
      cur = r < rows ? V.map((v) => B.mix([v, mid], [1 - t, t])) : null;
    for (let k = 0; k < n; k++) {
      const q = (k + 1) % n;
      if (cur)
        B.face(
          [prev[k], prev[q], cur[q], cur[k]],
          m.G[f],
          uv && [...uv(k, t0), ...uv(q, t0), ...uv(q, t), ...uv(k, t)],
          st && [...st(k, t0), ...st(q, t0), ...st(q, t), ...st(k, t)],
        );
      else
        B.face(
          [prev[k], prev[q], mid],
          m.G[f],
          uv && [...uv(k, t0), ...uv(q, t0), ...uv(k, 1)],
          st && [...st(k, t0), ...st(q, t0), ...st(k, 1)],
        );
    }
    if (cur) prev = cur;
  }
  return true;
}
/**
 * Deixa a malha com pontos por igual: divide só as arestas mais longas que `edge` (metros), sem mudar a forma.
 * É o preparo para esculpir, deslocar, dobrar ou simular tecido.
 */
export function refine(m: Mesh, o: { edge: number; sel?: FaceSel; limit?: number }): Mesh {
  if (!(o.edge > 0)) throw new Error('refine(): edge é o comprimento desejado das arestas, em metros, maior que zero.');
  const L2 = (o.edge * 1.42) ** 2,
    limit = o.limit ?? 400000;
  let on = o.sel ? new Uint8Array(m.nF) : null;
  if (on) for (const f of m.selFaces(o.sel!)) on[f] = 1;
  for (let pass = 0; pass < 14 && m.nF < limit; pass++) {
    const t = m.topo,
      { P, S, C, nF } = m,
      mark = new Int32Array(t.nE).fill(-1);
    let any = false;
    for (let f = 0; f < nF; f++) {
      if (on && !on[f]) continue;
      for (let c = S[f]; c < S[f + 1]; c++) {
        const e = t.ce[c],
          a = 3 * t.ea[e],
          b = 3 * t.eb[e];
        if (mark[e] === -1 && (P[a] - P[b]) ** 2 + (P[a + 1] - P[b + 1]) ** 2 + (P[a + 2] - P[b + 2]) ** 2 > L2) {
          mark[e] = -2;
          any = true;
        }
      }
    }
    // polígonos de muitos lados viram triângulos antes de dividir
    if (!any) break;
    let big = false;
    for (let f = 0; f < nF && !big; f++)
      if (S[f + 1] - S[f] > 4) for (let c = S[f]; c < S[f + 1]; c++) if (mark[t.ce[c]] === -2) big = true;
    if (big) {
      const { tri, face } = triangulateCorners(m),
        B = new Builder(m),
        was = on,
        w: number[] = [],
        at = (A: Float32Array | null, cs: number[]) => A && cs.flatMap((c) => [A[2 * c], A[2 * c + 1]]);
      for (let f = 0, k = 0; f < nF; f++) {
        const n0 = B.nF;
        if (S[f + 1] - S[f] <= 4) {
          B.keep(f);
          while (face[k] === f) k++;
        } else if (rings(B, m, f, o.edge)) while (face[k] === f) k++;
        else
          for (; face[k] === f; k++) {
            const cs = [tri[3 * k], tri[3 * k + 1], tri[3 * k + 2]];
            B.face(
              cs.map((c) => C[c]),
              m.G[f],
              at(m.uv, cs),
              at(m.st, cs),
            );
          }
        if (was) for (let q = n0; q < B.nF; q++) w.push(was[f]);
      }
      m = B.build({}, false);
      if (was) on = Uint8Array.from(w);
      continue;
    }
    const B = new Builder(m),
      grow: number[] | null = on ? [] : null;
    for (let e = 0; e < t.nE; e++) {
      if (mark[e] !== -2) continue;
      const v = (mark[e] = B.mix([t.ea[e], t.eb[e]], [0.5, 0.5])),
        w = m.crease?.get(ekey(t.ea[e], t.eb[e]));
      if (w) {
        B.crease.delete(ekey(t.ea[e], t.eb[e]));
        B.crease.set(ekey(t.ea[e], v), w);
        B.crease.set(ekey(v, t.eb[e]), w);
      }
    }
    for (let f = 0; f < nF; f++) {
      const s = S[f],
        n = S[f + 1] - s,
        M: number[] = [];
      for (let k = 0; k < n; k++) if (mark[t.ce[s + k]] >= 0) M.push(k);
      const n0 = B.nF;
      if (!M.length) B.keep(f);
      else {
        // pontos do contorno: cantos 0..n-1, meio da aresta k em n+k, centro em 2n
        const V = new Array<number>(2 * n + 1),
          tex = (A: Float32Array | null) => {
            if (!A) return null;
            const r = new Float32Array(4 * n + 2);
            for (let k = 0; k < n; k++)
              for (let j = 0; j < 2; j++) {
                r[2 * k + j] = A[2 * (s + k) + j];
                r[2 * (n + k) + j] = (A[2 * (s + k) + j] + A[2 * (s + ((k + 1) % n)) + j]) / 2;
                r[4 * n + j] += A[2 * (s + k) + j] / n;
              }
            return r;
          },
          uv = tex(m.uv),
          st = tex(m.st),
          pick = (A: Float32Array | null, l: number[]) => A && l.flatMap((i) => [A[2 * i], A[2 * i + 1]]),
          put = (...l: number[]) =>
            B.face(
              l.map((i) => V[i]),
              m.G[f],
              pick(uv, l),
              pick(st, l),
            ),
          // quadrilátero pela diagonal mais curta
          pair = (a: number, b: number, c: number, d: number) => {
            if (dist(B.pos(V[a]), B.pos(V[c])) <= dist(B.pos(V[b]), B.pos(V[d]))) {
              put(a, b, c);
              put(a, c, d);
            } else {
              put(a, b, d);
              put(b, c, d);
            }
          };
        for (let k = 0; k < n; k++) {
          V[k] = C[s + k];
          V[n + k] = mark[t.ce[s + k]];
        }
        const r = (k: number) => (M[0] + k) % n,
          e = (k: number) => n + r(k);
        if (n === 3) {
          if (M.length === 3) {
            put(0, 3, 5);
            put(3, 1, 4);
            put(5, 4, 2);
            put(3, 4, 5);
          } else if (M.length === 1) {
            put(r(0), e(0), r(2));
            put(e(0), r(1), r(2));
          } else {
            // o canto entre as duas arestas marcadas vem primeiro
            const k = (M[0] + 1) % 3 === M[1] ? M[1] : M[0],
              a = (k + 2) % 3;
            put(n + a, k, n + k);
            pair(a, n + a, n + k, (k + 1) % 3);
          }
        } else if (M.length === 4) {
          V[8] = B.mix([V[0], V[1], V[2], V[3]], [0.25, 0.25, 0.25, 0.25]);
          for (let k = 0; k < 4; k++) put(k, 4 + k, 8, 4 + ((k + 3) % 4));
        } else if (M.length === 2 && M[1] - M[0] === 2) {
          put(r(0), e(0), e(2), r(3));
          put(e(0), r(1), r(2), e(2));
        } else if (M.length === 1) {
          put(r(0), e(0), r(3));
          put(e(0), r(1), r(2));
          put(e(0), r(2), r(3));
        } else if (M.length === 2) {
          const k = (M[0] + 1) % 4 === M[1] ? M[0] : M[1],
            q = (i: number) => (k + i) % 4;
          put(4 + q(0), q(1), 4 + q(1));
          put(q(0), 4 + q(0), q(3));
          put(4 + q(0), 4 + q(1), q(3));
          put(4 + q(1), q(2), q(3));
        } else {
          const miss = [0, 1, 2, 3].find((i) => !M.includes(i))!,
            q = (i: number) => (miss + 1 + i) % 4;
          put(q(0), 4 + q(0), 4 + q(2), q(3));
          put(4 + q(0), q(1), 4 + q(1));
          put(4 + q(0), 4 + q(1), 4 + q(2));
          put(4 + q(1), q(2), 4 + q(2));
        }
      }
      if (grow) for (let k = n0; k < B.nF; k++) grow.push(on![f]);
    }
    m = B.build({}, false);
    if (grow) on = Uint8Array.from(grow);
  }
  return m;
}
export function subdivide(m: Mesh, levels = 1, o: { simple?: boolean; sel?: FaceSel } = {}): Mesh {
  for (let l = 0; l < levels; l++) m = cc(m, !!o.simple);
  if (!o.simple && m.smooth < 60) m = m.share({ smooth: 60 });
  return m;
}
function cc(m: Mesh, simple: boolean): Mesh {
  const t = m.topo,
    { P, S, C, nV, nF } = m,
    nE = t.nE,
    V = new Float32Array((nV + nE + nF) * 3),
    eo = nV,
    fo = nV + nE,
    sh = new Float32Array(nE);
  for (let e = 0; e < nE; e++) sh[e] = t.cnt[e] !== 2 ? 1e9 : m.crease ? (m.crease.get(ekey(t.ea[e], t.eb[e])) ?? 0) : 0;
  for (let f = 0; f < nF; f++) {
    let x = 0,
      y = 0,
      z = 0;
    const n = S[f + 1] - S[f];
    for (let c = S[f]; c < S[f + 1]; c++) {
      const v = 3 * C[c];
      x += P[v];
      y += P[v + 1];
      z += P[v + 2];
    }
    const o = 3 * (fo + f);
    V[o] = x / n;
    V[o + 1] = y / n;
    V[o + 2] = z / n;
  }
  for (let e = 0; e < nE; e++) {
    const a = 3 * t.ea[e],
      b = 3 * t.eb[e],
      o = 3 * (eo + e),
      s = simple ? 1 : Math.min(1, sh[e]);
    for (let k = 0; k < 3; k++) {
      const mid = (P[a + k] + P[b + k]) / 2;
      V[o + k] = s >= 1 ? mid : lerp((P[a + k] + P[b + k] + V[3 * (fo + t.f0[e]) + k] + V[3 * (fo + t.f1[e]) + k]) / 4, mid, s);
    }
  }
  if (simple) V.set(P, 0);
  else {
    const nf = new Uint16Array(nV),
      ne = new Uint16Array(nV),
      sc = new Uint16Array(nV),
      F = new Float32Array(nV * 3),
      R = new Float32Array(nV * 3),
      Q = new Float32Array(nV * 3),
      sa = new Float32Array(nV);
    for (let f = 0; f < nF; f++)
      for (let c = S[f]; c < S[f + 1]; c++) {
        const v = C[c];
        nf[v]++;
        for (let k = 0; k < 3; k++) F[3 * v + k] += V[3 * (fo + f) + k];
      }
    for (let e = 0; e < nE; e++)
      for (const [v, w] of [
        [t.ea[e], t.eb[e]],
        [t.eb[e], t.ea[e]],
      ]) {
        ne[v]++;
        for (let k = 0; k < 3; k++) R[3 * v + k] += (P[3 * v + k] + P[3 * w + k]) / 2;
        if (sh[e] > 0) {
          sc[v]++;
          sa[v] += Math.min(1, sh[e]);
          for (let k = 0; k < 3; k++) Q[3 * v + k] += P[3 * w + k];
        }
      }
    for (let v = 0; v < nV; v++) {
      const n = nf[v];
      if (!n) {
        V.set(P.subarray(3 * v, 3 * v + 3), 3 * v);
        continue;
      }
      const c = sc[v],
        s = c ? sa[v] / c : 0;
      for (let k = 0; k < 3; k++) {
        const p = P[3 * v + k];
        let sm = p;
        if (n >= 3 && ne[v] === n) sm = (F[3 * v + k] / n + (2 * R[3 * v + k]) / ne[v] + (n - 3) * p) / n;
        else if (n === 2 && ne[v] === 2) sm = (F[3 * v + k] / 2 + R[3 * v + k] / 2 + 0) / 2;
        V[3 * v + k] = c < 2 ? sm : lerp(sm, c === 2 ? (6 * p + Q[3 * v + k]) / 8 : p, Math.min(1, s));
      }
    }
  }
  const nQ = C.length,
    C2 = new Uint32Array(nQ * 4),
    S2 = new Uint32Array(nQ + 1),
    G = new Uint16Array(nQ),
    uv = m.uv && new Float32Array(nQ * 8),
    st = m.st && new Float32Array(nQ * 8);
  let q = 0;
  for (let f = 0; f < nF; f++)
    for (let c = S[f], s = S[f], e = S[f + 1]; c < e; c++, q++) {
      const pc = c > s ? c - 1 : e - 1,
        nc = c + 1 < e ? c + 1 : s,
        o = 4 * q;
      C2[o] = C[c];
      C2[o + 1] = eo + t.ce[c];
      C2[o + 2] = fo + f;
      C2[o + 3] = eo + t.ce[pc];
      S2[q + 1] = o + 4;
      G[q] = m.G[f];
      for (const [A, B] of [
        [m.uv, uv],
        [m.st, st],
      ] as [Float32Array | null, Float32Array | null][])
        if (A && B)
          for (let k = 0; k < 2; k++) {
            let av = 0;
            for (let i = s; i < e; i++) av += A[2 * i + k];
            av /= e - s;
            B[2 * o + k] = A[2 * c + k];
            B[2 * o + 2 + k] = (A[2 * c + k] + A[2 * nc + k]) / 2;
            B[2 * o + 4 + k] = av;
            B[2 * o + 6 + k] = (A[2 * c + k] + A[2 * pc + k]) / 2;
          }
    }
  const r = new Mesh(V, S2, C2, G);
  r.groups = m.groups;
  r.uv = uv;
  r.st = st;
  r.smooth = m.smooth;
  for (const k in m.attrs) {
    const { size, data } = m.attrs[k],
      d = new Float32Array((nV + nE + nF) * size);
    d.set(data);
    for (let e = 0; e < nE; e++)
      for (let j = 0; j < size; j++) d[(eo + e) * size + j] = (data[t.ea[e] * size + j] + data[t.eb[e] * size + j]) / 2;
    for (let f = 0; f < nF; f++)
      for (let j = 0; j < size; j++) {
        let s = 0;
        for (let c = S[f]; c < S[f + 1]; c++) s += data[C[c] * size + j];
        d[(fo + f) * size + j] = s / (S[f + 1] - S[f]);
      }
    r.attrs[k] = { size, data: d };
  }
  if (m.crease) {
    const cr = new Map<number, number>();
    for (let e = 0; e < nE; e++) {
      const s = m.crease.get(ekey(t.ea[e], t.eb[e]));
      if (s && s > 1) {
        cr.set(ekey(t.ea[e], eo + e), s >= 100 ? s : s - 1);
        cr.set(ekey(t.eb[e], eo + e), s >= 100 ? s : s - 1);
      }
    }
    r.crease = cr.size ? cr : null;
  }
  return r;
}
/** Marca vincos para a subdivisão: 0 macio, 1-3 semiafiado, 100 sempre vivo. */
export function crease(m: Mesh, sel: EdgeSel, value = 100): Mesh {
  const cr = new Map(m.crease ?? []),
    t = m.topo;
  for (const e of m.selEdges(sel)) value > 0 ? cr.set(ekey(t.ea[e], t.eb[e]), value) : cr.delete(ekey(t.ea[e], t.eb[e]));
  return m.share({ crease: cr.size ? cr : null, last: m.last });
}

/* =============== repetição e espelho =============== */
const AX = { x: 0, y: 1, z: 2 } as const;
/** Espelha e solda no plano. Vértices do lado negativo são descartados se clip (padrão). side:-1 conserva o lado negativo; keep:false devolve só a cópia refletida, inteira. */
export function mirror(
  m: Mesh,
  axis: 'x' | 'y' | 'z' = 'x',
  o: { at?: number; weld?: number; clip?: boolean; side?: 1 | -1; keep?: 'both' | 'copy' | false } = {},
): Mesh {
  const k = AX[axis],
    at = o.at ?? 0,
    copy = o.keep === 'copy' || o.keep === false,
    nrm: V3 = [0, 0, 0];
  nrm[k] = o.side ?? 1;
  let h = m;
  if (!copy && o.clip !== false) {
    const b = m.bounds();
    if (o.side === -1 ? b.max[k] > at + 1e-6 : b.min[k] < at - 1e-6)
      h = cut(m, { normal: nrm, offset: at * nrm[k], keep: 'above', cap: false });
  }
  const s: V3 = [1, 1, 1];
  s[k] = -1;
  const T: V3 = [0, 0, 0];
  T[k] = 2 * at;
  const c = h.transform(mmul(translation(T), scaling(s)));
  if (copy) return c;
  const w = o.weld ?? Math.max(1e-5, len(h.bounds().size) * 1e-5);
  const j = join([h, c]),
    map = new Int32Array(j.nV);
  for (let i = 0; i < map.length; i++) map[i] = i;
  for (let i = 0; i < h.nV; i++)
    if (Math.abs(h.P[3 * i + k] - at) < w) {
      map[i + h.nV] = i;
    }
  const r = remapVerts(j, map);
  for (let i = 0; i < r.nV; i++) if (Math.abs(r.P[3 * i + k] - at) < w) r.P[3 * i + k] = at;
  r.smooth = m.smooth;
  return r;
}
export function array(m: Mesh, n: number, step: V3, o: { fn?: (m: Mesh, i: number) => Mesh } = {}): Mesh {
  return join(
    Array.from({ length: n }, (_, i) => {
      const c = m.transform(translation(mul(step, i)));
      return o.fn ? o.fn(c, i) : c;
    }),
  );
}
export function radial(
  m: Mesh,
  n: number,
  o: { axis?: 'x' | 'y' | 'z'; center?: V3; angle?: number; fn?: (m: Mesh, i: number) => Mesh } = {},
): Mesh {
  const ax: V3 = o.axis === 'x' ? [1, 0, 0] : o.axis === 'z' ? [0, 0, 1] : [0, 1, 0],
    c = o.center ?? [0, 0, 0],
    full = o.angle === undefined || Math.abs(o.angle) >= 359.99,
    tot = (o.angle ?? 360) * DEG;
  return join(
    Array.from({ length: n }, (_, i) => {
      const a = (i / (full ? n : Math.max(1, n - 1))) * tot,
        q = o.fn ? o.fn(m, i) : m;
      return q.transform(mmul(translation(c), mmul(rotationAxis(ax, a), translation(mul(c, -1)))));
    }),
  );
}
/** Dá espessura a uma superfície aberta. offset: -1 para dentro, 0 centrado, 1 para fora. */
export function solidify(
  m: Mesh,
  t = 0.02,
  o: { offset?: number; thickness?: (v: { x: number; y: number; z: number; i: number }) => number; rim?: boolean; group?: string } = {},
): Mesh {
  const N = regionNormals(m, m.selFaces(null)),
    of = o.offset ?? -1,
    b = new Builder(m),
    inn = new Int32Array(m.nV).fill(-1),
    out = new Int32Array(m.nV);
  const nV = m.nV;
  for (let v = 0; v < nV; v++) {
    const n = N.get(v) ?? [0, 0, 0],
      p = m.p(v),
      k = t * (o.thickness ? o.thickness({ x: p[0], y: p[1], z: p[2], i: v }) : 1);
    out[v] = b.copy(v, mad(p, n, (k * (of + 1)) / 2));
    inn[v] = b.copy(v, mad(p, n, (k * (of - 1)) / 2));
  }
  const g = o.group !== undefined ? b.gid(o.group) : -1,
    tp = m.topo;
  for (let f = 0; f < m.nF; f++) b.keep(f, (v) => out[v]);
  const ins: number[] = [],
    rim: number[] = [];
  for (let f = 0; f < m.nF; f++) {
    const L = m.face(f).reverse(),
      rv = (A: Float32Array | null) => {
        if (!A) return null;
        const q: number[] = [];
        for (let c = m.S[f + 1] - 1; c >= m.S[f]; c--) q.push(A[2 * c], A[2 * c + 1]);
        return q;
      };
    ins.push(
      b.face(
        L.map((v) => inn[v]),
        g >= 0 ? g : m.G[f],
        rv(m.uv),
        rv(m.st),
      ),
    );
  }
  if (o.rim !== false)
    for (let c = 0; c < m.C.length; c++)
      if (tp.cnt[tp.ce[c]] === 1) {
        const v = m.C[c],
          w = m.C[tp.next(c)];
        rim.push(
          b.face(
            [v, w]
              .reverse()
              .map((x) => out[x])
              .concat([inn[v], inn[w]]),
            m.G[tp.cf[c]],
          ),
        );
      }
  return b.build({ inner: ins, rim });
}

/**
 * Prolonga as bordas abertas em fileiras de quads (barra, gola, cano, aba).
 * `to(v, t)` recebe o ponto da borda e t de 0 a 1 e devolve a posição da fileira.
 */
export function extend(
  m: Mesh,
  o: {
    to: (v: Vtx, t: number) => V3;
    steps?: number;
    /** só as bordas cujos pontos passam no teste */ edge?: VertSel;
    /** atributos novos nas fileiras: (v, t) => ({ ry: … }) */ attrs?: (v: Vtx, t: number) => Record<string, number>;
    group?: string;
  },
): Mesh {
  const N = m.vertNormals(),
    t = m.topo,
    n = Math.max(1, Math.round(o.steps ?? 1)),
    ok = o.edge ? new Set(m.selVerts(o.edge)) : null,
    b = new Builder(m),
    rows = new Map<number, number[]>(),
    nw: number[] = [];
  for (let f = 0; f < m.nF; f++) b.keep(f);
  const row = (v: number): number[] => {
    let r = rows.get(v);
    if (r) return r;
    r = [v];
    const x = new Vtx(m, v, m.P, N);
    for (let i = 1; i <= n; i++) {
      const id = b.copy(v, o.to(x, i / n));
      if (o.attrs) {
        const a = o.attrs(x, i / n);
        for (const k in a) if (b.at[k]) b.at[k].d.a[id * b.at[k].size] = a[k];
      }
      r.push(id);
    }
    rows.set(v, r);
    return r;
  };
  const g = o.group !== undefined ? b.gid(o.group) : -1;
  for (let c = 0; c < m.C.length; c++) {
    if (t.cnt[t.ce[c]] !== 1) continue;
    const v = m.C[c],
      w = m.C[t.next(c)];
    if (ok && !(ok.has(v) && ok.has(w))) continue;
    const A = row(v),
      B = row(w);
    for (let i = 0; i < n; i++) nw.push(b.face([B[i], A[i], A[i + 1], B[i + 1]], g >= 0 ? g : m.G[t.cf[c]]));
  }
  return b.build({ new: nw });
}

/* =============== deformação =============== */
/** Aplica fn a cada vértice: recebe {x,y,z,nx,ny,nz,i} e devolve [x,y,z]. */
export function warp(m: Mesh, fn: (v: Vtx) => V3, sel?: VertSel): Mesh {
  const N = m.vertNormals(),
    P = m.P.slice(),
    Q = m.P,
    L = sel ? m.selVerts(sel) : null,
    n = L ? L.length : m.nV;
  for (let k = 0; k < n; k++) {
    const i = L ? L[k] : k,
      r = fn(new Vtx(m, i, Q, N));
    P[3 * i] = r[0];
    P[3 * i + 1] = r[1];
    P[3 * i + 2] = r[2];
  }
  return m.share({ P, last: m.last });
}
/** Desloca pela normal: número ou função(v) => metros. */
export function displace(m: Mesh, d: number | ((v: Vtx) => number), sel?: VertSel): Mesh {
  return warp(
    m,
    (v) => {
      const k = typeof d === 'number' ? d : d(v);
      return [v.x + v.nx * k, v.y + v.ny * k, v.z + v.nz * k];
    },
    sel,
  );
}
/** Suaviza sem encolher (Taubin). keepBoundary segura bordas abertas. */
export function smoothVerts(
  m: Mesh,
  iterations = 5,
  o: { strength?: number; sel?: VertSel; shrink?: boolean; keepBoundary?: boolean } = {},
): Mesh {
  const t = m.topo,
    n = m.nV,
    w = o.sel ? new Uint8Array(n) : null,
    l = o.strength ?? 0.5,
    mu = o.shrink ? 0 : (-l / (1 - 0.1 * l)) * 1.0,
    cnt = new Uint16Array(n),
    bd = new Uint8Array(n);
  if (w) for (const v of m.selVerts(o.sel)) w[v] = 1;
  for (let e = 0; e < t.nE; e++) {
    cnt[t.ea[e]]++;
    cnt[t.eb[e]]++;
    if (t.cnt[e] === 1) bd[t.ea[e]] = bd[t.eb[e]] = 1;
  }
  let P = m.P.slice();
  const D = new Float32Array(n * 3),
    pass = (k: number) => {
      D.fill(0);
      for (let e = 0; e < t.nE; e++) {
        const a = 3 * t.ea[e],
          b = 3 * t.eb[e];
        for (let j = 0; j < 3; j++) {
          D[a + j] += P[b + j];
          D[b + j] += P[a + j];
        }
      }
      for (let i = 0; i < n; i++) {
        if ((w && !w[i]) || !cnt[i] || (bd[i] && o.keepBoundary !== false)) continue;
        for (let j = 0; j < 3; j++) P[3 * i + j] += (D[3 * i + j] / cnt[i] - P[3 * i + j]) * k;
      }
    };
  for (let i = 0; i < iterations; i++) {
    pass(l);
    if (mu) pass(mu);
  }
  return m.share({ P, last: m.last });
}
export type Falloff = 'smooth' | 'linear' | 'sphere' | 'sharp' | 'constant';
export const falloff = (t: number, k: Falloff = 'smooth') => {
  t = clamp(t);
  return k === 'linear'
    ? 1 - t
    : k === 'sphere'
      ? Math.sqrt(1 - t * t)
      : k === 'sharp'
        ? (1 - t) ** 2
        : k === 'constant'
          ? 1
          : (1 - t * t) ** 2;
};
/** Puxa/gira/escala a vizinhança de um ponto com queda suave (edição proporcional). */
export function soft(
  m: Mesh,
  o: {
    at: V3;
    radius: number;
    move?: V3;
    scale?: number | V3;
    rotate?: number;
    axis?: V3;
    inflate?: number;
    falloff?: Falloff;
    mirror?: 'x' | 'z';
    sel?: VertSel;
  },
): Mesh {
  const one = (q: Mesh, at: V3, mv: V3 | undefined, ax: V3 | undefined, sg: number) =>
    warp(
      q,
      (v) => {
        const p: V3 = [v.x, v.y, v.z],
          d = dist(p, at);
        if (d >= o.radius) return p;
        const w = falloff(d / o.radius, o.falloff);
        let r = p;
        if (o.scale !== undefined) {
          const s = typeof o.scale === 'number' ? ([o.scale, o.scale, o.scale] as V3) : o.scale;
          r = [0, 1, 2].map((k) => at[k] + (r[k] - at[k]) * lerp(1, s[k], w)) as V3;
        }
        if (o.rotate) r = add(at, rotateAround(sub(r, at), ax ?? [0, 1, 0], o.rotate * DEG * w * sg));
        if (o.inflate) r = mad(r, [v.nx, v.ny, v.nz], o.inflate * w);
        if (mv) r = mad(r, mv, w);
        return r;
      },
      o.sel,
    );
  let r = one(m, o.at, o.move, o.axis, 1);
  if (o.mirror) {
    const k = AX[o.mirror],
      f = (a?: V3) => {
        if (!a) return a;
        const b = a.slice() as V3;
        b[k] = -b[k];
        return b;
      };
    r = one(r, f(o.at)!, f(o.move), f(o.axis), -1);
  }
  return r;
}
/** Dobra em torno de um eixo: o objeto ao longo de `along` curva `angle` graus no plano com `toward`. */
export function bend(
  m: Mesh,
  angle: number,
  o: { along?: 'x' | 'y' | 'z'; toward?: 'x' | 'y' | 'z'; from?: number; to?: number } = {},
): Mesh {
  const a = AX[o.along ?? 'y'],
    t = AX[o.toward ?? (o.along === 'x' ? 'y' : 'x')],
    b = m.bounds(),
    s0 = o.from ?? b.min[a],
    s1 = o.to ?? b.max[a],
    L = s1 - s0 || 1,
    th = angle * DEG;
  if (Math.abs(th) < 1e-6) return m;
  const R = L / th;
  return warp(m, (v) => {
    const p: V3 = [v.x, v.y, v.z],
      s = clamp(p[a], s0, s1),
      u = (s - s0) / R,
      ex = p[a] - s,
      r = R - p[t];
    const q = p.slice() as V3;
    q[a] = s0 + Math.sin(u) * r + Math.cos(u) * ex;
    q[t] = R - Math.cos(u) * r + Math.sin(u) * ex;
    return q;
  });
}
export function twist(m: Mesh, angle: number, o: { axis?: 'x' | 'y' | 'z'; from?: number; to?: number; center?: V3 } = {}): Mesh {
  const a = AX[o.axis ?? 'y'],
    ax: V3 = [0, 0, 0];
  ax[a] = 1;
  const b = m.bounds(),
    s0 = o.from ?? b.min[a],
    s1 = o.to ?? b.max[a],
    c = o.center ?? ([0, 0, 0] as V3);
  return warp(m, (v) => {
    const p: V3 = [v.x, v.y, v.z];
    return add(c, rotateAround(sub(p, c), ax, clamp((p[a] - s0) / (s1 - s0 || 1)) * angle * DEG));
  });
}
/** Afina/engorda ao longo de um eixo: fn(t 0..1) => escala (número ou [a,b]). */
export function taper(
  m: Mesh,
  fn: number | ((t: number) => number | [number, number]),
  o: { axis?: 'x' | 'y' | 'z'; center?: V3 } = {},
): Mesh {
  const a = AX[o.axis ?? 'y'],
    [i, j] = [0, 1, 2].filter((k) => k !== a),
    b = m.bounds(),
    c = o.center ?? ([0, 0, 0] as V3);
  return warp(m, (v) => {
    const p: V3 = [v.x, v.y, v.z],
      t = clamp((p[a] - b.min[a]) / (b.size[a] || 1)),
      r = typeof fn === 'number' ? lerp(1, fn, t) : fn(t),
      s = typeof r === 'number' ? [r, r] : r;
    p[i] = c[i] + (p[i] - c[i]) * s[0];
    p[j] = c[j] + (p[j] - c[j]) * s[1];
    return p;
  });
}
/** Gaiola de deformação (FFD): offsets[i][j][k] move o ponto de controle; interpolação suave. */
export function lattice(m: Mesh, dims: [number, number, number], fn: (u: number, v: number, w: number, p: V3) => V3): Mesh {
  const b = m.bounds(),
    [A, B, C] = dims.map((d) => Math.max(2, d)),
    cp: V3[][][] = [];
  for (let i = 0; i < A; i++) {
    cp.push([]);
    for (let j = 0; j < B; j++) {
      cp[i].push([]);
      for (let k = 0; k < C; k++) {
        const u = i / (A - 1),
          v = j / (B - 1),
          w = k / (C - 1),
          p: V3 = [b.min[0] + b.size[0] * u, b.min[1] + b.size[1] * v, b.min[2] + b.size[2] * w];
        cp[i][j].push(sub(fn(u, v, w, p), p));
      }
    }
  }
  const wt = (t: number, n: number) => {
    const x = clamp(t) * (n - 1),
      i = Math.min(n - 2, Math.floor(x)),
      f = x - i,
      s = f * f * (3 - 2 * f);
    return [i, n > 2 ? s : f] as const;
  };
  return warp(m, (q) => {
    const [i, a] = wt((q.x - b.min[0]) / (b.size[0] || 1), A),
      [j, c] = wt((q.y - b.min[1]) / (b.size[1] || 1), B),
      [k, d] = wt((q.z - b.min[2]) / (b.size[2] || 1), C);
    let r: V3 = [q.x, q.y, q.z];
    for (let e = 0; e < 8; e++) {
      const x = e & 1,
        y = (e >> 1) & 1,
        z = e >> 2,
        w = (x ? a : 1 - a) * (y ? c : 1 - c) * (z ? d : 1 - d);
      r = mad(r, cp[i + x][j + y][k + z], w);
    }
    return r;
  });
}
/** Aproxima de uma esfera (t 0..1). */
export function spherify(m: Mesh, t = 1, o: { radius?: number; center?: V3 } = {}): Mesh {
  const b = m.bounds(),
    c = o.center ?? b.center;
  let r = o.radius ?? 0;
  if (!r) {
    for (let i = 0; i < m.nV; i++) r += dist(m.p(i), c);
    r /= m.nV || 1;
  }
  return warp(m, (v) => {
    const p: V3 = [v.x, v.y, v.z];
    return mix(p, add(c, mul(norm(sub(p, c)), r)), t);
  });
}

/* =============== limpeza =============== */
/** Une triângulos vizinhos em quads quando ficam planos e bem formados. */
export function trisToQuads(m: Mesh, maxAngle = 25): Mesh {
  const t = m.topo,
    N = m.faceNormals(),
    cos = Math.cos(maxAngle * DEG),
    cand: [number, number][] = [],
    tri = (f: number) => m.S[f + 1] - m.S[f] === 3;
  const opp = (f: number, e: number) => {
    for (let c = m.S[f]; c < m.S[f + 1]; c++) if (t.ce[c] !== e && m.C[c] !== t.ea[e] && m.C[c] !== t.eb[e]) return m.C[c];
    return -1;
  };
  for (let e = 0; e < t.nE; e++) {
    const a = t.f0[e],
      b = t.f1[e];
    if (t.cnt[e] !== 2 || !tri(a) || !tri(b) || m.G[a] !== m.G[b] || m.crease?.get(ekey(t.ea[e], t.eb[e]))) continue;
    const d = N[4 * a] * N[4 * b] + N[4 * a + 1] * N[4 * b + 1] + N[4 * a + 2] * N[4 * b + 2];
    if (d < cos) continue;
    const q = [t.ea[e], opp(a, e), t.eb[e], opp(b, e)].map((v) => m.p(v));
    let bad = 0;
    for (let i = 0; i < 4; i++) {
      const u = norm(sub(q[(i + 3) % 4], q[i])),
        v = norm(sub(q[(i + 1) % 4], q[i]));
      bad = Math.max(bad, Math.abs(dot(u, v)));
    }
    if (bad < 0.85) cand.push([bad + (1 - d) * 2, e]);
  }
  cand.sort((a, b) => a[0] - b[0]);
  const mate = new Int32Array(m.nF).fill(-1),
    via = new Int32Array(m.nF).fill(-1);
  for (const [, e] of cand) {
    const a = t.f0[e],
      b = t.f1[e];
    if (mate[a] < 0 && mate[b] < 0) {
      mate[a] = b;
      mate[b] = a;
      via[a] = via[b] = e;
    }
  }
  const b = new Builder(m);
  for (let f = 0; f < m.nF; f++) {
    if (mate[f] < 0) {
      b.keep(f);
      continue;
    }
    if (mate[f] < f) continue;
    const g = mate[f],
      e = via[f];
    let c = m.S[f];
    while (t.ce[c] !== e) c++;
    let k = m.S[g];
    while (t.ce[k] !== e) k++;
    const cs = [t.next(c), t.next(t.next(c)), t.next(k), t.next(t.next(k))];
    const pr = (A: Float32Array | null) => (A ? cs.flatMap((x) => [A[2 * x], A[2 * x + 1]]) : null);
    b.face(
      cs.map((x) => m.C[x]),
      m.G[f],
      pr(m.uv),
      pr(m.st),
    );
  }
  return b.build();
}
/** Dissolve faces coplanares do mesmo grupo em n-gons limpos (depois de booleanas). */
export function dissolve(m: Mesh, maxAngle = 0.6): Mesh {
  const t = m.topo,
    N = m.faceNormals(),
    cos = Math.cos(maxAngle * DEG),
    p = new Int32Array(m.nF);
  for (let i = 0; i < p.length; i++) p[i] = i;
  const find = (x: number) => {
    while (p[x] !== x) {
      p[x] = p[p[x]];
      x = p[x];
    }
    return x;
  };
  const area = (f: number) => N[4 * f + 3];
  // ordena por área para que a normal da região venha da maior face
  const same = (a: number, b: number) =>
    m.G[a] === m.G[b] && N[4 * a] * N[4 * b] + N[4 * a + 1] * N[4 * b + 1] + N[4 * a + 2] * N[4 * b + 2] > cos;
  for (let e = 0; e < t.nE; e++)
    if (t.cnt[e] === 2 && !m.crease?.get(ekey(t.ea[e], t.eb[e]))) {
      let a = find(t.f0[e]),
        b = find(t.f1[e]);
      if (a !== b && (same(a, b) || area(t.f0[e]) < 1e-14 || area(t.f1[e]) < 1e-14)) {
        if (area(a) < area(b)) {
          const q = a;
          a = b;
          b = q;
        }
        p[b] = a;
      }
    }
  const R = new Map<number, number[]>();
  for (let f = 0; f < m.nF; f++) {
    const r = find(f),
      l = R.get(r);
    if (l) l.push(f);
    else R.set(r, [f]);
  }
  const b = new Builder(m),
    val = new Uint8Array(m.nV),
    loops: { g: number; L: number[][]; f: number[]; cs: number[][] }[] = [];
  for (const F of R.values()) {
    const g = m.G[F[0]];
    if (F.length === 1) {
      const cs = Array.from({ length: m.S[F[0] + 1] - m.S[F[0]] }, (_, i) => m.S[F[0]] + i);
      loops.push({ g, L: [m.face(F[0])], f: F, cs: [cs] });
      continue;
    }
    const inR = new Set(F),
      nx = new Map<number, number>();
    let simple = true;
    for (const f of F)
      for (let c = m.S[f]; c < m.S[f + 1]; c++) {
        const e = t.ce[c],
          o = t.f0[e] === f ? t.f1[e] : t.f0[e];
        if (t.cnt[e] === 2 && inR.has(o)) continue;
        const v = m.C[c];
        if (nx.has(v)) simple = false;
        nx.set(v, c);
      }
    const L: number[][] = [],
      CS: number[][] = [];
    if (simple) {
      const seen = new Set<number>();
      for (const [s] of nx) {
        if (seen.has(s)) continue;
        const l: number[] = [],
          cs: number[] = [];
        let v = s;
        while (!seen.has(v) && nx.has(v)) {
          seen.add(v);
          l.push(v);
          const c = nx.get(v)!;
          cs.push(c);
          v = m.C[t.next(c)];
        }
        L.push(l);
        CS.push(cs);
      }
    }
    loops.push({ g, L, f: F, cs: CS });
  }
  // vértices de regiões não simples ficam travados: removê-los só de um lado abriria a malha
  for (const r of loops)
    for (const l of r.L.length === 1 ? r.L : r.f.map((f) => m.face(f)))
      for (const v of l) {
        if (r.L.length !== 1) val[v] = 9;
        else if (val[v] < 9) val[v]++;
      }
  // a decisão de remover um vértice colinear é global, para as duas faces concordarem
  const rm = new Uint8Array(m.nV);
  for (const r of loops) {
    if (r.L.length !== 1) continue;
    const l = r.L[0],
      n = l.length;
    for (let i = 0; i < n; i++) {
      const v = l[i];
      if (val[v] > 2 || rm[v] === 2) continue;
      const a = norm(sub(m.p(v), m.p(l[(i + n - 1) % n]))),
        c = norm(sub(m.p(l[(i + 1) % n]), m.p(v)));
      rm[v] = dot(a, c) > 0.99999 ? 1 : 2;
    }
  }
  for (let again = true; again;) {
    again = false;
    for (const r of loops) {
      if (r.L.length !== 1) continue;
      let k = 0;
      for (const v of r.L[0]) if (rm[v] !== 1) k++;
      if (k < 3)
        for (const v of r.L[0])
          if (rm[v] === 1) {
            rm[v] = 2;
            again = true;
          }
    }
  }
  for (const r of loops) {
    if (r.L.length !== 1) {
      for (const f of r.f) b.keep(f);
      continue;
    }
    const l = r.L[0],
      cs = r.cs[0],
      k: number[] = [];
    for (let i = 0; i < l.length; i++) if (rm[l[i]] !== 1) k.push(i);
    if (k.length < 3) {
      for (const f of r.f) b.keep(f);
      continue;
    }
    const pr = (A: Float32Array | null) => (A ? k.flatMap((i) => [A[2 * cs[i]], A[2 * cs[i] + 1]]) : null);
    b.face(
      k.map((i) => l[i]),
      r.g,
      pr(m.uv),
      pr(m.st),
    );
  }
  const out = b.build();
  if (t.closed && !out.topo.closed) return maxAngle > 0.02 ? dissolve(m, 0.01) : m;
  return out;
}
/** Deixa todas as normais coerentes e para fora. */
export function fixNormals(m: Mesh): Mesh {
  const t = m.topo,
    flip = new Uint8Array(m.nF),
    seen = new Uint8Array(m.nF),
    hasDir = (f: number, e: number) => {
      for (let c = m.S[f]; c < m.S[f + 1]; c++) if (t.ce[c] === e) return m.C[c] === t.ea[e];
      return false;
    };
  for (let s = 0; s < m.nF; s++) {
    if (seen[s]) continue;
    const Q = [s],
      comp: number[] = [];
    seen[s] = 1;
    while (Q.length) {
      const f = Q.pop()!;
      comp.push(f);
      for (let c = m.S[f]; c < m.S[f + 1]; c++) {
        const e = t.ce[c];
        if (t.cnt[e] !== 2) continue;
        const o = t.f0[e] === f ? t.f1[e] : t.f0[e];
        if (seen[o]) continue;
        seen[o] = 1;
        flip[o] = hasDir(f, e) === hasDir(o, e) ? 1 - flip[f] : flip[f];
        Q.push(o);
      }
    }
    const c = mul(
        comp.reduce((a, f) => add(a, m.faceCenter(f)), [0, 0, 0] as V3),
        1 / comp.length,
      ),
      N = m.faceNormals();
    let v = 0;
    for (const f of comp) v += dot(sub(m.faceCenter(f), c), [N[4 * f], N[4 * f + 1], N[4 * f + 2]]) * N[4 * f + 3] * (flip[f] ? -1 : 1);
    if (v < 0) for (const f of comp) flip[f] = 1 - flip[f];
  }
  const L: number[] = [];
  for (let f = 0; f < m.nF; f++) if (flip[f]) L.push(f);
  return L.length ? flipFaces(m, L) : m;
}
/** Remove pedaços soltos pequenos (fração da maior área). */
export function dropSmall(m: Mesh, frac = 0.01): Mesh {
  const { label, count } = components(m),
    N = m.faceNormals(),
    A = new Float64Array(count);
  for (let f = 0; f < m.nF; f++) A[label[f]] += N[4 * f + 3];
  const mx = Math.max(...A),
    k: number[] = [];
  for (let f = 0; f < m.nF; f++) if (A[label[f]] >= mx * frac) k.push(f);
  return k.length === m.nF ? m : pickFaces(m, k);
}
/** Vira arame: cada aresta vira um tubo quadrado. */
export function wireframe(m: Mesh, t = 0.01, o: { offset?: number } = {}): Mesh {
  // cada face vira uma moldura; a espessura liga por dentro
  const ins = inset(m, null, t, { individual: true }),
    F = ins.last.inner,
    fr = deleteFaces(ins, F);
  return solidify(fr, t, { offset: o.offset ?? 0 });
}
export { compact, weld, Topo };
