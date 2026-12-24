/** Carrega o Manifold (WASM) uma única vez; o resto do kernel usa `mf()` de forma síncrona depois disso. */
import type { ManifoldToplevel } from 'manifold-3d';
let inst: ManifoldToplevel | null = null,
  loading: Promise<ManifoldToplevel> | null = null;
export function initManifold(
  opts: { wasmBinary?: ArrayBuffer | Uint8Array; locateFile?: (f: string) => string } = {},
): Promise<ManifoldToplevel> {
  return (loading ??= (async () => {
    const Module = (await import('manifold-3d')).default as any;
    const m = (await Module(opts)) as ManifoldToplevel;
    m.setup();
    return (inst = m);
  })());
}
export function mf(): ManifoldToplevel {
  if (!inst) throw new Error('Manifold ainda não carregou (chame initManifold antes).');
  return inst;
}
export const manifoldReady = () => !!inst;
