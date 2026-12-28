// Rascunho, pistola 9 mm: 9×19 mm. 217 mm de comprimento, 137 mm de altura, cano de 125 mm exposto pelo ferrolho aberto. x = 0 na boca.
const g = gun('Rascunho, pistola 9 mm', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.35 });
const M = g.metal(), aco = g.steel('#6d7174', 0.32);
// ferrolho aberto em cima: anel da frente, trilhos dos lados e bloco traseiro
const sec = shape([[-13.4, -10.4], [13.4, -10.4], [14.2, -4], [13, 6], [9.6, 12.4], [5, 14], [-5, 14], [-9.6, 12.4], [-13, 6], [-14.2, -4]]).round(1.2);
let f = g.bar(sec, -190, -4, { b: 0.8 });
f = f.subtract(g.plate([[-117, 30], [-117, 13], [-107, 0.4], [-32, 0.4], [-20, 13], [-20, 30]], 60, { r: 1.5, b: 0 }), g.bar(circle(8.1, 40), -120, 4), g.turn([[-30, 5.4], [4, 5.4]], { y: -9.6, seg: 32 }));
f = f.subtract(g.both((s) => g.cuts(12, -186, -160, -9.6, 9, s * 13.2, { w: 1.1, d: 0.9 })), g.both((s) => g.plate([[-104, -5.4], [-22, -5.4], [-8, -7], [-8, -12], [-104, -12]], 2, { r: 0.5, b: 0, z: s * 14.6 })));
g.part('Ferrolho', f.bevel({ width: 0.4, segments: 2, angle: 32 }), g.mark(M, 'FERRABRÁS  CAL. 9x19', -64, -2.8, -13.8, 62, { font: 'sans' }));
g.part('Cano', [g.barrel([[-116, 8], [-92, 8], [-90, 7.4], [-2, 7.4], [0, 7.4]], 9.01), g.plate([[-116, -4], [-90, -4], [-90, 8.6], [-116, 8.6]], 17.4, { r: 1, b: 3 })], aco);
g.part('Guia da mola', g.turn([[-40, 3.6], [-6, 3.6], [-4.4, 4.6], [-2.6, 4.6], [-2, 3.8]], { y: -9.8, seg: 28 }), aco);
g.part('Extrator', g.box(-118, -98, -3.6, 0.4, 3, { z: 12.6, r: 0.8 }), aco);
// armação
let a = g.plate(shape([[-14, -10.8], [-11, -14], [-13, -20], [-20, -22.4], [-66, -24], [-70, -28], [-122, -30], [-126, -52], [-146, -112], [-143, -118], [-146, -121], [-200, -121], [-203, -116], [-193, -74], [-187, -54], [-187.6, -42], [-193, -31], [-204, -22], [-214, -17.6], [-215, -14], [-208, -11.6], [-190, -10.8]]), 27, { r: 1.8, b: 2.6, seg: 3 });
// guarda-mato de frente quadrada e côncava
a = a.union(g.plate([[-64, -23], [-69, -38], [-65, -50], [-67, -54.6], [-74, -56], [-112, -55], [-122, -50], [-130, -50], [-128, -28]], 13, { r: 1.6, b: 2, seg: 3 }).subtract(g.plate([[-72, -29], [-75.4, -40], [-73.4, -48], [-78, -51], [-108, -50.4], [-117, -44], [-119, -30]], 40, { r: 4, b: 0 })));
a = a.subtract(g.box(-116, -84, -32, -20, 8.4));
g.part('Armação', a.bevel({ width: 0.4, segments: 2, angle: 46 }), g.grip(M, 'bars', [[-72, -36], [-62, -36], [-62, -52], [-72, -52]], { pitch: 1.5, depth: 0.4, border: false }));
// talas de polímero quadriculadas
const tala = [[-134, -40], [-150, -37], [-184, -40], [-183, -56], [-188, -76], [-198, -114], [-195, -117.6], [-153, -117.6], [-149, -112], [-131, -56]];
g.part('Talas', g.both((s) => g.plate(tala, 7, { r: 3, b: 3.4, seg: 4, z: s * 13.6 })), g.grip(g.furniture(), 'checker', [[-137, -52], [-178, -52], [-183, -76], [-192, -112], [-155, -112]], { pitch: 1.3 }));
g.part('Medalhão', g.both((s) => cylinder(6.4, 1.2, { segments: 40, bevel: 0.3 }).rotate(90, 0, 0).move(-162, -72, s * 17)), g.furniture('Preto'));
g.part('Parafusos', g.both((s) => join([g.screw(-172, -46, s * 16.4, 3.2, 'hex'), g.screw(-178, -106, s * 16.4, 3.2, 'hex')])), aco);
// barra do gatilho aparente do lado direito, alavanca de desmontagem, retém e trava
g.part('Barra do gatilho', g.plate([[-94, -18], [-100, -23], [-150, -24], [-172, -21], [-176, -16], [-166, -15], [-146, -19], [-106, -18]], 2.2, { r: 1.4, b: 0.5, z: 14 }), aco);
g.part('Alavanca de desmontagem', [g.pin(-82, -16.6, 4.6, 29.4), g.plate([[-86, -12.6], [-76, -12.6], [-77, -25], [-84, -25]], 2.4, { r: 1.6, b: 0.6, z: -14.4 })], M);
g.part('Retém do ferrolho', [g.plate([[-150, -13], [-118, -13.6], [-112, -17], [-118, -20], [-138, -18.4], [-150, -19]], 2.4, { r: 1.4, b: 0.6, z: -14.4 }), g.plate([[-150, -13], [-140, -13], [-140, -19], [-150, -19]], 5, { r: 1.4, b: 1, z: -15.6 })], M);
g.part('Trava', g.both((s) => join([g.plate([[-172, -3.4], [-180, -1], [-187, -4], [-186, -8], [-160, -9], [-157, -6]], 5, { r: 1.6, b: 1.2, z: s * 15.4 }), cylinder(5, 4, { segments: 28, bevel: 0.6 }).rotate(90, 0, 0).move(-180, -3.6, s * 14.2)])), M);
g.part('Pontos da trava', g.both((s) => g.pin(-167, -2.6, 1, 0.6).move(0, 0, s * 13.9)), mat({ color: '#c8231c', rough: 0.5 }));
// cão em anel
g.part('Cão', g.plate([[-188, -14], [-190, -2], [-195, 6], [-204, 7.4], [-208, 2], [-205, -4], [-199, -8], [-198, -16]], 8.6, { r: 3, b: 1.2 }).subtract(g.pin(-201.4, 1.4, 2.7, 20)), g.grip(M, 'lines', [[-212, 9], [-202, 9], [-202, -4], [-212, -4]], { pitch: 1.3, border: false }));
g.part('Pinos', [g.pin(-104, -26.4, 2.2, 27.8), g.pin(-190, -21, 2.4, 27.6), g.pin(-198, -115, 1.6, 23)], aco);
g.part('Botão do carregador', g.pin(-134.6, -35, 4.4, 31), g.knurl(M, -142, -126, 2));
g.part('Gatilho', g.trigger(-101, -28, { h: 24, w: 7.4, curve: 7, d: 7.6 }), M);
g.part('Alça de mira', g.plate([[-184, 13.4], [-184, 18.6], [-181, 19.4], [-172, 16.4], [-172, 13.4]], 20, { r: 0.6, b: 1 }).subtract(g.box(-190, -168, 16.4, 24, 3.4)), M);
g.part('Massa de mira', g.plate([[-20, 13.4], [-14, 18.4], [-10, 18.4], [-7, 13.4]], 3.4, { r: 0.8, b: 0.6 }), M);
g.part('Pontos de mira', [g.pin(0, 0, 1, 0.5).rotate(0, 90, 0).move(-15.4, 17, 0), ...[-6, 6].map((z) => g.pin(0, 0, 1, 0.5).rotate(0, 90, 0).move(-184.2, 17, z))], mat({ color: '#f1f0ea', rough: 0.5 }));
g.part('Base do carregador', g.plate([[-200, -120.4], [-148, -120.4], [-146, -124], [-200, -124.6]], 20, { r: 1, b: 1 }), M);
g.part('Argola do cordão', g.wire([[-199, -112, 0], [-206, -115, 0], [-206, -121, 0], [-200, -123, 0]], 1.5), M);
