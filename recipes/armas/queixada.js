// QUEIXADA 7,62 (metralhadora média de cinta, no estilo da M60), 7,62×51 mm. 1.105 mm, cano de 560 mm, caixa de 100 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Queixada', { finish: 'Fosfatizado', stock: 'Preto', stockColor: '#1f2124', wear: 0.4 });
const bipe = param('bipe', 'Aberto', { options: ['Aberto', 'Dobrado'], label: 'Bipé' }) === 'Aberto';
const pol = g.polymer('#202225', 0.54), M = g.metal(undefined, 0.35), L = g.metal('Oxidado', 0.3), aco = g.steel('#83878a', 0.32), bor = g.rubber(), lona = g.metal('Verde', 0.25);
const pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
/* ---------- caixa comprida, de chapa rebitada ---------- */
let cx = g.plate([[4, 20], [-46, 26], [-232, 24], [-236, 18], [-236, -50], [-168, -54], [-166, -70], [4, -70]], 46, { r: 2, b: 2, seg: 3 });
cx = cx.subtract(g.box(-228, 10, -26, 15, 38, { r: 2 }), g.box(-94, -6, 15, 60, 80), g.box(-104, -14, -20, 4, 14, { z: 24, r: 2 }), g.bar(circle(12.6, 48), -30, 20), g.both((s) => g.plate([[-222, -30], [-112, -30], [-106, -36], [-112, -42], [-222, -42]], 3, { r: 2.4, b: 0, z: 23 * s })), g.both((s) => g.plate([[-96, -34], [-6, -34], [-6, -62], [-96, -62]], 3, { r: 4, b: 0, z: 23 * s })));
g.part('Caixa', cx.bevel({ width: 0.4, segments: 2, angle: 44 }), g.brand(g.spots(M, [-226, -198, -128, -4].flatMap((x) => [1, -1].map((s) => [x, x === -4 ? -26 : 14, 3, s, 1]))), -166, -8, -23, 78, { model: 'QUEIXADA', cal: '7,62x51', serial: 'FB-26-024', fill: '#b1b2ae' }));
g.part('Guias laterais', [g.both((s) => g.box(-228, -4, -26, -21, 4, { z: 23.6 * s, r: 1 })), g.box(-108, -10, -22, 6, 2.4, { z: 24, r: 0.8 }).subtract(g.box(-102, -16, -18, 2, 6, { z: 24, r: 1.4 }))], M);
g.part('Bandeja', [g.box(-96, -6, 11.4, 15.4, 100, { z: -6, r: 1 }), g.box(-96, -6, 11.4, 21, 3, { z: -55, r: 1 })], M);
/* ---------- tampa de alimentação ---------- */
let tp = g.plate([[-226, 20], [-222, 32], [-206, 38], [-108, 42], [-24, 44], [-8, 38], [-4, 27], [-98, 27], [-104, 20]], 44, { r: 2.4, b: 4, seg: 4 }).union(g.plate([[-102, 27], [-97, 41], [-14, 41], [-8, 27]], 66, { r: 2.4, b: 5, seg: 4 }), g.both((s) => g.bead([[-200, 34], [-112, 37]], 21 * s, { w: 5, h: 2, flat: 0.3 })));
tp = tp.subtract(g.box(-214, -108, 5, 33, 36), g.box(-94, -14, 10, 33, 38), g.both((s) => join([0, 1, 2].map((i) => g.box(-88 + i * 24, -74 + i * 24, 31, 37, 6, { z: 33 * s, r: 2 })))));
g.part('Tampa de alimentação', tp.bevel({ width: 0.4, segments: 2, angle: 44 }), M);
g.part('Trava da tampa', [pino(-216, 25, 3.4, 52, { b: 0.8 }), g.plate([[-222, 20], [-210, 20], [-206, 30], [-212, 40], [-220, 38]], 5, { r: 2, b: 1.4, seg: 3, z: 26 })], aco);
/* ---------- alça de mira levantada, atrás da tampa ---------- */
g.part('Base da alça', g.box(-262, -232, 22, 32, 28, { r: 2 }), M);
g.part('Alça de mira', [g.plate([[-252, 30], [-246, 30], [-245, 70], [-253, 70]], 20, { r: 1, b: 0.8 }).subtract(g.box(-260, -240, 38, 64, 12, { r: 1.4 })), g.box(-254, -244, 48, 55, 24, { r: 1.4 }), pino(-249, 32, 3, 30, { b: 0.8 })], M);
/* ---------- cano, gases e massa ---------- */
g.part('Cano', g.barrel([[-1, 14], [60, 14], [66, 12.4], [300, 11.6], [500, 11], [540, 10.6], [560, 10.4], [562, 9], [580, 9]], 7.62), M);
let qc = g.turn([[562, 11.4], [564, 13], [574, 13], [578, 11.6], [626, 11.6], [650, 8.4]], { seg: 72 }).subtract(g.turn([[560, 4.4], [584, 4.6], [588, 7.6], [652, 6.8]], { seg: 48 }), ...[36, 108, 180, 252, 324].map((a) => g.box(588, 638, 4, 16, 3.4, { r: 1.5 }).rotate(a, 0, 0)));
g.part('Quebra-chamas', qc, M);
g.part('Cilindro de gases', [g.turn([[280, 10.4], [282, 12.4], [470, 12.4], [472, 14], [500, 14], [504, 11], [512, 11]], { y: -30, seg: 56 }), g.turn([[0, 7], [282, 7]], { y: -30, seg: 32 }), g.bar(circle(14.4, 56).union(shape([[-8, 0], [8, 0], [9, -30], [-9, -30]]), circle(15, 56).move(0, -30)), 470, 498, { b: 1.6 }).subtract(g.bar(circle(10.6, 40), 460, 510)), g.bar(circle(14, 56).union(shape([[-6, 0], [6, 0], [7, -30], [-7, -30]])), 300, 312, { b: 1.4 }).subtract(g.bar(circle(11, 40), 290, 320))], M);
g.part('Massa de mira', [g.plate([[506, 8], [546, 8], [534, 60], [530, 70], [514, 70], [512, 60]], 13, { r: 2.4, b: 2, seg: 3 }).subtract(g.plate([[516, 20], [534, 20], [527, 48], [519, 48]], 40, { r: 2.4, b: 0 }), g.box(500, 550, 58, 90, 6.4, { r: 1 })), g.turn([[0, 1.6], [12, 1.2]], { seg: 20 }).rotate(0, 0, 90).move(522, 56, 0), g.turn([[504, 13.4], [506, 14.6], [546, 14.6], [548, 13.4]], { seg: 56, bore: 10.6 })], M);
/* ---------- capa térmica em V e guarda-mão com costelas inclinadas ---------- */
let capa = g.bar(shape([[-26, 2], [-26, 10], [-20, 20], [-12, 25], [12, 25], [20, 20], [26, 10], [26, 2]]).round(2), 34, 272, { b: 1.4 }).subtract(g.bar(shape([[-23.6, 0], [-23.6, 9.4], [-18.6, 18], [-11.4, 22.6], [11.4, 22.6], [18.6, 18], [23.6, 9.4], [23.6, 0]]), 20, 290), ...Array.from({ length: 12 }, (_, i) => extrudeShape(shape([[0, -11], [8, -11], [13, 0], [8, 11], [0, 11], [5, 0]]).round(1.2), 20, { axis: 'y' }).move(46 + i * 18, 14, 0)));
g.part('Capa térmica', capa, L);
let gm = g.plate([[2, 2], [262, 2], [272, -2], [274, -50], [262, -66], [18, -72], [2, -70]], 62, { r: 4, b: 11, seg: 7 }).subtract(g.bar(circle(16, 56), -10, 290), g.bar(circle(16, 48), -10, 290, { y: -30 }));
gm = gm.subtract(g.both((s) => join(Array.from({ length: 9 }, (_, i) => g.plate([[28 + i * 25, -10], [38 + i * 25, -10], [50 + i * 25, -56], [40 + i * 25, -56]], 5, { r: 3, b: 0, z: 31.4 * s })))));
g.part('Guarda-mão', gm.bevel({ width: 0.6, segments: 2, angle: 46 }), pol);
/* ---------- alça de transporte ---------- */
g.part('Alça de transporte', [g.turn([[2, 15], [4, 17], [24, 17], [26, 15]], { seg: 56, bore: 14 }), g.wire([[14, 14, 8], [14, 34, 12], [20, 58, 10], [30, 72, 4], [40, 76, 0]], 4.4, { seg: 18 })], M);
g.part('Punho da alça', g.turn([[30, 8.6], [32, 10.6], [44, 11], [52, 10], [60, 11.2], [68, 10], [76, 11.2], [84, 10], [92, 11.2], [100, 10], [108, 11.2], [118, 10.8], [122, 9]], { y: 76, seg: 48 }), pol);
/* ---------- punho, guarda-mato e trava ---------- */
g.part('Grupo do gatilho', g.plate([[-168, -50], [-34, -66], [-34, -74], [-60, -78], [-164, -78], [-170, -70]], 26, { r: 2, b: 2, seg: 3 }), M);
g.part('Punho', g.plate(smooth2([[-104, -72], [-160, -72], [-160, -86], [-172, -114], [-184, -146], [-188, -164], [-180, -172], [-146, -178], [-136, -170], [-128, -142], [-116, -112], [-108, -88]], 3, true), 33, { b: 11, seg: 7 }), g.grip(pol, 'checker', [[-122, -92], [-154, -92], [-178, -158], [-142, -166]], { pitch: 1.9 }));
g.part('Guarda-mato', g.strip([[-40, -72], [-42, -92], [-52, -104], [-70, -108], [-92, -106], [-106, -98], [-110, -84]], 2.8, 14, { smooth: 6, b: 0.9 }), M);
g.part('Gatilho', g.trigger(-72, -70, { h: 28, w: 7.4, curve: 6, d: 6.4 }), aco);
g.part('Trava', [pino(-120, -64, 4, 30, { b: 0.8 }), g.plate([[-126, -68], [-116, -68], [-108, -58], [-112, -55], [-124, -60]], 4, { r: 1.8, b: 1.2, seg: 3, z: -16 })], aco);
/* ---------- coronha ---------- */
let cor = g.plate([[-234, 26], [-340, 34], [-396, 38], [-440, 40], [-447, 30], [-447, -90], [-440, -104], [-416, -98], [-346, -64], [-300, -54], [-234, -50]], 46, { r: 5, b: 11, seg: 7 });
cor = cor.subtract(g.both((s) => g.plate([[-256, 10], [-420, 22], [-428, 16], [-428, -74], [-418, -80], [-350, -48], [-300, -38], [-256, -34]], 4, { r: 7, b: 0, z: 23 * s })), g.plate([[-396, -10], [-424, -8], [-424, -66], [-416, -68], [-376, -46]], 70, { r: 6, b: 0 }));
g.part('Coronha', cor.bevel({ width: 0.5, segments: 2, angle: 46 }), pol);
g.part('Soleira', [g.plate([[-442, 42], [-452, 38], [-456, 0], [-455, -84], [-448, -106], [-440, -106], [-444, -60]], 42, { r: 2.4, b: 6, seg: 5 }), g.plate([[-440, 40], [-456, 36], [-458, 42], [-436, 48]], 40, { r: 2, b: 2, seg: 3 })], bor);
/* ---------- ferrolho e alavanca ---------- */
g.part('Ferrolho', [g.box(-200, -60, -22, 10, 34, { r: 2 }), g.turn([[-80, 10.4], [-16, 10.4], [-15, 9]], { seg: 40 }), g.turn([[-150, 6], [-20, 6]], { y: -30, seg: 24 })], aco);
g.part('Alavanca de armar', [g.box(-60, -20, -28, -19, 4, { z: 27, r: 1.4 }), g.turn([[0, 5], [2, 6], [22, 6.6], [26, 5]], { seg: 36 }).rotate(0, -90, 0).move(-36, -23.4, 28)], M);
/* ---------- caixa de 100 tiros pendurada do lado esquerdo ---------- */
let cm = g.plate([[-118, -24], [10, -24], [14, -30], [14, -158], [6, -166], [-114, -166], [-122, -158], [-122, -30]], 66, { r: 4, b: 4, seg: 4, z: -60 });
cm = cm.subtract(...[-93, -27].map((z) => g.plate([[-108, -44], [0, -44], [0, -150], [-108, -150]], 3, { r: 6, b: 0, z }))).union(...[-93, -27].map((z) => join([[[-96, -58], [-12, -136]], [[-96, -136], [-12, -58]]].map((q) => g.bead(q, z + (z < -60 ? 1.4 : -1.4), { w: 7, h: 1.6, flat: 0.4 })))));
g.part('Caixa de munição', cm.bevel({ width: 0.4, segments: 2, angle: 46 }), g.brand(lona, -54, -97, -91.6, 52, { look: 'emblema', fill: '#c9b978' }).res(1));
g.part('Tampa da caixa de munição', [g.box(-120, 12, -30, -21, 69, { z: -60, r: 2 }).subtract(g.box(-94, -6, -40, -10, 24, { z: -58 })), g.box(-72, -36, -52, -22, 3, { z: -95.4, r: 1.4 }), g.box(-100, -8, -22, -8, 4, { z: -26, r: 1 })], lona);
const bal = { r: 5.97, len: 51.2, bullet: 3.92, tip: 18, neck: 4.4 };
const caminho = [[0, 22], [-18, 22], [-36, 20], [-52, 10], [-58, -8], [-58, -34]], naB = g.belt(-80, caminho, { ...bal, pitch: 13.6, n: 4 }), pende = g.belt(-80, caminho, { ...bal, pitch: 13.6, skip: 4 });
g.part('Estojos na bandeja', naB.shell, g.brass());
g.part('Balas na bandeja', naB.bullet, g.copper());
g.part('Elos na bandeja', naB.link, g.metal('Fosfatizado', 0.1));
g.part('Estojos da cinta', pende.shell, g.brass());
g.part('Balas da cinta', pende.bullet, g.copper());
g.part('Elos da cinta', pende.link, g.metal('Fosfatizado', 0.1));
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
g.bipod(540, -8, 300, { open: bipe, back: true, leg: 'chapa', r: 5.4, spread: 23, look: M });
/* ---------- partes móveis ---------- */
g.joint('eixo_cinta', -80, 22, 0, ['Estojos na bandeja', 'Balas na bandeja', 'Elos na bandeja']);
g.joint('eixo_cinta_desce', -80, 22, 0, ['Estojos da cinta', 'Balas da cinta', 'Elos da cinta']);
g.joint('eixo_carregador', -54, -30, 0, ['Caixa de munição', 'Tampa da caixa de munição', 'eixo_cinta', 'eixo_cinta_desce']);
g.joint('eixo_tampa', -6, 32, 0, ['Tampa de alimentação', 'Trava da tampa']);
g.joint('eixo_ferrolho', -40, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', -36, -23, 28, ['Alavanca de armar']);
g.joint('eixo_gatilho', -72, -70, 0, ['Gatilho']);
g.joint('eixo_seletor', -120, -64, 0, ['Trava']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.joint('eixo_bipe', 540, -8, 0, ['Bipé']);
g.socket('soquete_boca', 651, 0);
g.socket('soquete_ejecao', -60, -8, 26);
g.socket('soquete_mira', -250, 56);
g.socket('soquete_mao_direita', -146, -120);
g.socket('soquete_mao_esquerda', 110, -72);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ z: -12, y: 7 }, { z: -46, y: -8 }, { z: -58, y: -170 }, { z: -58, y: -440 }], seat: { y: -4 } },
  cover: { joint: 'eixo_tampa', open: { rz: -68 } },
  feed: { eixo_cinta: { z: 13.6 }, eixo_cinta_desce: { y: 13.6 } },
  bolt: { joint: 'eixo_ferrolho', travel: 112, over: 2, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -112 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -12 } },
  select: { joint: 'eixo_seletor', fire: { z: 3 }, auto: { z: 3 }, stops: [{ z: 3 }] },
  shell: { joint: 'eixo_capsula', at: { x: -66, y: -8, z: 26 }, speed: [0.4, 0.5, 2.8] },
  rate: 550, auto: true, kick: 0.95, tilt: { rx: 16, rz: 4 },
});
g.anim('Dobrar o bipé', { cues: [[0.5, 'clique'], [1.7, 'clique']] }, { eixo_bipe: [[0, { rz: 0 }], [0.5, { rz: -90 }], [1.2, { rz: -90 }], [1.7, { rz: 0 }]] });
