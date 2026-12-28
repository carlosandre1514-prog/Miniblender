// Rascunho, submetralhadora de ferrolho envolvente: 9×19 mm. 640 mm com a coronha metálica aberta, cano de 260 mm. x = 0 na boca.
const g = gun('Rascunho, submetralhadora de ferrolho envolvente', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.45 });
const M = g.metal(), P = g.furniture(), aco = g.steel('#6d7174', 0.32);
g.part('Cano', g.barrel([[-120, 9], [-30, 8.4], [-2, 8.4], [0, 7.6]], 9.01), g.metal('Oxidado'));
// porca do cano, recartilhada
const porca = shape(gearShape({ teeth: 26, radius: 19, depth: 1.8 })).round(0.3);
g.part('Porca do cano', [g.bar(porca, -66, -52, { b: 0.8 }), g.turn([[-52, 17], [-46, 14.6], [-45, 12], [-45, 9]], { seg: 56 }), g.turn([[-74, 17.6], [-66, 17.6]], { seg: 56 })], M);
g.part('Trava da porca', g.plate([[-76, 17], [-60, 19], [-56, 22], [-64, 24.6], [-84, 23]], 9, { r: 1.4, b: 0.8 }), M);
// caixa de chapa dobrada, com os sulcos compridos dos lados
const sec = shape([[-22, -26], [22, -26], [22.4, 14], [19, 26], [15, 29], [-15, 29], [-19, 26], [-22.4, 14]]).round(2.4);
let cx = g.bar(sec, -368, -74, { b: 0.8 });
cx = cx.subtract(g.plate([[-214, 2], [-154, 2], [-154, 20], [-214, 20]], 20, { r: 3, b: 0, z: 20 }), g.both((s) => g.bar(circle(2.6, 20).scale(0.8, 1), -360, -226, { y: 9, z: s * 23.4 })), g.both((s) => g.bar(circle(2.6, 20).scale(0.8, 1), -360, -226, { y: -6, z: s * 23.6 })), g.both((s) => g.bar(circle(2.6, 20).scale(0.8, 1), -146, -84, { y: 9, z: s * 23.4 })), g.both((s) => g.bar(circle(2.6, 20).scale(0.8, 1), -146, -84, { y: -6, z: s * 23.6 })), g.plate([[-318, 24], [-172, 24], [-172, 40], [-318, 40]], 9, { r: 3, b: 0 }));
g.part('Caixa', cx.bevel({ width: 0.6, segments: 2, angle: 40 }), g.mark(g.mark(M, 'FERRABRÁS  CAL. 9x19', -262, -16, 22.1, 52, { font: 'sans' }), '073416', -330, 1.4, -22.3, 22, { font: 'mono' }));
g.part('Ferrolho', [g.bar(shape([[-18, -20], [18, -20], [18, 18], [-18, 18]]).round(5), -330, -156), g.box(-196, -172, 4, 12, 5, { z: 17, r: 1 })], aco);
// tampa com a alavanca de armar entalhada para a linha de mira
g.part('Tampa superior', [g.bar(shape([[-19, 26.4], [19, 26.4], [18, 30.6], [14, 32.4], [-14, 32.4], [-18, 30.6]]).round(1), -340, -98, { b: 0.8 }).subtract(g.plate([[-306, 24], [-176, 24], [-176, 40], [-306, 40]], 7.6, { r: 3, b: 0 }))], M);
g.part('Alavanca de armar', [g.turn([[0, 4], [5, 4], [6, 9.6], [8, 10.6], [14, 10.6], [16, 9.4]], { seg: 48 }).rotate(0, 0, 90).move(-190, 29, 0).subtract(g.box(-206, -174, 38, 52, 4.6)), g.box(-200, -180, 27, 33.6, 14, { r: 1 })], M);
// mira da frente e da traseira com orelhas de proteção
const orelha = (x) => g.both((s) => g.plate([[x - 14, 28], [x - 11, 48], [x - 5, 53], [x + 5, 53], [x + 11, 48], [x + 14, 28]], 2.6, { r: 2.4, b: 0.6, z: s * 11 }));
g.part('Proteções de mira', [orelha(-112), orelha(-332), g.box(-126, -98, 27, 33, 24, { r: 1 }), g.box(-346, -318, 27, 33, 24, { r: 1 })], M);
g.part('Miras', [g.turn([[0, 4], [6, 4], [7, 1.4], [16, 1.2]], { seg: 24 }).rotate(0, 0, 90).move(-112, 32, 0), g.plate([[-334, 32], [-334, 48], [-331, 48], [-331, 32]], 13, { r: 0.6, b: 0.4 }).subtract(g.pin(0, 0, 1.4, 20).rotate(0, 90, 0).move(-332, 44, 0))], M);
// guarda-mão de polímero
const gm = g.body([[-226, 8, -31, 54, 5, 3.4], [-216, 8, -34, 56, 5, 3.4], [-150, 8, -35, 56, 5, 3.4], [-108, 8, -33, 55, 5, 3.4], [-92, 7, -28, 52, 5, 3.2]], { cap: [2, 3], steps: 5 });
g.part('Guarda-mão', gm.subtract(g.bar(shape([[-22.6, -26.6], [22.6, -26.6], [22.8, 40], [-22.8, 40]]), -240, -80), g.both((s) => g.cuts(9, -208, -110, -26, 2, s * 28, { w: 4.4, d: 1.4, round: true }))).bevel({ width: 0.4, segments: 1, angle: 50 }), P);
// punho central com a trava da empunhadura e o carregador por dentro
g.part('Punho', g.post([[-122, -274, -227, 36, 5], [-116, -276, -226, 37, 4.4], [-84, -274, -226, 37, 4.2], [-56, -272, -225, 37, 4.4], [-28, -272, -224, 38, 5]], { cap: [2, 0], steps: 5 }), g.grip(P, 'checker', [[-266, -40], [-232, -40], [-232, -112], [-268, -112]], { pitch: 2, depth: 0.5 }));
g.part('Trava da empunhadura', g.plate([[-270, -34], [-282, -36], [-284, -44], [-282, -92], [-276, -102], [-270, -100]], 21, { r: 3, b: 2.4, seg: 3 }), M);
g.part('Guarda-mato', g.strip([[-150, -28], [-152, -44], [-160, -56], [-178, -62], [-206, -62], [-222, -58], [-228, -54]], 3.2, 17, { smooth: 7, b: 1 }), M);
g.part('Gatilho', g.trigger(-196, -28, { h: 27, w: 9, curve: 6.4, d: 7 }), M);
g.part('Grupo do gatilho', g.plate([[-150, -26], [-150, -34], [-156, -37], [-300, -37], [-312, -30], [-312, -26]], 40, { r: 2, b: 1.6 }), M);
g.part('Seletor', [g.plate([[-246, -29], [-262, -28.6], [-266, -31], [-262, -34], [-246, -34]], 5, { r: 1.4, b: 0.8, z: -21.4 })], M);
const c = g.mag({ x: -249, y: -100, len: 92, d: 34, w: 24, lean: 0, r: 3, ribs: [0.5], rib: 0.8, ribw: 5, foot: [2.4, 2] });
g.part('Carregador', [c.body, c.foot], g.metal('Oxidado'));
g.part('Retém do carregador', cylinder(5, 5, { segments: 32, bevel: 0.8 }).rotate(90, 0, 0).move(-262, -106, -19.6), M);
// coronha dobrável aberta
g.part('Tampa traseira', g.plate([[-368, 27], [-368, -36], [-374, -36], [-376, -30], [-376, 22], [-374, 27]], 43, { r: 2, b: 1.4 }), M);
g.part('Coronha', [g.both((s) => g.plate([[-372, -24], [-372, -36], [-490, -40], [-496, -33], [-490, -28]], 3.6, { r: 3, b: 0.8, z: s * 17 })), g.both((s) => g.plate([[-478, -28], [-478, -42], [-624, -30], [-632, -24], [-624, -18]], 3.6, { r: 3, b: 0.8, z: s * 13 })), g.pin(-486, -34, 5, 42, { b: 0.8 }), g.pin(-374, -30, 5, 42, { b: 0.8 })], M);
g.part('Soleira', g.plate([[-622, 6], [-630, 12], [-638, 6], [-634, -30], [-640, -72], [-634, -80], [-626, -74], [-622, -30]], 34, { r: 3, b: 2, seg: 3 }), g.grip(M, 'bars', [[-644, 8], [-630, 8], [-630, -76], [-644, -76]], { pitch: 4, depth: 0.7, border: false }));
g.part('Parafusos', [g.screw(-232, -31, 20, 2.6, 'slot', 30), g.screw(-292, -31, 20, 2.8, 'slot', 80), g.pin(-166, -31, 2.6, 41)], aco);
