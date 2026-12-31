// JIBOIA 5,8 (bullpup com alça e carregador bem curvo, no estilo da QBZ-95), 5,8×42 mm. 745 mm, cano de 463 mm, 30 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Jiboia', { finish: 'Fosfatizado', stock: 'Preto', stockColor: '#2b2d31', wear: 0.3 });
const cor = param('cor', 'Preta', { options: ['Preta', 'Verde', 'Areia'], label: 'Cor do corpo' });
const pol = g.polymer({ Preta: '#2b2d30', Verde: '#3d4634', Areia: '#8a785c' }[cor]), M = g.metal(undefined, 0.2), L = g.metal('Anodizado', 0.15), aco = g.steel('#7f8386', 0.33), bor = g.rubber();
const O = g.metal('Oxidado', 0.26), DOIS = [1, -1], pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
// sela da jiboia: a mancha de cintura fina das costas da cobra, em contorno rebaixado com a ilha no meio
const laco = (x, y, k, m = 1) => smooth2([[-10, 4.6], [-4, 6.6], [4, 6.6], [10, 4.6], [7.6, 0], [10, -4.6], [4, -6.6], [-4, -6.6], [-10, -4.6], [-7.6, 0]], 3, true).map(([a, b]) => [x + a * k * m, y + b * k * (m < 1 ? m * 0.92 : 1)]);
const sela = (x, y, k, z) => g.both((s) => g.plate(laco(x, y, k), 3, { b: 0, z: z * s }).subtract(g.plate(laco(x, y, k, 0.72), 9, { b: 0, z: z * s })));
/* ---------- corpo ---------- */
let corpo = g.plate([[-253.7, 40.2], [-22.6, 33.8], [-11.3, 31], [2.8, 26.8], [2.8, -25.4], [-1.4, -39.5], [-17.6, -40.9], [-97.3, -43.7], [-172, -42.3], [-181.1, -47.9], [-186.1, -60.6], [-197.4, -71.9], [-252.3, -75.4]], 46, { r: 4, b: 7, seg: 6 }).union(
  g.plate([[-2.8, 26.8], [207.9, 31], [329.9, 33.8], [332.7, -18.3], [328.4, -23.3], [294.6, -25.4], [291.8, -19.7], [211.4, -21.1], [169.2, -26.1], [112.8, -35.9], [70.5, -35.9], [0, -26.8]], 45, { r: 3, b: 7, seg: 6 }),
  // costado reforçado por cima do carregador
  g.plate([[-245.3, 1.4], [-115.6, 0], [-105.7, -7], [2.8, -8.5], [2.8, -28.2], [-2.8, -40.2], [-97.3, -44.4], [-172, -43], [-179, -45.1], [-239.6, -45.1]], 50, { r: 5, b: 6, seg: 5 }),
  // ligação da guarda com o punho
  g.plate([[101.5, -50.7], [117, -47.9], [177.6, -70.5], [176.2, -87.4], [167, -83.2]], 15, { r: 2.4, b: 3, seg: 4 }), g.plate([[177.6, -19.7], [212.9, -18.3], [205.1, -80.4], [200.2, -88.1], [176.2, -88.1], [167, -83.9], [169.9, -76.1], [176.2, -59.2]], 28, { r: 4, b: 7, seg: 5 }));
corpo = corpo.subtract(g.bar(rect(27, 34, 4), -230, 60, { y: 2 }), g.bar(circle(12, 48), 40, 345), g.plate([[-95.9, -18.3], [-19.7, -18.3], [-19.7, -67.7], [-95.9, -67.7]], 27.4, { r: 2, b: 0 }), g.plate([[-81.8, 26.1], [-9.9, 24], [-9.9, 3.5], [-81.8, 3.5]], 30, { r: 3, b: 0, z: 25 }),
  g.both((s) => g.plate([[25.4, 16.9], [169.2, 19.7], [188.9, 9.9], [184.7, -21.1], [110, -29.6], [28.2, -21.1]], 3, { r: 8, b: 0, z: 22.4 * s })), g.both((s) => g.plate([[-225.5, 31], [-91.6, 27.5], [-91.6, 24], [-225.5, 26.8]], 4, { r: 1.6, b: 0, z: 23 * s })));
// selas ao longo da coronha e do painel do meio, da maior para a menor
corpo = corpo.subtract(...[0, 1, 2, 3, 4].map((i) => sela(-224 + i * 27, 17 - i * 0.2, 1.16 - i * 0.07, 23.2)), ...[0, 1, 2, 3, 4].map((i) => sela(54 + i * 27.4, -1.4 + i * 1.5, 1.12 - i * 0.09, 21.4)), g.both((s) => g.plate([[-150, -14], [-96, -13], [-94, -16], [-96, -26], [-150, -27], [-152, -24]], 3, { r: 2, b: 0, z: 25.2 * s })), g.both((s) => g.plate([[-222, -20], [-168, -19], [-168, -22], [-222, -23]], 3, { r: 1.2, b: 0, z: 25.2 * s })), g.both((s) => g.plate([[20, 25], [186, 26.6], [186, 24.8], [20, 23.2]], 2, { r: 0.8, b: 0, z: 22.4 * s })));
// moldura e lâminas inclinadas do guarda-mão: desenho nosso
corpo = corpo.union(g.both((s) => join(Array.from({ length: 11 }, (_, i) => g.plate([[213 + i * 8.2, 12], [216.4 + i * 8.2, 12], [220.4 + i * 8.2, -4], [216.4 + i * 8.2, -20], [213 + i * 8.2, -20], [217 + i * 8.2, -4]], 6, { r: 1, b: 1, z: 22.6 * s })))));
g.part('Corpo', corpo.bevel({ width: 0.5, segments: 2, angle: 46 }), g.brand(pol, 112, 17, -22.6, 56, { model: 'JIBOIA', cal: '5,8x42', serial: 'FB-26-021', fill: '#9a9da1' }));
g.part('Moldura do guarda-mão', g.both((s) => g.plate([[204, 17], [304, 18], [312, 10], [312, -16], [306, -23], [208, -24]], 1.8, { r: 4, b: 0.7, seg: 3, z: 22.2 * s }).subtract(g.plate([[208.6, 13], [301, 14], [307, 8], [307, -14], [303, -19], [212, -20.4]], 9, { r: 3, b: 0, z: 22.2 * s }))), pol);
g.part('Defletor de calor', g.bar(circle(11.8, 64).subtract(circle(10.6, 64)), 44, 332).subtract(...Array.from({ length: 13 }, (_, i) => [0, 60, 120].map((a) => g.pin(58 + i * 21, 0, 3.2, 40, { b: 0 }).rotate(a + (i % 2) * 30, 0, 0))).flat()), O);
g.part('Argola da bandoleira', [g.box(318, 328, -33, -21, 14, { r: 2 }), g.loop(323, -32, { w: 28, h: 12, r: 1.7 }), g.box(-246, -236, -80, -70, 14, { r: 2 }), g.loop(-241, -78, { w: 28, h: 12, r: 1.7 })], M);
/* ---------- alça de transporte ---------- */
let alca = g.plate([[-26.8, 32.4], [-11.3, 59.2], [-2.8, 86.7], [3.5, 91.6], [70.5, 89.5], [170.6, 82.5], [183.3, 74.7], [193.1, 57.8], [207.9, 32.4], [329.9, 34.5], [329.9, 22.6], [211.4, 19.7], [28.2, 16.9], [-14.1, 21.1]], 28, { r: 4, b: 6, seg: 5 });
alca = alca.subtract(g.plate([[26.1, 62], [31.7, 72.6], [42.3, 76.8], [158.6, 73.3], [169.9, 67], [184, 40.9], [181.8, 29.6], [31.7, 26.8], [26.1, 34.5]], 60, { r: 6, b: 0 }), g.both((s) => join([0, 1, 2, 3, 4].map((i) => g.plate([[220 + i * 20, 24], [232 + i * 20, 24], [236 + i * 20, 29.4], [224 + i * 20, 29.4]], 8, { r: 2, b: 0, z: 13 * s })))), g.bar(rect(8, 14, 1), -20, 330, { y: 94 }));
alca = alca.subtract(g.both((s) => g.plate([[10, 78], [22, 82], [150, 79], [170, 74], [170, 72], [150, 77], [22, 80], [11, 76]], 2, { r: 0.8, b: 0, z: 14 * s }))).union(...Array.from({ length: 7 }, (_, i) => g.box(36 + i * 16, 39 + i * 16, 71.4, 76.4, 14, { r: 1 })));
g.part('Alça de transporte', alca.bevel({ width: 0.5, segments: 2, angle: 46 }), pol);
g.part('Ferragens da alça', [g.fix([[14, 40, 3, 'torx'], [206, 40, 3, 'torx', 40], [322, 26, 2.6, 'torx', 20]], 27.6), g.fix([[-12, 34, 2.4, 'mola'], [188, 62, 2.2, 'mola']], 27)], M);
g.part('Trilho da alça', g.box(20, 172, 82, 88, 7.6, { r: 1 }).subtract(...Array.from({ length: 13 }, (_, i) => g.box(28 + i * 11, 32 + i * 11, 86, 92, 20))), g.metal('Anodizado', 0.25));
g.part('Moldura da ejeção', g.plate([[-84.6, 28.9], [-7, 26.8], [-7, 0.7], [-84.6, 0.7]], 3, { r: 3, b: 0.8, z: 23.6 }).subtract(g.plate([[-81.1, 25.4], [-10.6, 23.3], [-10.6, 4.2], [-81.1, 4.2]], 9, { r: 2, b: 0, z: 23.6 })), L);
g.part('Rebites da ejeção', g.fix([[-82.4, 27, 1.3, 'rebite'], [-9.4, 25, 1.3, 'rebite'], [-82.4, 3, 1.3, 'rebite'], [-9.4, 3, 1.3, 'rebite']], 50.2, { side: 1 }), M);
g.part('Defletor', g.plate([[-98, 2], [-87, 1], [-87, 28], [-93, 28]], 8, { r: 2, b: 2.4, seg: 4, z: 24.6 }), bor);
g.part('Soleira', g.plate([[-272.8, 29.6], [-267.8, 40.9], [-252.3, 43], [-249.5, 31], [-250.9, -71.2], [-253.7, -76.1], [-263.6, -76.1], [-272.1, -67.7], [-275.6, -25.4]], 46, { r: 3, b: 6, seg: 5 }).subtract(...Array.from({ length: 11 }, (_, i) => g.box(-280, -272.6, 26 - i * 9, 29 - i * 9, 60, { r: 0.6 }))), bor);
g.part('Parafusos da soleira', g.fix([[...[[-262.2, 31]][0], 2.6, 'torx'], [...[[-262.2, -67.7]][0], 2.6, 'torx', 40]], 46.6), M);
g.part('Eixos', [pino(...[[16.9, -25.4]][0], 9.4, 48, { b: 1.6, hole: 3.4 }), g.fix([[...[[16.9, -25.4]][0], 5, 'allen']], 47.6), g.fix([[...[[141, -18.3]][0], 2.6, 'pino'], [...[[312.9, -9.9]][0], 4, 'trava'], [...[[197.4, -16.9]][0], 2.6, 'mola'], [...[[84.6, -26.8]][0], 2.4, 'mola'], [...[[47.9, -28.2]][0], 2.4, 'pino']], 45.6), g.fix([[-206, -34, 3, 'torx'], [-60, -34, 2.6, 'mola'], [-248, 30, 2.8, 'torx', 40]], 47)], M);
g.part('Seletor', [pino(...[[-243.9, -26.1]][0], 6.6, 53, { b: 1.4 }), g.box(-250, -238, -29, -24, 56, { r: 1.4 }), g.both((s) => g.turn([[0, 10], [1.4, 10], [2, 9.2]], { bore: 6.8, seg: 48 }).rotate(0, -90 * s, 0).move(...[[-243.9, -26.1]][0], 23.4 * s))], g.mark(g.mark(g.mark(L, '0', -231.6, -21, 25.6, 1.8, { font: 'sans', fill: '#e6e6e0' }), '1', -230.4, -26, 25.6, 1.2, { font: 'sans', fill: '#c0392b' }), '2', -231.6, -31.4, 25.6, 1.8, { font: 'sans', fill: '#c0392b' }));
/* ---------- punho com frisos ---------- */
g.part('Punho', g.plate(smooth2([[63.4, -29.6], [114.2, -32.4], [111.4, -50.7], [107.8, -69.1], [105, -99.4], [102.9, -129.7], [98, -135.3], [76.1, -132.5], [55, -128.3], [55, -121.2], [64.8, -91.6], [71.2, -69.1], [73.3, -47.9]], 3, true), 31, { b: 9, seg: 7 }), g.grip(pol, 'bars', [[76.1, -67.7], [100.1, -69.1], [95.9, -117], [67.7, -112.8]], { pitch: 5.4, depth: 0.9 }));
g.part('Ferragens do punho', [g.plate([[53.6, -121.9], [98.7, -129.7], [104.3, -131.1], [102.2, -136], [76.1, -133.9], [52.2, -129]], 26, { r: 1.4, b: 1.4, seg: 3 }), g.fix([[...[[90.2, -42.3]][0], 2.8, 'torx']], 30.6), g.fix([[...[[62, -126.9]][0], 1.8, 'mola']], 27), g.plate([[163.5, -78.9], [208.6, -78.9], [211.4, -84.6], [208.6, -90.2], [169.2, -88.8]], 32, { r: 3, b: 3, seg: 4 }), g.fix([[...[[188.9, -84.6]][0], 2.2, 'torx']], 32.4)], pol);
g.part('Chapa do gatilho', [g.plate([[129.7, -26.8], [163.5, -26.1], [166.3, -31], [162.1, -35.2], [132.5, -35.9], [128.3, -31.7]], 16, { r: 1.4, b: 1 }), g.fix([[...[[159.3, -31]][0], 1.8, 'mola']], 17)], M);
g.part('Gatilho', g.trigger(...[[143.8, -26.8]][0], { h: 29, w: 7.6, curve: 5.4, d: 6.4 }), L);
/* ---------- miras ---------- */
g.part('Torre da massa', [g.plate([[290.4, 33.8], [297.4, 58.5], [306.6, 76.7], [307.3, 83.8], [325.6, 83.8], [325.6, 76.7], [324.2, 33.8]], 15, { r: 2.4, b: 2.4, seg: 4 }), g.bar(circle(8.4, 48).subtract(circle(5.6, 40)), [[307.3, 425.7]][0][0], [[325.6, 425.7]][0][0], { y: 90.4, b: 0.8 }), g.turn([[0, 1.4], [7.4, 1]], { seg: 20 }).rotate(0, 0, 90).move([[316.5, 425.7]][0][0], 82.6, 0), extrudeShape(gearShape({ teeth: 8, radius: 3, depth: 0.5 }), 2, { axis: 'y', bevel: 0.3 }).move([[316.5, 425.7]][0][0], 84, 0), g.fix([[...[[314.4, 52.2]][0], 4.4, 'allen'], [...[[308.7, 36.7]][0], 2, 'mola'], [...[[316.5, 69.1]][0], 1.8, 'pino']], 16), g.box(288, 332, 32, 38, 21, { r: 2 }), ...[0, 1, 2].map((i) => g.box(300 + i * 5, 302 + i * 5, 58, 62, 16, { r: 0.6 }))], M);
g.part('Alça de mira', [g.plate([[143.8, 28.9], [145.2, 46.5], [149.4, 51.5], [162.1, 51.5], [164.9, 46.5], [164.9, 28.9]], 17, { r: 2, b: 2, seg: 3 }), g.knob(...[[155.1, 38.8]][0], 8, 4.6, 5, { slot: true, turn: 30 }), g.fix([[...[[149.4, 33.8]][0], 1.6, 'mola'], [...[[160.7, 33.8]][0], 1.6, 'pino']], 17.6), g.fix([[...[[155.1, 38.8]][0], 3.4, 'fenda', 60]], 17.6, { side: -1 }), g.bar(circle(3.8, 40).subtract(circle(1.6, 28)), 11.4, 14.6, { y: 90, b: 0.4 }), g.box(9, 18, 84, 87.8, 7.6, { r: 0.5 }), g.box(11.4, 14.6, 85, 88, 5)], M);
g.part('Alavanca de armar', g.plate(smooth2([[107.1, 22.6], [108.5, 33.8], [112.8, 42.3], [119.8, 49.3], [128.3, 47.9], [129.7, 40.9], [125.5, 32.4], [126.9, 22.6]], 3, true), 12, { b: 3, seg: 4 }).subtract(...[0, 1, 2, 3].map((i) => g.box(108 + i * 5, 110 + i * 5, 41, 60, 9))), L);
/* ---------- cano, regulador e quebra-chamas de janelas ovais ---------- */
g.part('Cano', g.barrel([[-1, 11], [34, 11], [36, 9.6], [200, 8.6], [334, 7.6], [424, 7], [424.4, 6.2], [440, 6.2]], 5.8), g.soot(g.heat(g.lathed(O), 330, 410, 0.45), 424, 46, 0.6));
g.part('Bloco de gases', [g.turn([[332, 9.6], [334, 10.6], [344, 10.6], [345, 9]], { bore: 7.4, seg: 48 }), g.turn([[352, 9], [353, 10], [360, 10], [361, 9]], { bore: 7, seg: 48 }), g.box(338, 358, -16, -8, 7, { r: 1.4 }), g.turn([[330, 5.4], [346, 5.4], [347, 4.4]], { y: 16, seg: 32 }), g.fix([[342, -12, 1.8, 'mola'], [354, -12, 1.8, 'mola']], 8), g.turn([[372, 7], [373, 9], [377, 9], [378, 7]], { bore: 6.8, seg: 48 })], g.soot(M, 344, 30, 0.45));
g.part('Regulador de gases', [g.knob(0, 0, 0, 7.4, 6, { n: 16, slot: true }).rotate(0, 90, 0).move(345, 16, 0), g.lever(347, 16, 0, { len: 12, ang: 40, w: 4.6, r: 3.8, t: 2.6 })], g.soot(g.mark(aco, 'I II', 348, 23.8, 0.1, 5, { depth: 6 }), 350, 20, 0.5));
let freio = g.turn([[412, 8.4], [414, 9.6], [417, 9.6], [418, 8.4], [420, 8.4], [421, 9.6], [424, 9.6], [425, 9], [430, 10.4], [464, 10.8], [470, 9.4]], { seg: 64 }).subtract(g.bar(circle(3.6, 32), 400, 480), g.turn([[430, 6.8], [462, 6.8]], { seg: 32 }), ...[0, 90, 180, 270].flatMap((a) => [438, 452].map((x) => extrudeShape(rect(9, 5, 2.4), 12, { axis: 'z' }).move(x, 0, 9).rotate(a, 0, 0))));
g.part('Quebra-chamas', freio, g.soot(M, 470, 44, 0.75));
/* ---------- ferrolho ---------- */
g.part('Ferrolho', [g.box(-116, -3, -8, 12, 22, { r: 3 }).subtract(g.box(-36, 4, -9, 5, 12, { z: 10 })), g.turn([[-34, 6.4], [-4, 7], [-1, 7]], { seg: 32 }), g.box(-112, -20, 9, 19, 14, { r: 2 }), g.box(-30, -2, 2, 6.4, 3, { z: 6.6, r: 0.8 }), ...[0, 1, 2].map((i) => g.box(-106 + i * 7, -102.6 + i * 7, -5, 10, 1.8, { z: 11, r: 0.6 }))], g.mark(g.soot(aco, -4, 40, 0.4), '021', -72, 2, 11.1, 9));
g.part('Mola recuperadora', g.spring(-226, -118, 6, 6, 1.1, 18), aco);
/* ---------- carregador curvo com grade de nervuras ---------- */
const c = g.mag({ x: -57, y: -17, len: 216, d: 74, w: 25.4, lean: 5, straight: 46, radius: 360, r: 4, steps: 34, foot: [6, 2.4], lines: [...[-24, 0, 24].map((u) => ({ p: Array.from({ length: 15 }, (_, i) => [lerp(40, 206, i / 14), u]), w: 5, h: 1.3 })), ...[82, 122, 162].map((q) => ({ p: [[q, -33], [q, 33]], w: 5, h: 1.3 }))] });
g.part('Carregador', [c.body, c.foot, g.both((s) => g.plate([[-93, -6], [-62, -6], [-52, -10], [-48, -18], [-93, -18]], 1.6, { b: 0.4, z: 10 * s }))], g.mark(g.brand(pol, ...c.at(188, 12).slice(0, 2), -12.9, 12, { look: 'emblema' }), '30', ...c.at(188, 12).slice(0, 2), 12.9, 9, { font: 'sans', fill: '#b1b2ae' }));
g.part('Rebites do carregador', [[62, -12], [62, 12], [102, 12], [142, 12]].map(([q, u]) => { const p = c.at(q, u); return g.fix([[p[0], p[1], 1.8, 'rebite']], 25.4); }), M);
const bal = { r: 5.2, len: 41.8, bullet: 3, tip: 16.4 }, r1 = g.round(-86, -11.4, -3.4, bal), r2 = g.round(-85.8, -19.6, 3.8, bal);
g.part('Estojos no carregador', [r1.shell, r2.shell], g.steel('#6d5b3c', 0.36));
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.steel('#6d5b3c', 0.36));
g.part('Retém do carregador', g.plate([[-117, -45.1], [-100.1, -45.1], [-97.3, -50.7], [-104.3, -62], [-115.6, -60.6], [-119.8, -53.6]], 22, { r: 2, b: 2, seg: 3 }).subtract(...[0, 1, 2, 3].map((i) => g.box(-118, -109, -60 + i * 3, -58.6 + i * 3, 40))), L);
/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -57, -17, 0, ['Carregador', 'Rebites do carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -20, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', ...[[118.4, 31]][0], 0, ['Alavanca de armar']);
g.joint('eixo_gatilho', ...[[141, -25.4]][0], 0, ['Gatilho']);
g.joint('eixo_seletor', ...[[-243.9, -26.1]][0], 0, ['Seletor']);
g.joint('eixo_retem', ...[[-107.1, -46.5]][0], 0, ['Retém do carregador']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 471, 0);
g.socket('soquete_ejecao', -46, 12, 25);
g.socket('soquete_mira', 13, 90);
g.socket('soquete_mao_direita', ...[[86, -86]][0]);
g.socket('soquete_mao_esquerda', ...[[260.8, -11.3]][0]);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -28 }, { y: -110, x: -4 }, { y: -240, x: -14, rz: 6 }, { y: -430, x: -34, rz: 16 }], seat: { y: -5 } },
  bolt: { joint: 'eixo_ferrolho', travel: 94, over: 2, lock: true, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -60 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -14 } },
  latch: { joint: 'eixo_retem', press: { rz: 9 } },
  select: { joint: 'eixo_seletor', fire: { rx: 40 }, auto: { rx: 80 }, stops: [{ rx: 40 }, { rx: 80 }] },
  shell: { joint: 'eixo_capsula', at: { x: -44, y: 14, z: 18 }, speed: [-0.4, 1.4, 3.1] },
  rate: 650, auto: true, kick: 0.75, tilt: { rx: 30, rz: 9 },
});
// clarão, bala, cápsula e sons de manuseio; o disparo usa o cano e a cadência desta arma
kitArma('m4a1');
som('Disparo', { modelo: 'm4a1', calibre: 6, bala: 4.15, velocidade: 930, polvora: 1.8, cano: 463, cadencia: 650, quando: ['tiro'] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ Punho: 0.08 });
