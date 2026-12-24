/** Plantas: cartões de folhagem, árvores com galhos de verdade e rochas. */
import {
  type M4,
  type V3,
  DEG,
  TAU,
  add,
  clamp,
  cross,
  dist,
  dot,
  fromFrame,
  len,
  lerp,
  mad,
  mix,
  mul,
  norm,
  perp,
  rotateAround,
  sub,
} from './math.ts';
import { Mesh, join } from './mesh.ts';
import { Rng, fbm, noise3, voronoi } from './noise.ts';
import { icosphere } from './prims.ts';

/* ---------- cartões ---------- */
export interface CardOpts {
  /** divisões na largura e no comprimento */ nx?: number;
  ny?: number;
  /** graus que a ponta cai para trás */ bend?: number;
  /** graus que os lados sobem, em V */ fold?: number;
  /** planos cruzados em torno do eixo */ planes?: number;
  /** direção da luz: 'up' para plantas de chão, ou um vetor; sem isso vale a da própria folha */ normal?: 'up' | V3;
  /** quanto a direção da luz abre do centro para as bordas */ puff?: number;
  /** pé deslocado para fora do eixo, em tufos cruzados */ spread?: number;
}
/** Cartão de folhagem: nasce na origem, cresce para +Y e mostra a frente em +Z. st vai de 0 a 1. */
export function card(w = 1, h = 1, o: CardOpts = {}): Mesh {
  const nx = Math.max(1, o.nx ?? 1),
    ny = Math.max(1, o.ny ?? 1),
    P: number[] = [],
    N: number[] = [],
    C: number[] = [],
    st: number[] = [],
    b = (o.bend ?? 0) * DEG,
    f = (o.fold ?? 0) * DEG,
    puff = o.puff ?? 0.35,
    n0: V3 | null = o.normal === 'up' ? [0, 1, 0] : (o.normal ?? null);
  let y = 0,
    z = 0;
  const row: [number, number][] = [[0, 0]];
  for (let j = 1; j <= ny; j++) {
    const a = b * ((j - 0.5) / ny);
    y += (Math.cos(a) * h) / ny;
    z -= (Math.sin(a) * h) / ny;
    row.push([y, z]);
  }
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / ny,
        x = (u - 0.5) * w,
        a = b * v,
        up = Math.abs(x) * Math.sin(f);
      P.push(x * Math.cos(f), row[j][0] + up * Math.sin(a), row[j][1] + up * Math.cos(a));
      if (n0) N.push(...(o.normal === 'up' ? n0 : norm(add(n0, [puff * 2 * (u - 0.5), puff * 1.2 * (v - 0.5), 0]))));
    }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      C.push(a, a + 1, a + nx + 2, a + nx + 1);
      st.push(i / nx, j / ny, (i + 1) / nx, j / ny, (i + 1) / nx, (j + 1) / ny, i / nx, (j + 1) / ny);
    }
  const m = new Mesh(
    P,
    Array.from({ length: nx * ny + 1 }, (_, i) => 4 * i),
    C,
  );
  m.st = Float32Array.from(st);
  m.smooth = 80;
  if (n0) m.attrs = { normal: { size: 3, data: Float32Array.from(N) } };
  const k = o.planes ?? 1;
  if (k < 2) return m;
  return join(
    Array.from({ length: k }, (_, i) => {
      const a = (i / k) * Math.PI * (k % 2 ? 2 : 1),
        d = o.spread ?? 0,
        q = m.transform(
          fromFrame([Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)], [Math.sin(a) * d, 0, Math.cos(a) * d]),
        );
      // a luz de planta de chão continua vindo de cima, qualquer que seja o plano
      return o.normal === 'up' ? q.share({ attrs: m.attrs }) : q;
    }),
  );
}

/* ---------- madeira ---------- */
export interface Chain {
  p: V3[];
  r: number[];
  /** tronco: abre no pé, com raízes */ root?: boolean;
}
export interface WoodOpts {
  sides?: number;
  flare?: number;
  roots?: number;
  seed?: number;
  rough?: number;
}
/** Galhos em anéis de quadriláteros. bx, by e bz guardam a posição como se cada galho fosse reto, para a casca seguir o galho. */
export function wood(chains: Chain[], o: WoodOpts = {}): Mesh {
  const P: number[] = [],
    S = [0],
    C: number[] = [],
    st: number[] = [],
    B: number[][] = [[], [], []],
    R = new Rng(o.seed ?? 1),
    k = o.sides ?? 1,
    rough = o.rough ?? 0.1;
  for (const c0 of chains) {
    const c = c0.root ? foot(c0) : c0,
      m = c.p.length;
    if (m < 2) continue;
    const r0 = Math.max(...c.r),
      n = Math.max(4, Math.min(40, Math.round((c.root ? 20 : 5 + 26 * Math.sqrt(r0)) * k))),
      off = [R.range(-9, 9), R.range(-9, 9), R.range(-9, 9)],
      ph = R.range(0, TAU),
      nr = 4 + (R.int(0, 2) | 0),
      v0 = P.length / 3,
      wide = TAU * r0;
    let T = norm(sub(c.p[1], c.p[0])),
      X = perp(T),
      s = 0;
    const len0 = P.length / 3;
    void len0;
    for (let j = 0; j < m; j++) {
      const t = norm(sub(c.p[Math.min(m - 1, j + 1)], c.p[Math.max(0, j - 1)])),
        ax = cross(T, t),
        l = len(ax);
      if (l > 1e-7) X = rotateAround(X, mul(ax, 1 / l), Math.asin(clamp(l, -1, 1)));
      T = t;
      X = norm(sub(X, mul(T, dot(X, T))));
      const Z = cross(X, T);
      if (j) s += dist(c.p[j], c.p[j - 1]);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          ca = Math.cos(a),
          sa = Math.sin(a);
        let r = c.r[j];
        if (c.root) {
          // pé aberto em raízes, que somem na altura de uns três raios
          const h = c.p[j][1] - c.p[0][1],
            e = Math.exp(-h / (r0 * 1.5)),
            q = Math.pow(0.5 + 0.5 * Math.cos(nr * a + ph + 0.6 * Math.sin(a * 2 + ph)), 1.5);
          r *= 1 + (o.flare ?? 0.35) * e + (o.roots ?? 0.8) * e * e * q * 1.4;
        }
        r *= 1 + rough * noise3(ca * 1.4 + off[0], (s * 0.9) / Math.max(0.05, Math.min(0.6, r0 * 4)) + off[1], sa * 1.4 + off[2]);
        const q = mad(mad(c.p[j], X, ca * r), Z, sa * r);
        P.push(q[0], q[1], q[2]);
        B[0].push(ca * c.r[j] + off[0]);
        B[1].push(s + off[1]);
        B[2].push(sa * c.r[j] + off[2]);
      }
    }
    // sentido: Z = X × T, então o ângulo crescente com o eixo subindo olha para fora
    let len1 = 0;
    for (let j = 0; j < m - 1; j++) {
      const d = dist(c.p[j + 1], c.p[j]);
      for (let i = 0; i < n; i++) {
        const a = v0 + j * n + i,
          b = v0 + j * n + ((i + 1) % n);
        C.push(b, a, a + n, b + n);
        S.push(C.length);
        const u0 = (-(i + 1) / n) * wide,
          u1 = (-i / n) * wide;
        st.push(u0, len1, u1, len1, u1, len1 + d, u0, len1 + d);
      }
      len1 += d;
    }
    for (const e of [0, 1]) {
      const a = v0 + e * (m - 1) * n,
        r = c.r[e * (m - 1)];
      for (let i = 0; i < n; i++) {
        const q = e ? n - 1 - i : i,
          x = (q / n) * TAU;
        C.push(a + q);
        st.push(Math.cos(x) * r, Math.sin(x) * r * (e ? -1 : 1));
      }
      S.push(C.length);
    }
  }
  const w = new Mesh(P, S, C);
  w.st = Float32Array.from(st);
  w.smooth = 70;
  w.attrs = { bk: { size: 1, data: new Float32Array(P.length / 3).fill(1) } };
  ['bx', 'by', 'bz'].forEach((q, i) => (w.attrs[q] = { size: 1, data: Float32Array.from(B[i]) }));
  return w;
}
/** mais anéis no pé do tronco, onde as raízes abrem */
function foot(c: Chain): Chain {
  const r0 = c.r[0],
    want = [0.35, 0.8, 1.4, 2.2, 3.3, 4.8].map((x) => x * r0),
    p: V3[] = [c.p[0]],
    r: number[] = [c.r[0]];
  let s = 0;
  for (let i = 1; i < c.p.length; i++) {
    const d = dist(c.p[i], c.p[i - 1]);
    while (want.length && want[0] < s + d - 0.12 * r0) {
      const t = (want.shift()! - s) / d;
      if (t < 0.02) continue;
      p.push(mix(c.p[i - 1], c.p[i], t));
      r.push(lerp(c.r[i - 1], c.r[i], t));
    }
    s += d;
    while (want.length && want[0] < s + 0.12 * r0) want.shift();
    p.push(c.p[i]);
    r.push(c.r[i]);
  }
  return { p, r, root: true };
}
/** curva suave pelos pontos, com o raio junto; step é o vão entre anéis em múltiplos do raio */
function resample(p: V3[], r: number[], step: number, min: number): Chain {
  const q: V3[] = [p[0]],
    s: number[] = [r[0]];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)],
      b = p[i],
      c = p[i + 1],
      d = p[Math.min(p.length - 1, i + 2)],
      n = Math.max(1, Math.min(10, Math.round(dist(b, c) / Math.max(min, step * Math.max(r[i], r[i + 1])))));
    for (let k = 1; k <= n; k++) {
      const t = k / n,
        t2 = t * t,
        t3 = t2 * t;
      q.push(
        [0, 1, 2].map(
          (x) =>
            0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t2 + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t3),
        ) as V3,
      );
      s.push(lerp(r[i], r[i + 1], t));
    }
  }
  return { p: q, r: s };
}

/* ---------- árvore ---------- */
export type TreeKind = 'oak' | 'maple' | 'birch' | 'willow' | 'pine' | 'spruce' | 'cypress' | 'palm' | 'bush' | 'dead';
export interface TreeOpts {
  kind?: TreeKind;
  seed?: number;
  /** metros */ height?: number;
  /** diâmetro da copa */ width?: number;
  /** raio do tronco */ trunk?: number;
  /** onde a copa começa, 0..1 da altura */ base?: number;
  /** tortuosidade 0..1 */ bend?: number;
  /** raízes aparentes 0..1 */ roots?: number;
  /** quantidade de folhagem: 1 = normal */ leaves?: number;
  /** tamanho dos ramos de folha: 1 = normal */ leafSize?: number;
  /** galhos de madeira: 1 = normal */ branches?: number;
  /** 'cards' (ramos recortados) ou 'lowpoly' (blocos facetados) */ style?: 'cards' | 'lowpoly';
  /** lados e anéis da madeira: 1 = normal */ detail?: number;
}
export interface LeafSet {
  mesh: Mesh;
  /** matrizes 4×4 das cópias */ at: Float32Array;
  role: 'leaf' | 'top' | 'blob';
}
export interface TreeParts {
  wood: Mesh | null;
  leaves: LeafSet[];
  kind: TreeKind;
  height: number;
  width: number;
  trunk: number;
}
interface Preset {
  height: number;
  width: number;
  trunk: number;
  base: number;
  bend: number;
  roots: number;
  /** bolhas da copa */ clumps: number;
  size: number;
  /** ramos por bolha */ per: number;
  shape: (t: number) => number;
  droop: number;
}
const round = (t: number) => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)),
  dome = (t: number) => Math.pow(Math.max(0, 1 - t ** 2.2), 0.55) * Math.min(1, 0.55 + t * 2.2),
  egg = (t: number) => Math.pow(Math.sin(Math.PI * Math.pow(clamp(t, 0, 1), 0.72)), 0.75);
const WIDE: Record<string, Preset> = {
  oak: { height: 8, width: 8, trunk: 0.3, base: 0.3, bend: 0.5, roots: 0.9, clumps: 16, size: 1.3, per: 22, shape: dome, droop: 0 },
  maple: { height: 9, width: 6.6, trunk: 0.24, base: 0.24, bend: 0.3, roots: 0.6, clumps: 15, size: 1.2, per: 21, shape: egg, droop: 0 },
  birch: {
    height: 9.5,
    width: 3.8,
    trunk: 0.13,
    base: 0.3,
    bend: 0.25,
    roots: 0.25,
    clumps: 13,
    size: 0.95,
    per: 15,
    shape: egg,
    droop: 0.45,
  },
  willow: { height: 7.5, width: 8, trunk: 0.3, base: 0.36, bend: 0.6, roots: 0.8, clumps: 12, size: 1.15, per: 13, shape: dome, droop: 1 },
  bush: { height: 1.4, width: 1.9, trunk: 0.03, base: 0.02, bend: 0.5, roots: 0, clumps: 9, size: 0.55, per: 9, shape: dome, droop: 0 },
  dead: { height: 7, width: 5.5, trunk: 0.26, base: 0.26, bend: 0.9, roots: 1, clumps: 12, size: 0, per: 13, shape: dome, droop: 0 },
};
/** cartões com três inclinações em relação à luz da copa */
const TILT: V3[] = [
  [0.1, 0.3, 0.95],
  [0.52, 0.55, 0.65],
  [-0.72, 0.3, 0.62],
];
const push = (L: number[], M: M4) => {
  for (let i = 0; i < 16; i++) L.push(M[i]);
};
/** matriz que leva a direção n do cartão para o e deixa o crescimento o mais perto possível de g */
function aim(n: V3, o: V3, g: V3, p: V3, s: number, lift: number): M4 {
  const N = norm(n),
    // base do cartão ligada a N
    a = norm(sub([0, 1, 0], mul(N, N[1]))),
    b = cross(N, a),
    A = norm(sub(g, mul(o, dot(g, o)))),
    B = cross(o, A),
    // coluna = imagem de cada eixo do cartão
    im = (e: V3): V3 => add(add(mul(o, dot(e, N)), mul(A, dot(e, a))), mul(B, dot(e, b))),
    X = im([1, 0, 0]),
    Y = im([0, 1, 0]),
    Z = im([0, 0, 1]),
    q = mad(p, Y, -lift * s);
  return fromFrame(mul(X, s), mul(Y, s), mul(Z, s), q);
}

export function tree(o: TreeOpts = {}): TreeParts {
  const kind = o.kind ?? 'oak';
  if (kind === 'palm') return palm(o);
  if (kind === 'pine' || kind === 'spruce' || kind === 'cypress') return conifer(o, kind);
  const K = WIDE[kind];
  if (!K) throw new Error(`tree(): kind "${kind}" não existe. Use: oak, maple, birch, willow, pine, spruce, cypress, palm, bush, dead.`);
  const R = new Rng((o.seed ?? 1) * 7919 + kind.length * 31),
    H = o.height ?? K.height,
    f = H / K.height,
    W = o.width ?? K.width * f,
    rt = o.trunk ?? K.trunk * f,
    base = (o.base ?? K.base) * H,
    bend = o.bend ?? K.bend,
    low = o.style === 'lowpoly',
    ch = H - base,
    size = K.size * f * (o.leafSize ?? 1),
    // a folhagem passa da ponta dos galhos
    rim = low ? 0 : size * 0.42,
    per = Math.max(3, Math.round(K.per * (kind === 'dead' ? (o.branches ?? 1) : (o.leaves ?? 1)))),
    ctr: V3 = [0, base + ch * 0.45, 0];
  // tronco: sobe ondulando até dentro da copa
  const top = kind === 'bush' ? H * 0.25 : base + ch * (kind === 'birch' || kind === 'maple' ? 0.72 : 0.42),
    nT = Math.max(4, Math.round(top / (0.09 * H))),
    a0 = R.range(0, TAU),
    trunk: V3[] = [];
  for (let i = 0; i <= nT; i++) {
    const t = i / nT,
      w = bend * 0.055 * H * Math.sin(t * 3.4 + a0) * t,
      v = bend * 0.045 * H * Math.sin(t * 4.6 + a0 * 1.7) * t;
    trunk.push([w * Math.cos(a0), t * top, v * Math.sin(a0) + w * 0.5 * Math.sin(a0)]);
  }
  // bolhas da copa, espalhadas pelo contorno
  const clumps: { c: V3; r: number }[] = [],
    nC = Math.max(4, Math.round(K.clumps * (kind === 'bush' ? 1 : 1)));
  for (let i = 0; i < nC; i++) {
    const t = clamp((i + 0.5 + R.range(-0.3, 0.3)) / nC, 0.02, 0.98),
      a = i * 2.39996 + R.range(-0.4, 0.4) + a0,
      rr = (W / 2) * K.shape(t),
      r = Math.max(0.12 * W, 0.21 * W * R.range(0.82, 1.2) * (0.72 + 0.4 * K.shape(t))),
      q = Math.max(0, rr - r * 0.8 - rim * 0.5);
    clumps.push({ c: [Math.cos(a) * q, base + t * (ch - rim - r * 0.7) + r * 0.25, Math.sin(a) * q], r: Math.max(0.1 * W, r - rim * 0.4) });
  }
  clumps.push({ c: [trunk[nT][0] * 0.6, H - rim - 0.15 * W, trunk[nT][2] * 0.6], r: 0.17 * W });
  // pontos onde os galhos terminam
  interface Tip {
    p: V3;
    out: V3;
    leaf: boolean;
  }
  const tips: Tip[] = [];
  for (const { c, r } of clumps) {
    const away = norm(add(sub(c, ctr), [0, 0.12 * ch, 0]));
    tips.push({ p: mad(c, away, -r * 0.35), out: away, leaf: false });
    for (let i = 0; i < per; i++) {
      let d = R.sphere();
      if (dot(d, away) < -0.25) d = norm(mad(d, away, 0.9));
      if (d[1] < -0.55) d = norm([d[0], d[1] * 0.4, d[2]]);
      const p = mad(c, d, r * Math.pow(R.range(0.3, 1), 0.45));
      if (p[1] < base * 0.75) p[1] = base * 0.75 + R.range(0, 0.1) * ch;
      tips.push({ p, out: norm(add(add(mul(d, 0.62), mul(norm(sub(p, ctr)), 0.55)), [0, 0.16, 0])), leaf: true });
    }
  }
  // liga cada ponto ao galho que custa menos: perto, e sem caminho comprido até o pé
  const node: V3[] = trunk.slice(),
    par: number[] = trunk.map((_, i) => i - 1),
    path: number[] = [],
    kids = trunk.map((_, i) => (i < nT ? 1 : 0)),
    leafOf = new Map<number, Tip>();
  trunk.forEach((p, i) => path.push(i ? path[i - 1] + dist(p, trunk[i - 1]) : 0));
  const first = trunk.findIndex((p) => p[1] >= base * (kind === 'bush' ? 0 : 0.82)),
    best = new Float64Array(tips.length).fill(Infinity),
    who = new Int32Array(tips.length),
    done = new Uint8Array(tips.length),
    look = (k: number) => {
      const d0 = norm(sub(node[k], node[Math.max(0, par[k])]));
      for (let i = 0; i < tips.length; i++) {
        if (done[i]) continue;
        const v = sub(tips[i].p, node[k]),
          l = len(v) || 1e-6,
          c = l * (1.35 - 0.35 * (dot(v, d0) / l)) + 0.32 * path[k] + 1.5 * Math.max(0, -v[1]) + 0.25 * l * Math.max(0, kids[k] - 1);
        if (c < best[i]) {
          best[i] = c;
          who[i] = k;
        }
      }
    };
  for (let k = Math.max(0, first); k <= nT; k++) look(k);
  for (let n = 0; n < tips.length; n++) {
    let b = -1;
    for (let i = 0; i < tips.length; i++) if (!done[i] && (b < 0 || best[i] < best[b])) b = i;
    done[b] = 1;
    const k = who[b],
      id = node.length;
    node.push(tips[b].p);
    par.push(k);
    path.push(path[k] + dist(tips[b].p, node[k]));
    kids.push(0);
    kids[k]++;
    if (tips[b].leaf) leafOf.set(id, tips[b]);
    look(id);
  }
  // grossura pelo número de pontas que cada galho sustenta
  const n = node.length,
    load = new Float64Array(n),
    main = new Int32Array(n).fill(-1);
  for (let i = n - 1; i > 0; i--) {
    if (!load[i]) load[i] = 1;
    load[par[i]] += load[i];
    if (main[par[i]] < 0 || load[main[par[i]]] < load[i]) main[par[i]] = i;
  }
  for (let i = 0; i < nT; i++) main[i] = i + 1;
  const ex = 1 / 2.25,
    rad = (i: number) => rt * Math.pow(load[i] / load[0], ex) * (kind === 'bush' ? 1.3 : 1);
  // alisa os galhos
  let pos = node.slice();
  for (let it = 0; it < 3; it++) pos = pos.map((p, i) => (i > nT && main[i] >= 0 ? mix(p, mix(pos[par[i]], pos[main[i]], 0.5), 0.42) : p));
  if (bend > 0.6)
    pos = pos.map((p, i) => (i > nT ? add(p, mul([noise3(p[0], p[1], 3), 0, noise3(7, p[1], p[2])], 0.05 * H * (bend - 0.5))) : p));
  const minR = kind === 'dead' ? 0 : rt * (low ? 0.2 : 0.115),
    chains: Chain[] = [],
    det = o.detail ?? 1;
  for (let i = 0; i < n; i++) {
    const p0 = par[i];
    if (i > 0 && main[p0] === i) continue;
    // galho novo a partir daqui
    const p: V3[] = [],
      r: number[] = [];
    if (i > 0) {
      const dp = norm(sub(pos[p0], pos[Math.max(0, par[p0])])),
        l = dist(pos[i], pos[p0]);
      p.push(pos[p0], mix(mix(pos[p0], pos[i], 0.32), mad(pos[p0], dp, l * 0.32), 0.45));
      r.push(rad(i) * 1.12, rad(i) * 1.04);
    }
    for (let q = i; q >= 0; q = main[q]) {
      if (rad(q) < minR && p.length > 1) break;
      p.push(pos[q]);
      r.push(rad(q));
    }
    if (Math.max(...r) < minR * 1.02 || p.length < 2) continue;
    r[r.length - 1] *= 0.55;
    chains.push({ ...resample(p, r, 3.2 / det, 0.012 * H), root: i === 0 && kind !== 'bush' });
  }
  const out: LeafSet[] = [];
  if (low) {
    if (kind !== 'dead')
      for (let v = 0; v < 3; v++) {
        const L = clumps.filter((_, i) => i % 3 === v),
          at: number[] = [];
        for (const { c, r } of L) {
          const a = R.range(0, TAU),
            s = r * 1.55 * (o.leafSize ?? 1);
          push(at, fromFrame([Math.cos(a) * s, 0, -Math.sin(a) * s], [0, s * 0.86, 0], [Math.sin(a) * s, 0, Math.cos(a) * s], c));
        }
        if (L.length) out.push({ mesh: blob(v + (o.seed ?? 1) * 3), at: Float32Array.from(at), role: 'blob' });
      }
  } else if (kind !== 'dead') {
    const weep = K.droop >= 1,
      sets: number[][] = [[], [], []];
    let i = 0;
    for (const [id, t] of leafOf) {
      const v = i++ % 3,
        dir = norm(sub(pos[id], pos[par[id]])),
        g = norm(add(add(mul(dir, 0.45), mul(t.out, 0.3)), add(mul(R.sphere(), 0.45), [0, weep ? -1.6 : 0.12 - 1.1 * K.droop, 0])));
      push(sets[v], aim(TILT[v], t.out, g, pos[id], size * R.range(0.82, 1.18), weep ? 0.12 : 0.46));
    }
    sets.forEach((s, v) => {
      if (!s.length) return;
      const m = weep
        ? card(0.62, 1.9, { nx: 1, ny: 3, bend: 22, normal: TILT[v], puff: 0.2 })
        : card(1, 1, { nx: 2, ny: 2, bend: 26, fold: -9, normal: TILT[v], puff: 0.4 });
      out.push({ mesh: m, at: Float32Array.from(s), role: 'leaf' });
    });
  }
  return {
    wood: wood(chains, { seed: o.seed, sides: det * (low ? 0.6 : 1), roots: o.roots ?? K.roots, flare: 0.3 }),
    leaves: out,
    kind,
    height: H,
    width: W,
    trunk: rt,
  };
}
/** bloco facetado de folhagem */
function blob(seed: number): Mesh {
  const m = icosphere(1, 2),
    P = m.P.slice();
  for (let i = 0; i < P.length; i += 3) {
    const k = 1 + 0.26 * fbm(P[i] * 1.6 + seed * 5.1, P[i + 1] * 1.6, P[i + 2] * 1.6, 2);
    for (let c = 0; c < 3; c++) P[i + c] *= k;
    if (P[i + 1] < -0.45) P[i + 1] = -0.45 + (P[i + 1] + 0.45) * 0.35;
  }
  const q = m.share({ P });
  q.smooth = 12;
  return q;
}

function conifer(o: TreeOpts, kind: 'pine' | 'spruce' | 'cypress'): TreeParts {
  const D = { pine: [11, 4.6, 0.19, 0.2], spruce: [10, 5, 0.17, 0.05], cypress: [9, 1.9, 0.15, 0.04] }[kind],
    R = new Rng((o.seed ?? 1) * 7919 + kind.length * 31),
    H = o.height ?? D[0],
    f = H / D[0],
    W = o.width ?? D[1] * f,
    rt = o.trunk ?? D[2] * f,
    base = (o.base ?? D[3]) * H,
    bend = o.bend ?? 0.15,
    det = o.detail ?? 1,
    low = o.style === 'lowpoly',
    a0 = R.range(0, TAU),
    axis = (y: number): V3 => {
      const t = y / H;
      return [bend * 0.05 * H * Math.sin(t * 3 + a0) * t, y, bend * 0.05 * H * Math.cos(t * 4 + a0) * t];
    },
    tr: V3[] = [],
    rr: number[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    tr.push(axis(t * H * 0.97));
    rr.push(rt * Math.pow(1 - t, 0.85) + 0.006 * H * 0.3);
  }
  const chains: Chain[] = [{ ...resample(tr, rr, 3.4 / det, 0.03 * H), root: true }],
    top = H * 0.965;
  if (low) {
    // saias facetadas, uma por andar
    const L: LeafSet[] = [],
      n = kind === 'cypress' ? 4 : 5;
    for (let v = 0; v < 2; v++) {
      const at: number[] = [];
      for (let i = v; i < n; i += 2) {
        const t = i / n,
          y = lerp(base, H, t),
          h = ((H - base) / n) * 1.75,
          r = (W / 2) * Math.pow(1 - t, kind === 'cypress' ? 0.4 : 0.85) * R.range(0.94, 1.06),
          a = R.range(0, TAU),
          p = axis(y);
        push(at, fromFrame([Math.cos(a) * r, 0, -Math.sin(a) * r], [0, Math.min(h, H - y), 0], [Math.sin(a) * r, 0, Math.cos(a) * r], p));
      }
      L.push({ mesh: skirt(v + (o.seed ?? 1)), at: Float32Array.from(at), role: 'blob' });
    }
    return { wood: wood(chains, { seed: o.seed, sides: det * 0.6, roots: 0.3 }), leaves: L, kind, height: H, width: W, trunk: rt };
  }
  const A: number[] = [],
    B: number[] = [],
    T: number[] = [],
    leaves = o.leaves ?? 1,
    ls = o.leafSize ?? 1;
  let y = base,
    k = 0;
  while (y < top - 0.02 * H) {
    const t = (y - base) / (H - base),
      n = Math.max(3, Math.round((kind === 'pine' ? 5 : 6) * (1 - 0.3 * t))),
      gap = kind === 'pine' ? lerp(0.075, 0.034, t) : kind === 'spruce' ? lerp(0.05, 0.026, t) : 0.042;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + k * 1.13 + R.range(-0.28, 0.28),
        yy = y + R.range(-0.3, 0.3) * gap * H,
        prof =
          kind === 'pine'
            ? Math.pow(1 - t, 0.62) * Math.min(1, 0.62 + 1.6 * t)
            : kind === 'spruce'
              ? Math.pow(1 - t, 0.9)
              : Math.pow(1 - t, 0.45) * Math.min(1, 0.6 + 2.5 * t),
        L = Math.max(0.05 * H * (kind === 'cypress' ? 0.5 : 1), (W / 2) * prof * R.range(0.8, 1.12)) * (kind === 'cypress' ? 1.35 : 1),
        el =
          (kind === 'pine' ? lerp(4, 46, t) : kind === 'spruce' ? lerp(-16, 40, Math.pow(t, 1.4)) : lerp(58, 74, t)) * DEG +
          R.range(-0.1, 0.1),
        d: V3 = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)],
        p = axis(yy),
        side = norm(cross(d, [0, 1, 0])),
        up = norm(cross(side, d));
      if (kind !== 'cypress' && L > 0.07 * H)
        chains.push(
          resample(
            [p, mad(mad(p, d, L * 0.4), [0, -1, 0], L * 0.02), mad(mad(p, d, L * 0.82), [0, -1, 0], L * 0.09)],
            [rt * 0.22 * (1 - 0.6 * t), rt * 0.15 * (1 - 0.6 * t), rt * 0.05],
            5 / det,
            0.03 * H,
          ),
        );
      // ramo principal deitado e dois laterais
      const one = (S: number[], q: V3, dir: V3, roll: number, s: number) => {
        const sd = norm(cross(dir, up)),
          nz = rotateAround(norm(cross(sd, dir)), dir, roll),
          xx = cross(dir, nz);
        push(S, fromFrame(mul(xx, s), mul(dir, s), mul(nz, s), q));
      };
      one(A, mad(p, d, L * 0.06), d, R.range(-0.3, 0.3), L * 1.02 * ls);
      const m = leaves >= 0.75 ? 2 : 1;
      for (let j = 0; j < m; j++) {
        const s = j ? 1 : -1,
          b = rotateAround(d, up, s * R.range(28, 48) * DEG);
        one(B, mad(p, d, L * R.range(0.18, 0.42)), norm(add(b, [0, R.range(-0.12, 0.2), 0])), s * R.range(0.1, 0.7), L * 0.72 * ls);
      }
      if (leaves > 1.3 || kind === 'cypress') one(B, mad(p, d, L * 0.1), norm(add(d, [0, 0.35, 0])), R.range(-1.2, 1.2), L * 0.85 * ls);
    }
    y += (gap * H) / Math.max(0.5, Math.min(1.5, Math.sqrt(leaves)));
    k++;
  }
  // ponteira
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI + a0,
      s = 0.13 * H,
      p = axis(H - s * 0.98);
    push(T, fromFrame([Math.cos(a) * s, 0, -Math.sin(a) * s], [0, s, 0], [Math.sin(a) * s, 0, Math.cos(a) * s], p));
  }
  const nrm: V3 = kind === 'cypress' ? [0, 0.25, 0.97] : [0, 0.42, 0.91],
    leaf: LeafSet[] = [
      {
        mesh: card(0.66, 1, {
          nx: 2,
          ny: 3,
          bend: kind === 'cypress' ? -10 : kind === 'pine' ? 10 : 26,
          fold: kind === 'cypress' ? 0 : -14,
          normal: nrm,
          puff: 0.45,
        }),
        at: Float32Array.from(A),
        role: 'leaf',
      },
      {
        mesh: card(0.6, 1, { nx: 1, ny: 2, bend: kind === 'pine' ? 6 : 18, normal: nrm, puff: 0.5 }),
        at: Float32Array.from(B),
        role: 'leaf',
      },
      { mesh: card(0.42, 1, { nx: 1, ny: 1, normal: [0, 0.6, 0.8], puff: 0.6 }), at: Float32Array.from(T), role: 'top' },
    ];
  return {
    wood: wood(chains, { seed: o.seed, sides: det, roots: o.roots ?? 0.35, flare: 0.25 }),
    leaves: leaf,
    kind,
    height: H,
    width: W,
    trunk: rt,
  };
}
/** andar facetado de pinheiro */
function skirt(seed: number): Mesh {
  const n = 11,
    P: number[] = [0, 1, 0],
    F: number[][] = [],
    R = new Rng(seed * 17);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + R.range(-0.12, 0.12),
      r = i % 2 ? R.range(0.74, 0.86) : R.range(0.95, 1.06);
    P.push(Math.cos(a) * r, i % 2 ? 0.1 : -0.04, Math.sin(a) * r);
  }
  P.push(0, 0.2, 0);
  for (let i = 0; i < n; i++) {
    const a = 1 + i,
      b = 1 + ((i + 1) % n);
    F.push([0, b, a], [n + 1, a, b]);
  }
  const m = Mesh.from(P, F);
  m.smooth = 10;
  return m;
}

function palm(o: TreeOpts): TreeParts {
  const R = new Rng((o.seed ?? 1) * 7919 + 5),
    H = o.height ?? 7,
    f = H / 7,
    W = o.width ?? 6 * f,
    rt = o.trunk ?? 0.15 * f,
    bend = o.bend ?? 0.5,
    det = o.detail ?? 1,
    a0 = R.range(0, TAU),
    L = W / 2,
    hT = H - L * 0.35,
    lean = bend * 0.24 * H,
    tr: V3[] = [],
    rr: number[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10,
      q = lean * Math.pow(t, 1.8);
    tr.push([Math.cos(a0) * q, t * hT, Math.sin(a0) * q]);
    rr.push(rt * (1.25 - 0.55 * Math.pow(t, 0.5)) * (1 + 0.5 * Math.exp(-t * 14)));
  }
  const c = resample(tr, rr, 1, 0.05 * f),
    // anéis das folhas antigas
    ring = c.r.map((r, i) => r * (1 + 0.07 * (i % 2)));
  const tip = tr[10],
    sets: number[][] = [[], [], []],
    n = Math.max(6, Math.round(21 * (o.leaves ?? 1)));
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1),
      a = i * 2.39996 + a0,
      el = lerp(78, -22, Math.pow(t, 0.8)) * DEG + R.range(-0.09, 0.09),
      d: V3 = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)],
      side: V3 = [-Math.sin(a), 0, Math.cos(a)],
      up = norm(cross(d, side)),
      v = t < 0.3 ? 0 : t < 0.72 ? 1 : 2,
      s = L * 1.12 * R.range(0.88, 1.08) * (o.leafSize ?? 1),
      roll = R.range(-0.25, 0.25),
      z = rotateAround(up[1] < 0 ? mul(up, -1) : up, d, roll),
      x = cross(d, z);
    push(sets[v], fromFrame(mul(x, s), mul(d, s), mul(z, s), mad(tip, d, rt * 0.3)));
  }
  const bends = [58, 82, 66];
  return {
    wood: wood([{ p: c.p, r: ring, root: true }], { seed: o.seed, sides: det * 0.8, roots: o.roots ?? 0.12, flare: 0.25, rough: 0.04 }),
    leaves: sets
      .map((s, v) => ({
        mesh: card(0.4, 1, { nx: 2, ny: 7, bend: bends[v], fold: 24, normal: [0, 0.25, 0.97], puff: 0.3 }),
        at: Float32Array.from(s),
        role: 'leaf' as const,
      }))
      .filter((s) => s.at.length),
    kind: 'palm',
    height: H,
    width: W,
    trunk: rt,
  };
}

/* ---------- rochas ---------- */
export interface RockOpts {
  /** metros: maior lado, ou [x,y,z] */ size?: number | V3;
  seed?: number;
  /** boulder (arredondada), sharp (quebrada), slab (laje), cliff (paredão), pebble (seixo) */ kind?:
    'boulder' | 'sharp' | 'slab' | 'cliff' | 'pebble';
  /** 1 = normal; 0.3 para fundo */ detail?: number;
  /** relevo fino 0..1 */ rough?: number;
}
/** Rocha: sólido cortado por planos sorteados, com quinas gastas e relevo. Assenta em y = 0, com um pouco enterrado. */
export function rock(o: RockOpts = {}): Mesh {
  const kind = o.kind ?? 'boulder',
    K = {
      boulder: { cuts: 15, soft: 0.075, rel: 0.05, sc: [1, 0.74, 0.86] },
      sharp: { cuts: 13, soft: 0.02, rel: 0.035, sc: [1, 0.86, 0.8] },
      slab: { cuts: 12, soft: 0.03, rel: 0.03, sc: [1, 0.3, 0.78] },
      cliff: { cuts: 17, soft: 0.022, rel: 0.06, sc: [1, 1.25, 0.66] },
      pebble: { cuts: 6, soft: 0.22, rel: 0.015, sc: [1, 0.6, 0.8] },
    }[kind];
  if (!K) throw new Error(`rock(): kind "${kind}" não existe. Use: boulder, sharp, slab, cliff, pebble.`);
  const R = new Rng((o.seed ?? 1) * 104729 + kind.length),
    s: V3 = Array.isArray(o.size) ? o.size : (mul(K.sc as V3, o.size ?? 1) as V3),
    pl: { n: V3; h: number }[] = [];
  for (let i = 0; i < K.cuts; i++) {
    let n = R.sphere();
    if (kind === 'slab' && i < 4) n = norm([n[0] * 0.12, i % 2 ? 1 : -1, n[2] * 0.12]);
    if (kind === 'cliff') n = norm([n[0], n[1] * 0.35, n[2]]);
    pl.push({ n, h: 0.5 * R.range(0.66, 0.98) });
  }
  const sub = Math.max(2, Math.min(6, Math.round(4.3 + Math.log2(o.detail ?? 1)))),
    m = icosphere(1, sub),
    P = m.P.slice(),
    e = Math.max(0.012, K.soft),
    sd = (o.seed ?? 1) * 13.7,
    rel = K.rel * (o.rough ?? 0.6) * 1.7;
  for (let i = 0; i < P.length; i += 3) {
    const d: V3 = [P[i], P[i + 1], P[i + 2]];
    // mínimo suave das distâncias aos planos
    let q = Math.exp(-0.62 / e);
    for (const { n, h } of pl) {
      const c = dot(d, n);
      if (c > 0.05) q += Math.exp(-(h / c) / e);
    }
    let r = -e * Math.log(q);
    r *= 1 + rel * fbm(d[0] * 2.6 + sd, d[1] * 2.6, d[2] * 2.6, 4);
    if (kind === 'cliff') {
      // camadas que avançam e recuam, cortadas por fendas em pé
      const l = d[1] * r * (s[1] / s[0]) * 7.5 + 0.7 * noise3(d[0] * 2, sd, d[2] * 2) + sd,
        k = Math.floor(l),
        t = clamp((l - k) / 0.22, 0, 1),
        h = (q: number) => noise3(q * 7.31, sd, 0.5) + 0.7 * noise3(d[0] * 1.7, q * 3.1, d[2] * 1.7 + sd),
        v = voronoi(d[0] * 2.3 + sd, 0.4 * k, d[2] * 2.3, 0.9);
      r *=
        1 +
        0.12 * lerp(h(k - 1), h(k), t * t * (3 - 2 * t)) * (1 - Math.abs(d[1]) ** 3) -
        0.1 * (1 - clamp(v.edge / 0.16, 0, 1)) * (1 - d[1] * d[1]);
    } else if (kind === 'slab') r *= 1 + 0.028 * Math.sin(d[1] * r * (s[1] / s[0]) * 26 + 2.2 * noise3(d[0] * 2, sd, d[2] * 2));
    P[i] = d[0] * r;
    P[i + 1] = d[1] * r;
    P[i + 2] = d[2] * r;
  }
  // encaixa no tamanho pedido e enterra um pouco
  const lo = [9, 9, 9],
    hi = [-9, -9, -9];
  for (let i = 0; i < P.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3], P[i]);
    hi[i % 3] = Math.max(hi[i % 3], P[i]);
  }
  const cut = kind === 'pebble' ? 0.06 : kind === 'cliff' ? 0.3 : 0.2;
  for (let i = 0; i < P.length; i++) {
    const k = i % 3;
    if (k !== 1) P[i] = ((P[i] - (lo[k] + hi[k]) / 2) / (hi[k] - lo[k])) * s[k];
    else {
      // base plana: a rocha sai do chão em vez de equilibrar numa ponta
      const t = (P[i] - lo[1]) / (hi[1] - lo[1]);
      P[i] = (((t < cut ? cut - 0.12 * cut * (1 - t / cut) : t) - cut) / (1 - cut)) * s[1] - 0.04 * s[1];
    }
  }
  const g = m.share({ P });
  g.smooth = kind === 'sharp' || kind === 'cliff' || kind === 'slab' ? 38 : 75;
  return g;
}
