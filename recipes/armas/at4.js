// AT4, lançador antitanque de 84 mm de um tiro só, de fibra de vidro. 1016 mm de comprimento. Milímetros, y = 0 no eixo do tubo, +X para a frente, boca em x = 510.
const g = gun('AT4', { finish: 'Verde', stock: 'Preto', wear: 0.22 });
const VD = g.furniture('Verde'), P = g.furniture('Preto'), M = g.metal('Fosfatizado'), aco = g.steel('#8e9295', 0.3), esc = g.steel('#4c4f52', 0.42), bor = g.rubber('#17181a'), R = 46.5;
const anel = (x0, x1, r, b = 1.2) => g.turn([[x0, r - b], [x0 + b, r], [x1 - b, r], [x1, r - b]], { seg: 128, bore: R - 0.6 });

/* ---------- tubo de fibra enrolada e protetores de borracha nas pontas ---------- */
g.part('Cano', g.turn([[-470, R - 1], [-468, R], [478, R], [480, R - 1]], { seg: 144, bore: 42 }), g.brand(VD, 100, 4, -45.6, 82, { look: 'linha', model: 'AT4', cal: '84', serial: 'FB-26-078', fill: '#d9c94a' }));
g.part('Reforços do tubo', [anel(150, 176, 49), anel(-60, -34, 49), anel(-240, -216, 49), anel(-430, -404, 50)], VD);
const quina = (x0, x1, r) => g.bar(shape(Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 4; return [Math.cos(a) * r, Math.sin(a) * r]; })).round(12), x0, x1, { b: 5, seg: 5 });
g.part('Protetor dianteiro', quina(456, 510, 63).subtract(g.turn([[440, R], [486, R], [494, 47], [512, 50]], { seg: 112 }), ...Array.from({ length: 8 }, (_, i) => g.box(466, 502, 54, 66, 18, { r: 3 }).rotate(i * 45, 0, 0))).bevel({ width: 0.8, segments: 2, angle: 50 }), bor);
g.part('Membrana da frente', g.turn([[484, 46], [487, 46.4], [488, 44], [489, 20], [489.4, 0.1]], { seg: 96 }), mat('plastic', { color: '#23262a', rough: 0.6 }).name('Membrana'));
g.part('Bocal traseiro', [g.turn([[-506, 57], [-504, 59], [-494, 59], [-486, 55], [-462, 50], [-448, 48.6], [-446, 47]], { seg: 128 }).subtract(g.turn([[-510, 53], [-496, 51], [-470, 43], [-440, 42]], { seg: 96 }), g.turn([[-480, 46.6], [-440, 46.6]], { seg: 96 }))], M);
g.part('Protetor traseiro', quina(-503, -470, 66).subtract(g.turn([[-520, 58.6], [-490, 58.6], [-482, 52], [-460, 50]], { seg: 112 }), ...Array.from({ length: 8 }, (_, i) => g.box(-496, -478, 57, 70, 18, { r: 3 }).rotate(i * 45, 0, 0))).bevel({ width: 0.8, segments: 2, angle: 50 }), bor);

/* ---------- mecanismo de disparo por cima, com alavanca de armar e botão vermelho ---------- */
g.part('Caixa de disparo', [g.plate(shape([[-104, 40], [-104, 58], [-96, 66], [120, 66], [136, 58], [136, 40]]).round(4), 30, { b: 3, seg: 5, z: 18 }).subtract(g.turn([[-120, R - 0.4], [150, R - 0.4]], { seg: 96 }), g.box(-60, 30, 62, 70, 10, { z: 18, r: 1 }))], VD);
g.part('Alavanca de armar', [g.box(-56, -36, 58, 74, 9, { z: 18, r: 1.4 }), g.plate([[-62, 70], [-64, 80], [-54, 84], [-36, 84], [-28, 80], [-30, 70]], 20, { r: 3, b: 2, z: 26 })], esc);
g.part('Trava vermelha', [g.plate([[44, 64], [44, 74], [52, 80], [104, 74], [106, 66]], 12, { r: 2.4, b: 1.6, z: 18 })], mat('plastic', { color: '#b3261c', rough: 0.42 }).name('Plástico vermelho'));
g.part('Botão de disparo', g.turn([[0, 7], [1, 8], [6, 8], [8, 6.4], [8.6, 3]], { seg: 48 }).rotate(0, 0, 90).move(122, 62, 18), mat('plastic', { color: '#b3261c', rough: 0.42 }).name('Plástico vermelho'));
g.part('Pino de transporte', [g.pin(-146, 0, 3.4, 20, { b: 0.6 }).move(0, 14, -50), g.wire([[-146, 14, -60], [-154, 14, -66], [-164, 8, -68], [-168, -4, -66], [-160, -14, -64], [-150, -12, -62], [-146, 0, -62]], 1.6)], aco);

/* ---------- miras que saltam das tampas ---------- */
g.part('Base da massa', [g.box(196, 262, 40, 54, 26, { z: 0, r: 3 }).subtract(g.turn([[180, R - 0.4], [280, R - 0.4]], { seg: 96 }))], P);
g.part('Massa de mira', [g.plate([[238, 52], [238, 92], [242, 96], [248, 96], [250, 92], [250, 52]], 24, { r: 1.6, b: 1 }).subtract(g.box(230, 260, 60, 90, 17, { r: 2 })), g.box(242, 245, 58, 76, 1.8), g.both((s) => g.box(242, 245, 58, 69, 1.6, { z: s * 5 }))], P);
g.part('Tampa da massa', g.plate([[198, 52], [198, 58], [204, 61], [256, 61], [262, 57], [262, 52]], 29, { r: 1.4, b: 1.6 }).subtract(g.box(202, 258, 48, 57.6, 25.6)), VD);
g.part('Base da alça', [g.box(-206, -140, 40, 54, 26, { r: 3 }).subtract(g.turn([[-220, R - 0.4], [-120, R - 0.4]], { seg: 96 }))], P);
g.part('Alça de mira', [g.plate([[-196, 52], [-196, 90], [-192, 95], [-186, 95], [-183, 90], [-183, 52]], 24, { r: 1.6, b: 1 }).subtract(g.pin(0, 0, 2.2, 30).rotate(0, 90, 0).move(-190, 76, 0), g.pin(0, 0, 5, 30).rotate(0, 90, 0).move(-181, 76, 0)), g.pin(-172, 60, 5, 30, { b: 1 })], P);
g.part('Tampa da alça', g.plate([[-206, 52], [-206, 58], [-200, 61], [-146, 61], [-140, 57], [-140, 52]], 29, { r: 1.4, b: 1.6 }).subtract(g.box(-202, -144, 48, 57.6, 25.6)), VD);

/* ---------- apoio de ombro e punho que dobram, bandoleira ---------- */
g.part('Base do ombro', g.box(-150, -96, -58, -42, 34, { r: 3 }).subtract(g.turn([[-160, R - 0.4], [-80, R - 0.4]], { seg: 96 })), P);
g.part('Apoio de ombro', [g.plate(shape([[-104, -52], [-100, -60], [-108, -72], [-126, -120], [-140, -136], [-152, -132], [-150, -116], [-134, -70], [-126, -54]]).round(4), 44, { b: 5, seg: 5 }).subtract(g.box(-160, -90, -120, -72, 22, { r: 4 })), g.pin(-112, -56, 4, 40, { b: 0.8 })], bor);
g.part('Base do punho', g.box(120, 170, -58, -42, 30, { r: 3 }).subtract(g.turn([[112, R - 0.4], [182, R - 0.4]], { seg: 96 })), P);
g.part('Punho', [g.post([[-152, 128, 158, 26, 2.6], [-148, 126, 160, 30, 2.6], [-100, 128, 160, 31, 2.6], [-66, 128, 164, 30, 2.6], [-52, 126, 166, 28, 3]], { cap: [2.6, 0], steps: 8, seg: 80 }), g.pin(146, -56, 4, 34, { b: 0.8 })], g.grip(P, 'lines', [[130, -72], [160, -72], [160, -144], [130, -144]], { pitch: 4, depth: 0.8, angle: 0 }));
const alca = smooth2([[430, -48], [380, -86], [260, -128], [60, -176], [-140, -170], [-300, -120], [-400, -60]], 10);
g.part('Bandoleira', [g.strip(alca, 2.4, 32, { smooth: 0, b: 0.8 })], mat('fabric', { color: '#4b5138', rough: 0.95 }).name('Cadarço verde'));
g.part('Presilhas da bandoleira', [430, -404].flatMap((x) => [g.box(x - 9, x + 9, -56, -44, 36, { r: 2.4 }), g.wire([[x, -51, -19], [x, -60, -19], [x, -60, 19], [x, -51, 19]], 2)]), aco);

/* ---------- foguete de 84 mm dentro do tubo ---------- */
g.part('Foguete', [g.turn([[60, 36], [64, 40.6], [70, 41.4], [250, 41.4], [262, 40], [330, 30], [352, 20], [360, 19], [388, 18.6], [392, 16]], { seg: 112 })], g.metal('Verde'));
g.part('Cauda do foguete', [g.turn([[-120, 14], [-116, 17], [40, 17], [62, 36]], { seg: 88 }), ...Array.from({ length: 6 }, (_, i) => g.plate([[-118, 15], [-118, 41], [-96, 41], [-60, 16]], 1.6, { b: 0.4 }).rotate(i * 60, 0, 0))], aco);

/* ---------- partes móveis ---------- */
g.joint('eixo_foguete', 0, 0, 0, ['Foguete', 'Cauda do foguete']); g.joint('eixo_membrana', 486, 0, 0, ['Membrana da frente']);
g.joint('eixo_armar', -46, 72, 18, ['Alavanca de armar']); g.joint('eixo_trava', 104, 70, 18, ['Trava vermelha']); g.joint('eixo_gatilho', 122, 66, 18, ['Botão de disparo']); g.joint('eixo_pino', -146, 14, -50, ['Pino de transporte']);
g.joint('eixo_massa', 244, 54, 0, ['Massa de mira']); g.joint('eixo_tampa_massa', 230, 56, 0, ['Tampa da massa']); g.joint('eixo_alca', -190, 54, 0, ['Alça de mira']); g.joint('eixo_tampa_alca', -173, 56, 0, ['Tampa da alça']);
g.joint('eixo_ombro', -112, -56, 0, ['Apoio de ombro']); g.joint('eixo_punho', 146, -56, 0, ['Punho']);
g.socket('soquete_boca', 512, 0); g.socket('soquete_sopro', -507, 0); g.socket('soquete_mira', -192, 76); g.socket('soquete_mao_direita', 100, 78, 18); g.socket('soquete_mao_esquerda', 144, -104); g.socket('soquete_ombro', -130, -90);
const A = g.group.name, Z = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
g.anim('Atirar', { seconds: 1.5, cues: [[0.1, 'tiro']] }, { eixo_trava: [[0, { y: 0 }], [0.06, { y: -3 }], [0.6, { y: -3 }], [0.7, { y: 0 }]], eixo_gatilho: [[0.04, { y: 0 }], [0.1, { y: -4 }], [0.5, { y: -4 }], [0.6, { y: 0 }]], eixo_membrana: [[0, { ...Z, show: true }], [0.1, { ...Z, show: false, ease: 'passo' }], [1.48, { ...Z, show: false, ease: 'passo' }], [1.5, { ...Z, show: true, ease: 'passo' }]], eixo_foguete: [[0.1, { ...Z, show: true }], [0.24, { ...Z, x: 1900, rx: 120, show: true, ease: 'linear' }], [0.25, { ...Z, x: 1900, show: false, ease: 'passo' }], [1.48, { ...Z, show: false, ease: 'passo' }], [1.5, { ...Z, show: true, ease: 'passo' }]], [A]: [[0.08, { x: 0, y: 0, rz: 0 }], [0.16, { x: 10, y: 5, rz: 2.4 }], [0.34, { x: -8, y: 1, rz: 1 }], [0.85, { x: 0, y: 0, rz: 0 }]] });
g.anim('Armar', { seconds: 1.3, cues: [[0.3, 'ferrolho_abre'], [0.7, 'ferrolho_fecha']] }, { eixo_armar: [[0, Z], [0.15, { ...Z, z: 5 }], [0.5, { ...Z, x: 58, z: 5 }], [0.8, { ...Z, x: 58, y: -3 }], [1.1, Z]] });
const dobra = (a, b, c, d) => Object.fromEntries([['eixo_ombro', 78], ['eixo_punho', 92]].map(([k, v]) => [k, [[a, { rz: 0 }], [b, { rz: v }], [c, { rz: v }], [d, { rz: 0 }]]]));
g.anim('Recarga', { seconds: 4, cues: [[0.4, 'clique'], [1.4, 'cartucho_entra'], [2.3, 'clique'], [3.1, 'ferrolho_abre'], [3.4, 'ferrolho_fecha']] }, { [A]: [[0, Z], [0.7, { ...Z, y: -760, rz: -30 }], [0.72, { ...Z, y: -760, rz: 24, ease: 'passo' }], [1.5, { ...Z, y: 0, rz: 0 }]], eixo_pino: [[0, { ...Z, show: true }], [1.7, { ...Z, show: true }], [2.1, { ...Z, z: -90, show: true }], [2.2, { ...Z, z: -90, show: false, ease: 'passo' }], [3.98, { ...Z, show: false, ease: 'passo' }], [4, { ...Z, show: true, ease: 'passo' }]], eixo_punho: [[0.7, { rz: 0 }], [0.72, { rz: 92, ease: 'passo' }], [1.7, { rz: 92 }], [2.1, { rz: 0 }]], eixo_ombro: [[0.7, { rz: 0 }], [0.72, { rz: 78, ease: 'passo' }], [1.9, { rz: 78 }], [2.3, { rz: 0 }]], eixo_armar: [[2.8, Z], [2.95, { ...Z, z: 5 }], [3.25, { ...Z, x: 58, z: 5 }], [3.5, { ...Z, x: 58, y: -3 }], [3.8, Z]] });
g.anim('Dobrar para transporte', { seconds: 2.4, cues: [[0.5, 'clique'], [2, 'clique']] }, dobra(0.1, 0.7, 1.4, 2.1));
g.anim('Dobrar as miras', { seconds: 2.4, cues: [[0.4, 'clique'], [1.9, 'clique']] }, { eixo_massa: [[0.1, { rz: 0 }], [0.5, { rz: 92 }], [1.4, { rz: 92 }], [1.8, { rz: 0 }]], eixo_alca: [[0.1, { rz: 0 }], [0.5, { rz: -92 }], [1.4, { rz: -92 }], [1.8, { rz: 0 }]] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Base do ombro': 0.1 });
