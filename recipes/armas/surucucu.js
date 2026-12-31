// SURUCUCU 5,56 (bullpup de guarda inteira, no estilo da TAR-21), 5,56×45 mm. 720 mm, cano de 460 mm, 30 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Surucucu', { finish: 'Anodizado', stock: 'Verde', stockColor: '#3f4531', wear: 0.3 });
const cor = param('cor', 'Verde', { options: ['Verde', 'Preta', 'Areia'], label: 'Cor do corpo' }), ponto = param('mira', true, { label: 'Mira de ponto vermelho' });
const pol = g.polymer({ Verde: '#40452f', Preta: '#2b2d31', Areia: '#8a785c' }[cor], 0.52), pre = g.polymer('#232528', 0.48), M = g.metal(undefined, 0.2), F = g.metal('Fosfatizado', 0.15), aco = g.steel('#7f8386', 0.33), bor = g.rubber();
const O = g.metal('Oxidado', 0.26), DOIS = [1, -1], pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
// escama da surucucu: losango com a crista no meio; fileiras desencontradas que somem nas pontas
const escama = (x, y, k, z, s) => g.plate([[x - 7.6 * k, y], [x - 1, y + 4.7 * k], [x + 1, y + 4.7 * k], [x + 7.6 * k, y], [x + 1, y - 4.7 * k], [x - 1, y - 4.7 * k]], 2.8, { r: 0, b: 1.2, seg: 1, z: z * s });
const dorso = (x0, y0, cols, rows, k, z, inc = 0) => g.both((s) => join(Array.from({ length: rows }, (_, r) => Array.from({ length: cols - (r % 2) }, (_, i) => { const t = (i + (r % 2) / 2) / Math.max(1, cols - 1), e = k * (0.62 + 0.38 * Math.sin(PI * (0.12 + 0.76 * t))); return escama(x0 + (i + (r % 2) / 2) * 15.6 * k, y0 - r * 5 * k + (i + (r % 2) / 2) * inc, e, z, s); })).flat()));
/* ---------- corpo: coronha, punho, guarda e guarda-mão numa peça só ---------- */
let corpo = g.plate([[78.6, 35.5], [2.9, 43.6], [-20.7, 48], [-44.4, 51.2], [-217.1, 50.8], [-226.5, 43.3], [-239.8, 20.2], [-232, -83.6], [-225.1, -94.4], [-204.9, -96.9], [-184.6, -95.3], [-164.5, -83.6], [-145.1, -63.9], [-140.5, -55], [-120.9, -58.2], [-116.1, -67.6], [-19.6, -63.3], [-5.5, -55.7], [-1.7, -35.4], [17.1, -27.2], [37.4, -24.9], [79.2, -28.6]], 47, { r: 5, b: 8, seg: 6 }).union(
  g.plate([[344.8, 5.8], [184.2, 5.5], [183.9, 36.6], [69.1, 40.2], [63.9, 23.2], [64.4, -28], [86.7, -35.2], [98.3, -41.9], [181.9, -42.4], [211.8, -54.2], [219.8, -47.4], [319.7, -51.1], [327.1, -47], [336.3, -21.3], [346.2, -6.3]], 46, { r: 4, b: 8, seg: 6 }),
  // abas que cobrem o poço do carregador
  g.plate([[-0.5, -17.9], [-118, -9.6], [-131.3, -34], [-116.1, -67.6], [-19.6, -63.3], [-5.5, -55.7], [-0.3, -35.4]], 52, { r: 7, b: 7, seg: 5 }),
  g.plate(smooth2([[126.5, -27.4], [76.5, -25.2], [84.7, -34.6], [84.2, -48.1], [76.9, -62.3], [63.6, -81.4], [58.3, -96.9], [60.5, -111.1], [72.1, -125.1], [89.8, -135.8], [101.1, -126.2], [100.3, -115.4], [96.9, -103.3], [101.4, -85.7], [118.7, -59.9], [126.6, -45]], 3, true), 33, { b: 11, seg: 7 }),
  g.plate([[211.8, -54.2], [185.9, -36.3], [175.2, -43.1], [186.2, -57.9], [132.8, -121.2], [124.7, -124.6], [101.7, -114.7], [88.4, -134.4], [99.2, -140.4], [131.7, -146.8], [139.8, -143.4]], 27, { r: 4, b: 6, seg: 5 }));
const vao = g.plate([[189.4, -47], [181.3, -41.7], [140.1, -40.1], [125.3, -48.4], [118.7, -59.9], [101.4, -85.7], [96.9, -104.6], [101.7, -115.4], [126.1, -124.6], [132.8, -121.2], [185.5, -57.9]], 60, { r: 5, b: 0 });
corpo = corpo.subtract(vao, g.bar(rect(27, 34, 4), -216, 60, { y: 2 }), g.bar(circle(12, 48), 40, 380), g.plate([[-19.4, -18.1], [-81.5, -18.7], [-80.8, -86.2], [-18.7, -85.6]], 26, { r: 2, b: 0 }), g.box(-98, -4, -9, 12, 30, { z: 25, r: 2.4 }),
  // cinco respiros em seta e o vinco da emenda
  g.both((s) => join([0, 1, 2, 3, 4].map((i) => g.plate([[76 + i * 23, 16], [87 + i * 23, 16], [95 + i * 23, 8], [87 + i * 23, 0], [76 + i * 23, 0], [84 + i * 23, 8]], 12, { r: 1.4, b: 0, z: 24 * s })))),
  g.both((s) => g.plate([[-138, 47.6], [-34, 46.4], [40, 37], [40, 35.2], [-34, 44.6], [-138, 45.8]], 2, { r: 0.8, b: 0, z: 23 * s })), g.both((s) => g.plate([[-122, 19], [-112, 24], [-4, 24], [2, 19], [2, 17], [-5, 21.8], [-111, 21.8], [-121, 17]], 2, { r: 0.8, b: 0, z: 23.4 * s })),
  // rebaixos do guarda-mão e da coronha
  g.both((s) => g.plate([[323.3, -10.6], [208.7, -14.5], [216.9, -31.9], [225.1, -39.9], [314.2, -43.1], [320.9, -36.3]], 3, { r: 5, b: 0, z: 23 * s })), g.both((s) => g.plate([[-152.1, 27.8], [-219.6, 27.2], [-226.1, 6.9], [-218.5, -79.4], [-202.3, -86], [-182.1, -77.7], [-151.4, -43.7]], 3, { r: 8, b: 0, z: 23.4 * s })));
corpo = corpo.union(dorso(202, -13, 7, 5, 1, 21.6, -0.5), dorso(-212, 14, 4, 11, 0.92, 22), dorso(-100, -31, 5, 5, 0.94, 25.6, 0.9), g.both((s) => g.plate([[127.1, -18.6], [100.7, -16.9], [96.8, -27.7], [103.6, -35.7], [121.2, -36.9], [129.2, -28.7]], 1.8, { r: 5, b: 0.7, seg: 3, z: 23 * s })));
g.part('Corpo', corpo.bevel({ width: 0.5, segments: 2, angle: 46 }), g.brand(g.grip(pol, 'stipple', [[119.9, -43.7], [88.8, -38.6], [76.9, -65.7], [62.3, -91.5], [66.6, -114.4], [85.6, -126.4], [94.9, -115.5], [97.4, -91.1], [112, -65.4]], { pitch: 1.4 }), ...[[-76.6, 29.9]][0], -23.2, 60, { model: 'SURUCUCU', cal: '5,56x45', serial: 'FB-26-020', fill: '#a9aa94' }));
g.part('Soleira', g.plate([[-214.4, 51.5], [-222.5, 50.8], [-235.9, 41.2], [-251.2, 17.4], [-241.4, -86.4], [-233.2, -94.4], [-222.4, -95.7], [-225.5, -53.9], [-232.9, 13.5], [-225.1, 35.2]], 46, { r: 3, b: 6, seg: 5 }).subtract(...Array.from({ length: 13 }, (_, i) => g.box(-270, -245 + Math.abs(i - 5) * 0.9, 20 - i * 8.4, 23 - i * 8.4, 60))), bor);
g.part('Ferragens da coronha', [g.fix([[...[[-207.5, 35.4]][0], 2.8, 'torx'], [...[[-210.4, -84.8]][0], 2.8, 'torx', 40]], 46.4), g.fix([[...[[-179.6, -53.4]][0], 4, 'furo']], 47), g.loop(...[[-171.2, -85.7]][0], { w: 28, h: 12, r: 1.7, ang: 34 })], M);
g.part('Moldura da ejeção', g.box(-101, -1, -12, 15, 2.6, { z: 23.6, r: 1.2 }).subtract(g.box(-98, -4, -9, 12, 9, { z: 23, r: 1.6 })), F);
g.part('Tampa da ejeção', [g.box(-101, -1, -12, 15, 2.6, { z: -23.4, r: 1.2 }), ...[0, 1, 2, 3, 4, 5].map((i) => g.plate([[-90 + i * 13, -7], [-86 + i * 13, -7], [-80 + i * 13, 10], [-84 + i * 13, 10]], 1.8, { r: 1, b: 0.6, z: -24.6 }))], pre);
g.part('Parafusos da ejeção', g.fix([[-98.4, 12.6, 1.4, 'rebite'], [-3.6, 12.6, 1.4, 'rebite'], [-98.4, -9.6, 1.4, 'rebite'], [-3.6, -9.6, 1.4, 'rebite']], 50.4), M);
g.part('Defletor', g.plate([[-116, -10], [-104, -12], [-104, 16], [-110, 16]], 8, { r: 2, b: 2.4, seg: 4, z: 24.4 }), pre);
g.part('Pinos', [g.fix([[...[[22.9, 5.3]][0], 6.4, 'trava'], [...[[332.1, -10.5]][0], 3.4, 'torx'], [...[[71, -14.5]][0], 2.6, 'mola'], [...[[174.8, -6.7]][0], 2.6, 'torx', 30], [...[[7.6, -17.8]][0], 2.4, 'mola']], 45.6), g.fix([[...[[97.8, -131.6]][0], 2.6, 'torx'], [...[[200.9, -46.9]][0], 2.4, 'mola']], 27.4)], M);
g.part('Trava da desmontagem', [g.plate([[32.9, 14.2], [12.7, 15.3], [8.7, 9.2], [10.2, -2.9], [31.8, -4.1], [35.7, 4.1]], 2.4, { r: 4, b: 0.8, seg: 3, z: 23.6 }), g.plate([[32.9, 14.2], [12.7, 15.3], [8.7, 9.2], [10.2, -2.9], [31.8, -4.1], [35.7, 4.1]], 2.4, { r: 4, b: 0.8, seg: 3, z: -23.6 })], pre);
g.part('Trilho inferior', [g.rail(228, 318, -46, { side: 'down', base: 3.4 }), ...[236, 310].map((x) => g.screw(0, 0, 0.001, 2.4, 'torx', x).rotate(90, 0, 0).move(x + 2, -50.8, 0))], g.metal('Anodizado', 0.25));
g.part('Argola da bandoleira', [g.box(320, 330, -34, -22, 40, { r: 2 }), g.loop(325, -40, { w: 28, h: 12, r: 1.7 })], M);
/* ---------- cobertura da frente, com o rasgo da alavanca ---------- */
let cap = g.plate([[342.7, 9.1], [339.2, 24], [329.7, 31.3], [183.8, 42], [70.4, 44.9], [62.4, 39.4], [183.9, 29.8], [184.2, 5.5]], 35, { r: 3, b: 5, seg: 5 });
cap = cap.subtract(g.both((s) => g.plate([[316.3, 23.1], [196.1, 24.6], [196.2, 18.5], [316.3, 17]], 9, { r: 2.4, b: 0, z: 17 * s })), g.bar(circle(11, 40), 100, 380));
cap = cap.subtract(...Array.from({ length: 6 }, (_, i) => g.box(196 + i * 22, 208 + i * 22, 34 - i * 1.4, 60, 12, { r: 2 }))).union(...Array.from({ length: 7 }, (_, i) => g.box(185.6 + i * 22, 188.6 + i * 22, 38 - i * 1.6, 43 - i * 1.6, 22, { r: 1 })));
g.part('Cobertura do cano', cap.bevel({ width: 0.4, segments: 2, angle: 46 }), pre);
g.part('Tubo de gases', [g.bar(circle(7.6, 40), 96, 342, { y: 20 }), ...[0, 1, 2, 3].map((i) => g.turn([[186 + i * 40, 7.4], [187 + i * 40, 8.6], [192 + i * 40, 8.6], [193 + i * 40, 7.4]], { y: 20, seg: 40 }))], O);
g.part('Guia da alavanca', g.both((s) => g.box(192, 332, 17.4, 24.6, 1.4, { z: 14.4 * s, r: 0.6 }).subtract(g.box(196, 328, 19, 23, 9, { z: 14.4 * s }))), M);
g.part('Alavanca de armar', [g.plate([[325.7, 24.5], [306.8, 25], [304.1, 20.9], [306.9, 16.2], [325.8, 15.7]], 13, { r: 2, b: 2, seg: 3, z: -20 }), g.plate([[324.3, 25.8], [314.9, 26.4], [313.6, 14.9], [323.1, 14.3]], 6, { r: 2, b: 1.6, seg: 3, z: -28 }).subtract(...[0, 1, 2].map((i) => g.box(320.6 + i * 3, 322 + i * 3, 10, 30, 2, { z: -31 }))), pino(326, 21, 2.2, 8, { b: 0.5 }).move(0, 0, -20)], M);
g.part('Trilho superior', g.rail([[2.3, 110.4]][0][0], [[191.2, 112.2]][0][0], 40, { base: 3.4 }), g.mark(g.mark(g.metal('Anodizado', 0.25), 'T4', 40, 42, 10.6, 5), 'T10', 160, 42, 10.6, 6.4));
g.part('Parafusos da base', g.fix([[12, 37.4, 2.2, 'allen'], [96, 36.8, 2.2, 'allen', 30], [180, 36.2, 2.2, 'allen', 60]], 23), aco);
g.part('Base do trilho', g.plate([[[[2.3, 110.4]][0][0] - 1, 34], [[[191.2, 112.2]][0][0] + 1, 32], [[[191.2, 112.2]][0][0] + 1, 40.4], [[[2.3, 110.4]][0][0] - 1, 42]], 22, { r: 1, b: 1.4 }), pre);
/* ---------- cano ---------- */
g.part('Cano', g.barrel([[-1, 11], [34, 11], [36, 9.6], [200, 9], [344, 8.4], [348, 9.8], [356, 9.8], [358, 7.6], [424, 7.4], [424.4, 6.4], [440, 6.4]], 5.56), g.soot(g.heat(g.lathed(O), 340, 420, 0.45), 434, 46, 0.6));
g.part('Anéis do cano', [g.turn([[346, 8.6], [347.4, 11], [353, 11], [354.4, 8.6]], { bore: 8, seg: 56 }).subtract(...[0, 60, 120].map((a) => g.pin(350.2, 0, 1.4, 40, { b: 0 }).rotate(a, 0, 0))), g.turn([[384, 7.6], [385, 9.4], [388, 9.4], [389, 7.6]], { bore: 7.2, seg: 48 }), g.turn([[393, 7.6], [394, 9.4], [397, 9.4], [398, 7.6]], { bore: 7.2, seg: 48 })], O);
g.birdcage(424, { r: 11, len: 46, bore: 5.8, look: g.soot(F, 470, 34, 0.7) });
/* ---------- ferrolho ---------- */
g.part('Ferrolho', [g.box(-112, -3, -9, 12, 22, { r: 2.6 }).subtract(g.box(-36, 4, -10, 5, 12, { z: 10 }), ...[0, 1, 2, 3].map((i) => g.box(-108 + i * 6, -105.4 + i * 6, -7, 12, 2, { z: 11 }))), g.turn([[-34, 6.4], [-4, 7], [-1, 7]], { seg: 32 }), g.box(-30, -2, 2, 6.4, 3, { z: 6.6, r: 0.8 }), pino(-60, 2, 3, 23, { b: 0.6 })], g.mark(g.soot(aco, -4, 40, 0.4), '020', -74, -2, 11.1, 10));
g.part('Mola recuperadora', g.spring(-212, -114, 4, 6, 1.1, 17), aco);
/* ---------- carregador de aço com dois frisos ---------- */
const c = g.mag({ x: -50, y: -18, len: 186, d: 62.4, w: 23, lean: 5, straight: 84, radius: 460, r: 3, steps: 26, foot: [5, 1.6], lines: [...[-19, 19].map((u) => ({ p: [[52, u], [176, u]], w: 6, h: 0.9 })), { p: [[88, -8], [100, 0], [88, 8]], w: 3.4, h: 0.8 }, { p: [[108, -8], [120, 0], [108, 8]], w: 3.4, h: 0.8 }, { p: [[128, -8], [140, 0], [128, 8]], w: 3.4, h: 0.8 }] });
g.part('Carregador', [c.body, c.foot, g.both((s) => g.plate([[-80, -7], [-54, -7], [-46, -10], [-44, -19], [-80, -19]], 1.6, { b: 0.4, z: 9.6 * s }))], g.mark(g.brand(F, ...c.at(158, 0).slice(0, 2), -11.8, 14, { look: 'emblema' }), '30', ...c.at(160, 0).slice(0, 2), 11.8, 9, { font: 'sans', fill: '#b1b2ae' }));
const bal = { r: 4.8, len: 44.7, bullet: 2.85, tip: 12.7 };
const r1 = g.round(-80, -11.4, -3, bal), r2 = g.round(-79.8, -19, 3.4, bal);
g.part('Estojos no carregador', [r1.shell, r2.shell], g.brass());
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
/* ---------- gatilho, seletor e retém ---------- */
g.part('Chapa do gatilho', [g.plate([[164.4, -37.2], [138.7, -36.1], [133.3, -40.8], [136.1, -44.9], [163.1, -45.3], [167.1, -41.2]], 15, { r: 1.4, b: 1 }), g.fix([[...[[138.7, -40.8]][0], 1.8, 'mola']], 16)], M);
g.part('Gatilho', g.trigger(...[[153.5, -36.6]][0], { h: 27, w: 8, curve: 5, d: 6.4 }), M);
const alav = g.plate([[118.3, -24.8], [107.5, -23.6], [106.3, -33], [108.4, -47.8], [113.2, -49.1], [116.4, -34.3]], 4, { r: 2, b: 1.2, seg: 3 });
g.part('Seletor', [pino(...[[113, -30.3]][0], 5.4, 47, { b: 0.8 }), alav.move(0, 0, 24.6), alav.move(0, 0, -24.6), g.both((s) => g.turn([[0, 8.4], [1.4, 8.4], [2, 7.6]], { bore: 5.2, seg: 44 }).rotate(0, -90 * s, 0).move(...[[113, -30.3]][0], 23 * s))], M);
g.part('Retém do carregador', g.plate([[-117.5, -56.8], [-131.1, -54.3], [-139.1, -59.8], [-130.9, -66.4], [-120.1, -67.7]], 24, { r: 2, b: 2, seg: 3 }).subtract(...[0, 1, 2, 3].map((i) => g.box(-140, -100, -66 + i * 3, -64.6 + i * 3, 9, { z: 0 }))), M);
g.part('Retém do ferrolho', [g.plate([[-54.3, -40], [-67.8, -39.5], [-70.4, -44.2], [-67.7, -50.9], [-55.5, -50.8], [-52.2, -45.4]], 3, { r: 2, b: 1, seg: 3, z: -26.6 }), g.plate([[-54.3, -40], [-67.8, -39.5], [-70.4, -44.2], [-67.7, -50.9], [-55.5, -50.8], [-52.2, -45.4]], 3, { r: 2, b: 1, seg: 3, z: 26.6 }), g.fix([[...[[-56.9, -45.4]][0], 1.6, 'pino']], 57)], M);
/* ---------- miras de reserva e mira de ponto vermelho ---------- */
g.part('Massa de mira', [g.box(178, 190, 43, 48, 15, { r: 1 }), g.both((s) => g.plate([[179, 47], [189, 47], [187, 58], [181, 58]], 2, { r: 1.4, b: 0.5, z: 5.6 * s })), g.turn([[0, 1.3], [9, 1]], { seg: 20 }).rotate(0, 0, 90).move(184, 47, 0), g.fix([[184, 45.4, 2, 'allen']], 16)], M);
g.part('Alça de mira', [g.box(4, 14, 43, 48, 15, { r: 1 }), g.bar(circle(5, 36).subtract(circle(1.4, 24)), 7, 10, { y: 53.4, b: 0.5 }), g.box(7, 10, 46, 50, 5), g.knob(9, 46, 8, 3.4, 3.4, { slot: true }), g.fix([[12, 45, 1.6, 'mola']], 15.6, { side: -1 })], M);
if (ponto) {
  let hood = g.plate([[70, 44], [152, 44], [152, 60], [146, 74], [96, 82], [84, 82], [76, 68], [70, 64]], 40, { r: 3, b: 4, seg: 4 });
  hood = hood.subtract(g.bar(rect(29, 23, 3), 60, 170, { y: 65 }), g.plate([[102, 90], [118, 60], [160, 60], [160, 90]], 60, { r: 2, b: 0 }));
  hood = hood.subtract(g.both((s) => g.plate([[80, 50], [100, 50], [100, 74], [90, 76], [80, 66]], 3, { r: 2, b: 0, z: 20.4 * s })), ...[0, 1, 2, 3].map((i) => g.box(84 + i * 4.4, 86.4 + i * 4.4, 79, 90, 26, { r: 0.6 })));
  g.part('Mira de ponto vermelho', [hood.bevel({ width: 0.4, segments: 2, angle: 46 }), g.box(66, 140, 42, 48, 33, { r: 1.4 }), g.fix([[76, 47, 2.6, 'allen'], [110, 54, 2.2, 'torx'], [92, 60, 2.6, 'fenda', 30]], 40), g.knob(146, 62, 17.4, 4.4, 3.4, { slot: true, turn: 20 }), g.box(72, 82, 38, 45, 38, { r: 2 }), g.knob(77, 41.6, -19, 5.4, 5, { slot: true }), cylinder(6, 5, { segments: 36, bevel: 0.8 }).rotate(90, 0, 0).move(124, 52, 20), cylinder(6, 5, { segments: 36, bevel: 0.8 }).rotate(90, 0, 0).move(140, 52, 20)], M);
  g.part('Lente da mira', g.bar(rect(29, 23, 3), 90, 92, { y: 65 }), g.lens('#3a1410'));
}
/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -50, -18, 0, ['Carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -20, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', 320, 21, -20, ['Alavanca de armar']);
g.joint('eixo_gatilho', ...[[153.5, -33.9]][0], 0, ['Gatilho']);
g.joint('eixo_seletor', ...[[113, -30.3]][0], 0, ['Seletor']);
g.joint('eixo_retem', ...[[-120.2, -56.9]][0], 0, ['Retém do carregador']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 471, 0);
g.socket('soquete_ejecao', -52, 2, 25);
g.socket('soquete_mira', 90, 65);
g.socket('soquete_mao_direita', ...[[81.1, -84.6]][0]);
g.socket('soquete_mao_esquerda', ...[[260.1, -32.2]][0]);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -28 }, { y: -110, x: -4 }, { y: -240, x: -14, rz: 6 }, { y: -430, x: -34, rz: 16 }], seat: { y: -5 } },
  bolt: { joint: 'eixo_ferrolho', travel: 94, over: 2, lock: true, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -96 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -14 } },
  latch: { joint: 'eixo_retem', press: { rz: 9 } },
  select: { joint: 'eixo_seletor', fire: { rz: 45 }, auto: { rz: 90 }, stops: [{ rz: 45 }, { rz: 90 }] },
  shell: { joint: 'eixo_capsula', at: { x: -40, y: 3, z: 18 }, speed: [-0.4, 1.4, 3.1] },
  rate: 800, auto: true, kick: 0.75, tilt: { rx: 30, rz: 9 },
});
// clarão, bala, cápsula e sons de manuseio; o disparo usa o cano e a cadência desta arma
kitArma('m4a1');
som('Disparo', { modelo: 'm4a1', cano: 460, cadencia: 800, quando: ['tiro'] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Moldura da ejeção': 0.1 });
