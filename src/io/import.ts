import * as THREE from 'three';
import { Mesh, weld } from '../kernel/mesh.ts';
import type { Studio } from '../doc/studio.ts';
import type { MatSpec } from '../material/spec.ts';
import { meshId, pack } from '../runtime/pack.ts';
import { uniqueId, type Obj } from '../doc/types.ts';

/** malha do three → malha do kernel. As coordenadas de imagem ficam em st e a UV de assar é refeita */
export function toKernel(g: THREE.BufferGeometry, M?: THREE.Matrix4): Mesh {
  if (M) g = g.clone().applyMatrix4(M);
  const P = g.getAttribute('position'),
    U = g.getAttribute('uv'),
    C = g.getAttribute('color'),
    I = g.index,
    n = I ? I.count : P.count,
    nT = Math.floor(n / 3),
    p = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    p[3 * i] = P.getX(i);
    p[3 * i + 1] = P.getY(i);
    p[3 * i + 2] = P.getZ(i);
  }
  const c = new Uint32Array(nT * 3),
    s = new Uint32Array(nT + 1);
  for (let i = 0; i < nT * 3; i++) c[i] = I ? I.getX(i) : i;
  if (M && M.determinant() < 0)
    for (let t = 0; t < nT; t++) {
      const q = c[3 * t + 1];
      c[3 * t + 1] = c[3 * t + 2];
      c[3 * t + 2] = q;
    }
  for (let i = 0; i < nT; i++) s[i + 1] = 3 * i + 3;
  const m = new Mesh(p, s, c);
  if (U) {
    const st = new Float32Array(c.length * 2);
    for (let i = 0; i < c.length; i++) {
      st[2 * i] = U.getX(c[i]);
      st[2 * i + 1] = U.getY(c[i]);
    }
    m.st = st;
    m.stRaw = true;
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
  const b = m.bounds();
  return weld(m, Math.max(1e-7, Math.hypot(...b.size) * 1e-6)).share({ smooth: 40 });
}
async function photo(s: Studio, t: THREE.Texture | null): Promise<string | undefined> {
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
  const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', 0.95));
  return b ? s.addImage(b) : undefined;
}
async function material(s: Studio, m: any, vcol: boolean): Promise<MatSpec> {
  const hex = (c?: THREE.Color) => '#' + (c ?? new THREE.Color(1, 1, 1)).getHexString(),
    color = await photo(s, m.map),
    orm = await photo(s, m.roughnessMap ?? m.metalnessMap),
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
      },
      label: m.name || 'Importado',
      ...(color || orm || emit
        ? { tex: { color, orm, emit } }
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
  let root: THREE.Object3D;
  const std = () => new THREE.MeshStandardMaterial({ color: '#cbc6bb', roughness: 0.55 });
  if (ext === 'glb' || ext === 'gltf') {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    root = (await new GLTFLoader().parseAsync(buf, '')).scene;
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
  } else throw new Error(`Não sei abrir .${ext}. Use GLB, OBJ, FBX, STL, PLY ou .argila.`);
  root.updateMatrixWorld(true);
  const L: THREE.Mesh[] = [];
  root.traverse((o: any) => o.isMesh && L.push(o));
  if (!L.length) throw new Error('O arquivo não tem nenhuma malha.');
  if (L.length > 400) throw new Error(`O arquivo tem ${L.length} malhas; o limite é 400.`);
  let d = s.doc.value;
  const add: Obj[] = [];
  for (const m of L) {
    const id0 = m.name || f.name.replace(/\.\w+$/, ''),
      id = uniqueId({ ...d, extra: [...d.extra, ...add] }, id0),
      k = toKernel(m.geometry, m.matrixWorld),
      ms = Array.isArray(m.material) ? m.material : [m.material],
      mats: Record<string, MatSpec> = {};
    if (!k.nF) continue;
    let km = k;
    if (ms.length > 1 && m.geometry.groups.length) {
      const G = new Uint16Array(k.nF),
        names = ms.map((x, i) => x.name || 'material' + (i + 1));
      for (const g of m.geometry.groups)
        for (let t = Math.floor(g.start / 3); t < Math.min(k.nF, Math.floor((g.start + g.count) / 3)); t++) G[t] = g.materialIndex ?? 0;
      km = k.share({ G, groups: names });
      for (let i = 0; i < ms.length; i++) mats[names[i]] = await material(s, ms[i], !!m.geometry.getAttribute('color'));
    } else mats['*'] = await material(s, ms[0], !!m.geometry.getAttribute('color'));
    const p = pack(km),
      mid = meshId(p);
    s.data.set(mid, p);
    add.push({ id, mesh: mid, mats, at: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1], parent: null, hand: true });
  }
  s.commit({ ...d, name: d.base.length + d.extra.length ? d.name : f.name.replace(/\.\w+$/, ''), extra: [...d.extra, ...add] });
  await s.settle();
  s.view?.focus(add.map((o) => o.id));
  return add.map((o) => o.id);
}
/** abre qualquer arquivo aceito */
export async function openAny(s: Studio, files: File[]) {
  for (const f of files)
    try {
      if (/\.(argila|zip)$/i.test(f.name)) await s.openFile(new Uint8Array(await f.arrayBuffer()));
      else {
        const n = await importModel(s, f);
        s.say(`${n.length === 1 ? 'Peça trazida' : n.length + ' peças trazidas'} de ${f.name}`);
      }
    } catch (e: any) {
      s.say(e.message ?? String(e), 'erro');
    }
}
