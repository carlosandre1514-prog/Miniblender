/* ---------- farda: pano simulado, com sobra de comprimento que vira dobra e cintas que apertam ---------- */
const lado = (v) => (v.attr('rx') >= 0 ? '_L' : '_R');
// forma "cortada" de um membro: cilindro reto em volta do eixo, com raio e comprimento de pano próprios
function molde(m, k, [a, b, c], raio, estica, liga) {
  const L1 = vdist(R[a + '_L'], R[b + '_L']), L2 = vdist(R[b + '_L'], R[c + '_L']), N = 200, acc = [0];
  for (let i = 1; i <= N; i++) { const t = (i - 0.5) / N * 2.2; acc.push(acc[i - 1] + (2.2 / N) * (t < 1 ? L1 : L2) * (estica(t) - 1)); }
  return m.warp((v) => {
    const p = [v.attr('rx'), v.attr('ry'), v.attr('rz')], t = v.attr(k), sd = lado(v), w = liga(t);
    if (w <= 0) return p;
    const e = eixo(R, a + sd, b + sd, c + sd, t), ax = vn(vs(R[c + sd], R[a + sd])), q0 = vs(p, e), q = vs(q0, vm(ax, vd(q0, ax))), l = Math.hypot(...q) || 1,
      extra = lerp(acc[Math.floor(clamp(t / 2.2, 0, 0.999) * N)], acc[Math.ceil(clamp(t / 2.2, 0, 0.999) * N)], (t / 2.2 * N) % 1);
    return va(va(p, vm(q, (raio(t, Math.atan2(q[0] * (sd === '_L' ? 1 : -1), q[2])) / l - 1) * w)), vm(ax, extra));
  });
}
// semente das dobras: ondas em hélice, que o pano comprimido amplia
const semente = (k, amp, onda) => (v) => { const t = v.attr(k), th = Math.atan2(v.attr('rx') * 12 * (v.attr('rx') > 0 ? 1 : -1) - (k === 'leg' ? 1.9 : 3), v.attr('rz') * 12), y = v.y;
  return S01(0.02, 0.3, t) * amp * (noise(v.x * onda + 7, v.y * onda * 1.9 + v.x * onda * 0.9 + v.z * onda * 0.7, v.z * onda) + 0.5 * noise(v.x * onda * 2 + 3, v.y * onda * 3.4 - v.x * onda * 1.3, v.z * onda * 2)); };
/* dobras esculpidas por cima da simulação: cada traço é uma linha sobre o pano, com crista (a > 0) ou vale (a < 0), largura w e pontas que somem.
   de um lado a crista desce depressa e faz um vale, como pano dobrado sobre si mesmo; do outro desce devagar */
function risca(m, tr) { const bb = bvhOf(m);
  const T = tr.map(([pts, a, w, o = {}]) => { const P = curve(pts, { kind: 'smooth' }).points(o.n ?? 26), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + vdist(P[i], P[i - 1]));
    const k = [0, 1, 2], N = P.map((p) => bb.closest(p, 0.05)?.n ?? [0, 0, 1]); return { P, L, N, a, w, lo: k.map((q) => Math.min(...P.map((p) => p[q])) - 3.2 * w), hi: k.map((q) => Math.max(...P.map((p) => p[q])) + 3.2 * w), pt: o.ponta ?? 0.34, as: o.as ?? 0.5, pt2: o.ponta2 ?? o.ponta ?? 0.34 }; });
  return m.displace((v) => { const x = v.x, y = v.y, z = v.z; let h = 0;
    for (const t of T) { if (x < t.lo[0] || y < t.lo[1] || z < t.lo[2] || x > t.hi[0] || y > t.hi[1] || z > t.hi[2]) continue;
      let bd = 1e9, bs = 0, bi = 0, e = null, q = null; for (let i = 0; i < t.P.length - 1; i++) { const a = t.P[i], b = t.P[i + 1], d = vs(b, a), l2 = vd(d, d) || 1e-12, f = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l2, 0, 1), c = [a[0] + d[0] * f, a[1] + d[1] * f, a[2] + d[2] * f], r = (x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2; if (r < bd) { bd = r; bi = i; bs = t.L[i] + f * (t.L[i + 1] - t.L[i]); e = d; q = c; } }
      const s = bs / t.L.at(-1), nt = t.N[bi], k = S01(0, t.pt, s) * S01(1, 1 - t.pt2, s) * S01(0.05, 0.55, nt[0] * v.nx + nt[1] * v.ny + nt[2] * v.nz); if (k <= 0) continue; const u = (Math.sqrt(bd) / t.w) * Math.sign(vd(vx([v.nx, v.ny, v.nz], e), [x - q[0], y - q[1], z - q[2]]) || 1);
      h += t.a * k * ((u < 0 ? Math.exp(-((u / t.as) ** 2)) : Math.exp(-(u * u))) - 0.55 * Math.exp(-(((u + 0.75 + t.as) / 0.55) ** 2))); }
    return h; });
}
// ponto do pano em volta de um membro: ângulo (0 frente, 90 lado de fora, 180 costas) e altura a partir da junta de baixo
const noMembro = (b, A, B, s) => { const up = vn(vs(A, B)), f = vn(vs([0, 0, 1], vm(up, up[2]))), x = vm(vx(up, f), s); return ([g, y]) => { const a = g * DEG, d = va(vm(f, Math.cos(a)), vm(x, Math.sin(a))), c = va(B, vm(up, y)), q = b.raycast(c, d); return q && q.d < 0.14 ? q.p : va(c, vm(d, 0.065)); }; };
const cintas = { coxa1: 0.33, coxa2: 0.55, joelho1: 0.9, joelho2: 1.13 };
const bocaBota = 0.262;
const tBota = 1 + (J.shin_L[1] - bocaBota) / (J.shin_L[1] - J.foot_L[1]);
const calcaS = cache('operador-calca', [ops, cintas, tBota, 9], () => {
  const cima = R.hips[1] + 0.085, tf = tBota + 0.07;
  let m = h.tights.subdivide(2).clip((v) => Math.min(v.attr('arm') > 0.03 ? -1 : cima - v.attr('ry'), (tf - v.attr('leg')) * 0.45));
  const aperto = (t) => 1 - 0.1 * (bump(t, cintas.coxa1, 0.035) + bump(t, cintas.coxa2, 0.035)) - 0.13 * (bump(t, cintas.joelho1, 0.05) + bump(t, cintas.joelho2, 0.05));
  const raio = (t) => { const P = [[0, 0.108], [0.3, 0.102], [0.6, 0.092], [1, 0.08], [1.3, 0.086], [1.5, 0.084], [tBota, 0.072], [2.2, 0.05]]; let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; return lerp(P[i][1], P[i + 1][1], S01(P[i][0], P[i + 1][0], t)) * aperto(t); };
  const estica = (t) => 1.02 + 0.06 * S01(0.05, 0.2, t) * S01(0.6, 0.5, t) + 0.15 * S01(0.55, 0.7, t) * S01(0.95, 0.85, t) + 0.12 * bump(t, 1.0, 0.1) + 0.05 * S01(1.18, 1.4, t) * S01(tBota + 0.02, tBota - 0.03, t);
  const rest = molde(m, 'leg', ['thigh', 'shin', 'foot'], raio, estica, (t) => S01(0.06, 0.4, t)).displace((v) => 0.008 * S01(0.3, 0.05, v.attr('leg')));
  return m.displace((v) => lerp(0.012 + semente('leg', 0.017, 13)(v), 0.004, S01(tBota - 0.1, tBota - 0.02, v.attr('leg')))).cloth({ collide: casca, rest, grow: 0.35, gap: 0.004, stiff: 0.3, friction: 0.9, gravity: 0.8, time: 1.2, subdiv: 0, relax: 1,
    pin: (v) => cima - v.attr('ry') < 0.02 || v.attr('leg') > tBota - 0.01 }).attr('barra', 1, (v) => tBota - v.attr('leg'));
});
/* abaixo da costura do joelho a calça é modelada à parte: tubo bufante preso na boca da bota, com as dobras lidas da referência em [ângulo, altura mm, relevo mm]
   ângulo: 0 frente, 90 lado de fora, 180 costas, 270 lado de dentro */
const PERNA = [[492, 6, 0, 71, 78], [446, 14, -4, 77, 84], [410, 14, -6, 78, 87], [380, 14, -9, 78, 84], [350, 13.5, -9.5, 80, 81], [325, 12.5, -7, 82, 84], [300, 10.7, -5, 80, 85], [282, 8.5, -6, 76, 80], [266, 7, -7, 71, 75], [254, 5, -7, 64, 68], [244, 3, -7, 55, 60], [225, 3, -7, 51, 57]];
const naPerna = (y) => { let i = 0; while (i < PERNA.length - 2 && y < PERNA[i + 1][0]) i++; const n = PERNA.length, q = (k) => PERNA[clamp(k, 0, n - 1)], [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], f = clamp((b[0] - y) / (b[0] - c[0]), 0, 1); return b.map((x, k) => 0.5 * (2 * x + (c[k] - a[k]) * f + (2 * a[k] - 5 * x + 4 * c[k] - d[k]) * f * f + (3 * x - a[k] - 3 * c[k] + d[k]) * f * f * f)); };
const centroPerna = (s, y) => { const L = s > 0 ? '_L' : '_R', K = J['shin' + L], T = J['foot' + L], t = (K[1] - y / 1000) / (K[1] - T[1]), [, ox, oz] = naPerna(y); return [lerp(K[0], T[0], t) + s * ox / 1000, y / 1000, lerp(K[2], T[2], t) + oz / 1000]; };
const costuraPerna = (g) => 446 - 7 * Math.cos(g * DEG), kP = 1.414;
const anel = (f, d) => [0, 45, 90, 135, 180, 225, 270, 315, 360].map((g) => [g, f(g), d]);
const VINCOS_BARRA = { D: [
  [[117, 384, -7], [102, 377, -9], [88, 367, -8], [78, 361, -3]], [[92, 412, 3], [86, 388, 6], [76, 368, 7], [60, 372, 4], [50, 384, 2]], [[130, 399, 4], [112, 394, 5], [100, 388, 4]], [[152, 392, -3], [136, 376, -5], [130, 364, -4]],
  [[98, 364, 4], [110, 350, 7], [124, 332, 8], [133, 316, 8], [128, 304, 8], [108, 297, 8], [84, 291, 8], [64, 295, 8], [44, 299, 8], [20, 292, 9], [0, 290, 9], [-20, 294, 8], [-40, 302, 8], [-58, 304, 7]],
  [[116, 318, -5], [106, 327, -9], [90, 333, -12], [68, 337, -12], [50, 339, -11], [36, 334, -10], [27, 324, -9]], [[94, 314, -5], [76, 311, -4], [58, 316, -1]], [[62, 322, 3], [46, 319, 5], [32, 315, 3]], [[48, 309, -7], [20, 306, -9], [-8, 305, -8], [-28, 308, -6]],
  [[112, 344, 2], [90, 349, 5], [68, 352, 6], [46, 354, 6], [28, 346, 5], [12, 332, 5], [-6, 322, 6], [-24, 322, 5]], [[250, 291, -9], [228, 297, -10], [202, 304, -11], [178, 301, -10], [160, 294, -10], [140, 293, -10], [120, 288, -11], [100, 280, -11], [76, 277, -11], [52, 282, -12], [30, 276, -8], [12, 274, -2], [-6, 276, -9], [-28, 281, -12], [-50, 281, -11], [-80, 285, -10]],
  [[150, 279, 5], [135, 277, 6], [116, 266, 7], [88, 263, 7], [60, 264, 7], [36, 266, 6], [12, 273, 7], [-12, 268, 7], [-36, 264, 6], [-60, 268, 6], [-90, 276, 6], [-120, 278, 6], [-146, 276, 6]], [[134, 255, -6], [110, 256, -6], [80, 256, -6], [50, 258, -6], [25, 260, -7], [0, 260, -8], [-25, 258, -7], [-60, 257, -6]],
  [[146, 308, 7], [166, 313, 7], [188, 318, 6], [210, 321, 6], [236, 316, 6], [262, 309, 7], [284, 304, 7]], [[202, 284, 6], [182, 273, 7], [160, 279, 7]], [[214, 263, -7], [174, 262, -7], [154, 267, -9], [134, 268, -6]], [[240, 268, -9], [268, 268, -9], [296, 262, -6]], [[184, 256, 5], [156, 257, 6], [126, 260, 5]], [[212, 253, 5], [240, 257, 6], [268, 258, 5]], [[180, 247, -5], [204, 248, -6], [236, 249, -5]],
  [[322, 428, -4], [315, 416, -6], [312, 395, -5], [318, 368, -5], [314, 348, -4]], [[300, 430, 4], [298, 400, 5], [301, 364, 5], [304, 342, 5]], [[336, 338, 5], [324, 324, 6], [312, 312, 6]], [[234, 362, -4], [220, 341, -7], [208, 332, -6]], [[214, 368, 4], [202, 350, 5], [188, 340, 4]], [[128, 358, -5], [138, 342, -6], [147, 328, -5]],
  [[22, 420, 3], [-10, 425, 4], [6, 396, 5], [30, 392, 2]], [[184, 424, 3], [158, 402, 4], [182, 380, 2]], [[146, 420, -3], [134, 402, -4]], [[36, 408, -3], [30, 384, -4], [14, 366, -3], [-14, 360, -3]], [[262, 420, 3], [250, 392, 4], [262, 366, 3]] ],
E: [
  [[14, 421, -5], [38, 430, -6], [60, 437, -3]], [[20, 433, 3], [42, 441, 3]], [[-52, 414, -3], [-20, 417, -5], [10, 408, -5]], [[-52, 386, -5], [-36, 370, -9], [-16, 353, -10], [4, 346, -10], [26, 350, -10], [46, 360, -9], [60, 368, -5]], [[-38, 392, 4], [-14, 378, 4], [6, 368, 5], [28, 370, 7], [48, 382, 7], [62, 392, 4]],
  [[-54, 352, 5], [-34, 338, 8], [-4, 331, 8], [26, 335, 8], [50, 347, 8], [64, 370, 7], [68, 390, 4]], [[14, 318, -6], [36, 319, -8], [56, 328, -7]], [[-60, 330, 6], [-26, 316, 8], [0, 307, 9], [22, 301, 9], [44, 299, 9], [62, 301, 8], [77, 309, 8], [90, 322, 8], [101, 338, 8], [103, 352, 6]],
  [[-62, 290, -10], [-40, 288, -12], [-16, 287, -12], [6, 290, -9], [20, 294, -4]], [[46, 291, -5], [60, 285, -11], [80, 278, -12], [100, 268, -10], [118, 262, -8]], [[14, 297, 7], [32, 284, 7], [16, 275, 7], [-10, 270, 7], [-34, 265, 6]], [[54, 297, 7], [41, 285, 7], [62, 275, 6], [82, 267, 6]], [[-30, 258, -5], [0, 262, -8], [30, 266, -9], [60, 263, -8], [84, 257, -6]],
  [[88, 293, 4], [104, 284, 7], [122, 284, 8], [146, 281, 7], [164, 284, 7], [184, 289, 7], [202, 292, 6]], [[88, 306, -6], [102, 308, -9], [118, 321, -10], [138, 331, -9], [152, 334, -5]], [[130, 401, -5], [114, 392, -7], [98, 382, -8], [86, 360, -8], [77, 338, -5]], [[124, 386, 4], [110, 372, 4]], [[112, 406, 4], [96, 398, 5], [82, 380, 6], [72, 356, 6]], [[104, 370, -4], [110, 362, -7], [122, 357, -7], [134, 360, -3]], [[108, 350, 7], [124, 346, 7], [142, 356, 6], [152, 372, 4]],
  [[212, 306, -9], [194, 306, -11], [170, 300, -11], [150, 298, -8], [132, 298, -4]], [[224, 317, 6], [202, 322, 6], [176, 315, 7], [150, 311, 7], [128, 306, 6]], [[182, 268, -8], [152, 268, -10], [128, 266, -8]], [[210, 274, -8], [240, 276, -10], [268, 280, -10], [290, 286, -10]], [[120, 255, 5], [146, 256, 6], [176, 258, 6], [200, 264, 6]], [[222, 260, 5], [250, 262, 6], [280, 264, 6], [310, 265, 6]], [[150, 246, -5], [180, 247, -6], [216, 249, -5], [250, 251, -5], [290, 255, -5]],
  [[226, 332, 6], [256, 327, 7], [286, 323, 7], [300, 327, 6]], [[258, 306, -7], [280, 304, -8], [298, 306, -6]], [[236, 292, 6], [262, 293, 6], [284, 296, 5]], [[158, 352, -4], [188, 351, -4], [212, 344, -4]], [[200, 362, 4], [224, 356, 5], [252, 352, 5], [276, 358, 4]], [[184, 428, 3], [166, 406, 4], [190, 384, 3]], [[222, 420, -3], [236, 398, -4], [224, 378, -3]], [[-20, 398, 3], [4, 390, 2]], [[266, 424, 3], [272, 398, 4], [262, 378, 3]] ] };
const calcaV = cache('op-calca-costura', [ops, 9, PERNA, 2], () => { const naC = (v) => { const s = v.x > 0 ? 1 : -1, c = centroPerna(s, v.y * 1000); return Math.atan2((v.x - c[0]) * s, v.z - c[2]) / DEG; }, alt = (v) => v.y * 1000 - costuraPerna(naC(v));
  let m = calcaS.clip((v) => (v.y > 0.6 ? 0.1 : alt(v) / 1000)); m = m.refine({ edge: 0.0045, sel: (v) => v.y < 0.475, limit: 400000 }); m = m.displace((v) => (v.y > 0.55 ? 0 : 0.0014 * bump(alt(v), 3, 8) + 0.0010 * bump(alt(v), 1, 2.2)));
  return m.extend({ steps: 4, edge: (v) => v.y < 0.5, to: (v, t) => { const s = v.x > 0 ? 1 : -1, c = centroPerna(s, v.y * 1000), d = vn([v.x - c[0], 0, v.z - c[2]]); return [v.x - d[0] * 0.007 * Math.sin(t * PI / 2), v.y - 0.0012 * Math.sin(t * PI) + 0.004 * t * t, v.z - d[2] * 0.007 * Math.sin(t * PI / 2)]; } }); });
const barraV = (s) => cache('op-barra' + s, [ops, 9, PERNA, VINCOS_BARRA, facetas.toString(), 3], () => {
  const b = bvhOf(calcaV), lin = VINCOS_BARRA[s > 0 ? 'E' : 'D'], hem = (g) => 242 + 8 * Math.cos(g * DEG), F2 = facetas(emGraus(kP, [...lin, anel((g) => costuraPerna(g) + 26, 0), anel((g) => costuraPerna(g) - 12, -1), anel((g) => hem(g) + 5, 3), anel((g) => hem(g) - 3, 0), anel((g) => hem(g) - 14, 0)]), { volta: 360 * kP, suave: 1.5, malha: 8 });
  const nU = 300, nL = 150, nH = nL + 18, nc = 2.2;
  // raio da calça de cima na costura, para a peça de baixo nascer por dentro dela
  const R0 = Array.from({ length: nU }, (_, i) => { const g = i / nU * 360, y = costuraPerna(g) + 3, c = centroPerna(s, y), q = b.raycast(c, [s * Math.sin(g * DEG), 0, Math.cos(g * DEG)]); return q && q.d < 0.13 ? q.d - 0.0024 : null; }); for (let i = 0; i < nU; i++) if (R0[i] === null) R0[i] = R0[(i + nU - 1) % nU] ?? 0.075;
  const R1 = R0.map((_, i) => { let t = 0; for (let k = -2; k <= 2; k++) t += R0[(i + k + nU) % nU]; return Math.min(R0[i], t / 5); });
  const base = (g, y) => { const c = centroPerna(s, y), [, , , a, z] = naPerna(y), S = Math.sin(g * DEG), C = Math.cos(g * DEG), r0 = 1 / (Math.abs(S / a) ** nc + Math.abs(C / z) ** nc) ** (1 / nc) / 1000, i = ((g / 360 * nU) % nU + nU) % nU, r1 = lerp(R1[Math.floor(i)], R1[(Math.floor(i) + 1) % nU], i % 1), k = S01(-38, -4, y - costuraPerna(g)), q = lerp(r0, r1, k); return va(c, [s * S * q, 0, C * q]); };
  const ponto = (g, y, off = 0) => { const p = base(g, y), n = vn(vx(vs(base(g, y + 2), base(g, y - 2)), vs(base(g + 2, y), base(g - 2, y)))), o = vd(n, vs(p, centroPerna(s, y))) > 0 ? 1 : -1, d = 1.22 * F2(g * kP, y) * S01(6, -10, y - costuraPerna(g)) + off; return va(va(p, vm(n, o * d / 1000)), [0, -0.42 * Math.max(0, d) / 1000, 0]); };
  const m = gridSurface(nU, nH, (i, j) => { const g = i / nU * 360, h0 = hem(g); if (j < nL) return ponto(g, lerp(costuraPerna(g) + 18, h0 + 14, j / nL)); const k = (j - nL) / 18; if (k <= 0.56) return ponto(g, lerp(h0 + 14, h0, k / 0.56), 0.6 * Math.sin(g * DEG * 26 + 3 * Math.sin(g * DEG * 3)) * bump(k, 0.42, 0.2)); const t = (k - 0.56) / 0.44, p = ponto(g, h0), c = centroPerna(s, h0); return va(vmx(p, c, 0.17 * Math.sin(t * PI / 2)), [0, (-1.6 * Math.sin(t * PI) + 9 * t * t) / 1000, 0]); }, { wrapU: true, flip: s > 0 });
  const col = (g) => Math.min(Math.abs(g - 91.2), Math.abs(g - 268.8)) * kP / 1000; return m.mask('cost', (v) => { const c = centroPerna(s, v.y * 1000); return col(((Math.atan2((v.x - c[0]) * s, v.z - c[2]) / DEG) % 360 + 360) % 360); }).mask('bainha', (v) => { const c = centroPerna(s, v.y * 1000); return (v.y * 1000 - hem(Math.atan2((v.x - c[0]) * s, v.z - c[2]) / DEG)) / 1000; });
});
// distância até a linha da axila (dos dois lados)
const naAxila = ([x, y, z]) => { const a = [0.158, 1.45, -0.06], d = [0.034, -0.19, 0.03], p = [Math.abs(x) - a[0], y - a[1], z - a[2]], k = clamp(vd(p, d) / vd(d, d), 0, 1); return Math.hypot(p[0] - d[0] * k, p[1] - d[1] * k, p[2] - d[2] * k); };
const blusaS = cache('operador-blusa', [ops, 9], () => {
  const baixo = R.hips[1] + 0.045, tf = 1.87;
  let m = h.tights.subdivide(2).clip((v) => Math.min(v.attr('arm') > 0.3 ? 1 : v.attr('ry') - baixo, v.attr('leg') > 0.02 && v.attr('arm') < 0.01 ? -1 : 1, (tf - v.attr('arm')) * 0.27, R.neck[1] + 0.03 - v.attr('ry')));
  const raio = (t) => { const P = [[0, 0.092], [0.35, 0.082], [0.8, 0.07], [1, 0.066], [1.4, 0.06], [1.72, 0.05], [1.8, 0.041], [2.2, 0.04]]; let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; return lerp(P[i][1], P[i + 1][1], S01(P[i][0], P[i + 1][0], t)) * (1 - 0.2 * bump(t, 1.02, 0.09)); };
  const estica = (t) => 1.03 + 0.21 * S01(0.08, 0.3, t) * S01(0.92, 0.82, t) + 0.19 * S01(1.12, 1.24, t) * S01(1.78, 1.7, t);
  const rest = molde(m, 'arm', ['upperarm', 'forearm', 'hand'], raio, estica, (t) => S01(0.05, 0.4, t)).displace((v) => 0.009 * S01(0.3, 0.05, v.attr('arm')));
  const sim = m.displace((v) => 0.008 + semente('arm', 0.015, 16)(v)).cloth({ collide: casca, rest, grow: 0.35, gap: 0.004, stiff: 0.3, friction: 0.9, gravity: 0.8, time: 1.2, subdiv: 0, relax: 1,
    pin: (v) => (v.attr('arm') < 0.3 && v.attr('ry') - baixo < 0.02) || v.attr('arm') > 1.8 || v.attr('ry') > R.neck[1] + 0.005 });
  // o braço encostado no tronco embola o pano na axila: ali a blusa segue a forma do corpo, sem simulação
  const liso = m.displace(0.0125).relax(12, { strength: 0.5 }), P = new Float32Array(sim.P); if (liso.nV !== sim.nV) throw new Error('blusa: malhas diferentes');
  for (let i = 0; i < sim.nV; i++) { const k = 1 - S01(0.075, 0.125, Math.min(naAxila(liso.p(i)), naAxila(sim.p(i)))); if (k > 0) for (let c = 0; c < 3; c++) P[3 * i + c] = lerp(P[3 * i + c], liso.P[3 * i + c], k); }
  return sim.share({ P }).attr('punhoD', 1, (v) => 1.87 - v.attr('arm'));
});
// vincos da manga e do ombro, copiados da referência (ângulo, altura no braço em metros)
const VB = 6, vincosManga = (s) => (s > 0 ? [
  [[[-34, 0.176], [-16, 0.135], [6, 0.104], [36, 0.088]], 0.0062, 0.0085], [[[96, 0.098], [58, 0.083], [22, 0.066], [-22, 0.042], [-60, 0.03]], 0.0095, 0.0125, { as: 0.38, ponta: 0.22 }], [[[8, 0.056], [40, 0.05], [82, 0.056], [118, 0.05]], 0.0065, 0.008],
  [[[34, 0.176], [58, 0.142], [84, 0.104]], 0.005, 0.009], [[[2, 0.131], [22, 0.12], [48, 0.106]], 0.0045, 0.007], [[[-70, 0.18], [-48, 0.14], [-30, 0.1], [-34, 0.062]], 0.006, 0.0105], [[[-14, 0.032], [28, 0.034], [70, 0.031], [110, 0.034]], 0.0048, 0.007], [[[62, 0.17], [92, 0.15], [120, 0.118]], 0.0042, 0.0075] ] : [
  [[[-22, 0.186], [-46, 0.16], [-78, 0.128]], 0.0055, 0.009], [[[-12, 0.176], [14, 0.156], [40, 0.126], [66, 0.1]], 0.0072, 0.0092], [[[-52, 0.146], [-30, 0.104], [8, 0.08], [52, 0.07], [96, 0.074]], 0.0092, 0.012, { as: 0.4, ponta: 0.22 }],
  [[[78, 0.06], [34, 0.05], [0, 0.036], [-34, 0.016]], 0.0068, 0.0085], [[[20, 0.142], [40, 0.112], [58, 0.092]], 0.0042, 0.007], [[[-70, 0.09], [-44, 0.068], [-10, 0.056]], 0.0055, 0.008], [[[104, 0.034], [60, 0.031], [14, 0.026]], 0.0046, 0.007], [[[60, 0.172], [92, 0.15], [120, 0.112]], 0.0045, 0.0078] ]).concat([
  // atrás do braço: xis entre o bolso e a cotoveleira e a dobra funda logo acima dela
  [[[128, 0.176], [168, 0.146], [206, 0.112], [236, 0.1]], 0.0066, 0.0092], [[[222, 0.182], [192, 0.142], [158, 0.112], [126, 0.098]], 0.0055, 0.0085], [[[118, 0.09], [152, 0.084], [196, 0.09], [244, 0.074]], 0.0085, 0.0112, { as: 0.4, ponta: 0.22 }], [[[140, 0.128], [176, 0.122], [212, 0.136]], 0.004, 0.007], [[[238, 0.142], [226, 0.122], [210, 0.106]], 0.0048, 0.0082], [[[250, 0.05], [262, 0.02], [276, -0.01]], 0.006, 0.009],
  // antebraço
  [[[-30, -0.052], [6, -0.066], [52, -0.07], [92, -0.06]], 0.0058, 0.0085], [[[84, -0.088], [40, -0.104], [-8, -0.11]], 0.0056, 0.0085], [[[150, -0.07], [196, -0.084], [236, -0.08]], 0.0055, 0.0085], [[[232, -0.11], [196, -0.122], [150, -0.116]], 0.005, 0.008] ]);
// ombro e cava, vistos de frente (z > 0) e de trás (z < 0): [x, y]
const vincosOmbro = [
  [1, [[0.196, 1.33], [0.184, 1.372], [0.181, 1.416], [0.19, 1.456]], 0.0078, 0.0125], [1, [[0.205, 1.338], [0.212, 1.38], [0.214, 1.425]], 0.006, 0.0098], [1, [[0.178, 1.315], [0.166, 1.352], [0.162, 1.392]], 0.006, 0.011], [1, [[0.166, 1.452], [0.184, 1.474], [0.2, 1.488]], 0.0045, 0.009],
  [-1, [[0.186, 1.372], [0.174, 1.4], [0.166, 1.43], [0.163, 1.462]], 0.0078, 0.0125], [-1, [[0.206, 1.366], [0.201, 1.396], [0.196, 1.434]], 0.006, 0.0098], [-1, [[0.225, 1.372], [0.22, 1.405], [0.216, 1.44]], 0.005, 0.0085], [-1, [[0.15, 1.472], [0.172, 1.47], [0.196, 1.462]], 0.0042, 0.009] ];
// a simulação cruza o pano nas axilas: ali ele é alisado até virar uma prega só
const axila = (m) => { const dist = (v, s) => { const a = [s * 0.156, 1.45, -0.068], d = [s * 0.012, -0.135, 0.03], k = clamp(((v.x - a[0]) * d[0] + (v.y - a[1]) * d[1] + (v.z - a[2]) * d[2]) / vd(d, d), 0, 1); return Math.hypot(v.x - a[0] - d[0] * k, v.y - a[1] - d[1] * k, v.z - a[2] - d[2] * k); };
  for (const [r, n] of [[0.036, 90], [0.05, 40], [0.064, 14], [0.078, 5]]) m = m.relax(n, { strength: 0.6, shrink: true, sel: (v) => Math.min(dist(v, 1), dist(v, -1)) < r }); return m; };
const blusaV = cache('op-blusa-vincos', [ops, 8, VB, vincosOmbro, vincosManga(1), vincosManga(-1)], () => { const perto = (f) => { const x = Math.abs(f.x); return x > 0.14 && f.y > 1.02 && f.y < 1.52; }, m0 = axila(blusaS.refine({ edge: 0.0042, sel: perto, limit: 900000 })), m = m0, b = bvhOf(m), tr = [];
  for (const s of [1, -1]) { const L = s > 0 ? '_L' : '_R', br = noMembro(b, J['upperarm' + L], J['forearm' + L], s), an = noMembro(b, J['forearm' + L], J['hand' + L], s), alt = vdist(J['forearm' + L], J['hand' + L]);
    for (const [pts, a, w, o] of vincosManga(s)) tr.push([pts.map((q) => (q[1] < -0.03 ? an([q[0], alt + q[1]]) : br(q))), a, w, o]);
    for (const [f, pts, a, w, o] of vincosOmbro) tr.push([pts.map(([x, y]) => { const q = b.raycast([x * s, y, f * 0.5], [0, 0, -f]); return q ? q.p : [x * s, y, f * 0.08]; }), a, w, o]); }
  return risca(m, tr); });
