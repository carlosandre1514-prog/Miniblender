/* ---------- armadura do peito, medida na folha do peitoral: gola alta, guarda do pescoço, peitos com o Y de ouro, lâminas da barriga, laterais e costas ---------- */
const VA = 8; // mude o número quando mexer nas ferramentas daqui de cima
// ponto da folha (x, y para baixo) → [largura, altura] no corpo; 1 ponto = 1,32 mm na largura
const LA = 0.00132, ALT_A = [[10, 1.846], [52, 1.79], [83, 1.748], [128, 1.703], [160, 1.665], [258, 1.545], [287, 1.514], [362, 1.446], [400, 1.408], [420, 1.389]], altA = (y) => lerTab(ALT_A, y)[0];
const fA = (L, eixo = 241.5) => L.map(([x, y, c]) => [(x - eixo) * LA, altA(y), ...(c ? [1] : [])]), fB = (L) => fA(L, 979.5);
// altura: meia largura, frente e costas da armadura
const TORSO = [[1.36, 0.154, 0.202, -0.078], [1.408, 0.159, 0.21, -0.084], [1.446, 0.166, 0.214, -0.091], [1.48, 0.172, 0.217, -0.098], [1.514, 0.179, 0.221, -0.106], [1.545, 0.187, 0.226, -0.113], [1.58, 0.195, 0.2275, -0.119], [1.62, 0.204, 0.2195, -0.127], [1.665, 0.211, 0.186, -0.133], [1.7, 0.205, 0.153, -0.132], [1.74, 0.176, 0.121, -0.12], [1.78, 0.126, 0.094, -0.1]];
const emTorno = (a, Y) => { const [w, f, b] = lerTab(TORSO, Y), zc = (f + b) / 2 - 0.01, c = Math.cos(a), s = Math.sin(a), g = (v) => Math.sign(v) * Math.abs(v) ** 0.8; return [w * g(s), Y, zc + (c > 0 ? f - zc : zc - b) * g(c)]; };
// largura vista de frente → ângulo; perto do lado passa a contar pelo comprimento, para a peça abraçar o corpo
const anguloA = (x, Y) => { const w = lerTab(TORSO, Y)[0], q = Math.abs(x), l = 0.9 * w; return q < l ? Math.asin((q / w) ** 1.25) : Math.asin(0.9 ** 1.25) + (q - l) / 0.16; };
// superfície qualquer P(x, y) → ponto deslocado h para fora
const sup = (P) => (x, y, h = 0) => { const e = 0.003, n = vn(vx(vs(P(x + e, y), P(x - e, y)), vs(P(x, y + e), P(x, y - e)))); return va(P(x, y), vm(n, h)); };
const frenteA = (x, Y) => { const p = emTorno(anguloA(x, Y), Y), k = S01(0.8, 0.45, Math.abs(x) / 0.21); p[0] *= Math.sign(x) || 1; p[2] += 0.0045 * Math.exp(-(((Math.abs(x) - 0.1) / 0.075) ** 2) - ((Y - 1.61) / 0.05) ** 2) * (0.4 + 0.6 * k) - 0.004 * Math.exp(-((x / 0.012) ** 2)) * S01(1.53, 1.56, Y); return p; };
const noA = sup(frenteA), noLadoA = sup((p, Y) => emTorno(p / 0.17, Y));
// costas: x cresce para a direita de quem olha as costas
const noCs = sup((x, Y) => { const p = emTorno(Math.PI - anguloA(x, Y), Y); return [-p[0] * (Math.sign(x) || 1), Y, p[2] - 0.006 * Math.exp(-(((Math.abs(x) - 0.09) / 0.05) ** 2) - ((Y - 1.63) / 0.05) ** 2) + 0.004 * Math.exp(-((x / 0.03) ** 2))]; });
const sobreA = (M, dh, inc) => (x, y, h) => M(x, y, h + dh + (inc ? inc(x, y) : 0));
/* placa de couro: miolo com bisel e parede; 'beira' = 1 + milímetros até a borda, para a pintura desenhar o fio gasto e o sulco */
const placaA = (P, M, { alto = 0.004, bisel = 0.004, rel, aresta = 0.0048, passo = 0.0045, esp = 0.004, liso = false } = {}) => {
  let C = contorno(P, passo); if (area(C) < 0) C = C.reverse(); const D = distancia(C), n = C.length;
  const H = (x, y) => { const d = D(x, y), t = clamp(d / bisel, 0, 1); return alto * (1 - (1 - t) ** 2.2) + (rel ? rel(x, y, d) : 0); };
  return join([enche(C, aresta).mask('beira', (v) => (liso ? 15 : 1 + 1000 * D(v.x, v.y))).warp((v) => M(v.x, v.y, H(v.x, v.y))), gridSurface(n, 1, (i, j) => M(C[i % n][0], C[i % n][1], j ? (rel ? rel(C[i % n][0], C[i % n][1], 0) : 0) : -esp), { wrapU: true }).mask('beira', (v) => (v.i < n || liso ? 6 : 1))]).shade(40);
};
/* joia: chapa de ouro com beirada saltada e miolo mais baixo, que sobe até uma crista no meio */
const PF_J = [[0, -1], [0, 0.48], [0.1, 0.84], [0.3, 1], [0.52, 0.9], [0.8, 0.62], [1.06, 0.5]], FIO_J = [0.03, 0.5, 0.95, 1, 0.6, 0.26, 0.2];
const joia = (P, M, { a = 0.006, beira = 0.0029, campo = 0.56, crista = 0.0016, aresta = 0.0026, passo = 0.002, e = 0.004 } = {}) => {
  let C = contorno(P, passo); if (area(C) < 0) C = C.reverse(); const N = esquadria(C, true), n = C.length;
  const L = [gridSurface(n, PF_J.length - 1, (i, j) => { const [d, h] = PF_J[j]; return M(C[i][0] + N[i][0] * d * beira, C[i][1] + N[i][1] * d * beira, h < 0 ? h * e : h * a); }, { wrapU: true }).mask('fio', (v) => FIO_J[Math.min(FIO_J.length - 1, Math.floor(v.i / n))])];
  const D = distancia(C), C2 = C.map((p, i) => [p[0] + N[i][0] * beira * 0.92, p[1] + N[i][1] * beira * 0.92]).filter((p) => D(p[0], p[1]) > beira * 0.55);
  if (C2.length > 5) { const k = (x, y) => clamp((D(x, y) - beira * 0.8) / 0.0045, 0, 1); L.push(enche(C2, aresta).mask('fio', (v) => 0.22 + 0.4 * k(v.x, v.y)).warp((v) => M(v.x, v.y, a * campo + crista * k(v.x, v.y)))); }
  return join(L).shade(48);
};
// friso de dois fios claros com o meio rebaixado
const DUPLO = [[0, -1], [0, 0.5], [0.05, 0.86], [0.13, 1], [0.23, 0.88], [0.34, 0.6], [0.5, 0.52], [0.66, 0.6], [0.77, 0.88], [0.87, 1], [0.95, 0.86], [1, 0.5], [1, -0.6]];
const rebite = (r) => bola(r).mask('fio', (v) => 0.3 + 0.5 * S01(0.3, 0.95, v.y / r));
const espelhoA = (P) => [P, outroLado(P)], meiaA = (P) => [...P, ...outroLado(P).slice(1)];
const distL = (L) => (x, y) => { let d = 1e9; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], ux = b[0] - a[0], uy = b[1] - a[1], t = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy), 0, 1); d = Math.min(d, Math.hypot(x - a[0] - ux * t, y - a[1] - uy * t)); } return d; };
/* frente */
const peitoral = cache('oni-peitoral', { TORSO, ALT_A, VA }, () => {
  const couro = [], ouro = [], claro = [], F = (dh, inc) => sobreA(noA, dh, inc), cada = (P, f) => espelhoA(fA(P)).forEach(f), O = (P, dh, o) => cada(P, (q) => ouro.push(joia(q, F(dh), o))), C = (P, dh, o = {}, inc) => cada(P, (q) => couro.push(placaA(q, F(dh, inc), o)));
  const risco = (P, dh, w, a, D = claro, o = {}) => cada(P, (q) => D.push(moldura(q, F(dh), { w, a, perfil: BISEL, fechado: false, ponta: 5, passo: 0.0024, ...o })));
  // casco preto que aparece nos vãos, do decote ao fim dos peitos, e o forro entre a guarda e o decote
  couro.push(placaA(inteiro(fA([[386, 205], [383, 190, 1], [374, 176, 1], [362, 160, 1], [348, 146, 1], [336, 136], [331, 134], [318, 130], [290, 145, 1], [262, 154, 1], [241.5, 158]]), fA([[386, 222], [383, 245, 1], [373, 266, 1], [357, 282], [338, 279, 1], [320, 273, 1], [300, 266.5, 1], [282, 262], [262, 259], [241.5, 271]])), F(-0.0065), { alto: 0.003, bisel: 0.005, esp: 0.014 }));
  couro.push(placaA(inteiro(fA([[350, 92], [320, 96, 1], [290, 102, 1], [241.5, 106]]), fA([[340, 139], [318, 136], [290, 151, 1], [262, 160, 1], [241.5, 164]])), F(-0.0095), { alto: 0.002, esp: 0.004 }));
  C([[338, 97], [357, 88], [374, 95, 1], [388, 118], [393, 160, 1], [388, 206], [377, 187, 1], [363, 162, 1], [348, 147, 1], [334, 137]], -0.0085, { alto: 0.003, aresta: 0.006, esp: 0.012 });
  // peitos: almofada de couro com quina viva junto do Y e chanfro largo embaixo
  const LB = distL(fA([[251.5, 226], [254, 234], [262, 240], [280, 246.5], [298, 253], [318, 261], [335, 268], [351, 273]]));
  C([[251.8, 188], [253, 181, 1], [259, 176.5, 1], [272, 170.5, 1], [300, 158, 1], [329, 143.5], [338, 146.5, 1], [350, 155, 1], [363, 169, 1], [375, 187], [379.5, 204, 1], [379.5, 225, 1], [374, 245, 1], [364, 262, 1], [351, 273], [335, 268, 1], [318, 261, 1], [298, 253, 1], [280, 246.5, 1], [262, 240, 1], [254, 234.5, 1], [251.8, 227]], 0, { alto: 0.0046, bisel: 0.0042, aresta: 0.0044, rel: (x, y, d) => 0.0074 * S01(0, 0.021, Math.min(LB(Math.abs(x), y), d * 1.6)) });
  // Y de ouro: calha dupla do decote, junção cheia, duas barras com o vão no meio e o nó de baixo
  risco([[262, 157.6], [275, 152.8, 1], [290, 146.2, 1], [305, 138.8, 1], [320.5, 130]], 0.0026, 0.0056, 0.0062, ouro, { ponta: 0 }); risco([[266, 168.6], [285, 160.2, 1], [300, 153.2, 1], [315, 144.7, 1], [329.5, 136.2]], 0.0026, 0.0044, 0.0052, ouro, { ponta: 0 }); risco([[319.5, 130.4], [324.5, 131.2, 1], [327.5, 134.2, 1], [328.8, 136.6]], 0.0026, 0.004, 0.0056, ouro, { ponta: 0 });
  O([[244.7, 158.2], [262, 155], [277, 150.2], [273, 157.6, 1], [267.6, 161.6], [271, 167], [263, 171.6, 1], [255.6, 176.6, 1], [251.7, 183, 1], [250.7, 193], [244.7, 193]], 0.0022, { a: 0.0074 });
  cada([[247.7, 191], [247.7, 242]], (q) => ouro.push(moldura(q, F(0.0022), { w: 0.0079, a: 0.0074, perfil: DUPLO, fechado: false, passo: 0.004 })));
  O([[244.6, 240], [250.7, 240], [252.4, 245.5, 1], [257, 249.6, 1], [266, 252, 1], [277, 256.4], [285, 264], [273, 259.9, 1], [263, 257.3, 1], [254.4, 254.8], [249.2, 248.6, 1], [246.4, 243.2, 1]], 0.0026, { a: 0.0078 }); O([[254.4, 254.8], [262.5, 257.4], [256, 260, 1], [250, 264.4, 1], [245.4, 269.4, 1], [242.2, 273], [242.2, 266], [246, 262, 1], [250.2, 258.4, 1]], 0.0026, { a: 0.0078 });
  cada([[243.8, 249.4], [247.8, 254.6], [243.8, 260.2]], (q) => ouro.push(joia(q, F(0.003), { a: 0.0052, beira: 0.0014 }))); risco([[258.5, 262], [265, 262.4, 1], [272.5, 264.4]], 0.003, 0.0024, 0.0022, ouro);
  // gavião preto de cima da barriga, com a aresta clara e as dobras do couro
  couro.push(placaA(inteiro(fA([[352, 288], [342, 281.5, 1], [325, 275, 1], [305, 268, 1], [282, 262.5, 1], [258, 260.5, 1], [241.5, 266]]), fA([[346, 299], [339, 316, 1], [331, 325], [305, 311, 1], [285, 303, 1], [262, 296.5, 1], [241.5, 291]])), F(-0.005, (x, y) => 0.0055 * S01(altA(262), altA(306), y)), { alto: 0.004, bisel: 0.005, rel: (x, y) => 0.0022 * noise(x * 26, y * 40, 3) }));
  risco([[284, 264], [300, 268.6, 1], [320, 274.8, 1], [338, 281.2, 1], [351.5, 286]], 0.0005, 0.0026, 0.002); risco([[259, 267.6], [275, 269.4, 1], [289, 272.2, 1], [296, 277.6, 1], [302, 284.2]], 0.0003, 0.0018, 0.0012); risco([[260, 268.6], [280, 276.6, 1], [302, 284.2, 1], [320, 291, 1], [335, 294.4]], 0.0006, 0.0018, 0.0012); risco([[306, 303.6], [316, 306.4, 1], [325, 310]], 0.0022, 0.0018, 0.0014, ouro); risco([[327, 309.4], [331, 308.4, 1], [335.5, 302.4]], 0.0022, 0.002, 0.0016, ouro);
  couro.push(placaA(fA([[232.4, 273], [241.5, 275], [250.6, 273], [250, 285.5], [241.5, 282.5], [233, 285.5]]), F(0.0005), { alto: 0.0026, bisel: 0.0025, aresta: 0.0035 }));
  // arco de ouro com o canto dobrado para cima, espigão do meio e as duas folhas
  ouro.push(moldura(meiaA(fA([[330, 323.6], [316, 315, 1], [300, 307, 1], [285, 301.4, 1], [268, 296.4, 1], [252, 291.2, 1], [241.5, 287.4]])), F(0.0026), { w: 0.0104, a: 0.0074, perfil: DUPLO, fechado: false, passo: 0.003 }));
  O([[323, 315.4], [331.6, 318], [337.6, 309, 1], [341.2, 295.6], [345, 298.4], [346, 309, 1], [342.2, 320.4, 1], [333.8, 332], [321.6, 324.4]], 0.003, { a: 0.0082 });
  ouro.push(joia(fA([[237, 293], [241.5, 290.4], [246, 293], [246.6, 330, 1], [245.8, 349, 1], [241.5, 368], [237.2, 349, 1], [236.4, 330, 1]]), F(0.0042), { a: 0.0078, crista: 0.0034, beira: 0.0021 }));
  O([[251, 355.6], [253.6, 350.4, 1], [259.5, 345.8, 1], [266, 344.4, 1], [274, 343.8], [268.4, 348.4, 1], [261, 352.6, 1]], 0.0022, { a: 0.005, beira: 0.0016 }); risco([[252.6, 354.4], [247.6, 359.4, 1], [242.6, 366.8]], 0.0024, 0.003, 0.0036, ouro, { ponta: 0 });
  // chapas da barriga dentro da moldura, com a borda de baixo clara
  C([[247.6, 298.6], [262, 302.2, 1], [285, 308.6, 1], [300, 314.6, 1], [314, 322.2, 1], [321.4, 328], [318.4, 341, 1], [313.6, 350.4], [298, 344.8, 1], [280, 341.4, 1], [249, 339]], -0.0036, { alto: 0.0042, rel: (x, y) => 0.0024 * noise(x * 24, y * 34, 8) }); risco([[250.4, 338.6], [265, 338.8, 1], [285, 341.2, 1], [300, 345.2, 1], [314, 351, 1], [327.6, 357.4]], 0.0006, 0.0028, 0.0022); risco([[252, 304.4], [270, 308.4, 1], [286, 313.4], [276, 325, 1], [263, 333.6]], 0.0008, 0.0017, 0.0012); risco([[300, 316], [297.4, 322.4, 1], [286, 330.6]], 0.0008, 0.0016, 0.0011);
  O([[324, 326.6], [331.4, 331.6], [329.8, 342, 1], [328.2, 350.4], [329.4, 358], [325, 353.6, 1], [314.6, 349.8], [321.4, 343, 1], [324.6, 335, 1]], 0.0016, { a: 0.0056, beira: 0.0018 });
  couro.push(placaA(inteiro(fA([[320, 353], [300, 347.6, 1], [280, 343.6, 1], [258, 342, 1], [241.5, 342]]), fA([[319, 408], [280, 409], [241.5, 409]])), F(-0.0075, (x, y) => 0.003 * S01(altA(345), altA(400), y)), { alto: 0.004, rel: (x, y) => 0.003 * noise(x * 20, y * 30, 5) })); risco([[250.4, 382.6], [265, 374.6, 1], [280, 369.6, 1], [300, 366.4, 1], [308, 360.6]], -0.0038, 0.002, 0.0015); risco([[290.6, 380.4], [303, 366.4]], -0.0038, 0.002, 0.0015);
  // painel do lado da barriga, onde fica a nuvem; gancho e fio de ouro, cantoneira de baixo
  C([[331.5, 333], [343, 322, 1], [349.6, 305], [357, 315, 1], [364, 325, 1], [370, 332], [378, 345], [364, 361], [368, 374], [330, 374], [331.5, 350, 1]], -0.003, { alto: 0.0036, rel: (x, y) => 0.002 * noise(x * 24, y * 30, 6) });
  C([[331, 376], [356, 376], [363, 382, 1], [372, 386], [372, 406], [325, 406], [326.4, 390, 1]], -0.0036, { alto: 0.0036 });
  risco([[357.8, 290.8], [351.2, 294, 1], [348.6, 299.4, 1], [351.4, 304.2, 1], [357.4, 303.4]], 0.0012, 0.0034, 0.0036, ouro); risco([[351.4, 304.4], [358, 315, 1], [364, 324.6, 1], [369, 331], [372, 324.6]], 0.0008, 0.003, 0.003, ouro, { ponta: 0 }); risco([[372, 324.6], [380, 321.6, 1], [386, 312, 1], [389, 300]], 0.0008, 0.0026, 0.0024);
  O([[318.6, 373.4], [329, 375], [326, 384, 1], [324.4, 395], [334, 396, 1], [342.8, 393], [344, 398, 1], [333, 402, 1], [316.6, 404], [318.2, 389, 1]], 0.0008, { a: 0.005, beira: 0.0017 }); risco([[327.4, 386], [332.6, 391.4, 1], [340, 393]], 0.0012, 0.0018, 0.0018, ouro); risco([[329, 375.4], [345, 375.8, 1], [356, 376], [363.6, 382.4]], 0.0008, 0.0024, 0.002);
  // tira do ombro com a voluta de ouro e o gancho claro do canto
  C([[302, 106], [322, 95, 1], [340, 85.5], [359, 84], [353.5, 98, 1], [345, 110, 1], [336, 122, 1], [322, 131], [306, 129, 1]], -0.0005, { alto: 0.0045 }); risco([[359, 85.6], [352.4, 97.6, 1], [344, 110, 1], [337, 120.6, 1], [330.4, 127.8, 1], [324, 127, 1], [320.6, 121.6, 1], [323, 116.4, 1], [329, 114.2, 1], [333.4, 117.6, 1], [331, 121.8]], 0.0042, 0.0062, 0.0062, ouro, { ponta: 9 }); risco([[336, 137.4], [340, 142.6, 1], [345.4, 140.4, 1], [352, 128.6]], 0.0034, 0.0032, 0.0032, claro); risco([[342.6, 87.4], [347.4, 88, 1], [353, 91.6, 1], [349, 93.2, 1], [343.4, 89.6]], 0.0042, 0.0022, 0.0022, ouro); risco([[336, 109], [333, 102.4], [316, 110], [320.6, 119.6]], 0.0036, 0.0018, 0.0014);
  O([[287, 125.4], [292, 123.8], [297, 120.6], [299.4, 124.2, 1], [307, 122.4, 1], [318.4, 120.8], [307, 126.4, 1], [296, 129, 1], [289, 128.4]], -0.004, { a: 0.0042, beira: 0.0015 }); O([[267, 150.4], [268.8, 145.8, 1], [273.6, 143, 1], [282, 142.4], [276, 148, 1]], -0.0045, { a: 0.0036, beira: 0.0014 });
  // rebites de ouro
  const reb = [[258.4, 303.6], [266.4, 312.6], [317, 393], [347, 389], [303.4, 133.4], [357.6, 332]].flatMap(([x, y]) => fA([[x, y]]).flatMap(([X, Y]) => [1, -1].map((l) => rebite(0.0026).move(...noA(X * l, Y, 0.0018)))));
  return { couro: join(couro), ouro: join([...ouro, ...reb]), claro: join(claro) };
});
/* laterais: lâminas que dão a volta por baixo do braço, com a ponta caída. Ponto = [graus a partir da frente, y da folha] */
const fL = (L) => L.map(([g, y, c]) => [g * DEG * 0.17, altA(y), ...(c ? [1] : [])]);
const lateral = cache('oni-lateral', { TORSO, ALT_A, VA }, () => {
  const couro = [], claro = [], ouro = [], F = (dh) => sobreA(noLadoA, dh), C = (P, dh, o) => couro.push(placaA(fL(P), F(dh), { aresta: 0.0055, ...o })), risco = (P, dh, w, a, D = claro) => D.push(moldura(fL(P), F(dh), { w, a, perfil: BISEL, fechado: false, ponta: 4, passo: 0.003 }));
  C([[64, 206], [116, 206], [120, 264], [60, 264]], -0.005, {});
  C([[50, 306], [128, 298], [128, 378], [50, 378]], -0.0045, { rel: (x, y) => 0.002 * noise(x * 22, y * 30, 2) });
  C([[50, 260], [128, 260], [128, 308], [112, 302, 1], [97, 299, 1], [85, 303], [81, 324, 1], [76, 338], [67, 338.6, 1], [59, 330, 1], [50, 318]], 0.0004, { alto: 0.0042, rel: (x, y) => 0.0026 * S01(altA(270), altA(330), y) });
  risco([[52, 319.6], [59, 330, 1], [67, 338.4, 1], [76, 338], [81, 324, 1], [85, 303], [97, 299, 1], [112, 302, 1], [127, 307.6]], 0.0048, 0.003, 0.0026, ouro); risco([[56, 311], [66, 319, 1], [75, 328]], 0.0052, 0.0018, 0.0014); risco([[52, 284], [84, 282, 1], [126, 284]], 0.0044, 0.002, 0.0015);
  C([[82.6, 343], [128, 337], [128, 366], [82, 371], [80.6, 376]], -0.0006, { alto: 0.0036 }); risco([[84, 368.6], [104, 366, 1], [127, 363.4]], 0.0032, 0.0022, 0.0018); risco([[82.4, 344], [80.8, 374]], 0.003, 0.002, 0.0016);
  C([[53, 381], [58, 378.6, 1], [90, 379.4], [128, 380], [128, 408], [55, 408], [52.6, 392, 1]], -0.0006, { alto: 0.0036 }); risco([[55, 403], [52.8, 392, 1], [54, 382, 1], [60, 379.6, 1], [84, 380]], 0.0032, 0.0024, 0.002);
  const reb = [[87, 360, 0.0034], [56.6, 392, 0.0034], [104, 392, 0.0034], [90, 320, 0.003], [116, 318, 0.003]].map(([g, y, h]) => { const [p] = fL([[g, y]]); return rebite(0.0028).move(...noLadoA(p[0], p[1], h)); });
  return Object.fromEntries(Object.entries({ couro, ouro: [...ouro, ...reb], claro }).map(([k, L]) => [k, join([join(L), espelha(join(L))])]));
});
/* costas: coluna de placas, escápulas, painéis das nuvens, lâminas pontudas, abas do ombro com friso de ouro */
const dorsoA = cache('oni-dorso-armadura', { TORSO, ALT_A, VA }, () => {
  const couro = [], ouro = [], claro = [], F = (dh, inc) => sobreA(noCs, dh, inc), cada = (P, f) => espelhoA(fB(P)).forEach(f), C = (P, dh, o = {}, inc) => cada(P, (q) => couro.push(placaA(q, F(dh, inc), o))), O = (P, dh, o) => cada(P, (q) => ouro.push(joia(q, F(dh), o)));
  const risco = (P, dh, w = 0.0024, a = 0.0019, D = claro, o = {}) => cada(P, (q) => D.push(moldura(q, F(dh), { w, a, perfil: BISEL, fechado: false, ponta: 4, passo: 0.0028, ...o }))), cai = (y0, y1, k = 0.004) => (x, y) => k * S01(altA(y0), altA(y1), y);
  // painéis das nuvens e faixas ao lado da coluna
  C([[1034, 211], [1050, 208.4], [1058, 202, 1], [1072, 195, 1], [1082, 185], [1101.4, 176], [1103.4, 205, 1], [1108, 245, 1], [1118, 286], [1110, 308, 1], [1099, 326], [1085, 312, 1], [1065, 302, 1], [1040, 292.6], [1034, 258]], -0.001, { alto: 0.0036, rel: (x, y) => 0.0016 * noise(x * 22, y * 26, 4) });
  C([[1008, 208], [1036, 208], [1037, 258], [1047, 266, 1], [1054.4, 278.4], [1040, 272.4, 1], [1026, 267.4, 1], [1008, 262]], 0.0004, { alto: 0.0032 }, cai(210, 268, 0.003)); C([[1008, 270], [1034, 276], [1038, 300], [1039, 321.6], [1025, 316, 1], [1008, 311]], 0, { alto: 0.0032 }, cai(272, 316, 0.003)); C([[1008, 320], [1031, 326], [1031, 352], [1021, 359], [1008, 361]], -0.0006, { alto: 0.0032 }, cai(322, 358, 0.003)); C([[1008, 370], [1030, 376], [1031, 408], [1008, 408]], -0.001, { alto: 0.0032 });
  risco([[1014, 261.4], [1026, 266.6, 1], [1040, 271.4, 1], [1053.4, 277.4]], 0.0058); risco([[1014, 311], [1025, 315.2, 1], [1038.4, 320.8]], 0.0054); risco([[1034.6, 213], [1034.6, 257], [1046, 265.6, 1], [1053, 275.6]], 0.0022, 0.002, 0.0016);
  // escápulas e faixa de cima
  C([[1016, 157], [1042, 158], [1052, 146.4], [1086, 134.4], [1084, 160, 1], [1082, 185], [1071.5, 195, 1], [1057.5, 201], [1049, 209.6], [1034, 205, 1], [1016, 201]], 0.0022, { alto: 0.0044, rel: (x, y) => 0.002 * noise(x * 24, y * 30, 7) }, cai(150, 206, 0.0026)); risco([[1016.6, 199.4], [1034, 203.6, 1], [1048.6, 207.8], [1057, 199.8], [1071, 193.8, 1], [1081, 184.4], [1083, 160, 1], [1085, 137]], 0.0072); risco([[1019, 163], [1031, 163.4], [1036.4, 178, 1], [1036.8, 196]], 0.0062, 0.002, 0.0016); risco([[1053, 147.6], [1070, 141.6, 1], [1084.6, 135.8]], 0.0054, 0.0026, 0.0022, ouro); risco([[1048, 152], [1044, 161, 1], [1038, 165.4]], 0.0062, 0.0018, 0.0014);
  C([[1010, 107], [1031, 126], [1037, 131], [1051, 131], [1043.4, 147], [1036, 154], [1010, 153]], 0.0006, { alto: 0.0034 });
  C([[1073, 109], [1077, 106.4, 1], [1097, 117.6], [1090.6, 127], [1076, 119]], 0.001, { alto: 0.003 }); risco([[1077, 107.4], [1074.4, 113, 1], [1077, 118.6], [1090.4, 126], [1096, 118]], 0.0036, 0.002, 0.0016);
  // coluna: cada placa monta na de baixo, com um fio claro na beira e outro por dentro
  for (const [w, y0, y1, r] of [[34.5, 111, 149], [35, 158, 203, 191], [33, 209, 260.6, 250], [33, 269, 310.6, 300], [33.4, 319, 361, 350.6], [33, 367, 408]]) {
    const x = (d) => 979.5 + d, M = F(0.0036, cai(y0, y1, 0.005)), P = fB([[x(-w), y0], [x(w), y0], [x(w), y1 - 2.4], [x(w - 2.4), y1], [x(2.4 - w), y1], [x(-w), y1 - 2.4]]);
    couro.push(placaA(P, M, { alto: 0.0044, bisel: 0.0032, rel: (a, b) => 0.0012 * noise(a * 34, b * 34, y0) }));
    for (const [k, l, e] of [[1.1, 0.0026, 0.0022], [6.4, 0.0018, 0.0014]]) claro.push(moldura(fB([[x(-w + k), y0 + 3], [x(-w + k), y1 - k], [x(w - k), y1 - k], [x(w - k), y0 + 3]]), (a, b, h) => M(a, b, h + (k > 3 ? 0.0044 : 0.0026)), { w: l, a: e, perfil: BISEL, fechado: false, ponta: 5, passo: 0.003 }));
    if (r) ouro.push(...[1, -1].map((l) => rebite(0.0025).move(...M((w - 5.6) * LA * l, altA(r), 0.0042))));
  }
  // barra de ouro das costas, com as pontas viradas para cima e as chamas dos cantos
  ouro.push(moldura(meiaA(fB([[1049, 130.6], [1044, 144.6, 1], [1037, 152.8], [1031, 153], [979.5, 153]])), F(0.0094), { w: 0.0074, a: 0.0062, e: 0.008, perfil: DUPLO, fechado: false, passo: 0.004 })); O([[1018.6, 136.6], [1023, 141.4, 1], [1029, 146, 1], [1037, 149.6], [1030, 151.4, 1], [1024.6, 148, 1]], 0.0088, { a: 0.005, beira: 0.0015 }); O([[1031.6, 143.8], [1036.4, 141.6, 1], [1041.4, 135.6], [1042.4, 141.6, 1], [1039, 147, 1], [1034.6, 147.4]], 0.0088, { a: 0.005, beira: 0.0015 });
  claro.push(moldura(meiaA(fB([[1014.6, 109.6], [1000, 108.4, 1], [979.5, 108.2]])), F(0.006), { w: 0.003, a: 0.0024, perfil: BISEL, fechado: false }));
  // abas que descem do ombro
  C([[1015, 107], [1018, 97.4], [1036, 91.4, 1], [1055, 83.4], [1065, 86.6], [1079, 98.6], [1064.6, 114, 1], [1050, 123, 1], [1038, 128.4], [1030.4, 125]], 0.0084, { alto: 0.0044, bisel: 0.0036, esp: 0.007, rel: (x, y) => 0.0018 * noise(x * 30, y * 30, 9) }); cada([[1080.4, 97.6], [1065.4, 114.2, 1], [1050.6, 123.8, 1], [1038, 129.4], [1029.4, 125.4]], (q) => ouro.push(moldura(q, F(0.0112), { w: 0.0078, a: 0.0064, e: 0.008, perfil: DUPLO, fechado: false, passo: 0.003 })));
  risco([[1030, 124.6], [1015.6, 107], [1019, 98], [1036, 92, 1], [1054, 84.6]], 0.0118, 0.0026, 0.0022); risco([[1046.4, 93], [1060.4, 104.4], [1049, 113.6]], 0.0128, 0.0022, 0.0018, ouro); risco([[1034, 118.6], [1039.6, 121.6, 1], [1047, 115.4]], 0.0128, 0.0022, 0.0018, ouro);
  // lâminas pontudas da cintura, painel de baixo e barra
  C([[1036.6, 291.6], [1062, 299, 1], [1085, 310.6, 1], [1100.6, 325], [1098, 341, 1], [1095.6, 355.4], [1080, 348.6, 1], [1062, 339.6, 1], [1040.6, 323.6]], 0.0024, { alto: 0.0042 }, cai(300, 346, 0.002)); risco([[1037.4, 292.8], [1062, 300.2, 1], [1085, 311.8, 1], [1100, 325.4]], 0.006, 0.003, 0.0026, ouro); risco([[1040, 295.6], [1047, 300, 1], [1057, 314, 1], [1070, 325, 1], [1082, 332.4, 1], [1093, 341]], 0.0068, 0.0026, 0.0022, ouro); risco([[1045, 316.4], [1057, 320.6, 1], [1070, 325]], 0.0068, 0.0018, 0.0014); risco([[1041.4, 323.4], [1062, 338.8, 1], [1080, 347.8, 1], [1095, 354.6], [1097.4, 340.6, 1], [1099.8, 326.6]], 0.0066, 0.0026, 0.0022);
  C([[1032.6, 329], [1044, 325.6], [1062, 339, 1], [1081, 350, 1], [1096, 357], [1094, 372, 1], [1091, 390], [1055, 393], [1033.4, 384], [1032.4, 369]], -0.0014, { alto: 0.0036 }); risco([[1044, 328.6], [1034, 330.4], [1033.8, 368.4], [1043.6, 371]], 0.0018, 0.0022, 0.0018); C([[1030.6, 377], [1052, 381, 1], [1076, 389, 1], [1092, 399], [1092, 408], [1030.6, 408]], 0.0004, { alto: 0.0036 }); risco([[1032, 378.4], [1052, 382, 1], [1076, 390, 1], [1090, 399.6]], 0.0038);
  risco([[1101.4, 162], [1103, 205, 1], [1107.8, 245, 1], [1117.6, 286], [1109.6, 308, 1], [1099, 325]], 0.0022, 0.003, 0.0028, ouro);
  return { couro: join(couro), ouro: join(ouro), claro: join(claro) };
});
/* cinta de couro com beira de ouro, logo acima das cordas */
const cintaA = cache('oni-cinta-armadura', { TORSO, VA }, () => {
  const G = (pf) => gridSurface(180, pf.length - 1, (i, j) => { const a = i / 180 * TAU; return noLadoA(a * 0.17, pf[j][0], pf[j][1] + (0.015 * Math.sin(a) ** 2 + (Math.cos(a) < 0 ? 0.004 : 0) * Math.cos(a) ** 2) * S01(1.386, 1.412, pf[j][0]) * (pf[j][1] > 0.005 ? 1 : 0)); }, { wrapU: true });
  return { couro: G([[1.386, 0.002], [1.386, 0.0105], [1.3875, 0.012], [1.392, 0.0112], [1.4, 0.0112], [1.41, 0.0112]]).shade(40), ouro: join([G([[1.4085, 0.002], [1.4085, 0.012], [1.4095, 0.0152], [1.4115, 0.0142], [1.4135, 0.0136], [1.4158, 0.0152], [1.4176, 0.0158], [1.419, 0.0142], [1.4194, 0.011], [1.4194, 0.001]]).mask('fio', (v) => [0.03, 0.5, 1, 0.5, 0.45, 0.9, 1, 1, 0.6, 0.1][Math.floor(v.i / 180)]), G([[1.3925, 0.0108], [1.3932, 0.0128], [1.3946, 0.0128], [1.3953, 0.0108]]).mask('fio', (v) => [0.3, 1, 1, 0.3][Math.floor(v.i / 180)])]).shade(50) };
});
/* gola alta e guarda do pescoço: anéis em volta do pescoço, abertos na frente. p = ângulo × raio, q = altura */
const anelA = (a, ax, zf, zb) => { const c = Math.cos(a), s = Math.sin(a), g = (v) => Math.sign(v) * Math.abs(v) ** 0.9; return [ax * g(s), 0.03 + (c > 0 ? zf - 0.03 : 0.03 - zb) * g(c)]; }, grausA = (a) => { const g = Math.abs(((a + Math.PI) % TAU + TAU) % TAU - Math.PI) / DEG; return g; };
const GOLA_T = [[0, 1.78], [24, 1.785], [45, 1.798], [75, 1.816], [110, 1.833], [150, 1.844], [180, 1.846]], GOLA_B = [[0, 1.742], [24, 1.744], [60, 1.76], [90, 1.771], [135, 1.778], [180, 1.78]], PG = 24 * DEG * 0.1;
const noGola = sup((p, q) => { const a = p / 0.1, g = grausA(a), T = lerTab(GOLA_T, g)[0], B = lerTab(GOLA_B, g)[0], t = (T + q - B) / (T - B), [x, z] = anelA(a, lerp(0.09, 0.104, t), lerp(0.15, 0.164, t), lerp(-0.094, -0.108, t)); return [x, T + q, z]; });
const altoGola = (p) => { const g = grausA(p / 0.1); return lerTab(GOLA_T, g)[0] - lerTab(GOLA_B, g)[0]; };
const TRIPLO = [[0, -1], [0, 0.6], [0.05, 0.95], [0.14, 0.95], [0.24, 0.5], [0.4, 0.5], [0.48, 0.9], [0.58, 0.9], [0.66, 0.2], [0.78, 0.2], [0.86, 0.8], [0.94, 0.8], [1, 0.3], [1, -0.6]];
const gola = cache('oni-gola-armadura', { GOLA_T, GOLA_B, VA }, () => {
  const P1 = TAU * 0.1 - PG, G = (nu, nv, f) => gridSurface(nu, nv, (i, j) => { const p = lerp(PG, P1, i / nu); return f(p, j / nv, altoGola(p)); }), borda = (v) => 1 + 1000 * v;
  const fora = G(120, 8, (p, t, H) => noGola(p, -H * (1 - t), 0)).mask('beira', () => borda(0.02)), forro = G(100, 6, (p, t, H) => noGola(p, -H * (1 - t) * 0.36, -0.0062)).flip(), dentro = G(100, 5, (p, t, H) => noGola(p, -H * (0.34 + 0.76 * (1 - t)), -0.0058)).flip(), w = 0.0088, m = w / 2;
  const C = []; for (let i = 0; i <= 40; i++) C.push([lerp(PG + m, P1 - m, i / 40), -m, 1]); C[0] = [PG + m, -m]; C[40] = [P1 - m, -m];
  const ouro = [moldura([[PG + m, -altoGola(PG) - 0.001], ...C, [P1 - m, -altoGola(P1) - 0.001]], (p, q, h) => noGola(p, q, h - 0.001), { w, a: 0.0052, e: 0.007, perfil: TRIPLO, fechado: false, passo: 0.003 })], claro = [], par = (L, f) => { f(L); f(L.map(([p, q, c]) => [TAU * 0.1 - p, q, ...(c ? [1] : [])]).reverse()); }, M = (h) => (p, q, x) => noGola(p, q, x + h);
  // chama da ponta, fios claros do painel e as duas tiras de ouro do lado
  par([[PG + 0.0125, -0.0128], [PG + 0.0165, -0.0142, 1], [PG + 0.0235, -0.0126], [PG + 0.0195, -0.018, 1], [PG + 0.0125, -0.0262], [PG + 0.0165, -0.018, 1]], (q) => ouro.push(joia(q, M(0), { a: 0.0036, beira: 0.0014 })));
  par([[PG + 0.012, -0.0112], [PG + 0.03, -0.0116, 1], [PG + 0.052, -0.0116], [PG + 0.0535, -0.018, 1], [PG + 0.05, -0.027], [PG + 0.032, -0.0268, 1], [PG + 0.013, -0.029]], (q) => claro.push(moldura(q, M(0), { w: 0.002, a: 0.0015, perfil: BISEL, fechado: false, ponta: 4 })));
  for (const L of [[[PG + 0.061, -0.009], [PG + 0.0625, -0.02, 1], [PG + 0.058, -0.033]], [[PG + 0.066, -0.009], [PG + 0.0645, -0.02, 1], [PG + 0.0705, -0.036]], [[PG + 0.056, -0.031], [PG + 0.064, -0.0345, 1], [PG + 0.0735, -0.0385]]]) par(L, (q) => ouro.push(moldura(q, M(0), { w: 0.0036, a: 0.0032, perfil: BISEL, fechado: false, ponta: 5 })));
  return { couro: join([fora, dentro.mask('beira', () => borda(0.02))]).shade(50), forro: forro.shade(50), ouro: join(ouro), claro: join(claro) };
});
const GUA_T = [[0, 1.749], [24, 1.751], [60, 1.771], [90, 1.786], [135, 1.797], [180, 1.801]], GUA_B = [[0, 1.7135], [20, 1.716], [40, 1.733], [65, 1.756], [90, 1.771], [120, 1.773], [150, 1.769], [180, 1.766]];
const guardaP = (a, t) => { const g = grausA(a), k = S01(85, 135, g), [x, z] = anelA(a, lerp(0.134 - 0.024 * k, 0.095, t), lerp(0.177, 0.157, t), lerp(-0.127, -0.111, t)); return [x, lerp(lerTab(GUA_B, g)[0], lerTab(GUA_T, g)[0], t), z]; };
const noGuarda = sup((p, q) => guardaP(p / 0.12, q / 0.04));
// a mesma guarda pelos pontos do quadro de frente
const naGuarda = sup((x, Y) => { let t = 0.5, a = 0; for (let k = 0; k < 9; k++) { a = Math.asin(clamp(Math.abs(x) / lerp(0.134, 0.095, t), 0, 0.998) ** (1 / 0.9)); const g = a / DEG, b = lerTab(GUA_B, g)[0]; t = clamp((Y - b) / (lerTab(GUA_T, g)[0] - b), -1.4, 1.3); } return guardaP(a * (Math.sign(x) || 1), t); });
const guarda = cache('oni-guarda-pescoco', { GUA_T, GUA_B, ALT_A, VA }, () => {
  const couro = [], ouro = [], claro = [], lilas = [], gr = (L) => L.map(([g, t, c]) => [g * DEG * 0.12, t * 0.04, ...(c ? [1] : [])]), dois = (P, f) => { f(P); f(P.map(([p, q, c]) => [-p, q, ...(c ? [1] : [])]).reverse()); }, M = (h) => (p, q, x) => noGuarda(p, q, x + h), F = (h) => (x, y, q) => naGuarda(x, y, q + h);
  couro.push(gridSurface(150, 5, (i, j) => noGuarda(i / 150 * TAU * 0.12, lerp(0.0015, 0.0415, j / 5), -0.0016), { wrapU: true }).mask('beira', () => 12)); couro.push(gridSurface(150, 1, (i, j) => noGuarda(i / 150 * TAU * 0.12, 0.0015, j ? -0.0016 : -0.008), { wrapU: true }).mask('beira', (v) => (v.i < 150 ? 8 : 1)));
  // frente: faixa clara, faixa preta e as placas dos lados, que passam por cima
  lilas.push(placaA(inteiro(fA([[272, 88.4], [255, 92.4, 1], [241.5, 93.8]]), fA([[271, 99], [255, 101.6, 1], [241.5, 102.4]])), F(-0.0004), { alto: 0.003, aresta: 0.004, liso: true })); couro.push(placaA(inteiro(fA([[272, 99.6], [255, 102.2, 1], [241.5, 103]]), fA([[270.6, 114], [255, 117, 1], [241.5, 117.8]])), F(-0.0004), { alto: 0.0036, liso: true }));
  dois(gr([[26, 0.97], [60, 0.98, 1], [104, 0.98], [104, 0.02], [60, 0.02, 1], [31, 0.02]]), (q) => couro.push(placaA(q, M(0.0012), { alto: 0.004, rel: (p, y) => 0.0016 * noise(p * 30, y * 40, 5) }))); dois(gr([[27.4, 0.92], [32, 0.07], [60, 0.06, 1], [103, 0.06]]), (q) => claro.push(moldura(q, M(0.0044), { w: 0.003, a: 0.0024, perfil: BISEL, fechado: false, ponta: 3 }))); dois(gr([[38, 0.86], [50, 0.8, 1], [66, 0.84]]), (q) => claro.push(moldura(q, M(0.005), { w: 0.0022, a: 0.0016, perfil: BISEL, fechado: false, ponta: 4 })));
  couro.push(placaA(gr([[107, 0.98], [140, 0.99, 1], [180, 1], [220, 0.99, 1], [253, 0.98], [253, 0.02], [220, 0.02, 1], [180, 0.02], [140, 0.02, 1], [107, 0.02]]), M(0.0004), { alto: 0.0036, aresta: 0.006 })); ouro.push(moldura(gr([[100, 0.97], [140, 1, 1], [180, 1.03], [220, 1, 1], [260, 0.97]]), M(0.0014), { w: 0.0056, a: 0.0046, perfil: DUPLO, fechado: false, ponta: 8 })); claro.push(moldura(gr([[108, 0.08], [140, 0.08, 1], [180, 0.08], [220, 0.08, 1], [252, 0.08]]), M(0.0036), { w: 0.003, a: 0.0024, perfil: BISEL, fechado: false, ponta: 3 }), moldura(gr([[108, 0.46], [140, 0.46, 1], [180, 0.46], [220, 0.46, 1], [252, 0.46]]), M(0.0036), { w: 0.0022, a: 0.0018, perfil: BISEL, fechado: false, ponta: 3 }));
  claro.push(moldura(meiaA(fA([[270, 113.4], [255, 116.4, 1], [241.5, 117.2]])), F(0.0028), { w: 0.0024, a: 0.0022, perfil: BISEL, fechado: false, ponta: 3 }));
  for (const q of espelhoA(fA([[270.4, 111], [273.6, 103, 1], [282.6, 93.8, 1], [294, 83], [287, 95, 1], [280, 105, 1], [274.6, 113]]))) lilas.push(placaA(q, F(0.0032), { alto: 0.0036, bisel: 0.0028, aresta: 0.0034 }));
  // V de ouro com a chama de cada lado e a estrela do meio
  ouro.push(moldura(meiaA(fA([[272, 124.4], [255, 132.6, 1], [241.5, 137.8]])), F(0.001), { w: 0.0082, a: 0.007, e: 0.007, perfil: DUPLO, fechado: false, passo: 0.003 }));
  for (const q of espelhoA(fA([[269, 124], [270.8, 115.4, 1], [276.8, 107.4, 1], [285, 98], [286, 104.4, 1], [289, 111, 1], [285, 118.6, 1], [278, 125.4, 1], [271.4, 129]]))) ouro.push(joia(q, F(0.0018), { a: 0.0086, beira: 0.0021, crista: 0.0022 }));
  ouro.push(joia(fA([[241.5, 121], [243.7, 128.4], [248, 123.4], [246.8, 131, 1], [251, 135], [241.5, 143], [232, 135], [236.2, 131, 1], [235, 123.4], [239.3, 128.4]]), F(0.0036), { a: 0.0074, beira: 0.0017, crista: 0.002 }));
  return { couro: join(couro), lilas: join(lilas), ouro: join(ouro), claro: join(claro) };
});
/* medalhão dos três redemoinhos na frente do ombro, com cordão trançado, conta de ouro e borla; e o cordão que passa por cima do ombro */
const MED = { c: [0.188, 1.697, 0.126], n: [0.45, 0.06, 0.89], r: 0.0335 };
const medalha = cache('oni-medalha-ombro', { MED, VA }, () => {
  const Z = vn(MED.n), X = vn(vx([0, 1, 0], Z)), Y = vx(Z, X), R = MED.r, em = (x, y, h) => va(MED.c, va(va(vm(X, x), vm(Y, y)), vm(Z, h))), mapaT = beiraDe(RL.armTomoe, 1), ft = reliefAt(mapaT, 'beira'), perfil = (d) => 0.55 * S01(0, 0.022, d) + 0.45 * S01(0.008, 0.03, d) * S01(0.085, 0.05, d) + 0.12 * S01(0.08, 0.17, d), giro = (pf) => gridSurface(72, pf.length - 1, (i, j) => { const a = i / 72 * TAU; return em(Math.cos(a) * pf[j][0] * R, Math.sin(a) * pf[j][0] * R, pf[j][1]); }, { wrapU: true });
  const aro = [[0.8, -0.004], [1, -0.004], [1.01, 0.002], [1, 0.0062], [0.97, 0.0076], [0.94, 0.0066], [0.925, 0.0046], [0.9, 0.0044], [0.885, 0.0062], [0.86, 0.0066], [0.84, 0.005], [0.83, 0.002]], fr = [0.05, 0.1, 0.4, 0.9, 1, 0.7, 0.25, 0.25, 0.9, 1, 0.5, 0.1];
  const q = [0.1925, 1.662, 0.137], conta = [0.21, 1.617, 0.139], b = [0.2125, 1.603, 0.139];
  return {
    couro: giro([[0.86, 0.0016], [0.6, 0.0024], [0.3, 0.0028], [0.01, 0.003]]).mask('beira', () => 14).shade(40), aro: giro(aro).mask('fio', (v) => fr[Math.floor(v.i / 72)]).shade(50),
    ouro: relief(RL.armTomoe, { at: (x, y, h) => [x, y, h + (x + y) * 1e-6], step: 1 }).mask('fio', (v) => { const d = ft(v.x, v.y); return clamp(S01(0.004, 0.018, d) * S01(0.062, 0.036, d) + 0.42 * S01(0.03, 0.07, d), 0.04, 1); }).warp((v) => em(v.x * R * 0.98, v.y * R * 0.98, 0.0016 + 0.0042 * perfil(ft(v.x, v.y)))).shade(60),
    conta: join([sphere(0.0155, { seg: 6 }).scale(1, 0.86, 1).move(...conta), torus(0.0085, 0.0024, { segments: 28, sides: 8 }).move(conta[0], conta[1] + 0.0128, conta[2]), torus(0.0085, 0.0024, { segments: 28, sides: 8 }).move(conta[0], conta[1] - 0.0128, conta[2]), torus(0.0152, 0.0012, { segments: 34, sides: 7 }).move(...conta)]),
    corda: join([tranca([q, [0.199, 1.647, 0.1405], [0.2065, 1.632, 0.14]], { r: 0.0118 }), borla({ alto: 0.107, topo: 0.0152, base: 0.028, no: 0.0142, seed: 21, fios: 24, aneis: 2 }).move(...b),
      tranca([[0.112, 1.797, -0.09], [0.121, 1.812, -0.045], [0.131, 1.812, 0.005], [0.146, 1.796, 0.05], [0.163, 1.773, 0.088], [0.176, 1.746, 0.112], [0.186, 1.72, 0.122]], { r: 0.0104 }),
      corda([[0.139, 1.796, 0.052], [0.142, 1.812, 0.052], [0.153, 1.824, 0.05], [0.164, 1.82, 0.052], [0.161, 1.805, 0.062], [0.15, 1.79, 0.07]], { r: 0.0068, pernas: 2, ponta: true }),
      ...[0, 1].map((k) => corda(Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU, u = vn([0.42, -0.62, 0.66]), v1 = vn(vx(u, [0, 0, 1])), v2 = vx(u, v1), c = va([0.169, 1.763, 0.099], vm(u, k * 0.0115)); return va(c, va(vm(v1, Math.cos(a) * 0.0142), vm(v2, Math.sin(a) * 0.0142))); }), { r: 0.0068, pernas: 2, fechada: true })),
      corda([[0.17, 1.764, 0.113], [0.182, 1.776, 0.108], [0.196, 1.773, 0.102], [0.199, 1.758, 0.106], [0.188, 1.746, 0.117], [0.176, 1.748, 0.121]], { r: 0.0066, pernas: 2, ponta: true })]),
  };
});
/* nuvens vermelhas: relevo e pintura da folha, no lugar exato do desenho */
const nuvemA = (nome, M, alto = 1.5) => { const R = RL[nome], f = reliefAt(R, 'tom'), D = beiraDe(R, 1.32), fb = reliefAt(D, 'beira'); return relief(R, { at: (x, y, h) => [x, y, h], step: 2 }).mask('tom', (v) => f(v.x, v.y)).mask('beira', (v) => 1 + fb(v.x, v.y)).warp((v) => M(v.x * LA, altA(-v.y), (alto * (0.85 * S01(0, 1.7, fb(v.x, v.y)) + 0.35 * v.z) - 0.2) / 1000)).shade(50); };
const cordaoTira = cache('oni-cordao-tira', { TORSO, ALT_A, VA }, () => corda([[364, 94], [357, 110], [348, 124], [338, 132.6], [326, 133.4], [314, 130]].map(([x, y]) => { const [[X, Y]] = fA([[x, y]]); return noA(X, Y, 0.0065); }), { r: 0.0062, pernas: 2, ponta: true }));
const nuvensA = cache('oni-nuvens-armadura', { TORSO, ALT_A, VA }, () => {
  const LB = distL(fA([[251.5, 226], [254, 234], [262, 240], [280, 246.5], [298, 253], [318, 261], [335, 268], [351, 273]])), peito = (x, y, h) => noA(x, y, h + 0.0046 + 0.0074 * S01(0, 0.021, LB(Math.abs(x), y))), ventre = sobreA(noA, 0.0006), tras = sobreA(noCs, 0.0026), baixo = sobreA(noCs, 0.0022), L = [nuvemA('armPE', peito), nuvemA('armPD', peito), nuvemA('armVE', ventre), nuvemA('armVD', ventre)];
  for (const [n, M] of [['armCA', tras], ['armCB', tras], ['armCC', tras], ['armCD', baixo]]) { const m = nuvemA(n, M); L.push(m, espelha(m)); }
  return join(L);
});
function armadura() {
  const m = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, pares(v)])), md = m(medalha);
  add('Peitoral', peitoral.couro, MT.couroA); add('Laterais da armadura', lateral.couro, MT.couroA); add('Costas da armadura', dorsoA.couro, MT.couroA); add('Cinta da armadura', cintaA.couro, MT.couroA);
  add('Ouro do peitoral', peitoral.ouro, MT.ouroA); add('Ouro das costas', join([dorsoA.ouro, lateral.ouro, cintaA.ouro]), MT.ouroA); add('Arestas claras da armadura', join([peitoral.claro, lateral.claro, dorsoA.claro, gola.claro, guarda.claro]), MT.claroA);
  add('Gola', gola.couro, MT.couroA); add('Forro da gola', gola.forro, MT.forroA); add('Guarda do pescoço', guarda.couro, MT.couroA); add('Faixa da guarda', guarda.lilas, MT.faixaA); add('Ouro da gola', join([gola.ouro, guarda.ouro]), MT.ouroA);
  add('Nuvens da armadura', nuvensA, MT.nuvemA); add('Medalhões', md.couro, MT.couroA); add('Aros dos medalhões', join([md.aro, md.conta]), MT.ouroA); add('Redemoinhos dos medalhões', md.ouro, MT.ouroA); add('Cordões e borlas dos ombros', join([md.corda, pares(cordaoTira)]), MT.corda);
}
