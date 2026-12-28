// Rascunho, carabina de pistão: 5,56×45 mm, pistão de gases. 885 mm aberto, cano de 368 mm, guarda-mão com quatro trilhos.
const g = gun('Rascunho, carabina de pistão', { finish: 'Anodizado', stock: 'Preto', wear: 0.3 });
const M = g.metal(), F = g.metal('Fosfatizado');
g.ar15({ mark: 'FERRABRÁS  CAL. 5,56x45', tube: 172 });
g.stanag(-55, -17, { len: 186, look: g.metal('Fosfatizado') });
g.part('Cano', g.barrel([[-4, 14], [150, 10.4], [208, 10.4], [210, 9.6], [330, 9.6], [331, 7], [346, 7]], 5.56), F);
g.birdcage(330, { len: 47, r: 11 });
// guarda-mão flutuante: caixa alta com respiros e trilhos inteiros
let q = g.bar(shape([[-22, -20], [-17, -26], [17, -26], [22, -20], [22, 8], [17, 21], [-17, 21], [-22, 8]]).round(2), 1, 226, { b: 1 });
q = q.subtract(g.bar(circle(15, 40), 205, 240), g.bar(circle(8.5, 32), 200, 240, { y: 15 }), ...[24, 52, 80, 108, 136, 164, 192].flatMap((x) => [g.both((s) => g.box(x, x + 17, 11.5, 17, 20, { z: s * 23, r: 2.4 })), g.both((s) => g.box(x, x + 17, -23.5, -18, 20, { z: s * 24, r: 2.4 }))]));
g.part('Guarda-mão', q.bevel({ width: 0.5, segments: 2, angle: 40 }), M);
g.part('Trilhos do guarda-mão', [g.rail(2, 225, 22.6, { base: 3 }), g.rail(12, 224, -26, { side: 'down', base: 2 }), g.rail(12, 224, -4, { side: 'left', z: 22, base: 2 }), g.rail(12, 224, -4, { side: 'right', z: -22, base: 2 })], M);
// bloco de gases com massa dobrável
g.part('Bloco de gases', [g.turn([[208, 12.6], [209, 13.4], [238, 13.4], [239, 12.6]], { seg: 48 }), g.plate([[210, 6], [210, 26], [214, 30], [234, 30], [238, 24], [240, 6]], 17, { r: 2, b: 1.6 }), g.turn([[204, 7], [246, 7], [247, 6]], { y: 15, seg: 32 }), g.wire([[222, -13, 0], [219, -24, 0], [228, -28, 0], [236, -23, 0], [234, -13, 0]], 1.8)], F);
g.part('Massa de mira', [g.plate([[214, 28], [213, 54], [216, 62], [230, 62], [233, 54], [233, 28]], 15, { r: 2, b: 1.2 }).subtract(g.box(200, 250, 42, 80, 8)), g.turn([[0, 1.2], [18, 1.2]], { seg: 14 }).rotate(0, 0, 90).move(223, 42, 0)], F);
// alça de mira de tambor
g.part('Alça de mira', [g.plate([[-164, 31], [-126, 31], [-128, 40], [-138, 46], [-160, 46], [-164, 42]], 24, { r: 2, b: 1.4 }), g.turn([[-12, 13], [-11, 14], [11, 14], [12, 13]], { seg: 48 }).rotate(0, 0, 78).move(-148, 53, 0).subtract(...[0, 90, 180, 270].map((a) => g.turn([[-40, 2.2], [40, 2.2]], { seg: 20 }).rotate(0, a, 0).move(-148, 56, 0)))], F);
// coronha com compartimentos dos lados
let c = g.plate([[-480, 14], [-478, 20], [-460, 23], [-316, 22], [-306, 16], [-304, -16], [-314, -24], [-400, -28], [-436, -62], [-462, -104], [-479, -106]], 40, { r: 5, b: 7, seg: 4 });
c = c.union(g.both((s) => g.body([[-470, 13, -14, 22, 3], [-440, 14, -15, 24, 3], [-340, 14, -15, 24, 3], [-318, 10, -11, 18, 3]], { z: s * 17, cap: [3, 5] })));
c = c.subtract(g.bar(circle(14.9, 40), -400, -290), g.box(-446, -436, -60, -40, 60, { r: 3 }));
g.part('Coronha', c, g.furniture());
g.part('Soleira', g.body([[-489, 15, -106, 30, 3], [-485, 18, -108, 38, 3], [-478, 18, -108, 40, 3]], { cap: [3, 0] }), g.grip(g.rubber(), 'bars', [[-492, 10], [-476, 10], [-476, -100], [-492, -100]], { pitch: 5, border: false }));
g.part('Alavanca da coronha', [g.plate([[-382, -25], [-324, -24], [-320, -30], [-328, -35], [-362, -34], [-382, -28]], 11, { r: 1.5, b: 1 })], F);
