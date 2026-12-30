import { Color, Vector3 } from 'three';
import { GEMA_LIB } from '../material/gema.ts';

/** a cor da pedra para o sombreador; vermelho negativo manda ler o tom da textura */
export const gemTone = (color?: string | null): Vector3 => (color ? new Vector3().setFromColor(new Color(color)) : new Vector3(-1, 0, 0));

/** Pedra lapidada ao vivo: os cacos de luz mudam de lugar quando a peça ou a câmera se mexe. O traçado está em material/gema.ts */
export const GEMA_VERT: [string, string][] = [
  ['#include <common>', '#include <common>\n#ifdef ARGILA_GEMA\nvarying vec3 vGemaP; varying vec3 vGemaN;\n#endif'],
  ['#include <begin_vertex>', '#include <begin_vertex>\n#ifdef ARGILA_GEMA\n	vGemaP = position; vGemaN = normal;\n#endif'],
];
/** declarações: entram depois do trecho do mapa de ambiente e das luzes */
export const GEMA_PARS = /* glsl */ `
#ifdef ARGILA_GEMA
uniform mat4 modelMatrix; varying vec3 vGemaP; varying vec3 vGemaN;
uniform vec4 uGema; uniform vec3 uGemaCor; /* x: tamanho da faceta (m); y: luz própria; z: quanto do ambiente entra; w: índice de refração. Cor com vermelho negativo: o tom é o da textura */
${GEMA_LIB}
vec3 gmCeu( vec3 w, float r ) {
	vec3 c = vec3( 0.0 );
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
	c = min( textureLod( envMap, envMapRotation * w, roughnessToMip( r ) ).rgb * envMapIntensity, vec3( 9.0 ) );
	#endif
	return c; }
vec3 gemaLuz( vec3 olho, vec3 tom ) {
	mat3 M = mat3( modelMatrix ); vec3 n = normalize( vGemaN ), e = normalize( transpose( M ) * olho ), soma = vec3( 0.0 ), D[ 3 ]; float L[ 3 ], peso = 0.50; if ( dot( n, e ) < 0.0 ) n = - n;
	gmTraca( ( vGemaP - n * 2e-5 ) / uGema.x, refract( - e, n, 1.0 / uGema.w ), D, L );
	for ( int i = 0; i < 3; i ++ ) { vec3 w = normalize( M * D[ i ] ); float f = uGema.y * gmEstudio( w ) + uGema.z * dot( gmCeu( w, 0.06 + 0.05 * float( i ) ), vec3( 0.30, 0.45, 0.25 ) ); soma += peso * mix( gmTinta( tom, L[ i ] ), vec3( 1.0 ), 0.035 * smoothstep( 1.8, 3.6, f ) ) * f; peso *= 0.66; }
	return soma * ( 0.62 + 0.48 * dot( normalize( M * n ), vec3( -0.10, 0.92, 0.38 ) ) ); }
#endif`;
/** aplicação: vem depois das luzes. A luz pintada na textura (para programas sem este sombreador) dá lugar à traçada; o que a cor pintada tem de branco é o fio das arestas */
export const GEMA_APPLY = /* glsl */ `
	#ifdef ARGILA_GEMA
	if ( uClay < 0.5 ) { float fio = saturate( 1.6 * min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) ) ); reflectedLight.directDiffuse *= 0.25; reflectedLight.indirectDiffuse *= 0.25; totalEmissiveRadiance = mix( gemaLuz( transformDirectionByInverseViewMatrix( geometryViewDir, viewMatrix ), uGemaCor.r < 0.0 ? diffuseColor.rgb : uGemaCor ), diffuseColor.rgb * 1.15, fio ); }
	#endif`;
