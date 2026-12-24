/** Cena de exportação da versão de jogo: uma textura só, malha leve e os eixos das animações como nós de verdade. */
import * as THREE from 'three';
import type { Studio } from '../doc/studio.ts';
import { MeshoptSimplifier } from 'meshoptimizer';
import type { BakeGeo } from '../material/baker.ts';
import type { ExportOpts, Pics } from './export.ts';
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

/** encaixa quadrados de lado potência de dois numa folha de lado N, do maior para o menor; null se não couber */
export function packSquares(size: number[], N: number): [number, number][] | null {
  const out: [number, number][] = [],
    free: [number, number, number][] = [[0, 0, N]];
  for (const i of size.map((_, k) => k).sort((a, b) => size[b] - size[a])) {
    // o menor espaço livre que serve
    let b = -1;
    free.forEach((f, k) => {
      if (f[2] >= size[i] && (b < 0 || f[2] < free[b][2])) b = k;
    });
    if (b < 0) return null;
    let [x, y, s] = free.splice(b, 1)[0];
    while (s > size[i]) {
      s /= 2;
      free.push([x + s, y, s], [x, y + s, s], [x + s, y + s, s]);
    }
    out[i] = [x, y];
  }
  return out;
}

interface Light {
  geo: BakeGeo;
  /** índices já reduzidos de cada grupo */ index: Uint32Array[];
}
/** reduz todas as peças com o mesmo desvio máximo, em metros, até caber no limite; os cortes da textura ficam no lugar */
async function lighten(L: { geo: BakeGeo; copies: number }[], tris: number): Promise<Light[]> {
  await MeshoptSimplifier.ready;
  const attr = L.map(({ geo: s }) => {
      const n = s.uv.length / 2,
        A = new Float32Array(n * 5);
      for (let i = 0; i < n; i++) A.set([s.normal[3 * i], s.normal[3 * i + 1], s.normal[3 * i + 2], s.uv[2 * i], s.uv[2 * i + 1]], 5 * i);
      return A;
    }),
    cut = (e: number): Light[] =>
      L.map(({ geo: s }, i) => ({
        geo: s,
        index: s.groups.map((q) => {
          const I = s.index.slice(q.start, q.start + q.count);
          return e
            ? MeshoptSimplifier.simplifyWithAttributes(I, s.position, 3, attr[i], 5, [0.25, 0.25, 0.25, 0.5, 0.5], null, 0, e, [
                'ErrorAbsolute',
              ])[0]
            : I;
        }),
      })),
    total = (r: Light[]) => r.reduce((n, q, i) => n + (q.index.reduce((m, I) => m + I.length, 0) / 3) * L[i].copies, 0);
  let best = cut(0);
  if (total(best) <= tris) return best;
  let lo = 1e-6,
    hi = 3e-3;
  for (let k = 0; k < 9; k++) {
    const e = Math.sqrt(lo * hi),
      r = cut(e);
    if (total(r) <= tris) {
      hi = e;
      best = r;
    } else lo = e;
  }
  return total(best) <= tris ? best : cut(hi);
}

/**
 * Versão para jogo: menos triângulos, um material só e os eixos como nós. A textura não é refeita: os pontos de cada peça
 * são copiados como estão para uma folha única, então cor, metal e brilho ficam idênticos aos do modelo detalhado.
 */
export async function gameScene(
  s: Studio,
  o: ExportOpts,
): Promise<{ scene: THREE.Scene; pics: Map<string, Pics>; stats: { tris: number; density: number }; dispose: () => void }> {
  const v = s.view!,
    { bones, bone } = jointsOf(s),
    only = o.only && new Set(o.only),
    by = new Map(s.objs.value.map((q) => [q.id, q])),
    up = (id: string, ok: (q: string) => boolean) => {
      for (let q: string | null | undefined = id; q; q = by.get(q)?.parent) if (ok(q)) return true;
      return false;
    },
    N = o.tex ?? 4096,
    nodes = [...v.nodes.values()].filter(
      (n) => n.a?.tex && !up(n.o.id, (q) => !!by.get(q)?.hidden) && (!only || up(n.o.id, (q) => only.has(q))),
    ),
    assets = [...new Set(nodes.map((n) => n.a!))];
  if (!assets.length) throw new Error('Não há nenhuma peça visível para exportar.');
  o.onStep?.('Reduzindo os triângulos');
  await new Promise((r) => setTimeout(r, 0));
  const light = await lighten(
    assets.map((a) => ({ geo: a.src.geo, copies: nodes.reduce((n, q) => n + (q.a === a ? (q.inst?.length ?? 16) / 16 : 0), 0) })),
    o.tris ?? 60000,
  );
  // lugar de cada peça na folha; se faltar espaço, cede quem tem mais pontos por metro
  o.onStep?.('Juntando as texturas');
  const size = assets.map((a) => Math.min(N, a.tex!.res)),
    dens = (i: number) => size[i] * assets[i].src.geo.density;
  let at = packSquares(size, N);
  while (!at) {
    let b = -1;
    size.forEach((q, i) => {
      if (q > 32 && (b < 0 || dens(i) > dens(b))) b = i;
    });
    if (b < 0) throw new Error('São peças demais para uma textura só.');
    size[b] /= 2;
    at = packSquares(size, N);
  }
  const sheet = () => {
      const c = document.createElement('canvas');
      c.width = c.height = N;
      return c.getContext('2d')!;
    },
    glowing = assets.some((a) => a.tex!.emissive),
    X = { map: sheet(), orm: sheet(), normal: sheet(), emissive: glowing ? sheet() : null };
  let glow = 0;
  X.normal.fillStyle = 'rgb(128,128,255)';
  X.normal.fillRect(0, 0, N, N);
  const pics = assets.map((a) => (a.tex!.emissive ? readTextures(v, a, size[assets.indexOf(a)], true) : null));
  for (const p of pics) if (p) glow = Math.max(glow, p.glow);
  for (let i = 0; i < assets.length; i++) {
    const p = pics[i] ?? readTextures(v, assets[i], size[i], true),
      [x, y] = at[i];
    for (const k of ['map', 'orm', 'normal'] as const) {
      X[k].clearRect(x, y, size[i], size[i]);
      X[k].drawImage(p[k], x, y);
    }
    if (p.emissive && X.emissive) {
      X.emissive.globalAlpha = p.glow / glow;
      X.emissive.drawImage(p.emissive, x, y);
    }
    if (i % 6 === 5) await new Promise((r) => setTimeout(r, 0));
  }
  const name = s.doc.value.name || 'Modelo',
    scene = new THREE.Scene(),
    mime = 'image/' + (o.image ?? 'png'),
    all: Pics = { map: X.map.canvas, orm: X.orm.canvas, normal: X.normal.canvas, emissive: X.emissive?.canvas ?? null, glow },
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
    cor = tx(all.map, 'cor', true),
    orm = tx(all.orm, 'orm'),
    normal = tx(all.normal, 'normal'),
    luz = tx(all.emissive, 'luz', true),
    // 0 = fechado, 1 = recorte ou duas faces, 2 = vidro
    mats = [0, 1, 2].map((cls) => {
      const m = new THREE.MeshStandardMaterial({ map: cor, normalMap: normal, roughness: 1, metalness: 1 });
      m.name = name + ['', ' recorte', ' vidro'][cls];
      m.roughnessMap = m.metalnessMap = m.aoMap = orm;
      if (cls === 1) {
        m.alphaTest = 0.5;
        m.side = THREE.DoubleSide;
      }
      if (cls === 2) {
        m.transparent = true;
        m.opacity = 0.22;
      }
      if (luz) {
        m.emissiveMap = luz;
        m.emissive.set(0xffffff);
        m.emissiveIntensity = glow;
      }
      return m;
    }),
    node = new Map<string, THREE.Group>();
  for (const id of bones) {
    const q = new THREE.Group();
    q.name = id;
    v.nodes.get(id)!.g.matrix.decompose(q.position, q.quaternion, q.scale);
    node.set(id, q);
  }
  for (const id of bones) (node.get(by.get(id)!.parent ?? '') ?? scene).add(node.get(id)!);
  scene.updateMatrixWorld(true);
  v.stage.root.updateMatrixWorld(true);
  // uma malha para cada eixo, já no espaço dele
  let tris = 0;
  for (let b = 0; b <= bones.length; b++) {
    const host = b ? node.get(bones[b - 1])! : scene,
      inv = host.matrixWorld.clone().invert(),
      P: number[] = [],
      Q: number[] = [],
      U: number[] = [],
      T: number[] = [],
      I: number[][] = [[], [], []],
      t = new THREE.Vector3(),
      M = new THREE.Matrix4(),
      R = new THREE.Matrix3(),
      D = new THREE.Matrix3();
    for (const n of nodes) {
      if (bone(n.o.id) !== b) continue;
      const k = assets.indexOf(n.a!),
        g = light[k].geo,
        [x, y] = at[k],
        J = n.inst;
      for (let c = 0; c < (J ? J.length / 16 : 1); c++) {
        M.copy(n.g.matrixWorld).premultiply(inv);
        if (J) M.multiply(new THREE.Matrix4().fromArray(J, 16 * c));
        R.getNormalMatrix(M);
        D.setFromMatrix4(M);
        const flip = M.determinant() < 0,
          map = new Map<number, number>();
        light[k].index.forEach((L, gi) => {
          const m = n.a!.src.mats[gi],
            cls = m.phys.transmission || m.phys.alpha === 'blend' ? 2 : m.phys.alpha === 'cutout' || m.phys.double ? 1 : 0,
            put = (w: number) => {
              let q = map.get(w);
              if (q === undefined) {
                map.set(w, (q = P.length / 3));
                t.fromArray(g.position, 3 * w).applyMatrix4(M);
                P.push(t.x, t.y, t.z);
                t.fromArray(g.normal, 3 * w)
                  .applyMatrix3(R)
                  .normalize();
                Q.push(t.x, t.y, t.z);
                U.push((x + g.uv[2 * w] * size[k]) / N, (y + g.uv[2 * w + 1] * size[k]) / N);
                t.fromArray(g.tangent, 4 * w)
                  .applyMatrix3(D)
                  .normalize();
                T.push(t.x, t.y, t.z, -g.tangent[4 * w + 3] * (flip ? -1 : 1));
              }
              return q;
            };
          for (let i = 0; i < L.length; i += 3) I[cls].push(put(L[i]), put(L[i + (flip ? 2 : 1)]), put(L[i + (flip ? 1 : 2)]));
        });
      }
    }
    if (!P.length) continue;
    const geo = new THREE.BufferGeometry(),
      used: THREE.Material[] = [],
      F: number[] = [];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    geo.setAttribute('tangent', new THREE.Float32BufferAttribute(T, 4));
    I.forEach((L, cls) => {
      if (!L.length) return;
      geo.addGroup(F.length, L.length, used.push(mats[cls]) - 1);
      for (const q of L) F.push(q);
    });
    geo.setIndex(F);
    tris += F.length / 3;
    const m = new THREE.Mesh(geo, used.length === 1 ? used[0] : used);
    m.name = b ? bones[b - 1] + '_malha' : name;
    host.add(m);
  }
  const d = size.map((_, i) => dens(i)).sort((a, b) => a - b);
  return {
    scene,
    pics: new Map([[name, all]]),
    stats: { tris, density: d[d.length >> 1] },
    dispose() {
      scene.traverse((q) => (q as THREE.Mesh).geometry?.dispose());
      for (const q of [cor, orm, normal, luz]) q?.dispose();
      mats.forEach((m) => m.dispose());
    },
  };
}
