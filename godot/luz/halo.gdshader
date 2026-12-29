shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, blend_add, depth_draw_never, cull_disabled;
#include "res://luz/comum.gdshaderinc"
// brilho em volta das lâmpadas, sempre de frente para quem olha
varying vec3 v_c;
void vertex() { v_c = COLOR.rgb; vec3 o = (MODELVIEW_MATRIX * vec4(0., 0., 0., 1.)).xyz; POSITION = PROJECTION_MATRIX * vec4(o + vec3(VERTEX.xy, 0.), 1.); }
void fragment() { float r = length(UV * 2. - 1.), a = r < .12 ? mix(1., .55, r / .12) : r < .35 ? mix(.55, .16, (r - .12) / .23) : mix(.16, 0., min(1., (r - .35) / .65)); ALBEDO = noturna(tela(aces(v_c * 4.))) * a * min(1., g_sol_d.w); }
