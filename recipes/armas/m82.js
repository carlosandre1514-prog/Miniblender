// Barrett M82A1, fuzil antimaterial semiautomático 12,7×99 mm de recuo curto. 1448 mm de comprimento, cano de 737 mm, 10 tiros. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('M82A1', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.3 });
const M = g.metal(), P = g.furniture(), aco = g.steel('#a0a3a6', 0.28), esc = g.steel('#55585c', 0.42);

/* ---------- caixa superior de chapa, vazada na frente ---------- */
const sec = shape([[-30, -34], [30, -34], [32, -30], [32, 26], [22, 40], [-22, 40], [-32, 26], [-32, -30]]).round(3);
let cx = g.bar(sec, -716, 0, { b: 1.2 }).subtract(g.bar(sec.offset(-3), -712, 4, { b: 0 }), g.plate(shape([[-474, -14], [-326, -14], [-326, 24], [-462, 24], [-474, 12]]).round(4), 24, { b: 0, z: 30 }), g.box(-690, -170, -60, -30, 54),
  ...Array.from({ length: 6 }, (_, i) => g.both((s) => g.pin(-34 - i * 26, -2, 9.5, 14).move(0, 0, s * 31))), ...Array.from({ length: 6 }, (_, i) => g.pin(0, 0, 8, 20).rotate(90, 0, 0).move(-34 - i * 26, -34, 0)), g.box(-640, -330, -6, 3, 14, { z: 31, r: 2 }));
cx = cx.union(g.both((s) => join([g.bead([[-700, 14], [-490, 14]], 32 * s, { w: 9, h: 1.8 }), g.bead([[-300, 14], [-20, 14]], 32 * s, { w: 9, h: 1.8 })])));
g.part('Caixa superior', cx.bevel({ width: 0.4, segments: 2, angle: 42 }), g.brand(M, -590, -8, -32.2, 110, { look: 'linha', model: 'M82A1', cal: '12.7x99', serial: 'FB-26-069' }));
g.part('Placa dianteira', g.bar(sec.offset(1.4), -10, 6, { b: 1.4 }).subtract(g.turn([[-14, 23], [10, 23]], { seg: 56 })), M);
g.part('Trilho superior', g.rail(-560, -110, 40, { side: 'up', base: 5 }), M);
g.part('Rebites', g.both((s) => join([-700, -640, -500, -310, -200, -20].flatMap((x) => [g.rivet(x, -26, 32 * s, 3, 1.4), g.rivet(x, 23, 32 * s, 3, 1.4)]))), M);

/* ---------- cano com raias externas e freio em seta ---------- */
let cano = g.barrel([[-306, 21], [-150, 21], [-140, 19], [100, 17.4], [420, 15], [470, 14]], 12.7, { crown: false });
cano = cano.subtract(...Array.from({ length: 6 }, (_, i) => g.turn([[40, 0.4], [48, 3.4], [370, 3.4], [378, 0.4]], { y: 19, seg: 16 }).rotate(i * 60 + 30, 0, 0)));
g.part('Cano', cano, M);
g.part('Chaveta do cano', [g.turn([[-132, 24], [-130, 26], [-112, 26], [-110, 24]], { seg: 64 }), g.box(-128, -114, 20, 34, 16, { r: 2 })], M);
const seta = shape([[408, -17], [408, 17], [420, 22], [430, 46], [446, 46], [458, 24], [462, 24], [472, 46], [488, 46], [500, 20], [500, -20], [488, -46], [472, -46], [462, -24], [458, -24], [446, -46], [430, -46], [420, -22]]).round(1.6);
let fb = extrudeShape(seta, 42, { axis: 'y', bevel: 2, bevelSegments: 3 }).subtract(g.turn([[400, 14.4], [474, 14.4]], { seg: 48 }), g.turn([[440, 7.6], [510, 7.6]], { seg: 40 }), ...[438, 480].map((x) => g.box(x - 8, x + 6, -15, 15, 120, { r: 2 }).warp((v) => [v.x - Math.abs(v.z) * 0.34, v.y, v.z])));
g.part('Freio de boca', fb.bevel({ width: 0.6, segments: 2, angle: 40 }), g.soot(M, 460, 50, 0.6));
g.part('Molas do cano', g.both((s) => join([g.spring(-296, -124, 24, 6, 1.2, 22, s * 14)])), aco);

/* ---------- caixa inferior ---------- */
let inf = g.plate(shape([[-178, -32], [-184, -52], [-196, -58], [-300, -62], [-310, -84], [-484, -86], [-492, -62], [-500, -58], [-700, -60], [-740, -64], [-890, -86], [-930, -88], [-934, -80], [-934, 20], [-926, 28], [-720, 28], [-712, 20], [-712, -32]]).round(4), 58, { b: 3, seg: 4 }).subtract(g.box(-478, -316, -120, 0, 38, { r: 1 }), g.box(-705, -186, -54, 0, 52, { r: 1 }), g.plate(shape([[-760, -52], [-900, -70], [-908, -64], [-908, -10], [-760, -10]]).round(8), 80, { b: 0 }), g.box(-594, -556, -80, -40, 11), g.both((s) => g.plate(shape([[-324, -42], [-470, -42], [-470, -76], [-324, -74]]).round(5), 3, { b: 1, z: s * 29 })));
g.part('Caixa inferior', inf.bevel({ width: 0.5, segments: 2, angle: 44 }), M);
g.part('Capa da coronha', g.body([[-930, 34, 20, 50, 2.6], [-922, 37, 18, 56, 2.4], [-752, 40, 18, 56, 2.4], [-742, 37, 20, 50, 2.6]], { steps: 7, seg: 72, cap: [2, 2] }), g.rubber('#26272a'));
g.part('Soleira', g.plate([[-930, 32], [-942, 28], [-948, -10], [-947, -70], [-940, -92], [-930, -92]], 58, { r: 6, b: 6, seg: 5 }), g.grip(g.rubber('#1b1c1d'), 'bars', [[-952, 26], [-936, 26], [-936, -86], [-952, -86]], { pitch: 6, depth: 1, border: false }));
g.part('Punho', g.post([[-176, -642, -602, 30, 2.8], [-172, -644, -598, 34, 2.7], [-148, -636, -590, 36, 2.6], [-120, -624, -582, 36, 2.6], [-96, -616, -573, 35, 2.6], [-78, -614, -566, 34, 2.7], [-64, -618, -562, 33, 3], [-54, -622, -562, 33, 3.4]], { cap: [2.6, 0], steps: 8, seg: 80 }), g.grip(P, 'checker', [[-608, -80], [-576, -82], [-600, -164], [-636, -164]], { pitch: 2, depth: 0.5 }));
g.part('Guarda-mato', g.strip([[-498, -60], [-500, -82], [-510, -98], [-528, -104], [-552, -102], [-566, -92], [-572, -60]], 4, 18, { smooth: 8, b: 1.2 }), M);
g.part('Gatilho', g.plate([...smooth2([[-534, -54], [-535, -66], [-539, -76], [-539, -83], [-535, -89], [-531.6, -91]], 5), [-532.6, -92.6], [-536, -92], ...smooth2([[-542.6, -89], [-547, -80], [-549, -68], [-550, -54]], 5)], 8, { r: 0.6, b: 1.8, seg: 3 }), aco);
g.part('Seletor', [g.pin(-588, -46, 7, 5, { b: 0.8 }).move(0, 0, -30), g.plate([[-592, -40], [-566, -42], [-562, -46], [-566, -50], [-592, -52]], 4, { r: 2.4, b: 1.2, z: -33 })], M);
g.part('Marca do seletor', g.box(-583, -577, -36, -33, 0.8, { z: -29, r: 0.4 }), mat({ color: '#d23a2a', rough: 0.5 }).name('Vermelho'));
g.part('Retém do carregador', g.plate([[-486, -62], [-496, -62], [-502, -78], [-498, -92], [-489, -88]], 20, { r: 2.4, b: 1.4 }), M);
g.part('Pinos', [[-196, -44], [-706, -44]].map(([x, y]) => [g.pin(x, y, 5, 62, { b: 1 }), g.wire([[x, y, 31], [x + 4, y - 4, 33], [x + 10, y - 12, 33], [x + 2, y - 16, 33], [x - 4, y - 8, 33]], 1.1, { closed: true })]).flat(), esc);

/* ---------- ferrolho e alavanca ---------- */
g.part('Ferrolho', [g.plate([[-560, -22], [-560, 14], [-552, 22], [-360, 22], [-350, 14], [-350, -22]], 48, { r: 3, b: 3, seg: 4 }).subtract(g.box(-540, -400, -30, -10, 28)), g.turn([[-352, 15], [-310, 15], [-307, 13.6]], { seg: 56 }).subtract(g.turn([[-311, 10.6], [-300, 10.6]], { seg: 32 }), ...[0, 60, 120, 180, 240, 300].map((a) => g.box(-330, -300, 10, 20, 5).rotate(a + 30, 0, 0))), g.box(-440, -424, -5, 2, 20, { z: 30, r: 1 }), g.turn([[0, 6], [2, 7], [16, 7.6], [28, 6.6], [31, 4], [31.6, 0]], { seg: 36 }).rotate(0, -90, 0).move(-432, -1.5, 36)], aco);
g.part('Mola recuperadora', [g.spring(-706, -560, 0, 9, 1.4, 16), g.turn([[-708, 4], [-600, 4]], { seg: 24 })], g.steel('#9a9da0', 0.3));

/* ---------- alça de transporte, luneta, bipé e monopé ---------- */
g.part('Alça de transporte', [g.both((s) => g.plate([[-94, 38], [-80, 38], [-84, 56], [-120, 78], [-128, 74], [-104, 54]], 4, { r: 3, b: 1.2, z: s * 25 })), g.turn([[-27, 6], [-25, 9], [25, 9], [27, 6]], { seg: 40 }).rotate(0, 90, 0).move(-122, 74, 0), g.box(-96, -76, 34, 42, 56, { r: 2 })], P);
g.scope(-420, 82, { len: 390, tube: 30, obj: 60, eye: 44, rings: [-510, -330], base: 45 });
g.foldBipod(-46, -46, 300, { r: 6, abre: 24, z: 22, base: 14 });
g.part('Monopé', [g.turn([[0, 9], [2, 10], [34, 10], [36, 7], [66, 7], [67, 13], [72, 14], [78, 13], [80, 10]], { seg: 48 }).rotate(0, 0, -90).move(-880, -82, 0)], g.knurl(M, -892, -868, 9.6, { y: -100 }));
g.part('Miras de ferro', [g.box(-30, -14, 40, 50, 14, { r: 1.4 }), g.both((s) => g.plate([[-28, 48], [-25, 64], [-19, 64], [-16, 48]], 2.4, { r: 2, b: 0.6, z: s * 5.6 })), g.plate([[-23.4, 48], [-23, 60], [-20.6, 60], [-20, 48]], 1.8, { b: 0.2 })], M);

const c = g.longMag({ x: -397, y: -34, len: 116, d: 154, w: 36, lean: 0, r: 4, ribs: [0.2, 0.5, 0.8], ribw: 7, rib: 1.4, rows: [0.5, 0.92], foot: [5, 2], cal: '12,7x99' });
g.longRig({
  capsula: { cal: '12,7x99', x: -307, at: { x: -80, y: 6, z: 26 }, sai: [-0.4, 1.6, 3] },
  ferrolho: { n: ['Ferrolho'], x: -307, curso: 132, lock: true }, gatilho: { n: ['Gatilho'], x: -542, y: -50 }, retem: { n: ['Retém do carregador'], x: -490, y: -64, press: { rz: 12 } },
  seletor: { n: ['Seletor'], x: -588, y: -46, z: -30, stops: [{ rz: 90 }], fire: { rz: 90 } }, mag: c,
  eixos: [['eixo_cano', -122, 0, 0, ['Cano', 'Freio de boca', 'Chaveta do cano', 'Molas do cano']], ['eixo_mola', -708, 0, 0, ['Mola recuperadora']], ['eixo_alca_transporte', -86, 40, 0, ['Alça de transporte']], ['eixo_monope', -880, -82, 0, ['Monopé']]],
  boca: [500, 0], mira: [-625, 82], ejecao: [-400, 6, 32], mao: [-606, -112], mao2: [-250, -60], rate: 120, kick: 2.6, tilt: { rx: 22, rz: 7 },
});
g.anim('Recuo do cano', { seconds: 0.9 }, { eixo_cano: [[0, { x: 0 }], [0.05, { x: -26 }], [0.3, { x: 0 }]] });
g.anim('Ajustar o monopé', { seconds: 1.8 }, { eixo_monope: [[0, { y: 0 }], [0.5, { y: -44 }], [1.1, { y: -44 }], [1.6, { y: 0 }]] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Caixa inferior': -0.1 });
