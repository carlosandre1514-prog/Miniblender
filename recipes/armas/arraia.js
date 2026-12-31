// ARRAIA 5,56 (bullpup de casca lisa que ejeta pela frente, no estilo da F2000), 5,56×45 mm. 690 mm, cano de 400 mm, 30 tiros, luneta de 1,6× embutida. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Arraia', { finish: 'Anodizado', stock: 'Preto', stockColor: '#2b2d31', wear: 0.25 });
const cor = param('cor', 'Preta', { options: ['Preta', 'Verde', 'Areia'], label: 'Cor do corpo' });
const pol = g.polymer({ Preta: '#2d3034', Verde: '#454c37', Areia: '#8d7b5f' }[cor], 0.46), pre = g.polymer('#232528', 0.5), M = g.metal(undefined, 0.2), F = g.metal('Fosfatizado', 0.15), aco = g.steel('#83878a', 0.32), bor = g.rubber();
const O = g.metal('Oxidado', 0.26), DOIS = [1, -1], pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
// pintas da arraia: covas redondas que diminuem; asa: nervuras curvas que se abrem no guarda-mão
const pinta = (x, y, r) => g.both((s) => extrudeShape(circle(r, 32), 3, { bevel: 0.7 }).move(x, y, 27.4 * s)), asa = (i, s) => g.bead([[122 + i * 5, 3 - i * 8.2], [164 + i * 7, 3.4 - i * 8.6], [218 + i * 3, -2 - i * 8.4], [264 - i * 7, -11 - i * 6.6]], 28.8 * s, { w: 4.6, h: 1.7, smooth: 6 });
/* ---------- casca: coronha, poço, punho e guarda numa curva só ---------- */
const lado = smooth2([[-280, 27], [-262, 36], [-180, 41], [-80, 44], [20, 46], [120, 46], [214, 43], [262, 34], [292, 20], [300, 4], [296, -12], [276, -28], [236, -42], [196, -48], [176, -54], [60, -52], [10, -54], [-16, -60], [-100, -62], [-124, -58], [-150, -62], [-196, -80], [-240, -96], [-274, -100], [-284, -92]], 4, true);
let casca = g.plate(lado, 54, { b: 13, seg: 8 }).union(
  // punho e a guarda que desce do guarda-mão
  g.plate(smooth2([[-6, -40], [66, -40], [62, -62], [72, -90], [66, -106], [74, -122], [92, -130], [84, -138], [52, -142], [24, -138], [10, -126], [8, -108], [16, -84], [6, -62]], 4, true), 36, { b: 12, seg: 7 }),
  g.plate(smooth2([[204, -38], [208, -52], [176, -84], [128, -124], [104, -138], [70, -142], [64, -132], [92, -122], [118, -104], [160, -66], [172, -48], [174, -38]], 3, true), 30, { b: 8, seg: 6 }));
casca = casca.subtract(g.bar(rect(28, 36, 5), -226, 60, { y: 2 }), g.bar(circle(13, 48), 40, 320), g.plate([[-94, -30], [-27, -30], [-24, -90], [-91, -90]], 26, { r: 2, b: 0 }),
  // canal por onde a cápsula corre até a frente, do lado direito
  g.box(226, 330, 6, 25, 18, { z: 23, r: 4 }),
  // guelras: três cortes compridos de cada lado, desenho nosso
  g.both((s) => join([0, 1, 2].map((i) => g.plate(smooth2([[-228 + i * 20, 18], [-218 + i * 20, 20], [-206 + i * 20, -8], [-214 + i * 20, -42], [-224 + i * 20, -44], [-214 + i * 20, -10]], 3, true), 6, { b: 0, z: 27 * s })))),
  // vinco da emenda, pintas em duas fileiras e o rasgo da porta de inspeção
  ...Array.from({ length: 9 }, (_, i) => pinta(-136 + i * 15.4, 22 - i * 0.5, 4 - i * 0.28)), ...Array.from({ length: 8 }, (_, i) => pinta(-128 + i * 15.4, 9 - i * 0.6, 3.2 - i * 0.26)), g.both((s) => g.plate(smooth2([[-262, -2], [-150, -14], [-60, -16], [40, -14], [94, -16], [94, -18.4], [40, -16.4], [-60, -18.4], [-150, -16.4], [-262, -4.4]], 3, true), 2, { b: 0, z: 27.2 * s })), g.box(-112, -22, 41.4, 60, 31, { r: 2 }));
g.part('Casca', casca.bevel({ width: 0.5, segments: 2, angle: 46 }), g.brand(g.grip(pol, 'stipple', [[12, -66], [58, -64], [66, -96], [62, -128], [20, -130], [14, -108], [22, -86]], { pitch: 1.4 }), 34, 6, -27, 58, { model: 'ARRAIA', cal: '5,56x45', serial: 'FB-26-019', fill: '#9a9da1' }));
// guarda-mão destacável, com as asas em relevo e o trilho curto embaixo
let gm = g.plate(smooth2([[100, 12], [150, 13], [214, 11], [264, 3], [287, -3], [285, -14], [266, -28], [236, -40], [196, -46], [176, -52], [112, -52], [98, -44], [104, -20]], 4, true), 58, { b: 14, seg: 9 });
gm = gm.subtract(g.bar(circle(13.4, 48), 40, 320), g.box(226, 330, 6, 25, 18, { z: 23, r: 4 }), g.box(118, 180, -62, -46, 40, { r: 3 })).union(...[0, 1, 2, 3, 4].flatMap((i) => DOIS.map((s) => asa(i, s))));
g.part('Guarda-mão', gm.bevel({ width: 0.5, segments: 2, angle: 48 }), pol);
g.part('Ferragens do guarda-mão', [g.fix([[110, -40, 3, 'torx'], [280, -8, 2.6, 'torx', 40]], 54), g.lever(114, -4, 28.4, { len: 13, ang: 262, w: 8, r: 4.6, t: 2.4, ribs: 3 }), g.lever(114, -4, -28.4, { len: 13, ang: 262, w: 8, r: 4.6, t: 2.4, ribs: 3 }), g.rail(184, 232, -47, { side: 'down', base: 6 }), g.loop(262, -31, { w: 28, h: 12, r: 1.7, ang: 24 })], M);
g.part('Porta de inspeção', [g.plate([[-111, 41], [-23, 42.6], [-23, 46.6], [-28, 48.4], [-106, 46.8], [-111, 44.4]], 30, { r: 1.2, b: 1.6, seg: 3 }).subtract(...Array.from({ length: 9 }, (_, i) => g.box(-92 + i * 7, -89 + i * 7, 46.8, 52, 22, { r: 0.8 }))), g.turn([[-14, 2.4], [14, 2.4]], { seg: 20 }).rotate(0, 90, 0).move(-112, 43.4, 0), g.box(-34, -26, 47, 50.4, 12, { r: 1 })], pre);
g.part('Apoio de rosto', [g.plate(smooth2([[-250, 35.4], [-186, 39.6], [-122, 41.6], [-122, 44.6], [-186, 43], [-252, 38.6]], 3, true), 34, { b: 1.4, seg: 4 }).subtract(...Array.from({ length: 13 }, (_, i) => g.box(-240 + i * 8.6, -237 + i * 8.6, 38.6 + Math.min(5, i * 0.5), 50, 25, { r: 0.9 })))], bor);
g.part('Soleira', g.plate(smooth2([[-272, 34], [-284, 30], [-290, 0], [-291, -60], [-288, -96], [-278, -103], [-272, -98], [-276, -40]], 4, true), 52, { b: 9, seg: 6 }).subtract(...Array.from({ length: 13 }, (_, i) => g.box(-300, -287.6 - (i > 2 ? 0.8 : 0), 18 - i * 8.4, 21 - i * 8.4, 60))), bor);
g.part('Ferragens da coronha', [g.fix([[-264, 24, 2.8, 'torx'], [-262, -88, 2.8, 'torx', 40], [-196, -52, 3.6, 'furo']], 53), g.loop(-236, -93, { w: 28, h: 12, r: 1.7, ang: -20 })], M);
/* ---------- capa da luneta, em corcova ---------- */
let capa = g.plate(smooth2([[-14, 42], [-4, 60], [14, 76], [34, 92], [58, 98], [150, 98], [178, 95], [204, 84], [228, 62], [240, 42]], 4, true), 45, { b: 11, seg: 7 });
capa = capa.subtract(g.turn([[-30, 17], [40, 15.4]], { y: 74, seg: 56 }), g.turn([[168, 14], [260, 19]], { y: 74, seg: 56 }), g.bar(rect(12, 10, 1), 20, 200, { y: 100 }), g.both((s) => g.plate(smooth2([[56, 60], [150, 60], [172, 72], [150, 86], [66, 86], [48, 72]], 3, true), 4, { b: 0, z: 22 * s })));
capa = capa.subtract(g.both((s) => join([0, 1, 2, 3].map((i) => g.plate([[70 + i * 20, 66], [80 + i * 20, 66], [86 + i * 20, 80], [76 + i * 20, 80]], 4, { r: 2, b: 0, z: 20.4 * s })))), g.box(60, 164, 95.6, 110, 20, { r: 1.4 }));
g.part('Capa da luneta', capa.bevel({ width: 0.5, segments: 2, angle: 46 }), g.mark(pre, '1,6×', 190, 58, 21.6, 14, { font: 'sans', fill: '#d8d8d2' }));
g.part('Ferragens da capa', [g.fix([[18, 52, 3, 'torx'], [214, 52, 3, 'torx', 40], [118, 52, 2.6, 'mola']], 42), g.box(-20, -10, 44, 56, 26, { r: 2.4 }).subtract(...[0, 1, 2, 3].map((i) => g.box(-24, -17.6, 45.6 + i * 2.6, 46.8 + i * 2.6, 40)))], M);
g.part('Trilho da capa', g.rail(66, 158, 93.4, { base: 3 }), g.metal('Anodizado', 0.25));
g.part('Luneta', [g.turn([[2, 13.6], [4, 15], [40, 15], [44, 12.6], [160, 12.6], [166, 13.8], [206, 13.8], [208, 12.6]], { y: 74, seg: 64 }).subtract(g.turn([[-4, 12.4], [14, 11.6], [14.2, 0.02]], { y: 74, seg: 48 }), g.turn([[194, 0.02], [194.2, 11.6], [214, 12]], { y: 74, seg: 48 }))], M);
g.part('Lentes', [g.turn([[11, 0.02], [12, 11.7], [13.4, 11.7], [15, 0.02]], { y: 74, seg: 48 }), g.turn([[192.6, 0.02], [193, 11.7], [194.4, 11.7], [196.4, 0.02]], { y: 74, seg: 48 })], g.lens('#24364a'));
g.part('Miras de reserva', [g.box(30, 42, 88, 100, 10, { r: 1 }), g.both((s) => g.box(32, 40, 99, 107, 3, { z: 3.4 * s, r: 1 })), g.fix([[36, 95, 1.8, 'pino']], 10), g.box(166, 178, 88, 99, 10, { r: 1 }), g.box(170.4, 173, 98, 107, 1.8, { r: 0.5 }), g.both((s) => g.box(167, 177, 97, 104, 1.8, { z: 4.4 * s, r: 0.8 }))], M);
g.part('Regulagens da luneta', [g.knob(156, 74, 19, 6.6, 7, { slot: true, turn: 25 }), g.knob(156, 74, -19, 6.6, 7, { slot: true, turn: 70 }), g.both((s) => g.turn([[0, 8.4], [1.6, 8.4], [2.2, 7.6]], { seg: 40 }).rotate(0, -90 * s, 0).move(156, 74, 18.2 * s))], M);
g.part('Aros da luneta', [g.turn([[0.6, 13.6], [1.4, 16], [6, 16.4], [6.8, 15]], { y: 74, bore: 12.2, seg: 64 }), ...[10, 15, 20].map((x) => g.turn([[x, 14.6], [x + 0.6, 15.8], [x + 2.8, 15.8], [x + 3.4, 14.6]], { y: 74, bore: 14, seg: 64 }))], g.lathed(M));
/* ---------- cano, regulador e quebra-chamas ---------- */
g.part('Cano', g.barrel([[-1, 11], [40, 11], [42, 10], [300, 9], [352, 8.4], [353, 6.4], [368, 6.4]], 5.56), g.soot(g.heat(g.lathed(O), 296, 350, 0.45), 362, 46, 0.6));
g.part('Anéis do cano', [g.turn([[316, 9.8], [317, 11.2], [323, 11.2], [324, 9.8]], { bore: 8.6, seg: 56 }), ...[0, 1, 2].map((i) => g.turn([[330 + i * 6, 9.2], [330.8 + i * 6, 10], [333.4 + i * 6, 10], [334.2 + i * 6, 9.2]], { bore: 8.2, seg: 48 }))], O);
g.part('Regulador de gases', [g.turn([[292, 6], [294, 7], [310, 7], [312, 5.6]], { y: 16, seg: 40 }), g.box(302, 309, 6, 22, 9, { r: 1.6 }), g.turn([[298, 12.4], [300, 13.4], [306, 13.4], [308, 12]], { bore: 9, seg: 56 }), g.fix([[303, 8, 2, 'mola']], 26)], g.soot(F, 310, 30, 0.45));
g.part('Botão do regulador', [g.knob(0, 0, 0, 7.4, 6, { n: 16, slot: true }).rotate(0, 90, 0).move(309, 16, 0)], g.soot(g.mark(aco, 'I II', 312, 23.8, 0.1, 5, { depth: 6 }), 316, 20, 0.5));
g.birdcage(352, { r: 11, len: 48, bore: 5.8, look: g.soot(F, 400, 34, 0.7) });
/* ---------- tubo e tampa da ejeção dianteira ---------- */
g.part('Tubo de ejeção', g.bar(rect(15, 17, 4).subtract(rect(12.6, 14.6, 3)), 120, 296, { y: 15.4, z: 18.6 }), M);
g.part('Tampa da ejeção', g.plate([[234, 6], [294, 6], [292, 20], [284, 25], [234, 25]], 3, { r: 3, b: 0.9, z: 28.4 }).subtract(...[0, 1, 2, 3].map((i) => g.box(270 + i * 4.4, 272.2 + i * 4.4, 8, 18, 2, { z: 30.4, r: 0.6 }))), pre);
g.part('Dobradiça da tampa', [g.turn([[-10, 2], [8, 2]], { seg: 18 }).rotate(0, 0, 90).move(233, 16, 28), g.spring(236, 246, 25, 1.8, 0.45, 6, 27)], aco);
/* ---------- alavanca de armar, do lado esquerdo ---------- */
g.part('Trilho da alavanca', g.box(96, 250, 25, 33, 3, { z: -26, r: 1.2 }).subtract(g.box(100, 246, 27, 31, 10, { z: -28, r: 1.4 })), M);
g.part('Alavanca de armar', [g.box(222, 244, 24.6, 33.4, 7, { z: -29.4, r: 2 }), g.plate([[224, 24], [242, 24], [246, 29], [242, 34], [224, 34]], 9, { r: 2.4, b: 2.4, seg: 3, z: -36 }).subtract(...[0, 1, 2, 3].map((i) => g.box(225.6 + i * 4, 227.4 + i * 4, 22, 36, 2, { z: -40.4 })))], M);
/* ---------- ferrolho ---------- */
g.part('Ferrolho', [g.box(-116, -3, -9, 12, 22, { r: 3 }), g.turn([[-34, 6.4], [-4, 7], [-1, 7]], { seg: 32 }), g.box(-30, -2, 2, 6.4, 3, { z: 6.6, r: 0.8 })], g.soot(aco, -4, 40, 0.4));
g.part('Mola recuperadora', g.spring(-222, -118, 4, 7, 1.1, 18), aco);
/* ---------- gatilho, seletor de disco e retém ---------- */
g.part('Gatilho', g.trigger(96, -44, { h: 30, w: 8, curve: 5.4, d: 6.6 }), pre);
g.part('Seletor', [cylinder(10, 5, { segments: 44, bevel: 1.2 }).move(112, -50.6, 0), g.box(103, 121, -56.6, -52, 4.4, { r: 1.4 }), extrudeShape(gearShape({ teeth: 24, radius: 10.6, depth: 0.6 }), 2.4, { axis: 'y', bevel: 0.4 }).move(112, -52.6, 0)], M);
g.part('Retém do carregador', g.plate([[-22, -56], [-12, -54], [-8, -60], [-12, -70], [-18, -70]], 24, { r: 2, b: 2, seg: 3 }).subtract(...[0, 1, 2, 3].map((i) => g.both((s) => g.box(-24, -5, -68.4 + i * 3, -67 + i * 3, 2.4, { z: 12.4 * s })))), M);
g.part('Vedação do poço', g.plate([[-98, -56], [-22, -54], [-22, -63], [-96, -65]], 32, { r: 3, b: 2, seg: 4 }).subtract(g.plate([[-94, -30], [-27, -30], [-24, -90], [-91, -90]], 26, { r: 2, b: 0 })), bor);
/* ---------- carregador de aço ---------- */
const c = g.mag({ x: -60, y: -18, len: 184, d: 62.4, w: 23, lean: 3, straight: 88, radius: 440, r: 3, steps: 26, foot: [5, 1.6], lines: [-19, 0, 19].map((u) => ({ p: Array.from({ length: 10 }, (_, i) => [lerp(56, 172, i / 9), u]), w: 5, h: 0.9 })) });
g.part('Carregador', [c.body, c.foot, g.both((s) => g.plate([[-90, -7], [-64, -7], [-56, -10], [-54, -19], [-90, -19]], 1.6, { b: 0.4, z: 9.6 * s }))], g.mark(g.brand(F, ...c.at(150, 0).slice(0, 2), -11.8, 14, { look: 'emblema' }), '30', ...c.at(164, 0).slice(0, 2), 11.8, 9, { font: 'sans', fill: '#b1b2ae' }));
const bal = { r: 4.8, len: 44.7, bullet: 2.85, tip: 12.7 };
const r1 = g.round(-89, -11.4, -3, bal), r2 = g.round(-88.8, -19, 3.4, bal);
g.part('Estojos no carregador', [r1.shell, r2.shell], g.brass());
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
g.part('Pinos', [g.fix([[6, 30, 4.4, 'trava'], [-140, -40, 4.4, 'trava'], [-8, -30, 2.4, 'mola'], [70, 28, 2.4, 'mola']], 53), g.fix([[56, -48, 2.8, 'pino'], [40, -132, 2.6, 'torx']], 34)], M);
/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -60, -18, 0, ['Carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -20, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', 233, 29, -28, ['Alavanca de armar']);
g.joint('eixo_gatilho', 96, -42, 0, ['Gatilho']);
g.joint('eixo_seletor', 112, -51, 0, ['Seletor']);
g.joint('eixo_retem', -16, -58, 0, ['Retém do carregador']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.joint('eixo_tampa', 234, 24, 30, ['Tampa da ejeção']);
g.socket('soquete_boca', 401, 0);
g.socket('soquete_ejecao', 300, 15, 24);
g.socket('soquete_mira', 100, 104);
g.socket('soquete_mao_direita', 40, -96);
g.socket('soquete_mao_esquerda', 240, -30);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -28 }, { y: -110, x: -4 }, { y: -240, x: -14, rz: 6 }, { y: -430, x: -34, rz: 16 }], seat: { y: -5 } },
  bolt: { joint: 'eixo_ferrolho', travel: 94, over: 2, lock: true, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -92 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -14 } },
  latch: { joint: 'eixo_retem', press: { rz: 9 } },
  select: { joint: 'eixo_seletor', fire: { ry: 35 }, auto: { ry: 70 }, stops: [{ ry: 35 }, { ry: 70 }] },
  shell: { joint: 'eixo_capsula', at: { x: 296, y: 15, z: 22 }, speed: [1.3, 0.9, 1.2] },
  rate: 850, auto: true, kick: 0.65, tilt: { rx: 30, rz: 9 },
});
g.anim('Abrir a tampa da ejeção', { cues: [[0.3, 'clique'], [1.5, 'clique']] }, { eixo_tampa: [[0, { ry: 0 }], [0.3, { ry: -38 }], [1.1, { ry: -38 }], [1.5, { ry: 0 }]] });
// clarão, bala, cápsula e sons de manuseio; o disparo usa o cano e a cadência desta arma
kitArma('m4a1');
som('Disparo', { modelo: 'm4a1', cano: 400, cadencia: 850, quando: ['tiro'] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Apoio de rosto': 0.1, 'Vedação do poço': -0.1 });
