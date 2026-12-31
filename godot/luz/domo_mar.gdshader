shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled, depth_draw_never;
// Céu e mar numa tacada: abaixo do horizonte, cada ponto da tela acha onde a vista fura a água. Não há malha de mar nem borda.
#include "res://luz/comum.gdshaderinc"
uniform sampler2D t_ceu : filter_linear, repeat_enable;
uniform sampler2D t_onda : filter_linear_mipmap_anisotropic, repeat_enable; // xy: inclinação da onda; z: espuma
uniform sampler2D t_fundo : filter_linear, repeat_disable; // fundura em volta da ilha: 0 é terra firme, 0,03 a praia, 1 a oito metros
uniform float mar = -3.;
varying vec3 v_d;
void vertex() { v_d = VERTEX; vec4 p = PROJECTION_MATRIX * vec4(mat3(VIEW_MATRIX) * VERTEX, 1.); p.z = -sign(PROJECTION_MATRIX[3][2]) * p.w * .99999; POSITION = p; }
vec3 ceu(vec3 d) { vec3 q = textureLod(t_ceu, vec2(atan(d.x, d.z) / TAU + .5, .5 - asin(clamp(d.y, -1., 1.)) / PI), 0.).rgb; q *= q; return q / (1.0005 - q); }
void fragment() {
	vec3 d = normalize(v_d), o = ceu(vec3(d.x, max(d.y, 0.), d.z));
	if (d.y < -.0008) {
		vec3 c = CAMERA_POSITION_WORLD; float t = max(.05, c.y - mar) / -d.y; vec2 p = c.xz + d.xz * t, b = abs(p) / 128.; float fu = max(b.x, b.y) < 1. ? texture(t_fundo, p / 256. + .5).r : 1., s = TIME, terra = smoothstep(.014, .004, fu); fu = max(0., (fu - .03) / .97);
		vec3 w1 = texture(t_onda, p * .071 + s * vec2(.011, .017)).xyz, w2 = texture(t_onda, p.yx * .19 - s * vec2(.023, .012)).xyz; vec2 m = (w1.xy + w2.xy - 1.) * (.42 / (1. + t * .012)); vec3 n = normalize(vec3(m.x, 1., m.y));
		float f = .02 + .98 * pow(1. - max(0., dot(-d, n)), 5.); f = min(f, .85); vec3 r = reflect(d, n); r.y = abs(r.y); float z = 1. - exp(-fu * 5.);
		vec3 agua = mix(vec3(.105, .24, .19), mix(vec3(.03, .12, .125), vec3(.010, .04, .058), smoothstep(.45, 1., z)), smoothstep(0., .5, z)), sol = g_sol.rgb / PI; vec3 luz = vec3(.5, .55, .62) * g_amb.rgb + sol * (g_sol_d.y * .75);
		vec3 a = agua * luz * (1. - f) + ceu(normalize(vec3(r.x, r.y + .02, r.z))) * f + sol * 26. * pow(max(0., dot(r, g_sol_d.xyz)), 420.) * f * 3.;
		float onda = .5 + .5 * sin(fu * 95. + s * .9 + w1.x * 7.), e = smoothstep(.16, .0, fu) * smoothstep(.38, .72, w2.z * .6 + w1.z * .4 + onda * .22) + smoothstep(.022, .004, fu) * .8; a = mix(a, luz * 1.1, clamp(e, 0., .92));
		a = mix(a, vec3(.05, .05, .028) * luz, terra); // fresta entre as plantas da ilha: aparece chão, não água
		o = mix(a, o, smoothstep(160., 1500., t));
	}
#ifdef CRU
	ALBEDO = sqrt(o / (1. + o));
#else
	ALBEDO = noturna(tela(aces(o)));
#endif
}
