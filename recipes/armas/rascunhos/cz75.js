// Rascunho, pistola 9 mm de aço: 9×19 mm. 206 mm de comprimento, 138 mm de altura, cano de 120 mm. x = 0 na boca.
const g = gun('Rascunho, pistola 9 mm de aço', { finish: 'Oxidado', stock: 'Preto', wear: 0.35 });
const M = g.metal(), aco = g.steel('#7d8184', 0.28);
// ferrolho baixo que corre por dentro da armação
const sec = shape([[-12.6, -9], [12.6, -9], [12.6, 3], [11, 8], [7, 12], [-7, 12], [-11, 8], [-12.6, 3]]).round(1);
let f = g.bar(sec, -186, -2, { b: 0.8 });
f = f.subtract(g.plate([[-104, 0], [-66, 0], [-66, 24], [-104, 24]], 18, { r: 1, b: 0, z: 7 }), g.turn([[-14, 7.4], [4, 7.4]], { seg: 40 }), g.both((s) => g.cuts(13, -182, -156, -8.4, 5.6, s * 12.6, { w: 1, d: 0.8 })), g.both((s) => g.plate([[-46, 2], [4, 2], [4, 14], [-52, 14]], 4, { r: 1, b: 0, z: s * 13.6 })));
g.part('Ferrolho', f.bevel({ width: 0.4, segments: 2, angle: 32 }), g.mark(M, 'FERRABRÁS  CAL. 9x19', -84, -4, -12.6, 48, { font: 'sans' }));
g.part('Cano', [g.barrel([[-60, 7.2], [-1, 7.2], [1.6, 7.2]], 9.01), g.plate([[-103, -6], [-66.6, -6], [-66.6, 11.2], [-103, 11.2]], 17, { r: 0.8, b: 3 })], aco);
g.part('Guia da mola', g.turn([[-8, 4.4], [-3, 4.4], [-2, 3.6]], { y: -10, seg: 28 }), aco);
g.part('Extrator', g.box(-122, -104, -1.6, 2.6, 3, { z: 11.6, r: 0.7 }), aco);
// armação que sobe pelos lados do ferrolho
let a = g.plate(shape([[-4, -5.4], [-3, -18], [-8, -22], [-62, -24], [-68, -29], [-124, -31], [-128, -52], [-147, -113], [-149, -117], [-197, -117], [-200, -112], [-190, -74], [-184, -54], [-186, -40], [-196, -26], [-207, -18], [-208, -14], [-200, -11], [-190, -5.4]]).round(2), 27, { b: 2.2, seg: 3 });
a = a.subtract(g.bar(shape([[-12.9, -9.2], [12.9, -9.2], [12.9, 20], [-12.9, 20]]), -210, 10));
a = a.union(g.plate([[-60, -23], [-61, -40], [-64, -52], [-72, -57], [-106, -56], [-118, -51], [-130, -50], [-128, -28]], 13, { r: 3, b: 2.4, seg: 3 }).subtract(g.plate([[-67, -29], [-67, -40], [-70, -49], [-76, -52], [-104, -51], [-114, -45], [-118, -30]], 40, { r: 5, b: 0 })), g.bar(circle(8.6, 40), -14, -3, { y: -10.4, b: 0.6 }));
a = a.subtract(g.turn([[-16, 5], [4, 5]], { y: -10, seg: 32 }), g.box(-116, -84, -32, -20, 8));
g.part('Armação', a.bevel({ width: 0.4, segments: 2, angle: 46 }), M);
const tala = [[-134, -38], [-150, -36], [-181, -38], [-180, -54], [-186, -74], [-195, -110], [-191, -113], [-155, -113], [-150, -108], [-132, -56]];
g.part('Talas', g.both((s) => g.plate(tala, 7, { r: 3, b: 3.6, seg: 4, z: s * 13.6 })), g.grip(g.furniture(), 'checker', [[-138, -44], [-176, -44], [-180, -72], [-190, -108], [-156, -108]], { pitch: 1.5 }));
g.part('Medalhão', g.both((s) => cylinder(6, 1, { segments: 40, bevel: 0.3 }).rotate(90, 0, 0).move(-164, -60, s * 17)), g.furniture('Preto'));
g.part('Parafusos', g.both((s) => g.screw(-168, -80, s * 16.8, 3.2, 'slot', 60)), aco);
g.part('Trava', [g.plate([[-176, -14], [-164, -13], [-152, -16], [-154, -21], [-170, -20], [-178, -22]], 4, { r: 1.6, b: 1, z: -14.8 }), cylinder(4.4, 30, { segments: 28, bevel: 0.5 }).rotate(90, 0, 0).move(-176, -18, 0)], M);
g.part('Retém do ferrolho', [g.plate([[-142, -13.4], [-110, -13.4], [-98, -15], [-98, -19], [-122, -19], [-142, -20]], 3, { r: 1.4, b: 0.8, z: -14.6 }), g.pin(-102, -17, 3, 28.6)], M);
g.part('Botão do carregador', g.pin(-134, -34, 4.4, 30), g.knurl(M, -142, -126, 2));
g.part('Pinos', [g.pin(-100, -26.4, 2, 27.8), g.pin(-190, -22, 2, 27.6), g.pin(-192, -108, 1.8, 27.6)], aco);
g.part('Cão', g.plate([[-186, -10], [-188, 0], [-193, 6], [-201, 7], [-205, 2.4], [-202, -3], [-197, -7], [-196, -12]], 8, { r: 2.4, b: 1.2 }).subtract(g.pin(-198.6, 1.6, 2, 20)), g.grip(M, 'lines', [[-208, 9], [-199, 9], [-199, -2], [-208, -2]], { pitch: 1.2, border: false }));
g.part('Gatilho', g.trigger(-98, -27, { h: 24, w: 7.6, curve: 7.4, d: 7 }), M);
g.part('Alça de mira', g.plate([[-184, 11.6], [-184, 17], [-180, 17.6], [-172, 14.6], [-172, 11.6]], 18, { r: 0.6, b: 1 }).subtract(g.box(-190, -166, 14.8, 24, 3.2)), M);
g.part('Massa de mira', g.plate([[-22, 11.6], [-17, 16.6], [-12, 16.6], [-8, 11.6]], 3.2, { r: 0.8, b: 0.5 }), M);
g.part('Pontos de mira', [g.pin(0, 0, 1, 0.5).rotate(0, 90, 0).move(-18.4, 15.2, 0), ...[-5, 5].map((z) => g.pin(0, 0, 1, 0.5).rotate(0, 90, 0).move(-184.2, 15.2, z))], mat({ color: '#e8f0d8', rough: 0.5 }));
g.part('Base do carregador', g.plate([[-197, -116.6], [-151, -116.6], [-149, -120], [-151, -122.6], [-196, -122.6], [-199, -119]], 24, { r: 1.2, b: 1.4 }), g.furniture('Preto'));
