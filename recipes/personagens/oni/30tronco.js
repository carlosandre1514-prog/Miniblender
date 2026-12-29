/* ---------- tronco: quimono por baixo da armadura, pescoço e colar de contas ---------- */
// altura: meia largura, frente e costas do tronco vestido
const TRONCO = [[1.2, 0.152, 0.16, -0.058], [1.28, 0.146, 0.174, -0.06], [1.36, 0.14, 0.186, -0.064], [1.408, 0.145, 0.194, -0.07], [1.446, 0.152, 0.198, -0.077], [1.48, 0.158, 0.201, -0.084], [1.514, 0.165, 0.205, -0.092], [1.545, 0.173, 0.21, -0.099], [1.58, 0.181, 0.212, -0.105], [1.62, 0.19, 0.201, -0.113], [1.665, 0.196, 0.17, -0.119], [1.7, 0.189, 0.137, -0.118], [1.74, 0.16, 0.105, -0.106], [1.78, 0.108, 0.08, -0.088], [1.82, 0.08, 0.07, -0.068]];
const dobra = (x, y, z = 0) => { const n = noise(x, y, z); return (1 - Math.abs(n)) ** 3; };
const noTronco = (a, y, h = 0) => { const [w, f, b] = lerTab(TRONCO, y), n = 2.5, zc = (f + b) / 2 - 0.01, c = Math.cos(a), s = Math.sin(a), g = (v) => Math.sign(v) * Math.abs(v) ** (2 / n), dz = c > 0 ? f - zc : zc - b, p = [w * g(s), y, zc + dz * g(c)], q = vn([Math.sign(s) * Math.abs(s) ** (2 - 2 / n) / w, 0, Math.sign(c) * Math.abs(c) ** (2 - 2 / n) / dz]); return va(p, vm(q, h)); };
const quimono = cache('oni-quimono', TRONCO, () => gridSurface(168, 84, (i, j) => { const a = i / 168 * TAU, y = 1.21 + 0.6 * j / 84, tras = S01(0.2, -0.6, Math.cos(a)); const f = 0.007 * dobra(Math.sin(a) * 2.6 + y * 5, y * 7 - Math.abs(a - Math.PI) * 0.8, Math.cos(a) * 2) + tras * 0.008 * dobra(a * 3.2 + (y - 1.5) * 6, y * 3.2, 4) - 0.004; return noTronco(a, y, f * S01(1.79, 1.72, y)); }, { wrapU: true }));
/* colar: contas grandes de madeira laqueada, da frente do peito, por cima dos ombros, até as costas */
const COLAR = [[0, 1.706, 0.222], [0.0705, 1.722, 0.186], [0.1155, 1.754, 0.137], [0.13, 1.793, 0.081], [0.134, 1.81, 0.022], [0.122, 1.815, -0.036], [0.092, 1.812, -0.085], [0.048, 1.808, -0.115], [0.014, 1.806, -0.122]];
const contas = cache('oni-contas', COLAR, () => {
  const c = curve([...COLAR, ...COLAR.slice(1).reverse().map(([x, y, z]) => [-x, y, z])], { closed: true }), T = c.length, n = Math.round(T / 0.0675), L = [], um = lathe([[0.0035, -0.0335], [0.006, -0.0322], [0.0165, -0.0292], [0.0262, -0.021], [0.0325, -0.0085], [0.0338, 0], [0.0325, 0.0085], [0.0262, 0.021], [0.0165, 0.0292], [0.006, 0.0322], [0.0035, 0.0335]], { segments: 40, smooth: 4 });
  for (let i = 0; i < n; i++) { const t = i / n; L.push(um.align(vn(c.tangent(t)), c.at(t))); }
  return { L: join(L), fio: tube(Array.from({ length: 60 }, (_, i) => c.at(i / 60)), { radius: 0.0032, closed: true, segments: 8, steps: 120 }) };
});
const pescoco = cache('oni-pescoco', CORPO, () => PELE.clip((v) => Math.min(v.y - 1.68, 1.815 - v.y - 1.4 * Math.max(0, v.z), 0.052 - v.z, 0.11 - Math.abs(v.x))));
function tronco() {
  add('Pescoço', pescoco, MT.couro); add('Quimono', quimono, MT.pano); armadura();
  add('Colar de contas', contas.L, MT.conta); add('Fio do colar', contas.fio, MT.corda);
}
