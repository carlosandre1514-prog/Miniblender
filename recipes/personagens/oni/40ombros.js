/* ---------- ombreiras (sode) e mangas. Tudo é feito para o lado esquerdo dele (+X) e espelhado ---------- */
// espiral de ouro, o enfeite que se repete nos cantos das chapas
const voluta = (M, c, r, { gira = 0, lado = 1, h = 0.006, fio = 0.0017, voltas = 1.35, cauda = 1.6 } = {}) => { const L = [], n = 30; for (let i = 0; i <= n; i++) { const t = i / n, a = gira * DEG + lado * t * voltas * TAU, q = r * (1 - 0.82 * t); L.push([...M(c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q, h), fio * (0.75 + 0.5 * Math.sin(t * Math.PI))]); } const a0 = gira * DEG, dx = Math.sin(a0) * lado, dy = -Math.cos(a0) * lado, x0 = c[0] + Math.cos(a0) * r, y0 = c[1] + Math.sin(a0) * r; const R = []; for (let i = 5; i > 0; i--) R.push([...M(x0 + dx * r * cauda * i / 5, y0 + dy * r * cauda * i / 5 - 0.1 * r * (i / 5) ** 2, h), fio * (1 - 0.75 * i / 5)]); return tube([...R, ...L], { segments: 8, steps: 70, caps: 'round' }); };
// ponto do quadro de frente e de lado da imagem → corpo
const W3 = (x, y, s) => [(x - 163) / 334, (690 - y) / 334, 0.095 + (s - 436) / 334];
/* manga: camada preta larga, que abre em cima do cotovelo, e punho vermelho saindo de dentro. a dá a volta no braço, v vai do ombro (0) à ponta (1) */
const EIXO_M = [[0.148, 1.69, -0.012], [0.184, 1.6, -0.024], [0.226, 1.5, -0.03], [0.266, 1.4, -0.028]], RAIO_M = [[0, 0.07, 0.084], [0.3, 0.05, 0.098], [0.6, 0.051, 0.112], [0.74, 0.056, 0.118], [0.8, 0.062, 0.121], [1, 0.08, 0.126]], RAIO_P = [[0.5, 0.05, 0.076], [0.72, 0.056, 0.084], [0.8, 0.066, 0.088], [0.9, 0.079, 0.093], [1, 0.091, 0.096]], BOCA_M = [[0, 0.74], [0.8, 0.78], [1.2, 0.81], [1.57, 0.84], [2.3, 0.93], [3.14, 0.96], [4.0, 0.93], [4.71, 0.88], [5.5, 0.79], [6.2832, 0.74]], BOCA_P = [[0, 1.03], [0.3, 1.015], [0.6, 0.97], [1.0, 0.905], [1.3, 0.87], [1.57, 0.865], [2.3, 0.945], [3.14, 0.975], [4, 0.95], [4.71, 0.93], [5.4, 0.98], [5.9, 1.02], [6.2832, 1.03]];
const eixoM = curve(EIXO_M);
const naManga = (raios, ruga) => (a, v, h = 0) => { const q = clamp(v, 0, 1), p = va(eixoM.at(q), vm(vn(eixoM.tangent(q)), (v - q) * eixoM.length)), T = vn(eixoM.tangent(q)), Z = [0, 0, 1], X = vn(vx(T, Z)), [rx, rz] = lerTab(raios, q), s = Math.sin(a), k = Math.cos(a), n = vn(va(vm(X, -k / rx), vm(Z, s / rz))); return va(p, va(va(vm(X, -k * rx), vm(Z, s * rz)), vm(n, ruga(a, v, k) + h))); };
const preta = naManga(RAIO_M, (a, v, k) => 0.007 * dobra(a * 1.3 + v * 1.5, v * 5.5 - 0.7 * k, 5) + 0.007 * dobra(a * 2.4 - v * 3, v * 2.2, 9) * S01(0.2, 0.7, v) + 0.003 * noise(a * 3, v * 9, 1) - 0.004 + 0.006 * S01(0.6, 0.8, v) * Math.sin(a * 5 + 2));
const punho = naManga(RAIO_P, (a, v) => 0.009 * dobra(a * 3.1 + v * 1.2, v * 1.6, 3) + 0.002 * noise(a * 3, v * 9, 6) - 0.003);
const manga = cache('oni-manga', { EIXO_M, RAIO_M, RAIO_P, BOCA_M, BOCA_P, v: 4 }, () => {
  const nu = 132, fimP = (a) => lerTab(BOCA_M, ((a % TAU) + TAU) % TAU)[0] + 0.012 * noise(Math.cos(a) * 2, Math.sin(a) * 2, 3), fim = (a) => lerTab(BOCA_P, ((a % TAU) + TAU) % TAU)[0] + 0.01 * noise(Math.cos(a) * 2, Math.sin(a) * 2, 8), G = (n, m, f) => gridSurface(n, m, f, { wrapU: true });
  const tubo = (N, ate, v0, forro) => [G(nu, 56, (i, j) => { const a = i / nu * TAU; return N(a, lerp(v0, ate(a), j / 56), 0); }), G(nu, 6, (i, j) => { const a = i / nu * TAU, b = j / 6 * Math.PI; return N(a, ate(a) + 0.006 * Math.sin(b), -0.0024 + 0.0024 * Math.cos(b)); }), G(nu, 12, (i, j) => { const a = i / nu * TAU; return N(a, ate(a) - forro * j / 12, -0.0048); })];
  // punho vermelho: em cima dele, rasgos pretos do pano de baixo aparecem como relevo
  const rs = 0.08, rasg = (a, v) => S01(0.1, 0.42, noise(a * 2.2 + 3, v * 11, 4)), pv = G(210, 40, (i, j) => { const a = i / 210 * TAU, v = lerp(0.6, fim(a), j / 40); return punho(a, v, 0.0012 - 0.0016 * rasg(a, v) + 0.0026 * S01(0.95, 0.985, v / fim(a))); });
  const M = (x, y, h) => preta(x / rs, 0.8 - y / 0.33, h), B = (mp, a, y, k, gira, lado) => bordado(mp, M, { c: [a * rs, y], k, gira, lado, alto: 1.5, base: 0.0006 });
  // viés vermelho roído na boca da manga preta
  const viesP = G(210, 14, (i, j) => { const a = i / 210 * TAU, w = 0.03 + 0.014 * noise(a * 2.2, 5, 2); return preta(a, fimP(a) - w * (1 - j / 14), 0.0002 + 0.0022 * Math.min(1, j / 2)); });
  const debrum = tube(Array.from({ length: 72 }, (_, i) => { const a = i / 72 * TAU; return [...punho(a, fim(a), 0.0018), 0.0042 + 0.0008 * Math.sin(a * 5)]; }), { closed: true, segments: 9, steps: 180 });
  return { debrum, pano: join(tubo(preta, fimP, 0, 0.16)), punho: join([pv, G(210, 6, (i, j) => { const a = i / 210 * TAU, b = j / 6 * Math.PI; return punho(a, fim(a) + 0.008 * Math.sin(b), 0.0012 + 0.0026 * Math.cos(b)); }), G(nu, 8, (i, j) => { const a = i / nu * TAU; return punho(a, fim(a) - 0.2 * j / 8, -0.0016); }), viesP]), nuvens: B('nuvem', 4.7, 0.045, 0.46, 10, -1) };
});
const mangaF = (x, y, h = 0) => { let v = 0.5, a = 1.5; for (let k = 0; k < 12; k++) { const q = clamp(v, 0, 1); a = Math.acos(clamp((x - eixoM.at(q)[0]) / lerTab(RAIO_M, q)[0], -0.985, 0.985)); v += (preta(a, v)[1] - y) / 0.32; } return preta(a, v, h); };
const chamas = cache('oni-chamas-manga', { EIXO_M, RAIO_M, v: 5 }, () => {
  // cada traço: [x, y, meia largura] em pontos da imagem
  const T = [
    [[239.5, 179.6, 0.3], [236.4, 181.6, 1.3], [233.4, 184.6, 1.7], [231.4, 188.2, 1.9], [232.6, 191.8, 1.9], [236.4, 191.6, 1.5], [240, 188.8, 1.5], [244, 188.4, 1.7], [246.6, 191.6, 1.8], [246, 195.8, 1.7], [243, 198.4, 1.5], [240.2, 197, 1.2], [240.6, 194.4, 0.9], [242.6, 193.6, 0.3]],
    [[234.6, 192.2, 1.2], [236.4, 194.8, 1.0], [236.6, 197.8, 0.2]], [[243.2, 180.4, 0.3], [246.6, 183.6, 1.2], [249.6, 189, 1.5], [252, 195, 1.7], [254, 201, 2.0]],
    [[226.2, 192.6, 0.2], [228.6, 195.2, 1.0], [230.2, 199.2, 1.1], [229.6, 203, 0.3]], [[232.2, 198.6, 0.2], [231.4, 201.6, 1.2], [233.4, 205, 1.6], [236.8, 206.6, 1.8]], [[227.4, 204.6, 0.2], [229.2, 208.2, 1.2], [231.8, 212, 1.6], [233, 216.4, 1.4]],
  ];
  return join(T.map((q) => { const C = curve(q.map(([x, y, w]) => [(x - 163) / 334, (690 - y) / 334, 0, w / 334])), nv = q.length * 7, nu = 10; return gridSurface(nu, nv, (i, j) => { const t = j / nv, p = C.at(t), d = C.tangent(t), l = Math.hypot(d[0], d[1]) || 1, u = i / nu * 2 - 1, w = C.radius(t); return mangaF(p[0] - d[1] / l * u * w, p[1] + d[0] / l * u * w, 0.0004 + 0.0034 * (1 - u ** 4) * Math.min(1, w * 334)); }, { flip: true }).mask('tom', (v) => 0.45 + 0.55 * (1 - Math.abs((v.i % (nu + 1)) / nu * 2 - 1) ** 2)).mask('beira', (v) => 1 + 1000 * C.radius(Math.floor(v.i / (nu + 1)) / nv) * (1 - Math.abs((v.i % (nu + 1)) / nu * 2 - 1))); })).shade(60);
});
const pares = (m) => join([m, espelha(m)]);
function ombros() {
  ombreiras();
  for (const [n, l] of [['esquerdo', 1], ['direito', -1]]) oniDourado('Oni do ombro ' + n, (m) => { const q = m.scale(0.92).rotate(0, 0, 6).rotate(-3, 0, 0).rotate(0, 60, 0).move(...W3(248, 128, 404)); return l > 0 ? q : espelha(q); }, { ombro: true });
  add('Mangas', pares(manga.pano), MT.pano); add('Punhos das mangas', pares(manga.punho), MT.trapo); add('Debrum das mangas', pares(manga.debrum), MT.trapo); add('Nuvens das mangas', join([pares(manga.nuvens), chamas]), MT.bordado);
}
