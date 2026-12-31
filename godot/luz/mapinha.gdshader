shader_type canvas_item;
// Minimapa que gira com a pessoa, com o recorte dos cantos e a beirada sumindo.
uniform sampler2D planta : filter_linear_mipmap, repeat_disable;
uniform vec2 centro = vec2(.5); uniform vec2 tam = vec2(78., 64.); uniform float giro = 0.; uniform float alcance = 17.; uniform vec2 lado = vec2(200., 160.); uniform vec4 fundo : source_color = vec4(.035, .055, .075, .62);
void fragment() {
	vec2 p = (UV - .5) * lado / lado.y * 2. * alcance; float c = cos(giro), s = sin(giro); p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
	vec2 u = centro + p / tam; vec4 t = texture(planta, u); t *= step(0., u.x) * step(u.x, 1.) * step(0., u.y) * step(u.y, 1.);
	vec2 q = abs(UV - .5) * lado; float d = max(max(q.x - lado.x * .5, q.y - lado.y * .5), 0.); vec2 k = UV * lado; float corte = 14.;
	float a = step(corte, k.x + k.y) * step(corte, (lado.x - k.x) + (lado.y - k.y)); float beira = smoothstep(0., 16., min(min(k.x, lado.x - k.x), min(k.y, lado.y - k.y)));
	COLOR = vec4(mix(fundo.rgb, t.rgb, t.a), mix(fundo.a, .96, t.a * beira)) * vec4(1., 1., 1., a);
}
