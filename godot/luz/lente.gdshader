shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled;
#include "res://luz/comum.gdshaderinc"
// Vidro da luneta: mostra sempre o que está na frente do cano. De lado aparece o que ela aponta; ao mirar, a mesma imagem se alinha com o olho.
uniform sampler2D t_vista : filter_linear, repeat_disable;
uniform vec2 olho; uniform vec2 frente = vec2(0.); uniform vec2 vai = vec2(0.); uniform float dist = 3.3; uniform float mira = 0.; uniform float mil = .013; uniform float tipo = 0.;
uniform float brilho = 1.; uniform float largo = 1.; uniform vec3 capa = vec3(.6, .3, 1.); uniform vec4 visao = vec4(0.);
const float FOLGA = 1.12; const float ABRE = .345;
varying vec2 v_d;
float traco(float d, float l) { float w = fwidth(d); return 1. - smoothstep(l - w * .5, l + w, abs(d)); }
void vertex() {
	v_d = UV; vec4 p = PROJECTION_MATRIX * (MODELVIEW_MATRIX * vec4(VERTEX, 1.));
	if (visao.x > .5) { float n = sign(PROJECTION_MATRIX[3][2]); p.xy *= visao.y; p.z = n * min(mix(p.w, n * p.z, .12), p.w * .99999); }
	POSITION = p;
}
vec3 le(vec2 u) { return textureLod(t_vista, vec2(.5 + u.x, .5 - u.y), 0.).rgb; }
void fragment() {
	float r = length(v_d); if (r > 1.) { discard; } vec2 raio = (v_d - olho) / dist, q = mix(v_d, (raio - frente) / ABRE, mira);
	float b2 = r * r * r * r, a = .5 / FOLGA; vec2 u = q * a * (1. + .035 * b2); vec3 z = vec3(le(u * (1. - .010 * b2)).r, le(u).g, le(u * (1. + .010 * b2)).b);
	z *= vec3(.97, .985, .965); float tinta = 0., aceso = 0.; vec2 m = q / mil, s = abs(q);
	if (tipo < .5) {
		tinta = max(traco(q.y, .0022 * largo) * step(.035, s.x), traco(q.x, .0022 * largo) * step(.035, s.y) * step(q.y, .30)); tinta = max(tinta, max(traco(q.y, .011) * step(.52, s.x), traco(q.x, .011) * step(q.y, -.62)));
		for (int i = 1; i < 6; i++) { float k = float(i); tinta = max(tinta, traco(q.y + .085 * k + .006 * k * k, .0022 * largo) * step(s.x, .070 - .008 * k)); tinta = max(tinta, traco(s.x - .085 * k, .0022 * largo) * step(s.y, .022)); }
		aceso = 1. - smoothstep(.011, .011 + fwidth(q.x) * 1.5, length(q));
	} else if (tipo > 5.5 && tipo < 6.5) { // térmica: o que tem calor fica claro
		vec2 e = floor(u * 420.) / 420.; vec3 c = le(e); float l = dot(c, vec3(.3, .59, .11)), quente = smoothstep(.55, .8, min(c.r, c.b) - c.g); l = .07 + .30 * pow(l, .8) + (fract(sin(dot(e, vec2(127.1, 311.7))) * 43758.5) - .5) * .025; z = mix(vec3(l * .92, l, l * 1.06), vec3(1., .97, .88), quente);
		tinta = 0.; aceso = max(max(traco(q.y, .0032 * largo) * step(.05, s.x) * step(s.x, .22), traco(q.x, .0032 * largo) * step(.05, s.y) * step(s.y, .22)), 1. - smoothstep(.009, .009 + fwidth(q.x) * 1.5, r * 0. + length(q)));
	} else if (tipo > 6.5) { // ampliador: a mesma roda e ponto da holográfica, três vezes maiores
		aceso = max(1. - smoothstep(.012, .012 + fwidth(q.x) * 1.5, length(q)), traco(length(q) - .144, .0052)); aceso = max(aceso, traco(min(s.x, s.y), .0058) * step(.126, max(s.x, s.y)) * step(max(s.x, s.y), .18));
	} else if (tipo > 4.5) { // variável 1-6x: ferradura acesa que cresce com o aumento
		float k = clamp(mil * 7., .04, .26); tinta = max(traco(q.y, .0019 * largo) * step(k * 1.5, s.x), traco(q.x, .0019 * largo) * step(k * 1.5, s.y) * step(q.y, 0.)); tinta = max(tinta, max(traco(q.y, .012) * step(.62, s.x), traco(q.x, .012) * step(q.y, -.62)));
		for (int i = 1; i < 5; i++) { float g = float(i) * 2. * mil; if (g > k * 1.3 && g < .6) { tinta = max(tinta, traco(q.y + g, .0019 * largo) * step(s.x, .045 - .006 * float(i))); } }
		aceso = max(1. - smoothstep(.010, .010 + fwidth(q.x) * 1.5, length(q)), traco(length(q) - k, .0065) * step(-k * .55, q.y));
	} else if (tipo > 3.5) { // PSO: três setas, escala de lado e régua de distância
		for (int i = 0; i < 4; i++) { float g = float(i) * .095, f = q.y + g + s.x * 1.25; tinta = max(tinta, traco(f, .0062) * step(s.x, i == 0 ? .034 : .024)); }
		tinta = max(tinta, traco(q.y, .0022 * largo) * step(.06, s.x) * step(s.x, .40)); for (int i = 1; i < 10; i++) { float g = .06 + float(i) * .034; tinta = max(tinta, traco(s.x - g, .0020 * largo) * step(abs(q.y - .013), i == 5 ? .030 : .015)); }
		vec2 t = q - vec2(-.44, -.36); tinta = max(tinta, traco(t.y, .0022 * largo) * step(0., t.x) * step(t.x, .30)); tinta = max(tinta, traco(t.y - .035 - .036 / (t.x * 3.2 + .22), .0026 * largo) * step(0., t.x) * step(t.x, .30));
	} else if (tipo > 2.5) { // 2x: roda larga e ponto
		tinta = max(traco(q.y, .0030 * largo) * step(.20, s.x), traco(q.x, .0030 * largo) * step(.20, s.y)); aceso = max(1. - smoothstep(.013, .013 + fwidth(q.x) * 1.5, length(q)), traco(length(q) - .15, .0055));
	} else if (tipo > 1.5) { // 4x: seta acesa com as quedas embaixo
		float f = q.y + s.x * 1.35; aceso = traco(f + .012, .012) * step(s.x, .042); tinta = traco(q.x, .0026 * largo) * step(q.y, -.085) * step(-.52, q.y); tinta = max(tinta, traco(q.y, .0024 * largo) * step(.10, s.x) * step(s.x, .5));
		for (int i = 1; i < 5; i++) { float k = float(i); tinta = max(tinta, traco(q.y + .085 + .085 * k + .006 * k * k, .0026 * largo) * step(s.x, .070 - .011 * k)); } tinta = max(tinta, traco(q.x, .011) * step(q.y, -.62));
	} else {
		tinta = max(traco(q.y, .0016 * largo) * step(.02, s.x), traco(q.x, .0016 * largo) * step(.02, s.y)); tinta = max(tinta, max(traco(q.y, .013) * step(.60, s.x), traco(q.x, .013) * step(q.y, -.60)));
		float mx = abs(fract(m.x + .5) - .5) * mil, my = abs(fract(m.y + .5) - .5) * mil, cx = mod(floor(abs(m.x) + .5), 5.) < .5 ? .034 : .017, cy = mod(floor(abs(m.y) + .5), 5.) < .5 ? .034 : .017;
		tinta = max(tinta, (1. - smoothstep(.0014 * largo, .0014 * largo + fwidth(q.x), mx)) * step(s.y, cx) * step(s.x, .58) * step(.5, abs(m.x))); tinta = max(tinta, (1. - smoothstep(.0014 * largo, .0014 * largo + fwidth(q.y), my)) * step(s.x, cy) * step(s.y, .58) * step(.5, abs(m.y)));
		aceso = 1. - smoothstep(.006, .006 + fwidth(q.x) * 1.5, length(q));
	}
	z = mix(z, vec3(.012), tinta * .93); z = mix(z, vec3(1., .10, .05), aceso);
	// sombra que entra pela beirada quando o olho sai do centro
	vec2 des = olho * 3.2; des *= min(1., mix(.24, 4., mira) / max(length(des), 1e-4)); vec2 c = v_d - des - vai; float so = 1. - smoothstep(.88, 1.05, length(c)); so *= 1. - smoothstep(1.02, 1.10, length(q)); z *= so; z *= 1. - .55 * smoothstep(.72, 1., r);
	vec3 o = mix(mix(z, z * (capa * .5 + .62), .22), z, mira);
	// reflexos do tratamento da lente
	vec2 h = v_d + frente * 2.5 + vai * .6; float arco = smoothstep(.10, 0., abs(length(h - vec2(.18, -.34)) - 1.16)) * smoothstep(.2, 1., v_d.y + .35), pinta = exp(-26. * dot(h - vec2(-.44, .50), h - vec2(-.44, .50)));
	o += capa * (arco * mix(.13, .07, mira) + .12 * pow(r, 7.) * mix(1., .45, mira)) + vec3(.9, .95, 1.) * pinta * mix(.16, .035, mira);
	float v = dot(v_d, vec2(.8, .6)) - mix(-1.9, 1.9, brilho); o += (capa * .5 + .35) * exp(-9. * v * v) * .55 * step(.001, brilho) * step(brilho, .999);
	ALBEDO = o * (1. - smoothstep(.955, .995, r));
}
