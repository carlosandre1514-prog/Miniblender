// AA-12, escopeta automática calibre 12 de corpo de polímero e tambor de 20 tiros. 966 mm de comprimento, cano de 457 mm. Milímetros, x = 0 na frente do corpo, y = 0 no eixo do cano.
const g = gun('AA-12', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.24 });
const M = g.metal(), P = g.furniture(), aco = g.steel('#8a8e91', 0.28), esc = g.steel('#55585c', 0.42), inox = g.metal('Inox');

/* ---------- corpo em duas metades de polímero ---------- */
const perfil = shape([[0, 30], [-10, 36], [-410, 36], [-430, 34], [-628, 26], [-634, 18], [-634, -92], [-624, -102], [-604, -100], [-560, -72], [-430, -46], [-392, -44], [-384, -52], [-286, -52], [-270, -58], [-246, -62], [-240, -68], [-118, -68], [-112, -58], [-100, -50], [-20, -50], [-6, -44], [0, -34]]).round(6);
let corpo = g.plate(perfil, 54, { b: 5, seg: 5 }).subtract(g.box(-225, -128, -90, -20, 34, { r: 1 }), g.box(-600, -6, -34, 24, 40, { r: 2 }).intersect(g.box(-420, -6, -34, 24, 40)), g.turn([[-20, 16], [10, 16]], { seg: 56 }), g.turn([[-20, 11], [10, 11]], { y: -28, seg: 40 }),
  g.plate(shape([[-214, -14], [-134, -14], [-134, 16], [-206, 16], [-214, 8]]).round(4), 24, { b: 0, z: 26 }), g.box(-330, -150, 26, 50, 9, { r: 2 }), g.box(-326, -288, -70, -40, 11),
  // vãos de ventilação do guarda-mão e rebaixos
  g.both((s) => join(Array.from({ length: 5 }, (_, i) => g.box(-108 + i * 20, -97 + i * 20, 10, 24, 14, { z: s * 26, r: 3 })))), g.both((s) => join(Array.from({ length: 8 }, (_, i) => g.box(-100 + i * 11, -95 + i * 11, -46, -14, 5, { z: s * 27.6, r: 1.8 })))), ...Array.from({ length: 8 }, (_, i) => g.box(-100 + i * 11, -95 + i * 11, -60, -47, 40, { r: 1.6 })),
  g.both((s) => g.plate(shape([[-440, 20], [-614, 13], [-614, -80], [-560, -56], [-440, -32]]).round(9), 3, { b: 1.2, seg: 3, z: s * 27.6 })), g.box(-640, 5, -110, 40, 0.8));
g.part('Corpo', corpo.bevel({ width: 0.4, segments: 2, angle: 50 }), g.brand(P, -330, 2, -26.9, 78, { look: 'emblema', model: 'AA-12', cal: '12', serial: 'FB-26-073', fill: '#a9adb0' }));
g.part('Parafusos do corpo', g.both((s) => join([[-20, -40], [-120, 24], [-250, 24], [-250, -40], [-400, 24], [-400, -34], [-590, 6], [-590, -74]].map(([x, y]) => g.screw(x, y, s * 26.6, 3.6, 'hex', 20)))), esc);
g.part('Soleira', g.plate([[-630, 28], [-638, 24], [-640, -20], [-640, -88], [-634, -106], [-626, -104]], 56, { r: 4, b: 5, seg: 5 }), g.grip(g.rubber('#1b1c1d'), 'bars', [[-644, 20], [-632, 20], [-632, -98], [-644, -98]], { pitch: 6, depth: 0.9, border: false }));

/* ---------- cano, tubo de gases e massa ---------- */
g.part('Cano', g.barrel([[-130, 14.6], [20, 14.4], [40, 13.4], [322, 12.8], [326, 11.8]], 18.5), inox);
g.part('Tubo de gases', g.turn([[-16, 10], [150, 10], [152, 8], [160, 8], [161, 6]], { y: -28, seg: 48 }), M);
g.part('Bloco da massa', [g.turn([[128, 16], [130, 17.4], [160, 17.4], [162, 16]], { seg: 72, bore: 13.2 }), g.bar(circle(12.4, 56).move(0, -28).union(rect(17, 30).move(0, -14)), 130, 158, { b: 1 }), g.plate([[132, 12], [138, 58], [142, 66], [150, 66], [154, 58], [158, 12]], 11, { r: 2.4, b: 1.6 }), g.both((s) => g.plate([[138, 60], [141, 84], [145, 87], [150, 86], [154, 60]], 2.4, { r: 2, b: 0.7, z: s * 6 }))], M);
g.part('Massa de mira', g.plate([[143, 64], [144, 78], [147.4, 78], [149, 64]], 2.2, { b: 0.3 }), aco);
g.part('Base da alça', [g.plate([[-420, 32], [-414, 54], [-408, 60], [-376, 60], [-366, 54], [-356, 32]], 20, { r: 3, b: 1.8 }), g.both((s) => g.plate([[-406, 56], [-403, 84], [-396, 88], [-388, 86], [-382, 56]], 2.8, { r: 3, b: 0.8, z: s * 9 }))], M);
g.part('Alça de mira', [g.box(-402, -386, 60, 64, 13, { r: 1 }), g.plate([[-397, 62], [-396.6, 85], [-393.4, 85], [-393, 62]], 13, { r: 0.6, b: 0.5 }).subtract(g.pin(0, 0, 2, 20).rotate(0, 90, 0).move(-395, 78, 0)), g.pin(-394, 66, 2, 26, { b: 0.5 })], aco);

/* ---------- ferrolho e alavanca por cima ---------- */
g.part('Ferrolho', [g.bar(circle(13, 64), -290, -132, { b: 1 }).subtract(g.turn([[-134, 11], [-120, 11]], { seg: 48 })), g.box(-280, -160, -24, -10, 30, { r: 2 }), g.box(-190, -131, -2.4, 3, 5, { z: 11, r: 0.6 })], g.steel('#a4a8aa', 0.24));
g.part('Mola recuperadora', [g.spring(-415, -290, 6, 7, 1.2, 14), g.turn([[-418, 3], [-296, 3]], { y: 6, seg: 24 })], g.steel('#9a9da0', 0.3));
g.part('Alavanca de armar', [g.box(-186, -166, 12, 42, 7, { r: 1.2 }), g.plate([[-190, 38], [-192, 50], [-186, 54], [-166, 54], [-160, 50], [-162, 38]], 22, { r: 3, b: 2.4, seg: 4 })], g.furniture('Preto'));

/* ---------- punho e gatilho ---------- */
g.part('Punho', g.post([[-158, -412, -372, 30, 2.8], [-154, -414, -368, 34, 2.7], [-130, -406, -361, 36, 2.6], [-104, -394, -352, 36, 2.6], [-84, -386, -343, 35, 2.6], [-68, -384, -337, 34, 2.7], [-56, -388, -332, 34, 3], [-46, -394, -330, 34, 3.4]], { cap: [2.6, 0], steps: 8, seg: 80 }), g.grip(P, 'stipple', [[-378, -70], [-344, -72], [-370, -148], [-406, -148]], { pitch: 1.5, depth: 0.35, border: false }));
g.part('Guarda-mato', g.strip([[-244, -64], [-250, -80], [-262, -88], [-310, -88], [-326, -80], [-334, -52]], 5, 18, { smooth: 8, b: 1.6 }), P);
g.part('Gatilho', g.plate([...smooth2([[-296, -44], [-297, -56], [-301, -66], [-301, -72], [-297, -77], [-293.6, -79]], 5), [-294.6, -80.6], [-298, -80], ...smooth2([[-304.6, -77], [-309, -69], [-311, -58], [-312, -44]], 5)], 8, { r: 0.6, b: 1.8, seg: 3 }), aco);
g.part('Seletor', [g.pin(-352, -34, 7, 6, { b: 1 }).move(0, 0, -28), g.plate([[-356, -28], [-332, -30], [-328, -34], [-332, -38], [-356, -40]], 4, { r: 2.4, b: 1.2, z: -31.6 })], M);
g.part('Retém do carregador', g.plate([[-234, -64], [-246, -64], [-252, -78], [-246, -88], [-238, -82]], 22, { r: 2.4, b: 1.4 }), M);

/* ---------- tambor de 20 cartuchos ---------- */
const CX = -170, CY = -152, disco = (r, z0, z1) => cylinder(r, z1 - z0, { segments: 96, bevel: 2.4 }).rotate(90, 0, 0).move(CX, CY, (z0 + z1) / 2);
let tb = disco(76, -35, 35).subtract(g.both((s) => cylinder(58, 5, { segments: 96, bevel: 1 }).rotate(90, 0, 0).move(CX, CY, s * 35)), g.both((s) => join(Array.from({ length: 12 }, (_, i) => g.box(-4, 4, 62, 72, 4, { z: s * 35, r: 1.6 }).rotate(0, 0, i * 30).move(CX, CY, 0)))));
tb = tb.union(g.both((s) => cylinder(17, 5, { segments: 64, bevel: 1.4 }).rotate(90, 0, 0).move(CX, CY, s * 33.4)), g.both((s) => join(Array.from({ length: 6 }, (_, i) => g.box(-4, 4, 14, 60, 4, { z: s * 32.6, r: 1.4 }).rotate(0, 0, i * 60).move(CX, CY, 0)))));
g.part('Tambor', tb.bevel({ width: 0.4, segments: 2, angle: 50 }), g.furniture('Preto'));
g.part('Torre do tambor', g.plate([[-222, -24], [-222, -90], [-214, -110], [-140, -110], [-131, -90], [-131, -24]], 31, { r: 2, b: 1.6 }).subtract(g.box(-217, -136, -60, -10, 24)), g.furniture('Preto'));
const s1 = g.shotshell(-214, -36, 0, { comp: 65 }); g.part('Base do cartucho', s1.base, g.brass()); g.part('Corpo do cartucho', s1.corpo, g.hull());
g.joint('eixo_carregador', CX, -40, 0, ['Tambor', 'Torre do tambor', 'Base do cartucho', 'Corpo do cartucho']);
g.longRig({
  capsula: { cal: '12', x: -132, at: { x: -40, y: 3, z: 26 }, sai: [-0.3, 1.4, 2.6] },
  ferrolho: { n: ['Ferrolho'], x: -132, curso: 110, lock: true }, alavanca: { n: ['Alavanca de armar'], x: -176, y: 40, curso: 110 }, gatilho: { n: ['Gatilho'], x: -304, y: -42 }, retem: { n: ['Retém do carregador'], x: -240, y: -66, press: { rz: 12 } },
  seletor: { n: ['Seletor'], x: -352, y: -34, z: -28, stops: [{ rz: 45 }, { rz: 90 }], fire: { rz: 45 }, auto: { rz: 90 } }, mag: { out: [{ y: -14 }, { y: -80 }, { y: -190, rz: 5 }, { y: -460, rz: 14 }], seat: { y: -5 } },
  eixos: [['eixo_mola', -418, 6, 0, ['Mola recuperadora']], ['eixo_alca', -394, 66, 0, ['Alça de mira']]],
  boca: [326, 0], mira: [-395, 78], ejecao: [-172, 3, 28], mao: [-372, -100], mao2: [-60, -46], rate: 300, auto: true, kick: 0.9, tilt: { rx: 24, rz: 8 },
});
