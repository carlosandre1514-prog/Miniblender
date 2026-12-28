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

/** a reta fica fora do prumo, para não cair em cima de um pino que atravesse o cano */
const PRUMO = 0.4;
/**
 * Procura na parede do cano (triângulos com X no eixo) a reta de 85 mm com mais aço em volta: começa perto da boca e recua.
 * Conta em cada ponto o que uma linha do eixo para fora atravessa: fora do furo e antes do lado de fora, está dentro do aço.
 */
function parede(T: Float32Array, x0: number, x1: number): { a: number; b: number; r: number; size: number } | null {
  const dy = -Math.cos(PRUMO),
    dz = Math.sin(PRUMO),
    /** distâncias do eixo em que a linha fura a superfície, na altura x */
    corta = (x: number): number[] => {
      const L: number[] = [];
      for (let t = 0; t < T.length; t += 9) {
        // o triângulo no plano x: um segmento; e onde esse segmento cruza a direção
        const P: [number, number][] = [];
        for (let e = 0; e < 3; e++) {
          const i = t + 3 * e,
            j = t + 3 * ((e + 1) % 3),
            u = T[i] - x,
            w = T[j] - x;
          if (u > 0 === w > 0) continue;
          const f = u / (u - w);
          P.push([T[i + 1] + (T[j + 1] - T[i + 1]) * f, T[i + 2] + (T[j + 2] - T[i + 2]) * f]);
        }
        if (P.length !== 2) continue;
        const [q, s] = P,
          // lado de cada ponta em relação à direção
          m = q[0] * dz - q[1] * dy,
          n = s[0] * dz - s[1] * dy;
        if (m > 0 === n > 0) continue;
        const f = m / (m - n),
          d = (q[0] + (s[0] - q[0]) * f) * dy + (q[1] + (s[1] - q[1]) * f) * dz;
        if (d > 0) L.push(d);
      }
      return L.sort((a, b) => a - b);
    },
    PASSO = 0.0025,
    n = Math.floor((x1 - x0) / PASSO),
    cortes = Array.from({ length: Math.max(0, n) }, (_, i) => corta(x0 + (i + 0.5) * PASSO));
  /* a versão leve perde as faces que ninguém vê: num trecho pode faltar o furo, o lado de fora ou os dois */
  const furo = cortes.reduce((m, c) => (c.length > 1 ? Math.min(m, c[0]) : m), Infinity),
    vaos = cortes.map((c): [number, number] => {
      if (!c.length) return [0, Infinity];
      if (c.length % 2 === 0) return [c[0], c[1]];
      return furo < Infinity && c[0] < furo * 1.35 ? [c[0], Infinity] : [furo < c[0] ? furo : c[0] * 0.45, c[0]];
    });
  let best: { a: number; b: number; r: number; size: number } | null = null,
    folga = 0;
  for (const comp of [0.085, 0.06, 0.04])
    for (let fim = n - 5; fim * PASSO - comp > 0.004; fim -= 2) {
      const ini = Math.floor(fim - comp / PASSO);
      if (ini < 1) break;
      // o vão de aço comum a todo o trecho, com uma folga antes e depois
      let lo = 0,
        hi = Infinity;
      for (let i = ini - 1; i <= Math.min(n - 1, fim + 1); i++) {
        lo = Math.max(lo, vaos[i][0]);
        hi = Math.min(hi, vaos[i][1]);
      }
      if (hi === Infinity) continue;
      const f = (hi - lo) / 2;
      // perto da boca já serve: só recua se ganhar bastante aço
      if (f > folga * 1.25 + 0.00005) {
        folga = f;
        best = { a: x0 + ini * PASSO, b: x0 + fim * PASSO, r: (hi + lo) / 2, size: Math.min(0.0003, (f * 0.9) / (2 * Math.sqrt(3))) };
      }
      if (folga > 0.0014) return best;
    }
  return best && best.size > 0.00008 ? best : null;
}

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
    // o começo de cada peça conta a partir do grupo do material dela
    grupo = parte ? parte[1] : 0,
    [from, count] = parte ? [(g.groups[grupo]?.start ?? 0) + parte[2], parte[3]] : [0, I.count],
    // referência com X para a frente, no eixo do cano
    axis = boca ? boca.matrixWorld.clone() : alvo.matrixWorld.clone(),
    toAxis = axis.clone().invert().multiply(alvo.matrixWorld),
    v = new THREE.Vector3();
  let x0 = Infinity,
    x1 = -Infinity;
  /** triângulos do cano, no espaço do eixo dele */
  const T = new Float32Array(3 * count);
  for (let k = 0; k < count; k++) {
    v.fromBufferAttribute(p, I.getX(from + k)).applyMatrix4(toAxis);
    v.toArray(T, 3 * k);
    x0 = Math.min(x0, v.x);
    x1 = Math.max(x1, v.x);
  }
  const lugar = parede(T, x0, x1);
  if (!lugar) return false;
  const { a, b, r, size } = lugar,
    volta = alvo.matrixWorld.clone().invert().multiply(axis),
    at = (x: number) => new THREE.Vector3(x, -r * Math.cos(PRUMO), r * Math.sin(PRUMO)).applyMatrix4(volta),
    k = new THREE.Vector3().setFromMatrixScale(volta).x,
    s = traco(codigo, at(a), at(b), size * k),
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
  // entra logo depois dos triângulos do cano, como parte dele; o que vem depois anda para a frente
  const corte = from + count,
    mais = s.index.length,
    idx = new Uint32Array(I.count + mais);
  idx.set((I.array as Uint32Array).subarray(0, corte));
  s.index.forEach((q, i) => (idx[corte + i] = q + n0));
  idx.set((I.array as Uint32Array).subarray(corte), corte + mais);
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  g.groups.forEach((q, i) => out.addGroup(q.start + (i > grupo ? mais : 0), q.count + (i === grupo ? mais : 0), q.materialIndex));
  if (parte) {
    for (const q of alvo.userData.pecas as [string, number, number, number][])
      if (q[1] === grupo && q[2] >= parte[2] + parte[3]) q[2] += mais;
    parte[3] += mais;
  }
  out.userData = g.userData;
  alvo.geometry = out;
  return true;
}
