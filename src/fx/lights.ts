/** Luzes que os efeitos jogam na cena, no formato que os sombreadores leem. */
import * as THREE from 'three';

/** quantas luzes de efeito cabem ao mesmo tempo */
export const FXL = 8;
export interface FxLights {
  /** quantas valem agora */ uFxN: THREE.IUniform<number>;
  /** onde está cada uma, com o tamanho da fonte ao quadrado em w */ uFxP: THREE.IUniform<THREE.Vector4[]>;
  /** a cor vezes a força */ uFxC: THREE.IUniform<THREE.Vector3[]>;
}
export const fxLights = (): FxLights => ({
  uFxN: { value: 0 },
  uFxP: { value: Array.from({ length: FXL }, () => new THREE.Vector4()) },
  uFxC: { value: Array.from({ length: FXL }, () => new THREE.Vector3()) },
});
export const FX_LIGHTS = /* glsl */ `uniform int uFxN; uniform vec4 uFxP[ ${FXL} ]; uniform vec3 uFxC[ ${FXL} ];`;
