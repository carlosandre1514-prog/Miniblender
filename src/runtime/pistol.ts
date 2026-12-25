/**
 * Pistola: do coldre à mira com as duas mãos, tiro e volta. As mãos pegam onde a pistola é, com a espessura medida (hold.ts), e ela
 * acompanha a mão que a segura; o ferrolho e o gatilho se mexem junto.
 */
import * as M from '../kernel/math.ts';
import {
  breathe,
  type Ctx,
  foot,
  gripGoal,
  type GunFrame,
  type HandGoal,
  hump,
  type Library,
  LOOSE,
  matGun,
  mixCurls,
  mixGun,
  route,
  S,
  sgn,
  SIDES,
  toGoal,
} from './body.ts';
import type { Posing } from './rig.ts';
import { type AimHold, type CarryHold, cycle, type Hold, holdGun, kick, type Posture, take, triggerHand } from './rifle.ts';

type V3 = M.V3;
type M4 = M.M4;

const ELBOWS = { pR: [-0.8, -1, 0] as V3, pL: [0.8, -1, 0] as V3 };
/** pistola na linha do olho, braços à frente quase esticados */
export const AIM_PISTOL: AimHold = {
  chest: [12.3, -7.8, 4],
  cR: [2.6, 5.4],
  cL: [4.4, 12],
  finger: 0,
  neck: [20, -6, 6],
  head: [5.8, -1.1, 4.2],
  off: [0.001, -0.003],
  reach: 0.535,
  pR: [-0.05, -1, 0],
  pL: [0.1, -1, -0.4],
};
/** junto do peito com as duas mãos, cano para a frente */
export const CLOSE: CarryHold = {
  ...ELBOWS,
  chest: [8, 0, 0],
  cR: [4, 2],
  cL: [8, 2],
  finger: -1,
  at: [-0.03, 0.06, 0.33],
  dir: [0, 0, 1],
  roll: 0,
};
/** ao lado das costelas, só na mão direita, logo depois de sair do coldre */
export const RIBS: CarryHold = {
  ...ELBOWS,
  chest: [6, -4, 2],
  cR: [-6, 4],
  cL: [4, 0],
  finger: -1,
  at: [-0.24, -0.04, 0.2],
  dir: [0, -0.1, 1],
  roll: -8,
};

/** os movimentos de arma longa com a pistola no lugar dela */
const armed = (x: Ctx): Ctx => ({ ...x, hold: x.pistol.hold, grips: x.pistol.grips, parts: x.pistol.parts });
/** base de tiro de pistola: pés afastados, o esquerdo pouco à frente; w = 0 é o repouso */
export function square(p: Posing, x: Ctx, w = 1) {
  const { c } = x,
    L = c.leg,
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
}
/** a peça da pistola acompanha a mão */
const inHand = (p: Posing, x: Ctx, G: GunFrame) => {
  const q = x.pistol;
  if (q.piece) p.carry(q.piece, M.mmul(matGun(G), M.mmul(M.invert(q.frame), q.rest)));
};
/** pistola nas duas mãos numa postura */
function hold(p: Posing, x: Ctx, H: Posture, o: Parameters<typeof take>[3] = {}, trigger = H.finger) {
  const y = armed(x),
    G = take(p, y, H, o);
  holdGun(p, y, G, H, 1, trigger);
  inHand(p, x, G);
}

const UPPER = ['spine', 'chest', 'clavicle_L', 'clavicle_R', 'neck', 'head'];
/** instantes do saque, em segundos */
const DRAW = { grab: 0.32, out: 0.5, turn: 0.64, meet: 0.74, end: 1.05 };
/**
 * Saque em quatro tempos: a mão desce até o cabo; puxa para cima até o cano sair; gira a pistola para a frente ao lado das costelas;
 * junta as duas mãos na frente do peito e estica até a linha do olho
 */
function draw(p: Posing, x: Ctx, t: number) {
  const { c, pistol: q } = x,
    y = armed(x),
    k = c.arm,
    { grab, out, turn, meet, end } = DRAW,
    g = q.grips.right(),
    l = q.grips.support();
  square(p, x, S(0.1, 0.85, t));
  // tronco e cabeça: repouso → costelas → peito → mira
  const at = (H: Posture) => {
      const a = p.copy();
      return { a, G: take(a, y, H) };
    },
    [R, C, A] = [at(RIBS), at(CLOSE), at(AIM_PISTOL)],
    w1 = S(0, grab + 0.1, t),
    w2 = S(out - 0.02, meet, t),
    w3 = S(turn - 0.02, end - 0.04, t),
    m1 = p.copy().mix(p, R.a, w1, UPPER),
    m2 = p.copy().mix(m1, C.a, w2, UPPER);
  p.mix(m2, A.a, w3, UPPER);
  // onde o coldre está nesta pose
  const T = M.mmul(p.world('thigh_R'), M.translation(M.neg(c.at('thigh_R')))),
    H = M.mmul(T, q.frame),
    up: V3 = [-H[0], -H[1], -H[2]],
    inside: GunFrame = { at: [H[12], H[13], H[14]], R: [...H.slice(0, 12), 0, 0, 0, 1] as M4 },
    free: GunFrame = { ...inside, at: M.add(inside.at, M.mul(up, 0.15 * k * S(grab + 0.02, out + 0.04, t))) },
    G = mixGun(mixGun(mixGun(free, R.G, S(out - 0.07, turn + 0.05, t)), C.G, S(turn - 0.04, meet + 0.06, t)), A.G, w3),
    pR = M.mix([-1, -0.2, -0.8], AIM_PISTOL.pR, S(out, end, t)),
    finger = M.lerp(-1, AIM_PISTOL.finger, S(0.8, 1, t));
  toGoal(p, c, 'R', S(0, grab, t), gripGoal(G, g, pR), [-0.05, 0.03, -0.02]);
  p.fingers(
    'R',
    mixCurls(mixCurls(LOOSE, triggerHand(g, -1), 0.25), triggerHand(g, finger), S(grab - 0.07, grab + 0.04, t)),
    S(0, 0.16, t),
  );
  // a esquerda espera aberta na frente do peito e encontra a direita ali
  const chest = (v: V3) => p.point('chest', M.add(c.at('chest'), M.mul(v, k))),
    wait: HandGoal = { at: chest([0.1, 0.03, 0.31]), fingers: [-0.8, 0.35, 0.35], palm: [-0.3, 0.1, -1], pole: [1, -0.8, 0.1] },
    on = gripGoal(G, l, AIM_PISTOL.pL);
  if (t < 0.36) toGoal(p, c, 'L', S(0.04, 0.36, t), wait, [0.04, 0, 0.05]);
  else
    route(
      p,
      'L',
      [
        { t: 0.36, on: 'chest', goal: wait },
        { t: out + 0.02, on: 'chest', goal: wait },
        { t: meet + 0.06, on: 'gun', goal: on, arc: [0, -0.02, 0.03] },
        { t: end, on: 'gun', goal: on },
      ],
      t,
    );
  p.fingers('L', mixCurls(mixCurls(LOOSE, l.curl, 0.35), l.curl, S(meet - 0.04, meet + 0.1, t)), S(0, 0.2, t));
  if (t > grab) inHand(p, x, G);
}

export const PISTOL_MOVES: Library = {
  'Sacar pistola': {
    seconds: DRAW.end,
    group: 'Pistola',
    about: 'Mão no coldre, saca e aponta com as duas mãos; termina na pose de Mirar pistola',
    cues: [
      [DRAW.grab, 'Mão na pistola'],
      [DRAW.out, 'Sai do coldre'],
      [1, 'Na mira'],
    ],
    f: (p, t, _k, x) => draw(p, x, t),
  },
  'Mirar pistola': {
    seconds: 3,
    loop: true,
    group: 'Pistola',
    about: 'Pistola nas duas mãos, braços à frente',
    f: (p, _t, k, x) => {
      square(p, x);
      hold(p, x, AIM_PISTOL, { breath: breathe(k) });
    },
  },
  'Atirar pistola': {
    seconds: 0.36,
    group: 'Pistola',
    about: 'Um tiro de pistola, partindo e voltando da mira',
    cues: [[0.034, 'Tiro']],
    f: (p, t, _k, x) => {
      square(p, x);
      hold(p, x, AIM_PISTOL, { recoil: kick(t - 0.034, 0.32) }, hump(t, 0, 0.034, 0.12, 0.24));
      cycle(p, armed(x), t - 0.034);
    },
  },
  'Guardar pistola': {
    seconds: 1.3,
    group: 'Pistola',
    about: 'Da mira de volta ao coldre',
    cues: [
      [0.68, 'Entra no coldre'],
      [0.9, 'Solta a pistola'],
    ],
    f: (p, t, _k, x) => draw(p, x, DRAW.end * (1 - t / 1.3)),
  },
};
export type { Hold };
