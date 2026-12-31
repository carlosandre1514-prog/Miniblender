// Škorpion vz. 61, submetralhadora 7,65×17 mm de coronha de arame. 517 mm com a coronha aberta e 270 mm dobrada, cano de 115 mm, 20 tiros. Milímetros, x = 0 na boca, y = 0 no eixo do cano.
const g = gun('Škorpion vz. 61', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.4 });
const M = g.metal(), aco = g.steel('#8a8d90', 0.28), W = g.furniture(undefined, 1);
g.part('Cano', g.barrel([[-87, 9], [-62, 9], [-60, 7], [-18, 6.6], [-17, 6], [-2, 6], [0, 5.4]], 7.65, { crown: 0.9 }), M);
// caixa superior com o tubo do ferrolho e a janela de ejeção em cima
let sup = g.bar(shape([[-13.4, -8], [13.4, -8], [14, 4], [13, 14], [9, 18.6], [-9, 18.6], [-13, 14], [-14, 4]]).round(2), -258, -28, { b: 1 }).subtract(g.bar(shape([[-11.6, -20], [11.6, -20], [12.2, 4], [11.4, 13], [8, 16.8], [-8, 16.8], [-11.4, 13], [-12.2, 4]]).round(1.8), -256, -62), g.turn([[-70, 7.1], [-20, 7.1]], { seg: 40 }));
sup = sup.subtract(g.plate(shape([[-134, 9], [-134, 24], [-90, 24], [-90, 9]]).round(2), 15, { b: 0 }), g.both((s) => g.box(-160, -86, 3.2, 8.8, 5, { z: s * 14, r: 2 })));
g.part('Caixa superior', sup.bevel({ width: 0.4, segments: 2, angle: 36 }), M);
g.part('Ferrolho', g.bar(shape([[-10.6, -7], [10.6, -7], [11, 4], [10, 13], [-10, 13], [-11, 4]]).round(2.4), -204, -88, { b: 0.6 }).subtract(g.turn([[-91, 4.8], [-80, 4.8]], { seg: 28 }), g.box(-112, -84, -20, -4.6, 9), g.both((s) => g.turn([[-210, 2.9], [-120, 2.9]], { y: 6, z: s * 6, seg: 20 }))), aco);
g.part('Molas recuperadoras', g.both((s) => join([g.spring(-255, -124, 6, 2.6, 0.45, 30, s * 6), g.turn([[-255, 1], [-130, 1]], { y: 6, z: s * 6, seg: 14 })])), g.steel('#9a9da0', 0.3));
g.part('Botões de armar', g.both((s) => g.turn([[0, 3.4], [3, 3.4], [4, 6.2], [5, 6.8], [9, 6.8], [10, 6]], { seg: 40 }).rotate(0, s > 0 ? -90 : 90, 0).move(-100, 6, s * 11)), g.knurl(M, -300, 0, 6));
// caixa inferior com o alojamento do carregador
let inf = g.plate(shape([[-34, -7.4], [-36, -20], [-44, -24], [-74, -26], [-78, -46], [-84, -50], [-112, -52], [-117, -46], [-117, -30], [-150, -31], [-186, -33], [-196, -40], [-220, -40], [-232, -30], [-254, -24], [-260, -16], [-260, -7.4]]).round(2.4), 25, { b: 1.8, seg: 3 });
inf = inf.subtract(g.plate([[-83.4, 0], [-86, -70], [-113, -70], [-113, 0]], 17.4, { b: 0 }), g.box(-256, -40, -20, 0, 19, { r: 0.8 }), g.both((s) => g.box(-108, -86, -42, -24, 1.4, { z: s * 12.6, r: 3 })), g.box(-164, -138, -40, -10, 7.6));
g.part('Caixa inferior', inf.bevel({ width: 0.4, segments: 2, angle: 46 }), g.mark(g.brand(M, -196, -15, -12.6, 40, { look: 'linha', model: 'vz. 61', cal: '7.65', serial: 'FB-26-055' }), 'FB-26-055', -172, -15, 12.6, 22, { font: 'mono' }));
g.part('Guarda-mato', g.strip([[-117, -46], [-124, -56], [-136, -61], [-160, -60], [-176, -54], [-190, -42]], 3, 11, { smooth: 7, b: 1 }), M);
g.part('Gatilho', g.trigger(-150, -30, { h: 23, w: 7, curve: 6, d: 6 }), M);
const c = g.longMag({ x: -98.4, y: -10, len: 126, d: 25.6, w: 16.4, lean: 2, straight: 34, radius: 260, r: 2.4, ribs: [0.5], rib: 0.7, ribw: 5, rows: [0.4, 0.96], foot: [2, 1.6], cal: '7.65x17', folga: 1.2 });
g.part('Retém do carregador', cylinder(4.4, 4, { segments: 32, bevel: 0.7 }).rotate(90, 0, 0).move(-124, -20, -13), g.knurl(M, -130, -118, 2));
g.part('Punho', g.post([[-122, -246, -207, 26, 3], [-118, -247, -205, 28, 2.7], [-92, -238, -198, 30, 2.5], [-64, -229, -191, 29, 2.5], [-44, -227, -188, 27, 2.7], [-36, -230, -188, 25, 3.2]], { cap: [3, 1.4], steps: 7 }), g.grip(W, 'bars', [[-226, -48], [-192, -48], [-208, -114], [-242, -114]], { pitch: 4.4, depth: 0.6, border: false, angle: 16 }));
g.part('Parafuso do punho', g.turn([[-125, 5], [-122, 6], [-120, 6]], { seg: 32 }).rotate(0, 0, 90).move(-226, 0, 0), M);
g.part('Seletor', [cylinder(5.6, 3, { segments: 32, bevel: 0.6 }).rotate(90, 0, 0).move(-200, -25, -13.6), g.plate([[-198, -21.6], [-180, -22.4], [-178, -25], [-180, -27.6], [-198, -28.4]], 3, { r: 1.4, b: 0.8, z: -15 })], M);
g.part('Miras', [g.both((s) => g.plate([[-56, 17], [-54, 31.4], [-47, 31.4], [-45, 17]], 2.2, { r: 1.4, b: 0.4, z: s * 6.4 })), g.box(-58, -43, 16.6, 20, 15, { r: 0.8 }), g.turn([[0, 1.4], [11, 1.2]], { seg: 16 }).rotate(0, 0, 90).move(-50, 18, 0), g.box(-246, -226, 16.6, 21, 15, { r: 0.8 }), g.plate([[-240, 20], [-240, 29], [-237, 29], [-237, 20]], 13, { r: 0.8, b: 0.4 }).subtract(g.box(-250, -230, 25.6, 34, 2.4))], M);
g.part('Pinos', [g.pin(-42, -14, 3, 26.6, { b: 0.7 }), g.pin(-250, -13, 3, 26.6, { b: 0.7 }), g.pin(-154, -26, 1.8, 25.6), g.pin(-176, -27, 1.8, 25.6)], aco);
// coronha de arame, que dobra por cima
g.part('Base da coronha', g.both((s) => cylinder(8, 4, { segments: 40, bevel: 0.8 }).rotate(90, 0, 0).move(-250, 3, s * 15.6)), M);
g.part('Coronha', [g.both((s) => g.wire([[-250, 3, s * 17], [-262, 3, s * 17], [-300, 2, s * 17], [-470, -6, s * 17], [-500, -8, s * 17], [-512, -10, s * 17]], 3, { seg: 16 })), g.pin(-512, -10, 3, 37)], M);
g.part('Apoio do ombro', [g.both((s) => g.wire([[-512, -10, s * 13], [-515, -24, s * 13], [-514, -60, s * 13], [-514, -76, s * 11]], 2.8, { seg: 14 })), g.pin(-514, -76, 2.8, 26), g.pin(-512, -10, 4, 30, { b: 0.6 }), g.strip([[-509, -12], [-512, -24], [-512, -60], [-511, -76]], 2.2, 30, { smooth: 5, b: 0.8 })], M);
g.longRig({
  capsula: { cal: '7.65x17', x: -87.6, at: { x: -16, y: 12, z: 0 }, sai: [-0.3, 2.8, 0.4] },
  ferrolho: { n: ['Ferrolho', 'Botões de armar'], x: -88, curso: 46, lock: true, com: { eixo_mola: { x: 0 } } },
  gatilho: { n: ['Gatilho'], x: -150, y: -30 }, retem: { n: ['Retém do carregador'], x: -124, y: -20, z: -13, press: { z: 1.6 } }, seletor: { n: ['Seletor'], x: -200, y: -25, z: -13, stops: [{ rz: 70 }, { rz: 170 }], fire: { rz: 70 }, auto: { rz: 170 } },
  mag: c, eixos: [['eixo_mola', -255, 6, 0, ['Molas recuperadoras']], ['eixo_apoio', -512, -10, 0, ['Apoio do ombro']], ['eixo_caixa', -42, -14, 0, ['Caixa superior', 'Cano', 'Miras']]], boca: [0, 0], mira: [-238, 29], ejecao: [-112, 18, 0], mao: [-216, -80], mao2: [-98, -72], rate: 850, auto: true, kick: 0.35,
  desmonta: [['eixo_carregador', { y: -160 }], ['eixo_caixa', { rz: -46 }], ['eixo_ferrolho', { y: 60, x: 0 }], ['eixo_mola', { y: 90 }]],
});
g.joint('eixo_coronha', -250, 3, 0, ['Coronha', 'eixo_apoio']);
g.anim('Dobrar a coronha', { seconds: 2.4, cues: [[0.1, 'clique'], [0.8, 'clique'], [2.2, 'clique']] }, { eixo_coronha: [[0, { rz: 0 }], [0.75, { rz: -182 }], [1.5, { rz: -182 }], [2.2, { rz: 0 }]], eixo_apoio: [[0.2, { rz: 0 }], [0.8, { rz: 180 }], [1.45, { rz: 180 }], [2, { rz: 0 }]] });
