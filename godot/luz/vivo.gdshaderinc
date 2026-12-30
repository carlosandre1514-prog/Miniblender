// Tudo que se mexe: operador, braços, armas e alvos. Recebe a luz do lugar pelos seis lados, reflete o canto do mapa em que está e aceita pintura,
// farda e energia de cristal. Na primeira pessoa a arma tem abertura própria e nunca entra na parede.
#include "res://luz/comum.gdshaderinc"
uniform sampler2D t_cor : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D t_normal : filter_linear_mipmap, repeat_enable;
uniform sampler2D t_orm : filter_linear_mipmap, repeat_enable;
uniform sampler2D t_emite : filter_linear_mipmap, repeat_enable;
uniform samplerCube t_reflexo : filter_linear_mipmap;
uniform samplerCube t_reflexo2 : filter_linear_mipmap;
uniform vec3 reflete = vec3(0., 2., 1.); // passagem de um reflexo para o outro, tamanho do mais nítido, força
uniform vec3 sonda[6];
uniform vec4 perto = vec4(0.);
uniform vec4 visao = vec4(0.); // 1 em primeira pessoa; aumento da arma na tela
uniform vec4 tinta = vec4(1.);
uniform vec3 emite = vec3(0.);
uniform float metal_liso = 0.;
uniform vec4 tem = vec4(1.); // tem cor, relevo e metal nas texturas; w: aspereza sem textura
#ifdef COR_DA_COPIA
varying vec3 v_cor;
#endif
varying vec3 v_p; varying vec3 v_n; varying vec4 v_obj; // v_obj: lugar na arma ou no corpo em descanso; w: parte da roupa
#if defined(TOM) || defined(ROUPA) || defined(CRISTAL)
uniform sampler3D t_ruido : filter_linear, repeat_enable;
vec4 ru(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return texture(t_ruido, (i + f + .5) / 32.); }
#endif
#if defined(ROUPA)
vec4 cel(vec3 i) { return texture(t_ruido, (i + .5) / 32.); }
float corta(float a, float v) { return smoothstep(a - .012, a + .012, v); }
float mancha(vec3 p) { vec3 q = p * vec3(10., 13., 10.); q += (ru(p * 34.).xyz - .5) * .5; vec4 r = ru(q), s = ru(q * 1.25 + 7.7); float t = mix(.66, .33, corta(.55, r.x)); t = mix(t, 1., corta(.66, s.y)); return mix(t, 0., corta(.64, s.z)); }
/* camuflagem em volume, sem emenda: 1 floresta, 2 digital, 3 tigre, 4 nuvem, 5 estilhaço, 6 veios, 7 liso */
float desenho(float d, vec3 p) {
	if (d < 1.5) { return mancha(p); }
	if (d < 2.5) { vec3 g = floor(p * 74.); return mancha(g / 64. + 3.1 + (cel(g).xyz - .5) * .022); }
	if (d < 3.5) { float n = ru(p * vec3(7., 5., 7.)).x, s = sin(p.y * 88. + n * 11. + ru(p * 27.).y * 2.4), k = ru(p * vec3(13., 30., 13.) + 5.).z; return mix(mix(.70, 1., corta(.60, k)), mix(0., .30, corta(.70, k)), corta(.12, s + (k - .5) * 1.5)); }
	if (d < 4.5) { float a = ru(p * vec3(8., 6., 8.)).x * .62 + ru(p * vec3(19., 14., 19.) + 3.).y * .38, t = mix(.34, .86, smoothstep(.30, .70, a)); t = mix(t, .04, corta(.70, ru(p * vec3(16., 34., 16.) + 11.).z)); return mix(t, 1., corta(.74, ru(p * vec3(20., 44., 20.) + 23.).w)); }
	if (d < 5.5) { vec3 a = vec3(dot(p, vec3(9.3, 4.2, 3.1)), dot(p, vec3(-5.1, 8.7, 2.3)), dot(p, vec3(2.2, -4.4, 9.8))) * 1.25, b = a.yzx * 1.18 + a.zxy * .55; float u = cel(floor(a + .5 * floor(a.yzx))).x, w = cel(floor(b) + 9.).y; return w > .72 ? 0. : w > .60 ? .33 : u < .34 ? .33 : u < .72 ? .66 : 1.; }
	if (d < 6.5) { vec3 q = p * 9. + (ru(p * 23.).xyz - .5) * 1.1; float a = abs(ru(q).x - .5), b = abs(ru(q * 1.9 + 13.).y - .5); return max(max(1. - smoothstep(.0, .030, a), .75 * (1. - smoothstep(.0, .030, b))), .16 + .30 * ru(p * 6.).z); }
	return .5;
}
uniform vec3 tons_r[36]; uniform vec4 camo[9]; // quatro tons por parte; força, desenho, tamanho e metal
vec3 roupa(vec3 c, vec4 o, out float metal) {
	int r = int(o.w + .5); vec4 g = camo[r]; metal = 0.; if (g.x <= 0.) { return c; } vec3 a = tons_r[4 * r], b = tons_r[4 * r + 1], d = tons_r[4 * r + 2], e = tons_r[4 * r + 3];
	float l = dot(c, vec3(.3, .59, .11)), s = (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))) / (max(c.r, max(c.g, c.b)) + .02), k = g.x * smoothstep(.62, .30, s * smoothstep(.02, .10, l)), t = pow(clamp(l * 1.5, 0., 1.), .55), u = g.y < .5 ? t : desenho(g.y, o.xyz * g.z);
	vec3 q = u < .33 ? mix(a, b, u / .33) : u < .66 ? mix(b, d, (u - .33) / .33) : mix(d, e, min(1., (u - .66) / .34)); if (g.y >= .5) { q *= mix(.34, 1.34, smoothstep(.08, .92, t)); } metal = g.w * k; return mix(c, q, k);
}
#endif
#ifdef TOM
uniform vec3 tons[4]; uniform vec4 tom = vec4(0., -1., .5, 0.); uniform float claro = 1.; // força, metal, aspereza, desenho
vec3 tonal(float l) { return l < .33 ? mix(tons[0], tons[1], l / .33) : l < .66 ? mix(tons[1], tons[2], (l - .33) / .33) : mix(tons[2], tons[3], min(1., (l - .66) / .34)); }
float acaso(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 pintado(vec3 c, vec2 o) {
	float l = dot(c, vec3(.3, .59, .11)), s = (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))) / (max(c.r, max(c.g, c.b)) + .02), k = tom.x * smoothstep(.62, .30, s * smoothstep(.02, .10, l)); float t = pow(clamp(l * claro, 0., 1.), .55);
	if (tom.w > 2.5) { vec2 p = o * 26.; float w = sin(p.x * .9 + sin(p.y * 1.7) * 1.3) * .5 + .5, q = sin((p.y + sin(p.x * .8) * 1.4) * 2.6); t = t * .35 + mix(.25, .72, smoothstep(-.1, .1, q)) + .22 * smoothstep(.75, .95, q) * w; }
	else if (tom.w > 1.5) { vec2 p = floor(o * 48.), g = floor(o * 16. + 3.); t = t * .30 + .62 * floor(4. * (acaso(p) * .35 + acaso(g) * .65)) / 3.; }
	else if (tom.w > .5) { vec2 p = o * vec2(34., 15.); float q = sin(p.x + p.y * 1.5 + sin(p.y * 2.3 + p.x * .35) * 1.2); t = t * .30 + mix(.05, .60, smoothstep(-.25, .05, q)); }
	return mix(c, tonal(t), k);
}
#endif
#ifdef CRISTAL
global uniform vec4 g_energia; // tempo, respiração, clarão
uniform float pedra = 0.; // 1 na pedra escura, 0 no vidro
uniform vec2 forma = vec2(1., 0.); // quanto do pente já existe; brilho da beira
uniform int folhas = 3;
varying vec3 v_oc; varying vec3 v_nc;
vec3 sorte_c(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float lasca(vec3 p) { vec3 c = p * 120., id = floor(c), f = c - id; float m = 9., h = 0.; for (int x = -1; x <= 1; x++) { for (int y = -1; y <= 1; y++) { for (int z = -1; z <= 1; z++) { vec3 g = vec3(float(x), float(y), float(z)), r = g + sorte_c(id + g) - f; float q = dot(r, r); if (q < m) { m = q; h = sorte_c(id + g + 7.7).x; } } } } return h; }
/* ao mirar, os espinhos de cima e dos lados entram na arma e deixam livre a linha da mira; k: quanto já entraram */
vec3 recolhe(vec3 v, float k) {
	k *= smoothstep(-.36, -.31, v.x) * smoothstep(.31, .27, v.x); float f = smoothstep(-.02, .03, v.x);
	v.y -= max(0., v.y - mix(.030, .033, f)) * .95 * k; v.z -= sign(v.z) * max(0., abs(v.z) - mix(.0165, .021, f)) * .92 * k * smoothstep(-.03, .0, v.y); return v;
}
/* energia por dentro: o olhar dobra na superfície e atravessa folhas de luz no fundo do cristal */
vec3 energia(float luz, vec3 cr, vec2 tela) {
	vec3 n = normalize(v_nc), e = normalize(v_oc); if (dot(n, e) < 0.) { n = -n; } float tt = g_energia.x; vec3 d = refract(-e, n, .64) * .016, g = .35 * vec3(sin(tt * .43), cos(tt * .37), sin(tt * .29));
	float nu = 0., fi = 0., gr = 0., jit = fract(52.9829189 * fract(dot(tela, vec2(.06711056, .00583715)))), k = 1. / float(folhas);
	for (int i = 0; i < folhas; i++) { vec3 q = cr + d * ((float(i) + jit) * k); vec4 a = ru(q * 46. + g), b = ru(q * 118. - g.yzx * 1.7 + (a.xyz - .5) * .9); float nv = smoothstep(.30, .78, a.x), l = 1. - abs(b.x * 2. - 1.), l2 = 1. - abs(b.y * 2. - 1.); nu += nv * k; fi += (pow(l, 9.) + .6 * pow(l2, 13.)) * (.25 + 1.1 * nv) * k; gr += smoothstep(.86, .97, b.z) * smoothstep(.55, .8, b.w) * (.5 + .5 * sin(tt * 2.3 + a.w * 40.)) * k; }
	float go = .5 + .5 * cos((cr.x * 15.7 + (ru(cr * 24.).w - .5) * .8 - tt * .42) * 6.2831853), fre = pow(1. - abs(dot(n, e)), 2.6); go *= go; float m = mix(.3, 1.5, luz) * (g_energia.y + g_energia.z * 1.7), I = (nu * (.5 + .7 * go) + fi * (1.1 + 2.2 * go) + gr * 2.4) * m, hot = clamp(fi * (.9 + 1.6 * go) + gr * 2., 0., 1.);
	return mix(vec3(.17, .018, .92), vec3(.62, .22, 1.05), hot) * I + vec3(.17, .018, .92) * fre * .22 * m;
}
#endif
#ifdef GEMA
/* pedra lapidada, a mesma da ferramenta (src/material/gema.ts e src/render/gema.ts): o olhar entra num poliedro e rebate nas faces por dentro antes de
   sair na direção de alguma luz. As luzes de joalheria andam com o mundo, para a pedra faiscar quando a arma ou a vista se mexe */
uniform vec4 gema = vec4(.006, 1., .35, 1.58); // tamanho da faceta em metros; luz própria; quanto do lugar entra; refração
uniform vec4 gema_cor = vec4(-1., 0., 0., 0.); // cor da pedra. Vermelho negativo: o tom é o da textura, e o verde diz quanto ele enche a pedra
uniform vec4 gema_capa = vec4(.7, .02, .15, 0.); // verniz, aspereza do verniz, espelho da pedra
uniform int rebates = 3;
varying vec3 v_pg; varying vec3 v_ng;
vec3 sorte_g(vec3 c) { uvec3 v = uvec3(ivec3(floor(c))) * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return vec3(v >> 8u) / 16777215.; }
float joalheria(vec3 w) {
	return .13 + .27 * smoothstep(-.9, 1., w.y) + 2.4 * smoothstep(.80, .88, dot(w, vec3(-.497, .746, .443))) + 1.6 * smoothstep(.88, .94, dot(w, vec3(.783, .261, -.564))) + 1.1 * smoothstep(.84, .91, dot(w, vec3(.291, -.388, .874)))
		+ 1.4 * smoothstep(.86, .93, dot(w, vec3(-.690, .099, -.717))) + .9 * smoothstep(.88, .95, dot(w, vec3(.100, -.350, -.931))) + 1.2 * smoothstep(.90, .95, dot(w, vec3(.612, .688, .390)));
}
vec3 tinta_g(vec3 cor, float l) { vec3 c = cor / max(max(cor.r, max(cor.g, cor.b)), 1e-3); return c * exp(-(.50 + .9 * (1. - c)) * l) * 1.65; }
/* M: da peça para o mundo; olho: para quem olha; fio: arestas polidas */
vec3 pedraria(mat3 M, vec3 olho, vec3 tom_g, float cheia, float fio) {
	vec3 n = normalize(v_ng), e = normalize(olho * M), soma = vec3(0.); if (dot(n, e) < 0.) { n = -n; }
	vec3 p = (v_pg - n * 2e-5) / gema.x, d = refract(-e, n, 1. / gema.w), b = floor(p), o = p - b, c0 = vec3(.5); vec3 c[27]; float m = 1e9, s = 0., acende = gema.y * pow(.7 / g_amb.w, .7), peso = rebates > 2 ? .50 : rebates > 1 ? .63 : 1.05; int k0 = 13;
	for (int i = 0; i < 27; i++) { vec3 g = vec3(float(i % 3), float((i / 3) % 3), float(i / 9)) - 1.; c[i] = g + .5 + .84 * (sorte_g(b + g + .5) - .5); vec3 w = c[i] - o; float q = dot(w, w); if (q < m) { m = q; c0 = c[i]; k0 = i; } }
	for (int k = 0; k < rebates; k++) {
		float t = 2.5; vec3 f = d;
		for (int i = 0; i < 27; i++) { if (i != k0) { vec3 w = c[i] - c0; float v = dot(w, d); if (v > 1e-4) { float u = dot(.5 * (c[i] + c0) - o, w) / v; if (u < t) { t = u; f = w; } } } }
		t = max(t, 0.); o += d * t; s += t; f = normalize(f); d = normalize(d - 2. * dot(d, f) * f);
		vec3 w = normalize(M * d); float r = .06 + .05 * float(k), l = acende * joalheria(w) + gema.z * dot(min(textureLod(t_reflexo, w, max(0., 5. * r * (2. - r) - reflete.y)).rgb * reflete.z, vec3(9.)), vec3(.30, .45, .25));
		soma += peso * mix(tinta_g(tom_g, s), vec3(1.), .035 * smoothstep(1.8, 3.6, l)) * l; peso *= .66;
	}
	vec3 q = normalize(M * n); soma *= .62 + .48 * dot(q, vec3(-.10, .92, .38)); if (cheia <= 0.) { return soma / (1. + .75 * max(soma.r, max(soma.g, soma.b))); } // a faceta mais acesa não vira tinta chapada
	/* cor cheia: a textura guarda o tom a 0,36 */
	float z = max(tom_g.r, max(tom_g.g, tom_g.b)); vec3 u = tom_g / max(z, 1e-3);
	return mix(soma * .6 + u * cheia * acende * (.80 + .30 * q.y), mix(u, vec3(1.), .25) * 1.4 * acende, fio) * max(min(1., z * 2.78), .4 * fio);
}
#endif
void vertex() {
#ifdef GEMA
	v_pg = VERTEX; v_ng = NORMAL;
#endif
#ifdef CRISTAL
	if (visao.x > .5 && pedra < .5) { VERTEX = recolhe(VERTEX, g_energia.w); }
#endif
	v_p = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz; v_n = MODEL_NORMAL_MATRIX * NORMAL; v_obj = CUSTOM0;
#ifdef COR_DA_COPIA
	v_cor = COLOR.rgb;
#endif
#ifdef CRISTAL
	v_oc = (CAMERA_POSITION_WORLD - v_p) * mat3(MODEL_MATRIX); v_nc = NORMAL;
#endif
	vec4 p = PROJECTION_MATRIX * (MODELVIEW_MATRIX * vec4(VERTEX, 1.));
	if (visao.x > .5 && PROJECTION_MATRIX[3][3] < .5) { float n = sign(PROJECTION_MATRIX[3][2]); p.xy *= visao.y; p.z = n * min(mix(p.w, n * p.z, .12), p.w * .99999); }
	POSITION = p;
}
void fragment() {
	if (PROJECTION_MATRIX[3][3] > .5) { float d = clamp(-VERTEX.z / 6., 0., 1.) * 255.; ALBEDO = vec3(floor(d) / 255., fract(d), 0.); } // desenhando a sombra: só a distância, em dois canais
	else if (visao.x > .5 && VIEWPORT_SIZE.y < 130.) { ALBEDO = vec3(1. - smoothstep(g_foco.x, g_foco.y, -VERTEX.z)); } // desenhando a máscara do foco (jogo/mira.gd)
	else {
	float lado = FRONT_FACING ? 1. : -1.; vec3 liso = normalize(v_n) * lado, n = liso, orm = vec3(1., tem.w, metal_liso); vec4 c = tinta;
#ifdef COR_DA_COPIA
	c.rgb *= v_cor;
#endif
	if (tem.x > .5) { vec4 t = texture(t_cor, UV); c *= vec4(linear(t.rgb), t.a); }
	if (tem.y > .5) {
		vec2 m = texture(t_normal, UV).xy * 2. - 1.;
#ifdef ROUPA
		m *= 1. - smoothstep(.34, .62, dot(m, m)); // o relevo da farda tem manchas erradas onde o pano ficava escondido com o braço baixo
#endif
		vec3 q = vec3(m, sqrt(max(.09, 1. - dot(m, m)))); n = normalize(mat3(INV_VIEW_MATRIX) * (TANGENT * q.x + BINORMAL * q.y + NORMAL * q.z));
	}
	if (tem.z > .5) { orm = texture(t_orm, UV).rgb; }
#ifdef TOM
	if (tom.x > 0.) { c.rgb = pintado(c.rgb, v_obj.xy); if (tom.y >= 0.) { orm.b = mix(orm.b, tom.y, .85 * tom.x); orm.g = mix(orm.g, tom.z, .65 * tom.x); } }
#endif
#ifdef ROUPA
	float metal; c.rgb = roupa(c.rgb, v_obj, metal); if (metal > 0.) { orm.b = mix(orm.b, 1., metal); orm.g = mix(orm.g, .30, .8 * metal); } else if (v_obj.w > 6.5 && v_obj.w < 7.5) { orm.b *= .1; orm.g = max(orm.g, .74); } // bota de couro e lona, sem brilho de lata
#endif
	vec3 luz_propria = emite;
#ifdef EMITE
	luz_propria *= linear(texture(t_emite, UV).rgb);
#endif
#ifdef CRISTAL
	float beira = forma.y; if (forma.x < 1.) { float falta = forma.x * 1.12 - lasca(v_obj.xyz); if (falta < 0.) { discard; } beira += smoothstep(.16, 0., falta); }
	float lp = max(luz_propria.r, max(luz_propria.g, luz_propria.b));
	if (pedra < .5) { luz_propria = luz_propria * vec3(.30, .30, .62) * (.55 + .45 * g_energia.y + .8 * g_energia.z) + energia(clamp(lp * .55, 0., 1.), v_obj.xyz, FRAGCOORD.xy); }
	else { float fl = .5 + .5 * cos((v_obj.x * 8.3 + (ru(v_obj.xyz * 30.).x - .5) * 1.6 - g_energia.x * .33) * 6.2831853); luz_propria *= vec3(.42, .36, .85) * (.55 + .85 * fl * g_energia.y + 1.6 * g_energia.z); }
	luz_propria += vec3(.62, .16, 1.9) * beira;
#endif
	vec3 v = normalize(CAMERA_POSITION_WORLD - v_p), q2 = n * n; Sup s = superficie(c.rgb, orm.b, orm.g, n, liso, v);
#ifdef GEMA
	bool lida = gema_cor.r < 0.; float fio = lida ? 0. : clamp(1.6 * min(c.r, min(c.g, c.b)), 0., 1.); // o que a cor pintada tem de branco é o fio das arestas
	s.dif *= .07; s.f0 = mix(vec3(.0505 * gema_capa.z), c.rgb, orm.b); s.comp = 1. + s.f0 * (1. / (s.fab.x + s.fab.y) - 1.);
	luz_propria = mix(pedraria(mat3(MODEL_MATRIX), v, lida ? c.rgb : gema_cor.rgb, lida ? gema_cor.g : 0., orm.b), c.rgb * 1.15, fio);
#endif
	vec3 luz = q2.x * (n.x > 0. ? sonda[0] : sonda[1]) + q2.y * (n.y > 0. ? sonda[2] : sonda[3]) + q2.z * (n.z > 0. ? sonda[4] : sonda[5]); luz *= clareia(luz) * g_amb.rgb;
	vec3 r = normalize(mix(reflect(-v, n), n, s.rug * s.rug * s.rug * s.rug)); float nivel = max(0., 5. * s.rug * (2. - s.rug) - reflete.y);
	vec3 rf = textureLod(t_reflexo, r, nivel).rgb; if (reflete.x > .003) { rf = mix(rf, textureLod(t_reflexo2, r, nivel).rgb, reflete.x); }
	vec3 o = ilumina(s, v_p, luz, liso, rf * reflete.z, orm.r, perto, mat3(INV_VIEW_MATRIX), visao.x > .5 ? .07 : 1.);
#ifdef CRISTAL
	if (pedra < .5) { // verniz por cima do cristal
		float f = .04 + .96 * exp2((-5.55473 * s.nv - 6.98316) * s.nv); vec3 h = normalize(g_sol_d.xyz + v); float d = max(0., dot(n, h)), dd = d * d * (.0000041 - 1.) + 1.; vec3 br = textureLod(t_reflexo, reflect(-v, n), 0.).rgb * reflete.z;
		o = o * (1. - .45 * f) + .45 * (br * f + (g_sol_d.w > 0. ? vec3(0.) : g_sol.rgb * min(6., .0000041 / (PI * dd * dd)) * .04 * max(0., dot(n, g_sol_d.xyz)) * sombra_mapa(v_p, liso)));
	}
#endif
#ifdef GEMA
	{ // verniz por cima da pedra
		float rv = max(gema_capa.y, .0525), a2 = rv * rv * rv * rv, f = .04 + .96 * exp2((-5.55473 * s.nv - 6.98316) * s.nv); vec3 h = normalize(g_sol_d.xyz + v); float d = max(0., dot(n, h)), dd = d * d * (a2 - 1.) + 1.; vec3 br = textureLod(t_reflexo, reflect(-v, n), max(0., 5. * rv * (2. - rv) - reflete.y)).rgb * reflete.z;
		o = o * (1. - gema_capa.x * f) + gema_capa.x * (br * f + (g_sol_d.w > 0. ? vec3(0.) : g_sol.rgb * min(6., a2 / (PI * dd * dd)) * .04 * max(0., dot(n, g_sol_d.xyz)) * sombra_mapa(v_p, liso)));
	}
#endif
#ifdef GEMA
	ALBEDO = saida_viva(o + luz_propria, visao.x > .5 ? 0. : -VERTEX.z);
#else
	ALBEDO = saida(o + luz_propria, visao.x > .5 ? 0. : -VERTEX.z);
#endif
#ifdef VIDRO
	ALPHA = c.a;
#endif
	}
}
