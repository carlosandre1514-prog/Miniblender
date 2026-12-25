// cma.mts : busca CMA-ES (minimização) com limites por caixa, em coordenadas normalizadas
export function cma(f: (x: number[]) => number, x0: number[], lim: [number, number][], o: { its: number; sigma?: number; seed?: number; lambda?: number; ms?: number }) {
  const n = x0.length, t0 = Date.now(); let s0 = (o.seed ?? 1) * 7919 + 1; const rnd = () => { s0 = (s0 * 1103515245 + 12345) % 2147483648; return s0 / 2147483648; }; for (let i = 0; i < 20; i++) rnd();
  const gau = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(6.283185307 * rnd());
  const den = (u: number[]) => u.map((q, i) => lim[i][0] + (lim[i][1] - lim[i][0]) * Math.min(1, Math.max(0, q))), fora = (u: number[]) => u.reduce((a, q) => a + (q < 0 ? q * q : q > 1 ? (q - 1) ** 2 : 0), 0);
  const L = o.lambda ?? 4 + Math.floor(3 * Math.log(n)), mu = L >> 1, w0 = Array.from({ length: mu }, (_, i) => Math.log(mu + 0.5) - Math.log(i + 1)), sw = w0.reduce((a, b) => a + b), w = w0.map((q) => q / sw), me = 1 / w.reduce((a, q) => a + q * q, 0);
  const cc = (4 + me / n) / (n + 4 + (2 * me) / n), cs = (me + 2) / (n + me + 5), c1 = 2 / ((n + 1.3) ** 2 + me), cmu = Math.min(1 - c1, (2 * (me - 2 + 1 / me)) / ((n + 2) ** 2 + me)), damp = 1 + 2 * Math.max(0, Math.sqrt((me - 1) / (n + 1)) - 1) + cs, chi = Math.sqrt(n) * (1 - 1 / (4 * n) + 1 / (21 * n * n));
  let m = x0.map((q, i) => (q - lim[i][0]) / (lim[i][1] - lim[i][0])), sig = o.sigma ?? 0.2, C = m.map((_, i) => m.map((_, j) => (i === j ? 1 : 0))), pc = m.map(() => 0), ps = m.map(() => 0), B = C.map((r) => r.slice()), D = m.map(() => 1), best = den(m), fb = f(best), ev = 1, g = 0;
  const eig = () => { const A = C.map((r) => r.slice()), V = m.map((_, i) => m.map((_, j) => (i === j ? 1 : 0))); for (let k = 0; k < 12; k++) { let off = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { const a = A[p][q]; off += a * a; if (Math.abs(a) < 1e-14) continue; const th = (A[q][q] - A[p][p]) / (2 * a), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c; for (let i = 0; i < n; i++) { const x = A[i][p], y = A[i][q]; A[i][p] = c * x - s * y; A[i][q] = s * x + c * y; } for (let i = 0; i < n; i++) { const x = A[p][i], y = A[q][i]; A[p][i] = c * x - s * y; A[q][i] = s * x + c * y; } for (let i = 0; i < n; i++) { const x = V[i][p], y = V[i][q]; V[i][p] = c * x - s * y; V[i][q] = s * x + c * y; } } if (off < 1e-16) break; } B = V; D = m.map((_, i) => Math.sqrt(Math.max(1e-14, A[i][i]))); };
  while (ev < o.its && Date.now() - t0 < (o.ms ?? 1e9)) {
    const P = Array.from({ length: L }, () => { const z = m.map(() => gau()), y = m.map((_, i) => { let q = 0; for (let j = 0; j < n; j++) q += B[i][j] * D[j] * z[j]; return q; }), u = m.map((q, i) => q + sig * y[i]), x = den(u), v = f(x); ev++; if (v < fb) { fb = v; best = x; } return { y, v: v + 40 * fora(u) }; }).sort((a, b) => a.v - b.v);
    const yw = m.map((_, i) => { let q = 0; for (let k = 0; k < mu; k++) q += w[k] * P[k].y[i]; return q; }); m = m.map((q, i) => q + sig * yw[i]);
    const bt = m.map((_, j) => { let q = 0; for (let i = 0; i < n; i++) q += B[i][j] * yw[i]; return q / D[j]; }), iz = m.map((_, i) => { let q = 0; for (let j = 0; j < n; j++) q += B[i][j] * bt[j]; return q; });
    ps = ps.map((q, i) => (1 - cs) * q + Math.sqrt(cs * (2 - cs) * me) * iz[i]); const nps = Math.sqrt(ps.reduce((a, q) => a + q * q, 0)), hs = nps / Math.sqrt(1 - (1 - cs) ** (2 * (g + 1))) < (1.4 + 2 / (n + 1)) * chi ? 1 : 0;
    pc = pc.map((q, i) => (1 - cc) * q + hs * Math.sqrt(cc * (2 - cc) * me) * yw[i]);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let r = 0; for (let k = 0; k < mu; k++) r += w[k] * P[k].y[i] * P[k].y[j]; C[i][j] = (1 - c1 - cmu) * C[i][j] + c1 * (pc[i] * pc[j] + (1 - hs) * cc * (2 - cc) * C[i][j]) + cmu * r; }
    sig *= Math.exp((cs / damp) * (nps / chi - 1)); g++; if (g % 3 === 0) eig(); if (sig * Math.max(...D) < 1e-4) break;
  }
  return { x: best, f: fb, ev };
}
