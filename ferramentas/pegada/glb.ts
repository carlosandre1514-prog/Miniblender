/** leitor mínimo de GLB para medir modelos prontos: nós, malhas (também comprimidas com meshopt), peles e as matrizes de repouso */
import { readFileSync } from 'node:fs';
import { MeshoptDecoder } from 'meshoptimizer';
import * as M from '../../src/kernel/math.ts';

type V3 = M.V3;
type M4 = M.M4;
interface Node {
  name: string;
  children?: number[];
  mesh?: number;
  skin?: number;
  translation?: V3;
  rotation?: [number, number, number, number];
  scale?: V3;
  matrix?: M4;
}
const TYPE = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array } as const,
  MAX: Record<number, number> = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 },
  SIZE: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
export const quatM = ([x, y, z, w]: number[]): M4 => [
  1 - 2 * (y * y + z * z),
  2 * (x * y + z * w),
  2 * (x * z - y * w),
  0,
  2 * (x * y - z * w),
  1 - 2 * (x * x + z * z),
  2 * (y * z + x * w),
  0,
  2 * (x * z + y * w),
  2 * (y * z - x * w),
  1 - 2 * (x * x + y * y),
  0,
  0,
  0,
  0,
  1,
];
/** giro de uma matriz, sem a escala, como [x, y, z, w] */
export function quatOf(m: M4): [number, number, number, number] {
  const [a, b, c] = [0, 4, 8].map((i) => M.norm([m[i], m[i + 1], m[i + 2]])),
    t = a[0] + b[1] + c[2];
  let q: number[];
  if (t > 0) {
    const s = 0.5 / Math.sqrt(t + 1);
    q = [(b[2] - c[1]) * s, (c[0] - a[2]) * s, (a[1] - b[0]) * s, 0.25 / s];
  } else if (a[0] > b[1] && a[0] > c[2]) {
    const s = 2 * Math.sqrt(1 + a[0] - b[1] - c[2]);
    q = [0.25 * s, (b[0] + a[1]) / s, (c[0] + a[2]) / s, (b[2] - c[1]) / s];
  } else if (b[1] > c[2]) {
    const s = 2 * Math.sqrt(1 + b[1] - a[0] - c[2]);
    q = [(b[0] + a[1]) / s, 0.25 * s, (c[1] + b[2]) / s, (c[0] - a[2]) / s];
  } else {
    const s = 2 * Math.sqrt(1 + c[2] - a[0] - b[1]);
    q = [(c[0] + a[2]) / s, (c[1] + b[2]) / s, 0.25 * s, (a[1] - b[0]) / s];
  }
  const l = Math.hypot(...q);
  return q.map((v) => v / l) as [number, number, number, number];
}
/** triângulos de uma peça da cena, já no lugar dela */
export interface Part {
  name: string;
  /** nomes dos nós acima dela, da raiz para baixo */ path: string[];
  tris: Float32Array;
}
export class Glb {
  nodes: Node[];
  world: M4[] = [];
  private j: any;
  private bin: Uint8Array;
  private views = new Map<number, Uint8Array>();
  private up: number[] = [];
  static async open(file: string): Promise<Glb> {
    await MeshoptDecoder.ready;
    return new Glb(readFileSync(file));
  }
  private constructor(b: Buffer) {
    const n = b.readUInt32LE(12);
    this.j = JSON.parse(b.toString('utf8', 20, 20 + n));
    this.bin = b.subarray(28 + n);
    this.nodes = this.j.nodes;
    this.nodes.forEach((k, i) => k.children?.forEach((c) => (this.up[c] = i)));
    const walk = (i: number, W: M4) => {
      const k = this.nodes[i];
      this.world[i] = M.mmul(
        W,
        k.matrix ??
          M.mmul(
            M.translation(k.translation ?? [0, 0, 0]),
            M.mmul(quatM(k.rotation ?? [0, 0, 0, 1]), M.scaling(k.scale ?? ([1, 1, 1] as V3))),
          ),
      );
      k.children?.forEach((c) => walk(c, this.world[i]));
    };
    this.nodes.forEach((_, i) => this.up[i] === undefined && walk(i, M.ident()));
  }
  id(name: string): number {
    return this.nodes.findIndex((k) => k.name === name);
  }
  /** lugar de um nó no mundo, no repouso */
  at(name: string): V3 | undefined {
    const i = this.id(name);
    return i < 0 ? undefined : (this.world[i].slice(12, 15) as V3);
  }
  path(i: number): string[] {
    const L: string[] = [];
    for (let k: number | undefined = i; k !== undefined; k = this.up[k]) L.unshift(this.nodes[k].name);
    return L;
  }
  private view(i: number): Uint8Array {
    let v = this.views.get(i);
    if (!v) {
      const b = this.j.bufferViews[i],
        c = b.extensions?.EXT_meshopt_compression;
      if (c) {
        v = new Uint8Array(c.count * c.byteStride);
        MeshoptDecoder.decodeGltfBuffer(
          v,
          c.count,
          c.byteStride,
          this.bin.subarray(c.byteOffset ?? 0, (c.byteOffset ?? 0) + c.byteLength),
          c.mode,
          c.filter ?? 'NONE',
        );
      } else v = this.bin.subarray(b.byteOffset ?? 0, (b.byteOffset ?? 0) + b.byteLength);
      this.views.set(i, v);
    }
    return v;
  }
  /** os números de um acessor, um depois do outro */
  read(i: number): Float64Array {
    const a = this.j.accessors[i],
      n = SIZE[a.type],
      K = TYPE[a.componentType as keyof typeof TYPE],
      st = this.j.bufferViews[a.bufferView].byteStride ?? n * K.BYTES_PER_ELEMENT,
      v = this.view(a.bufferView),
      d = new DataView(v.buffer, v.byteOffset, v.byteLength),
      out = new Float64Array(a.count * n),
      get = {
        5120: (o: number) => d.getInt8(o),
        5121: (o: number) => d.getUint8(o),
        5122: (o: number) => d.getInt16(o, true),
        5123: (o: number) => d.getUint16(o, true),
        5125: (o: number) => d.getUint32(o, true),
        5126: (o: number) => d.getFloat32(o, true),
      }[a.componentType as keyof typeof TYPE],
      s = a.normalized ? 1 / MAX[a.componentType] : 1;
    for (let k = 0; k < a.count; k++)
      for (let c = 0; c < n; c++) out[k * n + c] = Math.max(a.normalized ? -1 : -Infinity, get((a.byteOffset ?? 0) + k * st + c * K.BYTES_PER_ELEMENT) * s);
    return out;
  }
  /** todas as peças com malha, em triângulos soltos no mundo */
  parts(): Part[] {
    return this.nodes.flatMap((k, i) => {
      if (k.mesh === undefined) return [];
      const L: number[] = [],
        W = this.world[i];
      for (const p of this.j.meshes[k.mesh].primitives) {
        const P = this.read(p.attributes.POSITION),
          I = this.read(p.indices);
        for (const q of I) L.push(...M.xf(W, [P[3 * q], P[3 * q + 1], P[3 * q + 2]]));
      }
      return [{ name: k.name, path: this.path(i), tris: Float32Array.from(L) }];
    });
  }
  /** a pele de um personagem na pose em que foi vestida: ossos e triângulos (em metros) presos sobretudo a eles */
  skin(): { bone: Record<string, M4>; tris: (on: RegExp) => Float32Array } {
    const bone: Record<string, M4> = {},
      mesh: { P: Float64Array; I: Float64Array; J: Float64Array; W: Float64Array; names: string[]; X: M4 }[] = [];
    for (const k of this.nodes) {
      if (k.skin === undefined || k.mesh === undefined) continue;
      const s = this.j.skins[k.skin],
        ibm = this.read(s.inverseBindMatrices),
        names = s.joints.map((q: number) => this.nodes[q].name),
        // a escala da malha comprimida vem embutida aqui: o quadril diz quanto é
        B = names.map((_: string, i: number) => M.invert(Array.from(ibm.slice(16 * i, 16 * i + 16)) as M4)),
        u = M.len([B[0][0], B[0][1], B[0][2]]),
        r = names.indexOf('Hips'),
        o = B[r].slice(12, 15) as V3,
        X: M4 = M.mmul(M.scaling([1 / u, 1 / u, 1 / u]), M.translation(M.neg(o)));
      names.forEach((n: string, i: number) => (bone[n] ??= M.mmul(X, B[i])));
      for (const p of this.j.meshes[k.mesh].primitives)
        mesh.push({
          P: this.read(p.attributes.POSITION),
          I: this.read(p.indices),
          J: this.read(p.attributes.JOINTS_0),
          W: this.read(p.attributes.WEIGHTS_0),
          names,
          X,
        });
    }
    return {
      bone,
      tris: (on) => {
        const L: number[] = [];
        for (const { P, I, J, W, names, X } of mesh)
          for (let t = 0; t < I.length; t += 3) {
            let w = 0;
            for (let c = 0; c < 3; c++) for (let q = 0; q < 4; q++) if (on.test(names[J[4 * I[t + c] + q]])) w += W[4 * I[t + c] + q];
            if (w > 1.5) for (let c = 0; c < 3; c++) L.push(...M.xf(X, [0, 1, 2].map((e) => P[3 * I[t + c] + e]) as V3));
          }
        return Float32Array.from(L);
      },
    };
  }
}
