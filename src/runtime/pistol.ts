/** Pistola: do coldre à mira com as duas mãos, tiro e volta. A pistola acompanha a mão que a segura. */
import * as M from '../kernel/math.ts';
import {
  breathe,
  type Ctx,
  dirGun,
  foot,
  gripGoal,
  type GunFrame,
  gunFrame,
  hump,
  keyed,
  type Library,
  matGun,
  onGun,
  S,
  sgn,
  SIDES,
  toGoal,
} from './body.ts';
import { HOLD } from './hold.ts';
import { part, type Posing } from './rig.ts';
import { triggerHand } from './rifle.ts';

type V3 = M.V3;
type M4 = M.M4;

/** corpo e cabeça de quem aponta a pistola; devolve a arma na linha do olho */
function pistolBody(p: Posing, x: Ctx, w: number, b = 0, r = 0): GunFrame {
  const { c } = x,
    L = c.leg,
    k = c.arm,
    z0 = c.at('foot_L')[2];
  p.move('hips', [0, -0.05 * L * w, 0.015 * L * w]).turn('hips', [4 * w, -3 * w, 0]);
  for (const s of SIDES) {
    const A = c.at('foot_' + s),
      q = S(s === 'L' ? 0 : 0.45, s === 'L' ? 0.55 : 1, w);
    foot(p, c, s, {
      x: M.lerp(A[0] * sgn(s), 0.17 * L, q),
      z: M.lerp(A[2], z0 + (s === 'L' ? 0.1 : -0.08) * L, q),
      toe: M.lerp(c.toe, s === 'L' ? 8 : 24, q),
      up: 0.045 * L * Math.sin(Math.PI * q),
    });
  }
  p.turn('spine', [6 * w - r, w, 0]).turn('chest', [6 * w + 0.6 * b - 1.6 * r, 2 * w, 0]);
  p.turn('clavicle_R', [0, 13 * w, -7 * w - 0.4 * b]).turn('clavicle_L', [0, -13 * w, 7 * w + 0.4 * b]);
  p.turn('neck', [7 * w, 0, 2 * w]).turn('head', [-6 * w - r, 0, 3 * w]);
  const eye = p.point('head', M.add(c.at('head'), [-0.032 * k, 0.046 * k, 0.082 * k])),
    sh = p.point('upperarm_R', c.at('upperarm_R'));
  return gunFrame(
    [eye[0] + 0.012, eye[1] - 0.075 + 0.0015 * b + 0.012 * r, sh[2] + 0.475 * k - 0.016 * r],
    [0.02, Math.sin(7 * r * M.DEG), 1],
  );
}
const PISTOL = (x: Ctx) => x.c.grips({ ...HOLD, rake: 18 });
const pistolHand = (p: Posing, x: Ctx, w: number, r = 0) => p.fingers('R', triggerHand(PISTOL(x).right(), Math.min(1, r * 1.5)), w);
function pistolLeft(p: Posing, x: Ctx, G: GunFrame, w: number) {
  if (w <= 0) return;
  const k = x.c.arm;
  toGoal(p, x.c, 'L', w, {
    at: onGun(G, [-0.05 * k, -0.03 * k, -0.052 * k]),
    fingers: dirGun(G, [0.72, -0.05, 0.7]),
    palm: dirGun(G, [-0.55, 0.12, 0.85]),
    pole: [0.7, -1, 0],
  });
  p.curl('L', { thumb: 0.2 * w, index: 0.62 * w, middle: 0.62 * w, ring: 0.62 * w, pinky: 0.62 * w });
}
/** pistola apontada com as duas mãos */
function pistol(p: Posing, x: Ctx, body: number, left: number, b = 0, r = 0): GunFrame {
  const G = pistolBody(p, x, body, b, r);
  toGoal(p, x.c, 'R', 1, gripGoal(G, PISTOL(x).right(), [-0.6, -1, -0.15]));
  pistolHand(p, x, 1, r);
  pistolLeft(p, x, G, left);
  return G;
}
/** a peça da pistola acompanha a mão */
const inHand = (p: Posing, x: Ctx, G: GunFrame) => {
  const q = x.pistol;
  if (q?.piece) p.carry(q.piece, M.mmul(matGun(G), M.mmul(M.invert(q.frame), q.rest)));
};
/** do coldre à mira: a mão desce até a empunhadura, puxa para cima e leva a arma para a frente dos olhos */
function draw(p: Posing, x: Ctx, t: number) {
  const { c, pistol: q } = x,
    k = c.arm,
    body = S(0.15, 0.85, t),
    aim = pistolBody(p, x, body);
  p.turn('clavicle_R', [0, 0, 6 * hump(t, 0, 0.32, 0.4, 0.6)]).turn('chest', [0, 0, 3 * hump(t, 0, 0.32, 0.4, 0.62)]);
  // onde o coldre está nesta pose
  const T = M.mmul(p.world('thigh_R'), M.translation(M.neg(c.at('thigh_R')))),
    H = M.mmul(T, q!.frame),
    up: V3 = [-H[0], -H[1], -H[2]],
    out = keyed<number>(
      [
        [0.32, 0],
        [0.58, 0.2 * k],
      ],
      t,
    ),
    turn = S(0.46, 0.95, t),
    A: GunFrame = { at: M.add([H[12], H[13], H[14]], M.mul(up, out)), R: [...H.slice(0, 12), 0, 0, 0, 1] as M4 },
    d = M.mmul(M.invert(A.R), aim.R),
    G: GunFrame =
      t <= 0.32
        ? A
        : {
            at: M.add(M.mix(A.at, aim.at, turn), [0, -0.03 * Math.sin(Math.PI * turn), 0.05 * Math.sin(Math.PI * turn)]),
            R: M.mmul(A.R, part(d, turn)),
          },
    g = gripGoal(G, PISTOL(x).right(), [-0.6, -1, -0.15]),
    reach = S(0, 0.32, t);
  toGoal(p, c, 'R', reach, { ...g, pole: M.mix([-0.5, 0.1, -1], g.pole, turn) }, [-0.05, 0.03, -0.02]);
  pistolHand(p, x, S(0.16, 0.36, t));
  pistolLeft(p, x, G, S(0.5, 0.98, t));
  if (t > 0.32) inHand(p, x, G);
}

export const PISTOL_MOVES: Library = {
  'Sacar pistola': {
    seconds: 1.05,
    group: 'Pistola',
    about: 'Mão no coldre, saca e aponta com as duas mãos; termina na pose de Mirar pistola',
    cues: [
      [0.32, 'Mão na pistola'],
      [0.5, 'Sai do coldre'],
      [1, 'Na mira'],
    ],
    f: (p, t, _k, x) => draw(p, x, t),
  },
  'Mirar pistola': {
    seconds: 3,
    loop: true,
    group: 'Pistola',
    about: 'Pistola nas duas mãos, braços à frente',
    f: (p, _t, k, x) => inHand(p, x, pistol(p, x, 1, 1, breathe(k))),
  },
  'Atirar pistola': {
    seconds: 0.36,
    group: 'Pistola',
    about: 'Um tiro de pistola, partindo e voltando da mira',
    cues: [[0.034, 'Tiro']],
    f: (p, t, _k, x) =>
      inHand(
        p,
        x,
        pistol(p, x, 1, 1, 0, t < 0.034 ? 0 : t < 0.066 ? S(0.034, 0.066, t) : Math.exp(-(t - 0.066) / 0.07) * (1 - S(0.28, 0.36, t))),
      ),
  },
  'Guardar pistola': {
    seconds: 1.3,
    group: 'Pistola',
    about: 'Da mira de volta ao coldre',
    cues: [
      [0.68, 'Entra no coldre'],
      [0.93, 'Solta a pistola'],
    ],
    f: (p, t, _k, x) => draw(p, x, 1.05 * (1 - t / 1.3)),
  },
};
