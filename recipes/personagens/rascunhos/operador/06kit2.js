// faixa que segue uma curva no espaço: x = comprido, y = largura, z = para fora
function trilho(pts, nrm, o = {}) {
  const fechada = o.fechada, Q = fechada ? [...pts, pts[0]] : pts, W = fechada ? [...nrm, nrm[0]] : nrm, acc = [0]; for (let i = 1; i < Q.length; i++) acc.push(acc[i - 1] + vdist(Q[i], Q[i - 1]));
  const L = acc.at(-1), n = o.n ?? 160, P = [], N = []; let k = 0;
  for (let i = 0; i <= n; i++) { const s = i / n * L; while (k < Q.length - 2 && acc[k + 1] < s) k++; const t = clamp((s - acc[k]) / (acc[k + 1] - acc[k] || 1), 0, 1); P.push(vmx(Q[k], Q[k + 1], t)); N.push(vn(vmx(W[k], W[k + 1], t))); }
  for (let it = 0; it < (o.alisa ?? 3); it++) for (const A of [P, N]) { const c = A.map((q) => [...q]); for (let i = fechada ? 0 : 1; i < (fechada ? n + 1 : n); i++) { const a = c[fechada ? (i - 1 + n) % n : i - 1], b = c[fechada ? (i + 1) % n : i + 1]; A[i] = va(vm(c[i], 0.5), vm(va(a, b), 0.25)); } }
  const T = P.map((_, i) => vn(vs(P[fechada ? (i + 1) % n : Math.min(n, i + 1)], P[fechada ? (i - 1 + n) % n : Math.max(0, i - 1)]))), Z = N.map((q, i) => vn(vs(q, vm(T[i], vd(q, T[i])))));
  const em = (u) => { let f = u / L * n; if (fechada) f = ((f % n) + n) % n; const e = f < 0 ? f : f > n ? f - n : 0; f = clamp(f, 0, n - 1e-6); const i = Math.floor(f), t = f - i; return { p: va(vmx(P[i], P[i + 1], t), vm(T[i], e * L / n)), t: vn(vmx(T[i], T[i + 1], t)), z: vn(vmx(Z[i], Z[i + 1], t)) }; };
  return { L, em, p: (u, y, off = 0) => { const q = em(u), w = vx(q.z, q.t); return va(va(q.p, vm(w, y)), vm(q.z, off)); }, veste(m, off = 0) { return m.warp((v) => this.p(v.x, v.y, v.z + off)); },
    base(u, y = 0, off = 0) { const q = em(u), z = vn(q.z), w = vn(vx(z, q.t)), t = vx(w, z), p = this.p(u, y, off); return [...t, 0, ...w, 0, ...z, 0, ...p, 1]; } };
}
// superfície em volta de um membro inclinado: y sobe de B para A
function membro(malha, A, B, filtro, y0, y1, o = {}) {
  const up = vn(vs(A, B)), x = vn(vx(up, [0, 0, 1])), z = vx(x, up), Q = new Float32Array(malha.nV * 3);
  for (let i = 0; i < malha.nV; i++) { const d = [malha.P[3 * i] - B[0], malha.P[3 * i + 1] - B[1], malha.P[3 * i + 2] - B[2]]; Q[3 * i] = vd(d, x); Q[3 * i + 1] = vd(d, up); Q[3 * i + 2] = vd(d, z); }
  const S = enrolar({ P: Q, nV: malha.nV }, filtro, y0, y1, o), sai = (q) => va(B, va(va(vm(x, q[0]), vm(up, q[1])), vm(z, q[2]))), gira = (q) => va(va(vm(x, q[0]), vm(up, q[1])), vm(z, q[2]));
  const entra = (q) => { const d = vs(q, B); return [vd(d, x), vd(d, up), vd(d, z)]; };
  return { volta: S.volta, alt: vdist(A, B), p: (u, y, off = 0) => sai(S.p(u, y, off)), polar: (q) => S.polar(entra(q)), radial: (u, y, d) => sai(S.radial(u, y, d)), veste: (m, off = 0) => m.warp((v) => sai(S.p(v.x, v.y, v.z + off))),
    base: (u, y, off = 0, o2) => { const M = S.base(u, y, off, o2), a = gira([M[0], M[1], M[2]]), b = gira([M[4], M[5], M[6]]), c = gira([M[8], M[9], M[10]]), p = sai([M[12], M[13], M[14]]); return [...a, 0, ...b, 0, ...c, 0, ...p, 1]; } };
}
// pano que cede debaixo de cintas e placas: area(u, y) de 0 a 1, alvo = altura do pano ali; deixa marcada a sombra do aperto
const cede = (m, S, filtro, area, alvo = 0.0008) => m.warp((v) => { const c = [v.x, v.y, v.z]; if (!filtro(v)) return c; const q = S.polar(c); if (Math.abs(q[2]) > 0.07) return c; const k = area(q[0], q[1]); return k > 0.001 ? S.radial(q[0], q[1], lerp(q[2], typeof alvo === 'function' ? alvo(q[0], q[1]) : alvo, k)) : c; });
const naFaixa = (y, y0, larg, borda = 0.011) => S01(larg / 2 + borda, larg / 2 + 0.001, Math.abs(y - y0));
const noU = (u, u0, V) => { const d = (((u - u0) % V) + V * 1.5) % V - V / 2; return d; };
const deslocado = (M, dx, dy, dz, rz = 0) => { const c = Math.cos(rz * DEG), s = Math.sin(rz * DEG), X = M.slice(0, 3), Y2 = M.slice(4, 7), Z = M.slice(8, 11), p = va(va(va(M.slice(12, 15), vm(X, dx)), vm(Y2, dy)), vm(Z, dz)); return [...va(vm(X, c), vm(Y2, s)), 0, ...va(vm(X, -s), vm(Y2, c)), 0, ...Z, 0, ...p, 1]; };
// cinta costurada em volta de um bolso (frente e lados)
const cinta = (w, d, y, larg, o = {}) => { const e = o.esp ?? 0.0018, r = o.r ?? 0.008, f = o.folga ?? 0.0004, W = w + 2 * f, D = d + f; return extrudeShape(rect(W + 2 * e, D + e, r + e).move(0, -(D + e) / 2).subtract(rect(W, D + 0.02, r).move(0, -(D + 0.02) / 2 + 0.02)), larg, { axis: 'y', bevel: 0.0005, bevelSegments: 1 }).move(0, y, 0).mask('fu', (v) => (Math.abs(v.nx) > 0.7 ? v.z + 0.019 : v.x)).mask('fv', (v) => v.y - y).group('fita'); };
const vertical = (y0, y1, w, x, z, esp = 0.0018) => plana(rect(w, y1 - y0, 0.0008).move(x, (y0 + y1) / 2), esp, { vert: true, b: 0.0006, bs: 1 }).move(0, 0, z).group('fita');
// tampa de bolso: teto e frente, com cantos de baixo redondos
const tampa = (w, hh, d, cai, o = {}) => { const e = 0.0034, r = o.r ?? 0.012, D = d + 0.0025, T = hh / 2 + 0.001, W = w + 0.007, pf = shape(smooth2([[-0.001, T], [D - r, T + 0.0015], [D - r * 0.3, T - r * 0.3], [D, T - r], [D + (o.abre ?? 0.002), T - cai], [D + (o.abre ?? 0.002) + e, T - cai], [D + e, T - r + 0.001], [D - r * 0.3 + e * 0.75, T - r * 0.3 + e * 0.75], [D - r + 0.002, T + e], [-0.001, T + e]], 3, true));
  const lados = extrudeShape(rect(W, cai + 0.03, 0.013).move(0, T + 0.03 / 2 - cai / 2), d * 3 + 0.05, { bevel: 0 });
  return extrudeShape(pf, W, { bevel: 0.0012, bevelSegments: 2 }).rotate(0, -90, 0).intersect(lados).shade(38).group('*'); };
const matsBolso = (o = {}) => ({ '*': cordura(o.c), fita: fita(o.f), plast: plastico(), metal: metalEsc(), vivo: mat('fabric', { color: '#2c2d31', color2: '#2c2d31', size: 0.0009 }) });
const botao = (r = 0.0062) => join([lathe([[0, 0.0032], [r * 0.55, 0.003], [r * 0.9, 0.0018], [r, 0]], { segments: 28 }), torus(r * 0.62, 0.0007, { segments: 28, sides: 8 }).move(0, 0.0026, 0)]).rotate(90, 0, 0);
// bolso com tampa e fecho
function bolsoTampa(w, hh, d, o = {}) {
  const c = o.cai ?? hh * 0.4, P = [bolso(w, hh, d, { seed: o.seed, r: o.r ?? 0.007, bojo: o.bojo ?? 0.1 }).group('*'), tampa(w, hh, d, c, { r: Math.min(0.012, d * 0.35) })];
  for (const y of o.cintas ?? []) P.push(cinta(w, d, y, 0.024, { r: 0.007 }));
  const zc = d + 0.0095, T = hh / 2;
  if (o.fecho !== 'velcro') { const lw = o.lw ?? 0.02, yb = T - c + (o.fecho === 'botao' ? 0.012 : 0.002); P.push(vertical(yb - (o.rabo ?? 0.03), T - 0.012, lw, 0, zc - 0.0012));
    if (o.fecho === 'botao') P.push(botao().move(0, yb, zc + 0.001).group('metal')); else P.push(fivela(lw, { L: lw * 1.7 }).rotate(0, 0, 90).scale(1, 1, 0.75).move(0, yb - 0.004, zc + 0.0004).group('plast')); }
  P.push(debrum(w - 0.004, hh - 0.004, d * 0.97, 0.0014, 0.008).group('vivo'));
  return join(P);
}
// contorno em pontos próximos e o debrum (viés) que acompanha a borda de um painel
const pontilha = (pts, passo = 0.006) => { const r = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / passo)); for (let k = 0; k < n; k++) r.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); } return r; };
const vivo = (forma, z, r = 0.0026) => tube(pontilha(forma.outer).map(([x, y]) => [x, y, z]), { radius: r, segments: 8, closed: true });
// curva suave por poucos pontos, em muitos pontos próximos (com normais interpoladas)
const curvaN = (pts, n = 48) => curve(pts, { kind: 'smooth' }).points(n);
const entre = (nrm, n = 48) => Array.from({ length: n }, (_, i) => { const f = i / (n - 1) * (nrm.length - 1), k = Math.min(nrm.length - 2, Math.floor(f)); return vn(vmx(nrm[k], nrm[k + 1], f - k)); });
