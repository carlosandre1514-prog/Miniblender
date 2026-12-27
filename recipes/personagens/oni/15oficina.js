/* ---------- oficina: contornos, molduras de ouro, chapas, cordas, tranças, borlas ---------- */
// ponto [x,y] é quina viva; [x,y,1] é passagem de curva
const reamostra = (L, passo) => { const D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const T = D[D.length - 1], n = Math.max(1, Math.round(T / passo)), o = []; let k = 0; for (let i = 0; i <= n; i++) { const d = T * i / n; while (k < L.length - 2 && D[k + 1] < d) k++; const t = clamp((d - D[k]) / (D[k + 1] - D[k] || 1), 0, 1); o.push([lerp(L[k][0], L[k + 1][0], t), lerp(L[k][1], L[k + 1][1], t)]); } return o; };
const area = (P) => P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const contorno = (P, passo = 0.004, fechado = true) => {
  if (!fechado) { const o = []; let run = [P[0]]; for (let i = 1; i < P.length; i++) { run.push(P[i]); if (!P[i][2] || i === P.length - 1) { const l = run.map((q) => [q[0], q[1]]), s = reamostra(l.length > 2 ? smooth2(l, 8, false) : l, passo); o.push(...(o.length ? s.slice(1) : s)); run = [P[i]]; } } return o; }
  const k0 = P.findIndex((p) => !p[2]); if (k0 < 0) return reamostra([...smooth2(P.map((q) => [q[0], q[1]]), 8, true), P[0]].map((q) => [q[0], q[1]]), passo).slice(0, -1);
  const Q = [...P.slice(k0), ...P.slice(0, k0), P[k0]]; return contorno(Q, passo, false).slice(0, -1);
};
// normal para dentro de cada ponto, já com a esquadria das quinas
const esquadria = (C, fechado) => C.map((p, i) => { const n = C.length, a = C[fechado ? (i + n - 1) % n : Math.max(0, i - 1)], b = C[fechado ? (i + 1) % n : Math.min(n - 1, i + 1)]; const u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), nu = lu ? [-u[1] / lu, u[0] / lu] : null, nv = lv ? [-v[1] / lv, v[0] / lv] : null, A = nu ?? nv, B = nv ?? nu, m = [A[0] + B[0], A[1] + B[1]], q = Math.max(0.32, (m[0] * m[0] + m[1] * m[1]) / 2); return [m[0] / q, m[1] / q]; });
// friso de ouro em dois filetes: [para dentro, altura] em fração de [largura, altura]
const FRISO = [[0, -1], [0, 0.5], [0.07, 0.82], [0.17, 1], [0.34, 0.98], [0.46, 0.74], [0.54, 0.46], [0.6, 0.46], [0.68, 0.7], [0.8, 0.74], [0.93, 0.55], [1, 0.1], [1, -0.6]];
const FILETE = [[0, -1], [0, 0.45], [0.16, 1], [0.4, 0.92], [0.56, 0.5], [0.72, 0.72], [0.9, 0.6], [1, -0.6]];
const BISEL = [[0, -1], [0, 0.35], [0.2, 0.7], [0.5, 1], [0.8, 0.7], [1, 0.35], [1, -0.6]];
// M.inv marca superfície em que (x, y, altura) tem o lado trocado
const lado_ = (m, M) => (M.inv ? m.flip() : m), inversa = (f) => Object.assign(f, { inv: true });
const moldura = (P, M, { w = 0.008, a = 0.005, e = 0.003, perfil = w < 0.0048 ? FILETE : FRISO, passo = 0.0035, fechado = true, ponta = 0, fora = 0 } = {}) => {
  let C = contorno(P, passo, fechado); if (fechado && area(C) < 0) C = C.reverse();
  const N = esquadria(C, fechado), n = C.length, T = fechado ? n : n - 1;
  return leve(lado_(gridSurface(T, perfil.length - 1, (i, j) => { const [d, h] = perfil[j], f = ponta && !fechado ? Math.sqrt(clamp(Math.min(i, n - 1 - i) / ponta, 0.02, 1)) : 1, D = (d * w - (fechado ? fora * w : w / 2)) * f, H = (h < 0 ? h * e : h * a) * f; return M(C[i][0] + N[i][0] * D, C[i][1] + N[i][1] * D, H); }, { wrapU: fechado }), M), 0.05, 0.12).shade(48);
};
const leve = (m, mm = 0.12, k = 0.15) => { const t = m.bounds().size; return m.decimate(k, { error: mm / 1000 / Math.max(t[0], t[1], t[2]) }); };
// enche um contorno com uma grade regular recortada na borda, pronta para ganhar relevo
const cortaP = (P, k, v, s) => { const o = []; for (let i = 0, n = P.length; i < n; i++) { const a = P[i], b = P[(i + 1) % n], da = s * (a[k] - v), db = s * (b[k] - v); if (da >= 0) o.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db), q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; q[k] = v; o.push(q); } } return o; };
const limpaP = (P) => { let m = true; while (m && P.length > 2) { m = false; for (let i = 0; i < P.length; i++) { const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length], ux = b[0] - a[0], uy = b[1] - a[1], vx_ = c[0] - b[0], vy = c[1] - b[1], lu = Math.hypot(ux, uy), lv = Math.hypot(vx_, vy); if (lu < 1e-9 || lv < 1e-9 || (Math.abs(ux * vy - uy * vx_) < 1e-9 * lu * lv + 1e-16 && ux * vx_ + uy * vy < 0)) { P.splice(i, 1); m = true; break; } } } return P; };
const enche = (C, g) => {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const Q = C.map((q) => [q[0], q[1]]); if (area(Q) < 0) Q.reverse(); for (const [x, y] of Q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const ox = x0 - g * 0.37, oy = y0 - g * 0.41, id = new Map(), Vt = [], F = [], pt = (q) => { const k = Math.round(q[0] * 1e8) + ',' + Math.round(q[1] * 1e8); let i = id.get(k); if (i === undefined) { id.set(k, (i = Vt.length)); Vt.push([q[0], q[1], 0]); } return i; };
  for (let i = 0; ox + i * g < x1; i++) { let S = cortaP(cortaP(Q, 0, ox + i * g, 1), 0, ox + (i + 1) * g, -1); if (S.length < 3) continue; let b0 = 1e9, b1 = -1e9; for (const q of S) { b0 = Math.min(b0, q[1]); b1 = Math.max(b1, q[1]); }
    for (let j = Math.max(0, Math.floor((b0 - oy) / g)); oy + j * g < b1; j++) { const c = limpaP(cortaP(cortaP(S, 1, oy + j * g, 1), 1, oy + (j + 1) * g, -1).slice()); if (c.length < 3 || area(c) < g * g * 1e-5) continue; const f = c.map(pt).filter((v, k, L) => v !== L[(k + 1) % L.length]); if (f.length > 2) F.push(f); } }
  return mesh(Vt, F);
};
const distancia = (C) => (x, y) => { let d = 1e9; for (let i = 0, n = C.length; i < n; i++) { const a = C[i], b = C[(i + 1) % n], ux = b[0] - a[0], uy = b[1] - a[1], t = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1), 0, 1), q = (x - a[0] - ux * t) ** 2 + (y - a[1] - uy * t) ** 2; if (q < d) d = q; } return Math.sqrt(d); };
/* chapa com bisel e friso. rel(x,y,dist) soma relevo próprio */
const chapa = (P, M, o = {}) => {
  const { w = 0.008, a = 0.005, e = 0.004, bisel = 0.009, alto = 0.004, aresta = 0.0055, rel, passo = 0.0035, esp = 0, friso = true } = o;
  const C = contorno(P, passo * 1.8); if (area(C) < 0) C.reverse();
  const D = distancia(C), f = enche(C, aresta), H = (x, y) => { const d = D(x, y), t = clamp(d / bisel, 0, 1); return alto * (1 - (1 - t) ** 2.2) + (rel ? rel(x, y, d) : 0); };
  let placa = leve(f.warp((v) => M(v.x, v.y, H(v.x, v.y))), o.erro ?? 0.07);
  if (esp) placa = join([placa, enche(C, Math.max(aresta * 2.6, 0.012)).flip().warp((v) => M(v.x, v.y, -esp))]);
  return { placa: lado_(placa, M).shade(42), friso: friso ? moldura(P, M, { w, a, e: esp || e, passo, ...o.f }) : null };
};
const junta = (L, k) => join(L.map((q) => q[k]).filter(Boolean));
// quadro local: origem o, eixos x, y e a normal; rx, ry = raios de curvatura (0 = reto)
const quadroM = (o, X, Y, { rx = 0, ry = 0 } = {}) => { X = vn(X); const Z = vn(vx(X, Y)); Y = vx(Z, X); return (x, y, h = 0) => { let px = x, py = y, z = 0; if (rx) { const R = rx + h * Math.sign(rx); px = R * Math.sin(x / rx); z += R * Math.cos(x / rx) - rx; } else z += h; if (ry) z -= y * y / (2 * ry); return va(o, va(va(vm(X, px), vm(Y, py)), vm(Z, z))); }; };
/* quadros sem torção ao longo de uma curva */
const trilho = (pts, n, closed) => { const C = curve(pts, closed ? { closed: true } : undefined), F = []; let X = null; for (let i = 0; i <= n; i++) { const t = i / n, p = C.at(t), T = vn(C.tangent(t)); if (!X) X = vn(vx(T, Math.abs(T[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])); X = vn(vs(X, vm(T, vd(X, T)))); F.push({ p, T, X, Y: vx(T, X), t }); } let d = 0; F.forEach((f, i) => { if (i) d += vdist(f.p, F[i - 1].p); f.d = d; }); if (closed) { const a = F[0], b = F[n], w = Math.atan2(vd(b.X, a.Y), vd(b.X, a.X)); F.forEach((f) => { const k = -w * f.t, c = Math.cos(k), s = Math.sin(k), X0 = f.X; f.X = va(vm(X0, c), vm(f.Y, s)); f.Y = vx(f.T, f.X); }); } return F; };
/* corda torcida: cada perna tem fios que torcem ao contrário */
const corda = (pts, { r = 0.02, volta = 4.6, pernas = 3, fios = 7, nu = r < 0.008 ? 9 : r < 0.015 ? 12 : 16, fechada = false, ponta = false } = {}) => {
  const c0 = curve(pts, fechada ? { closed: true } : undefined), n = Math.max(8, Math.round(c0.length / (r * (r < 0.015 ? 0.46 : 0.36)))), F = trilho(pts, n, fechada), T = F[n].d, g = fechada ? Math.round(T / (volta * r)) / T : 1 / (volta * r), g2 = fechada ? Math.round(T * fios / (volta * r * 3.2)) / T : fios / (volta * r * 3.2), L = [];
  for (let k = 0; k < pernas; k++) L.push(gridSurface(nu, fechada ? n : n, (i, j) => {
    const f = F[j % (fechada ? n : n + 1)], d = F[j].d, a = TAU * (k / pernas + d * g), R = va(vm(f.X, Math.cos(a)), vm(f.Y, Math.sin(a))), Q = vm(va(vm(f.X, -Math.sin(a)), vm(f.Y, Math.cos(a))), r * 0.5 * TAU * g), t = vn(va(f.T, Q)), B = vx(t, R), e = ponta ? Math.sqrt(clamp(Math.min(d, T - d) / (r * 1.2), 0.03, 1)) : 1;
    const b = i / nu * TAU, q = r * 0.55 * e * (1 + 0.075 * (Math.abs(Math.cos(fios / 2 * b - Math.PI * d * g2 * 1)) * 2 - 1)); return va(va(f.p, vm(R, r * 0.5 * e)), va(vm(R, Math.cos(b) * q), vm(B, Math.sin(b) * q)));
  }, { wrapU: true }));
  return join(L);
};
/* trança de três cordões */
const tranca = (pts, { r = 0.012, volta = 4.4, chato = 0.55, nu = 10 } = {}) => {
  const c0 = curve(pts), n = Math.max(12, Math.round(c0.length / (r * 0.36))), F = trilho(pts, n), L = [];
  const eixo = (j, k) => { const f = F[clamp(j, 0, n)], a = TAU * (f.d / (volta * r) + k / 3); return va(f.p, va(vm(f.X, r * 0.62 * Math.sin(a)), vm(f.Y, r * chato * 0.5 * Math.sin(2 * a)))); };
  for (let k = 0; k < 3; k++) L.push(gridSurface(nu, n, (i, j) => { const p = eixo(j, k), t = vn(vs(eixo(j + 1, k), eixo(j - 1, k))), B = vn(vx(t, F[j].Y)), O = vx(B, t), b = i / nu * TAU, e = Math.sqrt(clamp(Math.min(j, n - j) / 3, 0.05, 1)), q = r * 0.46 * e * (1 + 0.08 * Math.cos(5 * b + F[j].d / r * 2)); return va(p, va(vm(B, Math.cos(b) * q), vm(O, Math.sin(b) * q))); }, { wrapU: true, flip: true }));
  return join(L);
};
/* borla: nó, voltas de linha e franja de fios soltos. Pende de (0,0,0) para baixo */
const borla = ({ alto = 0.12, topo = 0.012, base = 0.027, fios = 34, seed = 1, no = 0.017 } = {}) => {
  const R = rng(seed), L = [], y0 = -no * 1.5;
  L.push(bola(no, 6).scale(1, 0.92, 1).move(0, -no * 0.7, 0)); // miolo do nó
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI, X = [Math.cos(a), 0, Math.sin(a)]; L.push(tube(Array.from({ length: 13 }, (_, i) => { const b = i / 12 * Math.PI, w = 1.06 * no; return [X[0] * Math.sin(b) * w * (i % 2 ? 1 : 1.02), -no * 0.7 + Math.cos(b) * w * 0.95, X[2] * Math.sin(b) * w]; }), { radius: no * 0.2, segments: 6, steps: 16 })); L.push(tube(Array.from({ length: 13 }, (_, i) => { const b = i / 12 * Math.PI, w = 1.06 * no; return [-X[0] * Math.sin(b) * w, -no * 0.7 + Math.cos(b) * w * 0.95, -X[2] * Math.sin(b) * w]; }), { radius: no * 0.2, segments: 6, steps: 16 })); }
  for (let k = 0; k < 4; k++) L.push(torus(topo * (1.12 + 0.05 * (k % 2)), topo * 0.24, { segments: 28, sides: 8 }).move(0, y0 - topo * 0.42 * k, 0));
  const y1 = y0 - topo * 0.6, H = alto + y1, raio = (t) => lerp(topo * 0.95, base, S01(-0.15, 0.7, t)) * (1 - 0.05 * S01(0.75, 1, t));
  L.push(gridSurface(48, 14, (i, j) => { const t = j / 14, a = i / 48 * TAU, q = raio(t) * 0.86 * (1 + 0.05 * Math.cos(a * 12)); return [Math.cos(a) * q, y1 - H * 0.97 * t, Math.sin(a) * q]; }, { wrapU: true }));
  for (let v = 0; v < 2; v++) for (let k = 0; k < fios; k++) { const a = (k + 0.5 * v + R.range(-0.25, 0.25)) / fios * TAU, h = H * R.range(0.93, 1.06), f = R.range(0, 6.28), b = R.range(-0.12, 0.12), rr = v ? 0.9 : 1; L.push(tube(Array.from({ length: 7 }, (_, i) => { const t = i / 6, q = raio(t) * rr * (1 + 0.05 * Math.sin(t * 5 + f)), c = a + b * t * t; return [Math.cos(c) * q, y1 - h * t, Math.sin(c) * q, base * 0.105 * (1 - 0.35 * S01(0.85, 1, t))]; }), { segments: 6, steps: 10, caps: true })); }
  return join(L);
};
/* pano rasgado: contorno roído em línguas e fiapos, com dobras e espessura */
const rasgado = (C, M, { esp = 0.0016, onda = 0.006, seed = 1, aresta = 0.006, franja = 0.009, dir = [24, 9, 30] } = {}) => {
  const P = contorno(C, 0.0035); if (area(P) < 0) P.reverse(); const N = esquadria(P, true), s = 1; let d = 0;
  const Q = P.map(([x, y], i) => { if (i) d += Math.hypot(x - P[i - 1][0], y - P[i - 1][1]); const a = noise(d * 38, seed, 0) * 0.55 + noise(d * 95, seed, 7) * 0.45, k = franja * (a + 0.9 * Math.max(0, noise(d * 60, seed, 13) - 0.35) * 3); return [x - N[i][0] * k * s, y - N[i][1] * k * s]; });
  const m = enche(Q, aresta), D = distancia(P.filter((_, i) => !(i % 4))), H = (x, y) => onda * (dobra(x * dir[0] + y * dir[1], y * dir[2], seed) - 0.3) + 0.0012 * noise(x * 170, y * 170, 3) + 0.0014 * S01(0.012, 0.002, D(x, y));
  return lado_(join([leve(m.warp((v) => M(v.x, v.y, H(v.x, v.y) + esp)), 0.25, 0.3), leve(m.flip().warp((v) => M(v.x, v.y, H(v.x, v.y) - esp)), 0.25, 0.3)]), M);
};
/* bordado em relevo tirado da referência, assentado numa superfície M(x, y, altura). lado -1 espelha */
const bordado = (mp, M, { c = [0, 0], k = 1, gira = 0, lado = 1, alto = 1, base = 0.0012, step = 2 } = {}) => {
  const f = reliefAt(RL[mp], 'tom'), g = gira * DEG, co = Math.cos(g), se = Math.sin(g);
  let m = relief(RL[mp], { at: (x, y, h) => [x, y, h], step }).mask('tom', (v) => f(v.x, v.y)).warp((v) => { const x = v.x * k * lado / 1000, y = v.y * k / 1000; return M(c[0] + x * co - y * se, c[1] + x * se + y * co, base + v.z * alto / 1000); });
  return lado_(lado < 0 ? m.flip() : m, M).shade(60);
};
// contorno inteiro a partir da metade esquerda: borda de cima e borda de baixo, as duas de fora para o meio
const inteiro = (cima, baixo) => [...cima, ...outroLado(cima).slice(1), ...outroLado(baixo.slice().reverse()), ...baixo.slice().reverse().slice(1)];
const outroLado = (P) => P.map(([x, y, c]) => [-x, y, ...(c ? [1] : [])]).reverse();
/* ---------- cabeça de oni dourada: relevo da referência, chifres, orelhas, presas e olhos soltos. Origem entre os olhos, em metros ---------- */
const p1 = (x, y, z = 0) => [(x - 512) / 4700, (420 - y) / 4700, z];
const PROF = 2.4; // versão do rosto: mude o número quando mexer nas folhas
/* rosto em centímetros: superfície de base com órbitas, focinho e boca aberta; por cima, folhas com aresta viva (sobrancelhas, malares, beiços), como metal repuxado */
const G2 = (u, v = 0) => Math.exp(-u * u - v * v), G4 = (u, v = 0) => Math.exp(-(u ** 4) - v ** 4);
const zF = (x, y) => { const a = Math.abs(x); return 4.2 * Math.sqrt(Math.max(0, 1 - (x / 7.4) ** 2 - ((y + 1.2) / 11.4) ** 2)) + 0.9 * G2(x / 0.9, (y - 0.2) / 1.6) + 2.5 * G2(x / 1.15, (y + 2.05) / 1.05) + 1.25 * G2((a - 1.35) / 0.55, (y + 2.5) / 0.6) - 2.3 * G4((a - 3.05) / 1.75, (y + 0.05 - 0.3 * (a - 3)) / 1.0) + 1.0 * G2((a - 4.3) / 1.0, (y + 2 + 0.2 * (a - 4.3)) / 0.85) + 1.6 * G4(x / 2.9, (y + 4.05) / 1.05) - 4.8 * S01(1.25, 0.8, (a / 3.15) ** 4 + ((y + 6.55) / 1.5) ** 4) + 0.8 * G4(x / 3, (y + 8.7) / 0.75) - 0.5 * G2((a - 5) / 0.8, (y - 2.6) / 1.3); };
const LARG = [[-10.1, 0.15], [-9.7, 1.7], [-8.6, 3.5], [-7, 4.7], [-5, 5.3], [-3, 5.8], [-1, 6.1], [1, 6.1], [3, 5.8], [5, 5.0], [6.3, 3.7], [7.4, 1.9], [8, 0.1]];
const noRosto = (x, y, h = 0) => [x, y, zF(x, y) + h];
// folha: segue a curva C no rosto, larga no meio e fina nas pontas, com a crista ao longo do comprimento
const folha = (C, W, e, { sobe = 0, pico = 0.45, ponta = 0.6, cheio = 1.1, nu = 8, nv = 18, M = noRosto, fim = 0 } = {}) => { const c = curve(C.map(([x, y]) => [x, y, 0])); const f = (l) => gridSurface(nu, nv, (i, j) => { const t = j / nv, q = t < pico ? t / pico / 2 : 0.5 + (t - pico) / (1 - pico) / 2, k = Math.max(fim, (4 * q * (1 - q)) ** ponta), p = c.at(t), T = vn(c.tangent(t)), u = i / nu * 2 - 1, x = p[0] - T[1] * u * W * k, y = p[1] + T[0] * u * W * k; const m = M(x, y, sobe * k + e * k * (1 - Math.abs(u) ** cheio) - 0.22); return [m[0] * l, m[1], m[2]]; }, { flip: l > 0 }); return [f(1), f(-1)]; };
const OURO = cache('oni-ouro', PROF, () => {
  const cm = (m) => m.scale(0.01), E = [], noX2 = (L) => join([...L, ...L.map(espelha)]);
  // base
  const nx = 96, ny = 132; E.push(gridSurface(nx, ny, (i, j) => { const y = lerp(-10.1, 8, j / ny), w = lerTab(LARG, y)[0], u = i / nx * 2 - 1, x = w * Math.sin(u * Math.PI / 2 * 0.999); const b = S01(0.86, 1, Math.abs(u)); return [x * (1 - 0.16 * b), y, zF(x, y) * (1 - b) - 2.4 * b]; }));
  // testa: duas pétalas de cada lado que abrem em V até os chifres
  E.push(...folha([[0.5, 1.15], [1.35, 2.9], [2.6, 4.9], [3.9, 6.6]], 1.0, 1.15, { sobe: 0.45, pico: 0.55 }), ...folha([[1.15, 1.05], [2.5, 2.35], [4.0, 3.5], [5.7, 4.5]], 0.86, 1.05, { sobe: 0.6, pico: 0.5 }), ...folha([[0.55, 0.45], [1.8, 0.85], [3.5, 1.5], [5.2, 2.35], [6.4, 3.5]], 0.62, 1.25, { sobe: 0.9, pico: 0.42, cheio: 1.5 }));
  // raiz do nariz, rugas e asa do nariz
  E.push(...folha([[0.08, 1.7], [0.1, 0.3], [0.1, -1.2]], 0.5, 0.5, { sobe: 0.25 }).slice(0, 1), ...folha([[0.25, -0.35], [0.95, -0.15], [1.5, 0.15]], 0.24, 0.42, { sobe: 0.1 }), ...folha([[0.3, -0.95], [1.05, -0.95], [1.7, -0.6]], 0.24, 0.42, { sobe: 0.1 }), ...folha([[0.6, -1.7], [1.5, -1.65], [2.1, -2.3], [1.8, -3.1], [1.0, -3.1]], 0.36, 0.5, { sobe: 0.1, ponta: 0.45 }));
  // bolsa do olho, malar, bigode que desce em volta da boca, beiços e aro do queixo
  E.push(...folha([[1.25, -0.85], [2.7, -1.2], [4.3, -0.65], [5.6, 0.7]], 0.44, 0.75, { sobe: 0.25 }), ...folha([[2.0, -2.0], [3.4, -2.55], [4.9, -1.95], [6.2, -0.3]], 0.82, 1.0, { sobe: 0.3, pico: 0.6 }), ...folha([[2.2, -3.0], [3.7, -3.6], [5.2, -3.1], [6.3, -1.9]], 0.55, 0.8, { sobe: 0.2 }));
  E.push(...folha([[0.0, -3.75], [1.5, -3.75], [3.3, -3.75], [4.75, -4.7], [5.0, -6.4], [4.45, -8.2]], 0.6, 1.0, { sobe: 0.35, pico: 0.42, ponta: 0.4, nv: 30, cheio: 1.7, fim: 0.25 }), ...folha([[-0.1, -4.8], [1.4, -4.75], [2.9, -4.85], [3.7, -5.7], [3.75, -7.0]], 0.3, 0.55, { sobe: 0.3, ponta: 0.35, nv: 24, fim: 0.3, cheio: 1.8 }), ...folha([[-0.1, -8.25], [1.5, -8.2], [3.0, -8.0], [3.8, -7.1]], 0.38, 0.7, { sobe: 0.5, ponta: 0.35, nv: 22, fim: 0.3, cheio: 1.8 }));
  E.push(...folha([[-0.05, -9.15], [0.9, -8.95], [1.8, -9.5], [3.1, -9.55], [4.7, -8.5], [5.4, -6.6], [5.7, -4.6], [6.5, -3.0]], 0.42, 0.95, { sobe: 0.35, ponta: 0.3, nv: 44, fim: 0.4, cheio: 1.9, M: (x, y, h) => [x, y, 0.6 + 0.7 * zF(x * 0.8, y * 0.92) + h] }));
  // mechas de metal que correm para trás dos lados do rosto
  for (const [y0, dy, W, u1] of [[3.4, 1.5, 0.85, 2.6], [1.5, 1.2, 0.8, 2.9], [-3.4, -0.3, 0.9, 2.9], [-5.4, -0.9, 0.85, 2.7], [-7.3, -1.4, 0.75, 2.4]]) E.push(...folha([[-1.7, y0], [-0.2, y0 + dy * 0.35], [1.2, y0 + dy * 0.8], [u1, y0 + dy * 1.5]], W, 0.85, { sobe: 0.2, pico: 0.4, M: (u, y, h) => [lerTab(LARG, clamp(y, -9.8, 7.8))[0] * (1 - 0.12 * S01(-1.5, 2.4, u)) + h, y, -u] }));
  // orelha: folha grande com o miolo fundo
  const zO = (x, y, h) => [x, y, 1.1 - 0.34 * (x - 5.4) + h], concha = (x, y, h) => zO(x, y, h - 0.5 * G2((y - 1.05 * (x - 5.4) - 0.1) / 1.1));
  const orL = [...folha([[5.2, -0.9], [6.4, 0.5], [7.7, 1.9], [9.1, 3.7]], 1.35, 0.35, { M: concha, pico: 0.38, ponta: 0.7, cheio: 3 }).slice(0, 1), ...folha([[5.0, 0.6], [6.2, 1.9], [7.6, 2.9], [9.2, 3.8]], 0.36, 0.85, { M: zO, sobe: 0.2, ponta: 0.45 }).slice(0, 1), ...folha([[5.3, -2.0], [6.9, -1.2], [8.1, 0.9], [9.2, 3.8]], 0.36, 0.85, { M: zO, sobe: 0.2, ponta: 0.45 }).slice(0, 1), ...folha([[5.6, -0.6], [6.7, 0.6], [7.9, 2.1]], 0.3, 0.6, { M: zO }).slice(0, 1)];
  // aro da crista
  const aro = tube([[-5.0, 5.7, 1.0, 0.16], [-3.9, 7.0, 1.4, 0.24], [-2.0, 7.9, 1.9, 0.27], [0, 9.2, 2.2, 0.32], [2.0, 7.9, 1.9, 0.27], [3.9, 7.0, 1.4, 0.24], [5.0, 5.7, 1.0, 0.16]], { segments: 12, steps: 60, caps: 'round' });
  const rosto = join([...E, noX2(orL), aro]);
  const C = curve([[4.5, 4.6, 0.9, 1.22], [5.9, 5.1, 1.9, 1.18], [7.1, 6.3, 2.4, 0.98], [7.8, 7.9, 2.3, 0.66], [8.1, 9.6, 1.7, 0.04]]), ch = gridSurface(26, 40, (i, j) => { const t = j / 40, a = i / 26 * TAU, p = C.at(t), T = vn(C.tangent(t)), X = vn(vx(T, [0, 0, 1])), Y = vx(X, T), r = C.radius(t) * (1 + 0.05 * Math.cos(a * 7 + t * 3) * S01(0.9, 0.2, t) + 0.05 * Math.sin(t * 46) * S01(0.5, 0.1, t)); return va(p, va(vm(X, Math.cos(a) * r), vm(Y, Math.sin(a) * r))); }, { wrapU: true, flip: true });
  const dt = (L, ach = 0.85) => tube(L, { segments: 12, steps: 16, caps: 'round', flat: ach });
  const pres = [dt([[3.5, -8.0, 2.4, 0.5], [3.75, -7.0, 3.3, 0.6], [3.75, -5.8, 3.75, 0.46], [3.45, -4.5, 3.8, 0.04]]), dt([[2.15, -4.9, 3.5, 0.42], [2.2, -5.9, 3.8, 0.36], [2.05, -7.0, 3.5, 0.04]]), dt([[1.5, -8.2, 3.1, 0.38], [1.5, -7.4, 3.5, 0.34], [1.42, -6.6, 3.4, 0.04]]), ...[0.42, 1.2].map((x) => dt([[x, -4.8, 3.7, 0.38], [x, -5.4, 3.95, 0.4], [x, -5.95, 3.8, 0.2]], 0.7)), dt([[0.45, -8.2, 3.3, 0.36], [0.45, -7.7, 3.6, 0.36], [0.45, -7.2, 3.5, 0.18]], 0.7)];
  const olho = bola(0.5, 6).scale(1.2, 0.58, 0.7).rotate(0, 0, 18).move(2.7, -0.12, zF(2.7, -0.1) + 0.36);
  // crista: leque de aço claro atrás do V da testa, com aresta no meio e gomos dos lados
  const crista = gridSurface(36, 26, (i, j) => { const u = i / 36 * 2 - 1, v = j / 26, y = lerp(1.3, 8.9 - 2.4 * Math.abs(u) ** 1.3, v), w = lerp(0.35, 4.6, v ** 0.8), x = u * w, g = Math.abs(u); return [x, y, 2.75 + 1.5 * Math.sin(v * Math.PI * 0.62) - 0.15 * x * x * 0.9 + 0.55 * Math.max(0, 1 - g / 0.16) - 0.28 * G2((g - 0.36) / 0.05) - 0.28 * G2((g - 0.68) / 0.05) - 0.9 * S01(0.9, 1, v)]; }).shade(50);
  return { rosto: cm(rosto).shade(62), chifres: cm(noX2([ch])), presas: cm(noX2(pres)), olhos: cm(noX2([olho])), crista: cm(crista) };
});
/* põe um oni dourado com a matriz dada por mover(m). nivel 0 = de perto, 1 = joelho, 2 = miniatura */
const NIVEL = [0.7, 0.4, 0.16].map((k, i) => cache('oni-ouro-nivel' + i, { PROF, k }, () => ({ rosto: join([OURO.rosto.decimate(k, { error: 0.02 }), OURO.chifres.decimate(i ? k * 1.4 : 1, { error: 0.02 })]), presas: i ? OURO.presas.decimate(k * 1.4, { error: 0.03 }) : OURO.presas, olhos: i > 1 ? OURO.olhos.decimate(0.3, { error: 0.05 }) : OURO.olhos, crista: OURO.crista.decimate(Math.min(1, k * 1.3), { error: 0.02 }) })));
const oniDourado = (nome, mover, { olhos = true, nivel = 0 } = {}) => { const q = NIVEL[nivel]; add(nome, mover(q.rosto), MT.ouro); add(nome + ' – presas', mover(q.presas), MT.marfim); add(nome + ' – crista', mover(q.crista), MT.aco); if (olhos) add(nome + ' – olhos', mover(q.olhos), MT.brasa); };
