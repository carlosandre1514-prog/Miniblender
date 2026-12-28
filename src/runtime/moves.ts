/**
 * Biblioteca de movimentos prontos para qualquer humanoide: parado, andar, correr, sinais, arma longa (rifle.ts) e pistola
 * (pistol.ts). As medidas saem do esqueleto que recebe o movimento.
 */
import * as M from '../kernel/math.ts';
import {
  between,
  breathe,
  context,
  foot,
  gait,
  type HandGoal,
  hump,
  keyed,
  type Library,
  look,
  type Move,
  type MoveOpts,
  planted,
  S,
  sgn,
  type Side,
  SIDES,
  TAU,
  toGoal,
} from './body.ts';
import { BEAST, sway } from './beastmoves.ts';
import { PISTOL_MOVES } from './pistol.ts';
import { crouch, RIFLE, RUN, WALK } from './rifle.ts';
import type { Posing, Rig } from './rig.ts';

/** braços soltos balançando ao contrário das pernas; bend = dobra do cotovelo, swing = amplitude */
function swing(p: Posing, k: number, o: { swing: number; bend: number; more: number; in?: number }) {
  for (const s of SIDES) {
    const q = Math.cos(TAU * (k + (s === 'L' ? 0 : 0.5))),
      ahead = 0.5 - 0.5 * q;
    p.turn('clavicle_' + s, [0, q * o.swing * 0.12, 0]);
    p.turn('upperarm_' + s, [q * o.swing + (q < 0 ? q * o.swing * 0.15 : 0), 0, -(o.in ?? 0) * sgn(s)]);
    p.turn('forearm_' + s, [-(o.bend + o.more * ahead), 0, 0]);
  }
}
const BASIC: Library = {
  Parado: {
    seconds: 4,
    loop: true,
    group: 'Básico',
    about: 'Respira, passa o peso de um pé para o outro e olha em volta',
    f: (p, _t, k, { c }) => {
      const b = breathe(k),
        w = breathe(k + 0.12);
      p.move('hips', [0.007 * w, -0.006 + 0.0018 * b, 0]).turn('hips', [0, 0.6 * w, 0.5 * w]);
      p.turn('spine', [0.5 * b, -0.4 * w, -0.5 * w]).turn('chest', [-1.3 * b, -0.4 * w, -0.2 * w]);
      p.both('clavicle', [0, 0, 1.1 * b])
        .both('upperarm', [0.7 * b, 0, 0.9 * b])
        .both('forearm', [-3 - 1.2 * b, 0, 0]);
      p.turn('neck', [0.5 * b, 0, 0]).turn('head', [0.6 * b, 3.2 * Math.sin(TAU * k + 0.7) + 1.4 * Math.sin(2 * TAU * k), 0]);
      planted(p, c);
    },
  },
  Andar: {
    seconds: 1.04,
    loop: true,
    group: 'Básico',
    about: 'Passo natural, 1,27 m/s',
    cues: [
      [0, 'Pé esquerdo no chão'],
      [0.52, 'Pé direito no chão'],
    ],
    f: (p, _t, k, { c }) => {
      gait(p, c, k, WALK);
      swing(p, k, { swing: 19, bend: 13, more: 16 });
      look(p, 2 + 0.8 * Math.cos(2 * TAU * k));
      for (const s of SIDES) p.curl(s, 0.12);
    },
  },
  Correr: {
    seconds: 0.68,
    loop: true,
    group: 'Básico',
    about: 'Corrida, 3,5 m/s',
    cues: [
      [0, 'Pé esquerdo no chão'],
      [0.34, 'Pé direito no chão'],
    ],
    f: (p, _t, k, { c }) => {
      gait(p, c, k, RUN);
      swing(p, k, { swing: 36, bend: 78, more: 22, in: 4 });
      look(p, 5 + 1.5 * Math.cos(2 * TAU * k));
      for (const s of SIDES) p.curl(s, 0.45);
    },
  },
  Pular: {
    seconds: 1.15,
    group: 'Básico',
    about: 'Agacha, salta, encolhe as pernas no ar e absorve a queda',
    cues: [
      [0.36, 'Sai do chão'],
      [0.8, 'Volta ao chão'],
    ],
    f: (p, t, _k, { c }) => {
      const L = c.leg,
        // salto de 0,44 s no ar: y = v·t − g·t²/2
        q = M.clamp((t - 0.36) / 0.44),
        air = t > 0.36 && t < 0.8 ? 0.24 * 4 * q * (1 - q) : 0,
        dip = keyed<number>(
          [
            [0, 0],
            [0.24, 0.2],
            [0.36, -0.005],
            [0.8, 0.02],
            [0.92, 0.19],
            [1.15, 0],
          ],
          t,
        ),
        tuck = Math.sin(Math.PI * q),
        lean = Math.max(0, dip) * 95;
      p.move('hips', [0, (air - dip) * L, -Math.max(0, dip) * 0.35 * L]).turn('hips', [lean * 0.6, 0, 0]);
      p.turn('spine', [lean * 0.5, 0, 0]).turn('chest', [lean * 0.45, 0, 0]);
      const arms = keyed<number>(
        [
          [0, 0],
          [0.22, 34],
          [0.4, -62],
          [0.62, -40],
          [0.86, 12],
          [1.15, 0],
        ],
        t,
      );
      p.both('upperarm', [arms, 0, 6 * tuck]).both('forearm', [-Math.abs(arms) * 0.75, 0, 0]);
      look(p, -lean * 0.12);
      for (const s of SIDES) {
        const A = c.at('foot_' + s),
          g = sgn(s),
          push = hump(t, 0.24, 0.36, 0.4, 0.56) * 34 + hump(t, 0.66, 0.78, 0.8, 0.87) * 14;
        foot(p, c, s, { x: A[0] * g, z: A[2] - 0.06 * tuck * L, up: (air + 0.13 * tuck) * L, pitch: push });
      }
    },
  },
  Agachado: {
    seconds: 3,
    loop: true,
    group: 'Básico',
    about: 'Um joelho perto do chão, respirando',
    f: (p, _t, k, x) => {
      const b = breathe(k);
      crouch(p, x, 0.42 + 0.002 * b);
      p.turn('spine', [8 + 0.5 * b, 2, 0])
        .turn('chest', [5 - 1.2 * b, 3, 0])
        .both('clavicle', [0, 0, 1.1 * b]);
      look(p, 2, 3 * Math.sin(TAU * k));
      const kn = (s: Side) => p.point('shin_' + s, x.c.at('shin_' + s));
      toGoal(p, x.c, 'L', 1, {
        at: M.add(kn('L'), [-0.01, 0.1, -0.07]),
        fingers: [-0.35, -0.45, 1],
        palm: [0, -1, -0.45],
        pole: [1, -0.3, -0.4],
      });
      p.turn('upperarm_R', [-14, 0, 2]).turn('forearm_R', [-38, 0, 0]).curl('R', 0.25).curl('L', 0.2);
    },
  },
  Acenar: {
    seconds: 2.2,
    group: 'Sinais',
    about: 'Levanta a mão direita e acena',
    f: (p, t, _k, { c }) => {
      const w = hump(t, 0, 0.5, 1.7, 2.2),
        q = Math.sin(TAU * 1.9 * (t - 0.45)) * S(0.35, 0.6, t) * S(1.85, 1.6, t),
        sh = c.at('upperarm_R'),
        k = c.arm;
      p.turn('chest', [-1.5 * w, 3 * w, 2 * w])
        .turn('clavicle_R', [0, 0, -13 * w])
        .turn('head', [0, 0, -3 * w]);
      planted(p, c);
      const a = p.point('upperarm_R', sh);
      toGoal(
        p,
        c,
        'R',
        w,
        { at: M.add(a, [(-0.13 + 0.05 * q) * k, 0.3 * k, 0.16 * k]), fingers: [0.24 * q, 1, 0.05], palm: [0, 0, 1], pole: [-1, -0.7, 0.1] },
        [-0.1, 0, 0.1],
      );
      p.curl('R', -0.15 * w);
    },
  },
  'Sinal de parar': {
    seconds: 1.9,
    group: 'Sinais',
    about: 'Punho fechado no alto: a equipe para',
    cues: [[0.42, 'Punho no alto']],
    f: (p, t, _k, { c }) => {
      const w = hump(t, 0, 0.42, 1.45, 1.9),
        k = c.arm;
      p.move('hips', [0, -0.018 * w * c.leg, 0])
        .turn('chest', [2 * w, -3 * w, 0])
        .turn('clavicle_R', [0, 0, -11 * w]);
      planted(p, c);
      const a = p.point('upperarm_R', c.at('upperarm_R'));
      toGoal(
        p,
        c,
        'R',
        w,
        { at: M.add(a, [-0.17 * k, 0.24 * k, 0.09 * k]), fingers: [0, 1, 0.06], palm: [0.25, 0, 1], pole: [-1, -0.6, 0.15] },
        [-0.08, 0, 0.1],
      );
      p.curl('R', 0.95 * S(0.1, 0.4, t) * (1 - S(1.5, 1.85, t)));
    },
  },
  'Sinal de avançar': {
    seconds: 1.8,
    group: 'Sinais',
    about: 'Mão aberta aponta para a frente: a equipe avança',
    cues: [[0.75, 'Aponta']],
    f: (p, t, _k, { c }) => {
      const up = hump(t, 0, 0.35, 0.45, 0.8),
        out = hump(t, 0.4, 0.75, 1.3, 1.8),
        w = Math.min(1, up + out),
        k = c.arm;
      p.turn('chest', [2 * out, 7 * out - 4 * up, 0]).turn('clavicle_R', [0, 9 * out, -8 * w]);
      planted(p, c);
      const a = p.point('upperarm_R', c.at('upperarm_R')),
        A: HandGoal = { at: M.add(a, [-0.1 * k, 0.2 * k, 0.1 * k]), fingers: [0.1, 1, -0.1], palm: [1, 0, 0.2], pole: [-1, -0.6, -0.1] },
        B: HandGoal = { at: M.add(a, [0.04 * k, 0.1 * k, 0.4 * k]), fingers: [0.05, 0.1, 1], palm: [1, -0.1, 0], pole: [-1, -0.8, 0] };
      if (t < 0.5) toGoal(p, c, 'R', up, A, [-0.06, 0, 0.06]);
      else if (t < 0.95) between(p, 'R', A, B, out);
      else toGoal(p, c, 'R', out, B, [-0.06, 0, 0.06]);
      p.curl('R', -0.18 * w);
    },
  },
};
/** a biblioteca, pelo nome que aparece na tela */
export const MOVES: Record<string, Move> = Object.fromEntries(
  Object.entries({ ...BASIC, ...RIFLE, ...PISTOL_MOVES, ...BEAST }).map(([n, m]) => [
    n,
    {
      ...m,
      f: (p, t, k, x) => {
        m.f(p, t, k, x);
        sway(p, t, k, m);
      },
      pose: (p, t, r, o) => {
        m.f(p, t, t / m.seconds, context(r, o));
        sway(p, t, t / m.seconds, m);
      },
    } as Move,
  ]),
);

/** põe um movimento da biblioteca no esqueleto, como um clipe comum (dá para editar as chaves depois) */
export function addMove(r: Rig, move: string, o: MoveOpts = {}) {
  const m = MOVES[move];
  if (!m) throw new Error(`esqueleto: não existe o movimento "${move}". Use: ${Object.keys(MOVES).join(', ')}.`);
  const x = context(r, o),
    secs = o.seconds ?? m.seconds,
    q = secs / m.seconds;
  return r.clip(
    o.name ?? move,
    { seconds: secs, loop: m.loop, fps: o.fps, cues: m.cues?.map(([t, n]) => [t * q, n]), extra: o.extra },
    (p, t, k) => m.f(p, t / q, k, x),
  );
}
