// GUARÁ 5,56 (carabina curta de polímero, no estilo da G36C), 5,56×45 mm. 720 mm aberta e 500 mm dobrada, cano de 228 mm, 30 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Guará', { finish: 'Fosfatizado', stock: 'Preto', stockColor: '#1d1f22', wear: 0.3 });
const cor = param('cor', 'Preta', { options: ['Preta', 'Verde', 'Areia'], label: 'Cor do corpo' });
const pol = g.polymer({ Preta: '#1d1f22', Verde: '#3f4835', Areia: '#8a785c' }[cor]), M = g.metal(undefined, 0.2), L = g.metal('Anodizado', 0.15), aco = g.steel('#83878a', 0.32), bor = g.rubber();
const pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
/* ---------- caixa ---------- */
let caixa = g.plate([[-228.5, 37.9], [-221.7, 45.3], [-98, 46], [-95.3, 38.5], [74.4, 37.2], [74.4, 27.7], [117.6, 26.4], [117.6, 0.7], [32.5, -2], [14.9, -23.7], [-90.6, -25], [-98, -34.5], [-228.5, -34.5]], 43, { r: 2.4, b: 5, seg: 5 }).union(g.both((s) => g.plate([[-209.6, 33.1], [-98, 33.1], [-93.3, 26.4], [6.8, 25], [17.6, 18.3], [-209.6, 18.3]], 6, { r: 2, b: 1.4, seg: 3, z: 20.6 * s })));
caixa = caixa.subtract(g.bar(rect(27, 34, 4), -222, 80, { y: 2 }), g.box(-98, -10, -1.5, 11, 14, { z: 20, r: 2 }), g.both((s) => g.plate([[-201.5, 6.1], [-114.9, 6.1], [-114.9, 0.7], [-201.5, 0.7]], 3, { r: 1.6, b: 0, z: 22 * s })), g.bar(rect(9, 12, 1), -180, 74, { y: 38 }));
g.part('Caixa', caixa.bevel({ width: 0.5, segments: 2, angle: 46 }), g.brand(pol, ...[[-51.4, 15.5]][0], -21.6, 62, { model: 'GUARÁ', cal: '5,56x45', serial: 'FB-26-018', fill: '#9a9da1' }));
g.part('Moldura da ejeção', g.box(-101, -7, -4, 13.6, 2.4, { z: 21.4, r: 1 }).subtract(g.box(-98, -10, -1.5, 11, 9, { z: 21, r: 1.4 })), M);
g.part('Defletor', g.plate([[-113.6, 16.9], [-99.4, 16.9], [-99.4, -4.7], [-113.6, -4.7]], 7, { r: 1.6, b: 2, seg: 3, z: 22.6 }), pol);
/* ---------- poço do carregador ---------- */
let poco = g.plate([[-93.3, -25], [9.5, -22.3], [14.9, -29.7], [1.4, -41.2], [-8.1, -58.8], [-92.6, -71.7], [-98, -64.2], [-96.7, -35.8]], 35, { r: 2.6, b: 4, seg: 4 });
poco = poco.subtract(g.plate([[-77.7, 27.7], [-14.9, 27.7], [-9.5, -94], [-69, -107.5]], 26.4, { r: 1.4, b: 0 }), g.both((s) => join([0, 1, 2, 3].map((i) => g.plate([[-84 + i * 17, -36], [-76 + i * 17, -36], [-74 + i * 17, -50 + i * 1.6], [-82 + i * 17, -52 + i * 1.6]], 2, { r: 1.4, b: 0, z: 17.6 * s })))));
g.part('Poço do carregador', poco.bevel({ width: 0.4, segments: 2, angle: 46 }), pol);
/* ---------- conjunto do punho ---------- */
g.part('Conjunto do gatilho', g.plate([[-206.9, -35.8], [-201.5, -26.4], [-189.3, -15.5], [-175.8, -10.8], [-137.9, -12.2], [-135.9, -39.9], [-100.7, -42.6], [-100.7, -52.1], [-148.7, -53.4], [-198.8, -50.7]], 33, { r: 2, b: 3, seg: 4 }), pol);
const pu = smooth2([[-197.4, -42.6], [-140.6, -42.6], [-146, -54.8], [-160.9, -85.9], [-174.4, -112.9], [-185.9, -137.9], [-193.4, -143.3], [-213.6, -133.2], [-231.9, -122.4], [-234.6, -115.6], [-223.1, -94], [-208.2, -65.6]], 3, true);
g.part('Punho', g.plate(pu, 32, { b: 10, seg: 7 }), g.grip(pol, 'stipple', [[-200.1, -60.2], [-154.1, -60.2], [-181.2, -125.1], [-219, -112.9]], { pitch: 1.5 }));
g.part('Guarda-mato', g.strip([[-163.6, -61.5], [-154.1, -71], [-128.5, -80.5], [-104.1, -81.8], [-100.1, -75], [-100.1, -50.7]], 3.6, 15, { smooth: 5, b: 1.1 }), pol);
g.part('Gatilho', g.trigger(...[[-128.5, -45.3]][0], { h: 27, w: 7, curve: 5, d: 6 }), L);
const alav = g.plate([[-160.9, -21], [-154.1, -15.5], [-146, -18.3], [-137.9, -29.1], [-140.6, -34.5], [-148.7, -33.1], [-158.2, -29.1]], 3.6, { r: 2, b: 1.2, seg: 3 });
g.part('Seletor', [pino(...[[-154.1, -23.7]][0], 5, 35, { b: 0.8 }), alav.move(0, 0, 18.6), alav.move(0, 0, -18.6)], M);
g.part('Retém do carregador', g.plate([[-99.4, -69.6], [-87.9, -68.3], [-83.8, -75], [-87.9, -88.6], [-94.6, -88.6], [-96, -77.7]], 18, { r: 2, b: 2, seg: 3 }), L);
/* ---------- guarda-mão com três respiros inclinados ---------- */
let gm = g.plate([[32.5, 19.6], [116.3, 23.7], [123.7, 39.2], [196.1, 39.2], [206.2, 30.4], [211.6, 12.8], [215, -11.5], [215, -26.4], [202.8, -29.1], [114.9, -29.1], [10.8, -27.7], [14.9, -18.3]], 48, { r: 4, b: 9, seg: 6 });
gm = gm.subtract(g.bar(circle(16, 48), 20, 216), g.both((s) => join([0, 1, 2].map((i) => g.plate([[128 + i * 24, 20], [143 + i * 24, 20], [148 + i * 24, 27], [133 + i * 24, 27]], 16, { r: 2.8, b: 0, z: 20 * s })))), g.both((s) => g.plate([[47.3, -6.1], [196.1, -6.1], [198.8, -11.5], [44.6, -11.5]], 3, { r: 2.4, b: 0, z: 24.4 * s })), g.both((s) => g.plate([[41.9, -15.5], [201.5, -15.5], [202.8, -21], [37.9, -21]], 3, { r: 2.4, b: 0, z: 24.4 * s })));
g.part('Guarda-mão', gm.bevel({ width: 0.5, segments: 2, angle: 46 }), pol);
g.part('Pinos', [pino(...[[112.2, 0]][0], 5.6, 49, { b: 1, hole: 2 }), pino(...[[198.8, 0]][0], 5.6, 46, { b: 1, hole: 2 }), pino(...[[-200.1, -17.6]][0], 5, 45, { b: 1, hole: 2 }), pino(...[[-93.3, -41.2]][0], 5, 37, { b: 1, hole: 2 }), pino(...[[-2.7, -34.5]][0], 3.6, 37, { b: 0.8 }), pino(...[[126.4, 33.1]][0], 5, 24, { b: 1, hole: 1.8 }), pino(...[[-177.8, 54.1]][0], 4.6, 23, { b: 1 }), pino(...[[-109.5, 54.1]][0], 4.6, 23, { b: 1 })], M);
/* ---------- alça de transporte com trilho ---------- */
let alca = g.plate([[-201.5, 43.9], [-201.5, 62.9], [-169, 64.2], [113.6, 64.2], [120.3, 53.4], [140.6, 39.9], [140.6, 26.4], [116.3, 26.4], [114.9, 42.6], [104.1, 56.1], [55.4, 56.1], [35.2, 48], [14.9, 48], [-4.1, 56.1], [-33.8, 56.1], [-58.1, 44.6]], 20, { r: 2, b: 3, seg: 4 });
g.part('Alça de transporte', alca.subtract(g.both((s) => g.plate([[-165, 57.5], [-120.3, 57.5], [-120.3, 50.7], [-165, 50.7]], 4, { r: 2, b: 0, z: 10 * s }))).bevel({ width: 0.4, segments: 2, angle: 46 }), pol);
g.part('Trilho superior', g.rail([[-154.1, 433.4]][0][0], [[112.2, 433.4]][0][0], [[-466.5, 64.2]][0][1], { base: 3 }), L);
g.part('Alça de mira', [g.plate([[-201.5, 58.8], [-200.8, 68.3], [-177.1, 80.5], [-156.8, 81.8], [-154.8, 58.8]], 24, { r: 1.6, b: 2, seg: 3 }).subtract(g.box(-206, -150, 72, 90, 13, { r: 1 })), g.bar(circle(4.4, 36).subtract(circle(1.3, 24)), -178, -175, { y: 77, b: 0.4 }), g.box(-178, -175, 69, 74, 4)], M);
g.part('Massa de mira', [g.plate([[78.4, 64.2], [86.5, 82.5], [98.7, 82.5], [106.8, 64.2]], 16, { r: 2, b: 2, seg: 3 }).subtract(g.box(80, 112, 72, 90, 10.4, { r: 1 })), g.turn([[-6, 1.4], [6, 1]], { seg: 20 }).rotate(0, 0, 90).move(92.6, 73, 0)], M);
g.part('Alavanca de armar', [g.box(...[620, 788].map((x) => (x - 690) * 0.676), 33, 39, 8, { r: 1.6 }), g.plate([[54.1, 35.8], [74.4, 35.8], [77.1, 31.8], [74.4, 26.4], [54.1, 26.4]], 13, { r: 2, b: 2, seg: 3 })], L);
/* ---------- cano e quebra-chamas ---------- */
g.part('Cano', g.barrel([[-1, 11], [36, 11], [38, 9.4], [120, 8.6], [216, 8.2], [222, 8.2], [222.4, 6.4], [238, 6.4]], 5.56), aco);
g.part('Tampa do guarda-mão', g.turn([[212, 14], [214, 15.6], [218, 15.6], [219, 9]], { bore: 8.4, seg: 56 }), M);
g.birdcage(222, { r: 11.4, len: 45, bore: 5.8, look: M });
/* ---------- ferrolho ---------- */
g.part('Ferrolho', [g.box(-118, -3, -8, 12, 22, { r: 2.6 }).subtract(g.box(-36, 4, -9, 5, 12, { z: 10 })), g.turn([[-34, 6.4], [-4, 7], [-1, 7]], { seg: 32 }), g.box(-30, 40, 22, 33, 8, { r: 1 })], aco);
/* ---------- carregador fumê ---------- */
const c = g.mag({ x: -48, y: -17, len: 168, d: 62.6, w: 25, lean: 4, straight: 46, radius: 560, r: 4, steps: 26, foot: [6, 2.6], lines: [...[-21, 21].map((u) => ({ p: [[40, u], [150, u]], w: 4, h: 0.9 })), ...Array.from({ length: 7 }, (_, i) => ({ p: [[58 + i * 13, -15], [58 + i * 13, 15]], w: 4.6, h: 0.8 }))] });
g.part('Carregador', [c.body, g.both((s) => g.plate([[-78, -7], [-52, -7], [-44, -10], [-42, -18], [-78, -18]], 1.6, { b: 0.4, z: 10 * s }))], g.smoked('#53462f', 0.5));
const fd = c.at(150, 0);
g.part('Base do carregador', [c.foot, g.box(-22, 22, -3, 3, 19, { r: 2 }).rotate(0, 0, 15).move(fd[0], fd[1], 0)], pol);
const bal = { r: 4.8, len: 44.7, bullet: 2.85, tip: 12.7 };
const fila = Array.from({ length: 9 }, (_, i) => { const p = c.at(8 + i * 15, -29, i % 2 ? 4.6 : -4.6); return g.round(p[0], p[1], p[2], bal); });
g.part('Estojos no carregador', fila.map((r) => r.shell), g.brass());
g.part('Balas no carregador', fila.map((r) => r.bullet), g.copper());
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
/* ---------- coronha vazada que dobra para a direita ---------- */
const X0 = [[-221.7, 433.4]][0][0];
let cor0 = g.plate([[-232.6, 41.2], [-232.6, -33.1], [-314.4, -33.1], [-368.5, -48], [-388.1, -57.5], [-404.3, -71], [-413.7, -87.2], [-419.2, -107.5], [-427.3, -119], [-439.4, -119.7], [-439.4, 16.2], [-304.2, 19.6], [-273.8, 23.7], [-246.1, 33.1]], 27, { r: 3, b: 5, seg: 5 });
cor0 = cor0.subtract(g.plate([[-427.3, 8.8], [-321.8, 10.1], [-321.8, -23.7], [-409.7, -53.4], [-421.9, -49.4], [-427.3, -34.5]], 60, { r: 5, b: 0 }), g.plate([[-311, 0.7], [-261, 3.4], [-261, -25], [-311, -25]], 60, { r: 6, b: 0 }), g.both((s) => g.plate([[-409.7, 15.5], [-312.3, 16.9], [-312.3, 14.2], [-409.7, 12.8]], 4, { r: 1, b: 0, z: 13.6 * s })));
g.part('Coronha', cor0.bevel({ width: 0.5, segments: 2, angle: 46 }), pol);
g.part('Soleira', g.plate([[-453, 0.7], [-449.6, 16.2], [-436.7, 16.9], [-435.4, 0.7], [-434.7, -107.5], [-436.7, -119.7], [-445.5, -119.7], [-451.6, -108.2]], 33, { r: 3, b: 6, seg: 5 }), bor);
g.part('Dobradiça', [0, 1, 2].map((i) => cylinder(6.6, 20, { segments: 36, bevel: 1 }).move(X0, 28 - i * 26, 17)).concat(g.plate([[-231.9, 39.9], [-221.7, 39.9], [-221.7, -33.1], [-231.9, -33.1]], 26, { r: 1.4, b: 2, seg: 3 })), pol);
/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -48, -18, 0, ['Carregador', 'Base do carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -20, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', 0, 36, 0, ['Alavanca de armar']);
g.joint('eixo_gatilho', ...[[-131.2, -45.3]][0], 0, ['Gatilho']);
g.joint('eixo_seletor', ...[[-154.1, -23.7]][0], 0, ['Seletor']);
g.joint('eixo_retem', ...[[-91.9, -69.6]][0], 0, ['Retém do carregador']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.joint('eixo_coronha', X0, 0, 17, ['Coronha', 'Soleira']);
g.socket('soquete_boca', 268, 0);
g.socket('soquete_ejecao', -54, 5, 24);
g.socket('soquete_mira', 0, 72);
g.socket('soquete_mao_direita', ...[[-186.6, -87.2]][0]);
g.socket('soquete_mao_esquerda', ...[[108.2, -29.1]][0]);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -28 }, { y: -110, x: -4 }, { y: -240, x: -14, rz: 6 }, { y: -430, x: -34, rz: 16 }], seat: { y: -5 } },
  bolt: { joint: 'eixo_ferrolho', travel: 94, over: 2, lock: true, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -94 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -14 } },
  latch: { joint: 'eixo_retem', press: { rz: 9 } },
  select: { joint: 'eixo_seletor', fire: { rz: 45 }, auto: { rz: 90 }, stops: [{ rz: 45 }, { rz: 90 }] },
  shell: { joint: 'eixo_capsula', at: { x: -40, y: 3, z: 18 }, speed: [-0.4, 1.4, 3.1] },
  rate: 750, auto: true, kick: 0.75, tilt: { rx: 30, rz: 9 },
});
g.anim('Dobrar a coronha', { cues: [[0.1, 'clique'], [0.75, 'clique'], [2.1, 'clique']] }, { eixo_coronha: [[0, { ry: 0 }], [0.1, { ry: 2 }], [0.72, { ry: 176 }], [1.5, { ry: 176 }], [2.12, { ry: 0 }]] });
