shader_type canvas_item;
render_mode unshaded, blend_disabled;
// O céu inteiro numa imagem, desenhada só quando a hora muda. Guarda a luz apertada entre 0 e 1.
uniform vec3 sol; uniform vec2 hora; uniform float cidade = 1.; // quanto o clarão da cidade aparece no horizonte da noite
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float r(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * r(p); p = mat2(vec2(1.6, 1.2), vec2(-1.2, 1.6)) * p; a *= .5; } return s; }
void fragment() {
	float az = (UV.x - .5) * TAU, al = (.5 - UV.y) * PI; vec3 d = vec3(sin(az) * cos(al), sin(al), cos(az) * cos(al));
	float y = max(d.y, 0.), k = pow(1. - y, 3.2), s = max(0., dot(d, sol)); vec3 c = mix(vec3(.2, .38, .78), vec3(.74, .79, .84), k);
	c += vec3(3.3, 2.75, 2.05) * (.05 * pow(s, 24.) + .025 * pow(s, 5.)); vec2 p = d.xz / (y + .16); float n = fb(p * 1.1 + 3.), m = smoothstep(.5, .82, n) * smoothstep(.02, .22, y); vec3 nu = mix(vec3(.62, .67, .75), vec3(1.35, 1.28, 1.18), smoothstep(.95, .55, fb(p * 1.1 + 3. + sol.xz * .35))); c = mix(c, nu, m * .85);
	c += vec3(40., 34., 26.) * smoothstep(.99965, .9998, s);
	if (hora.x > 0.) { // fim de tarde: fogo perto do sol, rosa e roxo do outro lado, nuvem acesa por baixo
		float w = .5 + .5 * dot(normalize(d.xz + 1e-4), normalize(sol.xz)); vec3 t = mix(vec3(.13, .15, .36), mix(vec3(.5, .24, .4), vec3(1.25, .5, .16), w), pow(1. - y, 2.6)); t = mix(t, mix(vec3(.95, .5, .42), vec3(2.3, 1.05, .3), w), pow(1. - y, 9.));
		t += vec3(4.2, 1.7, .5) * (.08 * pow(s, 18.) + .05 * pow(s, 4.)); t = mix(t, mix(vec3(.36, .2, .36), mix(vec3(1.25, .55, .42), vec3(2.4, 1., .35), w), smoothstep(.45, .85, 1. - n + .25)), m * .9); t += vec3(60., 30., 9.) * smoothstep(.9996, .9998, s); c = mix(c, t, hora.x); }
	if (hora.y > 0.) { // noite: lua no lugar do sol, estrelas e o clarão da cidade no horizonte
		vec3 t = mix(vec3(.007, .012, .03), vec3(.03, .045, .085), pow(1. - y, 3.)) + vec3(.16, .085, .035) * (cidade * pow(1. - y, 14.)); vec2 q = d.xz / (y + .35) * 46., g = floor(q); float e = h(g); vec2 o = fract(q) - .5 - (vec2(h(g + 7.), h(g + 13.)) - .5) * .7; t += vec3(.8, .9, 1.1) * step(.9, e) * smoothstep(.075, .0, length(o)) * (e - .88) * 9. * smoothstep(.03, .3, y);
		t += vec3(.35, .45, .7) * (.10 * pow(s, 60.) + .05 * pow(s, 8.)); t = mix(t, vec3(.035, .045, .075) + vec3(.22, .27, .4) * pow(s, 6.) + vec3(.05, .03, .015) * (cidade * pow(1. - y, 5.)), m * .8); t += vec3(5., 5.4, 6.) * smoothstep(.99935, .9995, s) * (.75 + .35 * r(d.xz * 160.)); c = mix(c, t, hora.y); }
	COLOR = vec4(sqrt(c / (c + 1.)), 1.);
}
