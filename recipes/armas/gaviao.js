// GAVIÃO 5,56 (fuzil longo de alça de transporte, no estilo do M16A4), 5,56×45 mm. 1.006 mm no total, cano de 508 mm, guarda-mão de quatro trilhos e alça destacável. Milímetros, x = 0 na frente da caixa superior.
const g = gun('Gavião', { finish: 'Anodizado', stock: 'Preto', stockColor: '#232527', wear: 0.34 });
const M = g.metal(undefined, g.wear * 0.7), aco = g.steel('#85898c', 0.34), F = g.metal(undefined, g.wear * 0.4), S = (m, res = 0.6) => m.mesh({ res });
const tampas = param('tampas', true, { label: 'Tampas nos trilhos' }), pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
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
g.part('Caixa superior', [sup.bevel({ width: 0.45, segments: 2, angle: 40 }), S(relevo, 0.55)], g.hollow(g.metal(undefined, g.wear * 0.4), -196, -4, -11, 18, 14.2));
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
], M);
g.part('Trava da alavanca', [extrudeShape(shape([[-206.6, -23.4], [-201, -24.4], [-194.4, -22.6], [-189, -13.6], [-189.6, -10.4], [-193.4, -11.6], [-197, -17], [-206.6, -17]]).round(1), 5, { axis: 'y', bevel: 0.9, bevelSegments: 2 }).move(0, 16, 0).subtract(...[0, 1, 2, 3].map((i) => g.box(-206 + i * 2.6, -204.8 + i * 2.6, 10, 22, 2, { z: -24.2 }))), cylinder(1.5, 7.4, { segments: 20, bevel: 0.3 }).move(-196.6, 16, -13.4)], M);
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
mInf = g.brand(mInf, -50, -45.6, -14, 54, { model: 'GAVIÃO', cal: '5,56x45', serial: 'FB-26-012' });
mInf = g.mark(g.mark(g.mark(mInf, 'SEG', -134, -27.6, -11.2, 7), '1', -152, -21, -11.2, 1.6), '3', -168, -29.4, -11.2, 2.4);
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
/* ---------- punho A2 ---------- */
let p = g.post([[-137.7, -228.4, -171.4, 27.4, 3], [-130, -225, -165.6, 28, 3], [-118, -216.6, -157.8, 28, 2.8], [-108, -211, -153.4, 27.8, 2.8], [-101.4, -207, -149, 27.4, 2.8], [-97, -204.6, -150.6, 27.2, 2.8], [-91, -201, -151.6, 27, 2.8], [-85, -196.6, -147.6, 26.4, 2.9], [-79, -191.4, -141.6, 25.6, 3], [-70, -183.6, -140.9, 24.6, 3.4], [-60, -179.4, -140.9, 23.8, 3.8], [-47.9, -177.6, -140.9, 23.2, 4]], { cap: [2.4, 0], steps: 8, seg: 88 });
// sola inclinada: a traseira fica mais alta que a frente
p = p.warp((v) => [v.x, v.y - (v.x + 199) * 0.27 * (1 - smoothstep(-137.7, -104, v.y)), v.z]);
g.part('Punho', p, g.grip(g.furniture(), 'checker', [[-178, -73], [-162, -80], [-181, -134], [-212, -126]], { pitch: 1.5 }));
/* ---------- carregador STANAG de 30 tiros ---------- */
const c = g.mag({ x: -50.2, y: -14, len: 186, d: 61.4, w: 22.4, lean: 1.6, straight: 62, radius: 390, steps: 40,
  sec: shape([[-8.4, -30.7], [8.4, -30.7], [11.2, -28], [11.2, 25], [9.4, 29.2], [6.4, 30.7], [-6.4, 30.7], [-9.4, 29.2], [-11.2, 25], [-11.2, -28]]), foot: [4.4, 1.6],
  lines: [...[-19.6, 19.6].map((u) => ({ p: Array.from({ length: 21 }, (_, i) => [lerp(24, 174, i / 20), u]), w: 4.6, h: 0.9 })), ...[70, 92, 114].map((q) => ({ p: [[q, -10], [q + 13, 0], [q, 10]], w: 4, h: 0.85 }))] });
g.part('Carregador', [c.body, c.foot, g.box(-80.6, -20, -18, -9.4, 21.6, { r: 1 }).subtract(g.box(-78.8, -13, -40, 0, 18.6)), g.both((s) => g.plate([[-78.6, -10.4], [-53, -10.4], [-45, -13], [-45, -15], [-78.6, -15]], 3.4, { b: 0.5, z: 8.9 * s }))], g.metal('Anodizado', 0.05));
const r1 = g.round(-78.2, -13.4, -2.6, { r: 4.75, len: 44.7, bullet: 2.84, tip: 12.4, neck: 3.2 }), r2 = g.round(-78, -20.6, 3.4, { r: 4.75, len: 44.7, bullet: 2.84, tip: 12.4, neck: 3.2 });
g.part('Estojos no carregador', [r1.shell, r2.shell], g.brass());
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(-17.4, 0, 0, { r: 4.75, len: 44.7, bullet: 2.84, tip: 12.4, neck: 3.2 }).shell, g.brass());
/* ---------- cano de 508 mm, bloco da massa forjado e quebra-chama ---------- */
g.part('Cano', g.barrel([[-19, 12.6], [0, 12.6], [2, 11.9], [30, 11.9], [32, 8.8], [317, 8.6], [319, 9.52], [354, 9.52], [356, 9.3], [471, 9.3], [472.4, 6.4], [487, 6.4]], 5.56), F);
g.birdcage(473.4, { len: 44 });
g.part('Arruela', g.turn([[470.4, 10.6], [473.2, 10.6]], { bore: 6.6, seg: 40 }), F);
g.part('Tubo de gases', g.turn([[-16, 2.35], [326, 2.35]], { y: 17, seg: 18 }), aco);
const X = 320;
let fsb = g.plate([[X, 4], [X + 0.4, 17], [X + 3.6, 24.6], [X + 11.6, 54], [X + 11.6, 69], [X + 14, 71.4], [X + 22.6, 71.4], [X + 25, 69], [X + 25.6, 54], [X + 33, 21], [X + 33, 4]], 15.6, { r: 1.4, b: 1.5, seg: 3 })
  .subtract(g.plate([[X + 9.4, 20.6], [X + 16, 46], [X + 21.4, 46], [X + 26.8, 20.6]], 30, { r: 2, b: 0 }), g.box(X - 4, X + 40, 57.4, 80, 9.2, { r: 1.2 }), g.both((s) => g.plate([[X - 3, 28], [X + 38, 28], [X + 38, 53], [X - 3, 53]], 5, { r: 3, b: 1.6, seg: 3, z: 8.6 * s })))
  .union(...[[0, 11], [22, 33]].map(([a, b]) => g.turn([[X + a, 12.6], [X + a + 0.8, 13.4], [X + b - 0.8, 13.4], [X + b, 12.6]], { seg: 48 })),
    // suporte da baioneta e orelha da bandoleira
    g.plate([[X + 23, -8], [X + 23, -21], [X + 25, -23], [X + 38, -23], [X + 40.4, -20.6], [X + 40.4, -17], [X + 36, -15.4], [X + 33, -8]], 10.6, { r: 1, b: 0.9 }), g.plate([[X + 1.4, -8], [X + 1.4, -17.6], [X + 4, -20], [X + 8, -20], [X + 10.4, -17.6], [X + 10.4, -8]], 8.6, { r: 1, b: 0.9 }))
  .subtract(g.bar(circle(9.4, 40), X - 6, X + 46), g.box(X + 28.4, X + 33.4, -19, -15.4, 20), g.pin(X + 5.9, -15.6, 1.7, 20, { b: 0 }));
g.part('Bloco da massa', fsb.bevel({ width: 0.4, segments: 2, angle: 46 }), F);
g.part('Pinos do bloco', [pino(X + 5.6, -11.6, 1.6, 15), pino(X + 27.6, -11.6, 1.6, 15)], aco);
g.part('Massa de mira', [g.turn([[0, 3.4], [2, 3.4], [2.6, 1.05], [12.4, 0.95]], { seg: 24 }).rotate(0, 0, 90).move(X + 18.2, 54.4, 0), g.turn([[0, 1.1], [3, 1.1]], { seg: 14 }).rotate(0, 0, 90).move(X + 22, 55, 0)], F);
g.part('Argola dianteira', g.wire([[X + 5.9, -15.6, -8.6], [X + 5.9, -15.6, 8.6], [X + 6.6, -21, 15], [X + 9.6, -27.6, 16.4], [X + 12, -30.6, 13], [X + 12, -30.6, -13], [X + 9.6, -27.6, -16.4], [X + 6.6, -21, -15]], 1.7, { closed: true, seg: 14 }), F);

/* ---------- guarda-mão de duas metades, quatro trilhos e respiros inclinados nas quinas ---------- */
const X0 = 10, X1 = 317, oito = shape([[-10, 21], [10, 21], [21.6, 10], [21.6, -10], [10, -21], [-10, -21], [-21.6, -10], [-21.6, 10]]).round(1.6), miolo = shape([[-8.6, 18], [8.6, 18], [18.4, 8.6], [18.4, -8.6], [8.6, -18], [-8.6, -18], [-18.4, -8.6], [-18.4, 8.6]]).round(2);
const vaos = [45, 135, 225, 315].flatMap((a) => Array.from({ length: 13 }, (_, i) => extrudeShape(shape([[-8.6, -3.7], [3.4, -3.7], [8.6, 3.7], [-3.4, 3.7]]).round(1.3), 16, { axis: 'y' }).move(X0 + 24 + i * 21.6, 14, 0).rotate(a, 0, 0)));
let mR = M; for (let i = 0; i < 7; i++) mR = g.mark(mR, 'T' + (17 + i * 4), X0 + 14 + i * 40.04, 25.4, 10.6, 6, {});
g.part('Guarda-mão', [g.bar(oito, X0, X1, { b: 0.7 }).subtract(g.bar(miolo, X0 - 2, X1 + 2), ...vaos, g.both((s) => g.box(X0 - 1, X1 + 1, -0.35, 0.35, 5, { z: 20.6 * s }))), g.rail(X0, X1, 22.3, { base: 3 }), ...[90, 180, 270].map((a) => g.rail(X0 + 3, X1 - 2, 22.3, { base: 3 }).rotate(a, 0, 0))], mR);
g.part('Anel delta', [g.turn([[1, 18.6], [1.6, 24], [3, 25.4], [7.4, 25.4], [9.4, 23.4]], { bore: 12, seg: 72 }), g.turn([[X1, 20.4], [X1 + 1, 21.4], [X1 + 2.6, 21.4], [X1 + 3, 20.4]], { bore: 9, seg: 64 })], F);
if (tampas) {
  // tampas de borracha dura que cobrem os trilhos dos lados e o de baixo
  const capa = (a, b) => { const n = Math.floor((b - a - 14) / 7.4); return g.bar(shape([[-13.2, 1.4], [-12.8, 9.4], [-10, 12.4], [10, 12.4], [12.8, 9.4], [13.2, 1.4], [11, 1.4], [11, 8.6], [-11, 8.6], [-11, 1.4]]), a, b, { b: 0.7 }).subtract(...Array.from({ length: n }, (_, i) => extrudeShape(shape([[-1.5, -11], [1.7, -11], [6.7, 0], [1.7, 11], [-1.5, 11], [3.5, 0]]), 6, { axis: 'y' }).move(a + 6 + i * 7.4, 10.3, 0))); };
  g.part('Tampas dos trilhos', [90, 180, 270].flatMap((q) => [capa(18, 160), capa(164, 306)].map((m) => m.move(0, 22.3, 0).rotate(q, 0, 0))), g.furniture());
}

/* ---------- alça de transporte destacável, com a alça de mira A2 ---------- */
let alca = g.plate([[-168, 28], [-168, 47], [-166.6, 58], [-163, 67], [-157, 72.6], [-149, 75.4], [-127, 75.4], [-117, 71.4], [-22, 67], [-11, 61.4], [-5.4, 50], [-3, 38], [-3, 28]], 18.4, { r: 2.4, b: 3, seg: 4 })
  .subtract(g.plate([[-141, 38.4], [-138.4, 50], [-131, 56], [-68, 54.6], [-52, 38.4]], 40, { r: 4, b: 0 }), g.plate([[-42, 38.4], [-58, 54.4], [-32, 53.6], [-23, 48.6], [-19.6, 38.4]], 40, { r: 4, b: 0 }), g.box(-200, 20, 63.4, 90, 8.6, { r: 1.6 }), g.box(-164.4, -131, 57, 90, 11.4, { r: 1 }))
  .union(g.box(-168, -3, 24.6, 37, 26.4, { r: 1.6 })).subtract(g.rail(-190, 20, 22.3, { base: 3 }), g.box(-190, 20, 10, 27.4, 21.8), g.pin(-150, 44, 9.6, 40, { b: 0 }).rotate(90, 0, 0).move(0, 0, 0));
g.part('Alça de transporte', alca.subtract(cylinder(12.4, 8, { segments: 48 }).move(-150, 44, 0)).bevel({ width: 0.4, segments: 2, angle: 50 }), g.brand(M, -84, 61, -9.2, 34, { look: 'nome' }));
g.part('Disco de elevação', cylinder(11.8, 6.6, { segments: 64, bevel: 0.5 }).subtract(...Array.from({ length: 24 }, (_, i) => cylinder(0.8, 9, { segments: 8 }).move(12, 0, 0).rotate(0, i * 15, 0))).move(-150, 44, 0), F);
g.part('Alça de mira', [g.plate([[-160, 57], [-138, 57], [-138.8, 60.6], [-159.2, 60.6]], 11, { r: 1, b: 0.6 }), g.turn([[-1.4, 6.2], [-1, 6.6], [1, 6.6], [1.4, 6.2]], { bore: 1.5, seg: 40 }).move(-147, 66.4, 0), g.box(-149, -145, 57, 62, 9, { r: 0.6 }), g.turn([[-0.9, 5], [-0.6, 5.4], [0.6, 5.4], [0.9, 5]], { bore: 2.6, seg: 40 }).rotate(0, 0, 90).move(-154, 61.4, 0)], F);
g.part('Botão da deriva', [g.turn([[0, 8], [0.8, 9], [6, 9], [6.8, 8]], { seg: 48 }).subtract(...Array.from({ length: 12 }, (_, i) => g.box(-1, 8, 8.4, 11, 2, { r: 0.4 }).rotate(i * 30, 0, 0))).rotate(0, -90, 0).move(-147, 64, 9), g.turn([[0, 3.4], [2, 3.4]], { seg: 24 }).rotate(0, 90, 0).move(-147, 64, -9)], F);
g.part('Porcas da alça', [-136, -28].flatMap((x) => [g.turn([[0, 6.6], [0.8, 7.4], [8, 7.4], [9, 6.4]], { seg: 40 }).subtract(...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => g.box(-1, 11, 7, 10, 2.2).rotate(a, 0, 0))).rotate(0, 90, 0).move(x, 31, -13.4), g.turn([[0, 4.6], [3, 4.6], [3.6, 4]], { seg: 28 }).rotate(0, -90, 0).move(x, 31, 12.6)]), F);

/* ---------- coronha fixa A2 ---------- */
const cor = g.body([[-483.6, 13.4, -107.6, 34.6, 2.8, 3.4], [-476, 13.8, -106.4, 36.4, 2.8, 3.4], [-430, 15, -90.6, 37.4, 2.8, 3.2], [-370, 16, -68.4, 37.8, 2.8, 3.2], [-310, 17, -49.4, 38, 2.7, 3.2], [-260, 17.8, -37.8, 38, 2.6, 3.4], [-222, 18.4, -33.2, 38, 2.5, 3.6], [-203.4, 18.6, -32.4, 37.6, 2.4, 3.8]], { cap: [0, 1.2], steps: 8, seg: 96 });
g.part('Coronha', cor, g.furniture());
const xs = (y) => -484 - 1.6 * Math.max(0, (y + 47) / 60) ** 2;
g.part('Soleira', [g.body([[-488.8, 11.4, -106, 31, 2.8, 3.4], [-487.6, 13, -107.4, 34, 2.8, 3.4], [-483.4, 13.6, -108, 35.4, 2.8, 3.4]], { linear: true, seg: 96 }), g.plate([[-490, -22], [-487, -22], [-487, -76], [-490, -76]], 22, { r: 1, b: 0.7 }), g.turn([[-489.8, 3], [-489, 3.6], [-487, 3.6]], { y: 3, seg: 28 }), g.turn([[-489.8, 3], [-489, 3.6], [-487, 3.6]], { y: -95, seg: 28 })], g.grip(g.metal('Fosfatizado'), 'bars', [[-500, 12], [-486, 12], [-486, -106], [-500, -106]], { pitch: 3.2, border: false }));
g.part('Argola da coronha', [g.plate([[-462, -102], [-434, -93.6], [-434, -88], [-462, -96]], 9, { r: 1.4, b: 1 }), g.wire([[-448, -98.6, -6], [-448, -98.6, 6], [-449, -106, 15], [-450.6, -113, 15.4], [-451, -115, 12], [-451, -115, -12], [-450.6, -113, -15.4], [-449, -106, -15]], 1.7, { closed: true, seg: 14 })], F);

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
g.joint('eixo_elevacao', -150, 44, 0, ['Disco de elevação']);
g.joint('eixo_alca', -147, 60, 0, ['Alça de mira']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 517.4, 0);
g.socket('soquete_ejecao', -58, 2, 18);
g.socket('soquete_mira', -147, 66.4);
g.socket('soquete_punho_frente', 190, -34);
g.socket('soquete_mao_direita', -180, -80);
g.socket('soquete_mao_esquerda', 170, -34);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -28 }, { y: -110, x: -4 }, { y: -240, x: -14, rz: -6 }, { y: -430, x: -34, rz: -16 }], seat: { y: -6 } },
  bolt: { joint: 'eixo_ferrolho', travel: 90, over: 4, lock: true, label: 'Puxar a alavanca de armar', hand: { eixo_alavanca: { x: -90 }, eixo_trava_alavanca: { ry: -14 } }, held: { eixo_retem_ferrolho: { rx: -9 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -14 } },
  latch: { joint: 'eixo_retem', press: { z: -2.6 } },
  select: { joint: 'eixo_seletor', fire: { rz: 90 }, auto: { rz: 180 }, stops: [{ rz: 90 }, { rz: 180 }] },
  shell: { joint: 'eixo_capsula', at: { x: -58, y: 2, z: 16 }, speed: [-0.5, 1.5, 3] },
  rate: 800, auto: true, kick: 0.75, tilt: { rx: 34, rz: 8 },
});
g.anim('Tampa da janela', { cues: [[0.3, 'tampa_fecha'], [1.35, 'tampa_abre']] }, {
  eixo_tampa: [[0, { rx: 0 }], [0.3, { rx: -168, ease: 'entra' }], [1.3, { rx: -168 }], [1.38, { rx: 0, ease: 'entra' }]],
  eixo_ferrolho: [[1.25, { x: 0 }], [1.55, { x: -90 }], [1.65, { x: -90 }], [1.72, { x: 0, ease: 'entra' }]], eixo_alavanca: [[1.25, { x: 0 }], [1.55, { x: -90 }], [1.65, { x: -90 }], [1.72, { x: 0, ease: 'entra' }]],
});
g.anim('Regular a alça de mira', {}, { eixo_elevacao: [[0, { ry: 0 }], [0.7, { ry: 180 }], [1.3, { ry: 180 }], [2, { ry: 0 }]], eixo_alca: [[0, { y: 0 }], [0.7, { y: 3 }], [1.3, { y: 3 }], [2, { y: 0 }]] });
// clarão, bala, cápsula e sons de manuseio; o disparo usa o cano e a cadência desta arma
kitArma('m4a1');
som('Disparo', { modelo: 'm4a1', cano: 508, cadencia: 800, quando: ['tiro'] });
