/* ---------- braços: punhos, bolso com emblemas, cotoveleiras e luvas ---------- */
const armA = blusaV.attrs.arm.data, braco = {}, antebraco = {}, cotovelo = {}, pulso = {};
for (const s of [1, -1]) { const L = s > 0 ? '_L' : '_R', q = (i) => blusaV.P[3 * i] * s > 0, sk = h.skin.attrs.arm.data;
  braco[s] = cache('op-braco' + s, [ops, 14, VB], () => { const T = h.tights, ta = T.attrs.arm.data, A = J['upperarm' + L], B = J['forearm' + L], up = vn(vs(A, B)); return membro(blusaV, A, B, (i) => { if (!q(i) || armA[i] > 0.9) return false; const p = blusaV.p(i), d = vs(p, B), e = va(B, vm(up, vd(d, up))); return armA[i] > 0.16 || (p[1] > 1.36 && (p[0] - e[0]) * s > -0.02); }, 0.1, 0.352, { alisa: 16, off: 0.004, ym: 0.2, nY: 28 }); });
  antebraco[s] = cache('op-anteb' + s, [ops, 10, VB], () => membro(blusaV, J['forearm' + L], J['hand' + L], (i) => q(i) && armA[i] > 1.45 && armA[i] < 1.8, 0.03, 0.14, { alisa: 16, off: 0.004, ym: 0.055, nY: 16 }));
  pulso[s] = cache('op-pulso' + s, [ops, 10], () => membro(h.skin, J['forearm' + L], J['hand' + L], (i) => h.skin.P[3 * i] * s > 0 && sk[i] > 1.75 && sk[i] < 2.02, -0.004, 0.06, { alisa: 6, off: 0.003, ym: 0.02, nY: 14 }));
  const a = vmx(J['upperarm' + L], J['forearm' + L], 0.6), b = vmx(J['forearm' + L], J['hand' + L], 0.4), e = vn(vs(a, b)), ta = h.tights.attrs.arm.data; cotovelo[s] = cache('op-cotov' + s, [ops, 13], () => membro(h.tights, va(J['forearm' + L], e), J['forearm' + L], (i) => h.tights.P[3 * i] * s > 0 && ta[i] > 0.6 && ta[i] < 1.45, -0.09, 0.092, { alisa: 26, off: 0.009, ym: 0.0, nY: 26 })); }
const COT = 0.0085, uCot = (s) => cotovelo[s].volta / 2 - s * 0.01; // folga do pano e centro da cotoveleira
const anelDe = (S, y, w, e, off, o = {}) => S.veste(extrudeShape(rect(S.volta - 0.0004, w, 0), e, { bevel: 0 }).mask('fu', (v) => v.x).mask('fv', (v) => v.y).refine({ edge: o.edge ?? 0.0085 }).displace((v) => (o.ruga ?? 0) * noise(v.x * 55 + (o.sem ?? 0), v.y * 40, 3)).move(0, y, e / 2), off);
const frisoDe = (S, y, r, off) => { const n = 90, P = []; for (let i = 0; i < n; i++) P.push(S.p(i / n * S.volta, y, off)); return tube(P, { radius: r, segments: 8, closed: true }); };
// emblemas: borda de ponto cheio e pano estampado nas medidas do molde
const bordaPonto = (w, hh, e, b = 0.0032) => { const per = (x, y) => (Math.abs(Math.abs(x) - w / 2) < Math.abs(Math.abs(y) - hh / 2) ? y : x); return extrudeShape(rect(w, hh, 0.0016).subtract(rect(w - 2 * b, hh - 2 * b, 0.0008)), e, { bevel: Math.min(b, e) * 0.42, bevelSegments: 3 }).move(0, 0, e / 2).mask('fu', (v) => per(v.x, v.y)).refine({ edge: 0.006 }); };
const pontoCheio = (c = '#1d1d20', c2 = '#3c3d42') => mat({ color: c, rough: 0.8 }).glsl('float a = sin(attr(fu) * 6.2832 / 0.00085) * fine(0.0008), b = fbm(P * 700.0); s.height += 0.00016 * a; s.color = mix(s.color, $c2, 0.35 + 0.35 * a + 0.2 * b); s.rough = 0.78;', { c2 });
// posições das 27 estrelas (módulos a partir do centro do disco), por constelação
const ESTRELAS = [[-2.05, 0.02, 5], [-2.55, -0.72, 4], [-2.18, -1.02, 2], [-2.42, -1.28, 3], [-2.12, -1.6, 3], [-1.88, -1.38, 2.4], [-1.42, -2.05, 5], [0.42, 0.98, 5], [1.05, -0.28, 3.6], [1.72, -0.12, 2.8], [0.02, -0.62, 3.4], [0.02, -1.98, 5], [-0.4, -1.16, 4.4], [0.38, -1.06, 3.4], [0.2, -1.42, 2.2], [0.0, -2.92, 2.2], [1.12, -2.02, 4], [0.82, -2.34, 3.2], [1.42, -2.42, 3.2], [2.32, -0.62, 5], [2.62, -0.98, 3], [2.46, -1.3, 3.2], [2.22, -1.62, 3.4], [1.92, -1.72, 3], [1.68, -1.46, 2.8], [2.02, -1.98, 3], [2.72, -1.5, 2.4]];
const bandeiraMat = () => mat('fabric', { color: '#ffffff', color2: '#ececec', size: 0.0007, depth: 0.7 }).glsl(`
  const float M = 0.00427; vec2 p = vec2(attr(fu), attr(fv)) / M; float w = 0.055;
  vec3 c = vec3(0.0, 0.226, 0.026); float d = abs(p.x) / 8.3 + abs(p.y) / 5.3; c = mix(vec3(0.92, 0.62, 0.004), c, smoothstep(1.0 - w * 0.15, 1.0 + w * 0.15, d));
  float r = length(p); vec3 az = vec3(0.004, 0.024, 0.176); vec2 b = p - vec2(-2.0, -7.0); float rb = length(b);
  az = mix(az, vec3(0.86), smoothstep(8.0 - w, 8.0 + w, rb) * smoothstep(8.5 + w, 8.5 - w, rb));
  float letra = smoothstep(0.17, 0.12, abs(rb - 8.25)) * step(0.42, fract(atan(b.y, b.x) * 41.0)) * step(0.28, fract(rb * 7.0 + 0.2)); az = mix(az, vec3(0.0, 0.2, 0.03), letra * 0.75 * smoothstep(3.3, 3.0, r));
  vec3 st[27] = vec3[27](${ESTRELAS.map((e) => `vec3(${e.map((x) => x.toFixed(3)).join(',')})`).join(',')});
  for (int i = 0; i < 27; i++) az = mix(vec3(0.9), az, smoothstep(st[i].z * 0.027, st[i].z * 0.027 + 0.05, length(p - st[i].xy)));
  c = mix(az, c, smoothstep(3.5 - w, 3.5 + w, r)); s.color *= c * (0.82 + 0.25 * fbm(P * 160.0)); s.rough = 0.72;
  float bo = sin((p.x + p.y * 0.8) * M * 6.2832 / 0.0011) * fine(0.001); s.height += 0.0001 * bo; s.color *= 1.0 + 0.09 * bo;`).res(2.4);
const swatMat = (larg) => mat('fabric', { color: '#131315', color2: '#1b1b1e', size: 0.0008, depth: 0.8 }).decal({ text: 'S.W.A.T', font: 'sans', flat: ['fu', 'fv'], at: [0, 0, 0], size: larg, color: '#e6e6e2', rough: 0.78, height: 0.00045 }).glsl('float b = sin((attr(fu) + attr(fv) * 0.9) * 6.2832 / 0.0011) * fine(0.001); s.height += 0.00008 * b; s.color *= 1.0 + 0.07 * b;').res(2.4);
const mangaV = cache('op-manga', [ops, 14, VB], () => { let m = blusaV.clip((v) => Math.min(v.attr('arm') < 1 ? 1 : 1.77 - v.attr('arm'), 1.5475 - 0.25 * (v.z - 0.03) - v.y));
  for (const s of [1, -1]) { const C = cotovelo[s], uc = uCot(s); m = cede(m, C, (v) => v.x * s > 0 && v.attr('arm') > 0.55 && v.attr('arm') < 1.5, (u, y) => Math.max(naFaixa(y, 0.006, 0.036), S01(1.16, 0.98, Math.hypot(noU(u, uc, C.volta) / 0.051, y / 0.072))), COT - 0.0022); }
  return m; });
function bracos() {
  const M = matsBolso(), pc = panoCamo(), vel = velcro(), band = bandeiraMat(), sw = swatMat(0.0735), bp = pontoCheio();
  for (const s of [1, -1]) { const n = s > 0 ? ' esquerdo' : ' direito', A = braco[s], V = A.volta, u0 = s * V * 0.243;
    // bolso do braço com fole e tampa
    const pf = shape([[-0.0565, 0.176], [0.0565, 0.176], [0.0565, 0.311], [0.047, 0.325], [-0.047, 0.325], [-0.0565, 0.311]]).round(0.006), fole = pf.offset(0.0065);
    add('Bolso do braço' + n, join([A.veste(extrudeShape(fole, 0.0055, { bevel: 0.0022, bevelSegments: 2 }).refine({ edge: 0.0085 }).displace((v) => 0.0012 * noise(v.x * 60, v.y * 60, 1 + s)).move(u0, 0, 0.0028), 0.0015), A.veste(extrudeShape(pf, 0.0062, { bevel: 0.0024, bevelSegments: 3 }).refine({ edge: 0.0085 }).displace((v) => 0.0011 * noise(v.x * 45 + s, v.y * 45, 4)).move(u0, 0, 0.0031), 0.0055)]), pc);
    add('Costura do bolso do braço' + n, join([pf.offset(-0.0045), pf.offset(-0.0085)].map((f) => A.veste(vivo(f, 0.0118, 0.00042).move(u0, 0, 0)))), M.vivo);
    // campos de velcro e emblemas, assentados na mesma curva do bolso
    const yS = 0.2925, yB = 0.2235, poe = (m, y, off) => A.veste(m.move(u0, y, 0), off), campo = (w, hh, y) => poe(plana(rect(w, hh, 0.002), 0.0014, { edge: 0.008, b: 0.0004 }), y, 0.0113);
    add('Velcro do braço' + n, join([campo(0.0965, 0.0475, yS), campo(0.0965, 0.0705, yB)]), vel);
    const pano = (w, hh) => plana(rect(w - 0.004, hh - 0.004), 0.0016, { b: 0.0003, edge: 0.007 });
    add('Emblema S.W.A.T do braço' + n, poe(pano(0.0855, 0.0372), yS, 0.0126), sw); add('Borda do S.W.A.T do braço' + n, poe(bordaPonto(0.0855, 0.0372, 0.0026), yS, 0.0126), bp);
    add('Bandeira do Brasil' + n, poe(pano(0.0855, 0.0598), yB, 0.0126), band); add('Borda da bandeira' + n, poe(bordaPonto(0.0855, 0.0598, 0.0026), yB, 0.0126), bp);
    // punho da farda com aba de velcro
    const F2 = antebraco[s], Vf = F2.volta, ut = s * Vf * 0.2;
    add('Punho' + n, join([anelDe(F2, 0.058, 0.05, 0.0036, 0.0015, { ruga: 0.0026, sem: s * 7 }), frisoDe(F2, 0.0335, 0.0023, 0.0036), frisoDe(F2, 0.0826, 0.0021, 0.0034)]), panoCamo('s.color *= 0.94;'));
    const aba = shape([[-0.026, -0.0165], [0.019, -0.0165], [0.026, -0.008], [0.026, 0.008], [0.019, 0.0165], [-0.026, 0.0165]]).round(0.0025);
    add('Aba do punho' + n, F2.veste(extrudeShape(aba, 0.0034, { bevel: 0.001, bevelSegments: 2 }).refine({ edge: 0.007 }).move(ut, 0.0585, 0.0017), 0.0056), pc); add('Costura da aba do punho' + n, F2.veste(vivo(aba.offset(-0.0028), 0.0036, 0.0004).move(ut, 0.0585, 0), 0.0056), M.vivo);
    // cotoveleira: cinta elástica, base acolchoada com viés e calota rígida
    const C = cotovelo[s], Vc = C.volta, uc = uCot(s), bf = poligono([[0, 0.069], [0.032, 0.0625], [0.047, 0.036], [0.0485, 0], [0.045, -0.04], [0.029, -0.0625], [0, -0.069], [-0.029, -0.0625], [-0.045, -0.04], [-0.0485, 0], [-0.047, 0.036], [-0.032, 0.0625]], 5);
    const ponta = shape([[-0.034, -0.0165], [0.022, -0.0165], [0.031, -0.008], [0.031, 0.008], [0.022, 0.0165], [-0.034, 0.0165]]).round(0.003);
    add('Cinta da cotoveleira' + n, join([anelDe(C, 0.006, 0.036, 0.0022, COT, { edge: 0.0075 }), C.veste(extrudeShape(ponta, 0.0022, { bevel: 0.0007 }).mask('fu', (v) => v.x).mask('fv', (v) => v.y).refine({ edge: 0.0075 }).move(s * Vc * 0.2, 0.006, 0.0011), COT + 0.0022)]), fita({ trava: 0 }));
    add('Costura da cinta da cotoveleira' + n, C.veste(vivo(ponta.offset(-0.0025), 0.0022, 0.0004).move(s * Vc * 0.2, 0.006, 0), COT + 0.0022), M.vivo);
    add('Base da cotoveleira' + n, C.veste(extrudeShape(bf, 0.0078, { bevel: 0.0028, bevelSegments: 3 }).refine({ edge: 0.0065 }).displace((v) => 0.0008 * noise(v.x * 60, v.y * 60, s)).move(uc, 0, 0.0039), COT - 0.0012), cordura({ color: '#292a2e' })); add('Vivo da cotoveleira' + n, C.veste(vivo(bf, 0.0055, 0.0023).move(uc, 0, 0), COT - 0.0012), M.vivo);
    const cf = poligono([[0, 0.0475], [0.02, 0.0462], [0.033, 0.036], [0.0365, 0.015], [0.0355, -0.012], [0.029, -0.034], [0.0165, -0.0455], [0, -0.0485], [-0.0165, -0.0455], [-0.029, -0.034], [-0.0355, -0.012], [-0.0365, 0.015], [-0.033, 0.036], [-0.02, 0.0462]], 5);
    add('Calota da cotoveleira' + n, C.veste(calota(cf, [[0, 0.0172], [0.25, 0.0166], [0.45, 0.0152], [0.65, 0.0125], [0.8, 0.0092], [0.885, 0.0066], [0.905, 0.006], [0.92, 0.0066], [0.955, 0.007], [0.985, 0.006], [1.0, 0.0034], [1.0, -0.0006]]).move(uc, -0.002, 0), COT + 0.0056), plastico({ color: '#26272b', rough: 0.52 }));
  }
}
/* luva tática: palma sintética, placas nos dedos, nós rígidos e placa no dorso */
const dedos = ['index', 'middle', 'ring', 'pinky'];
const luvaV = cache('op-luva', [ops, 11], () => {
  const rw = R.hand_L, nr = vn(vx(vs(R.index_L, rw), vs(R.pinky_L, rw))); // normal da palma em repouso
  let m = h.skin.clip((v) => Math.min(v.x, v.attr('arm') - 1.945)); m = m.attr('dorso', 1, (v) => vd(vs([v.attr('rx'), v.attr('ry'), v.attr('rz')], rw), nr));
  // descobre o lado: a ponta do dedo dobrada vai para a palma (−X na pose)
  let sg = 0; for (let i = 0; i < m.nV; i += 7) { const q = m.p(i); if (q[1] < 0.93 && q[1] > 0.86) sg += Math.sign(m.attrs.dorso.data[i]) * Math.sign(q[0] - (J.hand_L[0] + 0.004)); } if (sg < 0) m = m.attr('dorso', 1, (v) => -v.attr('dorso'));
  m = m.relax(3, { strength: 0.5, sel: (v) => v.y < 0.835 }).displace((v) => 0.0021 + 0.0006 * S01(0.835, 0.8, v.y) + 0.0012 * S01(2.02, 1.95, v.attr('arm')));
  return { m, b: bvhOf(m) }; });
// remendo plano assentado na superfície da mão: x para o lado, y para o punho, z para fora
function noDorso(b, O, N, U0, alc = 0.035) { N = vn(N); const X = vn(vx(U0, N)), U = vx(N, X); const acha = (x, y) => { const o = va(va(O, va(vm(X, x), vm(U, y))), vm(N, alc)), q = b.raycast(o, vm(N, -1)); return q && q.d < alc * 1.9 ? q : null; };
  const p = (x, y, off) => { const q = acha(x, y), e = 0.0022; let n = N; const a = [acha(x + e, y), acha(x - e, y), acha(x, y + e), acha(x, y - e)]; if (a.every(Boolean)) { n = vn(vx(vs(a[0].p, a[1].p), vs(a[2].p, a[3].p))); if (vd(n, N) < 0) n = vm(n, -1); n = vn(va(n, vm(N, 0.6))); } const c = q ? q.p : va(O, va(vm(X, x), vm(U, y))); return va(c, vm(n, off)); };
  return { p, veste: (m, off = 0) => m.warp((v) => p(v.x, v.y, v.z + off)) }; }
const luvaPecas = cache('op-luvapecas', [ops, 11], () => { const { b } = luvaV, W = J.hand_L, placas = [], cost = [], nos = [], met = [];
  const mc = dedos.map((d) => J[d + '_L']), dir = vn(vs(vmx(mc[1], mc[2], 0.5), W)), lad = vn(vs(mc[0], mc[3])); let N = vn(vx(lad, dir)); if (N[0] < 0) N = vm(N, -1);
  const U = vm(dir, -1), meio = (t) => vmx(W, vmx(mc[1], mc[2], 0.5), t);
  // placa retangular do dorso, com friso e costura em volta
  const D = noDorso(b, meio(0.44), N, U); placas.push(D.veste(extrudeShape(rect(0.0475, 0.0335, 0.0045), 0.0046, { bevel: 0.0014, bevelSegments: 3 }).refine({ edge: 0.0042 }).move(0, 0, 0.0023), 0.0006), D.veste(extrudeShape(rect(0.0395, 0.0255, 0.003), 0.0016, { bevel: 0.0006 }).refine({ edge: 0.0042 }).move(0, 0, 0.0008), 0.0051)); cost.push(D.veste(vivo(rect(0.0535, 0.0395, 0.006), 0.0006, 0.00045)), D.veste(vivo(rect(0.0435, 0.0295, 0.0035), 0.0056, 0.0004)));
  // barra dos nós com quatro calotas
  const c0 = vmx(mc[1], mc[2], 0.5), nN = noDorso(b, c0, N, U), X = vn(vx(U, N)), Uy = vx(N, X), pts = mc.map((c) => { const d = vs(c, c0); return [vd(d, X), vd(d, Uy)]; });
  let S = sdf.limb(pts.map(([x, y], i) => [...nN.p(x, y + 0.0012, -0.0002), [0.0082, 0.0088, 0.0086, 0.0076][i]])); const pl2 = pts.map(([x, y], i) => ({ c: nN.p(x, y + 0.0005, 0.0032), r: [0.0088, 0.0093, 0.009, 0.0079][i] })); for (const q of pl2) S = S.add(sdf.sphere(q.r).at(...q.c), 0.0022); for (let i = 0; i < 3; i++) { const a = vmx(pl2[i].c, pl2[i + 1].c, 0.5); S = S.sub(sdf.capsule(va(a, va(vm(U, 0.014), vm(N, 0.0062))), va(a, va(vm(U, -0.014), vm(N, 0.0062))), 0.0021), 0.0018); }
  nos.push(S.mesh({ res: 0.0011 })); for (const q of pl2) { const e = vn(va(N, vm(U, -0.35))); met.push(lathe([[0, 0.0009], [0.0016, 0.0008], [0.0023, 0]], { segments: 18 }).align(e, va(q.c, vm(e, q.r - 0.0002)))); }
  // placas dos dedos: duas por dedo, uma no polegar
  for (const d of [...dedos, 'thumb']) { const js = [J[d + '_L'], J[d + '2_L'], J[d + '3_L']], ls = d === 'thumb' ? [1] : [0, 1]; for (const k of ls) { const a = js[k], c = js[k + 1], t = vn(vs(c, a)), n0 = d === 'thumb' ? vn([0.75, 0.1, 0.65]) : N, n = vn(vs(n0, vm(t, vd(n0, t)))), len = vdist(a, c), w = d === 'pinky' ? 0.0105 : d === 'thumb' ? 0.0135 : 0.0122, G = noDorso(b, vmx(a, c, k === 0 ? 0.66 : 0.5), n, vm(t, -1), 0.02), f = rect(w, len * (k === 0 ? 0.5 : 0.62), 0.0024);
    placas.push(G.veste(extrudeShape(f, 0.0024, { bevel: 0.0009, bevelSegments: 2 }).refine({ edge: 0.0036 }).move(0, 0, 0.0012), 0.0002)); cost.push(G.veste(vivo(f.offset(0.0017), 0.0004, 0.00036))); } }
  return { placas: join(placas), cost: join(cost), nos: join(nos), met: join(met) }; });
function luvas() {
  const { m } = luvaV, P = luvaPecas, g = m.region((v) => -v.attr('dorso') - 0.0028, 'palma'), linha = mat('fabric', { color: '#3f4045', color2: '#3f4045', size: 0.0009 });
  const malha = mat('knit', { color: '#232428', size: 0.0026 }).glsl('s.color *= 0.8 + 0.3 * fbm(P * 60.0);'), base = mat('fabric', { color: '#2b2c31', color2: '#33343a', size: 0.0009, depth: 0.8 }).glsl('float d = attr(dorso); float l = smoothstep(0.0005, 0.0002, abs(d - 0.0012)), k = smoothstep(0.3, 0.42, abs(fract(P.y * 420.0 + P.z * 160.0) - 0.5) * 2.0); s.color = mix(s.color, s.color * 1.8 + 0.01, l * k * 0.7); s.height -= 0.00035 * smoothstep(0.0009, 0.0, abs(d + 0.0002)); float a = fbm(P * 70.0), b = 1.0 - abs(noise(P * vec3(60.0, 160.0, 60.0))) * 2.0; s.height += 0.0004 * pow(sat(b), 4.0); s.color *= 0.85 + 0.25 * a; s.rough = 0.85;').layer('edgewear', { amount: 0.15, color: '#5d5e63', metal: 0, rough: 0.8 });
  const web = vmx(J.thumb2_L, J.index_L, 0.42), cou = mat({ color: '#26272b', rough: 0.78 }).glsl('float a = fbm(P * 40.0), b = fbm(P * 600.0); s.color *= 0.86 + 0.24 * a + 0.12 * b; s.height += 0.00006 * b; float g = step(0.5, fract(P.y * 260.0 + P.z * 260.0)) * step(0.5, fract(P.y * 260.0 - P.z * 260.0)), w = max(smoothstep(0.024, 0.0228, distance(P, $web)), smoothstep(0.842, 0.838, P.y)); s.height += 0.00028 * g * w; s.color *= 1.0 - 0.28 * w; float v = 1.0 - abs(noise(P * vec3(70.0, 120.0, 70.0))) * 2.0; s.height += 0.0004 * pow(sat(v), 5.0); s.rough = 0.82 - 0.1 * w;', { web }), pl = plastico({ color: '#2b2c30', rough: 0.5 });
  for (const s of [1, -1]) { const n = s > 0 ? ' esquerda' : ' direita', o = { scale: [s, 1, 1] }, K = pulso[s];
    add('Luva' + n, g, { '*': base, palma: cou }, o); add('Placas da luva' + n, P.placas, cordura({ color: '#3d3e43' }), o); add('Costuras da luva' + n, P.cost, linha, o); add('Nós da luva' + n, P.nos, pl, o);
    // malha de baixo com pregas; barra da luva por cima, com tira de fechamento na palma
    add('Malha do punho' + n, anelDe(K, 0.036, 0.056, 0.0018, 0.0002, { edge: 0.0042 }).displace((v) => 0.0012 * Math.sin((v.y + 0.12 * v.x + 0.1 * v.z) * 640) + 0.0011 * noise(v.x * 90, v.y * 120, v.z * 90)), malha);
    const pt = shape([[-0.03, -0.0085], [0.012, -0.0085], [0.02, -0.003], [0.02, 0.003], [0.012, 0.0085], [-0.03, 0.0085]]).round(0.0022), up = -s * K.volta * 0.2;
    add('Barra da luva' + n, join([anelDe(K, 0.0115, 0.025, 0.0024, 0.0016, { edge: 0.006, ruga: 0.0005, sem: s }).group('*'), frisoDe(K, 0.0236, 0.0015, 0.0036).group('vivo'), frisoDe(K, 0.0006, 0.0011, 0.0034).group('vivo'), K.veste(extrudeShape(pt, 0.0022, { bevel: 0.0007 }).refine({ edge: 0.006 }).move(up, 0.012, 0.0011), 0.004).group('tira'), K.veste(vivo(pt.offset(-0.002), 0.0022, 0.00038).move(up, 0.012, 0), 0.004).group('vivo')]), { '*': base, vivo: linha, tira: cordura({ color: '#34353a' }) });
  }
}
