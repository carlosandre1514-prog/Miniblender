/**
 * Peças prontas de criatura: chifre, galhada, presa, garra, casco, espinho, orelha de bicho, barbatana e asa. Cada uma nasce na
 * origem, do lado esquerdo do corpo (x para fora, y para cima, z para a frente), em metros; a do outro lado é mirrorX. O atributo `t`
 * vai de 0 na raiz a 1 na ponta, `arc` é a distância da raiz em metros e `ca`, `sa` dizem o lado em volta do eixo: é por eles que o
 * material de chifre e garra (keratin) se guia.
 */
import { Curve } from './curve.ts';
import {
  type V2,
  type V3,
  add,
  clamp,
  cross,
  DEG,
  dot,
  len,
  lerp,
  mad,
  mix,
  mul,
  norm,
  rotateAround,
  smoothstep,
  sub,
  TAU,
} from './math.ts';
import { join, type Mesh } from './mesh.ts';
import { fbm } from './noise.ts';
import { solidify } from './ops.ts';
import { gridSurface, weldRows } from './surface.ts';

const S = smoothstep,
  /** janela suave em volta de c, com meia largura w */ hump = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));

export interface Grow {
  /** comprimento, em metros */ len: number;
  /** para onde sai */ dir: V3;
  /** giro ao longo do comprimento, em graus em volta de x, y e z: total, ou por trecho em função de t */ turn?: V3 | ((t: number) => V3);
  /** passos cada vez menores: 0 iguais, 0.8 bem menores na ponta (fecha a espiral) */ shrink?: number;
}
/** eixo que sai numa direção e vai virando aos poucos: chifre, cauda, garra, tentáculo */
export function grow(g: Grow, n = 48): V3[] {
  const w = Array.from({ length: n }, (_, i) => 1 - (g.shrink ?? 0) * ((i + 0.5) / n)),
    sum = w.reduce((a, b) => a + b, 0),
    out: V3[] = [[0, 0, 0]];
  let d = norm(g.dir);
  for (let i = 0; i < n; i++) {
    const k = typeof g.turn === 'function' ? g.turn((i + 0.5) / n) : (g.turn ?? [0, 0, 0]),
      a = (len(k) * DEG) / n;
    if (a) d = norm(rotateAround(d, k, a));
    out.push(mad(out[i], d, (g.len * w[i]) / sum));
  }
  return out;
}

export interface TaperOpts {
  /** raio na raiz */ r: number;
  /** perfil: 1 = cone reto, menor = cheio até perto da ponta, maior = afina logo */ power?: number;
  /** raio da ponta, em fração do da raiz (padrão 0: ponta viva) */ tip?: number;
  /** forma do corte: multiplica o raio conforme o ângulo a (0 = lado de `up`), o avanço t e a distância arc */
  section?: (a: number, t: number, arc: number) => number;
  /** lado do ângulo zero, na raiz */ up?: V3;
  sides?: number;
  steps?: number;
  smooth?: number;
}
/** sólido que afina ao longo de um eixo e fecha nas duas pontas */
export function taper(path: Curve | V3[], o: TaperOpts): Mesh {
  const c = path instanceof Curve ? path : new Curve(path),
    n = o.sides ?? 20,
    K = o.steps ?? 28,
    e = o.power ?? 1,
    tip = o.tip ?? 0,
    L = c.length,
    // linhas mais juntas perto da ponta, onde o perfil curva mais
    ts = Array.from({ length: K + 1 }, (_, i) => 1 - (1 - i / K) ** (e < 1 ? 1.7 : 1.15)),
    F = c.frames(ts, o.up),
    r = (t: number) => o.r * (tip + (1 - tip) * Math.max(0, 1 - t) ** e);
  const m = gridSurface(
    n,
    K + 2,
    (i, j) => {
      if (j === 0) return F[0].p;
      if (j > K + 1) return F[K].p;
      const f = F[j - 1],
        a = ((i % n) * TAU) / n,
        t = ts[j - 1],
        q = r(t) * (o.section?.(a, t, t * L) ?? 1);
      return add(f.p, add(mul(f.n, Math.cos(a) * q), mul(f.b, Math.sin(a) * q)));
    },
    { wrapU: true },
  );
  const T = new Float32Array(m.nV),
    A = new Float32Array(m.nV),
    X = new Float32Array(m.nV),
    Y = new Float32Array(m.nV);
  for (let v = 0; v < m.nV; v++) {
    const t = ts[clamp(Math.floor(v / n) - 1, 0, K)],
      a = ((v % n) * TAU) / n;
    T[v] = t;
    A[v] = t * L;
    X[v] = Math.cos(a);
    Y[v] = Math.sin(a);
  }
  m.attrs = { t: { size: 1, data: T }, arc: { size: 1, data: A }, ca: { size: 1, data: X }, sa: { size: 1, data: Y } };
  const w = weldRows(m, 1e-6);
  w.smooth = o.smooth ?? 70;
  return w;
}

/* ---------- chifres ---------- */
export const HORNS = ['oni', 'demon', 'bull', 'ram', 'goat', 'spear', 'stub', 'antler'] as const;
export type HornKind = (typeof HORNS)[number];
export interface HornOpts {
  kind?: HornKind;
  /** tamanho, 1 = normal para a cabeça de uma pessoa */ size?: number;
  /** grossura, 1 = normal */ thick?: number;
  /** quanto enrola, 1 = normal */ curl?: number;
  /** relevo dos anéis, 0 a 2 */ rings?: number;
  seed?: number;
}
interface HornSpec extends Grow {
  r: number;
  power: number;
  /** anéis: quantos por metro e a altura deles */ rings: [number, number];
  /** corte: 1 = redondo; quina na frente e lado achatado */ edge?: number;
  flat?: number;
  /** estrias ao comprido */ grain?: number;
  /** estria que dá a volta, como a do narval */ screw?: number;
}
const HORN: Record<Exclude<HornKind, 'antler'>, HornSpec> = {
  oni: { len: 0.17, dir: [0.34, 0.86, 0.42], turn: [-46, 0, 22], r: 0.027, power: 0.92, rings: [95, 0.035], grain: 0.03 },
  demon: {
    len: 0.36,
    dir: [0.5, 0.75, 0.25],
    turn: (t) => (t < 0.55 ? [-150, 0, -30] : [170, 0, 75]),
    r: 0.026,
    power: 0.86,
    rings: [70, 0.05],
    edge: 0.16,
    grain: 0.03,
  },
  bull: {
    len: 0.36,
    dir: [1, 0.1, 0.12],
    turn: (t) => [0, -46, 40 + 95 * t],
    r: 0.031,
    power: 0.8,
    rings: [60, 0.012],
    grain: 0.012,
  },
  ram: {
    len: 0.74,
    dir: [0.42, 0.62, -0.66],
    turn: [-505, -26, 0],
    shrink: 0.74,
    r: 0.037,
    power: 0.72,
    rings: [62, 0.085],
    edge: 0.18,
    flat: 0.86,
    grain: 0.02,
  },
  goat: {
    len: 0.44,
    dir: [0.2, 0.95, 0.2],
    turn: [-128, 0, -14],
    r: 0.024,
    power: 0.85,
    rings: [54, 0.1],
    edge: 0.2,
    flat: 0.82,
    grain: 0.02,
  },
  spear: { len: 0.34, dir: [0, 0.8, 0.6], turn: [-8, 0, 0], r: 0.021, power: 0.95, rings: [0, 0], screw: 0.09 },
  stub: { len: 0.055, dir: [0.25, 0.9, 0.35], turn: [-20, 0, 0], r: 0.018, power: 0.7, rings: [120, 0.04], grain: 0.02 },
};
/** eixo de um chifre, para saber onde ele passa sem fazer a malha */
export function hornPath(o: HornOpts = {}): V3[] {
  const kind = o.kind ?? 'oni';
  if (!(HORNS as readonly string[]).includes(kind)) throw new Error(`chifre: não existe o tipo "${kind}". Use: ${HORNS.join(', ')}.`);
  const k = o.curl ?? 1,
    s = o.size ?? 1,
    h: Grow =
      kind === 'antler' ? { len: 0.56, dir: [0.62, 0.72, -0.3], turn: (t) => (t < 0.4 ? [-20, 0, -10] : [95, -30, 70]) } : HORN[kind],
    turn = h.turn ?? [0, 0, 0];
  return grow({ ...h, len: h.len * s, turn: typeof turn === 'function' ? (t) => mul(turn(t), k) : mul(turn, k) }, 64);
}
/** chifre do lado esquerdo, com a raiz na origem */
export function horn(o: HornOpts = {}): Mesh {
  const kind = o.kind ?? 'oni',
    s = o.size ?? 1,
    g = o.thick ?? 1,
    path = hornPath(o),
    z = o.seed ?? 3;
  if (kind === 'antler') return antler(path, s, g, z);
  const h = HORN[kind],
    ring = h.rings[1] * (o.rings ?? 1),
    r = h.r * g * Math.sqrt(s),
    n = Math.round((h.rings[0] * h.len * s) / Math.sqrt(s)),
    N = ring > 0.02 ? Math.min(150, Math.max(36, n * 6)) : 44;
  return taper(path, {
    r,
    power: h.power,
    sides: 28,
    steps: N,
    up: [0, 0, 1],
    section: (a, t, arc) => {
      const c = Math.cos(a),
        q = Math.sin(a),
        // quina de frente e lados achatados, como no carneiro e no bode
        shape = 1 + (h.edge ?? 0) * (Math.max(0, c) ** 3 - 0.35) - (1 - (h.flat ?? 1)) * q * q,
        // cada anel sobe devagar e cai de uma vez, e some perto da ponta
        f = (n * t ** 0.86 + 0.12 * c + 0.18 * fbm(c * 0.7 + z, t * 9, q * 0.7)) % 1,
        fade = S(1, 0.62, t) * S(-0.02, 0.05, t),
        bump = n ? ring * fade * (S(0, 0.7, f) * S(1, 0.86, f) - 0.45) * (0.7 + 0.3 * c) : 0,
        lines = (h.grain ?? 0) * S(1, 0.7, t) * fbm(c * 5 + z, arc * 14, q * 5),
        coil = h.screw ? h.screw * S(1, 0.85, t) * Math.cos(2 * a + arc * 150) : 0;
      return shape + bump + lines + coil + 0.03 * fbm(t * 5, z, c * 0.5);
    },
  });
}
/** galhada: um ramo grande e pontas que saem dele */
function antler(path: V3[], s: number, g: number, seed: number): Mesh {
  const c = new Curve(path),
    r = 0.024 * g * Math.sqrt(s),
    bark = (z: number) => (a: number, t: number, arc: number) =>
      1 + 0.09 * S(1, 0.5, t) * fbm(Math.cos(a) * 3 + z, arc * 34, Math.sin(a) * 3) + 0.28 * hump(arc, 0.006, 0.007) * (z === seed ? 1 : 0),
    out = [taper(c, { r, power: 0.62, sides: 18, steps: 46, up: [0, 0, 1], section: bark(seed) })];
  (
    [
      [0.07, 0.3, [0.15, 0.25, 1], [-75, 0, 0]],
      [0.33, 0.36, [0.1, 0.55, 0.9], [-60, 0, 10]],
      [0.55, 0.38, [0.3, 1, 0.35], [-25, 0, 20]],
      [0.76, 0.27, [0.2, 1, -0.25], [15, 0, 15]],
    ] as [number, number, V3, V3][]
  ).forEach(([t, l, dir, turn], i) => {
    const p = c.at(t),
      q = r * (1 - t) ** 0.62;
    out.push(
      taper(
        grow({ len: l * 0.56 * s, dir, turn }, 24).map((v) => add(p, v)),
        { r: q * 0.9, power: 0.6, sides: 14, steps: 22, up: [1, 0, 0], section: bark(seed + i + 1) },
      ),
    );
  });
  return join(out);
}

/* ---------- presas, garras, espinhos e cascos ---------- */
/** presa ou dente: sai por dir e curva; r é o raio na raiz, e o corte é um pouco achatado dos lados */
export const tusk = (o: {
  len: number;
  r: number;
  dir?: V3;
  turn?: V3;
  power?: number;
  flat?: number;
  steps?: number;
  sides?: number;
}): Mesh =>
  taper(grow({ len: o.len, dir: o.dir ?? [0.15, 1, 0.35], turn: o.turn ?? [-60, 0, 0] }, 24), {
    r: o.r,
    power: o.power ?? 0.62,
    sides: o.sides ?? 16,
    steps: o.steps ?? 20,
    up: [0, 0, 1],
    section: (a, t) => 1 - (1 - (o.flat ?? 0.86)) * Math.sin(a) ** 2 + 0.02 * fbm(Math.cos(a) * 2, t * 8, Math.sin(a) * 2),
  });
/** espinho: osso, pedra ou couro duro; sobe no eixo y e tomba para trás */
export const spike = (o: { len: number; r: number; bend?: number; flat?: number; sides?: number }): Mesh =>
  taper(grow({ len: o.len, dir: [0, 1, 0], turn: [-(o.bend ?? 30), 0, 0] }, 16), {
    r: o.r,
    power: 0.9,
    sides: o.sides ?? 12,
    steps: 12,
    up: [0, 0, 1],
    section: (a, t) => 1 - (1 - (o.flat ?? 0.7)) * Math.sin(a) ** 2 + 0.05 * S(1, 0.4, t) * Math.cos(a * 6),
  });
/** garra: cresce para +z com as costas em +y e o gancho para baixo; o corte é de lâmina, gordo em cima */
export const claw = (o: { len: number; r: number; hook?: number; sides?: number; steps?: number }): Mesh =>
  taper(grow({ len: o.len, dir: [0, 0.3, 1], turn: [70 * (o.hook ?? 1), 0, 0] }, 24), {
    r: o.r,
    power: 0.78,
    sides: o.sides ?? 14,
    steps: o.steps ?? 16,
    up: [0, 1, 0],
    section: (a, t) => {
      const c = Math.cos(a),
        q = Math.abs(Math.sin(a));
      return (c > 0 ? 1 : lerp(1, 0.74, c * c)) * (1 - 0.3 * q * q) * (1 + 0.03 * S(1, 0.5, t) * Math.cos(9 * a));
    },
  });
/** casco: a sola fica em y = 0 e a ponta aponta para +z; o topo entra na perna. w = largura da sola */
export function hoof(o: { w?: number; h?: number; cloven?: boolean } = {}): Mesh {
  const w = o.w ?? 0.1,
    h = o.h ?? w * 0.85,
    split = o.cloven !== false,
    n = 32,
    // meio casco (um dedo) ou o casco inteiro, visto de cima: ponta na frente, reto atrás
    ring = (k: number, y: number, side: number): V3[] =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * TAU,
          c = Math.cos(a),
          q = Math.sin(a),
          back = -0.3 * h * (y / h);
        if (!split) return [0.5 * w * k * q, y, 0.58 * w * k * (c > 0 ? c : 0.82 * c) + back];
        // o lado de dentro é quase reto, e a ponta fecha para o meio
        const x = q > 0 ? 0.44 * q : 0.1 * q;
        return [
          side * w * (0.045 + 0.02 * Math.max(0, c) + k * (0.07 + x * (1 - 0.3 * Math.max(0, c)))),
          y,
          w * k * 0.62 * (c > 0 ? c : 0.8 * c) + back,
        ];
      }),
    one = (side: number): Mesh => {
      const L: [number, number][] = [
          [0.9, 0],
          [1, 0.03],
          [0.985, 0.12],
          [0.93, 0.35],
          [0.87, 0.6],
          [0.82, 0.82],
          [0.85, 0.9],
          [0.8, 1],
          [0.55, 1.12],
        ],
        R = L.map(([k, y]) => ring(k, y * h, side)),
        mid = (q: V3[]) =>
          mul(
            q.reduce((s, p) => add(s, p), [0, 0, 0] as V3),
            1 / n,
          ),
        lo = mid(R[0]),
        hi = mid(R[R.length - 1]);
      const m = gridSurface(n, L.length + 1, (i, j) => (j === 0 ? lo : j > L.length ? hi : R[j - 1][i % n]), {
        wrapU: true,
        flip: side < 0,
      });
      m.attrs = {
        t: { size: 1, data: Float32Array.from({ length: m.nV }, (_, v) => clamp(1 - m.P[3 * v + 1] / h)) },
        arc: { size: 1, data: Float32Array.from({ length: m.nV }, (_, v) => h - m.P[3 * v + 1]) },
      };
      const r = weldRows(m, 1e-6);
      r.smooth = 50;
      return r;
    };
  return split ? join([one(1), one(-1)]) : one(1);
}

/* ---------- orelhas ---------- */
export const EARS = ['wolf', 'bull', 'goat', 'cat', 'bat'] as const;
export type EarKind = (typeof EARS)[number];
/** comprimento, largura, quanto a concha fecha, para onde sai e quanto a ponta vira */
const EAR: Record<EarKind, { len: number; wide: number; cup: number; dir: V3; turn: V3; full: number; face: V3 }> = {
  wolf: { len: 0.125, wide: 0.076, cup: 1.05, dir: [0.32, 1, -0.1], turn: [16, 0, 14], full: 0.3, face: [0.45, 0, 1] },
  cat: { len: 0.085, wide: 0.078, cup: 0.9, dir: [0.4, 1, 0], turn: [10, 0, 10], full: 0.18, face: [0.35, 0, 1] },
  bat: { len: 0.19, wide: 0.1, cup: 1.1, dir: [0.55, 1, -0.1], turn: [0, 0, 20], full: 0.4, face: [0.5, 0, 1] },
  bull: { len: 0.15, wide: 0.07, cup: 1.5, dir: [1, -0.05, -0.15], turn: [0, 0, -35], full: 0.45, face: [0.15, -0.35, 1] },
  goat: { len: 0.2, wide: 0.066, cup: 1.7, dir: [0.85, -0.4, 0], turn: [0, 0, -40], full: 0.5, face: [0.1, 0.1, 1] },
};
/** orelha de bicho, do lado esquerdo: concha aberta para a frente, com a raiz na origem (grupo "dentro" = o lado de dentro) */
export function beastEar(o: { kind?: EarKind; size?: number; droop?: number } = {}): Mesh {
  const kind = o.kind ?? 'wolf',
    e = EAR[kind];
  if (!e) throw new Error(`orelha: não existe o tipo "${kind}". Use: ${EARS.join(', ')}.`);
  const s = o.size ?? 1,
    c = new Curve(grow({ len: e.len * s, dir: e.dir, turn: add(e.turn, [0, 0, -(o.droop ?? 0)]) }, 24)),
    nu = 18,
    nv = 20,
    ts = Array.from({ length: nv + 1 }, (_, j) => j / nv),
    F = c.frames(ts, norm(e.face)),
    half = (t: number) =>
      0.5 * e.wide * s * (t < e.full ? lerp(0.62, 1, S(0, e.full, t)) : Math.max(0, 1 - ((t - e.full) / (1 - e.full)) ** 1.7) ** 0.86);
  const m = gridSurface(
    nu,
    nv,
    (i, j) => {
      const u = (2 * i) / nu - 1,
        t = ts[j],
        f = F[j],
        // perto da raiz a concha quase fecha num tubo; na ponta ela abre
        open = e.cup * lerp(1.75, 0.55, S(0, 0.75, t)),
        a = u * open,
        R = half(t) / Math.max(0.6, Math.sin(Math.min(open, Math.PI / 2))),
        x = R * Math.sin(a),
        z = R * (1 - Math.cos(a)) - 0.25 * half(t);
      return add(f.p, add(mul(f.b, x), mul(f.n, z)));
    },
    { group: 'fora' },
  );
  const T = new Float32Array(m.nV);
  for (let v = 0; v < m.nV; v++) T[v] = ts[Math.floor(v / (nu + 1))];
  m.attrs = { t: { size: 1, data: T } };
  const w = solidify(weldRows(m, 1e-6), 0.0042 * Math.sqrt(s), { offset: 0 }),
    N = w.faceNormals(),
    G = w.G.slice();
  // o lado de dentro é o que olha para a frente da concha
  for (let f = 0; f < w.nF; f++) {
    const p = w.faceCenter(f),
      k = clamp(Math.round(c.closest(p).t * nv), 0, nv),
      n: V3 = [N[4 * f], N[4 * f + 1], N[4 * f + 2]],
      side = dot(n, F[k].n);
    G[f] = side > 0.05 ? 1 : 0;
  }
  const r = w.share({ G, groups: ['fora', 'dentro'] });
  r.smooth = 60;
  return r;
}

/* ---------- pele esticada: asa, barbatana, leque ---------- */
/** pele esticada entre varetas (cada uma é uma lista de pontos da raiz à ponta); sag = quanto a beira cava, puff = quanto enche */
export function membrane(ribs: V3[][], o: { sag?: number; puff?: number; nu?: number; nv?: number; side?: V3 } = {}): Mesh {
  const C = ribs.map((r) => new Curve(r)),
    nu = o.nu ?? 8,
    nv = o.nv ?? 14,
    sag = o.sag ?? 0.22,
    n = C.length - 1;
  if (n < 1) throw new Error('membrana: precisa de duas varetas ou mais.');
  const m = gridSurface(nu * n, nv, (i, j) => {
    const k = Math.min(n - 1, Math.floor(i / nu)),
      a = i / nu - k,
      b = (j / nv) * (1 - sag * 4 * a * (1 - a)),
      p = C[k].at(b),
      q = C[k + 1].at(b),
      c = mix(p, q, a);
    if (!o.puff) return c;
    const t = C[k].tangent(b),
      N = norm(cross(sub(q, p), t));
    return mad(
      c,
      o.side && dot(N, o.side) < 0 ? mul(N, -1) : N,
      o.puff * Math.sin(Math.PI * a) * Math.sin(Math.PI * Math.min(1, b * 0.95)) * len(sub(q, p)),
    );
  });
  const T = new Float32Array(m.nV),
    A = new Float32Array(m.nV);
  for (let v = 0; v < m.nV; v++) {
    const i = v % (nu * n + 1),
      a = (i / nu) % 1;
    T[v] = Math.floor(v / (nu * n + 1)) / nv;
    A[v] = Math.min(a, 1 - a) * 2;
  }
  // t = da raiz à beira; rib = 0 em cima da vareta, 1 no meio do pano
  m.attrs = { t: { size: 1, data: T }, rib: { size: 1, data: A } };
  const r = weldRows(m, 1e-6);
  r.smooth = 180;
  return r;
}

export interface WingOpts {
  /** tamanho, 1 = normal para 1,80 m */ size?: number;
  /** 0 fechada nas costas, 1 aberta */ open?: number;
  /** quanto a beira de baixo é recortada */ ragged?: number;
}
export interface Wing {
  /** ossos e dedos da asa, com a garra do polegar no grupo "garra" */ frame: Mesh;
  /** a pele esticada */ skin: Mesh;
  /** juntas: raiz, cotovelo e punho, e a ponta do primeiro dedo */ joints: V3[];
  /** de 0 a 3: em que osso cada ponto está (raiz → cotovelo → punho → dedos), para os pesos */ along: (p: V3) => number;
}
/** asa de couro do lado esquerdo, com a raiz na origem: braço, antebraço, quatro dedos e a membrana */
export function batWing(o: WingOpts = {}): Wing {
  const s = o.size ?? 1,
    k = clamp(o.open ?? 0.6),
    at = (a: V3, b: V3): V3 => mul(mix(a, b, k), s),
    E = at([0.16, 0.2, -0.2], [0.34, 0.24, -0.17]),
    W = add(E, at([0.06, 0.5, -0.02], [0.32, 0.4, 0.02])),
    tips: V3[] = [
      add(W, at([0.16, -0.78, -0.16], [1.02, 0.1, -0.12])),
      add(W, at([0.12, -1.05, -0.2], [0.98, -0.62, -0.2])),
      add(W, at([0.04, -1.12, -0.2], [0.56, -1.08, -0.2])),
      add(W, at([-0.06, -1.05, -0.12], [0.12, -1.16, -0.12])),
    ],
    root: V3 = [0, 0, 0],
    low: V3 = mul([0.02, -0.42, 0.02], s),
    bow = (a: V3, b: V3, d: V3, n = 9): V3[] =>
      Array.from({ length: n }, (_, i) => mad(mix(a, b, i / (n - 1)), d, Math.sin((Math.PI * i) / (n - 1)))),
    fingers = tips.map((t, i) => bow(W, t, mul([0.05, 0.07 - 0.01 * i, 0.05], s * (0.6 + 0.8 * k)))),
    arm = bow(root, E, mul([0.02, 0.03, 0.02], s)),
    fore = bow(E, W, mul([0.02, 0.0, -0.03], s)),
    limb = (p: V3[], r0: number, r1: number, knot = 0.16) =>
      taper(p, {
        r: r0 * s,
        tip: r1 / r0,
        power: 1,
        sides: 14,
        steps: 22,
        up: [0, 0, 1],
        section: (_, t) => 1 + knot * hump(t, 0.02, 0.07) + knot * hump(t, 0.98, 0.06),
      }),
    thumb = taper(
      grow({ len: 0.1 * s, dir: [0.35, 1, 0.5], turn: [60, 0, 0] }, 16).map((p) => add(p, W)),
      { r: 0.013 * s, power: 0.75, sides: 12, steps: 14, up: [0, 0, 1] },
    ).group('garra');
  // a pele começa no braço: a vareta de dentro vai da raiz às costas, embaixo
  const inner: V3[] = bow(root, low, mul([0.015, 0, -0.01], s)),
    elbowRib = bow(E, mad(mix(low, tips[3], 0.45), [0, -1, 0], 0.06 * s), mul([0, 0, -0.03], s)),
    ragged = o.ragged ?? 0.22,
    skin = join([
      membrane(fingers, { sag: ragged, puff: 0.09, nv: 18, side: [0, 0, -1] }),
      // do quarto dedo até as costas, passando por trás do cotovelo
      membrane(
        [
          fingers[3],
          bow(mix(E, W, 0.5), mix(tips[3], elbowRib[8], 0.5), mul([0, 0, -0.03], s)),
          elbowRib,
          bow(mix(root, E, 0.5), mix(elbowRib[8], low, 0.5), mul([0, 0, -0.02], s)),
          inner,
        ],
        { sag: ragged * 0.45, puff: 0.05, nu: 6, nv: 18, side: [0, 0, -1] },
      ),
    ]),
    frame = join([
      limb(arm, 0.03, 0.021),
      limb(fore, 0.022, 0.015),
      ...fingers.map((f, i) => limb(f, 0.0125 - 0.001 * i, 0.0035, 0.3)),
      thumb,
    ]);
  frame.smooth = 70;
  const cut = (p: V3, a: V3, b: V3) => clamp(dot(sub(p, a), sub(b, a)) / Math.max(1e-9, dot(sub(b, a), sub(b, a))));
  return {
    frame,
    skin,
    joints: [root, E, W, tips[0]],
    // quem está abaixo do braço acompanha o trecho de cima; perto das costas a pele fica presa
    along: (p) => {
      const near = (q: V3[]) => Math.min(...q.map((x) => len(sub(x, p)))),
        d = [near(arm) + 0.35 * near(inner), near(fore) + 0.1 * near(elbowRib), Math.min(...fingers.map(near))],
        i = d.indexOf(Math.min(...d));
      return i + (i === 0 ? cut(p, root, E) : i === 1 ? cut(p, E, W) : 0.5);
    },
  };
}
/** leque de espinhos com pele no meio (barbatana, crista): base e ponta de cada vareta */
export function fan(ribs: [V3, V3][], o: { r?: number; sag?: number; bow?: V3 } = {}): { ribs: Mesh; skin: Mesh } {
  const L = ribs.map(([a, b]) =>
    Array.from({ length: 7 }, (_, i) => mad(mix(a, b, i / 6), o.bow ?? [0, 0, 0], Math.sin((Math.PI * i) / 6) * len(sub(b, a)))),
  );
  return {
    ribs: join(L.map((p) => taper(p, { r: o.r ?? 0.004, power: 0.8, sides: 8, steps: 10 }))),
    skin: membrane(L, { sag: o.sag ?? 0.3, nu: 6, nv: 8 }),
  };
}
/** ponta de cauda em forma de folha ou de seta, crescendo para +y com a face em +z */
export function spade(o: { len?: number; wide?: number } = {}): Mesh {
  const L = o.len ?? 0.11,
    w = (o.wide ?? 0.075) / 2,
    P: V2[] = [
      [0, 0],
      [0.12, 0.02],
      [0.22, 0.1],
      [1, 0.2],
      [0.92, 0.34],
      [0.55, 0.62],
      [0.2, 0.88],
      [0, 1],
    ],
    c = new Curve(P.map(([x, y]) => [x * w, y * L, 0] as V3)),
    n = 24;
  const m = gridSurface(
    n,
    22,
    (i, j) => {
      const p = c.at(j / 22),
        a = ((i % n) * TAU) / n;
      return [p[0] * Math.cos(a), p[1], Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 1.3 * Math.min(p[0], 0.0075 * (L / 0.11))];
    },
    { wrapU: true, flip: true },
  );
  m.attrs = {
    t: { size: 1, data: Float32Array.from({ length: m.nV }, (_, v) => m.P[3 * v + 1] / L) },
    arc: { size: 1, data: Float32Array.from({ length: m.nV }, (_, v) => m.P[3 * v + 1]) },
  };
  const lid = weldRows(m, 1e-6);
  lid.smooth = 60;
  return lid;
}
