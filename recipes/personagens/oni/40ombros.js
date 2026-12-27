/* ---------- ombreiras (sode) e mangas. Tudo é feito para o lado esquerdo dele (+X) e espelhado ---------- */
// pontos lidos no quadro de lado ampliado → [fundo z, altura]
const L1 = (x, y) => [0.095 + (330 + x / 4.143 - 436) / 334, (690 - y / 4.143) / 334];
const doL1 = (L) => L.map(([x, y, c]) => [...L1(x, y), ...(c ? [1] : [])]);
// perfil da ombreira visto de frente: a que distância do meio do corpo cada altura fica
const PERFIL_SODE = [[1.4, 0.372], [1.463, 0.35], [1.51, 0.326], [1.575, 0.302], [1.63, 0.284], [1.7, 0.262], [1.752, 0.236], [1.8, 0.202], [1.84, 0.165]].map(([y, x]) => [y, x]);
const xSode = (z, y) => lerTab(PERFIL_SODE, y)[0] - (z + 0.004) ** 2 / (2 * 0.105) - 18 * Math.abs(z + 0.004) ** 4 * 3;
const noOmbro = (z, y, h = 0) => { const e = 0.004, x = xSode(z, y), n = vn([1, -(xSode(z, y + e) - xSode(z, y - e)) / (2 * e), -(xSode(z + e, y) - xSode(z - e, y)) / (2 * e)]); return [x + n[0] * h, y + n[1] * h, z + n[2] * h]; };
// espiral de ouro, o enfeite que se repete nos cantos das chapas
const voluta = (M, c, r, { gira = 0, lado = 1, h = 0.006, fio = 0.0017, voltas = 1.35, cauda = 1.6 } = {}) => { const L = [], n = 30; for (let i = 0; i <= n; i++) { const t = i / n, a = gira * DEG + lado * t * voltas * TAU, q = r * (1 - 0.82 * t); L.push([...M(c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q, h), fio * (0.75 + 0.5 * Math.sin(t * Math.PI))]); } const a0 = gira * DEG, dx = Math.sin(a0) * lado, dy = -Math.cos(a0) * lado, x0 = c[0] + Math.cos(a0) * r, y0 = c[1] + Math.sin(a0) * r; const R = []; for (let i = 5; i > 0; i--) R.push([...M(x0 + dx * r * cauda * i / 5, y0 + dy * r * cauda * i / 5 - 0.1 * r * (i / 5) ** 2, h), fio * (1 - 0.75 * i / 5)]); return tube([...R, ...L], { segments: 8, steps: 70, caps: 'round' }); };
const sode = cache('oni-sode', { PERFIL_SODE, PROF }, () => {
  const L = [], fr = [], sobre = (dh, y0 = 0, inc = 0) => inversa((z, y, h) => noOmbro(z, y, h + dh + inc * Math.max(0, y0 - y))), friso = { w: 0.0092, a: 0.0062, esp: 0.0045, bisel: 0.012, alto: 0.0035, aresta: 0.007 };
  const costura = (zs, alt = 0.0016, w = 0.0016) => (z, y) => zs.reduce((s, q) => s - alt * Math.exp(-(((z - q - 0.05 * (y - 1.6)) / w) ** 2)) + 0.45 * alt * Math.exp(-(((z - q - 0.05 * (y - 1.6) - w * 1.7) / w) ** 2)), 0);
  // arco alto atrás do oni
  const M0 = sobre(0.002);
  L.push(chapa(doL1([[128, 596], [136, 520, 1], [160, 440, 1], [222, 378, 1], [312, 352, 1], [398, 378, 1], [455, 430, 1], [482, 505, 1], [470, 566], [436, 606], [300, 650, 1], [168, 628]]), M0, { ...friso, rel: (z, y) => costura([-0.075, -0.035, 0.02, 0.062])(z, y) + 0.002 * noise(z * 40, y * 40, 1) }));
  // filete interno do arco
  fr.push(moldura(doL1([[186, 470], [210, 420, 1], [250, 392, 1], [312, 380, 1], [374, 394, 1], [420, 432, 1], [440, 478]]), sobre(0.0055), { w: 0.0042, a: 0.0034, perfil: BISEL, fechado: false, ponta: 6 }));
  // ganchos em meia-lua dos dois lados do oni
  fr.push(moldura(doL1([[452, 470], [462, 520, 1], [448, 572, 1], [416, 594, 1], [392, 582]]), sobre(0.009), { w: 0.009, a: 0.0075, perfil: BISEL, fechado: false, ponta: 8 }), moldura(doL1([[164, 478], [150, 528, 1], [158, 580, 1], [186, 604, 1], [206, 590]]), sobre(0.009), { w: 0.009, a: 0.0075, perfil: BISEL, fechado: false, ponta: 8 }));
  // três lâminas, cada uma saindo de baixo da de cima e abrindo para fora
  const T1 = doL1([[150, 560], [124, 598], [122, 636], [186, 645], [214, 662, 1], [290, 672, 1], [352, 656, 1], [374, 656], [412, 668], [424, 612], [398, 566]]), T2 = doL1([[158, 640], [144, 660], [130, 708], [192, 720], [238, 712, 1], [300, 708, 1], [326, 724], [388, 752], [390, 664], [376, 640]]), T3 = doL1([[158, 712], [150, 740], [130, 824], [196, 798, 1], [252, 784, 1], [318, 781, 1], [374, 787], [386, 734], [374, 712]]);
  const a1 = L1(0, 566)[1], a2 = L1(0, 640)[1], a3 = L1(0, 712)[1];
  const m1 = sobre(0.006, a1, 0.4), m2 = sobre(0.0045, a2, 0.5), m3 = sobre(0.003, a3, 0.58);
  L.push(chapa(T1, m1, { ...friso, rel: costura([-0.08, 0.07]) }), chapa(T2, m2, { ...friso, rel: costura([-0.07, -0.02, 0.028, 0.06]) }), chapa(T3, m3, { ...friso, rel: costura([-0.066, -0.03, 0.012, 0.048]) }));
  fr.push(voluta(m2, L1(356, 722), 0.0085, { gira: 200, h: 0.0052 }), voluta(m2, L1(168, 694), 0.007, { gira: -20, lado: -1, h: 0.0052 }), voluta(m1, L1(392, 640), 0.0068, { gira: 190, h: 0.005 }), voluta(m3, L1(350, 765), 0.0058, { gira: 170, h: 0.005 }), voluta(m3, L1(166, 794), 0.006, { gira: 0, lado: -1, h: 0.005 }));
  for (const [x, y, M] of [[146, 616, m1], [400, 622, m1], [150, 672, m2], [372, 672, m2], [164, 742, m3], [370, 742, m3], [268, 762, m3]]) fr.push(bola(0.0042).scale(1, 1, 0.75).move(...M(...L1(x, y), 0.0045)));
  // argola presa por uma alça embaixo do queixo
  const ca = m2(...L1(272, 688), 0.011), n0 = vn(vs(m2(...L1(272, 688), 0.02), ca)), ar = torus(0.0225, 0.0062, { segments: 48, sides: 14 }).align(n0, ca);
  fr.push(ar, ...[-1, 1].map((l) => tube([[l * 0.012, 0.03, 0.002, 0.0035], [l * 0.0225, 0.018, 0.005, 0.0052], [l * 0.0255, 0, 0.006, 0.005], [l * 0.02, -0.018, 0.004, 0.003]].map(([a, b, c, r]) => [...m2(L1(272, 688)[0] + a, L1(272, 688)[1] + b, c + 0.004), r]), { segments: 10, steps: 20, caps: 'round' })));
  return { placa: junta(L, 'placa'), friso: join([junta(L, 'friso'), ...fr]) };
});
/* cordão trançado que sai de trás do arco e cai na frente do ombro, com a ponta desfiada */
const cordaoOmbro = cache('oni-cordao-ombro', () => {
  const P = [[0.205, 1.752, 0.066], [0.226, 1.742, 0.088], [0.238, 1.712, 0.108], [0.243, 1.668, 0.122], [0.245, 1.622, 0.128], [0.246, 1.582, 0.129]], R = rng(4), L = [tranca(P, { r: 0.0122 })];
  for (let i = 0; i < 20; i++) { const a = R.range(0, TAU), q = R.range(0, 0.007), l = R.range(0.02, 0.045); L.push(tube([0, 0.35, 0.7, 1].map((t) => [0.246 + Math.cos(a) * q * (1 + t), 1.586 - l * t, 0.129 + Math.sin(a) * q * (1 + t) + 0.003 * Math.sin(t * 5 + i), 0.0017 * (1 - 0.6 * t)]), { segments: 5, steps: 6, caps: true })); }
  L.push(torus(0.011, 0.0032, { segments: 20, sides: 8 }).move(0.246, 1.588, 0.129), tube([[0.12, 1.765, 0.055, 0.007], [0.165, 1.762, 0.06, 0.007], [0.207, 1.752, 0.066, 0.007]], { segments: 10, steps: 14 }));
  return join(L);
});
/* manga: camada preta larga, que abre em cima do cotovelo, e punho vermelho saindo de dentro. a dá a volta no braço, v vai do ombro (0) à ponta (1) */
const EIXO_M = [[0.15, 1.69, -0.006], [0.215, 1.6, -0.008], [0.255, 1.5, -0.01], [0.281, 1.4, -0.012]], RAIO_M = [[0, 0.086, 0.092], [0.3, 0.078, 0.09], [0.6, 0.074, 0.09], [0.74, 0.08, 0.098], [0.8, 0.088, 0.106], [1, 0.1, 0.12]], RAIO_P = [[0.5, 0.062, 0.074], [0.8, 0.07, 0.082], [0.93, 0.074, 0.086], [1, 0.075, 0.087]];
const eixoM = curve(EIXO_M);
const naManga = (raios, ruga) => (a, v, h = 0) => { const q = clamp(v, 0, 1), p = va(eixoM.at(q), vm(vn(eixoM.tangent(q)), (v - q) * eixoM.length)), T = vn(eixoM.tangent(q)), Z = [0, 0, 1], X = vn(vx(T, Z)), [rx, rz] = lerTab(raios, q), s = Math.sin(a), k = Math.cos(a), n = vn(va(vm(X, -k / rx), vm(Z, s / rz))); return va(p, va(va(vm(X, -k * rx), vm(Z, s * rz)), vm(n, ruga(a, v, k) + h))); };
const preta = naManga(RAIO_M, (a, v, k) => 0.007 * dobra(a * 1.3 + v * 1.5, v * 5.5 - 0.7 * k, 5) + 0.007 * dobra(a * 2.4 - v * 3, v * 2.2, 9) * S01(0.2, 0.7, v) + 0.003 * noise(a * 3, v * 9, 1) - 0.004 + 0.006 * S01(0.6, 0.8, v) * Math.sin(a * 5 + 2));
const punho = naManga(RAIO_P, (a, v) => 0.007 * dobra(a * 1.6 + v * 2, v * 6, 3) + 0.002 * noise(a * 3, v * 9, 6) - 0.003);
const manga = cache('oni-manga', { EIXO_M, RAIO_M, RAIO_P }, () => {
  const nu = 132, fimP = (a) => 0.79 + 0.045 * Math.sin(a + 0.4) + 0.012 * noise(Math.cos(a) * 2, Math.sin(a) * 2, 3), fim = (a) => 0.905 + 0.055 * (1 - Math.cos(a)) + 0.012 * noise(Math.cos(a) * 2, Math.sin(a) * 2, 8), G = (n, m, f) => gridSurface(n, m, f, { wrapU: true });
  const tubo = (N, ate, v0, forro) => [G(nu, 56, (i, j) => { const a = i / nu * TAU; return N(a, lerp(v0, ate(a), j / 56), 0); }), G(nu, 6, (i, j) => { const a = i / nu * TAU, b = j / 6 * Math.PI; return N(a, ate(a) + 0.006 * Math.sin(b), -0.0024 + 0.0024 * Math.cos(b)); }), G(nu, 12, (i, j) => { const a = i / nu * TAU; return N(a, ate(a) - forro * j / 12, -0.0048); })];
  // punho vermelho: em cima dele, rasgos pretos do pano de baixo aparecem como relevo
  const rs = 0.08, rasg = (a, v) => S01(0.1, 0.42, noise(a * 2.2 + 3, v * 11, 4)), pv = G(210, 40, (i, j) => { const a = i / 210 * TAU, v = lerp(0.6, fim(a), j / 40); return punho(a, v, 0.0012 - 0.0016 * rasg(a, v) + 0.0026 * S01(0.95, 0.985, v / fim(a))); });
  const M = (x, y, h) => preta(x / rs, 0.8 - y / 0.33, h), B = (mp, a, y, k, gira, lado) => bordado(mp, M, { c: [a * rs, y], k, gira, lado, alto: 1.5, base: 0.0006 });
  // viés vermelho roído na boca da manga preta
  const viesP = G(210, 14, (i, j) => { const a = i / 210 * TAU, w = 0.03 + 0.014 * noise(a * 2.2, 5, 2); return preta(a, fimP(a) - w * (1 - j / 14), 0.0002 + 0.0022 * Math.min(1, j / 2)); });
  return { pano: join(tubo(preta, fimP, 0, 0.16)), punho: join([pv, G(210, 6, (i, j) => { const a = i / 210 * TAU, b = j / 6 * Math.PI; return punho(a, fim(a) + 0.008 * Math.sin(b), 0.0012 + 0.0026 * Math.cos(b)); }), G(nu, 8, (i, j) => { const a = i / nu * TAU; return punho(a, fim(a) - 0.2 * j / 8, -0.0016); }), viesP]), nuvens: join([B('nuvem', 2.2, 0.052, 0.5, -12, 1), B('nuvem2', 1.45, 0.04, 0.42, 8, -1), B('nuvem', 4.7, 0.045, 0.46, 10, -1)]) };
});
const pares = (m) => join([m, espelha(m)]);
// a ombreira inteira vira um pouco para a frente, para o oni aparecer também no quadro de frente
const viraSode = (m, l = 1) => m.move(-0.21 * l, 0, 0.004).rotate(0, -19 * l, 0).move(0.226 * l, 0, -0.004);
function ombros() {
  add('Ombreiras', pares(viraSode(sode.placa)), MT.chapa); add('Frisos das ombreiras', pares(viraSode(sode.friso)), MT.ouro);
  for (const [n, l] of [['esquerdo', 1], ['direito', -1]]) { const p = noOmbro(-0.004, 1.684, 0.006), q = noOmbro(-0.004, 1.684, 0.1), d = vn(vs(q, p)), inc = Math.asin(d[1]) / DEG; oniDourado('Oni do ombro ' + n, (m) => viraSode(m.scale([0.98, 0.93, 1.05]).rotate(-inc + 6, 0, 0).rotate(0, 90 * l, 0).move(p[0] * l, p[1], p[2]), l)); }
  add('Cordões dos ombros', pares(cordaoOmbro), MT.corda);
  add('Mangas', pares(manga.pano), MT.pano); add('Punhos das mangas', pares(manga.punho), MT.panoV); add('Nuvens das mangas', pares(manga.nuvens), MT.bordado);
}
