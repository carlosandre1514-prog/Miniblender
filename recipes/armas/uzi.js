// Uzi, submetralhadora 9×19 mm de ferrolho envolvente, com o carregador dentro do punho. 640 mm com a coronha aberta e 470 mm dobrada, cano de 260 mm, 32 tiros. Milímetros, x = 0 na boca, y = 0 no eixo do cano.
const g = gun('Uzi', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.45 });
const M = g.metal(), P = g.furniture(), aco = g.steel('#6d7174', 0.32);
g.part('Cano', [g.barrel([[-228, 8.6], [-120, 9], [-30, 8.4], [-2, 8.4], [0, 7.6]], 9.01, { crown: 1.2 }), g.turn([[-92, 9], [-90, 13], [-80, 13], [-78, 9]], { seg: 48 })], g.soot(g.metal('Oxidado'), 0, 10, 0.5));
// porca do cano, recartilhada
const porca = shape(gearShape({ teeth: 26, radius: 19, depth: 1.8 })).round(0.3);
g.part('Porca do cano', [g.bar(porca, -66, -52, { b: 0.8 }), g.turn([[-52, 17], [-46, 14.6], [-45, 12], [-45, 9]], { seg: 56 }), g.turn([[-74, 17.6], [-66, 17.6]], { seg: 56 })], M);
g.part('Trava da porca', g.plate([[-76, 17], [-60, 19], [-56, 22], [-64, 24.6], [-84, 23]], 9, { r: 1.4, b: 0.8 }), M);
// caixa de chapa dobrada, com os sulcos compridos dos lados
const sec = shape([[-22, -26], [22, -26], [22.4, 14], [19, 26], [15, 29], [-15, 29], [-19, 26], [-22.4, 14]]).round(2.4);
let cx = g.bar(sec, -368, -74, { b: 0.8 }).subtract(g.bar(sec.offset(-1.9), -366, -76.5, { b: 0 }), g.turn([[-80, 13.4], [-70, 13.4]], { seg: 48 }), g.box(-269, -230, -40, -20, 25), g.box(-226, -176, -40, -20, 12));
cx = cx.subtract(g.plate(shape([[-236, 1], [-178, 1], [-178, 21], [-236, 21]]).round(3), 20, { b: 0, z: 20 }), g.both((s) => g.bar(circle(2.6, 20).scale(0.8, 1), -360, -246, { y: 9, z: s * 23.4 })), g.both((s) => g.bar(circle(2.6, 20).scale(0.8, 1), -360, -226, { y: -6, z: s * 23.6 })), g.both((s) => g.bar(circle(2.6, 20).scale(0.8, 1), -146, -84, { y: 9, z: s * 23.4 })), g.both((s) => g.bar(circle(2.6, 20).scale(0.8, 1), -146, -84, { y: -6, z: s * 23.6 })), g.plate(shape([[-318, 24], [-172, 24], [-172, 40], [-318, 40]]).round(3), 9, { b: 0 }));
g.part('Caixa', cx.bevel({ width: 0.5, segments: 2, angle: 40 }), g.mark(g.brand(M, -292, -17, 22.2, 58, { look: 'linha', model: 'UZI', cal: '9x19', serial: 'FB-26-048' }), 'FB-26-048', -330, 1.4, -22.3, 24, { font: 'mono' }));
g.part('Ferrolho', [g.bar(shape([[-18, -19.6], [18, -19.6], [18, 21], [-18, 21]]).round(5), -304, -152, { b: 0.8 }).subtract(g.turn([[-227.6, 9.8], [-150, 9.8]], { seg: 48 }), g.box(-226, -170, -8, 30, 24, { z: 12 }), g.turn([[-310, 5], [-262, 5]], { y: 12, seg: 28 }), g.box(-310, -100, -30, -12, 12)), g.box(-262, -222, 4, 9, 4, { z: 17, r: 1 })], aco);
g.part('Mola recuperadora', [g.spring(-365, -262, 12, 4.4, 0.6, 26), g.turn([[-365, 2], [-240, 2]], { y: 12, seg: 20 })], g.steel('#9a9da0', 0.3));
// tampa com a alavanca de armar entalhada para a linha de mira
g.part('Tampa superior', [g.bar(shape([[-19, 28.6], [19, 28.6], [18, 31.4], [14, 32.8], [-14, 32.8], [-18, 31.4]]).round(0.8), -340, -98, { b: 0.7 }).subtract(g.plate(shape([[-306, 24], [-176, 24], [-176, 40], [-306, 40]]).round(3), 7.6, { b: 0 }))], M);
g.part('Alavanca de armar', [g.turn([[0, 4], [5, 4], [6, 9.6], [8, 10.6], [14, 10.6], [16, 9.4]], { seg: 48 }).rotate(0, 0, 90).move(-190, 29, 0).subtract(g.box(-206, -174, 38, 52, 4.6)), g.box(-200, -180, 22, 34, 7, { r: 1 })], g.knurl(M, -200, -180, 10.6, { y: 0 }));
// mira da frente e da traseira com orelhas de proteção
const orelha = (x) => g.both((s) => g.plate([[x - 14, 28], [x - 11, 48], [x - 5, 53], [x + 5, 53], [x + 11, 48], [x + 14, 28]], 2.6, { r: 2.4, b: 0.6, z: s * 11 }));
g.part('Proteções de mira', [orelha(-112), orelha(-332), g.box(-126, -98, 27, 33, 24, { r: 1 }), g.box(-346, -318, 27, 33, 24, { r: 1 })], M);
g.part('Miras', [g.turn([[0, 4], [6, 4], [7, 1.4], [16, 1.2]], { seg: 24 }).rotate(0, 0, 90).move(-112, 32, 0), g.plate([[-334, 32], [-334, 48], [-331, 48], [-331, 32]], 13, { r: 0.6, b: 0.4 }).subtract(g.pin(0, 0, 1.4, 20).rotate(0, 90, 0).move(-332, 44, 0))], M);
// guarda-mão de polímero
const gm = g.body([[-226, 8, -31, 54, 5, 3.4], [-216, 8, -34, 56, 5, 3.4], [-150, 8, -35, 56, 5, 3.4], [-108, 8, -33, 55, 5, 3.4], [-92, 7, -28, 52, 5, 3.2]], { cap: [2, 3], steps: 5 });
g.part('Guarda-mão', gm.subtract(g.bar(shape([[-22.6, -26.6], [22.6, -26.6], [22.8, 40], [-22.8, 40]]), -240, -80), g.both((s) => g.cuts(9, -208, -110, -26, 2, s * 28, { w: 4.4, d: 1.4, round: true }))).bevel({ width: 0.4, segments: 1, angle: 50 }), P);
// punho central com a trava da empunhadura e o carregador por dentro
g.part('Punho', g.post([[-122, -274, -227, 36, 5], [-116, -276, -226, 37, 4.4], [-84, -274, -226, 37, 4.2], [-56, -272, -225, 37, 4.4], [-28, -272, -224, 38, 5]], { cap: [2, 0], steps: 5 }).subtract(g.box(-267, -231, -140, -10, 25, { r: 2 })), g.grip(P, 'checker', [[-266, -40], [-232, -40], [-232, -112], [-268, -112]], { pitch: 2, depth: 0.5 }));
g.part('Trava da empunhadura', g.plate([[-270, -34], [-282, -36], [-284, -44], [-282, -92], [-276, -102], [-270, -100]], 21, { r: 3, b: 2.4, seg: 3 }), M);
g.part('Guarda-mato', g.strip([[-150, -28], [-152, -44], [-160, -56], [-178, -62], [-206, -62], [-222, -58], [-228, -54]], 3.2, 17, { smooth: 7, b: 1 }), M);
g.part('Gatilho', g.trigger(-196, -28, { h: 27, w: 9, curve: 6.4, d: 7 }), M);
g.part('Grupo do gatilho', g.plate([[-150, -25.4], [-150, -34], [-156, -37], [-300, -37], [-312, -30], [-312, -25.4]], 40, { r: 2, b: 1.6 }).subtract(g.box(-268, -230, -50, -10, 25), g.box(-214, -182, -50, -10, 10.6)), M);
g.part('Seletor', g.plate([[-246, -29], [-262, -28.6], [-266, -31], [-262, -34], [-246, -34]], 6, { r: 1.4, b: 0.8, z: -21.6 }), g.grip(M, 'lines', [[-262, -28], [-248, -28], [-248, -35], [-262, -35]], { pitch: 1.6, depth: 0.5, border: false, side: -1 }));
const c = g.longMag({ x: -249, y: -13, len: 180, d: 34, w: 23, r: 3, ribs: [0.5], rib: 0.8, ribw: 5, rows: [0.55, 0.96], foot: [2.6, 2], cal: '9x19', look: g.metal('Oxidado') });
g.part('Retém do carregador', cylinder(5, 5, { segments: 32, bevel: 0.8 }).rotate(90, 0, 0).move(-262, -106, -19.6), M);
// coronha dobrável aberta
g.part('Tampa traseira', g.plate([[-367, 27], [-367, -36], [-374, -36], [-376, -30], [-376, 22], [-374, 27]], 43, { r: 2, b: 1.4 }), M);
g.part('Coronha', [g.both((s) => g.plate([[-370, -24], [-370, -36], [-490, -40], [-496, -33], [-490, -28]], 3.6, { r: 3, b: 0.8, z: s * 24 })), g.both((s) => g.plate([[-478, -28], [-478, -42], [-624, -30], [-632, -24], [-624, -18]], 3.6, { r: 3, b: 0.8, z: s * 20 })), g.pin(-486, -34, 5, 53, { b: 0.8 }), g.pin(-376, -30, 5, 53, { b: 0.8 })], M);
g.part('Soleira', g.plate([[-622, 6], [-630, 12], [-638, 6], [-634, -30], [-640, -72], [-634, -80], [-626, -74], [-622, -30]], 34, { r: 3, b: 2, seg: 3 }).union(g.pin(-626, -25, 4, 45, { b: 0.6 })), g.grip(M, 'bars', [[-644, 8], [-630, 8], [-630, -76], [-644, -76]], { pitch: 4, depth: 0.7, border: false }));
g.part('Parafusos', [g.screw(-232, -31, 20, 2.6, 'slot', 30), g.screw(-292, -31, 20, 2.8, 'slot', 80), g.pin(-166, -31, 2.6, 41)], aco);
g.longRig({
  capsula: { cal: '9x19', x: -227.8, at: { x: -6, y: 4, z: 14 } },
  ferrolho: { n: ['Ferrolho'], x: -228, curso: 60, com: {} }, alavanca: { n: ['Alavanca de armar'], x: -190, y: 29 },
  gatilho: { n: ['Gatilho'], x: -196, y: -28 }, retem: { n: ['Retém do carregador'], x: -262, y: -106, z: -19, press: { z: 2 } }, seletor: { n: ['Seletor'], x: -256, y: -31, stops: [{ x: 7 }, { x: 14 }], fire: { x: 7 }, auto: { x: 14 } },
  mag: c, eixos: [['eixo_trava', -276, -34, 0, ['Trava da empunhadura']], ['eixo_tampa', -100, 28, 0, ['Tampa superior']], ['eixo_porca', -59, 0, 0, ['Porca do cano']], ['eixo_cano', -60, 0, 0, ['Cano']], ['eixo_mola', -365, 12, 0, ['Mola recuperadora']], ['eixo_soleira', -626, -25, 0, ['Soleira']]],
  coronha: { n: ['Coronha', 'eixo_soleira'], x: -376, y: -30, fecha: { rz: 178 } }, boca: [0, 0], mira: [-332, 44], ejecao: [-206, 8, 22], mao: [-250, -78], mao2: [-150, -34], rate: 600, auto: true, kick: 0.5,
  desmonta: [['eixo_carregador', { y: -230 }], ['eixo_porca', { x: 120, rx: 540 }], ['eixo_cano', { x: 210 }], ['eixo_tampa', { y: 70 }], ['eixo_ferrolho', { y: 110, x: 20 }], ['eixo_mola', { y: 60, x: 10 }]],
});
