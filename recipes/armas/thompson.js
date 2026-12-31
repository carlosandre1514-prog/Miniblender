// Thompson M1928A1, submetralhadora .45 com tambor de 50 tiros. 857 mm de comprimento, cano aletado de 267 mm mais o compensador. Milímetros, x = 0 na boca, y = 0 no eixo do cano.
const g = gun('Thompson M1928', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.4 });
const M = g.metal(), aco = g.steel('#8a8d90', 0.28);
// compensador Cutts com rasgos em cima e a massa de mira
let cutts = g.turn([[-54, 11], [-53, 12.4], [-46, 12.4], [-45, 11.4], [-8, 11.4], [-6, 12.2], [-1, 12.2], [0, 11]], { seg: 64 });
cutts = cutts.subtract(g.turn([[-40, 7.4], [-6, 7.4]], { seg: 40 }), g.turn([[-60, 5.9], [4, 5.9]], { seg: 40 }), ...[-14, -21, -28, -35].map((x) => g.box(x - 1.6, x + 1.6, 3, 20, 13)));
g.part('Compensador', cutts.bevel({ width: 0.35, segments: 2, angle: 40 }), M);
g.part('Massa de mira', g.plate([[-53, 11], [-51, 20], [-47.6, 30], [-43.6, 30], [-41, 11]], 3, { r: 0.8, b: 0.5 }), M);
// cano com 29 aletas
const alet = [[-322, 13], [-318, 13]];
for (let i = 0; i < 29; i++) { const x = -316 + i * 4.1, r = 14.4 - i * 0.11, b = 10.8 - i * 0.05; alet.push([x, b], [x + 0.2, r], [x + 1.7, r], [x + 1.9, b]); }
g.part('Cano', g.barrel([[-365, 10.6], [-322, 10.6], ...alet, [-196, 9.6], [-190, 9.3], [-56, 8.4], [-50, 8.4]], 11.43, { crown: false }), M);
// caixa usinada
let cx = g.plate([[-318, 15], [-318, -26], [-322, -29], [-622, -29], [-634, -26], [-636, -12], [-620, 6], [-606, 17], [-596, 20], [-322, 20]], 33, { r: 2, b: 2, seg: 3 });
cx = cx.subtract(g.box(-612, -364, -15, 15, 24.6, { r: 1 }), g.turn([[-370, 10.8], [-300, 10.8]], { seg: 48 }), g.box(-413, -367, -40, -10, 25), g.box(-600, -430, -40, -10, 16), g.plate(shape([[-444, 1], [-444, 24], [-376, 24], [-372, 18], [-372, 1]]).round(2), 22, { b: 0, z: 14 }), g.plate(shape([[-560, 14], [-380, 14], [-380, 26], [-560, 26]]).round(3), 9, { b: 0 }), g.both((s) => g.box(-588, -492, -20, -14, 1.6, { z: s * 16.8, r: 2 })));
g.part('Caixa', cx.bevel({ width: 0.45, segments: 2, angle: 40 }), g.mark(g.mark(g.brand(M, -520, 5, -16.6, 90, { look: 'linha', model: 'M1928A1', cal: '.45 ACP', serial: 'FB-26-053' }), 'FB-26-053', -350, 4, -16.5, 30, { font: 'sans' }), 'CALIBRE .45', -520, 4, 16.5, 46, { font: 'sans' }));
g.part('Ferrolho', [g.box(-520, -366, -13, 13.6, 23.4, { r: 1.6 }).subtract(g.turn([[-370, 6.2], [-360, 6.2]], { seg: 32 }), g.box(-404, -360, -20, -11, 12), g.box(-480, -400, 9, 20, 9)), g.box(-404, -362, 3, 7, 3, { z: 10.8, r: 0.6 })], aco);
g.part('Mola recuperadora', g.spring(-610, -521, 4, 5, 0.7, 14), g.steel('#9a9da0', 0.3));
// alavanca de armar em cima, com o entalhe da mira
g.part('Alavanca de armar', [g.turn([[0, 5], [4, 5], [5, 9.6], [7, 10.8], [13, 10.8], [15, 9.6]], { seg: 56 }).rotate(0, 0, 90).move(-424, 19, 0).subtract(g.box(-440, -410, 28.6, 44, 5)), g.box(-438, -410, 11, 22, 8, { r: 1 })], M);
// alça de mira Lyman
g.part('Alça de mira', [g.plate([[-574, 19], [-576, 23], [-612, 22], [-616, 12], [-606, 16]], 17, { r: 1, b: 0.8 }), g.plate([[-602, 21], [-602, 50], [-598.6, 52], [-598.6, 21]], 17, { r: 1, b: 0.5 }).subtract(g.box(-610, -590, 26, 45, 8.6)), g.box(-603, -597, 27.4, 32.6, 13, { r: 0.6 }).subtract(g.pin(0, 0, 1.5, 20).rotate(0, 90, 0).move(-600, 30, 0)), g.pin(-595, 26, 2.6, 21)], M);
// empunhadura vertical da frente e o suporte
g.part('Suporte da empunhadura', [g.plate([[-318, -15], [-318, -26], [-300, -27], [-214, -23], [-208, -18], [-212, -12]], 15, { r: 1.6, b: 1.2 }), g.plate([[-212, -11], [-206, -9], [-206, -24], [-214, -24]], 24, { r: 1.6, b: 1 }).subtract(g.turn([[-230, 8.8], [-190, 8.8]], { seg: 40 }))], M);
const dedos = [];
for (let i = 0; i <= 24; i++) { const t = i / 24, y = -132 + t * 107, on = Math.sin(t * Math.PI * 2 * 4) * 1.5 * (t > 0.06 && t < 0.93 ? 1 : 0); dedos.push([y, -284 + t * 12 - on * 0.4, -246 + t * 16 + on - Math.pow(1 - t, 3) * -4, 31 - Math.abs(t - 0.5) * 5, 2.3]); }
g.part('Empunhadura', g.post(dedos, { cap: [4, 1.4], steps: 2 }), g.furniture(undefined, 1));
g.part('Parafuso da empunhadura', g.turn([[-135, 4], [-132, 5.4], [-130, 5.4]], { seg: 32 }).rotate(0, 0, 90).move(-267, 0, 0), M);
// armação com o guarda-mato
let ar = g.plate(shape([[-416, -29], [-416, -36], [-420, -41], [-444, -43], [-500, -44], [-540, -46], [-566, -44], [-600, -48], [-650, -52], [-652, -38], [-640, -28]]).round(2), 31, { b: 2, seg: 3 });
ar = ar.union(g.strip([[-426, -40], [-430, -56], [-440, -68], [-458, -73], [-484, -72], [-496, -66], [-504, -54]], 3.8, 17, { smooth: 7, b: 1.2 }));
g.part('Armação', ar.subtract(g.box(-478, -444, -50, -36, 8)).bevel({ width: 0.4, segments: 2, angle: 46 }), M);
const punho = [];
for (let i = 0; i <= 22; i++) { const t = i / 22, y = -140 + t * 98, on = Math.sin(t * Math.PI * 2 * 3.6 + 0.6) * 1.4 * (t > 0.08 && t < 0.82 ? 1 : 0); punho.push([y, -567 + t * 26 - Math.pow(Math.max(0, t - 0.82) * 5.5, 2) * 9, -524 + t * 26 + on, 32 - Math.abs(t - 0.5) * 4, 2.4]); }
g.part('Punho', g.post(punho, { cap: [4, 1.4], steps: 2 }), g.furniture(undefined, 1));
const pe = (x0, x1) => g.both((s) => g.plate([[x0, -33], [x1 + 2, -33.6], [x1, -36], [x1 + 2, -38.4], [x0, -39]].map(([x, y]) => [x, y]), 3.4, { r: 1.4, b: 0.8, z: s * 17.6 }));
g.part('Seletor e trava', [g.both((s) => g.turn([[0, 5], [3, 5.4], [4, 4.4]], { seg: 32 }).rotate(0, s > 0 ? -90 : 90, 0).move(-520, -36, s * 14.6)), g.plate([[-518, -33], [-498, -33.6], [-496, -36], [-498, -38.4], [-518, -39]], 3.4, { r: 1.4, b: 0.8, z: -17.6 })], M);
g.part('Trava', [g.pin(-560, -36, 5, 3.4, { b: 0.6 }).move(0, 0, -16), g.plate([[-560, -33], [-544, -34], [-542, -36], [-544, -38], [-560, -39]], 3, { r: 1.4, b: 0.7, z: -17.8 })], M);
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
g.part('Zarelho', g.wire([[-780, -131, 13], [-780, -146, 16], [-782, -152, 10], [-782, -152, -10], [-780, -146, -16], [-780, -131, -13]], 1.8), M);
const topo = [0, 1].map((i) => g.cartridge('.45 ACP', -407, -20 - i * 9, i ? -5 : 5, 0, 24));
g.part('Estojos no carregador', topo.map((t) => t.shell), g.brass()); g.part('Balas no carregador', topo.map((t) => t.bullet), g.copper());
g.part('Retém do carregador', [g.plate([[-416, -30], [-424, -30], [-432, -40], [-430, -48], [-424, -46], [-418, -40]], 4, { r: 1.4, b: 0.8, z: -17 }), g.pin(-420, -34, 3, 4).move(0, 0, -16)], M);
g.joint('eixo_corda', -357, -98, 0, ['Chave do tambor']); g.joint('eixo_carregador', -390, -98, 0, ['Tambor', 'eixo_corda', 'Estojos no carregador', 'Balas no carregador']);
g.longRig({
  capsula: { cal: '.45 ACP', x: -365.6, at: { x: -20, y: 6, z: 12 } },
  ferrolho: { n: ['Ferrolho', 'Alavanca de armar'], x: -366, curso: 78, com: { eixo_mola: { x: 0 } } },
  gatilho: { n: ['Gatilho'], x: -464, y: -42 }, retem: { n: ['Retém do carregador'], x: -420, y: -34, press: { rz: -14 } }, seletor: { n: ['Trava'], x: -560, y: -36, stops: [{ rz: 160 }, { rz: 0 }] },
  mag: { out: [{ y: -14 }, { y: -90 }, { y: -190, rz: 6 }, { y: -430, rz: 20 }], seat: { y: -4 } }, eixos: [['eixo_mola', -610, 4, 0, ['Mola recuperadora']], ['eixo_rajada', -520, -36, 0, ['Seletor e trava']], ['eixo_coronha', -646, -42, 0, ['Coronha', 'Encaixe da coronha', 'Soleira', 'Zarelho']], ['eixo_mira', -595, 24, 0, ['Alça de mira']]],
  boca: [0, 0], mira: [-600, 30], ejecao: [-408, 10, 17], mao: [-534, -88], mao2: [-262, -76], rate: 700, auto: true, kick: 0.6,
  desmonta: [['eixo_carregador', { y: -240 }], ['eixo_coronha', { x: -160 }], ['eixo_ferrolho', { y: 90, x: 0 }], ['eixo_mola', { y: 70 }]],
});
g.anim('Dar corda no tambor', { seconds: 1.8, cues: [[0.2, 'clique'], [0.6, 'clique'], [1, 'clique'], [1.4, 'clique']] }, { eixo_corda: [[0, { rx: 0 }], [1.6, { rx: 720 }], [1.61, { rx: 0, ease: 'passo' }]] });
