// ONÇA-PRETA 7,62 (fuzil pesado de coronha dobrável, no estilo da SCAR-H), 7,62×51 mm. 965 mm com a coronha aberta, cano de 400 mm. Milímetros, x = 0 na face do culote (câmara), y = 0 no eixo do cano.
const g = gun('Onça-Preta', { finish: 'Anodizado', stock: 'Preto', stockColor: '#26282b', wear: 0.3 });
const cor = param('cor', 'Toda areia', { options: ['Toda preta', 'Toda areia'], label: 'Cor' }), areia = cor !== 'Toda preta';
const casco = areia ? mat({ color: '#8d7a5f', rough: 0.52, metal: 0.2 }).glsl('float a=fbm(P*24.0,4), b=noise(P*2400.0); s.color*=1.0+0.08*a+0.05*b; s.rough=sat(s.rough+0.06*a+0.05*b);', {}, { label: 'Anodizado fosco' }).layer('cavitycolor', { color: '#1c140c', amount: 0.5 }).layer('scratch', { amount: 0.1, scale: 3, depth: 0.12 }).name('Alumínio areia') : g.metal(undefined, 0);
const F = g.metal('Fosfatizado', 0), liso = g.metal(undefined, 0), aco = g.steel('#7d8184', 0.34);
const pol = mat('plastic', { color: areia ? '#86745a' : '#202325', rough: 0.56, grain: 0.8 }).layer('bump', { size: 0.0008, depth: 0.00003, oct: 2 }).layer('cavitycolor', { color: '#0a0a09', amount: 0.35 }).layer('scratch', { amount: 0.08, scale: 1.6, depth: 0.2 }).layer('dust', { color: '#6f7072', amount: 0.06 }).name('Polímero');
// a caixa é mais comprida que a da Onça: o conjunto do gatilho recua 24 mm; a coronha e a alça, 26 mm
const d = (m) => m.move(17.4 - 24, 0, 0), t = (m) => m.move(-24, 0, 0), parte = (n, m, q) => g.part(n, (Array.isArray(m) ? join(m) : m).move(-26, 0, 0), q), pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
/* ---------- caixa superior: um perfil só de alumínio, da coronha ao bloco de gases ---------- */
const meia = [[18.4, -16.4], [18.4, 21.6], [17.4, 24], [12.4, 32.4], [10.4, 34.6]], sec = shape([...meia, ...meia.slice().reverse().map(([z, y]) => [-z, y])]).round(0.8);
// respiros inclinados, com as pontas a favor da boca: desenho nosso
const obl = (x, y, l, h, s, a = 0, z = 18) => extrudeShape(shape([[-l / 2 - h * 0.35, h / 2], [l / 2 - h * 0.65, h / 2], [l / 2 + h * 0.35, -h / 2], [-l / 2 + h * 0.65, -h / 2]].map(([p, q]) => [p, q * s])).round(h * 0.22), 14, { axis: 'y' }).move(0, -7, 0).rotate(90 * s, 0, 0).rotate(a * s, 0, 0).move(x, y, z * s);
let sup = g.bar(sec, -214, 186, { b: 0.7 }).subtract(
  g.bar(shape([[14.8, -30], [14.8, 20.4], [9.4, 29.6], [-9.4, 29.6], [-14.8, 20.4], [-14.8, -30]]).round(1.4), -210, 180), g.bar(circle(10.2, 56), 170, 200), g.bar(circle(6.2, 40).move(0, 22), 170, 200),
  // janela de ejeção e o rasgo da alavanca, dos dois lados
  g.box(-88, -4, -10, 11, 14, { z: 17, r: 2 }), g.box(-91, -1, -12.2, 12.8, 2, { z: 18.6, r: 2.6 }), g.both((s) => g.box(-50, 57, 13.8, 22, 12, { z: 17.4 * s, r: 3.4 })),
  // respiros entre o trilho de cima e os laterais
  g.both((s) => join([82, 110, 138, 166].map((x) => obl(x, 18.6, 16, 5.6, s)))), g.both((s) => join([-186, -162, -138].map((x) => obl(x, 26.8, 12, 4, s, 0, 17)))),
  // sulco comprido que corre pela lateral
  g.both((s) => g.box(-204, -102, 5.6, 8.4, 1.4, { z: 18.6 * s, r: 0.6 })));
sup = sup.union(g.plate([[-93, 13.8], [-101, 13.8], [-110, 6], [-110, -3], [-104, -11.4], [-93, -11.4]], 6.6, { r: 1.6, b: 2, seg: 3, z: 19.6 }));
g.part('Caixa superior', sup.bevel({ width: 0.45, segments: 2, angle: 42 }), g.hollow(casco, -212, 178, -14, 27, 14.4));
g.part('Trilho superior', g.rail(-213, 185, 34.2, { base: 3 }), casco);
g.part('Trilhos laterais', g.both((s) => g.rail(92, 185, 3, { side: s > 0 ? 'right' : 'left', z: 18 * s, base: 3 })), casco);
const mb = [[18.4, -16.2], [18.4, -20], [12.4, -27.2]];
g.part('Guarda de baixo', [g.bar(shape([...mb, ...mb.slice().reverse().map(([z, y]) => [-z, y])]).round(0.8), 9, 186, { b: 0.8 }).subtract(g.bar(circle(10.4, 48).move(0, -9), 0, 200), g.both((s) => join([28, 52].map((x) => obl(x, -21.4, 15, 4.4, s, 40, 17))))), g.rail(64, 185, -26.4, { side: 'down', base: 3 })], casco);
g.part('Parafusos do cano', g.both((s) => join([12, 28, 44].map((x) => g.screw(x, -6, 18.4 * s, 4, 'torx', x)).concat([102, 174].map((x) => g.screw(x, 3, 22.6 * s, 3, 'hex', x))))), F);
/* ---------- transportador comprido, com a massa que anda por cima do cano ---------- */
g.part('Transportador do ferrolho', [g.turn([[-122, 11.8], [-121, 12.8], [-6, 12.8], [-5, 12]], { seg: 64, bore: 7.8 }).subtract(g.box(-54, 0, -20, -6, 18), g.both((s) => g.box(-112, -44, -4, 2.4, 3, { z: 12.8 * s, r: 0.8 }))), g.box(-122, 62, 13.4, 27.4, 20, { r: 1.6 }), g.box(-122, -6, 6, 16, 20, { r: 1.4 })], aco);
g.part('Ferrolho', [g.turn([[-66, 7.4], [-17, 7.8], [-16.4, 9.2], [-12, 9.2], [-11.6, 7.6], [-7, 7.6]], { seg: 48 }), ...[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5].map((a) => g.box(-8, -0.4, 6, 10.6, 4.8, { r: 0.5 }).rotate(a, 0, 0)), g.turn([[-8, 7.9], [-0.4, 7.9]], { bore: 6.1, seg: 40 })], aco);
g.part('Alavanca de armar', [g.turn([[0, 4.4], [16, 4.4], [17, 5.4], [18.6, 6.6], [32, 6.2], [34, 5]], { seg: 40 }).rotate(0, 90, 0).move(46, 18, -9.6), g.plate([[39, 12], [53, 12], [55, 18], [53, 24], [39, 24], [37, 18]], 4, { r: 2, b: 1, z: -22.2 })], F);
/* ---------- cano, bloco de gases com regulador e quebra-chama ---------- */
g.part('Cano', g.barrel([[-1, 13.4], [44, 13.4], [46, 11], [178, 9.8], [200, 9.4], [230, 9.4], [231, 9], [386, 8.8], [386.4, 7.4], [400, 7.4]], 7.62), liso);
g.part('Tubo do pistão', g.turn([[120, 5.2], [206, 5.2]], { y: 22, seg: 40 }), aco);
g.part('Bloco de gases', [g.bar(circle(12.4, 56).union(shape([[-8.6, 0], [8.6, 0], [8.6, 36], [-8.6, 36]])).round(1), 198, 230, { b: 0.9 }), g.turn([[228, 7.4], [236, 7.4], [237, 6.6]], { y: 22, seg: 44 }), g.pin(206, -8, 1.8, 19, { b: 0.2 }), g.pin(222, -8, 1.8, 19, { b: 0.2 })], F);
g.part('Regulador de gases', [g.turn([[236, 6], [237, 7], [243, 7], [244, 6]], { y: 22, seg: 40 }), g.box(238, 242.6, 24, 30.6, 5, { r: 1 })], aco);
g.birdcage(386.4, { len: 63.6, r: 12.4, bore: 6.4 });
/* ---------- caixa inferior de polímero, com o poço largo do 7,62 ---------- */
const perInf = [[8, -16.4], [8, -25], [5, -30], [3, -34], [2.6, -54], [5, -59], [4, -62.6], [-88, -78.4], [-94.4, -78.6], [-96.6, -76.6], [-96.4, -72], [-94.6, -66], [-94.8, -57], [-98, -50.8], [-104, -48.4], [-130.6, -48.4], [-137, -51], [-140.4, -57], [-140.2, -68], [-137.6, -74], [-135, -75.6], [-135, -80], [-147.5, -80], [-147.5, -48.4], [-188, -48.4], [-195, -44.6], [-214, -40.6], [-214, -16.4]];
let inf = g.plate(perInf, 28.4, { r: 1.4, b: 1.4, seg: 3 }).union(
  g.plate([[3, -31], [3.6, -60], [-89, -76.6], [-89.2, -52], [-86, -49], [-80, -48], [-79, -27], [-76, -23], [-4, -23]], 33.4, { r: 2.6, b: 2.6, seg: 4 }),
  g.plate([[5.6, -55.6], [5.2, -62], [-91.4, -79.2], [-91.4, -73.2]], 36, { r: 1.8, b: 1.7, seg: 3 }),
  g.box(-213, 7, -21.4, -16.4, 34, { r: 1.4 }), d(g.plate([[-96.8, -24.6], [-79, -24.6], [-79, -48.4], [-96.8, -48.4]], 5, { r: 2.4, b: 1.6, seg: 3, z: 14.8 })));
inf = inf.subtract(g.box(-87, -1.6, -95, -10, 27.2, { r: 1.6 }), g.box(-192, -100, -40, -10, 17.6, { r: 2 }), g.box(-138.6, -118.6, -60, -38, 8.4, { r: 1 }), d(g.plate([[-92.6, -27.8], [-84.8, -27.8], [-84.8, -41.8], [-92.6, -41.8]], 14, { r: 3.8, b: 0, z: 14 })), g.box(-95, -86, -43, -16, 5, { z: -14.6 }),
  g.both((s) => join([-8, -21, -34, -47, -60].map((x) => g.plate([[x, -48], [x - 4, -48], [x - 14, -62 + (x - 14) * 0.16], [x - 10, -62 + (x - 10) * 0.16]], 1.4, { r: 1, b: 0, z: 16.8 * s })))));
g.part('Caixa inferior', inf.bevel({ width: 0.45, segments: 2, angle: 44 }), g.hollow(pol, -87.2, -1.4, -80, -9, 13.9));
g.part('Gravação', [g.box(-68, -12, -44.8, -27.4, 1, { z: -16.5, r: 0.3 })], g.brand(pol, -40, -36, -17, 50, { model: 'ONÇA-PRETA', cal: '7,62x51', serial: 'FB-26-014', fill: areia ? '#3f3527' : '#a4a6a4', depth: 0.6 }).res(4));
g.part('Marcas do seletor', [g.box(-178, -136, -28, -21.8, 0.8, { z: -14.3, r: 0.3 })], g.mark(g.mark(g.mark(pol, 'S', -142, -25, -14.7, 3, { fill: '#e8e6df' }), '1', -158.6, -25, -14.7, 2, { fill: '#c0392b' }), 'A', -175, -25, -14.7, 3, { fill: '#c0392b' }).res(3));
g.part('Pinos', [pino(2, -22, 4, 35, { b: 1.2 }), pino(-202, -26, 4.4, 30.4, { b: 1.2 }), pino(-129.6, -37.8, 1.95, 29.4), pino(-108.6, -30, 1.95, 29.4)], liso);
g.part('Botão do carregador', [d(g.plate([[-92.2, -28.2], [-85.2, -28.2], [-85.2, -41.4], [-92.2, -41.4]], 7, { r: 3.4, b: 0.7, seg: 3, z: 14.4 })), d(cylinder(2, 20, { segments: 16 }).rotate(90, 0, 0).move(-88.7, -34.8, 2)), d(g.plate([[-92, -31], [-74, -31], [-72.4, -33], [-72.4, -37], [-74, -38.6], [-92, -38.6]], 2.8, { r: 1.4, b: 0.6, z: -15 }))], F);
g.part('Retém do ferrolho', [g.plate([[-71.6, -23.4], [-61, -23.4], [-61, -30], [-63, -31.6], [-63.4, -43.4], [-69.6, -43.4], [-70, -31.6], [-71.6, -30]], 3, { r: 1.2, b: 0.8, z: -16.4 }), g.box(-71.4, -61.2, -31, -23.6, 4.8, { z: -17.6, r: 1.2 }), g.box(-70, -63, -28, -14, 3, { z: -13, r: 0.4 })].map(t), F);
const haste = g.plate([[-138.2, -34.4], [-134.6, -33.6], [-128.6, -34.4], [-117, -35.8], [-115, -37.4], [-117, -39.2], [-128.6, -40.6], [-134.6, -41.4], [-138.2, -40.6], [-139.8, -37.4]], 4, { r: 1.6, b: 1.1, seg: 3 });
g.part('Seletor', [cylinder(4.7, 31, { segments: 36, bevel: 0.4 }).rotate(90, 0, 0).move(-134.6, -37.5, 0), haste.move(0, 0, -16.5), haste.move(0, 0, 16.5)].map(t), F);
g.part('Guarda-mato', t(g.strip([[-71.6, -70], [-74, -76.4], [-80, -78.6], [-104, -79.4], [-112, -78.4]], 3.2, 14, { smooth: 6, b: 1 })), pol);
g.part('Gatilho', g.trigger(-133.6, -44, { h: 29, w: 6.4, curve: 5, d: 7 }), F);
let p = g.post([[-137.7, -226.4, -171.4, 29, 3], [-130, -224, -165.6, 30, 3], [-118, -216.6, -157.8, 30, 2.8], [-108, -211, -154, 29.4, 2.8], [-97, -204.6, -151, 28.8, 2.8], [-85, -196.6, -147.4, 28, 2.9], [-70, -184.6, -141, 27.6, 3.4], [-60, -180.4, -140.9, 28, 3.8], [-47.9, -180, -140.9, 28.2, 4]], { cap: [2.4, 0], steps: 8, seg: 88 });
p = p.warp((v) => [v.x, v.y - (v.x + 199) * 0.2 * (1 - smoothstep(-137.7, -104, v.y)), v.z]);
g.part('Punho', d(p), g.grip(pol, 'checker', [[-185, -71], [-164, -78], [-184, -132], [-218, -125]], { pitch: 1.6 }));
/* ---------- carregador de aço de 20 tiros ---------- */
const c = g.mag({ x: -43.8, y: -14, len: 152, d: 80.6, w: 26.2, lean: 1.4, straight: 70, radius: 760, steps: 34,
  sec: shape([[-9.6, -40.3], [9.6, -40.3], [13.1, -37], [13.1, 32], [11, 38], [8, 40.3], [-8, 40.3], [-11, 38], [-13.1, 32], [-13.1, -37]]), foot: [4.6, 1.8],
  lines: [...[-27, 27].map((u) => ({ p: Array.from({ length: 17 }, (_, i) => [lerp(20, 140, i / 16), u]), w: 5.4, h: 1 })), ...[52, 76, 100].map((q) => ({ p: [[q, -14], [q + 17, 0], [q, 14]], w: 5, h: 1 }))] });
g.part('Carregador', [c.body, c.foot, g.box(-83, -5, -18, -9.4, 25, { r: 1 }).subtract(g.box(-81, 2, -40, 0, 21.4)), g.both((s) => g.plate([[-81, -10.4], [-50, -10.4], [-40, -13], [-40, -15], [-81, -15]], 3.6, { b: 0.5, z: 10.4 * s }))], g.metal('Anodizado', 0.05));
const bal = { r: 5.97, len: 51.2, bullet: 3.92, tip: 18, neck: 4.4 }, r1 = g.round(-81, -14.6, -3.2, bal), r2 = g.round(-80.8, -23.4, 4.2, bal);
g.part('Estojos no carregador', [r1.shell, r2.shell], g.brass());
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
/* ---------- coronha "bota": dobra para a direita, regula o comprimento e o apoio de rosto ---------- */
const placa = (q, w, r, k = 2) => sdf.extrude(shape(q).round(k), w, r);
parte('Placa da dobradiça', [g.bar(shape([[-18, -40], [18, -40], [18, 24], [11, 33], [-11, 33], [-18, 24]]).round(1.4), -197, -187, { b: 1 }), g.plate([[-198, 24], [-198, -34], [-188, -34], [-188, 24]], 8, { r: 1.6, b: 1.2, z: 19 }).subtract(g.box(-203, -180, -14, 6, 20, { z: 20 }))], pol);
parte('Eixo da dobradiça', g.turn([[-36, 4], [-35, 4.6], [25, 4.6], [26, 4]], { seg: 32 }).rotate(0, 0, 90).move(-196, 0, 22), F);
let fixa = placa([[-200, 25], [-205, 31], [-408, 31], [-412, 27], [-412, -17], [-408, -21], [-300, -22], [-236, -34], [-203, -34], [-200, -30]], 35, 5);
fixa = fixa.add(placa([[-201, 24], [-201, -34], [-228, -34], [-240, -26], [-240, 24]], 38, 4), 4).add(sdf.box(16, 19, 12, 2).move(-203, -4, 18.6), 1.6)
  .sub(placa([[-214, 14], [-214, -22], [-232, -22], [-292, -11], [-326, -11], [-326, 14]], 8, 0, 4).move(0, 0, 19.6), 1).sub(placa([[-214, 14], [-214, -22], [-232, -22], [-292, -11], [-326, -11], [-326, 14]], 8, 0, 4).move(0, 0, -19.6), 1);
for (let i = 0; i < 4; i++) fixa = fixa.add(sdf.box(3, 28, 33.4, 0.6).move(-238 - i * 24, 2, 0), 0.8);
parte('Coronha', g.sculpt(fixa, 1.6), pol);
const bota = [[-336, 25], [-332, 21], [-332, -23], [-336, -28], [-384, -31], [-416, -39], [-436, -55], [-448, -78], [-456, -96], [-464, -101], [-481, -101], [-481, 28], [-476, 31], [-442, 31], [-436, 25]];
let pe = placa(bota, 43, 7, 3).sub(sdf.box(140, 54.4, 35.6, 0).move(-350, 5, 0), 0.6)
  .sub(placa([[-428, 14], [-428, -34], [-446, -58], [-458, -86], [-470, -86], [-470, 14]], 6, 0, 4).move(0, 0, 21.6), 1.2).sub(placa([[-428, 14], [-428, -34], [-446, -58], [-458, -86], [-470, -86], [-470, 14]], 6, 0, 4).move(0, 0, -21.6), 1.2)
  .sub(placa([[-471, -26], [-441, -26], [-446, -48], [-456, -72], [-463, -88], [-471, -88]], 80, 0, 4), 1);
for (let i = 0; i < 3; i++) pe = pe.add(sdf.box(36, 3, 39.4, 0.8).move(-449, 6 - i * 10, 0), 0.8);
parte('Bota da coronha', g.sculpt(pe, 1.6), pol);
parte('Soleira', g.plate(smooth2([[-479, -4], [-479, -40], [-479, -92], [-480.6, -101], [-485, -103], [-488.4, -97], [-488, -70], [-487, -36], [-488, 4], [-489, 24], [-486.4, 31], [-481.6, 31], [-479.4, 26]], 6, true), 41, { b: 2.4, seg: 4 }).subtract(...Array.from({ length: 14 }, (_, i) => g.box(-496, -485.4, -91 + i * 8.6, -89 + i * 8.6, 32, { r: 0.6 }))), g.rubber());
parte('Apoio de rosto', g.sculpt(placa([[-216, 28], [-222, 38], [-232, 41.6], [-414, 41.6], [-424, 38], [-428, 31.4], [-428, 28]], 36, 8, 3).add(placa([[-300, 34], [-300, 10], [-306, 6], [-324, 6], [-328, 10], [-328, 34]], 42, 3, 2), 2).sub(sdf.box(260, 40, 36.4, 0).move(-320, 11, 0), 0.4), 1.2), pol);
parte('Botões da coronha', [g.both((s) => g.turn([[0, 6], [3, 6], [4, 5]], { seg: 40 }).rotate(0, s > 0 ? -90 : 90, 0).move(-314, 17, 20.4 * s)), g.box(-366, -346, -33, -28, 14, { r: 1.6 }), g.plate([[-206, 12], [-222, 12], [-222, 4], [-206, 4]], 4, { r: 2, b: 1, z: -19.4 })], F);
/* ---------- miras de ferro rebatíveis ---------- */
const A = (m) => m.move(-36, 11.9, 0), MY = 67.5;
g.part('Base da alça', [A(g.box(-165.5, -146.5, 24.6, 32.6, 24, { r: 0.8 }).subtract(g.rail(-176, -136, 22.3, { base: 3 }))), A(g.plate([[-168, 31.4], [-146, 31.4], [-146, 35], [-150, 38.6], [-164, 38.6], [-168, 35]], 20, { r: 1.2, b: 1 }).subtract(g.box(-164, -140, 33.4, 50, 12.6))), A(g.pin(-158, 35.8, 1.8, 22, { b: 0.3 })), A(g.turn([[0, 5.6], [4, 5.6], [4.6, 5]], { seg: 36 }).rotate(0, 90, 0).move(-158, 35.8, -9.6))], F);
g.part('Alça de mira', A(join([g.plate([[-161, 33.4], [-155, 33.4], [-155.4, 47], [-160.6, 47]], 11.6, { r: 1, b: 0.6 }), g.turn([[-3, 8.6], [-2.4, 9.2], [2.4, 9.2], [3, 8.6]], { seg: 48, bore: 2.4 }).move(-158, 55.6, 0).subtract(g.turn([[-6, 6.4], [-1, 2.4], [6, 2.4]], { seg: 32 }).move(-158, 55.6, 0))])), F);
g.part('Orelhas da massa', [g.both((s) => g.plate([[202, 34], [202, 44], [206, 48], [214, 48], [218, 44], [218, 34]], 3.2, { r: 1.6, b: 0.7, z: 7.4 * s })), g.pin(210, 42, 2, 20, { b: 0.4 })], F);
g.part('Massa de mira', [g.plate([[205, 38], [215, 38], [214, 60], [206, 60]], 11, { r: 1.4, b: 0.8 }).subtract(g.box(200, 220, 47, 80, 6, { r: 1 })), g.turn([[0, 2.6], [8, 2.6], [8.6, 1.05], [MY - 46.4, 0.95]], { seg: 24 }).rotate(0, 0, 90).move(210, 46.4, 0), g.turn([[-4, 10.6], [-3.4, 11.2], [3.4, 11.2], [4, 10.6]], { seg: 56, bore: 8.8 }).move(210, MY, 0).subtract(g.box(200, 220, MY + 6.4, 90, 9))], F);
g.part('Argolas da bandoleira', [g.wire([[196, -8, -10], [196, -8, -20], [196, -14, -25], [196, -26, -22], [196, -24, -12], [196, -14, -9]], 1.6, { closed: true, seg: 16 }), g.wire([[-218, -8, -16], [-218, -8, -24], [-218, -20, -27], [-218, -32, -24], [-218, -32, -16]], 1.8, { seg: 16 })], F);
/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -43.8, -20, 0, ['Carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -20, 0, 0, ['Transportador do ferrolho', 'Ferrolho', 'Alavanca de armar']);
g.joint('eixo_gatilho', -129.6, -37.8, 0, ['Gatilho']);
g.joint('eixo_seletor', -158.6, -37.5, 0, ['Seletor']);
g.joint('eixo_retem', -95.3, -34.8, 14, ['Botão do carregador']);
g.joint('eixo_retem_ferrolho', -90.4, -32, -14, ['Retém do ferrolho']);
g.joint('eixo_bochecha', -346, 34, 0, ['Apoio de rosto']);
g.joint('eixo_bota', -506, 0, 0, ['Bota da coronha', 'Soleira']);
g.joint('eixo_coronha', -222, 0, 22, ['Coronha', 'Botões da coronha', 'eixo_bochecha', 'eixo_bota']);
g.joint('eixo_massa', 210, 42, 0, ['Massa de mira']);
g.joint('eixo_alca', -194, 47.7, 0, ['Alça de mira']);
g.joint('eixo_regulador', 240, 22, 0, ['Regulador de gases']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 450, 0);
g.socket('soquete_ejecao', -46, 2, 18);
g.socket('soquete_mira', -60, 43);
g.socket('soquete_laser', 140, 3, -27);
g.socket('soquete_punho_frente', 125, -36);
g.socket('soquete_mao_direita', -186, -80);
g.socket('soquete_mao_esquerda', 125, -30);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -28 }, { y: -110, x: -4 }, { y: -240, x: -14, rz: -6 }, { y: -430, x: -34, rz: -16 }], seat: { y: -6 } },
  bolt: { joint: 'eixo_ferrolho', travel: 96, over: 2, lock: true, label: 'Puxar a alavanca de armar', held: { eixo_retem_ferrolho: { rx: -9 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -14 } },
  latch: { joint: 'eixo_retem', press: { z: -2.6 } },
  select: { joint: 'eixo_seletor', fire: { rz: 45 }, auto: { rz: 90 }, stops: [{ rz: 45 }, { rz: 90 }] },
  shell: { joint: 'eixo_capsula', at: { x: -56, y: 2, z: 16 }, speed: [-0.5, 1.5, 3] },
  rate: 575, auto: true, kick: 1.15, tilt: { rx: 34, rz: 8 },
});
g.anim('Dobrar a coronha', { cues: [[0.1, 'clique'], [0.75, 'clique'], [2.1, 'clique']] }, { eixo_coronha: [[0, { y: 0, ry: 0 }], [0.12, { y: 3, ry: 0 }], [0.7, { y: 3, ry: 180 }], [0.8, { y: 0, ry: 180 }], [1.5, { y: 0, ry: 180 }], [1.6, { y: 3, ry: 180 }], [2.05, { y: 3, ry: 0 }], [2.15, { y: 0, ry: 0 }]] });
g.anim('Regular a coronha', { cues: [[0.4, 'clique'], [1, 'clique']] }, { eixo_bota: [[0, { x: 0 }], [0.4, { x: 48 }], [1.6, { x: 48 }], [2, { x: 0 }]], eixo_bochecha: [[0.6, { y: 0 }], [1, { y: 11 }], [1.6, { y: 11 }], [2, { y: 0 }]] });
g.anim('Dobrar as miras', {}, { eixo_massa: [[0, { rz: 0 }], [0.35, { rz: -92 }], [1.2, { rz: -92 }], [1.6, { rz: 0 }]], eixo_alca: [[0, { rz: 0 }], [0.35, { rz: 90 }], [1.2, { rz: 90 }], [1.6, { rz: 0 }]] });
g.anim('Regulador de gases', {}, { eixo_regulador: [[0, { rx: 0 }], [0.4, { rx: 90 }], [1, { rx: 90 }], [1.4, { rx: 0 }]] });
// clarão, bala, cápsula e sons de manuseio; o disparo usa o cano e a cadência desta arma
kitArma('parafal');
som('Disparo', { modelo: 'parafal', cano: 400, cadencia: 575, quando: ['tiro'] });
