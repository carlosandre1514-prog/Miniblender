// M134, metralhadora de seis canos giratórios movida a motor elétrico, em versão de mão com alça por cima e cofre de munição. 7,62x51 mm, 940 mm de comprimento, canos de 559 mm. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do feixe de canos.
const g = gun('M134 Minigun', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.36 });
const M = g.metal(), P = g.furniture(), aco = g.steel('#8e9295', 0.28), esc = g.steel('#55585c', 0.42), claro = g.metal('Inox'), RC = 30;
const roda = (n, f) => Array.from({ length: n }, (_, i) => f(i).rotate((i * 360) / n, 0, 0));

/* ---------- feixe de seis canos que gira ---------- */
const um = g.turn([[-24, 9], [8, 9], [12, 11], [40, 11], [60, 9.6], [180, 8.6], [500, 7.8], [532, 7.8], [533, 9.4], [558, 9.4], [559, 8.6]], { y: RC, seg: 48 }).subtract(g.turn([[-30, 3.9], [556, 3.9], [562, 5.2]], { y: RC, seg: 32 }));
g.part('Cano', roda(6, () => um), M);
const disco = (x0, x1, r, furo) => g.turn([[x0, r - 1.2], [x0 + 1.2, r], [x1 - 1.2, r], [x1, r - 1.2]], { seg: 112 }).subtract(...roda(6, () => g.turn([[x0 - 4, furo], [x1 + 4, furo]], { y: RC, seg: 40 })), ...roda(6, () => g.turn([[x0 - 4, 5], [x1 + 4, 5]], { y: RC - 3, seg: 28 }).rotate(30, 0, 0)));
g.part('Discos dos canos', [disco(188, 200, 43, 8.7), disco(356, 368, 43, 8.3), disco(504, 522, 43.4, 7.9)], claro);
g.part('Eixo central', [g.turn([[-20, 12], [500, 12], [524, 12], [530, 9], [532, 5]], { seg: 56 }), g.screw(0, 0, 0, 7, 'hex', 0).rotate(0, 90, 0).move(531, 0, 0)], esc);
g.part('Rotor', [g.turn([[-30, 40], [-4, 43], [18, 43], [22, 40], [26, 26]], { seg: 112 }).subtract(...roda(6, () => g.turn([[-40, 11.2], [40, 11.2]], { y: RC, seg: 40 }))), ...roda(6, () => g.pin(0, 0, 3, 5, { b: 0.6 }).rotate(90, 0, 0).move(8, 43, 0).rotate(30, 0, 0))], M);

/* ---------- caixa, motor, embreagem ---------- */
g.part('Caixa', [g.turn([[-222, 46], [-218, 50], [-206, 50], [-204, 47], [-150, 47], [-148, 51], [-128, 51], [-126, 48], [-44, 48], [-42, 53], [-12, 53], [-8, 50], [-6, 47]], { seg: 128 }).subtract(g.turn([[-26, 44.4], [0, 44.4]], { seg: 96 }), g.box(-142, -56, 20, 70, 60, { z: -34, r: 3 }).intersect(g.turn([[-150, 60], [-50, 60]], { seg: 64 }))), ...roda(8, () => g.turn([[0, 3.4], [4, 3.4]], { seg: 6 }).move(-205, 44, 0)), ...roda(10, () => g.turn([[0, 3], [3.4, 3]], { seg: 6 }).move(-9, 48.5, 0))], g.brand(M, -90, -8, 47.4, 70, { look: 'linha', model: 'M134', cal: '7,62x51', serial: 'FB-26-079' }));
g.part('Placa traseira', [g.turn([[-246, 36], [-244, 40], [-226, 44], [-220, 44]], { seg: 112 }), g.turn([[-256, 16], [-254, 18], [-244, 18]], { seg: 64 }), ...roda(6, () => g.screw(0, 0, 0, 4, 'hex', 10).rotate(0, -90, 0).move(-246.4, 29, 0))], M);
g.part('Motor elétrico', [g.turn([[-236, 24], [-233, 27], [-160, 27], [-157, 29], [-140, 29], [-137, 26], [-126, 22]], { y: 58, z: 40, seg: 88 }), ...Array.from({ length: 7 }, (_, i) => g.turn([[-226 + i * 9, 28.6], [-222 + i * 9, 28.6]], { y: 58, z: 40, seg: 72, bore: 26 })), g.box(-206, -150, 20, 50, 26, { z: 34, r: 4 })], esc);
g.part('Tampa das engrenagens', g.bar(circle(27, 72).move(40, 58).union(circle(40, 88).move(0, 20)).union(shape([[8, 82], [44, 84], [62, 42], [38, 6]])).round(4), -140, -124, { b: 2, seg: 4 }), M);
g.part('Cabos do motor', [g.wire(smooth2([[-236, 62], [-262, 66], [-284, 58], [-292, 30]], 6).map(([x, y]) => [x, y, 40]).concat([[-296, 14, 34], [-292, 0, 22]]), 4, { seg: 24 }), g.wire(smooth2([[-236, 50], [-256, 52], [-274, 42], [-280, 22]], 6).map(([x, y]) => [x, y, 34]).concat([[-284, 6, 26], [-282, -6, 14]]), 4, { seg: 24 })], g.rubber('#17181a'));

/* ---------- alimentador à esquerda, com tampa e saída de cápsulas embaixo ---------- */
g.part('Alimentador', [g.bar(shape([[-26, 34], [-44, 52], [-86, 50], [-92, 40], [-92, 14], [-84, 8], [-46, 10], [-30, 20]]).round(5), -146, -52, { b: 3, seg: 4 }).subtract(g.bar(shape([[-34, 40], [-100, 42], [-100, 18], [-40, 20]]).round(2), -140, -60, { b: 0 })), ...Array.from({ length: 5 }, (_, i) => g.box(-136 + i * 17, -128 + i * 17, 48, 54, 34, { z: -66, r: 1.4 }))], M);
g.part('Tampa do alimentador', [g.plate([[-144, 51], [-144, 58], [-138, 61], [-62, 61], [-54, 57], [-54, 51]], 42, { r: 2, b: 2, z: -65 }), g.pin(-99, 54, 3.4, 48, { b: 0.7 }).move(0, 0, -65)], M);
g.part('Saída das cápsulas', g.bar(shape([[-52, -22], [-22, -44], [-32, -74], [-66, -66], [-74, -44]]).round(5), -140, -58, { b: 2 }).subtract(g.bar(shape([[-46, -30], [-28, -44], [-36, -90], [-66, -90], [-66, -46]]).round(3), -134, -64, { b: 0 })), M);

/* ---------- cofre de munição, calha e cinta ---------- */
const bal = { r: 5.97, len: 51.2, bullet: 3.92, tip: 18, neck: 4.4 }, cam = [[-44, 29], [-64, 30], [-86, 30], [-108, 24], [-120, 6], [-122, -30], [-116, -70]];
const na = g.belt(-134, cam, { ...bal, pitch: 13.6, n: 3 }), pe = g.belt(-134, cam, { ...bal, pitch: 13.6, skip: 3 });
g.part('Estojos na bandeja', na.shell, g.brass()); g.part('Balas na bandeja', na.bullet, g.copper()); g.part('Elos na bandeja', na.link, g.metal('Fosfatizado', 0.1));
g.part('Estojos da cinta', pe.shell, g.brass()); g.part('Balas da cinta', pe.bullet, g.copper()); g.part('Elos da cinta', pe.link, g.metal('Fosfatizado', 0.1));
let cofre = g.box(-196, -14, -196, -58, 92, { z: -104, r: 8 }).subtract(g.box(-190, -20, -190, -40, 86, { z: -104, r: 5 }), g.both((s) => g.box(-176, -34, -176, -84, 4, { z: -104 + s * 46.6, r: 10 })));
g.part('Cofre de munição', cofre.bevel({ width: 0.8, segments: 2, angle: 52 }), g.metal('Verde', 0.42));
g.part('Tampa do cofre', [g.box(-200, -10, -62, -52, 97, { z: -104, r: 3 }).subtract(g.box(-146, -62, -80, -30, 34, { z: -119 })), g.box(-122, -88, -56, -44, 12, { z: -76, r: 2 }), g.box(-206, -198, -96, -56, 24, { z: -104, r: 2 }), g.wire([[-130, -53, -72], [-128, -40, -72], [-122, -35, -72], [-88, -35, -72], [-82, -40, -72], [-80, -53, -72]], 2.6, { seg: 20 })], g.metal('Verde', 0.42));
g.part('Suporte do cofre', [g.plate([[-184, -34], [-184, -56], [-170, -70], [-44, -70], [-30, -56], [-30, -34]], 6, { r: 3, b: 1.4, z: -53 }).subtract(g.box(-160, -54, -62, -44, 20, { z: -53, r: 4 })), g.box(-180, -34, -44, -30, 24, { z: -42, r: 3 })], M);

/* ---------- alça por cima, punho traseiro com gatilho e guarda ---------- */
g.part('Alça de transporte', [...[-184, -26].map((x) => g.plate([[x - 9, 44], [x - 9, 96], [x - 3, 106], [x + 9, 106], [x + 9, 44]], 14, { r: 3, b: 2 })), g.turn([[-190, 9], [-188, 11], [-22, 11], [-20, 9]], { y: 104, seg: 48 })], M);
g.part('Borracha da alça', g.turn([[-166, 13], [-164, 14.6], [-48, 14.6], [-46, 13]], { y: 104, seg: 64, bore: 10.6 }), g.knurl(g.rubber('#1b1c1d'), -162, -50, 14.6, { y: 104, pitch: 3 }));
g.part('Braço traseiro', [g.plate(shape([[-222, -10], [-222, -44], [-250, -52], [-330, -52], [-352, -40], [-354, -16], [-344, -6], [-256, -6]]).round(6), 32, { b: 4, seg: 5 }), g.box(-250, -226, -34, 20, 30, { r: 3 })], M);
g.part('Punho', g.post([[-172, -366, -330, 30, 2.6], [-168, -368, -327, 34, 2.6], [-130, -360, -320, 36, 2.6], [-90, -346, -308, 35, 2.6], [-66, -340, -301, 33, 2.7], [-48, -344, -300, 31, 3]], { cap: [2.6, 0], steps: 8, seg: 80 }), g.grip(P, 'stipple', [[-338, -68], [-308, -70], [-328, -162], [-360, -162]], { pitch: 1.6, depth: 0.4, border: false }));
g.part('Guarda-mato', g.strip([[-240, -48], [-242, -74], [-252, -92], [-300, -92], [-316, -82]], 4, 18, { smooth: 8, b: 1.4 }), M);
g.part('Gatilho', g.trigger(-272, -48, { h: 34, w: 9, curve: 7, d: 8 }), aco);
g.part('Trava', [g.plate([[-258, -22], [-282, -20], [-288, -25], [-282, -30], [-258, -30]], 4, { r: 2.4, b: 1.2, z: -18 }), g.pin(-262, -26, 5, 6, { b: 1 }).move(0, 0, -16)], mat('plastic', { color: '#b3261c', rough: 0.42 }).name('Plástico vermelho'));
g.part('Massa de mira', [g.plate([[-34, 106], [-32, 128], [-28, 131], [-23, 131], [-19, 128], [-16, 106]], 10, { r: 1.4, b: 1 }).subtract(g.box(-40, -10, 120, 140, 6)), g.box(-27, -25, 112, 128, 1.6)], M);
g.part('Alça de mira', g.plate([[-192, 106], [-190, 128], [-186, 131], [-181, 131], [-178, 128], [-176, 106]], 14, { r: 1.4, b: 1 }).subtract(g.box(-200, -170, 122, 140, 3)), M);
g.part('Cápsula', g.cartridge('7.62x51', -124, 0).shell, g.brass());

/* ---------- partes móveis: o feixe gira de verdade ---------- */
g.joint('eixo_canos', 0, 0, 0, ['Cano', 'Discos dos canos', 'Eixo central', 'Rotor']);
g.joint('eixo_cinta', -134, 30, -60, ['Estojos na bandeja', 'Balas na bandeja', 'Elos na bandeja']); g.joint('eixo_cinta_desce', -134, -10, -120, ['Estojos da cinta', 'Balas da cinta', 'Elos da cinta']);
g.joint('eixo_tampa_cofre', -104, -56, -150, ['Tampa do cofre']); g.joint('eixo_carregador', -104, -60, -104, ['Cofre de munição', 'eixo_tampa_cofre', 'eixo_cinta', 'eixo_cinta_desce']);
g.joint('eixo_tampa', -99, 54, -86, ['Tampa do alimentador']); g.joint('eixo_gatilho', -276, -48, 0, ['Gatilho']); g.joint('eixo_trava', -262, -26, -18, ['Trava']); g.joint('eixo_capsula', -100, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 560, RC); g.socket('soquete_ejecao', -98, -74, -48); g.socket('soquete_mira', -184, 124); g.socket('soquete_mao_direita', -336, -110); g.socket('soquete_mao_esquerda', -106, 104);
const A = g.group.name, Z = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
const treme = (a, b) => { const L = [[a, { x: 0, y: 0, rz: 0 }]]; for (let t = a + 0.05, k = 0; t < b; t += 0.05, k++) L.push([+t.toFixed(3), { x: k % 2 ? -3 : -6, y: k % 3 ? 0.6 : -0.4, rz: k % 2 ? 0.3 : 0.7 }]); L.push([b + 0.12, { x: 0, y: 0, rz: 0 }]); return L; };
const caps = (t) => [[t, { ...Z, show: true, ease: 'passo' }], [t + 0.03, { ...Z, y: -60, z: -44, show: true }], [t + 0.2, { ...Z, x: -30, y: -200, z: -90, ry: 140, rz: 90, show: true }], [t + 0.36, { ...Z, x: -60, y: -460, z: -130, ry: 300, rz: 220, show: true }], [t + 0.37, { ...Z, show: false, ease: 'passo' }]];
g.anim('Atirar', { seconds: 0.7, cues: [[0.1, 'tiro']] }, { eixo_canos: [[0, { rx: 0 }], [0.5, { rx: 120, ease: 'sai' }], [0.51, { rx: 0, ease: 'passo' }]], eixo_gatilho: [[0, { rz: 0 }], [0.06, { rz: -12 }], [0.3, { rz: -12 }], [0.4, { rz: 0 }]], eixo_capsula: [[0, { ...Z, show: false }], ...caps(0.1), [0.69, { ...Z, show: false, ease: 'passo' }], [0.7, { ...Z, show: true, ease: 'passo' }]], [A]: treme(0.08, 0.2) });
g.anim('Rajada', { seconds: 3, cues: Array.from({ length: 30 }, (_, i) => [+(0.55 + i * 0.05).toFixed(2), 'tiro']) }, { eixo_canos: [[0, { rx: 0 }], [0.55, { rx: 360, ease: 'entra' }], [2.05, { rx: 360 * 7, ease: 'linear' }], [2.95, { rx: 360 * 9, ease: 'sai' }], [2.96, { rx: 0, ease: 'passo' }]], eixo_gatilho: [[0, { rz: 0 }], [0.08, { rz: -12 }], [2, { rz: -12 }], [2.1, { rz: 0 }]], eixo_cinta: Array.from({ length: 16 }, (_, i) => [[+(0.55 + i * 0.1).toFixed(2), Z], [+(0.64 + i * 0.1).toFixed(2), { ...Z, z: 13.6, ease: 'linear' }], [+(0.645 + i * 0.1).toFixed(3), { ...Z, ease: 'passo' }]]).flat(), eixo_capsula: [[0, { ...Z, show: false }], ...[0.55, 0.95, 1.35, 1.75].flatMap(caps), [2.98, { ...Z, show: false, ease: 'passo' }], [3, { ...Z, show: true, ease: 'passo' }]], [A]: treme(0.55, 2.05) });
g.anim('Girar os canos', { seconds: 2.4 }, { eixo_canos: [[0, { rx: 0 }], [0.7, { rx: 360, ease: 'entra' }], [1.4, { rx: 1440, ease: 'linear' }], [2.36, { rx: 2160, ease: 'sai' }], [2.38, { rx: 0, ease: 'passo' }]] });
const FORA = { ...Z, y: -460, z: -90, rx: -14 };
const abreT = { eixo_tampa: [[0, { rx: 0 }], [0.3, { rx: -96 }], [3.1, { rx: -96 }], [3.4, { rx: 0 }]] };
g.anim('Tirar o carregador', { seconds: 1.1, cues: [[0.2, 'clique'], [0.4, 'carregador_sai']] }, { eixo_carregador: [[0.2, Z], [0.45, { ...Z, y: -26, z: -20 }], [1.1, FORA]] });
g.anim('Colocar o carregador', { seconds: 1.1, cues: [[0.8, 'carregador_entra']] }, { eixo_carregador: [[0, FORA], [0.6, { ...Z, y: -26, z: -20 }], [0.85, Z]] });
g.anim('Recarga', { seconds: 3.8, cues: [[0.15, 'tampa_abre'], [0.6, 'carregador_sai'], [2.35, 'carregador_entra'], [3.38, 'tampa_fecha']] }, { ...abreT, eixo_carregador: [[0.4, Z], [0.65, { ...Z, y: -26, z: -20 }], [1.2, FORA], [1.6, FORA], [2.1, { ...Z, y: -26, z: -20 }], [2.4, Z]], [A]: [[0, { rx: 0, rz: 0 }], [0.4, { rx: 14, rz: 8 }], [3, { rx: 14, rz: 8 }], [3.6, { rx: 0, rz: 0 }]] });
g.anim('Trocar a trava', { seconds: 0.9, cues: [[0.15, 'clique'], [0.7, 'clique']] }, { eixo_trava: [[0, { rz: 0 }], [0.18, { rz: 60 }], [0.6, { rz: 60 }], [0.8, { rz: 0 }]] });
g.anim('Abrir o alimentador', { seconds: 1.6, cues: [[0.1, 'tampa_abre'], [1.35, 'tampa_fecha']] }, { eixo_tampa: [[0, { rx: 0 }], [0.35, { rx: -96 }], [1.05, { rx: -96 }], [1.4, { rx: 0 }]] });
