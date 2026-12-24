/** Colisão para motores de jogo: caixas e cascos convexos que acompanham a forma. */
import { mf } from '../kernel/wasm.ts';

export interface Hull {
  position: Float32Array;
  index: Uint32Array;
  /** quem se mexe com ele */ bone: number;
}
export type HullMode = 'caixa' | 'convexa' | 'partes';
export interface HullIn {
  position: Float32Array;
  index: Uint32Array;
  /** peça de cada triângulo */ tag: ArrayLike<number>;
  /** osso de cada triângulo (0 = parado) */ bone?: ArrayLike<number>;
}
export interface HullOpts {
  /** quantos cascos no máximo */ max?: number;
  /** vértices por casco */ verts?: number;
  /** sobra de volume aceita, em fração do volume total */ tol?: number;
}
type P3 = [number, number, number];
interface Node {
  /** pedaços de triângulo, já recortados: x,y,z por ponto */ polys: Float64Array[];
  pts: Float64Array;
  vol: number;
  solid: number;
  lo: P3;
  hi: P3;
  bone: number;
  grid: Grid | null;
  done: boolean;
}
interface Grid {
  o: P3;
  h: number;
  n: P3;
  /** 1 = maciço, 0.5 = casca */ v: Float32Array;
}

/** volume do casco de uma nuvem de pontos */
function hullOf(p: ArrayLike<number>): any {
  const L: P3[] = [];
  for (let i = 0; i < p.length; i += 3) L.push([p[i], p[i + 1], p[i + 2]]);
  return (mf().Manifold as any).hull(L);
}
/** só os pontos que podem estar no casco: extremos em muitas direções */
const DIRS: P3[] = [];
for (let i = 0; i < 160; i++) {
  const y = 1 - (2 * (i + 0.5)) / 160,
    r = Math.sqrt(1 - y * y),
    a = i * 2.399963;
  DIRS.push([r * Math.cos(a), y, r * Math.sin(a)]);
}
for (const s of [-1, 1]) for (let k = 0; k < 3; k++) DIRS.push([k === 0 ? s : 0, k === 1 ? s : 0, k === 2 ? s : 0]);
function extremes(p: Float64Array): Float64Array {
  const n = p.length / 3;
  if (n <= 200) return p;
  const pick = new Set<number>();
  for (const d of DIRS) {
    let b = -1,
      v = -Infinity;
    for (let i = 0; i < p.length; i += 3) {
      const q = p[i] * d[0] + p[i + 1] * d[1] + p[i + 2] * d[2];
      if (q > v) {
        v = q;
        b = i;
      }
    }
    pick.add(b);
  }
  const o = new Float64Array(pick.size * 3);
  let j = 0;
  for (const i of pick) {
    o[j++] = p[i];
    o[j++] = p[i + 1];
    o[j++] = p[i + 2];
  }
  return o;
}
const volume = (p: Float64Array): number => {
  if (p.length < 12) return 0;
  const h = hullOf(p),
    v = h.volume();
  h.delete();
  return Math.max(0, v);
};
function build(polys: Float64Array[], bone: number, grid: Grid | null, eps: number): Node {
  let n = 0;
  for (const q of polys) n += q.length;
  const all = new Float64Array(n),
    lo: P3 = [Infinity, Infinity, Infinity],
    hi: P3 = [-Infinity, -Infinity, -Infinity];
  let j = 0;
  for (const q of polys) {
    all.set(q, j);
    j += q.length;
  }
  for (let i = 0; i < n; i++) {
    const k = i % 3;
    if (all[i] < lo[k]) lo[k] = all[i];
    if (all[i] > hi[k]) hi[k] = all[i];
  }
  // peças planas ganham uma espessura mínima para terem volume
  let pts = extremes(all);
  const thin = [0, 1, 2].filter((k) => hi[k] - lo[k] < eps);
  if (thin.length && n) {
    const q = new Float64Array(pts.length * 2);
    q.set(pts);
    q.set(pts, pts.length);
    for (let i = 0; i < pts.length; i++) if (thin.includes(i % 3)) q[pts.length + i] -= eps;
    pts = q;
  }
  const N: Node = { polys, pts, vol: volume(pts), solid: 0, lo, hi, bone, grid, done: false };
  N.solid = grid ? Math.min(N.vol, fill(grid, lo, hi)) : N.vol;
  return N;
}
function fill(g: Grid, lo: P3, hi: P3): number {
  let s = 0;
  const a = [0, 1, 2].map((k) => Math.max(0, Math.floor((lo[k] - g.o[k]) / g.h + 0.5))),
    b = [0, 1, 2].map((k) => Math.min(g.n[k] - 1, Math.ceil((hi[k] - g.o[k]) / g.h - 0.5)));
  for (let z = a[2]; z <= b[2]; z++)
    for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) s += g.v[x + g.n[0] * (y + g.n[1] * z)];
  return s * g.h ** 3;
}
/** grade cheia da peça: a casca vale meio, o que o lado de fora não alcança vale inteiro */
function voxels(polys: Float64Array[], lo: P3, hi: P3, res: number): Grid {
  const big = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) || 1e-6,
    h = big / res,
    o: P3 = [lo[0] - 1.5 * h, lo[1] - 1.5 * h, lo[2] - 1.5 * h],
    n = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / h) + 3) as P3,
    v = new Float32Array(n[0] * n[1] * n[2]).fill(1);
  const at = (x: number, y: number, z: number) =>
    Math.floor((x - o[0]) / h) + n[0] * (Math.floor((y - o[1]) / h) + n[1] * Math.floor((z - o[2]) / h));
  for (const q of polys)
    for (let i = 3; i + 5 < q.length; i += 3) {
      const e = [q[i] - q[0], q[i + 1] - q[1], q[i + 2] - q[2]],
        f = [q[i + 3] - q[0], q[i + 4] - q[1], q[i + 5] - q[2]],
        l = Math.max(Math.hypot(...e), Math.hypot(...f), Math.hypot(e[0] - f[0], e[1] - f[1], e[2] - f[2])),
        s = Math.max(1, Math.ceil((l / h) * 1.6));
      for (let a = 0; a <= s; a++)
        for (let b = 0; b <= s - a; b++) {
          const u = a / s,
            w = b / s;
          v[at(q[0] + e[0] * u + f[0] * w, q[1] + e[1] * u + f[1] * w, q[2] + e[2] * u + f[2] * w)] = 0.5;
        }
    }
  // inunda por fora
  const st = [0];
  v[0] = 0;
  while (st.length) {
    const i = st.pop()!,
      x = i % n[0],
      y = Math.floor(i / n[0]) % n[1],
      z = Math.floor(i / n[0] / n[1]);
    if (x > 0 && v[i - 1] === 1) ((v[i - 1] = 0), st.push(i - 1));
    if (x < n[0] - 1 && v[i + 1] === 1) ((v[i + 1] = 0), st.push(i + 1));
    if (y > 0 && v[i - n[0]] === 1) ((v[i - n[0]] = 0), st.push(i - n[0]));
    if (y < n[1] - 1 && v[i + n[0]] === 1) ((v[i + n[0]] = 0), st.push(i + n[0]));
    if (z > 0 && v[i - n[0] * n[1]] === 1) ((v[i - n[0] * n[1]] = 0), st.push(i - n[0] * n[1]));
    if (z < n[2] - 1 && v[i + n[0] * n[1]] === 1) ((v[i + n[0] * n[1]] = 0), st.push(i + n[0] * n[1]));
  }
  return { o, h, n, v };
}
/** corta os pedaços por um plano reto: [abaixo, acima] */
function slice(polys: Float64Array[], k: number, c: number): [Float64Array[], Float64Array[]] {
  const A: Float64Array[] = [],
    B: Float64Array[] = [];
  for (const q of polys) {
    let lo = Infinity,
      hi = -Infinity;
    for (let i = k; i < q.length; i += 3) {
      if (q[i] < lo) lo = q[i];
      if (q[i] > hi) hi = q[i];
    }
    if (hi <= c) A.push(q);
    else if (lo >= c) B.push(q);
    else {
      const a: number[] = [],
        b: number[] = [],
        n = q.length / 3;
      for (let i = 0; i < n; i++) {
        const p = 3 * i,
          r = 3 * ((i + 1) % n),
          d0 = q[p + k] - c,
          d1 = q[r + k] - c;
        if (d0 <= 0) a.push(q[p], q[p + 1], q[p + 2]);
        if (d0 >= 0) b.push(q[p], q[p + 1], q[p + 2]);
        if (d0 * d1 < 0) {
          const t = d0 / (d0 - d1),
            x = [q[p] + (q[r] - q[p]) * t, q[p + 1] + (q[r + 1] - q[p + 1]) * t, q[p + 2] + (q[r + 2] - q[p + 2]) * t];
          x[k] = c;
          a.push(...x);
          b.push(...x);
        }
      }
      if (a.length >= 9) A.push(Float64Array.from(a));
      if (b.length >= 9) B.push(Float64Array.from(b));
    }
  }
  return [A, B];
}
const flatten = (polys: Float64Array[]) => {
  let n = 0;
  for (const q of polys) n += q.length;
  const o = new Float64Array(n);
  let j = 0;
  for (const q of polys) {
    o.set(q, j);
    j += q.length;
  }
  return o;
};
/** melhor corte reto: o que deixa a menor sobra nos dois lados */
function cut(N: Node, eps: number): [Node, Node] | null {
  let best = N.vol * 0.985,
    bk = -1,
    bc = 0;
  for (let k = 0; k < 3; k++) {
    const a = N.lo[k],
      b = N.hi[k],
      w = b - a;
    if (w < eps * 4) continue;
    // candidatos: onde há mais vértices alinhados e um pente regular
    const H = new Map<number, number>();
    for (const q of N.polys)
      for (let i = k; i < q.length; i += 3) {
        const c = Math.round(((q[i] - a) / w) * 64);
        if (c > 1 && c < 63) H.set(c, (H.get(c) ?? 0) + 1);
      }
    const cand = [...H]
        .sort((x, y) => y[1] - x[1])
        .slice(0, 7)
        .map((x) => x[0]),
      C = new Map<number, number>();
    for (const q of N.polys)
      for (let i = k; i < q.length; i += 3) {
        const c = Math.round(((q[i] - a) / w) * 64);
        if (cand.includes(c) && !C.has(c)) C.set(c, q[i]);
      }
    for (const f of [0.2, 0.35, 0.5, 0.65, 0.8]) if (!cand.some((c) => Math.abs(c / 64 - f) < 0.05)) C.set(-f, a + w * f);
    for (const c of C.values()) {
      const [A, B] = slice(N.polys, k, c);
      if (!A.length || !B.length) continue;
      const v = volume(extremes(flatten(A))) + volume(extremes(flatten(B)));
      if (v < best) {
        best = v;
        bk = k;
        bc = c;
      }
    }
  }
  if (bk < 0) return null;
  const [A, B] = slice(N.polys, bk, bc);
  return [build(A, N.bone, N.grid, eps), build(B, N.bone, N.grid, eps)];
}
/** casco com no máximo n vértices, sempre por dentro do original */
function finish(N: Node, n: number, eps: number): Hull {
  let h = hullOf(N.pts);
  const all = (() => {
    const g = h.getMesh(),
      o: P3[] = [];
    for (let i = 0; i < g.vertProperties.length; i += g.numProp)
      o.push([g.vertProperties[i], g.vertProperties[i + 1], g.vertProperties[i + 2]]);
    return o;
  })();
  if (all.length > n) {
    h.delete();
    const pick = new Set<number>();
    for (const d of DIRS.slice(-6)) {
      let b = 0,
        v = -Infinity;
      all.forEach((p, i) => {
        const q = p[0] * d[0] + p[1] * d[1] + p[2] * d[2];
        if (q > v) {
          v = q;
          b = i;
        }
      });
      pick.add(b);
    }
    for (;;) {
      h = (mf().Manifold as any).hull([...pick].map((i) => all[i]));
      if (pick.size >= n) break;
      const g = h.getMesh(),
        V = g.vertProperties,
        T = g.triVerts,
        np = g.numProp;
      let far = eps * 0.5,
        fi = -1;
      // casco achatado demais ainda não tem faces: junta mais um ponto qualquer
      if (!T.length) {
        fi = all.findIndex((_, i) => !pick.has(i));
      } else
        all.forEach((p, i) => {
          if (pick.has(i)) return;
          let m = -Infinity;
          for (let t = 0; t < T.length; t += 3) {
            const a = np * T[t],
              b = np * T[t + 1],
              c = np * T[t + 2],
              ux = V[b] - V[a],
              uy = V[b + 1] - V[a + 1],
              uz = V[b + 2] - V[a + 2],
              vx = V[c] - V[a],
              vy = V[c + 1] - V[a + 1],
              vz = V[c + 2] - V[a + 2],
              x = uy * vz - uz * vy,
              y = uz * vx - ux * vz,
              z = ux * vy - uy * vx,
              l = Math.hypot(x, y, z) || 1,
              d = ((p[0] - V[a]) * x + (p[1] - V[a + 1]) * y + (p[2] - V[a + 2]) * z) / l;
            if (d > m) m = d;
          }
          if (m > far) {
            far = m;
            fi = i;
          }
        });
      if (fi < 0) break;
      pick.add(fi);
      h.delete();
    }
  }
  const g = h.getMesh(),
    position = new Float32Array((g.vertProperties.length / g.numProp) * 3);
  for (let i = 0; i < position.length / 3; i++) for (let k = 0; k < 3; k++) position[3 * i + k] = g.vertProperties[i * g.numProp + k];
  h.delete();
  return { position, index: Uint32Array.from(g.triVerts), bone: N.bone };
}

export function hulls(m: HullIn, mode: HullMode, o: HullOpts = {}): Hull[] {
  const max = o.max ?? 16,
    verts = o.verts ?? 32,
    groups = new Map<string, Float64Array[]>(),
    lo: P3 = [Infinity, Infinity, Infinity],
    hi: P3 = [-Infinity, -Infinity, -Infinity];
  for (let t = 0; t < m.index.length / 3; t++) {
    const q = new Float64Array(9);
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 3; k++) {
        const x = (q[3 * j + k] = m.position[3 * m.index[3 * t + j] + k]);
        if (x < lo[k]) lo[k] = x;
        if (x > hi[k]) hi[k] = x;
      }
    const b = m.bone?.[t] ?? 0,
      key = mode === 'partes' ? `${b}|${m.tag[t]}` : String(b);
    let l = groups.get(key);
    if (!l) groups.set(key, (l = []));
    l.push(q);
  }
  if (!groups.size) return [];
  const diag = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]),
    eps = diag * 0.002;
  if (mode === 'caixa')
    return [...groups].map(([k, l]) => {
      const N = build(l, Number(k), null, eps),
        c: number[] = [];
      for (let i = 0; i < 8; i++) for (let a = 0; a < 3; a++) c.push((i >> a) & 1 ? N.hi[a] : N.lo[a]);
      N.pts = Float64Array.from(c);
      return finish(N, 8, eps);
    });
  if (mode === 'convexa') return [...groups].map(([k, l]) => finish(build(l, Number(k), null, eps), verts, eps));
  // partes: começa por peça, corta as que têm mais sobra e depois junta vizinhas
  let L: Node[] = [];
  for (const [k, l] of groups) {
    const N = build(l, Number(k.split('|')[0]), null, eps);
    L.push(N);
  }
  const whole = L.reduce((s, n) => s + n.vol, 0) || 1,
    tol = (o.tol ?? 0.01) * whole;
  for (const N of L) {
    if (N.vol < whole * 0.004) {
      N.done = true;
      continue;
    }
    N.grid = voxels(N.polys, N.lo, N.hi, 40);
    N.solid = Math.min(N.vol, fill(N.grid, N.lo, N.hi));
  }
  const lim = L.length + max * 2;
  for (let it = 0; it < max * 3 && L.length < lim; it++) {
    let w: Node | null = null;
    for (const N of L) if (!N.done && N.vol - N.solid > tol && (!w || N.vol - N.solid > w.vol - w.solid)) w = N;
    if (!w) break;
    const c = cut(w, eps);
    if (!c) {
      w.done = true;
      continue;
    }
    L.splice(L.indexOf(w), 1, ...c);
  }
  // cascos inteiros dentro de outro e migalhas somem; o resto se junta pelo menor desperdício
  L = L.filter((n) => n.vol > 0);
  const cost = new Map<string, { v: number; pts: Float64Array }>(),
    ids = new Map<Node, number>();
  let next = 0;
  const id = (n: Node) => ids.get(n) ?? (ids.set(n, next), next++);
  const pair = (a: Node, b: Node) => {
    const k = `${id(a)}|${id(b)}`;
    let c = cost.get(k);
    if (!c) {
      const p = new Float64Array(a.pts.length + b.pts.length);
      p.set(a.pts);
      p.set(b.pts, a.pts.length);
      const q = extremes(p);
      cost.set(k, (c = { v: volume(q), pts: q }));
    }
    return c;
  };
  const near = (a: Node, b: Node, g: number) => [0, 1, 2].every((k) => a.lo[k] <= b.hi[k] + g && b.lo[k] <= a.hi[k] + g);
  // muitas peças: junta primeiro as pequenas com a vizinha mais próxima
  for (;;) {
    if (L.length < 2) break;
    let bv = Infinity,
      bi = -1,
      bj = -1;
    const small = L.length > 70 ? L.reduce((x, y) => (y.vol < x.vol ? y : x)) : null;
    for (let i = 0; i < L.length; i++) {
      if (small && L[i] !== small) continue;
      for (let j = small ? 0 : i + 1; j < L.length; j++) {
        if (i === j || L[i].bone !== L[j].bone || !near(L[i], L[j], small || L.length > max ? diag * 0.05 : eps * 3)) continue;
        const c = pair(L[i], L[j]),
          w = c.v - L[i].vol - L[j].vol;
        if (w < bv) {
          bv = w;
          bi = i;
          bj = j;
        }
      }
    }
    if (bi < 0) {
      if (small) {
        L.splice(L.indexOf(small), 1);
        continue;
      }
      if (L.length <= max) break;
      // nada perto: a menor sai
      const s = L.reduce((x, y) => (y.vol < x.vol ? y : x));
      L.splice(L.indexOf(s), 1);
      continue;
    }
    if (L.length <= max && bv > tol * 0.35) break;
    const a = L[bi],
      b = L[bj],
      c = pair(a, b);
    L = L.filter((n) => n !== a && n !== b);
    L.push({
      polys: [],
      pts: c.pts,
      vol: c.v,
      solid: a.solid + b.solid,
      lo: a.lo.map((x, k) => Math.min(x, b.lo[k])) as P3,
      hi: a.hi.map((x, k) => Math.max(x, b.hi[k])) as P3,
      bone: a.bone,
      grid: null,
      done: true,
    });
  }
  return L.map((n) => finish(n, verts, eps));
}
