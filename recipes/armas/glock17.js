// Glock 17 (4ª geração), 9×19 mm. 202 mm de comprimento, 139 mm de altura com o carregador, ferrolho de 186 × 25,5 mm. Milímetros, x = 0 na frente do ferrolho, y = 0 no eixo do cano.
const g = gun('Glock 17', { finish: 'Fosfatizado', stock: 'Preto', stockColor: '#1f2327', wear: 0.28 });
const preto = (w = g.wear) => mat({ color: '#3a3d41', rough: 0.46, metal: 0.6 })
  .glsl('float a=fbm(P*22.0,4), b=noise(P*2600.0); s.color*=1.0+0.08*a+0.06*b; s.rough=sat(s.rough+0.06*a+0.05*b); s.height+=0.000004*b;', {}, { label: 'Nitreto fosco' })
  .layer('cavitycolor', { color: '#060607', amount: 0.45 }).layer('edgewear', { color: '#a9adb1', amount: 0.03 + w * 0.5, metal: 1, rough: 0.32, scale: 7 })
  .layer('scratch', { amount: w * 0.3, scale: 5, depth: 0.1 }).layer('smudge', { amount: 0.2 + w * 0.3 }).name('Nitreto');
const M = preto(), poli = mat('plastic', { color: '#1f2327', rough: 0.56, grain: 0.7 }).layer('bump', { size: 0.0007, depth: 0.00002, oct: 2 }).layer('cavitycolor', { color: '#0a0a09', amount: 0.35 })
  .layer('scratch', { amount: 0.08, scale: 1.6, depth: 0.2 }).layer('dust', { color: '#6f7072', amount: 0.06 }).name('Polímero'), aco = g.steel('#74787b', 0.32), pt = mat({ color: '#f1f0ea', rough: 0.5 }).name('Branco');

/* ---------- ferrolho oco ---------- */
const sec = shape([[-12.75, -12.4], [12.75, -12.4], [12.75, 5.6], [9.9, 10.3], [-9.9, 10.3], [-12.75, 5.6]]).round(0.7);
let f = g.bar(sec, -186, 0, { b: 0.5 });
// frente: quinas quebradas embaixo e dos lados, como no original
f = f.subtract(g.both((s) => g.plate([[-7, 12], [3, 12], [3, 5]], 60, { b: 0 }).subtract(g.box(-20, 10, -30, 30, 0.1, { z: 60 }))).move(0, 0, 0).intersect(g.box(-1.2, 4, 9.6, 14, 40)));
f = f.subtract(
  // janela de ejeção: do lado direito até passar do meio do teto
  g.plate([[-99.4, -1.8], [-64, -1.8], [-64, 20], [-99.4, 20]], 22, { b: 0, z: 2.9 }), g.plate([[-99.4, -1.8], [-64, -1.8], [-64, 7], [-99.4, 7]], 8, { r: 1.2, b: 0, z: 13.6 }),
  // por dentro: túnel do cano, da mola e a barriga aberta por onde passa a armação
  g.turn([[-70, 8.4], [-14, 8.4], [-13, 7.25], [2, 7.25]], { seg: 56 }), g.box(-99.4, -62, -13, 10.6, 18.6), g.turn([[-70, 6.6], [-6, 6.6], [-5.6, 4.7], [2, 4.7]], { y: -9.4, seg: 40 }),
  g.box(-70, -8, -14, -6.4, 15.6), g.box(-190, -98, -14, -5.8, 17.4), g.box(-190, -60, -14, -9.4, 21.4),
  // estrias de puxar, dos dois lados
  g.both((s) => g.cuts(11, -178.4, -150.4, -9.6, 5.2, s * 12.75, { w: 1.35, d: 0.75 })),
  // alojamento do extrator e encaixe das miras
  g.box(-123.4, -99, -0.7, 5, 3, { z: 12.6 }));
g.part('Ferrolho', f.bevel({ width: 0.35, segments: 2, angle: 32 }), g.mark(g.mark(g.mark(g.mark(M, 'GLOCK', -45, 1, -12.75, 22, { font: 'sans' }), '17', -25.6, 1, -12.75, 5.6, { font: 'sans' }), 'Gen4  AUSTRIA  9x19', -92, 1, -12.75, 46, { font: 'sans' }), 'BXP 417', -44, -5.4, 12.75, 15));
g.part('Tampa traseira', [g.bar(shape([[-9.4, -11.6], [9.4, -11.6], [9.4, 4.4], [6.4, 7], [-6.4, 7], [-9.4, 4.4]]).round(1), -187.2, -184.6, { b: 0.5 }).subtract(g.box(-189, -186.6, -7, 1.6, 7, { r: 0.6 }))], poli);
g.part('Extrator', [g.plate([[-122.8, -0.3], [-101, -0.3], [-98.2, 0.5], [-98.2, 3.4], [-101, 4.5], [-122.8, 4.5]], 3, { r: 0.5, b: 0.35, z: 11.75 }), g.box(-121, -114, 1.2, 3, 1, { z: 13.2, r: 0.2 })], M);
g.part('Face do ferrolho', [g.box(-103, -99.2, -5.4, 9.4, 17).subtract(g.turn([[-101, 5.1], [-98, 5.1]], { seg: 40 }).move(0, 0, 0)), g.turn([[-101.4, 1.1], [-100.8, 1.1]], { seg: 20 })], aco);
g.part('Alça de mira', [g.plate([[-184.4, 9.8], [-184.4, 15.6], [-183.6, 16.4], [-180.6, 16.4], [-170.8, 12.4], [-170.8, 9.8]], 20.4, { r: 0.4, b: 1.2 }).subtract(g.box(-190, -165, 12.6, 20, 3.9)), g.pin(-176, 11.4, 0.9, 20.8)], poli);
g.part('Massa de mira', g.plate([[-20.8, 9.8], [-20.2, 15.6], [-19.6, 16.2], [-16.6, 16.2], [-13.4, 9.8]], 4.1, { r: 0.3, b: 0.35 }), poli);
g.part('Pontos de mira', [g.pin(0, 0, 1.25, 0.5).rotate(0, 90, 0).move(-20.7, 14.1, 0), g.strip([[-3.1, 3.2], [-3.1, -0.9], [3.1, -0.9], [3.1, 3.2]], 0.9, 0.5, { smooth: 0 }).rotate(0, 90, 0).move(-184.6, 13, 0)], pt);

/* ---------- cano, mola e guia ---------- */
let cano = g.barrel([[-68, 6.9], [-1, 6.9], [1.6, 6.9]], 9.01, { crown: 1.4 });
let bloco = g.plate([[-98.6, -6.6], [-66, -6.6], [-64.8, -5.2], [-64.8, 10.2], [-98.6, 10.2]], 17.2, { r: 0.4, b: 1.2, seg: 3 }).union(g.plate([[-98, -6], [-74, -6], [-78, -15.4], [-88, -15.4], [-94, -9]], 9, { r: 1, b: 0.5 }));
bloco = bloco.subtract(g.turn([[-100, 5], [-79.6, 4.95], [-78, 4.5], [-64, 4.5]], { seg: 40 }), g.plate([[-100, -8], [-94, -5], [-94, -3], [-100, -3]], 8, { b: 0 }));
g.part('Cano', [cano, bloco], g.mark(g.mark(aco, '9x19', -82, 1.6, 8.6, 12), 'BXP 417', -82, 6.2, 8.6, 13));
g.part('Guia da mola', [g.turn([[-74, 3.1], [-4.4, 3.1], [-4, 4.4], [-1.4, 4.4], [-1, 4]], { y: -9.4, seg: 36 }).subtract(g.turn([[-2.6, 2.2], [2, 2.2]], { y: -9.4, seg: 24 })), g.turn([[-76, 5.6], [-73.4, 5.6]], { y: -9.4, seg: 32 })], poli);
g.part('Mola recuperadora', [g.spring(-73, -5, -9.4, 5.1, 0.55, 19)], aco);

/* ---------- armação de polímero ---------- */
// corpo único esculpido: caixa de cima, punho, rabo de castor e guarda-mato com junções macias
const cx = (pts, w, r, q = 1.2) => sdf.extrude(shape(pts).round(q), w, r);
let A = cx([[-4.4, -12.2], [-4.4, -22], [-6.8, -25.8], [-52, -27.6], [-60, -31.6], [-70, -34.4], [-126, -34.4], [-150, -32], [-186.6, -20], [-187.4, -12.2]], 28.4, 3.2);
// punho: costas com corcova, frente com os apoios de dedo, sola quase reta
const costas = smooth2([[-184, -25], [-178, -34], [-176.4, -44], [-178.8, -54], [-184, -66], [-190, -79], [-195.6, -92], [-199.6, -105], [-201, -115.4]], 6);
const frente = smooth2([[-147.2, -117.2], [-145.6, -108], [-142.4, -98], [-138.2, -90.4], [-133.6, -86.4], [-134.6, -78], [-132, -69], [-127, -64.6], [-126.8, -57], [-123.6, -46], [-119.6, -36], [-118, -29]], 6);
const punho = cx([...costas, ...frente], 30, 8.4, 0.8);
A = A.add(punho, 3.4).add(cx([[-150, -9], [-186, -9], [-191.6, -13.4], [-193.4, -17.4], [-191.4, -21.4], [-183, -27.4], [-176, -36], [-150, -40]], 23, 4.6, 4.5), 3);
// guarda-mato quadrado na frente
const vao = shape([[-65.4, -34.6], [-67.6, -46], [-69, -54], [-73.4, -57], [-98, -55.6], [-109, -52.4], [-115.6, -45.6], [-117, -34.6]]).round(4.4);
A = A.add(cx([[-55, -26], [-58.4, -34], [-60.8, -46], [-61.6, -57], [-64.6, -61.2], [-72, -62.4], [-100, -61], [-113, -58.4], [-126, -58], [-126, -30]], 16.6, 3.4, 6), 2.6);
A = A.sub(sdf.extrude(vao, 60, 0), 1.4);
// apoio do polegar nos dois lados
for (const s of [1, -1]) A = A.sub(sdf.ellipsoid(19, 9.4, 4).rotate(0, 0, 12).move(-143, -38, s * 17.6), 1.6);
A = A.and(sdf.box(260, 140, 60, 0).move(-100, -82.3, 0), 0.3);
let a = A.mesh({ res: 0.75 });
// trilho de acessórios, encaixe da placa e a parte de dentro
a = a.subtract(g.box(-30.4, -25.4, -30, -23.6, 40), g.both((s) => g.plate([[-49, -16.6], [2, -16.6], [2, -20.4], [-49, -20.4]], 6, { r: 0.4, b: 0, z: s * 15.4 })),
  g.box(-190, -6, -16, -10, 18.4), g.box(-72, -7, -21, -10, 14.4), g.box(-113, -66, -37, -14, 11),
  // poço do carregador, no eixo do punho
  g.box(-17.4, 17.4, -140, 70, 23, { r: 2 }).rotate(0, 0, -21.4).move(-156.6, -60, 0));
// pontos por igual e um bojo leve nas laterais do punho (depois dos cortes, que juntam faces planas)
a = a.refine({ edge: 4 }).warp((v) => [v.x, v.y, v.z * (1 + 0.035 * Math.exp(-(((v.y + 82) / 34) ** 2)) * Math.max(0, 1 - ((v.x + 165) / 60) ** 2))]);
const lado = [[-174.4, -50], [-131, -50], [-133.4, -62], [-141, -84], [-150, -109], [-194.6, -109], [-187.4, -84], [-178.6, -62]];
g.part('Armação', a, g.grip(g.grip(g.mark(g.mark(poli, 'GLOCK', -163, -113, -14.6, 14, { font: 'sans' }), 'MADE IN AUSTRIA', -40, -22.3, 14.2, 15, { font: 'sans' }), 'checker', lado, { pitch: 2.5, depth: 0.5, angle: 45 }), 'bars', [[-203, -108], [-194.6, -108], [-179.6, -62], [-175.6, -47], [-181, -47]], { pitch: 2.5, depth: 0.45, border: false }));
g.part('Placa do número', g.box(-24, -8.6, -26.9, -25.2, 6.4, { r: 0.3 }).rotate(0, 0, 0), g.mark(aco, 'BXP417', -16, -26, 3.2, 10));
g.part('Pinos da armação', [g.pin(-91.4, -21.4, 2.1, 28.9), g.pin(-83.4, -17.6, 1.5, 28.9), g.pin(-163.4, -23.6, 1.5, 27.2)], poli);
// por dentro, à vista com o ferrolho aberto: trilhos, bloco de travamento, ejetor e a caixa do gatilho
g.part('Bloco de travamento', [g.box(-100, -72, -19, -12.2, 16.4, { r: 0.6 }).subtract(g.box(-96, -76, -30, 0, 9.6)), g.both((s) => g.box(-96, -86, -13, -10.6, 2, { z: s * 10 })), g.both((s) => g.box(-176, -166, -13, -10.6, 2, { z: s * 10 }))], aco);
g.part('Caixa do gatilho', [g.box(-184, -160, -24, -13.6, 17, { r: 0.8 }).subtract(g.box(-180, -150, -20, 0, 8.6))], poli);
g.part('Ejetor', g.plate([[-172, -16], [-172, -8.4], [-151, -7.2], [-150, -8.6], [-160, -13], [-162, -16]], 1.4, { b: 0.2, z: -7.2 }), aco);

/* ---------- comandos ---------- */
g.part('Trava de desmontagem', g.both((s) => g.plate([[-71.6, -15], [-66.4, -15], [-66.4, -20], [-71.6, -20]], 2.2, { r: 0.5, b: 0.4, z: s * 14 }).subtract(g.cuts(3, -70.4, -67.6, -19.6, -15.4, s * 15.1, { w: 0.5, d: 0.35 }))), M);
g.part('Retém do ferrolho', [g.plate([[-116.6, -14], [-111, -13.2], [-88, -14.4], [-88, -17], [-104, -18.2], [-110, -19.4], [-116.6, -18.8]], 1.7, { r: 0.7, b: 0.4, z: -14.9 }), g.plate([[-117, -13.6], [-109.6, -13.2], [-109.6, -15], [-117, -15.4]], 4, { r: 0.4, b: 0.4, z: -15.6 })], M);
g.part('Botão do carregador', [g.plate([[-129.6, -38.4], [-120.4, -36.4], [-122.4, -47], [-124.4, -50.4], [-131.4, -50.6]], 31.6, { r: 1.6, b: 0.9, seg: 3 }).subtract(g.box(-140, -110, -60, -30, 27.6, { z: 2 }))], g.grip(poli, 'checker', [[-131.6, -37], [-119, -35], [-122, -51], [-132, -51]], { pitch: 1.5, border: false, angle: 45 }));
g.part('Gatilho', g.plate([...smooth2([[-87.4, -19], [-86.2, -27], [-87.6, -33], [-88.9, -39], [-88.9, -44.6], [-87, -49.6], [-84.6, -53]], 5), [-85, -54.6], [-87.4, -55], ...smooth2([[-91, -52.4], [-94.6, -46.6], [-96.4, -40], [-96.6, -33], [-96, -27], [-95.4, -19]], 5)], 7.4, { r: 0.7, b: 1.3, seg: 3 }).subtract(g.box(-92.6, -80, -48.4, -35, 3)), poli);
g.part('Trava do gatilho', g.plate([...smooth2([[-86.4, -35.4], [-87.3, -39.6], [-87.3, -44], [-86, -47.8]], 5), [-88.4, -48.2], [-93, -46], [-93.4, -36]], 2.5, { r: 0.4, b: 0.6, seg: 3 }), poli);

/* ---------- carregador de 17 tiros ---------- */
const eixo = 21.4, sn = Math.sin(eixo * Math.PI / 180), cn = Math.cos(eixo * Math.PI / 180), T = (m) => m.rotate(0, 0, -eixo).move(-156.6, -60, 0);
let tubo = g.box(-16.6, 16.6, -60, 46, 21.6, { r: 1.6 }).union(g.both((s) => g.plate([[-16, 40], [9, 40], [6, 51.4], [-16, 51.4]], 3.2, { r: 1, b: 0.9, z: s * 7.2 })), g.box(-16.4, -13, 40, 51, 15, { r: 0.8 }));
tubo = tubo.subtract(g.box(-15, 15, 30, 60, 11.6));
g.part('Carregador', T(tubo.bevel({ width: 0.3, segments: 2, angle: 45 })), poli);
g.part('Base do carregador', T(g.plate([[-23.4, 1.4], [27.4, 1.4], [29.6, -1.4], [28, -5.8], [-22, -5.8], [-24.6, -2]], 30.6, { r: 1.2, b: 2, seg: 3 }).rotate(0, 0, eixo + 0.6).move(2.4, -59.6, 0)), g.mark(poli, 'GLOCK', -168, -119, -15.3, 11, { font: 'sans' }));
const bala = (x, y, z, giro = 0) => ['s', 'b'].map((k) => (k === 's' ? g.turn([[0, 4.6], [0.6, 4.96], [1.2, 4.96], [1.4, 4.4], [2.4, 4.4], [3, 4.95], [18.8, 4.84], [19.15, 4.7], [18.9, 4.5], [12, 4.4], [11.8, 0.01]], { seg: 32 }) : g.turn([[17, 4.51], [21.6, 4.51], [24.6, 4.1], [27.2, 3], [28.9, 1.6], [29.7, 0.01]], { seg: 32 })).rotate(0, 0, giro).move(x, y, z));
const [s1, b1] = bala(-14.6, 47.6, 0, eixo - 4), [s2, b2] = bala(-15, 39.6, 4.2, eixo - 6), [s3, b3] = bala(-15, 39.6, -4.2, eixo - 6);
g.part('Estojos no carregador', [s1, s2, s3].map(T), g.brass());
g.part('Balas no carregador', [b1, b2, b3].map(T), g.copper());
g.part('Cápsula', bala(-99, 0, 0)[0], g.brass());

/* ---------- partes móveis ---------- */
g.joint('eixo_carregador', -156.6, -60, 0, ['Carregador', 'Base do carregador', 'Estojos no carregador', 'Balas no carregador']);
g.joint('eixo_ferrolho', -100, 0, 0, ['Ferrolho', 'Tampa traseira', 'Extrator', 'Face do ferrolho', 'Alça de mira', 'Massa de mira', 'Pontos de mira']);
g.joint('eixo_cano', -4, 0, 0, ['Cano']);
g.joint('eixo_mola', -74, -9.4, 0, ['Guia da mola', 'Mola recuperadora']);
g.joint('eixo_trava_gatilho', -96, -35, 0, ['Trava do gatilho']);
g.joint('eixo_gatilho', -91.4, -21.4, 0, ['Gatilho', 'eixo_trava_gatilho']);
g.joint('eixo_retem', -126, -43, 0, ['Botão do carregador']);
g.joint('eixo_retem_ferrolho', -91.4, -17, 0, ['Retém do ferrolho']);
g.joint('eixo_trava_desmontagem', -69, -17.5, 0, ['Trava de desmontagem']);
g.joint('eixo_capsula', -89, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 1.6, 0);
g.socket('soquete_ejecao', -82, 6, 12);
g.socket('soquete_mira', -184, 16);
g.socket('soquete_trilho', -28, -27);
g.socket('soquete_mao_direita', -160, -70);
g.socket('soquete_mao_esquerda', -140, -75);
const sai = (d) => ({ x: -d * sn, y: -d * cn });
g.clips({
  mag: { joint: 'eixo_carregador', out: [sai(22), sai(90), { ...sai(170), rz: -8 }, { ...sai(330), rz: -30 }], seat: sai(5) },
  bolt: { joint: 'eixo_ferrolho', travel: 39, over: 3, lock: true, with: { eixo_cano: { x: -3.2, y: -0.6, rz: 1.7 } }, held: { eixo_retem_ferrolho: { rz: -5 } } },
  trigger: { joint: 'eixo_gatilho', pull: { rz: -16 } },
  latch: { joint: 'eixo_retem', press: { z: 1.8 } },
  shell: { joint: 'eixo_capsula', at: { x: -4, y: 4, z: 6 }, speed: [-0.6, 1.7, 2.2] },
  rate: 1100, kick: 1.5, tilt: { rx: -28, rz: 14 },
});
// desmontagem de campo: tira o carregador, esvazia a câmara, baixa a trava e o conjunto de cima sai pela frente
g.anim('Desmontar', { cues: [[0.2, 'carregador_solta'], [0.85, 'ferrolho_abre'], [1.1, 'ferrolho_fecha'], [4.1, 'ferrolho_fecha'], [4.7, 'carregador_encaixa']] }, {
  eixo_carregador: [[0, { x: 0, y: 0 }], [0.6, sai(190)], [4.2, sai(190)], [4.8, { x: 0, y: 0 }]],
  eixo_trava_desmontagem: [[1.5, { y: 0 }], [1.65, { y: -1.4 }], [3.9, { y: -1.4 }], [4, { y: 0 }]],
  eixo_capsula: [[0.8, { x: 0, y: 0, z: 0 }], [0.88, { x: -26, y: 1, z: 0 }], [0.95, { x: -32, y: 24, z: 26, rx: 60 }], [1.5, { x: -80, y: -380, z: 260, rx: 420 }], [4.15, { x: -80, y: -380, z: 260, rx: 420 }], [4.16, { x: 0, y: 0, z: 0, rx: 0 }]],
  eixo_ferrolho: [[0.75, { x: 0, y: 0 }], [0.95, { x: -39, y: 0 }], [1, { x: -39, y: 0 }], [1.1, { x: 0, y: 0 }], [1.6, { x: 0, y: 0 }], [1.7, { x: -4, y: 0 }], [2.4, { x: 206, y: 0 }], [2.7, { x: 206, y: 34 }], [3.2, { x: 206, y: 34 }], [3.4, { x: 206, y: 0 }], [3.9, { x: 0, y: 0 }]],
  eixo_cano: [[0.75, { x: 0, y: 0, rz: 0 }], [0.8, { x: -3.2, y: -0.6, rz: 1.7 }], [1.06, { x: -3.2, y: -0.6, rz: 1.7 }], [1.1, { x: 0, y: 0, rz: 0 }], [1.6, { x: 0, y: 0, rz: 0 }], [1.7, { x: -4, y: 0, rz: 0 }], [2.4, { x: 206, y: 0, rz: 0 }], [3.4, { x: 206, y: 0, rz: 0 }], [3.9, { x: 0, y: 0, rz: 0 }]],
  eixo_mola: [[1.6, { x: 0, y: 0 }], [1.7, { x: -4, y: 0 }], [2.4, { x: 206, y: 0 }], [2.7, { x: 206, y: -26 }], [3.2, { x: 206, y: -26 }], [3.4, { x: 206, y: 0 }], [3.9, { x: 0, y: 0 }]],
});
