// M4A1 SOPMOD Block II ("MK2"), 5,56×45 mm. 838 mm com a coronha aberta, cano de 368 mm, trilho RIS II de 12,25". Milímetros, x = 0 na frente da caixa superior.
const g = gun('M4A1 MK2', { finish: 'Anodizado', stock: 'Preto', stockColor: '#26282b', wear: 0.3 });
const mira = param('mira', 'Luneta SU-230', { options: ['Luneta SU-230', 'Só as miras de ferro'], label: 'Mira' });
const laser = param('laser', true, { label: 'Laser e lanterna' });
const punhoV = param('punhoV', true, { label: 'Punho vertical' });
const supressor = param('supressor', false, { label: 'Supressor' });
const cor = param('cor', 'Toda preta', { options: ['Toda preta', 'Trilho e acessórios claros'], label: 'Cor' }), claro = cor !== 'Toda preta';
const M = g.metal(undefined, g.wear * 0.7), aco = g.steel('#85898c', 0.34), S = (m, res = 0.6) => m.mesh({ res });
const terra = (c = '#7f6d54') => mat({ color: c, rough: 0.5, metal: 0.25 })
  .glsl('float a=fbm(P*24.0,4), b=noise(P*2400.0); s.color*=1.0+0.10*a+0.07*b; s.rough=sat(s.rough+0.08*a+0.05*b); s.height+=0.000004*b;', {}, { label: 'Anodizado fosco' })
  .layer('cavitycolor', { color: '#1c140c', amount: 0.5 }).layer('edgewear', { color: '#b9b6ae', amount: 0.02 + g.wear * 0.22, metal: 1, rough: 0.4, scale: 5 })
  .layer('scratch', { amount: g.wear * 0.3, scale: 3, depth: 0.12 }).layer('smudge', { amount: 0.2 + g.wear * 0.3 }).name('Terra');
// acessórios: mesmo preto do resto da arma, ou a cor de terra
const F = claro ? g.metal('Fosfatizado') : g.metal(undefined, g.wear * 0.4), T = claro ? terra() : g.metal(undefined, g.wear * 0.25), A = claro ? terra('#85775f') : M;
const deitada = mira !== 'Só as miras de ferro';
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
inf = inf.subtract(g.bar(circle(14.4, 48), -212, -150), g.box(-81.6, -18.8, -95, -10, 23.2, { r: 1.6 }), g.box(-172, -94, -40, -10, 17.6, { r: 2 }), g.box(-132, -112, -60, -38, 8.4, { r: 1 }), g.box(-16.4, -1, -40, -10, 13), g.box(-180, -162, -29, -10, 13),
  g.plate([[-92.6, -27.8], [-84.8, -27.8], [-84.8, -41.8], [-92.6, -41.8]], 14, { r: 3.8, b: 0, z: 14 }), g.box(-88, -80, -40, -13, 5, { z: -13.4 }));
let mInf = g.hollow(M, -81.8, -18.6, -80, -9, 11.9);
mInf = g.mark(g.mark(g.mark(g.mark(mInf, 'M4A1 CARBINE', -48, -43, -14, 40), 'CAL 5.56MM', -48, -49, -14, 30), 'W 482617', -48, -57, -14, 26), 'PROPERTY OF U.S. GOVT', -48, -37, -14, 44);
mInf = g.mark(g.mark(g.mark(mInf, 'SAFE', -134, -27.6, -11.2, 9), 'SEMI', -152, -20.6, -11.2, 9), 'AUTO', -168, -29.4, -11.2, 9);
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
g.part('Gatilho', g.trigger(-127, -44, { h: 29, w: 6.4, curve: 5, d: 7 }), F);
g.part('Guarda-mato', [g.plate([[-91, -75.4], [-129.4, -75.4], [-129.4, -78.6], [-91, -78.6]], 12.6, { r: 0.8, b: 0.8, seg: 3 }), pino(-134.4, -75.8, 1.7, 15.6), pino(-88.2, -75.6, 1.7, 15.6)], M);

/* ---------- punho A2 ---------- */
let p = g.post([[-137.7, -228.4, -171.4, 27.4, 3], [-130, -225, -165.6, 28, 3], [-118, -216.6, -157.8, 28, 2.8], [-108, -211, -153.4, 27.8, 2.8], [-101.4, -207, -149, 27.4, 2.8], [-97, -204.6, -150.6, 27.2, 2.8], [-91, -201, -151.6, 27, 2.8], [-85, -196.6, -147.6, 26.4, 2.9], [-79, -191.4, -141.6, 25.6, 3], [-70, -183.6, -140.9, 24.6, 3.4], [-60, -179.4, -140.9, 23.8, 3.8], [-47.9, -177.6, -140.9, 23.2, 4]], { cap: [2.4, 0], steps: 8, seg: 88 });
// sola inclinada: a traseira fica mais alta que a frente
p = p.warp((v) => [v.x, v.y - (v.x + 199) * 0.27 * (1 - smoothstep(-137.7, -104, v.y)), v.z]);
g.part('Punho', p, g.grip(g.furniture(), 'checker', [[-178, -73], [-162, -80], [-181, -134], [-212, -126]], { pitch: 1.5 }));

/* ---------- tubo da coronha e mola ---------- */
g.part('Tubo da coronha', [
  g.turn([[-385, 12.6], [-383.6, 14.55], [-199, 14.55]], { seg: 64 }).subtract(...[0, 1, 2, 3, 4, 5].map((i) => g.turn([[0, 2.9], [5, 2.9]], { seg: 20 }).rotate(0, 0, -90).move(-268 - i * 20.6, -16, 0))),
  g.box(-383, -229, -18.4, -11, 10.6, { r: 0.8 }).subtract(...[0, 1, 2, 3, 4, 5].map((i) => g.turn([[0, 2.9], [9, 2.9]], { seg: 20 }).rotate(0, 0, 90).move(-268 - i * 20.6, -19, 0))),
], M);
g.part('Porca do tubo', [g.turn([[-225, 16.8], [-224, 18], [-214.6, 18], [-213.4, 17]], { seg: 72, bore: 14.4 }).subtract(...[0, 60, 120, 180, 240, 300].map((a) => g.box(-227, -219.6, 14, 24, 5).rotate(a, 0, 0))), g.plate([[-213.2, 17.4], [-209.2, 17.4], [-209.2, -21], [-213.2, -21]], 33, { r: 0.8, b: 0.6 }).intersect(g.bar(circle(19.6, 60).union(rect(14, 10).move(0, -17)), -220, -200))].map((m) => m.move(6, 0, 0)), F);

/* ---------- cano SOCOM, bloco de gases baixo e quebra-chama ---------- */
g.part('Cano', g.barrel([[-19, 12.6], [0, 12.6], [2, 11.9], [30, 11.9], [32, 10.4], [172, 10.2], [173, 9.52], [214, 9.52], [216, 9.4], [332, 9.4], [333, 6.4], [347, 6.4]], 5.56), F);
g.part('Bloco de gases', [g.turn([[180, 12.4], [181, 13], [205, 13], [206, 12.4]], { seg: 48, bore: 9.4 }), g.box(180, 206, 8, 21.4, 10.6, { r: 1.4 }), g.turn([[-16, 2.35], [184, 2.35]], { y: 17, seg: 18 })], F);
g.birdcage(333.4, { len: 44 });
g.part('Arruela', g.turn([[330.4, 10.6], [333.2, 10.6]], { bore: 6.6, seg: 40 }), F);

// supressor KAC, com a chapa perfurada em volta e o anel de trava
if (supressor) {
  const N = mat({ color: claro ? '#3b3831' : '#26282b', rough: 0.45, metal: 0.8 }).glsl('float c=P.x*1000.0, a=atan(P.z,P.y)*19.0; float k=floor(c/5.2); vec2 q=vec2(fract(c/5.2)-0.5, fract(a/6.63+0.5*mod(k,2.0))-0.5)*vec2(5.2,6.63); float d=smoothstep(2.1,1.7,length(q))*step(372.0,c)*step(c,500.0); s.height-=0.0006*d; s.color*=1.0-0.75*d; s.rough=sat(s.rough+0.2*d);', {}, { label: 'Chapa perfurada' })
    .layer('edgewear', { color: '#a59c8c', amount: 0.05 + g.wear * 0.4, metal: 1, rough: 0.34, scale: 5 }).name('Supressor');
  g.part('Supressor', [g.turn([[362, 17], [363, 18], [369, 18], [370, 19], [507, 19], [509, 18], [511, 15]], { seg: 96, bore: 4 }), g.turn([[344, 15.4], [345, 16.6], [361, 16.6], [362, 15.6]], { seg: 72, bore: 11.4 })], N);
  g.part('Trava do supressor', [g.turn([[347, 18.6], [348, 19.6], [352, 19.6], [353, 18.6]], { seg: 72, bore: 16.4 }), g.box(346, 356, -24, -17, 5, { r: 1 })], F);
}

/* ---------- trilho RIS II: corpo de cima e trilho de baixo desmontável ---------- */
const X0 = 0.8, X1 = 311.8;
const casca = shape([[-9.8, 22.3], [9.8, 22.3], [20.4, 11], [20.4, -9.6], [9.8, -18.6], [-9.8, -18.6], [-20.4, -9.6], [-20.4, 11]]).round(0.8);
const oco = shape([[-8.2, 18.8], [8.2, 18.8], [17.5, 9.5], [17.5, -8.6], [8.4, -15.8], [-8.4, -15.8], [-17.5, -8.6], [-17.5, 9.5]]).round(1.6);
const inteiro = g.bar(casca, X0, X1, { b: 0.6 }).subtract(g.bar(oco, X0 - 2, X1 + 2));
// respiros como na peça real: fila de furos redondos junto do trilho de cima, ovais acima e abaixo dos trilhos laterais
const furos = (a, y, z, n, x0, passo, len, h) => Array.from({ length: n }, (_, i) => extrudeShape(rect(len, h, h / 2 - 0.05), 12, { axis: 'y' }).move(0, -6, 0).rotate(a, 0, 0).move(x0 + i * passo, y, z));
const cimaV = [1, -1].flatMap((s) => [...furos(46 * s, 18.9, 13 * s, 28, 30, 9.9, 5.8, 5.8), ...furos(46 * s, 14.3, 17.4 * s, 17, 29, 16.2, 10, 5.4)]), baixoV = [1, -1].flatMap((s) => furos(139 * s, -14.1, 15.1 * s, 16, 46, 16.2, 9.8, 5.4));
const furoP = (s) => [55, 303].map((x) => cylinder(5.6, 12, { segments: 40 }).rotate(90, 0, 0).move(x, 0, 31 * s));
let mT = T;
for (let i = 0; i < 8; i++) mT = g.mark(mT, 'R' + (17 + i * 4), 20.4 + i * 40.04, 0, 25, 7, { rot: -90, fill: '#c9c8c2' });
g.part('Trilho RIS II', [inteiro.subtract(g.box(-5, 320, -30, -10.4, 60), ...cimaV), g.rail(X0, X1, 22.3, { base: 3 }), g.rail(X0 + 6, X1, 0, { side: 'right', z: 19.9, base: 1 }).subtract(...furoP(1)), g.rail(X0 + 6, X1, 0, { side: 'left', z: -19.9, base: 1 }).subtract(...furoP(-1))], mT);
g.part('Trilho de baixo', [inteiro.subtract(g.box(-5, 320, -9.9, 60, 60), g.box(-5, 34, -30, 0, 60), ...baixoV), g.rail(34, X1, -18.1, { side: 'down', base: 1 })], T);
g.part('Base do trilho', [g.bar(casca, 3, 33, { b: 0.6 }).subtract(g.bar(oco, 0, 40), g.box(-5, 40, -9.9, 60, 60)), g.box(6, 32, -21.4, -15, 17, { r: 1.4 })], T);
g.part('Parafusos do trilho', [...[8, 18, 28].flatMap((x) => [1, -1].map((s) => g.screw(0, 0, 0, 3.1, 'hex', 10 * x).rotate(s > 0 ? 41 : 139, 0, 0).move(x, -14.6, 15.4 * s))), ...[55, 303].flatMap((x) => [1, -1].map((s) => g.screw(x, 0, 25 * s, 5, 'slot', x)))], F);
g.part('Porca do cano', g.turn([[0.4, 16.2], [26, 16.2]], { bore: 12.6, seg: 64 }), F);

/* ---------- carregador STANAG de 30 tiros ---------- */
const c = g.mag({ x: -50.2, y: -14, len: 186, d: 61.4, w: 22.4, lean: 1.6, straight: 62, radius: 390, steps: 40,
  sec: shape([[-8.4, -30.7], [8.4, -30.7], [11.2, -28], [11.2, 25], [9.4, 29.2], [6.4, 30.7], [-6.4, 30.7], [-9.4, 29.2], [-11.2, 25], [-11.2, -28]]), foot: [4.4, 1.6],
  lines: [-15.4, -5, 5.4, 15.8].map((u) => ({ p: Array.from({ length: 21 }, (_, i) => [lerp(26, 172, i / 20), u]), w: 3.6, h: 0.75 })) });
g.part('Carregador', [c.body, c.foot, g.box(-80.6, -20, -18, -9.4, 21.6, { r: 1 }).subtract(g.box(-78.8, -13, -40, 0, 18.6)), g.both((s) => g.plate([[-78.6, -10.4], [-53, -10.4], [-45, -13], [-45, -15], [-78.6, -15]], 3.4, { b: 0.5, z: 8.9 * s }))], g.metal('Anodizado', 0.05));
const r1 = g.round(-78.2, -13.4, -2.6, { r: 4.75, len: 44.7, bullet: 2.84, tip: 12.4, neck: 3.2 }), r2 = g.round(-78, -20.6, 3.4, { r: 4.75, len: 44.7, bullet: 2.84, tip: 12.4, neck: 3.2 });
g.part('Estojos no carregador', [r1.shell, r2.shell], g.brass());
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(-17.4, 0, 0, { r: 4.75, len: 44.7, bullet: 2.84, tip: 12.4, neck: 3.2 }).shell, g.brass());

/* ---------- coronha SOPMOD, com os dois tubos de bateria embaixo do apoio do rosto ---------- */
const cs = (m) => m.move(8, 0, 0); // toda aberta: 838 mm no total
const secB = [[9, 16.6], [13, 13.4], [15.8, 6], [18.4, -3], [21.6, -12], [22.8, -19.6], [21, -27.6], [15.4, -32.5]];
let bojo = g.bar(shape([...smooth2(secB, 6), ...smooth2(secB, 6).reverse().map(([z, y]) => [-z, y])]), -460, -279.4, { b: 1.4 })
  .subtract(g.plate([[-280.6, 30], [-260, 30], [-260, -60], [-304.6, -60]], 80), g.both((s) => g.plate([[-456, 1], [-451, 0.4], [-441, -10], [-437, -20], [-439, -28], [-446, -40], [-456, -40]], 12, { r: 2.4, b: 0, z: 20.6 * s })));
// alma fina com rasgos, borda em aba e nervuras, vazada como na peça real
let alma = g.plate([[-459, -28], [-295.4, -28], [-300.2, -46.6], [-361, -44.6], [-385.6, -58.3], [-448.5, -102.6], [-459, -104]], 9, { r: 1, b: 0.6 })
  .union(g.strip([[-359, -44], [-385.6, -59.4], [-450, -104.4]], 4, 25, { smooth: 0, b: 1 }), g.box(-461, -454.6, -105.6, 15, 31, { r: 1.4 }), g.plate([[-317, -28], [-295.4, -28], [-300.2, -46.8], [-317, -46.8]], 23, { r: 1.6, b: 1.2 }),
    g.pin(-420.3, -60, 6.8, 17, { b: 0.8 }), g.strip([[-452, -33], [-425, -56]], 3, 15, { smooth: 0, b: 0.5 }), g.strip([[-416, -64], [-407, -72]], 3, 15, { smooth: 0, b: 0.5 }))
  .subtract(g.plate([[-430.7, -39.8], [-384, -39.8], [-384, -44.6], [-430.7, -44.6]], 40, { r: 2.3, b: 0 }), g.plate([[-440.4, -47.9], [-435.6, -47.9], [-435.6, -83.3], [-440.4, -83.3]], 40, { r: 2.3, b: 0 }), g.pin(-420.3, -60, 3, 40, { b: 0 }), g.pin(-306.7, -39.3, 2.1, 40, { b: 0 }));
g.part('Coronha', cs(alma.union(bojo).subtract(g.bar(circle(15, 56), -400, -260), g.box(-420, -260, -19.4, -10, 11.6)).bevel({ width: 0.5, segments: 2, angle: 48 })), g.furniture());
g.part('Tampas da coronha', cs(g.both((s) => join([g.turn([[-310, 8.2], [-287, 8.2], [-285, 6.6]], { y: -20, z: 13.6 * s, seg: 48 }), g.box(-286, -283.6, -21.4, -18.6, 10, { z: 13.6 * s, r: 0.8 })]))), g.furniture());
g.part('Soleira', cs(g.plate([[-468.6, 9], [-465, 15], [-458, 17], [-454, 16.6], [-454, -107], [-460, -107.6], [-466, -103], [-467.4, -92]], 34, { r: 3.4, b: 3, seg: 5 })), g.grip(g.rubber(), 'bars', [[-471, 14], [-463.4, 14], [-463.4, -104], [-471, -104]], { pitch: 4.4, border: false }));
g.part('Alavanca da coronha', cs(join([g.plate([[-385.8, -51.9], [-356, -35.6], [-350, -34.6], [-322, -34.8], [-315, -40], [-312.4, -46.6], [-312.4, -50.8], [-349.4, -51], [-380, -70.9], [-385.8, -70.9]], 20, { r: 1.8, b: 1.6, seg: 3 }), g.turn([[0, 5.2], [8, 5.2], [9, 4.2]], { seg: 32 }).rotate(0, 0, -90).move(-336, -50.6, 0), g.rivet(-336, -55.6, 5, 1.6)])), F);

/* ---------- miras de ferro rebatíveis ---------- */
const trava = (x, w = 9) => join([g.box(x - w / 2, x + w / 2, 24.6, 32.6, 24, { r: 0.8 }).subtract(g.rail(x - 20, x + 20, 22.3, { base: 3 })), g.turn([[0, 3.6], [3, 3.6], [3.6, 3]], { seg: 28 }).rotate(0, -90, 0).move(x, 27.4, 12)]);

const vira = (m, x, y, a) => (deitada ? m.move(-x, -y, 0).rotate(0, 0, a).move(x, y, 0) : m);
g.part('Base da massa', [trava(299, 15), g.both((s) => g.plate([[291.6, 31], [306.4, 31], [306.4, 34], [302, 40], [296, 40], [291.6, 35]], 3.6, { r: 1.6, b: 0.6, z: 9.4 * s })), g.pin(299, 36.4, 2, 24, { b: 0.3 })], F);
g.part('Massa de mira', vira(join([g.plate([[294.6, 33.4], [303.4, 33.4], [302.6, 50], [295.4, 50]], 14.6, { r: 1.4, b: 0.8 }).subtract(g.box(290, 310, 40.6, 60, 8.6, { r: 1 })), g.turn([[0, 3], [2, 3], [2.6, 1.05], [12.6, 0.95]], { seg: 24 }).rotate(0, 0, 90).move(299, 47.4, 0),
  g.turn([[-4, 10.6], [-3.4, 11.2], [3.4, 11.2], [4, 10.6]], { seg: 56, bore: 8.4 }).move(299, 57.6, 0).subtract(g.box(290, 310, 63.6, 80, 9))]), 299, 36.4, 90), F);
g.part('Base da alça', [trava(-156, 19), g.plate([[-168, 31.4], [-146, 31.4], [-146, 35], [-150, 38.6], [-164, 38.6], [-168, 35]], 20, { r: 1.2, b: 1 }).subtract(g.box(-164, -140, 33.4, 50, 12.6)), g.pin(-158, 35.8, 1.8, 22, { b: 0.3 }), g.turn([[0, 5.6], [4, 5.6], [4.6, 5]], { seg: 36 }).rotate(0, 90, 0).move(-158, 35.8, -9.6)], F);
g.part('Alça de mira', vira(join([g.plate([[-161, 33.4], [-155, 33.4], [-155.4, 47], [-160.6, 47]], 11.6, { r: 1, b: 0.6 }), g.turn([[-3, 8.6], [-2.4, 9.2], [2.4, 9.2], [3, 8.6]], { seg: 48, bore: 2.4 }).move(-158, 57.6 - 2, 0).subtract(g.turn([[-6, 6.4], [-1, 2.4], [6, 2.4]], { seg: 32 }).move(-158, 55.6, 0))]), -158, 35.8, -90), F);

/* ---------- luneta SU-230/PVS (Elcan SpecterDR 1-4×), medida na foto oficial ---------- */
if (deitada) {
  const by = 71, H = !claro ? M : mat({ color: '#5b4838', rough: 0.42, metal: 0.55 }).glsl('float b=noise(P*2600.0), a=fbm(P*30.0,3); s.color*=1.0+0.10*b+0.08*a; s.rough=sat(s.rough+0.08*b); s.height+=0.000004*b;', {}, { label: 'Anodizado bronze' })
    .layer('cavitycolor', { color: '#120c08', amount: 0.5 }).layer('edgewear', { color: '#a08a72', amount: 0.02 + g.wear * 0.2, metal: 1, rough: 0.35, scale: 5 }).name('Bronze');
  const tubo = g.turn([[-156.4, 20.6], [-155.4, 22.2], [-151, 22.6], [-120, 22.2], [-81, 21.6], [-60, 21.6], [-38, 22.4], [-12, 23], [-10.4, 23], [-9.6, 22.2]], { y: by, seg: 96 });
  // garfo que abraça a objetiva e desce até a base
  const garfo = g.plate([[-39, 95.8], [-17, 95.8], [-17.8, 88.9], [-22.6, 80], [-24.6, 74], [-23.8, 68.1], [-19.5, 62.1], [-7.5, 57.2], [-5, 50], [-3.6, 36.6], [-5.6, 34.4], [-20.5, 34.4], [-37.5, 55]], 60, { r: 1.4, b: 0 }).intersect(g.bar(circle(25.2, 96).move(0, by).union(rect(50.4, 36, 1).move(0, 53)), -60, 0));
  const bloco = g.plate([[-81.7, 57], [-39.6, 57], [-39.6, 87.4], [-81.7, 87.4]], 51.4, { r: 2, b: 1.4, seg: 3 });
  const corpo = tubo.union(garfo, bloco, g.box(-121.4, -28, 88, 92.8, 13, { r: 2 }), g.box(-109, -87.6, 44, 56, 25, { r: 2.6 }), g.box(-145, -131.4, 86, 97.4, 15, { r: 2.4 }), g.box(-43, -28.8, 86, 97.4, 14, { r: 2.4 }))
    .subtract(g.turn([[-160, 18.6], [-147, 17]], { y: by, seg: 72 }), g.turn([[-19, 19], [-5, 20.6]], { y: by, seg: 72 }), g.both((s) => join([g.pin(-148.8, 72, 1, 6, { b: 0 }), g.pin(-28.4, 73, 1, 6, { b: 0 })]).move(0, 0, 25 * s)));
  let mH = g.mark(H, 'specterDR', -65, 80.6, 26, 25, { font: 'sans', fill: '#e9e6df' });
  for (const [t, x, y, w] of [['by ELCAN', -68.6, 74.6, 16], ['SU-230/PVS', -69, 69.8, 15.4], ['5.56', -47.8, 69.8, 5], ['ARTICULATED TELESCOPE', -60.6, 66.8, 31], ['1240-01-533-0939', -60.6, 63.8, 21], ['MFR 36126', -60.6, 60.8, 12]]) mH = g.mark(mH, t, x, y, 26, w, { font: 'sans', fill: '#e9e6df' });
  g.part('Luneta', corpo.bevel({ width: 0.5, segments: 2, angle: 46 }), H);
  // face gravada à parte: ganha textura própria e as letras miúdas saem nítidas
  g.part('Gravação da luneta', g.plate([[-80.2, 58.6], [-41, 58.6], [-41, 85.8], [-80.2, 85.8]], 0.5, { r: 0.6, b: 0.1, z: 25.72 }), mH);
  g.part('Pivô da luneta', g.both((s) => cylinder(8.2, 1.6, { segments: 56, bevel: 0.4 }).subtract(...[[0, 0], [3.4, 4], [-3.4, -4]].map(([a, b]) => cylinder(1.2, 8, { segments: 20 }).move(a, 0, b))).rotate(90, 0, 0).move(-15.6, 45.7, 25.6 * s)), H);
  g.part('Base da luneta', [
    g.box(-80.6, -38.6, 48.6, 57.4, 34, { r: 1.6 }), g.both((s) => g.box(-80, -38.8, 49.6, 53, 5, { z: 17 * s, r: 1.2 })), g.box(-118, -5, 31, 38, 25, { r: 1.2 }), g.box(-118, -5, 23.6, 32, 27, { r: 1 }).subtract(g.box(-130, 5, 20, 30.6, 21.4)), g.box(-112, -96, 38, 44.6, 22, { r: 1.4 }),
    // regulagem de altura: disco serrilhado e parafuso lateral
    cylinder(15.4, 3.4, { segments: 72, bevel: 0.4 }).subtract(...Array.from({ length: 30 }, (_, i) => cylinder(0.9, 8, { segments: 10 }).move(15.6, 0, 0).rotate(0, i * 12, 0))).move(-102.6, 41.6, 0),
    g.turn([[-76, 3.4], [-75, 4.2], [-60, 4.2], [-59.4, 5], [-57.6, 5], [-57, 4]], { y: 43, z: 12, seg: 36 }), g.box(-60, -20, 38, 46, 20, { r: 1.4 }),
  ], F);
  // duas travas de alavanca ARMS
  g.part('Alavancas da luneta', [0, 48.9].flatMap((d) => [g.plate([[-118.2, 37.6], [-95, 38.6], [-88, 41.4], [-80.6, 40.8], [-80.6, 36.4], [-88, 35.8], [-95, 32.2], [-117.6, 32.2]], 5.4, { r: 1.6, b: 1, seg: 3, z: 21 }), cylinder(10.8, 5.8, { segments: 56, bevel: 1.2 }).move(-83.9, 34, 14)].map((m) => m.move(d, 0, 0))), g.grip(F, 'checker', [[-117, 38], [-107, 38], [-107, 32], [-117, 32]], { pitch: 1.8, border: false, side: 1 }));
  g.part('Miras da luneta', [g.plate([[-142, 96.8], [-136.8, 96.8], [-137.6, 105], [-141.4, 105]], 9, { r: 0.8, b: 0.5 }).subtract(g.turn([[-150, 1.5], [-130, 1.5]], { y: 102, seg: 24 })), g.plate([[-40.4, 96.8], [-31, 96.8], [-31, 98.4], [-36, 99], [-36.6, 102.8], [-40.4, 102.8]], 2.6, { r: 0.4, b: 0.3 }), g.pin(-138, 92, 1.4, 16), g.pin(-36, 92, 1.4, 15), g.turn([[0, 3], [1, 3], [1.4, 2.4]], { seg: 28, bore: 1.4 }).rotate(0, 0, 90).move(-84, 92.6, 0)], F);
  g.part('Lentes da luneta', [g.turn([[-150.6, 0.01], [-148.6, 9], [-146, 17.6]], { y: by, seg: 64 }), g.turn([[-19.4, 19.4], [-16.6, 9], [-15.8, 0.01]], { y: by, seg: 64 })], g.lens('#5a3a20'));
}

/* ---------- punho vertical, laser PEQ-15 e lanterna M600 ---------- */
if (punhoV) {
  const V = A, px = 208.6, an = [13.3, 28.6, 46, 63.5, 81].flatMap((d) => [[d - 1.6, 15.3], [d - 0.9, 16.4], [d + 1.1, 16.4], [d + 1.8, 15.3]]);
  g.part('Punho vertical', [
    g.turn([[0, 21], [3, 18.4], [7, 16.4], [10, 15.6], ...an, [85.6, 15.3], [86, 14.8]], { seg: 88 }).rotate(0, 0, -90).move(px, -31, 0),
    g.turn([[86.4, 15.4], [87.4, 15.8], [98.6, 15], [101.6, 12.6]], { seg: 88 }).subtract(...Array.from({ length: 10 }, (_, i) => g.box(89.4, 106, 14.1, 20, 4.6, { r: 1 }).rotate(i * 36, 0, 0))).rotate(0, 0, -90).move(px, -31, 0),
    g.plate([[px - 25, -20], [px + 25, -20], [px + 25, -29], [px + 19, -36], [px - 19, -36], [px - 25, -29]], 31, { r: 3, b: 3, seg: 4 }).subtract(g.box(px - 40, px + 40, -27.8, -8, 21.6), g.both((s) => join([-9.8, 9.8].map((d) => g.box(px + d - 3, px + d + 3, -28.6, -20.4, 8, { z: 15 * s, r: 0.8 }))))),
  ], g.mark(V, 'TANGODOWN', px, -104, 15.4, 15, { font: 'sans' }));
  g.part('Travas do punho', g.both((s) => join([-9.8, 9.8].map((d) => g.box(px + d - 2.6, px + d + 2.6, -24.6, -20.8, 4, { z: 13.4 * s, r: 0.8 })))), F);
}
if (laser) {
  const L = A, x = 154, y = 30.7;
  let q = g.plate([[x, y + 5], [x + 100, y + 5], [x + 104, y + 9], [x + 104, y + 27], [x + 98, y + 32], [x + 30, y + 33.6], [x + 6, y + 31], [x, y + 26]], 42, { r: 2.4, b: 2.6, seg: 4, z: -4 })
    .union(g.plate([[x + 4, y + 5], [x + 84, y + 5], [x + 88, y + 9], [x + 88, y + 21], [x + 82, y + 25], [x + 10, y + 25], [x + 4, y + 20]], 24, { r: 2.4, b: 2.4, seg: 4, z: 24 }));
  q = q.subtract(...[[y + 21, 5], [y + 21, -14]].map(([a, z]) => g.turn([[x + 101, 6], [x + 110, 6]], { y: a, z, seg: 36 })), g.turn([[x + 85, 5], [x + 92, 5]], { y: y + 15, z: 24, seg: 36 }), g.box(x + 34, x + 62, y + 30.6, y + 40, 20, { z: -4, r: 2 }));
  g.part('Laser PEQ-15', q.bevel({ width: 0.4, segments: 2, angle: 48 }), g.mark(g.mark(L, 'AN/PEQ-15', x + 46, y + 19, 36, 22, claro ? {} : { fill: '#b4b5b0' }), 'INVISIBLE LASER', x + 46, y + 13, 36, 26, claro ? {} : { fill: '#b4b5b0' }));
  g.part('Botões do laser', [cylinder(6.2, 4, { segments: 40, bevel: 1 }).move(x + 48, y + 32.4, -4), ...[[x + 84, -14], [x + 84, 6]].map(([a, z]) => cylinder(5, 7, { segments: 32, bevel: 0.8 }).move(a, y + 34, z)),
    g.turn([[x - 7, 10], [x - 6, 11.4], [x + 3, 11.4]], { y: y + 15, z: 24, seg: 44 })], g.knurl(g.furniture(), x - 7, x + 2, 11.4, { y: y + 15, z: 24, pitch: 1.6 }));
  g.part('Lentes do laser', [[y + 21, 5, 101.4], [y + 21, -14, 101.4]].map(([a, z, k]) => g.turn([[x + k, 0.01], [x + k + 0.8, 5.8]], { y: a, z, seg: 32 })).concat(g.turn([[x + 85.4, 0.01], [x + 86, 4.8]], { y: y + 15, z: 24, seg: 32 })), g.lens('#2a0d0a'));
  g.part('Garra do laser', [g.box(x + 14, x + 82, y - 6.4, y + 6, 26, { r: 1 }).subtract(g.box(x, x + 120, y - 10, y - 0.2, 21.4)), g.turn([[0, 7], [6, 7], [7, 6]], { seg: 40 }).rotate(0, 90, 0).move(x + 46, y - 2.6, -13)], g.knurl(F, 0, 0.1, 7));
  // lanterna, no trilho esquerdo
  const ly = 6, lz = -46;
  g.part('Lanterna', [g.turn([[214, 10.4], [215, 11.4], [292, 11.4], [294, 12.4], [303, 14.4], [326, 14.4], [327, 13.6]], { y: ly, z: lz, seg: 64 }).subtract(g.turn([[318, 11.4], [330, 12.8]], { y: ly, z: lz, seg: 48 })), g.turn([[199, 10.6], [200, 12], [212, 12], [213, 11]], { y: ly, z: lz, seg: 56 }), g.box(248, 284, -2, 12, 16, { z: -34, r: 1.6 }), g.box(250, 282, -12.6, 12.6, 6.6, { z: -27.6, r: 1 }).subtract(g.box(240, 300, -10.6, 10.6, 7, { z: -25.4 }))],
M);
  g.part('Recartilho da lanterna', g.turn([[222, 11], [222.8, 11.9], [245.2, 11.9], [246, 11]], { y: ly, z: lz, seg: 72, bore: 10.6 }), g.knurl(F, 222, 246, 11.9, { y: ly, z: lz, pitch: 1.8 }));
  g.part('Botão da lanterna', g.turn([[195.4, 6], [196.4, 7.4], [200, 7.6]], { y: ly, z: lz, seg: 40 }), g.rubber());
  g.part('Lente da lanterna', g.turn([[319, 0.01], [320.6, 11.6]], { y: ly, z: lz, seg: 48 }), g.lens('#cfd6da'));
}

/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -50.2, -20, 0, ['Carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -40, 0, 0, ['Transportador do ferrolho', 'Ferrolho']);
g.joint('eixo_trava_alavanca', -196.6, 16, -13.4, ['Trava da alavanca']);
g.joint('eixo_alavanca', -200, 16, 0, ['Alavanca de armar', 'eixo_trava_alavanca']);
g.joint('eixo_tampa', -57.5, -8.4, 18, ['Tampa da janela']);
g.joint('eixo_gatilho', -123, -37.8, 0, ['Gatilho']);
g.joint('eixo_seletor', -152, -32.7, 0, ['Seletor']);
g.joint('eixo_retem', -88.7, -34.8, 13, ['Botão do carregador', 'Barra do retém']);
g.joint('eixo_retem_ferrolho', -83.8, -27, -13, ['Retém do ferrolho']);
g.joint('eixo_coronha', -380, 0, 0, ['Coronha', 'Tampas da coronha', 'Soleira', 'Alavanca da coronha']);
g.joint('eixo_massa', 299, 36.4, 0, ['Massa de mira']);
g.joint('eixo_alca', -158, 35.8, 0, ['Alça de mira']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.socket('soquete_boca', supressor ? 511 : 377.4, 0);
g.socket('soquete_ejecao', -58, 2, 18);
g.socket('soquete_mira', deitada ? -205 : -170, deitada ? 71 : 56);
g.socket('soquete_laser', 259, 51.7, -14);
g.socket('soquete_lanterna', 327, 6, -46);
g.socket('soquete_mao_direita', -180, -80);
g.socket('soquete_mao_esquerda', 208, punhoV ? -75 : -30);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -28 }, { y: -110, x: -4 }, { y: -240, x: -14, rz: -6 }, { y: -430, x: -34, rz: -16 }], seat: { y: -6 } },
  bolt: { joint: 'eixo_ferrolho', travel: 90, over: 4, lock: true, label: 'Puxar a alavanca de armar', hand: { eixo_alavanca: { x: -90 }, eixo_trava_alavanca: { ry: -14 } }, held: { eixo_retem_ferrolho: { rx: -9 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -14 } },
  latch: { joint: 'eixo_retem', press: { z: -2.6 } },
  select: { joint: 'eixo_seletor', fire: { rz: 90 }, auto: { rz: 180 }, stops: [{ rz: 90 }, { rz: 180 }] },
  shell: { joint: 'eixo_capsula', at: { x: -58, y: 2, z: 16 }, speed: [-0.5, 1.5, 3] },
  rate: 800, auto: true, kick: 0.8, tilt: { rx: 34, rz: 8 },
});
g.anim('Tampa da janela', { cues: [[0.3, 'tampa_fecha'], [1.35, 'tampa_abre']] }, {
  eixo_tampa: [[0, { rx: 0 }], [0.3, { rx: -168, ease: 'entra' }], [1.3, { rx: -168 }], [1.38, { rx: 0, ease: 'entra' }]],
  eixo_ferrolho: [[1.25, { x: 0 }], [1.55, { x: -90 }], [1.65, { x: -90 }], [1.72, { x: 0, ease: 'entra' }]], eixo_alavanca: [[1.25, { x: 0 }], [1.55, { x: -90 }], [1.65, { x: -90 }], [1.72, { x: 0, ease: 'entra' }]],
});
g.anim('Regular a coronha', {}, { eixo_coronha: [[0, { x: 0 }], [0.4, { x: 61.8 }], [1, { x: 61.8 }], [1.4, { x: 0 }]] });
g.anim('Levantar as miras', {}, { eixo_massa: [[0, { rz: 0 }], [0.35, { rz: deitada ? -90 : 90 }], [1.2, { rz: deitada ? -90 : 90 }], [1.6, { rz: 0 }]], eixo_alca: [[0, { rz: 0 }], [0.35, { rz: deitada ? 90 : -90 }], [1.2, { rz: deitada ? 90 : -90 }], [1.6, { rz: 0 }]] });
