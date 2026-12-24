// Ingram MAC-10 (1970), .45 ACP. 548 mm com a coronha aberta (269 mm sem ela), cano de 146 mm. x = 0 na boca.
const g = gun('Ingram MAC-10', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.5 });
const M = g.metal(), aco = g.steel('#6d7174', 0.32);
// cano com a rosca grossa do silenciador
const rosca = [[-46, 11]];
for (let i = 0; i < 7; i++) rosca.push([-40 + i * 4.2, 9.8], [-38.8 + i * 4.2, 11.2], [-37.4 + i * 4.2, 11.2], [-36.2 + i * 4.2, 9.8]);
g.part('Cano', g.barrel([[-90, 11], ...rosca, [-8, 9.4], [-2, 9.4], [0, 8.4]], 11.43), M);
// caixa superior de chapa: tampo reto com a fresta da alavanca
let sup = g.bar(shape([[-23, -14], [23, -14], [23, 21], [20, 24], [-20, 24], [-23, 21]]).round(1.2), -266, -44, { b: 0.7 });
sup = sup.subtract(g.plate([[-168, -3], [-108, -3], [-108, 15], [-168, 15]], 16, { r: 3, b: 0, z: 23 }), g.plate([[-214, 16], [-88, 16], [-88, 30], [-214, 30]], 8.4, { r: 3, b: 0 }));
g.part('Caixa superior', sup.bevel({ width: 0.5, segments: 2, angle: 40 }), g.mark(g.mark(M, 'INGRAM  M10  CAL .45 AUTO', -196, 6, 23.1, 56, { font: 'sans' }), 'MILITARY ARMAMENT CORP.  POWDER SPRINGS, GA. U.S.A.', -156, 8, -23.1, 104, { font: 'sans' }));
g.part('Ferrolho', [g.bar(shape([[-18, -11], [18, -11], [18, 19], [-18, 19]]).round(2), -236, -96), g.box(-150, -128, 0, 8, 5, { z: 17.6, r: 1 })], aco);
g.part('Alavanca de armar', [g.turn([[0, 4], [5, 4], [6, 9], [8, 10], [15, 10], [17, 8.6]], { seg: 48 }).rotate(0, 0, 90).move(-112, 22, 0).subtract(g.box(-126, -98, 32, 48, 4.6))], g.knurl(M, -130, -90, 10));
// caixa inferior com o punho e o alojamento do carregador
let inf = g.plate(shape([[-46, -14.4], [-47, -36], [-52, -40], [-128, -40], [-131, -44], [-131, -124], [-134, -128], [-176, -128], [-179, -124], [-179, -50], [-182, -44], [-200, -42], [-262, -40], [-267, -36], [-267, -14.4]]).round(1.6), 40, { b: 1.4, seg: 3 });
inf = inf.subtract(g.plate([[-137, -60], [-137, -140], [-173, -140], [-173, -60]], 26, { b: 0 }), g.both((s) => g.box(-131, -100, -200, -39, 9, { z: s * 21 })), g.box(-118, -94, -44, -30, 10));
g.part('Caixa inferior', inf.bevel({ width: 0.5, segments: 2, angle: 46 }), M);
g.part('Placas do punho', g.both((s) => g.plate(shape([[-134, -54], [-134, -120], [-176, -120], [-176, -54]]).round(3), 2.2, { b: 0.8, z: s * 20.4 })), g.grip(g.furniture('Preto'), 'checker', [[-137, -57], [-173, -57], [-173, -117], [-137, -117]], { pitch: 2.4, depth: 0.5 }));
g.part('Guarda-mato', g.strip([[-62, -39], [-62, -60], [-66, -66], [-74, -68], [-120, -68], [-131, -66]], 3.2, 19, { smooth: 3, b: 0.9 }), M);
g.part('Gatilho', g.trigger(-108, -38, { h: 26, w: 9, curve: 5, d: 7 }), M);
g.part('Trava', [g.box(-94, -78, -43.6, -39, 12, { r: 1.4 }), cylinder(4, 3, { segments: 28, bevel: 0.5 }).rotate(90, 0, 0).move(-86, -28, 20.6), g.plate([[-92, -24], [-76, -24], [-74, -28], [-76, -32], [-92, -32]], 3, { r: 2, b: 0.8, z: -21.4 })], M);
const c = g.mag({ x: -155, y: -100, len: 118, d: 34, w: 24, lean: 0, r: 2, ribs: [0.3, 0.7], rib: 0.7, ribw: 4, foot: [2, 2] });
g.part('Carregador', [c.body, c.foot], g.metal('Oxidado'));
g.part('Retém do carregador', g.plate([[-178, -118], [-186, -118], [-188, -128], [-184, -134], [-177, -132]], 15, { r: 2, b: 1 }), M);
g.part('Miras', [g.plate([[-62, 23], [-60, 33], [-54, 33], [-52, 23]], 12, { r: 1, b: 0.8 }).subtract(g.box(-70, -44, 27, 40, 6)), g.plate([[-58, 23], [-57.6, 31], [-56.2, 31], [-55.8, 23]], 2, { b: 0.2 }), g.plate([[-256, 4], [-268, 4], [-270, 10], [-270, 32], [-267, 36], [-264, 36], [-264, 23], [-256, 23]], 22, { r: 1, b: 0.8 }).subtract(g.pin(0, 0, 1.6, 40).rotate(0, 90, 0).move(-266, 30, 0))], M);
g.part('Pinos', [g.pin(-54, -26, 4, 42, { b: 0.8 }), g.pin(-112, -27, 2, 40.8), g.pin(-206, -30, 2.4, 40.8)], aco);
// coronha de arame telescópica
g.part('Coronha', [g.both((s) => g.wire([[-250, -30, s * 11], [-300, -30, s * 11], [-500, -30, s * 11], [-520, -28, s * 11], [-528, -20, s * 12]], 3, { seg: 16 })), g.both((s) => g.wire([[-528, -22, s * 12], [-534, 4, s * 13], [-540, 12, s * 13], [-546, 4, s * 13], [-544, -40, s * 13], [-546, -92, s * 13], [-540, -100, s * 11], [-536, -100, 0]], 3, { seg: 16 })), g.pin(-538, 9, 2.6, 26)], M);
// tira de apoio da mão da frente
g.part('Tira de lona', g.strip([[-50, -20], [-40, -26], [-38, -60], [-42, -104], [-50, -112], [-58, -104], [-58, -60], [-54, -36]], 2.4, 24, { smooth: 6, b: 0.8 }), mat({ color: '#4a4a36', rough: 0.95 }).layer('canvas', { color: '#4a4a36' }));
