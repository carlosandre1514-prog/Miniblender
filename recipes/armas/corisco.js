// CORISCO 9 mm (bullpup de caixa estampada com punho dianteiro, no estilo da OTs-14 Groza), 9×39 mm. 650 mm, cano de 300 mm, 20 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Corisco', { finish: 'Oxidado', stock: 'Baquelite', wear: 0.35 });
const mad = g.furniture(), M = g.metal(undefined, 0.3), F = g.metal('Fosfatizado', 0.2), aco = g.steel('#83868a', 0.32), bor = g.rubber();
const O = g.metal('Oxidado', 0.28), DOIS = [1, -1], pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
// corisco: o raio que dá nome à arma, em relevo ou vazado. x, y, tamanho, inclinação
const raio = (x, y, k, a = 0) => [[-1.5, 10], [5.4, 10], [1.4, 2.4], [6, 2.4], [-4, -11.5], [-0.8, -1.6], [-5.6, -1.6]].map(([u, v]) => { const c = Math.cos(a * DEG), s = Math.sin(a * DEG); return [x + k * (u * c - v * s), y + k * (u * s + v * c)]; });
/* ---------- caixa estampada, que forma a coronha ---------- */
let cx = g.plate([[35.4, 9], [-244.2, 9], [-244.2, -30], [-234.6, -33.6], [35.4, -29.4]], 31, { r: 2, b: 1.4, seg: 3 });
cx = cx.subtract(g.bar(rect(27.6, 40, 1), -238, 40, { y: 0 }), g.plate([[-15, -16.8], [-77.4, -16.8], [-77.4, -40.8], [-15, -40.8]], 27, { r: 1, b: 0 }), g.box(-92, -2, 2, 20, 14, { z: 14 }), g.both((s) => g.plate([[-86, -20], [-52, -20], [-52, -10], [-86, -10]], 1.6, { r: 4, b: 0, z: 15.6 * s })), g.both((s) => g.plate([[-196, -20], [-120, -20], [-120, -14], [-196, -14]], 1.4, { r: 2.6, b: 0, z: 15.6 * s })));
cx = cx.subtract(g.both((s) => g.plate([[-232, 6], [-198, 6], [-196, 4], [-196, 1], [-232, 1]], 1.4, { r: 1.2, b: 0, z: 15.6 * s })), g.both((s) => g.plate([[4, -4], [22, -4], [22, -12], [4, -12]], 1.4, { r: 1.2, b: 0, z: 15.6 * s })))
  .union(g.both((s) => join([0, 1, 2].map((i) => g.plate(raio(-104 - i * 9.4, 0, 0.82 - i * 0.14, 0), 1.5, { r: 0.5, b: 0.5, z: 15.9 * s })))), g.both((s) => g.bar(shape([[0, -1.3], [1.1, -0.6], [1.1, 0.6], [0, 1.3]]), -232, -96, { b: 0.3 }).rotate(s > 0 ? 0 : 180, 0, 0).move(0, -26.6, 15.4 * s)));
g.part('Rebites da caixa', [g.fix([[-224, -16, 2.8, 'rebite'], [-224, -4, 2.8, 'rebite'], [-74, 4, 2.6, 'rebite'], [30, -10, 2.6, 'rebite']], 31), g.fix([[-108, -20, 2, 'rebite'], [-100, -20, 2, 'rebite'], [-92, -20, 2, 'rebite'], [-108, -12.6, 2, 'rebite'], [-100, -12.6, 2, 'rebite'], [-92, -12.6, 2, 'rebite']], 31), g.fix([[-32, -16, 3, 'trava'], [-206, 3.4, 2, 'mola']], 31)], M);
g.part('Caixa', cx.bevel({ width: 0.35, segments: 2, angle: 44 }), g.brand(g.spots(M, [[30, 3, 2.6, 1, 1], [30, -22, 2.6, 1, 1], [16, -22, 2.6, 1, 1], [30, 3, 2.6, -1, 1], [30, -22, 2.6, -1, 1], [16, -22, 2.6, -1, 1], [-208, 2, 2.6, 1, 1], [-208, -22, 2.6, 1, 1], [-208, 2, 2.6, -1, 1], [-208, -22, 2.6, -1, 1], [-108, -8, 2.2, 1, 1], [-108, -8, 2.2, -1, 1]]), -158, -4, -15.5, 62, { model: 'CORISCO', cal: '9x39', serial: 'FB-26-022', fill: '#a9aaa6' }));
/* ---------- tampa com gomos ---------- */
const sec = shape([[-14.8, 4], [-14.8, 16], [-12.6, 25], [-7, 32], [0, 34], [7, 32], [12.6, 25], [14.8, 16], [14.8, 4]]).round(1.6), oco = shape([[-13.6, 2], [-13.6, 15.6], [-11.6, 24], [-6.4, 30.6], [0, 32.4], [6.4, 30.6], [11.6, 24], [13.6, 15.6], [13.6, 2]]);
let tampa = g.bar(sec, -230, 24, { b: 1 }).subtract(g.bar(oco, -226, 30), g.box(-92, 34, 1, 17, 16, { z: 15, r: 1 }));
tampa = tampa.union(...[-206, -168, -130].map((x) => g.bar(shape([[-15.8, 9], [-15.8, 16.4], [-13.4, 25.8], [-7.4, 33], [0, 35.2], [7.4, 33], [13.4, 25.8], [15.8, 16.4], [15.8, 9], [13.4, 9], [13.4, 15.6], [11.4, 24], [0, 32.2], [-11.4, 24], [-13.4, 15.6], [-13.4, 9]]), x, x + 7, { b: 1.4 })));
g.part('Tampa da caixa', tampa, g.mark(M, 'IV', -186, 29.4, 11.8, 4.6, { depth: 6 }));
g.part('Trava da tampa', [g.box(-240, -228, 13, 24, 12, { r: 2 }).subtract(...[0, 1, 2].map((i) => g.box(-244, -238.6, 15 + i * 3, 16.4 + i * 3, 20))), g.spring(-228, -204, 18, 3.4, 0.7, 7)], aco);
g.part('Mola recuperadora', [g.spring(-226, -150, 14, 6.4, 1.1, 14), g.turn([[-228, 2.4], [-60, 2.4]], { y: 14, seg: 20 })], aco);
g.part('Moldura da ejeção', g.both((s) => s > 0 ? g.box(-95, 1, -1, 23, 1.4, { z: 15.8, r: 2 }).subtract(g.box(-92, -2, 1.8, 20, 9, { z: 15.8, r: 1.4 })) : g.box(-93, -91, 4, 6, 1, { z: -13 })), M);
/* ---------- bloco da frente, tubo de gases e ponte das miras ---------- */
let bl = g.plate([[204.6, 14.4], [177, 33.6], [53.4, 34.8], [41.4, 39.6], [18.6, 39.6], [18.6, 12], [35.4, 9], [35.4, -29.4], [204.6, -25.2]], 33, { r: 3, b: 3, seg: 4 });
bl = bl.subtract(g.bar(circle(10.6, 48), 0, 220), g.bar(circle(12.8, 48), 54, 182, { y: 30 }), g.both((s) => g.plate([[180.6, 7.2], [48.6, 7.2], [48.6, -9.6], [180.6, -9.6]], 3, { r: 4, b: 0, z: 16.6 * s })));
bl = bl.subtract(g.both((s) => g.plate([[60, 2], [68, 2], [68, 10], [60, 10]], 3, { r: 1.4, b: 0, z: 15.4 * s })), g.bar(rect(20, 4, 1), 56, 176, { y: 42.6 })).union(g.both((s) => join([0, 1, 2, 3].map((i) => g.plate(raio(90 + i * 24, -1, 0.74 - i * 0.05, -90 + 180 * (i % 2 ? 0 : 0)), 1.6, { r: 0.5, b: 0.5, z: 15.7 * s })))));
g.part('Bloco dianteiro', bl.bevel({ width: 0.4, segments: 2, angle: 44 }), g.mark(F, '9x39', 178, 17, 16.6, 15, { font: 'sans', fill: '#a9aaa6' }));
g.part('Ferragens do bloco', [g.fix([[44, 30, 3, 'fenda', 30], [44, 14, 2.6, 'rebite'], [44, -20, 2.6, 'rebite'], [196, 20, 3, 'fenda', 70], [196, -18, 2.6, 'rebite'], [120, -20, 2.4, 'pino'], [74, -20, 2.4, 'mola']], 33), g.box(28, 38, 28, 40, 20, { r: 2 })], M);
g.part('Tubo de gases', g.turn([[52, 11], [54, 12.4], [74, 12.4], [75, 11.6], [160, 11.6], [161, 12.4], [178, 12.4], [180, 11]], { y: 30, seg: 64, bore: 7 }).subtract(...[0, 1, 2, 3, 4].map((i) => DOIS.map((s) => g.pin(82 + i * 17, 36.6, 2, 40, { b: 0 }))).flat()), g.heat(g.lathed(O), 150, 230, 0.35));
let ponte = g.plate([[205.8, 31.2], [206.4, 78], [202.2, 85.8], [191.4, 87], [186.6, 81], [185.4, 73.2], [70.2, 87.6], [34.2, 89.4], [27, 82.2], [27, 68.4], [49.8, 63.6], [51, 33.6], [59.4, 33.6], [57, 56.4], [65.4, 63.6], [171, 61.2], [181.8, 55.2], [184.8, 31.2]], 18, { r: 3, b: 3, seg: 4 });
ponte = ponte.subtract(g.bar(rect(7, 9, 1), 20, 222, { y: 86 }), g.both((s) => g.plate([[201, 76.8], [191.4, 76.8], [191.4, 55.2], [201, 55.2]], 6, { r: 3, b: 0, z: 9 * s })));
ponte = ponte.subtract(g.both((s) => g.plate([[80, 78.6], [174, 66.4], [174, 63], [80, 75]], 1.6, { r: 1.2, b: 0, z: 9.2 * s })));
g.part('Ponte das miras', ponte.bevel({ width: 0.4, segments: 2, angle: 44 }), F);
g.part('Ferragens da ponte', [g.fix([[198, 52, 3.4, 'torx'], [62, 40, 3, 'torx', 40], [42, 74, 2, 'mola'], [66, 76, 2, 'mola']], 18.4), g.knob(50, 78, 10, 5.4, 6, { slot: true, turn: 25 }), g.turn([[0, 3], [8, 3], [9, 4.4], [13, 4.4], [14, 3.4]], { seg: 32 }).rotate(0, 180, 0).move(28, 78, 0)], M);
g.part('Massa de mira', [g.turn([[-6, 1.4], [5, 1.1]], { seg: 20 }).rotate(0, 0, 90).move(196, 83, 0), g.both((s) => g.plate([[190, 78], [202, 78], [199, 92], [193, 92]], 1.8, { r: 1.4, b: 0.5, z: 5.4 * s })), extrudeShape(gearShape({ teeth: 8, radius: 3, depth: 0.5 }), 2, { axis: 'y', bevel: 0.3 }).move(196, 78.4, 0), g.fix([[196, 74, 1.8, 'mola']], 18.4)], M);
g.part('Alça de mira', [cylinder(7, 21, { segments: 44, bevel: 1.2 }).rotate(90, 0, 0).move(50, 78, 0), g.bar(circle(4.6, 36).subtract(circle(1.5, 24)), 31, 34, { y: 88, b: 0.5 }), g.box(31, 40, 76, 85, 5, { r: 0.6 })], g.mark(g.mark(M, '1', 46, 84, 10.6, 1.4, { font: 'sans', fill: '#e6e6e0' }), '4', 55, 82, 10.6, 2, { font: 'sans', fill: '#e6e6e0' }));
/* ---------- guarda-mão e punho da frente em baquelite ---------- */
let gm = g.body([[204, 14, -17, 34, 3], [212, 15, -18, 36, 3], [262, 14.6, -18, 37, 2.8], [304, 14, -17.4, 35, 2.8], [312, 12.4, -15.4, 31, 2.8]], { cap: [1.6, 2.4], steps: 5, seg: 72 });
gm = gm.subtract(g.bar(circle(9.6, 48), 190, 330), g.both((s) => join([0, 1, 2].map((i) => g.plate([[222 + i * 26, 3], [240 + i * 26, 3], [244 + i * 26, 9], [226 + i * 26, 9]], 12, { r: 2.8, b: 0, z: 17 * s })))));
gm = gm.union(g.post([[-112, 262, 292, 27, 2.6], [-106, 260, 294, 29, 2.5], [-94, 258.6, 295.4, 31, 2.5], [-92.6, 260.4, 293.6, 29.4, 2.5], [-86, 258.6, 295.4, 31, 2.5], [-84.6, 260.4, 293.6, 29.4, 2.5], [-78, 258.6, 295.4, 31, 2.5], [-76.6, 260.4, 293.6, 29.4, 2.5], [-70, 261, 292, 29, 2.4], [-44, 264, 290, 28, 2.4], [-26, 260, 296, 30, 2.8], [-14, 252, 304, 31, 3]], { cap: [3, 0], steps: 3, seg: 64 }));
gm = gm.subtract(g.both((s) => g.plate(raio(277, -44, 0.95), 2.4, { r: 0.6, b: 0, z: 14 * s })));
g.part('Guarda-mão', gm.bevel({ width: 0.4, segments: 2, angle: 50 }), mad);
g.part('Ferragens do guarda-mão', [g.turn([[200, 15], [201, 16.4], [207, 16.4], [208, 15]], { bore: 11, seg: 64 }), g.turn([[309, 13], [310, 14.2], [315, 14.2], [316, 12.6]], { bore: 9, seg: 64 }), g.fix([[204, 0, 2, 'mola']], 32), g.post([[-115, 264, 290, 24, 2.6], [-111, 262.4, 291.6, 26, 2.6]], { cap: [1, 0], steps: 2, seg: 48 }), g.screw(0, 0, 0.001, 4, 'slot', 20).rotate(90, 0, 0).move(277, -115.4, 0), g.fix([[277, -22, 2.4, 'torx']], 30)], F);
g.part('Defletor de calor', g.bar(circle(12, 64).subtract(circle(11, 64)), 206, 308), O);
/* ---------- cano e freio de boca ---------- */
g.part('Cano', g.barrel([[-1, 10.2], [200, 10.2], [204, 9], [300, 8.4], [320, 8.4], [320.4, 7.2], [336, 7.2]], 9), g.soot(g.heat(g.lathed(O), 220, 316, 0.4), 326, 40, 0.6));
let freio = g.turn([[318, 11], [320, 12.4], [330, 12.4], [331, 11.4], [370, 11.4], [373, 10]], { seg: 64 }).subtract(g.bar(circle(5.4, 32), 300, 380), g.both((s) => join([338, 349, 360].map((x) => g.plate([[x, -6], [x + 6, -6], [x + 6, 6], [x, 6]], 16, { r: 2, b: 0, z: 10 * s })))));
g.part('Freio de boca', [freio, ...[0, 1].map((i) => g.turn([[322.6 + i * 3.4, 12.2], [323.2 + i * 3.4, 13.2], [325 + i * 3.4, 13.2], [325.6 + i * 3.4, 12.2]], { bore: 11, seg: 48 }))], g.soot(F, 373, 44, 0.75));
/* ---------- soleira ---------- */
g.part('Suporte da soleira', g.plate([[-222.6, 40.8], [-256.2, 45.6], [-257.4, -79.2], [-243, -79.2], [-225, -42], [-244.2, -32.4], [-243, 8.4], [-227.4, 12]], 26, { r: 3, b: 3, seg: 4 }).subtract(g.plate([[-233.4, 27.6], [-247.8, 30], [-250.2, 7.2], [-243, 12]], 40, { r: 3, b: 0 })), F);
g.part('Ferragens do suporte', [g.fix([[...[[-250.2, -4.8]][0], 2.8, 'rebite'], [...[[-250.2, -28.8]][0], 2.8, 'rebite'], [...[[-250.2, -58.8]][0], 2.8, 'rebite'], [...[[-233.4, -40.8]][0], 3, 'fenda', 40]], 26.4)], M);
g.part('Soleira', g.plate([[-255, 48], [-265.8, 49.8], [-276.6, 45.6], [-277.8, 19.2], [-271.8, -34.8], [-265.8, -79.2], [-253.8, -81], [-255, -16.8]], 38, { r: 3, b: 7, seg: 5 }).subtract(...[0, 1, 2, 3].map((i) => g.box(-290, -270, 26 - i * 28, 32 - i * 28, 60, { r: 1 }))), mad);
g.part('Parafusos da soleira', [38, -72].map((y, i) => g.screw(0, 0, 0.001, 3.6, 'slot', 30 + i * 50).rotate(0, -90, 0).move(-276.6 + (y > 0 ? 0 : 6.4), y, 0)), M);
g.part('Argola da bandoleira', g.wire([[-224, -44, 10], [-224, -44, -10], [-240, -82, -10], [-240, -82, 10]], 1.9, { closed: true }), M);
/* ---------- punho, guarda-mato e gatilho ---------- */
g.part('Base do punho', g.plate([[136.2, -25.8], [69, -25.8], [70.2, -36], [81, -43.2], [117, -48], [135, -45.6]], 29, { r: 2.4, b: 3, seg: 4 }), F);
g.part('Punho', g.plate(smooth2([[119.4, -42], [78.6, -37.2], [75, -51.6], [64.2, -78], [53.4, -108], [55.8, -120], [75, -128.4], [91.8, -132], [97.8, -126], [107.4, -88.8], [115.8, -61.2]], 3, true), 30, { b: 9, seg: 7 }), g.grip(mad, 'checker', [[109.8, -57.6], [81, -49.2], [60.6, -103.2], [91.8, -118.8]], { pitch: 1.7 }));
g.part('Ferragens do punho', [g.plate([[99, -122.4], [55.8, -114], [53.4, -118.8], [57, -123.6], [94.2, -133.2], [97.8, -129.6]], 26, { r: 1.4, b: 1.4, seg: 3 }), g.fix([[...[[97.8, -44.4]][0], 3, 'fenda', 20]], 29), g.fix([[...[[124.2, -36]][0], 2.4, 'rebite'], [...[[76.2, -32.4]][0], 2.4, 'rebite']], 29.6)], M);
g.part('Guarda-mato', g.strip([[192.6, -24], [192, -48], [186.6, -56.4], [142.2, -57.6], [133.8, -51.6], [131.4, -40.8]], 2.6, 15, { smooth: 4, b: 0.8 }), M);
g.part('Gatilho', g.trigger(...[[159, -27.6]][0], { h: 27, w: 6.6, curve: 5.4, d: 6 }), aco);
g.part('Eixos', [pino(...[[154.2, -16.8]][0], 3.4, 34.4, { b: 0.8 }), pino(...[[28.2, 1.2]][0], 3.4, 34, { b: 0.8 }), pino(...[[10.2, 1.2]][0], 3.4, 33, { b: 0.8 })], aco);
const alav = g.plate([[15, -9.6], [-1.8, -11.4], [-4.2, -15.6], [-1.8, -19.8], [15, -21.6], [19.2, -15.6]], 3.4, { r: 2, b: 1, seg: 3 });
g.part('Seletor', [pino(...[[15, -15.6]][0], 4.6, 33, { b: 0.8 }), alav.move(0, 0, 17.6), alav.move(0, 0, -17.6), g.both((s) => g.turn([[0, 6.6], [1, 6.6], [1.4, 6]], { bore: 4.4, seg: 40 }).rotate(0, -90 * s, 0).move(...[[15, -15.6]][0], 15.4 * s))], M);
g.part('Retém do carregador', [g.plate([[-85.8, -31.2], [-108.6, -30.6], [-109.8, -56.4], [-105, -61.2], [-93, -60], [-89.4, -46.8]], 16, { r: 2, b: 1.6, seg: 3 }), g.plate([[-90.6, -57.6], [-95.4, -57.6], [-97.8, -74.4], [-93.6, -76.8]], 10, { r: 2, b: 1.4, seg: 3 }), g.fix([[...[[-97.8, -40.8]][0], 3, 'fenda', 30]], 16.4), g.spring(-104, -92, -44, 2.4, 0.6, 5, 0)], M);
/* ---------- ferrolho com a haste do lado direito ---------- */
g.part('Transportador do ferrolho', [g.box(-150, 18, 4, 25, 21, { r: 3 }), g.box(-60, 0, -9, 8, 19, { r: 2 }), g.bar(circle(6, 32), 18, 60, { y: 30 }), g.plate([[-20, 6], [0, 6], [4, 10], [0, 15], [-20, 15]], 12, { r: 2, b: 1.6, seg: 3, z: 17 }), g.pin(-9, 10.4, 5, 16, { b: 1.4 }).move(0, 0, 29), ...[0, 1, 2].map((i) => g.pin(-9, 10.4, 5.5, 1.6, { b: 0.5 }).move(0, 0, 25 + i * 3.6)), g.box(-30, -2, 2, 6.4, 3, { z: 6.6, r: 0.8 })], g.mark(g.soot(aco, -4, 40, 0.4), '022', -76, 12, 10.6, 10));
/* ---------- carregador curto e curvo ---------- */
const c = g.mag({ x: -47, y: -13, len: 156, d: 60, w: 27, lean: 5, straight: 40, radius: 480, r: 3.4, steps: 28, foot: [6, 2], lines: [...Array.from({ length: 7 }, (_, i) => ({ p: [[52 + i * 13, -17], [52 + i * 13, 17]], w: 7, h: 1.1 }))] });
g.part('Carregador', [c.body, c.foot, g.both((s) => g.plate([[-75, -4], [-46, -4], [-38, -8], [-36, -14], [-75, -14]], 1.8, { b: 0.4, z: 11 * s }))], g.mark(g.brand(mad, ...c.at(141, 0).slice(0, 2), -13.7, 10, { look: 'emblema' }), '20', ...c.at(141, 0).slice(0, 2), 13.7, 8, { font: 'sans', fill: '#d8c8b0' }));
g.part('Ferragens do carregador', [[20, -22], [20, 22]].map(([q, u]) => { const p = c.at(q, u); return g.fix([[p[0], p[1], 2, 'rebite']], 27.4); }), F);
const bal = { r: 5.6, len: 39, bullet: 4.62, tip: 17 }, r1 = g.round(-75, -9, -3.6, bal), r2 = g.round(-74.8, -17.8, 4, bal);
g.part('Estojos no carregador', [r1.shell, r2.shell], g.steel('#6d5b3c', 0.36));
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.steel('#6d5b3c', 0.36));
/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -47, -13, 0, ['Carregador', 'Ferragens do carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -20, 0, 0, ['Transportador do ferrolho']);
g.joint('eixo_gatilho', ...[[156.6, -26.4]][0], 0, ['Gatilho']);
g.joint('eixo_seletor', ...[[15, -15.6]][0], 0, ['Seletor']);
g.joint('eixo_retem', ...[[-97.8, -32.4]][0], 0, ['Retém do carregador']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 374, 0);
g.socket('soquete_ejecao', -46, 12, 18);
g.socket('soquete_mira', 32.5, 88);
g.socket('soquete_mao_direita', ...[[84.6, -84]][0]);
g.socket('soquete_mao_esquerda', 278, -60);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -6, rz: 8 }, { y: -60, x: 6, rz: 14 }, { y: -240, x: 10, rz: 16 }, { y: -430, x: -10, rz: 22 }], seat: { y: -5 } },
  bolt: { joint: 'eixo_ferrolho', travel: 84, over: 2, lock: false, label: 'Puxar a haste do ferrolho' },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -14 } },
  latch: { joint: 'eixo_retem', press: { rz: 9 } },
  select: { joint: 'eixo_seletor', fire: { rz: -20 }, auto: { rz: -38 }, stops: [{ rz: -20 }, { rz: -38 }] },
  shell: { joint: 'eixo_capsula', at: { x: -40, y: 3, z: 18 }, speed: [-0.4, 1.4, 3.1] },
  rate: 750, auto: true, kick: 0.95, tilt: { rx: 26, rz: 10 },
});
// clarão, bala, cápsula e sons de manuseio; o disparo usa o cano e a cadência desta arma
kitArma('ak47');
som('Disparo', { modelo: 'ak47', calibre: 9.25, bala: 16.2, comprimento: 32, velocidade: 290, polvora: 0.6, cano: 240, cadencia: 750, quando: ['tiro'] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Tampa da caixa': 0.08, 'Moldura da ejeção': 0.1 });
