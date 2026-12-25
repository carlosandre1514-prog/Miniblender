/**
 * Pegada: mede a espessura do que a mão segura, encosta a palma e fecha cada dedo até tocar, contando a carne e a luva.
 * Tudo em metros e graus. O objeto fica nas coordenadas dele (nas armas: x = cano, y = para cima, z = lado direito).
 */
import { bvhOf } from '../kernel/bvh.ts';
import * as M from '../kernel/math.ts';
import type { Mesh } from '../kernel/mesh.ts';

type V3 = M.V3;
type M4 = M.M4;
type Side = 'L' | 'R';
export const DIGITS = ['thumb', 'index', 'middle', 'ring', 'pinky'] as const;
export type Digit = (typeof DIGITS)[number];
/** distância de um ponto até a superfície do que se segura; negativa por dentro */
export type Dist = (p: V3) => number;

/** pedaço do objeto: o contorno visto ao longo de um eixo do plano xy, com meia altura h; pode ter reentrâncias */
export interface Slab {
  at: [number, number];
  /** eixo, em graus: 0 = ao longo de x, 90 = de y */ axis: number;
  h: number;
  /** pontas que são superfície de verdade: 1 = a do começo, 2 = a do fim, 3 = as duas (padrão); as outras emendam na fatia vizinha */ cap?: number;
  /** contorno em sentido anti-horário: [de través, z, de través, z, …], medido a partir de at */ poly: number[];
}
/** a distância até um objeto feito de pedaços */
export function slabs(S: Slab[]): Dist {
  const Q = S.map(({ at, axis, h, poly, cap = 3 }) => {
    let r = 0;
    for (let i = 0; i < poly.length; i += 2) r = Math.max(r, Math.hypot(poly[i], poly[i + 1]));
    return {
      x: at[0],
      y: at[1],
      c: Math.cos(axis * M.DEG),
      s: Math.sin(axis * M.DEG),
      h,
      poly,
      cap,
      n: poly.length / 2,
      r: Math.hypot(r, h),
    };
  });
  return (p) => {
    let best = Infinity;
    for (const { x, y, c, s, h, poly, cap, n, r } of Q) {
      const dx = p[0] - x,
        dy = p[1] - y,
        z = p[2];
      if (Math.sqrt(dx * dx + dy * dy + z * z) - r >= best) continue;
      const l = dx * c + dy * s,
        a = Math.abs(l) - h;
      if (a >= best) continue;
      const u = dy * c - dx * s;
      let inside = false,
        e2 = Infinity;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const x0 = poly[2 * j],
          y0 = poly[2 * j + 1],
          ex = poly[2 * i] - x0,
          ey = poly[2 * i + 1] - y0,
          wx = u - x0,
          wy = z - y0,
          t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-18))),
          qx = wx - t * ex,
          qy = wy - t * ey;
        if (wy < 0 !== wy < ey && wx < (ex * wy) / ey) inside = !inside;
        e2 = Math.min(e2, qx * qx + qy * qy);
      }
      const flat = inside ? -Math.sqrt(e2) : Math.sqrt(e2),
        // por dentro, a emenda entre duas fatias não conta como saída
        d =
          flat <= 0 && a <= 0
            ? Math.max(flat, cap & 1 ? -l - h : flat, cap & 2 ? l - h : flat)
            : Math.hypot(Math.max(flat, 0), Math.max(a, 0));
      if (d < best) best = d;
    }
    return best;
  };
}

/** contorno convexo de pontos [u, v, u, v, …] */
function hull(P: number[]): number[] {
  const Q: [number, number][] = [];
  for (let i = 0; i < P.length; i += 2) Q.push([P[i], P[i + 1]]);
  Q.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (a: number[], b: number[], c: number[]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    half = (L: [number, number][]) => {
      const H: [number, number][] = [];
      for (const p of L) {
        while (H.length > 1 && turn(H[H.length - 2], H[H.length - 1], p) <= 1e-12) H.pop();
        H.push(p);
      }
      H.pop();
      return H;
    };
  return [...half(Q), ...half([...Q].reverse())].flat();
}
/**
 * Contorno de fora de um monte de polígonos vistos de topo, com as reentrâncias (os vãos entre trilhos, a cava do dedo):
 * em cada direção a partir do meio, a distância do ponto mais longe
 */
const RAYS = 180;
function reach(L: number[][], mid: [number, number]): Float64Array {
  const N = RAYS,
    st = (2 * Math.PI) / N,
    r = new Float64Array(N);
  for (const P of L)
    for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
      let [ax, ay, bx, by] = [P[j] - mid[0], P[j + 1] - mid[1], P[i] - mid[0], P[i + 1] - mid[1]];
      if (ax * by - ay * bx < 0) [ax, ay, bx, by] = [bx, by, ax, ay];
      const k = ax * by - ay * bx;
      if (k < 1e-14) continue;
      const a = Math.atan2(ay, ax),
        b = a + Math.atan2(k, ax * bx + ay * by);
      for (let q = Math.ceil(a / st); q * st <= b; q++) {
        const c = Math.cos(q * st),
          d = Math.sin(q * st),
          e = k / (c * (by - ay) - d * (bx - ax)),
          w = ((q % N) + N) % N;
        if (e > r[w]) r[w] = e;
      }
    }
  return r;
}
/** os cantos de um contorno dado pela distância em cada direção, com no máximo max deles */
function corners(r: Float64Array, max: number): number[] {
  const st = (2 * Math.PI) / RAYS;
  const R = Array.from(r, (v, i): [number, number] => [v * Math.cos(i * st), v * Math.sin(i * st)]).filter((_, i) => r[i] > 1e-6);
  if (R.length < 3) return [];
  // guarda só os cantos que mudam o contorno
  const far = (a: number, b: number): [number, number] => {
      const [p, q] = [R[a % R.length], R[b % R.length]],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-12;
      let [w, at] = [0, -1];
      for (let i = a + 1; i < b; i++) {
        const x = R[i % R.length],
          d = Math.abs((q[0] - p[0]) * (x[1] - p[1]) - (q[1] - p[1]) * (x[0] - p[0])) / l;
        if (d > w) [w, at] = [d, i];
      }
      return [w, at];
    },
    keep = (e: number): number[] => {
      const out: number[] = [],
        cut = (a: number, b: number) => {
          const [w, i] = far(a, b);
          if (w > e) {
            cut(a, i);
            out.push(i);
            cut(i, b);
          }
        },
        half = R.length >> 1;
      out.push(0);
      cut(0, half);
      out.push(half);
      cut(half, R.length);
      return out;
    };
  let e = 0.0003,
    K = keep(e);
  while (K.length > max) K = keep((e *= 1.25));
  return K.flatMap((i) => R[i]);
}
export interface SliceOpts {
  /** eixo das fatias no plano xy, em graus: 90 = fatias empilhadas em y */ axis: number;
  /** começo e fim ao longo do eixo, e em quantas fatias */ from: number;
  to: number;
  n: number;
  /** só a parte do objeto dentro destes limites */ x?: [number, number];
  y?: [number, number];
  z?: [number, number];
  /** cantos por contorno (padrão 24) */ sides?: number;
  /** contorno médio de cada fatia em vez do maior: para sulcos de dedo e recartilhas, onde a luva assenta entre as cristas */ even?: boolean;
}
/** mede um trecho de uma malha em fatias: o contorno de cada uma diz quanto a mão tem de abrir ali */
export function slice(m: Mesh, o: SliceOpts): Slab[] {
  const e: V3 = [Math.cos(o.axis * M.DEG), Math.sin(o.axis * M.DEG), 0],
    q: V3 = [-e[1], e[0], 0],
    step = (o.to - o.from) / o.n,
    out: Slab[] = [],
    limits: [V3, number][] = [];
  (['x', 'y', 'z'] as const).forEach((k, i) => {
    const l = o[k];
    if (!l) return;
    const a: V3 = [0, 0, 0];
    a[i] = 1;
    limits.push([a, l[0]], [M.neg(a), -l[1]]);
  });
  // a parte da malha entre duas alturas do eixo, vista ao longo dele
  const between = (c0: number, c1: number) => {
    const cuts: [V3, number][] = [[e, c0], [M.neg(e), -c1], ...limits],
      P: number[][] = [],
      // onde um limite corta o objeto, a tampa do corte fecha o contorno
      lids: number[][] = limits.map(() => []);
    let [e0, e1] = [Infinity, -Infinity];
    for (let f = 0; f < m.S.length - 1; f++) {
      let L: V3[] = [];
      for (let i = m.S[f]; i < m.S[f + 1]; i++) L.push([m.P[3 * m.C[i]], m.P[3 * m.C[i] + 1], m.P[3 * m.C[i] + 2]]);
      for (const [a, d] of cuts) {
        if (!L.length) break;
        const K: V3[] = [];
        L.forEach((p, i) => {
          const r = L[(i + 1) % L.length],
            s = M.dot(a, p) - d,
            t = M.dot(a, r) - d;
          if (s >= 0) K.push(p);
          if (s >= 0 !== t >= 0) K.push(M.mix(p, r, s / (s - t)));
        });
        L = K;
      }
      if (L.length < 3) continue;
      P.push(L.flatMap((p) => [M.dot(p, q), p[2]]));
      for (const p of L) [e0, e1] = [Math.min(e0, M.dot(p, e)), Math.max(e1, M.dot(p, e))];
      limits.forEach(([a, d], i) => L.forEach((p) => Math.abs(M.dot(a, p) - d) < 1e-9 && lids[i].push(M.dot(p, q), p[2])));
    }
    for (const l of lids) if (l.length > 4) P.push(hull(l));
    return { P, e0, e1 };
  };
  for (let k = 0; k < o.n; k++) {
    // as fatias se sobrepõem um pouco: não sobra fresta entre elas; as das pontas não passam do trecho pedido, e o objeto pode acabar
    // no meio da fatia: ela vai só até onde ele vai
    const { P, e0, e1 } = between(o.from + step * (k ? k - 0.08 : 0), o.from + step * (k < o.n - 1 ? k + 1.08 : k + 1));
    let [u0, u1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const l of P)
      for (let i = 0; i < l.length; i += 2) {
        [u0, u1] = [Math.min(u0, l[i]), Math.max(u1, l[i])];
        [z0, z1] = [Math.min(z0, l[i + 1]), Math.max(z1, l[i + 1])];
      }
    if (!(u1 > u0)) continue;
    const mid = (u0 + u1) / 2,
      zm = (z0 + z1) / 2;
    let r = reach(P, [mid, zm]);
    if (o.even) {
      const T = 5,
        R = Array.from({ length: T }, (_, i) => reach(between(M.lerp(e0, e1, i / T), M.lerp(e0, e1, (i + 1) / T)).P, [mid, zm]));
      r = r.map((_, i) => R.reduce((s, x) => s + x[i], 0) / T);
    }
    const H = corners(r, o.sides ?? 24);
    if (H.length < 6) continue;
    const cc = (e0 + e1) / 2;
    out.push({
      at: [e[0] * cc + q[0] * mid, e[1] * cc + q[1] * mid],
      axis: o.axis,
      h: (e1 - e0) / 2,
      cap: 0,
      poly: H.map((v, i) => (i % 2 ? v + zm : v)),
    });
  }
  if (out.length) {
    out[0].cap! |= 1;
    out[out.length - 1].cap! |= 2;
  }
  return out;
}
/** largura e fundura de cada fatia, para mostrar a medida a quem anima */
export const sizes = (S: Slab[]) =>
  S.map(({ poly }) => {
    const u = poly.filter((_, i) => i % 2 === 0),
      z = poly.filter((_, i) => i % 2 === 1);
    return { deep: Math.max(...u) - Math.min(...u), wide: Math.max(...z) - Math.min(...z) };
  });

/** carne e luva em volta dos ossos da mão */
export interface Flesh {
  /** do plano dos ossos à face da palma: três fileiras (do pulso aos nós), do indicador ao mínimo */ palm: number[];
  /** do osso à polpa e às costas de cada falange, da base à ponta: [polpa, costas] */ digits: Record<Digit, [number, number][]>;
  /** da última junta à ponta, nos eixos da mão: [dedos, palma, lado do polegar] */ tips: Record<Digit, V3>;
}
interface DigitModel {
  j: [V3, V3, V3];
  tip: V3;
  /** quanto cada junta já está dobrada no repouso, em graus */ flex: number[];
  /** eixo da dobra e eixo do giro de lado */ bend: V3;
  turn: V3;
  /** raio de cada falange e quanto o centro dela fica para dentro da linha dos ossos */ r: number[];
  off: number[];
}
/** a mão no repouso, com tudo o que a pegada precisa */
export interface HandModel {
  side: Side;
  /** pulso, dedos, palma e polegar */ C: V3;
  f: V3;
  n: V3;
  t: V3;
  digits: Record<Digit, DigitModel>;
  /** pontos na face da palma */ palm: V3[];
  /** distância do pulso ao nó do dedo médio */ long: number;
  /** forquilha entre o polegar e o indicador */ web: { p: V3; r: number };
}
type At = (b: string) => V3;
/** eixos da mão no repouso: dedos, palma e lado do polegar */
export function handAxes(at: At, s: Side): { f: V3; n: V3; t: V3 } {
  const q = (b: string) => at(`${b}_${s}`),
    f = M.norm(M.sub(q('middle'), q('hand'))),
    w = M.norm(M.cross(f, M.sub(q('pinky'), q('index')))),
    n: V3 = s === 'R' ? w : M.neg(w),
    c = M.cross(f, n);
  return { f, n, t: M.dot(c, M.sub(q('index'), q('pinky'))) > 0 ? c : M.neg(c) };
}
/** eixo em que o dedo fecha */
export function bendAxis(at: At, s: Side, d: Digit): V3 {
  const [a, b, c] = ['', '2', '3'].map((i) => at(`${d}${i}_${s}`)),
    u = M.norm(M.sub(b, a)),
    // polegar fecha para a base do anelar; os outros, para a palma
    q = M.norm(M.cross(u, d === 'thumb' ? M.sub(at('ring_' + s), c) : handAxes(at, s).n)),
    x = M.cross(u, M.norm(M.sub(c, b)));
  // a dobra que o dedo já tem no repouso é a melhor pista do eixo, quando ele não está quase reto
  return M.len(x) > 0.12 && M.dot(M.norm(x), q) > 0.7 ? M.norm(x) : q;
}
export function handModel(at: At, s: Side, flesh: Flesh): HandModel {
  const { f, n, t } = handAxes(at, s),
    C = at('hand_' + s),
    digits = {} as Record<Digit, DigitModel>;
  for (const d of DIGITS) {
    const j = ['', '2', '3'].map((i) => at(`${d}${i}_${s}`)) as [V3, V3, V3],
      [a, b, c] = flesh.tips[d],
      tip = M.add(j[2], M.add(M.mul(f, a), M.add(M.mul(n, b), M.mul(t, c)))),
      bend = bendAxis(at, s, d),
      // direção da palma (no polegar, a do próprio osso) e das três falanges, vistas ao longo do eixo da dobra
      L = [d === 'thumb' ? M.sub(j[1], j[0]) : M.sub(j[0], C), M.sub(j[1], j[0]), M.sub(j[2], j[1]), M.sub(tip, j[2])].map((v) =>
        M.sub(v, M.mul(bend, M.dot(v, bend))),
      ),
      flex = [0, 1, 2].map((i) => Math.atan2(M.dot(M.cross(L[i], L[i + 1]), bend), M.dot(L[i], L[i + 1])) / M.DEG);
    digits[d] = {
      j,
      tip,
      flex,
      bend,
      // polegar: passa do lado da mão para a frente da palma; os outros abrem e fecham em leque
      turn: d === 'thumb' ? M.mul(f, Math.sign(M.dot(M.cross(f, t), n))) : M.mul(n, Math.sign(M.dot(M.cross(n, f), t))),
      r: flesh.digits[d].map(([a, b]) => (a + b) / 2),
      off: flesh.digits[d].map(([a, b]) => (a - b) / 2),
    };
  }
  const palm = palmGrid(at, s).map((p, i) => M.add(p, M.mul(n, flesh.palm[i]))),
    long = M.dist(C, digits.middle.j[0]);
  return { side: s, C, f, n, t, digits, palm, long, web: { p: M.mix(digits.thumb.j[1], digits.index.j[0], 0.5), r: 0.09 * long } };
}
/** onde a palma é medida, no plano dos ossos */
const palmGrid = (at: At, s: Side): V3[] =>
  [0.42, 0.68, 0.94].flatMap((a) => (['index', 'middle', 'ring', 'pinky'] as const).map((d) => M.mix(at('hand_' + s), at(`${d}_${s}`), a)));
/** mede a carne (e a luva por cima) com raios que saem dos ossos: vale a face mais de fora sem buraco no caminho */
export function measureHand(at: At, s: Side, skin: Mesh[]): Flesh {
  const { f, n, t } = handAxes(at, s),
    B = skin.map((m) => bvhOf(m)),
    out = (o: V3, d: V3, max: number, hole = 0.012) => {
      let far = 0;
      for (const b of B) {
        let p = 0;
        for (let i = 0; i < 12; i++) {
          const h = b.raycast(M.add(o, M.mul(d, p)), d, max - p);
          if (!h) break;
          const q = p + h.d;
          if (q - Math.max(p, far) > hole && far > 0) break;
          far = Math.max(far, q);
          p = q + 1e-5;
        }
      }
      return far;
    },
    median = (L: number[], or: number) => {
      const v = L.filter((x) => x > 0.002).sort((a, b) => a - b);
      return v.length ? v[v.length >> 1] : or;
    },
    long = M.dist(at('hand_' + s), at('middle_' + s)),
    r: Flesh = {
      palm: palmGrid(at, s).map((p) => out(p, n, 0.45 * long) || 0.16 * long),
      digits: {} as Flesh['digits'],
      tips: {} as Flesh['tips'],
    };
  for (const d of DIGITS) {
    const j = ['', '2', '3'].map((i) => at(`${d}${i}_${s}`)),
      x = bendAxis(at, s, d),
      u3 = M.norm(M.sub(j[2], j[1]));
    // a ponta pode não estar em linha com a falange de trás (no polegar não está): vale a direção em que o dedo é mais comprido
    const max = 1.4 * M.dist(j[1], j[2]),
      p1 = M.norm(M.cross(u3, x)),
      p2 = M.cross(u3, p1),
      R: [number, V3][] = [];
    for (const g of [0, 9, 18, 27, 36])
      for (let k = 0; k < (g ? 12 : 1); k++) {
        const [q, w] = [g * M.DEG, (k * Math.PI) / 6],
          e = M.add(M.mul(u3, Math.cos(q)), M.mul(M.add(M.mul(p1, Math.cos(w)), M.mul(p2, Math.sin(w))), Math.sin(q)));
        // na direção do dedo não há mais nada depois da ponta
        R.push([out(j[2], e, max, 1), e]);
      }
    const top = Math.max(...R.map((q) => q[0])) || max / 1.4,
      tip = R.reduce<V3>((v, [l, e]) => (l > 0.93 * top ? M.add(v, e) : v), [0, 0, 0]),
      e3 = M.len(tip) ? M.mul(M.norm(tip), top) : M.mul(u3, top);
    r.tips[d] = [M.dot(e3, f), M.dot(e3, n), M.dot(e3, t)];
    const ends = [...j, M.add(j[2], e3)];
    r.digits[d] = [0, 1, 2].map((i) => {
      const u = M.norm(M.sub(ends[i + 1], ends[i])),
        // para onde a polpa do dedo olha
        inner = M.norm(M.cross(x, u)),
        side = (way: number, or: number) => {
          const L: number[] = [];
          for (const k of i === 2 ? [0.3, 0.5] : [0.4, 0.55, 0.7])
            for (const g of [-18, 0, 18])
              L.push(out(M.mix(ends[i], ends[i + 1], k), M.xf(M.rotationAxis(u, (g + way) * M.DEG), inner), 0.32 * long));
          return median(L, or * long);
        };
      return [side(0, 0.1), side(180, 0.07)];
    });
  }
  return r;
}

/** ângulos de um dedo: base, meio, ponta e giro de lado (no polegar, quanto ele passa para a frente da palma) */
export type Bend = [number, number, number, number];
export type DigitMode =
  /** fecha em volta, encostando as três falanges */
  | 'wrap'
  /** esticado, encostado, apontando para dir */
  | 'along'
  /** a polpa em um ponto do objeto */
  | 'touch'
  /** solto, só sem atravessar */
  | 'rest';
export interface DigitWish {
  mode: DigitMode;
  dir?: V3;
  point?: V3;
  /** quanto a ponta pode ficar longe de point sem incomodar, em metros */ slack?: number;
}
export interface Grip {
  /** pulso e eixos da mão nas coordenadas do objeto */ at: V3;
  fingers: V3;
  palm: V3;
  curl: Record<Digit, Bend>;
  /** folga (+) ou aperto (−) da falange que melhor encosta, em metros */ gap: Record<Digit, number>;
  /** o quanto o pior ponto do dedo entra no objeto, em metros */ sunk: Record<Digit, number>;
  /** quanto a pegada ficou longe da ideal, somando os dedos */ cost: number;
}
/** até onde cada junta dobra numa pessoa, em graus a partir do dedo reto (a base e o giro do polegar, a partir do repouso) */
const LIMIT: Record<'finger' | 'thumb', [number, number][]> = {
  finger: [
    [-14, 90],
    [0, 108],
    [-4, 74],
    [-14, 14],
  ],
  thumb: [
    [-32, 40],
    [-6, 62],
    [-12, 84],
    [-34, 46],
  ],
};
/** pano e carne cedem um pouco onde encostam */
const SQUASH = 0.0012;

/** pontos do dedo com o raio de cada um, já no objeto */
function samples(D: DigitModel, X: M4, a: Bend): { p: V3; r: number; seg: number }[] {
  const s = M.rotationAxis(D.turn, a[3] * M.DEG),
    out: { p: V3; r: number; seg: number }[] = [],
    ends = [...D.j, D.tip];
  let o = D.j[0],
    g = 0;
  for (let i = 0; i < 3; i++) {
    g += a[i];
    const u = M.xf(s, M.xf(M.rotationAxis(D.bend, g * M.DEG), M.sub(ends[i + 1], ends[i]))),
      inner = M.norm(M.cross(M.xf(s, D.bend), u)),
      r0 = D.r[i],
      r1 = i < 2 ? (D.r[i] + D.r[i + 1]) / 2 : D.r[2],
      long = M.len(u),
      // a ponta é redonda: a última amostra para um raio antes dela
      top = i < 2 ? 1 : Math.max(0.35, 1 - (0.8 * D.r[2]) / long);
    for (const k of [0.34, 0.67, 1])
      out.push({
        p: M.xf(
          X,
          M.add(M.add(o, M.mul(u, k * top)), M.mul(inner, M.lerp(D.off[i], i < 2 ? (D.off[i] + D.off[i + 1]) / 2 : D.off[2], k * k))),
        ),
        r: M.lerp(r0, r1, k * k),
        seg: i,
      });
    o = M.add(o, u);
  }
  return out;
}
/** procura por passos cada vez menores, um ângulo de cada vez */
function descend(f: (x: Bend) => number, x0: Bend, lim: [number, number][], step: number, free: number[]): [Bend, number] {
  let x = x0,
    v = f(x);
  for (let s = step; s > 0.4;) {
    let moved = false;
    for (const i of free)
      for (const g of [s, -s]) {
        const y = [...x] as Bend;
        y[i] = M.clamp(y[i] + g, lim[i][0], lim[i][1]);
        const w = f(y);
        if (w < v - 1e-9) {
          [x, v, moved] = [y, w, true];
          break;
        }
      }
    if (!moved) s /= 2;
  }
  return [x, v];
}
export interface DigitOpts {
  /** pose vizinha de onde partir */ from?: Bend;
  /** só a parte que o dedo abraça */ hold?: Dist;
  /** o dedo ao lado, já fechado */ beside?: Digit;
  bend?: Bend;
  /** só uma ideia do custo, sem apurar */ rough?: boolean;
}
/** fecha um dedo em volta do objeto; X leva a mão do repouso ao objeto. cost = quanto a pose ficou longe do ideal */
export function closeDigit(
  H: HandModel,
  d: Digit,
  X: M4,
  dist: Dist,
  want: DigitWish,
  o: DigitOpts = {},
): { bend: Bend; gap: number; sunk: number; cost: number } {
  const D = H.digits[d],
    thumb = d === 'thumb',
    [f0, f1, f2] = D.flex,
    hold = o.hold ?? dist,
    from = o.from,
    // os tendões ligam os dedos vizinhos: um não fecha sozinho ao lado de outro esticado
    pal = o.beside && o.bend ? o.bend.map((x, i) => (i < 3 ? x + H.digits[o.beside!].flex[i] - D.flex[i] : 0)) : null,
    lim = LIMIT[thumb ? 'thumb' : 'finger'].map(([a, b], i): [number, number] => (i < 3 ? [a - D.flex[i], b - D.flex[i]] : [a, b])),
    dir = want.dir && M.norm(want.dir),
    cost = (a: Bend) => {
      const S = samples(D, X, a),
        near = [Infinity, Infinity, Infinity];
      let c = 0;
      for (const { p, r, seg } of S) {
        const q = dist(p) - r + SQUASH;
        if (q < 0) c += (q / 0.0008) ** 2;
        near[seg] = Math.min(near[seg], hold === dist ? q : hold(p) - r + SQUASH);
      }
      // encostar no que se segura: perto puxa forte, longe quase não puxa
      const pull = (g: number, w: number) => {
        const q = Math.max(0, g) / 0.007;
        c += (w * q * q) / (1 + 0.25 * q * q);
      };
      if (want.mode === 'wrap') {
        pull(near[0], thumb ? 0.1 : 0.7);
        pull(near[1], 1);
        pull(near[2], 1.6);
      } else if (want.mode === 'along') {
        // o polegar esticado também passa encostado por trás do cabo
        if (thumb) pull(near[1], 1);
        pull(near[2], thumb ? 1 : 2);
      }
      if (want.point) c += (Math.max(0, M.dist(S[7].p, want.point) - (want.slack ?? 0)) / (want.slack ? 0.005 : 0.0025)) ** 2;
      if (dir) {
        // no polegar vale a última falange: a primeira atravessa por trás do que ele segura
        const u = M.norm(M.sub(S[8].p, want.mode === 'touch' || thumb ? S[want.mode === 'touch' ? 6 : 5].p : S[0].p));
        c += (want.mode === 'touch' ? 2 : thumb ? 5 : 9) * (1 - M.dot(u, dir));
      }
      if (pal) c += 0.25 * (((a[0] - pal[0]) / 25) ** 2 + ((a[1] - pal[1]) / 25) ** 2);
      // jeito natural: a ponta acompanha o meio e a base dobra menos que ele; no polegar, perto do repouso
      const [x, y, z] = [a[0] + f0, a[1] + f1, a[2] + f2];
      if (thumb) c += 0.12 * ((a[0] / 30) ** 2 + (a[1] / 40) ** 2 + (a[2] / 45) ** 2 + (a[3] / 35) ** 2);
      else if (want.mode === 'along') c += 0.5 * ((y - 12) / 12) ** 2 + 0.5 * ((z - 6) / 10) ** 2 + 0.1 * (a[3] / 10) ** 2;
      else c += 0.12 * ((z - 0.55 * y) / 20) ** 2 + 0.08 * ((x - 0.5 * y) / 35) ** 2 + 0.3 * (a[3] / 8) ** 2;
      return c;
    },
    starts: Bend[] = [];
  // saindo de uma pose vizinha basta acertar os últimos graus
  if (from) starts.push(from);
  else if (thumb) {
    for (const a of [-22, 0, 22]) for (const s of [-20, 0, 25]) starts.push([a, 10 - f1, 15 - f2, s]);
    if (want.mode === 'along') for (const a of [-18, 0]) for (const s of [0, 18, 36]) starts.push([a, 0, 0, s]);
  } else if (want.mode === 'along') for (const a of [-8, 4, 16]) starts.push([a - f0, 12 - f1, 6 - f2, 0]);
  else for (const a of [0, 22, 45, 70]) for (const b of [15, 45, 75, 100]) starts.push([a - f0, b - f1, 0.55 * b - f2, 0]);
  const order = starts.map((x): [Bend, number] => [x, cost(x)]).sort((a, b) => a[1] - b[1]);
  let best: [Bend, number] = order[0];
  // as duas melhores partidas, para não ficar presa num vão
  for (const [x] of o.rough ? [] : order.slice(0, 2)) {
    const r = descend(cost, x, lim, from ? 5 : 12, want.mode === 'wrap' && !thumb ? [0, 1, 2] : [0, 1, 2, 3]);
    if (r[1] < best[1]) best = r;
  }
  let gap = Infinity,
    sunk = 0;
  for (const { p, r } of samples(D, X, best[0])) {
    const q = dist(p) - r;
    gap = Math.min(gap, q);
    sunk = Math.max(sunk, -q);
  }
  return { bend: best[0], gap, sunk, cost: best[1] };
}

/** onde a mão pega: o pulso, os dedos e a palma nas coordenadas do objeto */
export interface Reach {
  at: V3;
  fingers: V3;
  palm: V3;
}
const axes = (g: Reach): [V3, V3] => {
    const a = M.norm(g.fingers);
    return [a, M.norm(M.sub(g.palm, M.mul(a, M.dot(a, g.palm))))];
  },
  /** leva a mão do repouso ao objeto */
  matrix = (H: HandModel, g: Reach): M4 => {
    const [a, b] = axes(g),
      zero: V3 = [0, 0, 0],
      R = M.mmul(M.fromFrame(a, b, M.cross(a, b), zero), M.invert(M.fromFrame(H.f, H.n, M.cross(H.f, H.n), zero)));
    return M.mmul(M.translation(g.at), M.mmul(R, M.translation(M.neg(H.C))));
  };
/** leva a mão do repouso para a pegada: serve para posar os ossos de um personagem pronto */
export const matrixOf = (H: HandModel, g: Reach): M4 => matrix(H, g);
/** encosta a palma no objeto, andando para onde ela olha */
export function seat(H: HandModel, g: Reach, dist: Dist): Reach {
  const [, n] = axes(g),
    X = matrix(H, g),
    P = H.palm.map((p) => M.xf(X, p));
  let s = -0.8 * H.long;
  for (let i = 0; i < 60 && s < 0.8 * H.long; i++) {
    const m = Math.min(...P.map((p) => dist(M.add(p, M.mul(n, s))))) + SQUASH;
    if (m < 1e-4) return { ...g, at: M.add(g.at, M.mul(n, s)) };
    s += m;
  }
  return g;
}
export interface FitOpts {
  /** o que cada dedo faz (padrão: abraçar) */ wish?: Partial<Record<Digit, DigitWish>>;
  /** quanto a mão pode andar, em metros, ao longo dos dedos, da palma e do polegar para se ajeitar */ slide?: V3;
  /** e quanto pode girar em torno desses eixos, em graus */ turn?: V3;
  /** a forquilha do polegar encosta atrás do cabo */ web?: boolean;
  /** só a parte que a mão abraça; o resto do objeto ela apenas não atravessa */ hold?: Dist;
  /** vontade de pegar mais para o lado do polegar: a mão sobe no cabo até onde o dedo médio deixa */ high?: number;
}
/** fecha a mão inteira em volta do objeto; com folga em slide e turn, a mão procura o encaixe em que tudo encosta sem atravessar */
export function grasp(H: HandModel, g: Reach, dist: Dist, o: FitOpts = {}): Grip {
  const wish = (d: Digit) => o.wish?.[d] ?? { mode: 'wrap' as const },
    s = [...(o.slide ?? [0, 0, 0]), ...(o.turn ?? [0, 0, 0])],
    moved = (x: number[]): Reach => {
      const [a, b] = axes(g),
        c = M.mul(M.cross(a, b), Math.sign(M.dot(M.cross(H.f, H.n), H.t))),
        R = M.mmul(M.rotationAxis(a, x[3] * M.DEG), M.mmul(M.rotationAxis(b, x[4] * M.DEG), M.rotationAxis(c, x[5] * M.DEG)));
      return {
        at: M.add(g.at, M.add(M.mul(a, x[0]), M.add(M.mul(b, x[1]), M.mul(c, x[2])))),
        fingers: M.xf(R, a),
        palm: M.xf(R, b),
      };
    },
    // a palma cede alguns milímetros; a forquilha encosta sem apertar
    rest = (X: M4) => {
      let c = 0,
        near = Infinity;
      for (const p of H.palm) {
        const q = dist(M.xf(X, p));
        near = Math.min(near, q);
        if (q < -0.003) c += ((q + 0.003) / 0.0012) ** 2;
      }
      c += 2 * Math.min(3, Math.max(0, near + 0.0015) / 0.003) ** 2;
      if (o.web) {
        const q = (o.hold ?? dist)(M.xf(X, H.web.p)) - H.web.r;
        c += q < 0 ? (q / 0.0015) ** 2 : 1.5 * Math.min(4, q / 0.004) ** 2;
      }
      return c;
    },
    last = {} as Record<Digit, Bend>,
    shut = (x: number[], warm: boolean, rough = false) => {
      const X = matrix(H, moved(x));
      let c = rest(X) - (o.high ? (o.high * x[2]) / s[2] : 0);
      x.forEach((v, i) => s[i] && (c += 0.5 * (v / s[i]) ** 2));
      const q = {} as Record<Digit, ReturnType<typeof closeDigit>>;
      DIGITS.forEach((d, i) => {
        const wrap = wish(d).mode === 'wrap',
          near = DIGITS[i - 1];
        q[d] = closeDigit(H, d, X, dist, wish(d), {
          from: warm ? last[d] : undefined,
          rough,
          ...(wrap && { hold: o.hold }),
          ...(wrap && i > 1 && wish(near).mode === 'wrap' && { beside: near, bend: q[near].bend }),
        });
        c += q[d].cost;
      });
      return { c, q };
    };
  let x = [0, 0, 0, 0, 0, 0],
    top = Infinity;
  // sai do melhor de alguns lugares em volta: uma partida ruim deixaria a mão presa atravessada no objeto
  if (s[0] && s[2])
    for (const a of [0, -0.9, 0.9])
      for (const c of [0, -0.9, 0.9])
        for (const b of s[1] ? [0, -0.9, 0.9] : [0]) {
          const y = [a * s[0], b * s[1], c * s[2], 0, 0, 0],
            r = rest(matrix(H, moved(y))) < top ? shut(y, false, true).c : Infinity;
          if (r < top) [x, top] = [y, r];
        }
  let best = shut(x, false);
  const keep = () => DIGITS.forEach((d) => (last[d] = best.q[d].bend));
  keep();
  for (let k = 0.5; k > 0.05 && s.some(Boolean);) {
    let any = false;
    for (let i = 0; i < 6; i++)
      for (const w of s[i] ? [1, -1] : []) {
        const y = [...x];
        y[i] += w * k * s[i];
        if (Math.abs(y[i]) > 1.6 * s[i]) continue;
        const r = shut(y, true);
        if (r.c < best.c - 1e-3) {
          [x, best, any] = [y, r, true];
          keep();
          break;
        }
      }
    if (!any) k /= 2;
  }
  // com a mão no lugar, cada dedo procura de novo desde o começo
  const end = shut(x, false);
  if (end.c < best.c) best = end;
  const r: Grip = { ...moved(x), curl: {} as Grip['curl'], gap: {} as Grip['gap'], sunk: {} as Grip['sunk'], cost: best.c };
  for (const d of DIGITS) [r.curl[d], r.gap[d], r.sunk[d]] = [best.q[d].bend, best.q[d].gap, best.q[d].sunk];
  return r;
}
/** mistura de duas pegadas, junta por junta */
export const mixBend = (a: Bend, b: Bend, k: number): Bend => a.map((x, i) => M.lerp(x, b[i], k)) as Bend;
/** esferas da mão fechada nas coordenadas do objeto, para conferir ou desenhar a pegada */
export function handSamples(
  H: HandModel,
  g: Grip,
): { digits: Record<Digit, { p: V3; r: number }[]>; palm: V3[]; web: { p: V3; r: number }; wrist: V3 } {
  const X = matrix(H, g);
  const digits = {} as Record<Digit, { p: V3; r: number }[]>;
  for (const d of DIGITS) digits[d] = samples(H.digits[d], X, g.curl[d]);
  return {
    digits,
    palm: H.palm.map((p) => M.xf(X, p)),
    web: { p: M.xf(X, H.web.p), r: H.web.r },
    wrist: M.xf(X, H.C),
  };
}
/** a mão já fechada como se fosse um objeto, para a outra pegar por cima dela */
export function handBody(H: HandModel, g: Grip): Dist {
  const { digits, palm, web, wrist } = handSamples(H, g),
    n = M.norm(g.palm),
    k = H.long / 0.109,
    // cada dedo é uma corrente de cápsulas; a palma tem a carne atrás da face medida
    C: [V3, V3, number, number][] = DIGITS.flatMap((d) => digits[d].slice(1).map((q, i) => [digits[d][i].p, q.p, digits[d][i].r, q.r])),
    in_ = (p: V3) => M.sub(p, M.mul(n, 0.014 * k));
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++) {
      const a = in_(palm[4 * r + c]);
      if (c < 3) C.push([a, in_(palm[4 * r + c + 1]), 0.014 * k, 0.014 * k]);
      C.push([a, r < 2 ? in_(palm[4 * r + c + 4]) : digits[DIGITS[c + 1]][0].p, 0.014 * k, r < 2 ? 0.014 * k : digits[DIGITS[c + 1]][0].r]);
    }
  C.push(
    [digits.thumb[0].p, in_(palm[0]), digits.thumb[0].r, 0.014 * k],
    [wrist, wrist, 0.032 * k, 0.032 * k],
    [web.p, digits.thumb[2].p, web.r, digits.thumb[2].r],
  );
  // conta solta, sem criar vetores: ela roda centenas de milhares de vezes por pegada
  const F = Float64Array.from(
    C.flatMap(([a, b, ra, rb]) => {
      const e = M.sub(b, a);
      return [...a, ...e, 1 / (M.dot(e, e) || 1e-12), ra, rb - ra];
    }),
  );
  return ([x, y, z]) => {
    let d = Infinity;
    for (let i = 0; i < F.length; i += 9) {
      const px = x - F[i],
        py = y - F[i + 1],
        pz = z - F[i + 2],
        ex = F[i + 3],
        ey = F[i + 4],
        ez = F[i + 5],
        u = (px * ex + py * ey + pz * ez) * F[i + 6],
        t = u < 0 ? 0 : u > 1 ? 1 : u,
        qx = px - ex * t,
        qy = py - ey * t,
        qz = pz - ez * t,
        v = Math.sqrt(qx * qx + qy * qy + qz * qz) - F[i + 7] - F[i + 8] * t;
      if (v < d) d = v;
    }
    return d;
  };
}
