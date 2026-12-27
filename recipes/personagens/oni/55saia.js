/* ---------- saia de abas, placas do quadril, painel das costas, calça bufante e tiras rasgadas ---------- */
const F2 = (x, y) => [(10 + x / 4.2 - 165) / 334, (350 - y / 4.2) / 334], doF2 = (L) => L.map(([x, y, c]) => [...F2(x, y), ...(c ? [1] : [])]);
const L2c = (x, y) => [-((579 + (x - 900) / 4.03) - 695) / 334, (350 - y / 4.03) / 334], doL2c = (L) => L.map(([x, y, c]) => [...L2c(x, y), ...(c ? [1] : [])]);
const SAIA = [[0.3, 0.41, 0.262, -0.27], [0.6, 0.388, 0.27, -0.274], [0.7, 0.368, 0.274, -0.27], [0.8, 0.343, 0.274, -0.262], [0.9, 0.313, 0.265, -0.25], [1, 0.28, 0.252, -0.235], [1.1, 0.243, 0.238, -0.215], [1.2, 0.207, 0.224, -0.19], [1.3, 0.178, 0.206, -0.166]], NS = 2.25;
const pregas = (a, y) => (0.003 + 0.017 * S01(1.18, 0.78, y)) * Math.cos(12 * a + 2.2 * noise(a * 1.7, y * 2.2, 3)) + 0.006 * S01(1.1, 0.8, y) * noise(a * 5, y * 5, 8);
const naSaia = (a, y, h = 0, dob = 1) => { const [w, f, b] = lerTab(SAIA, y), zc = (f + b) / 2, D = (f - b) / 2, c = Math.cos(a), s = Math.sin(a), n = vn([Math.sign(s) * Math.abs(s) ** (2 - 2 / NS) / w, 0.25 / w, Math.sign(c) * Math.abs(c) ** (2 - 2 / NS) / D]); return va([w * potencia(s, NS), y, zc + D * potencia(c, NS)], vm(n, h + dob * pregas(a, y))); };
// projeção de frente (ou de costas): dado x, acha o ângulo
const saiaX = (tras, h0 = 0, dob = 1) => { const f = (x, y, h = 0) => { const w = lerTab(SAIA, y)[0], q = Math.asin(Math.min(0.999, Math.abs(x) / w) ** (NS / 2)), a = (tras ? Math.PI - q : q) * (Math.sign(x) || 1); return naSaia(a, y, h + h0, dob); }; return tras ? inversa(f) : f; };
const saiaA = (h0 = 0, dob = 0, a0 = 0, inc = 0, y0 = 1.26) => (u, y, h = 0) => naSaia(a0 + u / 0.25, y, h + h0 + inc * Math.max(0, y0 - y), dob);
const panoP = (P, M, { esp = 0.0014, aresta = 0.011, passo = 0.009, borda = 0.0016, rel } = {}) => { const C = contorno(P, passo); if (area(C) < 0) C.reverse(); const D = distancia(C), m = enche(C, aresta), H = (v) => borda * S01(0.01, 0.003, D(v.x, v.y)) + (rel ? rel(v.x, v.y) : 0); return lado_(join([leve(m.warp((v) => M(v.x, v.y, H(v) + esp)), 0.25, 0.3), leve(m.flip().warp((v) => M(v.x, v.y, H(v) - esp)), 0.4, 0.3)]), M).shade(60); };
/* costas: pano comprido com a barra vermelha escorrida e o painel do oni por cima */
const saiaTras = cache('oni-saia-tras', { SAIA }, () => {
  const M = saiaX(true, 0.004, 0.8), barraP = doL2c([[866, 655], [902, 566, 1], [960, 478, 1], [1036, 402, 1], [1110, 388, 1], [1176, 424, 1], [1240, 482, 1], [1318, 512, 1], [1368, 610, 1], [1396, 760, 1], [1414, 880], [1432, 760, 1], [1452, 600, 1], [1478, 500, 1], [1560, 452, 1], [1640, 400, 1], [1706, 345]]);
  const topo = [[-0.176, 1.285], [0.176, 1.285]]; const [xe, ye] = barraP[0], [xd, yd] = barraP[barraP.length - 1];
  const P = [...barraP, [Math.min(xd, -0.3), 0.98], ...topo, [Math.max(xe, 0.3) - 0.02, 0.98]];
  const barra = bordado('barra', M, { c: [0, (690 - 385) / 334], lado: -1, alto: 1.5, base: 0.0016 });
  const M2 = saiaX(true, 0.014, 0.35), painel = [[-0.128, 1.285], [0.128, 1.285], [0.134, 1.12], [0.136, 0.985], [0.1, 0.895, 1], [0.047, 0.84, 1], [0, 0.79], [-0.047, 0.84, 1], [-0.1, 0.895, 1], [-0.136, 0.985], [-0.134, 1.12]];
  return { pano: panoP(P, M), barra, painel: panoP(painel, M2, { rel: (x, y) => 0.002 * noise(x * 30, y * 12, 2) }), oni: bordado('costas', M2, { c: [0, (690 - 262) / 334], lado: -1, alto: 2.2, base: 0.0016 }) };
});
/* frente: duas abas em ponta com nuvem e barra escorrida, deixando o meio aberto */
const ABAF = [[-0.03, 1.285], [-0.17, 1.285], [-0.235, 1.12, 1], [-0.288, 0.93], [-0.284, 0.874, 1], [-0.224, 0.815, 1], [-0.176, 0.757], [-0.108, 0.912], [-0.06, 1.05, 1]];
const saiaFrente = cache('oni-saia-frente', { SAIA, ABAF }, () => { const Mf = saiaX(false, 0.004, 0.3), Mb = saiaX(false, 0.004, 0.3), e = panoP(ABAF, Mf), d = panoP(outroLado(ABAF), Mb), be = bordado('aba', Mf, { c: [(100 - 165) / 334, (690 - 360) / 334], alto: 1.8, base: 0.0016 }), bd = bordado('aba', Mb, { c: [(165 - 100) / 334, (690 - 360) / 334], lado: -1, alto: 1.8, base: 0.0016 }); const vf = moldura([[-0.034, 1.27], [-0.063, 1.05, 1], [-0.112, 0.912], [-0.172, 0.775]], Mf, { w: 0.0036, a: 0.0024, perfil: BISEL, fechado: false, ponta: 6 }), vd_ = moldura([[0.034, 1.27], [0.063, 1.05, 1], [0.112, 0.912], [0.172, 0.775]], Mb, { w: 0.0036, a: 0.0024, perfil: BISEL, fechado: false, ponta: 6 }); return { pano: join([e, d]), barra: join([be, bd]), vivo: join([vf, vd_]) }; });
/* placas do quadril: duas fileiras de cada lado, de laca preta abauladas, com moldura dupla, ganchos e volutas */
const placasQuadril = cache('oni-placas-quadril', { SAIA }, () => {
  const L = [], fr = [], ve = [], o = { w: 0.0092, a: 0.0068, esp: 0.0055, bisel: 0.012, alto: 0.0045, aresta: 0.0065 }, bojo = (w, s) => (x, y) => 0.0085 * (1 - (x / w) ** 2) + 0.0011 * noise(x * 55 + s, y * 55, 2) - 0.0018 * Math.exp(-(((x - w * 0.3 - 0.012 * Math.sin(y * 40 + s)) / 0.0017) ** 2));
  // M com o bojo embutido, para o friso e as peças de cima acompanharem a placa
  const comBojo = (M, w) => (x, y, h) => M(x, y, h + 0.0085 * (1 - Math.min(1, (x / w) ** 2)) - 0.0085), liso = (w, s) => { const f = bojo(w, s); return (x, y) => f(x, y) - 0.0085 * (1 - (x / w) ** 2); };
  // fileira de cima: três por lado, borda em M
  const T1 = (w) => [[-w * 0.9, 1.262], [w * 0.9, 1.262], [w * 1.12, 1.18], [w * 1.0, 1.146], [w * 0.58, 1.154, 1], [w * 0.22, 1.142], [0, 1.116], [-w * 0.22, 1.142], [-w * 0.58, 1.154, 1], [-w * 1.0, 1.146], [-w * 1.12, 1.18]];
  const TF = [[-0.05, 1.18], [0.05, 1.18], [0.06, 1.05], [0.063, 0.99], [0.036, 0.957], [0, 0.942], [-0.036, 0.957], [-0.063, 0.99], [-0.06, 1.05]];
  const TL = [[-0.076, 1.18], [0.074, 1.18], [0.09, 1.04], [0.092, 0.982], [0.076, 0.962], [0.042, 0.97, 1], [0.018, 0.99], [0.007, 0.984, 1], [0.004, 0.966, 1], [-0.012, 0.94, 1], [-0.046, 0.924], [-0.083, 0.946], [-0.097, 0.99], [-0.094, 1.05]];
  for (const l of [1, -1]) {
    const col = [[0.62, 0.058], [1.43, 0.09], [2.24, 0.07]]; col.forEach(([a, w], i) => { const P = T1(w), M = comBojo(saiaA(0.036 + 0.003 * (i % 2), 0, l * a, 0.13), w * 1.12); L.push(chapa(P, M, { ...o, rel: liso(w * 1.12, i) }));
      // filete interno, voluta do canto e rebites
      fr.push(moldura([[-w * 0.86, 1.2], [-w * 0.93, 1.174, 1], [-w * 0.8, 1.163], [-w * 0.5, 1.168, 1], [-w * 0.2, 1.158], [0, 1.136], [w * 0.2, 1.158], [w * 0.5, 1.168, 1], [w * 0.8, 1.163], [w * 0.93, 1.174, 1], [w * 0.86, 1.2]], (x, y, h) => M(x, y, h + 0.0046), { w: 0.0026, a: 0.0024, perfil: BISEL, fechado: false, ponta: 5 }), voluta((x, y, h) => M(x, y, h + 0.004), [-l * w * 0.66, 1.186], 0.0078, { gira: l > 0 ? 200 : -20, lado: l, h: 0.0055 }), bola(0.0044).move(...M(w * 0.72, 1.236, 0.0055)), bola(0.0044).move(...M(-w * 0.72, 1.236, 0.0055)));
      ve.push(chapa([[0, 1.24], [0.0085, 1.205], [0.004, 1.172], [-0.005, 1.196]], (x, y, h) => M(x, y, h + 0.004), { friso: false, bisel: 0.005, alto: 0.003, aresta: 0.0035, esp: 0.004 }).placa); });
    const M = comBojo(saiaA(0.021, 0, l * 0.6, 0.085), 0.063), Q = l > 0 ? TL : outroLado(TL); L.push(chapa(TF, M, { ...o, rel: liso(0.063, 5) }));
    fr.push(moldura([[-0.041, 1.12], [-0.045, 1.02], [-0.029, 0.982, 1], [0, 0.97], [0.029, 0.982, 1], [0.045, 1.02], [0.041, 1.12]], (x, y, h) => M(x, y, h + 0.0046), { w: 0.0034, a: 0.003, perfil: BISEL, fechado: false, ponta: 5 }));
    ve.push(chapa([[0, 1.1], [0.013, 1.06], [0.007, 1.02], [0.0, 0.994], [-0.007, 1.02], [-0.013, 1.06]], (x, y, h) => M(x, y, h + 0.004), { friso: false, bisel: 0.007, alto: 0.0042, aresta: 0.0035, esp: 0.003 }).placa);
    for (const [a, k] of [[1.42, 1], [2.14, 0.8]]) { const Mx = comBojo(saiaA(0.019, 0, l * a, 0.1), 0.095 * k), Pk = Q.map(([x, y, c]) => [x * k, y - (k < 1 ? 0.03 * S01(1.1, 0.98, y) : 0), ...(c ? [1] : [])]), Mh = (x, y, h) => Mx(x, y, h + 0.0045); L.push(chapa(Pk, Mx, { ...o, rel: liso(0.095 * k, 9 * a) })); fr.push(voluta(Mh, [l * 0.055 * k, 1.01], 0.0105, { gira: l > 0 ? 200 : -20, lado: l, h: 0.0055, fio: 0.0021 }), voluta(Mh, [-l * 0.05 * k, 0.978], 0.0088, { gira: l > 0 ? -20 : 200, lado: -l, h: 0.0055, fio: 0.002 }));
      ve.push(...[[[0.0, 1.106], [0.021, 1.074], [0.014, 1.066], [-0.005, 1.094]], [[0.004, 1.077], [0.025, 1.043], [0.017, 1.036], [-0.001, 1.066]], [[-0.03, 1.09], [-0.02, 1.05], [-0.027, 1.02], [-0.036, 1.055]]].map((P) => chapa(P.map(([x, y]) => [x * l * k, y]), Mh, { friso: false, bisel: 0.004, alto: 0.0028, aresta: 0.0035, esp: 0.003 }).placa)); }
  }
  return { placa: junta(L, 'placa'), friso: join([junta(L, 'friso'), ...fr]), laca: join(ve) };
});
/* abas compridas de couro dos lados, em ponta */
const abasLado = cache('oni-abas-lado', { SAIA }, () => { const L = [], V_ = [], P = [[-0.07, 1.25], [0.07, 1.25], [0.092, 1.02], [0.1, 0.89], [0.062, 0.818], [0.03, 0.846, 1], [0.0, 0.81], [-0.034, 0.75], [-0.062, 0.8, 1], [-0.1, 0.868], [-0.092, 1.02]]; for (const l of [1, -1]) for (const [a, k, d] of [[1.12, 0.6, 0.02], [1.98, 0.66, -0.03]]) { const M = saiaA(0.006, 0.45, l * a, 0.045), Q = P.map(([x, y, c]) => [x * k * l, y + d * S01(1.2, 0.95, y), ...(c ? [1] : [])]); L.push(panoP(Q, M, { rel: (x, y) => 0.004 * dobra(x * 14, y * 5, a), esp: 0.0018 })); V_.push(moldura(area(Q) > 0 ? Q : Q.slice().reverse(), M, { w: 0.0026, a: 0.0024, perfil: BISEL })); } return { pano: join(L), vivo: join(V_) }; });
/* lados da saia: pano que vem de trás, com a barra em diagonal, faixa vermelha rasgada e nuvem */
const saiaLado = cache('oni-saia-lado', { SAIA }, () => { const L = [], B = [], barra = [[-0.31, 0.885], [-0.22, 0.83, 1], [-0.13, 0.775, 1], [-0.05, 0.735, 1], [0.0, 0.672], [0.03, 0.735, 1], [0.1, 0.742, 1], [0.2, 0.7]], faixa = [[0.2, 0.79], [0.12, 0.812, 1], [0.05, 0.795, 1], [-0.02, 0.806, 1], [-0.1, 0.832, 1], [-0.2, 0.866, 1], [-0.31, 0.9]];
  for (const l of [1, -1]) { const M = saiaA(-0.004, 0.7, l * 2.05, 0), M2 = saiaA(-0.0015, 0.7, l * 2.05, 0), v = (P) => (l > 0 ? P : outroLado(P)); L.push(panoP(v([...barra, [0.2, 1.27], [-0.3, 1.27]]), M)); B.push(rasgado(v([...barra, ...faixa]), M2, { seed: 40 + l, franja: 0.007, onda: 0.002, esp: 0.0011 }), bordado('nuvem2', M2, { c: [-0.075 * l, 0.842], k: 0.72, gira: 12 * l, lado: l, alto: 1.8, base: 0.0024 })); }
  return { pano: join(L), barra: join(B) }; });
/* calça bufante: na frente e por fora a barriga do pano para em cima da joelheira, atrás e por dentro cai mais; depois entra na greva */
const calca = cache('oni-calca', { J: [J.thigh_L, J.shin_L] }, () => {
  const E = trilho([[0.095, 1.16, 0], [0.135, 1.0, 0.022], [0.17, 0.86, 0.044], [0.192, 0.74, 0.064], [0.199, 0.655, 0.076], [0.203, 0.6, 0.08], [0.208, 0.555, 0.08], [0.216, 0.51, 0.071], [0.224, 0.455, 0.053]], 200), RC = [[0, 0.118], [0.3, 0.142], [0.5, 0.155], [0.64, 0.159], [0.74, 0.152], [0.81, 0.13], [0.87, 0.1], [0.93, 0.084], [1, 0.07]];
  const m = gridSurface(168, 120, (i, j) => { const a = i / 168 * TAU, t = j / 120, ca = Math.cos(a), sa = Math.sin(a), w = S01(-0.75, 0.9, Math.cos(a - 0.95)), te = t * lerp(lerp(1, 0.715, w), 1, S01(0.86, 1, t)), f = E[Math.round(te * 200)], Xp = vn(vs([1, 0, 0], vm(f.T, f.T[0]))), Zp = vx(Xp, f.T);
    const barriga = S01(0.25, 0.6, t) * S01(0.92, 0.8, t), r = lerTab(RC, t)[0] - 0.013 + 0.026 * dobra(a * 0.8 + t * 3.1, t * 3.4 - ca * 0.9, 3) * barriga + 0.014 * dobra(a * 1.5 - t * 3.6, t * 5 + sa * 1.2, 12) * barriga + 0.0085 * Math.cos(13 * a + 2.4 * noise(a * 2, t * 4, 1)) * S01(0.7, 0.86, t) * S01(1, 0.9, t) + 0.004 * dobra(a * 3.1, t * 9, 7);
    const cai = 0.022 * S01(0.5, 0.78, t) * S01(0.9, 0.8, t) * (1 + 0.45 * Math.sin(a * 3 + 0.6)); return va(va(f.p, va(vm(Xp, ca * r), vm(Zp, sa * r * 0.98))), [0, -cai, 0]); }, { wrapU: true, flip: true });
  return pares(leve(m, 0.4, 0.4));
});
/* tiras vermelhas rasgadas: entre as pernas, atrás e dos lados */
const tiras = cache('oni-tiras', { SAIA }, () => {
  const zf = (z0, inc) => (x, y, h) => [x, y, z0 + inc * (0.75 - y) + h + 0.018 * Math.sin(y * 13 + x * 20)], L = [];
  L.push(rasgado(doF2([[590, 440], [606, 600, 1], [596, 760, 1], [576, 908], [548, 840, 1], [520, 770, 1], [510, 690, 1], [540, 560, 1], [545, 440]]), zf(-0.13, -0.1), { seed: 21, franja: 0.013, onda: 0.009, dir: [16, 3, 4] }), rasgado(doF2([[628, 440], [622, 640, 1], [634, 760, 1], [656, 830, 1], [666, 962], [704, 880, 1], [734, 780, 1], [742, 690, 1], [726, 560, 1], [720, 440]]), zf(-0.16, -0.12), { seed: 22, franja: 0.013, onda: 0.009, dir: [16, 3, 4] }));
  // fitas compridas que voam para trás
  for (const [l, a, y1, w, s] of [[1, 2.62, 0.43, 0.034, 31], [1, 2.3, 0.6, 0.028, 32], [-1, 2.66, 0.4, 0.036, 33], [-1, 2.36, 0.56, 0.03, 34], [1, 1.62, 0.6, 0.02, 35], [-1, 1.66, 0.585, 0.022, 36]]) { const M = (u, y, h) => { const p = naSaia(l * a + u / 0.25, Math.max(y, 0.3), (a > 2 ? -0.022 : 0.002) + h, 0.5), t = S01(1.0, y1, y); return va(p, [0, 0, -0.05 * t * (a > 2 ? 1 : 0.3)]); }; L.push(rasgado([[-w, 1.12], [w, 1.12], [w * 1.1, 0.9, 1], [w * 0.8, lerp(0.9, y1, 0.5), 1], [w * 0.35, lerp(0.9, y1, 0.8), 1], [0.1 * w, y1], [-w * 0.35, lerp(0.9, y1, 0.75), 1], [-w * 0.95, lerp(0.9, y1, 0.45), 1], [-w * 1.1, 0.9, 1]], M, { seed: s, franja: 0.012, onda: 0.008, dir: [14, 2, 5] })); }
  return join(L);
});
function saia() {
  add('Calça', calca, MT.pano); add('Saia de trás', join([saiaTras.pano, saiaLado.pano]), MT.pano); add('Barra vermelha da saia', join([saiaTras.barra, saiaLado.barra]), MT.bordado); add('Painel das costas', saiaTras.painel, MT.pano); add('Oni bordado nas costas', saiaTras.oni, MT.bordado);
  add('Abas da frente', saiaFrente.pano, MT.pano); add('Nuvens da frente', saiaFrente.barra, MT.bordado); add('Vivos das abas', join([saiaFrente.vivo, abasLado.vivo]), MT.ouro);
  add('Abas dos lados', abasLado.pano, MT.couro); add('Placas do quadril', placasQuadril.placa, MT.chapa); add('Frisos do quadril', placasQuadril.friso, MT.ouro); add('Laca do quadril', placasQuadril.laca, MT.laca);
  add('Tiras rasgadas', tiras, MT.panoV);
}
