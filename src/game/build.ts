/** Monta o modelo de jogo a partir da cena aberta: malha leve, textura única, níveis de detalhe e colisão. */
import * as THREE from 'three';
import type { MatSpec } from '../material/spec.ts';
import type { TexSet } from '../material/baker.ts';
import type { Asset } from '../render/assets.ts';
import { applyTextures, surface } from '../render/surface.ts';
import type { View } from '../render/view.ts';
import { type Slot, bakeAtlas } from './atlas.ts';
import type { Class, High, Low, LowOpts, LowPart } from './low.ts';

export interface GameOpts {
  /** triângulos do nível principal */ tris: number;
  /** lado da textura única */ tex: number;
  /** remove o que nunca aparece */ hidden: boolean;
  /** ângulo acima do qual a quina fica viva */ smooth: number;
  /** refaz as texturas de origem na resolução certa antes de passar para o atlas */ fine: boolean;
}
export const GAME0: GameOpts = { tris: 15000, tex: 2048, hidden: true, smooth: 55, fine: false };
/** ajustes de uma peça na versão de jogo */
export interface PieceGame {
  /** fica fora do jogo */ skip?: boolean;
  /** malha já pronta para jogo */ keep?: boolean;
  /** vira só relevo na textura de quem está atrás */ relief?: boolean;
  /** prioridade de triângulos: 2 = o dobro */ detail?: number;
  /** nitidez da textura em relação às outras */ sharp?: number;
  /** quem se mexe junto tem o mesmo número: não esconde nem funde com os outros */ bone?: number;
}
export interface GameModel {
  opts: GameOpts;
  low: Low;
  tex: TexSet;
  mats: { cls: Class; mat: THREE.MeshPhysicalMaterial }[];
  object: THREE.Object3D;
  parts: string[];
  stats: {
    /** triângulos da cena detalhada, com cópias */ from: number;
    tris: number;
    verts: number;
    hidden: number;
    /** maior desvio da forma, em metros */ error: number;
    /** aproveitamento da textura */ coverage: number;
    charts: number;
    /** pontos da textura por metro */ density: number;
    ms: number;
  };
  dispose(): void;
}
const classOf = (m: MatSpec): Class =>
  m.phys.transmission || m.phys.alpha === 'blend' ? 2 : m.phys.alpha === 'cutout' || m.phys.double ? 1 : 0;
const scaleOf = (M: ArrayLike<number>) =>
  Math.cbrt(Math.abs(M[0] * (M[5] * M[10] - M[6] * M[9]) - M[1] * (M[4] * M[10] - M[6] * M[8]) + M[2] * (M[4] * M[9] - M[5] * M[8]))) || 1;
let serial = 0;

/** peças visíveis da cena, com cópias iguais juntas */
export function collect(v: View, piece: (id: string) => PieceGame = () => ({})) {
  const parts: (LowPart & { a: Asset; mats: MatSpec[] })[] = [],
    by = new Map<string, number>(),
    at = new Map<number, number[]>();
  v.stage.root.updateMatrixWorld(true);
  let from = 0;
  const shown = (id: string): boolean => {
    const n = v.nodes.get(id);
    return !n || (!n.o.hidden && (!n.o.parent || shown(n.o.parent)));
  };
  for (const n of v.nodes.values()) {
    if (!n.a || !shown(n.o.id)) continue;
    const g = piece(n.o.id);
    if (g.skip) continue;
    const c = n.a.src.geo as any,
      W = n.g.matrixWorld,
      I = n.inst,
      m: number[] = [],
      t = new THREE.Matrix4();
    if (I) for (let i = 0; i < I.length; i += 16) m.push(...t.fromArray(I, i).premultiply(W).elements);
    else m.push(...W.elements);
    from += (c.index.length / 3) * (m.length / 16);
    const key = n.a.key + JSON.stringify(g),
      k = by.get(key);
    if (k !== undefined) {
      at.get(k)!.push(...m);
      continue;
    }
    by.set(key, parts.length);
    at.set(parts.length, m);
    const p = v.bank.meshes.get(n.o.mesh!),
      mats = n.a.src.mats;
    parts.push({
      a: n.a,
      mats,
      id: n.o.id,
      asset: 0,
      position: c.position,
      normal: c.normal,
      uv: c.uv,
      tangent: c.tangent,
      st: c.st,
      index: c.index,
      src: c.src,
      ...(p ? { poly: { S: p.S, C: p.C, st: p.st, triFace: c.triFace } } : {}),
      groups: c.groups.map((q: any, i: number) => ({ start: q.start, count: q.count, cls: classOf(mats[i]), slot: 0 })),
      at: new Float32Array(0),
      weight: g.detail,
      density: g.sharp ?? Math.max(...mats.map((x) => x.res ?? 1)),
      flat: g.relief,
      keep: g.keep,
      bone: g.bone,
    });
  }
  parts.forEach((p, i) => (p.at = Float32Array.from(at.get(i)!)));
  return { parts, from };
}

export async function buildGame(
  v: View,
  opts: Partial<GameOpts> = {},
  o: { piece?: (id: string) => PieceGame; say?: (s: string, k: number) => void; signal?: AbortSignal } = {},
): Promise<GameModel> {
  const G = { ...GAME0, ...opts },
    say = o.say ?? (() => {}),
    t0 = performance.now(),
    stop = () => {
      if (o.signal?.aborted) throw new DOMException('cancelado', 'AbortError');
    };
  say('Preparando as peças', 0);
  await v.settle();
  stop();
  const { parts, from } = collect(v, o.piece);
  if (!parts.length) throw new Error('A cena está vazia.');
  // uma origem de textura por peça diferente
  const assets: Asset[] = [],
    slots: Slot[] = [],
    assetOf: number[] = [];
  for (const p of parts) {
    let i = assets.indexOf(p.a);
    if (i < 0) i = assets.push(p.a) - 1;
    p.asset = i;
    assetOf.push(i);
    p.groups.forEach((g, k) => (g.slot = slots.push({ asset: i, lod: 0, mat: p.mats[k] }) - 1));
  }
  const lo: LowOpts = { tris: G.tris, hidden: G.hidden, smooth: G.smooth, res: G.tex },
    { low, high } = await v.rt.task<{ low: Low; high: High }>(
      'low',
      { parts: parts.map(({ a: _a, mats: _m, ...p }) => p), opts: lo },
      (s) => say(s, 0.05),
    );
  stop();
  // quanto cada origem precisa ser reduzida para ficar do tamanho do ponto do atlas
  const need = new Float64Array(assets.length);
  parts.forEach((p) => {
    const g = p.a.src.geo,
      k = (low.density * (p.density ?? 1) * G.tex * scaleOf(p.at)) / g.density,
      n = p.a.tex?.res ?? 256;
    need[p.asset] = Math.max(need[p.asset], k);
    for (const q of p.groups) slots[q.slot].lod = Math.max(0, Math.log2(n / k));
  });
  const id = 'j' + ++serial;
  await v.rt.all('match', { id, low, high });
  let tex: TexSet;
  try {
    tex = await bakeAtlas(v.assets.baker, {
      low,
      high,
      res: G.tex,
      slots,
      assetOf,
      assets: assets.length,
      rigid: parts.map((p) => p.bone ?? 0),
      glow: assets.some((a) => a.tex?.emissive),
      source: async (i) => {
        stop();
        const a = assets[i],
          want = Math.min(4096, 2 ** Math.ceil(Math.log2(Math.max(64, need[i] * 0.9))));
        if (G.fine && a.tex && want > a.tex.res) {
          const t = await v.assets.sharp(a, want);
          for (const s of slots) if (s.asset === i) s.lod = Math.max(0, s.lod + Math.log2(want / a.tex.res));
          return { tex: t, drop: () => t.dispose() };
        }
        if (!a.tex) throw new Error('Uma peça ainda está sem textura. Tente de novo em instantes.');
        return { tex: a.tex, drop: () => {} };
      },
      band: (x, y, w, h) => v.rt.task('band', { id, res: G.tex, x, y, w, h }),
      say: (s, k) => say(s, 0.2 + 0.75 * k),
    });
  } finally {
    void v.rt.all('free', {});
  }
  const mats = low.groups.map((g) => ({ cls: g.cls, mat: material(v, g.cls, low, tex) })),
    object = new THREE.Group(),
    geo = geometry(low),
    mesh = new THREE.Mesh(
      geo,
      mats.map((m) => m.mat),
    );
  object.name = 'jogo';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.thin = low.groups.some((g) => g.cls === 2) && low.groups.length === 1;
  object.add(mesh);
  const wire = new THREE.Mesh(geo, WIRES);
  wire.userData.wire = wire.userData.helper = true;
  wire.visible = false;
  object.add(wire);
  say('Pronto', 1);
  return {
    opts: G,
    low,
    tex,
    mats,
    object,
    parts: parts.map((p) => p.id),
    stats: {
      from,
      tris: low.index.length / 3,
      verts: low.position.length / 3,
      hidden: low.stats.hidden,
      error: low.error,
      coverage: low.coverage,
      charts: low.charts,
      density: low.density * G.tex,
      ms: performance.now() - t0,
    },
    dispose() {
      if (v.game === object) v.showGame(null);
      geo.dispose();
      tex.dispose();
      mats.forEach((m) => m.mat.dispose());
    },
  };
}
export function geometry(low: Low): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(low.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(low.normal, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(low.uv, 2));
  g.setAttribute('tangent', new THREE.BufferAttribute(low.tangent, 4));
  g.setIndex(new THREE.BufferAttribute(low.index, 1));
  low.groups.forEach((q, i) => g.addGroup(q.start, q.count, i));
  return g;
}
/** material simples, só com o que qualquer motor entende */
function material(v: View, cls: Class, low: Low, tex: TexSet) {
  const spec: MatSpec = {
      layers: [],
      phys: cls === 2 ? { alpha: 'blend' } : cls === 1 ? { alpha: 'cutout', double: true } : {},
    } as any,
    m = surface(spec, v.stage.U, low.diag, low.density);
  applyTextures(m, tex);
  return m;
}
const WIRES = new THREE.MeshBasicMaterial({ color: 0x05080a, wireframe: true });
WIRES.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace(
    '#include <project_vertex>',
    '#include <project_vertex>\n gl_Position.z -= 0.0003 * gl_Position.w;',
  );
};
