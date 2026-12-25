/* ---------- botas: modeladas no eixo do pé, com calcanhar em z=0, sola em y=0 e lado de fora em +x ---------- */
const pe = (() => { // medidas do pé descalço em repouso
  const T = h.tights, an = R.foot_L; let a = null, b = null;
  for (let i = 0; i < T.nV; i++) { const x = T.attrs.rx.data[i], y = T.attrs.ry.data[i], z = T.attrs.rz.data[i]; if (x < 0 || y > an[1] * 1.02) continue; if (!a || z < a[2]) a = [x, y, z]; if (!b || z > b[2]) b = [x, y, z]; }
  const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]); return { L: Math.hypot(b[0] - a[0], b[2] - a[2]), yaw, a };
})();
const giroF = Math.atan2(F.foot_L[8], F.foot_L[10]) * 180 / PI, giroPe = pe.yaw * 180 / PI + giroF;
const calc = (() => { const p = pe.a, M = F.foot_L; const q = [M[0] * p[0] + M[8] * p[2] + M[12], 0, M[2] * p[0] + M[10] * p[2] + M[14]]; const d = [Math.sin(giroPe * DEG), 0, Math.cos(giroPe * DEG)]; return va(q, vm(d, -0.013)); })();
const tornozelo = (() => { const d = vs(J.foot_L, calc), a = giroPe * DEG; return [d[0] * Math.cos(a) - d[2] * Math.sin(a), J.foot_L[1], d[0] * Math.sin(a) + d[2] * Math.cos(a)]; })();
const canela = (() => { const p = vmx(J.foot_L, J.shin_L, 0.36), d = vs(p, calc), a = giroPe * DEG; return [d[0] * Math.cos(a) - d[2] * Math.sin(a), p[1], d[0] * Math.sin(a) + d[2] * Math.cos(a)]; })();
const LP = pe.L + 0.03, alt = bocaBota + 0.012;
const botaV = cache('operador-bota', [pe, tornozelo, canela, alt, 5], () => {
  const [ax, ay, az] = tornozelo, [cx, , cz] = canela, yT = alt;
  const vol = (e) => sdf.capsule([0, 0.056, 0.04], [0.001, 0.056, 0.11], 0.036 + e, 0.038 + e)
    .add(sdf.capsule([0.002, 0.05, 0.1], [0.004, 0.0475, 0.212], 0.038 + e, 0.0445 + e), 0.02)
    .add(sdf.ellipsoid(0.043 + e, 0.0335 + e, 0.058 + e).at(-0.002, 0.0465, 0.2475), 0.02)
    .add(sdf.capsule([ax * 0.6, 0.108, az + 0.012], [0.003, 0.058, 0.196], 0.04 + e, 0.033 + e), 0.028)
    .add(sdf.limb([[ax, 0.075, az - 0.012, 0.0455 + e], [lerp(ax, cx, 0.45), 0.15, lerp(az, cz, 0.45) - 0.004, 0.05 + e], [cx, yT + 0.004, cz - 0.005, 0.062 + e], [cx - 0.003, yT + 0.05, cz - 0.006, 0.064 + e]]), 0.03);
  const lat = (pts, w = 0.3) => sdf.extrude(shape(smooth2(pts, 5, true)), w, 0).rotate(0, -90, 0); // desenho visto de lado: [z, y]
  const topo = (y) => sdf.plane([0, 1, 0.1], y * 0.995 + cz * 0.0995);
  const chao = sdf.plane([0, -1, 0], -0.024);
  const biqueira = lat([[0.236, -0.02], [0.226, 0.05], [0.222, 0.12], [0.35, 0.12], [0.35, -0.02]]);
  const contra = lat([[-0.05, -0.02], [-0.05, 0.13], [0.03, 0.128], [0.052, 0.105], [0.085, 0.075], [0.1, 0.03], [0.1, -0.02]]);
  const vista = lat([[0.2, 0.052], [0.165, 0.072], [0.128, 0.1], [0.104, 0.135], [0.1, 0.18], [0.104, yT + 0.03], [0.2, yT + 0.03], [0.2, 0.13], [0.235, 0.09], [0.228, 0.06]]);
  const gola = lat([[-0.08, yT - 0.034], [0.04, yT - 0.036], [0.107, yT - 0.03], [0.107, yT + 0.05], [-0.08, yT + 0.05]]);
  const frente = (dx) => sdf.box(2 * dx, 0.34, 0.13, 0.003).at(0, 0.232, 0.17).add(sdf.box(2 * dx, 0.1, 0.09, 0.003).rotate(-38, 0, 0).at(0, 0.115, 0.19), 0.004);
  const D = (q) => (v) => -q.dist(v.x, v.y, v.z);
  let cab = vol(0).and(chao).and(topo(yT), { round: 0.002 }).sub(frente(0.0115).and(sdf.plane([0, -1, 0], -0.079)), 0.0014).sub(vol(-0.0045).and(sdf.plane([0, -1, 0], -(yT - 0.045))), 0.0015).mesh({ res: 0.0024 });
  const ext = (v) => (v.y > yT - 0.045 && vol(-0.002).dist(v.x, v.y, v.z) < 0 ? -1 : 1);
  const baixo = (v) => Math.max(D(contra)(v), D(biqueira)(v), 0.071 + 0.006 * Math.sin(v.z * 30) - v.y);
  cab = relevo(cab, (v) => Math.min(ext(v), D(vista)(v)), 0.0017, 0.0014, 'couro');
  cab = relevo(cab, baixo, 0.0017, 0.0014, 'couro');
  cab = relevo(cab, D(biqueira), 0.0015, 0.0014, 'couro'); cab = relevo(cab, D(contra), 0.0013, 0.0014, 'couro');
  cab = relevo(cab, (v) => Math.min(ext(v), D(gola)(v)), 0.0034, 0.006, 'gola');
  // língua, com a ponta dobrada para a frente
  const ling = vol(-0.0006).sub(vol(-0.006)).and(sdf.box(0.072, 0.4, 0.2, 0.01).at(0, 0.27, az + 0.13), 0.003).and(topo(yT + 0.014), 0.003)
    .add(vol(0.0105).sub(vol(0.0055)).and(sdf.box(0.064, 0.042, 0.1, 0.008).at(cx, yT - 0.002, cz + 0.08), 0.0022), 0.001)
    .add(vol(0.0105).sub(vol(-0.004)).and(sdf.box(0.064, 0.0085, 0.1, 0.004).at(cx, yT + 0.0155, cz + 0.08), 0.004), 0.003);
  const cost = (v) => { let m = 1; for (const q of [biqueira, contra, vista]) { const d = q.dist(v.x, v.y, v.z); m = Math.min(m, Math.abs(d + 0.0028), Math.abs(d + 0.0056)); } return m; };
  cab = cab.mask('costura', cost); const lin = ling.mesh({ res: 0.0024 });
  // sola
  const meia = (z) => { const P = [[-0.002, 0.012], [0.008, 0.029], [0.03, 0.0385], [0.06, 0.0395], [0.11, 0.0385], [0.16, 0.0435], [0.205, 0.0495], [0.245, 0.0475], [0.275, 0.038], [0.293, 0.024], [LP - 0.003, 0.008]]; let i = 0; while (i < P.length - 2 && z > P[i + 1][0]) i++; const t = clamp((z - P[i][0]) / (P[i + 1][0] - P[i][0]), 0, 1); return lerp(P[i][1], P[i + 1][1], t); };
  const eixoX = (z) => 0.004 * bump(z, 0.21, 0.07) - 0.006 * S01(0.24, 0.31, z);
  const planta = (e, z0 = -0.002, z1 = LP - 0.003) => { const n = 36, A = [], B = []; for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n); A.push([eixoX(z) + meia(z) + e, -z]); B.push([eixoX(z) - meia(z) - e, -z]); } return shape(smooth2([...A, ...B.reverse()], 2, true)); };
  const placa = (s, y0, y1, b) => extrudeShape(s, y1 - y0, { axis: 'y', bevel: b, bevelSegments: 2, smooth: 40 }).move(0, (y0 + y1) / 2, 0);
  const dentes = []; for (let z = 0.004; z < LP - 0.006; z += 0.0185) if (z < 0.092 || z > 0.128) for (const s of [1, -1]) dentes.push(rect(0.03, 0.0062, 0.001).move(eixoX(z) + s * (meia(z) + 0.006), -z - 0.004));
  const base = planta(0.0052).subtract(...dentes).subtract(rect(0.3, 0.034).move(0, -0.112));
  const sola = join([placa(planta(0.0042), 0.0125, 0.0225, 0.0016).group('sola'), placa(planta(0.0058), 0.0225, 0.0305, 0.0022).group('vira'), placa(base, 0, 0.0128, 0.0012).group('sola')]);
  // ilhoses, ganchos e cadarço assentados no couro
  const b = bvhOf(cab), pouso = (x, t) => { const o = t < 0.52 ? [x, lerp(0.16, 0.24, t / 0.52), lerp(0.232, 0.165, t / 0.52)] : [x + (t - 0.52) * cx * 2, lerp(0.15, yT - 0.022, (t - 0.52) / 0.48), 0.3], d = t < 0.52 ? vn([0, -0.8, -0.6 + 0.3 * (1 - t)]) : [0, -0.12 * (1 - t), -1]; const q = b.raycast(o, vn(d)); return q ? { p: q.p, n: q.n } : { p: o, n: [0, 0, 1] }; };
  const filas = 8, W = 0.0205, metal = [], fio = [], P = [];
  for (let i = 0; i < filas; i++) for (const s of [1, -1]) { const q = pouso(s * W, i / (filas - 1)); P.push(q);
    metal.push(i < 4 ? torus(0.0034, 0.00095, { segments: 20, sides: 10 }).align(q.n, va(q.p, vm(q.n, 0.0006))) : join([cylinder(0.0036, 0.0014, { segments: 20, bevel: 0.0004 }).align(q.n, va(q.p, vm(q.n, 0.0007))), tube([va(q.p, vm(q.n, 0.001)), va(va(q.p, vm(q.n, 0.0055)), [s * 0.0012, 0, 0]), va(va(q.p, vm(q.n, 0.0058)), [s * 0.0052, 0, 0]), va(va(q.p, vm(q.n, 0.003)), [s * 0.0066, 0, 0])], { radius: 0.0011, segments: 10, caps: 'round' })])); }
  const corda = (pts, r = 0.0022) => tube(pts, { radius: r, segments: 10, caps: 'round' });
  for (let i = 0; i < filas - 1; i++) for (const s of [0, 1]) { const A = P[2 * i + s], B = P[2 * i + 3 - s], m = vmx(A.p, B.p, 0.5), n = vn(va(A.n, B.n)); fio.push(corda([va(A.p, vm(A.n, 0.002)), va(vmx(A.p, B.p, 0.25), vm(n, 0.0035)), va(m, vm(n, s ? 0.0062 : 0.0025)), va(vmx(A.p, B.p, 0.75), vm(n, 0.0035)), va(B.p, vm(B.n, 0.002))])); }
  fio.push(corda([va(P[0].p, vm(P[0].n, 0.002)), va(vmx(P[0].p, P[1].p, 0.5), [0, 0.003, 0.002]), va(P[1].p, vm(P[1].n, 0.002))]));
  const no = va(vmx(P[2 * filas - 2].p, P[2 * filas - 1].p, 0.5), [0, 0.004, 0.008]);
  for (const s of [1, -1]) { fio.push(corda([va(P[2 * filas - 2 + (s > 0 ? 0 : 1)].p, [0, 0, 0.002]), va(no, [s * 0.008, 0, 0]), no])); fio.push(corda([no, va(no, [s * 0.016, 0.007, 0.006]), va(no, [s * 0.036, -0.002, 0.004]), va(no, [s * 0.04, -0.016, -0.001]), va(no, [s * 0.022, -0.01, 0.004]), no])); fio.push(corda([no, va(no, [s * 0.008, -0.012, 0.007]), va(no, [s * 0.017, -0.034, 0.004]), va(no, [s * 0.02, -0.052, 0.003])])); }
  fio.push(sdf.ellipsoid(0.0052, 0.0042, 0.0042).at(...no).mesh({ res: 0.0012 }));
  const puxador = join([extrudeShape(rect(0.016, 0.046, 0.002), 0.0022, { bevel: 0.0006 }).move(cx, yT - 0.006, cz - 0.0625)]);
  return { cab, lin, sola, metal: join(metal), fio: join(fio), puxador };
});
const couro = (o = {}) => mat('leather', { color: '#1d1d20', dark: '#0b0b0c', size: 0.0022, wear: 0.5, ...o }).glsl('float l = line(attr(costura), 0.00042), d = smoothstep(0.35, 0.45, abs(fract((P.x * 0.6 + P.y + P.z) * 210.0) - 0.5) * 2.0); s.color = mix(s.color, vec3(0.075), l * d * 0.8); s.height += 0.00035 * l * d - 0.00025 * smoothstep(0.0011, 0.0004, attr(costura)); s.rough = mix(s.rough, 0.85, l);').layer('edgewear', { amount: 0.25, color: '#5d5e62' });
const lona = (c = '#1b1c1f', size = 0.0011) => mat('fabric', { color: c, color2: c, size, depth: 0.8 });
function botas(pai) {
  const M = { '*': couro(), couro: couro(), lona: lona('#17181a', 0.0014), gola: mat('leather', { color: '#202124', dark: '#0e0e10', size: 0.0018 }) }, sol = { '*': mat('rubber', { color: '#141416' }).layer('dust', { amount: 0.25 }), vira: mat('rubber', { color: '#1c1c1e' }).glsl('float a = abs(P.y - 0.0275); s.color = mix(s.color, vec3(0.16), line(a, 0.0006) * step(0.3, fract((P.x + P.z) * 160.0)));') };
  for (const s of [1, -1]) { const n = s > 0 ? ' esquerda' : ' direita', o = { at: [s * calc[0], 0, calc[2]], rotate: [0, s * giroPe, 0], scale: [s, 1, 1] };
    add('Bota' + n, botaV.cab, M, o); add('Língua da bota' + n, botaV.lin, mat('leather', { color: '#1e1f22', dark: '#0d0d0f', size: 0.002 }), o); add('Sola' + n, botaV.sola, sol, o); add('Ilhoses' + n, botaV.metal, mat('steel', { rough: 0.35, color: '#3a3b3e' }), o); add('Cadarço' + n, botaV.fio, mat('fabric', { color: '#141416', color2: '#1f1f22', size: 0.0012 }), o); add('Puxador da bota' + n, botaV.puxador, lona('#222326', 0.0014), o); }
}
