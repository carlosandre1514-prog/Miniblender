// M24 SWS, fuzil de ferrolho 7,62×51 mm de cano pesado, coronha de fibra e luneta 10×. 1092 mm de comprimento, cano de 610 mm, 5 tiros. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('M24', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.26 });
const M = g.metal(), W = g.furniture(), aco = g.steel('#a9acaf', 0.26), esc = g.steel('#55585c', 0.42);

/* ---------- caixa cilíndrica ---------- */
let cx = g.turn([[-216, 15.4], [-214, 17], [-1, 17], [0, 16.4]], { seg: 88 }).union(g.plate([[-262, -13], [-214, -16], [-200, -16], [-200, 0], [-262, -8]], 16, { r: 3, b: 1.4 }));
cx = cx.subtract(g.turn([[-240, 10], [6, 10]], { seg: 48 }), g.plate(shape([[-138, 0], [-44, 0], [-44, 30], [-138, 30]]).round(4), 24, { b: 0, z: 14 }), g.box(-132, -44, -30, 0, 17), g.box(-196, -176, -10, 8, 12, { z: 14, r: 2 }), g.box(-240, -170, -5, 5, 12, { z: 9 }));
g.part('Caixa', cx.bevel({ width: 0.35, segments: 2, angle: 44 }), g.brand(M, -96, 2, -16.6, 60, { look: 'linha', model: 'M24', cal: '7.62x51', serial: 'FB-26-066' }));
g.part('Anel de recuo', g.turn([[0, 19], [1, 20], [5, 20], [6, 19]], { seg: 72, bore: 12 }), M);
g.part('Trava', g.plate([[-212, -10], [-214, 0], [-218, 8], [-226, 12], [-230, 9], [-224, 2], [-222, -8]], 4, { r: 2, b: 1.2, z: 14.4 }), M);

/* ---------- ferrolho ---------- */
g.part('Ferrolho', [g.turn([[-212, 8], [-211, 9.6], [-40, 9.6], [-38, 8.6]], { seg: 56 }).subtract(g.turn([[-41.4, 6.2], [-30, 6.2]], { seg: 28 }), ...[0, 90, 180, 270].map((a) => g.turn([[-170, 2], [-166, 3], [-66, 3], [-62, 2]], { y: 11.4, seg: 20 }).rotate(a + 45, 0, 0))), g.wire([[-186, 0, 8], [-187, -2, 19], [-190, -8, 28], [-196, -18, 36], [-202, -29, 43]], 4.4, { seg: 28 })], aco);
g.part('Bola do ferrolho', g.turn([[-14, 0.5], [-13.4, 4], [-10, 8.4], [-4, 10.6], [2, 10.2], [8, 7.6], [12, 5.2]], { seg: 48 }).rotate(0, 0, 90).rotate(-38, 0, 0).move(-206, -36, 48), g.knurl(M, -218, -194, 10, { y: -36, pitch: 1.6 }));
g.part('Capa do ferrolho', g.turn([[-246, 6], [-244, 9], [-232, 10.6], [-215, 10.6], [-213, 9.6]], { seg: 56 }), M);

/* ---------- cano pesado ---------- */
g.part('Cano', g.barrel([[-38, 14], [4, 15.2], [40, 15], [120, 13], [560, 11.2], [571, 11.2], [572, 10]], 7.62), M);
g.part('Suportes de mira de ferro', [g.box(534, 552, 9, 14.6, 9, { r: 1.2 }), ...[538, 548].map((x) => g.screw(0, 0, 0, 1.8, 'slot', 20).rotate(-90, 0, 0).move(x, 14.6, 0))], M);

/* ---------- coronha de fibra com soleira regulável ---------- */
let cor = g.body([[-488, -10, -126, 40, 2.8, 2.5], [-440, -9, -118, 41, 2.8, 2.5], [-380, -7, -106, 41, 2.8, 2.5], [-338, -7, -101, 39, 2.8, 2.5], [-318, -8, -108, 37, 2.8, 2.5], [-300, -10, -114, 36, 2.8, 2.5], [-286, -12, -110, 36, 2.8, 2.5], [-268, -13, -78, 37, 2.8, 2.6], [-250, -12, -58, 39, 2.9, 2.8], [-226, -6, -50, 43, 3.2, 3], [-120, -4, -50, 50, 3.4, 3], [0, -4, -50, 54, 3.4, 3], [120, -4, -48, 57, 3.6, 3], [256, -4, -42, 55, 3.6, 3], [278, -6, -36, 46, 3.2, 2.8]], { cap: [0.6, 5], steps: 7, seg: 96 });
cor = cor.subtract(g.turn([[-217, 17.4], [8, 17.4]], { seg: 64 }), g.turn([[-2, 21], [8, 21]], { seg: 64 }), g.turn([[4, 17], [40, 17], [120, 15], [300, 14]], { seg: 56 }), g.plate([[-264, -14], [-210, -17], [-210, 30], [-264, 30]], 17, { b: 0 }), g.box(-136, -40, -80, 0, 21, { r: 1 }), g.box(-222, -166, -80, -10, 12, { r: 1 }), g.box(-212, -174, -20, 30, 30, { z: 26, r: 5 }), g.box(-138, -44, 0, 30, 60, { r: 4 }));
g.part('Coronha', cor.bevel({ width: 0.8, segments: 2, angle: 52 }).subtract(g.both((s) => g.plate(shape([[20, -18], [236, -16], [236, -30], [20, -33]]).round(6), 3, { b: 1.4, seg: 4, z: s * 28 }))), g.grip(W, 'stipple', [[-262, -40], [-228, -52], [-284, -106], [-314, -104], [-318, -40]], { pitch: 1.6, depth: 0.4, border: false }));
g.part('Soleira regulável', [g.plate([[-496, -12], [-506, -14], [-508, -60], [-506, -122], [-496, -124]], 38, { r: 5, b: 3, seg: 4 }), ...[-38, -96].map((y) => g.turn([[-497, 5], [-484, 5]], { y, seg: 32 })), g.turn([[-496, 13], [-495, 14.4], [-489, 14.4], [-488.4, 13]], { y: -66, seg: 56 })], g.knurl(M, -496, -488, 14.2, { y: -66 }));
g.part('Coxim da soleira', g.plate([[-505, -11], [-517, -14], [-520, -60], [-517, -120], [-505, -126]], 40, { r: 5, b: 5, seg: 5 }), g.grip(g.rubber('#1b1c1d'), 'bars', [[-524, -16], [-514, -16], [-514, -120], [-524, -120]], { pitch: 5, depth: 0.8, border: false }));
g.part('Trilho de alumínio', [g.box(60, 250, -51, -45, 16, { r: 1 }).rotate(0, 0, 0.9).move(0, 0.8, 0), ...[[100, 0], [210, 3.6]].flatMap(([x, y]) => [g.both((s) => g.pin(x, y - 51.6, 5, 3).move(0, 0, s * 9)), g.wire([[x, y - 52, -10], [x, y - 59, -14], [x + 4, y - 69, -14], [x + 4, y - 69, 14], [x, y - 59, 14], [x, y - 52, 10]], 1.8)])], M);

/* ---------- guarda-mato com tampa do depósito ---------- */
g.part('Guarda-mato', [g.plate([[-226, -48], [-30, -48], [-28, -52], [-40, -54], [-136, -55], [-146, -52], [-226, -52]], 21, { r: 1.4, b: 1.2 }).subtract(g.box(-200, -160, -60, -40, 9)), g.strip([[-144, -52], [-146, -64], [-154, -76], [-168, -80], [-198, -79], [-210, -70], [-218, -53]], 3, 14, { smooth: 8, b: 0.9 }), g.plate([[-142, -52], [-148, -56], [-150, -62], [-146, -62], [-140, -56]], 8, { r: 1.4, b: 0.7 }), ...[-34, -214].map((x) => g.screw(0, 0, 0, 3.6, 'hex', 20).rotate(90, 0, 0).move(x, -53, 0))], M);
g.part('Tampa do depósito', g.plate([[-134, -52], [-42, -52], [-44, -56.4], [-132, -57]], 19, { r: 1.4, b: 1 }), M);
g.part('Transportador', g.box(-126, -50, -14, -11, 14, { r: 1 }), aco);
g.part('Gatilho', g.plate([...smooth2([[-172, -44], [-173, -53], [-177, -61], [-177, -66], [-173, -71], [-169.6, -73]], 5), [-170.6, -74.6], [-174, -74], ...smooth2([[-180.6, -71], [-185, -64], [-187, -54], [-188, -44]], 5)], 7, { r: 0.6, b: 1.8, seg: 3 }), aco);

/* ---------- base e luneta 10× ---------- */
g.part('Base da luneta', [g.plate([[-206, 14], [-206, 22], [-4, 22], [-4, 14]], 16, { r: 1, b: 1 }).subtract(g.turn([[-220, 16.8], [10, 16.8]], { seg: 64 }), g.box(-136, -48, 10, 19, 30)), ...[-198, -176, -36, -14].map((x) => g.screw(0, 0, 0, 2.6, 'hex', 20).rotate(-90, 0, 0).move(x, 22, 0))], M);
g.scope(-106, 47, { len: 330, tube: 30, obj: 50, eye: 41, rings: [-176, -34], base: 22 });

g.part('Cápsula', g.cartridge('7.62x51', -38, 0).shell, g.brass());
g.boltAction({
  ferrolho: { y: 0, n: ['Ferrolho', 'Bola do ferrolho'], levanta: 88, curso: 100 }, corre: ['Capa do ferrolho'], capsula: 'Cápsula', gatilho: { x: -180, y: -42, n: ['Gatilho'], rz: -11 }, trava: { x: -218, y: 0, z: 14, n: ['Trava'], para: { rz: -26 } }, soltos: 5,
  boca: [572, 0], mira: [-280, 47], ejecao: [-92, 6, 16], mao: [-292, -76], mao2: [100, -50], kick: 1.6,
});
g.joint('eixo_soleira', -500, -66, 0, ['Soleira regulável', 'Coxim da soleira']); g.joint('eixo_deposito', -44, -54, 0, ['Tampa do depósito']);
g.foldBipod(236, -52, 232, { r: 4.8, abre: 22 });
g.anim('Ajustar a coronha', { seconds: 2.2, cues: [[0.4, 'clique'], [1.8, 'clique']] }, { eixo_soleira: [[0, { x: 0 }], [0.5, { x: -11 }], [1.4, { x: -11 }], [1.9, { x: 0 }]] });
g.anim('Esvaziar o depósito', { seconds: 1.7, cues: [[0.1, 'clique'], [1.5, 'clique']] }, { eixo_deposito: [[0, { rz: 0 }], [0.3, { rz: 70 }], [1.1, { rz: 70 }], [1.45, { rz: 0 }]] });
