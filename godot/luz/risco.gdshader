shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, blend_add, depth_draw_never, cull_disabled;
#include "res://luz/comum.gdshaderinc"
// riscos de luz: rastro da bala e faíscas. Lugar = começo; eixo x = direção e comprimento; tamanho do eixo y = largura
varying vec3 v_c;
void vertex() {
	v_c = COLOR.rgb * COLOR.a; vec3 d = MODEL_MATRIX[0].xyz, p = MODEL_MATRIX[3].xyz + d * UV.x, l = cross(d, CAMERA_POSITION_WORLD - p);
	p += l * (inversesqrt(max(dot(l, l), 1e-12)) * (UV.y - .5) * length(MODEL_MATRIX[1].xyz)); POSITION = PROJECTION_MATRIX * (VIEW_MATRIX * vec4(p, 1.));
}
void fragment() { float a = 1. - abs(UV.y * 2. - 1.); ALBEDO = noturna(v_c) * a * smoothstep(0., .35, UV.x) * smoothstep(1., .9, UV.x); }
