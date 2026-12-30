/** Abre o pacote leve de uma arma (arma.json, feito por ferramentas/pacote.mjs). Serve às páginas e ao jogo. */
import { unzlibSync } from 'fflate';
import * as THREE from 'three';
import type { Effect } from '../fx/engine.ts';
import type { V3 } from '../kernel/math.ts';
import type { Sight } from '../doc/sight.ts';

export interface PackPart {
  /** nome do grupo que os efeitos acendem, ou do que sobrou */ id: string;
  /** pedaço da lista de índices */ i: number;
  n: number;
  /** qual material, quando não é o primeiro */ mat?: number;
  /** pedra lapidada */ gema?: boolean;
  /** peças da receita que ficaram dentro */ tem: string[];
}
export interface PackNode {
  id: string;
  pai: string | null;
  em: V3;
  giro: [number, number, number, number];
  tam: V3;
  /** o mesmo repouso como está na receita, com o giro em graus */ at?: V3;
  rot?: V3;
  scale?: V3;
  pecas?: PackPart[];
  malha?: { v: number; i: number };
}
export interface PackTrack {
  no: string;
  de: 'em' | 'giro' | 'tam';
  salto?: boolean;
  t: number[];
  v: number[];
}
export interface PackClip {
  nome: string;
  seg: number;
  volta: boolean;
  sinais: [number, string][];
  trilhas: PackTrack[];
}
export interface PackSound {
  nome: string;
  quando: string[];
  arquivos: string[];
  seg: number;
  volta?: boolean;
  /** segundos até o estouro, na gravação sem compressão */ ataque: number;
}
/** material fora do comum: vidro ou plástico fumê, ou recorte pela transparência da textura */
export interface PackMat {
  vidro?: boolean;
  opacidade?: number;
  recorte?: boolean;
}
/** pedra lapidada: o que o sombreador ao vivo precisa saber dela */
export interface PackGem {
  /** sem cor, o tom vem da textura, ponto a ponto */ cor?: string;
  /** tamanho das facetas do fundo, em metros */ tam: number;
  /** luz própria */ luz: number;
  /** cor cheia: quanto o tom da textura enche a pedra, por baixo dos cacos de luz */ cheia?: number;
  /** quanto da cena ela espelha */ ambiente: number;
  ior: number;
  /** verniz por cima, a aspereza dele e a força do reflexo da pele */ capa: number;
  capaAspera: number;
  espelho: number;
}
export interface PackFile {
  nome: string;
  /** metros por unidade guardada */ escala: number;
  /** força da luz própria */ brilho: number;
  /** só quando a arma tem mais de um */ materiais?: PackMat[];
  /** só nas armas com pedra lapidada */ gema?: PackGem;
  /** como se olha pela arma: o tipo de mira e o que o vidro mostra */ optica?: Sight;
  nos: PackNode[];
  clipes: PackClip[];
  efeitos: Effect[];
  sons: PackSound[];
  bytes: number;
  dados: string;
}

const bytes64 = (s: string): Uint8Array => {
  const z = atob(s),
    b = new Uint8Array(z.length);
  for (let i = 0; i < b.length; i++) b[i] = z.charCodeAt(i);
  return b;
};
/** malha de cada eixo. Posição solta das outras medidas: a placa do celular lê a posição duas vezes */
export function openPack(f: PackFile): Map<string, THREE.BufferGeometry> {
  const all = unzlibSync(bytes64(f.dados), { out: new Uint8Array(f.bytes) }),
    out = new Map<string, THREE.BufferGeometry>();
  let at = 0;
  const take = (n: number) => all.subarray(at, (at += n)),
    /** desfaz as diferenças entre vizinhos; w medidas por vértice, guardadas de step em step */
    read = (o: Int16Array | Uint16Array | Int8Array, n: number, w: number, step: number, wide: boolean) => {
      const m = wide ? 65535 : 255;
      for (let c = 0; c < w; c++) {
        const lo = take(n),
          hi = wide ? take(n) : null;
        let v = 0;
        for (let i = 0; i < n; i++) {
          const z = hi ? lo[i] | (hi[i] << 8) : lo[i];
          v = (v + (z & 1 ? -((z + 1) >> 1) : z >> 1)) & m;
          o[i * step + c] = v;
        }
      }
      return o;
    };
  for (const q of f.nos) {
    if (!q.malha) continue;
    const { v: n, i: k } = q.malha,
      p = read(new Int16Array(3 * n), n, 3, 3, true),
      pos = new Float32Array(3 * n);
    for (let i = 0; i < pos.length; i++) pos[i] = p[i] * f.escala;
    const nor = read(new Int16Array(4 * n), n, 3, 4, true),
      uv = read(new Uint16Array(2 * n), n, 2, 2, true),
      tan = read(new Int8Array(4 * n), n, 4, 4, false),
      idx = n > 65535 ? new Uint32Array(k) : new Uint16Array(k),
      [a, b, c] = [take(k), take(k), take(k)];
    let top = 0;
    for (let i = 0; i < k; i++) {
      const e = a[i] | (b[i] << 8) | (c[i] << 16);
      idx[i] = top - e;
      if (!e) top++;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true));
    g.setAttribute('tangent', new THREE.BufferAttribute(tan, 4, true));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingBox();
    g.boundingSphere = g.boundingBox!.getBoundingSphere(new THREE.Sphere());
    out.set(q.id, g);
  }
  return out;
}
