// C96, pistola 7,63×25 mm com carregador fixo à frente do gatilho e cabo de vassoura. 312 mm de comprimento, 155 mm de altura, cano de 140 mm, 10 tiros em lâmina. Milímetros, x = 0 na boca, y = 0 no eixo do cano.
const g = gun('C96', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.46 });
const M = g.metal(), aco = g.steel('#8a8d90', 0.28), esc = g.steel('#55585c', 0.4), cx = (p, w, r, q = 1) => sdf.extrude(shape(p).round(q), w, r);

/* ---------- cano e extensão, uma peça só, que recua na armação ---------- */
g.part('Cano', [g.barrel([[-141, 11], [-137, 10.4], [-133, 9.6], [-120, 8.7], [-30, 7.1], [-2, 6.8], [0, 6.3]], 7.64, { crown: 1.1 }), g.turn([[-164, 7.6], [-140, 7.6]], { bore: 5.1, seg: 40 })], g.soot(M, 0, 9, 0.5));
g.part('Massa de mira', [g.turn([[-24, 7], [-23, 7.9], [-8, 7.8], [-7, 6.9]], { bore: 6, seg: 48 }), g.plate([[-22, 7], [-19, 9], [-14, 14.8], [-11.4, 14.8], [-9.6, 9.4], [-8.6, 7]], 2.6, { r: 0.5, b: 0.45 })], M);
let e = g.plate([[-136, 10], [-141, 11.8], [-148, 12.4], [-206, 12.4], [-211, 14.6], [-240, 14.6], [-250, 13], [-263, 11], [-271, 8.6], [-273, 5], [-273, -7.6], [-136, -7.6]], 21.6, { r: 1.2, b: 1.6, seg: 4 });
e = e.subtract(g.box(-207, -166, 0, 30, 14.2, { r: 0.6 }), g.box(-284, -166, -5.6, 8.6, 13.4, { r: 0.8 }), g.turn([[-167, 7.65], [-130, 7.65]], { seg: 40 }), g.box(-204, -160, -20, 0, 11.6), g.box(-280, -250, -4, 9, 14),
  g.both((s) => g.plate(shape([[-150, 6.4], [-198, 6.4], [-200, 4], [-200, -2], [-198, -4.4], [-150, -4.4], [-147, -2], [-147, 4]]).round(2), 1.4, { b: 0, z: s * 11 })), g.both((s) => g.plate(shape([[-210, 9.6], [-240, 9.6], [-256, 6], [-256, -3.6], [-210, -3.6]]).round(2.4), 1.4, { b: 0, z: s * 11 })));
g.part('Extensão do cano', e.bevel({ width: 0.3, segments: 2, angle: 38 }), g.mark(g.brand(M, -174, 1.2, -10.3, 42, { look: 'linha', model: 'C96', cal: '7.63x25', serial: 'FB-26-043' }), '7,63 mm', -174, 1.2, 10.3, 16, { font: 'serif' }));
// ferrolho comprido de seção quadrada com a cabeça serrilhada atrás
let bf = g.box(-283, -166.6, -5, 8, 12.8, { r: 1 });
bf = bf.subtract(g.box(-240, -200, 5.6, 12, 6), g.turn([[-168, 5.1], [-160, 5.1]], { seg: 32 }), g.turn([[-286, 3], [-280, 3]], { y: 1.4, seg: 24 })).union(g.both((s) => g.box(-288, -274.4, -5.4, 8.6, 5, { z: s * 7.6, r: 1 })).subtract(g.both((s) => g.cuts(7, -287, -275.6, -4.4, 7.6, s * 10.1, { w: 0.9, d: 0.7 }))));
g.part('Ferrolho', bf.bevel({ width: 0.25, segments: 2, angle: 40 }), aco);
g.part('Extrator', g.plate([[-212, 6], [-169, 5.4], [-165.6, 3.8], [-165, 6], [-169, 8.6], [-212, 9]], 5, { r: 0.4, b: 0.4 }), M);
g.part('Percussor', g.turn([[-285.4, 1.6], [-284, 2.4], [-280, 2.4]], { y: 1.4, seg: 24 }).subtract(g.box(-287, -284.6, 0, 3, 0.9)), esc);
// alça tangente graduada
g.part('Alça de mira', [g.plate([[-150, 12.2], [-151, 15], [-203, 17], [-210, 20.4], [-212, 20.4], [-212, 16], [-206, 14.6], [-153, 13]], 10.4, { r: 0.4, b: 0.5 }).subtract(g.box(-216, -205, 18.8, 24, 1.9)), g.cuts(9, -198, -158, -3, 3, 0, { w: 0.35, d: 0.25 }).rotate(-90, 0, 0).move(0, 16.4, 0)].slice(0, 1), g.mark(M, '1  3  5  7  9', -178, 14.6, 5.2, 34, { font: 'mono' }));
g.part('Cursor da alça', [g.box(-184, -175, 12.6, 18.4, 13.2, { r: 0.7 }).subtract(g.box(-190, -170, 13.4, 16.9, 10.6)), g.both((s) => g.pin(-179.5, 15.2, 2.2, 2).move(0, 0, s * 7.2))], g.knurl(M, -184, -175, 6));
g.part('Pino da alça', g.pin(-152.4, 13.8, 1.3, 12.4), esc);
g.part('Cápsula', g.cartridge('7.63x25', -166.4, 0).shell, g.brass());

/* ---------- armação com a caixa do carregador e os painéis fresados ---------- */
let F = cx([[-137, -4], [-137, -14], [-140, -20], [-143.6, -58], [-146, -61.6], [-190, -61.6], [-193, -56], [-194, -36.6], [-242, -39], [-262, -46], ...smooth2([[-288, -46], [-290, -36], [-298, -27], [-306, -20], [-309.4, -14], [-307, -8.4], [-300, -4]], 4), [-292, -4]], 21.4, 1.6, 0.8);
F = F.add(cx([[-252, -22], [-262, -46], ...smooth2([[-265, -58], [-270, -80], [-276, -102], [-281.6, -118]], 4), ...smooth2([[-287, -122.6], [-297, -122.6], [-304, -118], [-304.6, -110]], 4), ...smooth2([[-300, -92], [-294.6, -70], [-290, -50]], 4), [-290, -30]], 11, 2, 1), 1.6);
F = F.add(cx([...smooth2([[-191, -50], [-196, -58.6], [-206, -64.6], [-218, -65], [-229.6, -60.6], [-239, -51.6], [-246, -39]], 5), [-240, -37], ...smooth2([[-233, -48], [-225, -55.6], [-216.6, -59.4], [-207, -59], [-199.6, -54], [-195.4, -46]], 5)], 9.4, 1.4, 0.6), 1);
let a = g.sculpt(F, 0.75).subtract(
  g.box(-400, 50, -7.7, 60, 60), g.box(-189, -146.6, -57, 0, 13, { r: 0.8 }), g.box(-272, -146, -18, 0, 12.6, { r: 0.8 }), g.box(-300, -262, -26, 10, 10), g.box(-236, -206, -46, -8, 7), g.box(-288, -160, -8.6, 4, 14.6),
  g.both((s) => g.plate(shape([[-147, -25], [-148.6, -55], [-187, -55], [-188, -25]]).round(3), 1.8, { b: 0, z: s * 11 })), g.both((s) => g.plate(shape([[-143, -11.6], [-190, -11.6], [-190, -20.4], [-144, -20.4]]).round(2.6), 1.8, { b: 0, z: s * 11 })),
  g.both((s) => g.plate(shape([[-197, -11.6], [-226, -11.6], [-226, -30], [-197, -29]]).round(3), 1.8, { b: 0, z: s * 11 })), g.both((s) => g.plate(shape([[-232, -11.6], [-263, -11.6], [-263, -33], [-250, -34.6], [-232, -31]]).round(3), 1.8, { b: 0, z: s * 11 })),
).union(g.both((s) => g.box(-272, -140, -12, -7.7, 3, { z: s * 8, r: 0.3 })));
g.part('Armação', a.bevel({ width: 0.25, segments: 2, angle: 44 }), g.brand(g.mark(g.mark(M, 'FB-26-043', -168, -15.8, 9.8, 20, { font: 'serif' }), 'FEITA NO BRASIL', -168, -15.8, -9.8, 30, { font: 'serif' }), -168, -40, -9.8, 20, { look: 'emblema' }));
g.part('Tampa do carregador', [g.plate([[-144.6, -61.2], [-191.6, -61.2], [-193, -63.4], [-191, -65.4], [-147, -65.4], [-144.4, -63.6]], 19, { r: 0.6, b: 0.9 }), g.pin(-186, -63.4, 1.8, 19.6)], M);
// lâmina com dez cartuchos entrando por cima
g.part('Cartuchos da lâmina', Array.from({ length: 5 }, (_, i) => { const c = g.cartridge('7.63x25', -188, -8 - i * 9.2, (i % 2 ? 1 : -1) * 1.6, 0, 20); return join([c.shell]); }), g.brass());
g.part('Balas da lâmina', Array.from({ length: 5 }, (_, i) => g.cartridge('7.63x25', -188, -8 - i * 9.2, (i % 2 ? 1 : -1) * 1.6, 0, 20).bullet), g.copper());
g.part('Lâmina', [g.box(-190, -188.1, -56, -3, 11.4, { r: 0.4 }), g.both((s) => g.box(-190, -186, -56, -3, 0.9, { z: s * 5.6, r: 0.3 }))], g.steel('#9a9da0', 0.35));

/* ---------- cabo de vassoura ---------- */
let C = g.post([[-117.4, -305, -284.6, 23, 2.2], [-113, -305.4, -281, 25.4, 2.1], [-94, -301, -275.4, 27, 2], [-72, -295.6, -268.6, 26, 2], [-54, -291, -262.6, 24, 2.1], [-42, -288.6, -259.8, 22.6, 2.4]], { cap: [2.4, 1.4], steps: 8 }).subtract(g.sculpt(sdf.extrude(shape([[-250, -20], [-262, -46], [-276, -102], [-284, -126], [-310, -126], [-304, -108], [-294.6, -70], [-289.6, -46], [-289, -20]]), 11, 0), 0.8), g.both((s) => g.pin(-281, -78, 3.9, 5).move(0, 0, s * 14)));
g.part('Cabo', C, g.grip(g.furniture(undefined, 1), 'bars', [[-289, -45], [-260, -45], [-282, -115], [-306, -115]], { pitch: 2.7, depth: 0.75, border: false, angle: 14 }));
g.part('Parafuso do cabo', [g.both((s) => g.screw(-281, -78, s * 12.8, 3.3, 'slot', 70)), g.pin(-281, -78, 1.8, 24)], esc);
g.part('Argola do cordão', [g.turn([[-3, 3.4], [2.4, 3.4], [3, 2.8]], { seg: 28 }).rotate(0, 0, -75).move(-296, -122, 0), g.wire([[-296, -123, 5], [-299, -130, 5], [-299.6, -136, 3], [-299.6, -136, -3], [-299, -130, -5], [-296, -123, -5]], 1.5, true).union(g.pin(-296, -123.6, 1.5, 11))], M);
/* ---------- cão, trava, gatilho ---------- */
g.part('Cão', g.plate([[-279, -22], [-280.6, -10], [-283.6, -3], [-287.8, 3], [-292, 8.4], [-298, 11.4], [-305, 10.6], [-309.4, 5.4], [-309, -1], [-304.6, -5.4], [-298, -7.4], [-294, -11], [-292, -22]], 8.4, { r: 1.6, b: 1.1 }).subtract(g.pin(-300, 2.6, 4.2, 20)), g.grip(M, 'lines', [[-312, 12], [-303, 12], [-303, -7], [-312, -7]], { pitch: 1.1, depth: 0.45, border: false, angle: 15 }));
g.part('Trava', [g.plate([[-268, -14.4], [-276, -13.6], [-284, -7.4], [-291, -3.4], [-291.6, 0.6], [-286, 1.4], [-279, -3], [-271, -8.4], [-266.4, -10]], 2.4, { r: 1.2, b: 0.6, z: -11.8 }), g.pin(-271, -11.6, 3, 4).move(0, 0, -10), g.pin(-288.4, -1, 2.6, 3.2).move(0, 0, -12)], g.grip(M, 'lines', [[-293, 2], [-284, 2], [-284, -4], [-293, -4]], { pitch: 1, depth: 0.35, border: false, side: -1 }));
g.part('Gatilho', g.plate([...smooth2([[-214, -32], [-214.6, -38], [-216.4, -44], [-216.4, -49], [-214, -53.6], [-211.6, -56]], 5), [-212.6, -57.4], [-215, -57], ...smooth2([[-219, -54], [-222.4, -48.4], [-224, -42], [-225, -36], [-224.8, -32]], 5)], 6.4, { r: 0.5, b: 1.3, seg: 3 }), M);
g.part('Pinos', [g.pin(-219.4, -34.6, 1.9, 21.6), g.pin(-285, -18, 2.4, 21.6), g.pin(-191, -33, 1.9, 21.6)], esc);

/* ---------- eixos e animações ---------- */
const z = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }, corre = 48;
g.joint('eixo_ferrolho', -226, 1.4, 0, ['Ferrolho', 'Extrator', 'Percussor']); g.joint('eixo_cursor', -179.5, 15, 0, ['Cursor da alça']); g.joint('eixo_alca', -152.4, 13.8, 0, ['Alça de mira', 'eixo_cursor']);
g.joint('eixo_cano', -140, 0, 0, ['Cano', 'Massa de mira', 'Extensão do cano', 'Pino da alça', 'eixo_ferrolho', 'eixo_alca']);
g.joint('eixo_carregador', -170, -30, 0, ['Cartuchos da lâmina', 'Balas da lâmina']); g.joint('eixo_lamina', -170, -30, 0, ['Lâmina']); g.joint('eixo_capsula', -153, 0, 0, ['Cápsula']); g.joint('eixo_cao', -285, -18, 0, ['Cão']); g.joint('eixo_trava', -271, -11.6, 0, ['Trava']); g.joint('eixo_gatilho', -219.4, -34.6, 0, ['Gatilho']); g.joint('eixo_tampa', -146, -63, 0, ['Tampa do carregador']);
g.socket('soquete_boca', 0, 0); g.socket('soquete_ejecao', -186, 12, 0); g.socket('soquete_mira', -211, 19.6); g.socket('soquete_mao_direita', -282, -74); g.socket('soquete_mao_esquerda', -262, -80);
const some = [[0, { ...z, show: false }]], fer = (L) => ({ eixo_ferrolho: L.map(([t, k]) => [t, { x: -corre * k }]), eixo_cao: L.map(([t, k]) => [t, { rz: 40 * Math.min(1, k * 1.6) }]) }), nome = 'C96';
const voo = (t0) => [[0, { ...z, show: false }], ...Array.from({ length: 10 }, (_, i) => { const t = i * 0.045; return [t0 + t, { ...z, x: -30 - 400 * t, y: 8 + (2.6 * t - 4.9 * t * t) * 1000, z: 500 * t, rz: 1300 * t, show: i < 9, ease: 'linear' }]; }), [t0 + 0.42, { ...z, show: true, ease: 'passo' }]];
g.anim('Atirar', { seconds: 0.62, cues: [[0.06, 'tiro'], [0.1, 'capsula']] }, { ...fer([[0.06, 0], [0.11, 1], [0.13, 1], [0.19, 0]]), eixo_cano: [[0.06, { x: 0 }], [0.08, { x: -5 }], [0.15, { x: -5 }], [0.19, { x: 0 }]], eixo_gatilho: [[0, { rz: 0 }], [0.05, { rz: -12 }], [0.3, { rz: -12 }], [0.4, { rz: 0 }]], eixo_capsula: voo(0.1), [nome]: [[0.06, { x: 0, y: 0, rz: 0 }], [0.095, { x: -10, y: 2, rz: 2.4, ease: 'sai' }], [0.42, { x: 0, y: 0, rz: 0 }]] });
g.anim('Puxar o ferrolho', { seconds: 0.8, cues: [[0.25, 'ferrolho_abre'], [0.6, 'ferrolho_fecha']] }, { ...fer([[0.08, 0], [0.36, 1], [0.48, 1], [0.58, 0]]), eixo_capsula: voo(0.3) });
// recarga por lâmina: ferrolho aberto, a lâmina encaixa, os cartuchos descem, a lâmina sai e o ferrolho fecha
g.anim('Recarga', { seconds: 2.6, cues: [[0.2, 'ferrolho_abre'], [0.86, 'lamina_encaixa'], [1.4, 'cartuchos_entram'], [2.1, 'ferrolho_fecha']] }, { ...fer([[0.05, 0], [0.3, 1], [2.05, 1], [2.14, 0]]), eixo_capsula: voo(0.24), ...g.stripper(66, 0.5), [nome]: [[0, { rx: 0, rz: 0 }], [0.35, { rx: 14, rz: 5 }], [1.9, { rx: 14, rz: 5 }], [2.4, { rx: 0, rz: 0 }]] });
g.anim('Regular a alça', { seconds: 1.8, cues: [[0.5, 'clique'], [1.4, 'clique']] }, { eixo_alca: [[0, { rz: 0 }], [0.4, { rz: -10 }], [1.3, { rz: -10 }], [1.7, { rz: 0 }]], eixo_cursor: [[0.4, { x: 0 }], [0.7, { x: 16 }], [1, { x: 16 }], [1.3, { x: 0 }]] });
g.anim('Trocar a trava', { seconds: 1.1, cues: [[0.2, 'seletor'], [0.8, 'seletor']] }, { eixo_trava: [[0, { rz: 0 }], [0.2, { rz: 26 }], [0.7, { rz: 26 }], [0.9, { rz: 0 }]] });
g.anim('Desmontar', { seconds: 4.4, cues: [[0.4, 'clique'], [3.9, 'clique']] }, { eixo_capsula: some, eixo_cao: [[0, { rz: 0 }], [0.3, { rz: 40 }], [3.9, { rz: 40 }], [4.2, { rz: 0 }]], eixo_tampa: [[0.3, { rz: 0, y: 0 }], [0.6, { rz: 0, y: -40 }], [3.4, { rz: 0, y: -40 }], [3.7, { rz: 0, y: 0 }]], eixo_cano: [[0.6, z], [1, { ...z, x: -30 }], [1.6, { ...z, x: -70, y: 60 }], [2.6, { ...z, x: -70, y: 60 }], [3.1, { ...z, x: -30 }], [3.5, z]] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ Cabo: 0.08 });
