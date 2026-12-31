// Arco composto de caça, com polias excêntricas, lâminas divididas, mira de pinos, estabilizador e aljava. 850 mm de altura. Milímetros, y = 0 no meio do punho, +X para o alvo, corda em x = -172.
const g = gun('Arco Composto', { finish: 'Anodizado', stock: 'Preto', wear: 0.16 });
const M = g.metal(), P = g.furniture(), aco = g.steel('#9a9da0', 0.28), carb = mat('carbon', {}).name('Carbono'), fio = mat('fabric', { color: '#1a1b1e', color2: '#b7c41f', size: 0.0014 }).name('Corda preta e verde'), verde = mat('plastic', { color: '#a6c81e', rough: 0.4 }).name('Verde-limão');

/* ---------- punho usinado em alumínio, com alívios ---------- */
const fr = smooth2([[52, 268], [66, 210], [70, 140], [54, 74], [30, 34], [18, 4], [22, -46], [46, -96], [66, -150], [66, -214], [52, -268]], 6), tr = smooth2([[14, -268], [22, -214], [22, -160], [6, -108], [-14, -72], [-22, -40], [-16, -6], [-22, 22], [-18, 40], [10, 78], [28, 140], [24, 210], [14, 268]], 6);
const perfil = shape([...fr, ...tr]).round(2), furos = [[[34, 236], [56, 236], [60, 200], [36, 196]], [[38, 182], [62, 186], [62, 146], [42, 140]], [[42, 126], [58, 130], [44, 84], [24, 82]], [[34, -236], [56, -236], [58, -204], [34, -200]], [[34, -186], [56, -190], [54, -152], [34, -146]], [[30, -134], [48, -138], [34, -104], [16, -100]]];
let pu = g.plate(perfil, 30, { b: 2.4, seg: 4 }).subtract(...furos.map((p) => g.plate(shape(p).round(5), 60, { b: 0 })), g.box(-60, 40, 24, 76, 40, { z: 20, r: 6 }), ...[-22, 0, 22].map((k) => g.both((s) => g.box(44, 48, 100 + k * 3, 112 + k * 3, 3, { z: s * 15, r: 1 }))));
g.part('Punho do arco', pu.bevel({ width: 0.5, segments: 2, angle: 48 }), g.brand(M, 46, 62, -15.1, 30, { look: 'emblema', model: 'COMPOSTO', serial: 'FB-26-087', fill: '#a6c81e' }));
g.part('Talas do punho', g.post([[-64, -21, 23, 32, 3], [-40, -24, 20, 33, 2.7], [-8, -18.4, 18.6, 32, 2.6], [16, -23, 21, 32, 2.8]], { cap: [1, 1], steps: 7, seg: 72 }), g.grip(P, 'stipple', [[-20, 12], [18, 12], [18, -60], [-20, -60]], { pitch: 1.6, depth: 0.35, border: false }));
g.part('Fiel do pulso', g.wire(smooth2([[40, -92], [66, -60], [74, -10], [60, 26], [40, 40]], 8).map(([x, y], i, L) => [x, y, 26 * Math.sin((i / (L.length - 1)) * Math.PI)]), 2.6, { seg: 14 }), mat('fabric', { color: '#22252a', color2: '#a6c81e', size: 0.0015 }).name('Paracord'));

/* ---------- bolsos, lâminas divididas e polias, em cima e espelhadas embaixo ---------- */
const par = (m) => [m, m.rotate(180, 0, 0)], EX = [-118, 398];
const bolso = [g.plate(shape([[10, 258], [58, 262], [56, 288], [30, 306], [-4, 306], [-6, 284]]).round(5), 46, { b: 3, seg: 4 }).subtract(g.box(-20, 40, 290, 330, 12)), g.turn([[0, 7], [2, 8.4], [8, 8.4], [9, 7]], { seg: 6 }).rotate(0, 0, 90).move(26, 300, 0)];
const lam = g.both((s) => g.plate([[44, 276], [46, 284], [-20, 336], [-112, 404], [-126, 404], [-126, 394], [-30, 324]], 11, { r: 2, b: 1.2, z: s * 15 }));
const came = (dz) => { const fora = shape(smooth2([[46, 6], [36, 34], [6, 48], [-30, 40], [-54, 12], [-52, -20], [-26, -42], [10, -44], [38, -26]], 7, true)); return g.plate(fora.subtract(shape([[30, 8], [22, 28], [2, 34], [-6, 14], [10, 6]]).round(4), shape([[-14, 26], [-34, 24], [-42, 4], [-20, 2]]).round(4), shape([[-40, -8], [-36, -24], [-18, -32], [-10, -14]]).round(4), shape([[0, -14], [6, -34], [26, -26], [28, -8]]).round(4)), 5.4, { b: 0.8, z: dz }).subtract(g.plate(fora.offset(6).subtract(fora.offset(-1.8)), 2.6, { b: 0, z: dz })); };
const polia = [came(0), g.plate(ellipse(26, 21, 2, 56).move(-6, 4), 4.6, { b: 0.6, z: -7 }).subtract(g.pin(-14, 4, 5, 30), g.pin(8, 2, 4, 30)), g.pin(0, 0, 8.4, 17, { b: 0.7 })].map((m) => m.move(EX[0], EX[1], 0));
const [b1, b2] = [bolso, bolso.map((m) => m.rotate(180, 0, 0))], [l1, l2] = par(lam), [p1, p2] = [polia, polia.map((m) => m.rotate(180, 0, 0))], eixoP = join(g.pin(EX[0], EX[1], 3.4, 46, { b: 0.6 }), g.both((s) => g.pin(EX[0], EX[1], 5.4, 2.6, { b: 0.5 }).move(0, 0, s * 22.4))), [e1, e2] = par(eixoP);
g.part('Bolso de cima', b1, M); g.part('Bolso de baixo', b2, M);
g.part('Lâmina de cima', l1, carb); g.part('Lâmina de baixo', l2, carb);
g.part('Eixo de cima', e1, aco); g.part('Eixo de baixo', e2, aco);
g.part('Polia de cima', p1, M); g.part('Polia de baixo', p2, M);
g.part('Cabos', [[-92, -7], [-84, -11]].map(([x, z]) => g.wire([[EX[0] + 12, EX[1] - 12, z], [x + 4, 60, z + 2], [x + 4, -60, z + 2], [EX[0] + 12, -EX[1] + 12, z]], 1.5, { seg: 10 })), fio);
g.part('Guia dos cabos', [g.turn([[-96, 4.6], [-95, 5], [26, 5], [27, 4.6]], { y: 96, z: -14, seg: 28 }), g.box(-96, -78, 88, 104, 14, { z: -9, r: 3 })], carb);

/* ---------- apoio da flecha, mira de cinco pinos, estabilizador e aljava ---------- */
const Y = 36;
g.part('Apoio da flecha', [g.box(-2, 22, 20, 28, 10, { z: 6, r: 2 }), g.plate(circle(17, 56).subtract(circle(13, 56)).move(0, 0), 7, { b: 1.2 }).rotate(0, 90, 0).move(8, Y + 1, 0), ...[30, 150, 270].map((a) => g.box(-3, 3, 3.8, 13.4, 1.6).rotate(0, 90, 0).rotate(a, 0, 0).move(8, Y + 1, 0))], P);
g.part('Suporte da mira', [g.box(54, 128, 92, 102, 6, { z: -18, r: 1.6 }), g.box(118, 130, 60, 126, 8, { z: -18, r: 2 }), g.box(112, 134, 86, 98, 18, { z: -12, r: 2 }), g.knob(124, 118, -22, 7, 7, { n: 20 })], M);
g.part('Aro da mira', [g.plate(circle(27, 96).subtract(circle(23, 88)), 16, { b: 1.6, seg: 4 }).rotate(0, 90, 0).move(124, 66, 4), g.turn([[-5, 1.4], [5, 1.4]], { bore: 0.7, seg: 24 }).rotate(0, 90, 0).move(128, 40.6, 4)], M);
g.part('Pinos da mira', [78, 70, 62, 54].map((y) => g.wire([[124, y, 4 - Math.sqrt(23.5 ** 2 - (y - 66) ** 2)], [124, y, 2]], 0.7)), aco);
[['#38d430', 78], ['#ffcf1a', 70], ['#ff3a22', 62], ['#38d430', 54]].forEach(([c, y], i) => g.part(`Fibra óptica ${i + 1}`, g.turn([[0, 0.3], [0.4, 1.2], [1.6, 1.4], [2.8, 1.2], [3.2, 0.3]], { seg: 20 }).rotate(0, 90, 0).move(124, y, 4.4), mat({ color: c, rough: 0.3, emit: c }).name(`Fibra ${i + 1}`)));
g.part('Estabilizador', [g.turn([[40, 6], [42, 8], [54, 8], [56, 6.6], [214, 6.6], [216, 10], [220, 12], [250, 12], [254, 10]], { y: -112, seg: 56 })], carb);
g.part('Borracha do estabilizador', [0, 1, 2].map((i) => g.turn([[220 + i * 9, 12.4], [221 + i * 9, 14], [225 + i * 9, 14], [226 + i * 9, 12.4]], { y: -112, seg: 56, bore: 10 })), g.rubber());
const flecha = (m, y, z) => m.move(0, y, z);
const haste = () => g.turn([[-170, 2.9], [548, 2.9]], { seg: 28 }), nock = () => g.turn([[-184, 2.8], [-182, 3.7], [-170, 3.9], [-158, 3.3]], { seg: 28 }).subtract(g.box(-190, -177, -8, 8, 3, { r: 1.3 })), ponta = () => join(g.turn([[536, 3.4], [540, 4.2], [558, 4], [576, 2.2], [592, 0.3]], { seg: 28 }), ...[0, 120, 240].map((a) => g.plate(shape([[588, 1], [558, 14], [550, 13], [556, 3.6], [570, 2]]), 0.9, { b: 0.35 }).rotate(a, 0, 0)));
const aleta = shape([[-154, 2.6], [-152, 11], [-142, 12], [-104, 2.6]]).round(1), aletas = () => join(...[90, 210, 330].map((a) => g.plate(aleta, 0.9, { b: 0.25 }).rotate(a, 0, 0)));
g.part('Haste da flecha', flecha(haste(), Y, 0), carb); g.part('Culatra da flecha', flecha(nock(), Y, 0), verde); g.part('Ponta da flecha', flecha(ponta(), Y, 0), g.steel('#a9adb0', 0.2)); g.part('Penas', flecha(aletas(), Y, 0), verde);
// aljava presa do lado, com três flechas em pé
const QZ = -44, dep = (m, i) => m.rotate(0, 0, 90).scale([1, 0.92, 1]).move(62 + (i - 1) * 17, -160, QZ - (i % 2) * 8);
g.part('Aljava', [g.body([[34, 420, 330, 40, 3, 3], [90, 420, 330, 40, 3, 3]].map(([x, t, b, w]) => [x, t, b, w, 3, 3]), { linear: true, seg: 72 }).subtract(g.box(38, 86, 320, 414, 32)).move(0, 10, QZ - 4), g.box(36, 88, -74, -62, 30, { z: QZ - 4, r: 4 }), g.box(56, 66, -66, 350, 6, { z: QZ + 14, r: 2 }), g.box(48, 72, 120, 146, 30, { z: -28, r: 3 }), g.box(48, 72, -168, -150, 40, { z: -30, r: 3 }), g.box(56, 66, -250, -62, 6, { z: QZ + 14, r: 2 }), g.box(36, 88, -252, -240, 30, { z: QZ - 4, r: 4 })], P);
g.part('Flechas da aljava', [0, 1, 2].map((i) => dep(haste(), i)), carb); g.part('Penas da aljava', [0, 1, 2].flatMap((i) => [dep(aletas(), i), dep(nock(), i)]), verde); g.part('Pontas da aljava', [0, 1, 2].map((i) => dep(ponta(), i)), aco);

g.bowRig({
  ponta: [-172, 398], base: [20, 290], corda: [-172, Y], puxa: 500, raio: 1.7, look: fio,
  cima: ['Lâmina de cima', 'Eixo de cima'], baixo: ['Lâmina de baixo', 'Eixo de baixo'], polias: { cima: ['Polia de cima'], baixo: ['Polia de baixo'], gira: -165, dobra: 9, eixo: EX },
  flecha: ['Haste da flecha', 'Culatra da flecha', 'Ponta da flecha', 'Penas'], mao: [0, -20], mira: [-20, 66, 4],
});
