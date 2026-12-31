// O que os materiais da Ilha do Mirante têm em comum: a luz das lâmpadas já vem assada junto com a do dia, no quarto canal.
#define SEM_LAMPADA
#ifdef SOMBRA_LEVE
#define SOMBRA_N .1
#else
#define SOMBRA_N .07
#endif
#include "res://luz/comum.gdshaderinc"
const vec3 POSTE = vec3(1.7, 1.08, .56);
vec3 lugar(vec4 l) { vec3 a = abre_luz(l.rgb); float q = l.a * l.a; return a * clareia(a) * g_amb.rgb + POSTE * (q / (1.004 - q) * g_sol_d.w); }
