// Rascunho, pistola .45 de polímero: .45 ACP. 200 mm de comprimento, 141 mm de altura, cano de 112 mm. x = 0 na boca.
const g = gun('Rascunho, pistola .45 de polímero', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.3 });
const M = g.metal(), aco = g.steel('#6d7174', 0.32), P = g.furniture();
const sec = shape([[-14.6, -13], [14.6, -13], [14.6, 4], [11, 12.4], [-11, 12.4], [-14.6, 4]]);
let f = g.bar(sec, -184, 0, { b: 0.8 });
f = f.subtract(g.plate([[-104, -1], [-66, -1], [-66, 24], [-104, 24]], 20, { r: 1, b: 0, z: 8 }), g.turn([[-14, 8], [4, 8]], { seg: 40 }), g.turn([[-14, 5.4], [4, 5.4]], { y: -9.4, seg: 32 }), g.both((s) => g.cuts(9, -180, -156, -12.2, 6, s * 14.6, { w: 1.5, d: 0.9 })), g.plate([[-6, -14], [2, -14], [2, -6]], 60, { b: 0 }));
f = f.subtract(g.both((s) => g.plate([[-40, 6], [2, 6], [2, 14], [-46, 14]], 4, { b: 0, z: s * 15.2 })));
g.part('Ferrolho', f.bevel({ width: 0.5, segments: 2, angle: 28 }), g.mark(M, 'FERRABRÁS  .45', -44, -5, -14.6, 34, { font: 'sans' }));
g.part('Cano', [g.barrel([[-60, 7.8], [-1, 7.8], [1, 7.8]], 11.43), g.plate([[-103, -6], [-66.6, -6], [-66.6, 11.8], [-103, 11.8]], 20, { r: 0.8, b: 2 })], aco);
g.part('Anel de vedação', g.turn([[-3, 8.2], [-2.4, 8.4], [-1, 8.4], [-0.4, 8]], { bore: 7.6, seg: 40 }), g.rubber('#6a2418'));
g.part('Guia da mola', g.turn([[-6, 5], [-1.4, 5], [-0.4, 4.2]], { y: -9.4, seg: 28 }), g.furniture('Preto'));
g.part('Extrator', g.box(-122, -104, -2, 3, 3, { z: 13.6, r: 0.8 }), aco);
let a = g.plate([[-3, -13.4], [-3, -26], [-8, -30], [-62, -32], [-66, -36], [-126, -38], [-150, -36], [-186, -28], [-198, -20], [-198, -16], [-186, -13.4]], 29, { r: 1.8, b: 2.6, seg: 3 });
a = a.union(g.post([[-121, -200, -148, 32, 3.4], [-114, -198, -146, 32, 3.2], [-90, -191, -138, 32, 3], [-66, -184, -131, 32, 3], [-46, -181, -126, 31, 3], [-32, -186, -122, 30, 3.6], [-22, -192, -120, 28, 4]], { cap: [2, 0], steps: 7 }));
a = a.union(g.plate([[-60, -31], [-64, -46], [-64, -58], [-69, -62], [-108, -61], [-118, -56], [-130, -56], [-130, -34]], 16, { r: 2.4, b: 2.6, seg: 3 }).subtract(g.plate([[-69, -37], [-72, -49], [-73, -55], [-78, -57], [-104, -56], [-114, -50], [-118, -37]], 40, { r: 5, b: 0 })));
// trilho próprio com ranhuras compridas
a = a.subtract(g.both((s) => g.box(-54, 2, -24, -20, 6, { z: s * 15.6 })), g.box(-26, -20, -34, -27.6, 40), g.box(-118, -74, -38, -24, 9));
g.part('Armação', a.bevel({ width: 0.4, segments: 2, angle: 48 }), g.grip(g.grip(P, 'stipple', [[-178, -50], [-133, -50], [-150, -114], [-193, -114]], { pitch: 1.6, depth: 0.4 }), 'bars', [[-133, -60], [-126, -60], [-142, -114], [-150, -114]], { pitch: 2.4, border: false }));
g.part('Alavanca de controle', [g.plate([[-150, -15.6], [-172, -14.6], [-178, -19], [-172, -24], [-152, -21.6]], 5, { r: 2, b: 1.4, z: -16 }), cylinder(5.4, 34, { segments: 28, bevel: 0.6 }).rotate(90, 0, 0).move(-172, -19.4, 0)], g.furniture('Preto'));
g.part('Retém do ferrolho', g.plate([[-144, -15], [-94, -15], [-90, -19], [-96, -22], [-124, -20.4], [-144, -21.4]], 3, { r: 1.6, b: 0.8, z: -15.4 }), M);
g.part('Retém do carregador', g.both((s) => g.plate([[-122, -45], [-134, -44], [-137, -50], [-124, -51]], 4, { r: 1.4, b: 1, z: s * 15 })), g.furniture('Preto'));
g.part('Pinos', [g.pin(-84, -18, 3, 30.4), g.pin(-100, -31, 2.2, 29.6), g.pin(-190, -104, 2, 31)], aco);
g.part('Cão', g.plate([[-184, -14], [-186, -3], [-192, 4], [-200, 5.4], [-203, 1.6], [-198, -2], [-194, -8], [-194, -15]], 8, { r: 1.8, b: 1.2 }), g.grip(M, 'lines', [[-206, 8], [-193, 8], [-193, -2], [-206, -2]], { pitch: 1.3, border: false }));
g.part('Gatilho', g.trigger(-99, -35, { h: 23, w: 8, curve: 6.5, d: 7.4 }), g.furniture('Preto'));
g.part('Alça de mira', g.plate([[-180, 12], [-180, 18], [-177, 19], [-166, 15], [-166, 12]], 22, { r: 0.6, b: 1 }).subtract(g.box(-186, -160, 15.6, 24, 3.6)), M);
g.part('Massa de mira', g.plate([[-20, 12], [-17, 18], [-13, 18], [-10, 12]], 3.8, { r: 0.6, b: 0.5 }), M);
g.part('Pontos de mira', [g.pin(0, 0, 1.1, 0.5).rotate(0, 90, 0).move(-18.2, 16.2, 0), ...[-6, 6].map((z) => g.pin(0, 0, 1.1, 0.5).rotate(0, 90, 0).move(-180.3, 15.8, z))], mat({ color: '#f1f0ea', rough: 0.5 }));
g.part('Base do carregador', g.plate([[-201, -120.6], [-146, -120.6], [-143, -125], [-146, -128], [-198, -128], [-202, -124]], 32, { r: 1.6, b: 2 }), g.furniture('Preto'));
