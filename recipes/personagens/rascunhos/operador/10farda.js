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
const bocaBota = 0.232;
const tBota = 1 + (J.shin_L[1] - bocaBota) / (J.shin_L[1] - J.foot_L[1]);
const calcaV = cache('operador-calca', [ops, cintas, tBota, 8], () => {
  const cima = R.hips[1] + 0.085, tf = tBota + 0.07;
  let m = h.tights.subdivide(2).clip((v) => Math.min(v.attr('arm') > 0.03 ? -1 : cima - v.attr('ry'), (tf - v.attr('leg')) * 0.45));
  const aperto = (t) => 1 - 0.1 * (bump(t, cintas.coxa1, 0.035) + bump(t, cintas.coxa2, 0.035)) - 0.13 * (bump(t, cintas.joelho1, 0.05) + bump(t, cintas.joelho2, 0.05));
  const raio = (t) => { const P = [[0, 0.108], [0.3, 0.102], [0.6, 0.092], [1, 0.08], [1.3, 0.086], [1.5, 0.084], [tBota, 0.072], [2.2, 0.05]]; let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; return lerp(P[i][1], P[i + 1][1], S01(P[i][0], P[i + 1][0], t)) * aperto(t); };
  const estica = (t) => 1.02 + 0.06 * S01(0.05, 0.2, t) * S01(0.6, 0.5, t) + 0.15 * S01(0.55, 0.7, t) * S01(0.95, 0.85, t) + 0.12 * bump(t, 1.0, 0.1) + 0.3 * S01(1.18, 1.4, t) * S01(tBota + 0.02, tBota - 0.03, t);
  const rest = molde(m, 'leg', ['thigh', 'shin', 'foot'], raio, estica, (t) => S01(0.06, 0.4, t)).displace((v) => 0.008 * S01(0.3, 0.05, v.attr('leg')));
  return m.displace((v) => lerp(0.012 + semente('leg', 0.017, 13)(v), 0.004, S01(tBota - 0.1, tBota - 0.02, v.attr('leg')))).cloth({ collide: casca, rest, grow: 0.35, gap: 0.004, stiff: 0.3, friction: 0.9, gravity: 0.8, time: 1.2, subdiv: 0, relax: 1,
    pin: (v) => cima - v.attr('ry') < 0.02 || v.attr('leg') > tBota - 0.01 }).attr('barra', 1, (v) => tBota - v.attr('leg'));
});
const blusaS = cache('operador-blusa', [ops, 8], () => {
  const baixo = R.hips[1] + 0.045, tf = 1.87;
  let m = h.tights.subdivide(2).clip((v) => Math.min(v.attr('arm') > 0.3 ? 1 : v.attr('ry') - baixo, v.attr('leg') > 0.02 && v.attr('arm') < 0.01 ? -1 : 1, (tf - v.attr('arm')) * 0.27, R.neck[1] + 0.03 - v.attr('ry')));
  const raio = (t) => { const P = [[0, 0.092], [0.35, 0.082], [0.8, 0.07], [1, 0.066], [1.4, 0.06], [1.72, 0.05], [1.8, 0.041], [2.2, 0.04]]; let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; return lerp(P[i][1], P[i + 1][1], S01(P[i][0], P[i + 1][0], t)) * (1 - 0.2 * bump(t, 1.02, 0.09)); };
  const estica = (t) => 1.03 + 0.21 * S01(0.08, 0.3, t) * S01(0.92, 0.82, t) + 0.19 * S01(1.12, 1.24, t) * S01(1.78, 1.7, t);
  const rest = molde(m, 'arm', ['upperarm', 'forearm', 'hand'], raio, estica, (t) => S01(0.05, 0.4, t)).displace((v) => 0.009 * S01(0.3, 0.05, v.attr('arm')));
  return m.displace((v) => 0.008 + semente('arm', 0.015, 16)(v)).cloth({ collide: casca, rest, grow: 0.35, gap: 0.004, stiff: 0.3, friction: 0.9, gravity: 0.8, time: 1.2, subdiv: 0, relax: 1,
    pin: (v) => (v.attr('arm') < 0.3 && v.attr('ry') - baixo < 0.02) || v.attr('arm') > 1.8 || v.attr('ry') > R.neck[1] + 0.005 }).attr('punhoD', 1, (v) => 1.87 - v.attr('arm'));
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
