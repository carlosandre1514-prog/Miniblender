// Peacemaker .45, revólver de ação simples de 1873, com têmpera colorida e carga pela portinhola. 279 mm de comprimento, cano de 5½ polegadas, 6 tiros. Milímetros, a boca fica em x = 0 e y = 0 é o eixo do cano.
const g = gun('Peacemaker .45', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.5 });
const M = g.metal(), aco = g.steel('#9a9da0', 0.24), esc = g.steel('#55585c', 0.4), Y = -10, N = 6, R0 = 12;
// têmpera colorida, em manchas de azul, palha e cinza
const temp = mat({ color: '#7d7468', rough: 0.3, metal: 1 }).glsl('float a=fbm(warp(P*34.0,0.9,1.1),5), b=fbm(warp(P*58.0+7.0,0.7,1.4),4); vec3 k=mix(vec3(0.30,0.24,0.17),vec3(0.07,0.10,0.19),smoothstep(-0.10,0.22,a)); k=mix(k,vec3(0.34,0.33,0.33),smoothstep(0.08,0.34,b)); k=mix(k,vec3(0.16,0.07,0.08),smoothstep(0.24,0.4,a-b)); s.color=k; s.rough=sat(0.3+0.08*b);', {}, { label: 'Têmpera colorida' }).layer('cavitycolor', { color: '#0b0a09', amount: 0.5 }).layer('edgewear', { color: '#b7b6b2', amount: 0.25, metal: 1, rough: 0.3, scale: 3 }).layer('scratch', { amount: 0.25, scale: 2, depth: 0.2 });

g.part('Cano', g.turn([[-140, 9.6], [-134, 9.4], [-4, 8.2], [-1, 8.2], [0, 7.6]], { seg: 80 }).subtract(g.turn([[-150, 5.8], [4, 5.8]], { seg: 48 }), g.turn([[-2, 5.7], [-0.8, 6.8], [2, 9]], { seg: 48 })), g.mark(g.brand(g.soot(M, 0, 9, 0.45), -70, 1.4, -8.8, 56, { look: 'linha', model: 'PEACEMAKER', cal: '.45', serial: 'FB-26-046' }), '.45 COLT', -64, 1.4, 8.8, 24, { font: 'serif' }));
g.part('Massa de mira', g.plate([...smooth2([[-22, 7], [-20.6, 12], [-16, 16.4], [-11.6, 16.8], [-8.6, 13], [-7, 7.4]], 5)], 2.3, { r: 0, b: 0.45, seg: 3 }), M);
// tubo da vareta extratora, com o rasgo e a mola
g.part('Tubo do extrator', [g.turn([[-140, 4.9], [-139, 5.5], [-38, 5.5], [-36.4, 5], [-36.4, 2.2]], { y: -9.8, z: 8.2, seg: 44, bore: 0 }).subtract(g.turn([[-150, 3.6], [-39, 3.6]], { y: -9.8, z: 8.2, seg: 32 }), g.turn([[-42, 2.2], [-30, 2.2]], { y: -9.8, z: 8.2, seg: 20 }), g.box(-134, -52, -12.4, -8, 6, { z: 14, r: 0.6 })), g.screw(-46, -9.8, 13.4, 1.9, 'slot', 90)], M);
g.part('Mola do extrator', g.spring(-137, -56, -9.8, 3.2, 0.45, 26, 8.2), aco);
g.part('Vareta do extrator', [g.turn([[-149, 1.9], [-36, 1.9]], { y: -9.8, z: 8.2, seg: 20 }), g.box(-54, -50, -12, -8, 3.4, { z: 13, r: 0.6 }), g.turn([[-1.6, 3], [-1.2, 5.8], [1.2, 6.2], [2, 5.4], [2, 1.6]], { seg: 40 }).rotate(0, 0, 0).move(-34, -11.4, 9.4)], M);

/* ---------- armação com ponte fina e escudos de recuo ---------- */
let a = shape([[-138.6, 11.6], [-150, 14.8], [-206, 14.8], [-213.6, 12.6], [-216.4, 6], [-216.4, -18], [-220, -26], [-218, -33.4], [-144, -33.4], [-139.4, -30], [-138.6, -20]]).round(1.8);
a = a.subtract(shape([[-144.6, 9.4], [-190.8, 9.4], [-190.8, -29.4], [-144.6, -29.4]]).round(0.9));
let am = g.plate(a, 15.4, { b: 1.4, seg: 3 }).union(g.turn([[-145, 9.9], [-138.4, 9.9]], { seg: 60 }), g.turn([[-140, 4.4], [-136.6, 4.4]], { y: Y, seg: 40 }));
am = am.union(g.turn([[-201, 14], [-198.4, 18], [-194, 20], [-190.8, 20.2]], { y: Y, seg: 84 }).intersect(g.box(-204, -189, Y - 19, Y + 10, 50)).subtract(g.box(-210, -180, Y - 14, Y + 12, 20, { z: 17.6 })));
am = am.subtract(g.turn([[-150, 6], [-134, 6]], { seg: 40 }), g.turn([[-160, 3.2], [-130, 3.2]], { y: Y, seg: 32 }), g.turn([[-145, 5.6], [-130, 5.6]], { y: -9.8, z: 8.2, seg: 30 }), g.box(-222, -197, -28, 9.6, 8), g.box(-185, -168, -40, -26, 7), g.turn([[-200, 1.5], [-186, 1.5]], { seg: 14 }), g.plate([[-1.4, 16], [0, 12.8], [1.4, 16]], 80, { b: 0 }).rotate(0, 90, 0).move(-176, 0, 0),
  g.both((s) => g.plate(shape([[-199, 11.4], [-212, 10.4], [-214, 1], [-213.4, -14], [-199, -20]]).round(3), 0.9, { b: 0, z: s * 7.8 })));
g.part('Armação', am.bevel({ width: 0.28, segments: 2, angle: 42 }), g.mark(g.mark(temp, 'FEITA NO BRASIL', -170, -31.4, -7.7, 22, { font: 'serif', fill: '#0c0b0a' }), 'FB-26-046', -170, -31.4, 7.7, 16, { font: 'serif', fill: '#0c0b0a' }));
g.part('Portinhola', [g.plate(shape([[-190.9, 2], [-198, 1], [-201.4, -5], [-201, -13], [-198, -20], [-190.9, -22.4]]).round(2.6), 6.4, { b: 2, seg: 4, z: 13.4 }).intersect(g.turn([[-203, 16], [-198.4, 18.6], [-194, 20.6], [-190.9, 20.8]], { y: Y, seg: 72 })), g.plate([[-196, -21], [-199.6, -20.4], [-200.4, -26], [-197.6, -27]], 4, { r: 0.8, b: 0.6, z: 12.4 }), g.pin(-195.4, -23.6, 2.4, 9).move(0, 0, 9.4)], temp);

/* ---------- tambor com seis câmaras, eixo e cartuchos ---------- */
const X0 = -189.4, X1 = -146.4, cam = (k, rr = R0, off = 0) => { const q = ((90 + (k + off) * (360 / N)) * Math.PI) / 180; return [Y + Math.sin(q) * rr, Math.cos(q) * rr]; };
let t = g.turn([[X0, 20], [X0 + 0.8, 20.8], [X1 - 5, 20.8], [X1 - 1.4, 19], [X1, 17.4]], { y: Y, seg: 108 });
t = t.subtract(...Array.from({ length: N }, (_, k) => { const [y, z] = cam(k); return g.turn([[X0 - 2, 6.65], [X0 + 1.5, 6.65], [X0 + 1.6, 6.2], [X0 + 33, 6.15], [X0 + 34.5, 5.85], [X1 + 3, 5.85]], { y, z, seg: 32 }); }), g.turn([[X0 - 2, 3.2], [X1 + 2, 3.2]], { y: Y, seg: 28 }),
  ...Array.from({ length: N }, (_, k) => { const [y, z] = cam(k, 22.2, 0.5); return g.turn([[X0 + 15, 0.2], [X0 + 16.4, 2.8], [X0 + 19, 4.2], [X0 + 22, 4.6], [X1 + 4, 4.8]], { y, z, seg: 28 }); }),
  ...Array.from({ length: N }, (_, k) => g.plate([[X0 + 5.4, 19.8], [X0 + 10.6, 19.8], [X0 + 10.6, 22.4], [X0 + 5.4, 22.4]], 3.4, { r: 0.7, b: 0 }).rotate((k + 0.3) * (360 / N), 0, 0).move(0, Y, 0)));
g.part('Tambor', t.bevel({ width: 0.25, segments: 2, angle: 40 }), M);
g.part('Eixo do tambor', [g.turn([[-192, 3], [-126, 3], [-125.6, 4.8], [-124.6, 5.2], [-119, 5.2], [-118, 4.4]], { y: Y, seg: 36 })], g.knurl(aco, -125, -118.6, 5.2, { y: Y }));
const cs = Array.from({ length: N }, (_, k) => { const [y, z] = cam(k); return g.cartridge('.45 LC', X0 - 0.3, y, z); });
g.part('Cartuchos', cs.map((c) => c.shell), g.brass()); g.part('Balas', cs.map((c) => c.bullet), g.steel('#73767a', 0.55));
g.part('Percussor da armação', g.turn([[-198, 3.4], [-190.7, 3.4]], { bore: 1.6, seg: 24 }), aco);

/* ---------- guarda-mato de latão escurecido, alça do punho e talas de nogueira ---------- */
g.part('Guarda-mato', [g.plate([[-143, -32.6], [-218, -32.6], [-221, -35], [-219, -37.6], [-196, -36.8], [-148, -35.6]], 11.6, { r: 1, b: 0.9 }), g.plate(shape([...smooth2([[-157, -34], [-158.4, -44], [-163.6, -53], [-172, -58.8], [-183, -61], [-194, -58.6], [-202.4, -51.6], [-206.4, -42], [-206.6, -34]], 6), ...smooth2([[-203, -34], [-202.6, -42], [-199, -49], [-192, -55], [-183, -57.4], [-174, -55.4], [-166.8, -50.4], [-162, -43], [-160.8, -34]], 6)]), 8.6, { b: 1.4, seg: 3 }).subtract(g.box(-200, -160, -40, -20, 5))], M);
const arado = shape([...smooth2([[-207.4, -33], [-214, -43], [-224.6, -61], [-237, -79.6], [-246, -95]], 5), ...smooth2([[-250, -101.4], [-257, -105.4], [-272, -106], [-281, -104], [-283.4, -98.6]], 5), ...smooth2([[-278, -90], [-265, -73], [-251, -52], [-240, -33], [-231, -17], [-224, -11], [-216.6, -13]], 6)]);
g.part('Alça do punho', g.plate(arado, 12.6, { b: 1.3, seg: 3 }).subtract(g.box(-226, -200, -30, 0, 8)), M);
g.part('Talas', g.both((s) => g.plate(arado.offset(-0.7).subtract(shape([[-190, -31.4], [-222.6, -31.4], [-216, -4], [-190, -4]])), 11.4, { b: 6.4, seg: 7, z: s * 12 })), g.furniture(undefined, 1));
// cão de esporão alto e curvo
g.part('Cão', g.plate(shape([[-203, -24], [-213, -26], [-217, -18], [-218, -6], [-219.6, 4], [-223, 12], [-229, 17.6], [-236, 20.6], [-239.6, 24], [-238, 27.6], [-231, 28.2], [-221, 24.6], [-212.6, 17.6], [-206.4, 9.6], [-201.4, 7.4], [-200.2, 2], [-201.4, -4], [-205, -12]]).round(1.1), 7.2, { b: 1.2, seg: 4 }), g.grip(temp, 'checker', [[-242, 31], [-224, 31], [-226, 19], [-242, 19]], { pitch: 1.15, depth: 0.5, border: false }));
g.part('Ponta do percussor', g.turn([[-203, 2.4], [-199.6, 1.4], [-197.4, 1]], { seg: 18 }), aco);
g.part('Gatilho', g.plate([...smooth2([[-176.6, -27], [-176.8, -35], [-178.6, -42], [-178.4, -47], [-175.6, -51.4], [-172.6, -53.4]], 5), [-173.6, -54.8], [-176.4, -54.6], ...smooth2([[-181, -51.6], [-183.6, -46], [-184.4, -38], [-184.4, -27]], 5)], 6, { r: 0.4, b: 1.3, seg: 3 }), aco);
g.part('Parafusos', [g.screw(-162, -29.4, 7.8, 2, 'slot', 20), g.screw(-181, -30.4, 7.8, 2, 'slot', 70), g.screw(-207, -21, 7.8, 2.5, 'slot', 110), g.screw(-162, -29.4, -7.8, 1.6, 'slot', 40), g.screw(-143, -14, -7.8, 2.4, 'slot', 0), g.both((s) => g.screw(-252, -78, s * 17, 2.6, 'slot', 40)), g.screw(-229, 0, 0, 0.1, 'slot', 0)].slice(0, 6), M);
g.revolver({
  n: N, simples: true, tambor: { x: -168, y: Y, n: ['Tambor'] }, cartuchos: ['Cartuchos', 'Balas'], extrator: { x: -90, y: -9.8, z: 8.2, n: ['Vareta do extrator'], curso: 44 }, portinhola: { x: -195.4, y: -23.6, z: 10, n: ['Portinhola'], abre: { rx: 100 } },
  cao: { x: -207, y: -21, n: ['Cão', 'Ponta do percussor'], rz: 46 }, gatilho: { x: -181, y: -30.4, n: ['Gatilho'], rz: -14 }, boca: [0, 0], mira: [-206, 14.6], mao: [-240, -60], kick: 2.3,
});
