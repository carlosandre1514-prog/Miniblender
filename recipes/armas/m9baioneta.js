// M9, baioneta de combate com serra nas costas e furo para virar alicate de arame na bainha. 305 mm de comprimento, lâmina de 178 mm. Milímetros, x = 0 na guarda, ponta em +X, fio para baixo.
const g = gun('Baioneta M9', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.4 });
const M = g.metal(), P = g.furniture(), lam = g.steel('#6d7175', 0.34), fio = g.steel('#b9bdc0', 0.2), esc = g.steel('#4c4f52', 0.42);

/* ---------- lâmina com contrafio, canal e serra ---------- */
let lamina = g.blade([[-6, 13, -13, 5.8, 0.5], [0, 16, -16, 5.8, 0.5], [8, 17, -18, 5.8, 0.42], [100, 17, -18, 5.8, 0.42], [128, 15, -17.8, 5.6, 0.42], [150, 7, -15.6, 4.8, 0.44], [166, 0.6, -10.4, 3.4, 0.46], [178, -4.4, -4.9, 0.7, 0.5]], { canal: { x0: 14, x1: 118, at: 0.68, h: 2.6, d: 1.1 }, contrafio: 126, steps: 8 });
lamina = lamina.subtract(...Array.from({ length: 13 }, (_, i) => g.plate([[22 + i * 6, 18], [24.2 + i * 6, 12.6], [28 + i * 6, 18]], 10, { b: 0 })), g.pin(133, 1, 4.2, 20).intersect(g.box(120, 146, -6, 8, 20)));
g.part('Lâmina', lamina, g.brand(lam, 62, -3.6, -2.95, 46, { look: 'linha', model: 'M9', serial: 'FB-26-080' }));
g.part('Espiga', [g.turn([[-122, 3.4], [-6, 3.4]], { seg: 32 }), g.box(-22, -2, -9, 9, 5, { r: 1 })], esc);

/* ---------- guarda com argola do cano, cabo recartilhado e pomo com trava ---------- */
g.part('Guarda', [g.plate(shape([[-8, -20], [-1, -21], [1, -18], [1, 18], [0, 40], [-4, 46], [-9, 42], [-9, 20]]).round(2), 22, { b: 1.8, seg: 4 }).subtract(g.turn([[-20, 11.2], [20, 11.2]], { y: 32, seg: 64 }), g.box(-12, 6, 24, 40, 40).subtract(g.turn([[-20, 15.4], [20, 15.4]], { y: 32, seg: 64 }))), g.turn([[-9.4, 14.6], [-8.4, 15.6], [0.4, 15.6], [1.4, 14.6]], { y: 32, seg: 72, bore: 11.2 })], M);
g.part('Cabo', g.turn([[-112, 14], [-110.6, 15.4], [-98, 16], [-70, 15], [-44, 15.4], [-20, 16.2], [-11, 16.2], [-9.4, 15]], { seg: 96 }), g.grip(g.knurl(P, -104, -16, 16, { pitch: 2.4 }), 'lines', [[-104, 12], [-16, 12], [-16, -12], [-104, -12]], { pitch: 5, depth: 0.5, angle: 0 }));
g.part('Anéis do cabo', Array.from({ length: 6 }, (_, i) => g.turn([[-100 + i * 15, 15.4], [-99 + i * 15, 16.8], [-97 + i * 15, 16.8], [-96 + i * 15, 15.4]], { seg: 88, bore: 13 })), P);
g.part('Pomo', [g.plate(shape([[-124, -14], [-127, -10], [-127, 12], [-124, 17], [-114, 18], [-111, 14], [-111, -14], [-114, -16]]).round(2), 26, { b: 2.2, seg: 4 }).subtract(g.box(-130, -118, -4, 20, 9.4), g.box(-125, -119, 2, 20, 13)), g.turn([[-128.6, 5], [-127.6, 6], [-126, 6]], { y: -8, seg: 40 })], M);
g.part('Trava do pomo', g.both((s) => g.plate([[-122, 2], [-124, 10], [-118, 14], [-113, 10], [-113, 2]], 2.6, { r: 1.4, b: 0.7, z: s * 13.6 })), esc);

/* ---------- bainha de polímero com alicate de arame, lixa e presilha ---------- */
const B = -78, bx = (st) => g.body(st.map(([x, t, b, w]) => [x, t + B, b + B, w, 3.4, 3.4]), { steps: 6, seg: 96, cap: [1, 1.4] });
g.part('Bainha', bx([[2, 21, -22, 17], [8, 22, -23, 18], [120, 22, -23, 17], [150, 20, -22, 15], [176, 12, -18, 12], [188, 8, -14, 10]]).subtract(g.box(0, 180, B - 18.6, B + 17.6, 6.6)), g.grip(P, 'bars', [[26, B + 14], [110, B + 14], [110, B - 14], [26, B - 14]], { pitch: 6, depth: 0.7, side: 1 }));
g.part('Boca da bainha', bx([[-2, 23.4, -24.4, 20], [0, 24, -25, 21], [13, 24, -25, 21], [15, 23.4, -24.4, 20]]).subtract(g.box(-10, 30, B - 18.6, B + 17.6, 6.6)), M);
g.part('Alicate da bainha', [g.plate([[176, B + 9], [196, B + 10], [206, B + 4], [208, B - 4], [200, B - 6], [190, B - 14], [176, B - 14]], 5, { r: 2, b: 1 }), g.pin(196, B + 1, 3.2, 9, { b: 0.7 })], esc);
g.part('Presilha da bainha', [g.plate(shape([[-46, B + 12], [-46, B + 40], [20, B + 40], [20, B + 12]]).round(5), 4, { b: 1, z: -9 }).subtract(g.box(-40, 8, B + 18, B + 34, 12, { z: -9, r: 2 })), g.box(-4, 24, B - 16, B + 18, 5, { z: -11, r: 1.6 }), g.both((s) => g.box(-60, -44, B + s * 9 - 6, B + s * 9 + 6, 5, { z: -9, r: 2 })).move(0, 26, 0)], mat('fabric', { color: '#30342a', rough: 0.95 }).name('Cadarço'));
g.part('Pedra de afiar', g.box(34, 104, B - 9, B + 9, 1.6, { z: -9.4, r: 0.6 }), mat({ color: '#8d8a83', rough: 0.95 }).name('Pedra'));

/* ---------- partes móveis ---------- */
g.meleeRig({
  lamina: ['Lâmina', 'Espiga'], punho: ['Cabo', 'Anéis do cabo'], mao: [-62, 0], ponta: [178, -4.6], jeito: 'faca',
  bainha: { n: ['Bainha', 'Boca da bainha', 'Alicate da bainha', 'Presilha da bainha', 'Pedra de afiar'], veste: { y: 78 }, curso: 200 },
  eixos: [['eixo_trava', -118, 4, 0, ['Trava do pomo']], ['eixo_pomo', -112, 0, 0, ['Pomo', 'eixo_trava']], ['eixo_guarda', 0, 0, 0, ['Guarda']]],
  desmonta: [['eixo_pomo', { x: -70 }], ['eixo_punho', { x: -40 }], ['eixo_guarda', { x: -26 }], ['eixo_lamina', { x: 90 }]],
});
g.anim('Apertar a trava', { seconds: 0.9, cues: [[0.2, 'clique']] }, { eixo_trava: [[0, { rz: 0 }], [0.2, { rz: -14 }], [0.5, { rz: -14 }], [0.7, { rz: 0 }]] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Boca da bainha': 0.1 });
