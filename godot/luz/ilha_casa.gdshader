shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled;
// Todas as construções da ilha num material só: cada canto da malha traz o número da sua tinta, e a tabela diz a cor e a camada da textura.
#include "res://luz/ilha.gdshaderinc"
uniform sampler2DArray t_cor : filter_linear_mipmap_anisotropic, repeat_enable; // cor sem tinta; no quarto canal, quanto a tinta pega
uniform sampler2DArray t_nr : filter_linear_mipmap, repeat_enable; // relevo e aspereza
uniform sampler2D t_luz : filter_linear, repeat_disable;
uniform sampler2D t_sujo : filter_linear_mipmap, repeat_enable; // mancha do tempo e escorrido de chuva
uniform samplerCube t_reflexo : filter_linear_mipmap;
uniform vec4 tinta[80]; // cor e camada da textura
uniform int fio = -1; // a tinta dos fios: de longe eles engrossam para não virar tracejado
uniform vec4 camada[28]; // metal, quanto suja, quanto escorre, quanto clareia
varying vec3 v_n; varying vec3 v_p; varying vec3 v_tinta; varying flat vec4 v_tipo; varying flat float v_cam; varying flat float v_assada;
void vertex() {
	v_p = VERTEX; v_n = NORMAL; v_assada = step(127.5, CUSTOM0.x); int i = int(CUSTOM0.x + .5 - 128. * v_assada); vec4 q = tinta[i]; if (i == fio) { VERTEX += NORMAL * max(0., 1.3 * distance(VERTEX, CAMERA_POSITION_WORLD) / (PROJECTION_MATRIX[1][1] * VIEWPORT_SIZE.y) - .009); }
	v_tinta = q.rgb; v_cam = q.w; v_tipo = camada[int(q.w + .5)];
}
void fragment() {
	vec4 t = texture(t_cor, vec3(UV, v_cam)); vec3 c = (linear(t.rgb) + v_tinta * (t.a * t.a * 1.25)) * v_tipo.w, r = texture(t_nr, vec3(UV, v_cam)).rgb, liso = normalize(v_n);
	vec2 m = r.xy * 2. - 1.; vec3 q = vec3(m, sqrt(max(0., 1. - dot(m, m)))), n = normalize(mat3(INV_VIEW_MATRIX) * (TANGENT * q.x + BINORMAL * q.y + NORMAL * q.z));
	float piso = step(.6, abs(liso.y)); vec2 s = texture(t_sujo, mix(vec2(v_p.x + v_p.z, -v_p.y), v_p.xz, piso) * .09).rg;
	c *= mix(vec3(1.), mix(vec3(.42, .39, .35), vec3(1.16, 1.13, 1.08), s.r), v_tipo.y) * (1. - v_tipo.z * s.g * (1. - piso));
	vec3 v = normalize(CAMERA_POSITION_WORLD - v_p); Sup u = superficie(c, v_tipo.x, r.z, n, liso, v);
	vec3 luz = lugar(mix(COLOR, textureLod(t_luz, UV2, 0.), v_assada));
	vec3 rr = normalize(mix(reflect(-v, n), n, u.rug * u.rug * u.rug * u.rug)), rf = textureLod(t_reflexo, rr, max(0., 5. * u.rug * (2. - u.rug) - 2.)).rgb * min(1.2, dot(luz, OLHO) * 1.92);
	ALBEDO = saida(ilumina(u, v_p, luz, liso, rf, 1., vec4(0.), mat3(1.), 1.), -VERTEX.z);
}
