/* ---------- ajuste da cabeça às medidas da ficha: capacete, rosto e fones foram desenhados num molde mais comprido e alto; aqui cada grupo desce e recua para o lugar medido ---------- */
const MZ = (x, z) => lerp(-0.0072 + 0.9375 * z, -0.0172 + 0.85 * z, S01(0.05, 0.1, Math.abs(x)));
const mapaC = (p) => [p[0], p[1] - 0.0165 - 0.0075 * S01(1.77, 1.86, p[1]), MZ(p[0], p[2])]; // capacete e o que vai preso nele
const mapaF = (p) => { const [x, y, z] = p, f = S01(-0.01, 0.06, z), some = S01(1.5, 1.56, y); // rosto: o queixo desce e recua, a nuca acompanha o capacete
  const dF = (0.017 * (1 - S01(1.6, 1.66, y)) + 0.0165 * S01(1.69, 1.735, y)) * some, dB = 0.0165 * S01(1.53, 1.62, y);
  return [x, y - lerp(dB, dF, f), MZ(x, z) - 0.018 * S01(1.68, 1.585, y) * S01(0, 0.11, z) * some]; };
const mapaO = (p) => [p[0], p[1], MZ(p[0], p[2])]; // óculos: altura já desenhada no lugar
// aplica o ajuste a uma peça que pode ter posição, giro e espelho próprios
const ajusta = (() => { const feito = new Map(); return (m, f, o = {}) => { const s = o.scale ?? [1, 1, 1], a = o.at ?? [0, 0, 0], k = f.name + JSON.stringify([s.map(Math.abs), a.map((x, i) => (i ? x : Math.abs(x)))]); let c = feito.get(m); if (!c) feito.set(m, (c = {})); return (c[k] ??= m.warp((v) => { const p = f([v.x * s[0] + a[0], v.y * s[1] + a[1], v.z * s[2] + a[2]]); return [(p[0] - a[0]) / s[0], (p[1] - a[1]) / s[1], (p[2] - a[2]) / s[2]]; })); }; })();
const addC = (n, m, mt, o) => add(n, ajusta(toM(m), mapaC, o), mt, o), addO = (n, m, mt, o) => add(n, ajusta(toM(m), mapaO, o), mt, o), addF = (n, m, mt, o) => add(n, ajusta(toM(m), mapaF, o), mt, o);
const toM = (m) => (m.nV === undefined ? join([m]) : m);
