// Benelli M4, escopeta semiautomática calibre 12 de gases, com trilho e coronha que corre. 1010 mm com a coronha aberta, cano de 470 mm, 7+1 tiros. Milímetros, x = 0 na frente da caixa, y = 0 no eixo do cano.
const g = gun('Benelli M4', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.28 });
const M = g.metal(), P = g.furniture(), aco = g.steel('#8a8e91', 0.28), esc = g.steel('#55585c', 0.42), TB = -29;
const aoX = (r, x0, x1, y, c = 0) => sdf.cylinder(r, x1 - x0, c).rotate(0, 0, 90).move((x0 + x1) / 2, y, 0);

/* ---------- cano, bloco de gases com dois pistões, depósito ---------- */
g.part('Cano', g.barrel([[-24, 13], [6, 13], [30, 12.2], [420, 11.4], [444, 11.4], [446, 10.6]], 18.5), M);
let bg = aoX(14, 54, 96, 0, 1).add(aoX(8, 50, 96, -17, 1).move(0, 0, 11), 2).add(aoX(8, 50, 96, -17, 1).move(0, 0, -11), 2);
g.part('Bloco de gases', g.sculpt(bg, 0.7), M);
g.part('Pistões', g.both((s) => g.turn([[-10, 4.4], [50, 4.4], [51, 6], [62, 6]], { y: -17, z: s * 11, seg: 32 })), aco);
g.part('Tubo do depósito', g.turn([[-10, 13.2], [424, 13.2]], { y: TB, seg: 72 }), M);
g.part('Tampa do tubo', g.turn([[420, 14.4], [421, 15.4], [440, 15.4], [442, 14], [446, 9], [447, 4]], { y: TB, seg: 72 }), g.knurl(M, 423, 438, 15.4, { y: TB, pitch: 1.8 }));
g.part('Braçadeira do tubo', [g.bar(circle(15.6, 64).move(0, TB).union(circle(14.2, 64)).union(rect(17, 30).move(0, TB / 2)), 392, 410, { b: 0.9 }).subtract(g.turn([[380, 11], [420, 11]], { seg: 40 })), g.wire([[401, TB - 14, 0], [401, TB - 20, 12], [405, TB - 30, 12], [405, TB - 30, -12], [401, TB - 20, -12]], 1.7, { closed: true })], M);
g.part('Base da massa', [g.plate([[418, 8], [420, 18], [424, 22], [438, 22], [442, 16], [442, 8]], 13, { r: 1.4, b: 1.2 }), g.both((s) => g.plate([[421, 18], [424, 38], [428, 41], [435, 41], [439, 36], [440, 16]], 2.6, { r: 2, b: 0.8, z: s * 6 }))], M);
g.part('Massa de mira', g.plate([[426.4, 20], [428, 40], [431.4, 40], [435, 20]], 2, { b: 0.3 }), aco);

/* ---------- caixa de alumínio com trilho ---------- */
const sec = shape([[-17, -46], [17, -46], [18, -38], [18, 8], [15, 17], [10, 21], [-10, 21], [-15, 17], [-18, 8], [-18, -38]]).round(2.4);
let cx = g.bar(sec, -224, 2, { b: 0.9 }).intersect(g.plate([[10, -60], [10, 40], [-190, 40], ...smooth2([[-190, 21.4], [-206, 18], [-218, 8], [-224, -6]], 8), [-224, -60]], 60, { b: 0 })).subtract(g.bar(shape([[-13.6, -42], [13.6, -42], [13.6, 6], [8, 14], [-8, 14], [-13.6, 6]]).round(2), -214, -10, { b: 0 }), g.turn([[-12, 13.4], [6, 13.4]], { seg: 56 }), g.turn([[-12, 13.6], [6, 13.6]], { y: TB, seg: 56 }), g.plate(shape([[-104, -10], [-28, -10], [-28, 13], [-96, 13], [-104, 6]]).round(3.4), 20, { b: 0, z: 18 }), g.box(-118, -12, -60, -38, 24, { r: 2 }), g.box(-210, -122, -60, -38, 26), g.box(-172, -100, 0, 5, 14, { z: 18, r: 1 }));
g.part('Caixa', cx.bevel({ width: 0.4, segments: 2, angle: 44 }), g.brand(M, -110, -14, -18.1, 84, { look: 'linha', model: 'M4 SUPER 90', cal: '12', serial: 'FB-26-072' }));
g.part('Trilho superior', g.rail(-196, -20, 21, { side: 'up', base: 5 }), M);
g.part('Alça de mira', [g.plate([[-192, 29], [-192, 36], [-170, 36], [-166, 29]], 24, { r: 1, b: 1 }), g.both((s) => g.plate([[-190, 34], [-187, 47], [-176, 47], [-172, 34]], 2.6, { r: 2.4, b: 0.8, z: s * 10.6 })), g.plate([[-184, 34], [-183.6, 47], [-180.4, 47], [-180, 34]], 15, { r: 0.6, b: 0.5 }).subtract(g.pin(0, 0, 3, 20).rotate(0, 90, 0).move(-182, 40, 0))], M);
g.part('Botão da alça', g.turn([[0, 6], [1, 6.6], [6, 6.6], [7, 5.6]], { seg: 40 }).rotate(0, -90, 0).move(-181, 34, 12), g.knurl(M, -188, -174, 6.4, { y: 34 }));
g.part('Pinos da caixa', [[-128, -34], [-206, -30]].map(([x, y]) => g.pin(x, y, 3.4, 37.4, { b: 0.7 })), esc);
g.part('Retém dos cartuchos', g.pin(-122, -18, 4, 4, { b: 0.8 }).move(0, 0, 19), aco);

/* ---------- ferrolho e elevador ---------- */
g.part('Ferrolho', [g.bar(circle(12.4, 64), -120, -24, { b: 0.8 }).subtract(g.turn([[-26, 11], [-20, 11]], { seg: 48 }), g.box(-60, -20, -2.6, 3.4, 5, { z: 11.8, r: 0.4 })), g.box(-104, -90, -1.6, 4.6, 12, { z: 16, r: 1 }), g.turn([[0, 4.6], [2, 5.6], [16, 7], [24, 6.4], [27, 3]], { seg: 36 }).rotate(0, -90, 0).move(-97, 1.5, 19)], g.steel('#a4a8aa', 0.24));
g.part('Extrator', g.plate([[-55, -2.2], [-55, 3], [-28, 3], [-22.6, 2.2], [-22.6, -1.4], [-28, -2.2]], 3, { r: 0.6, b: 0.4, z: 11 }), aco);
g.part('Elevador', g.plate([[-120, -36], [-110, -34], [-20, -40], [-18, -42], [-106, -42.4], [-118, -41]], 21, { r: 0.6, b: 0.6 }), aco);

/* ---------- guarda-mão e punho ---------- */
let gm = g.body([[4, 12, -48, 42, 3, 2.6], [12, 14, -53, 48, 3, 2.5], [110, 14, -54, 49, 3, 2.5], [220, 13, -51, 46, 3, 2.5], [232, 11, -46, 41, 3, 2.6]], { cap: [2, 2], steps: 9, seg: 112 }).subtract(g.turn([[-10, 14.6], [110, 14.6], [114, 12.6], [250, 12.6]], { seg: 56 }), g.turn([[-10, 13.8], [250, 13.8]], { y: TB, seg: 64 }), g.box(-10, 104, -30, 0, 40), g.box(-10, 250, 2, 40, 22), ...Array.from({ length: 14 }, (_, i) => g.both((s) => g.box(28 + i * 13.4, 33 + i * 13.4, -44, -12, 4, { z: s * 24.6, r: 1.6 }))), ...Array.from({ length: 14 }, (_, i) => g.box(28 + i * 13.4, 33 + i * 13.4, -60, -51.6, 28, { r: 1.4 })));
g.part('Guarda-mão', gm.bevel({ width: 0.6, segments: 2, angle: 52 }), P);
g.part('Caixa do gatilho', g.plate(shape([[-122, -42], [-122, -49], [-132, -52], [-208, -52], [-222, -46], [-222, -40]]).round(2), 30, { b: 2 }).subtract(g.box(-194, -158, -70, -30, 9)).union(g.strip([[-130, -48], [-133, -64], [-142, -76], [-158, -81], [-192, -80], [-206, -74], [-212, -50]], 3.4, 16, { smooth: 8, b: 1.1 })).bevel({ width: 0.4, segments: 2, angle: 46 }), P);
g.part('Gatilho', g.plate([...smooth2([[-168, -44], [-169, -54], [-173, -62], [-173, -68], [-169, -73], [-165.6, -75]], 5), [-166.6, -76.6], [-170, -76], ...smooth2([[-176.6, -73], [-181, -66], [-183, -56], [-184, -44]], 5)], 7.4, { r: 0.6, b: 1.8, seg: 3 }), aco);
g.part('Trava', g.pin(-148, -50, 4.4, 34, { b: 1 }), M);
g.part('Alavanca do ferrolho', g.plate([[-116, -30], [-130, -30], [-136, -34], [-130, -39], [-116, -38]], 4, { r: 2, b: 1, z: 19 }), M);
let pn = sdf.extrude(shape([[-222, 4], [-254, 4], [-262, -4], [-262, -40], [-270, -80], [-292, -146], [-286, -154], [-252, -154], [-246, -146], [-234, -96], [-224, -66], [-216, -54], [-216, -30]]).round(7), 32, 8);
g.part('Punho', g.sculpt(pn, 0.9), g.grip(P, 'stipple', [[-262, -66], [-232, -70], [-254, -144], [-284, -144]], { pitch: 1.5, depth: 0.35, border: false }));

/* ---------- coronha que corre no tubo ---------- */
g.part('Tubo da coronha', g.turn([[-462, 13], [-460, 14.4], [-262, 14.4], [-258, 16.4], [-250, 16.4]], { y: -16, seg: 64 }).subtract(g.box(-454, -270, -34, -27, 5)), M);
let cor = g.plate(shape([[-560, 4], [-420, 8], [-408, 0], [-408, -34], [-420, -40], [-470, -44], [-544, -128], [-560, -130]]).round(6), 33, { b: 6, seg: 5 }).union(g.turn([[-556, 19], [-554, 20.4], [-400, 20.4], [-398, 19]], { y: -14, seg: 64 })).subtract(g.turn([[-545, 14.8], [-390, 14.8]], { y: -16, seg: 56 }), g.plate(shape([[-542, -46], [-484, -46], [-542, -106]]).round(6), 60, { b: 0 }));
g.part('Coronha', cor.bevel({ width: 0.4, segments: 2, angle: 58 }), P);
g.part('Botão da coronha', g.turn([[0, 6], [1, 7], [5, 7], [6, 6]], { seg: 40 }).rotate(0, 90, 0).move(-430, -30, -15.6), M);
g.part('Soleira', g.plate([[-558, 8], [-566, 4], [-571, -40], [-569, -120], [-564, -134], [-556, -132]], 37, { r: 4, b: 5, seg: 5 }), g.grip(g.rubber('#1b1c1d'), 'bars', [[-574, 2], [-562, 2], [-562, -126], [-574, -126]], { pitch: 5, depth: 0.8, border: false }));

const c1 = g.shotshell(-12, TB), u = g.shotshell(-24, 0, 0, { usado: true });
g.part('Base do cartucho', c1.base, g.brass()); g.part('Corpo do cartucho', c1.corpo, g.hull()); g.part('Cartucho usado', u.corpo, g.hull()); g.part('Base do cartucho usado', u.base, g.brass());
g.joint('eixo_base_usada', -24, 0, 0, ['Base do cartucho usado', 'Cartucho usado']);
g.joint('eixo_pistao', 50, -17, 0, ['Pistões']);
g.pump({
  telha: { x: 120, y: TB, n: ['Guarda-mão'], curso: 0 }, ferrolho: { x: -24, y: 0, n: ['Ferrolho', 'Extrator'], curso: 90 }, capsula: 'eixo_base_usada', cartucho: { n: ['Base do cartucho', 'Corpo do cartucho'], x: -12, y: TB, de: { x: -80, y: -170, z: 40, rz: 24 }, entra: { x: 74 } },
  elevador: { x: -116, y: -38, n: ['Elevador'], rz: 13 }, gatilho: { x: -176, y: -42, n: ['Gatilho'], rz: -13 }, trava: { x: -148, y: -50, n: ['Trava'], para: { z: 3 } },
  boca: [446, 0], mira: [-182, 40], ejecao: [-66, 3, 19], mao: [-250, -100], mao2: [130, -52], kick: 1.8, auto: true, recarrega: 5,
});
g.joint('eixo_coronha', -480, -16, 0, ['Coronha', 'Soleira', 'Botão da coronha']);
g.anim('Encolher a coronha', { seconds: 2, cues: [[0.1, 'clique'], [1.8, 'clique']] }, { eixo_coronha: [[0.1, { x: 0 }], [0.6, { x: 96 }], [1.2, { x: 96 }], [1.7, { x: 0 }]] });
g.anim('Desmontar', { seconds: 3, cues: [[0.2, 'clique'], [2.8, 'clique']] }, { eixo_telha: [[0.2, { x: 0 }], [0.8, { x: 330 }], [2, { x: 330 }], [2.7, { x: 0 }]], eixo_pistao: [[0.8, { y: 0 }], [1.3, { y: -110 }], [1.6, { y: -110 }], [2, { y: 0 }]] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Tubo do depósito': -0.08 });
