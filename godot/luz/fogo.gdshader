shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, blend_add, depth_draw_never, cull_disabled;
#include "res://luz/comum.gdshaderinc"
// fogo na boca do cano: em cima da imagem as estrelas, embaixo as línguas; a cor entra aqui
uniform sampler2D t_fogo : filter_linear_mipmap, repeat_disable;
uniform vec3 borda; uniform vec3 meio; uniform vec3 miolo; uniform vec4 jeito = vec4(1., 0., 0., 1.); // tamanho, giro, desenho, força
uniform float cara = 1.; // 1 de frente para quem olha
void vertex() {
	if (cara > .5) { vec3 o = (MODELVIEW_MATRIX * vec4(0., 0., 0., 1.)).xyz; float c = cos(jeito.y), s = sin(jeito.y); POSITION = PROJECTION_MATRIX * vec4(o + vec3(mat2(vec2(c, s), vec2(-s, c)) * VERTEX.xy * jeito.x, 0.), 1.); }
	else { POSITION = PROJECTION_MATRIX * (MODELVIEW_MATRIX * vec4(VERTEX * jeito.x, 1.)); }
}
void fragment() {
	vec2 c = UV * 2. - 1.; float r = dot(c, c), f;
	if (cara > .5) { vec2 q = c * 1.7; f = max(abs(q.x), abs(q.y)) < 1. ? textureLod(t_fogo, vec2((q.x * .5 + .5 + jeito.z) * .25, q.y * .25 + .25), 0.).r : 0.; }
	else { f = textureLod(t_fogo, vec2((clamp(UV.x, .01, .99) + jeito.z) * .25, .5 + UV.y * .5), 0.).r; }
	vec3 o = mix(borda, meio, smoothstep(.02, .5, f)); o = mix(o, miolo, smoothstep(.45, .85, f)) * pow(f, .8) * 1.25;
	if (cara > .5) { float h = max(0., 1. - r); o += meio * h * h * h * .34; }
	ALBEDO = noturna(tela(max(o * jeito.w, vec3(0.))));
}
