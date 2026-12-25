/* ---------- calota rígida (cotoveleira e joelheira): domo liso com friso e aba, em anéis que seguem o contorno ---------- */
// forma: contorno 2D em volta da origem; perfil [q, z] do centro (q = 0) à borda (q = 1)
const calota = (forma, perfil, o = {}) => { const nt = o.nt ?? 96, L = pontilha(forma.outer, 0.0008), acc = [0]; for (let i = 1; i <= L.length; i++) acc.push(acc[i - 1] + Math.hypot(L[i % L.length][0] - L[i - 1][0], L[i % L.length][1] - L[i - 1][1]));
  const T = acc.at(-1), P = []; let k = 0; for (let i = 0; i < nt; i++) { const s = i / nt * T; while (acc[k + 1] < s) k++; const t = (s - acc[k]) / (acc[k + 1] - acc[k] || 1), a = L[k], b = L[(k + 1) % L.length]; P.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); }
  const sg = P.reduce((s, p, i) => { const q = P[(i + 1) % nt]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0, pr = curve(perfil.map(([q, z]) => [q, z, 0]), { kind: 'smooth' }).points(o.nr ?? 34);
  return gridSurface(nt, pr.length - 1, (i, j) => { const p = P[i % nt], q = Math.max(pr[j][0], 0); return [p[0] * q, p[1] * q, pr[j][1]]; }, { wrapU: true, flip: sg, weldPoles: true }); };
