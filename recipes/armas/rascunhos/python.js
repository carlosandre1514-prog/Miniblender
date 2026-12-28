// Rascunho, revólver .357: .357 Magnum, cano de 6 polegadas. 292 mm de comprimento, 140 mm de altura. A boca do cano fica em x = -7.
const g = gun('Rascunho, revólver .357', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.25 });
const M = g.metal(), aco = g.steel('#9a9da0', 0.24);
// cano com alojamento inteiro da vareta e fita ventilada
let cano = g.bar(shape([[-8.6, 0], [-8.6, -12], [-7.4, -18], [7.4, -18], [8.6, -12], [8.6, 0]]).round(3).union(circle(9.4, 48)), -152, -7, { b: 0.9 });
cano = cano.subtract(g.turn([[-77, 4.53], [-3, 4.53]], { seg: 32 }), g.turn([[-10, 4.5], [-8.6, 6], [-5, 8]], { seg: 32 }), g.bar(circle(4.4, 32), -158, -96, { y: -11.4 }));
let fita = g.plate([[-152, 7], [-152, 17], [-17, 17], [-11, 14], [-9, 7]], 8, { r: 1, b: 0.8 });
fita = fita.subtract(...[-134, -100, -66].map((x) => g.plate([[x, 9.4], [x, 12.6], [x + 22, 12.6], [x + 22, 9.4]], 20, { r: 1.5, b: 0 })), ...Array.from({ length: 32 }, (_, i) => g.box(-148 + i * 3.6, -147 + i * 3.6, 16.6, 18, 5)));
g.part('Cano', join(cano.bevel({ width: 0.4, segments: 2, angle: 40 }), fita), g.mark(g.mark(M, 'FERRABRÁS', -74, -2, -9.2, 40, { font: 'serif' }), 'CAL. .357', -84, -10, 8.6, 44, { font: 'serif' }));
g.part('Massa de mira', g.plate([[-31, 16], [-16, 23], [-12, 23], [-12, 16]], 3.2, { r: 0.6, b: 0.4 }), M);
g.part('Vareta do extrator', g.turn([[-150, 2.6], [-104, 2.6], [-103, 3.6], [-94, 3.6], [-93, 2.8]], { y: -11.4, seg: 24 }), g.knurl(aco, -104, -92, 3.6, { y: -11.4 }));
// armação com a janela do tambor
let a = shape([[-151, 12.6], [-170, 17], [-226, 17], [-236, 12], [-240, 2], [-236, -10], [-240, -20], [-243, -34], [-236, -46], [-226, -38], [-222, -34], [-176, -34], [-160, -32], [-151, -22]]).round(3);
a = a.subtract(shape([[-157, 9.4], [-202, 9.4], [-202, -30], [-157, -30]]).round(2));
let am = g.plate(a, 15.6, { b: 2, seg: 3 });
am = am.union(g.strip([[-163, -31], [-166, -44], [-176, -55], [-190, -59], [-206, -57], [-218, -48], [-224, -37]], 3.8, 8.4, { smooth: 7, b: 1.4 }));
am = am.subtract(g.turn([[-240, 4.8], [-200, 4.8]], { y: 0, seg: 28 }).subtract(g.box(-300, -204, -20, 20, 40)), g.box(-205, -176, -40, -30, 6.4));
g.part('Armação', am.bevel({ width: 0.4, segments: 2, angle: 46 }), M);
// espelho lateral direito com o potro, e a tampa
g.part('Placa lateral', g.plate([[-205, 6], [-232, 4], [-234, -8], [-232, -28], [-206, -30]], 2, { r: 3, b: 0.4, z: 7.4 }), M);
g.drum(-201, -159, -10, 19.6, 6, 9.1, { ang: 90, pitch: 12.4 });
g.part('Eixo do tambor', g.turn([[-206, 5], [-201, 6], [-159, 4], [-152, 4]], { y: -10, seg: 28 }), aco);
g.part('Botão do tambor', g.plate([[-207, 0], [-222, 0], [-224, -6], [-216, -10], [-207, -9]], 4, { r: 2, b: 1.2, z: -9 }), g.knurl(M, -300, -100, 2));
// punho alvo de nogueira
g.part('Empunhadura', g.plate(shape([[-222, -30], [-234, -16], [-243, -20], [-252, -44], [-268, -74], [-293, -102], [-298, -110], [-293, -116], [-258, -122], [-242, -114], [-233, -94], [-231, -72], [-231, -57], [-220, -44], [-216, -36]]).smooth(4), 34, { b: 11, seg: 6 }), g.grip(g.furniture(undefined, 1), 'checker', [[-242, -46], [-233, -53], [-237, -72], [-240, -94], [-258, -106], [-279, -98], [-259, -68]], { pitch: 1.3 }));
g.part('Medalhão', g.both((s) => cylinder(4.6, 1, { segments: 40, bevel: 0.3 }).rotate(90, 0, 0).move(-238, -36, s * 14.4)), g.steel('#d9dbdc', 0.15));
g.part('Parafuso do punho', g.both((s) => g.screw(-256, -84, s * 15.6, 3, 'slot', 30)), aco);
// cão, gatilho e miras
g.part('Cão', g.plate([[-226, -6], [-226, 12], [-233, 20], [-246, 23], [-250, 20], [-243, 14], [-238, 6], [-240, -8]], 7.4, { r: 1.6, b: 1.2 }), g.grip(aco, 'lines', [[-252, 26], [-236, 26], [-236, 15], [-252, 15]], { pitch: 1.2, border: false }));
g.part('Gatilho', g.trigger(-186, -32, { h: 22, w: 8, curve: 6.4, d: 5.6 }), g.grip(aco, 'lines', [[-196, -34], [-182, -34], [-182, -54], [-196, -54]], { pitch: 1.2, border: false }));
g.part('Alça de mira', [g.plate([[-208, 16], [-232, 15], [-234, 19], [-231, 24.4], [-226, 24.4], [-222, 19.6], [-208, 18.6]], 13, { r: 0.8, b: 0.8 }).subtract(g.box(-240, -220, 21.4, 30, 3)), g.screw(-218, 17, 6.6, 1.8, 'slot')], M);
g.part('Parafusos', [g.screw(-164, -24, 8.2, 2.4, 'slot', 10), g.screw(-229, 0, 8.8, 2.2, 'slot', 60), g.screw(-209, -26, 8.8, 2.2, 'slot', 100)], M);
g.part('Pinos', [g.pin(-190, -30, 1.8, 16)], aco);
