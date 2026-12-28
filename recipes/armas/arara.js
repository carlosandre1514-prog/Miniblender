// ARARA 5,56 (bullpup de alça comprida, no estilo do FAMAS), 5,56×45 mm. 757 mm, cano de 488 mm, 25 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Arara', { finish: 'Fosfatizado', stock: 'Preto', stockColor: '#1b1d20', wear: 0.3 });
const cor = param('cor', 'Preta', { options: ['Preta', 'Verde', 'Areia'], label: 'Cor do corpo' });
const pol = g.polymer({ Preta: '#1b1d20', Verde: '#3d4634', Areia: '#8a785c' }[cor]), M = g.metal(undefined, 0.2), L = g.metal('Anodizado', 0.15), aco = g.steel('#83878a', 0.32), bor = g.rubber();
const pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
/* ---------- alça comprida e guarda-mão: uma peça só, com o túnel da alavanca ---------- */
const janela = [[62.7, 35.6], [63.4, 49.9], [71.9, 57.8], [82.6, 60.4], [180.9, 62.2], [188, 58], [196.5, 58], [203.7, 62.3], [307.6, 64.2], [323.3, 60.4], [331.9, 51.2], [340.4, 34.9], [340.4, 22.1], [330.4, 18.4], [71.2, 16.5], [62.7, 21.4]];
let frente = g.plate([[15.7, 6.8], [13.5, 60.9], [17.1, 74.5], [26.3, 82.4], [39.9, 84.6], [337.6, 81.9], [351.8, 76.3], [359.6, 67.1], [363.9, 49.3], [367.5, 25.1], [370.3, 8], [370.3, 2.3], [17.1, -1.7]], 31, { r: 5, b: 5.5, seg: 5 }).union(
  g.plate([[16.4, 19.6], [66.9, 17.9], [337.6, 20.6], [366, 22.3], [371, 6.6], [368.9, -10.5], [363.2, -21.9], [345.4, -38.4], [330.4, -43.5], [203.7, -47.3], [138.2, -41.4], [85.5, -36.8], [60.5, -35.6], [39.2, -41.4], [27.1, -53.6], [20.7, -47.3], [24.9, -41.5], [35.6, -5.9], [18.5, 0.4]], 47, { r: 5, b: 8, seg: 6 }),
  // cone do nariz, onde o cano sai
  g.turn([[(904 - 386) * 0.7121, 15], [(918 - 386) * 0.7121, 12.4], [(926 - 386) * 0.7121, 10.6]], { bore: 9.6, seg: 48 }));
frente = frente.subtract(g.plate(janela, 60, { r: 6, b: 0 }),
  // canal da mira no alto da alça
  g.plate([[31.3, 99.5], [31.3, 78.1], [42.7, 73.2], [331.9, 71.1], [346.1, 72], [346.1, 101.9]], 9.5, { r: 2, b: 0 }), g.plate([[13.5, 92.2], [13.5, 79.4], [38.5, 73.9], [41.3, 92.5]], 15, { r: 2, b: 0 }),
  // vão do mecanismo
  g.bar(rect(24, 30, 3), 6, 300, { y: 0 }), g.bar(circle(9.4, 40), 290, 400));
// nervuras da pega: seis gomos inclinados que abraçam o guarda-mão por baixo
const gomo = (i) => { const x = 212 + i * 26; return g.plate([[x, -25], [x + 9, -20], [x + 19, -31], [x + 21, -41.5], [x + 14, -45.6], [x + 4, -45.2], [x - 3, -37]], 51 - Math.abs(i - 2.5) * 0.7, { r: 3.4, b: 4.4, seg: 4 }); };
frente = frente.union(...Array.from({ length: 6 }, (_, i) => gomo(i)));
// três respiros em gota na lateral e a linha de junção
frente = frente.subtract(g.both((s) => join([0, 1, 2].map((i) => g.plate([[96 + i * 24, -4], [108 + i * 24, -4], [114 + i * 24, -11], [102 + i * 24, -11]], 5, { r: 2.4, b: 0, z: 23.4 * s })))), g.both((s) => g.plate([[59.8, 5.7], [195.1, 6.7], [198, 2.5], [62.7, 1.5]], 1.4, { r: 1.4, b: 0, z: 23.4 * s })));
g.part('Alça e guarda-mão', frente.bevel({ width: 0.5, segments: 2, angle: 46 }), pol);
g.part('Parafusos da alça', [g.screw(...[[47.7, 24.1]][0], 15.4, 5, 'hex'), g.screw(...[[47.7, 24.1]][0], -15.4, 5, 'hex'), g.screw(...[[348.9, 54.9]][0], 15.4, 4.4, 'slot', 20), g.screw(...[[348.9, 54.9]][0], -15.4, 4.4, 'slot', 60)], M);
/* ---------- coronha, com a janela de ejeção só do lado direito ---------- */
let cor0 = g.plate([[-253.5, 32.6], [-170.9, 36.4], [-156.7, 22.6], [-145.3, 17.7], [-115.4, 17.6], [-106.1, 28], [12.1, 28.5], [17.8, 0.4], [35.6, -5.9], [24.2, -41.6], [18.5, -50.1], [15.7, -60.1], [-36.3, -61.9], [-75.5, -57.3], [-88.3, -60.9], [-128.9, -78.3], [-156.7, -84.2], [-227.9, -104], [-250.7, -105.6]], 45, { r: 4, b: 9, seg: 6 }).union(
  // tampa de cima, mais estreita, onde encosta o rosto
  g.plate([[-113.9, 15.1], [-105.4, 27.3], [11.4, 27.8], [15.7, 5.4], [12.8, -0.3], [-109.7, -1.3]], 40, { r: 4, b: 5, seg: 5 }));
cor0 = cor0.subtract(g.plate([[-99.7, 8.1], [5, 10.3], [5, -8.2], [-96.9, -9]], 30, { r: 3, b: 0, z: 20 }), g.bar(rect(27, 34, 4), -128, 40, { y: 1 }), g.plate([[-62, -22.3], [4.3, -21.8], [4.3, -100.1], [-62, -100.6]], 24.6, { r: 1, b: 0 }),
  // rebaixo da lateral e canelura de baixo
  g.both((s) => g.plate([[-219.3, 12.2], [-135.3, 4.3], [-126.8, -9.9], [-135.3, -35.6], [-160.9, -55.8], [-209.4, -68.9], [-216.5, -56.2]], 3, { r: 9, b: 0, z: 22.6 * s })), g.both((s) => g.plate([[-206.5, -3.4], [-149.5, -8.7], [-149.5, -12.9], [-206.5, -9.1]], 6, { r: 2, b: 0, z: 21.6 * s })), g.both((s) => g.plate([[-206.5, -20.5], [-152.4, -24.4], [-152.4, -28.6], [-206.5, -26.2]], 6, { r: 2, b: 0, z: 21.6 * s })), g.both((s) => g.plate([[-206.5, -37.6], [-160.9, -40.1], [-163.8, -44.4], [-206.5, -43.3]], 6, { r: 2, b: 0, z: 21.6 * s })));
g.part('Coronha', cor0.bevel({ width: 0.5, segments: 2, angle: 46 }), g.brand(pol, ...[[-39.9, -17.8]][0], -22.5, 46, { model: 'ARARA', cal: '5,56x45', serial: 'FB-26-015', fill: '#8f9296' }));
let sola = g.plate([[-268.5, 27.5], [-264.9, 33.2], [-252.8, 33.3], [-250, -2.3], [-249.2, -59.3], [-250, -106.3], [-259.2, -103.5], [-264.2, -70.1]], 44, { r: 3, b: 7, seg: 5 });
sola = sola.subtract(...Array.from({ length: 9 }, (_, i) => g.box(-280, -266.4 + i * 0.6, 26 - i * 15, 31 - i * 15, 60, { r: 0.8 })));
g.part('Soleira', sola, bor);
g.part('Argola da bandoleira', [g.wire([[-242, -2, 20], [-242, -2, 26], [-239, -30, 26], [-239, -30, 20]], 1.7), g.wire([[-242, -2, -20], [-242, -2, -26], [-239, -30, -26], [-239, -30, -20]], 1.7)], M);
g.part('Moldura da ejeção', g.plate([[-99.7, 8.1], [5, 10.3], [5, -8.2], [-96.9, -9]], 3, { r: 3, b: 0.6, z: 20.4 }).subtract(g.plate([[-96.1, 5.6], [2.1, 7.4], [2.1, -5.4], [-93.3, -6.1]], 8, { r: 2, b: 0, z: 20.4 })), M);
g.part('Pinos', [pino(...[[7.8, -26.7]][0], 7.4, 46.4, { b: 1.2, hole: 2.6 }), pino(...[[-205.8, 28.6]][0], 3.4, 32, { b: 0.8 }), pino(...[[-170.2, 21.1]][0], 3.4, 40, { b: 0.8 }), pino(...[[159.5, -39.1]][0], 2.6, 30)], M);
/* ---------- ferrolho visto pela janela ---------- */
g.part('Ferrolho', [g.box(-100, 4, -8.4, 10.4, 21, { r: 2.4 }).subtract(g.box(-34, 12, -14, 3, 13, { z: 8 })), g.turn([[-30, 6.4], [-3, 6.8], [0, 6.8]], { seg: 32 }), g.plate([[-96, -6], [-80, -6], [-72, 2], [-80, 8], [-96, 8]], 2.4, { r: 2, b: 0.8, z: 11 })], aco);
/* ---------- poço do carregador, em chapa ---------- */
let poco = g.plate([[-76.9, -43.7], [-37, -42], [9.3, -44.5], [16.4, -67.2], [14.2, -95.8], [5, -80.2], [-39.9, -66.2], [-75.5, -55.1]], 34, { r: 2.4, b: 2.6, seg: 4 }).union(g.plate([[-71.2, -48], [7.1, -48.8], [4.3, -81.6], [-42.7, -81.9], [-47, -67.7]], 31, { r: 2, b: 1.6 }));
poco = poco.subtract(g.plate([[-62, -22.3], [4.3, -21.8], [8.5, -107.2], [-58.4, -107.7]], 24.6, { r: 1, b: 0 }));
g.part('Poço do carregador', poco.bevel({ width: 0.4, segments: 2, angle: 44 }), M);
g.part('Retém do carregador', [g.plate([[-72.6, -56.5], [-61.2, -57.9], [-52.7, -66.3], [-49.1, -80.6], [-52, -86.3], [-57.7, -83.5], [-59.1, -73.5], [-65.5, -67.9], [-73.3, -66.5]], 20, { r: 2, b: 1.6, seg: 3 })], M);
g.part('Seletor de rajada', [g.plate([[-159.5, -85.7], [-148.1, -84.1], [-132.5, -78.3], [-128.9, -85.4], [-133.9, -91.9], [-143.9, -94.8], [-153.8, -92]], 16, { r: 2.4, b: 2, seg: 3 })], M);
const c = g.mag({ x: -29, y: -19, len: 172, d: 63.4, w: 23.2, lean: 3.6, r: 3, ribs: [0.2, 0.5, 0.8], ribw: 3, rib: 0.8, rows: [0.36, 0.92], foot: [5, 1.6] });
g.part('Carregador', [c.body, c.foot, g.both((s) => g.plate([[-59, -8], [-34, -8], [-26, -11], [-24, -20], [-59, -20]], 1.6, { b: 0.4, z: 9.6 * s }))], g.metal('Anodizado', 0.12));
const bal = { r: 4.8, len: 44.7, bullet: 2.85, tip: 12.7 }, r1 = g.round(-59, -12.6, -3, bal), r2 = g.round(-58.8, -20, 3.4, bal);
g.part('Estojos no carregador', [r1.shell, r2.shell], g.brass());
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
/* ---------- punho com três dedos, guarda-mato e gatilho ---------- */
const dedos = smooth2([[84, -34], [87.6, -43.9], [81.2, -57.5], [70.5, -75.4], [65.5, -96.8], [64.8, -120.3], [67.7, -135.9], [77.6, -145.8], [95.4, -151.4], [109.7, -152], [116.1, -147.7], [117.5, -135.6], [115.4, -127], [120.4, -119.2], [123.2, -111.3], [119.6, -103.5], [125.3, -94.9], [131.7, -88.5], [129.6, -80.6], [134.6, -72.1], [138.2, -64.2], [136.7, -53.5], [139.6, -33.6]], 4, true);
g.part('Punho', g.plate(dedos, 31, { b: 10, seg: 7 }), g.grip(pol, 'stipple', [[83.3, -59.6], [128.2, -59.3], [123.9, -82.1], [115.4, -100.7], [116.8, -120.6], [109.7, -142], [75.5, -136.6], [71.2, -113.8], [72.6, -85.3]]));
g.part('Guarda-mato', g.strip([[136.7, -42.1], [138.9, -59.2], [145.3, -70.6], [160.9, -76.8], [190.9, -76.6], [200.8, -70.1], [201.5, -58], [196.5, -44.5]], 3.6, 14, { smooth: 5, b: 1.1 }), pol);
g.part('Gatilho', g.trigger(...[[160.9, -40.5]][0], { h: 31, w: 7, curve: 5.4, d: 6.4 }), L);
g.part('Seletor', [g.plate([[163.8, -43.4], [172.3, -43.3], [174.5, -49.7], [172.3, -59], [168.1, -61.8], [164.5, -56.2]], 9, { r: 2, b: 1.4, seg: 3 }), pino(...[[168.1, -44.7]][0], 4, 13)], L);
/* ---------- alavanca de armar, dentro do túnel ---------- */
g.part('Alavanca de armar', g.plate(smooth2([[189.4, 15.9], [190.9, 29.5], [194.4, 39.5], [195.8, 47.3], [190.9, 53.7], [198, 55.9], [205.1, 51.7], [205.8, 42.4], [203.7, 33.9], [212.2, 26.8], [216.5, 16.1]], 3, true), 9, { b: 2.4, seg: 4 }), L);
g.part('Trilho da alavanca', g.box(100, 292, 15.4, 18.4, 11, { r: 0.8 }).subtract(g.box(104, 288, 14, 20, 4.4, { r: 1 })), L);
/* ---------- miras no canal da alça ---------- */
g.part('Massa de mira', [g.box(338, 350, 68, 71, 8.6, { r: 0.4 }), g.turn([[-3, 1.3], [7.6, 1]], { seg: 20 }).rotate(0, 0, 90).move(344, 73, 0), g.both((s) => g.plate([[339, 69], [349, 69], [347.6, 79], [340.4, 79]], 1.4, { r: 1, b: 0.3, z: 3.6 * s }))], M);
g.part('Alça de mira', [g.box(36, 48, 67, 71, 8.6, { r: 0.4 }), g.bar(circle(4.1, 40).subtract(circle(1.25, 28)), 40.6, 43.4, { y: 76.6, b: 0.4 }), g.box(40.6, 43.4, 70, 74, 4, { r: 0.4 })], M);
/* ---------- cano com anéis e quebra-chamas ---------- */
g.part('Cano', g.barrel([[-1, 10.4], [60, 10.4], [62, 9], [300, 8.4], [384, 8.2], ...Array.from({ length: 12 }, (_, i) => [[385.4 + i * 4.4, 7.2], [386 + i * 4.4, 8.9], [388 + i * 4.4, 8.9], [388.6 + i * 4.4, 7.2]]).flat(), [439, 7.2], [439.4, 9.8], [447, 9.8], [447.4, 7]], 5.56), aco);
g.birdcage(446, { r: 10.6, len: 42, bore: 5.6, look: M });
/* ---------- bipé dobrado ao longo da alça ---------- */
const perna = (s) => join([g.plate([[81.2, 30.1], [273.5, 28.7], [331.9, 29.1], [339, 27], [339, 20.6], [331.9, 18.4], [287.7, 20.2], [81.2, 23]], 4.6, { r: 2, b: 1.2, seg: 3, z: 20.6 * s }), g.plate([[58.4, 39.9], [69.8, 42.1], [80.5, 37.2], [83.3, 28.7], [83.3, 20.1], [79.8, 8.7], [71.2, 7.2], [59.8, 14.3], [62.7, 25.7]], 8, { r: 2.4, b: 2, seg: 3, z: 21.4 * s }), g.pin(...[[335.4, 24.2]][0], 7.4, 6.4, { b: 1.2 }).move(0, 0, 20.6 * s), g.plate([[277.7, 30.8], [327.6, 31.2], [330.4, 17], [277.7, 19.5]], 6.4, { r: 3, b: 1.6, seg: 3, z: 20.6 * s })]);
g.part('Perna direita', perna(1), L);
g.part('Perna esquerda', perna(-1), L);
g.part('Eixo do bipé', pino(...[[335.4, 24.2]][0], 3.4, 50, { b: 0.8 }), aco);
/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -29, -20, 0, ['Carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -20, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', ...[[198, 22.4]][0], 0, ['Alavanca de armar']);
g.joint('eixo_gatilho', ...[[156.7, -40.6]][0], 0, ['Gatilho']);
g.joint('eixo_seletor', ...[[168.1, -44.7]][0], 0, ['Seletor']);
g.joint('eixo_retem', ...[[-65.5, -60.7]][0], 0, ['Retém do carregador']);
g.joint('eixo_perna_direita', ...[[335.4, 24.2]][0], 20, ['Perna direita']);
g.joint('eixo_perna_esquerda', ...[[335.4, 24.2]][0], -20, ['Perna esquerda']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 489, 0);
g.socket('soquete_ejecao', -46, 2, 24);
g.socket('soquete_mira', 190, 86);
g.socket('soquete_mao_direita', ...[[95.4, -90.9]][0]);
g.socket('soquete_mao_esquerda', ...[[277.7, -26.8]][0]);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -26, x: -2 }, { y: -110, x: -8 }, { y: -240, x: -20, rz: 8 }, { y: -430, x: -46, rz: 18 }], seat: { y: -5 } },
  bolt: { joint: 'eixo_ferrolho', travel: 92, over: 2, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -92 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -13 } },
  latch: { joint: 'eixo_retem', press: { rz: 9 } },
  select: { joint: 'eixo_seletor', fire: { rz: 28 }, auto: { rz: -28 }, stops: [{ rz: 28 }, { rz: -28 }] },
  shell: { joint: 'eixo_capsula', at: { x: -46, y: 3, z: 18 }, speed: [-0.5, 1.4, 3.1] },
  rate: 950, auto: true, kick: 0.85, tilt: { rx: 30, rz: 10 },
});
const abre = (s) => [[0, { rz: 0, rx: 0 }], [0.45, { rz: 94, rx: 0 }], [0.6, { rz: 94, rx: -19 * s }], [1.8, { rz: 94, rx: -19 * s }], [1.95, { rz: 94, rx: 0 }], [2.4, { rz: 0, rx: 0 }]];
g.anim('Abrir o bipé', { cues: [[0.45, 'clique'], [0.6, 'clique'], [2.4, 'clique']] }, { eixo_perna_direita: abre(1), eixo_perna_esquerda: abre(-1) });
