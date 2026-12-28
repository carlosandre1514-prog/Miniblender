// Rascunho, pistola de polímero 9 mm: 9×19 mm. 202 mm de comprimento, 138 mm de altura com as miras, cano de 114 mm. x = 0 na boca do ferrolho.
const g = gun('Rascunho, pistola de polímero 9 mm', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.3 });
const aco = g.steel('#6f7376', 0.32);
// ferrolho: bloco de 25,5 mm com as quinas de cima chanfradas
const sec = shape([[-12.7, -12.5], [12.7, -12.5], [12.7, 6.5], [10.6, 10.8], [-10.6, 10.8], [-12.7, 6.5]]);
let f = g.bar(sec, -186, 0, { b: 0.7 });
f = f.subtract(g.plate([[-99, -1.6], [-66, -1.6], [-66, 20], [-97, 20]], 16, { b: 0, z: 9 }), g.turn([[-14, 7.1], [4, 7.1]], { seg: 40 }), g.turn([[-14, 4.6], [4, 4.6]], { y: -8.6, seg: 32 }), g.both((s) => g.cuts(9, -178, -152, -10.4, 5.4, s * 12.7, { w: 1.6, d: 0.7 })), g.both((s) => g.plate([[-3, -13], [1, -13], [1, -8], [-1, -8]], 8, { b: 0, z: s * 14 })));
g.part('Ferrolho', f.bevel({ width: 0.5, segments: 2, angle: 30 }), g.mark(g.mark(g.metal(), '9x19', -82, -6.5, 12.7, 13), 'FB', -40, -2, -12.7, 24, { font: 'sans' }));
g.part('Tampa traseira', g.bar(sec.offset(-0.7), -186.9, -185, { b: 0.4 }), g.furniture('Preto'));
// cano e capa sobre a janela
g.part('Cano', [g.barrel([[-60, 6.9], [-1, 6.9], [1.2, 6.9]], 9.01), g.plate([[-97, -5], [-66.4, -5], [-66.4, 10.4], [-97, 10.4]], 15.4, { r: 0.8, b: 1.6 }).move(0, 0, 3.2)], aco);
g.part('Guia da mola', g.turn([[-3, 4.2], [-0.8, 4.2], [-0.4, 3.6]], { y: -8.6, seg: 28 }).subtract(g.turn([[-3, 2], [3, 2]], { y: -8.6, seg: 20 })), g.furniture('Preto'));
g.part('Extrator', [g.box(-122, -99, -0.4, 4.6, 2.6, { z: 12.1, r: 0.6 })], aco);
// armação de polímero
let a = g.plate([[-2, -12.7], [-2, -24.5], [-6, -27], [-58, -28.5], [-62, -33], [-70, -34], [-128, -34], [-150, -27], [-186, -22.5], [-189, -17], [-186, -12.7]], 27, { r: 1.6, b: 2.4, seg: 3 });
a = a.union(g.post([[-114, -195, -144, 30, 3.2], [-107, -193, -141.6, 30, 3.2], [-86, -185, -133.6, 30, 3], [-64, -177, -126, 30, 3], [-44, -171.4, -119.6, 29.4, 3], [-30, -174, -114, 28.4, 3.4], [-20, -181, -112, 27, 4]], { cap: [2, 0], steps: 6 }), g.plate([[-150, -14], [-187, -14], [-196, -18], [-196, -21.4], [-186, -26], [-177, -36], [-150, -40]], 24, { r: 2.4, b: 5, seg: 4 }));
// guarda-mato de frente reta e trilho
a = a.union(g.plate([[-60, -28], [-62.6, -46], [-63, -55], [-66, -59], [-74, -60], [-106, -58], [-115, -54], [-126, -55], [-126, -30]], 15, { r: 2.4, b: 2.4, seg: 3 }).subtract(g.plate([[-67.6, -33.4], [-69.6, -47], [-71, -53], [-76, -54.8], [-102, -53], [-111, -47.6], [-114, -33.4]], 40, { r: 4.5, b: 0 })));
a = a.subtract(g.box(-34, -29.4, -30, -24.2, 40), g.both((s) => g.box(-52, 2, -20.4, -17.2, 6, { z: s * 14.2 })), g.box(-114, -67.4, -33.4, -20, 9));
g.part('Armação', a.bevel({ width: 0.4, segments: 2, angle: 48 }), g.grip(g.grip(g.furniture(), 'stipple', [[-172, -44], [-122, -44], [-141, -106], [-190, -106]], { pitch: 1.9, depth: 0.4 }), 'bars', [[-190, -40], [-176, -40], [-191, -106], [-200, -106]], { pitch: 3, border: false }));
g.part('Placa do número', g.box(-51, -36, -28.9, -27.4, 6, { r: 0.4 }), aco);
g.part('Pinos', [g.pin(-91.5, -20.5, 2.1, 27.6), g.pin(-83, -16.2, 1.5, 27.6), g.pin(-160, -23.4, 1.5, 25.4)], g.furniture('Preto'));
g.part('Trava de desmontagem', g.both((s) => g.box(-72.5, -66, -18.6, -14.4, 2.2, { z: s * 13.7, r: 0.5 })), aco);
g.part('Retém do ferrolho', g.plate([[-112, -13.6], [-93, -13.6], [-93, -17], [-104, -18.6], [-112, -17.6]], 2, { r: 0.8, b: 0.5, z: -14.4 }), aco);
g.part('Botão do carregador', [g.plate([[-129, -37], [-120.6, -35.6], [-122.4, -45.6], [-130, -46.4]], 31, { r: 1.4, b: 1 })], g.grip(g.furniture('Preto'), 'lines', [[-131, -36], [-120, -35], [-122, -47], [-131, -47]], { pitch: 1.4, border: false }));
// gatilho com a trava no meio
g.part('Gatilho', g.trigger(-93, -31, { h: 23, w: 7.6, curve: 5.5, d: 7.5, lean: -4 }), g.furniture('Preto'));
g.part('Trava do gatilho', g.trigger(-92.2, -36, { h: 15, w: 2.4, curve: 4, d: 4, lean: -4 }), g.furniture('Preto'));
// alça em U e massa com ponto branco
g.part('Alça de mira', g.plate([[-184, 10.6], [-184, 16.4], [-181.4, 17], [-172, 13.4], [-172, 10.6]], 20, { r: 0.5, b: 1.4 }).subtract(g.box(-190, -165, 13.6, 20, 3.8)), g.metal('Fosfatizado'));
g.part('Massa de mira', g.plate([[-18.4, 10.6], [-17.8, 16.2], [-14.6, 16.2], [-12, 10.6]], 4, { r: 0.4, b: 0.4 }), g.metal('Fosfatizado'));
g.part('Pontos de mira', [g.pin(0, 0, 1.15, 0.5).rotate(0, 90, 0).move(-18.5, 14.3, 0), g.strip([[-3, 2.6], [-3, -1], [3, -1], [3, 2.6]], 0.9, 0.5, { smooth: 0 }).rotate(0, 90, 0).move(-184.2, 14, 0)], mat({ color: '#f1f0ea', rough: 0.5 }));
g.part('Base do carregador', g.plate([[-197, -113.6], [-142, -113.6], [-140.4, -118], [-142, -121.4], [-195, -121.4], [-199, -118]], 31, { r: 1.4, b: 2 }), g.furniture('Preto'));
