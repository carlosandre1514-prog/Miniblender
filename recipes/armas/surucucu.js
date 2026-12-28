// SURUCUCU 5,56 (bullpup de guarda inteira, no estilo da TAR-21), 5,56×45 mm. 720 mm, cano de 460 mm, 30 tiros. Milímetros, x = 0 na câmara, y = 0 no eixo do cano.
const g = gun('Surucucu', { finish: 'Anodizado', stock: 'Verde', stockColor: '#3f4531', wear: 0.3 });
const cor = param('cor', 'Verde', { options: ['Verde', 'Preta', 'Areia'], label: 'Cor do corpo' }), ponto = param('mira', true, { label: 'Mira de ponto vermelho' });
const pol = g.polymer({ Verde: '#40452f', Preta: '#1c1e21', Areia: '#8a785c' }[cor], 0.52), pre = g.polymer('#1a1b1e', 0.5), M = g.metal(undefined, 0.2), F = g.metal('Fosfatizado', 0.15), aco = g.steel('#7f8386', 0.33), bor = g.rubber();
const pino = (x, y, r, w, o) => g.pin(x, y, r, w, o);
/* ---------- corpo: coronha, punho, guarda e guarda-mão numa peça só ---------- */
let corpo = g.plate([[78.6, 35.5], [2.9, 43.6], [-20.7, 48], [-44.4, 51.2], [-217.1, 50.8], [-226.5, 43.3], [-239.8, 20.2], [-232, -83.6], [-225.1, -94.4], [-204.9, -96.9], [-184.6, -95.3], [-164.5, -83.6], [-145.1, -63.9], [-140.5, -55], [-120.9, -58.2], [-116.1, -67.6], [-19.6, -63.3], [-5.5, -55.7], [-1.7, -35.4], [17.1, -27.2], [37.4, -24.9], [79.2, -28.6]], 47, { r: 5, b: 8, seg: 6 }).union(
  g.plate([[344.8, 5.8], [184.2, 5.5], [183.9, 36.6], [69.1, 40.2], [63.9, 23.2], [64.4, -28], [86.7, -35.2], [98.3, -41.9], [181.9, -42.4], [211.8, -54.2], [219.8, -47.4], [319.7, -51.1], [327.1, -47], [336.3, -21.3], [346.2, -6.3]], 46, { r: 4, b: 8, seg: 6 }),
  // abas que cobrem o poço do carregador
  g.plate([[-0.5, -17.9], [-118, -9.6], [-131.3, -34], [-116.1, -67.6], [-19.6, -63.3], [-5.5, -55.7], [-0.3, -35.4]], 52, { r: 7, b: 7, seg: 5 }),
  g.plate(smooth2([[126.5, -27.4], [76.5, -25.2], [84.7, -34.6], [84.2, -48.1], [76.9, -62.3], [63.6, -81.4], [58.3, -96.9], [60.5, -111.1], [72.1, -125.1], [89.8, -135.8], [101.1, -126.2], [100.3, -115.4], [96.9, -103.3], [101.4, -85.7], [118.7, -59.9], [126.6, -45]], 3, true), 33, { b: 11, seg: 7 }),
  g.plate([[211.8, -54.2], [185.9, -36.3], [175.2, -43.1], [186.2, -57.9], [132.8, -121.2], [124.7, -124.6], [101.7, -114.7], [88.4, -134.4], [99.2, -140.4], [131.7, -146.8], [139.8, -143.4]], 27, { r: 4, b: 6, seg: 5 }));
const vao = g.plate([[189.4, -47], [181.3, -41.7], [140.1, -40.1], [125.3, -48.4], [118.7, -59.9], [101.4, -85.7], [96.9, -104.6], [101.7, -115.4], [126.1, -124.6], [132.8, -121.2], [185.5, -57.9]], 60, { r: 5, b: 0 });
corpo = corpo.subtract(vao, g.bar(rect(27, 34, 4), -216, 60, { y: 2 }), g.bar(circle(12, 48), 40, 380), g.plate([[-19.4, -18.1], [-81.5, -18.7], [-80.8, -86.2], [-18.7, -85.6]], 26, { r: 2, b: 0 }), g.box(-98, -4, -9, 12, 30, { z: 25, r: 2.4 }),
  // cinco respiros em seta: desenho nosso
  g.both((s) => join([0, 1, 2, 3, 4].map((i) => g.plate([[76 + i * 23, 16], [87 + i * 23, 16], [95 + i * 23, 8], [87 + i * 23, 0], [76 + i * 23, 0], [84 + i * 23, 8]], 12, { r: 1.4, b: 0, z: 24 * s })))),
  // rebaixos do guarda-mão e da coronha
  g.both((s) => g.plate([[323.3, -10.6], [208.7, -14.5], [216.9, -31.9], [225.1, -39.9], [314.2, -43.1], [320.9, -36.3]], 3, { r: 5, b: 0, z: 23 * s })), g.both((s) => g.plate([[-152.1, 27.8], [-219.6, 27.2], [-226.1, 6.9], [-218.5, -79.4], [-202.3, -86], [-182.1, -77.7], [-151.4, -43.7]], 3, { r: 8, b: 0, z: 23.4 * s })));
g.part('Corpo', corpo.bevel({ width: 0.5, segments: 2, angle: 46 }), g.brand(g.grip(pol, 'stipple', [[119.9, -43.7], [88.8, -38.6], [76.9, -65.7], [62.3, -91.5], [66.6, -114.4], [85.6, -126.4], [94.9, -115.5], [97.4, -91.1], [112, -65.4]], { pitch: 1.4 }), ...[[-76.6, 29.9]][0], -23.2, 60, { model: 'SURUCUCU', cal: '5,56x45', serial: 'FB-26-020', fill: '#a9aa94' }));
g.part('Soleira', g.plate([[-214.4, 51.5], [-222.5, 50.8], [-235.9, 41.2], [-251.2, 17.4], [-241.4, -86.4], [-233.2, -94.4], [-222.4, -95.7], [-225.5, -53.9], [-232.9, 13.5], [-225.1, 35.2]], 46, { r: 3, b: 6, seg: 5 }), bor);
g.part('Moldura da ejeção', g.box(-101, -1, -12, 15, 2.6, { z: 23.6, r: 1.2 }).subtract(g.box(-98, -4, -9, 12, 9, { z: 23, r: 1.6 })), F);
g.part('Tampa da ejeção', g.box(-101, -1, -12, 15, 2.6, { z: -23.4, r: 1.2 }), pre);
g.part('Pinos', [pino(...[[22.9, 5.3]][0], 6.4, 49, { b: 1.2, hole: 2.2 }), pino(...[[332.1, -10.5]][0], 4, 45, { b: 1, hole: 1.6 }), pino(...[[307.3, -23.6]][0], 8.4, 42, { b: 1.2 }), pino(...[[-180.5, -37.2]][0], 5, 46, { b: 1 }), pino(...[[-202.2, -92.8]][0], 3, 40)], M);
/* ---------- cobertura da frente, com o rasgo da alavanca ---------- */
let cap = g.plate([[342.7, 9.1], [339.2, 24], [329.7, 31.3], [183.8, 42], [70.4, 44.9], [62.4, 39.4], [183.9, 29.8], [184.2, 5.5]], 35, { r: 3, b: 5, seg: 5 });
cap = cap.subtract(g.both((s) => g.plate([[316.3, 23.1], [196.1, 24.6], [196.2, 18.5], [316.3, 17]], 9, { r: 2.4, b: 0, z: 17 * s })), g.bar(circle(11, 40), 100, 380));
g.part('Cobertura do cano', cap.bevel({ width: 0.4, segments: 2, angle: 46 }), pre);
g.part('Alavanca de armar', [g.plate([[325.7, 24.5], [306.8, 25], [304.1, 20.9], [306.9, 16.2], [325.8, 15.7]], 13, { r: 2, b: 2, seg: 3, z: -20 }), g.plate([[324.3, 25.8], [314.9, 26.4], [313.6, 14.9], [323.1, 14.3]], 6, { r: 2, b: 1.6, seg: 3, z: -28 })], M);
g.part('Trilho superior', g.rail([[2.3, 110.4]][0][0], [[191.2, 112.2]][0][0], 40, { base: 3.4 }), M);
g.part('Base do trilho', g.plate([[[[2.3, 110.4]][0][0] - 1, 34], [[[191.2, 112.2]][0][0] + 1, 32], [[[191.2, 112.2]][0][0] + 1, 40.4], [[[2.3, 110.4]][0][0] - 1, 42]], 22, { r: 1, b: 1.4 }), pre);
/* ---------- cano ---------- */
g.part('Cano', g.barrel([[-1, 11], [34, 11], [36, 9.6], [200, 9], [344, 8.4], [348, 9.8], [356, 9.8], [358, 7.6], [424, 7.4], [424.4, 6.4], [440, 6.4]], 5.56), aco);
g.birdcage(424, { r: 11, len: 46, bore: 5.8, look: F });
/* ---------- ferrolho ---------- */
g.part('Ferrolho', [g.box(-112, -3, -9, 12, 22, { r: 2.6 }).subtract(g.box(-36, 4, -10, 5, 12, { z: 10 })), g.turn([[-34, 6.4], [-4, 7], [-1, 7]], { seg: 32 })], aco);
/* ---------- carregador de aço com dois frisos ---------- */
const c = g.mag({ x: -50, y: -18, len: 186, d: 62.4, w: 23, lean: 5, straight: 84, radius: 460, r: 3, steps: 26, foot: [5, 1.6], lines: [...[-19, 19].map((u) => ({ p: [[52, u], [176, u]], w: 6, h: 0.9 })), { p: [[88, -8], [100, 0], [88, 8]], w: 3.4, h: 0.8 }, { p: [[108, -8], [120, 0], [108, 8]], w: 3.4, h: 0.8 }, { p: [[128, -8], [140, 0], [128, 8]], w: 3.4, h: 0.8 }] });
g.part('Carregador', [c.body, c.foot, g.both((s) => g.plate([[-80, -7], [-54, -7], [-46, -10], [-44, -19], [-80, -19]], 1.6, { b: 0.4, z: 9.6 * s }))], F);
const bal = { r: 4.8, len: 44.7, bullet: 2.85, tip: 12.7 };
const r1 = g.round(-80, -11.4, -3, bal), r2 = g.round(-79.8, -19, 3.4, bal);
g.part('Estojos no carregador', [r1.shell, r2.shell], g.brass());
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(0, 0, 0, bal).shell, g.brass());
/* ---------- gatilho, seletor e retém ---------- */
g.part('Gatilho', g.trigger(...[[153.5, -36.6]][0], { h: 27, w: 8, curve: 5, d: 6.4 }), M);
const alav = g.plate([[118.3, -24.8], [107.5, -23.6], [106.3, -33], [108.4, -47.8], [113.2, -49.1], [116.4, -34.3]], 4, { r: 2, b: 1.2, seg: 3 });
g.part('Seletor', [pino(...[[113, -30.3]][0], 5.4, 47, { b: 0.8 }), alav.move(0, 0, 24.6), alav.move(0, 0, -24.6)], M);
g.part('Retém do carregador', g.plate([[-117.5, -56.8], [-131.1, -54.3], [-139.1, -59.8], [-130.9, -66.4], [-120.1, -67.7]], 24, { r: 2, b: 2, seg: 3 }), M);
/* ---------- miras de reserva e mira de ponto vermelho ---------- */
g.part('Massa de mira', [g.box(178, 190, 43, 48, 15, { r: 1 }), g.both((s) => g.plate([[179, 47], [189, 47], [187, 58], [181, 58]], 2, { r: 1.4, b: 0.5, z: 5.6 * s })), g.turn([[0, 1.3], [9, 1]], { seg: 20 }).rotate(0, 0, 90).move(184, 47, 0)], M);
g.part('Alça de mira', [g.box(4, 14, 43, 48, 15, { r: 1 }), g.bar(circle(5, 36).subtract(circle(1.4, 24)), 7, 10, { y: 53.4, b: 0.5 }), g.box(7, 10, 46, 50, 5)], M);
if (ponto) {
  let hood = g.plate([[70, 44], [152, 44], [152, 60], [146, 74], [96, 82], [84, 82], [76, 68], [70, 64]], 40, { r: 3, b: 4, seg: 4 });
  hood = hood.subtract(g.bar(rect(29, 23, 3), 60, 170, { y: 65 }), g.plate([[102, 90], [118, 60], [160, 60], [160, 90]], 60, { r: 2, b: 0 }));
  g.part('Mira de ponto vermelho', [hood.bevel({ width: 0.4, segments: 2, angle: 46 }), g.box(66, 140, 42, 48, 33, { r: 1.4 }), cylinder(6, 5, { segments: 36, bevel: 0.8 }).rotate(90, 0, 0).move(124, 52, 20), cylinder(6, 5, { segments: 36, bevel: 0.8 }).rotate(90, 0, 0).move(140, 52, 20)], M);
  g.part('Lente da mira', g.bar(rect(29, 23, 3), 90, 92, { y: 65 }), g.lens('#3a1410'));
}
/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -50, -18, 0, ['Carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -20, 0, 0, ['Ferrolho']);
g.joint('eixo_manopla', 320, 21, -20, ['Alavanca de armar']);
g.joint('eixo_gatilho', ...[[153.5, -33.9]][0], 0, ['Gatilho']);
g.joint('eixo_seletor', ...[[113, -30.3]][0], 0, ['Seletor']);
g.joint('eixo_retem', ...[[-120.2, -56.9]][0], 0, ['Retém do carregador']);
g.joint('eixo_capsula', 0, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 471, 0);
g.socket('soquete_ejecao', -52, 2, 25);
g.socket('soquete_mira', 90, 65);
g.socket('soquete_mao_direita', ...[[81.1, -84.6]][0]);
g.socket('soquete_mao_esquerda', ...[[260.1, -32.2]][0]);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -28 }, { y: -110, x: -4 }, { y: -240, x: -14, rz: 6 }, { y: -430, x: -34, rz: 16 }], seat: { y: -5 } },
  bolt: { joint: 'eixo_ferrolho', travel: 94, over: 2, lock: true, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -96 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -14 } },
  latch: { joint: 'eixo_retem', press: { rz: 9 } },
  select: { joint: 'eixo_seletor', fire: { rz: 45 }, auto: { rz: 90 }, stops: [{ rz: 45 }, { rz: 90 }] },
  shell: { joint: 'eixo_capsula', at: { x: -40, y: 3, z: 18 }, speed: [-0.4, 1.4, 3.1] },
  rate: 800, auto: true, kick: 0.75, tilt: { rx: 30, rz: 9 },
});
