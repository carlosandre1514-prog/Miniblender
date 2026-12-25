/* ---------- bolsos da frente e carregadores ---------- */
const portaCarreg = cache('operador-porta', 5, () => { const w = 0.074, hh = 0.128, d = 0.034;
  const casco = bolso(w, hh, d, { r: 0.0065, seed: 2, bojo: 0.05, amassa: 1.3 }).subtract(box(w - 0.007, 0.06, d - 0.0075, { round: 0.004 }).move(0, hh / 2 - 0.018, d / 2)).shade(40).group('*');
  const P = [casco, cinta(w, d, 0.0315, 0.0245, { r: 0.0065 }), cinta(w, d, -0.021, 0.0245, { r: 0.0065 }), cinta(w, d, hh / 2 - 0.004, 0.0085, { r: 0.0065, esp: 0.0014 }).group('vivo')];
  const z = d + 0.0022; P.push(vertical(-0.012, hh / 2 + 0.004, 0.019, 0, z), vertical(-hh / 2 + 0.004, -0.03, 0.019, 0, z));
  for (const s of [-1, 1]) P.push(vertical(-0.0335, 0.044, 0.0022, s * 0.0185, z + 0.0002, 0.0008).group('vivo'));
  // lingueta com fecho no alto
  P.push(extrudeShape(rect(0.021, 0.021, 0.002).subtract(rect(0.012, 0.0045, 0.001).move(0, -0.0045)), 0.0044, { bevel: 0.0011 }).move(0, hh / 2 - 0.004, z + 0.0032).group('plast'), extrudeShape(rect(0.0155, 0.0225, 0.004), 0.0022, { bevel: 0.0007 }).move(0, hh / 2 - 0.0225, z + 0.0026).group('plast'));
  P.push(plana(shape(smooth2([[-0.011, 0], [0.011, 0], [0.0095, 0.03], [0.007, 0.036], [-0.007, 0.036], [-0.0095, 0.03]], 3, true)), 0.002, { b: 0.0006 }).warp((v) => [v.x, v.y, v.z - 0.018 * S01(0.008, 0.036, v.y)]).move(0, hh / 2 + 0.003, z).group('fita'));
  P.push(debrum(w - 0.003, hh - 0.003, d * 0.98, 0.0015, 0.0075).group('vivo'));
  return join(P); });
const carreg = cache('operador-carregador', 4, () => { // carregador de polímero 5,56, de boca para baixo no bolso
  const curva = (y) => 0.006 * ((y - 0.02) / 0.1) ** 2 * (y > 0.02 ? 1 : 0), W = 0.0295, n = 16, A = [], B = []; for (let i = 0; i <= n; i++) { const y = lerp(-0.055, 0.092, i / n); A.push([W + curva(y), y]); B.push([-W + curva(y), y]); }
  const corpo = extrudeShape(shape([...A, ...B.reverse()]), 0.0225, { bevel: 0.0028, bevelSegments: 3, smooth: 50 }), P = [corpo], z = 0.0112;
  const nerv = (x, w, y0, y1) => { const a = [], b = []; for (let i = 0; i <= 10; i++) { const y = lerp(y0, y1, i / 10); a.push([x + w / 2 + curva(y), y]); b.push([x - w / 2 + curva(y), y]); } return extrudeShape(shape([...a, ...b.reverse()]), 0.0245, { bevel: 0.0008 }); };
  P.push(nerv(-0.002, 0.0052, -0.05, 0.083), nerv(-0.0265, 0.0035, -0.05, 0.083), nerv(0.0265, 0.0035, -0.05, 0.083));
  for (let k = 0; k < 5; k++) for (const x of [-0.0145, 0.0125]) P.push(extrudeShape(rect(0.017, 0.0024, 0.0006), 0.0238, { bevel: 0.0005 }).rotate(0, 0, -5).move(x + curva(0.02 + k * 0.012), 0.022 + k * 0.012, 0));
  const topo = extrudeShape(rect(0.0655, 0.0135, 0.003), 0.0285, { bevel: 0.0022, bevelSegments: 3 }).rotate(0, 0, -7).move(curva(0.092), 0.0925, 0);
  P.push(topo, extrudeShape(rect(0.016, 0.004, 0.0008), 0.0296, { bevel: 0.0006 }).rotate(0, 0, -7).move(curva(0.092), 0.0885, 0)); return join(P).move(0, 0, 0); });
function frentePorta() {
  const M = matsBolso(), pm = mat('plastic', { color: '#202123', rough: 0.52 }).layer('edgewear', { amount: 0.4, color: '#707276', metal: 0, rough: 0.45 }).layer('scratch', { amount: 0.3 }).layer('dust', { amount: 0.08 }), P2 = [-0.0915, 0.0, 0.0915];
  P2.forEach((u, i) => { const B = tronco.base(u, 1.2215, E0 + 0.0035); add('Porta-carregador ' + (i + 1), portaCarreg, M, pousa(B)); add('Carregador ' + (i + 1), carreg, pm, pousa(deslocado(B, [-0.002, 0.001, 0.0015][i], 0.064, 0.0165, [3.5, 5, 6.5][i]))); });
  // bolsos fechados dos lados
  add('Bolso pequeno da frente', cache('op-bp', 5, () => bolsoTampa(0.052, 0.124, 0.034, { cai: 0.062, lw: 0.018, rabo: 0.02, seed: 4 })), M, pousa(tronco.base(-0.1665, 1.2235, E0 + 0.003)));
  add('Bolso alto da frente', cache('op-ba', 5, () => bolsoTampa(0.066, 0.172, 0.046, { cai: 0.098, lw: 0.024, rabo: 0.024, cintas: [-0.063], seed: 7 })), M, pousa(tronco.base(0.1755, 1.2435, E0 + 0.003)));
  for (const s of [1, -1]) { const n = s > 0 ? ' esquerdo' : ' direito'; add('Bolso lateral' + n, cache('op-bl', 5, () => bolsoTampa(0.074, 0.142, 0.04, { cai: 0.052, cintas: [-0.008, -0.045], lw: 0.02, rabo: 0.012, seed: 9 })), M, pousa(tronco.base(s * 0.256, 1.219, 0.018))); }
  // sinalizador no lado direito do peito
  const B = tronco.base(-0.128, 1.4215, E0 + 0.0015), T = [-0.0015, 0, 0.001];
  add('Bolso do sinalizador', join([bolso(0.034, 0.06, 0.02, { r: 0.005, seed: 5 }).group('*'), cinta(0.034, 0.02, 0.006, 0.016, { r: 0.005 }), debrum(0.032, 0.058, 0.0195, 0.0012, 0.006).group('vivo')]), M, pousa(B));
  add('Sinalizador', join([box(0.028, 0.044, 0.016, { round: 0.004, roundSeg: 4 }).move(0, 0.036, 0.0115).group('plast'), box(0.0225, 0.02, 0.0145, { round: 0.0055, roundSeg: 4 }).move(0, 0.063, 0.0115).group('lente'), extrudeShape(rect(0.012, 0.0055, 0.002), 0.003, { bevel: 0.0008 }).move(0, 0.043, 0.0205).group('metal')]), { plast: plastico({ rough: 0.35 }), lente: mat({ color: '#8d9095', rough: 0.12 }).phys({ clearcoat: 1 }), metal: metalClaro() }, pousa(B));
}
