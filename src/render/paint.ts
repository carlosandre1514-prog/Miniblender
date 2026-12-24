import * as THREE from 'three';
import { inflateSync } from 'fflate';
import type { PaintData } from '../doc/file.ts';
import type { Paint } from '../material/baker.ts';

const cache = new WeakMap<PaintData, Paint>();
/** pintura guardada → texturas no espaço UV da peça (primeira linha = v 0) */
export function paintTextures(p: PaintData): Paint {
  let r = cache.get(p);
  if (r) return r;
  const tex = (u: Uint8Array | null) => {
    if (!u) return null;
    const t = new THREE.DataTexture(inflateSync(u), p.res, p.res, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.colorSpace = THREE.NoColorSpace;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  };
  r = { color: tex(p.color), surf: tex(p.surf) };
  cache.set(p, r);
  return r;
}
