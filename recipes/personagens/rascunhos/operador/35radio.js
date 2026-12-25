/* ---------- rádio ---------- */
function radio(B, M) {
  const w = 0.056, hh = 0.112, d = 0.031, pl = plastico({ rough: 0.55, color: '#1d1d1f' }), onde = (x, y, z, rz = 0) => pousa(deslocado(B, x, y, z, rz));
  let c = box(w, hh, d, { seg: 2, round: 0.005, roundSeg: 4 }).warp((v) => [v.x * (1 - 0.06 * S01(-0.02, -0.056, v.y)), v.y, v.z]);
  c = c.subtract(...Array.from({ length: 5 }, (_, k) => box(0.034, 0.0022, 0.004, { round: 0.0008 }).move(-0.004, 0.036 - k * 0.0052, d / 2)));
  const P = [c.shade(38).group('*')];
  for (let k = 0; k < 5; k++) P.push(box(0.05, 0.0042, 0.003, { round: 0.0014 }).move(0, -0.012 - k * 0.0088, d / 2 + 0.0004).group('*'));
  P.push(box(0.014, 0.03, 0.006, { round: 0.0022 }).move(-w / 2 - 0.001, 0.02, 0.002).rotate(0, 0, 0).group('bor'), box(0.022, 0.009, 0.003, { round: 0.001 }).move(0.012, 0.046, d / 2).group('bor'));
  for (const [x, r, a] of [[-0.0145, 0.0068, 0.0165], [0.0035, 0.0058, 0.0125]]) { const k = lathe([[0, a], [r * 0.86, a], [r, a - 0.0015], [r, 0.002], [r * 1.12, 0]], { segments: 30 }); P.push(k.move(x, hh / 2 - 0.001, 0).group('bor')); for (let i = 0; i < 12; i++) P.push(box(0.0011, a - 0.004, 0.0011).move(r * Math.cos(i / 12 * TAU), a / 2, r * Math.sin(i / 12 * TAU)).move(x, hh / 2 - 0.001, 0).group('bor')); }
  P.push(lathe([[0, 0.17], [0.0024, 0.1696], [0.0037, 0.1682], [0.0041, 0.1658], [0.0043, 0.118], [0.0047, 0.076], [0.0051, 0.072], [0.0052, 0.02], [0.0066, 0.0175], [0.0068, 0.002], [0.0078, 0]], { segments: 34 }).move(0.0185, hh / 2 - 0.001, 0).group('bor'));
  add('Rádio', join(P), { '*': pl, bor: mat('rubber', { color: '#151517' }) }, onde(0, 0.012, 0.021));
  add('Bolso do rádio', join([bolso(w + 0.01, 0.084, d + 0.009, { r: 0.006, seed: 21, bojo: 0.04 }).move(0, -0.018, 0).group('*'), cinta(w + 0.01, d + 0.009, -0.002, 0.024, { r: 0.006 }), cinta(w + 0.01, d + 0.009, -0.04, 0.024, { r: 0.006 }), vertical(-0.05, 0.07, 0.02, 0.0, d + 0.0115), debrum(w + 0.007, 0.081, d + 0.0085, 0.0015, 0.007).move(0, -0.018, 0).group('vivo')]), M, pousa(B));
  add('Fecho do rádio', join([tira(-0.034, 0.034, 0.03, 0.02).move(0, 0, d + 0.0105).group('fita'), botao(0.0055).move(0, 0.03, d + 0.013).group('metal')]), M, pousa(B));
}
