/* ---------- tecido da farda: camuflado escuro, trama antirrasgo, costuras, vincos finos e poeira na barra ---------- */
const CAMO = { base: '#5b5b62', dark: '#424248', light: '#76757d', black: '#2f2f34' };
// manchas em cacos angulosos de 3 a 7 cm: células unidas por um ruído largo, com bordas nítidas e pouco contraste
const camoG = (k = 1) => `
  vec3 q = P * vec3(21.0, 29.5, 21.0) * ${k.toFixed(2)}; q += 0.55 * vec3(noise(q * 0.8 + 3.1), noise(q * 0.8 + 9.7), noise(q * 0.8 + 21.3));
  vec4 c1 = cells(q), c2 = cells(q * 0.83 + 13.0), c3 = cells(q * 1.35 + 27.0); float cw = 0.02;
  float ca = fbm(q * 0.36 + 5.0, 3) + 0.55 * (c1.w - 0.5), cb = fbm(q.zxy * 0.4 + 17.0, 3) + 0.55 * (c2.w - 0.5), cc = fbm(q.yzx * 0.5 + 31.0, 3) + 0.5 * (c3.w - 0.5);
  vec3 kc = $base; kc = mix(kc, $dark, smoothstep(0.16, 0.16 + cw, cb)); kc = mix(kc, $light, smoothstep(0.13, 0.13 + cw, ca)); kc = mix(kc, $black, smoothstep(0.33, 0.33 + cw, cc) * 0.85);
  s.color *= kc * (0.88 + 0.2 * fbm(P * 60.0) + 0.12 * fbm(P * 9.0)); s.rough = 0.86 + 0.06 * fbm(P * 40.0);`;
// d = distância até a costura (m); ok = onde ela existe
const costuraG = (d, ok = '1.0') => `{ float cq = ${d}, ck = ${ok}; if (ck > 0.001 && cq < 0.012) { s.height += 0.00055 * smoothstep(0.0064, 0.0052, cq) * ck; s.height -= 0.0010 * smoothstep(0.0011, 0.0002, cq) * ck; float ct = smoothstep(0.00062, 0.0003, abs(cq - 0.0037)) * smoothstep(0.3, 0.42, abs(fract(dot(P, vec3(0.45, 1.0, 0.35)) * 300.0) - 0.5) * 2.0); s.color = mix(s.color, s.color * 1.75 + 0.012, ct * 0.75 * ck); s.height += 0.0002 * ct * ck; s.color *= 1.0 - 0.5 * smoothstep(0.0014, 0.0002, cq) * ck; s.color *= 1.0 + 0.16 * smoothstep(0.0072, 0.0058, cq) * smoothstep(0.0045, 0.0058, cq) * ck; } }`;
const vincoG = (m) => `{ float vm = ${m}; vec3 vq = P * vec3(16.0, 46.0, 16.0); vq += 1.2 * vec3(noise(P * 11.0), noise(P * 11.0 + 7.0), noise(P * 11.0 + 13.0)); float va = 1.0 - abs(noise(vq)) * 2.2, vb = 1.0 - abs(noise(vq * vec3(2.1, 1.7, 2.1) + 9.0)) * 2.2; float vr = pow(sat(va), 5.0) + 0.55 * pow(sat(vb), 5.0); s.height += 0.0013 * vr * vm; s.color *= 1.0 + 0.09 * vr * vm; }`;
const antirrasgo = `{ float ra = min(abs(fract(ST.x / 0.0056) - 0.5), abs(fract(ST.y / 0.0056) - 0.5)) * 0.0056, rl = smoothstep(0.00055, 0.0002, ra) * fine(0.0006); s.height += 0.00008 * rl; s.color *= 1.0 + 0.07 * rl; }`;
const panoCamo = (extra = '', o = {}) => mat('fabric', { color: '#ffffff', color2: '#e2e2e2', size: 0.0009, depth: 0.45, coords: 'st' }).glsl(camoG(o.k) + antirrasgo + extra, { ...CAMO, ...(o.cor ?? {}) }).phys({ sheen: 0.16, sheenColor: '#8a8c96' });
const calcaMat = () => { const L = `vec3 r = vec3(abs(attr(rx)), attr(ry), attr(rz)); float up = step(0.549, r.y), tl = up > 0.5 ? (r.y - 0.549) / 0.433 : (r.y - 0.075) / 0.474; float ax = up > 0.5 ? mix(0.154, 0.115, tl) : mix(0.207, 0.154, tl), az = up > 0.5 ? mix(0.024, -0.011, tl) : mix(0.009, 0.024, tl); float fr = step(az, r.z), tra = 1.0 - fr, fora = step(ax, r.x);`;
  const c = [costuraG('abs(r.z - az)', 'fora'), costuraG('abs(r.z - az)', '(1.0 - fora) * step(r.y, 0.875)'), costuraG('r.x', 'step(0.86, r.y)'),
    // vista em J
    costuraG('r.y > 0.945 ? abs(r.x - 0.034) : abs(length(vec2(r.x, r.y - 0.945) * vec2(1.0, 0.85)) - 0.034)', 'fr * step(0.0, attr(rx)) * step(0.905, r.y)'),
    // bolso da frente inclinado e pala
    costuraG('abs(dot(vec2(r.x - 0.092, r.y - 1.045), normalize(vec2(0.125, 0.052))))', 'fr * step(0.905, r.y) * step(0.05, r.x)'),
    // reforço do joelho
    costuraG('abs(r.y - 0.672 - 0.012 * cos((r.x - ax) * 40.0))', 'fr'), costuraG('abs(r.y - 0.418 + 0.012 * cos((r.x - ax) * 40.0))', 'fr'),
    // bolso de trás com tampa
    costuraG('abs(max(abs(r.x - 0.082) - 0.058, abs(r.y - 0.945) - 0.068))', 'tra * step(0.86, r.y)'), costuraG('abs(r.y - 0.985 - 0.012 * abs(r.x - 0.082) / 0.058)', 'tra * step(abs(r.x - 0.082), 0.058)')].join('');
  return panoCamo(`{ ${L} ${c} ${vincoG('0.35 + 0.65 * exp(-pow((attr(leg) - 1.0) / 0.3, 2.0)) + 0.5 * exp(-pow(attr(leg) / 0.16, 2.0))')} float po = smoothstep(0.36, 0.2, P.y) * (0.5 + 0.6 * fbm(P * 22.0)); s.color = mix(s.color, vec3(0.088, 0.082, 0.076), sat(po) * 0.4); }`); };
const blusaMat = () => { const L = `vec3 r = vec3(abs(attr(rx)), attr(ry), attr(rz)); float am = attr(arm); vec2 e1 = vec2(0.2184, 1.4587), e2 = vec2(0.3881, 1.2627), ed = normalize(e2 - e1), en = vec2(-ed.y, ed.x); float el = dot(r.xy - e1, en);`;
  const c = [costuraG('abs(am - 0.075) * 0.26', '1.0'), costuraG('abs(r.z - 0.012)', 'step(am, 0.075) * step(1.44, r.y) * step(0.05, r.x)'), costuraG('abs(r.z - 0.013)', 'step(0.075, am) * step(am, 0.98) * step(el, 0.0)'), costuraG('r.x', 'step(0.03, r.z) * step(am, 0.01)'),
    costuraG('abs(am - 0.72) * 0.26', 'step(r.z, 0.014)'), costuraG('abs(am - 1.3) * 0.24', 'step(r.z, 0.075)')].join('');
  return panoCamo(`{ ${L} ${c} ${vincoG('0.35 + 0.65 * exp(-pow((attr(arm) - 1.0) / 0.32, 2.0))')} }`); };
const barraMat = () => panoCamo(`{ ${costuraG('attr(cost)', 'step(0.012, attr(bainha))')} ${costuraG('abs(attr(bainha) - 0.0125)')} ${vincoG('0.5')} float po = smoothstep(0.36, 0.2, P.y) * (0.5 + 0.6 * fbm(P * 22.0)); s.color = mix(s.color, vec3(0.088, 0.082, 0.076), sat(po) * 0.4); }`);
