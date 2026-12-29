shader_type canvas_item;
render_mode blend_mix, unshaded;
// Visão noturna: beirada redonda dos dois tubos, chuvisco e linhas finas.
uniform float aspecto = 2.2;
float ruido(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + fract(TIME) * 61.) * 43758.5453); }
void fragment() {
	vec2 p = (UV - .5) * vec2(aspecto, 1.) * 2.; float l = aspecto - 1.06, d = max(length(vec2(max(abs(p.x) - l, 0.), p.y)), 0.);
	float s = smoothstep(.86, 1.10, d), g = ruido(floor(FRAGCOORD.xy / 2.)), n = (g - .5) * .16;
	COLOR = vec4(mix(vec3(n > 0. ? .35 : 0., n > 0. ? 1. : 0., n > 0. ? .45 : 0.), vec3(0.), s), clamp(abs(n) + s, 0., 1.));
}
