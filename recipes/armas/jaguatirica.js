// JAGUATIRICA 5,56 (carabina curta de caixa de aço, no estilo da SG 553), 5,56×45 mm. 730 mm aberta e 504 mm dobrada, cano de 227 mm, 30 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Jaguatirica', { finish: 'Fosfatizado', stock: 'Preto', stockColor: '#1d1f22', wear: 0.3 });
const cor = param('cor', 'Preta', { options: ['Preta', 'Verde', 'Areia'], label: 'Cor do polímero' });
const pol = g.polymer({ Preta: '#1d1f22', Verde: '#3f4835', Areia: '#8a785c' }[cor]), M = g.metal(undefined, 0.25), L = g.metal('Anodizado', 0.15), aco = g.steel('#83878a', 0.32), bor = g.rubber();
const pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
/* ---------- caixa superior de aço, com o topo chanfrado ---------- */
const sec = shape([[-17, -15], [-17, 15], [-11.5, 30], [-9, 32.6], [9, 32.6], [11.5, 30], [17, 15], [17, -15]]).round(1.2);
let sup = g.bar(sec, -262, 30, { b: 1.4 }).subtract(g.plate([[-280, 60], [-280, 18], [-262, 18], [-214, 33], [-214, 60]], 60, { b: 0 }), g.bar(rect(26, 40, 2), -256, 60, { y: -8 }), g.bar(circle(11.4, 48), 0, 60),
  g.box(-80, -4, -3, 15, 16, { z: 17, r: 2 }), g.box(-128, -8, 3.4, 11, 16, { z: 17, r: 2 }), g.both((s) => g.plate([[-236, -9], [-104, -9], [-100, -5], [-104, -1], [-236, -1]], 2, { r: 3, b: 0, z: 17.2 * s })));
sup = sup.union(g.plate([[-88, 16], [-98, 16], [-108, 9], [-108, 1], [-98, -5], [-88, -5]], 5, { r: 1.6, b: 1.6, seg: 3, z: 18.4 }));
g.part('Caixa superior', sup.bevel({ width: 0.4, segments: 2, angle: 42 }), g.brand(M, -178, 7, -17, 56, { model: 'JAGUATIRICA', cal: '5,56x45', serial: 'FB-26-017', fill: '#b1b2ae' }));
g.part('Trilho superior', g.rail(-208, 26, 32.8, { base: 3 }), L);
/* ---------- caixa inferior de alumínio ---------- */
let inf = g.plate([[-262, -13], [30, -13], [30, -31], [18, -47], [-14, -49], [-86, -53], [-92, -47], [-196, -47], [-212, -42], [-262, -29]], 32, { r: 2, b: 3, seg: 4 }).union(g.plate([[22, -24], [14, -51], [-84, -57], [-86, -24]], 35, { r: 3, b: 3, seg: 4 }));
inf = inf.subtract(g.plate([[-78, 0], [-13, 0], [-6, -80], [-72, -80]], 26, { r: 1.4, b: 0 }), g.box(-250, -90, -36, -8, 22), g.both((s) => join([0, 1, 2].map((i) => g.plate([[-66 + i * 24, -30], [-52 + i * 24, -29], [-50 + i * 24, -46], [-64 + i * 24, -47.4]], 2, { r: 2.4, b: 0, z: 17.6 * s })))));
g.part('Caixa inferior', inf.bevel({ width: 0.4, segments: 2, angle: 44 }), L);
g.part('Pinos', [pino(-252, -20, 4.4, 34.6, { b: 1, hole: 1.8 }), pino(12, -22, 4.4, 37, { b: 1, hole: 1.8 }), pino(-140, -32, 2, 33), pino(-118, -26, 2, 33)], aco);
/* ---------- guarda-mão ventilado com trilho embaixo ---------- */
let gm = g.plate([[30, -30], [30, 26], [40, 31], [170, 29], [186, 21], [188, -20], [176, -31], [44, -34]], 47, { r: 3, b: 8, seg: 6 });
gm = gm.subtract(g.bar(circle(15, 48), 20, 200), g.bar(circle(11, 40), 20, 200, { y: 18 }), g.both((s) => join([0, 1, 2, 3].map((i) => g.plate([[50 + i * 30, 4], [66 + i * 30, 4], [72 + i * 30, 13], [56 + i * 30, 13]], 18, { r: 3.6, b: 0, z: 22 * s })))), g.both((s) => join([0, 1, 2, 3].map((i) => g.plate([[56 + i * 30, -8], [72 + i * 30, -8], [66 + i * 30, -17], [50 + i * 30, -17]], 18, { r: 3.6, b: 0, z: 22 * s })))));
g.part('Guarda-mão', gm.bevel({ width: 0.5, segments: 2, angle: 46 }), pol);
g.part('Trilho inferior', g.rail(64, 176, -32, { side: 'down', base: 3 }), L);
g.part('Defletor de calor', g.bar(circle(14.8, 48).subtract(circle(13.4, 48)), 34, 184), M);
/* ---------- cano, gases e massa de mira ---------- */
g.part('Cano', g.barrel([[-1, 11], [30, 11], [32, 9.6], [190, 9], [206, 9], [207, 8.4], [208, 6.4], [222, 6.4]], 5.56), aco);
g.part('Bloco de gases', [g.turn([[186, 11], [188, 12.4], [204, 12.4], [206, 11]], { bore: 8.6, seg: 56 }), g.bar(circle(8.4, 40), 30, 204, { y: 18 }), g.turn([[204, 8.4], [205, 9.6], [214, 9.6], [216, 8]], { y: 18, seg: 40 }), g.box(190, 203, 4, 34, 11, { r: 2 })], M);
g.part('Massa de mira', [g.plate([[188, 32], [205, 32], [203, 48], [190, 48]], 15, { r: 1.6, b: 2, seg: 3 }), g.bar(circle(8.6, 48).subtract(circle(6, 40)), 190, 203, { y: 53, b: 0.8 }), g.turn([[0, 1.3], [7, 1]], { seg: 20 }).rotate(0, 0, 90).move(196.5, 46.4, 0)], M);
g.birdcage(207, { r: 11, len: 45, bore: 5.8, look: M });
/* ---------- alça de tambor ---------- */
g.part('Base da alça', [g.box(-236, -206, 25, 38, 21, { r: 2 }), g.plate([[-240, 22], [-206, 32], [-206, 38], [-236, 38], [-244, 30]], 17, { r: 1.4, b: 1.4, seg: 3 })], M);
g.part('Alça de mira', [cylinder(11.6, 17, { segments: 56, bevel: 1.6 }).subtract(cylinder(8.6, 30, { segments: 40 }), ...[0, 90].map((a) => cylinder(1.7, 40, { segments: 20 }).rotate(0, 0, 90).rotate(0, a, 0).move(0, 3.6, 0))).move(-221, 48, 0), cylinder(3.4, 15, { segments: 28, bevel: 0.6 }).move(-221, 45, 0)], M);
/* ---------- punho e guarda-mato ---------- */
g.part('Punho', g.plate(smooth2([[-190, -44], [-126, -44], [-130, -56], [-140, -78], [-156, -106], [-170, -134], [-178, -139], [-204, -129], [-226, -118], [-228, -110], [-212, -84], [-196, -60]], 3, true), 31, { b: 9, seg: 7 }), g.grip(pol, 'bars', [[-184, -58], [-142, -64], [-174, -128], [-216, -112]], { pitch: 6, depth: 1, angle: -20 }));
g.part('Guarda-mato', g.strip([[-88, -52], [-90, -72], [-98, -80], [-112, -82], [-150, -81], [-160, -76], [-163, -62]], 2.8, 14, { smooth: 5, b: 0.9 }), M);
g.part('Gatilho', g.trigger(-124, -44, { h: 27, w: 7, curve: 5.2, d: 6 }), aco);
const alav = g.plate([[-184, -30], [-178, -24], [-158, -25], [-154, -28.6], [-158, -32], [-178, -35.4]], 3.6, { r: 1.8, b: 1.1, seg: 3 });
g.part('Seletor', [pino(-179, -30, 5, 33.6, { b: 0.8 }), alav.move(0, 0, 18), alav.move(0, 0, -18)], M);
g.part('Retém do carregador', g.plate([[-84, -50], [-92, -48], [-98, -54], [-95, -68], [-88, -69], [-86, -58]], 18, { r: 2, b: 2, seg: 3 }), M);
/* ---------- ferrolho com punho de borracha ---------- */
g.part('Ferrolho', [g.box(-122, -3, -9, 14, 22, { r: 3 }).subtract(g.box(-34, 4, -10, 6, 12, { z: 10 })), g.turn([[-34, 6.4], [-4, 7], [-1, 7]], { seg: 32 }), g.bar(circle(6, 32), -120, 40, { y: 18 }), g.pin(-20, 7.2, 3.6, 18, { b: 0.6 }).move(0, 0, 19)], aco);
g.part('Punho do ferrolho', g.pin(-20, 7.2, 6.4, 13, { b: 2.4 }).move(0, 0, 32), bor);
/* ---------- carregador fumê, com a curva puxada para a frente ---------- */
const c = g.mag({ x: -45, y: -16, len: 188, d: 63, w: 25, lean: 6, straight: 40, radius: 400, r: 4, steps: 30, foot: [6, 2.4], lines: [...[-22, 22].map((u) => ({ p: Array.from({ length: 12 }, (_, i) => [lerp(48, 172, i / 11), u]), w: 4.6, h: 1 })), ...[66, 108, 150].map((q) => ({ p: [[q, -12], [q + 9, 0], [q, 12]], w: 5, h: 0.9 }))] });
g.part('Carregador', [c.body, g.both((s) => g.plate([[-76, -6], [-50, -6], [-42, -9], [-40, -17], [-76, -17]], 1.6, { b: 0.4, z: 10 * s }))], g.smoked('#4f4433', 0.5));
const fd = c.at(172, 0);
g.part('Base do carregador', [c.foot, g.box(-22, 22, -3, 3, 19, { r: 2 }).rotate(0, 0, 25).move(fd[0], fd[1], 0)], pol);
const bal = { r: 4.8, len: 44.7, bullet: 2.85, tip: 12.7 };
const fila = Array.from({ length: 10 }, (_, i) => { const p = c.at(7 + i * 15.4, -29, i % 2 ? 4.6 : -4.6); return g.round(p[0], p[1], p[2], bal); });
g.part('Estojos no carregador', fila.map((r) => r.shell), g.brass());
g.part('Balas no carregador', fila.map((r) => r.bullet), g.copper());
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
/* ---------- coronha vazada que dobra para a direita ---------- */
let cor0 = g.plate([[-270, 17], [-462, 10], [-474, 4], [-477, -100], [-470, -112], [-456, -112], [-436, -94], [-336, -38], [-300, -26], [-270, -26]], 26, { r: 4, b: 6, seg: 5 });
cor0 = cor0.subtract(g.plate([[-322, -4], [-452, -9], [-454, -84], [-444, -82], [-344, -26], [-324, -18]], 60, { r: 6, b: 0 }), g.both((s) => g.plate([[-292, 6], [-440, 1], [-440, -2], [-292, 2]], 3, { r: 1.2, b: 0, z: 13 * s })));
g.part('Coronha', cor0.bevel({ width: 0.5, segments: 2, angle: 46 }), pol);
g.part('Soleira', g.plate([[-470, 11], [-479, 6], [-483, -40], [-482, -104], [-476, -115], [-466, -114], [-470, -40]], 32, { r: 2.4, b: 5, seg: 4 }), bor);
g.part('Dobradiça', [...[8, -14].map((y) => cylinder(6.4, 17, { segments: 36, bevel: 1 }).move(-266, y, 17)), g.plate([[-276, 17], [-260, 17], [-260, -28], [-276, -28]], 27, { r: 1.4, b: 2, seg: 3 })], M);
/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -45, -16, 0, ['Carregador', 'Base do carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -20, 0, 0, ['Ferrolho', 'Punho do ferrolho']);
g.joint('eixo_gatilho', -124, -42, 0, ['Gatilho']);
g.joint('eixo_seletor', -179, -30, 0, ['Seletor']);
g.joint('eixo_retem', -88, -50, 0, ['Retém do carregador']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.joint('eixo_coronha', -266, 0, 17, ['Coronha', 'Soleira']);
g.socket('soquete_boca', 252, 0);
g.socket('soquete_ejecao', -42, 6, 20);
g.socket('soquete_mira', -90, 43);
g.socket('soquete_mao_direita', -176, -92);
g.socket('soquete_mao_esquerda', 110, -36);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -28 }, { y: -110, x: -4 }, { y: -240, x: -14, rz: 6 }, { y: -430, x: -34, rz: 16 }], seat: { y: -5 } },
  bolt: { joint: 'eixo_ferrolho', travel: 92, over: 2, lock: true, label: 'Puxar o ferrolho' },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -14 } },
  latch: { joint: 'eixo_retem', press: { rz: 9 } },
  select: { joint: 'eixo_seletor', fire: { rz: -30 }, auto: { rz: -60 }, stops: [{ rz: -30 }, { rz: -60 }] },
  shell: { joint: 'eixo_capsula', at: { x: -40, y: 3, z: 18 }, speed: [-0.4, 1.4, 3.1] },
  rate: 700, auto: true, kick: 0.75, tilt: { rx: 30, rz: 9 },
});
g.anim('Dobrar a coronha', { cues: [[0.1, 'clique'], [0.75, 'clique'], [2.1, 'clique']] }, { eixo_coronha: [[0, { ry: 0 }], [0.1, { ry: 2 }], [0.72, { ry: 176 }], [1.5, { ry: 176 }], [2.12, { ry: 0 }]] });
