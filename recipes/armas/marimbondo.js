// MARIMBONDO 5,56 (metralhadora leve de cinta, no estilo da M249), 5,56×45 mm. 1.041 mm, cano de 465 mm, caixa de 200 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Marimbondo', { finish: 'Fosfatizado', stock: 'Preto', stockColor: '#1f2124', wear: 0.35 });
const bipe = param('bipe', 'Aberto', { options: ['Aberto', 'Dobrado'], label: 'Bipé' }) === 'Aberto';
const pol = g.polymer('#1f2124', 0.52), M = g.metal(undefined, 0.3), L = g.metal('Anodizado', 0.25), aco = g.steel('#83878a', 0.32), bor = g.rubber();
const pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
/* ---------- caixa de aço estampado ---------- */
let cx = g.plate([[-308.1, 9], [-295.5, 15.1], [-26.9, 18.5], [0.7, 18.7], [-7.1, -39.4], [-104.2, -43.1], [-131.8, -58.1], [-275.2, -68.4], [-284.6, -65.2]], 44, { r: 2, b: 1.6, seg: 3 });
cx = cx.subtract(g.box(-230, 20, -26, 17, 36, { r: 2 }), g.box(-84, -9, 13, 40, 70), g.box(-112, -20, -44, -29, 16, { z: 22, r: 2 }), g.bar(circle(11.6, 48), -20, 30), g.both((s) => g.plate([[-270.2, -31.6], [-151.8, -30.8], [-149.9, -45.8], [-261.2, -52.6]], 3, { r: 4, b: 0, z: 22 * s })));
g.part('Caixa', cx.bevel({ width: 0.4, segments: 2, angle: 44 }), g.brand(g.spots(M, [[-262, -18, 3, 1, 1], [-262, -44, 3, 1, 1], [-140, -56, 3, 1, 1], [-262, -18, 3, -1, 1], [-262, -44, 3, -1, 1], [-140, -56, 3, -1, 1]]), -206, -27, -22, 76, { model: 'MARIMBONDO', cal: '5,56x45', serial: 'FB-26-023', fill: '#b1b2ae' }));
g.part('Encaixe da caixa', g.box(-122, 4, -64, -38, 34, { z: 4, r: 2 }), M);
g.part('Guias laterais', [g.both((s) => g.box(-286, -10, -8, 1, 5, { z: 23.4 * s, r: 1.2 })), g.both((s) => g.box(-286, -118, -50, -44, 4, { z: 23 * s, r: 1 })), g.box(-114, -18, -48, -27, 2.4, { z: 23, r: 0.8 }).subtract(g.box(-109, -23, -43, -31, 6, { z: 23, r: 1.4 }))], M);
g.part('Bandeja', [g.box(-86, -8, 9.4, 13, 92, { z: -4, r: 1 }), g.box(-86, -8, 9.4, 17, 3, { z: -49, r: 1 }), g.both((s) => g.box(s > 0 ? -16 : -90, s > 0 ? -10 : -84, 9.4, 25, 46, { r: 0.8 }))], M);
/* ---------- tampa de alimentação com trilho e alça ---------- */
let tp = g.plate([[-236, 19], [-230, 31], [-216, 36.4], [-22, 36.4], [-10, 31], [-7, 26], [-88, 26], [-94, 19]], 42, { r: 2, b: 3, seg: 4 }).union(g.plate([[-92, 26], [-87, 37], [-17, 37], [-11, 26]], 60, { r: 2, b: 4, seg: 4 }));
tp = tp.subtract(g.box(-226, -98, 5, 31, 34), g.box(-84, -16, 10, 31, 34), g.both((s) => join([0, 1, 2, 3].map((i) => g.plate([[-214 + i * 28, 23], [-198 + i * 28, 23], [-192 + i * 28, 31], [-208 + i * 28, 31]], 4, { r: 1.6, b: 0, z: 21 * s })))));
g.part('Tampa de alimentação', tp.bevel({ width: 0.4, segments: 2, angle: 44 }), M);
g.part('Trilho superior', g.rail(-206, -30, 39.4, { base: 3.4 }), L);
g.part('Alça de mira', [g.plate([[-244, 30], [-212, 34], [-212, 44], [-216, 54], [-226, 59], [-240, 57], [-246, 48]], 30, { r: 3, b: 2, seg: 3 }).subtract(g.box(-260, -200, 41, 70, 21), pino(-229, 47, 6, 60, { b: 0 })), g.box(-234, -230, 38, 56, 13, { r: 1 }).subtract(g.bar(circle(1.6, 24), -260, -200, { y: 51 })), pino(-229, 40, 5, 38, { b: 1 })], M);
/* ---------- cano, gases e massa ---------- */
g.part('Cano', g.barrel([[-1, 12.6], [46, 12.6], [50, 11], [212, 10.4], [216, 9.6], [330, 9], [446, 8.6], [446.4, 6.4], [460, 6.4]], 5.56), M);
let qc = g.turn([[446, 9.4], [448, 10.6], [454, 10.6], [456, 9.6], [472, 9.8], [500, 13.4]], { seg: 72 }).subtract(g.turn([[440, 3.4], [470, 3.6], [472, 7], [502, 10.8]], { seg: 48 }), ...[30, 90, 150, 210, 270, 330].map((a) => g.box(468, 494, 3, 16, 3.6, { r: 1.4 }).rotate(a, 0, 0)));
g.part('Quebra-chamas', qc, M);
g.part('Cilindro de gases', g.turn([[-6, 11], [178, 11], [180, 12.6], [228, 12.6], [230, 11.4]], { y: -33, seg: 56 }), M);
g.part('Bloco de gases', [g.bar(circle(13.4, 56).union(shape([[-9, 0], [9, 0], [10, -30], [-10, -30]]), circle(14.6, 56).move(0, -33)), 232, 268, { b: 1.6 }).subtract(g.bar(circle(9.2, 40), 220, 280)), g.turn([[268, 8], [286, 8], [288, 7]], { y: -33, seg: 48 }), g.turn([[284, 10], [286, 12.6], [298, 12.6], [300, 11]], { y: -33, seg: 24 }).subtract(...[0, 60, 120, 180, 240, 300].map((a) => g.turn([[280, 3], [306, 3]], { seg: 16 }).move(0, 13.4, 0).rotate(a, 0, 0).move(0, -33, 0)))], M);
g.part('Massa de mira', [g.plate([[236, 8], [262, 8], [258, 30], [254, 40], [243, 40], [240, 30]], 13, { r: 2, b: 2, seg: 3 }), g.bar(circle(10, 56).subtract(circle(7.4, 48)), 244, 254, { y: 51, b: 0.8 }).subtract(g.box(240, 258, 58, 64, 6)), g.turn([[0, 1.5], [12, 1.1]], { seg: 20 }).rotate(0, 0, 90).move(249, 39.4, 0)], M);
/* ---------- guarda-mão com favos ---------- */
let gm = g.plate([[-9.6, 0.4], [173.6, -0.5], [184.1, -10.8], [175.8, -28.4], [164.8, -36.8], [145, -37.1], [128.6, -41.8], [121.3, -52.7], [121.9, -77.4], [9.2, -80], [-12.5, -65.3]], 58, { r: 4, b: 9, seg: 6 });
const favo = (x, y, s) => extrudeShape(circle(6.4, 6), 4).move(x, y, 29 * s);
gm = gm.subtract(g.bar(circle(15, 56), -20, 200), g.bar(circle(13.4, 48), -20, 200, { y: -33 }), g.box(-20, 128, -100, -58, 26, { r: 3 }), g.both((s) => join([0, 1, 2].flatMap((j) => Array.from({ length: j === 1 ? 6 : 7 }, (_, i) => favo(18 + i * 13.4 + (j === 1 ? 6.7 : 0), -18 - j * 11.6, s))))));
g.part('Guarda-mão', gm.bevel({ width: 0.5, segments: 2, angle: 48 }), pol);
g.part('Pino do guarda-mão', pino(6, -56, 3.4, 56, { b: 0.8, hole: 1.4 }), aco);
/* ---------- alça de transporte ---------- */
g.part('Alça de transporte', [g.turn([[-16, 7], [-14, 8], [18, 8], [20, 7]], { y: 26, z: 22, seg: 40 }), g.wire([[6, 26, 22], [10, 40, 26], [44, 62, 22], [88, 76, 8], [92, 86, 0], [84, 92, 0]], 4, { seg: 18 })], M);
g.part('Punho da alça', g.turn([[-26, 8], [-24, 10], [-12, 10.4], [-6, 9.4], [2, 10.6], [10, 9.4], [18, 10.6], [26, 9.4], [34, 10.6], [42, 9.4], [50, 10.6], [58, 9.4], [66, 10.6], [76, 10.4], [82, 8.4]], { y: 92, seg: 48 }), pol);
/* ---------- grupo do gatilho e punho com frisos ---------- */
g.part('Grupo do gatilho', g.plate([[-273, -66.7], [-131.7, -57.1], [-104, -42.1], [-104.6, -53.9], [-135.8, -73.3], [-168.4, -80.8], [-227.3, -78.8], [-232, -70.3]], 28, { r: 2, b: 2, seg: 3 }).subtract(g.box(-172, -132, -90, -60, 9)), M);
g.part('Punho', g.plate(smooth2([[-226.5, -73], [-173.4, -74.2], [-169.9, -92.4], [-176.5, -119.1], [-192.3, -156.4], [-192, -176.2], [-198.9, -183.2], [-228.8, -178.2], [-259.2, -170.1], [-260.3, -163.1], [-238.2, -130.6], [-224.8, -104.8]], 3, true), 32, { b: 10, seg: 7 }), g.grip(pol, 'bars', [[-229.5, -110], [-178.6, -112.9], [-196.4, -171.7], [-251.7, -158.3]], { pitch: 5.6, depth: 1.1, angle: -8 }));
g.part('Guarda-mato', g.strip([[-165.9, -77.2], [-167.8, -98.6], [-157.9, -112.8], [-139, -119.2], [-121.3, -111.8], [-112.5, -90.3], [-111.8, -70.6]], 2.6, 13, { smooth: 6, b: 0.9 }), M);
g.part('Gatilho', g.trigger(...[[-140, -74.8]][0], { h: 27, w: 7, curve: 6, d: 6, lean: 8 }), aco);
g.part('Trava', pino(...[[-180.8, -70.3]][0], 4.4, 34, { b: 1 }), aco);
/* ---------- coronha de corte reto, com escora ---------- */
let cor = g.plate([[-512.8, -3], [-466.1, -7.3], [-445.5, -16], [-391.8, -27.1], [-306.2, 8.7], [-286.5, -64.9], [-359.2, -63], [-391.5, -68.6], [-406.6, -78.4], [-410.6, -93.6], [-410.1, -119.3], [-422.7, -124.5], [-519.8, -128.2]], 42, { r: 5, b: 9, seg: 6 });
cor = cor.subtract(g.both((s) => g.plate([[-496.3, -26.9], [-451.5, -30.9], [-419.6, -43.1], [-421.7, -58.6], [-435.1, -70.6], [-443.2, -101.1], [-499, -105.4]], 4, { r: 6, b: 0, z: 21 * s })), g.plate([[-483.7, -50.3], [-454.1, -50.3], [-449.6, -60.8], [-460.7, -84.9], [-482.8, -87.8]], 60, { r: 4, b: 0 }));
g.part('Coronha', cor.bevel({ width: 0.5, segments: 2, angle: 46 }), pol);
g.part('Placa da coronha', g.plate([[-316.8, 18], [-300.8, 19.8], [-274.9, -66.5], [-289, -68.5]], 38, { r: 1.4, b: 1.4, seg: 3 }), M);
g.part('Soleira', [g.plate([[-528.4, -1.9], [-510.7, -2.3], [-516.9, -128.6], [-531.5, -127.6]], 40, { r: 2.4, b: 3, seg: 4 }), g.wire([[-528, 0, -7], [-524, 14, -7], [-520, 18, 0], [-524, 14, 7], [-528, 0, 7]], 2.4, { seg: 14 })], M);
/* ---------- ferrolho e alavanca ---------- */
g.part('Ferrolho', [g.box(-190, -44, -24, 8, 32, { r: 2 }), g.turn([[-64, 9.4], [-14, 9.4], [-13, 8]], { seg: 40 }), g.box(-60, -20, 6, 12, 6, { r: 1 })], aco);
g.part('Alavanca de armar', [g.box(-84, -30, -10, 3, 5, { z: 27.4, r: 1.6 }), g.plate([[-46, -10], [-30, -10], [-28, -4], [-32, 3], [-46, 3], [-50, -4]], 22, { r: 2.4, b: 2.4, seg: 3, z: 40 })], M);
/* ---------- caixa de 200 tiros ---------- */
let cm = g.plate([[-136, -62], [18, -62], [18, -84], [22, -92], [22, -188], [14, -198], [-132, -198], [-140, -188], [-140, -92], [-136, -84]], 74, { r: 4, b: 6, seg: 5, z: -6 });
cm = cm.subtract(g.both((s) => join([0, 1, 2, 3].flatMap((j) => Array.from({ length: j % 2 ? 5 : 6 }, (_, i) => extrudeShape(circle(11, 6), 2.4).move(-117 + i * 23 + (j % 2 ? 11.5 : 0), -106 - j * 20, -6 + 37 * s))))));
g.part('Caixa de munição', cm.bevel({ width: 0.5, segments: 2, angle: 46 }), pol);
g.part('Tampa da caixa de munição', [g.box(-138, 20, -68, -60, 77, { z: -6, r: 2 }), g.box(-104, -40, -64, -48, 30, { r: 2 }), g.box(-90, -28, -100, -70, 5, { z: -46, r: 1.6 })], g.polymer('#191b1d', 0.5));
const bal = { r: 4.8, len: 44.7, bullet: 2.85, tip: 12.7 };
const caminho = [[0, 20], [-16, 20], [-32, 18], [-42, 6], [-43, -20], [-41, -72]], naB = g.belt(-70, caminho, { ...bal, pitch: 11, n: 4 }), pende = g.belt(-70, caminho, { ...bal, pitch: 11, skip: 4 });
g.part('Estojos na bandeja', naB.shell, g.brass());
g.part('Balas na bandeja', naB.bullet, g.copper());
g.part('Elos na bandeja', naB.link, g.metal('Fosfatizado', 0.1));
g.part('Estojos da cinta', pende.shell, g.brass());
g.part('Balas da cinta', pende.bullet, g.copper());
g.part('Elos da cinta', pende.link, g.metal('Fosfatizado', 0.1));
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
const bx = [[235.1, -49.2]][0];
g.bipod(bx[0], bx[1], 262, { open: bipe, back: true, leg: 'chapa', r: 5, spread: 22, look: M });
/* ---------- partes móveis ---------- */
g.joint('eixo_cinta', -70, 20, 0, ['Estojos na bandeja', 'Balas na bandeja', 'Elos na bandeja']);
g.joint('eixo_cinta_desce', -70, 20, 0, ['Estojos da cinta', 'Balas da cinta', 'Elos da cinta']);
g.joint('eixo_carregador', -60, -62, 0, ['Caixa de munição', 'Tampa da caixa de munição', 'eixo_cinta', 'eixo_cinta_desce']);
g.joint('eixo_tampa', -10, 30, 0, ['Tampa de alimentação', 'Trilho superior', 'Alça de mira']);
g.joint('eixo_ferrolho', -40, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', -40, -4, 30, ['Alavanca de armar']);
g.joint('eixo_gatilho', ...[[-139.7, -72.8]][0], 0, ['Gatilho']);
g.joint('eixo_seletor', ...[[-180.8, -70.3]][0], 0, ['Trava']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.joint('eixo_bipe', ...[[235.1, -49.2]][0], 0, ['Bipé']);
g.socket('soquete_boca', 501, 0);
g.socket('soquete_ejecao', -66, -37, 24);
g.socket('soquete_mira', -229, 51);
g.socket('soquete_mao_direita', ...[[-211.7, -124.3]][0]);
g.socket('soquete_mao_esquerda', 90, -68);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ z: -12, y: 7 }, { z: -46, y: -8 }, { z: -58, y: -170 }, { z: -58, y: -440 }], seat: { y: -4 } },
  cover: { joint: 'eixo_tampa', open: { rz: -68 } },
  feed: { eixo_cinta: { z: 11 }, eixo_cinta_desce: { y: 11 } },
  bolt: { joint: 'eixo_ferrolho', travel: 104, over: 2, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -104 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -12 } },
  select: { joint: 'eixo_seletor', fire: { z: 3 }, auto: { z: 3 }, stops: [{ z: 3 }] },
  shell: { joint: 'eixo_capsula', at: { x: -60, y: -34, z: 24 }, speed: [0.4, 0.5, 2.8] },
  rate: 800, auto: true, kick: 0.6, tilt: { rx: 16, rz: 4 },
});
g.anim('Dobrar o bipé', { cues: [[0.5, 'clique'], [1.7, 'clique']] }, { eixo_bipe: [[0, { rz: 0 }], [0.5, { rz: -90 }], [1.2, { rz: -90 }], [1.7, { rz: 0 }]] });
