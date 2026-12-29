shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, blend_mix, depth_draw_never, cull_disabled;
#include "res://luz/comum.gdshaderinc"
// fumaça e poeira: bolas macias de frente para quem olha. Dado de cada uma: giro, transparência, desenho; a cor vem com ela
uniform sampler2D t_fumo : filter_linear_mipmap, repeat_disable;
uniform vec3 luz = vec3(1.);
varying vec4 v_d; varying vec3 v_c;
void vertex() {
	v_d = INSTANCE_CUSTOM; v_c = COLOR.rgb; float t = length(MODEL_MATRIX[0].xyz), c = cos(v_d.x), s = sin(v_d.x);
	vec3 o = (VIEW_MATRIX * vec4(MODEL_MATRIX[3].xyz, 1.)).xyz; vec2 p = mat2(vec2(c, s), vec2(-s, c)) * VERTEX.xy; v_d.y *= smoothstep(.08, .7, -o.z);
	POSITION = PROJECTION_MATRIX * vec4(o + vec3(p * t, 0.), 1.);
}
void fragment() { float a = texture(t_fumo, vec2((UV.x + floor(v_d.z)) * .25, UV.y)).r; ALBEDO = noturna(tela(aces(linear(v_c) * luz))); ALPHA = a * v_d.y; }
