shader_type canvas_item;
render_mode unshaded, blend_mix;
// Com o olho na mira, o que está perto do rosto (a alça, a caixa da arma, os braços) sai de foco; a massa e o mapa continuam nítidos.
uniform sampler2D t_tela : hint_screen_texture, filter_linear, repeat_disable;
uniform sampler2D t_perto : filter_linear, repeat_disable; // quanto cada ponto da arma está fora de foco
uniform float forca = 0.; uniform float aspecto = 2.; uniform float raio = .012;
void fragment() {
	vec2 e = vec2(raio / aspecto, raio) * forca, u = SCREEN_UV; float m = texture(t_perto, u).r;
	float volta = max(max(texture(t_perto, u + e * .7).r, texture(t_perto, u - e * .7).r), max(texture(t_perto, u + vec2(e.x, -e.y) * .7).r, texture(t_perto, u + vec2(-e.x, e.y) * .7).r));
	if (max(m, volta) < .04) { discard; }
	float g = fract(52.9829189 * fract(dot(FRAGCOORD.xy, vec2(.06711056, .00583715)))) * 6.2831853; vec4 s = vec4(texture(t_tela, u).rgb, 1.);
	for (int i = 0; i < 14; i++) {
		float a = float(i) * 2.399963 + g, r = sqrt((float(i) + .5) / 14.); vec2 o = vec2(cos(a), sin(a)) * r * e; float c = texture(t_perto, u + o).r;
		s += vec4(texture(t_tela, u + o).rgb, 1.) * smoothstep(r - .18, r + .18, max(c, m)); // cada ponto só alcança até onde ele mesmo borra
	}
	COLOR = vec4(s.rgb / s.a, 1.);
}
