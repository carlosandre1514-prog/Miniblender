// A luz do jogo inteiro: luz assada do mapa, sol com sombra, lâmpadas da noite, reflexo do lugar no metal, neblina e a curva da câmera.
global uniform vec4 g_amb; // luz do lugar por hora; w: quanto a vista abre
global uniform vec4 g_sol; // cor do sol já vezes pi; w: 1 quando há sombra de quem se mexe
global uniform vec4 g_sol_d; // de onde vem o sol; w: força das lâmpadas
global uniform mat4 g_sol_m; // do mundo para o mapa de sombra
global uniform mat4 g_viva_m; // do mundo para a sombra de quem se mexe
global uniform vec4 g_nevoa; // cor (já como sai na tela); w: nada
global uniform vec4 g_longe; // onde a neblina começa e fecha; z, w: tamanho dos mapas de sombra
global uniform vec4 g_lamp0; global uniform vec4 g_lamp1; global uniform vec4 g_lamp2; global uniform vec4 g_lamp3; // lugar; w: 1 / alcance²
global uniform vec4 g_lampc0; global uniform vec4 g_lampc1; global uniform vec4 g_lampc2; global uniform vec4 g_lampc3;

global uniform vec4 g_tiro; // clarão do disparo: lugar; w: força
global uniform vec4 g_tiroc; // cor do clarão
global uniform vec4 g_noite; // visão noturna: ligada, ganho
global uniform vec4 g_foco; // ao mirar: até onde o que está perto do rosto borra inteiro, e de onde em diante fica nítido

uniform sampler2D t_sombra : filter_nearest, repeat_disable; // distância do sol em dois bytes
uniform sampler2D t_viva : filter_nearest, repeat_disable;

const vec3 OLHO = vec3(.3, .55, .15);
vec3 linear(vec3 c) { return c * (c * (c * .305306011 + .682171111) + .012522878); }
/* o motor manda para a tela o número que recebe: a volta para a tela é feita aqui */
vec3 tela(vec3 c) { vec3 a = sqrt(c), b = sqrt(a); return max(vec3(0.), .662002687 * a + .68412206 * b - .323583601 * sqrt(b) - .022541147 * c); }
vec3 abre_luz(vec3 c) { vec3 q = c * c; return q / (1.004 - q); }
float clareia(vec3 l) { return 1. + 1.1 * exp(-5. * dot(l, OLHO)); } // o olho enxerga mais na sombra do que a câmera

struct Sup { vec3 cor; vec3 dif; vec3 f0; float rug; vec3 n; vec3 v; float nv; vec2 fab; vec3 comp; };

/* quanto uma superfície devolve do que está em volta */
vec2 devolve(float r, float nv) { vec4 q = r * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a = min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y; return vec2(-1.04, 1.04) * a + q.zw; }
vec3 espalha(vec2 fab, vec3 f0) { vec3 e = f0 * fab.x + fab.y; float m = 1. - fab.x - fab.y; vec3 g = f0 + (1. - f0) * .047619; return e + e * g / (1. - m * g) * m; }
Sup superficie(vec3 cor, float metal, float aspera, vec3 n, vec3 lisa, vec3 v) {
	Sup s; vec3 d = max(abs(dFdx(lisa)), abs(dFdy(lisa)));
	s.rug = min(1., max(aspera, .045) + max(max(d.x, d.y), d.z));
	s.cor = cor; s.dif = cor * (1. - metal); s.f0 = mix(vec3(.04), cor, metal); s.n = n; s.v = v; s.nv = clamp(dot(n, v), 0., 1.);
	s.fab = devolve(s.rug, s.nv); s.comp = 1. + s.f0 * (1. / (s.fab.x + s.fab.y) - 1.); return s;
}
void direta(Sup s, vec3 l, vec3 cor, inout vec3 dif, inout vec3 esp) {
	float nl = dot(s.n, l); if (nl <= 0.) { return; }
	vec3 h = normalize(l + s.v); float nh = clamp(dot(s.n, h), 0., 1.), vh = clamp(dot(s.v, h), 0., 1.), a2 = s.rug * s.rug; a2 *= a2;
	float f = exp2((-5.55473 * vh - 6.98316) * vh), d = nh * nh * (a2 - 1.) + 1., g = .5 / max(nl * sqrt(a2 + (1. - a2) * s.nv * s.nv) + s.nv * sqrt(a2 + (1. - a2) * nl * nl), 1e-6);
	vec3 i = cor * nl; esp += i * (s.f0 * (1. - f) + f) * (g * a2 / (PI * d * d)) * s.comp; dif += i * s.dif * ((1. - .04 * (1. - f) - f) / PI);
}
float le16(vec2 c) { return dot(c, vec2(65280. / 65535., 255. / 65535.)); }
#ifdef SOMBRA_RG
#define CANAIS rg
#else
#define CANAIS ra
#endif
/* sombra do mapa, assada uma vez: borda macia, com nove leituras (quatro no nível baixo) */
#ifdef SOMBRA_LEVE
float sombra_mapa(vec3 p, vec3 n) {
	vec3 q = (g_sol_m * vec4(p + n * .035, 1.)).xyz; if (q.x <= .001 || q.y <= .001 || q.x >= .999 || q.y >= .999 || q.z >= 1.) { return 1.; }
	float z = q.z - .0003; vec2 t = q.xy * g_longe.z - .5, b = floor(t), f = t - b; float e = 1. / g_longe.z; vec2 u = (b + .5) * e; f = f * f * (3. - 2. * f);
	vec4 s = step(vec4(z), vec4(le16(textureLod(t_sombra, u, 0.).CANAIS), le16(textureLod(t_sombra, u + vec2(e, 0.), 0.).CANAIS), le16(textureLod(t_sombra, u + vec2(0., e), 0.).CANAIS), le16(textureLod(t_sombra, u + vec2(e), 0.).CANAIS)));
	vec2 m = mix(s.xz, s.yw, f.x); return mix(m.x, m.y, f.y);
}
#else
float sombra_mapa(vec3 p, vec3 n) {
	vec3 q = (g_sol_m * vec4(p + n * .035, 1.)).xyz; if (q.x <= .001 || q.y <= .001 || q.x >= .999 || q.y >= .999 || q.z >= 1.) { return 1.; }
	float z = q.z - .0003, e = 1. / g_longe.z; vec2 t = q.xy * g_longe.z - 1., b = floor(t), f = t - b; vec2 u = (b + .5) * e; vec3 x = vec3(1. - f.x, 1., f.x), a;
	for (int k = 0; k < 3; k++) { float v = u.y + float(k) * e; a[k] = dot(x, step(vec3(z), vec3(le16(textureLod(t_sombra, vec2(u.x, v), 0.).CANAIS), le16(textureLod(t_sombra, vec2(u.x + e, v), 0.).CANAIS), le16(textureLod(t_sombra, vec2(u.x + 2. * e, v), 0.).CANAIS)))); }
	return dot(a, vec3(1. - f.y, 1., f.y)) * .25;
}
#endif
/* sombra de quem se mexe */
float sombra_viva(vec3 p) {
	if (g_sol.w < .5) { return 1.; } vec3 q = (g_viva_m * vec4(p, 1.)).xyz; if (min(q.x, q.y) < .002 || max(q.x, q.y) > .998 || q.z > 1.) { return 1.; }
	float s = 0., e = 1.1 / g_longe.w; q.z -= .012; for (int y = -1; y <= 1; y++) { for (int x = -1; x <= 1; x++) { vec2 d = textureLod(t_viva, q.xy + vec2(float(x), float(y)) * e, 0.).rg; s += step(q.z, d.x + d.y / 255.); } } return s / 9.;
}
void lampada(Sup s, vec3 p, vec4 l, vec3 c, inout vec3 dif, inout vec3 esp) { vec3 d = l.xyz - p; float d2 = dot(d, d), j = 1. - d2 * l.w; if (j > 0.) { direta(s, d * inversesqrt(d2), c * (j * j / (d2 + .35)), dif, esp); } }
vec3 tampa(float v, vec3 a) { return max(vec3(v), ((v * (2.0404 * a - .3324) + (-4.7951 * a + .6417)) * v + (2.7552 * a + .6903)) * v); }
/* junta tudo. luz: a do lugar; liso: normal sem o relevo; reflexo: cor vinda do lugar; perto: luzes que acompanham a câmera */
vec3 ilumina(Sup s, vec3 p, vec3 luz, vec3 liso, vec3 reflexo, float oclui, vec4 perto, mat3 olhar, float tiro) {
	vec3 dif = vec3(0.), esp = vec3(0.);
	if (dot(s.n, g_sol_d.xyz) > 0.) { float k = sombra_mapa(p, liso); if (k > 0.) { k *= sombra_viva(p); direta(s, g_sol_d.xyz, g_sol.rgb * k, dif, esp); } }
	if (perto.w > 0.) { direta(s, olhar * vec3(-.42, .80, .43), perto.rgb, dif, esp); direta(s, olhar * vec3(-.82, .20, -.536), perto.rgb * perto.w, dif, esp); }
	if (g_sol_d.w > 0.) { lampada(s, p, g_lamp0, g_lampc0.rgb, dif, esp); lampada(s, p, g_lamp1, g_lampc1.rgb, dif, esp); lampada(s, p, g_lamp2, g_lampc2.rgb, dif, esp); lampada(s, p, g_lamp3, g_lampc3.rgb, dif, esp); }
	if (g_tiro.w * tiro > .01) { vec3 d = g_tiro.xyz - p; float d2 = dot(d, d), j = 1. - d2 * .0123; if (j > 0.) { direta(s, d * inversesqrt(d2), g_tiroc.rgb * (g_tiro.w * tiro * j * j / (d2 + .03)), dif, esp); } }
	float relevo = clamp(1. + .85 * dot(s.n - liso, vec3(-.33676, .84191, .42095)), .3, 1.8);
	vec3 amb = luz * (relevo * 1.15) * s.dif * (1. - espalha(s.fab, vec3(.04))) * tampa(oclui, s.dif);
	float oe = clamp(pow(s.nv + oclui, exp2(-16. * s.rug - 1.)) - 1. + oclui, 0., 1.);
	return dif + amb + esp + reflexo * espalha(s.fab, s.f0) * tampa(oe, s.f0);
}
/* a curva da câmera (ACES), a neblina e a volta para o que o motor espera */
vec3 aces(vec3 c) {
	c *= g_amb.w / .6; c = mat3(vec3(.59719, .076, .0284), vec3(.35458, .90834, .13383), vec3(.04823, .01566, .83777)) * c;
	c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081);
	return clamp(mat3(vec3(1.60475, -.10208, -.00327), vec3(-.53108, 1.10813, -.07276), vec3(-.07367, -.00605, 1.07602)) * c, 0., 1.);
}
vec3 noturna(vec3 c) { return g_noite.x > .5 ? vec3(.1725, 1., .3843) * min(1., dot(c, vec3(.2126, .7152, .0722)) * g_noite.y * .96 + .02) : c; }
/* a curva da ferramenta (src/render/tone.ts), que não lava as cores acesas: é a das pedras lapidadas e da luz das miras */
vec3 dobra(vec3 x) { return (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14); }
vec3 cor_viva(vec3 c) {
	c = max(c, vec3(0.)) * g_amb.w * 1.03; float l = dot(c, vec3(.2126, .7152, .0722)), m = max(c.r, max(c.g, c.b)); c = mix(c, vec3(m), .35 * smoothstep(1.2, 9., m));
	return clamp(mix(dobra(c), l > 1e-5 ? c * (dobra(vec3(l)).r / l) : vec3(0.), .42), 0., 1.);
}
vec3 saida_viva(vec3 c, float z) { return noturna(mix(tela(cor_viva(c)), g_nevoa.rgb, smoothstep(g_longe.x, g_longe.y, z))); }
vec3 saida(vec3 c, float z) { return noturna(mix(tela(aces(c)), g_nevoa.rgb, smoothstep(g_longe.x, g_longe.y, z))); }
