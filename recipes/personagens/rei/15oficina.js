/* ---------- oficina: contornos, molduras de ouro, chapas, correntes, lâminas e mechas ---------- */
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
// fio: claro na crista do friso e escuro nas beiradas, como a linha de luz pintada na referência
const fioDe = (perfil) => { const hm = Math.max(...perfil.map((q) => q[1])); return perfil.map(([, h], j) => clamp(h < 0 ? 0.03 : (h / hm) ** 1.6 * (j < perfil.length / 2 ? 1 : 0.94), 0.03, 1)); };
const lado_ = (m, M) => (M.inv ? m.flip() : m), inversa = (f) => Object.assign(f, { inv: true });
const moldura = (P, M, { w = 0.008, a = 0.005, e = 0.003, perfil = w < 0.0048 ? FILETE : FRISO, passo = 0.0035, fechado = true, ponta = 0, fora = 0 } = {}) => {
  let C = contorno(P, passo, fechado); if (fechado && area(C) < 0) C = C.reverse();
  const N = esquadria(C, fechado), n = C.length, T = fechado ? n : n - 1, fio = fioDe(perfil), linha = (m) => m.mask('fio', (v) => fio[Math.min(fio.length - 1, Math.floor(v.i / n))]);
  return leve(lado_(linha(gridSurface(T, perfil.length - 1, (i, j) => { const [d, h] = perfil[j], f = ponta && !fechado ? Math.sqrt(clamp(Math.min(i, n - 1 - i) / ponta, 0.02, 1)) : 1, D = (d * w - (fechado ? fora * w : w / 2)) * f, H = (h < 0 ? h * e : h * a) * f; return M(C[i][0] + N[i][0] * D, C[i][1] + N[i][1] * D, H); }, { wrapU: fechado })), M), 0.05, 0.12).shade(48);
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
  const g = (o.fio ? f.mask('fio', (v) => o.fio(v.x, v.y, D(v.x, v.y))) : f).warp((v) => M(v.x, v.y, H(v.x, v.y))); let placa = o.erro === 0 ? g : leve(g, o.erro ?? 0.07);
  if (esp) placa = join([placa, enche(C, Math.max(aresta * 2.6, 0.012)).flip().warp((v) => M(v.x, v.y, -esp))]);
  return { placa: lado_(placa, M).shade(42), friso: friso ? moldura(P, M, { w, a, e: esp || e, passo, ...o.f }) : null };
};
const junta = (L, k) => join(L.map((q) => q[k]).filter(Boolean));
// quadro local: origem o, eixos x, y e a normal; rx, ry = raios de curvatura (0 = reto)
const quadroM = (o, X, Y, { rx = 0, ry = 0 } = {}) => { X = vn(X); const Z = vn(vx(X, Y)); Y = vx(Z, X); return (x, y, h = 0) => { let px = x, py = y, z = 0; if (rx) { const R = rx + h * Math.sign(rx); px = R * Math.sin(x / rx); z += R * Math.cos(x / rx) - rx; } else z += h; if (ry) z -= y * y / (2 * ry); return va(o, va(va(vm(X, px), vm(Y, py)), vm(Z, z))); }; };
/* quadros sem torção ao longo de uma curva */
const trilho = (pts, n, closed) => { const C = curve(pts, closed ? { closed: true } : undefined), F = []; let X = null; for (let i = 0; i <= n; i++) { const t = i / n, p = C.at(t), T = vn(C.tangent(t)); if (!X) X = vn(vx(T, Math.abs(T[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])); X = vn(vs(X, vm(T, vd(X, T)))); F.push({ p, T, X, Y: vx(T, X), t }); } let d = 0; F.forEach((f, i) => { if (i) d += vdist(f.p, F[i - 1].p); f.d = d; }); if (closed) { const a = F[0], b = F[n], w = Math.atan2(vd(b.X, a.Y), vd(b.X, a.X)); F.forEach((f) => { const k = -w * f.t, c = Math.cos(k), s = Math.sin(k), X0 = f.X; f.X = va(vm(X0, c), vm(f.Y, s)); f.Y = vx(f.T, f.X); }); } return F; };
const outroLado = (P) => P.map(([x, y, c]) => [-x, y, ...(c ? [1] : [])]).reverse();
const sobreA = (M, dh, inc) => (x, y, h) => M(x, y, h + dh + (inc ? inc(x, y) : 0));
const espelhoA = (P) => [P, outroLado(P)], meiaA = (P) => [...P, ...outroLado(P).slice(1)];
const distL = (L) => (x, y) => { let d = 1e9; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], ux = b[0] - a[0], uy = b[1] - a[1], t = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy), 0, 1); d = Math.min(d, Math.hypot(x - a[0] - ux * t, y - a[1] - uy * t)); } return d; };
const sup = (P) => (x, y, h = 0) => { const e = 0.003, n = vn(vx(vs(P(x + e, y), P(x - e, y)), vs(P(x, y + e), P(x, y - e)))); return va(P(x, y), vm(n, h)); };
/* uma mecha: feixe de fios redondos lado a lado, com vão fundo entre eles, larga no meio e pontuda no fim */
const mecha = (L, w, { esp = 0.36, sulcos = 4, fase = 0, nu = 14, nv = 22, raiz = 0.45, pico = 0.35 } = {}) => {
  // L: [ponto, normal de fora]
  const C = curve(L.map((q) => q[0])), N = curve(L.map((q) => q[1]));
  const kf = Math.round(nu * 0.72);
  return gridSurface(nu, nv, (i, j) => {
    const t = j / nv, a = i < kf ? Math.PI * i / kf : Math.PI * (1 + (i - kf) / (nu - kf)), p = C.at(t), T = vn(C.tangent(Math.min(t, 0.999))), n0 = N.at(t), B = vn(vx(T, n0)), O = vx(B, T);
    const f = t < pico ? lerp(raiz, 1, Math.sin(t / pico * Math.PI / 2)) : Math.max(0, 1 - ((t - pico) / (1 - pico)) ** 1.9) ** 0.9;
    const c = Math.cos(a), s = Math.sin(a), g = s > -0.25 ? 0.62 + 0.5 * Math.abs(Math.cos(sulcos * c * 1.5 + fase + 0.7 * t)) ** 0.65 : 1;
    return va(p, va(vm(B, c * w * f * 0.5), vm(O, (Math.sign(s) * Math.abs(s) ** 0.8) * w * f * esp * 0.5 * g)));
  }, { wrapU: true, flip: true, st: (i, j) => [i / nu, j / nv] });
};
/* feixe: a mecha principal e outras mais finas que saem junto e se abrem na ponta */
const feixe = (R, P, N, w, { m = 3, abre = 1, nv = 24, nu = 12, raiz = 0.35 } = {}) => {
  const C = curve(P), Q = curve(N), L = [], fs = R.range(0, 6.28), linha = (len, off, sai, sobe, tor) => Array.from({ length: 13 }, (_, i) => { const t = i / 12, u = t * len, p = C.at(u), n = vn(Q.at(u)), T = vn(C.tangent(Math.min(u, 0.999))), B = vn(vx(T, n)), c = tor * t; return [va(p, va(vm(B, off * (0.45 + 0.75 * t) + sai * S01(0.45, 1, t) ** 1.6 + 0.16 * w * Math.sin(t * 6 + fs) * S01(0, 0.4, t)), vm(n, sobe * S01(0, 0.25, t)))), vn(va(vm(n, Math.cos(c)), vm(B, Math.sin(c))))]; });
  L.push(mecha(linha(1, 0, 0, 0, R.range(-0.35, 0.35)), w * 0.86, { esp: 0.56, fase: R.range(0, 6.28), sulcos: R.int(3, 5), pico: R.range(0.28, 0.45), nu: nu + 5, nv, raiz }));
  for (let k = 1; k < m; k++) { const l = k % 2 ? 1 : -1, w2 = w * R.range(0.36, 0.62); L.push(mecha(linha(R.range(0.62, 1), l * w * R.range(0.26, 0.46), l * w * R.range(0.05, 0.6) * abre, w * R.range(-0.2, 0.16), l * R.range(0.1, 0.6)), w2, { esp: 0.66, fase: R.range(0, 6.28), sulcos: R.int(2, 4), pico: R.range(0.25, 0.5), nu: 8, nv, raiz })); }
  return L;
};
/* ---------- lâminas, tiras e gemas: os traços saem direto da folha, em px; M(x, y, altura) assenta na peça e M.k diz quantos metros vale 1 px ---------- */
const mapa = (k, f, inv = false) => Object.assign(f, { k, inv }); // inv = o y do desenho cresce para baixo
const sobe = (M, d) => mapa(M.k, (x, y, h = 0) => M(x, y, h + d), M.inv);
const emP = (P) => curve(P.map((p) => [p[0], p[1], p[2] ?? 0]));
// lâmina entre duas beiradas, da base à ponta: losango com crista na frente e atrás. 'fio' = claro na beirada e na crista
const PF_LAM = [[0, 0, 1], [0.05, 0.26, 1], [0.13, 0.32, 0.45], [0.32, 0.5, 0.12], [0.45, 0.88, 0.6], [0.5, 1, 1], [0.55, 0.88, 0.6], [0.68, 0.5, 0.12], [0.87, 0.32, 0.45], [0.95, 0.26, 1]];
const lamina = (A, B, M, { e = 0.3, tras = 0.6, n = 20, crista = 0.5, alto = 0, dorso = 0 } = {}) => {
  const a = emP(A), b = emP(B), m = PF_LAM.length, S = [...PF_LAM.map(([u, z, f]) => [u, z, f]), ...PF_LAM.map(([u, z, f]) => [1 - u, -z * tras, f * 0.6])], N = S.length;
  const g = gridSurface(N, n, (i, j) => { const t = j / n, p = a.at(t), q = b.at(t), w = Math.hypot(p[0] - q[0], p[1] - q[1]) * M.k, [u0, z] = S[i % N], u = u0 < 0.5 ? u0 * 2 * crista : 1 - (1 - u0) * 2 * (1 - crista); return M(lerp(p[0], q[0], u), lerp(p[1], q[1], u), alto + dorso * Math.sin(Math.PI * t * 0.5) + z * e * w); }, { wrapU: true });
  const ar = area([...A.map((p) => [p[0], p[1]]), ...B.map((p) => [p[0], p[1]]).reverse()]), m2 = g.mask('fio', (v) => S[v.i % N][2]).shade(38); return ar < 0 === !M.inv ? m2 : m2.flip();
};
// tira que segue uma linha: cada ponto é [x, y, largura]. perfil: 'duplo' (dois fios e calha), 'gume' (crista no meio), 'cana' (meia-cana)
const PF_T = {
  duplo: [[0, -1, 0], [0, 0.42, 0.7], [0.07, 0.9, 1], [0.17, 1, 1], [0.27, 0.7, 0.5], [0.4, 0.44, 0.18], [0.5, 0.4, 0.14], [0.6, 0.44, 0.18], [0.73, 0.7, 0.5], [0.83, 1, 1], [0.93, 0.9, 1], [1, 0.42, 0.7], [1, -1, 0]],
  gume: [[0, -1, 0], [0, 0.22, 0.8], [0.06, 0.4, 0.9], [0.26, 0.6, 0.34], [0.46, 0.96, 0.8], [0.5, 1, 1], [0.54, 0.96, 0.8], [0.74, 0.6, 0.34], [0.94, 0.4, 0.9], [1, 0.22, 0.8], [1, -1, 0]],
  cana: [[0, -1, 0], [0, 0.1, 0.4], [0.08, 0.52, 0.6], [0.24, 0.86, 0.85], [0.5, 1, 1], [0.76, 0.86, 0.85], [0.92, 0.52, 0.6], [1, 0.1, 0.4], [1, -1, 0]],
};
const tira = (P, M, { a = 0.42, perfil = 'duplo', fundo = 0.0035, alto = 0, passo = 1.6, fechada = false, arco = 0, mitra = null } = {}) => {
  // mitra: x do eixo onde duas tiras se encontram em V; a tira passa do eixo e é aparada nele
  let lm = 0; if (mitra !== null) { const n = P.length - 1, i = Math.abs(P[0][0] - mitra) < Math.abs(P[n][0] - mitra) ? 0 : n, a = P[i], b = P[i ? n - 1 : 1], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, e = [a[0] + (a[0] - b[0]) / l * a[2], a[1] + (a[1] - b[1]) / l * a[2], a[2]]; lm = Math.sign(P[i ? 0 : n][0] - mitra); P = i ? [...P, e] : [e, ...P]; }
  const C = fechada ? curve(P.map((p) => [p[0], p[1], p[2] ?? 0]), { closed: true }) : emP(P), F = PF_T[perfil], L = C.length, n = Math.max(6, Math.min(140, Math.round(L / passo))), m = F.length;
  const g = gridSurface(n, m - 1, (i, j) => { const t = i / n, p = C.at(fechada ? t % 1 : t), T = C.tangent(clamp(t, 0.0005, 0.9995)), l = Math.hypot(T[0], T[1]) || 1, w = Math.max(p[2], L * 0.002), [u, z] = F[j]; const o = (u - 0.5) * w, X = p[0] - T[1] / l * o; return M(lm ? (lm > 0 ? Math.max(X, mitra) : Math.min(X, mitra)) : X, p[1] + T[0] / l * o, alto + arco * Math.sin(Math.PI * t) + (z < 0 ? -fundo : z * a * w * M.k)); }, { wrapU: fechada });
  const cols = fechada ? n : n + 1; return lado_(g.mask('fio', (v) => F[Math.min(m - 1, Math.floor(v.i / cols))][2]), M).shade(42);
};
/* gema lapidada: contorno com quinas, mesa menor em cima e facetas planas; 'face' = número da faceta, para a pintura */
const gema = (P, M, { alto = 0.3, mesa = 0.46, cinta = 0.35, c = null, fundo = 0.002 } = {}) => {
  const n = P.length, x0 = Math.min(...P.map((p) => p[0])), x1 = Math.max(...P.map((p) => p[0])), C = c ?? P.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]), H = alto * (x1 - x0) * M.k, Vt = [], F = [];
  const poe = (T) => { const i = Vt.length; Vt.push(...T); F.push(T.map((_, k) => i + k)); };
  const fora = P.map((p) => M(p[0], p[1], H * cinta)), base = P.map((p) => M(p[0], p[1], -fundo)), dentro = P.map((p) => M(C[0] + (p[0] - C[0]) * mesa, C[1] + (p[1] - C[1]) * mesa, H)), topo = M(C[0], C[1], H * 1.06);
  for (let i = 0; i < n; i++) { const k = (i + 1) % n, mm = [(P[i][0] + P[k][0]) / 2, (P[i][1] + P[k][1]) / 2], mf = M(mm[0], mm[1], H * cinta); poe([base[i], base[k], fora[k], mf, fora[i]]); poe([fora[i], mf, dentro[i]]); poe([mf, dentro[k], dentro[i]]); poe([mf, fora[k], dentro[k]]); poe([dentro[i], dentro[k], topo]); }
  const g = mesh(Vt, F), inv = area(P.map((p) => [p[0], p[1]])) * (M.inv ? -1 : 1) * (M.gira ?? 1) < 0; return (inv ? g.flip() : g).shade(2);
};
/* chifre de quatro quinas que nasce aberto na chapa e afina: eixo por P; ext = quanto a base se abre para cada lado [direção, metros]; quinas vivas e faces côncavas */
const chifre = (P, ext, { n = 18, abre = 2.1, estrela = 0.46, sub = 4 } = {}) => {
  const c = curve(P), m = ext.length, N = m * sub * 2;
  return gridSurface(N, n, (i, j) => { const t = j / n, u = (i % N) / N * m, k = Math.floor(u), f = u - k, a = ext[k], b = ext[(k + 1) % m], q = Math.abs(f - 0.5) * 2, A = vm(a[0], a[1]), B = vm(b[0], b[1]); const v = vmx(A, B, f), r = ((1 - t) ** abre * 0.62 + (1 - t) ** 1.1 * 0.38) * lerp(estrela * 1.6, 1, q ** 1.5), y = (a[2] ?? 0) * (1 - f) + (b[2] ?? 0) * f; return va(va(c.at(t), vm(v, r)), [0, y * (1 - t) ** 3, 0]); }, { wrapU: true })
    .mask('fio', (v) => { const f = ((v.i % N) / N * m) % 1, q = Math.abs(f - 0.5) * 2; return q > 0.97 ? 1 : 0.12 + 0.3 * q; }).shade(38);
};
/* escamas de peixe: devolve [altura 0..1, beirada 0..1] num campo de células de lado 1; v cresce para a raiz e cada fileira cobre a de baixo */
const escama = (u, v) => { const r = Math.floor(v), f = (k) => { const q = u + (((k % 2) + 2) % 2) * 0.5; return q - Math.floor(q) - 0.5; }, x = f(r), y = v - r, d = y < 0.5 ? Math.hypot(x, 0.5 - y) * 2 : Math.abs(x) * 2; if (d < 1) return [1 - y * 0.42 + 0.12 * (1 - (2 * x) ** 2), S01(0.74, 0.95, d) * S01(1, 0.6, y)]; const x2 = f(r - 1); return [0.5 - y * 0.42 + 0.12 * (1 - (2 * x2) ** 2), 0]; };
// espinho curto: base b (na chapa), rumo d, comprimento, meia largura da base e quanto a ponta entorta para 'curva'
const espinho = (b, d, len, w, curva = [0, 0, 0], o = {}) => { const D = vn(d), X = vn(vx(Math.abs(D[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], D)), Z = vx(D, X), P = [0, 0.3, 0.65, 1].map((t) => va(va(b, vm(D, len * t)), vm(curva, t * t))); return chifre(P, [[X, w], [Z, w * 1.15], [vm(X, -1), w], [vm(Z, -1), w * 1.15]], { n: 10, abre: 1.35, sub: 3, ...o }); };
/* corrente: elos ovais alternados, deitados ao longo da linha; r = meia largura do elo */
const corrente = (pts, { r = 0.0052, fio = 0.0017, passo = 1.28, gira = 34, up = null } = {}) => { const C = curve(pts), n = Math.max(3, Math.round(C.length / (r * passo))), F = trilho(pts, n), L = [], el = torus(1, fio / r, { segments: 12, sides: 6 }); // elo no plano xz
  for (let i = 0; i <= n; i++) { const f = F[i], N = up ? vn(up(f.p, f.T)) : f.Y, Y0 = vn(vs(N, vm(f.T, vd(N, f.T)))), X0 = vx(Y0, f.T), g = (i % 2 ? gira : -gira) * DEG, Y = va(vm(Y0, Math.cos(g)), vm(X0, Math.sin(g))), X = vx(Y, f.T); L.push(el.warp((v) => va(f.p, va(va(vm(X, v.x * r * 0.86), vm(Y, v.y * r)), vm(f.T, v.z * r * 1.16))))); }
  return join(L).mask('fio', () => 0.75).shade(60); };
/* corda de três pernas, para os cordões e tranças de ouro */
const cordao = (pts, { r = 0.004, volta = 4.4, pernas = 3, nu = 7 } = {}) => { const C = curve(pts), n = Math.max(8, Math.round(C.length / (r * 0.62))), F = trilho(pts, n), L = []; for (let k = 0; k < pernas; k++) L.push(gridSurface(nu, n, (i, j) => { const f = F[j], a = TAU * (k / pernas + f.d / (volta * r)), R = va(vm(f.X, Math.cos(a)), vm(f.Y, Math.sin(a))), Q = vm(va(vm(f.X, -Math.sin(a)), vm(f.Y, Math.cos(a))), Math.PI / volta), t = vn(va(f.T, Q)), B = vx(t, R), b = i / nu * TAU, e = Math.sqrt(clamp(Math.min(j, n - j) / 3, 0.06, 1)), q = r * 0.56 * e; return va(va(f.p, vm(R, r * 0.5 * e)), va(vm(R, Math.cos(b) * q), vm(B, Math.sin(b) * q))); }, { wrapU: true })); return join(L).mask('fio', () => 0.7).shade(60); };
