// M1 Garand, fuzil semiautomático .30-06 alimentado por pente de 8 tiros que entra por cima e salta quando acaba. 1100 mm de comprimento, cano de 610 mm. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('M1 Garand', { finish: 'Fosfatizado', stock: 'Nogueira', wear: 0.42 });
const M = g.metal(), W = g.furniture(), aco = g.steel('#8a8d90', 0.3), esc = g.steel('#55585c', 0.42);
const aoX = (r, x0, x1, y, c = 0) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, 0);

/* ---------- caixa forjada, aberta em cima ---------- */
let cx = g.plate([[-222, -8], [-216, -22], [0, -22], [0, 0], [-196, 0], [-222, 4]], 34, { r: 1, b: 1 }).union(g.turn([[-42, 15], [-41, 16], [-1, 16], [0, 15]], { seg: 72 }), g.both((s) => g.box(-196, -40, -8, 7, 5, { z: s * 14.6, r: 1.4 })), g.plate([[-222, 0], [-222, 14], [-214, 22], [-172, 22], [-166, 16], [-166, 0]], 31, { r: 2.4, b: 2, seg: 4 }));
cx = cx.subtract(g.box(-165, -42, -7, 20, 24.4), g.turn([[-218, 10.4], [-30, 10.4]], { seg: 48 }), g.turn([[-42, 11.4], [4, 11.4]], { seg: 48 }), g.box(-132, -40, -40, 0, 26, { r: 1 }), g.box(-168, -160, 6, 24, 15));
g.part('Caixa', cx.bevel({ width: 0.35, segments: 2, angle: 44 }), g.mark(g.brand(M, -120, -15, -17.1, 46, { look: 'linha', model: 'M1', cal: '.30-06', serial: 'FB-26-063' }), 'FB-26-063', -120, -15, 17.1, 34, { font: 'mono' }));
g.part('Guia da lâmina', g.plate([[-172, 14], [-172, 25], [-160, 25], [-158, 14]], 22, { r: 1, b: 0.8 }).subtract(g.box(-176, -150, 16, 30, 13)), M);

/* ---------- ferrolho rotativo e haste de manejo ---------- */
g.part('Ferrolho', [g.turn([[-122, 7], [-120, 9.6], [-48, 9.6], [-46, 8.6], [-38, 8.6], [-37, 8]], { seg: 56 }).subtract(g.turn([[-41, 6.4], [-30, 6.4]], { seg: 28 }), g.box(-116, -92, 4, 20, 9)), g.plate([[-62, -4], [-62, 6], [-58, 9], [-46, 9], [-44, 4], [-44, -4]], 8, { r: 1.6, b: 1.4, z: 11 }), g.box(-74, -36.6, 3, 7, 4, { z: 7, r: 0.8 })], aco);
g.part('Haste de manejo', [g.plate([[-72, -6], [-72, 8], [-64, 12], [-46, 12], [-40, 6], [-20, 4], [40, -6], [60, -16], [60, -23], [34, -14], [-20, -6]], 5, { r: 1.6, b: 1.2, seg: 3, z: 19.6 }), g.wire([[56, -19, 19], [74, -21, 14], [96, -21.6, 4], [120, -21.6, 0]], 4.6, { seg: 24 }), g.turn([[112, 6.4], [440, 6.4], [441, 7.2], [480, 7.2]], { y: -21.6, seg: 40 }),
  // alavanca curva onde o dedo engata
  g.plate([[-66, 0], [-66, 9], [-60, 13], [-48, 13], [-44, 8], [-46, 2]], 17, { r: 3, b: 2.6, seg: 5, z: 28 }).subtract(g.turn([[-90, 9], [-59, 9]], { y: 12, z: 34, seg: 32 }))], M);
g.part('Mola recuperadora', g.spring(-30, 108, -21.6, 4.2, 0.9, 22), g.steel('#9a9da0', 0.3));

/* ---------- alça de mira com dois botões ---------- */
g.part('Base da alça', [g.plate([[-214, 18], [-214, 26], [-208, 31], [-184, 31], [-176, 26], [-174, 18]], 30, { r: 1.6, b: 1.4 }), g.both((s) => g.plate([[-212, 24], [-208, 42], [-202, 46], [-192, 45], [-186, 38], [-184, 24]], 3, { r: 3, b: 0.8, z: s * 12.6 }))], M);
g.part('Alça de mira', [g.plate([[-206, 28], [-206, 43], [-203.4, 43], [-201, 28]], 12, { r: 1.4, b: 0.5 }).subtract(g.pin(0, 0, 1.6, 20).rotate(0, 90, 0).move(-204, 38, 0)), g.box(-206, -186, 27, 30.6, 12, { r: 0.8 })], aco);
const bot = (x, y, s) => g.turn([[0, 9], [1, 10], [8, 10], [9, 9], [9.6, 5]], { seg: 48 }).rotate(0, -90 * s, 0).move(x, y, 14.4 * s);
g.part('Botão lateral', bot(-198, 33, 1), g.knurl(M, -209, -187, 9.7, { y: 33 })); g.part('Botão de altura', bot(-198, 33, -1), g.mark(g.knurl(M, -209, -187, 9.7, { y: 33 }), '2 4 6 8', -198, 33, -24.1, 12, { font: 'mono' }));

/* ---------- cano, cilindro de gases, telhas e massa ---------- */
g.part('Cano', g.barrel([[-37, 11.4], [6, 11.4], [12, 10.4], [250, 9.2], [420, 8.6], [560, 8.2], [572, 7.6]], 7.62), M);
let cg = aoX(12.4, 446, 552, -21.6, 1).add(aoX(12, 446, 470, 0, 1), 3).add(aoX(12, 528, 552, 0, 1), 3).add(sdf.box(20, 20, 12, 2).move(458, -11, 0), 3).add(sdf.box(20, 20, 12, 2).move(540, -11, 0), 3);
g.part('Cilindro de gases', g.sculpt(cg.sub(aoX(8, 440, 500, -21.6), 0.2), 0.65), M);
g.part('Bujão dos gases', [g.plate([[552.4, 9], [552.4, -30], [560, -34], [562, -30], [562, 9]], 21, { r: 2, b: 1.4 }).subtract(g.turn([[540, 9.4], [570, 9.4]], { seg: 40 })), g.turn([[561, 9], [562, 9.6], [567, 9.6], [568, 8.6]], { y: -21.6, seg: 48 }).subtract(g.box(565, 570, -23, -20, 30), g.box(565, 570, -40, 0, 2.4))], M);
g.part('Base da massa', [g.plate([[530, 10], [531, 18], [535, 20], [547, 20], [551, 16], [551, 10]], 12, { r: 1.4, b: 1.2 }), g.both((s) => g.plate([[531, 16], [534, 38], [538, 43], [545, 43], [549, 38], [551, 16]], 2.4, { r: 2.4, b: 0.7, z: s * 7.4 }).warp((v) => [v.x, v.y, v.z + s * 0.0082 * Math.max(0, v.y - 18) ** 2]))], M);
g.part('Massa de mira', g.plate([[535, 17], [537, 38], [540.4, 38], [545, 17]], 1.9, { b: 0.2 }), aco);
g.part('Braçadeira', [g.body([[236, 18, -37, 42, 2.9, 2.7], [250, 17.4, -36, 41, 2.9, 2.7]], { linear: true, seg: 72 }).subtract(g.body([[230, 15.4, -34.4, 38, 2.9, 2.7], [256, 15.4, -34.4, 38, 2.9, 2.7]], { linear: true, seg: 72 })).bevel({ width: 0.8, segments: 3, angle: 50 }), g.pin(243, -30, 2.4, 34, { b: 0.5 }), g.wire([[242, -36, 0], [242, -43, 13], [246, -53, 13], [246, -53, -13], [242, -43, -13]], 1.7, { closed: true })], M);
const telha = (a, b) => g.body([[a, 15.6, -6, 33, 2.6], [a + 8, 17, -6, 36, 2.5], [b - 8, 16.4, -6, 34, 2.5], [b, 15.4, -6, 32, 2.6]], { steps: 10, seg: 96, cap: [1, 1] }).subtract(g.turn([[a - 10, 12], [b + 10, 12]], { seg: 48 }), g.box(a - 10, b + 10, -20, -1.6, 60));
g.part('Telha traseira', telha(2, 236).subtract(g.plate([[-2, -2], [-2, 6], [30, 6], [64, -2]], 14, { b: 0, z: 23 })).bevel({ width: 0.5, segments: 2, angle: 48 }), W);
g.part('Telha dianteira', g.body([[251, 15, -13, 33, 2.5], [260, 16, -14, 35, 2.4], [430, 15, -13, 33, 2.4], [444, 14, -12, 30, 2.5]], { steps: 10, seg: 96, cap: [1, 1] }).subtract(g.turn([[240, 12], [460, 12]], { seg: 48 }), g.turn([[240, 8.8], [460, 8.8]], { y: -21.6, seg: 40 })).bevel({ width: 0.5, segments: 2, angle: 48 }), W);
g.part('Ponteira da coronha', g.body([[249, 1, -35, 38, 2.9, 2.7], [258, -4, -33, 34, 2.9, 2.7]], { linear: true, seg: 72 }).subtract(g.turn([[240, 12], [270, 12]], { seg: 40 }), g.turn([[240, 8.6], [270, 8.6]], { y: -21.6, seg: 40 })).bevel({ width: 1, segments: 3, angle: 50 }), M);

/* ---------- coronha inteiriça de nogueira ---------- */
let cor = g.body([[-522, -32, -158, 38, 2.6, 2.6], [-513, -31, -160, 42, 2.6, 2.6], [-480, -27, -141, 43, 2.6, 2.6], [-420, -22, -120, 42, 2.6, 2.6], [-366, -17, -101, 39, 2.6, 2.6], [-330, -15, -92, 37, 2.6, 2.6], [-308, -15, -92, 36, 2.6, 2.6], [-292, -14, -88, 36, 2.6, 2.6], [-272, -12, -72, 36, 2.6, 2.6], [-252, -9, -58, 37, 2.8, 2.8], [-232, -4, -52, 40, 3.2, 3], [-206, -3, -50, 44, 3.6, 3], [-120, -3, -50, 45, 3.6, 3], [-20, -3, -47, 45, 3.4, 2.9], [60, -2, -41, 44, 3, 2.8], [150, -2, -37, 42, 2.9, 2.7], [250, -2, -34, 39, 2.9, 2.7]], { cap: [1, 1.2], steps: 7, seg: 96 });
cor = cor.subtract(g.plate([[-223, -23], [1, -23], [1, 30], [-223, 30]], 34.8, { b: 0 }), g.box(-134, -36, -70, 0, 27.6, { r: 1 }), g.box(-222, -130, -70, -10, 19, { r: 1 }), g.turn([[-2, 13.4], [300, 13.4]], { seg: 48 }), g.turn([[20, 9], [300, 9]], { y: -21.6, seg: 40 }), g.box(20, 300, -22, 0, 16), g.plate([[-78, 20], [-78, -8], [0, -8], [70, -26], [76, -20], [76, 20]], 14, { b: 0, z: 23 }));
g.part('Coronha', cor.bevel({ width: 0.6, segments: 2, angle: 50 }), W);
g.part('Soleira', g.plate([[-520, -30], [-527, -34], [-529, -92], [-527, -152], [-523, -161], [-518, -159], [-520, -80]], 42, { r: 1.6, b: 2.6, seg: 4 }), M);
g.part('Parafusos da soleira', [-52, -140].map((y) => g.screw(0, 0, 0, 4, 'slot', 90).rotate(0, -90, 0).move(-527 + 0.4, y, 0)), esc);
g.part('Argola traseira', [g.plate([[-452, -134], [-418, -122], [-418, -118], [-452, -130]], 13, { r: 1, b: 0.8 }), g.wire([[-434, -126, 0], [-434, -134, 13], [-438, -144, 13], [-438, -144, -13], [-434, -134, -13]], 1.7, { closed: true })], aco);

/* ---------- mecanismo do gatilho ---------- */
g.part('Guarda-mato', [g.plate([[-216, -48], [-132, -48], [-132, -53], [-216, -55]], 18, { r: 1, b: 1 }).subtract(g.box(-196, -162, -60, -40, 9)), g.strip([[-138, -52], [-138, -64], [-142, -74], [-154, -80], [-192, -80], [-206, -74], [-212, -64], [-216, -53]], 2.8, 14, { smooth: 8, b: 0.9 })], M);
g.part('Gatilho', g.plate([...smooth2([[-172, -46], [-173, -54], [-176, -61], [-176, -66], [-172, -71], [-168.6, -73]], 5), [-169.6, -74.6], [-173, -74], ...smooth2([[-179.6, -71], [-184, -64], [-186, -55], [-187, -46]], 5)], 7.4, { r: 0.6, b: 1.6, seg: 3 }), M);
g.part('Trava', g.plate([[-134, -48], [-146, -48], [-150, -60], [-150, -72], [-147, -74], [-143, -66], [-137, -62], [-134, -58]], 8, { r: 1.6, b: 1.2 }).subtract(g.pin(-143.4, -57, 2.4, 20)), M);
g.part('Cão', g.plate([[-160, -26], [-172, -12], [-178, -6], [-174, -3], [-164, -8], [-150, -24]], 9, { r: 2, b: 1.2 }), aco);

g.part('Retém do pente', [g.pin(-146, -14, 6, 5, { b: 0.8 }).move(0, 0, -20.4)], g.knurl(M, -154, -138, 5.6, { y: -14 }));
g.part('Fundo do depósito', g.plate([[-132, -46], [-132, -53], [-40, -52], [-36, -46]], 27, { r: 1.4, b: 1.2 }), M);
g.part('Transportador', g.box(-126, -48, -42, -39, 17, { r: 1 }), aco);
/* ---------- pente de 8 cartuchos ---------- */
const est = [], bal = []; for (let i = 0; i < 8; i++) { const r = g.cartridge('.30-06', -124, -6 - Math.floor(i / 2) * 9.6 - (i % 2) * 4.8, (i % 2 ? 1 : -1) * 5.6, 0, 20); est.push(r.shell); bal.push(r.bullet); }
g.part('Cartuchos do pente', est, g.brass()); g.part('Balas do pente', bal, g.copper());
const pl = g.plate(shape([[-126.4, 0], [-126.4, -42], [-108, -42], [-94, -32], [-94, -10], [-108, 0]]).round(3), 25, { b: 0.8 }).subtract(g.box(-125, -80, -50, 10, 22.6), g.both((s) => g.box(-120, -112, -30, -12, 6, { z: s * 12.4, r: 2 })));
g.part('Pente', pl, g.steel('#6f7377', 0.34));

g.longRig({
  capsula: { cal: '.30-06', x: -37, at: { x: -56, y: 10, z: 8 }, sai: [0.8, 2.2, 1.8] },
  ferrolho: { n: ['Ferrolho'], x: -37, curso: 108, lock: true, com: { eixo_haste: [{ x: -36 }, { x: -72 }, { x: -108 }], eixo_cao: { rz: -40 } } },
  gatilho: { n: ['Gatilho'], x: -180, y: -46 }, clipe: { n: ['Pente'], balas: ['Cartuchos do pente', 'Balas do pente'], x: -88, y: -22, sobe: 60, fica: true },
  eixos: [['eixo_haste', -50, 0, 18, ['Haste de manejo']], ['eixo_mola', -30, -21.6, 0, ['Mola recuperadora']], ['eixo_cao', -156, -24, 0, ['Cão']], ['eixo_trava', -140, -50, 0, ['Trava']], ['eixo_retem', -146, -14, -20, ['Retém do pente']], ['eixo_elevador', -126, -40, 0, ['Transportador']], ['eixo_botao_lateral', -198, 33, 14, ['Botão lateral']], ['eixo_botao_altura', -198, 33, -14, ['Botão de altura']], ['eixo_alca', -204, 29, 0, ['Alça de mira']], ['eixo_bujao', 558, -21.6, 0, ['Bujão dos gases']], ['eixo_telha', 120, 14, 0, ['Telha traseira']], ['eixo_guarda_mato', -174, -50, 0, ['Guarda-mato', 'Fundo do depósito']]],
  boca: [572, 0], mira: [-204, 38], ejecao: [-94, 14, 12], mao: [-268, -58], mao2: [80, -40], rate: 260, kick: 1.35,
  desmonta: [['eixo_guarda_mato', { y: -90 }], ['eixo_bujao', { x: 70 }], ['eixo_telha', { y: 90 }], ['eixo_ferrolho', { y: 100 }]],
});
g.anim('Regular a alça', { seconds: 2 }, { eixo_botao_altura: [[0, { rz: 0 }], [0.6, { rz: 80 }], [1.2, { rz: 80 }], [1.8, { rz: 0 }]], eixo_alca: [[0, { y: 0 }], [0.6, { y: 4 }], [1.2, { y: 4 }], [1.8, { y: 0 }]] });
g.anim('Trocar a trava', { seconds: 1.3, cues: [[0.2, 'seletor'], [0.9, 'seletor']] }, { eixo_trava: [[0, { rz: 0 }], [0.2, { rz: 14 }], [0.75, { rz: 14 }], [0.95, { rz: 0 }]] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ Braçadeira: 0.1, 'Ponteira da coronha': 0.1 });
