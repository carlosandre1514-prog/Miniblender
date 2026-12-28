// Rascunho, pistola automática 7,65: 7,65×17 mm. 517 mm com a coronha aberta (270 mm fechada), cano de 115 mm. x = 0 na boca.
const g = gun('Rascunho, pistola automática 7,65', { finish: 'Oxidado', stock: 'Faia', wear: 0.35, stockColor: '#8a4a22' });
const M = g.metal(), aco = g.steel('#8a8d90', 0.28), W = g.furniture(undefined, 1);
g.part('Cano', g.barrel([[-60, 7], [-18, 6.6], [-17, 6], [-2, 6], [0, 5.4]], 7.65), M);
// caixa superior com o tubo do ferrolho e a janela de ejeção em cima
let sup = g.bar(shape([[-13.4, -8], [13.4, -8], [14, 4], [13, 14], [9, 18.6], [-9, 18.6], [-13, 14], [-14, 4]]).round(2), -258, -28, { b: 1 });
sup = sup.subtract(g.plate([[-150, 9], [-150, 24], [-104, 24], [-104, 9]], 15, { r: 2, b: 0 }), g.both((s) => g.box(-196, -86, 3.4, 8.6, 5, { z: s * 14, r: 2 })), g.turn([[-34, 9.4], [-20, 9.4]], { seg: 40 }));
g.part('Caixa superior', sup.bevel({ width: 0.4, segments: 2, angle: 36 }), M);
g.part('Ferrolho', g.bar(shape([[-10, -6], [10, -6], [10, 13], [-10, 13]]).round(3), -240, -96), aco);
g.part('Botões de armar', g.both((s) => g.turn([[0, 3.4], [3, 3.4], [4, 6.2], [5, 6.8], [9, 6.8], [10, 6]], { seg: 40 }).rotate(0, s > 0 ? -90 : 90, 0).move(-100, 6, s * 11)), g.knurl(M, -300, 0, 6));
// caixa inferior com o alojamento do carregador
let inf = g.plate(shape([[-34, -7.4], [-36, -20], [-44, -24], [-74, -26], [-78, -46], [-84, -50], [-112, -52], [-117, -46], [-117, -30], [-150, -31], [-186, -33], [-196, -40], [-220, -40], [-232, -30], [-254, -24], [-260, -16], [-260, -7.4]]).round(2.4), 25, { b: 1.8, seg: 3 });
inf = inf.subtract(g.plate([[-82, -20], [-86, -70], [-112, -70], [-108, -20]], 17, { b: 0 }), g.both((s) => g.box(-108, -86, -42, -24, 1.4, { z: s * 12.6, r: 3 })), g.box(-160, -138, -36, -22, 6.4));
g.part('Caixa inferior', inf.bevel({ width: 0.4, segments: 2, angle: 46 }), g.mark(g.mark(M, 'FB   7,65', -206, -15, -12.6, 30, { font: 'sans' }), 'E 1744', -172, -15, 12.6, 16, { font: 'mono' }));
g.part('Guarda-mato', g.strip([[-117, -46], [-124, -56], [-136, -61], [-160, -60], [-176, -54], [-190, -42]], 3, 11, { smooth: 7, b: 1 }), M);
g.part('Gatilho', g.trigger(-150, -30, { h: 23, w: 7, curve: 6, d: 6 }), M);
const c = g.mag({ x: -97.4, y: -34, len: 102, d: 26, w: 16.4, lean: 3, radius: 260, ribs: [0.5], rib: 0.7, ribw: 5, r: 2.4, foot: [2, 1.6] });
g.part('Carregador', [c.body, c.foot], M);
g.part('Retém do carregador', cylinder(4.4, 4, { segments: 32, bevel: 0.7 }).rotate(90, 0, 0).move(-124, -20, -13), g.knurl(M, -130, -118, 2));
g.part('Punho', g.post([[-122, -246, -207, 26, 3], [-118, -247, -205, 28, 2.7], [-92, -238, -198, 30, 2.5], [-64, -229, -191, 29, 2.5], [-44, -227, -188, 27, 2.7], [-36, -230, -188, 25, 3.2]], { cap: [3, 1.4], steps: 7 }), g.grip(W, 'bars', [[-226, -48], [-192, -48], [-208, -114], [-242, -114]], { pitch: 4.4, depth: 0.6, border: false, angle: 16 }));
g.part('Parafuso do punho', g.turn([[-125, 5], [-122, 6], [-120, 6]], { seg: 32 }).rotate(0, 0, 90).move(-226, 0, 0), M);
g.part('Seletor', [cylinder(5.6, 3, { segments: 32, bevel: 0.6 }).rotate(90, 0, 0).move(-200, -25, -13.6), g.plate([[-198, -21.6], [-180, -22.4], [-178, -25], [-180, -27.6], [-198, -28.4]], 3, { r: 1.4, b: 0.8, z: -15 })], M);
g.part('Miras', [g.both((s) => g.plate([[-56, 17], [-54, 28], [-47, 28], [-45, 17]], 2.2, { r: 1.4, b: 0.4, z: s * 6.4 })), g.box(-58, -43, 16.6, 20, 15, { r: 0.8 }), g.turn([[0, 1.4], [8, 1.2]], { seg: 16 }).rotate(0, 0, 90).move(-50, 18, 0), g.box(-246, -226, 16.6, 21, 15, { r: 0.8 }), g.plate([[-240, 20], [-240, 29], [-237, 29], [-237, 20]], 13, { r: 0.8, b: 0.4 }).subtract(g.box(-250, -230, 25.6, 34, 2.4))], M);
g.part('Pinos', [g.pin(-42, -14, 3, 26.6, { b: 0.7 }), g.pin(-250, -13, 3, 26.6, { b: 0.7 }), g.pin(-154, -26, 1.8, 25.6), g.pin(-176, -27, 1.8, 25.6)], aco);
// coronha de arame, que dobra por cima
g.part('Base da coronha', g.both((s) => cylinder(8, 4, { segments: 40, bevel: 0.8 }).rotate(90, 0, 0).move(-250, 3, s * 15.6)), M);
g.part('Coronha', [g.both((s) => g.wire([[-250, 3, s * 17], [-262, 3, s * 17], [-300, 2, s * 17], [-470, -6, s * 17], [-500, -8, s * 17], [-512, -12, s * 17], [-515, -24, s * 17], [-514, -60, s * 16], [-514, -74, s * 13]], 3, { seg: 16 })), g.pin(-514, -76, 3, 28), g.strip([[-508, -10], [-512, -22], [-512, -60], [-508, -74]], 2.2, 34, { smooth: 5, b: 0.8 })], M);
