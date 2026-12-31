// RPG-7, lança-foguetes de ombro de 40 mm com granada PG-7V de 85 mm. Tubo de 953 mm, 1340 mm com a granada. Milímetros, x = 0 na boca do tubo, y = 0 no eixo do tubo, +X para a frente.
const g = gun('RPG-7', { finish: 'Oxidado', stock: 'Faia', wear: 0.46 });
const M = g.metal(), W = g.furniture(), aco = g.steel('#8e9295', 0.3), esc = g.steel('#55585c', 0.42), preto = g.furniture('Baquelite');


/* ---------- tubo: câmara mais larga e bocal de trás aberto em sino ---------- */
let cano = g.turn([[0, 23], [-2, 25], [-18, 25], [-22, 23.4], [-250, 23.4], [-262, 24], [-300, 26], [-560, 26.4], [-640, 30], [-690, 31.6], [-740, 31], [-800, 27], [-842, 26], [-870, 28], [-905, 35], [-940, 46], [-950, 49], [-953, 48.4]].reverse(), { seg: 112 }).subtract(g.turn([[-960, 47.4], [-948, 45.6], [-905, 32.4], [-870, 25], [-842, 22], [-800, 22.4], [-740, 26], [-690, 26.6], [-640, 25], [-560, 20.6], [4, 20.4]], { seg: 88 }));
g.part('Cano', cano, g.brand(M, -520, 8, -24.6, 78, { look: 'linha', model: 'RPG-7', cal: '40', serial: 'FB-26-076' }));
g.part('Aro do bocal', g.turn([[-954, 49], [-953, 50.4], [-946, 50.4], [-944, 49]], { seg: 112, bore: 45 }), M);
g.part('Anel da boca', g.turn([[-34, 24.6], [-33, 26.4], [-24, 26.4], [-23, 24.6]], { seg: 96, bore: 22 }), M);

/* ---------- proteção de madeira contra o calor, em duas metades ---------- */
let mad = g.turn([[-742, 33.4], [-738, 37], [-700, 40.4], [-640, 40], [-520, 36], [-420, 35.4], [-372, 37], [-366, 34]], { seg: 128 }).subtract(g.turn([[-760, 31.4], [-690, 32], [-640, 30.4], [-560, 26.8], [-300, 26.4]], { seg: 88 }), g.both((s) => g.box(-760, -350, -0.4, 0.4, 8, { z: s * 40 })));
g.part('Proteção de madeira', mad.bevel({ width: 0.8, segments: 2, angle: 55 }), W);
g.part('Cintas da madeira', [[-724, 39.4], [-392, 37.6]].map(([x, r]) => g.turn([[x - 7, r - 0.6], [x - 6, r + 1.4], [x + 6, r + 1.4], [x + 7, r - 0.6]], { seg: 112, bore: r - 2.4 })).concat([[-724, 39.4], [-392, 37.6]].map(([x, r]) => g.box(x - 8, x + 8, -r - 6, -r + 1, 9, { r: 1.4 }))), M);

/* ---------- conjunto do gatilho e punhos ---------- */
g.part('Caixa do gatilho', [g.plate(shape([[-228, -20], [-228, -44], [-240, -52], [-316, -52], [-332, -44], [-332, -20]]).round(3), 26, { b: 2, seg: 4 }).subtract(g.box(-292, -254, -70, -36, 8)), g.strip([[-240, -48], [-242, -70], [-252, -84], [-290, -84], [-302, -74], [-306, -48]], 3, 15, { smooth: 8, b: 1 })], M);
g.part('Pinos da caixa', [[-236, -38], [-322, -34], [-300, -40]].map(([x, y]) => g.pin(x, y, 3.4, 27.6, { b: 0.7 })), esc);
g.part('Punho', g.post([[-156, -350, -318, 28, 2.6], [-152, -352, -315, 32, 2.6], [-120, -346, -309, 34, 2.6], [-86, -334, -298, 33, 2.6], [-64, -328, -292, 31, 2.7], [-50, -330, -290, 27, 3]], { cap: [2.6, 0], steps: 8, seg: 80 }), g.grip(preto, 'lines', [[-326, -66], [-298, -66], [-314, -146], [-346, -146]], { pitch: 3, depth: 0.7, angle: 0 }));
g.part('Gatilho', g.trigger(-270, -46, { h: 30, w: 7, curve: 7, d: 7 }), aco);
g.part('Cão', g.plate(smooth2([[-324, -36], [-330, -28], [-340, -24], [-350, -26], [-354, -32], [-346, -36], [-338, -42], [-328, -46]], 5, true), 9, { b: 1.8, seg: 4 }), aco);
g.part('Trava', g.pin(-292, -44, 4.6, 32, { b: 1.2 }), esc);
g.part('Punho traseiro', g.post([[-150, -462, -430, 28, 2.6], [-146, -464, -428, 32, 2.6], [-100, -462, -430, 33, 2.6], [-60, -458, -434, 30, 2.6], [-46, -462, -430, 28, 3], [-32, -468, -424, 26, 3]], { cap: [2.6, 0], steps: 8, seg: 80 }), g.grip(preto, 'lines', [[-460, -60], [-432, -60], [-432, -142], [-460, -142]], { pitch: 3, depth: 0.7, angle: 0 }));
g.part('Base do punho traseiro', g.bar(circle(39.4, 88).subtract(circle(35, 72)).union(rect(26, 12).move(0, -38)), -466, -426, { b: 1.2 }), M);

/* ---------- miras de ferro que dobram e suporte da luneta ---------- */
g.part('Base da massa', g.bar(circle(27.2, 80).subtract(circle(23.2, 72)).union(rect(14, 10).move(0, 29).subtract(circle(23.2, 72))), -78, -52, { b: 1 }), M);
g.part('Massa de mira', [g.plate([[-70, 28], [-72, 62], [-68, 82], [-62, 82], [-60, 62], [-60, 28]], 9, { r: 1.6, b: 1 }).subtract(g.box(-80, -50, 60, 78, 5.4)), g.plate([[-67, 58], [-66.6, 74], [-64.4, 74], [-64, 58]], 1.8, { b: 0.3 })], M);
g.part('Base da alça', g.bar(circle(28.6, 80).subtract(circle(24.6, 72)).union(rect(18, 10).move(0, 30).subtract(circle(24.6, 72))), -262, -226, { b: 1 }), M);
g.part('Alça de mira', [g.plate([[-250, 30], [-250, 88], [-247, 90], [-243, 90], [-240, 88], [-240, 30]], 20, { r: 1, b: 0.8 }).subtract(g.box(-260, -230, 42, 82, 12, { r: 2 })), g.box(-252, -238, 60, 70, 25, { r: 1.4 }).subtract(g.box(-260, -230, 64, 74, 2.4)), g.pin(-245, 34, 2.4, 22, { b: 0.5 })], aco);
g.part('Trilho da luneta', [g.box(-336, -272, 2, 14, 7, { z: -27, r: 1 }), g.plate([[-334, -4], [-334, 18], [-274, 18], [-274, -4]], 4, { r: 1.4, b: 0.8, z: -32 }), g.box(-330, -278, 14, 18, 10, { z: -30, r: 0.8 })], M);
// luneta PGO-7: corpo baixo com ocular de borracha inclinada
const LZ = -44, LY = 62;
g.part('Suporte da luneta', [g.plate([[-326, -2], [-330, 40], [-322, 48], [-284, 48], [-278, 40], [-282, -2]], 7, { r: 3, b: 1.4, z: -38 }), g.box(-318, -290, -8, 2, 12, { z: -41, r: 2 })], M);
g.part('Luneta', [g.turn([[-392, 15], [-390, 17], [-352, 17], [-346, 19], [-268, 19], [-262, 17.4], [-236, 17.4], [-232, 20], [-206, 20], [-204, 18.6]], { y: LY, z: LZ, seg: 80 }).subtract(g.turn([[-394, 12.4], [-388, 12.4]], { y: LY, z: LZ, seg: 56 }), g.turn([[-214, 16], [-200, 16.4]], { y: LY, z: LZ, seg: 56 })), g.box(-340, -274, 42, 82, 34, { z: LZ, r: 5 })], g.metal('Verde'));
g.part('Ocular de borracha', g.turn([[-424, 21], [-420, 22.4], [-406, 19], [-396, 18.4], [-386, 18.4], [-384, 17.4]], { y: LY, z: LZ, seg: 72, bore: 14.5 }), g.rubber());
g.part('Torres da luneta', [g.turn([[0, 10], [1, 11], [9, 11], [10, 9.6]], { seg: 56 }).rotate(0, 0, 90).move(-306, 81, LZ), g.turn([[0, 10], [1, 11], [8, 11], [9, 9.6]], { seg: 56 }).rotate(0, 90, 0).move(-306, LY, LZ - 15)], g.knurl(esc, -318, -294, 11, { y: 86, pitch: 1.6 }));
g.part('Lentes', [g.turn([[-391, 12.4], [-389.6, 12.4]], { y: LY, z: LZ, seg: 56 }), g.turn([[-212, 16], [-210, 16]], { y: LY, z: LZ, seg: 56 })], g.lens());

/* ---------- granada PG-7V: ogiva, espoleta, motor e carga dentro do tubo ---------- */
const oliva = g.metal('Verde');
g.part('Ogiva', g.turn([[16, 21], [22, 22.4], [40, 24], [60, 30], [96, 41], [104, 42.4], [140, 42.5], [150, 41.6], [250, 21], [318, 13.4], [330, 13]], { seg: 128 }), oliva);
g.part('Cinta da ogiva', g.turn([[106, 42.3], [107, 43.1], [138, 43.1], [139, 42.3]], { seg: 128, bore: 41 }), esc);
g.part('Espoleta', [g.turn([[328, 13], [329, 14], [344, 14], [346, 12.6], [372, 10.6], [380, 8], [386, 7.6], [387, 5]], { seg: 72 })], g.knurl(aco, 330, 343, 14, { pitch: 1.6 }));
g.part('Motor do foguete', [g.turn([[-300, 17], [-296, 19.6], [-6, 19.8], [2, 19.8], [6, 22], [17, 22], [18, 20.6]], { seg: 88 }), ...Array.from({ length: 6 }, (_, i) => g.turn([[0, 3.4], [5, 4], [6, 3]], { seg: 28 }).rotate(0, 0, 0).move(4, 0, 0).rotate(0, 0, 78).move(12, 20, 0).rotate(i * 60, 0, 0))], g.metal('Areia'));
g.part('Carga de lançamento', g.turn([[-640, 9], [-636, 17], [-630, 18.6], [-312, 18.6], [-306, 17], [-298, 14]], { seg: 72 }), mat({ color: '#b79a6a', rough: 0.85 }).name('Papelão da carga'));
g.part('Aletas', Array.from({ length: 4 }, (_, i) => g.plate([[-400, 15], [-400, 18.9], [-310, 18.9], [-304, 15]], 1.2, { b: 0.2 }).rotate(i * 90 + 45, 0, 0)), aco);
g.part('Bandoleira', [g.wire([[-40, -26, 0], [-44, -36, 9], [-52, -40, 9], [-52, -40, -9], [-44, -36, -9]], 2, { closed: true }), g.wire([[-846, -26, 0], [-850, -36, 9], [-858, -40, 9], [-858, -40, -9], [-850, -36, -9]], 2, { closed: true })], M);

/* ---------- partes móveis ---------- */
g.joint('eixo_granada', 0, 0, 0, ['Ogiva', 'Cinta da ogiva', 'Espoleta', 'Motor do foguete', 'Carga de lançamento', 'Aletas']);
g.joint('eixo_gatilho', -274, -48, 0, ['Gatilho']); g.joint('eixo_cao', -330, -38, 0, ['Cão']); g.joint('eixo_trava', -292, -44, 0, ['Trava']);
g.joint('eixo_massa', -65, 32, 0, ['Massa de mira']); g.joint('eixo_alca', -245, 34, 0, ['Alça de mira']);
g.joint('eixo_luneta', -306, 8, LZ, ['Suporte da luneta', 'Luneta', 'Ocular de borracha', 'Torres da luneta', 'Lentes']);
g.socket('soquete_boca', 388, 0); g.socket('soquete_sopro', -954, 0); g.socket('soquete_mira', -424, LY, LZ); g.socket('soquete_mao_direita', -320, -104); g.socket('soquete_mao_esquerda', -446, -98); g.socket('soquete_ombro', -560, -40);
const A = g.group.name, Z = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
const carrega = (t) => ({ eixo_granada: [[t, { ...Z, x: 760, y: -420, rz: 26, show: true, ease: 'passo' }], [t + 0.7, { ...Z, x: 700, y: -30, rz: 3, show: true }], [t + 0.95, { ...Z, x: 650, show: true }], [t + 1.7, { ...Z, x: 14, rx: 24, show: true }], [t + 2, { ...Z, show: true }]] });
const cao = (t) => ({ eixo_cao: [[t, { rz: 0 }], [t + 0.2, { rz: -52 }], [t + 0.34, { rz: -52 }], [t + 0.5, { rz: 0 }]] });
g.anim('Atirar', { seconds: 1.4, cues: [[0.08, 'tiro']] }, { eixo_gatilho: [[0, { rz: 0 }], [0.06, { rz: -14 }], [0.4, { rz: -14 }], [0.55, { rz: 0 }]], eixo_granada: [[0.08, { ...Z, show: true }], [0.2, { ...Z, x: 1500, show: true, ease: 'linear' }], [0.21, { ...Z, x: 1500, show: false, ease: 'passo' }], [1.38, { ...Z, show: false, ease: 'passo' }], [1.4, { ...Z, show: true, ease: 'passo' }]], [A]: [[0.06, { x: 0, y: 0, rz: 0 }], [0.13, { x: 9, y: 5, rz: 2.6 }], [0.3, { x: -7, y: 1, rz: 1 }], [0.75, { x: 0, y: 0, rz: 0 }]] });
g.anim('Recarga', { seconds: 3.4, cues: [[1, 'carregador_entra'], [2.02, 'clique'], [2.5, 'cao']] }, { ...carrega(0.1), ...cao(2.4), [A]: [[0, { rz: 0, y: 0 }], [0.4, { rz: -12, y: -30 }], [2.3, { rz: -12, y: -30 }], [3, { rz: 0, y: 0 }]] });
g.anim('Armar o cão', { seconds: 0.7, cues: [[0.2, 'cao']] }, cao(0.05));
g.anim('Colocar a granada', { seconds: 2.3, cues: [[1, 'carregador_entra'], [2.02, 'clique']] }, carrega(0.1));
g.anim('Dobrar as miras', { seconds: 2, cues: [[0.3, 'clique'], [1.7, 'clique']] }, { eixo_massa: [[0, { rz: 0 }], [0.4, { rz: -88 }], [1.2, { rz: -88 }], [1.6, { rz: 0 }]], eixo_alca: [[0.1, { rz: 0 }], [0.5, { rz: 88 }], [1.3, { rz: 88 }], [1.7, { rz: 0 }]] });
g.anim('Tirar a luneta', { seconds: 2.6, cues: [[0.2, 'clique'], [2.4, 'clique']] }, { eixo_luneta: [[0.1, Z], [0.5, { ...Z, x: -70 }], [1, { ...Z, x: -90, z: -90 }], [1.5, { ...Z, x: -90, z: -90 }], [2, { ...Z, x: -70 }], [2.4, Z]] });
