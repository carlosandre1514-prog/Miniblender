/* ---------- costura e ferragem ---------- */
const COR = { cordura: '#303136', fita: '#393a3f', vivo: '#323338', plast: '#1a1a1c', camoB: '#34363c' };
const cordura = (o = {}) => mat('fabric', { color: o.color ?? COR.cordura, color2: o.color2 ?? o.color ?? COR.cordura, size: 0.0012, depth: 0.9 }).glsl('float n = fbm(P * 46.0), m = fbm(P * 13.0 + 5.0); s.color *= 0.86 + 0.22 * m + 0.12 * n; s.height += 0.0005 * fbm(P * 90.0); s.rough = 0.88 + 0.08 * n;').layer('edgewear', { amount: 0.16, color: '#6a6b70', metal: 0, rough: 0.85 }).phys({ sheen: 0.12, sheenColor: '#77787c' });
// fita: fu corre no comprido, fv na largura; costura de trava a cada 38 mm quando trava = 1
const fita = (o = {}) => mat({ color: o.color ?? COR.fita, rough: 0.84 }).glsl(`
  float u = attr(fu), v = attr(fv), f = fine(0.0018);
  float r = sin(v * 6.2832 / 0.0024), d = sin((u + v * 0.6) * 6.2832 / 0.0021);
  s.height += 0.00013 * r * f + 0.00007 * d * f; s.color *= 0.9 + 0.1 * r * f + 0.05 * d * f + 0.16 * fbm(P * 40.0);
  float t = abs(fract(u / $passo + 0.5) - 0.5) * $passo, z = line(t, 0.0011) * $trava;
  s.color = mix(s.color, s.color * 1.3 + 0.002, z * (0.45 + 0.4 * step(0.5, fract(v * 900.0)))); s.height -= 0.0004 * z;`, { passo: o.passo ?? 0.038, trava: o.trava ?? 1 }).layer('edgewear', { amount: 0.1, color: '#77787d', metal: 0, rough: 0.85 });
const plastico = (o = {}) => mat('plastic', { color: o.color ?? COR.plast, rough: o.rough ?? 0.5 }).layer('edgewear', { amount: 0.25, color: '#5b5c60', metal: 0, rough: 0.5 }).layer('scratch', { amount: 0.12 });
const metalEsc = () => mat('steel', { color: '#3a3b3e', rough: 0.44 }).layer('edgewear', { amount: 0.2, color: '#8c8e92' });
const velcro = (color = '#1b1c1f') => mat('velvet', { color }).glsl('s.height += 0.00025 * noise(P * 1500.0); s.color *= 0.8 + 0.35 * noise(P * 1300.0); s.rough = 0.95;');
const metalClaro = () => mat('steel', { color: '#a3a5a8', rough: 0.3 });
// peça plana cortada no molde (x, y), espessura em z para fora; guarda as medidas planas para a textura
const plana = (forma, esp, o = {}) => { let m = extrudeShape(forma, esp, { bevel: o.b ?? Math.min(0.0012, esp * 0.4), bevelSegments: o.bs ?? 2 }).move(0, 0, esp / 2); m = m.mask('fu', (v) => (o.vert ? v.y : v.x)).mask('fv', (v) => (o.vert ? v.x : v.y)); return o.edge ? m.refine({ edge: o.edge }) : m; };
const tira = (x0, x1, y, w, esp = 0.0018, o = {}) => plana(rect(x1 - x0, w, 0.0008).move((x0 + x1) / 2, y), esp, { edge: o.edge ?? 0.0075, b: 0.0006, bs: 1 });
const estufa = (m, passo = 0.038, a = 0.0016) => m.warp((v) => [v.x, v.y, v.z + a * Math.abs(Math.sin(PI * v.x / passo)) ** 0.7 * (v.z > 0 ? 1 : 0)]);
// superfície enrolada: hull das medidas do corpo por altura; u em metros a partir da frente, para a esquerda dele
function enrolar(malha, filtro, y0, y1, o = {}) {
  const nA = 120, nY = o.nY ?? 28, P = malha.P, cz = o.cz ?? 0, cx = o.cx ?? 0, dy = (y1 - y0) / (nY - 1), rows = Array.from({ length: nY }, () => []);
  for (let i = 0; i < malha.nV; i++) { if (!filtro(i)) continue; const j = Math.round((P[3 * i + 1] - y0) / dy); for (const k of [j - 1, j, j + 1]) if (k >= 0 && k < nY) rows[k].push([P[3 * i] - cx, P[3 * i + 2] - cz]); }
  const casco = (Q) => { Q.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const f = (S) => { const H = []; for (const p of S) { while (H.length > 1 && (H.at(-1)[0] - H.at(-2)[0]) * (p[1] - H.at(-2)[1]) - (H.at(-1)[1] - H.at(-2)[1]) * (p[0] - H.at(-2)[0]) <= 0) H.pop(); H.push(p); } H.pop(); return H; }; return [...f(Q), ...f([...Q].reverse())]; };
  let T = rows.map((Q) => { const H = casco(Q), r = []; for (let a = 0; a < nA; a++) { const d = [Math.sin(a / nA * TAU), Math.cos(a / nA * TAU)]; let best = 0; for (let i = 0; i < H.length; i++) { const p = H[i], q = H[(i + 1) % H.length], e = [q[0] - p[0], q[1] - p[1]], den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-9) continue; const t = (p[0] * e[1] - p[1] * e[0]) / den, s = (p[0] * d[1] - p[1] * d[0]) / den; if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) best = Math.max(best, t); } r.push(best); } return r; });
  for (let it = 0; it < (o.alisa ?? 5); it++) T = T.map((r, j) => r.map((x, a) => 0.5 * x + 0.125 * (r[(a + 1) % nA] + r[(a + nA - 1) % nA] + (T[j - 1] ?? r)[a] + (T[j + 1] ?? r)[a])));
  const raio = (th, y) => { const a = ((th / TAU) % 1 + 1) % 1 * nA, i = Math.floor(a), f = a - i, k = clamp((y - y0) / dy, 0, nY - 1.0001), j = Math.floor(k), g = k - j, q = (A, B) => T[B][A % nA]; return lerp(lerp(q(i, j), q(i + 1, j), f), lerp(q(i, j + 1), q(i + 1, j + 1), f), g); };
  const ym = o.ym ?? (y0 + y1) / 2, acc = [0], N = 720, off0 = o.off ?? 0.01; const pt = (th, y, off) => { const r = raio(th, y) + off; return [cx + Math.sin(th) * r, y, cz + Math.cos(th) * r]; };
  for (let i = 1; i <= N; i++) acc.push(acc[i - 1] + vdist(pt((i - 1) / N * TAU, ym, off0), pt(i / N * TAU, ym, off0)));
  const volta = acc[N], ang = (u) => { let w = ((u % volta) + volta) % volta, a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (acc[m] <= w) a = m; else b = m; } return (a + (w - acc[a]) / (acc[b] - acc[a] || 1)) / N * TAU; };
  const p = (u, y, off = 0) => { const th = ang(u), q = pt(th, y, 0), n = normal(th, y); return [q[0] + n[0] * off, q[1] + n[1] * off, q[2] + n[2] * off]; };
  const normal = (th, y) => { const a = pt(th + 0.03, y, 0), b = pt(th - 0.03, y, 0), c = pt(th, y + 0.012, 0), d = pt(th, y - 0.012, 0), n = vn(vx(vs(c, d), vs(a, b))); const s = n[0] * Math.sin(th) + n[2] * Math.cos(th) < 0 ? -1 : 1; return vm(n, s); };
  return { p, n: (u, y) => normal(ang(u), y), volta,
    // inverso: ponto do espaço → [u, y, distância da superfície]; e a volta, na direção do raio
    polar: (q) => { const th = ((Math.atan2(q[0] - cx, q[2] - cz) / TAU) % 1 + 1) % 1 * TAU, f = th / TAU * N, i = Math.min(N - 1, Math.floor(f)); return [lerp(acc[i], acc[i + 1], f - i), q[1], Math.hypot(q[0] - cx, q[2] - cz) - raio(th, q[1])]; }, radial: (u, y, d) => pt(ang(u), y, d), veste: (m, off = 0) => m.warp((v) => p(v.x, v.y, v.z + off)),
    // referencial para prender um objeto rígido: x para o lado, y para cima, z para fora
    base: (u, y, off = 0, o2 = {}) => { let n = normal(ang(u), y); if (o2.reto !== false) n = vn([n[0], n[1] * 0.3, n[2]]); const up = vn(vs([0, 1, 0], vm(n, n[1]))), x = vx(up, n), P = p(u, y, off); return [...x, 0, ...up, 0, ...n, 0, ...P, 1]; } };
}
const graus = (M) => { // matriz de rotação → graus X, Y, Z na ordem da cena (ZYX)
  const [a, b, c, , d, e, f, , g, i, k] = M; const y = Math.asin(clamp(-c, -1, 1)); return [Math.atan2(f, k) / DEG, y / DEG, Math.atan2(b, a) / DEG]; };
const pousa = (M) => ({ at: [M[12], M[13], M[14]], rotate: graus(M) });
// corpo de bolso: costas em z = 0, estufado, com cantos moles
const bolso = (w, hh, d, o = {}) => { const r = o.r ?? Math.min(w, d) * 0.22, s = o.seed ?? 1; return box(w, hh, d, { seg: [Math.max(6, Math.round(w / 0.006)), Math.max(8, Math.round(hh / 0.006)), Math.max(4, Math.round(d / 0.006))], round: r, roundSeg: 3 }).move(0, 0, d / 2).warp((v) => {
  const u = v.x / (w / 2), t = v.y / (hh / 2), k = v.z / d, b = (1 - u * u) * (1 - t ** 4), am = (o.amassa ?? 1) * 0.0016;
  const f = noise(v.x * 34 + s * 9, v.y * 26 + s * 5, v.z * 30) + 0.5 * noise(v.x * 70 + s, v.y * 60, v.z * 60);
  return [v.x * (1 + (o.barriga ?? 0.05) * k * (1 - t * t)) + am * f * Math.sign(u) * Math.abs(u), v.y - (o.cai ?? 0.0) * k * hh * (1 - Math.abs(t)) , v.z + (o.bojo ?? 0.12) * d * b * k + am * f * k]; }); };
// contorno costurado (debrum) na borda da frente de um bolso
const debrum = (w, hh, z, r = 0.0016, rc = 0.008) => tube(rect(w, hh, rc).outer.map(([x, y]) => [x, y, z]), { radius: r, segments: 8, closed: true });
const fivela = (w, o = {}) => { // engate rápido, fita correndo em x; centro na origem, base em z = 0
  const hh = w + 0.012, L = o.L ?? w * 1.35, e = 0.0085;
  const fem = extrudeShape(rect(L * 0.52, hh, 0.0035).subtract(rect(L * 0.12, w + 0.002, 0.001).move(-L * 0.16, 0)), e, { bevel: 0.0014 }).move(-L * 0.24, 0, e / 2).subtract(box(L * 0.2, w * 0.36, 0.004, { round: 0.0012 }).move(-L * 0.06, 0, e));
  const br = (s) => shape(smooth2([[0.0, s * hh * 0.22], [0.0, s * hh * 0.47], [L * 0.1, s * hh * 0.5], [L * 0.2, s * hh * 0.44], [L * 0.24, s * hh * 0.24]].map(([x, y]) => [x + L * 0.02, y]), 4, true));
  const mac = join([extrudeShape(rect(L * 0.24, hh * 0.92, 0.003).subtract(rect(L * 0.08, w + 0.002, 0.001).move(L * 0.03, 0)), e * 0.9, { bevel: 0.0013 }).move(L * 0.37, 0, e / 2), extrudeShape(rect(L * 0.34, hh * 0.4, 0.002).move(L * 0.12, 0), e * 0.62, { bevel: 0.001 }).move(0, 0, e / 2), ...[1, -1].map((s) => extrudeShape(br(s), e * 0.72, { bevel: 0.0012 }).move(0, 0, e / 2))]);
  return join([fem, mac]); };
const passador = (w, L = 0.011) => extrudeShape(rect(L * 2, w + 0.009, 0.0025).subtract(rect(L * 0.62, w + 0.0016, 0.0008).move(-L * 0.46, 0), rect(L * 0.62, w + 0.0016, 0.0008).move(L * 0.46, 0)), 0.0042, { bevel: 0.0011 }).move(0, 0, 0.0021);
// emblema bordado com borda de ponto cheio
const emblema = (w, hh, esp = 0.0022) => { const b = 0.0038; return { fundo: plana(rect(w, hh, 0.0015), esp, { b: 0.0005, edge: 0.012 }), borda: extrudeShape(rect(w + 0.001, hh + 0.001, 0.002).subtract(rect(w - 2 * b, hh - 2 * b, 0.0012)), esp + 0.0014, { bevel: 0.0007, bevelSegments: 2 }).move(0, 0, (esp + 0.0014) / 2) }; };
