shader_type canvas_item;
render_mode unshaded, blend_mix;
// com o olho na luneta, o que fica fora dela escurece e perde o foco
uniform sampler2D t_tela : hint_screen_texture, filter_linear, repeat_disable;
uniform float forca = 0.; uniform float raio = .5; uniform float aspecto = 2.; uniform float macio = 1.;
void fragment() {
	vec2 p = (UV - .5) * vec2(aspecto, 1.) * 2.; float r = length(p), k = forca * smoothstep(raio * .98, raio * 1.35, r), e = mix(1., .60 - .24 * smoothstep(.6, 1.6, r), k);
	if (macio > .5) {
		vec3 s = texture(t_tela, SCREEN_UV).rgb; float w = 1.; float g = fract(52.9829189 * fract(dot(FRAGCOORD.xy, vec2(.06711056, .00583715)))) * 6.2831853;
		if (k > .01) { for (int i = 0; i < 9; i++) { float a = float(i) * 2.399963 + g, d = sqrt((float(i) + .5) / 9.); s += texture(t_tela, SCREEN_UV + vec2(cos(a) / aspecto, sin(a)) * d * k * .017).rgb; w += 1.; } }
		COLOR = vec4(s / w * e, 1.);
	} else { COLOR = vec4(0., 0., 0., 1. - e); }
}
