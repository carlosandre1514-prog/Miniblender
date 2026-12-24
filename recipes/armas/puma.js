// Rossi Puma (modelo 92), carabina de alavanca calibre .357 Magnum. 952 mm, cano de 508 mm (20 pol), 10 tiros no tubo. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('Carabina Rossi Puma .357', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.35 });
const brilho = (m) => m.glsl('s.rough*=0.74;', {}, { label: 'Oxidação polida' });
const M = brilho(g.metal(undefined, g.wear * 0.4)), liso = brilho(g.metal(undefined, 0)), pol = g.steel('#9a9ea1', 0.22), aco = g.steel('#83878a', 0.3);
// madeira brasileira escura, com óleo; o desgaste fica só nas quinas
const W = g.stock === 'Nogueira' ? mat('wood', { color: '#70432a', dark: '#2c150b', rough: 0.4, ring: 0.0044, axis: 0, knots: 0, contrast: 0.5, scale: 1.6 }).phys({ clearcoat: 0.45, clearcoatRoughness: 0.32 }).glsl('float a=fbm(vec3(P.x*7.0,P.y*60.0,P.z*60.0),4), b=noise(vec3(P.x*45.0,P.y*900.0,P.z*900.0)); s.color*=1.0+0.22*a-0.16*smoothstep(0.35,0.75,b); s.height-=0.000012*smoothstep(0.35,0.75,b); s.rough=sat(s.rough+0.06*a);', {}, { label: 'Poros do veio' }).layer('scratch', { amount: g.wear * 0.3, scale: 1.2, depth: 0.4 }).layer('smudge', { amount: 0.3 }).name('Nogueira') : g.furniture();
const TB = -19.5; // eixo do tubo do depósito
const MU = 490; // boca do cano

/* ---------- cano e tubo ---------- */
const rC = (x) => (x < 20 ? 11.1 : lerp(11.1, 8.7, clamp((x - 20) / 440, 0, 1)));
const cano = g.barrel([[-18, 10.6], [0, 10.6], [0.4, 11.4], [6, 11.3], [20, 11.1], ...[60, 120, 200, 300, 400, 460].map((x) => [x, rC(x)]), [MU - 1.6, 8.7], [MU, 7.4]], 9.07).subtract(g.turn([[-19, 5.75], [-17, 5.75], [-16.8, 4.9], [14, 4.85], [16, 4.5]], { seg: 48 }));
g.part('Cano', cano, g.mark(liso, 'AMADEO ROSSI S.A.  SÃO LEOPOLDO RS  BRASIL    CAL .357 MAG', 316, 0.6, -9.4, 128, { font: 'sans', fill: '#8d9194', depth: 0.1 }).res(2));
g.part('Tubo do depósito', g.turn([[-8, 8.3], [478, 8.3]], { y: TB, seg: 72, bore: 7.3 }), liso);
g.part('Tampa do tubo', g.turn([[474, 7.2], [478, 7.2], [478, 8.6], [481.6, 8.6], [483, 7.8], [483.6, 5]], { y: TB, seg: 72 }).subtract(g.box(482.2, 486, TB - 0.8, TB + 0.8, 11)), M);

/* ---------- braçadeiras ---------- */
const anel = (ra, rb) => circle(ra, 72).union(circle(rb, 72).move(0, TB), shape([[-ra * 0.99, 0], [ra * 0.99, 0], [rb * 0.99, TB], [-rb * 0.99, TB]]));
const B1 = 212, B2 = 446;
g.part('Braçadeira do guarda-mão', g.bar(anel(14.1, 13.2), B1, B1 + 11, { b: 0.9 }).subtract(g.bar(anel(12.4, 11.4), B1 - 2, B1 + 9), g.turn([[B1, rC(B1) - 0.2], [B1 + 20, rC(B1 + 20) - 0.2]], { seg: 64 }), g.turn([[B1, 8.1], [B1 + 20, 8.1]], { y: TB, seg: 64 })), M);
g.part('Parafuso da braçadeira', [g.screw(B1 + 5.5, TB + 9, 13.6, 2.6, 'slot', 20), g.pin(B1 + 5.5, TB + 9, 1.7, 27.6, { b: 0.4 })], aco);
let bm = g.bar(anel(11.4, 10.6), B2, B2 + 10, { b: 0.8 }).union(g.plate([[B2 - 4, 4], [B2 - 2, 14.4], [B2 + 14, 14.4], [B2 + 17, 4]], 9, { r: 0.8, b: 0.8 }));
bm = bm.subtract(g.turn([[B2 - 8, rC(B2) - 0.2], [B2 + 24, rC(460) - 0.2]], { seg: 64 }), g.turn([[B2 - 8, 8.1], [B2 + 24, 8.1]], { y: TB, seg: 64 }));
g.part('Braçadeira da massa', bm.shade(40), M);
g.part('Parafuso da massa', [g.screw(B2 + 5, TB / 2 - 0.4, 10.6, 2.2, 'slot', -30), g.pin(B2 + 5, TB / 2 - 0.4, 1.5, 21.6, { b: 0.4 })], aco);
g.part('Massa de mira', g.plate([[B2, 14], [B2 + 2.6, 23.4], [B2 + 6, 24.6], [B2 + 11, 19], [B2 + 13, 14]], 2.2, { r: 0.8, b: 0.35 }), M);
g.part('Conta da massa', g.turn([[-1, 0.7], [-0.6, 1.15], [1.6, 1.15]], { seg: 28 }).move(B2 + 2.2, 23, 0), g.brass());

/* ---------- alça de mira chifre de boi ---------- */
const AX = 84, ay = rC(AX);
g.part('Base da alça', [g.plate([[AX - 5, ay - 1.4], [AX - 3.6, ay + 1.2], [AX + 3.6, ay + 1.2], [AX + 5, ay - 1.4]], 14, { b: 0.4 }), g.plate([[AX - 58, ay + 5.6], [AX - 58, ay + 7], [AX - 30, ay + 4.4], [AX + 3, ay + 2.2], [AX + 5, ay + 1.4], [AX + 3, ay + 0.6], [AX - 20, ay + 1.8]], 9, { r: 0.5, b: 0.4 })], M);
g.part('Folha da alça', g.bar(shape([[-7, 0], [7, 0], [7.8, 5], [7.4, 9.4], [5, 11.6], [4, 11.4], [4.7, 9.4], [4.3, 6.6], [2.6, 4.9], [1, 4.7], [0, 3.6], [-1, 4.7], [-2.6, 4.9], [-4.3, 6.6], [-4.7, 9.4], [-4, 11.4], [-5, 11.6], [-7.4, 9.4], [-7.8, 5]]).round(0.35), AX - 58.3, AX - 56.5, { b: 0.25, y: ay + 5.4 }), M);
g.part('Escada da alça', g.plate([[AX - 50, ay], [AX - 50, ay + 5.4], [AX - 44, ay + 5.4], [AX - 40, ay + 4], [AX - 36, ay + 4], [AX - 32, ay + 2.6], [AX - 28, ay + 2.6], [AX - 24, ay + 1.2], [AX - 22, ay]], 3.2, { r: 0.3, b: 0.25 }), aco);

/* ---------- caixa ---------- */
const perfil = [[0, -31], [0, 14.2], [-74, 14.2], ...smooth2([[-80, 13.8], [-90, 11.4], [-100, 6], [-109, -1], [-118, -7], [-126, -10]], 6), [-130, -10.8], [-130, -34.4], [-124, -33.6], [-108, -31]];
let cx = g.bar(shape([[-15, -40], [15, -40], [15, 11], [12, 14.2], [-12, 14.2], [-15, 11]]).round(1.6), -130, 0, { b: 0.7 }).intersect(g.plate(perfil, 60, { b: 0 }));
const janela = shape([[-64, -13.6], [-64, -21.6], [-68, -26], [-94, -26], [-99, -23.4], [-99, -15], [-95, -11], [-68, -11]]).round(3);
cx = cx.subtract(
  g.turn([[-30, 8.7], [-17.9, 8.7], [-17.8, 10.65], [4, 10.65]], { seg: 64 }), // alojamento do cano e do ferrolho
  g.turn([[-20, 8.35], [4, 8.35]], { y: TB, seg: 64 }), // boca do tubo
  g.box(-160, -27, -8.7, 30, 17.4), // canaleta aberta em cima
  g.box(-104, -14, -28, 0, 14.4), g.box(-104, -46, -44, -20, 12), // poço do elevador e saída da alavanca
  g.box(-160, -100, -44, 0, 9.4), // rasgo do cão
  g.both((s) => g.box(-95, -82, -50, 30, 4.2, { z: 10.2 * s })), // trilhos das travas
  g.plate(janela, 16, { b: 0, z: 14 }));
let mCx = g.hollow(liso, -103, -16, -27, 12, 7);
g.part('Caixa', cx.bevel({ width: 0.55, segments: 2, angle: 46 }).refine({ edge: 9 }), mCx.res(2));
g.part('Gravação', [g.box(-86, -22, -5.4, 8.4, 1, { z: -14.54, r: 0.3 }), g.box(-32, -5, -29.4, -24, 1, { z: -14.54, r: 0.3 })], g.mark(g.mark(g.mark(liso, 'PUMA', -54, 3.2, -15.04, 34, { font: 'serif', fill: '#b4b8bb', depth: 0.16 }), 'CARABINA MOD. 92  -  CAL .357 MAGNUM', -54, -3.2, -15.04, 56, { font: 'sans', fill: '#a3a7aa', depth: 0.12 }), 'K 104872', -18.5, -26.7, -15.04, 21, { font: 'mono', fill: '#a3a7aa', depth: 0.12 }).res(4));
g.part('Portinhola de carga', g.plate(janela.offset(-0.3), 2, { b: 0.35, z: 13.7 }).subtract(sphere(1, { segments: 40, rings: 24 }).scale([15, 6.2, 2]).move(-83, -18.6, 15.2)), M);
g.part('Parafusos da caixa', [g.screw(-108, -18, 15, 3.4, 'slot', 35), g.screw(-104, -12.4, 15, 2.2, 'slot', -20), g.screw(-44, -17.6, 15, 2.8, 'slot', 60), g.screw(-108, -18, -15, 2.6, 'slot', 10), g.screw(-44, -21, -15, 2.8, 'slot', -40), g.pin(-60, -28.2, 2, 30.3, { b: 0.4 })], aco);
g.part('Argola de sela', [cylinder(4.6, 2.4, { segments: 36, bevel: 0.6 }).rotate(90, 0, 0).move(-116, -21, -16), cylinder(2.6, 7, { segments: 32, bevel: 0.6 }).rotate(90, 0, 0).move(-116, -21, -19.6), g.wire(Array.from({ length: 33 }, (_, i) => { const a = Math.PI / 2 + i / 32 * TAU; return [-116 + 12.6 * Math.cos(a), -33.2 + 12.6 * Math.sin(a), -20.4]; }), 1.5, { seg: 18 })], M);

/* ---------- ferrolho e travas ---------- */
let fer = g.bar(circle(8.5, 72).intersect(rect(17, 16.6)), -100, -20, { b: 0.7 }).subtract(g.box(-104, -58, -12, 5.4, 9.2), g.both((s) => g.box(-95.4, -81.6, -20, 20, 2.6, { z: 9.2 * s })), g.box(-66, -18, 6.8, 12, 5.2), g.turn([[-21.4, 5.8], [-18, 5.8]], { seg: 48 }));
g.part('Ferrolho', fer.bevel({ width: 0.3, segments: 2, angle: 50 }), pol);
g.part('Extrator', g.plate([[-65, 6.9], [-65, 8.8], [-26, 8.8], [-19, 8.4], [-18.6, 5], [-20.6, 5], [-21.6, 6.9]], 4.8, { r: 0.4, b: 0.35 }), aco);
g.part('Percussor', g.turn([[-103.4, 1.6], [-102.8, 2.4], [-94, 2.4]], { y: 0, seg: 32 }).move(0, 0.2, 0).union(g.box(-100, -88, 5, 7.6, 6)), aco);
g.part('Travas', g.both((s) => g.box(-94.8, -82.2, -10.2, 11.6, 3.8, { z: 10.2 * s, r: 0.6 })).subtract(g.box(-90, -87, 10.4, 14, 40)), pol);

/* ---------- elevador e cão ---------- */
g.part('Elevador', g.plate([[-100, -29], [-100, -23], [-92, -21], [-72, -25.2], [-20, -25.2], [-18, -27], [-20, -29]], 13.6, { r: 1, b: 0.6 }).subtract(g.turn([[-70, 5.9], [-10, 5.9]], { y: TB, seg: 48 })), aco);
let cao = g.plate(smooth2([[-111, -26], [-105.6, -18], [-103.8, -8], [-103.6, 3], [-105, 7.4], [-110, 8.6], [-118, 10.4], [-127, 14.4], [-131, 14.8], [-131.6, 12.6], [-126, 8], [-120, 2], [-117.6, -6], [-119.4, -14], [-123, -20], [-121, -26]], 6, true), 8.2, { b: 0.8, seg: 3 });
cao = cao.bevel({ width: 0.4, segments: 1, angle: 70 }).subtract(...Array.from({ length: 8 }, (_, i) => { const u = i / 7, x = -130.2 + u * 9.6, y = 14.86 - u * 2.9; return g.box(x - 0.32, x + 0.32, y - 0.5, y + 2, 12); }));
g.part('Cão', cao, g.steel('#6f7376', 0.3));
g.part('Gatilho', g.trigger(-117, -30, { h: 25, w: 5.6, curve: 6, d: 6 }), aco);

/* ---------- alavanca ---------- */
const lacoF = smooth2([[-139, -42], [-158, -45], [-182, -50.4], [-206, -56.6], [-218, -63], [-222, -73], [-216, -82], [-202, -85], [-182, -82.4], [-162, -78], [-146, -71.4], [-137, -61], [-134.6, -50]], 11, true);
const lacoD = smooth2([[-145, -49.6], [-160, -52], [-182, -57], [-204, -63], [-213, -68], [-214.6, -74], [-208, -78], [-196, -77.6], [-180, -75], [-164, -71], [-151, -65], [-144, -57.4]], 11, true);
let al = g.plate(shape(lacoF).subtract(shape(lacoD)), 11.4, { b: 2.2, seg: 4 }).union(
  g.plate(shape(smooth2([[-54, -31.6], [-60, -38], [-70, -46], [-84, -54], [-100, -59.6], [-118, -61], [-130, -57.8], [-136.6, -53], [-140, -58], [-134, -64.6], [-118, -68], [-98, -66.4], [-80, -60.4], [-64, -51], [-53, -41], [-48.6, -33.4], [-49.4, -31.2]], 10, true)), 11.4, { b: 1.8, seg: 4 }),
  g.plate([[-49, -34], [-50, -24], [-60, -20], [-76, -22], [-80, -27], [-74, -37], [-66, -44], [-58, -40]], 10.6, { r: 2, b: 0.6 }));
g.part('Alavanca', al.refine({ edge: 7 }), M);

/* ---------- madeira ---------- */
const est = (x, t, b, w, a = 2.4, c = 2.4) => [x, t, b, w, a, c];
const corpo = (e) => g.body([est(-129, -11, -36.4, 29.4, 3, 2.8), est(-145, -13.4, -41, 29, 2.8, 2.6), est(-170, -18.4, -46.6, 29.2, 2.5, 2.4), est(-195, -23.2, -53.4, 30.6), est(-210, -24.8, -58.6, 31.8), est(-222, -23, -63, 32.8), est(-234, -20.4, -67.4, 33.8), est(-250, -20.6, -73, 34.8), est(-300, -26, -90.6, 37), est(-360, -32.4, -111.6, 38.8), est(-420, -38.8, -132.6, 39.8), est(-470, -44, -150, 40)].map(([x, t, b, w, p, q]) => [x, t + e, b - e, w + 2 * e, p, q]), { steps: 7, seg: 112 });
const co = corpo(0);
// a soleira é curva: a ponta da madeira se dobra até ela, sem corte, para o veio e o brilho ficarem limpos
const costas = smooth2([[-466, -30], [-463.4, -44], [-456.6, -66], [-454, -92], [-456, -118], [-461.6, -140], [-467, -160]], 8);
const cx0 = (y) => { let i = 0; while (i < costas.length - 2 && costas[i + 1][1] > y) i++; const [p, q] = [costas[i], costas[i + 1]]; return lerp(p[0], q[0], clamp((y - p[1]) / (q[1] - p[1]), 0, 1)); };
const sol = 3.4;
g.part('Coronha', co.warp(({ x, y, z }) => [x > -390 ? x : x + ((-390 - x) / 80) ** 2 * (cx0(y) + sol + 470), y, z]), W.res(1.7));
const atras = (d) => g.plate([...costas.map(([x, y]) => [x + d, y]), [-400, -160], [-400, -30]], 80, { b: 0 });
g.part('Chapa da soleira', g.body([est(-480, -43.7, -150.3, 40.6), est(-430, -43.7, -150.3, 40.6)], { steps: 1, seg: 128 }).intersect(atras(0)).subtract(atras(sol + 0.02)).shade(40), M);
g.part('Parafusos da soleira', [[-458, -64], [-457.8, -122]].map(([x, y]) => g.turn([[-2.2, 1], [-1.6, 3.2], [2, 3.4], [3, 2]], { seg: 36 }).subtract(g.box(-4, -1.2, -0.5, 0.5, 9)).move(x + 1.8, y, 0)), aco);
g.part('Cauda de cima', g.box(-194, -127, -40, 0, 13.4, { r: 1 }).intersect(corpo(0.35)).subtract(g.plate([[-90, -17.5], [-130, -17.5], [-146, -20.5], [-172, -26.5], [-200, -34], [-200, -60], [-90, -60]], 30, { b: 0 })).weld(0.12).shade(40), liso);
const naCauda = (x, y, r, a, cima = 1) => g.turn([[-3, r * 0.6], [0, r], [0.7, r * 0.9]], { seg: 36 }).subtract(g.box(0.1, 2, -0.45, 0.45, 20)).rotate(0, 0, 90 * cima).rotate(0, 0, a).move(x, y, 0);
g.part('Parafuso da cauda', naCauda(-178, -19.75, 3.6, 13), aco);
g.part('Cauda de baixo', g.plate([[-122, -32], [-130, -34], [-145, -38.4], [-170, -44], [-192, -49.6], [-193, -52], [-190, -53.8], [-170, -48.6], [-145, -42.8], [-130, -39.4], [-120, -36]], 12.4, { r: 0.8, b: 0.7 }).subtract(g.box(-124, -108, -50, -20, 6.4)), M);
const gm = (x, k = 0) => est(x, -1.6 - k * 0.2, -33.4 + k, 33 - 2 * k, 3, 2.3);
const te = g.body([gm(0.6), gm(20), gm(90), gm(150, 0.8), gm(195, 2.4), gm(210, 3.4), [B1 + 0.4, -2, -30.2, 24.4, 2.6, 2.1], [B1 + 8.6, -2, -30.2, 24.4, 2.6, 2.1]], { steps: 7, seg: 112, cap: [0.6, 0.4] });
g.part('Guarda-mão', te, W);

/* ---------- munição .357 ---------- */
const chumbo = mat({ color: '#6d6f73', rough: 0.42, metal: 0.9 }).name('Chumbo');
const cart = (x, y) => ({ caso: g.turn([[0, 4.9], [0.3, 5.5], [1.3, 5.5], [1.5, 4.5], [2.3, 4.4], [2.8, 4.78], [32.4, 4.76], [32.8, 4.6]], { seg: 48 }).subtract(g.turn([[-1, 2.25], [0.25, 2.25]], { seg: 28 }).subtract(g.turn([[-2, 1.9], [2, 1.9]], { seg: 28 }))).move(x, y, 0), bala: g.turn([[30, 4.4], [32.8, 4.5], [35, 4.4], [38.4, 3.5], [40.2, 2.6], [40.4, 2.2]], { seg: 48 }).move(x, y, 0) });
const CX = -9, c1 = cart(CX, TB), us = cart(-20.6, 0);
g.part('Estojo', c1.caso, g.brass());
g.part('Projétil', c1.bala, chumbo);
g.part('Estojo usado', g.turn([[0, 4.9], [0.3, 5.5], [1.3, 5.5], [1.5, 4.5], [2.3, 4.4], [2.8, 4.78], [32.8, 4.78]], { seg: 48 }).subtract(g.turn([[6, 4.4], [40, 4.4]], { seg: 40 })).move(-20.6, 0, 0), g.brass());

/* ---------- partes móveis ---------- */
g.joint('eixo_alavanca', -60, -28.2, 0, ['Alavanca']);
g.joint('eixo_ferrolho', -20, 0, 0, ['Ferrolho', 'Extrator', 'Percussor']);
g.joint('eixo_travas', -88, -8, 0, ['Travas']);
g.joint('eixo_elevador', -98, -26, 0, ['Elevador']);
g.joint('eixo_cao', -116, -21, 0, ['Cão']);
g.joint('eixo_gatilho', -119, -30, 0, ['Gatilho']);
g.joint('eixo_portinhola', -64, -18, 13.7, ['Portinhola de carga']);
g.joint('eixo_cartucho', CX, TB, 0, ['Estojo', 'Projétil']);
g.joint('eixo_capsula', -20.6, 0, 0, ['Estojo usado']);
g.joint('eixo_argola', -116, -21, -20.4, ['Argola de sela']);
g.joint('eixo_alca', AX - 57, ay + 5, 0, ['Folha da alça', 'Escada da alça']);
g.socket('soquete_boca', MU + 0.6, 0);
g.socket('soquete_ejecao', -58, 15, 0);
g.socket('soquete_mira', AX - 57, ay + 13);
g.socket('soquete_mao_direita', -176, -60);
g.socket('soquete_mao_esquerda', 110, -36);

const CUR = 50, ARMA = g.group.name, GIRO = 64;
const junta = (...L) => { const T = {}; for (const o of L) for (const k in o) T[k] = [...(T[k] ?? []), ...o[k]]; for (const k in T) T[k].sort((a, b) => a[0] - b[0]); return T; };
const P6 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => ({ x, y, z, rx, ry, rz });
const ARMADO = 46, atras6 = 53;
// o cão está em descanso no começo; quem atira precisa dele armado
const armar = (t) => ({ eixo_cao: [[t, { rz: 0 }], [t + 0.22, { rz: ARMADO }]] });
const tiro = (t) => ({
  eixo_gatilho: [[t, { rz: 0 }], [t + 0.05, { rz: -14 }], [t + 0.24, { rz: -14 }], [t + 0.34, { rz: 0 }]],
  eixo_cao: [[t + 0.03, { rz: ARMADO }], [t + 0.07, { rz: 0, ease: 'linear' }]],
  [ARMA]: [[t + 0.06, { x: 0, rz: 0 }], [t + 0.1, { x: -14, rz: 4 }], [t + 0.2, { x: -8, rz: 2.2 }], [t + 0.42, { x: 0, rz: 0 }]],
});
// abre: as travas descem, o ferrolho recua e arma o cão, o elevador sobe o cartucho; fecha: o ferrolho leva o cartucho para o cano
const acao = (t, fim, sai = true, entra = true) => ({
  eixo_alavanca: [[t, { rz: 0 }], [t + 0.26, { rz: GIRO }], [t + 0.34, { rz: GIRO }], [t + 0.6, { rz: 0 }]],
  eixo_travas: [[t, { y: 0 }], [t + 0.07, { y: -14 }], [t + 0.52, { y: -14 }], [t + 0.6, { y: 0 }]],
  eixo_ferrolho: [[t + 0.05, { x: 0 }], [t + 0.25, { x: -CUR }], [t + 0.35, { x: -CUR }], [t + 0.54, { x: 0 }]],
  eixo_cao: [[t + 0.05, { rz: 0 }], [t + 0.12, { rz: atras6 }], [t + 0.5, { rz: atras6 }], [t + 0.56, { rz: ARMADO }]],
  eixo_elevador: [[t + 0.2, { rz: 0 }], [t + 0.27, { rz: 17 }], [t + 0.44, { rz: 17 }], [t + 0.56, { rz: 0 }]],
  ...(sai ? { eixo_capsula: [[t + 0.05, P6()], [t + 0.24, P6(-46)], [t + 0.29, P6(-48, 24, 4, 0, 0, 70)], [t + 0.45, P6(-70, 130, 30, 0, 60, 260)], [t + 0.62, P6(-95, 170, 60, 0, 90, 420)], [t + 0.95, P6(-140, -420, 110, 0, 160, 800)], [fim - 0.02, P6(-140, -420, 110, 0, 160, 800)], [fim, P6()]] } : {}),
  ...(entra ? { eixo_cartucho: [[t + 0.06, P6()], [t + 0.16, P6(-54)], [t + 0.2, P6(-54)], [t + 0.28, P6(-52, 14, 0, 0, 0, 13)], [t + 0.36, P6(-48, 16, 0, 0, 0, 9)], [t + 0.53, P6(-11.6, -TB)], [t + 0.58, P6(-11.6, -TB)], [t + 0.59, P6()]] } : {}),
});
// um cartucho pela portinhola do lado direito
const enfia = (t) => ({
  eixo_cartucho: [[t, P6()], [t + 0.01, P6(-200, -150, 190, 0, 30)], [t + 0.24, P6(-106, -3, 21, 0, 20)], [t + 0.36, P6(-66, 0, 4, 0, 8)], [t + 0.5, P6()]],
  eixo_portinhola: [[t + 0.2, { ry: 0 }], [t + 0.3, { ry: -11 }], [t + 0.42, { ry: -11 }], [t + 0.5, { ry: 0 }]],
});
const vira = (a, b) => ({ [ARMA]: [[a, { x: 0, rx: 0, rz: 0 }], [a + 0.25, { x: 0, rx: -22, rz: 10 }], [b - 0.25, { x: 0, rx: -22, rz: 10 }], [b, { x: 0, rx: 0, rz: 0 }]] });
const cinco = [0, 1, 2, 3, 4];
g.anim('Armar o cão', { seconds: 1.1, cues: [[0.22, 'cao'], [0.9, 'cao']] }, junta(armar(0), { eixo_cao: [[0.7, { rz: ARMADO }], [0.95, { rz: 0 }]] }));
g.anim('Atirar', { seconds: 0.8, cues: [[0.2, 'cao'], [0.31, 'tiro']] }, junta(armar(0), tiro(0.25)));
g.anim('Acionar a alavanca', { seconds: 1.5, cues: [[0.24, 'alavanca_abre'], [0.28, 'capsula'], [0.58, 'alavanca_fecha']] }, junta(acao(0, 1.4), { eixo_cao: [[1.15, { rz: ARMADO }], [1.35, { rz: 0 }]] }));
g.anim('Atirar e recarregar', { seconds: 1.9, cues: [[0.14, 'cao'], [0.24, 'tiro'], [0.78, 'alavanca_abre'], [0.82, 'capsula'], [1.12, 'alavanca_fecha'], [1.7, 'cao']] }, junta({ eixo_cao: [[0, { rz: 0 }], [0.16, { rz: ARMADO }], [1.62, { rz: ARMADO }], [1.82, { rz: 0 }]] }, tiro(0.18), acao(0.54, 1.85)));
g.anim('Colocar um cartucho', { seconds: 1.1, cues: [[0.7, 'cartucho_entra']] }, junta(vira(0, 1.1), enfia(0.22)));
g.anim('Recarga', { seconds: 3.2, cues: cinco.map((i) => [0.7 + 0.54 * i, 'cartucho_entra']) }, junta(vira(0, 3.2), ...cinco.map((i) => enfia(0.2 + 0.54 * i))));
g.anim('Recarga vazia', { seconds: 4.2, cues: [...cinco.map((i) => [0.7 + 0.54 * i, 'cartucho_entra']), [3.4, 'alavanca_abre'], [3.74, 'alavanca_fecha']] }, junta(vira(0, 3.1), ...cinco.map((i) => enfia(0.2 + 0.54 * i)), acao(3.16, 4.2, false), { eixo_cao: [[3.95, { rz: ARMADO }], [4.15, { rz: 0 }]] }));
// girar a carabina pela alavanca, como nos filmes
g.anim('Giro com a alavanca', { seconds: 1.5, cues: [[0.3, 'alavanca_abre'], [1.02, 'alavanca_fecha']] }, {
  [ARMA]: [[0, { x: 0, y: 0, rz: 0 }], [0.25, { x: 20, y: 10, rz: -20 }], [0.6, { x: 60, y: 40, rz: 160 }], [0.95, { x: 20, y: 20, rz: 330 }], [1.15, { x: 0, y: 0, rz: 364 }], [1.35, { x: 0, y: 0, rz: 360 }], [1.3501, { x: 0, y: 0, rz: 0 }]],
  eixo_alavanca: [[0.05, { rz: 0 }], [0.32, { rz: GIRO }], [0.78, { rz: GIRO }], [1.04, { rz: 0 }]], eixo_travas: [[0.05, { y: 0 }], [0.13, { y: -14 }], [0.95, { y: -14 }], [1.04, { y: 0 }]],
  eixo_ferrolho: [[0.1, { x: 0 }], [0.31, { x: -CUR }], [0.79, { x: -CUR }], [0.99, { x: 0 }]], eixo_cao: [[0.1, { rz: 0 }], [0.18, { rz: atras6 }], [0.94, { rz: atras6 }], [1, { rz: ARMADO }], [1.25, { rz: ARMADO }], [1.42, { rz: 0 }]],
  eixo_elevador: [[0.26, { rz: 0 }], [0.33, { rz: 17 }], [0.86, { rz: 17 }], [1, { rz: 0 }]],
  eixo_capsula: [[0.1, P6()], [0.11, { show: false }], [1.3, P6()]],
});
g.anim('Balançar a argola', { seconds: 1.6, loop: true }, { eixo_argola: [[0, { rz: 0 }], [0.3, { rz: 16 }], [0.7, { rz: -13 }], [1.1, { rz: 8 }], [1.4, { rz: -4 }], [1.6, { rz: 0 }]] });
