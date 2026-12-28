// ARRAIA 5,56 (bullpup de casca lisa que ejeta pela frente, no estilo da F2000), 5,56×45 mm. 690 mm, cano de 400 mm, 30 tiros, luneta de 1,6× embutida. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Arraia', { finish: 'Anodizado', stock: 'Preto', stockColor: '#1f2124', wear: 0.25 });
const cor = param('cor', 'Preta', { options: ['Preta', 'Verde', 'Areia'], label: 'Cor do corpo' });
const pol = g.polymer({ Preta: '#1f2225', Verde: '#454c37', Areia: '#8d7b5f' }[cor], 0.46), pre = g.polymer('#17181a', 0.52), M = g.metal(undefined, 0.2), F = g.metal('Fosfatizado', 0.15), aco = g.steel('#83878a', 0.32), bor = g.rubber();
const pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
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
  g.both((s) => g.plate(smooth2([[96, 14], [210, 12], [268, 0], [262, -12], [226, -26], [110, -30], [92, -10]], 3, true), 3, { b: 0, z: 27 * s })));
g.part('Casca', casca.bevel({ width: 0.5, segments: 2, angle: 46 }), g.brand(g.grip(pol, 'stipple', [[12, -66], [58, -64], [66, -96], [62, -128], [20, -130], [14, -108], [22, -86]], { pitch: 1.4 }), 20, 18, -27, 60, { model: 'ARRAIA', cal: '5,56x45', serial: 'FB-26-019', fill: '#9a9da1' }));
g.part('Soleira', g.plate(smooth2([[-272, 34], [-284, 30], [-290, 0], [-291, -60], [-288, -96], [-278, -103], [-272, -98], [-276, -40]], 4, true), 52, { b: 9, seg: 6 }), bor);
/* ---------- capa da luneta, em corcova ---------- */
let capa = g.plate(smooth2([[-14, 42], [-4, 60], [14, 76], [34, 92], [58, 98], [150, 98], [178, 95], [204, 84], [228, 62], [240, 42]], 4, true), 45, { b: 11, seg: 7 });
capa = capa.subtract(g.turn([[-30, 17], [40, 15.4]], { y: 74, seg: 56 }), g.turn([[168, 14], [260, 19]], { y: 74, seg: 56 }), g.bar(rect(12, 10, 1), 20, 200, { y: 100 }), g.both((s) => g.plate(smooth2([[56, 60], [150, 60], [172, 72], [150, 86], [66, 86], [48, 72]], 3, true), 4, { b: 0, z: 22 * s })));
g.part('Capa da luneta', capa.bevel({ width: 0.5, segments: 2, angle: 46 }), pre);
g.part('Luneta', [g.turn([[2, 13.6], [4, 15], [40, 15], [44, 12.6], [160, 12.6], [166, 13.8], [206, 13.8], [208, 12.6]], { y: 74, seg: 64 }).subtract(g.turn([[-4, 12.4], [14, 11.6], [14.2, 0.02]], { y: 74, seg: 48 }), g.turn([[194, 0.02], [194.2, 11.6], [214, 12]], { y: 74, seg: 48 }))], M);
g.part('Lentes', [g.turn([[11, 0.02], [12, 11.7], [13.4, 11.7], [15, 0.02]], { y: 74, seg: 48 }), g.turn([[192.6, 0.02], [193, 11.7], [194.4, 11.7], [196.4, 0.02]], { y: 74, seg: 48 })], g.lens('#24364a'));
g.part('Miras de reserva', [g.box(30, 38, 95, 100, 9, { r: 1 }), g.both((s) => g.box(31, 37, 99, 103.4, 2.2, { z: 2.6 * s, r: 0.6 })), g.box(168, 174, 94, 98, 8, { r: 1 }), g.box(170, 172.4, 97, 103, 1.8, { r: 0.4 })], M);
g.part('Regulagens da luneta', [cylinder(6, 5, { segments: 36, bevel: 0.8 }).rotate(90, 0, 0).move(104, 74, 21.6), cylinder(6, 4.4, { segments: 36, bevel: 0.8 }).move(116, 98.6, 0)], M);
/* ---------- cano, regulador e quebra-chamas ---------- */
g.part('Cano', g.barrel([[-1, 11], [40, 11], [42, 10], [300, 9], [352, 8.4], [353, 6.4], [368, 6.4]], 5.56), aco);
g.part('Regulador de gases', [g.turn([[292, 6], [294, 7], [310, 7], [312, 5.6]], { y: 16, seg: 40 }), g.box(302, 309, 6, 22, 9, { r: 1.6 }), g.turn([[298, 12.4], [300, 13.4], [306, 13.4], [308, 12]], { bore: 9, seg: 56 })], F);
g.birdcage(352, { r: 11, len: 48, bore: 5.8, look: F });
/* ---------- tubo e tampa da ejeção dianteira ---------- */
g.part('Tubo de ejeção', g.bar(rect(15, 17, 4).subtract(rect(12.6, 14.6, 3)), 120, 296, { y: 15.4, z: 20.4 }), M);
g.part('Tampa da ejeção', g.plate([[234, 6], [294, 6], [292, 20], [284, 25], [234, 25]], 3, { r: 3, b: 0.9, z: 30 }), pre);
/* ---------- alavanca de armar, do lado esquerdo ---------- */
g.part('Trilho da alavanca', g.box(96, 250, 25, 33, 3, { z: -26, r: 1.2 }).subtract(g.box(100, 246, 27, 31, 10, { z: -28, r: 1.4 })), M);
g.part('Alavanca de armar', [g.box(222, 244, 24.6, 33.4, 7, { z: -29.4, r: 2 }), g.plate([[224, 24], [242, 24], [246, 29], [242, 34], [224, 34]], 9, { r: 2.4, b: 2.4, seg: 3, z: -36 })], M);
/* ---------- ferrolho ---------- */
g.part('Ferrolho', [g.box(-116, -3, -9, 12, 22, { r: 3 }), g.turn([[-34, 6.4], [-4, 7], [-1, 7]], { seg: 32 })], aco);
/* ---------- gatilho, seletor de disco e retém ---------- */
g.part('Gatilho', g.trigger(96, -44, { h: 30, w: 8, curve: 5.4, d: 6.6 }), pre);
g.part('Seletor', [cylinder(10, 5, { segments: 44, bevel: 1.2 }).move(112, -50.6, 0), g.box(103, 121, -56.6, -52, 4.4, { r: 1.4 })], M);
g.part('Retém do carregador', g.plate([[-22, -56], [-12, -54], [-8, -60], [-12, -70], [-18, -70]], 24, { r: 2, b: 2, seg: 3 }), M);
/* ---------- carregador de aço ---------- */
const c = g.mag({ x: -60, y: -18, len: 184, d: 62.4, w: 23, lean: 3, straight: 88, radius: 440, r: 3, steps: 26, foot: [5, 1.6], lines: [-19, 0, 19].map((u) => ({ p: Array.from({ length: 10 }, (_, i) => [lerp(56, 172, i / 9), u]), w: 5, h: 0.9 })) });
g.part('Carregador', [c.body, c.foot, g.both((s) => g.plate([[-90, -7], [-64, -7], [-56, -10], [-54, -19], [-90, -19]], 1.6, { b: 0.4, z: 9.6 * s }))], F);
const bal = { r: 4.8, len: 44.7, bullet: 2.85, tip: 12.7 };
const r1 = g.round(-89, -11.4, -3, bal), r2 = g.round(-88.8, -19, 3.4, bal);
g.part('Estojos no carregador', [r1.shell, r2.shell], g.brass());
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
g.part('Pinos', [pino(-34, 24, 4.4, 53, { b: 1, hole: 1.8 }), pino(-140, -40, 4.4, 53, { b: 1, hole: 1.8 }), pino(56, -46, 3, 40)], M);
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
