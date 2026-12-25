/**
 * Braço de gente: até onde cada junta vai e como o giro se reparte do ombro ao pulso.
 * O pulso só dobra e desvia; quem vira a palma é o antebraço, e quem vira o cotovelo é o ombro.
 */
import * as M from '../kernel/math.ts';

type V3 = M.V3;
type M4 = M.M4;
export type Side = 'L' | 'R';

export interface ArmAngles {
  /** giro do antebraço: 0 = polegar para cima com o cotovelo dobrado, + = palma para o ombro, − = palma para o chão */ turn: number;
  /** pulso: + dobra para a palma, − para as costas da mão */ bend: number;
  /** pulso: + desvia para o polegar, − para o mindinho */ side: number;
  /** cotovelo: 0 = esticado */ elbow: number;
  /** giro do braço em torno dele mesmo, a partir do repouso */ roll: number;
}
/** alcance de cada junta de um adulto, em graus (goniometria clínica, arredondada) */
export const ARM_LIMITS: Record<keyof ArmAngles, [number, number]> = {
  turn: [-80, 88],
  bend: [-62, 68],
  side: [-32, 20],
  elbow: [0, 148],
  roll: [-88, 88],
};
/** onde a junta trabalha sem esforço: centro e folga */
const EASY: Record<'turn' | 'bend' | 'side' | 'roll', [number, number]> = {
  turn: [6, 55],
  bend: [-10, 38],
  side: [-6, 18],
  roll: [0, 62],
};

/** medidas e eixos do braço no repouso */
export interface ArmRest {
  A: V3;
  B: V3;
  C: V3;
  la: number;
  lb: number;
  /** eixos do braço e do antebraço */ u: V3;
  a: V3;
  /** lado para onde o antebraço dobra, de través no antebraço */ k: V3;
  /** mão: dedos, palma e polegar */ f: V3;
  n: V3;
  t: V3;
  /** mão do sistema formado por esses três eixos: ±1 */ g: number;
}
export function armRest(at: (b: string) => V3, s: Side): ArmRest {
  const q = (b: string) => at(b + '_' + s),
    A = q('upperarm'),
    B = q('forearm'),
    C = q('hand'),
    f = M.norm(M.sub(q('middle'), C)),
    w = M.norm(M.cross(f, M.sub(q('pinky'), q('index')))),
    n = s === 'R' ? w : M.neg(w),
    th = M.sub(q('index'), q('pinky')),
    c = M.cross(f, n),
    t = M.dot(c, th) > 0 ? c : M.neg(c),
    a = M.norm(M.sub(C, B)),
    l = M.norm(M.sub(C, A)),
    e = M.sub(B, A),
    s0 = M.sub(e, M.mul(l, M.dot(e, l))),
    // braço reto no repouso: o cotovelo dobra para a frente
    back: V3 = M.len(s0) > 1e-4 ? M.neg(s0) : [0, 0, 1];
  return {
    A,
    B,
    C,
    la: M.dist(A, B),
    lb: M.dist(B, C),
    u: M.norm(e),
    a,
    k: M.norm(M.sub(back, M.mul(a, M.dot(back, a)))),
    f,
    n,
    t,
    g: Math.sign(M.dot(f, M.cross(n, t))),
  };
}
/** giro e dobra do pulso, dados o antebraço (eixo d e lado da dobra k) e os eixos da mão no mundo */
export function wristOf(d: V3, k: V3, F: V3, N: V3, T: V3): { turn: number; bend: number; side: number } {
  const c = M.dot(d, F),
    e = M.add(F, d),
    flat = (v: V3): V3 => M.sub(v, M.mul(e, M.dot(v, d) / Math.max(1e-6, 1 + c))),
    N0 = flat(N),
    T0 = flat(T),
    o = Math.acos(M.clamp(c, -1, 1)),
    q = o < 1e-5 ? 1 : o / Math.sin(o);
  return {
    turn: Math.atan2(M.dot(k, N0), M.dot(k, T0)) / M.DEG,
    bend: (q * M.dot(F, N0)) / M.DEG,
    side: (q * M.dot(F, T0)) / M.DEG,
  };
}
/** o caminho de volta: eixos da mão a partir dos ângulos */
export function wristAxes(d: V3, k: V3, g: number, w: { turn: number; bend: number; side: number }): [V3, V3, V3] {
  const q = M.mul(M.cross(d, k), g),
    [c, s] = [Math.cos(w.turn * M.DEG), Math.sin(w.turn * M.DEG)],
    T0 = M.add(M.mul(k, c), M.mul(q, s)),
    N0 = M.sub(M.mul(k, s), M.mul(q, c)),
    o = Math.hypot(w.bend, w.side) * M.DEG;
  if (o < 1e-6) return [d, N0, T0];
  const p = M.mul(M.add(M.mul(N0, w.bend * M.DEG), M.mul(T0, w.side * M.DEG)), 1 / o),
    F = M.add(M.mul(d, Math.cos(o)), M.mul(p, Math.sin(o))),
    e = M.add(d, F),
    tilt = (v: V3): V3 => M.sub(v, M.mul(e, M.dot(v, F) / Math.max(1e-6, 1 + M.dot(d, F))));
  return [F, tilt(N0), tilt(T0)];
}
/** aproxima do limite sem bater nele: livre até 80 % do curso, depois cada vez mais preso */
export function soften(x: number, [lo, hi]: [number, number]): number {
  const L = x < 0 ? -lo : hi,
    v = Math.abs(x),
    a = 0.8 * L;
  return v <= a ? x : Math.sign(x) * (a + (L - a) * Math.tanh((v - a) / (L - a)));
}
/** esforço de uma junta: baixo na folga, alto fora dela */
const strain = (x: number, [c, r]: [number, number]) => {
  const v = Math.abs((x - c) / r);
  return v * v + (v > 1 ? 7 * (v - 1) ** 2 : 0);
};
/** giro em torno do próprio eixo contido numa rotação, em graus: a parte que sobra sem a dobra */
export function rollOf(m: M4, axis: V3): number {
  // quatérnio da matriz; só interessam w e a projeção no eixo
  const tr = m[0] + m[5] + m[10];
  let w: number, v: V3;
  if (tr > 0) {
    const s = Math.sqrt(tr + 1) * 2;
    w = s / 4;
    v = [(m[6] - m[9]) / s, (m[8] - m[2]) / s, (m[1] - m[4]) / s];
  } else if (m[0] > m[5] && m[0] > m[10]) {
    const s = Math.sqrt(1 + m[0] - m[5] - m[10]) * 2;
    w = (m[6] - m[9]) / s;
    v = [s / 4, (m[4] + m[1]) / s, (m[8] + m[2]) / s];
  } else if (m[5] > m[10]) {
    const s = Math.sqrt(1 + m[5] - m[0] - m[10]) * 2;
    w = (m[8] - m[2]) / s;
    v = [(m[4] + m[1]) / s, s / 4, (m[9] + m[6]) / s];
  } else {
    const s = Math.sqrt(1 + m[10] - m[0] - m[5]) * 2;
    w = (m[1] - m[4]) / s;
    v = [(m[8] + m[2]) / s, (m[9] + m[6]) / s, s / 4];
  }
  const a = (2 * Math.atan2(M.dot(v, axis), w)) / M.DEG;
  return a > 180 ? a - 360 : a < -180 ? a + 360 : a;
}
const frame = (u: V3, x: V3): M4 => {
  const y = M.norm(u);
  return M.fromFrame(x, y, M.cross(x, y), [0, 0, 0]);
};
/** giro no mundo do braço que leva o cotovelo a B com a dobradiça certa */
export function upperTurn(r: ArmRest, A: V3, B: V3, hinge: V3): M4 {
  const l0 = M.norm(M.sub(r.C, r.A)),
    e = M.sub(r.B, r.A),
    s0 = M.sub(e, M.mul(l0, M.dot(e, l0))),
    side0 = M.len(s0) > 1e-4 ? M.norm(s0) : M.norm(M.sub([0, 0, 1], M.mul(l0, l0[2]))),
    hinge0 = M.norm(M.cross(l0, side0));
  return M.mmul(frame(M.sub(B, A), hinge), M.invert(frame(e, hinge0)));
}

/**
 * Para onde o cotovelo aponta e como a mão fica, para levar o pulso até W com a mão no giro R sem forçar nenhuma junta.
 * pole é a preferência de quem anima; chest é o giro do tronco no mundo. Se ainda assim o pulso passaria do limite, a mão cede.
 */
export function solveArm(
  r: ArmRest,
  A: V3,
  W: V3,
  R: M4,
  pole: V3,
  chest: M4,
  /** quanto um ponto do braço entra no corpo ou no equipamento, em metros */ inside: (p: V3) => number = () => 0,
): { pole: V3; hand: M4; angles: ArmAngles; strain: number } {
  const d0 = M.sub(W, A),
    far = M.len(d0) || 1e-6,
    // o antebraço encosta no braço antes de fechar de todo
    near = Math.sqrt(r.la * r.la + r.lb * r.lb + 2 * r.la * r.lb * Math.cos(ARM_LIMITS.elbow[1] * M.DEG)),
    D = M.clamp(far, near, (r.la + r.lb) * 0.9995),
    dir = M.mul(d0, 1 / far),
    a = (r.la * r.la + D * D - r.lb * r.lb) / (2 * D),
    h = Math.sqrt(Math.max(0, r.la * r.la - a * a)),
    C = M.add(A, M.mul(dir, D)),
    s0 = M.norm(M.sub(pole, M.mul(dir, M.dot(pole, dir)))),
    t0 = M.cross(dir, s0),
    F = M.xf(R, r.f),
    N = M.xf(R, r.n),
    T = M.xf(R, r.t),
    back = M.invert(chest);
  const at = (phi: number) => {
    const [c, s] = [Math.cos(phi * M.DEG), Math.sin(phi * M.DEG)],
      e: V3 = M.add(M.mul(s0, c), M.mul(t0, s)),
      B = M.add(A, M.add(M.mul(dir, a), M.mul(e, h))),
      d = M.norm(M.sub(C, B)),
      k = M.norm(M.sub(M.mul(e, -1), M.mul(d, -M.dot(e, d)))),
      w = wristOf(d, k, F, N, T),
      roll = rollOf(M.mmul(back, upperTurn(r, A, B, M.norm(M.cross(dir, e)))), r.u);
    return { e, d, k, w, roll, B };
  };
  const cost = (phi: number) => {
    const q = at(phi);
    return (
      strain(q.w.turn, EASY.turn) +
      strain(q.w.bend, EASY.bend) +
      strain(q.w.side, EASY.side) +
      0.7 * strain(q.roll, EASY.roll) +
      // o braço pesa: sem motivo para subir, o cotovelo fica baixo
      0.9 * ((q.B[1] - A[1]) / r.la + 1) ** 2 +
      // cotovelo e braço por fora do colete
      (inside(q.B) / 0.02) ** 2 +
      (inside(M.mix(q.B, C, 0.4)) / 0.035) ** 2 +
      0.3 * (phi / 45) ** 2
    );
  };
  // média dos giros do cotovelo pesada pelo conforto: muda sem salto de um quadro para o outro
  let sw = 0,
    sp = 0,
    best = 1e9;
  const E: [number, number][] = [];
  for (let p = -80; p <= 80; p += 8) {
    const c = cost(p);
    E.push([p, c]);
    best = Math.min(best, c);
  }
  for (const [p, c] of E) {
    const w = Math.exp(-(c - best) * 5);
    sw += w;
    sp += w * p;
  }
  const phi = sp / sw,
    q = at(phi),
    lim = {
      turn: soften(q.w.turn, ARM_LIMITS.turn),
      bend: soften(q.w.bend, ARM_LIMITS.bend),
      side: soften(q.w.side, ARM_LIMITS.side),
    },
    [f, n, t] = wristAxes(q.d, q.k, r.g, lim),
    zero: V3 = [0, 0, 0];
  return {
    pole: q.e,
    hand: M.mmul(M.fromFrame(f, n, t, zero), M.invert(M.fromFrame(r.f, r.n, r.t, zero))),
    angles: {
      ...lim,
      elbow: 180 - Math.acos(M.clamp((r.la * r.la + r.lb * r.lb - D * D) / (2 * r.la * r.lb), -1, 1)) / M.DEG,
      roll: q.roll,
    },
    strain: cost(phi),
  };
}
