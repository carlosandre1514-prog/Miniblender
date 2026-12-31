shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled;
// O chão da ilha: a cor de longe vem de uma foto de cima do terreno; de perto entram capim, terra e areia.
#include "res://luz/ilha.gdshaderinc"
uniform sampler2DArray t_cor : filter_linear_mipmap, repeat_enable;
uniform sampler2DArray t_nr : filter_linear_mipmap, repeat_enable;
uniform sampler2D t_cima : filter_linear_mipmap, repeat_disable;
uniform vec4 folha; // canto (x, z) e lado da foto de cima
uniform vec3 quais; // camadas: capim, terra, areia
uniform vec3 m_capim; uniform vec3 m_terra; uniform vec3 m_areia; // cor média de cada uma
uniform float mar = -3.;
uniform float claro = 1.35;
varying vec3 v_n; varying vec3 v_p; varying vec3 v_w; varying flat float v_lado;
void vertex() { v_p = VERTEX; v_n = NORMAL; v_lado = v_n.y > .66 ? 0. : abs(v_n.x) > abs(v_n.z) ? 1. : 2.; uint k = uint(CUSTOM0.x); v_w = vec3(float(k & 255u), float((k >> 8u) & 255u), float(k >> 16u)) / 255.; } // capim, trilha e areia num número só
void fragment() {
	vec2 pl = v_lado < .5 ? v_p.xz : v_lado < 1.5 ? vec2(v_p.z, -v_p.y) : vec2(v_p.x, -v_p.y); // no barranco a textura sobe com a parede, sem esticar
	vec3 base = linear(texture(t_cima, (v_p.xz - folha.xy) / folha.z, v_lado > .5 ? 3. : 0.).rgb), liso = normalize(v_n); float ar = step(.5, v_w.z), k2 = mix(quais.y, quais.z, ar);
	vec2 q = pl * .5; vec3 a = linear(texture(t_cor, vec3(pl.yx * .4545, quais.x)).rgb) / m_capim, b = linear(texture(t_cor, vec3(q, k2)).rgb) / mix(m_terra, m_areia, ar);
	float h = dot(b, OLHO), w = smoothstep(.25, .75, v_w.x * (1. - ar) + (h - 1.) * -.35); vec3 c = base * mix(b, a, w) * claro; // o capim entra primeiro nos cantos baixos da terra
	vec3 r = texture(t_nr, mix(vec3(q, k2), vec3(pl.yx * .4545, quais.x), step(.5, w))).rgb; vec2 m = r.xy * 2. - 1.; m = mix(vec2(m.x, -m.y), vec2(-m.y, m.x), step(.5, w)); vec3 n = normalize(liso + (v_lado < .5 ? vec3(m.x, 0., m.y) : v_lado < 1.5 ? vec3(0., -m.y, m.x) : vec3(m.x, -m.y, 0.)));
	float molha = smoothstep(mar + .55, mar + .1, v_p.y); c *= 1. - .45 * molha; vec3 v = normalize(CAMERA_POSITION_WORLD - v_p); Sup u = superficie(c, 0., mix(max(r.z, .8), .35, molha), n, liso, v); vec3 luz = lugar(COLOR);
	ALBEDO = saida(ilumina(u, v_p, luz, liso, luz * .5, 1., vec4(0.), mat3(1.), 1.), -VERTEX.z);
}
