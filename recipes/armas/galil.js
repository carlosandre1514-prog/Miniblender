// Galil AR, fuzil 5,56×45 mm de caixa usinada, com a alavanca de armar virada para cima. 979 mm com a coronha aberta e 742 mm dobrada, cano de 460 mm, 35 tiros. Milímetros, x = 0 na frente da caixa.
const g = gun('Galil AR', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.35 });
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
mCaixa = g.brand(g.mark(g.mark(mCaixa, 'A', -99, -9.5, 16, 3.2, { font: 'sans' }), '1', -99, -21.5, 16, 2, { font: 'sans' }), -186, -11, -16, 40, { model: 'GALIL', cal: '5,56x45', serial: 'FB-26-057', fill: '#a9aaa6' });
for (const y of [-10.5, -22.5]) mCaixa = g.mark(mCaixa, '—', -109, y, 16, 7, { font: 'sans' });
g.part('Caixa', caixa.bevel({ width: 0.35, segments: 2, angle: 50 }), g.hollow(mCaixa, -258, -19, -28, 14, 14.9));
// munhão dianteiro, à vista entre a chapa e o bloco da alça
g.part('Munhão', [
  g.plate([[-20, -20], [-0.5, -20], [-0.5, 15.2], [-18.5, 20], [-20, 20]], 28.6, { b: 0.8 }).subtract(g.turn([[-21, 8.6], [-15, 8.6], [-14, 5.6], [-6, 5.6]])),
  g.box(-64, -18, -6, 8, 6, { r: 0.6, z: -12.6 }),
], g.mark(g.spots(g.metal(), [[-10.7, 9.8, 2.9, 1], [-10.7, 9.8, 2.9, -1]]), '26-057', -10.4, 5.2, -14.3, 12, { font: 'sans' }));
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
  g.turn([[-128, 9.6], [-127, 10.6], [-22, 10.6], [-21, 9.6]], { y: 21, seg: 56 }), g.turn([[-23, 5.2], [104, 5.2], [106, 8.3], [118, 8.3]], { y: 23.5, seg: 36 }),
  g.plate([[-128, -4], [-65, -4], [-65, 14], [-128, 14]], 26, { b: 0.8 }),
  g.plate([[-66, -1], [-21, -1], [-21, 13], [-66, 13]], 23, { b: 0.8 }),
  loft([{ p: [-26, 12, 7], w: 12, d: 18, n: 4 }, { p: [-26, 12, 15], w: 10.5, d: 15, n: 3 }, { p: [-26, 12.4, 21], w: 9.4, d: 10.5 }, { p: [-26, 13.4, 28], w: 9, d: 9.6 }], { segments: 28, steps: 5 }),
  // alavanca virada para cima, alcançada pelas duas mãos
  g.wire([[-26, 13, 22], [-26, 15, 29], [-26, 24, 32], [-26, 44, 30]], 4.4, { seg: 24 }), g.turn([[0, 4.4], [2, 5.6], [10, 6], [14, 5.6], [16, 3.4], [16.4, 0]], { seg: 32 }).rotate(0, 0, 90).move(-26, 40, 30.4),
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
g.part('Cano', g.barrel([[-2, 12], [30, 12], [34, 9.4], [150, 9.2], [268, 8.8], [272, 8], [448, 7.6]], 5.56, { crown: false }), g.metal());
g.part('Quebra-chamas', g.turn([[420, 9], [421, 10], [430, 10], [431, 9.2], [436, 9.2], [437, 11], [486, 11], [489, 9.6]], { seg: 72, bore: 7.7 }).subtract(g.turn([[449, 8.4], [492, 8.4]], { seg: 48 }), ...[0, 60, 120, 180, 240, 300].map((a) => g.box(452, 480, 6, 14, 3, { r: 1.2 }).rotate(a + 30, 0, 0))).bevel({ width: 0.35, segments: 2, angle: 40 }), g.soot(g.metal(undefined, g.wear * 0.3), 478, 14, 0.6));

/* ---------- blocos forjados: alça, gases e massa ---------- */
g.part('Bloco da frente', g.plate([[-20.5, -11], [30, -11], [30, 33], [26, 36.6], [-14, 36.6], [-20.5, 34]], 23, { r: 0.8, b: 1.5, seg: 3 }), g.metal());
// régua da alça com as graduações de 100 a 1000 m, cursor e entalhe
g.part('Base da alça', [g.plate([[-250, 20], [-250, 34], [-244, 38], [-206, 38], [-200, 32]], 18, { r: 1.4, b: 1 }), g.both((s) => g.plate([[-244, 36], [-240, 51], [-232, 56], [-222, 55], [-214, 48], [-208, 36]], 2.6, { r: 3, b: 0.7, z: s * 10 }))], g.metal());
g.part('Alça de mira', [g.box(-232, -220, 38.4, 41, 13, { r: 0.6 }), g.plate([[-229, 39], [-229, 54], [-226, 54], [-226, 39]], 12, { r: 0.6, b: 0.4 }).subtract(g.pin(0, 0, 1.6, 20).rotate(0, 90, 0).move(-227, 49, 0)), g.pin(-226, 41, 1.7, 23, { b: 0.4 })], aco);
let tubo = g.turn([[28, 9.4], [150, 9.4], [150.4, 10.4], [156, 10.4], [156.4, 9.4], [232, 9.4]], { y: 23.5, seg: 64 });
g.part('Tubo de gases', tubo, g.metal());


// bloco da massa: anel, torre com janela e orelhas abertas em cima
// bloco único: gases, anel da massa e apoio da bandoleira
let massa = aoX(11, 226, 268, 0, 1).add(aoX(11, 222, 262, 23.5, 1), 2).add(sdf.box(38, 28, 13, 2).move(246, 12, 0), 4).add(sdf.extrude(shape([[232, 26], [237, 38], [255, 38], [260, 26]]).round(2), 15, 1.4), 2).add(aoX(11.4, 238, 254, 47, 1), 2).sub(aoX(9.4, 230, 262, 47), 0.3).sub(aoX(6, 200, 256, 23.5), 0.2).add(sdf.box(14, 10, 8, 1.4).move(250, -13, 0), 1);
g.part('Bloco da massa', S(massa, 0.55), g.metal());
g.part('Massa de mira', [g.turn([[0, 3.1], [2.4, 3.1], [2.8, 1.35], [12.4, 1.05]], { seg: 28 }).rotate(0, 0, 90).move(246, 36.6, 0), g.pin(234, 11, 1.6, 23, { dome: true }), g.pin(258, 11, 1.6, 23, { dome: true })], aco);

/* ---------- madeira laminada ---------- */
const mais = (a, b, v) => smoothstep(a, b, v);
let gm = g.body([[30, 34, -26, 40, 3.6], [38, 35.4, -31, 46, 3.4], [56, 35.6, -34, 48, 3.2], [134, 35, -31, 47, 3.2], [150, 34, -27, 42, 3.4]], { steps: 12, seg: 96, cap: [1.4, 1.4] });
gm = gm.subtract(g.bar(circle(11.4, 40), 20, 160), g.bar(circle(10.6, 40), 20, 160, { y: 23.5 }), g.box(20, 160, 2, 22, 12), g.both((s) => join([0, 1, 2, 3, 4].map((i) => g.box(46, 140, -21 + i * 7, -18.4 + i * 7, 3, { z: s * 24, r: 1.1 })))), ...[60, 82, 104, 126].map((x) => g.plate(shape([[x - 7, 30], [x + 7, 30], [x + 7, 50], [x - 7, 50]]).round(2.4), 8, { b: 0 })));
// almofadas para a palma nas laterais
g.part('Guarda-mão', gm.bevel({ width: 0.7, segments: 2, angle: 48 }), g.furniture());
g.part('Pino do guarda-mão', g.pin(42, -10, 1.8, 45, { b: 0.2 }), g.metal());
// abraçadeira dianteira do guarda-mão
g.part('Anel do guarda-mão', g.body([[149.4, 33, -26, 42, 3.4], [156, 32, -24, 39, 3.4]], { linear: true, seg: 72 }).subtract(g.bar(circle(9, 40), 140, 170), g.bar(circle(9, 40), 140, 170, { y: 23.5 })).bevel({ width: 1, segments: 3, angle: 50 }), g.metal());
g.part('Argola dianteira', g.wire([[250, -17, -5], [252, -24, -10], [254, -33, -10], [254, -36, 0], [254, -33, 10], [252, -24, 10], [250, -17, 5]], 1.5, { seg: 14, closed: true }), aco);

/* ---------- coronha de tubos de aço, que dobra para a direita ---------- */
g.part('Coronha', [g.wire([[-268, 2, 14], [-300, 1, 10], [-330, 0, 2], [-478, -4, 0]], 7, { seg: 28 }), g.wire([[-268, -20, 14], [-300, -24, 10], [-330, -34, 2], [-478, -94, 0]], 6, { seg: 28 }), g.plate([[-262, 9], [-276, 9], [-276, -28], [-262, -28]], 16, { r: 2, b: 1.6, z: 13 }), g.plate([[-352, -2], [-360, -2], [-360, -44], [-352, -42]], 5, { r: 1, b: 0.8 })], g.metal());
g.part('Soleira', g.plate([[-472, 10], [-482, 10], [-488, 2], [-490, -50], [-488, -100], [-483, -110], [-474, -108], [-470, -60]], 32, { r: 4, b: 5, seg: 4 }), g.grip(g.metal(), 'bars', [[-492, 4], [-484, 4], [-484, -102], [-492, -102]], { pitch: 4.4, depth: 0.8, border: false }));
g.part('Dobradiça', [cylinder(6, 40, { segments: 36, bevel: 0.8 }).move(-264, -10, 16), g.plate([[-256, 11], [-267, 10], [-267, -31], [-256, -32]], 31, { r: 1.4, b: 1.4 }), g.pin(-252, -10, 5, 3).move(0, 0, -15.6)], g.metal());

/* ---------- punho de baquelite ---------- */
const zeq = [[-207, -55], [-230.5, -55], [-234.5, -74], [-247.5, -111], [-252.5, -125.5], [-229.5, -124.5], [-212, -66]];
g.part('Punho', g.post([[-144, -240, -224, 25, 2.8], [-139.6, -250.4, -219.6, 28, 2.8], [-133, -257, -218.6, 29.4, 2.8], [-124.6, -259.2, -218.2, 30, 2.7], [-118.7, -257.8, -216.3, 30, 2.7], [-105, -253.4, -211.7, 29.6, 2.6], [-85.6, -246.4, -206, 29, 2.6], [-68, -240.5, -200.4, 28.4, 2.6], [-61.5, -239, -194.6, 28.2, 2.6], [-56.5, -239.4, -190.6, 28.4, 2.8], [-46.5, -244.2, -190.2, 30, 3.2], [-34, -247, -190, 31, 3.6]], { cap: [2.4, 0], steps: 8, seg: 80 }), g.grip(g.furniture('Preto'), 'checker', zeq, { pitch: 1.6, depth: 0.5 }));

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
const c = g.longMag({ x: -76, y: -13, len: 206, d: 58, w: 24.8, lean: 4, straight: 40, radius: 330, r: 3.4, steps: 34, foot: [4, 1.2], ribs: [0.2, 0.42, 0.64], ribw: 3.4, rib: 0.9, rows: [0.16, 0.92], cal: '5.56x45', gira: 28, soma: [g.box(-108.4, -102, -50, -30, 9, { r: 1 })] });
/* ---------- partes móveis ---------- */
g.part('Seletor do polegar', [g.pin(-222, -26, 4.6, 3).move(0, 0, -17), g.plate([[-222, -21.6], [-204, -22.6], [-202, -25], [-204, -27.4], [-222, -30.4]], 3, { r: 1.6, b: 0.8, z: -18.6 })], g.metal());
g.longRig({
  capsula: { cal: '5.56x45', x: -20, at: { x: -50, y: 14, z: 15 }, sai: [1.2, 1.5, 3] },
  ferrolho: { n: ['Transportador do ferrolho', 'Ferrolho'], x: -26, curso: 96 }, gatilho: { n: ['Gatilho'], x: -172.5, y: -29, rz: -13 }, retem: { n: ['Retém do carregador'], x: -124.8, y: -54, press: { rz: 12 } },
  seletor: { n: ['Seletor', 'Eixo do seletor'], x: -197.6, y: -11.8, z: 17, stops: [{ rz: -7 }, { rz: -14 }], fire: { rz: -14 }, auto: { rz: -7 } }, mag: c,
  eixos: [['eixo_alca', -226, 41, 0, ['Alça de mira']], ['eixo_tampa', -20, 20, 0, ['Tampa', 'Base da alça', 'eixo_alca']], ['eixo_mola', -250, 16, 0, ['Botão da mola']], ['eixo_polegar', -222, -26, -17, ['Seletor do polegar']]],
  coronha: { n: ['Coronha', 'Soleira'], x: -264, y: -10, z: 16, fecha: { ry: 177 } }, boca: [489, 0], mira: [-227, 49], ejecao: [-60, 14, 14], mao: [-212, -85], mao2: [92, -30], rate: 650, auto: true, kick: 0.8, tilt: { rx: 26, rz: 9 },
  desmonta: [['eixo_carregador', { y: -240 }], ['eixo_mola', { x: -20, y: 90 }], ['eixo_tampa', { y: 70 }], ['eixo_ferrolho', { x: -90, y: 90 }]],
});
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ Dobradiça: -0.1, Munhão: -0.1 });
