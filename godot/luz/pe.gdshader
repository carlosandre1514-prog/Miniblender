shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled, depth_draw_never, blend_mix;
// a sombra macia embaixo dos pés dos bots
void vertex() { vec4 p = PROJECTION_MATRIX * (MODELVIEW_MATRIX * vec4(VERTEX + vec3(0., .018, 0.), 1.)); p.z -= sign(PROJECTION_MATRIX[3][2]) * -.0006 * p.w; POSITION = p; }
void fragment() { float r = length(UV * 2. - 1.); ALBEDO = vec3(0.); ALPHA = .55 * smoothstep(1., .1, r); }
