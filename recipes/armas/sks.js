// SKS, carabina semiautomática 7,62×39 mm com baioneta dobrável. 1020 mm de comprimento, cano de 520 mm, depósito fixo de 10 tiros carregado por lâmina. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('SKS', { finish: 'Oxidado', stock: 'Laminado', wear: 0.42 });
const M = g.metal(), W = g.furniture(), aco = g.steel('#a4a7aa', 0.28), esc = g.steel('#55585c', 0.42), GY = 22;
const aoX = (r, x0, x1, y, c = 0) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, 0);

/* ---------- caixa usinada ---------- */
let cx = g.plate([[-228, -20], [4, -20], [4, 12], [0, 15], [-40, 15], [-46, 9], [-138, 9], [-146, 6], [-228, 6]], 33, { r: 1, b: 1.2 }).subtract(g.box(-224, -36, -6, 20, 23), g.turn([[-40, 11.4], [8, 11.4]], { seg: 48 }), g.box(-128, -44, -40, 0, 18, { r: 1 }), g.box(-130, -40, 0.6, 20, 12, { z: 14 }), g.both((s) => g.box(-134, -46, 5, 12, 2, { z: s * 17.4, r: 0.8 })));
g.part('Caixa', cx.bevel({ width: 0.35, segments: 2, angle: 44 }), g.brand(M, -196, -3, -16.7, 46, { look: 'linha', model: 'SKS', cal: '7.62x39', serial: 'FB-26-061' }));
let tp = g.bar(shape([[-14, 4], [14, 4], [14, 13], [11, 20], [5, 24], [-5, 24], [-11, 20], [-14, 13]]).round(3), -228, -138, { b: 1.4 }).subtract(g.box(-224, -130, -4, 18, 22));
g.part('Tampa da caixa', tp.bevel({ width: 0.4, segments: 2, angle: 46 }), M);
g.part('Chaveta da tampa', [g.pin(-216, 1, 3, 36, { b: 0.7 }), g.plate([[-220, 4], [-212, 4], [-210, -6], [-214, -12], [-220, -8]], 3, { r: 2, b: 0.9, z: 18.6 })], aco);

/* ---------- ferrolho e transportador ---------- */
g.part('Ferrolho', [g.plate([[-138, 2], [-138, 14], [-132, 19], [-52, 19], [-46, 14], [-46, 6], [-52, 2]], 25, { r: 2, b: 2.4, seg: 4 }).subtract(g.box(-140, -124, 17, 22, 12, { r: 0.8 })), g.plate([[-134, -8], [-134, 6], [-40, 6], [-36, 3], [-36, -8]], 20, { r: 1, b: 1 }).subtract(g.turn([[-39.4, 5.7], [-30, 5.7]], { seg: 28 })), g.box(-70, -35, 1, 4.6, 4, { z: 9, r: 0.8 }), g.turn([[0, 4], [2, 4.6], [16, 5.4], [22, 4.8], [24, 2.8], [24.4, 0]], { seg: 32 }).rotate(0, -90, 0).move(-74, 10, 11)], aco);
g.part('Mola recuperadora', [g.spring(-222, -138, 11, 5, 0.9, 14), g.turn([[-223, 2.4], [-150, 2.4]], { y: 11, seg: 24 })], g.steel('#9a9da0', 0.3));

/* ---------- cano, gases e massa ---------- */
g.part('Cano', g.barrel([[-36, 11.4], [4, 11.4], [10, 9.6], [210, 8.8], [420, 7.8], [484, 7.6], [486, 6.8]], 7.62), M);
let bg = aoX(11, 216, 246, 0, 1).add(aoX(10.4, 212, 244, GY, 1), 2).add(sdf.box(26, 22, 12, 2).move(230, 11, 0), 3);
g.part('Tomada de gases', g.sculpt(bg, 0.6), M);
g.part('Tubo de gases', g.turn([[62, 8.4], [214, 8.4]], { y: GY, seg: 40 }), M);
g.part('Bloco da alça', [g.turn([[4, 12.4], [62, 12.4], [63, 11.6]], { seg: 56 }), g.plate([[4, 6], [4, 26], [8, 30], [58, 30], [64, 26], [64, 6]], 20, { r: 1.4, b: 1.4 }).subtract(g.box(0, 52, 27.4, 40, 13)), g.turn([[62, 10.2], [66, 10.2]], { y: GY, seg: 40 })], M);
g.part('Alça de mira', [g.plate([[2, 28], [54, 28], [56, 30], [54, 32], [10, 33.6], [2, 33.6]], 12.4, { r: 0.8, b: 0.5 }), g.plate([[2, 32], [2, 40], [5.4, 40], [5.4, 32]], 13, { r: 0.4, b: 0.4 }).subtract(g.box(0, 10, 37, 50, 2)), g.pin(52, 29.6, 1.6, 21, { b: 0.4 })], g.mark(M, '1 2 3 4 5 6 7 8 9 10', 28, 30.4, 6.4, 40, { font: 'mono' }));
g.part('Cursor da alça', [g.box(20, 28, 28, 35.4, 16, { r: 1 }), g.both((s) => g.pin(24, 31.6, 3, 3).move(0, 0, s * 9))], g.knurl(M, 18, 30, 4, { y: 31.6 }));
g.part('Trava do tubo de gases', [g.pin(58, 15, 3.4, 26, { b: 0.7 }), g.plate([[54, 18], [62, 18], [64, 8], [60, 0], [55, 4]], 2.6, { r: 2, b: 0.8, z: 13 })], M);
let mb = aoX(10.6, 432, 462, 0, 1).add(sdf.extrude(shape([[434, 4], [438, 26], [443, 33], [455, 33], [459, 26], [461, 4]]).round(2), 11, 1.4), 2).add(aoX(10.6, 438, 458, 38, 1), 2).sub(aoX(8.8, 430, 470, 38), 0.3).sub(aoX(3, 420, 470, -14), 0.2).add(sdf.box(14, 8, 9, 1.6).move(441, -13, 0), 2).sub(aoX(2.6, 420, 470, -14), 0.2);
g.part('Bloco da massa', g.sculpt(mb, 0.55), M);
g.part('Massa de mira', g.turn([[0, 2.6], [3, 2.6], [4, 1.3], [12, 1.05]], { seg: 24 }).rotate(0, 0, 90).move(448, 28, 0), aco);
g.part('Vareta', g.turn([[60, 2.2], [452, 2.2], [453, 3.2], [462, 3.2], [463, 2.4]], { y: -14, seg: 24 }), aco);

/* ---------- baioneta de lâmina, dobrada debaixo do cano ---------- */
g.part('Base da baioneta', [g.turn([[404, 9.8], [405, 10.6], [427, 10.6], [428, 9.8]], { seg: 56 }), g.both((s) => g.plate([[404, -4], [406, -24], [411, -28], [420, -28], [426, -23], [428, -4]], 3, { r: 2.4, b: 0.8, z: s * 7 })), g.pin(416, -21, 3, 18, { b: 0.6 })], M);
let lam = g.plate([[414, -14], [414, -27], [396, -28], [220, -27], [196, -22.6], [186, -20.6], [196, -18.4], [396, -14]], 4.4, { r: 0.4, b: 1.7, seg: 1 }).subtract(g.both((s) => g.box(236, 380, -22.6, -18.8, 1.6, { z: s * 2.2, r: 0.7 })));
g.part('Baioneta', [lam, g.turn([[366, 5.4], [367, 6.6], [412, 6.6], [413, 5.4]], { y: -21, seg: 40 }), g.turn([[367.4, 11.6], [368.4, 12.6], [375.6, 12.6], [376.6, 11.6]], { seg: 56, bore: 9.6 }).move(0, -38.4, 0)], g.steel('#c4c8cb', 0.2));

/* ---------- coronha inteiriça ---------- */
let cor = g.body([[-532, -26, -146, 38, 2.6, 2.6], [-524, -25, -147, 41, 2.6, 2.6], [-470, -21, -128, 41, 2.6, 2.6], [-400, -17, -102, 39, 2.6, 2.6], [-346, -14, -80, 36, 2.6, 2.6], [-312, -14, -70, 34, 2.6, 2.6], [-286, -12, -68, 34, 2.6, 2.6], [-262, -8, -58, 36, 2.8, 2.8], [-240, 0, -50, 39, 3.2, 3], [-216, 1, -47, 42, 3.6, 3], [-140, 1, -46, 43, 3.6, 3], [-50, 1, -44, 43, 3.6, 3], [10, 2, -38, 42, 3.4, 2.9], [70, 4, -34, 42, 3, 2.8], [150, 4, -32, 40, 2.9, 2.7], [206, 4, -29, 37, 2.9, 2.7], [212, 3, -27, 34, 2.9, 2.7]], { cap: [1, 1.6], steps: 7, seg: 96 });
cor = cor.subtract(g.plate([[-229, -21], [5, -21], [5, 30], [-229, 30]], 33.8, { b: 0 }), g.box(-132, -40, -60, 0, 27, { r: 1 }), g.box(-226, -128, -60, -10, 17, { r: 1 }), g.turn([[0, 13], [220, 13]], { seg: 48 }), g.turn([[0, 13], [90, 13]], { seg: 48 }), g.box(80, 220, -40, -12, 9), g.both((s) => g.plate(shape([[40, -12], [180, -10], [180, -16], [40, -20]]).round(2.6), 3, { b: 1, z: s * 21.6 })));
g.part('Coronha', cor.bevel({ width: 0.6, segments: 2, angle: 50 }), W);
let tl = g.body([[64, 34, 8, 30, 2.4], [72, 35, 8, 33, 2.4], [200, 34, 8, 33, 2.4], [212, 33, 8, 30, 2.4]], { steps: 8, seg: 80, cap: [1, 1] }).subtract(g.turn([[50, 8.8], [220, 8.8]], { y: GY, seg: 40 }), g.box(50, 220, 0, 19, 40), g.both((s) => join([0, 1].map((i) => g.box(96 + i * 56, 124 + i * 56, 23, 28, 6, { z: s * 16, r: 2 })))));
g.part('Telha', tl.bevel({ width: 0.4, segments: 2, angle: 48 }), W);
g.part('Ponteira da coronha', g.body([[210, 4, -29, 38, 2.9, 2.7], [221, 3, -28, 37, 2.9, 2.7]], { linear: true, seg: 72 }).subtract(g.turn([[200, 11], [230, 11]], { seg: 40 }), g.box(200, 230, -40, -12, 9)).bevel({ width: 1, segments: 3, angle: 50 }), M);
g.part('Soleira', g.plate([[-529, -24], [-535, -28], [-537, -86], [-536, -140], [-532, -149], [-527, -147], [-528, -60]], 40, { r: 1.6, b: 2.6, seg: 4 }), M);
g.part('Parafusos da soleira', [-46, -128].map((y) => g.screw(0, 0, 0, 4, 'slot', 90).rotate(0, -90, 0).move(-536.4, y, 0)), esc);

/* ---------- depósito fixo, guarda-mato e gatilho ---------- */
g.part('Depósito', [g.plate([[-130, -42], [-130, -62], [-126, -67], [-108, -78], [-58, -80], [-50, -76], [-46, -66], [-44, -42]], 24, { r: 2.4, b: 2, seg: 4 }).subtract(g.box(-122, -52, -60, -20, 20)), g.pin(-52, -52, 2.6, 27, { b: 0.6 })], M);
g.part('Transportador', [g.box(-120, -56, -30, -27, 15, { r: 1 }), g.plate([[-120, -28], [-116, -28], [-60, -56], [-60, -60], [-64, -60]], 9, { r: 1, b: 0.4 })], aco);
g.part('Guarda-mato', [g.plate([[-232, -44], [-132, -44], [-132, -50], [-232, -52]], 17, { r: 1, b: 1 }).subtract(g.box(-196, -162, -60, -40, 9)), g.strip([[-140, -48], [-142, -62], [-150, -74], [-164, -79], [-194, -78], [-206, -72], [-212, -60], [-216, -50]], 2.6, 14, { smooth: 8, b: 0.8 })], M);
g.part('Gatilho', g.plate([...smooth2([[-172, -44], [-173, -52], [-176, -59], [-176, -64], [-172, -69], [-168.6, -71]], 5), [-169.6, -72.6], [-173, -72], ...smooth2([[-179.6, -69], [-184, -62], [-186, -53], [-187, -44]], 5)], 7, { r: 0.6, b: 1.6, seg: 3 }), aco);
g.part('Trava', [g.pin(-200, -54, 3, 17, { b: 0.6 }), g.plate([[-196, -51], [-204, -51], [-214, -58], [-212, -64], [-206, -61]], 4, { r: 1.8, b: 0.9, z: 9.4 })], M);
g.part('Retém do depósito', g.plate([[-131, -50], [-138, -52], [-141, -62], [-137, -66], [-131, -60]], 10, { r: 1.6, b: 1 }), M);
g.part('Argola dianteira', [g.box(214, 222, -34, -26, 8, { r: 1.4 }), g.wire([[218, -32, 0], [218, -38, 11], [222, -46, 11], [222, -46, -11], [218, -38, -11]], 1.6, { closed: true })], aco);
g.part('Argola traseira', [g.plate([[-436, -112], [-404, -103], [-404, -99], [-436, -108]], 13, { r: 1, b: 0.8 }), g.wire([[-420, -106, 0], [-420, -114, 11], [-424, -122, 11], [-424, -122, -11], [-420, -114, -11]], 1.6, { closed: true })], aco);

/* ---------- lâmina de 10 cartuchos ---------- */
const est = [], bal = []; for (let i = 0; i < 5; i++) { const r = g.cartridge('7.62x39', -114, -10 - i * 5.4, (i % 2 ? 1 : -1) * 4.2, 0, 20); est.push(r.shell); bal.push(r.bullet); }
g.part('Cartuchos da lâmina', est, g.metal('Verde', 0.1)); g.part('Balas da lâmina', bal, g.copper());
g.part('Lâmina', g.plate([[-115.6, -8], [-111.4, -8], [-111.4, -40], [-115.6, -40]], 14, { r: 0.6, b: 0.5 }).subtract(g.box(-114, -100, -60, 0, 11)), g.steel('#7c8084', 0.34));
g.longRig({
  capsula: { cal: '7.62x39', x: -36, at: { x: -44, y: 10, z: 10 }, sai: [0.6, 2.2, 1.6] },
  ferrolho: { n: ['Ferrolho'], x: -36, y: 0, curso: 82, lock: true }, gatilho: { n: ['Gatilho'], x: -180, y: -44 },
  clipe: { n: ['Lâmina'], balas: ['Cartuchos da lâmina', 'Balas da lâmina'], x: -84, y: -20, sobe: 62 },
  eixos: [['eixo_baioneta', 416, -21, 0, ['Baioneta']], ['eixo_trava', -200, -54, 0, ['Trava']], ['eixo_elevador', -116, -28, 0, ['Transportador']], ['eixo_deposito', -52, -52, 0, ['Depósito']], ['eixo_cursor', 24, 31.6, 0, ['Cursor da alça']], ['eixo_alca', 52, 29.6, 0, ['Alça de mira', 'eixo_cursor']], ['eixo_chaveta', -216, 1, 0, ['Chaveta da tampa']], ['eixo_tampa', -183, 14, 0, ['Tampa da caixa']], ['eixo_mola', -180, 11, 0, ['Mola recuperadora']], ['eixo_vareta', 260, -14, 0, ['Vareta']]],
  boca: [486, 0], mira: [3, 40], ejecao: [-84, 16, 12], mao: [-250, -52], mao2: [60, -34], rate: 240, kick: 0.9,
  desmonta: [['eixo_chaveta', { z: 60 }], ['eixo_tampa', { y: 60 }], ['eixo_mola', { y: 90, x: -40 }], ['eixo_ferrolho', { x: -80, y: 90 }], ['eixo_vareta', { x: 260 }]],
});
g.anim('Abrir a baioneta', { seconds: 2.6, cues: [[0.15, 'clique'], [0.8, 'clique'], [2.3, 'clique']] }, { eixo_baioneta: [[0, { x: 0, rz: 0 }], [0.15, { x: -8, rz: 0 }], [0.75, { x: -8, rz: -180 }], [0.85, { x: 0, rz: -180 }], [1.6, { x: 0, rz: -180 }], [1.7, { x: -8, rz: -180 }], [2.2, { x: -8, rz: 0 }], [2.35, { x: 0, rz: 0 }]] });
g.anim('Esvaziar o depósito', { seconds: 1.8 }, { eixo_deposito: [[0, { rz: 0 }], [0.4, { rz: 70 }], [1.1, { rz: 70 }], [1.5, { rz: 0 }]] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Cursor da alça': 0.1, Cápsula: -0.1, Cano: -0.08, 'Ponteira da coronha': 0.1, 'Tampa da caixa': 0.1 });
