// PPK, pistola compacta 7,65 mm de puro recuo, com o cano fixo e a mola em volta dele. 155 mm de comprimento, 100 mm de altura, cano de 83 mm, 7 tiros. Milímetros, x = 0 na frente do ferrolho, y = 0 no eixo do cano.
const g = gun('PPK', { finish: 'Oxidado', stock: 'Preto', stockColor: '#191919', wear: 0.36 });
const M = g.metal(), esc = g.steel('#55585c', 0.4), cx = (p, w, r, q = 1) => sdf.extrude(shape(p).round(q), w, r);

/* ---------- ferrolho estreito, de ombros caídos e a nervura fosca no topo ---------- */
const lado = [[10.7, -1], [10.4, 2.4], [9, 6], [6.6, 8.6], [3.4, 10.4]], sec = shape([[-10.7, -9.6], [10.7, -9.6], ...lado, ...lado.slice().reverse().map(([z, y]) => [-z, y])]);
g.pistolTop({
  sec, x0: -136, cal: '7.65x17', face: -86, look: g.mark(g.brand(g.soot(M, -64, 18, 0.3), -40, 0, -10.7, 52, { look: 'linha', model: 'PPK', cal: '7.65 mm', serial: 'FB-26-039' }), 'PPK', -30, 0, 10.7, 12, { font: 'serif' }),
  janela: { x: -58, y: -0.4, z: -5.4, teto: 5.6 }, cano: { r: 5.4, x: 2, crown: 0.9 }, bloco: { w: 13.4, top: 7.6, b: 1.2, redondo: 7.4, x: -58 }, pe: { p: [[-84, -4], [-58, -4], [-59, -17], [-82, -17]], w: 11 },
  mola: { y: 0, r: 6.9, x: -56.6, guia: false, meio: -36 }, dentro: { w: 15.4, y: -6.4, alto: 6.8, x: -10 },
  soma: [g.bar(shape([[-3, 9], [3, 9], [2.6, 11.4], [-2.6, 11.4]]), -128, -3, { b: 0.2 }).subtract(g.box(-87, -58, 0, 30, 30))],
  corta: [
    g.both((s) => g.cuts(12, -134, -114, -8.4, 5, s * 10.7, { w: 0.85, d: 0.65 })), g.both((s) => g.plate([[-9, -11], [2, -11], [2, -4.6], [-4, -6.6]], 6, { r: 0.5, b: 0, z: s * 12.4 })), g.box(-103, -85.6, 0.6, 3.8, 3, { z: 10.4, r: 0.3 }), g.turn([[-140, 3], [-133.6, 3]], { seg: 24 }),
    // estrias finas da nervura contra o reflexo
    g.cuts(44, -124, -90, -4, 4, 0, { w: 0.35, d: 0.3 }).rotate(-90, 0, 0).move(0, 11.4, 0)],
});
g.part('Extrator', g.plate([[-102.6, 0.9], [-86, 0.9], [-83.8, 1.4], [-83.8, 3], [-86, 3.5], [-102.6, 3.5]], 2.4, { r: 0.3, b: 0.3, z: 9.3 }), esc);
g.part('Indicador de cartucho', g.turn([[-138, 0.9], [-137.4, 1.1], [-133, 1.1]], { y: 8.4, seg: 16 }), esc);
g.part('Percussor', g.turn([[-136.4, 1.4], [-136, 1.7], [-128, 1.7]], { seg: 18 }), esc);
g.part('Alça de mira', g.plate([[-131.6, 9.4], [-121.4, 9.4], [-122, 11.8], [-128.6, 14], [-131, 14], [-131.2, 11.6]], 11.6, { r: 0.35, b: 0.7 }).subtract(g.box(-138, -116, 11.9, 20, 2.2)), M);
g.part('Massa de mira', g.plate([[-13.6, 10.2], [-3.6, 10.2], [-5.4, 12], [-8, 13.6], [-11, 13.8]], 2.2, { r: 0.4, b: 0.35 }), M);
g.part('Trava', [g.plate([[-94.6, 1.4], [-101, 2.6], [-110, 4.6], [-116.6, 3.4], [-118.4, -1.4], [-115.4, -6], [-109, -6.6], [-101, -4.4], [-95, -3]], 3, { r: 1.7, b: 0.9, z: -12.2 }), g.pin(-111.6, -1.2, 4.2, 6).move(0, 0, -8.4)], g.grip(M, 'lines', [[-104, 4], [-93, 4], [-93, -5], [-104, -5]], { pitch: 1.1, depth: 0.4, border: false, side: -1 }));
g.part('Ponto da trava', g.pin(-104, 7, 0.9, 0.6).move(0, 0, -8.6), mat({ color: '#c8231c', rough: 0.5 }).name('Vermelho'));

/* ---------- armação de aço ---------- */
let F = cx([[-2.6, -8], [-2.6, -14], [-4.4, -17.6], [-8, -19.4], [-46, -21.4], [-52, -24.6], [-88, -27], [-112, -29], ...smooth2([[-134, -30], [-142, -26], [-149, -20], [-154.6, -14.6], [-155, -11], [-151, -8.6], [-144, -8]], 4), [-140, -8]], 20, 1.6, 0.8);
F = F.add(cx([[-88, -16], [-90, -28], [-92.6, -40], ...smooth2([[-95, -48], [-99.6, -64], [-104, -82], [-106, -94]], 4), [-146, -94], ...smooth2([[-143.6, -82], [-139.4, -66], [-135.6, -50], [-134.2, -40], [-135.4, -30], [-139, -22]], 5), [-134, -14]], 20, 3.6, 0.8), 2);
F = F.sub(sdf.extrude(shape([[-55, -27.4], [-88, -27.4], [-90, -42], [-55, -42]]).round(2), 40, 0), 0.5);
let a = g.pistolFrame(F, { y: -9.75, poco: { x: -118.6, y: -58, lean: 14.4, d: 30.4, w: 12 }, canal: { x0: -56, x1: -6, w: 13.6, y: -13 }, caixa: { x0: -146, x1: -56, w: 11.4, y: -19 }, gatilho: { x0: -84, x1: -56, w: 7.4, y: -34 }, trilho: { x0: -132, x1: -16, z: 6.7, y: -7.2, w: 1.6 }, sola: -86.4,
  // assento do cano, que é fixo na armação
  soma: [g.box(-82, -59, -19, -10.4, 10.9)] });
g.part('Armação', a, g.mark(g.mark(M, 'FB-26-039', -30, -15.4, 10, 15), 'FEITA NO BRASIL', -30, -15.4, -10, 22, { font: 'sans' }));
// guarda-mato que baixa para desmontar
let G = cx([...smooth2([[-45.4, -20], [-46.6, -28], [-49.4, -36], [-53.6, -43], [-60, -47.6], [-69, -49.2], [-79, -48], [-88, -44.4], [-94, -40.4]], 5), [-93, -34.4], ...smooth2([[-86, -40], [-78, -43.4], [-69, -44.6], [-62, -43], [-57, -39.4], [-53.6, -33.4], [-51.4, -27], [-50.4, -21]], 5)], 9.4, 1.4, 0.6);
g.part('Guarda-mato', g.sculpt(G, 0.6), M);
// punho envolvente de baquelite com o quadro da marca
let T = sdf.extrude(shape([[-91.4, -31], ...smooth2([[-93, -40], [-97, -52], [-101.4, -68], [-104.6, -82]], 4), [-105.4, -88], [-147.6, -88], ...smooth2([[-147, -80], [-143, -64], [-139.6, -50], [-138, -40], [-138.4, -33]], 5), [-134, -30.6], [-112, -31]]).round(1), 25.6, 6.4).sub(sdf.extrude(shape([[-60, -20], [-88, -20], [-92.6, -40], [-99.6, -64], [-106.4, -96], [-146, -96], [-139.4, -66], [-134.4, -46], [-134.2, -36], [-137, -20]]), 20.1, 0));
g.part('Talas', g.sculpt(T, 0.65), g.brand(g.brand(g.grip(g.furniture(), 'checker', [[-133, -46], [-96, -46], [-104, -82], [-142, -82], [-137, -62]], { pitch: 1.15, depth: 0.42 }), -114, -38.6, 12.9, 14, { look: 'emblema' }), -114, -38.6, -12.9, 14, { look: 'emblema' }));
g.part('Parafuso', [g.both((s) => g.screw(-122, -64, s * 12.4, 2.9, 'slot', 60)), g.pin(-122, -64, 1.6, 24)], esc);
g.part('Botão do carregador', [g.turn([[-12.4, 3.4], [-11.6, 3.9], [0, 3.9]], { seg: 28 }).rotate(0, -90, 0).move(-91, -23.4, 0).rotate(0, 0, 0)], g.grip(M, 'checker', [[-96, -18], [-86, -18], [-86, -28], [-96, -28]], { pitch: 1, depth: 0.35, border: false }));
g.part('Pinos', [g.pin(-70, -21, 1.8, 20.3), g.pin(-129, -18, 2, 20.3), g.pin(-54, -17.4, 1.6, 20.3), g.pin(-92, -37.4, 1.5, 20.2)], esc);
g.part('Cão', g.plate([[-127, -21], [-131, -14], [-134.6, -9], [-136.8, -2], [-138.6, 3], [-142.6, 6], [-148, 6.4], [-151.6, 3.6], [-151, -0.6], [-146.6, -3.6], [-143.6, -8], [-141, -14], [-135, -21]], 6.4, { r: 1.4, b: 0.9 }).subtract(g.pin(-145.4, 1.6, 1.6, 20)), g.grip(M, 'lines', [[-154, 8], [-146.6, 8], [-147.6, -3], [-154, -3]], { pitch: 1, depth: 0.4, border: false, angle: 25 }));
g.part('Gatilho', g.plate([...smooth2([[-64.4, -18], [-65.4, -24], [-67.6, -30], [-68, -35], [-66, -39.6], [-63.4, -42]], 5), [-64.4, -43.4], [-66.8, -43], ...smooth2([[-70.6, -40], [-73.8, -34.6], [-75.4, -28], [-76, -22], [-75.8, -18]], 5)], 6, { r: 0.5, b: 1.2, seg: 3 }), M);

const P = g.pistolMag({ x: -118.6, y: -58, lean: 14.4, d: 29.6, w: 11.2, up: 46, down: 27.6, cal: '7.65x17', n: 7, bico: 2, look: g.metal('Oxidado'), furos: [[8, 0.5], [0, 0.5], [-8, 0.5], [-16, 0.5]], furo: 2, reta: true, base: [[-15, -28.8], [15, -28.8], [22.4, -28], [27, -29.6], [27.6, -32.6], [24, -34.4], [14, -33.6], [-15.4, -33.4], [-17, -31]], bw: 20, baseLook: g.furniture('Preto') });
g.pistolRig({
  fixo: true, ferrolho: ['Ferrolho', 'Face do ferrolho', 'Extrator', 'Indicador de cartucho', 'Percussor', 'Alça de mira', 'Massa de mira', 'Trava', 'Ponto da trava'], travel: 30, mag: P, frente: 160, mira: [-130, 13.6], mao: [-122, -58], ejecao: -72, kick: 1.3, boca: 2,
  gatilho: { n: ['Gatilho'], x: -70, y: -21, pull: { rz: -14 } }, cao: { n: ['Cão'], x: -129, y: -18, rz: 36 }, retem: { n: ['Botão do carregador'], x: -91, y: -23.4, press: { z: 1.6 } }, desmonta: { n: ['Guarda-mato'], x: -92, y: -37.4, fora: { rz: -13 } },
});
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Base do carregador': 0.1 });
