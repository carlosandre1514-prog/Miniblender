/**
 * Movimentos prontos para qualquer humanoide: parado, andar, correr, mirar, recarregar… As medidas (perna, braço, ombro, pé)
 * saem do esqueleto que recebe o movimento, então o mesmo passo serve num boneco de 1,50 m e num de 2 m.
 * Eixos do personagem: x para a esquerda dele, y para cima, z para a frente. Graus nos ângulos.
 */
import * as M from '../kernel/math.ts';
import { part, type Posing, type Rig } from './rig.ts';

type V3 = M.V3;
type M4 = M.M4;
type Side = 'L' | 'R';
const TAU = Math.PI * 2,
  SIDES: Side[] = ['L', 'R'],
  E = (x: number, y: number, z: number): M4 => M.rotationEuler([x, y, z]),
  S = M.smoothstep,
  sgn = (s: Side) => (s === 'L' ? 1 : -1);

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
}
export const mixGoal = (a: HandGoal, b: HandGoal, w: number): HandGoal => ({
  at: M.mix(a.at, b.at, w),
  fingers: M.mix(a.fingers, b.fingers, w),
  palm: M.mix(a.palm, b.palm, w),
  pole: M.mix(a.pole, b.pole, w),
});

/** medidas do esqueleto em repouso, usadas por todos os movimentos */
export class Build {
  at: (b: string) => V3;
  /** perna e braço em relação ao corpo de 1,80 m para o qual os movimentos foram escritos */ leg: number;
  arm: number;
  /** quanto o pé já aponta para fora no repouso */ toe: number;
  constructor(r: Rig) {
    const { bones, at } = r.body;
    this.at = (b) => at[bones.indexOf(b)];
    this.leg = (this.at('thigh_L')[1] - this.at('foot_L')[1]) / 0.898;
    this.arm = (M.dist(this.at('upperarm_L'), this.at('forearm_L')) + M.dist(this.at('forearm_L'), this.at('hand_L'))) / 0.448;
    const d = M.sub(this.at('toes_L'), this.at('foot_L'));
    this.toe = Math.atan2(d[0], d[2]) / M.DEG;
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
    pitch = o.pitch ?? 0,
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
    foot(p, c, s, { x: o.width, z: z + c.at('foot_L')[2] + 0.06 * L, up, pitch, toe: 5 });
  }
}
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
/** cabeça olhando para a frente, qualquer que seja o giro do tronco */
const look = (p: Posing, x = 0, y = 0, z = 0) => {
  const f = eulerY(p.world('chest'));
  return p.turn('neck', [x * 0.4, (y - f) * 0.45, z * 0.5]).face('head', [x, y, z]);
};
const eulerY = (m: M4) => Math.atan2(m[8], m[10]) / M.DEG;

/** leva a mão da pose em que está (peso 0) até o alvo (peso 1), com um arco opcional no caminho */
export function toGoal(p: Posing, c: Build, s: Side, w: number, G: HandGoal, arc: V3 = [0, 0, 0]) {
  if (w <= 0) return;
  const at = (b: string) => p.point(b + '_' + s, c.at(b + '_' + s)),
    h = at('hand'),
    e = at('forearm'),
    a = at('upperarm'),
    l = M.norm(M.sub(h, a)),
    k = M.sub(e, a),
    pole0 = M.norm(M.sub(k, M.mul(l, M.dot(k, l)))),
    R0 = p.world('hand_' + s),
    g = Math.sin(Math.PI * M.clamp(w)),
    q = M.add(M.mix(h, G.at, w), M.mul(arc, g));
  p.reach('hand_' + s, q, { pole: M.norm(M.mix(pole0, M.norm(G.pole), w)) }).hand(s, G.fingers, G.palm);
  if (w < 1) {
    const flat = (m: M4): M4 => [...m.slice(0, 12), 0, 0, 0, 1] as M4,
      A = flat(R0),
      B = flat(p.world('hand_' + s));
    p.face('hand_' + s, M.mmul(M.mmul(B, M.invert(part(M.mmul(M.invert(A), B), 1 - w))), M.ident()));
  }
}

/** arma nas mãos: centro da empunhadura e eixos do mundo (x = cano, y = para cima, z = lado direito), como nos modelos de arma */
export interface GunFrame {
  at: V3;
  R: M4;
}
const gunFrame = (at: V3, forward: V3, roll = 0): GunFrame => {
  const x = M.norm(forward),
    z = M.norm(M.cross(x, [0, 1, 0])),
    y = M.cross(z, x);
  return { at, R: M.mmul(M.fromFrame(x, y, z, [0, 0, 0]), M.rotationAxis([1, 0, 0], roll * M.DEG)) };
};
const onGun = (G: GunFrame, v: V3): V3 => M.add(G.at, M.xf(G.R, v)),
  dirGun = (G: GunFrame, v: V3): V3 => M.xf(G.R, v);
/** medidas da arma, a partir do centro da empunhadura, em metros */
export interface GunHold {
  /** mão de apoio: quanto à frente e acima da empunhadura */ support?: [number, number];
  /** da empunhadura até a chapa da soleira */ stock?: number;
  /** altura do cano e da mira sobre a empunhadura */ bore?: number;
  sight?: number;
  /** boca do carregador em relação à empunhadura */ mag?: [number, number];
}
const HOLD: Required<GunHold> = { support: [0.2, 0.035], stock: 0.265, bore: 0.075, sight: 0.145, mag: [0.09, -0.02] };
/** mão direita na empunhadura: palma do lado direito, dedos para a frente */
const gripGoal = (G: GunFrame, k = 1): HandGoal => ({
  at: onGun(G, [-0.084 * k, 0.012 * k, 0.03 * k]),
  fingers: dirGun(G, [1, -0.1, -0.16]),
  palm: dirGun(G, [0.12, 0, -1]),
  pole: [-0.75, -1, -0.1],
});
/** mão esquerda por baixo do guarda-mão, polegar do lado esquerdo */
const supportGoal = (G: GunFrame, h: Required<GunHold>, k = 1): HandGoal => ({
  at: onGun(G, [h.support[0] - 0.052 * k, h.support[1] - 0.045 * k, -0.052 * k]),
  fingers: dirGun(G, [0.62, 0.06, 0.78]),
  palm: dirGun(G, [-0.12, 0.92, 0.38]),
  pole: [0.55, -1, 0.1],
});
const GRIP = { thumb: 0.55, index: 0.42, middle: 0.72, ring: 0.76, pinky: 0.8 },
  TRIGGER = { ...GRIP, index: 0.6 },
  WRAP = { thumb: 0.15, index: 0.42, middle: 0.46, ring: 0.5, pinky: 0.52 };

/** lugar do encaixe da arma no repouso, para que nas mãos ela fique onde os movimentos a seguram */
export function socketFrame(c: Build, p: Posing): M4 {
  const G = gunFrame([0, 0, 0], [0, 0, 1]),
    g = gripGoal(G, c.arm),
    H = p.hand('R', g.fingers, g.palm).world('hand_R'),
    // a mão gira no pulso: H leva o repouso para a pose; desfaz isso na arma
    turn = [...H.slice(0, 12), 0, 0, 0, 1] as M4;
  return M.mmul(M.translation(c.at('hand_R')), M.mmul(M.invert(turn), M.mmul(M.translation(M.neg(g.at)), G.R)));
}

export interface MoveOpts extends GunHold {
  /** nome do clipe; sem isso, o do movimento */ name?: string;
  /** duração em segundos, para acelerar ou desacelerar */ seconds?: number;
  fps?: number;
  /** trilhas de outras peças, como em anim() */ extra?: Record<string, any[]>;
  /** pistola do personagem: peça presa ao osso do coldre, que vai para a mão nos movimentos de pistola */ pistol?: string;
  /** onde a empunhadura dela está no repouso: centro, para onde o cano aponta e o lado de cima */ holster?: { at: V3; barrel: V3; up: V3 };
}
type Ctx = { c: Build; hold: Required<GunHold>; pistol?: { piece?: string; rest: M4; frame: M4 } };

/** tronco e cabeça de quem mira com arma longa; devolve a arma alinhada com o olho direito */
function aimBody(p: Posing, x: Ctx, o: { recoil?: number; breath?: number; legs?: boolean; lean?: number } = {}): GunFrame {
  const { c, hold } = x,
    k = c.arm,
    r = o.recoil ?? 0,
    b = o.breath ?? 0,
    lean = o.lean ?? 7;
  p.turn('spine', [lean - r * 0.8, -9, 0]).turn('chest', [lean * 0.7 + b * 0.5 - r * 1.2, -11, 0]);
  p.turn('clavicle_R', [0, 4 - r * 2, -9 - b * 0.4]).turn('clavicle_L', [0, -15, 5 + b * 0.4]);
  p.turn('neck', [10, 9, 7]).face('head', [7 - r, 2, 13]);
  const hd = c.at('head'),
    eye = p.point('head', M.add(hd, [-0.032 * k, 0.046 * k, 0.082 * k])),
    sh = p.point('upperarm_R', c.at('upperarm_R')),
    at: V3 = [
      eye[0] - 0.004,
      eye[1] - hold.sight * 1 + 0.0015 * b + r * 0.004,
      Math.max(sh[2] + 0.085 * k + hold.stock, eye[2] + 0.19) - r * 0.022,
    ];
  return gunFrame(at, [0, Math.sin(r * 1.9 * M.DEG), 1]);
}
/** as duas mãos na arma */
function holdGun(p: Posing, x: Ctx, G: GunFrame, left = 1, trigger = 0) {
  toGoal(p, x.c, 'R', 1, gripGoal(G, x.c.arm));
  p.curl('R', { ...GRIP, index: M.lerp(-0.12, TRIGGER.index, trigger) });
  if (left > 0) {
    toGoal(p, x.c, 'L', left, supportGoal(G, x.hold, x.c.arm));
    p.curl('L', Object.fromEntries(Object.entries(WRAP).map(([d, v]) => [d, v * left])));
  }
}
/** arma baixa, atravessada na frente do corpo e apontada para o chão à esquerda */
function lowGun(p: Posing, x: Ctx, o: { breath?: number; shake?: V3 } = {}): GunFrame {
  const { c } = x,
    k = c.arm,
    b = o.breath ?? 0,
    ch = p.point('chest', M.add(c.at('chest'), [-0.075 * k, 0.03, 0.27 * k])),
    q = o.shake ?? [0, 0, 0];
  p.turn('clavicle_R', [0, 5, -2]).turn('clavicle_L', [0, -12, 2]);
  return gunFrame(M.add(ch, [q[0], q[1] + 0.002 * b, q[2]]), M.add([0.62, -0.62, 0.72], M.mul(q, 2)), -18);
}
/** base de tiro: pé esquerdo à frente, joelhos soltos */
function stance(p: Posing, x: Ctx, drop = 0.045, sway = 0) {
  const { c } = x,
    L = c.leg,
    z0 = c.at('foot_L')[2];
  p.move('hips', [sway, -drop * L, 0.02 * L]).turn('hips', [4, -10, 0]);
  foot(p, c, 'L', { x: 0.15 * L, z: z0 + 0.2 * L, toe: 6 });
  foot(p, c, 'R', { x: 0.17 * L, z: z0 - 0.13 * L, toe: 32 });
}
/** agachado com o joelho direito perto do chão */
function crouch(p: Posing, x: Ctx, drop = 0.42, sway = 0) {
  const { c } = x,
    L = c.leg,
    z0 = c.at('foot_L')[2];
  p.move('hips', [sway, -drop * L, -0.02 * L]).turn('hips', [6, -8, 0]);
  foot(p, c, 'L', { x: 0.14 * L, z: z0 + 0.3 * L, toe: 8, knee: 14 });
  foot(p, c, 'R', { x: 0.15 * L, z: z0 - 0.2 * L, toe: 14, pitch: 48, knee: 20 });
}
const WALK: Gait = {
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

export interface Move {
  seconds: number;
  loop?: boolean;
  /** onde aparece na biblioteca */ group: 'Básico' | 'Arma longa' | 'Pistola' | 'Sinais';
  about: string;
  cues?: [number, string][];
  f: (p: Posing, t: number, k: number, x: Ctx) => void;
  /** a mesma pose para quem compõe movimentos: p.play() */ pose: (p: Posing, t: number, r: Rig, o: MoveOpts) => void;
}
const breathe = (k: number, n = 1) => Math.sin(TAU * k * n);
/** tempo de subida, permanência e descida: 0 → 1 → 0 */
const hump = (t: number, a: number, b: number, c: number, d: number) => S(a, b, t) * (1 - S(c, d, t));

const LIB: Record<string, Omit<Move, 'pose'>> = {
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
      toGoal(p, c, 'R', w, mixGoal(A, B, w > 0 ? out / (up + out) : 0), [-0.06, 0, 0.06]);
      p.curl('R', -0.18 * w);
    },
  },
  'Arma baixa': {
    seconds: 4,
    loop: true,
    group: 'Arma longa',
    about: 'Parado com a arma longa atravessada, cano para o chão',
    f: (p, _t, k, x) => {
      const b = breathe(k),
        w = breathe(k + 0.12);
      stance(p, x, 0.02, 0.005 * w);
      p.turn('spine', [2 + 0.5 * b, 4, 0])
        .turn('chest', [1 - 1.2 * b, 4, 0])
        .both('clavicle', [0, 0, 1 * b]);
      look(p, 1, 4 * Math.sin(TAU * k) + 1.5 * Math.sin(2 * TAU * k));
      holdGun(p, x, lowGun(p, x, { breath: b }));
    },
  },
  'Andar com arma': {
    seconds: 1.04,
    loop: true,
    group: 'Arma longa',
    about: 'Anda com a arma baixa, 1,2 m/s',
    cues: [
      [0, 'Pé esquerdo no chão'],
      [0.52, 'Pé direito no chão'],
    ],
    f: (p, _t, k, x) => {
      gait(p, x.c, k, { ...WALK, stride: 1.25, yaw: 4 });
      look(p, 2 + 0.8 * Math.cos(2 * TAU * k));
      holdGun(p, x, lowGun(p, x, { shake: [0.004 * Math.sin(TAU * k), 0.005 * Math.cos(2 * TAU * k - 0.9), 0] }));
    },
  },
  'Correr com arma': {
    seconds: 0.68,
    loop: true,
    group: 'Arma longa',
    about: 'Corre com a arma junto ao peito, 3,3 m/s',
    cues: [
      [0, 'Pé esquerdo no chão'],
      [0.34, 'Pé direito no chão'],
    ],
    f: (p, _t, k, x) => {
      gait(p, x.c, k, { ...RUN, stride: 2.25, yaw: 7, lean: 13 });
      look(p, 4 + 1.5 * Math.cos(2 * TAU * k));
      holdGun(
        p,
        x,
        lowGun(p, x, { shake: [0.012 * Math.sin(TAU * k), 0.014 * Math.cos(2 * TAU * k - 0.9), 0.006 * Math.sin(2 * TAU * k)] }),
      );
    },
  },
  Mirar: {
    seconds: 3,
    loop: true,
    group: 'Arma longa',
    about: 'Arma longa no ombro, olho na mira, respirando',
    f: (p, _t, k, x) => {
      const b = breathe(k);
      stance(p, x);
      holdGun(p, x, aimBody(p, x, { breath: b }));
    },
  },
  'Andar mirando': {
    seconds: 1.16,
    loop: true,
    group: 'Arma longa',
    about: 'Avança mirando, com passo curto e quadril baixo, 0,8 m/s',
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
      p.turn('hips', [0, 0, 0]);
      holdGun(p, x, aimBody(p, x, { breath: 0.7 * Math.cos(2 * TAU * k), lean: 5 }));
    },
  },
  'Agachado mirando': {
    seconds: 3,
    loop: true,
    group: 'Arma longa',
    about: 'Um joelho perto do chão, arma no ombro',
    f: (p, _t, k, x) => {
      const b = breathe(k);
      crouch(p, x);
      holdGun(p, x, aimBody(p, x, { breath: b, lean: 5 }));
    },
  },
  Atirar: {
    seconds: 0.36,
    group: 'Arma longa',
    about: 'Um tiro com coice, partindo e voltando da mira',
    cues: [[0.034, 'Tiro']],
    f: (p, t, _k, x) => {
      const r = t < 0.034 ? 0 : t < 0.07 ? S(0.034, 0.07, t) : Math.exp(-(t - 0.07) / 0.075) * (1 - S(0.28, 0.36, t));
      stance(p, x);
      holdGun(p, x, aimBody(p, x, { recoil: r }), 1, hump(t, 0, 0.034, 0.12, 0.24));
    },
  },
  Recarregar: {
    seconds: 2.7,
    group: 'Arma longa',
    about: 'Tira o carregador, pega outro no colete, encaixa e volta à mira',
    cues: [
      [0.42, 'Pega o carregador'],
      [0.56, 'Carregador sai'],
      [1.16, 'Carregador novo na mão'],
      [1.72, 'Carregador entra'],
      [2.06, 'Ferrolho'],
    ],
    f: (p, t, _k, x) => {
      const { c, hold } = x,
        k = c.arm,
        w = hump(t, 0, 0.34, 2.12, 2.62);
      stance(p, x);
      const G0 = aimBody(p, x, { lean: 7 - 2 * w });
      p.turn('neck', [5 * w, 0, -5 * w]).turn('head', [9 * w, 6 * w, -5 * w]);
      // a arma desce um pouco e tomba para a esquerda, mostrando o alojamento
      const hit = 0.012 * Math.exp(-(((t - 1.74) / 0.05) ** 2)) + 0.006 * Math.exp(-(((t - 2.08) / 0.05) ** 2)),
        G = gunFrame(M.add(G0.at, M.mul([0.015, -0.085, -0.03], w)), M.mix([0, 0, 1], [0.16, 0.3, 1], w), 24 * w);
      G.at[1] += hit;
      const well = (d: number): HandGoal => ({
          at: onGun(G, [hold.mag[0] - 0.045 * k, hold.mag[1] - 0.075 * k - d, -0.028 * k]),
          fingers: dirGun(G, [0.55, 0.3, 0.8]),
          palm: dirGun(G, [0.2, 0.75, 0.62]),
          pole: [0.6, -1, 0],
        }),
        pouch: HandGoal = {
          at: M.add(p.point('spine', c.at('spine')), [0.1 * k, 0.075 * k, 0.25 * k]),
          fingers: [-0.75, 0.1, -0.3],
          palm: [0, -0.35, -1],
          pole: [1, -0.7, 0.1],
        },
        bolt: HandGoal = {
          at: onGun(G, [hold.mag[0] - 0.05 * k, 0.045 * k, -0.085 * k]),
          fingers: dirGun(G, [0.75, 0.15, 0.45]),
          palm: dirGun(G, [0.1, 0.05, 1]),
          pole: [0.8, -1, 0],
        },
        K: [number, HandGoal, number][] = [
          [0, supportGoal(G, hold, k), 0.46],
          [0.1, supportGoal(G, hold, k), 0.2],
          [0.42, well(0.01), 0.55],
          [0.5, well(0.01), 0.72],
          [0.68, well(0.15), 0.72],
          [1.04, pouch, 0.3],
          [1.16, pouch, 0.72],
          [1.52, well(0.12), 0.72],
          [1.72, well(0.004), 0.72],
          [1.8, well(0.004), 0.4],
          [2.02, bolt, 0.05],
          [2.1, bolt, 0.05],
          [2.46, supportGoal(G, hold, k), 0.2],
          [2.7, supportGoal(G, hold, k), 0.46],
        ];
      let i = 0;
      while (i < K.length - 2 && t > K[i + 1][0]) i++;
      const u = S(K[i][0], K[i + 1][0], t);
      holdGun(p, x, G, 0);
      toGoal(p, c, 'L', 1, mixGoal(K[i][1], K[i + 1][1], u));
      const f = M.lerp(K[i][2], K[i + 1][2], u);
      p.curl('L', { thumb: f * 0.45, index: f, middle: f, ring: f, pinky: f });
    },
  },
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
const pistolHand = (p: Posing, w: number, r = 0) => {
  const q: Record<string, number> = { ...GRIP, index: M.lerp(-0.05, 0.6, Math.min(1, r * 1.5)) };
  for (const d in q) q[d] *= w;
  p.curl('R', q);
};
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
  toGoal(p, x.c, 'R', 1, gripGoal(G, x.c.arm));
  pistolHand(p, 1, r);
  pistolLeft(p, x, G, left);
  return G;
}
const matGun = (G: GunFrame): M4 => [...G.R.slice(0, 12), ...G.at, 1] as M4;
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
    g = gripGoal(G, k),
    reach = S(0, 0.32, t);
  toGoal(p, c, 'R', reach, { ...g, pole: M.mix([-0.5, 0.1, -1], g.pole, turn) }, [-0.05, 0.03, -0.02]);
  pistolHand(p, S(0.16, 0.36, t));
  pistolLeft(p, x, G, S(0.5, 0.98, t));
  if (t > 0.32) inHand(p, x, G);
}

const context = (r: Rig, o: MoveOpts): Ctx => {
  const c = r.build,
    hold = { ...HOLD, ...Object.fromEntries(Object.entries(o).filter(([k, v]) => k in HOLD && v !== undefined)) },
    h = o.holster ?? { at: M.add(c.at('thigh_R'), [-0.11, 0.02, 0.01]), barrel: [0, -1, 0.05], up: [0, 0.05, 1] },
    X = M.norm(h.barrel),
    Y = M.norm(M.sub(h.up, M.mul(X, M.dot(h.up, X)))),
    q = o.pistol ? r.run.get(o.pistol) : null;
  return { c, hold, pistol: { piece: o.pistol, rest: q ? q.matrix() : M.ident(), frame: M.fromFrame(X, Y, M.cross(X, Y), h.at) } };
};
/** a biblioteca, pelo nome que aparece na tela */
export const MOVES: Record<string, Move> = Object.fromEntries(
  Object.entries(LIB).map(([n, m]) => [n, { ...m, pose: (p, t, r, o) => m.f(p, t, t / m.seconds, context(r, o)) } as Move]),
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
