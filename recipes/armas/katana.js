// Katana, espada japonesa curva de um fio com linha de têmpera, cabo trançado sobre couro de arraia e bainha laqueada. Lâmina de 710 mm, 1000 mm ao todo. Milímetros, x = 0 na guarda, ponta em +X, fio para baixo.
const g = gun('Katana', { finish: 'Oxidado', stock: 'Preto', wear: 0.2 });
const M = g.metal(), ouro = g.metal('Dourado', 0.15), RK = -3940, cord = mat('fabric', { color: '#15161a', color2: '#0c0d10', size: 0.0011, rough: 0.8 }).name('Fita trançada'), laca = mat({ color: '#0d0e11', rough: 0.09, metal: 0 }).name('Laca preta'), raia = mat({ color: '#d9d2bd', rough: 0.6 }).glsl('vec4 v=cells(P/0.0017); s.height+=0.00022*smoothstep(0.5,0.1,v.x); s.color*=0.72+0.28*smoothstep(0.55,0.2,v.x);').name('Couro de arraia');

/* ---------- lâmina curva, com aresta viva, canal e linha de têmpera ondulada ---------- */
const temper = g.steel('#8b9094', 0.16).glsl('float R=3.940, a=atan(P.x,R-P.y), y=R-length(vec2(P.x,R-P.y)), x=a*R; float base=-0.0155+0.0052*x/0.71, h=(y-base)*1000.0; float onda=7.4+1.5*sin(x*170.0)+1.1*sin(x*391.0+1.3)+0.7*sin(x*87.0+0.4)+0.9*fbm(vec3(x*60.0,0.0,2.0)); float claro=1.0-smoothstep(onda-1.1,onda+0.5,h); float nuvem=smoothstep(onda-1.0,onda,h)*(1.0-smoothstep(onda,onda+3.0,h)); s.color=mix(s.color*0.86,vec3(0.86,0.88,0.90),claro*0.62+nuvem*0.18); s.rough=sat(s.rough+0.16*claro-0.02);', undefined, 'Têmpera');
g.part('Lâmina', g.blade([[-6, 15, -15.4, 7, 0.68], [40, 14.8, -15.4, 6.9, 0.68], [360, 13, -13.6, 6, 0.68], [640, 11, -11.2, 5, 0.68], [676, 10.4, -10.6, 4.8, 0.68], [694, 9, -8.4, 4, 0.66], [705, 7.4, -3.4, 2.6, 0.62], [712, 5.6, 5, 0.5, 0.5]], { raio: RK, canal: { x0: 26, x1: 560, at: 0.8, h: 2.2, d: 1 }, steps: 12, fio: 0.12 }), temper);
g.part('Espiga', g.blade([[-214, 8, -8, 5, 0.5], [-8, 13, -13, 6.4, 0.5]], { steps: 2, fio: 3 }), g.brand(g.steel('#4a4038', 0.62), -60, 0, -3.1, 60, { look: 'linha', model: 'KATANA', serial: 'FB-26-084' }));

/* ---------- habaki, guarda redonda vazada e arruelas ---------- */
g.part('Colar da lâmina', g.body([[2.6, 17.4, -17.6, 11.4, 3, 3], [4, 17.8, -18, 11.8, 3, 3], [27, 16.6, -17, 10.2, 3, 3], [29, 16, -16.4, 9.4, 3, 3]], { linear: true, seg: 72 }), ouro);
const flor = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; return ellipse(6.4, 3.4, 2, 36).rotate((a * 180) / Math.PI).move(Math.cos(a) * 26.5, Math.sin(a) * 26.5); });
let ts = g.bar(flor.reduce((s, f) => s.subtract(f), circle(39.5, 128)), -4.6, 0.4, { b: 1.3, seg: 4 }).subtract(g.box(-10, 10, -14, 14, 6.6));
g.part('Guarda', [ts, g.turn([[-5.4, 38], [-4.6, 40.4], [0.4, 40.4], [1.2, 38]], { seg: 144, bore: 37 })], M);
g.part('Arruelas', [[0.6, 2.4], [-7, -4.8]].map(([a, b]) => g.bar(ellipse(13.4, 20.4, 2, 64), a, b, { b: 0.5 })), ouro);

/* ---------- cabo: núcleo de arraia, trança em losangos, colar, ponteira, enfeites ---------- */
const ca = 13.2, cb = 17.6;
g.part('Cabo', g.bar(ellipse(ca, cb, 2, 80), -262, -7, { b: 0.6 }), raia);
const VOLTA = 27, X0 = -22, X1 = -248;
const fita = (dir, fase, sobe) => { const n = Math.round((X0 - X1) / VOLTA * 40), L = []; for (let i = 0; i <= n; i++) { const t = i / n, x = X0 + (X1 - X0) * t, th = dir * ((X0 - x) / VOLTA) * Math.PI * 2 + fase, c = Math.cos(th), s = Math.sin(th); const nv = [0, s / cb, c / ca], nl = Math.hypot(...nv), N = [0, nv[1] / nl, nv[2] / nl]; const tv = [-VOLTA / (Math.PI * 2), dir * cb * c, -dir * ca * s], tl = Math.hypot(...tv), T = tv.map((v) => v / tl); const B = [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]]; const alto = 0.2 + sobe * 1.5 * Math.abs(c) ** 6, C = [x, s * cb, c * ca]; L.push([[-5.1, 0], [-4.4, 1.1], [-1.6, 1.7], [1.6, 1.7], [4.4, 1.1], [5.1, 0], [3, -0.6], [-3, -0.6]].reverse().map(([w, h]) => [0, 1, 2].map((k) => C[k] + B[k] * w + N[k] * (h + alto)))); } return loft(L, { linear: true, caps: 'flat' }).shade(50); };
g.part('Trança do cabo', [fita(1, 0, 0), fita(-1, 0, 1)], cord);
g.part('Colar do cabo', g.bar(ellipse(ca + 2.4, cb + 2.4, 2, 80), -24, -7.2, { b: 1 }), ouro);
g.part('Ponteira', [g.body([[-274, cb - 3, -cb + 3, 2 * ca - 5, 2.1, 2.1], [-271, cb + 1, -cb - 1, 2 * ca + 2, 2.1, 2.1], [-248, cb + 2.6, -cb - 2.6, 2 * ca + 5, 2.1, 2.1], [-246.6, cb + 2, -cb - 2, 2 * ca + 4, 2.1, 2.1]], { linear: true, seg: 80 }).subtract(g.box(-268, -258, -3, 3, 60))], ouro);
g.part('Nó do cabo', g.both((s) => join(g.turn([[-6, 2], [-4, 3.4], [4, 3.4], [6, 2]], { seg: 24 }).move(-254, 0, s * 17), g.wire([[-258, 0, s * 14], [-262, 3, s * 16], [-268, 0, s * 15]], 1.6))), cord);
g.part('Enfeites', g.both((s) => join(...Array.from({ length: 3 }, (_, i) => g.turn([[-7, 1], [-3, 2.4], [3, 2], [8, 0.6]], { seg: 20 }).rotate(0, 0, (i - 1) * 16).move(-88 - s * 40 + i * 5, (i - 1) * 3, s * 15.6)))), ouro);
g.part('Pino do cabo', g.pin(-58, 0, 2.6, 2 * ca + 1.4, { b: 0.4 }), mat('wood', { color: '#c79a55' }).name('Bambu'));

/* ---------- bainha laqueada, curva igual à lâmina ---------- */
const B = -70, curva = (m) => m.warp(({ x, y, z }) => { const [a, b] = g.onArc(x, y, RK); return [a, b + B, z]; });
const bx = (st) => curva(g.body(st, { steps: 14, seg: 80, cap: [0.6, 0.6] }));
g.part('Bainha', bx([[2, 20.4, -20.6, 28, 2.1, 2.1], [40, 20, -20.6, 27.6, 2.1, 2.1], [360, 18.4, -19, 25.6, 2.1, 2.1], [700, 16.6, -16, 22.4, 2.1, 2.1], [736, 16, -14.6, 21.4, 2.1, 2.1]]).subtract(g.box(-4, 34, B - 16, B + 15.6, 8)), laca);
g.part('Boca da bainha', bx([[-2, 21, -21.2, 29, 2.1, 2.1], [0, 21.6, -21.8, 30, 2.1, 2.1], [10, 21.4, -21.8, 29.8, 2.1, 2.1], [11, 20.4, -20.8, 28.6, 2.1, 2.1]]).subtract(g.box(-8, 34, B - 16, B + 15.6, 8)), ouro);
g.part('Ponteira da bainha', bx([[724, 16.8, -15.4, 23, 2.1, 2.1], [726, 17.2, -15.8, 24, 2.1, 2.1], [744, 16.6, -14.4, 23, 2.1, 2.1], [748, 13, -11, 17, 2.1, 2.1]]), ouro);
g.part('Passador do cordão', [g.plate(shape([[86, B + 6], [90, B + 11], [106, B + 11], [110, B + 6], [110, B - 5], [86, B - 5]]).round(3), 9, { b: 2, seg: 4, z: 16.6 }).subtract(g.turn([[80, 2.6], [120, 2.6]], { y: B + 4, z: 18, seg: 28 }))], M);
const laco = smooth2([[78, 2], [92, 4], [108, 4], [124, -2], [140, -26], [122, -44], [100, -40], [92, -22], [104, -8], [130, -18], [168, -48], [206, -60]], 8);
g.part('Cordão da bainha', [g.wire(laco.map(([x, y], i) => [x, B + y, 18 + 1.4 * Math.sin(i * 0.5)]), 2.4, { seg: 16 }), ...Array.from({ length: 4 }, (_, i) => curva(g.turn([[82 + i * 5.2, 20.2], [84.4 + i * 5.2, 22.4], [86.8 + i * 5.2, 20.2]], { seg: 72, bore: 12 }).scale([1, 1, 0.72])))], mat('fabric', { color: '#5c1418', color2: '#3d0c10', size: 0.0012 }).name('Cordão carmim'));

/* ---------- partes móveis: desmonta como a de verdade, pelo pino de bambu ---------- */
g.meleeRig({
  lamina: ['Lâmina', 'Espiga', 'Colar da lâmina'], punho: ['Cabo', 'Trança do cabo', 'Colar do cabo', 'Ponteira', 'Nó do cabo', 'Enfeites'], mao: [-56, 0], mao2: [-196, 0], ponta: g.onArc(712, 5.4, RK), jeito: 'espada',
  bainha: { n: ['Bainha', 'Boca da bainha', 'Ponteira da bainha', 'Passador do cordão', 'Cordão da bainha'], veste: { y: 70 }, curso: 760 },
  eixos: [['eixo_pino', -58, 0, 0, ['Pino do cabo']], ['eixo_guarda', -2, 0, 0, ['Guarda', 'Arruelas']]],
  desmonta: [['eixo_pino', { z: 60 }], ['eixo_punho', { x: -270 }], ['eixo_guarda', { x: -60 }]],
});
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Boca da bainha': 0.1 });
