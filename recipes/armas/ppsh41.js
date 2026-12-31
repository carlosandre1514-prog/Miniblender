// PPSh-41, submetralhadora 7,62×25 mm com tambor de 71 tiros. 843 mm de comprimento, cano de 269 mm dentro da camisa perfurada. Milímetros, x = 0 na boca, y = 0 no eixo do cano.
const g = gun('PPSh-41', { finish: 'Oxidado', stock: 'Faia', wear: 0.5, stockColor: '#a8703c' });
const M = g.metal(), aco = g.steel('#8a8d90', 0.28), W = g.furniture();
g.part('Cano', g.barrel([[-317, 9.4], [-280, 9.4], [-60, 8], [-16, 7.6]], 7.62, { crown: false }), aco);
g.part('Bloco do cano', g.box(-303, -290, -12, 12, 26, { r: 1 }).union(g.box(-14, -11, -11, 11, 24, { r: 0.6 })).subtract(g.turn([[-310, 9], [-286, 9]], { seg: 40 }), g.turn([[-20, 6], [0, 6]], { seg: 32 })), M);
// camisa perfurada com a boca chanfrada, que serve de freio
const sec = shape([[-15.4, -17], [15.4, -17], [17.4, -6], [17.4, 6], [13, 15], [6, 18.6], [-6, 18.6], [-13, 15], [-17.4, 6], [-17.4, -6]]).round(3);
let cam = g.bar(sec, -302, 0, { b: 0.4 }).subtract(g.bar(sec.offset(-1.7), -304, -12), g.turn([[-20, 5], [4, 5]], { seg: 32 }), g.plate([[-13, 40], [-13, -40], [40, -40], [40, 40]], 60, { b: 0 }).rotate(0, 0, -30).move(12, 4, 0));
const rasgo = (x, l) => shape([[x - l, -3.6], [x + l, -3.6], [x + l, 3.6], [x - l, 3.6]]).round(3.5);
const F = [];
for (let i = 0; i < 6; i++) { const x = -40 - i * 42; F.push(g.plate(rasgo(x, 14), 60, { b: 0 }).move(0, 7, 0), g.plate(rasgo(x - 8, 14), 60, { b: 0 }).move(0, -7.6, 0), g.plate(rasgo(x, 14), 30, { b: 0 }).rotate(90, 0, 0).move(0, 20, 0)); }
g.part('Camisa do cano', cam.subtract(...F).bevel({ width: 0.3, segments: 1, angle: 40 }), M);
g.part('Maça de mira', [g.plate([[-34, 18], [-30, 25], [-18, 25], [-14, 18]], 13, { r: 1, b: 0.8 }), g.turn([[-31, 9.4], [-30, 10], [-19, 10], [-18, 9.4]], { y: 34, seg: 48 }).subtract(g.turn([[-40, 8.2], [-10, 8.2]], { y: 34, seg: 40 })), g.plate([[-26.6, 24], [-25, 36], [-23.6, 36], [-22, 24]], 2, { b: 0.2 })], M);
// caixa de tampa redonda, com a janela de ejeção em cima
let cx = g.bar(shape([[-17.4, -20], [17.4, -20], [18, 6], [13, 16], [6, 19.6], [-6, 19.6], [-13, 16], [-18, 6]]).round(3), -556, -300, { b: 0.8 }).subtract(g.bar(shape([[-15.8, -30], [15.8, -30], [16.4, 6], [12, 14.6], [5.6, 17.8], [-5.6, 17.8], [-12, 14.6], [-16.4, 6]]).round(2.6), -552, -302));
cx = cx.subtract(g.plate(shape([[-376, 8], [-376, 30], [-322, 30], [-322, 8]]).round(3), 20, { b: 0 }), g.box(-440, -334, 0.6, 7.4, 8, { z: 17, r: 2 }));
g.part('Caixa', cx.bevel({ width: 0.4, segments: 2, angle: 34 }), g.mark(g.brand(M, -440, -9, -17.6, 60, { look: 'linha', model: 'PPSh-41', cal: '7.62x25', serial: 'FB-26-054' }), 'FB-26-054', -470, -9, 17.6, 34, { font: 'serif' }));
g.part('Ferrolho', [g.turn([[-468, 12], [-466, 14.6], [-318, 14.6]], { seg: 56 }).subtract(g.turn([[-322, 5.6], [-310, 5.6]], { seg: 28 }), g.turn([[-470, 6], [-400, 6]], { seg: 28 }), g.box(-356, -310, -20, -10, 12)), g.box(-400, -330, -14.6, -8, 24, { r: 1.4 })], aco);
g.part('Mola recuperadora', [g.spring(-551, -404, 0, 5, 0.7, 24), g.turn([[-552, 2.6], [-430, 2.6]], { seg: 24 })], g.steel('#9a9da0', 0.3));
g.part('Amortecedor', g.bar(shape([[-12, -16], [12, -16], [12, 12], [-12, 12]]).round(5), -552, -545).subtract(g.turn([[-560, 5.6], [-540, 5.6]], { seg: 28 })), mat({ color: '#7a2f22', rough: 0.7 }).name('Fibra'));
g.part('Alavanca de armar', [g.plate([[-352, 0], [-338, 0], [-338, 8], [-352, 8]], 13, { r: 1, b: 0.8, z: 18 }), g.plate(shape([[-354, -3], [-336, -3], [-334, 4], [-337, 11], [-353, 11], [-356, 4]]).round(2), 11, { b: 2.4, z: 28 }), g.box(-350, -340, 9, 13, 7, { z: 26, r: 1 })], M);
g.part('Tampa traseira', [g.plate(shape([[-552, 19], [-562, 16], [-568, 6], [-568, -14], [-560, -20], [-552, -20]]).round(3), 35, { b: 5, seg: 4 }), g.box(-572, -560, 8, 14, 16, { r: 1.4 })], M);
g.part('Alça de mira', [g.plate([[-392, 18.6], [-394, 23], [-430, 23], [-434, 18.6]], 17, { r: 1, b: 0.8 }), g.plate([[-424, 22], [-424, 36], [-421, 36], [-421, 22]], 15, { r: 1, b: 0.4 }).subtract(g.box(-430, -416, 32, 40, 2.4)), g.pin(-424, 25, 2.4, 19)], M);
// tambor de 71 tiros, com o eixo paralelo ao cano
const tb = g.turn([[-368, 76], [-366, 80], [-363, 82], [-309, 82], [-306, 80], [-305, 76]], { y: -100, seg: 96 });
const nerv = (x, d) => join(Array.from({ length: 6 }, (_, i) => g.box(-2.4, 2.4, 30, 70, 5, { r: 1.2 }).rotate(i * 60 + 30, 0, 0).move(x, -100, 0)));
g.part('Tambor', [tb, g.turn([[-305.4, 28], [-302, 26], [-301, 22], [-301, 8], [-304, 6]], { y: -100, seg: 72 }), g.turn([[-370, 26], [-371, 22], [-368, 28]].sort((a, b) => a[0] - b[0]), { y: -100, seg: 72 }), nerv(-304.4), nerv(-368.4), g.plate([[-312, -18], [-312, -30], [-360, -30], [-360, -18]], 30, { r: 2, b: 1.2 }), g.box(-374, -366, -34, -22, 16, { r: 1.4 })], M);
g.part('Retém do carregador', [g.plate([[-370, -26], [-376, -26], [-382, -44], [-378, -50], [-372, -44]], 15, { r: 1.6, b: 1 })], M);
// coronha de faia
g.part('Coronha', g.body([[-838, -44, -156, 38, 2.5, 2.3], [-834, -43, -158, 39, 2.5, 2.3], [-780, -34, -142, 40, 2.5, 2.3], [-700, -22, -112, 40, 2.5, 2.3], [-630, -14, -84, 38, 2.6, 2.4], [-590, -8, -70, 38, 3, 2.4], [-560, -4, -58, 40, 4, 2.5], [-470, -4, -46, 41, 5, 2.8], [-392, -4, -45, 41, 5, 2.8], [-376, -4, -42, 40, 5, 2.8]], { cap: [1, 2], steps: 6 }).subtract(g.bar(shape([[-18.2, -20.4], [18.2, -20.4], [18.2, 40], [-18.2, 40]]), -570, -360), g.box(-496, -440, -52, -30, 13, { r: 4 })), W);
g.part('Guarda-mato', [g.strip([[-420, -44], [-424, -58], [-434, -70], [-452, -75], [-486, -74], [-506, -66], [-516, -58], [-540, -62]], 3.2, 17, { smooth: 7, b: 1 }), g.plate([[-400, -43], [-400, -47], [-560, -58], [-560, -54]], 16, { r: 1, b: 0.6 })], M);
g.part('Gatilho', g.trigger(-478, -46, { h: 25, w: 8, curve: 6.4, d: 6.4 }), M);
g.part('Seletor', g.plate([[-446, -44], [-440, -44], [-438, -60], [-442, -62], [-448, -60]], 7, { r: 1.4, b: 0.8 }), M);
g.part('Soleira', [g.plate([[-837, -43], [-842, -44], [-845, -60], [-845, -148], [-842, -159], [-837, -158]], 38, { r: 2, b: 2, seg: 3 }), g.plate([[-842, -43], [-834, -41.4], [-812, -38], [-812, -40.6], [-838, -46]], 16, { r: 1.4, b: 0.6 }), ...[-64, -138].map((y) => g.screw(0, 0, 0, 4.4, 'slot', 20).rotate(0, -90, 0).move(-844.6, y, 0))], M);
g.part('Parafusos', [g.both((s) => g.screw(-546, -38, s * 20, 4, 'slot', 30)), g.both((s) => g.screw(-404, -30, s * 20.2, 3.4, 'slot', 70))], M);
g.part('Zarelhos', [g.wire([[-296, 2, -17], [-296, 6, -27], [-290, 6, -30], [-276, 6, -30], [-270, 6, -27], [-270, 2, -17]], 1.7), g.box(-790, -766, -92, -84, 3, { z: -20.4, r: 1 }), g.wire([[-786, -88, -20], [-786, -88, -28], [-770, -88, -28], [-770, -88, -20]], 1.6)], M);
const topo = [0, 1].map((i) => g.cartridge('7.63x25', -354, -21 - i * 8, i ? -4.6 : 4.6, 0, 24));
g.part('Estojos no carregador', topo.map((t) => t.shell), g.brass()); g.part('Balas no carregador', topo.map((t) => t.bullet), g.copper());
g.joint('eixo_carregador', -336, -100, 0, ['Tambor', 'Estojos no carregador', 'Balas no carregador']);
g.longRig({
  capsula: { cal: '7.63x25', x: -317.6, at: { x: -20, y: 14, z: 0 }, sai: [-0.4, 3, 0.5] },
  ferrolho: { n: ['Ferrolho', 'Alavanca de armar'], x: -318, curso: 78, com: { eixo_mola: { x: 0 } } },
  gatilho: { n: ['Gatilho'], x: -478, y: -46 }, retem: { n: ['Retém do carregador'], x: -372, y: -28, press: { rz: -14 } }, seletor: { n: ['Seletor'], x: -443, y: -48, stops: [{ x: 5 }, { x: 0 }] },
  mag: { out: [{ y: -14 }, { y: -90 }, { y: -190, rz: 6 }, { y: -430, rz: 20 }], seat: { y: -4 } },
  eixos: [['eixo_mola', -552, 0, 0, ['Mola recuperadora', 'Amortecedor']], ['eixo_tampa', -296, -16, 0, ['Caixa', 'Camisa do cano', 'Maça de mira', 'Alça de mira', 'Tampa traseira']], ['eixo_cano', -296, 0, 0, ['Cano', 'Bloco do cano']]],
  boca: [0, 0], mira: [-422, 36], ejecao: [-350, 20, 0], mao: [-560, -58], mao2: [-320, -120], rate: 900, auto: true, kick: 0.5,
  desmonta: [['eixo_carregador', { y: -240 }], ['eixo_tampa', { rz: -34 }], ['eixo_ferrolho', { y: 80, x: 0 }], ['eixo_mola', { y: 110 }], ['eixo_cano', { y: 50 }]],
});
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Camisa do cano': 0.1, Parafusos: 0.1, 'Tampa traseira': 0.1 });
