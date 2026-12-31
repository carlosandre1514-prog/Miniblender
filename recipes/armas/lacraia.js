// LACRAIA 7,62 (metralhadora média de cinta pela direita, no estilo da PKM), 7,62×54 mm. 1.192 mm, cano de 645 mm, caixa de 100 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Lacraia', { finish: 'Oxidado', stock: 'Laminado', wear: 0.42 });
const bipe = param('bipe', 'Aberto', { options: ['Aberto', 'Dobrado'], label: 'Bipé' }) === 'Aberto';
const mad = g.furniture(), baq = g.furniture('Baquelite'), M = g.metal(undefined, 0.38), F = g.metal('Fosfatizado', 0.3), aco = g.steel('#83868a', 0.32), lona = g.metal('Verde', 0.34), DOIS = [1, -1];
const S = (m, r = 0.6) => g.sculpt(m, r), tubo = (r, x0, x1, y, c = 0.6) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, 0), pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
/* ---------- caixa de chapa dobrada, com rebites e pontos de solda ---------- */
let cx = g.plate([[-215.7, 16.3], [-204.3, 18.6], [84.1, 17.1], [100.6, 11.8], [93.1, -28.4], [-6.5, -57.9], [-59.3, -48], [-81.9, -63.4], [-223.7, -50]], 40, { r: 2, b: 1.8, seg: 3 });
cx = cx.subtract(g.box(-196, 60, -26, 16, 33, { r: 2 }), g.box(-186, 20, -40, -20, 26, { r: 2 }), g.box(-52, 62, 12, 60, 70), g.box(-190, -56, -12, -6, 10, { z: 20, r: 1.4 }), g.box(-62, 22, -11, 9, 14, { z: -20, r: 2 }), g.bar(circle(11.4, 48), 20, 100),
  g.both((s) => g.plate([[-184, -26], [-96, -26], [-90, -31], [-96, -36], [-184, -36]], 3, { r: 2, b: 0.6, z: 20 * s })), g.both((s) => g.plate([[-60, -16], [40, -16], [50, -24], [-6, -38], [-60, -38]], 2.4, { r: 4, b: 0.6, z: 20 * s })));
g.part('Caixa', cx.bevel({ width: 0.4, segments: 2, angle: 44 }), g.brand(g.hollow(g.spots(M, DOIS.flatMap((s) => [[-196, -8, 2.8, s, 1], [-196, -40, 2.8, s, 1], [-150, -44, 2.8, s, 1], [-104, -42, 2.8, s, 1], [-72, 4, 2.6, s, 2], [-100, 4, 2.6, s, 2], [-128, 4, 2.6, s, 2], [-156, 4, 2.6, s, 2], [34, -32, 2.4, s, 2], [12, -36, 2.4, s, 2]])), -195, 59, -39, 15.6, 16.4), -138, -22, -20, 64, { model: 'LACRAIA', cal: '7,62x54', serial: 'FB-26-025', fill: '#b1b2ae' }));
const friso = (x0, x1, y, h) => g.both((s) => g.bar(shape([[0, -h], [1.8, -h * 0.45], [1.8, h * 0.45], [0, h]]), x0, x1, { b: 0.4 }).rotate(s > 0 ? 0 : 180, 0, 0).move(0, y, 19.9 * s));
g.part('Trilhos da caixa', [friso(-194, -48, -2.6, 1.7), friso(-194, -48, -15.4, 1.7), friso(-190, -64, 9, 1.4),
  // moldura da janela de ejeção (esquerda), com a portinhola de mola
  g.plate([[-66, 12], [26, 12], [26, -14], [-66, -14]], 2, { r: 3, b: 0.5, z: -20.6 }).subtract(g.plate([[-61, 8], [21, 8], [21, -10.6], [-61, -10.6]], 8, { r: 2, b: 0, z: -20 })), g.fix([[-63.4, 9.4, 1.5, 'rebite'], [23.4, 9.4, 1.5, 'rebite'], [23.4, -11.6, 1.5, 'rebite'], [-63.4, -11.6, 1.5, 'rebite']], 43.2, { side: -1 })], M);
g.part('Portinhola da janela', [g.plate([[-60, -14], [20, -14], [20, -30], [15, -34], [-55, -34], [-60, -30]], 1.6, { r: 2, b: 0.4, z: -23.6 }), g.bead([[-52, -24], [12, -24]], -24.2, { w: 6, h: 1 }), g.turn([[-64, 2], [24, 2]], { y: -13, z: -22.6, seg: 18 }), g.spring(-34, -6, -13, 2.6, 0.45, 12, -22.6)], M);
g.part('Rebites da caixa', g.fix([[-200, -24, 3, 'rebite'], [-182, 6, 2.8, 'rebite'], [-60, -44, 2.8, 'rebite'], [-20, -44, 2.8, 'rebite'], [66, 4, 3.2, 'rebite'], [66, -14, 3.2, 'rebite'], [52, -24, 2.8, 'rebite'], [-176, -46, 2.8, 'rebite'], [-128, -46, 2.8, 'rebite']], 40), F);
/* ---------- munhão, com a trava corrediça do cano à esquerda ---------- */
g.part('Munhão', [g.bar(shape([[-19, 24], [19, 24], [19.6, 10], [19.6, -30], [13, -44], [-13, -44], [-19.6, -30], [-19.6, 10]]).round(2), 56, 88, { b: 1.4 }).subtract(g.bar(circle(13.6, 56), 40, 100), g.bar(circle(12.8, 48), 40, 100, { y: -33 })), g.turn([[86, 16.4], [87, 17.4], [92, 17.4], [93, 16.4]], { bore: 13.5, seg: 64 })], F);
g.part('Trava do cano', [g.box(60, 82, 11, 21, 16, { z: -18, r: 2 }).subtract(g.cuts(5, 63, 79, 8, 24, -26, { d: 0.9, w: 1.6 })), g.box(64, 78, 20, 25, 30, { r: 1.4 }), g.fix([[71, 4, 3, 'fenda', 50]], 41)], aco);
/* ---------- tampa em dois andares: traseira segmentada e de alimentação ---------- */
let tr = g.plate([[-208, 12], [-206, 22], [-196, 31], [-64, 33], [-56, 28], [-56, 12]], 38, { r: 2, b: 7, seg: 6 }).subtract(g.box(-196, -50, 0, 27, 32));
const arco = (dx, r) => shape([[-20 - dx, 12], [-20 - dx, 24], ...smooth2([[-20 - dx, 24], [-15 - dx, 31.4 + r], [-9, 34.4 + r], [0, 35 + r], [9, 34.4 + r], [15 + dx, 31.4 + r], [20 + dx, 24]], 5).slice(1), [20 + dx, 12], [17.4, 12], [17.4, 23], [9, 31], [-9, 31], [-17.4, 23], [-17.4, 12]]);
tr = tr.union(...[-192, -174, -156, -138, -120, -102, -84].map((x) => g.bar(arco(0, 0), x, x + 8, { b: 1.6 })), g.both((s) => g.box(-204, -60, 11.6, 15, 3, { z: 19.4 * s, r: 1 })));
g.part('Tampa traseira', tr, M);
g.part('Botão da mola', [g.box(-213, -206, 15, 25, 12, { r: 2 }).subtract(g.cuts(4, -216, -216, 16, 24, 0, {})), g.box(-215, -211, 17, 23, 8, { r: 1.4 }), g.both((s) => g.fix([[-201, 17, 2, 'mola']], 39))], aco);
const cin = g.feeder({ x0: -50, x1: 60, y: 13, w: 96, side: 1, r: 6.2, top: 36, back: -46 });
g.part('Bandeja', [cin.tray, g.turn([[-52, 2.8], [-50, 3.4], [60, 3.4], [62, 2.8]], { y: 11, z: -23, seg: 24 }), g.box(-52, 62, 6, 11, 40, { r: 1 })], M);
let tp = g.plate([[-62, 26], [-60, 37], [-50, 44], [56, 46], [70, 41], [76, 25]], 54, { r: 2.4, b: 6, seg: 6 }).subtract(g.box(-54, 66, 10, 36.4, 46), g.both((s) => g.plate([[-44, 32], [52, 34], [57, 39.6], [-39, 38.4]], 4, { r: 2, b: 0.8, z: 27 * s })));
tp = tp.union(...[-44, -24, -4, 16, 36].map((x) => g.bar(shape([[-24, 40], [-20, 47.4], [20, 47.4], [24, 40], [18, 40], [18, 42], [-18, 42], [-18, 40]]).round(1), x, x + 9, { b: 1.4 })));
g.part('Tampa de alimentação', tp.bevel({ width: 0.4, segments: 2, angle: 46 }), g.spots(M, DOIS.flatMap((s) => [[-52, 30, 2, s, 2], [62, 31, 2, s, 2]])));
g.part('Mecanismo da tampa', cin.guts, aco);
g.part('Trava da tampa', [g.plate([[-66, 26], [-56, 26], [-54, 34], [-58, 42], [-66, 40]], 20, { r: 2, b: 2, seg: 4 }).subtract(g.cuts(4, -66, -58, 38, 44, 0, { d: 12, w: 1 })), g.pin(-59, 29, 2.6, 57, { b: 0.7 }), g.spring(-56, -48, 30, 1.8, 0.5, 5, 21)], aco);
g.part('Dobradiça da tampa', [g.both((s) => g.turn([[0, 5.4], [1, 6], [8, 6], [9, 5.4]], { bore: 2.8, seg: 36 }).rotate(0, 90, 0).move(70, 32, 23 * s + 4.5)), g.turn([[0, 2.8], [62, 2.8]], { seg: 24 }).rotate(0, 90, 0).move(70, 32, 31), g.both((s) => g.box(64, 78, 14, 30, 7, { z: 22 * s, r: 1.4 }))], F);
/* ---------- alça de mira de régua, com cursor e roldana ---------- */
let regua = g.plate([[-118, 38], [-72, 38], [-70, 43], [-116, 46]], 13, { r: 1, b: 0.6 }).subtract(...Array.from({ length: 10 }, (_, i) => g.both((s) => g.box(-111 + i * 3.6, -109.9 + i * 3.6, 36, 50, 1.6, { z: 6.6 * s }))));
g.part('Base da alça', [g.plate([[-126, 32], [-62, 32], [-64, 38], [-70, 41], [-116, 38], [-124, 36]], 20, { r: 1.4, b: 1.4, seg: 3 }).subtract(g.box(-130, -74, 36.6, 50, 14)), g.fix([[-74, 38.6, 2.2, 'mola']], 20), g.strip([[-112, 36.6], [-96, 38.4], [-80, 36.8]], 0.9, 10, { smooth: 5, b: 0.2 })], M);
g.part('Alça de mira', [regua, g.box(-121, -115, 38, 52, 15, { r: 1 }).subtract(g.box(-130, -100, 47.6, 60, 2))], g.mark(M, '1 3 5 7 9', -94, 43.2, 6.4, 30, { font: 'sans', fill: '#c9c9c3' }));
g.part('Cursor da alça', [g.box(-101, -92, 36.8, 47, 18, { r: 1.4 }).subtract(g.box(-110, -80, 38.6, 45, 13.4)), g.knob(-96.5, 42, 9, 4.4, 5, { turn: 15 }), g.knob(-96.5, 42, -9, 4.4, 5, { turn: 60 })], M);
/* ---------- cano, gases e massa ---------- */
g.part('Cano', g.barrel([[28, 13.4], [92, 13.4], [96, 11], [380, 10.4], [384, 9.6], [640, 9], [645, 8.4], [650, 8.4]], 7.62), g.soot(g.heat(g.lathed(g.metal('Oxidado', 0.3)), 400, 590, 0.5), 645, 50, 0.7));
let qc = g.turn([[642, 10], [644, 11.4], [652, 11.4], [654, 10.4], [694, 10], [696, 9]], { seg: 72 }).subtract(g.turn([[640, 4.4], [660, 4.6], [662, 7.6], [700, 7.6]], { seg: 48 }), ...[0, 72, 144, 216, 288].map((a) => g.box(664, 702, 3, 16, 3.2).rotate(a, 0, 0)), ...[36, 156, 276].map((a) => g.turn([[0, 1.8], [8, 1.8]], { seg: 18 }).rotate(0, 0, 90).move(657, 7, 0).rotate(a, 0, 0)));
g.part('Quebra-chamas', qc.bevel({ width: 0.3, segments: 2, angle: 46 }), g.soot(M, 692, 40, 0.75));
g.part('Tubo de gases', [g.turn([[86, 12.6], [90, 14], [196, 14], [200, 9.6], [204, 7.4], [392, 7.4]], { y: -33, seg: 56 }).subtract(...[45, 135, 225, 315].flatMap((a) => [0, 1, 2, 3].map((i) => g.turn([[0, 3], [8, 3]], { seg: 20 }).rotate(0, 0, 90).move(108 + i * 22, 10, 0).rotate(a, 0, 0).move(0, -33, 0)))), ...[98, 184].map((x) => g.turn([[x - 4, 14], [x - 3, 15.4], [x + 3, 15.4], [x + 4, 14]], { y: -33, bore: 13.4, seg: 56 })), g.turn([[390, 9], [392, 11], [404, 11], [406, 9.6]], { y: -33, seg: 40 })], g.soot(g.lathed(M), 400, 60, 0.45));
g.part('Bloco de gases', [S(tubo(13, 380, 404, 0).add(tubo(13.4, 378, 406, -33), 3).add(sdf.box(22, 28, 12, 2).move(392, -17, 0), 4).sub(tubo(9.4, 370, 410, 0), 0.3).sub(sdf.box(12, 9, 40, 2).move(392, -17, 0), 0.6), 0.55), g.fix([[385, -5, 1.9, 'mola'], [399, -5, 1.9, 'mola'], [392, -44, 2, 'furo']], 22)], g.soot(M, 398, 40, 0.5));
g.part('Regulador de gases', [extrudeShape(gearShape({ teeth: 14, radius: 11.6, depth: 1 }), 9, { axis: 'x', bevel: 0.6 }).move(410, -33, 0), g.turn([[414, 9.4], [419, 9.4], [420, 8]], { y: -33, bore: 4, seg: 36 }), g.box(404, 413, -24, -19, 5, { r: 0.8 })], g.soot(g.mark(aco, '1 2 3', 410, -22, 0.1, 8, { depth: 7 }), 416, 22, 0.55));
g.part('Massa de mira', [g.turn([[566, 12], [568, 13], [590, 13], [592, 12]], { seg: 56, bore: 9 }), g.plate([[568, 8], [590, 8], [586, 44], [572, 44]], 14, { r: 2, b: 2.4, seg: 4 }).subtract(g.box(574, 583, 18, 34, 40, { r: 2 })), g.both((s) => g.plate([[572, 40], [586, 40], [588, 58], [583, 65], [575, 65], [571, 58]], 3, { r: 2.4, b: 1, seg: 3, z: 6.8 * s }).rotate(0, 0, 0)), g.turn([[0, 3], [2.4, 3], [2.8, 1.5], [10, 1.1]], { seg: 20 }).rotate(0, 0, 90).move(579, 42, 0), g.fix([[572.6, 9.6, 1.8, 'mola'], [585.4, 9.6, 1.8, 'mola']], 15), g.turn([[0, 4], [1.6, 4], [2, 3.4]], { seg: 28 }).rotate(0, -90, 0).move(579, 38, 6.6)], M);
/* ---------- alça de transporte com punho de madeira ---------- */
// deitada para a direita: em pé ela ficaria na frente do olho
const deita = (m) => m.move(0, -17, 0).rotate(80, 0, 0).move(0, 17, 0);
g.part('Alça de transporte', [g.clamp(126, 146, 11, { ang: 90, ear: 6, t: 3 }), deita(g.wire([[136, 17, 0], [138, 26, -9], [138, 38, -13], [131, 54, -12], [116, 72, -4], [104, 80, 0]], 4.6, { seg: 20 })), g.pin(136, 17.4, 3.2, 16, { b: 0.7 }), g.spring(127, 135, 20, 4.4, 0.8, 4)], M);
g.part('Punho da alça', deita(g.body([[26, 89, 71, 18, 2.6], [36, 91, 69.6, 21, 2.6], [70, 91, 69, 22, 2.6], [100, 90.6, 69.6, 21, 2.6], [110, 88, 72, 17, 2.6]], { cap: [3, 3], steps: 5, seg: 64 }).subtract(g.both((s) => join([0, 1, 2, 3].map((i) => g.plate([[42 + i * 14, 73], [46 + i * 14, 73], [54 + i * 14, 87], [50 + i * 14, 87]], 4, { r: 1.8, b: 0, z: 11 * s })))))), mad);
g.part('Pontas da alça', [g.turn([[21, 6], [22, 7.4], [26, 8.6], [28, 8.6]], { y: 80, seg: 40 }), g.turn([[108, 8.6], [111, 8], [114, 6]], { y: 80, seg: 40 })].map(deita), aco);
/* ---------- punho, guarda-mato e gatilho ---------- */
g.part('Grupo do gatilho', [g.plate([[-199.7, -50.1], [-82.8, -56.7], [-78.4, -68.4], [-140.4, -72.2], [-146.5, -69.9], [-195.9, -65]], 26, { r: 2, b: 2, seg: 4 }).subtract(g.box(-92, -62, -80, -30, 9)), g.both((s) => g.turn([[0, 8], [1.4, 8], [2, 7.4]], { seg: 40, bore: 5.2 }).rotate(0, -90 * s, 0).move(...[[-157.9, -49.2]][0], 20 * s))], g.mark(g.mark(F, 'S', -141, -36, -20.4, 2.4, { font: 'sans' }), 'F', -141, -47, -20.4, 2.4, { font: 'sans' }));
g.part('Punho', [g.plate(smooth2([[-198.8, -56.9], [-147, -61.1], [-155.8, -84.6], [-169.3, -121.4], [-181.3, -156.4], [-189.5, -159.2], [-212.5, -153.8], [-218.1, -142.9], [-208.5, -120.7], [-199.9, -98.2], [-201.9, -73.8]], 3, true), 31, { b: 11, seg: 9 })], g.brand(g.grip(baq, 'checker', [[-193.9, -77.5], [-159.3, -79.6], [-183.9, -147.1], [-211, -139.9]], { pitch: 1.8 }), ...[[-172.9, -70.5]][0], 14, 11, { look: 'emblema' }));
g.part('Parafuso do punho', [g.fix([[...[[-192.5, -117.1]][0], 3.6, 'fenda', 70]], 30), g.screw(0, 0, 0.001, 4.4, 'slot', 20).rotate(90, 0, 0).move(...[[-200.9, -156]][0], 0)], aco);
g.part('Guarda-mato', [g.strip([[-141.7, -67.5], [-140.6, -85.2], [-128, -99.6], [-107.5, -101.3], [-89.1, -90.5], [-82, -70], [-82.1, -59]], 2.8, 14, { smooth: 7, b: 1 }), ...[[-140.4, -72.2], [-81.9, -63.4]].map(([x, y]) => g.box(x - 6, x + 6, y - 3, y + 2, 15, { r: 1.2 })), g.fix([[-140.4, -72.2], [-81.9, -63.4]].map(([x, y]) => [x, y - 0.6, 1.8, 'mola']), 15)], M);
g.part('Gatilho', g.trigger(...[[-108, -62.9]][0], { h: 28, w: 7.4, curve: 7, d: 6.2 }), aco);
g.part('Trava', [g.fix([[...[[-157.9, -49.2]][0], 4.8, 'pino']], 44), g.lever(...[[-157.9, -49.2]][0], -22, { len: 26, ang: 10, w: 7, r: 5.8, t: 2.6, ribs: 4 })], M);
/* ---------- coronha vazada de madeira, com a janela cortada em cunha ---------- */
let cor = g.plate([[-497, 8.1], [-481.3, 11.3], [-407.4, 8.4], [-333.4, 6.6], [-297.3, 1], [-277.4, -9.3], [-224.7, -8.3], [-223.7, -50], [-296, -56.2], [-310.2, -79.7], [-326.3, -107.4], [-343.3, -116.2], [-360.7, -104.2], [-387.2, -93.8], [-451.1, -108.1], [-472.9, -119.3], [-490.6, -115.6], [-494, -58.9]], 39, { r: 6, b: 14, seg: 10 }).subtract(g.plate([[-441.3, -20.2], [-348.9, -17.8], [-332.3, -34.1], [-342.2, -51.9], [-361.9, -63.5], [-440.3, -62], [-454.1, -41.9]], 80, { r: 7, b: 0 }), g.both((s) => g.plate([[-427.5, -75.3], [-381.5, -75.1], [-361.6, -85.4], [-352.6, -95.9], [-383.1, -83.6], [-425.2, -86.7]], 4, { r: 2, b: 0, z: 18.6 * s })));
g.part('Coronha', cor.bevel({ width: 1.8, segments: 4, angle: 50 }), mad);
g.part('Soleira', [g.plate([[-505.3, 11.4], [-494.4, 11.6], [-487.7, -116.5], [-498.7, -116.7]], 39, { r: 1.4, b: 2.4, seg: 4 }), g.plate([[-496.5, 12], [-478.8, 13], [-480, 6.7], [-495.5, 5.2]], 30, { r: 1.4, b: 1, seg: 3 }), ...[[-502.9, -10.9], [-499.7, -99]].map(([x, y]) => g.screw(0, 0, 0, 4, 'slot', 70).rotate(0, -90, 0).rotate(0, 0, -4).move(x - 4.6, y, 0)), g.turn([[0, 8], [0.8, 8], [1.2, 7.4]], { seg: 44, bore: 6 }).rotate(0, 180, 0).rotate(0, 0, -4).move(...[[-502, -52.6]][0].map((v, i) => v - (i ? 0 : 5)), 0)], M);
g.part('Placa da coronha', [g.plate([[-231.5, 13.8], [-211.5, 15.5], [-217.8, -53.3], [-235.3, -53.3]], 42, { r: 1.6, b: 1.6, seg: 4 }), g.plate([[-286.2, -9.9], [-231, -7.1], [-225.8, -14.6], [-229.4, -33.6], [-282.1, -34.7], [-289, -24.7]], 40.6, { r: 3, b: 1, seg: 3 }), g.fix([[-277.6, -22.4], [-244.7, -22]].map(([x, y], i) => [x, y, 3.8, 'fenda', 40 + i * 50]), 40.6), g.fix([[-220.8, 6.3], [-225, -45.4]].map(([x, y]) => [x, y, 2.8, 'rebite']), 42)], M);
g.part('Argola da coronha', [g.loop(...[[-405.1, -95.9]][0], { w: 32, h: 13, r: 1.8, ang: -80 }), g.plate([[-423, -98], [-386.6, -90.6], [-385.5, -96.3], [-421.9, -103.7]], 13, { r: 1.4, b: 1, seg: 3 })], aco);
/* ---------- ferrolho rotativo, transportador, êmbolo e alavanca ---------- */
g.part('Ferrolho', [g.box(-184, -14, -20, 8, 31, { r: 2.4 }).subtract(g.box(-140, -70, -30, -12, 40, { r: 2 }), g.plate([[-86, -8], [-44, -4], [-36, 2], [-44, 5], [-86, 1]], 60, { r: 2, b: 0 }), g.both((s) => join([0, 1, 2, 3, 4].map((i) => g.box(-172 + i * 7, -169 + i * 7, -14, 5, 3, { z: 15.6 * s }))))), g.turn([[-60, 9.6], [18, 9.6], [19, 8.6]], { seg: 44 }), ...[40, 220].map((a) => g.box(18, 30, 4, 12, 8.6, { r: 1 }).rotate(a, 0, 0)), g.turn([[18, 8.2], [31, 8.2]], { bore: 6.2, seg: 40 }), g.box(-30, 28, 7.6, 10.6, 5, { r: 0.7 }).rotate(100, 0, 0), g.turn([[-140, 7.4], [88, 7.4], [90, 9.8], [94, 9.8], [96, 7.8], [99, 9.8], [104, 9.8], [105, 8.4]], { y: -33, seg: 36 }), g.box(-120, -84, -34, -8, 13, { r: 1.6 })], g.soot(aco, 30, 60, 0.4));
g.part('Mola recuperadora', g.spring(-194, -184, 0, 5, 1, 4), aco);
g.part('Alavanca de armar', [g.box(-86, -54, -13.4, -4.6, 8, { z: 22.6, r: 1.6 }).subtract(...[0, 1, 2].map((i) => g.box(-83 + i * 5, -80.8 + i * 5, -15, -2, 2, { z: 26.6 }))), g.turn([[0, 5], [1.6, 5.8], [8, 4.8], [22, 6.8], [28, 6.8], [30, 5]], { seg: 44 }).rotate(0, -90, 0).move(-66, -9, 25)], M);
/* ---------- caixa de 100 tiros por baixo ---------- */
g.part('Suporte da caixa', [g.box(-70, 74, -42, -36, 28, { r: 1.4 }), ...[-66, 66].map((x) => g.plate([[x - 7, -36], [x + 7, -36], [x + 5, -47], [x - 5, -47]], 24, { r: 1.4, b: 1.2, seg: 3 })), g.fix([[-66, -42, 2.2, 'pino'], [66, -42, 2.2, 'pino']], 28)], M);
let cm = g.plate([[-74, -46], [78, -46], [84, -52], [84, -164], [76, -172], [-70, -172], [-78, -164], [-78, -52]], 78, { r: 4, b: 5, seg: 5, z: 14 });
cm = cm.union(...DOIS.flatMap((s) => [-48, -20, 8, 36, 64].map((x) => g.bead([[x - 10, -66], [x + 2, -110], [x - 10, -154]], 14 + 38.9 * s, { w: 7, h: 1.7, flat: 0.4, smooth: 0 }))), ...DOIS.map((s) => g.bead([[-68, -58], [74, -58]], 14 + 38.9 * s, { w: 4, h: 1.2 })));
g.part('Caixa de munição', cm.bevel({ width: 0.4, segments: 2, angle: 46 }), g.mark(g.mark(g.spots(lona, DOIS.flatMap((s) => [-70, 3, 76].map((x) => [x, -166, 2.2, s, 2]))), '100 CART 7,62 NA CINTA', 3, -163, 53, 74, { font: 'sans', fill: '#c9b978' }), '100 CART 7,62 NA CINTA', 3, -163, -25, 74, { font: 'sans', fill: '#c9b978' }));
g.part('Tampa da caixa de munição', [g.box(-78, 83, -52, -42, 81, { z: 14, r: 2.4 }).subtract(g.box(-54, 66, -60, -30, 24, { z: 36 })), g.box(-14, 22, -80, -46, 3, { z: 55, r: 1.4 }), g.turn([[-16, 2.2], [24, 2.2]], { y: -47, z: 55.6, seg: 18 }), g.box(-8, 16, -78, -70, 4, { z: 57, r: 1.4 }), g.box(-60, 66, -46, -34, 30, { z: -2, r: 2 }), g.wire([[82, -50, -6], [92, -54, -6], [95, -60, 0], [95, -60, 28], [92, -54, 34], [82, -50, 34]], 2, { seg: 14 })], lona);
const bal = { r: 6.2, len: 53.7, bullet: 3.95, tip: 22, neck: 4.35 };
const caminho = [[0, 20], [18, 20], [34, 18.6], [47, 8], [49, -14], [44, -56]], naB = g.belt(-38, caminho, { ...bal, pitch: 13.8, n: 4 }), pende = g.belt(-38, caminho, { ...bal, pitch: 13.8, skip: 4 });
g.part('Estojos na bandeja', naB.shell, g.brass());
g.part('Balas na bandeja', naB.bullet, g.copper());
g.part('Elos na bandeja', naB.link, g.metal('Fosfatizado', 0.1));
g.part('Estojos da cinta', pende.shell, g.brass());
g.part('Balas da cinta', pende.bullet, g.copper());
g.part('Elos da cinta', pende.link, g.metal('Fosfatizado', 0.1));
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
const bx = [[359, -45.3]][0];
g.bipod(bx[0], bx[1], 290, { open: bipe, back: true, leg: 'chapa', r: 5, spread: 22 });
g.part('Garfo do bipé', [g.turn([[bx[0] - 12, 12.4], [bx[0] - 11, 13.4], [bx[0] + 11, 13.4], [bx[0] + 12, 12.4]], { y: -33, bore: 7.6, seg: 56 }), g.both((s) => g.plate([[bx[0] - 9, -34], [bx[0] + 9, -34], [bx[0] + 7, bx[1] - 9], [bx[0] - 7, bx[1] - 9]], 4.4, { r: 3, b: 1.2, z: 11 * s })), g.fix([[bx[0], -38, 2.6, 'sextavado']], 26), g.both((s) => g.spring(bx[0] - 9, bx[0] + 9, bx[1] + 2, 3, 0.75, 6, 16 * s))], M);
/* ---------- partes móveis ---------- */
g.joint('eixo_cinta', -38, 20, 0, ['Estojos na bandeja', 'Balas na bandeja', 'Elos na bandeja']);
g.joint('eixo_cinta_desce', -38, 20, 0, ['Estojos da cinta', 'Balas da cinta', 'Elos da cinta']);
g.joint('eixo_carregador', 4, -46, 0, ['Caixa de munição', 'Tampa da caixa de munição', 'eixo_cinta', 'eixo_cinta_desce']);
g.joint('eixo_tampa', 70, 32, 0, ['Tampa de alimentação', 'Mecanismo da tampa', 'Trava da tampa']);
g.joint('eixo_ferrolho', -40, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', -66, -9, 25, ['Alavanca de armar']);
g.joint('eixo_gatilho', ...[[-103, -59.5]][0], 0, ['Gatilho']);
g.joint('eixo_seletor', ...[[-157.9, -49.2]][0], 0, ['Trava']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.joint('eixo_bipe', ...[[359, -45.3]][0], 0, ['Bipé']);
g.socket('soquete_boca', 697, 0);
g.socket('soquete_ejecao', -20, 0, -22);
g.socket('soquete_mira', -118, 52);
g.socket('soquete_mao_direita', ...[[-189.2, -111.1]][0]);
g.socket('soquete_mao_esquerda', 70, -110);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ z: 12, y: 7 }, { z: 46, y: -8 }, { z: 58, y: -170 }, { z: 58, y: -440 }], seat: { y: -4 } },
  cover: { joint: 'eixo_tampa', open: { rz: -68 } },
  feed: { eixo_cinta: { z: -13.8 }, eixo_cinta_desce: { y: 13.8 } },
  bolt: { joint: 'eixo_ferrolho', travel: 112, over: 2, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -112 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -12 } },
  select: { joint: 'eixo_seletor', fire: { rz: 34 }, auto: { rz: 34 }, stops: [{ rz: 34 }] },
  shell: { joint: 'eixo_capsula', at: { x: -30, y: 0, z: -24 }, speed: [0.3, 0.6, -2.8] },
  rate: 650, auto: true, kick: 0.95, tilt: { rx: -14, rz: 4 },
});
g.anim('Dobrar o bipé', { cues: [[0.5, 'clique'], [1.7, 'clique']] }, { eixo_bipe: [[0, { rz: 0 }], [0.5, { rz: -90 }], [1.2, { rz: -90 }], [1.7, { rz: 0 }]] });
// clarão, bala, cápsula e sons de manuseio; o disparo usa o cano e a cadência desta arma
kitArma('pkm');
som('Disparo', { modelo: 'pkm', tiros: 1, cadencia: 650, quando: ['tiro'] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Trilhos da caixa': 0.1, 'Trava da tampa': 0.1, 'Caixa de munição': -0.1, Bandeja: 0.12, 'Bloco de gases': 0.1, 'Tampa traseira': 0.1 });
