// Espada longa medieval de dois fios, com guarda em cruz, cabo de couro para as duas mãos e pomo de roda. Lâmina de 870 mm, 1150 mm ao todo. Milímetros, x = 0 na guarda, ponta em +X.
const g = gun('Espada Longa', { finish: 'Inox', stock: 'Preto', wear: 0.45 });
const lam = g.steel('#a7abae', 0.22), aco = g.steel('#8d9194', 0.28), couro = mat('worn_leather', { color: '#3a2114' }).name('Couro do cabo'), lat = g.metal('Bronze', 0.35);

/* ---------- lâmina de dois fios com canal até a metade ---------- */
g.part('Lâmina', g.blade([[-6, 25, -25, 5.4, 0.5], [20, 25.4, -25.4, 5.4, 0.54], [300, 22.4, -22.4, 4.9, 0.6], [600, 17.6, -17.6, 4.2, 0.72], [760, 14, -14, 3.8, 0.84], [830, 10, -10, 3.2, 0.9], [858, 5, -5, 2.4, 0.94], [870, 0.6, -0.6, 0.8, 0.95]], { dupla: true, canal: { x0: 4, x1: 540, at: 0.5, h: 5.4, d: 1.3 }, steps: 10, fio: 0.2 }), g.brand(lam, 120, 0, -1.42, 84, { look: 'linha', model: 'ESPADA LONGA', serial: 'FB-26-085' }));
g.part('Espiga', g.body([[-262, 5, -5, 5, 4, 4], [-10, 11, -11, 5, 4, 4]], { linear: true, seg: 40 }), aco);

/* ---------- guarda em cruz com pontas abertas ---------- */
const br = (s) => g.post([[2, -13, -1, 13, 3], [40, -12, -2, 11, 3], [84, -11.4, -2, 10, 3], [100, -13, 0, 12, 3], [110, -16, 3, 14, 3], [114, -15, 2, 12.6, 3]].map(([y, a, b, w, e]) => [y, a, b, w, e]), { cap: [0, 1.4], steps: 8, seg: 64 }).rotate(s > 0 ? 0 : 180, 0, 0);
g.part('Guarda', [br(1), br(-1), g.plate(shape([[-16, -16], [1, -24], [5, -14], [5, 14], [1, 24], [-16, 16]]).round(4), 17, { b: 3, seg: 5 })], aco);
g.part('Medalhão da guarda', g.both((s) => g.turn([[0, 7.4], [1.4, 7.4], [2.4, 5.8], [2.8, 0]], { seg: 48 }).rotate(0, -90 * s, 0).move(-6, 0, s * 8)), lat);

/* ---------- cabo de duas mãos com cordão por baixo do couro ---------- */
const perf = (x) => 11.4 + 3.2 * Math.exp(-(((x + 118) / 26) ** 2)) + 2.4 * Math.exp(-(((x + 20) / 40) ** 2));
const st = Array.from({ length: 117 }, (_, i) => { const x = -248 + i * 2, r = perf(x) + (Math.abs(x + 118) < 7 ? 1.4 : 0) + (x < -124 || x > -112 ? 0.7 * Math.max(0, Math.cos(((x + 118) / 6.6) * Math.PI * 2)) : 0); return [x, r * 1.2, -r * 1.2, r * 1.9, 2.2, 2.2]; });
g.part('Cabo', g.body(st, { linear: true, seg: 80, cap: [0.4, 0.4] }), couro);
g.part('Anéis do cabo', [[-250, 0], [-16.4, 1]].map(([x]) => g.body([[x - 2, 17.2, -17.2, 28, 2.2, 2.2], [x, 18.4, -18.4, 30, 2.2, 2.2], [x + 2, 17.2, -17.2, 28, 2.2, 2.2]], { linear: true, seg: 72 })), lat);
g.part('Costura do cabo', Array.from({ length: 34 }, (_, i) => [-242 + i * 6.6, i]).filter(([x]) => Math.abs(x + 118) > 9).map(([x]) => g.wire([[x, -1.6, perf(x) * 0.95 + 0.4], [x + 1.5, 0, perf(x) * 0.95 + 1], [x + 3, 1.6, perf(x) * 0.95 + 0.4]], 0.5, { seg: 8 })), mat({ color: '#c9b98f', rough: 0.9 }).name('Linha encerada'));

/* ---------- pomo de roda com medalhão ---------- */
g.part('Pomo', [g.turn([[-14, 14], [-12.6, 20], [-8, 25], [-4, 27], [4, 27], [8, 25], [12.6, 20], [14, 14]], { seg: 112 }).rotate(0, 90, 0).move(-276, 0, 0), g.body([[-256, 11, -11, 16, 3, 3], [-250.4, 13, -13, 19, 3, 3]], { linear: true, seg: 48 })], aco);
g.part('Medalhão do pomo', g.both((s) => join(g.turn([[0, 13.6], [1.2, 13.6], [1.8, 12.4]], { seg: 72, bore: 10.4 }).rotate(0, -90 * s, 0).move(-276, 0, s * 13.6), g.plate(star(8, 9.6, 0.5).rotate(22.5), 1.8, { b: 0.6 }).move(-276, 0, s * 14))), lat);
g.part('Rebite do pomo', g.turn([[-305.6, 2], [-304.6, 5], [-302.6, 6], [-301, 6]], { seg: 32 }), aco);

/* ---------- bainha de madeira forrada de couro, com boca e ponteira de bronze ---------- */
const B = -78, bx = (l, o = {}) => g.body(l.map(([x, h, w]) => [x, B + h, B - h, w, 2.5, 2.5]), { steps: 10, seg: 80, cap: [0.6, 0.6], ...o });
g.part('Bainha', bx([[4, 30, 14.6], [300, 27, 14], [600, 22.4, 13], [800, 17.6, 12], [866, 13, 11]]).subtract(g.box(-4, 50, B - 26, B + 26, 6.4)), mat('worn_leather', { color: '#4a2517', wear: 0.35 }).name('Couro da bainha'));
g.part('Boca da bainha', [bx([[-2, 31, 16.6], [0, 32, 18], [46, 31.4, 17.6], [48, 30.4, 16]]).subtract(g.box(-10, 60, B - 26, B + 26, 6.4)), bx([[14, 32.6, 18.8], [16, 33, 19.6], [19, 33, 19.6], [21, 32.6, 18.8]], { linear: true }), g.both((s) => g.wire([[30, B + s * 31, 0], [36, B + s * 40, 0], [44, B + s * 40, 0], [48, B + s * 31, 0]], 1.8))], lat);
g.part('Ponteira da bainha', [bx([[800, 18.4, 13.6], [802, 19, 14.6], [860, 14.6, 13.4], [882, 8, 9.4], [890, 4, 5]]), g.turn([[886, 3], [890, 5.6], [896, 5.6], [900, 3]], { y: B, seg: 40 })], lat);
g.part('Cinta da bainha', [bx([[120, 30.4, 15.6], [121, 31, 17], [139, 30.8, 17], [140, 30, 15.6]], { linear: true }), g.strip([[130, B + 30], [104, B + 38], [60, B + 40], [22, B + 36]], 2.4, 15, { smooth: 8, b: 0.6 }), bx([[20, 33.4, 20], [21, 34.2, 21], [27, 34.2, 21], [28, 33.4, 20]], { linear: true })], mat('worn_leather', { color: '#2b1710' }).name('Correia'));

/* ---------- partes móveis ---------- */
g.meleeRig({
  lamina: ['Lâmina', 'Espiga'], punho: ['Cabo', 'Anéis do cabo', 'Costura do cabo'], mao: [-62, 0], mao2: [-190, 0], ponta: [870, 0], jeito: 'espada',
  bainha: { n: ['Bainha', 'Boca da bainha', 'Ponteira da bainha', 'Cinta da bainha'], veste: { y: 78 }, curso: 900 },
  eixos: [['eixo_pomo', -276, 0, 0, ['Pomo', 'Medalhão do pomo', 'Rebite do pomo']], ['eixo_guarda', -6, 0, 0, ['Guarda', 'Medalhão da guarda']]],
  desmonta: [['eixo_pomo', { x: -120 }], ['eixo_punho', { x: -60 }], ['eixo_guarda', { x: -30 }]],
});
