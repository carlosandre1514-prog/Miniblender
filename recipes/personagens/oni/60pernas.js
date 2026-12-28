/* ---------- pernas: joelheira de oni, grevas, cordas, fecho do tornozelo, pé blindado e sandália. Lado esquerdo (+X), depois espelha ---------- */
const KN = J.shin_L, AN = J.foot_L, TK = vn(vs(KN, AN)), LK = vdist(KN, AN), PF = vn([J.toes_L[0] - AN[0], 0, J.toes_L[2] - AN[2]]), FK = vn(vs(PF, vm(TK, vd(PF, TK)))), OK = vx(TK, FK); // OK aponta para fora
const RK = [[-0.04, 0.05, 0.05], [0, 0.05, 0.05], [0.06, 0.052, 0.053], [0.12, 0.056, 0.058], [0.2, 0.063, 0.067], [0.3, 0.073, 0.079], [0.38, 0.077, 0.083], [0.46, 0.076, 0.08], [0.52, 0.076, 0.08]], R0K = 0.07;
// a = 0 na frente, + para fora; y = altura ao longo da canela a partir do tornozelo
const naCanela = (a, y, h = 0) => { const [rx, rz] = lerTab(RK, y), c = Math.cos(a), s = Math.sin(a), tras = -0.012 * S01(0.1, 0.34, y), n = vn(va(vm(FK, c / rz), vm(OK, s / rx))); return va(va(AN, va(vm(TK, y), vm(FK, tras))), va(va(vm(FK, c * rz), vm(OK, s * rx)), vm(n, h))); };
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const mCan = (dh = 0, giro = 0) => (u, y, h) => naCanela(u / R0K + giro, y, h + dh);
const anelK = (y, inc, r, o = {}) => corda(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU; return naCanela(a, y + inc * Math.cos(a) + 0.002 * Math.sin(a * 3), r * 0.55 + (o.h ?? 0)); }), { r, fechada: true, volta: 4.2, fios: 6 });
// volta aberta: passa só por trás e some embaixo da joelheira dos dois lados
const arcoK = (y, sobe, r, h) => corda(Array.from({ length: 15 }, (_, i) => { const a = lerp(0.95, TAU - 0.95, i / 14), k = S01(0.55, -0.35, Math.cos(a)); return naCanela(a, y + sobe * (1 - k), r * 0.55 + h * k - 0.004 * (1 - k)); }), { r, volta: 4.2, fios: 6, ponta: true });
const greva = cache('oni-greva', { KN, AN, RK }, () => {
  const L = [], fr = [], ve = [], o = { w: 0.005, a: 0.0042, esp: 0.003, bisel: 0.009, alto: 0.0046, aresta: 0.006 };
  const fundo = gridSurface(84, 70, (i, j) => { const a = i / 84 * TAU, y = -0.02 + 0.5 * j / 70; return naCanela(a, y, -0.003 + 0.0022 * dobra(a * 2, y * 26, 1)); }, { wrapU: true });
  // frente: chapa comprida com vinco, por cima dela a gola pontuda da joelheira
  L.push(chapa([[-0.05, 0.4], [0.05, 0.4], [0.058, 0.31, 1], [0.05, 0.225], [0.03, 0.182], [0.012, 0.198, 1], [0, 0.17], [-0.012, 0.198, 1], [-0.03, 0.182], [-0.05, 0.225], [-0.058, 0.31, 1]], mCan(0.005), { ...o, rel: (x, y) => 0.0055 * Math.exp(-Math.abs(x) / 0.014) - 0.0016 * Math.exp(-(((Math.abs(x) - 0.027 - 0.008 * Math.sin(y * 28)) / 0.0015) ** 2)) + 0.0007 * noise(x * 80, y * 80, 1) }));
  L.push(chapa([[-0.066, 0.45], [0.066, 0.45], [0.062, 0.372], [0.03, 0.352, 1], [0, 0.302], [-0.03, 0.352, 1], [-0.062, 0.372]], mCan(0.0105), { ...o, w: 0.0062, a: 0.005, rel: (x) => 0.004 * Math.exp(-Math.abs(x) / 0.012) }));
  fr.push(moldura([[-0.036, 0.29], [-0.03, 0.25, 1], [-0.012, 0.232], [0, 0.206], [0.012, 0.232], [0.03, 0.25, 1], [0.036, 0.29]], mCan(0.0105), { w: 0.0034, a: 0.003, perfil: BISEL, fechado: false, ponta: 6 }), chapa([[0, 0.292], [0.0085, 0.258], [0, 0.226], [-0.0085, 0.258]], mCan(0.0125), { friso: false, bisel: 0.006, alto: 0.005, aresta: 0.0025, esp: 0.004 }).placa);
  // lados e batata da perna, com borda em M
  for (const [g, l] of [[1.45, 1], [-1.45, -1]]) { L.push(chapa([[-0.036, 0.4], [0.036, 0.404], [0.042, 0.31, 1], [0.034, 0.21], [0.012, 0.192], [0, 0.206], [-0.012, 0.192], [-0.034, 0.21], [-0.042, 0.31, 1]], mCan(0.0032, g), { ...o, w: 0.004, a: 0.0034, rel: (x, y) => 0.003 * Math.exp(-(((x + 0.006) / 0.008) ** 2)) - 0.0014 * Math.exp(-(((x - 0.014 - 0.16 * (y - 0.3)) / 0.0014) ** 2)) })); ve.push(chapa([[0.002 * l, 0.36], [0.007, 0.32], [0.001, 0.262], [-0.006, 0.315]], mCan(0.0068, g), { friso: false, bisel: 0.004, alto: 0.0026, aresta: 0.003, esp: 0.003 }).placa); }
  L.push(chapa([[-0.062, 0.41], [0.062, 0.41], [0.066, 0.35], [0.05, 0.322], [0.02, 0.334, 1], [0, 0.35], [-0.02, 0.334, 1], [-0.05, 0.322], [-0.066, 0.35]], mCan(0.0075, Math.PI), { ...o, w: 0.0056 }), chapa([[-0.05, 0.345], [0.05, 0.345], [0.052, 0.26, 1], [0.044, 0.205], [0.014, 0.215, 1], [0, 0.236], [-0.014, 0.215, 1], [-0.044, 0.205], [-0.052, 0.26, 1]], mCan(0.003, Math.PI), { ...o, w: 0.0044, a: 0.0036, rel: (x) => 0.004 * Math.exp(-Math.abs(x) / 0.01) }));
  fr.push(chapa([[0, 0.268], [0.0085, 0.236], [0.004, 0.226], [0, 0.186], [-0.004, 0.226], [-0.0085, 0.236]], mCan(0.009, Math.PI), { friso: false, bisel: 0.005, alto: 0.0062, aresta: 0.0025, esp: 0.005 }).placa);
  // aba de cima, de borda ondulada, que dá a volta por fora e por dentro
  for (const [g, l] of [[1.5, 1], [-1.5, -1]]) { const V = (P) => P.map(([x, y, c]) => [x * l, y, ...(c ? [1] : [])]), Q = V([[-0.05, 0.43], [0.062, 0.43], [0.068, 0.366, 1], [0.05, 0.35, 1], [0.032, 0.326], [0.014, 0.345, 1], [-0.008, 0.33, 1], [-0.028, 0.296], [-0.046, 0.336, 1], [-0.055, 0.38, 1]]); L.push(chapa(l > 0 ? Q : Q.slice().reverse(), mCan(0.0085, g), { ...o, w: 0.0046, a: 0.004, rel: (x, y) => 0.0026 * Math.exp(-(((x * l - 0.012) / 0.006) ** 2)) + 0.0022 * Math.exp(-(((x * l + 0.022 + 0.1 * (y - 0.36)) / 0.005) ** 2)) - 0.0012 * Math.exp(-(((x * l - 0.036) / 0.0016) ** 2)) }));
    // nervuras: quina de laca preta com vivo vermelho ao lado
    for (const [u, y0, y1, w] of [[-0.03, 0.205, 0.318, 0.0062], [-0.012, 0.2, 0.325, 0.0054], [0.016, 0.2, 0.33, 0.0058], [0.034, 0.21, 0.34, 0.005]]) { const X = u * l; L.push(chapa([[X - w, y1], [X, y1 + 0.006], [X + w, y1], [X + w * 0.75, lerp(y0, y1, 0.3)], [X, y0], [X - w * 0.75, lerp(y0, y1, 0.3)]].reverse(), mCan(0.0062, g), { friso: false, bisel: 0.005, alto: 0.005, aresta: 0.004, esp: 0.004 })); ve.push(moldura([[X + w * 1.35, y1 - 0.01], [X + w * 1.25, lerp(y0, y1, 0.4), 1], [X + w * 0.6, y0 + 0.006]], mCan(0.0066, g), { w: 0.0026, a: 0.0024, perfil: BISEL, fechado: false, ponta: 7 })); } }
  // gola em V por baixo da joelheira, com aro de ouro e gota vermelha
  fr.push(moldura([[-0.05, 0.372], [-0.046, 0.344, 1], [-0.022, 0.33, 1], [0, 0.306], [0.022, 0.33, 1], [0.046, 0.344, 1], [0.05, 0.372]], mCan(0.0175), { w: 0.0056, a: 0.0046, fechado: false, ponta: 5 }), bola(0.0052).scale(1, 1, 0.7).move(...mCan(0.0215)(0, 0.33, 0)));
  for (const l of [1, -1]) ve.push(moldura([[0.018 * l, 0.29], [0.022 * l, 0.25, 1], [0.012 * l, 0.212]], mCan(0.0075), { w: 0.0032, a: 0.003, perfil: BISEL, fechado: false, ponta: 8 }), moldura([[0.041 * l, 0.31], [0.046 * l, 0.26, 1], [0.036 * l, 0.205]], mCan(0.0068), { w: 0.0028, a: 0.0026, perfil: BISEL, fechado: false, ponta: 8 }));
  // esporão de ouro atrás, do lado de fora
  { const a = naCanela(2.35, 0.352, 0.006), d = vn(va(va(vm(OK, 0.55), vm(FK, -0.85)), [0, 0.1, 0])), p = (t, u) => va(a, va(vm(d, t), [0, u, 0])); fr.push(tube([[...p(-0.006, 0), 0.0125], [...p(0.012, 0.001), 0.0118], [...p(0.03, 0.006), 0.0078], [...p(0.05, 0.016), 0.0004]], { segments: 18, steps: 26, caps: 'round' }), torus(0.0136, 0.003, { segments: 30, sides: 10 }).align(d, p(0.004, 0))); }
  return { fundo, placa: junta(L, 'placa'), friso: join([junta(L, 'friso'), ...fr]), laca: join(ve) };
});
const cordasPerna = cache('oni-cordas-perna', { KN, AN, RK }, () => {
  const C = [anelK(0.425, -0.022, 0.0072, { h: 0.006 }), anelK(0.408, -0.024, 0.0072, { h: 0.006 }), arcoK(0.345, 0.03, 0.0068, 0.009), arcoK(0.33, 0.026, 0.0068, 0.009), anelK(0.186, 0.004, 0.0078, { h: 0.004 }), anelK(0.171, 0.0, 0.0078, { h: 0.004 }), anelK(0.078, -0.004, 0.0072, { h: 0.002 }), anelK(0.064, 0.004, 0.0072, { h: 0.002 })];
  // laços dos lados e pontas
  const nó = (a, y) => { const p = naCanela(a, y, 0.014), n = vn(vs(naCanela(a, y, 0.03), p)), T = vn(vx([0, 1, 0], n)); for (const l of [1, -1]) C.push(corda([p, va(p, va(vm(T, l * 0.016), [0, 0.012, 0])), va(p, va(vm(T, l * 0.03), [0, 0.002, 0])), va(p, va(vm(T, l * 0.017), [0, -0.008, 0])), va(p, vm(n, 0.002))], { r: 0.0052, ponta: true }), corda([p, va(p, va(vm(T, l * 0.008), [0, -0.016, 0])), va(p, va(vm(T, l * 0.015), va([0, -0.036, 0], vm(n, 0.003)))), va(p, va(vm(T, l * 0.012), va([0, -0.056, 0], vm(n, 0.002))))], { r: 0.0048, ponta: true })); C.push(bola(0.0092).scale(1.1, 0.9, 1).move(...va(p, vm(n, 0.003)))); };
  nó(1.9, 0.182); nó(2.6, 0.416);
  return join(C);
});
/* joelheira: escudo preto de orelhas pontudas que abraça o joelho, contornado de ouro, arco por cima da crista e gola em V embaixo */
const JO = { at: naCanela(0.1, LK + 0.006, 0.016), gira: Math.atan2(FK[0], FK[2]) / DEG - 9, k: 0.94 }, noJoelho = (m) => m.scale(JO.k).rotate(-7, 0, 0).rotate(0, JO.gira, 0).move(...JO.at);
const ESCUDO = inteiro([[-0.122, 0.062], [-0.084, 0.032, 1], [-0.064, 0.044], [-0.05, 0.078, 1], [-0.03, 0.103, 1], [0, 0.114]], [[-0.122, 0.062], [-0.118, 0.012, 1], [-0.102, -0.03], [-0.092, -0.058, 1], [-0.066, -0.084], [-0.036, -0.108, 1], [0, -0.128]]);
const mEsc = (x, y, h = 0) => { const R0 = 0.135, R = R0 + h, q = x / R0, e = 0.012 * S01(0.03, 0.11, y); return [R * Math.sin(q), y, R * Math.cos(q) - R0 - 0.9 * Math.max(0, -y - 0.03) ** 1.5 - e]; };
const joelheira = cache('oni-joelheira', { JO, PROF, ESCUDO }, () => {
  const c = chapa(ESCUDO, mEsc, { w: 0.0062, a: 0.0052, esp: 0.005, bisel: 0.016, alto: 0.007, aresta: 0.0055, rel: (x, y) => 0.0012 * noise(x * 60, y * 60, 4) - 0.0016 * Math.exp(-(((Math.abs(x) - 0.086 + 0.25 * (y - 0.01)) / 0.0016) ** 2)) });
  // filete fino por dentro do contorno e gomos da orelha
  const L = [c.friso]; for (const l of [1, -1]) { const P = [[0.108, 0.04], [0.104, 0.006, 1], [0.09, -0.028], [0.08, -0.052, 1], [0.056, -0.072]].map(([x, y, k]) => [x * l, y, ...(k ? [1] : [])]); L.push(moldura(P, (x, y, h) => mEsc(x, y, h + 0.0066), { w: 0.0026, a: 0.0022, perfil: BISEL, fechado: false, ponta: 6 })); }
  L.push(tube(Array.from({ length: 15 }, (_, i) => { const a = (i / 14 - 0.5) * Math.PI * 1.04, y = 0.05 + Math.cos(a) * 0.05; return [Math.sin(a) * 0.0385, y, mEsc(Math.sin(a) * 0.0385, y, 0.013)[2]]; }), { radius: 0.0032, segments: 10, steps: 60, caps: 'round' }));
  return { ouro: join(L), concha: c.placa };
});
/* cordão trançado com ponteira de ouro, pendurado do lado de fora do joelho */
const cordaoJoelho = cache('oni-cordao-joelho', { KN, AN }, () => { const p = (a, y, h) => naCanela(a, y, h), L = [p(1.72, 0.47, 0.024), p(1.7, 0.43, 0.036), p(1.68, 0.38, 0.038), p(1.68, 0.33, 0.034)], q = L[3]; return { corda: tranca(L, { r: 0.0105 }), ouro: lathe([[0.0004, 0.004], [0.0072, 0.003], [0.0098, -0.002], [0.0082, -0.006], [0.0108, -0.02], [0.0118, -0.034], [0.009, -0.046], [0.0004, -0.056]], { segments: 22, smooth: 3 }).move(...q) }; });
/* fecho do tornozelo: carranca pequena de asas abertas */
const fecho = cache('oni-fecho', { KN, AN }, () => {
  const M = mCan(0.016), o = { friso: false, bisel: 0.009, alto: 0.0075, aresta: 0.0028, esp: 0.005 }, asa = [[0.004, 0.142], [0.016, 0.15, 1], [0.034, 0.15, 1], [0.056, 0.138], [0.066, 0.146], [0.066, 0.12, 1], [0.052, 0.098], [0.046, 0.112], [0.036, 0.094], [0.029, 0.11], [0.018, 0.09], [0.012, 0.112, 1], [0.003, 0.108]], sulco = (x, y) => -0.0022 * Math.exp(-(((y - 0.128 + 0.12 * (Math.abs(x) - 0.02)) / 0.0026) ** 2)) - 0.0018 * Math.exp(-(((y - 0.118 + 0.1 * (Math.abs(x) - 0.02)) / 0.0022) ** 2));
  const a1 = chapa(asa.slice().reverse(), M, { ...o, rel: sulco }).placa, a2 = chapa(outroLado(asa.slice().reverse()), M, { ...o, rel: sulco }).placa;
  const c = naCanela(0, 0.122, 0.02), n = vn(vs(naCanela(0, 0.122, 0.04), c)), g = Math.atan2(n[0], n[2]) / DEG;
  return { asas: join([a1, a2]), c, g };
});
/* pé: superfície achada por raio; a = 0 em cima, + para fora; s = distância do tornozelo para a ponta */
const LP = vn(vx([0, 1, 0], PF)), noPe = (() => { let b = null; const M = {}; return (a, s, h = 0) => { b ??= bvhOf(PELE); const k = Math.round(a * 90) + ',' + Math.round(s * 900); let r = M[k]; const o = va([AN[0], 0.094 - 0.012 * S01(0.05, 0.2, s), AN[2]], vm(PF, s)), d = va(vm([0, 1, 0], Math.cos(a)), vm(LP, Math.sin(a))); if (r === undefined) { const q = b.raycast(va(o, vm(d, 0.075)), vm(d, -1), 0.075); r = M[k] = q ? 0.075 - q.d : 0.03; } return va(o, vm(d, r + h)); }; })();
const suavePe = (a, s, h) => { let p = [0, 0, 0], w = 0; for (const [i, j, k] of [[0, 0, 4], [1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 1], [-1, 1, 1], [1, -1, 1], [-1, -1, 1]]) { p = va(p, vm(noPe(a + i * 0.16, s + j * 0.008, h), k)); w += k; } return vm(p, 1 / w); };
// ponto no chão do pé: s para a ponta, t para fora, y altura
const noChao = (s, t, y) => va([AN[0], y, AN[2]], va(vm(PF, s), vm(LP, t)));
const pes = cache('oni-pes', CORPO, () => PELE.clip((v) => Math.min(v.x - 0.05, 0.3 - v.y, 0.158 - ((v.x - AN[0]) * PF[0] + (v.z - AN[2]) * PF[2]) - 0.4 * Math.max(0, (v.x - AN[0]) * LP[0] + (v.z - AN[2]) * LP[2]))).warp((v) => { const e = 0.003 + 0.0012 * noise(v.x * 60, v.y * 60, v.z * 60); return [v.x + v.nx * e, Math.max(v.y + v.ny * e, SOLA + 0.0005), v.z + v.nz * e]; }));
/* dedos blindados: cada um em três gomos sobrepostos com quina no meio, filete de ouro na emenda e unha de laca */
const DEDO = [[-0.0425, 0.128, 0.231, 0.0178], [-0.0148, 0.128, 0.234, 0.0126], [0.0075, 0.122, 0.226, 0.0115], [0.0285, 0.113, 0.213, 0.0108], [0.0465, 0.1, 0.194, 0.0104]];
const dedosPe = cache('oni-dedos-pe', { CORPO, DEDO }, () => {
  const P = [], O = [], V_ = [];
  for (const [k, [t0, s0, s1, r0]] of DEDO.entries()) {
    const junto = [0.36, 0.66], pt = (a, u, h = 0) => { const raiz = 1 - u, r1 = r0 * (1.06 - 0.12 * u), b = u - 0.055 * Math.cos(a), g = b < junto[0] ? b / junto[0] : b < junto[1] ? (b - junto[0]) / (junto[1] - junto[0]) : (b - junto[1]) / (1 - junto[1]), sobe = 0.0019 * g * (b < junto[1] ? 1 : 0.3), fim = u > 0.8 ? Math.sqrt(Math.max(0, 1 - ((u - 0.8) / 0.2) ** 2.2)) : 1; const r = (r1 + sobe + 0.0016 * Math.exp(-((a / 0.2) ** 2)) * S01(1, 0.75, u)) * fim + h, ch = Math.sin(a) * r * 1.02, cv = Math.cos(a) * r * (Math.cos(a) > 0 ? 1.12 : 0.92); return noChao(lerp(s0, s1, u), t0 * (1 + 0.16 * raiz * (k ? -1 : -0.4)) + ch, SOLA + r0 * 0.93 + 0.017 * raiz ** 1.6 + 0.0055 * Math.sin(Math.PI * Math.min(1, u * 1.25)) + cv); };
    P.push(gridSurface(30, 46, (i, j) => pt(-i / 30 * TAU, j / 46), { wrapU: true }).shade(55));
    for (const b of junto) O.push(tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 3.5, u = b + 0.055 * Math.cos(a) - 0.008; return pt(a, u, 0.0004); }), { radius: 0.00115, segments: 6, steps: 26, caps: 'round' }));
    // unha: placa abaulada com ponta
    const nu = 16, nv = 16, na = (e) => (i, j) => { const x = i / nu * 2 - 1, y = j / nv, meia = 0.98 * Math.sqrt(Math.max(0, 1 - Math.max(0, (y - 0.45) / 0.56) ** 2.4)) * S01(-0.25, 0.22, y), borda = Math.min(1, (1 - Math.abs(x)) * 5, (1 - y) * 6 + 0.02, y * 5 + 0.02); return pt(x * meia, lerp(0.715, 0.975, y), e + 0.0021 * Math.sqrt(borda) + 0.0007 * Math.exp(-((x / 0.18) ** 2)) * borda); };
    V_.push(gridSurface(nu, nv, na(0), { flip: true }).shade(60));
  }
  return { placa: join(P), ouro: join(O), unha: join(V_) };
});
const armaduraPe = cache('oni-armadura-pe', { CORPO }, () => {
  const L = [], fr = [], ve = [], M = (dh) => inversa((u, s, h) => suavePe(u / 0.045, s, h + dh)), o = { w: 0.0042, a: 0.0036, esp: 0.0026, bisel: 0.0075, alto: 0.0042, aresta: 0.0045, passo: 0.003 }, dois = (P, m, q) => { L.push(chapa(P, m, q), chapa(outroLado(P), m, { ...q, rel: q.rel && ((x, y, d) => q.rel(-x, y, d)) })); };
  // lados do pé: duas chapas que sobem da sola, por baixo da do meio
  dois([[0.03, 0.03], [0.062, 0.022], [0.071, 0.05, 1], [0.074, 0.094, 1], [0.07, 0.128], [0.05, 0.142, 1], [0.03, 0.146], [0.033, 0.09, 1]], M(0.0048), { ...o, w: 0.0034, a: 0.0032, rel: (x, y) => 0.0024 * Math.exp(-(((Math.abs(x) - 0.052 + 0.1 * (y - 0.08)) / 0.006) ** 2)) - 0.0012 * Math.exp(-(((Math.abs(x) - 0.044 - 0.12 * (y - 0.08)) / 0.0013) ** 2)) });
  dois([[0.056, -0.034], [0.07, -0.03], [0.074, 0.0, 1], [0.07, 0.03], [0.054, 0.036], [0.046, 0.0, 1]], M(0.0045), { ...o, w: 0.0034, a: 0.0032 });
  // peito do pé: lâmina de cima em bico, com quina viva, avançando sobre os dedos
  L.push(chapa([[-0.03, 0.034], [0.03, 0.034], [0.037, 0.064, 1], [0.034, 0.09], [0.016, 0.082, 1], [0, 0.1], [-0.016, 0.082, 1], [-0.034, 0.09], [-0.037, 0.064, 1]], M(0.0125), { ...o, rel: (x) => 0.0046 * Math.exp(-Math.abs(x) / 0.008) }));
  L.push(chapa([[-0.031, 0.07], [0.031, 0.07], [0.043, 0.11, 1], [0.046, 0.142], [0.022, 0.146, 1], [0, 0.17], [-0.022, 0.146, 1], [-0.046, 0.142], [-0.043, 0.11, 1]], M(0.0088), { ...o, w: 0.0048, a: 0.0044, rel: (x, y) => 0.0052 * Math.exp(-Math.abs(x) / 0.009) - 0.0012 * Math.exp(-(((Math.abs(x) - 0.021 - 0.1 * (y - 0.12)) / 0.0013) ** 2)) }));
  for (const l of [1, -1]) ve.push(chapa([[0.013 * l, 0.104], [0.0205 * l, 0.12], [0.017 * l, 0.142], [0.0115 * l, 0.122]], M(0.0142), { friso: false, bisel: 0.003, alto: 0.0022, aresta: 0.0025, esp: 0.003, passo: 0.002 }).placa);
  // tira que cruza a raiz dos dedos, com filete dos dois lados
  const arco = (s) => (u) => s - 0.4 * Math.max(0, Math.abs(u) - 0.02) - 4 * u * u, fT = arco(0.168), fB = arco(0.146), US = [-0.078, -0.055, -0.03, 0, 0.03, 0.055, 0.078];
  L.push(chapa([...US.map((u, i) => [u, fB(u), ...(i && i < 6 ? [1] : [])]), ...US.slice().reverse().map((u, i) => [u, fT(u), ...(i && i < 6 ? [1] : [])])], (() => { const m = inversa((u, s, h) => suavePe(u / 0.045, Math.min(s, 0.15), h + 0.0085 + 0.004 * S01(0.05, 0.0, Math.abs(u)))); const f = inversa((u, s, h) => va(m(u, s, h), vm(PF, Math.max(0, s - 0.15)))); return f; })(), { ...o, w: 0.0036, a: 0.0034, bisel: 0.005, alto: 0.003 }));
  // calcanhar: contraforte em arco com lança de ouro no meio
  const b = bvhOf(PELE), RC_ = {}, rc = (a, y) => { const i = Math.round(a * 8), j = Math.round(y * 125), k = i + ',' + j; if (RC_[k] === undefined) { const c = noChao(-0.022, 0.0055, j / 125), d = va(vm(PF, -Math.cos(i / 8)), vm(LP, Math.sin(i / 8))), q = b.raycast(va(c, vm(d, 0.09)), vm(d, -1), 0.09); RC_[k] = q ? 0.09 - q.d : 0.03; } return RC_[k]; };
  const rs = (a, y) => { let t = 0, w = 0; for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) { const k = Math.exp(-(i * i + j * j) / 3); t += rc(a + i * 0.13, y + j * 0.008) * k; w += k; } return t / w; };
  const cal = (dh) => inversa((u, y, h) => { const a = u / 0.046; return va(noChao(-0.022, 0.0055, y), vm(va(vm(PF, -Math.cos(a)), vm(LP, Math.sin(a))), rs(a, Math.max(y, 0.066)) + h + dh)); });
  L.push(chapa([[-0.062, 0.056], [0.062, 0.056], [0.066, 0.09, 1], [0.052, 0.128], [0.03, 0.142, 1], [0.012, 0.162, 1], [0, 0.184], [-0.012, 0.162, 1], [-0.03, 0.142, 1], [-0.052, 0.128], [-0.066, 0.09, 1]], cal(0.006), { ...o, w: 0.0046, a: 0.004, bisel: 0.01, rel: (x, y) => -0.0013 * Math.exp(-(((Math.abs(x) - 0.03 + 0.18 * (y - 0.06)) / 0.0013) ** 2)) }));
  fr.push(chapa([[0, 0.18], [0.0062, 0.15], [0.0042, 0.112], [0.012, 0.086, 1], [0.034, 0.062], [0.012, 0.068, 1], [0, 0.058], [-0.012, 0.068, 1], [-0.034, 0.062], [-0.012, 0.086, 1], [-0.0042, 0.112], [-0.0062, 0.15]], cal(0.0112), { friso: false, bisel: 0.005, alto: 0.0056, aresta: 0.0025, esp: 0.004, passo: 0.0025 }).placa);
  return { placa: junta(L, 'placa'), friso: join([junta(L, 'friso'), ...fr]), laca: join(ve) };
});
/* cano: boca aberta forrada de ouro no tornozelo e saiote de pontas por baixo */
const cano = cache('oni-cano', { KN, AN, RK }, () => {
  const topo = (a) => 0.142 + 0.016 * Math.exp(-((wrapA(a) / 0.34) ** 2)) + 0.01 * Math.exp(-((wrapA(a - Math.PI) / 0.4) ** 2)) - 0.006 * Math.cos(2 * a), PRF = [[-0.05, 0.002], [-0.03, 0.0045], [-0.014, 0.0075], [0, 0.0145], [0.0015, 0.0165], [-0.002, 0.0125], [-0.014, 0.003], [-0.024, -0.001]];
  const c = gridSurface(96, PRF.length - 1, (i, j) => { const a = i / 96 * TAU, [dy, h] = PRF[j]; return naCanela(a, topo(a) + dy, h); }, { wrapU: true }).shade(45), anel = (dy, h, r) => tube(Array.from({ length: 64 }, (_, i) => naCanela(i / 64 * TAU, topo(i / 64 * TAU) + dy, h)), { radius: r, closed: true, segments: 10, steps: 128 });
  const L = [], SA = [[-0.105, 0.098], [-0.07, 0.092, 1], [0, 0.1], [0.07, 0.092, 1], [0.105, 0.098], [0.115, 0.05], [0.088, 0.022], [0.07, 0.044, 1], [0.034, 0.05, 1], [0, 0.034], [-0.034, 0.05, 1], [-0.07, 0.044, 1], [-0.088, 0.022], [-0.115, 0.05]];
  L.push(chapa(SA, mCan(0.006), { w: 0.0042, a: 0.0036, esp: 0.003, bisel: 0.01, alto: 0.0045, aresta: 0.0055, rel: (x, y) => 0.004 * Math.exp(-Math.abs(x) / 0.012) - 0.0013 * Math.exp(-(((Math.abs(x) - 0.05 - 0.3 * (y - 0.06)) / 0.0014) ** 2)) }));
  return { cano: join([c, L[0].placa]), ouro: join([anel(0.0008, 0.0158, 0.0026), anel(-0.013, 0.0092, 0.0016), L[0].friso]) };
});
/* cordas do pé: volta dupla grossa no peito, nós dos lados com alças até a sola, tira dos dedos, cruz no calcanhar */
const cordasPe = cache('oni-cordas-pe', { CORPO }, () => {
  const p = (a, s, h = 0.008) => suavePe(a, s, h), baixo = (l, s, h = 0.0075) => { const q = noPe(l * 1.5, s, h); return [q[0], SOLA + 0.002, q[2]]; }, L = [], T = (P, r = 0.0064) => L.push(corda(P, { r, volta: 4.2, fios: 6 }));
  // onde ficam os nós: dos dois lados do pé, logo à frente do tornozelo
  const N = [1, -1].map((l) => ({ l, p: p(l * 1.32, 0.008, 0.013) }));
  for (const [d, h] of [[0, 0.013], [0.0135, 0.0125]]) T([N[0].p, p(1.0, 0.018 + d, h - 0.001), p(0.5, 0.028 + d, h), p(0, 0.032 + d, h + 0.002), p(-0.5, 0.028 + d, h), p(-1.0, 0.018 + d, h - 0.001), N[1].p], 0.0068);
  for (const { l, p: n } of N) {
    for (const d of [-0.012, 0.012]) T([n, va(vmx3(n, baixo(l, 0.012 + d), 0.5), vm(LP, l * 0.004)), baixo(l, 0.012 + d * 1.4)], 0.0056);
    // sobe para o calcanhar e contorna por trás
    T([n, va(p(l * 1.3, -0.022, 0.012), [0, 0.016, 0]), naCanela(Math.PI - l * 0.75, 0.042, 0.012), naCanela(Math.PI, 0.052, 0.0135)], 0.0058);
    L.push(bola(0.0102).scale(0.85, 1, 1.15).move(...va(n, vm(LP, l * 0.002)))); for (const [dy, ds] of [[0.02, 0.012], [0.004, 0.026]]) L.push(corda([n, va(n, va(vm(PF, ds * 0.7), va(vm(LP, l * 0.006), [0, dy, 0]))), va(n, va(vm(PF, ds), va(vm(LP, l * 0.004), [0, dy * 0.2, 0]))), va(n, vm(LP, l * 0.003))], { r: 0.0045, ponta: true }));
  }
  T([baixo(1, 0.104), p(1.3, 0.112, 0.0135), p(0.85, 0.131, 0.0135), p(0.35, 0.148, 0.0155), p(0, 0.152, 0.0165), p(-0.35, 0.149, 0.0155), p(-0.85, 0.136, 0.0135), p(-1.3, 0.118, 0.0135), baixo(-1, 0.11)], 0.0052);
  const g = [chapa([[0, 0.078], [0.0115, 0.056], [0, 0.028], [-0.0115, 0.056]], mCan(0.0185, Math.PI), { friso: false, bisel: 0.006, alto: 0.006, aresta: 0.0025, esp: 0.006 }).placa];
  // ganchos curvos de ouro na descida da tira
  for (const l of [1, -1]) g.push(tube([[...p(l * 0.95, 0.139, 0.0135), 0.0008], [...p(l * 1.2, 0.128, 0.0125), 0.0026], [...p(l * 1.42, 0.13, 0.0115), 0.0024], [...va(baixo(l, 0.136), [0, 0.006, 0]), 0.0012]], { segments: 8, steps: 24, caps: 'round' }));
  return { corda: join(L), ouro: join(g) };
});
/* sandália: tampo com aro duplo de ouro, bloco grande na frente, arco no meio, bloco do salto, cantoneiras com gancho */
const sandalia = cache('oni-sandalia', { CORPO }, () => {
  const M = (y0) => (t, s, h) => noChao(s, t, y0 + h), inv = vd(vx(LP, PF), [0, 1, 0]) < 0, Mi = (y0) => Object.assign(M(y0), { inv });
  const C = [[-0.044, -0.09], [0.046, -0.09], [0.054, -0.076], [0.052, 0.03, 1], [0.064, 0.12, 1], [0.066, 0.196], [0.046, 0.242], [-0.046, 0.246], [-0.069, 0.214], [-0.07, 0.13, 1], [-0.054, 0.04, 1], [-0.053, -0.076]];
  const extr = (S1, y0, y1, bv) => { const m = extrudeShape(S1, y1 - y0, { bevel: bv, bevelSegments: 2 }).refine({ edge: 0.03 }).warp((v) => M(0)(v.x, v.y, v.z + (y0 + y1) / 2)); return inv ? m.flip() : m; }, base = shape(contorno(C, 0.008));
  const corte = (a, b, enc, inc = 0) => base.offset(-enc).intersect(shape([[-0.1, a - inc], [0.1, a + inc], [0.1, b], [-0.1, b]]));
  const S = [[corte(-0.1, -0.008, 0.0025), 0], [corte(0.1, 0.26, 0.0025, 0.004), 0]], tampo = extr(base, 0.034, SOLA, 0.0022), meio = extr(corte(-0.012, 0.104, 0.005), 0.0225, 0.0345, 0.0015);
  const L = [tampo, meio, ...S.map(([q]) => extr(q, 0, 0.0345, 0.0028))], fr = [moldura(C, Mi(0.0465), { w: 0.0052, a: 0.0072, e: 0.0065, fora: 0.36 }), moldura(C, Mi(0.0352), { w: 0.003, a: 0.0024, e: 0.0022, fora: 0.55, perfil: BISEL })];
  // moldura baixa, cantoneiras e ganchos na lateral dos blocos
  const lateral = (P, k, y, h) => { const n = P.length, a = P[(k + n - 1) % n], b = P[(k + 1) % n], t = [b[0] - a[0], b[1] - a[1]], q = Math.hypot(...t) || 1; return M(0)(P[k][0] + t[1] / q * h, P[k][1] - t[0] / q * h, y); };
  for (const [q] of S) { const P = reamostra([...q.outer.map(([x, y]) => [x, y]), [q.outer[0][0], q.outer[0][1]]], 0.004).slice(0, -1); if (area(P) < 0) P.reverse(); const n = P.length;
    fr.push(moldura(P.map(([x, y]) => [x, y, 1]), Mi(0.0062), { w: 0.0034, a: 0.0026, e: 0.0024, fora: 0.55, perfil: BISEL }));
    // quinas: onde o contorno vira mais
    const viraK = P.map((_, i) => { const a = P[(i + n - 4) % n], b = P[i], c = P[(i + 4) % n], u = Math.atan2(b[1] - a[1], b[0] - a[0]), v = Math.atan2(c[1] - b[1], c[0] - b[0]); return Math.abs(wrapA(v - u)); }), quinas = viraK.map((v, i) => [v, i]).filter(([v, i]) => v > 0.42 && [1, 2, 3, 4, 5].every((d) => viraK[(i + d) % n] <= v && viraK[(i + n - d) % n] < v)).map(([, i]) => i);
    for (const k of quinas) { const faz = (ys, off) => tube(ys.map(([d, y, r]) => [...lateral(P, (k + d + off + n) % n, y, 0.0008), r]), { segments: 8, steps: 20, caps: 'round' }); fr.push(faz([[0, 0.032, 0.0032], [0, 0.02, 0.0024], [0, 0.007, 0.0032]], 0)); for (const l of [1, -1]) fr.push(faz([[0, 0.03, 0.0024], [2 * l, 0.029, 0.0022], [4 * l, 0.025, 0.0018], [5 * l, 0.0195, 0.0014], [4 * l, 0.0165, 0.0006]], 0)); fr.push(bola(0.0034).move(...lateral(P, k, 0.019, 0.002))); }
  }
  return { sola: join(L), friso: join(fr) };
});
function pernas() {
  add('Grevas por dentro', pares(greva.fundo), MT.couro); add('Grevas', pares(greva.placa), MT.chapa); add('Ouro das grevas', pares(greva.friso), MT.ouro); add('Laca das grevas', pares(greva.laca), MT.laca);
  add('Cordas das pernas', pares(join([cordasPerna, cordaoJoelho.corda, cordasPe.corda])), MT.corda);
  for (const [n, l] of [['esquerdo', 1], ['direito', -1]]) { const g = (m) => (l > 0 ? noJoelho(m) : espelha(noJoelho(m))); oniDourado('Oni do joelho ' + n, (m) => g(m.scale(0.87)), { nivel: 1 }); }
  add('Joelheiras', pares(noJoelho(joelheira.concha)), MT.ferro); add('Ouro das joelheiras', pares(join([noJoelho(joelheira.ouro), cordaoJoelho.ouro, cordasPe.ouro, fecho.asas])), MT.ouro);
  for (const [n, l] of [['esquerdo', 1], ['direito', -1]]) { const g = (m) => { const q = m.scale(0.33).rotate(-8, 0, 0).rotate(0, fecho.g, 0).move(...fecho.c); return l > 0 ? q : espelha(q); }; oniDourado('Oni do tornozelo ' + n, g, { nivel: 2, sem: ['argola'] }); }
  add('Pés', pares(pes), MT.couro); add('Chapas dos pés', pares(join([armaduraPe.placa, dedosPe.placa, cano.cano])), MT.chapa); add('Ouro dos pés', pares(join([armaduraPe.friso, dedosPe.ouro, cano.ouro])), MT.ouro); add('Laca dos pés', pares(join([armaduraPe.laca, dedosPe.unha])), MT.laca);
  add('Sandálias', pares(sandalia.sola), MT.madeira); add('Ouro das sandálias', pares(sandalia.friso), MT.bronze);
}
