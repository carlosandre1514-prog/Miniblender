const R='/home/user/Miniblender/'; const { loadHuman } = await import(R+'tests/ajuda.ts'); loadHuman();
const { human } = await import(R+'src/kernel/human.ts'); const V = await import(R+'src/kernel/math.ts'); const { eulerOf } = await import(R+'src/runtime/rig.ts');
const lados = (o: any) => { const r: any = {}; for (const k in o) { r[k + '_L'] = o[k]; r[k + '_R'] = [-o[k][0], o[k][1], o[k][2]]; } return r; };
const D: any = JSON.parse(process.argv[2] ?? '{}'), X: any = JSON.parse(process.argv[3] ?? '{}');
const ops: any = { gender: 'male', age: 33, height: 1.82, muscle: 0.88, weight: 0.56, proportions: 0.7, race: { caucasian: 0.55, african: 0.45 },
  shape: { 'measure-lowerarm-length': -1.0, 'measure-upperarm-length': -0.55, 'hand-scale': -0.3, ...(X.shape ?? {}) },
  pose: { twist: X.twist ?? {}, dir: lados({ upperarm: [0.3, -0.952, -0.06], forearm: [0.31, -0.905, 0.29], hand: [0.27, -0.945, 0.17], thigh: [0.105, -0.99, 0.1], shin: [0.118, -0.979, -0.171],
    index: [-0.2, -0.97, 0.04], index2: [-0.67, -0.74, 0.02], index3: [-0.8, -0.6, 0.02], middle: [-0.24, -0.96, 0.02], middle2: [-0.7, -0.7, 0.0], middle3: [-0.88, -0.46, 0.0], ring: [-0.26, -0.95, -0.03], ring2: [-0.74, -0.66, -0.04], ring3: [-0.92, -0.38, -0.02], pinky: [-0.24, -0.95, -0.12], pinky2: [-0.68, -0.72, -0.11], pinky3: [-0.88, -0.46, -0.08],
    thumb: [-0.5, -0.8, 0.32], thumb2: [-0.24, -0.95, 0.18], thumb3: [-0.28, -0.95, 0.12], ...D }), rot: { clavicle_L: [0, 11, -7], clavicle_R: [0, -11, 7], ...(X.rot ?? {}) } } };
const h = human({ ...ops, suit: false, subdiv: 0 }), J = h.joints, f = (v: number[]) => v.map((x) => x.toFixed(3)).join(' ');
for (const n of ['forearm_L', 'hand_L', ...['thumb', 'index', 'middle', 'ring', 'pinky'].flatMap((d) => [d + '_L', d + '2_L', d + '3_L'])]) console.log(n.padEnd(12), f(J[n]));
const S = h.skin, P = S.P, arm = S.attrs.arm.data; // pontas: vértice mais distante da junta 3 de cada dedo, perto dela
for (const d of ['thumb', 'index', 'middle', 'ring', 'pinky']) { const a = J[d + '2_L'], b = J[d + '3_L'], u = V.norm(V.sub(b, a)); let m = -1, q: any = null; for (let i = 0; i < S.nV; i++) { const p = [P[3*i], P[3*i+1], P[3*i+2]], w = V.sub(p, b), t = V.dot(w, u), l = Math.hypot(...w); if (t > 0 && l < 0.04 && Math.hypot(...V.sub(w, V.mul(u, t))) < 0.013 && l > m) { m = l; q = p; } } console.log('ponta ' + d.padEnd(8), q ? f(q) : '-'); }
console.log('altura', S.bounds().size[1].toFixed(3), Object.keys(J).filter((k) => /thumb.*_L|hand.*_L/.test(k)).join(' '));
