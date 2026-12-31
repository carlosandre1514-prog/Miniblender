// M67, granada de fragmentação redonda de 64 mm. 90 mm de altura. Milímetros, y = 0 no centro do corpo, espoleta em cima.
const g = gun('M67', { finish: 'Verde', stock: 'Preto', wear: 0.3 });
const V0 = g.metal(), up = (st, seg = 112) => g.turn(st, { seg }).rotate(0, 0, 90);
const bola = Array.from({ length: 27 }, (_, i) => { const a = -Math.PI / 2 + ((i + 0.4) / 26.4) * (Math.PI * 0.945); return [Math.sin(a) * 31.6, Math.cos(a) * 32]; });
g.part('Corpo', [up(bola), up([[-1.6, 31.4], [-1.1, 32.7], [1.1, 32.7], [1.6, 31.4]]), up([[-33, 2], [-32.4, 6], [-31, 7.4]], 48)], g.brand(V0, 0, -5, 31.4, 24, { look: 'placa', model: 'M67', serial: 'FB-26-088', fill: '#d9b52c', depth: 14 }));
g.part('Pescoço', up([[25, 14], [28, 15.4], [32, 14.4], [33, 12]], 72), V0);
g.fuze({ y: 33, raio: 32.4, ate: -8, corpo: ['Corpo'], alca: g.metal('Verde', 0.45), look: g.metal('Areia', 0.35), r: 8.6, grampo: true });
