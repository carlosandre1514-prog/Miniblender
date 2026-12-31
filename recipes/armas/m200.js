// M200 Intervention, fuzil de ferrolho .408 de longo alcance com alça de transporte e coronha retrátil. 1400 mm com a coronha aberta, cano de 737 mm, 7 tiros. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('M200', { finish: 'Fosfatizado', stock: 'Areia', wear: 0.24 });
const M = g.metal(), W = g.furniture(), F = g.metal('Areia'), aco = g.steel('#a9acaf', 0.26), esc = g.steel('#55585c', 0.42);

/* ---------- caixa ---------- */
const sec = shape([[-20, -26], [20, -26], [23, -20], [23, 8], [16, 22], [11, 26], [-11, 26], [-16, 22], [-23, 8], [-23, -20]]).round(2);
let cx = g.bar(sec, -300, 0, { b: 1.2 }).subtract(g.turn([[-310, 13], [6, 13]], { seg: 56 }), g.plate(shape([[-186, -10], [-60, -10], [-60, 20], [-178, 20], [-186, 12]]).round(4), 24, { b: 0, z: 20 }), g.box(-188, -56, -60, 0, 24, { r: 1 }), g.box(-300, -200, -8, 8, 20, { z: 17 }), g.both((s) => g.plate(shape([[-290, -18], [-200, -18], [-206, 2], [-290, 2]]).round(3), 2, { b: 0.7, z: s * -23.4 })));
g.part('Caixa', cx.bevel({ width: 0.4, segments: 2, angle: 42 }), g.brand(F, -124, -4, -23.1, 76, { look: 'linha', model: 'M200', cal: '.408', serial: 'FB-26-067' }));
g.part('Trilho superior', g.rail(-292, 40, 26, { side: 'up', base: 5 }), F);
g.part('Poço do carregador', g.plate([[-196, -22], [-196, -66], [-190, -72], [-56, -72], [-50, -66], [-46, -22]], 36, { r: 3, b: 2.4, seg: 4 }).subtract(g.box(-186.4, -57.6, -90, 0, 25), g.both((s) => g.plate(shape([[-180, -32], [-64, -32], [-66, -60], [-180, -60]]).round(4), 2, { b: 0.7, z: s * 18.4 }))).bevel({ width: 0.35, segments: 2, angle: 46 }), F);

/* ---------- cano com raias externas, camisa e freio de boca ---------- */
let cano = g.barrel([[-58, 16], [2, 19], [120, 18.4], [420, 16.4], [596, 15], [632, 13]], 10.36, { crown: false });
cano = cano.subtract(...Array.from({ length: 8 }, (_, i) => g.turn([[210, 0.4], [216, 3], [560, 3], [566, 0.4]], { y: 18.6, seg: 16 }).rotate(i * 45, 0, 0)));
g.part('Cano', cano, M);
let fb = g.turn([[606, 14], [608, 19.6], [612, 20.4], [696, 20.4], [700, 18]], { seg: 88, bore: 14 }).subtract(g.turn([[626, 12], [702, 12]], { seg: 56 }), ...[0, 1, 2].flatMap((i) => [1, -1].map((s) => g.plate([[634 + i * 21, -14], [642 + i * 21, -14], [650 + i * 21, 14], [642 + i * 21, 14]], 30, { b: 0, z: s * 20 })))).union(g.turn([[690, 18], [699, 18]], { seg: 56, bore: 7 }));
g.part('Freio de boca', fb.bevel({ width: 0.5, segments: 2, angle: 42 }), g.soot(M, 664, 44, 0.6));
let cam = g.turn([[2, 27], [6, 29], [180, 29], [186, 27]], { seg: 96, bore: 21 }).subtract(...[45, 135, 225, 315].flatMap((a) => [0, 1, 2, 3].map((i) => g.box(24 + i * 39, 50 + i * 39, 18, 40, 11, { r: 5 }).rotate(a, 0, 0))));
g.part('Camisa do cano', cam.bevel({ width: 0.6, segments: 2, angle: 46 }), F);
g.part('Anel da camisa', g.turn([[184, 30], [186, 32], [210, 32], [212, 30]], { seg: 88, bore: 17.6 }), F);

/* ---------- alça de transporte ---------- */
g.part('Alça de transporte', [g.both((s) => g.plate(shape([[186, -10], [208, -10], [210, 20], [200, 54], [190, 54], [184, 20]]).round(4), 5, { b: 1.4, z: s * 29 })), g.turn([[-26, 6], [-24, 8.6], [24, 8.6], [26, 6]], { seg: 40 }).rotate(0, 90, 0).move(195, 52, 0)], W);
g.part('Pinos da alça', g.both((s) => g.pin(197, 0, 6, 5, { b: 1 }).move(0, 0, s * 33)), esc);

/* ---------- ferrolho ---------- */
g.part('Ferrolho', [g.turn([[-300, 10], [-298, 12.6], [-60, 12.6], [-58, 11.4]], { seg: 64 }).subtract(g.turn([[-61.6, 8.4], [-50, 8.4]], { seg: 32 }), ...[0, 1, 2, 3, 4, 5].map((i) => g.turn([[-262, 2], [-256, 3.4], [-96, 3.4], [-90, 2]], { y: 14.6, seg: 20 }).rotate(i * 60 + 30, 0, 0))), g.wire([[-286, 0, 10], [-287, -2, 26], [-290, -8, 38], [-296, -20, 48], [-302, -32, 55]], 5.4, { seg: 32 })], aco);
g.part('Bola do ferrolho', g.turn([[-19, 0.5], [-18, 5], [-13, 10], [-5, 12.4], [4, 11.6], [12, 8], [16, 6]], { seg: 48 }).rotate(0, 0, 90).rotate(-38, 0, 0).move(-307, -42, 62), g.knurl(M, -324, -290, 12, { y: -42, pitch: 1.8 }));
g.part('Capa do ferrolho', [g.turn([[-336, 8], [-334, 11.6], [-304, 12.8], [-301, 12]], { seg: 56 })], M);

/* ---------- armação do gatilho, punho e guarda-mato ---------- */
g.part('Caixa do gatilho', [g.plate(shape([[-200, -24], [-200, -40], [-212, -46], [-300, -46], [-318, -40], [-320, -24]]).round(3), 34, { b: 2, seg: 4 }).subtract(g.box(-262, -224, -60, -30, 9)), g.strip([[-198, -56], [-206, -72], [-222, -80], [-258, -78], [-270, -70], [-276, -44]], 3.4, 16, { smooth: 8, b: 1 })], F);
g.part('Punho', g.post([[-154, -346, -306, 29, 2.8], [-150, -348, -303, 32, 2.7], [-126, -340, -296, 35, 2.6], [-100, -328, -287, 35, 2.6], [-78, -320, -278, 34, 2.6], [-62, -318, -271, 33, 2.7], [-50, -322, -268, 32, 3], [-42, -326, -268, 32, 3.4]], { cap: [2.6, 0], steps: 8, seg: 80 }), g.grip(g.furniture('Preto'), 'bars', [[-312, -64], [-280, -66], [-304, -142], [-340, -142]], { pitch: 6, depth: 0.7, border: false }));
g.part('Gatilho', g.plate([...smooth2([[-236, -38], [-237, -48], [-241, -57], [-241, -63], [-237, -68], [-233.6, -70]], 5), [-234.6, -71.6], [-238, -71], ...smooth2([[-244.6, -68], [-249, -60], [-251, -49], [-252, -38]], 5)], 7.4, { r: 0.6, b: 1.8, seg: 3 }), aco);
g.part('Retém do carregador', g.plate([[-198, -58], [-206, -58], [-210, -70], [-206, -80], [-200, -76]], 14, { r: 1.8, b: 1.2 }), M);
g.part('Pinos', [[-212, -34], [-306, -34], [-244, -38]].map(([x, y]) => g.pin(x, y, 3, 35.4, { b: 0.7 })), esc);

/* ---------- coronha de duas barras que entra na caixa ---------- */
g.part('Barras da coronha', [g.both((s) => g.turn([[-672, 6.6], [-296, 6.6]], { y: -14, z: s * 15, seg: 36 }).subtract(...Array.from({ length: 5 }, (_, i) => g.pin(-560 + i * 40, -14, 1.8, 8).move(0, -5, s * 15)))), g.plate([[-316, -26], [-316, 24], [-300, 24], [-300, -26]], 44, { r: 2, b: 2 })], M);
g.part('Coronha', [g.plate(shape([[-672, 10], [-560, 10], [-548, 2], [-548, -30], [-560, -38], [-610, -44], [-656, -92], [-676, -92], [-684, -80], [-684, 0]]).round(6), 40, { b: 5, seg: 5 }).subtract(g.plate(shape([[-660, -8], [-612, -8], [-612, -30], [-660, -66]]).round(7), 60, { b: 0 }), g.both((s) => g.turn([[-700, 7], [-540, 7]], { y: -14, z: s * 15, seg: 32 })))], W);
g.part('Apoio de rosto', g.body([[-664, 28, 6, 36, 2.6], [-656, 31, 6, 39, 2.5], [-572, 31, 6, 39, 2.5], [-562, 27, 6, 36, 2.6]], { steps: 6, seg: 72, cap: [2, 2] }), g.rubber('#26272a'));
g.part('Soleira', g.plate([[-682, 14], [-694, 11], [-700, -20], [-698, -84], [-692, -98], [-682, -96]], 42, { r: 5, b: 6, seg: 5 }), g.grip(g.rubber('#1b1c1d'), 'bars', [[-704, 8], [-690, 8], [-690, -92], [-704, -92]], { pitch: 5, depth: 0.8, border: false }));
g.part('Monopé', [g.turn([[0, 7], [2, 8.4], [30, 8.4], [32, 6], [58, 6], [59, 12], [64, 13], [70, 12], [72, 9]], { seg: 48 }).rotate(0, 0, -90).move(-668, -90, 0)], g.knurl(M, -680, -656, 8, { y: -106 }));

g.scope(-120, 64, { len: 400, tube: 34, obj: 66, eye: 46, rings: [-200, -26], base: 30, hood: 60 });

const c = g.longMag({ x: -122, y: -16, len: 126, d: 126, w: 24, lean: 0, r: 4, ribs: [0.25, 0.5, 0.75], ribw: 5, rib: 1, rows: [0.5, 0.92], foot: [5, 2], cal: '.408', n: 1 });
g.part('Cápsula', g.cartridge('.408', -58, 0).shell, g.brass());
g.boltAction({
  ferrolho: { y: 0, n: ['Ferrolho', 'Bola do ferrolho'], levanta: 80, curso: 140 }, corre: ['Capa do ferrolho'], capsula: 'Cápsula', gatilho: { x: -246, y: -36, n: ['Gatilho'], rz: -11 }, mag: c, retem: { x: -200, y: -60, n: ['Retém do carregador'], press: { rz: 12 } },
  boca: [700, 0], mira: [-330, 64], ejecao: [-122, 6, 22], mao: [-318, -100], mao2: [90, -30], kick: 2.1,
});
g.joint('eixo_alca_transporte', 197, 0, 0, ['Alça de transporte']); g.joint('eixo_monope', -668, -90, 0, ['Monopé']); g.joint('eixo_coronha', -480, -14, 0, ['Barras da coronha', 'Coronha', 'Apoio de rosto', 'Soleira', 'eixo_monope']);
g.foldBipod(172, -38, 262, { r: 5.6, abre: 24, base: 14 });
g.anim('Ajustar a coronha', { seconds: 2.8, cues: [[0.1, 'clique'], [0.7, 'clique'], [2.4, 'clique']] }, { eixo_coronha: [[0.1, { x: 0 }], [0.7, { x: 60 }], [1.7, { x: 60 }], [2.3, { x: 0 }]], eixo_monope: [[0.8, { y: 0 }], [1.2, { y: -40 }], [1.5, { y: -40 }], [1.8, { y: 0 }]] });
g.anim('Levantar a alça', { seconds: 2 }, { eixo_alca_transporte: [[0, { rx: 0 }], [0.5, { rx: 70 }], [1.2, { rx: 70 }], [1.7, { rx: 0 }]] });
