shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled, blend_mix;
// Vidro das miras sem aumento: o desenho aceso fica parado no infinito, na direção do cano, e não no vidro. Mexendo a cabeça ele não sai do lugar.
global uniform vec4 g_noite;
uniform vec4 visao = vec4(0.); uniform float tipo = 1.; uniform vec3 fundo = vec3(.42, .62, .70);
varying vec3 v_oc; varying vec2 v_d;
void vertex() {
	v_oc = (CAMERA_POSITION_WORLD - (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz) * mat3(MODEL_MATRIX); v_d = UV; vec4 p = PROJECTION_MATRIX * (MODELVIEW_MATRIX * vec4(VERTEX, 1.));
	if (visao.x > .5) { float n = sign(PROJECTION_MATRIX[3][2]); p.xy *= visao.y; p.z = n * min(mix(p.w, n * p.z, .12), p.w * .99999); }
	POSITION = p;
}
float bola(float r, float l, float w) { return 1. - smoothstep(l - w * .5, l + w, r); }
void fragment() {
	vec3 d = -normalize(v_oc); vec2 q = d.zy / max(.02, abs(d.x)); float r = length(q), w = max(fwidth(q.x), fwidth(q.y)), a = 0.;
	if (d.x > .3) {
		if (tipo < 1.5) { a = bola(r, max(.0021, w * .9), w); a = max(a, .30 * exp(-r * r * 40000.)); }
		else if (tipo < 2.5) { a = max(bola(abs(q.x), .00075, w) * step(-.021, q.y) * step(q.y, -.0045), bola(abs(q.y), .00075, w) * step(.0045, abs(q.x)) * step(abs(q.x), .016)); float f = abs(q.x) + q.y * .9; a = max(a, bola(abs(f), .0009, w) * step(-.0062, q.y) * step(q.y, .001)); a = max(a, .16 * exp(-r * r * 30000.)); }
		else { a = max(bola(r, max(.0014, w * .8), w), bola(abs(r - .0205), .0008, w)); vec2 s = abs(q); a = max(a, bola(min(s.x, s.y), .0008, w) * step(.018, max(s.x, s.y)) * step(max(s.x, s.y), .0255)); a = max(a, .14 * exp(-r * r * 26000.)); }
	}
	float fre = pow(1. - abs(d.x), 2.), beira = smoothstep(.80, 1., length(v_d)); vec3 aceso = tipo > 2.5 ? vec3(1., .10, .045) : vec3(1., .07, .035); aceso = mix(aceso, vec3(1., .62, .5), clamp(a - .75, 0., 1.) * .9);
	vec3 vidro = fundo * (.35 + .65 * fre); float av = clamp(.045 + .30 * fre + .16 * beira, 0., .5);
	if (g_noite.x > .5) { aceso = vec3(.1725, 1., .3843); vidro = vec3(.1725, 1., .3843) * .3; }
	ALPHA = clamp(a + av * (1. - a), 0., 1.); ALBEDO = mix(vidro, aceso, clamp(a / max(ALPHA, 1e-4), 0., 1.));
}
