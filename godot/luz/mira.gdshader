shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled, depth_draw_never, blend_premul_alpha;
#include "res://luz/comum.gdshaderinc"
// Vidro da mira holográfica e do ponto vermelho, o mesmo da ferramenta (src/player/mira.ts): película que muda de cor com o ângulo, desenho de luz
// que fica no alvo quando a armação balança, reflexo que corre pelo vidro e a onda do tiro. Aqui dentro tudo é milímetro, medido do eixo da mira.
uniform vec4 visao = vec4(0.);
uniform vec3 eixo = vec3(0.); // o centro do vidro, na arma
uniform vec3 arestas[8]; // cada lado do vidro: para onde olha e a que distância do eixo está
uniform vec3 olho = vec3(0., 0., -105.);
uniform vec3 centro = vec3(0., 0., 7.); // lugar e tamanho do desenho no vidro
uniform vec4 vivo = vec4(0., 1., 1., 99.); // tempo, quanto ligou, força da luz, segundos desde o tiro
uniform vec4 corre = vec4(9., 0., 1., 1.); // onde está a lâmina de reflexo, a força dela, a da película e a do desenho
uniform vec3 cor = vec3(1., .2, .1); uniform vec3 borda = vec3(1., 0., 0.); uniform vec3 pa = vec3(1., .32, .04); uniform vec3 pb = vec3(.1, .2, 1.);
uniform float tapa = .1;
uniform int figura = 1; // 0 ponto, 1 anel, 2 garras
uniform int pele = 0; // 1 escamas, 2 facetas
uniform bool tem_desenho = true;
varying vec2 v_q;
float sorte(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float nevoa(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(sorte(i), sorte(i + vec2(1., 0.)), f.x), mix(sorte(i + vec2(0., 1.)), sorte(i + vec2(1., 1.)), f.x), f.y); }
float caixa(vec2 p, vec2 b, float r) { vec2 d = abs(p) - b + r; return length(max(d, vec2(0.))) + min(max(d.x, d.y), 0.) - r; }
/* escamas em fileiras: o fio de cada uma e um tom sorteado */
vec2 escamas(vec2 p) { float r = floor(p.y); for (int k = 0; k < 2; k++) { float R = r - float(k), m = .5 * mod(R, 2.); vec2 c = vec2(floor(p.x - m) + .5 + m, R + 1.); float d = length((p - c) * vec2(1., .62)); if (d < .62) { return vec2(smoothstep(.42, .60, d), sorte(c)); } } return vec2(1., .5); }
/* facetas de pedra: triângulos, com o fio e o tom de cada um */
vec2 facetas(vec2 p) { vec2 u = vec2(p.x + p.y * .57735, p.y * 1.1547), i = floor(u), f = u - i; float s = step(1., f.x + f.y); vec3 b = s < .5 ? vec3(f, 1. - f.x - f.y) : vec3(1. - f, f.x + f.y - 1.); return vec2(smoothstep(.09, 0., min(b.x, min(b.y, b.z))), sorte(i + s * 17.)); }
/* o desenho de luz, com o aro de raio 1. l: 0 apagado, 1 inteiro; ele se fecha na frente do olho */
float desenho(vec2 q, float l) {
	float r = length(q), a = smoothstep(.05, .60, l), b = smoothstep(.30, .85, l), c = smoothstep(.55, 1., l); vec2 e = abs(q); if (e.y > e.x) { e = e.yx; }
	if (figura == 0) { return r - c; }
	float aro = max(abs(r - 1.) - (figura == 1 ? .078 : .056), (abs(atan(q.x, q.y)) / 3.14159 - a) * r * 2. - .001);
	if (figura == 1) { float t = caixa(e - vec2(1.20 + (1. - b) * .8, 0.), vec2(.46 * b, .074), .03); return min(min(aro, b > 0. ? t : 9.), r - .205 * c + (1. - c) * .02); }
	float x = e.x - (1. - b) * .9, w = mix(.030, .082, clamp((x - .32) / .62, 0., 1.)), t = caixa(vec2(x - .86, e.y), vec2(.54 * b, w), .026);
	return min(min(aro, b > 0. ? t : 9.), caixa(q, vec2(.215 * c), .07 * c) + (1. - c) * .02);
}
/* a mesma força em qualquer hora do dia: a luz da mira não depende de quanto a vista abriu */
vec3 acesa(vec3 c) { return tela(cor_viva(c * (.7 / g_amb.w))); }
void vertex() {
	v_q = (VERTEX.zy - eixo.zy) * 1000.; vec4 p = PROJECTION_MATRIX * (MODELVIEW_MATRIX * vec4(VERTEX, 1.));
	if (visao.x > .5) { float n = sign(PROJECTION_MATRIX[3][2]); p.xy *= visao.y; p.z = n * min(mix(p.w, n * p.z, .12), p.w * .99999); }
	POSITION = p;
}
void fragment() {
	float beira = 1e3; vec2 lado = vec2(0.); for (int i = 0; i < 8; i++) { float d = arestas[i].z - dot(arestas[i].xy, v_q); if (d < beira) { beira = d; lado = arestas[i].xy; } }
	vec3 D = normalize(vec3(v_q, 0.) - olho); float t = vivo.x, reto = abs(D.z), desde = vivo.w;
	/* película: a cor depende da espessura da camada e do caminho que a luz faz dentro dela */
#ifdef SOMBRA_LEVE
	float esp = .68 + .011 * v_q.y + .16 * exp(-beira / 2.4);
#else
	float esp = .60 + .16 * nevoa(v_q * .13 + vec2(t * .035, -t * .021)) + .05 * nevoa(v_q * .5 - t * .06) + .011 * v_q.y + .16 * exp(-beira / 2.4);
#endif
	float fase = esp * sqrt(max(1. - (1. - reto * reto) / 2.1, 0.)), anda = .5 + .5 * cos(6.28318 * fase * 2.5 + v_q.x * .10 - v_q.y * .05), meia = 4. * anda * (1. - anda);
	vec3 pel = mix(pa, pb, smoothstep(.10, .90, anda)), viva = max(pa, pb); viva *= mix(vec3(1.), vec3(1., .35, 1.), step(viva.g, max(viva.r, viva.b))); pel = mix(pel, viva, .55 * meia);
	pel += .16 * pel * cos(6.28318 * (fase * vec3(6.1, 7.3, 8.7)));
	float fio = exp(-beira / .75), larga = exp(-beira / 3.4), rasante = .03 + .97 * pow(1. - reto, 4.);
	/* reflexo: uma lâmina de luz na diagonal, com um fio do lado, que corre quando a arma se mexe */
	float s = dot(v_q, vec2(.809, .588)) / 10. - corre.x, z = max(fwidth(s), .004), lamina = smoothstep(-z, z, s) * exp(-max(s, 0.) * 4.2) + .5 * smoothstep(-z, z, s + .30) * smoothstep(z, -z, s + .19);
	/* a onda do tiro sai do centro e acende o relevo por baixo da película */
	float raio = length(v_q - centro.xy), w = (raio - desde * 130.) / 1.7, onda = exp(-w * w) * exp(-desde * 7.5), v = (raio - vivo.y * 17.) / 2.4, acorda = exp(-v * v) * (1. - smoothstep(.75, 1., vivo.y));
	vec2 rel = pele == 1 ? escamas(v_q / 1.75) : pele == 2 ? facetas(v_q / 2.6) : vec2(0., .5); float relevo = .25 * rel.y + rel.x;
	vec3 luz = pel * (larga * .050 + fio * .10 + rasante * .42 + relevo * (onda * .75 + acorda * .55 + larga * .022) + onda * .10) * corre.z;
	luz += mix(pel, vec3(1.), .5) * lamina * corre.y * (.65 + .35 * rel.y);
	/* chanfro do vidro: um fio claro nos lados que olham para a luz */
	float ch = smoothstep(.20, .06, abs(beira - .34)); luz += mix(pb, vec3(1.), .35) * ch * (.02 + .10 * max(dot(lado, vec2(-.35, .94)), 0.) + .22 * max(-lado.y, 0.)) * corre.z;
	float some = tapa + (1. - tapa) * .62 * exp(-beira / .55); vec3 c = acesa(luz);
	if (tem_desenho) {
		vec2 q = (v_q - centro.xy) / centro.z; float px = .5 * (fwidth(q.x) + fwidth(q.y)), d = desenho(q, vivo.y), f = max(d, 0.);
		/* grão da luz de laser: dança quando o olho sai do lugar */
		float pisca = vivo.y >= 1. ? 1. : step(.34, sorte(vec2(floor(vivo.y * 17.), 3.))), miolo = smoothstep(px, -px, d), cheio = smoothstep(0., max(.045, 2. * px), -d);
		vec3 r = mix(borda, cor, .30 + .70 * cheio) * miolo, h = borda * (.30 * exp(-f / .055) + .085 * exp(-f / .24) + .020 * exp(-f / .95));
#ifndef SOMBRA_LEVE
		r *= mix(1., .74 + .52 * nevoa(q * 21. + olho.xy * 1.6 + t * .5), .55);
		h += borda * vec3(1., .30, .22) * smoothstep(px, -px, desenho(q * 1.012 - vec2(.105, -.045), vivo.y)) * .055; // segunda reflexão, na espessura do vidro
#endif
		if (figura == 0) { float g = abs(sin(atan(q.y, q.x) * 3. + .5)); h += cor * .10 * exp(-g * 9.) * exp(-raio / centro.z * .42) * smoothstep(.5, 1.5, length(q)); }
		float k = corre.w * vivo.z * pisca * (D.z > 0. ? 1. : .16); r = acesa((r + h) * k); float cobre = miolo * min(1., k) * .88; // no claro o desenho tapa o fundo, e a cor dele não lava
		c = c * (1. - cobre) + r; some = mix(some, 1., cobre);
	}
	ALBEDO = noturna(c); ALPHA = clamp(some, 0., 1.);
}
