// Desert Eagle, pistola .50 AE a gás, com ferrolho rotativo e o cano fixo com trilho. 273 mm de comprimento, 159 mm de altura, cano de 152 mm, 7 tiros. Milímetros, x = 0 na boca, y = 0 no eixo do cano.
const g = gun('Desert Eagle', { finish: 'Niquelado', stock: 'Preto', stockColor: '#17181a', wear: 0.24 });
const M = g.metal(), O = g.metal('Oxidado'), aco = g.steel('#878b8e', 0.28), esc = g.steel('#55585c', 0.4), cx = (p, w, r, q = 1) => sdf.extrude(shape(p).round(q), w, r);

/* ---------- cano: bloco triangular facetado com o cilindro de gás por baixo e o trilho em cima ---------- */
const sc = shape([[-12.6, -14.4], [12.6, -14.4], [15.6, -7.4], [15.6, 1], [9.4, 13.6], [-9.4, 13.6], [-15.6, 1], [-15.6, -7.4]]);
let c = g.bar(sc, -151, 0, { b: 0.7 });
c = c.union(...Array.from({ length: 13 }, (_, i) => g.bar(shape([[-9.4, 13], [9.4, 13], [9.4, 15.4], [10.5, 16.7], [10.5, 17.6], [9, 19], [-9, 19], [-10.5, 17.6], [-10.5, 16.7], [-9.4, 15.4]]), -146 + i * 10, -140.6 + i * 10, { b: 0.2 })), g.bar(shape([[-8.6, 13], [8.6, 13], [8.6, 16.2], [-8.6, 16.2]]), -146, -6, { b: 0.2 }));
c = c.subtract(
  g.turn([[-160, 6.45], [4, 6.45]], { seg: 6 * 8 }), g.turn([[-2.4, 6.4], [-1.2, 7.6], [2, 9.4]], { seg: 48 }), g.turn([[-154, 7.1], [-119, 6.95], [-118, 6.4]], { seg: 40 }), g.turn([[-154, 9.6], [-146, 9.6], [-143.6, 7]], { seg: 40 }),
  // orifício do cilindro de gás, rasgos laterais e o rebaixo da frente
  g.turn([[-154, 3.6], [-26, 3.6]], { y: -9.6, seg: 28 }), g.both((s) => g.plate([[-149, -10.6], [-8, -10.6], [-5, -8.6], [-8, -6.6], [-149, -6.6]], 1.6, { r: 0.8, b: 0, z: s * 15.6 })), g.plate([[-5, -16], [2, -16], [2, -8]], 40, { b: 0 }),
);
g.part('Cano', c.bevel({ width: 0.4, segments: 2, angle: 26 }), g.mark(g.brand(g.soot(M, 0, 10, 0.35), -78, 0.6, -15.6, 84, { look: 'linha', model: 'DESERT EAGLE', cal: '.50 AE', serial: 'FB-26-041', fill: '#17181a' }), '.50 AE', -30, 0.6, 15.6, 19, { font: 'sans', fill: '#17181a' }));

/* ---------- ferrolho: bloco de trás, parede esquerda e os braços compridos por baixo do cano ---------- */
const sf = shape([[-16.6, -14.6], [16.6, -14.6], [16.6, -0.4], [10.8, 14.6], [-10.8, 14.6], [-16.6, -0.4]]).round(0.5);
let f = g.bar(sf, -247, -151.6, { b: 0.6 });
f = f.union(g.both((s) => g.box(-152, -92, -14.4, -10.8, 2.4, { z: s * 15.2, r: 0.5 })));
f = f.subtract(
  g.box(-206, -151, -2.6, 40, 40, { z: 11 }), g.plate([[-206, 4], [-151, 4], [-151, 40], [-206, 40]], 60, { b: 0, z: 20 }), g.turn([[-209, 12], [-140, 12]], { seg: 48 }), g.box(-206.5, -140, -11, 0, 24), g.box(-250, -140, -40, -9.4, 24.8), g.turn([[-250, 4.4], [-206, 4.4]], { seg: 28 }),
  g.both((s) => g.cuts(8, -243, -219, -13.4, 2.6, s * 16.6, { w: 1.7, d: 0.95 })), g.plate([[-243, 13.4], [-226, 13.4], [-227, 17], [-242, 17]], 40, { b: 0 }), g.both((s) => g.pin(-236.4, -6.6, 5.4, 4).move(0, 0, s * 16.4)),
);
g.part('Ferrolho', f.bevel({ width: 0.4, segments: 2, angle: 28 }), M);
// cabeça rotativa de quatro ressaltos, como a de fuzil
g.part('Cabeça do ferrolho', [
  g.turn([[-212, 9], [-160, 9], [-157, 9]], { seg: 44 }).subtract(g.turn([[-154.2, 7.1], [-155.4, 7.1]].reverse(), { seg: 36 })), g.turn([[-157.2, 9.4], [-152.6, 9.4], [-152.2, 9]], { bore: 6.9, seg: 44 }),
  ...[45, 135, 225, 315].map((r) => g.box(-159, -152.4, 6, 11, 5, { r: 0.4 }).rotate(r, 0, 0)), g.plate([[-196, 4], [-178, 4], [-180, 10.6], [-194, 10.6]], 5, { r: 1, b: 0.4 }).rotate(25, 0, 0), g.turn([[-153, 1.2], [-152.3, 0.9]], { seg: 14 })], aco);
g.part('Extrator', g.plate([[-176, 7.6], [-153, 7.6], [-151.4, 8], [-151.4, 10], [-154, 10.4], [-176, 10.4]], 4, { r: 0.4, b: 0.3 }).rotate(82, 0, 0), esc);
g.part('Bloco do percussor', [g.turn([[-247.2, 4.2], [-240, 4.2]], { seg: 28 }), g.turn([[-248, 1.7], [-247.4, 2], [-244, 2]], { seg: 20 })], esc);
g.part('Alça de mira', g.plate([[-242.9, 13], [-226.1, 13], [-227.2, 16.6], [-231, 19.6], [-239.6, 23.4], [-242, 23.4], [-242.2, 16.4]], 23, { r: 0.4, b: 0.9 }).subtract(g.box(-250, -220, 19.6, 30, 3.6)), O);
g.part('Massa de mira', g.plate([[-21, 18.4], [-7, 18.4], [-7.6, 19.8], [-12, 23.2], [-17.4, 23.6]], 3.6, { r: 0.4, b: 0.35 }), O);

/* ---------- armação de aço ---------- */
let F = cx([[-53, -13], [-53, -26], [-55.4, -31], [-60, -33], [-112, -35.4], [-118, -38.6], [-170, -41], [-206, -42], ...smooth2([[-232, -40], [-243, -34.6], [-252, -28], [-260, -22.6], [-262.4, -18.6], [-260, -15], [-252, -13.4]], 4), [-246, -13]], 31, 2.6, 1);
F = F.add(cx([[-172, -24], [-175, -42], [-177.6, -56], [-181, -70], [-190, -110], [-196.6, -156], [-248, -156], [-245.6, -140], [-238.4, -104], [-232, -72], [-229.6, -56], [-231.4, -44], [-238, -34], [-234, -20]], 28, 5, 1), 3);
F = F.add(cx([[-108, -32], ...smooth2([[-111, -44], [-114.6, -54], [-116, -62]], 4), [-118.6, -67], [-124, -69.6], [-148, -69.4], [-162, -66.6], [-172, -63], [-181, -60], [-181, -38]], 16, 3.2, 2), 2.4);
F = F.sub(sdf.extrude(shape([[-117.6, -40.4], [-121, -52], [-122.6, -60], [-126.4, -63.6], [-147, -63.4], [-158, -61], [-166, -56.6], [-170.6, -50], [-170, -42.4]]).round(4.4), 60, 0), 1.2);
let a = g.pistolFrame(F, { y: -14.75, poco: { x: -207.6, y: -72, lean: 13, d: 45, w: 20.4 }, canal: { x0: -160, x1: -58, w: 24, y: -27 }, caixa: { x0: -250, x1: -150, w: 19, y: -32 }, gatilho: { x0: -164, x1: -130, w: 9.4, y: -46 }, trilho: { x0: -242, x1: -160, z: 11, y: -11, w: 2.2 }, sola: -141.4 });
g.part('Armação', a, g.mark(g.mark(M, 'FB-26-041', -84, -26, 15.5, 22, { fill: '#17181a' }), 'FEITA NO BRASIL', -84, -26, -15.5, 30, { font: 'sans', fill: '#17181a' }));
// punho de borracha envolvente com as ranhuras dos dedos
let T = sdf.extrude(shape([[-173.6, -52], ...smooth2([[-173.4, -58], [-178.6, -74], [-177.4, -84], [-184.4, -96], [-183.4, -106], [-190, -118], [-190, -128], [-193.4, -138]], 5), [-195, -141.4], [-250, -141.4], ...smooth2([[-250.4, -132], [-246, -110], [-239.6, -84], [-235.6, -66], [-233.6, -54], [-235, -46]], 5), [-230, -43.6], [-200, -46], [-180, -48]]).round(1.6), 35, 8).sub(sdf.extrude(shape([[-160, -30], [-175.4, -44], [-181.2, -71], [-190.2, -110], [-196.8, -160], [-247.4, -160], [-238.4, -104], [-231.8, -72], [-229.4, -56], [-231.4, -30]]), 28.1, 0));
g.part('Punho', g.sculpt(T, 0.8), g.brand(g.brand(g.grip(g.rubber('#1b1c1e'), 'stipple', [[-229, -58], [-184, -56], [-186, -76], [-192, -96], [-200, -136], [-243, -136], [-237, -96]], { pitch: 1.7, depth: 0.45 }), -212, -72, 17.4, 12, { look: 'emblema' }), -212, -72, -17.4, 12, { look: 'emblema' }));
g.part('Parafusos do punho', g.both((s) => g.screw(-213, -100, s * 17, 3.4, 'hex')), esc);

/* ---------- comandos ---------- */
g.part('Trava', g.both((s) => join([g.plate([[-243, -2.6], [-236, -1.6], [-226, -3], [-218.6, -5.4], [-218.4, -9.4], [-226, -10.4], [-236, -11.6], [-242.4, -10.4]], 3.2, { r: 1.8, b: 0.9, z: s * 18.2 }), g.pin(-236.4, -6.6, 5, 6).move(0, 0, s * 15)])), g.grip(O, 'lines', [[-230, -1], [-216, -1], [-216, -12], [-230, -12]], { pitch: 1.3, depth: 0.45, border: false }));
g.part('Pontos da trava', g.both((s) => g.pin(-229, 0.6, 1.2, 0.6).move(0, 0, s * 15.9)), mat({ color: '#c8231c', rough: 0.5 }).name('Vermelho'));
g.part('Trava do cano', [g.pin(-98, -22.4, 4.6, 32.4), g.plate([[-103, -18], [-93.4, -18], [-90.6, -21], [-93, -27], [-98, -28.6], [-103, -26.6]], 2.4, { r: 2.2, b: 0.7, z: -16.4 })], O);
g.part('Retém do ferrolho', [g.plate([[-206, -17.6], [-184, -17], [-160, -17.6], [-154.6, -20], [-158, -24], [-184, -23], [-206, -24]], 2.8, { r: 1.5, b: 0.7, z: -16.8 }), g.box(-204, -198, -20, -11.6, 3, { z: -14.6, r: 0.4 }), g.pin(-160, -20.8, 3, 31.6)], g.grip(O, 'lines', [[-208, -15], [-190, -15], [-190, -26], [-208, -26]], { pitch: 1.4, depth: 0.45, border: false, side: -1 }));
g.part('Botão do carregador', [g.turn([[-17.4, 4.4], [-16.6, 5], [0, 5]], { seg: 32 }).rotate(0, -90, 0).move(-178.4, -47, 0), g.pin(-178.4, -47, 3.4, 29)], g.grip(O, 'checker', [[-185, -40], [-172, -40], [-172, -54], [-185, -54]], { pitch: 1.2, depth: 0.4, border: false }));
g.part('Pinos', [g.pin(-151, -31, 2.2, 31.4), g.pin(-238, -26, 2.6, 31.3), g.pin(-222, -31, 2, 31.3), g.pin(-240, -134, 2, 28.2)], esc);
g.part('Cão', g.plate([[-230, -26], [-236, -17], [-240, -9], [-242.6, -1.6], [-246, 1.6], [-249, 6], [-255, 9.4], [-261, 9], [-263.4, 5.4], [-261, 1], [-256, -2], [-252.6, -8], [-250, -16], [-246, -27]], 9.4, { r: 1.6, b: 1.1 }), g.grip(O, 'lines', [[-266, 12], [-253, 12], [-255, 0], [-266, 0]], { pitch: 1.3, depth: 0.5, border: false, angle: 40 }));
g.part('Gatilho', g.plate([...smooth2([[-143.6, -27], [-144.6, -36], [-147.4, -44], [-147.8, -51], [-145, -57], [-141.8, -60.4]], 5), [-143, -62], [-146, -61.6], ...smooth2([[-151, -57.4], [-155, -50.4], [-157, -42], [-157.8, -34], [-157.4, -27]], 5)], 8.4, { r: 0.6, b: 1.7, seg: 3 }), O);
// duas molas com as guias, debaixo do cano, que os braços do ferrolho apertam
g.part('Guias das molas', g.both((z) => g.turn([[-158, 2.2], [-62, 2.2], [-60, 1.8]], { y: -20.6, z: z * 7, seg: 20 })), esc);
g.part('Mola recuperadora', g.both((z) => g.spring(-157, -112, -20.6, 3.7, 0.6, 13, z * 7)), aco);
g.part('Mola da frente', g.both((z) => g.spring(-112, -72, -20.6, 3.7, 0.6, 12, z * 7)), aco);
g.part('Travessa das molas', g.both((s) => g.box(-101, -94.4, -25, -11.4, 3, { z: s * 13.6 - s * 2.4, r: 0.4 })).union(g.box(-101, -94.4, -25, -16.4, 23, { r: 0.4 }).subtract(g.both((z) => g.pin(0, 0, 2.6, 30).rotate(0, 90, 0).move(-98, -20.6, z * 7)))), esc);
g.part('Cápsula', g.cartridge('.50 AE', -152, 0).shell, g.brass());
g.joint('eixo_cano', -4, 0, 0, ['Cano', 'Massa de mira']); g.joint('eixo_mola', -157, -20.6, 0, ['Mola recuperadora', 'Guias das molas']); g.joint('eixo_mola_frente', -112, -20.6, 0, ['Mola da frente']); g.joint('eixo_capsula', -136, 0, 0, ['Cápsula']);

const P = g.pistolMag({ x: -207.6, y: -72, lean: 13, d: 44, w: 19.4, up: 55, down: 66, cal: '.50 AE', n: 7, bico: 2, look: O, furos: [[8, 0.5], [-8, 0.5], [-24, 0.5], [-40, 0.5]], furo: 3, reta: true, base: [[-26, -67.6], [26.4, -67.6], [28, -69.4], [27, -73], [-25, -73], [-27.6, -70.6]], bw: 30, baseLook: O });
g.pistolRig({
  ferrolho: ['Ferrolho', 'Cabeça do ferrolho', 'Extrator', 'Bloco do percussor', 'Alça de mira', 'Trava', 'Pontos da trava', 'Travessa das molas'], travel: 45, mag: P, frente: 268, mira: [-240, 23], mao: [-214, -86], ejecao: -178, kick: 3, boca: 0.4, trilho: [-76, 19], cano: {}, rate: 500,
  gatilho: { n: ['Gatilho'], x: -151, y: -31, pull: { rz: -15 } }, cao: { n: ['Cão'], x: -238, y: -26, rz: 34 }, retem: { n: ['Botão do carregador'], x: -178.4, y: -47, press: { z: 1.8 } }, retemFerrolho: { n: ['Retém do ferrolho'], x: -160, y: -20.8, rz: -5 }, desmonta: { n: ['Trava do cano'], x: -98, y: -22.4, fora: { rz: 90 } },
});
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ Punho: 0.08 });
