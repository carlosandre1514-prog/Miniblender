import * as THREE from 'three';
import type { Phys } from '../material/library.ts';
import type { TexSet } from '../material/baker.ts';

/** Uniforms compartilhados por todos os materiais da cena. */
export interface Shared {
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
});

const C = THREE.ShaderChunk as Record<string, string>;
const sub = (s: string, a: string | RegExp, b: string): string => {
  const r = s.replace(a as any, () => b);
  if (r === s) throw new Error('Trecho do three mudou: ' + String(a).slice(0, 60));
  return r;
};
/** iluminação por harmônicos e variáveis usadas pelos trechos alterados */
export const HEAD = /* glsl */ `
uniform float uAccum; uniform float uProbe; uniform vec3 uSH[9]; uniform float uBounce; uniform float uShRange; uniform float uSoft; uniform float uClay; uniform vec2 uGround;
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
  f = sub(
    f,
    '#include <lights_physical_pars_fragment>',
    `${HEAD}\nfloat gDetail = 1.0, gTrans = 0.0; uniform vec3 uSssTint; uniform float uSss; uniform float uSssDepth;\n${pars}`,
  );
  f = sub(f, '#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${VIS}`);
  for (const [k, v] of [
    ['lights_fragment_begin', beg],
    ['lights_fragment_maps', maps],
    ['aomap_fragment', ao],
    ['lights_physical_fragment', phys],
    ['normal_fragment_maps', nm],
  ] as const)
    f = sub(f, `#include <${k}>`, v);
  f = sub(f, '#include <map_fragment>', '#include <map_fragment>\n	if ( uClay > 0.5 ) diffuseColor.rgb = vec3( 0.52, 0.50, 0.47 );');
  f = sub(
    f,
    '#include <metalnessmap_fragment>',
    '#include <metalnessmap_fragment>\n	if ( uClay > 0.5 ) { metalnessFactor = 0.0; roughnessFactor = 0.62; totalEmissiveRadiance = vec3( 0.0 ); }',
  );
  return f;
}
let FRAG = '';
/** Liga o sombreador próprio num MeshPhysicalMaterial. */
export function upgrade(m: THREE.MeshPhysicalMaterial, U: Shared, extra: Record<string, THREE.IUniform>) {
  FRAG ||= build();
  m.onBeforeCompile = (s) => {
    s.fragmentShader = FRAG;
    Object.assign(s.uniforms, U, extra);
  };
  m.customProgramCacheKey = () => 'argila';
  m.userData.u = extra;
  return m;
}

/** Material final de um grupo: propriedades físicas + texturas assadas. */
export function surface(p: Phys, U: Shared, diag: number, color = '#b8b5ae'): THREE.MeshPhysicalMaterial {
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
  if (p.alpha === 'cutout') m.alphaTest = 0.5;
  if (p.alpha === 'blend') {
    m.transparent = true;
    m.depthWrite = false;
  }
  const c = new THREE.Color(p.subsurfaceColor ?? '#c9452a'),
    mx = Math.max(c.r, c.g, c.b, 1e-3),
    ss = p.subsurface ?? 0;
  if (ss > 0) (m.defines as any).ARGILA_SSS = '';
  return upgrade(m, U, {
    uSss: { value: ss },
    uSssTint: { value: new THREE.Vector3((c.r / mx) ** 0.5, Math.max(0.06, c.g / mx) ** 0.5, Math.max(0.06, c.b / mx) ** 0.5) },
    uSssDepth: { value: p.subsurfaceRadius ?? diag * 0.004 },
  });
}
export function applyTextures(m: THREE.MeshPhysicalMaterial, t: TexSet) {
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
