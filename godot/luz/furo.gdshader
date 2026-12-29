shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, blend_mix, depth_draw_never, cull_back;
#include "res://luz/comum.gdshaderinc"
// marca de bala colada na superfície: quatro desenhos (concreto, metal, madeira, saco); a luz é a do lugar
uniform sampler2D t_furo : filter_linear_mipmap, repeat_disable;
varying vec4 v_d; varying vec3 v_l;
void vertex() { v_d = INSTANCE_CUSTOM; v_l = COLOR.rgb; vec4 p = MODELVIEW_MATRIX * vec4(VERTEX, 1.); p.xyz *= .9975; POSITION = PROJECTION_MATRIX * p; VERTEX = p.xyz; }
void fragment() { vec4 t = texture(t_furo, vec2((UV.x + floor(v_d.x)) * .25, UV.y)); ALBEDO = saida(linear(t.rgb) * v_l, -VERTEX.z); ALPHA = t.a * v_d.y; }
