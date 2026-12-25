/* ---------- óculos, balaclava, jugular e microfone ---------- */
/* óculos de proteção */
const oc = (() => { const P = [[-0.0892, 0, 0.0955], [-0.0885, 0, 0.113], [-0.0842, 0, 0.1315], [-0.0745, 0, 0.1495], [-0.0605, 0, 0.1632], [-0.0405, 0, 0.1727], [-0.02, 0, 0.1772], [0, 0, 0.1785], [0.02, 0, 0.1772], [0.0405, 0, 0.1727], [0.0605, 0, 0.1632], [0.0745, 0, 0.1495], [0.0842, 0, 0.1315], [0.0885, 0, 0.113], [0.0892, 0, 0.0955]], C = curvaN(P, 110); const N = C.map((p, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], t = vn(vs(b, a)); return vn(vx(t, [0, 1, 0])); }); const T = trilho(C, N, { alisa: 4 }), m = T.L / 2;
  const T2 = { ...T, L: T.L, meio: m, inclina: (p) => p }; const p = (u, y, off) => { const q = T.p(u + m, y - 0.0, off); return [q[0], q[1], q[2] - 0.003 + 0.27 * (y - 1.706)]; }; return { m, p, veste: (g, off = 0) => g.warp((v) => p(v.x, v.y, v.z + off)), base: (u, y, off = 0) => { const B = T.base(u + m, y, off); B[14] += 0.27 * (y - 1.706) - 0.003; return B; } }; })();
const OCT = 1.7262, ocF = (() => { const H = [[0, 0], [0.03, -0.0002], [0.062, -0.0018], [0.0985, -0.0048], [0.1165, -0.0112], [0.1228, -0.0202], [0.1222, -0.034], [0.1165, -0.0472], [0.1062, -0.0528], [0.0695, -0.0638], [0.0424, -0.0722], [0.0325, -0.073], [0.025, -0.0676], [0.0185, -0.0575], [0.0118, -0.0458], [0.006, -0.0412], [0, -0.0402]]; const L = [...H, ...H.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, y + OCT]); return shape(smooth2(L, 6, true)); })();
function oculos() {
  const quadro = mat('plastic', { color: '#3a3b40', rough: 0.36 }).layer('edgewear', { amount: 0.16, color: '#7d7e83', metal: 0, rough: 0.4 }).layer('scratch', { amount: 0.2 }), borr = mat('rubber', { color: '#18181a' });
  const anel = (a, b, e, bv, edge = 0.0055) => extrudeShape(ocF.offset(a).subtract(ocF.offset(b)), e, { bevel: bv, bevelSegments: 3 }).refine({ edge });
  addO('Aro dos óculos', join([oc.veste(anel(0, -0.0048, 0.0075, 0.0016)), oc.veste(anel(-0.0034, -0.0062, 0.003, 0.0006), 0.0012)]), quadro);
  addO('Corpo dos óculos', join([oc.veste(anel(-0.0008, -0.0068, 0.0165, 0.0016, 0.0065), -0.0108), oc.veste(anel(-0.0022, -0.0078, 0.0085, 0.0028, 0.0065), -0.0215)]), borr);
  // respiros em cima e embaixo do corpo
  const rs = []; for (let k = -5; k <= 5; k++) { const u = k * 0.0155; rs.push(oc.veste(box(0.0095, 0.0022, 0.0062, { seg: [3, 1, 2], round: 0.0008 }).move(u, OCT - 0.0007 - 0.00022 * k * k, -0.0105))); } addO('Respiros dos óculos', join(rs), mat({ color: '#0b0b0c', rough: 0.9 }));
  const vidro = mat({ color: '#0b0806', rough: 0.05, alpha: 0.9 }).glsl('float y = (P.y - 1.6915) / 0.038, a = smoothstep(-0.9, 0.7, y) * smoothstep(0.085, 0.0, abs(P.x)); s.color = mix(vec3(0.0035, 0.0032, 0.0035), vec3(0.055, 0.021, 0.006), a * 0.8); s.alpha = mix(0.965, 0.86, a); s.rough = 0.2 + 0.05 * fbm(P * 60.0);').phys({ clearcoat: 0.25, clearcoatRoughness: 0.22, alpha: 'blend' });
  // lente: grade lisa entre o arco de cima e o de baixo (com o recorte do nariz), curva suave
  const lf = pontilha(ocF.offset(-0.0036).outer, 0.0012), xm = Math.max(...lf.map((p) => p[0])) - 0.0002, cort = (x, cimaL) => { let q = null; for (let i = 0; i < lf.length; i++) { const a = lf[i], b = lf[(i + 1) % lf.length]; if ((a[0] - x) * (b[0] - x) > 0 || a[0] === b[0]) continue; const y = lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); if (q === null || (cimaL ? y > q : y < q)) q = y; } return q; };
  const nu = 96, nv = 26, L0 = gridSurface(nu, nv, (i, j) => { const x = xm * Math.sin((i / nu - 0.5) * PI), y0 = cort(x, false) ?? 1.7, y1 = cort(x, true) ?? 1.7; return [x, lerp(y0, y1, j / nv), 0.0009 * Math.cos(x / xm * PI / 2)]; });
  addO('Lente dos óculos', oc.veste(L0, 0.0014), vidro);
  const T = []; for (const s of [1, -1]) { const B = oc.base(s * 0.1262, OCT - 0.0285, -0.0045); T.push(box(0.0118, 0.0335, 0.0125, { round: 0.0026, roundSeg: 4 }).transform(B).group('*'), box(0.0065, 0.0315, 0.0045, { round: 0.0014 }).move(0, 0, 0.0066).transform(B).group('*')); for (let k = -4; k <= 4; k++) T.push(box(0.0092, 0.0016, 0.0024, { round: 0.0006 }).move(s * 0.001, k * 0.0036, 0.0072).transform(B).group('*'));
    const c = [[0.0905, OCT - 0.0285, 0.0975], [0.0912, OCT - 0.0285, 0.0865], [0.0902, OCT - 0.0285, 0.068], [0.0885, OCT - 0.03, 0.045], [0.0865, OCT - 0.029, 0.02]].map(([x, y, z]) => [s * x, y, z]), nn = [[s, 0, 0.12], [s, 0, 0.02], [s, 0, 0]], TT = trilho(curvaN(s > 0 ? c : [...c].reverse(), 40), entre(s > 0 ? nn : [...nn].reverse(), 40), { alisa: 4 }); T.push(TT.veste(estufa(tira(0, TT.L, 0, 0.0335, 0.0026, { edge: 0.005 }), 0.009, 0.0008)).group('fita')); }
  addO('Presilhas e elástico dos óculos', join(T), { '*': borr, fita: fita({ passo: 0.009, trava: 0, color: '#26272b' }) });
}
/* balaclava: tecido elástico por cima do rosto, com a abertura dos olhos */
const abre = (v) => { // > 0 onde tem pano
  const x = Math.abs(v.x), baixo2 = lerp(1.6655, 1.6512, S01(0.006, 0.031, x)) + 0.0145 * S01(0.05, 0.078, x), cima2 = 1.7365 - 0.4 * x * x, lado2 = lerp(0.1, 0.112, S01(1.664, 1.684, v.y)); return Math.max(baixo2 - v.y, v.y - cima2, (lado2 - v.z) * 0.8); };
const DOBRAS = [[1.6085, 0.012, 0.0036, 0.0062, 2.6], [1.588, -0.02, 0.0046, 0.0074, 0.4], [1.566, 0.016, 0.0042, 0.007, 3.9], [1.5475, -0.012, 0.0046, 0.0068, 1.7], [1.53, 0.012, 0.004, 0.006, 5.2]]; // altura, inclinação, relevo, largura, fase de cada dobra do pescoço
const balaP = cache('op-bala', [ops, DOBRAS, 14], () => { const caixa = sdf.box(0.26, 0.42, 0.34).at(0, 1.69, 0.04), gola0 = sdf.fn((x, y, z) => (Math.hypot(x, z + 0.012 - 0.28 * (y - 1.5)) - (0.0815 + 0.13 * S01(1.555, 1.592, y))) * 0.6, [[-0.13, 1.47, -0.14], [0.13, 1.9, 0.22]]), cab = sdf.mesh(casca).and(caixa).and(gola0, { round: 0.004 });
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
// forma final: desce e recua com a ficha; na nuca o pano sobra num rolo com pregas atravessadas [x da imagem de costas, altura em cm]
const NUCA = [[[[-7.4, 165.6], [-4.6, 166], [-1.6, 166.5], [1.4, 167.1]], 2.2, 0.0085], [[[2, 166.4], [4.6, 166.3], [7.2, 165.5]], 1.7, 0.008]];
const balaV = cache('op-bala-final', [ops, DOBRAS, NUCA, 10], () => { const fino = balaP.refine({ edge: 0.0019, sel: (v) => v.z < 0.025 && v.y > 1.6 && v.y < 1.712, limit: 320000 });
  let m = fino.warp((v) => { const p = mapaF([v.x, v.y, v.z]), r = Math.hypot(p[0], p[2] - 0.02) || 1, k = 0.0168 * S01(1.6, 1.63, p[1]) * S01(1.685, 1.668, p[1]) * S01(0.02, -0.03, p[2]); return [p[0] + p[0] / r * k * 0.5, p[1], p[2] + (p[2] - 0.02) / r * k]; });
  m = m.relax(8, { strength: 0.5, sel: (v) => v.z < 0.01 && v.y > 1.605 && v.y < 1.692 });
  const b = bvhOf(m), lin = NUCA.map(([L, mm, w]) => [L.map(([x, y]) => b.raycast([-x / 100, y / 100, -0.4], [0, 0, 1])?.p ?? [-x / 100, y / 100, -0.05]), mm / 1000, w, { ponta: 0.42, as: 0.8 }]);
  return risca(m, lin).relax(10, { strength: 0.5, sel: (v) => v.z < 0.01 && v.y > 1.61 && v.y < 1.69 }); });
function balaclava() {
  const pano = mat('knit', { color: '#1c1c1f' }), g = mat('fabric', { color: '#1d1d20', color2: '#26262a', size: 0.0008, depth: 0.5 }).glsl('float a = fbm(P * 30.0); s.color *= 0.88 + 0.22 * a; s.rough = 0.88;');
  addFixa('Balaclava', balaV.solidify(0.0011), g);
  const t = balaV.topo, bd = []; // bainha na abertura dos olhos
  const linha = []; for (let i = 0; i < balaP.nV; i++) { const p = balaP.p(i); if (Math.abs(abre({ x: p[0], y: p[1], z: p[2] })) < 0.0006 && p[2] > 0.07) linha.push(mapaF(p)); }
  const c = [0, linha.reduce((a, p) => a + p[1], 0) / linha.length]; linha.sort((a, b) => Math.atan2(a[1] - c[1], a[0]) - Math.atan2(b[1] - c[1], b[0])); const fila = linha.filter((p, i) => i === 0 || vdist(p, linha[i - 1]) > 0.0002);
  const cc = curve(fila.filter((_, i) => i % 3 === 0), { closed: true, kind: 'smooth' }).points(160); addFixa('Bainha da balaclava', tube(cc.map((p) => va(p, vm(vn([p[0] * 2.5, 0, 0.14]), 0.0006))), { radius: 0.0016, segments: 10, closed: true }), g);
}
function rosto() { // só o que aparece: região dos olhos e do nariz
  const pele = h.skin.clip((v) => Math.min(v.z - 0.045, v.y - 1.63, 1.762 - v.y)); addF('Rosto', pele, mat('skin', { color: '#94694c', oil: 0.28 }));
  if (h.eyes) { const o = [0.031, 1.7016, 0.126], q = mapaF(o); addFixa('Olhos', h.eyes.warp((v) => [v.x, v.y + q[1] - o[1], v.z + q[2] - o[2]]), mat('eye', { iris: '#3a2415' })); }
}
/* jugular, tiras e microfone */
function jugular() {
  const b = bvhOf(balaV.solidify(0.0011)), cola = (p, off = 0.0016) => { const q = b.closest(p), n = vn(vs(p, q.p)); return { p: va(q.p, vm(n, off)), n }; }, M = { '*': plastico({ rough: 0.45 }), fita: fita({ passo: 0.03 }), metal: metalEsc(), linha: matsBolso().vivo };
  const caminho = (pts, n = 60, off = 0.0016, alisa = 10) => { const c = curvaN(pts, n).map((p) => cola(p, off)); return trilho(c.map((q) => q.p), c.map((q) => q.n), { alisa }); };
  const T = [], larg = 0.0155;
  // tira que sai de trás da nuca, passa por baixo da orelha e segura o queixo
  const lado = [[0, 1.6425, -0.066], [0.03, 1.6415, -0.062], [0.055, 1.6385, -0.044], [0.072, 1.6352, -0.012], [0.074, 1.6305, 0.022], [0.069, 1.6215, 0.056], [0.0585, 1.6105, 0.086]], volta = caminho([...lado.slice(1).reverse().map(([x, y, z]) => [-x, y, z]), ...lado], 140, 0.0022, 70); T.push(volta.veste(tira(0, volta.L, 0, larg, 0.002, { edge: 0.005 })).group('fita'));
  for (const s of [1, -1]) { // da frente do capacete, colada no rosto, até encontrar a queixeira
    const c2 = [[0.087, 1.703, 0.0765], [0.083, 1.681, 0.0815], [0.0775, 1.659, 0.0835], [0.0705, 1.638, 0.0855], [0.0625, 1.619, 0.0885], [0.0565, 1.606, 0.0925]].map(([x, y, z]) => [s * x, y, z]), t2 = caminho(s > 0 ? c2.reverse() : c2); T.push(t2.veste(tira(0, t2.L, 0, 0.0118, 0.002, { edge: 0.006 })).group('fita'));
    const fz = (t, u, w, e = 0.0025) => { T.push(passador(w, 0.0075).transform(t.base(u, 0, e)).group('*')); }; fz(volta, s > 0 ? volta.L * 0.9 : volta.L * 0.1, larg); fz(t2, s > 0 ? t2.L * 0.46 : t2.L * 0.54, 0.0118);
    // presilha escada na nuca, pendurada na beira do capacete
    const z = vn([s * 0.52, -0.08, -0.85]), up = vn(vs([s * -0.06, 1, 0], vm(z, vd([s * -0.06, 1, 0], z)))), x = vx(up, z), q = cola([s * 0.0605, 1.672, -0.052], 0.0068), Bn = [...x, 0, ...up, 0, ...z, 0, ...q.p, 1]; T.push(join([extrudeShape(shape([[-0.0118, 0.015], [0.0118, 0.015], [0.009, -0.015], [-0.009, -0.015]]).round(0.002).subtract(rect(0.0155, 0.0048, 0.001).move(0, 0.008), rect(0.0128, 0.0042, 0.001).move(0, -0.001), rect(0.0112, 0.0038, 0.001).move(0, -0.009)), 0.0038, { bevel: 0.001 })]).transform(Bn).group('*'), plana(rect(0.0145, 0.036, 0.001).move(0, 0.024), 0.002, { vert: true, edge: 0.006 }).transform(Bn).group('fita')); }
  // queixeira: faixa estreita com textura e cordão por baixo
  const qx = [[-0.0585, 1.6085, 0.084], [-0.051, 1.6015, 0.1045], [-0.0375, 1.5965, 0.1205], [-0.019, 1.5935, 0.13], [0, 1.5925, 0.133], [0.019, 1.5935, 0.13], [0.0375, 1.5965, 0.1205], [0.051, 1.6015, 0.1045], [0.0585, 1.6085, 0.084]], tq = caminho(qx, 80, 0.0024, 60); T.push(tq.veste(tira(0, tq.L, 0, 0.0148, 0.0026, { edge: 0.005 })).group('fita')); for (const l of [1, -1]) T.push(tube(Array.from({ length: 80 }, (_, i) => tq.p(0.003 + (tq.L - 0.006) * i / 79, l * 0.0058, 0.0026)), { radius: 0.0004, segments: 6 }).group('linha'));
  // fivela lateral da queixeira, dos dois lados
  for (const s of [1, -1]) { const u = s > 0 ? tq.L * 0.86 : tq.L * 0.14; T.push(box(0.0165, 0.0195, 0.0055, { round: 0.0018, roundSeg: 3 }).transform(tq.base(u, 0, 0.0035)).group('*'), box(0.0085, 0.0118, 0.003, { round: 0.0012 }).transform(tq.base(u, 0, 0.0068)).group('*'), parafuso(0.0022, 0.0009).transform(tq.base(u, -0.006, 0.0062)).group('metal')); }
  addFixa('Jugular', join(T), M);
  // microfone de haste: sai do plugue na frente do fone esquerdo e termina ao lado da boca
  const h0 = [0.1236, FO.y - 0.0152, FO.z + 0.0398], pts = [h0, [0.1222, h0[1] - 0.0062, h0[2] + 0.0085], [0.1115, 1.6385, 0.0745], [0.0965, 1.6195, 0.0965], [0.0815, 1.6055, 0.1135], [0.0682, 1.598, 0.1245]], Cm = curvaN(pts, 70), fim = Cm.at(-1), d = vn(vs(fim, Cm.at(-4)));
  const mic = [tube(Cm, { radius: 0.0016, segments: 12, caps: 'round' }).group('metal'), cylinder(0.0034, 0.0042, { segments: 24, bevel: 0.0007 }).rotate(0, 0, 90).move(h0[0] + 0.0004, h0[1], h0[2]).group('*')];
  const esp = sdf.ellipsoid(0.0085, 0.0118, 0.0085).displace((x, y, z) => 0.0004 * noise(x * 900, y * 900, z * 900), 0.0004).mesh({ res: 0.0011 }).align(d, va(fim, vm(d, 0.0045)));
  mic.push(esp.group('espuma'), lathe([[0.0021, -0.006], [0.0034, -0.0055], [0.0036, 0.002], [0.002, 0.003]], { segments: 24 }).align(d, va(fim, vm(d, -0.004))).group('*')); addFixa('Microfone', join(mic), { '*': plastico(), metal: mat('rubber', { color: '#1b1b1d' }), espuma: mat('rubber', { color: '#121213', rough: 0.95 }) });
  // cabos finos dos fones até o rádio
  for (const s of [-1]) { const bz = FO.z - 0.008, by = FO.y - 0.036, c = [[s * 0.1085, by + 0.002, bz], [s * 0.1115, by - 0.018, bz - 0.003], [s * 0.109, 1.596, bz - 0.01], [s * 0.102, 1.565, bz - 0.018], [s * 0.112, 1.534, bz - 0.03], [s * 0.121, 1.505, bz - 0.048], [s * 0.127, 1.482, bz - 0.06]]; addFixa('Cabo do fone ' + (s > 0 ? 'esquerdo' : 'direito'), tube(curvaN(c, 60), { radius: 0.0014, segments: 10, caps: 'round' }), mat('rubber', { color: '#141416' })); }
}
