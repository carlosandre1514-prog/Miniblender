/* ---------- tronco: quimono, gola, couraça, colar de contas, pano rasgado ---------- */
// pontos lidos no quadro de frente ampliado (centro do corpo em 682; 1470 pontos = 1 m)
const F1 = (x, y) => [(x / 4.4 - 155) / 334, (690 - y / 4.4) / 334];
const doF1 = (L) => L.map(([x, y, c]) => [...F1(x, y), ...(c ? [1] : [])]);
// altura: meia largura, frente e costas do tronco vestido
const TRONCO = [[1.2, 0.152, 0.16, -0.058], [1.28, 0.146, 0.174, -0.06], [1.36, 0.143, 0.191, -0.066], [1.4, 0.145, 0.207, -0.073], [1.44, 0.15, 0.219, -0.084], [1.52, 0.169, 0.229, -0.106], [1.6, 0.19, 0.212, -0.119], [1.66, 0.2, 0.177, -0.124], [1.71, 0.186, 0.131, -0.121], [1.75, 0.132, 0.096, -0.105], [1.79, 0.092, 0.076, -0.082], [1.82, 0.08, 0.07, -0.068]];
const dobra = (x, y, z = 0) => { const n = noise(x, y, z); return (1 - Math.abs(n)) ** 3; };
const noTronco = (a, y, h = 0) => { const [w, f, b] = lerTab(TRONCO, y), n = 2.5, zc = (f + b) / 2 - 0.01, c = Math.cos(a), s = Math.sin(a), g = (v) => Math.sign(v) * Math.abs(v) ** (2 / n), dz = c > 0 ? f - zc : zc - b, p = [w * g(s), y, zc + dz * g(c)], q = vn([Math.sign(s) * Math.abs(s) ** (2 - 2 / n) / w, 0, Math.sign(c) * Math.abs(c) ** (2 - 2 / n) / dz]); return va(p, vm(q, h)); };
const quimono = cache('oni-quimono', TRONCO, () => gridSurface(168, 84, (i, j) => { const a = i / 168 * TAU, y = 1.21 + 0.6 * j / 84, tras = S01(0.2, -0.6, Math.cos(a)); const f = 0.007 * dobra(Math.sin(a) * 2.6 + y * 5, y * 7 - Math.abs(a - Math.PI) * 0.8, Math.cos(a) * 2) + tras * 0.008 * dobra(a * 3.2 + (y - 1.5) * 6, y * 3.2, 4) - 0.004; return noTronco(a, y, f * S01(1.79, 1.72, y)); }, { wrapU: true }));
// gola cruzada: duas faixas acolchoadas que saem da nuca, descem pela frente e se cruzam no peito
const gola = cache('oni-gola', TRONCO, () => {
  const faz = (l, sobe) => { const L = [[0, 1.838, -0.082], [0.062, 1.84, -0.058], [0.094, 1.822, -0.005], [0.094, 1.79, 0.05], [0.07, 1.752, 0.1], [0.036, 1.712, 0.136], [-0.006, 1.672, 0.158]].map(([x, y, z]) => [x * l, y, z + sobe]); const P = curve(L); return gridSurface(20, 70, (i, j) => { const t = j / 70, p = P.at(t), T = vn(P.tangent(t)), fora = vn([p[0], 0, p[2] + 0.01]), B = vn(vx(T, fora)), O = vx(B, T), a = i / 20 * TAU, w = 0.026 + 0.004 * Math.sin(t * 9), e = 0.0095 * (1 + 0.25 * Math.sin(t * 23 + a * 2)), g = (v, k) => Math.sign(v) * Math.abs(v) ** k; return va(p, va(vm(B, g(Math.cos(a), 0.7) * w), vm(O, g(Math.sin(a), 0.8) * e))); }, { wrapU: true, flip: l > 0 }); };
  return join([faz(1, 0), faz(-1, 0.012), faz(1, 0).scale(1.12, 1, 1.14).move(0, -0.02, -0.008)]);
});
/* couraça: superfície da frente com o volume do peito; M(x, y, altura) */
const frenteC = (x, y) => { const [w, f, b] = lerTab(TRONCO, y), W = w + 0.012, zc = (f + b) / 2 - 0.01, D = f - zc + 0.016; const p = 0.013 * Math.exp(-(((Math.abs(x) - 0.066) / 0.052) ** 2) - ((y - 1.536) / 0.052) ** 2) - 0.007 * Math.exp(-((x / 0.012) ** 2)) * S01(1.45, 1.5, y) + 0.006 * Math.exp(-(((Math.abs(x) - 0.045) / 0.03) ** 2) - ((y - 1.4) / 0.05) ** 2); return zc + D * (1 - Math.min(0.985, Math.abs(x) / W) ** 2.5) ** (1 / 2.5) + p; };
const noPeito = (x, y, h = 0) => { const e = 0.004, z = frenteC(x, y), n = vn([-(frenteC(x + e, y) - frenteC(x - e, y)) / (2 * e), -(frenteC(x, y + e) - frenteC(x, y - e)) / (2 * e), 1]); return [x + n[0] * h, y + n[1] * h, z + n[2] * h]; };
const couraca = cache('oni-couraca', TRONCO, () => {
  const L = [], sobre = (dh) => (x, y, h) => noPeito(x, y, h + dh), par = (P, M, o) => { L.push(chapa(P, M, o), chapa(outroLado(P), M, { ...o, rel: o.rel && ((x, y, d) => o.rel(-x, y, d)) })); };
  // casco de fundo, do decote ao cinto
  const D1 = doF1([[683, 628], [640, 602, 1], [600, 584, 1], [562, 574], [520, 556, 1], [480, 530, 1], [446, 500, 1], [424, 468]]), lat = doF1([[424, 468], [448, 560, 1], [470, 640, 1], [486, 700, 1], [478, 780, 1], [462, 860, 1], [452, 930, 1], [452, 1010]]);
  const fundo = [...D1, ...lat.slice(1), ...outroLado(lat).slice(0), ...outroLado(D1).slice(1, -1)];
  L.push(chapa(fundo, sobre(0), { w: 0.0075, a: 0.0062, bisel: 0.012, alto: 0.003, aresta: 0.009, friso: false, rel: (x, y) => 0.0016 * noise(x * 60, y * 60, 2) }));
  L.push({ friso: moldura([...D1.slice().reverse(), ...outroLado(D1.slice().reverse()).slice(1)], sobre(0.002), { w: 0.0068, a: 0.0055, fechado: false }) });
  // peitorais facetados
  par(doF1([[671, 640], [620, 612, 1], [560, 584], [492, 634], [494, 690], [540, 744], [612, 738, 1], [671, 712]]), sobre(0.0045), { w: 0.005, a: 0.004, bisel: 0.011, alto: 0.0048, rel: (x, y) => { const [ax, ay] = F1(566, 590), [bx, by] = F1(553, 744), s = ((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / Math.hypot(bx - ax, by - ay); const [ex, ey] = F1(600, 660), g = Math.atan2(y - ey, x - ex), q = Math.hypot(x - ex, y - ey); return 0.0075 * Math.exp(-Math.abs(s) / 0.022) + 0.0035 * S01(0, 0.05, q) * Math.abs(Math.sin(g * 1.5 + 0.6)) + 0.0005 * noise(x * 90, y * 90, 5); } });
  // haste do meio
  L.push(chapa(doF1([[683, 622], [695, 652], [691, 704], [701, 724], [683, 752], [665, 724], [675, 704], [671, 652]]), sobre(0.0085), { friso: false, bisel: 0.006, alto: 0.0062, aresta: 0.003, esp: 0.006 }));
  // lâminas do ventre, cada uma por baixo da de cima
  const faixa = (cima, baixo, h, o) => L.push(chapa(inteiro(doF1(cima), doF1(baixo)), sobre(h), o));
  const B = [[[553, 740], [612, 734, 1], [660, 716, 1], [683, 700]], [[558, 796], [600, 780, 1], [642, 760, 1], [683, 738]], [[530, 842], [592, 816, 1], [642, 800, 1], [683, 782]], [[498, 940], [506, 906, 1], [545, 878, 1], [600, 850, 1], [642, 832, 1], [683, 812]], [[496, 1012], [560, 1016, 1], [620, 1018, 1], [683, 1018]]];
  faixa(B[0], B[1], 0.0052, { w: 0.0044, a: 0.0036, bisel: 0.016, alto: 0.0052, friso: false });
  L.push({ friso: moldura([...doF1([[528, 742], [540, 776, 1], [558, 796, 1], [600, 780, 1], [642, 760, 1]]), ...doF1([[683, 734]]), ...outroLado(doF1([[528, 742], [540, 776, 1], [558, 796, 1], [600, 780, 1], [642, 760, 1]]))], sobre(0.0098), { w: 0.0052, a: 0.004, fechado: false, ponta: 6 }) });
  faixa(B[1].map(([x, y, c]) => [x, y - 8, c]), B[2], 0.0032, { w: 0.0044, a: 0.0036, bisel: 0.016, alto: 0.0066, friso: false });
  faixa(B[2].map(([x, y, c]) => [x, y - 8, c]), B[3], 0.0016, { w: 0.0044, a: 0.0036, bisel: 0.016, alto: 0.0066, friso: false });
  // beirada grossa de ouro em V que abre para os lados e enrola na ponta
  L.push({ friso: moldura([...doF1([[520, 962], [506, 934, 1], [512, 902, 1], [545, 878, 1], [600, 850, 1], [642, 832, 1]]), ...doF1([[683, 806]]), ...outroLado(doF1([[520, 962], [506, 934, 1], [512, 902, 1], [545, 878, 1], [600, 850, 1], [642, 832, 1]]))], sobre(0.0068), { w: 0.0082, a: 0.0058, fechado: false, ponta: 7 }) });
  faixa(B[3].map(([x, y, c]) => [x, y - 6, c]), B[4], 0.0, { w: 0.0044, a: 0.0036, bisel: 0.014, alto: 0.0035, rel: (x, y) => { const a = Math.abs(x); return 0.006 * Math.exp(-(((a - 0.045) / 0.02) ** 2) - ((y - 1.408) / 0.018) ** 2) + 0.005 * Math.exp(-(((a - 0.09) / 0.024) ** 2) - ((y - 1.385) / 0.02) ** 2); } });
  // arcos de laca clara do ventre (dois olhos fechados) e o Y de ouro do meio
  const Li = [], volta = (P, w = 0.0045, ponta = 9, D = L) => { const Q = doF1(P); for (const q of [Q, outroLado(Q)]) { const m = moldura(q, sobre(0.0062), { w, a: 0.0042, perfil: BISEL, fechado: false, ponta, passo: 0.0025 }); D === L ? L.push({ friso: m }) : D.push(m); } };
  volta([[664, 962], [660, 934, 1], [645, 910, 1], [620, 896, 1], [588, 894, 1], [556, 908, 1], [532, 932, 1]], 0.0058, 9, Li); volta([[640, 962], [632, 942, 1], [612, 928, 1], [588, 928, 1], [566, 940, 1], [552, 962]], 0.0042, 9, Li); volta([[476, 960], [498, 930, 1], [524, 912]], 0.005, 6, Li);
  volta([[678, 878], [664, 852, 1], [644, 840]], 0.0066, 5);
  L.push(chapa(doF1([[683, 832], [694, 862], [690, 905], [696, 950], [691, 1010], [675, 1010], [670, 950], [676, 905], [672, 862]]), sobre(0.0075), { friso: false, bisel: 0.005, alto: 0.0055, aresta: 0.003, esp: 0.005 }));
  // rebites
  const reb = [[683, 600], [562, 574], [804, 574], [430, 482], [936, 482]].map(([x, y]) => bola(0.0065).scale(1, 1, 0.7).move(...noPeito(...F1(x, y + 2), 0.006)));
  return { placa: junta(L, 'placa'), friso: join([junta(L, 'friso'), ...reb]), lilas: join(Li) };
});
/* colar: contas grandes de madeira laqueada, da frente do peito, por cima dos ombros, até as costas */
const COLAR = [[0, 1.706, 0.222], [0.067, 1.728, 0.186], [0.11, 1.764, 0.137], [0.13, 1.793, 0.081], [0.134, 1.81, 0.022], [0.122, 1.815, -0.036], [0.092, 1.812, -0.085], [0.048, 1.808, -0.115], [0.014, 1.806, -0.122]];
const contas = cache('oni-contas', COLAR, () => {
  const c = curve([...COLAR, ...COLAR.slice(1).reverse().map(([x, y, z]) => [-x, y, z])], { closed: true }), T = c.length, n = Math.round(T / 0.0675), L = [], um = lathe([[0.0035, -0.0335], [0.006, -0.0322], [0.0165, -0.0292], [0.0262, -0.021], [0.0325, -0.0085], [0.0338, 0], [0.0325, 0.0085], [0.0262, 0.021], [0.0165, 0.0292], [0.006, 0.0322], [0.0035, 0.0335]], { segments: 40, smooth: 4 });
  for (let i = 0; i < n; i++) { const t = i / n; L.push(um.align(vn(c.tangent(t)), c.at(t))); }
  return { L: join(L), fio: tube(Array.from({ length: 60 }, (_, i) => c.at(i / 60)), { radius: 0.0032, closed: true, segments: 8, steps: 120 }) };
});
/* pano vermelho rasgado, atravessado do ombro esquerdo dele até o peito, e trapos vermelhos que saem de baixo da gola */
const faixaPeito = cache('oni-faixa-peito', TRONCO, () => { const N = (h, s = 0.006) => (x, y, q) => noPeito(x, y, q + h + s * S01(0.1, 0.15, x)); return join([
  // três camadas de pano torcido, uma por cima da outra, com as pontas roídas
  rasgado(doF1([[1000, 420], [946, 452, 1], [898, 500, 1], [856, 556, 1], [812, 604, 1], [742, 690], [796, 672, 1], [852, 652, 1], [894, 612, 1], [924, 566, 1], [962, 528, 1], [1012, 500]]), N(0.009), { seed: 3, franja: 0.013, onda: 0.013, dir: [58, 34, 16] }),
  rasgado(doF1([[1006, 440], [950, 476, 1], [908, 530, 1], [870, 584, 1], [826, 626, 1], [776, 664], [838, 634, 1], [884, 590, 1], [918, 540, 1], [960, 500, 1], [1010, 474]]), N(0.018), { seed: 17, franja: 0.011, onda: 0.012, dir: [64, 40, 20] }),
  rasgado(doF1([[930, 540], [912, 590, 1], [896, 640, 1], [900, 700], [914, 668, 1], [926, 620, 1], [950, 560]]), N(0.012), { seed: 23, franja: 0.009, onda: 0.009, dir: [60, 12, 20] }),
  rasgado(doF1([[446, 418], [420, 452, 1], [404, 500, 1], [410, 552], [438, 540, 1], [452, 492, 1], [476, 446]]), N(0.012, 0), { seed: 8, franja: 0.009, onda: 0.01 }),
]); });
/* abas do quimono: pano que passa por cima das laterais da couraça, com nuvem bordada */
const ABA = doF1([[456, 440], [474, 520, 1], [492, 610, 1], [500, 700, 1], [522, 800, 1], [520, 880, 1], [494, 960, 1], [488, 1020], [438, 1020], [430, 900, 1], [428, 760, 1], [418, 640, 1], [402, 520, 1], [396, 450]]);
const abaM = (l) => (x, y, h = 0) => { const W = (lerTab(TRONCO, y)[0] + 0.012) * 0.93, q = Math.abs(x), H = 0.0085 + h + 0.006 * dobra(x * 24 + y * 6, y * 8, 2 + l) - 0.004 * S01(1.6, 1.68, y), p = noPeito(l * -x * Math.min(1, W / q), y, H), k = Math.max(0, q - W); return [p[0] - l * -Math.sign(x) * Math.sign(x) * 0.011 * S01(0.002, 0.03, k), p[1], p[2] - 2.1 * k]; };
const abas = cache('oni-abas', TRONCO, () => { const L = [], B = []; for (const l of [-1, 1]) { const M = abaM(l), D = distancia(contorno(ABA, 0.012)), f = enche(contorno(ABA, 0.008), 0.009); const m = f.warp((v) => M(v.x, v.y, 0.004 * S01(0.012, 0.003, D(v.x, v.y)))); L.push(l > 0 ? m.flip() : m); B.push(bordado('nuvem', (x, y, h) => M(x, y, h + 0.001), { c: F1(474, 800), k: 0.5, gira: 82, lado: 1, alto: 1.5 }), bordado('nuvem', (x, y, h) => M(x, y, h + 0.001), { c: F1(462, 905), k: 0.4, gira: 20, lado: -1, alto: 1.5 })); if (l > 0) { B[B.length - 1] = B[B.length - 1].flip(); B[B.length - 2] = B[B.length - 2].flip(); } } return { pano: join(L), nuvens: join(B) }; });
/* costas do quimono: nuvens bordadas perto da cintura e trapos vermelhos que saem de baixo da juba e das ombreiras */
const noDorso = inversa((x, y, h = 0) => { const w = lerTab(TRONCO, y)[0], a = (Math.PI - Math.asin(Math.min(0.999, (Math.abs(x) / w) ** 1.25))) * (Math.sign(x) || 1); return noTronco(a, y, h + 0.006); });
const dorso = cache('oni-dorso', TRONCO, () => { const P = (L) => L.map(([x, y, c]) => [(695 - x) / 334, (690 - y) / 334, ...(c ? [1] : [])]), T = (h, s) => inversa((x, y, z) => noDorso(x, y, z + h + s * Math.abs(x))); return {
  nuvens: join([bordado('nuvem', T(0.002, 0), { c: [-0.07, 1.498], k: 0.56, gira: 10, lado: -1, alto: 1.7 }), bordado('nuvem2', T(0.002, 0), { c: [0.1, 1.525], k: 0.5, gira: -14, lado: 1, alto: 1.7 }), bordado('nuvem', T(0.002, 0), { c: [0.02, 1.445], k: 0.4, gira: 178, lado: 1, alto: 1.7 })]),
  trapos: join([rasgado(P([[624, 106], [640, 112, 1], [652, 126, 1], [657, 143, 1], [647, 163], [640, 150, 1], [633, 136, 1], [624, 122]]), T(0.006, 0.02), { seed: 14, franja: 0.009, onda: 0.006 }), rasgado(P([[710, 98], [736, 102], [735, 116, 1], [728, 128, 1], [720, 142], [715, 126, 1], [709, 112]]), T(0.006, 0.02), { seed: 15, franja: 0.009, onda: 0.006 })]),
}; });
const pescoco = cache('oni-pescoco', CORPO, () => PELE.clip((v) => Math.min(v.y - 1.68, 1.815 - v.y - 1.4 * Math.max(0, v.z), 0.052 - v.z, 0.11 - Math.abs(v.x))));
function tronco() {
  add('Nuvens das costas', dorso.nuvens, MT.bordado); add('Trapos das costas', dorso.trapos, MT.panoV); add('Pescoço', pescoco, MT.couro);
  add('Quimono', quimono, MT.pano); add('Gola do quimono', gola, MT.pano);
  add('Abas do quimono', abas.pano, MT.pano); add('Nuvens das abas', abas.nuvens, MT.bordado);
  add('Couraça', couraca.placa, MT.chapa); add('Frisos da couraça', couraca.friso, MT.ouro); add('Arcos da couraça', couraca.lilas, MT.lilas);
  add('Colar de contas', contas.L, MT.conta); add('Fio do colar', contas.fio, MT.corda);
  add('Pano rasgado do peito', faixaPeito, MT.panoV);
}
