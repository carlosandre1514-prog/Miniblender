// Rascunho, carabina 5,56: 5,56×45 mm. 838 mm com a coronha aberta, cano de 368 mm. x = 0 na frente da caixa superior.
const g = gun('Rascunho, carabina 5,56', { finish: 'Anodizado', stock: 'Preto', wear: 0.35 });
const frente = param('frente', 'Trilhos', { options: ['Trilhos', 'Redonda'], label: 'Guarda-mão' });
const mira = param('mira', 'Ponto vermelho', { options: ['Ponto vermelho', 'Só a alça'], label: 'Mira' });
const M = g.metal(), F = g.metal('Fosfatizado');
g.ar15({ mark: 'FERRABRÁS  CAL. 5,56x45' });
g.stanag(-55, -17);
// cano perfil M4: rebaixo para o lançador e 19 mm no bloco
g.part('Cano', g.barrel([[-4, 12], [172, 9.5], [173, 9.5], [208, 9.5], [210, 8], [252, 8], [254, 9.5], [330, 9.5], [331, 6.4], [346, 6.4]], 5.56), F);
g.birdcage(331, { len: 44 });
g.frontTower(172);
g.part('Tubo de gases', g.turn([[0, 2.4], [176, 2.4]], { y: 21, seg: 16 }), g.steel());
if (frente === 'Trilhos') {
  // guarda-mão de trilhos nos quatro lados, 171 mm, com as tampas de borracha embaixo e dos lados
  let q = g.bar(rect(44, 44, 5), 6, 172, { b: 1 });
  q = q.subtract(...[0, 90, 180, 270].flatMap((a) => [22, 46, 70, 94, 118, 142].map((x) => g.box(x, x + 14, 10, 40, 8, { r: 3 }).rotate(a + 45, 0, 0))));
  g.part('Guarda-mão', [q, g.box(6, 172, -1.2, 1.2, 46)], M);
  g.part('Trilhos do guarda-mão', [g.rail(7, 171, 24, {}), g.rail(7, 171, -24, { side: 'down' }), g.rail(7, 171, 0, { side: 'left', z: 24 }), g.rail(7, 171, 0, { side: 'right', z: -24 })], M);
  const capa = (x0, x1) => { let c = g.bar(shape([[-13, 3], [-12, 11.4], [-9, 13.6], [9, 13.6], [12, 11.4], [13, 3], [10.8, 3], [10.8, 7.2], [-10.8, 7.2], [-10.8, 3]]), x0, x1, { b: 0.8 }); for (let x = x0 + 8; x < x1 - 4; x += 8) c = c.subtract(g.box(x, x + 3, 12.4, 20, 30)); return c; };
  g.part('Tampas dos trilhos', [capa(14, 124).rotate(90, 0, 0).move(0, 0, 24), capa(14, 124).rotate(-90, 0, 0).move(0, 0, -24), capa(112, 166).rotate(180, 0, 0).move(0, -24, 0)], g.furniture());
  // punho vertical
  g.part('Empunhadura', [g.turn([[0, 15.4], [6, 16.4], [14, 15], [92, 14], [97, 12]], { seg: 40 }).rotate(0, 0, -90).move(70, -34, 0), g.plate([[52, -27], [88, -27], [88, -37], [52, -37]], 30, { r: 2, b: 2 })], g.knurl(g.furniture(), 0, 1, 1));
} else {
  const r = 29;
  let c = g.turn([[14, 27], [16, r], [30, r], ...Array.from({ length: 9 }, (_, i) => [[34 + i * 15, r], [35.5 + i * 15, r - 1.8], [38.5 + i * 15, r - 1.8], [40 + i * 15, r]]).flat(), [168, r - 1.4], [171, r - 3]], { bore: 21, seg: 64 });
  c = c.subtract(...[-28, 0, 28].flatMap((a) => [48, 78, 108, 138].map((x) => g.turn([[0, 3], [30, 3]], { seg: 16 }).rotate(0, 0, 90).move(x, r - 12, 0).rotate(a, 0, 0))), g.box(0, 200, -0.7, 0.7, 90));
  g.part('Guarda-mão', c, g.furniture());
  g.part('Anel delta', g.turn([[1, 22], [3, 27], [13, 31], [15, 31], [15.6, 28]], { bore: 18, seg: 64 }), F);
  g.part('Tampa do guarda-mão', g.turn([[168, 24], [169, 28], [173, 28], [174, 26]], { bore: 9.6, seg: 48 }), F);
}
// alça de mira de reserva no fim do trilho
g.part('Alça de mira', [g.plate([[-166, 30], [-138, 30], [-138, 41], [-142, 44], [-162, 44], [-166, 40]], 21, { r: 1.5, b: 1.2 }), g.plate([[-158, 42], [-146, 42], [-146.6, 66], [-157.4, 66]], 11, { r: 4, b: 1.2 }).rotate(0, 0, 0).subtract(g.turn([[-170, 1.6], [-130, 1.6]], { y: 60, seg: 24 })), g.both((s) => cylinder(6.5, 7, { segments: 32, bevel: 0.6 }).rotate(90, 0, 0).move(-151, 38, s * 12))], F);
if (mira === 'Ponto vermelho') g.redDot(-88, 31, { len: 118, tube: 39, rise: 30 });
// coronha regulável de seis posições, com o friso do modelo CAR
let c = g.plate([[-464, 11], [-462, 16], [-438, 19], [-310, 19], [-302, 15], [-300, -14], [-306, -22], [-404, -26], [-428, -58], [-446, -96], [-463, -99]], 36, { r: 4, b: 5, seg: 4 });
c = c.subtract(g.bar(circle(14.9, 40), -400, -290), g.both((s) => g.plate([[-392, 9], [-392, -15], [-318, -13], [-318, 9]], 5, { r: 4, b: 0, z: s * 19.5 })), g.both((s) => g.plate([[-452, -40], [-436, -38], [-446, -78], [-453, -84]], 5, { r: 2, b: 0, z: s * 19.5 })), g.box(-434, -426, -52, -38, 60, { r: 3 }));
for (let i = 0; i < 6; i++) c = c.union(g.both((s) => g.box(-384 + i * 12, -379 + i * 12, -14.5, 8, 3.4, { z: s * 16.6, r: 1 })));
g.part('Coronha', c, g.furniture());
g.part('Soleira', g.plate([[-468, 15], [-463, 16], [-462, -98], [-466, -100]], 34, { r: 1.6, b: 1.6 }), g.grip(g.rubber(), 'bars', [[-470, 10], [-460, 10], [-460, -94], [-470, -94]], { pitch: 4, border: false }));
g.part('Alavanca da coronha', [g.plate([[-372, -24], [-316, -23], [-312, -29], [-318, -33], [-352, -32], [-372, -27]], 9, { r: 1.5, b: 1 }), g.pin(-346, -24, 2.4, 20)], F);
