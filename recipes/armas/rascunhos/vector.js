// Rascunho, submetralhadora .45 de recuo baixo: .45 ACP. 617 mm com a coronha aberta, cano de 140 mm. x = 0 na boca.
const g = gun('Rascunho, submetralhadora .45 de recuo baixo', { finish: 'Anodizado', stock: 'Preto', wear: 0.2 });
const M = g.metal(), P = g.furniture(), aco = g.steel('#6d7174', 0.32), preto = g.furniture('Preto');
g.part('Cano', g.barrel([[-120, 9.4], [-12, 9.4], [-11.4, 8.4], [-2, 8.4], [0, 7.6]], 11.43), M);
// caixa inferior: bloco alto na frente, onde o ferrolho desce, e alojamento do carregador
let inf = g.plate(shape([[-22, 22], [-20, 6], [-24, -16], [-36, -34], [-40, -80], [-46, -94], [-54, -98], [-104, -106], [-110, -98], [-106, -62], [-112, -50], [-128, -36], [-206, -26], [-262, -20], [-326, -14], [-332, -4], [-332, 22]]).round(4), 38, { b: 3.4, seg: 4 });
inf = inf.subtract(g.bar(circle(12, 40), -44, 10), g.plate([[-54, -60], [-60, -130], [-102, -130], [-96, -60]], 30, { b: 0 }), g.both((s) => g.plate(shape([[-40, 14], [-42, -18], [-52, -32], [-54, -74], [-92, -80], [-92, -54], [-104, -38], [-104, 14]]).round(4), 2.4, { b: 1, z: s * 19.4 })), g.both((s) => g.plate(shape([[-122, 14], [-122, -22], [-196, -14], [-196, 14]]).round(4), 2, { b: 0.8, z: s * 19.4 })));
g.part('Caixa inferior', inf.bevel({ width: 0.4, segments: 2, angle: 46 }), g.mark(g.mark(P, 'FB', -90, -4, -18, 26, { font: 'display' }), 'CAL. .45', -90, -4, 18, 28, { font: 'display' }));
g.part('Placas laterais', g.both((s) => g.plate(shape([[-46, 8], [-47, -16], [-56, -30], [-58, -68], [-86, -72], [-86, -50], [-98, -34], [-98, 8]]).round(3), 1.6, { b: 0.5, z: s * 18.6 })), M);
// caixa superior com janela de ejeção e trilho de ponta a ponta
let sup = g.plate(shape([[-18, 20], [-18, 44], [-24, 52], [-318, 52], [-334, 46], [-340, 34], [-340, 20]]).round(3), 34, { b: 3, seg: 3 });
sup = sup.subtract(g.plate([[-188, 27], [-138, 27], [-138, 45], [-184, 45], [-188, 41]], 20, { r: 2, b: 0, z: 16 }), g.box(-128, -36, 34, 40, 12, { z: -18, r: 2 }), g.both((s) => g.box(-320, -204, 28, 40, 2, { z: s * 17.4, r: 3 })));
g.part('Caixa superior', sup.bevel({ width: 0.4, segments: 2, angle: 44 }), P);
g.part('Ferrolho', g.plate([[-192, 26], [-136, 26], [-136, 46], [-192, 46]], 24, { r: 2, b: 1 }), aco);
g.part('Trilho superior', g.rail(-326, -26, 51.4, { side: 'up', base: 5 }), M);
g.part('Alavanca de armar', [g.plate([[-60, 33], [-48, 33], [-44, 37], [-48, 41], [-60, 41]], 6, { r: 2, b: 1, z: -18 }), g.plate([[-104, 31], [-62, 32], [-58, 37], [-62, 42], [-104, 43], [-108, 37]], 5, { r: 3, b: 1.6, z: -22 })], g.grip(M, 'lines', [[-108, 44], [-88, 44], [-88, 30], [-108, 30]], { pitch: 2, border: false }));
// punho, guarda-mato e gatilho
g.part('Punho', g.post([[-134, -300, -254, 33, 3.4], [-128, -299, -252, 34, 3.2], [-96, -288, -242, 34, 3], [-64, -277, -232, 33, 3], [-40, -276, -224, 33, 3], [-22, -288, -218, 34, 3.6]], { cap: [2, 0], steps: 6 }), g.grip(P, 'stipple', [[-278, -46], [-232, -46], [-256, -124], [-294, -124]], { pitch: 1.9, depth: 0.45 }));
g.part('Guarda-mato', g.plate(shape([[-108, -48], [-112, -66], [-118, -78], [-130, -83], [-196, -80], [-214, -72], [-236, -68], [-232, -54], [-224, -24], [-124, -36]]).round(4).subtract(shape([[-122, -46], [-122, -62], [-128, -73], [-136, -77], [-194, -74], [-208, -66], [-214, -52], [-212, -30], [-140, -39]]).round(5)), 16, { b: 2.4, seg: 3 }), P);
g.part('Gatilho', g.trigger(-186, -28, { h: 30, w: 8, curve: 6.4, d: 7 }), preto);
g.part('Seletor', g.both((s) => join([cylinder(5.6, 4, { segments: 32, bevel: 0.8 }).rotate(90, 0, 0).move(-246, -6, s * 19.4), g.plate([[-244, -2.6], [-226, -3], [-224, -6], [-226, -9], [-244, -9.4]], 3.4, { r: 1.6, b: 1, z: s * 21 })])), preto);
g.part('Retém do carregador', g.both((s) => cylinder(5, 4, { segments: 32, bevel: 0.8 }).rotate(90, 0, 0).move(-116, -44, s * 18)), preto);
g.part('Retém do ferrolho', g.plate([[-150, -4], [-132, -4], [-130, 6], [-138, 10], [-150, 8]], 3.4, { r: 2, b: 1, z: -19.6 }), preto);
// carregador reto de pistola, levemente inclinado
const c = g.mag({ x: -78, y: -70, len: 122, d: 36, w: 25, lean: 4, r: 3, foot: [3, 7] });
g.part('Carregador', [c.body, c.foot], preto);
g.part('Pinos', [g.pin(-52, 14, 3.4, 39.4, { b: 0.8 }), g.pin(-204, 2, 3.4, 39.4, { b: 0.8 }), g.pin(-318, 6, 3.4, 39.4, { b: 0.8 }), g.pin(-196, -22, 1.8, 37)], aco);
// miras rebatíveis levantadas
g.part('Mira dianteira', [g.box(-58, -34, 58, 66, 20, { r: 1.4 }), g.plate([[-54, 64], [-52, 88], [-42, 88], [-40, 64]], 17, { r: 2, b: 1.2 }).subtract(g.box(-70, -30, 72, 100, 12)), g.pin(0, 0, 1, 16).rotate(90, 0, 0).move(-47, 74, 0)], M);
g.part('Mira traseira', [g.box(-320, -292, 58, 66, 20, { r: 1.4 }), g.plate([[-312, 64], [-311, 88], [-303, 88], [-301, 64]], 17, { r: 2, b: 1.2 }).subtract(g.pin(0, 0, 3.4, 40).rotate(0, 90, 0).move(-307, 80, 0))], M);
// coronha dobrável vazada
g.part('Dobradiça', [g.plate([[-338, 40], [-338, -8], [-348, -10], [-354, -2], [-354, 34], [-348, 42]], 30, { r: 3, b: 2, seg: 3 }), g.turn([[-24, 5.4], [-23, 6.4], [23, 6.4], [24, 5.4]], { seg: 40 }).rotate(0, 0, 90).move(-352, 16, 14)], M);
let cor = shape([[-350, 36], [-590, 40], [-604, 34], [-606, -62], [-598, -72], [-580, -70], [-560, -52], [-440, 2], [-350, 4]]).round(5);
cor = cor.subtract(shape([[-376, 26], [-572, 28], [-584, 20], [-584, -40], [-572, -44], [-440, 14], [-376, 15]]).round(6));
g.part('Coronha', g.plate(cor, 18, { b: 3.4, seg: 4 }), P);
g.part('Soleira', g.plate([[-600, 42], [-608, 38], [-613, 10], [-612, -60], [-606, -76], [-598, -74], [-600, -20]], 31, { r: 3, b: 4, seg: 4 }), g.grip(g.rubber('#1b1c1d'), 'bars', [[-616, 36], [-604, 36], [-604, -70], [-616, -70]], { pitch: 4.4, depth: 0.8, border: false }));
