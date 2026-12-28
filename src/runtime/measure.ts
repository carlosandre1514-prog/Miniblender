/**
 * Mede uma arma pronta para as mãos: acha sozinho o eixo e a grossura do cabo, a face do gatilho, o guarda-mão e o carregador.
 * Só precisa da malha e dos dois pontos onde as mãos ficam. Tudo em metros, nos eixos das armas (x = cano, y = para cima, z = direita).
 */
import * as M from '../kernel/math.ts';
import { Mesh } from '../kernel/mesh.ts';
import { field } from './field.ts';
import { type Dist, slice } from './grasp.ts';
import { fullHold } from './body.ts';
import type { GunField, GunHold } from './hold.ts';

type V3 = M.V3;
export interface WeaponParts {
  /** a arma inteira, sem munição, em triângulos soltos [ax … cz] */ all: ArrayLike<number>;
  mag?: ArrayLike<number>;
  trigger?: ArrayLike<number>;
  /** só as peças que não se mexem: é nelas que o cabo está */ fixed?: ArrayLike<number>;
}
export interface WeaponMeasure {
  hold: Required<GunHold>;
  field: GunField;
  /** centro medido do cabo, a partir do ponto dado, e até que altura dele a mão pode subir */ centre: [number, number];
  top: number;
  /** cabo de baixo para cima: altura ao longo do eixo, fundura (frente a trás), largura e volta, em metros */
  grip: { t: number; deep: number; wide: number; round: number }[];
  /** guarda-mão de trás para a frente: distância do cabo, altura, largura e volta */
  guard: { x: number; tall: number; wide: number; round: number; low: number }[];
  /** carregador: fundura e largura */ mag: { deep: number; wide: number } | null;
  /** a mesma medida com a mão de apoio a outra distância do cabo */ at: (x: number) => WeaponMeasure;
}
export const shifted = (T: ArrayLike<number>, o: V3): Float32Array => Float32Array.from(T, (v, i) => v - o[i % 3]);
const soup = (T: Float32Array): Mesh => {
  const n = T.length / 9;
  return new Mesh(
    T,
    Uint32Array.from({ length: n + 1 }, (_, i) => 3 * i),
    Uint32Array.from({ length: 3 * n }, (_, i) => i),
  );
};
/** corte por um plano que passa em o, com os lados u e z: fundura, largura e volta do pedaço que contém o meio */
function cut(d: Dist, o: V3, u: V3, max: number): { a: number; b: number; wide: number; area: number; round: number } | null {
  const st = 0.001,
    at = (s: number, z: number): V3 => [o[0] + u[0] * s, o[1] + u[1] * s, o[2] + z],
    run = (g: number) => {
      let s = 0;
      while (Math.abs(s) < max && d(at(s + g * st, 0)) < 0) s += g * st;
      return s;
    };
  if (d(o) >= 0) return null;
  const a = run(-1),
    b = run(1),
    L: [number, number, number][] = [];
  let wide = 0,
    area = 0;
  for (let s = a; s <= b + 1e-9; s += st) {
    let [z0, z1] = [0, 0];
    while (z1 < 0.06 && d(at(s, z1 + st)) < 0) z1 += st;
    while (z0 > -0.06 && d(at(s, z0 - st)) < 0) z0 -= st;
    wide = Math.max(wide, z1 - z0 + st);
    area += (z1 - z0 + st) * st;
    L.push([s, z0 - st / 2, z1 + st / 2]);
  }
  // a volta: por um lado, pelo outro e as duas tampas
  let round = L[0][2] - L[0][1] + L[L.length - 1][2] - L[L.length - 1][1];
  for (let i = 1; i < L.length; i++) round += Math.hypot(st, L[i][1] - L[i - 1][1]) + Math.hypot(st, L[i][2] - L[i - 1][2]);
  return { a, b, wide, area, round };
}
export interface MeasureOpts extends GunHold {
  /** até onde a mão de apoio alcança à frente do cabo */ reach?: number;
}
export function measureWeapon(p: WeaponParts, right: V3, left: V3, o: MeasureOpts = {}): WeaponMeasure {
  const all = shifted(p.all, right),
    whole = field(all, { min: [-0.2, -0.26, -0.12], max: [0.56, 0.2, 0.12] }),
    // a alavanca de uma carabina passa por baixo do punho da coronha e não é cabo
    stem = p.fixed ? field(shifted(p.fixed, right), { min: [-0.15, -0.14, -0.05], max: [0.12, 0.14, 0.05] }) : whole;
  // cabo: o corte mais fino que passa pelo meio é o que está de través
  let c: [number, number] = [0, 0],
    axis = 70;
  for (let y = 0; stem([c[0], c[1], 0]) >= 0 && y < 0.06; y += 0.002)
    for (const g of [1, -1]) for (const h of [0, 1, -1]) if (stem([h * y, g * y, 0]) < stem([c[0], c[1], 0])) c = [h * y, g * y];
  // se o ponto dado caiu fora do cabo, vai para o miolo dele
  if (c[0] || c[1])
    for (let k = 0; k < 40; k++) {
      const d = stem([...c, 0]),
        n = [
          [0.001, 0],
          [-0.001, 0],
          [0, 0.001],
          [0, -0.001],
        ]
          .map(([x, y]): [number, number] => [c[0] + x, c[1] + y])
          .reduce((a, b) => (stem([...b, 0]) < stem([...a, 0]) ? b : a));
      if (stem([...n, 0]) >= d - 1e-5) break;
      c = n;
    }
  const across = (a: number): V3 => [-Math.sin(a * M.DEG), Math.cos(a * M.DEG), 0],
    along = (a: number): V3 => [Math.cos(a * M.DEG), Math.sin(a * M.DEG), 0];
  for (let i = 0; i < 5; i++) {
    let best = Infinity;
    const from = i ? axis - 12 : 12,
      to = i ? axis + 12 : 105;
    let mid = 0;
    for (let a = from; a <= to; a += i ? 1 : 3) {
      const k = cut(stem, [...c, 0], across(a), 0.09);
      if (k && k.area < best) [best, axis, mid] = [k.area, a, (k.a + k.b) / 2];
    }
    const u = across(axis),
      n: [number, number] = [c[0] + u[0] * mid, c[1] + u[1] * mid];
    // num sulco da empunhadura o meio pode cair do lado de fora: fica o de antes
    if (stem([...n, 0]) < -0.001) c = n;
  }
  // uma média de cortes vizinhos firma o eixo: um sulco de dedo não entorta a medida
  const e = along(axis),
    q = across(axis),
    thin = cut(stem, [...c, 0], q, 0.09)!,
    G: WeaponMeasure['grip'] = [];
  for (let t = -0.07; t <= 0.0451; t += 0.005) {
    const k = cut(stem, [c[0] + e[0] * t, c[1] + e[1] * t, 0], q, 0.12);
    if (k) G.push({ t, deep: k.b - k.a, wide: k.wide, round: k.round });
  }
  // onde o cabo acaba e começa o corpo da arma: a fundura passa muito da menor
  const top = Math.min(0.045, ...G.filter((k) => k.t > 0.01 && k.deep > 1.55 * (thin.b - thin.a)).map((k) => k.t - 0.005));
  // gatilho: a face da frente, um pouco abaixo do meio
  let trigger = o.trigger;
  if (!trigger && p.trigger?.length) {
    const T = shifted(p.trigger, right);
    let [y0, y1] = [Infinity, -Infinity];
    const P: V3[] = [];
    for (let i = 0; i < T.length; i += 9) {
      // pontos por dentro de cada triângulo: a face costuma ter poucos cantos
      const v = [0, 3, 6].map((k) => [T[i + k], T[i + k + 1], T[i + k + 2]] as V3);
      for (const [a, b] of [
        [1, 0],
        [0, 1],
        [0, 0],
        [0.5, 0.5],
        [0.5, 0],
        [0, 0.5],
        [0.33, 0.33],
      ])
        P.push(M.add(M.mul(v[0], a), M.add(M.mul(v[1], b), M.mul(v[2], 1 - a - b))));
    }
    // só a parte que aparece abaixo do corpo da arma
    const body = P.filter((v) => Math.abs(v[2]) < 0.007 && v[1] > -0.03);
    for (const v of body) [y0, y1] = [Math.min(y0, v[1]), Math.max(y1, v[1])];
    const h = y0 + Math.min(0.012, 0.42 * (y1 - y0)),
      near = body.filter((v) => Math.abs(v[1] - h) < 0.0035);
    trigger = [Math.max(...near.map((v) => v[0])), h];
  }
  trigger ??= [0.05, 0.02];
  // carregador: por onde ele entra na arma
  let mag = o.mag,
    ms: WeaponMeasure['mag'] = null;
  const MT = p.mag?.length ? shifted(p.mag, right) : null,
    MM = MT && soup(MT);
  if (MT) {
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let i = 0; i < MT.length; i += 3) {
      [x0, x1] = [Math.min(x0, MT[i]), Math.max(x1, MT[i])];
      [y0, y1] = [Math.min(y0, MT[i + 1]), Math.max(y1, MT[i + 1])];
    }
    // o corpo da arma sem ele: a altura da boca é onde o corpo começa
    const top = MT.filter((_, i) => i % 3 === 0 && MT[i + 1] > y1 - 0.02),
      mx = top.reduce((a, b) => a + b, 0) / top.length;
    mag ??= [mx, 0];
  }
  mag ??= [0.13, 0];
  // guarda-mão: cortes de través no cano, do carregador para a frente
  const W: WeaponMeasure['guard'] = [],
    section = (x: number) => {
      // o pedaço de baixo que não é bipé nem zarelho: o mais perto da altura da mão
      let y = left[1] - right[1] + 0.012;
      for (let k = 0; whole([x, y, 0]) >= 0 && k < 40; k++) y += 0.0015;
      return cut(whole, [x, y, 0], [0, 1, 0], 0.12) && { ...cut(whole, [x, y, 0], [0, 1, 0], 0.12)!, y };
    };
  for (let x = 0.12; x <= 0.5; x += 0.01) {
    const k = section(x);
    if (k) W.push({ x, tall: k.b - k.a, wide: k.wide, round: k.round, low: k.y + k.a });
  }
  const shape = {
    grip: [],
    guard: [],
    rest: [],
    mag: MM ? slice(MM, { axis: 100, from: mag[1] - 0.24, to: mag[1] + 0.03, n: 14, sides: 14 }) : [],
  };
  if (MM) {
    const D = field(MT!, { min: [mag[0] - 0.1, -0.26, -0.05], max: [mag[0] + 0.12, 0.12, 0.05] }),
      a = MT!.reduce((m, v, i) => (i % 3 === 1 ? Math.min(m, v) : m), Infinity),
      y = (a + mag[1]) / 2;
    let x = mag[0];
    for (let k = 0; D([x, y, 0]) >= 0 && k < 60; k++) x += 0.001;
    const k = cut(D, [x, y, 0], [1, 0, 0], 0.1);
    if (k) ms = { deep: k.b - k.a, wide: k.wide };
  }
  const box = (p: V3, a: V3, b: V3) => Math.max(a[0] - p[0], p[0] - b[0], a[1] - p[1], p[1] - b[1], a[2] - p[2], p[2] - b[2]),
    // o que a mão direita abraça: só o cabo, sem o corpo, o guarda-mato e a coronha
    grip: Dist = (p) => {
      const t = (p[0] - c[0]) * e[0] + (p[1] - c[1]) * e[1],
        u = (p[0] - c[0]) * q[0] + (p[1] - c[1]) * q[1];
      return Math.max(stem(p), t - top - 0.004, -0.085 - t, u - thin.b - 0.02, thin.a - 0.02 - u);
    },
    at = (sx: number): WeaponMeasure => {
      const s = section(sx)!,
        tall = s.b - s.a,
        girth = Math.min(s.wide, tall) / 2,
        guard: Dist = (p) => Math.max(whole(p), box(p, [sx - 0.07, -1, -1], [sx + 0.18, 1, 1]));
      return {
        hold: fullHold({
          ...o,
          support: [sx, s.y + s.a + Math.min(tall / 2, 1.1 * girth)],
          girth,
          rake: 90 - axis,
          trigger,
          mag,
          shape,
        }),
        field: { whole, bare: whole, grip, guard },
        centre: c,
        top,
        grip: G,
        guard: W,
        mag: ms,
        at,
      };
    };
  return at(o.support?.[0] ?? Math.min(o.reach ?? 0.285, left[0] - right[0] - 0.03));
}
