// M84, granada de luz e som, de corpo de aço vazado com pontas sextavadas. 133 mm de altura, 50 mm entre faces. Milímetros, y = 0 no centro do corpo, espoleta em cima.
const g = gun('M84', { finish: 'Fosfatizado', stock: 'Preto', wear: 0.34 });
const M = g.metal(), up = (st, seg = 96) => g.turn(st, { seg }).rotate(0, 0, 90), hex = (y0, y1, r) => g.bar(shape(Array.from({ length: 6 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 3; return [Math.cos(a) * r, Math.sin(a) * r]; })).round(2.4), y0, y1, { b: 1.6, seg: 4 }).rotate(0, 0, 90);
let corpo = up([[-44, 20.6], [44, 20.6]]).subtract(up([[-40, 18], [40, 18]]), ...[-30, -10, 10, 30].flatMap((y, k) => Array.from({ length: 6 }, (_, i) => g.pin(0, 0, 6.2, 30).move(0, y, 26).rotate(0, i * 60 + (k % 2) * 30, 0))));
g.part('Corpo', [corpo.bevel({ width: 0.7, segments: 2, angle: 48 }), hex(-58, -42, 26.4), hex(42, 56, 26.4)], g.brand(M, 0, -50, 22.8, 21, { look: 'linha', model: 'M84', serial: 'FB-26-093', fill: '#dfe3e6' }));
g.part('Carga', up([[-42, 16.8], [42, 16.8]], 80), mat({ color: '#c9ced1', rough: 0.35, metal: 0.85 }).name('Alumínio da carga'));
g.part('Faixa azul', [up([[-2.6, 20.6], [-2.2, 21.1], [2.2, 21.1], [2.6, 20.6]], 96)], mat({ color: '#2f6fb3', rough: 0.45 }).name('Azul-claro'));
g.part('Pescoço', up([[55, 13], [57, 14], [60, 13.4], [61, 11.6]], 72), M);
g.fuze({ y: 61, raio: 26.4, ate: -6, corpo: ['Corpo'], alca: g.metal('Inox', 0.4), look: g.metal('Areia', 0.35), r: 8.6 });
