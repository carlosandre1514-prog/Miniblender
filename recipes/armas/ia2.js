// IA2, fuzil de assalto brasileiro 5,56×45 mm de trilho corrido, em aço e polímero. 850 mm com a coronha aberta e 600 mm dobrada, cano de 330 mm, 30 tiros. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('IA2', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.24 });
const M = g.metal(), P = g.furniture(), aco = g.steel('#8a8d90', 0.3), esc = g.steel('#55585c', 0.42);

/* ---------- caixa superior de aço ---------- */
const sec = shape([[-17.4, -15], [17.4, -15], [18.4, -8], [18.4, 18], [14.4, 27], [10.6, 30.4], [-10.6, 30.4], [-14.4, 27], [-18.4, 18], [-18.4, -8]]).round(1.6);
let cx = g.bar(sec, -252, 2, { b: 0.8 }).subtract(g.bar(sec.offset(-2), -250, -14, { b: 0 }), g.box(-240, -26, -30, -10, 26), g.turn([[-20, 12.4], [6, 12.4]], { seg: 48 }), g.turn([[-20, 7], [6, 7]], { y: 21, seg: 36 }),
  g.plate(shape([[-116, -5], [-50, -5], [-50, 13], [-108, 13], [-116, 6]]).round(2.4), 20, { b: 0, z: 18 }), g.box(-136, -24, 14.6, 21, 14, { z: -18, r: 1.4 }), g.both((s) => g.plate(shape([[-240, -6], [-132, -6], [-138, 6], [-240, 6]]).round(2.4), 1.8, { b: 0.5, z: s * 18.6 })));
g.part('Caixa superior', cx.bevel({ width: 0.35, segments: 2, angle: 40 }), g.mark(g.brand(M, -188, 0, -17.7, 62, { look: 'linha', model: 'IA2', cal: '5.56x45', serial: 'FB-26-059' }), 'FB-26-059', -188, 0, 17.7, 36, { font: 'mono' }));
g.part('Trilho superior', g.rail(-246, 206, 30.6, { side: 'up', base: 4 }), M);
g.part('Defletor de cápsula', g.plate([[-117, -6], [-126, -5], [-130, 2], [-126, 13], [-117, 14]], 7, { r: 2, b: 1.6, seg: 3, z: 19 }), P);

/* ---------- cano, bloco de gases e quebra-chamas ---------- */
g.part('Cano', g.barrel([[-45, 12], [0, 12], [4, 10], [120, 9.4], [214, 9], [218, 8.4], [290, 8]], 5.56, { crown: false }), M);
g.part('Bloco de gases', [g.turn([[176, 12.4], [177, 13], [203, 13], [204, 12.4]], { seg: 56 }), g.plate([[178, 6], [178, 28], [181, 29], [199, 29], [202, 26], [202, 6]], 15, { r: 1.6, b: 1.2 }), g.turn([[204, 5.6], [214, 5.6], [215, 7], [220, 7], [221, 6]], { y: 20, seg: 32 }), g.pin(190, -8, 2, 24, { b: 0.4 })], M);
g.part('Pistão', g.turn([[-14, 5], [140, 5], [142, 6.4], [178, 6.4]], { y: 21, seg: 32 }), aco);
g.part('Quebra-chamas', g.turn([[284, 9.6], [285, 10.8], [328, 10.8], [330, 9.6]], { seg: 72, bore: 7 }).subtract(g.turn([[292, 7.8], [334, 7.8]], { seg: 48 }), ...[30, 90, 150, 210, 270, 330].map((a) => g.box(298, 324, 5, 14, 2.6, { r: 1 }).rotate(a, 0, 0))).bevel({ width: 0.35, segments: 2, angle: 40 }), g.soot(M, 318, 14, 0.6));

/* ---------- guarda-mão com trilhos ---------- */
const sg = shape([[-22, -20], [-15, -29], [15, -29], [22, -20], [23, 0], [21, 20], [15, 29], [-15, 29], [-21, 20], [-23, 0]]).round(3);
let gm = g.bar(sg, 2.4, 208, { b: 1.4 }).subtract(g.bar(sg.offset(-3.4), 6, 204, { b: 0 }), g.turn([[0, 13.4], [220, 13.4]], { seg: 48 }), g.both((s) => join([0, 1, 2, 3, 4].map((i) => g.box(20 + i * 37, 44 + i * 37, 10, 16, 12, { z: s * 22, r: 2.4 })))), ...[0, 1].map((i) => g.box(20 + i * 24, 34 + i * 24, -40, -20, 14, { r: 3 })));
g.part('Guarda-mão', gm.bevel({ width: 0.4, segments: 2, angle: 44 }), P);
g.part('Trilhos laterais', [g.rail(96, 200, 0, { side: 'right', z: 22.4, base: 3 }), g.rail(96, 200, 0, { side: 'left', z: -22.4, base: 3 }), g.rail(74, 202, -28.4, { side: 'down', base: 3 })], M);
g.part('Parafusos do guarda-mão', g.both((s) => join([g.screw(14, 0, s * 22.4, 3, 'hex', 0), g.screw(84, -10, s * 22, 2.4, 'hex', 30)])), esc);
g.part('Alavanca de armar', [g.plate([[-54, 14.8], [-26, 14.8], [-26, 20.8], [-54, 20.8]], 6, { r: 1, b: 0.6, z: -17.6 }), g.turn([[0, 4.4], [3, 5.6], [15, 6.6], [22, 6], [24, 3.6], [24.4, 0]], { seg: 36 }).rotate(0, 90, 0).move(-40, 17.8, -18)], g.furniture('Preto'));

/* ---------- caixa inferior de polímero com o poço ---------- */
let inf = g.plate(shape([[-24, -13], [-26, -56], [-30, -61], [-104, -66], [-109, -61], [-107, -36], [-112, -32], [-186, -34], [-200, -40], [-240, -36], [-252, -28], [-253, -13]]).round(3), 34, { b: 2.6, seg: 4 });
inf = inf.subtract(g.box(-98.4, -34.4, -90, 0, 24.4, { r: 1.2 }).rotate(0, 0, 0), g.box(-240, -104, -28, 0, 24, { r: 1 }), g.box(-166, -136, -60, -20, 9), g.both((s) => g.plate(shape([[-36, -24], [-96, -24], [-97, -54], [-40, -50]]).round(4), 1.8, { b: 0.6, z: s * 17.2 })));
inf = inf.union(g.plate(shape([[-105, -34], [-107, -58], [-112, -68], [-122, -73], [-166, -72], [-178, -66], [-184, -52], [-186, -34]]).round(3).subtract(shape([[-111, -30], [-113, -56], [-118, -64], [-126, -67.6], [-162, -67], [-172, -61], [-178, -50], [-180, -30]]).round(4)), 15, { b: 1.8, seg: 3 }));
g.part('Caixa inferior', inf.bevel({ width: 0.4, segments: 2, angle: 46 }), g.mark(g.mark(P, 'FEITO NO BRASIL', -67, -36, 16.3, 34, { font: 'sans', fill: '#b9bbbc' }), 'IA2', -67, -38, -16.3, 26, { font: 'display', fill: '#b9bbbc' }));
g.part('Punho', g.post([[-138, -257, -221, 28, 2.8], [-134, -259, -218, 31, 2.7], [-112, -251, -210, 33, 2.6], [-88, -240, -201, 33, 2.6], [-68, -232, -193, 32, 2.6], [-54, -232, -187, 31, 2.7], [-42, -238, -184, 30, 3], [-32, -244, -184, 30, 3.4]], { cap: [2.6, 0], steps: 8, seg: 80 }), g.grip(P, 'stipple', [[-228, -54], [-196, -56], [-218, -126], [-252, -126]], { pitch: 1.4, depth: 0.32, border: false }));
g.part('Gatilho', g.plate([...smooth2([[-144, -28], [-145, -40], [-148, -49], [-148, -55], [-144, -60], [-140.6, -62.4]], 5), [-141.6, -64], [-145, -63.6], ...smooth2([[-151.6, -60], [-156, -53], [-158, -42], [-159, -28]], 5)], 7.6, { r: 0.6, b: 1.6, seg: 3 }), M);
g.part('Seletor', g.both((s) => join([g.pin(-206, -22, 5.6, 4, { b: 0.7 }).move(0, 0, s * 18), g.plate([[-208, -17.8], [-186, -19], [-183, -22], [-186, -25], [-208, -26.4]], 3.4, { r: 1.8, b: 1, z: s * 19.6 })])), g.furniture('Preto'));
g.part('Marcas do seletor', g.both((s) => g.box(-202, -197, -15.4, -13.2, 0.7, { z: s * 16.9, r: 0.3 })), mat({ color: '#d23a2a', rough: 0.5 }).name('Vermelho'));
g.part('Retém do carregador', [g.pin(-101, -36, 4.3, 4, { b: 0.7 }).move(0, 0, 16.6), g.plate([[-107, -36], [-113, -36], [-116, -50], [-113, -62], [-108, -60]], 12, { r: 1.6, b: 1 })], M);
g.part('Retém do ferrolho', g.plate([[-108, -16], [-120, -15], [-124, -20], [-120, -27], [-110, -28], [-106, -22]], 3.6, { r: 2, b: 1, z: -18.4 }), M);
g.part('Pinos', [g.pin(-40, -19, 4, 37, { b: 0.7 }), g.pin(-240, -19, 4, 37, { b: 0.7 }), g.pin(-152, -24, 1.8, 34.6), g.pin(-176, -24, 1.8, 34.6)], esc);

/* ---------- ferrolho rotativo ---------- */
g.part('Ferrolho', [g.plate([[-170, -9], [-170, 24], [-164, 27], [-20, 27], [-16, 22], [-16, 15.4], [-70, 15], [-74, 10], [-74, -9]], 25, { r: 1.6, b: 1.2 }), g.turn([[-76, 8.8], [-46, 8.8], [-45, 8]], { seg: 48 }).subtract(g.turn([[-48.4, 5], [-40, 5]], { seg: 28 })), g.box(-74, -43.6, 3.6, 7.4, 4, { z: 6.4, r: 0.6 })], aco);
g.part('Mola recuperadora', [g.spring(-247, -168, 14, 5, 0.8, 16), g.turn([[-248, 2.4], [-180, 2.4]], { y: 14, seg: 24 })], g.steel('#9a9da0', 0.3));

/* ---------- coronha rebatível para a direita ---------- */
g.part('Dobradiça', [g.plate([[-250, 26], [-262, 25], [-266, 20], [-266, -24], [-262, -28], [-250, -28]], 34, { r: 2.4, b: 2.4, seg: 4 }), g.turn([[-26, 5.6], [-25, 6.6], [20, 6.6], [21, 5.6]], { seg: 36 }).rotate(0, 0, 90).move(-267, 0, 15)], M);
const cs = shape([[-266, 22], [-498, 22], [-508, 16], [-512, -96], [-504, -106], [-486, -104], [-458, -72], [-340, -22], [-266, -22]]).round(7), vz = shape([[-306, 6], [-480, 4], [-490, -4], [-492, -82], [-486, -88], [-462, -58], [-350, -9], [-306, -8]]).round(7);
g.part('Coronha', g.plate(cs.subtract(vz), 26, { b: 4, seg: 5 }).subtract(g.both((s) => g.box(-476, -300, 10.6, 14, 3, { z: s * 13, r: 1.2 }))).bevel({ width: 0.4, segments: 2, angle: 48 }), P);
g.part('Soleira', g.plate([[-506, 26], [-514, 22], [-519, 0], [-519, -92], [-514, -110], [-505, -108]], 36, { r: 3, b: 5, seg: 4 }), g.grip(g.rubber('#1b1c1d'), 'bars', [[-522, 20], [-511, 20], [-511, -102], [-522, -102]], { pitch: 5, depth: 0.8, border: false }));
g.part('Passador da bandoleira', g.both((s) => g.wire([[-486, 12, s * 12], [-486, 12, s * 19], [-498, 12, s * 19], [-498, 12, s * 12]], 1.6)), aco);

/* ---------- miras rebatíveis ---------- */
g.part('Base da massa', g.box(182, 204, 37, 46, 22, { r: 1.6 }), M); g.part('Base da alça', g.box(-240, -216, 37, 46, 22, { r: 1.6 }), M);
g.part('Massa de mira', [g.both((s) => g.plate([[187, 42], [190, 66], [196, 68], [199, 42]], 3, { r: 2, b: 0.8, z: s * 7.6 })), g.box(188, 199, 41, 48, 14, { r: 1 }), g.turn([[0, 2], [4, 1.4], [13, 1.1]], { seg: 20 }).rotate(0, 0, 90).move(193.5, 47, 0)], M);
g.part('Alça de mira', [g.plate([[-233, 42], [-232, 68], [-225, 68], [-223, 42]], 17, { r: 2, b: 1 }).subtract(g.pin(0, 0, 3.4, 40).rotate(0, 90, 0).move(-228, 60, 0), g.box(-240, -215, 66, 80, 9))], M);

const c = g.longMag({ x: -66.4, y: -12, len: 196, d: 62.4, w: 22.8, lean: 1.6, straight: 104, radius: 430, r: 3, ribs: [0.28, 0.52, 0.76], ribw: 2.4, rib: 0.7, rows: [0.3, 0.94], steps: 24, foot: [4.4, 1.6], cal: '5.56x45' });
g.longRig({
  capsula: { cal: '5.56x45', x: -45, at: { x: -40, y: 3, z: 14 } },
  ferrolho: { n: ['Ferrolho'], x: -45, curso: 74, lock: true, com: { eixo_mola: { x: 0 } }, preso: { eixo_retem_ferrolho: { rz: 7 } } }, alavanca: { n: ['Alavanca de armar'], x: -40, y: 17.8, z: -18, curso: 74 },
  gatilho: { n: ['Gatilho'], x: -152, y: -24 }, retem: { n: ['Retém do carregador'], x: -106, y: -36, press: { rz: 10 } }, seletor: { n: ['Seletor'], x: -206, y: -22, stops: [{ rz: -45 }, { rz: -90 }], fire: { rz: -45 }, auto: { rz: -90 } },
  mag: c, eixos: [['eixo_retem_ferrolho', -114, -20, -18, ['Retém do ferrolho']], ['eixo_mola', -248, 14, 0, ['Mola recuperadora']], ['eixo_mira_frente', 193, 44, 0, ['Massa de mira']], ['eixo_mira_tras', -228, 44, 0, ['Alça de mira']], ['eixo_pistao', 60, 21, 0, ['Pistão']]],
  coronha: { n: ['Coronha', 'Soleira', 'Passador da bandoleira'], x: -267, y: 0, z: 15, fecha: { ry: 176 } }, boca: [330, 0], mira: [-228, 60], trilho: [-90, 37], ejecao: [-84, 4, 19], mao: [-220, -86], mao2: [110, -32], rate: 700, auto: true, kick: 0.8,
  desmonta: [['eixo_carregador', { y: -250 }], ['eixo_alavanca', { z: -60 }], ['eixo_pistao', { x: 170 }]],
});
g.anim('Baixar as miras', { seconds: 1.8, cues: [[0.3, 'clique'], [0.5, 'clique']] }, { eixo_mira_frente: [[0, { rz: 0 }], [0.35, { rz: 88 }], [1.2, { rz: 88 }], [1.6, { rz: 0 }]], eixo_mira_tras: [[0.2, { rz: 0 }], [0.55, { rz: -88 }], [1.3, { rz: -88 }], [1.7, { rz: 0 }]] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ Dobradiça: 0.1, 'Caixa inferior': 0.06, 'Bloco de gases': -0.1 });
