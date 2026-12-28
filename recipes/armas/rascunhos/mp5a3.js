// Rascunho, submetralhadora 9 mm: 9×19 mm. 700 mm com a coronha aberta, cano de 225 mm. x = 0 na boca.
const g = gun('Rascunho, submetralhadora 9 mm', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.35 });
const M = g.metal(), P = g.furniture(), aco = g.steel('#6d7174', 0.32), preto = g.furniture('Preto');
// cano com os três ressaltos do silenciador
g.part('Cano', [g.barrel([[-214, 9], [-66, 8.6], [-34, 8.2], [-2, 8.2], [0, 7.4]], 9.01), ...[90, 210, 330].map((a) => g.box(-27, -17, 6.6, 11, 6.4, { r: 0.8 }).rotate(a, 0, 0))], M);
// tubo da manopla de armar, com a janela do lado esquerdo
g.part('Tubo da manopla', g.turn([[-212, 10.4], [-60, 10.4], [-58, 9.6]], { y: 27, seg: 56 }).subtract(g.box(-196, -74, 23.4, 30.6, 16, { z: -12, r: 3 })), M);
g.part('Tampa do tubo', g.turn([[-62, 9.8], [-46, 9.8], [-44.6, 8.4]], { y: 27, seg: 48 }), M);
g.part('Manopla de armar', [g.turn([[0, 3.4], [2, 4.2], [24, 5.4], [27, 5], [28, 3]], { seg: 32 }).rotate(0, 90, 0).rotate(-28, 0, 0).move(-84, 29, -8), g.box(-92, -76, 22.6, 31.4, 10, { z: -7, r: 2 })], preto);
// maça de mira: anel em volta do ponto, abraçando o tubo e o cano
let frente = g.turn([[-64, 13.4], [-63, 14], [-51, 14], [-50, 13.4]], { y: 54, seg: 64 }).subtract(g.turn([[-70, 11.4], [-44, 11.4]], { y: 54, seg: 56 }));
frente = frente.union(g.bar(shape([[-10.6, 0], [10.6, 0], [12.6, 27], [9.4, 42], [-9.4, 42], [-12.6, 27]]).union(circle(12.4, 48), circle(12.8, 48).move(0, 27)), -64, -50, { b: 0.8 })).subtract(g.turn([[-70, 11.4], [-44, 11.4]], { y: 54, seg: 56 }), g.turn([[-70, 8.7], [-44, 8.7]], { seg: 40 }), g.turn([[-70, 10], [-44, 10]], { y: 27, seg: 40 }), g.both((s) => g.box(-60, -54, 9, 18, 6, { z: s * 13 })));
g.part('Maça de mira', [frente.bevel({ width: 0.4, segments: 2, angle: 46 }), g.plate([[-59, 40], [-59, 45], [-57.6, 54], [-56.4, 54], [-55, 45], [-55, 40]], 2.2, { b: 0.2 })], M);
// guarda-mão fino com frisos
const gm = g.body([[-209, 15, -23, 40, 3, 2.6], [-200, 15, -25, 42, 3, 2.6], [-150, 14.6, -26, 42, 3, 2.6], [-92, 14.4, -24, 40, 3, 2.6], [-78, 14.2, -20, 37, 3, 2.5], [-66, 13.8, -13, 31, 3, 2.3]], { cap: [1, 2], steps: 6 });
g.part('Guarda-mão', gm.subtract(g.turn([[-220, 9.4], [-50, 9.4]], { seg: 40 }), g.turn([[-220, 11.4], [-50, 11.4]], { y: 27, seg: 40 }), g.both((s) => g.cuts(9, -196, -94, -18, 3, s * 21.4, { w: 4, d: 1.3, round: true }))).bevel({ width: 0.4, segments: 1, angle: 50 }), g.grip(P, 'stipple', [[-196, 12], [-92, 12], [-92, 6], [-196, 6]], { pitch: 1.6, depth: 0.25, border: false }));
// caixa estampada: perfil em oito, com os sulcos da luneta e das hastes
const sec = shape([[-10, 37], [-12.4, 31], [-11.6, 23], [-15.8, 18], [-16.4, 4], [-15.4, -14], [15.4, -14], [16.4, 4], [15.8, 18], [11.6, 23], [12.4, 31], [10, 37], [4, 39.4], [-4, 39.4]]).round(2);
let cx = g.bar(sec, -452, -206, { b: 0.6 });
cx = cx.subtract(g.plate([[-316, 3], [-266, 3], [-266, 21], [-312, 21], [-316, 17]], 20, { r: 2, b: 0, z: 15 }), g.both((s) => g.bar(shape([[-1.4, -1.6], [1.4, -1.6], [1.4, 1.6], [-1.4, 1.6]]).move(s * 12.6, 22.4), -392, -226)), g.both((s) => g.box(-448, -330, 5.4, 13.4, 3, { z: s * 16.4, r: 1 })), g.both((s) => g.box(-262, -214, 2, 12, 1.6, { z: s * 16.4, r: 2 })));
g.part('Caixa', cx.bevel({ width: 0.5, segments: 2, angle: 40 }), g.mark(g.mark(M, 'FERRABRÁS  CAL. 9x19', -262, 28.6, -12.4, 46, { font: 'sans', fill: '#c9c9c4' }), '62 · 348127', -236, -6, 15.6, 20, { font: 'mono' }));
g.part('Ferrolho', g.turn([[-318, 11.4], [-262, 11.4]], { y: 12, seg: 48 }).union(g.box(-312, -292, 5, 13, 6, { z: 10.4, r: 1 })), aco);
g.part('Rebites', [[-222, -9], [-250, -9], [-330, -9], [-436, 28]].map(([x, y]) => g.both((s) => g.pin(x, y, 1.7, 1.4, { dome: 0.5 }).move(0, 0, s * 15.6))), M);
// alojamento do carregador
let poco = g.plate([[-207, -12], [-208.6, -52], [-211, -58], [-250, -61], [-254, -55], [-253, -12]], 29, { r: 1.6, b: 1.6, seg: 3 });
poco = poco.subtract(g.plate([[-212, 4], [-214, -80], [-248.6, -82], [-248, 4]], 23.4, { b: 0 }), g.both((s) => g.box(-244, -216, -48, -18, 1.4, { z: s * 14.8, r: 3 })));
g.part('Alojamento do carregador', poco.bevel({ width: 0.4, segments: 1, angle: 46 }), M);
const c = g.mag({ x: -230.6, y: -24, len: 186, d: 34, w: 22.6, lean: 3, radius: 420, ribs: [0.2, 0.8], rib: 0.9, ribw: 6, r: 3, span: [0.2, 0.96], foot: [2, 1.4] });
g.part('Carregador', [c.body, c.foot], g.metal('Oxidado'));
g.part('Retém do carregador', [g.plate([[-254, -12], [-262, -12], [-262, -38], [-268, -66], [-264, -72], [-258.6, -68], [-255, -40]], 17, { r: 2, b: 1 }), g.pin(-261, -26, 4.6, 33.4, { b: 1 })], M);
// punho com o grupo do gatilho, de polímero
let pun = g.plate([[-262, -13], [-262, -30], [-268, -36], [-346, -38], [-352, -46], [-374, -118], [-382, -128], [-428, -122], [-426, -112], [-406, -68], [-400, -48], [-406, -38], [-446, -32], [-452, -26], [-452, -13]], 33, { r: 2.4, b: 3.4, seg: 4 });
pun = pun.union(g.plate(shape([[-276, -34], [-282, -50], [-290, -66], [-300, -72], [-338, -72], [-350, -66], [-366, -62], [-358, -36]]).round(3).subtract(shape([[-286, -37], [-290, -52], [-296, -63], [-303, -67], [-336, -67], [-346, -60], [-349, -37]]).round(4)), 17, { b: 2.4, seg: 3 }));
g.part('Punho', pun.subtract(g.box(-344, -300, -40, -30, 8)).bevel({ width: 0.4, segments: 2, angle: 50 }), g.mark(g.mark(g.grip(P, 'stipple', [[-406, -56], [-360, -56], [-378, -116], [-424, -112]], { pitch: 1.9, depth: 0.45 }), 'S', -363, -19.6, 16.5, 3, { fill: '#e8e8e2', depth: 0 }), 'E F', -372, -31, 16.5, 9, { fill: '#c8382c', depth: 0 }));
g.part('Seletor', g.both((s) => join([cylinder(6.4, 4, { segments: 36, bevel: 0.8 }).rotate(90, 0, 0).move(-376, -23.6, s * 17.4), g.plate([[-374, -20], [-354, -20.6], [-351, -23.4], [-354, -26.2], [-374, -27.4]], 3.4, { r: 1.6, b: 1, z: s * 18.6 })])), preto);
g.part('Gatilho', g.trigger(-318, -36, { h: 26, w: 9, curve: 7, d: 7.6 }), preto);
g.part('Pinos', [g.pin(-270, -21, 3.2, 35.4, { b: 0.8 }), g.pin(-440, -21, 3.2, 35.4, { b: 0.8 }), g.pin(-330, -27, 1.8, 33.8)], aco);
// alça de mira de tambor
g.part('Base da alça', g.plate([[-394, 38], [-396, 44], [-402, 50], [-424, 50], [-432, 44], [-436, 38]], 24, { r: 1.6, b: 1.6 }), M);
const tamb = g.turn([[-9, 9], [-8, 11.4], [6, 12.4], [8, 11.8], [9, 9]], { seg: 64 }).subtract(...[0, 90, 180, 270].map((a) => g.turn([[-20, 2.2 + a / 120], [20, 2.2 + a / 120]], { seg: 24 }).rotate(0, 90, 0).move(0, 7.4, 0).rotate(a, 0, 0).rotate(0, 0, 0)));
g.part('Tambor da alça', [tamb.rotate(0, 0, 90).rotate(0, 0, -24).move(-414, 56, 0), g.screw(-400, 45, 12, 2.6, 'phillips')], M);
// coronha retrátil: duas hastes e soleira de borracha
g.part('Tampa traseira', g.plate([[-451, 38], [-451, -30], [-458, -32], [-470, -26], [-474, -10], [-472, 26], [-466, 37]], 34, { r: 3, b: 3, seg: 3 }), M);
g.part('Hastes', g.both((s) => g.bar(shape([[-2.6, -4], [2.6, -4], [2.6, 4], [-2.6, 4]]).round(1), -690, -334, { y: 9.4, z: s * 16.6, b: 0.4 }).subtract(...[-520, -560, -600].map((x) => g.pin(x, 4.6, 2, 60)))), aco);
g.part('Trava da coronha', g.plate([[-456, -26], [-454, -40], [-460, -46], [-472, -44], [-474, -30]], 15, { r: 2.4, b: 1.4 }), M);
g.part('Soleira', g.plate([[-684, 34], [-692, 37], [-699, 32], [-694, 2], [-692, -40], [-697, -84], [-692, -90], [-684, -88], [-678, -50], [-676, 0], [-676, 20]], 31, { r: 3, b: 4, seg: 4 }), g.grip(preto, 'bars', [[-704, 30], [-690, 30], [-690, -84], [-704, -84]], { pitch: 4, depth: 0.8, border: false }));
g.part('Argola da bandoleira', g.wire([[-66, -2, -14], [-66, -10, -19], [-66, -20, -19], [-66, -24, -14], [-66, -18, -11], [-66, -6, -11]], 1.5), M);
