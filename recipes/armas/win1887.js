// Winchester 1887, escopeta de alavanca calibre 12 com bloco de culatra que rola junto com a alavanca. 1000 mm de comprimento, cano de 508 mm, 5 tiros no tubo. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('Winchester 1887', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.46 });
const M = g.metal(), W = g.furniture(), aco = g.steel('#a0a3a6', 0.28), esc = g.steel('#55585c', 0.42), liga = g.metal('Bronze'), TB = -28, PX = -44, PY = -50;

/* ---------- cano e depósito ---------- */
g.part('Cano', g.barrel([[-18, 14.4], [10, 14.4], [40, 13.4], [180, 12.2], [506, 11.2], [508, 10.6]], 18.5), M);
g.part('Tubo do depósito', g.turn([[-10, 12.8], [356, 12.8]], { y: TB, seg: 72 }), M);
g.part('Tampa do tubo', [g.turn([[352, 13.4], [353, 14], [364, 14], [366, 12.6], [368, 6]], { y: TB, seg: 64 }).subtract(g.box(366.4, 370, TB - 0.8, TB + 0.8, 14))], g.knurl(M, 354, 363, 14, { y: TB, pitch: 1.5 }));
g.part('Braçadeira', g.bar(circle(15.4, 64).move(0, TB).union(circle(14.6, 64)).union(rect(15, 28).move(0, TB / 2)), 326, 340, { b: 1.4 }).subtract(g.turn([[320, 11.7], [350, 11.7]], { seg: 48 }), g.turn([[320, 12.7], [350, 12.7]], { y: TB, seg: 48 })), M);
g.part('Massa de mira', [g.plate([[486, 10.4], [488, 13], [498, 13], [500, 10.4]], 5, { b: 0.8 }), g.turn([[-2, 0.4], [-1.4, 1.7], [0, 2.2], [1.4, 1.7], [2, 0.4]], { seg: 32 }).move(493, 14.4, 0)], g.brass());
let gm = g.body([[8, -8, -46, 42, 2.8, 2.3], [16, -7, -49, 46, 2.8, 2.3], [120, -7, -49, 46, 2.8, 2.3], [214, -8, -45, 40, 2.8, 2.3], [224, -9, -43, 36, 2.8, 2.3]], { cap: [2, 3], steps: 8, seg: 104 }).subtract(g.turn([[0, 14.5], [40, 13.6], [180, 12.4], [240, 12.2]], { seg: 56 }), g.turn([[0, 13], [240, 13]], { y: TB, seg: 56 }));
g.part('Guarda-mão', gm.bevel({ width: 0.6, segments: 2, angle: 54 }), W);
g.part('Parafusos do guarda-mão', [40, 190].map((x) => g.both((s) => g.screw(x, -26, s * (x < 100 ? 23 : 21), 3.2, 'slot', 20))), esc);

/* ---------- caixa alta de lados planos, aberta em cima para o bloco ---------- */
const perfil = shape([[2, 14], [2, -44], [-8, -58], [-38, -66], [-96, -66], [-116, -58], [-140, -44], [-154, -40], [-154, -8], [-146, 4], [-128, 14], [-110, 17], [-26, 17], [-12, 16]]).round(4);
let cx = g.plate(perfil, 38, { b: 2.4, seg: 4 }).subtract(g.box(-120, -16, -90, 40, 27.4, { r: 1 }), g.turn([[-24, 14.6], [10, 14.6]], { seg: 56 }), g.turn([[-30, 13], [10, 13]], { y: TB, seg: 56 }), g.both((s) => g.plate(perfil.offset(-7), 1.6, { b: 0.5, z: s * 19.2 })));
g.part('Caixa', cx.bevel({ width: 0.4, segments: 2, angle: 48 }), g.brand(M, -104, -24, -18.4, 74, { look: 'emblema', model: 'MODELO 1887', cal: '12', serial: 'FB-26-075' }));
g.part('Parafusos da caixa', [[PX, PY, 7], [-18, -40, 4], [-132, -24, 4.4], [-100, -56, 3.6]].flatMap(([x, y, r]) => [1, -1].map((s) => g.screw(x, y, s * 19, r, 'slot', 25))), esc);

/* ---------- bloco de culatra que rola: gira com a alavanca ---------- */
const arco = (r, a, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [PX + Math.cos(t) * r, PY + Math.sin(t) * r]; });
let bl = g.plate([...arco(67, 66, 150, 16), [PX - 40, PY - 6], [PX - 14, PY - 12], [PX + 10, PY - 10], [PX + 12, PY + 10], [-18, -14]], 26.4, { r: 1, b: 1 }).subtract(g.turn([[-24, 11.4], [-10, 11.4]], { seg: 40 }), g.box(-110, -52, -12, 30, 7.4, { r: 2 }));
g.part('Ferrolho', bl, g.steel('#8f9396', 0.26));
g.part('Extratores', g.both((s) => g.plate([[-50, 6], [-50, 10], [-20, 9], [-15, 7], [-15, 4], [-22, 4]], 2.4, { r: 0.8, b: 0.4, z: s * 13.6 })), aco);
// em repouso o cão está armado, baixo e fora da linha da mira: o tiro derruba e a alavanca arma de novo
const ARMADO = 42;
g.part('Cão', g.plate(smooth2([[-66, -10], [-58, -2], [-60, 8], [-68, 16], [-78, 24], [-88, 27], [-92, 24], [-84, 18], [-80, 10], [-82, 0], [-78, -10]], 5, true), 6.8, { b: 1.6, seg: 4 }).move(72, 4, 0).rotate(0, 0, ARMADO).move(-72, -4, 0), g.knurl(aco, -109, -96, 6, { y: 8, pitch: 1.2 }));
g.part('Elevador', g.plate([[-100, -47], [-92, -43], [-22, -43], [-18, -46], [-90, -50]], 22, { r: 0.8, b: 0.6 }), aco);

/* ---------- alavanca em laço, uma peça só com o bloco ---------- */
const fora = smooth2([[-126, -66], [-150, -64], [-182, -62], [-214, -66], [-238, -76], [-246, -90], [-240, -102], [-222, -106], [-190, -101], [-158, -96], [-134, -92], [-122, -82]], 9, true), dentro = smooth2([[-134, -72], [-156, -71], [-184, -69], [-210, -72], [-230, -80], [-236, -90], [-230, -97], [-214, -98], [-188, -93.6], [-160, -89], [-140, -85], [-131, -79]], 9, true);
let al = g.plate(shape(fora).subtract(shape(dentro)), 13, { b: 2.4, seg: 4 }).union(g.plate(shape(smooth2([[-40, -56], [-58, -66], [-74, -82], [-92, -92], [-112, -94], [-124, -88], [-127, -74], [-122, -66], [-130, -62], [-136, -76], [-133, -94], [-118, -102], [-92, -101], [-70, -91], [-52, -76], [-34, -64]], 9, true)), 13, { b: 2, seg: 4 }), g.plate([[-34, -52], [-58, -46], [-70, -58], [-60, -72], [-36, -66]], 13, { r: 4, b: 1 }));
g.part('Alavanca', al.refine({ edge: 7 }), M);
g.part('Suporte do gatilho', g.plate([[-118, -44], [-88, -50], [-88, -58], [-96, -63], [-114, -63], [-120, -56]], 27.2, { r: 1, b: 0.6 }).subtract(g.box(-110, -92, -80, -40, 7)), M);
g.part('Gatilho', g.trigger(-98, -58, { h: 30, w: 6, curve: 6, d: 6 }), aco);

/* ---------- coronha ---------- */
let cor = g.body([[-486, -56, -170, 36, 2.5, 2.4], [-478, -55, -172, 41, 2.5, 2.4], [-420, -48, -152, 42, 2.5, 2.4], [-340, -40, -122, 41, 2.5, 2.4], [-280, -33, -98, 39, 2.5, 2.4], [-240, -28, -80, 36, 2.4, 2.4], [-210, -22, -68, 34, 2.4, 2.4], [-180, -14, -56, 34, 2.6, 2.5], [-152, -8, -42, 35, 3, 3]], { cap: [1, 0.6], steps: 8, seg: 112 });
g.part('Coronha', cor.bevel({ width: 0.6, segments: 2, angle: 58 }), W);
g.part('Chapa da soleira', g.plate([[-483, -56.4], [-489, -59], [-491, -112], [-489, -164], [-485, -170.6], [-481, -170.6]], 41, { r: 2, b: 2.8, seg: 4 }), M);
g.part('Parafusos da soleira', [-74, -152].map((y) => g.screw(0, 0, 0, 4, 'slot', 90).rotate(0, -90, 0).move(-489, y, 0)), esc);
g.part('Cauda da caixa', [g.plate([[-148, -2], [-176, -11], [-206, -19.4], [-206, -23], [-176, -15], [-148, -6]], 12, { r: 1, b: 0.8 }), g.plate([[-128, -46], [-160, -45], [-196, -58], [-198, -65], [-160, -52], [-128, -56]], 12, { r: 1, b: 0.8 })], M);
g.part('Medalhão', g.both((s) => g.turn([[0, 11], [1.2, 11], [2, 9.6], [2, 0]], { seg: 56 }).rotate(0, -90 * s, 0).move(-350, -78, s * 19.8)), liga);

/* ---------- cartuchos e partes móveis ---------- */
const a = g.shotshell(-12, TB), u = g.shotshell(-17, 0, 0, { usado: true });
g.part('Base do cartucho', a.base, g.brass()); g.part('Corpo do cartucho', a.corpo, g.hull('#1f5a34')); g.part('Base do cartucho usado', u.base, g.brass()); g.part('Corpo do cartucho usado', u.corpo, g.hull('#1f5a34'));
g.joint('eixo_cao', -72, -4, 0, ['Cão']);
g.joint('eixo_alavanca', PX, PY, 0, ['Alavanca', 'Ferrolho', 'Extratores', 'eixo_cao']);
g.joint('eixo_elevador', -98, -46, 0, ['Elevador']); g.joint('eixo_gatilho', -101, -62, 0, ['Gatilho']);
g.joint('eixo_cartucho', -12, TB, 0, ['Base do cartucho', 'Corpo do cartucho']); g.joint('eixo_capsula', -17, 0, 0, ['Base do cartucho usado', 'Corpo do cartucho usado']);
g.socket('soquete_boca', 508, 0); g.socket('soquete_ejecao', -60, 20, 0); g.socket('soquete_mira', -60, 20); g.socket('soquete_mao_direita', -190, -64); g.socket('soquete_mao_esquerda', 120, -48);
const ARMA = g.group.name, GIRO = 56, Z = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
const junta = (...L) => { const T = {}; for (const o of L) for (const k in o) T[k] = [...(T[k] ?? []), ...o[k]]; for (const k in T) T[k].sort((p, q) => p[0] - q[0]); return T; };
const tiro = (t) => ({ eixo_gatilho: [[t, { rz: 0 }], [t + 0.05, { rz: -13 }], [t + 0.24, { rz: -13 }], [t + 0.32, { rz: 0 }]], eixo_cao: [[t + 0.02, { rz: 0 }], [t + 0.05, { rz: -ARMADO, ease: 'linear' }]], [ARMA]: [[t + 0.05, { x: 0, rz: 0 }], [t + 0.1, { x: -26, rz: 6 }], [t + 0.2, { x: -14, rz: 3 }], [t + 0.44, { x: 0, rz: 0 }]] });
const acao = (t, fim, sai = true) => ({
  eixo_alavanca: [[t, { rz: 0 }], [t + 0.24, { rz: GIRO }], [t + 0.36, { rz: GIRO }], [t + 0.6, { rz: 0 }]],
  eixo_elevador: [[t + 0.2, { rz: 0 }], [t + 0.32, { rz: 15 }], [t + 0.46, { rz: 15 }], [t + 0.56, { rz: 0 }]],
  ...(sai ? { eixo_capsula: [[t + 0.04, Z], [t + 0.2, { ...Z, x: -60, y: 8 }], [t + 0.27, { ...Z, x: -72, y: 46, rz: 40 }], [t + 0.5, { ...Z, x: -110, y: 170, z: 50, ry: 60, rz: 220 }], [t + 0.95, { ...Z, x: -170, y: -420, z: 130, ry: 160, rz: 640 }], [fim - 0.02, { ...Z, x: -170, y: -420, z: 130, ry: 160, rz: 640 }], [fim, Z]] } : {}),
  eixo_cartucho: [[t + 0.1, Z], [t + 0.22, { ...Z, x: -76 }], [t + 0.32, { ...Z, x: -72, y: 18, rz: 12 }], [t + 0.52, { ...Z, x: -5, y: -TB }], [t + 0.58, { ...Z, x: -5, y: -TB }], [t + 0.59, Z]],
});
const enfia = (t) => ({ eixo_cartucho: [[t, Z], [t + 0.01, { ...Z, x: -150, y: 190, z: 60, rz: -30 }], [t + 0.26, { ...Z, x: -80, y: 40, rz: -20 }], [t + 0.36, { ...Z, x: -74, y: 4 }], [t + 0.5, Z]] });
const n = [0, 1, 2, 3, 4], fr = 0.4 + n.length * 0.54;
g.anim('Atirar', { seconds: 0.7, cues: [[0.05, 'tiro'], [0.6, 'cao']] }, junta(tiro(0), { eixo_cao: [[0.42, { rz: -ARMADO }], [0.62, { rz: 0 }]] }));
g.anim('Acionar a alavanca', { seconds: 1.4, cues: [[0.2, 'alavanca_abre'], [0.27, 'capsula'], [0.58, 'alavanca_fecha']] }, acao(0, 1.4));
g.anim('Atirar e recarregar', { seconds: 1.9, cues: [[0.05, 'tiro'], [0.64, 'alavanca_abre'], [0.7, 'capsula'], [1.02, 'alavanca_fecha']] }, junta(tiro(0), acao(0.46, 1.9), { eixo_cao: [[0.5, { rz: -ARMADO }], [0.68, { rz: 0 }]] }));
g.anim('Colocar um cartucho', { seconds: 1.5, cues: [[0.2, 'alavanca_abre'], [0.76, 'cartucho_entra'], [1.35, 'alavanca_fecha']] }, junta({ eixo_alavanca: [[0, { rz: 0 }], [0.24, { rz: GIRO }], [1.1, { rz: GIRO }], [1.36, { rz: 0 }]] }, enfia(0.4)));
g.anim('Recarga', { seconds: fr + 0.5, cues: [[0.2, 'alavanca_abre'], ...n.map((i) => [0.76 + 0.54 * i, 'cartucho_entra']), [fr + 0.36, 'alavanca_fecha']] }, junta({ eixo_alavanca: [[0, { rz: 0 }], [0.24, { rz: GIRO }], [fr + 0.1, { rz: GIRO }], [fr + 0.38, { rz: 0 }]], [ARMA]: [[0, { x: 0, rx: 0, rz: 0 }], [0.3, { x: 0, rx: 10, rz: 14 }], [fr, { x: 0, rx: 10, rz: 14 }], [fr + 0.4, { x: 0, rx: 0, rz: 0 }]] }, ...n.map((i) => enfia(0.4 + 0.54 * i))));
g.anim('Giro com a alavanca', { seconds: 1.4, cues: [[0.25, 'alavanca_abre'], [1, 'alavanca_fecha']] }, { eixo_alavanca: [[0.05, { rz: 0 }], [0.3, { rz: GIRO }], [0.8, { rz: GIRO }], [1.05, { rz: 0 }]], [ARMA]: [[0, { rz: 0 }], [0.2, { rz: -30 }], [0.6, { rz: 150 }], [0.95, { rz: 330 }], [1.2, { rz: 360 }], [1.21, { rz: 0, ease: 'passo' }]] });
