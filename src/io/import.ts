import * as THREE from 'three';
import { Mesh, join, weld } from '../kernel/mesh.ts';
import type { Studio } from '../doc/studio.ts';
import type { MatSpec } from '../material/spec.ts';
import { meshId, pack } from '../runtime/pack.ts';
import { uniqueId, type Obj } from '../doc/types.ts';

/** uma malha do arquivo, com seus materiais e lugar no mundo */
interface Part {
  g: THREE.BufferGeometry;
  ms: THREE.Material[];
  M: THREE.Matrix4;
  o?: THREE.Mesh;
}
const oct = (x: number, y: number, z: number): [number, number] => {
  const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  x /= l;
  y /= l;
  return z >= 0 ? [x, y] : [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
};
const deoct = (x: number, y: number): [number, number, number] => {
  const z = 1 - Math.abs(x) - Math.abs(y),
    t = Math.max(-z, 0),
    n: [number, number, number] = [x + (x < 0 ? t : -t), y + (y < 0 ? t : -t), z],
    l = Math.hypot(...n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
};
/** triângulos do arquivo em malha solta. Coordenadas de imagem vão em st; as normais, codificadas, viajam em uv */
function loose({ g, ms, M, o }: Part): Mesh {
  const P = g.getAttribute('position'),
    U = g.getAttribute('uv'),
    C = g.getAttribute('color'),
    N = g.getAttribute('normal'),
    I = g.index,
    n = I ? I.count : P.count,
    nT = Math.floor(n / 3),
    p = new Float32Array(P.count * 3),
    v = new THREE.Vector3(),
    posed = o && ((o as any).isSkinnedMesh || o.morphTargetInfluences?.some((k) => k));
  for (let i = 0; i < P.count; i++) {
    if (posed) o.getVertexPosition(i, v);
    else v.fromBufferAttribute(P as any, i);
    v.applyMatrix4(M).toArray(p, 3 * i);
  }
  const c = new Uint32Array(nT * 3),
    s = new Uint32Array(nT + 1);
  for (let i = 0; i < nT * 3; i++) c[i] = I ? I.getX(i) : i;
  if (M.determinant() < 0)
    for (let t = 0; t < nT; t++) {
      const q = c[3 * t + 1];
      c[3 * t + 1] = c[3 * t + 2];
      c[3 * t + 2] = q;
    }
  for (let i = 0; i < nT; i++) s[i + 1] = 3 * i + 3;
  const m = new Mesh(p, s, c);
  if (U) {
    const st = new Float32Array(c.length * 2),
      t = (ms[0] as any).map ?? (ms[0] as any).normalMap,
      q = new THREE.Vector2();
    t?.updateMatrix();
    for (let i = 0; i < c.length; i++) {
      q.set(U.getX(c[i]), U.getY(c[i]));
      if (t) q.applyMatrix3(t.matrix);
      st[2 * i] = q.x;
      st[2 * i + 1] = q.y;
    }
    m.st = st;
    m.stRaw = true;
  }
  if (N) {
    const uv = new Float32Array(c.length * 2),
      Q = new THREE.Matrix3().getNormalMatrix(M);
    for (let i = 0; i < c.length; i++) {
      v.fromBufferAttribute(N as any, c[i]).applyMatrix3(Q);
      [uv[2 * i], uv[2 * i + 1]] = oct(v.x, v.y, v.z);
    }
    m.uv = uv;
  }
  if (C) {
    const d = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      d[3 * i] = C.getX(i);
      d[3 * i + 1] = C.getY(i);
      d[3 * i + 2] = C.getZ(i);
    }
    m.attrs = { color: { size: 3, data: d } };
  }
  return m;
}
/** ângulo que melhor separa arestas vivas de suaves, segundo as normais do arquivo */
function sharpness(m: Mesh): number {
  const t = m.topo,
    { S, C, uv } = m,
    F = m.faceNormals(),
    L: { a: number; w: number; cut: boolean }[] = [];
  if (!uv) return 40;
  const at = (f: number, v: number) => {
    for (let c = S[f]; c < S[f + 1]; c++) if (C[c] === v) return deoct(uv[2 * c], uv[2 * c + 1]);
    return [0, 0, 1];
  };
  let keep = 0;
  for (let e = 0; e < t.nE; e++) {
    if (t.cnt[e] !== 2) continue;
    const f = t.f0[e],
      g = t.f1[e],
      d = F[4 * f] * F[4 * g] + F[4 * f + 1] * F[4 * g + 1] + F[4 * f + 2] * F[4 * g + 2],
      a = (Math.acos(Math.max(-1, Math.min(1, d))) * 180) / Math.PI;
    if (a < 1) continue;
    const q = m.p(t.ea[e]),
      r = m.p(t.eb[e]),
      w = Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]),
      cut = [t.ea[e], t.eb[e]].every((v) => {
        const x = at(f, v),
          y = at(g, v);
        return x[0] * y[0] + x[1] * y[1] + x[2] * y[2] < 0.9985;
      });
    L.push({ a, w, cut });
    if (cut) keep += w;
  }
  if (!L.length) return 40;
  // começa com tudo suave e desce o limite, guardando o de menor erro
  L.sort((x, y) => x.a - y.a);
  let cost = L.reduce((s, x) => s + (x.cut ? 0 : x.w), 0),
    best = cost,
    ang = L[0].a / 2;
  for (let i = 0; i < L.length; i++) {
    cost += L[i].cut ? L[i].w : -L[i].w;
    if (cost < best - 1e-9) {
      best = cost;
      ang = i + 1 < L.length ? (L[i].a + L[i + 1].a) / 2 : 180;
    }
  }
  return keep === 0 ? 180 : ang;
}
/** malha do three → malha do kernel, com vértices unidos e quinas como no arquivo. A UV de assar é refeita */
export function toKernel(parts: Part[], names: (p: Part, i: number) => string): Mesh {
  const ks = parts.map((p) => {
    const k = loose(p),
      G = new Uint16Array(k.nF);
    if (p.ms.length > 1)
      for (const g of p.g.groups)
        for (let t = Math.floor(g.start / 3); t < Math.min(k.nF, Math.floor((g.start + g.count) / 3)); t++) G[t] = g.materialIndex ?? 0;
    return k.share({ G, groups: p.ms.map((_, i) => names(p, i)) });
  });
  const all = join(ks),
    m = weld(all, Math.max(1e-7, Math.hypot(...all.bounds().size) * 1e-6)),
    r = m.share({ uv: null, smooth: sharpness(m) });
  r.stRaw = ks.some((k) => k.stRaw);
  return r;
}
async function photo(s: Studio, t: THREE.Texture | null, exact = false): Promise<string | undefined> {
  if (!t?.image) return;
  const im = t.image as any,
    w = im.width,
    h = im.height;
  if (!w) return;
  const k = Math.min(1, 4096 / Math.max(w, h)),
    c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const x = c.getContext('2d')!;
  if (t.flipY) {
    x.translate(0, c.height);
    x.scale(1, -1);
  }
  if (im.data) {
    const q = document.createElement('canvas');
    q.width = w;
    q.height = h;
    q.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(im.data), w, h), 0, 0);
    x.drawImage(q, 0, 0, c.width, c.height);
  } else x.drawImage(im, 0, 0, c.width, c.height);
  const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', exact ? 1 : 0.95));
  return b ? s.addImage(b) : undefined;
}
async function material(s: Studio, m: any, vcol: boolean, up: number): Promise<MatSpec> {
  const hex = (c?: THREE.Color) => '#' + (c ?? new THREE.Color(1, 1, 1)).getHexString(),
    color = await photo(s, m.map),
    orm = await photo(s, m.roughnessMap ?? m.metalnessMap),
    normal = await photo(s, m.normalMap, true),
    emit = m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b > 0 || m.emissiveMap) ? await photo(s, m.emissiveMap) : undefined;
  const phys: any = {};
  for (const k of ['clearcoat', 'clearcoatRoughness', 'transmission', 'thickness', 'sheen', 'iridescence', 'anisotropy'])
    if (m[k]) phys[k] = m[k];
  if (m.ior && m.ior !== 1.5) phys.ior = m.ior;
  if (m.side === THREE.DoubleSide) phys.double = true;
  if (m.alphaTest > 0) phys.alpha = 'cutout';
  else if (m.transparent && m.opacity < 1 && !m.transmission) phys.alpha = 'blend';
  const layers: MatSpec['layers'] = [
    {
      p: {
        color: hex(m.color),
        rough: orm ? 1 : (m.roughness ?? 0.6),
        metal: orm ? 1 : (m.metalness ?? 0),
        ...(emit ? { emit: hex(m.emissive) } : {}),
        ...(normal ? { bump: Math.abs(m.normalScale?.x ?? 1) } : {}),
      },
      label: m.name || 'Importado',
      ...(color || orm || emit || normal
        ? { tex: { color, orm, emit, ...(normal ? { normal, up } : {}) } }
        : { glsl: `s.color=$color; s.rough=$rough; s.metal=$metal;${m.opacity < 1 ? ` s.alpha=${(+m.opacity).toFixed(3)};` : ''}` }),
    },
  ];
  if (vcol) layers.push({ id: 'vertexcolor', p: {} });
  return { name: m.name || undefined, layers, phys };
}

/** traz um arquivo 3D para a cena como peças editáveis */
export async function importModel(s: Studio, f: File): Promise<string[]> {
  const ext = f.name.split('.').pop()!.toLowerCase(),
    buf = await f.arrayBuffer();
  let root: THREE.Object3D,
    up = 1,
    /** pedaço de uma malha maior, dividida por material */ prims: (o: THREE.Object3D) => boolean = () => false;
  const std = () => new THREE.MeshStandardMaterial({ color: '#cbc6bb', roughness: 0.55 });
  if (ext === 'glb' || ext === 'gltf') {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    const f = await new GLTFLoader().parseAsync(buf, '');
    root = f.scene;
    prims = (o) => (f.parser.associations.get(o as any) as any)?.primitives !== undefined;
    up = -1;
  } else if (ext === 'obj') {
    const { OBJLoader } = await import('three/examples/jsm/loaders/OBJLoader.js');
    root = new OBJLoader().parse(new TextDecoder().decode(buf));
    root.traverse((o: any) => o.isMesh && (o.material = std()));
  } else if (ext === 'stl') {
    const { STLLoader } = await import('three/examples/jsm/loaders/STLLoader.js');
    const g = new STLLoader().parse(buf);
    g.rotateX(-Math.PI / 2);
    g.computeBoundingBox();
    const z = g.boundingBox!.getSize(new THREE.Vector3());
    if (Math.max(z.x, z.y, z.z) > 5) g.scale(0.001, 0.001, 0.001);
    root = new THREE.Mesh(g, std());
  } else if (ext === 'ply') {
    const { PLYLoader } = await import('three/examples/jsm/loaders/PLYLoader.js');
    root = new THREE.Mesh(new PLYLoader().parse(buf), std());
  } else if (ext === 'fbx') {
    const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
    root = new FBXLoader().parse(buf, '');
    const b = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
    if (Math.max(b.x, b.y, b.z) > 20) root.scale.multiplyScalar(0.01);
  } else throw new Error(`Não sei abrir .${ext}. Use GLB, OBJ, FBX, STL, PLY ou .forja.`);
  root.updateMatrixWorld(true);
  const L: { name: string; parts: Part[] }[] = [],
    part = (o: any): Part => ({ g: o.geometry, ms: [o.material].flat(), M: o.matrixWorld, o }),
    title = (o: THREE.Object3D) => String(o.userData.name || o.name || '').trim(),
    seen = new Set<THREE.Object3D>();
  root.traverse((o: any) => {
    if (seen.has(o)) return;
    const kids = o.isMesh ? [] : o.children.filter((c: any) => c.isMesh && prims(c));
    if (kids.length > 1) {
      kids.forEach((k: any) => seen.add(k));
      L.push({ name: title(o), parts: kids.map(part) });
    } else if (o.isMesh) L.push({ name: title(o), parts: [part(o)] });
  });
  if (!L.length) throw new Error('O arquivo não tem nenhuma malha.');
  if (L.length > 400) throw new Error(`O arquivo tem ${L.length} malhas; o limite é 400.`);
  let d = s.doc.value;
  const add: Obj[] = [],
    file = f.name.replace(/\.\w+$/, ''),
    done = new Map<THREE.Material, MatSpec>();
  for (const { name, parts } of L) {
    const id = uniqueId({ ...d, extra: [...d.extra, ...add] }, name || file),
      flat = parts.flatMap((p) => p.ms.map((m) => ({ m, vc: !!p.g.getAttribute('color') }))),
      one = flat.length === 1,
      tag = new Map<THREE.Material, string>();
    for (const { m } of flat) {
      let n = m.name || 'material',
        k = 2;
      while (!tag.has(m) && [...tag.values()].includes(n)) n = `${m.name || 'material'} ${k++}`;
      if (!tag.has(m)) tag.set(m, n);
    }
    const km = toKernel(parts, (p, i) => (one ? '' : tag.get(p.ms[i])!)),
      mats: Record<string, MatSpec> = {};
    if (!km.nF) continue;
    for (const { m, vc } of flat) {
      let q = done.get(m);
      if (!q) done.set(m, (q = await material(s, m, vc, up)));
      mats[one ? '*' : tag.get(m)!] = q;
    }
    const p = pack(km),
      mid = meshId(p);
    s.data.set(mid, p);
    add.push({ id, mesh: mid, mats, at: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1], parent: null, hand: true });
  }
  s.commit({ ...d, name: d.base.length + d.extra.length ? d.name : file, extra: [...d.extra, ...add] });
  await s.settle();
  s.view?.focus(add.map((o) => o.id));
  return add.map((o) => o.id);
}
/** abre qualquer arquivo aceito */
export async function openAny(s: Studio, files: File[]) {
  for (const f of files)
    try {
      if (/\.(forja|argila|zip)$/i.test(f.name)) await s.openFile(new Uint8Array(await f.arrayBuffer()));
      else if (/^audio\//.test(f.type) || /\.(wav|mp3|ogg|oga|opus|m4a|aac|flac)$/i.test(f.name)) {
        s.say(`Som "${await s.addTake(f, f.name)}" guardado na área Som`);
      } else {
        const n = await importModel(s, f);
        s.say(`${n.length === 1 ? 'Peça trazida' : n.length + ' peças trazidas'} de ${f.name}`);
      }
    } catch (e: any) {
      s.say(e.message ?? String(e), 'erro');
    }
}
