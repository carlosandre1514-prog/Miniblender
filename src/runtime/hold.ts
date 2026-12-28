/**
 * Medidas de uma arma para quem a segura: onde cada mão pega e a espessura ali. Tudo em metros, a partir do centro da empunhadura,
 * nos eixos dos modelos de arma (x = cano, y = para cima, z = lado direito).
 */
import * as M from '../kernel/math.ts';
import type { Mesh } from '../kernel/mesh.ts';
import {
  type Bend,
  type Digit,
  type Dist,
  grasp,
  type Grip,
  handBody,
  handSamples,
  type HandModel,
  type Reach,
  seat,
  type Slab,
  slabs,
  slice,
} from './grasp.ts';

type V3 = M.V3;
type Side = 'L' | 'R';

/** forma da arma em fatias (veja measureGun) */
export interface GunShape {
  /** empunhadura */ grip: Slab[];
  /** guarda-mão, onde a mão de apoio segura */ guard: Slab[];
  /** carregador, no lugar */ mag: Slab[];
  /** o resto: os dedos não atravessam */ rest: Slab[];
}
/** distância até a arma de verdade: inteira, sem o carregador, só o cabo e só o guarda-mão */
export interface GunField {
  whole: Dist;
  bare: Dist;
  grip: Dist;
  guard: Dist;
}
/** medidas da arma, a partir do centro da empunhadura, em metros (x = cano, y = para cima) */
export interface GunHold {
  /** centro do guarda-mão onde a mão de apoio segura: à frente e acima da empunhadura */ support?: [number, number];
  /** meia espessura do guarda-mão */ girth?: number;
  /** quantos graus a empunhadura se inclina para trás */ rake?: number;
  /** da empunhadura até a chapa da soleira; 0 = pistola */ stock?: number;
  /** altura do cano e da mira sobre a empunhadura */ bore?: number;
  sight?: number;
  /** ocular da mira, à frente (+) ou atrás (−) da empunhadura */ eyepiece?: number;
  /** boca do carregador em relação à empunhadura */ mag?: [number, number];
  /** face do gatilho, onde a polpa do dedo encosta */ trigger?: [number, number];
  /** por onde a mão de apoio abraça o guarda-mão: 0 = por baixo, 90 = pelo lado esquerdo, com o polegar para cima */ wrap?: number;
  /** ângulo entre os dedos dela e o cano: 90 = de través, 0 = ao longo dele */ slant?: number;
  /** face do retém do carregador, que o indicador direito aperta; sem isso, o dedo não o procura */ release?: V3 | null;
  /** face do retém do ferrolho, que o polegar esquerdo aperta */ catch?: V3 | null;
  /** a arma medida em fatias; sem isso, uma arma comum com as medidas acima */ shape?: GunShape | null;
}
export const HOLD: Required<GunHold> = {
  support: [0.21, 0.078],
  girth: 0.034,
  rake: 20,
  stock: 0.25,
  bore: 0.078,
  sight: 0.145,
  eyepiece: -0.03,
  mag: [0.11, 0.0],
  trigger: [0.05, 0.02],
  wrap: 35,
  slant: 53,
  release: null,
  catch: null,
  shape: null,
};
/** uma pistola comum de tamanho de serviço */
export const HANDGUN: GunHold = {
  support: [0.03, 0],
  girth: 0.03,
  rake: 21,
  stock: 0,
  bore: 0.07,
  sight: 0.086,
  eyepiece: -0.026,
  mag: [0.002, -0.045],
  trigger: [0.07, 0.028],
};
/** caixa de cantos quebrados: u = de través, z = largura */
const box = (u: number, z: number, c = 0.35): number[] => {
  const k = c * Math.min(u, z);
  return [u, k - z, u, z - k, u - k, z, k - u, z, -u, z - k, -u, k - z, k - u, -z, u - k, -z];
};
/** arma comum com estas medidas, para quando ninguém mediu a de verdade */
export function plainGun(h: Required<GunHold>): GunShape {
  const a = 90 - h.rake,
    [tx, ty] = h.trigger,
    e: [number, number] = [Math.cos(a * M.DEG), Math.sin(a * M.DEG)],
    pistol = !h.stock,
    ring = Array.from({ length: 12 }, (_, i) => h.girth * (i % 2 ? Math.sin((i >> 1) * 60 * M.DEG) : Math.cos((i >> 1) * 60 * M.DEG)));
  if (pistol)
    return {
      grip: [{ at: [e[0] * -0.006, e[1] * -0.006], axis: a, h: 0.044, poly: box(0.026, 0.0155) }],
      guard: [],
      mag: [{ at: [e[0] * -0.052, e[1] * -0.052], axis: a, h: 0.004, poly: box(0.026, 0.0155) }],
      rest: [
        { at: [0.06, h.bore - 0.009], axis: 0, h: 0.095, poly: box(0.022, 0.014) },
        { at: [tx - 0.007, ty - 0.017], axis: 0, h: 0.032, poly: box(0.003, 0.0085) },
        { at: [tx + 0.024, ty], axis: 90, h: 0.015, poly: box(0.004, 0.0085) },
        { at: [tx - 0.004, ty + 0.004], axis: 90, h: 0.012, poly: box(0.004, 0.0035) },
      ],
    };
  return {
    grip: [{ at: [e[0] * -0.018, e[1] * -0.018], axis: a, h: 0.046, poly: box(0.024, 0.014) }],
    guard: [{ at: [h.support[0] + 0.03, h.support[1]], axis: 0, h: 0.12, poly: ring }],
    mag: [{ at: [h.mag[0] + 0.018, h.mag[1] - 0.07], axis: 97, h: 0.085, poly: box(0.031, 0.012, 0.3) }],
    rest: [
      { at: [h.mag[0] / 2, h.bore - 0.006], axis: 0, h: h.mag[0] / 2 + 0.06, poly: box(0.036, 0.019) },
      { at: [h.trigger[0] + 0.02, h.trigger[1] - 0.019], axis: 0, h: 0.028, poly: box(0.004, 0.008) },
      { at: [h.trigger[0] - 0.004, h.trigger[1] + 0.004], axis: 90, h: 0.012, poly: box(0.004, 0.0035) },
    ],
  };
}
/**
 * Mede uma arma de verdade, já nos eixos de arma e com a origem no centro da empunhadura: corta em fatias a empunhadura, o
 * guarda-mão, o carregador e o resto, e guarda o contorno de cada uma. parts separa as peças que se mexem.
 */
export function measureGun(body: Mesh, o: GunHold = {}, parts: { mag?: Mesh; trigger?: Mesh } = {}): GunShape {
  const h = { ...HOLD, ...o },
    [sx, sy] = h.support,
    [mx, my] = h.mag,
    top = h.bore + 0.034,
    side = 1.25 * h.girth,
    // onde a empunhadura acaba e começa o corpo da arma
    neck = h.trigger[1] + 0.013;
  return {
    grip: slice(body, { axis: 90 - h.rake, from: -0.067, to: 0.033, n: 7, x: [-0.06, h.trigger[0] - 0.008], y: [-0.09, neck + 0.003] }),
    guard: slice(body, { axis: 0, from: sx - 0.045, to: sx + 0.205, n: 7, y: [sy - side, sy + side], z: [-side, side], sides: 32 }),
    mag: parts.mag ? slice(parts.mag, { axis: 100, from: my - 0.18, to: my, n: 12, sides: 14 }) : [],
    rest: [
      ...slice(body, { axis: 0, from: -0.045, to: mx - 0.03, n: 4, y: [neck, top], sides: 18 }),
      ...slice(body, { axis: 0, from: mx - 0.03, to: sx - 0.045, n: 2, y: [my - 0.03, top], sides: 18 }),
      ...slice(body, {
        axis: 0,
        from: h.trigger[0] - 0.01,
        to: mx - 0.03,
        n: 1,
        y: [h.trigger[1] - 0.024, h.trigger[1] - 0.013],
        sides: 8,
      }),
      // o que pende na frente: punho vertical, lanterna, bipé
      ...slice(body, { axis: 90, from: sy - side - 0.13, to: sy - side, n: 4, x: [sx + 0.08, sx + 0.25], z: [-side, side], sides: 8 }),
      ...slice(body, { axis: 0, from: sx + 0.08, to: sx + 0.32, n: 4, z: [-0.12, -side], sides: 8 }),
      ...(parts.trigger ? slice(parts.trigger, { axis: 90, from: h.trigger[1] - 0.016, to: neck, n: 3, sides: 6 }) : []),
    ],
  };
}

/** o mesmo para uma pistola: o punho com a base do carregador, a armação com o ferrolho, o guarda-mato e o gatilho */
export function measurePistol(body: Mesh, o: GunHold = {}, parts: { mag?: Mesh; trigger?: Mesh } = {}): GunShape {
  const h = { ...HOLD, ...o },
    [tx, ty] = h.trigger,
    // por baixo da armação e do guarda-mato
    roof = ty + 0.01,
    floor = ty - 0.022;
  return {
    grip: slice(body, {
      axis: 90 - h.rake,
      from: -0.056,
      to: 0.04,
      n: 8,
      x: [-0.07, tx - 0.029],
      y: [-0.09, roof + 0.017],
      sides: 28,
      even: true,
    }),
    guard: [],
    mag: parts.mag ? slice(parts.mag, { axis: 90 - h.rake, from: -0.07, to: 0.08, n: 6, sides: 14 }) : [],
    rest: [
      ...slice(body, { axis: 0, from: -0.045, to: 0.17, n: 7, y: [roof - 0.002, h.sight + 0.002], sides: 20 }),
      ...slice(body, { axis: 0, from: tx - 0.04, to: tx + 0.032, n: 3, y: [floor - 0.004, floor + 0.012], sides: 10 }),
      ...slice(body, { axis: 90, from: floor + 0.006, to: roof + 0.002, n: 1, x: [tx + 0.016, tx + 0.034], sides: 10 }),
      ...(parts.trigger ? slice(parts.trigger, { axis: 90, from: ty - 0.016, to: roof, n: 2, sides: 8 }) : []),
    ],
  };
}

/** a mão direita na empunhadura, com o dedo ao longo da arma, no gatilho e apertando */
export interface TriggerGrip extends Grip {
  on: Bend;
  pulled: Bend;
  /** no retém do carregador */ release: Bend;
}
/** a mão no carregador: para onde ele entra na arma e o meio da base dele */
export interface MagGrip extends Grip {
  axis: V3;
  base: V3;
  /** meio e metade de cada lado do carregador, nos eixos da arma */ mid: V3;
  half: V3;
}
const all = (s: GunShape, mag = true): Slab[] => [...s.grip, ...s.guard, ...s.rest, ...(mag ? s.mag : [])];
/** as pegadas de uma arma por uma mão; cada uma é calculada uma vez só */
export class Grips {
  private hand: (s: Side) => HandModel;
  private h: Required<GunHold>;
  private shape: GunShape;
  private whole: Dist;
  private bare: Dist;
  private grip: Dist;
  private guard: Dist;
  private made = new Map<string, unknown>();
  /** f = a superfície de verdade, quando a arma foi medida inteira (veja measureWeapon); sem ela, valem as fatias */
  constructor(hand: (s: Side) => HandModel, h: Required<GunHold>, f?: GunField) {
    this.hand = hand;
    this.h = h;
    this.shape = h.shape ?? plainGun(h);
    this.whole = f?.whole ?? slabs(all(this.shape));
    this.bare = f?.bare ?? slabs(all(this.shape, false));
    this.grip = f?.grip ?? slabs(this.shape.grip);
    this.guard = f?.guard ?? slabs(this.shape.guard);
  }
  private once<T>(k: string, f: () => T): T {
    if (!this.made.has(k)) this.made.set(k, f());
    return this.made.get(k) as T;
  }
  /**
   * Palma atrás da empunhadura, três dedos em volta dela, polegar do outro lado. outward = quanto os nós dos dedos abrem para fora;
   * down = quanto os dedos descem em relação ao cano; from = de onde a mão começa a se ajeitar, em relação ao centro do cabo (o terceiro
   * número afasta o pulso para a direita, para a palma que fica mais por trás)
   */
  right(
    outward = this.h.stock ? 4 : 16,
    down = this.h.rake - (this.h.stock ? 18 : 28),
    from: [number, number, number?] = [0, 0],
  ): TriggerGrip {
    return this.once(`right ${outward} ${down} ${from}`, () => {
      const H = this.hand('R'),
        k = H.long / 0.109,
        [tx, ty] = this.h.trigger,
        pistol = !this.h.stock,
        // a linha dos nós dos dedos é oblíqua (uns 14°) e a empunhadura se inclina: os dedos descem quase toda a diferença
        dip = down * M.DEG,
        out = outward * M.DEG,
        // num punho deitado, de coronha, o pulso fica acima e atrás
        tilt = Math.max(0, down - 4) * M.DEG,
        f: V3 = [Math.cos(dip) * Math.cos(out), -Math.sin(dip) * Math.cos(out), Math.sin(out)],
        // a pistola fica na linha do antebraço, com o punho mais atrás e o polegar passando pelas costas do cabo
        start: Reach = {
          at: pistol
            ? [from[0] - 0.106 * k, from[1] - 0.018 * k, 0.014 * k + (from[2] ?? 0)]
            : [from[0] - 0.088 * k * Math.cos(tilt), from[1] + 0.088 * k * Math.sin(tilt), 0.024 * k + (from[2] ?? 0)],
          fingers: f,
          palm: [Math.sin(out), 0, -Math.cos(out)],
        },
        hold = this.grip,
        r = H.digits.index.r[2],
        touch = (d: number) => ({ mode: 'touch' as const, point: [tx + r - d, ty, 0.002] as V3, dir: [-0.15, 0, -1] as V3 }),
        fit = { hold, web: !pistol, high: 1.5 },
        // na pistola o polegar vai para a frente, por cima da outra mão; no fuzil ele abraça
        thumb = !pistol
          ? {}
          : { thumb: { mode: 'along' as const, dir: [1, 0.1, -0.05] as V3, point: [0.02 * k, ty + 0.006, -0.026] as V3, slack: 0.012 } },
        on = grasp(H, start, this.whole, {
          ...fit,
          slide: [0.015 * k, 0.012 * k, 0.015 * k],
          turn: [8, 8, 8],
          wish: { ...thumb, index: touch(0) },
        }),
        // a mão fica onde está; só o indicador muda
        place: Reach = { at: on.at, fingers: on.fingers, palm: on.palm },
        off = grasp(H, place, this.whole, { ...fit, wish: { ...thumb, index: { mode: 'along', dir: [1, 0.12, -0.03] } } }),
        // o gatilho anda uns 4 mm: a arma sem ele é que limita o dedo
        press = grasp(H, place, this.grip, { ...fit, wish: { ...thumb, index: touch(0.004) } }),
        b = this.h.release,
        drop = b
          ? grasp(H, place, this.whole, {
              ...fit,
              wish: { ...thumb, index: { mode: 'touch', point: [b[0], b[1], b[2] + r * 0.8], dir: [0.7, 0.35, -0.6] } },
            })
          : off;
      return {
        ...on,
        curl: { ...on.curl, index: off.curl.index },
        on: on.curl.index,
        pulled: press.curl.index,
        release: drop.curl.index,
      };
    });
  }
  /**
   * Pistola nas duas mãos: a palma esquerda preenche o lado livre do cabo, os dedos cruzam pela frente dos da direita, debaixo do
   * guarda-mato, e os dois polegares apontam para a frente. down = quanto os dedos descem, inward = quanto cruzam para a direita, roll =
   * quanto a palma gira em torno deles
   */
  both(down = 20, inward = 8, roll = -25): Grip {
    return this.once(`both ${down} ${inward} ${roll}`, () => {
      const H = this.hand('L'),
        k = H.long / 0.109,
        R = this.right(),
        D = handSamples(this.hand('R'), R).digits,
        other = handBody(this.hand('R'), R),
        all: Dist = (p) => Math.min(this.whole(p), other(p)),
        [a, b] = [down * M.DEG, inward * M.DEG],
        f: V3 = [Math.cos(a) * Math.cos(b), -Math.sin(a) * Math.cos(b), Math.sin(b)],
        n = M.xf(M.rotationAxis(f, roll * M.DEG), M.norm(M.sub([0, 0, 1], M.mul(f, f[2])))),
        // cada ponta chega à frente do nó do dedo que fica por baixo
        over = (d: Digit, e: Digit) => ({
          mode: 'wrap' as const,
          point: M.add(M.mix(D[d][2].p, D[e][2].p, 0.5), [D[d][2].r + 0.009 * k, 0, 0]),
          slack: 0.014 * k,
        }),
        // a base dos dedos começa na quina da frente, à esquerda
        corner: V3 = [Math.max(...D.middle.map((q) => q.p[0])) + 0.002, -0.01 * k, -0.026 * k],
        start: Reach = { at: M.sub(corner, M.add(M.mul(f, 0.1 * k), M.mul(n, 0.027 * k))), fingers: f, palm: n };
      return grasp(H, start, all, {
        slide: [0.02 * k, 0.014 * k, 0.02 * k],
        turn: [12, 12, 12],
        wish: {
          thumb: { mode: 'along', dir: [1, 0.08, 0.02], point: [this.h.trigger[0], this.h.trigger[1] + 0.014, -0.026], slack: 0.016 },
          index: over('middle', 'middle'),
          middle: over('middle', 'ring'),
          ring: over('ring', 'pinky'),
          pinky: over('pinky', 'pinky'),
        },
      });
    });
  }
  /** mão de apoio: no guarda-mão da arma longa, por cima da mão direita na pistola */
  support(wrap = this.h.wrap, slant = this.h.slant, x = this.h.support[0]): Grip {
    // na pistola, se o primeiro jeito não assenta bem, vale o melhor de três
    if (!this.h.stock)
      return this.once('support', () => {
        let g = this.both();
        for (const o of [
          [20, 8, -15],
          [10, 8, -25],
        ]) {
          if (g.cost < 7) break;
          const q = this.both(...(o as [number, number, number]));
          if (q.cost < g.cost) g = q;
        }
        return g;
      });
    return this.once(`support ${wrap} ${slant} ${x}`, () => {
      const H = this.hand('L'),
        k = H.long / 0.109,
        [cw, sw, cs, ss] = [Math.cos(wrap * M.DEG), Math.sin(wrap * M.DEG), Math.cos(slant * M.DEG), Math.sin(slant * M.DEG)],
        n: V3 = [0, cw, sw],
        f: V3 = [cs, -sw * ss, cw * ss],
        r = this.h.girth + 0.024 * k,
        y = this.h.support[1],
        start: Reach = {
          at: [x - 0.075 * k * f[0], y - r * n[1] - 0.075 * k * f[1], -r * n[2] - 0.075 * k * f[2]],
          fingers: f,
          palm: n,
        };
      return grasp(H, seat(H, start, this.whole), this.whole, {
        hold: this.guard,
        slide: [0.01 * k, 0.008 * k, 0.012 * k],
        turn: [6, 6, 6],
      });
    });
  }
  /**
   * Mão esquerda no carregador, do jeito que serve na arma, no caminho e no bolso do peito, sem esbarrar no colete nem forçar o braço:
   * a base assenta na palma e os dedos fecham pela frente e pela direita
   */
  magazine(): MagGrip {
    return this.once('magazine', () => {
      const H = this.hand('L'),
        k = H.long / 0.109,
        S = this.shape.mag.length ? this.shape.mag : plainGun(this.h).mag,
        low = S.reduce((a, b) => (b.at[1] < a.at[1] ? b : a)),
        a = low.axis * M.DEG,
        axis: V3 = [Math.cos(a), Math.sin(a), 0],
        base = M.sub([...low.at, 0], M.mul(axis, low.h)),
        // dedos quase ao longo do cano, 20° para a direita; a palma olha para cima, 28° virada para a esquerda
        [up, over, roll] = [6 * M.DEG, 20 * M.DEG, 28 * M.DEG],
        f: V3 = [Math.cos(up) * Math.cos(over), Math.sin(up) * Math.cos(over), Math.sin(over)],
        n0 = M.norm(M.sub([0, 1, 0], M.mul(f, f[1]))),
        n1 = M.cross(f, n0),
        n = M.sub(M.mul(n0, Math.cos(roll)), M.mul(n1, Math.sin(roll) * Math.sign(n1[2]))),
        target = M.add(M.add(base, M.mul(axis, 0.045 * k * Math.sin(roll))), [0, 0, 0.012 * k * Math.sin(roll)]),
        start: Reach = { at: M.sub(target, M.add(M.mul(f, 0.078 * k), M.mul(n, 0.03 * k))), fingers: f, palm: n },
        hold = slabs(S),
        // caixa de todas as fatias
        lo: V3 = [Infinity, Infinity, Infinity],
        hi: V3 = [-Infinity, -Infinity, -Infinity];
      for (const { at, axis: g, h, poly } of S)
        for (let i = 0; i < poly.length; i += 2)
          for (const e of [h, -h]) {
            const [c, s] = [Math.cos(g * M.DEG), Math.sin(g * M.DEG)],
              q = [at[0] + c * e - s * poly[i], at[1] + s * e + c * poly[i], poly[i + 1]];
            q.forEach((v, j) => ([lo[j], hi[j]] = [Math.min(lo[j], v), Math.max(hi[j], v)]));
          }
      return {
        ...grasp(H, seat(H, start, hold), this.whole, { hold, slide: [0.015 * k, 0.012 * k, 0.015 * k], turn: [10, 10, 10] }),
        axis,
        base,
        mid: M.mix(lo, hi, 0.5),
        half: M.mul(M.sub(hi, lo), 0.5),
      };
    });
  }
  /** mão esquerda aberta do lado esquerdo do alojamento, com o polegar no retém do ferrolho; off = o polegar ainda sem encostar */
  boltCatch(): Grip & { off: Bend } {
    return this.once('boltCatch', () => {
      const H = this.hand('L'),
        k = H.long / 0.109,
        T = H.digits.thumb,
        r = T.r[2],
        c = this.h.catch ?? [this.h.mag[0] - 0.012, this.h.bore - 0.022, -0.0175],
        // dedos para a frente e para cima, abrindo 20° para fora; a palma olha para a arma
        [up, over, roll] = [50 * M.DEG, -20 * M.DEG, -10 * M.DEG],
        f: V3 = [Math.cos(up) * Math.cos(over), Math.sin(up) * Math.cos(over), Math.sin(over)],
        n = M.xf(M.rotationAxis(f, roll), M.norm(M.sub([0, 0, 1], M.mul(f, f[2])))),
        t = M.neg(M.cross(f, n)),
        tip = M.sub(T.tip, H.C),
        reach = M.add(M.mul(f, M.dot(tip, H.f) * 0.96), M.add(M.mul(n, M.dot(tip, H.n)), M.mul(t, M.dot(tip, H.t)))),
        hold = slabs([...this.shape.mag, ...this.shape.rest]),
        press = (d: number) => ({ mode: 'touch' as const, point: [c[0], c[1], c[2] - r * d] as V3, dir: [0, 0.6, 0.6] as V3 }),
        g = grasp(H, { at: M.sub([c[0], c[1], c[2] - r], reach), fingers: f, palm: n }, this.whole, {
          hold,
          slide: [0.03 * k, 0.03 * k, 0.03 * k],
          turn: [15, 15, 15],
          wish: { thumb: press(0.8) },
        }),
        // antes de apertar, o polegar passa por cima, sem encostar
        off = grasp(H, { at: g.at, fingers: g.fingers, palm: g.palm }, this.whole, { hold, wish: { thumb: press(2.4) } });
      return { ...g, off: off.curl.thumb };
    });
  }
  /** só a arma, com ou sem carregador: para conferir a folga de outra pegada */
  dist(mag = true): Dist {
    return mag ? this.whole : this.bare;
  }
}
export type Curls = Record<Digit, Bend>;
