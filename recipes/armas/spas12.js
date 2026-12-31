// SPAS-12, escopeta de combate calibre 12 que atira de bomba ou semiautomática, com coronha de chapa dobrável por cima. 1041 mm com a coronha aberta, cano de 546 mm, 8+1 tiros. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('SPAS-12', { finish: 'Oxidado', stock: 'Preto', wear: 0.38 });
const M = g.metal(), P = g.furniture(), aco = g.steel('#8a8e91', 0.28), esc = g.steel('#55585c', 0.42), TB = -29;

/* ---------- cano, camisa ventilada e depósito ---------- */
g.part('Cano', g.barrel([[-24, 13], [6, 13], [30, 12], [470, 11.4], [520, 11.4], [522, 10.6]], 18.5), M);
g.part('Anel do cano', [g.turn([[452, 14], [453, 15], [472, 15], [473, 14]], { seg: 72 }), g.bar(circle(15.4, 64).move(0, TB).union(rect(16, 30).move(0, TB / 2)), 452, 473, { b: 0.8 }).subtract(g.turn([[440, 11], [480, 11]], { seg: 40 }))], M);
let cam = g.bar(shape([[-19, -10], [19, -10], [20, 0], [18, 14], [12, 21], [-12, 21], [-18, 14], [-20, 0]]).round(5), 2, 330, { b: 1.2 }).subtract(g.turn([[-4, 14.6], [340, 14.6]], { seg: 56 }), g.box(-4, 340, -20, -4, 34), ...Array.from({ length: 9 }, (_, i) => g.both((s) => g.box(22 + i * 34, 46 + i * 34, 2, 10, 10, { z: s * 19, r: 3 }))), ...Array.from({ length: 9 }, (_, i) => g.box(22 + i * 34, 46 + i * 34, 12, 30, 8, { r: 3 })));
g.part('Camisa do cano', cam.bevel({ width: 0.5, segments: 2, angle: 46 }), M);
g.part('Tubo do depósito', g.turn([[-10, 13.4], [474, 13.4]], { y: TB, seg: 72 }), M);
g.part('Tampa do tubo', g.turn([[472, 14.6], [473, 15.6], [496, 15.6], [498, 14.4], [504, 9], [505, 4]], { y: TB, seg: 72 }), g.knurl(M, 475, 493, 15.6, { y: TB, pitch: 1.8 }));
g.part('Base da massa', [g.plate([[496, 8], [498, 18], [502, 22], [514, 22], [518, 16], [518, 8]], 13, { r: 1.4, b: 1.2 }), g.both((s) => g.plate([[498, 18], [501, 38], [505, 40], [511, 40], [515, 36], [516, 16]], 2.4, { r: 2, b: 0.7, z: s * 5.6 }))], M);
g.part('Massa de mira', g.plate([[503, 20], [505, 36], [508.4, 36], [512, 20]], 2, { b: 0.3 }), aco);

/* ---------- caixa ---------- */
const sec = shape([[-20, -46], [20, -46], [21, -38], [21, 12], [16, 21], [10, 24], [-10, 24], [-16, 21], [-21, 12], [-21, -38]]).round(2.4);
let cx = g.bar(sec, -232, 2, { b: 0.9 }).subtract(g.bar(sec.offset(-3.4), -228, -8, { b: 0 }), g.turn([[-12, 13.4], [6, 13.4]], { seg: 56 }), g.turn([[-12, 13.8], [6, 13.8]], { y: TB, seg: 56 }), g.plate(shape([[-108, -10], [-28, -10], [-28, 13], [-108, 13]]).round(3.4), 20, { b: 0, z: 20 }), g.box(-120, -12, -60, -40, 25, { r: 2 }), g.box(-222, -124, -60, -40, 28), g.box(-176, -108, 1, 5, 14, { z: 20, r: 1 }));
g.part('Caixa', cx.bevel({ width: 0.4, segments: 2, angle: 44 }), g.brand(M, -120, -12, -21.1, 96, { look: 'linha', model: 'SPAS-12', cal: '12', serial: 'FB-26-071' }));
g.part('Nervuras da caixa', g.both((s) => join([g.bead([[-222, 18], [-16, 18]], 19 * s, { w: 3, h: 1 }), g.bead([[-222, -36], [-16, -36]], 21 * s, { w: 4, h: 1.2 })])), M);
g.part('Alça de mira', [g.plate([[-210, 22], [-210, 27], [-176, 27], [-172, 22]], 16, { r: 1, b: 0.8 }), g.plate([[-206, 26], [-205, 36], [-201, 36], [-198, 26]], 18, { r: 1, b: 0.6 }).subtract(g.box(-220, -190, 32, 50, 3))], M);
g.part('Pinos da caixa', [[-130, -34], [-212, -30], [-24, -40]].map(([x, y]) => g.pin(x, y, 3.4, 43.4, { b: 0.7 })), esc);

/* ---------- ferrolho, elevador ---------- */
g.part('Ferrolho', [g.bar(circle(12.6, 64), -120, -24, { b: 0.8 }).subtract(g.turn([[-26, 11], [-20, 11]], { seg: 48 }), g.box(-60, -20, -2.6, 3.4, 5, { z: 12, r: 0.4 })), g.box(-104, -90, -1.6, 4.6, 14, { z: 17, r: 1 }), g.turn([[0, 5], [2, 6], [14, 6.6], [20, 5.6], [22, 3]], { seg: 36 }).rotate(0, -90, 0).move(-97, 1.5, 22)], g.steel('#a4a8aa', 0.24));
g.part('Extrator', g.plate([[-55, -2.2], [-55, 3], [-28, 3], [-22.6, 2.2], [-22.6, -1.4], [-28, -2.2]], 3, { r: 0.6, b: 0.4, z: 11.2 }), aco);
g.part('Elevador', [g.plate([[-122, -38], [-112, -36], [-20, -41], [-18, -43], [-108, -43.4], [-120, -42]], 22, { r: 0.6, b: 0.6 })], aco);
g.part('Barras de acionamento', [g.both((s) => g.box(-96, 130, -26, -17, 2.4, { z: 14.6 * s, r: 0.6 })), g.turn([[110, 15.6], [300, 15.6]], { y: TB, seg: 64, bore: 13.8 })], M);

/* ---------- telha grande com frisos e punho ---------- */
let telha = g.body([[96, -6, -52, 48, 3.2, 2.6], [106, -5, -58, 55, 3.2, 2.5], [286, -5, -58, 55, 3.2, 2.5], [300, -6, -52, 49, 3.2, 2.6]], { cap: [2, 2], steps: 8, seg: 112 }).subtract(g.turn([[80, 15.2], [320, 15.2]], { seg: 56 }), g.turn([[80, 15.8], [320, 15.8]], { y: TB, seg: 64 }), g.box(80, 320, -12, 10, 42), ...Array.from({ length: 13 }, (_, i) => g.both((s) => g.box(116 + i * 13.4, 122 + i * 13.4, -50, -16, 4, { z: s * 27.6, r: 1.6 }))), ...Array.from({ length: 13 }, (_, i) => g.box(116 + i * 13.4, 122 + i * 13.4, -64, -55.6, 34, { r: 1.4 })));
g.part('Telha', telha.bevel({ width: 0.6, segments: 2, angle: 52 }), P);
g.part('Trava da telha', g.pin(290, -34, 5, 58, { b: 1.4 }), M);
let gt = g.plate(shape([[-126, -42], [-126, -50], [-136, -56], [-214, -56], [-232, -50], [-240, -40], [-240, -14], [-226, -12], [-222, -42]]).round(3), 34, { b: 2.4, seg: 4 }).subtract(g.box(-196, -160, -70, -30, 9)).union(g.strip([[-136, -52], [-138, -68], [-146, -80], [-162, -85], [-194, -84], [-206, -78], [-212, -54]], 3.4, 16, { smooth: 8, b: 1.1 }));
g.part('Caixa do gatilho', gt.bevel({ width: 0.4, segments: 2, angle: 46 }), P);
g.part('Punho', g.post([[-158, -286, -248, 28, 2.8], [-154, -288, -245, 32, 2.7], [-130, -280, -238, 34, 2.6], [-104, -268, -229, 34, 2.6], [-84, -258, -220, 33, 2.6], [-68, -254, -213, 32, 2.7], [-56, -256, -210, 31, 3], [-46, -258, -210, 31, 3.4]], { cap: [2.6, 0], steps: 8, seg: 80 }), g.grip(P, 'checker', [[-252, -70], [-222, -72], [-246, -146], [-280, -146]], { pitch: 1.9, depth: 0.5 }));
g.part('Gatilho', g.plate([...smooth2([[-170, -48], [-171, -58], [-175, -66], [-175, -72], [-171, -77], [-167.6, -79]], 5), [-168.6, -80.6], [-172, -80], ...smooth2([[-178.6, -77], [-183, -70], [-185, -60], [-186, -48]], 5)], 7.4, { r: 0.6, b: 1.8, seg: 3 }), aco);
g.part('Trava', [g.pin(-150, -54, 4.6, 36, { b: 0.8 }), g.plate([[-146, -51], [-162, -52], [-166, -55], [-162, -58], [-146, -58]], 3, { r: 1.6, b: 0.8, z: 18.4 })], M);

/* ---------- coronha de chapa que dobra por cima, com gancho ---------- */
g.part('Base da coronha', [g.plate([[-230, 14], [-246, 12], [-250, 4], [-250, -20], [-244, -26], [-230, -26]], 36, { r: 3, b: 2 }), g.pin(-242, 8, 5, 46, { b: 1 })], M);
g.part('Coronha', [g.both((s) => g.plate(shape([[-238, 14], [-246, 16], [-500, 8], [-508, 0], [-500, -6], [-250, 1], [-238, 2]]).round(3), 3, { b: 1, z: s * 20.4 })), g.box(-470, -440, -3, 6, 41, { r: 2 }), g.box(-330, -316, 1, 9, 41, { r: 2 })], M);
g.part('Soleira', [g.plate(shape([[-498, 12], [-508, 12], [-516, -4], [-518, -90], [-510, -100], [-504, -92], [-506, -10], [-498, -6]]).round(3), 44, { b: 1.4 }).subtract(g.box(-530, -500, -80, -24, 20, { r: 4 }))], M);
g.part('Gancho da coronha', [g.wire([[-474, 0, 0], [-474, -26, 0], [-468, -44, 0], [-448, -52, 0], [-430, -44, 0], [-426, -30, 0]], 3.6, { seg: 24 }), g.pin(-474, 1, 5, 12, { b: 1 })], M);
g.part('Argolas', [g.wire([[484, TB - 14, 0], [484, TB - 20, 12], [488, TB - 30, 12], [488, TB - 30, -12], [484, TB - 20, -12]], 1.7, { closed: true }), g.wire([[-240, 2, -23], [-240, -4, -30], [-246, -16, -30], [-252, -14, -30], [-248, 0, -30]], 1.6, { closed: true })], aco);

const c1 = g.shotshell(-12, TB), u = g.shotshell(-24, 0, 0, { usado: true });
g.part('Base do cartucho', c1.base, g.brass()); g.part('Corpo do cartucho', c1.corpo, g.hull()); g.part('Cartucho usado', u.corpo, g.hull()); g.part('Base do cartucho usado', u.base, g.brass());
g.joint('eixo_base_usada', -24, 0, 0, ['Base do cartucho usado', 'Cartucho usado']);
g.pump({
  telha: { x: 200, y: TB, n: ['Telha', 'Barras de acionamento', 'Trava da telha'], curso: 92 }, ferrolho: { x: -24, y: 0, n: ['Ferrolho', 'Extrator'] }, capsula: 'eixo_base_usada', cartucho: { n: ['Base do cartucho', 'Corpo do cartucho'], x: -12, y: TB, de: { x: -80, y: -170, z: 40, rz: 24 }, entra: { x: 74 } },
  elevador: { x: -118, y: -40, n: ['Elevador'], rz: 13 }, gatilho: { x: -178, y: -46, n: ['Gatilho'], rz: -13 }, trava: { x: -150, y: -54, n: ['Trava'], para: { rz: -70 } },
  boca: [522, 0], mira: [-203, 36], ejecao: [-68, 3, 22], mao: [-248, -100], mao2: [200, -56], kick: 2, recarrega: 5,
});
g.joint('eixo_gancho', -474, 1, 0, ['Gancho da coronha']); g.joint('eixo_soleira', -500, 2, 0, ['Soleira']); g.joint('eixo_coronha', -242, 8, 0, ['Coronha', 'eixo_soleira', 'eixo_gancho']);
g.anim('Dobrar a coronha', { seconds: 2.8, cues: [[0.1, 'clique'], [1, 'clique'], [2.6, 'clique']] }, { eixo_coronha: [[0.1, { rz: 0 }], [0.9, { rz: -174 }], [1.7, { rz: -174 }], [2.5, { rz: 0 }]], eixo_soleira: [[0.5, { rz: 0 }], [0.95, { rz: 84 }], [1.65, { rz: 84 }], [2.1, { rz: 0 }]] });
g.anim('Girar o gancho', { seconds: 1.8 }, { eixo_gancho: [[0, { ry: 0 }], [0.5, { ry: 90 }], [1.1, { ry: 90 }], [1.6, { ry: 0 }]] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Barras de acionamento': -0.12 });
