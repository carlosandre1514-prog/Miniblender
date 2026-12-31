// Vector .45, submetralhadora de recuo desviado para baixo. 617 mm com a coronha aberta e 406 mm dobrada, cano de 140 mm, 25 tiros. Milímetros, x = 0 na boca, y = 0 no eixo do cano.
const g = gun('Vector .45', { finish: 'Anodizado', stock: 'Preto', wear: 0.22 });
const M = g.metal(), P = g.furniture(), aco = g.steel('#6d7174', 0.32), preto = g.furniture('Preto');
g.part('Cano', g.barrel([[-141, 11.4], [-120, 11.4], [-118, 9.4], [-12, 9.4], [-11.4, 8.4], [-2, 8.4], [0, 7.6]], 11.43, { crown: 1.1 }), g.soot(M, 0, 9, 0.4));
// caixa inferior: bloco alto na frente, onde o ferrolho desce, e alojamento do carregador
let inf = g.plate(shape([[-22, 22], [-20, 6], [-24, -16], [-36, -34], [-40, -80], [-46, -94], [-54, -98], [-104, -106], [-110, -98], [-106, -62], [-112, -50], [-128, -36], [-206, -26], [-262, -20], [-326, -14], [-332, -4], [-332, 22]]).round(4), 38, { b: 3.4, seg: 4 });
const janela = g.plate(shape([[-192, -8], [-142, -8], [-142, 14], [-188, 14], [-192, 10]]).round(2), 24, { b: 0, z: 16 });
inf = inf.subtract(g.bar(circle(12, 40), -140, 10), g.box(-300, -139, -12, 17, 27, { r: 1.4 }), janela, g.plate([[-57.4, 6], [-65, -130], [-102.4, -130], [-94.6, 6]], 26, { b: 0 }), g.box(-206, -180, -50, -10, 9), g.both((s) => g.plate(shape([[-40, 14], [-42, -18], [-52, -32], [-54, -74], [-92, -80], [-92, -54], [-104, -38], [-104, 14]]).round(4), 2.4, { b: 1, z: s * 19.4 })), g.both((s) => g.plate(shape([[-206, 10], [-206, -20], [-262, -14], [-262, 10]]).round(4), 2, { b: 0.8, z: s * 19.4 })));
g.part('Caixa inferior', inf.bevel({ width: 0.4, segments: 2, angle: 46 }), g.mark(g.mark(P, 'V', -234, -2, 18.2, 12, { font: 'display', fill: '#b9bbbc' }), 'CAL. .45', -234, -2, -18.2, 28, { font: 'display' }));
g.part('Placas laterais', g.both((s) => g.plate(shape([[-46, 8], [-47, -16], [-56, -30], [-58, -68], [-86, -72], [-86, -50], [-98, -34], [-98, 8]]).round(3), 1.6, { b: 0.5, z: s * 18.6 })), g.mark(g.brand(M, -72, -8, -19.4, 40, { look: 'linha', model: 'VECTOR', cal: '.45 ACP', serial: 'FB-26-052' }), 'FB-26-052', -72, -8, 19.4, 28, { font: 'mono' }));
// caixa superior com janela de ejeção e trilho de ponta a ponta
let sup = g.plate(shape([[-18, 20], [-18, 44], [-24, 52], [-318, 52], [-334, 46], [-340, 34], [-340, 20]]).round(3), 34, { b: 3, seg: 3 });
sup = sup.subtract(g.box(-170, -36, 34, 40, 12, { z: -18, r: 2 }), g.both((s) => g.box(-320, -204, 28, 40, 2, { z: s * 17.4, r: 3 })));
g.part('Caixa superior', sup.bevel({ width: 0.4, segments: 2, angle: 44 }), P);
g.part('Ferrolho', [g.box(-226, -141.4, -11, 16, 25.4, { r: 1.4 }).subtract(g.turn([[-145, 6.2], [-138, 6.2]], { seg: 28 }), g.box(-226, -200, -2, 8, 6, { z: 12 })), g.box(-190, -139.6, 2, 7, 3, { z: 11.8, r: 0.6 })], aco);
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
const c = g.longMag({ x: -78, y: -14, len: 176, d: 35, w: 24.6, lean: 3.2, r: 3, bands: [0.62, 0.7, 0.78, 0.86], ribw: 1.6, rib: 0.5, foot: [6, 3], cal: '.45 ACP', look: preto });
g.part('Pinos', [g.pin(-52, 14, 3.4, 39.4, { b: 0.8 }), g.pin(-204, 2, 3.4, 39.4, { b: 0.8 }), g.pin(-318, 6, 3.4, 39.4, { b: 0.8 }), g.pin(-196, -22, 1.8, 37)], aco);
// miras rebatíveis levantadas
g.part('Mira dianteira', [g.box(-58, -34, 58, 66, 20, { r: 1.4 }), g.plate([[-54, 64], [-52, 88], [-42, 88], [-40, 64]], 17, { r: 2, b: 1.2 }).subtract(g.box(-70, -30, 72, 100, 12)), g.pin(0, 0, 1, 16).rotate(90, 0, 0).move(-47, 72, 0)], M);
g.part('Mira traseira', [g.box(-320, -292, 58, 66, 20, { r: 1.4 }), g.plate([[-312, 64], [-311, 88], [-303, 88], [-301, 64]], 17, { r: 2, b: 1.2 }).subtract(g.pin(0, 0, 3.4, 40).rotate(0, 90, 0).move(-307, 80, 0))], M);
// coronha dobrável vazada
g.part('Dobradiça', [g.plate([[-338, 40], [-338, -8], [-348, -10], [-354, -2], [-354, 34], [-348, 42]], 30, { r: 3, b: 2, seg: 3 }), g.turn([[-24, 5.4], [-23, 6.4], [23, 6.4], [24, 5.4]], { seg: 40 }).rotate(0, 0, 90).move(-352, 16, 14)], M);
let cor = shape([[-350, 36], [-590, 40], [-604, 34], [-606, -62], [-598, -72], [-580, -70], [-560, -52], [-440, 2], [-350, 4]]).round(5);
cor = cor.subtract(shape([[-376, 26], [-572, 28], [-584, 20], [-584, -40], [-572, -44], [-440, 14], [-376, 15]]).round(6));
g.part('Coronha', g.plate(cor, 18, { b: 3.4, seg: 4 }), P);
g.part('Soleira', g.plate([[-600, 42], [-608, 38], [-613, 10], [-612, -60], [-606, -76], [-598, -74], [-600, -20]], 31, { r: 3, b: 4, seg: 4 }), g.grip(g.rubber('#1b1c1d'), 'bars', [[-616, 36], [-604, 36], [-604, -70], [-616, -70]], { pitch: 4.4, depth: 0.8, border: false }));
g.part('Contrapeso', g.box(-54, -44, -70, -20, 20, { r: 1.4 }), aco);
g.longRig({
  capsula: { cal: '.45 ACP', x: -141, at: { x: -14, y: 3, z: 14 } },
  ferrolho: { n: ['Ferrolho'], x: -141, curso: 60, lock: true, com: { eixo_contrapeso: { y: -10 } }, preso: { eixo_retem_ferrolho: { rz: 8 } } }, alavanca: { n: ['Alavanca de armar'], x: -80, y: 37, curso: 60 },
  gatilho: { n: ['Gatilho'], x: -186, y: -28 }, retem: { n: ['Retém do carregador'], x: -116, y: -44, press: { x: -2 } }, seletor: { n: ['Seletor'], x: -246, y: -6, stops: [{ rz: -45 }, { rz: -90 }], fire: { rz: -45 }, auto: { rz: -90 } },
  mag: c, eixos: [['eixo_contrapeso', -50, -40, 0, ['Contrapeso']], ['eixo_retem_ferrolho', -140, 2, -19, ['Retém do ferrolho']], ['eixo_mira_frente', -47, 62, 0, ['Mira dianteira']], ['eixo_mira_tras', -306, 62, 0, ['Mira traseira']], ['eixo_caixa', -318, 20, 0, ['Caixa superior', 'Trilho superior', 'eixo_mira_frente', 'eixo_mira_tras']]],
  coronha: { n: ['Coronha', 'Soleira'], x: -352, y: 16, z: 14, fecha: { ry: 176 } }, boca: [0, 0], mira: [-307, 80], trilho: [-170, 58], ejecao: [-166, 2, 18], mao: [-264, -78], mao2: [-74, -60], rate: 1200, auto: true, kick: 0.35,
  desmonta: [['eixo_carregador', { y: -230, x: -12 }], ['eixo_caixa', { y: 70 }], ['eixo_alavanca', { y: 70 }], ['eixo_ferrolho', { y: 40 }]],
});
g.anim('Baixar as miras', { seconds: 1.8, cues: [[0.3, 'clique'], [0.5, 'clique']] }, { eixo_mira_frente: [[0, { rz: 0 }], [0.35, { rz: 88 }], [1.2, { rz: 88 }], [1.6, { rz: 0 }]], eixo_mira_tras: [[0.2, { rz: 0 }], [0.55, { rz: -88 }], [1.3, { rz: -88 }], [1.7, { rz: 0 }]] });
