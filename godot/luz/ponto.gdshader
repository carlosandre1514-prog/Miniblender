shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled, depth_draw_never, blend_premul_alpha;
#include "res://luz/comum.gdshaderinc"
// Pontos de luz da mira de ferro: a cápsula que brilha na massa e na alça. A folha fica sempre de frente para o olho; o ponto ocupa um quarto dela.
uniform vec4 visao = vec4(0.); uniform float forca = 1.;
varying vec3 v_cor;
void vertex() {
	v_cor = linear(COLOR.rgb); vec4 c = MODELVIEW_MATRIX * vec4(VERTEX, 1.); float px = -c.z / (PROJECTION_MATRIX[1][1] * VIEWPORT_SIZE.y); c.xy += (UV * 2. - 1.) * max(UV2.x, 2.2 * px) * 4.; // nunca menor que um pontinho na tela
	vec4 p = PROJECTION_MATRIX * c;
	if (visao.x > .5) { float n = sign(PROJECTION_MATRIX[3][2]); p.xy *= visao.y; p.z = n * min(mix(p.w, n * p.z, .12), p.w * .99999); }
	POSITION = p;
}
void fragment() {
	float r = length(UV * 2. - 1.) * 4., m = smoothstep(1.12, .80, r); if (r > 4.) { discard; }
	vec3 c = (mix(v_cor, vec3(1.), .5 * smoothstep(.95, .15, r)) * m * 1.5 + v_cor * .22 * exp(-r * .95) * smoothstep(4., 2.2, r)) * forca;
	ALBEDO = noturna(tela(cor_viva(c * (.7 / g_amb.w)))); ALPHA = m * min(1., forca);
}
