/* ---------- tronco: quimono, gola, couraça, colar de contas, pano rasgado ---------- */
// pontos lidos no quadro de frente ampliado (centro do corpo em 682; 1470 pontos = 1 m)
const F1 = (x, y) => [(x / 4.4 - 155) / 334, (690 - y / 4.4) / 334];
// o mesmo quadro ampliado 8 vezes: P1 conta a partir do meio do peito, P8 é o ponto solto
const P1 = (L) => L.map(([d, Y, c]) => [-d / 2672, (602 - Y / 8) / 334, ...(c ? [1] : [])]), P8 = (x, y) => [(x / 8 - 83) / 334, (602 - y / 8) / 334];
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
const couraca = cache('oni-couraca', { TRONCO, v: 5 }, () => {
  const L = [], sobre = (dh) => (x, y, h) => noPeito(x, y, h + dh), par = (P, M, o) => { L.push(chapa(P, M, o), chapa(outroLado(P), M, { ...o, rel: o.rel && ((x, y, d) => o.rel(-x, y, d)) })); };
  // casco de fundo, do decote ao cinto
  const D1 = doF1([[683, 628], [640, 602, 1], [600, 584, 1], [562, 574], [520, 556, 1], [480, 530, 1], [446, 500, 1], [424, 468]]), lat = doF1([[424, 468], [448, 560, 1], [470, 640, 1], [486, 700, 1], [478, 780, 1], [462, 860, 1], [452, 930, 1], [452, 1010]]);
  const fundo = [...D1, ...lat.slice(1), ...outroLado(lat).slice(0), ...outroLado(D1).slice(1, -1)];
  L.push(chapa(fundo, sobre(0), { w: 0.0075, a: 0.0062, bisel: 0.012, alto: 0.003, aresta: 0.009, friso: false, rel: (x, y) => 0.0016 * noise(x * 60, y * 60, 2) }));
  L.push({ friso: moldura([...D1.slice().reverse(), ...outroLado(D1.slice().reverse()).slice(1)], sobre(0.002), { w: 0.0068, a: 0.0055, fechado: false }) });
  const o3 = { w: 0.0044, a: 0.0036, friso: false }, Li = [], Cl = [], fio = (P, dh, w, a, k = {}) => moldura(P, sobre(dh), { w, a, fechado: false, ponta: 6, passo: 0.0024, ...k }), dois = (P, dh, w, a, D, k) => { for (const q of [P1(P), outroLado(P1(P))]) D.push(fio(q, dh, w, a, k)); }, arco = (P, dh, w, a, D, k) => D.push(fio([...P1(P), ...outroLado(P1(P)).slice(1)], dh, w, a, k)), Ou = [];
  // peitorais em gomos: cada face é um plano que desce do pico até um lado do contorno
  const PEC = [[36, 452], [62, 426, 1], [120, 404, 1], [190, 376, 1], [240, 352], [330, 440], [338, 500, 1], [325, 555], [290, 600, 1], [234, 640], [115, 604, 1], [36, 573]], QC = P1([[36, 452], [120, 400], [240, 352], [334, 440], [334, 550], [234, 640], [115, 604], [36, 573]]), [px, py] = P1([[218, 468]])[0];
  const LADOS = QC.map((p, i) => { const q = QC[(i + 1) % QC.length]; let nx = q[1] - p[1], ny = p[0] - q[0]; const l = Math.hypot(nx, ny); nx /= l; ny /= l; let d = (p[0] - px) * nx + (p[1] - py) * ny; if (d < 0) { nx = -nx; ny = -ny; d = -d; } return [nx, ny, d]; }), gomo = (x, y) => { let r = 0; for (const [nx, ny, d] of LADOS) r = Math.max(r, ((x - px) * nx + (y - py) * ny) / d); return Math.max(0, 1 - r); };
  const Pe = []; for (const [P, k] of [[P1(PEC), 1], [outroLado(P1(PEC)), -1]]) Pe.push(chapa(P, sobre(0.0045), { ...o3, bisel: 0.005, alto: 0.0052, aresta: 0.0034, rel: (x, y) => 0.0145 * gomo(x * k, y) + 0.0005 * noise((x * k - y) * 260, (x * k + y) * 30, 5) })); for (const P of [P1(PEC), outroLado(P1(PEC))]) Li.push(moldura(P, sobre(0.0062), { w: 0.0024, a: 0.0026, perfil: BISEL, passo: 0.0024 }));
  // coluna do meio, côncava, que abre em cima e embaixo; elo do ventre; Y de ouro
  const meio = (H, dh, o) => Ou.push(chapa([...P1(H), ...outroLado(P1(H)).slice(1, -1)], sobre(dh), { friso: false, bisel: 0.0035, alto: 0.0058, aresta: 0.0024, esp: 0.006, passo: 0.002, ...o }).placa);
  meio([[0, 427], [27, 441], [21, 470, 1], [19, 520, 1], [20, 590], [31, 612], [44, 632], [15, 628], [0, 648]], 0.0078, { rel: (x) => 0.0032 * S01(0.0008, 0.0056, Math.abs(x)) }); meio([[0, 690], [10, 705], [12, 740, 1], [8, 775], [0, 792]], 0.0088, {});
  meio([[0, 846], [8, 880], [13, 900, 1], [10, 930, 1], [16, 965, 1], [22, 1010], [20, 1040], [0, 1050]], 0.0062, { rel: (x) => 0.003 * Math.exp(-Math.abs(x) / 0.0018) }); dois([[6, 896], [24, 862, 1], [57, 812]], 0.0062, 0.0056, 0.0052, Ou, { perfil: BISEL, ponta: 5 });
  // arcos de ouro e as lâminas entre eles
  arco([[346, 445], [342, 480, 1], [346, 560, 1], [334, 620, 1], [304, 682, 1], [259, 728, 1], [195, 714, 1], [134, 690, 1], [75, 652, 1], [0, 614]], 0.0036, 0.0056, 0.0052, Ou);
  Cl.push(chapa(inteiro(P1([[304, 690], [259, 734, 1], [195, 719, 1], [134, 695, 1], [75, 656, 1], [0, 618]]), P1([[306, 842], [245, 808, 1], [180, 775, 1], [110, 745, 1], [55, 725, 1], [0, 700]])), sobre(0.0026), { ...o3, bisel: 0.018, alto: 0.0082, aresta: 0.0045 })); arco([[304, 842], [245, 808, 1], [180, 775, 1], [110, 745, 1], [55, 725, 1], [0, 700]], 0.0052, 0.0036, 0.0036, Ou, { perfil: BISEL });
  L.push(chapa(inteiro(P1([[352, 850], [300, 836], [245, 804, 1], [180, 771, 1], [110, 741, 1], [55, 721, 1], [0, 696]]), P1([[372, 1000], [355, 980, 1], [320, 945, 1], [288, 910, 1], [250, 886, 1], [190, 853, 1], [130, 828, 1], [70, 808, 1], [26, 784, 1], [0, 768]])), sobre(0.0012), { ...o3, bisel: 0.014, alto: 0.0052, aresta: 0.0055 }));
  arco([[380, 1010], [355, 980, 1], [320, 945, 1], [288, 910, 1], [250, 886, 1], [190, 853, 1], [130, 828, 1], [70, 808, 1], [26, 784, 1], [0, 768]], 0.0046, 0.0078, 0.0068, Ou); dois([[309, 932], [318, 966, 1], [324, 1000]], 0.0044, 0.0044, 0.0042, Ou, { perfil: BISEL });
  const ov = (d, Y, a, b2) => { const [cx, cy] = P1([[d, Y]])[0]; return (x, y) => Math.exp(-(((Math.abs(x) + cx) / a) ** 2) - ((y - cy) / b2) ** 2); }, o1 = ov(165, 965, 0.036, 0.022), o2 = ov(165, 985, 0.02, 0.012);
  L.push(chapa(inteiro(P1([[372, 1002], [320, 942, 1], [288, 906, 1], [250, 882, 1], [190, 849, 1], [130, 824, 1], [70, 804, 1], [26, 780, 1], [0, 764]]), P1([[350, 1136], [223, 1143, 1], [115, 1147, 1], [0, 1147]])), sobre(0), { ...o3, bisel: 0.014, alto: 0.0032, aresta: 0.0045, rel: (x, y) => 0.0075 * o1(x, y) + 0.003 * o2(x, y) }));
  // dois olhos fechados na barriga e a tira clara que sobe para o ombro
  const emB = (P, w, D, k = {}) => { for (const q of [P1(P), outroLado(P1(P))]) D.push(moldura(q, (x, y, h) => noPeito(x, y, h + 0.0036 + 0.0075 * o1(x, y) + 0.003 * o2(x, y)), { w, a: 0.0044, perfil: BISEL, fechado: false, ponta: 8, passo: 0.0022, ...k })); };
  emB([[50, 985], [50, 940, 1], [70, 912, 1], [105, 892, 1], [150, 882, 1], [195, 884, 1], [240, 904]], 0.0046, Ou); emB([[82, 985], [98, 950, 1], [125, 932, 1], [165, 924, 1], [205, 930, 1], [244, 952]], 0.0044, Li); emB([[118, 996], [135, 975, 1], [165, 966, 1], [196, 972, 1], [217, 988]], 0.0038, Li);
  dois([[476, 256], [424, 330, 1], [360, 446]], 0.0042, 0.0036, 0.0036, Ou, { perfil: BISEL }); Ou.push(...[[346, 446], [224, 352]].flatMap(([d, Y]) => [1, -1].map((l) => { const [x, y] = P1([[d, Y]])[0]; return bola(0.0072).scale(1.15, 0.9, 0.7).move(...noPeito(x * l, y, 0.0075)); })));
  // rebites
  const reb = [[562, 574], [804, 574], [804, 574]].slice(0, 0).map(([x, y]) => bola(0.0065).scale(1, 1, 0.7).move(...noPeito(...F1(x, y + 2), 0.006)));
  return { placa: junta(L, 'placa'), clara: junta(Cl, 'placa'), peito: junta(Pe, 'placa'), friso: join([junta(L, 'friso'), ...Ou, ...reb]), lilas: join(Li) };
});
/* colar: contas grandes de madeira laqueada, da frente do peito, por cima dos ombros, até as costas */
const COLAR = [[0, 1.706, 0.222], [0.0705, 1.722, 0.186], [0.1155, 1.754, 0.137], [0.13, 1.793, 0.081], [0.134, 1.81, 0.022], [0.122, 1.815, -0.036], [0.092, 1.812, -0.085], [0.048, 1.808, -0.115], [0.014, 1.806, -0.122]];
const contas = cache('oni-contas', COLAR, () => {
  const c = curve([...COLAR, ...COLAR.slice(1).reverse().map(([x, y, z]) => [-x, y, z])], { closed: true }), T = c.length, n = Math.round(T / 0.0675), L = [], um = lathe([[0.0035, -0.0335], [0.006, -0.0322], [0.0165, -0.0292], [0.0262, -0.021], [0.0325, -0.0085], [0.0338, 0], [0.0325, 0.0085], [0.0262, 0.021], [0.0165, 0.0292], [0.006, 0.0322], [0.0035, 0.0335]], { segments: 40, smooth: 4 });
  for (let i = 0; i < n; i++) { const t = i / n; L.push(um.align(vn(c.tangent(t)), c.at(t))); }
  return { L: join(L), fio: tube(Array.from({ length: 60 }, (_, i) => c.at(i / 60)), { radius: 0.0032, closed: true, segments: 8, steps: 120 }) };
});
/* pano vermelho rasgado, atravessado do ombro esquerdo dele até o peito, e trapos vermelhos que saem de baixo da gola */
const tira = (P, { h = 0.01, seed = 1, sul = 0.0042, onda = 0.006, sobe = 0.006, roe = 1 } = {}) => {
  const Q = P.map(([x, y, w]) => [...P8(x, y), 0, w / 2672]), c = curve(Q), nu = 30, nv = 90, F = (e) => gridSurface(nu, nv, (i, j) => { const u = i / nu * 2 - 1, fim = 1 - 0.16 * (0.5 + 0.5 * noise(u * 2.6, seed, 1)) - 0.08 * Math.max(0, noise(u * 9, seed, 4)), t = j / nv * fim, p = c.at(t), T = c.tangent(Math.min(t, 0.999)), l = Math.hypot(T[0], T[1]) || 1, b = Math.abs(u) ** 5, w = c.radius(t) * (1 + b * roe * (0.42 * noise(t * 8, seed, Math.sign(u) * 3) + 0.26 * noise(t * 24, seed, Math.sign(u) * 5))), g = 0.0028 * noise(t * 5, seed, 8), x = p[0] - T[1] / l * (u * w + g), y = p[1] + T[0] / l * (u * w + g); return noPeito(x, y, h + sobe * S01(0.1, 0.15, x) + onda * Math.sin(t * 7.5 + seed * 1.7) * 0.5 + sul * dobra(u * 1.25 + 0.5 * noise(t * 2.2, seed, 2), t * 0.9, seed) - 0.0022 * Math.exp(-(((u - 0.35 - 0.3 * noise(t * 2, seed, 9)) / 0.1) ** 2)) + 0.003 * u * u + e); });
  return join([F(0.0007), F(-0.0009).flip()]);
};
const faixaPeito = cache('oni-faixa-peito', { TRONCO, v: 6 }, () => join([
  tira([[1030, 232, 22], [955, 310, 25], [893, 380, 21], [840, 434, 16], [786, 506, 7]], { h: 0.0065, seed: 3 }), tira([[1100, 246, 26], [1052, 330, 27], [988, 398, 24], [928, 446, 18], [872, 486, 6]], { h: 0.009, seed: 8 }), tira([[1082, 222, 30], [1012, 290, 33], [944, 352, 31], [886, 412, 24], [834, 466, 18], [782, 528, 7]], { h: 0.0125, seed: 5 }), tira([[1086, 206, 17], [1034, 262, 20], [964, 326, 17], [908, 386, 13], [858, 430, 5]], { h: 0.0185, seed: 12, onda: 0.004 }), tira([[1078, 344, 15], [1048, 408, 21], [1008, 450, 18], [962, 476, 6]], { h: 0.0125, seed: 15 }),
  tira([[962, 240, 8], [944, 280, 15], [916, 322, 12], [890, 346, 3]], { h: 0.009, seed: 21 }), tira([[600, 330, 9], [560, 322, 12], [512, 330, 5]], { h: 0.008, seed: 25 }), tira([[738, 326, 8], [790, 336, 11], [850, 338, 8], [886, 326, 3]], { h: 0.008, seed: 27 }), tira([[330, 214, 13], [366, 250, 15], [396, 296, 6]], { h: 0.008, seed: 31 }),
]));
/* abas do quimono: pano que passa por cima das laterais da couraça, com nuvem bordada */
const ABA = doF1([[404, 440], [412, 490, 1], [424, 532, 1], [452, 572, 1], [485, 632], [493, 700, 1], [516, 770, 1], [526, 845, 1], [512, 890, 1], [488, 935, 1], [478, 1020], [400, 1020], [372, 900, 1], [362, 760, 1], [356, 640, 1], [350, 520, 1], [356, 440]]);
const abaM = (l) => (x, y, h = 0) => { const W = (lerTab(TRONCO, y)[0] + 0.012) * 0.93, q = Math.abs(x), H = 0.0105 + h + 0.0115 * dobra(x * 27 + 0.7 * noise(y * 6, l, 3) + y * 3, y * 3.4, 2 + l) - 0.004 * S01(1.6, 1.68, y), p = noPeito(l * -x * Math.min(1, W / q), y, H), k = Math.max(0, q - W); return [p[0] - l * -Math.sign(x) * Math.sign(x) * 0.011 * S01(0.002, 0.03, k), p[1], p[2] - 2.1 * k]; };
const abas = cache('oni-abas', { TRONCO, v: 5 }, () => { const L = [], B = []; for (const l of [-1, 1]) { const M = abaM(l), D = distancia(contorno(ABA, 0.012)), f = enche(contorno(ABA, 0.008), 0.006); const m = f.warp((v) => M(v.x, v.y, 0.004 * S01(0.012, 0.003, D(v.x, v.y)))); L.push(l > 0 ? m.flip() : m); const N = (x, y, h) => M(x, y, h + 0.001); B.push(l < 0 ? bordado('flancoD', N, { c: [-0.118, 1.512], alto: 0.55, base: 0.0016 }) : bordado('flancoE', N, { c: [-0.122, 1.497], lado: -1, alto: 0.55, base: 0.0016 }).flip()); } return { pano: join(L), nuvens: join(B) }; });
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
  add('Couraça', couraca.placa, MT.chapaL); add('Lâmina clara da couraça', couraca.clara, MT.lilas); add('Peitorais', couraca.peito, MT.peito); add('Frisos da couraça', couraca.friso, MT.ouro); add('Arcos da couraça', couraca.lilas, MT.lilas);
  add('Colar de contas', contas.L, MT.conta); add('Fio do colar', contas.fio, MT.corda);
  add('Pano rasgado do peito', faixaPeito, MT.trapo);
}
