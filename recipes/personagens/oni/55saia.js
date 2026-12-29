/* ---------- saia de abas, placas do quadril, painel das costas, calça bufante e tiras rasgadas ---------- */
const F2 = (x, y) => [(10 + x / 4.2 - 165) / 334, (350 - y / 4.2) / 334], doF2 = (L) => L.map(([x, y, c]) => [...F2(x, y), ...(c ? [1] : [])]);
const L2c = (x, y) => [-((579 + (x - 900) / 4.03) - 695) / 334, (350 - y / 4.03) / 334], doL2c = (L) => L.map(([x, y, c]) => [...L2c(x, y), ...(c ? [1] : [])]);
const SAIA = [[0.3, 0.385, 0.262, -0.235], [0.6, 0.362, 0.27, -0.206], [0.7, 0.342, 0.272, -0.178], [0.8, 0.317, 0.268, -0.147], [0.9, 0.287, 0.254, -0.118], [1, 0.255, 0.236, -0.094], [1.1, 0.221, 0.218, -0.076], [1.2, 0.188, 0.203, -0.066], [1.3, 0.162, 0.19, -0.06]], NS = 2.25;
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
// superfície das abas: cai do cinto e abre para a frente, por cima da calça; a da esquerda dele pende mais para o meio, como na referência
const ZABA = [[0.68, 0.304], [0.8, 0.29], [0.9, 0.27], [1, 0.248], [1.1, 0.228], [1.2, 0.211], [1.3, 0.2]];
const naAba = (x, y, h = 0) => { const q = Math.abs(x), z = lerTab(ZABA, y)[0] - 0.95 * q * q + (0.0035 + 0.009 * S01(1.1, 0.8, y)) * Math.cos(q * 62 + 1.6 * noise(x * 7, y * 4, 2)) + 0.004 * noise(x * 14, y * 9, 5), n = vn([1.9 * x, 0.2, 1]); return va([x, y, z], vm(n, h)); };
const GABA = 5 * DEG, KABA = 1.03, viraAba = ([x, y, c]) => { const u = x - 0.1, v = y - 1.2; return [0.1 + KABA * (u * Math.cos(GABA) + v * Math.sin(GABA)), 1.2 + KABA * (-u * Math.sin(GABA) + v * Math.cos(GABA)), ...(c ? [1] : [])]; };
const saiaFrente = cache('oni-saia-frente', { ZABA, ABAF, GABA, KABA }, () => {
  const D = outroLado(ABAF).map(viraAba), V1 = [[-0.034, 1.27], [-0.063, 1.05, 1], [-0.112, 0.912], [-0.172, 0.775]], c0 = [(165 - 100) / 334, (690 - 360) / 334];
  return { pano: join([panoP(ABAF, naAba), panoP(D, naAba)]), barra: join([bordado('aba', naAba, { c: [-c0[0], c0[1]], alto: 1.8, base: 0.0016 }), bordado('aba', naAba, { c: viraAba(c0), lado: -1, k: KABA, gira: -GABA / DEG, alto: 1.8, base: 0.0016 })]), vivo: join([V1, outroLado(V1).map(viraAba).reverse()].map((v) => moldura(v, naAba, { w: 0.0036, a: 0.0024, perfil: BISEL, fechado: false, ponta: 6 }))) };
});
/* placas do quadril: pétalas de laca preta em três fileiras, abertas para fora, com a barra em diagonal e a ponta para baixo.
   Contornos lidos nos três quadros da referência, em [ângulo em volta do quadril, altura]; 0 = frente, 1.57 = lado, 3.14 = costas */
const PETALAS = {
  // [folga da saia, abertura para fora, ângulo do meio, contorno]
  costas1: [0.026, 0.14, 2.15, [[1.6, 1.31], [2.74, 1.31], [2.7, 1.245, 1], [2.62, 1.192], [2.4, 1.172, 1], [2.14, 1.17], [1.9, 1.156, 1], [1.67, 1.132], [1.58, 1.22, 1]]],
  lado1: [0.03, 0.14, 1.25, [[0.82, 1.31], [1.7, 1.31], [1.74, 1.22, 1], [1.62, 1.136], [1.5, 1.16, 1], [1.38, 1.176], [1.15, 1.184, 1], [0.98, 1.196], [0.88, 1.232, 1]]],
  frente1: [0.038, 0.14, 0.72, [[0.4, 1.31], [0.98, 1.31], [1.03, 1.252, 1], [0.95, 1.222], [0.78, 1.219, 1], [0.64, 1.232], [0.55, 1.262, 1], [0.45, 1.29]]],
  lado2: [0.013, 0.13, 1.4, [[1.04, 1.2], [1.68, 1.2], [1.74, 1.08, 1], [1.67, 0.988], [1.52, 1.002, 1], [1.38, 1.012, 1], [1.17, 0.997], [1.1, 1.06, 1]]],
  costas2: [0.011, 0.09, 2.2, [[1.68, 1.235], [2.7, 1.235], [2.74, 1.165], [2.54, 1.09, 1], [2.3, 1.046], [2.05, 1.018, 1], [1.87, 0.984], [1.69, 0.924], [1.6, 1.02, 1], [1.62, 1.12, 1]]],
  frente2: [0.021, 0.1, 0.8, [[0.5, 1.245], [1.0, 1.245], [1.1, 1.16, 1], [1.05, 1.074], [0.92, 1.08, 1], [0.76, 1.098, 1], [0.66, 1.13], [0.59, 1.18, 1]]],
  frente3: [0.014, 0.1, 0.66, [[0.5, 1.13], [0.86, 1.13], [0.87, 1.05, 1], [0.85, 0.99], [0.76, 0.957], [0.6, 0.957], [0.49, 0.995], [0.48, 1.06, 1]]],
};
const placasQuadril = cache('oni-placas-quadril', { SAIA, PETALAS }, () => {
  const L = [], fr = [], ve = [], G = 0.25, dentro = (P, d) => { const C = contorno(P, 0.004); if (area(C) < 0) C.reverse(); const N = esquadria(C, true); return C.map(([x, y], i) => [x + N[i][0] * d, y + N[i][1] * d, 1]); };
  for (const l of [1, -1]) for (const [nome, [h0, inc, a0, C]] of Object.entries(PETALAS)) {
    const P = C.map(([a, y, c]) => [(a - a0) * G * l, y, ...(c ? [1] : [])]), w = Math.max(...P.map((q) => Math.abs(q[0]))), M0 = saiaA(h0, 0, l * a0, inc), M = (x, y, h) => M0(x, y, h - 0.0075 * Math.min(1, (x / w) ** 2)), sobe = (d) => (x, y, h) => M(x, y, h + d), y0 = Math.min(...P.map((q) => q[1])), s = a0 * 7 + l;
    // laca com um vinco que desce para a ponta, riscos fundos de forja e leve martelado
    const rel = (x, y) => { const q = x * l - 0.02 * Math.sin(y * 22 + s) - 0.25 * (1.2 - y) * (nome.startsWith('costas') ? -1 : 1) * (nome === 'frente3' ? 0 : 1); return 0.0034 * Math.exp(-Math.abs(q) / 0.012) - 0.0014 * Math.exp(-(((q - 0.021) / 0.0014) ** 2)) - 0.0012 * Math.exp(-(((q + 0.026) / 0.0014) ** 2)) + 0.0011 * noise(x * 55 + s, y * 55, 2); };
    L.push(chapa(P, M, { w: 0.0082, a: 0.0064, esp: 0.0052, bisel: 0.011, alto: 0.0046, aresta: 0.0062, rel }));
    // segundo filete por dentro da moldura
    fr.push(moldura(dentro(P, 0.0145), sobe(0.0052), { w: 0.0026, a: 0.0024, perfil: BISEL }));
    // gota de laca vermelha acompanhando a barra
    const gota = (x, y, c, e, g) => { const co = Math.cos(g), se = Math.sin(g), Q = [[-c, 0], [-c * 0.3, e, 1], [c * 0.5, e * 0.9, 1], [c, 0], [c * 0.3, -e, 1], [-c * 0.5, -e * 0.8, 1]].map(([u, v, k]) => [x + (u * co - v * se) * l, y + u * se + v * co, ...(k ? [1] : [])]); ve.push(chapa(Q, sobe(0.0045), { friso: false, bisel: 0.004, alto: 0.0034, aresta: 0.0032, esp: 0.004 }).placa); };
    if (nome === 'frente3') { gota(0.022, 1.032, 0.014, 0.0055, -0.75); gota(0.032, 1.0, 0.012, 0.0048, 1.25); gota(-0.012, 1.075, 0.013, 0.0042, -1.1); fr.push(moldura([[-0.03, 1.012], [-0.022, 1.03, 1], [-0.004, 1.034]].map(([x, y, c]) => [x * l, y, ...(c ? [1] : [])]), sobe(0.0048), { w: 0.003, a: 0.0032, perfil: BISEL, fechado: false, ponta: 5 })); }
    if (nome === 'frente2') { gota(0.016, 1.118, 0.019, 0.0046, 0.55); gota(0.03, 1.165, 0.016, 0.0036, -1.15); }
    if (nome === 'lado1') { gota(-0.02, 1.235, 0.022, 0.0044, -0.35); fr.push(bola(0.0046).move(...M(0.05 * l, 1.215, 0.0055))); }
    if (nome === 'frente1') fr.push(voluta(sobe(0.0045), [0.036 * l, 1.246], 0.0088, { gira: l > 0 ? 200 : -20, lado: l, h: 0.005, fio: 0.0022 }));
    if (nome === 'costas1') gota(0.01, 1.215, 0.02, 0.004, 0.2);
    if (nome === 'costas2') { gota(0.015, 1.105, 0.022, 0.0046, 0.7); gota(-0.045, 1.05, 0.016, 0.004, 0.9); fr.push(voluta(sobe(0.0045), [-0.075 * l, 1.022], 0.0085, { gira: l > 0 ? -20 : 200, lado: -l, h: 0.005, fio: 0.002 })); }
    if (nome === 'lado2') { gota(-0.022, 1.075, 0.02, 0.0042, 1.35); fr.push(voluta(sobe(0.0045), [0.03 * l, 1.035], 0.0085, { gira: l > 0 ? 200 : -20, lado: l, h: 0.005, fio: 0.002 })); }
  }
  return { placa: junta(L, 'placa'), friso: join([junta(L, 'friso'), ...fr]), laca: join(ve) };
});
/* lâmina estreita de cada lado, aberta para fora, com a ponta partida e o filete claro dos dois lados */
const abasLado = cache('oni-abas-lado', { SAIA }, () => { const L = [], V_ = [], P = [[-0.017, 1.17], [0.019, 1.17], [0.025, 1.0], [0.027, 0.86], [0.019, 0.79, 1], [0.011, 0.815, 1], [0.002, 0.758], [-0.013, 0.82, 1], [-0.023, 0.9], [-0.022, 1.02]];
  for (const l of [1, -1]) for (const [a, k, d, inc, h] of [[2.02, 1, 0, 0.2, 0.012], [2.16, 0.8, -0.035, 0.155, 0.006]]) { const M = saiaA(h, 0, l * a, inc), Q = P.map(([x, y, c]) => [x * k * l, y + d * S01(1.2, 0.95, y), ...(c ? [1] : [])]); L.push(panoP(Q, M, { rel: (x, y) => 0.0024 * Math.exp(-Math.abs(x) / 0.004) + 0.0008 * noise(x * 90, y * 30, a), esp: 0.0022, aresta: 0.006 })); V_.push(moldura(area(Q) > 0 ? Q : Q.slice().reverse(), (x, y, q) => M(x, y, q + 0.001), { w: 0.0026, a: 0.0024, perfil: BISEL })); } return { pano: join(L), vivo: join(V_) }; });
/* lados da saia: pano que vem de trás, com a barra em diagonal, faixa vermelha rasgada e nuvem */
const saiaLado = cache('oni-saia-lado', { SAIA }, () => { const L = [], B = [], barra = [[-0.31, 0.885], [-0.22, 0.83, 1], [-0.13, 0.775, 1], [-0.05, 0.735, 1], [0.0, 0.672], [0.03, 0.735, 1], [0.1, 0.742, 1], [0.2, 0.7]], faixa = [[0.2, 0.79], [0.12, 0.812, 1], [0.05, 0.795, 1], [-0.02, 0.806, 1], [-0.1, 0.832, 1], [-0.2, 0.866, 1], [-0.31, 0.9]];
  for (const l of [1, -1]) { const fora = (M0) => (u, y, h = 0) => M0(u, y, h + 0.062 * S01(1.03, 0.84, y) * S01(2.35, 1.85, 2.05 + (u * l) / 0.25)), M = fora(saiaA(-0.004, 0.7, l * 2.05, 0)), M2 = fora(saiaA(-0.0015, 0.7, l * 2.05, 0)), v = (P) => (l > 0 ? P : outroLado(P)); L.push(panoP(v([...barra, [0.2, 1.27], [-0.3, 1.27]]), M)); B.push(rasgado(v([...barra, ...faixa]), M2, { seed: 40 + l, franja: 0.007, onda: 0.002, esp: 0.0011 }), bordado('nuvem2', M2, { c: [-0.075 * l, 0.842], k: 0.72, gira: 12 * l, lado: l, alto: 1.8, base: 0.0024 })); }
  return { pano: join(L), barra: join(B) }; });
/* calça: desce reta por trás das abas, abre em sino e vira para dentro em cima da joelheira. a = 0 por fora, + para a frente */
// dobras pesadas: descem em diagonal da frente para trás, com a barriga da dobra em cima e a quebra seca embaixo
const dobrona = (y, a, s = 0) => { const v = (y - 0.08 * (a - Math.PI / 2) + 0.022 * noise(a * 1.2 + s, y * 4, 5) - 0.765) / 0.09, k = Math.floor(v), f = v - k, m = clamp(0.62 + 0.75 * noise(k * 3.7 + s, a * 0.9, 9), 0.12, 1); return m * (1 - f) ** 1.5 * S01(0, 0.2, f); };
const calca = cache('oni-calca', { J: [J.thigh_L, J.shin_L] }, () => {
  const E = trilho([[0.09, 1.16, 0.045], [0.135, 1.0, 0.05], [0.176, 0.86, 0.056], [0.204, 0.74, 0.07], [0.209, 0.655, 0.074], [0.21, 0.6, 0.068], [0.212, 0.555, 0.06], [0.218, 0.51, 0.052], [0.227, 0.455, 0.045]], 200), RC = [[0, 0.108], [0.3, 0.122], [0.5, 0.133], [0.64, 0.147], [0.74, 0.157], [0.795, 0.156], [0.835, 0.13], [0.87, 0.098], [0.92, 0.08], [1, 0.068]];
  const m = gridSurface(200, 176, (i, j) => { const a = i / 200 * TAU, t = j / 176, ca = Math.cos(a), sa = Math.sin(a), w = S01(-0.8, 0.85, Math.cos(a - 0.9)), te = t * lerp(lerp(1, 0.815, w), 1, S01(0.85, 1, t)), f = E[Math.round(te * 200)], Xp = vn(vs([1, 0, 0], vm(f.T, f.T[0]))), Zp = vx(f.T, Xp);
    const barra = S01(0.3, 0.72, t) * S01(0.9, 0.8, t), q = Math.atan2(Math.sin(a - 0.25), Math.cos(a - 0.25));
    // dobras que saem do canto de fora e sobem para dentro, pregas da cintura e franzido em cima da greva
    const r = lerTab(RC, t)[0] - 0.012 + 0.026 * Math.exp(-((q / 0.42) ** 2)) * S01(0.55, 0.78, t) * S01(0.88, 0.8, t) + (0.03 * dobrona(f.p[1], q + 0.25) + 0.012 * dobrona(f.p[1] * 1.7 - 0.55, q * 1.3 + 0.7, 4)) * S01(0.28, 0.5, t) * S01(0.87, 0.8, t) * S01(3, 2.4, Math.abs(q)) + 0.01 * dobra(q * 0.75 + t * 4.2, t * 2.6 - q * 0.8, 3) * barra + 0.005 * Math.cos(9 * a + 2 * noise(a * 2, t * 4, 1)) * S01(0.6, 0.3, t) + 0.008 * Math.cos(13 * a + 2.4 * noise(a * 2, t * 4, 1)) * S01(0.78, 0.88, t) * S01(1, 0.92, t) + 0.003 * dobra(a * 3.1, t * 9, 7);
    const cai = 0.02 * S01(0.5, 0.78, t) * S01(0.88, 0.8, t) * (1 + 0.5 * Math.sin(a * 3 + 0.6)); return va(va(f.p, va(vm(Xp, ca * r * lerp(0.86, 1, S01(0.8, 0.9, t))), vm(Zp, sa * r))), [0, -cai, 0]); }, { wrapU: true });
  return pares(leve(m, 0.4, 0.4));
});
/* tiras vermelhas rasgadas: entre as pernas, atrás e dos lados */
const tiras = cache('oni-tiras', { SAIA }, () => {
  const zf = (z0, inc) => (x, y, h) => [x, y, z0 + inc * (0.75 - y) + h + 0.018 * Math.sin(y * 13 + x * 20)], L = [];
  L.push(rasgado(doF2([[590, 440], [606, 600, 1], [596, 760, 1], [576, 908], [548, 840, 1], [520, 770, 1], [510, 690, 1], [540, 560, 1], [545, 440]]), zf(-0.085, -0.09), { seed: 21, franja: 0.013, onda: 0.009, dir: [16, 3, 4] }), rasgado(doF2([[628, 440], [622, 640, 1], [634, 760, 1], [656, 830, 1], [666, 962], [704, 880, 1], [734, 780, 1], [742, 690, 1], [726, 560, 1], [720, 440]]), zf(-0.11, -0.11), { seed: 22, franja: 0.013, onda: 0.009, dir: [16, 3, 4] }));
  // fitas compridas que voam para trás
  for (const [l, a, y1, w, s] of [[1, 2.62, 0.43, 0.034, 31], [1, 2.3, 0.6, 0.028, 32], [-1, 2.66, 0.4, 0.036, 33], [-1, 2.36, 0.56, 0.03, 34], [1, 2.02, 0.62, 0.02, 35], [-1, 2.06, 0.6, 0.022, 36]]) { const M = (u, y, h) => { const p = naSaia(l * a + u / 0.25, Math.max(y, 0.3), (a > 2 ? -0.022 : 0.002) + h, 0.5), t = S01(1.0, y1, y); return va(p, [0, 0, -0.035 * t * (a > 2 ? 1 : 0.3)]); }; L.push(rasgado([[-w, 1.12], [w, 1.12], [w * 1.1, 0.9, 1], [w * 0.8, lerp(0.9, y1, 0.5), 1], [w * 0.35, lerp(0.9, y1, 0.8), 1], [0.1 * w, y1], [-w * 0.35, lerp(0.9, y1, 0.75), 1], [-w * 0.95, lerp(0.9, y1, 0.45), 1], [-w * 1.1, 0.9, 1]], M, { seed: s, franja: 0.012, onda: 0.008, dir: [14, 2, 5] })); }
  return join(L);
});
function saia() {
  add('Calça', calca, MT.pano); add('Saia de trás', join([saiaTras.pano, saiaLado.pano]), MT.pano); add('Barra vermelha da saia', join([saiaTras.barra, saiaLado.barra]), MT.bordado); add('Painel das costas', saiaTras.painel, MT.pano); add('Oni bordado nas costas', saiaTras.oni, MT.bordado);
  add('Abas da frente', saiaFrente.pano, MT.pano); add('Nuvens da frente', saiaFrente.barra, MT.bordado); add('Vivos das abas', saiaFrente.vivo, MT.ouro);
  add('Abas dos lados', abasLado.pano, MT.couro); add('Filetes das abas dos lados', abasLado.vivo, MT.lilas); add('Placas do quadril', placasQuadril.placa, MT.chapa); add('Frisos do quadril', placasQuadril.friso, MT.ouro); add('Laca do quadril', placasQuadril.laca, MT.laca);
  add('Tiras rasgadas', tiras, MT.panoV);
}
