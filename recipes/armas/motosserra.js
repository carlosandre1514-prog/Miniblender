// MOTOSSERRA 7,62 (metralhadora de uso geral, no estilo da MG3), 7,62×51 mm. 1.225 mm, cano de 565 mm, tambor de 50 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Motosserra', { finish: 'Fosfatizado', stock: 'Verde', stockColor: '#434a36', wear: 0.46 });
const bipe = param('bipe', 'Aberto', { options: ['Aberto', 'Dobrado'], label: 'Bipé' }) === 'Aberto';
const pol = g.polymer('#434a36', 0.52), pre = g.polymer('#26282a', 0.5, true), M = g.metal(undefined, 0.38), O = g.metal('Oxidado', 0.32), aco = g.steel('#83878a', 0.32), bor = g.rubber(), DOIS = [1, -1];
const S = (m, r = 0.6) => g.sculpt(m, r), tubo = (r, x0, x1, y, c = 0.6) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, 0), pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
/* ---------- caixa de chapa estampada de uma peça só ---------- */
let cx = g.plate([[-388, 4], [-382, 14], [-364, 20], [-150, 22], [-142, 14], [-4, 14], [6, 20], [40, 20], [40, -40], [6, -46], [-130, -48], [-168, -50], [-364, -42], [-382, -37], [-388, -28]], 44, { r: 2.4, b: 3.4, seg: 5 });
cx = cx.subtract(g.box(-370, 6, -26, 15, 37, { r: 2 }), g.box(-360, 4, -44, -20, 28, { r: 2 }), g.box(-96, -14, 6, 60, 80), g.bar(circle(13.2, 56), -20, 60),
  // janela de ejeção embaixo e o trilho da alavanca de armar à direita
  g.box(-104, -30, -60, -30, 22, { r: 2 }), g.box(-318, -120, -11.6, -4.4, 10, { z: 21.4, r: 1 }),
  // repuxos que dão rigidez à chapa: três calhas compridas e as "guias de corrente" na frente
  g.both((s) => g.plate([[-352, 14.6], [-168, 15.6], [-160, 11], [-168, 6.6], [-352, 6.6]], 3, { r: 2.6, b: 0.8, z: 22 * s })), g.both((s) => g.plate([[-352, -19], [-186, -19], [-178, -25], [-186, -31], [-352, -31]], 3, { r: 2.8, b: 0.8, z: 22 * s })), g.both((s) => join([0, 1, 2, 3].map((i) => g.plate([[-94 + i * 21, -20], [-83 + i * 21, -20], [-76 + i * 21, -36], [-87 + i * 21, -36]], 2.6, { r: 2, b: 0.7, z: 22 * s })))));
g.part('Caixa', cx.bevel({ width: 0.4, segments: 2, angle: 44 }), g.brand(g.hollow(g.spots(M, DOIS.flatMap((s) => [...[-340, -296, -252, -208].map((x) => [x, -0.6, 2.8, s, 2]), ...[-340, -300, -260, -220, -180].map((x) => [x, -37.6, 2.6, s, 2]), [14, 12, 3, s, 1], [30, 12, 3, s, 1], [14, -34, 3, s, 1], [30, -34, 3, s, 1], [-128, -40, 2.6, s, 2], [-146, 8, 2.6, s, 2]])), -368, 5, -43, 15, 18.4), -264, -11, -22, 80, { model: 'MOTOSSERRA', cal: '7,62x51', serial: 'FB-26-027', fill: '#b1b2ae' }));
const friso = (x0, x1, y, h, l = DOIS) => join(l.map((s) => g.bar(shape([[0, -h], [1.8, -h * 0.45], [1.8, h * 0.45], [0, h]]), x0, x1, { b: 0.4 }).rotate(s > 0 ? 0 : 180, 0, 0).move(0, y, 21.9 * s)));
g.part('Trilhos da caixa', [friso(-330, -112, -2.6, 1.4, [1]), friso(-330, -112, -13.4, 1.4, [1]), friso(-352, -126, -44, 1.6), friso(-10, 38, -8, 2), friso(-10, 38, -20, 2)], M);
g.part('Rebites da caixa', g.fix([[-376, 8, 3, 'rebite'], [-376, -30, 3, 'rebite'], [-166, -45, 2.8, 'rebite'], [-134, 9, 2.8, 'rebite'], [-134, -28, 2.8, 'rebite'], [4, 6, 3.2, 'rebite'], [4, -34, 3.2, 'rebite'], [36, 0, 2.6, 'rebite'], [36, -28, 2.6, 'rebite']], 44), M);
g.part('Tampa da janela', [g.box(-108, -26, -53, -50.6, 27, { r: 1 }), g.both((s) => g.box(-108, -26, -53, -46, 1.6, { z: 13.4 * s, r: 0.6 })), ...[0, 1, 2, 3].map((i) => g.box(-98 + i * 18, -90 + i * 18, -54.4, -52, 20, { r: 1 })), g.turn([[-112, 2.2], [-22, 2.2]], { y: -47, z: 16, seg: 20 }), g.spring(-88, -46, -47, 3, 0.55, 12, 16)], M);
/* ---------- camisa do cano: tubo quadrado com janelas em dente de serra ---------- */
const CY = -1, sec = (d) => shape([[-23 + d, -20], [-23 + d, 18], [-13, 28 - d], [13, 28 - d], [23 - d, 18], [23 - d, -20], [13, -30 + d], [-13, -30 + d]]).round(4);
let cam = g.bar(sec(0), 38, 508, { b: 1 }).subtract(g.bar(sec(1.8), 20, 540));
// duas fileiras de dentes que se encaixam, uma para baixo e outra para cima; do lado direito começam depois da porta do cano
const dente = (x, cima, z) => g.plate(cima ? [[x, 15.5], [x + 27, 15.5], [x + 19, 2.6], [x + 8, 2.6]] : [[x + 8, -4.6], [x + 19, -4.6], [x + 27, -17.5], [x, -17.5]], 14, { r: 2.4, b: 0, z });
cam = cam.subtract(...Array.from({ length: 11 }, (_, i) => dente(58 + i * 36, true, -23)), ...Array.from({ length: 11 }, (_, i) => dente(76 + i * 36, false, -23)), ...Array.from({ length: 4 }, (_, i) => dente(310 + i * 36, true, 23)), ...Array.from({ length: 5 }, (_, i) => dente(292 + i * 36, false, 23)),
  // porta de troca do cano, do lado direito
  g.plate([[58, -21], [268, -21], [278, -12], [278, 9], [268, 17], [58, 17]], 40, { r: 4, b: 0, z: 26 }),
  ...Array.from({ length: 13 }, (_, i) => extrudeShape(rect(20, 9, 4.4), 24, { axis: 'y' }).move(74 + i * 32, 14, 0)), ...Array.from({ length: 12 }, (_, i) => extrudeShape(rect(20, 9, 4.4), 24, { axis: 'y' }).move(90 + i * 32, -44, 0)));
g.part('Camisa do cano', cam, M);
g.part('Moldura da troca do cano', [g.plate([[52, -26], [271, -26], [284, -14], [284, 11], [271, 22], [52, 22]], 3, { r: 5, b: 1, seg: 3, z: 22.6 }).subtract(g.plate([[59, -20], [268, -20], [277.4, -11.6], [277.4, 8.6], [268, 16], [59, 16]], 20, { r: 4, b: 0, z: 22 })), g.fix([[64, 19.2, 1.7, 'rebite'], [118, 19.2, 1.7, 'rebite'], [172, 19.2, 1.7, 'rebite'], [226, 19.2, 1.7, 'rebite'], [64, -23, 1.7, 'rebite'], [118, -23, 1.7, 'rebite'], [172, -23, 1.7, 'rebite'], [226, -23, 1.7, 'rebite']], 48, { side: 1 })], M);
g.part('Trava da troca do cano', [g.plate([[44, -15], [62, -17], [68, -10], [68, 6], [62, 13], [44, 11]], 5, { r: 3, b: 1.6, seg: 3, z: 24.6 }).subtract(g.cuts(5, 48, 64, -14, 10, 27.2, { d: 0.9, w: 1.4 })), g.box(56, 66, -11, 7, 15, { z: 30, r: 3 }).subtract(g.box(52, 62, -6, 2, 26, { z: 34 })), g.turn([[-19, 3], [17, 3]], { seg: 24 }).rotate(0, 0, 90).move(43, 0, 24.6), g.spring(30, 42, 16, 2, 0.5, 6, 23.6)], O);
g.part('Mancal da boca', [g.bar(sec(-0.8), 500, 514, { b: 1.4 }).subtract(g.bar(circle(10.6, 48), 480, 530)), g.fix([[507, 14, 2.6, 'mola'], [507, -16, 2.6, 'fenda', 40]], 47.6), g.turn([[514, 17], [516, 19], [524, 19], [526, 17]], { bore: 10.6, seg: 64 })], M);
/* ---------- cano e reforçador de recuo ---------- */
g.part('Cano', g.barrel([[-1, 13], [36, 13], [40, 15], [62, 15], [66, 12], [300, 11.6], [470, 10.8], [500, 10.2], [540, 10], [562, 9.4], [565, 8.4]], 7.62), g.soot(g.heat(g.lathed(g.metal('Oxidado', 0.28)), 180, 420, 0.55), 560, 50, 0.7));
let rf = g.turn([[522, 17.4], [524, 20.6], [530, 21.4], [540, 21.4], [543, 19], [549, 15.6], [556, 15], [562, 15.6], [588, 22.4], [590, 22]], { seg: 80 }).subtract(g.turn([[515, 10.2], [545, 10.2], [548, 11.4], [560, 11.4], [592, 18.8]], { seg: 56 }), ...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => g.box(562, 580, 10, 26, 4.4, { r: 2 }).rotate(a + 22.5, 0, 0)), ...Array.from({ length: 16 }, (_, i) => g.box(530, 540, 20.6, 24, 2.2).rotate(i * 22.5, 0, 0)));
g.part('Quebra-chamas', rf.bevel({ width: 0.3, segments: 2, angle: 46 }), g.soot(M, 589, 44, 0.8));
g.part('Trava do quebra-chamas', [g.box(512, 532, 20, 25, 8, { r: 1.4 }), g.fix([[518, 22.6, 1.5, 'mola']], 8), g.spring(514, 526, 26.4, 1.5, 0.4, 7)], aco);
/* ---------- massa rebatível e alça de rampa ---------- */
g.part('Massa de mira', [g.box(462, 492, 25, 31, 22, { r: 1.6 }), g.both((s) => g.plate([[464, 28], [490, 28], [486, 40], [468, 40]], 3.4, { r: 2.4, b: 1, seg: 3, z: 8 * s })), g.fix([[477, 35, 3, 'fenda', 45]], 20), g.plate([[470, 31], [484, 31], [482, 52], [472, 52]], 11, { r: 2, b: 2, seg: 3 }).subtract(g.box(468, 486, 41, 60, 5.4)), g.both((s) => g.plate([[471, 48], [483, 48], [484, 62], [480, 67], [474, 67], [470, 62]], 2.6, { r: 2.4, b: 0.9, seg: 3, z: 6.4 * s })), g.turn([[0, 2.4], [2, 2.4], [2.6, 1.3], [15, 1]], { seg: 20 }).rotate(0, 0, 90).move(477, 41, 0)], M);
g.part('Base da alça', [g.plate([[36, 27], [132, 27], [130, 32], [118, 33], [60, 40], [44, 40], [36, 36]], 24, { r: 1.8, b: 1.8, seg: 3 }).subtract(g.box(50, 140, 30.6, 50, 15)), g.both((s) => g.box(40, 128, 26, 29.4, 5, { z: 13 * s, r: 1 })), g.fix([[44, 35.6, 2.6, 'mola']], 24), ...[52, 118].flatMap((x) => DOIS.map((s) => g.screw(0, 0, 0.001, 1.7, 'slot', x).rotate(-90, 0, 0).move(x, 29.6, 13.4 * s)))], M);
let regua = g.plate([[40, 36], [122, 34.6], [122, 38.4], [42, 43.4], [37, 42]], 13, { r: 1.2, b: 0.6 }).subtract(...Array.from({ length: 12 }, (_, i) => g.both((s) => g.box(56 + i * 4.8, 57.4 + i * 4.8, 32, 50, 1.6, { z: 6.6 * s }))));
g.part('Alça de mira', [regua, g.box(37, 43.6, 40, 56, 16, { r: 1.2 }).subtract(g.box(30, 50, 51.6, 60, 2.2)), g.box(35.6, 38, 43, 52, 10, { r: 0.8 })], g.mark(M, '2 4 6 8 10 12', 86, 38, 6.6, 46, { font: 'sans', fill: '#c9c9c3' }));
g.part('Cursor da alça', [g.box(66, 77, 34, 45, 18, { r: 1.6 }).subtract(g.box(60, 90, 35.6, 42.6, 13.6)), g.knob(71.5, 39.6, 9, 4.4, 5, { turn: 15 }), g.knob(71.5, 39.6, -9, 4.4, 5, { turn: 60 })], M);
/* ---------- bandeja, mecanismo e tampa de alimentação ---------- */
const cin = g.feeder({ x0: -96, x1: -14, y: 15.4, w: 104, side: -1, r: 5.97, top: 36, back: -138 });
g.part('Bandeja', [cin.tray, g.fix([[-93, 13, 1.8, 'fenda'], [-17, 13, 1.8, 'fenda']], 47), g.turn([[-98, 2.8], [-96, 3.4], [-12, 3.4], [-10, 2.8]], { y: 13, z: 24, seg: 24 })], M);
let tp = g.plate([[-152, 21], [-149, 33], [-138, 40.6], [-116, 43], [8, 42], [24, 37], [30, 27], [28, 22], [-98, 26], [-104, 21]], 46, { r: 2.4, b: 5, seg: 6 }).union(g.plate([[-100, 27], [-95, 42], [-16, 42], [-9, 27]], 68, { r: 2.4, b: 6, seg: 6 }));
tp = tp.subtract(g.box(-144, -100, 5, 37, 37), g.box(-96, -14, 10, 36.2, 61), g.box(-14, 20, 5, 36, 37)).union(
  // nervura central comprida e a coroa de dentes, como o sabre de uma motosserra
  g.bar(shape([[-6, 40], [-4, 46], [4, 46], [6, 40]]).round(1.4), -132, 12, { b: 2 }), ...Array.from({ length: 8 }, (_, i) => g.both((s) => g.plate([[-92 + i * 9.6, 0], [-85 + i * 9.6, 0], [-88 + i * 9.6, 7], [-92 + i * 9.6, 7]], 3.6, { r: 0.8, b: 0.8, seg: 2 }).rotate(-90 * s, 0, 0).move(0, 41.4, 17 * s))));
g.part('Tampa de alimentação', tp.bevel({ width: 0.4, segments: 2, angle: 46 }), g.spots(M, DOIS.flatMap((s) => [[-140, 28, 2.4, s, 2], [-112, 29, 2.4, s, 2], [6, 31, 2.4, s, 2]])));
g.part('Mecanismo da tampa', cin.guts, aco);
g.part('Trava da tampa', [g.box(-164, -148, 22, 36, 24, { r: 2.4 }).subtract(g.cuts(5, -165, -165, 23, 35, 0, {}), g.box(-170, -156, 26, 32, 40, { r: 1 })), g.both((s) => g.box(-161, -152, 25, 33, 6, { z: 14 * s, r: 1.8 }).subtract(...[0, 1, 2].map((i) => g.box(-159.4 + i * 2.6, -158.2 + i * 2.6, 24, 34, 2, { z: 17.4 * s })))), g.pin(-152, 24, 2.8, 48, { b: 0.7 })], O);
g.part('Dobradiça da tampa', [g.both((s) => g.turn([[0, 5.6], [1, 6.2], [8, 6.2], [9, 5.6]], { bore: 2.8, seg: 36 }).rotate(0, 90, 0).move(27, 28, 23 * s + 4.5)), g.turn([[0, 2.8], [62, 2.8]], { seg: 24 }).rotate(0, 90, 0).move(27, 28, 31), g.both((s) => g.box(20, 35, 14, 27, 7, { z: 21 * s, r: 1.4 }))], M);
/* ---------- grupo do gatilho, punho, guarda-mato e trava ---------- */
g.part('Grupo do gatilho', g.plate([[-152, -46], [-290, -42], [-296, -50], [-284, -60], [-268, -64], [-216, -66], [-160, -62], [-150, -56]], 31, { r: 3, b: 3, seg: 4 }).subtract(g.box(-206, -172, -90, -46, 9.6, { r: 1 }), g.both((s) => g.plate([[-262, -50], [-218, -50], [-214, -55], [-218, -60], [-262, -59]], 3, { r: 2, b: 0.6, z: 15.6 * s }))), g.mark(g.mark(pol, 'S', -258, -54.6, -14.2, 2.8, { font: 'sans', fill: '#d8d8d2' }), 'F', -224, -54.6, -14.2, 2.6, { font: 'sans', fill: '#c0392b' }));
g.part('Pinos do gatilho', [g.fix([[-160, -54, 3, 'pino'], [-190, -52.6, 2.6, 'mola'], [-212, -58, 2.4, 'pino'], [-280, -51, 3.4, 'trava']], 31)], aco);
g.part('Punho', g.plate(smooth2([[-216, -62], [-270, -60], [-271, -76], [-284, -108], [-299, -144], [-296, -158], [-262, -167], [-250, -159], [-242, -130], [-228, -96], [-219, -76]], 3, true), 33, { b: 12, seg: 9 }).subtract(g.both((s) => join(Array.from({ length: 9 }, (_, i) => g.box(-280 - i * 2.6, -224 - i * 3.2, -86 - i * 7.4, -83 - i * 7.4, 3, { z: 16.8 * s, r: 0.9 }))))), g.brand(pol, -243, -73, 15.6, 11, { look: 'emblema' }));
g.part('Parafusos do punho', [g.fix([[-263, -103, 3.6, 'fenda', 65]], 33), g.plate([[-298, -153], [-256, -164], [-256, -169], [-297, -158.4]], 28, { r: 1.4, b: 1.4, seg: 3 }), g.screw(0, 0, 0.001, 4, 'slot', 30).rotate(90, 0, 0).rotate(0, 0, -14).move(-276, -164.4, 0)], aco);
g.part('Guarda-mato', [g.strip([[-156, -60], [-157, -82], [-168, -97], [-188, -102], [-208, -97], [-220, -82]], 2.8, 14, { smooth: 7, b: 1 }), g.box(-164, -150, -68, -60, 16, { r: 1.4 }), g.fix([[-157, -64.4, 2, 'mola']], 16)], M);
g.part('Gatilho', g.trigger(-190, -60, { h: 28, w: 7.6, curve: 7, d: 6.4 }), aco);
g.part('Trava', [pino(-240, -54.6, 5, 37, { b: 1 }), g.turn([[0, 5.3], [1.4, 5.3]], { bore: 4.6, seg: 36 }).rotate(0, 90, 0).move(-240, -54.6, -17)], aco);
/* ---------- coronha rabo de peixe, colar com trava e soleira ---------- */
g.part('Colar da coronha', [g.bar(shape([[-20, 12], [-12, 18], [12, 18], [20, 12], [20, -28], [12, -37], [-12, -37], [-20, -28]]).round(4), -402, -384, { b: 1.8 }), ...[0, 1, 2].map((i) => g.bar(shape([[-21, 12.6], [-12.6, 19], [12.6, 19], [21, 12.6], [21, -28.6], [12.6, -38], [-12.6, -38], [-21, -28.6]]).round(4), -400 + i * 5.2, -397.4 + i * 5.2, { b: 0.8 })), g.box(-398, -386, -45, -35, 13, { r: 2 }).subtract(g.cuts(4, -396, -388, -46, -38, 6.6, { d: 0.9, w: 1.4 })), g.fix([[-392, -41, 2, 'mola']], 13)], M);
let cor = g.plate(smooth2([[-396, 13], [-430, 11], [-486, 6], [-548, 5], [-600, 10], [-628, 15]], 4).concat([[-634, 10], [-634, -92], [-628, -100]], smooth2([[-628, -100], [-600, -88], [-560, -66], [-514, -48], [-460, -39], [-396, -34]], 4)), 44, { r: 3, b: 15, seg: 11 });
cor = cor.subtract(g.both((s) => g.plate([[-520, -4], [-610, 0], [-616, -6], [-616, -78], [-608, -82], [-556, -52], [-520, -36]], 3, { r: 7, b: 1, seg: 4, z: 22.2 * s })), g.both((s) => join([0, 1, 2, 3, 4].map((i) => g.plate([[-430 - i * 14, 1], [-436 - i * 14, 1], [-444 - i * 14, -24], [-438 - i * 14, -24]], 4, { r: 2, b: 0, z: 20.6 * s })))));
g.part('Coronha', cor.bevel({ width: 0.7, segments: 3, angle: 48 }), g.brand(pol, -573, -28, -20, 30, { look: 'emblema' }));
g.part('Soleira', [g.plate([[-630, 17], [-640, 14], [-644, 0], [-644, -86], [-638, -101], [-628, -103], [-633, -60]], 42, { r: 2.4, b: 7, seg: 6 }).subtract(...Array.from({ length: 14 }, (_, i) => g.box(-660, -641.6, 4 - i * 7.2, 6.8 - i * 7.2, 60)))], bor);
g.part('Ferragens da coronha', [g.loop(-528, -51, { w: 32, h: 13, r: 1.8, ang: -116 }), g.box(-540, -516, -56, -48, 12, { r: 1.6 }), g.fix([[-624, 4, 2.8, 'fenda', 80], [-624, -86, 2.8, 'fenda', 20]], 36)], aco);
/* ---------- ferrolho com roletes, molas e alavanca ---------- */
g.part('Ferrolho', [g.turn([[-214, 12.4], [-212, 14], [-74, 14], [-72, 12.6]], { seg: 60 }).subtract(g.box(-190, -110, -20, -9, 40, { r: 2 }), ...[-200, -193, -186].map((x) => g.turn([[x, 15], [x + 2.6, 15]], { bore: 13.2, seg: 56 }))), g.box(-208, -80, -6, 6, 34, { r: 2 }), g.turn([[-74, 10.4], [-28, 10.4], [-27, 9.4]], { seg: 48 }), g.both((s) => g.turn([[-6, 5.4], [6, 5.4]], { seg: 32 }).rotate(0, 0, 90).move(-40, 0, 9.4 * s)), g.box(-34, -14, -8, 8, 20, { r: 1.6 }), g.turn([[-30, 8.4], [-13, 8.4]], { bore: 6, seg: 40 }), g.box(-68, -16, 8.6, 12, 5, { r: 0.7 }), g.box(-150, -120, 12, 19, 7, { r: 1.6 })], g.soot(aco, -18, 50, 0.4));
g.part('Mola recuperadora', g.spring(-366, -216, 0, 8, 1.4, 20), aco);
g.part('Alavanca de armar', [g.box(-150, -118, -13, -3, 5, { z: 24, r: 1.6 }), g.box(-146, -130, -15, 0, 9, { z: 29, r: 2.4 }), g.fix([[-138, -7.6, 2.4, 'mola']], 67.4, { side: 1 }), g.turn([[-34, 6], [-32, 7.8], [-22, 8.2], [-14, 7], [-6, 8.2], [2, 7], [8, 8.2], [14, 8], [16, 6]], { seg: 44 }).rotate(0, 0, 90).move(-138, -4, 40), g.box(-142, -134, -12, -2, 14, { z: 35, r: 2 })], M);
/* ---------- tambor de 50 tiros, pendurado na bandeja ---------- */
const cxT = -56, cyT = -34, czT = -86, R = 62, noT = (m) => m.move(cxT, cyT, czT);
let tb = g.turn([[-40, R - 8], [-38, R - 2.4], [-34, R], [-31, R], [-30, R - 1.6], [30, R - 1.6], [31, R], [34, R], [38, R - 2.4], [40, R - 8]], { seg: 112 }).subtract(...DOIS.map((s) => g.turn([[0, R - 11], [2.4, R - 11]], { bore: 20, seg: 88 }).move(s > 0 ? 38.4 : -40.8, 0, 0)), g.box(-36, 36, 30, 80, 38, { z: 32, r: 3 }).rotate(0, 0, 0));
// costelas curvas, como as lâminas de um disco de corte
const lamina = Array.from({ length: 9 }, (_, i) => extrudeShape(shape(smooth2([[20, -3], [30, 2], [40, 3], [49, -2], [48, 4], [40, 8.6], [30, 7.4], [20, 2.4]], 4, true)), 2, { axis: 'z', bevel: 0.6 }).rotate(0, 0, i * 40).rotate(0, 90, 0));
g.part('Tambor', [noT(tb), ...DOIS.flatMap((s) => lamina.map((m) => noT(m.move(39.2 * s, 0, 0)))), ...DOIS.map((s) => noT(g.turn(s > 0 ? [[38, 16], [40.4, 16], [42, 14], [42, 0.1]] : [[-42, 0.1], [-42, 14], [-40.4, 16], [-38, 16]], { seg: 56 })))], g.metal('Verde', 0.42));
g.part('Ferragens do tambor', [noT(g.wire([[-22, R - 4, -26], [-22, R + 10, -30], [-14, R + 16, -32], [14, R + 16, -32], [22, R + 10, -30], [22, R - 4, -26]], 2.2, { seg: 14 })), noT(g.box(-26, 26, R - 8, R - 2, 14, { z: -26, r: 1.6 })), noT(g.screw(0, 0, 0.001, 6, 'slot', 40).rotate(0, 90, 0).move(41.6, 0, 0)), noT(g.box(-30, 30, -R - 3, -R + 4, 16, { r: 2 })), noT(g.turn([[-26, 3], [26, 3]], { y: -R - 1, seg: 24 })), g.box(-94, -18, 7, 12, 34, { z: -54, r: 1.6 }), ...[-88, -24].map((x) => g.plate([[x - 5, 12], [x + 5, 12], [x + 5, -2], [x - 5, -2]], 26, { r: 1.6, b: 1, seg: 3, z: -48 })), g.box(-62, -50, 10, 22, 4, { z: -71, r: 1.4 })], M);
g.part('Marca do tambor', noT(g.bar(circle(12.6, 56), 41.8, 42.6, { b: 0.3 })), g.brand(g.metal('Bronze', 0.4), 42.6 + cxT, cyT, czT, 17, { look: 'emblema', normal: [1, 0, 0], up: [0, 1, 0] }));
const bal = { r: 5.97, len: 51.2, bullet: 3.92, tip: 18, neck: 4.4 };
const caminho = [[0, 22], [-18, 22], [-36, 21], [-52, 13], [-62, -4], [-64, -20]], naB = g.belt(-80, caminho, { ...bal, pitch: 13.6, n: 4 }), pende = g.belt(-80, caminho, { ...bal, pitch: 13.6, skip: 4 });
g.part('Estojos na bandeja', naB.shell, g.brass());
g.part('Balas na bandeja', naB.bullet, g.copper());
g.part('Elos na bandeja', naB.link, g.metal('Fosfatizado', 0.1));
g.part('Estojos da cinta', pende.shell, g.brass());
g.part('Balas da cinta', pende.bullet, g.copper());
g.part('Elos da cinta', pende.link, g.metal('Fosfatizado', 0.1));
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
g.bipod(452, -38, 288, { open: bipe, back: true, leg: 'chapa', r: 5.4, spread: 22, look: M });
g.part('Garfo do bipé', [g.bar(sec(-1.4), 440, 464, { b: 1.6 }).subtract(g.bar(sec(0.2), 420, 480), g.box(430, 480, 18, 40, 60)), g.both((s) => g.plate([[441, -24], [463, -24], [461, -46], [443, -46]], 5, { r: 3, b: 1.2, z: 13.4 * s })), g.fix([[452, 8, 3, 'fenda', 30], [452, -12, 2.4, 'rebite']], 49), g.fix([[452, -38, 3, 'sextavado']], 33), g.both((s) => g.spring(441, 463, -31, 3.2, 0.8, 6, 18.8 * s)), g.loop(486, -30, { w: 28, h: 12, r: 1.8 })], M);
/* ---------- partes móveis ---------- */
g.joint('eixo_cinta', -80, 22, 0, ['Estojos na bandeja', 'Balas na bandeja', 'Elos na bandeja']);
g.joint('eixo_cinta_desce', -80, 22, 0, ['Estojos da cinta', 'Balas da cinta', 'Elos da cinta']);
g.joint('eixo_carregador', -56, 8, 0, ['Tambor', 'Ferragens do tambor', 'Marca do tambor', 'eixo_cinta', 'eixo_cinta_desce']);
g.joint('eixo_tampa', 27, 28, 0, ['Tampa de alimentação', 'Mecanismo da tampa', 'Trava da tampa']);
g.joint('eixo_ferrolho', -40, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', -138, -7, 36, ['Alavanca de armar']);
g.joint('eixo_gatilho', -190, -58, 0, ['Gatilho']);
g.joint('eixo_seletor', -240, -54.6, 0, ['Trava']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.joint('eixo_bipe', 452, -38, 0, ['Bipé']);
g.socket('soquete_boca', 591, 0);
g.socket('soquete_ejecao', -66, -52, 0);
g.socket('soquete_mira', 38, 53);
g.socket('soquete_mao_direita', -256, -110);
g.socket('soquete_mao_esquerda', 70, -40);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ z: -14, y: 6 }, { z: -60, y: -6 }, { z: -84, y: -170 }, { z: -84, y: -440 }], seat: { y: -4 } },
  cover: { joint: 'eixo_tampa', open: { rz: -68 } },
  feed: { eixo_cinta: { z: 13.6 }, eixo_cinta_desce: { y: 13.6 } },
  bolt: { joint: 'eixo_ferrolho', travel: 120, over: 2, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -120 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -12 } },
  select: { joint: 'eixo_seletor', fire: { z: 3 }, auto: { z: 3 }, stops: [{ z: 3 }] },
  shell: { joint: 'eixo_capsula', at: { x: -66, y: -40, z: 0 }, speed: [0.2, -2.8, 0.6] },
  rate: 1200, auto: true, kick: 0.95, tilt: { rx: 16, rz: 4 },
});
g.anim('Dobrar o bipé', { cues: [[0.5, 'clique'], [1.7, 'clique']] }, { eixo_bipe: [[0, { rz: 0 }], [0.5, { rz: -90 }], [1.2, { rz: -90 }], [1.7, { rz: 0 }]] });
// clarão, bala, cápsula e sons de manuseio; o disparo usa o cano e a cadência desta arma
kitArma('m60');
som('Disparo', { modelo: 'parafal', acao: 'metralhadora', cano: 565, cadencia: 1200, quando: ['tiro'] });
