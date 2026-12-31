// MP 40, submetralhadora 9×19 mm de coronha dobrável por baixo. 833 mm com a coronha aberta e 630 mm dobrada, cano de 251 mm, 32 tiros. Milímetros, x = 0 na boca, y = 0 no eixo do cano.
const g = gun('MP 40', { finish: 'Oxidado', stock: 'Baquelite', wear: 0.45, stockColor: '#3a1a10' });
const M = g.metal(), B = g.furniture(), aco = g.steel('#8a8d90', 0.28);
// cano, gancho de apoio e barra de resina
g.part('Cano', g.barrel([[-283, 9.4], [-264, 9.4], [-262, 12], [-196, 11.4], [-190, 9.6], [-60, 8.4], [-58, 8.4], [-24, 8]], 9.01, { crown: false }), M);
g.part('Porca da boca', g.bar(shape(gearShape({ teeth: 22, radius: 11, depth: 1.2 })), -26, -2, { b: 0.8 }).subtract(g.turn([[-30, 4.6], [4, 4.6]], { seg: 32 }), g.turn([[-4, 4.6], [2, 9]], { seg: 32 })), M);
g.part('Maça de mira', [g.turn([[-52, 10.6], [-51, 11.4], [-30, 11.4], [-29, 10.6]], { seg: 48 }), g.turn([[-50, 11.4], [-48, 12.4], [-34, 12.4], [-32, 11.4]], { y: 25.4, seg: 48 }).subtract(g.turn([[-60, 10], [-20, 10]], { y: 25.4, seg: 40 })), g.plate([[-47, 8], [-46, 15], [-36, 15], [-35, 8]], 9, { r: 1, b: 0.6 }), g.plate([[-46, 9], [-42.8, 29], [-41, 29], [-38, 9]], 2.4, { b: 0.3 })], M);
g.part('Barra de apoio', [g.plate([[-236, -13], [-70, -10], [-58, -10], [-48, -28], [-54, -30], [-62, -19], [-74, -17.4], [-234, -21]], 7, { r: 1.6, b: 1.2 })], g.furniture('Preto'));
g.part('Porca do cano', [g.bar(shape(gearShape({ teeth: 28, radius: 20.4, depth: 1.4 })), -262, -246, { b: 0.8 }), g.turn([[-246, 18], [-240, 15], [-238, 12]], { seg: 56 })], M);
// tubo da caixa com a ranhura da alavanca de armar
let tubo = g.turn([[-508, 18], [-507, 19], [-263, 19], [-262, 18]], { seg: 72 }).subtract(g.turn([[-506, 17.2], [-284, 17.2], [-283.6, 9.5], [-258, 9.5]], { seg: 64 }), g.box(-320, -284, -30, -8, 24));
tubo = tubo.subtract(g.plate([[-438, -2.6], [-306, -2.6], [-306, 5.4], [-430, 5.4], [-430, 12], [-438, 12]], 22, { r: 1, b: 0, z: -16 }), g.plate(shape([[-344, -7], [-288, -7], [-288, 10], [-344, 10]]).round(3), 16, { b: 0, z: 17 }));
g.part('Caixa', tubo.bevel({ width: 0.35, segments: 2, angle: 40 }), g.mark(g.brand(M, -470, 6, 17.6, 40, { look: 'linha', model: 'MP 40', cal: '9x19', serial: 'FB-26-050' }), 'FB-26-050', -386, 13, 13.6, 30, { font: 'serif' }));
g.part('Ferrolho', [g.turn([[-420, 13], [-419, 16.8], [-392, 16.8], [-390, 14.6], [-320, 14.6], [-318, 16.8], [-284, 16.8]], { seg: 56 }).subtract(g.turn([[-288, 5], [-280, 5]], { seg: 32 }), g.box(-320, -270, -20, -12.6, 14))], aco);
g.part('Mola recuperadora', [g.turn([[-505, 12.4], [-450, 12.4], [-449, 10], [-421, 10]], { seg: 40, bore: 7 }), g.turn([[-505, 6.6], [-421, 6.6]], { seg: 32 })], g.steel('#9a9da0', 0.3));
g.part('Alavanca de armar', [g.turn([[0, 4], [14, 4], [16, 6.4], [28, 7], [31, 5]], { seg: 32 }).rotate(0, 90, 0).move(-322, 1.4, -14), g.box(-334, -312, -2, 4.8, 8, { z: -17, r: 1 })], M);
// receptáculo do carregador
let rec = g.plate([[-274, -10], [-276, -58], [-280, -62], [-322, -62], [-326, -58], [-328, -10]], 37, { r: 2, b: 2, seg: 3 });
rec = rec.subtract(g.box(-320.6, -283.4, -90, 0, 24), g.turn([[-340, 18.9], [-260, 18.9]], { seg: 64 }), g.both((s) => g.box(-314, -288, -52, -24, 2, { z: s * 18.6, r: 3 })));
g.part('Receptáculo', [rec.bevel({ width: 0.4, segments: 1, angle: 46 }), g.turn([[-346, 20.6], [-270, 20.6]], { seg: 64 }).subtract(g.turn([[-350, 18.9], [-260, 18.9]], { seg: 64 }), g.box(-320.6, -283.4, -40, 0, 24), g.plate(shape([[-344, -7], [-288, -7], [-288, 10], [-344, 10]]).round(3), 22, { b: 0, z: 18 }), g.box(-440, -306, -2.6, 5.4, 12, { z: -20 }))], M);
const c = g.longMag({ x: -302, y: -12, len: 226, d: 35, w: 23, r: 3, ribs: [0.5], rib: 0.9, ribw: 6, rows: [0.26, 0.96], foot: [3, 2.4], cal: '9x19' });
g.part('Retém do carregador', [g.plate([[-326, -30], [-336, -30], [-338, -46], [-332, -50], [-326, -48]], 13, { r: 2, b: 1 }), g.turn([[0, 6], [3, 7], [6, 7], [7, 5.6]], { seg: 32 }).rotate(0, 90, 0).move(-333, -39, 6)], M);
// corpo inferior de baquelite
let inf = g.body([[-508, 0, -30, 39, 4, 3], [-470, 0, -34, 39.6, 4, 3], [-420, 0, -36, 40, 4, 3], [-350, 0, -33, 40, 4, 3], [-331, 0, -29, 39.4, 4, 3]], { cap: [2, 2], steps: 4 });
inf = inf.subtract(g.turn([[-520, 19.1], [-300, 19.1]], { seg: 64 }), g.box(-416, -388, -50, -10, 9));
g.part('Corpo inferior', inf.bevel({ width: 0.3, segments: 1, angle: 50 }), B);
g.part('Armação do punho', g.plate([[-352, -31], [-354, -38], [-420, -40], [-434, -38], [-458, -112], [-463, -118], [-503, -116], [-502, -108], [-482, -66], [-478, -48], [-486, -36], [-500, -32]], 13, { r: 2.4, b: 1.6, seg: 3 }), M);
const tala = [[-432, -40], [-456, -112], [-460, -115], [-500, -113], [-499, -106], [-480, -66], [-476, -46], [-480, -38]];
g.part('Talas', g.both((s) => g.plate(shape(tala).round(3), 13, { b: 6, seg: 5, z: s * 9.4 })), g.grip(B, 'bars', [[-476, -48], [-438, -48], [-460, -112], [-498, -110]], { pitch: 5, depth: 0.6, border: false, angle: 72 }));
g.part('Guarda-mato', g.strip([[-364, -36], [-366, -50], [-374, -62], [-390, -68], [-418, -67], [-432, -61], [-442, -54]], 3, 12, { smooth: 7, b: 0.9 }), M);
g.part('Gatilho', g.trigger(-404, -36, { h: 27, w: 8, curve: 7, d: 6.4 }), M);
g.part('Alça de mira', [g.plate([[-352, 17], [-354, 23], [-372, 23], [-376, 17]], 18, { r: 1, b: 1 }), g.plate([[-366, 20], [-366, 29], [-363, 29], [-363, 20]], 14, { r: 1, b: 0.4 }).subtract(g.box(-370, -360, 25, 40, 2.4)), g.pin(-364, 21.6, 2.4, 20)], M);
// coronha de dois braços
g.part('Articulação', [g.turn([[0, 11], [2, 12.4], [44, 12.4], [46, 11]], { seg: 56 }).rotate(0, 90, 0).move(-494, -20, 23), g.both((s) => g.screw(-494, -20, s * 23.4, 6, 'slot', 45))], M);
g.part('Coronha', g.both((s) => g.plate([[-494, -14], [-488, -20], [-494, -26], [-816, -44], [-826, -40], [-824, -33]], 4, { r: 2.4, b: 0.8, z: s * 20 })), M);
g.part('Soleira', [g.strip([[-818, 12], [-824, 4], [-822, -30], [-828, -70], [-822, -86], [-814, -88]], 3.4, 30, { smooth: 6, b: 1 }), g.pin(-822, -38, 5, 46, { b: 0.8 })], M);
g.part('Tampa traseira', g.turn([[-514, 13], [-512, 17], [-508, 19], [-506, 19]], { seg: 64 }), M);
g.longRig({
  capsula: { cal: '9x19', x: -283.6, at: { x: -18, y: 3, z: 12 } },
  ferrolho: { n: ['Ferrolho', 'Alavanca de armar'], x: -284, curso: 78, com: { eixo_mola: { x: 0 } } },
  gatilho: { n: ['Gatilho'], x: -404, y: -36 }, retem: { n: ['Retém do carregador'], x: -332, y: -39, press: { z: -2 } },
  mag: c, eixos: [['eixo_mola', -505, 0, 0, ['Mola recuperadora']], ['eixo_soleira', -822, -38, 0, ['Soleira']], ['eixo_cano', -262, 0, 0, ['Cano', 'Porca da boca', 'Maça de mira', 'Barra de apoio', 'Porca do cano', 'Caixa', 'Receptáculo', 'Alça de mira', 'Retém do carregador']]].slice(0, 2),
  coronha: { n: ['Coronha', 'eixo_soleira'], x: -494, y: -20, fecha: { rz: 170 } }, boca: [0, 0], mira: [-364, 29], ejecao: [-316, 4, 20], mao: [-470, -76], mao2: [-302, -96], rate: 500, auto: true, kick: 0.45,
  desmonta: [['eixo_carregador', { y: -280 }], ['eixo_ferrolho', { x: 0, y: 90 }], ['eixo_mola', { y: 90, x: 0 }]],
});
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Tampa traseira': 0.12, Receptáculo: 0.1 });
