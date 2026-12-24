import { type V3 } from './math.ts';
import { Mesh, GrowI } from './mesh.ts';
import { type Node, tagName, CH } from './sdf.ts';

export interface MeshOpts {
  /** tamanho da célula em metros */ res?: number;
  /** células no maior eixo quando res não é dado */ detail?: number;
  relax?: number;
  smooth?: number;
  bounds?: [V3, V3];
  sharp?: boolean;
  max?: number;
}
/* ---------- tabelas do dual marching cubes, geradas por conectividade ---------- */
const EDG: [number, number][] = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
  [0, 2],
  [1, 3],
  [4, 6],
  [5, 7],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
];
const FACES = [
  [0, 2, 6, 4],
  [1, 3, 7, 5],
  [0, 1, 5, 4],
  [2, 3, 7, 6],
  [0, 1, 3, 2],
  [4, 5, 7, 6],
]; // -x +x -y +y -z +z
const eid = (a: number, b: number) => EDG.findIndex((e) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a));
const CYC = [new Uint8Array(256 * 12).fill(255), new Uint8Array(256 * 12).fill(255)],
  NC = [new Uint8Array(256), new Uint8Array(256)],
  BAD = new Int8Array(256).fill(-1);
for (let rule = 0; rule < 2; rule++)
  for (let c = 0; c < 256; c++) {
    const adj: number[][] = Array.from({ length: 12 }, () => []),
      amb: [number, number, number][] = [];
    const link = (a: number, b: number) => {
      adj[a].push(b);
      adj[b].push(a);
    };
    FACES.forEach((f, fi) => {
      const s = f.map((v) => (c >> v) & 1),
        E = f.map((v, i) => eid(v, f[(i + 1) % 4])),
        X = [0, 1, 2, 3].filter((i) => s[i] !== s[(i + 1) % 4]);
      if (X.length === 2) link(E[X[0]], E[X[1]]);
      else if (X.length === 4) {
        for (let i = 0; i < 4; i++) if (s[i] === (rule ? 0 : 1)) link(E[(i + 3) % 4], E[i]);
        const i = s[0] === (rule ? 0 : 1) ? 0 : 1;
        amb.push([fi, E[(i + 3) % 4], E[(i + 1) % 4]]);
      }
    });
    let n = 0;
    for (let e = 0; e < 12; e++)
      if (adj[e].length && CYC[rule][c * 12 + e] === 255) {
        const st = [e];
        while (st.length) {
          const x = st.pop()!;
          if (CYC[rule][c * 12 + x] !== 255) continue;
          CYC[rule][c * 12 + x] = n;
          st.push(...adj[x]);
        }
        n++;
      }
    NC[rule][c] = n;
    if (!rule) for (const [f, a, b] of amb) if (CYC[0][c * 12 + a] === CYC[0][c * 12 + b]) BAD[c] = f;
  }
export const _tab = { CYC, NC, BAD };

/** Extrai uma malha de quads fechada e variedade do campo, preservando quinas. */
export function meshSdf(root: Node, o: MeshOpts = {}): Mesh {
  const B = o.bounds ?? root.box();
  if (!B) throw new Error('mesh(): o sólido é infinito; corte com .and(sdf.box(...)) ou passe {bounds:[[x,y,z],[x,y,z]]}.');
  const size = [0, 1, 2].map((k) => B[1][k] - B[0][k]),
    big = Math.max(...size);
  if (!(big > 0)) return Mesh.empty();
  const cells = o.max ?? 420;
  let h = o.res ?? big / (o.detail ?? 96);
  if (big / h > cells) h = big / cells;
  const org = [0, 1, 2].map((k) => B[0][k] - h * 1.5 - (Math.ceil(size[k] / h + 3) * h - size[k] - 3 * h) / 2) as V3,
    N = [0, 1, 2].map((k) => Math.ceil(size[k] / h + 3)),
    nb = N.map((n) => Math.ceil(n / 8)),
    blocks = new Map<number, number>(),
    bk = (i: number, j: number, k: number) =>
      i < 0 || j < 0 || k < 0 || i >= nb[0] || j >= nb[1] || k >= nb[2] ? -1 : i + nb[0] * (j + nb[1] * k),
    list: { i: number; j: number; k: number; n: Node; V: Float32Array }[] = [];
  const X = new Float32Array(CH),
    Y = new Float32Array(CH),
    Z = new Float32Array(CH),
    O = new Float32Array(CH);
  // poda hierárquica: cubos de 64, 32, 16 e 8 células
  const visit = (i: number, j: number, k: number, s: number, n: Node) => {
    if (i >= nb[0] || j >= nb[1] || k >= nb[2]) return;
    const w = s * 8 * h,
      c = [org[0] + i * 8 * h + w / 2, org[1] + j * 8 * h + w / 2, org[2] + k * 8 * h + w / 2],
      q = n.prune(c[0], c[1], c[2], (w / 2 + (s === 1 ? h * 1.6 : 0)) * 1.7321);
    if (q.lo > 0 || q.hi < 0) return;
    if (s > 1) {
      const t = s >> 1;
      for (let e = 0; e < 8; e++) visit(i + (e & 1) * t, j + ((e >> 1) & 1) * t, k + (e >> 2) * t, t, q.n);
      return;
    }
    let m = 0;
    for (let c2 = 0; c2 < 9; c2++)
      for (let b = 0; b < 9; b++)
        for (let a = 0; a < 9; a++, m++) {
          X[m] = org[0] + (i * 8 + a) * h;
          Y[m] = org[1] + (j * 8 + b) * h;
          Z[m] = org[2] + (k * 8 + c2) * h;
        }
    q.n.ev(729, X, Y, Z, O);
    let pos = false,
      neg = false;
    const V = new Float32Array(729);
    for (let t = 0; t < 729; t++) {
      let v = O[t];
      const a = t % 9,
        b = ((t / 9) | 0) % 9,
        c2 = (t / 81) | 0;
      if (i * 8 + a <= 0 || j * 8 + b <= 0 || k * 8 + c2 <= 0 || i * 8 + a >= N[0] || j * 8 + b >= N[1] || k * 8 + c2 >= N[2])
        v = Math.max(v, h * 0.1);
      if (Math.abs(v) < h * 1e-4) v = v < 0 ? -h * 1e-4 : h * 1e-4;
      V[t] = v;
      if (v > 0) pos = true;
      else neg = true;
    }
    if (!pos || !neg) return;
    blocks.set(bk(i, j, k), list.length);
    list.push({ i, j, k, n: q.n, V });
  };
  let top = 1;
  while (top < Math.max(...nb)) top <<= 1;
  top = Math.min(top, 8);
  for (let k = 0; k < nb[2]; k += top) for (let j = 0; j < nb[1]; j += top) for (let i = 0; i < nb[0]; i += top) visit(i, j, k, top, root);
  if (!list.length) return Mesh.empty();
  const conf = list.map(({ V }) => {
    const c = new Uint8Array(512);
    for (let k = 0, t = 0; k < 8; k++)
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++, t++) {
          const p = i + 9 * (j + 9 * k);
          c[t] =
            (V[p] < 0 ? 1 : 0) |
            (V[p + 1] < 0 ? 2 : 0) |
            (V[p + 9] < 0 ? 4 : 0) |
            (V[p + 10] < 0 ? 8 : 0) |
            (V[p + 81] < 0 ? 16 : 0) |
            (V[p + 82] < 0 ? 32 : 0) |
            (V[p + 90] < 0 ? 64 : 0) |
            (V[p + 91] < 0 ? 128 : 0);
        }
    return c;
  });
  const cellAt = (i: number, j: number, k: number): number => {
    const b = blocks.get(bk(i >> 3, j >> 3, k >> 3));
    return b === undefined ? -1 : b * 512 + (i & 7) + 8 * ((j & 7) + 8 * (k & 7));
  };
  const base = new Int32Array(list.length * 512).fill(-1),
    rule = new Uint8Array(list.length * 512);
  let nV = 0;
  const D6 = [
    [-1, 0, 0],
    [1, 0, 0],
    [0, -1, 0],
    [0, 1, 0],
    [0, 0, -1],
    [0, 0, 1],
  ];
  list.forEach((b, bi) => {
    const c = conf[bi];
    for (let t = 0; t < 512; t++) {
      const q = c[t];
      if (!q || q === 255) continue;
      let r = 0;
      const f = BAD[q];
      if (f >= 0) {
        const d = D6[f],
          m = cellAt(b.i * 8 + (t & 7) + d[0], b.j * 8 + ((t >> 3) & 7) + d[1], b.k * 8 + (t >> 6) + d[2]);
        if (m >= 0) {
          const g = BAD[conf[(m / 512) | 0][m % 512]];
          if (g === (f ^ 1)) r = 1;
        }
      }
      rule[bi * 512 + t] = r;
      base[bi * 512 + t] = nV;
      nV += NC[r][q];
    }
  });
  const P = new Float32Array(nV * 3),
    hard = new Uint8Array(nV),
    owner = new Int32Array(nV),
    cellOf = new Int32Array(nV),
    tet = [
      [1, 1, 1],
      [1, -1, -1],
      [-1, 1, -1],
      [-1, -1, 1],
    ],
    sharp = o.sharp !== false;
  // interseções nas arestas + QEF por ciclo
  list.forEach((b, bi) => {
    const c = conf[bi],
      ce: number[] = [],
      A: number[] = [],
      eMap = new Map<number, number>();
    const V = b.V,
      step = [1, 9, 81],
      idx = (e: number, t: number) => {
        const [p] = EDG[e],
          i = (t & 7) + (p & 1),
          j = ((t >> 3) & 7) + ((p >> 1) & 1),
          k = (t >> 6) + (p >> 2);
        return i + 9 * (j + 9 * k);
      };
    for (let t = 0; t < 512; t++) {
      const q = c[t];
      if (!q || q === 255) continue;
      for (let e = 0; e < 12; e++) {
        const [p, r] = EDG[e];
        if (((q >> p) & 1) === ((q >> r) & 1)) continue;
        const ax = e >> 2,
          g = idx(e, t),
          key = g * 3 + ax;
        if (!eMap.has(key)) {
          eMap.set(key, A.length / 2);
          A.push(g, ax);
        }
      }
      ce.push(t);
    }
    const m = A.length / 2,
      T = new Float32Array(m),
      Ta = new Float32Array(m),
      Tb = new Float32Array(m).fill(1),
      Va = new Float32Array(m),
      Vb = new Float32Array(m),
      Px = new Float32Array(m),
      Py = new Float32Array(m),
      Pz = new Float32Array(m),
      Nn = new Float32Array(m * 3);
    for (let i = 0; i < m; i++) {
      Va[i] = V[A[2 * i]];
      Vb[i] = V[A[2 * i] + step[A[2 * i + 1]]];
    }
    const place = () => {
        for (let i = 0; i < m; i++) {
          const g = A[2 * i],
            ax = A[2 * i + 1],
            p = [g % 9, ((g / 9) | 0) % 9, (g / 81) | 0];
          p[ax] += T[i];
          Px[i] = org[0] + (b.i * 8 + p[0]) * h;
          Py[i] = org[1] + (b.j * 8 + p[1]) * h;
          Pz[i] = org[2] + (b.k * 8 + p[2]) * h;
        }
      },
      evAll = (fn: (s: number, n: number) => void) => {
        for (let s = 0; s < m; s += CH) {
          const n = Math.min(CH, m - s);
          fn(s, n);
        }
      };
    for (let it = 0; it < 4; it++) {
      for (let i = 0; i < m; i++) {
        let t = Ta[i] + ((Tb[i] - Ta[i]) * Va[i]) / (Va[i] - Vb[i]);
        if (it === 2) t = (Ta[i] + Tb[i]) / 2;
        T[i] = Math.min(Math.max(t, 0.002), 0.998);
      }
      place();
      if (it === 3) break;
      evAll((s, n) => {
        b.n.ev(n, Px.subarray(s) as any, Py.subarray(s) as any, Pz.subarray(s) as any, O);
        for (let i = 0; i < n; i++) {
          const v = O[i],
            j = s + i;
          if (v < 0 === Va[j] < 0) {
            Ta[j] = T[j];
            Va[j] = v || 1e-12;
          } else {
            Tb[j] = T[j];
            Vb[j] = v || -1e-12;
          }
        }
      });
    }
    const eps = h * 0.02;
    for (const d of tet)
      evAll((s, n) => {
        for (let i = 0; i < n; i++) {
          X[i] = Px[s + i] + d[0] * eps;
          Y[i] = Py[s + i] + d[1] * eps;
          Z[i] = Pz[s + i] + d[2] * eps;
        }
        b.n.ev(n, X, Y, Z, O);
        for (let i = 0; i < n; i++) {
          const j = 3 * (s + i);
          Nn[j] += d[0] * O[i];
          Nn[j + 1] += d[1] * O[i];
          Nn[j + 2] += d[2] * O[i];
        }
      });
    for (let i = 0; i < m; i++) {
      const l = Math.hypot(Nn[3 * i], Nn[3 * i + 1], Nn[3 * i + 2]) || 1;
      Nn[3 * i] /= l;
      Nn[3 * i + 1] /= l;
      Nn[3 * i + 2] /= l;
    }
    for (const t of ce) {
      const q = c[t],
        r = rule[bi * 512 + t],
        bs = base[bi * 512 + t],
        nc = NC[r][q],
        ci = b.i * 8 + (t & 7),
        cj = b.j * 8 + ((t >> 3) & 7),
        ck = b.k * 8 + (t >> 6);
      for (let y = 0; y < nc; y++) {
        let n = 0,
          mx = 0,
          my = 0,
          mz = 0,
          ax = 0,
          ay = 0,
          az = 0;
        const I: number[] = [];
        for (let e = 0; e < 12; e++)
          if (CYC[r][q * 12 + e] === y) {
            const i = eMap.get(idx(e, t) * 3 + (e >> 2))!;
            I.push(i);
            n++;
            mx += Px[i];
            my += Py[i];
            mz += Pz[i];
            ax += Nn[3 * i];
            ay += Nn[3 * i + 1];
            az += Nn[3 * i + 2];
          }
        mx /= n;
        my /= n;
        mz /= n;
        const al = Math.hypot(ax, ay, az) || 1;
        let mn = 1;
        for (const i of I) mn = Math.min(mn, (Nn[3 * i] * ax + Nn[3 * i + 1] * ay + Nn[3 * i + 2] * az) / al);
        const id = bs + y,
          lam = 0.06;
        let a00 = lam,
          a01 = 0,
          a02 = 0,
          a11 = lam,
          a12 = 0,
          a22 = lam,
          b0 = 0,
          b1 = 0,
          b2 = 0;
        for (const i of I) {
          const nx = Nn[3 * i],
            ny = Nn[3 * i + 1],
            nz = Nn[3 * i + 2],
            d = nx * (Px[i] - mx) + ny * (Py[i] - my) + nz * (Pz[i] - mz);
          a00 += nx * nx;
          a01 += nx * ny;
          a02 += nx * nz;
          a11 += ny * ny;
          a12 += ny * nz;
          a22 += nz * nz;
          b0 += nx * d;
          b1 += ny * d;
          b2 += nz * d;
        }
        const c00 = a11 * a22 - a12 * a12,
          c01 = a02 * a12 - a01 * a22,
          c02 = a01 * a12 - a02 * a11,
          det = a00 * c00 + a01 * c01 + a02 * c02,
          c11 = a00 * a22 - a02 * a02,
          c12 = a01 * a02 - a00 * a12,
          c22 = a00 * a11 - a01 * a01;
        let x = 0,
          yy = 0,
          z = 0;
        if (det > 1e-12) {
          x = (c00 * b0 + c01 * b1 + c02 * b2) / det;
          yy = (c01 * b0 + c11 * b1 + c12 * b2) / det;
          z = (c02 * b0 + c12 * b1 + c22 * b2) / det;
        }
        if (!sharp) x = yy = z = 0;
        const lim = (v: number, m0: number, lo: number) => Math.min(Math.max(m0 + v, lo - h * 0.05), lo + h * 1.05);
        P[3 * id] = lim(x, mx, org[0] + ci * h);
        P[3 * id + 1] = lim(yy, my, org[1] + cj * h);
        P[3 * id + 2] = lim(z, mz, org[2] + ck * h);
        hard[id] = sharp && mn < 0.86 ? 1 : 0;
        owner[id] = bi;
        cellOf[id] = t;
      }
    }
  });
  // quads: um por aresta da grade com troca de sinal
  const C = new GrowI(nV * 4),
    OFF = [
      [
        [0, 0, 0],
        [0, -1, 0],
        [0, -1, -1],
        [0, 0, -1],
      ],
      [
        [0, 0, 0],
        [0, 0, -1],
        [-1, 0, -1],
        [-1, 0, 0],
      ],
      [
        [0, 0, 0],
        [-1, 0, 0],
        [-1, -1, 0],
        [0, -1, 0],
      ],
    ],
    LE = [
      [0, 1, 3, 2],
      [4, 6, 7, 5],
      [8, 9, 11, 10],
    ];
  list.forEach((b, bi) => {
    const V = b.V;
    for (let k = 0; k < 8; k++)
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++) {
          const p = i + 9 * (j + 9 * k),
            s = V[p] < 0;
          for (let ax = 0; ax < 3; ax++) {
            if (V[p + [1, 9, 81][ax]] < 0 === s) continue;
            const q: number[] = [];
            for (let e = 0; e < 4; e++) {
              const d = OFF[ax][e],
                m = cellAt(b.i * 8 + i + d[0], b.j * 8 + j + d[1], b.k * 8 + k + d[2]);
              if (m < 0) break;
              const bs = base[m];
              if (bs < 0) break;
              q.push(bs + CYC[rule[m]][conf[(m / 512) | 0][m % 512] * 12 + LE[ax][e]]);
            }
            if (q.length < 4) continue;
            if (!s) q.reverse();
            C.push(q[0]);
            C.push(q[1]);
            C.push(q[2]);
            C.push(q[3]);
          }
        }
    void bi;
  });
  const CC = C.out(),
    nF = CC.length / 4;
  // relaxamento tangencial + reprojeção: quads uniformes sem perder a forma
  const byB: number[][] = list.map(() => []);
  for (let v = 0; v < nV; v++) byB[owner[v]].push(v);
  const G = new Float32Array(nV * 3),
    W = new Float32Array(nV * 3),
    cnt = new Uint8Array(nV),
    P0 = P.slice();
  const project = (moveTo: Float32Array, steps: number) => {
    for (let s = 0; s < steps; s++)
      list.forEach((b, bi) => {
        const L = byB[bi];
        for (let a = 0; a < L.length; a += CH / 4) {
          const n = Math.min(CH / 4, L.length - a),
            e = h * 0.05;
          for (let i = 0; i < n; i++) {
            const v = 3 * L[a + i];
            for (let d = 0; d < 4; d++) {
              X[4 * i + d] = moveTo[v] + tet[d][0] * e;
              Y[4 * i + d] = moveTo[v + 1] + tet[d][1] * e;
              Z[4 * i + d] = moveTo[v + 2] + tet[d][2] * e;
            }
          }
          b.n.ev(4 * n, X, Y, Z, O);
          for (let i = 0; i < n; i++) {
            const v = 3 * L[a + i],
              o0 = O[4 * i],
              o1 = O[4 * i + 1],
              o2 = O[4 * i + 2],
              o3 = O[4 * i + 3],
              d = (o0 + o1 + o2 + o3) / 4,
              gx = (o0 + o1 - o2 - o3) / (4 * e),
              gy = (o0 - o1 + o2 - o3) / (4 * e),
              gz = (o0 - o1 - o2 + o3) / (4 * e),
              g2 = gx * gx + gy * gy + gz * gz;
            if (hard[L[a + i]] || g2 < 0.05) continue;
            const k = Math.max(-0.5 * h, Math.min(0.5 * h, d / Math.sqrt(g2))) / Math.sqrt(g2);
            moveTo[v] -= gx * k;
            moveTo[v + 1] -= gy * k;
            moveTo[v + 2] -= gz * k;
          }
        }
      });
  };
  const it = o.relax ?? 3;
  for (let q = 0; q < it; q++) {
    W.fill(0);
    cnt.fill(0);
    for (let f = 0; f < nF; f++)
      for (let c = 0; c < 4; c++) {
        const a = CC[4 * f + c],
          b = CC[4 * f + ((c + 1) & 3)];
        for (let k = 0; k < 3; k++) {
          W[3 * a + k] += P[3 * b + k];
          W[3 * b + k] += P[3 * a + k];
        }
        cnt[a]++;
        cnt[b]++;
      }
    for (let v = 0; v < nV; v++) {
      if (hard[v] || !cnt[v]) continue;
      for (let k = 0; k < 3; k++) {
        const t = P[3 * v + k] + (W[3 * v + k] / cnt[v] - P[3 * v + k]) * 0.6,
          lim = 0.9 * h;
        P[3 * v + k] = Math.max(P0[3 * v + k] - lim, Math.min(P0[3 * v + k] + lim, t));
      }
    }
    project(P, q === it - 1 ? 2 : 1);
  }
  void G;
  const S = new Uint32Array(nF + 1);
  for (let i = 0; i <= nF; i++) S[i] = 4 * i;
  const m = new Mesh(P, S, CC),
    col = new Float32Array(nV * 4),
    tg = new Uint16Array(nV),
    E = new Float32Array(CH * 5);
  let any = false,
    anyT = false;
  list.forEach((b, bi) => {
    const L = byB[bi];
    for (let a = 0; a < L.length; a += CH) {
      const n = Math.min(CH, L.length - a);
      for (let i = 0; i < n; i++) {
        const v = 3 * L[a + i];
        X[i] = P[v];
        Y[i] = P[v + 1];
        Z[i] = P[v + 2];
      }
      b.n.col(n, X, Y, Z, O, E);
      for (let i = 0; i < n; i++) {
        const v = L[a + i];
        if (E[5 * i + 3] > 0) {
          any = true;
          col[4 * v] = E[5 * i];
          col[4 * v + 1] = E[5 * i + 1];
          col[4 * v + 2] = E[5 * i + 2];
          col[4 * v + 3] = E[5 * i + 3];
        }
        if (E[5 * i + 4]) {
          anyT = true;
          tg[v] = E[5 * i + 4];
        }
      }
    }
  });
  if (any) {
    m.attrs.color = {
      size: 3,
      data: new Float32Array(nV * 3).map((_, i) => (col[4 * ((i / 3) | 0) + 3] > 0 ? col[4 * ((i / 3) | 0) + (i % 3)] : 1)),
    };
  }
  if (anyT) {
    const ids: number[] = [];
    m.groups = [];
    for (let f = 0; f < nF; f++) {
      const T = [0, 1, 2, 3].map((c) => tg[CC[4 * f + c]]);
      let best = T[0],
        bc = 0;
      for (const t of T) {
        const c = T.filter((x) => x === t).length;
        if (c > bc) {
          bc = c;
          best = t;
        }
      }
      let g = ids.indexOf(best);
      if (g < 0) {
        g = ids.length;
        ids.push(best);
        m.groups.push(tagName(best));
      }
      m.G[f] = g;
    }
  }
  m.smooth = o.smooth ?? 35;
  return m;
}
