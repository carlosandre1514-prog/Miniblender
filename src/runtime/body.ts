/**
 * Corpo em movimento: medidas do esqueleto, pés com apoio de verdade, passada, alvos das mãos e armas nas mãos. É a base dos
 * movimentos prontos (moves.ts, rifle.ts, pistol.ts). As medidas saem do esqueleto que recebe o movimento, então o mesmo passo serve
 * num boneco de 1,50 m e num de 2 m.
 * Eixos do personagem: x para a esquerda dele, y para cima, z para a frente. Graus nos ângulos.
 */
import * as M from '../kernel/math.ts';
import { DIGITS, type Grip, handModel, type HandModel, mixBend } from './grasp.ts';
import { type Curls, Grips, type GunHold, HANDGUN, HOLD } from './hold.ts';
import { part, type Posing, type Rig } from './rig.ts';

type V3 = M.V3;
type M4 = M.M4;
export type Side = 'L' | 'R';
export const TAU = Math.PI * 2,
  SIDES: Side[] = ['L', 'R'],
  S = M.smoothstep,
  sgn = (s: Side) => (s === 'L' ? 1 : -1);
const E = (x: number, y: number, z: number): M4 => M.rotationEuler([x, y, z]);

/** curva por pontos [tempo, valor], parando em cada ponto; valor = número ou vetor */
export function keyed<T extends number | V3>(K: [number, T][], t: number): T {
  let i = 0;
  while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const [a, b] = [K[i], K[Math.min(i + 1, K.length - 1)]],
    w = b[0] > a[0] ? S(a[0], b[0], t) : 1;
  return (typeof a[1] === 'number' ? M.lerp(a[1] as number, b[1] as number, w) : M.mix(a[1] as V3, b[1] as V3, w)) as T;
}

/** onde a mão deve ir: centro do pulso, direção dos dedos, lado da palma e para onde o cotovelo aponta */
export interface HandGoal {
  at: V3;
  fingers: V3;
  palm: V3;
  pole: V3;
  /** folga de quem segura: a mão pode girar até range graus em volta de axis, por pivot, para o braço ficar mais solto */
  free?: { axis: V3; pivot: V3; range: number };
}

/** medidas do esqueleto em repouso, usadas por todos os movimentos */
export class Build {
  at: (b: string) => V3;
  /** perna e braço em relação ao corpo de 1,80 m para o qual os movimentos foram escritos */ leg: number;
  arm: number;
  /** quanto o pé já aponta para fora no repouso */ toe: number;
  /** anda na ponta do pé, como bicho: o calcanhar fica no ar */ tiptoe: boolean;
  /** quadril mais largo que o de gente: 1 = igual */ wide: number;
  private r: Rig;
  private hands: Partial<Record<Side, HandModel>> = {};
  private held = new Map<string, Grips>();
  private shapes: unknown[] = [];
  constructor(r: Rig) {
    this.r = r;
    const { bones, at } = r.body;
    this.at = (b) => at[bones.indexOf(b)];
    this.leg = (this.at('thigh_L')[1] - this.at('foot_L')[1]) / 0.898;
    this.arm = (M.dist(this.at('upperarm_L'), this.at('forearm_L')) + M.dist(this.at('forearm_L'), this.at('hand_L'))) / 0.448;
    const d = M.sub(this.at('toes_L'), this.at('foot_L'));
    this.toe = Math.atan2(d[0], d[2]) / M.DEG;
    this.tiptoe = this.at('foot_L')[1] > 0.3 * this.leg;
    this.wide = Math.max(1, this.at('thigh_L')[0] / this.leg / 0.125);
  }
  /** a mão com carne e luva, para calcular pegadas */
  hand(s: Side): HandModel {
    return (this.hands[s] ??= handModel(this.at, s, this.r.flesh));
  }
  /** as pegadas de uma arma: calculadas na primeira vez e guardadas */
  grips(h: Required<GunHold>): Grips {
    let i = this.shapes.indexOf(h.shape);
    if (i < 0) i = this.shapes.push(h.shape) - 1;
    const k = JSON.stringify({ ...h, shape: i });
    if (!this.held.has(k)) this.held.set(k, new Grips((s) => this.hand(s), h));
    return this.held.get(k)!;
  }
}

/**
 * Pé com apoio de verdade: x e z = lugar da sola reta; pitch > 0 levanta o calcanhar girando na ponta do pé, < 0 levanta a ponta
 * girando no calcanhar; up tira o pé do chão; toe = quanto aponta para fora.
 */
export function foot(p: Posing, c: Build, s: Side, o: { x: number; z: number; up?: number; pitch?: number; toe?: number; knee?: number }) {
  const g = sgn(s),
    A = c.at('foot_' + s),
    T = c.at('toes_' + s),
    toe = o.toe ?? c.toe,
    // quem anda na ponta do pé não bate o calcanhar no chão
    pitch = c.tiptoe ? 0.5 * Math.max(0, o.pitch ?? 0) : (o.pitch ?? 0),
    k = Math.hypot(T[0] - A[0], T[2] - A[2]),
    dir0: V3 = [Math.sin(c.toe * M.DEG) * g, 0, Math.cos(c.toe * M.DEG)],
    // pontos de apoio na sola, em relação ao tornozelo
    d: V3 = pitch > 0 ? [dir0[0] * k * 1.04, -A[1], dir0[2] * k * 1.04] : [-dir0[0] * k * 0.38, -A[1], -dir0[2] * k * 0.38],
    back = E(0, -c.toe * g, 0),
    turn = E(0, (toe - c.toe) * g, 0),
    R = M.mmul(E(0, toe * g, 0), M.mmul(E(pitch, 0, 0), back)),
    P = M.add([o.x * g, A[1] + (o.up ?? 0), o.z], M.sub(M.xf(turn, d), M.xf(R, d))),
    kn = (o.knee ?? toe * 0.6 + 4) * M.DEG;
  p.reach('foot_' + s, P, { pole: [Math.sin(kn) * g, 0.12, Math.cos(kn)], face: R });
  // os dedos continuam no chão enquanto o calcanhar sobe
  if (pitch > 0)
    p.turn('toes_' + s, M.mmul(E(0, c.toe * g, 0), M.mmul(E(-Math.min(52, pitch * 0.9) * S(0.12, 0.02, o.up ?? 0), 0, 0), back)));
}
/** pés no lugar em que estão no repouso, enquanto o quadril se mexe */
export const planted = (p: Posing, c: Build) => {
  for (const s of SIDES) p.reach('foot_' + s, c.at('foot_' + s), { face: [0, 0, 0] });
};

export interface Gait {
  /** distância de um ciclo inteiro (dois passos), em metros */ stride: number;
  /** parte do ciclo com o pé no chão */ stance: number;
  /** altura do pé no meio do passo */ lift: number;
  /** calcanhar no fim do apoio e na batida do pé, em graus */ heel: number;
  strike: number;
  /** metade da distância entre os pés */ width: number;
  /** quanto o quadril desce, sobe e desce, e balança para os lados */ drop: number;
  bob: number;
  sway: number;
  /** giro do quadril e inclinação do corpo */ yaw: number;
  lean: number;
  /** parte do apoio que fica à frente do quadril */ front?: number;
  /** instante do ponto mais alto do quadril: 0,3 andando (meio do apoio), 0,43 correndo (no ar) */ top?: number;
}
/** passada no lugar: quadril, coluna e pernas. O jogo move o personagem na velocidade stride / duração */
export function gait(p: Posing, c: Build, k: number, o: Gait) {
  const a = TAU * k,
    L = c.leg,
    top = o.top ?? 0.3;
  p.move('hips', [o.sway * Math.sin(a) * L, (-o.drop + o.bob * Math.cos(2 * TAU * (k - top))) * L, 0]).turn('hips', [
    o.lean * 0.45,
    -o.yaw * Math.cos(a),
    o.yaw * 0.45 * Math.sin(a),
  ]);
  p.turn('spine', [o.lean * 0.3, o.yaw * 0.75 * Math.cos(a), -o.yaw * 0.3 * Math.sin(a)]).turn('chest', [
    o.lean * 0.25,
    o.yaw * 0.95 * Math.cos(a),
    -o.yaw * 0.12 * Math.sin(a),
  ]);
  for (const s of SIDES) {
    const f = (k + (s === 'L' ? 0 : 0.5)) % 1,
      A = o.stance,
      T = o.stride * A * L,
      zf = T * (o.front ?? 0.45),
      zb = zf - T;
    let z: number,
      up = 0,
      pitch: number;
    if (f < A) {
      const q = f / A;
      z = zf - T * q;
      pitch = q < 0.18 ? o.strike * (1 - q / 0.18) : q > 0.45 ? o.heel * ((q - 0.45) / 0.55) ** 1.7 : 0;
    } else {
      const u = (f - A) / (1 - A),
        v = -T * ((1 - A) / A) * 0.5,
        [h0, h1, h2, h3] = [2 * u ** 3 - 3 * u * u + 1, u ** 3 - 2 * u * u + u, 3 * u * u - 2 * u ** 3, u ** 3 - u * u];
      z = h0 * zb + h1 * v + h2 * zf + h3 * v;
      up = o.lift * L * Math.sin(Math.PI * u ** 0.8) ** 1.5;
      pitch = keyed<number>(
        [
          [0, o.heel],
          [0.18, o.heel * 1.2],
          [0.62, 6],
          [0.88, o.strike],
          [1, o.strike],
        ],
        u,
      );
    }
    foot(p, c, s, { x: o.width * c.wide, z: z + c.at('foot_L')[2] + 0.06 * L, up, pitch, toe: 5 });
  }
}
/** cabeça olhando para a frente, qualquer que seja o giro do tronco */
export const look = (p: Posing, x = 0, y = 0, z = 0) => {
  const f = eulerY(p.world('chest'));
  return p.turn('neck', [x * 0.4, (y - f) * 0.45, z * 0.5]).face('head', [x, y, z]);
};
const eulerY = (m: M4) => Math.atan2(m[8], m[10]) / M.DEG;

/** leva a mão da pose em que está (peso 0) até o alvo (peso 1), com um arco opcional no caminho */
export function toGoal(p: Posing, _c: Build, s: Side, w: number, G: HandGoal, arc: V3 = [0, 0, 0]) {
  if (w > 0) p.arm(s, G, { w, arc });
}
/** a mão no caminho de um alvo (u = 0) para outro (u = 1): cada junta vai de um ângulo humano ao outro, sem virar a mão do avesso */
export function between(p: Posing, s: Side, A: HandGoal, B: HandGoal, u: number, arc: V3 = [0, 0, 0]) {
  if (u <= 0) p.arm(s, A);
  else p.arm(s, B, { w: u, from: A, arc });
}

/** arma nas mãos: centro da empunhadura e eixos do mundo (x = cano, y = para cima, z = lado direito), como nos modelos de arma */
export interface GunFrame {
  at: V3;
  R: M4;
}
export const gunFrame = (at: V3, forward: V3, roll = 0): GunFrame => {
  const x = M.norm(forward),
    z = M.norm(M.cross(x, [0, 1, 0])),
    y = M.cross(z, x);
  return { at, R: M.mmul(M.fromFrame(x, y, z, [0, 0, 0]), M.rotationAxis([1, 0, 0], roll * M.DEG)) };
};
export const onGun = (G: GunFrame, v: V3): V3 => M.add(G.at, M.xf(G.R, v)),
  dirGun = (G: GunFrame, v: V3): V3 => M.xf(G.R, v),
  matGun = (G: GunFrame): M4 => [...G.R.slice(0, 12), ...G.at, 1] as M4;
/** a caminho de um lugar para outro, com um arco opcional */
export const mixGun = (A: GunFrame, B: GunFrame, w: number, arc: V3 = [0, 0, 0]): GunFrame =>
  w <= 0
    ? A
    : w >= 1
      ? B
      : {
          at: M.add(M.mix(A.at, B.at, w), M.mul(arc, Math.sin(Math.PI * w))),
          R: M.mmul(A.R, part(M.mmul(M.invert(A.R), B.R), w)),
        };
/** uma pegada calculada, levada para onde a arma está */
export const gripGoal = (G: GunFrame, g: Pick<Grip, 'at' | 'fingers' | 'palm'>, pole: V3): HandGoal => ({
  at: onGun(G, g.at),
  fingers: dirGun(G, g.fingers),
  palm: dirGun(G, g.palm),
  pole,
});

/** as medidas dadas, com as de uma arma comum no que faltar */
export const fullHold = (o: GunHold): Required<GunHold> => ({
  ...HOLD,
  ...Object.fromEntries(Object.entries(o).filter(([k, v]) => k in HOLD && v !== undefined)),
});

/** lugar do encaixe da arma no repouso, para que nas mãos ela fique onde os movimentos a seguram */
export function socketFrame(c: Build, p: Posing, o: GunHold = {}): M4 {
  const G = gunFrame([0, 0, 0], [0, 0, 1]),
    g = gripGoal(G, c.grips(fullHold(o)).right(), [0, -1, 0]),
    // a mão gira no pulso: turn leva o repouso para a pose; desfaz isso na arma
    turn = p.handTurn('R', g.fingers, g.palm);
  return M.mmul(M.translation(c.at('hand_R')), M.mmul(M.invert(turn), M.mmul(M.translation(M.neg(g.at)), G.R)));
}

/** peças da arma que se mexem com as mãos do personagem, pelo nome na cena; ficam presas no encaixe da arma */
export interface GunParts {
  /** carregador que está na arma */ mag?: string;
  /** o carregador novo, igual a ele e escondido no repouso: aparece na mão que o tira do bolso. Sem ele, o mesmo vai e volta */ spare?: string;
  /** ferrolho: [peça, metros que recua] */ bolt?: [string, number];
  /** alavanca de armar: [peça, metros que recua] */ handle?: [string, number];
  /** gatilho: [peça, graus quando apertado] */ trigger?: [string, number];
  /** retém do carregador: [peça, metros que afunda para o lado esquerdo] */ release?: [string, number];
  /** retém do ferrolho: [peça, graus com o ferrolho preso atrás] */ catch?: [string, number];
  /** cápsula vazia, escondida no repouso */ shell?: string;
}
/** bolso de carregadores no peito: de onde a mão esquerda tira o novo, no repouso do corpo */
export interface Pouch {
  /** meio da base do carregador, que fica para cima no bolso */ at: V3;
  /** para onde ele é puxado */ up: V3;
  /** para onde a frente do bolso olha */ front: V3;
  /** a peça que está no bolso: some quando a mão a leva */ piece?: string;
}
/** pistola que o personagem leva */
export interface Sidearm {
  /** a peça, presa ao osso do coldre: vai para a mão quando ela a pega */ piece?: string;
  /** medidas dela (veja measurePistol) */ hold?: GunHold;
  /** onde o cabo está no repouso: centro, para onde o cano aponta e o lado de cima */ holster?: { at: V3; barrel: V3; up: V3 };
  /** peças que se mexem */ parts?: GunParts;
}
export interface MoveOpts extends GunHold {
  /** nome do clipe; sem isso, o do movimento */ name?: string;
  /** duração em segundos, para acelerar ou desacelerar */ seconds?: number;
  fps?: number;
  /** trilhas de outras peças, como em anim() */ extra?: Record<string, any[]>;
  /** peças da arma que acompanham os movimentos */ parts?: GunParts;
  /** de onde sai o carregador novo; sem isso, do lado esquerdo do peito */ pouch?: Partial<Pouch>;
  /** a pistola do personagem, que sai do coldre nos movimentos de pistola */ sidearm?: Sidearm;
}
/** tudo o que um movimento precisa saber do personagem e do que ele leva */
export type Ctx = {
  c: Build;
  r: Rig;
  hold: Required<GunHold>;
  grips: Grips;
  parts: GunParts;
  pouch: Pouch;
  /** o mesmo com a pistola no lugar da arma longa, e o lugar dela no coldre */ pistol: {
    piece?: string;
    rest: M4;
    frame: M4;
    hold: Required<GunHold>;
    grips: Grips;
    parts: GunParts;
  };
  /** contas que valem para todos os quadros do clipe */ memo: Map<string, unknown>;
};
/** faz a conta na primeira vez e guarda no clipe */
export function once<T>(x: Ctx, k: string, f: () => T): T {
  if (!x.memo.has(k)) x.memo.set(k, f());
  return x.memo.get(k) as T;
}
export const context = (r: Rig, o: MoveOpts): Ctx => {
  const c = r.build,
    hold = fullHold(o),
    arm = o.sidearm ?? {},
    side = fullHold({ ...HANDGUN, ...arm.hold }),
    h = arm.holster ?? { at: M.add(c.at('thigh_R'), [-0.11, 0.02, 0.01]), barrel: [0, -1, 0.05], up: [0, 0.05, 1] },
    X = M.norm(h.barrel),
    Y = M.norm(M.sub(h.up, M.mul(X, M.dot(h.up, X)))),
    q = arm.piece ? r.run.get(arm.piece) : null;
  return {
    c,
    r,
    hold,
    grips: c.grips(hold),
    parts: o.parts ?? {},
    pouch: { at: [0.08 * c.arm, c.at('chest')[1] + 0.17 * c.arm, r.bulk.front - 0.03], up: [0, 1, 0], front: [0, 0, 1], ...o.pouch },
    pistol: {
      piece: arm.piece,
      rest: q ? q.matrix() : M.ident(),
      frame: M.fromFrame(X, Y, M.cross(X, Y), h.at),
      hold: side,
      grips: c.grips(side),
      parts: arm.parts ?? {},
    },
    memo: new Map(),
  };
};

export interface Move {
  seconds: number;
  loop?: boolean;
  /** onde aparece na biblioteca */ group: 'Básico' | 'Arma longa' | 'Pistola' | 'Sinais' | 'Combate' | 'Criatura';
  about: string;
  /** velocidade do personagem no jogo enquanto o ciclo toca, em metros por segundo, para um corpo de 1,80 m: [para a frente, para a esquerda] */
  speed?: [number, number];
  cues?: [number, string][];
  f: (p: Posing, t: number, k: number, x: Ctx) => void;
  /** a mesma pose para quem compõe movimentos: p.play() */ pose: (p: Posing, t: number, r: Rig, o: MoveOpts) => void;
}
export type Library = Record<string, Omit<Move, 'pose'>>;
export const breathe = (k: number, n = 1) => Math.sin(TAU * k * n);
/** tempo de subida, permanência e descida: 0 → 1 → 0 */
export const hump = (t: number, a: number, b: number, c: number, d: number) => S(a, b, t) * (1 - S(c, d, t));

/** mistura de duas mãos, dedo por dedo */
export const mixCurls = (a: Curls, b: Curls, k: number): Curls =>
  k <= 0 ? a : k >= 1 ? b : (Object.fromEntries(DIGITS.map((d) => [d, mixBend(a[d], b[d], k)])) as Curls);
/** mão no repouso, e mão que abre antes de pegar */
export const LOOSE = Object.fromEntries(DIGITS.map((d) => [d, [0, 0, 0, 0]])) as Curls;
/** uma parada no caminho de uma mão */
export interface Stop {
  t: number;
  /** a que ela está presa: entre duas paradas com o mesmo nome a mão segue o alvo, que pode andar com o tempo */ on: string;
  goal: HandGoal;
  /** arco do caminho até aqui */ arc?: V3;
}
/** a mão por uma lista de paradas, em ordem de tempo */
export function route(p: Posing, s: Side, K: Stop[], t: number) {
  let i = 0;
  while (i < K.length - 2 && t > K[i + 1].t) i++;
  const [a, b] = [K[i], K[Math.min(i + 1, K.length - 1)]],
    u = S(a.t, b.t, t);
  if (a.on === b.on || u >= 1) p.arm(s, b.goal);
  else between(p, s, a.goal, b.goal, u, b.arc);
}
/** dedos por uma lista de instantes */
export function fingersAt(p: Posing, s: Side, K: [number, Curls][], t: number) {
  let i = 0;
  while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const [a, b] = [K[i], K[Math.min(i + 1, K.length - 1)]];
  p.fingers(s, mixCurls(a[1], b[1], S(a[0], b[0], t)));
}

/**
 * Peça largada no ar: sai de W com a velocidade v e o giro spin (graus por segundo), cai, bate no chão e tomba de lado.
 * mid = meio dela e half = metade de cada lado, nos eixos da peça; o lado mais fino fica para cima. t = segundos desde que foi largada
 */
export function falling(W: M4, mid: V3, half: V3, v: V3, spin: V3, t: number): M4 {
  if (t <= 0) return W;
  const R0 = [...W.slice(0, 12), 0, 0, 0, 1] as M4,
    c0 = M.xf(W, mid),
    turned = (u: number) => M.mmul(M.rotationAxis(M.norm(spin), M.len(spin) * u * M.DEG), R0),
    tall = (R: M4) => Math.abs(R[1]) * half[0] + Math.abs(R[5]) * half[1] + Math.abs(R[9]) * half[2],
    drop = (u: number) => c0[1] + v[1] * u - 4.905 * u * u;
  // quando encosta no chão
  let hit = 0;
  while (hit < 2 && drop(hit) > tall(turned(hit))) hit += 1 / 240;
  const Rh = turned(hit),
    thin = half.indexOf(Math.min(...half)),
    n: V3 = [Rh[4 * thin], Rh[4 * thin + 1], Rh[4 * thin + 2]],
    up: V3 = [0, n[1] < 0 ? -1 : 1, 0],
    ax = M.cross(n, up),
    l = M.len(ax),
    flat = l < 1e-6 ? Rh : M.mmul(M.rotationAxis(M.mul(ax, 1 / l), Math.asin(M.clamp(l))), Rh),
    u = Math.max(0, t - hit),
    q = S(0, 0.13, u),
    R = u > 0 ? M.mmul(Rh, part(M.mmul(M.invert(Rh), flat), q * q)) : turned(t),
    // escorrega um pouco antes de parar
    run = Math.min(t, hit) + 0.05 * (1 - Math.exp(-u / 0.05)),
    c: V3 = [c0[0] + v[0] * run, Math.max(u > 0 ? 0 : drop(t), tall(R)), c0[2] + v[2] * run],
    o = M.sub(c, M.xf(R, mid));
  return [...R.slice(0, 12), ...o, 1] as M4;
}
