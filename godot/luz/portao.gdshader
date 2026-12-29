shader_type canvas_item;
// Portão de aço da doca: duas folhas que se encontram no meio, com frisos, parafusos e a faixa de aviso na beirada.
uniform vec2 lado = vec2(1280., 576.); uniform float fecha : hint_range(0., 1.) = 0.; uniform sampler2D marca : filter_linear_mipmap;
void fragment() {
	vec2 p = UV * lado; float m = lado.x * .5, d = abs(p.x - m), abre = (1. - fecha) * (m + 30.); float x = d - abre; // x: distância até a beirada da folha
	if (x < 0.) { COLOR = vec4(0., 0., 0., .55 * smoothstep(-46., 0., x) * step(.001, fecha)); }
	else {
		float f = fract((x - 34.) / 58.), n = smoothstep(.04, .10, f) * smoothstep(.96, .90, f); vec3 c = mix(vec3(.050, .066, .080), vec3(.112, .140, .162), n);
		c *= .80 + .32 * smoothstep(0., .5, UV.y) * smoothstep(1., .5, UV.y); c += .045 * smoothstep(.10, .16, f) * smoothstep(.26, .16, f);
		float h = abs(fract(p.y / 144.) - .5) * 144.; c = mix(c, c * .52, smoothstep(2.2, 1.2, h)); // emendas
		vec2 q = vec2((f - .5) * 58., (fract(p.y / 144. + .5) - .5) * 144.); float r = length(vec2(q.x, abs(q.y) - 14.)); c = mix(c, vec3(.20, .235, .26), smoothstep(4., 3., r)); c = mix(c, vec3(.07), smoothstep(1.6, .8, r));
		if (x < 34.) { float s = step(.5, fract((p.y + (p.x > m ? x : -x)) / 42.)); c = mix(vec3(.052, .056, .06), vec3(1., .69, .11), s) * (.72 + .28 * smoothstep(0., 5., x) * smoothstep(34., 28., x)); }
		// o emblema fica inteiro só com o portão fechado
		vec2 e = (vec2(p.x < m ? m - x : m + x, p.y) - lado * .5) / 230. + .5; float a = e.x > 0. && e.x < 1. && e.y > 0. && e.y < 1. ? texture(marca, e).a : 0.;
		c = mix(c, vec3(1., .70, .12), a * .92); COLOR = vec4(c, 1.);
	}
}
