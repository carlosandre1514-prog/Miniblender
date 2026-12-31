shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled;
// Mata: cartões com a foto das folhas. A luz é por cacho e já foi assada; aqui só se junta o sol da hora, o vento e a distância.
#include "res://luz/ilha.gdshaderinc"
uniform sampler2D t_folha : filter_linear_mipmap, repeat_disable;
uniform sampler2D t_cacho : filter_nearest, repeat_disable; // luz do lugar; no quarto canal, sol (4 bits altos) e lâmpada (4 baixos)
uniform float alcance = 0.; // capim: some aos poucos até aqui (metros)
uniform float ganho = 1.15;
uniform float relogio; // para parar o vento nas fotos
varying vec3 v_luz;
void vertex() {
	uint q = uint(CUSTOM0.x); float claro = float((q >> 8u) & 255u) / 212.5, mole = float(q >> 16u) / 255.; // cacho, quanto o próprio cartão clareia e quanto o vento leva, num número só
	int i = int(CUSTOM1.x + .5) + int(q & 255u); vec4 l = texelFetch(t_cacho, ivec2(i & 511, i >> 9), 0); int k = int(l.a * 255. + .5); float sol = float(k >> 4) / 15., lam = float(k & 15) / 15.; lam *= lam;
	vec3 a = abre_luz(l.rgb), n = normalize(NORMAL), v = normalize(CAMERA_POSITION_WORLD - VERTEX); float d = dot(n, g_sol_d.xyz), costas = pow(max(0., dot(-v, g_sol_d.xyz)), 3.);
	v_luz = (a * clareia(a) * g_amb.rgb * 1.1 + POSTE * (lam / (1.004 - lam) * g_sol_d.w) + g_sol.rgb * (sol * (.5 * clamp(d * .7 + .3, 0., 1.) + .1 + .35 * costas) / PI * 1.6)) * claro;
	float t = TIME + relogio, f = VERTEX.x * .35 + VERTEX.z * .27; VERTEX += vec3(sin(t * 1.3 + f) + .5 * sin(t * 3.1 + f * 2.3), .2 * sin(t * 2.2 + f), cos(t * 1.1 + f * 1.4)) * (.05 * mole);
	if (alcance > 0.) { float e = clamp((alcance - distance(CAMERA_POSITION_WORLD.xz, VERTEX.xz)) / 5., 0., 1.); VERTEX.y -= (1. - e) * 1.2 * step(.4, mole); }
}
void fragment() {
	vec4 c = texture(t_folha, UV); if (c.a < .42) { discard; }
	ALBEDO = saida(linear(c.rgb) * v_luz * ganho, -VERTEX.z);
}
