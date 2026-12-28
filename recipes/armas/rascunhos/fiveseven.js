// Rascunho, pistola 5,7: 5,7×28 mm. 208 mm de comprimento, 137 mm de altura, cano de 122 mm. x = 0 na boca.
const g = gun('Rascunho, pistola 5,7', { finish: 'Anodizado', stock: 'Preto', wear: 0.25 });
const P = g.furniture(), aco = g.steel('#6d7174', 0.32);
// ferrolho coberto de polímero
const sec = shape([[-14, -13], [14, -13], [14.4, -2], [13, 6], [9, 12.4], [-9, 12.4], [-13, 6], [-14.4, -2]]).round(1.4);
let f = g.bar(sec, -186, -5, { b: 1.2 });
f = f.subtract(g.plate([[-110, 1], [-70, 1], [-70, 24], [-110, 24]], 18, { r: 1.4, b: 0, z: 7.6 }), g.turn([[-18, 6.4], [4, 6.4]], { seg: 40 }), g.both((s) => g.cuts(8, -182, -158, -11, 4, s * 14.4, { w: 1.8, d: 1, lean: -14 })), g.both((s) => g.plate([[-150, -5.4], [-20, -5.4], [-12, -8.4], [-150, -8.4]], 1.8, { r: 1, b: 0, z: s * 14.6 })));
g.part('Ferrolho', f.bevel({ width: 0.4, segments: 2, angle: 34 }), g.mark(P, 'FERRABRÁS  CAL. 5,7x28', -76, -10.4, -14.2, 44, { font: 'sans' }));
g.part('Cano', [g.barrel([[-60, 6], [-1, 6], [0, 6]], 5.7), g.plate([[-109, -4], [-70.6, -4], [-70.6, 11], [-109, 11]], 17, { r: 0.8, b: 3 })], aco);
g.part('Extrator', g.box(-128, -110, 1, 5, 3, { z: 13, r: 0.8 }), aco);
let a = g.plate(shape([[-6, -13.4], [-5, -22], [-10, -28], [-62, -31], [-68, -36], [-128, -37], [-134, -56], [-150, -112], [-152, -115], [-200, -115], [-203, -110], [-195, -72], [-189, -50], [-190, -38], [-198, -26], [-203, -19], [-200, -14.4], [-188, -13.4]]).round(2.6), 30, { b: 4.4, seg: 4 });
a = a.union(g.plate(shape([[-60, -30], [-66, -48], [-64, -56], [-68, -62], [-108, -61], [-120, -56], [-134, -55], [-132, -34]]).round(2).subtract(shape([[-68, -36], [-73, -48], [-72, -53], [-77, -56], [-104, -55.4], [-116, -49], [-120, -36]]).round(4)), 16, { b: 2.4, seg: 3 }));
a = a.subtract(g.both((s) => g.box(-54, -4, -23.6, -19.6, 6, { z: s * 16 })), ...[-26, -36, -46].map((x) => g.box(x, x + 5, -34, -27, 40)), g.box(-118, -74, -38, -22, 9));
g.part('Armação', a.bevel({ width: 0.4, segments: 2, angle: 50 }), g.grip(g.grip(P, 'checker', [[-184, -48], [-136, -48], [-152, -108], [-194, -108]], { pitch: 2.2, depth: 0.5 }), 'bars', [[-72, -40], [-60, -40], [-60, -60], [-72, -60]], { pitch: 2, border: false }));
g.part('Trava', g.both((s) => join([g.plate([[-100, -16], [-114, -15], [-118, -19], [-112, -23], [-101, -21]], 4, { r: 2, b: 1, z: s * 16.4 }), g.pin(-114, -19, 3, 5).move(0, 0, s * 15.6)])), g.furniture('Preto'));
g.part('Retém do ferrolho', g.plate([[-152, -15.4], [-126, -15.4], [-124, -19], [-152, -20]], 3, { r: 1.4, b: 0.8, z: -15.6 }), g.furniture('Preto'));
g.part('Alavanca de desmontagem', g.plate([[-92, -15], [-78, -15], [-76, -19], [-80, -22], [-92, -21]], 3, { r: 1.6, b: 0.8, z: -15.4 }), g.furniture('Preto'));
g.part('Botão do carregador', g.both((s) => g.plate([[-127, -42], [-138, -41], [-140, -48], [-129, -50]], 3, { r: 1.6, b: 1, z: s * 15.4 })), g.furniture('Preto'));
g.part('Pinos', [g.pin(-96, -30, 2.2, 30.4), g.pin(-184, -28, 2, 30.2)], aco);
g.part('Gatilho', [g.trigger(-100, -34, { h: 23, w: 7.6, curve: 5.5, d: 7 })], g.furniture('Preto'));
// alça regulável e massa alta
g.part('Alça de mira', [g.plate([[-184, 12], [-184, 21], [-178, 22], [-162, 16], [-160, 12]], 20, { r: 1, b: 1.2 }).subtract(g.box(-190, -156, 18, 28, 3.4))], g.furniture('Preto'));
g.part('Massa de mira', g.plate([[-30, 12], [-20, 20], [-14, 20], [-10, 12]], 3.8, { r: 1, b: 0.6 }), g.furniture('Preto'));
g.part('Pontos de mira', [g.pin(0, 0, 1.2, 0.5).rotate(0, 90, 0).move(-20.6, 18, 0), ...[-5.6, 5.6].map((z) => g.pin(0, 0, 1.2, 0.5).rotate(0, 90, 0).move(-184.3, 18.4, z))], mat({ color: '#f1f0ea', rough: 0.5 }));
g.part('Base do carregador', g.plate([[-203, -114.6], [-152, -114.6], [-149, -118], [-152, -122], [-201, -122], [-205, -118]], 29, { r: 1.6, b: 2.4, seg: 3 }), g.furniture('Preto'));
