/* luva tática: palma sintética, placas nos dedos, nós rígidos e placa no dorso */
const anelDe = (S, y, w, e, off, o = {}) => S.veste(extrudeShape(rect(S.volta - 0.0004, w, 0), e, { bevel: 0 }).mask('fu', (v) => v.x).mask('fv', (v) => v.y).refine({ edge: o.edge ?? 0.0085 }).displace((v) => (o.ruga ?? 0) * noise(v.x * 55 + (o.sem ?? 0), v.y * 40, 3)).move(0, y, e / 2), off);
const frisoDe = (S, y, r, off) => { const n = 90, P = []; for (let i = 0; i < n; i++) P.push(S.p(i / n * S.volta, y, off)); return tube(P, { radius: r, segments: 8, closed: true }); };
const pulso = {}; for (const s of [1, -1]) { const L = s > 0 ? '_L' : '_R', sk = h.skin.attrs.arm.data; pulso[s] = cache('op-pulso' + s, [ops, 10], () => membro(h.skin, J['forearm' + L], J['hand' + L], (i) => h.skin.P[3 * i] * s > 0 && sk[i] > 1.75 && sk[i] < 2.02, -0.004, 0.06, { alisa: 6, off: 0.003, ym: 0.02, nY: 14 })); }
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
    const pt = shape([[-0.03, -0.0085], [0.012, -0.0085], [0.02, -0.003], [0.02, 0.003], [0.012, 0.0085], [-0.03, 0.0085]]).round(0.0022), up = -s * K.volta * 0.2;
    add('Barra da luva' + n, join([anelDe(K, 0.0115, 0.025, 0.0024, 0.0016, { edge: 0.006, ruga: 0.0005, sem: s }).group('*'), frisoDe(K, 0.0236, 0.0015, 0.0036).group('vivo'), frisoDe(K, 0.0006, 0.0011, 0.0034).group('vivo'), K.veste(extrudeShape(pt, 0.0022, { bevel: 0.0007 }).refine({ edge: 0.006 }).move(up, 0.012, 0.0011), 0.004).group('tira'), K.veste(vivo(pt.offset(-0.002), 0.0022, 0.00038).move(up, 0.012, 0), 0.004).group('vivo')]), { '*': base, vivo: linha, tira: cordura({ color: '#34353a' }) });
  }
}
