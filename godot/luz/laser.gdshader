shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled, blend_add, depth_draw_never;
// O ponto do laser na parede (cara 1) e o risco no ar (cara 0), que de dia quase não se vê e com a visão noturna vai até o fim.
global uniform vec4 g_noite;
uniform float cara = 1.; uniform float forca = 1.;
void vertex() { if (cara > .5) { MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0] * length(MODEL_MATRIX[0]), INV_VIEW_MATRIX[1] * length(MODEL_MATRIX[0]), INV_VIEW_MATRIX[2], MODEL_MATRIX[3]); } }
void fragment() {
	vec2 q = UV * 2. - 1.; float r = dot(q, q); vec3 c = g_noite.x > .5 ? vec3(.25, 1., .45) : vec3(1., .06, .04);
	float a = cara > .5 ? exp(-r * 11.) * 3. + exp(-r * 4.) * .45 * (1. - smoothstep(.6, 1., r)) : (1. - abs(q.y)) * (g_noite.x > .5 ? .75 : .34) * (1. - UV.x * .55);
	ALBEDO = (c + step(.5, cara) * vec3(.9, .7, .6) * exp(-r * 22.)) * a * forca;
}
