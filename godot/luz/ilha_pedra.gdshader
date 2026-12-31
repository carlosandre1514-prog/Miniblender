shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled;
// Paredões e pedras: cor e relevo próprios, assados do modelo cheio, com o grão da rocha por cima para quem chega perto.
#include "res://luz/ilha.gdshaderinc"
uniform sampler2D t_pedra : filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D t_relevo : filter_linear_mipmap, repeat_disable;
uniform sampler2DArray t_cor : filter_linear_mipmap, repeat_enable;
uniform sampler2DArray t_nr : filter_linear_mipmap, repeat_enable;
uniform float qual; uniform vec3 media; uniform float claro = 1.25;
varying vec3 v_n; varying vec3 v_p;
void vertex() { v_p = VERTEX; v_n = NORMAL; }
void fragment() {
	vec3 liso = normalize(v_n), r = texture(t_relevo, UV).rgb; vec2 g = UV * 70., m = r.xy * 2. - 1. + (texture(t_nr, vec3(g, qual)).xy * 2. - 1.) * .8; vec3 c = linear(texture(t_pedra, UV).rgb) * mix(vec3(1.), linear(texture(t_cor, vec3(g, qual)).rgb) / media, .75) * claro;
	vec3 q = vec3(m, sqrt(max(.05, 1. - dot(m, m)))), n = normalize(mat3(INV_VIEW_MATRIX) * (TANGENT * q.x + BINORMAL * q.y + NORMAL * q.z)), v = normalize(CAMERA_POSITION_WORLD - v_p); Sup u = superficie(c, 0., .85, n, liso, v); vec3 luz = lugar(COLOR);
	ALBEDO = saida(ilumina(u, v_p, luz, liso, luz * .5, 1., vec4(0.), mat3(1.), 1.), -VERTEX.z);
}
