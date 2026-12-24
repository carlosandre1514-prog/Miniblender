// Rifle de assalto de jogo, desenho próprio. Medidas em milímetros: cano para +X, eixo do cano em y = 0.
const mm = 0.001;
const cor = param('corpo', '#6a6a55', { label: 'Corpo' });
const corMetal = param('metal', '#23262a', { label: 'Metal' });
const corDetalhe = param('detalhe', '#d8642a', { label: 'Detalhe' });
const comMira = param('mira', true, { label: 'Mira óptica' });
const uso = param('desgaste', 0.4, { min: 0, max: 1, label: 'Desgaste' });

// ---- materiais
const polimero = mat('plastic', { color: cor, rough: 0.58, grain: 0.5 })
  .layer('bump', { size: 0.0011, depth: 0.00003, oct: 2 })
  .layer('cavitycolor', { color: '#14140f', amount: 0.45 })
  .layer('edgewear', { color: '#a5a58f', amount: uso * 0.7, metal: 0, rough: 0.5 })
  .layer('dust', { amount: 0.12 + uso * 0.2 }).name('Polímero');
const metal = mat('paint', { color: corMetal, rough: 0.4, orange: 0.1, vary: 0.2 })
  .layer('edgewear', { color: '#9ba0a6', amount: 0.2 + uso * 0.6, metal: 1, rough: 0.3 })
  .layer('scratch', { amount: uso * 0.4 }).layer('smudge', { amount: 0.3 }).name('Metal anodizado');
const aco = mat('metal', { color: '#777b80', rough: 0.3, wear: 0.4 }).layer('cavitycolor', { amount: 0.5 }).name('Aço');
const borracha = mat('rubber', { color: '#17181a', rough: 0.82 }).name('Borracha');
const destaque = mat('paint', { color: corDetalhe, rough: 0.42 }).layer('edgewear', { amount: uso * 0.7 }).name('Detalhe');
const lente = mat({ color: '#0a0b14', rough: 0.03 }).phys({ clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 1 }).name('Lente');
const tinta = { color: '#d9d8cc', rough: 0.6, depth: 0.004 };

// ---- ajudantes
const peca = (nome, m, material, o) => add(nome, m.scale(mm), material, o);
const perfil = (pts, z, r = 0, b = 0.8, seg = 2) => extrudeShape(r ? shape(pts).round(r) : shape(pts), z, { bevel: b, bevelSegments: seg });
const barra = (forma, x0, x1, b = 0) => extrudeShape(forma, x1 - x0, { bevel: b, bevelSegments: 2 }).rotate(0, 90, 0).move((x0 + x1) / 2, 0, 0); // seção (z,y) corrida em X
const torno = (p, o) => lathe(p, { segments: 64, ...o }).rotate(0, 0, -90); // perfil [raio, x]
const pino = (x, y, r, z) => cylinder(r, z * 2, { segments: 24, bevel: 0.4 }).rotate(90, 0, 0).move(x, y, 0);
const dois = (f) => [1, -1].map(f);
const chanfro = (w, h, c) => shape([[-w + c, h], [w - c, h], [w, h - c], [w, -h + c], [w - c, -h], [-w + c, -h], [-w, -h + c], [-w, h - c]]);

// ---- receptor superior
let sup = perfil([[-98, -20], [110, -20], [110, 24], [104, 28], [-88, 28], [-98, 18]], 40).intersect(barra(chanfro(18, 28.6, 8), -120, 130));
sup = sup.subtract(box(64, 19, 12).move(36, 5, 18)); // janela de ejeção
sup = sup.subtract(...dois((s) => box(60, 1.4, 2).move(-52, -4, 18 * s)), ...dois((s) => box(1.4, 26, 2).move(-22, 9, 18 * s)));
sup = sup.union(perfil([[-4, 17], [-22, 12], [-22, -8], [-4, -4]], 8, 0, 0).move(0, 0, 19)); // defletor
peca('Receptor', sup.bevel({ width: 0.9, segments: 2, angle: 28 }), metal
  .decal({ text: 'VT-7 VESPA', font: 'display', at: [-0.053, 0.0035, 0.018], normal: [0, 0, 1], size: 0.042, ...tinta })
  .decal({ text: 'VT-7 VESPA', font: 'display', at: [-0.053, 0.0035, -0.018], normal: [0, 0, -1], size: 0.042, ...tinta })
  .decal({ text: 'ARGILA ARMAS · CAL 6,5 MM · Nº 004217', font: 'mono', at: [0.045, -0.013, -0.018], normal: [0, 0, -1], size: 0.078, ...tinta }).res(1.6));
peca('Ferrolho', perfil([[6, -3], [66, -3], [66, 13], [6, 13]], 26, 3).subtract(box(3, 20, 4).move(18, 5, 13), box(14, 3, 3).move(48, 9, 13)).bevel({ width: 0.5, segments: 2 }), aco);
peca('Alavanca de manejo', perfil([[-112, 12], [-94, 12], [-94, 20], [-112, 20]], 46, 2, 1.2).union(perfil([[-116, 10], [-108, 10], [-108, 22], [-116, 22]], 52, 2, 1)), metal);

// ---- trilho de encaixe no topo
const N = 46, passo = 10, tx0 = -88;
const dentes = [[tx0, 26], [tx0 + N * passo + 5, 26], [tx0 + N * passo + 5, 35.4]];
for (let i = N; i > 0; i--) { const x = tx0 + i * passo; dentes.push([x, 35.4], [x, 32.4], [x - 5, 32.4], [x - 5, 35.4]); }
dentes.push([tx0, 35.4]);
const secao = shape([[-8.2, 25], [8.2, 25], [8.2, 30], [10.6, 32.2], [10.6, 34], [9, 35.4], [-9, 35.4], [-10.6, 34], [-10.6, 32.2], [-8.2, 30]]);
peca('Trilho', extrudeShape(shape(dentes), 30).intersect(barra(secao, tx0 - 5, tx0 + N * passo + 10)).bevel({ width: 0.35, segments: 1, angle: 30 }), metal);

// ---- guarda-mão ventilado
const gx0 = 111, gx1 = 372;
let guarda = barra(chanfro(23, 27, 12), gx0, gx1).subtract(barra(circle(17.5, 48), gx0 - 5, gx1 + 5));
guarda = guarda.intersect(perfil([[gx0, -40], [gx1 - 26, -40], [gx1, 8], [gx1, 40], [gx0, 40]], 70, 0, 0));
const fenda = (w) => extrudeShape(rect(w, 8, 4), 30);
const furos = [];
for (let i = 0; i < 6; i++) {
  const x = 138 + i * 40;
  furos.push(fenda(29).move(x, 0, 23), fenda(29).move(x, 0, -23));
  if (i < 5) furos.push(fenda(29).rotate(45, 0, 0).move(x + 8, -23, 18), fenda(29).rotate(-45, 0, 0).move(x + 8, -23, -18), fenda(29).rotate(-45, 0, 0).move(x + 8, 23, 18), fenda(29).rotate(45, 0, 0).move(x + 8, 23, -18));
  if (i < 5) furos.push(fenda(29).rotate(90, 0, 0).move(x + 8, -30, 0));
}
guarda = guarda.subtract(...furos).bevel({ width: 0.8, segments: 2, angle: 28 });
peca('Guarda-mão', guarda, polimero.res(1.4));
peca('Anel do guarda-mão', barra(chanfro(24.4, 28.4, 12.6).subtract(circle(17, 40)), 105, 116, 1), metal);

// ---- cano, bloco de gases e freio de boca
peca('Cano', torno([[0, 100], [13, 100], [13, 210], [10.5, 214], [10.5, 340], [9, 344], [9, 446], [0, 446]]), aco);
peca('Tubo de gases', torno([[0, 110], [4.4, 110], [4.4, 330], [0, 330]], { segments: 24 }).move(0, 21, 0), aco);
let freio = torno([[4.4, 505], [4.4, 440], [11, 440], [11, 446], [13.4, 448], [13.4, 500], [11.5, 505]], { closed: true, segments: 72 });
for (let i = 0; i < 3; i++) freio = freio.subtract(extrudeShape(rect(8, 13, 3), 60).rotate(0, 0, -16).move(459 + i * 14.5, 0, 0));
freio = freio.subtract(...[0, 1, 2].map((i) => box(5, 12, 5).move(459 + i * 14.5, 12, 0)));
peca('Freio de boca', freio.bevel({ width: 0.5, segments: 2, angle: 35 }), metal);

// ---- receptor inferior, guarda-mato e gatilho
let inf = perfil([[-98, -18], [80, -18], [88, -70], [14, -78], [9, -55], [-46, -55], [-60, -47], [-98, -36]], 34, 0, 0).intersect(barra(chanfro(17, 80, 5), -120, 130).move(0, 0, 0));
inf = inf.subtract(perfil([[26, -60], [76, -56], [80, -90], [22, -90]], 25, 0, 0)); // boca do carregador
inf = inf.subtract(...dois((s) => perfil([[24, -30], [66, -30], [70, -56], [20, -61]], 3, 3, 0).move(0, 0, 17.6 * s)));
inf = inf.subtract(...dois((s) => box(66, 1.3, 2).move(-56, -28, 17 * s)));
peca('Receptor inferior', inf.bevel({ width: 0.9, segments: 2, angle: 28 }), polimero
  .decal({ text: 'S', font: 'sans', at: [-0.071, -0.031, 0.017], normal: [0, 0, 1], size: 0.0045, ...tinta, depth: 0.003 })
  .decal({ text: 'A', font: 'sans', at: [-0.046, -0.0245, 0.017], normal: [0, 0, 1], size: 0.0045, ...tinta, color: corDetalhe, depth: 0.003 }).res(1.4));
const mato = shape([[8, -50], [12, -94], [-40, -94], [-56, -52]]).round(9).subtract(shape([[2.5, -50], [6, -88.5], [-37, -88.5], [-50.5, -50]]).round(8)).subtract(rect(120, 20).move(-20, -46));
peca('Guarda-mato', extrudeShape(mato, 13, { bevel: 1.4, bevelSegments: 2 }), polimero);
peca('Gatilho', extrudeShape(shape(smooth2([[-12, -52], [-20, -52], [-22, -64], [-19, -76], [-13, -83], [-10, -82], [-13, -74], [-14, -64], [-11, -56]], 6, true)), 7, { bevel: 1.5, bevelSegments: 3 }), destaque);

// ---- punho com escamas de aderência
const punho = loft([
  { p: [-64, -44, 0], w: 27, d: 44, n: 3.2 }, { p: [-66, -56, 0], w: 27, d: 42, n: 3.2 }, { p: [-72, -80, 0], w: 28.5, d: 41, n: 3 },
  { p: [-79, -106, 0], w: 30, d: 44, n: 3 }, { p: [-86, -132, 0], w: 30, d: 45, n: 3 }, { p: [-91, -152, 0], w: 31, d: 49, n: 3.2 }, { p: [-93, -159, 0], w: 31, d: 50, n: 3.2 },
], { segments: 48, steps: 10, caps: true, up: [1, 0, 0] }).subtract(box(120, 40, 60).rotate(0, 0, 12).move(-88, -176, 0)).bevel({ width: 1.8, segments: 3, angle: 40 });
peca('Punho', punho, borracha.layer('hex', { color: '#0e0f10', size: 0.0042, gap: 0.12, depth: 0.0006 }, { mask: 'smoothstep(-0.062,-0.07,P.y)*smoothstep(-0.156,-0.15,P.y)*smoothstep(0.55,0.8,abs(N.z))' }).res(1.6));

// ---- carregador curvo com nervuras
const eixoC = (t) => { const a = t * 0.42; return [50 + 390 * (1 - Math.cos(a)) + 8 * t, -58 - 390 * Math.sin(a)]; };
const lado = (o) => Array.from({ length: 13 }, (_, i) => { const t = i / 12, p = eixoC(t), a = t * 0.42; return [p[0] + o * Math.cos(a), p[1] + o * Math.sin(a)]; });
const faixa = (o0, o1, t0, t1) => { const n = 9, A = [], B = []; for (let i = 0; i <= n; i++) { const t = lerp(t0, t1, i / n), p = eixoC(t), a = t * 0.42; A.push([p[0] + o0 * Math.cos(a), p[1] + o0 * Math.sin(a)]); B.unshift([p[0] + o1 * Math.cos(a), p[1] + o1 * Math.sin(a)]); } return shape([...A, ...B]); };
let mag = extrudeShape(shape([...lado(-27), ...lado(27).reverse()]), 24, { bevel: 2.4, bevelSegments: 3 });
const sulco = (o0, o1, t0, t1) => dois((s) => extrudeShape(faixa(o0, o1, t0, t1), 3).move(0, 0, 12.2 * s));
mag = mag.subtract(...sulco(-19, -15.5, 0.2, 0.93), ...sulco(15.5, 19, 0.2, 0.93), ...[0.36, 0.47, 0.58, 0.69, 0.8].flatMap((t) => sulco(-11, 11, t, t + 0.045)));
peca('Carregador', mag.bevel({ width: 0.5, segments: 2, angle: 40 }), polimero.decal({ text: '30', font: 'display', at: [0.0535, -0.108, 0.012], normal: [0, 0, 1], size: 0.013, ...tinta }).decal({ text: '30', font: 'display', at: [0.0535, -0.108, -0.012], normal: [0, 0, -1], size: 0.013, ...tinta }));
const fim = eixoC(1);
peca('Base do carregador', perfil([[-32, -5], [32, -5], [34, 6], [-31, 6]], 30, 2, 1.6).rotate(0, 0, 24).move(fim[0], fim[1], 0), destaque);

// ---- tubo e coronha
peca('Tubo da coronha', torno([[0, -300], [14.5, -300], [14.5, -110], [17.5, -108], [17.5, -97], [0, -97]], { segments: 48 }).move(0, 2, 0), metal);
let cor1 = perfil([[-160, 24], [-306, 32], [-326, 28], [-333, -96], [-318, -106], [-296, -100], [-214, -30], [-160, -18]], 38, 5, 0);
cor1 = cor1.subtract(perfil([[-226, -26], [-306, -32], [-309, -84]], 60, 6, 0)); // vão triangular
cor1 = cor1.intersect(barra(shape([[-19, 34], [-15, 38], [15, 38], [19, 34], [19, -6], [11, -34], [11, -120], [-11, -120], [-11, -34], [-19, -6]]), -345, -140));
cor1 = cor1.subtract(barra(circle(14.8, 40), -290, -100).move(0, 2, 0), ...dois((s) => perfil([[-182, 14], [-296, 19], [-300, -14], [-204, -9]], 4, 4, 0).move(0, 0, 19 * s)));
peca('Coronha', cor1.bevel({ width: 1.1, segments: 3, angle: 26 }), polimero.decal({ shape: shape([[0, 0], [16, 0], [8, 14]]).round(1).subtract(shape([[7.1, 4.6], [8.9, 4.6], [9.2, 9.6], [6.8, 9.6]])).subtract(circle(0.9, 12).move(8, 2.8)).scale(0.001), at: [-0.262, -0.004, 0.0172], normal: [0, 0, 1], color: corDetalhe, rough: 0.6, depth: 0.004 }).res(1.4));
peca('Apoio do rosto', perfil([[-176, 29], [-300, 36], [-300, 43], [-292, 46], [-190, 42], [-176, 36]], 30, 3, 3, 3), borracha);
let soleira = perfil([[-324, 32], [-339, 30], [-345, -92], [-338, -107], [-326, -107], [-331, -60]], 34, 4, 3, 3);
soleira = soleira.subtract(...Array.from({ length: 11 }, (_, i) => box(6, 3.2, 40).rotate(0, 0, 3).move(-344.5 - i * 0.45 + 3, 18 - i * 10.4, 0)));
peca('Soleira', soleira, borracha);

// ---- empunhadura angular
const emp = perfil([[222, -29], [318, -29], [316, -38], [292, -46], [262, -74], [248, -76], [238, -66], [226, -40]], 30, 5, 0).intersect(barra(chanfro(13.5, 80, 6), 210, 330));
peca('Empunhadura', emp.subtract(...[0, 1, 2, 3, 4].map((i) => box(26, 2, 40).rotate(0, 0, 45).move(287 - i * 7, -56 - i * 7 + 4, 0))).bevel({ width: 1.2, segments: 3, angle: 26 }), borracha);

// ---- ferragens
peca('Pinos', pino(-84, -28, 3.4, 18.4).join(pino(90, -26, 3.4, 18.4), pino(-8, -40, 2.6, 17.9), pino(-34, -40, 2.6, 17.9)), aco);
const paraf = (x, y, z, s) => cylinder(4, 2.4, { segments: 28, bevel: 0.6 }).subtract(cylinder(2, 3, { segments: 6 }).move(0, 1.6, 0)).rotate(90 * s, 0, 0).move(x, y, z);
peca('Parafusos', join(...[128, 356].flatMap((x) => dois((s) => paraf(x, 15 * 0, 23.4 * s, s))), ...dois((s) => paraf(-150 - 30, 2, 19 * s, s))), aco);
peca('Seletor', dois((s) => cylinder(6, 4, { segments: 32, bevel: 0.8 }).rotate(90, 0, 0).move(-58, -37, 18.6 * s).union(perfil([[-60, -40], [-40, -39], [-38, -36], [-40, -33.5], [-60, -34]], 4, 1.4, 0.8).move(0, 0, 20.4 * s))).reduce((a, b) => a.join(b)), destaque);
peca('Retém do carregador', extrudeShape(rect(11, 15, 3), 5, { bevel: 1.2 }).subtract(...[-4, -1.3, 1.3, 4].map((y) => box(12, 1, 1.4).move(0, y, 2.6))).move(4, -40, 18.6), aco);

// ---- mira óptica
if (comMira) {
  const y0 = 66;
  let corpoM = torno([[0, -62], [17.5, -62], [19.5, -60], [19.5, -34], [16, -29], [16, 24], [18, 29], [24, 48], [24, 84], [22.5, 86], [0, 86]], { segments: 72 });
  corpoM = corpoM.subtract(torno([[0, -70], [16, -70], [16, -52], [0, -52]], { segments: 48 }), torno([[0, 74], [21, 74], [21, 92], [0, 92]], { segments: 48 }));
  corpoM = corpoM.union(box(26, 30, 30).bevel(3).move(-3, 0, 0));
  peca('Mira', corpoM.bevel({ width: 0.7, segments: 2, angle: 32 }).move(0, y0, 0), metal.decal({ text: '4×32', font: 'display', at: [0.066, 0.066, 0.024], normal: [0, 0, 1], size: 0.014, wrap: 'cyl', radius: 0.024, ...tinta }));
  const botao = (r, h) => extrudeShape(gearShape ? star(30, r, 0.94) : circle(r, 40), h, { axis: 'y', bevel: 0.8, bevelSegments: 2 });
  peca('Ajustes da mira', botao(9.5, 13).move(-3, y0 + 15, 0).join(botao(9.5, 13).rotate(90, 0, 0).move(-3, y0, 15)), metal);
  peca('Lentes', torno([[0, 73], [15, 74.2], [21.2, 76], [21.2, 70], [0, 70]], { segments: 48 }).join(torno([[0, -53], [16.2, -55], [16.2, -50], [0, -50]], { segments: 48 })).move(0, y0, 0), lente);
  let base = perfil([[-40, 30.5], [34, 30.5], [34, 38], [22, 44], [16, 52], [-22, 52], [-28, 44], [-40, 38]], 25, 0, 0).subtract(box(24, 10, 40).move(-3, 42, 0));
  for (const x of [-24, 18]) base = base.union(barra(circle(21, 48), x - 6, x + 6).move(0, y0, 0));
  base = base.subtract(barra(circle(16.1, 48), -60, 60).move(0, y0, 0));
  peca('Suporte da mira', base.bevel({ width: 0.7, segments: 2, angle: 32 }), metal);
  peca('Travas da mira', join(...[-26, 20].map((x) => cylinder(5, 7, { segments: 6, bevel: 0.7 }).rotate(90, 0, 0).move(x, 35, 15.5))), aco);
}
scene({ light: 'estudio', look: 'filme' });
camera({ az: 18, el: 8, fov: 24, fit: 0.94 });
