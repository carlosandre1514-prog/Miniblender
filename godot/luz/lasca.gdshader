shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, cull_back;
#include "res://luz/comum.gdshaderinc"
// lascas de cristal: brilham sozinhas, com a face clareando na beirada
varying vec3 v_n;
void vertex() { v_n = MODELVIEW_NORMAL_MATRIX * NORMAL; }
void fragment() { float b = pow(1. - abs(normalize(v_n).z), 1.5); ALBEDO = noturna(mix(vec3(.52, .30, 1.), vec3(.93, .84, 1.), b)); }
