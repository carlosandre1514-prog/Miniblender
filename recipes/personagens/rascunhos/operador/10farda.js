/* ---------- farda: pano simulado, com sobra de comprimento que vira dobra e cintas que apertam ---------- */
const lado = (v) => (v.attr('rx') >= 0 ? '_L' : '_R');
// forma "cortada" de um membro: cilindro reto em volta do eixo, com raio e comprimento de pano próprios
function molde(m, k, [a, b, c], raio, estica, liga) {
  const L1 = vdist(R[a + '_L'], R[b + '_L']), L2 = vdist(R[b + '_L'], R[c + '_L']), N = 200, acc = [0];
  for (let i = 1; i <= N; i++) { const t = (i - 0.5) / N * 2.2; acc.push(acc[i - 1] + (2.2 / N) * (t < 1 ? L1 : L2) * (estica(t) - 1)); }
  return m.warp((v) => {
    const p = [v.attr('rx'), v.attr('ry'), v.attr('rz')], t = v.attr(k), sd = lado(v), w = liga(t);
    if (w <= 0) return p;
    const e = eixo(R, a + sd, b + sd, c + sd, t), ax = vn(vs(R[c + sd], R[a + sd])), q0 = vs(p, e), q = vs(q0, vm(ax, vd(q0, ax))), l = Math.hypot(...q) || 1,
      extra = lerp(acc[Math.floor(clamp(t / 2.2, 0, 0.999) * N)], acc[Math.ceil(clamp(t / 2.2, 0, 0.999) * N)], (t / 2.2 * N) % 1);
    return va(va(p, vm(q, (raio(t, Math.atan2(q[0] * (sd === '_L' ? 1 : -1), q[2])) / l - 1) * w)), vm(ax, extra));
  });
}
// semente das dobras: ondas em hélice, que o pano comprimido amplia
const semente = (k, amp, onda) => (v) => { const t = v.attr(k), th = Math.atan2(v.attr('rx') * 12 * (v.attr('rx') > 0 ? 1 : -1) - (k === 'leg' ? 1.9 : 3), v.attr('rz') * 12), y = v.y;
  return S01(0.02, 0.3, t) * amp * (noise(v.x * onda + 7, v.y * onda * 1.9 + v.x * onda * 0.9 + v.z * onda * 0.7, v.z * onda) + 0.5 * noise(v.x * onda * 2 + 3, v.y * onda * 3.4 - v.x * onda * 1.3, v.z * onda * 2)); };
const cintas = { coxa1: 0.33, coxa2: 0.55, joelho1: 0.9, joelho2: 1.13 };
const bocaBota = 0.232;
const tBota = 1 + (J.shin_L[1] - bocaBota) / (J.shin_L[1] - J.foot_L[1]);
const calcaV = cache('operador-calca', [ops, cintas, tBota, 8], () => {
  const cima = R.hips[1] + 0.085, tf = tBota + 0.07;
  let m = h.tights.subdivide(2).clip((v) => Math.min(v.attr('arm') > 0.03 ? -1 : cima - v.attr('ry'), (tf - v.attr('leg')) * 0.45));
  const aperto = (t) => 1 - 0.1 * (bump(t, cintas.coxa1, 0.035) + bump(t, cintas.coxa2, 0.035)) - 0.13 * (bump(t, cintas.joelho1, 0.05) + bump(t, cintas.joelho2, 0.05));
  const raio = (t) => { const P = [[0, 0.108], [0.3, 0.102], [0.6, 0.092], [1, 0.08], [1.3, 0.086], [1.5, 0.084], [tBota, 0.072], [2.2, 0.05]]; let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; return lerp(P[i][1], P[i + 1][1], S01(P[i][0], P[i + 1][0], t)) * aperto(t); };
  const estica = (t) => 1.02 + 0.06 * S01(0.05, 0.2, t) * S01(0.6, 0.5, t) + 0.15 * S01(0.55, 0.7, t) * S01(0.95, 0.85, t) + 0.12 * bump(t, 1.0, 0.1) + 0.3 * S01(1.18, 1.4, t) * S01(tBota + 0.02, tBota - 0.03, t);
  const rest = molde(m, 'leg', ['thigh', 'shin', 'foot'], raio, estica, (t) => S01(0.06, 0.4, t)).displace((v) => 0.008 * S01(0.3, 0.05, v.attr('leg')));
  return m.displace((v) => lerp(0.012 + semente('leg', 0.017, 13)(v), 0.004, S01(tBota - 0.1, tBota - 0.02, v.attr('leg')))).cloth({ collide: casca, rest, grow: 0.35, gap: 0.004, stiff: 0.3, friction: 0.9, gravity: 0.8, time: 1.2, subdiv: 0, relax: 1,
    pin: (v) => cima - v.attr('ry') < 0.02 || v.attr('leg') > tBota - 0.01 }).attr('barra', 1, (v) => tBota - v.attr('leg'));
});
const blusaV = cache('operador-blusa', [ops, 8], () => {
  const baixo = R.hips[1] + 0.045, tf = 1.87;
  let m = h.tights.subdivide(2).clip((v) => Math.min(v.attr('arm') > 0.3 ? 1 : v.attr('ry') - baixo, v.attr('leg') > 0.02 && v.attr('arm') < 0.01 ? -1 : 1, (tf - v.attr('arm')) * 0.27, R.neck[1] + 0.03 - v.attr('ry')));
  const raio = (t) => { const P = [[0, 0.092], [0.35, 0.082], [0.8, 0.07], [1, 0.066], [1.4, 0.06], [1.72, 0.05], [1.8, 0.041], [2.2, 0.04]]; let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; return lerp(P[i][1], P[i + 1][1], S01(P[i][0], P[i + 1][0], t)) * (1 - 0.2 * bump(t, 1.02, 0.09)); };
  const estica = (t) => 1.03 + 0.21 * S01(0.08, 0.3, t) * S01(0.92, 0.82, t) + 0.19 * S01(1.12, 1.24, t) * S01(1.78, 1.7, t);
  const rest = molde(m, 'arm', ['upperarm', 'forearm', 'hand'], raio, estica, (t) => S01(0.05, 0.4, t)).displace((v) => 0.009 * S01(0.3, 0.05, v.attr('arm')));
  return m.displace((v) => 0.008 + semente('arm', 0.015, 16)(v)).cloth({ collide: casca, rest, grow: 0.35, gap: 0.004, stiff: 0.3, friction: 0.9, gravity: 0.8, time: 1.2, subdiv: 0, relax: 1,
    pin: (v) => (v.attr('arm') < 0.3 && v.attr('ry') - baixo < 0.02) || v.attr('arm') > 1.8 || v.attr('ry') > R.neck[1] + 0.005 }).attr('punhoD', 1, (v) => 1.87 - v.attr('arm'));
});
