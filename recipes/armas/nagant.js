// Nagant M1895, revólver 7,62×38 mm de sete tiros cujo tambor avança e veda no cano. 235 mm de comprimento, cano de 114 mm. Milímetros, a boca fica em x = 0 e y = 0 é o eixo do cano.
const g = gun('Nagant M1895', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.5 });
const M = g.metal(), aco = g.steel('#8f9295', 0.28), esc = g.steel('#55585c', 0.4), N = 7, R0 = 11.8, Y = -R0;

g.part('Cano', g.turn([[-122, 9.2], [-116, 9.2], [-114.6, 8.6], [-108, 8.4], [-20, 7.1], [-2, 6.9], [0, 6.4]], { seg: 76 }).union(g.turn([[-104, 9.6], [-103, 10.2], [-91, 10.2], [-90, 9.4]], { seg: 64 })).subtract(g.turn([[-130, 3.95], [4, 3.95]], { seg: 44 }), g.turn([[-1.8, 3.9], [-0.6, 4.9], [2, 7]], { seg: 44 })), g.mark(g.brand(g.soot(M, 0, 8, 0.45), -52, 0.8, -7.9, 44, { look: 'linha', model: 'M1895', cal: '7.62x38', serial: 'FB-26-047' }), '7,62 mm', -48, 0.8, 7.9, 18, { font: 'serif' }));
g.part('Massa de mira', [g.box(-16.6, -4.6, 5.6, 8.4, 5.6, { r: 0.6 }), g.plate(shape([[-15.6, 7.6], [-14.8, 11.6], [-12.6, 15.4], [-8.4, 15.8], [-6, 12.4], [-5.4, 7.6]]).round(1.2), 2.6, { b: 0.45 })], M);
// anel giratório que segura a vareta do extrator no lado direito
g.part('Suporte da vareta', [g.turn([[-88.6, 10], [-87.6, 10.6], [-79, 10.6], [-78, 10]], { bore: 8, seg: 64 }), g.plate(shape([[-88, -4], [-79, -4], [-79, -18], [-88, -18]]).round(1.4), 7, { b: 1, z: 8 }), g.turn([[-88.6, 5.4], [-78, 5.4]], { y: -14.6, z: 9.4, seg: 32, bore: 2.9 })], M);
g.part('Vareta do extrator', [g.turn([[-122, 2.2], [-60, 2.2]], { y: -14.6, z: 9.4, seg: 24 }), g.turn([[-70, 3], [-69, 4.4], [-60, 4.4], [-58.6, 3.4], [-58.6, 0]], { y: -14.6, z: 9.4, seg: 36 })], g.knurl(aco, -69, -60, 4.4, { y: -14.6, z: 9.4 }));

/* ---------- armação fechada, com a tampa lateral e o guarda-mato redondo ---------- */
let a = shape([[-113, 10.6], [-122, 12.8], [-172, 13], [-184, 12], [-193, 7.4], [-198, 0], [-199.4, -10], ...smooth2([[-202, -18], [-208, -30], [-215.4, -46], [-222, -64], [-227.4, -82]], 5), [-228, -88], [-222, -92], [-203, -92], [-197.6, -88], ...smooth2([[-194, -74], [-189, -58], [-183, -45], [-175, -38.4]], 5), [-121, -37], [-115, -33.6], [-113, -26]]).round(2);
a = a.subtract(shape([[-120, 9.8], [-164, 9.8], [-164, -32], [-120, -32]]).round(0.9));
let am = g.plate(a, 15, { b: 1.3, seg: 4 }).union(g.turn([[-122, 9.8], [-112.6, 9.8]], { seg: 60 }), g.turn([[-120, 5.4], [-111, 5.4], [-110, 4.6]], { y: Y, seg: 40 }));
am = am.union(g.turn([[-175, 14], [-172, 18.4], [-168, 20.2], [-164, 20.2]], { y: Y, seg: 84 }).intersect(g.box(-180, -160, Y - 19, Y + 12, 50)).subtract(g.box(-180, -150, Y - 13, Y + 13, 20, { z: 17.4 })));
am = am.union(g.plate(shape([...smooth2([[-131, -33], [-132, -43], [-137, -52], [-146, -57.8], [-157, -59.4], [-168, -56.8], [-177, -49.6], [-182, -41]], 6), [-178, -37], ...smooth2([[-173, -46.4], [-166, -52.4], [-157, -54.8], [-147.6, -53.4], [-140.4, -48.8], [-136.4, -41.6], [-135.4, -33]], 6)]), 8.4, { b: 1.5, seg: 3 }));
am = am.subtract(g.turn([[-124, 4.05], [-108, 4.05]], { seg: 40 }), g.turn([[-124, 3.2], [-108, 3.2]], { y: Y, seg: 28 }), g.box(-202, -171, -26, 8, 7.4), g.box(-164, -143, -42, -28, 6.6), g.turn([[-174, 1.4], [-160, 1.4]], { seg: 14 }), g.plate([[-1.2, 14], [0, 11.4], [1.2, 14]], 26, { b: 0 }).rotate(0, 90, 0).move(-176, 0, 0));
g.part('Armação', am.bevel({ width: 0.28, segments: 2, angle: 42 }), g.mark(g.mark(M, 'FB-26-047', -142, -33.2, 7.5, 14, { font: 'serif' }), 'FEITO NO BRASIL', -142, -33.2, -7.5, 22, { font: 'serif' }));
g.part('Tampa lateral', g.plate(shape([[-168, 8], [-183, 9], [-191, 5], [-195, -3], [-196.4, -12], [-200, -22], [-206, -36], [-190, -38], [-178, -35], [-168, -30]]).round(2.4), 1.6, { b: 0.35, z: -7.6 }), g.brand(M, -184, -10, -8.5, 13, { look: 'emblema' }));
g.part('Portinhola', g.plate(shape([[-164.2, 3], [-171, 2], [-174.4, -4], [-174, -13], [-171, -21], [-164.2, -23.6]]).round(2.6), 5.6, { b: 1.8, seg: 4, z: 13 }).intersect(g.turn([[-176, 16], [-172, 18.8], [-168, 20.6], [-164.2, 20.8]], { y: Y, seg: 72 })).union(g.pin(-168.6, -24.6, 2.5, 8).move(0, 0, 9), g.plate([[-167, -21], [-171, -21], [-171, -26.6], [-167, -26.6]], 3.4, { r: 1, b: 0.6, z: 12 })), M);

/* ---------- tambor de sete câmaras com as caneluras ---------- */
const X0 = -162.6, X1 = -122.4, cam = (k, rr = R0, off = 0) => { const q = ((90 + (k + off) * (360 / N)) * Math.PI) / 180; return [Y + Math.sin(q) * rr, Math.cos(q) * rr]; };
let t = g.turn([[X0, 18.8], [X0 + 0.8, 19.8], [X1 - 2, 19.8], [X1, 18]], { y: Y, seg: 112 });
t = t.subtract(...Array.from({ length: N }, (_, k) => { const [y, z] = cam(k); return g.turn([[X0 - 2, 5.05], [X0 + 1.5, 5.05], [X0 + 1.6, 4.35], [X1 - 2, 4.2], [X1 + 3, 4.2]], { y, z, seg: 28 }); }), g.turn([[X0 - 2, 3], [X1 + 2, 3]], { y: Y, seg: 28 }),
  ...Array.from({ length: N }, (_, k) => { const [y, z] = cam(k, 20.9, 0.5); return g.turn([[X0 + 11, 0.2], [X0 + 12.4, 2.4], [X0 + 15, 3.4], [X1 + 4, 3.6]], { y, z, seg: 26 }); }),
  ...Array.from({ length: N }, (_, k) => g.plate([[X0 + 4.4, 18.8], [X0 + 8.6, 18.8], [X0 + 8.6, 21.4], [X0 + 4.4, 21.4]], 3, { r: 0.6, b: 0 }).rotate((k + 0.25) * (360 / N), 0, 0).move(0, Y, 0)));
g.part('Tambor', t.bevel({ width: 0.22, segments: 2, angle: 40 }), M);
g.part('Eixo do tambor', [g.turn([[-165, 2.8], [-106, 2.8], [-105.6, 5], [-104.6, 5.4], [-98, 5.4], [-97, 4.4]], { y: Y, seg: 36 })], g.knurl(aco, -104.6, -98, 5.4, { y: Y }));
const cs = Array.from({ length: N }, (_, k) => { const [y, z] = cam(k); return g.cartridge('7.62x38', X0 - 0.3, y, z); });
g.part('Cartuchos', cs.map((c) => c.shell), g.brass()); g.part('Balas', cs.map((c) => c.bullet), g.copper());
g.part('Bloco de recuo', g.turn([[-172, 3.6], [-163.2, 3.6]], { bore: 1.5, seg: 28 }), aco);

/* ---------- talas quadriculadas, argola, cão e gatilho ---------- */
const tala = shape([[-181, -41], [-203.4, -28], ...smooth2([[-205.6, -34], [-213, -50], [-219, -67], [-223.8, -84]], 5), [-200.4, -84.6], ...smooth2([[-197, -72], [-192, -58], [-186.6, -48]], 4)]).round(1.4);
g.part('Talas', g.both((s) => g.plate(tala, 7, { b: 3.2, seg: 6, z: s * 9.6 }).subtract(g.pin(-203.4, -58, 3, 4).move(0, 0, s * 13.6))), g.grip(g.furniture(undefined, 1), 'checker', [[-187, -45], [-202.6, -33.6], [-210.4, -50], [-219.4, -80.4], [-203.4, -81], [-196, -60]], { pitch: 1.3, depth: 0.45 }));
g.part('Parafusos', [g.both((s) => g.screw(-203.4, -58, s * 11.4, 2.6, 'slot', 50)), g.screw(-178, -28, 7.4, 2.4, 'slot', 20), g.screw(-188, -17, 7.4, 2.4, 'slot', 80), g.screw(-153, -34.6, 7.4, 1.9, 'slot', 120), g.screw(-171, 5, -8.2, 1.9, 'slot', 30)], M);
g.part('Argola do cordão', [g.turn([[-2.4, 3.4], [2, 3.4], [2.6, 2.8]], { seg: 28 }).rotate(0, 0, -76).move(-213, -93.6, 0), g.wire([[-213.4, -95, 5.6], [-216, -101, 6.4], [-217, -107, 4], [-217, -107, -4], [-216, -101, -6.4], [-213.4, -95, -5.6]], 1.5, true), g.pin(-213.4, -95, 1.5, 12)], M);
g.part('Cão', g.plate(shape([[-176, -19], [-187, -23], [-192, -16], [-193.4, -7], [-196.4, -1], [-202, 3], [-210, 5], [-217, 4.6], [-220, 7.8], [-215, 11], [-205, 11], [-195, 9.6], [-187.6, 7.4], [-176.6, 6.4], [-174.4, 3], [-174.4, -4], [-178, -11]]).round(1.1), 6.8, { b: 1, seg: 4 }), g.grip(aco, 'checker', [[-221, 13], [-207, 13], [-207, 3.4], [-221, 3.4]], { pitch: 1.1, depth: 0.45, border: false }));
g.part('Ponta do percussor', g.turn([[-176, 1.9], [-173, 1.2], [-168.4, 0.9]], { seg: 16 }), aco);
g.part('Gatilho', g.plate([...smooth2([[-152, -29], [-151.4, -36], [-152.8, -42.6], [-152.4, -47.4], [-149.6, -51.6], [-146.8, -53.6]], 5), [-147.8, -55], [-150.6, -54.8], ...smooth2([[-155.4, -51.8], [-158.8, -46], [-160.4, -38], [-160.6, -29]], 5)], 6, { r: 0.4, b: 1.3, seg: 3 }), aco);
g.revolver({
  n: N, tambor: { x: -142, y: Y, n: ['Tambor'], sentido: 1 }, cartuchos: ['Cartuchos', 'Balas'], extrator: { x: -90, y: -14.6, z: 9.4, n: ['Vareta do extrator'], curso: 36 }, portinhola: { x: -168.6, y: -24.6, z: 9, n: ['Portinhola'], abre: { rx: 100 } }, avanca: 1.6,
  cao: { x: -188, y: -17, n: ['Cão', 'Ponta do percussor'], rz: 40 }, gatilho: { x: -153, y: -34.6, n: ['Gatilho'], rz: -20 }, boca: [0, 0], mira: [-176, 13], mao: [-204, -58], kick: 1.4,
});
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ Cano: 0.08 });
