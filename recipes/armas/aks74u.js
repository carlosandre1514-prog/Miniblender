// AKS-74U, fuzil 5,45×39 mm encurtado, de coronha triangular dobrável. 735 mm com a coronha aberta e 490 mm dobrada, cano de 206 mm, 30 tiros. Milímetros, x = 0 na frente da caixa.
const g = gun('AKS-74U', { finish: 'Oxidado', stock: 'Laminado', wear: 0.35 });
const aco = g.steel(), escuro = g.steel('#6d6f70', 0.36), S = (m, res = 0.7) => g.sculpt(m, res), aoX = (r, x0, x1, y, c = 0) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, 0);

/* ---------- caixa em chapa estampada de 1,5 mm ---------- */
const perfil = [[-268, -38.5], [8, -27], [8, 12], [-268, 12]];
let caixa = g.plate(perfil, 32, { b: 3, seg: 5 }).intersect(g.box(-260, 0, -45, 4, 40))
  .subtract(g.box(-270, -64, 2, 9, 40), g.box(-256, -21, -14, 9, 29), g.box(-107, -44, -45, -10, 26.6, { r: 1 }), g.box(-187, -138, -45, -30, 17, { r: 3 }),
    // a caixa é de chapa: por dentro do poço do carregador só sobra a beirada
    g.box(-112, -40, -26.5, -10, 29, { r: 1 }));
// rebaixo da guia do carregador, nas duas laterais
const pilula = (w, h) => rect(w, h, h / 2 - 0.05).move(-80.8, -21.5);
caixa = caixa.subtract(g.both((s) => extrudeShape(pilula(23, 9), 2.6, { bevel: 1.2, bevelSegments: 4 }).move(0, 0, 16.1 * s)))
  // o mesmo repuxo aparece por dentro e guia o carregador
  .union(g.both((s) => extrudeShape(pilula(22, 8), 1.6, { bevel: 0.7, bevelSegments: 3 }).move(0, 0, 14.1 * s)));
let mCaixa = g.spots(g.metal(), [
  [-142, -12.5, 2.9, 1], [-135.7, -23.2, 2.8, 1], [-176.5, -29.7, 3, 1], [-90.2, -9.6, 3, 1], [-76.5, -8.6, 3, 1], [-159, -11.5, 2.6, -1], [-147.4, -11.5, 2.6, -1], [-134, -11.5, 2.6, -1],
  [-118.3, -11.5, 2.6, -1], [-88.2, -12.4, 2.6, -1], [-78.5, -11.5, 2.6, -1], [-175.4, -34, 3, -1, 1], [-136.7, -26.1, 3, -1, 1], [-121.9, -29, 3, -1, 1]]);
mCaixa = g.brand(g.mark(g.mark(mCaixa, 'A', -99, -9.5, 16, 3.2, { font: 'sans' }), '1', -99, -21.5, 16, 2, { font: 'sans' }), -186, -11, -16, 40, { model: 'AKS-74U', cal: '5,45x39', serial: 'FB-26-056', fill: '#a9aaa6' });
for (const y of [-10.5, -22.5]) mCaixa = g.mark(mCaixa, '—', -109, y, 16, 7, { font: 'sans' });
g.part('Caixa', caixa.bevel({ width: 0.35, segments: 2, angle: 50 }), g.hollow(mCaixa, -258, -19, -28, 14, 14.9));
// munhão dianteiro, à vista entre a chapa e o bloco da alça
g.part('Munhão', [
  g.plate([[-20, -20], [-0.5, -20], [-0.5, 15.2], [-18.5, 20], [-20, 20]], 28.6, { b: 0.8 }).subtract(g.turn([[-21, 8.6], [-15, 8.6], [-14, 5.6], [-6, 5.6]])),
  g.box(-64, -18, -6, 8, 6, { r: 0.6, z: -12.6 }),
], g.mark(g.spots(g.metal(), [[-10.7, 9.8, 2.9, 1], [-10.7, 9.8, 2.9, -1]]), '26-056', -10.4, 5.2, -14.3, 12, { font: 'sans' }));
const reb = [[-12, -3.6], [-29, -3.6], [-60.4, -21.7], [-244.8, -4.9], [-219.3, -17.7]];
g.part('Rebites', [g.both((s) => join(reb.map(([x, y]) => g.rivet(x, y, 16 * s, 3.4, 2)))), g.rivet(-118.3, -17, 16, 3.5, 2), g.rivet(-119.3, -18.8, -16, 3.3, 1.9)], g.metal(undefined, g.wear * 0.35));

/* ---------- tampa da caixa, em dois andares ---------- */
const meia = [[15.8, 1.6], [15.8, 16.8], [15.3, 18.4], [13.9, 20.2], [13.3, 21.6], [12.9, 24.2], [12, 26.8], [10.4, 29.3], [8, 31.4], [5, 32.8], [2, 33.5]];
const sec = shape([...meia, ...meia.slice().reverse().map(([z, y]) => [-z, y])]);
// casca de uma vez só: seção densa, traseira inclinada em dois degraus e três pares de sulcos atravessados no teto
const denso = shape(sec.outer).resample(110).outer.map(([z, y]) => [z, Math.max(1.6, y)]), nS = denso.length;
const tras = (y) => (y < 8.5 ? -255 : y < 20.2 ? lerp(-255, -243.8, (y - 8.5) / 11.7) : y < 21.6 ? lerp(-243.8, -240.8, (y - 20.2) / 1.4) : lerp(-240.8, -229, (y - 21.6) / 11.9));
const sulcos = [-194, -180, -125, -110, -54.6, -39.9], RX = [];
for (let x = -229; x < -20.7; ) { RX.push(x); x += sulcos.some((s) => Math.abs(x + 0.6 - s) < 4.8) ? 0.8 : 3.2; } RX.push(-20.6);
const fundo = (x, y) => 0.95 * smoothstep(26.6, 30, y) * sulcos.reduce((k, s) => Math.max(k, Math.abs(x - s) < 3.8 ? 0.5 + 0.5 * Math.cos(((x - s) / 3.8) * PI) : 0), 0);
const nor = denso.map((_, i) => { const a = denso[(i + nS - 1) % nS], b = denso[(i + 1) % nS], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
const aba = [[2.2, 0], [1.45, 0.15], [0.75, 0.55], [0.25, 1.25], [0, 2.2]], nV = aba.length + RX.length - 2;
const pTampa = (i, j) => {
  const [z, y] = denso[i % nS], [nz, ny] = nor[i % nS], t = tras(y);
  if (j < aba.length) { const [e, d] = aba[j], k = y < 1.8 ? 0 : 1; return [t + d, y - ny * e * k, z - nz * e]; }
  const f = (RX[j - aba.length + 1] + 229) / 208.4, x = lerp(t + 2.2, -20.6, Math.max(0.001, f)), e = fundo(x, y);
  return [x, y - ny * e, z - nz * e];
};
let tampa = join([gridSurface(nS, nV, pTampa, { wrapU: true }), ...[0, nV].map((j) => { const P = denso.map((_, i) => pTampa(i, j)), L = P.map((_, i) => i); return mesh(P, [j ? L : L.reverse()]); })]).weld(1e-4).triangulate().fixNormals();
const dentro = shape(sec.offset(-2.2).outer);
tampa = tampa.subtract(g.bar(dentro.union(rect(27, 8)), -226, -10));
// janela de ejeção e recorte do seletor, só do lado direito
tampa = tampa.subtract(
  g.plate([[-103, -3], [-10, -3], [-10, 25.2], [-90, 25.2], [-94.5, 23.9], [-98.6, 20], [-102, 15], [-103, 11.5]], 20, { b: 0, z: 14 }),
  g.plate([[-181.5, -3], [-90, -3], [-90, 11.5], [-171, 11.5], [-181.5, 1.6]], 12, { b: 0, z: 18 }));
tampa = tampa.union(g.bead([[-239, 7], [-182.5, 7]], 15.75, { w: 4.5, h: 1 }), g.bead([[-241, 6.4], [-78.5, 6.4]], -15.75, { w: 4.2, h: 1 }));
g.part('Tampa', tampa, g.metal(undefined, g.wear * 0.3));
g.part('Botão da mola', [g.box(-254, -243, 12.7, 19.6, 9, { r: 1.6 }), g.box(-254.6, -250, 14.4, 17.9, 6, { r: 0.8 })], aco);

/* ---------- transportador do ferrolho ---------- */
g.part('Transportador do ferrolho', [
  g.turn([[-128, 9.6], [-127, 10.6], [-22, 10.6], [-21, 9.6]], { y: 21, seg: 56 }), g.turn([[-23, 5.2], [60, 5.2], [62, 7.6], [112, 7.6]], { y: 23.5, seg: 36 }),
  g.plate([[-128, -4], [-65, -4], [-65, 14], [-128, 14]], 26, { b: 0.8 }),
  g.plate([[-66, -1], [-21, -1], [-21, 13], [-66, 13]], 23, { b: 0.8 }),
  loft([{ p: [-26, 12, 7], w: 12, d: 18, n: 4 }, { p: [-26, 12, 15], w: 10.5, d: 15, n: 3 }, { p: [-26, 12.4, 21], w: 9.4, d: 10.5 }, { p: [-26, 13.4, 28], w: 9, d: 9.6 }, { p: [-26.4, 15.2, 34], w: 9.4, d: 11 }, { p: [-26.8, 17, 37.4], w: 9, d: 12 }, { p: [-26.9, 17.7, 39.2], w: 8, d: 10.8 }, { p: [-27, 18, 40.2], w: 5.6, d: 7.8 }, { p: [-27, 18.1, 40.5], w: 2, d: 3 }], { segments: 28, steps: 5 }),
], escuro);

g.part('Ferrolho', [g.turn([[-96, 5.4], [-52, 5.6], [-51, 8], [-24, 8], [-23, 7.2]], { seg: 40, bore: 1.4 }), g.box(-46, -36, -2, 9.4, 15, { r: 1 }), g.box(-46, -30, -9, 2, 7, { r: 0.8 })], escuro);

/* ---------- seletor de tiro, em "segurança" ---------- */
const sel = g.plate([[-197.5, -21.7], [-201.6, -21], [-205.6, -18], [-207.6, -13.4], [-207.2, -8.4], [-204.6, -4], [-201, -0.6], [-198, 0.4], [-180.5, 0.4], [-170, 10.4], [-113, 10.4], [-110.6, 9.4], [-97.5, 9.4], [-95, 7], [-95, 1.4], [-112, -2.2]], 1.6, { r: 3, b: 0.5, z: 17.4 });
g.part('Seletor', [
  sel, g.bead([[-193, -17.4], [-131, -3.6]], 18.1, { w: 3.4, h: 1, flat: 0.2 }), g.rivet(-126, -0.6, 18.1, 2.6, 1.1),
  // lábio da borda de baixo, dobrado para fora para o polegar
  extrudeShape(shape([[0, -16.7], [0, -17.6], [9, -19], [22, -22.4], [32, -23.6], [35, -22.6], [35.6, -16.7]]).round(1.2), 1.5, { axis: 'y', bevel: 0.5, bevelSegments: 2 }).move(0, -0.4, 0).rotate(0, 0, 12).move(-129.4, -5.8, 0),
  // cabeça do eixo: anel e botão
  g.turn([[0, 6.6], [1, 6.6], [1.5, 6.1], [1.6, 4.6], [1.1, 4.3], [1.3, 4], [2.4, 3.6], [3.1, 2.4], [3.4, 0.3]], { seg: 48 }).rotate(0, -90, 0).move(-197.6, -11.8, 17.9),
], g.metal());
g.part('Eixo do seletor', g.pin(-199.4, -13.6, 4.2, 33.4, { b: 0.5 }), g.metal());

/* ---------- cano, freio de boca e vareta ---------- */
g.part('Cano', g.barrel([[-2, 12], [16, 12], [20, 9], [112, 8.6], [150, 8.4], [178, 8]], 5.45), g.metal());
g.part('Expansor de boca', g.turn([[151, 11.6], [152, 13], [158, 13], [158.6, 12], [160, 12], [160.6, 14.6], [196, 14.6], [214, 15], [232, 18.4], [238, 18.6], [240, 17.4]], { seg: 80 }).subtract(g.turn([[158, 8.1], [181, 8.1], [182, 12], [205, 12.4], [206, 4], [212, 4], [240.5, 14.8]], { seg: 56 }), g.turn([[178, 8.1], [207, 4]], { seg: 32 }), ...[0, 90, 180, 270].map((a) => g.box(150, 154.4, 10.8, 16, 3).rotate(a + 45, 0, 0))).bevel({ width: 0.4, segments: 2, angle: 40 }), g.soot(g.metal(undefined, g.wear * 0.3), 226, 16, 0.6));

/* ---------- blocos forjados: alça, gases e massa ---------- */
g.part('Bloco da tampa', g.plate([[-20.5, -11], [15, -11], [15, 33], [10, 36.6], [-14, 36.6], [-20.5, 34]], 21, { r: 0.8, b: 1.5, seg: 3 }).subtract(g.box(-22, 6, 30, 50, 9)), g.metal());
g.part('Pino da tampa', g.pin(-4, 32.4, 2.4, 22.4, { b: 0.4 }), aco);
// régua da alça com as graduações de 100 a 1000 m, cursor e entalhe
const bAl = g.plate([[-86, 31], [-84, 37], [-46, 37], [-42, 31]], 14, { r: 1, b: 0.8 });
g.part('Base da alça', [bAl, g.both((s) => g.plate([[-80, 34], [-77, 46], [-70, 49], [-60, 46], [-54, 34]], 2.2, { r: 2, b: 0.5, z: s * 8.4 }))], g.metal());
g.part('Alça de mira', [g.box(-72, -62, 37.4, 40, 11, { r: 0.6 }), g.plate([[-69.4, 38], [-69.4, 47.4], [-66.8, 47.4], [-66.8, 38]], 11, { r: 0.5, b: 0.3 }).subtract(g.box(-80, -60, 44.6, 50, 2)), g.pin(-67, 40, 1.6, 19.4, { b: 0.3 })], aco);
let tubo = g.turn([[14, 9.6], [22, 9.6], [22.4, 9], [118, 9]], { y: 23.5, seg: 64 });
g.part('Tubo de gases', tubo, g.metal());


// bloco da massa: anel, torre com janela e orelhas abertas em cima
// bloco único: gases, massa de mira e orelhas
let massa = aoX(11, 116, 152, 0, 0.8).add(aoX(10.6, 114, 148, 23.5, 0.8), 2).add(sdf.box(33, 26, 12, 2).move(132, 12, 0), 3).add(sdf.extrude(shape([[122, 26], [126, 40], [129, 53], [139, 53], [143, 40], [147, 26]]).round(2), 17, 1.2), 2).sub(sdf.box(60, 30, 9.6, 0.6).move(134, 56, 0), 0.4).sub(aoX(6, 100, 146, 23.5), 0.2).add(sdf.box(12, 8, 8, 1).move(140, -12, 0), 1);
g.part('Bloco da massa', S(massa, 0.5), g.metal());
g.part('Massa de mira', [g.turn([[0, 3.1], [2.4, 3.1], [2.8, 1.35], [7.8, 1.05]], { seg: 28 }).rotate(0, 0, 90).move(134, 39.6, 0), g.pin(122, 8.4, 1.5, 22.4, { dome: true }), g.pin(146, 8.4, 1.5, 22.4, { dome: true })], aco);

/* ---------- madeira laminada ---------- */
const mais = (a, b, v) => smoothstep(a, b, v);
let gm = g.body([[14, 14, -28, 38, 3.4], [22, 14.4, -31, 41, 3.2], [40, 14.6, -31.6, 43, 3], [96, 14, -29, 42, 3], [116, 13.5, -26.4, 39, 3.2]], { steps: 10, seg: 96 });
gm = gm.subtract(g.bar(circle(12.6, 40), 5, 130), g.plate(shape([[38, 15.4], [44, 9.8], [58, 9.8], [64, 15.4]]).round(2), 60, { b: 0 }), g.plate(shape([[74, 15.4], [80, 9.8], [94, 9.8], [100, 15.4]]).round(2), 60, { b: 0 }), g.both((s) => join([0, 1, 2].map((i) => g.box(30, 104, -18 + i * 7, -16 + i * 7, 2.6, { z: s * 21.6, r: 0.9 })))));
// almofadas para a palma nas laterais
g.part('Guarda-mão', gm.bevel({ width: 0.7, segments: 2, angle: 48 }), g.furniture());
g.part('Pino do guarda-mão', g.pin(108, -10, 1.8, 38.6, { b: 0.2 }), g.metal());
let telha = g.body([[18, 38.6, 8, 33, 2.5], [26, 39.6, 8, 35, 2.5], [96, 39, 8, 35, 2.5], [115, 38, 8, 33, 2.5]], { steps: 10, seg: 96, cap: [0.8, 1.6] }).subtract(g.box(0, 160, 0, 16.4, 60), g.bar(circle(11, 48), 0, 160, { y: 23.5 }));
g.part('Telha', telha.bevel({ width: 0.6, segments: 2, angle: 48 }), g.furniture());
// abraçadeira dianteira do guarda-mão

/* ---------- coronha triangular de aço, que dobra para a esquerda ---------- */
const tri = shape([[-272, 8], [-474, 2], [-486, -4], [-492, -112], [-484, -122], [-472, -118], [-290, -30], [-272, -28]]).round(4), vao = shape([[-300, 0], [-466, -5], [-478, -12], [-481, -100], [-474, -106], [-304, -22]]).round(6);
let coronha = g.plate(tri.subtract(vao), 17, { b: 2.6, seg: 4 }).subtract(g.both((s) => g.plate(tri.offset(-2.6).subtract(vao.offset(2.6)), 2.2, { b: 0.6, z: s * 9 })));
g.part('Coronha', [coronha.bevel({ width: 0.4, segments: 2, angle: 50 }), g.plate([[-486, 0], [-494, -4], [-499, -60], [-497, -116], [-491, -122], [-486, -116]], 29, { r: 3, b: 3, seg: 4 }), g.plate([[-262, 6], [-274, 6], [-274, -27], [-262, -27]], 22, { r: 2, b: 1.6, z: -3 })], g.metal());
g.part('Dobradiça', [cylinder(5.6, 36, { segments: 36, bevel: 0.8 }).move(-263, -10, -15), g.plate([[-256, 9], [-266, 8], [-266, -30], [-256, -31]], 30, { r: 1.4, b: 1.4 }), g.both((s) => g.pin(-250, -10, 4.4, 3).move(0, 0, s * 15.6))], g.metal());
g.part('Argola da coronha', [g.box(-262, -254, -20, -12, 5, { z: 17.6, r: 1 }), g.wire([[-258, -16, 20], [-261, -22, 23], [-261, -36, 23], [-258, -42, 20], [-255, -36, 18], [-255, -22, 18]], 1.4, { closed: true, seg: 14 })], aco);

/* ---------- punho de baquelite ---------- */
const zeq = [[-207, -55], [-230.5, -55], [-234.5, -74], [-247.5, -111], [-252.5, -125.5], [-229.5, -124.5], [-212, -66]];
g.part('Punho', g.post([[-144, -240, -224, 25, 2.8], [-139.6, -250.4, -219.6, 28, 2.8], [-133, -257, -218.6, 29.4, 2.8], [-124.6, -259.2, -218.2, 30, 2.7], [-118.7, -257.8, -216.3, 30, 2.7], [-105, -253.4, -211.7, 29.6, 2.6], [-85.6, -246.4, -206, 29, 2.6], [-68, -240.5, -200.4, 28.4, 2.6], [-61.5, -239, -194.6, 28.2, 2.6], [-56.5, -239.4, -190.6, 28.4, 2.8], [-46.5, -244.2, -190.2, 30, 3.2], [-34, -247, -190, 31, 3.6]], { cap: [2.4, 0], steps: 8, seg: 80 }), g.grip(g.furniture('Baquelite'), 'checker', zeq, { pitch: 1.6, depth: 0.5 }));

/* ---------- guarda-mato, retém e gatilho ---------- */
g.part('Guarda-mato', [
  g.strip([[-191, -36.4], [-190.4, -52], [-189.4, -61], [-185, -69.4], [-177, -72.6], [-160, -71.4], [-146, -70], [-138, -67], [-134.6, -60], [-133.4, -48], [-132.4, -34]], 2, 14.6, { smooth: 8 }),
  g.plate([[-192, -37.6], [-112, -34.2], [-112, -32.4], [-192, -35.8]], 15, { b: 0.5 }).subtract(g.box(-180, -142, -45, -20, 8.6)),
  g.plate([[-134.6, -34], [-117, -34], [-117, -62], [-120, -64.6], [-131, -64.6], [-134.6, -60]], 15, { r: 1.4, b: 0.7 }).subtract(g.box(-133, -110, -70, -38, 11.6)),
  g.pin(-124.8, -54, 2.2, 16.6, { dome: true }), ...[[-126, -35], [-186, -37.4]].map(([x, y]) => g.rivet(0, 0, 0, 2.8, 1.4).rotate(90, 0, 0).move(x, y, 0)),
], g.metal());
g.part('Retém do carregador', [g.plate([[-131, -38], [-114.4, -33], [-109.4, -33], [-109.4, -44], [-113, -47], [-119, -57], [-122.6, -66], [-124.6, -77.6], [-127.4, -78.4], [-128.4, -76], [-127.6, -62]], 11, { r: 1.4, b: 1.2, seg: 3 })], g.metal());
g.part('Gatilho', g.plate([[-162, -30], [-168.4, -36], [-171, -44], [-171.4, -51], [-169, -56], [-164, -59.8], [-160.6, -61.2], [-159.6, -62.2], [-161, -63], [-166.4, -61.6], [-172.6, -56], [-175.6, -47.6], [-177.6, -38], [-178, -30]], 7, { r: 1, b: 1.6, seg: 4 }), aco);

/* ---------- carregador de aço de 30 tiros ---------- */
const resina = mat('plastic', { color: '#5b1f16', rough: 0.36, grain: 0.5 }).layer('scratch', { amount: 0.14, scale: 1.6, depth: 0.2 }).layer('cavitycolor', { color: '#1c0806', amount: 0.4 }).name('Baquelite');
const c = g.longMag({ x: -80, y: -13, len: 192, d: 54, w: 24.6, lean: 5, straight: 26, radius: 500, r: 4, steps: 34, foot: [4.6, 1], ribs: [0.14, 0.86], ribw: 3, rib: 0.8, rows: [0.16, 0.9], bands: [0.93], cal: '5.45x39', look: resina, gira: 30, soma: [g.box(-108.4, -103, -50, -30, 9, { r: 1 })] });
/* ---------- partes móveis ---------- */

g.longRig({
  capsula: { cal: '5.45x39', x: -14, at: { x: -50, y: 14, z: 15 }, sai: [1.2, 1.5, 3] },
  ferrolho: { n: ['Transportador do ferrolho', 'Ferrolho'], x: -26, curso: 92 }, gatilho: { n: ['Gatilho'], x: -172.5, y: -29, rz: -13 }, retem: { n: ['Retém do carregador'], x: -124.8, y: -54, press: { rz: 12 } },
  seletor: { n: ['Seletor', 'Eixo do seletor'], x: -197.6, y: -11.8, z: 17, stops: [{ rz: -7 }, { rz: -14 }], fire: { rz: -14 }, auto: { rz: -7 } }, mag: c,
  eixos: [['eixo_alca', -67, 40, 0, ['Alça de mira']], ['eixo_tampa', -4, 32.4, 0, ['Tampa', 'Base da alça', 'eixo_alca']], ['eixo_mola', -250, 16, 0, ['Botão da mola']], ['eixo_boca', 178, 0, 0, ['Expansor de boca']]],
  coronha: { n: ['Coronha'], x: -263, y: -10, z: -15, fecha: { ry: -177 } }, boca: [240, 0], mira: [-68, 47.4], ejecao: [-60, 14, 14], mao: [-212, -85], mao2: [66, -24], rate: 700, auto: true, kick: 0.75, tilt: { rx: 26, rz: 9 },
  desmonta: [['eixo_carregador', { y: -240 }], ['eixo_tampa', { rz: -78 }], ['eixo_mola', { x: -20, y: 90 }], ['eixo_ferrolho', { x: -80, y: 80 }]],
});
g.anim('Regular a alça', {}, { eixo_alca: [[0, { rz: 0 }], [0.6, { rz: 90 }], [1.6, { rz: 90 }], [2.2, { rz: 0 }]] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ Dobradiça: -0.1, Munhão: -0.1 });
