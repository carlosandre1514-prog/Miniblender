// P90, submetralhadora bullpup 5,7×28 mm com carregador deitado de 50 tiros em cima da caixa. 500 mm de comprimento, cano de 263 mm. Milímetros, x = 0 na boca, y = 0 no eixo do cano.
const g = gun('P90', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.25 });
const P = g.furniture(), M = g.metal(), aco = g.steel('#6d7174', 0.32);
// quebra-chamas com furos em espiral
let qc = g.turn([[-52, 9], [-50, 10.4], [-44, 10.4], [-42, 9.6], [-3, 9.6], [-1, 8.8], [0, 8]], { seg: 56 }).subtract(g.turn([[-34, 6.4], [4, 6.4]], { seg: 40 }));
qc = qc.subtract(...Array.from({ length: 18 }, (_, i) => g.pin(-9 - Math.floor(i / 6) * 9, 0, 1.9, 30).rotate(i * 60 + Math.floor(i / 6) * 20, 0, 0)));
g.part('Quebra-chamas', qc.bevel({ width: 0.25, segments: 1, angle: 40 }), M);
g.part('Cano', g.barrel([[-281, 9], [-262, 9], [-260, 7.4], [-130, 7], [-46, 7], [-34, 6.4]], 5.7, { crown: false }), M);
// corpo inteiriço de polímero com os dois vãos das mãos
const fora = shape([[-62, 14], [-60, 2], [-64, -14], [-78, -20], [-92, -44], [-108, -82], [-118, -98], [-136, -108], [-228, -112], [-262, -116], [-276, -126], [-300, -131], [-440, -131], [-478, -126], [-494, -110], [-498, -70], [-499, 10], [-494, 24], [-180, 24], [-120, 22]]).round(9);
const v1 = shape([[-104, -26], [-124, -30], [-142, -28], [-196, -28], [-212, -36], [-216, -52], [-220, -76], [-222, -92], [-214, -98], [-150, -96], [-130, -90], [-118, -66]]).round(12).smooth(3);
const v2 = shape([[-258, -34], [-276, -28], [-306, -34], [-322, -54], [-326, -84], [-316, -106], [-292, -114], [-272, -106], [-262, -80], [-256, -56]]).smooth(5);
let corpo = g.plate(fora.subtract(v1, v2), 50, { b: 9, seg: 6 });
corpo = corpo.subtract(g.both((s) => g.plate(shape([[-338, 4], [-476, 4], [-484, -20], [-482, -96], [-466, -114], [-352, -114], [-340, -90]]).round(8), 3, { b: 1.2, z: s * 25.6 })), g.box(-486, -190, 16, 40, 36), g.box(-214, -84, 12, 40, 30), g.box(-470, -262, -14, 14, 28, { r: 2 }), g.box(-300, -262, 10, 20, 28), g.turn([[-270, 9.4], [-40, 9.4]], { seg: 40 }), g.box(-346, -306, -140, -10, 24, { r: 2 }), g.box(-214, -184, -40, 0, 12));
g.part('Corpo', corpo.bevel({ width: 0.5, segments: 2, angle: 50 }), g.mark(g.grip(g.grip(P, 'stipple', [[-256, -46], [-222, -46], [-228, -106], [-262, -106]], { pitch: 1.8, depth: 0.4 }), 'stipple', [[-122, -34], [-104, -30], [-122, -88], [-138, -92]], { pitch: 1.8, depth: 0.4 }), 'P90', -410, -50, 24.2, 46, { font: 'display', fill: '#c9cbcc' }));
g.part('Ferrolho', [g.box(-400, -281.4, -11.4, 11.4, 22, { r: 1.4 }).subtract(g.turn([[-284, 4.2], [-278, 4.2]], { seg: 28 }), g.both((s) => g.turn([[-410, 3.4], [-320, 3.4]], { z: s * 6.4, y: 5, seg: 20 }))), g.box(-300, -279.4, -8.4, -5.4, 4, { r: 0.6 })], aco);
g.part('Guias e molas', g.both((s) => join([g.turn([[-468, 1.6], [-325, 1.6]], { y: 5, z: s * 6.4, seg: 16 }), g.spring(-468, -326, 5, 3, 0.5, 34, s * 6.4)])), g.steel('#9a9da0', 0.3));
g.part('Soleira', g.plate([[-497, 18], [-502, 12], [-503, -60], [-499, -108], [-494, -112], [-490, -60], [-490, 16]], 45, { r: 3, b: 5, seg: 4 }), g.grip(g.rubber('#1b1c1d'), 'bars', [[-506, 12], [-494, 12], [-494, -104], [-506, -104]], { pitch: 5, depth: 0.8, border: false }));
// caixa superior com a mira em anel
let cs = g.bar(shape([[-20, 8], [20, 8], [20, 22], [15, 31], [-15, 31], [-20, 22]]).round(3), -208, -66, { b: 1.4 });
cs = cs.subtract(g.both((s) => g.box(-196, -92, 14.6, 20, 3, { z: s * 21, r: 1.6 })), g.turn([[-220, 9.4], [-60, 9.4]], { seg: 40 }));
g.part('Caixa superior', cs.bevel({ width: 0.4, segments: 2, angle: 40 }), g.mark(g.brand(M, -150, 11.4, -20, 46, { look: 'linha', model: 'P90', cal: '5.7x28', serial: 'FB-26-051' }), 'FB-26-051', -140, 11, 20, 34, { font: 'sans' }));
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
const fila = Array.from({ length: 25 }, (_, i) => g.cartridge('5.7x28', 0, 0, 0, 0, 20)).map((c, i) => [c.shell, c.bullet].map((m) => m.scale(0.8, 1, 1).rotate(0, 90, 0).move(-246 - i * 8.2, 34, 16.2)));
g.part('Cartuchos', fila.map((c) => c[0]), g.brass());
g.part('Projéteis', fila.map((c) => c[1]), g.copper());
g.part('Seletor', [cylinder(9.6, 4, { segments: 48, bevel: 0.8 }).rotate(90, 0, 0).move(-186, -36, 0), g.plate([[-196, -32], [-176, -32], [-174, -36], [-176, -40], [-196, -40]], 9, { r: 2, b: 1 })], g.furniture('Preto'));
g.part('Gatilho', g.trigger(-198, -26, { h: 31, w: 11, curve: 6, d: 8 }), g.furniture('Preto'));
g.part('Ejeção', g.box(-352, -300, -134, -128, 28, { r: 1 }), g.furniture('Preto'));
g.part('Pinos', [g.pin(-228, 10, 3.4, 51, { b: 0.8 }), g.pin(-470, -4, 3, 51, { b: 0.8 })], aco);
g.part('Argola da bandoleira', g.both((s) => g.wire([[-484, 14, s * 22], [-484, 18, s * 30], [-476, 18, s * 31], [-470, 14, s * 24]], 1.6)), M);
g.joint('eixo_carregador', -340, 34, 0, ['Carregador', 'Tampa do carregador', 'Cartuchos', 'Projéteis']);
g.part('Retém do carregador', g.both((s) => g.plate([[-478, 13], [-464, 13], [-462, 20], [-466, 24], [-478, 24]], 4, { r: 1.6, b: 0.8, z: s * 20 })), g.furniture('Preto'));
g.longRig({
  capsula: { cal: '5.7x28', x: -281, at: { x: -44, y: -40, z: 0 }, sai: [-0.2, -1.6, 0.2] },
  ferrolho: { n: ['Ferrolho'], x: -281, curso: 58, com: { eixo_mola: { x: 0 } } }, alavanca: { n: ['Alavanca de armar'], x: -114, y: 17, curso: 58 },
  gatilho: { n: ['Gatilho'], x: -198, y: -26, rz: -12 }, retem: { n: ['Retém do carregador'], x: -470, y: 18, press: { x: -3 } }, seletor: { n: ['Seletor'], x: -186, y: -36, stops: [{ rz: 30 }, { rz: 90 }], fire: { rz: 30 }, auto: { rz: 90 } },
  mag: { out: [{ y: 5, x: -5 }, { y: 26, x: -16, rz: 8 }, { y: 130, x: -60, rz: 14 }, { y: 330, x: -240, rz: 24 }], seat: { y: 2 } },
  eixos: [['eixo_mola', -468, 5, 0, ['Guias e molas']], ['eixo_soleira', -496, 0, 0, ['Soleira']], ['eixo_cano', -130, 0, 0, ['Cano', 'Quebra-chamas', 'Caixa superior', 'Torre da mira', 'Lentes', 'Miras de reserva', 'Trilhos laterais']]],
  boca: [0, 0], mira: [-170, 61], ejecao: [-326, -132, 0], trilho: [-170, 78], mao: [-240, -72], mao2: [-112, -62], rate: 900, auto: true, kick: 0.35, tilt: { rx: 14, rz: 6 },
  desmonta: [['eixo_carregador', { y: 90, x: -30 }], ['eixo_cano', { x: 130 }], ['eixo_soleira', { x: -90 }], ['eixo_ferrolho', { x: -250 }], ['eixo_mola', { x: -330 }]],
});
