// Accuracy International AWM (L115A3), .338 Lapua Magnum, ação de ferrolho. 1.230 mm, cano de 686 mm, 5 tiros. Milímetros, x = 0 na frente da ação, y = 0 no eixo do cano.
const g = gun('AWM .338', { finish: 'Oxidado', stock: 'Preto', stockColor: '#1f2224', wear: 0.3 });
const M = g.metal(undefined, g.wear * 0.4), F = g.metal(), liso = g.metal(undefined, 0), aco = g.steel('#8a8e91', 0.28), anod = g.metal('Anodizado', 0);
const base = g.stock === 'Preto' ? { color: '#202325', dust: '#6f7072' } : null;
const pol = base ? mat('plastic', { color: base.color, rough: 0.55, grain: 0.8 }).layer('bump', { size: 0.0008, depth: 0.00003, oct: 2 }).layer('cavitycolor', { color: '#0a0a09', amount: 0.35 }).layer('scratch', { amount: 0.08, scale: 1.6, depth: 0.2 }).layer('dust', { color: base.dust, amount: 0.06 }).name('Polímero') : g.furniture();

/* ---------- cano pesado com seis canaletas e freio de boca ---------- */
let cano = g.barrel([[-22, 13], [0, 13], [0.6, 15.6], [62, 15.6], [120, 13.9], [300, 12.7], [640, 10.9], [661, 10.8]], 8.6);
cano = cano.subtract(...Array.from({ length: 6 }, (_, i) => g.turn([[0, 0.4], [9, 2.9], [441, 2.9], [450, 0.4]], { seg: 28 }).rotate(0, 0, -0.27).move(150, 15.1, 0).rotate(30 + i * 60, 0, 0)));
g.part('Cano', cano, liso);
let freio = g.turn([[632, 13.4], [634, 14.6], [650, 14.6], [652, 15.6], [702, 15.6], [706, 14]], { seg: 80 }).subtract(g.turn([[600, 10.95], [660, 10.95], [661, 5.2], [720, 5.2]], { seg: 56 }), ...[664, 677, 690].map((x) => g.box(x, x + 8.4, -8.4, 8.4, 60, { r: 1.6 })), g.both((s) => g.box(640, 720, -7, 7, 3, { z: 16.4 * s })));
g.part('Freio de boca', freio.bevel({ width: 0.4, segments: 2, angle: 46 }), M);

/* ---------- ação de fundo chato ---------- */
let acao = g.bar(shape([[-15, -17.6], [15, -17.6], [17.4, -14], [17.4, 5], [11.4, 15.4], [7.4, 17.6], [-7.4, 17.6], [-11.4, 15.4], [-17.4, 5], [-17.4, -14]]).round(0.8), -234, 0, { b: 0.8 });
acao = acao.subtract(g.turn([[-240, 11.1], [-20, 11.1], [-20, 13.05], [4, 13.05]], { seg: 72 }), g.plate([[-20, -4.4], [-20, 13.4], [-116, 13.4], [-121, 9], [-121, 0], [-116, -4.4]], 20, { r: 3, b: 0, z: 17 }), g.box(-114, -14, -30, -6, 21, { r: 2 }),
  // rasgo por onde desce a alavanca do ferrolho
  g.box(-240, -211, -14, 3, 20, { z: 16 }), g.box(-240, -216, -40, -4, 14));
g.part('Ação', acao.bevel({ width: 0.4, segments: 2, angle: 44 }), g.hollow(M, -240, -14, -14, 12.6, 11.4));
// gravação em peça própria, rente à lateral, para a textura caber nítida
g.part('Gravação', g.box(-161, -75, -5.6, 4.4, 1, { z: -17 }), g.mark(g.mark(M, 'ACCURACY INTERNATIONAL  ENGLAND', -118, 2.2, -17.5, 80, { font: 'sans', fill: '#a9adb0', depth: 0.1 }), '.338 LAPUA MAG   03L1157', -118, -2.6, -17.5, 56, { font: 'mono', fill: '#a9adb0', depth: 0.1 }).res(4));

/* ---------- ferrolho: corpo que gira com a alavanca, e a carcaça que só corre ---------- */
let corpo = g.turn([[-240, 10.4], [-238, 10.9], [-34, 10.9], [-33.4, 9.4], [-31, 9.4], [-30.6, 10.9], [-21, 10.9], [-20.4, 10.4]], { seg: 72 }).subtract(g.turn([[-22.4, 7.9], [-18, 7.9]], { seg: 48 }), ...[0, 60, 120, 180, 240, 300].map((a) => g.turn([[-29, 0.4], [-26, 3.4], [-19, 3.4]], { y: 13, seg: 20 }).rotate(a, 0, 0)));
g.part('Corpo do ferrolho', corpo.bevel({ width: 0.3, segments: 1, angle: 50 }), g.steel('#a7abae', 0.22));
g.part('Alavanca do ferrolho', [g.turn([[-230, 11.2], [-229, 12.6], [-218, 12.6], [-217, 11.2]], { seg: 64 }),
  // haste que sai do corpo, com o cotovelo para trás
  g.wire([[-223.5, -3.5, 7], [-224, -7, 16], [-226, -11.6, 26], [-232, -17.8, 38], [-240, -25, 51], [-245, -29.4, 59]], 4.3, { seg: 28 })], F);
g.part('Bola do ferrolho', g.turn([[0, 4.6], [1, 6.4], [7, 8.8], [15, 10.6], [22, 10.9], [28, 9.4], [31.4, 6], [32.4, 2]], { seg: 56 }).rotate(0, -90, 0).rotate(28, 0, 0).rotate(0, -22, 0).move(-242.6, -27.2, 55), pol);
let carc = g.turn([[-266, 6.4], [-265, 9], [-260, 11.4], [-250, 12.4], [-235.4, 12.8]], { seg: 72 }).union(g.box(-262, -236, 5, 14.6, 15, { r: 2 })).subtract(g.box(-258, -246, 10.4, 20, 5));
g.part('Carcaça do percussor', [carc.bevel({ width: 0.5, segments: 2, angle: 44 }), g.turn([[-270.6, 2.4], [-270, 4], [-262, 4]], { seg: 36 })], M);
g.part('Trava de segurança', [cylinder(4.4, 4, { segments: 36, bevel: 0.5 }).move(-249, 16, 0), g.plate([[-252.4, 14.4], [-245.4, 14.4], [-245.4, 17.6], [-252.4, 17.6]], 20, { r: 0.8, b: 0.7, z: 8 }), g.box(-254, -244, 13.6, 18.6, 3.4, { z: 18, r: 1 })], F);
g.part('Cápsula na câmara', g.round(-21.6, 0, 0, { r: 7.46, len: 69.2, bullet: 4.3, tip: 24.3, neck: 4.75 }).shell, g.brass());

/* ---------- coronha de furo para o polegar, em duas metades aparafusadas ---------- */
const liga = (p, w, r, q = 1) => sdf.extrude(shape(p).round(q), w, r);
const frente = [[-262, -5], [246, -5], [252, -9], [250, -20], [241, -36], [228, -43], [120, -47.6], [-6, -53], [-122, -55], [-226, -53], [-262, -46]];
const punho = smooth2([[-212, -50], [-217, -62], [-224, -82], [-232, -104], [-238, -124], [-243, -136], [-252, -141], [-276, -140], [-292, -136], [-304, -126], [-322, -112], [-346, -102], [-380, -99], [-420, -103], [-460, -112]], 5);
const traseira = [...punho, [-500, -122], [-504, -118], [-504, -2], [-500, 2], [-384, 2], [-376, -2], [-368, -11], [-356, -15.6], [-262, -15.6], [-240, -15]];
const furo = smooth2([[-262, -44], [-282, -37], [-312, -34], [-340, -36], [-354, -46], [-352, -62], [-338, -76], [-316, -90], [-296, -99], [-280, -98], [-272, -86], [-266, -66]], 6, true);
let co = liga(frente, 55, 7, 3).add(liga(traseira, 40, 9, 3), 10);
co = co.sub(sdf.extrude(shape(furo), 90, 0), 6);
// leito da ação, canal do cano, poço do carregador e alojamento do gatilho
co = co.sub(sdf.box(268, 40, 35.6, 0).move(-132, 2, 0), 0.6).sub(sdf.extrude(circle(14.4, 64), 134, 0).rotate(0, 90, 0).move(-313, 0.4, 0), 2).sub(sdf.box(270, 40, 34, 0).move(133, 7, 0), 0.6).sub(sdf.extrude(circle(17, 64), 270, 0).rotate(0, 90, 0).move(134, -4, 0), 0.4);
co = co.sub(sdf.box(107, 90, 31, 0).move(-63.5, -50, 0), 0.6).sub(sdf.box(76, 60, 17, 0).move(-168, -46, 0), 0.8);
// rebaixos longos dos lados e o encaixe do monopé
co = co.sub(sdf.extrude(shape([[-104, -23], [226, -23], [214, -36], [-104, -36]]).round(4), 6, 0).move(0, 0, 28.6), 1.4).sub(sdf.extrude(shape([[-104, -23], [226, -23], [214, -36], [-104, -36]]).round(4), 6, 0).move(0, 0, -28.6), 1.4).sub(sdf.extrude(circle(5.9, 48), 60, 0).rotate(90, 0, 0).move(-458, -112, 0), 0.4);
g.part('Coronha', g.sculpt(co, 1.5), g.grip(pol, 'stipple', [[-214, -62], [-262, -58], [-272, -90], [-284, -104], [-292, -130], [-246, -134]], { pitch: 1.4, depth: 0.28, border: false }));
g.part('Chassi', [g.box(-233, 6, -24, -17.8, 30, { r: 1 }).subtract(g.box(-116, -12, -40, 0, 27.6), g.box(-204, -134, -40, 0, 14)), g.box(150, 236, -20, -13, 26, { r: 2 })], liso);
const par = (x, y, z) => g.both((s) => [cylinder(5.2, 2.4, { segments: 40, bevel: 0.5 }).subtract(extrudeShape(shape(Array.from({ length: 6 }, (_, i) => [2.6 * Math.cos(i * Math.PI / 3), 2.6 * Math.sin(i * Math.PI / 3)])), 6, { axis: 'y' }).move(0, 2.4, 0)).rotate(90 * s, 0, 0).move(x, y, z * s)][0]);
g.part('Parafusos da coronha', [par(232, -15, 27.4), par(20, -14.4, 27.4), par(-124, -28, 27.4), par(-216, -36, 27.4), par(-388, -48, 19.8), par(-486, -60, 19.8)], aco);

/* ---------- apoio de rosto, soleira e monopé ---------- */
let bo = sdf.extrude(shape([[-384, -1], [-386, 8], [-392, 15], [-402, 18.6], [-478, 17], [-488, 12], [-491, 4], [-491, -1]]).round(2), 38, 9);
bo = bo.add(sdf.extrude(shape([[-392, -22], [-392, 4], [-484, 4], [-484, -22], [-474, -28], [-402, -28]]).round(3), 45, 3), 1.5).sub(sdf.box(150, 60, 39.6, 0).move(-440, -28.6, 0), 0.3);
g.part('Apoio de rosto', [g.sculpt(bo, 1.4)], pol);
g.part('Hastes do apoio', [-408, -468].map((x) => g.turn([[-34, 4], [6, 4]], { seg: 32 }).rotate(0, 0, 90).move(x, 0, 0)), aco);
g.part('Botão do apoio', g.both((s) => g.turn([[0, 7.4], [5, 7.4], [6, 6.6]], { seg: 48 }).rotate(0, s > 0 ? -90 : 90, 0).move(-438, -15, s * 22.2).subtract(...Array.from({ length: 14 }, (_, i) => cylinder(0.9, 12, { segments: 12 }).rotate(90, 0, 0).move(-438 + 7.8 * Math.cos(i * Math.PI / 7), -15 + 7.8 * Math.sin(i * Math.PI / 7), s * 25)))), F);
g.part('Calços da soleira', [-508, -512].map((x) => g.plate([[x - 0.2, -1], [x + 4.4, -1], [x + 4.4, -119], [x - 0.2, -119]], 37, { r: 0.6, b: 0.6 })), F);
g.part('Soleira de borracha', g.plate(smooth2([[-507, -8], [-507, -60], [-507, -112], [-508.6, -122], [-514, -125], [-520.6, -121], [-522.6, -108], [-520.6, -84], [-519.4, -60], [-520.4, -32], [-523, -10], [-522, 1], [-517, 5], [-510, 3.4]], 6, true), 40, { b: 3, seg: 4 }).subtract(...Array.from({ length: 11 }, (_, i) => g.box(-530, -518, -109.4 + i * 10, -107.4 + i * 10, 30, { r: 0.6 }))), g.rubber());
g.part('Monopé', [g.turn([[-128, 9.4], [-126, 11.4], [-118, 11.4], [-117, 5.6], [-56, 5.6]], { seg: 48 }).rotate(0, 0, 90).move(-458, 0, 0)], F);

/* ---------- guarda-mato e gatilho de dois estágios ---------- */
const gf = smooth2([[-126, -52], [-128, -62], [-134, -76], [-145, -85], [-160, -88], [-184, -88], [-201, -84], [-212, -74], [-217, -62]], 6);
g.part('Guarda-mato', [g.plate(shape([...gf, [-215, -50], [-126, -50]]).subtract(shape(smooth2([[-131.6, -54.6], [-133.4, -63], [-139, -74], [-148, -81], [-161, -84], [-184, -84], [-198, -80.4], [-208, -71.4], [-212, -60], [-211, -54.6], [-190, -54], [-150, -54]], 6, true))), 17, { b: 1.2, seg: 3 }).subtract(g.box(-196, -154, -56, -48, 8)), g.box(-222, -120, -54.4, -49, 24, { r: 1 }).subtract(g.box(-200, -142, -60, -40, 12))], M);
g.part('Gatilho', g.trigger(-172, -46, { h: 33, w: 8, curve: 8, d: 7 }), aco);
g.part('Retém do carregador', g.plate([[-118, -50], [-124, -50], [-126, -60], [-131, -68], [-129, -71], [-124, -69], [-119, -61]], 12, { r: 1.4, b: 1 }), g.grip(F, 'bars', [[-134, -60], [-120, -60], [-120, -72], [-134, -72]], { pitch: 1.8, border: false }));

/* ---------- carregador de 5 tiros ---------- */
let cx = g.plate([[-13.6, -20], [-13.6, -86], [-16, -89], [-112, -92.6], [-114, -90], [-113.4, -20]], 28, { r: 1.2, b: 2.4, seg: 3 }).subtract(g.box(-110.6, -16, -80, -10, 25), g.both((s) => g.box(-98, -90, -86, -26, 1.4, { z: 14.2 * s, r: 0.6 })), g.both((s) => g.box(-40, -32, -84, -26, 1.4, { z: 14.2 * s, r: 0.6 })));
g.part('Carregador', [cx.bevel({ width: 0.4, segments: 1, angle: 50 }), g.plate([[-10.6, -85.4], [-10.6, -90], [-115, -94], [-116.4, -92], [-116.4, -89.4]], 31, { r: 1, b: 1, seg: 3 }), g.box(-112, -15, -48, -46, 24)], M);
const b = { r: 7.46, len: 69.2, bullet: 4.3, tip: 24.3, neck: 4.75 }, r1 = g.round(-111, -23.4, -3.4, b), r2 = g.round(-110.6, -34, 4.4, b);
g.part('Estojo de cima', r1.shell, g.brass());
g.part('Bala de cima', r1.bullet, g.copper());
g.part('Estojo de baixo', r2.shell, g.brass());
g.part('Bala de baixo', r2.bullet, g.copper());

/* ---------- luneta 5-25x56, com base e anéis de uma peça só ---------- */
const LY = 63, X = -300, tubo = (p, o = {}) => g.turn(p.map(([x, r]) => [x + X, r]), { y: LY, seg: 88, ...o });
g.part('Base da luneta', [g.plate([[-196, 17.4], [-196, 25], [-22, 25], [-22, 17.4]], 21, { r: 1.4, b: 1 }).union(g.both((s) => g.box(-190, -28, 11.6, 19, 4, { z: 11.6 * s, r: 0.8 }))).subtract(...[-140, -100, -60].map((x) => g.box(x - 13, x + 13, 21, 30, 8, { r: 2 }))), ...[-178, -46].flatMap((x) => [
  g.bar(circle(21.4, 72).move(0, LY).union(shape([[-14, 22], [14, 22], [21.4, LY - 6], [-21.4, LY - 6]]), rect(52, 13, 3).move(0, LY)).round(1), x - 11.5, x + 11.5, { b: 0.9 }).subtract(g.turn([[x - 20, 16.95], [x + 20, 16.95]], { y: LY, seg: 72 }), g.box(x - 20, x + 20, LY - 0.5, LY + 0.5, 80), g.bar(shape([[-8.6, 27], [8.6, 27], [12.6, 40], [-12.6, 40]]).round(2), x - 20, x + 20)),
])], g.mark(anod, 'AI  34 mm', -178, 30, 15, 12, { font: 'sans', fill: '#a9adb0' }).res(2));
g.part('Parafusos dos anéis', [-178, -46].flatMap((x) => [-5.6, 5.6].flatMap((d) => [1, -1].map((s) => cylinder(2.7, 3, { segments: 28, bevel: 0.3 }).subtract(cylinder(1.4, 4, { segments: 6 }).move(0, 1.6, 0)).move(x + d, LY + 7, 23.4 * s)))), aco);
g.part('Luneta', [
  tubo([[2, 19.4], [4, 22], [40, 22], [42, 21.4], [43, 20.4]]).subtract(tubo([[-4, 18.6], [9, 18.6]])), tubo([[67, 20.6], [74, 20.4], [88, 17.4], [92, 17], [156, 17]]), tubo([[204, 17], [286, 17], [292, 17.6], [334, 29.4], [340, 30.4], [408, 30.4], [409, 31], [418, 31], [419, 30.2]]).subtract(tubo([[400, 24], [406, 27.6], [430, 28.6]])),
  // caixa das torres
  g.bar(rect(37, 37, 9).union(circle(18.6, 64)), X + 153, X + 207, { y: LY, b: 2 }),
].map((m) => m), anod);
g.part('Anel de zoom', [tubo([[43, 21.6], [44, 22.9], [66, 22.9], [67, 21.6]]), g.box(X + 48, X + 62, LY + 21, LY + 27.4, 5, { r: 1.6 })], g.knurl(anod, X + 45, X + 65, 22.9, { y: LY, pitch: 2.2 }).res(1.6));
g.part('Borracha da ocular', tubo([[-1, 20.4], [0, 22.6], [9, 22.8], [10, 22.1]], { bore: 18.6 }), g.rubber());
const torre = (h, r) => g.turn([[0, r * 0.82], [5, r * 0.82], [5.6, r], [h - 2, r], [h, r - 1.6], [h + 0.2, 2]], { seg: 88 });

g.part('Torre de elevação', torre(27, 17.6).rotate(0, 0, 90).move(X + 180, LY + 17.6, 0), g.metal('Anodizado', 0).glsl('vec3 q=P*1000.0-vec3(-120.0,0.0,0.0); float a=atan(q.z,q.x), r=length(q.xz), h=q.y-86.6; float u=abs(fract(a*8.2760)-0.5); if(r>16.6&&h>7.0&&h<17.0){ s.height-=0.0004*smoothstep(0.18,0.30,u); s.color*=1.0-0.35*smoothstep(0.18,0.30,u);} if(r>16.6&&h>0.2&&h<4.6){ float n=a*9.549297; float k=step(abs(fract(n+0.5)-0.5),0.07)*step(h,mod(floor(n+0.5),5.0)<0.5?4.4:2.8); s.color=mix(s.color,vec3(0.85),k); s.metal*=1.0-k; }', {}, { label: 'Marcas da torre' }).res(2));
g.part('Torre lateral', torre(21, 15.6).rotate(0, -90, 0).move(X + 180, LY, 17.6), g.metal('Anodizado', 0).glsl('vec3 q=P*1000.0-vec3(-120.0,63.0,0.0); float a=atan(q.y,q.x), r=length(q.xy), h=q.z-25.0; float u=abs(fract(a*7.0028)-0.5); if(r>14.6&&h>3.0&&h<12.0){ s.height-=0.0004*smoothstep(0.18,0.30,u); s.color*=1.0-0.35*smoothstep(0.18,0.30,u);}', {}, { label: 'Estrias da torre' }).res(1.6));
g.part('Foco lateral', [torre(18, 17.4).rotate(0, 90, 0).move(X + 180, LY, -17.6), g.turn([[0, 13], [9, 13], [10, 12]], { seg: 64 }).rotate(0, 90, 0).move(X + 180, LY, -35.4)], anod);
g.part('Lentes', [tubo([[5.6, 0.01], [6.6, 10], [9.4, 18.8]]), tubo([[400, 28], [406.4, 27.8], [409.6, 15], [411, 0.01]])], g.lens('#3a2a5a'));

/* ---------- bipé, dobrado para a frente ---------- */
g.part('Suporte do bipé', [g.plate([[196, -42], [196, -56], [204, -60], [236, -58], [242, -50], [242, -38]], 26, { r: 3, b: 2, seg: 3 })], M);
const perna = (s) => join([g.turn([[0, 6.6], [2, 7.6], [118, 7.6], [120, 6.6]], { seg: 40 }).subtract(...[30, 45, 60, 75, 90].map((x) => g.box(x, x + 6, 5.6, 12, 3.4, { r: 1 }))), g.turn([[116, 5.4], [206, 5.4]], { seg: 32 }).subtract(...Array.from({ length: 6 }, (_, i) => g.turn([[140 + i * 9, 9], [142.4 + i * 9, 9]], { seg: 32 }).subtract(g.turn([[130, 4.8], [210, 4.8]], { seg: 32 })))), g.turn([[118, 8.6], [119, 9.2], [128, 9.2], [129, 8.6]], { seg: 40 })]).rotate(0, -13 * s, 0).move(224, -58, 13 * s);
g.part('Pernas do bipé', [perna(1), perna(-1), g.box(212, 232, -64, -52, 30, { r: 3 }), g.pin(222, -54, 3.6, 40, { b: 0.8 })], M);
g.part('Pés do bipé', [1, -1].map((s) => g.turn([[202, 6.4], [204, 9], [218, 9.6], [223, 7.6], [224.6, 3]], { seg: 40 }).rotate(0, -13 * s, 0).move(224, -58, 13 * s)), g.rubber());
g.part('Argolas da bandoleira', [g.wire([[180, -22, -18], [180, -20, -34], [180, -34, -38], [180, -46, -34], [180, -44, -18]], 1.7, { seg: 16 }), g.wire([[-420, -40, -14], [-420, -38, -27], [-420, -52, -31], [-420, -64, -27], [-420, -62, -14]], 1.7, { seg: 16 })], F);

/* ---------- partes móveis ---------- */
g.joint('eixo_giro', -230, 0, 0, ['Corpo do ferrolho', 'Alavanca do ferrolho', 'Bola do ferrolho']);
g.joint('eixo_trava', -249, 16, 0, ['Trava de segurança']);
g.joint('eixo_ferrolho', -21, 0, 0, ['eixo_giro', 'eixo_trava', 'Carcaça do percussor']);
g.joint('eixo_municao', -111, -23.4, 0, ['Estojo de cima', 'Bala de cima']);
g.joint('eixo_carregador', -64, -50, 0, ['Carregador', 'Estojo de baixo', 'Bala de baixo', 'eixo_municao']);
g.joint('eixo_capsula', -21.6, 0, 0, ['Cápsula na câmara']);
g.joint('eixo_gatilho', -172, -40, 0, ['Gatilho']);
g.joint('eixo_retem', -121, -52, 0, ['Retém do carregador']);
g.joint('eixo_bipe', 222, -54, 0, ['Pernas do bipé', 'Pés do bipé']);
g.joint('eixo_bochecha', -438, 0, 0, ['Apoio de rosto', 'Hastes do apoio']);
g.joint('eixo_monope', -458, -120, 0, ['Monopé']);
g.joint('eixo_elevacao', X + 180, LY + 18, 0, ['Torre de elevação']);
g.joint('eixo_zoom', X + 55, LY, 0, ['Anel de zoom']);
g.socket('soquete_boca', 706.6, 0);
g.socket('soquete_ejecao', -70, 4, 18);
g.socket('soquete_mira', X - 90, LY);
g.socket('soquete_mao_direita', -246, -84);
g.socket('soquete_mao_esquerda', 60, -48);

const CUR = 106, ARMA = g.group.name, junta = (...L) => { const T = {}; for (const o of L) for (const k in o) T[k] = [...(T[k] ?? []), ...o[k]]; for (const k in T) T[k].sort((a, c) => a[0] - c[0]); return T; };
const P6 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => ({ x, y, z, rx, ry, rz });
const tiro = (t) => ({ eixo_gatilho: [[t, { rz: 0 }], [t + 0.05, { rz: -10 }], [t + 0.3, { rz: -10 }], [t + 0.4, { rz: 0 }]], [ARMA]: [[t + 0.05, { x: 0, rz: 0 }], [t + 0.1, { x: -34, rz: 5 }], [t + 0.24, { x: -18, rz: 2.6 }], [t + 0.55, { x: 0, rz: 0 }]] });
// ferrolho: levanta, puxa, joga a cápsula, empurra o próximo cartucho e tranca
const abre = (t) => ({ eixo_giro: [[t, { rx: 0 }], [t + 0.16, { rx: -60 }]], eixo_ferrolho: [[t + 0.14, { x: 0 }], [t + 0.36, { x: -CUR }]],
  eixo_capsula: [[t + 0.14, P6()], [t + 0.33, P6(-92)], [t + 0.4, P6(-100, 16, 40, 0, 40)], [t + 0.56, P6(-120, 20, 160, 0, 200)], [t + 0.98, P6(-160, -420, 320, 90, 460)]] });
const fecha = (t, pega = true) => ({ eixo_ferrolho: [[t, { x: -CUR }], [t + 0.24, { x: 0 }]], eixo_giro: [[t + 0.22, { rx: -60 }], [t + 0.4, { rx: 0 }]],
  ...(pega ? { eixo_municao: [[t + 0.04, P6()], [t + 0.12, P6(26, 13, 3, 0, 0, 5)], [t + 0.24, P6(89.4, 23.4, 3.4)], [t + 0.4, P6(89.4, 23.4, 3.4)], [t + 0.41, P6()]] } : {}) });
const volta = (t) => ({ eixo_capsula: [[t - 0.01, P6(-160, -420, 320, 90, 460)], [t, P6()]] });
const sai = [P6(2, -30), P6(8, -110, 0, 0, 0, 6), P6(16, -230, 0, 0, 0, 12), P6(26, -400, 0, 0, 0, 20)];
const tira = (t) => ({ eixo_carregador: [[t + 0.08, P6()], ...sai.map((p, i) => [t + 0.2 + i * 0.15, p])], eixo_retem: [[t, { rz: 0 }], [t + 0.1, { rz: -14 }], [t + 0.3, { rz: -14 }], [t + 0.42, { rz: 0 }]] });
const poe = (t) => ({ eixo_carregador: [[t, sai[3]], [t + 0.16, sai[2]], [t + 0.3, sai[1]], [t + 0.42, sai[0]], [t + 0.52, P6(0, -4)], [t + 0.58, P6()]] });
const vira = (a, c) => ({ [ARMA]: [[a, { x: 0, rx: 0, rz: 0 }], [a + 0.25, { x: 0, rx: 16, rz: 7 }], [c - 0.25, { x: 0, rx: 16, rz: 7 }], [c, { x: 0, rx: 0, rz: 0 }]] });
g.anim('Tirar o carregador', { seconds: 0.75, cues: [[0.1, 'carregador_solta']] }, tira(0));
g.anim('Colocar o carregador', { seconds: 0.7, cues: [[0.56, 'carregador_encaixa']] }, poe(0));
g.anim('Recarga', { seconds: 2.3, cues: [[0.3, 'carregador_solta'], [1.85, 'carregador_encaixa']] }, junta(vira(0, 2.3), tira(0.2), poe(1.3)));
g.anim('Recarga vazia', { seconds: 3.6, cues: [[0.1, 'ferrolho_abre'], [0.7, 'carregador_solta'], [2.35, 'carregador_encaixa'], [2.95, 'ferrolho_fecha']] }, junta(vira(0.35, 2.75), abre(0), tira(0.6), poe(1.8), fecha(2.7), volta(3.5)));
g.anim('Ciclar o ferrolho', { seconds: 1.3, cues: [[0.1, 'ferrolho_abre'], [0.36, 'capsula'], [0.8, 'ferrolho_fecha']] }, junta(abre(0), fecha(0.48), volta(1.2)));
g.anim('Atirar', { seconds: 0.7, cues: [[0.05, 'tiro']] }, tiro(0));
g.anim('Atirar e ciclar', { seconds: 2, cues: [[0.05, 'tiro'], [0.7, 'ferrolho_abre'], [0.96, 'capsula'], [1.4, 'ferrolho_fecha']] }, junta(tiro(0), abre(0.6), fecha(1.08), volta(1.9)));
g.anim('Trocar a trava', { seconds: 1.4, cues: [[0.15, 'seletor'], [0.6, 'seletor'], [1.05, 'seletor']] }, { eixo_trava: [[0, { ry: 0 }], [0.15, { ry: 40 }], [0.5, { ry: 40 }], [0.65, { ry: 78 }], [1, { ry: 78 }], [1.2, { ry: 0 }]] });
g.anim('Abrir o bipé', { seconds: 2.4, cues: [[0.5, 'bipe_trava'], [1.9, 'bipe_trava']] }, { eixo_bipe: [[0, { rz: 0 }], [0.5, { rz: -94 }], [1.4, { rz: -94 }], [1.9, { rz: 0 }]] });
g.anim('Ajustar a coronha', { seconds: 2.8, cues: [[0.4, 'clique'], [1.1, 'clique']] }, { eixo_bochecha: [[0, { y: 0 }], [0.4, { y: 16 }], [1.8, { y: 16 }], [2.2, { y: 0 }]], eixo_monope: [[0.6, { y: 0 }], [1.1, { y: -46 }], [1.9, { y: -46 }], [2.4, { y: 0 }]] });
g.anim('Regular a luneta', { seconds: 2.4, cues: [[0.1, 'clique'], [0.4, 'clique'], [1, 'clique']] }, { eixo_elevacao: [[0, { ry: 0 }], [0.6, { ry: -72 }], [1.5, { ry: -72 }], [2.1, { ry: 0 }]], eixo_zoom: [[0.5, { rx: 0 }], [1.1, { rx: 110 }], [1.6, { rx: 110 }], [2.2, { rx: 0 }]] });
