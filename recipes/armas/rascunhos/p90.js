// Rascunho, submetralhadora 5,7: 5,7×28 mm. 500 mm de comprimento, 210 mm de altura, 55 mm de largura, cano de 263 mm. x = 0 na boca.
const g = gun('Rascunho, submetralhadora 5,7', { finish: 'Anodizado', stock: 'Preto', wear: 0.2 });
const P = g.furniture(), M = g.metal(), aco = g.steel('#6d7174', 0.32);
// quebra-chamas com furos em espiral
let qc = g.turn([[-52, 9], [-50, 10.4], [-44, 10.4], [-42, 9.6], [-3, 9.6], [-1, 8.8], [0, 8]], { seg: 56 }).subtract(g.turn([[-34, 6.4], [4, 6.4]], { seg: 40 }));
qc = qc.subtract(...Array.from({ length: 18 }, (_, i) => g.pin(-9 - Math.floor(i / 6) * 9, 0, 1.9, 30).rotate(i * 60 + Math.floor(i / 6) * 20, 0, 0)));
g.part('Quebra-chamas', qc.bevel({ width: 0.25, segments: 1, angle: 40 }), M);
g.part('Cano', g.barrel([[-130, 7], [-46, 7], [-34, 6.4]], 5.7, { crown: false }), M);
// corpo inteiriço de polímero com os dois vãos das mãos
const fora = shape([[-62, 14], [-60, 2], [-64, -14], [-78, -20], [-92, -44], [-108, -82], [-118, -98], [-136, -108], [-228, -112], [-262, -116], [-276, -126], [-300, -131], [-440, -131], [-478, -126], [-494, -110], [-498, -70], [-499, 10], [-494, 24], [-180, 24], [-120, 22]]).round(9);
const v1 = shape([[-104, -26], [-124, -30], [-142, -28], [-196, -28], [-212, -36], [-216, -52], [-220, -76], [-222, -92], [-214, -98], [-150, -96], [-130, -90], [-118, -66]]).round(10);
const v2 = shape([[-258, -34], [-276, -28], [-306, -34], [-322, -54], [-326, -84], [-316, -106], [-292, -114], [-272, -106], [-262, -80], [-256, -56]]).round(11);
let corpo = g.plate(fora.subtract(v1, v2), 50, { b: 9, seg: 6 });
corpo = corpo.subtract(g.both((s) => g.plate(shape([[-338, 4], [-476, 4], [-484, -20], [-482, -96], [-466, -114], [-352, -114], [-340, -90]]).round(8), 3, { b: 1.2, z: s * 25.6 })), g.box(-486, -190, 16, 40, 36), g.box(-214, -84, 12, 40, 30));
g.part('Corpo', corpo.bevel({ width: 0.5, segments: 2, angle: 50 }), g.grip(g.grip(P, 'stipple', [[-256, -46], [-222, -46], [-228, -106], [-262, -106]], { pitch: 1.8, depth: 0.4 }), 'stipple', [[-122, -34], [-104, -30], [-122, -88], [-138, -92]], { pitch: 1.8, depth: 0.4 }));
g.part('Soleira', g.plate([[-497, 18], [-502, 12], [-503, -60], [-499, -108], [-494, -112], [-490, -60], [-490, 16]], 45, { r: 3, b: 5, seg: 4 }), g.grip(g.rubber('#1b1c1d'), 'bars', [[-506, 12], [-494, 12], [-494, -104], [-506, -104]], { pitch: 5, depth: 0.8, border: false }));
// caixa superior com a mira em anel
let cs = g.bar(shape([[-20, 8], [20, 8], [20, 22], [15, 31], [-15, 31], [-20, 22]]).round(3), -208, -66, { b: 1.4 });
cs = cs.subtract(g.both((s) => g.box(-196, -92, 14.6, 20, 3, { z: s * 21, r: 1.6 })));
g.part('Caixa superior', cs.bevel({ width: 0.4, segments: 2, angle: 40 }), g.mark(M, 'FERRABRÁS  CAL. 5,7x28', -140, 11, 19.8, 46, { font: 'sans' }));
g.part('Alavanca de armar', g.both((s) => join([g.plate([[-122, 14], [-110, 14], [-106, 17.4], [-110, 21], [-122, 21]], 9, { r: 2, b: 1.2, z: s * 25 })])), g.furniture('Preto'));
let torre = g.plate(shape([[-96, 30], [-104, 40], [-122, 62], [-136, 76], [-196, 78], [-214, 72], [-226, 48], [-230, 30]]).round(5), 26, { b: 3, seg: 3 });
torre = torre.subtract(g.bar(circle(9.4, 40), -240, -80, { y: 61 }), g.both((s) => g.plate(shape([[-140, 38], [-150, 54], [-200, 54], [-212, 38]]).round(4), 6, { b: 0.8, z: s * 13 })));
g.part('Torre da mira', torre.bevel({ width: 0.4, segments: 2, angle: 46 }), M);
g.part('Lentes', [-128, -212].map((x) => g.turn([[x - 1, 9.2], [x + 1, 9.2]], { y: 61, seg: 40 })), g.lens('#4a2030'));
g.part('Miras de reserva', g.both((s) => join([g.plate([[-146, 74], [-144, 86], [-140, 86], [-137, 74]], 2.4, { r: 0.6, b: 0.4, z: s * 9 }), g.plate([[-206, 74], [-206, 87], [-201, 87], [-197, 76]], 5, { r: 0.6, b: 0.6, z: s * 9 })])), M);
g.part('Trilhos laterais', g.both((s) => g.rail(-206, -140, 0, { side: s > 0 ? 'right' : 'left', z: 0, base: 3 }).move(0, 44, s * 12.6)), M);
// carregador translúcido de 50 tiros, com os cartuchos à mostra
const vidro = mat({ color: '#57524a', rough: 0.22, alpha: 0.5 });
g.part('Carregador', [g.plate(shape([[-226, 22], [-226, 42], [-232, 46], [-470, 46], [-484, 40], [-486, 22]]).round(3), 34, { b: 3, seg: 3 })], vidro);
g.part('Tampa do carregador', [g.plate(shape([[-452, 20], [-452, 47], [-476, 47], [-488, 40], [-489, 20]]).round(3), 36, { b: 3, seg: 3 }), g.plate([[-226, 22], [-222, 26], [-222, 40], [-230, 46.6], [-240, 46.6], [-240, 22]], 35, { r: 2, b: 2 })], g.furniture('Preto'));
const tiro = g.turn([[0, 3.6], [0.8, 4], [1.6, 3.4], [2.4, 3.9], [21, 3.7], [23.6, 3], [28, 2.9]], { seg: 20 }), ponta = g.turn([[28, 2.8], [33, 2.4], [37, 1.4], [39.6, 0.3]], { seg: 20 });
const fila = (m) => Array.from({ length: 25 }, (_, i) => m.rotate(0, i % 2 ? 90 : 90, 0).move(-246 - i * 8.2, 34, 16.6));
g.part('Cartuchos', fila(tiro.scale(0.84, 1, 1)), g.brass());
g.part('Projéteis', fila(ponta.scale(0.84, 1, 1)), g.copper());
g.part('Seletor', [cylinder(9.6, 4, { segments: 48, bevel: 0.8 }).rotate(90, 0, 0).move(-186, -36, 0), g.plate([[-196, -32], [-176, -32], [-174, -36], [-176, -40], [-196, -40]], 9, { r: 2, b: 1 })], g.furniture('Preto'));
g.part('Gatilho', g.trigger(-198, -26, { h: 31, w: 11, curve: 6, d: 8 }), g.furniture('Preto'));
g.part('Ejeção', g.box(-352, -300, -134, -128, 28, { r: 1 }), g.furniture('Preto'));
g.part('Pinos', [g.pin(-228, 10, 3.4, 51, { b: 0.8 }), g.pin(-470, -4, 3, 51, { b: 0.8 })], aco);
g.part('Argola da bandoleira', g.both((s) => g.wire([[-484, 14, s * 22], [-484, 18, s * 30], [-476, 18, s * 31], [-470, 14, s * 24]], 1.6)), M);
