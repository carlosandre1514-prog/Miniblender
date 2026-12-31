// StG 44, fuzil de assalto 7,92×33 mm de caixa estampada. 940 mm de comprimento, cano de 419 mm, 30 tiros. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('StG 44', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.5 });
const M = g.metal(), W = g.furniture(), aco = g.steel('#8a8d90', 0.3), esc = g.steel('#55585c', 0.42), GY = 27;
const aoX = (r, x0, x1, y, c = 0) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, 0);

/* ---------- caixa estampada: ombros largos embaixo, teto estreito ---------- */
const sec = shape([[-15, -22], [15, -22], [17, -18], [17, 12], [13.6, 17], [13.6, 31], [9, 38], [-9, 38], [-13.6, 31], [-13.6, 17], [-17, 12], [-17, -18]]).round(3);
let cx = g.bar(sec, -330, 2, { b: 0.8 }).subtract(g.bar(sec.offset(-1.7), -328, -2, { b: 0 }), g.box(-126, -48, -40, -10, 27, { r: 1 }), g.box(-322, -140, -40, -16, 22), g.turn([[-6, 12], [6, 12]], { seg: 48 }), g.turn([[-6, 11], [6, 11]], { y: GY, seg: 48 }),
  g.plate(shape([[-130, -8], [-64, -8], [-64, 14], [-130, 14]]).round(3), 20, { b: 0, z: 17 }), g.box(-206, -92, 20, 27.4, 14, { z: -14, r: 1.6 }));
cx = cx.union(g.both((s) => join([g.bead([[-318, -1], [-138, -1]], 17 * s, { w: 7, h: 1.3 }), g.bead([[-318, -12], [-138, -12]], 17 * s, { w: 4, h: 0.9 }), g.bead([[-46, -1], [-10, -1]], 17 * s, { w: 7, h: 1.3 }), g.bead([[-318, 25], [-212, 25]], 13.6 * s, { w: 4, h: 0.9 })])));
g.part('Caixa', cx.bevel({ width: 0.3, segments: 2, angle: 40 }), g.brand(M, -230, 7, -17.2, 58, { look: 'linha', model: 'StG 44', cal: '7.92x33', serial: 'FB-26-060' }));
g.part('Rebites', g.both((s) => join([[-20, -15], [-34, -15], [-136, 9], [-312, 9], [-146, -18]].map(([x, y]) => g.rivet(x, y, 17 * s, 2.6, 1.2)))), M);
let al = g.plate([[-131, -14], [-131, -52], [-128, -56], [-48, -56], [-44, -52], [-40, -14]], 33, { r: 1.6, b: 1.8, seg: 3 }).subtract(g.box(-124.6, -51.4, -70, 0, 27), g.both((s) => g.plate(shape([[-120, -24], [-56, -24], [-58, -48], [-120, -48]]).round(3), 1.6, { b: 0.5, z: s * 16.6 })));
g.part('Alojamento do carregador', al.bevel({ width: 0.3, segments: 2, angle: 46 }), M);
g.part('Tampa da janela de ejeção', [g.plate([[-130, -9], [-64, -9], [-64, 14.6], [-130, 14.6]], 1.4, { r: 1.6, b: 0.4, z: 18 }), g.turn([[-132, 1.6], [-62, 1.6]], { y: -9.4, z: 18.4, seg: 20 }), g.bead([[-122, 3], [-72, 3]], 18.6, { w: 8, h: 1 })], M);

/* ---------- cano, tomada de gases e massa ---------- */
g.part('Cano', g.barrel([[-50, 12], [6, 12], [10, 10.4], [200, 9.6], [250, 9], [352, 8]], 7.92, { crown: false }), M);
g.part('Porca da boca', g.turn([[350, 9.4], [351, 10.4], [368, 10.4], [369, 9.6]], { seg: 64, bore: 5.2 }), g.knurl(M, 352, 367, 10.4));
let bg = aoX(12, 196, 232, 0, 1).add(aoX(12, 192, 244, GY, 1), 3).add(sdf.box(30, 26, 13, 2).move(214, 13, 0), 4);
g.part('Tomada de gases', g.sculpt(bg, 0.6), M);
g.part('Bujão dos gases', [g.turn([[244, 8], [246, 9.6], [262, 9.6], [264, 8], [278, 7.4], [280, 6]], { y: GY, seg: 48 }), g.pin(254, GY, 2, 22, { b: 0.4 })], M);
g.part('Tubo de gases', g.turn([[-2, 10.8], [196, 10.8]], { y: GY, seg: 48 }), M);
g.part('Base da massa', [g.turn([[298, 10.6], [299, 11.4], [325, 11.4], [326, 10.6]], { seg: 56 }), g.plate([[299, 6], [303, 34], [307, 41.4], [319, 41.4], [323, 34], [325, 6]], 11, { r: 1.6, b: 1.6, seg: 3 }), g.turn([[302, 10], [303, 10.8], [321, 10.8], [322, 10]], { y: 51, seg: 48, bore: 9 })], M);
g.part('Massa de mira', [g.plate([[308, 40], [310, 54], [313.4, 54], [317, 40]], 2.2, { b: 0.3 })], aco);
let gm = g.body([[4, 35, -15, 33, 3.4], [12, 37, -18, 38, 3.2], [100, 37, -19, 39, 3], [180, 36, -17, 37, 3.2], [190, 35, -15, 33, 3.4]], { steps: 14, seg: 96, cap: [1.4, 1.4] }).subtract(g.turn([[-2, 11.6], [200, 11.6]], { seg: 40 }), g.turn([[-2, 11.2], [200, 11.2]], { y: GY, seg: 40 }), g.box(-2, 200, 2, 26, 18), g.both((s) => join(Array.from({ length: 13 }, (_, i) => g.box(20 + i * 12.6, 25 + i * 12.6, -10, 28, 2.6, { z: s * 20, r: 1.1 })))), ...Array.from({ length: 5 }, (_, i) => g.box(30 + i * 30, 48 + i * 30, -30, -12, 6, { r: 2.4 })));
g.part('Guarda-mão', gm.bevel({ width: 0.4, segments: 2, angle: 48 }), M);

/* ---------- ferrolho ---------- */
g.part('Ferrolho', [g.plate([[-196, -12], [-196, 4], [-190, 8], [-54, 8], [-50, 4], [-50, -8], [-60, -12]], 22, { r: 1.6, b: 1.4 }).subtract(g.turn([[-54, 6.2], [-40, 6.2]], { seg: 28 })), g.plate([[-206, 6], [-206, 32], [-200, 35], [-150, 35], [-146, 30], [-146, 6]], 18, { r: 2, b: 1.4 }), g.turn([[-150, 7], [40, 7], [42, 9], [70, 9]], { y: GY, seg: 48 }), g.box(-90, -49, 3.6, 7.4, 4, { z: 9.6, r: 0.8 })], aco);
g.part('Alavanca de armar', [g.box(-108, -96, 21, 26.8, 12, { z: -14, r: 0.8 }), g.turn([[0, 4.6], [3, 5.6], [17, 6.8], [24, 6], [27, 3.4], [27.4, 0]], { seg: 36 }).rotate(0, 90, 0).move(-102, 24, -16)], M);
g.part('Mola recuperadora', [g.spring(-326, -206, 20, 6.4, 0.9, 20), g.turn([[-328, 2.6], [-214, 2.6]], { y: 20, seg: 24 })], g.steel('#9a9da0', 0.3));

/* ---------- punho e gatilho ---------- */
let gt = g.plate(shape([[-133, -17], [-133, -40], [-140, -44], [-206, -44], [-216, -48], [-262, -48], [-274, -38], [-324, -34], [-330, -28], [-330, -17]]).round(2.4), 27, { b: 1.8, seg: 4 }).subtract(g.box(-320, -140, -36, 0, 22, { r: 1 }), g.box(-198, -162, -60, -30, 9));
gt = gt.union(g.strip([[-142, -42], [-146, -60], [-153, -72], [-166, -77], [-196, -75], [-206, -68], [-210, -54], [-212, -44]], 2.4, 13, { smooth: 8, b: 0.8 }));
g.part('Caixa do gatilho', gt.bevel({ width: 0.4, segments: 2, angle: 46 }), g.mark(M, 'D', -240, -28, 13.6, 4, { font: 'sans', fill: '#d8d8d4' }));
g.part('Armação do punho', g.plate([[-214, -44], [-262, -44], [-262, -62], [-272, -92], [-284, -136], [-280, -141], [-250, -141], [-246, -136], [-236, -92], [-218, -62]], 14, { r: 3, b: 1.4 }), M);
g.part('Talas do punho', g.both((s) => g.plate(smooth2([[-219, -56], [-258, -56], [-266, -80], [-280, -130], [-277, -136], [-252, -136], [-248, -130], [-238, -90], [-224, -66]], 3), 8, { r: 3, b: 3, seg: 5, z: s * 10.6 })), g.grip(W, 'checker', [[-226, -62], [-254, -62], [-274, -130], [-252, -130]], { pitch: 1.7, depth: 0.5 }));
g.part('Parafuso do punho', g.both((s) => g.screw(-254, -100, s * 14.6, 3.2, 'slot', 30)), esc);
g.part('Gatilho', g.plate([...smooth2([[-172, -36], [-173, -46], [-177, -54], [-177, -60], [-173, -65], [-169.6, -67]], 5), [-170.6, -68.6], [-174, -68], ...smooth2([[-180.6, -65], [-185, -58], [-187, -48], [-188, -36]], 5)], 7, { r: 0.6, b: 1.6, seg: 3 }), M);
g.part('Trava', [g.pin(-232, -34, 4.8, 4, { b: 0.7 }).move(0, 0, -14.6), g.plate([[-234, -30], [-216, -30.6], [-213, -33.4], [-216, -36], [-234, -38]], 3, { r: 1.6, b: 0.9, z: -17 })], M);
g.part('Botão de rajada', g.pin(-218, -36, 4, 35, { b: 1.2 }), aco);
g.part('Retém do carregador', [g.pin(-138, -26, 5.4, 10, { b: 1 }).move(0, 0, -16), g.plate([[-126, -20], [-142, -20], [-146, -26], [-142, -32], [-126, -32]], 4, { r: 2, b: 1, z: -16.6 })], g.knurl(M, -146, -130, 6, { y: -26 }));
g.part('Pinos', [g.pin(-318, -26, 3.6, 31, { b: 0.7 }), g.pin(-144, -28, 3, 29.6, { b: 0.6 }), g.pin(-190, -30, 1.8, 28)], esc);

/* ---------- alça tangente ---------- */
g.part('Base da alça', g.plate([[-62, 34], [-62, 42], [-58, 45], [-20, 45], [-6, 40], [-4, 34]], 18, { r: 1.2, b: 1 }).subtract(g.box(-70, -10, 42, 60, 12.6)), M);
g.part('Alça de mira', [g.plate([[-66, 43], [-16, 43], [-14, 45], [-16, 47], [-58, 48], [-66, 48]], 12, { r: 0.8, b: 0.5 }), g.plate([[-66, 46], [-66, 54], [-62.6, 54], [-62.6, 46]], 13, { r: 0.4, b: 0.4 }).subtract(g.box(-70, -60, 51, 60, 2)), g.pin(-18, 44.6, 1.6, 19, { b: 0.4 })], g.mark(M, '1 2 3 4 5 6 7 8', -40, 45, 6.2, 34, { font: 'mono' }));
g.part('Cursor da alça', [g.box(-44, -36, 42.6, 49.6, 16, { r: 1 }), g.both((s) => g.pin(-40, 46, 3, 3).move(0, 0, s * 9))], g.knurl(M, -46, -34, 4, { y: 46 }));

/* ---------- coronha de madeira ---------- */
let cor = g.body([[-570, 0, -122, 36, 2.7, 2.6], [-562, 2, -124, 39, 2.7, 2.6], [-520, 8, -108, 40, 2.7, 2.6], [-460, 16, -82, 39, 2.8, 2.6], [-410, 24, -58, 37, 3, 2.8], [-372, 31, -38, 35, 3.6, 3.2], [-346, 36, -26, 34, 4.6, 4], [-332, 37, -23, 33, 5, 4.4]], { cap: [1, 0.6], steps: 8, seg: 96 }).subtract(g.box(-500, -440, 4, 40, 8, { r: 3 }).intersect(g.box(-500, -440, 6, 40, 40)), g.plate(shape([[-520, -44], [-480, -40], [-480, -52], [-520, -56]]).round(5), 60, { b: 0 }));
g.part('Coronha', cor.bevel({ width: 0.5, segments: 2, angle: 48 }), W);
g.part('Tampa traseira', [g.bar(sec.offset(1.4), -335, -326, { b: 0.8 }), g.pin(-331, -14, 4, 37, { b: 0.8 })], M);
g.part('Soleira', g.plate([[-568, 2], [-572, -2], [-574, -60], [-572, -118], [-568, -126], [-564, -124], [-565, 1]], 38, { r: 1.6, b: 2.4, seg: 4 }), M);
g.part('Parafusos da soleira', [-20, -100].map((y) => g.screw(0, 0, 0, 4, 'slot', 90).rotate(0, -90, 0).move(-573.4, y, 0)), esc);
g.part('Argola dianteira', [g.box(200, 212, -20, -10, 7, { r: 1.4 }), g.wire([[206, -18, 0], [206, -26, 10], [210, -34, 10], [210, -34, -10], [206, -26, -10]], 1.6, { closed: true })], aco);

const c = g.longMag({ x: -88, y: -13, len: 236, d: 70, w: 25.6, lean: 2, straight: 70, radius: 520, r: 3, steps: 28, ribs: [0.22, 0.5, 0.78], ribw: 4, rib: 0.9, rows: [0.24, 0.94], foot: [4, 1.6], cal: '7.92x33' });
g.longRig({
  capsula: { cal: '7.92x33', x: -50, at: { x: -50, y: 3, z: 14 } },
  ferrolho: { n: ['Ferrolho'], x: -50, curso: 84, com: { eixo_janela: { rx: 168 } } }, alavanca: { n: ['Alavanca de armar'], x: -102, y: 24, z: -14, curso: 84 },
  gatilho: { n: ['Gatilho'], x: -181, y: -30 }, retem: { n: ['Retém do carregador'], x: -138, y: -26, z: -16, press: { z: 3 } }, seletor: { n: ['Botão de rajada'], x: -218, y: -36, stops: [{ z: 3.4 }, { z: -3.4 }], fire: { z: 0 }, auto: { z: 3.4 } }, mag: c,
  eixos: [['eixo_janela', -97, -9.4, 18.2, ['Tampa da janela de ejeção']], ['eixo_trava', -232, -34, -14, ['Trava']], ['eixo_mola', -328, 20, 0, ['Mola recuperadora']], ['eixo_cursor', -40, 46, 0, ['Cursor da alça']], ['eixo_alca', -18, 44.6, 0, ['Alça de mira', 'eixo_cursor']], ['eixo_coronha', -331, -14, 0, ['Coronha', 'Tampa traseira', 'Soleira', 'Parafusos da soleira']], ['eixo_bujao', 260, GY, 0, ['Bujão dos gases']]],
  boca: [369, 0], mira: [-64, 54], ejecao: [-96, 4, 18], mao: [-244, -94], mao2: [96, -18], rate: 550, auto: true, kick: 0.85,
  desmonta: [['eixo_carregador', { y: -300 }], ['eixo_coronha', { x: -140 }], ['eixo_mola', { x: -100 }], ['eixo_ferrolho', { x: -330 }], ['eixo_bujao', { x: 70 }]],
});
g.anim('Regular a alça', { seconds: 2.4 }, { eixo_cursor: [[0, { x: 0 }], [0.6, { x: 14 }], [1.6, { x: 14 }], [2.2, { x: 0 }]], eixo_alca: [[0, { rz: 0 }], [0.6, { rz: -8 }], [1.6, { rz: -8 }], [2.2, { rz: 0 }]] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Caixa do gatilho': -0.1 });
