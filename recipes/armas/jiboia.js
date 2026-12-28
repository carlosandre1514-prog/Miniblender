// JIBOIA 5,8 (bullpup com alça e carregador bem curvo, no estilo da QBZ-95), 5,8×42 mm. 745 mm, cano de 463 mm, 30 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Jiboia', { finish: 'Fosfatizado', stock: 'Preto', stockColor: '#1e2023', wear: 0.3 });
const cor = param('cor', 'Preta', { options: ['Preta', 'Verde', 'Areia'], label: 'Cor do corpo' });
const pol = g.polymer({ Preta: '#1e2023', Verde: '#3d4634', Areia: '#8a785c' }[cor]), M = g.metal(undefined, 0.2), L = g.metal('Anodizado', 0.15), aco = g.steel('#7f8386', 0.33), bor = g.rubber();
const pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
/* ---------- corpo ---------- */
let corpo = g.plate([[-253.7, 40.2], [-22.6, 33.8], [-11.3, 31], [2.8, 26.8], [2.8, -25.4], [-1.4, -39.5], [-17.6, -40.9], [-97.3, -43.7], [-172, -42.3], [-181.1, -47.9], [-186.1, -60.6], [-197.4, -71.9], [-252.3, -75.4]], 46, { r: 4, b: 7, seg: 6 }).union(
  g.plate([[-2.8, 26.8], [207.9, 31], [329.9, 33.8], [332.7, -18.3], [328.4, -23.3], [294.6, -25.4], [291.8, -19.7], [211.4, -21.1], [169.2, -26.1], [112.8, -35.9], [70.5, -35.9], [0, -26.8]], 45, { r: 3, b: 7, seg: 6 }),
  // costado reforçado por cima do carregador
  g.plate([[-245.3, 1.4], [-115.6, 0], [-105.7, -7], [2.8, -8.5], [2.8, -28.2], [-2.8, -40.2], [-97.3, -44.4], [-172, -43], [-179, -45.1], [-239.6, -45.1]], 50, { r: 5, b: 6, seg: 5 }),
  // ligação da guarda com o punho
  g.plate([[101.5, -50.7], [117, -47.9], [177.6, -70.5], [176.2, -87.4], [167, -83.2]], 15, { r: 2.4, b: 3, seg: 4 }), g.plate([[177.6, -19.7], [212.9, -18.3], [205.1, -80.4], [200.2, -88.1], [176.2, -88.1], [167, -83.9], [169.9, -76.1], [176.2, -59.2]], 28, { r: 4, b: 7, seg: 5 }));
corpo = corpo.subtract(g.bar(rect(27, 34, 4), -230, 60, { y: 2 }), g.bar(circle(12, 48), 40, 345), g.plate([[-95.9, -18.3], [-19.7, -18.3], [-19.7, -67.7], [-95.9, -67.7]], 27.4, { r: 2, b: 0 }), g.plate([[-81.8, 26.1], [-9.9, 24], [-9.9, 3.5], [-81.8, 3.5]], 30, { r: 3, b: 0, z: 25 }),
  g.both((s) => g.plate([[25.4, 16.9], [169.2, 19.7], [188.9, 9.9], [184.7, -21.1], [110, -29.6], [28.2, -21.1]], 3, { r: 8, b: 0, z: 22.4 * s })), g.both((s) => g.plate([[-225.5, 31], [-91.6, 27.5], [-91.6, 24], [-225.5, 26.8]], 4, { r: 1.6, b: 0, z: 23 * s })));
// lâminas inclinadas do guarda-mão: desenho nosso
corpo = corpo.union(g.both((s) => join(Array.from({ length: 11 }, (_, i) => g.plate([[213 + i * 8.2, 12], [216.4 + i * 8.2, 12], [220.4 + i * 8.2, -4], [216.4 + i * 8.2, -20], [213 + i * 8.2, -20], [217 + i * 8.2, -4]], 6, { r: 1, b: 1, z: 22.6 * s })))));
g.part('Corpo', corpo.bevel({ width: 0.5, segments: 2, angle: 46 }), g.brand(pol, ...[[107.1, -5.6]][0], -22.4, 58, { model: 'JIBOIA', cal: '5,8x42', serial: 'FB-26-021', fill: '#9a9da1' }));
/* ---------- alça de transporte ---------- */
let alca = g.plate([[-26.8, 32.4], [-11.3, 59.2], [-2.8, 86.7], [3.5, 91.6], [70.5, 89.5], [170.6, 82.5], [183.3, 74.7], [193.1, 57.8], [207.9, 32.4], [329.9, 34.5], [329.9, 22.6], [211.4, 19.7], [28.2, 16.9], [-14.1, 21.1]], 28, { r: 4, b: 6, seg: 5 });
alca = alca.subtract(g.plate([[26.1, 62], [31.7, 72.6], [42.3, 76.8], [158.6, 73.3], [169.9, 67], [184, 40.9], [181.8, 29.6], [31.7, 26.8], [26.1, 34.5]], 60, { r: 6, b: 0 }), g.both((s) => join([0, 1, 2, 3, 4].map((i) => g.plate([[220 + i * 20, 24], [232 + i * 20, 24], [236 + i * 20, 29.4], [224 + i * 20, 29.4]], 8, { r: 2, b: 0, z: 13 * s })))), g.bar(rect(8, 14, 1), -20, 330, { y: 94 }));
g.part('Alça de transporte', alca.bevel({ width: 0.5, segments: 2, angle: 46 }), pol);
g.part('Moldura da ejeção', g.plate([[-84.6, 28.9], [-7, 26.8], [-7, 0.7], [-84.6, 0.7]], 3, { r: 3, b: 0.8, z: 23.6 }).subtract(g.plate([[-81.1, 25.4], [-10.6, 23.3], [-10.6, 4.2], [-81.1, 4.2]], 9, { r: 2, b: 0, z: 23.6 })), L);
g.part('Soleira', g.plate([[-272.8, 29.6], [-267.8, 40.9], [-252.3, 43], [-249.5, 31], [-250.9, -71.2], [-253.7, -76.1], [-263.6, -76.1], [-272.1, -67.7], [-275.6, -25.4]], 46, { r: 3, b: 6, seg: 5 }).subtract(...Array.from({ length: 11 }, (_, i) => g.box(-280, -272.6, 26 - i * 9, 29 - i * 9, 60, { r: 0.6 }))), bor);
g.part('Eixos', [pino(...[[16.9, -25.4]][0], 9.4, 48, { b: 1.6, hole: 3.4 }), pino(...[[141, -18.3]][0], 2.6, 46), pino(...[[312.9, -9.9]][0], 4, 46, { b: 0.8, hole: 1.6 })], M);
g.part('Seletor', [pino(...[[-243.9, -26.1]][0], 6.6, 53, { b: 1.4 }), g.box(-250, -238, -29, -24, 56, { r: 1.4 })], L);
/* ---------- punho com frisos ---------- */
g.part('Punho', g.plate(smooth2([[63.4, -29.6], [114.2, -32.4], [111.4, -50.7], [107.8, -69.1], [105, -99.4], [102.9, -129.7], [98, -135.3], [76.1, -132.5], [55, -128.3], [55, -121.2], [64.8, -91.6], [71.2, -69.1], [73.3, -47.9]], 3, true), 31, { b: 9, seg: 7 }), g.grip(pol, 'bars', [[76.1, -67.7], [100.1, -69.1], [95.9, -117], [67.7, -112.8]], { pitch: 5.4, depth: 0.9 }));
g.part('Gatilho', g.trigger(...[[143.8, -26.8]][0], { h: 29, w: 7.6, curve: 5.4, d: 6.4 }), L);
/* ---------- miras ---------- */
g.part('Torre da massa', [g.plate([[290.4, 33.8], [297.4, 58.5], [306.6, 74.7], [307.3, 81.8], [325.6, 81.8], [325.6, 74.7], [324.2, 33.8]], 15, { r: 2.4, b: 2.4, seg: 4 }), g.bar(circle(8.4, 48).subtract(circle(5.6, 40)), [[307.3, 425.7]][0][0], [[325.6, 425.7]][0][0], { y: 86, b: 0.8 }), g.turn([[0, 1.4], [7.4, 1]], { seg: 20 }).rotate(0, 0, 90).move([[316.5, 425.7]][0][0], 79.4, 0), pino(...[[314.4, 52.2]][0], 4.4, 18, { b: 0.8 })], M);
g.part('Alça de mira', [g.plate([[143.8, 28.9], [145.2, 46.5], [149.4, 51.5], [162.1, 51.5], [164.9, 46.5], [164.9, 28.9]], 17, { r: 2, b: 2, seg: 3 }), pino(...[[155.1, 38.8]][0], 5, 24, { b: 1 }), g.bar(circle(4.8, 36).subtract(circle(1.4, 24)), [[152.9, 425.7]][0][0], [[156.5, 425.7]][0][0], { y: 56, b: 0.5 })], M);
g.part('Alavanca de armar', g.plate(smooth2([[107.1, 22.6], [108.5, 33.8], [112.8, 42.3], [119.8, 49.3], [128.3, 47.9], [129.7, 40.9], [125.5, 32.4], [126.9, 22.6]], 3, true), 12, { b: 3, seg: 4 }), L);
/* ---------- cano, regulador e quebra-chamas de janelas ovais ---------- */
g.part('Cano', g.barrel([[-1, 11], [34, 11], [36, 9.6], [200, 8.6], [334, 7.6], [424, 7], [424.4, 6.2], [440, 6.2]], 5.8), aco);
g.part('Bloco de gases', [g.turn([[332, 9.6], [334, 10.6], [344, 10.6], [345, 9]], { bore: 7.4, seg: 48 }), g.turn([[352, 9], [353, 10], [360, 10], [361, 9]], { bore: 7, seg: 48 }), g.box(338, 358, -16, -8, 7, { r: 1.4 }), g.turn([[330, 5.4], [346, 5.4], [347, 4.4]], { y: 16, seg: 32 })], M);
let freio = g.turn([[412, 8.4], [414, 9.6], [417, 9.6], [418, 8.4], [420, 8.4], [421, 9.6], [424, 9.6], [425, 9], [430, 10.4], [464, 10.8], [470, 9.4]], { seg: 64 }).subtract(g.bar(circle(3.6, 32), 400, 480), g.turn([[430, 6.8], [462, 6.8]], { seg: 32 }), ...[0, 90, 180, 270].flatMap((a) => [438, 452].map((x) => extrudeShape(rect(9, 5, 2.4), 12, { axis: 'z' }).move(x, 0, 9).rotate(a, 0, 0))));
g.part('Quebra-chamas', freio, M);
/* ---------- ferrolho ---------- */
g.part('Ferrolho', [g.box(-116, -3, -8, 12, 22, { r: 3 }).subtract(g.box(-36, 4, -9, 5, 12, { z: 10 })), g.turn([[-34, 6.4], [-4, 7], [-1, 7]], { seg: 32 }), g.box(-112, -20, 9, 19, 14, { r: 2 })], aco);
/* ---------- carregador curvo com grade de nervuras ---------- */
const c = g.mag({ x: -57, y: -17, len: 216, d: 74, w: 25.4, lean: 5, straight: 46, radius: 360, r: 4, steps: 34, foot: [6, 2.4], lines: [...[-24, 0, 24].map((u) => ({ p: Array.from({ length: 15 }, (_, i) => [lerp(40, 206, i / 14), u]), w: 5, h: 1.3 })), ...[82, 122, 162].map((q) => ({ p: [[q, -33], [q, 33]], w: 5, h: 1.3 }))] });
g.part('Carregador', [c.body, c.foot, g.both((s) => g.plate([[-93, -6], [-62, -6], [-52, -10], [-48, -18], [-93, -18]], 1.6, { b: 0.4, z: 10 * s }))], pol);
const bal = { r: 5.2, len: 41.8, bullet: 3, tip: 16.4 }, r1 = g.round(-86, -11.4, -3.4, bal), r2 = g.round(-85.8, -19.6, 3.8, bal);
g.part('Estojos no carregador', [r1.shell, r2.shell], g.steel('#6d5b3c', 0.36));
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.steel('#6d5b3c', 0.36));
g.part('Retém do carregador', g.plate([[-117, -45.1], [-100.1, -45.1], [-97.3, -50.7], [-104.3, -62], [-115.6, -60.6], [-119.8, -53.6]], 22, { r: 2, b: 2, seg: 3 }), L);
/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -57, -17, 0, ['Carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -20, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', ...[[118.4, 31]][0], 0, ['Alavanca de armar']);
g.joint('eixo_gatilho', ...[[141, -25.4]][0], 0, ['Gatilho']);
g.joint('eixo_seletor', ...[[-243.9, -26.1]][0], 0, ['Seletor']);
g.joint('eixo_retem', ...[[-107.1, -46.5]][0], 0, ['Retém do carregador']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 471, 0);
g.socket('soquete_ejecao', -46, 12, 25);
g.socket('soquete_mira', 60, 92);
g.socket('soquete_mao_direita', ...[[86, -86]][0]);
g.socket('soquete_mao_esquerda', ...[[260.8, -11.3]][0]);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -28 }, { y: -110, x: -4 }, { y: -240, x: -14, rz: 6 }, { y: -430, x: -34, rz: 16 }], seat: { y: -5 } },
  bolt: { joint: 'eixo_ferrolho', travel: 94, over: 2, lock: true, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -60 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -14 } },
  latch: { joint: 'eixo_retem', press: { rz: 9 } },
  select: { joint: 'eixo_seletor', fire: { rx: 40 }, auto: { rx: 80 }, stops: [{ rx: 40 }, { rx: 80 }] },
  shell: { joint: 'eixo_capsula', at: { x: -44, y: 14, z: 18 }, speed: [-0.4, 1.4, 3.1] },
  rate: 650, auto: true, kick: 0.75, tilt: { rx: 30, rz: 9 },
});
