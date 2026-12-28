// Rascunho, pistola 9 mm de trilho: 9×19 mm. 196 mm de comprimento, 140 mm de altura, cano de 112 mm. x = 0 na boca.
const g = gun('Rascunho, pistola 9 mm de trilho', { finish: 'Oxidado', stock: 'Preto', wear: 0.35 });
const M = g.metal(), A = g.metal('Anodizado'), aco = g.steel('#6d7174', 0.32);
const sec = shape([[-13, -12.4], [13, -12.4], [13, 3], [11.4, 7], [8.4, 11.6], [-8.4, 11.6], [-11.4, 7], [-13, 3]]);
let f = g.bar(sec, -180, -1, { b: 0.7 });
f = f.subtract(g.plate([[-98, -0.4], [-64, -0.4], [-64, 24], [-98, 24]], 18, { r: 0.8, b: 0, z: 7 }), g.turn([[-14, 7.4], [4, 7.4]], { seg: 40 }), g.turn([[-14, 5], [4, 5]], { y: -9, seg: 32 }), g.both((s) => g.cuts(10, -176, -151, -11.8, 5.6, s * 13, { w: 1.2, d: 0.8 })), g.both((s) => g.plate([[-60, -13], [2, -13], [2, -9.4], [-60, -9.4]], 1.6, { b: 0, z: s * 13.4 })));
g.part('Ferrolho', f.bevel({ width: 0.4, segments: 2, angle: 28 }), g.mark(M, 'FERRABRÁS  9 mm', -46, 0, -13, 28, { font: 'sans' }));
g.part('Cano', [g.barrel([[-60, 7], [-1, 7], [1, 7]], 9.01), g.plate([[-97, -6], [-64.6, -6], [-64.6, 11], [-97, 11]], 17, { r: 0.8, b: 2 })], aco);
g.part('Guia da mola', g.turn([[-6, 4.6], [-1.4, 4.6], [-0.6, 3.8]], { y: -9, seg: 28 }), aco);
g.part('Extrator', g.box(-116, -98, -1.6, 2.8, 3, { z: 12, r: 0.7 }), aco);
let a = g.plate([[-22, -12.6], [-21, -18], [-24, -23], [-60, -27.6], [-66, -31], [-121, -33], [-126, -50], [-146, -116], [-148, -118], [-195, -118], [-196, -114], [-189, -84], [-181, -58], [-182, -40], [-188, -28], [-197, -20.6], [-198, -16.6], [-184, -12.6]], 25, { r: 1.8, b: 2.4, seg: 3 });
a = a.union(g.strip([[-62, -28], [-63, -42], [-65, -53], [-74, -58], [-100, -57], [-114, -53], [-126, -47]], 5, 12, { smooth: 5, b: 1.6 }));
a = a.subtract(g.box(-114, -82, -34, -22, 8));
g.part('Armação', a.bevel({ width: 0.4, segments: 2, angle: 46 }), g.grip(A, 'bars', [[-126, -52], [-120, -52], [-140, -114], [-148, -114]], { pitch: 1.4, depth: 0.35, border: false }));
// talas envolventes de polímero
g.part('Talas', g.post([[-119, -199, -152, 32, 3.4], [-112, -199, -150, 33, 3.2], [-88, -193, -143, 34, 3], [-64, -186, -135, 34, 3], [-46, -184.6, -130, 32, 3], [-37, -187, -132, 29, 3.4]], { cap: [2, 2], steps: 7 }), g.grip(g.furniture(), 'stipple', [[-182, -48], [-134, -48], [-152, -112], [-194, -112]], { pitch: 1.7, depth: 0.4 }));
g.part('Parafusos', g.both((s) => join([g.screw(-172, -47, s * 16.2, 3, 'slot', 30), g.screw(-182, -106, s * 16.6, 3, 'slot', 80)])), aco);
// comandos do lado esquerdo: desarmador, retém e desmontagem
g.part('Desarmador', g.plate([[-124, -21], [-136, -20], [-140, -25], [-134, -34], [-128, -33], [-127, -27]], 4, { r: 1.8, b: 1, z: -14.6 }), M);
g.part('Retém do ferrolho', [g.plate([[-162, -15], [-140, -15], [-140, -19], [-162, -20.6]], 3, { r: 1.2, b: 0.8, z: -13.6 })], M);
g.part('Alavanca de desmontagem', [g.pin(-84, -18, 4.4, 26.6), g.plate([[-88, -14.4], [-70, -15], [-70, -20], [-88, -21.6]], 2.6, { r: 2, b: 0.7, z: -13.6 })], M);
g.part('Botão do carregador', g.pin(-132, -42, 4.6, 29), g.knurl(M, -140, -124, 2));
g.part('Pinos', [g.pin(-100, -28, 2.6, 25.8), g.pin(-176, -24, 2, 25.6), g.pin(-193, -110, 1.6, 22)], aco);
g.part('Cão', g.plate([[-180, -13], [-182, -2], [-188, 4.6], [-196, 6.4], [-200, 2.6], [-195, -2], [-191, -8], [-190, -14]], 8, { r: 1.8, b: 1.2 }), g.grip(M, 'lines', [[-203, 9], [-190, 9], [-190, -1], [-203, -1]], { pitch: 1.3, border: false }));
g.part('Gatilho', g.trigger(-98, -30, { h: 25, w: 7.6, curve: 7, d: 7.4 }), M);
g.part('Alça de mira', g.plate([[-175, 11.4], [-175, 17.4], [-171, 18], [-163, 14.4], [-163, 11.4]], 20, { r: 0.6, b: 1 }).subtract(g.box(-180, -158, 14.6, 24, 3.4)), M);
g.part('Massa de mira', g.plate([[-20, 11.4], [-18, 17], [-13, 17], [-10, 11.4]], 3.6, { r: 0.6, b: 0.5 }), M);
g.part('Pontos de mira', [g.pin(0, 0, 1.1, 0.5).rotate(0, 90, 0).move(-18.8, 15.4, 0), g.box(-175.3, -174.8, 12.4, 14.6, 1.6)], mat({ color: '#f1f0ea', rough: 0.5 }));
g.part('Base do carregador', g.plate([[-197, -118.4], [-150, -118.4], [-148, -122.6], [-197, -123]], 27, { r: 1.4, b: 1.4 }), g.furniture('Preto'));
