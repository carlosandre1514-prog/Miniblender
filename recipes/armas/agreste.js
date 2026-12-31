// AGRESTE 7,62 (fuzil-metralhadora de cano pesado e bipé, no estilo da RPK), 7,62×39 mm. 1.040 mm, cano de 590 mm, carregador de 40 tiros ou tambor de 75. Milímetros, x = 0 na frente da caixa.
const g = gun('Agreste', { finish: 'Oxidado', stock: 'Laminado', stockColor: '#6a3a1c', wear: 0.4 });
const carga = param('carga', 'Carregador de 40', { options: ['Carregador de 40', 'Tambor de 75'], label: 'Munição' }), tambor = carga === 'Tambor de 75';
const bipe = param('bipe', 'Aberto', { options: ['Aberto', 'Dobrado'], label: 'Bipé' }) === 'Aberto';
const aco = g.steel(), escuro = g.steel('#6d6f70', 0.36), S = (m, res = 0.7) => g.sculpt(m, res), aoX = (r, x0, x1, y, c = 0) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, 0), DOIS = [1, -1];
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
mCaixa = g.brand(g.mark(g.mark(mCaixa, 'A', -99, -9.5, 16, 3.2, { font: 'sans' }), '1', -99, -21.5, 16, 2, { font: 'sans' }), -186, -11, -16, 40, { model: 'AGRESTE', cal: '7,62x39', serial: 'FB-26-026', fill: '#a9aaa6' });
for (const y of [-10.5, -22.5]) mCaixa = g.mark(mCaixa, '—', -109, y, 16, 7, { font: 'sans' });
caixa = caixa.union(g.both((s) => g.plate([[-70, 4], [-62, 8], [-3, 8], [-1, 5], [-1, -24], [-46, -25], [-58, -21], [-66, -12]], 5, { r: 4, b: 2, seg: 4, z: 15.6 * s })));
g.part('Caixa', caixa.bevel({ width: 0.35, segments: 2, angle: 50 }), g.hollow(mCaixa, -258, -19, -28, 14, 14.9));
// munhão dianteiro, à vista entre a chapa e o bloco da alça
g.part('Munhão', [
  g.plate([[-20, -20], [-0.5, -20], [-0.5, 15.2], [-18.5, 20], [-20, 20]], 28.6, { b: 0.8 }).subtract(g.turn([[-21, 8.6], [-15, 8.6], [-14, 5.6], [-6, 5.6]])),
  g.box(-64, -18, -6, 8, 6, { r: 0.6, z: -12.6 }),
], g.mark(g.spots(g.metal(), [[-10.7, 9.8, 2.9, 1], [-10.7, 9.8, 2.9, -1]]), '26-026', -10.4, 5.2, -14.3, 12, { font: 'sans' }));
const reb = [[-12, -3.6], [-29, -3.6], [-60.4, -21.7], [-244.8, -4.9], [-219.3, -17.7]];
g.part('Rebites', [g.both((s) => join(reb.map(([x, y]) => g.rivet(x, y, (x > -62 ? 18 : 16) * s, 3.4, 2)))), g.fix([[-52, 2, 2.6, 'rebite'], [-40, -20.6, 2.6, 'rebite']], 36.2), g.rivet(-118.3, -17, 16, 3.5, 2), g.rivet(-119.3, -18.8, -16, 3.3, 1.9)], g.metal(undefined, g.wear * 0.35));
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
/* ---------- cano pesado, abraçadeira do meio, freio e vareta ---------- */
g.part('Cano', g.barrel([[-2, 12.4], [40, 12.4], [44, 10.6], [157, 10.2], [212, 9.8], [262, 9.8], [300, 9.4], [366, 9.2], [367, 8.9], [500, 8.7], [532, 8.6], [533, 7], [545, 6.9]], 7.62), g.soot(g.heat(g.lathed(g.metal()), 300, 470, 0.45), 540, 50, 0.6));
g.part('Freio de boca', g.turn([[534, 7.6], [534.4, 8.2], [537, 8.2], [537.6, 8.8], [563, 8.8], [564, 8.2]], { bore: 5.7, seg: 72 })
  .subtract(...[0, 1, 2].flatMap((i) => [52, -52, 128, -128].map((a) => g.plate([[540.6 + i * 7, 3], [544 + i * 7, 3], [546.4 + i * 7, 12], [543 + i * 7, 12]], 4.6, { r: 1, b: 0 }).rotate(a, 0, 0))), ...[0, 90, 180, 270].map((a) => g.box(533, 536.4, 6.8, 10, 2.6).rotate(a + 20, 0, 0))).bevel({ width: 0.3, segments: 2, angle: 40 }), g.soot(g.metal(undefined, g.wear * 0.3), 562, 30, 0.75));
g.part('Abraçadeira do cano', [g.turn([[361, 10.2], [361.8, 11], [371, 11], [371.8, 10.2]], { bore: 8.8, seg: 60 }), g.box(361.4, 371.4, -23.6, -7, 9, { r: 1.6 }).subtract(g.bar(circle(2.6, 24), 350, 380, { y: -19 })), g.fix([[366.4, -11.4, 1.8, 'mola']], 9)], g.metal());
g.part('Vareta', [g.turn([[150, 2], [523, 2], [524, 2.7], [529.5, 2.7], [530.2, 2]], { seg: 24 }).subtract(g.box(527.6, 531, -0.5, 0.5, 8)).move(0, -19, 0)], aco);
/* ---------- blocos forjados: alça, gases e massa ---------- */
const bAlca = g.plate([[-20.5, -11], [43, -11], [43, 43.5], [40.5, 46], [33.5, 46], [30, 43], [11, 43.3], [6, 41.4], [0, 39.8], [-15, 37.4], [-20.5, 35.4]], 21, { r: 0.8, b: 1.5, seg: 3 })
  .subtract(g.box(-22, 33, 36.4, 50, 14.4), g.box(-21, -17, 34, 40, 30));
g.part('Bloco da alça', bAlca, g.metal());
g.part('Trava do tubo de gases', [
  g.turn([[0, 6], [2.2, 6], [3, 5.2]], { seg: 36 }).rotate(0, -90, 0).move(36, 38.5, 10.4),
  g.plate([[36, 44], [31, 42], [14, 30.5], [12.4, 27], [15, 23.6], [19, 24.4], [40, 34.6], [41, 40]], 2, { r: 1.6, b: 0.5, z: 11.7 }),
  g.box(12.4, 16, 22.8, 30.4, 5, { r: 1, z: 13.6 }), g.turn([[0, 4.3], [1.6, 4.3], [2, 3.8]], { seg: 32, bore: 2.4 }).rotate(0, 90, 0).move(33.7, 37.5, -10.2), g.rivet(33.7, 37.5, -11, 2.3, 0.6),
], g.metal());
// régua da alça com as graduações de 100 a 1000 m, cursor e entalhe
let regua = g.plate([[-26.5, 41.6], [10, 41.6], [20, 41], [27, 41], [27, 46.4], [12, 45.4], [8, 43.9], [-26.5, 43.9]], 12.6, { r: 0.6, b: 0.4 });
regua = regua.subtract(...Array.from({ length: 10 }, (_, i) => g.both((s) => g.box(-16.5 + i * 2.6, -15.4 + i * 2.6, 40, 46, 1.6, { z: 6.4 * s }))));
let mRegua = g.metal();
g.part('Alça de mira', [regua, g.box(-29.4, -25.8, 37, 48.3, 13.4, { r: 0.8 }).subtract(g.box(-31, -24, 46.2, 50, 1.9)), g.pin(23, 41.8, 1.8, 21.6, { b: 0.3 })], mRegua);
g.part('Cursor da alça', [g.box(-23.6, -17.4, 40.4, 45.4, 15.4, { r: 1 }), g.both((s) => g.turn([[0, 3.8], [3, 3.8], [3.5, 3.2]], { seg: 32 }).rotate(0, -90 * s, 0).move(-20.5, 43, 7.4 * s))], g.knurl(g.metal(), -30, -10, 4, { y: 43, pitch: 0.9 }));
// roldana do vento, própria da versão de cano pesado
g.part('Roldana do vento', [g.knob(-27.6, 46, 6.8, 4.6, 5.4, { turn: 65 }), g.knob(-27.6, 46, -6.8, 3.6, 3, {}), g.box(-31, -24.2, 42.6, 48.8, 14.4, { r: 0.9 }).subtract(g.box(-40, -10, 46.4, 60, 2), g.box(-40, -10, 30, 44, 9))], g.metal());
let tubo = g.turn([[42, 9.2], [46, 9.2], [46.2, 9.9], [51, 9.9], [51.2, 9.2], [149.6, 9.2], [150, 10.2], [155.6, 10.2], [156, 9.6], [208, 9.6], [209.5, 9.6], [209.7, 10], [211.9, 10], [212, 9.4], [216, 9.4]], { y: 23.5, seg: 72 });
tubo = tubo.subtract(...[15, 75, 135, 195, 255, 315].map((a) => { const r = a * DEG, k = 9.6 + 3.2; return capsuleCut(161, 205, 23.5 + Math.sin(r) * k, Math.cos(r) * k); }));
function capsuleCut(a, b, y, z) { return g.turn([[a, 0.4], [a + 0.7, 2.4], [a + 2.4, 3.8], [a + 4.4, 4.25], [b - 4.4, 4.25], [b - 2.4, 3.8], [b - 0.7, 2.4], [b, 0.4]], { y, z, seg: 28 }); }
g.part('Tubo de gases', tubo, g.metal());

const silG = shape([[212, 40], [212, 13.2], [223.5, 13.4], [228.5, 12], [232.4, 9.6], [235, 6.6], [235, -14], [262, -14], [262, 8.8], ...smooth2([[262, 8.8], [256.4, 9.6], [251.5, 11.4], [247.2, 14.2], [243.4, 17.8], [240.2, 22.2], [236, 28], [233.5, 33.4]], 5).slice(1), [233.5, 40]]);
let gas = aoX(9.6, 205, 246, 23.5).add(aoX(9.1, 235, 262, 0), 1).add(sdf.box(40, 30, 11.6, 3).move(236, 11, 0), 6).and(sdf.extrude(silG, 40), 0.7);
gas = gas.add(sdf.box(27, 7, 10.4, 1).move(248.5, -7.6, 0), 0.8).sub(sdf.box(8, 5, 20, 0.6).move(246, -11.4, 0), 0.4).add(sdf.box(10, 12.5, 8.4, 1.4).move(257, -14, 0), 0.7).sub(aoX(2.4, 230, 270, -17.2), 0.2)
  .sub([27.3, 22.2].flatMap((y) => [sdf.cylinder(1.05, 40).rotate(90, 0, 0).move(215.4, y, 0)]), 0.15);
g.part('Bloco de gases', S(gas, 0.5), g.soot(g.metal(), 240, 40, 0.45));
g.part('Pinos do bloco de gases', g.fix([[243.5, -5.4, 1.7, 'mola'], [255, -5.4, 1.7, 'mola']], 18.6), aco);
// bloco da massa: anel, torre com janela e orelhas abertas em cima
const Y = (y) => y / 0.9636, torre = shape([[332.6, 6.8], [336.5, 32], [338.6, 42.6], [339.2, 44.2], [340.8, 45.7], [342.2, 48.1], [344.4, 48.9], [349.8, 48.8], [351.8, 47.5], [352.8, 43.5], [352.4, 39.8], [354.2, 20.2], [354.6, 6], [354.6, -4], [332.6, -4]].map(([x, y]) => [x, Y(y)])).round(1.6);
let massa = aoX(9.3, 335, 357, 0, 0.6).add(sdf.extrude(torre, 15.4, 1.1), 2.2).add(sdf.extrude(shape([[336, 0], [337, -6.4], [343, -15], [346, -16.6], [352.5, -16.6], [356, -14], [357, -9], [357, 0]]), 10, 1), 1.4);
massa = massa.sub(sdf.extrude(rect(12, 8, 2.4).move(344.2, 18), 40), 0.4).sub(sdf.box(40, 20, 8.6, 0.5).move(345, 51.6, 0), 0.3).sub(aoX(2.9, 330, 353, -18.2), 0.2)
  // degrau das orelhas: em cima elas abrem para fora
  .sub([1, -1].map((s) => sdf.box(40, 30, 6, 0.4).move(345, 27, s * 10.3)), 0.8);
g.part('Bloco da massa', S(massa, 0.45).move(175, 0, 0), g.spots(g.metal(), [[520.5, 33.6, 5, 1], [520.5, 33.6, 5, -1]]));
g.part('Massa de mira', [g.turn([[0, 3.1], [2.4, 3.1], [2.8, 1.35], [9.1, 1.05]], { seg: 28 }).rotate(0, 0, 90).move(345.5, 39.6, 0), g.pin(337.6, 8.4, 1.5, 17.2, { dome: true }), g.pin(349.3, 8.4, 1.5, 17.2, { dome: true }), g.turn([[352, 1.7], [357.3, 1.7], [357.8, 1.2]], { y: 10.4, seg: 20 })].map((m) => m.move(175, 0, 0)), aco);
/* ---------- madeira laminada ---------- */
const mais = (a, b, v) => smoothstep(a, b, v);
let gm = g.body([[0, 15, -31.5, 36, 3.4], [5, 15, -35, 37.5, 3.2], [13, 15, -36.2, 38.5, 3], [25, 14.8, -33.6, 39, 3], [38, 14.6, -28.6, 39, 3], [50, 14.4, -26.8, 39, 3], [98, 14, -25, 39, 3], [149.4, 13.5, -23.4, 38, 3.2]], { steps: 14, seg: 96 });
// almofadas para a palma nas laterais
gm = gm.warp((v) => { const k = mais(39, 47, v.x) * mais(127, 119, v.x) * mais(-20, -15, v.y) * mais(2.5, -2.5, v.y); return [v.x, v.y, v.z + Math.sign(v.z) * 4.2 * k * Math.min(1, Math.abs(v.z) / 12)]; });
const vent = (x0, x1, y, h) => g.plate([[x0, y], [x0 + 7, y - h], [x1 - 7, y - h], [x1, y], [x1, y + 9], [x0, y + 9]], 60, { r: 2.5, b: 0 });
gm = gm.subtract(vent(59, 88, 14.2, 3.6), vent(107, 139, 13.8, 3.6), g.bar(circle(12.6, 40), -5, 155), g.box(126, 132, -30, -18, 3, { r: 1 }));
g.part('Guarda-mão', gm.bevel({ width: 0.7, segments: 2, angle: 48 }), g.furniture());
g.part('Frisos do guarda-mão', g.both((s) => join([0, 1, 2].map((i) => g.box(56 + i * 24, 70 + i * 24, -13.4, -10.8, 1.6, { z: 23.2 * s, r: 0.6 })))), g.metal(undefined, 0.6));
g.part('Pino do guarda-mão', g.pin(140, -10, 1.8, 38.6, { b: 0.2 }), g.metal());
let telha = g.body([[51, 39.4, 8, 32.4, 2.5], [60, 39.2, 8, 33, 2.5], [130, 38.2, 8, 33, 2.5], [150, 37.6, 8, 32.4, 2.5]], { steps: 10, seg: 96, cap: [0.8, 1.6] })
  .subtract(g.box(40, 160, 0, 16.4, 60), g.bar(circle(11, 48), 40, 160, { y: 23.5 }), g.plate([[59, 14], [59, 16.6], [66, 19.2], [81, 19.2], [88, 16.6], [88, 14]], 60, { r: 1.2, b: 0 }), g.plate([[107, 14], [107, 16.6], [114, 19.2], [132, 19.2], [139, 16.6], [139, 14]], 60, { r: 1.2, b: 0 }));
g.part('Telha', telha.bevel({ width: 0.6, segments: 2, angle: 48 }), g.furniture());
// abraçadeira dianteira do guarda-mão
g.part('Anel do guarda-mão', [
  g.body([[149.6, 15.4, -23.2, 38.6, 3.4], [157.4, 15.2, -22, 37.4, 3.4]], { linear: true, seg: 72 }).bevel({ width: 1, segments: 3, angle: 50 }),
  g.turn([[157, 9.8], [167.4, 9.8], [168, 9.2]]), g.plate([[157, 0], [168, 0], [168, 11.4], [166.6, 12.6], [157, 12.6]], 12, { b: 1 }), g.pin(162.5, 9.5, 2.4, 15, { b: 0.4 }),
  g.plate([[158.6, 7], [166.4, 7], [166.8, 12], [164, 14.2], [159.6, 13.2]], 2, { r: 1.4, b: 0.5, z: 7 }),
], g.metal());
g.part('Argola dianteira', g.wire([[153, -17, -12], [154.5, -24, -14], [158, -33, -14.5], [165, -39.5, -14.6], [171, -37.5, -14.6], [170.5, -31.5, -14.5], [163, -26, -14], [156.5, -20.5, -12.5]], 1.5, { seg: 14, closed: true }), aco);

// coronha de pé de porco: reta em cima, com o recorte fundo para a mão de apoio
const L1 = [[-262, 1], [-300, -4.6], [-378, -18], [-478, -34.6], [-487, -41], [-473, -139.6], [-467, -146], [-371, -129], [-361, -120.4], [-362, -94], [-357, -74], [-340, -57.4], [-312, -47.4], [-262, -41.4]];
let coronha = g.plate(L1, 37, { r: 5, b: 13.5, seg: 10 }).subtract(g.box(-300, -256, -4, 12, 12.2, { r: 0.8 }));
// almofada rasa dos dois lados, onde a mão esquerda segura
coronha = coronha.subtract(g.both((s) => g.plate([[-388, -40], [-452, -51], [-441, -118], [-388, -108], [-380, -84]], 3, { r: 9, b: 1.2, seg: 4, z: 18.9 * s })));
g.part('Coronha', coronha.bevel({ width: 1.2, segments: 3, angle: 52 }), g.brand(g.furniture(), -417, -82, 17.6, 26, { look: 'emblema' }));
g.part('Chapa da soleira', [g.plate([[-476, -33.6], [-488.6, -40], [-474, -142], [-466, -147.6], [-472, -134], [-485, -44]], 37.6, { r: 1, b: 2.6, seg: 5 }), g.plate([[-486.6, -38.6], [-478, -32], [-456, -28.6], [-456, -31.4], [-476, -34.6]], 26, { r: 1, b: 0.9, seg: 3 })], g.metal());
const naS = (y) => -488 + (y + 40) * -0.143; // x da face da soleira na altura y
g.part('Portinhola da soleira', [
  g.turn([[-0.4, 9.4], [0.5, 9.4], [0.8, 8.8]], { seg: 48, bore: 6.6 }).rotate(0, 180, 0).rotate(0, 0, 8).move(naS(-86) - 0.4, -86, 0), g.turn([[-0.4, 6.3], [0.35, 6.3], [0.6, 5.9]], { seg: 40 }).rotate(0, 180, 0).rotate(0, 0, 8).move(naS(-86) - 0.4, -86, 0),
  ...[-56, -124].map((y) => g.screw(0, 0, 0, 4.2, 'slot', 90).rotate(0, -90, 0).rotate(0, 0, 8).move(naS(y) + 0.6, y, 0)), g.screw(0, 0, 0, 3.4, 'slot', 30).rotate(-90, 0, 0).rotate(0, 0, 9.6).move(-462, -29.8, 0)], aco);
g.part('Espiga da coronha', [g.plate([[-292, -9.4], [-259.5, 0], [-259.5, 4.4], [-292, -2.6]], 11.8, { b: 0.5 }), ...[[-283.6, -1.4], [-269, 1.9]].map(([x, y]) => g.screw(0, 0, 0, 3.4, 'slot', 20).rotate(-90, 0, 0).rotate(0, 0, 12).move(x, y, 0))], g.metal());
g.part('Argola da coronha', [g.plate([[-452, -74], [-424, -69.4], [-428, -44], [-456, -48.6]], 2, { r: 5, b: 0.6, z: -19.6 }), g.fix([[-447.6, -53, 3, 'fenda'], [-430.6, -68, 3, 'fenda', 60]], 41, { side: -1 }), g.wire([[-444, -61, -20], [-438, -60, -25], [-432, -73, -26], [-434, -84, -26], [-446, -86, -26], [-451, -76, -26], [-450, -64, -25]], 1.6, { closed: true, seg: 14 })], g.metal());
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
/* ---------- carregador de aço de 40 tiros, ou tambor de 75 ---------- */
const secao = shape([[-12.9, -23.4], [-12.9, 13.6], [-9.9, 16.6], [-9.9, 25], [-7.6, 27.2], [7.6, 27.2], [9.9, 25], [9.9, 16.6], [12.9, 13.6], [12.9, -23.4], [11.6, -24.8], [8.2, -25], [7.6, -27.2], [-7.6, -27.2], [-8.2, -25], [-11.6, -24.8]]);
const longo = (u0, u1, s0, s1) => ({ p: Array.from({ length: 25 }, (_, i) => [lerp(s0, s1, i / 24), lerp(u0, u1, i / 24)]), w: 5.4, h: 1 });
// boca com as abas que seguram os cartuchos, igual nos dois
const bocal = [g.box(-107, -53, -26, -11, 23, { r: 1 }).subtract(g.box(-104.5, -40, -40, 0, 19)), g.both((s) => g.plate([[-104, -12.4], [-74, -12.4], [-68, -11], [-68, -9.4], [-104, -9.4]], 4, { b: 0.5, z: 9.4 * s }))];
if (tambor) {
  // tambor: duas conchas estampadas com costelas em raio, colar do pescoço, chave da corda e a porta de trás com dobradiça
  const cxT = -74, cyT = -118, R = 58, eixo = (m) => m.move(cxT, cyT, 0), disco = (p, o) => g.turn(p, { seg: 96, ...o }).rotate(0, 90, 0);
  g.part('Carregador', [
    eixo(disco([[-35, R - 6], [-33.4, R - 1.6], [-30, R], [-2, R], [-0.8, R + 2], [0.8, R + 2], [2, R], [30, R], [33.4, R - 1.6], [35, R - 6]])),
    g.both((s) => eixo(join([...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => g.bead([[15, 0], [R - 12, 0]], 35 * s, { w: 8, h: 1.8, flat: 0.4 }).rotate(0, 0, a + 22.5)), g.turn([[34.4, 13], [35.6, 13], [37, 11.6], [37, 0.1]], { seg: 56 }).rotate(0, s > 0 ? -90 : 90, 0)]))),
    g.plate([[-108, -20], [-50, -20], [-46, -62], [-52, -74], [-104, -76], [-111, -64]], 27, { r: 4, b: 2.6, seg: 4 }), g.box(-108.6, -103, -52, -30, 9, { r: 1 }), ...bocal,
    g.fix([[cxT, cyT, 5, 'trava']], 74), g.both((s) => g.bead([[-104, -34], [-54, -34]], 13.4 * s, { w: 4, h: 1 })), g.box(cxT - R - 3, cxT - R + 3, cyT - 9, cyT + 9, 16, { r: 2 }),
  ], g.mark(g.metal(), '75', cxT, cyT - 26, 36, 12, { font: 'sans', fill: '#c9c9c3' }));
} else {
  const c = g.mag({ x: -82.1, y: -20, len: 246, d: 54.4, w: 25.8, lean: 5.26, radius: 218, steps: 52, sec: secao, foot: [4.6, 0.9], lines: [
    longo(-12.4, -11.2, 18, 222), longo(-3.4, -2, 18, 222), longo(5, 6.6, 18, 222), longo(-19.4, -19, 11, 224),
    { p: [[228.6, -20], [228.6, 12.6]], w: 5, h: 1 }, { p: [[228.6, 18.4], [228.6, 24]], w: 5, h: 0.8 }, { p: [[239.6, -20], [239.6, 12.6]], w: 5, h: 1 }] });
  g.part('Carregador', [c.body, c.foot, g.box(-108.6, -103, -52, -30, 9, { r: 1 }),
    ...bocal], g.metal());
}
const m1 = g.round(-103.5, -14.6, -3.4, { r: 5.6, len: 38.7, bullet: 3.95 }), m2 = g.round(-103, -22.4, 4, { r: 5.6, len: 38.7, bullet: 3.95 });
g.part('Estojos no carregador', [m1.shell, m2.shell], g.metal('Verde', 0.1));
g.part('Balas no carregador', [m1.bullet, m2.bullet], g.copper());
g.part('Cápsula', g.round(-14, 0, 0, { r: 5.6, len: 38.7, bullet: 3.95 }).shell, g.metal('Verde', 0.1));
/* ---------- bipé preso atrás da massa ---------- */
g.bipod(498, -17, 292, { open: bipe, back: true, leg: 'chapa', r: 5, spread: 21 });
g.part('Garfo do bipé', [g.turn([[486, 11.8], [487, 12.8], [509, 12.8], [510, 11.8]], { bore: 8.9, seg: 60 }), g.both((s) => g.plate([[489, -4], [507, -4], [505, -26], [491, -26]], 4.6, { r: 3, b: 1.2, z: 10.6 * s })), g.fix([[498, -8, 2.6, 'sextavado']], 25), g.both((s) => g.spring(489, 507, -14, 3, 0.75, 6, 15.4 * s))], g.metal());
/* ---------- partes móveis: cada eixo leva as peças que andam juntas ---------- */
g.joint('eixo_carregador', -47, -38, 0, ['Carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -26, 12, 0, ['Transportador do ferrolho', 'Ferrolho']);
g.joint('eixo_gatilho', -172.5, -29, 0, ['Gatilho']);
g.joint('eixo_seletor', -197.6, -11.8, 17, ['Seletor', 'Eixo do seletor']);
g.joint('eixo_retem', -124.8, -54, 0, ['Retém do carregador']);
g.joint('eixo_cursor', -20.5, 43, 0, ['Cursor da alça']);
g.joint('eixo_alca', 23, 41.8, 0, ['Alça de mira', 'Roldana do vento', 'eixo_cursor']);
g.joint('eixo_bipe', 498, -17, 0, ['Bipé']);
g.joint('eixo_capsula', 5, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 564, 0);
g.socket('soquete_ejecao', -60, 14, 14);
g.socket('soquete_mira', -28, 48.7);
g.socket('soquete_mao_direita', -212, -85);
g.socket('soquete_mao_esquerda', 85, -22);
g.clips({
  // o carregador gira para a frente no gancho dianteiro, solta atrás e desce
  mag: { joint: 'eixo_carregador', out: [{ rz: 24 }, { rz: 32, x: 6, y: -45 }, { rz: 38, x: 24, y: -220 }, { rz: 42, x: 40, y: -470 }], seat: { rz: 5 } },
  bolt: { joint: 'eixo_ferrolho', travel: 96 },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -13 } },
  latch: { joint: 'eixo_retem', press: { rz: 12 } },
  select: { joint: 'eixo_seletor', fire: { rz: -14 }, auto: { rz: -7 }, stops: [{ rz: -7 }, { rz: -14 }] },
  shell: { joint: 'eixo_capsula', at: { x: -52, y: 16, z: 15 }, speed: [1.2, 1.5, 3] },
  rate: 600, auto: true, kick: 0.75,
});
// alça de mira: o cursor corre pela régua e a régua levanta
g.anim('Regular a alça', {}, {
  eixo_cursor: [[0, { x: 0 }], [0.6, { x: 24 }], [1.6, { x: 24 }], [2.2, { x: 0 }]],
  eixo_alca: [[0, { rz: 0 }], [0.6, { rz: -9 }], [1.6, { rz: -9 }], [2.2, { rz: 0 }]],
});

g.anim('Dobrar o bipé', { cues: [[0.5, 'clique'], [1.7, 'clique']] }, { eixo_bipe: [[0, { rz: 0 }], [0.5, { rz: -90 }], [1.2, { rz: -90 }], [1.7, { rz: 0 }]] });
// clarão, bala, cápsula e sons de manuseio; o disparo usa o cano e a cadência desta arma
kitArma('ak47');
som('Disparo', { modelo: 'ak47', cano: 590, cadencia: 600, quando: ['tiro'] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ Munhão: -0.1 });
