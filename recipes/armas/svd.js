// SVD Dragunov, fuzil de precisão semiautomático 7,62×54 mm R com luneta PSO-1 ao lado. 1225 mm de comprimento, cano de 620 mm, 10 tiros. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('SVD', { finish: 'Oxidado', stock: 'Laminado', wear: 0.36 });
const M = g.metal(), W = g.furniture(), aco = g.steel('#8a8d90', 0.3), esc = g.steel('#55585c', 0.42), GY = 24;
const aoX = (r, x0, x1, y, c = 0) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, 0);

/* ---------- caixa usinada e tampa ---------- */
let cx = g.plate([[-236, -30], [-120, -34], [-30, -30], [4, -26], [4, 12], [-236, 12]], 32, { r: 1, b: 1.4 }).subtract(g.box(-230, -30, -18, 20, 25), g.turn([[-34, 12], [10, 12]], { seg: 48 }), g.box(-114, -36, -60, 0, 22, { r: 1 }), g.box(-226, -124, -50, -10, 20), g.plate(shape([[-116, -1], [-20, -1], [-20, 20], [-116, 20]]).round(1.4), 14, { b: 0, z: 14 }), g.both((s) => g.plate(shape([[-30, -23], [-4, -21], [-4, -8], [-30, -8]]).round(3), 1.8, { b: 0.6, z: s * 16.4 })));
g.part('Caixa', cx.bevel({ width: 0.35, segments: 2, angle: 44 }), g.brand(M, -196, -16, -16.2, 50, { look: 'linha', model: 'SVD', cal: '7.62x54R', serial: 'FB-26-068' }));
g.part('Trilho lateral', g.plate([[-172, -14], [-172, 2], [-168, 4], [-108, 4], [-104, 2], [-104, -14]], 5, { r: 1, b: 1.2, z: -18 }), M);
g.part('Rebites', g.both((s) => join([[-160, -24], [-120, -24], [-222, -20]].map(([x, y]) => g.rivet(x, y, 16 * s, 2.8, 1.4)))), M);
let tp = g.bar(shape([[-15.6, 6], [15.6, 6], [15.6, 18], [12, 27], [6, 32], [-6, 32], [-12, 27], [-15.6, 18]]).round(3), -234, -14, { b: 1.6 }).subtract(g.bar(shape([[-14, -4], [14, -4], [14, 17], [10.6, 25.4], [5, 30], [-5, 30], [-10.6, 25.4], [-14, 17]]).round(3), -232, -10, { b: 0 }), g.plate(shape([[-118, -4], [-18, -4], [-18, 22], [-110, 22], [-118, 14]]).round(3), 14, { b: 0, z: 14 }));
tp = tp.union(...[-190, -160].map((x) => g.bead([[x, 31.4], [x + 14, 31.4]], 0, { w: 1, h: 0.1 })).slice(0, 0), g.both((s) => g.bead([[-226, 16], [-126, 16]], 15.6 * s, { w: 5, h: 1 })));
g.part('Tampa da caixa', tp.bevel({ width: 0.3, segments: 2, angle: 46 }), M);
g.part('Chaveta da tampa', [g.pin(-226, 2, 3, 36, { b: 0.7 }), g.plate([[-230, 5], [-222, 5], [-220, -6], [-224, -12], [-230, -8]], 3, { r: 2, b: 0.9, z: 18.4 })], aco);
g.part('Seletor', [g.pin(-206, -4, 5.4, 6, { b: 1 }).move(0, 0, 17), g.plate([[-210, 1], [-122, 7], [-106, 7], [-104, 3], [-110, -1], [-126, -2], [-204, -11], [-212, -9], [-213, -3]], 1.8, { r: 2, b: 0.6, z: 17.8 }), g.plate([[-130, -1], [-108, 0], [-108, -4], [-130, -6]], 4, { r: 1, b: 0.7, z: 19.6 })], M);

/* ---------- transportador do ferrolho ---------- */
g.part('Ferrolho', [g.plate([[-140, -2], [-140, 22], [-134, 27], [-66, 27], [-60, 22], [-60, 14], [-30, 13], [-26, 8], [-26, -2]], 23, { r: 2, b: 2, seg: 3 }).subtract(g.turn([[-32, 7.6], [-20, 7.6]], { seg: 28 })), g.turn([[-60, 6], [-10, 6]], { y: GY, seg: 36 }), g.box(-60, -25, 1, 5, 4, { z: 10, r: 0.8 }), g.wire([[-36, 8, 8], [-36, 9, 18], [-36, 13, 26], [-36, 18, 31]], 4.4, { seg: 24 }), g.turn([[-3, 0.5], [-2.6, 3], [0, 5], [6, 5.4], [9, 4.6]], { seg: 32 }).rotate(0, 90, 0).rotate(28, 0, 0).move(-36, 19, 33).scale([1, 1, 1])], aco);
g.part('Mola recuperadora', [g.spring(-229, -140, 16, 5.4, 0.9, 16), g.turn([[-230, 2.4], [-150, 2.4]], { y: 16, seg: 24 })], g.steel('#9a9da0', 0.3));

/* ---------- cano, gases, massa e quebra-chamas ---------- */
g.part('Cano', g.barrel([[-29, 12], [6, 12], [14, 10.6], [230, 9.6], [480, 8.4], [586, 8]], 7.62, { crown: false }), M);
g.part('Tubo de gases', g.turn([[2, 8], [204, 8]], { y: GY, seg: 40 }), M);
let bg = aoX(11.4, 216, 250, 0, 1).add(aoX(11.4, 212, 246, GY, 1), 2).add(sdf.box(30, 24, 13, 2).move(231, 12, 0), 3);
g.part('Tomada de gases', [g.sculpt(bg, 0.6), g.turn([[245, 7], [246, 8.4], [254, 8.4], [255, 7]], { y: GY, seg: 40 }), g.pin(238, 12, 2, 16, { b: 0.4 }), g.plate([[244, GY + 6], [252, GY + 6], [252, GY + 13], [246, GY + 13]], 4, { r: 1.4, b: 0.7 })], M);
let mb = aoX(11, 488, 522, 0, 1).add(sdf.extrude(shape([[490, 4], [494, 24], [500, 31], [512, 31], [517, 24], [520, 4]]).round(2), 11, 1.4), 2).add(aoX(10.4, 494, 514, 38, 1), 2).sub(aoX(8.8, 486, 524, 38), 0.3).add(sdf.box(18, 9, 8, 1.6).move(506, -13, 0), 2);
g.part('Bloco da massa', g.sculpt(mb, 0.55), M);
g.part('Massa de mira', g.turn([[0, 2.6], [3, 2.6], [4, 1.3], [12, 1.05]], { seg: 24 }).rotate(0, 0, 90).move(504, 28, 0), aco);
g.part('Quebra-chamas', g.turn([[522, 10], [523, 11.4], [532, 11.4], [534, 10], [540, 10], [542, 11.4], [630, 11.4], [634, 13], [638, 13], [640, 12]], { seg: 80, bore: 8 }).subtract(g.turn([[586, 9], [650, 9.6]], { seg: 48 }), ...[0, 72, 144, 216, 288].map((a) => g.box(548, 624, 6, 16, 3.4, { r: 1.5 }).rotate(a + 36, 0, 0))).bevel({ width: 0.35, segments: 2, angle: 40 }), g.soot(M, 618, 20, 0.6));
g.part('Bloco da alça', [g.turn([[6, 12.4], [44, 12.4], [45, 11.6]], { seg: 56 }), g.plate([[4, 6], [4, 32], [8, 36], [42, 36], [48, 32], [48, 6]], 20, { r: 1.4, b: 1.4 }).subtract(g.box(-4, 38, 33.4, 50, 13))], M);
g.part('Alça de mira', [g.plate([[-20, 34], [38, 34], [40, 36], [38, 38], [-12, 39.6], [-20, 39.6]], 12.4, { r: 0.8, b: 0.5 }), g.plate([[-20, 38], [-20, 46], [-16.6, 46], [-16.6, 38]], 13, { r: 0.4, b: 0.4 }).subtract(g.box(-24, -10, 43, 50, 2)), g.pin(36, 35.6, 1.6, 21, { b: 0.4 })], g.mark(M, '1 3 5 7 9 11 12', 10, 36.4, 6.4, 44, { font: 'mono' }));
g.part('Cursor da alça', g.box(2, 10, 34, 41.4, 16, { r: 1 }), M);

/* ---------- guarda-mão em duas telhas de madeira ---------- */
let gm = g.body([[50, 36, -18, 34, 2.6], [60, 38, -22, 42, 2.5], [120, 38, -23, 45, 2.5], [196, 37, -21, 42, 2.5], [208, 35, -17, 36, 2.6]], { steps: 12, seg: 96, cap: [1.4, 1.4] }).subtract(g.turn([[40, 12.6], [220, 12.6]], { seg: 48 }), g.turn([[40, 9.4], [220, 9.4]], { y: GY, seg: 48 }), g.box(40, 220, 0, GY, 17), g.box(40, 220, -40, 60, 0.7), g.both((s) => join([0, 1, 2].flatMap((i) => [g.box(68 + i * 44, 98 + i * 44, 13, 21, 18, { z: s * 24, r: 3.4 }), g.box(68 + i * 44, 98 + i * 44, -13, -5, 18, { z: s * 24, r: 3.4 })]))));
g.part('Guarda-mão', gm.bevel({ width: 0.6, segments: 2, angle: 50 }), W);
g.part('Anéis do guarda-mão', [g.body([[46, 36, -18, 36, 2.7], [53, 36.4, -18.4, 37, 2.7]], { linear: true, seg: 72 }).subtract(g.turn([[40, 12.2], [60, 12.2]], { seg: 40 })), g.body([[205, 35.4, -18, 37, 2.7], [213, 34, -16, 34, 2.7]], { linear: true, seg: 72 }).subtract(g.turn([[200, 10.4], [220, 10.4]], { seg: 40 }))].map((m) => m.bevel({ width: 0.8, segments: 3, angle: 50 })), M);

/* ---------- coronha vazada de compensado ---------- */
const fora = shape([[-222, 4], [-250, 6], [-300, -4], [-420, -12], [-576, -20], [-584, -26], [-586, -140], [-578, -146], [-556, -142], [-440, -106], [-360, -98], [-334, -106], [-318, -126], [-300, -134], [-280, -130], [-270, -114], [-256, -76], [-240, -50], [-222, -34]]).round(9),
  vao = shape([[-296, -34], [-420, -42], [-540, -50], [-552, -58], [-552, -108], [-540, -114], [-440, -86], [-366, -76], [-336, -78], [-322, -92], [-304, -100], [-294, -92], [-286, -60]]).round(11);
let cor = g.plate(fora.subtract(vao), 38, { b: 9, seg: 6 }).subtract(g.plate([[-240, -26], [-216, -26], [-216, 14], [-240, 14]], 24, { b: 0 }));
g.part('Coronha', cor.bevel({ width: 0.4, segments: 2, angle: 60 }), W);
g.part('Apoio de rosto', [g.body([[-520, 7, -14, 34, 2.6], [-512, 9, -14, 38, 2.4], [-380, 13, -10, 38, 2.4], [-370, 11, -10, 34, 2.6]], { steps: 7, seg: 72, cap: [2, 2] }), ...[-486, -404].map((x) => g.box(x - 6, x + 6, -32, -6, 41, { r: 2 }))], g.rubber('#3a2a20'));
g.part('Soleira', g.plate([[-582, -20], [-592, -24], [-595, -80], [-592, -138], [-584, -148], [-578, -144]], 38, { r: 3, b: 4, seg: 5 }), g.rubber());
g.part('Argola da coronha', g.wire([[-520, -126, -8], [-520, -132, -13], [-524, -142, -13], [-524, -142, 13], [-520, -132, 13], [-520, -126, 8]], 1.8), aco);
g.part('Guarda-mato', [g.strip([[-122, -33], [-126, -58], [-134, -70], [-150, -76], [-186, -76], [-204, -70], [-216, -54], [-222, -36]], 2.6, 15, { smooth: 8, b: 0.8 }), g.plate([[-122, -30], [-220, -26], [-220, -30], [-122, -35]], 22, { b: 0.6 }).subtract(g.box(-196, -164, -50, -10, 9))], M);
g.part('Gatilho', g.plate([...smooth2([[-172, -26], [-173, -38], [-177, -48], [-177, -56], [-173, -62], [-169.6, -64]], 5), [-170.6, -65.6], [-174, -65], ...smooth2([[-180.6, -62], [-185, -53], [-187, -42], [-188, -26]], 5)], 7, { r: 0.6, b: 1.8, seg: 3 }), aco);
g.part('Retém do carregador', g.plate([[-118, -34], [-124, -34], [-128, -48], [-126, -58], [-121, -56], [-117, -46]], 12, { r: 1.8, b: 1 }), M);

/* ---------- luneta PSO-1 ---------- */
g.part('Base da luneta', [g.plate([[-176, -18], [-176, 8], [-168, 14], [-160, 40], [-160, 52], [-96, 52], [-96, 40], [-104, 14], [-100, 8], [-100, -18]], 8, { r: 3, b: 1.6, z: -24 }), g.plate([[-162, 46], [-162, 54], [-94, 54], [-94, 46]], 22, { r: 1.6, b: 1.2, z: -14 }), g.plate([[-150, -16], [-116, -14], [-114, -20], [-148, -23]], 4, { r: 2, b: 1, z: -30 }), g.pin(-148, -19, 4, 6, { b: 0.8 }).move(0, 0, -30)], g.metal('Anodizado'));
g.scope(-130, 70, { len: 230, tube: 30, obj: 36, eye: 38, hood: 48 });
g.part('Olheira de borracha', g.turn([[-262, 21], [-260, 22.4], [-246, 20.4], [-240, 21], [-234, 20]], { y: 70, seg: 64, bore: 17.6 }), g.rubber());

const c = g.longMag({ x: -74, y: -14, len: 116, d: 76, w: 21.6, lean: 3, straight: 40, radius: 700, r: 3, steps: 20, ribs: [0.26, 0.52, 0.78], ribw: 4.4, rib: 0.9, rows: [0.34, 0.92], foot: [4, 1.6], cal: '7.62x54R', n: 1, gira: 20 });
g.longRig({
  capsula: { cal: '7.62x54R', x: -29, at: { x: -50, y: 12, z: 14 }, sai: [1, 1.8, 2.8] },
  ferrolho: { n: ['Ferrolho'], x: -29, curso: 100, lock: true }, gatilho: { n: ['Gatilho'], x: -180, y: -26 }, retem: { n: ['Retém do carregador'], x: -121, y: -36, press: { rz: 12 } },
  seletor: { n: ['Seletor'], x: -206, y: -4, z: 17, stops: [{ rz: -12 }], fire: { rz: -12 } }, mag: c,
  eixos: [['eixo_tampa', -124, 20, 0, ['Tampa da caixa']], ['eixo_chaveta', -226, 2, 0, ['Chaveta da tampa']], ['eixo_mola', -230, 16, 0, ['Mola recuperadora']], ['eixo_luneta', -138, 0, -20, ['Base da luneta', 'Luneta', 'Torres da luneta', 'Para-sol', 'Lentes', 'Olheira de borracha']], ['eixo_cursor', 6, 37, 0, ['Cursor da alça']], ['eixo_alca', 36, 35.6, 0, ['Alça de mira', 'eixo_cursor']], ['eixo_rosto', -444, 0, 0, ['Apoio de rosto']]],
  boca: [640, 0], mira: [-262, 70], ejecao: [-70, 12, 16], mao: [-268, -86], mao2: [120, -24], rate: 220, kick: 1.35, tilt: { rx: 26, rz: 9 },
  desmonta: [['eixo_carregador', { y: -230 }], ['eixo_luneta', { x: -110, z: -90 }], ['eixo_chaveta', { z: 70 }], ['eixo_tampa', { y: 70 }], ['eixo_mola', { x: -30, y: 120 }], ['eixo_ferrolho', { x: -80, y: 90 }]],
});
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Quebra-chamas': 0.1, 'Anéis do guarda-mão': 0.1, Cano: -0.06, 'Guarda-mato': 0.1, 'Cursor da alça': 0.1 });
