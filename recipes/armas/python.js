// Python .357, revólver .357 Magnum de ação dupla com cano de 6 polegadas e fita ventilada. 292 mm de comprimento, 140 mm de altura, 6 tiros. Milímetros, a boca fica em x = 0 e y = 0 é o eixo do cano.
const g = gun('Python .357', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.22 });
const M = g.metal(), aco = g.steel('#9a9da0', 0.24), esc = g.steel('#55585c', 0.4), Y = -10.6, N = 6, R0 = 10.6;

/* ---------- cano com o alojamento inteiro da vareta e a fita ventilada ---------- */
let cano = g.bar(shape([[-9.2, 0], [-9, -6], [-8, -14], [-6.4, -18.4], [6.4, -18.4], [8, -14], [9, -6], [9.2, 0]]).round(2.4), -146, 0, { b: 0.8 }).union(g.turn([[-150, 9.6], [-0.8, 9.6], [0, 8.9]], { seg: 72 }));
cano = cano.union(g.plate([[-146, 6], [-146, 15.6], [-9, 15.6], [-3.4, 13.4], [-1, 9], [-1, 6]], 8, { r: 0.8, b: 0.5 }));
cano = cano.subtract(
  g.turn([[-160, 4.55], [4, 4.55]], { seg: 44 }), g.turn([[-3, 4.5], [-1.8, 5.8], [2, 8]], { seg: 48 }), g.turn([[-160, 5.1], [-149, 4.7]], { seg: 40 }),
  // canal da vareta, aberto por baixo
  g.turn([[-150, 4.6], [-60, 4.6], [-58, 3]], { y: Y, seg: 36 }), g.box(-150, -62, -30, Y, 7.4, { r: 0.5 }),
  // três janelas da fita e as estrias contra o reflexo
  ...[-131, -94, -57].map((x) => g.plate(shape([[x, 10.2], [x + 3, 12.9], [x + 24, 12.9], [x + 21, 10.2]]).round(0.9), 20, { b: 0 })), g.plate([[-35, 14], [-11, 14], [-11, 20], [-35, 20]], 3.6, { b: 0 }),
  ...Array.from({ length: 34 }, (_, i) => g.box(-143 + i * 3.1, -142.2 + i * 3.1, 15.2, 17, 5)));
g.part('Cano', cano.bevel({ width: 0.35, segments: 2, angle: 38 }), g.mark(g.brand(g.soot(M, 0, 8, 0.4), -84, -1, -9.2, 62, { look: 'linha', model: 'PYTHON .357', cal: '.357 Mag', serial: 'FB-26-044' }), '.357 MAGNUM', -80, -1, 9.2, 38, { font: 'serif' }));
g.part('Massa de mira', g.plate([[-34.6, 13.6], [-34.6, 16.4], [-30, 17.6], [-15.4, 22.4], [-12, 22.4], [-11.4, 13.6]], 3.4, { r: 0.4, b: 0.35 }), M);
g.part('Vermelho da massa', g.plate([[-26, 18.9], [-15.6, 22.2], [-15.2, 19.4], [-24, 17.4]], 3.5, { b: 0.1 }), mat({ color: '#c2281c', rough: 0.4 }).name('Vermelho'));

/* ---------- armação com a janela do tambor ---------- */
let a = shape([[-145, 11], [-150, 15.4], [-206, 15.6], [-222, 15.4], [-231, 11], [-235, 2], [-232, -8], [-234, -16], [-240, -30], [-242, -44], [-251, -66], [-259, -84], [-262, -95], [-257, -101], [-246, -101], [-238, -94], [-232, -74], [-226, -54], [-220, -41], [-213, -35], [-172, -35], [-156, -32], [-147, -23], [-145, -14]]).round(2.6);
a = a.subtract(shape([[-150.6, 9.6], [-196.6, 9.6], [-196.6, -30], [-150.6, -30]]).round(1.6));
let am = g.plate(a, 15.6, { b: 1.8, seg: 4 }).union(g.turn([[-151, 10.4], [-144.6, 10.4]], { seg: 64 }));
am = am.union(g.plate(shape([...smooth2([[-157, -28], [-158.4, -38], [-163.6, -48.6], [-173, -56], [-185, -58.6], [-198, -56.4], [-209.6, -49.4], [-217, -39]], 5), [-214, -33], ...smooth2([[-206, -44.6], [-196.6, -51.2], [-185, -53.4], [-175, -51.2], [-167.4, -45], [-163.4, -37], [-162.6, -29]], 5)]), 9.2, { b: 1.6, seg: 3 }));
am = am.union(g.bar(shape([[-19, 0], [-17, -9], [-12, -15], [12, -15], [17, -9], [19, 0], [17, 5], [-17, 5]]).round(3), -203.4, -197, { b: 1.2, y: Y + 4 }).intersect(g.turn([[-203.4, 17.6], [-199, 19], [-196.6, 19]], { y: Y, seg: 64 })));
am = am.subtract(g.turn([[-160, 4.7], [-140, 4.7]], { seg: 40 }), g.box(-240, -196, -24, 30, 8.4).subtract(g.box(-226, -190, -40, 40, 40)), g.box(-226, -203, -24, 8, 8.2), g.box(-200, -168, -42, -24, 7.8), g.turn([[-205, 1.4], [-190, 1.4]], { seg: 14 }), g.box(-226, -160, 14.8, 20, 3).subtract(g.box(-240, -100, 0, 15.2, 20)), g.box(-159, -140, -34, Y, 8.4, { z: -6 }).subtract(g.box(-170, -130, -34, -16, 40).move(0, -6, 0)));
g.part('Armação', am.bevel({ width: 0.3, segments: 2, angle: 42 }), g.mark(M, 'FEITA NO BRASIL', -176, -33, -7.8, 24, { font: 'serif' }));
g.part('Placa lateral', g.plate(shape([[-203, 8], [-224, 9.6], [-231, 3], [-229.6, -8], [-231, -16], [-233, -26], [-226, -31], [-206, -31], [-203, -24]]).round(2.6), 1.7, { b: 0.35, z: 7.7 }), g.brand(M, -217, -10, 8.5, 13, { look: 'emblema' }));
g.part('Percussor', g.turn([[-204, 2.4], [-197, 2.4], [-196.7, 1.3]], { seg: 20 }), aco);
g.part('Alça de mira', [g.plate([[-196, 14.6], [-228, 14.4], [-229.4, 17.4], [-227, 23.2], [-223, 23.2], [-221, 18.4], [-197, 17]], 13.4, { r: 0.5, b: 0.5 }).subtract(g.box(-240, -215, 19.8, 30, 3.1)), g.screw(-216, 0, 0, 1.7, 'slot', 20).rotate(-90, 0, 0).move(0, 17.8, 0), g.screw(-225, 18, 6.4, 1.5, 'slot', 60)], M);
g.part('Parafusos', [g.screw(-156, -20, 7.6, 2.4, 'slot', 10), g.screw(-227, -4, 8.4, 2.1, 'slot', 60), g.screw(-207, -27.6, 8.4, 2.1, 'slot', 100), g.screw(-152, -25, -7.6, 1.8, 'slot', 30)], M);
g.part('Pinos', [g.pin(-189, -31, 1.7, 15.8), g.pin(-222, -14, 2, 15.7), g.pin(-139.6, 0, 1.3, 19.3)], esc);

/* ---------- tambor, braço, vareta e cartuchos ---------- */
const X0 = -194.6, X1 = -152.8, cam = (k, rr = R0, off = 0) => { const q = ((90 + (k + off) * (360 / N)) * Math.PI) / 180; return [Y + Math.sin(q) * rr, Math.cos(q) * rr]; };
let t = g.turn([[X0, 17], [X0 + 0.8, 18.6], [X0 + 2, 19.4], [X1 - 2, 19.4], [X1, 17.6]], { y: Y, seg: 108 });
const furo = Array.from({ length: N }, (_, k) => { const [y, z] = cam(k); return g.turn([[X0 - 2, 5.75], [X0 + 1.6, 5.75], [X0 + 1.7, 4.92], [X0 + 33, 4.86], [X0 + 34.5, 4.62], [X1 + 3, 4.62]], { y, z, seg: 32 }); });
t = t.subtract(...furo, g.turn([[X0 - 2, 3.6], [X1 + 2, 3.6]], { y: Y, seg: 28 }),
  ...Array.from({ length: N }, (_, k) => { const [y, z] = cam(k, 20.6, 0.5); return g.turn([[X0 + 11.4, 0.2], [X0 + 12.6, 2.6], [X0 + 15, 4], [X0 + 18, 4.4], [X1 + 4, 4.6]], { y, z, seg: 28 }); }),
  ...Array.from({ length: N }, (_, k) => g.plate([[X0 + 5.4, 18.4], [X0 + 10.6, 18.4], [X0 + 10.6, 21], [X0 + 5.4, 21]], 3.4, { r: 0.7, b: 0 }).rotate((k + 0.32) * (360 / N), 0, 0).move(0, Y, 0)));
g.part('Tambor', t.bevel({ width: 0.25, segments: 2, angle: 40 }), M);
g.part('Braço do tambor', [g.turn([[X0 + 14, 3.4], [-153, 3.4], [-152.4, 6.4], [-148, 6.4], [-147.4, 5.6]], { y: Y, seg: 40 }), g.plate(shape([[-152.4, Y + 4], [-147.4, Y + 4], [-147.4, -30], [-152.4, -30]]).round(1), 8, { b: 0.8, z: -3.4 }), g.turn([[-153, 3], [-146.6, 3]], { y: -27.4, z: -3.4, seg: 28 })], M);
g.part('Vareta do extrator', [g.turn([[X0 + 1, 2.4], [-104, 2.4], [-103.6, 3.6], [-93, 3.6], [-92.4, 3]], { y: Y, seg: 28 })], g.knurl(aco, -103, -93, 3.6, { y: Y }));
g.part('Estrela do extrator', g.turn([[X0 - 0.7, 8.6], [X0 + 1.2, 8.6]], { y: Y, seg: 48 }).subtract(...furo.map((f) => f), g.turn([[X0 - 3, 1.4], [X0 + 0.2, 1.4]], { y: Y, seg: 20 })).union(...Array.from({ length: N }, (_, k) => g.box(X0 - 1.5, X0 - 0.4, -1, 1, 3, { r: 0.2 }).move(0, 5, 0).rotate((k + 0.5) * (360 / N), 0, 0).move(0, Y, 0))), aco);
const cs = Array.from({ length: N }, (_, k) => { const [y, z] = cam(k); return g.cartridge('.357', X0 - 0.3, y, z); });
g.part('Cartuchos', cs.map((c) => c.shell), g.brass()); g.part('Balas', cs.map((c) => c.bullet), g.copper());
g.part('Botão do tambor', g.plate(shape([[-203, -1], [-216, 0], [-219, -4], [-216, -9.6], [-208, -10.4], [-203, -7]]).round(1.6), 3.6, { b: 1, seg: 3, z: -9 }), g.grip(M, 'lines', [[-220, 1], [-212, 1], [-212, -11], [-220, -11]], { pitch: 1.1, depth: 0.4, border: false, side: -1 }));

/* ---------- empunhadura alvo de nogueira, com a barriga de trás e os medalhões ---------- */
const e0 = shape([...smooth2([[-217.6, -40], [-220.4, -47], [-226.6, -53], [-229.6, -61], [-229, -72], [-231, -85], [-237, -98], [-243, -109], [-246, -115.6]], 5), [-250, -120], [-263, -120.6], [-285, -113.4], [-290.4, -108.6], ...smooth2([[-287.6, -101], [-275.6, -89], [-262.4, -72], [-253.6, -54], [-248.4, -38], [-243.4, -24]], 5), ...smooth2([[-238, -17.4], [-232.4, -20], [-228, -27], [-222.6, -35]], 5)]);
g.part('Empunhadura', g.plate(e0, 34, { b: 11, seg: 7 }).subtract(g.plate(a.offset(0.05), 15.8, { b: 1.8, seg: 3 }), g.both((s) => g.pin(-255, -78, 3.6, 4).move(0, 0, s * 17.6))), g.grip(g.furniture(undefined, 1), 'checker', [[-240, -44], [-233, -52], [-235, -66], [-235.6, -84], [-248, -106], [-268, -100], [-257, -80], [-248, -58]], { pitch: 1.25, depth: 0.45 }));
g.part('Medalhão', g.both((s) => g.turn([[-3, 5], [1, 5], [1.6, 4.4], [1.6, 0]], { seg: 44 }).rotate(0, s > 0 ? -90 : 90, 0).move(-236, -34, s * 12.8)), g.brand(g.brand(g.steel('#d9dbdc', 0.18), -236, -34, 14.4, 6.6, { look: 'emblema' }), -236, -34, -14.4, 6.6, { look: 'emblema' }));
g.part('Parafuso do punho', [g.both((s) => g.screw(-255, -78, s * 15.4, 3, 'slot', 30)), g.pin(-255, -78, 1.7, 30)], aco);

/* ---------- cão largo e gatilho estriado ---------- */
g.part('Cão', g.plate(shape([[-213, -18], [-226, -20], [-229, -12], [-229.6, -3], [-231.4, 3.6], [-236.6, 8.6], [-244, 11.2], [-250.4, 11.8], [-251.4, 15], [-246, 18.2], [-237, 18.2], [-227, 15.4], [-219, 11], [-207.6, 8.6], [-206.4, 3], [-208, -3], [-213, -8]]).round(1), 7.6, { b: 0.9, seg: 3 }).union(g.plate([[-251.4, 12], [-251.7, 15.2], [-246, 18.5], [-240.4, 18.5], [-238.8, 15.4], [-243.8, 12]], 10.4, { r: 0.8, b: 1 })), g.grip(aco, 'checker', [[-253, 20], [-239.4, 20], [-239.4, 11], [-253, 11]], { pitch: 1.1, depth: 0.45, border: false }));
g.part('Gatilho', g.plate([...smooth2([[-183, -27], [-182.4, -34], [-183.6, -41], [-183.4, -46], [-180.6, -50.6], [-177.4, -53]], 5), [-178.4, -54.6], [-181.4, -54.4], ...smooth2([[-186.6, -51.4], [-190.6, -45.6], [-192.8, -38], [-194, -31], [-193.6, -27]], 5)], 7.6, { r: 0.5, b: 1.5, seg: 3 }), g.grip(aco, 'bars', [[-188, -33], [-176, -33], [-174, -56], [-186, -56]], { pitch: 1.2, depth: 0.35, border: false }));
g.revolver({
  n: N, tambor: { x: -174, y: Y, n: ['Tambor'] }, cartuchos: ['Cartuchos', 'Balas'], extrator: { x: X0, y: Y, n: ['Vareta do extrator', 'Estrela do extrator'], curso: 24 }, braco: { x: -150, y: -27.4, z: -3.4, n: ['Braço do tambor'], ang: -96 }, botao: { x: -210, y: -5, n: ['Botão do tambor'], press: { x: -3 } },
  cao: { x: -222, y: -14, n: ['Cão'], rz: 38 }, gatilho: { x: -189, y: -31, n: ['Gatilho'], rz: -22 }, boca: [0, 0], mira: [-226, 22.6], mao: [-250, -76], kick: 2.2,
});
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Alça de mira': 0.08 });
