/* ---------- braços: cotoveleira, manopla, corda do punho, guarda da mão, luva, chapas dos dedos e garras. Lado esquerdo (+X), depois espelha ---------- */
const COT = J.forearm_L, PUL = J.hand_L, TB = vn(vs(COT, PUL)), LB_ = vdist(COT, PUL), XB = vn(vs([1, 0, 0], vm(TB, TB[0]))), ZB = vx(XB, TB);
// antebraço: a = ângulo a partir de fora (+ para a frente), y = altura acima do punho
const RA = [[-0.03, 0.036, 0.04], [0, 0.038, 0.043], [0.05, 0.044, 0.048], [0.12, 0.049, 0.053], [0.2, 0.052, 0.056], [0.26, 0.053, 0.056]], R0B = 0.052;
const noAnte = (a, y, h = 0) => { const [rx, rz] = lerTab(RA, y), c = Math.cos(a), s = Math.sin(a), n = vn(va(vm(XB, c / rx), vm(ZB, s / rz))); return va(va(PUL, vm(TB, y)), va(va(vm(XB, c * rx), vm(ZB, s * rz)), vm(n, h))); };
const mAnte = (dh = 0, giro = 0) => inversa((u, y, h) => noAnte(u / R0B + giro, y, h + dh));
const orient = noAnte(0.5, 0.1, 0.01); // (só para conferir o sentido)
const anel = (f, r, o = {}) => tube(Array.from({ length: 72 }, (_, i) => f(i / 72 * TAU)), { radius: r, closed: true, segments: 10, steps: 144, ...o });
const manopla = cache('oni-manopla', { COT, PUL, RA }, () => {
  const L = [], fr = [], ve = [], o = { w: 0.0042, a: 0.0036, esp: 0.0026, bisel: 0.008, alto: 0.0042, aresta: 0.0045 };
  // chapa das costas do braço, com vinco no meio
  L.push(chapa([[-0.036, 0.196, 0], [-0.018, 0.206, 1], [0, 0.216], [0.018, 0.206, 1], [0.036, 0.196], [0.041, 0.15, 1], [0.0385, 0.1, 1], [0.036, 0.062], [0.018, 0.05], [0, 0.06], [-0.018, 0.05], [-0.036, 0.062], [-0.0385, 0.1, 1], [-0.041, 0.15, 1]].map(([x, y, c]) => (c ? [x, y, 1] : [x, y])), mAnte(0.006), { ...o, rel: (x, y) => 0.0045 * Math.exp(-Math.abs(x) / 0.011) - 0.0016 * Math.exp(-(((Math.abs(x) - 0.022 - 0.01 * Math.sin(y * 34)) / 0.0014) ** 2)) }));
  // lâmina vermelha com lança de ouro no vinco
  const M0 = mAnte(0.0125);
  ve.push(chapa([[0, 0.202], [0.0042, 0.17], [0.0026, 0.12], [0.0036, 0.09], [0, 0.074], [-0.0036, 0.09], [-0.0026, 0.12], [-0.0042, 0.17]], M0, { friso: false, bisel: 0.003, alto: 0.0026, aresta: 0.002, esp: 0.004 }).placa);
  fr.push(moldura([[0, 0.207], [0.0066, 0.172], [0.0044, 0.12], [0.0056, 0.09], [0, 0.067], [-0.0056, 0.09], [-0.0044, 0.12], [-0.0066, 0.172]], mAnte(0.0105), { w: 0.0024, a: 0.0034, perfil: BISEL, passo: 0.002 }));
  // chapas da frente, de trás e de dentro
  const LADO = [[-0.024, 0.19], [-0.006, 0.2, 1], [0.012, 0.204], [0.022, 0.188], [0.024, 0.12, 1], [0.02, 0.066], [0.004, 0.055], [-0.018, 0.064], [-0.012, 0.09], [-0.022, 0.108], [-0.026, 0.15, 1]];
  for (const [g, e] of [[1.45, 1], [-1.45, -1], [2.6, 1], [-2.6, -1]]) L.push(chapa(e > 0 ? LADO : outroLado(LADO), mAnte(0.0035, g), { ...o, w: 0.0036, a: 0.003, rel: (x, y) => 0.0022 * Math.exp(-(((x - e * 0.004) / 0.006) ** 2)) - 0.0012 * Math.exp(-(((x + e * 0.006 + 0.1 * (y - 0.12)) / 0.0013) ** 2)) }));
  for (const g of [1.45, -1.45, 2.6, -2.6]) ve.push(chapa([[0.002, 0.168], [0.0052, 0.14], [0.0015, 0.1], [-0.0022, 0.135]], mAnte(0.0075, g), { friso: false, bisel: 0.003, alto: 0.0018, aresta: 0.0025, esp: 0.003 }).placa);
  // boca da manopla: aba aberta, recortada em bicos
  const ybaixo = (a) => 0.012 - 0.013 * Math.abs(Math.cos(a * 1.5)) ** 2.2 + 0.004 * Math.cos(a * 3), aba = (a, t, h = 0) => { const y = lerp(0.062 + 0.006 * Math.cos(a * 3), ybaixo(a), t); return noAnte(a, y, 0.004 + 0.0155 * t ** 1.6 + h + 0.0012 * Math.cos(a * 9) * t); };
  const n = 132, fora = gridSurface(n, 12, (i, j) => aba(i / n * TAU, j / 12, 0.0014), { wrapU: true }), dentro = gridSurface(n, 12, (i, j) => aba(i / n * TAU, j / 12, -0.0018), { wrapU: true, flip: true });
  L.push({ placa: join([fora, dentro]) }); fr.push(anel((a) => aba(a, 1.0, 0), 0.0031), anel((a) => aba(a, 0.62, 0.0022), 0.0013), anel((a) => aba(a, 0.02, 0.0016), 0.0024));
  // rebites e botão no pulso
  for (const a of [-0.95, -0.4, 0.4, 0.95, 2, -2, 3]) fr.push(bola(0.0034).move(...aba(a, 0.32, 0.0024)));
  fr.push(bola(0.0072).scale(1, 1, 1).move(...noAnte(0, 0.05, 0.0125)), torus(0.0088, 0.0018, { segments: 28, sides: 8 }).align(XB, noAnte(0, 0.05, 0.0118)));
  return { placa: junta(L, 'placa'), friso: join([junta(L, 'friso'), ...fr]), laca: join(ve) };
});
/* cotoveleira: concha preta com aro duplo, estrela de ouro e esporão */
const CC = [COT[0] + 0.064, COT[1] - 0.034, COT[2] - 0.014];
// quadro próprio: u para a frente, y para cima, altura para fora
const noCot = (dh = 0) => inversa((u, y, h) => { const R = 0.054, Rv = 0.07, a = u / R, b = y / Rv, r = R + h + dh; const X = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; const n = va(va(vm(vn([1, 0.12, 0]), X[0]), vm(vn([-0.12, 1, 0]), X[1])), vm([0, 0, 1], X[2])); return va([CC[0] - R + 0.004, CC[1], CC[2]], va(vm(n, r), [0, y * 0.35, 0])); });
const lc = (L) => L.map(([x, y, c]) => [(x - 284) / 1384 * 1.04, (1016 - y) / 1384 * 1.04, ...(c ? [1] : [])]);
const cotoveleira = cache('oni-cotoveleira', { CC }, () => {
  const L = [], fr = [], o = { w: 0.0068, a: 0.0052, esp: 0.003, bisel: 0.009, alto: 0.0042, aresta: 0.0045 };
  L.push(chapa(lc([[176, 1024], [182, 968, 1], [222, 930, 1], [285, 916, 1], [346, 932, 1], [390, 976, 1], [398, 1026], [352, 1046], [322, 1062], [288, 1112], [250, 1064], [214, 1050]]), noCot(0), o));
  // chapas em V de baixo, encaixadas
  L.push(chapa(lc([[196, 1046], [246, 1058], [286, 1106], [328, 1058], [380, 1040], [372, 1090], [330, 1106], [288, 1152], [244, 1108], [206, 1096]]), noCot(-0.004), { ...o, w: 0.0046, a: 0.004 }));
  // estrela e asas
  const st = chapa(lc([[274, 924], [290, 980], [304, 1006], [290, 1020], [275, 1062], [260, 1020], [245, 1006], [259, 980]]), noCot(0.0055), { friso: false, bisel: 0.014, alto: 0.0075, aresta: 0.003, esp: 0.005 }).placa;
  const asa = (P) => chapa(lc(P), noCot(0.0045), { friso: false, bisel: 0.007, alto: 0.0044, aresta: 0.003, esp: 0.004 }).placa;
  fr.push(st, asa([[158, 1014], [196, 1004, 1], [236, 1010], [252, 1030], [230, 1040], [208, 1058], [186, 1052]]), asa([[402, 980], [356, 996, 1], [314, 1010], [300, 1030], [324, 1040], [352, 1050], [392, 1036]]), asa([[210, 1062], [240, 1066], [272, 1100], [284, 1140], [252, 1108]]), asa([[356, 1056], [326, 1064], [298, 1100], [288, 1140], [320, 1106]]));
  // esporões
  const M = noCot(0), esp = (u, y, d, L_, r) => { const a = M(u, y, -0.004), D = vn(d), b = va(a, vm(D, L_ * 0.5)), c = va(va(a, vm(D, L_)), [0, L_ * 0.22, 0]); return tube([[...a, r], [...va(a, vm(D, L_ * 0.2)), r * 0.92], [...b, r * 0.6], [...c, 0.0004]], { segments: 18, steps: 26, caps: 'round' }); };
  fr.push(esp(-0.034, 0.02, [0.75, 0.62, -0.42], 0.052, 0.0105), esp(0.03, 0.022, [0.5, 0.8, 0.25], 0.04, 0.0088), torus(0.0112, 0.0022, { segments: 26, sides: 8 }).align([0.75, 0.62, -0.42], M(-0.034, 0.02, 0.003)), torus(0.0095, 0.002, { segments: 26, sides: 8 }).align([0.5, 0.8, 0.25], M(0.03, 0.022, 0.003)));
  for (const [x, y] of [[196, 1000], [376, 1000], [285, 938]]) fr.push(bola(0.003).move(...noCot(0.005)(...lc([[x, y]])[0], 0)));
  return { placa: junta(L, 'placa'), friso: join([junta(L, 'friso'), ...fr]) };
});
/* pano preto do braço, com rugas de anel, e as faixas vermelhas embaixo do cotovelo */
const EIXO_P = [[0.27, 1.475, -0.008], [0.3, 1.425, -0.004], [COT[0] - 0.002, COT[1], COT[2]], ...[0.19, 0.12, 0.06].map((y) => va(PUL, vm(TB, y)))];
const panoBraco = cache('oni-pano-braco', { EIXO_P }, () => { const F = trilho(EIXO_P, 120); return gridSurface(84, 120, (i, j) => { const f = F[j], a = i / 84 * TAU, t = j / 120, r = lerp(0.053, 0.048, t) + 0.007 * dobra(Math.cos(a) * 1.2 + t * 3, t * 10 + Math.sin(a) * 1.4, 2) + 0.0035 * dobra(Math.sin(a) * 2.5, t * 19 + Math.cos(a) * 0.8, 6) - 0.005; return va(f.p, va(vm(f.X, Math.cos(a) * r), vm(f.Y, Math.sin(a) * r))); }, { wrapU: true }); });
const faixasBraco = cache('oni-faixas-braco', { COT, PUL }, () => { const L = []; for (const [y0, inc, w] of [[0.216, 0.014, 0.0095], [0.19, -0.012, 0.0085], [0.234, -0.006, 0.0075]]) { const c = (a) => [a, y0 + inc * Math.cos(a - 0.6)]; L.push(gridSurface(110, 12, (i, j) => { const a = i / 110 * TAU, b = j / 12 * TAU, [q, y] = c(a); return noAnte(q, y + Math.cos(b) * w * (1 + 0.1 * noise(a * 3, y0 * 90, 1)), 0.0035 + 0.0032 * Math.sin(b) + 0.0008 * Math.cos(a * 30 + b * 3)); }, { wrapU: true, wrapV: true, flip: true })); } return join(L); });
// corda grossa do punho, em duas voltas
const cordaPunho = cache('oni-corda-punho', { PUL }, () => join([[0.0, 0.004, 0.0108], [-0.0185, -0.003, 0.0102]].map(([y, inc, r]) => corda(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU; return noAnte(a, y + inc * Math.cos(a), 0.0035); }), { r, fechada: true, volta: 3.8, nu: 14 }))));
/* mão */
const DEDOS = ['index', 'middle', 'ring', 'pinky'], EM = vn(vs(PUL, J.middle_L)), LM = vn(vs(vs(J.index_L, J.pinky_L), vm(EM, vd(vs(J.index_L, J.pinky_L), EM)))), DM = vm(vx(LM, EM), vx(LM, EM)[0] > 0 ? 1 : -1);
const luva = cache('oni-luva', CORPO, () => { const m = PELE.clip((v) => Math.min(v.x - 0.285, PUL[1] + 0.045 - v.y, v.y - 0.85)); const ten = DEDOS.map((d) => [va(PUL, vm(EM, 0.004)), J[d + '_L']]); return m.warp((v) => { const p = [v.x, v.y, v.z], n = [v.nx, v.ny, v.nz], dor = S01(0.3, 0.8, vd(n, DM)); let q = 0; for (const [a, b] of ten) { const d = vs(b, a), t = clamp(vd(vs(p, a), d) / vd(d, d), 0, 1); q += Math.exp(-((vdist(p, va(a, vm(d, t))) - 0.0 - 0.017) ** 2) / 2e-5) * 0; const w = vs(p, va(a, vm(d, t))), s = Math.abs(vd(w, LM)); q += dor * 0.0026 * Math.exp(-((s / 0.0032) ** 2)) * S01(0, 0.12, t) * S01(1.0, 0.9, t); } return va(p, vm(n, 0.0009 + q)); }); });
const superficieMao = (() => { let b = null; return (o, d) => { b ??= bvhOf(PELE); const r = b.raycast(va(o, vm(d, 0.09)), vm(d, -1)); return r ? r.p : null; }; })();
const dedosArm = cache('oni-dedos', CORPO, () => {
  const pl = [], ve = [], ga = [], ou = [], n0 = { X: 0 };
  const seg = (a, b, dor, r, larg, { bico = 0, joia = true } = {}) => { // chapa em telha sobre uma falange, de a até b
    const T = vn(vs(a, b)), D = vn(vs(dor, vm(T, vd(dor, T)))), Xs = vx(T, D), Lf = vdist(a, b), P = [[0, Lf + 0.004], [larg * 0.62, Lf - 0.001], [larg, Lf * 0.7], [larg * 0.78, Lf * 0.34], [larg * 0.5, 0.003], [0, -0.003 - bico]], C = [...P, ...P.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
    const M = (u, y, h) => { const q = u / r, R = r + 0.0012 + h; return va(va(b, vm(T, y)), va(vm(Xs, Math.sin(q) * R), vm(D, Math.cos(q) * R))); };
    const M2 = Object.assign((u, y, h) => M(u, y, h), { inv: vd(vx(Xs, T), D) < 0 }), c = chapa(C.reverse(), M2, { w: 0.0016, a: 0.0014, esp: 0.0012, bisel: 0.004, alto: 0.0026, aresta: 0.0026, passo: 0.0018, rel: (x) => 0.0014 * Math.exp(-Math.abs(x) / 0.003) }); pl.push(c.placa); ou.push(c.friso);
    if (joia) ve.push(chapa([[0, Lf * 0.86], [larg * 0.3, Lf * 0.6], [larg * 0.16, Lf * 0.3], [0, Lf * 0.12], [-larg * 0.16, Lf * 0.3], [-larg * 0.3, Lf * 0.6]].reverse(), Object.assign((u, y, h) => M(u, y, h + 0.0034), { inv: M2.inv }), { friso: false, bisel: 0.002, alto: 0.0016, aresta: 0.002, esp: 0.002, passo: 0.0018 }).placa);
  };
  const garra = (a, b, dor, r, L_) => { const T = vn(vs(b, a)), D = vn(vs(dor, vm(T, vd(dor, T)))), p = (t, d) => va(a, va(vm(T, t), vm(D, d))); ga.push(tube([[...p(-0.004, 0.0005), r * 1.12], [...p(L_ * 0.3, 0.001), r * 1.08], [...p(L_ * 0.6, -0.0002), r * 0.8], [...p(L_ * 0.84, -0.0038), r * 0.42], [...p(L_, -0.0085), 0.0004]], { segments: 18, steps: 30, caps: 'round', flat: 0.86 })); };
  for (const [i, d] of DEDOS.entries()) { const a = J[d + '_L'], b = J[d + '2_L'], c = J[d + '3_L'], k = [1, 1.04, 1, 0.86][i], r = 0.0092 * k, T1 = vn(vs(b, a)), T2 = vn(vs(c, b)), eixo = LM; const D1 = vm(vx(eixo, T1), vd(vx(eixo, T1), DM) > 0 ? 1 : -1), D2 = vm(vx(eixo, T2), vd(vx(eixo, T2), DM) > -0.2 ? 1 : -1); seg(a, b, D1, r * 1.05, 0.0115 * k, { bico: 0.002 }); seg(b, c, D2, r * 0.98, 0.0102 * k); garra(c, va(c, vm(T2, 0.03)), D2, r * 0.98, 0.052 * k);
    // gota de ouro com pedra vermelha no nó do dedo
    const s = superficieMao(va(a, vm(EM, 0.002)), DM) ?? va(a, vm(DM, 0.012)), Mg = Object.assign((u, y, h) => va(s, va(va(vm(LM, u), vm(EM, y)), vm(DM, h - 0.0005 - 14 * u * u - 6 * y * y))), { inv: vd(vx(LM, EM), DM) < 0 }), G = [[0, 0.019 * k], [0.0035 * k, 0.006], [0.0078 * k, -0.001], [0.0052 * k, -0.007], [0, -0.0092], [-0.0052 * k, -0.007], [-0.0078 * k, -0.001], [-0.0035 * k, 0.006]].reverse(); ou.push(chapa(G, Mg, { friso: false, bisel: 0.005, alto: 0.0046, aresta: 0.002, esp: 0.004, passo: 0.0018 }).placa); ve.push(chapa(G.map(([x, y]) => [x * 0.5, y * 0.5 - 0.001]), (Object.assign((u, y, h) => Mg(u, y, h + 0.0038), { inv: Mg.inv })), { friso: false, bisel: 0.003, alto: 0.0026, aresta: 0.0016, passo: 0.0014 }).placa); }
  // polegar
  { const a = J.thumb2_L, b = J.thumb3_L, m0 = J.thumb_L, T = vn(vs(b, a)), fora = vn(vs([0.75, 0.1, 0.55], vm(T, vd([0.75, 0.1, 0.55], T)))); seg(m0, a, fora, 0.0112, 0.0118); seg(a, b, fora, 0.0104, 0.0114); garra(b, va(b, vm(T, 0.03)), fora, 0.0104, 0.056); }
  // guarda das costas da mão
  const Mg = Object.assign((u, y, h) => { const o = va(PUL, va(vm(LM, u), vm(EM, y))), s = superficieMao(o, DM), q = s ? vd(vs(s, PUL), DM) : 0.012; return va(o, vm(DM, Math.max(q, 0.021 - 9 * u * u) + 0.0035 + h)); }, { inv: vd(vx(LM, EM), DM) < 0 }), p = (x, y) => [-(x - 1240) * 0.00034, (418 - y) * 0.00034 - 0.022], X = (L) => L.map(([x, y, c]) => [...p(x, y), ...(c ? [1] : [])]);
  // nervuras de chapa das costas da mão até o nó de cada dedo, com filete vermelho
  for (const [i, d] of DEDOS.entries()) { const q = vs(J[d + '_L'], PUL), u1 = vd(q, LM), y1 = vd(q, EM), u0 = u1 * 0.72, y0 = -0.072, larg = 0.0088, P = [[0, 0], [larg, 0.012], [larg * 0.8, 0.6], [larg * 0.45, 0.88], [0, 0.97], [-larg * 0.45, 0.88], [-larg * 0.8, 0.6], [-larg, 0.012]], Q = (L, k = 1) => L.map(([x, t]) => [lerp(u0, u1, t) + x * k, lerp(y0, y1 + 0.012, t)]); const c = chapa(Q(P), Object.assign((u, y, h) => Mg(u, y, h - 0.0062), { inv: Mg.inv }), { w: 0.0014, a: 0.0012, esp: 0.002, bisel: 0.004, alto: 0.0036, aresta: 0.003, passo: 0.0022 }); pl.push(c.placa); ou.push(c.friso); ve.push(chapa(Q([[0, 0.2], [0.0018, 0.45], [0.0012, 0.8], [0, 0.9], [-0.0012, 0.8], [-0.0018, 0.45]]), Object.assign((u, y, h) => Mg(u, y, h - 0.0024), { inv: Mg.inv }), { friso: false, bisel: 0.0018, alto: 0.0016, aresta: 0.002, esp: 0.002, passo: 0.002 }).placa); }
  const o = { w: 0.0052, a: 0.0042, esp: 0.0028, bisel: 0.006, alto: 0.003, aresta: 0.004 }, g = chapa(X([[1162, 442], [1200, 396], [1240, 408], [1290, 396], [1326, 440], [1312, 492], [1292, 552], [1240, 566], [1160, 548], [1148, 500]]), Mg, o), w1 = chapa(X([[1150, 440], [1096, 530], [1118, 548], [1146, 540], [1140, 498]]), (Object.assign((u, y, h) => Mg(u, y, h - 0.003), { inv: Mg.inv })), { ...o, w: 0.004 }), w2 = chapa(X([[1334, 438], [1392, 494], [1412, 486], [1388, 530], [1320, 520], [1326, 486]]), (Object.assign((u, y, h) => Mg(u, y, h - 0.003), { inv: Mg.inv })), { ...o, w: 0.004 });
  pl.push(g.placa, w1.placa, w2.placa); ou.push(g.friso, w1.friso, w2.friso, ...[[[1238, 482], [1220, 512, 1], [1194, 530]], [[1238, 482], [1256, 512, 1], [1282, 530]], [[1238, 482], [1238, 520]]].map((l) => moldura(X(l), Mg, { w: 0.0036, a: 0.0066, perfil: BISEL, fechado: false, ponta: 5, passo: 0.002 })), chapa(X([[1238, 414], [1248, 436], [1238, 468], [1228, 436]]), Mg, { friso: false, bisel: 0.004, alto: 0.0068, aresta: 0.002, esp: 0.002, passo: 0.002 }).placa);
  return { placa: join(pl), laca: join(ve), garras: join(ga), ouro: join(ou.filter(Boolean)) };
});
function bracos() {
  add('Pano dos braços', pares(panoBraco), MT.pano); add('Faixas vermelhas dos braços', pares(faixasBraco), MT.panoV);
  add('Cotoveleiras', pares(cotoveleira.placa), MT.chapa); add('Ouro das cotoveleiras', pares(cotoveleira.friso), MT.ouro);
  add('Manoplas', pares(manopla.placa), MT.chapa); add('Ouro das manoplas', pares(manopla.friso), MT.ouro); add('Laca das manoplas', pares(manopla.laca), MT.laca);
  add('Cordas dos punhos', pares(cordaPunho), MT.corda); add('Luvas', pares(luva), MT.couro);
  add('Chapas das mãos', pares(dedosArm.placa), MT.chapa); add('Laca das mãos', pares(dedosArm.laca), MT.laca); add('Garras', pares(dedosArm.garras), MT.laca); add('Ouro das mãos', pares(dedosArm.ouro), MT.ouro);
}
