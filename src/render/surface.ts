import * as THREE from 'three';
import { LAYERS, MICRO, type Micro, type Phys } from '../material/library.ts';
import type { MatSpec } from '../material/spec.ts';
import type { TexSet } from '../material/baker.ts';
import { FX_LIGHTS, type FxLights, fxLights } from '../fx/lights.ts';
import { GEMA_APPLY, GEMA_PARS, GEMA_VERT } from './gema.ts';

/** Uniforms compartilhados por todos os materiais da cena. */
export interface Shared extends FxLights {
  uAccum: THREE.IUniform<number>;
  uProbe: THREE.IUniform<number>;
  uSH: THREE.IUniform<THREE.Vector3[]>;
  uBounce: THREE.IUniform<number>;
  uShRange: THREE.IUniform<number>;
  uSoft: THREE.IUniform<number>;
  uClay: THREE.IUniform<number>;
  /** número do quadro no acúmulo */ uTick: THREE.IUniform<number>;
  /** distância angular entre as amostras de cada luz, em radianos */ uGap: THREE.IUniform<number[]>;
  uGround: THREE.IUniform<THREE.Vector2>;
  [k: string]: THREE.IUniform;
}
export const shared = (): Shared => ({
  uAccum: { value: 0 },
  uProbe: { value: 1 },
  uSH: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) },
  uBounce: { value: 0.16 },
  uShRange: { value: 1 },
  uSoft: { value: 2 },
  uClay: { value: 0 },
  uTick: { value: 0 },
  uGap: { value: [0, 0, 0, 0, 0, 0, 0, 0] },
  uGround: { value: new THREE.Vector2(0, 0) },
  ...fxLights(),
});

const C = THREE.ShaderChunk as Record<string, string>;
const sub = (s: string, a: string | RegExp, b: string): string => {
  const r = s.replace(a as any, () => b);
  if (r === s) throw new Error('Trecho do three mudou: ' + String(a).slice(0, 60));
  return r;
};
/** iluminação por harmônicos e variáveis usadas pelos trechos alterados */
export const HEAD = /* glsl */ `
uniform float uAccum; uniform float uProbe; uniform vec3 uSH[9]; uniform float uBounce; uniform float uShRange; uniform float uSoft; uniform float uClay; uniform vec2 uGround; ${FX_LIGHTS}
vec3 shIrr(vec3 n){ return max(vec3(0), uSH[0]*0.886227+2.0*0.511664*(uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x)+2.0*0.429043*(uSH[4]*n.x*n.y+uSH[5]*n.y*n.z+uSH[7]*n.x*n.z)+uSH[6]*(0.743125*n.z*n.z-0.247708)+uSH[8]*0.429043*(n.x*n.x-n.y*n.y)); }
/* a luz que vem de baixo é rebatida pelo chão, que escurece perto do contato */
float fromGround(float y, float h){ return y<0.0&&uGround.y>0.0?mix(1.0,1.0-0.8*exp(-max(h-uGround.x,0.0)/uGround.y),min(1.0,-y*2.5)):1.0; }
float gThick=0.0, gSpec=1.0, gCoatSpec=1.0;`;
/**
 * Visibilidade de uma luz direcional. No acúmulo cada luz é uma amostra de uma área: a direção varia de pixel para pixel
 * dentro do vão até a amostra vizinha, na proporção da distância a quem faz sombra. Poucas amostras já dão penumbra contínua.
 */
export const VIS = /* glsl */ `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ]; uniform float uGap[ 8 ]; uniform float uTick;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715)))); }
vec3 pixRnd(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return vec3(v>>8u)/16777216.0; }
float hidden(sampler2D map, vec3 p){ float d=textureLod(map,p.xy,0.0).r; return d>0.99999||p.z<=d?0.0:(p.z-d)*uShRange; }
float dirVis(sampler2D map, vec2 size, float bias, vec4 sc, vec3 nW, mat4 M, float gap, int id){
  vec3 p=sc.xyz/sc.w; p.z+=bias; gThick=0.0; if(p.x<0.0||p.y<0.0||p.x>1.0||p.y>1.0) return 1.0;
  if(uAccum>0.5){
    gThick=hidden(map,p); float reach=0.35*uShRange*gap; if(reach*size.x<0.8*uShRange) return gThick>0.0?0.0:1.0;
    vec3 t=normalize(abs(nW.y)<0.9?cross(nW,vec3(0,1,0)):cross(nW,vec3(1,0,0))), sx=mat3(M)*t, sy=mat3(M)*cross(nW,t);
    vec3 q=fract(pixRnd(uvec3(gl_FragCoord.xy,id))+uTick*vec3(0.7548777,0.5698403,0.4301597)); float h=gThick, n=h>0.0?1.0:0.0;
    for(int k=0;k<3;k++){ float r=sqrt((float(k)+q.x)/3.0)*reach, a=(q.y+float(k)*0.381966)*6.2831853, d=hidden(map,p+(sx*cos(a)+sy*sin(a))*r); if(d>0.0&&r<gap*d*1.4){ h+=d; n+=1.0; } }
    if(n<0.5) return 1.0;
    float r=sqrt(q.z)*gap*h/n, a=(q.x+q.y)*6.2831853; return hidden(map,p+(sx*cos(a)+sy*sin(a))*r)>0.0?0.0:1.0; }
  float s=0.0, a0=ign(gl_FragCoord.xy)*6.2831853; for(int i=0;i<8;i++){ float r=sqrt((float(i)+0.5)/8.0)*uSoft, a=float(i)*2.3999632+a0; float d=hidden(map,vec3(p.xy+vec2(cos(a),sin(a))*r/size,p.z)); if(d<=0.0) s+=1.0; else gThick+=d; } gThick/=8.0; return s/8.0; }
#endif`;
/** trama, sarja, tricô, grão e poros calculados no pixel: xy = inclinação por repetição, z = altura 0..1, w = fio */
const MICRO_GLSL = /* glsl */ `
#ifdef ARGILA_MICRO
varying vec2 vMicro; uniform vec4 uMicro; uniform vec2 uMicroK; uniform vec3 uMicroA; uniform vec3 uMicroB;
float sat01( float x ){ return clamp( x, 0.0, 1.0 ); }
vec2 mcH( vec2 p ){ uvec3 v = uvec3( ivec3( ivec2( floor( p ) ), 9 ) ); v = v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; return vec2( v.xy>>8u )/16777215.0; }
vec4 mcWeave( vec2 p ){ vec2 f = fract( p ) - 0.5; float o = mod( floor( p.x ) + floor( p.y ), 2.0 ); vec2 g = o > 0.5 ? f : f.yx; float r = sqrt( max( 0.04, 1.0 - 4.0*g.x*g.x ) ), c = 0.55 + 0.45*cos( g.y*3.14159 ); vec2 d = vec2( -4.0*g.x/r*c, -1.4137*r*sin( g.y*3.14159 ) ); return vec4( o > 0.5 ? d : d.yx, r*c, o ); }
vec4 mcTwill( vec2 p ){ float t = fract( ( p.x + p.y*0.5 )/3.0 ), w = smoothstep( 0.58, 0.68, t )*( 1.0 - smoothstep( 0.94, 1.0, t ) ), y = fract( p.x ) - 0.5, r = cos( y*3.14159 ); return vec4( -3.14159*sin( y*3.14159 )*( 1.0 - 0.6*w ) + 2.2*( smoothstep( 0.52, 0.60, t ) - smoothstep( 0.60, 0.70, t ) ), -0.6*w, r*( 1.0 - 0.5*w ), w ); }
float mcLoop( vec2 q ){ q.y *= 1.25; float cx = fract( q.x ) - 0.5, y = fract( q.y - abs( cx )*0.95 ), a = abs( abs( cx ) - 0.25 )/0.25; return sqrt( max( 0.0, 1.0 - a*a ) )*( 0.65 + 0.35*sin( y*3.14159 ) ); }
vec4 mcCells( vec2 p ){ vec2 i = floor( p ), f = p - i, mr = vec2( 0 ), m2 = vec2( 0 ); float d = 9.0, d2 = 9.0; for( int y=-1; y<=1; y++ ) for( int x=-1; x<=1; x++ ){ vec2 g = vec2( x, y ), r = g + mcH( i + g + 0.5 ) - f; float q = dot( r, r ); if( q < d ){ d2 = d; m2 = mr; d = q; mr = r; } else if( q < d2 ){ d2 = q; m2 = r; } } float e = 0.5*( sqrt( d2 ) - sqrt( d ) ); vec2 n = m2 - mr; return vec4( -n/( length( n ) + 1e-4 )*( 1.0 - smoothstep( 0.0, 0.30, e ) ), smoothstep( 0.0, 0.26, e ), 0.0 ); }
vec4 mcPits( vec2 p ){ vec2 i = floor( p ), f = p - i, g = vec2( 0 ); float h = 1.0; for( int y=-1; y<=1; y++ ) for( int x=-1; x<=1; x++ ){ vec2 o = vec2( x, y ), q = mcH( i + o + 0.5 ), r = o + 0.15 + 0.7*q - f; float d = length( r ), w = 0.55 + 0.45*fract( q.x*7.31 + q.y*3.7 ), t = 1.0 - smoothstep( 0.05, 0.42*w, d ); h -= t*w; g += -r/( d + 1e-3 )*t*( 1.0 - t )*4.0*w; } return vec4( -g, sat01( h ), 0.0 ); }
vec4 mcStrand( vec2 p ){ float y = fract( p.x ) - 0.5, k = mcH( vec2( floor( p.x ), 7.5 ) ).x; return vec4( -3.4*y, 0.0, 1.0 - 2.4*y*y, k ); }
vec4 mcAt( vec2 p ){ float k = uMicro.w; if( k > 4.5 ) return mcStrand( p ); if( k < 0.5 ) return mcWeave( p ); if( k < 1.5 ) return mcTwill( p ); if( k < 2.5 ){ float h = mcLoop( p ); vec2 e = vec2( 0.03, 0.0 ); return vec4( ( mcLoop( p + e.xy ) - h )/0.03, ( mcLoop( p + e.yx ) - h )/0.03, h, 0.0 ); } if( k < 3.5 ){ vec4 c = mcCells( p ); vec4 b = mcCells( p*0.43 + 7.0 ); return vec4( c.xy + 0.9*b.xy, c.z*( 0.5 + 0.5*b.z ), 0.0 ); } vec4 s = mcPits( p ), t = mcPits( p*1.9 + 5.0 ); return vec4( s.xy + 0.7*t.xy, 0.6*s.z + 0.4*t.z, 0.0 ); }
vec3 mcBend( vec3 pos, vec3 n, vec2 d, float face ){ vec3 a = dFdx( pos ), b = dFdy( pos ), r1 = cross( b, n ), r2 = cross( n, a ); float det = dot( a, r1 )*face; vec3 g = sign( det )*( d.x*r1 + d.y*r2 ); return normalize( abs( det )*n - g ); }
#endif`;
const MICRO_VERT: [string, string][] = [
  [
    '#include <uv_pars_vertex>',
    '#include <uv_pars_vertex>\n#ifdef ARGILA_MICRO\nattribute vec2 st; varying vec2 vMicro; uniform vec4 uMicro; uniform vec2 uMicroK;\n#endif',
  ],
  ['#include <uv_vertex>', '#include <uv_vertex>\n#ifdef ARGILA_MICRO\nvMicro = uMicroK.y > 0.5 ? st : uv * uMicro.x;\n#endif'],
];
/** aplica o detalhe: some conforme o pixel fica maior que o fio */
const MICRO_APPLY = /* glsl */ `
	#ifdef ARGILA_MICRO
	if ( uClay < 0.5 && uMicroK.x > 0.01 ) {
		vec2 mp = vMicro / uMicro.y, mx = dFdx( mp ), my = dFdy( mp ); float fp = max( length( mx ), length( my ) ), mk = ( 1.0 - smoothstep( 0.28, 0.85, fp ) ) * uMicroK.x;
		if ( mk > 0.004 ) { vec4 mh = mcAt( mp ); float md = uMicro.z * uMicro.y * mk; normal = mcBend( - vViewPosition, normal, vec2( dot( mh.xy, mx ), dot( mh.xy, my ) ) * md, faceDirection );
			float av = uMicro.w < 0.5 ? 0.657 : uMicro.w < 1.5 ? 0.53 : uMicro.w < 2.5 ? 0.52 : 0.8, ct = uMicro.w < 2.5 ? 0.62 : uMicro.w < 3.5 ? 0.28 : uMicro.w < 4.5 ? 0.10 : 0.45; diffuseColor.rgb *= mix( vec3( 1.0 ), ( 1.0 + ct * ( mh.z - av ) ) * mix( uMicroA, uMicroB, uMicro.w < 0.5 || uMicro.w > 4.5 ? mh.w : mh.w * 0.75 ), mk ); gDetail *= 1.0 - mk * 0.5 * ( 1.0 - mh.z ); }
	}
	#endif`;
/** camada de pintura à mão enquanto se pinta: o que já foi pintado (uPc, uPs) mais o traço do momento (uPm) */
const PAINT_HEAD = /* glsl */ `
#ifdef ARGILA_PAINT
uniform sampler2D uPc; uniform sampler2D uPs; uniform sampler2D uPm; uniform vec4 uPcol; uniform vec4 uPsurf; vec4 gPc = vec4( 0.0 ), gPs = vec4( 0.0 );
vec3 pLin( vec3 c ){ return mix( c / 12.92, pow( ( c + 0.055 ) / 1.055, vec3( 2.4 ) ), step( 0.04045, c ) ); }
#endif`;
const PAINT_MAP = /* glsl */ `
	#ifdef ARGILA_PAINT
	{ float m = texture2D( uPm, vMapUv ).r * uPcol.w; gPc = texture2D( uPc, vMapUv ) * ( 1.0 - m ); vec4 s0 = texture2D( uPs, vMapUv ); gPs = s0 * ( 1.0 - m * uPsurf.z );
	if ( uPsurf.w < 0.5 ) { gPc += vec4( uPcol.rgb, 1.0 ) * m; gPs += vec4( uPsurf.xy, 0.0, 1.0 ) * m * uPsurf.z; }
	if ( gPc.a > 0.002 ) diffuseColor.rgb = mix( diffuseColor.rgb, pLin( min( gPc.rgb / gPc.a, 1.0 ) ), gPc.a ); }
	#endif`;
const PAINT_ORM = /* glsl */ `
	#ifdef ARGILA_PAINT
	metalnessFactor *= 1.0 - gPc.a; if ( gPs.a > 0.002 ) { roughnessFactor = mix( roughnessFactor, gPs.r / gPs.a, gPs.a ); metalnessFactor = mix( metalnessFactor, gPs.g / gPs.a, gPs.a ); }
	#endif`;
/** prepara um material para mostrar a pintura ao vivo */
export function paintable(m: THREE.MeshPhysicalMaterial, u: Record<string, THREE.IUniform>) {
  (m.defines as any).ARGILA_PAINT = '';
  Object.assign(m.userData.u, u);
  m.needsUpdate = true;
}
/** de longe a transparência média de um recorte cai e a folhagem some: compensa pelo nível de redução da textura */
const CUT = /* glsl */ `
	#if defined( ARGILA_CUT ) && defined( USE_MAP )
	{ vec2 cx = vMapUv * vec2( textureSize( map, 0 ) ), ca = dFdx( cx ), cb = dFdy( cx ); diffuseColor.a *= 1.0 + 0.22 * max( 0.0, 0.5 * log2( max( dot( ca, ca ), dot( cb, cb ) ) ) ); }
	#endif
`;
function build(): string {
  let f = THREE.ShaderLib.physical.fragmentShader;
  let beg = C.lights_fragment_begin,
    pars = C.lights_physical_pars_fragment,
    maps = C.lights_fragment_maps,
    ao = C.aomap_fragment,
    phys = C.lights_physical_fragment,
    nm = C.normal_fragment_maps;
  // luzes do ambiente: visibilidade própria, rebatimento e difusão por dentro
  beg = sub(
    beg,
    /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*;/,
    'gVis = receiveShadow ? dirVis( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, vDirectionalShadowCoord[ i ], gFlat, directionalShadowMatrix[ i ], uGap[ i ], UNROLLED_LOOP_INDEX ) : 1.0;',
  );
  beg = sub(
    beg,
    'getDirectionalLightInfo( directionalLight, directLight );',
    'getDirectionalLightInfo( directionalLight, directLight ); gVis = 1.0; gThick = 0.0; gLit = directLight.color;',
  );
  beg = beg.replace(
    /(NUM_DIR_LIGHT_SHADOWS \)[\s\S]*?#endif\s*)RE_Direct\( ([^;]*)\);/,
    (
      _,
      a,
      b,
    ) => `${a}{ vec3 dW = transformNormalByInverseViewMatrix( directLight.direction, viewMatrix ); gVis *= fromGround( dW.y, gHeight ); } directLight.color *= mix( uBounce * uAccum, 1.0, gVis ); gSpec = gRough; gCoatSpec = 0.0; RE_Direct( ${b}); gSpec = 1.0; gCoatSpec = 1.0;
		#ifdef ARGILA_SSS
		{ float nl = dot( geometryNormal, directLight.direction ); vec3 tr = exp( - gThick / ( uSssDepth * uSssTint ) ); reflectedLight.directDiffuse += uSss * 0.55 * gLit * tr * ( nl > 0.0 ? 0.16 + 0.34 * nl : 0.16 - 0.84 * nl ) * uSssTint * BRDF_Lambert( mix( material.diffuseContribution, vec3( 1.0 ), 0.12 ) ); }
		#endif`,
  );
  beg = sub(
    beg,
    '	DirectionalLight directionalLight;',
    '	DirectionalLight directionalLight; float gHeight = cameraPosition.y + dot( vec3( viewMatrix[ 1 ] ), geometryPosition ), gVis = 1.0; vec3 gLit = vec3( 0.0 ), gFlat = transformNormalByInverseViewMatrix( nonPerturbedNormal, viewMatrix ); float gRough = uAccum * smoothstep( 0.42, 0.68, material.roughness );',
  );
  // clarão de tiro, cristal aceso, fogo: luzes pequenas dos efeitos, sem recompilar nada quando aparecem ou somem
  beg = sub(
    beg,
    'IncidentLight directLight;',
    `IncidentLight directLight;
	for ( int i = 0; i < uFxN; i ++ ) { vec3 fl = ( viewMatrix * vec4( uFxP[ i ].xyz, 1.0 ) ).xyz - geometryPosition; float fd = dot( fl, fl ); directLight.direction = fl / sqrt( max( fd, 1e-12 ) ); directLight.color = uFxC[ i ] / ( fd + uFxP[ i ].w ); directLight.visible = true; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }`,
  );
  pars = sub(pars, 'clearcoatSpecularDirect += ccIrradiance * BRDF', 'clearcoatSpecularDirect += gCoatSpec * ccIrradiance * BRDF');
  pars = sub(
    pars,
    'reflectedLight.directSpecular += irradiance * specularBRDF',
    'reflectedLight.directSpecular += gSpec * irradiance * specularBRDF',
  );
  pars = sub(
    pars,
    'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
    '\n#ifdef ARGILA_SSS\n	irradiance *= 1.0 - 0.5 * uSss;\n#endif\n	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
  );
  maps = sub(
    maps,
    'irradiance += getIBLIrradiance( geometryNormal );',
    `vec3 gNw = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix ); irradiance += uProbe * shIrr( gNw ) * fromGround( gNw.y, gHeight );
			#ifdef ARGILA_SSS
			reflectedLight.indirectDiffuse += uProbe * uSss * 0.5 * gTrans * shIrr( - gNw ) * uSssTint * BRDF_Lambert( mix( material.diffuseContribution, vec3( 1.0 ), 0.12 ) );
			#endif`,
  );
  maps = sub(
    maps,
    'radiance += iblRadiance;',
    'radiance += iblRadiance * ( 1.0 - uAccum * smoothstep( 0.42, 0.68, material.roughness ) );',
  );
  ao =
    `
#ifdef ARGILA
	float gAO = texelRoughness.r * gDetail;
	reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( gAO, material.diffuseContribution );
	reflectedLight.directDiffuse *= computeMultiBounceOcclusion( mix( 1.0, gDetail, 0.85 ), material.diffuseContribution );
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), texelRoughness.r, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect *= gAO;
	#endif
	reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( computeSpecularOcclusion( saturate( dot( geometryNormal, geometryViewDir ) ), gAO, material.roughness ), material.specularColorBlended );
	reflectedLight.directSpecular *= mix( 1.0, gDetail, 0.7 );
#endif
` + ao;
  phys = sub(
    phys,
    'material.clearcoat = clearcoat;',
    'material.clearcoat = clearcoat;\n#ifdef ARGILA\n	material.clearcoat *= texelRoughness.a;\n#endif',
  );
  // reduz cintilação do relevo fino
  phys = sub(
    phys,
    'material.roughness = min( material.roughness, 1.0 );',
    '#ifdef ARGILA\n	{ vec3 dn = fwidth( normal ); material.roughness = sqrt( sqrt( min( 1.0, pow2( pow2( material.roughness ) ) + min( 0.18, 0.25 * dot( dn, dn ) ) ) ) ); }\n#endif\n	material.roughness = min( material.roughness, 1.0 );',
  );
  nm = sub(
    nm,
    'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
    `
	#ifdef ARGILA
		vec4 gN = texture2D( normalMap, vNormalMapUv ); vec3 mapN = vec3( gN.xy * 2.0 - 1.0, 0.0 ); mapN.z = sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ); gDetail = gN.z; gTrans = gN.w;
	#else
		vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#endif`,
  );
  nm += MICRO_APPLY;
  f = sub(
    f,
    '#include <lights_physical_pars_fragment>',
    `${HEAD}\nfloat gDetail = 1.0, gTrans = 0.0; uniform vec3 uSssTint; uniform float uSss; uniform float uSssDepth;\n${PAINT_HEAD}\n${MICRO_GLSL}\n${pars}`,
  );
  f = sub(f, '#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${VIS}`);
  f = sub(f, '#include <lights_fragment_end>', `#include <lights_fragment_end>\n${GEMA_APPLY}`);
  f = sub(f, 'void main() {', `${GEMA_PARS}\nvoid main() {`);
  f = sub(
    f,
    '#include <normal_fragment_begin>',
    sub(
      C.normal_fragment_begin,
      'float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;',
      '#ifdef ARGILA_LEAF\n	float faceDirection = 1.0;\n#else\n	float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;\n#endif',
    ),
  );
  for (const [k, v] of [
    ['lights_fragment_begin', beg],
    ['lights_fragment_maps', maps],
    ['aomap_fragment', ao],
    ['lights_physical_fragment', phys],
    ['normal_fragment_maps', nm],
  ] as const)
    f = sub(f, `#include <${k}>`, v);
  f = sub(
    f,
    '#include <map_fragment>',
    `#include <map_fragment>\n${CUT}${PAINT_MAP}\n	if ( uClay > 0.5 ) diffuseColor.rgb = vec3( 0.52, 0.50, 0.47 );`,
  );
  f = sub(
    f,
    '#include <metalnessmap_fragment>',
    `#include <metalnessmap_fragment>\n${PAINT_ORM}\n	if ( uClay > 0.5 ) { metalnessFactor = 0.0; roughnessFactor = 0.62; totalEmissiveRadiance = vec3( 0.0 ); }`,
  );
  return f;
}
let FRAG = '';
/** Liga o sombreador próprio num MeshPhysicalMaterial. */
export function upgrade(m: THREE.MeshPhysicalMaterial, U: Shared, extra: Record<string, THREE.IUniform>) {
  FRAG ||= build();
  m.onBeforeCompile = (s) => {
    s.fragmentShader = FRAG;
    for (const [a, b] of [...MICRO_VERT, ...GEMA_VERT]) s.vertexShader = sub(s.vertexShader, a, b);
    Object.assign(s.uniforms, U, extra);
  };
  m.customProgramCacheKey = () => 'argila';
  m.userData.u = extra;
  return m;
}

type MicroOn = Micro & { st: boolean };
/** detalhe miúdo da última camada inteira que tem um */
export function microOf(m: MatSpec): MicroOn | null {
  let r: MicroOn | null = null;
  for (const l of m.layers) {
    if (l.on === false || l.mask || (l.opacity ?? 1) < 0.9 || l.decal) continue;
    const f = l.id ? MICRO[l.id] : undefined;
    if (l.id && !f) r = null;
    if (!f) continue;
    const d = LAYERS[l.id!],
      P: Record<string, any> = {};
    for (const k in d.p) P[k] = d.p[k].v;
    r = { ...f({ ...P, ...l.p }), st: (l.coords ?? d.coords) === 'st' };
  }
  return r;
}
function microUniforms(q: MicroOn, density: number): Record<string, THREE.IUniform> {
  const a = new THREE.Color(q.a ?? '#808080'),
    b = new THREE.Color(q.b ?? q.a ?? '#808080'),
    w = q.kind === 1 ? 0.255 : 0.5,
    tone = (c: THREE.Color) => {
      const f = (x: number, y: number, z: number) => Math.min(3, z / Math.max(0.004, x * (1 - w) + y * w));
      return new THREE.Vector3(f(a.r, b.r, c.r), f(a.g, b.g, c.g), f(a.b, b.b, c.b));
    };
  const depth = q.depth * [0.42, 0.24, 0.42, 0.3, 0.1, 0.5][q.kind];
  return {
    uMicro: { value: new THREE.Vector4(1 / (density || 1), q.size, depth, q.kind) },
    uMicroK: { value: new THREE.Vector2(0, q.st ? 1 : 0) },
    uMicroA: { value: tone(a) },
    uMicroB: { value: tone(b) },
  };
}

const gemUniforms = (p: Phys, diag: number): Record<string, THREE.IUniform> => {
  const c = new THREE.Color(p.gemColor ?? '#0fc92a');
  return {
    uGema: { value: new THREE.Vector4(p.gemSize ?? diag * 0.03, p.gemGlow ?? 1, p.gem, p.ior ?? 1.58) },
    uGemaCor: { value: new THREE.Vector3(c.r, c.g, c.b) },
  };
};
/** Material final de um grupo: propriedades físicas + texturas assadas. */
export function surface(spec: MatSpec, U: Shared, diag: number, density: number, color = '#b8b5ae'): THREE.MeshPhysicalMaterial {
  const p: Phys = spec.phys;
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, metalness: 0 }),
    set = (k: string, v: any) => v !== undefined && ((m as any)[k] = v);
  for (const k of [
    'clearcoat',
    'clearcoatRoughness',
    'sheen',
    'sheenRoughness',
    'transmission',
    'ior',
    'thickness',
    'attenuationDistance',
    'iridescence',
    'iridescenceIOR',
    'anisotropy',
    'anisotropyRotation',
    'specularIntensity',
    'dispersion',
  ] as const)
    set(k, p[k]);
  if (p.sheenColor) m.sheenColor.set(p.sheenColor);
  if (p.attenuationColor) m.attenuationColor.set(p.attenuationColor);
  if (p.iridescence) {
    (m as any).iridescenceThicknessMinimum = 180;
    (m as any).iridescenceThicknessMaximum = 520;
  }
  m.side = p.double || (p.transmission && !p.thickness) ? THREE.DoubleSide : THREE.FrontSide;
  m.shadowSide = THREE.DoubleSide;
  m.emissiveIntensity = p.emissiveIntensity ?? 1;
  if (p.alpha === 'cutout') {
    m.alphaTest = 0.45;
    (m.defines as any).ARGILA_CUT = '';
  }
  if (p.foliage) (m.defines as any).ARGILA_LEAF = '';
  if (p.alpha === 'blend') {
    m.transparent = true;
    m.depthWrite = false;
    m.polygonOffset = true;
    m.polygonOffsetFactor = m.polygonOffsetUnits = -2;
  }
  const c = new THREE.Color(p.subsurfaceColor ?? '#c9452a'),
    mx = Math.max(c.r, c.g, c.b, 1e-3),
    ss = p.subsurface ?? 0;
  if (ss > 0) (m.defines as any).ARGILA_SSS = '';
  if (p.gem !== undefined) (m.defines as any).ARGILA_GEMA = '';
  const mi = microOf(spec);
  if (mi) (m.defines as any).ARGILA_MICRO = '';
  return upgrade(m, U, {
    uSss: { value: ss },
    uSssTint: { value: new THREE.Vector3((c.r / mx) ** 0.5, Math.max(0.06, c.g / mx) ** 0.5, Math.max(0.06, c.b / mx) ** 0.5) },
    uSssDepth: { value: p.subsurfaceRadius ?? diag * 0.004 },
    ...(p.gem !== undefined ? gemUniforms(p, diag) : {}),
    ...(mi ? microUniforms(mi, density) : {}),
  });
}
export function applyTextures(m: THREE.MeshPhysicalMaterial, t: TexSet) {
  const u = m.userData.u;
  if (u?.uMicro) {
    // só entra o que a textura assada não conseguiu guardar
    const x = (u.uMicro.value.y * t.res) / u.uMicro.value.x,
      k = Math.max(0, Math.min(1, (x - 2.4) / 2.2));
    u.uMicroK.value.x = 1 - k * k * (3 - 2 * k);
  }
  m.map = t.map;
  m.roughnessMap = m.metalnessMap = t.orm;
  m.normalMap = t.normal;
  m.color.set(0xffffff);
  m.roughness = 1;
  m.metalness = 1;
  (m.defines as any).ARGILA = '';
  if (t.emissive) {
    m.emissiveMap = t.emissive;
    m.emissive.set(0xffffff);
  } else {
    m.emissiveMap = null;
    m.emissive.set(0);
  }
  m.needsUpdate = true;
}
