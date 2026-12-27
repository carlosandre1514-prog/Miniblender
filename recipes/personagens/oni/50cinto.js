/* ---------- cinto: quatro voltas de corda grossa, fivela de oni com argola, cordões, medalhões e borlas ---------- */
const potencia = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);
// quatro voltas mais finas que se cruzam e deixam vãos pretos. Y = altura do meio da corda em cada ângulo (0 = frente, 90 = lado, 180 = costas), lida nos três quadros
const voltaCinto = ({ Y, W, F, B, r = 0.0168, fase = 0, mexe = 0.004 }) => { const AY = [0, 32, 55, 90, 132, 180], T = Y.map((y, i) => [AY[i], y]), k = 1 / 2.35; return corda(Array.from({ length: 48 }, (_, i) => { const a = i / 48 * TAU, c = Math.cos(a), s = Math.sin(a), g = Math.abs(Math.atan2(s, c)) / DEG, zc = (F + B) / 2, D = (F - B) / 2, q = 1 + 0.014 * Math.sin(a * 3 + fase) + 0.01 * Math.sin(a * 5 + fase * 2); return [W * q * potencia(s, 2.35), lerTab(T, g)[0] + mexe * Math.sin(a * 3 + fase * 3) * Math.abs(s) + 0.5 * mexe * Math.sin(a * 7 + fase), zc + D * q * potencia(c, 2.35)]; }), { r, fechada: true, volta: 4.0, nu: 16, fios: 8 }); };
const cordasCinto = cache('oni-cinto', () => join([
  voltaCinto({ Y: [1.386, 1.392, 1.386, 1.377, 1.352, 1.376], W: 0.176, F: 0.222, B: -0.084, r: 0.0172, fase: 0.2 }),
  voltaCinto({ Y: [1.353, 1.357, 1.352, 1.343, 1.324, 1.318], W: 0.18, F: 0.226, B: -0.078, r: 0.0165, fase: 1.7 }),
  voltaCinto({ Y: [1.327, 1.325, 1.312, 1.3, 1.292, 1.293], W: 0.2, F: 0.225, B: -0.086, r: 0.0178, fase: 0.9, mexe: 0.005 }),
  voltaCinto({ Y: [1.294, 1.29, 1.275, 1.264, 1.262, 1.268], W: 0.206, F: 0.222, B: -0.083, r: 0.0172, fase: 2.6, mexe: 0.005 }),
]));
/* medalhão com os três redemoinhos, nas duas faces */
const medalhao = (R, gordo = 0.0042) => { const f = relief(RL.tomoe, { at: (x, y, h) => [x * R * 0.985, y * R * 0.985, h * R * 0.075 + gordo * 0.35], step: 2 }).shade(70); const g = leve(f, 0.05, 0.3); return join([g, g.rotate(0, 180, 0), torus(R * 0.985, R * 0.105, { segments: 40, sides: 10 }).rotate(90, 0, 0), torus(R * 0.8, R * 0.035, { segments: 40, sides: 8 }).rotate(90, 0, 0).move(0, 0, gordo * 0.75), torus(R * 0.8, R * 0.035, { segments: 40, sides: 8 }).rotate(90, 0, 0).move(0, 0, -gordo * 0.75)]); };
const FIV = { at: [0, 1.357, 0.243], k: [0.77, 0.67, 0.8], gira: -4 }, naFivela = (m) => m.scale(FIV.k).rotate(FIV.gira, 0, 0).move(...FIV.at);
/* casulo: pescoço comprido da borla, bordado em losangos, com volta de corda nas duas pontas. Centro na origem */
const casulo = (h, r, { n = 7, giro = 2, bojo = 0.35 } = {}) => { const pf = (t) => r * (0.72 + bojo * Math.sin(Math.PI * clamp(t, 0, 1)) ** 0.8), fio = (v) => Math.abs(Math.cos(v / 2)) ** 14; return join([gridSurface(n * 8, 36, (i, j) => { const t = j / 36, a = i / (n * 8) * TAU, q = pf(t) * (1 + 0.1 * Math.max(fio(n * a + giro * t * TAU), fio(n * a - giro * t * TAU))) * S01(-0.02, 0.05, t) ** 0.3; return [Math.cos(a) * q, h * (0.5 - t), Math.sin(a) * q]; }, { wrapU: true }), ...[0.5, -0.5].map((k) => torus(r * 0.76, r * 0.2, { segments: 28, sides: 8 }).move(0, h * k, 0))]); };
/* nó de turbante: um fio só que dá voltas trançadas em roda */
const noTurco = (Rn, r, fio, p = 3, q = 4) => tube(Array.from({ length: 96 }, (_, i) => { const s = i / 96, a = TAU * p * s, f = TAU * q * s, k = Rn + r * Math.cos(f); return [k * Math.cos(a), r * 1.35 * Math.sin(f), k * Math.sin(a)]; }), { radius: fio, closed: true, segments: 9, steps: 260 });
const pendentes = cache('oni-pendentes', FIV, () => {
  const c = [], o = [];
  // cordões em V por baixo da fivela
  c.push(corda([[-0.07, 1.303, 0.243], [-0.045, 1.286, 0.262], [-0.012, 1.262, 0.274], [0.004, 1.256, 0.276]], { r: 0.0068, ponta: true }), corda([[0.07, 1.303, 0.243], [0.045, 1.286, 0.262], [0.012, 1.262, 0.274], [-0.004, 1.256, 0.277]], { r: 0.0068, ponta: true }));
  // borlas dos lados: laço, continha, casulo bordado, volta de corda e franja
  for (const [l, x, y0, y1, y2, base] of [[-1, -0.074, 1.207, 1.144, 0.99, 0.029], [1, 0.094, 1.232, 1.174, 1.044, 0.0325]]) {
    const p = (dx, y, z) => [x + dx * l, y, z], yc = y0 + 0.018;
    c.push(tranca([p(-0.012, 1.334, 0.243), p(-0.006, 1.31, 0.262), p(0, 1.285, 0.27), p(0, yc + 0.012, 0.271)], { r: 0.0106 }));
    for (const k of [1, -1]) c.push(corda([p(0, yc + 0.02, 0.276), p(0.011 * k, yc + 0.03, 0.281), p(0.019 * k, yc + 0.014, 0.28), p(0.012 * k, yc - 0.004, 0.279), p(0, yc + 0.014, 0.282)], { r: 0.0044, ponta: true }));
    o.push(bola(0.0066).move(x, yc, 0.272), torus(0.0058, 0.0019, { segments: 22, sides: 8 }).move(x, yc - 0.0075, 0.272));
    c.push(casulo(y0 - y1, 0.0134).move(x, (y0 + y1) / 2, 0.271), torus(0.0145, 0.0042, { segments: 28, sides: 8 }).move(x, y1 - 0.004, 0.271), borla({ alto: y1 + 0.008 - y2, topo: 0.0148, base, no: 0.0095, seed: 3 + l, fios: 32 }).move(x, y1 + 0.008, 0.271));
  }
  // cordão do meio: pingente de ouro, faixas cruzadas em X, vaso bordado com chama de ouro, nó de turbante, gola e franja
  o.push(lathe([[0.0004, 0.021], [0.0048, 0.013], [0.0088, 0.003], [0.0064, -0.007], [0.0004, -0.021]], { segments: 6 }).shade(20).move(0, 1.25, 0.284), torus(0.0052, 0.0018, { segments: 22, sides: 8 }).rotate(90, 0, 0).move(0, 1.275, 0.284));
  c.push(casulo(0.054, 0.0145, { n: 5, bojo: 0.12 }).move(0, 1.206, 0.279));
  for (const l of [1, -1]) for (const d of [0.0042, -0.0042]) c.push(tube(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return [Math.cos(a) * 0.0165, 1.205 + d * 1.5 + l * 0.0165 * Math.cos(a), 0.279 + Math.sin(a) * 0.0165]; }), { radius: 0.0044, closed: true, segments: 8, steps: 48 }));
  c.push(casulo(0.05, 0.0238, { n: 9 }).move(0, 1.156, 0.28)); const zv = 0.28 + 0.0262;
  o.push(chapa([[0.001, 0.015], [0.0036, 0.006, 1], [0.0014, 0.0005], [0.0066, -0.0035, 1], [0.0044, -0.011, 1], [0, -0.0135], [-0.0056, -0.009, 1], [-0.0058, -0.001, 1], [-0.0022, 0.0035]].reverse(), (x, y, h) => [x, y + 1.151, zv - 12 * x * x + h], { friso: false, bisel: 0.003, alto: 0.0036, aresta: 0.0018, esp: 0.003, passo: 0.0015 }).placa);
  c.push(noTurco(0.0165, 0.0096, 0.0068).move(0, 1.109, 0.281)); for (const [y, r] of [[1.0835, 0.0315], [1.0735, 0.0335], [1.0635, 0.033]]) c.push(torus(r, 0.0056, { segments: 40, sides: 9 }).move(0, y, 0.281));
  o.push(medalhao(0.0115, 0.003).move(0, 1.0735, 0.281 + 0.0395));
  c.push(borla({ alto: 0.146, topo: 0.0345, base: 0.0525, no: 0.012, seed: 9, fios: 50 }).move(0, 1.064, 0.281));
  // segunda queda: faixa trançada, fivelinha de ouro e a borla de baixo
  c.push(tranca([[-0.008, 0.945, 0.268], [-0.008, 0.88, 0.262], [-0.007, 0.812, 0.26]], { r: 0.0195, chato: 0.4 }), tranca([[0.012, 0.945, 0.266], [0.012, 0.88, 0.26], [0.011, 0.812, 0.258]], { r: 0.0195, chato: 0.4 }), borla({ alto: 0.172, topo: 0.0195, base: 0.0475, no: 0.021, seed: 12, fios: 42 }).move(0.002, 0.82, 0.259));
  o.push(torus(0.0225, 0.004, { segments: 34, sides: 10 }).move(0.002, 0.8, 0.259), torus(0.0225, 0.004, { segments: 34, sides: 10 }).move(0.002, 0.822, 0.259), medalhao(0.0125, 0.003).move(0.002, 0.811, 0.284), bola(0.0048).move(-0.021, 0.811, 0.272), bola(0.0048).move(0.025, 0.811, 0.272));
  return { corda: join(c), ouro: join(o) };
});
/* moldura em escudo atrás do oni, com a argola na boca */
const ESCF = [[-0.045, -0.088], [-0.063, -0.076, 1], [-0.072, -0.047, 1], [-0.1, -0.017, 1], [-0.108, 0.022, 1], [-0.09, 0.053, 1], [-0.052, 0.05]], planoZ = (z0) => (x, y, h) => [x, y, z0 + h];
const fivela = cache('oni-fivela', { PROF, ESCF }, () => {
  const arco = moldura(ESCF, planoZ(0.004), { w: 0.0108, a: 0.0078, e: 0.006, fechado: false }), dentro = moldura([[-0.056, -0.06], [-0.063, -0.038, 1], [-0.088, -0.012, 1], [-0.094, 0.02, 1], [-0.08, 0.04, 1], [-0.066, 0.036]], planoZ(0.002), { w: 0.0052, a: 0.0044, perfil: BISEL, fechado: false, ponta: 5 });
  const arg = torus(0.0325, 0.0066, { segments: 64, sides: 18 }).scale(1, 1, 0.92).rotate(90 - 14, 0, 0).move(0, -0.0905, 0.046);
  const fundo = chapa([...ESCF, ...outroLado(ESCF)].map(([x, y, c]) => [x, y, ...(c ? [1] : [])]).reverse(), planoZ(-0.004), { friso: false, bisel: 0.01, alto: 0.004, esp: 0.008, rel: (x, y) => 0.0012 * noise(x * 80, y * 80, 1) }).placa;
  return { ouro: join([arco, espelha(arco), dentro, espelha(dentro), arg]), fundo };
});
/* fecho das costas: losango claro, duas divisas em V, sorriso embaixo e garras dos lados (centímetros, no plano; + z para fora) */
const fechoCostas = cache('oni-fecho-costas', PROF, () => {
  const dm = (x, y, h = 0) => [x, y, 1.6 - 0.075 * x * x - 0.05 * y * y + h], F = (C, W, e, o = {}) => folha(C, W, e, { M: dm, ...o }), L = [];
  L.push(...F([[-0.05, 3.4], [1.5, 1.9], [2.9, 0.7]], 0.3, 0.6, { ponta: 0.35, fim: 0.3 }), ...F([[-0.1, -1.75], [1.4, -1.1], [2.9, 0.0]], 0.42, 0.95, { ponta: 0.4, sobe: 0.4, pico: 0.35 }), ...F([[-0.1, -3.4], [0.9, -2.7], [2.2, -1.3]], 0.36, 0.8, { ponta: 0.4, sobe: 0.2, pico: 0.35 }), ...F([[0.15, -1.9], [0.75, -2.3], [0.9, -3.0]], 0.3, 0.6, { sobe: 0.2 }), ...F([[-0.1, -5.3], [1.8, -5.1], [3.2, -4.1], [3.6, -2.7]], 0.36, 0.75, { ponta: 0.35, fim: 0.3, nv: 26 }), ...F([[3.0, -1.4], [3.9, -0.2], [4.8, 1.2]], 0.42, 0.7, { sobe: 0.1 }), ...F([[3.2, -2.9], [4.7, -2.2], [5.3, -0.4], [4.9, 1.4]], 0.34, 0.7, { ponta: 0.35, nv: 24 }));
  const nx = 28, ny = 28, base = gridSurface(nx, ny, (i, j) => { const y = lerp(-5, 3, j / ny), w = lerTab([[-5, 0.6], [-4.2, 2.8], [-2, 3.4], [0, 3.1], [1.4, 1.9], [3, 0.1]], y)[0], u = i / nx * 2 - 1, k = S01(0.85, 1, Math.abs(u)); return [u * w, y, dm(u * w, y)[2] * (1 - k) - 0.35 - k]; });
  const bol = bola(0.42).move(0, -5.0, 1.0), los = chisel([[0, 1.5], [0.68, 0.15], [0, -1.35], [-0.68, 0.15]], { rise: 0.75, wall: 0.25, lip: 0.05, back: 'flat' }).move(0, 0.1, 1.55);
  return { ouro: join([...L, base, bol]).scale(0.01).shade(60), claro: los.scale(0.01) };
});
function cinto() {
  add('Cordas do cinto', cordasCinto, MT.corda);
  oniDourado('Oni da fivela', naFivela, { olhos: false }); add('Fivela', naFivela(fivela.ouro), MT.ouro); add('Fundo da fivela', naFivela(fivela.fundo), MT.ferro);
  add('Cordões e borlas', pendentes.corda, MT.corda); add('Pingentes e continhas', pendentes.ouro, MT.ouro);
for (const [n, m, mt] of [['Fecho das costas', fechoCostas.ouro, MT.ouro], ['Losango do fecho', fechoCostas.claro, MT.marfim]]) add(n, m.rotate(4, 180, 0).move(0, 1.32, -0.112), mt);
}
