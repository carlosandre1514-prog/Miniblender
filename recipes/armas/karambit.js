// Karambit, faca em garra com argola para o dedo. 200 mm de comprimento, lâmina de 78 mm em arco. Milímetros, x = 0 na guarda, ponta em +X curvando para baixo, fio por dentro da curva.
const g = gun('Karambit', { finish: 'Inox', stock: 'Preto', wear: 0.3 });
const lam = g.steel('#a9adb1', 0.2), P = g.furniture(), esc = g.steel('#3d4043', 0.4), RL = 74;

/* ---------- lâmina em garra, com contrafio e furos de alívio ---------- */
let lamina = g.blade([[-2, 15, -14, 4.8, 0.62], [6, 15.6, -15, 4.8, 0.62], [30, 15, -14, 4.8, 0.62], [58, 12, -10, 4.4, 0.62], [80, 6.4, -5.4, 3.4, 0.6], [94, 2.4, -1.6, 2, 0.5], [102, 0.2, -0.1, 0.4, 0.5]], { raio: RL, contrafio: 48, steps: 10 });
const furo = (x, r) => { const [a, b] = g.onArc(x, 7.6, RL); return g.pin(a, b, r, 14); };
lamina = lamina.subtract(furo(20, 2.6), furo(29, 2.1), furo(37, 1.6), ...Array.from({ length: 5 }, (_, i) => g.box(-0.6, 0.8, 14.8, 20, 12).move(2 + i * 3.4, 0, 0)));

/* ---------- espiga inteiriça até a argola ---------- */
const cabo = smooth2([[2, 14.6], [-24, 17], [-54, 15], [-78, 7], [-92, -4], [-97, -18], [-84, -28], [-70, -22], [-62, -14], [-46, -9], [-30, -13], [-16, -11], [-6, -15], [2, -14]], 6, true);
const AX = -96, AY = -24;
let esp = g.plate(shape(cabo).union(circle(18.4, 64).move(AX, AY)).subtract(circle(12.4, 56).move(AX, AY)), 4.8, { b: 0.7 });
g.part('Lâmina', lamina.union(esp).shade(24), g.brand(lam, 12, -1.6, -2.45, 20, { look: 'emblema', model: 'KARAMBIT', serial: 'FB-26-081' }));
g.part('Argola do dedo', g.plate(circle(18, 72).subtract(circle(12.8, 64)).move(AX, AY), 8.4, { b: 2.2, seg: 5 }), g.steel('#8f9396', 0.24));

/* ---------- talas em G10 com ondas para os dedos ---------- */
const tala = shape(smooth2([[-2, 13], [-24, 15.6], [-53, 13.6], [-74, 6.6], [-82, -2], [-78, -10], [-66, -13.4], [-60, -10], [-46, -6.8], [-30, -10.8], [-16, -8.6], [-4, -12]], 6, true));
const tl = (s) => g.plate(tala, 7, { b: 2.6, seg: 5, z: s * 5.9 }).subtract(g.box(-90, 5, -30, 30, 4.8), ...[-13, -40, -67].map((x, i) => g.pin(x, [2, 4, -1][i], 4, 6).move(0, 0, s * 10)));
g.part('Tala direita', tl(1), g.grip(P, 'checker', [[-8, 10], [-52, 11], [-74, 2], [-60, -7], [-30, -8], [-8, -8]], { pitch: 2.2, depth: 0.5 }));
g.part('Tala esquerda', tl(-1), g.grip(P, 'checker', [[-8, 10], [-52, 11], [-74, 2], [-60, -7], [-30, -8], [-8, -8]], { pitch: 2.2, depth: 0.5 }));
g.part('Forro das talas', g.both((s) => g.plate(tala.offset(0.7), 0.9, { b: 0.2, z: s * 2.9 })), mat('plastic', { color: '#a3241b', rough: 0.5 }).name('G10 vermelho'));
g.part('Parafusos', [-13, -40, -67].flatMap((x, i) => [1, -1].map((s) => g.screw(x, [2, 4, -1][i], s * 7.6, 3.5, 'hex', 15))), esc);

/* ---------- partes móveis ---------- */
g.meleeRig({
  lamina: ['Lâmina', 'Argola do dedo'], punho: ['Forro das talas'], mao: [-40, 0], ponta: g.onArc(102, 0, RL), jeito: 'faca',
  eixos: [['eixo_tala_direita', -40, 4, 6, ['Tala direita']], ['eixo_tala_esquerda', -40, 4, -6, ['Tala esquerda']], ['eixo_parafusos', -40, 4, 0, ['Parafusos']]],
  desmonta: [['eixo_parafusos', { z: 60 }], ['eixo_tala_direita', { z: 34 }], ['eixo_tala_esquerda', { z: -34 }]],
});
const A = g.group.name, em = (a) => { const c = (a * Math.PI) / 180; return { x: AX - (AX * Math.cos(c) - AY * Math.sin(c)), y: AY - (AX * Math.sin(c) + AY * Math.cos(c)), rz: a }; };
g.anim('Girar no dedo', { seconds: 1.3 }, { [A]: [...Array.from({ length: 25 }, (_, i) => [0.05 + i * 0.045, { ...em(-i * 30), ease: 'linear' }]), [1.2, { x: 0, y: 0, rz: 0, ease: 'passo' }]] });
