shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled, depth_draw_never;
// Alambrado do campo e rede do gol: o desenho é feito aqui, sem textura; de longe vira um véu.
#include "res://luz/ilha.gdshaderinc"
varying vec3 v_p; varying vec3 v_n; varying float v_rede;
void vertex() { v_p = VERTEX; v_n = NORMAL; v_rede = CUSTOM0.x; }
void fragment() {
	vec2 q = v_rede > .5 ? UV * 8. : UV * mat2(vec2(10., 10.), vec2(10., -10.)); vec2 f = fwidth(q), d = abs(fract(q) - .5), w = vec2(v_rede > .5 ? .035 : .05); vec2 k = clamp((w - (.5 - d)) / max(f, vec2(1e-4)) + .5, vec2(0.), vec2(1.)); float longe = clamp(max(f.x, f.y) * 1.4 - .3, 0., 1.), a = mix(max(k.x, k.y), 2. * w.x, longe);
	vec3 n = normalize(v_n) * (FRONT_FACING ? 1. : -1.), v = normalize(CAMERA_POSITION_WORLD - v_p); Sup u = superficie(vec3(.55), 0., .5, n, n, v); vec3 luz = lugar(COLOR);
	ALBEDO = saida(ilumina(u, v_p, luz, n, luz * .5, 1., vec4(0.), mat3(1.), 1.), -VERTEX.z); ALPHA = a;
}
