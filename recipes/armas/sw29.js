// Modelo 29, revólver .44 Magnum de ação dupla com cano de 6½ polegadas. 305 mm de comprimento, 6 tiros. Milímetros, a boca fica em x = 0 e y = 0 é o eixo do cano.
const g = gun('Modelo 29', { finish: 'Oxidado', stock: 'Nogueira', stockColor: '#7a4226', wear: 0.24 });
const M = g.metal(), aco = g.steel('#9a9da0', 0.24), esc = g.steel('#55585c', 0.4), Y = -11.4, N = 6, R0 = 12.2;

/* ---------- cano cônico pesado, com a nervura em cima e o alojamento curto da vareta ---------- */
let cano = g.turn([[-164, 11.4], [-158, 11.4], [-150, 11], [-9, 9.7], [-1, 9.7], [0, 9]], { seg: 80 });
cano = cano.union(g.plate([[-158, 5], [-158, 14.6], [-10, 14.6], [-5, 13], [-3, 9.4], [-3, 5]], 7.4, { r: 0.7, b: 0.45 }), g.plate([[-158, -3], [-158, -18], [-154, -20], [-114, -20], [-106.6, -17], [-103.4, -11], [-103, -4]], 11.4, { r: 1.8, b: 2.4, seg: 4 }));
cano = cano.subtract(g.turn([[-170, 5.5], [4, 5.5]], { seg: 48 }), g.turn([[-3, 5.4], [-1.6, 6.8], [2, 9]], { seg: 52 }), g.turn([[-164, 5], [-104.6, 5], [-103, 3.6]], { y: Y - 1, seg: 36 }), g.box(-164, -108, -30, Y - 1, 7.6, { r: 0.6 }), ...Array.from({ length: 34 }, (_, i) => g.box(-154 + i * 3.2, -153.2 + i * 3.2, 14.2, 16, 4.6)));
g.part('Cano', cano.bevel({ width: 0.35, segments: 2, angle: 38 }), g.mark(g.brand(g.soot(M, 0, 9, 0.4), -74, 0, -9.9, 60, { look: 'linha', model: 'MOD. 29', cal: '.44 Mag', serial: 'FB-26-045' }), '.44 MAGNUM', -70, 0, 9.9, 36, { font: 'serif' }));
g.part('Massa de mira', g.plate([[-40, 13.6], [-40, 15.6], [-34, 17], [-18, 23], [-13.6, 23], [-13, 13.6]], 3.4, { r: 0.4, b: 0.35 }), M);
g.part('Vermelho da massa', g.plate([[-29, 19], [-18.4, 22.9], [-17.8, 19.6], [-26.6, 17]], 3.5, { b: 0.1 }), mat({ color: '#c2281c', rough: 0.4 }).name('Vermelho'));

/* ---------- armação grande ---------- */
let a = shape([[-158, 12.6], [-164, 16.6], [-226, 17], [-238, 16], [-246, 11.6], [-249, 3], [-246, -8], [-249, -18], [-256, -34], [-264, -52], [-275, -74], [-281, -92], [-282, -104], [-274, -110], [-262, -109], [-254, -100], [-247, -80], [-241, -60], [-235, -46], [-227, -38.6], [-186, -38], [-170, -35], [-160, -26], [-158, -16]]).round(2.6);
a = a.subtract(shape([[-163.6, 11.4], [-212.6, 11.4], [-212.6, -33.6], [-163.6, -33.6]]).round(1.6));
let am = g.plate(a, 16.4, { b: 1.9, seg: 4 }).union(g.turn([[-164, 12], [-157.4, 12]], { seg: 64 }));
am = am.union(g.plate(shape([...smooth2([[-171, -30], [-172.4, -41], [-178, -52.6], [-188, -60.8], [-201, -63.6], [-215, -61.4], [-227.4, -53.6], [-235, -42.6]], 5), [-231, -36], ...smooth2([[-223, -48.4], [-213, -56], [-201, -58.2], [-190.4, -55.8], [-182.4, -49], [-178, -40], [-177, -31]], 5)]), 9.6, { b: 1.7, seg: 3 }));
am = am.union(g.turn([[-219.6, 19], [-215, 20.6], [-212.6, 20.6]], { y: Y, seg: 72 }).intersect(g.box(-222, -210, Y - 19, Y + 14, 42)));
am = am.subtract(g.turn([[-175, 5.6], [-150, 5.6]], { seg: 40 }), g.box(-242, -219, -26, 9, 9), g.box(-216, -182, -46, -28, 9), g.turn([[-222, 1.4], [-206, 1.4]], { seg: 14 }), g.box(-232, -204, -4, 9, 8.6).subtract(g.box(-219, -190, -40, 40, 40)), g.box(-256, -234, -14, 8, 9.4).subtract(g.box(-243, -200, -40, 40, 40)));
g.part('Armação', am.bevel({ width: 0.3, segments: 2, angle: 42 }), g.mark(M, 'FEITA NO BRASIL', -190, -35.8, -8.2, 24, { font: 'serif' }));
g.part('Placa lateral', g.plate(shape([[-219, 9], [-238, 10.4], [-245, 3.6], [-243.6, -8], [-246, -19], [-248.6, -29], [-241, -34.6], [-222, -34.6], [-219, -27]]).round(3), 1.7, { b: 0.35, z: 8.1 }), g.brand(M, -232, -11, 8.9, 14, { look: 'emblema' }));
g.part('Percussor', g.turn([[-220, 2.4], [-213, 2.4], [-212.7, 1.3]], { seg: 20 }), aco);
g.part('Alça de mira', [g.plate([[-176, 16], [-178, 18.4], [-222, 18.6], [-236, 19.4], [-238, 24.6], [-242.6, 24.6], [-244.6, 20], [-243.6, 15.6]], 12.6, { r: 0.6, b: 0.5 }).subtract(g.box(-250, -230, 21, 30, 3.1)), g.screw(-226, 0, 0, 1.7, 'slot', 20).rotate(-90, 0, 0).move(0, 19, 0), g.screw(-240, 20.6, 6, 1.5, 'slot', 60), g.screw(-184, 0, 0, 1.7, 'slot', 90).rotate(-90, 0, 0).move(0, 18.4, 0)], M);
g.part('Parafusos', [g.screw(-170, -24, 8, 2.4, 'slot', 10), g.screw(-241, -2, 8.8, 2.1, 'slot', 60), g.screw(-223, -31.4, 8.8, 2.1, 'slot', 100), g.screw(-243, -27, 8.8, 2.1, 'slot', 140)], M);
g.part('Pinos', [g.pin(-204, -34, 1.7, 16.6), g.pin(-237, -15, 2, 16.5), g.pin(-161, 7, 1.4, 22), g.pin(-224, -52, 1.4, 9.8)], esc);

/* ---------- tambor, braço, vareta e cartuchos ---------- */
const X0 = -210.4, X1 = -166, cam = (k, rr = R0, off = 0) => { const q = ((90 + (k + off) * (360 / N)) * Math.PI) / 180; return [Y + Math.sin(q) * rr, Math.cos(q) * rr]; };
let t = g.turn([[X0, 20], [X0 + 0.8, 21.2], [X0 + 2, 21.8], [X1 - 2.4, 21.8], [X1, 19.6]], { y: Y, seg: 108 });
const furo = Array.from({ length: N }, (_, k) => { const [y, z] = cam(k); return g.turn([[X0 - 2, 6.7], [X0 + 1.6, 6.7], [X0 + 1.7, 5.9], [X0 + 33, 5.85], [X0 + 34.5, 5.55], [X1 + 3, 5.55]], { y, z, seg: 32 }); });
t = t.subtract(...furo, g.turn([[X0 - 2, 3.8], [X1 + 2, 3.8]], { y: Y, seg: 28 }),
  ...Array.from({ length: N }, (_, k) => { const [y, z] = cam(k, 23.4, 0.5); return g.turn([[X0 + 14, 0.2], [X0 + 15.4, 2.8], [X0 + 18, 4.4], [X0 + 21, 4.9], [X1 + 4, 5.1]], { y, z, seg: 28 }); }),
  ...Array.from({ length: N }, (_, k) => g.plate([[X0 + 5.6, 20.8], [X0 + 11, 20.8], [X0 + 11, 23.4], [X0 + 5.6, 23.4]], 3.6, { r: 0.7, b: 0 }).rotate((k + 0.32) * (360 / N), 0, 0).move(0, Y, 0)));
g.part('Tambor', t.bevel({ width: 0.25, segments: 2, angle: 40 }), M);
g.part('Braço do tambor', [g.turn([[X0 + 14, 3.6], [-166, 3.6], [-165.4, 7], [-160.6, 7], [-160, 6.2]], { y: Y, seg: 40 }), g.plate(shape([[-165.4, Y + 4], [-160, Y + 4], [-160, -33.6], [-165.4, -33.6]]).round(1), 8.6, { b: 0.8, z: -3.4 }), g.turn([[-166, 3.2], [-159.6, 3.2]], { y: -30.6, z: -3.4, seg: 28 })], M);
g.part('Vareta do extrator', [g.turn([[X0 + 1, 2.5], [-117, 2.5], [-116.6, 3.7], [-106.4, 3.7], [-105.8, 3.1]], { y: Y, seg: 28 })], g.knurl(aco, -116, -107, 3.7, { y: Y }));
g.part('Estrela do extrator', g.turn([[X0 - 0.7, 9.8], [X0 + 1.2, 9.8]], { y: Y, seg: 48 }).subtract(...furo, g.turn([[X0 - 3, 1.4], [X0 + 0.2, 1.4]], { y: Y, seg: 20 })).union(...Array.from({ length: N }, (_, k) => g.box(X0 - 1.5, X0 - 0.4, 4.4, 6.2, 3, { r: 0.2 }).rotate((k + 0.5) * (360 / N), 0, 0).move(0, Y, 0))), aco);
const cs = Array.from({ length: N }, (_, k) => { const [y, z] = cam(k); return g.cartridge('.44', X0 - 0.3, y, z); });
g.part('Cartuchos', cs.map((c) => c.shell), g.brass()); g.part('Balas', cs.map((c) => c.bullet), g.copper());
g.part('Botão do tambor', g.plate(shape([[-219, -2], [-234, -1], [-238, -5], [-235, -10], [-219, -9]]).round(2), 4, { b: 1.2, seg: 3, z: -9.8 }), g.grip(M, 'checker', [[-239, 0], [-224, 0], [-224, -12], [-239, -12]], { pitch: 1.1, depth: 0.4, border: false, side: -1 }));

/* ---------- empunhadura alvo ---------- */
const e0 = shape([...smooth2([[-233, -44], [-236, -51.4], [-242.4, -58], [-245.4, -67], [-244.6, -79], [-246.8, -93], [-253, -107], [-259.4, -119], [-262, -126]], 5), [-267, -130.6], [-281, -131], [-304, -123.4], [-309.4, -118], ...smooth2([[-306, -110], [-292.4, -96.6], [-277, -78], [-267.6, -58], [-262, -41], [-257.4, -27]], 5), ...smooth2([[-252, -20.4], [-246.6, -23], [-243, -30], [-238, -39]], 5)]);
g.part('Empunhadura', g.plate(e0, 36, { b: 12, seg: 7 }).subtract(g.plate(a.offset(0.05), 16.6, { b: 1.9, seg: 3 }), g.both((s) => g.pin(-270, -86, 3.6, 4).move(0, 0, s * 18.6))), g.grip(g.furniture(undefined, 1), 'checker', [[-255, -48], [-249, -56], [-251, -72], [-251.6, -91], [-264, -116], [-285, -109], [-272, -88], [-263, -63]], { pitch: 1.3, depth: 0.45 }));
g.part('Medalhão', g.both((s) => g.turn([[-3, 4.8], [1, 4.8], [1.6, 4.2], [1.6, 0]], { seg: 44 }).rotate(0, s > 0 ? -90 : 90, 0).move(-251, -37, s * 13.4)), g.brand(g.brand(g.steel('#d9dbdc', 0.18), -251, -37, 15, 6.4, { look: 'emblema' }), -251, -37, -15, 6.4, { look: 'emblema' }));
g.part('Parafuso do punho', [g.both((s) => g.screw(-270, -86, s * 16.4, 3, 'slot', 30)), g.pin(-270, -86, 1.7, 32)], g.brass());
// cão largo de tiro ao alvo e gatilho com estrias
g.part('Cão', g.plate(shape([[-228, -19], [-242, -21], [-245, -13], [-245.6, -4], [-247.4, 3.6], [-252.4, 9], [-260, 12], [-267.4, 12.8], [-268.4, 16.4], [-262, 19.6], [-252.6, 19.6], [-242.6, 16.8], [-235, 12.4], [-223.6, 9.6], [-222.4, 3], [-224, -3], [-229, -9]]).round(1), 8.4, { b: 1, seg: 3 }).union(g.plate([[-268.4, 13], [-268.7, 16.6], [-262, 19.9], [-256, 19.8], [-254, 16.6], [-259.8, 13]], 12.6, { r: 1, b: 1.1 })), g.grip(aco, 'checker', [[-270, 21.6], [-255, 21.6], [-255, 12], [-270, 12]], { pitch: 1.1, depth: 0.45, border: false }));
g.part('Gatilho', g.plate([...smooth2([[-198, -30], [-197.4, -37], [-198.6, -45], [-198.4, -50.6], [-195.4, -55.4], [-192, -58]], 5), [-193, -59.6], [-196, -59.4], ...smooth2([[-201.6, -56.2], [-205.8, -50], [-208.2, -42], [-209.4, -34.6], [-209, -30]], 5)], 9.6, { r: 0.5, b: 1.6, seg: 3 }), g.grip(aco, 'bars', [[-203, -36], [-190, -36], [-188, -61], [-201, -61]], { pitch: 1.2, depth: 0.35, border: false }));
g.revolver({
  n: N, tambor: { x: -188, y: Y, n: ['Tambor'], sentido: 1 }, cartuchos: ['Cartuchos', 'Balas'], extrator: { x: X0, y: Y, n: ['Vareta do extrator', 'Estrela do extrator'], curso: 25 }, braco: { x: -163, y: -30.6, z: -3.4, n: ['Braço do tambor'], ang: -96 }, botao: { x: -228, y: -5, n: ['Botão do tambor'], press: { x: 3 } },
  cao: { x: -237, y: -15, n: ['Cão'], rz: 38 }, gatilho: { x: -204, y: -34, n: ['Gatilho'], rz: -22 }, boca: [0, 0], mira: [-241, 24], mao: [-264, -84], kick: 2.8,
});
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Alça de mira': 0.08, Cano: 0.08 });
