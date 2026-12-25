/* ---------- gola da farda: em pé, aberta em V na frente, com pé dobrado por baixo ---------- */
const golaV = cache('op-gola', [ops, 10, VB], () => { const bb = bvhOf(blusaV);
  // linha de cima e de baixo, da ponta da frente (x > 0) até a nuca; o outro lado é espelhado
  const cima = [[0.002, 1.5155, 0.1325], [0.026, 1.529, 0.1345], [0.051, 1.546, 0.132], [0.0735, 1.5655, 0.1215], [0.0855, 1.5805, 0.1], [0.0905, 1.5925, 0.068], [0.0905, 1.6045, 0.031], [0.0865, 1.6155, -0.008], [0.0735, 1.6245, -0.046], [0.047, 1.6295, -0.0725], [0, 1.6315, -0.083]];
  const baixo2 = [[0.002, 1.468, 0.127], [0.034, 1.475, 0.1255], [0.066, 1.49, 0.1125], [0.0885, 1.508, 0.0885], [0.0985, 1.5255, 0.06], [0.1015, 1.541, 0.03], [0.1, 1.552, 0], [0.0935, 1.5585, -0.03], [0.0785, 1.563, -0.06], [0.0485, 1.565, -0.0825], [0, 1.565, -0.0915]];
  const volta = (L) => { const P = curvaN([...L, ...L.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])], 400); return trilho(P, P.map(() => [0, 1, 0]), { alisa: 0, n: 400 }); }, dentro = (p, k) => { const q = bb.closest(p, 0.09); return q ? va(q.p, vm([p[0], 0, p[2]].map((x, i) => (i === 1 ? 0 : x / Math.hypot(p[0], p[2]))), k)) : p; };
  const TC = volta(cima), TB = volta(baixo2), TS = volta(baixo2.map(([x, y, z]) => { const r = Math.hypot(x, z - 0.01) || 1, g = S01(0.03, -0.05, z); return dentro([x + x / r * 0.012, y - lerp(0.04, 0.058, g), z + (z - 0.01) / r * 0.012], -0.004); }));
  const nu = 176, nv = 18, em = (T, u) => T.em(u * T.L).p, fora = (m) => vn([m[0], 0, m[2] - 0.015]);
  // gola: barriga para fora, dobras diagonais do pano e a ponta direita por cima da esquerda
  const P = (i, j) => { const u = i / nu, v = j / nv, m = vmx(em(TB, u), em(TC, u), v), s = Math.abs(u - 0.5) * 2, r = fora(m), nuca = S01(0.62, 0.25, s);
    const bar = 0.0058 * Math.sin(v * PI) * (0.35 + 0.65 * (1 - s)), dob = 0.0028 * noise(u * 8 + v * 1.8, v * 2.1, 4.4) + 0.0016 * noise(u * 21 - v * 3, v * 3, 1.7) + 0.0038 * nuca * (bump(v, 0.5 + 0.13 * Math.sin(u * 17), 0.12) - 0.7 * bump(v, 0.3 + 0.1 * Math.sin(u * 13 + 1), 0.1));
    return va(va(m, vm(r, bar + dob * Math.sin(Math.min(1, v * 1.3) * PI * 0.62) ** 0.7)), [0, 0, u < 0.5 ? 0.0036 * S01(0.86, 1, s) : 0]); };
  // pé: pano da blusa que sobra entre a gola e o colete, em rolos na horizontal
  const nw = 16, Q = (i, j) => { const u = i / nu, v = j / nw, s = Math.abs(u - 0.5) * 2, a = em(TS, u), b0 = em(TB, u), b = va(va(b0, [0, 0.009, 0]), vm(fora(b0), -0.0028)), m = vmx(a, b, v), nuca = S01(0.8, 0.35, s);
    const q = 0.0085 * Math.sin(v * PI) ** 0.8 * (0.55 + 0.45 * nuca) + 0.0052 * nuca * (bump(v, 0.68 + 0.08 * Math.sin(u * 19), 0.13) - 0.9 * bump(v, 0.45 + 0.09 * Math.sin(u * 15 + 2), 0.09) + 0.6 * bump(v, 0.24, 0.12)) + 0.0025 * noise(u * 14, v * 2.5, 8.1) * Math.sin(v * PI); return va(m, vm(fora(m), q)); };
  const m = gridSurface(nu, nv, P, { st: (i, j) => [i / nu * TC.L, j / nv * 0.066] }), pe2 = gridSurface(nu, nw, Q, { st: (i, j) => [i / nu * TB.L, j / nw * 0.06] }), beira = (v) => Array.from({ length: nu + 1 }, (_, i) => P(i, v * nv));
  const cert = (g) => { let k = 0; const b = bvhOf(g); for (const u of [0.3, 0.5, 0.7]) { const p = P(Math.round(u * nu), nv / 2), q = b.closest(p); k += vd(q.n, fora(p)); } return k < 0 ? g.flip() : g; };
  return { m: cert(m), pe2: cert(pe2), topo: beira(1), pesp: [0.865, 0.94].map((v) => beira(v)), P, nu, nv }; });
function gola() { const pc = panoCamo(), M = matsBolso(), G = golaV, fora = (pts, off) => pts.map((p) => va(p, vm(vn([p[0], 0, p[2] - 0.015]), off)));
  add('Gola', G.m.solidify(0.0034), pc); add('Pé da gola', G.pe2, pc); add('Vivo da gola', tube(fora(G.topo, -0.0017), { radius: 0.0029, segments: 10, caps: 'round' }), pc);
  add('Pesponto da gola', join([...G.pesp.map((q) => tube(fora(q, 0.0002), { radius: 0.0004, segments: 6 }))]), M.vivo);
  for (const [i, n] of [[0, 'esquerda'], [G.nu, 'direita']]) add('Viés da gola ' + n, tube(fora(Array.from({ length: G.nv + 1 }, (_, j) => G.P(i, j)), -0.0017), { radius: 0.0026, segments: 10, caps: 'round' }), pc);
}
