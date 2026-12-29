// O cenário: luz assada no desenho próprio (ou no vértice, nas peças pequenas), relevo, sol e reflexo.
#include "res://luz/comum.gdshaderinc"
uniform sampler2D t_cor : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D t_normal : filter_linear_mipmap, repeat_enable;
uniform sampler2D t_orm : filter_linear_mipmap, repeat_enable;
uniform sampler2D t_luz : filter_linear, repeat_disable;
uniform samplerCube t_reflexo : filter_linear_mipmap;
uniform vec4 tinta = vec4(1.);
uniform vec3 emite = vec3(0.);
uniform vec3 tem = vec3(1.); // tem cor, relevo e metal
varying vec3 v_p; varying vec3 v_n;
void vertex() { v_p = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz; v_n = NORMAL; }
void fragment() {
	vec4 c = tinta; if (tem.x > .5) { vec4 t = texture(t_cor, UV); c *= vec4(linear(t.rgb), t.a); }
#ifdef CORTA
	if (c.a < .4) { discard; }
#endif
	float lado = FRONT_FACING ? 1. : -1.; vec3 liso = normalize(v_n) * lado, n = liso, orm = vec3(1., tem.z > .5 ? 1. : .5, 0.);
	if (tem.y > .5) { vec2 m = texture(t_normal, UV).xy * 2. - 1.; vec3 q = vec3(m, sqrt(max(0., 1. - dot(m, m)))); n = normalize(mat3(INV_VIEW_MATRIX) * (TANGENT * q.x + BINORMAL * q.y + NORMAL * q.z)); }
	if (tem.z > .5) { orm = texture(t_orm, UV).rgb; }
	vec3 v = normalize(CAMERA_POSITION_WORLD - v_p); Sup s = superficie(c.rgb, orm.b, orm.g, n, liso, v);
	vec3 luz = abre_luz(mix(COLOR.rgb, textureLod(t_luz, UV2, 0.).rgb, step(.5, COLOR.a))); luz *= clareia(luz) * g_amb.rgb;
	vec3 r = normalize(mix(reflect(-v, n), n, s.rug * s.rug * s.rug * s.rug)), rf = textureLod(t_reflexo, r, max(0., 5. * s.rug * (2. - s.rug) - 1.)).rgb * min(1.2, dot(luz, OLHO) * 1.92);
	vec3 o = ilumina(s, v_p, luz, liso, rf, orm.r, vec4(0.), mat3(1.), 1.) + emite;
	ALBEDO = saida(o, -VERTEX.z);
#ifdef VIDRO
	ALPHA = c.a;
#endif
}
