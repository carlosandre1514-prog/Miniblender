/* ---------- juba: mechas maciças e pontudas traçadas uma a uma nos quadros de costas, de frente e de lado da referência ---------- */
// X a partir do meio da cabeça (+ = lado esquerdo dele) e y em pontos da imagem (334 = 1 m); zs é o fundo lido no quadro de lado
const hp = (X, y, zs) => [X / 334, (690 - y) / 334, 0.095 + (zs - 436) / 334];
// casco da juba por trás: y, fundo do meio, meia largura e quanto os lados vêm para a frente
const CASCO = [[13, 432, 7, 4], [15.5, 421, 15, 9], [20, 406, 22, 20], [26, 395, 25, 33], [33, 387, 27, 42], [42, 379, 30, 48], [52, 372, 34, 50], [62, 365, 38, 50], [72, 358, 41, 48], [82, 351, 43, 44], [92, 346, 43, 36], [102, 342, 40, 26], [115, 338, 37, 14], [130, 334, 34, 8], [150, 330, 29, 5], [170, 327, 20, 3], [205, 325, 11, 0]];
const pCasco = (X, y) => { const [z, w, f] = lerTab(CASCO, clamp(y, 13, 205)), q = Math.abs(X) / w; return hp(X, y, z + f * (q < 1 ? q ** 2.2 : Math.max(-0.12, 1 + 0.9 * (q - 1) - 2.6 * (q - 1) ** 1.35))); };
const nCasco = (X, y) => { const e = 0.8, a = vs(pCasco(X + e, y), pCasco(X - e, y)), b = vs(pCasco(X, y + e), pCasco(X, y - e)); return vn(vx(a, b)); };
const noCasco = (X, y, h = 0) => va(pCasco(X, y), vm(nCasco(X, y), h));
/* uma mecha: seção de lente com sulcos ao comprido, larga no meio e pontuda no fim */
const mecha = (L, w, { esp = 0.36, sulcos = 5, fase = 0, nu = 14, nv = 22, raiz = 0.45, pico = 0.35 } = {}) => {
  // L: [ponto, normal de fora]
  const n = L.length - 1, C = curve(L.map((q) => q[0])), N = curve(L.map((q) => q[1]));
  return gridSurface(nu, nv, (i, j) => {
    const t = j / nv, a = i / nu * TAU, p = C.at(t), T = vn(C.tangent(Math.min(t, 0.999))), n0 = N.at(t), B = vn(vx(T, n0)), O = vx(B, T);
    const f = t < pico ? lerp(raiz, 1, Math.sin(t / pico * Math.PI / 2)) : Math.max(0, 1 - ((t - pico) / (1 - pico)) ** 1.9) ** 0.9;
    const c = Math.cos(a), s = Math.sin(a), g = 1 + (s > -0.2 ? 0.26 * Math.cos(sulcos * c * 2.6 + fase) : 0);
    return va(p, va(vm(B, c * w * f * 0.5), vm(O, (Math.sign(s) * Math.abs(s) ** 0.8) * w * f * esp * 0.5 * g)));
  }, { wrapU: true, flip: true });
};
/* feixe: a mecha principal e outras mais finas que saem junto e se abrem na ponta */
const feixe = (R, P, N, w, { m = 3, abre = 1, nv = 24, nu = 12 } = {}) => {
  const C = curve(P), Q = curve(N), L = [], linha = (len, off, sai, sobe, tor) => Array.from({ length: 13 }, (_, i) => { const t = i / 12, u = t * len, p = C.at(u), n = vn(Q.at(u)), T = vn(C.tangent(Math.min(u, 0.999))), B = vn(vx(T, n)), c = tor * t; return [va(p, va(vm(B, off * (0.45 + 0.75 * t) + sai * S01(0.45, 1, t) ** 1.6), vm(n, sobe * S01(0, 0.25, t)))), vn(va(vm(n, Math.cos(c)), vm(B, Math.sin(c))))]; });
  L.push(mecha(linha(1, 0, 0, 0, R.range(-0.35, 0.35)), w * 0.86, { esp: 0.56, fase: R.range(0, 6.28), sulcos: R.int(3, 5), pico: R.range(0.28, 0.45), nu, nv, raiz: 0.4 }));
  for (let k = 1; k < m; k++) { const l = k % 2 ? 1 : -1, w2 = w * R.range(0.36, 0.62); L.push(mecha(linha(R.range(0.7, 0.98), l * w * R.range(0.26, 0.46), l * w * R.range(0.05, 0.6) * abre, w * R.range(-0.2, 0.16), l * R.range(0.1, 0.6)), w2, { esp: 0.66, fase: R.range(0, 6.28), sulcos: R.int(2, 4), pico: R.range(0.25, 0.5), nu: 10, nv, raiz: 0.35 })); }
  return L;
};
const vmx3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], reamostra3 = (P, n) => { const c = curve(P); return Array.from({ length: n }, (_, i) => c.at(i / (n - 1))); };
const px = 1 / 334, meioC = (y) => 672 + 10 * S01(90, 200, y);
// costas: [altura sobre o casco, largura em pontos, traço]
const COSTAS = [
  [0.022, 11, [[671, 20], [660, 22], [653, 32], [648, 44], [640, 54], [631, 58], [624, 53]]], [0.02, 9, [[670, 21], [660, 30], [655, 44], [646, 57], [634, 63], [619, 67]]], [0.023, 16, [[672, 22], [664, 38], [657, 53], [647, 68], [636, 79], [622, 83], [611, 78], [606, 68]]],
  [0.015, 15, [[673, 25], [667, 44], [659, 60], [648, 77], [637, 88], [619, 98]]], [0.026, 12, [[673, 24], [667, 42], [661, 56], [661, 68], [655, 80], [650, 92], [653, 104]]], [0.03, 11, [[674, 23], [672, 42], [669, 56], [664, 68], [657, 78], [650, 85]]], [0.034, 7, [[676, 24], [681, 42], [684, 55], [677, 65], [668, 73], [660, 79]]], [0.025, 12, [[674, 23], [677, 38], [677, 52], [674, 66], [671, 82]]],
  [0.022, 12, [[678, 20], [689, 25], [696, 37], [702, 49], [712, 55], [723, 52], [730, 44], [726, 41]]], [0.021, 13, [[678, 22], [688, 36], [696, 52], [706, 65], [718, 75], [732, 78], [742, 76], [749, 70]]], [0.016, 15, [[678, 24], [686, 42], [694, 58], [704, 72], [716, 84], [729, 93], [744, 102]]], [0.027, 12, [[677, 25], [682, 44], [688, 60], [696, 74], [704, 86], [711, 99]]], [0.031, 8, [[680, 27], [689, 46], [697, 60], [699, 74], [694, 86]]],
  [0.017, 13, [[655, 74], [651, 90], [655, 102], [661, 112], [657, 122], [648, 129], [640, 129]]], [0.015, 14, [[663, 70], [662, 88], [667, 102], [671, 116], [667, 134], [661, 149], [649, 157]]], [0.021, 12, [[670, 76], [668, 94], [672, 108], [677, 122], [674, 138], [666, 152], [656, 158]]], [0.025, 11, [[677, 66], [674, 84], [677, 98], [681, 112], [680, 128], [674, 142], [667, 156], [668, 169]]],
  [0.024, 14, [[682, 56], [684, 74], [690, 88], [698, 100], [701, 114], [696, 130]]], [0.017, 15, [[694, 60], [701, 76], [707, 90], [711, 104], [715, 116], [723, 126], [731, 127], [739, 122]]], [0.014, 13, [[700, 84], [704, 102], [707, 118], [713, 133], [720, 146], [733, 155]]], [0.03, 7, [[687, 58], [683, 72], [678, 84], [671, 95]]],
  [0.012, 13, [[690, 96], [694, 114], [700, 130], [707, 143], [716, 153], [729, 158]]], [0.017, 14, [[684, 88], [688, 106], [691, 121], [697, 136], [703, 150], [708, 164], [713, 174], [721, 177]]], [0.014, 14, [[676, 96], [683, 114], [687, 130], [684, 146], [677, 158], [674, 170], [680, 184]]], [0.017, 19, [[686, 108], [690, 128], [689, 146], [691, 160], [692, 173], [688, 185], [681, 199]]], [0.01, 13, [[680, 128], [676, 146], [674, 160], [677, 172], [682, 184], [683, 195]]], [0.02, 8, [[694, 138], [699, 155], [699, 168], [695, 180], [686, 192]]],
];
// lados: [largura, traço em X, y, fundo]; saem da risca, passam por trás dos chifres e voam para trás
const LADO_D = [
  [11, [[-4, 17.5, 442], [-16, 17, 430], [-25, 21, 412], [-33, 29, 397], [-42, 32, 385], [-48, 25, 377]]], [13, [[-5, 19, 445], [-22, 25, 427], [-32, 36, 407], [-44, 48, 389], [-58, 56, 372], [-70, 54, 360], [-76, 47, 353]]], [15, [[-6, 21, 447], [-25, 33, 425], [-35, 48, 406], [-47, 63, 389], [-62, 76, 372], [-80, 83, 358], [-95, 78, 346]]],
  [15, [[-8, 23, 448], [-27, 41, 424], [-36, 56, 407], [-46, 72, 389], [-55, 88, 374], [-67, 101, 366]]], [10, [[-20, 32, 437], [-32, 48, 421], [-37, 60, 411], [-41, 72, 404], [-44, 84, 399]]], [8, [[-26, 42, 434], [-32, 57, 424], [-36, 67, 416], [-39, 78, 409]]], [7, [[-27, 52, 434], [-31, 62, 427], [-35, 74, 419]]],
];
const LADO_E = [
  [11, [[4, 17.5, 442], [15, 17, 430], [24, 23, 412], [31, 35, 398], [39, 46, 388], [47, 45, 382], [51, 37, 379]]], [12, [[5, 19, 445], [21, 26, 427], [29, 40, 408], [39, 54, 392], [50, 62, 380], [59, 59, 373]]], [14, [[6, 21, 447], [24, 34, 425], [33, 50, 405], [43, 66, 388], [54, 78, 374], [64, 78, 365], [71, 69, 359]]],
  [15, [[8, 23, 448], [26, 42, 423], [35, 58, 406], [43, 74, 389], [51, 90, 376], [58, 101, 369]]], [10, [[20, 32, 437], [31, 49, 421], [36, 61, 411], [40, 73, 404], [42, 85, 399]]], [8, [[26, 42, 434], [31, 57, 424], [35, 68, 416], [37, 79, 410]]], [7, [[27, 53, 434], [31, 63, 427], [34, 75, 420]]],
];
// arcos finos soltos por cima
const SOLTOS = [
  [3, [[0, 18, 441], [-10, 10.5, 436], [-18, 11.5, 429], [-26, 19, 419], [-31, 26, 411]]], [3.4, [[2, 18, 440], [6, 12, 434], [3, 8.5, 430]]], [3, [[9, 17, 438], [15, 13.5, 432], [12, 11.5, 428]]], [3, [[13, 17, 438], [23, 18, 428], [29, 26, 418]]], [5, [[-3, 18.5, 446], [-6, 12.5, 434], [-8, 9.5, 422], [-9, 11, 410]]], [4.6, [[1, 17, 428], [1, 12, 421], [4, 9.5, 416]]], [2.6, [[-3, 16, 424], [-9, 16.5, 408], [-14, 28, 393]]],
  [2.6, [[-38, 38, 398], [-46, 42, 384], [-50, 50, 377]]], [2.6, [[-54, 62, 380], [-62, 70, 368], [-64, 82, 364]]], [2.6, [[38, 40, 398], [47, 47, 384], [55, 66, 380]]],
];
const nLado = ([x, y, z]) => vn([x / 0.0075, (y - 1.85) / 0.02, (z - 0.035) / 0.014]);
const cabelo = (parte) => cache('oni-cabelo' + parte, { CASCO, COSTAS, LADO_D, LADO_E, SOLTOS, parte }, () => {
  const R = rng(41 + parte * 13), L = [], costa = (Tr, h) => { const Q = reamostra(smooth2(Tr, 6, false), 7).map(([x, y], i, A) => { const t = i / (A.length - 1), X = -(x - meioC(y)), H = h * 1.12 * (0.4 + 0.6 * S01(0, 0.25, t)) + 0.013 * S01(0.72, 1, t) ** 2; return [noCasco(X, y, H), nCasco(X, y)]; }); return [Q.map((q) => q[0]), Q.map((q) => q[1])]; };
  if (parte === 0) {
    // forro sulcado, para nunca aparecer a roupa entre as mechas
    L.push(gridSurface(96, 60, (i, j) => { const y = lerp(13.5, 172, (j / 60) ** 1.15), q = i / 96 * 2 - 1, w = lerTab(CASCO, y)[1]; return noCasco(q * w * 0.97, y, -0.013 + 0.0028 * Math.cos(q * 38 + 3 * noise(q * 3, y * 0.03, 1)) - 0.012 * S01(0.86, 1, Math.abs(q))); }, { flip: true }));
    // mechas de baixo, em fileiras
    for (const [y0, n, len] of [[22, 7, 58], [40, 8, 60], [58, 9, 60], [78, 9, 56], [98, 8, 52], [118, 7, 46], [138, 5, 40]]) for (let i = 0; i < n; i++) { const q0 = ((i + 0.5 + R.range(-0.3, 0.3)) / n * 2 - 1) * 0.92, l = len * R.range(0.8, 1.15), f = R.range(0, 6.28), A = R.range(1.5, 3.6), sai = R.range(0, 9) * Math.sign(q0) * Math.abs(q0), ys = Math.max(14, y0 + R.range(-6, 6)), w0 = lerTab(CASCO, ys)[1]; const Tr = Array.from({ length: 8 }, (_, k) => { const t = k / 7, y = Math.min(ys + l * t, 196), w = lerTab(CASCO, y)[1]; return [q0 * lerp(w0, w, 0.85) + A * Math.sin(t * 5 + f) * S01(0, 0.3, t) + sai * t ** 3, y]; }); const P = Tr.map(([X, y], k) => noCasco(X, y, -0.002 + 0.006 * S01(0, 2, k) + 0.003 * Math.sin(k + f))), N = Tr.map(([X, y]) => nCasco(X, y)); L.push(...feixe(R, P, N, R.range(9, 13) * px, { m: 2 })); }
  }
  if (parte === 1) for (const [h, w, Tr] of COSTAS) { const [P, N] = costa(Tr, h); L.push(...feixe(R, P, N, w * px, { m: w > 10 ? 4 : 3, nv: 28 })); }
  if (parte === 2) {
    for (const [l, G] of [[-1, LADO_D], [1, LADO_E]]) {
      const pts = (Tr) => reamostra3(Tr.map((q) => hp(...q)), 9);
      for (const [w, Tr] of G) { const P = pts(Tr); L.push(...feixe(R, P, P.map(nLado), w * px, { m: w > 10 ? 4 : 3, nv: 28 })); }
      // recheio entre as mechas traçadas
      for (let k = 0; k < 12; k++) { const i = k % (G.length - 1), t = R.range(0.25, 0.75), A = pts(G[i][1]), B = pts(G[i + 1][1]), P = A.map((a, j) => va(vmx3(a, B[j], t), [l * R.range(-0.004, 0.001), R.range(-0.003, 0.003), -0.012 * S01(3, 8, j) * R.range(0, 1)])); L.push(...feixe(R, P.slice(0, k % 3 ? 9 : 8), P.map(nLado).slice(0, k % 3 ? 9 : 8), R.range(9, 13) * px, { m: 2, abre: 0.6 })); }
    }
    for (const [w, Tr] of SOLTOS) { const P = reamostra3(Tr.map((q) => hp(...q)), 7); L.push(mecha(P.map((p) => [p, nLado(p)]), w * px, { esp: 0.6, sulcos: 2, nu: 8, nv: 20, raiz: 0.5 })); }
  }
  return join(L);
});
/* as duas mechas da testa, tiradas do quadro do rosto: [px, py, largura em px, quanto se afasta da máscara] */
const topete = cache('oni-topete', () => {
  const E = [[543, 40, 20, 0.6], [505, 48, 34, 1.5], [462, 78, 46, 2.2], [425, 135, 54, 2.5], [406, 215, 58, 2.5], [414, 300, 52, 2.4], [446, 378, 42, 2.1], [494, 438, 28, 1.7], [521, 480, 14, 1.4], [531, 514, 2, 1.2]];
  const D = [[552, 40, 20, 0.6], [592, 46, 34, 1.5], [640, 78, 50, 2.2], [676, 135, 58, 2.5], [688, 200, 58, 2.6], [672, 268, 52, 2.4], [636, 330, 42, 2.2], [600, 384, 30, 1.8], [581, 432, 17, 1.5], [596, 482, 2, 1.3]];
  const F = [[[545, 42, 8, 0.7], [488, 50, 14, 1.7], [436, 100, 16, 2.9], [396, 180, 14, 3.1], [388, 250, 10, 3], [398, 330, 2, 2.8]], [[552, 42, 8, 0.7], [610, 48, 14, 1.7], [668, 90, 16, 2.9], [704, 160, 15, 3.1], [708, 225, 9, 3], [690, 290, 2, 2.8]], [[548, 42, 8, 0.7], [520, 60, 12, 1.6], [480, 110, 14, 2.3], [462, 170, 12, 2.4], [470, 230, 8, 2.2], [492, 280, 1, 2]]];
  const R = rng(5), L = [], faz = (Q, m, wm) => { for (let k = 0; k < m; k++) { const q = m > 1 ? k / (m - 1) - 0.5 : 0; const P = Q.map(([x, y, w, d], i) => { const X = (x - 545) / 34.8, Y0 = (540 - y) / 34.8, Y = Y0 < 8 ? Y0 : 8 + (Y0 - 8) * 0.76, a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], t = i / (Q.length - 1), T = vn([b[0] - a[0], -(b[1] - a[1]), 0]), B = [T[1], -T[0], 0], z = casca(X * 0.95, Math.min(Y, 12.2)) + d + 0.28 * Math.cos(q * 5) - (Y > 11 ? 0.9 * (Y - 11) : 0); return [pCabeca(va([X, Y, z], vm(B, q * w / 34.8 * 0.62))), vn([X * 0.08 + 0.35 * q * B[0], Y > 11 ? 0.6 : 0.1 + 0.35 * q * B[1], 1])]; }); L.push(mecha(P, wm * (1 - 0.25 * Math.abs(q)), { esp: 0.4, sulcos: 5, fase: R.range(0, 6), pico: 0.42, raiz: 0.35, nv: 40, nu: 16 })); } };
  faz(E, 3, 0.0098); faz(D, 3, 0.0102); F.forEach((f) => faz(f, 1, 0.005));
  return join(L);
});
const juba = () => [0, 1, 2].forEach((i) => add(['Juba por baixo', 'Juba das costas', 'Juba dos lados'][i], cabelo(i), MT.cabelo)) ?? add('Mechas da testa', topete, MT.cabelo);
