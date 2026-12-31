// Facão de mato, lâmina larga de 18 polegadas e cabo de madeira com rebites. 605 mm de comprimento. Milímetros, x = 0 na frente do cabo, ponta em +X, fio para baixo.
const g = gun('Facão', { finish: 'Inox', stock: 'Nogueira', wear: 0.55 });
const lam = g.steel('#9ba0a3', 0.3), W = g.furniture(), lat = g.brass();

/* ---------- lâmina larga, mais pesada na ponta ---------- */
let lamina = g.blade([[-4, 18, -18, 2.6, 0.12], [6, 19, -21, 2.6, 0.12], [60, 20, -25, 2.5, 0.13], [200, 21, -30, 2.4, 0.13], [320, 22, -35, 2.3, 0.14], [390, 21, -38, 2.2, 0.15], [425, 16, -37, 2, 0.16], [446, 6, -30, 1.8, 0.2], [456, -6, -18, 1.2, 0.3], [458, -11, -13, 0.6, 0.5]], { steps: 8, fio: 0.2 });
g.part('Lâmina', lamina, g.brand(lam, 96, 4, -1.32, 86, { look: 'placa', model: 'FACÃO 18"', serial: 'FB-26-083' }));
const perfil = smooth2([[-2, 17], [-20, 16.6], [-60, 14], [-100, 15.6], [-128, 20], [-143, 17], [-148, 4], [-146, -14], [-140, -28], [-130, -31], [-122, -25], [-112, -19], [-84, -16.6], [-50, -18.6], [-24, -18], [-2, -20.6]], 6, true);
g.part('Espiga', g.plate(shape(perfil).offset(-1.2), 2.6, { b: 0.3 }), lam);

/* ---------- talas, rebites e cordão ---------- */
const tl = (s) => g.plate(shape(perfil), 11, { b: 4.6, seg: 6, z: s * 6.9 }).subtract(g.box(-160, 10, -40, 40, 2.7), g.pin(-134, -14, 3.6, 50));
g.part('Tala direita', tl(1), W); g.part('Tala esquerda', tl(-1), W);
g.part('Rebites', [[-20, -1], [-62, -1.6], [-104, -1.6]].flatMap(([x, y]) => [1, -1].map((s) => g.turn([[0, 4.6], [0.8, 4.6], [1.3, 3.8], [1.4, 0]], { seg: 40 }).rotate(0, -90 * s, 0).move(x, y, s * 11.6))).concat([[-20, -1], [-62, -1.6], [-104, -1.6]].map(([x, y]) => g.pin(x, y, 3, 23))), lat);
g.part('Ilhós', g.turn([[-12.8, 4.6], [-12.2, 5.2], [12.2, 5.2], [12.8, 4.6]], { seg: 40, bore: 3 }).rotate(0, 90, 0).move(-134, -14, 0), lat);
g.part('Fiel', [g.wire(smooth2([[-134, -14], [-150, -24], [-176, -48], [-190, -84], [-176, -112], [-156, -104], [-150, -72], [-144, -40], [-134, -14]], 8).map(([x, y], i, L) => [x, y, Math.sin((i / (L.length - 1)) * Math.PI * 2) * 7]), 1.9, { seg: 14 }), g.turn([[-7, 3.4], [-5, 4.6], [5, 4.6], [7, 3.4]], { seg: 24 }).rotate(0, 0, 60).move(-149, -30, 0)], mat('fabric', { color: '#6e5a3a', rough: 0.95 }).name('Cordão'));

/* ---------- partes móveis ---------- */
g.meleeRig({
  lamina: ['Lâmina', 'Espiga'], punho: ['Ilhós'], mao: [-70, -2], ponta: [458, -12], jeito: 'espada',
  eixos: [['eixo_tala_direita', -70, 0, 7, ['Tala direita']], ['eixo_tala_esquerda', -70, 0, -7, ['Tala esquerda']], ['eixo_rebites', -62, 0, 0, ['Rebites']], ['eixo_fiel', -134, -14, 0, ['Fiel']]],
  desmonta: [['eixo_rebites', { z: 70 }], ['eixo_tala_direita', { z: 36 }], ['eixo_tala_esquerda', { z: -36 }]],
});
g.anim('Balançar o fiel', { seconds: 1.6 }, { eixo_fiel: [[0, { rz: 0 }], [0.3, { rz: 22 }], [0.7, { rz: -18 }], [1.05, { rz: 9 }], [1.35, { rz: -4 }], [1.6, { rz: 0 }]] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ Espiga: -0.1 });
