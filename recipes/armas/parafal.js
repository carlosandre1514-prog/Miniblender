// ParaFAL (FN FAL 50.61, no Brasil Fz 7,62 M964 A1), 7,62×51 mm. 1.095 mm com a coronha aberta e 845 mm rebatida, cano de 533 mm. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('ParaFAL', { finish: 'Oxidado', stock: 'Preto', stockColor: '#1f2224', wear: 0.3 });
const M = g.metal(undefined, g.wear * 0.35), aco = g.steel('#7c8083', 0.32), F = g.metal(), poli = g.furniture(), S = (m, res = 0.8) => m.mesh({ res });
const aoX = (r, x0, x1, y, c = 0, z = 0) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, z);
const espelha = (l) => [...l, ...l.slice().reverse().map(([z, y]) => [-z, y])];

/* ---------- caixa superior: anel do cano, poço do carregador e cauda ---------- */
const secF = shape(espelha([[13.6, -26], [17, -22], [17, 11], ...smooth2([[17, 11], [16.4, 17.6], [14.4, 23.4], [10.6, 28], [5.6, 30.6], [0.4, 31.2]], 5).slice(1)]));
let sup = g.bar(secF, -58, 0, { b: 1.2 }).union(
  g.bar(shape(espelha([[15, -26], [16.2, -24], [16.2, 12.6]])), -219, -50, { b: 0.6 }).subtract(g.plate([[-230, -60], [-108, -60], [-108.4, -28], [-113, -26.2], [-222, -16.8], [-230, -16.8]], 60, { b: 0 })),
  // poço do carregador com a boca caindo para trás e o reforço em volta
  g.plate([[-5, -16], [-6.6, -30], [-9.4, -44.6], [-13, -47.4], [-96, -51.6], [-101.4, -49.4], [-103.4, -42], [-104.2, -33], [-108, -28.6], [-116, -25], [-116, -18]], 31.6, { r: 1.6, b: 1.4, seg: 3 }),
  g.plate([[-7.6, -38.6], [-9.6, -45.4], [-13, -48.4], [-96, -52.6], [-102, -50], [-104.6, -43.4]], 33.6, { r: 1.6, b: 1.3, seg: 3 }));
sup = sup.subtract(
  // por dentro: caminho do ferrolho, do pistão e do carregador
  g.box(-230, -57.6, -12.4, 40, 27.4, { r: 1 }), g.turn([[-60, 10.4], [4, 10.4]], { seg: 40 }), g.turn([[-60, 6.4], [4, 6.4]], { y: 22, seg: 32 }), g.box(-222, -98, -40, -8, 24),
  g.plate([[-13.6, -8], [-17, -60], [-97, -60], [-92, -8]], 26.2, { b: 0 }),
  // janela de ejeção à direita e corrediça da alavanca à esquerda
  g.plate([[-140, -4.6], [-60, -4.6], [-60, 40], [-140, 40]], 20, { r: 2, b: 0, z: 22 }), g.box(-122, -15, 4.6, 11.4, 12, { z: -17, r: 2 }),
  // rebaixos usinados para aliviar peso, nos dois lados
  g.both((s) => g.plate([[-211, -12.6], [-211, 7], [-160, 7], [-146, -1], [-146, -17.6]], 2, { r: 3.4, b: 0, z: 16.4 * s })), g.both((s) => g.plate([[-94, -18], [-94, -7.4], [-66, -7.4], [-66, -18]], 2, { r: 3, b: 0, z: 16.4 * s })));
let mSup = g.hollow(M, -218, -54, -12, 30, 13.7);
mSup = g.mark(g.mark(g.mark(g.mark(mSup, 'IMBEL', -36, -29.4, -15.8, 22, { font: 'sans' }), 'Fz 7,62 M964 A1', -52, -36.6, -15.8, 46), 'MADE IN BRAZIL', -52, -45.6, -16.8, 30), '147528', -82, -29.4, -15.8, 20);
g.part('Caixa superior', sup.bevel({ width: 0.45, segments: 2, angle: 42 }), mSup);
// relevos usinados dos dois lados
g.part('Reforços da caixa', [g.both((s) => g.bead([[-103, -21.6], [-10, -21.6]], 16.2 * s, { w: 5, h: 1.5, flat: 0.4 })), g.bead([[-126, 1.2], [-12, 1.2]], -16.4, { w: 3, h: 1.4, flat: 0.4 }), g.bead([[-126, 14.6], [-60, 14.6]], -15.9, { w: 3, h: 1.4, flat: 0.4 })], M);

/* ---------- tampa de chapa que corre para trás ---------- */
const arco = (d) => shape(espelha([[16.4 - d, 12], ...smooth2([[16.4 - d, 12], [15.8 - d, 18], [13.8 - d, 23.6 - d * 0.6], [10 - d * 0.7, 27.8 - d], [5, 30.2 - d], [0.4, 30.8 - d]], 5).slice(1)]));
let tampa = g.bar(arco(0), -219.6, -58.2).subtract(g.bar(arco(1.5), -230, -50));
tampa = tampa.subtract(g.plate([[-141, -4.6], [-50, -4.6], [-50, 22.6], [-132, 22.6], [-141, 15]], 24, { r: 2, b: 0, z: 22 }));
g.part('Tampa da caixa', [tampa, g.both((s) => g.bead([[-212, 15], [-146, 15]], 16 * s, { w: 2.6, h: 0.8, flat: 0.3 }))], g.metal(undefined, g.wear * 0.2));

/* ---------- transportador e ferrolho ---------- */
let car = g.bar(shape(espelha([[12.6, -8], [13, -6], [13, 14], [11.4, 21], [7, 26.4], [0.4, 28]])), -204, -61.4, { b: 0.8 })
  .subtract(g.box(-150, -96, -20, 3, 30), g.box(-104, -60, -20, 9.6, 18.6), g.plate([[-92, 9], [-70, 9], [-70, 30], [-92, 30]], 8, { r: 3, b: 0, z: 14 }), ...[0, 1, 2, 3].map((i) => g.box(-136 + i * 7, -133.6 + i * 7, 6, 18, 2.4, { z: 13.4 })));
g.part('Transportador do ferrolho', car, aco);
g.part('Ferrolho', [g.box(-128, -60, -10.6, 8.6, 17.4, { r: 1.2 }).subtract(g.turn([[-66, 6.1], [-55, 6.1]], { seg: 40 }), g.box(-80, -58, -3, 3, 6, { z: 9.4 })), g.plate([[-92, -3], [-61, -3], [-59.6, -0.6], [-59.6, 3], [-92, 3]], 3, { r: 0.6, b: 0.4, z: 9 })], g.steel('#a4a8aa', 0.26));

/* ---------- alavanca de armar rebatível, à esquerda ---------- */
g.part('Corrediça da alavanca', [g.box(-34, -17, 5, 11, 8, { z: -15.6, r: 0.8 }), g.box(-35, -16.4, 3.2, 12.8, 4, { z: -18.8, r: 1.4 }), g.turn([[0, 2.2], [12, 2.2]], { seg: 20 }).rotate(0, 0, 90).move(-20.4, 2, -21.4)], aco);
g.part('Alavanca de armar', [g.plate([[-17.4, 4.4], [-17.4, 11.6], [-40, 11.6], [-46, 13], [-53, 12.4], [-56.4, 8], [-53, 3.6], [-46, 3], [-40, 4.4]], 4.6, { r: 1.6, b: 1.4, seg: 3, z: -23 })], g.knurl(aco, 0, 0.1, 3));

/* ---------- caixa inferior, que abre no pino da frente ---------- */
let inf = g.plate([[-105.6, -31.4], [-108.6, -28.8], [-113, -26.6], [-219, -17], [-220.6, -14], [-220.6, 25], [-223, 28.4], [-254, 28.4], [-260, 25], [-265, 16], [-266, -26], [-262, -37], [-252, -44.6], [-240, -46.6], [-118, -46.6], [-108.6, -43.4], [-104.6, -37]], 33, { r: 1.6, b: 1.5, seg: 3 });
inf = inf.subtract(g.plate([[-104, -20], [-224, -10], [-224, 40], [-252, 40], [-252, -40], [-118, -40], [-104, -36]], 26, { b: 0 }).intersect(g.box(-251, -112, -40, 24.4, 40)), g.box(-108, -100, -60, -20, 20), g.box(-168, -128, -60, -36, 8, { r: 1 }))
  .union(g.box(-262, -222, 22, 28.4, 27, { r: 1 }));
let mInf = g.hollow(M, -250, -112, -40, 22, 12.8);
for (const [t, x, y] of [['S', -152.6, -27.4], ['R', -152.8, -40.4], ['A', -181, -42]]) mInf = g.mark(mInf, t, x, y, -16.5, 3.6, { font: 'sans', fill: '#d9d7cf' });
g.part('Caixa inferior', inf.bevel({ width: 0.4, segments: 2, angle: 42 }), mInf);
g.part('Pino da dobradiça', [g.pin(-109.6, -35.6, 5.2, 34.4, { b: 0.7 }), g.screw(-109.6, -35.6, 17.2, 3.6, 'slot', 40)], F);
g.part('Pinos da caixa', [g.pin(-143, -34.4, 2.6, 33.8, { b: 0.4 }), g.pin(-126, -31.4, 2, 33.8, { b: 0.4 }), g.pin(-222, -36, 2.2, 33.6, { b: 0.4 })], aco);
g.part('Alavanca de desmontagem', [g.turn([[0, 5.4], [2.4, 5.4], [3, 4.8]], { seg: 40 }).rotate(0, 90, 0).move(-246, 6, -16.4), g.plate([[-250.4, 8], [-242, 8], [-240.4, -4], [-239.6, -15], [-242.6, -18.4], [-247, -18], [-249.4, -8]], 3, { r: 1.8, b: 0.9, seg: 3, z: -18.4 })], g.grip(F, 'bars', [[-251, -8], [-238, -8], [-238, -19], [-251, -19]], { pitch: 1.8, border: false, side: -1 }));
g.part('Gatilho', g.trigger(-147, -40, { h: 30, w: 7, curve: 6.4, d: 7.6, lean: -2 }), F);
g.part('Guarda-mato', [g.strip([[-113, -45.4], [-119.4, -47.6], [-122.6, -54], [-124.4, -66], [-128.4, -73.4], [-137, -76.6], [-160, -77.4], [-176, -75.4], [-183.4, -69], [-184.6, -58], [-183, -46]], 2.6, 14, { b: 0.7 })], F);
g.part('Seletor', [
  g.pin(-196, -30, 6.2, 35.4, { b: 0.8 }), g.plate([[-201.6, -34], [-203.4, -29.6], [-201, -25.4], [-196, -23.6], [-188, -24.4], [-170, -20.4], [-160.6, -18.6], [-157.4, -21.4], [-159, -25], [-170, -27.8], [-186, -33.6], [-194, -36.4]], 4, { r: 1.8, b: 1.1, seg: 3, z: -19 }),
], g.grip(F, 'bars', [[-170, -18], [-157, -16], [-157, -27], [-170, -29]], { pitch: 1.8, border: false, side: -1 }));
g.part('Retém do ferrolho', [g.plate([[-111, -41], [-118, -41], [-119, -49], [-117.6, -58], [-113.6, -60.4], [-110.4, -57.6], [-111, -49]], 7, { r: 1.4, b: 1, seg: 3, z: -11.4 }), g.box(-118, -110, -44, -26, 4, { z: -11.4 })], F);
g.part('Retém do carregador', [g.plate([[-99, -42], [-104.6, -42], [-107.4, -50], [-110.4, -60], [-110.6, -68], [-107.6, -70], [-105, -66], [-103.6, -57], [-99.8, -49]], 12, { r: 1.4, b: 1, seg: 3, z: 1.4 }), g.pin(-102.6, -45, 2, 32.4, { b: 0.3 })], g.grip(F, 'bars', [[-112, -58], [-103, -58], [-103, -70], [-112, -70]], { pitch: 1.8, border: false }));

/* ---------- punho ---------- */
let p = g.post([[-152.4, -259, -217, 29, 3], [-145, -257.6, -213.6, 31, 2.8], [-130, -251.6, -207.4, 32, 2.7], [-114, -245, -202.6, 32, 2.6], [-98, -238.4, -198.4, 31.6, 2.6], [-82, -232.4, -192.6, 30.6, 2.6], [-70, -229.6, -186.8, 30, 2.7], [-60, -230.6, -183.6, 30, 2.8], [-51, -236.4, -182.6, 30.6, 3], [-44, -243, -182.6, 31, 3.2]], { seg: 96, steps: 10 });
p = p.warp((v) => [v.x, v.y - (v.x + 238) * 0.2 * (1 - smoothstep(-150, -118, v.y)), v.z]);
g.part('Punho', p, g.grip(g.grip(poli, 'checker', [[-226, -82], [-199, -82], [-219, -140], [-250, -138]], { pitch: 2 }), 'bars', [[-198.6, -84], [-190, -84], [-212, -142], [-221, -142]], { pitch: 4.4, border: false }));
g.part('Parafuso do punho', g.screw(0, 0, 0, 5, 'slot', 30).rotate(90, 0, 0).move(-238, -154.4, 0), F);

/* ---------- cano, gases e quebra-chama ---------- */
g.part('Cano', g.barrel([[-54, 10.2], [-0.5, 10.2], [0, 14.4], [11, 14.4], [12, 11.4], [70, 11.2], [120, 10], [262, 9.6], [300, 9.4], [420, 9], [436, 8.6]], 7.62), F);
g.part('Porca do cano', g.turn([[-0.4, 15.4], [0.4, 16.4], [9.4, 16.4], [10.2, 15.4]], { seg: 72 }).subtract(...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => g.box(-2, 12, 15.4, 20, 5).rotate(a, 0, 0)), g.turn([[-3, 14.3], [14, 14.3]], { seg: 48 })), M);
let qc = g.turn([[428, 9.6], [429, 10.6], [444, 10.6], [445, 11], [447, 11], [447.6, 10.2], [450, 10.2], [450.6, 11], [454, 11], [454.6, 10.2], [457, 10.2], [457.6, 11], [538.6, 11], [540, 10]], { seg: 96, bore: 5.4 });
qc = qc.subtract(g.turn([[500, 5.2], [530, 7.8], [542, 8]], { seg: 48 }), ...[0, 72, 144, 216, 288].map((a) => extrudeShape(rect(58, 3.6, 1.75), 30, { axis: 'y' }).move(502, 0, 0).rotate(a + 36, 0, 0)));
g.part('Quebra-chama', qc.bevel({ width: 0.3, segments: 2, angle: 40 }), F);
g.part('Mola do quebra-chama', g.wire(Array.from({ length: 28 }, (_, i) => [470.4 + i * 0.12, Math.cos(i * 0.224) * 11, Math.sin(i * 0.224) * 11]), 0.9), aco);
g.part('Tubo de gases', [g.turn([[-2, 9.4], [0, 10.6], [9, 10.6], [10, 9], [240, 9], [241, 8]], { y: 22, seg: 64 })], F);
// bloco de gases com a massa de mira em cima, num só forjado
let blo = aoX(13.6, 262, 298, 0, 1.2).add(aoX(12.2, 254, 306, 22, 1), 3).add(sdf.extrude(shape([[262, -2], [262, 24], [298, 24], [298, -2]]), 21, 2), 2.4)
  .add(sdf.extrude(shape([[266, 26], [270, 37], [272.4, 44], [288, 44], [292, 37], [296, 26]]).round(1.6), 17.4, 1.6), 2.2).add(sdf.box(14, 9, 9, 1.6).move(282, -14.6, 0), 1.4)
  .sub(aoX(2.4, 250, 310, -15.4), 0.2);
blo = blo.add([1, -1].map((s) => sdf.extrude(shape([[269.6, 34], [274, 52], [276.6, 56.6], [283.8, 56.6], [287, 51], [291.6, 34]]).round(1.8), 3.2, 1).move(0, -40, 0).rotate(s * 9, 0, 0).move(0, 40, s * 8.4)), 1.2);
g.part('Bloco de gases', S(blo, 0.55), M);
g.part('Bujão de gases', [g.turn([[305, 9.4], [306, 10.4], [313, 10.4], [314, 8], [318, 8], [319, 7]], { y: 22, seg: 56 }), g.box(313, 320.4, 18.6, 25.4, 21, { r: 1.2 }), g.turn([[0, 2], [2.4, 2], [2.8, 1.6]], { seg: 20 }).rotate(0, 0, 90).move(309, 32, 0)], F);
g.part('Regulador de gases', g.turn([[243.4, 10.8], [244.2, 12], [253, 12], [254, 11.4]], { y: 22, seg: 80, bore: 9 }).subtract(...Array.from({ length: 10 }, (_, i) => g.turn([[0, 1.5], [9, 1.5]], { seg: 16 }).rotate(0, 0, 90).move(248.6, 8, 0).rotate(i * 36, 0, 0).move(0, 22, 0))), g.knurl(F, 243, 254.4, 12, { y: 22, pitch: 1.5 }));
g.part('Massa de mira', [g.turn([[0, 4], [2.4, 4], [3, 3.4]], { seg: 32 }).rotate(0, 0, 90).move(280, 43.4, 0), g.turn([[0, 1.3], [9, 1], [9.4, 0.8]], { seg: 20 }).rotate(0, 0, 90).move(280, 45.4, 0)], F);
g.part('Argola da bandoleira', [g.wire([[279, -18, -9], [276, -24, -10], [276, -31, -8], [277, -33, 0], [276, -31, 8], [276, -24, 10], [279, -18, 9]], 1.6, { seg: 14 }), g.pin(281, -15.4, 2.2, 21, { b: 0.3 })], F);

/* ---------- guarda-mão de plástico, em duas metades ---------- */
let gm = g.body([[13, 34.6, -23, 42, 3.4], [18, 36, -26, 45, 3.2], [40, 36.6, -28.4, 46.4, 3.1], [120, 36.6, -28, 46, 3.1], [200, 36, -25.4, 44, 3.1], [234, 35.4, -23.6, 42, 3.2], [241, 34.4, -22, 40.4, 3.4]], { steps: 12, seg: 112 });
const resp = (x, y, w, h) => g.plate([[x, y - h / 2], [x + w, y - h / 2], [x + w, y + h / 2], [x, y + h / 2]], 80, { r: h / 2 - 0.1, b: 0 });
gm = gm.subtract(g.bar(circle(15.6, 48), 0, 260), g.bar(rect(23, 26, 8).move(0, 18.6), 0, 260),
  // janelas de ventilação, frisos de pegada e a emenda das duas metades
  ...[0, 1, 2, 3, 4].map((i) => resp(48 + i * 36, 20.6, 25, 6.6)), ...[-1, -7.4, -13.8].flatMap((y) => [1, -1].map((s) => g.turn([[30, 0.2], [34, 1.7], [222, 1.7], [226, 0.2]], { y, z: s * (y > -4 ? 23.6 : y > -10 ? 23.4 : 22.6), seg: 20 }))),
  g.box(0, 260, 30, 50, 0.7), g.box(0, 260, -50, -20, 0.7));
g.part('Guarda-mão', gm.bevel({ width: 0.5, segments: 2, angle: 46 }), poli);
g.part('Chapa interna', g.bar(shape(rect(21.6, 25.4, 7).move(0, 18.6)).subtract(rect(20.8, 24.8, 6.7).move(0, 18.6)), 16, 236), aco);
g.part('Anel do guarda-mão', [g.body([[240.6, 34, -20.6, 39, 3.3], [243.6, 33.4, -19.6, 38, 3.3]], { linear: true, seg: 96 }).subtract(g.bar(circle(9.5, 40), 230, 250), g.bar(circle(9.1, 40).move(0, 22), 230, 250)), g.both((s) => g.screw(228, 6, 21 * s, 3.4, 'slot', 60))], F);

/* ---------- alça de transporte, deitada do lado direito ---------- */
const rz0 = 21.6;
g.part('Braçadeira da alça', [g.turn([[1.4, 17.2], [2, 18], [8, 18], [8.6, 17.2]], { seg: 72, bore: 16.3 }), g.box(1.4, 8.6, 9, 19, 9, { z: 18.6, r: 1.6 })], F);
g.part('Aro da alça', [g.turn([[-3.4, 3.8], [13, 3.8]], { y: 14, z: rz0 + 1.6, seg: 28 }),
  g.wire([[-1.6, 14, rz0 + 2], [-6, 6, 28], [-18, -1, 30.6], [-40, -4, 31.6], [-52, -9, 32], [-53.6, -17, 32], [-48, -20.6, 32], [-40, -21, 32]], 2.3, { seg: 16 }), g.wire([[11.4, 14, rz0 + 2], [16, 6, 28], [28, -1, 30.6], [50, -4, 31.6], [62, -9, 32], [63.6, -17, 32], [58, -20.6, 32], [50, -21, 32]], 2.3, { seg: 16 })], F);
g.part('Pega da alça', g.turn([[-44, 7], [-42.6, 8.4], ...Array.from({ length: 9 }, (_, i) => [[-38 + i * 10, 8.6], [-33.6 + i * 10, 9.6], [-30 + i * 10, 8.8]]).flat(), [52.6, 8.4], [54, 7]], { y: -21, z: 32, seg: 48 }), poli);

/* ---------- alça de mira dobrável de dois alcances ---------- */
g.part('Base da alça de mira', [g.box(-257, -225, 27.6, 32.6, 22, { r: 1.2 }), g.both((s) => g.plate([[-255, 30], [-251, 45], [-246, 54.6], [-237, 54.6], [-232, 45], [-228, 30]], 3, { r: 2, b: 0.8, z: 9.4 * s })), g.pin(-241.6, 37, 2, 23, { b: 0.3 }), g.turn([[0, 4.4], [3.4, 4.4], [4, 3.8]], { seg: 36 }).rotate(0, -90, 0).move(-249, 32.4, 10)], F);
g.part('Alça de mira', [g.plate([[-243, 35], [-240.2, 35], [-240.2, 53.4], [-243, 53.4]], 11.6, { r: 0.6, b: 0.4 }).subtract(g.turn([[-250, 1.3], [-230, 1.3]], { y: 49.6, seg: 24 })), g.plate([[-243, 35.4], [-226.6, 35.4], [-226.6, 38.2], [-243, 38.2]], 11.6, { r: 0.6, b: 0.4 })], g.mark(F, '2', -234, 37, 5.8, 1.6, {}));

/* ---------- coronha de tubos, com a dobradiça atrás ---------- */
g.part('Dobradiça', [g.plate([[-264, 14], [-277, 12.6], [-281, 8], [-281, -34], [-276, -40], [-262, -40]], 30, { r: 2, b: 1.4, seg: 3 }), g.turn([[0, 8.4], [1, 9.4], [15, 9.4], [16, 8.4]], { seg: 48 }).rotate(0, 0, 90).move(-284, -6, 18), g.box(-284, -268, -5.4, 9.4, 14, { z: 11 }), g.turn([[0, 8.4], [1, 9.4], [11, 9.4], [12, 8.4]], { seg: 48 }).rotate(0, 0, 90).move(-284, -38, 18), g.box(-284, -268, -37.4, -26.6, 14, { z: 11 })], M);
g.part('Botão da dobradiça', g.turn([[0, 6.4], [5, 6.4], [6, 5.4]], { seg: 40 }).rotate(0, 0, 90).move(-284, 9.4, 18), g.knurl(F, 0, 0.1, 6));
g.part('Pino da coronha', g.turn([[0, 4.6], [50, 4.6]], { seg: 32 }).rotate(0, 0, 90).move(-284, -40.4, 18), aco);
g.part('Suporte da coronha', [g.plate([[-283, 11], [-304, 10], [-309, 4], [-309, -36], [-304, -41], [-283, -40]], 22, { r: 2.4, b: 2, seg: 4 }).subtract(g.box(-296, -282.6, -60, 40, 14, { z: 10 })), g.turn([[0, 9.2], [19.6, 9.2]], { seg: 48 }).rotate(0, 0, 90).move(-284, -25.8, 18), g.box(-299, -284, -25.8, -6.2, 15, { z: 10 })], M);
g.part('Tubos da coronha', [
  g.wire([[-300, -3, 0], [-360, -3, 0], [-440, -3, 0], [-520, -3, 0], [-541, -3, 0]], 9, { seg: 32 }),
  g.wire([[-300, -31, 0], [-330, -34, 0], [-380, -46, 0], [-440, -66, 0], [-500, -90, 0], [-541, -106, 0]], 7.6, { seg: 32 }),
], M);
g.part('Capa da coronha', g.body([[-512, 10.4, -15.4, 23, 2.3], [-506, 11.6, -16.6, 25, 2.3], [-420, 12, -17, 25.6, 2.3], [-336, 11.6, -16.6, 25, 2.3], [-330, 10.4, -15.4, 23, 2.3]], { steps: 8, seg: 64 }), g.grip(poli, 'bars', [[-500, -14], [-342, -14], [-342, 9], [-500, 9]], { pitch: 6, border: false }));
g.part('Soleira', [g.plate([...smooth2([[-542, 13], [-545.6, -10], [-545.4, -50], [-541, -90], [-534, -122]], 6), [-540, -127], [-547, -126], ...smooth2([[-552, -112], [-555, -80], [-555, -30], [-552, 6], [-548, 16]], 6)], 31, { r: 1.6, b: 2.6, seg: 4 }), g.pin(-538, -3, 11, 20, { b: 1 }).rotate(0, 0, 0), g.pin(-537, -104.6, 9.4, 18, { b: 1 })], g.grip(poli, 'bars', [[-557, 12], [-549, 12], [-549, -120], [-557, -120]], { pitch: 4.4, border: false }));
g.part('Argola traseira', g.wire([[-520, -98, -4], [-521, -108, -9], [-522, -116, -8], [-522, -118, 0], [-522, -116, 8], [-521, -108, 9], [-520, -98, 4]], 1.6, { seg: 14 }), F);

/* ---------- carregador de aço de 20 tiros ---------- */
const c = g.mag({ x: -55, y: -14, len: 130, d: 78, w: 25, lean: 3.4, foot: [2.2, 1.6], steps: 12, sec: shape([[-9.6, -39], [9.6, -39], [12.5, -36], [12.5, 33], [10, 37], [6.4, 39], [-6.4, 39], [-10, 37], [-12.5, 33], [-12.5, -36]]),
  lines: [[-27, -27], [-16, -16], [16, 16], [27, 27]].map(([a, b]) => ({ p: [[42, a], [120, b]], w: 4.4, h: 0.9 })).concat([{ p: [[60, -4], [60, 4]], w: 3.4, h: 0.8 }, { p: [[104, -4], [104, 4]], w: 3.4, h: 0.8 }]) });
g.part('Carregador', [c.body, c.foot], g.metal(undefined, g.wear * 0.6));
const b1 = { r: 5.95, len: 51.2, bullet: 3.92, tip: 19.4, neck: 4.35 }, r1 = g.round(-90.6, -11.6, -3.4, b1), r2 = g.round(-90.2, -20.4, 4, b1);
g.part('Estojos no carregador', [r1.shell, r2.shell], g.brass());
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(-61, 0, 0, b1).shell, g.brass());

/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -18, -44, 0, ['Carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -60, 0, 0, ['Transportador do ferrolho', 'Ferrolho']);
g.joint('eixo_dobra_alavanca', -20.4, 8, -21.4, ['Alavanca de armar']);
g.joint('eixo_alavanca', -25, 8, -18, ['Corrediça da alavanca', 'eixo_dobra_alavanca']);
g.joint('eixo_gatilho', -143, -34.4, 0, ['Gatilho']);
g.joint('eixo_seletor', -196, -30, 0, ['Seletor']);
g.joint('eixo_retem', -102.6, -45, 0, ['Retém do carregador']);
g.joint('eixo_retem_ferrolho', -114.4, -42, -11.4, ['Retém do ferrolho']);
g.joint('eixo_desmontagem', -246, 6, -16.4, ['Alavanca de desmontagem']);
g.joint('eixo_coronha', -284, -16, 18, ['Suporte da coronha', 'Tubos da coronha', 'Capa da coronha', 'Soleira', 'Argola traseira']);
g.joint('eixo_mira', -241.6, 37, 0, ['Alça de mira']);
g.joint('eixo_alca', 4.8, 14, rz0 + 1.6, ['Aro da alça', 'Pega da alça']);
g.joint('eixo_tampa', -140, 20, 0, ['Tampa da caixa']);
g.joint('eixo_abertura', -109.6, -35.6, 0, ['Caixa inferior', 'Pinos da caixa', 'Guarda-mato', 'Punho', 'Parafuso do punho', 'Base da alça de mira', 'Dobradiça', 'Botão da dobradiça', 'Pino da coronha', 'eixo_gatilho', 'eixo_seletor', 'eixo_retem_ferrolho', 'eixo_desmontagem', 'eixo_coronha', 'eixo_mira']);
g.joint('eixo_capsula', -61, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 541, 0);
g.socket('soquete_ejecao', -98, 10, 18);
g.socket('soquete_mira', -262, 49.6);
g.socket('soquete_mao_direita', -214, -90);
g.socket('soquete_mao_esquerda', 120, -28);
g.clips({
  // encaixa na frente e gira para trás até travar, como no original
  mag: { joint: 'eixo_carregador', out: [{ rz: 14 }, { rz: 20, x: 4, y: -44 }, { rz: 24, x: 14, y: -190 }, { rz: 28, x: 24, y: -420 }], seat: { rz: 4 } },
  bolt: { joint: 'eixo_ferrolho', travel: 96, over: 4, lock: true, label: 'Puxar a alavanca de armar', hand: { eixo_alavanca: { x: -86 }, eixo_dobra_alavanca: { ry: -80 } }, held: { eixo_retem_ferrolho: { y: 2.4 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -13 } },
  latch: { joint: 'eixo_retem', press: { rz: 12 } },
  select: { joint: 'eixo_seletor', fire: { rz: -17 }, auto: { rz: -40 }, stops: [{ rz: -17 }, { rz: -40 }] },
  shell: { joint: 'eixo_capsula', at: { x: -44, y: 4, z: 16 }, speed: [0.8, 1.5, 3.2] },
  rate: 680, auto: true, kick: 1.25, tilt: { rx: 30, rz: 8 },
});
g.anim('Rebater a coronha', { cues: [[0.1, 'coronha_solta'], [0.85, 'coronha_trava'], [2.1, 'coronha_trava']] }, {
  eixo_alca: [[0, { rx: 0 }], [0.3, { rx: -150 }], [2, { rx: -150 }], [2.3, { rx: 0 }]],
  eixo_coronha: [[0.1, { y: 0, ry: 0 }], [0.2, { y: -3, ry: 0 }], [0.75, { y: -3, ry: 180 }], [0.85, { y: 0, ry: 180 }], [1.4, { y: 0, ry: 180 }], [1.5, { y: -3, ry: 180 }], [2, { y: -3, ry: 0 }], [2.1, { y: 0, ry: 0 }]],
});
g.anim('Levantar a alça de transporte', {}, { eixo_alca: [[0, { rx: 0 }], [0.4, { rx: -150 }], [1.4, { rx: -150 }], [1.8, { rx: 0 }]] });
g.anim('Trocar o alcance da mira', {}, { eixo_mira: [[0, { rz: 0 }], [0.3, { rz: 90 }], [1.2, { rz: 90 }], [1.5, { rz: 0 }]] });
// limpeza de campo: solta a trava, a arma abre no pino da frente, sai a tampa e o conjunto do ferrolho
g.anim('Abrir a arma', { cues: [[0.2, 'trava_solta'], [0.6, 'caixa_abre'], [3.5, 'caixa_fecha']] }, {
  eixo_desmontagem: [[0, { rz: 0 }], [0.25, { rz: -42 }], [3.4, { rz: -42 }], [3.6, { rz: 0 }]],
  eixo_abertura: [[0.2, { rz: 0 }], [0.7, { rz: 48 }], [3, { rz: 48 }], [3.5, { rz: 0 }]],
  eixo_ferrolho: [[0.9, { x: 0 }], [1.6, { x: -230 }], [2.1, { x: -230 }], [2.8, { x: 0 }]],
  eixo_tampa: [[0.8, { x: 0, y: 0 }], [1.2, { x: -170, y: 0 }], [1.5, { x: -200, y: 60 }], [2.3, { x: -200, y: 60 }], [2.5, { x: -170, y: 0 }], [2.95, { x: 0, y: 0 }]],
  eixo_capsula: [[0.85, { x: 0, y: 0, z: 0 }], [0.95, { x: -30, y: 6, z: 34 }], [1.5, { x: -60, y: -500, z: 240 }], [2.9, { x: -60, y: -500, z: 240 }], [2.91, { x: 0, y: 0, z: 0 }]],
});
