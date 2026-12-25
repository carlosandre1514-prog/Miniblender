/* ---------- mochila ---------- */
// calota de tecido estufado: costas em z = 0, base larga e topo redondo
const saco = (w, hh, d, o = {}) => { const s = o.seed ?? 3; return sdf.box(w, hh, d * 2, o.r ?? 0.045).at(0, 0, 0).and(sdf.box(w + 0.1, hh + 0.1, d + 0.1, 0.004).at(0, 0, (d + 0.1) / 2), 0.012).mesh({ res: o.res ?? 0.0065 }).refine({ edge: 0.011 }).displace((v) => (v.z < 0.004 ? 0 : (o.amassa ?? 0.004) * (noise(v.x * 17 + s, v.y * 13, v.z * 15 + s) + 0.6 * noise(v.x * 34 + s, v.y * 30 + 4, v.z * 30)) + (o.bojo ?? 0.006) * S01(0.2, 1, v.z / d) * (1 - (2 * v.x / w) ** 2) * (1 - (2 * v.y / hh) ** 2))); };
// contorno do saco numa altura fixa z, para vivos e zíper
const volta = (w, hh, r, z, fora = 0) => { const s = rect(w + 2 * fora, hh + 2 * fora, r + fora).outer; return pontilha(s, 0.008).map(([x, y]) => [x, y, z]); };
const M_moch = (() => { const u = VT / 2, B = tronco.base(u, 1.335, 0.031); return B; })();
function mochila() {
  const M = matsBolso(), W = 0.262, H = 0.44, D = 0.118, onde = (dx, dy, dz, rz = 0) => pousa(deslocado(M_moch, dx, dy, dz, rz)), poe = (n, m, mm, dx = 0, dy = 0, dz = 0, rz = 0) => add(n, m, mm, onde(dx, dy, dz, rz));
  const corpo = cache('op-moch', 6, () => saco(W, H, D, { r: 0.052, seed: 3 })), b = bvhOf(corpo);
  const costura = join([tube(volta(W, H, 0.052, D * 0.34, 0.0012), { radius: 0.0021, segments: 8, closed: true }), tube(volta(W, H, 0.052, D * 0.66, 0.0012), { radius: 0.0021, segments: 8, closed: true })]);
  poe('Mochila', corpo, cordura()); poe('Vivos da mochila', costura, M.vivo);
  poe('Zíper da mochila', join([1, -1].map((s) => tube(volta(W, H, 0.052, D * 0.5 + s * 0.0024, 0.0004), { radius: 0.0013, segments: 6, closed: true }))), mat('plastic', { color: '#0f0f11', rough: 0.4 }));
  // aba da frente com oito fileiras de passadores
  const fz = D + 0.004, aba = [], sobre = (m, off) => m.warp((v) => { const q = b.raycast([v.x, v.y, 0.4], [0, 0, -1]); return [v.x, v.y, (q ? q.p[2] : D) + v.z + off]; });
  const alisado = (m, off) => m.warp((v) => { const x = 2 * v.x / W, y = 2 * v.y / H; return [v.x, v.y, D + 0.007 * (1 - x * x) * (1 - y * y) - 0.022 * S01(0.72, 1, Math.abs(y)) + v.z + off]; });
  const pf = poligono([[-0.094, -0.196], [0.094, -0.196], [0.097, 0.1], [0.088, 0.17], [0.05, 0.199], [-0.05, 0.199], [-0.088, 0.17], [-0.097, 0.1]], 6);
  aba.push(alisado(extrudeShape(pf, 0.012, { bevel: 0.004, bevelSegments: 3 }).refine({ edge: 0.01 }), 0.006).group('*'), alisado(vivo(pf, 0.006, 0.0042), 0.004).group('vivo'));
  for (let k = 0; k < 8; k++) aba.push(alisado(estufa(tira(-0.0855, 0.0855, -0.174 + k * 0.0382, 0.0252), 0.038, 0.0022), 0.0122).group('fita'));
  for (const s of [1, -1]) aba.push(alisado(plana(rect(0.0125, 0.31, 0.001).move(s * 0.0875, -0.036), 0.0024, { vert: true, edge: 0.009 }), 0.0128).group('vivo'));
  aba.push(alisado(estufa(tira(-0.055, 0.055, 0.152, 0.03)), 0.0124).group('fita'));
  poe('Aba da mochila', join(aba), M);
  // tiras de compressão com fivela, dos dois lados
  const tir = [], fiv = []; for (const s of [1, -1]) for (const y of [0.095, -0.085]) { const P = [], N = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = lerp(0.12, 1.75, t), c = [0, y, 0.04], d = [s * Math.sin(a), 0, Math.cos(a)], q = b.raycast(va(c, vm(d, 0.5)), vm(d, -1)); P.push(q ? va(q.p, vm(d, 0.004)) : va(c, d)); N.push(d); }
    const T = trilho(s > 0 ? P : P.reverse(), s > 0 ? N : N.reverse(), { alisa: 10 }), L = T.L; tir.push(T.veste(tira(s > 0 ? 0.05 : 0, s > 0 ? L : L - 0.05, 0, 0.0255))); fiv.push({ T, u: s > 0 ? L * 0.42 : L * 0.58, s }); }
  poe('Tiras de compressão', join(tir), M.fita);
  fiv.forEach((f, i) => { const B = f.T.base(f.u, 0, 0.002); poe('Fivela da mochila ' + (i + 1), fivela(0.0255, { L: 0.046 }).transform(B), M.plast); });
  // ponta das tiras penduradas
  const pend = []; for (const [x, y, l] of [[0.112, -0.115, 0.075], [-0.112, -0.115, 0.09], [0.07, -0.205, 0.06], [-0.07, -0.205, 0.05]]) pend.push(plana(rect(0.02, l, 0.001).move(x, y - l / 2), 0.0018, { vert: true, edge: 0.008, b: 0.0006, bs: 1 }).warp((v) => { const t = clamp((y - v.y) / l, 0, 1); return [v.x + 0.006 * Math.sin(t * 3 + x * 60), v.y, v.z + (Math.abs(x) > 0.1 ? 0.09 : 0.1) + 0.008 * Math.sin(t * PI)]; }));
  poe('Pontas soltas', join(pend), M.fita);
  // alça de mão
  const al = trilho([[-0.034, 0.214, 0.045], [-0.03, 0.236, 0.046], [-0.012, 0.249, 0.047], [0.012, 0.249, 0.047], [0.03, 0.236, 0.046], [0.034, 0.214, 0.045]], [[-1, 0.2, 0], [-0.8, 0.6, 0], [-0.2, 1, 0], [0.2, 1, 0], [0.8, 0.6, 0], [1, 0.2, 0]], { alisa: 8 });
  poe('Alça de mão', join([al.veste(tira(0, al.L, 0, 0.024, 0.0026)).group('fita'), al.veste(extrudeShape(rect(0.052, 0.026, 0.004).move(al.L / 2, 0), 0.0075, { bevel: 0.0025, bevelSegments: 3 }).refine({ edge: 0.008 })).group('*')]), M);
  // bolsos dos lados: duplo embaixo e um fino em cima
  const bl = cache('op-ml', 5, () => bolsoTampa(0.075, 0.15, 0.044, { cai: 0.052, cintas: [-0.012, -0.05], lw: 0.02, rabo: 0.014, seed: 11, bojo: 0.16 }));
  for (const s of [1, -1]) { const n = s > 0 ? ' direito' : ' esquerdo'; // visto de costas, o +x da mochila é o lado direito dele
    const base = (dy, dz, gira) => { const [ux, uy, uz] = [M_moch.slice(0, 3), M_moch.slice(4, 7), M_moch.slice(8, 11)], a = gira * DEG, z = vn(va(vm(ux, s * Math.sin(a)), vm(uz, Math.cos(a)))), x = vx(uy, z), p = va(va(va(M_moch.slice(12, 15), vm(ux, s * (W / 2 - 0.003))), vm(uy, dy)), vm(uz, dz)); return [...x, 0, ...uy, 0, ...z, 0, ...p, 1]; };
    add('Bolso da mochila' + n, bl, M, pousa(base(-0.128, 0.052, 82))); add('Bolso da mochila de baixo' + n, bl, M, pousa(base(-0.128, 0.0, 64)));
    if (s > 0) add('Bolso fino da mochila' + n, cache('op-mf', 5, () => bolsoTampa(0.05, 0.13, 0.03, { cai: 0.05, cintas: [-0.03], lw: 0.018, rabo: 0.012, seed: 13 })), M, pousa(base(0.055, 0.045, 80))); }
  // rádio no lado esquerdo
  { const ux = M_moch.slice(0, 3), uy = M_moch.slice(4, 7), uz = M_moch.slice(8, 11), a = 78 * DEG, z = vn(va(vm(ux, -Math.sin(a)), vm(uz, Math.cos(a)))), x = vx(uy, z), p = va(va(va(M_moch.slice(12, 15), vm(ux, -(W / 2 - 0.002))), vm(uy, 0.06)), vm(uz, 0.045)); radio([...x, 0, ...uy, 0, ...z, 0, ...p, 1], M); }
  // alças de ombro acolchoadas
  for (const s of [1, -1]) { const n = s > 0 ? ' esquerda' : ' direita', T = ombroTrilho(s * 0.108, s * 0.137, 0, 0, 0.036), L = T.L;
    add('Alça da mochila' + n, join([T.veste(extrudeShape(rect(L * 0.72, 0.054, 0.012).move(L * 0.6, 0), 0.014, { bevel: 0.005, bevelSegments: 3 }).refine({ edge: 0.011 })).group('*'), T.veste(estufa(tira(L * 0.26, L * 0.94, 0, 0.0255)), 0.0072).group('fita'), T.veste(tira(-0.055, L * 0.3, 0, 0.0255), 0.001).group('fita')]), M); add('Regulador da alça' + n, passador(0.0255), M.plast, pousa(T.base(L * 0.235, 0, 0.0015))); }
}
