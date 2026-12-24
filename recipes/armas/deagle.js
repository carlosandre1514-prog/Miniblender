// Desert Eagle Mark XIX (1989), .50 AE. 270 mm de comprimento, 159 mm de altura, cano de 152 mm com trilho Picatinny. x = 0 na boca.
const g = gun('Desert Eagle', { finish: 'Niquelado', stock: 'Preto', wear: 0.2 });
const M = g.metal(), aco = g.steel('#6b6f72', 0.3);
// cano: bloco facetado em trapézio com o trilho em cima
const sc = shape([[-13, -15], [13, -15], [15.4, -8], [15.4, 1], [10, 13.4], [-10, 13.4], [-15.4, 1], [-15.4, -8]]);
let c = g.bar(sc, -152, 0, { b: 0.8 }).subtract(g.turn([[-60, 6.35], [4, 6.35]], { seg: 40 }), g.turn([[-3, 6.35], [-1.4, 7.6], [2, 9]], { seg: 40 }), g.turn([[-60, 2.4], [-30, 2.4]], { y: -9 }));
c = c.subtract(g.both((s) => g.plate([[-146, -9.4], [-6, -9.4], [-6, -6.6], [-146, -6.6]], 2, { r: 1.2, b: 0, z: s * 15.6 })));
g.part('Cano', c.bevel({ width: 0.5, segments: 2, angle: 28 }), g.mark(g.mark(M, 'DESERT EAGLE .50 AE', -74, -2.4, -15.4, 62, { font: 'sans' }), '.50 AE', -30, -2.4, 15.4, 18, { font: 'sans' }));
g.part('Trilho', g.rail(-150, -4, 15.4, { base: 3 }), M);
// ferrolho com braços laterais e estrias largas
let f = g.bar(shape([[-16.4, -15], [16.4, -15], [16.4, 0], [11, 14.4], [-11, 14.4], [-16.4, 0]]), -246, -152, { b: 0.8 });
f = f.union(g.both((s) => g.box(-156, -96, -14.6, -9.6, 2.6, { z: s * 16.2, r: 0.8 })));
f = f.subtract(g.plate([[-203, -4], [-153, -4], [-153, 26], [-203, 26]], 22, { r: 2, b: 0, z: 9 }), g.both((s) => g.cuts(8, -242, -218, -13.4, 2.4, s * 16.4, { w: 1.9, d: 1 })));
g.part('Ferrolho', f.bevel({ width: 0.5, segments: 2, angle: 28 }), M);
g.part('Cabeça do ferrolho', [g.turn([[-206, 11.6], [-160, 11.6], [-159, 10.6]], { seg: 40 }), g.box(-198, -170, 5, 9.4, 6, { z: 9, r: 1 })], aco);
// armação
let a = g.plate([[-54, -15.4], [-55, -29], [-60, -32], [-112, -34], [-114, -40], [-168, -42], [-172, -56], [-188, -138], [-191, -144], [-243, -144], [-246, -138], [-232, -70], [-228, -50], [-234, -40], [-252, -30], [-262, -24.4], [-262, -20], [-250, -15.4]], 28, { r: 2.4, b: 2.8, seg: 3 });
a = a.union(g.plate([[-108, -34], [-112, -50], [-119, -64], [-130, -69], [-152, -68], [-164, -61], [-170, -40]], 14.4, { r: 3, b: 2.6, seg: 3 }).subtract(g.plate([[-116, -38], [-119, -52], [-125, -60], [-134, -63], [-150, -62], [-160, -54], [-163, -38]], 40, { r: 5, b: 0 })));
a = a.subtract(g.box(-163, -116, -38, -28, 9));
g.part('Armação', a.bevel({ width: 0.5, segments: 2, angle: 45 }), g.mark(M, 'MARK XIX', -88, -24, 15, 24, { font: 'sans' }));
// punho de borracha envolvente
g.part('Punho', g.post([[-143, -247, -188, 33, 3.2], [-136, -246, -186, 34, 3], [-110, -238, -181, 34, 2.8], [-80, -231, -175, 33, 2.8], [-54, -227, -170, 32, 3], [-44, -227, -168, 31, 3.4]], { cap: [2.4, 1], steps: 7 }), g.grip(g.grip(g.rubber(), 'checker', [[-222, -56], [-180, -56], [-192, -132], [-240, -132]], { pitch: 1.7 }), 'bars', [[-184, -60], [-168, -60], [-182, -134], [-196, -134]], { pitch: 6, border: false }));
g.part('Parafusos do punho', [g.screw(-208, -94, 17, 3.4, 'hex'), g.screw(-208, -94, -17, 3.4, 'hex')], aco);
g.part('Cão', g.plate([[-242, -12], [-244, 2], [-254, 8], [-263, 7], [-263, 2], [-255, -3], [-252, -16]], 9, { r: 1.6, b: 1.2 }), g.grip(g.metal('Oxidado'), 'lines', [[-266, 10], [-252, 10], [-252, 0], [-266, 0]], { pitch: 1.3, border: false }));
g.part('Trava', g.both((s) => g.plate([[-242, -7], [-228, -5], [-222, -9], [-228, -13.4], [-243, -12]], 4, { r: 1.6, b: 1, z: s * 17.4 })), g.metal('Oxidado'));
g.part('Trava do cano', g.pin(-98, -24, 5, 32.6), g.metal('Oxidado'));
g.part('Retém do ferrolho', [g.plate([[-180, -20], [-150, -19], [-146, -24], [-152, -28], [-182, -26]], 3, { r: 1.6, b: 0.8, z: -16 })], g.metal('Oxidado'));
g.part('Botão do carregador', g.pin(-176, -47, 4.6, 32), g.knurl(g.metal('Oxidado'), -190, -160, 2));
g.part('Pinos', [g.pin(-150, -29, 2.2, 30.6), g.pin(-222, -26, 2.2, 30.6), g.pin(-236, -22, 1.8, 30.6)], aco);
g.part('Gatilho', g.trigger(-138, -34, { h: 26, w: 8, curve: 6, d: 8 }), g.metal('Oxidado'));
g.part('Alça de mira', g.plate([[-242, 14.2], [-242, 22], [-238, 23], [-226, 18], [-226, 14.2]], 22, { r: 0.8, b: 1 }).subtract(g.box(-250, -215, 19, 30, 3.6)), g.metal('Oxidado'));
g.part('Massa de mira', g.plate([[-20, 22], [-10, 30], [-4, 30], [-3, 22]], 3.4, { r: 0.8, b: 0.6 }), g.metal('Oxidado'));
g.part('Base do carregador', g.plate([[-246, -143.4], [-188, -143.4], [-187, -148], [-245, -149]], 26, { r: 1.4, b: 1.4 }), g.metal('Oxidado'));
