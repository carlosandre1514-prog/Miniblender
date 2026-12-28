// Rascunho, fuzil longo 5,56: 5,56×45 mm. 1006 mm de ponta a ponta, cano de 508 mm, alça de transporte destacável.
const g = gun('Rascunho, fuzil longo 5,56', { finish: 'Anodizado', stock: 'Preto', wear: 0.4 });
const M = g.metal(), F = g.metal('Fosfatizado');
g.ar15({ mark: 'FERRABRÁS  CAL. 5,56x45', tube: 0 });
g.stanag(-55, -17);
g.part('Cano', g.barrel([[-4, 12], [20, 8], [306, 8], [307, 9.5], [340, 9.5], [341, 9.2], [470, 9.2], [471, 6.4], [486, 6.4]], 5.56), F);
g.birdcage(471, { len: 44 });
g.frontTower(307);
g.part('Tubo de gases', g.turn([[0, 2.4], [312, 2.4]], { y: 21, seg: 16 }), g.steel());
// guarda-mão M5 de trilhos, 312 mm, com as tampas cobrindo os quatro lados
let q = g.bar(rect(46, 46, 8), 8, 306, { b: 1.2 });
q = q.subtract(...[45, 135, 225, 315].flatMap((a) => Array.from({ length: 11 }, (_, i) => g.box(22 + i * 25, 36 + i * 25, 12, 44, 8, { r: 3 }).rotate(a, 0, 0))));
g.part('Guarda-mão', q, M);
g.part('Trilhos do guarda-mão', [[0, 24], [180, 24], [90, 24], [270, 24]].map(([a, r]) => g.rail(10, 304, r, {}).rotate(a, 0, 0)), M);
const capa = (x0, x1) => { let c = g.bar(shape([[-13, 3], [-12, 11.4], [-9, 13.6], [9, 13.6], [12, 11.4], [13, 3], [10.8, 3], [10.8, 7.2], [-10.8, 7.2], [-10.8, 3]]), x0, x1, { b: 0.8 }); for (let x = x0 + 8; x < x1 - 4; x += 8) c = c.subtract(g.box(x, x + 3, 12.4, 20, 30)); return c; };
g.part('Tampas dos trilhos', [0, 90, 180, 270].flatMap((a) => [capa(16, 158), capa(164, 298)].map((m) => m.move(0, 24, 0).rotate(a, 0, 0))), g.furniture());
g.part('Anel delta', g.turn([[1, 20], [2, 25], [8, 27], [9, 25]], { bore: 18, seg: 64 }), F);
// alça de transporte com a alça de mira
let al = g.plate([[-168, 31], [-168, 41], [-166, 62], [-160, 71], [-150, 74], [-118, 74], [-100, 70], [-18, 66], [-8, 58], [-4, 44], [-3, 31]], 17, { r: 3, b: 3, seg: 3 });
al = al.subtract(g.plate([[-146, 40], [-142, 54], [-134, 58], [-26, 55], [-20, 50], [-18, 40]], 40, { r: 5, b: 0 }), g.box(-200, 20, 61.5, 90, 8.6), g.box(-172, -128, 60, 90, 11));
al = al.union(g.box(-168, -3, 28.5, 38, 24, { r: 1.5 }));
g.part('Alça de transporte', al, M);
g.part('Alça de mira', [g.plate([[-160, 61], [-140, 61], [-141, 74], [-146, 80], [-154, 80], [-159, 74]], 9, { r: 2, b: 1 }).subtract(g.turn([[-170, 1.5], [-130, 1.5]], { y: 74.5, seg: 20 })), cylinder(9, 5, { segments: 40, bevel: 0.6 }).rotate(90, 0, 0).move(-150, 66, 13), cylinder(11.5, 6, { segments: 48, bevel: 0.6 }).move(-150, 47, 0), g.both((s) => cylinder(7, 9, { segments: 32, bevel: 1 }).rotate(90, 0, 0).move(s > 0 ? -34 : -128, 35, -15))], g.knurl(F, -170, -20, 10));
// coronha fixa A2
let c = g.body([[-484, 14, -106, 35, 3.4], [-479, 15, -107, 38, 3.2], [-420, 16, -82, 38, 3], [-340, 17, -52, 38, 3], [-262, 18, -30, 38, 3], [-214, 18, -22, 38, 3], [-209, 18, -21, 37, 3]], { cap: [0, 1.5], steps: 7 });
g.part('Coronha', c, g.furniture());
g.part('Soleira', [g.body([[-489, 12, -105, 33, 3.4], [-483, 14.5, -106.5, 36, 3.4]], { linear: true, cap: [1.4, 0] }), g.plate([[-491.4, -24], [-488, -24], [-488, -70], [-491.4, -70]], 20, { r: 1, b: 0.6 }), g.pin(0, 0, 3.4, 3, { dome: true }).rotate(0, 90, 0).move(-489, 2, 0), g.pin(0, 0, 3.4, 3, { dome: true }).rotate(0, 90, 0).move(-489, -92, 0)], g.grip(g.furniture('Preto'), 'bars', [[-500, 10], [-489, 10], [-489, -102], [-500, -102]], { pitch: 4, border: false }));
g.part('Argola da coronha', [g.box(-452, -424, -100, -84, 8, { r: 2 }), g.wire([[-450, -96, 0], [-452, -112, 0], [-438, -116, 0], [-425, -110, 0], [-427, -92, 0]], 1.7)], F);
