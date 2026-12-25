/**
 * Arma longa nas mãos: posturas, mira, tiro e recarga. A mão pega onde a arma é, com a espessura medida em cada ponto (hold.ts), e o
 * carregador, o ferrolho e o gatilho se mexem junto com quem os aciona.
 */
import * as M from '../kernel/math.ts';
import {
  breathe,
  type Ctx,
  dirGun,
  falling,
  fingersAt,
  foot,
  type Gait,
  gait,
  gripGoal,
  type GunFrame,
  gunFrame,
  type HandGoal,
  hump,
  type Library,
  look,
  LOOSE,
  matGun,
  mixCurls,
  mixGun,
  once,
  route,
  S,
  type Stop,
  TAU,
  toGoal,
} from './body.ts';
import { type Bend, mixBend, type Reach } from './grasp.ts';
import type { Curls, TriggerGrip } from './hold.ts';
import type { Posing } from './rig.ts';

type V3 = M.V3;
type M4 = M.M4;

/**
 * Como o corpo segura a arma longa. Os números saíram de uma busca que reduz o esforço das juntas dos dois braços, com o pulso, o
 * antebraço, o cotovelo e o ombro dentro do que uma pessoa faz.
 */
export interface Hold {
  /** giro do tronco no mundo, em graus */ chest: V3;
  /** ombros direito e esquerdo: [para a frente, para cima], em graus */ cR: [number, number];
  cL: [number, number];
  /** para onde os cotovelos apontam */ pR: V3;
  pL: V3;
  /** dedo do gatilho: −1 = esticado ao longo da arma, 0 = encostado */ finger: number;
}
export interface AimHold extends Hold {
  /** pescoço e cabeça (esta no mundo) */ neck: V3;
  head: V3;
  /** mira em relação ao olho: para o lado e para cima */ off: [number, number];
  /** pistola: a empunhadura fica a esta distância à frente do ombro direito, em vez de a soleira encostar nele */ reach?: number;
}
export interface CarryHold extends Hold {
  /** centro da empunhadura em relação ao meio do peito, no corpo */ at: V3;
  /** para onde o cano aponta, e quanto a arma tomba */ dir: V3;
  roll: number;
  /** cabeça no mundo; sem isso, olhando para a frente */ head?: V3;
}
export type Posture = AimHold | CarryHold;
const ELBOWS = { pR: [-0.6, -1, -0.15] as V3, pL: [0.5, -1, 0] as V3 };
export const AIM: AimHold = {
  ...ELBOWS,
  chest: [19.6, -28.7, 7],
  cR: [4, 14],
  cL: [2, 7],
  finger: 0,
  neck: [24, -5, 16],
  head: [16, -6, 21],
  off: [-0.004, -0.012],
};
/** pronto: soleira no ombro, cano 34° para o chão, olhos livres por cima da arma */
export const READY: CarryHold = {
  ...ELBOWS,
  chest: [12.3, -10.3, 1],
  cR: [-6, 12],
  cL: [22, 1],
  finger: -1,
  at: [-0.16, 0.124, 0.365],
  dir: [0.198, -0.559, 0.805],
  roll: -5,
};
/** patrulha: arma atravessada no peito, cano para o chão à esquerda */
export const LOW: CarryHold = {
  ...ELBOWS,
  chest: [11.3, 3.3, -2],
  cR: [-2, 8],
  cL: [22, -2],
  finger: -1,
  at: [-0.154, 0.028, 0.347],
  dir: [0.439, -0.559, 0.703],
  roll: 14,
};
/** correndo: arma de través, junto do peito */
export const RUNNING: CarryHold = {
  ...ELBOWS,
  chest: [9.3, 14.6, 0],
  cR: [4, 4],
  cL: [22, -1],
  finger: -1,
  at: [-0.188, 0.092, 0.351],
  dir: [0.574, 0.003, 0.819],
  roll: 8.5,
};
/** porte alto: cano para cima e para a esquerda */
export const PORT: CarryHold = {
  ...ELBOWS,
  chest: [-1, 2, 3],
  cR: [8, -4],
  cL: [22, -1],
  finger: -1,
  at: [-0.2, 0.1, 0.361],
  dir: [0.246, 0.559, 0.792],
  roll: 3,
};
/** recarga: arma na frente do rosto, cano para cima e tombada para mostrar o alojamento, olhos no carregador */
export const RELOAD: CarryHold = {
  ...ELBOWS,
  pL: [0.6, -1, 0],
  chest: [14, -8.9, -2.4],
  cR: [16, -4],
  cL: [24, -4],
  finger: -1,
  at: [0.02, 0.22, 0.42],
  dir: [0.506, 0.471, 0.722],
  roll: 35.5,
  head: [22, 8, 2],
};
/** o que balança em cima da postura */
export interface Sway {
  /** respiração, de −1 a 1 */ breath?: number;
  /** coice, de 0 a 1 */ recoil?: number;
  /** passo: a arma anda (metros), o tronco e a cabeça giram (graus) */ shake?: V3;
  twist?: V3;
  nod?: V3;
}
const shoulders = (p: Posing, H: Hold, r = 0, b = 0) =>
  p.turn('clavicle_R', [0, H.cR[0] - r * 2, -H.cR[1] - b * 0.4]).turn('clavicle_L', [0, -H.cL[0], H.cL[1] + b * 0.4]);

/** põe tronco, ombros e cabeça na postura e diz onde a arma fica nela */
export function take(p: Posing, x: Ctx, H: Posture = AIM, o: Sway = {}): GunFrame {
  const { c, hold } = x,
    k = c.arm,
    r = o.recoil ?? 0,
    b = o.breath ?? 0,
    q = o.shake ?? [0, 0, 0],
    chest = M.add(H.chest, o.twist ?? [0, 0, 0]);
  if ('off' in H) {
    // mirando: a arma vai para a linha do olho direito, com a soleira no ombro
    p.torso([chest[0] + b * 0.5 - r * 2, chest[1], chest[2]]);
    shoulders(p, H, r, b)
      .turn('neck', H.neck)
      .face('head', [H.head[0] - r, H.head[1], H.head[2]]);
    const hd = c.at('head'),
      eye = p.point('head', M.add(hd, [-0.032 * k, 0.046 * k, 0.082 * k])),
      sh = p.point('upperarm_R', c.at('upperarm_R')),
      at: V3 = [
        eye[0] + H.off[0],
        eye[1] + H.off[1] - hold.sight + 0.0015 * b + r * 0.004,
        // e a ocular não encosta nos óculos
        (H.reach ? sh[2] + H.reach * k : Math.max(sh[2] + 0.085 * k + hold.stock, eye[2] + 0.085 - hold.eyepiece)) - r * 0.022,
      ];
    return gunFrame(M.add(at, q), [0, Math.sin(r * 1.9 * M.DEG), 1]);
  }
  p.torso([chest[0] - 0.7 * b, chest[1], chest[2]]);
  const h = M.add(H.head ?? [2, 0, 0], o.nod ?? [0, 0, 0]);
  look(p, h[0], h[1], h[2]);
  shoulders(p, H, 0, b);
  const at = p.point('chest', M.add(c.at('chest'), M.mul(H.at, k)));
  return gunFrame(M.add(at, [q[0], q[1] + 0.002 * b, q[2]]), M.add(M.norm(H.dir), M.mul(q, 2)), H.roll);
}
const UPPER = ['spine', 'chest', 'clavicle_L', 'clavicle_R', 'neck', 'head'];
/** a caminho de uma postura (w = 0) para outra (w = 1), com o tronco, a cabeça e a arma indo juntos */
export function pass(p: Posing, x: Ctx, A: Posture, B: Posture, w: number, o: Sway & { arc?: V3 } = {}): { G: GunFrame; H: Hold } {
  if (w <= 0) return { G: take(p, x, A, o), H: A };
  if (w >= 1) return { G: take(p, x, B, o), H: B };
  const a = p.copy(),
    b = p.copy(),
    Ga = take(a, x, A, o),
    Gb = take(b, x, B, o);
  p.mix(a, b, w, UPPER);
  return {
    G: mixGun(Ga, Gb, w, o.arc),
    H: { ...A, pR: M.mix(A.pR, B.pR, w), pL: M.mix(A.pL, B.pL, w), finger: M.lerp(A.finger, B.finger, S(0.1, 0.8, w)) },
  };
}
/** dedo do gatilho: −1 = esticado ao longo da arma, 0 = encostado no gatilho, 1 = apertando */
export const triggerHand = (g: TriggerGrip, t: number): Curls => ({
  ...g.curl,
  index: t < 0 ? mixBend(g.on, g.curl.index, -t) : mixBend(g.on, g.pulled, t),
});
/** as duas mãos na arma; left = quanto a de apoio já chegou; trigger = o dedo do gatilho, quando não é o da postura */
export function holdGun(p: Posing, x: Ctx, G: GunFrame, H: Hold = AIM, left = 1, trigger = H.finger) {
  const r = x.grips.right();
  toGoal(p, x.c, 'R', 1, gripGoal(G, r, H.pR));
  p.fingers('R', triggerHand(r, trigger));
  if (left > 0) {
    const l = x.grips.support();
    toGoal(p, x.c, 'L', left, gripGoal(G, l, H.pL));
    p.fingers('L', l.curl, left);
  }
  const t = x.parts.trigger;
  if (t && trigger > 0) p.piece(t[0], { rot: [0, 0, -t[1] * Math.min(1, trigger)] });
}
/** postura e mãos de uma vez */
const armed = (p: Posing, x: Ctx, H: Posture, o: Sway = {}) => holdGun(p, x, take(p, x, H, o), H);

/** base de tiro: pé esquerdo à frente, joelhos soltos */
export function stance(p: Posing, x: Ctx, drop = 0.045, sway = 0) {
  const { c } = x,
    L = c.leg,
    z0 = c.at('foot_L')[2];
  p.move('hips', [sway, -drop * L, 0.02 * L]).turn('hips', [4, -10, 0]);
  foot(p, c, 'L', { x: 0.15 * L, z: z0 + 0.2 * L, toe: 6 });
  foot(p, c, 'R', { x: 0.17 * L, z: z0 - 0.13 * L, toe: 32 });
}
/** agachado com o joelho direito perto do chão */
export function crouch(p: Posing, x: Ctx, drop = 0.42, sway = 0) {
  const { c } = x,
    L = c.leg,
    z0 = c.at('foot_L')[2];
  p.move('hips', [sway, -drop * L, -0.02 * L]).turn('hips', [6, -8, 0]);
  foot(p, c, 'L', { x: 0.14 * L, z: z0 + 0.3 * L, toe: 8, knee: 14 });
  foot(p, c, 'R', { x: 0.15 * L, z: z0 - 0.2 * L, toe: 14, pitch: 48, knee: 20 });
}
export const WALK: Gait = {
    stride: 1.32,
    stance: 0.61,
    lift: 0.055,
    heel: 40,
    strike: -20,
    width: 0.088,
    drop: 0.034,
    bob: 0.014,
    sway: 0.02,
    yaw: 5,
    lean: 5,
  },
  RUN: Gait = {
    stride: 2.35,
    stance: 0.34,
    lift: 0.3,
    heel: 52,
    strike: -8,
    width: 0.07,
    drop: 0.07,
    bob: 0.03,
    sway: 0.012,
    yaw: 9,
    lean: 15,
    front: 0.4,
    top: 0.43,
  };
/** coice de um tiro dado em t = 0: sobe em 36 ms e volta sozinho */
export const kick = (t: number, end = 0.33) =>
  t <= 0 ? 0 : t < 0.036 ? S(0, 0.036, t) : Math.exp(-(t - 0.036) / 0.075) * (1 - S(end - 0.08, end, t));
/** ferrolho, cápsula e gatilho de um tiro dado há t segundos */
export function cycle(p: Posing, x: Ctx, t: number) {
  const { bolt, shell } = x.parts;
  if (bolt) p.piece(bolt[0], { at: [-bolt[1] * hump(t, 0.004, 0.034, 0.04, 0.085), 0, 0] });
  if (shell) {
    // sai pela janela do lado direito, para trás e para cima, girando, e cai
    const u = t - 0.03,
      show = u > 0 && u < 0.45,
      q = Math.max(0, u);
    p.piece(shell, {
      show,
      at: show ? [-0.05 - 0.9 * q, 0.004 + 1.5 * q - 4.9 * q * q, 0.016 + 2.6 * q] : [0, 0, 0],
      rot: show ? [q * 700, -q * 1300, q * 260] : [0, 0, 0],
    });
  }
}

/** a mão que pega o carregador, em relação a ele: leva o pulso ao lugar em que a arma estaria */
const inHand = (p: Posing, g: Reach): M4 => M.invert(M.mmul(M.translation(g.at), p.handTurn('L', g.fingers, g.palm)));
/** peça da arma no mundo, quando a arma inteira estaria em W */
const onFrame = (x: Ctx, piece: string, W: M4): M4 => {
  const q = x.r.run.get(piece);
  return M.mmul(W, M.mmul(M.translation(q.at), M.rotationEuler(q.rot)));
};
/** o bolso do peito como se fosse a arma: o carregador dela coincide com o que está guardado, de cabeça para baixo. pull = quanto já saiu */
function pouchFrame(p: Posing, x: Ctx, pull: number, tilt: number): GunFrame {
  const { at, up, front } = x.pouch,
    { axis, base } = x.grips.magazine(),
    U = M.norm(up),
    y = M.neg(U),
    z = M.norm(M.sub(front, M.mul(y, M.dot(front, y)))),
    // o eixo do carregador (base → boca) aponta para o fundo do bolso
    R = M.mmul(M.fromFrame(M.cross(y, z), y, z, [0, 0, 0]), M.rotationAxis([0, 0, 1], Math.PI / 2 - Math.atan2(axis[1], axis[0]))),
    // sai para cima e tomba para a frente, por cima da beirada do bolso
    side = M.norm(M.cross(U, z)),
    lip = M.sub(at, M.mul(U, 0.13)),
    T = M.rotationAxis(side, tilt * M.DEG),
    W = p.world('chest'),
    turn: M4 = [...W.slice(0, 12), 0, 0, 0, 1] as M4,
    o = M.sub(at, M.xf(R, base)),
    q = M.add(M.add(lip, M.xf(T, M.sub(o, lip))), M.add(M.mul(U, pull), M.mul(z, tilt * 0.0007)));
  return { at: p.point('chest', q), R: M.mmul(turn, M.mmul(T, R)) };
}

/** os tempos de uma recarga, em segundos */
interface Reload {
  end: number;
  /** o indicador aperta o retém */ press: number;
  /** a mão esquerda pega o usado, puxa para fora e larga; sem isso, ele cai sozinho quando o retém é apertado */ strip?: [
    number,
    number,
    number,
  ];
  /** pega o novo no bolso, já fora dele, na boca do alojamento, encaixado */ fresh: [number, number, number, number];
  /** o polegar chega ao retém do ferrolho e solta o ferrolho, que estava preso atrás */ bolt?: [number, number];
  /** a mão de volta ao guarda-mão */ back: number;
}
/** arma, carregadores e mão esquerda de uma recarga, quadro a quadro */
function reload(p: Posing, x: Ctx, t: number, o: Reload, lower: (p: Posing) => void, rest: Posture = AIM) {
  const { c, parts, grips } = x,
    k = c.arm,
    { end, press, strip, bolt, back } = o,
    [grab, clear, mouth, home] = o.fresh,
    g = grips.magazine(),
    down = M.neg(g.axis),
    // o carregador encaixa com um tranco, e o ferrolho fecha com outro, menor
    tap = (u: number) =>
      Math.exp(-(((u - home - 0.01) / 0.04) ** 2)) * 0.01 + (bolt ? Math.exp(-(((u - bolt[1] - 0.03) / 0.03) ** 2)) * 0.005 : 0),
    gun = (q: Posing, u: number) => {
      lower(q);
      const near = hump(u, grab - 0.3, grab - 0.02, clear, mouth),
        r = pass(q, x, rest, RELOAD, hump(u, 0, 0.36, back - 0.2, end - 0.04), { shake: [0, tap(u), 0], arc: [0, -0.015, 0.02] });
      // o ombro vem para trás quando a mão vai ao bolso do peito
      q.turn('clavicle_L', [0, 24 * near, 16 * near]);
      return r;
    },
    /** a mão esquerda no instante u; devolve onde a arma estaria pelo carregador que ela segura */
    left = (q: Posing, u: number, { G, H }: ReturnType<typeof gun>): M4 => {
      const well = (d: number, side = 0): HandGoal => {
          const h = gripGoal(G, g, H.pL);
          return { ...h, at: M.add(h.at, M.add(M.mul(dirGun(G, down), d), [side, 0, 0])) };
        },
        guard = gripGoal(G, grips.support(), H.pL),
        pocket = gripGoal(pouchFrame(q, x, 0.125 * k * S(grab + 0.01, clear, u), 11 + 11 * S(grab, grab + 0.12, u)), g, [1, -0.5, 0.1]),
        hand = grips.support().curl,
        open = mixCurls(g.curl, LOOSE, 0.75),
        K: Stop[] = [{ t: 0.08, on: 'guard', goal: guard }],
        F: [number, Curls][] = [[0.04, hand]];
      if (strip) {
        const [a, b, d] = strip,
          out = 0.135 * k * S(a + 0.03, b, u);
        K.push(
          { t: a, on: 'well', goal: well(out), arc: [0.02, -0.05, 0] },
          { t: b, on: 'well', goal: well(out) },
          { t: d + 0.02, on: 'toss', goal: well(0.24 * k, 0.09 * k) },
        );
        F.push([a - 0.2, open], [a - 0.08, open], [a + 0.03, g.curl], [d - 0.03, g.curl], [d + 0.06, open]);
      } else F.push([0.2, open]);
      K.push(
        { t: grab, on: 'pouch', goal: pocket, arc: [0.06, 0, 0.07] },
        { t: clear - 0.03, on: 'pouch', goal: pocket },
        { t: mouth, on: 'new', goal: well(0.13 * k * (1 - S(mouth - 0.02, home, u))), arc: [0.03, 0, 0.05] },
        { t: home + 0.05, on: 'new', goal: well(0.13 * k * (1 - S(mouth - 0.02, home, u))) },
      );
      F.push([grab - 0.08, open], [grab + 0.02, g.curl], [home + 0.04, g.curl]);
      if (bolt) {
        const b = grips.boltCatch(),
          push = gripGoal(G, b, [0.3, -1, 0.4]);
        K.push({ t: bolt[0], on: 'bolt', goal: push }, { t: bolt[1] + 0.06, on: 'bolt', goal: push });
        F.push(
          [bolt[0] - 0.04, { ...b.curl, thumb: b.off }],
          [bolt[0] + 0.01, { ...b.curl, thumb: b.off }],
          [bolt[1], b.curl],
          [bolt[1] + 0.06, b.curl],
        );
      }
      K.push({ t: back, on: 'guard', goal: guard, arc: [0.03, -0.03, 0] }, { t: end, on: 'guard', goal: guard });
      F.push([back - 0.14, mixCurls(hand, LOOSE, 0.7)], [back + 0.02, hand]);
      route(q, 'L', K, u);
      fingersAt(q, 'L', F, u);
      return M.mmul(q.world('hand_L'), inHand(q, g));
    },
    A = gun(p, t),
    right = grips.right(),
    push = hump(t, press - 0.12, press, press + 0.1, press + 0.3);
  holdGun(p, x, A.G, A.H, 0);
  // o indicador larga a arma e aperta o retém
  if (push > 0)
    p.fingers('R', { ...LOOSE, index: mixBend(right.curl.index, right.release, push).map((v, i) => v - right.curl.index[i]) as Bend });
  if (parts.release) p.piece(parts.release[0], { at: [0, 0, -parts.release[1] * S(0.7, 1, push)] });
  if (bolt) {
    // o ferrolho espera atrás e fecha quando o polegar solta o retém
    if (parts.bolt) p.piece(parts.bolt[0], { at: [-parts.bolt[1] * (1 - S(bolt[1], bolt[1] + 0.05, t)), 0, 0] });
    if (parts.catch) p.piece(parts.catch[0], { rot: [-parts.catch[1] * (1 - S(bolt[1] - 0.03, bolt[1] + 0.02, t)), 0, 0] });
  }
  const held = left(p, t, A),
    { mag, spare = mag } = parts;
  if (!mag) return;
  // onde o usado está quando a mão, ou a arma, o larga
  const free = strip ? strip[2] : press + 0.15,
    from = once(x, `solto ${free} ${end}`, () => {
      const q = p.blank(),
        a = gun(q, free);
      return strip ? left(q, free, a) : matGun({ at: M.add(a.G.at, M.mul(dirGun(a.G, down), 0.1 * k)), R: a.G.R });
    });
  if (t >= end) return;
  if (t < free) {
    if (strip && t > strip[0]) p.carry(mag, onFrame(x, mag, held));
    else if (!strip && t > press) p.piece(mag, { at: M.mul(down, 0.1 * k * ((t - press) / (free - press)) ** 2) });
  } else if (mag !== spare || t < grab)
    p.carry(
      mag,
      onFrame(
        x,
        mag,
        falling(
          from,
          g.mid,
          g.half,
          strip ? [0.35, -0.5, 0.25] : M.mul(dirGun(A.G, down), 1.1),
          strip ? [160, 60, -220] : [70, 0, -150],
          t - free,
        ),
      ),
    );
  // o novo aparece na mão que o tira do bolso e fica na arma até o fim do clipe
  if (t >= grab && t < home) p.carry(spare!, onFrame(x, spare!, held));
  if (mag !== spare) p.piece(spare!, { show: t >= grab });
  if (x.pouch.piece && t >= grab) p.piece(x.pouch.piece, { show: false });
}

export const RIFLE: Library = {
  'Arma baixa': {
    seconds: 4,
    loop: true,
    group: 'Arma longa',
    about: 'Parado com a arma longa atravessada, cano para o chão',
    f: (p, _t, k, x) => {
      const w = breathe(k + 0.12);
      stance(p, x, 0.02, 0.005 * w);
      armed(p, x, LOW, { breath: breathe(k), twist: [0, 0, -0.5 * w], nod: [-1, 4 * Math.sin(TAU * k) + 1.5 * Math.sin(2 * TAU * k), 0] });
    },
  },
  'Andar com arma': {
    seconds: 1.04,
    loop: true,
    group: 'Arma longa',
    about: 'Anda com a arma baixa, 1,2 m/s',
    speed: [1.2, 0],
    cues: [
      [0, 'Pé esquerdo no chão'],
      [0.52, 'Pé direito no chão'],
    ],
    f: (p, _t, k, x) => {
      const [a, b] = [TAU * k, 2 * TAU * k];
      gait(p, x.c, k, { ...WALK, stride: 1.25, yaw: 4 });
      armed(p, x, LOW, {
        shake: [0.004 * Math.sin(a), 0.005 * Math.cos(b - 0.9), 0],
        twist: [1, 2 * Math.cos(a), -Math.sin(a)],
        nod: [0.8 * Math.cos(b), 0, 0],
      });
    },
  },
  'Correr com arma': {
    seconds: 0.68,
    loop: true,
    group: 'Arma longa',
    about: 'Corre com a arma junto ao peito, 3,3 m/s',
    speed: [3.3, 0],
    cues: [
      [0, 'Pé esquerdo no chão'],
      [0.34, 'Pé direito no chão'],
    ],
    f: (p, _t, k, x) => {
      const [a, b] = [TAU * k, 2 * TAU * k];
      gait(p, x.c, k, { ...RUN, stride: 2.25, yaw: 7, lean: 13 });
      armed(p, x, RUNNING, {
        shake: [0.012 * Math.sin(a), 0.014 * Math.cos(b - 0.9), 0.006 * Math.sin(b)],
        twist: [4, 4 * Math.cos(a), -1.5 * Math.sin(a)],
        nod: [2 + 1.5 * Math.cos(b), 0, 0],
      });
    },
  },
  Mirar: {
    seconds: 3,
    loop: true,
    group: 'Arma longa',
    about: 'Arma longa no ombro, olho na mira, respirando',
    f: (p, _t, k, x) => {
      stance(p, x);
      armed(p, x, AIM, { breath: breathe(k) });
    },
  },
  'Andar mirando': {
    seconds: 1.16,
    loop: true,
    group: 'Arma longa',
    about: 'Avança mirando, com passo curto e quadril baixo, 0,8 m/s',
    speed: [0.79, 0],
    cues: [
      [0, 'Pé esquerdo no chão'],
      [0.58, 'Pé direito no chão'],
    ],
    f: (p, _t, k, x) => {
      gait(p, x.c, k, {
        ...WALK,
        stride: 0.92,
        stance: 0.64,
        lift: 0.045,
        heel: 28,
        strike: -12,
        width: 0.1,
        drop: 0.085,
        bob: 0.007,
        sway: 0.014,
        yaw: 3,
        lean: 7,
      });
      armed(p, x, AIM, { breath: 0.7 * Math.cos(2 * TAU * k) });
    },
  },
  'Agachado mirando': {
    seconds: 3,
    loop: true,
    group: 'Arma longa',
    about: 'Um joelho perto do chão, arma no ombro',
    f: (p, _t, k, x) => {
      crouch(p, x);
      armed(p, x, AIM, { breath: breathe(k) });
    },
  },
  Atirar: {
    seconds: 0.36,
    group: 'Arma longa',
    about: 'Um tiro com coice, partindo e voltando da mira',
    cues: [[0.034, 'Tiro']],
    f: (p, t, _k, x) => {
      stance(p, x);
      holdGun(p, x, take(p, x, AIM, { recoil: kick(t - 0.034, 0.32) }), AIM, 1, hump(t, 0, 0.034, 0.12, 0.24));
      cycle(p, x, t - 0.034);
    },
  },
  Recarregar: {
    seconds: 2.6,
    group: 'Arma longa',
    about: 'Solta o carregador usado, tira outro do colete, encaixa e volta à mira',
    cues: [
      [0.42, 'Aperta o retém'],
      [0.47, 'Carregador sai'],
      [0.77, 'Larga o usado'],
      [1.12, 'Pega o carregador novo'],
      [1.79, 'Carregador entra'],
    ],
    f: (p, t, _k, x) =>
      reload(p, x, t, { end: 2.6, press: 0.42, strip: [0.44, 0.64, 0.77], fresh: [1.12, 1.32, 1.6, 1.79], back: 2.14 }, (q) =>
        stance(q, x),
      ),
  },
  'Recarga vazia': {
    seconds: 2.5,
    group: 'Arma longa',
    about: 'Ferrolho aberto: o carregador vazio cai, entra o novo e o polegar solta o ferrolho',
    cues: [
      [0.34, 'Aperta o retém'],
      [0.49, 'Carregador cai'],
      [0.66, 'Pega o carregador novo'],
      [1.33, 'Carregador entra'],
      [1.62, 'Ferrolho fecha'],
    ],
    f: (p, t, _k, x) =>
      reload(p, x, t, { end: 2.5, press: 0.34, fresh: [0.66, 0.86, 1.14, 1.33], bolt: [1.54, 1.62], back: 2.0 }, (q) => stance(q, x)),
  },
};
