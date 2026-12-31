// ARARA 5,56 (bullpup de alça comprida, no estilo do FAMAS), 5,56×45 mm. 757 mm, cano de 488 mm, 25 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Arara', { finish: 'Fosfatizado', stock: 'Preto', stockColor: '#2b2d31', wear: 0.3 });
const cor = param('cor', 'Preta', { options: ['Preta', 'Verde', 'Areia'], label: 'Cor do corpo' });
const pol = g.polymer({ Preta: '#2b2d31', Verde: '#3d4634', Areia: '#8a785c' }[cor]), M = g.metal(undefined, 0.2), L = g.metal('Anodizado', 0.15), aco = g.steel('#83878a', 0.32), bor = g.rubber();
const O = g.metal('Oxidado', 0.24), DOIS = [1, -1], pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
// pena: o desenho da arara, usado nos respiros, na coronha e no carregador. x, y da raiz, comprimento, largura e ângulo
const pena = (x, y, L, h, ang) => smooth2([[0, 0], [L * 0.22, h * 0.52], [L * 0.62, h * 0.5], [L, 0], [L * 0.68, -h * 0.3], [L * 0.26, -h * 0.42]], 3, true).map(([a, b]) => [x + a * Math.cos(ang * DEG) - b * Math.sin(ang * DEG), y + a * Math.sin(ang * DEG) + b * Math.cos(ang * DEG)]);
/* ---------- alça comprida e guarda-mão: uma peça só, com o túnel da alavanca ---------- */
const janela = [[62.7, 35.6], [63.4, 49.9], [71.9, 57.8], [82.6, 60.4], [180.9, 62.2], [188, 58], [196.5, 58], [203.7, 62.3], [307.6, 64.2], [323.3, 60.4], [331.9, 51.2], [340.4, 34.9], [340.4, 22.1], [330.4, 18.4], [71.2, 16.5], [62.7, 21.4]];
let frente = g.plate([[15.7, 6.8], [13.5, 60.9], [17.1, 74.5], [26.3, 82.4], [39.9, 84.6], [337.6, 81.9], [351.8, 76.3], [359.6, 67.1], [363.9, 49.3], [367.5, 25.1], [370.3, 8], [370.3, 2.3], [17.1, -1.7]], 31, { r: 5, b: 5.5, seg: 5 }).union(
  g.plate([[16.4, 19.6], [66.9, 17.9], [337.6, 20.6], [366, 22.3], [371, 6.6], [368.9, -10.5], [363.2, -21.9], [345.4, -38.4], [330.4, -43.5], [203.7, -47.3], [138.2, -41.4], [85.5, -36.8], [60.5, -35.6], [39.2, -41.4], [27.1, -53.6], [20.7, -47.3], [24.9, -41.5], [35.6, -5.9], [18.5, 0.4]], 47, { r: 5, b: 8, seg: 6 }),
  // cone do nariz, onde o cano sai
  g.turn([[(904 - 386) * 0.7121, 15], [(918 - 386) * 0.7121, 12.4], [(926 - 386) * 0.7121, 10.6]], { bore: 9.6, seg: 48 }));
frente = frente.subtract(g.plate(janela, 60, { r: 6, b: 0 }),
  // canal da mira no alto da alça
  g.plate([[31.3, 99.5], [31.3, 78.1], [42.7, 73.2], [331.9, 71.1], [346.1, 72], [376, 72], [376, 101.9]], 9.5, { r: 2, b: 0 }), g.plate([[4, 96], [4, 72.4], [38.5, 72.4], [41.3, 96]], 15, { r: 2, b: 0 }),
  // vão do mecanismo
  g.bar(rect(24, 30, 3), 6, 300, { y: 0 }), g.bar(circle(9.4, 40), 290, 400));
// nervuras da pega: seis gomos inclinados que abraçam o guarda-mão por baixo
const gomo = (i) => { const x = 212 + i * 26; return g.plate([[x, -25], [x + 9, -20], [x + 19, -31], [x + 21, -41.5], [x + 14, -45.6], [x + 4, -45.2], [x - 3, -37]], 51 - Math.abs(i - 2.5) * 0.7, { r: 3.4, b: 4.4, seg: 4 }); };
frente = frente.union(...Array.from({ length: 6 }, (_, i) => gomo(i)));
// cinco respiros em pena que mostram o defletor de calor, a emenda das metades e os rebaixos da alça
frente = frente.subtract(g.both((s) => join([0, 1, 2, 3, 4].map((i) => g.plate(pena(92 + i * 30, -11 - i * 0.6, 27, 13, 24), 24, { b: 0, z: 24 * s })))), g.both((s) => g.plate([[59.8, 5.7], [195.1, 6.7], [198, 2.5], [62.7, 1.5]], 1.4, { r: 1.4, b: 0, z: 23.4 * s })),
  g.both((s) => g.plate([[78, 66.6], [318, 66.4], [326, 71], [318, 76.4], [84, 77.6], [72, 72]], 2.4, { r: 3, b: 0.7, z: 15.6 * s })), ...[0, 1, 2, 3, 4].map((i) => g.both((s) => g.plate(pena(20, 24 + i * 9.4, 25, 9, 32), 3, { b: 0, z: 15.4 * s }))), g.both((s) => g.plate([[346, 20], [356, 21], [351, 52], [343, 60]], 3, { r: 3, b: 0, z: 15.5 * s })))
  // travessas por dentro da alça e as almofadas de encosto da mão
  .union(...[0, 1, 2, 3, 4, 5].map((i) => g.box(104 + i * 38, 109 + i * 38, 58.6, 63, 23, { r: 1.4 })), g.both((s) => g.plate([[78, 70], [318, 69.6], [320, 71.4], [318, 73.4], [80, 74.2], [76, 72]], 1.6, { r: 1.4, b: 0.6, z: 14.8 * s })));
g.part('Alça e guarda-mão', frente.bevel({ width: 0.5, segments: 2, angle: 46 }), g.mark(g.mark(g.mark(pol, 'S', 152, -31, -23.4, 2.6, { font: 'sans', fill: '#d8d8d2' }), '1', 160, -31, -23.4, 1.6, { font: 'sans', fill: '#d8d8d2' }), 'R', 168, -31, -23.4, 2.6, { font: 'sans', fill: '#c0392b' }));
g.part('Defletor de calor', g.bar(rect(23.8, 29.6, 3).subtract(rect(21.6, 27.4, 2.2)), 62, 296).subtract(...Array.from({ length: 17 }, (_, i) => g.box(70 + i * 13, 77 + i * 13, -10, 10, 40, { r: 2.6 }))), O);
g.part('Ferragens do guarda-mão', [g.fix([[34, -28, 3, 'torx'], [334, -20, 3, 'torx', 40], [82, 9, 2.2, 'mola'], [262, 9, 2.2, 'mola']], 46.6), g.loop(356, -45, { w: 28, h: 12, r: 1.7 }), g.fix([[24, 72, 2.4, 'mola'], [350, 68, 2.2, 'mola']], 31)], M);
g.part('Parafusos da alça', [g.screw(...[[47.7, 24.1]][0], 15.4, 5, 'hex'), g.screw(...[[47.7, 24.1]][0], -15.4, 5, 'hex'), g.screw(...[[348.9, 54.9]][0], 15.4, 4.4, 'slot', 20), g.screw(...[[348.9, 54.9]][0], -15.4, 4.4, 'slot', 60)], M);
/* ---------- coronha, com a janela de ejeção só do lado direito ---------- */
let cor0 = g.plate([[-253.5, 32.6], [-170.9, 36.4], [-156.7, 22.6], [-145.3, 17.7], [-115.4, 17.6], [-106.1, 28], [12.1, 28.5], [17.8, 0.4], [35.6, -5.9], [24.2, -41.6], [18.5, -50.1], [15.7, -60.1], [-36.3, -61.9], [-75.5, -57.3], [-88.3, -60.9], [-128.9, -78.3], [-156.7, -84.2], [-227.9, -104], [-250.7, -105.6]], 45, { r: 4, b: 9, seg: 6 }).union(
  // tampa de cima, mais estreita, onde encosta o rosto
  g.plate([[-113.9, 15.1], [-105.4, 27.3], [11.4, 27.8], [15.7, 5.4], [12.8, -0.3], [-109.7, -1.3]], 40, { r: 4, b: 5, seg: 5 }));
cor0 = cor0.subtract(g.plate([[-99.7, 8.1], [5, 10.3], [5, -8.2], [-96.9, -9]], 30, { r: 3, b: 0, z: 20 }), g.bar(rect(27, 34, 4), -128, 40, { y: 1 }), g.plate([[-62, -22.3], [4.3, -21.8], [4.3, -100.1], [-62, -100.6]], 24.6, { r: 1, b: 0 }),
  // rebaixo da lateral
  g.both((s) => g.plate([[-219.3, 12.2], [-135.3, 4.3], [-126.8, -9.9], [-135.3, -35.6], [-160.9, -55.8], [-209.4, -68.9], [-216.5, -56.2]], 3, { r: 9, b: 0, z: 22.6 * s })), g.both((s) => g.plate([[-71.2, -22.3], [-64.1, -22.3], [-64.1, -40.8], [-71.2, -40.8]], 3, { r: 2, b: 0, z: 22.6 * s })))
  // asa de cinco penas em relevo dentro do rebaixo
  .union(g.both((s) => join([0, 1, 2, 3, 4].map((i) => g.plate(pena(-136 - i * 4, 0 - i * 10.4, 72 - i * 7.5, 12, 174 + i * 7.5), 2.6, { b: 1, seg: 3, z: 21.4 * s })))));
g.part('Coronha', cor0.bevel({ width: 0.5, segments: 2, angle: 46 }), g.brand(pol, ...[[-39.9, -17.8]][0], -22.5, 46, { model: 'ARARA', cal: '5,56x45', serial: 'FB-26-015', fill: '#8f9296' }));
let sola = g.plate([[-268.5, 27.5], [-264.9, 33.2], [-252.8, 33.3], [-250, -2.3], [-249.2, -59.3], [-250, -106.3], [-259.2, -103.5], [-264.2, -70.1]], 44, { r: 3, b: 7, seg: 5 });
sola = sola.subtract(...Array.from({ length: 9 }, (_, i) => g.box(-280, -266.4 + i * 0.6, 26 - i * 15, 31 - i * 15, 60, { r: 0.8 })));
g.part('Soleira', sola, bor);
g.part('Parafusos da soleira', [g.screw(0, 0, 0.001, 3.6, 'phillips', 20).rotate(0, -90, 0).move(-267.6, 31.6, 0), g.screw(0, 0, 0.001, 3.6, 'phillips', 60).rotate(0, -90, 0).move(-263.4, -98, 0), g.box(-266, -250, 33, 38, 15, { r: 1.6 }).subtract(...[0, 1, 2].map((i) => g.box(-263 + i * 4, -261 + i * 4, 36.6, 40, 30)))], aco);
// apoio de rosto que troca de lado: peça de encaixe, com serrilha e as duas presilhas
g.part('Apoio de rosto', [g.plate([[-104, 26.4], [10, 26], [14, 21], [12, 12], [-106, 11]], 42, { r: 3, b: 5, seg: 6 }).subtract(g.box(-120, 20, 0, 24.4, 38.6), ...Array.from({ length: 13 }, (_, i) => g.box(-92 + i * 7.6, -88.6 + i * 7.6, 25.4, 30, 26, { r: 0.8 }))), g.both((s) => join([-84, -8].map((x) => g.box(x - 6, x + 6, 11.6, 18.6, 3, { z: 20.6 * s, r: 1.2 }).subtract(...[-3, 0, 3].map((d) => g.box(x + d - 0.7, x + d + 0.7, 10, 20, 2, { z: 22.4 * s }))))))], pol);
g.part('Tampa da janela esquerda', [g.plate([[-96.9, 7.4], [2.1, 9.6], [2.1, -7.5], [-94, -8.3]], 2.4, { r: 3, b: 0.8, seg: 3, z: -22.4 }), ...[0, 1, 2, 3, 4].map((i) => g.bead([[-86 + i * 18, 5], [-78 + i * 18, -4]], -23.4, { w: 3.6, h: 1 }))], pol);
g.part('Argola da bandoleira', [g.wire([[-242, -2, 20], [-242, -2, 26], [-239, -30, 26], [-239, -30, 20]], 1.7), g.wire([[-242, -2, -20], [-242, -2, -26], [-239, -30, -26], [-239, -30, -20]], 1.7)], M);
g.part('Moldura da ejeção', [g.plate([[-99.7, 8.1], [5, 10.3], [5, -8.2], [-96.9, -9]], 3, { r: 3, b: 0.6, z: 21 }).subtract(g.plate([[-96.1, 5.6], [2.1, 7.4], [2.1, -5.4], [-93.3, -6.1]], 8, { r: 2, b: 0, z: 21 })), g.fix([...[[-96.9, 6.7], [2.8, 8.8], [2.8, -6.8], [-94, -7.5]].map(([x, y]) => [x, y, 1.2, 'rebite'])], 45, { side: 1 }), g.plate([[-106, 9], [-98, 9], [-98, -7], [-103, -5]], 5, { r: 1.6, b: 1.4, seg: 3, z: 23.6 })], M);
g.part('Pinos', [g.fix([[...[[7.8, -26.7]][0], 7, 'trava'], [...[[-205.8, 28.6]][0], 3.4, 'pino'], [...[[-170.2, 21.1]][0], 3.4, 'pino'], [-236, -88, 2.6, 'furo'], [-222, -88, 2.6, 'furo']], 45), g.both((s) => g.turn([[0, 10.4], [1.4, 10.4], [2.2, 9.6]], { bore: 8, seg: 48 }).rotate(0, -90 * s, 0).move(...[[7.8, -26.7]][0], 22 * s)), pino(...[[159.5, -39.1]][0], 2.6, 30)], M);
/* ---------- ferrolho visto pela janela ---------- */
g.part('Ferrolho', [g.box(-100, 4, -8.4, 10.4, 21, { r: 2.4 }).subtract(g.box(-34, 12, -14, 3, 13, { z: 8 })), g.turn([[-30, 6.4], [-3, 6.8], [0, 6.8]], { seg: 32 }), g.plate([[-96, -6], [-80, -6], [-72, 2], [-80, 8], [-96, 8]], 2.4, { r: 2, b: 0.8, z: 11 }), pino(-84, 1, 3.4, 25, { b: 0.7 }), g.box(-30, -1, 2, 6, 3, { z: 9.4, r: 0.8 }), ...[0, 1, 2, 3].map((i) => g.box(-62 + i * 6, -59.4 + i * 6, -5, 8, 1.6, { z: 11, r: 0.6 }))], g.mark(g.soot(aco, -4, 40, 0.4), '015', -48, -5.4, 10.6, 9));
g.part('Molas do ferrolho', DOIS.map((s) => g.spring(-190, -100, 7, 3, 0.7, 20, 7 * s)), aco);
/* ---------- poço do carregador, em chapa ---------- */
let poco = g.plate([[-76.9, -43.7], [-37, -42], [9.3, -44.5], [16.4, -67.2], [14.2, -95.8], [5, -80.2], [-39.9, -66.2], [-75.5, -55.1]], 34, { r: 2.4, b: 2.6, seg: 4 }).union(g.plate([[-71.2, -48], [7.1, -48.8], [4.3, -81.6], [-42.7, -81.9], [-47, -67.7]], 31, { r: 2, b: 1.6 }));
poco = poco.subtract(g.plate([[-62, -22.3], [4.3, -21.8], [8.5, -107.2], [-58.4, -107.7]], 24.6, { r: 1, b: 0 }));
poco = poco.union(g.both((s) => join([g.bead([[-66, -53], [4, -51]], 17 * s, { w: 3.4, h: 1.2 }), g.bead([[-34, -84], [2, -83]], 15.4 * s, { w: 3, h: 1.1 })])));
g.part('Poço do carregador', poco.bevel({ width: 0.4, segments: 2, angle: 44 }), g.mark(g.spots(M, DOIS.flatMap((s) => [[-62, -46, 2.4, s, 2], [-30, -45, 2.4, s, 2], [2, -45, 2.4, s, 2], [8, -62, 2.4, s, 2]])), '25 CART 5,56', -26, -61, -17.2, 38, { font: 'sans', fill: '#b1b2ae' }));
g.part('Rebites do poço', [g.fix([[-70, -47, 2, 'rebite'], [9, -56, 2, 'rebite']], 33.9), g.fix([[-34, -76, 1.8, 'rebite'], [-1, -76, 1.8, 'rebite']], 31)], aco);
g.part('Retém do carregador', [g.plate([[-72.6, -56.5], [-61.2, -57.9], [-52.7, -66.3], [-49.1, -80.6], [-52, -86.3], [-57.7, -83.5], [-59.1, -73.5], [-65.5, -67.9], [-73.3, -66.5]], 20, { r: 2, b: 1.6, seg: 3 }), ...[0, 1, 2, 3].map((i) => g.box(-54.6 + i * 0.9, -51 + i * 0.9, -66 - i * 3.4, -64.4 - i * 3.4, 21)), g.spring(-70, -60, -56, 2.6, 0.6, 5, 0)], M);
g.part('Seletor de rajada', [g.turn([[0, 5.6], [2, 6], [5, 5.4]], { seg: 32 }).rotate(0, 0, 90).move(...[[-139.6, -84.1]][0], 0), ...[0, 1, 2].map((i) => g.box(-158 + i * 5, -155.6 + i * 5, -93, -84, 17)), g.plate([[-159.5, -85.7], [-148.1, -84.1], [-132.5, -78.3], [-128.9, -85.4], [-133.9, -91.9], [-143.9, -94.8], [-153.8, -92]], 16, { r: 2.4, b: 2, seg: 3 })], M);
const c = g.mag({ x: -29, y: -19, len: 172, d: 63.4, w: 23.2, lean: 3.6, r: 3, ribs: [0.2, 0.5, 0.8], ribw: 3, rib: 0.8, rows: [0.36, 0.92], foot: [5, 1.6] });
g.part('Carregador', [c.body, c.foot, g.both((s) => g.plate([[-59, -8], [-34, -8], [-26, -11], [-24, -20], [-59, -20]], 1.6, { b: 0.4, z: 9.6 * s }))], g.mark(g.brand(g.metal('Anodizado', 0.2), ...c.at(120, 0).slice(0, 2), -11.8, 15, { look: 'emblema' }), '25', ...c.at(150, 0).slice(0, 2), 11.8, 10, { font: 'sans', fill: '#b1b2ae' }));
g.part('Penas do carregador', g.both((s) => join([0, 1, 2, 3, 4].map((i) => { const p = c.at(66 + i * 17, 0); return g.plate(pena(p[0] - 22, p[1] - 6, 44, 9, 18), 1.5, { b: 0.5, z: 11.5 * s }); }))), g.metal('Anodizado', 0.2));
const bal = { r: 4.8, len: 44.7, bullet: 2.85, tip: 12.7 }, r1 = g.round(-59, -12.6, -3, bal), r2 = g.round(-58.8, -20, 3.4, bal);
g.part('Estojos no carregador', [r1.shell, r2.shell], g.brass());
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
/* ---------- punho com três dedos, guarda-mato e gatilho ---------- */
const dedos = smooth2([[84, -34], [87.6, -43.9], [81.2, -57.5], [70.5, -75.4], [65.5, -96.8], [64.8, -120.3], [67.7, -135.9], [77.6, -145.8], [95.4, -151.4], [109.7, -152], [116.1, -147.7], [117.5, -135.6], [115.4, -127], [120.4, -119.2], [123.2, -111.3], [119.6, -103.5], [125.3, -94.9], [131.7, -88.5], [129.6, -80.6], [134.6, -72.1], [138.2, -64.2], [136.7, -53.5], [139.6, -33.6]], 4, true);
g.part('Punho', g.plate(dedos, 31, { b: 10, seg: 7 }), g.grip(g.brand(pol, ...[[102.5, -53.8]][0], 14.6, 12, { look: 'emblema' }), 'stipple', [[83.3, -59.6], [128.2, -59.3], [123.9, -82.1], [115.4, -100.7], [116.8, -120.6], [109.7, -142], [75.5, -136.6], [71.2, -113.8], [72.6, -85.3]]));
g.part('Tampa do punho', [g.plate([[69.8, -143.8], [76.9, -148.7], [95.4, -154.2], [110.4, -154.8], [113.9, -151.3], [110.4, -149.9], [95.4, -149.3], [78.3, -143.7]], 25, { r: 1.4, b: 1.4, seg: 3 }), pino(...[[109.7, -152]][0], 2.4, 28, { b: 0.6 })], M);
g.part('Ferragens do punho', [g.fix([[...[[109.7, -48]][0], 3.2, 'torx'], [...[[89.7, -132.2]][0], 2.6, 'mola']], 30.6), g.fix([[...[[137.4, -46.4]][0], 2.2, 'pino'], [...[[198, -48.8]][0], 2.2, 'pino']], 15.4)], aco);
g.part('Guarda-mato', g.strip([[136.7, -42.1], [138.9, -59.2], [145.3, -70.6], [160.9, -76.8], [190.9, -76.6], [200.8, -70.1], [201.5, -58], [196.5, -44.5]], 3.6, 14, { smooth: 5, b: 1.1 }), pol);
g.part('Gatilho', g.trigger(...[[160.9, -40.5]][0], { h: 31, w: 7, curve: 5.4, d: 6.4 }), L);
g.part('Seletor', [g.plate([[163.8, -43.4], [172.3, -43.3], [174.5, -49.7], [172.3, -59], [168.1, -61.8], [164.5, -56.2]], 9, { r: 2, b: 1.4, seg: 3 }), pino(...[[168.1, -44.7]][0], 4, 13)], L);
/* ---------- alavanca de armar, dentro do túnel ---------- */
g.part('Alavanca de armar', g.plate(smooth2([[189.4, 15.9], [190.9, 29.5], [194.4, 39.5], [195.8, 47.3], [190.9, 53.7], [198, 55.9], [205.1, 51.7], [205.8, 42.4], [203.7, 33.9], [212.2, 26.8], [216.5, 16.1]], 3, true), 9, { b: 2.4, seg: 4 }).subtract(...[0, 1, 2, 3].map((i) => g.box(198.6 + i * 2.6, 199.8 + i * 2.6, 40, 56, 20))), L);
g.part('Mola da alavanca', g.spring(108, 182, 17, 3, 0.65, 26), aco);
g.part('Trilho da alavanca', g.box(100, 292, 15.4, 18.4, 11, { r: 0.8 }).subtract(g.box(104, 288, 14, 20, 4.4, { r: 1 })), L);
/* ---------- miras no canal da alça ---------- */
g.part('Massa de mira', [g.box(338, 350, 68, 71, 8.6, { r: 0.4 }), g.turn([[-3, 1.3], [7.6, 1]], { seg: 20 }).rotate(0, 0, 90).move(344, 69, 0), g.both((s) => g.plate([[339, 69], [349, 69], [347.6, 79], [340.4, 79]], 1.4, { r: 1, b: 0.3, z: 3.6 * s })), extrudeShape(gearShape({ teeth: 8, radius: 3, depth: 0.5 }), 2.2, { axis: 'y', bevel: 0.3 }).move(344, 71, 0)], M);
g.part('Regulagem da mira', [g.knob(42, 72, 15.4, 5.6, 4.6, { turn: 20 }), g.knob(42, 72, -15.4, 5.6, 4.6, { turn: 70 }), g.fix([[344, 73, 2.6, 'fenda', 30]], 31)], M);
g.part('Alça de mira', [g.box(36, 48, 67, 71, 8.6, { r: 0.4 }), g.bar(circle(4.1, 40).subtract(circle(1.5, 28)), 40.6, 43.4, { y: 76.6, b: 0.4 }), g.box(40.6, 43.4, 70, 74, 4, { r: 0.4 })], M);
/* ---------- cano com anéis e quebra-chamas ---------- */
g.part('Cano', g.barrel([[-1, 10.4], [60, 10.4], [62, 9], [300, 8.4], [384, 8.2], ...Array.from({ length: 12 }, (_, i) => [[385.4 + i * 4.4, 7.2], [386 + i * 4.4, 8.9], [388 + i * 4.4, 8.9], [388.6 + i * 4.4, 7.2]]).flat(), [439, 7.2], [439.4, 9.8], [447, 9.8], [447.4, 7]], 5.56), g.soot(g.heat(g.lathed(O), 376, 440, 0.45), 470, 60, 0.6));
g.part('Anel de mola do cano', [g.wire([[418, 9.4, 0], [418, 4, 8.6], [418, -6, 7.4], [418, -9.2, 1], [418, -6, -7.4], [418, 4, -8.6], [418, 9, -1.4]], 0.9, { seg: 10 }), g.turn([[372, 10], [373, 11.2], [380, 11.2], [381, 10]], { bore: 8.4, seg: 48 })], aco);
g.birdcage(446, { r: 10.6, len: 42, bore: 5.6, look: g.soot(M, 486, 34, 0.7) });
/* ---------- bipé dobrado ao longo da alça ---------- */
const perna = (s) => join([g.plate([[81.2, 30.1], [273.5, 28.7], [331.9, 29.1], [339, 27], [339, 20.6], [331.9, 18.4], [287.7, 20.2], [81.2, 23]], 4.6, { r: 2, b: 1.2, seg: 3, z: 20.6 * s }).subtract(...[0, 1, 2, 3].map((i) => g.box(100 + i * 44, 126 + i * 44, 24, 26.6, 12, { z: 20.6 * s, r: 1.2 }))), g.pin(...[[335.4, 24.2]][0], 7.4, 6.4, { b: 1.2 }).move(0, 0, 20.6 * s), g.plate([[277.7, 30.8], [327.6, 31.2], [330.4, 17], [277.7, 19.5]], 6.4, { r: 3, b: 1.6, seg: 3, z: 20.6 * s }), g.spring(286, 318, 25.6, 2.6, 0.6, 9, 24.6 * s), g.fix([[...[[335.4, 24.2]][0], 4.4, 'fenda', 30]], 48.4, { side: s }), g.box(272, 282, 18, 32, 3, { z: 24.6 * s, r: 1.2 })]);
const sapata = (s) => g.plate([[58.4, 39.9], [69.8, 42.1], [80.5, 37.2], [83.3, 28.7], [83.3, 20.1], [79.8, 8.7], [71.2, 7.2], [59.8, 14.3], [62.7, 25.7]], 9, { r: 2.4, b: 2.6, seg: 4, z: 21.4 * s }).subtract(...[0, 1, 2, 3, 4].map((i) => g.box(56, 90, 12 + i * 6, 14.4 + i * 6, 3, { z: 26 * s, r: 0.8 })));
g.part('Perna direita', perna(1), M);
g.part('Perna esquerda', perna(-1), M);
g.part('Sapata direita', sapata(1), bor);
g.part('Sapata esquerda', sapata(-1), bor);
g.part('Presilha das pernas', [g.both((s) => g.plate([[196, 13], [214, 13], [214, 34], [208, 37], [200, 36], [196, 31]], 2.4, { r: 2, b: 0.8, seg: 3, z: 25.4 * s }).subtract(g.box(190, 220, 17, 32, 1.6, { z: 24.4 * s })))], M);
g.part('Eixo do bipé', pino(...[[335.4, 24.2]][0], 3.4, 50, { b: 0.8 }), aco);
/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -29, -20, 0, ['Carregador', 'Penas do carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -20, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', ...[[198, 22.4]][0], 0, ['Alavanca de armar']);
g.joint('eixo_gatilho', ...[[156.7, -40.6]][0], 0, ['Gatilho']);
g.joint('eixo_seletor', ...[[168.1, -44.7]][0], 0, ['Seletor']);
g.joint('eixo_retem', ...[[-65.5, -60.7]][0], 0, ['Retém do carregador']);
g.joint('eixo_perna_direita', ...[[335.4, 24.2]][0], 20, ['Perna direita', 'Sapata direita']);
g.joint('eixo_perna_esquerda', ...[[335.4, 24.2]][0], -20, ['Perna esquerda', 'Sapata esquerda']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 489, 0);
g.socket('soquete_ejecao', -46, 2, 24);
g.socket('soquete_mira', 42, 76.6);
g.socket('soquete_mao_direita', ...[[95.4, -90.9]][0]);
g.socket('soquete_mao_esquerda', ...[[277.7, -26.8]][0]);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -26, x: -2 }, { y: -110, x: -8 }, { y: -240, x: -20, rz: 8 }, { y: -430, x: -46, rz: 18 }], seat: { y: -5 } },
  bolt: { joint: 'eixo_ferrolho', travel: 92, over: 2, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -92 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -13 } },
  latch: { joint: 'eixo_retem', press: { rz: 9 } },
  select: { joint: 'eixo_seletor', fire: { rz: 28 }, auto: { rz: -28 }, stops: [{ rz: 28 }, { rz: -28 }] },
  shell: { joint: 'eixo_capsula', at: { x: -46, y: 3, z: 18 }, speed: [-0.5, 1.4, 3.1] },
  rate: 950, auto: true, kick: 0.85, tilt: { rx: 30, rz: 10 },
});
const abre = (s) => [[0, { rz: 0, rx: 0 }], [0.45, { rz: 94, rx: 0 }], [0.6, { rz: 94, rx: -19 * s }], [1.8, { rz: 94, rx: -19 * s }], [1.95, { rz: 94, rx: 0 }], [2.4, { rz: 0, rx: 0 }]];
g.anim('Abrir o bipé', { cues: [[0.45, 'clique'], [0.6, 'clique'], [2.4, 'clique']] }, { eixo_perna_direita: abre(1), eixo_perna_esquerda: abre(-1) });
// clarão, bala, cápsula e sons de manuseio; o disparo usa o cano e a cadência desta arma
kitArma('m4a1');
som('Disparo', { modelo: 'm4a1', cano: 488, cadencia: 950, quando: ['tiro'] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Poço do carregador': -0.08 });
