// M79, lança-granadas de 40 mm de cano basculante. 731 mm de comprimento, cano de 356 mm, 1 tiro. Milímetros, x = 0 na frente da báscula (atrás da culatra o cano entra 0), y = 0 no eixo do cano.
const g = gun('M79', { finish: 'Fosfatizado', stock: 'Nogueira', wear: 0.4 });
const M = g.metal(), W = g.furniture(), aco = g.steel('#a0a3a6', 0.28), esc = g.steel('#55585c', 0.42), HX = 34, HY = -32;

/* ---------- cano de alumínio com raias e guia da alça ---------- */
let cano = g.turn([[0, 26], [2, 27.4], [60, 27.4], [70, 25.4], [120, 23.6], [340, 23.2], [354, 23.2], [356, 22.2]], { seg: 128 }).subtract(g.turn([[-4, 22.4], [46, 22.4], [50, 20.4], [360, 20.4]], { seg: 96 }), ...Array.from({ length: 6 }, (_, i) => g.box(50, 360, 19.6, 21.1, 5).rotate(i * 60, 0, 0)), g.turn([[-4, 24.4], [1.6, 24.4]], { seg: 88 }));
g.part('Cano', cano, g.brand(M, 206, 5, -22.4, 70, { look: 'linha', model: 'M79', cal: '40', serial: 'FB-26-077' }));
g.part('Trava do cano', [g.plate([[4, 24], [4, 31], [22, 31], [26, 25]], 14, { r: 1.4, b: 1 }).subtract(g.box(8, 16, 28.4, 40, 20)), g.plate([[6, -24], [6, -38], [22, -44], [44, -40], [50, -26]], 16, { r: 3, b: 1.2 })], M);
g.part('Base da alça', [g.plate([[96, 21], [96, 30], [204, 30], [204, 21]], 13, { r: 1, b: 0.8 }), g.pin(106, 30, 3, 24, { b: 0.6 })], M);
g.part('Alça de mira', [g.box(102, 200, 30, 33, 22, { r: 1.2 }).subtract(g.box(116, 188, 20, 40, 12, { r: 2 })), g.box(192, 200, 30, 38, 22, { r: 1 }).subtract(g.box(180, 210, 34, 44, 3)), ...Array.from({ length: 8 }, (_, i) => g.both((s) => g.box(120 + i * 8.6, 121 + i * 8.6, 32.6, 33.5, 3.4, { z: s * 8.6 })))], aco);
g.part('Cursor da alça', [g.box(140, 154, 28.6, 34.8, 26, { r: 0.7 }).subtract(g.box(130, 160, 28, 33.2, 22.2)), g.both((s) => g.pin(147, 32, 4.4, 4, { b: 0.8 }).move(0, 0, s * 14))], M);
g.part('Massa de mira', [g.plate([[322, 22], [324, 27], [350, 27], [352, 22]], 12, { r: 1, b: 0.8 }), g.both((s) => g.plate([[328, 26], [331, 40], [343, 40], [347, 26]], 2.2, { r: 2, b: 0.7, z: s * 5 })), g.plate([[334, 26], [335, 38], [338, 38], [341, 26]], 2, { b: 0.3 })], M);
let gm = g.body([[60, -12, -46, 44, 2.8, 2.3], [70, -8, -52, 53, 2.8, 2.3], [150, -7, -52, 53, 2.8, 2.3], [230, -8, -46, 49, 2.8, 2.3], [244, -10, -42, 42, 2.8, 2.3]], { cap: [3, 4], steps: 8, seg: 112 }).subtract(g.turn([[50, 27.8], [64, 27.8], [74, 25.6], [122, 23.8], [260, 23.4]], { seg: 80 }));
g.part('Guarda-mão', gm.bevel({ width: 0.7, segments: 2, angle: 54 }), W);
g.part('Argola dianteira', [g.box(226, 236, -52, -40, 10, { r: 1.4 }), g.wire([[231, -49, -6], [231, -52, -15], [231, -62, -15], [231, -62, 15], [231, -52, 15], [231, -49, 6]], 1.8)], M);

/* ---------- báscula ---------- */
let bs = g.plate(shape([[30, -22], [44, -30], [44, -42], [34, -50], [-10, -54], [-70, -52], [-96, -44], [-96, 0], [-88, 14], [-66, 24], [-34, 30], [-2, 30], [-2, -22]]).round(4), 48, { b: 5, seg: 6 }).subtract(g.box(-2, 60, -48, 60, 17), g.turn([[-3, 28.2], [80, 28.2]], { seg: 96 }), g.box(-90, -40, 14, 40, 16, { r: 2 }));
g.part('Báscula', bs.bevel({ width: 0.4, segments: 2, angle: 48 }), M);
g.part('Placa da culatra', [g.turn([[-3.6, 24], [-1, 24]], { seg: 96 }), g.turn([[-2, 3], [0.4, 2.4], [0.8, 1.4]], { seg: 28 })], aco);
g.part('Pino da báscula', g.pin(HX, HY, 6, 51, { b: 1.2 }), esc);
g.part('Parafusos da báscula', [[-24, -36, 4], [-74, -30, 4], [-60, 6, 3.2]].flatMap(([x, y, r]) => [1, -1].map((s) => g.screw(x, y, s * 23.6, r, 'slot', 35))), esc);
g.part('Chave de abrir', [g.plate(shape([[-28, 27], [-36, 35], [-60, 33], [-92, 24], [-96, 19], [-90, 17], [-62, 24], [-40, 26]]).round(2), 14, { b: 2, seg: 4 }), g.pin(-34, 30, 5, 18, { b: 1 })], g.knurl(M, -94, -76, 10, { y: 14, pitch: 1.8 }));
g.part('Trava de segurança', g.plate([[-98, 4], [-100, 13], [-122, 9], [-124, 4], [-112, 2]], 12, { r: 1.6, b: 1.2 }), aco);
g.part('Guarda-mato', g.strip([[-8, -52], [-11, -72], [-22, -88], [-44, -93], [-84, -90], [-96, -76], [-102, -52]], 3, 15, { smooth: 9, b: 1 }), M);
g.part('Gatilho', g.trigger(-46, -50, { h: 32, w: 8, curve: 7, d: 7 }), aco);

/* ---------- coronha de madeira com soleira de borracha ---------- */
let cor = g.body([[-358, -44, -166, 38, 2.5, 2.4], [-350, -42, -167, 43, 2.5, 2.4], [-300, -34, -148, 45, 2.5, 2.4], [-240, -27, -122, 45, 2.5, 2.4], [-200, -22, -103, 43, 2.5, 2.4], [-180, -18, -100, 42, 2.5, 2.4], [-162, -14, -98, 41, 2.5, 2.4], [-144, -7, -84, 40, 2.5, 2.4], [-124, 0, -64, 41, 2.6, 2.6], [-95.4, 8, -50, 45, 3.2, 3.2]], { cap: [0.6, 0.6], steps: 8, seg: 112 });
g.part('Coronha', cor.bevel({ width: 0.6, segments: 2, angle: 58 }), W);
g.part('Soleira', g.body([[-375, -48, -166, 38, 2.4, 2.4], [-372, -46, -169, 42, 2.4, 2.4], [-357.6, -43, -168, 43.4, 2.4, 2.4]], { steps: 6, seg: 112 }).subtract(...Array.from({ length: 9 }, (_, i) => g.box(-369, -361, -156 + i * 12, -149 + i * 12, 80, { r: 2.6 }))).bevel({ width: 0.5, segments: 2, angle: 55 }), g.rubber());
g.part('Argola traseira', [g.box(-310, -298, -156, -146, 10, { r: 1.4 }), g.wire([[-304, -153, -6], [-304, -157, -15], [-304, -167, -15], [-304, -167, 15], [-304, -157, 15], [-304, -153, 6]], 1.8)], M);

/* ---------- granada de 40 mm e estojo vazio ---------- */
const ouro = mat({ color: '#c9962c', rough: 0.34, metal: 0.55 }).name('Ogiva dourada'), estojo = [[0, 20], [0.6, 21.6], [2.6, 21.6], [3, 20.4], [4.4, 20.4], [5, 21.2], [45, 21.2], [46, 20.4]];
g.part('Estojo', g.turn(estojo, { seg: 88 }).subtract(g.turn([[-1, 5], [0.6, 5]], { seg: 40 })), g.metal('Inox'));
g.part('Granada', [g.turn([[44, 20.1], [66, 20.1], [68, 19], [70, 19], [72, 19.8], [80, 18.8], [90, 14.6], [97, 8], [99, 3]], { seg: 88 })], ouro);
g.part('Estojo vazio', g.turn(estojo, { seg: 72 }).subtract(g.turn([[6, 19.8], [60, 19.8]], { seg: 64 })), g.metal('Inox'));
g.joint('eixo_granada', 0, 0, 0, ['Estojo', 'Granada']); g.joint('eixo_capsula', 0, 0, 0, ['Estojo vazio']);
g.joint('eixo_cursor', 147, 32, 0, ['Cursor da alça']); g.joint('eixo_alca', 106, 30, 0, ['Alça de mira', 'eixo_cursor']);
g.joint('eixo_canos', HX, HY, 0, ['Cano', 'Trava do cano', 'Base da alça', 'Massa de mira', 'Guarda-mão', 'Argola dianteira', 'eixo_alca', 'eixo_granada', 'eixo_capsula']);
g.joint('eixo_chave', -34, 30, 0, ['Chave de abrir']); g.joint('eixo_trava', -100, 6, 0, ['Trava de segurança']); g.joint('eixo_gatilho', -50, -50, 0, ['Gatilho']);
g.socket('soquete_boca', 356, 0); g.socket('soquete_ejecao', -10, 10, 0); g.socket('soquete_mira', 196, 38); g.socket('soquete_mao_direita', -150, -66); g.socket('soquete_mao_esquerda', 150, -50);
const A = g.group.name, Z = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }, AB = -42;
const some = { ...Z, show: false, ease: 'passo' };
const abre = (t, u) => ({ eixo_chave: [[t, { ry: 0 }], [t + 0.16, { ry: -26 }], [t + 0.5, { ry: -26 }], [t + 0.62, { ry: 0 }]], eixo_canos: [[t + 0.12, { rz: 0 }], [t + 0.5, { rz: AB, ease: 'sai' }], [u, { rz: AB }], [u + 0.28, { rz: 0, ease: 'entra' }]] });
g.anim('Atirar', { seconds: 0.8, cues: [[0.06, 'tiro']] }, { eixo_gatilho: [[0, { rz: 0 }], [0.05, { rz: -13 }], [0.3, { rz: -13 }], [0.42, { rz: 0 }]], [A]: [[0.05, { x: 0, rz: 0 }], [0.11, { x: -30, rz: 6 }], [0.26, { x: -14, rz: 2.6 }], [0.6, { x: 0, rz: 0 }]] });
g.anim('Recarga', { seconds: 3.1, cues: [[0.14, 'ferrolho_abre'], [0.62, 'capsula'], [1.92, 'cartucho_entra'], [2.42, 'ferrolho_fecha']] }, { ...abre(0, 2.1), eixo_capsula: [[0, { ...Z, show: true }], [0.5, { ...Z, show: true }], [0.62, { ...Z, x: -60, show: true }], [0.85, { ...Z, x: -190, y: -60, rz: 110, show: true }], [1.15, { ...Z, x: -260, y: -460, rz: 300, show: true }], [1.16, { ...some, x: -260, y: -460 }], [3.08, some], [3.1, { ...Z, show: true, ease: 'passo' }]], eixo_granada: [[0, some], [1.1, { ...Z, x: -190, y: -220, show: false, ease: 'passo' }], [1.12, { ...Z, x: -190, y: -220, rz: 20, show: true, ease: 'passo' }], [1.6, { ...Z, x: -110, show: true }], [1.95, { ...Z, show: true }]], [A]: [[0, { rx: 0, rz: 0 }], [0.4, { rx: 8, rz: 14 }], [2.2, { rx: 8, rz: 14 }], [2.9, { rx: 0, rz: 0 }]] });
g.anim('Abrir a arma', { seconds: 1.9, cues: [[0.14, 'ferrolho_abre'], [1.58, 'ferrolho_fecha']] }, abre(0, 1.3));
g.anim('Levantar a alça', { seconds: 2, cues: [[0.1, 'clique'], [1.8, 'clique']] }, { eixo_alca: [[0, { rz: 0 }], [0.4, { rz: 90 }], [1.4, { rz: 90 }], [1.8, { rz: 0 }]], eixo_cursor: [[0.4, { x: 0 }], [0.8, { x: 30 }], [1, { x: 30 }], [1.3, { x: 0 }]] });
g.anim('Trocar a trava', { seconds: 0.9, cues: [[0.15, 'clique'], [0.7, 'clique']] }, { eixo_trava: [[0, { x: 0 }], [0.18, { x: 7 }], [0.6, { x: 7 }], [0.8, { x: 0 }]] });
