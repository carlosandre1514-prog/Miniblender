/* Operador de operações especiais: corpo, farda, colete, capacete e equipamento. Metros, frente em +Z, esquerda dele em +X. */
const { add: va, sub: vs, mul: vm, norm: vn, cross: vx, dot: vd, mix: vmx, dist: vdist } = V;
// tecidos sem o brilho azulado de fábrica
{ const m0 = mat; mat = (id, p) => { const m = m0(id, p); return ['fabric', 'knit', 'velvet', 'canvas'].includes(id) ? m.phys({ sheen: 0.13, sheenColor: '#7c7d82' }) : m; }; }
// junta os nomes do que cada função cria, para prender no osso certo
let COLETA = null; { const a0 = add; add = (...q) => { const p = a0(...q); COLETA?.push(q[0]); return p; }; }
const juntar = (f) => { const l = (COLETA = []); f(); COLETA = null; return l; };
const S01 = smoothstep, bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
// direções dos ossos dadas para o lado esquerdo e espelhadas no direito
const dosLados = (o) => Object.fromEntries(Object.entries(o).flatMap(([k, d]) => [[k + '_L', d], [k + '_R', [-d[0], d[1], d[2]]]]));
const ops = {
  gender: 'male', age: 33, height: 1.82, muscle: 0.88, weight: 0.56, proportions: 0.7, race: { caucasian: 0.55, african: 0.45 },
  // braços mais curtos e ombros caídos para trás, como na referência
  shape: { 'measure-lowerarm-length': -1.0, 'measure-upperarm-length': -0.55, 'hand-scale': -0.25 },
  // braços soltos, canelas inclinadas para trás, sola plana no chão e mão em "C", com o polegar afastado dos dedos
  pose: { dir: dosLados({ upperarm: [0.3, -0.952, -0.06], forearm: [0.31, -0.905, 0.29], hand: [0.27, -0.945, 0.17], thigh: [0.105, -0.99, 0.016], shin: [0.118, -0.979, -0.171],
    index: [-0.17, -0.98, 0.05], index2: [-0.6, -0.79, -0.09], index3: [-0.77, -0.62, -0.14], middle: [-0.2, -0.98, -0.01], middle2: [-0.7, -0.69, -0.14], middle3: [-0.82, -0.52, -0.2],
    ring: [-0.2, -0.975, -0.07], ring2: [-0.72, -0.66, -0.17], ring3: [-0.85, -0.47, -0.2], pinky: [-0.2, -0.965, -0.16], pinky2: [-0.69, -0.68, -0.2], pinky3: [-0.83, -0.5, -0.22],
    thumb: [-0.8, -0.5, 0.25], thumb2: [-0.44, -0.89, 0.08], thumb3: [-0.1, -0.99, 0.03] }), twist: { forearm_L: 12, forearm_R: 12, hand_L: 18, hand_R: 18 }, rot: { clavicle_L: [0, 11, -7], clavicle_R: [0, -11, 7], foot_L: [-8.059, 9.908, -1.929], foot_R: [-8.059, -9.908, 1.929] } },
};
const h = cache('operador-corpo', ops, () => human({ ...ops, suit: false, subdiv: 1 }));
const casca = cache('operador-casca', ops, () => human({ ...ops, suit: true, subdiv: 0 }).skin);
const R = h.rest, J = h.joints, F = h.frames;
const eixo = (P, a, b, c, t) => (t < 1 ? vmx(P[a], P[b], Math.max(0, t)) : vmx(P[b], P[c], Math.min(1.2, t - 1)));
// camada costurada por cima: contorno exato na curva (sem serrilha), degrau arredondado. dist(v) > 0 dentro
const relevo = (m, dist, alt, larg, nome) => { let r = m; for (const k of [0, 0.45, 1]) r = r.region((v) => dist(v) - larg * k, nome); return r.displace((v) => { const t = clamp(dist(v) / larg, 0, 1); return alt * Math.sin(t * PI / 2) ** 0.8; }); };
const poligono = (pts, k = 5) => (k ? shape(smooth2(pts, k, true)) : shape(pts));
/* dobras facetadas, como pano grosso amassado: linhas de controle [u, v, altura] (mm) ligadas por planos, com a quina arredondada em "suave" mm.
   volta = perímetro quando u dá a volta na peça. Devolve (u, v) → altura em mm */
function facetas(linhas, { volta = 0, malha = 7, passo = 0.7, suave = 1.5 } = {}) {
  const Q = [], ja = new Set(), md = (u) => (volta ? ((u % volta) + volta) % volta : u), poe = (u, v, d) => { const k = Math.round(md(u) * 1.2) + ',' + Math.round(v * 1.2); if (ja.has(k)) return; ja.add(k); const j = Q.length; Q.push([md(u) + 0.02 * Math.sin(j * 7.3), v + 0.02 * Math.cos(j * 5.1), d]); };
  for (const l of linhas) { let c = 0; for (let i = 1; i < l.length; i++) c += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); if (l.length < 3 || l.reta) for (let i = 0; i < l.length; i++) { const a = l[i], b = l[i + 1], n = b ? Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / malha)) : 1; for (let k = 0; k < n; k++) poe(...(b ? vmx(a, b, k / n) : a)); } else for (const q of curve(l, { kind: 'smooth' }).points(Math.max(3, Math.round(c / malha)))) poe(...q); }
  const P = volta ? [-1, 0, 1].flatMap((k) => Q.map((p) => [p[0] + k * volta, p[1], p[2]])).filter((p) => p[0] > -0.35 * volta && p[0] < 1.35 * volta) : Q, n = P.length, L = [Infinity, Infinity, -Infinity, -Infinity]; for (const p of P) { L[0] = Math.min(L[0], p[0]); L[1] = Math.min(L[1], p[1]); L[2] = Math.max(L[2], p[0]); L[3] = Math.max(L[3], p[1]); }
  const D = 30 * Math.max(L[2] - L[0], L[3] - L[1]), mx = (L[0] + L[2]) / 2, my = (L[1] + L[3]) / 2, V2 = [...P, [mx - D, my - D], [mx + 3, my + D], [mx + D, my - D]];
  const circ = (a, b, c) => { const [ax, ay] = V2[a], bx = V2[b][0] - ax, by = V2[b][1] - ay, cx = V2[c][0] - ax, cy = V2[c][1] - ay, d = 2 * (bx * cy - by * cx) || 1e-12, x = (cy * (bx * bx + by * by) - by * (cx * cx + cy * cy)) / d, y = (bx * (cx * cx + cy * cy) - cx * (bx * bx + by * by)) / d; return [a, b, c, ax + x, ay + y, x * x + y * y]; };
  let ab = [circ(n, n + 1, n + 2)]; const fe = []; for (const i of [...P.keys()].sort((a, b) => P[a][0] - P[b][0])) { const [x, y] = P[i], e = new Map(); ab = ab.filter((t) => { const dx = x - t[3], dy = y - t[4]; if (dx > 0 && dx * dx > t[5]) { fe.push(t); return false; } if (dx * dx + dy * dy >= t[5]) return true; for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const k = a < b ? a * 1e6 + b : b * 1e6 + a; e.set(k, e.has(k) ? null : [a, b]); } return false; }); for (const q of e.values()) if (q) ab.push(circ(q[0], q[1], i)); }
  const u0 = volta ? 0 : L[0], nx = Math.ceil((volta || L[2] - L[0]) / passo) + (volta ? 0 : 1), px = volta ? volta / nx : passo, ny = Math.ceil((L[3] - L[1]) / passo) + 1; let G = new Float32Array(nx * ny);
  for (const t of [...fe, ...ab]) { if (t[0] >= n || t[1] >= n || t[2] >= n) continue; const [a, b, c] = [P[t[0]], P[t[1]], P[t[2]]], d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(a[0], b[0], c[0]) - u0) / px)), i1 = Math.min(nx - 1, Math.floor((Math.max(a[0], b[0], c[0]) - u0) / px)), j0 = Math.max(0, Math.ceil((Math.min(a[1], b[1], c[1]) - L[1]) / passo)), j1 = Math.min(ny - 1, Math.floor((Math.max(a[1], b[1], c[1]) - L[1]) / passo));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = u0 + i * px - c[0], y = L[1] + j * passo - c[1], w0 = ((b[1] - c[1]) * x + (c[0] - b[0]) * y) / d, w1 = ((c[1] - a[1]) * x + (a[0] - c[0]) * y) / d, w2 = 1 - w0 - w1; if (w0 > -1e-6 && w1 > -1e-6 && w2 > -1e-6) G[j * nx + i] = w0 * a[2] + w1 * b[2] + w2 * c[2]; } }
  const r = Math.max(1, Math.round(suave / passo)); for (let it = 0; it < 2; it++) for (const eixoU of [true, false]) { const H = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let t = 0; for (let k = -r; k <= r; k++) t += eixoU ? G[j * nx + (volta ? (i + k + nx) % nx : clamp(i + k, 0, nx - 1))] : G[clamp(j + k, 0, ny - 1) * nx + i]; H[j * nx + i] = t / (2 * r + 1); } G = H; }
  return (u, v) => { const x = volta ? md(u) / px : clamp((u - u0) / px, 0, nx - 1.001), y = clamp((v - L[1]) / passo, 0, ny - 1.001), i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, i1 = volta ? (i + 1) % nx : i + 1, q = (a, b) => G[b * nx + a % nx]; return lerp(lerp(q(i, j), q(i1, j), f), lerp(q(i, j + 1), q(i1, j + 1), f), g); };
}
// vincos finos: crista (d > 0) ou risco (d < 0) estreito ao longo de cada linha, em mm, afinando nas pontas
function fios(linhas, { volta = 0, passo = 0.7, larg = 1.5, forca = 0.2, base = 0.6, teto = 2.2, risco = 0.8, ponta = 9 } = {}) {
  const md = (u) => (volta ? ((u % volta) + volta) % volta : u), T = linhas.filter((l) => l.length > 1).map((l) => { let c = 0; for (let i = 1; i < l.length; i++) c += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return l.length < 3 || l.reta ? Array.from({ length: l.length - 1 }, (_, i) => { const n = Math.max(2, Math.round(Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]) / 0.6)); return Array.from({ length: n }, (_, k) => vmx(l[i], l[i + 1], k / n)); }).flat() : curve(l, { kind: 'smooth' }).points(Math.max(4, Math.round(c / 0.6))); });
  const L = [Infinity, Infinity, -Infinity, -Infinity]; for (const l of T) for (const p of l) { L[0] = Math.min(L[0], p[0]); L[1] = Math.min(L[1], p[1]); L[2] = Math.max(L[2], p[0]); L[3] = Math.max(L[3], p[1]); } const mg = larg * 4, u0 = volta ? 0 : L[0] - mg, v0 = L[1] - mg, nx = Math.ceil((volta || L[2] - L[0] + 2 * mg) / passo), px = volta ? volta / nx : passo, ny = Math.ceil((L[3] - L[1] + 2 * mg) / passo) + 1, A = new Float32Array(nx * ny), B = new Float32Array(nx * ny), r = Math.ceil(larg * 3.2 / passo);
  for (const l of T) l.forEach((p, k) => { if (Math.abs(p[2]) < 0.6) return; const w = Math.min(1, (k + 0.5) * 0.6 / ponta, (l.length - k - 0.5) * 0.6 / ponta), h = w * Math.min(teto, base + forca * Math.abs(p[2])) * (p[2] > 0 ? 1 : risco), M = p[2] > 0 ? A : B, x = (md(p[0]) - u0) / px, y = (p[1] - v0) / passo, i0 = Math.round(x), j0 = Math.round(y);
    for (let j = Math.max(0, j0 - r); j <= Math.min(ny - 1, j0 + r); j++) for (let i = i0 - r; i <= i0 + r; i++) { if (!volta && (i < 0 || i >= nx)) continue; const d = Math.hypot((i - x) * px, (j - y) * passo) / larg, q = j * nx + (((i % nx) + nx) % nx), z = h * (0.62 * Math.exp(-d * d) + 0.38 / (1 + d * d * 0.8)); if (z > M[q]) M[q] = z; } });
  return (u, v) => { const x = volta ? md(u) / px : (u - u0) / px, y = (v - v0) / passo, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j; if (j < 0 || j >= ny - 1 || (!volta && (i < 0 || i >= nx - 1))) return 0; const q = (a, b) => { const k = b * nx + (volta ? a % nx : a); return A[k] - B[k]; }; return lerp(lerp(q(i, j), q(i + 1, j), f), lerp(q(i, j + 1), q(i + 1, j + 1), f), g); };
}
// dobras de pano: planos facetados suaves (força k) com cristas e riscos finos por cima; anéis = linhas de altura fixa, sem vinco
const dobrasDe = (linhas, aneis, o = {}) => { const F = facetas([...linhas, ...aneis], o), G = fios(linhas, { volta: o.volta, ...o.fio }), k = o.k ?? 0.6; return (u, v) => F(u, v) * k + G(u, v); };
// prega: crista de altura a e, ao lado (w > 0 acima da linha, w < 0 abaixo), o vale de profundidade b
const prega = (P, a, b, w) => { const n = P.length, k = (i) => Math.min(1, (0.35 + Math.min(i, n - 1 - i)) / 1.1), N = P.map((_, i) => { const p = P[Math.max(0, i - 1)], q = P[Math.min(n - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), s = dx < 0 ? -1 : 1; return [-dy / l * s, dx / l * s]; }); return [P.map(([u, v], i) => [u, v, a * k(i)]), P.map(([u, v], i) => [u + N[i][0] * w, v + N[i][1] * w, -b * k(i)])]; };
const emGraus = (k, L) => L.map((l) => l.map(([g, v, d]) => [g * k, v, d]));
