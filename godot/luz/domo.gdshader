shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled, depth_draw_never;
#include "res://luz/comum.gdshaderinc"
uniform sampler2D t_ceu : filter_linear, repeat_enable;
varying vec3 v_d;
void vertex() { v_d = VERTEX; vec4 p = PROJECTION_MATRIX * vec4(mat3(VIEW_MATRIX) * VERTEX, 1.); p.z = -sign(PROJECTION_MATRIX[3][2]) * p.w * .99999; POSITION = p; }
void fragment() { vec3 d = normalize(v_d); vec2 u = vec2(atan(d.x, d.z) / TAU + .5, .5 - asin(clamp(d.y, -1., 1.)) / PI); vec3 q = textureLod(t_ceu, u, 0.).rgb; q *= q; ALBEDO = noturna(tela(aces(q / (1.0005 - q)))); }
