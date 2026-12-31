// Arco recurvo de madeira laminada com punho entalhado, corda encerada e flecha de penas. 1600 mm de ponta a ponta. Milímetros, y = 0 no meio do punho, +X para o alvo, corda em x = -180.
const g = gun('Arco Recurvo', { finish: 'Oxidado', stock: 'Nogueira', wear: 0.25 });
const W = g.furniture('Nogueira', 1), claro = mat('wood', { color: '#d2a86a', axis: 1 }).name('Bordo'), preto = mat({ color: '#111315', rough: 0.22 }).name('Fibra preta'), couro = mat('worn_leather', { color: '#3f2415' }).name('Couro do punho'), fio = mat('fabric', { color: '#e6dcc0', color2: '#c9bb95', size: 0.0009 }).name('Corda encerada'), enrola = mat('fabric', { color: '#8c1d1d', size: 0.0007 }).name('Linha vermelha');

/* ---------- punho entalhado com janela de tiro e prateleira ---------- */
const corpoP = smooth2([[14, 330], [30, 270], [40, 190], [40, 110], [28, 48], [18, 22], [14, -8], [20, -50], [36, -110], [38, -190], [28, -270], [14, -330], [-6, -330], [-14, -270], [-12, -190], [-12, -120], [-20, -78], [-30, -48], [-22, -10], [-26, 18], [-34, 30], [-28, 44], [-8, 60], [-6, 110], [-8, 190], [-14, 270], [-6, 330]], 7, true);
const janela = (m) => m.subtract(g.box(-60, 70, 31, 128, 40, { z: 16, r: 9 }), g.plate(shape([[-60, 126], [70, 126], [70, 176], [-60, 176]]), 40, { b: 0 }).rotate(-14, 0, 0).move(0, 0, 52));
const camada = (w, z, d = 0) => janela(g.plate(shape(corpoP).offset(d), w, { b: d ? 0.2 : 4.4, seg: 5, z }));
g.part('Punho do arco', camada(42, 0), g.brand(W, 14, -196, -21.1, 34, { look: 'placa', model: 'RECURVO', serial: 'FB-26-086' }));
g.part('Filetes claros', [camada(2, -9, 0.25), camada(2, -13, 0.2), g.plate(shape(corpoP).offset(0.25), 2, { b: 0.2, z: 9 }).subtract(g.box(-60, 80, 31, 178, 60))], claro);
g.part('Couro do punho', g.post([[-62, -30.5, 21, 38, 2.7], [-40, -30, 18.6, 38, 2.6], [-10, -24.6, 15.6, 37, 2.5], [14, -27, 17, 38, 2.6]], { cap: [0.6, 0.6], steps: 6, seg: 72 }), g.grip(couro, 'lines', [[-26, 12], [16, 12], [16, -60], [-26, -60]], { pitch: 6, depth: 0.4, angle: 60, border: false }));
g.part('Apoio da flecha', [g.box(-24, 26, 30.4, 31.6, 18, { z: 5, r: 0.4 }), g.plate([[-14, 31], [-14, 52], [14, 52], [14, 31]], 1.2, { r: 2, b: 0.4, z: -3.6 })], couro);

/* ---------- lâminas recurvas: finas, largas na base e estreitas na ponta ---------- */
const linha = smooth2([[4, 288], [6, 330], [-6, 420], [-46, 530], [-104, 630], [-156, 706], [-184, 758], [-186, 786], [-172, 808]], 10);
const tira = (esp, larg, desl, corte = 0) => { const n = linha.length - 1, L = []; for (let i = corte; i <= n; i++) { const a = linha[Math.max(0, i - 1)], b = linha[Math.min(n, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]), T = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], N = [T[1], -T[0]], t = i / n, w = larg * (1 - 0.68 * t ** 1.5) / 2, e = esp * (1 - 0.42 * t) / 2, c = Math.min(e, 1.4); const P = [[-w, -e + c], [-w + c, -e], [w - c, -e], [w, -e + c], [w, e - c], [w - c, e], [-w + c, e], [-w, e - c]]; L.push(P.map(([z, k]) => [linha[i][0] + N[0] * (k + desl), linha[i][1] + N[1] * (k + desl), z])); } return loft(L, { linear: true, caps: 'flat' }).shade(35); };
const par = (m) => [m, m.rotate(180, 0, 0)];
const [n1, n2] = par(tira(7, 44, 0)), [f1, f2] = par(tira(2.2, 44.4, 4)), [t1, t2] = par(tira(2.2, 44.4, -4)), P0 = [-180, 797];
const [a1, a2] = par(g.plate(shape(smooth2([[-194, 772], [-196, 798], [-184, 816], [-168, 816], [-164, 802], [-172, 786], [-178, 770]], 5, true)), 12, { b: 2.6, seg: 4 }).subtract(g.box(-200, -178, 792, 797, 30, { r: 1 })));
g.part('Lâmina de cima', n1, claro); g.part('Lâmina de baixo', n2, claro);
g.part('Fibra de cima', [f1, t1], preto); g.part('Fibra de baixo', [f2, t2], preto);
g.part('Ponta de cima', a1, W); g.part('Ponta de baixo', a2, W);
const [l1, l2] = par(g.post([[302, -6, 12, 47, 5], [326, -7, 13, 47, 5]], { linear: true, seg: 48 }));
g.part('Amarra de cima', l1, enrola); g.part('Amarra de baixo', l2, enrola);
const [b1, b2] = par(join(g.turn([[0, 3], [1, 3.6], [6, 3.6], [7, 3]], { seg: 28 }).rotate(0, 90, 0).move(3, 300, 23), g.wire([[-182, 794, 7], [-190, 795, 4], [-191, 795, -4], [-182, 794, -7]], 1.5)));
g.part('Parafuso de cima', b1, g.brass()); g.part('Parafuso de baixo', b2, g.brass());

/* ---------- flecha com ponta de caça e três penas ---------- */
const Y = 36, em = (m) => m.move(0, Y, 0);
g.part('Haste da flecha', em(g.turn([[-170, 3.4], [548, 3.4]], { seg: 32 })), mat('carbon', {}).name('Carbono'));
g.part('Culatra da flecha', em(g.turn([[-186, 3.4], [-184, 4.2], [-172, 4.4], [-160, 3.8]], { seg: 32 }).subtract(g.box(-190, -179, -8, 8, 3.4, { r: 1.4 }))), mat('plastic', { color: '#d8481f' }).name('Plástico laranja'));
g.part('Ponta da flecha', em(join(g.turn([[536, 4], [540, 4.6], [556, 4.4], [578, 2.4], [596, 0.3]], { seg: 32 }), ...[0, 120, 240].map((a) => g.plate(shape([[596, 0.4], [560, 13], [552, 13], [556, 4], [572, 2]]), 0.9, { b: 0.35 }).rotate(a, 0, 0)))), g.steel('#a9adb0', 0.2));
const pena = shape(smooth2([[-156, 3], [-154, 13], [-140, 15], [-100, 9], [-62, 3]], 6, true));
g.part('Penas', em(join(...[90, 210, 330].map((a) => g.plate(pena, 0.8, { b: 0.2 }).rotate(a, 0, 0)))), mat({ color: '#e9e3d2', rough: 0.9 }).glsl('float q=P.x*2600.0+P.y*900.0; s.color*=0.86+0.14*sin(q); s.height+=0.00006*sin(q);').name('Penas claras'));
g.part('Pena guia', em(g.plate(pena, 0.95, { b: 0.2 }).rotate(90, 0, 0)), mat({ color: '#8c1d1d', rough: 0.9 }).name('Pena vermelha'));

g.bowRig({
  ponta: P0, base: [4, 306], corda: [-180, Y], puxa: 520, raio: 1.5, look: fio,
  cima: ['Lâmina de cima', 'Fibra de cima', 'Ponta de cima', 'Amarra de cima', 'Parafuso de cima'], baixo: ['Lâmina de baixo', 'Fibra de baixo', 'Ponta de baixo', 'Amarra de baixo', 'Parafuso de baixo'],
  flecha: ['Haste da flecha', 'Culatra da flecha', 'Ponta da flecha', 'Penas', 'Pena guia'], mao: [-6, -16], mira: [-20, 74, 0],
});
// faces no mesmo plano piscam na tela: afasta a peça de cima um décimo de milímetro
g.folga({ 'Filetes claros': 0.1, 'Fibra de cima': 0.08, 'Fibra de baixo': 0.08 });
