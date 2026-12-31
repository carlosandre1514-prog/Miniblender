// Mk 2, a granada "abacaxi" de ferro fundido. 111 mm de altura, 59 mm de diâmetro. Milímetros, y = 0 no centro do corpo, espoleta em cima.
const g = gun('Mk 2', { finish: 'Verde', stock: 'Preto', wear: 0.38 });
const V0 = g.metal(), up = (st, seg = 112) => g.turn(st, { seg }).rotate(0, 0, 90);
const pf = smooth2([[-41, 12], [-39, 18], [-30, 25], [-14, 29.2], [2, 29.4], [18, 27], [28, 22.6], [34, 17], [36, 14]], 5), dentro = [[-60, 0], [-59, 15], [-41, 15], [-30, 20.6], [-14, 25], [2, 25.2], [18, 22.6], [28, 18], [36, 14], [60, 13]];
let corpo = up(pf).subtract(...Array.from({ length: 8 }, (_, i) => g.box(-2.3, 2.3, -60, 60, 60, { z: 30 }).subtract(up(dentro, 56)).rotate(0, i * 45 + 22.5, 0)), ...[-27, -14, 0.3, 14].map((y) => up([[y - 2.1, 44], [y + 2.1, 44]], 72).subtract(up(dentro, 72))));
g.part('Corpo', corpo.bevel({ width: 1.2, segments: 3, angle: 40 }), V0);
g.part('Pescoço', up([[32, 15.6], [34, 17], [40, 17], [41.4, 15.4], [43, 11.6]], 72), mat({ color: '#caa52a', rough: 0.5, metal: 0.1 }).name('Faixa amarela'));
g.part('Bujão', up([[-43.4, 6], [-42.8, 8.6], [-41, 8.6], [-39, 8.6]], 6), g.brand(V0, 0, -43.6, 0, 12, { look: 'nome', model: 'MK 2', serial: 'FB-26-090', normal: [0, -1, 0], up: [1, 0, 0], fill: '#c9b04a' }));
g.fuze({ y: 43, raio: 29.8, ate: -4, corpo: ['Corpo'], alca: g.metal('Inox', 0.45), look: g.metal('Inox', 0.4), r: 8.8 });
