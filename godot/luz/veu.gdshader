shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, blend_mix, shadows_disabled, fog_disabled;
// O estúdio da vitrine: parede escura com um refletor atrás da arma e frisos bem leves. forca: quanto já cobriu o mapa.
uniform float forca = 0.; uniform float longe = 2.6;
varying vec2 q;
void vertex() { q = VERTEX.xy; vec4 p = PROJECTION_MATRIX * vec4(0., 0., -longe, 1.); POSITION = vec4(VERTEX.xy * p.w, p.z, p.w); }
void fragment() {
	vec2 p = q * vec2(VIEWPORT_SIZE.x / VIEWPORT_SIZE.y, 1.); vec2 o = p - vec2(-.05, -.20); float r = length(o * vec2(.62, 1.));
	vec3 c = mix(vec3(.150, .190, .225), vec3(.020, .029, .040), smoothstep(0., 1.12, r));
	float f = abs(fract((p.x + p.y * .55) * 2.1) - .5); c *= 1. + .16 * smoothstep(.012, .004, abs(f - .25)) - .05 * step(.25, f);
	c += vec3(.95, .55, .14) * .035 * exp(-pow((p.y - .34) * 7., 2.)) * smoothstep(1.7, .2, abs(o.x));
	c += (fract(52.9829189 * fract(dot(FRAGCOORD.xy, vec2(.06711056, .00583715)))) - .5) / 255.; ALBEDO = c; ALPHA = forca;
}
