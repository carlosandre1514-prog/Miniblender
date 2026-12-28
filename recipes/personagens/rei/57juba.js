/* ---------- cabeleira: cai por cima da capa ---------- */
// a mecha que entraria no pano é levada para fora dele, sem quina: o empurrão cresce aos poucos ao longo dela
const bPanoCostas = bvhOf(join([CAPA.pano, CAPA.xale])), porCima = (P, h) => {
  const e = P.map((p) => { if (p[2] > -0.08 || p[1] > 1.74) return 0; const k = bPanoCostas.raycast([p[0], p[1], -0.9], [0, 0, 1], 0.9); return k ? Math.max(0, p[2] - (k.p[2] - h)) : 0; });
  for (let n = 0; n < 6; n++) { const q = e.slice(); for (let i = 1; i < e.length; i++) e[i] = Math.max(q[i], 0.5 * q[i] + 0.25 * (q[i - 1] + (q[i + 1] ?? q[i]))); }
  return P.map((p, i) => [p[0], p[1], p[2] - e[i]]);
};
const JUBA = cache('rei-juba' + PC, CAPA, () => {
  const R = rng(17), L = [];
  const camada = (G, n, w, o) => { for (const l of [1, -1]) for (let i = 0; i < n; i++) { const s = lerp(G[0][0], 1, (i + R.range(0.15, 0.85)) / n), [P0, N] = solta(R, vento(guia(G, s), l, s), { ...o, fase: (o.f0 ?? 0) + s * 4.2 * l, corte: R.range(o.c0 ?? 0.8, 1) }), P = porCima(P0, 0.008 + (o.alto ?? 0)); L.push(...feixe(R, P, N, w * R.range(0.8, 1.25), { m: R.int(3, 4), abre: 1.2, nv: 28, raiz: 0.16 })); } };
  camada(BAIXO, 8, 0.046, { f0: 1.1, onda: 0.025, k: 1.8, espalha: 0.014, cacho: 1.2, raio: 0.075 });
  camada(MEIO, 11, 0.044, { alto: 0.012, f0: 0, onda: 0.029, k: 1.9, espalha: 0.016, c0: 0.78, cacho: 1.3, raio: 0.08 });
  camada(CIMA, 15, 0.038, { alto: 0.024, f0: 2.4, onda: 0.021, k: 1.8, espalha: 0.01, c0: 0.74, cacho: 1.2, raio: 0.085 });
  // fios soltos que o vento levanta, com a ponta em gancho
  for (const l of [1, -1]) for (let i = 0; i < (l > 0 ? 4 : 6); i++) { const s = (i + R.range(0.2, 0.8)) / (l > 0 ? 4 : 6) * 0.86, P = guia(i % 2 ? MEIO : CIMA, i % 2 ? s : s * 1.3 - 0.35).map(([x, y, z], k) => { const t = k / 6; return [x * (1 + 0.16 * t), y + 0.028 * t * t, z - 0.05 * t * t]; }), [Q, N] = solta(R, vento(P, l, s), { onda: 0.019, k: 1.7, espalha: 0.014, corte: R.range(0.72, 0.92), cacho: 2.8, raio: 0.036 }); L.push(...feixe(R, Q, N, R.range(0.012, 0.019), { m: 2, nv: 26 })); }
  // mechas finas que caem na frente da orelha
  for (const l of [1, -1]) for (const [w, P] of [[0.011, [[0.077, 1.996, 0.09], [0.087, 1.935, 0.08], [0.099, 1.89, 0.056], [0.116, 1.848, 0.026], [0.13, 1.8, -0.012], [0.138, 1.752, -0.05]]], [0.009, [[0.076, 1.996, 0.094], [0.084, 1.942, 0.089], [0.09, 1.905, 0.076], [0.1, 1.87, 0.058], [0.106, 1.832, 0.04], [0.104, 1.79, 0.02]]], [0.012, [[0.079, 1.999, 0.081], [0.098, 1.953, 0.057], [0.118, 1.92, 0.02], [0.142, 1.898, -0.03], [0.162, 1.9, -0.08], [0.176, 1.925, -0.115]]]]) { const [Q, N] = solta(R, vento(P, l), { onda: 0.007, k: 1.2, vira: 0.02 }); L.push(...feixe(R, Q, N, w, { m: 3, nv: 18, raiz: 0.1 })); }
  for (const l of [1, -1]) for (let i = 0; i < 10; i++) { const s = (i + R.range(0.2, 0.8)) / 10, G = guia(FRENTE, s).map((p, k) => naPele([(p[0] + (k / 5) ** 1.5 * (l < 0 ? 0.03 : -0.012)) * l, p[1], p[2]], 0.005 + 0.004 * (i % 2))), [Q, N] = solta(R, G, { onda: 0.0085, k: 1.5, espalha: 0.008, fase: 0.8 + s * 3.6 * l, corte: R.range(0.82, 1), cacho: 2, raio: 0.03 }); L.push(...feixe(R, Q, N, 0.0235 * R.range(0.8, 1.2), { m: R.int(3, 4), abre: 1.1, nv: 26, raiz: 0.14 })); }
  return join(L).shade(60);
});
