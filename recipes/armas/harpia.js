// HARPIA 5,56 (carabina de pistão, no estilo da HK416), 5,56×45 mm. 900 mm com a coronha aberta, cano de 368 mm, guarda-mão flutuante de quatro trilhos. Milímetros, x = 0 na frente da caixa superior.
const g = gun('Harpia', { finish: 'Anodizado', stock: 'Preto', stockColor: '#212325', wear: 0.3 });
const cor = param('cor', 'Preta', { options: ['Preta', 'Areia'], label: 'Cor' }), areia = cor === 'Areia';
const terra = (c) => mat({ color: c, rough: 0.5, metal: 0.25 }).glsl('float a=fbm(P*24.0,4), b=noise(P*2400.0); s.color*=1.0+0.08*a+0.05*b; s.rough=sat(s.rough+0.06*a+0.05*b);', {}, { label: 'Anodizado fosco' }).layer('cavitycolor', { color: '#1c140c', amount: 0.5 }).layer('edgewear', { color: '#b9b6ae', amount: 0.02 + g.wear * 0.2, metal: 1, rough: 0.4, scale: 5 }).layer('scratch', { amount: 0.1, scale: 3, depth: 0.12 }).name('Areia');
const M = areia ? terra('#8a775b') : g.metal(undefined, g.wear * 0.7), P0 = areia ? g.furniture('Areia') : g.furniture(), aco = g.steel('#85898c', 0.34), F = g.metal(undefined, g.wear * 0.4), S = (m, res = 0.6) => m.mesh({ res });
const pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
/* ---------- caixa superior, oca, com a janela de ejeção de verdade ---------- */
// seção forjada: saia reta embaixo, barriga redonda e ombro que sobe para o trilho
const ladoSup = [[12.7, -13], [12.7, -10.4], ...smooth2([[12.7, -10.4], [13.8, -8.2], [15.9, -5], [17.1, -1], [17.2, 3], [16.2, 7.4], [14.2, 11.4], [11.9, 14.6], [10.5, 17.4], [9.8, 21]], 6).slice(1)];
const secSup = [...ladoSup, ...ladoSup.slice().reverse().map(([z, y]) => [-z, y])];
let sup = g.bar(shape(secSup), -178, -4.5, { b: 0.8 }).union(
  g.bar(circle(17.6, 48), -198, -170, { b: 1 }), g.box(-198, -160, -13, 0, 25.4, { r: 1.2 }),
  // orelha da frente e a de trás descem para dentro da caixa inferior
  g.turn([[-16, 17.2], [-14, 18.2], [-0.8, 18.2], [0, 17.4]], { seg: 64 }));
sup = sup.subtract(g.bar(circle(12.95, 48), -205, 2), g.bar(rect(7.4, 9, 1).move(0, 14.4), -205, -14), g.box(-95, -20, -20, 0, 16),
  // janela: 64 × 17 mm, com o rebaixo onde a tampa encosta
  g.box(-90, -26, -7.4, 9.4, 14, { z: 17, r: 1.8 }), g.box(-95.6, -19.4, -9.6, 12, 3, { z: 18.1, r: 2.4 }));
// defletor de estojos e ressalto do botão auxiliar nascem da caixa com raio de forja
// (o alojamento do botão corre deitado, abrindo 14° para fora na traseira)
const naAux = (m) => m.rotate(0, 13.8, 0).move(-160, 1.7, 14);
let relevo = sdf.cylinder(16.5, 92).rotate(0, 0, 90).move(-142, 1, 0)
  .add(sdf.extrude(shape([[-98.4, 18.6], [-111, 20.4], [-115.4, 18], [-117, 9.4], [-121, 3], [-115.6, -1], [-98.6, -8]]).round(1.8), 46, 1.6).move(108, 0, 0).rotate(0, 7, 0).move(-108, 0, 0), 2.6)
  .add(naAux(sdf.cylinder(6.6, 47, 1).rotate(0, 0, 90)), 3)
  .and(sdf.box(92, 60, 40, 0).move(-141, 5, 33), 0.3);
g.part('Caixa superior', [sup.bevel({ width: 0.45, segments: 2, angle: 40 }), S(relevo, 0.55)], g.hollow(M, -196, -4, -11, 18, 14.2));
g.part('Botão auxiliar', naAux(g.turn([[-40.6, 5.4], [-39.8, 6.9], [-36.6, 7], [-36, 5.2], [-20, 5.2]], { seg: 48 })), F);
g.part('Trilho superior', g.rail(-167, -0.6, 22.3, { base: 3 }), g.mark(M, 'T1', -160, 25.2, 10.6, 4, {}));
// a tampa fica aberta em repouso, como numa arma já armada; a animação "Tampa da janela" fecha e abre
const aberta = (m) => m.move(0, 8.4, -18).rotate(168, 0, 0).move(0, -8.4, 18);
g.part('Tampa da janela', [
  // chapa com dois painéis estampados e, no meio, a caixinha do fecho de mola
  g.plate([[-93.6, -8], [-21.4, -8], [-21.4, 9.6], [-93.6, 9.6]], 1.4, { r: 3, b: 0.4, z: 17.6 }).subtract(...[[-91.4, -65], [-50, -23.6]].map(([a, b]) => g.plate([[a, -5], [b, -5], [b, 7.4], [a, 7.4]], 1, { r: 2.6, b: 0, z: 18.6 }))), ...[[-90.4, -66], [-49, -24.6]].map(([a, b]) => g.plate([[a, -4], [b, -4], [b, 6.4], [a, 6.4]], 1.3, { r: 2, b: 0.5, z: 18 })),
  g.box(-62.6, -52.4, -2.6, 7, 5, { z: 15.6, r: 0.8 }), g.turn([[-93, 2.1], [-66.6, 2.1]], { y: -8.4, z: 18, seg: 20 }), g.turn([[-48.4, 2.1], [-22, 2.1]], { y: -8.4, z: 18, seg: 20 }),
].map(aberta), M);
g.part('Eixo da tampa', [g.turn([[-97, 1.25], [-18.4, 1.25]], { y: -8.4, z: 18, seg: 16 }), g.spring(-66, -49, -8.4, 1.9, 0.35, 11, 18), ...[-98.4, -19.6].map((x) => g.box(x, x + 3, -11, -5.6, 4, { z: 17, r: 0.8 }))], F);
/* ---------- alavanca de armar em T ---------- */
g.part('Alavanca de armar', [
  g.box(-196, -52, 12.6, 17.6, 6.6, { r: 0.6 }), g.box(-206, -192, 12.2, 19.6, 13, { r: 1 }),
  extrudeShape(shape([[-206, -20], [-201, -21.4], [-197, -20.6], [-194.6, -10], [-194.6, 13], [-197, 19], [-205, 19], [-207.4, 12], [-207.4, -12]]).round(1.2), 6.4, { axis: 'y', bevel: 1.1, bevelSegments: 3 }).move(0, 16, 0),
], F);
g.part('Trava da alavanca', [extrudeShape(shape([[-206.6, -23.4], [-201, -24.4], [-194.4, -22.6], [-189, -13.6], [-189.6, -10.4], [-193.4, -11.6], [-197, -17], [-206.6, -17]]).round(1), 5, { axis: 'y', bevel: 0.9, bevelSegments: 2 }).move(0, 16, 0).subtract(...[0, 1, 2, 3].map((i) => g.box(-206 + i * 2.6, -204.8 + i * 2.6, 10, 22, 2, { z: -24.2 }))), cylinder(1.5, 7.4, { segments: 20, bevel: 0.3 }).move(-196.6, 16, -13.4)], F);
/* ---------- ferrolho e transportador, por dentro da caixa ---------- */
let car = g.turn([[-206, 11.4], [-205, 12.4], [-176, 12.5], [-175.4, 11.6], [-170, 11.6], [-169.4, 12.5], [-41, 12.5], [-40, 11.6]], { seg: 64, bore: 6.2 })
  .subtract(g.box(-206, -100, -14, -3, 9), g.box(-96, -36, -14, -7.4, 16), ...Array.from({ length: 11 }, (_, i) => g.box(-151 + i * 3.4, -149.4 + i * 3.4, -3, 4, 3, { z: 12.8 })), ...[-73.5, -67].map((x) => g.turn([[0, 1.7], [6, 1.7]], { seg: 16 }).rotate(0, -90, 0).move(x, 2.4, 9)), g.box(-62, -50, 3, 12, 6, { z: 11, r: 2 }));
g.part('Transportador do ferrolho', [car, g.box(-86, -50, 12, 17, 7, { r: 1 }), g.turn([[-50, 3.4], [-26, 3.4], [-25, 3]], { y: 14.8, seg: 24, bore: 2.2 }), ...[-79, -70].map((x) => g.turn([[0, 2.3], [2.4, 2.3]], { seg: 20, bore: 1.1 }).rotate(0, 0, 90).move(x, 16.4, 0))], g.hollow(aco, -205, -40, -6, 6, 6));
g.part('Ferrolho', [g.turn([[-60, 6.1], [-31, 6.6], [-30.4, 7.6], [-27.4, 7.6], [-27, 6.4], [-24, 6.4]], { seg: 48 }), ...[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5].map((a) => g.box(-24.6, -17.6, 5, 9.4, 4.2, { r: 0.5 }).rotate(a, 0, 0)), g.turn([[-24.4, 6.6], [-17.6, 6.6]], { bore: 4.9, seg: 40 }), g.box(-52, -20, 5.2, 7, 4.4, { r: 0.5 }).rotate(90, 0, 0)], aco);
/* ---------- caixa inferior, com o poço do carregador vazado ---------- */
// contorno tirado da foto oficial: boca do poço caindo para trás e o vão do gatilho com a base reta
const perInf = [[-2.4, -13.2], [-2.6, -22.4], [-6, -27.4], [-14.4, -28.4], [-17.4, -33], [-17.6, -58], [-15.4, -61.6], [-15.6, -65], [-84, -78.6], [-90.4, -79], [-91.6, -77.4], [-91.6, -74.6], [-88.6, -72], [-86.4, -65], [-86.6, -56.6], [-90, -50.4], [-97, -47.9], [-124, -47.9], [-130.6, -50.4], [-134.2, -57], [-134.2, -68], [-131.6, -73.6], [-128.4, -75.2], [-128.4, -79.6], [-140.9, -79.6], [-140.9, -47.9], [-177.6, -47.9], [-179.6, -43.6], [-185, -39], [-193, -35.4], [-201.6, -33.2], [-201.6, -13.2]];
let inf = g.plate(perInf, 22.4, { r: 1.2, b: 1, seg: 2 }).subtract(g.both((s) => g.box(-140.6, -88, -90, -50.6, 8, { z: 11.4 * s, r: 1.6 }))).union(
  g.plate([[-17.2, -30], [-16.6, -64], [-84.4, -77.4], [-84.6, -52], [-80.6, -49], [-73.4, -48], [-72.6, -27], [-70, -23], [-24, -23]], 28.8, { r: 2.4, b: 2.4, seg: 4 }),
  g.turn([[-203, 18], [-202.2, 18.8], [-195, 18.8], [-184, 12]], { seg: 64 }), 
  // lábio reforçado da boca do poço
  g.plate([[-14.8, -60], [-15.2, -65.6], [-85.6, -79.6], [-85.6, -74.2]], 30.6, { r: 1.6, b: 1.5, seg: 3 }),
  // cordão redondo que acompanha a junta e muro em volta do botão do carregador
  g.turn([[-96.4, 2.6], [-95.4, 4], [-17, 4], [-16, 2.8]], { y: -18.8, z: 10.6, seg: 40 }), g.turn([[-77, 2.6], [-76, 4], [-17, 4], [-16, 2.8]], { y: -18.8, z: -10.6, seg: 40 }),
  g.plate([[-96.8, -24.6], [-79, -24.6], [-79, -48.4], [-96.8, -48.4]], 5, { r: 2.4, b: 1.6, seg: 3, z: 12.4 }), g.plate([[-92, -14], [-74, -14], [-74, -25], [-92, -25]], 4, { r: 2, b: 1.2, z: -12.2 }));
inf = inf.subtract(g.bar(circle(14.4, 48), -212, -150), g.box(-81.6, -18.8, -95, -10, 23.2, { r: 1.6 }), g.box(-172, -94, -40, -10, 17.6, { r: 2 }), g.box(-124, -100, -60, -38, 8.4, { r: 1 }), g.box(-16.4, -1, -40, -10, 13), g.box(-180, -162, -29, -10, 13),
  g.plate([[-92.6, -27.8], [-84.8, -27.8], [-84.8, -41.8], [-92.6, -41.8]], 14, { r: 3.8, b: 0, z: 14 }), g.box(-88, -80, -40, -13, 5, { z: -13.4 }));
let mInf = g.hollow(M, -81.8, -18.6, -80, -9, 11.9);
mInf = g.brand(mInf, -50, -45.6, -14, 54, { model: 'HARPIA', cal: '5,56x45', serial: 'FB-26-013', fill: areia ? '#1b1a17' : '#b9bab5' });
mInf = g.mark(g.mark(g.mark(mInf, 'S', -134, -27.6, -11.2, 2.4), '1', -152, -22.6, -11.2, 2, { fill: '#c0392b' }), 'A', -167, -30, -11.2, 2.4, { fill: '#c0392b' });
g.part('Caixa inferior', inf.bevel({ width: 0.45, segments: 2, angle: 42 }), mInf);
g.part('Pinos', [pino(-10.2, -20.2, 5, 26.4, { b: 1.4 }), pino(-172, -20.2, 5, 27, { b: 1.4 }), pino(-123, -37.8, 1.95, 23.2), pino(-102, -29.6, 1.95, 23.2), pino(-151.8, -17.7, 1.3, 23)], g.metal(undefined, 0));
g.part('Botão do carregador', [g.plate([[-92.2, -28.2], [-85.2, -28.2], [-85.2, -41.4], [-92.2, -41.4]], 7, { r: 3.4, b: 0.7, seg: 3, z: 12 }), cylinder(2, 20, { segments: 16 }).rotate(90, 0, 0).move(-88.7, -34.8, 2)], g.grip(F, 'bars', [[-93, -28], [-84, -28], [-84, -42], [-93, -42]], { pitch: 1.5, border: false, side: 1 }));
g.part('Barra do retém', [g.plate([[-92, -31], [-74, -31], [-72.4, -33], [-72.4, -37], [-74, -38.6], [-92, -38.6]], 2.6, { r: 1.4, b: 0.6, z: -12.6 })], F);
g.part('Retém do ferrolho', [g.plate([[-89, -15.6], [-78.4, -15.6], [-78.4, -23.4], [-80.4, -25], [-80.8, -37.4], [-87, -37.4], [-87.4, -25], [-89, -23.4]], 3, { r: 1.2, b: 0.8, z: -14.2 }), g.box(-88.8, -78.6, -24, -15.8, 4.6, { z: -15.2, r: 1.2 }), g.box(-87.4, -80.4, -22, -11.6, 3, { z: -11, r: 0.4 })], g.grip(F, 'bars', [[-88.4, -16], [-79, -16], [-79, -23.6], [-88.4, -23.6]], { pitch: 1.7, border: false, side: -1 }));
// seletor: alavanca comprida na esquerda; na direita, a gota indicadora com a alavanca curta
const haste = g.plate([[-155.6, -29.1], [-151, -28.3], [-145, -29.1], [-136.6, -30.9], [-134.4, -32.5], [-136.6, -34.3], [-146, -36.3], [-151, -37.1], [-155.6, -36.3], [-157.2, -32.7]], 3.8, { r: 1.6, b: 1.1, seg: 3, z: -14 });
g.part('Seletor', [cylinder(4.7, 25.6, { segments: 36, bevel: 0.4 }).rotate(90, 0, 0).move(-152, -32.7, 0), haste,
  extrudeShape(circle(5.6, 40).union(shape([[-1, 5.4], [-8, 0], [-1, -5.4]])), 2.4, { axis: 'z', bevel: 0.4 }).move(-152, -32.7, 12.6), g.turn([[0, 2.9], [1, 2.9], [1.4, 2.4]], { seg: 24, bore: 1.3 }).rotate(0, -90, 0).move(-152, -32.7, 13.6),
  g.plate([[-149, -30.6], [-139.4, -30.6], [-137.4, -32.7], [-139.4, -34.8], [-149, -34.8]], 4.4, { r: 1.4, b: 1.1, seg: 3, z: 14.6 })], F);
g.part('Gatilho', g.trigger(-117.5, -44, { h: 29, w: 6.4, curve: 5, d: 7 }), F);
g.part('Guarda-mato', [g.plate([[-91, -75.4], [-129.4, -75.4], [-129.4, -78.6], [-91, -78.6]], 12.6, { r: 0.8, b: 0.8, seg: 3 }), pino(-134.4, -75.8, 1.7, 15.6), pino(-88.2, -75.6, 1.7, 15.6)], M);
/* ---------- carregador STANAG de 30 tiros ---------- */
const c = g.mag({ x: -50.2, y: -14, len: 186, d: 61.4, w: 22.4, lean: 1.6, straight: 62, radius: 390, steps: 40,
  sec: shape([[-8.4, -30.7], [8.4, -30.7], [11.2, -28], [11.2, 25], [9.4, 29.2], [6.4, 30.7], [-6.4, 30.7], [-9.4, 29.2], [-11.2, 25], [-11.2, -28]]), foot: [4.4, 1.6],
  lines: [...[-19.6, 19.6].map((u) => ({ p: Array.from({ length: 21 }, (_, i) => [lerp(24, 174, i / 20), u]), w: 4.6, h: 0.9 })), ...[70, 92, 114].map((q) => ({ p: [[q, -10], [q + 13, 0], [q, 10]], w: 4, h: 0.85 }))] });
g.part('Carregador', [c.body, c.foot, g.box(-80.6, -20, -18, -9.4, 21.6, { r: 1 }).subtract(g.box(-78.8, -13, -40, 0, 18.6)), g.both((s) => g.plate([[-78.6, -10.4], [-53, -10.4], [-45, -13], [-45, -15], [-78.6, -15]], 3.4, { b: 0.5, z: 8.9 * s }))], g.metal('Anodizado', 0.05));
const r1 = g.round(-78.2, -13.4, -2.6, { r: 4.75, len: 44.7, bullet: 2.84, tip: 12.4, neck: 3.2 }), r2 = g.round(-78, -20.6, 3.4, { r: 4.75, len: 44.7, bullet: 2.84, tip: 12.4, neck: 3.2 });
g.part('Estojos no carregador', [r1.shell, r2.shell], g.brass());
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(-17.4, 0, 0, { r: 4.75, len: 44.7, bullet: 2.84, tip: 12.4, neck: 3.2 }).shell, g.brass());
/* ---------- punho com o bojo da palma e a tampa embaixo ---------- */
let p = g.post([[-140, -226, -170, 29, 3], [-133, -224.6, -165.6, 30, 3], [-120, -218.6, -159, 31, 2.7], [-108, -212.6, -154.6, 31.4, 2.6], [-96, -205.8, -151, 31, 2.6], [-85, -198.4, -147.6, 29.6, 2.7], [-73, -188, -142, 27.4, 3], [-62, -180.4, -140.9, 25.4, 3.6], [-47.9, -178, -140.9, 23.4, 4]], { cap: [2.4, 0], steps: 8, seg: 88 });
p = p.warp((v) => [v.x, v.y - (v.x + 199) * 0.2 * (1 - smoothstep(-140, -104, v.y)), v.z]);
g.part('Punho', p, g.grip(g.grip(P0, 'stipple', [[-176, -78], [-160, -84], [-170, -122], [-196, -128], [-206, -118]], { pitch: 1.3 }), 'bars', [[-190, -66], [-179, -70], [-207, -132], [-222, -126]], { pitch: 2.6, border: false }));

/* ---------- tubo da coronha e porca ---------- */
g.part('Tubo da coronha', [g.turn([[-420, 12.6], [-418.6, 14.55], [-199, 14.55]], { seg: 64 }), g.box(-418, -229, -18.4, -11, 10.6, { r: 0.8 }).subtract(...[0, 1, 2, 3, 4, 5].map((i) => g.turn([[0, 2.9], [9, 2.9]], { seg: 20 }).rotate(0, 0, 90).move(-268 - i * 26, -19, 0)))], F);
g.part('Porca do tubo', [g.turn([[-219, 16.8], [-218, 18], [-208.6, 18], [-207.4, 17]], { seg: 72, bore: 14.4 }).subtract(...[0, 60, 120, 180, 240, 300].map((a) => g.box(-221, -213.6, 14, 24, 5).rotate(a, 0, 0))), g.plate([[-207.2, 17.4], [-203.2, 17.4], [-203.2, -21], [-207.2, -21]], 33, { r: 0.8, b: 0.6 }).intersect(g.bar(circle(19.6, 60).union(rect(14, 10).move(0, -17)), -214, -194)), g.wire([[-205.2, -10, -15], [-205.2, -12, -23], [-205.2, -20, -26], [-205.2, -28, -22], [-205.2, -25, -14], [-205.2, -15, -12]], 1.7, { closed: true, seg: 14 })], F);

/* ---------- cano, pistão, bloco de gases com a massa rebatível ---------- */
g.part('Cano', g.barrel([[-19, 12.6], [0, 12.6], [2, 12.4], [40, 12.4], [44, 10.2], [232, 9.6], [236, 9.4], [262, 9.4], [264, 8.9], [331, 8.7], [333, 6.4], [347, 6.4]], 5.56), F);
g.birdcage(333.4, { len: 46.6, r: 11.2 });
g.part('Arruela', g.turn([[330.4, 10.6], [333.2, 10.6]], { bore: 6.6, seg: 40 }), F);
g.part('Haste do pistão', g.turn([[-10, 4], [226, 4], [227, 6.4], [236, 6.4]], { y: 19, seg: 32 }), aco);
g.part('Bloco de gases', [g.turn([[236, 12.4], [237, 13.6], [265, 13.6], [266, 12.4]], { seg: 56, bore: 9.2 }), g.bar(shape([[-9, 0], [9, 0], [9.4, 20], [8, 29], [-8, 29], [-9.4, 20]]).round(1.4), 236, 262, { b: 1 }).subtract(g.bar(circle(9.2, 40), 230, 270)), g.turn([[262, 6.6], [268, 6.6], [269, 5.8]], { y: 19, seg: 40 }), g.plate([[240, -10], [240, -19], [243, -22], [252, -22], [255, -19], [255, -10]], 8, { r: 1.4, b: 1 }).subtract(g.pin(247.6, -16.8, 2.4, 20, { b: 0 })), pino(243, -8, 1.6, 21), pino(258, -8, 1.6, 21)], F);
g.part('Orelhas da massa', [g.both((s) => g.plate([[238, 27], [238, 36], [241, 40], [252, 40], [255, 36], [255, 27]], 3, { r: 1.4, b: 0.7, z: 7.6 * s })), pino(246.5, 35, 2, 20, { b: 0.4 })], F);
g.part('Massa de mira', [g.plate([[242, 31], [251, 31], [250, 52], [243, 52]], 11.4, { r: 1.4, b: 0.9 }).subtract(g.box(236, 256, 41, 60, 6.4, { r: 1 })), g.turn([[0, 2.6], [6, 2.6], [6.6, 1.1], [22, 1]], { seg: 24 }).rotate(0, 0, 90).move(246.5, 40, 0), g.turn([[-4.6, 11.2], [-4, 11.8], [4, 11.8], [4.6, 11.2]], { seg: 64, bore: 9.6 }).move(246.5, 62, 0)], F);

/* ---------- guarda-mão flutuante, na mesma altura do trilho da caixa ---------- */
const X0 = 0.8, X1 = 231, cas = shape([[-10, 22.3], [10, 22.3], [18.6, 17], [22.2, 8], [22.2, -14], [17.6, -24], [10.6, -27.4], [-10.6, -27.4], [-17.6, -24], [-22.2, -14], [-22.2, 8], [-18.6, 17]]).round(2), oca = shape([[-8.4, 25.4], [8.4, 25.4], [15.6, 14.4], [18.8, 6.6], [18.8, -12.6], [15.2, -20.6], [9.4, -23.6], [-9.4, -23.6], [-15.2, -20.6], [-18.8, -12.6], [-18.8, 6.6], [-15.6, 14.4]]).round(2);
const rasgo = (x, y, l, h, z, a) => extrudeShape(shape([[-l / 2 - 1.6, -h / 2], [l / 2 - 3.4, -h / 2], [l / 2 + 1.6, h / 2], [-l / 2 + 3.4, h / 2]].map(([p, q]) => [p, a > 0 ? -q : q])).round(1.5), 14, { axis: 'y' }).move(0, -7, 0).rotate(a, 0, 0).move(x, y, z);
g.part('Guarda-mão', [g.bar(cas, X0, X1, { b: 0.8 }).subtract(g.bar(oca, X0 + 26, X1 + 2), g.bar(circle(13.2, 48), X0 - 2, X0 + 30), g.bar(circle(7.4, 40).move(0, 19), X0 - 2, X0 + 30), ...[1, -1].flatMap((s) => [...Array.from({ length: 6 }, (_, i) => rasgo(48 + i * 31, 12.6, 22, 6.6, 20.4 * s, 66 * s)), ...Array.from({ length: 6 }, (_, i) => rasgo(48 + i * 31, -19.4, 22, 6.6, 20 * s, 115 * s))])), g.rail(X0, X1, 22.3, { base: 3 }), g.both((s) => g.rail(X0 + 24, X1 - 1, -3, { side: s > 0 ? 'right' : 'left', z: 21.8 * s, base: 1 })), g.rail(X0 + 24, X1 - 1, -26.8, { side: 'down', base: 1 })], g.brand(g.brand(M, 13, 3, 22.2, 13, { look: 'emblema', fill: areia ? '#1b1a17' : '#b9bab5' }), 13, 3, -22.2, 13, { look: 'emblema', fill: areia ? '#1b1a17' : '#b9bab5' }));
g.part('Parafuso do guarda-mão', [g.pin(14, -15.6, 4.6, 45.6, { b: 0.8 }), g.screw(14, -15.6, 22.8, 3.4, 'hex')], F);

/* ---------- alça de mira de tambor ---------- */
g.part('Base da alça', [g.box(-166, -134, 24.6, 33, 25, { r: 1 }).subtract(g.rail(-180, -120, 22.3, { base: 3 })), g.plate([[-164, 32], [-136, 32], [-138, 39], [-146, 44], [-158, 44], [-163, 40]], 21, { r: 2, b: 1.6, seg: 3 }), g.turn([[0, 6.4], [0.8, 7], [6, 7], [6.8, 6]], { seg: 36 }).subtract(g.box(4, 9, -0.9, 0.9, 20)).rotate(0, -90, 0).move(-150, 29, 12)], F);
g.part('Tambor da alça', g.turn([[-9, 12.4], [-8, 13.4], [-3, 13.4], [-2.6, 12.6], [7, 12.6], [8.6, 11]], { seg: 72 }).subtract(...Array.from({ length: 28 }, (_, i) => cylinder(0.7, 6, { segments: 8 }).rotate(0, 0, 90).move(-5.6, 13.4, 0).rotate(i * (360 / 28), 0, 0)), ...[0, 90, 180, 270].map((a) => g.turn([[-16, 1.7], [16, 1.7]], { seg: 24 }).rotate(0, 0, 12).move(-1.5, 7.4, 0).rotate(a, 0, 0))).rotate(0, 0, -12).move(-151, 55, 0), F);

/* ---------- coronha com os dois compartimentos ---------- */
const sB = [[8, 21], [14, 18.4], [19.6, 9], [22.6, -3], [23, -13], [20, -22], [13, -26]], lado = smooth2(sB, 6);
let bojo = g.bar(shape([...lado, ...lado.slice().reverse().map(([z, y]) => [-z, y])]), -506, -338, { b: 1.6 }).subtract(g.plate([[-342, 30], [-320, 30], [-320, -40], [-360, -40]], 80));
let bot = g.plate([[-508, 20], [-340, 20], [-336, 12], [-342, -14], [-352, -28], [-424, -31], [-440, -37], [-458, -54], [-478, -86], [-486, -101], [-508, -104]], 27, { r: 4, b: 5, seg: 4 })
  .subtract(g.plate([[-497, -36], [-478, -36], [-468, -44], [-476, -54], [-486, -80], [-497, -84]], 60, { r: 3.4, b: 0 }));
g.part('Coronha', bojo.union(bot).subtract(g.bar(circle(15, 56), -430, -300), g.box(-430, -300, -19.4, -10, 11.6)).bevel({ width: 0.6, segments: 2, angle: 48 }), P0);
g.part('Tampas da coronha', g.both((s) => join([g.turn([[-352, 7.6], [-337, 7.6], [-335, 6]], { y: -10, z: 13.4 * s, seg: 44 }), g.box(-336, -333, -11.4, -8.6, 9, { z: 13.4 * s, r: 0.8 })])), P0);
g.part('Soleira', g.plate(smooth2([[-505, 16], [-505, -100], [-509, -105.6], [-514, -103], [-517.4, -84], [-519.6, -52], [-519.6, -28], [-517.6, 2], [-514.4, 19], [-509, 22]], 6, true), 40, { b: 5, seg: 5 }), g.grip(g.rubber(), 'bars', [[-522, 14], [-508, 14], [-508, -98], [-522, -98]], { pitch: 5, border: false }));
g.part('Alavanca da coronha', [g.plate([[-420, -30], [-366, -28], [-358, -32], [-360, -37], [-372, -39], [-408, -38.6], [-420, -35]], 13, { r: 1.8, b: 1.4, seg: 3 }), g.pin(-372, -33, 2.4, 15)], F);

/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -50.2, -20, 0, ['Carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -40, 0, 0, ['Transportador do ferrolho', 'Ferrolho']);
g.joint('eixo_trava_alavanca', -196.6, 16, -13.4, ['Trava da alavanca']);
g.joint('eixo_alavanca', -200, 16, 0, ['Alavanca de armar', 'eixo_trava_alavanca']);
g.joint('eixo_tampa', -57.5, -8.4, 18, ['Tampa da janela']);
g.joint('eixo_gatilho', -113.5, -37.8, 0, ['Gatilho']);
g.joint('eixo_seletor', -152, -32.7, 0, ['Seletor']);
g.joint('eixo_retem', -88.7, -34.8, 13, ['Botão do carregador', 'Barra do retém']);
g.joint('eixo_retem_ferrolho', -83.8, -27, -13, ['Retém do ferrolho']);
g.joint('eixo_coronha', -420, 0, 0, ['Coronha', 'Tampas da coronha', 'Soleira', 'Alavanca da coronha']);
g.joint('eixo_massa', 246.5, 35, 0, ['Massa de mira']);
g.joint('eixo_tambor', -151, 55, 0, ['Tambor da alça']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 380, 0);
g.socket('soquete_ejecao', -58, 2, 18);
g.socket('soquete_mira', -151, 62);
g.socket('soquete_punho_frente', 150, -36);
g.socket('soquete_laser', 120, -3, -31);
g.socket('soquete_mao_direita', -180, -80);
g.socket('soquete_mao_esquerda', 150, -34);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -28 }, { y: -110, x: -4 }, { y: -240, x: -14, rz: -6 }, { y: -430, x: -34, rz: -16 }], seat: { y: -6 } },
  bolt: { joint: 'eixo_ferrolho', travel: 90, over: 4, lock: true, label: 'Puxar a alavanca de armar', hand: { eixo_alavanca: { x: -90 }, eixo_trava_alavanca: { ry: -14 } }, held: { eixo_retem_ferrolho: { rx: -9 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -14 } },
  latch: { joint: 'eixo_retem', press: { z: -2.6 } },
  select: { joint: 'eixo_seletor', fire: { rz: 90 }, auto: { rz: 180 }, stops: [{ rz: 90 }, { rz: 180 }] },
  shell: { joint: 'eixo_capsula', at: { x: -58, y: 2, z: 16 }, speed: [-0.5, 1.5, 3] },
  rate: 850, auto: true, kick: 0.8, tilt: { rx: 34, rz: 8 },
});
g.anim('Regular a coronha', { cues: [[0.4, 'clique'], [1.4, 'clique']] }, { eixo_coronha: [[0, { x: 0 }], [0.4, { x: 103 }], [1, { x: 103 }], [1.4, { x: 0 }]] });
g.anim('Dobrar a massa de mira', {}, { eixo_massa: [[0, { rz: 0 }], [0.35, { rz: -90 }], [1.2, { rz: -90 }], [1.6, { rz: 0 }]] });
g.anim('Girar a alça de mira', { cues: [[0.3, 'clique'], [1.1, 'clique']] }, { eixo_tambor: [[0, { rx: 0 }], [0.3, { rx: 90 }], [0.8, { rx: 90 }], [1.1, { rx: 0 }]] });
// clarão, bala, cápsula e sons de manuseio; o disparo usa o cano e a cadência desta arma
kitArma('m4a1');
som('Disparo', { modelo: 'm4a1', cano: 368, cadencia: 850, quando: ['tiro'] });
