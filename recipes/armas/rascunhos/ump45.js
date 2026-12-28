// Rascunho, submetralhadora .45: .45 ACP. 690 mm com a coronha aberta, cano de 200 mm. x = 0 na boca.
const g = gun('Rascunho, submetralhadora .45', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.25 });
const M = g.metal(), P = g.furniture(), aco = g.steel('#6d7174', 0.32), preto = g.furniture('Preto');
g.part('Cano', [g.barrel([[-180, 10], [-34, 9.4], [-2, 9.4], [0, 8.6]], 11.43), ...[90, 210, 330].map((a) => g.box(-24, -15, 8, 12.4, 6.4, { r: 0.8 }).rotate(a, 0, 0))], M);
// caixa de polímero em seção de caixa, com o topo reto
const sec = shape([[-17, -20], [17, -20], [18.6, -8], [18.6, 14], [14, 30], [9, 36], [-9, 36], [-14, 30], [-18.6, 14], [-18.6, -8]]).round(2.6);
let cx = g.bar(sec, -404, -32, { b: 1.6 });
cx = cx.subtract(g.bar(circle(12.4, 40), -60, 0), g.plate([[-252, 1], [-196, 1], [-196, 20], [-248, 20], [-252, 16]], 20, { r: 2, b: 0, z: 18 }), g.box(-176, -62, 15, 23, 12, { z: -20, r: 3 }), g.both((s) => g.plate(shape([[-46, -10], [-142, -10], [-142, 6], [-46, 6]]).round(4), 2, { b: 0.6, z: s * 19 })), g.both((s) => g.plate(shape([[-268, -14], [-392, -14], [-392, 4], [-268, 4]]).round(4), 2, { b: 0.6, z: s * 19 })), g.both((s) => g.cuts(7, -132, -56, -8, 4, s * 17.8, { w: 4, d: 1, round: true })));
g.part('Caixa', cx.bevel({ width: 0.5, segments: 2, angle: 42 }), g.mark(g.mark(P, 'FERRABRÁS  .45', -300, 12, -17.8, 40, { font: 'sans' }), '162 - 004813', -330, -8, 17.6, 28, { font: 'mono' }));
g.part('Ferrolho', [g.turn([[-256, 13.6], [-190, 13.6]], { y: 8, seg: 48 }), g.box(-250, -226, 7, 15, 6, { z: 12.4, r: 1 })], aco);
g.part('Manopla de armar', [g.turn([[0, 4], [3, 4.8], [22, 5.8], [25, 5]], { seg: 32 }).rotate(0, 90, 0).rotate(-14, 0, 0).move(-84, 19, -14)], preto);
g.part('Guarda-mão inferior', g.body([[-146, -8, -30, 37, 4, 3], [-140, -8, -32, 38, 4, 3], [-70, -8, -30, 37, 4, 3], [-40, -8, -22, 33, 3.4, 2.8]], { cap: [1, 3], steps: 5 }).subtract(g.both((s) => g.cuts(6, -128, -62, -26, -12, s * 18.6, { w: 4, d: 1.1, round: true }))), P);
g.part('Trilho superior', g.rail(-344, -196, 35.4, { side: 'up', base: 4 }), M);
// miras
g.part('Maça de mira', [g.turn([[-62, 11.6], [-61, 12.2], [-46, 12.2], [-45, 11.6]], { y: 50, seg: 56 }).subtract(g.turn([[-70, 9.6], [-40, 9.6]], { y: 50, seg: 48 })), g.plate([[-70, 34], [-64, 42], [-44, 42], [-38, 34]], 15, { r: 1.4, b: 1.2 }), g.plate([[-55, 40], [-54, 50], [-52.6, 50], [-51, 40]], 2.2, { b: 0.2 })], P);
g.part('Alça de mira', [g.plate([[-356, 34], [-360, 42], [-388, 44], [-396, 34]], 20, { r: 1.6, b: 1.4 }), g.plate([[-372, 42], [-374, 58], [-381, 58], [-383, 42]], 16, { r: 1.6, b: 1 }).subtract(g.pin(0, 0, 2, 30).rotate(0, 90, 0).move(-376, 51, 0), g.box(-390, -366, 55, 64, 5))], M);
// alojamento e carregador reto com a fresta de contagem
let poco = g.plate([[-146, -18], [-148, -66], [-152, -72], [-206, -76], [-210, -70], [-208, -18]], 33, { r: 2, b: 2.4, seg: 3 });
poco = poco.subtract(g.plate([[-154, -10], [-157, -100], [-203, -100], [-200, -10]], 27, { b: 0 }), g.both((s) => g.plate(shape([[-158, -26], [-160, -60], [-196, -62], [-194, -26]]).round(4), 2, { b: 0.6, z: s * 16.8 })));
g.part('Alojamento do carregador', poco.bevel({ width: 0.4, segments: 1, angle: 46 }), P);
const c = g.mag({ x: -178.6, y: -30, len: 196, d: 43, w: 26, lean: 2.2, r: 3, foot: [3, 3] });
g.part('Carregador', [c.body.subtract(g.both((s) => g.plate(shape([[-172, -92], [-174, -204], [-180, -204], [-178, -92]]).round(2.6), 3, { b: 0, z: s * 12.8 }))), c.foot], preto);
g.part('Cartuchos', Array.from({ length: 9 }, (_, i) => g.turn([[-14, 5.9], [8, 5.9]], { seg: 20 }).move(-176 - i * 0.44, -98 - i * 12.2, 0)), g.brass());
g.part('Retém do carregador', [g.plate([[-210, -40], [-216, -40], [-222, -70], [-218, -76], [-212, -72]], 17, { r: 2, b: 1 })], preto);
// punho e guarda-mato
let pun = g.plate([[-210, -18], [-212, -30], [-222, -34], [-296, -36], [-302, -46], [-322, -116], [-330, -126], [-374, -121], [-373, -111], [-356, -68], [-350, -48], [-358, -34], [-400, -26], [-404, -18]], 32, { r: 2.4, b: 3.6, seg: 4 });
pun = pun.union(g.plate(shape([[-226, -32], [-232, -50], [-240, -66], [-250, -72], [-288, -72], [-300, -66], [-314, -62], [-308, -34]]).round(3).subtract(shape([[-236, -36], [-240, -52], [-246, -63], [-253, -67], [-286, -67], [-296, -60], [-299, -36]]).round(4)), 17, { b: 2.4, seg: 3 }));
g.part('Punho', pun.subtract(g.box(-294, -250, -40, -28, 8)).bevel({ width: 0.4, segments: 2, angle: 50 }), g.mark(g.grip(P, 'stipple', [[-354, -56], [-310, -56], [-326, -114], [-370, -110]], { pitch: 1.9, depth: 0.45 }), 'S  1  F', -330, -30, 16, 12, { fill: '#e8e8e2', depth: 0 }));
g.part('Seletor', g.both((s) => join([cylinder(6.2, 4, { segments: 36, bevel: 0.8 }).rotate(90, 0, 0).move(-326, -22, s * 16.8), g.plate([[-324, -18.6], [-304, -19], [-301, -22], [-304, -25], [-324, -25.4]], 3.4, { r: 1.6, b: 1, z: s * 18 })])), preto);
g.part('Gatilho', g.trigger(-268, -33, { h: 28, w: 9, curve: 7, d: 7.6 }), preto);
g.part('Pinos', [g.pin(-218, -24, 3, 34.4, { b: 0.8 }), g.pin(-394, -14, 3.4, 36.6, { b: 0.8 }), g.pin(-280, -26, 1.8, 32.6)], aco);
// coronha vazada dobrável
g.part('Dobradiça', [g.plate([[-403, 30], [-403, -24], [-414, -26], [-420, -18], [-420, 24], [-414, 32]], 33, { r: 3, b: 2.4, seg: 3 }), g.turn([[-28, 6], [-27, 7], [27, 7], [28, 6]], { seg: 40 }).rotate(0, 0, 90).move(-418, 2, 15)], P);
let cor = shape([[-416, 30], [-440, 30], [-664, 24], [-686, 20], [-690, 0], [-688, -92], [-680, -100], [-664, -98], [-654, -84], [-560, -42], [-470, -22], [-416, -18]]).round(5);
cor = cor.subtract(shape([[-440, 16], [-640, 11], [-660, 6], [-664, -66], [-654, -72], [-560, -28], [-470, -8], [-440, -6]]).round(6));
g.part('Coronha', g.plate(cor, 17, { b: 3.4, seg: 4 }), P);
g.part('Soleira', g.plate([[-684, 24], [-692, 20], [-695, -20], [-694, -86], [-688, -102], [-682, -98], [-684, -40]], 31, { r: 3, b: 4, seg: 4 }), g.grip(g.rubber('#1b1c1d'), 'bars', [[-698, 18], [-687, 18], [-687, -96], [-698, -96]], { pitch: 4.4, depth: 0.8, border: false }));
g.part('Apoio do rosto', g.body([[-640, 27, 14, 20, 2.6], [-630, 31, 12, 24, 2.6], [-500, 34, 14, 24, 2.6], [-486, 31, 16, 20, 2.6]], { cap: [2, 2], steps: 5 }), P);
