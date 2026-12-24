/** Cena de exportação da versão de jogo: uma textura só, malha leve e os eixos das animações como nós de verdade. */
import * as THREE from 'three';
import type { Studio } from '../doc/studio.ts';
import { buildGame, type GameModel } from '../game/build.ts';
import type { ExportOpts } from './export.ts';
import { readTextures } from './export.ts';

/** nós que precisam sobreviver: o que se anima, os pontos vazios de encaixe e quem está acima deles */
export function jointsOf(s: Studio): { bones: string[]; bone: (id: string) => number } {
  const by = new Map(s.objs.value.map((o) => [o.id, o])),
    moving = new Set(s.anims.value.flatMap((c) => Object.keys(c.tracks))),
    keep = new Set<string>(),
    full = new Set(s.objs.value.map((o) => o.parent).filter(Boolean));
  for (const o of s.objs.value) {
    const empty = !o.mesh && !full.has(o.id);
    if (!moving.has(o.id) && !empty) continue;
    for (let q: string | null | undefined = o.id; q; q = by.get(q)?.parent) keep.add(q);
  }
  // sempre há uma raiz, mesmo num modelo parado
  const bones = s.objs.value.filter((o) => keep.has(o.id)).map((o) => o.id);
  return {
    bones,
    bone: (id) => {
      for (let q: string | null | undefined = id; q; q = by.get(q)?.parent) if (keep.has(q)) return bones.indexOf(q) + 1;
      return 0;
    },
  };
}

export async function gameScene(
  s: Studio,
  o: ExportOpts,
): Promise<{ scene: THREE.Scene; pics: Map<string, ReturnType<typeof readTextures>>; stats: GameModel['stats']; dispose: () => void }> {
  const v = s.view!,
    { bones, bone } = jointsOf(s),
    only = o.only && new Set(o.only),
    by = new Map(s.objs.value.map((q) => [q.id, q])),
    wanted = (id: string) => {
      if (!only) return true;
      for (let q: string | null | undefined = id; q; q = by.get(q)?.parent) if (only.has(q)) return true;
      return false;
    },
    tex = o.tex ?? 2048,
    g = await buildGame(
      v,
      { tris: o.tris ?? 15000, tex, fine: true },
      { piece: (id) => ({ bone: bone(id), skip: !wanted(id) }), say: (t) => o.onStep?.(t) },
    );
  try {
    const { low } = g,
      name = s.doc.value.name || 'Modelo',
      scene = new THREE.Scene(),
      cut = low.groups.some((q) => q.cls),
      p = readTextures(v, { tex: g.tex, src: { mats: [{ phys: { alpha: cut || undefined } }] } } as any, tex),
      mime = 'image/' + (o.image ?? 'png'),
      tx = (c: HTMLCanvasElement | null, k: string, srgb = false) => {
        if (!c) return null;
        const t = new THREE.CanvasTexture(c);
        t.flipY = false;
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.name = `${name}_${k}`;
        t.userData.mimeType = k === 'normal' && mime === 'image/jpeg' ? 'image/png' : mime;
        t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
        return t;
      },
      cor = tx(p.map, 'cor', true),
      orm = tx(p.orm, 'orm'),
      normal = tx(p.normal, 'normal'),
      luz = tx(p.emissive, 'luz', true),
      mats = low.groups.map((q) => {
        const m = new THREE.MeshStandardMaterial({ map: cor, normalMap: normal, roughness: 1, metalness: 1 });
        m.name = name + ['', ' recorte', ' vidro'][q.cls];
        m.roughnessMap = m.metalnessMap = m.aoMap = orm;
        if (q.cls === 1) {
          m.alphaTest = 0.5;
          m.side = THREE.DoubleSide;
        }
        if (q.cls === 2) m.transparent = true;
        if (luz) {
          m.emissiveMap = luz;
          m.emissive.set(0xffffff);
          m.emissiveIntensity = p.glow;
        }
        return m;
      }),
      at = new Map<string, THREE.Group>();
    for (const id of bones) {
      const q = new THREE.Group();
      q.name = id;
      v.nodes.get(id)!.g.matrix.decompose(q.position, q.quaternion, q.scale);
      at.set(id, q);
    }
    for (const id of bones) (at.get(by.get(id)!.parent ?? '') ?? scene).add(at.get(id)!);
    scene.updateMatrixWorld(true);
    // um pedaço da malha para cada eixo, já no espaço dele
    const boneOf = g.parts.map(bone);
    for (let b = 0; b <= bones.length; b++) {
      const host = b ? at.get(bones[b - 1])! : scene,
        inv = host.matrixWorld.clone().invert(),
        map = new Map<number, number>(),
        I: number[] = [],
        geo = new THREE.BufferGeometry(),
        used: THREE.Material[] = [];
      low.groups.forEach((q, i) => {
        const from = I.length;
        for (let c = q.start; c < q.start + q.count; c += 3) {
          if (boneOf[low.tag[c / 3]] !== b) continue;
          for (let k = 0; k < 3; k++) {
            const x = low.index[c + k];
            let y = map.get(x);
            if (y === undefined) map.set(x, (y = map.size));
            I.push(y);
          }
        }
        if (I.length > from) geo.addGroup(from, I.length - from, used.push(mats[i]) - 1);
      });
      if (!I.length) continue;
      const take = (A: Float32Array, n: number) => {
        const r = new Float32Array(map.size * n);
        for (const [x, y] of map) for (let k = 0; k < n; k++) r[n * y + k] = A[n * x + k];
        return new THREE.BufferAttribute(r, n);
      };
      geo.setAttribute('position', take(low.position, 3));
      geo.setAttribute('normal', take(low.normal, 3));
      geo.setAttribute('uv', take(low.uv, 2));
      const t = take(low.tangent, 4);
      for (let i = 3; i < t.array.length; i += 4) t.array[i] = -t.array[i];
      geo.setAttribute('tangent', t);
      geo.setIndex(I);
      geo.applyMatrix4(inv);
      const m = new THREE.Mesh(geo, used.length === 1 ? used[0] : used);
      m.name = b ? bones[b - 1] + '_malha' : name;
      host.add(m);
    }
    return {
      scene,
      pics: new Map([[name, p]]),
      stats: g.stats,
      dispose() {
        scene.traverse((q) => (q as THREE.Mesh).geometry?.dispose());
        for (const q of [cor, orm, normal, luz]) q?.dispose();
        mats.forEach((m) => m.dispose());
      },
    };
  } finally {
    g.dispose();
  }
}
