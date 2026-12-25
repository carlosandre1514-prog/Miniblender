/* ---------- colete ---------- */
const tronco = cache('operador-tronco', [ops, 6, VB], () => enrolar(blusaV, (i) => blusaV.attrs.arm.data[i] < 0.02 && blusaV.P[3 * i + 1] < 1.5, 0.99, 1.47, { cz: 0.02, ym: 1.25, off: 0.03, alisa: 8 }));
const VT = tronco.volta, E0 = 0.022; // face de fora do colete
const ombroTrilho = (x0, x1, yF, yT2, folga) => { // curva por cima do ombro, da frente para as costas
  const b = bvhOf(blusaV), P = [], N = [], n = 40; for (let i = 0; i <= n; i++) { const a = lerp(-8, 188, i / n) * DEG, x = lerp(x0, x1, Math.sin(clamp(a, 0, PI)) ** 1.5), c = [x, 1.4, 0.005], d = vn([0, Math.sin(a), Math.cos(a)]); const q = b.raycast(va(c, vm(d, 0.4)), vm(d, -1)); P.push(q ? va(q.p, vm(d, folga)) : va(c, vm(d, 0.12))); N.push(d); }
  return trilho(P, N, { alisa: 14 }); };
function colete() {
  const frenteF = poligono([[-0.182, 1.128], [0.182, 1.128], [0.184, 1.30], [0.17, 1.352], [0.142, 1.41], [0.134, 1.47], [0.132, 1.502], [0.072, 1.502], [0.062, 1.482], [-0.062, 1.482], [-0.072, 1.502], [-0.132, 1.502], [-0.134, 1.47], [-0.142, 1.41], [-0.17, 1.352], [-0.184, 1.30]], 2);
  const cord = cordura(), M = matsBolso();
  const painel = (f, u0, nome) => { const m = extrudeShape(f, 0.018, { bevel: 0.005, bevelSegments: 3 }).refine({ edge: 0.011 }).displace((v) => 0.0016 * noise(v.x * 30, v.y * 24, v.z * 9 + u0)); add(nome, tronco.veste(m.move(u0, 0, 0.0125)), cord); add('Vivo ' + nome.toLowerCase(), tronco.veste(vivo(f, 0.0125, 0.0068).move(u0, 0, 0)), mat('fabric', { color: '#2a2b2f', color2: '#2a2b2f', size: 0.0011 })); };
  painel(frenteF, 0, 'Colete frente'); painel(frenteF, VT / 2, 'Colete costas');
  // cinta lateral com passadores
  const lat = []; for (const s of [1, -1]) { lat.push(tronco.veste(plana(rect(0.27, 0.142, 0.004).move(s * VT / 4, 1.214), 0.0075, { edge: 0.011, b: 0.002 }), 0.008).group('*')); for (let k = 0; k < 4; k++) lat.push(tronco.veste(estufa(tira(s * VT / 4 - 0.135, s * VT / 4 + 0.135, 1.162 + k * 0.0365, 0.025)), 0.0158).group('fita')); }
  add('Cinta lateral do colete', join(lat), M);
  // passadores da frente
  const f = []; for (let k = 0; k < 5; k++) f.push(tronco.veste(estufa(tira(-0.152, 0.152, 1.152 + k * 0.0372, 0.025)), E0).group('fita'));
  f.push(tronco.veste(plana(rect(0.236, 0.098, 0.004).move(0, 1.43), 0.0035, { edge: 0.01 }), E0).group('velcro'));
  for (const s of [1, -1]) f.push(tronco.veste(plana(rect(0.1, 0.046, 0.003).move(s * 0.0515, 1.353), 0.004, { edge: 0.009 }), E0).group('*'));
  f.push(tronco.veste(tira(-0.106, 0.106, 1.3785, 0.02), E0 + 0.0035).group('fita'));
  f.push(tronco.veste(vivo(rect(0.236, 0.098, 0.004).move(0, 1.43), 0.0035, 0.0013), E0).group('vivo'));
  add('Frente do colete', join(f), { ...M, velcro: mat('velvet', { color: '#1c1d20' }) });
  // emblema do peito
  const e = emblema(0.152, 0.062), pe2 = (m) => tronco.veste(m.scale(1.21, 1.04, 1).move(0, 1.4335, 0), E0 + 0.0036);
  add('Emblema S.W.A.T', pe2(e.fundo.refine({ edge: 0.01 })), mat('fabric', { color: '#101012', color2: '#101012', size: 0.0009 }).decal({ text: 'S.W.A.T', font: 'sans', at: tronco.p(0, 1.4335, E0 + 0.0058), normal: [0, 0.1, 1], size: 0.13, color: '#e9e9e6', rough: 0.75, height: 0.0005 }).res(2));
  add('Borda do emblema', pe2(e.borda.refine({ edge: 0.008 })), mat('fabric', { color: '#26272a', color2: '#3a3b40', size: 0.0012 }));
  // ombreiras
  for (const s of [1, -1]) { const n = s > 0 ? ' esquerda' : ' direita', T = ombroTrilho(s * 0.1, s * 0.122, 0, 0, 0.0115), L = T.L, P = [];
    P.push(T.veste(extrudeShape(rect(L * 0.98, 0.062, 0.006).move(L / 2, 0), 0.016, { bevel: 0.005, bevelSegments: 3 }).refine({ edge: 0.011 })).group('*'));
    P.push(T.veste(plana(rect(L * 0.3, 0.07, 0.006).move(L * 0.5, 0), 0.006, { edge: 0.011, b: 0.002 }), 0.008).group('*'));
    for (const k of [0.4, 0.5, 0.6]) P.push(T.veste(plana(rect(0.024, 0.07, 0.001).move(L * k, 0), 0.0018, { edge: 0.008, vert: true, b: 0.0006, bs: 1 }), 0.0143).group('fita'));
    P.push(T.veste(tira(0.012, L * 0.36, 0, 0.038), 0.0082).group('fita'), T.veste(tira(L * 0.64, L - 0.012, 0, 0.038), 0.0082).group('fita'));
    add('Ombreira' + n, join(P), M); add('Fivela da ombreira' + n, fivela(0.038, { L: 0.05 }), plastico(), pousa(T.base(L * 0.27, 0, 0.0105))); }
}
