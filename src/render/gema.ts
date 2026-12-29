/**
 * Pedra lapidada (esmeralda, cristal, vidro facetado). O olhar dobra ao entrar pela face, anda até as facetas do fundo,
 * rebate como num espelho e volta tingido pela cor da pedra. As facetas do fundo são três famílias de planos fixas na peça:
 * quando a peça gira, os clarões passam de uma para outra, como numa joia de verdade.
 */
export const GEMA_VERT: [string, string][] = [
  ['#include <common>', '#include <common>\n#ifdef ARGILA_GEMA\nvarying vec3 vGemaP; varying vec3 vGemaN;\n#endif'],
  ['#include <begin_vertex>', '#include <begin_vertex>\n#ifdef ARGILA_GEMA\n	vGemaP = position; vGemaN = normal;\n#endif'],
];
/** declarações: entram depois do trecho do mapa de ambiente e das luzes */
export const GEMA_PARS = /* glsl */ `
#ifdef ARGILA_GEMA
uniform mat4 modelMatrix; varying vec3 vGemaP; varying vec3 vGemaN;
uniform vec4 uGema; uniform vec3 uGemaCor; /* x: distância entre as facetas do fundo (m); y: caminho que deixa só a cor da pedra (m); z: força; w: índice de refração */
vec3 gmSorte( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.xxy + p.yxx ) * p.zyx ); }
vec3 gmCeu( vec3 d, float r ) {
	vec3 w = normalize( mat3( modelMatrix ) * d ), c = vec3( 0.0 );
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
	c = textureLod( envMap, envMapRotation * w, roughnessToMip( r ) ).rgb * envMapIntensity;
	#endif
	#if NUM_DIR_LIGHTS > 0
	vec3 v = normalize( ( viewMatrix * vec4( w, 0.0 ) ).xyz ); for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) c += directionalLights[ i ].color * pow( max( dot( v, directionalLights[ i ].direction ), 0.0 ), 90.0 ) * 1.6;
	#endif
	return c; }
/* anda até o espelho mais perto e rebate; devolve o tom sorteado daquela faceta */
float gmBate( inout vec3 p, inout vec3 d, inout float L ) {
	float perto = 1e9, tom = 0.5; vec3 n = - d;
	for ( int i = 0; i < 3; i ++ ) {
		vec3 a = i == 0 ? vec3( 0.302, 0.905, 0.301 ) : i == 1 ? vec3( -0.262, -0.287, 0.921 ) : vec3( 0.914, -0.352, 0.202 );
		float s = uGema.x * ( i == 2 ? 2.3 : 1.0 ), u = dot( p, a ) / s + 0.37 * float( i ), v = dot( d, a ) / s; if ( abs( v ) < 1e-4 / s ) continue;
		float k = v > 0.0 ? floor( u + 1e-3 ) + 1.0 : ceil( u - 1e-3 ) - 1.0, t = ( k - u ) / v;
		if ( t < perto ) { vec3 h = gmSorte( vec3( k + 11.0, float( i ) * 5.0 + 2.0, floor( dot( p, a.yzx ) / ( s * 2.6 ) ) ) ); perto = t; tom = h.y; n = normalize( - sign( v ) * a + 0.62 * ( h - 0.5 ) ); }
	}
	p += d * perto; L += perto; if ( dot( n, d ) > 0.0 ) n = - n; d = reflect( d, n ); return tom; }
/* luz que volta de dentro da pedra, e em .w o tom da primeira faceta do fundo, para modular a luz própria */
vec4 gemaLuz( vec3 olho ) {
	vec3 n = normalize( vGemaN ), e = normalize( transpose( mat3( modelMatrix ) ) * olho ), p = vGemaP, soma = vec3( 0.0 ); if ( dot( n, e ) < 0.0 ) n = - n;
	vec3 d = refract( - e, n, 1.0 / uGema.w ), k = - log( max( uGemaCor, vec3( 0.004 ) ) ) / uGema.y; float L = 0.0, tom = 0.0, peso = 0.62;
	for ( int i = 0; i < 3; i ++ ) { float q = gmBate( p, d, L ); if ( i == 0 ) tom = q; soma += peso * gmCeu( normalize( mix( d, n, 0.18 ) ), 0.05 + 0.06 * float( i ) ) * exp( - k * L ); peso *= 0.66; }
	return vec4( soma * uGema.z, tom ); }
#endif`;
/** aplicação: vem depois das luzes. A pedra quase não espalha luz na superfície, então a cor pintada cede lugar à luz de dentro */
export const GEMA_APPLY = /* glsl */ `
	#ifdef ARGILA_GEMA
	if ( uClay < 0.5 ) { vec4 gm = gemaLuz( transformDirectionByInverseViewMatrix( geometryViewDir, viewMatrix ) ); reflectedLight.directDiffuse *= 0.42; reflectedLight.indirectDiffuse *= 0.42; totalEmissiveRadiance = totalEmissiveRadiance * ( 0.28 + 1.25 * gm.w * gm.w ) + gm.rgb; }
	#endif`;
