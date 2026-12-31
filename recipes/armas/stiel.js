// Stielhandgranate 24, granada de cabo de madeira com cordão de tração. 356 mm de altura, ogiva de 70 mm. Milímetros, y = 0 no meio do cabo, ogiva em cima.
const g = gun('Stielhandgranate 24', { finish: 'Verde', stock: 'Faia', wear: 0.45 });
const V0 = g.metal('Fosfatizado', 0.5), up = (st, seg = 112) => g.turn(st, { seg }).rotate(0, 0, 90), aco = g.steel('#8b8f92', 0.34);
g.part('Corpo', [up([[96, 14], [98, 33], [100, 35], [168, 35], [170, 33.6], [171, 0.1]]), up([[96.6, 34.4], [97.6, 36.2], [100.4, 36.2], [101.4, 34.4]]), up([[166.6, 34.4], [167.6, 36], [170.4, 36], [171.4, 34.4]]), up([[82, 13.4], [84, 15], [94, 18], [98, 18]])], g.brand(V0, 0, 136, 34.6, 34, { look: 'placa', model: 'STIELHANDGRANATE', serial: 'FB-26-091', fill: '#d8d4c4', depth: 12 }));
g.part('Presilha do cinto', [g.plate([[36, 160], [40, 160], [40, 104], [38, 100], [35, 102]], 14, { r: 0.8, b: 0.6 }), g.box(34, 40, 156, 162, 14, { r: 1 }), g.pin(0, 0, 2, 4, { b: 0.4 }).rotate(0, 90, 0).move(40, 158, 0)], aco);
const cabo = [[-172, 14.6], [-168, 15.4], [-150, 15], [-100, 12.6], [-30, 11.6], [30, 12], [70, 13], [90, 13.4]];
g.part('Cabo', up(smooth2(cabo, 6)).subtract(up([[-190, 9], [-150, 9]], 56)), g.furniture('Faia', 1));
g.part('Anel do cabo', up([[-175, 15.4], [-174, 16.6], [-160, 16.4], [-159, 15.2]], 88).subtract(up([[-190, 11], [-150, 11]], 56)), aco);
g.part('Tampa', [up([[-184, 13], [-183, 15.6], [-181, 16.8], [-176, 16.8], [-175.2, 15.6]], 88), up([[-176, 10.4], [-164, 10.4]], 56)], aco);
g.part('Porcelana', up([[-172, 2], [-170, 5], [-166, 6.4], [-162, 5], [-160, 2]], 48), mat({ color: '#efece2', rough: 0.12 }).name('Porcelana'));
g.part('Cordão', g.wire(smooth2([[0, -160], [2, -156], [-1.6, -151], [1.4, -146], [0, -140]], 6).map(([x, y]) => [x, y, 0]), 0.9, { seg: 10 }), mat('fabric', { color: '#cfc4a6' }).name('Cordão'));
g.joint('eixo_tampa', 0, -180, 0, ['Tampa']); g.joint('eixo_pino', 0, -166, 0, ['Porcelana', 'Cordão']); g.joint('eixo_corpo', 0, 96, 0, ['Corpo', 'Presilha do cinto']);
g.throwRig({ pino: { y: -90 }, mao: [0, -60] });
g.socket('soquete_ogiva', 0, 136);
g.anim('Abrir a tampa', { seconds: 1.8, cues: [[0.2, 'clique'], [1.6, 'clique']] }, { eixo_tampa: [[0, { y: 0, ry: 0 }], [0.6, { y: -14, ry: 720 }], [1.1, { y: -14, ry: 720 }], [1.6, { y: 0, ry: 0 }]] });
g.anim('Desmontar', { seconds: 2.4 }, { eixo_corpo: [[0.1, { y: 0, ry: 0 }], [0.8, { y: 60, ry: 540 }], [1.5, { y: 60, ry: 540 }], [2.2, { y: 0, ry: 0 }]], eixo_tampa: [[0.3, { y: 0 }], [0.9, { y: -40 }], [1.5, { y: -40 }], [2, { y: 0 }]] });
