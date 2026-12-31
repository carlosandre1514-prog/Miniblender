// TATU 7,62 (metralhadora leve de tambor, no estilo da RPD), 7,62×39 mm. 1.037 mm, cano de 520 mm, cinta de 100 tiros enrolada no tambor. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Tatu', { finish: 'Oxidado', stock: 'Faia', stockColor: '#8a5128', wear: 0.44 });
const bipe = param('bipe', 'Aberto', { options: ['Aberto', 'Dobrado'], label: 'Bipé' }) === 'Aberto';
const mad = g.furniture(), M = g.metal(undefined, 0.4), F = g.metal('Fosfatizado', 0.32), aco = g.steel('#83868a', 0.32), DOIS = [1, -1];
const S = (m, r = 0.6) => g.sculpt(m, r), tubo = (r, x0, x1, y, c = 0.6) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, 0), pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
/* ---------- caixa usinada de um bloco só ---------- */
let cx = g.plate([[-344, -5], [-321, -2], [-292, 14], [-280, 21], [-130, 21], [-126, 17], [-2, 17], [0, 14], [0, -30], [-20, -34], [-110, -35], [-168, -32], [-180, -40], [-292, -40], [-300, -35], [-322, -42], [-344, -42]], 42, { r: 2, b: 2.4, seg: 4 });
cx = cx.subtract(g.box(-286, 10, -24, 15, 32, { r: 2 }), g.box(-276, 10, -34, -20, 24, { r: 2 }), g.box(-96, -10, 13, 40, 70), g.box(-270, -104, -8.4, -3, 12, { z: 21, r: 1 }), g.box(-92, -14, -40, -10, 25, { r: 2 }), g.bar(circle(11.6, 48), -30, 20),
  // alívios fresados: os dois painéis compridos e o quadro sobre o tambor
  g.both((s) => g.plate([[-262, 14], [-150, 14], [-144, 8], [-150, 3], [-262, 3]], 3, { r: 2.4, b: 0.7, z: 21 * s })), g.both((s) => g.plate([[-274, -14], [-190, -14], [-180, -21], [-190, -29], [-274, -29]], 3, { r: 2.4, b: 0.7, z: 21 * s })), g.both((s) => g.plate([[-100, 8], [-16, 8], [-16, -6], [-100, -6]], 2.6, { r: 4, b: 0.7, z: 21 * s })));
g.part('Caixa', cx.bevel({ width: 0.5, segments: 2, angle: 44 }), g.brand(g.hollow(g.spots(M, DOIS.flatMap((s) => [[-306, -14, 3, s, 1], [-306, -30, 3, s, 1], [-10, -24, 3, s, 1], [-128, -26, 2.8, s, 0], [-150, -26, 2.8, s, 0]])), -285, 9, -33, 14.6, 15.9), -222, -21.6, -20, 70, { model: 'TATU', cal: '7,62x39', serial: 'FB-26-029', fill: '#b1b2ae' }));
g.part('Pinos da caixa', [g.fix([[-296, 4, 3.4, 'trava'], [-296, -34, 3, 'pino'], [-170, -36, 2.6, 'mola'], [-120, 2, 3, 'rebite'], [-120, -16, 3, 'rebite'], [-8, 6, 3.2, 'rebite'], [-8, -8, 3.2, 'rebite']], 42), g.both((s) => g.bar(shape([[0, -1.6], [1.6, -0.6], [1.6, 0.6], [0, 1.6]]), -272, -104, { b: 0.3 }).rotate(s > 0 ? 0 : 180, 0, 0).move(0, -11.4, 20.9 * s))], F);
g.part('Tampa contra poeira', [g.plate([[-268, -9.6], [-176, -9.6], [-172, -5.6], [-176, -1.8], [-268, -1.8]], 1.8, { r: 1.6, b: 0.5, z: 21.6 }), ...[0, 1, 2, 3, 4].map((i) => g.box(-264 + i * 6, -261.6 + i * 6, -8.6, -2.8, 1.6, { z: 22.6, r: 0.5 }))], M);
/* ---------- munhão e bandeja ---------- */
g.part('Munhão', [g.bar(shape([[-20.4, 16], [20.4, 16], [21, 6], [21, -34], [-21, -34], [-21, 6]]).round(2), -26, 0, { b: 1.2 }).subtract(g.bar(circle(11.8, 56), -40, 20)), g.turn([[-2, 14.6], [-1, 15.4], [6, 15.4], [7, 14.4]], { bore: 11.4, seg: 60 })], F);
const cin = g.feeder({ x0: -84, x1: -14, y: 13.6, w: 88, side: -1, r: 5.6, top: 33, back: -124 });
g.part('Bandeja', [cin.tray, g.turn([[-86, 2.6], [-84, 3.2], [-14, 3.2], [-12, 2.6]], { y: 12, z: 22.6, seg: 24 })], M);
/* ---------- tampa de alimentação com chapas sobrepostas, como a carapaça do tatu ---------- */
let tp = g.plate([[-136, 18], [-134, 28], [-126, 34], [-22, 36], [-12, 31], [-9, 22], [-86, 22], [-92, 18]], 40, { r: 2, b: 4, seg: 5 }).union(g.plate([[-90, 23], [-86, 35], [-20, 35], [-13, 23]], 52, { r: 2, b: 5, seg: 5 })).subtract(g.box(-128, -88, 5, 30.4, 32), g.box(-84, -18, 10, 33.2, 45));
const casca = (x, w, h) => g.bar(shape([[-26.4, 24], [-24.6, 31.4 + h], [-19, 35.4 + h], [19, 35.4 + h], [24.6, 31.4 + h], [26.4, 24], [24, 24], [23, 30], [17.4, 33], [-17.4, 33], [-23, 30], [-24, 24]]).round(0.8), x, x + w, { b: 1.2 });
tp = tp.union(...[-84, -71, -58, -45, -32].map((x, i) => casca(x, 11.4, i % 2 ? 1.2 : 1.8)));
g.part('Tampa de alimentação', tp.bevel({ width: 0.4, segments: 2, angle: 46 }), M);
g.part('Mecanismo da tampa', cin.guts, aco);
g.part('Trava da tampa', [g.plate([[-142, 17], [-132, 17], [-129, 28], [-134, 36], [-142, 33]], 18, { r: 2, b: 2, seg: 4 }).subtract(...[0, 1, 2, 3].map((i) => g.box(-146, -139.8 + i * 0.4, 21 + i * 3, 22.4 + i * 3, 40))), g.pin(-134, 23, 2.6, 42, { b: 0.7 }), g.spring(-130, -122, 25, 1.8, 0.5, 5, 14)], aco);
g.part('Dobradiça da tampa', [g.both((s) => g.turn([[0, 5], [1, 5.6], [8, 5.6], [9, 5]], { bore: 2.6, seg: 36 }).rotate(0, 90, 0).move(-13, 27, 24 * s + 4.5)), g.turn([[0, 2.6], [62, 2.6]], { seg: 24 }).rotate(0, 90, 0).move(-13, 27, 31), g.both((s) => g.box(-20, -6, 10, 25, 7, { z: 20.6 * s, r: 1.4 }))], F);
/* ---------- alça de mira de régua sobre a tampa ---------- */
g.part('Base da alça', [g.plate([[-130, 32], [-46, 34], [-48, 40], [-56, 42], [-118, 38], [-128, 37]], 19, { r: 1.4, b: 1.4, seg: 3 }).subtract(g.box(-140, -60, 37.4, 50, 13.6)), g.both((s) => g.plate([[-76, 34], [-46, 34], [-50, 46], [-58, 49], [-70, 42]], 3, { r: 2, b: 0.9, seg: 3, z: 8.6 * s })), g.fix([[-55, 43, 2.3, 'mola']], 20.4)], M);
let regua = g.plate([[-122, 39.4], [-56, 40], [-54, 45], [-118, 46.4]], 12.6, { r: 1, b: 0.6 }).subtract(...Array.from({ length: 10 }, (_, i) => g.both((s) => g.box(-112 + i * 3.8, -110.8 + i * 3.8, 36, 50, 1.6, { z: 6.4 * s }))));
g.part('Alça de mira', [regua, g.box(-125, -119, 39, 52, 14.4, { r: 1 }).subtract(g.box(-130, -100, 47.8, 60, 2))], g.mark(M, '1 3 5 7 9', -93, 43.4, 6.3, 32, { font: 'sans', fill: '#c9c9c3' }));
g.part('Cursor da alça', [g.box(-104, -95, 37.8, 48, 17.6, { r: 1.4 }).subtract(g.box(-112, -80, 39.6, 46, 13)), g.knob(-99.5, 43, 8.8, 4.2, 4.6, { turn: 15 }), g.knob(-99.5, 43, -8.8, 4.2, 4.6, { turn: 60 })], M);
/* ---------- cano, gases, massa encapuzada ---------- */
g.part('Cano', g.barrel([[-26, 11.4], [10, 11.4], [12, 10.4], [150, 10.2], [154, 9.4], [330, 9], [490, 8.7], [506, 8.6], [507, 7.2], [521, 7.2]], 7.62), g.soot(g.heat(g.lathed(g.metal('Oxidado', 0.34)), 260, 450, 0.45), 518, 46, 0.65));
g.part('Porca da boca', g.turn([[507, 9.4], [508, 10.4], [516, 10.4], [517.6, 9]], { bore: 7, seg: 48 }).subtract(...Array.from({ length: 12 }, (_, i) => g.box(505, 520, 9.8, 12, 1.6).rotate(i * 30, 0, 0))), g.soot(M, 520, 22, 0.6));
g.part('Anéis do cano', [116, 176, 236, 296].map((x) => g.turn([[x, 10.4], [x + 1, 11.6], [x + 9, 11.6], [x + 10, 10.4]], { bore: 8.8, seg: 56 })), M);
g.part('Cilindro de gases', [g.turn([[96, 11], [98, 12.2], [262, 12.2], [264, 13.4], [296, 13.4], [300, 11], [306, 11]], { y: -32, seg: 56 }), ...[128, 148, 168, 188, 208].map((x) => g.turn([[x, 12.4], [x + 1, 13.2], [x + 5, 13.2], [x + 6, 12.4]], { y: -32, bore: 11.6, seg: 56 }))], g.soot(g.lathed(M), 300, 46, 0.45));
g.part('Bloco de gases', [S(tubo(12.8, 268, 296, 0).add(tubo(14, 266, 298, -32), 3).add(sdf.box(25, 26, 12, 2).move(282, -16, 0), 4).sub(tubo(9, 260, 306, 0), 0.3).sub(sdf.box(13, 9, 40, 2).move(282, -16, 0), 0.6), 0.55), g.fix([[274, -5, 1.9, 'mola'], [290, -5, 1.9, 'mola'], [282, -42, 2, 'furo']], 24)], g.soot(M, 290, 34, 0.45));
g.part('Regulador de gases', [extrudeShape(ngon(6, 11.4), 9, { axis: 'x', bevel: 1 }).move(309, -32, 0), g.turn([[313, 8.6], [317, 8.6], [318, 7.4]], { y: -32, bore: 3.6, seg: 36 }), g.box(296, 306, -22.6, -17.6, 5, { r: 0.8 })], g.soot(g.mark(aco, '1 2 3', 309, -22, 0.1, 8, { depth: 7 }), 314, 20, 0.5));
g.part('Massa de mira', [g.turn([[474, 11], [475, 12.2], [502, 12.2], [503, 11]], { seg: 56, bore: 8.7 }), g.plate([[476, 8], [502, 8], [498, 41], [480, 41]], 14, { r: 2, b: 2.6, seg: 5 }).subtract(g.plate([[483, 14], [495, 14], [493, 34], [485, 34]], 40, { r: 2, b: 0 })), g.bar(circle(9.6, 56).subtract(circle(7.2, 48)), 481, 497, { y: 50, b: 0.8 }).subtract(g.box(478, 500, 57, 63, 5), g.pin(489, 50, 3, 40, { b: 0 })), g.turn([[0, 2.6], [2, 2.6], [2.6, 1.3], [12, 1]], { seg: 20 }).rotate(0, 0, 90).move(489, 40, 0), g.fix([[480, 10, 1.8, 'mola'], [497, 10, 1.8, 'mola']], 15)], M);
/* ---------- guarda-mão de madeira em ampulheta, com escamas entalhadas ---------- */
let gm = g.body([[0, 24, -30, 44, 3, 2.8], [6, 27, -41, 47, 3, 2.8], [16, 28, -47, 49, 2.9, 2.7], [28, 24, -44, 46, 2.7, 2.6], [46, 17.6, -34, 39.6, 2.6, 2.5], [66, 17, -33, 39, 2.6, 2.5], [84, 21, -40, 43.4, 2.7, 2.6], [98, 27, -50, 48, 2.9, 2.7], [106, 28, -53, 49.6, 3, 2.8], [113, 26, -52, 48, 3, 2.8]], { steps: 9, seg: 96, cap: [1.4, 1.6] });
gm = gm.subtract(g.bar(circle(12, 48), -10, 130), g.bar(circle(13, 48), 60, 130, { y: -32 }), g.both((s) => join([0, 1, 2, 3].flatMap((i) => [-6, -18].map((y, j) => extrudeShape(circle(5.2, 6), 3.4).move(38 + i * 10.4 + j * 5.2, y, 20.6 * s))))), ...[40, 54, 68].map((x) => extrudeShape(rect(6, 15, 2.6), 9, { axis: 'y' }).move(x, 13, 0)));
g.part('Guarda-mão', gm.bevel({ width: 0.8, segments: 3, angle: 48 }), mad);
g.part('Ferragens do guarda-mão', [g.fix([[16, -8, 3.8, 'fenda', 30], [102, -12, 3.8, 'fenda', 65]], 47.4), g.bar(shape([[-23, 25], [23, 25], [24, 8], [24, -48], [-24, -48], [-24, 8]]).round(6), 112, 117, { b: 1.2 }).subtract(g.bar(circle(11.6, 48), 100, 130), g.bar(circle(12.4, 48), 100, 130, { y: -32 })), g.loop(116, -50, { w: 30, h: 13, r: 1.8 })], M);
/* ---------- punho de madeira aparafusado, guarda-mato, gatilho e trava ---------- */
g.part('Grupo do gatilho', g.plate([[-292, -36], [-186, -36], [-182, -42], [-196, -47], [-246, -47], [-286, -47]], 27, { r: 2, b: 2, seg: 4 }).subtract(g.box(-232, -204, -70, -30, 9)), g.mark(g.mark(F, 'S', -262, -42, -13.6, 2.4, { font: 'sans' }), 'F', -236, -42, -13.6, 2.4, { font: 'sans' }));
g.part('Alma do punho', g.plate(smooth2([[-278, -42], [-242, -42], [-243, -60], [-265, -121], [-272, -134], [-312, -128], [-309, -116], [-288, -72]], 2, true), 12, { r: 1, b: 1.4, seg: 3 }), F);
g.part('Punho', g.both((s) => g.plate(smooth2([[-275, -45], [-245, -45], [-246, -60], [-267, -120], [-274, -131], [-309, -126], [-306, -116], [-285.6, -72]], 3, true), 11, { b: 4.9, seg: 9, z: 11.4 * s })), g.grip(mad, 'checker', [[-272, -58], [-252, -58], [-272, -116], [-300, -114]], { pitch: 1.9 }));
g.part('Parafusos do punho', g.fix([[-264, -52, 3.4, 'fenda', 40], [-288, -121, 3.4, 'fenda', 70]], 33), aco);
g.part('Guarda-mato', [g.strip([[-230, -42], [-229, -61], [-223, -72], [-214, -75], [-203, -72], [-194, -62], [-192, -42]], 2.8, 14, { smooth: 7, b: 1 }), g.box(-236, -224, -50, -43, 15, { r: 1.2 }), g.box(-198, -186, -50, -43, 15, { r: 1.2 }), g.fix([[-230, -46.4, 1.8, 'mola'], [-192, -46.4, 1.8, 'mola']], 15)], M);
g.part('Gatilho', g.trigger(-214, -43, { h: 26, w: 7.4, curve: 6.4, d: 6 }), aco);
g.part('Trava', [g.lever(-250, -40, -21.4, { len: 24, ang: 8, w: 7, r: 5.6, t: 2.6, ribs: 4 }), g.fix([[-250, -40, 4.2, 'pino']], 42.4, { side: 1 })], M);
/* ---------- coronha de pé de porco ---------- */
let cor = g.plate([[-502.5, -16.9], [-488.5, -10.9], [-344.3, -8], [-337.3, -23.9], [-341.3, -45.8], [-359.2, -63.7], [-387.1, -82.6], [-405, -110.4], [-414.9, -128.4], [-498.5, -133.3], [-512.4, -129.3], [-516.4, -117.4], [-504.5, -51.7]], 41, { r: 6, b: 15, seg: 11 });
cor = cor.subtract(g.both((s) => g.plate([[-476.6, -43.8], [-410.9, -37.8], [-405, -59.7], [-426.9, -99.5], [-490.5, -103.5]], 3, { r: 9, b: 1.2, seg: 4, z: 20.8 * s })), g.both((s) => join([0, 1, 2, 3].map((i) => g.plate([[-388 + i * 9, -18], [-384 + i * 9, -18], [-379 + i * 9, -34], [-383 + i * 9, -34]], 4, { r: 1.8, b: 0, z: 19.4 * s })))));
g.part('Coronha', cor.bevel({ width: 1.4, segments: 3, angle: 52 }), mad);
g.part('Soleira', [g.plate([[-508.4, -17.9], [-500.5, -14.9], [-494.5, -17.9], [-506.5, -123.4], [-516.4, -129.3], [-522.4, -123.4]], 40.4, { r: 1.6, b: 2.6, seg: 5 }), g.plate([[-504.5, -15.9], [-498.5, -9.9], [-472.6, -8], [-472.6, -11.9], [-496.5, -14.9]], 28, { r: 1, b: 0.9, seg: 3 }), ...[[-514.4, -46.8], [-520.4, -99.5]].map(([x, y]) => g.screw(0, 0, 0, 4.2, 'slot', 70).rotate(0, -90, 0).rotate(0, 0, 6).move(x - 2.6, y, 0)), g.turn([[0, 9], [0.8, 9], [1.2, 8.4]], { seg: 48, bore: 6.4 }).rotate(0, 180, 0).rotate(0, 0, 6).move(...[[-517.4, -73.6]][0].map((v, i) => v - (i ? 0 : 2.4)), 0)], M);
g.part('Placa da coronha', [g.plate([[-356, -3], [-336, -4], [-336, -43], [-352, -44]], 43, { r: 1.6, b: 1.8, seg: 4 }), g.plate([[-392, -8], [-350, -4], [-350, -12], [-390, -14]], 14, { r: 1.4, b: 1, seg: 3 }), g.fix([[-346, -14, 3.4, 'fenda', 30], [-346, -33, 3.4, 'fenda', 60]], 43)], M);
g.part('Argola da coronha', [g.plate([[-454.7, -83.6], [-426.9, -79.6], [-424.9, -99.5], [-452.7, -103.5]], 2, { r: 5, b: 0.6, z: -20.6 }), g.fix([[-448.7, -89.5], [-430.8, -93.5]].map(([x, y], i) => [x, y, 2.8, 'fenda', i * 60]), 42.6, { side: -1 }), g.wire([[-440.8, -89.5], [-436.8, -91.5], [-432.8, -103.5], [-436.8, -113.4], [-444.8, -113.4], [-448.7, -103.5], [-444.8, -91.5]].map(([x, y], i) => [x, y, i ? -25.6 : -21]), 1.7, { closed: true, seg: 14 })], aco);
/* ---------- ferrolho de asas, transportador, êmbolo e alavanca ---------- */
g.part('Ferrolho', [g.box(-206, -62, -20, 9, 30, { r: 2 }).subtract(g.box(-160, -100, -30, -12, 40, { r: 2 }), g.both((s) => join([0, 1, 2, 3, 4].map((i) => g.box(-196 + i * 7, -193 + i * 7, -14, 6, 3, { z: 15 * s }))))), g.box(-66, -28, -9, 9, 17, { r: 2 }), g.both((s) => g.plate([[-92, -6], [-60, -6], [-52, 0], [-60, 6], [-92, 6]], 4, { r: 1.6, b: 1, seg: 3, z: 12.4 * s })), g.turn([[-30, 8.4], [-26, 8.4]], { bore: 5.8, seg: 40 }), g.box(-60, -26, 7, 10.6, 5, { r: 0.7 }), g.turn([[-150, 7], [92, 7], [94, 9.2], [98, 9.2], [100, 7.4], [103, 9.2], [108, 9.2], [109, 8]], { y: -32, seg: 36 }), g.box(-140, -100, -34, -8, 12, { r: 1.6 })], g.soot(aco, -26, 50, 0.4));
g.part('Mola recuperadora', g.spring(-280, -208, -12, 5, 1, 14), aco);
g.part('Alavanca de armar', [g.box(-132, -106, -10, -1.4, 9, { z: 21, r: 1.6 }), g.fix([[-119, -5.6, 2.6, 'fenda', 45]], 51, { side: 1 }), g.plate([[-128, -10], [-110, -10], [-106, -5.6], [-110, -1.4], [-128, -1.4], [-132, -5.6]], 6, { r: 2, b: 1.4, seg: 3, z: 27 }), g.turn([[0, 4.4], [2, 5], [6, 4.4], [18, 6.2], [24, 6.2], [26, 4.6]], { seg: 40 }).rotate(0, -90, 0).move(-119, -5.6, 28)], M);
/* ---------- tambor de duas conchas, com as cintas da carapaça ---------- */
const cxT = -48, cyT = -124, R = 80, noT = (m) => m.move(cxT, cyT, 0);
g.part('Suporte do tambor', [g.box(-94, -10, -46, -32, 34, { r: 2 }).subtract(g.box(-90, -14, -60, -36, 24)), g.both((s) => g.plate([[-90, -34], [-14, -34], [-18, -50], [-86, -50]], 3, { r: 2.4, b: 1, seg: 3, z: 17 * s })), g.fix([[-84, -42, 2.4, 'pino'], [-20, -42, 2.4, 'pino']], 37)], M);
let tb = g.turn([[-36, R - 8], [-34, R - 2.4], [-30, R - 1], ...[-27, -15.6, -4.2, 7.2, 18.6].flatMap((x) => [[x, R - 1], [x + 1.4, R + 0.8], [x + 7.4, R + 0.8], [x + 8.8, R - 1]]), [30, R - 1], [34, R - 2.4], [36, R - 8]], { seg: 128 }).subtract(...DOIS.flatMap((s) => [g.turn([[0, R - 14], [2.4, R - 14]], { bore: 24, seg: 96 }).move(s > 0 ? 34.4 : -36.8, 0, 0)]), g.box(-34, 34, 60, 100, 40, { z: -26, r: 3 }));
// escamas em alto-relevo nas duas faces
const escama = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => extrudeShape(circle(11, 6), 2, { axis: 'x', bevel: 0.7 }).move(0, 45, 0).rotate(i * 36, 0, 0));
g.part('Tambor', [noT(tb), ...DOIS.flatMap((s) => escama.map((m) => noT(m.move(34.6 * s, 0, 0)))), ...DOIS.map((s) => noT(g.turn(s > 0 ? [[34, 19], [36, 19], [38, 16], [38, 0.1]] : [[-38, 0.1], [-38, 16], [-36, 19], [-34, 19]], { seg: 64 })))], g.spots(M, []));
g.part('Ferragens do tambor', [noT(g.box(-37, 37, -86, -74, 26, { r: 2 })), noT(g.turn([[-30, 3], [30, 3]], { y: -83, seg: 24 })), g.plate([[-90, -38], [-6, -38], [-12, -52], [-84, -52]], 26, { r: 2, b: 1.6, seg: 3 }), noT(g.screw(0, 0, 0.001, 7, 'slot', 40).rotate(0, 90, 0).move(37.6, 0, 0)), noT(g.wire([[-20, -86, 12], [-20, -95, 12], [0, -98, 12], [20, -95, 12], [20, -86, 12]], 1.8, { seg: 14 })), g.fix([[-78, -45, 2.6, 'pino'], [-18, -45, 2.6, 'pino']], 26.6)], F);
g.part('Marca do tambor', noT(g.bar(circle(15, 56), 37.8, 38.6, { b: 0.3 })), g.brand(g.metal('Bronze', 0.4), 38.6 + cxT, cyT, 0, 20, { look: 'emblema', normal: [1, 0, 0], up: [0, 1, 0] }));
const bal = { r: 5.6, len: 38.7, bullet: 3.95, tip: 17 };
const caminho = [[0, 20], [-16, 20], [-31, 17], [-39, 4], [-40, -20], [-32, -56]], naB = g.belt(-72, caminho, { ...bal, pitch: 12.6, n: 4 }), pende = g.belt(-72, caminho, { ...bal, pitch: 12.6, skip: 4 });
g.part('Estojos na bandeja', naB.shell, g.brass());
g.part('Balas na bandeja', naB.bullet, g.copper());
g.part('Elos na bandeja', naB.link, g.metal('Fosfatizado', 0.1));
g.part('Estojos da cinta', pende.shell, g.brass());
g.part('Balas da cinta', pende.bullet, g.copper());
g.part('Elos da cinta', pende.link, g.metal('Fosfatizado', 0.1));
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
g.bipod(462, -14, 290, { open: bipe, back: true, leg: 'chapa', r: 5, spread: 22 });
g.part('Garfo do bipé', [g.turn([[450, 11.6], [451, 12.6], [472, 12.6], [473, 11.6]], { bore: 8.8, seg: 60 }), g.both((s) => g.plate([[453, -2], [471, -2], [469, -23], [455, -23]], 4.6, { r: 3, b: 1.2, z: 10.6 * s })), g.fix([[462, -6, 2.6, 'sextavado']], 25), g.both((s) => g.spring(453, 471, -11, 3, 0.75, 6, 15.4 * s))], M);
/* ---------- partes móveis ---------- */
g.joint('eixo_cinta', -72, 20, 0, ['Estojos na bandeja', 'Balas na bandeja', 'Elos na bandeja']);
g.joint('eixo_cinta_desce', -72, 20, 0, ['Estojos da cinta', 'Balas da cinta', 'Elos da cinta']);
g.joint('eixo_carregador', -48, -42, 0, ['Tambor', 'Ferragens do tambor', 'Marca do tambor', 'eixo_cinta', 'eixo_cinta_desce']);
g.joint('eixo_tampa', -13, 27, 0, ['Tampa de alimentação', 'Mecanismo da tampa', 'Trava da tampa', 'Base da alça', 'Alça de mira', 'Cursor da alça']);
g.joint('eixo_ferrolho', -40, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', -119, -5.6, 28, ['Alavanca de armar']);
g.joint('eixo_gatilho', -214, -42, 0, ['Gatilho']);
g.joint('eixo_seletor', -250, -40, 0, ['Trava']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.joint('eixo_bipe', 462, -14, 0, ['Bipé']);
g.socket('soquete_boca', 521, 0);
g.socket('soquete_ejecao', -60, -32, 0);
g.socket('soquete_mira', -122, 52);
g.socket('soquete_mao_direita', -272, -84);
g.socket('soquete_mao_esquerda', 56, -36);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ z: -12, y: 7 }, { z: -46, y: -8 }, { z: -58, y: -170 }, { z: -58, y: -440 }], seat: { y: -4 } },
  cover: { joint: 'eixo_tampa', open: { rz: -68 } },
  feed: { eixo_cinta: { z: 12.6 }, eixo_cinta_desce: { y: 12.6 } },
  bolt: { joint: 'eixo_ferrolho', travel: 98, over: 2, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -98 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -12 } },
  select: { joint: 'eixo_seletor', fire: { rz: -36 }, auto: { rz: -36 }, stops: [{ rz: -36 }] },
  shell: { joint: 'eixo_capsula', at: { x: -60, y: -30, z: 6 }, speed: [0.2, -2.2, 0.8] },
  rate: 700, auto: true, kick: 0.75, tilt: { rx: 16, rz: 4 },
});
g.anim('Dobrar o bipé', { cues: [[0.5, 'clique'], [1.7, 'clique']] }, { eixo_bipe: [[0, { rz: 0 }], [0.5, { rz: -90 }], [1.2, { rz: -90 }], [1.7, { rz: 0 }]] });
// clarão, bala, cápsula e sons de manuseio; o disparo usa o cano e a cadência desta arma
kitArma('ak47');
som('Disparo', { modelo: 'ak47', acao: 'metralhadora', cano: 520, cadencia: 700, quando: ['tiro'] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ Munhão: -0.12, 'Regulador de gases': 0.1, 'Trava da tampa': 0.1 });
