/* ---------- cabeça em centímetros: origem entre os olhos, +Z para a frente. naCabeca() leva para o corpo ---------- */
const RL = reliefMaps('oni');
const CAB = { at: [0, J.eye_L[1] + 0.026, J.eye_L[2] + 0.016], gira: 3, k: [0.0102, 0.0095, 0.0098] };
const naCabeca = (m) => m.scale(...CAB.k).rotate(CAB.gira, 0, 0).move(...CAB.at);
const pCabeca = (p) => { const x = p[0] * CAB.k[0], y = p[1] * CAB.k[1], z = p[2] * CAB.k[2], a = CAB.gira * DEG; return va([x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)], CAB.at); };
// medidas lidas na referência: frente (x, y) e lado (s, y) em pontos da imagem viram centímetros da cabeça
const daFrente = (x, y) => [Math.abs(x - 160.6) * 0.2935, (62.2 - y) * 0.3152], doLado = (s, y) => [(s - 466.2) * 0.3055, (62.2 - y) * 0.3152];
// casca lisa em que a máscara se apoia; o focinho avança em volta do nariz e do lábio
const casca = (x, y) => -8 + 8.2 * Math.sqrt(clamp(1 - (Math.abs(x) / 7.9) ** 2.5 - ((y - 1) / 13.5) ** 2, 0.02, 1)) + 1.1 * Math.exp(-((x / 3.4) ** 2) - ((y + 4.4) / 2.7) ** 2);
/* cabeça preta por baixo: meia largura, frente e fundo em cada altura, com o queixo em V */
const CAB_Y = [[-10.3, 1.4, -2.2, -4.2, 2.2], [-9.2, 2.3, -1.9, -6.6, 2.2], [-7.2, 3.7, -1.9, -11, 2.4], [-5, 4.85, -1.9, -15, 2.8], [-3, 5.55, -1.9, -17.4, 3.2], [-1, 6.1, -1.9, -18.5, 3.6], [1.5, 6.55, -1.8, -19, 3.7], [4.5, 6.9, -1.5, -19.2, 3.2], [7.5, 6.9, -2, -18.6, 2.6], [9.4, 6.1, -3.5, -17, 2.3], [10.9, 4.3, -5.8, -14.8, 2.1], [11.6, 2.4, -7.8, -12.6, 2], [11.85, 0.05, -10.1, -10.3, 2]];
const lerTab = (T, y) => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const a = T[Math.max(0, i - 1)], b = T[i], c = T[i + 1], d = T[Math.min(T.length - 1, i + 2)], t = clamp((y - b[0]) / (c[0] - b[0]), 0, 1); return b.slice(1).map((_, k) => { k++; const m0 = (c[k] - a[k]) / (c[0] - a[0] || 1), m1 = (d[k] - b[k]) / (d[0] - b[0] || 1), H = c[0] - b[0], t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * H * m0 + (-2 * t3 + 3 * t2) * c[k] + (t3 - t2) * H * m1; }); };
const ladoX = (y, z) => { const [w, f, b, n] = lerTab(CAB_Y, y), q = Math.min(0.995, Math.abs(z - (f + b) / 2) / ((f - b) / 2)); return w * (1 - q ** n) ** (1 / n); };
const cranio = cache('oni-cranio', () => {
  const nu = 128, nv = 90;
  return gridSurface(nu, nv, (i, j) => {
    const y = -10.3 + 22.15 * (j / nv), a = i / nu * TAU, [w, f, b, n] = lerTab(CAB_Y, y), c = Math.cos(a), s = Math.sin(a), g = (v) => Math.sign(v) * Math.abs(v) ** (2 / n);
    let x = w * g(s), z = (f + b) / 2 + (f - b) / 2 * g(c);
    // boca funda e órbitas
    if (z > -7) { const t = Math.max(0, 1 - (x / 3.9) ** 4 - ((y + 5.7) / 2.6) ** 4) ** 0.5; z -= 4.2 * t; z -= 1.6 * Math.exp(-(((Math.abs(x) - 3.4) / 1.9) ** 4) - ((y - 0.2) / 1.2) ** 4); }
    // pala da orelha: concha funda, com a borda saltada
    const ez = (z + 7.65) / 1.75, ey = (y - 0.95) / 2.75, e = Math.exp(-((ez * ez + ey * ey) ** 2)); x -= Math.sign(x) * 0.75 * e * S01(0, 3, Math.abs(x));
    return [x, y, z];
  }, { wrapU: true });
});
const noX = (L) => [...L, ...L.map(espelha)];
const fio = (L, r, o = {}) => tube(L, { radius: r, segments: 10, steps: L.length * 10, caps: 'round', ...o });
/* pétala talhada em cima de uma superfície M(a, b) → [ponto, normal]. C: [a, b, meia largura, altura] ao longo da linha; crista = para que lado fica o ponto alto; riscos = sulcos [posição, fundo, largura] que correm no comprimento */
const petala = (M, C, { crista = 0, p = 1.7, q = 0.72, nu = 16, nv = 44, riscos = [], pe = 0.24, mw = 0.004, tom = 1, vira = true } = {}) => {
  const cw = curve(C.map(([a, b, w]) => [a, b, 0, w])), ch = curve(C.map(([a, b, , h]) => [a, b, 0, h])), hm = Math.max(...C.map((k) => k[3])), prof = (u) => { const v = u < crista ? (u - crista) / (1 + crista) : (u - crista) / (1 - crista); return Math.max(0, 1 - Math.abs(v) ** p) ** q; };
  const sulco = (u, t) => riscos.reduce((s, [g, f, w = 0.1]) => s + f * Math.exp(-(((u - g) / w) ** 2)), 0) * S01(0, 0.2, t) * S01(1, 0.75, t);
  return gridSurface(nu, nv, (i, j) => [i / nu * 2 - 1, j / nv, 0], { flip: vira })
    .mask('tom', (v) => clamp(tom * (0.1 + 0.9 * prof(v.x) ** 1.25 * (0.55 + 0.45 * Math.min(1, ch.radius(v.y) / hm)) - 0.8 * sulco(v.x, v.y)), 0, 1))
    .warp((v) => { const P = cw.at(v.y), T = cw.tangent(v.y), l = Math.hypot(T[0], T[1]) || 1, w = Math.max(mw, cw.radius(v.y)), h = ch.radius(v.y), [m, n] = M(P[0] - T[1] / l * v.x * w, P[1] + T[0] / l * v.x * w); return va(m, vm(n, h * (prof(v.x) - sulco(v.x, v.y)) - pe)); }).shade(66);
};
// as três superfícies de apoio: rosto, lado da cabeça e queixo
const apoio = (F) => (x, y) => { const e = 0.04; return [[x, y, F(x, y)], vn([-(F(x + e, y) - F(x - e, y)) / (2 * e), -(F(x, y + e) - F(x, y - e)) / (2 * e), 1])]; };
const noMasc = apoio(casca), noLado = (z, y) => { const e = 0.05, X = (a, b) => ladoX(b, a); return [[X(z, y), y, z], vn([1, -(X(z, y + e) - X(z, y - e)) / (2 * e), -(X(z + e, y) - X(z - e, y)) / (2 * e)])]; };
const noQueixo = apoio((x, y) => -0.3 - 0.17 * x * x - 0.17 * (y + 8.4));
/* máscara de oni talhada em laca: uma base escura com as órbitas e, por cima, cada forma da referência com aresta viva (sobrancelha, testa, malar, nariz, asas do nariz e beiço) */
const afina = (m) => m.warp((v) => [v.x * (1 - 0.085 * S01(2.4, 5.4, Math.abs(v.x))), v.y, v.z]);
const fundoMasc = cache('oni-mascara-fundo', { v: 4 }, () => {
  const topo = [[0, 2.6], [1.6, 4.3], [3.2, 5.4], [4.2, 4.6], [5.2, 3.5], [6.3, 2.9], [6.62, 1.6]], pe = [[0, -5.3], [1, -5.1], [2.1, -4.5], [2.9, -3.7], [3.6, -3.0], [4.6, -2.25], [5.5, -1.1], [6.2, 0.2], [6.62, 1.4]], nx = 128, ny = 72;
  return afina(gridSurface(nx, ny, (i, j) => { const x = 6.62 * Math.sin((i / nx * 2 - 1) * Math.PI / 2 * 0.999), a = Math.abs(x), v = j / ny, y = lerp(lerTab(pe, a)[0], lerTab(topo, a)[0], v), b = Math.max(S01(0.94, 1, a / 6.62), S01(0.93, 1, Math.abs(v * 2 - 1))); return [x * (1 - 0.02 * b), y, casca(x, y) - 0.1 - 1.15 * Math.exp(-(((a - 3.1) / 2.2) ** 4) - ((y - 0.05 - 0.24 * (a - 3)) / 1.15) ** 4) - 1.1 * b]; })).shade(70);
});
const mascara = cache('oni-mascara', { v: 7 }, () => {
  const D = [
    // sobrancelha: lâmina grossa que sobe da raiz do nariz até a têmpora, com a quina caindo sobre o olho
    petala(noMasc, [[0.5, -0.45, 0.12, 1.6], [0.95, 0.02, 0.56, 2.3], [1.9, 0.66, 0.74, 2.2], [3.1, 1.4, 0.78, 1.95], [4.3, 2.02, 0.68, 1.5], [5.4, 2.3, 0.4, 0.95], [6.3, 2.2, 0.04, 0.3]], { crista: -0.3, nv: 64, nu: 22, riscos: [[0.38, 0.13, 0.09]] }),
    // gola em V do meio da testa
    petala(noMasc, [[-0.05, 2.15, 0.5, 1.15], [0.55, 2.65, 0.56, 1.15], [1.15, 3.45, 0.5, 1.0], [1.65, 4.4, 0.32, 0.75], [1.95, 5.25, 0.03, 0.3]], { crista: 0.35, p: 1.5 }),
    // vincos de raiva entre as sobrancelhas
    petala(noMasc, [[0.16, -0.9, 0.08, 1.0], [0.24, 0.1, 0.2, 1.4], [0.45, 1.0, 0.2, 1.2], [0.8, 1.75, 0.03, 0.5]], { tom: 0.45 }),
    // malar: meia-lua larga que desce da têmpora, passa por baixo do olho e morre no nariz
    petala(noMasc, [[6.6, 2.7, 0.05, 0.3], [6.35, 1.5, 0.36, 0.7], [5.85, 0.1, 0.56, 0.95], [4.95, -1.1, 0.72, 1.15], [3.6, -1.85, 0.7, 1.25], [2.2, -1.95, 0.48, 1.2], [1.05, -1.5, 0.05, 0.7]], { crista: 0.25, nv: 72, nu: 22, riscos: [[-0.3, 0.12, 0.1]] }),
    // borda viva do lado do rosto
    petala(noMasc, [[6.7, 2.9, 0.04, 0.25], [6.6, 1.3, 0.17, 0.5], [6.05, -0.35, 0.2, 0.55], [5.1, -1.8, 0.18, 0.5], [4.0, -2.65, 0.03, 0.25]], { nv: 48, nu: 10 }),
    // asa do nariz, ruga de cima dela e beiço que sobe em bico
    petala(noMasc, [[0.3, -3.85, 0.2, 2.5], [0.95, -3.45, 0.56, 2.3], [1.65, -2.85, 0.56, 1.55], [2.45, -2.25, 0.05, 0.55]], { crista: 0.15, nv: 36, nu: 18 }),
    petala(noMasc, [[0.5, -2.1, 0.06, 1.3], [1.0, -1.85, 0.24, 1.35], [1.6, -1.5, 0.03, 0.7]], { tom: 0.7, nv: 24 }),
    petala(noMasc, [[-0.05, -5.2, 0.3, 1.35], [0.85, -4.92, 0.46, 1.4], [1.75, -4.28, 0.5, 1.1], [2.6, -3.55, 0.38, 0.7], [3.3, -2.9, 0.03, 0.25]], { crista: 0.2, nv: 48, riscos: [[-0.35, 0.12, 0.1]] }),
  ];
  // nariz: ponte estreita e bulbo redondo
  const nariz = petala(noMasc, [[0, 0.6, 0.1, 0.7], [0, -0.4, 0.34, 1.3], [0, -1.25, 0.5, 1.75], [0, -2.1, 0.76, 2.3], [0, -2.95, 0.94, 2.75], [0, -3.7, 0.86, 2.85], [0, -4.2, 0.52, 2.3], [0, -4.5, 0.12, 1.5]], { p: 2.3, q: 0.6, nu: 26, nv: 64 });
  // testa: chapa inteira entre a sobrancelha e a gola do chifre, com duas chamas em relevo
  const cy = [[0.75, 3.35], [1.6, 4.35], [2.6, 5.35], [3.3, 5.75], [4.2, 5.0], [5.1, 4.0], [5.9, 3.1], [6.3, 2.5]], cresta = (x, y) => { const f = (c0, inc, w) => { const d = x - c0 - inc * (y - 2.4); return d < 0 ? Math.exp(-((d / (w * 0.55)) ** 2)) : Math.exp(-((d / w) ** 2)); }; return Math.max(f(2.35, 0.27, 0.62), 0.9 * f(3.85, 0.3, 0.6), 0.55 * f(5.2, 0.42, 0.4)); };
  const testa = gridSurface(84, 40, (i, j) => [lerp(0.75, 6.3, i / 84), j / 40, 0]).mask('tom', (v) => { const y0 = 0.55 + 0.53 * v.x, y1 = lerTab(cy, v.x)[0], y = lerp(y0, y1, v.y); return clamp((0.24 + 0.62 * cresta(v.x, y)) * S01(1.02, 0.9, v.y) * S01(-0.05, 0.3, v.y), 0, 1); }).warp((v) => { const y0 = 0.55 + 0.53 * v.x, y1 = lerTab(cy, v.x)[0], y = lerp(y0, y1, v.y), [p, n] = noMasc(v.x, y), b = Math.max(S01(0.92, 1, v.y), S01(0.95, 1, v.x / 6.3)); return va(p, vm(n, 0.42 + 0.62 * cresta(v.x, y) - 0.9 * b)); }).shade(60);
  return afina(join([nariz, ...noX([...D, testa])]));
});
// têmporas: a lâmina que continua a sobrancelha para trás, as duas chamas embaixo dela e a risca do maxilar
const temporas = cache('oni-temporas', { v: 3 }, () => join(noX([
  petala(noLado, [[-9.0, 8.7, 0.04, 0.25], [-7.6, 8.1, 0.42, 0.6], [-5.9, 7.1, 0.5, 0.75], [-4.5, 5.85, 0.46, 0.85], [-3.4, 4.35, 0.34, 0.9], [-2.7, 3.1, 0.24, 0.8], [-2.15, 2.2, 0.04, 0.4]], { crista: 0.3, nv: 60, vira: false }),
  petala(noLado, [[-7.9, 7.1, 0.05, 0.25], [-6.9, 6.35, 0.46, 0.6], [-5.7, 5.1, 0.62, 0.75], [-4.9, 4.1, 0.5, 0.65], [-4.3, 3.1, 0.04, 0.3]], { crista: -0.2, vira: false, riscos: [[0.25, 0.14, 0.12]] }),
  petala(noLado, [[-7.1, 5.0, 0.04, 0.2], [-6.2, 4.3, 0.34, 0.45], [-5.4, 3.3, 0.3, 0.45], [-4.8, 2.3, 0.03, 0.2]], { vira: false, tom: 0.8 }),
])));
const queixo = cache('oni-queixo', { v: 5 }, () => join(noX([
  petala(noQueixo, [[-0.05, -8.3, 0.62, 1.1], [0.7, -8.4, 0.6, 1.1], [1.32, -8.8, 0.55, 1.0], [1.75, -9.4, 0.36, 0.8], [1.95, -10.1, 0.03, 0.3]], { crista: 0.1, p: 3, q: 0.5, nv: 40, nu: 22, riscos: [[-0.45, 0.1, 0.08], [0.4, 0.08, 0.08]] }),
  petala(noQueixo, [[1.0, -8.35, 0.1, 0.8], [1.85, -8.35, 0.3, 0.95], [2.5, -8.05, 0.18, 0.6], [2.95, -7.7, 0.02, 0.2]], { nv: 28, p: 2.4, q: 0.6 }),
])));
/* maxilar: risca de laca escura do queixo até a orelha, com fio de ouro na borda */
const MAXILAR = [[2.0, -9.05, -1.0], [3.1, -8.0, -2.7], [4.25, -6.5, -4.6], [4.95, -5.0, -6.1], [5.35, -3.9, -7.1]];
const maxilar = cache('oni-maxilar', { MAXILAR, v: 2 }, () => { const c = curve(MAXILAR), nu = 12, nv = 40; return join(noX([gridSurface(nu, nv, (i, j) => [i / nu * 2 - 1, j / nv, 0], { flip: true }).mask('tom', (v) => 0.1 + 0.2 * (1 - v.x * v.x)).warp((v) => { const p = c.at(v.y), T = vn(c.tangent(v.y)), N = vn(vx(T, vn(vx([0.75, 0.1, 0.65], T)))), B = vn(vx(N, T)), w = 0.42 * S01(-0.04, 0.12, v.y) * S01(1.05, 0.75, v.y); return va(p, va(vm(B, v.x * w), vm(N, 0.42 * (1 - Math.abs(v.x) ** 1.8)))); }).shade(66)])); });
/* dentes e presas */
const dente = (L, achata = 0.8) => tube(L, { segments: 14, steps: 14, caps: 'round', flat: achata });
const presas = cache('oni-presas', { v: 4 }, () => {
  const L = [];
  // presas grandes: meia-lua fina que sai do canto do queixo e sobe por fora da boca, com anéis de crescimento perto da base
  const c = curve([[2.0, -8.1, -0.75, 0.24], [2.55, -7.45, -1.05, 0.37], [3.3, -6.5, -1.5, 0.41], [4.0, -5.3, -1.9, 0.38], [4.42, -4.05, -2.05, 0.29], [4.52, -3.0, -1.95, 0.16], [4.42, -2.2, -1.7, 0.02]]);
  L.push(gridSurface(36, 64, (i, j) => { const t = j / 64, a = i / 36 * TAU, p = c.at(t), T = vn(c.tangent(t)), X = vn(vx(T, [0, 0, 1])), Y = vx(X, T), r = c.radius(t) * (1 + 0.03 * Math.sin(t * 58) * S01(0.55, 0.05, t) + 0.05 * Math.max(0, Math.cos(a * 5 + t * 2)) * S01(0.95, 0.2, t)); return va(p, va(vm(X, Math.cos(a) * r), vm(Y, Math.sin(a) * r * 1.1))); }, { wrapU: true, flip: true }));
  // esporão fino por trás da presa
  L.push(dente([[4.95, -5.5, -4.2, 0.16], [5.3, -4.4, -3.9, 0.19], [5.45, -3.4, -3.4, 0.13], [5.4, -2.6, -2.9, 0.02]]));
  // caninos de baixo, fortes e inclinados para a frente; de cima, menores
  L.push(dente([[1.95, -7.6, -0.75, 0.3], [2.02, -6.8, -0.3, 0.36], [2.06, -5.9, 0.1, 0.25], [2.05, -5.15, 0.3, 0.02]]));
  L.push(dente([[1.5, -4.9, 0.1, 0.22], [1.48, -5.4, 0.25, 0.2], [1.42, -5.95, 0.2, 0.02]]));
  for (const [x, a] of [[0.27, 0.5], [0.79, 0.46], [1.3, 0.42]]) L.push(dente([[x, -7.25, -0.2 - x * 0.16, 0.24], [x, -6.85, -0.12 - x * 0.16, 0.25], [x, -6.85 + a, -0.16 - x * 0.16, 0.14]], 0.7));
  for (const [x, a] of [[0.27, 0.42], [0.79, 0.4]]) L.push(dente([[x, -5.05, 0.3 - x * 0.14, 0.22], [x, -5.3, 0.36 - x * 0.14, 0.23], [x, -5.1 - a, 0.3 - x * 0.14, 0.12]], 0.7));
  return join(noX(L));
});
// gengivas e língua
const gengiva = cache('oni-gengiva', { v: 4 }, () => join([
  tube([-2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7].map((x) => [x, -4.95 + 0.06 * x * x, 0.1 - 0.09 * x * x, 0.34]), { segments: 14, steps: 60, caps: 'round' }),
  tube([-2.5, -1.7, -0.9, 0, 0.9, 1.7, 2.5].map((x) => [x, -7.45 - 0.05 * x * x, -0.75 - 0.12 * x * x, 0.36]), { segments: 14, steps: 60, caps: 'round' }),
  sdf.ellipsoid(1.6, 0.5, 2.3).at(0, -6.6, -2.6).sub(sdf.capsule([0, -6.1, -4.6], [0, -6.08, -0.2], 0.12), 0.25).mesh({ res: 0.14 }),
]));
/* frisos de ouro: beiço de baixo, maxilar e a borda do lábio de cima */
const LABIO = [[0, -5.72], [0.8, -5.5], [1.65, -4.9], [2.4, -4.2], [3.0, -3.45], [3.3, -2.95]];
const frisoRosto = cache('oni-friso-rosto', { MAXILAR, LABIO, v: 5 }, () => join(noX([
  // beiço de baixo em arco, a risca que contorna a presa e a borda do maxilar
  fio([[0, -7.05, 0.62, 0.17], [0.6, -7.08, 0.56, 0.18], [1.2, -7.3, 0.38, 0.18], [1.75, -7.75, 0.1, 0.18], [2.25, -8.12, -0.25, 0.15], [2.8, -8.2, -0.75, 0.06]], 0.17),
  fio([[2.35, -8.45, -1.0, 0.08], [3.25, -7.6, -1.9, 0.16], [4.15, -6.2, -2.75, 0.17], [4.7, -4.6, -3.1, 0.15], [4.85, -3.2, -3.1, 0.1], [4.75, -2.4, -2.9, 0.03]], 0.15),
  fio(MAXILAR.map(([x, y, z], i) => [x + 0.16, y - 0.46, z + 0.1, [0.1, 0.18, 0.18, 0.16, 0.08][i]]), 0.16),
  fio(LABIO.map(([x, y], i) => [x, y, casca(x, y) + 0.62 - 0.13 * x, i > 4 ? 0.03 : 0.12]), 0.12),
])));
/* chifres com estrias ao comprido, que somem perto da ponta, saindo de um colar preto */
const eixoChifre = [[3.2, 4.4, -2.6, 1.5], [4.7, 5.15, -1.5, 1.58], [6.4, 6.15, -0.8, 1.58], [8.1, 7.75, -0.55, 1.48], [9.4, 9.8, -0.7, 1.3], [10.1, 12.3, -1.2, 1.05], [10.2, 15.0, -1.8, 0.7], [9.9, 18.2, -2.3, 0.03]];
const chifre = cache('oni-chifre', eixoChifre, () => {
  const c = curve(eixoChifre), nu = 110, nv = 130;
  const r0 = rng(7), F = Array.from({ length: 15 }, (_, i) => ({ a: (i + r0.range(-0.25, 0.25)) / 15 * TAU, w: r0.range(0.07, 0.16), h: r0.range(0.45, 1), t: r0.range(0.5, 0.95), f: r0.range(-0.5, 0.5) }));
  return gridSurface(nu, nv, (i, j) => {
    const t = j / nv, a = i / nu * TAU, p = c.at(t), T = vn(c.tangent(t)), X = vn(vx(T, [0, 0, 1])), Y = vx(X, T); let r = c.radius(t);
    let d = 0; for (const f of F) { let q = a - f.a - f.f * t; q = Math.atan2(Math.sin(q), Math.cos(q)); d += f.h * Math.exp(-((q / f.w) ** 2)) * S01(f.t, f.t * 0.35, t); }
    d = 0.06 - d * 0.13 + 0.035 * noise(a * 3, t * 26, 3) * S01(0.9, 0.3, t); r *= 1 + d * (r / 1.6) ** 0.4;
    return va(p, va(vm(X, Math.cos(a) * r), vm(Y, Math.sin(a) * r)));
  }, { wrapU: true, flip: true });
});
const colarChifre = cache('oni-colar-chifre', eixoChifre, () => {
  const c = curve(eixoChifre), T = vn(vs(c.at(0.2), c.at(0.05))), X = vn(vx(T, [0, 0, 1])), Y = vx(X, T), p = c.at(0.13), n = 84;
  const P = [[1.56, 0.6], [1.8, 0.72], [1.96, 0.62], [2.02, 0.42], [1.92, 0.27], [1.96, 0.15], [2.1, 0], [2.18, -0.26], [2.2, -1.0], [2.0, -2.2]];
  return gridSurface(n, P.length - 1, (i, j) => { const a = i / n * TAU, q = 1 + 0.03 * Math.sin(a * 3 + 1) + 0.012 * Math.sin(a * 17), [r, h] = P[j]; return va(p, va(vm(T, h), va(vm(X, Math.cos(a) * r * q), vm(Y, Math.sin(a) * r * q)))); }, { wrapU: true }).shade(35);
});
/* placa preta da testa: escamas em V, uma por cima da outra, com aresta no meio e filete de ouro na borda de baixo */
const ztesta = (x, y) => casca(x * 0.9, y) + 0.1;
const ESC = [[4.5, 2.7, 3.6], [6.7, 2.75, 3.1], [8.6, 2.6, 2.7], [10.2, 2.2, 1.9]].map(([y, w, a]) => { const q = [[0, y], [w * 0.36, y + 0.85], [w * 0.62, y + 1.75], [w, y + 2.35], [w * 0.95, y + a * 0.95], [w * 0.5, y + a * 1.12], [0, y + a * 1.2]]; return { y, w, a, P: [...q, ...q.slice(1, -1).reverse().map(([x, b]) => [-x, b])] }; });
const zesc = (e, y) => 0.18 + 0.3 * S01(e.y + e.a, e.y, y);
const cristaTesta = cache('oni-crista-testa', { v: 3 }, () => petala(noMasc, [[0, 3.1, 0.06, 0.8], [0, 4.6, 0.7, 1.6], [0, 6.6, 1.2, 2.0], [0, 8.8, 1.15, 1.9], [0, 10.8, 0.7, 1.4], [0, 12.2, 0.05, 0.3]], { p: 1.4, q: 0.8, nv: 48, nu: 14, riscos: [[0.55, 0.1, 0.08], [-0.55, 0.1, 0.08]] }));
const escamas = cache('oni-escamas', () => join(ESC.map((e) => chisel(e.P, { rise: 0.42, wall: 0.18, lip: 0.08, step: 0.16, cut: [[0.4, 0.6]], back: 'none' }).refine({ edge: 0.3 }).warp((v) => [v.x, v.y, ztesta(v.x, v.y) + v.z + zesc(e, v.y)]))));
/* olho em brasa: amêndoa pequena com o miolo quase branco, funda na órbita preta */
const OLHO = [2.86, -0.2], GOLHO = 19;
const olhos = cache('oni-olhos', { OLHO, GOLHO }, () => join(noX([sdf.ellipsoid(0.86, 0.36, 0.45).rotate(0, 0, GOLHO).at(OLHO[0], OLHO[1], casca(...OLHO) - 0.62).mesh({ res: 0.06 })])));
const miolo = cache('oni-miolo', { OLHO, GOLHO }, () => join(noX([sdf.ellipsoid(0.6, 0.2, 0.4).rotate(0, 0, GOLHO).at(OLHO[0] - 0.05, OLHO[1] - 0.02, casca(...OLHO) - 0.46).mesh({ res: 0.05 })])));
const palpebra = cache('oni-palpebra', { OLHO, GOLHO }, () => join(noX([tube(Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU, x = 1.04 * Math.cos(a), y = 0.45 * Math.sin(a) * (1 - 0.25 * Math.cos(a) ** 2), g = GOLHO * DEG, X = OLHO[0] + x * Math.cos(g) - y * Math.sin(g), Y = OLHO[1] + x * Math.sin(g) + y * Math.cos(g); return [X, Y, casca(X, Y) - 0.42]; }), { radius: 0.17, segments: 10, steps: 90, closed: true })])));
/* orelha de ouro do quadro de lado: argola em gota deitada na cabeça, duas folhas dentro, nó, argolinha e pingo pendurados */
const orelha = cache('oni-orelha', { v: 4 }, () => {
  const P = (s, y, h = 0) => { const [z, b] = doLado(s, y), [p, n] = noLado(z, b); return va(p, vm(n, h)); }, G = [[441.4, 49.5], [445.9, 51.2], [448.2, 55.4], [448.2, 60], [446.4, 64.6], [441.8, 69.3], [436.2, 64.2], [434.1, 59.2], [434.7, 53.8], [437.6, 50.6]];
  const L = [tube(G.map(([s, y]) => P(s, y, 0.28)), { radius: 0.19, segments: 12, steps: 130, closed: true, flat: 0.8 }), tube(G.map(([s, y]) => P(441.2 + (s - 441.2) * 0.8, 58.8 + (y - 58.8) * 0.82, 0.2)), { radius: 0.09, segments: 8, steps: 110, closed: true })];
  const f = (C, r) => tube(C.map(([s, y, k]) => [...P(s, y, 0.08), r * k]), { segments: 10, steps: 26, caps: 'round', flat: 0.7 });
  L.push(f([[440.6, 52.6, 0.3], [438.8, 55.4, 1], [438, 58.6, 1.1], [438.8, 61.6, 0.3]], 0.36), f([[446, 56.2, 0.3], [446.2, 59, 1], [444.9, 62.2, 1], [443.2, 63.8, 0.2]], 0.36), f([[442, 54, 0.2], [443, 57, 0.7], [441.6, 60.2, 0.8], [441.8, 64, 0.2]], 0.24));
  const pz = (s, y, dx) => { const [z, b] = doLado(s, y); return [ladoX(b, z) + dx, b, z]; }, a = pz(441.6, 72.4, 0.75), nó = pz(441.7, 69.6, 0.6), g = pz(441.2, 78.3, 0.7);
  L.push(bola(0.42, 7).move(...nó), torus(0.92, 0.25, { segments: 44, sides: 12 }).rotate(90, 0, 0).rotate(0, 78, 0).move(...a), torus(0.52, 0.12, { segments: 30, sides: 8 }).rotate(90, 0, 0).rotate(0, 78, 0).move(a[0] + 0.05, a[1], a[2]), bola(0.24, 6).move(a[0], a[1] - 1.12, a[2]), lathe([[0.02, 0.2], [0.17, 0.1], [0.34, -0.45], [0.24, -0.9], [0.02, -1.2]], { segments: 14 }).move(g[0], g[1] + 0.4, g[2]));
  return join(noX([join(L)]));
});
function cabeca() {
  const P = (n, m, mt, o) => add(n, naCabeca(m), mt, o);
  P('Máscara', join([mascara, temporas, maxilar]), MT.mascara); P('Fundo da máscara', fundoMasc, MT.orbita); P('Queixo da máscara', queixo, MT.mascara);
  P('Cabeça', cranio, MT.couro);
  P('Presas', presas, MT.marfim); P('Gengivas e língua', gengiva, MT.carne);
  P('Chifres', join(noX([chifre])), MT.chifre); P('Colares dos chifres', join(noX([colarChifre])), MT.ferro);
  P('Placa da testa', escamas, MT.couro); P('Crista da testa', cristaTesta, MT.lilas); P('Filetes do rosto', join([frisoRosto, orelha]), MT.ouro);
  P('Olhos', olhos, MT.olho); P('Miolo dos olhos', miolo, MT.miolo); P('Pálpebras', palpebra, MT.ferro);
}
