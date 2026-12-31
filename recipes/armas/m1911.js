// M1911A1, pistola .45 ACP de ação simples. 216 mm de comprimento, 137 mm de altura, cano de 127 mm, 7 tiros, ferrolho de 23,2 mm. Milímetros, x = 0 na frente do ferrolho, y = 0 no eixo do cano.
const g = gun('M1911', { finish: 'Fosfatizado', stock: 'Nogueira', stockColor: '#5f3820', wear: 0.42 });
const M = g.metal(), aco = g.steel('#878b8e', 0.28), esc = g.steel('#4b4e52', 0.4), cx = (p, w, r, q = 1) => sdf.extrude(shape(p).round(q), w, r);

/* ---------- ferrolho oco, de teto redondo ---------- */
const arco = (r, n = 30, y = 0) => Array.from({ length: n + 1 }, (_, i) => [r * Math.cos((i * Math.PI) / n), y + r * Math.sin((i * Math.PI) / n)]);
const sec = shape([[-11.6, -13.2], [11.6, -13.2], ...arco(11.6, 15)]);
const tunel = shape([[8.9, -8], [-8.9, -8], ...arco(8.9, 24, 13).map(([z, y]) => [-z, -y])]);
let f = g.bar(sec, -187.5, 0, { b: 0.5 }).union(g.bar(tunel, -46, 0, { b: 0.5 }));
f = f.subtract(
  // frente mais fina embaixo, com a rampa curva típica
  g.both((s) => g.plate([[-31, -14], [3, -14], [3, -7.6], [-25, -7.6]], 5.6, { r: 3, b: 0, z: s * 12.1 })),
  // janela de ejeção baixa do lado direito
  g.plate([[-127, -0.6], [-88, -0.6], [-88, 20], [-127, 20]], 16, { r: 1.2, b: 0, z: 9 }), g.plate([[-127, 5], [-88, 5], [-88, 20], [-127, 20]], 9, { b: 0, z: 0 }),
  // por dentro
  g.turn([[-92, 9.3], [-16, 9.3], [-15.9, 8.9], [2, 8.9]], { seg: 56 }), g.turn([[-50, 7.9], [2, 7.9]], { y: -13.2, seg: 44 }), g.box(-128, -66, -14, 5.6, 17.8), g.box(-128, -66, 0, 8.4, 15), g.box(-190, -126, -14, -5, 12.8), g.box(-190, -44, -14, -9.4, 19.4),
  // estrias verticais finas
  g.both((s) => g.cuts(19, -185, -158, -12.2, 5.4, s * 11.6, { w: 0.62, d: 0.5 })),
  // os dois entalhes do retém e o rasgo da trava, só na esquerda
  g.plate([[-118.4, -14], [-111, -14], [-111, -9.4], [-118.4, -9.4]], 3, { r: 1.2, b: 0, z: -11.8 }), g.plate([[-87.6, -14], [-79.6, -14], [-79.6, -10.4], [-87.6, -10.4]], 3, { r: 1.8, b: 0, z: -11.8 }), g.plate([[-172, -14], [-164.6, -14], [-164.6, -9.2], [-172, -9.2]], 3, { r: 0.9, b: 0, z: -11.8 }),
  // rabo de andorinha da alça
  g.plate([[-182.8, 9.8], [-173.2, 9.8], [-174.2, 13], [-181.8, 13]], 30, { b: 0 }), g.turn([[-190, 4.3], [-184.6, 4.3]], { y: 0, seg: 32 }));
g.part('Ferrolho', f.bevel({ width: 0.3, segments: 2, angle: 34 }), g.mark(g.mark(g.brand(g.soot(M, -108, 26, 0.35), -130, -4.6, -11.6, 52, { look: 'linha', model: 'M1911A1', cal: '.45 ACP', serial: 'FB-26-033' }), 'FB-26-033', -58, -4, 11.6, 19), 'M1911A1 U.S.', -58, 0.4, 11.6, 25, { font: 'sans' }));
g.part('Placa do percussor', [g.box(-187.9, -185, -7.4, 5.6, 8.4, { r: 0.7 }), g.turn([[-188.7, 1.3], [-188.5, 1.6], [-186, 1.6]], { seg: 20 })], esc);
g.part('Face do ferrolho', [g.box(-131, -127.2, -8.6, 8.8, 17.6), g.turn([[-128, 6.6], [-126.4, 6.6]], { bore: 6.1, seg: 40 }), g.turn([[-128, 1], [-126.9, 0.9]], { seg: 16 }), g.plate([[-131, -1.6], [-125.6, -1.6], [-124.6, 0], [-125.6, 1.6], [-131, 1.6]], 2, { r: 0.3, b: 0.3, z: 7 })], aco);
g.part('Alça de mira', g.plate([[-182.8, 9.6], [-173.2, 9.6], [-174.1, 12.6], [-177, 14.6], [-181, 15], [-181.8, 14.2]], 15, { r: 0.25, b: 0.6 }).subtract(g.pin(0, 0, 1.25, 30).rotate(0, 90, 0).move(-176, 13.4, 0), g.box(-190, -165, 13.4, 20, 2.5)), M);
g.part('Massa de mira', g.plate([[-23, 10.6], [-22, 13.4], [-19.6, 15], [-16, 15.2], [-12.6, 14], [-9.6, 10.6]], 2.4, { r: 0.6, b: 0.4 }), M);

/* ---------- cano, bucha, mola e guia ---------- */
let cano = g.barrel([[-90, 7.35], [-13, 7.35], [-12.6, 7.4], [0.4, 7.4], [1.2, 7.4]], 11.43, { crown: 1.2 }).union(g.turn([[-127, 8.8], [-84, 8.8], [-84, 7.6], [-81, 7.6], [-81, 8.8], [-77.6, 8.8], [-77.6, 7.6], [-74.6, 7.6], [-74.6, 8.8], [-71, 8.8], [-69, 7.35]], { seg: 56 }), g.box(-127, -88.2, 0, 8.2, 14.2, { r: 1.2 }),
  // pés do cano com o furo do elo
  g.plate([[-104, -6], [-90, -6], [-91, -12.6], [-95, -14.4], [-100, -14.4], [-104, -10]], 8.4, { r: 1.2, b: 0.5 }));
cano = cano.subtract(g.turn([[-128, 6.15], [-104.2, 6.05], [-103.8, 5.75], [-88, 5.7]], { seg: 44 }), g.box(-104.6, -90, -15, -9.6, 3.2));
g.part('Cano', cano, g.soot(g.mark(aco, '.45 ACP', -108, 4, 7.3, 13), 2, 12, 0.5));
g.part('Elo do cano', [g.plate([[-99.6, -9.2], [-94.6, -9.2], [-93.4, -14], [-94, -18.4], [-97, -20], [-100, -18.4], [-100.6, -14]], 2.8, { r: 1.6, b: 0.3 }), g.pin(-97, -11.6, 1.4, 8.6)], esc);
g.part('Bucha do cano', [g.turn([[-13, 8.8], [-0.4, 8.8], [-0.3, 9.7], [1, 9.7], [1.6, 9.1]], { bore: 7.45, seg: 56 }), g.plate([[-8.6, -3], [8.6, -3], [7.6, -8.4], [5.4, -13.6], [2, -15.8], [-2, -15.8], [-5.4, -13.6], [-7.6, -8.4]], 1.7, { r: 1.2, b: 0.4 }).rotate(0, 90, 0).move(0.6, 0, 0).subtract(g.turn([[-4, 7.45], [4, 7.45]], { seg: 40 }), g.turn([[-4, 5], [4, 5]], { y: -13.2, seg: 32 }))], M);
g.part('Tampão da mola', g.turn([[-22, 7.7], [-0.4, 7.7], [0.2, 7.2], [0.3, 5], [1.7, 4.9], [2.3, 4.2]], { y: -13.2, seg: 40 }).subtract(g.turn([[-24, 6.6], [-3, 6.6]], { y: -13.2, seg: 32 })), g.knurl(M, 0.4, 3, 5, { y: -13.2, pitch: 0.9 }));
g.part('Guia da mola', [g.turn([[-88, 3.4], [-52, 3.4], [-51, 2.6]], { y: -13.2, seg: 28 }), g.plate([[-90.4, -8.4], [-87.8, -8.4], [-87.8, -20], [-90.4, -20]], 13, { r: 0.8, b: 0.3 })], esc);
// em duas metades: a da frente entra na de trás quando o ferrolho recua
g.part('Mola recuperadora', g.spring(-87.6, -46, -13.2, 5.7, 0.55, 13), aco);
g.part('Mola da frente', g.spring(-46, -3.4, -13.2, 5.7, 0.55, 13), aco);

/* ---------- armação de aço ---------- */
// caixa, rabo, punho e guarda-mato num corpo só, com junções macias
let A = cx([[-29.4, -12.6], [-29.4, -20], [-32, -23.6], [-86, -24.4], [-118, -26], [-124, -30], [-150, -32], [-176, -32], [-190, -23.6], [-204.6, -18.8], [-206.6, -16.2], [-204, -13.4], [-188, -12.6]], 19, 1.5, 0.6);
const punho = cx([[-119, -20], [-122.4, -34], [-124.6, -46], [-128.6, -60], [-145.4, -118], [-148.6, -132], [-195, -132], [-192.4, -112], [-190, -94], [-184.4, -72], [-181, -58], [-180.4, -46], [-183, -34], [-188, -25], [-186, -20]], 19, 6, 1);
A = A.add(punho, 2.6).add(cx([...smooth2([[-73.4, -21], [-75.4, -31], [-80, -41.6], [-88.4, -49.6], [-99, -53], [-110, -52], [-119, -47.4], [-128, -40]], 6), [-128, -22]], 13.4, 2.6, 2), 2);
A = A.sub(sdf.extrude(shape(smooth2([[-79.4, -25.6], [-81.6, -33.6], [-87.4, -42], [-96, -46.8], [-105, -47.6], [-113, -45.4], [-119, -40.6], [-119.4, -31], [-114, -25.8]], 5, true)), 40, 0), 1.2);
// rebaixo do dedo atrás do gatilho, dos dois lados, e do polegar
for (const s of [1, -1]) A = A.sub(sdf.ellipsoid(8.6, 12.6, 3.4).rotate(0, 0, -20).move(-124, -37, s * 11), 1.4);
let a = g.sculpt(A, 0.7);
a = a.subtract(g.turn([[-54, 9.05], [-20, 9.05]], { y: -13.2, seg: 44 }), g.box(-90, -28, -14.2, -9, 24), g.box(-104, -44, -20.6, -10, 13.6), g.box(-128, -96, -22, -10, 13.6), g.box(-200, -168, -26, -10, 9.4),
  // poço do carregador no eixo do punho e a fenda das costas para a trava
  g.box(-18, 18, -150, 80, 14.6, { r: 1.6 }).rotate(0, 0, -16.6).move(-149.6, -64, 0), g.plate([[-168, -26], [-184, -20], [-206, -16.4], [-216, -14], [-216, -124], [-186, -124], [-170, -60]], 13.4, { b: 0 }),
  g.box(-210, -20, -13.35, 0, 40), g.box(-220, -120, -140, -122.6, 40)).union(g.both((s) => g.box(-186, -46, -16, -10, 2.4, { z: s * 8.1, r: 0.3 })));
g.part('Armação', a.bevel({ width: 0.25, segments: 2, angle: 40 }), g.mark(g.mark(M, 'PROPRIEDADE DO EXÉRCITO', -57, -19.2, 9.5, 46, { font: 'sans' }), 'Nº FB-26-033', -56, -19.2, -9.5, 26));
g.part('Ejetor', g.plate([[-150, -16], [-150, -8.8], [-133, -7.4], [-131, -8.6], [-138, -12.6], [-140, -16]], 2, { r: 0.4, b: 0.3, z: -5.4 }), esc);
// caixa da mola arqueada, com frisos e a argola do cordão
g.part('Caixa da mola', g.post([[-122.6, -193, -180, 13.2, 2.8], [-116, -196.6, -178, 13.2, 2.5], [-104, -198.6, -174, 13.2, 2.3], [-92, -197, -171, 13.2, 2.3], [-80, -192.4, -168, 13.2, 2.4], [-68.6, -187.4, -166, 13.2, 2.6]], { cap: [1.4, 0.6] }).subtract(g.box(-200, -186, -124, -118, 3.4)), g.grip(M, 'checker', [[-202, -73], [-180, -73], [-186, -116], [-202, -116]], { pitch: 1.5, depth: 0.4, border: false }));
g.part('Argola do cordão', g.wire([[-189, -119.4, 0], [-194.4, -121.4, 0], [-198.4, -126, 0], [-196.4, -131, 0], [-190.4, -131.6, 0], [-186.6, -127, 0], [-187, -121.4, 0]], 1.25), esc);
// talas de nogueira zequinadas, com o losango liso em volta de cada parafuso
const tala = [[-130.6, -43.6], [-132.6, -41], [-137, -40], [-160.6, -40], [-164.6, -41.4], [-167.2, -45], [-169.4, -52], [-186, -111.4], [-186.2, -114.8], [-184.6, -118], [-181, -119.4], [-149.4, -119.4], [-146.6, -118.4], [-145, -115.6], [-128.6, -58], [-128, -48]], p1 = [-146.6, -49.4], p2 = [-166.4, -109.6];
const losango = ([x, y]) => [[x + 2.6, y + 9.4], [x + 6.8, y - 1.4], [x - 2.6, y - 9.4], [x - 6.8, y + 1.4]];
g.part('Talas', g.both((s) => g.plate(tala, 6.4, { r: 1.6, b: 2.5, seg: 5, z: s * 12.4 }).subtract(...[p1, p2].map(([x, y]) => g.pin(x, y, 3.5, 6).move(0, 0, s * 17.6)))), g.grip(g.furniture(undefined, 1), 'checker', [[-133, -44.6], [-137.6, -43], [-161.4, -43], [-164.6, -46.4], [-183, -112.6], [-181, -116.2], [-150.6, -116.2], [-148, -113.6], [-131, -56.6]], { pitch: 1.25, depth: 0.45 }));
g.part('Losangos', g.both((s) => join([p1, p2].map((p) => g.plate(losango(p), 1.1, { r: 1, b: 0.4, z: s * 15.6 }).subtract(g.pin(...p, 3.5, 6).move(0, 0, s * 15.6))))), g.furniture(undefined, 1));
g.part('Parafusos', [1, -1].flatMap((s, i) => [g.screw(...p1, s * 15.2, 3.2, 'slot', 20 + i * 50), g.screw(...p2, s * 15.2, 3.2, 'slot', 75 - i * 40)]), esc);

/* ---------- comandos ---------- */
g.part('Trava do punho', g.sculpt(cx([[-171, -30], [-183, -24], [-196, -20.4], [-206, -18.6], [-212.6, -19.6], [-214.6, -22.6], [-211.4, -26.4], [-201, -31.4], [-194, -39.6], [-189.8, -49], [-188.4, -57], [-188.6, -68], [-176, -68], [-172, -52]], 13.2, 3, 1.2), 0.6), M);
let cao = g.plate([[-176.4, -23], [-185, -23], [-187.6, -16], [-188.4, -8.6], [-189, 0.4], [-191, 4.4], [-196, 7], [-203.4, 9.4], [-206.6, 8.6], [-206.4, 5], [-200, 0.4], [-196.6, -5], [-194.4, -13], [-192, -22]].map(([x, y]) => [x, y]), 6.4, { r: 1, b: 0.7 });
g.part('Cão', cao, g.grip(g.steel('#5b5f63', 0.36), 'lines', [[-207, 11], [-195.6, 11], [-195.6, 5], [-207, 5]], { pitch: 1, depth: 0.5, border: false, angle: 65 }));
g.part('Trava do polegar', [g.plate([[-183.6, -14.2], [-160.6, -14], [-160.2, -17.8], [-170, -18.4], [-173.6, -21], [-175.4, -26.6], [-181, -26.8], [-184, -22]], 2.2, { r: 1, b: 0.4, z: -10.7 }), g.plate([[-168.6, -13.8], [-157.4, -13.6], [-157.2, -17.6], [-166, -18]], 5, { r: 1.1, b: 0.7, z: -12.9 }), g.pin(-178.4, -21.6, 2.6, 21.2)], g.grip(M, 'lines', [[-170, -12], [-156, -12], [-156, -19], [-170, -19]], { pitch: 1, depth: 0.4, border: false, side: -1 }));
g.part('Retém do ferrolho', [g.plate([[-120, -14.6], [-112, -13.6], [-92, -14.6], [-83.6, -13.8], [-80.4, -17], [-82, -20.6], [-86, -21.4], [-96, -19.6], [-112, -19.8], [-120.4, -19]], 2.4, { r: 1.2, b: 0.5, z: -10.8 }), g.plate([[-125, -14.2], [-114.6, -13.6], [-114.4, -19.6], [-125, -19.8]], 4.4, { r: 1.2, b: 0.7, z: -12.7 }), g.box(-117.6, -112.4, -14.6, -11.2, 4, { z: -8.6, r: 0.3 }), g.turn([[-11.6, 3], [9.8, 3], [10.6, 2.2]], { seg: 28 }).rotate(0, -90, 0).move(-83.6, -17.4, 0)], g.grip(M, 'checker', [[-126, -13], [-114, -13], [-114, -20.6], [-126, -20.6]], { pitch: 1.1, depth: 0.35, border: false, side: -1 }));
g.part('Mola do retém', [g.turn([[-108, 1.6], [-126, 1.6]], { y: -22, z: -10, seg: 18 })], esc);
g.part('Botão do carregador', g.turn([[-10.6, 3.6], [-9.8, 4.1], [9.8, 4.1], [10.6, 3.4]], { seg: 32 }).rotate(0, -90, 0).move(-129.4, -42.6, 0), g.grip(M, 'checker', [[-134, -38], [-125, -38], [-125, -47], [-134, -47]], { pitch: 1, depth: 0.35, border: false }));
g.part('Pinos', [g.pin(-171, -24.6, 1.5, 19.8), g.pin(-176.6, -29.4, 1.6, 19.8), g.pin(-190.4, -116.4, 1.7, 13.8), g.pin(-114, -29.4, 1.3, 19.5)], esc);
g.part('Gatilho', g.plate([...smooth2([[-103.4, -26.4], [-105.6, -31], [-106.4, -35.6], [-105.4, -39.4], [-103, -42]], 5), [-104.4, -43.4], [-109, -42.8], [-113.4, -41], [-119, -40], [-124, -40], [-124, -26.4]], 6.6, { r: 0.6, b: 0.9, seg: 3 }), g.grip(M, 'bars', [[-109, -28], [-100, -28], [-100, -42], [-109, -42]], { pitch: 1.2, depth: 0.4, border: false }));

/* ---------- carregador de 7 tiros ---------- */
const P = g.pistolMag({ x: -149.6, y: -64, lean: 16.6, d: 33.6, w: 13.4, up: 49.4, down: 60, cal: '.45 ACP', n: 7, bico: 2, look: g.steel('#8b8f92', 0.32), furos: [[21, 0.42], [8.6, 0.42], [-3.8, 0.42], [-16.2, 0.42], [-28.6, 0.42]], furo: 2, reta: true, base: [[-19.6, -60.2], [19.4, -60.2], [19.4, -63], [-19.6, -63]], bw: 14.4, baseLook: esc });
const vivo = g.cartridge('.45 ACP', -126.8, 0, 0);
g.part('Cápsula', vivo.shell, g.brass());

/* ---------- partes móveis ---------- */
g.joint('eixo_ferrolho', -100, 0, 0, ['Ferrolho', 'Placa do percussor', 'Face do ferrolho', 'Alça de mira', 'Massa de mira', 'Bucha do cano', 'Tampão da mola']);
g.joint('eixo_cano', -4, 0, 0, ['Cano', 'Elo do cano']);
g.joint('eixo_mola', -88, -13.2, 0, ['Guia da mola', 'Mola recuperadora']);
g.joint('eixo_mola_frente', -46, -13.2, 0, ['Mola da frente']);
g.joint('eixo_cao', -184, -18, 0, ['Cão']);
g.joint('eixo_gatilho', -114, -35, 0, ['Gatilho']);
g.joint('eixo_retem', -129.4, -42.6, 0, ['Botão do carregador']);
g.joint('eixo_retem_ferrolho', -83.6, -17.4, 0, ['Retém do ferrolho']);
g.joint('eixo_trava', -178.4, -21.6, 0, ['Trava do polegar']);
g.joint('eixo_trava_punho', -178.4, -21.6, 0, ['Trava do punho']);
g.joint('eixo_capsula', -115, 0, 0, ['Cápsula']);
g.socket('soquete_boca', 1.6, 0);
g.socket('soquete_ejecao', -108, 6, 12);
g.socket('soquete_mira', -180, 14.6);
g.socket('soquete_mao_direita', -158, -74);
g.socket('soquete_mao_esquerda', -138, -78);
g.clips({
  mag: { joint: 'eixo_carregador', out: P.out, seat: P.seat },
  bolt: { joint: 'eixo_ferrolho', travel: 46, over: 2, lock: true, with: { eixo_cano: { x: -5, y: -1.6, rz: 1.4 }, eixo_cao: { rz: 14 }, eixo_mola_frente: { x: -42 } }, held: { eixo_retem_ferrolho: { rz: -5 } } },
  trigger: { joint: 'eixo_gatilho', pull: { x: -2.4 } },
  latch: { joint: 'eixo_retem', press: { z: 2 } },
  select: { joint: 'eixo_trava', fire: { rz: 0 }, stops: [{ rz: -16 }, { rz: 0 }] },
  shell: { joint: 'eixo_capsula', at: { x: -4, y: 4, z: 6 }, speed: [-0.5, 1.8, 2.1] },
  rate: 700, kick: 1.9, tilt: { rx: -28, rz: 14 },
});
g.takedown({ frente: 214, travel: 46, sai: P.sai(190), trava: { joint: 'eixo_retem_ferrolho', fora: { x: 0, y: 0, z: -46 } }, com: { x: -5, y: -1.6, rz: 1.4 }, mola: ['eixo_mola', 'eixo_mola_frente'] });
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ Losangos: 0.1 });
