/* ---------- cinto: quatro voltas de corda grossa, fivela de oni com argola, cordões, medalhões e borlas ---------- */
const potencia = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);
// cada volta sobe ou desce do meio para os lados (lado) e passa por fora da vizinha (fora) onde as duas se cruzam
const voltaCinto = ({ y, lado = 0, tras = 0, W, F, B, r = 0.0235, fase = 0, fora = 0, mexe = 0.003 }) => corda(Array.from({ length: 36 }, (_, i) => { const a = i / 36 * TAU, c = Math.cos(a), s = Math.sin(a), zc = (F + B) / 2, D = (F - B) / 2, k = 1 + fora * (Math.sin(2 * a) ** 2) + 0.012 * Math.sin(a * 3 + fase), q = S01(0, 1, s * s); return [W * k * potencia(s, 2.35), y + lado * q - tras * S01(0.2, -1, c) + mexe * Math.sin(a * 4 + fase * 3) * Math.abs(s), zc + D * k * potencia(c, 2.35)]; }), { r, fechada: true, volta: 4.1, nu: 18, fios: 8 });
const cordasCinto = cache('oni-cinto', () => join([
  voltaCinto({ y: 1.396, lado: -0.006, tras: 0.006, W: 0.186, F: 0.236, B: -0.18, fase: 0.2, mexe: 0.004 }), voltaCinto({ y: 1.353, lado: -0.002, tras: 0.006, W: 0.19, F: 0.24, B: -0.183, fase: 1.7, mexe: 0.004 }),
  voltaCinto({ y: 1.325, lado: -0.018, tras: 0.008, W: 0.204, F: 0.236, B: -0.19, r: 0.025, fase: 0.9, fora: 0.05, mexe: 0.005 }), voltaCinto({ y: 1.283, lado: -0.018, tras: 0.004, W: 0.212, F: 0.238, B: -0.194, r: 0.025, fase: 2.6, mexe: 0.005 }),
]));
/* medalhão com os três redemoinhos, nas duas faces */
const medalhao = (R, gordo = 0.0042) => { const f = relief(RL.tomoe, { at: (x, y, h) => [x * R * 0.985, y * R * 0.985, h * R * 0.075 + gordo * 0.35], step: 2 }).shade(70); const g = leve(f, 0.05, 0.3); return join([g, g.rotate(0, 180, 0), torus(R * 0.985, R * 0.105, { segments: 40, sides: 10 }).rotate(90, 0, 0), torus(R * 0.8, R * 0.035, { segments: 40, sides: 8 }).rotate(90, 0, 0).move(0, 0, gordo * 0.75), torus(R * 0.8, R * 0.035, { segments: 40, sides: 8 }).rotate(90, 0, 0).move(0, 0, -gordo * 0.75)]); };
/* presilha de ouro: argola em cima, barra canelada e anel embaixo */
const presilha = (L_ = 0.03, r = 0.0052) => join([torus(r * 1.15, r * 0.36, { segments: 24, sides: 8 }).rotate(90, 0, 0).move(0, -r, 0), lathe([[0.0004, -r * 2], [r * 0.85, -r * 2.05], [r * 1.05, -r * 2.5], [r * 0.7, -r * 3], [r * 0.72, -L_ + r * 2.1], [r * 1.05, -L_ + r * 1.7], [r * 1.05, -L_ + r * 1.1], [r * 0.7, -L_ + r * 0.6], [0.0004, -L_ + r * 0.5]], { segments: 20 }), torus(r * 1.0, r * 0.34, { segments: 24, sides: 8 }).move(0, -L_ + r * 0.1, 0)]);
const FIV = { at: [0, 1.351, 0.247], k: 0.95, gira: -4 }, naFivela = (m) => m.scale(FIV.k).rotate(FIV.gira, 0, 0).move(...FIV.at);
const pendentes = cache('oni-pendentes', FIV, () => {
  const c = [], o = [];
  // cordões em V por baixo da fivela e laço central
  c.push(corda([[-0.07, 1.303, 0.243], [-0.045, 1.279, 0.262], [-0.012, 1.252, 0.274], [0.004, 1.246, 0.276]], { r: 0.0072, ponta: true }), corda([[0.07, 1.303, 0.243], [0.045, 1.279, 0.262], [0.012, 1.252, 0.274], [-0.004, 1.246, 0.277]], { r: 0.0072, ponta: true }));
  // borlas dos lados
  for (const [l, y1] of [[-1, 0.996], [1, 1.042]]) {
    const x = l * (l > 0 ? 0.088 : 0.076), p = (dx, y, z) => [x + dx * l, y, z];
    c.push(tranca([p(-0.012, 1.326, 0.246), p(-0.006, 1.3, 0.264), p(0, 1.27, 0.271), p(0, 1.246, 0.271)], { r: 0.0108 }), corda([p(-0.014, 1.268, 0.266), p(0.005, 1.258, 0.283), p(0.014, 1.268, 0.268), p(0, 1.281, 0.258)], { r: 0.0058, fechada: true, volta: 4 }));
    o.push(presilha(0.034, 0.0058).move(x, 1.249, 0.271), medalhao(0.0235).rotate(0, l * 6, 0).move(x, 1.189, 0.271), presilha(0.012, 0.0035).move(x, 1.166, 0.271));
    c.push(borla({ alto: 1.158 - y1, topo: 0.0118, base: 0.0275, no: 0.0128, seed: 3 + l, fios: 32 }).move(x, 1.158, 0.271));
  }
  // cordão do meio: trança grossa em laço, nó redondo, borla grande
  o.push(presilha(0.03, 0.0055).move(0, 1.262, 0.279));
  c.push(tranca([[-0.004, 1.236, 0.277], [-0.016, 1.212, 0.281], [-0.013, 1.183, 0.283], [0.0, 1.16, 0.282]], { r: 0.0125 }), tranca([[0.004, 1.236, 0.276], [0.017, 1.21, 0.277], [0.013, 1.182, 0.279], [0.0, 1.16, 0.281]], { r: 0.0125 }));
  o.push(torus(0.0155, 0.0036, { segments: 30, sides: 10 }).scale(1, 1, 0.9).move(0, 1.16, 0.28), bola(0.0052).move(0, 1.16, 0.3));
  c.push(borla({ alto: 0.236, topo: 0.021, base: 0.0505, no: 0.0265, seed: 9, fios: 46 }).move(0, 1.152, 0.281));
  // segunda queda: faixa trançada, fivelinha de ouro e a borla de baixo
  c.push(tranca([[-0.008, 0.945, 0.268], [-0.008, 0.88, 0.262], [-0.007, 0.812, 0.26]], { r: 0.0195, chato: 0.4 }), tranca([[0.012, 0.945, 0.266], [0.012, 0.88, 0.26], [0.011, 0.812, 0.258]], { r: 0.0195, chato: 0.4 }), borla({ alto: 0.172, topo: 0.0195, base: 0.0475, no: 0.021, seed: 12, fios: 42 }).move(0.002, 0.82, 0.259));
  o.push(torus(0.0225, 0.004, { segments: 34, sides: 10 }).move(0.002, 0.8, 0.259), torus(0.0225, 0.004, { segments: 34, sides: 10 }).move(0.002, 0.822, 0.259), medalhao(0.0125, 0.003).move(0.002, 0.811, 0.284), bola(0.0048).move(-0.021, 0.811, 0.272), bola(0.0048).move(0.025, 0.811, 0.272));
  return { corda: join(c), ouro: join(o) };
});
/* moldura em oitavo de círculo atrás do oni e argola na boca */
const OCT = [p1(292, 838), p1(200, 862), p1(24, 642), p1(32, 326)].map(([x, y]) => [x, y]), planoZ = (z0) => (x, y, h) => [x, y, z0 + h];
const fivela = cache('oni-fivela', PROF, () => {
  const arco = moldura([...OCT, [p1(100, 262)[0], p1(100, 262)[1]]], planoZ(0.002), { w: 0.0088, a: 0.0066, e: 0.006, fechado: false }), arg = torus(0.0275, 0.0063, { segments: 64, sides: 18 }).rotate(90 - 10, 0, 0).move(0, p1(0, 836)[1], 0.0335);
  const fundo = chapa([...OCT, p1(100, 262), p1(260, 150), p1(764, 150), p1(924, 262), ...OCT.slice().reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, y]).reverse(), planoZ(-0.004), { friso: false, bisel: 0.01, alto: 0.004, esp: 0.008, rel: (x, y) => 0.0012 * noise(x * 80, y * 80, 1) }).placa;
  // chifres vermelhos enrolados que saem por trás
  const chf = tube([[...p1(300, 150), -0.004, 0.011], [...p1(215, 60), 0.002, 0.0125], [...p1(105, 18), 0.006, 0.0105], [...p1(20, 70), 0.01, 0.0075], [...p1(12, 140), 0.012, 0.0045], [...p1(50, 176), 0.012, 0.0006]], { segments: 18, steps: 40, caps: 'round', flat: 0.7 });
  return { ouro: join([arco, espelha(arco), arg]), fundo, chifres: join([chf, espelha(chf)]) };
});
function cinto() {
  add('Cordas do cinto', cordasCinto, MT.corda);
  oniDourado('Oni da fivela', naFivela); add('Fivela', naFivela(fivela.ouro), MT.ouro); add('Fundo da fivela', naFivela(fivela.fundo), MT.ferro); add('Chifres vermelhos da fivela', naFivela(fivela.chifres), MT.laca);
  add('Cordões e borlas', pendentes.corda, MT.corda); add('Medalhões e presilhas', pendentes.ouro, MT.ouro);
  oniDourado('Oni das costas do cinto', (m) => m.scale(0.52).rotate(4, 180, 0).move(0, 1.336, -0.207), { nivel: 2 });
}
