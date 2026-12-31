import * as THREE from 'three';
import { poseAt, sampleTimes } from '../doc/anim.ts';
import { strToU8, zipSync } from 'fflate';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { USDZExporter } from 'three/examples/jsm/exporters/USDZExporter.js';
import type { Studio } from '../doc/studio.ts';
import type { Obj } from '../doc/types.ts';
import type { Asset } from '../render/assets.ts';
import { AVISO } from '../runtime/marca.ts';
import { assina, dadosDe, seloDe, type Selo } from './assinatura.ts';
import type { Frames } from './jogo.ts';
import type { View } from '../render/view.ts';
import { MeshoptSimplifier } from 'meshoptimizer';

export type Format = 'glb' | 'usdz' | 'obj' | 'stl' | 'ply' | 'texturas';
export interface ExportOpts {
  format: Format;
  tex?: number;
  image?: 'png' | 'jpeg' | 'webp';
  only?: string[];
  /** limite de triângulos do modelo inteiro, mantendo UV e texturas */ tris?: number;
  /** versão de jogo: malha leve com o relevo no mapa normal e uma folha de textura (personagem: uma por parte do corpo); tris vale para o modelo inteiro */ jogo?: boolean;
  /** tira o que nunca aparece em nenhuma animação; já vem ligado em personagem com ossos */ esconder?: boolean;
  /** 1 = uma folha só, mesmo com ossos */ folhas?: number;
  /** cópias viram nós que dividem a mesma malha, em vez de uma malha só: é o que os motores esperam de um cenário */ nos?: boolean;
  /** assa de novo cada peça na nitidez que a folha permite, em vez de copiar a da tela */ refazer?: boolean;
  onStep?: (s: string) => void;
}
export interface OutFile {
  name: string;
  data: Uint8Array;
  type: string;
}
export interface Pics {
  map: HTMLCanvasElement;
  orm: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  emissive: HTMLCanvasElement | null;
  glow: number;
}
const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60) || 'modelo';
const canvas = (d: Uint8ClampedArray, n: number, max: number) => {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  c.getContext('2d')!.putImageData(new ImageData(d as any, n, n), 0, 0);
  if (n <= max) return c;
  const q = document.createElement('canvas');
  q.width = q.height = max;
  const x = q.getContext('2d')!;
  x.imageSmoothingQuality = 'high';
  x.drawImage(c, 0, 0, max, max);
  return q;
};

/** lê as texturas assadas da GPU no formato que os outros programas esperam */
/**
 * O estúdio ilumina com pouca luz e muito contraste; outros programas abrem o arquivo num ambiente claro, onde madeira e polímero
 * desbotam. Escurece isso, e o aço oxidado só um pouco: mais do que isso ele devolve menos luz que um plástico e as lâmpadas do mapa
 * não aparecem nele. Aço polido, quinas gastas e metais coloridos ficam como estão.
 */
export function studioTone(map: Uint8ClampedArray, orm: Uint8ClampedArray): void {
  const lin = Float32Array.from({ length: 256 }, (_, i) => ((i /= 255) <= 0.04045 ? i / 12.92 : ((i + 0.055) / 1.055) ** 2.4)),
    enc = (x: number) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055) * 255;
  for (let i = 0; i < map.length; i += 4) {
    const r = lin[map[i]],
      g = lin[map[i + 1]],
      b = lin[map[i + 2]],
      me = orm[i + 2] / 255,
      hi = Math.max(r, g, b),
      t = Math.min(1, Math.max(0, (0.2126 * r + 0.7152 * g + 0.0722 * b - 0.17) / 0.25)),
      // quanto de cor o metal tem: latão, cobre e ouro não escurecem
      c = hi > 0 ? Math.min(1, Math.max(0, ((hi - Math.min(r, g, b)) / hi - 0.3) / 0.3)) : 0,
      keep = Math.max(t * t * (3 - 2 * t), c),
      f = (1 - me) * 0.55 + me * (0.8 + 0.2 * keep);
    map[i] = enc(r * f);
    map[i + 1] = enc(g * f);
    map[i + 2] = enc(b * f);
  }
}
export function readTextures(
  v: View,
  a: Pick<Asset, 'tex' | 'src'>,
  max = 4096,
  tone = false,
  relief?: THREE.WebGLRenderTarget | null,
): Pics {
  const t = a.tex!,
    n = t.res,
    rd = (i: number) => {
      const b = new Uint8Array(n * n * 4);
      if (i === 2 && relief) v.r.readRenderTargetPixels(relief, 0, 0, n, n, b);
      else v.r.readRenderTargetPixels(t.rt, 0, 0, n, n, b, undefined, i);
      return new Uint8ClampedArray(b.buffer);
    };
  const map = rd(0),
    orm = rd(1),
    nm = rd(2),
    cut = a.src.mats.some((m) => m.phys.alpha);
  for (let i = 0; i < n * n * 4; i += 4) {
    if (!cut) map[i + 3] = 255;
    const ao = nm[i + 2] / 255;
    orm[i] *= ao;
    orm[i + 3] = 255;
    const x = nm[i] / 127.5 - 1,
      y = nm[i + 1] / 127.5 - 1,
      z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
    nm[i + 1] = 255 - nm[i + 1];
    nm[i + 2] = (z * 0.5 + 0.5) * 255;
    nm[i + 3] = 255;
  }
  if (tone) studioTone(map, orm);
  let emissive: HTMLCanvasElement | null = null,
    glow = 1;
  if (t.emissive) {
    const h = new Uint16Array(n * n * 4),
      F = THREE.DataUtils.fromHalfFloat,
      e = new Uint8ClampedArray(n * n * 4);
    v.r.readRenderTargetPixels(t.rt, 0, 0, n, n, h as any, undefined, 3);
    const f = new Float32Array(n * n * 3);
    let m = 1e-6;
    for (let i = 0; i < n * n; i++)
      for (let k = 0; k < 3; k++) {
        const q = F(h[4 * i + k]);
        f[3 * i + k] = q;
        if (q > m) m = q;
      }
    glow = m;
    const enc = (x: number) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055) * 255;
    for (let i = 0; i < n * n; i++) {
      for (let k = 0; k < 3; k++) e[4 * i + k] = enc(f[3 * i + k] / m);
      e[4 * i + 3] = 255;
    }
    emissive = canvas(e, n, max);
  }
  return { map: canvas(map, n, max), orm: canvas(orm, n, max), normal: canvas(nm, n, max), emissive, glow };
}
/** cena three limpa: materiais padrão + imagens, pronta para qualquer exportador */
export async function buildScene(v: View, o: ExportOpts): Promise<{ scene: THREE.Scene; pics: Map<string, Pics>; dispose: () => void }> {
  const scene = new THREE.Scene(),
    pics = new Map<string, Pics>(),
    G = new Map<Asset, THREE.BufferGeometry>(),
    M = new Map<Asset, THREE.Material[]>(),
    max = o.tex ?? 2048,
    mime = 'image/' + (o.image ?? 'png');
  const keep = o.only && new Set(o.only),
    nodes = [...v.nodes.values()].filter((n) => !n.o.hidden),
    at = new Map<string, THREE.Object3D>();
  const wanted = (id: string) => {
    if (!keep) return true;
    let q = v.nodes.get(id);
    while (q) {
      if (keep.has(q.o.id)) return true;
      q = q.o.parent ? v.nodes.get(q.o.parent) : undefined;
    }
    return false;
  };
  // triângulos por peça, para dividir o corte por igual
  let ratio = 1;
  if (o.tris) {
    await MeshoptSimplifier.ready;
    let n = 0;
    for (const q of nodes) if (q.a && wanted(q.o.id)) n += (q.a.src.geo.index.length / 3) * ((q.inst?.length ?? 16) / 16);
    ratio = Math.min(1, o.tris / Math.max(1, n));
  }
  const geo = (a: Asset) => {
    let g = G.get(a);
    if (!g) {
      const s = a.src.geo;
      g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(s.position, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(s.normal, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(s.uv, 2));
      const t = s.tangent.slice();
      for (let i = 3; i < t.length; i += 4) t[i] = -t[i];
      g.setAttribute('tangent', new THREE.BufferAttribute(t, 4));
      if (s.joints && s.weights) {
        g.setAttribute('skinIndex', new THREE.BufferAttribute(s.joints, 4));
        g.setAttribute('skinWeight', new THREE.BufferAttribute(s.weights, 4));
      }
      if (ratio < 1) {
        const L: Uint32Array[] = [],
          A = new Float32Array((s.uv.length / 2) * 5);
        for (let i = 0; i < s.uv.length / 2; i++)
          A.set([s.normal[3 * i], s.normal[3 * i + 1], s.normal[3 * i + 2], s.uv[2 * i], s.uv[2 * i + 1]], 5 * i);
        let at0 = 0;
        s.groups.forEach((q, i) => {
          const [r] = MeshoptSimplifier.simplifyWithAttributes(
            s.index.slice(q.start, q.start + q.count),
            s.position,
            3,
            A,
            5,
            [0.5, 0.5, 0.5, 1, 1],
            null,
            Math.max(12, Math.floor((q.count * ratio) / 3) * 3),
            0.2,
            ['Permissive'],
          );
          L.push(r);
          g!.addGroup(at0, r.length, i);
          at0 += r.length;
        });
        const all = new Uint32Array(at0);
        let k = 0;
        for (const r of L) {
          all.set(r, k);
          k += r.length;
        }
        g.setIndex(new THREE.BufferAttribute(all, 1));
        trim(g);
      } else {
        g.setIndex(new THREE.BufferAttribute(s.index, 1));
        s.groups.forEach((q, i) => g!.addGroup(q.start, q.count, i));
      }
      G.set(a, g);
    }
    return g;
  };
  const mats = (a: Asset, name: string): THREE.Material[] => {
    let m = M.get(a);
    if (!m && a.tiles) {
      // quadros em repetição: um material para todas as peças que dividem o mesmo quadro
      m = a.tiles.map((t, i) => mats(t, t.src.mats[0].name ?? `${name} ${a.src.geo.groups[i].name}`.trim())[0]);
      M.set(a, m);
    }
    if (!m) {
      const p = readTextures(v, a, max, true);
      let k = slug(name),
        i = 2;
      while (pics.has(k)) k = slug(name) + '_' + i++;
      pics.set(k, p);
      // JPEG não guarda transparência: folha, rede e tela de arame ficam em PNG
      const vaza = a.materials.some((q) => q.alphaTest > 0 || q.transparent);
      const tx = (c: HTMLCanvasElement | null, s: string, srgb = false) => {
        if (!c) return null;
        const t = new THREE.CanvasTexture(c);
        t.flipY = false;
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.name = `${k}_${s}`;
        t.userData.mimeType = mime === 'image/jpeg' && (s === 'normal' || (s === 'cor' && vaza)) ? 'image/png' : mime;
        t.wrapS = t.wrapT = a.frame ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
        return t;
      };
      const cm = tx(p.map, 'cor', true),
        om = tx(p.orm, 'orm'),
        nm = tx(p.normal, 'normal'),
        em = tx(p.emissive, 'luz', true);
      m = a.src.geo.groups.map((g, i2) => {
        const q = a.materials[i2],
          r = new THREE.MeshPhysicalMaterial();
        r.name = `${name}${g.name ? ' ' + g.name : ''}`;
        r.map = cm;
        r.roughnessMap = r.metalnessMap = r.aoMap = om;
        r.normalMap = nm;
        r.roughness = r.metalness = 1;
        if (em) {
          r.emissiveMap = em;
          r.emissive.set(0xffffff);
          r.emissiveIntensity = p.glow * (q.emissiveIntensity ?? 1);
        }
        for (const f of [
          'clearcoat',
          'clearcoatRoughness',
          'sheen',
          'sheenRoughness',
          'transmission',
          'ior',
          'thickness',
          'attenuationDistance',
          'iridescence',
          'iridescenceIOR',
          'anisotropy',
          'anisotropyRotation',
          'specularIntensity',
          'dispersion',
          'side',
          'alphaTest',
          'transparent',
        ] as const)
          (r as any)[f] = (q as any)[f];
        r.sheenColor.copy(q.sheenColor);
        r.attenuationColor.copy(q.attenuationColor);
        return r;
      });
      M.set(a, m);
    }
    return m;
  };
  for (const n of nodes) {
    const g = new THREE.Group();
    g.name = n.o.id;
    n.g.matrix.decompose(g.position, g.quaternion, g.scale);
    at.set(n.o.id, g);
  }
  let done = 0;
  const bent: [THREE.SkinnedMesh, NonNullable<Obj['skin']>][] = [];
  for (const n of nodes) {
    const g = at.get(n.o.id)!,
      par = n.o.parent ? at.get(n.o.parent) : null;
    (par ?? scene).add(g);
    if (!n.a || !wanted(n.o.id)) continue;
    if (!n.a.tex) continue;
    o.onStep?.(`Peça ${++done} de ${nodes.length}`);
    await new Promise((r) => setTimeout(r, 0));
    const inst = n.inst;
    const gm = geo(n.a),
      mt = mats(n.a, n.o.id);
    if (n.o.skin && gm.getAttribute('skinIndex')) {
      // malha com ossos fica na raiz: quem a move são os ossos
      const m = new THREE.SkinnedMesh(gm, mt.length === 1 ? mt[0] : mt);
      m.name = n.o.id;
      m.frustumCulled = false;
      scene.add(m);
      bent.push([m, n.o.skin]);
    } else if (!inst) {
      const m = new THREE.Mesh(gm, mt.length === 1 ? mt[0] : mt);
      m.name = n.o.id;
      g.add(m);
    } else if (o.nos) {
      for (let i = 0; i < inst.length; i += 16) {
        const m = new THREE.Mesh(gm, mt.length === 1 ? mt[0] : mt);
        m.name = `${n.o.id} ${i / 16 + 1}`;
        new THREE.Matrix4().fromArray(inst, i).decompose(m.position, m.quaternion, m.scale);
        g.add(m);
      }
    } else {
      const m = new THREE.Mesh(merged(gm, inst), mt.length === 1 ? mt[0] : mt);
      m.name = n.o.id;
      g.add(m);
    }
  }
  for (const [m, k] of bent)
    m.bind(
      new THREE.Skeleton(
        k.joints.map((j) => at.get(j)! as unknown as THREE.Bone),
        k.joints.map((_, i) => new THREE.Matrix4().fromArray(k.bind, 16 * i)),
      ),
      new THREE.Matrix4(),
    );
  scene.updateMatrixWorld(true);
  return {
    scene,
    pics,
    dispose: () => {
      G.forEach((g) => g.dispose());
      M.forEach((l) =>
        l.forEach((m) => {
          for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap'] as const) (m as any)[k]?.dispose();
          m.dispose();
        }),
      );
    },
  };
}
/** tira vértices que nenhum triângulo usa */
function trim(g: THREE.BufferGeometry) {
  const I = g.index!.array as Uint32Array,
    n = g.getAttribute('position').count,
    map = new Int32Array(n).fill(-1);
  let k = 0;
  for (let i = 0; i < I.length; i++) {
    const a = I[i];
    if (map[a] < 0) map[a] = k++;
    I[i] = map[a];
  }
  for (const nm of Object.keys(g.attributes)) {
    const A = g.getAttribute(nm) as THREE.BufferAttribute,
      s = A.itemSize,
      o = nm === 'skinIndex' ? new Uint16Array(k * s) : new Float32Array(k * s);
    for (let i = 0; i < n; i++) if (map[i] >= 0) for (let j = 0; j < s; j++) o[map[i] * s + j] = A.array[i * s + j];
    g.setAttribute(nm, new THREE.BufferAttribute(o, s));
  }
}
/** cópias viram uma malha só, dividindo a mesma textura */
function merged(g: THREE.BufferGeometry, A: Float32Array): THREE.BufferGeometry {
  const n = A.length / 16,
    P = g.getAttribute('position'),
    N = g.getAttribute('normal'),
    U = g.getAttribute('uv'),
    T = g.getAttribute('tangent'),
    I = g.index!,
    k = P.count,
    o = new THREE.BufferGeometry(),
    p = new Float32Array(3 * k * n),
    q = new Float32Array(3 * k * n),
    u = new Float32Array(2 * k * n),
    t = new Float32Array(4 * k * n),
    ix = new Uint32Array(I.count * n),
    m = new THREE.Matrix4(),
    nm = new THREE.Matrix3(),
    v = new THREE.Vector3();
  for (let c = 0; c < n; c++) {
    m.fromArray(A, 16 * c);
    nm.getNormalMatrix(m);
    for (let i = 0; i < k; i++) {
      const z = c * k + i;
      v.fromBufferAttribute(P as any, i)
        .applyMatrix4(m)
        .toArray(p, 3 * z);
      v.fromBufferAttribute(N as any, i)
        .applyMatrix3(nm)
        .normalize()
        .toArray(q, 3 * z);
      u[2 * z] = U.getX(i);
      u[2 * z + 1] = U.getY(i);
      v.set(T.getX(i), T.getY(i), T.getZ(i))
        .transformDirection(m)
        .toArray(t, 4 * z);
      t[4 * z + 3] = T.getW(i);
    }
  }
  let w = 0;
  o.setAttribute('position', new THREE.BufferAttribute(p, 3));
  o.setAttribute('normal', new THREE.BufferAttribute(q, 3));
  o.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  o.setAttribute('tangent', new THREE.BufferAttribute(t, 4));
  g.groups.forEach((r) => {
    const s = w;
    for (let c = 0; c < n; c++) for (let i = 0; i < r.count; i++) ix[w++] = I.getX(r.start + i) + c * k;
    o.addGroup(s, w - s, r.materialIndex);
  });
  o.setIndex(new THREE.BufferAttribute(ix, 1));
  return o;
}
const png = (c: HTMLCanvasElement, type = 'image/png'): Promise<Uint8Array> =>
  new Promise((ok, no) =>
    c.toBlob((b) => (b ? b.arrayBuffer().then((x) => ok(new Uint8Array(x))) : no(new Error('A imagem não pôde ser gerada.'))), type, 0.95),
  );
/** cada malha em coordenadas da cena */
function* world(scene: THREE.Scene) {
  const L: THREE.Mesh[] = [];
  scene.traverse((o) => (o as THREE.Mesh).isMesh && L.push(o as THREE.Mesh));
  for (const m of L) {
    const g = m.geometry,
      P = g.getAttribute('position'),
      N = g.getAttribute('normal'),
      U = g.getAttribute('uv'),
      I = g.index!,
      nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld),
      v = new THREE.Vector3(),
      p = new Float32Array(P.count * 3),
      n = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P as any, i)
        .applyMatrix4(m.matrixWorld)
        .toArray(p, 3 * i);
      v.fromBufferAttribute(N as any, i)
        .applyMatrix3(nm)
        .normalize()
        .toArray(n, 3 * i);
    }
    yield { m, p, n, u: U.array as Float32Array, i: I.array as Uint32Array, flip: m.matrixWorld.determinant() < 0 };
  }
}

/** animações do projeto como clipes de nós, com o giro em quatérnios e as peças que somem com escala zero */
function clips(s: Studio, scene: THREE.Object3D, frames?: Frames): THREE.AnimationClip[] {
  const D = Math.PI / 180,
    by = new Map<string, THREE.Object3D>();
  scene.traverse((q) => q instanceof THREE.Group && !by.has(q.name) && by.set(q.name, q));
  return s.anims.value.map((c) => {
    const L: THREE.KeyframeTrack[] = [];
    for (const id in c.tracks) {
      const g = by.get(id),
        K = c.tracks[id];
      if (!g) continue;
      const T = sampleTimes(c, id),
        P = T.map((t) => (c.loop && t >= c.seconds ? poseAt({ ...c, loop: false }, t) : poseAt(c, t)).get(id)!),
        // osso realinhado com o membro: o movimento foi feito nos eixos antigos e passa para os novos
        f = frames?.get(id),
        p0 = f?.at ?? g.position,
        q0 = (f?.rot ?? g.quaternion).clone();
      if (K.some((k) => k.at))
        L.push(
          new THREE.VectorKeyframeTrack(
            `${g.uuid}.position`,
            T,
            P.flatMap((p) => {
              const q = new THREE.Vector3(p0.x + p.at[0], p0.y + p.at[1], p0.z + p.at[2]);
              return (f ? q.applyQuaternion(f.up) : q).toArray();
            }),
          ),
        );
      if (K.some((k) => k.rot))
        L.push(
          new THREE.QuaternionKeyframeTrack(
            `${g.uuid}.quaternion`,
            T,
            P.flatMap((p) => {
              const q = q0
                .clone()
                .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rot[0] * D, p.rot[1] * D, p.rot[2] * D, 'ZYX')));
              return (f ? q.premultiply(f.up).multiply(f.turn) : q).toArray();
            }),
          ),
        );
      if (K.some((k) => k.show !== undefined)) {
        const t = [...new Set([0, ...K.filter((k) => k.show !== undefined).map((k) => k.t)])].filter((x) => x <= c.seconds),
          e = g.scale;
        L.push(
          new THREE.VectorKeyframeTrack(
            `${g.uuid}.scale`,
            t,
            t.flatMap((x) => (poseAt({ ...c, loop: false }, x).get(id)!.show ? [e.x, e.y, e.z] : [1e-5, 1e-5, 1e-5])),
            THREE.InterpolateDiscrete,
          ),
        );
      }
    }
    const k = new THREE.AnimationClip(c.name, c.seconds, L);
    if (c.cues) k.userData = { sinais: c.cues.map(([t, nome]) => ({ t, nome })) } as any;
    return k;
  });
}
/** dá às imagens de um GLB o nome das texturas: é por ele que os motores chamam os arquivos que tiram de lá. Com selo, põe o aviso de direitos */
export function nameImages(b: ArrayBuffer, selo?: Selo | null): Uint8Array {
  const d = new DataView(b),
    n = d.getUint32(12, true),
    J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n)));
  for (const t of J.textures ?? []) if (t.name && J.images[t.source]) J.images[t.source].name ??= t.name;
  if (selo) Object.assign(J.asset, dadosDe(selo));
  const s = strToU8(JSON.stringify(J)),
    m = Math.ceil(s.length / 4) * 4,
    out = new Uint8Array(b.byteLength - n + m),
    o = new DataView(out.buffer);
  out.set(new Uint8Array(b, 0, 20));
  out.fill(32, 20, 20 + m);
  out.set(s, 20);
  out.set(new Uint8Array(b, 20 + n), 20 + m);
  o.setUint32(8, out.length, true);
  o.setUint32(12, m, true);
  return out;
}
export async function exportModel(s: Studio, o: ExportOpts): Promise<OutFile> {
  const v = s.view;
  if (!v) throw new Error('A janela 3D ainda não abriu.');
  o.onStep?.('Terminando as texturas');
  await s.settle();
  const name = slug(s.doc.value.name) + (o.jogo ? '_jogo' : ''),
    made: { scene: THREE.Scene; pics: Map<string, Pics>; frames?: Frames; dispose: () => void } = o.jogo
      ? await (await import('./jogo.ts')).gameScene(s, o)
      : await buildScene(v, o),
    { scene, pics, dispose } = made;
  try {
    let any = false;
    scene.traverse((q) => {
      if ((q as THREE.Mesh).isMesh) any = true;
    });
    if (!any) throw new Error('Não há nenhuma peça visível para exportar.');
    // modelo com a marca gravada sai assinado: aviso e série nos dados do arquivo e o código escondido na malha
    const selo = seloDe(s.objs.value);
    if (selo) assina(scene, selo);
    o.onStep?.('Gravando o arquivo');
    await new Promise((r) => setTimeout(r, 10));
    if (o.format === 'glb') {
      const b = (await new GLTFExporter().parseAsync(scene, {
        animations: clips(s, scene, made.frames),
        binary: true,
        onlyVisible: true,
        maxTextureSize: o.tex ?? 2048,
      } as any)) as ArrayBuffer;
      return { name: name + '.glb', data: nameImages(b, selo), type: 'model/gltf-binary' };
    }
    if (o.format === 'usdz') {
      scene.traverse((q) => {
        const m = q as THREE.Mesh;
        if (!m.isMesh || !Array.isArray(m.material)) return;
        const L = m.material,
          g = m.geometry;
        g.groups.forEach((r) => {
          const h = new THREE.BufferGeometry();
          for (const k of ['position', 'normal', 'uv']) h.setAttribute(k, g.getAttribute(k));
          h.setIndex(new THREE.BufferAttribute((g.index!.array as Uint32Array).slice(r.start, r.start + r.count), 1));
          const x = new THREE.Mesh(h, L[r.materialIndex!]);
          x.name = `${m.name}_${r.materialIndex}`;
          m.parent!.add(x);
        });
        m.visible = false;
        m.userData.kill = true;
      });
      const kill: THREE.Object3D[] = [];
      scene.traverse((q) => q.userData.kill && kill.push(q));
      kill.forEach((q) => q.removeFromParent());
      scene.updateMatrixWorld(true);
      return {
        name: name + '.usdz',
        data: (await new USDZExporter().parseAsync(scene, {
          quickLookCompatible: true,
          maxTextureSize: Math.min(2048, o.tex ?? 2048),
        } as any)) as Uint8Array,
        type: 'model/vnd.usdz+zip',
      };
    }
    if (o.format === 'stl') {
      let n = 0;
      const L = [...world(scene)];
      for (const w of L) n += w.i.length / 3;
      const b = new ArrayBuffer(84 + 50 * n),
        d = new DataView(b);
      if (selo) new Uint8Array(b).set(strToU8(`FERRABRAS ${selo.serie} (c) 2026. Todos os direitos reservados.`));
      d.setUint32(80, n, true);
      let q = 84;
      for (const w of L)
        for (let t = 0; t < w.i.length; t += 3) {
          const c = w.flip ? [0, 2, 1] : [0, 1, 2],
            P = c.map((k) => {
              const i = 3 * w.i[t + k];
              return [w.p[i] * 1000, -w.p[i + 2] * 1000, w.p[i + 1] * 1000];
            }),
            a = P[0],
            e = P[1].map((x, k) => x - a[k]),
            f = P[2].map((x, k) => x - a[k]),
            N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
            l = Math.hypot(...N) || 1;
          for (let k = 0; k < 3; k++) d.setFloat32(q + 4 * k, N[k] / l, true);
          for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) d.setFloat32(q + 12 + 12 * j + 4 * k, P[j][k], true);
          q += 50;
        }
      return { name: name + '.stl', data: new Uint8Array(b), type: 'model/stl' };
    }
    if (o.format === 'ply') {
      let nv = 0,
        nt = 0;
      const L = [...world(scene)];
      for (const w of L) {
        nv += w.p.length / 3;
        nt += w.i.length / 3;
      }
      const h = strToU8(
          `ply\nformat binary_little_endian 1.0\n${selo ? `comment ${selo.modelo} ${selo.serie}. ${AVISO}\n` : ''}element vertex ${nv}\nproperty float x\nproperty float y\nproperty float z\nproperty float nx\nproperty float ny\nproperty float nz\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nelement face ${nt}\nproperty list uchar int vertex_indices\nend_header\n`,
        ),
        out = new Uint8Array(h.length + nv * 27 + nt * 13),
        d = new DataView(out.buffer);
      out.set(h);
      let q = h.length,
        base = 0;
      for (const w of L) {
        const mt = (Array.isArray(w.m.material) ? w.m.material[0] : w.m.material) as THREE.MeshPhysicalMaterial,
          c = mt.map!.image as HTMLCanvasElement,
          R = c.width,
          px = c.getContext('2d')!.getImageData(0, 0, R, R).data;
        for (let i = 0; i < w.p.length / 3; i++) {
          for (let k = 0; k < 3; k++) {
            d.setFloat32(q + 4 * k, w.p[3 * i + k], true);
            d.setFloat32(q + 12 + 4 * k, w.n[3 * i + k], true);
          }
          const x = Math.min(R - 1, Math.floor(w.u[(2 * i) % w.u.length] * R)),
            y = Math.min(R - 1, Math.floor(w.u[(2 * i + 1) % w.u.length] * R)),
            j = 4 * (y * R + x);
          out[q + 24] = px[j];
          out[q + 25] = px[j + 1];
          out[q + 26] = px[j + 2];
          q += 27;
        }
      }
      for (const w of L) {
        for (let t = 0; t < w.i.length; t += 3) {
          out[q] = 3;
          for (let k = 0; k < 3; k++) d.setInt32(q + 1 + 4 * k, w.i[t + (w.flip && k ? 3 - k : k)] + base, true);
          q += 13;
        }
        base += w.p.length / 3;
      }
      return { name: name + '.ply', data: out, type: 'application/octet-stream' };
    }
    const files: Record<string, Uint8Array> = {},
      ext = o.image === 'jpeg' ? 'jpg' : (o.image ?? 'png'),
      ty = 'image/' + (o.image ?? 'png');
    for (const [k, p] of pics) {
      files[`${k}_cor.${ext}`] = await png(p.map, ty);
      files[`${k}_orm.${ext}`] = await png(p.orm, ty);
      files[`${k}_normal.png`] = await png(p.normal);
      if (p.emissive) files[`${k}_luz.${ext}`] = await png(p.emissive, ty);
    }
    if (o.format === 'texturas') {
      files['LEIA.txt'] = strToU8(
        'cor = cor de base (sRGB)\norm = R oclusão, G rugosidade, B metal (linear)\nnormal = mapa normal OpenGL (+Y)\nluz = emissão (sRGB)\n' +
          (selo ? `\n${selo.modelo}, série ${selo.serie}\n${AVISO}\n` : ''),
      );
      return { name: name + '_texturas.zip', data: zipSync(files, { level: 0 }), type: 'application/zip' };
    }
    // OBJ + MTL com mapas PBR
    let obj = `# ${s.doc.value.name}\n${selo ? `# ${selo.modelo} ${selo.serie}. ${AVISO}\n` : ''}mtllib ${name}.mtl\n`,
      mtl = '',
      vo = 1;
    const f = (x: number) => +x.toFixed(6),
      key = (m: THREE.MeshPhysicalMaterial) => m.map!.name.replace(/_cor$/, ''),
      seen = new Set<string>();
    for (const w of world(scene)) {
      const L = (Array.isArray(w.m.material) ? w.m.material : [w.m.material]) as THREE.MeshPhysicalMaterial[],
        nV = w.p.length / 3,
        a: string[] = [`o ${w.m.name}`];
      for (let i = 0; i < nV; i++) a.push(`v ${f(w.p[3 * i])} ${f(w.p[3 * i + 1])} ${f(w.p[3 * i + 2])}`);
      for (let i = 0; i < nV; i++) a.push(`vt ${f(w.u[2 * i])} ${f(1 - w.u[2 * i + 1])}`);
      for (let i = 0; i < nV; i++) a.push(`vn ${f(w.n[3 * i])} ${f(w.n[3 * i + 1])} ${f(w.n[3 * i + 2])}`);
      const gr = w.m.geometry.groups.length ? w.m.geometry.groups : [{ start: 0, count: w.i.length, materialIndex: 0 }];
      for (const g of gr) {
        const m = L[g.materialIndex ?? 0],
          nm = slug(m.name);
        if (!seen.has(nm)) {
          seen.add(nm);
          const k = key(m);
          mtl += `newmtl ${nm}\nKd 1 1 1\nPr 1\nPm 1\nmap_Kd ${k}_cor.${ext}\nnorm ${k}_normal.png\nmap_ORM ${k}_orm.${ext}\n${m.transmission ? `d ${1 - m.transmission * 0.8}\nNi ${m.ior}\n` : ''}\n`;
        }
        a.push(`usemtl ${nm}`);
        for (let t = g.start; t < g.start + g.count; t += 3)
          a.push(
            'f ' +
              (w.flip ? [0, 2, 1] : [0, 1, 2])
                .map((k) => {
                  const i = w.i[t + k] + vo;
                  return `${i}/${i}/${i}`;
                })
                .join(' '),
          );
      }
      vo += nV;
      obj += a.join('\n') + '\n';
    }
    files[name + '.obj'] = strToU8(obj);
    files[name + '.mtl'] = strToU8(mtl);
    return { name: name + '_obj.zip', data: zipSync(files, { level: 1 }), type: 'application/zip' };
  } finally {
    dispose();
  }
}
