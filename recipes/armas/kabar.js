// KA-BAR, faca de combate de cabo de couro em rodelas. 301 mm de comprimento, lâmina de 178 mm. Milímetros, x = 0 na guarda, ponta em +X, fio para baixo.
const g = gun('KA-BAR', { finish: 'Fosfatizado', stock: 'Nogueira', wear: 0.42 });
const M = g.metal(), lam = g.steel('#53575b', 0.36), couro = mat('worn_leather', { color: '#5a3419' }).name('Couro do cabo'), costura = mat({ color: '#d8c79c', rough: 0.9 }).name('Linha encerada');

/* ---------- lâmina bowie com canal ---------- */
g.part('Lâmina', g.blade([[-4, 12, -12, 4.2, 0.5], [2, 14.6, -14.6, 4.2, 0.5], [8, 15.2, -15.4, 4.2, 0.46], [104, 15.2, -15.6, 4.2, 0.46], [122, 13, -15.6, 4.2, 0.46], [138, 6.6, -14.8, 4, 0.48], [154, 1.8, -12, 3.2, 0.5], [168, -1.6, -7.4, 2, 0.5], [178, -3.6, -3.9, 0.5, 0.5]], { canal: { x0: 6, x1: 112, at: 0.76, h: 2.5, d: 1 }, contrafio: 120, steps: 8 }), g.brand(lam, 36, -2, -2.12, 40, { look: 'linha', model: 'KA-BAR', serial: 'FB-26-082' }));
g.part('Espiga', g.box(-118, 0, -4.4, 4.4, 4, { r: 0.6 }), M);

/* ---------- guarda, rodelas de couro e pomo ---------- */
g.part('Guarda', g.body([[-5, 21, -24, 12, 2.6, 2.6], [-4, 22.6, -25.6, 13.4, 2.6, 2.6], [-1.4, 22.6, -25.6, 13.4, 2.6, 2.6], [-0.4, 21.4, -24.4, 12.4, 2.6, 2.6]], { linear: true, seg: 88 }), M);
const raio = (x) => 13.2 + 1.7 * Math.sin((Math.PI * (x + 5)) / -108) ** 2, meias = [];
for (let i = 0; i < 24; i++) { const a = -9.7 - (i + 1) * 3.9875, r = raio(a), sulco = [3, 8, 14, 20].includes(i) ? 0.8 : 0; meias.push([a, r * 1.17 - sulco, r - sulco]); }
g.part('Cabo', meias.map(([x, ry, rz]) => g.bar(ellipse(rz, ry, 2, 56), x, x + 3.97, { b: 0.32, seg: 3 })), couro);
g.part('Espaçadores', [[-5.4, 0.98], [-7.6, 1], [-105.5, 1], [-107.6, 0.98]].map(([x, k]) => g.bar(ellipse(13 * k, 15.4 * k, 2, 56), x - 2.05, x + 0.1, { b: 0.3 })), g.furniture('Baquelite'));
g.part('Pomo', [g.body([[-122.6, 14.6, -14.6, 23, 2.8, 2.8], [-121.6, 16, -16, 25, 2.8, 2.8], [-111, 16, -16, 25, 2.8, 2.8], [-109.7, 14.8, -14.8, 23.6, 2.8, 2.8]], { linear: true, seg: 88 }), g.turn([[-124, 3], [-123.4, 3.8], [-122, 3.8]], { seg: 32 })], M);
g.part('Pino do pomo', g.pin(-116, 0, 2, 25.8, { b: 0.4 }), g.steel('#8e9295', 0.3));

/* ---------- bainha de couro costurada ---------- */
const B = -66, cb = shape(smooth2([[-2, B + 21], [60, B + 20], [120, B + 19], [160, B + 11], [186, B - 2], [188, B - 8], [170, B - 15], [120, B - 21], [60, B - 22], [-2, B - 22]], 5, true)), pele = mat('worn_leather', { color: '#6b3f1e', wear: 0.4 }).name('Couro da bainha');
g.part('Bainha', g.plate(cb, 12, { b: 2.4, seg: 4 }).subtract(g.plate(cb.offset(-4.2), 5, { b: 0.5 }), g.box(-20, 4, B - 17, B + 16.4, 5)), pele);
g.part('Passador da bainha', g.plate(shape([[2, B + 14], [-20, B + 13], [-96, B + 12], [-104, B + 7], [-104, B - 7], [-96, B - 12], [-20, B - 13], [2, B - 14]]).round(4), 4, { b: 1.2, z: -8 }).subtract(g.box(-94, -36, B - 2.4, B + 2.4, 20, { z: -8, r: 2 })), pele);
const volta = cb.offset(-2.2).outer, pontos = []; for (let i = 0, d = 0; i < volta.length; i++) { const a = volta[i], b = volta[(i + 1) % volta.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (a[0] < 6) continue; d += L; if (d > 5.2) { pontos.push([a[0], a[1], (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI]); d = 0; } }
g.part('Costura', pontos.flatMap(([x, y, a]) => [1, -1].map((s) => g.box(-1.7, 1.7, -0.45, 0.45, 0.9, { r: 0.3 }).rotate(0, 0, a).move(x, y, s * 6))), costura);
g.part('Presilha do cabo', [g.bar(ellipse(18.4, 20.6, 2, 56).subtract(ellipse(16.4, 18.6, 2, 56)), -34, -20, { b: 0.6 }).move(0, B, 6), g.turn([[0, 5], [1.4, 5], [2.6, 3.6]], { seg: 40 }).rotate(0, -90, 0).move(-27, B, 24)], pele);

/* ---------- partes móveis ---------- */
g.meleeRig({
  lamina: ['Lâmina', 'Espiga'], punho: ['Cabo', 'Espaçadores'], mao: [-58, 0], ponta: [178, -3.7], jeito: 'faca',
  bainha: { n: ['Bainha', 'Passador da bainha', 'Costura', 'Presilha do cabo'], veste: { y: 66 }, curso: 200 },
  eixos: [['eixo_pino', -116, 0, 0, ['Pino do pomo']], ['eixo_pomo', -110, 0, 0, ['Pomo']], ['eixo_guarda', 0, 0, 0, ['Guarda']]],
  desmonta: [['eixo_pino', { z: 40 }], ['eixo_pomo', { x: -70 }], ['eixo_punho', { x: -40 }], ['eixo_guarda', { x: -20 }]],
});
