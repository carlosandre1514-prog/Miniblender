/* Operador de operações especiais: corpo, farda, colete, capacete e equipamento. Metros, frente em +Z, esquerda dele em +X. */
const { add: va, sub: vs, mul: vm, norm: vn, cross: vx, dot: vd, mix: vmx, dist: vdist } = V;
// tecidos sem o brilho azulado de fábrica
{ const m0 = mat; mat = (id, p) => { const m = m0(id, p); return ['fabric', 'knit', 'velvet', 'canvas'].includes(id) ? m.phys({ sheen: 0.13, sheenColor: '#7c7d82' }) : m; }; }
// junta os nomes do que cada função cria, para prender no osso certo
let COLETA = null; { const a0 = add; add = (...q) => { const p = a0(...q); COLETA?.push(q[0]); return p; }; }
const juntar = (f) => { const l = (COLETA = []); f(); COLETA = null; return l; };
const S01 = smoothstep, bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const ops = {
  gender: 'male', age: 33, height: 1.82, muscle: 0.88, weight: 0.56, proportions: 0.7, race: { caucasian: 0.55, african: 0.45 },
  // braços mais curtos e ombros caídos para trás, como na referência
  shape: { 'measure-lowerarm-length': -0.7, 'measure-upperarm-length': -0.3, 'hand-scale': -0.3 },
  pose: { dir: { upperarm_L: [0.3, -0.952, -0.06], forearm_L: [0.3, -0.94, 0.2], hand_L: [0.0, -0.985, 0.2], upperarm_R: [-0.3, -0.952, -0.06], forearm_R: [-0.3, -0.94, 0.2], hand_R: [0.0, -0.985, 0.2],
    thigh_L: [0.17, -0.985, 0.03], shin_L: [0.12, -0.99, -0.04], thigh_R: [-0.17, -0.985, 0.03], shin_R: [-0.12, -0.99, -0.04] }, rot: { clavicle_L: [0, 11, -7], clavicle_R: [0, -11, 7], foot_L: [0, 14, 0], foot_R: [0, -14, 0] }, curl: 0.32 },
};
const h = cache('operador-corpo', ops, () => human({ ...ops, suit: false, subdiv: 1 }));
const casca = cache('operador-casca', ops, () => human({ ...ops, suit: true, subdiv: 0 }).skin);
const R = h.rest, J = h.joints, F = h.frames;
const eixo = (P, a, b, c, t) => (t < 1 ? vmx(P[a], P[b], Math.max(0, t)) : vmx(P[b], P[c], Math.min(1.2, t - 1)));
// camada costurada por cima: contorno exato na curva (sem serrilha), degrau arredondado. dist(v) > 0 dentro
const relevo = (m, dist, alt, larg, nome) => { let r = m; for (const k of [0, 0.45, 1]) r = r.region((v) => dist(v) - larg * k, nome); return r.displace((v) => { const t = clamp(dist(v) / larg, 0, 1); return alt * Math.sin(t * PI / 2) ** 0.8; }); };
const poligono = (pts, k = 5) => (k ? shape(smooth2(pts, k, true)) : shape(pts));
