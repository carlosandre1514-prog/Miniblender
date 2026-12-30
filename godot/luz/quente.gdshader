shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled;
// O que a luneta térmica vê como calor: só a câmera dela enxerga esta cópia do alvo, e a lente troca esta cor pela do calor.
void vertex() { vec4 p = PROJECTION_MATRIX * (MODELVIEW_MATRIX * vec4(VERTEX, 1.)); p.z += sign(PROJECTION_MATRIX[3][2]) * -1. * .0006 * p.w; POSITION = p; }
void fragment() { ALBEDO = vec3(1., 0., 1.); }
