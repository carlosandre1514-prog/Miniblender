/* Rei dos mares: coroa e armadura de ouro, barba branca, capa de água. Metros, frente em +Z, lado esquerdo dele em +X. O chão é y = 0 e a sandália tem SOLA de altura. */
const { add: va, sub: vs, mul: vm, norm: vn, cross: vx, dot: vd, mix: vmx, dist: vdist, len: vl } = V;
const S01 = smoothstep, sino = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), SOLA = 0.03;
const bola = (r, seg = 4) => sphere(r, { seg });
const espelha = (m) => m.mirror('x', { keep: false });
const lados = (o) => Object.fromEntries(Object.entries(o).flatMap(([k, d]) => [[k + '_L', d], [k + '_R', [-d[0], d[1], d[2]]]]));
/* ---------- corpo na pose da referência ---------- */
const CORPO = {
  gender: 'male', age: 42, height: 2.025, muscle: 1, weight: 0.52, proportions: 0.9, race: { caucasian: 1 },
  shape: { 'head-scale-vert': -0.3, 'head-scale-horiz': 0, 'head-scale-depth': -0.3, 'hand-scale': 0.4, 'foot-scale': 0.6, 'measure-lowerarm-length': -0.55, 'measure-upperarm-circ': 1, 'measure-neck-circ': 0.8, 'measure-neck-height': 0.35, 'measure-waist-circ': -0.35, 'measure-wrist-circ': 0.6,
    'torso-muscle-dorsi': 1, 'torso-muscle-pectoral': 1, 'torso-vshape': 0.35, 'stomach-tone': 1, 'measure-calf-circ': 0.5, 'measure-thigh-circ': 0.4,
    'chin-width': 0.6, 'chin-height': 0.3, 'chin-prominent': 0.3, 'cheek-bones': 0.8, 'eyebrows-trans': -0.5, 'eyebrows-angle': 0.5, 'nose-point': -0.2, 'forehead-temple': 0.2, 'eye-scale': 0.25, 'eye-height2': 0.6, 'nose-scale-horiz': 0.1 },
  expression: { angry: 0.9 },
  pose: {
    dir: lados({ thigh: [0.2, -0.97, 0.06], shin: [0.085, -0.99, -0.12], upperarm: [0.325, -0.945, -0.07], forearm: [0.33, -0.87, 0.33], hand: [0.05, -0.98, 0.2] }),
    rot: { spine: [0, 0, 0], chest: [-3, 0, 0], neck: [6, 0, 0], head: [2, 0, 0], foot_L: [0, 28, 0], foot_R: [0, -28, 0] },
    curl: 0.62,
  },
};
const h = cache('rei-corpo', CORPO, () => human({ ...CORPO, suit: false, subdiv: 1 }));
const PELE = cache('rei-pele', CORPO, () => h.skin.move(0, SOLA, 0));
const J = Object.fromEntries(Object.entries(h.joints).map(([k, p]) => [k, [p[0], p[1] + SOLA, p[2]]]));
/* a vista de frente da folha tem 255,6 px por metro, eixo em x = 162 e chão em y = 546: FX e FY levam da folha para metros */
const PXM = 255.6, FX = (x) => (x - 162) / PXM, FY = (y) => (546 - y) / PXM;
