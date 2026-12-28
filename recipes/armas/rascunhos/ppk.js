// Rascunho, pistola compacta 7,65: 7,65 mm. 155 mm de comprimento, 100 mm de altura, cano de 83 mm. x = 0 na boca.
const g = gun('Rascunho, pistola compacta 7,65', { finish: 'Oxidado', stock: 'Preto', wear: 0.3 });
const M = g.metal(), aco = g.steel('#7d8184', 0.28);
const sec = shape([[-10.6, -9.6], [10.6, -9.6], [10.8, 0], [9.6, 6], [6, 10], [2.8, 11], [-2.8, 11], [-6, 10], [-9.6, 6], [-10.8, 0]]).round(1);
let f = g.bar(sec, -136, -1, { b: 0.8 });
f = f.subtract(g.plate([[-86, -0.6], [-58, -0.6], [-58, 24], [-86, 24]], 16, { r: 1, b: 0, z: 7 }), g.turn([[-14, 6], [4, 6]], { seg: 40 }), g.both((s) => g.cuts(12, -133, -113, -8.6, 5.4, s * 10.7, { w: 0.9, d: 0.7 })), g.both((s) => g.plate([[-10, -10], [2, -10], [2, -5], [-5, -6]], 4, { b: 0, z: s * 12 })));
g.part('Ferrolho', f.bevel({ width: 0.35, segments: 2, angle: 34 }), g.mark(g.mark(M, 'FERRABRÁS  CAL. 7,65', -52, -2, -10.7, 44, { font: 'serif' }), '103725', -100, -5, 10.7, 15, { font: 'mono' }));
g.part('Cano', [g.barrel([[-60, 5.8], [-1, 5.8], [1.4, 5.8]], 7.65), g.plate([[-85.4, -3], [-58.6, -3], [-58.6, 9.6], [-85.4, 9.6]], 14, { r: 0.8, b: 3 })], aco);
let a = g.plate([[-4, -9.9], [-4, -16], [-8, -19.4], [-46, -21], [-50, -25], [-91, -27], [-94, -40], [-106, -84], [-108, -87], [-143, -87], [-146, -82], [-139, -56], [-134.6, -42], [-136, -30], [-146, -20], [-155, -13], [-154, -10], [-147, -8.6], [-138, -9.9]], 19.6, { r: 1.8, b: 2.4, seg: 3 });
a = a.union(g.strip([[-48, -22], [-49, -32], [-53, -42], [-62, -46.4], [-78, -46.4], [-88, -43], [-95, -37]], 4.4, 9.4, { smooth: 6, b: 1.4 }));
a = a.subtract(g.box(-90, -64, -28, -16, 6.4));
g.part('Armação', a.bevel({ width: 0.35, segments: 2, angle: 46 }), M);
// punho envolvente de baquelite
g.part('Talas', g.post([[-87.4, -148, -109, 25, 3.2], [-82, -148, -107.6, 26, 3], [-62, -143, -102, 26, 2.8], [-44, -137.6, -98, 25, 2.8], [-33, -138, -98, 22, 3.2]], { cap: [2, 2], steps: 7 }), g.grip(g.furniture(), 'checker', [[-134, -42], [-102, -42], [-111, -80], [-142, -80]], { pitch: 1.1 }));
g.part('Medalhão', g.both((s) => g.plate(shape([[-8, 3], [8, 3], [5, -3], [-5, -3]]).round(1), 0.8, { b: 0.2 }).move(-113, -39, s * 12)), g.brass());
g.part('Parafuso', g.both((s) => g.screw(-123, -62, s * 12.6, 3, 'slot', 60)), aco);
g.part('Trava', [g.plate([[-104, 3], [-112, 4], [-118, 0], [-116, -6], [-110, -7], [-96, -5], [-94, -1]], 4, { r: 1.6, b: 1, z: -12.4 }), cylinder(4.4, 24, { segments: 28, bevel: 0.5 }).rotate(90, 0, 0).move(-111, -1.4, 0)], g.grip(M, 'lines', [[-104, 3], [-94, 3], [-94, -6], [-104, -6]], { pitch: 1.2, border: false }));
g.part('Botão do carregador', cylinder(3.8, 4, { segments: 28, bevel: 0.5 }).rotate(90, 0, 0).move(-92, -23, -11), g.knurl(M, -98, -86, 2));
g.part('Pinos', [g.pin(-70, -20.6, 1.8, 20.2), g.pin(-54, -21.6, 1.6, 20), g.pin(-126, -17, 2, 20.2)], aco);
g.part('Cão', g.plate([[-136, -10], [-138, -1], [-142, 4.6], [-150, 6.4], [-153.6, 3], [-150, -1.6], [-146, -5], [-145, -11]], 6.6, { r: 2, b: 1 }).subtract(g.pin(-148, 2.6, 1.7, 20)), g.grip(M, 'lines', [[-156, 8], [-148, 8], [-148, -1], [-156, -1]], { pitch: 1.1, border: false }));
g.part('Gatilho', g.trigger(-70, -23, { h: 21, w: 6, curve: 6, d: 6 }), M);
g.part('Alça de mira', g.plate([[-131, 10.6], [-131, 14], [-128, 14.4], [-122, 12], [-122, 10.6]], 11, { r: 0.5, b: 0.6 }).subtract(g.box(-136, -118, 12.4, 18, 2.2)), M);
g.part('Massa de mira', g.plate([[-14, 10.6], [-10, 13.8], [-6, 13.8], [-3, 10.6]], 2.2, { r: 0.8, b: 0.4 }), M);
g.part('Base do carregador', g.plate([[-147, -87], [-108, -87], [-99, -88], [-96, -93], [-100, -95], [-147, -91]], 18, { r: 1.6, b: 2.4, seg: 3 }), g.furniture('Preto'));
