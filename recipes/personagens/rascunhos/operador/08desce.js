/* ---------- altura final: a ficha foi desenhada em perspectiva (câmera a 0,95 m do chão e a 4,67 m dele), e o que fica mais perto dela parece mais alto do que é.
   Corpo, farda e equipamento são montados num molde e descem por esta curva ao entrar na cena; a cabeça e a gola já nascem no lugar (addFixa) ---------- */
const queda = (y) => { const t = Math.max(0, y - 0.95); return 0.0205 * Math.tanh(t / 0.36) + 0.006 * t; };
const sobeY = (y) => { let a = y; for (let i = 0; i < 14; i++) a = y + queda(a); return a; }, baixa = (p) => [p[0], p[1] - queda(p[1]), p[2]];
const toM = (m) => (m.nV === undefined ? join([m]) : m), cruas = new Map();
let addFixa = add;
// malha ainda no molde, para quem se apoia nela; peça fixa volta para o molde
const malhaCrua = (n) => cruas.get(n) ?? get(n).mesh.warp((v) => [v.x, sobeY(v.y), v.z]);
// desce a peça: o apoio desce inteiro e a malha só o que falta; peças espelhadas continuam dividindo a mesma malha
const desce = (() => { const feito = new Map(); return (m, o = {}) => {
  const s = o.scale ?? [1, 1, 1], a = o.at ?? [0, 0, 0], r = (o.rotate ?? [0, 0, 0]).map((g) => g * DEG), [sx, sy, sz] = r.map(Math.sin), [cx, cy, cz] = r.map(Math.cos), w = [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx];
  const f = w.map((x, i) => x * s[i]), g = w.map((x, i) => x / s[i]), d0 = queda(a[1]), k = [a[1], ...f, ...g].map((x) => Math.round(x * 1e6)).join(), o2 = o.at ? { ...o, at: [a[0], a[1] - d0, a[2]] } : o;
  let c = feito.get(m); if (!c) feito.set(m, (c = {})); if (c[k]) return { m: c[k], o: o2 };
  const falta = (x, y, z) => queda(a[1] + f[0] * x + f[1] * y + f[2] * z) - d0; let mexe = false; for (let i = 0; i < m.nV && !mexe; i++) mexe = Math.abs(falta(m.P[3 * i], m.P[3 * i + 1], m.P[3 * i + 2])) > 1e-6;
  c[k] = mexe ? m.warp((v) => { const q = falta(v.x, v.y, v.z); return [v.x - q * g[0], v.y - q * g[1], v.z - q * g[2]]; }) : m; return { m: c[k], o: o2 }; }; })();
add = (n, m, mt, o) => { const c = toM(m), q = desce(c, o); cruas.set(n, c); return addFixa(n, q.m, mt, q.o); };
