/* ---------- barba, bigode e as guias da cabeleira (a cabeleira fica em 57juba.js, depois da capa): mechas guiadas pelas linhas medidas nas vistas de frente, lado e costas da folha ---------- */
const bRosto = bvhOf(ROSTO), PC = 18; // versão do cabelo
// normal de fora da cabeça num ponto (para deitar a mecha)
const nCab = (p) => { const c = [0, OY + 0.02, 0.03], q = bRosto.closest(p); return vn(va(vn(vs(p, [c[0], lerp(c[1], p[1], 0.6), c[2]])), vm(q.n ?? [0, 0, 0], 0.5))); };
// interpola entre guias: G = [[s, pontos, larg], ...] com o mesmo número de pontos
const guia = (G, s) => { let i = 0; while (i < G.length - 2 && G[i + 1][0] < s) i++; const a = G[i], b = G[i + 1], t = clamp((s - a[0]) / (b[0] - a[0]), 0, 1); return a[1].map((p, k) => vmx(p, b[1][k], t)); };
/* cada mecha: ponto da guia + onda de lado que cresce para a ponta; no fim ela sai da guia e enrola num arco (cacho = ângulo, raio = do arco) */
const solta = (R, L, { onda = 0.012, k = 1.6, vira = 0.02, corte = 1, espalha = 0, cacho = 0, raio = 0.05, fase = null } = {}) => {
  const c = curve(L), n = 21, f = fase === null ? R.range(0, 6.28) : fase + R.range(-0.55, 0.55), a = onda * R.range(0.6, 1.3), v = vira * R.range(-0.4, 1.2), q = k * R.range(0.8, 1.25), sai = [R.range(-1, 1) * espalha, R.range(-1, 1) * espalha, R.range(-1, 1) * espalha], P = [], N = [], ang = cacho * R.range(0.35, 1.15), r = raio * R.range(0.7, 1.3), t0 = ang ? clamp(corte - ang * r / c.length, 0.3, corte) : corte, lado = (fase === null ? R.range(-1, 1) : Math.sin(fase * 1.3 + 0.6) + R.range(-0.5, 0.5)) > 0 ? 1 : -1, sobe_ = R.range(0.1, 0.9);
  const em = (t) => { const p = c.at(t), T = vn(c.tangent(Math.min(t, 0.999))), o = nCab(p), B = vn(vx(T, o)), O = vx(B, T), g = S01(0.12, 0.7, t), e = S01(0.74, 1, t / corte); return [va(va(p, vm(sai, S01(0, 0.5, t))), va(vm(B, a * g * Math.sin(q * TAU * t + f) + (cacho ? 0 : v * e ** 1.6)), vm(O, a * 0.6 * g * Math.cos(q * TAU * t * 0.9 + f * 1.3)))), O]; };
  let fim = null; if (ang) { const [p, O] = em(t0), T = vn(vs(p, em(t0 - 0.03)[0])), B = vn(vx(T, O)), D = vn(va(vm(B, lado * Math.cos(sobe_)), vm(O, Math.sin(sobe_)))); fim = { p, T, D, O }; }
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * corte; if (!fim || t <= t0) { const [p, O] = em(t); P.push(p); N.push(O); } else { const w = (t - t0) / (corte - t0), x = ang * w, rr = r * (1 - 0.35 * w); P.push(va(fim.p, va(vm(fim.T, rr * Math.sin(x)), vm(fim.D, rr * (1 - Math.cos(x)))))); N.push(vn(vs(fim.O, vm(fim.T, 0.5 * vd(fim.O, fim.T))))); } }
  return [P, N];
};
// guias da cabeleira, lado esquerdo dele (+X): s de 0 (têmpora) a 1 (nuca, no meio). Três camadas: de cima (sai do alto, por trás da coroa), do meio e de baixo
const CIMA = [
  [-0.4, [[0.082, 1.992, 0.07], [0.096, 1.986, 0.024], [0.116, 1.96, -0.034], [0.134, 1.932, -0.098], [0.15, 1.91, -0.16], [0.16, 1.902, -0.22], [0.162, 1.922, -0.264]]],
  [0, [[0.066, 2.02, 0.062], [0.082, 2.016, 0.02], [0.1, 2.0, -0.035], [0.118, 1.972, -0.095], [0.134, 1.95, -0.155], [0.146, 1.948, -0.21], [0.15, 1.972, -0.25]]],
  [0.35, [[0.05, 2.048, 0.05], [0.062, 2.052, 0], [0.074, 2.03, -0.055], [0.09, 1.985, -0.11], [0.11, 1.935, -0.165], [0.13, 1.9, -0.22], [0.142, 1.9, -0.27]]],
  [0.7, [[0.028, 2.064, 0.045], [0.034, 2.075, -0.008], [0.04, 2.05, -0.08], [0.05, 1.97, -0.13], [0.064, 1.89, -0.18], [0.078, 1.82, -0.225], [0.084, 1.77, -0.262]]],
  [1, [[0, 2.068, 0.04], [0, 2.081, -0.013], [-0.002, 2.047, -0.092], [-0.006, 1.95, -0.142], [-0.016, 1.85, -0.188], [-0.03, 1.74, -0.225], [-0.04, 1.65, -0.255]]],
];
const MEIO = [
  [0, [[0.077, 1.998, 0.082], [0.098, 1.956, 0.04], [0.124, 1.918, -0.024], [0.146, 1.892, -0.085], [0.162, 1.878, -0.15], [0.17, 1.872, -0.215], [0.168, 1.89, -0.262]]],
  [0.35, [[0.086, 1.965, 0.03], [0.1, 1.925, -0.015], [0.118, 1.875, -0.068], [0.134, 1.815, -0.12], [0.146, 1.75, -0.17], [0.15, 1.68, -0.218], [0.148, 1.615, -0.25]]],
  [0.7, [[0.06, 1.975, -0.03], [0.07, 1.92, -0.076], [0.08, 1.84, -0.12], [0.088, 1.75, -0.162], [0.092, 1.66, -0.2], [0.09, 1.575, -0.234], [0.08, 1.5, -0.262]]],
  [1, [[0.01, 1.98, -0.06], [0.01, 1.91, -0.105], [0.006, 1.82, -0.148], [0, 1.72, -0.186], [-0.012, 1.62, -0.216], [-0.03, 1.53, -0.244], [-0.046, 1.46, -0.27]]],
];
const BAIXO = [
  [0, [[0.086, 1.94, 0.06], [0.094, 1.895, 0.034], [0.106, 1.84, 0], [0.12, 1.79, -0.046], [0.132, 1.735, -0.1], [0.138, 1.675, -0.156], [0.134, 1.61, -0.2]]],
  [0.5, [[0.084, 1.92, 0], [0.09, 1.865, -0.04], [0.098, 1.8, -0.082], [0.108, 1.73, -0.126], [0.114, 1.65, -0.168], [0.11, 1.57, -0.204], [0.1, 1.5, -0.234]]],
  [1, [[0.02, 1.92, -0.06], [0.024, 1.86, -0.092], [0.026, 1.78, -0.128], [0.022, 1.69, -0.162], [0.01, 1.6, -0.19], [-0.008, 1.52, -0.214], [-0.02, 1.45, -0.24]]],
];
// o vento leva a cabeleira para a direita dele, e as pontas do lado direito saem mais
const vento = (P, l, s = 1) => P.map(([x, y, z], i) => { const t = i / (P.length - 1); return [x * l - 0.03 * t * t - 0.165 * S01(0, 0.42, s) * S01(-0.06, -0.24, z) * t, y - 0.06 * S01(0.3, 0.8, s) * t * t, z - (0.045 + 0.04 * S01(0.3, 0.7, s)) * t * t]; });
// mechas claras que emolduram o rosto: saem de baixo da coroa, passam rente à maçã do rosto e abrem para fora com a ponta enrolada
const FRENTE = [
  [0, [[0.074, 1.998, 0.074], [0.093, 1.976, 0.064], [0.117, 1.955, 0.046], [0.141, 1.942, 0.024], [0.163, 1.94, 0.002], [0.18, 1.95, -0.016]]],
  [0.3, [[0.071, 1.99, 0.084], [0.087, 1.958, 0.078], [0.109, 1.924, 0.063], [0.137, 1.9, 0.042], [0.166, 1.89, 0.02], [0.192, 1.897, 0]]],
  [0.65, [[0.067, 1.98, 0.092], [0.08, 1.936, 0.088], [0.097, 1.89, 0.075], [0.121, 1.853, 0.056], [0.15, 1.83, 0.035], [0.18, 1.826, 0.014]]],
  [1, [[0.062, 1.972, 0.098], [0.07, 1.92, 0.094], [0.081, 1.866, 0.083], [0.098, 1.818, 0.067], [0.119, 1.782, 0.048], [0.143, 1.76, 0.03]]],
];
const naPele = (p, h) => { const k = bRosto.raycast([p[0], p[1], 0.5], [0, 0, -1], 1); return k ? [p[0], p[1], Math.max(p[2], k.p[2] + h)] : p; };
/* barba: s de 0 (costeleta) a 1 (ponta do queixo) */
// as guias foram traçadas num rosto mais curto: descem junto com o nariz e a boca
const desceB = (P) => P.map(([x, y, z]) => [x, y - 0.14 * Math.max(0, OY - 0.012 - y) * S01(1.7, 1.8, y), z]);
const BARBA_G = [
  [0, [[0.076, 1.944, 0.066], [0.081, 1.908, 0.07], [0.083, 1.874, 0.076], [0.077, 1.84, 0.082], [0.06, 1.806, 0.086]]],
  [0.3, [[0.067, 1.91, 0.09], [0.073, 1.878, 0.099], [0.071, 1.845, 0.106], [0.059, 1.808, 0.111], [0.041, 1.77, 0.111]]],
  [0.6, [[0.054, 1.888, 0.113], [0.06, 1.858, 0.126], [0.055, 1.822, 0.134], [0.04, 1.782, 0.135], [0.023, 1.74, 0.13]]],
  [0.85, [[0.037, 1.8645, 0.136], [0.036, 1.84, 0.154], [0.032, 1.802, 0.16], [0.02, 1.76, 0.157], [0.008, 1.716, 0.148]]],
  [1, [[0.003, 1.86, 0.148], [0.006, 1.834, 0.168], [0.006, 1.796, 0.174], [0.003, 1.748, 0.166], [0, 1.69, 0.152]]],
].map(([k, P]) => [k, desceB(P)]);
const BIGODE = [[0.002, 1.8785, 0.1715], [0.011, 1.879, 0.17], [0.0225, 1.8715, 0.1655], [0.035, 1.861, 0.158], [0.0445, 1.848, 0.15], [0.051, 1.83, 0.142]];
const BARBA = cache('rei-barba' + PC, CORPO, () => {
  const R = rng(5), L = [];
  for (const [camada, n, w, fora] of [[0, 14, 0.019, -0.012], [1, 15, 0.019, 0]]) for (const l of [1, -1]) for (let i = 0; i < n; i++) {
    const s = (i + R.range(0.1, 0.9)) / n, G = guia(BARBA_G, s).map(([x, y, z], k) => [x * l * (1 + fora * 6), y - (camada ? 0 : 0.004) - k * R.range(-0.002, 0.002), z + fora]), [P, N] = solta(R, G, { onda: 0.0105, k: 1.8, vira: 0.02 * (1 - s) + 0.004, espalha: 0.006, corte: R.range(0.76, 1), fase: (camada ? 0.6 : 2.4) + s * 5 * l });
    L.push(...feixe(R, P, N, w * R.range(0.8, 1.2), { m: 3, abre: 0.8, nv: 19, raiz: 0.06 }));
  }
  // mechas do meio do queixo
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.0046, k = i % 2, G = BARBA_G[4][1].map(([, y, z], j) => [x * (1 - 0.1 * j), y - k * 0.003, z - 0.007 * k - 9 * x * x]), [P, N] = solta(R, G, { onda: 0.0075, k: 1.4, vira: 0.01, espalha: 0.004, corte: R.range(0.84, 1), fase: 1 + i * 0.5 }); L.push(...feixe(R, P, N, 0.0145 * R.range(0.85, 1.15), { m: 3, abre: 0.7, nv: 16, raiz: 0.05 })); }
  for (const l of [1, -1]) for (let i = 0; i < 9; i++) { const q = (i + 0.5) / 9, G = BIGODE.map(([x, y, z], k) => { const t = k / 5; return [l * (x + (q - 0.5) * 0.013 * t + 0.001), y + (0.5 - q) * (0.0072 + 0.0085 * Math.sin(Math.PI * Math.min(1, 1.25 * t))), z + 0.0035 * Math.sin(Math.PI * q) - 0.002]; }), [P, N] = solta(R, G, { onda: 0.0036, k: 1.1, vira: 0.012, corte: R.range(0.74, 1) }); L.push(...feixe(R, P, N, 0.0104 * R.range(0.85, 1.2), { m: 3, abre: 0.6, nv: 18, raiz: 0.12 })); }
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.0042, G = desceB([[x, 1.8545, 0.1475], [x * 1.2, 1.846, 0.157], [x * 1.25, 1.832, 0.166], [x, 1.812, 0.172]]), [P, N] = solta(R, G, { onda: 0.0015, vira: 0.003 }); L.push(...feixe(R, P, N, 0.0062, { m: 2, nv: 12, raiz: 0.05 })); } // mosca, embaixo do lábio
  return join(L).shade(60);
});
/* sobrancelha: tufos deitados ao longo da linha medida no quadro ampliado */
const noRosto2 = (a, y, h = 0) => { const k = bRosto.raycast([a / PXR, RY(y), 0.5], [0, 0, -1], 1); return va(k.p, vm(vn(va(k.n, [0, 0, 0.4])), h)); };
const SOBR = cache('rei-sobr' + PC, CORPO, () => {
  const R = rng(9), L = [], C = curve([[10, 148.5, 0], [18, 143.5, 0], [28, 137.5, 0], [40, 130, 0], [50, 125.5, 0], [57, 127, 0], [63, 132, 0]]);
  for (let i = 0; i < 150; i++) { const t = (i + R.range(0, 1)) / 150 * 0.88, p = C.at(t), T = vn(C.tangent(t)), k = R.range(-1, 1), larg = 4.6 * Math.sin(Math.PI * clamp(0.16 + 0.8 * t, 0, 1)) ** 0.5, len = R.range(11, 17) * (1 - 0.3 * t), P = [], N = [];
    for (let j = 0; j < 6; j++) { const u = j / 5, x = p[0] + T[0] * len * u - T[1] * k * larg * (1 - 0.55 * u), y = p[1] + T[1] * len * u + T[0] * k * larg * (1 - 0.55 * u); P.push(noRosto2(x, y, 0.0004 + 0.0026 * Math.sin(Math.PI * (0.12 + 0.8 * u)) * (1 - 0.5 * k * k))); N.push([0, 0.2, 1]); }
    const m = mecha(P.map((q, j) => [q, vn(N[j])]), R.range(0.0011, 0.0018), { esp: 0.7, sulcos: 1, nu: 5, nv: 6, raiz: 0.3, pico: 0.35 }); L.push(m, espelha(m)); }
  return join(L).shade(60);
});
// couro cabeludo: a pele da cabeça sob o cabelo, um pouco inchada, para não aparecer careca entre as mechas
const COURO = cache('rei-couro' + PC, CORPO, () => PELE.clip((v) => Math.min(v.attr('scalp') - 0.4, v.y - 1.83)).displace(0.004).shade(70));
