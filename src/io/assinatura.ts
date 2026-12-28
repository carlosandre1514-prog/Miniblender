/**
 * Assinatura dos modelos que levam a marca gravada: o aviso de direitos e o número de série entram nos dados do arquivo,
 * e um código escondido entra na malha, dentro do aço do cano, onde ninguém vê e a troca de formato não apaga.
 * O código de cada série sai de um segredo que só a pessoa dona da marca tem (ver marca/LEIA-ME.md).
 */
import * as THREE from 'three';
import CODIGOS from '../../marca/codigos.json' with { type: 'json' };
import type { Obj } from '../doc/types.ts';
import { AVISO, MARCA } from '../runtime/marca.ts';

export interface Selo {
  modelo: string;
  serie: string;
}
/** 16 algarismos hexadecimais: a assinatura escondida de um número de série como FB-26-012 */
export const codigoDe = (serie: string): string | undefined => (CODIGOS as string[])[+serie.slice(-3) - 1];

/** a gravação da marca deixa modelo e série no nome da camada do material: é por ela que se sabe que o modelo tem dono */
export function seloDe(objs: Iterable<Pick<Obj, 'mats'>>): Selo | null {
  for (const o of objs)
    for (const m of Object.values(o.mats ?? {}))
      for (const l of m.layers ?? []) {
        const r = /^Marca (?:(.+) )?(FB-\d\d-\d{3})$/.exec((l as { label?: string }).label ?? '');
        if (r) return { modelo: r[1] ?? '', serie: r[2] };
      }
  return null;
}

/** o que vai nos dados do GLB: os programas de 3D e os motores mostram o aviso e a série */
export const dadosDe = (s: Selo) => ({
  copyright: AVISO,
  extras: { marca: MARCA, modelo: s.modelo, serie: s.serie, aviso: AVISO },
});

/* ---------- o código escondido: 18 tetraedros de décimos de milímetro numa reta ---------- */
const CASAS = 16,
  TET = [
    [1, 1, 1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
  ],
  FACES = [0, 1, 2, 0, 3, 1, 0, 2, 3, 1, 3, 2],
  /** lugar de cada tetraedro na reta, de 0 a 1: começo, uma casa por algarismo e fim */
  lugares = (codigo: string) => [0, ...[...codigo].map((c, i) => (i + 0.7 + (0.6 * parseInt(c, 16)) / 15) / (CASAS + 1)), 1];

/** posições e índices da assinatura entre a e b. O do começo é o dobro dos outros e o do fim uma vez e meia: dão o sentido da leitura */
export function traco(codigo: string, a: THREE.Vector3, b: THREE.Vector3, size = 0.00018): { position: Float32Array; index: Uint32Array } {
  const L = lugares(codigo),
    position = new Float32Array(L.length * 12),
    index = new Uint32Array(L.length * 12),
    p = new THREE.Vector3();
  L.forEach((t, i) => {
    p.lerpVectors(a, b, t);
    const k = size * (i === 0 ? 2 : i === L.length - 1 ? 1.5 : 1);
    TET.forEach((q, j) => position.set([p.x + q[0] * k, p.y + q[1] * k, p.z + q[2] * k], 12 * i + 3 * j));
    FACES.forEach((f, j) => (index[12 * i + j] = 4 * i + f));
  });
  return { position, index };
}

/** acha o código em qualquer malha, mesmo girada, esticada por igual, convertida ou juntada com outras. null = não tem */
export function leCodigo(position: ArrayLike<number>, index: ArrayLike<number>): string | null {
  // solda os vértices iguais e separa a malha em pedaços soltos
  const nV = position.length / 3,
    seen = new Map<string, number>(),
    id = new Int32Array(nV),
    up: number[] = [],
    root = (i: number): number => {
      while (up[i] !== i) i = up[i] = up[up[i]];
      return i;
    };
  for (let i = 0; i < nV; i++) {
    const k = `${position[3 * i]},${position[3 * i + 1]},${position[3 * i + 2]}`;
    let q = seen.get(k);
    if (q === undefined) {
      q = up.length;
      seen.set(k, q);
      up.push(q);
    }
    id[i] = q;
  }
  for (let t = 0; t < index.length; t += 3) {
    const a = root(id[index[t]]);
    up[root(id[index[t + 1]])] = a;
    up[root(id[index[t + 2]])] = a;
  }
  const n = new Map<number, number>();
  for (let t = 0; t < index.length; t += 3) {
    const r = root(id[index[t]]);
    n.set(r, (n.get(r) ?? 0) + 1);
  }
  // só interessam os pedaços de quatro triângulos com quatro pontos
  const V = new Map<number, THREE.Vector3[]>(),
    done = new Set<number>();
  for (let i = 0; i < nV; i++) {
    const r = root(id[i]);
    if (n.get(r) !== 4 || done.has(id[i])) continue;
    done.add(id[i]);
    const L = V.get(r) ?? [];
    L.push(new THREE.Vector3(position[3 * i], position[3 * i + 1], position[3 * i + 2]));
    V.set(r, L);
  }
  const T = [...V.values()]
    .filter((L) => L.length === 4)
    .map((L) => ({
      c: L.reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(0.25),
      r: Math.max(...L.map((q) => q.distanceTo(L[0]))),
    }));
  if (T.length < CASAS + 2) return null;
  // cada par começo-fim com a proporção certa de tamanho é uma leitura possível
  const line = new THREE.Vector3(),
    w = new THREE.Vector3();
  for (const s of T)
    for (const e of T) {
      if (Math.abs(e.r / s.r - 0.75) > 0.08) continue;
      const len = line.subVectors(e.c, s.c).length();
      if (len < s.r * 20) continue;
      const code: (string | undefined)[] = Array(CASAS);
      let ok = 0;
      for (const q of T) {
        if (q === s || q === e || Math.abs(q.r / s.r - 0.5) > 0.08) continue;
        const t = w.subVectors(q.c, s.c).dot(line) / (len * len);
        if (w.addScaledVector(line, -t).length() > s.r) continue;
        const u = t * (CASAS + 1) - 0.7,
          i = Math.floor(u + 0.2),
          v = ((u - i) * 15) / 0.6;
        if (i < 0 || i >= CASAS || v < -0.5 || v > 15.5 || code[i]) continue;
        code[i] = Math.round(v).toString(16);
        ok++;
      }
      if (ok === CASAS) return code.join('');
    }
  return null;
}
/** a série de um código lido, ou null quando ele não é nosso */
export const serieDe = (codigo: string): string | null => {
  const i = (CODIGOS as string[]).indexOf(codigo);
  return i < 0 ? null : String(i + 1).padStart(3, '0');
};

/**
 * Põe a assinatura escondida na cena que vai para o arquivo. A reta fica na parede do cano, entre o furo e o lado de fora,
 * logo atrás da boca; o eixo do cano é o X da peça "Cano" (ou o do soquete da boca, quando existe).
 */
export function assina(scene: THREE.Object3D, selo: Selo): boolean {
  const codigo = codigoDe(selo.serie);
  if (!codigo) return false;
  scene.updateMatrixWorld(true);
  let boca: THREE.Object3D | undefined, alvo: THREE.Mesh | undefined, parte: [string, number, number, number] | undefined;
  scene.traverse((q) => {
    if (q.name === 'soquete_boca') boca ??= q;
    const m = q as THREE.Mesh;
    if (!m.isMesh || alvo) return;
    const P = (m.userData.pecas as [string, number, number, number][] | undefined)?.find((x) => x[0] === 'Cano');
    let up: THREE.Object3D | null = m;
    while (!P && up && up.name !== 'Cano') up = up.parent;
    if (P || up) {
      alvo = m;
      parte = P;
    }
  });
  if (!alvo) return false;
  const g = alvo.geometry,
    I = g.index!,
    p = g.getAttribute('position') as THREE.BufferAttribute,
    [from, count] = parte ? [parte[2], parte[3]] : [0, I.count],
    // referência com X para a frente, no eixo do cano
    axis = boca ? boca.matrixWorld.clone() : alvo.matrixWorld.clone(),
    toAxis = axis.clone().invert().multiply(alvo.matrixWorld),
    v = new THREE.Vector3();
  let x0 = Infinity,
    x1 = -Infinity,
    furo = Infinity;
  for (let k = from; k < from + count; k++) {
    v.fromBufferAttribute(p, I.getX(k)).applyMatrix4(toAxis);
    x0 = Math.min(x0, v.x);
    x1 = Math.max(x1, v.x);
    const r = Math.hypot(v.y, v.z);
    if (r > 0.001) furo = Math.min(furo, r);
  }
  const a = Math.max(x0 + 0.008, x1 - 0.125),
    b = Math.min(a + 0.085, x1 - 0.012),
    r = (furo < 0.013 ? furo : 0.0015) + 0.0008;
  if (b - a < 0.03) return false;
  // fora do prumo, para não cair em cima de um pino que atravesse o cano
  const at = (x: number) =>
      new THREE.Vector3(x, -r * Math.cos(0.4), r * Math.sin(0.4)).applyMatrix4(axis).applyMatrix4(alvo!.matrixWorld.clone().invert()),
    s = traco(codigo, at(a), at(b)),
    n0 = p.count,
    add = s.position.length / 3,
    copy = I.getX(from),
    out = new THREE.BufferGeometry();
  // os vértices novos copiam cor, textura e ossos de um vértice do cano: a peça continua com o mesmo material
  for (const name in g.attributes) {
    const A = g.getAttribute(name) as THREE.BufferAttribute,
      w = A.itemSize,
      arr = new (A.array.constructor as any)((n0 + add) * w);
    arr.set(A.array);
    for (let i = 0; i < add; i++)
      for (let j = 0; j < w; j++) arr[(n0 + i) * w + j] = name === 'position' ? s.position[3 * i + j] : A.array[copy * w + j];
    out.setAttribute(name, new THREE.BufferAttribute(arr, w, A.normalized));
  }
  const idx = new Uint32Array(I.count + s.index.length);
  idx.set(I.array as Uint32Array);
  s.index.forEach((q, i) => (idx[I.count + i] = q + n0));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  g.groups.forEach((q, i) => out.addGroup(q.start, q.count + (i === g.groups.length - 1 ? s.index.length : 0), q.materialIndex));
  out.userData = g.userData;
  alvo.geometry = out;
  return true;
}
