// HK MP5A3, 9×19 mm. 700 mm com a coronha aberta e 550 mm fechada, cano de 225 mm, 30 tiros. Milímetros, x = 0 na boca do cano, y = 0 no eixo do cano.
const g = gun('HK MP5A3', { finish: 'Oxidado', stock: 'Preto', stockColor: '#1d2022', wear: 0.3 });
const M = g.metal(undefined, g.wear * 0.4), F = g.metal(), P = g.furniture(), aco = g.steel('#7f8487', 0.3), S = (m, res = 0.8) => m.mesh({ res });
const polF = mat('plastic', { color: '#1d2022', rough: 0.54, grain: 0.7 }).layer('bump', { size: 0.0007, depth: 0.00002, oct: 2 }).layer('cavitycolor', { color: '#0a0a09', amount: 0.35 }).layer('scratch', { amount: 0.08, scale: 1.6, depth: 0.2 }).layer('dust', { color: '#6f7072', amount: 0.06 }).name('Polímero');

/* ---------- cano com os três ressaltos, tubo da manopla ---------- */
g.part('Cano', [g.barrel([[-225, 9.4], [-214, 9.4], [-206, 8.7], [-66, 8.6], [-34, 8.2], [-2, 8.2], [0, 7.4]], 9.01), ...[90, 210, 330].map((a) => g.box(-27, -17, 6.6, 11, 6.4, { r: 0.8 }).rotate(a, 0, 0))], F);
g.part('Tubo da manopla', g.turn([[-216, 10.6], [-60, 10.6], [-58, 9.6]], { y: 27, seg: 72, bore: 9.2 }).subtract(
  // janela da alavanca, com o entalhe que segura o ferrolho atrás
  g.box(-196, -78, 24.4, 29.8, 12, { z: -11, r: 1 }), g.box(-196, -188, 24.4, 40, 14, { z: -7, r: 1 })), M);
g.part('Tampa do tubo', [g.turn([[-62, 9.8], [-46, 9.8], [-44.6, 8.4]], { y: 27, seg: 56 }), g.turn([[-46, 5], [-42.8, 5], [-42, 4]], { y: 27, seg: 32 })], F);
// a haste sai pela janela e a manopla fica inclinada para cima e para a frente
g.part('Haste da manopla', [g.turn([[-104, 8.9], [-74, 8.9]], { y: 27, seg: 48 }), g.box(-92, -80, 25.2, 29, 8, { z: -10, r: 0.6 })], aco);
g.part('Manopla de armar', [g.turn([[0, 4], [1, 5], [6, 5.4], [22, 6.4], [27, 6.2], [29, 4.6], [29.4, 2]], { seg: 40 }).rotate(0, 90, 0).rotate(24, 0, 0).rotate(0, -16, 0).move(-85, 27.4, -11)], P);

/* ---------- bloco da massa de mira ---------- */
let frente = g.turn([[-65, 14], [-64, 14.8], [-50, 14.8], [-49, 14]], { y: 53, seg: 80 }).union(
  g.bar(shape([[-9.6, 6], [9.6, 6], [13.2, 27], [8.6, 42], [-8.6, 42], [-13.2, 27]]).round(2).union(circle(12.6, 56), circle(13.4, 56).move(0, 27)), -66, -48, { b: 1 }));
frente = frente.subtract(g.turn([[-70, 12], [-44, 12]], { y: 53, seg: 72 }), g.turn([[-70, 8.55], [-44, 8.55]], { seg: 48 }), g.turn([[-70, 9.8], [-44, 9.8]], { y: 27, seg: 48 }), g.both((s) => g.box(-61.4, -52.6, 9, 18, 5, { z: s * 13.4, r: 0.8 })));
g.part('Bloco da massa', frente.bevel({ width: 0.5, segments: 2, angle: 46 }), M);
g.part('Massa de mira', g.plate([[-60, 39], [-60, 43.4], [-58, 53], [-56, 53], [-54, 43.4], [-54, 39]], 2.4, { b: 0.3 }), aco);
g.part('Argola dianteira', [g.pin(-57, -10.6, 2, 12, { b: 0.3 }), g.wire([[-57, -11, -6], [-57, -15, -9], [-57, -24, -9], [-57, -27, 0], [-57, -24, 9], [-57, -15, 9], [-57, -11, 6]], 1.6, { seg: 16 })], aco);

/* ---------- guarda-mão largo ("tropical") ---------- */
let gm = g.body([[-213, 15, -29, 43, 3.2, 2.7], [-206, 16, -32, 48, 3.2, 2.7], [-198, 16.2, -34, 50, 3.2, 2.7], [-140, 16, -34, 50, 3.2, 2.7], [-100, 15.6, -33, 50, 3.2, 2.7], [-90, 15.4, -31.4, 47.4, 3.2, 2.6], [-82, 15.6, -34.6, 50.4, 3.2, 2.6], [-76, 15.4, -34.8, 50, 3.2, 2.6], [-70, 14.6, -30, 45, 3.2, 2.5], [-67, 14, -24, 40, 3.2, 2.4]], { cap: [2, 3], steps: 7, seg: 112 });
gm = gm.subtract(g.turn([[-230, 10], [-50, 10]], { seg: 48 }), g.turn([[-230, 11.6], [-50, 11.6]], { y: 27, seg: 56 }), g.box(-230, -50, 16, 40, 20),
  ...[1, 1.7, -4.8, -11.3, -17.8].slice(1).concat(7.6).flatMap((y) => [1, -1].map((s) => g.turn([[-196, 0.3], [-193, 2], [-105, 2], [-102, 0.3]], { y, z: s * (y < -15 ? 24.2 : 25.4), seg: 20 }))));
g.part('Guarda-mão', gm.bevel({ width: 0.5, segments: 2, angle: 50 }).refine({ edge: 6 }), g.grip(P, 'stipple', [[-198, 14], [-98, 14], [-98, -28], [-198, -28]], { pitch: 1.5, depth: 0.22, border: false }));
g.part('Pino do guarda-mão', [g.pin(-73.4, -16, 2.4, 49.6, { b: 0.5, dome: true })], aco);

/* ---------- caixa estampada, em perfil de oito ---------- */
const meia = [[15.6, -14.4], [16.4, -10], [16.6, 2], [16.4, 13], [15, 17.4], [12.6, 20.4], [11.6, 22.8], [12, 25.6], [12.4, 29], [11.6, 33.4], [9.2, 36.8], [5.4, 39], [0.4, 39.8]];
const oito = (d) => shape([...meia, ...meia.slice().reverse().map(([z, y]) => [-z, y])].map(([z, y]) => [z * (1 - d / 16), y > 30 ? y - d : y < -10 ? y - 4 * Math.sign(d) : y])).round(1.2);
let cx = g.bar(oito(0), -468, -208, { b: 0.7 }).subtract(g.bar(oito(1.6), -475, -220));
cx = cx.subtract(
  // janela de ejeção, canais das hastes da coronha e os rebaixos de estampagem
  g.plate([[-287, -5.4], [-236, -5.4], [-236, 13.4], [-283, 13.4], [-287, 9.6]], 20, { r: 2.4, b: 0, z: 15 }), g.both((s) => g.box(-475, -297, 3.6, 12.6, 2.6, { z: s * 17.2, r: 1 })),
  g.both((s) => g.bar(shape([[-1.6, -1.3], [1.6, -1.3], [1.6, 1.3], [-1.6, 1.3]]).round(0.6).move(s * 12.9, 22.6), -452, -224)));
let mCx = g.hollow(M, -464, -222, -14, 36, 11.4);
mCx = g.mark(g.mark(g.mark(mCx, 'MP5 A3', -240, 31, -12, 22, { font: 'sans', fill: '#c9c9c4' }), 'Kal. 9mm x 19', -283, 31, -12, 28, { font: 'sans', fill: '#c9c9c4' }), '62-348127', -330, 31, -12, 28, { font: 'mono', fill: '#c9c9c4' });
g.part('Caixa', cx.bevel({ width: 0.35, segments: 2, angle: 46 }), mCx);
g.part('Ressaltos da luneta', [...[-250, -300, -352, -388].map((x) => g.both((s) => g.box(x - 6, x + 6, 33.6, 37.6, 3.4, { z: s * 9.6, r: 0.8 }).rotate(0, 0, 0))), g.both((s) => g.bead([[-456, -6.4], [-292, -6.4]], 16.4 * s, { w: 3, h: 0.9, flat: 0.4 })), g.both((s) => g.bead([[-231, 6], [-214, 6]], 16.4 * s, { w: 9, h: 1, flat: 0.5 }))], g.metal(undefined, 0));
g.part('Rebites', [[-216, -8], [-216, 15], [-224, -8], [-448, 30]].flatMap(([x, y]) => [1, -1].map((s) => g.rivet(x, y, s * (y > 25 ? 11.8 : 16), 2.2, 0.9))), M);

/* ---------- ferrolho de roletes ---------- */
g.part('Transportador do ferrolho', g.bar(circle(12.2, 64).union(rect(15, 26).move(0, 14), circle(8.8, 48).move(0, 26)).round(1.2), -350, -245, { b: 0.8 }).subtract(g.box(-300, -270, 7, 16, 6, { z: 13.6, r: 1.6 })), aco);
g.part('Tubo do transportador', g.turn([[-262, 8.7], [-108, 8.7], [-106, 7.8]], { y: 26.8, seg: 48 }), g.metal(undefined, 0));
g.part('Cabeça do ferrolho', [g.turn([[-245, 11], [-238, 11], [-237, 9.6], [-225.6, 9.4], [-225.2, 8.8]], { seg: 56 }).subtract(g.turn([[-228, 5.2], [-220, 5.2]], { seg: 40 })), g.both((s) => cylinder(3.6, 12, { segments: 32 }).move(-234.6, 0, 8.8 * s)), g.box(-242, -225.4, 1, 5, 3, { z: 9.6, r: 0.5 })], g.steel('#a7abad', 0.24));

/* ---------- alojamento do carregador ---------- */
let poco = g.plate([[-208.6, -9], [-209.4, -50], [-211.4, -57.4], [-214, -59], [-250, -62], [-253.6, -59.4], [-255, -53], [-254.6, -9]], 29.6, { r: 1.8, b: 1.8, seg: 3 }).union(g.plate([[-209, -50], [-211, -58.4], [-214, -60], [-250, -63], [-254.4, -60], [-256, -53]], 31.4, { r: 1.6, b: 1.3, seg: 3 }));
poco = poco.subtract(g.plate([[-212.6, 4], [-215.6, -80], [-250.6, -82], [-248.6, 4]], 23.6, { b: 0 }), g.both((s) => g.plate([[-217, -17], [-218.4, -46.4], [-247, -48.6], [-246.6, -17]], 2, { r: 4, b: 0, z: s * 14.8 })));
g.part('Alojamento do carregador', poco.bevel({ width: 0.4, segments: 2, angle: 46 }), g.hollow(M, -250, -213, -80, -6, 11.9));
g.part('Retém do carregador', [g.plate([[-255.6, -34], [-261, -34], [-262.6, -44], [-267.6, -62], [-266.6, -68], [-262.6, -69], [-258.6, -62], [-256.4, -50]], 15, { r: 1.6, b: 1.2, seg: 3 }), g.pin(-258.6, -38, 2.2, 22, { b: 0.4 })], g.grip(F, 'bars', [[-270, -56], [-256, -56], [-256, -70], [-270, -70]], { pitch: 1.9, border: false }));
g.part('Botão do carregador', g.turn([[0, 4.6], [2.4, 4.6], [3, 4]], { seg: 40 }).rotate(0, -90, 0).move(-261.4, -21.4, 16.2), F);

/* ---------- carregador curvo de 30 tiros ---------- */
const c = g.mag({ x: -231.6, y: -13, len: 186, d: 34.4, w: 22.8, lean: 3.4, straight: 70, radius: 330, r: 3, foot: [2.2, 1.6], steps: 40, lines: [-9.6, 9.6].map((u) => ({ p: Array.from({ length: 17 }, (_, i) => [lerp(52, 174, i / 16), u]), w: 5, h: 0.9 })) });
g.part('Carregador', [c.body, c.foot], g.metal(undefined, g.wear * 0.3));
const b = { r: 4.93, len: 19.15, bullet: 4.51, tip: 10.4 }, r1 = g.round(-246, -9.2, -3.4, b), r2 = g.round(-246.4, -17.4, 3.6, b);
g.part('Estojos no carregador', [r1.shell, r2.shell], g.brass());
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(-225.4, 0, 0, b).shell, g.brass());

/* ---------- punho e grupo do gatilho, um só corpo de polímero ---------- */
const corpo = (pts, w, r, q = 1) => sdf.extrude(shape(pts).round(q), w, r);
const costas = smooth2([[-440, -30], [-420, -37], [-408.6, -46], [-405, -56], [-407.6, -70], [-414, -88], [-421, -106], [-427, -124]], 6), palma = smooth2([[-385, -130], [-381.6, -121], [-380, -111], [-375, -103.4], [-373.6, -94], [-368, -86], [-367, -77], [-360.6, -68], [-353, -58], [-348.6, -46], [-347, -30]], 6);
let A = corpo([[-259, -12], [-259, -30], [-264, -35.6], [-340, -37.6], [-440, -34], [-456, -28], [-463, -20], [-463, -12]], 33.4, 3.4, 2)
  .add(corpo([...costas, ...palma], 31, 9, 0.8), 3.4)
  .add(corpo([[-264, -26], ...smooth2([[-267, -34], [-271.4, -46], [-277.6, -58], [-286, -67.4], [-298, -72.4], [-318, -74], [-340, -73], [-356, -69], [-370, -62]], 6), [-372, -28]], 17, 4, 0.5), 2.6)
  .sub(sdf.extrude(shape(smooth2([[-279, -39], [-282, -48], [-287, -57.4], [-294, -63.6], [-303, -67], [-320, -68.2], [-337, -67], [-346, -62], [-350, -53], [-351, -44], [-348, -38.8], [-336, -37.8], [-300, -37.4], [-284, -37]], 6, true)), 60, 0), 1.6);
A = A.and(sdf.box(300, 116, 60, 0).move(-370, -71.4, 0), 3).sub(sdf.box(186, 40, 26, 0).move(-359, -10, 0), 0.2).sub(sdf.box(41, 20, 9.6, 0).move(-324.5, -34, 0), 0.4);
const pun = A.mesh({ res: 1 });
const dir = (m) => g.mark(g.mark(g.mark(m, 'S', -350.2, -18.8, 16.7, 3.4, { font: 'sans', fill: '#ece9e0' }), 'E', -350.8, -26.6, 16.7, 3.2, { font: 'sans', fill: '#d8402f' }), 'F', -357, -32.2, 16.7, 3.2, { font: 'sans', fill: '#d8402f' });
const esq = (m) => g.mark(g.mark(g.mark(m, 'S', -350.2, -18.8, -16.7, 3.4, { font: 'sans', fill: '#ece9e0' }), 'E', -350.8, -26.6, -16.7, 3.2, { font: 'sans', fill: '#d8402f' }), 'F', -357, -32.2, -16.7, 3.2, { font: 'sans', fill: '#d8402f' });
g.part('Punho', pun, g.grip(esq(dir(polF)), 'stipple', [[-404, -52], [-362, -62], [-384, -124], [-424, -118]], { pitch: 1.25, depth: 0.28, border: false }));
g.part('Caixa do gatilho', [g.box(-440, -270, -32, -13, 24, { r: 1 }).subtract(g.box(-430, -276, -26, 0, 20)), g.box(-352, -346, -20, -10, 8)], aco);
g.part('Seletor', [cylinder(4.4, 37, { segments: 36, bevel: 0.4 }).rotate(90, 0, 0).move(-376, -20.6, 0), ...[1, -1].flatMap((s) => [cylinder(7.4, 3.6, { segments: 48, bevel: 0.8 }).rotate(90, 0, 0).move(-376, -20.6, s * 18.2), g.plate([[-378, -15], [-368, -15.4], [-357.6, -17], [-354.6, -19.4], [-357.6, -21.8], [-368, -24.4], [-378, -25.8]], 4, { r: 1.6, b: 1.2, seg: 3, z: s * 19.4 })])], P);
g.part('Gatilho', g.trigger(-317, -34, { h: 28, w: 9.4, curve: 7, d: 7.6 }), P);
g.part('Pinos', [...[-276, -444].flatMap((x) => [g.pin(x, -21, 3.4, 35, { b: 0.6 }), ...[1, -1].map((s) => cylinder(5.2, 1.6, { segments: 40, bevel: 0.5 }).rotate(90, 0, 0).move(x, -21, s * 17.4))])], aco);

/* ---------- alça de mira de tambor ---------- */
g.part('Base da alça', [g.plate([[-392, 36], [-394, 43], [-400, 47], [-424, 47], [-430, 43], [-434, 36]], 23, { r: 1.6, b: 1.6, seg: 3 }), g.both((s) => g.plate([[-401, 40], [-403, 52], [-407, 58], [-418, 58], [-422, 52], [-424, 40]], 2.8, { r: 2, b: 0.8, z: s * 13.2 }))], M);
// tambor inclinado com o entalhe em V e três dioptros
const tamb = g.turn([[-6, 10.2], [-5, 11.4], [5.4, 11.8], [6.4, 11]], { seg: 72 }).rotate(0, 0, 90).subtract(...[0, 90, 180].map((a, i) => cylinder(1.6 + i * 0.5, 40, { segments: 24 }).rotate(0, 0, 90).move(-12, 2.4, 0).rotate(0, a, 0)), cylinder(6.8, 40, { segments: 48 }).move(0, 14, 0), extrudeShape(shape([[-1.8, 0], [1.8, 0], [4, 8], [-4, 8]]), 14, { axis: 'x' }).move(0, 1, 0).rotate(0, 270, 0));
g.part('Tambor da alça', tamb.move(-412, 51.4, 0), g.mark(aco, '1', -412, 48, 11.2, 1.6, {}));
g.part('Parafuso da alça', [g.screw(0, 0, 0, 3, 'phillips', 20).rotate(-90, 0, 0).move(-396.4, 45.6, 0)], aco);

/* ---------- coronha retrátil ---------- */
let tampa = g.plate([[-466, 40.4], [-466, -32], [-471, -34.6], [-484, -31], [-489, -22], [-490, 24], [-486, 35], [-478, 40.4]], 35.4, { r: 3, b: 3.4, seg: 4 }).subtract(g.both((s) => g.box(-500, -460, 3.6, 12.6, 6, { z: s * 17.6 })));
g.part('Tampa traseira', tampa.bevel({ width: 0.4, segments: 2, angle: 60 }), M);
g.part('Guias da coronha', g.both((s) => g.plate([[-463, 0], [-463, 16.2], [-489, 16.2], [-489, 0]], 6, { r: 1.4, b: 1.2, seg: 3, z: s * 20.2 }).subtract(g.box(-500, -450, 3.6, 12.6, 5, { z: s * 17.8 }))), M);
g.part('Argola traseira', [g.wire([[-476, 27, -17], [-476, 30, -22], [-478, 24, -26], [-482, 12, -26], [-485, 6, -22], [-485, 9, -17]], 1.7, { seg: 16 })], aco);
g.part('Trava da coronha', [g.plate([[-468, -32], [-466.6, -40], [-470, -45.6], [-479, -47.6], [-486, -44], [-486.6, -32]], 13, { r: 2.2, b: 1.6, seg: 3 })], g.grip(F, 'bars', [[-488, -36], [-464, -36], [-464, -48], [-488, -48]], { pitch: 1.9, border: false }));
g.part('Hastes da coronha', g.both((s) => g.bar(rect(4, 8.2, 1.2).move(s * 17.4, 8.1), -690, -462, { b: 0.4 }).subtract(...[-508, -545, -582].map((x) => g.box(x - 4, x + 4, 1, 6, 9, { z: s * 17.4, r: 1 })))), aco);
g.part('Suporte da soleira', [g.plate([[-676, 17], [-682, 19], [-692, 19], [-692, -2], [-682, -2], [-676, 0]], 40, { r: 2.4, b: 2, seg: 3 }), g.plate([...smooth2([[-684, 40], [-682, 20], [-681, 0], [-683, -30], [-687, -60], [-688, -84]], 6), [-692, -86], [-692, 40]], 28, { r: 1, b: 1.2, seg: 3 })], M);
g.part('Soleira', g.plate([...smooth2([[-688, 43], [-686, 20], [-685, 0], [-687, -30], [-690.4, -60], [-691, -88]], 6), [-695, -91], ...smooth2([[-699.4, -86], [-699.6, -60], [-697, -30], [-695.4, 0], [-697, 24], [-700, 40]], 6), [-694, 45]], 32, { r: 1.6, b: 3, seg: 5 }), g.grip(g.rubber(), 'bars', [[-703, 40], [-693, 40], [-693, -86], [-703, -86]], { pitch: 4, depth: 0.8, border: false }));

/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -231, -30, 0, ['Carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -225, 0, 0, ['Transportador do ferrolho', 'Tubo do transportador', 'Cabeça do ferrolho']);
g.joint('eixo_manopla', -86, 27, 0, ['Haste da manopla', 'Manopla de armar']);
g.joint('eixo_gatilho', -319, -26, 0, ['Gatilho']);
g.joint('eixo_seletor', -376, -20.6, 0, ['Seletor']);
g.joint('eixo_retem', -258.6, -38, 0, ['Retém do carregador']);
g.joint('eixo_coronha', -560, 8, 0, ['Hastes da coronha', 'Suporte da soleira', 'Soleira']);
g.joint('eixo_trava_coronha', -472, -32, 0, ['Trava da coronha']);
g.joint('eixo_tambor', -412, 51.4, 0, ['Tambor da alça']);
g.joint('eixo_capsula', -225, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 0.6, 0);
g.socket('soquete_ejecao', -262, 4, 17);
g.socket('soquete_mira', -430, 53);
g.socket('soquete_mao_direita', -396, -80);
g.socket('soquete_mao_esquerda', -140, -34);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -30, x: 2 }, { y: -110, x: 12, rz: 8 }, { y: -230, x: 26, rz: 16 }, { y: -410, x: 40, rz: 26 }], seat: { y: -6 } },
  bolt: { joint: 'eixo_ferrolho', travel: 88, over: 4, label: 'Puxar a manopla de armar', hand: { eixo_manopla: { x: -100 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -13 } },
  latch: { joint: 'eixo_retem', press: { rz: 10 } },
  select: { joint: 'eixo_seletor', fire: { rz: -17 }, auto: { rz: -34 }, stops: [{ rz: -17 }, { rz: -34 }] },
  shell: { joint: 'eixo_capsula', at: { x: -36, y: 4, z: 14 }, speed: [0.5, 1.4, 3.4] },
  rate: 800, auto: true, kick: 0.5, tilt: { rx: 26, rz: 10 },
});
// recarga clássica: prende a manopla no entalhe, troca o carregador e solta com um tapa
const sai = (y, x, rz) => ({ y, x, rz });
g.anim('Recarga com tapa', { cues: [[0.35, 'ferrolho_abre'], [0.8, 'carregador_solta'], [1.95, 'carregador_encaixa'], [2.45, 'ferrolho_fecha']] }, {
  eixo_manopla: [[0, { x: 0, rx: 0 }], [0.3, { x: -104, rx: 0 }], [0.42, { x: -104, rx: 40 }], [2.4, { x: -104, rx: 40 }], [2.45, { x: -104, rx: 0 }], [2.53, { x: 0, rx: 0 }]],
  eixo_ferrolho: [[0, { x: 0 }], [0.3, { x: -88 }], [2.45, { x: -88 }], [2.53, { x: 0 }]],
  eixo_capsula: [[0.08, { x: 0, y: 0, z: 0 }], [0.18, { x: -36, y: 4, z: 14 }], [0.8, { x: -60, y: -380, z: 300, rx: 500 }], [2.5, { x: -60, y: -380, z: 300, rx: 500 }], [2.51, { x: 0, y: 0, z: 0, rx: 0 }]],
  eixo_carregador: [[0.75, sai(0, 0, 0)], [0.85, sai(-30, 2, 0)], [1.15, sai(-410, 40, 26)], [1.4, sai(-410, 40, 26)], [1.8, sai(-34, 2, 0)], [1.95, sai(0, 0, 0)]],
  eixo_retem: [[0.6, { rz: 0 }], [0.72, { rz: 10 }], [0.9, { rz: 10 }], [1, { rz: 0 }]],
});
g.anim('Recolher a coronha', { cues: [[0.15, 'trava_solta'], [0.6, 'coronha_trava'], [1.9, 'coronha_trava']] }, {
  eixo_trava_coronha: [[0, { rz: 0 }], [0.15, { rz: -14 }], [0.6, { rz: 0 }], [1.35, { rz: 0 }], [1.45, { rz: -14 }], [1.9, { rz: 0 }]],
  eixo_coronha: [[0.15, { x: 0 }], [0.6, { x: 150 }], [1.45, { x: 150 }], [1.9, { x: 0 }]],
});
g.anim('Girar a alça de mira', {}, { eixo_tambor: [[0, { ry: 0 }], [0.25, { ry: 90 }], [0.7, { ry: 90 }], [0.95, { ry: 180 }], [1.5, { ry: 180 }], [2, { ry: 0 }]] });
