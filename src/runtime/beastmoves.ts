/**
 * Movimentos de monstro para qualquer humanoide: respirar pesado, andar pesado, investida, rugido, garra, pancada no chão, mordida,
 * levar golpe, cair e bater asas. Quem tem mandíbula, cauda e asas mexe com elas; em quem não tem, o resto do corpo faz o mesmo.
 */
import * as M from '../kernel/math.ts';
import {
  between,
  breathe,
  type Build,
  type Ctx,
  foot,
  gait,
  type HandGoal,
  hump,
  keyed,
  type Library,
  look,
  S,
  sgn,
  SIDES,
  TAU,
  toGoal,
} from './body.ts';
import { RUN, WALK } from './rifle.ts';
import type { Posing } from './rig.ts';

type V3 = M.V3;
/** mandíbula aberta, em graus; quem não tem o osso ignora */
const jaw = (p: Posing, a: number) => {
  if (p.has('jaw')) p.turn('jaw', [a, 0, 0]);
};
/** cauda: ergue (x) e vira (y) cada gomo, com atraso da raiz para a ponta */
const tail = (p: Posing, f: (i: number) => [number, number]) => {
  for (let i = 0; p.has('tail' + (i + 1)); i++) {
    const [x, y] = f(i);
    p.turn('tail' + (i + 1), [x, y, 0]);
  }
};
/** asas: sobe (graus) na raiz, no meio e na ponta; back leva para trás */
const wings = (p: Posing, a: number, b: number, c: number, back = 0) => {
  if (!p.has('wing1_L')) return;
  p.both('wing1', [0, back, a])
    .both('wing2', [0, back * 0.6, b])
    .both('wing3', [0, back * 0.4, c]);
};
/** vida própria do que balança atrás do corpo: entra em todo movimento que não mexeu nessas partes */
export function sway(p: Posing, t: number, k: number, m: { loop?: boolean; seconds: number }) {
  if (p.has('tail1') && !p.moved('tail1')) {
    // no ciclo a cauda fecha a volta junto com ele; nos outros ela sai do repouso e volta
    const n = m.loop ? Math.max(1, Math.round(m.seconds / 2.4)) : 0,
      e = m.loop ? 1 : S(0, 0.3, t) * (1 - S(m.seconds - 0.3, m.seconds, t));
    tail(p, (i) => {
      const a = (m.loop ? TAU * k * n : TAU * 0.6 * t) - 0.75 * i,
        w = e * (3 + 1.5 * i);
      return [0.35 * w * Math.sin(2 * a + 0.6), w * Math.sin(a)];
    });
  }
  if (p.has('wing1_L') && !p.moved('wing1_L')) {
    const n = m.loop ? Math.max(1, Math.round(m.seconds / 3.4)) : 0,
      e = m.loop ? 1 : S(0, 0.3, t) * (1 - S(m.seconds - 0.3, m.seconds, t)),
      a = m.loop ? TAU * k * n : TAU * 0.35 * t;
    wings(p, 2.6 * e * Math.sin(a), 1.8 * e * Math.sin(a - 0.7), 1.6 * e * Math.sin(a - 1.3), 2 * e * Math.sin(a - 0.4));
  }
}
/** pé no lugar do repouso, andando dz para a frente, dy para cima e com o calcanhar erguido */
const step = (p: Posing, c: Build, s: 'L' | 'R', dz = 0, up = 0, pitch = 0) => {
  const A = c.at('foot_' + s);
  foot(p, c, s, { x: A[0] * sgn(s), z: A[2] + dz * c.leg, up: up * c.leg, pitch });
};
const both = (p: Posing, c: Build, dz = 0, up = 0, pitch = 0) => SIDES.forEach((s) => step(p, c, s, dz, up, pitch));
const claw = (p: Posing, s: 'L' | 'R', k: number) =>
  p.curl(s, { thumb: 0.25 * k, index: 0.34 * k, middle: 0.38 * k, ring: 0.36 * k, pinky: 0.3 * k });
/** alvo da mão em relação ao ombro, em medidas do braço deste corpo; o lado direito é o espelho */
const goal = (p: Posing, c: Build, s: 'L' | 'R', at: V3, fingers: V3, palm: V3, pole: V3): HandGoal => {
  const g = sgn(s),
    a = p.point('upperarm_' + s, c.at('upperarm_' + s)),
    f = (v: V3): V3 => [v[0] * g, v[1], v[2]];
  return { at: M.add(a, M.mul(f(at), 0.448 * c.arm)), fingers: f(fingers), palm: f(palm), pole: f(pole) };
};
/** passada larga de quem é pesado */
const HEAVY = {
    ...WALK,
    stride: 1.4,
    stance: 0.65,
    lift: 0.085,
    heel: 34,
    strike: -14,
    drop: 0.075,
    bob: 0.03,
    sway: 0.05,
    yaw: 8,
    lean: 7,
  },
  RUSH = { ...RUN, stride: 2.7, lift: 0.27, lean: 27, yaw: 11, drop: 0.11, bob: 0.045 };

export const BEAST: Library = {
  'Respirar pesado': {
    seconds: 3.2,
    loop: true,
    group: 'Criatura',
    about: 'Parado, o peito enche e esvazia, os ombros sobem, os dedos mexem e a cabeça procura',
    f: (p, _t, k, { c }) => {
      const b = breathe(k),
        out = Math.max(0, -Math.sin(TAU * k + 0.35)),
        w = breathe(k + 0.2);
      p.move('hips', [0.012 * w * c.leg, (-0.022 + 0.006 * b) * c.leg, 0]).turn('hips', [1.5, 1.2 * w, 0.8 * w]);
      p.turn('spine', [1.4 - 0.8 * b, -0.6 * w, -0.7 * w]).turn('chest', [-3.4 * b, -0.8 * w, -0.3 * w]);
      p.both('clavicle', [0, -1.5 * b, 3.4 * b])
        .both('upperarm', [1.6 * b, 0, 3 + 2.4 * b])
        .both('forearm', [-7 - 3.4 * b, 0, 0]);
      look(p, 1.4 * b, 8 * Math.sin(TAU * k + 0.8), 2 * Math.sin(TAU * k + 2));
      jaw(p, 3 + 6 * out);
      SIDES.forEach((s, i) => claw(p, s, 0.35 + 0.35 * Math.sin(TAU * (2 * k + 0.2 * i))));
      both(p, c);
    },
  },
  'Andar pesado': {
    seconds: 1.36,
    loop: true,
    group: 'Criatura',
    speed: [1.03, 0],
    about: 'Passo de quem pesa muito: o corpo inteiro balança e os braços vão junto',
    cues: [
      [0, 'Pé esquerdo no chão'],
      [0.68, 'Pé direito no chão'],
    ],
    f: (p, _t, k, { c }) => {
      const a = TAU * k;
      gait(p, c, k, { ...HEAVY, width: 0.105 });
      p.turn('chest', [1.5 * Math.cos(2 * a), 0, -3.5 * Math.sin(a)]);
      SIDES.forEach((s) => {
        const q = Math.cos(a + (s === 'L' ? 0 : Math.PI)),
          g = sgn(s);
        p.turn('clavicle_' + s, [0, q * 5, g * 2 * Math.cos(2 * a)]);
        p.turn('upperarm_' + s, [q * 24, 0, g * (5 + 2 * Math.cos(2 * a))]).turn('forearm_' + s, [-(14 + 16 * (0.5 - 0.5 * q)), 0, 0]);
        claw(p, s, 0.45);
      });
      look(p, 2 + 2.4 * Math.cos(2 * a + 0.7), 0, 1.6 * Math.sin(a));
      jaw(p, 4 + 2.5 * Math.cos(2 * a));
    },
  },
  Investida: {
    seconds: 0.66,
    loop: true,
    group: 'Criatura',
    speed: [4.1, 0],
    about: 'Corre para cima do inimigo, inclinado para a frente e com a boca aberta',
    cues: [
      [0, 'Pé esquerdo no chão'],
      [0.33, 'Pé direito no chão'],
    ],
    f: (p, _t, k, { c }) => {
      const a = TAU * k;
      gait(p, c, k, { ...RUSH, width: 0.09 });
      SIDES.forEach((s) => {
        const q = Math.cos(a + (s === 'L' ? 0 : Math.PI)),
          g = sgn(s);
        p.turn('clavicle_' + s, [0, q * 7, 0]);
        p.turn('upperarm_' + s, [q * 44 - 8, 0, g * 14]).turn('forearm_' + s, [-(46 + 30 * (0.5 - 0.5 * q)), 0, 0]);
        claw(p, s, 1);
      });
      look(p, 6 + 2 * Math.cos(2 * a));
      jaw(p, 15 + 4 * Math.cos(2 * a));
      wings(p, 16 + 4 * Math.sin(2 * a), 6, 4, 14);
      tail(p, (i) => [7 - 1.2 * i, 5 * Math.sin(a - 0.8 * i)]);
    },
  },
  Rugir: {
    seconds: 3,
    group: 'Criatura',
    about: 'Encolhe, enche o peito e ruge de braços abertos',
    cues: [
      [0.95, 'Ruge'],
      [2.35, 'Fim do rugido'],
    ],
    f: (p, t, _k, { c }) => {
      const a = hump(t, 0, 0.55, 0.72, 0.98),
        r = hump(t, 0.76, 1.02, 2.2, 2.85),
        shake = r * Math.sin(TAU * 11 * t),
        turn = r * Math.sin(TAU * 0.75 * (t - 0.9));
      p.move('hips', [0, -(0.1 * a + 0.085 * r) * c.leg, (-0.05 * a + 0.05 * r) * c.leg]).turn('hips', [9 * a + 2 * r, 0, 0]);
      p.turn('spine', [15 * a - 8 * r, 0, 0]).turn('chest', [14 * a - 15 * r + 0.8 * shake, 5 * turn, 0]);
      p.both('clavicle', [0, 8 * a - 11 * r, 4 * a + 7 * r])
        .both('upperarm', [-16 * a + 30 * r, 0, -6 * a + 22 * r + 0.9 * shake])
        .both('forearm', [-34 * a - 62 * r, 0, 0])
        .both('hand', [-6 * a + 16 * r, 0, 0]);
      p.turn('neck', [8 * a + 16 * r, 4 * turn, 0]).turn('head', [6 * a - 30 * r + 0.7 * shake, 7 * turn, 0]);
      jaw(p, 34 * r + 2.2 * shake);
      SIDES.forEach((s) => claw(p, s, 1.6 * a + 0.5 * r));
      wings(p, 24 * r - 12 * a + shake, 12 * r - 10 * a, 10 * r, 10 * a - 8 * r);
      tail(p, (i) => [5 * r - 3 * a, (3 + 2 * i) * r * Math.sin(TAU * 1.6 * t - 0.7 * i)]);
      both(p, c);
    },
  },
  'Golpe de garra': {
    seconds: 1.2,
    group: 'Criatura',
    about: 'Arma o braço direito atrás da cabeça e rasga na diagonal, com um passo à frente',
    cues: [[0.44, 'Acerta']],
    f: (p, t, _k, { c }) => {
      const a = hump(t, 0, 0.26, 0.3, 0.46),
        r = hump(t, 0.3, 0.46, 0.62, 1.12),
        go = hump(t, 0.2, 0.42, 0.66, 1.1);
      p.move('hips', [0, -0.06 * (a + r) * c.leg, (-0.05 * a + 0.13 * r) * c.leg]).turn('hips', [4 * a + 8 * r, -14 * a + 20 * r, 0]);
      p.turn('spine', [2 * a + 8 * r, -14 * a + 14 * r, 0]).turn('chest', [-4 * a + 10 * r, -20 * a + 20 * r, 4 * a - 6 * r]);
      look(p, 4 * r);
      jaw(p, 8 * a + 24 * r);
      const A = goal(p, c, 'R', [0.62, 0.52, -0.4], [0.25, 0.9, -0.35], [-0.35, 0.25, 0.9], [1, 0.1, -0.5]),
        B = goal(p, c, 'R', [-0.3, -0.12, 1.12], [-0.45, -0.15, 0.88], [-0.75, -0.6, -0.15], [1, 0.35, 0.1]),
        C = goal(p, c, 'R', [-0.72, -0.78, 0.42], [-0.45, -0.85, 0.1], [-0.5, 0.1, -0.85], [0.9, 0.2, 0.5]),
        u = S(0.3, 0.44, t),
        v = S(0.44, 0.62, t);
      if (t < 0.3) toGoal(p, c, 'R', S(0, 0.26, t), A, [-0.1, 0, 0]);
      else if (t < 0.44) between(p, 'R', A, B, u, [-0.12 * c.arm, 0.03, 0.05]);
      else if (t < 0.62) between(p, 'R', B, C, v, [0, 0, 0.08 * c.arm]);
      else toGoal(p, c, 'R', 1 - S(0.66, 1.14, t), C);
      p.turn('clavicle_L', [0, -6 * r, 0])
        .turn('upperarm_L', [22 * r - 14 * a, 0, 12 * r])
        .turn('forearm_L', [-24 * (a + r), 0, 0]);
      claw(p, 'R', 0.9 * Math.min(1, a + r));
      claw(p, 'L', 0.8 * Math.min(1, a + r));
      step(p, c, 'L', 0.34 * go, 0.09 * Math.sin(Math.PI * M.clamp(go)) * (t < 0.42 || t > 0.66 ? 1 : 0));
      step(p, c, 'R', 0, 0, 26 * r);
    },
  },
  'Pancada no chão': {
    seconds: 1.8,
    group: 'Criatura',
    about: 'Ergue os dois punhos e bate no chão com o corpo todo',
    cues: [[0.8, 'Bate no chão']],
    f: (p, t, _k, { c }) => {
      const a = hump(t, 0, 0.5, 0.62, 0.8),
        r = hump(t, 0.62, 0.8, 1.12, 1.72),
        bump = r * Math.exp(-Math.max(0, t - 0.8) * 9) * Math.sin(Math.max(0, t - 0.8) * 40);
      p.move('hips', [0, (0.02 * a - 0.3 * r + 0.012 * bump) * c.leg, (0.03 * a - 0.1 * r) * c.leg]).turn('hips', [-6 * a + 30 * r, 0, 0]);
      p.turn('spine', [-9 * a + 22 * r, 0, 0])
        .turn('chest', [-12 * a + 20 * r, 0, 0])
        .both('clavicle', [0, -4 * a + 10 * r, 16 * a - 4 * r]);
      look(p, -10 * a + 16 * r);
      jaw(p, 12 * a + 26 * r);
      const low = 0.2 * c.leg;
      for (const s of SIDES) {
        const g = sgn(s),
          A = goal(p, c, s, [-0.22, 0.82, 0.12], [-0.25, 0.7, -0.65], [-0.8, 0, 0.4], [1, 0.2, 0.4]),
          B = goal(p, c, s, [-0.25, 0, 0.9], [-0.2, -0.85, 0.5], [-0.9, -0.1, -0.2], [1, 0.1, -0.4]);
        // o punho para na altura do chão, qualquer que seja o tamanho do braço
        B.at = [0.13 * g * c.arm, low, Math.max(B.at[2], 0.42 * c.leg)];
        if (t < 0.6) toGoal(p, c, s, S(0, 0.5, t), A, [0.12 * g * c.arm, 0, 0.12]);
        else if (t < 1.12) between(p, s, A, B, S(0.62, 0.8, t), [0, 0.05, 0.2 * c.arm]);
        else toGoal(p, c, s, 1 - S(1.14, 1.74, t), B, [0.1 * g * c.arm, 0.05, 0]);
        p.curl(s, 1.1 * Math.min(1, a + r));
      }
      wings(p, 26 * a - 16 * r, 10 * a, 8 * a, 10 * r);
      tail(p, (i) => [-4 * a + (6 - i) * r, 0]);
      both(p, c, 0, 0, 8 * a);
    },
  },
  Morder: {
    seconds: 1,
    group: 'Criatura',
    about: 'Avança a cabeça e fecha a boca no inimigo',
    cues: [[0.42, 'Morde']],
    f: (p, t, _k, { c }) => {
      const a = hump(t, 0, 0.18, 0.24, 0.38),
        r = hump(t, 0.22, 0.4, 0.5, 0.96),
        open = hump(t, 0.08, 0.3, 0.36, 0.43),
        pull = hump(t, 0.44, 0.52, 0.56, 0.72);
      p.move('hips', [0, -(0.05 * a + 0.09 * r) * c.leg, (-0.06 * a + 0.17 * r) * c.leg]).turn('hips', [4 * a + 14 * r, 0, 0]);
      p.turn('spine', [-4 * a + 13 * r, 0, 0]).turn('chest', [-7 * a + 11 * r, 0, 0]);
      p.turn('neck', [-10 * a + 22 * r, 0, 5 * pull]).turn('head', [8 * a - 30 * r - 9 * open + 8 * pull, 0, 12 * pull]);
      jaw(p, 38 * open);
      p.both('clavicle', [0, -7 * r, 0])
        .both('upperarm', [18 * r - 8 * a, 0, 16 * r])
        .both('forearm', [-22 * a - 42 * r, 0, 0]);
      SIDES.forEach((s) => claw(p, s, a + r));
      tail(p, (i) => [6 * r - i * r, 0]);
      step(p, c, 'R', 0.36 * r, 0.07 * Math.sin(Math.PI * r) * (t < 0.4 || t > 0.52 ? 1 : 0));
      step(p, c, 'L', 0, 0, 24 * r);
    },
  },
  'Levar golpe': {
    seconds: 0.7,
    group: 'Criatura',
    about: 'O corpo dobra para trás com a pancada e se recompõe',
    cues: [[0.02, 'Leva o golpe']],
    f: (p, t, _k, { c }) => {
      const r = hump(t, 0, 0.09, 0.13, 0.66),
        w = hump(t, 0.02, 0.15, 0.2, 0.7);
      p.move('hips', [0.02 * r * c.leg, -0.04 * w * c.leg, -0.09 * r * c.leg]).turn('hips', [-6 * r, 7 * r, 0]);
      p.turn('spine', [-9 * r, 8 * r, 3 * r]).turn('chest', [-14 * r, 13 * r, 5 * r]);
      p.turn('neck', [-6 * w, 9 * w, 0]).turn('head', [-15 * w, 14 * w, 7 * w]);
      jaw(p, 17 * w);
      p.turn('upperarm_L', [-34 * w, 0, 26 * w]).turn('forearm_L', [-30 * w, 0, 0]);
      p.turn('upperarm_R', [-16 * w, 0, -34 * w]).turn('forearm_R', [-40 * w, 0, 0]);
      step(p, c, 'L');
      step(p, c, 'R', -0.12 * hump(t, 0.04, 0.16, 0.34, 0.64), 0.05 * hump(t, 0.04, 0.09, 0.1, 0.16));
    },
  },
  Cair: {
    seconds: 2.2,
    group: 'Criatura',
    about: 'Perde as forças, cai de joelhos e depois de peito no chão',
    cues: [
      [0.52, 'Joelhos no chão'],
      [1.32, 'Corpo no chão'],
    ],
    f: (p, t, _k, x) => fall(p, t, x),
  },
  'Bater asas': {
    seconds: 1.1,
    loop: true,
    group: 'Criatura',
    about: 'Paira no ar batendo as asas, com as pernas soltas (para quem tem asas)',
    cues: [[0.28, 'Asa desce']],
    f: (p, _t, k, { c }) => {
      const a = TAU * k,
        up = Math.sin(a);
      p.move('hips', [0, (0.5 - 0.075 * Math.sin(a + 0.5)) * c.leg, 0]).turn('hips', [6, 0, 0]);
      p.turn('spine', [3 + 2 * up, 0, 0]).turn('chest', [-5 + 4 * up, 0, 0]);
      p.both('thigh', [-16 + 4 * Math.sin(a + 1), 0, 5])
        .both('shin', [34 + 7 * Math.sin(a + 0.4), 0, 0])
        .both('foot', [24, 0, 0]);
      p.both('clavicle', [0, 0, 4 + 3 * up])
        .both('upperarm', [8 + 3 * up, 0, 20 + 5 * up])
        .both('forearm', [-34 - 5 * up, 0, 0]);
      look(p, 3);
      jaw(p, 5);
      wings(p, 30 * up, 22 * Math.sin(a - 0.7), 20 * Math.sin(a - 1.25), 8 * Math.cos(a));
      tail(p, (i) => [-9 + 3 * Math.sin(a - 0.6 * i), 0]);
      SIDES.forEach((s) => claw(p, s, 0.7));
    },
  },
};

/** queda: joelhos primeiro, depois o corpo inteiro para a frente */
function fall(p: Posing, t: number, { c, r }: Ctx) {
  const L = c.leg,
    H = c.at('hips'),
    knee = S(0.05, 0.52, t),
    down = S(0.72, 1.32, t) ** 1.25,
    rock = Math.sin(Math.max(0, t - 0.52) * 7) * Math.exp(-Math.max(0, t - 0.52) * 3) * (1 - down),
    thigh = M.dist(c.at('thigh_L'), c.at('shin_L')),
    thick = 0.92 * r.bulk.front,
    // de joelhos o quadril fica um pouco acima da coxa em pé; deitado, na altura da barriga
    y = M.lerp(M.lerp(H[1], thigh + 0.1 * L, knee), Math.max(0.1 * L, thick * 0.8), down),
    z = M.lerp(-0.1 * L * knee, 0.1 * L, down),
    // o quanto o tronco já está curvado no repouso: deitado ele precisa ficar reto
    N = c.at('neck'),
    P = c.at('spine'),
    hunch = Math.atan2(N[2] - P[2], N[1] - P[1]) / M.DEG;
  p.move('hips', [0.01 * rock * L, y - H[1], z]).turn('hips', [M.lerp(-4 * knee, 84, down), 0, 3 * rock]);
  p.turn('spine', [M.lerp(10 * knee, 2 - 0.45 * hunch, down), 0, -3 * rock]).turn('chest', [
    M.lerp(12 * knee, 2 - 0.5 * hunch, down),
    0,
    -4 * rock,
  ]);
  // cabeça caída, e de lado quando chega ao chão
  p.turn('neck', [M.lerp(16 * knee, -14, down), 10 * down, 0]).turn('head', [M.lerp(20 * knee, -24, down), 34 * down, 6 * rock + 8 * down]);
  jaw(p, 10 * knee + 5 * down);
  for (const s of SIDES) {
    const g = sgn(s),
      A = c.at('foot_' + s),
      v = M.sub(c.at('toes_' + s), A),
      shin = M.dist(c.at('shin_' + s), A),
      // o pé gira até o peito dele encostar no chão, com a ponta para trás; quem anda na ponta do pé gira menos
      turn = Math.atan2(v[2], -v[1]) / M.DEG + 74,
      f = turn * S(0.08, 0.6, t),
      // altura do tornozelo que deixa a ponta do pé no chão em cada ângulo
      drop = v[1] * Math.cos(f * M.DEG) - v[2] * Math.sin(f * M.DEG),
      back = 0.97 * shin - thigh * 0.12;
    p.reach(
      'foot_' + s,
      [
        A[0] + 0.03 * g * L,
        Math.max(M.lerp(A[1], 0.06 * L, knee), -1.5 * drop + 0.012 * L),
        M.lerp(M.lerp(A[2], -0.1 * L - back, S(0.12, 0.6, t)), 0.1 * L - 0.985 * (thigh + shin), down),
      ],
      { pole: [0.12 * g, M.lerp(0.1, -0.35, knee), 1], face: [f, 0, 0] },
    );
    const k = Math.max(knee * 0.55 * (1 - down), 0);
    p.turn('clavicle_' + s, [0, 0, -4 * g * knee * (1 - down)]);
    p.turn('upperarm_' + s, [4 * knee, 0, g * 7 * k]).turn('forearm_' + s, [-10 * k, 0, 0]);
    // as mãos chegam ao chão na frente do corpo, uma mais longe do que a outra
    if (down > 0) {
      const a = p.point('upperarm_' + s, c.at('upperarm_' + s)),
        far = g > 0 ? 0.36 : 0.2;
      toGoal(p, c, s, S(0, 0.42, down), {
        at: [a[0] + g * 0.2 * c.arm, 0.055 * L, a[2] + far * c.arm],
        fingers: [g * (g > 0 ? 0.15 : -0.5), -0.05, 1],
        palm: [0, -1, 0],
        pole: [g, 0.45, -0.3],
      });
    }
    p.curl(s, 0.35);
  }
  wings(p, -10 * knee - 6 * down, -14 * down, -10 * down, 10 * knee + 16 * down);
  tail(p, (i) => [M.lerp((i < 3 ? 11 : 3) * knee, i < 3 ? -21 : 7, down), (2 + i) * down]);
}
