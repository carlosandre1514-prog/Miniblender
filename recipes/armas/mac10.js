// MAC-10, submetralhadora .45 compacta de chapa. 548 mm com a coronha aberta e 269 mm sem ela, cano de 146 mm, 30 tiros. Milímetros, x = 0 na boca, y = 0 no eixo do cano.
const g = gun('MAC-10', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.5 });
const M = g.metal(), aco = g.steel('#6d7174', 0.32);
// cano com a rosca grossa do silenciador
const rosca = [[-46, 11]];
for (let i = 0; i < 7; i++) rosca.push([-40 + i * 4.2, 9.8], [-38.8 + i * 4.2, 11.2], [-37.4 + i * 4.2, 11.2], [-36.2 + i * 4.2, 9.8]);
g.part('Cano', g.barrel([[-146, 9.4], [-92, 9.4], [-90, 11], ...rosca, [-8, 9.4], [-2, 9.4], [0, 8.4]], 11.43, { crown: 1.2 }), g.soot(M, 0, 9, 0.5));
// caixa superior de chapa: tampo reto com a fresta da alavanca
let sup = g.bar(shape([[-23, -14], [23, -14], [23, 21], [20, 24], [-20, 24], [-23, 21]]).round(1.2), -266, -44, { b: 0.7 }).subtract(g.box(-264, -47, -20, 22, 42, { r: 0.6 }), g.turn([[-50, 11.4], [-40, 11.4]], { seg: 48 }));
sup = sup.subtract(g.plate(shape([[-168, -3], [-108, -3], [-108, 15], [-168, 15]]).round(3), 16, { b: 0, z: 23 }), g.plate(shape([[-214, 16], [-88, 16], [-88, 30], [-214, 30]]).round(3), 8.4, { b: 0 }));
g.part('Caixa superior', sup.bevel({ width: 0.45, segments: 2, angle: 40 }), g.mark(g.brand(M, -196, 6, -23.1, 62, { look: 'linha', model: 'MAC-10', cal: '.45 ACP', serial: 'FB-26-049' }), 'FB-26-049', -226, 6, 23.1, 30, { font: 'mono' }));
g.part('Ferrolho', [g.bar(shape([[-18, -11], [18, -11], [18, 19], [-18, 19]]).round(2), -192, -96, { b: 0.6 }).subtract(g.turn([[-145.6, 10.4], [-90, 10.4]], { seg: 48 }), g.box(-146, -108, -4, 30, 24, { z: 14 }), g.box(-200, -80, -30, -8, 13), g.turn([[-200, 4], [-164, 4]], { y: 12, z: -10, seg: 24 }))], aco);
g.part('Mola recuperadora', [g.turn([[-262, 1.8], [-150, 1.8]], { y: 12, z: -10, seg: 18 }), g.spring(-262, -166, 12, 3.4, 0.6, 24, -10)], g.steel('#9a9da0', 0.3));
g.part('Alavanca de armar', [g.turn([[0, 4], [5, 4], [6, 9], [8, 10], [15, 10], [17, 8.6]], { seg: 48 }).rotate(0, 0, 90).move(-112, 22, 0).subtract(g.box(-126, -98, 26.8, 48, 5.2)), g.box(-118, -106, 17, 27, 7, { r: 0.8 })], g.knurl(M, -130, -90, 10));
// caixa inferior com o punho e o alojamento do carregador
let inf = g.plate(shape([[-46, -14.4], [-47, -36], [-52, -40], [-128, -40], [-131, -44], [-131, -124], [-134, -128], [-176, -128], [-179, -124], [-179, -50], [-182, -44], [-200, -42], [-262, -40], [-267, -36], [-267, -14.4]]).round(1.6), 40, { b: 1.4, seg: 3 });
inf = inf.subtract(g.box(-173.4, -136.6, -140, 0, 25.6, { r: 1 }), g.box(-262, -50, -36, 0, 36, { r: 1 }), g.box(-120, -94, -50, -30, 10));
g.part('Caixa inferior', inf.bevel({ width: 0.5, segments: 2, angle: 46 }), M);
g.part('Placas do punho', g.both((s) => g.plate(shape([[-134, -54], [-134, -120], [-176, -120], [-176, -54]]).round(3), 2.2, { b: 0.8, z: s * 20.4 })), g.grip(g.furniture('Preto'), 'checker', [[-137, -57], [-173, -57], [-173, -117], [-137, -117]], { pitch: 2.4, depth: 0.5 }));
g.part('Guarda-mato', g.strip([[-62, -39], [-62, -60], [-66, -66], [-74, -68], [-120, -68], [-131, -66]], 3.2, 19, { smooth: 3, b: 0.9 }), M);
g.part('Gatilho', g.trigger(-108, -38, { h: 26, w: 9, curve: 5, d: 7 }), M);
g.part('Trava', [g.box(-94, -78, -43.6, -39, 12, { r: 1.4 }), cylinder(4, 3, { segments: 28, bevel: 0.5 }).rotate(90, 0, 0).move(-86, -28, 20.6), g.plate([[-92, -24], [-76, -24], [-74, -28], [-76, -32], [-92, -32]], 3, { r: 2, b: 0.8, z: -21.4 })], M);
const c = g.longMag({ x: -155, y: -10, len: 212, d: 34, w: 24, r: 2, ribs: [0.3, 0.7], rib: 0.7, ribw: 4, rows: [0.6, 0.97], foot: [2, 2], cal: '.45 ACP', look: g.metal('Oxidado') });
g.part('Retém do carregador', g.plate([[-178, -118], [-186, -118], [-188, -128], [-184, -134], [-177, -132]], 15, { r: 2, b: 1 }), M);
g.part('Miras', [g.plate([[-62, 23], [-60, 33], [-54, 33], [-52, 23]], 12, { r: 1, b: 0.8 }).subtract(g.box(-70, -44, 27, 40, 6)), g.plate([[-58, 23], [-57.6, 30], [-56.2, 30], [-55.8, 23]], 2, { b: 0.2 }), g.plate([[-256, 4], [-268, 4], [-270, 10], [-270, 32], [-267, 36], [-264, 36], [-264, 23], [-256, 23]], 22, { r: 1, b: 0.8 }).subtract(g.pin(0, 0, 1.8, 40).rotate(0, 90, 0).move(-266, 30, 0))], M);
g.part('Pinos', [g.pin(-54, -26, 4, 42, { b: 0.8 }), g.pin(-112, -27, 2, 40.8), g.pin(-206, -30, 2.4, 40.8)], aco);
// coronha de arame telescópica
g.part('Coronha', [g.both((s) => g.wire([[-250, -30, s * 11], [-300, -30, s * 11], [-500, -30, s * 11], [-520, -28, s * 11], [-528, -20, s * 12]], 3, { seg: 16 })), g.both((s) => g.wire([[-528, -22, s * 12], [-534, 4, s * 13], [-540, 12, s * 13], [-546, 4, s * 13], [-544, -40, s * 13], [-546, -92, s * 13], [-540, -100, s * 11], [-536, -100, 0]], 3, { seg: 16 })), g.pin(-538, 9, 2.6, 26)], M);
// tira de apoio da mão da frente
g.part('Tira de lona', g.strip([[-50, -20], [-40, -26], [-38, -60], [-42, -104], [-50, -112], [-58, -104], [-58, -60], [-54, -36]], 2.4, 24, { smooth: 6, b: 0.8 }), mat({ color: '#4a4a36', rough: 0.95 }).layer('canvas', { color: '#4a4a36' }));
g.longRig({
  capsula: { cal: '.45 ACP', x: -145.4, at: { x: -6, y: 4, z: 14 } },
  ferrolho: { n: ['Ferrolho'], x: -146, curso: 66 }, alavanca: { n: ['Alavanca de armar'], x: -112, y: 22 },
  gatilho: { n: ['Gatilho'], x: -108, y: -38 }, retem: { n: ['Retém do carregador'], x: -178, y: -119, press: { rz: 12 } }, seletor: { n: ['Trava'], x: -86, y: -41, stops: [{ x: 5 }, { x: 10 }], fire: { x: 5 }, auto: { x: 5 } },
  mag: c, eixos: [['eixo_mola', -262, 12, -10, ['Mola recuperadora']], ['eixo_cano', -146, 0, 0, ['Cano']], ['eixo_tira', -46, -22, 0, ['Tira de lona']], ['eixo_caixa', -54, -26, 0, ['Caixa superior', 'Miras', 'eixo_cano', 'eixo_mola']]],
  coronha: { n: ['Coronha'], x: -250, y: -30, fecha: { x: 196 }, nome: 'Recolher a coronha' }, boca: [0, 0], mira: [-266, 30], ejecao: [-138, 6, 24], mao: [-156, -86], mao2: [-48, -70], rate: 1100, auto: true, kick: 0.6,
  desmonta: [['eixo_carregador', { y: -260 }], ['eixo_caixa', { y: 90 }], ['eixo_ferrolho', { y: 40 }], ['eixo_alavanca', { y: 130 }]],
});
