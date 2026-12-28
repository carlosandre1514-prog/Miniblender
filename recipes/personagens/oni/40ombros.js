/* ---------- ombreiras (sode) e mangas. Tudo é feito para o lado esquerdo dele (+X) e espelhado ---------- */
// pontos lidos no quadro de lado ampliado → [fundo z, altura]
const L1 = (x, y) => [0.095 + (330 + x / 4.143 - 436) / 334, (690 - y / 4.143) / 334];
const doL1 = (L) => L.map(([x, y, c]) => [...L1(x, y), ...(c ? [1] : [])]);
// perfil da ombreira visto de frente: a que distância do meio do corpo cada altura fica
const PERFIL_SODE = [[1.4, 0.212], [1.5, 0.214], [1.575, 0.218], [1.63, 0.216], [1.69, 0.223], [1.735, 0.222], [1.77, 0.2], [1.8, 0.174], [1.84, 0.138]].map(([y, x]) => [y, x]);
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
  return { placa: junta(L, 'placa'), friso: join([junta(L, 'friso'), ...fr]) };
});
/* três lâminas em folha embaixo do oni. Cada uma é um remendo entre quatro bordas medidas nas duas vistas: x e y no quadro de frente, s no de lado */
const W3 = (x, y, s) => [(x - 163) / 334, (690 - y) / 334, 0.095 + (s - 436) / 334];
const remendo = (cima, baixo, frente, tras, { W = 0.17, H = 0.075, bojo = 0.006 } = {}) => {
  const c = (L) => curve(L.map((q) => W3(...q))), A = c(cima), B = c(baixo), F = c(frente), T = c(tras), P = (p, q) => { p = clamp(p, 0, 1); q = clamp(q, 0, 1); const a = A.at(p), b = B.at(p), f = F.at(q), t = T.at(q), k = (i) => (1 - q) * a[i] + q * b[i] + (1 - p) * f[i] + p * t[i] - (1 - p) * (1 - q) * A.at(0)[i] - p * (1 - q) * A.at(1)[i] - (1 - p) * q * B.at(0)[i] - p * q * B.at(1)[i]; return [k(0) + bojo * Math.sin(Math.PI * p) ** 0.7 * Math.sin(Math.PI * q * 0.9), k(1), k(2)]; };
  return (x, y, h = 0) => { const p = x / W, q = 1 - y / H, e = 0.004, n = vn(vx(vs(P(Math.min(1, p + e), q), P(Math.max(0, p - e), q)), vs(P(p, Math.max(0, q - e)), P(p, Math.min(1, q + e))))); return va(P(p, q), vm(n, h)); };
};
const laminas = cache('oni-laminas', { v: 3 }, () => {
  const L = [], fr = [], W = 0.17, H = 0.075, R = [[0, H], [0, H * 0.5, 1], [0, 0], [W * 0.18, 0, 1], [W * 0.5, 0, 1], [W * 0.82, 0, 1], [W, 0], [W, H * 0.5, 1], [W, H]];
  const B = [
    [[[236, 139, 431.5], [238, 138, 412], [239, 138, 390], [246, 139, 362]], [[242, 158, 427.5], [248, 156.5, 416], [251, 158, 395], [258, 157, 375], [269, 154, 360.5]], [[236, 139, 431.5], [234.5, 146, 431], [236, 153, 430], [242, 158, 427.5]], [[246, 139, 362], [258, 147, 361.5], [269, 154, 360.5]]],
    [[[244, 151, 421], [256, 148, 402], [264, 148, 385], [266, 150, 369]], [[256, 174.5, 421.5], [262, 169.5, 412], [269.5, 171, 399], [275, 171, 384], [279.5, 177, 364.5]], [[244, 151, 421], [244, 160, 422], [247.5, 168, 422], [256, 174.5, 421.5]], [[266, 150, 369], [273, 164, 367.5], [279.5, 177, 364.5]]],
    [[[250, 169, 420], [262, 166, 402], [270, 166, 385], [273, 168, 369]], [[263.5, 194, 419.5], [268.5, 188.5, 409], [276, 189, 392], [281.5, 194, 376], [286, 202, 362.5]], [[250, 169, 420], [251.5, 178, 420.5], [256, 187, 420.5], [263.5, 194, 419.5]], [[273, 168, 369], [280, 185, 366.5], [286, 202, 362.5]]],
  ];
  for (const [k, q] of B.entries()) { const M = remendo(...q, { W, H }), rel = (x, y) => 0.0022 * Math.exp(-(((x - 0.02 - y * 0.25) / 0.0035) ** 2)) + 0.0026 * Math.exp(-(((x - 0.052 - y * 0.3) / 0.0045) ** 2)) - 0.0012 * Math.exp(-(((x - 0.036 - y * 0.28) / 0.0014) ** 2)) + 0.0024 * Math.exp(-(((x - 0.13 + y * 0.2) / 0.005) ** 2)); const c = chapa(R, M, { w: 0.0058, a: 0.0056, esp: 0.0032, bisel: 0.011, alto: 0.0036, aresta: 0.005, rel, f: { perfil: BISEL } }); L.push(c); fr.push(moldura([[W * 0.05, H * 0.8], [W * 0.05, H * 0.45, 1], [W * 0.075, H * 0.2, 1], [W * 0.2, H * 0.16, 1], [W * 0.42, H * 0.2]], (x, y, h) => M(x, y, h + 0.0034), { w: 0.0024, a: 0.002, perfil: BISEL, fechado: false, ponta: 6 })); void k; }
  // argola grossa pendurada no queixo do oni
  const N = vn([0.8, 0.59, 0.1]), c0 = va(W3(271.5, 166.5, 395), vm(N, 0.004)); fr.push(torus(0.0275, 0.0056, { segments: 56, sides: 16 }).align(N, c0));
  return { placa: junta(L, 'placa'), friso: join([junta(L, 'friso'), ...fr]) };
});
/* cordão trançado que sai de trás do arco e cai na frente do ombro, com a ponta desfiada */
const cordaoOmbro = cache('oni-cordao-ombro', { v: 3 }, () => {
  const P = [[0.176, 1.765, 0.072], [0.19, 1.752, 0.094], [0.196, 1.724, 0.112], [0.194, 1.69, 0.124], [0.19, 1.655, 0.131], [0.187, 1.625, 0.134]], R = rng(4), L = [tranca(P, { r: 0.0078 })];
  for (let i = 0; i < 16; i++) { const a = R.range(0, TAU), q = R.range(0, 0.004), l = R.range(0.02, 0.04); L.push(tube([0, 0.35, 0.7, 1].map((t) => [0.187 + Math.cos(a) * q * (1 + t), 1.627 - l * t, 0.134 + Math.sin(a) * q * (1 + t) + 0.002 * Math.sin(t * 5 + i), 0.0014 * (1 - 0.6 * t)]), { segments: 5, steps: 6, caps: true })); }
  L.push(torus(0.0072, 0.0026, { segments: 20, sides: 8 }).move(0.187, 1.63, 0.134));
  return join(L);
});
/* manga: camada preta larga, que abre em cima do cotovelo, e punho vermelho saindo de dentro. a dá a volta no braço, v vai do ombro (0) à ponta (1) */
const EIXO_M = [[0.148, 1.69, -0.012], [0.184, 1.6, -0.024], [0.226, 1.5, -0.03], [0.266, 1.4, -0.028]], RAIO_M = [[0, 0.07, 0.084], [0.3, 0.05, 0.098], [0.6, 0.051, 0.112], [0.74, 0.056, 0.118], [0.8, 0.062, 0.121], [1, 0.08, 0.126]], RAIO_P = [[0.5, 0.05, 0.074], [0.8, 0.07, 0.082], [0.93, 0.086, 0.086], [1, 0.09, 0.09]];
const eixoM = curve(EIXO_M);
const naManga = (raios, ruga) => (a, v, h = 0) => { const q = clamp(v, 0, 1), p = va(eixoM.at(q), vm(vn(eixoM.tangent(q)), (v - q) * eixoM.length)), T = vn(eixoM.tangent(q)), Z = [0, 0, 1], X = vn(vx(T, Z)), [rx, rz] = lerTab(raios, q), s = Math.sin(a), k = Math.cos(a), n = vn(va(vm(X, -k / rx), vm(Z, s / rz))); return va(p, va(va(vm(X, -k * rx), vm(Z, s * rz)), vm(n, ruga(a, v, k) + h))); };
const preta = naManga(RAIO_M, (a, v, k) => 0.007 * dobra(a * 1.3 + v * 1.5, v * 5.5 - 0.7 * k, 5) + 0.007 * dobra(a * 2.4 - v * 3, v * 2.2, 9) * S01(0.2, 0.7, v) + 0.003 * noise(a * 3, v * 9, 1) - 0.004 + 0.006 * S01(0.6, 0.8, v) * Math.sin(a * 5 + 2));
const punho = naManga(RAIO_P, (a, v) => 0.009 * dobra(a * 3.1 + v * 1.2, v * 1.6, 3) + 0.002 * noise(a * 3, v * 9, 6) - 0.003);
const manga = cache('oni-manga', { EIXO_M, RAIO_M, RAIO_P, v: 3 }, () => {
  const nu = 132, fimP = (a) => 0.79 + 0.045 * Math.sin(a + 0.4) + 0.012 * noise(Math.cos(a) * 2, Math.sin(a) * 2, 3), fim = (a) => 0.925 + 0.04 * (1 - Math.cos(a)) + 0.012 * noise(Math.cos(a) * 2, Math.sin(a) * 2, 8), G = (n, m, f) => gridSurface(n, m, f, { wrapU: true });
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
const chamas = cache('oni-chamas-manga', { EIXO_M, RAIO_M, v: 2 }, () => bordado('mangaE', mangaF, { c: [80 / 334, 486 / 334], alto: 0.6, base: 0.0022 }));
const pares = (m) => join([m, espelha(m)]);
// a ombreira inteira vira um pouco para a frente, para o oni aparecer também no quadro de frente
const viraSode = (m, l = 1) => m.move(-0.21 * l, 0, 0.004).rotate(0, -19 * l, 0).move(0.226 * l, 0, -0.004);
function ombros() {
  add('Ombreiras', pares(viraSode(sode.placa)), MT.peito); add('Lâminas das ombreiras', pares(laminas.placa), MT.lilas); add('Frisos das ombreiras', pares(join([viraSode(sode.friso), laminas.friso])), MT.ouro);
  for (const [n, l] of [['esquerdo', 1], ['direito', -1]]) oniDourado('Oni do ombro ' + n, (m) => { const q = m.scale([0.98, 0.86, 1.05]).rotate(-7, 0, 0).rotate(0, 72, 0).move(...W3(245.6, 137, 401)); return l > 0 ? q : espelha(q); });
  add('Cordões dos ombros', pares(cordaoOmbro), MT.corda);
  add('Mangas', pares(manga.pano), MT.pano); add('Punhos das mangas', pares(manga.punho), MT.trapo); add('Debrum das mangas', pares(manga.debrum), MT.laca); add('Nuvens das mangas', join([pares(manga.nuvens), chamas]), MT.bordado);
}
