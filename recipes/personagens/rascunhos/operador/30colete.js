/* ---------- colete ---------- */
const tronco = cache('operador-tronco', [ops, 6, VB], () => enrolar(blusaV, (i) => blusaV.attrs.arm.data[i] < 0.02 && blusaV.P[3 * i + 1] < 1.5, 0.99, 1.47, { cz: 0.02, ym: 1.25, off: 0.03, alisa: 8 }));
const VT = tronco.volta, E0 = 0.0215, E1 = 0.0305; // faces de fora do painel macio e da placa da frente
// a mesma volta do tronco com a folga medida na horizontal (a altura não muda) e o alto do colete deitado para dentro
const peito = (() => { const T = tronco, p = (u, y, off = 0) => { const q = T.p(u, y, 0), n = T.n(u, y), l = Math.hypot(n[0], n[2]) || 1, k = off / (l * Math.max(0.8, l)), t = Math.max(0, y - 1.458); return [q[0] + n[0] * k, y, q[2] + n[2] * k - t * (q[2] > 0.02 ? 0.42 : -0.3) * S01(0, 0.06, Math.abs(q[2] - 0.02))]; };
  const n = (u, y) => vn(vx(vs(p(u + 0.006, y), p(u - 0.006, y)), vs(p(u, y + 0.008), p(u, y - 0.008))));
  return { p, n, volta: T.volta, veste: (m, off = 0) => m.warp((v) => p(v.x, v.y, v.z + off)), base: (u, y, off = 0, o = {}) => { let q = n(u, y); q = vn([q[0], q[1] * (o.tomba ?? 0.3), q[2]]); const up = vn(vs([0, 1, 0], vm(q, q[1]))), x = vx(up, q); return [...x, 0, ...up, 0, ...q, 0, ...p(u, y, off), 1]; } }; })();
// alça por cima do ombro: linha de centro [z, altura, |x|] tirada das vistas de lado, deitada na inclinação do trapézio e nunca dentro da blusa
const alcaOmbro = (s, L, folga, o = {}) => { const b = bvhOf(blusaV), C = curvaN(L.map(([z, y, x]) => [s * x, y, z]), 64), ds = [-0.024, -0.012, 0, 0.012, 0.024]; let K = [], P = [];
  C.forEach((c, i) => { const t = vn(vs(C[Math.min(63, i + 1)], C[Math.max(0, i - 1)])), dd = vn([0, -t[2], t[1]]), ok = ds.map((dx) => { const r = b.raycast(va([c[0] + dx, c[1], c[2]], vm(dd, 0.12)), vm(dd, -1)); return r ? [dx, 0.12 - r.d] : null; }).filter(Boolean), m = ok.length || 1, mx = ok.reduce((a, e) => a + e[0], 0) / m, mr = ok.reduce((a, e) => a + e[1], 0) / m, sx = ok.reduce((a, e) => a + (e[0] - mx) ** 2, 0) || 1;
    const k = ok.length > 2 ? clamp(ok.reduce((a, e) => a + (e[0] - mx) * (e[1] - mr), 0) / sx, -0.6, 0.6) : 0, r0 = mr - k * mx; K.push({ c, dd, k, r: ok.length ? r0 + Math.max(0, ...ok.map(([dx, r]) => r - r0 - k * dx)) * 0.8 + folga * Math.hypot(1, k) : -1 }); });
  for (let t = 0; t < 8; t++) K = K.map((q, i) => { const a = K[Math.max(0, i - 1)], e = K[Math.min(63, i + 1)]; return { ...q, k: 0.5 * q.k + 0.25 * (a.k + e.k) }; });
  K.forEach((q) => P.push(va(q.c, vm(q.dd, Math.max(0, q.r))))); if (o.fala) log(o.fala, 'alça sobe até', (1000 * Math.max(...K.map((q) => q.r))).toFixed(1), 'mm; vão até', (-1000 * Math.min(...K.map((q) => q.r))).toFixed(1), 'mm; inclina', K.filter((_, i) => i % 9 === 0).map((q) => (Math.atan(q.k) / DEG).toFixed(0)).join(' '));
  return trilho(P, K.map((q) => vn(vs(q.dd, [q.k * (o.inclina ?? 1), 0, 0]))), { alisa: 14 }); };
const ALCA_COLETE = [[0.099, 1.479, 0.126], [0.079, 1.509, 0.127], [0.045, 1.5425, 0.129], [0.017, 1.558, 0.13], [-0.021, 1.568, 0.131], [-0.047, 1.567, 0.131], [-0.075, 1.555, 0.13], [-0.098, 1.533, 0.128], [-0.117, 1.5, 0.126]];
const ALCA_MOCHILA = [[0.102, 1.508, 0.128], [0.086, 1.529, 0.135], [0.065, 1.543, 0.141], [0.036, 1.561, 0.144], [0.017, 1.57, 0.145], [-0.011, 1.582, 0.147], [-0.049, 1.589, 0.149], [-0.076, 1.5795, 0.151], [-0.095, 1.5695, 0.152], [-0.119, 1.5525, 0.1495], [-0.14, 1.524, 0.1365], [-0.157, 1.4985, 0.1235]];
// painel macio em (volta, altura): cavas medidas nas três vistas da ficha, fundo quase encostando no cinturão; nas costas só passa dos ombros por trás da mochila
const espelha = (d) => shape([...d, ...d.filter(([x]) => x > 0).reverse().map(([x, y]) => [-x, y])]);
const MACIO = espelha([[0.1, 1.1035], [0.15, 1.1085], [0.19, 1.121], [0.22, 1.143], [0.236, 1.17], [0.236, 1.336], [0.2265, 1.3415], [0.2215, 1.357], [0.2175, 1.385], [0.216, 1.42], [0.2165, 1.45], [0.2095, 1.478], [0.1935, 1.505], [0.108, 1.5125], [0.0935, 1.4965], [0.07, 1.486], [0, 1.481]]).round(0.009);
const MACIO_T = espelha([[0.1, 1.1035], [0.15, 1.1085], [0.19, 1.121], [0.22, 1.143], [0.236, 1.17], [0.236, 1.324], [0.2, 1.335], [0.182, 1.352], [0.1765, 1.385], [0.173, 1.415], [0.1625, 1.436], [0.149, 1.4465], [0.1425, 1.47], [0.1465, 1.503], [0.108, 1.5085], [0.09, 1.49], [0, 1.485]]).round(0.009);
const PLACA = espelha([[0.122, 1.1035], [0.1235, 1.15], [0.1225, 1.3], [0.1175, 1.4], [0.1115, 1.4615], [0.1005, 1.4885]]).round(0.011);
const naPlaca = (m, off = 0) => m.warp((v) => { const q = peito.p(v.x, v.y, v.z + off); q[2] -= 0.0075 * S01(1.168, 1.112, v.y); return q; });
// a cinta lateral encosta no corpo no meio e passa por cima do painel nas pontas
const eCinta = (u) => lerp(0.0095, 0.0222, S01(0.056, 0.088, Math.abs(Math.abs(u) - VT / 4)));
const naLateral = (m, off = 0) => m.warp((v) => peito.p(v.x, v.y, v.z + off + eCinta(v.x)));
function colete() {
  const M = matsColete(), anel = (f, a, b) => f.offset(-a).subtract(f.offset(-b));
  const painel = (F, u0, nome) => { const T = [extrudeShape(F, 0.0165, { bevel: 0.0042, bevelSegments: 3 }).refine({ edge: 0.0105 }).displace((v) => 0.0017 * noise(v.x * 26, v.y * 21, v.z * 9 + u0)).move(0, 0, 0.0125).group('macio'), plana(anel(F, 0.0016, 0.0205), 0.0024, { edge: 0.0085 }).move(0, 0, 0.0198).group('lisa'), vivo(F.offset(-0.0006), 0.0192, 0.0023).group('vivo'), vivo(F.offset(-0.0006), 0.0062, 0.0021).group('sombra'), vivo(F.offset(-0.0213), 0.0212, 0.0007).group('sombra')]; add(nome, peito.veste((u0 ? join(T) : join(T).group((f) => f.y < 1.139, 'preto')).move(u0, 0, 0)), M); }; // na frente, o pé do painel some na sombra do cinturão
  painel(MACIO, 0, 'Colete frente'); painel(MACIO_T, VT / 2, 'Colete costas');
  // bolsa da placa: caixa mais alta no meio do peito, com viés claro na quina
  { const c = extrudeShape(PLACA, 0.0162, { bevel: 0.0058, bevelSegments: 4 }).refine({ edge: 0.0105 }).displace((v) => 0.0013 * noise(v.x * 24, v.y * 20, 5)).move(0, 0, E1 - 0.0081).group('base').group((f) => f.y < 1.1535, 'preto'); add('Placa do colete', naPlaca(join([c, plana(anel(PLACA, 0.0052, 0.0172), 0.0019, { edge: 0.0085 }).move(0, 0, E1 - 0.0006).group('lisa').group((f) => f.y < 1.1535, 'preto'), vivo(PLACA.offset(-0.0176), E1 + 0.0006, 0.0007).group('sombra'), vivo(PLACA.offset(0.0004), 0.0232, 0.0014).group('sombra')])), M); }
  // cinta lateral: base, quatro fitas e regulador na emenda; atrás ela some debaixo da mochila
  const lat = [], a0 = 0.1952, a1 = VT / 2 - 0.122; for (const s of [1, -1]) { const x0 = s > 0 ? a0 : -a1, x1 = s > 0 ? a1 : -a0, f = rect(a1 - a0, 0.1765, 0.006).move((x0 + x1) / 2, 1.2465); lat.push(naLateral(plana(f, 0.0056, { edge: 0.0095, b: 0.0018 })).group('base'), naLateral(vivo(f, 0.0052, 0.0018)).group('vivo'));
    lat.push(naLateral(tira(x0, x1, 1.3132, 0.0385, 0.0024), 0.0058).group('lisa')); for (const y of [1.2655, 1.2265, 1.1765]) lat.push(naLateral(estufa(tira(x0, x1, y, 0.0265), 0.038, 0.0012), 0.0058).group('fita'));
    const a = extrudeShape(rect(0.0225, 0.0475, 0.003).subtract(rect(0.0078, 0.0385, 0.001).move(-0.0054 * s, 0), rect(0.0032, 0.0385, 0.0008).move(0.0062 * s, 0)), 0.0046, { bevel: 0.0013, bevelSegments: 2 }).move(0, 0, 0.0023); lat.push(naLateral(a.refine({ edge: 0.008 }).move(uZ(peito, s, 0.1105, 1.3132), 1.3132, 0), 0.0084).group('cinza')); }
  add('Cinta lateral do colete', join(lat), M);
  // frente da placa: fileiras de fita, painel com vinco, campo do emblema e faixa do alto
  const f = [], np = (m, off = 0) => naPlaca(m, E1 + 0.0006 + off); for (let k = 0; k < 6; k++) f.push(np(estufa(tira(-0.1035, 0.1035, 1.1345 + k * 0.0378, 0.0252), 0.0345, 0.0014)).group(k ? 'fita' : 'escura'));
  f.push(np(plana(rect(0.2, 0.0545, 0.003).move(0, 1.3665), 0.0036, { edge: 0.009, b: 0.0013 })).group('base'), np(vivo(rect(0.1985, 0.053, 0.0025).move(0, 1.3665), 0.0034, 0.0009)).group('lisa'), np(plana(rect(0.0024, 0.049, 0.0004).move(-0.0118, 1.3665), 0.0008), 0.0036).group('sombra'));
  f.push(np(plana(rect(0.21, 0.0635, 0.003).move(-0.002, 1.4305), 0.0022, { edge: 0.009 })).group('velcro'), np(plana(rect(0.198, 0.0225, 0.0012).move(-0.0065, 1.4735), 0.0028, { edge: 0.0085 }), 0.0012).group('clara'), np(vivo(rect(0.196, 0.0205, 0.001).move(-0.0065, 1.4735), 0.0029, 0.0004), 0.0012).group('sombra'));
  for (const x of [-0.1015, 0.0975]) f.push(np(plana(rect(0.0095, 0.0625, 0.0012).move(x, 1.4305), 0.0024, { edge: 0.0085, vert: true }), 0.0016).group('lisa')); add('Frente do colete', join(f), M);
  // letras da ficha: altas, grossas e juntas
  const letrasSwat = (w, h) => { const L = textShape('S.W.A.T', { font: 'sans', size: h, spacing: -0.02, center: true }).offset(h * 0.018), b = L.bounds(), k = w / (b.max[0] - b.min[0]); return L.move(-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2).scale(k, 1); };
  // emblema do peito
  const e = emblema(0.17, 0.0605), pe2 = (m) => naPlaca(m.move(-0.004, 1.4332, 0), E1 + 0.0026);
  add('Emblema S.W.A.T', pe2(e.fundo.refine({ edge: 0.01 })), mat('fabric', { color: '#2a282b', color2: '#242225', size: 0.0009 }).decal({ shape: letrasSwat(0.121, 0.0305), at: baixa(peito.p(-0.0035, 1.4345, E1 + 0.0048)), normal: [0, 0.3, 1], color: '#f4f4f1', rough: 0.75, height: 0.0006 }).res(2));
  add('Borda do emblema', pe2(e.borda.refine({ edge: 0.008 })), mat('fabric', { color: '#4a4a4f', color2: '#5c5c61', size: 0.0012 }));
  // ombreiras: faixa acolchoada larga com a fita por cima e um passador atrás
  for (const s of [1, -1]) { const n = s > 0 ? ' esquerda' : ' direita', T = alcaOmbro(s, ALCA_COLETE, 0.0105, { fala: 'ombreira' + n }), L = T.L, P = [], b = rect(L * 0.99, 0.054, 0.006).move(L / 2, 0);
    P.push(T.veste(extrudeShape(b, 0.0155, { bevel: 0.0046, bevelSegments: 3 }).refine({ edge: 0.0105 }).displace((v) => 0.0012 * noise(v.x * 26, v.y * 30, 3))).group('macio'), T.veste(vivo(b.offset(-0.0012), 0.0064, 0.0018)).group('vivo'), T.veste(vivo(b.offset(-0.0012), -0.0056, 0.0018)).group('sombra'));
    P.push(T.veste(tira(0.012, L * 0.36, 0, 0.038), 0.0078).group('fita'), T.veste(tira(L * 0.64, L - 0.012, 0, 0.038), 0.0078).group('fita'), T.veste(tira(L * 0.34, L * 0.66, 0, 0.046, 0.003), 0.0078).group('lisa'));
    for (const k of [0.36, 0.64]) P.push(T.veste(extrudeShape(rect(0.0105, 0.0575, 0.002), 0.0188, { bevel: 0.0017, bevelSegments: 2 }).refine({ edge: 0.009 }).move(L * k, 0, 0.0018)).group('lisa'));
    add('Ombreira' + n, join(P), M); add('Fivela da ombreira' + n, fivela(0.038, { L: 0.05 }), M.cinza, pousa(T.base(L * 0.215, 0, 0.0098))); }
}
