// Mossberg 500 de serviço, escopeta de bomba calibre 12 com protetor térmico. 1010 mm de comprimento, cano de 508 mm, 7+1 tiros. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('Mossberg 500', { finish: 'Fosfatizado', stock: 'Preto', stockColor: '#1b1d1f', wear: 0.4 });
const M = g.metal(undefined, g.wear * 0.4), F = g.metal(), liso = g.metal(undefined, 0), aco = g.steel('#8a8e91', 0.28);
const pol = mat('plastic', { color: '#1d2022', rough: 0.54, grain: 0.7 }).layer('bump', { size: 0.0007, depth: 0.00002, oct: 2 }).layer('cavitycolor', { color: '#0a0a09', amount: 0.35 }).layer('scratch', { amount: 0.08, scale: 1.6, depth: 0.2 }).layer('dust', { color: '#6f7072', amount: 0.06 }).name('Polímero');
const TB = -27.5; // eixo do tubo do depósito

/* ---------- cano ---------- */
let cano = g.barrel([[-22, 13], [8, 13.2], [20, 12.9], [60, 12.1], [140, 11.4], [300, 11], [506, 10.9], [508, 10.4]], 18.5).subtract(g.turn([[-30, 11.3], [-20.4, 11.3], [-20, 10.7], [50, 10.6], [54, 9.2]], { seg: 64 }));
// luva que abraça o tubo e segura o cano
const luva = g.bar(circle(14.4, 72).move(0, TB).union(shape([[-6, TB + 8], [6, TB + 8], [8, -6], [-8, -6]])).round(1.6), 440, 462, { b: 0.8 }).subtract(g.turn([[430, 12.96], [480, 12.96]], { y: TB, seg: 72 }), g.turn([[430, 9.6], [480, 9.6]], { seg: 48 }));
g.part('Cano', [cano, luva], liso);
g.part('Base da massa', g.plate([[482, 9.4], [487, 13], [491, 17.6], [497, 17.6], [500, 13], [503, 9.4]], 5, { r: 0.8, b: 0.6 }), M);
g.part('Massa de mira', g.turn([[-1.9, 0.4], [-1.3, 1.45], [0, 1.95], [1.3, 1.45], [1.9, 0.4]], { seg: 32 }).move(494, 19, 0), g.brass());

/* ---------- tubo do depósito ---------- */
g.part('Tubo do depósito', [g.turn([[-11, 12.8], [460, 12.8]], { y: TB, seg: 80, bore: 11.7 })], M);
// protetor térmico de chapa, com três fileiras de furos ovais
let prot = g.turn([[16, 17.4], [430, 17.4]], { seg: 96, bore: 16 }).subtract(g.box(0, 440, -40, -9, 60), ...[-52, 0, 52].flatMap((a) => Array.from({ length: 11 }, (_, i) => g.box(34 + i * 35, 57 + i * 35, 10, 24, 7, { r: 3.4 }).rotate(a, 0, 0))));
g.part('Protetor térmico', prot.bevel({ width: 0.4, segments: 2, angle: 46 }), M);
g.part('Parafusos do protetor', [30, 416].flatMap((x) => [1, -1].map((s) => g.screw(x, -4, s * 16.4, 3, 'slot', 30))), aco);
g.part('Tampa do tubo', [g.turn([[462.3, 14.2], [463, 15], [476, 15], [478, 14.2], [481, 11.4], [483, 7], [483.6, 3]], { y: TB, seg: 80 }), g.turn([[453, 11.4], [464, 11.4]], { y: TB, seg: 48 })], g.knurl(liso, 464, 475, 15, { y: TB, pitch: 1.7 }).res(2));
g.part('Argola dianteira', [g.box(467, 473, TB - 19.4, TB - 12, 6, { r: 1 }), g.wire([[470, TB - 17.4, -4], [470, TB - 19, -13], [470, TB - 27, -14], [470, TB - 29.4, 0], [470, TB - 27, 14], [470, TB - 19, 13], [470, TB - 17.4, 4]], 1.6, { seg: 16 })], F);
g.part('Mola do depósito', g.turn([[52, 11], [66, 11], [66.6, 10.4]], { y: TB, seg: 48 }), mat('plastic', { color: '#c8521c', rough: 0.45 }).name('Seguidor'));

/* ---------- caixa usinada de um bloco só ---------- */
const sec = shape([[-17, -41], [17, -41], [17.4, 5], [16, 13], [11, 19.4], [6, 21.4], [-6, 21.4], [-11, 19.4], [-16, 13], [-17.4, 5]]).round(2.4);
let cx = g.bar(sec, -218, 0, { b: 0.7 }).intersect(g.plate([[4, -60], [4, 30], [-166, 30], ...smooth2([[-166, 21.6], [-180, 21], [-196, 18], [-208, 12], [-216, 4], [-218, -4]], 8), [-218, -60]], 60, { b: 0 }));
cx = cx.subtract(
  g.bar(shape([[-12.8, -39], [12.8, -39], [12.8, 5], [8, 13], [-8, 13], [-12.8, 5]]).round(2), -204, -9), g.turn([[-20, 13.25], [4, 13.25]], { seg: 64 }), g.turn([[-20, 12.9], [4, 12.9]], { y: TB, seg: 64 }),
  g.both((s) => g.box(-196, 6, -26, -15, 3.2, { z: 13 * s })), g.box(-114, -14, -50, -30, 23, { r: 3 }), g.box(-206, -108, -50, -30, 25.7), g.box(-114, -14, -50, -30, 24.6, { r: 2 }),
  // trilho onde corre o botão da trava
  g.box(-198.6, -164.6, 15.2, 30, 9.8, { r: 1 }));
// janela de ejeção, só do lado direito
cx = cx.subtract(g.plate([[-24, -9.6], [-24, 12.6], [-100, 12.6], [-104, 8.6], [-104, -5.6], [-100, -9.6]], 20, { r: 3, b: 0, z: 17 }));

// janela de ejeção, só do lado direito
let mCx = g.hollow(M, -203, -10, -38, 12.6, 12.4);
mCx = g.brand(mCx, -66, -4, -16.2, 82, { model: 'MOSSBERG 500', cal: '12', serial: 'FB-26-070', fill: '#a9adb0', depth: 0.6 });
g.part('Caixa', cx.bevel({ width: 0.5, segments: 2, angle: 46 }), mCx.res(2));
g.part('Pinos da caixa', [g.pin(-124, -31, 3.1, 33.2, { b: 0.5 }), g.pin(-188, -26, 3.1, 33.2, { b: 0.5 })], aco);

/* ---------- ferrolho e barras de acionamento ---------- */
let fer = g.bar(circle(11.9, 72).intersect(rect(24.6, 21.4)).round(0.8), -112, -22.4, { b: 0.8 }).subtract(g.box(-54, -20, -2.6, 3.4, 5, { z: 11.4, r: 0.4 }), g.box(-104, -80, -13, -6, 30), g.turn([[-23.6, 10.8], [-20, 10.8]], { seg: 56 }));
g.part('Ferrolho', fer.bevel({ width: 0.3, segments: 1, angle: 50 }), g.steel('#a4a8aa', 0.24));
g.part('Extrator', g.plate([[-53, -2.2], [-53, 3], [-26, 3], [-20.6, 2.2], [-20.6, -1.4], [-26, -2.2]], 3, { r: 0.6, b: 0.4, z: 10.4 }), aco);
g.part('Carro do ferrolho', [g.box(-98, -58, -15, -9.4, 23.4, { r: 1 }), g.both((s) => g.box(-92, -64, -25.4, -10, 2.6, { z: 11.4 * s, r: 0.6 }))], aco);
g.part('Barras de acionamento', [g.both((s) => g.box(-92, 116, -25, -16, 2, { z: 13 * s, r: 0.5 })), g.turn([[96, 14.5], [243, 14.5]], { y: TB, seg: 72, bore: 13.1 }), g.turn([[241.6, 16.6], [245.4, 16.6], [246, 16]], { y: TB, seg: 72, bore: 13.2 }).subtract(g.box(230, 250, -11, -3, 40), g.both((s) => g.box(230, 250, TB - 3, TB + 3, 4, { z: 17 * s })))], liso);

/* ---------- telha com os gomos em volta ---------- */
const cana = Array.from({ length: 21 }, (_, i) => { const a = Math.PI * (1.12 + (i / 20) * 0.76); return [Math.cos(a) * 24.5, TB + 2 + Math.sin(a) * 22]; });
let telha = g.body([[88, -4.6, -46, 44, 2.7, 2.3], [96, -4, -50.6, 49, 2.7, 2.3], [230, -4, -50.6, 49, 2.7, 2.3], [240, -4.6, -46, 44, 2.7, 2.3]], { cap: [2, 2], steps: 8, seg: 112 }).subtract(g.turn([[80, 13.9], [260, 13.9]], { seg: 64 }), g.turn([[80, 18], [260, 18]], { seg: 64 }), g.turn([[80, 14.4], [260, 14.4]], { y: TB, seg: 72 }), ...cana.filter((_, i) => i % 2 === 0).map(([z, y]) => g.turn([[100, 0.4], [104, 1.7], [222, 1.7], [226, 0.4]], { y, z, seg: 14 })));
g.part('Telha', telha.bevel({ width: 0.6, segments: 2, angle: 55 }).refine({ edge: 7 }), pol);

/* ---------- elevador dos cartuchos ---------- */
g.part('Elevador', [g.plate([[-118, -37], [-112, -34], [-104, -38], [-19, -40.6], [-17, -42], [-104, -42.4], [-114, -41]], 20.6, { r: 0.6, b: 0.6 }).subtract(g.box(-74, -10, -50, -30, 8.6, { r: 3 })), g.both((s) => g.plate([[-124, -34], [-112, -30], [-100, -37], [-100, -41], [-118, -40]], 2, { r: 1.4, b: 0.4, z: 9.6 * s }))], aco);

/* ---------- grupo do gatilho ---------- */
const fora = smooth2([[-116, -42], [-121, -48], [-129, -60], [-138, -69], [-150, -74], [-170, -75.4], [-190, -74.4], [-201, -69], [-208, -58], [-212, -46]], 6), dentro = smooth2([[-131, -47], [-135, -56], [-142, -64.4], [-152, -69], [-170, -70.4], [-187, -69.4], [-194, -64], [-197.6, -56], [-198, -48], [-192, -45.8], [-170, -45.4], [-140, -45.4]], 6, true);
let gg = g.plate(shape([...fora, [-213.4, -43], [-213.4, -40], [-206, -36], [-116, -36]]).subtract(shape(dentro)), 24.8, { b: 1.4, seg: 3 });
// o arco é mais estreito que a base
gg = gg.subtract(g.both((s) => g.plate([[-108, -47.6], [-220, -47.6], [-220, -90], [-108, -90]], 8, { b: 0, z: 12.6 * s })), g.box(-182, -158, -52, -30, 7.6));
g.part('Guarda-mato', gg.bevel({ width: 1, segments: 3, angle: 60 }), g.mark(pol, '12', -207, -40, 12.5, 4, { depth: 0.1 }));
g.part('Gatilho', g.trigger(-168, -42, { h: 27, w: 7, curve: 7, d: 7 }), aco);
g.part('Botão da trava', [g.box(-186, -166, 14.6, 20.2, 9, { r: 1.2 }), ...[0, 1, 2, 3, 4].map((i) => g.box(-183 + i * 3.4, -181.4 + i * 3.4, 19.4, 21.4, 8, { r: 0.5 }))], F);
g.part('Ponto vermelho da trava', cylinder(1.7, 1.2, { segments: 24 }).move(-191.4, 15.3, 0), mat({ color: '#c02a1c', rough: 0.4 }).name('Vermelho'));
g.part('Soltador da telha', g.plate([[-126, -44], [-118, -44], [-117, -50], [-120, -54], [-125, -53]], 3, { r: 1, b: 0.6, z: -9 }), F);

/* ---------- coronha ---------- */
let co = g.body([[-486, -40, -160, 39, 2.4, 2.4], [-478, -39.4, -158, 40, 2.4, 2.4], [-430, -34, -139, 41.6, 2.4, 2.4], [-380, -28, -119, 42, 2.4, 2.4], [-340, -23, -102, 42, 2.4, 2.4], [-316, -20.4, -93, 41, 2.4, 2.4], [-300, -19.4, -92, 40, 2.4, 2.5], [-288, -17.4, -88, 39, 2.4, 2.5], [-272, -12, -74, 38, 2.5, 2.4], [-256, -6, -60, 36.6, 2.7, 2.5], [-238, 0, -50, 35.6, 3, 2.7], [-218.4, 5, -42.4, 34.6, 3.2, 3.2]], { steps: 7, seg: 112 });
g.part('Coronha', co.bevel({ width: 0.7, segments: 2, angle: 60 }), g.grip(g.grip(pol, 'checker', [[-252, -22], [-262, -52], [-280, -82], [-296, -88], [-300, -60], [-292, -40]], { pitch: 1.7, depth: 0.4 }), 'lines', [[-500, -152], [-500, -154], [-498, -154], [-498, -152]], { border: false, depth: 0 }));
g.part('Soleira de borracha', g.body([[-502, -43, -161, 37, 2.4, 2.4], [-500, -42, -162.4, 39.6, 2.4, 2.4], [-486.2, -40, -160.4, 40, 2.4, 2.4]], { steps: 6, seg: 112 }).subtract(...Array.from({ length: 9 }, (_, i) => g.box(-497, -490, -150 + i * 11.6, -144.6 + i * 11.6, 80, { r: 2.4 }))).bevel({ width: 0.5, segments: 2, angle: 55 }), g.rubber());
g.part('Argola traseira', [g.pin(-440, -139, 3, 7, { b: 0.6 }), g.box(-443, -437, -144, -134, 7, { r: 1 }), g.wire([[-440, -141, -4], [-440, -143, -13], [-440, -151, -14], [-440, -153.4, 0], [-440, -151, 14], [-440, -143, 13], [-440, -141, 4]], 1.6, { seg: 16 })], F);

/* ---------- cartuchos ---------- */
const plast = mat('plastic', { color: '#a3170f', rough: 0.34, grain: 0.2 }).glsl('float a=atan(P.z,P.y); s.height+=0.00003*sin(P.x*0.0+a*0.0);', {}, { label: 'Plástico' }).name('Plástico vermelho');
const cart = (x, y) => ({ lata: g.turn([[0, 9.6], [0.4, 11], [1.6, 11.1], [1.8, 10.35], [2.6, 10.3], [15.6, 10.3], [16, 10.05]], { seg: 64 }).subtract(g.turn([[-1, 3.1], [0.4, 3.1]], { seg: 32 }), g.turn([[-1, 9.2], [0.25, 9.2]], { seg: 48 }).subtract(g.turn([[-2, 4], [2, 4]], { seg: 32 }))).union(g.turn([[0.2, 2.7], [4, 2.7]], { seg: 32 })).move(x, y, 0), corpo: g.turn([[14, 10.02], [55.6, 10.02], [57.6, 9.4], [58.4, 8], [57.4, 5.6], [55.8, 0.4]], { seg: 64 }).move(x, y, 0) });
const c1 = cart(-12, TB);
g.part('Base do cartucho', c1.lata, g.brass());
g.part('Corpo do cartucho', c1.corpo.subtract(...[0, 60, 120].map((a) => g.box(-2.5, 2.5, -0.25, 0.25, 18).rotate(a, 0, 0).move(-12 + 58, TB, 0))), plast);
const usado = cart(-22.2, 0);
g.part('Base do cartucho usado', usado.lata, g.brass());
g.part('Corpo do cartucho usado', g.turn([[14, 10.02], [66, 10.1], [69.4, 10.4]], { seg: 64, bore: 9.1 }).move(-22.2, 0, 0), plast);
/* ---------- partes móveis ---------- */
g.joint('eixo_telha', 168, TB, 0, ['Telha', 'Barras de acionamento']);
g.joint('eixo_ferrolho', -22, 0, 0, ['Ferrolho', 'Extrator', 'Carro do ferrolho']);
g.joint('eixo_gatilho', -172, -36, 0, ['Gatilho']);
g.joint('eixo_trava', -176, 20, 0, ['Botão da trava']);
g.joint('eixo_elevador', -114, -35, 0, ['Elevador']);
g.joint('eixo_cartucho', -12, TB, 0, ['Base do cartucho', 'Corpo do cartucho']);
g.joint('eixo_capsula', -22, 0, 0, ['Base do cartucho usado', 'Corpo do cartucho usado']);
g.joint('eixo_cano', 508, 0, 0, ['Cano', 'Base da massa', 'Massa de mira', 'Protetor térmico', 'Parafusos do protetor']);
g.joint('eixo_tampa', 470, TB, 0, ['Tampa do tubo', 'Argola dianteira']);
g.socket('soquete_boca', 508.6, 0);
g.socket('soquete_ejecao', -62, 2, 17);
g.socket('soquete_mira', -150, 22.4);
g.socket('soquete_mao_direita', -266, -50);
g.socket('soquete_mao_esquerda', 168, -50);

const CUR = 90, ARMA = g.group.name, junta = (...L) => { const T = {}; for (const o of L) for (const k in o) T[k] = [...(T[k] ?? []), ...o[k]]; for (const k in T) T[k].sort((a, b) => a[0] - b[0]); return T; };
const P6 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => ({ x, y, z, rx, ry, rz });
// disparo: gatilho e coice
const tiro = (t) => ({ eixo_gatilho: [[t, { rz: 0 }], [t + 0.05, { rz: -13 }], [t + 0.28, { rz: -13 }], [t + 0.38, { rz: 0 }]], [ARMA]: [[t + 0.05, { x: 0, rz: 0 }], [t + 0.1, { x: -26, rz: 5.5 }], [t + 0.2, { x: -14, rz: 3 }], [t + 0.42, { x: 0, rz: 0 }]] });
// bomba: atrás, joga o cartucho usado; à frente, sobe o próximo
const bomba = (t, fim) => ({
  eixo_telha: [[t, { x: 0 }], [t + 0.17, { x: -CUR }], [t + 0.25, { x: -CUR }], [t + 0.44, { x: 0 }]], eixo_ferrolho: [[t, { x: 0 }], [t + 0.17, { x: -CUR }], [t + 0.25, { x: -CUR }], [t + 0.44, { x: 0 }]],
  eixo_capsula: [[t, P6()], [t + 0.15, P6(-82)], [t + 0.21, P6(-92, 12, 46, 0, -50)], [t + 0.36, P6(-120, 14, 170, 40, -190)], [t + 0.8, P6(-180, -430, 330, 160, -420)], [fim - 0.02, P6(-180, -430, 330, 160, -420)], [fim, P6()]],
  eixo_cartucho: [[t + 0.12, P6()], [t + 0.21, P6(-66)], [t + 0.25, P6(-66)], [t + 0.31, P6(-60, 13, 0, 0, 0, 8)], [t + 0.42, P6(-10.2, -TB)], [t + 0.45, P6(-10.2, -TB)], [t + 0.46, P6()]],
  eixo_elevador: [[t + 0.25, { rz: 0 }], [t + 0.31, { rz: 13 }], [t + 0.38, { rz: 15 }], [t + 0.48, { rz: 0 }]],
});
// um cartucho entrando no tubo por baixo
const enfia = (t) => ({
  eixo_cartucho: [[t, P6()], [t + 0.01, P6(-110, -300, 40, 0, 0, 30)], [t + 0.26, P6(-66, -34, 0, 0, 0, 12)], [t + 0.36, P6(-62, -1, 0, 0, 0, 2)], [t + 0.52, P6()]],
  eixo_elevador: [[t + 0.28, { rz: 0 }], [t + 0.37, { rz: 19 }], [t + 0.47, { rz: 19 }], [t + 0.56, { rz: 0 }]],
});
const vira = (a, b) => ({ [ARMA]: [[a, { x: 0, rx: 0, rz: 0 }], [a + 0.25, { x: 0, rx: -24, rz: 12 }], [b - 0.25, { x: 0, rx: -24, rz: 12 }], [b, { x: 0, rx: 0, rz: 0 }]] });
g.anim('Atirar', { seconds: 0.6, cues: [[0.05, 'tiro']] }, tiro(0));
g.anim('Bombear', { seconds: 1, cues: [[0.15, 'bomba_tras'], [0.2, 'capsula'], [0.44, 'bomba_frente']] }, bomba(0, 1));
g.anim('Atirar e bombear', { seconds: 1.4, cues: [[0.05, 'tiro'], [0.55, 'bomba_tras'], [0.6, 'capsula'], [0.84, 'bomba_frente']] }, junta(tiro(0), bomba(0.4, 1.4)));
g.anim('Colocar um cartucho', { seconds: 1.1, cues: [[0.72, 'cartucho_entra']] }, junta(vira(0, 1.1), enfia(0.22)));
g.anim('Recarga', { seconds: 2.9, cues: [0, 1, 2, 3].map((i) => [0.7 + 0.58 * i, 'cartucho_entra']) }, junta(vira(0, 2.9), ...[0, 1, 2, 3].map((i) => enfia(0.2 + 0.58 * i))));
// vazia: telha atrás, um cartucho direto pela janela, fecha e enche o tubo
g.anim('Recarga vazia', { seconds: 4, cues: [[0.17, 'bomba_tras'], [0.95, 'cartucho_entra'], [1.25, 'bomba_frente'], ...[0, 1, 2, 3].map((i) => [2 + 0.52 * i, 'cartucho_entra'])] }, junta(
  { eixo_telha: [[0, { x: 0 }], [0.17, { x: -CUR }], [1.05, { x: -CUR }], [1.25, { x: 0 }]], eixo_ferrolho: [[0, { x: 0 }], [0.17, { x: -CUR }], [1.05, { x: -CUR }], [1.25, { x: 0 }]],
    eixo_capsula: [[0, P6()], [0.15, P6(-82)], [0.21, P6(-92, 12, 46, 0, -50)], [0.36, P6(-120, 14, 170, 40, -190)], [0.6, P6(-180, -430, 330, 160, -420)], [0.61, P6(-150, -200, 200)], [0.85, P6(-66, 4, 34)], [0.95, P6(-64, -6)], [1.07, P6(-64, -4)], [1.23, P6()]] },
  { [ARMA]: [[0, { x: 0, rx: 0, rz: 0 }], [0.3, { x: 0, rx: 22, rz: 6 }], [1.05, { x: 0, rx: 22, rz: 6 }]] }, { [ARMA]: [[1.45, { x: 0, rx: -24, rz: 12 }], [3.7, { x: 0, rx: -24, rz: 12 }], [4, { x: 0, rx: 0, rz: 0 }]] }, ...[0, 1, 2, 3].map((i) => enfia(1.48 + 0.55 * i))));
g.anim('Trocar a trava', { seconds: 1, cues: [[0.15, 'seletor'], [0.75, 'seletor']] }, { eixo_trava: [[0, { x: 0 }], [0.15, { x: -10 }], [0.6, { x: -10 }], [0.75, { x: 0 }]] });
g.anim('Desmontar o cano', { seconds: 3.8, cues: [[0.2, 'bomba_tras'], [0.5, 'peca_solta'], [1.35, 'peca_solta'], [3.4, 'peca_encaixa']] }, {
  eixo_telha: [[0, { x: 0 }], [0.17, { x: -CUR }], [0.3, { x: -CUR }], [0.45, { x: -45 }], [3.4, { x: -45 }], [3.6, { x: 0 }]], eixo_ferrolho: [[0, { x: 0 }], [0.17, { x: -CUR }], [0.3, { x: -CUR }], [0.45, { x: -45 }], [3.4, { x: -45 }], [3.6, { x: 0 }]],
  eixo_capsula: [[0, P6()], [0.15, P6(-82)], [0.21, P6(-92, 12, 46, 0, -50)], [0.36, P6(-120, 14, 170, 40, -190)], [0.8, P6(-180, -430, 330, 160, -420)], [2.9, P6(-180, -430, 330, 160, -420)], [2.91, P6()]],
  eixo_tampa: [[0.5, P6()], [1.05, P6(14, 0, 0, 720)], [1.4, P6(90, -60, 0, 720)], [2.5, P6(90, -60, 0, 720)], [2.85, P6(14, 0, 0, 720)], [3.4, P6()]],
  eixo_cano: [[1.05, P6()], [1.35, P6(80)], [1.7, P6(170, 30)], [2.3, P6(170, 30)], [2.55, P6(80)], [2.8, P6()]],
});
