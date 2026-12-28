import { beforeAll, describe, expect, test } from 'vitest';
import * as K from '../src/kernel/prims.ts';
import * as S from '../src/kernel/surface.ts';
import * as H from '../src/kernel/shape2d.ts';
import * as O from '../src/kernel/ops.ts';
import * as C from '../src/kernel/csg.ts';
import { Curve } from '../src/kernel/curve.ts';
import { bevel } from '../src/kernel/bevel.ts';
import { sdf } from '../src/kernel/sdf.ts';
import { unwrap } from '../src/kernel/unwrap.ts';
import { buffers } from '../src/kernel/render.ts';
import { initManifold } from '../src/kernel/wasm.ts';
import type { Mesh } from '../src/kernel/mesh.ts';
import { inspect, solid } from './ajuda.ts';

beforeAll(() => initManifold());
const PI = Math.PI,
  T = (m: Mesh, x: number, y: number, z: number) => m.transform([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  top = (f: any) => f.ny > 0.9;

describe('formas básicas', () => {
  test('sólidos fechados com o volume certo', () => {
    solid(K.box(1, 2, 3), { vol: 6, euler: 2 });
    solid(K.box(1, 1, 1, { round: 0.2 }), { euler: 2 });
    solid(K.box(1, 1, 1, { seg: 4, round: 0.1, roundSeg: 3 }), { euler: 2 });
    solid(K.sphere(0.5, { seg: 24 }), { vol: PI / 6, euler: 2 });
    solid(K.uvSphere(0.5), { vol: PI / 6, tol: 0.03, euler: 2 });
    solid(K.icosphere(0.5, 3), { vol: PI / 6, tol: 0.03, euler: 2 });
    solid(K.cylinder(0.5, 1, { segments: 64 }), { vol: PI / 4, euler: 2 });
    solid(K.cylinder(0.5, 1, { hole: 0.3, segments: 64 }), { vol: PI * 0.16, euler: 0 });
    solid(K.cylinder(0.5, 1, { hole: 0.3, bevel: 0.02 }), { euler: 0 });
    // em milímetros o arredondamento de 32 bits não pode abrir a tampa
    solid(K.cylinder(3, 58.8, { segments: 32 }), { euler: 2 });
    solid(K.cylinder(7.62, 414.3, { segments: 48, bevel: 0.3 }), { euler: 2 });
    solid(K.cone(0.5, 1, { segments: 64 }), { vol: PI / 12, euler: 2 });
    solid(K.capsule(0.25, 1), { vol: PI * 0.0625 * 0.5 + (4 / 3) * PI * 0.015625, tol: 0.03, euler: 2 });
    solid(K.torus(0.5, 0.15), { vol: 2 * PI ** 2 * 0.5 * 0.0225, tol: 0.03, euler: 0 });
    solid(K.torus(0.5, 0.15, { arc: 180 }), { euler: 2 });
    solid(K.spring());
    solid(K.gear({ hole: 0.1 }), { euler: 0 });
    solid(K.thread());
  });
  test('plano e disco são abertos só na borda', () => {
    solid(K.plane(1, 2, { seg: 4 }), { euler: 1, open: 16 });
    expect(inspect(K.disk()).euler).toBe(1);
  });
});

describe('superfícies', () => {
  test('torno, varredura, tubo e transição', () => {
    solid(
      S.lathe(
        [
          [0, 0],
          [0.3, 0],
          [0.4, 0.3],
          [0.2, 0.7],
          [0.3, 1],
        ],
        { smooth: true, thickness: 0.02 },
      ),
    );
    solid(
      S.lathe([
        [0, 0],
        [0.3, 0],
        [0.3, 1],
        [0, 1],
      ]),
      { vol: PI * 0.09, tol: 0.02, euler: 2 },
    );
    solid(
      S.lathe(
        [
          [0.1, 0],
          [0.3, 0],
          [0.3, 1],
          [0.1, 1],
        ],
        { closed: true, angle: 90 },
      ),
      { vol: (PI * 0.08) / 4, tol: 0.02 },
    );
    solid(
      S.sweep(
        [
          [0, 0, 0],
          [0, 1, 0],
          [1, 2, 0],
        ],
        H.rect(0.1, 0.2),
      ),
      { euler: 2 },
    );
    solid(
      S.sweep(
        [
          [0, 0, 0],
          [1, 0, 0],
          [1, 0, 1],
          [0, 0, 1],
        ],
        H.circle(0.05, 12),
        { closed: true },
      ),
      { euler: 0 },
    );
    solid(
      S.sweep(
        new Curve(
          [
            [0, 0, 0],
            [0, 1, 0],
            [1, 1, 0],
          ],
          { kind: 'linear' },
        ),
        H.rect(0.1, 0.1),
      ),
      { euler: 2 },
    );
    solid(
      S.tube([
        [0, 0, 0, 0.1],
        [0, 1, 0, 0.05],
        [0, 2, 0.5, 0.02],
      ] as any),
      { euler: 2 },
    );
    solid(
      S.loft(
        [
          { p: [0, 0, 0], w: 0.4, d: 0.2 },
          { p: [0, 0.5, 0], w: 0.6, d: 0.4, n: 3 },
          { p: [0, 1, 0.1], w: 0.2, d: 0.2 },
        ] as any,
        { caps: 'round' },
      ),
      { euler: 2 },
    );
  });
  test('extrusão de formas 2D, com furos, chanfro e torção', () => {
    solid(S.extrudeShape(H.rect(1, 1), 0.5), { vol: 0.5, euler: 2 });
    solid(S.extrudeShape(H.rect(1, 1).subtract(H.circle(0.2)), 0.5, { bevel: 0.03 }), { vol: 0.5 * (1 - PI * 0.04), euler: 0 });
    solid(S.extrudeShape(H.star(5), 0.2, { axis: 'y', bevel: 0.01, twist: 40 }), { euler: 2 });
    solid(S.extrudeShape(H.svgPath('M10 10 h80 v80 h-80 z M30 30 h40 v40 h-40 z', { scale: 0.01 }), 0.1), { vol: 0.048, euler: 0 });
    solid(S.extrudeShape(H.svgPath('M0 0 A 50 50 0 0 1 100 0 L 100 50 Q 50 80 0 50 Z', { scale: 0.01 }), 0.1), { euler: 2 });
  });
});

describe('operações de malha', () => {
  const b = K.box(1, 1, 1);
  test('extrusão e recuo de faces', () => {
    solid(O.extrude(b, top, 0.5), { vol: 1.5, euler: 2 });
    solid(
      O.extrude(b, (f: any) => f.nx > 0.9 || f.ny > 0.9 || f.nz > 0.9, 0.1),
      { vol: 1.331, euler: 2 },
    );
    solid(O.extrude(b, top, 1, { steps: 5, scale: 0.5, twist: 45 }), { euler: 2 });
    solid(
      O.extrude(O.inset(b, top, 0.2), (f: any) => f.i === 2, -0.3),
      { vol: 1 - 0.36 * 0.3, euler: 2 },
    );
    solid(O.inset(b, null, 0.1, { individual: true }), { vol: 1, euler: 2 });
  });
  test('corte, preenchimento e ponte', () => {
    solid(O.fillHoles(O.deleteFaces(b, top)), { vol: 1, euler: 2 });
    solid(O.cut(b, { normal: [1, 1, 0] }), { vol: 1, euler: 2 });
    solid(O.cut(b, { normal: [0, 1, 0], offset: 0.2, keep: 'above' }), { vol: 0.3, euler: 2 });
    solid(O.cut(K.sphere(0.5), { normal: [1, 2, 0.5], keep: 'below' }), { euler: 2 });
    solid(
      O.bridge(
        K.box(1, 1, 1, { seg: 3 }),
        (f: any) => f.ny > 0.9 && Math.hypot(f.x, f.z) < 0.1,
        (f: any) => f.ny < -0.9 && Math.hypot(f.x, f.z) < 0.1,
        { steps: 3 },
      ),
      { vol: 1 - 1 / 9, euler: 0 },
    );
    solid(
      O.loopCut(b, (e: any) => Math.abs(e.dy) > 0.9, { cuts: 2 }),
      { vol: 1, euler: 2 },
    );
  });
  test('subdivisão, espelho, repetição e espessura', () => {
    solid(O.subdivide(b, 3), { euler: 2 });
    solid(O.subdivide(b, 2, { simple: true }), { vol: 1, euler: 2 });
    solid(O.array(b, 3, [2, 0, 0]), { vol: 3 });
    solid(O.radial(T(K.box(0.1, 0.1, 0.1), 1, 0, 0), 8), { vol: 0.008 });
    solid(O.mirror(T(K.sphere(0.5), 0.2, 0, 0), 'x'));
    solid(O.solidify(K.plane(1, 1, { seg: 3 }), 0.1), { vol: 0.1, euler: 2 });
    solid(O.bend(K.box(0.2, 2, 0.2, { seg: [1, 20, 1] }), 90), { vol: 0.08, tol: 0.02 });
    solid(O.twist(K.box(0.5, 1, 0.5, { seg: [4, 20, 4] }), 90), { vol: 0.25, tol: 0.03 });
    solid(O.dissolve(K.box(1, 1, 1, { seg: 4 })), { vol: 1, euler: 2 });
  });
  test('chanfro continua sólido em cubo, estrela, L e depois de booleana', () => {
    solid(bevel(b, { width: 0.1, segments: 4 }), { euler: 2 });
    solid(bevel(b, { width: 0.2, segments: 6, edges: (e: any) => e.y > 0.4 && e.x > 0.4 && Math.abs(e.dz) > 0.9 }), {
      vol: 1 - 0.04 * (1 - PI / 4),
      euler: 2,
    });
    solid(
      bevel(
        S.extrudeShape(
          [
            [0, 0],
            [1, 0],
            [1, 0.4],
            [0.4, 0.4],
            [0.4, 1],
            [0, 1],
          ],
          0.5,
        ),
        { width: 0.05, segments: 4 },
      ),
      { euler: 2 },
    );
    solid(bevel(S.extrudeShape(H.star(5), 0.2), { width: 0.02, segments: 2 }), { euler: 2 });
    solid(bevel(b, { width: 3, segments: 4 }), { euler: 2 });
    solid(bevel(C.union(b, T(b, 0.5, 0.5, 0.5)), { width: 0.04, segments: 4 }), { euler: 2 });
  });
});

describe('booleanas', () => {
  test('soma, corte, interseção, casco e Minkowski', () => {
    const b = K.box(1, 1, 1);
    solid(C.subtract(b, K.cylinder(0.3, 2, { segments: 32 })), { vol: 1 - PI * 0.09, euler: 0 });
    solid(C.union(b, T(b, 0.5, 0.5, 0.5)), { vol: 1.875, euler: 2 });
    solid(C.intersect(b, K.sphere(0.6, { seg: 20 })), { euler: 2 });
    solid(C.hull(K.sphere(0.2), T(K.sphere(0.1), 1, 0, 0)), { euler: 2 });
    solid(C.minkowski(b, K.icosphere(0.1, 2)), { euler: 2 });
  });
  test('avisa em português quando a peça não é um sólido', () => {
    expect(() => C.union(K.plane(1, 1), K.box(1, 1, 1))).toThrow(/não é um sólido fechado/);
  });
});

describe('campos de distância', () => {
  test('misturas viram malha fechada e fiel à forma', () => {
    const m = solid(sdf.sphere(0.5).mesh({ detail: 48 }), { vol: PI / 6, tol: 0.01, euler: 2 });
    let err = 0;
    for (let i = 0; i < m.nV; i++) err = Math.max(err, Math.abs(Math.hypot(...m.p(i)) - 0.5));
    expect(err).toBeLessThan(0.002);
    solid(
      sdf
        .box(1, 0.4, 0.6, 0.05)
        .add(sdf.sphere(0.3).at(0.4, 0.2, 0), { round: 0.1 })
        .sub(sdf.cylinder(0.1, 2))
        .mesh({ detail: 60 }),
    );
  });
  test('distância de contorno com muitos lados e furos igual à conta feita lado por lado', () => {
    const anel = (n: number, r: number, k: number, cx = 0): [number, number][] =>
        Array.from({ length: n }, (_, i) => {
          const a = (i / n) * 2 * PI,
            q = r * (1 + 0.25 * Math.cos(k * a));
          return [cx + q * Math.cos(a), q * Math.sin(a)];
        }),
      L = [anel(97, 1, 5), anel(40, 0.22, 3, 0.35), anel(11, 0.12, 0, -0.4)],
      forma = new H.Shape(L),
      campo = sdf.extrude(forma, 0.6);
    // distância com sinal calculada do jeito mais simples possível
    const certo = (x: number, y: number, z: number) => {
      let d = Infinity,
        dentro = false;
      for (const l of L)
        l.forEach(([ax, ay], i) => {
          const [bx, by] = l[(i + 1) % l.length],
            ux = bx - ax,
            uy = by - ay,
            t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy)));
          d = Math.min(d, Math.hypot(x - ax - ux * t, y - ay - uy * t));
          if (ay > y !== by > y && x < ax + ((y - ay) / uy) * ux) dentro = !dentro;
        });
      const a = dentro ? -d : d,
        b = Math.abs(z) - 0.3;
      return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0));
    };
    let err = 0;
    for (let i = 0; i < 4000; i++) {
      const p = [((i * 0.618034) % 1) * 3.2 - 1.6, ((i * 0.754878) % 1) * 3.2 - 1.6, ((i * 0.56984) % 1) * 1.2 - 0.6] as const;
      err = Math.max(err, Math.abs(campo.dist(...p) - certo(...p)));
    }
    expect(err).toBeLessThan(1e-5);
  });
});

describe('abertura de UV e buffers', () => {
  const list: [string, () => Mesh][] = [
    ['toro', () => K.torus(0.5, 0.15)],
    ['caixa furada', () => C.subtract(K.box(1, 1, 1), K.cylinder(0.3, 2, { segments: 32 }))],
    [
      'vaso',
      () =>
        S.lathe(
          [
            [0, 0],
            [0.3, 0],
            [0.4, 0.3],
            [0.2, 0.7],
            [0.3, 1],
          ],
          { smooth: true, thickness: 0.02 },
        ),
    ],
  ];
  test.each(list)('%s: sem ilhas invertidas, sem distorção forte', (_, make) => {
    const m = make(),
      r = unwrap(m);
    expect(r.mesh.uv!.length).toBe(m.C.length * 2);
    expect(r.mesh.uv!.every((x) => x >= 0 && x <= 1)).toBe(true);
    expect(r.info.flipped).toBeLessThan(0.01);
    expect(r.info.stretch).toBeLessThan(1.15);
    expect(r.info.coverage).toBeGreaterThan(0.35);
  });
  test('buffers têm normais e tangentes unitárias', () => {
    const b = buffers(unwrap(K.torus(0.5, 0.15)).mesh);
    for (let i = 0; i < b.position.length / 3; i++) {
      expect(Math.hypot(b.normal[3 * i], b.normal[3 * i + 1], b.normal[3 * i + 2])).toBeCloseTo(1, 3);
      expect(Math.hypot(b.tangent[4 * i], b.tangent[4 * i + 1], b.tangent[4 * i + 2])).toBeCloseTo(1, 3);
    }
  });
});
