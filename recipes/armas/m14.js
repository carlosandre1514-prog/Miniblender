// M14, fuzil 7,62×51 mm de coronha inteiriça de nogueira. 1118 mm de comprimento, cano de 559 mm, 20 tiros. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('M14', { finish: 'Fosfatizado', stock: 'Nogueira', wear: 0.38 });
const M = g.metal(), W = g.furniture(), aco = g.steel('#8a8d90', 0.3), esc = g.steel('#55585c', 0.42);
const aoX = (r, x0, x1, y, c = 0) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, 0);

/* ---------- caixa forjada, aberta em cima ---------- */
let cx = g.plate([[-222, -8], [-216, -22], [0, -22], [0, 0], [-196, 0], [-222, 4]], 34, { r: 1, b: 1 }).union(g.turn([[-42, 15], [-41, 16], [-1, 16], [0, 15]], { seg: 72 }), g.both((s) => g.box(-196, -40, -8, 7, 5, { z: s * 14.6, r: 1.4 })), g.plate([[-222, 0], [-222, 14], [-214, 22], [-172, 22], [-166, 16], [-166, 0]], 31, { r: 2.4, b: 2, seg: 4 }));
cx = cx.subtract(g.box(-165, -42, -7, 20, 24.4), g.turn([[-218, 10.4], [-30, 10.4]], { seg: 48 }), g.turn([[-42, 11.4], [4, 11.4]], { seg: 48 }), g.box(-132, -40, -40, 0, 26, { r: 1 }), g.box(-168, -160, 6, 24, 15));
g.part('Caixa', cx.bevel({ width: 0.35, segments: 2, angle: 44 }), g.mark(g.brand(M, -120, -15, -17.1, 46, { look: 'linha', model: 'M14', cal: '7.62x51', serial: 'FB-26-062' }), 'FB-26-062', -120, -15, 17.1, 34, { font: 'mono' }));
g.part('Guia da lâmina', g.plate([[-172, 14], [-172, 25], [-160, 25], [-158, 14]], 22, { r: 1, b: 0.8 }).subtract(g.box(-176, -150, 16, 30, 13)), M);

/* ---------- ferrolho rotativo e haste de manejo ---------- */
g.part('Ferrolho', [g.turn([[-122, 7], [-120, 9.6], [-48, 9.6], [-46, 8.6], [-38, 8.6], [-37, 8]], { seg: 56 }).subtract(g.turn([[-41, 6.4], [-30, 6.4]], { seg: 28 }), g.box(-116, -92, 4, 20, 9)), g.plate([[-62, -4], [-62, 6], [-58, 9], [-46, 9], [-44, 4], [-44, -4]], 8, { r: 1.6, b: 1.4, z: 11 }), g.box(-74, -36.6, 3, 7, 4, { z: 7, r: 0.8 })], aco);
g.part('Haste de manejo', [g.plate([[-72, -6], [-72, 8], [-64, 12], [-46, 12], [-40, 6], [-20, 4], [40, -6], [60, -16], [60, -23], [34, -14], [-20, -6]], 5, { r: 1.6, b: 1.2, seg: 3, z: 19.6 }), g.wire([[56, -19, 19], [74, -21, 14], [96, -21.6, 4], [120, -21.6, 0]], 4.6, { seg: 24 }), g.turn([[112, 6.4], [250, 6.4], [251, 7.2], [290, 7.2]], { y: -21.6, seg: 40 }),
  // alavanca curva onde o dedo engata
  g.plate([[-66, 0], [-66, 9], [-60, 13], [-48, 13], [-44, 8], [-46, 2]], 17, { r: 3, b: 2.6, seg: 5, z: 28 }).subtract(g.turn([[-90, 9], [-59, 9]], { y: 12, z: 34, seg: 32 }))], M);
g.part('Mola recuperadora', g.spring(-30, 108, -21.6, 4.2, 0.9, 22), g.steel('#9a9da0', 0.3));

/* ---------- alça de mira com dois botões ---------- */
g.part('Base da alça', [g.plate([[-214, 18], [-214, 26], [-208, 31], [-184, 31], [-176, 26], [-174, 18]], 30, { r: 1.6, b: 1.4 }), g.both((s) => g.plate([[-212, 24], [-208, 42], [-202, 46], [-192, 45], [-186, 38], [-184, 24]], 3, { r: 3, b: 0.8, z: s * 12.6 }))], M);
g.part('Alça de mira', [g.plate([[-206, 28], [-206, 43], [-203.4, 43], [-201, 28]], 12, { r: 1.4, b: 0.5 }).subtract(g.pin(0, 0, 1.6, 20).rotate(0, 90, 0).move(-204, 38, 0)), g.box(-206, -186, 27, 30.6, 12, { r: 0.8 })], aco);
const bot = (x, y, s) => g.turn([[0, 9], [1, 10], [8, 10], [9, 9], [9.6, 5]], { seg: 48 }).rotate(0, -90 * s, 0).move(x, y, 14.4 * s);
g.part('Botão lateral', bot(-198, 33, 1), g.knurl(M, -209, -187, 9.7, { y: 33 })); g.part('Botão de altura', bot(-198, 33, -1), g.mark(g.knurl(M, -209, -187, 9.7, { y: 33 }), '2 4 6 8', -198, 33, -24.1, 12, { font: 'mono' }));

/* ---------- cano, cilindro de gases e quebra-chamas ---------- */
g.part('Cano', g.barrel([[-37, 11.4], [6, 11.4], [12, 10.4], [250, 9], [330, 8.4], [470, 8], [522, 7.8]], 7.62, { crown: false }), M);
let cg = aoX(12, 262, 330, -21.6, 1).add(aoX(12, 262, 284, 0, 1), 3).add(sdf.box(20, 20, 12, 2).move(273, -11, 0), 3).add(sdf.box(16, 26, 26, 3).move(322, -21.6, 0), 3);
g.part('Cilindro de gases', g.sculpt(cg.sub(aoX(8, 255, 300, -21.6), 0.2), 0.6), M);
g.part('Bujão dos gases', g.turn([[330, 9.4], [331, 10.4], [338, 10.4], [339, 8], [344, 8]], { y: -21.6, seg: 6 }), aco);
g.part('Braçadeira', [g.body([[236, 0, -36, 41, 2.9, 2.7], [249, -1, -35, 40, 2.9, 2.7]], { linear: true, seg: 72 }).subtract(g.turn([[230, 12], [260, 12]], { seg: 40 }), g.turn([[230, 8], [260, 8]], { y: -21.6, seg: 40 })).bevel({ width: 1, segments: 3, angle: 50 }), g.wire([[242, -34, 0], [242, -41, 13], [246, -51, 13], [246, -51, -13], [242, -41, -13]], 1.7, { closed: true })], M);
g.part('Quebra-chamas', [g.turn([[474, 9.4], [475, 11], [494, 11], [495, 10], [500, 10], [501, 11], [562, 11], [565, 9.8]], { seg: 72, bore: 8 }).subtract(g.turn([[520, 8.8], [570, 8.8]], { seg: 48 }), ...[36, 108, 180, 252, 324].map((a) => g.box(512, 556, 6, 14, 3, { r: 1.2 }).rotate(a, 0, 0))), g.plate([[478, -8], [478, -17], [482, -20], [500, -20], [504, -16], [504, -8]], 7, { r: 1.4, b: 1 })], g.soot(M, 552, 14, 0.6));
g.part('Base da massa', [g.plate([[476, 8], [477, 18], [481, 20], [498, 20], [502, 16], [502, 8]], 12, { r: 1.4, b: 1.2 }), g.both((s) => g.plate([[478, 16], [482, 38], [486, 43], [494, 43], [498, 38], [500, 16]], 2.4, { r: 2.4, b: 0.7, z: s * 7.4 }).warp((v) => [v.x, v.y, v.z + s * 0.0082 * Math.max(0, v.y - 18) ** 2]))], M);
g.part('Massa de mira', g.plate([[485, 17], [487, 38], [490.4, 38], [495, 17]], 1.9, { b: 0.2 }), aco);
let gm = g.body([[2, 17, -6, 36, 2.6], [10, 18.6, -6, 39, 2.5], [120, 17.6, -6, 37, 2.5], [236, 16.4, -6, 35, 2.5], [244, 15.4, -6, 32, 2.6]], { steps: 10, seg: 96, cap: [1, 1] }).subtract(g.turn([[-10, 12], [260, 12]], { seg: 48 }), g.box(-10, 260, -20, -1.6, 60), g.plate([[-2, -2], [-2, 6], [30, 6], [64, -2]], 14, { b: 0, z: 23 }), g.both((s) => join(Array.from({ length: 9 }, (_, i) => g.box(76 + i * 17, 84 + i * 17, 12, 24, 7, { z: s * 7, r: 2.4 })))));
g.part('Guarda-mão', gm.bevel({ width: 0.4, segments: 2, angle: 48 }), mat('plastic', { color: '#4a3322', rough: 0.5, grain: 0.4 }).layer('scratch', { amount: 0.12, scale: 1.6, depth: 0.2 }).name('Fibra marrom'));

/* ---------- coronha inteiriça de nogueira ---------- */
let cor = g.body([[-546, -32, -158, 38, 2.6, 2.6], [-537, -31, -160, 42, 2.6, 2.6], [-480, -27, -141, 43, 2.6, 2.6], [-420, -22, -120, 42, 2.6, 2.6], [-366, -17, -101, 39, 2.6, 2.6], [-330, -15, -92, 37, 2.6, 2.6], [-308, -15, -92, 36, 2.6, 2.6], [-292, -14, -88, 36, 2.6, 2.6], [-272, -12, -72, 36, 2.6, 2.6], [-252, -9, -58, 37, 2.8, 2.8], [-232, -4, -52, 40, 3.2, 3], [-206, -3, -50, 44, 3.6, 3], [-120, -3, -50, 45, 3.6, 3], [-20, -3, -47, 45, 3.4, 2.9], [60, -2, -41, 44, 3, 2.8], [150, -2, -37, 42, 2.9, 2.7], [236, -2, -34, 39, 2.9, 2.7]], { cap: [1, 1.2], steps: 7, seg: 96 });
cor = cor.subtract(g.plate([[-223, -23], [1, -23], [1, 30], [-223, 30]], 34.8, { b: 0 }), g.box(-134, -36, -70, 0, 27.6, { r: 1 }), g.box(-222, -130, -70, -10, 19, { r: 1 }), g.turn([[-2, 13.4], [300, 13.4]], { seg: 48 }), g.turn([[20, 9], [300, 9]], { y: -21.6, seg: 40 }), g.box(20, 300, -22, 0, 16), g.plate([[-78, 20], [-78, -8], [0, -8], [70, -26], [76, -20], [76, 20]], 14, { b: 0, z: 23 }));
g.part('Coronha', cor.bevel({ width: 0.6, segments: 2, angle: 50 }), W);
g.part('Soleira', g.plate([[-544, -30], [-551, -34], [-553, -92], [-551, -152], [-547, -161], [-542, -159], [-544, -80]], 42, { r: 1.6, b: 2.6, seg: 4 }), M);
g.part('Parafusos da soleira', [-52, -140].map((y) => g.screw(0, 0, 0, 4, 'slot', 90).rotate(0, -90, 0).move(-551 + 0.4, y, 0)), esc);
g.part('Argola traseira', [g.plate([[-452, -134], [-418, -122], [-418, -118], [-452, -130]], 13, { r: 1, b: 0.8 }), g.wire([[-434, -126, 0], [-434, -134, 13], [-438, -144, 13], [-438, -144, -13], [-434, -134, -13]], 1.7, { closed: true })], aco);

/* ---------- mecanismo do gatilho ---------- */
g.part('Guarda-mato', [g.plate([[-216, -48], [-132, -48], [-132, -53], [-216, -55]], 18, { r: 1, b: 1 }).subtract(g.box(-196, -162, -60, -40, 9)), g.strip([[-138, -52], [-138, -64], [-142, -74], [-154, -80], [-192, -80], [-206, -74], [-212, -64], [-216, -53]], 2.8, 14, { smooth: 8, b: 0.9 })], M);
g.part('Gatilho', g.plate([...smooth2([[-172, -46], [-173, -54], [-176, -61], [-176, -66], [-172, -71], [-168.6, -73]], 5), [-169.6, -74.6], [-173, -74], ...smooth2([[-179.6, -71], [-184, -64], [-186, -55], [-187, -46]], 5)], 7.4, { r: 0.6, b: 1.6, seg: 3 }), M);
g.part('Trava', g.plate([[-134, -48], [-146, -48], [-150, -60], [-150, -72], [-147, -74], [-143, -66], [-137, -62], [-134, -58]], 8, { r: 1.6, b: 1.2 }).subtract(g.pin(-143.4, -57, 2.4, 20)), M);
g.part('Cão', g.plate([[-160, -26], [-172, -12], [-178, -6], [-174, -3], [-164, -8], [-150, -24]], 9, { r: 2, b: 1.2 }), aco);

g.part('Seletor', [g.pin(-172, -12, 7, 5, { b: 0.8 }).move(0, 0, 21), g.plate([[-176, -8], [-162, -9], [-158, -12], [-162, -15], [-176, -16]], 4, { r: 2, b: 1, z: 24 })], M);
g.part('Retém do carregador', g.plate([[-131, -46], [-131, -62], [-136, -72], [-140, -70], [-138, -58], [-138, -46]], 12, { r: 1.4, b: 1 }), M);
g.part('Retém do ferrolho', g.plate([[-156, -10], [-140, -10], [-136, -4], [-140, 2], [-152, 2], [-158, -4]], 4, { r: 2, b: 1, z: -19 }), M);
const c = g.longMag({ x: -84, y: -14, len: 146, d: 80, w: 25.6, lean: 0, r: 3, ribs: [0.3, 0.7], ribw: 4.4, rib: 1, rows: [0.36, 0.92], foot: [4, 1.6], cal: '7.62x51' });

g.longRig({
  capsula: { cal: '7.62x51', x: -37, at: { x: -50, y: 10, z: 8 }, sai: [0.8, 2.2, 1.8] },
  ferrolho: { n: ['Ferrolho'], x: -37, curso: 100, lock: true, com: { eixo_haste: [{ x: -34, z: 0 }, { x: -67 }, { x: -100 }], eixo_cao: { rz: -40 } }, preso: { eixo_retem_ferrolho: { rz: -6 } } },
  gatilho: { n: ['Gatilho'], x: -180, y: -46 }, retem: { n: ['Retém do carregador'], x: -134, y: -48, press: { rz: 12 } }, seletor: { n: ['Seletor'], x: -172, y: -12, z: 21, stops: [{ rz: 90 }, { rz: 0 }], auto: { rz: 90 }, fire: { rz: 0 } }, mag: c,
  eixos: [['eixo_haste', -50, 0, 18, ['Haste de manejo']], ['eixo_mola', -30, -21.6, 0, ['Mola recuperadora']], ['eixo_cao', -156, -24, 0, ['Cão']], ['eixo_trava', -140, -50, 0, ['Trava']], ['eixo_retem_ferrolho', -147, -4, -19, ['Retém do ferrolho']], ['eixo_botao_lateral', -198, 33, 14, ['Botão lateral']], ['eixo_botao_altura', -198, 33, -14, ['Botão de altura']], ['eixo_alca', -204, 29, 0, ['Alça de mira']], ['eixo_bujao', 335, -21.6, 0, ['Bujão dos gases']], ['eixo_guarda_mao', 120, 14, 0, ['Guarda-mão']]],
  boca: [565, 0], mira: [-204, 38], ejecao: [-90, 14, 12], mao: [-268, -58], mao2: [80, -40], rate: 700, auto: true, kick: 1.3,
  desmonta: [['eixo_carregador', { y: -250 }], ['eixo_bujao', { x: 70 }], ['eixo_guarda_mao', { y: 90 }], ['eixo_ferrolho', { y: 100 }]],
});
g.anim('Regular a alça', { seconds: 2 }, { eixo_botao_altura: [[0, { rz: 0 }], [0.6, { rz: 80 }], [1.2, { rz: 80 }], [1.8, { rz: 0 }]], eixo_alca: [[0, { y: 0 }], [0.6, { y: 4 }], [1.2, { y: 4 }], [1.8, { y: 0 }]] });
g.anim('Trocar a trava', { seconds: 1.3, cues: [[0.2, 'seletor'], [0.9, 'seletor']] }, { eixo_trava: [[0, { rz: 0 }], [0.2, { rz: 14 }], [0.75, { rz: 14 }], [0.95, { rz: 0 }]] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Estojos no carregador': -0.06 });
