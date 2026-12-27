/* ---------- cabeça em centímetros: origem entre os olhos, +Z para a frente. naCabeca() leva para o corpo ---------- */
const RL = reliefMaps('oni');
const CAB = { at: [0, J.eye_L[1] + 0.026, J.eye_L[2] + 0.016], gira: 3, k: [0.0102, 0.0095, 0.0098] };
const naCabeca = (m) => m.scale(...CAB.k).rotate(CAB.gira, 0, 0).move(...CAB.at);
const pCabeca = (p) => { const x = p[0] * CAB.k[0], y = p[1] * CAB.k[1], z = p[2] * CAB.k[2], a = CAB.gira * DEG; return va([x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)], CAB.at); };
// casca em que a máscara se apoia; o focinho avança em volta do nariz e do lábio
const casca = (x, y) => -8 + 8.2 * Math.sqrt(clamp(1 - (Math.abs(x) / 7.9) ** 2.5 - ((y - 1) / 13.5) ** 2, 0.02, 1)) + 1.1 * Math.exp(-((x / 4.4) ** 2) - ((y + 4.9) / 2.7) ** 2);
const cascaQ = (x, y) => 0.1 - 3.3 * (Math.abs(x) / 4.6) ** 2.1 - 0.62 * Math.max(0, -8 - y);
const quadro = (mp, o, onde) => { let m = relief(RL[mp], { at: (x, y, h) => [x, y, h], ...o }); for (const k of Object.keys(RL[mp].extra ?? {})) { const f = reliefAt(RL[mp], k); m = m.mask(k, (v) => f(v.x, v.y)); } return m.warp((v) => onde(v.x / 10, v.y / 10, v.z / 10, v)); };
const mascara = cache('oni-mascara', () => quadro('rosto', {}, (x, y, z) => [x, y, casca(x, y) + z - 1]).shade(80));
const queixo = cache('oni-queixo', () => quadro('queixo', {}, (x, y, z) => [x, y, cascaQ(x, y) + z - 0.95]).shade(80));
/* cabeça preta por baixo: meia largura, frente e fundo em cada altura, com o queixo em V */
const CAB_Y = [[-10.3, 1.5, -2.2, -4.2, 2.2], [-9.2, 2.7, -1.9, -6.6, 2.2], [-7.2, 4.15, -1.9, -11, 2.4], [-5, 5.4, -1.9, -15, 2.8], [-3, 6.15, -1.9, -17.4, 3.2], [-1, 6.55, -1.9, -18.5, 3.6], [1.5, 6.9, -1.8, -19, 3.7], [4.5, 7.3, -1.5, -19.2, 3.2], [7.5, 7.3, -2, -18.6, 2.6], [9.4, 6.3, -3.5, -17, 2.3], [10.9, 4.3, -5.8, -14.8, 2.1], [11.6, 2.4, -7.8, -12.6, 2], [11.85, 0.05, -10.1, -10.3, 2]];
const lerTab = (T, y) => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const a = T[Math.max(0, i - 1)], b = T[i], c = T[i + 1], d = T[Math.min(T.length - 1, i + 2)], t = clamp((y - b[0]) / (c[0] - b[0]), 0, 1); return b.slice(1).map((_, k) => { k++; const m0 = (c[k] - a[k]) / (c[0] - a[0] || 1), m1 = (d[k] - b[k]) / (d[0] - b[0] || 1), H = c[0] - b[0], t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * H * m0 + (-2 * t3 + 3 * t2) * c[k] + (t3 - t2) * H * m1; }); };
const ladoX = (y, z) => { const [w, f, b, n] = lerTab(CAB_Y, y), q = Math.min(0.995, Math.abs(z - (f + b) / 2) / ((f - b) / 2)); return w * (1 - q ** n) ** (1 / n); };
const cranio = cache('oni-cranio', () => {
  const nu = 128, nv = 90;
  return gridSurface(nu, nv, (i, j) => {
    const y = -10.3 + 22.15 * (j / nv), a = i / nu * TAU, [w, f, b, n] = lerTab(CAB_Y, y), c = Math.cos(a), s = Math.sin(a), g = (v) => Math.sign(v) * Math.abs(v) ** (2 / n);
    let x = w * g(s), z = (f + b) / 2 + (f - b) / 2 * g(c);
    // boca funda e órbitas
    if (z > -7) { const t = Math.max(0, 1 - (x / 4.7) ** 4 - ((y + 5.4) / 3.1) ** 4) ** 0.5; z -= 4.2 * t; z -= 1.6 * Math.exp(-(((Math.abs(x) - 3.7) / 1.9) ** 4) - ((y - 0.5) / 1.2) ** 4); }
    return [x, y, z];
  }, { wrapU: true });
});
/* lado da cabeça: maxilar, orelha com brincos, dobra vermelha e a ponta preta para trás */
const lado = cache('oni-lado', () => {
  const m = quadro('lado', {}, (z, y, h, v) => {
    const o = S01(0.15, 0.85, reliefAt(RL.lado, 'orelha')(v.x, v.y)), ve = reliefAt(RL.lado, 'verm')(v.x, v.y), ab = S01(-7.2, -12.5, z);
    const dobra = S01(2.4, 4, y) * S01(-3.5, -6, z);
    return [ladoX(y, z) + 0.12 + h * 1.5 + o * (0.35 + 1.75 * ab) + dobra * (0.35 * ve + 1.5 * S01(5, 9.4, y) * S01(-9.5, -14.5, z)), y, z];
  });
  return m.flip().shade(75);
});
const noX = (L) => [...L, ...L.map(espelha)];
/* dentes e presas */
const dente = (L, achata = 0.8) => tube(L, { segments: 14, steps: 14, caps: 'round', flat: achata });
const presas = cache('oni-presas', () => {
  const L = [];
  // presas grandes de baixo, abertas para fora, com anéis de crescimento perto da base
  const c = curve([[2.7, -7.9, -0.9, 0.42], [3.4, -7.35, 0.05, 0.7], [4.35, -6.45, 0.35, 0.74], [5.12, -5.3, 0.15, 0.6], [5.62, -4.1, -0.35, 0.38], [5.82, -3.2, -0.85, 0.18], [5.8, -2.7, -1.15, 0.02]]);
  L.push(gridSurface(40, 64, (i, j) => { const t = j / 64, a = i / 40 * TAU, p = c.at(t), T = vn(c.tangent(t)), X = vn(vx(T, [0, 0, 1])), Y = vx(X, T), r = c.radius(t) * (1 + 0.035 * Math.sin(t * 58) * S01(0.55, 0.05, t) + 0.05 * Math.max(0, Math.cos(a * 5 + t * 2)) * S01(0.95, 0.2, t)); return va(p, va(vm(X, Math.cos(a) * r), vm(Y, Math.sin(a) * r * 0.9))); }, { wrapU: true, flip: true }));
  L.push(dente([[2.12, -8.2, 0.1, 0.42], [2.12, -7.3, 0.45, 0.43], [2.1, -6.5, 0.5, 0.25], [2.1, -5.85, 0.4, 0.02]]));
  L.push(dente([[3.15, -4.0, 0.05, 0.3], [3.02, -4.8, 0.2, 0.27], [2.9, -5.5, 0.1, 0.02]]));
  L.push(dente([[2.38, -4.7, 0.55, 0.28], [2.36, -5.3, 0.62, 0.25], [2.32, -5.85, 0.5, 0.03]]));
  L.push(dente([[3.95, -3.3, -0.9, 0.24], [3.85, -4.0, -0.75, 0.2], [3.75, -4.6, -0.85, 0.02]]));
  for (const [x, a] of [[0.3, 0.55], [0.86, 0.5], [1.42, 0.46]]) L.push(dente([[x, -8.0, 0.55 - x * 0.18, 0.27], [x, -7.4, 0.65 - x * 0.18, 0.27], [x, -7.42 + a, 0.6 - x * 0.18, 0.15]], 0.7));
  for (const [x, a] of [[0.29, 0.72], [0.86, 0.7], [1.42, 0.66], [1.9, 0.6]]) L.push(dente([[x, -4.95, 1.05 - x * 0.2, 0.27], [x, -5.4, 1.08 - x * 0.2, 0.27], [x, -5.0 - a, 1.0 - x * 0.2, 0.14]], 0.7));
  return join(noX(L));
});
// gengivas e língua
const gengiva = cache('oni-gengiva', () => join([
  tube([-4.3, -3.4, -2.2, -1, 0, 1, 2.2, 3.4, 4.3].map((x) => [x, -4.55 + 0.055 * x * x, 0.75 - 0.075 * x * x, 0.42]), { segments: 14, steps: 60, caps: 'round' }),
  tube([-3.6, -2.6, -1.4, 0, 1.4, 2.6, 3.6].map((x) => [x, -8.15 + 0.03 * x * x, 0.35 - 0.09 * x * x, 0.45]), { segments: 14, steps: 60, caps: 'round' }),
  sdf.ellipsoid(1.9, 0.62, 2.6).at(0, -7.35, -2.1).sub(sdf.capsule([0, -6.75, -4.4], [0, -6.72, 0.4], 0.13), 0.25).mesh({ res: 0.14 }),
]));
/* frisos de ouro: beiço de baixo, maxilar, lábio de cima */
const fio = (L, r, o = {}) => tube(L, { radius: r, segments: 10, steps: L.length * 10, caps: 'round', ...o });
const LABIO = [[0, -5.6], [0.7, -5.48], [1.55, -5.18], [2.35, -4.72], [3.12, -4.1], [3.95, -3.35], [4.55, -2.75], [5.4, -2.1], [6.2, -1.35]], zl = (x, y) => casca(x, y) - 0.7;
const frisoRosto = cache('oni-friso-rosto', () => join([
  ...noX([
    fio([[0, -7.7, 1.22], [0.76, -7.74, 1.18], [1.24, -7.92, 1.1], [1.72, -8.38, 1.0], [2.16, -8.7, 0.86], [2.75, -8.6, 0.6], [3.5, -7.85, 0.05], [4.35, -6.85, -0.65], [5.1, -5.75, -1.5], [5.75, -4.45, -2.5], [6.02, -3.3, -3.0], [6.1, -2.4, -3.1]].map(([x, y, z], i) => [x, y, z, i < 1 ? 0.17 : i > 8 ? 0.12 : 0.19]), 0.17),
    fio([[2.0, -10.55, -0.65, 0.05], [2.75, -9.35, -1.3, 0.13], [3.5, -8.35, -2.0, 0.15], [4.6, -6.95, -3.4, 0.15], [5.75, -5.2, -5.0, 0.13], [6.35, -4.1, -6.4, 0.06]], 0.13),
    fio(LABIO.map(([x, y], i) => [x, y, zl(x, y) - S01(2.5, 6.2, x) * 0.5, i > 7 ? 0.05 : 0.13]), 0.13),
  ]),
]));
/* chifres com estrias ao comprido, que somem perto da ponta, saindo de um colar preto */
const eixoChifre = [[4.9, 6.75, -4.3, 2.2], [6.1, 7.2, -2.9, 2.14], [7.7, 7.95, -1.4, 1.96], [9.35, 9.3, -0.3, 1.74], [10.6, 11.5, 0.05, 1.45], [11.05, 13.9, -0.3, 1.06], [10.55, 16.4, -1.2, 0.63], [9.6, 18.6, -2.3, 0.04]];
const chifre = cache('oni-chifre', eixoChifre, () => {
  const c = curve(eixoChifre), nu = 110, nv = 130;
  const r0 = rng(7), F = Array.from({ length: 15 }, (_, i) => ({ a: (i + r0.range(-0.25, 0.25)) / 15 * TAU, w: r0.range(0.07, 0.16), h: r0.range(0.45, 1), t: r0.range(0.5, 0.95), f: r0.range(-0.5, 0.5) }));
  return gridSurface(nu, nv, (i, j) => {
    const t = j / nv, a = i / nu * TAU, p = c.at(t), T = vn(c.tangent(t)), X = vn(vx(T, [0, 0, 1])), Y = vx(X, T); let r = c.radius(t);
    let d = 0; for (const f of F) { let q = a - f.a - f.f * t; q = Math.atan2(Math.sin(q), Math.cos(q)); d += f.h * Math.exp(-((q / f.w) ** 2)) * S01(f.t, f.t * 0.35, t); }
    d = 0.06 - d * 0.13 + 0.035 * noise(a * 3, t * 26, 3) * S01(0.9, 0.3, t); r *= 1 + d * (r / 2.2) ** 0.4;
    return va(p, va(vm(X, Math.cos(a) * r), vm(Y, Math.sin(a) * r)));
  }, { wrapU: true, flip: true });
});
const colarChifre = cache('oni-colar-chifre', eixoChifre, () => {
  const c = curve(eixoChifre), T = vn(vs(c.at(0.2), c.at(0.05))), X = vn(vx(T, [0, 0, 1])), Y = vx(X, T), p = c.at(0.1), n = 84;
  const P = [[2.1, 0.72], [2.4, 0.86], [2.6, 0.74], [2.68, 0.5], [2.55, 0.32], [2.6, 0.18], [2.76, 0], [2.82, -0.3], [2.8, -1.2], [2.5, -2.4]];
  return gridSurface(n, P.length - 1, (i, j) => { const a = i / n * TAU, q = 1 + 0.03 * Math.sin(a * 3 + 1) + 0.012 * Math.sin(a * 17), [r, h] = P[j]; return va(p, va(vm(T, h), va(vm(X, Math.cos(a) * r * q), vm(Y, Math.sin(a) * r * q)))); }, { wrapU: true }).shade(35);
});
/* placa preta da testa: escamas em V, uma por cima da outra, com aresta no meio e filete de ouro na borda de baixo */
const ztesta = (x, y) => casca(x * 0.9, y) + 0.1;
const ESC = [[4.5, 2.7, 3.6], [6.7, 2.75, 3.1], [8.6, 2.6, 2.7], [10.2, 2.2, 1.9]].map(([y, w, a]) => { const q = [[0, y], [w * 0.36, y + 0.85], [w * 0.62, y + 1.75], [w, y + 2.35], [w * 0.95, y + a * 0.95], [w * 0.5, y + a * 1.12], [0, y + a * 1.2]]; return { y, w, a, P: [...q, ...q.slice(1, -1).reverse().map(([x, b]) => [-x, b])] }; });
const zesc = (e, y) => 0.18 + 0.3 * S01(e.y + e.a, e.y, y);
const escamas = cache('oni-escamas', () => join(ESC.map((e) => chisel(e.P, { rise: 0.42, wall: 0.18, lip: 0.08, step: 0.16, cut: [[0.4, 0.6]], back: 'none' }).refine({ edge: 0.3 }).warp((v) => [v.x, v.y, ztesta(v.x, v.y) + v.z + zesc(e, v.y)]))));
const friEsc = cache('oni-escamas-friso', () => join(ESC.slice(0, 3).flatMap((e, i) => { const L = e.P.slice(0, 4).map(([x, y], k) => [x * 1.02, y - 0.02, ztesta(x, y) + zesc(e, y) + 0.12, i ? 0.05 + 0.02 * (k % 2) : 0.11 - 0.02 * k]); return noX([fio(L, 0.08)]); })));
/* olho em brasa, com pálpebra preta em volta */
const olhos = cache('oni-olhos', () => join(noX([sdf.ellipsoid(1.62, 0.78, 0.7).rotate(0, 0, 27).at(3.66, 0.52, casca(3.66, 0.5) - 0.62).mesh({ res: 0.09 })])));
const palpebra = cache('oni-palpebra', () => { const L = [[4.99, 1.43], [4.11, 1.21], [3.15, 0.59], [2.38, -0.18], [2.97, -0.44], [4.07, -0.18], [4.73, 0.55]].map(([x, y]) => [x + (x - 3.66) * 0.06, y + (y - 0.5) * 0.08, casca(x, y) - 0.12]); return join(noX([tube(L, { radius: 0.2, segments: 12, steps: 90, closed: true })])); });
/* plaquinhas pretas com espinho, atrás das orelhas: é o que se vê de frente dos dois lados do rosto */
const guardas = cache('oni-guardas', () => {
  const P = [[6.4, 1.2], [7.6, 1.45], [8.5, 1.85], [10.5, 1.5], [9.55, 0.25], [8.95, -0.85], [9.15, -1.7], [8.35, -2.95], [7.0, -3.05], [6.2, -1.7]];
  const pos = (v) => [v.x, v.y, -11.4 - 0.16 * Math.max(0, v.x - 6.4) ** 1.5 + v.z];
  const m = chisel(P, { rise: 0.7, wall: 0.25, lip: 0.1, step: 0.18, cut: [[0.45, 0.9]], back: 'flat' }).refine({ edge: 0.3 }).warp(pos);
  const C = [...P, P[0]].map(([x, y]) => pos({ x, y, z: 0.3 }));
  return { m: join(noX([m])), f: join(noX([tube(C.slice(0, -1), { radius: 0.13, segments: 8, steps: 120, closed: true })])) };
});
// brinco: argola e bolinha na orelha
const brinco = cache('oni-brinco', () => join(noX([torus(1.45, 0.2, { segments: 48, sides: 12 }).rotate(90, 0, 0).rotate(0, 66, 0).move(ladoX(-5, -10) + 1.5, -5.6, -9.9), torus(0.72, 0.15, { segments: 36, sides: 10 }).rotate(90, 0, 0).rotate(0, 20, 0).move(ladoX(-7, -10) + 1.7, -7.5, -9.7), lathe([[0.02, 0], [0.2, -0.05], [0.34, -0.5], [0.22, -0.95], [0.02, -1.25]], { segments: 14 }).move(ladoX(-7, -10) + 1.72, -8.1, -9.7), bola(0.42, 7).move(ladoX(-4, -10.8) + 1.5, -3.95, -10.9)])));
function cabeca() {
  const P = (n, m, mt, o) => add(n, naCabeca(m), mt, o);
  P('Máscara', mascara, MT.laca); P('Queixo da máscara', queixo, MT.laca);
  P('Cabeça', cranio, MT.couro); P('Lados da cabeça', join(noX([lado])), MT.lado);
  P('Presas', presas, MT.marfim); P('Gengivas e língua', gengiva, MT.carne);
  P('Chifres', join(noX([chifre])), MT.chifre); P('Colares dos chifres', join(noX([colarChifre])), MT.ferro);
  P('Placa da testa', escamas, MT.couro); P('Filetes do rosto', join([frisoRosto, friEsc, guardas.f, brinco]), MT.ouro);
  P('Guardas das orelhas', guardas.m, MT.ferro);
  P('Olhos', olhos, MT.olho); P('Pálpebras', palpebra, MT.ferro);
}
