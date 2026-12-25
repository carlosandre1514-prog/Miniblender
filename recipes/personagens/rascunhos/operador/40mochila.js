/* ---------- mochila ---------- */
// calota de tecido estufado: costas em z = 0, base larga e topo redondo
const saco = (w, hh, d, o = {}) => { const s = o.seed ?? 3; return sdf.box(w, hh, d * 2, o.r ?? 0.045).at(0, 0, 0).and(sdf.box(w + 0.1, hh + 0.1, d + 0.1, 0.004).at(0, 0, (d + 0.1) / 2), 0.012).mesh({ res: o.res ?? 0.0065 }).refine({ edge: 0.011 }).displace((v) => (v.z < 0.004 ? 0 : (o.amassa ?? 0.004) * (noise(v.x * 17 + s, v.y * 13, v.z * 15 + s) + 0.6 * noise(v.x * 34 + s, v.y * 30 + 4, v.z * 30)) + (o.bojo ?? 0.006) * S01(0.2, 1, v.z / d) * (1 - (2 * v.x / w) ** 2) * (1 - (2 * v.y / hh) ** 2))); };
// contorno do saco numa altura fixa z, para vivos e zíper
const volta = (w, hh, r, z, fora = 0) => { const s = rect(w + 2 * fora, hh + 2 * fora, r + fora).outer; return pontilha(s, 0.008).map(([x, y]) => [x, y, z]); };
const M_moch = (() => { const u = VT / 2, B = tronco.base(u, 1.324, 0.0245); return B; })();
function mochila() {
  const M = matsBolso(), W = 0.222, H = 0.408, D = 0.082, KX = W / 0.262, KY = H / 0.44, onde = (dx, dy, dz, rz = 0) => pousa(deslocado(M_moch, dx, dy, dz, rz)), poe = (n, m, mm, dx = 0, dy = 0, dz = 0, rz = 0) => add(n, m, mm, onde(dx, dy, dz, rz));
  const corpo = cache('op-moch', [7, W, H, D], () => saco(W, H, D, { r: 0.046, seed: 3 })), b = bvhOf(corpo);
  const costura = join([tube(volta(W, H, 0.046, D * 0.34, 0.0012), { radius: 0.0021, segments: 8, closed: true }), tube(volta(W, H, 0.046, D * 0.66, 0.0012), { radius: 0.0021, segments: 8, closed: true })]);
  poe('Mochila', corpo, cordura()); poe('Vivos da mochila', costura, M.vivo);
  poe('Zíper da mochila', join([1, -1].map((s) => tube(volta(W, H, 0.046, D * 0.5 + s * 0.0024, 0.0004), { radius: 0.0013, segments: 6, closed: true }))), mat('plastic', { color: '#0f0f11', rough: 0.4 }));
  // aba da frente com oito fileiras de passadores
  const fz = D + 0.004, aba = [], sobre = (m, off) => m.warp((v) => { const q = b.raycast([v.x, v.y, 0.4], [0, 0, -1]); return [v.x, v.y, (q ? q.p[2] : D) + v.z + off]; });
  const alisado = (m, off) => m.warp((v) => { const x = 2 * v.x / W, y = 2 * v.y / H; return [v.x, v.y, D + 0.007 * (1 - x * x) * (1 - y * y) - 0.022 * S01(0.72, 1, Math.abs(y)) + v.z + off]; });
  // painel da frente: fundo rebaixado, sete fitas soltas com vão escuro, retalho no alto e bolso com tampa embaixo
  const pf = rect(0.166, 0.288, 0.012).move(0, 0.0245), larg = 0.154;
  aba.push(alisado(extrudeShape(pf, 0.0055, { bevel: 0.0022, bevelSegments: 3 }).refine({ edge: 0.01 }), 0.0022).group('*'), alisado(vivo(pf, 0.0048, 0.0034), 0.001).group('vivo'));
  for (const s of [1, -1]) aba.push(alisado(plana(rect(0.0135, 0.27, 0.001).move(s * 0.0752, 0.0195), 0.0026, { vert: true, edge: 0.009 }), 0.0118).group('vivo'));
  for (let k = 0; k < 7; k++) { const y = 0.1415 - k * 0.0385; // cada fita cede um pouco no meio, como fita frouxa
    aba.push(alisado(estufa(tira(-larg / 2, larg / 2, y, 0.0238, 0.0021, { edge: 0.0062 }), 0.0385, 0.0046).warp((v) => [v.x, v.y - 0.0011 * Math.cos(v.x * 38 + k * 1.7), v.z + 0.0009 * noise(v.x * 30 + k * 5, v.y * 40, 2)]), 0.0088).group('fita'));
    for (const x of [-0.0385, 0, 0.0385]) aba.push(alisado(vivo(rect(0.0034, 0.0205, 0.0006).move(x, y), 0.0022, 0.00038), 0.0088).group('vivo')); }
  aba.push(alisado(estufa(plana(rect(0.061, 0.046, 0.002).move(0, 0.1815), 0.0026, { edge: 0.0065 }), 0.061, 0.0022), 0.0062).group('fita'), alisado(vivo(rect(0.0555, 0.0405, 0.001).move(0, 0.1815), 0.0028, 0.0004), 0.007).group('vivo'));
  poe('Aba da mochila', join(aba), M);
  // bolso de baixo com tampa, debrum e argolas em D
  { const bb = [], corpoB = rect(0.17, 0.05, 0.012).move(0, -0.1415), tp = poligono([[-0.0885, -0.1155], [0.0885, -0.1155], [0.0895, -0.147], [0.081, -0.1605], [0.04, -0.1632], [-0.04, -0.1632], [-0.081, -0.1605], [-0.0895, -0.147]], 3);
    bb.push(alisado(extrudeShape(corpoB, 0.019, { bevel: 0.0058, bevelSegments: 4 }).refine({ edge: 0.0085 }).displace((v) => 0.0013 * noise(v.x * 42, v.y * 50, 7)), 0.0078).group('*'), alisado(extrudeShape(tp, 0.0042, { bevel: 0.0016, bevelSegments: 3 }).refine({ edge: 0.007 }).displace((v) => 0.0012 * noise(v.x * 34, v.y * 60, 11) + 0.0022 * S01(-0.15, -0.163, v.y)), 0.0202).group('*'), alisado(vivo(tp, 0.0022, 0.0021), 0.0202).group('vivo'), alisado(vivo(tp.offset(-0.0048), 0.0045, 0.0004), 0.0202).group('vivo'));
    bb.push(alisado(estufa(tira(-0.0815, 0.0815, -0.1345, 0.0235, 0.002, { edge: 0.0065 }), 0.0407, 0.0026), 0.0228).group('fita'));
    poe('Bolso de baixo da mochila', join(bb), M);
    const ar = []; for (const x of [-0.046, 0.046]) { const y = -0.1765, pd = [[-0.0105, 0], [0.0105, 0], [0.0098, -0.0085], [0.0055, -0.0132], [-0.0055, -0.0132], [-0.0098, -0.0085]]; ar.push(alisado(plana(rect(0.0175, 0.02, 0.001).move(x, y + 0.0085), 0.0032, { vert: true, edge: 0.006 }), 0.0095).group('fita'), alisado(tube(curve(pd.map(([a2, b2]) => [x + a2, y + b2, 0.0072]), { closed: true, kind: 'smooth' }).points(40), { radius: 0.0016, segments: 12, closed: true }), 0.0068).group('metal')); }
    ar.push(alisado(estufa(tira(-0.034, 0.034, -0.1795, 0.0185, 0.0022)), 0.0098).group('fita')); poe('Argolas da mochila', join(ar), M); }
  // tiras de compressão com fivela, dos dois lados
  const tir = [], fiv = []; for (const s of [1, -1]) for (const y of [0.088, -0.078]) { const P = [], N = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = lerp(0.12, 1.75, t), c = [0, y, 0.03], d = [s * Math.sin(a), 0, Math.cos(a)], q = b.raycast(va(c, vm(d, 0.5)), vm(d, -1)); P.push(q ? va(q.p, vm(d, 0.004)) : va(c, d)); N.push(d); }
    const T = trilho(s > 0 ? P : P.reverse(), s > 0 ? N : N.reverse(), { alisa: 10 }), L = T.L; tir.push(T.veste(tira(s > 0 ? 0.05 : 0, s > 0 ? L : L - 0.05, 0, 0.0255))); fiv.push({ T, u: s > 0 ? L * 0.42 : L * 0.58, s }); }
  poe('Tiras de compressão', join(tir), M.fita);
  fiv.forEach((f, i) => { const B = f.T.base(f.u, 0, 0.002); poe('Fivela da mochila ' + (i + 1), fivela(0.0255, { L: 0.046 }).transform(B), M.plast); });
  // ponta das tiras penduradas
  const pend = []; for (const [x, y, l] of [[0.095, -0.106, 0.075], [-0.095, -0.106, 0.09], [0.06, -0.19, 0.06], [-0.06, -0.19, 0.05]]) pend.push(plana(rect(0.02, l, 0.001).move(x, y - l / 2), 0.0018, { vert: true, edge: 0.008, b: 0.0006, bs: 1 }).warp((v) => { const t = clamp((y - v.y) / l, 0, 1); return [v.x + 0.006 * Math.sin(t * 3 + x * 60), v.y, v.z + (Math.abs(x) > 0.09 ? 0.062 : 0.068) + 0.008 * Math.sin(t * PI)]; }));
  poe('Pontas soltas', join(pend), M.fita);
  // alça de mão
  const al = trilho([[-0.034, 0.198, 0.034], [-0.03, 0.22, 0.035], [-0.012, 0.233, 0.036], [0.012, 0.233, 0.036], [0.03, 0.22, 0.035], [0.034, 0.198, 0.034]], [[-1, 0.2, 0], [-0.8, 0.6, 0], [-0.2, 1, 0], [0.2, 1, 0], [0.8, 0.6, 0], [1, 0.2, 0]], { alisa: 8 });
  poe('Alça de mão', join([al.veste(tira(0, al.L, 0, 0.024, 0.0026)).group('fita'), al.veste(extrudeShape(rect(0.052, 0.026, 0.004).move(al.L / 2, 0), 0.0075, { bevel: 0.0025, bevelSegments: 3 }).refine({ edge: 0.008 })).group('*')]), M);
  // laterais: em cada lado um bolso MOLLE com elástico cruzado e, junto do braço, um porta-ferramenta estreito com presilha
  const eixos = [M_moch.slice(0, 3), M_moch.slice(4, 7), M_moch.slice(8, 11)], noLado = (s, dx, dy, dz, gira, tomba = 0) => { const [ux, uy, uz] = eixos, a = gira * DEG, z = vn(va(vm(ux, s * Math.sin(a)), vm(uz, Math.cos(a)))), x0 = vx(uy, z), c = Math.cos(tomba * DEG), d = Math.sin(tomba * DEG), x = va(vm(x0, c), vm(uy, d)), y = va(vm(x0, -d), vm(uy, c)), p = va(va(va(M_moch.slice(12, 15), vm(ux, s * (W / 2 + dx))), vm(uy, dy)), vm(uz, dz)); return [...x, 0, ...y, 0, ...z, 0, ...p, 1]; };
  const bm = cache('op-moch-util', 3, () => { const w = 0.071, hh = 0.146, d = 0.066, P = [bolso(w, hh, d, { r: 0.013, seed: 31, bojo: 0.12, amassa: 1.3 }).group('*'), tampa(w, hh, d, 0.03, { r: 0.016 })];
    for (const y of [0.019, -0.0205, -0.0545]) P.push(cinta(w, d + 0.0012, y, 0.0235, { r: 0.011, esp: 0.0021 }));
    for (const x of [-0.0195, 0.0195]) P.push(vertical(-0.07, 0.036, 0.0165, x, d + 0.0075, 0.002)); P.push(vertical(-0.066, 0.062, 0.02, 0, d + 0.0098, 0.0022));
    // elástico cruzado entre os ilhoses
    const el = [], z = d + 0.0135, X = 0.0275; for (let k = 0; k < 5; k++) { const y0 = 0.0265 - k * 0.0182, s = k % 2 ? 1 : -1; el.push([s * X, y0, z], [-s * X, y0 - 0.0182, z]); } P.push(tube(curve(el, { kind: 'smooth' }).points(140), { radius: 0.0014, segments: 8, caps: 'round' }).group('bor'));
    for (let k = 0; k < 6; k++) for (const s of [1, -1]) if ((k % 2 ? 1 : -1) === s || k === 0 || k === 5) P.push(torus(0.0031, 0.0011, { segments: 20, sides: 8 }).rotate(90, 0, 0).move(s * X, 0.0265 - k * 0.0182, d + 0.0112).group('metal'));
    P.push(debrum(w - 0.002, hh - 0.003, d * 0.97, 0.0018, 0.012).group('vivo'), fivela(0.02, { L: 0.032 }).rotate(0, 0, 90).scale(1, 1, 0.75).move(0, 0.0395, d + 0.0108).group('plast')); return join(P); });
  const be = cache('op-moch-fino', 2, () => bolsoTampa(0.037, 0.142, 0.036, { cai: 0.04, cintas: [-0.012, -0.046], lw: 0.017, rabo: 0.012, seed: 17, bojo: 0.14, r: 0.009 }));
  const Mb = { ...M, bor: mat('rubber', { color: '#17181a' }) };
  for (const s of [1, -1]) { const n = s > 0 ? ' direito' : ' esquerdo'; add('Bolso da mochila' + n, bm, Mb, pousa(noLado(s, 0.0015, -0.116, 0.041, 74, s * 1.5))); add('Porta-ferramenta' + n, be, M, pousa(noLado(s, 0.005, -0.112, -0.026, 88, -s * 1.5))); }
  // lado direito dele: bloco de comunicação de cantos redondos, preso por uma fita com presilha
  { const w = 0.057, hh = 0.13, d = 0.0335, pl = plastico({ rough: 0.55, color: '#1f2023' }), P = [], cx = rect(w, hh, 0.0125);
    P.push(extrudeShape(cx, d, { bevel: 0.0062, bevelSegments: 5 }).move(0, 0, d / 2).group('*'), extrudeShape(rect(w - 0.017, hh - 0.036, 0.0065).move(0, -0.007), 0.0042, { bevel: 0.0016, bevelSegments: 3 }).move(0, 0, d + 0.0004).group('*'), extrudeShape(rect(w - 0.029, 0.021, 0.003).move(0, 0.021), 0.0024, { bevel: 0.0008 }).move(0, 0, d + 0.0026).group('vidro'));
    for (let k = 0; k < 6; k++) P.push(box(0.0255, 0.0017, 0.0018, { round: 0.0007 }).move(0, -0.0045 - k * 0.0052, d + 0.0026).group('bor')); for (const x of [-0.0125, 0, 0.0125]) P.push(box(0.0092, 0.0068, 0.0026, { round: 0.0012, roundSeg: 3 }).move(x, -0.0435, d + 0.0026).group('bor'));
    for (const [x, y] of [[-0.021, 0.057], [0.021, 0.057], [-0.021, -0.057], [0.021, -0.057]]) P.push(parafuso(0.0021, 0.0009).move(x, y, d - 0.0002).group('metal')); P.push(lathe([[0, 0.0125], [0.0062, 0.0125], [0.0072, 0.0115], [0.0072, 0.001], [0.0084, 0]], { segments: 34 }).move(-0.0145, hh / 2 - 0.0008, d * 0.5).group('bor'), lathe([[0, 0.0085], [0.0044, 0.0085], [0.0052, 0.0075], [0.0052, 0]], { segments: 28 }).move(0.0065, hh / 2 - 0.0008, d * 0.5).group('bor'));
    P.push(cinta(w + 0.001, d + 0.001, 0.0475, 0.021, { r: 0.0115, esp: 0.002 }), cinta(w + 0.001, d + 0.001, -0.0535, 0.0195, { r: 0.0115, esp: 0.002 }), vertical(0.045, 0.1, 0.0195, 0.013, d * 0.35, 0.0022), fivela(0.019, { L: 0.034 }).rotate(0, 0, 90).scale(1, 1, 0.8).move(0.013, 0.0855, d * 0.35 + 0.0012).group('plast'));
    add('Bloco de comunicação', join(P), { ...M, '*': pl, bor: mat('rubber', { color: '#121214' }), vidro: mat('glass', { color: '#0c1412' }).phys({ transmission: 0 }) }, pousa(noLado(1, 0.0035, 0.052, 0.028, 80, 3))); }
  // lado esquerdo dele: rádio com antena grossa e, atrás, lanterna presa por argola
  { const ux = eixos[0], uy = eixos[1], uz = eixos[2], a = 84 * DEG, z = vn(va(vm(ux, -Math.sin(a)), vm(uz, Math.cos(a)))), x = vx(uy, z), p = va(va(va(M_moch.slice(12, 15), vm(ux, -(W / 2 + 0.002))), vm(uy, 0.066)), vm(uz, 0.014)); radio([...x, 0, ...uy, 0, ...z, 0, ...p, 1], M);
    const P = [lathe([[0, 0.092], [0.0092, 0.092], [0.0106, 0.0905], [0.0106, 0.076], [0.0088, 0.0735], [0.0088, 0.021], [0.0122, 0.0165], [0.0132, 0.0145], [0.0132, 0.0012], [0.0122, 0], [0.0102, 0], [0.0102, 0.0022], [0, 0.0022]], { segments: 44 }).move(0, -0.046, 0).group('*')]; for (let k = 0; k < 9; k++) P.push(torus(0.0089, 0.0008, { segments: 36, sides: 8 }).move(0, -0.0165 + k * 0.0052, 0).group('*')); for (let i = 0; i < 10; i++) P.push(box(0.0016, 0.0095, 0.0022, { round: 0.0005 }).move(0, -0.0375, 0.0131).rotate(0, i * 36, 0).group('*'));
    P.push(torus(0.0072, 0.0013, { segments: 30, sides: 10 }).rotate(90, 0, 0).move(0, 0.0555, 0).group('metal'), tira(-0.0125, 0.0125, 0.012, 0.017, 0.0021).move(0, 0, 0.0112).group('fita'), vertical(0.058, 0.112, 0.0125, 0, -0.0012, 0.002));
    add('Lanterna da mochila', join(P), { ...M, '*': metalEsc() }, pousa(noLado(-1, 0.0145, 0.07, 0.0635, 40, -4))); }
  // alças de ombro acolchoadas
  for (const s of [1, -1]) { const n = s > 0 ? ' esquerda' : ' direita', T = ombroTrilho(s * 0.108, s * 0.137, 0, 0, 0.036), L = T.L;
    add('Alça da mochila' + n, join([T.veste(extrudeShape(rect(L * 0.72, 0.054, 0.012).move(L * 0.6, 0), 0.014, { bevel: 0.005, bevelSegments: 3 }).refine({ edge: 0.011 })).group('*'), T.veste(estufa(tira(L * 0.26, L * 0.94, 0, 0.0255)), 0.0072).group('fita'), T.veste(tira(-0.055, L * 0.3, 0, 0.0255), 0.001).group('fita')]), M); add('Regulador da alça' + n, passador(0.0255), M.plast, pousa(T.base(L * 0.235, 0, 0.0015))); }
}
