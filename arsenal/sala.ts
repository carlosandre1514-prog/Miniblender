/** A sala de armas: parede pintada em duas cores, mesa de madeira e a lâmpada que balança. Luz contada direto no sombreador, leve no celular. */
import * as THREE from 'three';
import { FX_LIGHTS, type FxLights } from '../src/fx/lights.ts';

/** distância da arma até a parede, em metros */
export const FUNDO = 0.95;
/** a barra de tinta de baixo e a cal de cima, já em luz linear */
const CAL = new THREE.Color('#d8ccae'),
  OLEO = new THREE.Color('#5d8d77');

const VERT = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vP; varying vec3 vN;
void main() {
	#include <beginnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	vP = ( modelMatrix * vec4( position, 1.0 ) ).xyz; vN = normalize( mat3( modelMatrix ) * normal );
}`;
const FRAG = /* glsl */ `
#include <common>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${FX_LIGHTS}
uniform sampler2D tA; uniform sampler2D tE; uniform vec3 uCal; uniform vec3 uOleo; uniform float uLinha; uniform float uChao; uniform vec3 uEmb;
uniform vec3 uLamp; uniform vec3 uLampC; uniform vec3 uAmb; uniform vec3 uJan;
varying vec3 vP; varying vec3 vN;
void main() {
	vec3 n = normalize( vN ), v = normalize( cameraPosition - vP ), cor; float liso;
	#ifdef MESA
		cor = texture2D( tA, vP.xz * vec2( 0.62, 0.62 ) + vec2( 0.13, 0.31 ) ).rgb * 2.3;
		liso = 0.42;
		/* canto com a parede fica escuro e com poeira */
		float canto = smoothstep( 0.0, 0.22, vP.z + ${FUNDO.toFixed(2)} );
	#else
		float g = texture2D( tA, vP.xy * 0.42 ).r, f = texture2D( tA, vP.yx * 1.3 + 0.37 ).r, y = vP.y - uLinha + ( f - 0.5 ) * 0.012, cima = smoothstep( -0.0035, 0.0035, y );
		cor = mix( uOleo, uCal, cima );
		/* filete escuro que separa as duas tintas */
		cor = mix( cor, uOleo * 0.45, smoothstep( 0.009, 0.006, abs( vP.y - uLinha + ( f - 0.5 ) * 0.004 ) ) );
		vec2 e = ( vP.xy - uEmb.xy ) / uEmb.z + 0.5;
		if ( e.x > 0.0 && e.x < 1.0 && e.y > 0.0 && e.y < 1.0 ) cor = mix( cor, uOleo * 1.05, texture2D( tE, vec2( e.x, 1.0 - e.y ) ).r * cima * 0.5 );
		cor *= mix( 0.62 + 0.76 * g, 1.0, 0.25 * ( 1.0 - cima ) ) * ( 1.0 - 0.32 * exp( -max( vP.y - uChao, 0.0 ) * 5.0 ) * ( 0.5 + g ) );
		liso = 0.5 * ( 1.0 - cima ) + 0.05;
		float canto = 0.45 + 0.55 * smoothstep( 0.0, 0.16, vP.y - uChao );
	#endif
	vec3 L = uLamp - vP; float d2 = dot( L, L ); vec3 l = L * inversesqrt( d2 ), h = normalize( l + v );
	float som = mix( 0.16, 1.0, getShadowMask() ), nl = max( dot( n, l ), 0.0 ) / d2;
	/* a janela fica fora do quadro, à esquerda: um clarão frio e fraco que morre para a direita */
	vec3 luz = uAmb * canto + uLampC * nl * som + uJan * canto * smoothstep( 2.6, -2.2, vP.x );
	vec3 c = cor * luz + uLampC * som * liso * 0.55 * pow( max( dot( n, h ), 0.0 ), 46.0 ) / d2;
	for ( int i = 0; i < uFxN; i ++ ) { vec3 a = uFxP[ i ].xyz - vP; float q = dot( a, a ); c += cor * uFxC[ i ] * max( dot( n, a * inversesqrt( max( q, 1e-8 ) ) ), 0.0 ) / ( q + uFxP[ i ].w ); }
	gl_FragColor = vec4( c, 1.0 );
}`;

export class Sala {
  group = new THREE.Group();
  /** onde a lâmpada está agora */ lampada = new THREE.Vector3(0, 1.4, 0.6);
  private U: Record<string, THREE.IUniform>;
  private mesa: THREE.Mesh;
  constructor(fx: FxLights, parede: THREE.Texture, mesa: THREE.Texture, emblema: THREE.Texture) {
    for (const t of [parede, mesa]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    mesa.colorSpace = THREE.SRGBColorSpace;
    this.U = {
      tE: { value: emblema },
      uCal: { value: CAL },
      uOleo: { value: OLEO },
      uLinha: { value: -0.25 },
      uChao: { value: -0.5 },
      uEmb: { value: new THREE.Vector3(0, 0.6, 0.7) },
      uLamp: { value: this.lampada },
      uLampC: { value: new THREE.Vector3(2.35, 2.02, 1.55) },
      uAmb: { value: new THREE.Vector3(0.085, 0.085, 0.09) },
      uJan: { value: new THREE.Vector3(0.09, 0.115, 0.14) },
    };
    const mat = (t: THREE.Texture, defines: Record<string, string>) => {
      const m = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        defines,
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.lights]),
        lights: true,
        toneMapped: false,
      });
      // os botões são os mesmos nas duas peças: mudar aqui muda na placa
      Object.assign(m.uniforms, this.U, { uFxN: fx.uFxN, uFxP: fx.uFxP, uFxC: fx.uFxC }, { tA: { value: t } });
      return m;
    };
    const p = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), mat(parede, {}));
    p.position.set(0, 2.5, -FUNDO);
    this.mesa = new THREE.Mesh(new THREE.PlaneGeometry(14, 5).rotateX(-Math.PI / 2), mat(mesa, { MESA: '1' }));
    this.mesa.position.z = -FUNDO + 2.5;
    for (const m of [p, this.mesa]) {
      m.receiveShadow = true;
      m.frustumCulled = false;
      this.group.add(m);
    }
  }
  /** altura da mesa, altura da troca de tinta na parede e o emblema: centro e tamanho */
  arruma(chao: number, linha: number, emblema: [number, number, number]) {
    this.mesa.position.y = chao;
    this.U.uChao.value = chao;
    this.U.uLinha.value = linha;
    (this.U.uEmb.value as THREE.Vector3).set(...emblema);
  }
}
