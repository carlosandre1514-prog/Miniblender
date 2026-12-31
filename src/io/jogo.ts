/** Cena de exportação da versão de jogo: uma textura só, malha leve e os eixos das animações como nós de verdade. */
import * as THREE from 'three';
import { poseAt, type Pose } from '../doc/anim.ts';
import type { Studio } from '../doc/studio.ts';
import { renormal, retangent, sew, slim, type Shape, type Use } from '../game/leve.ts';
import type { TexSet } from '../material/baker.ts';
import type { MatSpec } from '../material/spec.ts';
import type { Asset } from '../render/assets.ts';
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
  // ossos que dobram alguma malha
  for (const o of s.objs.value)
    for (const j of o.skin?.joints ?? []) for (let q: string | null | undefined = j; q; q = by.get(q)?.parent) keep.add(q);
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

/** osso cujo eixo Y passou a apontar para o osso seguinte: repouso antigo e giro acrescentado, para converter as animações */
export type Frames = Map<string, { at: THREE.Vector3; rot: THREE.Quaternion; turn: THREE.Quaternion; up: THREE.Quaternion }>;
/** alinha os ossos com os membros, como nos esqueletos de Blender e Mixamo, sem mexer na malha */
function orient(bones: string[], node: Map<string, THREE.Object3D>, limbs: Set<string>): Frames {
  const F: Frames = new Map(),
    P = (id: string) => new THREE.Vector3().setFromMatrixPosition(node.get(id)!.matrixWorld),
    name = new Map([...node].map(([id, o]) => [o, id])),
    dir = new Map<string, THREE.Vector3>(),
    turn = new Map<string, THREE.Quaternion>();
  // de cima para baixo: bones já vem com os pais antes dos filhos ou não; ordena pela profundidade
  const deep = (id: string) => {
      let n = 0;
      for (let q = node.get(id)!.parent; q; q = q.parent) n++;
      return n;
    },
    L = [...bones].sort((a, b) => deep(a) - deep(b)),
    world = new Map(L.map((id) => [id, node.get(id)!.matrixWorld.clone()]));
  for (const id of L) {
    if (!limbs.has(id)) continue;
    const up = name.get(node.get(id)!.parent!),
      p = P(id),
      from = up !== undefined && limbs.has(up) ? dir.get(up)! : new THREE.Vector3(0, 1, 0);
    let best: THREE.Vector3 | null = null;
    for (const c of node.get(id)!.children) {
      const k = name.get(c);
      if (k === undefined || !limbs.has(k)) continue;
      const d = P(k).sub(p);
      if (d.length() < 1e-4) continue;
      d.normalize();
      if (!best || d.dot(from) > best.dot(from)) best = d;
    }
    const y = best ?? from.clone();
    dir.set(id, y);
    const side = Math.abs(y.x) > 0.9 ? new THREE.Vector3(0, 0, -Math.sign(y.x)) : new THREE.Vector3(1, 0, 0),
      x = side.addScaledVector(y, -side.dot(y)).normalize(),
      z = new THREE.Vector3().crossVectors(x, y),
      want = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)),
      q0 = new THREE.Quaternion();
    world.get(id)!.decompose(new THREE.Vector3(), q0, new THREE.Vector3());
    turn.set(id, q0.invert().multiply(want));
  }
  const one = new THREE.Quaternion();
  for (const id of L) {
    const g = node.get(id)!,
      up = name.get(g.parent!),
      R = turn.get(id) ?? one,
      Rp = (up !== undefined && turn.get(up)) || one;
    if (R === one && Rp === one) continue;
    F.set(id, { at: g.position.clone(), rot: g.quaternion.clone(), turn: R.clone(), up: Rp.clone().invert() });
    g.position.applyQuaternion(Rp.clone().invert());
    g.quaternion.premultiply(Rp.clone().invert()).multiply(R);
  }
  return F;
}

/** jeito de desenhar no motor: 0 fechado, 1 recorte ou duas faces, 2 vidro claro, 3 transparência desenhada na textura */
const drawn = (m: MatSpec) => (m.phys.transmission ? 2 : m.phys.alpha === 'blend' ? 3 : m.phys.alpha === 'cutout' || m.phys.double ? 1 : 0);
/** parte do corpo de um osso: cada uma ganha a própria folha de textura */
const PARTS: [string, RegExp][] = [
  ['cabeca', /(Head|Neck)$/],
  ['bracos', /(Shoulder|Arm|Hand|Thumb|Index|Middle|Ring|Little)/],
  ['pernas', /(Leg|Foot|Toes)$/],
  ['tronco', /./],
];
const partOf = (bone: string) => PARTS.findIndex(([, r]) => r.test(bone));

/** o repouso e momentos espalhados por todas as animações: onde procurar o que aparece */
function moments(s: Studio, most: number): (Map<string, Pose> | null)[] {
  const L = s.anims.value,
    all = L.reduce((n, c) => n + c.seconds, 0) || 1,
    out: (Map<string, Pose> | null)[] = [null];
  for (const c of L) {
    const n = Math.max(1, Math.min(6, Math.round((most * c.seconds) / all)));
    for (let i = 0; i < n; i++) out.push(poseAt(c, (c.seconds * (i + 0.5)) / n));
  }
  return out;
}
/** matriz de cada peça no modelo, numa pose; peça escondida vira um ponto */
function placed(s: Studio, p: Map<string, Pose> | null): (id: string) => THREE.Matrix4 {
  const by = new Map(s.objs.value.map((o) => [o.id, o])),
    memo = new Map<string, THREE.Matrix4>(),
    q = (r: readonly number[]) =>
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r.map((x) => (x * Math.PI) / 180) as [number, number, number]), 'ZYX')),
    at = (id: string): THREE.Matrix4 => {
      let m = memo.get(id);
      if (m) return m;
      const o = by.get(id)!,
        k = p?.get(id),
        r = q(o.rot);
      m = new THREE.Matrix4().compose(
        new THREE.Vector3(...o.at).add(new THREE.Vector3(...(k?.at ?? [0, 0, 0]))),
        k ? r.multiply(q(k.rot)) : r,
        k && !k.show ? new THREE.Vector3(1e-6, 1e-6, 1e-6) : new THREE.Vector3(...o.scale),
      );
      if (o.parent) m.premultiply(at(o.parent));
      memo.set(id, m);
      return m;
    };
  return at;
}

/** tabela que enfraquece uma luz guardada em sRGB: a conta é em luz de verdade, ponto a ponto, e os tons escuros não se perdem */
export function dimTable(k: number): Uint8ClampedArray {
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
    enc = (x: number) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);
  return Uint8ClampedArray.from({ length: 256 }, (_, v) => enc(lin(v / 255) * k) * 255);
}
/** enfraquece a luz de uma peça já posta na folha */
function dimmer(c: CanvasRenderingContext2D, [x, y]: [number, number], n: number, k: number) {
  const T = dimTable(k),
    d = c.getImageData(x, y, n, n),
    q = d.data;
  for (let i = 0; i < q.length; i += 4) for (let j = 0; j < 3; j++) q[i + j] = T[q[i + j]];
  c.putImageData(d, x, y);
}

/** lado de cada textura numa folha: a mesma nitidez para todas e, com o que sobrar, o dobro para as menos nítidas */
export function planSides(ideal: number[], most: number[], N: number): number[] {
  const fit = (t: number) => ideal.map((d, i) => Math.max(16, Math.min(most[i], 2 ** Math.round(Math.log2(Math.max(1, t * d)))))),
    area = (L: number[]) => L.reduce((a, b) => a + b * b, 0);
  let lo = 1e-6,
    hi = 1e9;
  for (let i = 0; i < 80; i++) {
    const m = Math.sqrt(lo * hi);
    if (area(fit(m)) <= N * N) lo = m;
    else hi = m;
  }
  const L = fit(lo);
  let used = area(L);
  for (;;) {
    let b = -1;
    L.forEach((q, i) => {
      if (2 * q <= most[i] && used + 3 * q * q <= N * N && (b < 0 || q / ideal[i] < L[b] / ideal[b])) b = i;
    });
    if (b < 0 || L[b] / ideal[b] > 1.5 * lo) break;
    used += 3 * L[b] ** 2;
    L[b] *= 2;
  }
  return L;
}

/**
 * Versão para jogo: menos triângulos, poucos materiais e os eixos como nós. A textura não perde nada: cor, metal e brilho são os do
 * modelo detalhado, e o relevo que a malha perdeu volta no mapa normal. Personagem com ossos sai em quatro folhas, uma por parte do corpo.
 */
export async function gameScene(
  s: Studio,
  o: ExportOpts,
): Promise<{
  scene: THREE.Scene;
  pics: Map<string, Pics>;
  stats: { tris: number; density: number; error: number; /** triângulos com a textura costurada */ sewn: number };
  frames: Frames;
  dispose: () => void;
}> {
  const v = s.view!,
    { bones, bone } = jointsOf(s),
    only = o.only && new Set(o.only),
    by = new Map(s.objs.value.map((q) => [q.id, q])),
    up = (id: string, ok: (q: string) => boolean) => {
      for (let q: string | null | undefined = id; q; q = by.get(q)?.parent) if (ok(q)) return true;
      return false;
    },
    N = o.tex ?? 4096,
    pause = () => new Promise<void>((r) => setTimeout(r, 0)),
    nodes = [...v.nodes.values()].filter(
      (n) => n.a?.tex && !up(n.o.id, (q) => !!by.get(q)?.hidden) && (!only || up(n.o.id, (q) => only.has(q))),
    ),
    assets = [...new Set(nodes.map((n) => n.a!))],
    limbs = new Set(nodes.flatMap((n) => n.o.skin?.joints ?? []));
  if (!assets.length) throw new Error('Não há nenhuma peça visível para exportar.');
  await pause();
  // malha: um índice por jeito de desenhar, para não abrir fresta entre materiais da mesma peça
  const kinds = (a: Asset) => a.src.mats.map(drawn),
    shapes: Shape[] = assets.map((a) => {
      const g = a.src.geo,
        K = kinds(a),
        index = [0, 1, 2, 3].map((c) => {
          const L = g.groups.filter((_, i) => K[i] === c),
            I = new Uint32Array(L.reduce((n, q) => n + q.count, 0));
          let w = 0;
          for (const q of L) {
            I.set(g.index.subarray(q.start, q.start + q.count), w);
            w += q.count;
          }
          return I;
        });
      return { position: g.position, normal: g.normal, uv: g.uv, index, joints: g.joints, weights: g.weights };
    }),
    hide = o.esconder ?? limbs.size > 0,
    P = (hide ? moments(s, 34) : [null]).map((p) => placed(s, p)),
    uses: Use[] = nodes.map((n) => {
      const A = n.inst,
        k = n.o.skin;
      return {
        shape: assets.indexOf(n.a!),
        at: P.map((w) => {
          const c = (A?.length ?? 16) / 16,
            r = new Float32Array(16 * c),
            m = new THREE.Matrix4();
          for (let i = 0; i < c; i++) (A ? m.fromArray(A, 16 * i).premultiply(w(n.o.id)) : m.copy(w(n.o.id))).toArray(r, 16 * i);
          return r;
        }),
        bones:
          k &&
          P.map((w) =>
            Float32Array.from(
              k.joints.flatMap((j, i) =>
                new THREE.Matrix4()
                  .fromArray(k.bind, 16 * i)
                  .premultiply(w(j))
                  .toArray(),
              ),
            ),
          ),
      };
    }),
    light = await slim(shapes, uses, { tris: o.tris ?? 60000, hide, say: o.onStep, pause });
  let sewn = 0;
  // tangentes novas, no padrão que os motores refazem
  const low = shapes.map((whole, k) => {
    const sound = sew(whole, light.index[k]),
      // corpo com ossos já é liso por inteiro; peça rígida tem faces planas e quinas
      { shape: q, index } = whole.joints ? sound : renormal(sound.shape, sound.index),
      r = retangent(q, index),
      n = r.src.length,
      take = <T extends Float32Array | Uint16Array>(a: T, w: number): T => {
        const b = new (a.constructor as any)(w * n) as T;
        for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) b[w * i + j] = a[w * r.src[i] + j];
        return b;
      };
    sewn += sound.fixed;
    return {
      position: take(q.position, 3),
      normal: take(q.normal, 3),
      uv: take(q.uv, 2),
      tangent: r.tangent,
      joints: q.joints && take(q.joints, 4),
      weights: q.weights && take(q.weights, 4),
      index: r.index,
    };
  });
  // folhas: uma só, ou uma por parte do corpo
  o.onStep?.('Juntando as texturas');
  const split = (o.folhas ?? (limbs.size ? 4 : 1)) > 1 && limbs.size > 0,
    home = assets.map((a) => {
      if (!split) return 0;
      const w = new Float64Array(PARTS.length);
      for (const n of nodes) {
        if (n.a !== a) continue;
        const g = a.src.geo;
        if (n.o.skin && g.joints && g.weights)
          for (let i = 0; i < g.joints.length; i++) w[partOf(n.o.skin.joints[g.joints[i]])] += g.weights[i];
        else {
          let q: string | null | undefined = n.o.id;
          while (q && !limbs.has(q)) q = by.get(q)?.parent;
          w[q ? partOf(q) : PARTS.length - 1] += 1;
        }
      }
      return w.indexOf(Math.max(...w));
    }),
    sheets = [...new Set(home)].sort((a, b) => a - b),
    size: number[] = assets.map(() => 0),
    at: [number, number][] = [],
    ideal = assets.map((a) => (a.src.scale * Math.max(...a.src.mats.map((m) => m.res ?? 1))) / a.src.geo.density);
  for (const h of sheets) {
    const L = assets.map((_, i) => i).filter((i) => home[i] === h),
      S = o.refazer
        ? planSides(
            L.map((i) => ideal[i]),
            L.map((i) => Math.min(N, 4096, assets[i].src.geo.maxRes ?? Infinity)),
            N,
          )
        : L.map((i) => Math.min(N, assets[i].tex!.res));
    // se faltar espaço, cede quem tem mais pontos por metro
    let p = packSquares(S, N);
    while (!p) {
      let b = -1;
      S.forEach((q, k) => {
        if (q > 32 && (b < 0 || q * assets[L[k]].src.geo.density > S[b] * assets[L[b]].src.geo.density)) b = k;
      });
      if (b < 0) throw new Error('São peças demais para uma textura só.');
      S[b] /= 2;
      p = packSquares(S, N);
    }
    L.forEach((i, k) => {
      size[i] = S[k];
      at[i] = p![k];
    });
  }
  const name = s.doc.value.name || 'Modelo',
    scene = new THREE.Scene(),
    mime = 'image/' + (o.image ?? 'png'),
    all = new Map<string, Pics>(),
    mats: THREE.Material[][] = [],
    trash: { dispose(): void }[] = [],
    page = () => {
      const c = document.createElement('canvas');
      c.width = c.height = N;
      return c.getContext('2d')!;
    };
  let done = 0;
  for (const h of sheets) {
    const L = assets.map((_, i) => i).filter((i) => home[i] === h),
      X = { map: page(), orm: page(), normal: page(), emissive: L.some((i) => assets[i].tex!.emissive) ? page() : null },
      lit: [Pics, number][] = [];
    X.normal.fillStyle = 'rgb(128,128,255)';
    X.normal.fillRect(0, 0, N, N);
    // fundo opaco: numa folha transparente, a luz fraca perderia quase todos os tons ao ser guardada
    X.emissive?.fillRect(0, 0, N, N);
    let glow = 0;
    for (const i of L) {
      const a = assets[i];
      let T: TexSet = a.tex!;
      if (o.refazer && T.res < size[i]) T = await v.assets.sharp(a, size[i]);
      const q = low[i],
        n = q.position.length
          ? v.assets.baker.retarget(
              a.geometry,
              { ...q, index: Uint32Array.from(q.index.reduce<number[]>((l, I) => (I.forEach((x) => l.push(x)), l), [])) },
              T,
              light.error,
            )
          : null,
        p = readTextures(v, { tex: T, src: a.src }, size[i], true, n),
        [x, y] = at[i];
      n?.dispose();
      if (T !== a.tex) T.dispose();
      for (const k of ['map', 'orm', 'normal'] as const) {
        X[k].clearRect(x, y, size[i], size[i]);
        X[k].drawImage(p[k], x, y);
      }
      if (p.emissive) {
        lit.push([p, i]);
        glow = Math.max(glow, p.glow);
      }
      if (++done % 4 === 0) {
        o.onStep?.(`Textura ${done} de ${assets.length}`);
        await pause();
      }
    }
    for (const [p, i] of lit) {
      X.emissive!.drawImage(p.emissive!, ...at[i]);
      if (p.glow < glow) dimmer(X.emissive!, at[i], size[i], p.glow / glow);
    }
    const tag = split ? `${name} ${PARTS[h][0]}` : name,
      vaza = L.some((i) => assets[i].src.mats.some((m) => m.phys.alpha === 'cutout' || m.phys.alpha === 'blend')),
      pic: Pics = { map: X.map.canvas, orm: X.orm.canvas, normal: X.normal.canvas, emissive: X.emissive?.canvas ?? null, glow },
      tx = (c: HTMLCanvasElement | null, k: string, srgb = false) => {
        if (!c) return null;
        const t = new THREE.CanvasTexture(c);
        t.flipY = false;
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.name = `${tag.replace(/ /g, '_')}_${k}`;
        // JPEG não guarda transparência: a folha que tem recorte fica em PNG
        t.userData.mimeType = mime === 'image/jpeg' && (k === 'normal' || (k === 'cor' && vaza)) ? 'image/png' : mime;
        t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
        trash.push(t);
        return t;
      },
      cor = tx(pic.map, 'cor', true),
      orm = tx(pic.orm, 'orm'),
      normal = tx(pic.normal, 'normal'),
      luz = tx(pic.emissive, 'luz', true);
    all.set(tag, pic);
    mats[h] = [0, 1, 2, 3].map((cls) => {
      const m = new THREE.MeshStandardMaterial({ map: cor, normalMap: normal, roughness: 1, metalness: 1 });
      m.name = tag + ['', ' recorte', ' vidro', ' lente'][cls];
      m.roughnessMap = m.metalnessMap = m.aoMap = orm;
      if (cls === 1) {
        m.alphaTest = 0.5;
        m.side = THREE.DoubleSide;
      }
      if (cls >= 2) {
        m.transparent = true;
        m.opacity = cls === 2 ? 0.22 : 1;
      }
      if (luz) {
        m.emissiveMap = luz;
        m.emissive.set(0xffffff);
        m.emissiveIntensity = glow;
      }
      trash.push(m);
      return m;
    });
  }
  const node = new Map<string, THREE.Group>();
  for (const id of bones) {
    const q = new THREE.Group();
    q.name = id;
    v.nodes.get(id)!.g.matrix.decompose(q.position, q.quaternion, q.scale);
    node.set(id, q);
  }
  for (const id of bones) (node.get(by.get(id)!.parent ?? '') ?? scene).add(node.get(id)!);
  scene.updateMatrixWorld(true);
  v.stage.root.updateMatrixWorld(true);
  const frames: Frames = limbs.size ? orient(bones, node, limbs) : new Map();
  if (frames.size) scene.updateMatrixWorld(true);
  let tris = 0;
  /** junta as peças num espaço só; com ossos, leva também os pesos */
  const gather = (L: typeof nodes, inv: THREE.Matrix4, rigged: boolean) => {
    const P: number[] = [],
      Q: number[] = [],
      U: number[] = [],
      T: number[] = [],
      J: number[] = [],
      W: number[] = [],
      I = new Map<number, number[]>(),
      /** onde cada peça ficou na lista de triângulos: o motor acende ou esconde uma peça sem precisar de malha própria */
      own = new Map<number, [string, number, number][]>(),
      t = new THREE.Vector3(),
      M = new THREE.Matrix4(),
      R = new THREE.Matrix3(),
      D = new THREE.Matrix3();
    for (const n of L) {
      const was = new Map([...I].map(([key, q]) => [key, q.length])),
        k = assets.indexOf(n.a!),
        g = low[k],
        [x, y] = at[k],
        A = n.inst,
        F = light.show[nodes.indexOf(n)],
        skin = rigged && g.joints && g.weights ? n.o.skin : undefined,
        host = Math.max(0, bone(n.o.id) - 1),
        // malha para a cena por osso: iguais no repouso, diferentes se alguém mexeu num osso
        JM = skin?.joints.map((j, i) => new THREE.Matrix4().fromArray(skin.bind, 16 * i).premultiply(v.nodes.get(j)!.g.matrixWorld)),
        JB = skin?.joints.map((j) => bones.indexOf(j)),
        bent = JM?.some((m) => m.elements.some((e, i) => Math.abs(e - JM[0].elements[i]) > 1e-5));
      for (let c = 0; c < (A ? A.length / 16 : 1); c++) {
        M.copy(JM ? JM[0] : n.g.matrixWorld).premultiply(inv);
        if (A) M.multiply(new THREE.Matrix4().fromArray(A, 16 * c));
        R.getNormalMatrix(M);
        D.setFromMatrix4(M);
        const flip = M.determinant() < 0,
          map = new Map<number, number>(),
          put = (w: number) => {
            let q = map.get(w);
            if (q === undefined) {
              map.set(w, (q = P.length / 3));
              if (bent) {
                const e = M.elements.fill(0);
                for (let z = 0; z < 4; z++) {
                  const s = g.weights![4 * w + z],
                    o = JM![g.joints![4 * w + z]].elements;
                  if (s) for (let i = 0; i < 16; i++) e[i] += s * o[i];
                }
                M.premultiply(inv);
                R.getNormalMatrix(M);
                D.setFromMatrix4(M);
              }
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
              if (rigged)
                for (let z = 0; z < 4; z++) {
                  const s = skin ? g.weights![4 * w + z] : z ? 0 : 1;
                  J.push(s ? (skin ? JB![g.joints![4 * w + z]] : host) : 0);
                  W.push(s);
                }
            }
            return q;
          };
        let f = 0;
        g.index.forEach((X, cls) => {
          for (let i = 0; i < X.length; i += 3, f++) {
            if (F[c] && !F[c]![f]) continue;
            const key = 4 * home[k] + cls,
              B = I.get(key) ?? [];
            I.set(key, B);
            B.push(put(X[i]), put(X[i + (flip ? 2 : 1)]), put(X[i + (flip ? 1 : 2)]));
          }
        });
      }
      for (const [key, q] of I) {
        const w = was.get(key) ?? 0;
        if (q.length > w) (own.get(key) ?? own.set(key, []).get(key)!).push([n.o.id, w, q.length - w]);
      }
    }
    if (!P.length) return null;
    const parts: [string, number, number, number][] = [];
    const geo = new THREE.BufferGeometry(),
      used: THREE.Material[] = [],
      F: number[] = [];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    geo.setAttribute('tangent', new THREE.Float32BufferAttribute(T, 4));
    if (rigged) {
      geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(J, 4));
      geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4));
    }
    for (const [key, L] of [...I].sort((a, b) => a[0] - b[0])) {
      geo.addGroup(F.length, L.length, used.push(mats[key >> 2][key & 3]) - 1);
      for (const [id, a, n] of own.get(key)!) parts.push([id, used.length - 1, a, n]);
      for (const q of L) F.push(q);
    }
    geo.setIndex(F);
    tris += F.length / 3;
    return { geo, mat: used.length === 1 ? used[0] : used, parts };
  };
  // peça solta (arma no coldre, faca) continua separada, para o jogo poder escondê-la ou trocá-la
  const loose = (id: string) => up(id, (q) => !!by.get(q)?.loose),
    body = limbs.size ? nodes.filter((n) => n.o.skin || !loose(n.o.id)) : [];
  if (body.length) {
    const r = gather(body, new THREE.Matrix4(), true)!,
      m = new THREE.SkinnedMesh(r.geo, r.mat),
      L = bones.map((id) => node.get(id)! as unknown as THREE.Bone);
    m.name = name;
    m.frustumCulled = false;
    m.userData.pecas = r.parts;
    scene.add(m);
    m.bind(new THREE.Skeleton(L), new THREE.Matrix4());
  }
  // uma malha para cada eixo, já no espaço dele
  for (let b = 0; b <= bones.length; b++) {
    const host = b ? node.get(bones[b - 1])! : scene,
      r = gather(
        nodes.filter((n) => bone(n.o.id) === b && !body.includes(n)),
        host.matrixWorld.clone().invert(),
        false,
      );
    if (!r) continue;
    const m = new THREE.Mesh(r.geo, r.mat);
    m.name = b ? bones[b - 1] + '_malha' : name;
    m.userData.pecas = r.parts;
    host.add(m);
  }
  const d = size.map((q, i) => q * assets[i].src.geo.density).sort((a, b) => a - b);
  return {
    scene,
    pics: all,
    stats: { tris, density: d[d.length >> 1], error: light.error, sewn },
    frames,
    dispose() {
      scene.traverse((q) => (q as THREE.Mesh).geometry?.dispose());
      for (const q of trash) q.dispose();
    },
  };
}
