// QUEIXADA 7,62 (metralhadora média de cinta, no estilo da M60), 7,62×51 mm. 1.105 mm, cano de 560 mm, caixa de 100 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Queixada', { finish: 'Fosfatizado', stock: 'Preto', stockColor: '#2a2c2f', wear: 0.42 });
const bipe = param('bipe', 'Aberto', { options: ['Aberto', 'Dobrado'], label: 'Bipé' }) === 'Aberto';
const pol = g.polymer('#2a2c2f', 0.52), M = g.metal(undefined, 0.38), O = g.metal('Oxidado', 0.32), aco = g.steel('#83878a', 0.32), bor = g.rubber('#1b1c1e'), lona = g.metal('Verde', 0.3), DOIS = [1, -1];
const S = (m, r = 0.6) => g.sculpt(m, r), tubo = (r, x0, x1, y, c = 0.6) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, 0), pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
/* ---------- caixa comprida, de chapa rebitada ---------- */
let cx = g.plate([[4, 17], [-28, 17], [-34, 20], [-46, 24], [-232, 24], [-236, 18], [-236, -50], [-170, -54], [-168, -66], [4, -66]], 46, { r: 2, b: 2, seg: 3 });
cx = cx.subtract(g.box(-222, 10, -26, 15, 38, { r: 2 }), g.box(-216, 10, -60, -20, 32, { r: 2 }), g.box(-122, -28, 14, 60, 80), g.box(-114, -24, -15, 9, 14, { z: 24, r: 2 }), g.box(-206, -26, -25.4, -20.6, 10, { z: 21, r: 1 }), g.bar(circle(12.6, 48), -30, 20),
  g.both((s) => g.plate([[-222, -32], [-132, -32], [-124, -38], [-132, -44], [-222, -44]], 3, { r: 2.4, b: 0.6, z: 23 * s })), g.both((s) => g.plate([[-112, -34], [-10, -34], [-10, -60], [-112, -60]], 3, { r: 4, b: 0.8, z: 23 * s })));
g.part('Caixa', cx.bevel({ width: 0.4, segments: 2, angle: 44 }), g.brand(g.hollow(g.spots(M, DOIS.flatMap((s) => [...[-222, -194, -166, -138].map((x) => [x, 15, 2.8, s, 1]), ...[-226, -204, -182].map((x) => [x, -48.6, 2.6, s, 2]), ...[-100, -76, -52, -28].map((x) => [x, -47, 3, s, 2])])), -221, 9, -59, 14.6, 18.9), -178, -4, -23, 74, { model: 'QUEIXADA', cal: '7,62x51', serial: 'FB-26-024', fill: '#b1b2ae' }));
const friso = (x0, x1, y, h) => g.both((s) => g.bar(shape([[0, -h], [1.8, -h * 0.45], [1.8, h * 0.45], [0, h]]), x0, x1, { b: 0.4 }).rotate(s > 0 ? 0 : 180, 0, 0).move(0, y, 22.9 * s));
g.part('Trilhos da caixa', [friso(-228, -4, -17.4, 1.8), friso(-228, -4, -28.6, 1.8), friso(-160, -4, -63, 2),
  // moldura da janela de ejeção e o defletor soldado atrás dela
  g.plate([[-121, 13], [-17, 13], [-17, -16.4], [-121, -16.4]], 2, { r: 3, b: 0.5, z: 23.8 }).subtract(g.plate([[-114, 9], [-24, 9], [-24, -14], [-114, -14]], 8, { r: 2, b: 0, z: 23 })), g.plate([[-132, 10], [-121, 12], [-121, -13], [-128, -8]], 9, { r: 2, b: 2, seg: 3, z: 26 })], M);
g.part('Rebites da caixa', [g.fix([[-228, -8, 3, 'rebite'], [-228, -38, 3, 'rebite'], [-118, -48, 2.6, 'rebite'], [-6, -8, 3.2, 'rebite'], [-6, 8, 3.2, 'rebite'], [-6, -40, 3, 'rebite'], [-6, -56, 3, 'rebite'], [-90, 19, 0.01, 'rebite']].slice(0, 7), 46), g.fix([[-117.6, 9.6, 1.6, 'rebite'], [-20.4, 9.6, 1.6, 'rebite'], [-20.4, -13, 1.6, 'rebite'], [-117.6, -13, 1.6, 'rebite']], 49.6, { side: 1 })], M);
/* ---------- munhão com o prendedor do cano ---------- */
g.part('Munhão', [g.bar(shape([[-21, 18], [21, 18], [22, 8], [22, -58], [-22, -58], [-22, 8]]).round(1.8), -26, 3, { b: 1 }).subtract(g.bar(circle(14.2, 56), -40, 20), g.bar(circle(12, 48), -40, 20, { y: -30 })), g.turn([[2, 16.6], [2.8, 17.4], [7, 17.4], [7.8, 16.6]], { bore: 14, seg: 64 })], O);
g.part('Trava do cano', [g.lever(-12, 2, 24.4, { len: 24, ang: 168, w: 8, r: 6.4, t: 3, ribs: 5 }), g.fix([[-12, 2, 3, 'sextavado', 10]], 47, { side: -1 }), g.fix([[-20, -12, 2.2, 'mola']], 45)], O);
/* ---------- bandeja, mecanismo e tampa de alimentação ---------- */
const cin = g.feeder({ x0: -122, x1: -34, y: 15.4, w: 104, side: -1, r: 5.97, top: 36, back: -206 });
g.part('Bandeja', [cin.tray, g.turn([[-124, 2.8], [-122, 3.4], [-32, 3.4], [-30, 2.8]], { y: 14, z: 26, seg: 24 }), g.fix([[-119, 13, 1.8, 'fenda'], [-37, 13, 1.8, 'fenda']], 50, { side: 1 })], M);
let tp = g.plate([[-226, 21], [-222, 33], [-206, 38], [-124, 41], [-42, 43], [-30, 38], [-27, 27], [-122, 27], [-128, 21]], 44, { r: 2.4, b: 4, seg: 5 }).union(g.plate([[-126, 28], [-121, 42], [-37, 42], [-31, 28]], 70, { r: 2.4, b: 5, seg: 5 }));
tp = tp.subtract(g.box(-216, -126, 5, 35, 36), g.box(-122, -36, 10, 36.2, 62), g.both((s) => join([0, 1, 2, 3].map((i) => g.plate([[-112 + i * 19, 32], [-102 + i * 19, 32], [-97 + i * 19, 37.6], [-107 + i * 19, 37.6]], 4, { r: 1.6, b: 0, z: 35 * s })))))
  // costelas estampadas no teto, em ponta de flecha
  .union(...[-206, -188, -170, -152].flatMap((x) => DOIS.map((s) => g.box(x, x + 5, 36, 41.4 + (x + 206) * 0.03, 15, { r: 1.6 }).rotate(0, 24 * s, 0).move(((x + 2.5) * (1 - Math.cos(24 * DEG))), 0, 7 * s + (x + 2.5) * Math.sin(24 * DEG) * s))));
g.part('Tampa de alimentação', tp.bevel({ width: 0.4, segments: 2, angle: 46 }), g.spots(M, DOIS.flatMap((s) => [[-212, 27, 2.4, s, 2], [-140, 27, 2.4, s, 2]])));
g.part('Mecanismo da tampa', cin.guts, aco);
g.part('Trava da tampa', [g.lever(-216, 26, 22.4, { len: 20, ang: 62, w: 8, r: 6, t: 3, ribs: 4 }), g.pin(-216, 26, 4, 50, { b: 0.8 }), g.fix([[-216, 26, 4.4, 'sextavado']], 45, { side: -1 }), g.spring(-210, -196, 22.6, 1.8, 0.45, 7, 24)], O);
g.part('Dobradiça da tampa', [g.both((s) => g.turn([[0, 6], [1, 6.6], [9, 6.6], [10, 6]], { bore: 3, seg: 36 }).rotate(0, 90, 0).move(-30, 30, 30 * s + 5)), g.turn([[0, 3], [80, 3]], { seg: 24 }).rotate(0, 90, 0).move(-30, 30, 40), g.both((s) => g.box(-36, -24, 14, 28, 9, { z: 26 * s, r: 1.4 }))], M);
/* ---------- alça de mira de escada, no munhão ---------- */
let escada = g.bar(shape([[-10, 22], [10, 22], [10, 84], [7, 90], [-7, 90], [-10, 84]]).round(1.2), -16, -11.6, { b: 0.6 }).subtract(g.bar(rect(11, 50, 1.6).move(0, 58), -30, 0), ...Array.from({ length: 11 }, (_, i) => g.box(-12.2, -10, 35.4 + i * 4.4, 36 + i * 4.4, i % 2 ? 26 : 40)));
g.part('Base da alça', [g.plate([[-27, 15], [3, 15], [1, 24], [-4, 30], [-22, 30], [-26, 24]], 27, { r: 2, b: 2, seg: 4 }).subtract(g.box(-24, -4, 22, 40, 21)), g.fix([[-13.8, 25.4, 2.8, 'fenda', 60], [-4, 20, 1.8, 'mola']], 27)], M);
g.part('Alça de mira', [escada, g.box(-17.6, -10, 58.6, 68, 24, { r: 1.4 }).subtract(g.bar(circle(1.6, 24), -30, 0, { y: 63.4 }), g.turn([[-19, 4.2], [-16.4, 1.6]], { y: 63.4, seg: 28 })), g.knob(-13.8, 63.4, 12, 5, 5.4, {}), g.knob(-13.8, 63.4, -12, 3.6, 3.4, {}), g.strip([[-20, 24], [-14, 26.6], [-6, 24]], 0.8, 14, { smooth: 5, b: 0.2 })], g.mark(g.mark(g.mark(O, '3', -8, 41, 9.6, 2, { font: 'sans' }), '7', -8, 60, 9.6, 2, { font: 'sans' }), '11', -8, 78, 9.6, 3, { font: 'sans' }));
/* ---------- cano, gases e massa ---------- */
g.part('Cano', g.barrel([[-1, 14], [60, 14], [66, 12.4], [300, 11.6], [500, 11], [540, 10.6], [560, 10.4], [562, 9], [580, 9]], 7.62), g.soot(g.heat(g.lathed(g.metal('Oxidado', 0.25)), 300, 470, 0.5), 575, 50, 0.7));
let qc = g.turn([[562, 11.4], [564, 13], [574, 13], [578, 11.6], [626, 11.6], [650, 8.4]], { seg: 72 }).subtract(g.turn([[560, 4.4], [584, 4.6], [588, 7.6], [652, 6.8]], { seg: 48 }), ...[36, 108, 180, 252, 324].map((a) => g.box(588, 638, 4, 16, 3.4, { r: 1.5 }).rotate(a, 0, 0)), ...[0, 180].map((a) => g.box(566, 571, 11.6, 16, 10).rotate(a, 0, 0)));
g.part('Quebra-chamas', qc.bevel({ width: 0.3, segments: 2, angle: 46 }), g.soot(M, 646, 40, 0.75));
g.part('Cilindro de gases', [g.turn([[280, 10.4], [282, 12.4], [470, 12.4], [472, 14], [500, 14], [504, 11], [512, 11]], { y: -30, seg: 56 }), ...[318, 336, 354, 372, 390].map((x) => g.turn([[x, 12.6], [x + 1.2, 13.6], [x + 5, 13.6], [x + 6.2, 12.6]], { y: -30, bore: 12, seg: 56 })), g.turn([[0, 7], [282, 7]], { y: -30, seg: 32 })], g.soot(g.lathed(M), 506, 40, 0.5));
g.part('Porca dos gases', [extrudeShape(ngon(6, 13.6), 12, { axis: 'x', bevel: 1 }).move(516, -30, 0), g.turn([[522, 8.6], [525, 8.6], [526, 7.6]], { y: -30, bore: 3.4, seg: 36 }), g.wire([[512, -17, 6], [500, -13, 11], [490, -13, 12.6]], 0.8, { seg: 10 })], g.soot(aco, 524, 22, 0.5));
g.part('Suportes dos gases', [S(tubo(14.6, 470, 500, 0).add(tubo(15.4, 468, 502, -30), 3).add(sdf.box(26, 24, 15, 2).move(485, -15, 0), 4).sub(tubo(10.4, 460, 510, 0), 0.3).sub(sdf.box(14, 8, 40, 2).move(485, -15, 0), 0.6), 0.6), S(tubo(14.2, 300, 313, 0).add(tubo(14.6, 300, 313, -30), 2).add(sdf.box(11, 24, 13, 1.4).move(306.5, -15, 0), 3).sub(tubo(11, 290, 320, 0), 0.3), 0.6), g.fix([[476, -4, 2, 'mola'], [494, -4, 2, 'mola'], [306.5, -15, 2.4, 'fenda']], 26)], M);
g.part('Massa de mira', [g.plate([[506, 8], [546, 8], [534, 60], [530, 70], [514, 70], [512, 60]], 14, { r: 2.4, b: 2.4, seg: 4 }).subtract(g.plate([[516, 20], [534, 20], [527, 48], [519, 48]], 40, { r: 2.4, b: 0 }), g.box(500, 550, 57, 90, 6.8, { r: 1 })), g.turn([[0, 1.7], [7.4, 1.2]], { seg: 20 }).rotate(0, 0, 90).move(522, 56, 0), extrudeShape(gearShape({ teeth: 8, radius: 3, depth: 0.5 }), 2, { axis: 'y', bevel: 0.3 }).move(522, 56.6, 0), g.turn([[504, 13.4], [506, 14.6], [546, 14.6], [548, 13.4]], { seg: 56, bore: 10.6 }), g.fix([[509.6, 12.4, 1.9, 'mola'], [540, 12.4, 1.9, 'mola']], 15)], M);
/* ---------- capa térmica em V e guarda-mão com costelas inclinadas ---------- */
let capa = g.bar(shape([[-27, 2], [-27, 10], [-20.6, 20], [-12, 25.4], [12, 25.4], [20.6, 20], [27, 10], [27, 2]]).round(2), 34, 272, { b: 1.4 }).subtract(g.bar(shape([[-24.8, 0], [-24.8, 9.4], [-19.2, 18.2], [-11.4, 23.2], [11.4, 23.2], [19.2, 18.2], [24.8, 9.4], [24.8, 0]]), 20, 290), ...Array.from({ length: 12 }, (_, i) => extrudeShape(shape([[0, -11], [8, -11], [13, 0], [8, 11], [0, 11], [5, 0]]).round(1.2), 20, { axis: 'y' }).move(46 + i * 18, 14, 0)),
  g.both((s) => join(Array.from({ length: 12 }, (_, i) => extrudeShape(rect(9, 5, 2.4), 12, { axis: 'y' }).move(0, 14, 0).rotate(62 * s, 0, 0).move(50 + i * 18, 5.6, 0)))));
g.part('Capa térmica', capa, O);
g.part('Parafusos da capa', [g.fix([[40, 6, 2.6, 'allen'], [266, 6, 2.6, 'allen', 50], [153, 6, 2.2, 'rebite']], 54), ...[38, 268].map((x) => g.turn([[x - 3, 13.6], [x - 2.4, 14.4], [x + 2.4, 14.4], [x + 3, 13.6]], { bore: 12, seg: 48 }))], M);
let gm = g.plate([[2, 2], [262, 2], [272, -2], [274, -50], [262, -66], [18, -72], [2, -70]], 63, { r: 4, b: 13, seg: 9 }).subtract(g.bar(circle(16, 56), -10, 290), g.bar(circle(16, 48), -10, 290, { y: -30 }));
gm = gm.subtract(g.both((s) => join(Array.from({ length: 9 }, (_, i) => g.plate([[28 + i * 25, -12], [38 + i * 25, -12], [49 + i * 25, -54], [39 + i * 25, -54]], 5, { r: 3.4, b: 0, z: 31.8 * s })))), ...Array.from({ length: 9 }, (_, i) => g.box(34 + i * 25, 42 + i * 25, -80, -66, 26, { r: 2.6 })))
  .union(g.both((s) => join(Array.from({ length: 8 }, (_, i) => g.plate([[43.6 + i * 25, -12], [46.4 + i * 25, -12], [57.4 + i * 25, -54], [54.6 + i * 25, -54]], 2, { r: 1.2, b: 0.8, z: 31.2 * s })))), g.both((s) => g.bar(circle(2.4, 20), 14, 262, { b: 0.8 }).move(0, -2.4, 30.4 * s)));
g.part('Guarda-mão', gm.bevel({ width: 0.6, segments: 2, angle: 48 }), pol);
g.part('Ferragens do guarda-mão', [g.fix([[12, -34, 3.4, 'fenda', 40], [262, -30, 3.4, 'fenda', 70]], 62), g.box(262, 275, -58, -6, 40, { r: 3 }).subtract(g.bar(circle(13, 48), 250, 290, { y: -30 }), g.bar(circle(16, 48), 250, 290)), g.loop(150, -70, { w: 30, h: 13, r: 1.8 }), g.box(138, 162, -73, -67, 12, { r: 1.6 })], M);
/* ---------- alça de transporte ---------- */
// deitada para a direita: em pé ela ficaria na frente do olho
const deita = (m) => m.move(0, -20, 0).rotate(82, 0, 0).move(0, 20, 0);
g.part('Alça de transporte', [g.clamp(8, 24, 14, { ang: 0, ear: 7, t: 3 }), g.plate([[8, 14], [24, 14], [22, 26], [10, 26]], 9, { r: 1.6, b: 1.4, seg: 3 }), deita(g.wire([[16, 20, 0], [16, 34, 6], [21, 58, 9], [30, 72, 4], [40, 76, 0]], 4.4, { seg: 20 })), g.pin(16, 22, 3, 14, { b: 0.6 }), g.spring(9, 23, 26.6, 4, 0.7, 5)], M);
g.part('Punho da alça', [g.turn([[30, 8.6], [32, 10.6], [44, 11], [52, 10], [60, 11.2], [68, 10], [76, 11.2], [84, 10], [92, 11.2], [100, 10], [108, 11.2], [118, 10.8], [122, 9]], { y: 76, seg: 48 }), g.screw(0, 0, 0.001, 4, 'slot', 20).rotate(0, 90, 0).move(122, 76, 0)].map(deita), pol);
/* ---------- grupo do gatilho, punho, guarda-mato e trava ---------- */
let gt = g.plate([[-170, -48], [-30, -62], [-30, -74], [-58, -80], [-112, -82], [-166, -82], [-172, -72]], 28, { r: 2, b: 2.2, seg: 4 }).subtract(g.box(-94, -56, -110, -60, 9.6, { r: 1 }), g.both((s) => g.plate([[-54, -67], [-36, -68], [-36, -72], [-54, -75]], 3, { r: 1.4, b: 0, z: 14 * s })));
g.part('Grupo do gatilho', gt, g.mark(g.mark(M, 'S', -140, -73, -14, 2.6, { font: 'sans', fill: '#d8d8d2' }), 'F', -110, -73, -14, 2.4, { font: 'sans', fill: '#c0392b' }));
g.part('Pinos do gatilho', [g.fix([[-160, -72, 4.4, 'trava'], [-100, -70, 2.4, 'mola'], [-84, -72, 2.4, 'pino'], [-42, -70, 3, 'pino']], 28), g.both((s) => g.strip([[-164, -78], [-140, -80], [-110, -80], [-50, -72], [-40, -70]], 1.4, 4, { smooth: 6, b: 0.3, z: 15.4 * s }))], aco);
g.part('Punho', [g.plate(smooth2([[-104, -78], [-162, -78], [-160, -88], [-172, -114], [-184, -146], [-188, -164], [-180, -172], [-146, -178], [-136, -170], [-128, -142], [-116, -112], [-108, -90]], 3, true), 34, { b: 12, seg: 9 }), g.plate([[-184, -169], [-146, -176], [-146, -181], [-184, -174.6]], 30, { r: 1.4, b: 1.4, seg: 3 })], g.brand(g.grip(pol, 'checker', [[-120, -92], [-156, -92], [-179, -158], [-142, -166]], { pitch: 1.9 }), -140, -86, 15, 12, { look: 'emblema' }));
g.part('Parafuso do punho', g.fix([[-150, -112, 4, 'fenda', 65]], 34), aco);
g.part('Guarda-mato', [g.strip([[-40, -72], [-42, -94], [-52, -107], [-70, -111], [-92, -109], [-108, -101], [-113, -86]], 2.8, 14, { smooth: 7, b: 1 }), g.box(-48, -36, -80, -70, 16, { r: 1.6 })], M);
g.part('Gatilho', g.trigger(-72, -74, { h: 28, w: 7.4, curve: 7, d: 6.4 }), aco);
g.part('Trava', [g.lever(-125, -66, -14.4, { len: 20, ang: 158, w: 7, r: 5.4, t: 2.8, ribs: 4 }), g.fix([[-125, -66, 3.4, 'pino']], 29, { side: 1 })], O);
/* ---------- coronha ---------- */
let cor = g.plate([[-234, 26], [-340, 34], [-396, 38], [-440, 40], [-447, 30], [-447, -90], [-440, -104], [-416, -98], [-346, -64], [-300, -54], [-234, -50]], 47, { r: 5, b: 13, seg: 9 });
cor = cor.subtract(g.both((s) => g.plate([[-256, 10], [-420, 22], [-428, 16], [-428, -74], [-418, -80], [-350, -48], [-300, -38], [-256, -34]], 4, { r: 7, b: 0, z: 23.4 * s })), g.plate([[-396, -10], [-424, -8], [-424, -66], [-416, -68], [-376, -46]], 70, { r: 6, b: 0 }), g.both((s) => join([0, 1, 2, 3, 4, 5].map((i) => g.plate([[-352 + i * 14, 8 - i * 0.6], [-346 + i * 14, 8 - i * 0.6], [-338 + i * 14, -26 - i * 0.3], [-344 + i * 14, -26 - i * 0.3]], 4, { r: 2.2, b: 0, z: 21.2 * s })))));
g.part('Coronha', cor.bevel({ width: 0.6, segments: 2, angle: 46 }), pol);
g.part('Ferragens da coronha', [g.plate([[-246, 27], [-230, 26], [-230, -52], [-246, -52]], 49, { r: 1.6, b: 1.6, seg: 3 }), g.fix([[-238, 14, 3.4, 'trava'], [-238, -40, 3.4, 'trava']], 49), g.loop(-330, -58, { w: 32, h: 13, r: 1.8, ang: -100 }), g.box(-342, -318, -62, -55, 12, { r: 1.6 }), g.fix([[-326, 24, 3, 'allen']], 40)], M);
g.part('Soleira', [g.plate([[-442, 42], [-452, 38], [-456, 0], [-455, -84], [-448, -106], [-440, -106], [-444, -60]], 43, { r: 2.4, b: 7, seg: 6 }).subtract(...Array.from({ length: 16 }, (_, i) => g.box(-470, -452.6, 24 - i * 7.6, 27 - i * 7.6, 60))), g.plate([[-440, 40], [-456, 36], [-458, 42], [-436, 48]], 41, { r: 2, b: 2, seg: 4 }), g.fix([[-448, 41, 2, 'pino']], 42)], bor);
/* ---------- ferrolho, haste de comando e alavanca ---------- */
g.part('Ferrolho', [g.turn([[-200, 13], [-198, 14.6], [-66, 14.6], [-64, 13.4]], { seg: 56 }).subtract(g.box(-170, -96, -20, -9, 40, { r: 2 }), g.plate([[-150, 2], [-110, 6], [-100, 12], [-110, 14], [-150, 9]], 60, { r: 2, b: 0 })), g.turn([[-66, 10.2], [-30, 10.2], [-29, 9.2]], { seg: 44 }), ...[60, 240].map((a) => g.box(-29, -15, 4, 12.4, 9, { r: 1 }).rotate(a, 0, 0)), g.turn([[-29, 8.4], [-15, 8.4]], { bore: 6, seg: 40 }), g.box(-64, -18, 8.4, 11.4, 5, { r: 0.7 }).rotate(80, 0, 0), g.turn([[-190, 7], [-20, 7], [-18, 9.4], [-14, 9.4], [-12, 7.4], [-9, 9.4], [-5, 9.4], [-4, 8]], { y: -30, seg: 36 }), g.box(-150, -118, -32, -6, 14, { r: 1.6 })], g.soot(aco, -20, 50, 0.4));
g.part('Mola recuperadora', g.spring(-220, -192, -30, 6.4, 1.1, 8), aco);
g.part('Alavanca de armar', [g.box(-84, -20, -27.6, -18.6, 4, { z: 25.4, r: 1.4 }).subtract(...[0, 1, 2, 3].map((i) => g.box(-78 + i * 6, -75.6 + i * 6, -30, -16, 2, { z: 27.6 }))), g.plate([[-46, -30], [-26, -30], [-24, -22], [-30, -15], [-44, -15], [-49, -22]], 8, { r: 3, b: 2, seg: 4, z: 30 }), g.turn([[0, 6], [2, 7], [18, 7.8], [24, 7.8], [26, 6.4]], { seg: 44, bore: 2.6 }).rotate(0, -90, 0).move(-36, -22.6, 32)], M);
/* ---------- caixa de 100 tiros pendurada do lado esquerdo ---------- */
let cm = g.plate([[-134, -28], [-6, -28], [-2, -34], [-2, -160], [-10, -168], [-130, -168], [-138, -160], [-138, -34]], 66, { r: 4, b: 5, seg: 5, z: -60 });
cm = cm.subtract(...[-93, -27].map((z) => g.plate([[-124, -46], [-16, -46], [-16, -152], [-124, -152]], 3, { r: 6, b: 0.8, z }))).union(...[-93, -27].map((z) => join([...[[[-110, -62], [-30, -136]], [[-110, -136], [-30, -62]]].map((q) => g.bead(q, z + (z < -60 ? 1.4 : -1.4), { w: 8, h: 1.8, flat: 0.4 })), g.bead([[-70, -54], [-26, -99], [-70, -144], [-114, -99], [-70, -54]], z + (z < -60 ? 1.4 : -1.4), { w: 4, h: 1.4, smooth: 0 })])));
g.part('Caixa de munição', cm.bevel({ width: 0.4, segments: 2, angle: 46 }), g.mark(g.brand(g.spots(lona, [[-130, -40, 2.4, -1, 2], [-10, -40, 2.4, -1, 2], [-130, -156, 2.4, -1, 2], [-10, -156, 2.4, -1, 2]]), -70, -99, -91.6, 24, { look: 'emblema', fill: '#c9b978' }), '100 CART 7,62 NA CINTA', -70, -39, -93, 88, { font: 'sans', fill: '#c9b978' }));
g.part('Tampa da caixa de munição', [g.box(-136, -4, -33, -24, 69, { z: -60, r: 2.4 }).subtract(g.box(-114, -26, -44, -10, 24, { z: -58 })), g.both((s) => g.box(-70 + 46 * s - 6, -70 + 46 * s + 6, -52, -25, 3, { z: -95.6, r: 1.4 }).union(g.turn([[0, 2], [12, 2]], { y: -50, z: -97, seg: 18 }).move(-70 + 46 * s - 6, 0, 0))), g.box(-112, -28, -24, -9, 4, { z: -26, r: 1 }), g.wire([[-100, -24, -60], [-100, -16, -70], [-92, -12, -78], [-48, -12, -78], [-40, -16, -70], [-40, -24, -60]], 2, { seg: 14 })], lona);
const bal = { r: 5.97, len: 51.2, bullet: 3.92, tip: 18, neck: 4.4 };
const caminho = [[0, 22], [-18, 22], [-36, 21], [-54, 12], [-60, -8], [-60, -36]], naB = g.belt(-112, caminho, { ...bal, pitch: 13.6, n: 4 }), pende = g.belt(-112, caminho, { ...bal, pitch: 13.6, skip: 4 });
g.part('Estojos na bandeja', naB.shell, g.brass());
g.part('Balas na bandeja', naB.bullet, g.copper());
g.part('Elos na bandeja', naB.link, g.metal('Fosfatizado', 0.1));
g.part('Estojos da cinta', pende.shell, g.brass());
g.part('Balas da cinta', pende.bullet, g.copper());
g.part('Elos da cinta', pende.link, g.metal('Fosfatizado', 0.1));
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
g.bipod(540, -8, 300, { open: bipe, back: true, leg: 'chapa', r: 5.4, spread: 23 });
g.part('Garfo do bipé', [g.turn([[528, 16], [529, 17], [551, 17], [552, 16]], { bore: 14.4, seg: 60 }), g.both((s) => g.plate([[530, 0], [550, 0], [548, -16], [532, -16]], 5, { r: 3, b: 1.2, z: 13.6 * s })), g.fix([[540, 0, 3, 'sextavado']], 33), g.both((s) => g.spring(530, 550, -1, 3.2, 0.8, 6, 18.6 * s))], M);
/* ---------- partes móveis ---------- */
g.joint('eixo_cinta', -112, 22, 0, ['Estojos na bandeja', 'Balas na bandeja', 'Elos na bandeja']);
g.joint('eixo_cinta_desce', -112, 22, 0, ['Estojos da cinta', 'Balas da cinta', 'Elos da cinta']);
g.joint('eixo_carregador', -70, -34, 0, ['Caixa de munição', 'Tampa da caixa de munição', 'eixo_cinta', 'eixo_cinta_desce']);
g.joint('eixo_tampa', -30, 30, 0, ['Tampa de alimentação', 'Mecanismo da tampa', 'Trava da tampa']);
g.joint('eixo_ferrolho', -40, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', -36, -23, 30, ['Alavanca de armar']);
g.joint('eixo_gatilho', -72, -72, 0, ['Gatilho']);
g.joint('eixo_seletor', -125, -66, 0, ['Trava']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.joint('eixo_bipe', 540, -8, 0, ['Bipé']);
g.socket('soquete_boca', 651, 0);
g.socket('soquete_ejecao', -70, -4, 26);
g.socket('soquete_mira', -14, 63.4);
g.socket('soquete_mao_direita', -146, -120);
g.socket('soquete_mao_esquerda', 130, -72);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ z: -12, y: 7 }, { z: -46, y: -8 }, { z: -58, y: -170 }, { z: -58, y: -440 }], seat: { y: -4 } },
  cover: { joint: 'eixo_tampa', open: { rz: -68 } },
  feed: { eixo_cinta: { z: 13.6 }, eixo_cinta_desce: { y: 13.6 } },
  bolt: { joint: 'eixo_ferrolho', travel: 112, over: 2, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -112 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -12 } },
  select: { joint: 'eixo_seletor', fire: { rz: -76 }, auto: { rz: -76 }, stops: [{ rz: -76 }] },
  shell: { joint: 'eixo_capsula', at: { x: -76, y: -4, z: 26 }, speed: [0.4, 0.5, 2.8] },
  rate: 550, auto: true, kick: 0.95, tilt: { rx: 16, rz: 4 },
});
g.anim('Dobrar o bipé', { cues: [[0.5, 'clique'], [1.7, 'clique']] }, { eixo_bipe: [[0, { rz: 0 }], [0.5, { rz: -90 }], [1.2, { rz: -90 }], [1.7, { rz: 0 }]] });
// clarão, bala, cápsula e sons de manuseio; o disparo usa o cano e a cadência desta arma
kitArma('m60');
som('Disparo', { modelo: 'parafal', acao: 'metralhadora', cano: 560, cadencia: 550, quando: ['tiro'] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Ferragens do guarda-mão': 0.1, 'Trilhos da caixa': 0.1 });
