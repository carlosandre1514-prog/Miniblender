// AKM (1959), 7,62×39 mm. 880 mm de ponta a ponta, cano de 415 mm. x = 0 na frente da caixa.
const g = gun('AKM', { finish: 'Oxidado', stock: 'Laminado', wear: 0.4 });
const aco = g.steel();
// caixa em chapa estampada de 1 mm, com o rebaixo em cima do carregador
let caixa = g.plate([[-262, -29], [-252, -33], [-4, -33], [0, -30], [0, 10], [-262, 10]], 31, { r: 1.5, b: 1.6, seg: 3 });
caixa = caixa.subtract(g.box(-92, -6, -4, 20, 12, { z: 14 }), g.both((s) => g.plate([[-96, -19], [-44, -19], [-41, -10], [-99, -10]], 1.8, { r: 4, b: 0, z: 15.6 * s })));
g.part('Caixa', caixa.bevel({ width: 0.5, segments: 2, angle: 40 }), g.mark(g.mark(g.metal(), 'АВ', -152, 0, 15.5, 4.2, { font: 'sans' }), 'ОД', -152, -10, 15.5, 4.2, { font: 'sans' }));
// tampa com seis nervuras
const arco = (k) => shape([[-15 - k, 9], [-15 - k, 20], [-12 - k, 27 + k * 0.5], [-6, 30.5 + k], [6, 30.5 + k], [12 + k, 27 + k * 0.5], [15 + k, 20], [15 + k, 9]]).round(3);
let tampa = g.bar(arco(0), -254, -4);
for (let i = 0; i < 6; i++) tampa = tampa.union(g.bar(arco(1.2), -226 + i * 23, -219 + i * 23, { b: 0.9 }));
tampa = tampa.union(g.bar(arco(0.9), -15, -7, { b: 0.7 })).subtract(g.plate([[-98, 5], [-3, 5], [-3, 21], [-88, 21]], 20, { b: 0, z: 14 }), g.box(-260, -245, 15, 24, 9));
g.part('Tampa', tampa.bevel({ width: 0.6, segments: 2, angle: 38 }), g.metal());
g.part('Botão da mola', [g.box(-259, -244, 15.6, 23.4, 8.4, { r: 1.6 })], aco);
// transportador do ferrolho e alavanca de armar
g.part('Transportador do ferrolho', [g.bar(circle(11.5, 40), -94, -8, { y: 12 }), g.box(-60, -12, -4, 8, 23, { r: 1.5 }), g.wire([[-36, 11, 9], [-36, 10, 22], [-34, 12, 32], [-28, 19, 40], [-27, 21, 41]], 4.2, { seg: 20 })], aco);
// alavanca seletora comprida, com a dobra de apoio do dedo
let sel = g.plate([[-206, -9], [-192, -3], [-110, 2], [-92, 2], [-89, 6], [-93, 11.5], [-192, 11], [-207, 5]], 1.6, { r: 2, b: 0.4, z: 17 });
g.part('Seletor', [sel, g.pin(-197, 1, 6, 35.6, { dome: true }), g.plate([[-100, 1], [-90, 1], [-90, 4.2], [-100, 4.2]], 6, { r: 1, b: 0.6, z: 19 })], g.metal());
// rebites do munhão, do punho e do guarda-mato
g.part('Rebites', [...[[-10, -22], [-26, -24], [-12, 3], [-240, -20], [-252, 0], [-236, 2]].map(([x, y]) => g.pin(x, y, 3, 33, { dome: true })), ...[[-146, -9], [-167, -6]].map(([x, y]) => g.pin(x, y, 2.6, 32.4, { hole: 1 })), ...[[-112, -26], [-122, -26]].map(([x, y]) => g.pin(x, y, 2.4, 32.6, { dome: true }))], aco);
// cano, bloco da alça, bloco de gases e bloco da massa
g.part('Cano', g.barrel([[-2, 12.5], [28, 12.5], [30, 9.2], [128, 9.2], [130, 7.6], [366, 7.6], [368, 7]], 7.62), g.metal());
g.part('Bloco da alça', g.plate([[0, -10], [42, -10], [48, -6], [50, 14], [57, 17], [57, 27], [44, 29], [30, 25], [0, 27]], 24, { r: 1.5, b: 2.2, seg: 3 }).subtract(g.box(-5, 40, 23, 40, 13)), g.metal());
g.part('Alça de mira', [g.plate([[55, 26], [48, 30], [-10, 33], [-16, 33], [-16, 28.4], [44, 24.5]], 12, { b: 0.5 }), g.box(-17, -12.5, 31, 38, 15, { r: 0.6 }).subtract(g.box(-20, -10, 35.6, 45, 2)), g.box(4, 17, 25.8, 34.6, 19, { r: 1.2 })], g.metal());
g.part('Tubo de gases', g.turn([[50, 9.2], [200, 9.2]], { y: 20, seg: 40 }), g.metal());
g.part('Bloco de gases', [g.turn([[194, 10.2], [196, 11], [231, 11], [233, 9.6]], { y: 20, seg: 40 }), g.turn([[200, 11], [201, 11.6], [229, 11.6], [230, 11]]), g.plate([[202, 0], [206, 18], [226, 18], [220, 0]], 12, { b: 1.4 }), g.wire([[212, -11, 0], [207, -20, 0], [214, -26, 0], [226, -22, 0], [225, -12, 0]], 1.8)], g.metal());
g.part('Bloco da massa', [g.turn([[320, 10.6], [321, 11.4], [357, 11.4], [358, 10.6]]), g.plate([[324, 6], [330, 25], [336, 30], [346, 30], [351, 25], [355, 6]], 11, { r: 2, b: 1.6 }), g.both((s) => g.plate([[331, 24], [330, 40], [335, 47], [344, 47], [349, 40], [348, 24]], 2.8, { r: 3, b: 0.8, z: s * 7.2 })), g.box(331, 348, 24, 31, 17, { r: 1.5 }), g.box(345, 356, -17, -10, 7, { r: 1 })], g.metal());
g.part('Massa de mira', [g.turn([[0, 1.25], [14, 1.25]], { seg: 20 }).rotate(0, 0, 90).move(339.5, 28, 0)], aco);
g.part('Vareta', [g.turn([[52, 2.6], [366, 2.6], [367, 3.6], [377, 3.6], [378, 2.8]], { y: -14, seg: 20 })], aco);
// freio de boca inclinado, marca do AKM: em cima mais curto, embaixo uma colher
g.part('Freio de boca', g.turn([[361, 10.2], [362, 11], [391, 11], [392, 10.4]], { bore: 5.6 }).subtract(g.box(-40, 40, 0, 40, 40).rotate(0, 0, -38).move(383, 0, 0)).bevel({ width: 0.4, segments: 2, angle: 40 }), g.metal());
// madeira: guarda-mão, telha e coronha
const gm = g.body([[0.5, -2, -31, 34, 2.8], [16, -2, -33, 38, 2.8], [44, -2, -35, 43, 2.8], [96, -2, -35, 43, 2.8], [124, -3, -32, 37, 2.8], [146, -4, -27, 32, 2.8]], { cap: [0, 1] });
g.part('Guarda-mão', gm.subtract(g.both((s) => g.body([[30, -8, -17, 9, 2], [42, -5, -20, 11, 2], [84, -5, -20, 11, 2], [98, -8, -17, 9, 2]], { z: s * 23.6, seg: 20 }))), g.furniture());
g.part('Telha', g.body([[58, 34, 8, 31, 2.6], [68, 36, 8, 34, 2.6], [122, 35, 8, 33, 2.6], [143, 32, 9, 30, 2.6]], { cap: [1.5, 1.5] }).subtract(...[80, 98, 116].map((x) => g.box(x, x + 9, 31.5, 42, 9))), g.furniture());
g.part('Anel do guarda-mão', [g.body([[145, -2, -28.5, 34, 3], [153, -2, -28.5, 34, 3]], { linear: true }), g.turn([[145, 11], [153, 11]]), g.box(147, 152, -32, -26, 14, { r: 1 })], g.metal());
g.part('Coronha', g.body([[-484, -12, -132, 35, 3.4], [-478, -11, -131, 37, 3.2], [-420, -8, -108, 36, 3], [-340, -3, -72, 34, 2.8], [-296, 2, -42, 32, 2.8], [-262, 8, -29, 30, 3.2]], { cap: [2, 0], steps: 8 }), g.furniture());
g.part('Chapa da soleira', [g.body([[-489, -13, -131, 34, 3.4], [-483, -11, -133, 36.5, 3.4]], { linear: true, cap: [1.6, 0] }), g.turn([[0, 9], [1.4, 9]], { seg: 32 }).rotate(0, 180, 0).move(-488, -62, 0)], g.metal());
g.part('Espiga da coronha', [g.box(-285, -258, 6, 10.4, 18, { r: 1.6 }), g.pin(0, 0, 3.2, 3, { dome: true }).rotate(90, 0, 0).move(-277, 10.2, 0)], g.metal());
g.part('Argola da coronha', [g.plate([[-456, -117], [-428, -106], [-428, -111], [-456, -122]], 10, { b: 0.6 }), g.wire([[-453, -120, 0], [-452, -133, 0], [-442, -138, 0], [-430, -127, 0], [-431, -112, 0]], 1.8)], aco);
g.part('Punho', g.post([[-136, -268, -226, 30, 3], [-129, -267, -225, 32, 3], [-98, -250, -208, 31, 2.8], [-68, -236, -194, 29, 2.8], [-46, -231, -186, 28, 2.8], [-32, -230, -180, 27, 3]], { cap: [3, 0], steps: 6 }), g.grip(g.furniture('Baquelite'), 'checker', [[-192, -54], [-226, -54], [-258, -122], [-234, -124]], { pitch: 1.6 }));
// guarda-mato, retém do carregador e gatilho
g.part('Guarda-mato', [g.strip([[-108, -34], [-122, -34], [-125, -42], [-129, -62], [-136, -68], [-168, -68], [-176, -62], [-178, -46], [-184, -34], [-206, -34]], 2, 15, { smooth: 5 })], g.metal());
g.part('Retém do carregador', g.plate([[-107, -30], [-121, -30], [-122, -46], [-117, -54], [-112, -53], [-113, -44], [-107, -38]], 14, { r: 1.5, b: 1 }), g.metal());
g.part('Gatilho', g.trigger(-146, -32, { h: 27, w: 7, curve: 7, d: 7 }), aco);
// carregador de aço com nervuras
const c = g.mag({ x: -71, y: -26, len: 200, d: 61, w: 25, lean: 3, radius: 330, ribs: [0.14, 0.86], bands: [0.26, 0.38, 0.5, 0.62, 0.74, 0.86], rib: 1.5, foot: [6, 2], r: 4 });
g.part('Carregador', [c.body, c.foot], g.metal());
