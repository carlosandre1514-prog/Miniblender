/** Do ambiente calculado para a textura que os materiais leem. */
import * as THREE from 'three';
import type { EnvData } from './env.ts';

export function skyTexture(pm: THREE.PMREMGenerator, e: EnvData): THREE.Texture {
  const half = new Uint16Array(e.data.length),
    H = THREE.DataUtils.toHalfFloat,
    w4 = e.w * 4;
  // o equirretangular do three tem o topo em v=1
  for (let j = 0; j < e.h; j++) for (let i = 0; i < w4; i++) half[(e.h - 1 - j) * w4 + i] = H(Math.min(6e4, e.data[j * w4 + i]));
  const t = new THREE.DataTexture(half, e.w, e.h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = THREE.RepeatWrapping;
  t.flipY = false;
  t.colorSpace = THREE.LinearSRGBColorSpace;
  t.needsUpdate = true;
  const out = pm.fromEquirectangular(t).texture;
  t.dispose();
  return out;
}
