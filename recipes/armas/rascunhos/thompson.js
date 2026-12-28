// Rascunho, submetralhadora .45 de tambor: .45 ACP, tambor de 50 tiros. 857 mm de comprimento, cano de 267 mm mais o compensador. x = 0 na boca.
const g = gun('Rascunho, submetralhadora .45 de tambor', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.4 });
const M = g.metal(), aco = g.steel('#8a8d90', 0.28);
// compensador Cutts com rasgos em cima e a massa de mira
let cutts = g.turn([[-54, 11], [-53, 12.4], [-46, 12.4], [-45, 11.4], [-8, 11.4], [-6, 12.2], [-1, 12.2], [0, 11]], { seg: 64 });
cutts = cutts.subtract(g.turn([[-40, 7.4], [-6, 7.4]], { seg: 40 }), g.turn([[-60, 5.9], [4, 5.9]], { seg: 40 }), ...[-14, -21, -28, -35].map((x) => g.box(x - 1.6, x + 1.6, 3, 20, 13)));
g.part('Compensador', cutts.bevel({ width: 0.35, segments: 2, angle: 40 }), M);
g.part('Massa de mira', g.plate([[-52, 11], [-50, 20], [-46, 25], [-42, 25], [-41, 11]], 3, { r: 1, b: 0.5 }), M);
// cano com 29 aletas
const alet = [[-322, 13], [-318, 13]];
for (let i = 0; i < 29; i++) { const x = -316 + i * 4.1, r = 14.4 - i * 0.11, b = 10.8 - i * 0.05; alet.push([x, b], [x + 0.2, r], [x + 1.7, r], [x + 1.9, b]); }
g.part('Cano', g.barrel([...alet, [-196, 9.6], [-190, 9.3], [-56, 8.4], [-50, 8.4]], 11.43, { crown: false }), M);
// caixa usinada
let cx = g.plate([[-318, 15], [-318, -26], [-322, -29], [-622, -29], [-634, -26], [-636, -12], [-620, 6], [-606, 17], [-596, 20], [-322, 20]], 33, { r: 2, b: 2, seg: 3 });
cx = cx.subtract(g.plate([[-476, 4], [-476, 24], [-404, 24], [-400, 18], [-400, 4]], 22, { r: 2, b: 0, z: 14 }), g.plate([[-560, 14], [-380, 14], [-380, 26], [-560, 26]], 9, { r: 3, b: 0 }), g.both((s) => g.box(-588, -492, -20, -14, 1.6, { z: s * 16.8, r: 2 })));
g.part('Caixa', cx.bevel({ width: 0.45, segments: 2, angle: 40 }), g.mark(g.mark(g.mark(M, 'FERRABRÁS', -540, 8, -16.5, 86, { font: 'sans' }), 'CALIBRE .45 AUTOMATIC CARTRIDGE', -540, 1, -16.5, 86, { font: 'sans' }), 'AUTO-ORDNANCE CORPORATION', -556, 0, 16.5, 80, { font: 'sans' }));
g.part('Ferrolho', g.plate([[-478, 2], [-402, 2], [-402, 17], [-478, 17]], 24, { r: 2, b: 1 }), aco);
// alavanca de armar em cima, com o entalhe da mira
g.part('Alavanca de armar', [g.turn([[0, 5], [4, 5], [5, 9.6], [7, 10.8], [13, 10.8], [15, 9.6]], { seg: 56 }).rotate(0, 0, 90).move(-424, 19, 0).subtract(g.box(-440, -410, 28.6, 44, 5)), g.box(-438, -410, 15, 22, 8, { r: 1 })], M);
// alça de mira Lyman
g.part('Alça de mira', [g.plate([[-574, 19], [-576, 23], [-612, 22], [-616, 12], [-606, 16]], 17, { r: 1, b: 0.8 }), g.plate([[-602, 21], [-602, 50], [-598.6, 52], [-598.6, 21]], 17, { r: 1, b: 0.5 }).subtract(g.box(-610, -590, 26, 45, 8.6)), g.box(-603, -597, 33, 38, 13, { r: 0.6 }).subtract(g.pin(0, 0, 1.3, 20).rotate(0, 90, 0).move(-600, 35.4, 0)), g.pin(-595, 26, 2.6, 21)], M);
// empunhadura vertical da frente e o suporte
g.part('Suporte da empunhadura', [g.plate([[-318, -15], [-318, -26], [-300, -27], [-214, -23], [-208, -18], [-212, -12]], 15, { r: 1.6, b: 1.2 }), g.plate([[-212, -11], [-206, -9], [-206, -24], [-214, -24]], 24, { r: 1.6, b: 1 }).subtract(g.turn([[-230, 8.8], [-190, 8.8]], { seg: 40 }))], M);
const dedos = [];
for (let i = 0; i <= 24; i++) { const t = i / 24, y = -132 + t * 107, on = Math.sin(t * Math.PI * 2 * 4) * 1.5 * (t > 0.06 && t < 0.93 ? 1 : 0); dedos.push([y, -284 + t * 12 - on * 0.4, -246 + t * 16 + on - Math.pow(1 - t, 3) * -4, 31 - Math.abs(t - 0.5) * 5, 2.3]); }
g.part('Empunhadura', g.post(dedos, { cap: [4, 1.4], steps: 2 }), g.furniture(undefined, 1));
g.part('Parafuso da empunhadura', g.turn([[-135, 4], [-132, 5.4], [-130, 5.4]], { seg: 32 }).rotate(0, 0, 90).move(-267, 0, 0), M);
// armação com o guarda-mato
let ar = g.plate(shape([[-404, -29], [-404, -36], [-410, -41], [-444, -43], [-500, -44], [-540, -46], [-566, -44], [-600, -48], [-650, -52], [-652, -38], [-640, -28]]).round(2), 31, { b: 2, seg: 3 });
ar = ar.union(g.strip([[-426, -40], [-430, -56], [-440, -68], [-458, -73], [-484, -72], [-496, -66], [-504, -54]], 3.8, 17, { smooth: 7, b: 1.2 }));
g.part('Armação', ar.subtract(g.box(-478, -444, -50, -36, 8)).bevel({ width: 0.4, segments: 2, angle: 46 }), M);
const punho = [];
for (let i = 0; i <= 22; i++) { const t = i / 22, y = -140 + t * 98, on = Math.sin(t * Math.PI * 2 * 3.6 + 0.6) * 1.4 * (t > 0.08 && t < 0.82 ? 1 : 0); punho.push([y, -567 + t * 26 - Math.pow(Math.max(0, t - 0.82) * 5.5, 2) * 9, -524 + t * 26 + on, 32 - Math.abs(t - 0.5) * 4, 2.4]); }
g.part('Punho', g.post(punho, { cap: [4, 1.4], steps: 2 }), g.furniture(undefined, 1));
g.part('Seletor e trava', g.both((s) => join([g.turn([[0, 5], [3, 5.4], [4, 4.4]], { seg: 32 }).rotate(0, s > 0 ? -90 : 90, 0).move(-520, -36, s * 14.6), g.plate([[-518, -33], [-498, -33.6], [-496, -36], [-498, -38.4], [-518, -39]], 3.4, { r: 1.4, b: 0.8, z: s * 17.6 }), g.pin(-560, -36, 5, 2.4, { b: 0.6 }).move(0, 0, s * 16)])), M);
g.part('Gatilho', g.trigger(-464, -42, { h: 27, w: 9, curve: 7, d: 7 }), M);
g.part('Pinos', [g.pin(-450, -36, 2.2, 32), g.pin(-486, -37, 2.2, 32), g.pin(-540, -37, 2.2, 32), g.pin(-590, -38, 2.4, 32)], aco);
// tambor de 50 tiros: o eixo é paralelo ao cano, por isso o disco aparece de frente
const tb = g.turn([[-420, 70], [-418, 75], [-415, 77], [-365, 77], [-362, 75], [-360, 70]], { y: -98, seg: 96 });
const aro = (r1, r2, h) => g.turn([[0, r1], [h, r1 - 1], [h, r2 + 1], [0, r2]], { seg: 96 });
g.part('Tambor', [tb, aro(67, 58, 1.4).move(-360.2, -98, 0), aro(45, 24, 1.4).move(-360.2, -98, 0), aro(67, 58, 1.4).rotate(0, 180, 0).move(-419.8, -98, 0), aro(45, 24, 1.4).rotate(0, 180, 0).move(-419.8, -98, 0), g.plate([[-364, -20], [-364, -36], [-416, -36], [-416, -20]], 31, { r: 2, b: 1.2 }), g.both((s) => g.box(-412, -368, -31, -26, 5, { z: s * 16, r: 1 }))], M);
g.part('Chave do tambor', [g.turn([[-361, 13], [-358, 14], [-355, 14], [-354, 12]], { y: -98, seg: 56 }), g.box(-355, -351.6, -118, -80, 8, { r: 1.4 }), g.turn([[-354, 3.4], [-350, 3.4], [-349, 2.4]], { y: -98, seg: 24 })], aco);
// coronha removível de nogueira
g.part('Encaixe da coronha', [g.plate([[-634, -30], [-650, -31], [-664, -38], [-664, -54], [-652, -56], [-634, -50]], 25, { r: 2, b: 1.6 }), g.screw(-646, -42, 12.6, 4, 'slot', 30)], M);
g.part('Coronha', g.body([[-850, -74, -164, 42, 2.5, 2.3], [-846, -73, -166, 43, 2.5, 2.3], [-800, -62, -146, 41, 2.5, 2.3], [-740, -48, -112, 38, 2.5, 2.3], [-690, -38, -82, 35, 2.5, 2.3], [-666, -34, -66, 33, 2.6, 2.4], [-656, -33, -60, 32, 2.8, 2.6]], { cap: [1, 1], steps: 6 }), g.furniture());
g.part('Soleira', [g.plate([[-849, -72], [-854, -72], [-858, -86], [-858, -150], [-855, -166], [-849, -166]], 42, { r: 3, b: 2.4, seg: 3 }), g.plate([[-854, -71], [-846, -70.4], [-826, -66.6], [-826, -69.6], [-850, -75]], 17, { r: 1.4, b: 0.6 }), ...[-88, -150].map((y) => g.turn([[0, 4.4], [1.2, 3.6]], { seg: 28 }).rotate(0, 180, 0).move(-857.6, y, 0))], M);
g.part('Zarelho', g.wire([[-780, -134, 13], [-780, -146, 16], [-782, -152, 10], [-782, -152, -10], [-780, -146, -16], [-780, -134, -13]], 1.8), M);
