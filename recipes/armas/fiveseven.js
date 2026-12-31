// Five-seveN, pistola 5,7×28 mm com o ferrolho coberto de polímero. 208 mm de comprimento, 137 mm de altura, cano de 122 mm, 20 tiros. Milímetros, x = 0 na frente do ferrolho, y = 0 no eixo do cano.
const g = gun('Five-seveN', { finish: 'Anodizado', stock: 'Preto', stockColor: '#1c1d1f', wear: 0.24 });
const P0 = g.polymer('#232527', 0.5), M = g.metal('Oxidado'), esc = g.steel('#55585c', 0.4), cx = (p, w, r, q = 1) => sdf.extrude(shape(p).round(q), w, r), pt = mat({ color: '#e9ebe2', rough: 0.5 }).name('Branco');

/* ---------- ferrolho: capa de polímero sobre o miolo de aço ---------- */
const sec = shape([[-14.2, -13], [14.2, -13], [14.4, -3], ...smooth2([[14.2, 0], [13.2, 5], [11.2, 9.4], [8.2, 12.2]], 5), ...smooth2([[-8.2, 12.2], [-11.2, 9.4], [-13.2, 5], [-14.2, 0]], 5), [-14.4, -3]]);
g.pistolTop({
  sec, x0: -185, cal: '5.7x28', face: -111, look: g.mark(g.brand(P0, -58, -4.4, -14.3, 66, { look: 'linha', model: 'FIVE-SEVEN', cal: '5.7x28', serial: 'FB-26-038', fill: '#8d9296' }), '5.7x28', -40, -4.4, 14.3, 15, { font: 'sans' }),
  janela: { x: -67, y: 0, z: -6.4, teto: 6.8, r: 1 }, cano: { r: 6.4, x: 1 }, bloco: { w: 17, top: 11, base: -5, b: 1 }, pe: { p: [[-104, -4], [-72, -4], [-74, -12], [-80, -15.4], [-92, -15.4], [-99, -9]], w: 9 },
  mola: { y: -9.2, r: 4.7, x: -78, look: g.furniture('Preto') }, dentro: { w: 23.6, y: -9.2, alto: 9, x: -9 },
  corta: [
    g.both((s) => g.cuts(7, -181, -157, -11.6, 4.4, s * 14.4, { w: 1.9, d: 1, lean: -14 })), g.both((s) => g.plate([[-150, -8.6], [-20, -8.6], [-12, -10.6], [-150, -10.6]], 1.2, { r: 0.8, b: 0, z: s * 14.6 })),
    g.plate([[-8, -15], [2, -15], [2, -5]], 60, { b: 0 }), g.plate([[-6, 16], [2, 16], [2, 7]], 60, { b: 0 }), g.box(-131, -110.4, 0.8, 5.4, 3, { z: 14, r: 0.4 }), g.turn([[-190, 4.2], [-182.6, 4.2]], { seg: 32 }), g.plate([[-183, 11.4], [-159, 11.4], [-160, 15], [-182, 15]], 19, { b: 0 }), g.plate([[-26, 11.4], [-9, 11.4], [-10, 15], [-25, 15]], 6, { b: 0 })],
});
g.part('Extrator', g.plate([[-130.4, 1.2], [-111, 1.2], [-108.4, 1.8], [-108.4, 4.2], [-111, 5], [-130.4, 5]], 2.8, { r: 0.4, b: 0.35, z: 12.8 }), esc);
g.part('Tampa de trás', [g.box(-185.4, -181.6, -4.8, 5.6, 9.4, { r: 1 }), g.turn([[-186, 1.4], [-185.6, 1.7], [-182, 1.7]], { seg: 20 })], esc);
// alça regulável de duas direções e a massa alta
g.part('Alça de mira', [g.plate([[-182.6, 11.2], [-159.4, 11.2], [-160.6, 14], [-172, 16], [-181.6, 16]], 17.6, { r: 0.4, b: 0.7 }), g.plate([[-182.8, 14], [-178.8, 14], [-179.2, 21.4], [-182.6, 21.4]], 18.6, { r: 0.4, b: 0.4 }).subtract(g.box(-190, -170, 17.4, 24, 3.3))], g.furniture('Preto'));
g.part('Parafusos da alça', [g.screw(-169, 0, 0, 1.7, 'slot', 20).rotate(-90, 0, 0).move(0, 15.6, 0), g.screw(-176, 16, 0, 1.4, 'slot', 60).move(0, -0.4, 9)], esc);
g.part('Massa de mira', g.plate([[-25.6, 11.2], [-9.4, 11.2], [-10.6, 14], [-14, 20], [-19, 20.4], [-21, 18]], 3.6, { r: 0.4, b: 0.4 }), g.furniture('Preto'));
g.part('Pontos de mira', [g.pin(0, 0, 1.15, 0.5).rotate(0, 90, 0).move(-19.9, 18.6, 0), ...[-5.4, 5.4].map((z) => g.pin(0, 0, 1.15, 0.5).rotate(0, 90, 0).move(-182.7, 19, z))], pt);

/* ---------- armação de polímero ---------- */
let F = cx([[-5, -12], [-5, -22], [-9, -28.4], [-14, -30], [-58, -31.6], [-64, -34.6], [-124, -37], [-150, -40], ...smooth2([[-180, -40], [-190, -35], [-197, -28.6], [-203, -22], [-204.4, -17.4], [-201, -14], [-192, -12.4]], 4), [-188, -12]], 29, 3, 1);
F = F.add(cx([[-126, -22], [-129, -38], [-131.6, -52], [-136, -66], ...smooth2([[-138, -72], [-143.6, -88], [-148.4, -108], [-152, -128]], 4), [-207, -128], ...smooth2([[-204.4, -116], [-199.6, -92], [-194.4, -70], [-190.6, -54], [-191, -42], [-196, -30]], 5), [-190, -18]], 30, 8, 1), 3);
F = F.add(cx([...smooth2([[-56, -28], [-61, -40], [-63.4, -50], [-61.4, -58]], 5), [-62.4, -62], [-67, -64.4], [-96, -64], [-112, -62], [-124, -58.6], [-135, -56], [-135, -32]], 16.4, 3.4, 2), 2.4);
F = F.sub(sdf.extrude(shape([[-65.4, -36.4], [-69, -47], [-69.6, -55], [-73, -58.4], [-96, -58], [-109, -55.6], [-118, -51], [-123, -44.4], [-123, -38.4]]).round(4), 50, 0), 1.2);
for (const s of [1, -1]) F = F.sub(sdf.ellipsoid(12, 12, 3).rotate(0, 0, -14).move(-137, -43, s * 16.6), 1.8);
let a = g.pistolFrame(F, { y: -13.15, poco: { x: -163.4, y: -66, lean: 15.6, d: 46.6, w: 23.6 }, canal: { x0: -106, x1: -8, w: 14.6, y: -19.4 }, caixa: { x0: -196, x1: -90, w: 18.6, y: -28 }, gatilho: { x0: -120, x1: -90, w: 9, y: -42 }, trilho: { x0: -180, x1: -24, z: 10.6, y: -10 }, sola: -115.4, bevel: 0.2,
  corta: [g.both((s) => g.plate([[-54, -20], [-1, -20], [-1, -24.4], [-54, -24.4]], 5, { r: 0.5, b: 0, z: s * 15.2 })), ...[-25, -35, -45].map((x) => g.box(x, x + 5, -36, -27.4, 40, { r: 0.4 }))] });
g.part('Armação', a, g.grip(g.grip(g.mark(P0, 'FEITA NO BRASIL', -32, -26, -14.6, 24, { font: 'sans' }), 'checker', [[-186, -52], [-139, -52], [-142, -66], [-156, -110], [-199, -110], [-194, -86], [-188, -62]], { pitch: 2.1, depth: 0.5 }), 'bars', [[-72, -46], [-58, -46], [-58, -62], [-72, -62]], { pitch: 2, depth: 0.45, border: false }));
g.part('Placa do número', g.box(-58, -42, -32.4, -30.6, 9, { r: 0.3 }), g.mark(esc, '26-038', -50, -31.4, 4.5, 11));
g.part('Pinos', [g.pin(-105.4, -30, 2.1, 29.2), g.pin(-186, -28, 2, 29), g.pin(-140, -30, 2, 29.4)], esc);
g.part('Trava', g.both((s) => join([g.plate([[-96, -17.6], [-104, -16.4], [-113, -16.6], [-118, -19], [-117, -23.4], [-110, -24.6], [-99, -22]], 3, { r: 1.8, b: 0.9, z: s * 15.6 }), g.pin(-113, -20.4, 3, 4).move(0, 0, s * 13.6)])), g.grip(g.furniture('Preto'), 'lines', [[-108, -15], [-94, -15], [-94, -25], [-108, -25]], { pitch: 1.3, depth: 0.45, border: false }));
g.part('Pontos da trava', g.both((s) => g.pin(-122, -20.4, 1.1, 0.6).move(0, 0, s * 14.5)), mat({ color: '#c8231c', rough: 0.5 }).name('Vermelho'));
g.part('Retém do ferrolho', [g.plate([[-154, -15], [-136, -14.6], [-126, -15.2], [-125, -18.4], [-137, -19.2], [-154, -20]], 2.6, { r: 1.4, b: 0.7, z: -15.6 }), g.box(-153, -148, -17, -10.8, 3, { z: -12.6, r: 0.3 })], g.grip(g.furniture('Preto'), 'lines', [[-155, -13], [-142, -13], [-142, -21], [-155, -21]], { pitch: 1.3, depth: 0.45, border: false, side: -1 }));
g.part('Alavanca de desmontagem', [g.plate([[-90, -15.2], [-76, -15.2], [-74.4, -17.4], [-76, -20.6], [-81, -22], [-90, -21]], 2.6, { r: 1.5, b: 0.7, z: -15.4 }), g.pin(-83, -18.2, 2.8, 28.6)], g.grip(g.furniture('Preto'), 'lines', [[-84, -14], [-73, -14], [-73, -22], [-84, -22]], { pitch: 1.2, depth: 0.4, border: false, side: -1 }));
g.part('Botão do carregador', [g.plate([[-128.6, -45], [-138, -44], [-141, -47], [-140, -52], [-132, -53], [-129, -50]], 3.4, { r: 1.6, b: 1, z: -15.2 }), g.pin(-134.6, -48.4, 3, 26)], g.grip(g.furniture('Preto'), 'lines', [[-143, -42], [-127, -42], [-127, -55], [-143, -55]], { pitch: 1.4, depth: 0.45, border: false, side: -1 }));
g.part('Gatilho', g.plate([...smooth2([[-99, -26], [-100, -34], [-102.4, -41], [-102.8, -47], [-100.4, -52.4], [-97.6, -55.4]], 5), [-98.8, -57], [-101.4, -56.6], ...smooth2([[-106, -53], [-109.6, -46.6], [-111.2, -39], [-112, -32], [-111.8, -26]], 5)], 7.8, { r: 0.6, b: 1.6, seg: 3 }), g.furniture('Preto'));

const P = g.pistolMag({ x: -163.4, y: -66, lean: 15.6, d: 45.8, w: 22.8, up: 49.4, down: 49.4, cal: '5.7x28', duplo: true, wt: 12.4, n: 12, bico: 2, look: g.polymer('#2a2c2e', 0.45), furos: [[4, 0.16], [-8, 0.16], [-20, 0.16], [-32, 0.16]], furo: 1.6, frisos: [0.4, 0.6], reta: true, base: [[-28.4, -50], [27.6, -50], [30.4, -52], [29, -56], [-27, -56.4], [-29.8, -53.6]], bw: 30, baseLook: g.furniture('Preto') });
g.pistolRig({
  ferrolho: ['Ferrolho', 'Face do ferrolho', 'Extrator', 'Tampa de trás', 'Alça de mira', 'Parafusos da alça', 'Massa de mira', 'Pontos de mira'], travel: 47, mag: P, frente: 212, mira: [-181, 21], mao: [-170, -78], ejecao: -88, kick: 1.1, trilho: [-28, -31],
  gatilho: { n: ['Gatilho'], x: -105.4, y: -30, pull: { rz: -13 } }, retem: { n: ['Botão do carregador'], x: -134.6, y: -48.4, press: { z: 1.6 } },
  retemFerrolho: { n: ['Retém do ferrolho'], x: -128, y: -17, rz: -6 }, trava: { n: ['Trava'], x: -113, y: -20.4, stops: [{ rz: 0 }, { rz: 20 }], fire: { rz: 0 } }, desmonta: { n: ['Alavanca de desmontagem'], x: -83, y: -18.2, fora: { x: -6 } },
});
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Base do carregador': 0.1 });
