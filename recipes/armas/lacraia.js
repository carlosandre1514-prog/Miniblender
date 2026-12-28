// LACRAIA 7,62 (metralhadora média de cinta pela direita, no estilo da PKM), 7,62×54 mm. 1.192 mm, cano de 645 mm, caixa de 100 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Lacraia', { finish: 'Oxidado', stock: 'Laminado', wear: 0.4 });
const bipe = param('bipe', 'Aberto', { options: ['Aberto', 'Dobrado'], label: 'Bipé' }) === 'Aberto';
const mad = g.furniture(), baq = g.furniture('Baquelite'), M = g.metal(undefined, 0.35), F = g.metal('Fosfatizado', 0.25), aco = g.steel('#83868a', 0.32), lona = g.metal('Verde', 0.3);
const pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
/* ---------- caixa de chapa rebitada ---------- */
let cx = g.plate([[-215.7, 16.3], [-204.3, 18.6], [84.1, 17.1], [100.6, 11.8], [93.1, -28.4], [-6.5, -57.9], [-59.3, -48], [-81.9, -63.4], [-223.7, -50]], 40, { r: 2, b: 1.6, seg: 3 });
cx = cx.subtract(g.box(-196, 60, -26, 16, 33, { r: 2 }), g.box(-52, 62, 12, 60, 70), g.box(-186, -62, -13, -5, 10, { z: 20, r: 2 }), g.box(-60, 20, -10, 8, 14, { z: -20, r: 2 }), g.bar(circle(11.4, 48), 20, 100), g.both((s) => g.plate([[-184, -26], [-96, -26], [-92, -31], [-96, -36], [-184, -36]], 3, { r: 2, b: 0, z: 20 * s })));
g.part('Caixa', cx.bevel({ width: 0.4, segments: 2, angle: 44 }), g.brand(g.spots(M, [-190, -150, -110, -70, 70].flatMap((x) => [1, -1].flatMap((s) => [[x, x > 0 ? 2 : -20, 2.8, s, 1], [x, x > 0 ? -16 : -42, 2.8, s, 1]]))), -136, -6, -20, 74, { model: 'LACRAIA', cal: '7,62x54', serial: 'FB-26-025', fill: '#b1b2ae' }));
/* ---------- tampa em dois andares: traseira e de alimentação ---------- */
let tr = g.plate([[-208, 12], [-206, 22], [-196, 31], [-64, 33], [-56, 28], [-56, 12]], 38, { r: 2, b: 6, seg: 5 }).subtract(g.box(-196, -50, 0, 27, 32));
tr = tr.union(...[-180, -156, -132, -108].map((x) => g.bar(shape([[-20, 12], [-20, 24], [-14.6, 31.6], [-10, 34.6], [10, 34.6], [14.6, 31.6], [20, 24], [20, 12], [17.6, 12], [17.6, 23], [9, 32], [-9, 32], [-17.6, 23], [-17.6, 12]]), x, x + 7, { b: 1.4 })));
g.part('Tampa traseira', tr, M);
let tp = g.plate([[-62, 22], [-60, 36], [-50, 43], [56, 45], [70, 40], [74, 24]], 52, { r: 2.4, b: 5, seg: 5 }).subtract(g.box(-54, 66, 10, 32, 44), g.both((s) => g.plate([[-40, 32], [50, 34], [54, 39], [-36, 38]], 4, { r: 1.6, b: 0, z: 26 * s })));
tp = tp.union(...[-34, -8, 18, 44].map((x) => g.box(x, x + 8, 42, 48, 40, { r: 2 })));
g.part('Tampa de alimentação', tp.bevel({ width: 0.4, segments: 2, angle: 44 }), M);
g.part('Bandeja', [g.box(-52, 60, 8, 12, 92, { z: 5, r: 1 }), g.box(-52, 60, 8, 18, 3, { z: 50, r: 1 })], M);
/* ---------- alça de mira de régua ---------- */
g.part('Alça de mira', [g.box(-122, -66, 33, 38, 15, { r: 1 }), g.plate([[-118, 37], [-72, 37], [-70, 42], [-116, 45]], 12, { r: 1, b: 0.6 }), g.box(-121, -115, 38, 51, 14, { r: 1 }).subtract(g.box(-130, -100, 47, 60, 2)), g.box(-100, -92, 36, 45, 19, { r: 1.4 })], M);
/* ---------- cano, gases e massa ---------- */
g.part('Cano', g.barrel([[28, 13.4], [92, 13.4], [96, 11], [380, 10.4], [384, 9.6], [640, 9], [645, 8.4], [650, 8.4]], 7.62), M);
let qc = g.turn([[642, 10], [644, 11.4], [652, 11.4], [654, 10.4], [694, 10], [696, 9]], { seg: 72 }).subtract(g.turn([[640, 4.4], [660, 4.6], [662, 7.6], [700, 7.6]], { seg: 48 }), ...[0, 72, 144, 216, 288].map((a) => g.box(664, 702, 3, 16, 3.2).rotate(a, 0, 0)));
g.part('Quebra-chamas', qc, M);
g.part('Tubo de gases', [g.turn([[86, 12.6], [90, 14], [196, 14], [200, 9.6], [204, 7.4], [392, 7.4]], { y: -33, seg: 56 }), g.turn([[390, 9], [392, 11], [412, 11], [414, 9.6]], { y: -33, seg: 40 })], M);
g.part('Bloco de gases', [g.bar(circle(13, 56).union(shape([[-7.4, 0], [7.4, 0], [8.4, -33], [-8.4, -33]]), circle(12.4, 56).move(0, -33)), 380, 404, { b: 1.6 }).subtract(g.bar(circle(9.4, 40), 370, 410)), pino(392, -12, 2, 20, { b: 0.4 }), g.box(404, 412, -42, -24, 9, { r: 2 })], M);
g.part('Massa de mira', [g.turn([[566, 12], [568, 13], [590, 13], [592, 12]], { seg: 56, bore: 9 }), g.plate([[568, 8], [590, 8], [586, 44], [572, 44]], 14, { r: 2, b: 2, seg: 3 }).subtract(g.box(574, 583, 18, 34, 40, { r: 2 })), g.both((s) => g.plate([[572, 40], [586, 40], [588, 60], [580, 66], [572, 60]], 2.6, { r: 2, b: 0.8, z: 6.6 * s })), g.turn([[0, 1.6], [16, 1.2]], { seg: 20 }).rotate(0, 0, 90).move(579, 43, 0)], M);
/* ---------- alça de transporte com punho de madeira ---------- */
g.part('Alça de transporte', [g.turn([[128, 13], [130, 15], [150, 15], [152, 13]], { seg: 56, bore: 11 }), g.wire([[140, 12, -6], [140, 30, -14], [132, 50, -12], [116, 72, -4], [104, 80, 0]], 4.4, { seg: 18 })], M);
g.part('Punho da alça', g.body([[26, 89, 71, 18, 2.6], [36, 91, 69.6, 21, 2.6], [70, 91, 69, 22, 2.6], [100, 90.6, 69.6, 21, 2.6], [110, 88, 72, 17, 2.6]], { cap: [3, 3], steps: 5, seg: 64 }).subtract(g.both((s) => join([0, 1, 2].map((i) => g.plate([[44 + i * 18, 74], [48 + i * 18, 74], [56 + i * 18, 86], [52 + i * 18, 86]], 4, { r: 1.4, b: 0, z: 11 * s }))))), mad);
/* ---------- punho, guarda-mato e gatilho ---------- */
g.part('Grupo do gatilho', g.plate([[-195.1, -48.8], [-82.8, -56.7], [-80.5, -68], [-140.4, -72.2], [-146.3, -68.9], [-195.7, -64]], 24, { r: 2, b: 2, seg: 3 }), M);
g.part('Punho', g.plate(smooth2([[-198.8, -56.9], [-147, -61.1], [-155.8, -84.6], [-169.3, -121.4], [-181.3, -156.4], [-189.5, -159.2], [-212.5, -153.8], [-218.1, -142.9], [-208.5, -120.7], [-199.9, -98.2], [-201.9, -73.8]], 3, true), 30, { b: 10, seg: 7 }), g.grip(baq, 'checker', [[-195.6, -75], [-158.9, -77.4], [-185.4, -149], [-212.5, -141.8]], { pitch: 1.8 }));
g.part('Guarda-mato', g.strip([[-141.7, -67.5], [-140.6, -85.2], [-128, -99.6], [-107.5, -101.3], [-89.1, -90.5], [-82, -70], [-82.1, -59]], 2.6, 14, { smooth: 6, b: 0.9 }), M);
g.part('Gatilho', g.trigger(...[[-108, -62.9]][0], { h: 28, w: 7, curve: 6, d: 6 }), aco);
g.part('Trava', [pino(...[[-157.9, -49.2]][0], 5, 43, { b: 0.8 }), g.plate([[-140, -44], [-134, -50], [-110, -44], [-108, -39], [-134, -40]], 3.6, { r: 2, b: 1.2, seg: 3, z: -22 }).move(...[[-157.9, -49.2]][0].map((v, i) => v - [-137, -45][i]), 0)], M);
/* ---------- coronha vazada de madeira, com a janela cortada em cunha ---------- */
let cor = g.plate([[-499.4, 8.1], [-481.3, 11.3], [-407.4, 8.4], [-333.4, 6.6], [-297.3, 1], [-277.4, -9.3], [-224.7, -8.3], [-223.7, -50], [-296, -56.2], [-310.2, -79.7], [-326.3, -107.4], [-343.3, -116.2], [-360.7, -104.2], [-387.2, -93.8], [-451.1, -108.1], [-472.9, -119.3], [-494, -115.3], [-503.2, -58.9]], 38, { r: 6, b: 11, seg: 7 }).subtract(g.plate([[-441.3, -20.2], [-348.9, -17.8], [-332.3, -34.1], [-342.2, -51.9], [-361.9, -63.5], [-440.3, -62], [-454.1, -41.9]], 80, { r: 7, b: 0 }));
g.part('Coronha', cor.bevel({ width: 1.6, segments: 3, angle: 50 }), mad);
g.part('Soleira', g.plate([[-503.2, 11.1], [-494.4, 11.6], [-487.7, -116.5], [-496.6, -117.1]], 38, { r: 1.4, b: 2, seg: 3 }), M);
g.part('Placa da coronha', [g.plate([[-227, 14.1], [-211.5, 15.5], [-217.8, -53.3], [-230.8, -53]], 41, { r: 1.4, b: 1.4, seg: 3 }), pino(...[[-251.9, -25]][0], 3.4, 40, { b: 0.8, dome: true })], M);
/* ---------- ferrolho e alavanca ---------- */
g.part('Ferrolho', [g.box(-176, -10, -22, 8, 31, { r: 2 }), g.turn([[-60, 9.6], [24, 9.6], [26, 8]], { seg: 40 }), g.box(-40, 26, 4, 11, 12, { r: 2 })], aco);
g.part('Alavanca de armar', [g.box(-82, -58, -13, -5, 9, { z: 23, r: 1.6 }), g.turn([[0, 4.6], [2, 5.6], [20, 6.4], [25, 5]], { seg: 36 }).rotate(0, -90, 0).move(-68, -9, 25)], M);
/* ---------- caixa de 100 tiros por baixo ---------- */
let cm = g.plate([[-74, -46], [78, -46], [84, -52], [84, -164], [76, -172], [-70, -172], [-78, -164], [-78, -52]], 78, { r: 4, b: 4, seg: 4, z: 14 });
cm = cm.union(...[-1, 1].flatMap((s) => [-44, -14, 16, 46].map((x) => g.bead([[x - 8, -62], [x + 8, -156]], 14 + 39 * s, { w: 7, h: 1.6, flat: 0.4 }))));
g.part('Caixa de munição', cm.bevel({ width: 0.4, segments: 2, angle: 46 }), lona);
g.part('Tampa da caixa de munição', [g.box(-77, 82, -51, -42, 81, { z: 14, r: 2 }).subtract(g.box(-50, 62, -60, -30, 22, { z: 36 })), g.box(-14, 22, -76, -46, 3, { z: 55, r: 1.4 }), g.box(-60, 66, -46, -30, 30, { z: -2, r: 2 })], lona);
const bal = { r: 6.2, len: 53.7, bullet: 3.95, tip: 22, neck: 4.35 };
const caminho = [[0, 20], [18, 20], [34, 18], [46, 8], [48, -14], [44, -54]], naB = g.belt(-30, caminho, { ...bal, pitch: 13.8, n: 4 }), pende = g.belt(-30, caminho, { ...bal, pitch: 13.8, skip: 4 });
g.part('Estojos na bandeja', naB.shell, g.brass());
g.part('Balas na bandeja', naB.bullet, g.copper());
g.part('Elos na bandeja', naB.link, g.metal('Fosfatizado', 0.1));
g.part('Estojos da cinta', pende.shell, g.brass());
g.part('Balas da cinta', pende.bullet, g.copper());
g.part('Elos da cinta', pende.link, g.metal('Fosfatizado', 0.1));
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
const bx = [[359, -45.3]][0];
g.bipod(bx[0], bx[1], 290, { open: bipe, back: true, leg: 'chapa', r: 5, spread: 22, look: M });
/* ---------- partes móveis ---------- */
g.joint('eixo_cinta', -30, 20, 0, ['Estojos na bandeja', 'Balas na bandeja', 'Elos na bandeja']);
g.joint('eixo_cinta_desce', -30, 20, 0, ['Estojos da cinta', 'Balas da cinta', 'Elos da cinta']);
g.joint('eixo_carregador', 4, -46, 0, ['Caixa de munição', 'Tampa da caixa de munição', 'eixo_cinta', 'eixo_cinta_desce']);
g.joint('eixo_tampa', 70, 32, 0, ['Tampa de alimentação']);
g.joint('eixo_ferrolho', -40, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', -68, -9, 25, ['Alavanca de armar']);
g.joint('eixo_gatilho', ...[[-103, -59.5]][0], 0, ['Gatilho']);
g.joint('eixo_seletor', ...[[-157.9, -49.2]][0], 0, ['Trava']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.joint('eixo_bipe', ...[[359, -45.3]][0], 0, ['Bipé']);
g.socket('soquete_boca', 697, 0);
g.socket('soquete_ejecao', -20, 0, -22);
g.socket('soquete_mira', -118, 49);
g.socket('soquete_mao_direita', ...[[-189.2, -111.1]][0]);
g.socket('soquete_mao_esquerda', 70, -110);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ z: 12, y: 7 }, { z: 46, y: -8 }, { z: 58, y: -170 }, { z: 58, y: -440 }], seat: { y: -4 } },
  cover: { joint: 'eixo_tampa', open: { rz: -68 } },
  feed: { eixo_cinta: { z: -13.8 }, eixo_cinta_desce: { y: 13.8 } },
  bolt: { joint: 'eixo_ferrolho', travel: 118, over: 2, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -118 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -12 } },
  select: { joint: 'eixo_seletor', fire: { rz: 34 }, auto: { rz: 34 }, stops: [{ rz: 34 }] },
  shell: { joint: 'eixo_capsula', at: { x: -30, y: 0, z: -24 }, speed: [0.3, 0.6, -2.8] },
  rate: 650, auto: true, kick: 0.95, tilt: { rx: -14, rz: 4 },
});
g.anim('Dobrar o bipé', { cues: [[0.5, 'clique'], [1.7, 'clique']] }, { eixo_bipe: [[0, { rz: 0 }], [0.5, { rz: -90 }], [1.2, { rz: -90 }], [1.7, { rz: 0 }]] });
