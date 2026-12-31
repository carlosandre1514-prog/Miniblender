// F-1, granada defensiva de ferro fundido em gomos. 117 mm de altura, 55 mm de diâmetro. Milímetros, y = 0 no centro do corpo, espoleta em cima.
const g = gun('F-1', { finish: 'Verde', stock: 'Preto', wear: 0.42 });
const V0 = g.metal(), up = (st, seg = 112) => g.turn(st, { seg }).rotate(0, 0, 90);
const pf = smooth2([[-39, 9], [-38, 14], [-30, 21.4], [-16, 26.4], [0, 27.5], [14, 26], [26, 21], [33, 15], [36, 13]], 5);
let corpo = up(pf).subtract(...Array.from({ length: 8 }, (_, i) => g.box(-1.9, 1.9, -60, 60, 60, { z: 30 }).subtract(up([[-60, 0], [-59, 18.6], [-31, 18.6], [0, 23.6], [26, 17.6], [60, 16]], 56)).rotate(0, i * 45 + 22.5, 0)), ...[-24, -10.5, 3.5, 17.5].map((y) => up([[y - 1.7, 40], [y + 1.7, 40]], 72).subtract(up([[-60, 0], [-59, 18], [-31, 17.6], [-16, 22.8], [0, 23.8], [14, 22.4], [26, 17.4], [60, 14]], 72))));
g.part('Corpo', corpo.bevel({ width: 0.9, segments: 3, angle: 40 }), V0);
g.part('Pescoço', [up([[33, 14], [35, 15.6], [40, 15.6], [42, 13.6], [44, 11]], 72)], V0);
g.part('Plaqueta', up([[-41, 7], [-40.4, 8.4], [-39, 8.4], [-38, 8.4]], 56), g.brand(V0, 0, -41.2, 0, 11, { look: 'nome', model: 'F-1', serial: 'FB-26-089', normal: [0, -1, 0], up: [1, 0, 0], fill: '#c9b04a' }));
g.fuze({ y: 44, raio: 27.6, ate: 2, corpo: ['Corpo'], alca: g.metal('Verde', 0.5), look: g.metal('Inox', 0.4), r: 7.6 });
