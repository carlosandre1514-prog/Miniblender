// ARAPONGA 5,56 (bullpup de corpo inteiriço, no estilo da AUG), 5,56×45 mm. 790 mm, cano de 508 mm, 30 tiros, luneta curta na alça. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Araponga', { finish: 'Anodizado', stock: 'Verde', stockColor: '#4b5138', wear: 0.3 });
const cor = param('cor', 'Verde', { options: ['Verde', 'Preta', 'Areia'], label: 'Cor do corpo' });
const pol = g.polymer({ Verde: '#474d38', Preta: '#2b2d31', Areia: '#8a785c' }[cor], 0.48), M = g.metal(undefined, 0.2), F = g.metal('Fosfatizado', 0.15), aco = g.steel('#7f8386', 0.33), bor = g.rubber();
const O = g.metal('Oxidado', 0.26), DOIS = [1, -1], pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
// onda: o canto da araponga em arcos que se abrem, usado na coronha, no punho e no carregador
const onda = (cx, cy, r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + ((a1 - a0) * i) / n) * DEG; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
/* ---------- corpo de polímero: coronha, punho e guarda da mão numa peça só ---------- */
let corpo = g.plate([[111.1, 12.8], [103.6, 22], [-233.2, 20.4], [-247.2, 19.3], [-263.3, 10.8], [-269.4, -1.8], [-260.4, -45.2], [-235.7, -129.7], [-225.2, -143.2], [-187.2, -145.9], [-172.1, -141.5], [-164.7, -132.6], [-171.9, -120.3], [-166.5, -113.3], [-121.1, -84.4], [-107.1, -77.8], [-21.4, -67.8], [-12, -61.8], [-7.6, -47.9], [49.3, -40.2], [114.7, -36.9]], 44, { r: 5, b: 9, seg: 6 }).union(
  // volume do poço do carregador, mais largo
  g.plate([[-1.2, -14.1], [-118.7, -15.1], [-119.4, -79.5], [-21.2, -69.3], [-10.7, -60.1], [-5.3, -42.1]], 50, { r: 8, b: 8, seg: 6 }),
  // punho grosso e a guarda fina que fecha a mão inteira
  g.plate(smooth2([[114.9, -14.9], [30.5, -16.9], [42.4, -35.6], [63.7, -42.2], [69.2, -59.5], [54.3, -77.2], [42.4, -104.6], [39.9, -126.9], [47.3, -140.8], [63.5, -144.9], [96.2, -143.6], [103.9, -130.8], [90.8, -126.3], [84.7, -116.2], [87.4, -101.7], [99.7, -76.5], [115, -61.9], [118.6, -42.6]], 3, true), 34, { b: 11, seg: 7 }),
  g.plate([[243.7, -17.1], [233.9, -13.7], [118, -14.5], [101, -16.8], [105, -46], [135, -36.5], [160.2, -37], [169.6, -42.8], [168.9, -54.6], [121.3, -120.6], [106.6, -127.3], [84.8, -128.7], [85.5, -145.1], [102.4, -142.8], [126.8, -137.9], [136, -130.4], [193.4, -50.5], [204.8, -41.9], [236.1, -29.9]], 27, { r: 4, b: 6, seg: 5 }));
corpo = corpo.subtract(g.bar(rect(26, 29, 4), -210, 200, { y: -1.4 }), g.plate([[-27.1, -25.5], [-92.9, -25.7], [-77.6, -98.9], [-12.9, -90.2]], 24.8, { r: 2, b: 0 }),
  // janela de ejeção do lado direito; do esquerdo ela é tampada
  g.box(-62, -4, -8, 13, 28, { z: 24, r: 2.4 }),
  // vinco comprido da emenda das metades, encaixe da caixa de alumínio e o recorte do botão de desmontar
  g.both((s) => g.bar(shape([[-1, -0.7], [1, -0.7], [1, 0.7], [-1, 0.7]]), -238, 96, {}).move(0, -21, 22.2 * s)), g.both((s) => g.plate([[-122, 17.6], [-70, 17.4], [-70, 21.4], [-122, 21.6]], 3, { r: 1.4, b: 0, z: 20 * s })), g.both((s) => g.plate([[104, -14.6], [234, -14], [234, -17], [104, -18]], 2, { r: 1, b: 0, z: 13.4 * s })))
  // arcos do canto na coronha, em relevo crescente
  .union(g.both((s) => join([0, 1, 2, 3, 4].map((i) => g.bead(onda(-132, -58, 24 + i * 15, i > 3 ? 124 : 112 - i * 1.5, 168 + i * 3), 21.8 * s, { w: 5.4 - i * 0.5, h: 1.7, flat: 0.35, smooth: 0 })))), g.both((s) => g.plate([[66, -20], [84, -20], [84, -35], [66, -35]], 1.6, { r: 2.4, b: 0.7, z: 17 * s })));
g.part('Corpo', corpo.bevel({ width: 0.5, segments: 2, angle: 46 }), g.brand(g.grip(pol, 'stipple', [[67.9, -73], [54.8, -81], [42.1, -114.1], [44.8, -134.1], [63, -141], [90.7, -137.3], [81.8, -118.1], [87.9, -93.8]], { pitch: 1.4 }), -44, 20, -21.8, 58, { model: 'ARAPONGA', cal: '5,56x45', serial: 'FB-26-016', fill: '#b9b7a4' }));
g.part('Soleira', g.plate([[-259.1, 14.5], [-267.9, 10.2], [-274.5, -4.8], [-265.4, -49], [-240.8, -132], [-231.2, -145.5], [-220.4, -144.1], [-230.3, -129], [-254.2, -44.4], [-263.1, -1.7]], 43, { r: 3, b: 6, seg: 5 }).subtract(...Array.from({ length: 13 }, (_, i) => g.box(-290, -272.6 + Math.max(0, i - 4) * 2.7, 0 - i * 10.4, 4 - i * 10.4, 60, { r: 0.9 }))), bor);
g.part('Parafusos da soleira', [g.fix([[-247, 8, 2.8, 'phillips'], [-225, -135, 2.8, 'phillips', 40]], 43.6), g.box(-256, -238, 17.6, 23, 15, { r: 2 }).subtract(...[0, 1, 2].map((i) => g.box(-253 + i * 5, -250.6 + i * 5, 21.4, 25, 30)))], M);
g.part('Tampa da ejeção', [g.plate([[-65, -10], [-1, -10], [-1, 15], [-65, 15]], 2.4, { r: 3, b: 0.8, seg: 3, z: -22.6 }), ...[0, 1, 2, 3].map((i) => g.bead(onda(-14, -7, 8 + i * 8, [100, 100, 130, 146][i], 172), -23.6, { w: 3, h: 1.1, smooth: 0 }))], pol);
g.part('Moldura da ejeção', g.box(-65, -1, -11, 16, 2.4, { z: 21.6, r: 1 }).subtract(g.box(-62, -4, -8, 13, 8, { z: 22, r: 1.4 })).union(g.fix([[-63.6, 14.6, 1.1, 'rebite'], [-2.4, 14.6, 1.1, 'rebite'], [-2.4, -9.6, 1.1, 'rebite'], [-63.6, -9.6, 1.1, 'rebite']], 45.4, { side: 1 })), M);
g.part('Botão da coronha', [g.fix([[...[[-98, -57.8]][0], 5, 'trava'], [-112, -72, 2.4, 'mola']], 50), g.fix([[...[[-213.8, -134.6]][0], 3.4, 'furo'], [-186, -138, 2.4, 'furo']], 44), g.fix([[...[[117.2, -31.8]][0], 2.6, 'mola']], 34)], M);
g.part('Argola traseira', [g.wire([...[[-216.8, -31.5], [-226.4, -29.7], [-235.3, -45], [-231.2, -69.5], [-222.6, -69.9], [-215.8, -50.2]]].map(([x, y]) => [x, y, -25]), 2, { closed: true }), pino(...[[-229, -45.7]][0], 4.6, 49, { b: 1 })], F);
/* ---------- caixa de alumínio com a alça da luneta ---------- */
let caixa = g.plate([[264.2, 5.3], [252.4, 11.6], [229.8, 16.3], [120, 17.2], [110.9, 14.4], [115.5, -19.5], [236.4, -20.4], [260.8, -15.5]], 38, { r: 3, b: 4, seg: 4 });
caixa = caixa.subtract(g.bar(circle(11.4, 48), 2, 232), g.both((s) => g.plate([[222.3, 2], [125.1, 2.2], [125.7, -2.4], [223, -2.6]], 6, { r: 2.2, b: 0, z: 19 * s })), g.both((s) => g.plate([[223.7, -8], [126.5, -7.8], [127, -11.7], [224.2, -11.9]], 5, { r: 1.8, b: 0, z: 19 * s })));
const haste1 = smooth2([[244.5, 12.1], [230.3, 24.2], [215.3, 42.6], [205.1, 60], [188.2, 57.7], [189.4, 48.5], [204, 33.2], [214.4, 14.3]], 3, true), haste2 = smooth2([[158, 14.5], [135.8, 16.2], [116.1, 16.6], [113.1, 33.5], [100, 48.9], [78.3, 58.6], [92.9, 66.8], [107.8, 61], [123.9, 45.9], [137, 30.4], [152.1, 23.1]], 3, true);
caixa = caixa.union(g.plate(haste1, 22, { b: 5, seg: 4 }), g.plate(haste2, 22, { b: 5, seg: 4 }),
  // nervura do trilho de cima, degraus de encaixe e a cinta da frente
  g.box(122, 214, 13, 20, 13, { r: 2 }), ...[0, 1, 2, 3, 4, 5].map((i) => g.box(140 + i * 13, 146 + i * 13, 18, 21.4, 12, { r: 1 })), g.both((s) => g.bar(shape([[0, -1.8], [1.4, -0.8], [1.4, 0.8], [0, 1.8]]), 122, 244, { b: 0.3 }).rotate(s > 0 ? 0 : 180, 0, 0).move(0, -15.2, 18.9 * s)))
  .subtract(g.both((s) => g.plate([[212, 32], [226, 19], [214, 19], [204, 34]], 3, { r: 2, b: 0.8, z: 11 * s })), g.both((s) => g.plate([[118, 22], [134, 21], [122, 38], [115, 40]], 3, { r: 2, b: 0.8, z: 11 * s })));
g.part('Caixa e alça', caixa.bevel({ width: 0.5, segments: 2, angle: 44 }), M);
g.part('Ferragens da caixa', [g.fix([[116, 6, 2.6, 'allen'], [116, -10, 2.2, 'mola'], [231, 8, 2.4, 'mola'], [231, -14, 2.4, 'pino']], 38), g.fix([[222, 27, 2, 'mola'], [124, 27, 2, 'mola']], 22), g.both((s) => g.turn([[106, 3.4], [236, 3.4]], { y: 0, z: 14.4 * s, seg: 24 }))], aco);
g.part('Argola dianteira', [g.wire([[246, 20, -19], [256, 22, -21], [272, 40, -22], [270, 48, -22], [261, 48, -22], [246, 31, -21], [243, 23, -20]], 1.9, { closed: true, seg: 14 }), g.box(240, 250, 16, 24, 7, { z: -17, r: 1.6 })], F);
g.part('Tambor de encaixe do cano', [g.turn([[218, 13], [220, 15], [244, 15], [246, 13]], { bore: 10.6, seg: 64 }), g.plate([[275.7, -4.1], [238.9, -4.4], [239.2, -18.5], [246.4, -25.3], [274.5, -24.6], [279.1, -17.8]], 24, { r: 3, b: 3, seg: 4 })], M);
g.part('Botão do cano', g.plate([[265.7, 29], [252.8, 32], [240, 22.4], [233, 4.2], [236.2, -7.9], [248.7, -7.8], [258.1, 4.5], [266.1, 15]], 6, { r: 3, b: 1.6, seg: 3, z: -21 }).union(g.fix([[250, 12, 2.6, 'pino']], 48.6, { side: -1 }), ...[0, 1, 2, 3].map((i) => g.box(252 + i * 3.2, 253.6 + i * 3.2, 22, 31, 1.6, { z: -24, r: 0.5 }))), F);
/* ---------- luneta de 1,5× com blocos de mira de reserva em cima ---------- */
const ly = 68, tubo = g.turn([[-7, 15.4], [-4, 16.4], [30, 16.4], [34, 15], [96, 13.4], [102, 12.4], [122, 12.4], [124, 13.8], [140, 13.8], [142, 12.4], [168, 12.4], [174, 14.6], [202, 15], [204, 14]], { y: ly, seg: 72 });
g.part('Luneta', [tubo.subtract(g.turn([[-10, 13], [8, 12.6], [8.2, 0.02]], { y: ly, seg: 56 }), g.turn([[188, 0.02], [188.2, 11.6], [208, 12.4]], { y: ly, seg: 56 })), g.plate([[114, ly + 11], [150, ly + 11], [148, ly + 15.6], [116, ly + 15.6]], 10, { r: 1, b: 0.8 })], M);
g.part('Torres da luneta', [g.knob(0, 0, 0, 6.4, 7, { n: 24, slot: true, turn: 20 }).rotate(-90, 0, 0).move(132, ly + 13, 0), g.knob(132, ly, 12.4, 6.4, 8, { n: 24, slot: true, turn: 65 }), g.turn([[0, 7.6], [2, 7.6], [2.6, 7]], { seg: 40 }).rotate(0, -90, 0).move(132, ly, 11.6), g.turn([[0, 7.6], [2, 7.6], [2.6, 7]], { seg: 40 }).rotate(0, 90, 0).move(132, ly, -11.6), g.turn([[0, 5], [2, 5], [2.4, 4.4]], { seg: 32 }).rotate(0, 90, 0).move(132, ly, -13.8),  g.box(120, 123, ly + 15, ly + 19.6, 2.2, { r: 0.4 }), g.both((s) => g.box(141, 144, ly + 15, ly + 19.6, 1.6, { z: 2.6 * s, r: 0.4 }))], F);
g.part('Aros da luneta', [g.turn([[-8, 13.4], [-7.6, 16.8], [-2, 17], [-1.4, 16.2]], { y: ly, bore: 12.8, seg: 72 }), ...[2, 7, 12, 17, 22].map((x) => g.turn([[x, 16], [x + 0.6, 16.9], [x + 2.6, 16.9], [x + 3.2, 16]], { y: ly, bore: 15, seg: 72 })), g.turn([[200, 14.4], [201, 15.8], [206, 15.8], [207, 14.8]], { y: ly, bore: 12.2, seg: 72 }), g.turn([[70, 14.2], [71, 15], [75, 15], [76, 14.2]], { y: ly, bore: 13, seg: 72 })], g.lathed(M));
g.part('Lentes', [g.turn([[6, 0.02], [7, 12.7], [8.4, 12.7], [10, 0.02]], { y: ly, seg: 48 }), g.turn([[186.4, 0.02], [187, 11.7], [188.4, 11.7], [190.6, 0.02]], { y: ly, seg: 48 })], g.lens('#20384a'));
/* ---------- cano, bloco de gases, punho dobrável e quebra-chamas aberto ---------- */
g.part('Cano', g.barrel([[-1, 11], [30, 11], [32, 10], [246, 10], [248, 11.4], [284, 11.4], [286, 9.2], [308, 9], [452, 8.4], [466, 8.4], [466.4, 6.6], [484, 6.6]], 5.56), g.soot(g.heat(g.lathed(O), 300, 440, 0.45), 470, 56, 0.6));
g.part('Anéis do cano', [g.turn([[296, 10], [297, 11.4], [303, 11.4], [304, 10]], { bore: 8.8, seg: 56 }), g.turn([[452, 9.4], [453, 10.6], [462, 10.6], [463, 9.4]], { bore: 8.2, seg: 48 }), ...[0, 1, 2, 3, 4].map((i) => g.turn([[308 + i * 5, 9.2], [308.8 + i * 5, 9.9], [311 + i * 5, 9.9], [311.8 + i * 5, 9.2]], { bore: 8.4, seg: 48 }))], O);
g.part('Bloco de gases', [g.turn([[248, 13.4], [250, 14.4], [280, 14.4], [282, 13.4]], { bore: 11, seg: 56 }), g.bar(circle(6.4, 36), 222, 284, { y: 19 }), g.turn([[284, 7.4], [286, 8.2], [292, 8.2], [293, 7.4]], { y: 19, seg: 40 }), g.box(252, 278, 8, 20, 9, { r: 2 }), g.fix([[258, 14, 1.9, 'mola'], [272, 14, 1.9, 'mola']], 10), g.fix([[266, 0, 2.6, 'pino']], 29.4)], F);
g.part('Regulador de gases', [g.knob(0, 0, 0, 7.6, 8, { n: 16, slot: true }).rotate(0, 90, 0).move(292, 19, 0), g.box(286, 292, 24.6, 28, 4, { r: 0.8 })], g.soot(g.mark(aco, '0 1 2', 296, 26.8, 0.1, 7, { depth: 6 }), 298, 20, 0.5));
let freio = g.turn([[468, 9.6], [470, 11], [492, 11], [494, 9.6], [498, 9.6], [529, 11.6], [530, 10.8]], { seg: 64 }).subtract(g.bar(circle(4, 32), 462, 542), g.turn([[500, 6.6], [532, 7.4]], { seg: 32 }), ...[0, 120, 240].map((a) => g.box(502, 536, -2.6, 2.6, 30, { z: 15 }).rotate(a, 0, 0)));
g.part('Quebra-chamas', freio.bevel({ width: 0.3, segments: 2, angle: 46 }), g.soot(F, 529, 40, 0.75));
g.part('Trava do quebra-chamas', [g.fix([[481, 0, 2.2, 'mola']], 22.4), g.turn([[463.4, 9], [464, 10], [467, 10], [467.6, 9]], { bore: 8, seg: 40 })], aco);
g.part('Punho dianteiro', [g.post([[-131, 265, 297, 28, 2.6], [-124, 263, 298, 30, 2.5], [-104, 264.6, 295, 29, 2.4], [-84, 263, 296.6, 30, 2.4], [-62, 264.6, 294, 28.6, 2.4], [-42, 264, 295.6, 28, 2.6], [-30, 265, 294, 27, 3]], { cap: [3, 1.6], steps: 6, seg: 64 })], g.grip(pol, 'bars', [[262, -112], [299, -112], [299, -52], [262, -52]], { pitch: 5, depth: 0.9 }));
g.part('Ferragens do punho', [g.turn([[-4, 14], [-2, 15.6], [2, 15.6], [3, 14.6]], { seg: 48 }).rotate(0, 0, 90).move(279.4, -128, 0), g.screw(0, 0, 0.001, 4.4, 'slot', 30).rotate(90, 0, 0).move(279.4, -132.4, 0), g.turn([[-2, 14.4], [0, 15], [3, 15], [5, 13.6]], { seg: 48 }).rotate(0, 0, 90).move(279.6, -33, 0)], F);
g.part('Botão do punho', [g.lever(280, -22, 11.4, { len: 15, ang: 250, w: 7, r: 5.4, t: 3, ribs: 4 }), g.fix([[280, -22, 3.6, 'fenda', 40], [270, -12, 1.8, 'mola'], [290, -12, 1.8, 'mola']], 15.4, { side: -1 })], aco);
g.part('Dobradiça do punho', [g.plate([[262, -34], [298, -34], [294, -14], [284, -6], [272, -6], [264, -16]], 15, { r: 3, b: 2, seg: 3 }), pino(280, -22, 4, 21, { b: 0.8 })], F);
/* ---------- ferrolho ---------- */
g.part('Ferrolho', [g.box(-96, -2, -7, 12, 21, { r: 3 }).subtract(g.box(-30, 4, -8, 6, 12, { z: 9 })), g.turn([[-30, 6.4], [-3, 7], [0, 7]], { seg: 32 }), g.both((s) => g.bar(circle(5, 28), -96, 40, { y: 5, z: 13 * s })), g.box(-52, -44, 9, 15, 7, { r: 1.4 }), ...[0, 1, 2].map((i) => g.box(-90 + i * 7, -86.6 + i * 7, -5, 10, 1.8, { z: 10.6, r: 0.6 })), g.box(-26, -1, 3, 7, 3, { z: 6, r: 0.8 })], g.mark(g.soot(aco, -2, 40, 0.4), '016', -24, -4.4, 10.6, 10));
g.part('Molas do ferrolho', DOIS.map((s) => g.spring(-196, -98, 5, 4, 0.8, 18, 13 * s)), aco);
g.part('Alavanca de armar', [g.box(172, 194, 4, 11, 9, { z: -21, r: 2 }), g.plate([[172, 2], [194, 2], [198, 7.5], [194, 13], [172, 13]], 8, { r: 2.4, b: 2, seg: 3, z: -29 }).subtract(...[0, 1, 2, 3].map((i) => g.box(175 + i * 4.6, 177 + i * 4.6, 0, 16, 2, { z: -33 }))), g.fix([[190, 7.5, 2, 'mola']], 66.6, { side: -1 })], F);
/* ---------- carregador fumê com almofadas em losango ---------- */
const c = g.mag({ x: -54, y: -20, len: 168, d: 64, w: 25, lean: 1.5, straight: 60, radius: 520, r: 4, steps: 26, foot: [7, 2.4], lines: Array.from({ length: 6 }, (_, i) => ({ p: [[60 + i * 17, -27], [60 + i * 17, 27]], w: 3, h: 0.8 })) });
const almofadas = g.both((s) => join(Array.from({ length: 5 }, (_, j) => [-19, 0, 19].map((u) => { const p = c.at(68.5 + j * 17, u), q = c.at(69.5 + j * 17, u), a = Math.atan2(q[1] - p[1], q[0] - p[0]) / DEG; return g.plate(rect(12.4, 15.6, 2.4), 2.4, { b: 1.1, seg: 3, z: 12.4 * s }).rotate(0, 0, a).move(p[0], p[1], 0); })).flat()));
g.part('Carregador', [c.body, almofadas, g.both((s) => g.plate([[-84, -9], [-58, -9], [-50, -12], [-48, -21], [-84, -21]], 1.6, { b: 0.4, z: 10 * s }))], g.smoked('#4c402b', 0.62));
g.part('Base do carregador', c.foot, g.mark(pol, '30', ...c.at(170, 0).slice(0, 2), 13.6, 8, { font: 'sans', fill: '#d8d8d2' }));
const bal = { r: 4.8, len: 44.7, bullet: 2.85, tip: 12.7 }, fila = Array.from({ length: 9 }, (_, i) => { const p = c.at(8 + i * 15, -30, i % 2 ? 4.6 : -4.6); return g.round(p[0], p[1], p[2], bal); });
g.part('Estojos no carregador', fila.map((r) => r.shell), g.brass());
g.part('Balas no carregador', fila.map((r) => r.bullet), g.copper());
const fd = c.at(152, 0); g.part('Mola do carregador', g.box(-23, 23, -3, 3, 19, { r: 2 }).rotate(0, 0, 14).move(fd[0], fd[1], 0), F);
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
/* ---------- gatilho, trava de atravessar e retém ---------- */
g.part('Gatilho', g.plate(smooth2([[134.9, -35.7], [118.2, -39.5], [119.6, -61.3], [126.2, -63.5], [132, -60.4], [134.5, -49.9]], 3, true), 9, { b: 2.6, seg: 4 }).subtract(...[0, 1, 2, 3].map((i) => g.box(124, 134, -44 - i * 4, -42.4 - i * 4, 5, { r: 0.6 }))), pol);
g.part('Trava', g.box(94, 106, -34, -23, 41, { r: 1.8 }).subtract(g.both((s) => join([0, 1, 2, 3].map((i) => g.box(92, 108, -32.4 + i * 2.6, -31.2 + i * 2.6, 2, { z: 20.8 * s }))))), F);
g.part('Anel da trava', g.box(94.6, 105.4, -33.4, -23.6, 1.4, { z: -18.6, r: 1.6 }), g.paint('#a8231b'));
g.part('Retém do carregador', g.plate([[-93.6, -72.9], [-107.7, -73.2], [-121.6, -86.1], [-117.9, -90.3], [-105.8, -87], [-94.6, -88.7]], 22, { r: 2, b: 2, seg: 3 }).subtract(...[0, 1, 2, 3].map((i) => g.box(-122 + i * 5, -119.6 + i * 5, -96, -84 - i * 1.2, 30))), F);
/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -54, -20, 0, ['Carregador', 'Base do carregador', 'Mola do carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -20, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', 184, 7, -21, ['Alavanca de armar']);
g.joint('eixo_gatilho', ...[[125.6, -41.7]][0], 0, ['Gatilho']);
g.joint('eixo_seletor', ...[[102, -29.9]][0], 0, ['Trava', 'Anel da trava']);
g.joint('eixo_retem', ...[[-101.5, -72.4]][0], 0, ['Retém do carregador']);
g.joint('eixo_punho', 280, -22, 0, ['Punho dianteiro', 'Ferragens do punho']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 531, 0);
g.socket('soquete_ejecao', -34, 3, 24);
g.socket('soquete_mira', 100, 88);
g.socket('soquete_mao_direita', ...[[63.1, -95.6]][0]);
g.socket('soquete_mao_esquerda', 280, -80);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -28 }, { y: -110, x: -4 }, { y: -240, x: -14, rz: 6 }, { y: -430, x: -34, rz: 16 }], seat: { y: -5 } },
  bolt: { joint: 'eixo_ferrolho', travel: 94, over: 2, lock: true, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -96 } } },
  trigger: { joint: 'eixo_gatilho', pull: { x: -7 } },
  latch: { joint: 'eixo_retem', press: { rz: 8 } },
  select: { joint: 'eixo_seletor', fire: { z: 3 }, auto: { z: -3 }, stops: [{ z: 3 }, { z: -3 }] },
  shell: { joint: 'eixo_capsula', at: { x: -34, y: 3, z: 18 }, speed: [0.3, 1.4, 3.1] },
  rate: 700, auto: true, kick: 0.7, tilt: { rx: 30, rz: 10 },
});
g.anim('Dobrar o punho dianteiro', { cues: [[0.1, 'clique'], [0.6, 'clique'], [1.9, 'clique']] }, { eixo_punho: [[0, { rz: 0 }], [0.1, { rz: 0 }], [0.6, { rz: 84 }], [1.3, { rz: 84 }], [1.9, { rz: 0 }]] });
// clarão, bala, cápsula e sons de manuseio; o disparo usa o cano e a cadência desta arma
kitArma('m4a1');
som('Disparo', { modelo: 'm4a1', cano: 508, cadencia: 700, quando: ['tiro'] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Aros da luneta': 0.1, 'Moldura da ejeção': 0.1 });
