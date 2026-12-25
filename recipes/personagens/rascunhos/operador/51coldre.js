/* ---------- perna direita: pistola, coldre de polímero, porta-carregadores e bolso de trás ---------- */
const pistola = cache('operador-pistola', 3, () => {
  const mm = (pts, w, r, q = 1.2) => sdf.extrude(shape(pts).round(q), w, r);
  let A = mm([[-4.4, -12.2], [-4.4, -22], [-6.8, -25.8], [-52, -27.6], [-60, -31.6], [-70, -34.4], [-126, -34.4], [-150, -32], [-186.6, -20], [-187.4, -12.2]], 28.4, 3.2);
  const costas = smooth2([[-184, -25], [-178, -34], [-176.4, -44], [-178.8, -54], [-184, -66], [-190, -79], [-195.6, -92], [-199.6, -105], [-201, -115.4]], 6), frente = smooth2([[-147.2, -117.2], [-145.6, -108], [-142.4, -98], [-138.2, -90.4], [-133.6, -86.4], [-134.6, -78], [-132, -69], [-127, -64.6], [-126.8, -57], [-123.6, -46], [-119.6, -36], [-118, -29]], 6);
  A = A.add(mm([...costas, ...frente], 30, 8.4, 0.8), 3.4).add(mm([[-150, -9], [-186, -9], [-191.6, -13.4], [-193.4, -17.4], [-191.4, -21.4], [-183, -27.4], [-176, -36], [-150, -40]], 23, 4.6, 4.5), 3).add(mm([[-55, -26], [-58.4, -34], [-60.8, -46], [-61.6, -57], [-64.6, -61.2], [-72, -62.4], [-100, -61], [-113, -58.4], [-126, -58], [-126, -30]], 16.6, 3.4, 6), 2.6).sub(sdf.extrude(shape([[-65.4, -34.6], [-67.6, -46], [-69, -54], [-73.4, -57], [-98, -55.6], [-109, -52.4], [-115.6, -45.6], [-117, -34.6]]).round(4.4), 60, 0), 1.4);
  let sl = extrudeShape(shape([[-12.4, 12.75], [-12.4, -12.75], [5.6, -12.75], [10.3, -9.9], [10.3, 9.9], [5.6, 12.75]].map(([y, z]) => [z, y])).round(0.7), 186, { bevel: 0.6 }).rotate(0, 90, 0).move(-93, 0, 0);
  sl = sl.subtract(...[1, -1].flatMap((s) => Array.from({ length: 11 }, (_, k) => box(1.35, 15, 1.6).move(-178 + k * 2.8, -2.2, s * 12.9))), box(35, 22, 16, { round: 1 }).move(-81.7, 8, 8));
  const miras = join([box(12, 4.6, 20, { round: 0.6 }).move(-178, 12.6, 0).subtract(box(20, 4, 3.8).move(-178, 14, 0)), box(6, 5, 4, { round: 0.6 }).move(-17, 12.4, 0)]);
  const carr = join([box(56, 7, 25, { round: 2.4 }).rotate(0, 0, 8).move(-174, -119, 0)]);
  const bot = join([cylinder(3.4, 31, { segments: 24, bevel: 0.6 }).rotate(90, 0, 0).move(-133, -43, 0), box(22, 3, 30, { round: 1 }).move(-128, -20.5, 0)]);
  const g = (m) => m.scale(0.001).rotate(0, 0, -90); // cano para baixo, topo do ferrolho para a frente
  return { arm: g(join([A.mesh({ res: 1.15 }), carr])), sl: g(join([sl.bevel ? sl : sl, miras])), bot: g(bot) }; });

// referencial de mundo: P = origem, n = para fora, up = para cima (é corrigido para ficar perpendicular)
const quadro = (P, n0, up0) => { const n = vn(n0), up = vn(vs(up0, vm(n, vd(up0, n)))), x = vx(up, n); return [...x, 0, ...up, 0, ...n, 0, ...P, 1]; };
/* coldre em mm: X para a frente (alto do ferrolho), Y para cima (boca do cano em 0, traseira do ferrolho em 186), Z para fora; ZG = plano do meio da arma */
const ZG = 28;
const coldreV = cache('operador-coldre', 15, () => { const mm = (pts, w, r, z, q = 2) => sdf.extrude(shape(pts).round(q), w, r).at(0, 0, z), cx = (x0, x1, y0, y1, z0, z1, r = 1) => sdf.box(x1 - x0, y1 - y0, z1 - z0, r).at((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  // casca principal, painel saltado do guarda-mato e canal do ferrolho
  let c = mm([[20, -29], [20, 137], [13, 143], [-4, 145], [-24, 141], [-40, 127], [-53, 106], [-71, 99], [-71, 52], [-60, 41], [-50, 24], [-50, -29]], 34, 5, ZG, 5);
  c = c.add(mm([[-50, -28], [-50, 97], [-45, 117], [-34, 130], [-18, 137], [-7.5, 137], [-8, 72], [-12, 61], [-17, 54], [-15, 30], [-13, -28]], 22, 4.2, ZG + 23, 6), 3);
  c = c.add(mm([[-13, -28], [-13, 50], [-6, 66], [-5, 120], [17, 120], [17, -28]], 4, 1.6, ZG + 17.6, 3), 1.2).sub(cx(-11.4, -9.8, -30, 52, ZG + 17.4, ZG + 40, 0.3), 0.8);
  // rasgo da trava, rebaixo da plaqueta de baixo, corte de alívio na lateral
  c = c.sub(mm([[-47, 83.5], [-32, 83.5], [-23.5, 75], [-23, 36], [-28, 27], [-44, 25], [-44, 35], [-34.5, 37], [-34.5, 66], [-39, 69], [-47, 68]], 2.2, 0.3, ZG + 34.3, 1.4), 0.5).sub(cx(-45, -24, -18.5, -5, ZG + 33.1, ZG + 48, 0.8), 0.6);
  // interior: canal do ferrolho, armação e guarda-mato
  c = c.sub(cx(-14.2, 13.4, -20, 210, ZG - 13.9, ZG + 13.9, 1.2), 0.8).sub(cx(-6, 17, 8, 210, ZG - 3.2, ZG + 3.2, 0.8), 0.6).sub(mm([[-10, 210], [-64, 210], [-67, 122], [-67, 58], [-60, 51], [-10, 49]], 21, 2, ZG, 3), 1);
  const casca = c.mesh({ res: 1.15 });
  // base que fecha embaixo, separada por um friso
  const pe = mm([[-53, -48], [23, -48], [24, -45], [23.5, -31], [-53.5, -31], [-54, -45]], 43, 3, ZG + 2.6, 2.4).sub(cx(-40, 10, -60, -44, ZG - 8, ZG + 12, 3), 1.2).mesh({ res: 1.25 });
  // capa giratória que cobre a traseira do ferrolho
  let k = mm([[-10, 126], [-7, 116], [2, 109.5], [13, 110.5], [21, 119], [25, 130], [25, 194], [20, 200], [-6, 200], [-10, 194]], 39, 4.4, ZG + 1, 3.5).sub(mm([[-30, 90], [17, 90], [17, 190], [-30, 190]], 28.6, 2, ZG, 1.5), 1).sub(mm([[-4.5, 133], [20, 131], [20.5, 191], [-3.5, 193]], 2.4, 0.3, ZG + 20.8, 2.4), 0.5);
  k = k.add(mm([[-1.5, 137], [17, 135.5], [17.4, 163], [12, 167], [-1, 167.5]], 2.2, 0.8, ZG + 19.6, 2), 0.5).sub(cx(-12, -6.8, 141, 163, ZG + 14, ZG + 40, 0.8), 0.5);
  const capa = k.mesh({ res: 1.15 });
  const paf = (x, y, z, r = 4) => join([lathe([[0, 2.1], [r * 0.62, 2.1], [r * 0.9, 1.2], [r, 0], [0, 0]], { segments: 28 }).rotate(90, 0, 0), box(r * 1.15, 0.9, 0.7).move(0, 0, 2.1)]).rotate(0, 0, x * 7 + y * 3).move(x, y, z);
  const P = [casca.group('*'), pe.group('*'), capa.group('capa')];
  // trava de polegar em J, plaqueta com etiqueta, encosto na perna
  P.push(extrudeShape(shape([[-44.5, 81], [-33, 81], [-26, 74], [-25.5, 37], [-29.5, 29.5], [-41.5, 27.5], [-41.5, 32], [-32, 34], [-30.2, 39], [-30.8, 69], [-36, 71.5], [-44.5, 70.5]]).round(1.5), 4.2, { bevel: 1.1, bevelSegments: 2 }).move(0, 0, ZG + 34.9).group('trava'), extrudeShape(shape([[-45, 80], [-34.5, 79.5], [-32.5, 74], [-37, 70.5], [-45, 71]]).round(1.8), 4, { bevel: 1.3, bevelSegments: 2 }).move(0, 0, ZG + 38.5).group('trava'));
  P.push(extrudeShape(shape([[-70, 95], [-52.5, 93], [-52.5, 57], [-68, 54.5]]).round(3.4), 6, { bevel: 1.6, bevelSegments: 2 }).move(0, 0, ZG + 19).group('capa'), extrudeShape(rect(9.6, 11.6, 1.4), 1.4, { bevel: 0.4 }).move(-61.4, 80, ZG + 22.4).group('metal'), extrudeShape(rect(6.6, 8.2, 0.8), 0.7, { bevel: 0.2 }).move(-61.4, 80, ZG + 23.3).group('brilho'), paf(-61, 63, ZG + 21.8, 3.2).group('metal'), extrudeShape(rect(17.6, 10.4, 1.2), 1.5, { bevel: 0.4 }).move(-34.5, -11.8, ZG + 33.2).group('cinza'));
  for (const [x, y] of [[6, 100], [6, 4], [-41, -21]]) P.push(paf(x, y, x < -20 ? ZG + 33.7 : ZG + 19.4, 3.6).group('metal'));
  P.push(paf(8, 119, ZG + 20.2, 5).group('metal'));
  // alavanca lateral da capa
  P.push(box(5, 25, 15, { round: 1.4 }).move(27, 171, ZG).group('capa'), cylinder(4.8, 9, { segments: 30, bevel: 0.9 }).rotate(0, 0, 90).move(33, 173, ZG + 1).group('metal'), extrudeShape(rect(4, 15, 1.4), 11, { bevel: 0.9 }).move(36, 169, ZG + 1).group('trava'));
  // placa encurvada da perna, com aba e viés claro do lado de trás, e o calço que afasta o coldre
  const aba = shape([[-44, 113], [-60, 110], [-65, 101], [-68, -1], [-60, -14], [-46, -24], [26, -24], [28, 113]]).round(5);
  P.push(extrudeShape(aba, 5.6, { bevel: 1.6, bevelSegments: 2 }).refine({ edge: 7 }).move(0, 0, 3).warp((v) => [v.x, v.y, v.z - 0.0016 * (v.x + 20) ** 2]).group('capa'), tube(pontilha(aba.offset(-1).outer, 5).map(([x, y]) => [x, y, 6.2 - 0.0016 * (x + 20) ** 2]), { radius: 1.35, segments: 8, closed: true }).group('cinza'), box(40, 88, 15, { round: 2 }).move(-14, 62, 12.5).group('capa'));
  return join(P).scale(0.001); });
// porta-carregador vertical: corpo em caixa, viés claro nas quinas, tampa, tira com fivela de metal e laços na lateral
const portaPente = (w, hh, d, o = {}) => { const T = [bolso(w, hh, d, { seed: o.seed ?? 3, r: 0.0042, bojo: 0.06, barriga: 0.02, amassa: 0.6 }).group('*')], c = o.cai ?? 0.038, zf = d * 1.05, a = w / 2 - 0.0013, b = hh / 2;
  T.push(tube(curvaN([[-a, b - c - 0.004, zf], [-a, 0, zf + 0.0004], [-a, -b + 0.011, zf], [-a + 0.004, -b + 0.0028, zf], [0, -b + 0.0016, zf + 0.0006], [a - 0.004, -b + 0.0028, zf], [a, -b + 0.011, zf], [a, 0, zf + 0.0004], [a, b - c - 0.004, zf]], 90), { radius: 0.0017, segments: 8 }).group('vivo'));
  T.push(tampa(w - 0.0008, hh, d, c, { r: 0.0085, abre: 0.0014 }).group('clara'), plana(rect(w + 0.0034, 0.0032, 0.0008).move(0, b - c + 0.0036), 0.0012).move(0, 0, d + 0.0056).group('vivo'));
  const zt = d * 1.06 + 0.0004, ft = (y0, y1, l, z, g) => plana(rect(l, y1 - y0, 0.0008).move(o.dx ?? 0, (y0 + y1) / 2), 0.002, { vert: true, edge: 0.012 }).move(0, 0, z).group(g);
  T.push(ft(-b + 0.004, b - c - 0.001, w * 0.5, zt, 'lisa'), ft(b - c - 0.004, b - 0.006, w * 0.5, d + 0.0058, 'lisa'));
  const moldura = (lx, ly) => extrudeShape(rect(lx, ly, 0.0026).subtract(rect(lx - 0.0075, ly - 0.0095, 0.0012)), 0.0026, { bevel: 0.0008, bevelSegments: 2 }).move(0, 0, 0.0013);
  if (o.fivela !== false) T.push(moldura(w * 0.5 + 0.0085, 0.0255).move(o.dx ?? 0, b - c - 0.0165, zt + 0.0016).group('brilho'), box(w * 0.5 + 0.003, 0.0032, 0.0026, { round: 0.0008 }).move(o.dx ?? 0, b - c - 0.0165, zt + 0.0032).group('metal'));
  T.push(extrudeShape(rect(w * 0.5 + 0.003, 0.0065, 0.001), 0.003, { bevel: 0.0008 }).move(o.dx ?? 0, -b + 0.0105, zt + 0.0012).group('brilho'));
  for (const s of o.lacos ?? []) { T.push(plana(rect(d * 0.52, hh * 0.86, 0.001), 0.0014, { vert: true }).rotate(0, s * 90, 0).move(s * (w / 2 + 0.0001), -0.003, d * 0.5).group('escura')); for (let k = 0; k < 6; k++) T.push(plana(rect(d * 0.72, 0.0085, 0.0008), 0.0022, { b: 0.0006 }).rotate(0, s * 90, 0).move(s * (w / 2 + 0.0012), hh * 0.36 - k * hh * 0.137, d * 0.5).group('fita')); }
  return join(T); };
// bolso vertical de tampa arredondada na parte de trás da coxa
const bolsoTras = cache('op-btras', 9, () => { const w = 0.085, hh = 0.15, d = 0.037, b = hh / 2, T = [bolso(w, hh, d, { seed: 41, r: 0.0085, bojo: 0.13, barriga: 0.03 }).group('*'), tampa(w, hh, d, 0.062, { r: 0.0165, abre: 0.0026 }).group('clara')], z = d + 0.0062;
  const arco = curvaN([[-0.0365, b - 0.058, z + 0.0004], [-0.0372, b - 0.03, z], [-0.036, b - 0.017, z - 0.0016]], 30); T.push(tube([[-0.0385, b - 0.0585, z + 0.0008], [0.0385, b - 0.0585, z + 0.0008]], { radius: 0.0015, segments: 8 }).group('vivo'), tube(arco, { radius: 0.0012, segments: 8 }).group('vivo'), tube(arco.map(([x, y, q]) => [-x, y, q]), { radius: 0.0012, segments: 8 }).group('vivo'));
  // tira da frente com viés dos dois lados, janela e bolsinho curvo
  T.push(plana(rect(0.021, 0.088, 0.001).move(-0.014, -b + 0.047), 0.0024, { vert: true, edge: 0.01 }).move(0, 0, d * 1.1).group('lisa'), ...[-0.0245, -0.0035].map((x) => tube([[x, -b + 0.004, d * 1.1 + 0.001], [x, -b + 0.091, d * 1.1 + 0.001]], { radius: 0.0011, segments: 8 }).group('vivo')), extrudeShape(shape([[0.0015, 0.004], [0.0335, 0.004], [0.0335, -0.022], [0.028, -0.036], [0.0165, -0.045], [0.0015, -0.048]]).round(0.003), 0.0036, { bevel: 0.0013 }).refine({ edge: 0.007 }).warp((v) => [v.x, v.y, v.z + d * (1 + 0.13 * (1 - (v.x / (w / 2)) ** 2) * (1 - (v.y / b) ** 4)) + 0.0008]).group('*'), tube(curvaN([[0.0325, 0.0035, d * 1.045 + 0.0026], [0.0325, -0.021, d * 1.05 + 0.0026], [0.0272, -0.0345, d * 1.07 + 0.0026], [0.0162, -0.0435, d * 1.1 + 0.0026], [0.0025, -0.0465, d * 1.12 + 0.0026]], 50), { radius: 0.0010, segments: 8 }).group('vivo'));
  T.push(fivela(0.017, { L: 0.027 }).rotate(0, 0, 90).scale(1, 1, 0.8).move(-0.014, -b + 0.062, d * 1.1 + 0.002).group('plast'), cinta(w, d, -b + 0.022, 0.02, { r: 0.0085 }).group('fita'));
  // laço no lado virado para o coldre
  T.push(extrudeShape(shape(smooth2([[0, 0.028], [0.011, 0.024], [0.0148, 0.008], [0.0148, -0.012], [0.011, -0.026], [0, -0.03]], 6, true)).subtract(shape(smooth2([[-0.002, 0.0235], [0.0085, 0.02], [0.0115, 0.0075], [0.0115, -0.0115], [0.0085, -0.0215], [-0.002, -0.0255]], 6, true))), 0.02, { bevel: 0.0012 }).move(w / 2 - 0.0005, b - 0.045, d * 0.5).group('clara'));
  return join(T); });
// onde, por fora da coxa, o pano tem este z (m) nesta altura
const uEmZ = (C, s, z, h2) => { let b = 0, bd = 9; for (let u = 0.02; u < C.volta * 0.46; u += 0.001) { let lo = 0.02, hi = 0.36; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (C.p(u * s, m, FP)[1] > h2) hi = m; else lo = m; } const p = C.p(u * s, lo, FP); if (Math.abs(p[2] - z) < bd) { bd = Math.abs(p[2] - z); b = u * s; } } return b; };
// onde, na frente da coxa, o pano tem este x (m) nesta altura
const uEmX = (C, x, h2) => { let b = 0, bd = 9; for (let u = -C.volta * 0.3; u < C.volta * 0.3; u += 0.001) { let lo = 0.02, hi = 0.36; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (C.p(u, m, FP)[1] > h2) hi = m; else lo = m; } const p = C.p(u, lo, FP); if (p[2] > 0 && Math.abs(p[0] - x) < bd) { bd = Math.abs(p[0] - x); b = u; } } return b; };
function pernaDireita(M) { const s = -1, C = coxa[s], V = C.volta;
  const MC = { '*': plastico({ rough: 0.55, color: '#38383d' }), capa: plastico({ rough: 0.52, color: '#46464b' }), trava: plastico({ rough: 0.45, color: '#5c5c60' }), cinza: clarinha({ color: '#77747a' }), metal: metalEsc(), brilho: metalClaro() };
  // painel de tecido na coxa
  const pf = poligono([[-0.245, 0.235], [-0.02, 0.222], [-0.012, 0.24], [-0.014, 0.352], [-0.03, 0.366], [-0.11, 0.374], [-0.14, 0.395], [-0.215, 0.395], [-0.25, 0.372]], 3);
  add('Placa do coldre', join([C.veste(extrudeShape(pf, 0.0055, { bevel: 0.002 }).refine({ edge: 0.011 }).move(0, 0, 0.00275), FP + 0.0014).group('base'), C.veste(vivo(pf, 0.0034, 0.0028), FP + 0.0014).group('escura')]), M);
  const B = quadro([-0.2145, 0.805, 0.014], [-1, 0, -0.03], [0.06, 1, 0.03]), po = pousa(B), pg = pousa(deslocado(B, 0, 0, ZG / 1000));
  add('Coldre', coldreV, MC, po);
  add('Pistola armação', pistola.arm, mat('plastic', { color: '#2c2c30', rough: 0.58, grain: 0.7 }).layer('edgewear', { amount: 0.15, color: '#5b5c60', metal: 0, rough: 0.5 }), pg); add('Pistola ferrolho', pistola.sl, mat({ color: '#45464a', rough: 0.42, metal: 0.65 }).layer('edgewear', { amount: 0.25, color: '#a9adb1', metal: 1, rough: 0.32 }).layer('scratch', { amount: 0.12 }), pg); add('Pistola comandos', pistola.bot, metalEsc(), pg);
  // suspensório largo até o cinto, com fivela de engate e regulador
  const t0 = va([B[12], B[13], B[14]], va(vm([B[0], B[1], B[2]], -0.047), va(vm([B[4], B[5], B[6]], 0.085), vm([B[8], B[9], B[10]], -0.003)))), t1 = cintoP(-VT * 0.25 - 0.052, -0.0195, 0.0072), nn = vn([-1, 0.12, -0.05]), T = trilho([t0, va(vmx(t0, t1, 0.5), [-0.002, 0, 0]), t1], [nn, nn, nn], { alisa: 2 });
  add('Tira do coldre ao cinto', join([T.veste(plana(rect(T.L + 0.004, 0.046, 0.001).move(T.L / 2, 0), 0.0032, { edge: 0.01 }), 0).group('fita'), T.veste(plana(rect(0.052, 0.047, 0.001).move(T.L - 0.075, 0), 0.0028, { edge: 0.01 }), 0.0032).group('clara')]), M);
  { const [f, m] = engate(0.039, { h: 0.047, L: 0.028, e: 0.0105 }), q = T.base(T.L * 0.66, 0, 0.0046); add('Fivela do coldre', join([f.group('plast'), m.group('plast')]), M, pousa(q)); add('Regulador do coldre', regula(0.0465, 0.024, 0.0052), M.metal, pousa(T.base(T.L * 0.33, 0, 0.0032))); }
  // dois porta-carregadores verticais na frente, um ao lado do outro
  const uP = uEmX(C, -0.1485, 0.86);
  add('Porta-carregador de perna de fora', cache('op-ppf', 10, () => portaPente(0.0415, 0.146, 0.021, { seed: 23, lacos: [1], fivela: false, cai: 0.036, dx: -0.004 })), M, pousa(deslocado(C.base(uP - 0.0385, 0.2975, FP + 0.0066), 0, 0, 0, -5)));
  add('Porta-carregador de perna de dentro', cache('op-ppd', 10, () => portaPente(0.0325, 0.147, 0.026, { seed: 27, lacos: [-1], cai: 0.038 })), M, pousa(deslocado(C.base(uP, 0.2965, FP + 0.0068), 0, 0, 0, -5)));
  add('Bolso de trás da coxa direita', bolsoTras, M, pousa(quadro([-0.1845, 0.876, -0.073], [-0.965, 0, -0.26], [0.175, 1, 0.05])));
  voltaCoxa(s, M);
}
