const FYi = (y) => 546 - y * PXM; // metros -> altura na folha
/* ---------- músculos: cada um é uma cúpula medida na folha, em px (a = distância do eixo, y = altura na folha); onde duas se encontram fica o vinco ---------- */
const cupula = (a, y, [ca, cy, ra, ry, g = 0, p = 2.2]) => { const c = Math.cos(g * DEG), s = Math.sin(g * DEG), u = ((a - ca) * c + (y - cy) * s) / ra, v = ((y - cy) * c - (a - ca) * s) / ry, r = Math.abs(u) ** p + Math.abs(v) ** p; return r < 1 ? (1 - r) ** 0.85 : 0; };
const GOMOS = [
  [6.5, 153.5, 9.6, 9.4, 0, 2, 0.72], [22, 159, 13.5, 10, -22, 2, 0.9], // logo abaixo do peito e o gomo de fora
  [11.6, 171, 13.2, 12.2, 6, 2.4, 1.05], [10.8, 189, 12.4, 11, 4, 2.4, 0.95], [9, 208, 11, 14, 0, 2.2, 0.8], [8, 230, 9.5, 14, 0, 2, 0.5], // tanquinho
  [30.5, 166.5, 12.5, 7.2, -42, 2, 0.72], [35, 175.5, 14, 7.4, -38, 2, 0.75], [41, 158, 11, 6.2, -42, 2, 0.6], [45.5, 167.5, 11.5, 6.8, -44, 2, 0.62], [49, 178, 12, 7.5, -48, 2, 0.6], // serrátil, em dedos
  [33, 190, 12, 14, -14, 2.2, 0.85], [31.5, 210, 11, 15, -16, 2.2, 0.7], // oblíquo
];
const peitoral = curve([[0.5, 137, 0], [4, 144, 0], [11, 149, 0], [22, 151.6, 0], [35, 151.6, 0], [44, 149, 0], [50, 142, 0], [53, 133, 0]]).points(40).map((q) => [q[0], q[1]]);
const baixoDoPeito = (a) => { for (let i = 0; i < peitoral.length - 1; i++) { const p = peitoral[i], q = peitoral[i + 1]; if (a >= p[0] && a <= q[0]) return lerp(p[1], q[1], (a - p[0]) / (q[0] - p[0] || 1)); } return a < 1 ? 137 : 133; };
const musculos = (v) => {
  const x = v.x * PXM, a = Math.abs(x), y = FYi(v.y); if (y < 100 || y > 262 || a > 60) return 0; const frente = S01(-0.25, 0.25, v.nz); if (!frente) return 0;
  const yp = baixoDoPeito(a), acima = yp - y; let m = 0, k = 0;
  if (acima > -1) { // peito: beirada de baixo saltada, que morre perto da gola; sulco no meio
    const s = clamp(acima / 12, 0, 1); m = 0.0115 * (1 - (1 - s) ** 2.1) * S01(112, 134, y) * S01(56, 46, a); m -= 0.0075 * Math.exp(-((a / 1.7) ** 2)) * S01(140, 132, y) * S01(112, 122, y);
    for (let i = 0; i < 5; i++) m -= 0.0012 * Math.exp(-(((y - 127 - i * 2.2 + a * 0.18) / 0.7) ** 2)) * S01(1, 4, a) * S01(17, 8, a); // fibras que saem do esterno
    const d = Math.hypot(a - 34, (y - 141) * 1.05); m += 0.0016 * S01(4.4, 3.4, d) + 0.0052 * Math.sqrt(Math.max(0, 1 - (d / 1.5) ** 2)) - 0.0008 * Math.exp(-(((d - 1.9) / 0.5) ** 2));
  } else { for (const g of GOMOS) k = Math.max(k, g[6] * cupula(a, y, g)); m = 0.0142 * k * S01(yp - 2, yp + 7, y + 2) - 0.0046 * Math.exp(-((a / 1.1) ** 2)) * S01(146, 152, y) + 0.0022 * Math.exp(-(((a) / 0.75) ** 2)) * S01(150, 154, y) * S01(182, 176, y); m -= 0.006 * Math.exp(-(((a / 1.6) ** 2 + ((y - 214) / 2.4) ** 2))); }
  return m * frente;
};
// tronco e braços à mostra: do cinto ao pescoço, até onde entra o bracelete. O mamilo da base sai, porque o da folha fica mais alto
const naBase = (v) => Math.hypot(Math.abs(v.x) * PXM - 30, FYi(v.y) - 160) < 8 && v.z > 0;
const SULCO = (L, width, depth, profile = 'round') => ({ L, width, depth, profile });
const T0 = cache('rei-tronco0b', CORPO, () => PELE.clip((v) => Math.min(v.y - (Math.abs(v.x) > 0.2 ? 1.3 : 1.2), 1.83 - v.y + 0.9 * Math.min(0, v.z * -1 + 0.02))).relax(160, { sel: naBase }).refine({ edge: 0.0046, sel: (f) => (f.center[1] < 1.62 && f.center[2] > -0.08 && Math.abs(f.center[0]) < 0.24) || (Math.abs(f.center[0]) > 0.24 && f.center[1] < 1.6), limit: 260000 }));
const bT0 = bvhOf(T0);
// ponto do braço esquerdo: t = do ombro (0) ao cotovelo (1), ang = volta (0 = para fora, 90 = frente, 180 = para dentro)
const noBraco = (t, ang, h = 0) => { const a = J.upperarm_L, b = J.forearm_L, T = vn(vs(b, a)), Z = vn(vs([0, 0, 1], vm(T, T[2]))), X = vx(T, Z), c = Math.cos(ang * DEG), s = Math.sin(ang * DEG), d = va(vm(X, -c * Math.sign(X[0]) * -1), vm(Z, s)), o = vmx(a, b, t), k = bT0.raycast(va(o, vm(d, 0.16)), vm(d, -1), 0.16); return va(k ? k.p : va(o, vm(d, 0.06)), vm(d, h)); };
// relevo = quanto o ponto salta (1) ou afunda (-1) em relação à pele alisada: serve para pintar a luz e a sombra de cada músculo
const relevo = (m, n, esc) => { const s = m.relax(n); return m.mask('relevo', (v) => { const i = v.i * 3; return clamp(((v.x - s.P[i]) * v.nx + (v.y - s.P[i + 1]) * v.ny + (v.z - s.P[i + 2]) * v.nz) / esc, -1, 1); }); };
// tronco em V: as costelas e a cintura da folha são mais estreitas que as da base; o braço não mexe
const emV = (v) => { const a = Math.abs(v.x), k = (0.095 * S01(1.67, 1.58, v.y) + 0.045 * S01(1.54, 1.44, v.y)) * S01(1.14, 1.26, v.y), d = a < 0.2 ? a * k : 0.2 * k * S01(0.262, 0.204, a); return [Math.sign(v.x) * (a - d), v.y, v.z * (1 - 0.35 * k)]; };
const TRONCO = cache('rei-tronco5', CORPO, () => {
  let m = T0.displace(musculos).relax(2, { sel: (v) => v.z > 0 && v.y < 1.6 });
  const vinco = (P, width, depth, profile = 'round') => { const L = P.map(([t, a]) => noBraco(t, a)); m = m.carve([curve(L), curve(L.map((q) => [-q[0], q[1], q[2]]))], { width, depth, profile }); };
  vinco([[0.28, 78], [0.44, 40], [0.62, 28], [0.8, 34], [0.96, 50]], 0.011, (t) => 0.0052 * Math.sin(Math.PI * clamp(t, 0, 1)) ** 0.6); // entre bíceps e tríceps, por fora
  vinco([[0.2, 20], [0.4, 14], [0.56, 24]], 0.012, (t) => 0.005 * Math.sin(Math.PI * t) ** 0.6); // ponta do deltoide
  vinco([[0.36, 150], [0.6, 142], [0.86, 128]], 0.011, (t) => 0.005 * Math.sin(Math.PI * t) ** 0.6); // por dentro
  vinco([[0.86, 60], [0.93, 85], [0.97, 112]], 0.006, (t) => 0.003 * Math.sin(Math.PI * t) ** 0.6); // dobra do cotovelo
  vinco([[0.3, 82], [0.5, 60], [0.72, 64], [0.92, 74], [1.06, 80]], 0.0042, -0.0024); vinco([[0.62, 60], [0.74, 88], [0.9, 98], [1.04, 104]], 0.0036, -0.0019); // veias
  m = m.mask('areola', (v) => (v.z > 0 ? S01(4.1, 3, Math.hypot(Math.abs(v.x) * PXM - 34, (FYi(v.y) - 141) * 1.05)) : 0)); return relevo(m.relax(1, { strength: 0.35, sel: (v) => Math.abs(v.x) > 0.24 }).warp(emV), 70, 0.0045).shade(70);
});
