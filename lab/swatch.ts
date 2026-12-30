/** Gera as bolinhas da biblioteca de materiais. Rode com: node lab/swatch.mjs */
import * as THREE from 'three';
import '../src/runtime/chain.ts';
import { box, sphere } from '../src/kernel/prims.ts';
import type { Mesh } from '../src/kernel/mesh.ts';
import { unwrap } from '../src/kernel/unwrap.ts';
import { buffers } from '../src/kernel/render.ts';
import { geoMaps } from '../src/material/geomaps.ts';
import { mat } from '../src/material/spec.ts';
import { LAYERS } from '../src/material/library.ts';
import { Stage } from '../src/render/stage.ts';
import { Assets, QUALITY } from '../src/render/assets.ts';
import type { BakeGeo } from '../src/material/baker.ts';

const w = window as any,
  N = 112,
  R = 0.06;
w.ids = Object.keys(LAYERS);
let S: any = null;
function setup() {
  const cv = document.createElement('canvas'),
    r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: true, preserveDrawingBuffer: true });
  r.setSize(N, N, false);
  const st = new Stage(r, { lights: 4, shadow: 512 });
  st.setEnv({ id: 'estudio', floor: false, bloom: 0, vignette: 0, look: 'filme' });
  const as = new Assets(r, st.U, { ...QUALITY.rapida, max: 512, budget: 1e9, ss: 1 }),
    prep = (m: Mesh) => {
      const u = unwrap(m),
        b = buffers(u.mesh),
        bb = m.bounds();
      return {
        position: b.position,
        normal: b.normal,
        uv: b.uv,
        tangent: b.tangent,
        st: b.st,
        color: b.color,
        index: b.index,
        groups: b.groups,
        attrs: {},
        geo: geoMaps(u.mesh, { density: u.info.density }),
        density: u.info.density,
        min: bb.min,
        size: bb.size,
      } as BakeGeo;
    };
  // efeitos de aresta e fresta aparecem melhor num cubo com painel rebaixado
  const a = R * 1.13,
    cube = (box(a, a, a) as Mesh)
      .inset(null, a * 0.16, { individual: true })
      .extrude('inner', -a * 0.07, { individual: true })
      .bevel({ width: a * 0.035, segments: 3 })
      .rotate(0, 38, 0),
    geo = { ball: prep(sphere(R, { seg: 24 })), cube: prep(cube) };
  const cam = new THREE.OrthographicCamera(-R, R, R, -R, 0.01, 2);
  cam.position.set(0, 0.18, 0.62);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  return { r, st, as, geo, cam, cv };
}
const m0 = (id: string) => mat(id);
/** recorta em círculo os materiais transparentes, que precisam de fundo */
const round = async (cv: HTMLCanvasElement) => {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d')!;
  x.beginPath();
  x.arc(N / 2, N / 2, N / 2 - 0.7, 0, 7);
  x.clip();
  x.drawImage(cv, 0, 0);
  return c.toDataURL('image/png');
};
/** esferas com o material (e, nos efeitos, sobre uma base neutra) */
w.make = async (ids: string[]) => {
  S ??= setup();
  const { r, st, as, geo, cam, cv } = S,
    out: string[] = [];
  for (const id of ids) {
    const d = LAYERS[id],
      fx = d.cat === 'Efeito',
      clear = !!m0(id).spec.phys.transmission,
      // na bolinha, a faceta de uma pedra de anel viraria chuvisco
      m = fx ? mat('paint', { color: '#8fa39c' }).layer(id) : mat(id, id === 'jewel' ? { size: 0.022 } : {}),
      g = fx ? geo.cube : geo.ball,
      a = as.ensure({ key: id, geo: g, mats: g.groups.map(() => m.spec), scale: 1 }),
      me = new THREE.Mesh(a.geometry, a.materials);
    me.castShadow = me.receiveShadow = true;
    st.setEnv({ bg: clear ? '#7d8a86' : undefined });
    st.root.clear();
    st.root.add(me);
    st.thin = m.spec.phys.transmission ? [me] : [];
    st.fit();
    await as.bake(R * 2, { preview: false, slice: 400 });
    me.material = a.materials;
    const A = st.accum(N, N);
    for (let i = 0; i < 20; i++) {
      st.sample(cam, A);
      await new Promise((k) => setTimeout(k, 0));
    }
    st.present(A.a.texture, A.n, N, N, null, { alpha: !clear });
    out.push(clear ? await round(cv) : cv.toDataURL('image/png'));
    A.dispose();
    as.prune(new Set());
  }
  return out;
};
w.pack = async (list: [string, string][]) => {
  const cols = 10,
    rows = Math.ceil(list.length / cols),
    c = document.createElement('canvas');
  c.width = cols * N;
  c.height = rows * N;
  const x = c.getContext('2d')!;
  for (let i = 0; i < list.length; i++) {
    const im = new Image();
    im.src = list[i][1];
    await im.decode();
    x.drawImage(im, (i % cols) * N, Math.floor(i / cols) * N);
  }
  return c.toDataURL('image/webp', 0.9);
};
w.split = async (src: string, o: { cols: number; ids: string[] }) => {
  const im = new Image();
  im.src = src;
  await im.decode();
  const r: Record<string, string> = {},
    c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d')!;
  o.ids.forEach((id, i) => {
    x.clearRect(0, 0, N, N);
    x.drawImage(im, -(i % o.cols) * N, -Math.floor(i / o.cols) * N);
    r[id] = c.toDataURL('image/png');
  });
  return r;
};
w.ready = true;
