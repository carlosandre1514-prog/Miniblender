// HK UMP45, .45 ACP. 690 mm com a coronha aberta e 450 mm dobrada, cano de 200 mm, 25 tiros. Milímetros, x = 0 na boca do cano, y = 0 no eixo do cano.
const g = gun('HK UMP45', { finish: 'Fosfatizado', stock: 'Preto', stockColor: '#1e2022', wear: 0.3 });
const M = g.metal(undefined, g.wear * 0.4), liso = g.metal('Anodizado', 0), aco = g.steel('#7d8184', 0.32);
const pol = mat('plastic', { color: '#202224', rough: 0.55, grain: 0.8 }).layer('bump', { size: 0.0008, depth: 0.00003, oct: 2 }).layer('cavitycolor', { color: '#0a0a09', amount: 0.35 }).layer('scratch', { amount: 0.08, scale: 1.6, depth: 0.2 }).layer('dust', { color: '#6f7072', amount: 0.06 }).name('Polímero');
const placa = (q, w, r = 2, k = 2) => sdf.extrude(shape(q).round(k), w, r), secao = (q, x0, x1, r = 2, k = 2) => sdf.extrude(shape(q).round(k), x1 - x0, r).rotate(0, 90, 0).move((x0 + x1) / 2, 0, 0);
const dois = (m, f) => m.sub(f(1), 1).sub(f(-1), 1);

/* ---------- cano com os três ressaltos ---------- */
g.part('Cano', [g.barrel([[-200, 11.4], [-176, 11.4], [-172, 9.6], [-33, 9.4], [-2.4, 9.4], [0, 8]], 11.43), ...[90, 210, 330].map((a) => g.box(-24, -14, 8, 12.4, 6.6, { r: 0.8 }).rotate(a, 0, 0))], M);

/* ---------- caixa de polímero com o alojamento do carregador ---------- */
const MX = -236, INC = 0.06; // centro e inclinação do carregador
const perfil = [[-40, -13], [-38.6, 14], [-46, 27], [-62, 36], [-430, 36], [-438, 28], [-439, -17], [-196, -17], [-190, -13]];
let cx = placa(perfil, 60, 2, 4).and(secao([[-18, -40], [18, -40], [18.6, -6], [18, 8], [15.4, 12], [15, 27], [10, 36.4], [-10, 36.4], [-15, 27], [-15.4, 12], [-18, 8], [-18.6, -6]], -470, -10, 0, 2), 1.6);
cx = cx.add(placa([[-206, -4], [-209.4, -58], [-213, -63], [-260, -66], [-265, -61], [-263, -4]], 33.4, 4.5, 3), 3.5).add(placa([[-207.4, -53], [-208.6, -61], [-213, -65], [-260, -68], [-266.6, -63], [-266, -54]], 36, 4, 2), 2);
// recortes exatos depois da escultura: as bordas saem retas
const furos = [g.turn([[-80, 12.9], [-20, 12.9]], { seg: 72 }), g.box(-426, -66, -14, 26, 25.6, { r: 2 }), g.plate([[-212.6, 0], [-216.4, -90], [-261, -90], [-257.6, 0]], 27, { b: 0 }),
  g.plate(shape([[-282, -3], [-282, 13], [-276, 19], [-214, 19], [-214, -3]]).round(1.8), 24, { b: 0, z: 20 }), g.box(-202, -60, 17.7, 25.1, 20, { z: -14, r: 1.6 }), g.box(-202, -190, 18, 31, 20, { z: -14, r: 1.6 }),
  g.both((s) => g.plate(shape([[-292, -13], [-292, 4], [-428, 4], [-428, -13]]).round(4), 6, { b: 0, z: 20 * s })), g.both((s) => g.plate(shape([[-216.6, -16], [-219, -49], [-256.6, -51.6], [-255, -16]]).round(5), 6, { b: 0, z: 18.7 * s })),
  ...[0, 1, 2, 3].map((i) => g.both((s) => g.box(-399.5 - i * 9, -396.5 - i * 9, 15.6, 28.4, 8, { z: 17.6 * s, r: 1.4 })))];
let mCx = g.hollow(pol, -426, -66, -13, 25.6, 12.4);
g.part('Caixa', g.sculpt(cx, 1.6).subtract(...furos).refine({ edge: 9 }).shade(38), mCx);
g.part('Gravação', [g.box(-364, -294, -11.6, 2.4, 1, { z: -16.54, r: 0.6 }), g.box(-352, -300, -10, 0.6, 1, { z: 16.54, r: 0.6 })], g.mark(g.mark(g.mark(pol, 'UMP  cal. .45 ACP', -329, -1.6, -17.04, 58, { font: 'sans', fill: '#c4c6c4', depth: 0.14 }), 'HECKLER & KOCH GMBH  MADE IN GERMANY', -329, -8.2, -17.04, 62, { font: 'sans', fill: '#a2a5a5', depth: 0.1 }), '162-004813', -326, -4.7, 17.04, 40, { font: 'mono', fill: '#c4c6c4', depth: 0.12 }).res(4));

/* ---------- guarda-mão: parte de baixo com furos para trilhos ---------- */
let gm = placa([[-41, -10], [-44, -26], [-52, -31], [-188, -31], [-196, -34], [-205, -40], [-205, -10]], 60, 2, 3).and(secao([[-19, 0], [-19, -24], [-14, -36], [14, -36], [19, -24], [19, 0]], -210, -30, 0, 4), 2.4);
const rasgos = [g.box(-203, -53, -25, 5, 28, { r: 2 }), ...[0, 1, 2, 3].flatMap((i) => { const x = -70 - i * 31; return [g.both((s) => g.plate(shape([[x - 10, -16], [x - 10, -22.4], [x + 10, -22.4], [x + 10, -16]]).round(3.1), 9, { b: 0, z: 19 * s })), g.box(x - 9, x + 9, -40, -20, 6.4, { r: 1 })]; })];
g.part('Guarda-mão', g.sculpt(gm, 1.6).subtract(...rasgos).refine({ edge: 9 }).shade(38), pol);
g.part('Buchas do guarda-mão', [...[-85.5, -116.5, -147.5].flatMap((x) => [1, -1].map((s) => g.turn([[0, 3], [0.7, 2.7]], { seg: 32, bore: 1.4 }).rotate(0, s > 0 ? -90 : 90, 0).move(x, -19.2, 18.4 * s)))], aco);

/* ---------- trilho de cima e miras ---------- */
g.part('Trilho superior', g.rail(-362, -138, 35.4, { side: 'up', base: 4 }), liso);
g.part('Parafusos do trilho', [-352, -147].map((x) => g.turn([[0, 3], [1, 3], [1.6, 2.4]], { seg: 32 }).subtract(g.box(0.8, 3, -0.4, 0.4, 9)).rotate(0, 0, 90).move(x, 44.2, 0)), aco);
let ma = placa([[-90, 30], [-74, 45], [-68, 48], [-52, 48], [-48, 44], [-46, 27]], 17, 3, 2.4).add(sdf.extrude(circle(12.6, 72), 15, 1.6).rotate(0, 90, 0).move(-60, 57, 0), 3).sub(sdf.extrude(circle(10.4, 72), 40, 0).rotate(0, 90, 0).move(-60, 57, 0), 0.7);
g.part('Base da massa', g.sculpt(ma, 1.2), pol);
g.part('Massa de mira', g.plate([[-63.6, 45], [-61.4, 57], [-59, 57], [-56, 45]], 2.2, { r: 0.4, b: 0.3 }), aco);
g.part('Base da alça', [g.plate([[-374, 34], [-377, 41], [-382, 43.6], [-414, 43.6], [-420, 41], [-425, 34]], 22, { r: 1.6, b: 1.6, seg: 3 }), g.both((s) => g.plate([[-384, 40], [-386, 51], [-389, 53.6], [-396, 53.6], [-399, 51], [-401, 40]], 3, { r: 1.6, b: 0.8, seg: 2, z: 9.4 * s }))], pol);
const disco = (r, y) => g.plate(shape([[-5.6, 0], [5.6, 0], [5.6, 12], [3, 15.6], [-3, 15.6], [-5.6, 12]]).round(1), 2.4, { b: 0.5 }).rotate(0, 90, 0).subtract(g.turn([[-6, r], [6, r]], { y, seg: 32 }));
g.part('Alça de mira', [disco(2.1, 9.6).move(-392, 47.4, 0), g.turn([[-7.8, 3.2], [7.8, 3.2]], { seg: 32 }).rotate(0, 90, 0).move(-392, 47.4, 0)], M);
g.part('Pino da alça', g.pin(-392, 47.4, 1.6, 22.4, { b: 0.4 }), aco);

/* ---------- ferrolho e alavanca de armar ---------- */
let fer = g.bar(shape([[-11.8, -10], [11.8, -10], [11.8, 20], [8, 23.6], [-8, 23.6], [-11.8, 20]]).round(1.4), -330, -201, { b: 0.8 }).subtract(g.turn([[-203.4, 6.2], [-198, 6.2]], { seg: 48 }), g.box(-268, -200, 4, 9.4, 5, { z: 11.8, r: 0.8 }), g.box(-322, -290, -2, 8, 4, { z: 11.8, r: 1.4 }));
g.part('Ferrolho', fer.bevel({ width: 0.3, segments: 1, angle: 50 }), g.steel('#8f9396', 0.27));
g.part('Extrator', g.plate([[-264, 4.6], [-264, 8.8], [-206, 8.8], [-201, 7.8], [-201, 5], [-204, 4.6]], 2.4, { r: 0.6, b: 0.4, z: 11.2 }), aco);
g.part('Haste da alavanca', [g.turn([[-196, 3.6], [-66, 3.6]], { y: 21.4, z: -7, seg: 32 }), g.box(-79, -67, 18.6, 24.2, 8.6, { z: -11, r: 1 })], aco);
g.part('Alavanca de armar', [g.turn([[0, 3.6], [1, 4.8], [7, 5], [20, 6.4], [25, 6.2], [27.4, 4.4], [27.8, 2]], { seg: 44 }).rotate(0, 90, 0).rotate(22, 0, 0).rotate(0, -14, 0).move(-73, 21.6, -14)], pol);

/* ---------- grupo do gatilho e punho ---------- */
const costas = smooth2([[-432, -30], [-418, -35], [-405, -42], [-399.6, -51], [-401, -64], [-407, -84], [-414, -104], [-421, -122]], 6), palma = smooth2([[-379, -129], [-376, -118], [-371, -104], [-366, -90], [-361, -76], [-354, -64], [-347.6, -52], [-345, -38]], 6);
let A = placa([[-270, -14], [-270, -27], [-275, -32.6], [-348, -34.6], [-424, -33], [-434, -27], [-436, -14]], 34, 3.4, 2)
  .add(placa([...costas, ...palma], 32, 9.4, 0.8), 4)
  .add(placa([[-271, -24], ...smooth2([[-273, -44], [-275, -60], [-279.4, -69.4], [-289, -74], [-312, -74], [-336, -72.6], [-352, -67.6], [-368, -62]], 7), [-368, -24]], 18, 4, 0.6), 3)
  .sub(placa(smooth2([[-281, -40], [-282.6, -50], [-285.4, -60], [-291, -66], [-300, -68], [-316, -67.8], [-332, -66.6], [-342, -62], [-347, -53], [-347.4, -43], [-342, -37.6], [-328, -36.2], [-300, -35.8], [-286, -36.2]], 7, true), 60, 0, 0.4), 1.8)
  .and(sdf.box(300, 113, 60, 0).move(-380, -70, 0), 3).sub(sdf.box(152, 40, 27, 0).move(-354, -8, 0), 0.3).sub(sdf.box(34, 20, 9.8, 0).move(-315, -32, 0), 0.5);
// apoio do polegar
A = dois(A, (s) => sdf.ellipsoid ? sdf.ellipsoid(22, 9, 3.6).move(-378, -45, 18 * s) : sdf.sphere(9).move(-378, -45, 24 * s));
const PS = [-372, -23.4], seg = (m, s) => [['S', 8, 1.9], ['1', -1, 1.2], ['2', -9.5, 1.7], ['F', -18, 1.6]].reduce((k, [t, gr, w]) => { const a = gr * Math.PI / 180; return g.mark(k, t, PS[0] + 25 * Math.cos(a), PS[1] + 25 * Math.sin(a), 17.06 * s, w, { font: 'sans', fill: t === 'S' ? '#ece9e0' : '#d8402f', depth: 0.6 }); }, m);
g.part('Punho', g.sculpt(A, 1.3), g.grip(pol, 'stipple', [[-398, -56], [-360, -62], [-376, -119], [-417, -119]], { pitch: 1.3, depth: 0.3, border: false }).res(1.6));
g.part('Marcas do seletor', g.both((s) => g.box(-351.4, -343.6, -33, -17.8, 1, { z: 16.56 * s, r: 0.6 })), seg(seg(pol, 1), -1).res(5));
g.part('Caixa do gatilho', g.box(-420, -286, -27, -12, 24, { r: 1 }).subtract(g.box(-410, -292, -22, 0, 20), g.box(-331, -299, -40, 0, 9)), aco);
const vsel = (m) => m.move(-PS[0], -PS[1], 0).rotate(0, 0, 8).move(PS[0], PS[1], 0);
g.part('Seletor', [cylinder(4.4, 37, { segments: 36, bevel: 0.4 }).rotate(90, 0, 0).move(PS[0], PS[1], 0), ...[1, -1].flatMap((s) => [cylinder(7, 3.4, { segments: 48, bevel: 0.8 }).rotate(90, 0, 0).move(PS[0], PS[1], s * 18.4), vsel(g.plate([[-374, -17.8], [-364, -18.2], [-354, -20.4], [-351.6, -22.6], [-354, -24.8], [-364, -27.6], [-374, -28.8]], 3.8, { r: 1.6, b: 1.2, seg: 3, z: s * 19.4 }))])], pol);
g.part('Gatilho', g.trigger(-311, -31, { h: 29, w: 9.2, curve: 7, d: 7.6 }), pol);
g.part('Pinos', [...[-280, -426].flatMap((x) => [g.pin(x, -21, 3.2, 35.2, { b: 0.6 }), ...[1, -1].map((s) => cylinder(4.8, 1.6, { segments: 40, bevel: 0.5 }).rotate(90, 0, 0).move(x, -21, s * 17.5))]), g.pin(-318, -25, 1.8, 34.6, { b: 0.3 })], aco);
g.part('Retém do carregador', [g.plate([[-267, -38], [-270.6, -38], [-272, -50], [-277, -66], [-276.6, -73], [-272.6, -75], [-268.6, -70], [-267.4, -56]], 16, { r: 1.4, b: 1.2, seg: 3 }), g.pin(-268.6, -41, 2, 20, { b: 0.4 })], g.grip(pol, 'bars', [[-280, -62], [-264, -62], [-264, -76], [-280, -76]], { pitch: 1.9, border: false }));
g.part('Retém do ferrolho', [g.plate([[-268, -3], [-268, -12], [-274, -14], [-288, -13], [-291, -9], [-288, -4], [-274, -1.4]], 3.4, { r: 1.6, b: 0.9, seg: 3, z: -19 }), g.pin(-272, -7.4, 1.8, 6, { b: 0.3 }).move(0, 0, -17)], g.grip(M, 'lines', [[-290, -4], [-281, -3], [-281, -13], [-290, -13]], { pitch: 1.6, depth: 0.4, border: false }));

/* ---------- carregador reto de 25 tiros, com as janelas translúcidas ---------- */
const c = g.mag({ x: MX - 1.4, y: -12, len: 221, d: 42.6, w: 25.4, lean: 3.4, r: 3.4, foot: [3, 3], steps: 6 });
const jan = (z, w, b) => { const [ax, ay] = c.at(70, -8), [bx, by] = c.at(206, -8); return g.plate(shape([[ax - w, ay], [ax + w, ay], [bx + w, by], [bx - w, by]]).round(w * 0.95), 1.6, { b, z }); };
g.part('Carregador', [c.body.subtract(g.both((s) => jan(12.9 * s, 4.4, 0))).bevel({ width: 0.3, segments: 1, angle: 50 }), c.foot], pol);
g.part('Janelas do carregador', g.both((s) => jan(12 * s, 4.6, 0.2)), mat({ color: '#15130f', rough: 0.14 }).phys({ clearcoat: 1, clearcoatRoughness: 0.05 }).glsl('float k=fract((P.y+0.07)*1000.0/11.9)-0.5; float b=smoothstep(0.42,0.18,abs(k)); s.color=mix(s.color,vec3(0.20,0.125,0.05)*(0.5+0.6*b),0.6*b);', {}, { label: 'Cartuchos atrás da janela' }).name('Janela fumê'));
const bal = { r: 6.05, len: 22.8, bullet: 5.72, tip: 9.4 }, r1 = g.round(-256, -9.6, -3.6, bal), r2 = g.round(-256.4, -19.4, 3.8, bal);
g.part('Estojos no carregador', [r1.shell, r2.shell], g.brass());
g.part('Balas no carregador', [r1.bullet, r2.bullet], g.copper());
g.part('Cápsula', g.round(-201.4, 0, 0, bal).shell, g.brass());

/* ---------- coronha vazada, dobra para a direita ---------- */
g.part('Placa da dobradiça', [g.bar(shape([[-17, -28], [17, -28], [17, 26], [11, 34], [-11, 34], [-17, 26]]).round(2), -447, -436, { b: 1.2 }), g.box(-452, -438, 8, 24, 11, { z: 14.6, r: 1.4 }), g.box(-452, -438, -22, -8, 11, { z: 14.6, r: 1.4 })], pol);
g.part('Eixo da dobradiça', g.turn([[-24, 3], [-23.4, 3.6], [25.4, 3.6], [26, 3]], { seg: 32 }).rotate(0, 0, 90).move(-450, 0, 18), aco);
let co = placa([[-450, 27], [-664, 25], [-672, 28], [-682, 28], [-682, -98], [-670, -98], [-656, -82], [-566, -40], [-480, -23], [-450, -21]], 19, 4.6, 4)
  .add(placa([[-660, 27], [-682, 29], [-682, -99], [-668, -99], [-664, -60]], 29, 5, 3), 5)
  .add(placa([[-478, 20], [-486, 31], [-498, 33.6], [-640, 32], [-652, 28], [-656, 18]], 25, 7, 4), 4)
  .add(sdf.box(14, 14, 16, 2).move(-452, 0.4, 14), 2)
  .sub(placa([[-476, 10], [-640, 8], [-652, 4], [-657, -8], [-657, -62], [-648, -64], [-562, -26], [-482, -9]], 60, 0, 6), 2);
g.part('Coronha', g.sculpt(co, 1.6), pol);
g.part('Botão da coronha', g.turn([[0, 5.4], [2.6, 5.4], [3.4, 4.6]], { seg: 40 }).rotate(0, 90, 0).move(-462, 4, -8.6), M);
g.part('Soleira', g.plate(smooth2([[-680, 0], [-680, -60], [-680, -94], [-681.4, -101], [-685, -102.6], [-688.6, -97], [-689.6, -60], [-690, -20], [-689.4, 24], [-686, 31], [-681.6, 30], [-680, 24]], 6, true), 32, { b: 3, seg: 4 }).subtract(...Array.from({ length: 13 }, (_, i) => g.box(-696, -687.6, -90 + i * 9, -87.6 + i * 9, 24, { r: 0.7 }))), g.rubber());

/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', MX, -30, 0, ['Carregador', 'Janelas do carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -201, 0, 0, ['Ferrolho', 'Extrator']);
g.joint('eixo_manopla', -73, 21.4, -7, ['Haste da alavanca', 'Alavanca de armar']);
g.joint('eixo_gatilho', -313, -25, 0, ['Gatilho']);
g.joint('eixo_seletor', PS[0], PS[1], 0, ['Seletor']);
g.joint('eixo_retem', -268.6, -41, 0, ['Retém do carregador']);
g.joint('eixo_retem_ferrolho', -272, -7.4, -17, ['Retém do ferrolho']);
g.joint('eixo_coronha', -450, 0, 18, ['Coronha', 'Botão da coronha', 'Soleira']);
g.joint('eixo_alca', -392, 47.4, 0, ['Alça de mira']);
g.joint('eixo_capsula', -201.4, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 0.6, 0);
g.socket('soquete_ejecao', -248, 8, 17);
g.socket('soquete_mira', -250, 45);
g.socket('soquete_lanterna', -116, -32);
g.socket('soquete_mao_direita', -390, -80);
g.socket('soquete_mao_esquerda', -120, -30);
g.clips({
  mag: { joint: 'eixo_carregador', out: [{ y: -30, x: -2 }, { y: -110, x: -6 }, { y: -240, x: -4, rz: 6 }, { y: -430, x: 14, rz: 16 }], seat: { y: -6 } },
  bolt: { joint: 'eixo_ferrolho', travel: 86, over: 3, lock: true, label: 'Puxar a alavanca de armar', hand: { eixo_manopla: { x: -89 } }, held: { eixo_retem_ferrolho: { rz: -9 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -14 } },
  latch: { joint: 'eixo_retem', press: { rz: 9 } },
  select: { joint: 'eixo_seletor', fire: { rz: -9 }, auto: { rz: -26 }, stops: [{ rz: -9 }, { rz: -17.5 }, { rz: -26 }] },
  shell: { joint: 'eixo_capsula', at: { x: -44, y: 6, z: 16 }, speed: [-0.4, 1.5, 3.1] },
  rate: 600, auto: true, kick: 0.6, tilt: { rx: 28, rz: 9 },
});
g.anim('Dobrar a coronha', { cues: [[0.1, 'clique'], [0.75, 'clique'], [2.1, 'clique']] }, { eixo_coronha: [[0, { ry: 0 }], [0.1, { ry: 2 }], [0.72, { ry: 180 }], [1.5, { ry: 180 }], [2.12, { ry: 0 }]] });
// prende a alavanca no entalhe, troca o carregador e solta com um tapa
const sai = (y, x, rz) => ({ y, x, rz });
g.anim('Recarga com tapa', { cues: [[0.35, 'ferrolho_abre'], [0.8, 'carregador_solta'], [1.95, 'carregador_encaixa'], [2.45, 'ferrolho_fecha']] }, {
  eixo_manopla: [[0, { x: 0, rx: 0 }], [0.3, { x: -121, rx: 0 }], [0.42, { x: -121, rx: 26 }], [2.4, { x: -121, rx: 26 }], [2.45, { x: -121, rx: 0 }], [2.54, { x: 0, rx: 0 }]],
  eixo_ferrolho: [[0, { x: 0 }], [0.3, { x: -86 }], [2.45, { x: -86 }], [2.54, { x: 0 }]],
  eixo_capsula: [[0.08, { x: 0, y: 0, z: 0 }], [0.18, { x: -44, y: 6, z: 16 }], [0.8, { x: -64, y: -380, z: 300, rx: 500 }], [2.5, { x: -64, y: -380, z: 300, rx: 500 }], [2.51, { x: 0, y: 0, z: 0, rx: 0 }]],
  eixo_carregador: [[0.75, sai(0, 0, 0)], [0.85, sai(-30, -2, 0)], [1.15, sai(-430, 14, 16)], [1.4, sai(-430, 14, 16)], [1.8, sai(-34, -2, 0)], [1.95, sai(0, 0, 0)]],
  eixo_retem: [[0.6, { rz: 0 }], [0.72, { rz: 9 }], [0.9, { rz: 9 }], [1, { rz: 0 }]],
});
g.anim('Rebater a alça de mira', {}, { eixo_alca: [[0, { rz: 0 }], [0.3, { rz: 88 }], [1, { rz: 88 }], [1.35, { rz: 0 }]] });
