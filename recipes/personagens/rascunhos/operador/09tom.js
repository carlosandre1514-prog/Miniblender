/* ---------- tom: frestas escuras e bordas claras, como na ficha, e a cor de cada material acertada pela foto dela.
   TOM['peça|grupo'] (sem o lado) = [quanto clarear a cor, quanto acentuar o contraste], calculado por ferramentas/tons.py ---------- */
const semLado = (n) => n.replace(/\b(esquerd|direit)[oa]\b/g, '').replace(/ {2,}/g, ' ').trim();
// quanto cada família de material marca frestas (f), sombra larga (a), bordas (e) e manchas de uso (v)
const REALCE = { pano: [0.35, 0.3, 0.25, 0.1], cordura: [0.7, 0.62, 0.85, 0.26], liso: [0.7, 0.62, 0.9, 0.24], plastic: [0.7, 0.55, 0.85, 0.14], steel: [0.5, 0.35, 0.3, 0.08], leather: [0.4, 0.3, 0.35, 0.1], velvet: [0.5, 0.45, 0.45, 0.2], rubber: [0.5, 0.4, 0.5, 0.12], knit: [0.4, 0.35, 0.3, 0.12] };
// pano grosso nunca é liso: leve ondulação, em metros
const AMASSADO = { cordura: 0.0009, liso: 0.0007, velvet: 0.0006 };
const familia = (m) => { const l = m.spec.layers[0]; if (!l?.id) return 'liso'; if (l.id === 'fabric') return l.p.color === '#ffffff' ? 'pano' : 'cordura'; return REALCE[l.id] ? l.id : 'liso'; };
const TONS_FEITOS = new Map();
function tinge(n, g, m) {
  if (typeof m === 'string') m = mat(m);
  if (!m?.spec || SEM_TOM.test(n)) return m;
  const t = TOM[semLado(n) + '|' + g] ?? TOM[semLado(n) + '|*'] ?? [1, 1], k = JSON.stringify([t, m.spec]), ja = TONS_FEITOS.get(k); if (ja) return ja;
  const [f0, a0, e0, v] = REALCE[familia(m)], ct = t[1], f = Math.min(0.92, f0 * ct ** 0.7), a = Math.min(0.88, a0 * ct ** 0.7), e = Math.min(0.8, e0 * ct * 0.7) / Math.max(1, t[0]);
  const r = m.glsl('s.color *= $tom * (1.0 - $f * smoothstep(0.06, 0.6, CAV)) * mix(1.0 - $a, 1.0, smoothstep(0.35, 0.92, AO)) * (1.0 + $e * smoothstep(0.55, 0.98, EDGE)) * (1.0 + $v * fbm(P * 34.0 + 11.0, 3) + 0.6 * $v * fbm(P * 9.0, 2)); s.height += $w * (fbm(P * 42.0 + 3.0, 3) + 0.35 * fbm(P * 130.0, 2));', { tom: t[0], f, a, e, v, w: AMASSADO[familia(m)] ?? 0 });
  TONS_FEITOS.set(k, r); return r;
}
const SEM_TOM = /^(Rosto|Olhos|Lente dos óculos|Bandeira|Emblema|Régua)/;
// nomes de tudo o que entra na cena, para ligar ao esqueleto
const PECAS = [];
{ const a0 = addFixa; addFixa = (n, m, mt, o) => { const p = a0(n, m, !mt || mt.spec || typeof mt === 'string' ? tinge(n, '*', mt) : Object.fromEntries(Object.entries(mt).map(([g, q]) => [g, tinge(n, g, q)])), o); if (!/^Régua/.test(p.name)) PECAS.push(p.name); return p; }; }
