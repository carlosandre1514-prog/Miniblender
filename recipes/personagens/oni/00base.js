/* Samurai oni de máscara vermelha. Metros, frente em +Z, lado esquerdo dele em +X. O chão é y = 0 e a sandália tem SOLA de altura. */
const { add: va, sub: vs, mul: vm, norm: vn, cross: vx, dot: vd, mix: vmx, dist: vdist, len: vl } = V;
const S01 = smoothstep, sino = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), SOLA = 0.052;
const bola = (r, seg = 4) => sphere(r, { seg });
const espelha = (m) => m.mirror('x', { keep: false });
const lados = (o) => Object.fromEntries(Object.entries(o).flatMap(([k, d]) => [[k + '_L', d], [k + '_R', [-d[0], d[1], d[2]]]]));
/* ---------- corpo na pose da referência ---------- */
const CORPO = {
  gender: 'male', age: 34, height: 1.96, muscle: 0.92, weight: 0.5, proportions: 0.85, race: { asian: 1 },
  shape: { 'upperlegs-height': 0.95, 'lowerlegs-height': -0.5, 'measure-neck-height': -0.5, 'measure-lowerarm-length': -1, 'measure-upperarm-length': 0.05, 'measure-shoulder-dist': -1, 'torso-scale-horiz': -0.35, 'torso-scale-depth': -0.2, 'hand-scale': -0.3, 'foot-scale': 0.25, 'head-scale-vert': -1, 'head-scale-horiz': -1, 'head-scale-depth': -1 },
  pose: {
    dir: lados({ thigh: [0.148, -0.98, 0.113], shin: [0.134, -0.985, -0.086], upperarm: [0.4, -0.915, -0.03], forearm: [0.255, -0.945, 0.2], hand: [0.1, -0.98, 0.16] }),
    rot: { spine: [-4, 0, 0], chest: [5, 0, 0], neck: [17, 0, 0], head: [2, 0, 0], foot_L: [-4.5, 24, -6], foot_R: [-4.5, -24, 6] },
    curl: 0.3, spread: 0.3,
  },
};
const h = cache('oni-corpo', CORPO, () => human({ ...CORPO, suit: false, subdiv: 1 }));
const PELE = cache('oni-pele', CORPO, () => h.skin.move(0, SOLA, 0));
const J = Object.fromEntries(Object.entries(h.joints).map(([k, p]) => [k, [p[0], p[1] + SOLA, p[2]]]));
