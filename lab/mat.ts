import * as THREE from 'three';
import { initManifold } from '../src/kernel/wasm.ts';
import * as K from '../src/kernel/prims.ts';
import { sdf } from '../src/kernel/sdf.ts';
import { bevel } from '../src/kernel/bevel.ts';
import { unwrap } from '../src/kernel/unwrap.ts';
import { buffers } from '../src/kernel/render.ts';
import { geoMaps } from '../src/material/geomaps.ts';
import { mat } from '../src/material/spec.ts';
import { LAYERS } from '../src/material/library.ts';
import { Stage } from '../src/render/stage.ts';
import { Assets, QUALITY } from '../src/render/assets.ts';
import { applyCam } from '../src/render/camera.ts';
import type { BakeGeo } from '../src/material/baker.ts';
import type { Mesh } from '../src/kernel/mesh.ts';
const T: Record<string, number> = {},
  tm = async (k: string, f: () => any) => {
    const t = performance.now(),
      r = await f();
    T[k] = Math.round((T[k] ?? 0) + performance.now() - t);
    return r;
  };
export function pack(m: Mesh): BakeGeo {
  const u = unwrap(m),
    b = buffers(u.mesh),
    bb = m.bounds(),
    attrs: Record<string, Float32Array> = {};
  for (const k in m.attrs) if (m.attrs[k].size === 1) attrs[k] = Float32Array.from(b.src, (v) => m.attrs[k].data[v]);
  return {
    position: b.position,
    normal: b.normal,
    uv: b.uv,
    tangent: b.tangent,
    metric: b.metric,
    st: b.st,
    color: b.color,
    index: b.index,
    groups: b.groups,
    attrs,
    geo: geoMaps(u.mesh, { density: u.info.density }),
    density: u.info.density,
    min: bb.min,
    size: bb.size,
  } as BakeGeo;
}
(window as any).run = async (ids: string[], o: any = {}) => {
  await initManifold();
  const cv = document.createElement('canvas');
  document.body.append(cv);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true });
  const W = o.w ?? 1200,
    H = o.h ?? 900;
  r.setSize(W, H, false);
  cv.width = W;
  cv.height = H;
  const st = new Stage(r, { lights: 4, shadow: 1024 });
  st.setEnv({ id: o.env ?? 'estudio', look: o.look ?? 'filme', ...(o.es ?? {}) });
  const as = new Assets(r, st.U, { ...QUALITY.rapida, max: o.max ?? 512, budget: 1e9, ss: o.ss ?? 1 });
  const ball = await tm('malha', () => {
    const s = sdf
      .sphere(0.1)
      .at(0, 0.125, 0)
      .sub(sdf.torus(0.1, 0.006).rotate([0, 0, 0]).at(0, 0.125, 0), 0.003)
      .sub(sdf.sphere(0.055).at(0, 0.16, 0.085), 0.004)
      .add(sdf.sphere(0.042).at(0, 0.155, 0.055))
      .add(sdf.cylinder(0.06, 0.03, 0.006).at(0, 0.015, 0), 0.006);
    return s.mesh({ detail: 110 });
  });
  const cube = bevel(K.box(0.16, 0.16, 0.16), { width: 0.008, segments: 3 }).transform([
    1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0.08, 0, 1,
  ] as any);
  const shape =
    o.shape === 'cube'
      ? cube
      : o.shape === 'leaf'
        ? K.plane(0.12, 0.2, 8, 8).transform([1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0.1, 0, 1] as any)
        : ball;
  const g = await tm('uv+mapas', () => pack(shape));
  const n = ids.length,
    cols = o.cols ?? Math.ceil(Math.sqrt((n * W) / H)),
    S = 0.27,
    rows = Math.ceil(n / cols);
  ids.forEach((id, i) => {
    const [a, ...fx] = id.split('+');
    let m = mat(a, o.p ?? {});
    for (const f of fx) m = m.layer(f);
    const s = as.ensure({ key: id, geo: g, mats: [m.spec], scale: 1 });
    const me = new THREE.Mesh(s.geometry, s.materials);
    me.castShadow = me.receiveShadow = true;
    me.position.set(((i % cols) - (cols - 1) / 2) * S, 0, (Math.floor(i / cols) - (rows - 1) / 2) * S * 1.12);
    if (m.spec.phys.transmission) st.thin.push(me);
    st.root.add(me);
    (me as any).A = s;
  });
  st.fit();
  const errs = await tm('assar', () => as.bake(st.radius, { slice: 400, preview: false }));
  st.root.children.forEach((c: any) => (c.material = c.A.materials));
  const cam = new THREE.PerspectiveCamera();
  applyCam(
    cam,
    {
      az: o.az ?? 0,
      el: o.el ?? 38,
      dist: o.dist ?? Math.max((cols * S) / (W / H), rows * S) * 1.95,
      target: o.target ?? [0, 0.07, 0],
      fov: 32,
    },
    W / H,
    st.radius,
  );
  st.live();
  const A = st.accum(W, H);
  await tm('render', async () => {
    for (let i = 0; i < (o.n ?? 16); i++) {
      st.sample(cam, A);
      await new Promise((k) => setTimeout(k, 0));
    }
    st.present(A.a.texture, A.n, W, H, null);
    const p = new Uint8Array(4);
    r.getContext().readPixels(0, 0, 1, 1, 6408, 5121, p);
  });
  return { T, errs, tri: r.info.render.triangles, prog: r.info.programs?.length };
};
(window as any).ids = Object.keys(LAYERS);
(window as any).ready = true;
