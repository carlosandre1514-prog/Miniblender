shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled;
// A distância até o sol em dois bytes: desenhada uma vez, quando o mapa abre, vira a sombra dele.
uniform sampler2D t_folha : filter_linear_mipmap, repeat_disable;
uniform float folha = 0.; uniform float fundo = 300.;
void fragment() {
	if (folha > .5 && texture(t_folha, UV).a < .42) { discard; }
	float z = floor(clamp(-VERTEX.z / fundo, 0., 1.) * 65535.), a = floor(z / 256.); vec2 v = vec2(a, z - a * 256.) / 255.;
	ALBEDO = vec3(v, 0.);
}
