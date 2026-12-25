/* ---------- fones, óculos, balaclava, jugular e microfone ---------- */
const ZY = (a) => a.map(([x, y]) => pxz(x, y)); // [z, y]
const placaX = (pts, x0, x1, b = 0.0012, raio = 0.0015) => { const m = extrudeShape((Array.isArray(pts) ? shape(ZY(pts)) : pts).round(raio), Math.abs(x1 - x0), { bevel: b, bevelSegments: 3 }); return m.rotate(0, -90, 0).move((x0 + x1) / 2, 0, 0); };
const DXF = 0.0085; // quanto a concha entra, medido na referência
const conchaC = shape(smooth2(ZY([[470, 462], [492, 424], [540, 406], [628, 404], [680, 426], [708, 482], [728, 556], [734, 616], [716, 672], [672, 708], [560, 714], [500, 696], [464, 650], [450, 592], [456, 520]]), 6, true));
const fonesV = cache('op-fones', 7, () => {
  const esfera = sdf.sphere(0.13).at(0.0145, 1.701, 0.038), corpo = (e) => sdf.extrude(conchaC.offset(e), 0.044, 0.0125).rotate(0, -90, 0).at(0.1215, 0, 0).and(esfera.offset(e), 0.006);
  const base = corpo(0), emenda = corpo(0.0011).and(sdf.box(0.0046, 0.2, 0.2).at(0.1165, 1.7, 0.04), 0.0008);
  const almof = sdf.extrude(conchaC.offset(-0.002), 0.026, 0.0115).rotate(0, -90, 0).at(0.0935, 0, 0).add(sdf.extrude(conchaC.offset(-0.0065), 0.012, 0.002).rotate(0, -90, 0).at(0.1035, 0, 0), 0.001).displace((x, y, z) => 0.0005 * noise(x * 60, y * 45, z * 45) + 0.00022 * Math.sin(Math.atan2(y - 1.7, z - 0.04) * 34), 0.0007);
  const abaixo = sdf.plane([0, 1, 0.06], 1.6805 + 0.0024); // metade de baixo mais funda, como no original
  const jan = (pts, r) => sdf.extrude(shape(ZY(pts)).round(r), 0.2, 0).rotate(0, -90, 0);
  const comum = base.sub(corpo(-0.0016).offset(0).sub(abaixo.offset(0)).sub(sdf.box(0.2, 0.2, 0.2)), 0);
  const L = base.sub(corpo(0.004).sub(corpo(-0.0018)).and(abaixo, 0.0008), 0.0012).add(emenda, 0.0004), janE = jan([[484, 524], [584, 514], [586, 606], [520, 622], [492, 602]], 0.0024), janD = jan([[532, 594], [634, 594], [630, 640], [538, 640]], 0.0018);
  const esq = L.sub(corpo(0.004).sub(corpo(-0.0016)).and(janE), 0.0009), dir = L.sub(corpo(0.004).sub(corpo(-0.002)).and(janD), 0.0009);
  return { esq: esq.mesh({ res: 0.0017 }).shade(45), dir: dir.mesh({ res: 0.0017 }).shade(45), almof: almof.mesh({ res: 0.0018 }) }; });
function fones() {
  const pl = plastico({ rough: 0.46, color: '#2b2c30' }), pr = plastico({ rough: 0.55, color: '#18181a' }), met = metalEsc(), esp = mat('leather', { color: '#19191b', dark: '#0c0c0d', size: 0.0016, rough: 0.55 }), M = { '*': pl, preto: pr, metal: met, arame: mat('steel', { color: '#26272a', rough: 0.5 }), fita: fita({ passo: 0.03 }) };
  const face = (y, z) => { const c = [0.0145, 1.701, 0.038]; return c[0] - DXF + Math.sqrt(Math.max(0, 0.13 ** 2 - (y - c[1]) ** 2 - (z - c[2]) ** 2)); };
  const noFone = (P) => P.map(([px, py]) => pxz(px, py)), sai = (px, py, off = 0) => { const [z, y] = pxz(px, py); return [Math.min(face(y, z), 0.1435 - DXF) + off, y, z]; };
  for (const s of [1, -1]) { const o = { scale: [s, 1, 1] }, o2 = { ...o, at: [-s * DXF, 0, 0] }, n = s > 0 ? ' esquerdo' : ' direito';
    add('Concha do fone' + n, s > 0 ? fonesV.esq : fonesV.dir, pl, o2); add('Almofada do fone' + n, fonesV.almof, esp, { ...o, at: [-s * DXF * 0.75, 0, 0] });
    // bloco do pivô no trilho, com os dois braços de arame
    const [pz, py] = pxz(546, 316), B = capLado.base(-pz, py, 0.0136), T = [];
    T.push(box(0.0325, 0.0325, 0.0125, { round: 0.0042, roundSeg: 5 }).move(0, 0, 0.006).transform(B).group('*'), box(0.0215, 0.0215, 0.0045, { round: 0.0036, roundSeg: 4 }).move(0, 0.0005, 0.0128).transform(B).group('*'), box(0.0225, 0.012, 0.0085, { round: 0.0022, roundSeg: 3 }).move(-0.001, 0.0205, 0.0035).transform(B).group('preto'));
    for (const x of [-0.0065, 0.0005, 0.007]) T.push(cylinder(0.0019, 0.0065, { segments: 18, bevel: 0.0004 }).move(x, 0.0275, 0.0035).transform(B).group('metal')); T.push(cylinder(0.0062, 0.0055, { segments: 32, bevel: 0.0009 }).rotate(90, 0, 0).move(-0.0195, -0.0065, 0.0055).transform(B).group('preto'), parafuso(0.003, 0.0012).move(-0.0195, -0.0065, 0.0082).transform(B).group('metal'));
    const topo = (px, py2) => { const [z, y] = pxz(px, py2); return capLado.p(-z, Math.max(y, 1.752), 0.019); };
    const fr = [topo(508, 352), sai(486, 400, 0.0035), sai(452, 470, 0.0005), sai(436, 540, -0.012), sai(438, 588, -0.019)], tr2 = [topo(580, 352), sai(640, 385, 0.0045), sai(700, 440, 0.0015), sai(732, 520, -0.011), sai(742, 580, -0.019)];
    for (const c of [fr, tr2]) { T.push(tube(curvaN(c, 40), { radius: 0.0015, segments: 12, caps: 'round' }).group('arame')); const f = c.at(-1); T.push(box(0.0095, 0.0175, 0.0085, { round: 0.0022, roundSeg: 3 }).move(f[0] - 0.0015, f[1] - 0.003, f[2]).group('preto'), parafuso(0.0021, 0.0009).rotate(0, 90, 0).move(f[0] + 0.0032, f[1] - 0.004, f[2]).group('metal')); }
    add('Braço do fone' + n, join(T), M, o); }
  // lado esquerdo: fita vertical com a caixa clara; lado direito: régua horizontal com botões
  const E = [], vF = [[612, 362], [613, 400], [614, 450], [612, 510], [610, 560]].map(([x, y], i) => { const q = sai(x, y, 0.0028); if (i === 0) { const t = capLado.p(-q[2], q[1], 0.0165); return t; } return q; });
  const TF = trilho(curvaN(vF, 40), entre([[1, 0.2, 0], [1, 0.1, 0], [1, 0, 0]], 40), { alisa: 6 }); E.push(TF.veste(tira(0, TF.L, 0, 0.0118, 0.002, { edge: 0.005 })).group('fita')); for (let k = 0; k < 4; k++) E.push(extrudeShape(rect(0.0028, 0.0092, 0.0008), 0.0014, { bevel: 0.0004 }).transform(TF.base(0.02 + k * 0.0055, 0, 0.0026)).group('preto'));
  const cxE = (px, py, w, hh, e, off = 0.0004) => { const [x, y, z] = sai(px, py, off); return box(e, hh, w, { round: 0.0022, roundSeg: 4 }).move(x + e / 2 - 0.001, y, z); };
  E.push(cxE(652, 588, 0.0375, 0.0272, 0.0072).group('*'), cxE(646, 592, 0.029, 0.0195, 0.0086).group('preto'), cylinder(0.0022, 0.0016, { segments: 24, bevel: 0.0003 }).rotate(0, 0, 90).move(...sai(690, 586, 0.0068)).group('metal'), cxE(535, 580, 0.0255, 0.004, 0.003).group('preto'));
  for (const [x, y] of [[640, 556], [664, 556]]) E.push(cxE(x, y, 0.0045, 0.0018, 0.0074).group('metal')); add('Caixa do fone esquerdo', join(E), M);
  const D = [cxE(582, 552, 0.0515, 0.0225, 0.0098).group('*'), cxE(582, 566, 0.0535, 0.0055, 0.0112).group('*'), cxE(577, 545, 0.0385, 0.0062, 0.0112).group('preto'), cxE(519, 556, 0.0062, 0.0145, 0.0116).group('metal'), cxE(634, 546, 0.0045, 0.0045, 0.0112).group('metal'), cxE(649, 546, 0.0035, 0.0035, 0.0112).group('metal'), cxE(585, 618, 0.0335, 0.0125, 0.0022, -0.0022).group('preto'), cxE(585, 618, 0.0262, 0.0078, 0.0032, -0.0022).group('janela')];
  for (const [x, w] of [[527, 0.0032], [643, 0.0032]]) D.push(cxE(x, 612, w, 0.0215, 0.0062, -0.0012).group('*')); D.push(cxE(585, 643, 0.0452, 0.0034, 0.0056, -0.0022).group('*'));
  for (const [x, y] of [[505, 640], [664, 640]]) D.push(cylinder(0.0034, 0.0055, { segments: 28, bevel: 0.0007 }).rotate(0, 0, 90).move(...sai(x, y, -0.0035)).group('preto')); D.push(cxE(598, 420, 0.0032, 0.0032, 0.0012, 0).group('metal')); add('Régua do fone direito', join(D), { '*': pl, preto: pr, metal: met, janela: mat({ color: '#0c0d0f', rough: 0.14 }).phys({ clearcoat: 1 }) }, { scale: [-1, 1, 1] });
}
/* óculos de proteção */
const oc = (() => { const P = [[-0.0885, 0, 0.113], [-0.0842, 0, 0.1315], [-0.0745, 0, 0.1495], [-0.0605, 0, 0.1632], [-0.0405, 0, 0.1727], [-0.02, 0, 0.1772], [0, 0, 0.1785], [0.02, 0, 0.1772], [0.0405, 0, 0.1727], [0.0605, 0, 0.1632], [0.0745, 0, 0.1495], [0.0842, 0, 0.1315], [0.0885, 0, 0.113]], C = curvaN(P, 90); const N = C.map((p, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], t = vn(vs(b, a)); return vn(vx(t, [0, 1, 0])); }); const T = trilho(C, N, { alisa: 4 }), m = T.L / 2;
  const T2 = { ...T, L: T.L, meio: m, inclina: (p) => p }; const p = (u, y, off) => { const q = T.p(u + m, y - 0.0, off); return [q[0], q[1], q[2] - 0.11 * (y - 1.7) * 1.0]; }; return { m, p, veste: (g, off = 0) => g.warp((v) => p(v.x, v.y, v.z + off)), base: (u, y, off = 0) => { const B = T.base(u + m, y, off); B[14] -= 0.11 * (y - 1.7); return B; } }; })();
const ocF = (() => { const H = [[0, 0.0345], [0.03, 0.0343], [0.062, 0.0325], [0.092, 0.029], [0.1065, 0.0258], [0.1105, 0.019], [0.1085, -0.008], [0.1062, -0.0245], [0.1005, -0.031], [0.072, -0.0405], [0.048, -0.0478], [0.0385, -0.0478], [0.0305, -0.0425], [0.02, -0.0285], [0.0125, -0.0178], [0.006, -0.0122], [0, -0.0108]]; const L = [...H, ...H.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, y + 1.7035]); return shape(smooth2(L, 6, true)); })();
function oculos() {
  const quadro = mat('plastic', { color: '#3a3b40', rough: 0.36 }).layer('edgewear', { amount: 0.16, color: '#7d7e83', metal: 0, rough: 0.4 }).layer('scratch', { amount: 0.2 }), borr = mat('rubber', { color: '#18181a' });
  const anel = (a, b, e, bv, edge = 0.0055) => extrudeShape(ocF.offset(a).subtract(ocF.offset(b)), e, { bevel: bv, bevelSegments: 3 }).refine({ edge });
  add('Aro dos óculos', join([oc.veste(anel(0, -0.0048, 0.0075, 0.0016)), oc.veste(anel(-0.0034, -0.0062, 0.003, 0.0006), 0.0012)]), quadro);
  add('Corpo dos óculos', join([oc.veste(anel(-0.0008, -0.0068, 0.0165, 0.0016, 0.0065), -0.0108), oc.veste(anel(-0.0022, -0.0078, 0.0085, 0.0028, 0.0065), -0.0215)]), borr);
  // respiros em cima e embaixo do corpo
  const rs = []; for (let k = -5; k <= 5; k++) { const u = k * 0.0155; rs.push(oc.veste(box(0.0095, 0.0022, 0.0062, { seg: [3, 1, 2], round: 0.0008 }).move(u, 1.7035 + 0.0338 - 0.0000085 * 0 - 0.00065 * (k * 0.62) ** 2 * 0.62, -0.0105))); } add('Respiros dos óculos', join(rs), mat({ color: '#0b0b0c', rough: 0.9 }));
  const vidro = mat({ color: '#0b0806', rough: 0.05, alpha: 0.9 }).glsl('float y = (P.y - 1.7035) / 0.045, a = smoothstep(-0.9, 0.7, y) * smoothstep(0.085, 0.0, abs(P.x)); s.color = mix(vec3(0.0035, 0.0032, 0.0035), vec3(0.055, 0.021, 0.006), a * 0.8); s.alpha = mix(0.965, 0.86, a); s.rough = 0.045 + 0.05 * fbm(P * 60.0);').phys({ clearcoat: 1, clearcoatRoughness: 0.03, alpha: 'blend' });
  // lente: grade lisa entre o arco de cima e o de baixo (com o recorte do nariz), curva suave
  const lf = pontilha(ocF.offset(-0.0036).outer, 0.0012), xm = Math.max(...lf.map((p) => p[0])) - 0.0002, cort = (x, cimaL) => { let q = null; for (let i = 0; i < lf.length; i++) { const a = lf[i], b = lf[(i + 1) % lf.length]; if ((a[0] - x) * (b[0] - x) > 0 || a[0] === b[0]) continue; const y = lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); if (q === null || (cimaL ? y > q : y < q)) q = y; } return q; };
  const nu = 96, nv = 26, L0 = gridSurface(nu, nv, (i, j) => { const x = xm * Math.sin((i / nu - 0.5) * PI), y0 = cort(x, false) ?? 1.7, y1 = cort(x, true) ?? 1.7; return [x, lerp(y0, y1, j / nv), 0.0009 * Math.cos(x / xm * PI / 2)]; });
  add('Lente dos óculos', oc.veste(L0, 0.0014), vidro);
  const T = []; for (const s of [1, -1]) { const B = oc.base(s * 0.1125, 1.7025, -0.0045); T.push(box(0.0125, 0.0395, 0.0125, { round: 0.0026, roundSeg: 4 }).transform(B).group('*'), box(0.0065, 0.0315, 0.0045, { round: 0.0014 }).move(0, 0, 0.0066).transform(B).group('*')); for (let k = -4; k <= 4; k++) T.push(box(0.0092, 0.0016, 0.0024, { round: 0.0006 }).move(s * 0.001, k * 0.0036, 0.0072).transform(B).group('*'));
    const c = [[0.0905, 1.7025, 0.109], [0.0912, 1.7035, 0.092], [0.0902, 1.7055, 0.07], [0.0885, 1.7075, 0.045], [0.0865, 1.7085, 0.02]].map(([x, y, z]) => [s * x, y, z]), nn = [[s, 0, 0.12], [s, 0, 0.02], [s, 0, 0]], TT = trilho(curvaN(s > 0 ? c : [...c].reverse(), 40), entre(s > 0 ? nn : [...nn].reverse(), 40), { alisa: 4 }); T.push(TT.veste(estufa(tira(0, TT.L, 0, 0.0335, 0.0026, { edge: 0.005 }), 0.009, 0.0008)).group('fita')); }
  add('Presilhas e elástico dos óculos', join(T), { '*': borr, fita: fita({ passo: 0.009, trava: 0, color: '#26272b' }) });
}
/* balaclava: tecido elástico por cima do rosto, com a abertura dos olhos */
const abre = (v) => { // > 0 onde tem pano
  const x = Math.abs(v.x), baixo2 = lerp(1.6745, 1.6485, S01(0.004, 0.034, x)) + 0.007 * S01(0.048, 0.072, x), cima2 = 1.7365 - 0.4 * x * x, lado2 = lerp(0.083, 0.107, S01(1.664, 1.684, v.y)); return Math.max(baixo2 - v.y, v.y - cima2, (lado2 - v.z) * 0.8); };
const DOBRAS = [[1.6085, 0.012, 0.0036, 0.0062, 2.6], [1.588, -0.02, 0.0046, 0.0074, 0.4], [1.566, 0.016, 0.0042, 0.007, 3.9], [1.5475, -0.012, 0.0046, 0.0068, 1.7], [1.53, 0.012, 0.004, 0.006, 5.2]]; // altura, inclinação, relevo, largura, fase de cada dobra do pescoço
const balaV = cache('op-bala', [ops, DOBRAS, 13], () => { const caixa = sdf.box(0.26, 0.42, 0.34).at(0, 1.69, 0.04), gola0 = sdf.fn((x, y, z) => (Math.hypot(x, z + 0.012 - 0.28 * (y - 1.5)) - (0.0815 + 0.13 * S01(1.555, 1.592, y))) * 0.6, [[-0.13, 1.47, -0.14], [0.13, 1.9, 0.22]]), cab = sdf.mesh(casca).and(caixa).and(gola0, { round: 0.004 });
  const fech = sdf.mesh(cab.offset(0.024).mesh({ res: 0.0055 })).offset(-0.0217), justo = sdf.mesh(cab.offset(0.0085).mesh({ res: 0.0042 })).offset(-0.0062);
  // o fechamento largo vale na boca e no queixo; perto dos olhos o pano segue o rosto
  const cheio = sdf.fn((x, y, z) => { const a = fech.dist(x, y, z), b = justo.dist(x, y, z), k = S01(1.678, 1.655, y); return lerp(b, a, k); }, [[-0.12, 1.49, -0.12], [0.12, 1.88, 0.2]]);
  const m = cheio.and(sdf.box(0.3, 0.36, 0.34, 0.002).at(0, 1.685, 0.04)).mesh({ res: 0.0031 });
  // pano esticado entre a ponta do nariz e o queixo: a boca fica só insinuada
  const bm = bvhOf(m), nx = 33, ny = 40, X0 = -0.066, Y0 = 1.578, dx = 0.132 / (nx - 1), dy = 0.092 / (ny - 1), Z = Array.from({ length: nx }, (_, i) => Array.from({ length: ny }, (_, j) => { const q = bm.raycast([X0 + i * dx, Y0 + j * dy, 0.4], [0, 0, -1]); return q ? q.p[2] : 0; }));
  let E = Z.map((c) => { const H = []; c.forEach((z, j) => { while (H.length > 1 && (H.at(-1)[1] - H.at(-2)[1]) * (j - H.at(-2)[0]) <= (z - H.at(-2)[1]) * (H.at(-1)[0] - H.at(-2)[0])) H.pop(); H.push([j, z]); }); return c.map((_, j) => { let k = 0; while (k < H.length - 2 && H[k + 1][0] < j) k++; const a = H[k], b = H[k + 1]; return lerp(a[1], b[1], clamp((j - a[0]) / (b[0] - a[0]), 0, 1)); }); });
  for (let k = 0; k < 6; k++) E = E.map((c, i) => c.map((z, j) => 0.4 * z + 0.15 * ((E[i - 1] ?? c)[j] + (E[i + 1] ?? c)[j] + (c[j - 1] ?? z) + (c[j + 1] ?? z))));
  const estica2 = (x, y) => { const f = clamp((x - X0) / dx, 0, nx - 1.001), g = clamp((y - Y0) / dy, 0, ny - 1.001), i = Math.floor(f), j = Math.floor(g); return lerp(lerp(E[i][j], E[i + 1][j], f - i), lerp(E[i][j + 1], E[i + 1][j + 1], f - i), g - j); };
  const liso = m.warp((v) => { if (v.z < 0.08) return [v.x, v.y, v.z]; const k = 0.92 * S01(0.064, 0.05, Math.abs(v.x)) * S01(1.58, 1.592, v.y) * S01(1.668, 1.655, v.y); return [v.x, v.y, lerp(v.z, Math.max(v.z - 0.0012, estica2(v.x, v.y)), k)]; });
  return liso.clip((v) => Math.min(v.y - 1.512, abre(v))).displace((v) => { const a = Math.atan2(v.x, v.z - 0.02); let q = 0; for (const [y0, k, amp, w, f] of DOBRAS) { const t = v.y - (y0 + k * Math.cos(a - f) + 0.004 * noise(a * 1.1 + f, 2.2, f)), g = 0.45 + 0.55 * S01(-0.75, 0.5, Math.cos(a * 1 - f * 1.7)); q += amp * g * (t > 0 ? Math.exp(-((t / (w * 0.7)) ** 2)) : Math.exp(-((t / (w * 1.5)) ** 2))); }
    return q * S01(1.632, 1.604, v.y + 0.12 * Math.max(0, v.z - 0.02)) + 0.0006 * noise(v.x * 40, v.y * 40, v.z * 40); }); });
function balaclava() {
  const pano = mat('knit', { color: '#1c1c1f' }), g = mat('fabric', { color: '#1d1d20', color2: '#26262a', size: 0.0008, depth: 0.5 }).glsl('float a = fbm(P * 30.0); s.color *= 0.88 + 0.22 * a; s.rough = 0.88;');
  add('Balaclava', balaV.solidify(0.0011), g);
  const t = balaV.topo, bd = []; // bainha na abertura dos olhos
  const bv = bvhOf(balaV), linha = []; for (let i = 0; i < balaV.nV; i++) { const p = balaV.p(i); if (Math.abs(abre({ x: p[0], y: p[1], z: p[2] })) < 0.0006 && p[2] > 0.07) linha.push(p); }
  const c = [0, linha.reduce((a, p) => a + p[1], 0) / linha.length]; linha.sort((a, b) => Math.atan2(a[1] - c[1], a[0]) - Math.atan2(b[1] - c[1], b[0])); const fila = linha.filter((p, i) => i === 0 || vdist(p, linha[i - 1]) > 0.0002);
  const cc = curve(fila.filter((_, i) => i % 3 === 0), { closed: true, kind: 'smooth' }).points(160); add('Bainha da balaclava', tube(cc.map((p) => va(p, vm(vn([p[0] * 2.5, 0, 0.14]), 0.0006))), { radius: 0.0016, segments: 10, closed: true }), g);
}
function rosto() { // só o que aparece: região dos olhos e do nariz
  const pele = h.skin.clip((v) => Math.min(v.z - 0.045, v.y - 1.63, 1.762 - v.y)); add('Rosto', pele, mat('skin', { color: '#a9764f', oil: 0.35 }));
  if (h.eyes) add('Olhos', h.eyes, mat('eye', { iris: '#3a2415' }));
}
/* jugular, tiras e microfone */
function jugular() {
  const b = bvhOf(balaV.solidify(0.0011)), cola = (p, off = 0.0016) => { const q = b.closest(p), n = vn(vs(p, q.p)); return { p: va(q.p, vm(n, off)), n }; }, M = { '*': plastico({ rough: 0.45 }), fita: fita({ passo: 0.03 }), metal: metalEsc() };
  const caminho = (pts, n = 60, off = 0.0016) => { const c = curvaN(pts, n).map((p) => cola(p, off)); return trilho(c.map((q) => q.p), c.map((q) => q.n), { alisa: 8 }); };
  const T = [], larg = 0.0155;
  for (const s of [1, -1]) { const X = (a) => a.map(([px, py, x]) => { const [z, y] = pxz(px, py); return [s * x, y, z]; });
    // da nuca, por baixo da orelha, até a queixeira
    const c1 = X([[850, 700, 0.075], [760, 712, 0.085], [640, 735, 0.085], [520, 772, 0.08], [420, 812, 0.07], [340, 842, 0.052]]), t1 = caminho(s > 0 ? c1.reverse() : c1); T.push(t1.veste(tira(0, t1.L, 0, larg, 0.002, { edge: 0.006 })).group('fita'));
    // da frente do capacete, colada no rosto, até encontrar a de baixo
    const c2 = X([[446, 420, 0.1], [436, 520, 0.09], [432, 610, 0.085], [420, 700, 0.08], [388, 780, 0.066], [350, 822, 0.056]]), t2 = caminho(s > 0 ? c2.reverse() : c2); T.push(t2.veste(tira(0, t2.L, 0, 0.0125, 0.002, { edge: 0.006 })).group('fita'));
    const fz = (t, u, w, e = 0.0025) => { T.push(passador(w, 0.0075).transform(t.base(u, 0, e)).group('*')); }; fz(t1, s > 0 ? t1.L * 0.3 : t1.L * 0.7, larg); fz(t2, s > 0 ? t2.L * 0.42 : t2.L * 0.58, 0.0125);
    // presilha escada na nuca
    const n0 = X([[846, 660, 0.07]])[0], q = cola(n0, 0.004), z = q.n, up = vn(vs([0, 1, 0], vm(z, z[1]))), x = vx(up, z), Bn = [...x, 0, ...up, 0, ...z, 0, ...q.p, 1]; T.push(join([extrudeShape(shape([[-0.0125, 0.016], [0.0125, 0.016], [0.0095, -0.016], [-0.0095, -0.016]]).round(0.002).subtract(rect(0.0165, 0.005, 0.001).move(0, 0.0085), rect(0.0135, 0.0045, 0.001).move(0, -0.001), rect(0.012, 0.004, 0.001).move(0, -0.0095)), 0.0038, { bevel: 0.001 })]).transform(Bn).group('*'), plana(rect(0.0155, 0.04, 0.001).move(0, 0.026), 0.002, { vert: true, edge: 0.006 }).transform(Bn).group('fita')); }
  // queixeira: faixa larga com textura e cordão por baixo
  const qx = [[-0.054, 1.6095, 0.118], [-0.04, 1.603, 0.138], [-0.02, 1.5985, 0.151], [0, 1.597, 0.155], [0.02, 1.5985, 0.151], [0.04, 1.603, 0.138], [0.054, 1.6095, 0.118]], tq = caminho(qx, 60, 0.0018); T.push(tq.veste(estufa(tira(0, tq.L, 0, 0.0205, 0.0026, { edge: 0.0055 }), 0.012, 0.0007)).group('fita'));
  const cd = [[-0.056, 1.606, 0.108], [-0.042, 1.589, 0.122], [-0.02, 1.5815, 0.13], [0, 1.58, 0.132], [0.02, 1.5815, 0.13], [0.042, 1.589, 0.122], [0.056, 1.606, 0.108]], tc = caminho(cd, 60, 0.0022); T.push(tube(Array.from({ length: 60 }, (_, i) => tc.p(tc.L * i / 59, 0, 0)), { radius: 0.0021, segments: 12, caps: 'round' }).group('fita'));
  // fivela lateral da queixeira, dos dois lados
  for (const s of [1, -1]) { const u = s > 0 ? tq.L - 0.006 : 0.006; T.push(box(0.0165, 0.0215, 0.0055, { round: 0.0018, roundSeg: 3 }).transform(tq.base(u, 0, 0.0035)).group('*'), box(0.0085, 0.0125, 0.003, { round: 0.0012 }).transform(tq.base(u, 0, 0.0068)).group('*'), parafuso(0.0022, 0.0009).transform(tq.base(u, -0.0065, 0.0062)).group('metal')); }
  add('Jugular', join(T), M);
  // microfone de haste, do lado esquerdo
  const [az, ay] = pxz(470, 660), h0 = [0.1245 - DXF, ay, az], pts = [h0, [0.1115, ay - 0.0125, az + 0.012], [0.107, 1.6235, 0.098], [0.091, 1.6085, 0.124], [0.0725, 1.6025, 0.1455], [0.056, 1.6015, 0.158]], Cm = curvaN(pts, 70), fim = Cm.at(-1), d = vn(vs(fim, Cm.at(-4)));
  const mic = [tube(Cm, { radius: 0.0017, segments: 12, caps: 'round' }).group('metal'), cylinder(0.0062, 0.0085, { segments: 32, bevel: 0.0012 }).rotate(0, 0, 90).move(h0[0] - 0.0005, h0[1], h0[2]).group('*'), cylinder(0.0038, 0.0035, { segments: 24, bevel: 0.0006 }).rotate(0, 0, 90).move(h0[0] + 0.0055, h0[1], h0[2]).group('metal')];
  const esp = sdf.ellipsoid(0.0085, 0.0118, 0.0085).displace((x, y, z) => 0.0004 * noise(x * 900, y * 900, z * 900), 0.0004).mesh({ res: 0.0011 }).align(d, va(fim, vm(d, 0.0045)));
  mic.push(esp.group('espuma'), lathe([[0.0021, -0.006], [0.0034, -0.0055], [0.0036, 0.002], [0.002, 0.003]], { segments: 24 }).align(d, va(fim, vm(d, -0.004))).group('*')); add('Microfone', join(mic), { '*': plastico(), metal: mat('rubber', { color: '#1b1b1d' }), espuma: mat('rubber', { color: '#121213', rough: 0.95 }) });
  // cabos finos dos fones até o rádio
  for (const s of [-1]) { const [bz, by] = pxz(660, 706), c = [[s * (0.116 - DXF), by + 0.002, bz], [s * (0.121 - DXF), by - 0.02, bz - 0.004], [s * 0.112, 1.6, bz - 0.012], [s * 0.102, 1.565, bz - 0.02], [s * 0.112, 1.54, bz - 0.032], [s * 0.121, 1.522, bz - 0.05]]; add('Cabo do fone ' + (s > 0 ? 'esquerdo' : 'direito'), tube(curvaN(c, 60), { radius: 0.0014, segments: 10, caps: 'round' }), mat('rubber', { color: '#141416' })); }
}
