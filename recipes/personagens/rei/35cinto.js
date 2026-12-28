/* ---------- colar e cinto: traçados nos quadros da folha ---------- */
const bCorpo = bvhOf(TRONCO);
// peito visto de frente, em px da folha: assenta no corpo e alisa a normal
const noPeito = (X, Y) => { const k = bCorpo.raycast([X, Y, 0.7], [0, 0, -1], 1.2); return k ? k.p : [X, Y, 0.06]; };
const suave = (X, Y) => { let z = 0, w = 0; for (const [dx, dy, p] of [[0, 0, 2], [0.012, 0, 1], [-0.012, 0, 1], [0, 0.012, 1], [0, -0.012, 1], [0.022, 0, 0.6], [-0.022, 0, 0.6]]) { z += noPeito(X + dx, Y + dy)[2] * p; w += p; } return z / w; };
const PEM = mapa(1 / PXM, (x, y, h = 0) => { const X = FX(x), Y = FY(y), e = 0.01, z = suave(X, Y), n = vn([-(suave(X + e, Y) - suave(X - e, Y)) / (2 * e), -(suave(X, Y + e) - suave(X, Y - e)) / (2 * e), 1]); return va([X, Y, z], vm(n, h)); }, true);
const cadaLado = (L) => { const m = join(L); return [m, espelha(m)]; };
const COLAR = cache('rei-colar2', [], () => {
  const O = [], G = [], K = [], C = [], t = (P, o) => tira(P.map(([x, y, w]) => [x + 0.5, y, w > 1.6 ? w * 0.8 : w]), PEM, o), d = [];
  // pano escuro do colar, dos dois lados do pingente até sumir debaixo das ombreiras
  const FAIXA = [[166, 107], [172, 101.4, 1], [181, 97.4, 1], [192, 94.6], [204, 96], [203, 112], [192, 117, 1], [180, 119, 1], [167, 117.4]]; const pl = chapa(FAIXA.map(([x, y, c]) => [x, y, ...(c ? [c] : [])]), sobe(PEM, 0.006), { alto: 0.003, bisel: 2.4, aresta: 1.4, passo: 1, friso: false, esp: 0.006, rel: (x, y) => 0.0018 * Math.sin((y - 0.35 * (x - 166)) * 1.5) }).placa; K.push(pl, espelha(pl.move(-1 / PXM, 0, 0)).move(-1 / PXM, 0, 0));
  d.push(t([[163.4, 111.4, 1.4], [167, 106.6, 3], [173, 100.8, 3.4], [181, 97, 3.4], [192, 93.6, 3], [204, 93, 2]], { alto: 0.0095, a: 0.55, perfil: 'cana' }), t([[165, 113.4, 1.4], [175, 111, 3.4], [184, 107.6, 3.4], [194, 102.6, 3], [205, 100, 2]], { alto: 0.0095, a: 0.5 }), t([[166.4, 117.6, 1.2], [175, 116.4, 4.6], [184, 113.2, 4.8], [193, 109, 3.6], [204, 107, 2]], { alto: 0.0095, a: 0.5 }), t([[168, 104.4, 0.6], [177, 102.6, 1.8], [186, 100, 1.8], [195, 97.6, 0.6]], { alto: 0.0105, perfil: 'gume' }));
  d.push(t([[188, 117, 1], [190.4, 113, 2.4], [193, 117.4, 2.4], [190, 122, 1]], { alto: 0.011, perfil: 'cana' }));
  // corrente grossa que fecha o colar por baixo
  const cr = corrente([[165, 121], [170, 123.4], [178, 123.4], [186, 121], [192.6, 116.4], [198, 110], [204, 104]].map(([x, y]) => PEM(x, y, 0.0105)), { r: 0.0078, fio: 0.0026, up: () => [0, 0, 1] }); d.push(cr);
  O.push(...cadaLado(d.map((m) => m.move(-0.5 / PXM, 0, 0))));
  // pingente: moldura de seis lados, gema clara e a lingueta de baixo
  const HX = [[161.5, 107], [167.6, 111.4], [167.6, 117.4], [161.5, 122.4], [155.4, 117.4], [155.4, 111.4]].map(([x, y]) => [x + 0.5, y]), PIN = quadroM(PEM(162, 114.6, 0.016), [1, 0, 0], [0, 1, -0.24]), PM = mapa(1 / PXM, (x, y, h = 0) => PIN((x - 162) / PXM, (114.6 - y) / PXM, h), true);
  O.push(moldura(HX, PM, { w: 2.4, a: 0.006, e: 0.009, passo: 0.6 })); K.push(enche(contorno(HX, 1), 1.2).warp((v) => PM(v.x, v.y, -0.002)).flip()); G.push(gema([[162, 109.6], [166, 112.6], [166, 116.6], [162, 119.8], [158, 116.6], [158, 112.6]], PM, { alto: 0.42, mesa: 0.5 }));
  O.push(tira([[162, 121, 1.4], [160.6, 124, 2], [162, 129.6, 1.2], [163.4, 124, 2], [162, 121, 1.4]], PM, { alto: 0.001, perfil: 'cana', a: 0.6, passo: 0.8 }), lamina([[159, 106], [160.6, 102.6]], [[165, 106], [163.4, 102.6]], PM, { e: 0.3, n: 6 }));
  return { ouro: join(O), gema: join(G), escuro: join(K).shade(50) };
});
/* cintura e saia: elipse que abre para baixo. y -> [meia largura, frente, costas] */
const ELS = [[0.2, 0.35, 0.25, 0.27], [0.4, 0.335, 0.243, 0.26], [0.6, 0.315, 0.233, 0.245], [0.7, 0.3, 0.226, 0.23], [0.8, 0.285, 0.218, 0.215], [0.9, 0.268, 0.21, 0.2], [1.0, 0.25, 0.2, 0.185], [1.1, 0.232, 0.19, 0.17], [1.2, 0.213, 0.178, 0.155], [1.28, 0.195, 0.165, 0.13], [1.32, 0.186, 0.156, 0.118], [1.36, 0.18, 0.148, 0.112], [1.4, 0.176, 0.143, 0.11], [1.46, 0.172, 0.136, 0.106]];
const elS = (y) => { let i = 0; while (i < ELS.length - 2 && ELS[i + 1][0] < y) i++; const a = ELS[i], b = ELS[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; };
const NS = (th, y, h = 0) => { const [a, bf, bb] = elS(y), [a2, f2] = elS(y - 0.02), s = Math.sin(th), c = Math.cos(th), b = c > 0 ? bf : bb, n = vn([s / a, ((a2 - a) + (f2 - bf)) / 0.04 / 0.2, c / b].map((v, i) => (i === 1 ? v : v))); return va([a * s, y, b * c], vm(n, h)); };
const deX = (X, Y) => { const a = elS(Y)[0], s = X / a, k = Math.abs(s); return k < 0.9 ? [Math.asin(s), 0] : [Math.sign(s) * (Math.asin(0.9) + (k - 0.9) * 1.7), Math.max(0, k - 1) * a * 0.35]; };
const SFM = mapa(1 / PXM, (x, y, h = 0) => { const X = FX(x), Y = FY(y), [th, e] = deX(X, Y); return NS(th, Y, h + e); }, true); // vista de frente, px da folha
const PKT = 0.002257, CTX = (x) => (x - 584) * PKT, CTY = (y) => 1.3615 + (636 - y) * 0.00221;
const CTM = mapa(PKT, (x, y, h = 0) => { const X = CTX(x), Y = CTY(y), [th, e] = deX(X, Y); return NS(th, Y, h + e); }, true); // quadro CINTO E FAIXAS
// fivela: chapa quase plana na frente do cinto, um pouco abaulada e deitada para trás
const FIVQ = quadroM([0, CTY(664), 0.196], [1, 0, 0], [0, 1, -0.12], { rx: 0.2, ry: 0.5 }), FIV = mapa(PKT, (x, y, h = 0) => FIVQ(CTX(x), CTY(y) - CTY(664), h), true);
const PLAQ = quadroM([0, CTY(765), 0.203], [1, 0, 0], [0, 1, 0.06], { rx: 0.24 }), PLQ = mapa(PKT, (x, y, h = 0) => PLAQ(CTX(x), CTY(y) - CTY(765), h), true);
const CINTO = cache('rei-cinto1', [], () => {
  const O = [], G = [], K = [], V_ = [], B = [], C = [], esp2 = (P) => [...P, ...P.slice().reverse().filter(([x]) => Math.abs(x - 584) > 0.6).map(([x, y, ...r]) => [1168 - x, y, ...r])];
  // faixa de couro em volta, com três voltas saltadas
  K.push(gridSurface(96, 14, (i, j) => { const t = j / 14, y = lerp(1.268, 1.392, t); return NS(i / 96 * TAU, y, 0.006 + 0.006 * Math.abs(Math.sin(t * Math.PI * 3)) ** 0.5 + 0.002 * Math.sin(i * 1.7 + t * 9)); }, { wrapU: true }));
  for (const [y, w, hh] of [[1.386, 0.012, 0.012], [1.352, 0.009, 0.013], [1.31, 0.009, 0.013], [1.272, 0.014, 0.012]]) O.push(tira(Array.from({ length: 48 }, (_, i) => [i / 48 * TAU * 0.2, y + 0.004 * Math.sin(i / 48 * TAU * 5), w]), mapa(1, (x, y_, h) => NS(x / 0.2, y_, h + hh)), { fechada: false, passo: 0.008, a: 0.4 }));
  // abas de couro acima do cinto e o pano azul das beiradas
  const ABA = [[614, 634], [612, 623], [620, 610, 1], [627, 607], [636, 613, 1], [645, 628], [640, 641]], ab = chapa(ABA, sobe(CTM, 0.01), { alto: 0.003, bisel: 4, aresta: 2.4, passo: 1.6, w: 2.4, a: 0.004, esp: 0.004, rel: (x, y) => 0.0016 * Math.sin((x * 0.7 + y * 0.5) * 0.55) }); K.push(...cadaLado([ab.placa])); O.push(...cadaLado([ab.friso]));
  // --- fivela: ponta de cima
  const lado = [], f = (P, o) => lado.push(tira(P, FIV, o));
  K.push(chapa(esp2([[584, 596], [594, 612], [603, 624], [612, 646], [628, 661], [612, 676], [598, 694], [584, 714]]), FIV, { alto: 0.002, bisel: 6, aresta: 3, passo: 2, esp: 0.02, friso: false }).placa);
  f([[584, 593.4, 1], [592, 608, 3.4], [600.6, 621, 4.4], [604, 634, 5], [610, 646, 4.6], [618, 652, 2]], { alto: 0.007, a: 0.55 }); O.push(tira([[584, 606, 1.4], [584, 620, 5], [584, 632, 4], [584, 640, 1]], FIV, { alto: 0.006, perfil: 'gume', a: 0.7 }));
  lado.push(lamina([[588.4, 627], [590, 616], [589, 606]], [[598.6, 625], [595, 616], [589.6, 607]], sobe(FIV, 0.004), { e: 0.34, n: 12 })); f([[587, 628, 1], [592.6, 626.6, 2.6], [599, 629, 1]], { alto: 0.005 }); const gr = gema(Array.from({ length: 8 }, (_, i) => [593.4 + 4.6 * Math.cos(i / 8 * TAU), 635 + 4.6 * Math.sin(i / 8 * TAU)]), sobe(FIV, 0.004), { alto: 0.4, mesa: 0.55 }); G.push(gr, espelha(gr));
  // chifres do lado de cima e pontas que apontam para as argolas
  lado.push(lamina([[606, 648], [612, 641], [617, 633.6]], [[618, 652], [619.4, 643], [617.4, 634]], sobe(FIV, 0.004), { e: 0.36, n: 12 }), lamina([[610, 655], [621, 656.4], [631.6, 661]], [[611, 668], [621, 665.4], [631.6, 661.6]], sobe(FIV, 0.005), { e: 0.36, n: 14 })); f([[605, 640, 1], [609, 636.6, 3.4], [613, 641, 1]], { alto: 0.008, perfil: 'cana' });
  // moldura grande, em dois aros, e a ponta de baixo
  f([[584, 636.6, 1.6], [590, 644, 3.6], [601, 651, 4.6], [608, 661, 5], [604.6, 675, 5], [596, 688, 4.6], [588, 698, 2]], { alto: 0.0105, a: 0.5 }); f([[604, 647, 1.4], [613.4, 657, 4], [611, 672, 5], [602, 690, 5.6], [592.6, 705, 5], [584.2, 718, 1]], { alto: 0.0075, a: 0.5 }); O.push(lamina([[576.6, 698], [580, 707], [583.8, 717]], [[591.4, 698], [588, 707], [584.2, 717]], sobe(FIV, 0.009), { e: 0.42, n: 12 }));
  // gema comprida, com a moldura fina e os cristais dos lados
  G.push(gema([[584, 641.6], [592, 656], [584, 681.6], [576, 656]], sobe(FIV, 0.011), { alto: 0.42, mesa: 0.44, c: [584, 657] })); O.push(moldura([[584, 638.6], [594, 656], [584, 685.6], [574, 656]], sobe(FIV, 0.009), { w: 2, a: 0.0055, e: 0.008, perfil: FILETE, passo: 0.8 }));
  const c1 = gema([[593.4, 671], [597, 663.6], [602.6, 659.4], [604, 664.6], [599, 675], [592.6, 684]], sobe(FIV, 0.004), { alto: 0.5, mesa: 0.4 }), c2 = gema([[586.4, 688], [590.6, 684], [588.4, 691], [584.6, 694]], sobe(FIV, 0.004), { alto: 0.5 }); G.push(c1, espelha(c1), c2); lado.push(lamina([[595, 657.4], [599.6, 652.6]], [[604.4, 657.6], [600.4, 652.6]], sobe(FIV, 0.005), { e: 0.4, n: 6 })); f([[600, 679, 0.8], [596, 685, 2.2], [588, 692, 1]], { alto: 0.007 });
  // --- argolas em forma de olho, dos lados
  const a = (P, o) => lado.push(tira(P, CTM, o)), eH = 0.017;
  a([[619, 648, 1.4], [626, 641, 5], [638, 635.4, 6], [652, 639, 6], [664, 647, 5], [676, 655, 3.6], [683, 654, 0.8]], { alto: eH, a: 0.55 }); a([[627, 668, 1], [633, 674.6, 5.4], [644, 678.4, 6.4], [656, 673.6, 6], [666, 664.6, 5], [675, 658, 1.4]], { alto: eH, a: 0.55 });
  lado.push(tira([[629.4, 653], [635, 646], [644, 645], [651.4, 651], [653, 660], [647, 668], [637, 669.6], [630, 664.6]].map((p) => [...p, 4.8]), sobe(CTM, eH + 0.001), { fechada: true, passo: 1.6, a: 0.55 })); const olho = gema([[632, 653], [640, 649], [648, 653.6], [648.6, 661], [641, 666], [633, 662.6]], sobe(CTM, eH - 0.002), { alto: 0.22, mesa: 0.55 }); V_.push(olho, espelha(olho));
  a([[652, 642, 1], [661, 636, 3], [668, 642.6, 0.8]], { alto: eH + 0.004, perfil: 'gume' }); a([[664, 660, 1.6], [674, 665, 3.4], [681, 662.6, 0.8]], { alto: eH, perfil: 'gume' }); K.push(...cadaLado([chapa([[620, 652], [640, 638, 1], [664, 650, 1], [676, 656], [660, 672, 1], [640, 676, 1], [626, 664]], CTM, { alto: 0.003, bisel: 5, aresta: 3, passo: 2.4, esp: 0.004, friso: false }).placa.move(0, 0, 0)]).map((m) => m));
  // --- ramos: dois galhos de ouro que caem dos lados, com folhas, e a corrente grossa
  a([[622, 678, 1.6], [630, 687, 5.4], [644, 695, 6.6], [660, 698.6, 6.4], [673, 694, 5.4], [686, 688, 4.4], [695, 692, 3.6], [702, 703, 0.8]], { alto: 0.021, a: 0.55 }); a([[634, 692, 1], [650, 701, 3.6], [668, 703, 3.6], [682, 700, 3.4], [690, 706, 4.6], [697, 719, 4.6], [704, 732, 4], [711, 742, 1.4]], { alto: 0.019, a: 0.55 });
  a([[640, 698, 1.2], [652, 707, 4.6], [664, 719, 5.4], [680, 729.6, 5.6], [696, 737, 4.6], [711, 742.6, 1]], { alto: 0.018, a: 0.55 }); a([[656, 703, 1], [666, 710, 3.6], [676, 720, 3.6], [690, 726, 0.8]], { alto: 0.02, perfil: 'gume' }); a([[672, 713, 0.8], [678, 708.4, 3], [675, 704.6, 0.8]], { alto: 0.021, perfil: 'gume' }); a([[698, 722, 1], [706, 727, 3], [713, 736, 3], [716, 744, 0.8]], { alto: 0.021, perfil: 'gume' });
  lado.push(lamina([[668, 690], [672, 684], [679, 680]], [[678, 694], [679, 687], [679.6, 680.6]], sobe(CTM, 0.022), { e: 0.36, n: 8 }), lamina([[704, 744], [710, 749], [711.6, 755]], [[713, 740], [714.4, 747], [712, 755]], sobe(CTM, 0.021), { e: 0.36, n: 8 }));
  a([[600, 699, 1], [610, 691, 3.8], [618, 684, 3.4], [619.6, 676, 0.8]], { alto: 0.02, a: 0.5 }); a([[592, 708, 1], [602, 702, 3.4], [608, 697, 2.6], [609.6, 703, 0.8]], { alto: 0.021 });
  const cr = [[619, 690], [627, 709], [640, 727], [655, 743], [672, 756], [690, 767], [707, 776], [724, 781], [738, 775]].map(([x, y], i) => CTM(x, y, 0.02 + 0.012 * Math.sin(i / 8 * Math.PI))); C.push(...cadaLado([corrente(cr, { r: 0.0092, fio: 0.0031, up: (p) => vn([p[0], 0, p[2]]) })])); lado.push(tira([[735, 769, 1.6], [742, 775, 5], [738, 784, 1]], sobe(CTM, 0.024), { perfil: 'cana', a: 0.6 }));
  // --- placas do tridente
  const T1 = [[573, 710], [561, 718], [549.6, 732], [560.6, 743], [573, 757], [580, 768], [584, 783]], T2 = [[553, 738], [547.6, 753], [557.6, 765, 1], [569, 776], [565.6, 788, 1], [574, 804, 1], [584, 823]], t1 = esp2(T1.map(([x, y, c]) => [x, y, ...(c ? [c] : [])])), t2 = esp2(T2.map(([x, y, c]) => [x, y, ...(c ? [c] : [])]));
  const p2 = chapa(t2, sobe(PLQ, -0.004), { alto: 0.002, bisel: 3, aresta: 3, passo: 1.8, w: 5, a: 0.0062, esp: 0.004, rel: (x, y) => 0.0012 * Math.sin((x + y) * 0.35) }), p1 = chapa(t1, sobe(PLQ, 0.006), { alto: 0.002, bisel: 3, aresta: 3, passo: 1.8, w: 5, a: 0.0066, esp: 0.006 }); K.push(p1.placa, p2.placa); O.push(p1.friso, p2.friso);
  const p = (P, o) => lado.push(tira(P, sobe(PLQ, 0.0075), o)); O.push(tira([[584, 722, 2], [584, 734, 4.4], [584, 750, 4.4], [584, 766, 2]], sobe(PLQ, 0.0085), { perfil: 'gume', a: 0.8 })); p([[600, 720, 1], [594, 730, 3.6], [596.6, 742, 4], [593, 752, 4], [584, 758, 3]], { a: 0.7 }); p([[584, 731, 2.4], [588.4, 723, 1]], { a: 0.6 }); p([[594, 731, 1.6], [600.6, 727, 0.8]], { a: 0.6 }); lado.push(lamina([[581.8, 728], [583.9, 716]], [[586.2, 728], [584.1, 716]], sobe(PLQ, 0.009), { e: 0.5, n: 6 }));
  const q = (P, o) => lado.push(tira(P, sobe(PLQ, -0.001), o)); q([[592, 767, 1], [595, 778, 2.8], [591.4, 789, 2.8], [584, 802, 2]], { a: 0.6 }); q([[584, 795, 3], [592, 787, 1]], { a: 0.7, perfil: 'gume' }); q([[584, 803, 2.6], [589.6, 797, 0.8]], { a: 0.7, perfil: 'gume' });
  O.push(...cadaLado(lado));
  return { ouro: join(O), corrente: join(C), gema: join(G), vidro: join(V_), escuro: join(K).shade(48) };
});
