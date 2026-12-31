// M18, granada de fumaça de lata, com faixa da cor. 146 mm de altura, 64 mm de diâmetro. Milímetros, y = 0 no centro da lata, espoleta em cima.
const g = gun('M18', { finish: 'Verde', stock: 'Preto', wear: 0.3 });
const V0 = g.metal(), up = (st, seg = 112) => g.turn(st, { seg }).rotate(0, 0, 90), cor = mat({ color: '#8c2fb0', rough: 0.42 }).name('Faixa roxa');
let lata = up([[-58, 26], [-57, 30.6], [-55.6, 32], [-54, 32], [-53, 31], [53, 31], [54, 32], [55.6, 32], [57, 30.6], [56, 27], [54, 26.4], [54, 0.1]]).subtract(up([[-60, 25.4], [-54, 25.4]]), ...Array.from({ length: 4 }, (_, i) => up([[-60, 3.6], [-40, 3.6]], 28).move(14, 0, 0).rotate(0, i * 90, 0)));
g.part('Corpo', lata, g.brand(V0, 0, -14, 31, 40, { look: 'placa', model: 'M18  FUMAÇA', serial: 'FB-26-092', fill: '#d9b52c', depth: 14 }));
g.part('Faixa da cor', [up([[22, 31], [22.4, 31.35], [49.6, 31.35], [50, 31]], 128), up([[53.9, 26.6], [54.4, 26.6], [54.8, 24]], 96)], cor);
g.part('Fundo', up([[-55, 25.6], [-54.4, 25.6], [-53, 24]], 96).subtract(...Array.from({ length: 4 }, (_, i) => up([[-60, 3.6], [-40, 3.6]], 28).move(14, 0, 0).rotate(0, i * 90, 0))), g.metal('Inox', 0.4));
g.part('Pescoço', up([[53, 14], [55, 15], [59, 14.4], [60, 12]], 72), g.metal('Inox', 0.4));
g.fuze({ y: 60, raio: 32, ate: -10, corpo: ['Corpo'], alca: g.metal('Verde', 0.45), look: g.metal('Areia', 0.35), r: 8.8 });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ Fundo: 0.1 });
