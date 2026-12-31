// G3A3, fuzil 7,62×51 mm de roletes, caixa estampada e alavanca de armar à esquerda. 1026 mm de comprimento, cano de 450 mm, 20 tiros. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('G3A3', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.34 });
const M = g.metal(), P = g.furniture(), aco = g.steel('#8a8d90', 0.3), esc = g.steel('#55585c', 0.42), TY = 24;
const aoX = (r, x0, x1, y, c = 0) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, 0);

/* ---------- caixa estampada em oito, com os repuxos ---------- */
const sec = shape([[-14, -20], [14, -20], [17.6, -12], [17.6, 9], [13.8, 15], [13.8, 27], [9.6, 34], [-9.6, 34], [-13.8, 27], [-13.8, 15], [-17.6, 9], [-17.6, -12]]).round(3);
let cx = g.bar(sec, -345, 0, { b: 0.8 }).subtract(g.bar(sec.offset(-1.8), -343, -2, { b: 0 }), g.box(-108, -30, -40, -10, 28.4, { r: 1 }), g.box(-336, -140, -40, -15, 22), g.turn([[-5, 11.6], [4, 11.6]], { seg: 48 }), g.turn([[-5, 12.4], [4, 12.4]], { y: TY, seg: 48 }),
  g.plate(shape([[-122, -6], [-46, -6], [-46, 12], [-114, 12], [-122, 7]]).round(3), 20, { b: 0, z: 17 }));
cx = cx.union(...[1, -1].flatMap((s) => [g.bead([[-332, 1], [-138, 1]], 17.6 * s, { w: 6, h: 1.4 }), g.bead([[-332, -9], [-138, -9]], 17.6 * s, { w: 4, h: 1 })]), g.bead([[-104, 1], [-14, 1]], -17.6, { w: 6, h: 1.4 }), g.bead([[-34, 1], [-12, 1]], 17.6, { w: 6, h: 1.4 }), g.both((s) => g.bead([[-330, 24], [-16, 24]], 13.8 * s, { w: 3.6, h: 1 })),
  // suporte da trava do carregador, soldado atrás do poço
  g.plate([[-107, -15], [-129, -15], [-129, -33], [-122, -44], [-107, -44]], 22, { r: 2, b: 1.6, seg: 3 }).subtract(g.box(-130, -110, -60, -38, 14.4)));
g.part('Caixa', cx.bevel({ width: 0.3, segments: 2, angle: 40 }), g.mark(M, 'FB-26-058', -240, 24, 14.9, 40, { font: 'mono' }));
let al = g.plate([[-113, -10], [-113, -41], [-110, -45], [-30, -45], [-26, -41], [-22, -10]], 33.4, { r: 1.6, b: 1.8, seg: 3 }).subtract(g.box(-107.6, -30.4, -60, 0, 28), g.both((s) => g.plate(shape([[-100, -17], [-38, -17], [-40, -38], [-100, -38]]).round(3), 1.6, { b: 0.5, z: s * 16.8 })));
g.part('Alojamento do carregador', al.bevel({ width: 0.3, segments: 2, angle: 46 }), g.brand(M, -69, -27, -16.1, 50, { look: 'linha', model: 'G3A3', cal: '7.62x51', serial: 'FB-26-058' }));

/* ---------- cano, tubo de armar e quebra-chamas ---------- */
g.part('Cano', g.barrel([[-29, 11.4], [10, 11.4], [14, 9.6], [230, 9], [260, 8.4], [430, 8]], 7.62, { crown: false }), M);
g.part('Quebra-chamas', g.turn([[404, 9.4], [405, 10.6], [412, 10.6], [413, 9.8], [418, 9.8], [419, 11.2], [466, 11.2], [470, 9.6]], { seg: 72, bore: 8.1 }).subtract(g.turn([[432, 8.7], [474, 8.7]], { seg: 48 }), ...[0, 60, 120, 180, 240, 300].map((a) => g.box(434, 461, 6, 14, 3, { r: 1.2 }).rotate(a, 0, 0))).bevel({ width: 0.35, segments: 2, angle: 40 }), g.soot(M, 458, 14, 0.6));
g.part('Tubo de armar', g.turn([[-3, 12.2], [214, 12.2], [215, 13], [222, 13], [223, 12], [252, 12], [254, 10.6], [254, 0]], { y: TY, seg: 64 }).subtract(g.turn([[-10, 10.8], [250, 10.8]], { y: TY, seg: 48 }), g.box(74, 192, TY - 3.4, TY + 3.4, 12, { z: -12, r: 1.6 }), g.box(180, 192, TY - 3.4, TY + 9, 12, { z: -12, r: 1.6 })).bevel({ width: 0.3, segments: 2, angle: 40 }), M);
let mb = aoX(12, 226, 250, 0, 1).add(aoX(14.6, 226, 250, TY, 1), 3).add(sdf.extrude(shape([[227, 34], [231, 46], [246, 46], [249, 34]]).round(2), 13, 1.4), 2).add(aoX(11.6, 231, 246, 54, 1), 2).sub(aoX(9.8, 220, 260, 54), 0.3).sub(aoX(10.8, 210, 260, TY), 0.2).add(sdf.box(14, 10, 7, 1.4).move(238, -14, 0), 1);
g.part('Bloco da massa', g.sculpt(mb, 0.6), M);
g.part('Massa de mira', [g.plate([[236, 40], [236.6, 54], [239.4, 54], [240.6, 40]], 2.4, { b: 0.3 }), g.pin(238, 12, 1.8, 24, { dome: true })], aco);
g.part('Argola dianteira', g.wire([[238, -18, -5], [240, -25, -11], [242, -33, -11], [242, -36, 0], [242, -33, 11], [240, -25, 11], [238, -18, 5]], 1.6, { seg: 14, closed: true }), aco);
g.part('Alavanca de armar', [g.turn([[166, 9.8], [196, 9.8]], { y: TY, seg: 40, bore: 5 }), g.box(180, 191, TY - 3, TY + 3, 12, { z: -14, r: 0.8 }), g.turn([[0, 4.6], [3, 5.8], [16, 6.6], [26, 5.6], [29, 3], [29.4, 0]], { seg: 36 }).rotate(0, 90, 0).move(185.5, TY, -17)], g.furniture('Preto'));

/* ---------- guarda-mão de polímero ---------- */
let gm = g.body([[4, 16, -30, 42, 3.4], [14, 18, -36, 50, 3.2], [60, 18, -38, 53, 3], [170, 17, -35, 51, 3], [206, 16, -31, 46, 3.2], [216, 15, -27, 41, 3.4]], { steps: 14, seg: 96, cap: [1.6, 2] });
gm = gm.subtract(g.turn([[-10, 14], [230, 14]], { seg: 48 }), g.turn([[-10, 12.4], [230, 12.4]], { y: TY, seg: 48 }), g.box(-10, 230, 0, 40, 18), g.both((s) => join(Array.from({ length: 6 }, (_, i) => g.box(28 + i * 28, 48 + i * 28, -3, 3, 14, { z: s * 24, r: 2.6 })))), ...Array.from({ length: 6 }, (_, i) => g.box(28 + i * 28, 48 + i * 28, -50, -26.4, 7, { r: 2.6 })), g.both((s) => join([0, 1, 2].map((i) => g.box(24, 196, -24 + i * 6, -21.6 + i * 6, 3, { z: s * 25.4, r: 1 })))));
g.part('Guarda-mão', gm.bevel({ width: 0.5, segments: 2, angle: 48 }), P);
g.part('Pino do guarda-mão', g.pin(208, -6, 2.4, 47, { b: 0.4 }), aco);

/* ---------- ferrolho de roletes ---------- */
g.part('Ferrolho', [g.turn([[-190, 11.6], [-188, 13], [-86, 13], [-84, 10], [-30, 10], [-29, 9]], { seg: 56 }).subtract(g.turn([[-33, 6.4], [-20, 6.4]], { seg: 28 }), g.box(-200, -20, -20, -9.6, 12)), g.both((s) => g.turn([[-5, 4], [5, 4]], { seg: 24 }).rotate(0, 0, 90).move(-62, 0, s * 9)), g.plate([[-186, 8], [-186, 30], [-176, 32.4], [-120, 32.4], [-116, 26], [-116, 8]], 16, { r: 2, b: 1.4 }), g.turn([[-122, 8.6], [60, 8.6], [62, 7.4]], { y: TY, seg: 48 }), g.box(-70, -27.4, 5, 9.4, 4.6, { z: 7, r: 0.8 })], aco);
g.part('Mola recuperadora', [g.spring(-341, -188, 17, 5, 0.8, 24), g.turn([[-343, 2.6], [-200, 2.6]], { y: 17, seg: 24 })], g.steel('#9a9da0', 0.3));

/* ---------- caixa do gatilho com o punho ---------- */
let gt = g.plate(shape([[-134, -17], [-134, -36], [-140, -41], [-204, -41], [-216, -46], [-262, -46], [-276, -40], [-338, -40], [-343, -35], [-343, -17]]).round(2.4), 31, { b: 2.4, seg: 4 }).subtract(g.box(-334, -140, -34, 0, 24, { r: 1 }), g.box(-196, -162, -60, -30, 9));
gt = gt.union(g.strip([[-143, -38], [-146, -56], [-152, -68], [-164, -73], [-196, -72], [-206, -66], [-210, -52], [-212, -40]], 3, 15, { smooth: 8, b: 1 }));
g.part('Caixa do gatilho', gt.bevel({ width: 0.4, segments: 2, angle: 46 }), P);
g.part('Punho', g.post([[-142, -285, -248, 28, 2.8], [-138, -287, -245, 31, 2.7], [-116, -281, -240, 33, 2.6], [-92, -270, -231, 33, 2.6], [-72, -262, -222, 32, 2.6], [-58, -260, -214, 31, 2.7], [-46, -264, -209, 30, 3], [-38, -268, -208, 29, 3.4]], { cap: [2.6, 0], steps: 8, seg: 80 }), g.grip(P, 'stipple', [[-256, -58], [-224, -60], [-246, -130], [-280, -130]], { pitch: 1.4, depth: 0.32, border: false }));
g.part('Seletor', [g.pin(-232, -30, 5.4, 35, { b: 0.8 }), g.both((s) => g.plate([[-234, -25.6], [-210, -27], [-207, -30], [-210, -33], [-234, -34.4]], 3.4, { r: 1.8, b: 1, z: s * 17.4 }))], g.furniture('Preto'));
g.part('Marcas do seletor', g.both((s) => g.box(-229, -224, -20, -17.8, 0.6, { z: s * 15.6, r: 0.3 })), mat({ color: '#d23a2a', rough: 0.5 }).name('Vermelho'));
g.part('Gatilho', g.plate([...smooth2([[-172, -34], [-173, -44], [-176, -52], [-176, -57], [-172, -62], [-168.6, -64.4]], 5), [-169.6, -66], [-173, -65.6], ...smooth2([[-179.6, -62], [-184, -55], [-186, -45], [-187, -34]], 5)], 7.6, { r: 0.6, b: 1.6, seg: 3 }), M);
g.part('Retém do carregador', [g.pin(-119.4, -30, 4.4, 28, { b: 0.7 }), g.plate([[-111, -34], [-119, -34], [-123, -50], [-121, -59], [-116, -57], [-111, -48]], 13, { r: 1.6, b: 1 })], M);
g.part('Pinos', [g.pin(-338, -28, 4, 34, { b: 0.7 }), g.pin(-140, -26, 4, 34, { b: 0.7 }), g.pin(-180, -30, 1.8, 31.6)], esc);

/* ---------- alça de tambor e coronha fixa ---------- */
g.part('Base da alça', [g.plate([[-326, 31], [-324, 41], [-318, 45], [-292, 45], [-286, 41], [-284, 31]], 22, { r: 1.4, b: 1.4, seg: 3 }), g.both((s) => g.plate([[-322, 42], [-318, 56], [-312, 61], [-300, 61], [-293, 56], [-290, 42]], 3, { r: 3, b: 0.8, z: s * 12 }))], M);
const furos = [0, 90, 180, 270].map((a) => g.turn([[-3, 1.3], [16, 1.3 + (a / 90) * 0.4]], { seg: 20 }).rotate(a, 0, 0));
g.part('Alça de mira', g.turn([[-7, 9.4], [-6, 10.4], [6, 10.4], [7, 9.4]], { seg: 56 }).subtract(...[0, 90, 180, 270].map((a, i) => g.pin(0, 0, 1.6 + i * 0.3, 40).rotate(0, 90, 0).move(0, 7.6, 0).rotate(a, 0, 0))).rotate(0, 0, 0).move(-306, 46.4, 0), g.knurl(M, -313, -299, 10.4, { y: 46.4 }));
g.part('Parafuso da alça', g.screw(-306, 38, 11, 2.6, 'slot', 30), esc);
let cor = g.body([[-552, 6, -126, 38, 2.8, 2.6], [-548, 7, -127, 40, 2.8, 2.6], [-500, 12, -112, 41, 2.8, 2.6], [-440, 18, -84, 40, 2.8, 2.6], [-392, 24, -56, 38, 3, 2.8], [-362, 30, -42, 38, 4, 3.4], [-344, 35, -41, 38, 5, 4]], { cap: [1, 1], steps: 8, seg: 96 }).subtract(g.both((s) => g.plate(shape([[-376, -8], [-520, -30], [-528, -84], [-470, -70], [-400, -34]]).round(9), 2.4, { b: 1, z: s * 20.4 })));
g.part('Coronha', cor.bevel({ width: 0.5, segments: 2, angle: 48 }), P);
g.part('Tampa traseira', g.bar(sec.offset(1.8), -349, -341, { b: 0.8 }), M);
g.part('Soleira', g.plate([[-550, 8], [-556, 4], [-558, -40], [-557, -118], [-553, -130], [-548, -128]], 41, { r: 3, b: 4, seg: 4 }), g.grip(g.rubber('#1b1c1d'), 'bars', [[-560, 4], [-552, 4], [-552, -122], [-560, -122]], { pitch: 5, depth: 0.8, border: false }));
g.part('Argola da coronha', [g.box(-476, -462, -92, -78, 6, { r: 1.4 }), g.wire([[-469, -88, -5], [-470, -97, -11], [-471, -105, -11], [-471, -108, 0], [-471, -105, 11], [-470, -97, 11], [-469, -88, 5]], 1.6, { seg: 14, closed: true })], aco);

/* ---------- carregador, eixos e animações ---------- */
const c = g.longMag({ x: -69, y: -13, len: 128, d: 76, w: 27, lean: 0, r: 3, ribs: [0.3, 0.7], ribw: 4.4, rib: 1, rows: [0.3, 0.92], bands: [0.2], foot: [4, 1.6], cal: '7.62x51' });
g.longRig({
  capsula: { cal: '7.62x51', x: -29, at: { x: -60, y: 3, z: 14 } },
  ferrolho: { n: ['Ferrolho'], x: -29, curso: 100, com: { eixo_mola: { x: 0 } } }, alavanca: { n: ['Alavanca de armar'], x: 185, y: TY, curso: 100 },
  gatilho: { n: ['Gatilho'], x: -180, y: -30 }, retem: { n: ['Retém do carregador'], x: -119.4, y: -30, press: { rz: 12 } }, seletor: { n: ['Seletor'], x: -232, y: -30, stops: [{ rz: -40 }, { rz: -80 }], fire: { rz: -40 }, auto: { rz: -80 } },
  mag: c, eixos: [['eixo_mola', -343, 17, 0, ['Mola recuperadora']], ['eixo_alca', -306, 46.4, 0, ['Alça de mira']], ['eixo_coronha', -345, 0, 0, ['Coronha', 'Tampa traseira', 'Soleira', 'Argola da coronha']]],
  boca: [470, 0], mira: [-306, 54], ejecao: [-84, 4, 18], mao: [-246, -90], mao2: [110, -36], rate: 550, auto: true, kick: 1.25,
  desmonta: [['eixo_carregador', { y: -230 }], ['eixo_coronha', { x: -140 }], ['eixo_mola', { x: -90 }], ['eixo_ferrolho', { x: -330 }]],
});
g.anim('Regular a alça', { seconds: 2.4, cues: [[0.2, 'clique'], [0.8, 'clique'], [1.4, 'clique'], [2, 'clique']] }, { eixo_alca: [[0, { rx: 0 }], [0.3, { rx: 90 }], [0.6, { rx: 90 }], [0.9, { rx: 180 }], [1.2, { rx: 180 }], [1.5, { rx: 270 }], [1.8, { rx: 270 }], [2.1, { rx: 360 }], [2.11, { rx: 0, ease: 'passo' }]] });
