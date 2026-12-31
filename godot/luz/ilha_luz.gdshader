shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled;
// O vidro aceso dos refletores e das luminárias
#include "res://luz/ilha.gdshaderinc"
void fragment() { ALBEDO = saida(lugar(COLOR) * .8 + vec3(1., .9, .72) * (.05 + 7. * g_sol_d.w), -VERTEX.z); }
