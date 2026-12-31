// MARIMBONDO 5,56 (metralhadora leve de cinta, no estilo da M249), 5,56×45 mm. 1.041 mm, cano de 465 mm, caixa de 200 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Marimbondo', { finish: 'Fosfatizado', stock: 'Preto', stockColor: '#292b2e', wear: 0.4 });
const bipe = param('bipe', 'Aberto', { options: ['Aberto', 'Dobrado'], label: 'Bipé' }) === 'Aberto';
const pol = g.polymer('#292b2e', 0.5), M = g.metal(undefined, 0.35), L = g.metal('Anodizado', 0.3), O = g.metal('Oxidado', 0.3), aco = g.steel('#83878a', 0.32), bor = g.rubber(), cano = g.lathed(g.metal('Oxidado', 0.25));
const pino = (x, y, r, w, o) => g.pin(x, y, r, w, o), hexa = (r) => circle(r, 6), DOIS = [1, -1];
/* ---------- caixa de aço estampado, com trilhos dobrados e pontos de solda ---------- */
let cx = g.plate([[-308.1, 9], [-295.5, 15.1], [-26.9, 18.5], [0.7, 18.7], [-7.1, -39.4], [-104.2, -43.1], [-131.8, -58.1], [-275.2, -68.4], [-284.6, -65.2]], 44, { r: 2, b: 1.6, seg: 3 });
cx = cx.subtract(g.box(-232, 20, -26, 17, 37, { r: 2 }), g.box(-228, 20, -50, -20, 30, { r: 2 }), g.box(-84, -9, 13, 40, 70), g.bar(circle(11.6, 48), -20, 30),
  // janela de ejeção à direita e o rasgo por onde corre a alavanca de armar
  g.box(-111, -26, -45, -26, 18, { z: 20, r: 2.4 }), g.box(-196, -34, -7.6, -1.8, 10, { z: 20, r: 1 }),
  // repuxo da chapa do lado esquerdo, atrás da cinta
  g.plate([[-108, -26], [-28, -26], [-28, -45], [-108, -45]], 2.4, { r: 3, b: 0.8, z: -22 }));
g.part('Caixa', cx.bevel({ width: 0.4, segments: 2, angle: 44 }), g.brand(g.hollow(g.spots(M, DOIS.flatMap((s) => [...[-250, -214, -178, -142].map((x) => [x, 7.4, 2.6, s, 2]), ...[-252, -226, -200, -174, -148].map((x) => [x, -38, 2.6, s, 2]), [-18, -4, 3, s, 1], [-18, -14, 3, s, 1], [-258, -3, 3, s, 1]])), -231, 18, -49, 16.6, 18.4), -206, -36.4, -22, 58, { model: 'MARIMBONDO', cal: '5,56x45', serial: 'FB-26-023', fill: '#b1b2ae' }));
const friso = (x0, x1, y, h, z) => g.both((s) => g.bar(shape([[0, -h], [1.7, -h * 0.45], [1.7, h * 0.45], [0, h]]), x0, x1, { b: 0.4 }).rotate(s > 0 ? 0 : 180, 0, 0).move(0, y, z * s));
g.part('Trilhos da caixa', [g.box(-118, -16, -50, -24, 2.4, { r: 0.6, z: -16.6 }), g.box(-118, -16, -51.4, -49.4, 35.6, { r: 0.6 }), friso(-262, -116, -14.6, 1.8, 21.9), friso(-262, -116, -25.6, 2.2, 21.9), friso(-258, -128, -47.6, 2.4, 21.9), friso(-24, 0, -20, 2, 21.9),
  // moldura soldada da janela, com a tampa contra poeira caída e a mola
  g.plate([[-117, -22], [-21, -22], [-21, -49], [-117, -49]], 1.8, { r: 3, b: 0.5, z: 22.6 }).subtract(g.plate([[-111, -26], [-27, -26], [-27, -45], [-111, -45]], 8, { r: 2, b: 0, z: 22 })), g.fix([[-114, -24.6, 1.5, 'rebite'], [-24, -24.6, 1.5, 'rebite'], [-24, -46.4, 1.5, 'rebite'], [-114, -46.4, 1.5, 'rebite']], 47, { side: 1 })], M);
const caida = (m) => m.move(0, 48, -24).rotate(20, 0, 0).move(0, -48, 24);
g.part('Tampa da janela', [g.plate([[-110, -49], [-28, -49], [-28, -67], [-32, -71], [-106, -71], [-110, -67]], 1.5, { r: 2, b: 0.4, z: 24 }), g.bead([[-101, -54], [-37, -66]], 24.6, { w: 3.6, h: 0.9 }), g.bead([[-101, -66], [-37, -54]], 24.6, { w: 3.6, h: 0.9 }), g.turn([[-112, 1.9], [-84, 1.9]], { y: -48, z: 24, seg: 18 }), g.turn([[-54, 1.9], [-26, 1.9]], { y: -48, z: 24, seg: 18 })].map(caida), M);
g.part('Mola da tampa', [g.spring(-83, -55, -48, 2, 0.42, 14, 24), g.turn([[-114, 0.9], [-24, 0.9]], { y: -48, z: 24, seg: 12 })], aco);
g.part('Rebites da caixa', g.fix([[-250, -3, 2.6, 'rebite'], [-250, -46, 2.6, 'rebite'], [-130, -54, 2.4, 'rebite'], [-8, 6, 2.8, 'rebite'], [-8, -14, 2.8, 'rebite'], [-8, -40, 2.6, 'rebite']], 44), M);
/* ---------- munhão do cano com a trava da troca rápida ---------- */
g.part('Munhão', [g.bar(shape([[-20.6, 17], [20.6, 17], [21, 8], [21, -46], [-21, -46], [-21, 8]]).round(1.6), -30, 2, { b: 1 }).subtract(g.bar(circle(12.9, 56), -40, 20), g.bar(circle(11.4, 48), -40, 20, { y: -33 })), g.turn([[0, 15.4], [0.8, 16], [6, 16], [6.8, 15.2]], { bore: 12.7, seg: 64 })], O);
g.part('Trava do cano', [g.plate([[-26, 2], [4, 6], [10, 12], [8, 18], [2, 17], [-2, 11], [-26, 9]], 4, { r: 2, b: 1, seg: 3, z: -23.6 }), g.box(0, 9, 10, 17, 8, { z: -27, r: 1.6 }).subtract(g.cuts(4, 1.5, 7.5, 8, 19, -31, { d: 0.8 })), g.fix([[-22, 5.4, 3.2, 'fenda', 50]], 51.4, { side: -1 }), g.spring(-18, -4, 12.6, 1.6, 0.4, 7, -23.6)], O);
/* ---------- bandeja e mecanismo de alimentação ---------- */
const cin = g.feeder({ x0: -86, x1: -8, y: 14.4, w: 92, side: -1, top: 31.4, back: -196 });
g.part('Bandeja', [cin.tray.move(0, 0, -4), g.fix([[-84, 10.6, 1.8, 'fenda'], [-11, 10.6, 1.8, 'fenda']], 45), g.turn([[-90, 2.6], [-88, 3.2], [-6, 3.2], [-4, 2.6]], { y: 11, z: 21.4, seg: 24 })], M);
/* ---------- tampa de alimentação com trilho, chapa ondulada, travas e alça ---------- */
let tp = g.plate([[-236, 19], [-230, 31], [-216, 36.4], [-22, 36.4], [-10, 31], [-7, 26], [-88, 26], [-94, 19]], 42, { r: 2, b: 3, seg: 4 }).union(g.plate([[-92, 26], [-87, 37], [-17, 37], [-11, 26]], 60, { r: 2, b: 4, seg: 4 }));
tp = tp.subtract(g.box(-228, -92, 5, 31.6, 35), g.box(-88, -14, 10, 31.6, 53), g.both((s) => join([0, 1, 2, 3].map((i) => g.plate([[-81 + i * 16, 29.6], [-73 + i * 16, 29.6], [-69 + i * 16, 34], [-77 + i * 16, 34]], 4, { r: 1.4, b: 0, z: 30.4 * s })))));
g.part('Tampa de alimentação', tp.bevel({ width: 0.4, segments: 2, angle: 44 }), g.spots(M, DOIS.flatMap((s) => [[-222, 25, 2.2, s, 2], [-104, 25, 2.2, s, 2]])));
g.part('Mecanismo da tampa', cin.guts, aco);
// chapa ondulada dos dois lados: segura as travas e o arame que faz de mola
const onda = [[-234, 17.4], [-196, 27], [-190, 31], [-178, 31], [-172, 27.4], [-160, 27.4], [-148, 35.6], [-132, 35.6], [-122, 27], [-110, 26], [-100, 19.4], [-104, 16.6], [-230, 15]];
g.part('Travas da tampa', [g.both((s) => g.plate(onda, 2, { r: 2.6, b: 0.6, seg: 3, z: 22.4 * s })), g.fix([[-184, 25.8, 3.4, 'furo'], [-140, 30, 3.4, 'furo'], [-224, 20.6, 2.2, 'rebite'], [-112, 21.4, 2.2, 'rebite']], 46.8), g.both((s) => g.wire([[-186, 25.6, 24.2 * s], [-172, 24, 25 * s], [-160, 25, 25.2 * s], [-150, 28.4, 25 * s], [-138, 30, 24.2 * s]], 0.75, { seg: 10 })), g.both((s) => g.knob(-227, 27, 21.2 * s, 5.6, 5, { n: 18 })), g.turn([[-14, 3.4], [-13, 4.2], [-3, 4.2], [-2, 3.4]], { y: 27.6, seg: 28 }), g.pin(-7, 28, 3.4, 58, { b: 0.7 })], M);
g.part('Trilho superior', g.rail(-206, -30, 39.4, { base: 3.4 }), g.mark(g.mark(L, 'M3', -120, 42.4, 10.6, 5.4), 'M7', -80, 42.4, 10.6, 5.4));
g.part('Parafusos do trilho', [-190, -120, -48].map((x) => g.screw(0, 0, 0.001, 2.6, 'hex', x).rotate(-90, 0, 0).move(x + 2.6, 43.6, 0)), aco);
/* ---------- alça de mira: orelhas furadas, diopter e as duas roldanas ---------- */
g.part('Alça de mira', [g.plate([[-250, 30], [-210, 33.6], [-210, 41], [-215, 50], [-224, 57.6], [-236, 59], [-247, 53], [-250, 44]], 32, { r: 3, b: 2.2, seg: 4 }).subtract(g.box(-270, -200, 40.6, 70, 22.4), pino(-231, 47.6, 6.6, 60, { b: 0 })), g.both((s) => g.turn([[0, 8], [0.8, 8.6], [1.6, 8.6]], { bore: 6.6, seg: 40 }).rotate(0, -90 * s, 0).move(-231, 47.6, 15.6 * s)), g.fix([[-243, 40.6, 2, 'mola'], [-216, 38, 2.4, 'fenda', 70]], 32)], g.mark(M, '3  5  7  9', -230, 36.6, 16, 16, { font: 'sans' }));
g.part('Visor', [g.bar(shape([[-6.6, 38], [6.6, 38], [6.6, 52], [4, 57], [-4, 57], [-6.6, 52]]).round(1.4), -232.6, -229.6, { b: 0.5 }).subtract(g.bar(circle(1.5, 24), -240, -220, { y: 51 }), g.turn([[-233, 4], [-231.4, 1.5]], { y: 51, seg: 32 })), g.turn([[-240, 2], [-222, 2]], { y: 41.6, seg: 20 }), g.knob(-231, 41.4, 16, 6.2, 7, { turn: 80 }), g.knob(-231, 41.4, -16, 4.6, 5, { turn: 10 }), g.box(-229.8, -228.6, 39, 48, 9, { r: 0.4 })], O);
/* ---------- cano, protetor térmico de favos, gases e massa ---------- */
g.part('Cano', g.barrel([[-1, 12.6], [46, 12.6], [50, 11], [212, 10.4], [216, 9.6], [330, 9], [446, 8.6], [446.4, 6.4], [460, 6.4]], 5.56), g.soot(g.heat(cano, 216, 420, 0.5), 455, 46, 0.7));
let qc = g.turn([[446, 9.4], [448, 10.6], [454, 10.6], [456, 9.6], [472, 9.8], [500, 13.4]], { seg: 72 }).subtract(g.turn([[440, 3.4], [470, 3.6], [472, 7], [502, 10.8]], { seg: 48 }), ...[30, 90, 150, 210, 270, 330].map((a) => g.box(468, 494, 3, 16, 3.6, { r: 1.4 }).rotate(a, 0, 0)), ...[0, 180].map((a) => g.box(449, 453, 9.4, 14, 9).rotate(a, 0, 0)));
g.part('Quebra-chamas', qc.bevel({ width: 0.3, segments: 2, angle: 46 }), g.soot(M, 498, 34, 0.75));
g.part('Arruela da boca', g.turn([[443, 9.6], [443.6, 10.4], [445.4, 10.4], [446, 9.6]], { bore: 8.4, seg: 40 }), aco);
let prot = g.bar(shape([[-20, 1], ...smooth2([[-20, 1], [-18.6, 10], [-12, 17.6], [0, 20.4], [12, 17.6], [18.6, 10], [20, 1]], 8).slice(1), [18.7, 1], ...smooth2([[18.7, 1], [17.4, 9.6], [11.2, 16.5], [0, 19.1], [-11.2, 16.5], [-17.4, 9.6], [-18.7, 1]], 8).slice(1)]), 10, 206, { b: 0.3 });
prot = prot.subtract(...[-62, -31, 0, 31, 62].flatMap((a, j) => Array.from({ length: j % 2 ? 12 : 13 }, (_, i) => extrudeShape(hexa(5.2), 14, { axis: 'y' }).move(24 + i * 13.4 + (j % 2 ? 6.7 : 0), 12, 0).rotate(a, 0, 0))));
g.part('Protetor térmico', prot, g.metal('Oxidado', 0.35));
g.part('Presilhas do protetor', [14, 200].map((x) => g.turn([[x - 3, 12.4], [x - 2.4, 13], [x + 2.4, 13], [x + 3, 12.4]], { bore: 10.6, seg: 56 })).concat(g.both((s) => join([14, 200].map((x) => g.box(x - 2.4, x + 2.4, 1, 6, 8, { z: 15.6 * s, r: 0.8 }))))), M);
g.part('Cilindro de gases', [g.turn([[-6, 11], [178, 11], [180, 12.6], [228, 12.6], [230, 11.4]], { y: -33, seg: 56 }), ...[132, 150, 168].map((x) => g.turn([[x, 11.2], [x + 1, 12], [x + 4, 12], [x + 5, 11.2]], { y: -33, bore: 10.6, seg: 56 }))], g.lathed(M));
const S = (m, r = 0.6) => g.sculpt(m, r), tubo = (r, x0, x1, y, c = 0.6) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, 0);
g.part('Bloco de gases', [S(tubo(13.4, 232, 268, 0).add(tubo(14.4, 230, 270, -33), 3).add(sdf.box(30, 26, 13, 2).move(250, -17, 0), 4).sub(tubo(9.2, 220, 280, 0), 0.3).sub(sdf.box(16, 9, 40, 2).move(250, -17, 0), 0.6), 0.55), g.fix([[238, -4, 1.9, 'mola'], [262, -4, 1.9, 'mola'], [250, -44, 2, 'furo']], 25)], g.soot(M, 262, 34, 0.5));
g.part('Regulador de gases', [g.turn([[268, 8], [286, 8], [288, 7]], { y: -33, seg: 48 }), extrudeShape(gearShape({ teeth: 18, radius: 13, depth: 0.9 }), 13, { axis: 'x', bevel: 0.6 }).move(292, -33, 0), g.turn([[298, 11.4], [301, 11.4], [302.4, 9.6]], { y: -33, bore: 5, seg: 40 }), g.box(274, 283, -26.4, -21.6, 5, { r: 0.8 })], g.soot(g.mark(aco, '1  2', 292, -20.6, 0.1, 9, { depth: 8 }), 300, 24, 0.6));
g.part('Massa de mira', [g.plate([[236, 8], [262, 8], [258, 30], [254, 40], [243, 40], [240, 30]], 13, { r: 2, b: 2, seg: 3 }).subtract(g.both((s) => g.plate([[242, 14], [256, 14], [253, 32], [245, 32]], 3, { r: 2, b: 0, z: 6.6 * s }))), g.bar(circle(10, 56).subtract(circle(7.4, 48)), 244, 254, { y: 51, b: 0.8 }).subtract(g.box(240, 258, 58, 64, 6)), g.turn([[0, 1.5], [12, 1.1]], { seg: 20 }).rotate(0, 0, 90).move(249, 39.4, 0), extrudeShape(gearShape({ teeth: 8, radius: 3.4, depth: 0.5 }), 2.4, { axis: 'y', bevel: 0.3 }).move(249, 40, 0), g.fix([[249, 24, 2.2, 'mola']], 13)], M);
/* ---------- guarda-mão com favos, costelas e a borda reforçada ---------- */
let gm = g.plate([[-6, -2], [180, -1.4], [184, -8], [184, -20], [178, -29.4], [160, -32], [126, -33.6], [115, -38], [112, -44], [121, -52], [121, -70], [116, -76], [4.4, -78.2], [-2, -74], [-18.6, -57], [-10.6, -24.6]], 60, { r: 4, b: 10, seg: 7 });
const favo = (x, y, s, d = 3.6) => extrudeShape(hexa(6.3), d).move(x, y, 30 * s);
gm = gm.subtract(g.bar(circle(15, 56), -20, 200), g.bar(circle(13.4, 48), -20, 200, { y: -33 }), g.box(-24, 96, -90, -44, 26, { r: 3 }), g.both((s) => join([0, 1, 2].flatMap((j) => Array.from({ length: j === 1 ? 7 : 8 }, (_, i) => favo(9 + i * 13.2 + (j === 1 ? 6.6 : 0), -17 - j * 11.4, s))))), g.both((s) => join([0, 1, 2, 3].map((i) => g.plate([[136 + i * 9, -8], [140 + i * 9, -8], [143 + i * 9, -25], [139 + i * 9, -25]], 4, { r: 1.4, b: 0, z: 29.6 * s })))))
  .union(g.both((s) => g.bead([[2, -9], [106, -9], [113, -14], [113, -46], [106, -52], [4, -52], [-3, -46], [-3, -14], [2, -9]], 29.5 * s, { w: 2.6, h: 1, smooth: 0 })), ...[0, 1, 2, 3, 4, 5, 6].map((i) => g.box(10 + i * 15, 15 + i * 15, -79.6, -72, 44, { r: 1.6 })));
g.part('Guarda-mão', gm.bevel({ width: 0.5, segments: 2, angle: 50 }), pol);
g.part('Ferragens do guarda-mão', [g.fix([[45.8, -60, 3.4, 'furo'], [8, -66, 2.8, 'allen'], [100, -66, 2.8, 'allen', 50]], 58), g.box(-14, -2, -66, -40, 34, { r: 1.4 }), g.box(112, 122.6, -62, -44, 30, { r: 1.2 })], M);
/* ---------- alça de transporte ---------- */
// deitada para a direita: em pé ela ficaria na frente do olho
const deita = (m) => m.move(0, -26, -22).rotate(104, 0, 0).move(0, 26, 22);
g.part('Alça de transporte', [g.clamp(-18, -6, 12.8, { ang: 90, ear: 5, t: 2.4 }), g.turn([[-18, 6.6], [-16, 8], [18, 8], [20, 6.6]], { y: 26, z: 22, seg: 40 }), g.turn([[-21, 4], [-18, 4.6], [22, 4.6], [25, 4]], { y: 26, z: 22, seg: 32 }), g.spring(2, 17, 26, 8.4, 0.7, 7, 22), g.plate([[-14, 12], [2, 12], [2, 32], [-14, 32]], 5, { r: 2, b: 1, z: 15 }), deita(g.wire([[6, 26, 22], [10, 40, 26], [44, 62, 22], [88, 76, 8], [92, 86, 0], [84, 92, 0]], 4, { seg: 18 }))], M);
g.part('Punho da alça', [g.turn([[-26, 8], [-24, 10], [-12, 10.4], [-6, 9.4], [2, 10.6], [10, 9.4], [18, 10.6], [26, 9.4], [34, 10.6], [42, 9.4], [50, 10.6], [58, 9.4], [66, 10.6], [76, 10.4], [82, 8.4]], { y: 92, seg: 48 }), g.screw(0, 0, 0.001, 4, 'phillips', 20).rotate(0, -90, 0).move(-26.4, 92, 0)].map(deita), pol);
/* ---------- grupo do gatilho, com o pino de desmontagem e o botão da trava ---------- */
let gt = g.plate([[-276, -57], [-250, -55], [-116, -53.4], [-109, -57], [-110.6, -72], [-124, -77.6], [-170, -77.6], [-228, -82], [-273, -73]], 30, { r: 2.4, b: 2, seg: 3 });
gt = gt.subtract(g.box(-166, -130, -100, -62, 9.4, { r: 1 }), g.both((s) => g.plate([[-262, -62], [-214, -61], [-211, -66], [-214, -72], [-262, -69]], 3, { r: 2, b: 0, z: 15 * s })), pino(-126, -67, 7.4, 40, { b: 0 }));
g.part('Grupo do gatilho', [gt, g.both((s) => g.turn([[0, 8.8], [1.2, 8.8], [1.8, 8.2]], { bore: 6.6, seg: 40 }).rotate(0, -90 * s, 0).move(-126, -67, 14.2 * s))], g.mark(g.mark(M, 'SEG', -141, -62, 15, 7.4, { font: 'sans' }), 'FOGO', -141, -62, -15, 9, { font: 'sans' }));
g.part('Pinos do gatilho', [g.fix([[-199, -67, 6.6, 'trava'], [-173.7, -70.4, 2.4, 'pino'], [-151.8, -68.6, 2.6, 'mola'], [-244, -66, 2.2, 'pino'], [-114, -62, 2, 'pino']], 30), g.both((s) => g.wire([[-199, -67, 16.6 * s], [-186, -62, 17 * s], [-172, -61, 17 * s], [-160, -63, 16.6 * s]], 0.8, { seg: 10 }))], aco);
g.part('Punho', [g.plate(smooth2([[-226.5, -73], [-173.4, -74.2], [-169.9, -92.4], [-176.5, -119.1], [-192.3, -156.4], [-192, -176.2], [-198.9, -183.2], [-228.8, -178.2], [-259.2, -170.1], [-260.3, -163.1], [-238.2, -130.6], [-224.8, -104.8]], 3, true), 33, { b: 11, seg: 8 }).subtract(g.both((s) => join(Array.from({ length: 11 }, (_, i) => g.box(-268 + i * 1.1, -168, -104 - i * 6.2, -101 - i * 6.2, 3.2, { z: 16.8 * s, r: 0.9 }).rotate(0, 0, 0))))), g.plate([[-255, -167.4], [-200, -180], [-200, -185.6], [-254, -173.4]], 29, { r: 1.4, b: 1.4, seg: 3 })], pol);
g.part('Parafuso do punho', g.fix([[-216, -92, 3.6, 'fenda', 70]], 32), aco);
g.part('Guarda-mato', [g.strip([[-172, -76], [-173, -101], [-168, -112], [-150.6, -118.3], [-129.5, -114.4], [-114.6, -96], [-113, -72]], 2.8, 13, { smooth: 7, b: 1 }), g.box(-120, -110, -80, -70, 15, { r: 1.4 }), g.fix([[-115, -75, 1.8, 'mola']], 15)], M);
g.part('Gatilho', g.trigger(-150, -75, { h: 31, w: 7.4, curve: 7, d: 6.4, lean: 8 }), aco);
g.part('Trava', [pino(-126, -67, 6.2, 36, { b: 1 })], aco);
g.part('Anel da trava', g.turn([[0, 6.5], [1.4, 6.5]], { bore: 5.6, seg: 36 }).rotate(0, 90, 0).move(-126, -67, -15.6), g.paint('#a8231b'));
/* ---------- placa traseira e coronha ---------- */
g.part('Placa da coronha', [g.plate([[-311, 8], [-285, 17.6], [-268, 18], [-268, -21], [-262, -53], [-272, -70], [-283, -66], [-303, -17]], 41, { r: 2, b: 1.6, seg: 3 }).subtract(g.box(-300, -200, -90, 10, 34)), g.plate([[-284, -24], [-262, -21], [-250, -30], [-248, -46], [-262, -56], [-280, -54]], 46, { r: 4, b: 1.4, seg: 3 }).subtract(g.box(-300, -240, -70, 0, 40))], M);
g.part('Pinos da placa', g.fix([[-279, 10, 3.2, 'pino'], [-295, -9, 3, 'pino'], [-279, -12, 3, 'pino'], [-275, -62, 4.6, 'trava']], 42).union(g.fix([[-272, -32, 3.6, 'fenda', 10], [-257, -42, 3.2, 'pino'], [-270, -48, 2.6, 'pino']], 46.6)), aco);
let cor = g.plate([[-512.8, -3], [-466.1, -7.3], [-445.5, -16], [-391.8, -27.1], [-306.2, 8.7], [-286.5, -64.9], [-359.2, -63], [-391.5, -68.6], [-406.6, -78.4], [-410.6, -93.6], [-410.1, -119.3], [-422.7, -124.5], [-519.8, -128.2]], 43, { r: 5, b: 12, seg: 8 });
cor = cor.subtract(g.both((s) => g.plate([[-494.4, -27.1], [-451.5, -30.9], [-421.4, -41.9], [-421.7, -58.6], [-435.1, -70.6], [-443.2, -101.1], [-496.9, -104.7]], 4, { r: 6, b: 0, z: 21.6 * s })), g.plate([[-483.7, -50.3], [-454.1, -50.3], [-449.6, -60.8], [-460.7, -84.9], [-482.8, -87.8]], 60, { r: 4, b: 0 }), g.both((s) => join([0, 1, 2, 3, 4].map((i) => g.plate([[-372 + i * 13, -46], [-367 + i * 13, -46], [-361 + i * 13, -64], [-366 + i * 13, -64]], 4, { r: 1.8, b: 0, z: 19 * s })))));
g.part('Coronha', cor.bevel({ width: 0.6, segments: 2, angle: 46 }), g.brand(pol, -462, -46, -21, 30, { look: 'emblema' }));
g.part('Ferragens da coronha', [g.fix([[-318, -34, 3.6, 'allen'], [-346, -52, 3.6, 'allen', 40]], 41), g.fix([[-425, -122, 3, 'fenda', 80]], 36), g.loop(-446, -127.4, { w: 30, h: 13, r: 1.8, ang: -96 })], aco);
g.part('Soleira', [g.plate([[-528.4, -1.9], [-510.7, -2.3], [-516.9, -128.6], [-531.5, -127.6]], 41, { r: 2.4, b: 3.4, seg: 5 }).subtract(...Array.from({ length: 15 }, (_, i) => g.box(-540, -523.6 + i * 1.2, -24 - i * 7.8, -21.4 - i * 7.8, 60))), g.wire([[-528, 0, -8], [-524, 15, -8], [-520, 19, 0], [-524, 15, 8], [-528, 0, 8]], 2.6, { seg: 14 })], bor);
/* ---------- ferrolho com ressaltos, transportador, êmbolo e alavanca ---------- */
g.part('Ferrolho', [g.box(-206, -58, -26, 10, 33, { r: 2 }).subtract(g.box(-150, -96, -30, -18, 40, { r: 2 }), g.plate([[-120, -6], [-84, -6], [-76, 2], [-84, 6], [-120, 2]], 40, { r: 2, b: 0 }), g.both((s) => join([0, 1, 2, 3, 4].map((i) => g.box(-196 + i * 7, -193 + i * 7, -14, 6, 3, { z: 16.6 * s }))))), g.turn([[-70, 9.2], [-28, 9.2], [-27, 8.2]], { seg: 40 }), ...[20, 65, 110, 155, 200, 245, 290, 335].map((a) => g.box(-27, -15, 4, 10.4, 3.8, { r: 0.5 }).rotate(a, 0, 0)), g.turn([[-27, 7.4], [-15, 7.4]], { bore: 5, seg: 36 }), g.box(-60, -18, 6, 9.6, 5, { r: 0.6 }).rotate(90, 0, 0), g.turn([[-60, 8], [-14, 8], [-12, 9.8], [-10, 9.8], [-9, 8], [-7, 9.8], [-5, 9.8], [-4, 8]], { y: -33, seg: 36 })], g.soot(aco, -20, 50, 0.4));
g.part('Mola recuperadora', g.spring(-240, -204, -10, 5, 1, 9), aco);
g.part('Alavanca de armar', [g.box(-120, -32, -9.6, 0.4, 3.4, { z: 24.4, r: 1.2 }).subtract(...[0, 1, 2, 3, 4].map((i) => g.box(-114 + i * 5, -112 + i * 5, -12, 4, 2, { z: 26.4 }))), g.plate([[-74, -14], [-46, -13], [-40, -7], [-42, 2], [-50, 4], [-70, 3], [-77, -5]], 9, { r: 3, b: 2, seg: 4, z: 29 }), g.turn([[0, 7.6], [2, 8.4], [16, 9.2], [21, 9.2], [23, 7.6]], { bore: 4, seg: 44 }).rotate(0, -90, 0).move(-58.7, -5.6, 31)], g.grip(M, 'bars', [[-76, -14], [-41, -14], [-41, 4], [-76, 4]], { pitch: 2.4, border: false, side: 1 }));
/* ---------- caixa de 200 tiros ---------- */
let cm = g.plate([[-136, -84], [20, -84], [22, -92], [22, -196], [14, -205], [-132, -205], [-140, -196], [-140, -92]], 74, { r: 4, b: 7, seg: 6, z: -6 });
cm = cm.subtract(g.both((s) => join([0, 1, 2, 3].flatMap((j) => Array.from({ length: j % 2 ? 5 : 6 }, (_, i) => extrudeShape(hexa(11), 2.8).move(-117 + i * 23 + (j % 2 ? 11.5 : 0), -112 - j * 20, -6 + 37 * s))))), g.both((s) => g.box(-60, -52, -206, -182, 4, { z: -6 + 36.6 * s, r: 1.6 }))).union(...[0, 1, 2, 3, 4].map((i) => g.box(-122 + i * 30, -114 + i * 30, -207, -200, 58, { z: -6, r: 1.6 })), g.both((s) => g.box(-139, -133, -194, -92, 60, { z: -6, r: 1.6 }).move(s > 0 ? 0 : 153.6, 0, 0)));
g.part('Caixa de munição', cm.bevel({ width: 0.5, segments: 2, angle: 46 }), g.mark(g.mark(g.brand(g.polymer('#292b2e', 0.5, true), -59, -186, -43, 50, { look: 'nome', fill: '#b9b38c' }), '200 CART 5,56 NA CINTA', -59, -91.6, 31, 74, { font: 'sans', fill: '#b9b38c' }), '200 CART 5,56 NA CINTA', -59, -91.6, -43, 74, { font: 'sans', fill: '#b9b38c' }));
g.part('Tampa da caixa de munição', [g.box(-140, 22, -88, -79, 77, { z: -6, r: 2.4 }).subtract(g.box(-94, -4, -96, -70, 24, { z: -42 })), g.box(-118, -10, -80, -56, 30, { z: 4, r: 2 }).subtract(g.box(-112, -16, -74, -50, 22, { z: 4 })), g.both((s) => join([-116, -2].map((x) => g.plate([[x - 7, -78], [x + 7, -78], [x + 6, -100], [x - 6, -100]], 3, { r: 2, b: 1, z: -6 + 39 * s }).union(g.box(x - 6, x + 6, -101, -96, 5, { z: -6 + 40 * s, r: 1.2 }))))), g.box(-110, -20, -58, -53, 37, { r: 1 })], g.polymer('#232527', 0.48, true));
g.part('Pinos da caixa de munição', g.fix([[-116, -84, 1.8, 'pino'], [-2, -84, 1.8, 'pino']], 77.4, { z: -6 }), aco);
const bal = { r: 4.8, len: 44.7, bullet: 2.85, tip: 12.7 };
const caminho = [[0, 20], [-16, 20], [-32, 18.6], [-44, 8], [-46, -20], [-44, -86]], naB = g.belt(-70, caminho, { ...bal, pitch: 11, n: 4 }), pende = g.belt(-70, caminho, { ...bal, pitch: 11, skip: 4 });
g.part('Estojos na bandeja', naB.shell, g.brass());
g.part('Balas na bandeja', naB.bullet, g.copper());
g.part('Elos na bandeja', naB.link, g.metal('Fosfatizado', 0.1));
g.part('Estojos da cinta', pende.shell, g.brass());
g.part('Balas da cinta', pende.bullet, g.copper());
g.part('Elos da cinta', pende.link, g.metal('Fosfatizado', 0.1));
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
const bx = [[235.1, -49.2]][0];
g.bipod(bx[0], bx[1], 262, { open: bipe, back: true, leg: 'chapa', r: 5, spread: 22 });
g.part('Garfo do bipé', [g.turn([[bx[0] - 11, 14.6], [bx[0] - 10, 15.6], [bx[0] + 10, 15.6], [bx[0] + 11, 14.6]], { y: -33, bore: 11.6, seg: 56 }), g.both((s) => g.plate([[bx[0] - 9, -34], [bx[0] + 9, -34], [bx[0] + 7, bx[1] - 8], [bx[0] - 7, bx[1] - 8]], 4, { r: 3, b: 1, z: 13.4 * s })), g.fix([[bx[0], -37, 2.4, 'mola']], 31), g.both((s) => g.spring(bx[0] - 9, bx[0] + 9, bx[1] + 3, 3, 0.7, 6, 17.6 * s))], M);
/* ---------- partes móveis ---------- */
g.joint('eixo_cinta', -70, 20, 0, ['Estojos na bandeja', 'Balas na bandeja', 'Elos na bandeja']);
g.joint('eixo_cinta_desce', -70, 20, 0, ['Estojos da cinta', 'Balas da cinta', 'Elos da cinta']);
g.joint('eixo_carregador', -60, -62, 0, ['Caixa de munição', 'Tampa da caixa de munição', 'Pinos da caixa de munição', 'eixo_cinta', 'eixo_cinta_desce']);
g.joint('eixo_tampa', -7, 28, 0, ['Tampa de alimentação', 'Mecanismo da tampa', 'Travas da tampa', 'Trilho superior', 'Parafusos do trilho', 'Alça de mira', 'Visor']);
g.joint('eixo_ferrolho', -40, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', -58, -5, 28, ['Alavanca de armar']);
g.joint('eixo_gatilho', -150, -72, 0, ['Gatilho']);
g.joint('eixo_seletor', -126, -67, 0, ['Trava']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.joint('eixo_bipe', ...[[235.1, -49.2]][0], 0, ['Bipé']);
g.socket('soquete_boca', 501, 0);
g.socket('soquete_ejecao', -66, -37, 24);
g.socket('soquete_mira', -231, 51);
g.socket('soquete_mao_direita', -218, -120);
g.socket('soquete_mao_esquerda', 90, -68);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ z: -12, y: 7 }, { z: -46, y: -8 }, { z: -58, y: -170 }, { z: -58, y: -440 }], seat: { y: -4 } },
  cover: { joint: 'eixo_tampa', open: { rz: -68 } },
  feed: { eixo_cinta: { z: 11 }, eixo_cinta_desce: { y: 11 } },
  bolt: { joint: 'eixo_ferrolho', travel: 104, over: 2, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -104 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -12 } },
  select: { joint: 'eixo_seletor', fire: { z: 3 }, auto: { z: 3 }, stops: [{ z: 3 }] },
  shell: { joint: 'eixo_capsula', at: { x: -60, y: -36, z: 24 }, speed: [0.4, 0.5, 2.8] },
  rate: 800, auto: true, kick: 0.6, tilt: { rx: 16, rz: 4 },
});
g.anim('Dobrar o bipé', { cues: [[0.5, 'clique'], [1.7, 'clique']] }, { eixo_bipe: [[0, { rz: 0 }], [0.5, { rz: -90 }], [1.2, { rz: -90 }], [1.7, { rz: 0 }]] });
// clarão, bala, cápsula e sons de manuseio; o disparo usa o cano e a cadência desta arma
kitArma('m249');
som('Disparo', { modelo: 'm4a1', acao: 'metralhadora', cano: 465, cadencia: 800, quando: ['tiro'] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Trilhos da caixa': 0.1, 'Alça de transporte': 0.1, 'Presilhas do protetor': 0.1 });
