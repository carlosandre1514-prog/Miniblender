/* ---------- coroa: traçada no quadro COROA REAL da folha. a = px até o eixo (1041,5), y = altura no quadro; 1 px = 1,5 mm ---------- */
const PKC = 0.0015, CRY = (y) => 1.951 + (548 - y) * PKC;
// superfície da coroa: elipse em volta da cabeça que abre para cima; atrás ela passa por fora do cabelo
const naCoroa = (th, y, h = 0) => { const t = (y - 1.97) / 0.15, f = 1 + 0.17 * t, a = 0.0945 * f, b = (Math.cos(th) > 0 ? 0.124 : 0.176) * (1 + 0.1 * t), s = Math.sin(th), c = Math.cos(th), n = vn([s / a, -0.16, c / b]); return va([a * s, y, 0.045 + b * c], vm(n, h)); };
const CM = mapa(PKC, (x, y, h = 0) => { const Y = CRY(y), a = 0.0945 * (1 + 0.17 * (Y - 1.97) / 0.15), s = clamp(x * PKC / a, -1.35, 1.35), th = Math.abs(s) < 0.94 ? Math.asin(s) : Math.sign(s) * (Math.asin(0.94) + (Math.abs(s) - 0.94) * 2.9); return naCoroa(th, Y, h); }, true);
const doisLados = (L) => { const m = join(L); return [m, espelha(m)]; };
const COROA = cache('rei-coroa8', [], () => {
  const O = [], G = [], K = [], V_ = [], lado = [], um = (P) => P.map((p) => [-p[0], ...p.slice(1)]);
  // espinho do meio e moldura da gema
  O.push(lamina([[-25, 490], [-16, 475], [-9.5, 460], [-0.2, 430]], [[25, 490], [16, 475], [9.5, 460], [0.2, 430]], CM, { e: 0.16, n: 26 }));
  const LOS = [[0, 471.5], [7, 479, 1], [14.2, 491], [9.4, 506, 1], [0, 524.5], [-9.4, 506, 1], [-14.2, 491], [-7, 479, 1]];
  O.push(moldura(LOS.map(([x, y, c]) => [x * PKC, CRY(y), ...(c ? [c] : [])]), Object.assign((x, y, h) => CM(x / PKC, 548 - (y - 1.951) / PKC, h + 0.0075), { k: 1 }), { w: 0.0054, a: 0.0056, e: 0.009, perfil: FRISO, passo: 0.0016 }));
  K.push(enche(contorno(LOS.map(([x, y, c]) => [x * PKC, CRY(y), ...(c ? [c] : [])]), 0.003), 0.004).warp((v) => CM(v.x / PKC, 548 - (v.y - 1.951) / PKC, 0.0072)));
  G.push(gema([[0, 475.4], [10.6, 490.4], [0, 517.6], [-10.6, 490.4]], sobe(CM, 0.0085), { alto: 0.3, mesa: 0.42, c: [0, 492] }));
  // braços do V e ponta na testa
  lado.push(tira([[34, 487, 2], [26, 491.5, 5.2], [16.5, 503, 6.4], [10.5, 517, 6.2], [8, 530, 4.4]], CM, { alto: 0.004, a: 0.4 }));
  lado.push(lamina([[9.6, 526], [6, 536], [0.05, 549]], [[3.6, 529], [2.2, 534], [0, 539]], sobe(CM, 0.0035), { e: 0.42 }));
  O.push(tira([[0, 524, 2.4], [0, 531, 3.6], [0, 540, 1.6]], CM, { alto: 0.005, perfil: 'gume', a: 0.6 })); G.push(bola(0.0023, 4).scale(1, 1, 0.7).move(...CM(0, 529.5, 0.0085)));
  // olhos vazados: pálpebra de cima, de baixo e o gancho
  lado.push(tira([[46, 508, 0.8], [40.5, 501, 3.4], [32, 499.4, 4.4], [22, 504.5, 4.6], [14, 514.5, 4], [9.4, 528, 1.6]], CM, { alto: 0.0055 }));
  lado.push(tira([[45, 505.5, 1], [38.5, 514.5, 3.8], [30, 519.4, 4], [21, 523.4, 3]], CM, { alto: 0.0045 }), tira([[22, 520, 1.4], [16.4, 524, 3], [10.4, 530, 0.8]], CM, { alto: 0.0055 }), tira([[18.4, 515, 0.6], [20.6, 520.5, 2.6], [22.6, 526, 0.8]], CM, { alto: 0.0065, perfil: 'gume' }));
  const olho = gema([[40, 507], [32, 503.2], [23, 507.4], [15, 518.4], [24, 519], [34, 514.4]], sobe(CM, 0.0012), { alto: 0.12, mesa: 0.5 }); V_.push(olho, espelha(olho));
  // janela do lado, com o elo de cima e a garra de baixo
  const JN = [[53.5, 477.4], [59, 491], [48, 505.6], [38.6, 497], [46.4, 488.4, 1]]; lado.push(moldura(JN.map(([x, y, c]) => [x * PKC, CRY(y), ...(c ? [c] : [])]), Object.assign((x, y, h) => CM(x / PKC, 548 - (y - 1.951) / PKC, h + 0.0045), { k: 1 }), { w: 0.0042, a: 0.0042, e: 0.006, perfil: FILETE, passo: 0.0016 }));
  const jan = gema([[53, 482], [56, 491], [48, 501.6], [42.4, 496.6], [47.6, 490.4]], sobe(CM, 0.0014), { alto: 0.1, mesa: 0.5 }); V_.push(jan, espelha(jan));
  lado.push(tira([[54, 476, 1], [49.4, 484.6, 3.6], [42, 488.6, 3.6], [33, 488, 1.8]], CM, { alto: 0.0062, perfil: 'gume', a: 0.5 }), tira([[41, 510, 1.6], [47.6, 512, 4.8], [52.6, 515, 4], [55, 522, 0.4]], CM, { alto: 0.005, perfil: 'gume', a: 0.4 }));
  // espinhos: o de dentro, o alto e o de fora
  lado.push(lamina([[36.8, 490], [38, 470], [37.4, 448]], [[21, 484], [29.4, 470], [37, 449]], sobe(CM, 0.001), { e: 0.3 }));
  lado.push(lamina([[62, 489], [64.4, 462], [65.6, 435]], [[49, 478], [57, 459], [65, 436]], CM, { e: 0.3 }));
  lado.push(lamina([[55, 515], [68, 497], [73.6, 479], [76.6, 455]], [[49.6, 511], [59.6, 488], [69, 472], [76, 456]], sobe(CM, 0.0015), { e: 0.32, n: 26 }));
  // aro de trás: faixa que some no cabelo, com dois espinhos e a lâmina que sai para trás
  const kA = 0.13, TR = (P, o) => tira(P.map(([g, y, w]) => [g * DEG * kA, y, w]), mapa(1, (x, y, h) => naCoroa(x / kA, y, h)), { passo: 0.003, ...o }), LR = (A, B, o) => lamina(A.map(([g, y]) => [g * DEG * kA, y]), B.map(([g, y]) => [g * DEG * kA, y]), mapa(1, (x, y, h) => naCoroa(x / kA, y, h)), o);
  lado.push(TR([[62, 2.012, 0.004], [82, 2.004, 0.013], [108, 1.99, 0.014], [134, 1.982, 0.011], [152, 1.99, 0.003]], { a: 0.32 }));
  lado.push(LR([[88, 2.0], [94, 2.03], [101, 2.066]], [[104, 1.996], [103, 2.03], [101.4, 2.065]], { e: 0.34 }), LR([[116, 1.99], [124, 2.018], [134, 2.056]], [[134, 1.984], [135, 2.016], [134.4, 2.055]], { e: 0.34 }), LR([[128, 1.99], [142, 2.004], [158, 2.036]], [[134, 1.974], [148, 1.984], [158.6, 2.034]], { e: 0.3 }));
  O.push(...doisLados(lado));
  // fundo de aço azul-noite por trás das partes vazadas
  const CH = [[0, 476], [20, 488, 1], [36, 489], [50, 480], [60, 487], [63, 497, 1], [55, 513], [44, 512, 1], [36, 519, 1], [20, 526, 1], [8, 532], [0, 542], [-8, 532], [-20, 526, 1], [-36, 519, 1], [-44, 512, 1], [-55, 513], [-63, 497, 1], [-60, 487], [-50, 480], [-36, 489], [-20, 488, 1]].map(([x, y, c]) => [x * PKC, CRY(y), ...(c ? [c] : [])]);
  const cch = contorno(CH, 0.004), fch = enche(cch, 0.005), noCh = (d) => (v) => CM(v.x / PKC, 548 - (v.y - 1.951) / PKC, d); K.push(fch.warp(noCh(0.0002)), fch.flip().warp(noCh(-0.0022)));
  const baixa = (m) => m.move(0, -0.007, 0);
  return { ouro: baixa(join(O).shade(40)), gema: baixa(join(G)), escuro: baixa(join(K).shade(40)), vidro: baixa(join(V_)) };
});
