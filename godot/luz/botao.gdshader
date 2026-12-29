shader_type canvas_item;
// Botão de jogar: metal laranja com os cantos cortados, luz que passa e beirada acesa.
uniform vec2 lado = vec2(318., 104.); uniform float corte = 18.; uniform float baixo = 0.;
void fragment() {
	vec2 p = UV * lado; float d = min(min(p.x, lado.x - p.x), min(p.y, lado.y - p.y)); d = min(d, (p.x + p.y - corte) * .7071); d = min(d, (lado.x - p.x + lado.y - p.y - corte) * .7071);
	vec3 c = mix(vec3(1., .80, .24), vec3(.96, .52, .05), smoothstep(.05, .95, UV.y)); c = mix(c, vec3(1., .93, .62), .5 * smoothstep(.25, 0., UV.y));
	float s = p.x + p.y * .6 - (fract(TIME * .22) * 2.4 - .6) * lado.x; c += vec3(1., .95, .75) * .42 * exp(-s * s / 900.);
	float risca = step(.5, fract((p.x - p.y) / 22.)); c *= 1. - .07 * risca * smoothstep(lado.x * .55, lado.x, p.x);
	c = mix(c, vec3(1., .97, .85), smoothstep(3.2, 1.4, d) * .75); c *= 1. - .22 * baixo;
	COLOR = vec4(c, smoothstep(0., 1.2, d));
}
