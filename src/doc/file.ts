/** Gravação: banco do navegador (IndexedDB) e arquivo .argila (zip). */
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { Packed } from '../runtime/pack.ts';
import { type Doc, refs } from './types.ts';

/** pintura à mão de uma peça: RGBA com alfa pré-multiplicado, comprimido (deflate). surf = rugosidade, metal */
export interface PaintData {
  kind: 'paint';
  res: number;
  color: Uint8Array;
  surf: Uint8Array | null;
}
/** imagem trazida para o projeto */
export interface ImageItem {
  kind: 'image';
  type: string;
  data: Uint8Array;
}
/** gravação trazida para o projeto, no arquivo original */
export interface AudioItem {
  kind: 'audio';
  type: string;
  name: string;
  data: Uint8Array;
}
export type Item = Packed | Float32Array | PaintData | ImageItem | AudioItem;
type Any = Item;
const TA: Record<string, any> = { f: Float32Array, d: Float64Array, i: Uint32Array, h: Uint16Array, b: Uint8Array },
  code = (a: any) => Object.keys(TA).find((k) => a instanceof TA[k])!;
/** objeto com vetores → bytes: cabeçalho JSON + dados alinhados */
export function encode(x: any): Uint8Array {
  const bin: ArrayBufferView[] = [];
  let off = 0;
  const walk = (v: any): any => {
    if (ArrayBuffer.isView(v)) {
      const r = { $: code(v), o: off, n: (v as any).length };
      bin.push(v);
      off += (v.byteLength + 7) & ~7;
      return r;
    }
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, q]) => [k, walk(q)]));
    return v;
  };
  const h = strToU8(JSON.stringify(walk(x))),
    H = (h.length + 4 + 7) & ~7,
    out = new Uint8Array(H + off);
  new DataView(out.buffer).setUint32(0, h.length, true);
  out.set(h, 4);
  let o = H;
  for (const b of bin) {
    out.set(new Uint8Array(b.buffer, b.byteOffset, b.byteLength), o);
    o += (b.byteLength + 7) & ~7;
  }
  return out;
}
export function decode(u: Uint8Array): any {
  const n = new DataView(u.buffer, u.byteOffset).getUint32(0, true),
    H = (n + 4 + 7) & ~7,
    j = JSON.parse(strFromU8(u.subarray(4, 4 + n))),
    walk = (v: any): any => {
      if (Array.isArray(v)) return v.map(walk);
      if (v && typeof v === 'object') {
        if (typeof v.$ === 'string') {
          const C = TA[v.$],
            b = u.slice(H + v.o, H + v.o + v.n * C.BYTES_PER_ELEMENT);
          return new C(b.buffer, 0, v.n);
        }
        return Object.fromEntries(Object.entries(v).map(([k, q]) => [k, walk(q)]));
      }
      return v;
    };
  return walk(j);
}

export function toFile(doc: Doc, bank: Map<string, Any>): Uint8Array {
  const z: Record<string, any> = { 'projeto.json': [strToU8(JSON.stringify(doc, null, 1)), { level: 6 }] };
  if (doc.code) z['receita.js'] = strToU8(doc.code);
  for (const k of refs(doc)) {
    const v = bank.get(k);
    if (v) z[`dados/${k}`] = [encode(v instanceof Float32Array ? { raw: v } : v), { level: 4 }];
  }
  return zipSync(z);
}
export function fromFile(u: Uint8Array): { doc: Doc; data: Map<string, Any> } {
  let z: Record<string, Uint8Array>;
  try {
    z = unzipSync(u);
  } catch {
    throw new Error('Este arquivo não é um projeto do Argila.');
  }
  if (!z['projeto.json']) throw new Error('Este arquivo não é um projeto do Argila.');
  const doc = JSON.parse(strFromU8(z['projeto.json'])) as Doc;
  if (doc.v !== 1) throw new Error('Este projeto foi feito numa versão mais nova do Argila.');
  const data = new Map<string, Any>();
  for (const k in z)
    if (k.startsWith('dados/')) {
      const v = decode(z[k]);
      data.set(k.slice(6), v.raw ?? v);
    }
  return { doc, data };
}

/* ---------- banco local ---------- */
export interface Card {
  id: string;
  name: string;
  when: number;
  thumb?: string;
}
let db: Promise<IDBDatabase | null> | null = null;
const open = () =>
  (db ??= new Promise((ok) => {
    try {
      const r = indexedDB.open('argila', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        d.createObjectStore('cards', { keyPath: 'id' });
        d.createObjectStore('docs');
        d.createObjectStore('data');
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
      r.onblocked = () => ok(null);
    } catch {
      ok(null);
    }
  }));
const req = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((ok, no) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
export async function saveLocal(id: string, doc: Doc, bank: Map<string, Any>, thumb?: string): Promise<boolean> {
  const d = await open();
  if (!d) return false;
  const t0 = d.transaction('data'),
    have = new Set((await req(t0.objectStore('data').getAllKeys())) as string[]),
    t = d.transaction(['cards', 'docs', 'data'], 'readwrite'),
    done = new Promise<void>((ok, no) => {
      t.oncomplete = () => ok();
      t.onerror = t.onabort = () => no(t.error);
    });
  for (const k of refs(doc)) {
    const v = bank.get(k);
    if (v && !have.has(k)) t.objectStore('data').put(v, k);
  }
  t.objectStore('docs').put(doc, id);
  const c = t.objectStore('cards'),
    g = c.get(id);
  g.onsuccess = () => c.put({ id, name: doc.name, when: Date.now(), thumb: thumb ?? g.result?.thumb });
  await done;
  return true;
}
export async function loadLocal(id: string): Promise<{ doc: Doc; data: Map<string, Any> } | null> {
  const d = await open();
  if (!d) return null;
  const t = d.transaction(['docs', 'data']),
    doc = (await req(t.objectStore('docs').get(id))) as Doc | undefined;
  if (!doc) return null;
  const data = new Map<string, Any>();
  await Promise.all(
    [...refs(doc)].map(async (k) => {
      const v = await req(t.objectStore('data').get(k));
      if (v) data.set(k, v as Any);
    }),
  );
  return { doc, data };
}
export async function listLocal(): Promise<Card[]> {
  const d = await open();
  if (!d) return [];
  return ((await req(d.transaction('cards').objectStore('cards').getAll())) as Card[]).sort((a, b) => b.when - a.when);
}
/** apaga um projeto e os dados que nenhum outro usa */
export async function dropLocal(id: string): Promise<void> {
  const d = await open();
  if (!d) return;
  const t = d.transaction(['cards', 'docs', 'data'], 'readwrite');
  t.objectStore('cards').delete(id);
  t.objectStore('docs').delete(id);
  const all = (await req(t.objectStore('docs').getAll())) as Doc[],
    keep = new Set<string>();
  all.forEach((x) => refs(x, keep));
  for (const k of (await req(t.objectStore('data').getAllKeys())) as string[]) if (!keep.has(k)) t.objectStore('data').delete(k);
  await new Promise<void>((ok) => {
    t.oncomplete = () => ok();
    t.onerror = () => ok();
  });
}
