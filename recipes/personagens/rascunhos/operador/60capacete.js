/* ---------- capacete balístico de corte alto, trilhos, suporte e visão noturna ---------- */
const C0 = [0, 1.735, 0.047], capA = 0.1085, capH = 0.1235, capF2 = 0.131, capB = 0.133, capP = 2.25;
// distância radial até a casca; a faixa do meio é 2 mm mais alta, como nos capacetes de verdade
const capD = (x, y, z) => { const dz = z - C0[2], dy = Math.max(0, y - C0[1]), c = dz > 0 ? capF2 : capB - 0.35 * Math.max(0, C0[1] - y) ** 1.0 * S01(0, 0.03, C0[1] - y) * 0.4, X = Math.abs(x) / capA, Y = dy / capH, Z = Math.abs(dz) / c, r = (X ** capP + Y ** capP + Z ** capP) ** (1 / capP) || 1e-6, q = Math.hypot(x, dy, dz);
  const w = 0.05 + 0.006 * S01(0, 0.12, dz), faixa = 0.0022 * S01(w + 0.0045, w - 0.0035, Math.abs(x)) * S01(0.0, 0.03, y - C0[1] + 0.02); return q * (1 - 1 / r) - faixa; };
const capS = sdf.fn(capD, [[-0.14, 1.68, -0.12], [0.14, 1.88, 0.21]]);
const ladoZY = (pts, w = 0.4, k = 4) => sdf.extrude(k ? shape(smooth2(pts, k, true)) : shape(pts), w, 0).rotate(0, -90, 0); // desenho [z, y] atravessando em x
const abaBaixo = [[0.24, 1.7425], [0.178, 1.7425], [0.13, 1.741], [0.0987, 1.7445], [0.078, 1.7525], [0.055, 1.757], [0.028, 1.7575], [0.004, 1.756], [-0.0125, 1.744], [-0.0245, 1.724], [-0.038, 1.7085], [-0.058, 1.7035], [-0.085, 1.7045], [-0.14, 1.706]];
const corteCap = ladoZY([...smooth2(abaBaixo, 6), [-0.14, 1.9], [0.24, 1.9]], 0.4, 0);
// gruda uma peça plana (x, y, espessura z) na casca, projetada na direção N
const colar = (f, O, N, U0) => { N = vn(N); const X = vn(vx(U0, N)), U = vx(N, X);
  const acha = (p, t0 = 0.09) => { let t = t0; for (let i = 0; i < 40; i++) { const q = va(p, vm(N, t)), d = f(q[0], q[1], q[2]); t -= d * 0.92; if (Math.abs(d) < 1e-6) break; } return va(p, vm(N, t)); };
  const nor = (q) => { const e = 0.0015; return vn([f(q[0] + e, q[1], q[2]) - f(q[0] - e, q[1], q[2]), f(q[0], q[1] + e, q[2]) - f(q[0], q[1] - e, q[2]), f(q[0], q[1], q[2] + e) - f(q[0], q[1], q[2] - e)]); };
  const p = (x, y, off = 0) => { const q = acha(va(O, va(vm(X, x), vm(U, y)))); return va(q, vm(nor(q), off)); };
  return { p, plano: (P) => [vd(vs(P, O), X), vd(vs(P, O), U)], veste: (m, off = 0) => m.warp((v) => p(v.x, v.y, v.z + off)), base: (x, y, off = 0, giro = 0) => { const q = acha(va(O, va(vm(X, x), vm(U, y)))), n = nor(q), up = vn(vs(U, vm(n, vd(U, n)))), l = vx(up, n), P = va(q, vm(n, off)); return deslocado([...l, 0, ...up, 0, ...n, 0, ...P, 1], 0, 0, 0, giro); } }; };
const capFrente = colar(capD, [0, 1.79, 0.12], [0, 0.62, 0.8], [0, 1, 0]), capLado = colar(capD, [0, 0, 0], [1, 0, 0], [0, 1, 0]), capTras = colar(capD, [0, 1.78, -0.03], [0, 0.42, -1], [0, 1, 0]), capTopo = colar(capD, [0, 1.8, 0.047], [0, 1, 0], [0, 0, 1]);
const parafuso = (r = 0.0042, a = 0.0016, tipo = 0) => { let m = lathe([[0, a], [r * 0.8, a], [r, a * 0.55], [r, 0], [0, 0]], { segments: 30 }); m = tipo ? m.subtract(box(r * 1.5, a, r * 0.24).move(0, a, 0)) : m.subtract(cylinder(r * 0.42, a * 1.4, { segments: 6 }).move(0, a, 0)); return m.rotate(90, 0, 0); };
const capaceteV = cache('op-capacete', 7, () => {
  const casco = capS.and(corteCap, { round: 0.002 }).sub(capS.offset(-0.0085), 0.001).mesh({ res: 0.0026 }).shade(50);
  const borda = capS.offset(0.0019).sub(capS.offset(-0.0104)).and(corteCap.offset(0.0012)).sub(corteCap.offset(-0.0052)).round(0.0004).mesh({ res: 0.0014 }).shade(60);
  const forro = capS.offset(-0.009).sub(capS.offset(-0.021)).and(corteCap.offset(0.003), 0.006).sub(corteCap.offset(-0.034), 0.006).sub(sdf.fn((x, y, z) => { const a = Math.atan2(x, z - C0[2]) / TAU * 12, d = Math.abs(((a % 1) + 1) % 1 - 0.5); return (0.045 - d) * 0.055; }, [[-0.14, 1.6, -0.12], [0.14, 1.9, 0.21]]), 0.004).mesh({ res: 0.003 });
  return { casco, borda, forro }; });
const pxz = (px, py) => [0.047 + (570 - px) * 0.000345, 1.705 + (540 - py) * 0.00032]; // ponto da referência (vista de lado) → [z, y]
// visão noturna: eixo da sapata, eixo da ponte e giro de cada um quando desce na frente dos olhos
const NV = { A: [0, 1.7715, 0.1915], B: [0, 1.8575, 0.157], zE: 0.2045, giroA: 125, giroB: -30 };
const NVP = { sapata: ['Placa do suporte de visão noturna', 'Sapata da visão noturna'], braco: ['Braço da visão noturna'], ponte: ['Ponte da visão noturna', 'Tubo de visão noturna esquerdo', 'Tubo de visão noturna direito'] };
function capacete() {
  const M = matsBolso(), mCap = mat({ color: '#25262a', rough: 0.43 }).glsl('float a = fbm(P * 420.0), b = fbm(P * 24.0); s.height += 0.00005 * a; s.rough += 0.07 * b + 0.05 * a; s.color *= 0.94 + 0.12 * b;').layer('edgewear', { amount: 0.2, color: '#77797e', metal: 0, rough: 0.5 }).layer('scratch', { amount: 0.35, scale: 2.4 }).layer('smudge', { amount: 0.3 }).phys({ clearcoat: 0.25, clearcoatRoughness: 0.4 });
  const borr = mat('rubber', { color: '#161618' }), pl = plastico({ rough: 0.5, color: '#1f2023' }), vel = velcro('#232428'), met = metalEsc();
  add('Capacete', capaceteV.casco, mCap); add('Borracha da borda', capaceteV.borda, borr); add('Forro do capacete', capaceteV.forro, mat('fabric', { color: '#1a1a1d', color2: '#1a1a1d', size: 0.0016 }));
  // velcro da frente e de cima
  const F1 = capFrente, naBorda = (x) => F1.plano([x, 1.7512, C0[2] + capF2 * (1 - (Math.abs(x) / capA) ** capP) ** (1 / capP)])[1], xs = [-0.0565, -0.042, -0.028, -0.014, 0, 0.014, 0.028, 0.042, 0.0565], fr = shape([...xs.map((x) => [x, naBorda(x)]), [0.0555, 0.034], [0.0475, 0.0535], [-0.0475, 0.0535], [-0.0555, 0.034]]).round(0.0035);
  add('Velcro da frente', F1.veste(extrudeShape(fr, 0.0014, { bevel: 0.0005 }).refine({ edge: 0.0075 }), 0.0012), vel); add('Costura do velcro da frente', F1.veste(vivo(fr.offset(-0.0022), 0.0021, 0.00055), 0.0002), M.vivo);
  // suporte da visão noturna: placa vazada, trava e parafusos
  const sup = []; const y0 = F1.plano([0, 1.7685, 0.175])[1], pl1 = shape([[-0.0165, -0.0075], [0.0165, -0.0075], [0.021, 0], [0.0395, 0.022], [0.0405, 0.031], [0.034, 0.0355], [-0.034, 0.0355], [-0.0405, 0.031], [-0.0395, 0.022], [-0.021, 0]]).round(0.0025).subtract(shape([[0.0125, 0.004], [0.0185, 0.004], [0.031, 0.0215], [0.0125, 0.0215]]).round(0.0018), shape([[-0.0125, 0.004], [-0.0185, 0.004], [-0.031, 0.0215], [-0.0125, 0.0215]]).round(0.0018));
  sup.push(F1.veste(extrudeShape(pl1, 0.0052, { bevel: 0.0011, bevelSegments: 2 }).refine({ edge: 0.0055 }).move(0, y0 + 0.004, 0.0026), 0.0022).group('*'));
  for (const [x, y] of [[-0.0325, 0.0285], [0.0325, 0.0285], [0, -0.0025]]) sup.push(parafuso(0.0034, 0.0014).transform(F1.base(x, y0 + 0.004 + y, 0.0073)).group('metal'));
  add('Placa do suporte de visão noturna', join(sup), { '*': pl, metal: met });
  // visão noturna em três partes: sapata fixa na placa, braço que gira no eixo A e ponte com os tubos que gira no eixo B
  const M3 = { '*': pl, metal: met }, arm = (pts, w, b = 0.0012) => extrudeShape(shape(pts), w, { bevel: b, bevelSegments: 2 }).rotate(0, -90, 0), [, yA, zA] = NV.A, [, yB, zB] = NV.B, zE = NV.zE;
  const fx = []; fx.push(box(0.037, 0.0165, 0.0085, { round: 0.0022, roundSeg: 4 }).move(0, yA - 0.002, 0.1838).group('*'));
  for (const s of [1, -1]) fx.push(arm(smooth2([[0.183, yA + 0.0062], [zA + 0.002, yA + 0.0068], [zA + 0.0066, yA + 0.0022], [zA + 0.0062, yA - 0.0042], [zA + 0.001, yA - 0.0088], [0.183, yA - 0.0092]], 4, true), 0.0068, 0.0011).move(s * 0.0152, 0, 0).group('*'), parafuso(0.0036, 0.0013).rotate(0, s * 90, 0).move(s * 0.0186, yA, zA).group('metal'), box(0.0048, 0.0065, 0.0042, { round: 0.0011 }).move(s * 0.0205, yA - 0.0055, 0.1845).group('*'));
  add('Sapata da visão noturna', join(fx), M3);
  // braço: cubo e botão canelado embaixo, barra com frisos, olhal no alto
  const br = [cylinder(0.0074, 0.0226, { segments: 40, bevel: 0.0008 }).rotate(0, 0, 90).move(0, yA, zA).group('*'), box(0.0224, 0.0098, 0.0082, { round: 0.0019, roundSeg: 3 }).move(0, yA - 0.0004, zA + 0.0066).group('*')];
  for (let k = 0; k < 4; k++) br.push(box(0.0186, 0.0011, 0.0016, { round: 0.0005 }).move(0, yA - 0.0036 + k * 0.0021, zA + 0.0108).group('*'));
  br.push(arm(smooth2([[zA - 0.0068, yA + 0.001], [zA + 0.0068, yA + 0.003], [zA + 0.0004, yA + 0.0325], [zA - 0.0098, yA + 0.0665], [zB + 0.0062, yB + 0.0052], [zB - 0.0055, yB - 0.0052], [zA - 0.0262, yA + 0.0595], [zA - 0.0156, yA + 0.031]], 4, true), 0.0195, 0.0016).group('*'));
  for (let k = 0; k < 9; k++) { const t = k / 8, z = lerp(zA + 0.0048, zA - 0.0044, t), y = lerp(yA + 0.0115, yA + 0.0465, t); br.push(box(0.0135, 0.0019, 0.0022, { round: 0.0006 }).rotate(16, 0, 0).move(0, y, z).group('*')); }
  br.push(cylinder(0.0098, 0.0195, { segments: 44, bevel: 0.0009 }).rotate(0, 0, 90).move(0, yB, zB).group('*')); add('Braço da visão noturna', join(br), M3);
  // ponte: manípulos nas duas pontas do eixo, barra e corpo entre os tubos
  const po = []; for (const s of [1, -1]) { po.push(cylinder(0.0128, 0.0095, { segments: 48, bevel: 0.0014 }).rotate(0, 0, 90).move(s * 0.0215, yB, zB).group('*'), cylinder(0.0085, 0.0102, { segments: 40, bevel: 0.0006 }).rotate(0, 0, 90).move(s * 0.0217, yB, zB).group('metal'), arm(smooth2([[zB - 0.0072, yB + 0.0012], [zB, yB + 0.0084], [0.1745, 1.8705], [0.193, 1.866], [0.2085, 1.8615], [0.2085, 1.845], [0.194, 1.848], [0.1765, 1.852], [zB, yB - 0.0082]], 4, true), 0.0052, 0.0011).move(s * 0.0137, 0, 0).group('*'));
    for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; po.push(cylinder(0.0011, 0.0082, { segments: 8 }).rotate(0, 0, 90).move(s * 0.0215, yB + 0.0126 * Math.sin(a), zB + 0.0126 * Math.cos(a)).group('*')); } }
  po.push(box(0.0465, 0.0145, 0.0165, { round: 0.003, roundSeg: 4 }).move(0, 1.8535, zE - 0.001).group('*'), box(0.019, 0.024, 0.014, { round: 0.003, roundSeg: 4 }).move(0, 1.8555, zE + 0.0075).group('*'), cylinder(0.0058, 0.0065, { segments: 36, bevel: 0.0008 }).rotate(90, 0, 0).move(0, 1.8565, zE + 0.0165).group('metal'), cylinder(0.0032, 0.0014, { segments: 24 }).rotate(90, 0, 0).move(0, 1.8565, zE + 0.0202).group('*'));
  add('Ponte da visão noturna', join(po), M3);
  const tubo = cache('op-tubo', 5, () => { const T = [], L = (p, o = {}) => lathe(p, { segments: 64, smooth: 32, ...o });
    T.push(L([[0.0085, -0.0495], [0.0142, -0.0498], [0.0149, -0.049], [0.0152, -0.038], [0.0146, -0.0335], [0.0135, -0.0325], [0.0112, -0.0325], [0.0105, -0.036], [0.0092, -0.047], [0.0085, -0.0495]]).group('borr'));
    T.push(L([[0, -0.0355], [0.0112, -0.0355], [0.0135, -0.0325], [0.0158, -0.0322], [0.0172, -0.031], [0.0175, -0.0295], [0.0175, -0.0145], [0.0168, -0.0132], [0.0148, -0.0128], [0.0146, -0.0085], [0.0162, -0.0078], [0.017, -0.0062], [0.017, 0.0155], [0.0163, 0.0168], [0.0151, 0.0172], [0.0149, 0.0205], [0.0158, 0.0212], [0.0158, 0.0305], [0.0149, 0.0318], [0.0132, 0.0322], [0.0128, 0.043], [0.0118, 0.0442], [0.0103, 0.0442], [0.01, 0.0405], [0, 0.0405]]).group('*'));
    for (let k = 0; k < 30; k++) T.push(box(0.0016, 0.0118, 0.0012, { round: 0.0005 }).move(0, -0.022, 0.0177).rotate(0, k * 12, 0).group('*')); for (let k = 0; k < 24; k++) T.push(box(0.0017, 0.0068, 0.001, { round: 0.0004 }).move(0, 0.0258, 0.016).rotate(0, k * 15, 0).group('*'));
    T.push(L([[0, 0.0412], [0.004, 0.0417], [0.0075, 0.0411], [0.0101, 0.0405]]).group('lente'), L([[0, -0.0395], [0.0045, -0.0402], [0.0098, -0.0385], [0.0104, -0.036]]).flip().group('lente'));
    T.push(box(0.0105, 0.013, 0.006, { round: 0.0018, roundSeg: 3 }).move(0, 0.0048, 0.0182).group('*'), parafuso(0.0024, 0.001).move(0, 0.0048, 0.0211).group('metal'), cylinder(0.0045, 0.0052, { segments: 32, bevel: 0.0008 }).rotate(0, 0, 90).move(0.0188, 0.004, 0.0).group('*')); return join(T); });
  const mTubo = { '*': plastico({ rough: 0.42, color: '#1c1d20' }), borr, lente: mat({ color: '#0a1310', rough: 0.06 }).phys({ clearcoat: 1, clearcoatRoughness: 0.04 }), metal: met };
  for (const s of [1, -1]) add('Tubo de visão noturna ' + (s > 0 ? 'esquerdo' : 'direito'), tubo, mTubo, { at: [s * 0.0315, 1.8195, zE + 0.0015], rotate: [-5, 0, 0], scale: [s, 1, 1] });
  // trilhos laterais
  const Z = (a) => a.map(([x, y]) => { const q = pxz(x, y); return [-q[0], q[1]]; });
  const rail = cache('op-trilho', 6, () => { const T = [], casca = shape(smooth2(Z([[311, 372], [312, 330], [330, 298], [372, 284], [500, 264], [700, 260], [742, 270], [806, 318], [856, 344], [892, 412], [888, 500], [864, 540], [832, 552], [800, 528], [764, 474], [736, 430], [700, 400], [600, 384], [480, 384], [420, 398], [345, 402], [322, 392]]), 3, true));
    const rebaixo = shape(smooth2(Z([[398, 372], [404, 312], [505, 288], [694, 284], [728, 294], [786, 336], [742, 380], [702, 376], [600, 362], [470, 364]]), 2, true)).round(0.0012), oval = shape(smooth2(Z([[770, 398], [812, 380], [856, 420], [858, 494], [838, 520], [812, 500], [784, 452]]), 3, true));
    let c = extrudeShape(casca.subtract(rebaixo, oval), 0.0115, { bevel: 0.0019, bevelSegments: 3 }).refine({ edge: 0.0062 }).group('*'); T.push(c, extrudeShape(rebaixo.offset(0.001), 0.006, { bevel: 0.0004 }).refine({ edge: 0.0065 }).move(0, 0, -0.0022).group('*'), extrudeShape(oval.offset(0.001).subtract(...[[806, 424], [820, 452], [832, 480]].map(([x, y]) => { const q = pxz(x, y); return rect(0.0105, 0.0032, 0.0015).rotate(24).move(-q[0], q[1]); })), 0.0055, { bevel: 0.0005 }).refine({ edge: 0.0045 }).move(0, 0, -0.0021).group('*'), extrudeShape(oval, 0.003, { bevel: 0 }).refine({ edge: 0.0065 }).move(0, 0, -0.0046).group('esc'));
    const dash = (px, py, a, w = 0.0078, hh = 0.0034, z = 0.0009) => { const q = pxz(px, py); return extrudeShape(rect(w, hh, 0.0014), 0.0024, { bevel: 0.0005 }).rotate(0, 0, a).move(-q[0], q[1], z).group('esc'); };
    for (const [x, y, a] of [[430, 334, 8], [470, 326, 8], [640, 312, 0], [690, 314, -4], [735, 328, -34]]) T.push(dash(x, y, a));
    // dentes do trilho na borda de cima
    for (let k = 0; k < 9; k++) { const q = pxz(530 + k * 18, 273); T.push(box(0.0028, 0.0042, 0.0034, { round: 0.0006 }).move(-q[0], q[1], 0.0062).group('*')); }
    return join(T).move(0, 0, 0.0055); });
  const mr = { '*': pl, esc: mat({ color: '#0c0c0d', rough: 0.8 }), metal: met, fita: fita() };
  const trilhoM = capLado.veste(rail, 0.0012), peg = [];
  for (const [x, y, r] of [[348, 344, 0.0072], [762, 352, 0.0036], [872, 380, 0.0036], [846, 532, 0.0034]]) { const q = pxz(x, y), B = capLado.base(-q[0], q[1], 0.0125); peg.push(parafuso(r, 0.0021, r > 0.005 ? 0 : 1).transform(B).group('metal')); if (r > 0.005) peg.push(torus(r * 1.35, 0.0011, { segments: 40, sides: 10 }).rotate(90, 0, 0).transform(capLado.base(-q[0], q[1], 0.0126)).group('*')); }
  for (const s of [1, -1]) add('Trilho lateral do capacete ' + (s > 0 ? 'esquerdo' : 'direito'), join([trilhoM, ...peg]), mr, { scale: [s, 1, 1] });
  // caixa e velcro em cima do trilho
  const cx = cache('op-caixacap', 5, () => { const T = [], q1 = pxz(535, 180), q2 = pxz(640, 178), B = capLado.base(-q1[0], q1[1], 0.0014), v = shape([[-0.0235, -0.0125], [0.0225, -0.0125], [0.0225, 0.0135], [-0.0135, 0.0135], [-0.0235, -0.002]]).round(0.002);
    T.push(capLado.veste(extrudeShape(v, 0.0026, { bevel: 0.0006 }).refine({ edge: 0.006 }).move(-q2[0], q2[1], 0), 0.0024).group('vel'));
    T.push(join([box(0.0405, 0.0265, 0.013, { round: 0.0028, roundSeg: 4 }).move(0, 0, 0.0075), box(0.029, 0.0165, 0.0028, { round: 0.0013 }).move(-0.0015, 0.0008, 0.0143), box(0.0435, 0.0052, 0.0095, { round: 0.0016 }).move(0, -0.0125, 0.0055)]).transform(B).group('*'));
    for (const [x, y] of [[-0.0165, 0.0095], [0.0165, 0.0095], [-0.0165, -0.007], [0.0165, -0.007]]) T.push(parafuso(0.0016, 0.0008).move(x, y, 0.0139).transform(B).group('metal')); T.push(box(0.006, 0.0035, 0.002, { round: 0.0008 }).move(0.0095, 0.0008, 0.0162).transform(B).group('metal'));
    return join(T); });
  for (const s of [1, -1]) add('Caixa do capacete ' + (s > 0 ? 'esquerda' : 'direita'), cx, { '*': pl, vel, metal: met }, { scale: [s, 1, 1] });
  // atrás: velcros, caixas com trava e tiras
  const T1 = capTras, tr = [], p1 = shape([[-0.0385, 0.007], [0.0385, 0.007], [0.0395, 0.045], [0.034, 0.0555], [-0.034, 0.0555], [-0.0395, 0.045]]).round(0.0045), yb = T1.plano([0, 1.7435, -0.086])[1];
  add('Velcro de trás', join([T1.veste(extrudeShape(p1, 0.0016, { bevel: 0.0005 }).refine({ edge: 0.0065 }), 0.0012), T1.veste(extrudeShape(rect(0.064, 0.0455, 0.003), 0.0024, { bevel: 0.0006 }).refine({ edge: 0.0065 }).move(0, yb, 0), 0.0016)]), mat('velvet', { color: '#25262a' }).glsl('float a = P.x * 420.0, b = P.y * 420.0, z = abs(fract(a * 0.5 + abs(fract(b * 0.35) - 0.5)) - 0.5); s.height += 0.00045 * z + 0.0002 * noise(P * 1400.0); s.color *= 0.78 + 0.55 * z; s.rough = 0.95;'));
  add('Costura do velcro de trás', join([T1.veste(vivo(p1.offset(-0.002), 0.0022, 0.0005), 0.0002), T1.veste(vivo(rect(0.0605, 0.042, 0.002), 0.0028, 0.0005).move(0, yb, 0), 0.0002)]), M.vivo);
  for (const s of [1, -1]) { const x = s * 0.0445, B = T1.base(x, yb + 0.0015, 0.0012);
    tr.push(join([box(0.0225, 0.043, 0.0135, { round: 0.0028, roundSeg: 4 }).move(0, 0, 0.007), box(0.0165, 0.0225, 0.0028, { round: 0.0012 }).move(0, 0.0035, 0.0144), box(0.0245, 0.0065, 0.0155, { round: 0.0018 }).move(0, -0.0185, 0.0078)]).transform(B).group('*'), join([parafuso(0.0036, 0.0018), torus(0.0044, 0.0007, { segments: 30, sides: 8 }).rotate(90, 0, 0)]).move(0.002, -0.0095, 0.0144).transform(B).group('metal'));
    tr.push(T1.veste(plana(rect(0.0165, 0.052, 0.001).move(x, yb + 0.042), 0.002, { vert: true, edge: 0.006 }), 0.003).group('fita'), join([extrudeShape(rect(0.0215, 0.0105, 0.0015).subtract(rect(0.0165, 0.0042, 0.0006)), 0.0032, { bevel: 0.0008 })]).move(0, 0.0265, 0.0042).transform(B).group('metal')); }
  add('Caixas de trás do capacete', join(tr), { '*': pl, metal: met, fita: fita({ passo: 0.03 }) });
  // tira que vai do trilho até a caixa de trás
  const pt = []; for (let i = 0; i <= 26; i++) { const a = lerp(83, 157, i / 26) * DEG, y = lerp(1.7645, 1.7455, (i / 26) ** 0.9), d = [Math.sin(a), 0, Math.cos(a)]; let t = 0.2; const b0 = [C0[0], y, C0[2]]; for (let k = 0; k < 40; k++) { const q = va(b0, vm(d, t)); t -= capD(q[0], q[1], q[2]) * 0.92; } pt.push([va(b0, vm(d, t + 0.0035 + 0.0122 * S01(0.66, 0.42, i / 26))), d]); }
  const TT = trilho(pt.map((q) => q[0]), pt.map((q) => q[1]), { alisa: 6 });
  for (const s of [1, -1]) add('Tira traseira do capacete ' + (s > 0 ? 'esquerda' : 'direita'), join([TT.veste(tira(0, TT.L, 0, 0.0205, 0.0022, { edge: 0.006 })).group('fita'), extrudeShape(rect(0.0095, 0.027, 0.0018).subtract(rect(0.004, 0.0215, 0.0008)), 0.0042, { bevel: 0.001 }).transform(TT.base(TT.L * 0.62, 0, 0.0028)).group('*')]), { '*': pl, fita: fita({ passo: 0.03 }) }, { scale: [s, 1, 1] });
  // elástico com alça no alto e fitas ao longo da coroa
  const co = [], noTopo = (z, x = 0) => capTopo.p(x, z - 0.047, 0);
  for (const s of [1, -1]) co.push(capTopo.veste(plana(rect(0.0052, 0.168, 0.001).move(s * 0.0555, -0.006), 0.0024, { vert: true, edge: 0.006 }), 0.002).group('fita'));
  const al = [[0.026, 0.058], [0.021, 0.0605], [0.0, 0.0615], [-0.021, 0.0605], [-0.026, 0.058]].map(([x], i) => { const q = noTopo(0.034, x); return [q[0], q[1] + [0.001, 0.0085, 0.0098, 0.0085, 0.001][i], q[2]]; });
  co.push(tube(smooth2(al.map((q) => [q[0], q[1]]), 6).map(([x, y]) => [x, y, al[0][2]]), { radius: 0.0021, segments: 14, caps: 'round' }).group('*')); for (const s of [1, -1]) co.push(box(0.011, 0.0042, 0.011, { round: 0.0014 }).move(s * 0.0275, al[0][1] - 0.0005, al[0][2]).group('*'));
  add('Alça e fitas do alto do capacete', join(co), { '*': pl, fita: fita({ passo: 0.03 }) });
  // cabo que sai da caixa esquerda, sobe e prende atrás
  const cb = [pxz(520, 128), pxz(497, 98), pxz(505, 68), pxz(548, 58), pxz(600, 78), pxz(655, 122), pxz(700, 170)].map(([z, y], i) => { const a = [0.0835, 0.077, 0.0615, 0.0575, 0.0635, 0.074, 0.0855][i]; const q = capLado.p(-z, Math.min(y, 1.838), 0.0)[0]; return [Math.max(a, 0.02), y, z]; });
  add('Fita do cabo', trilho(curvaN(cb), entre([[0.5, 0.9, 0.3], [0.62, 0.9, 0], [0.62, 0.9, -0.2]]), { alisa: 6 }).veste(tira(0, 0.093, 0, 0.0085, 0.0018, { edge: 0.005 })), fita({ passo: 0.03 }));
}
