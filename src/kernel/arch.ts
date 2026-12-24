/**
 * Arquitetura: paredes com vãos, janelas, portas, vigas, telhados, escadas, cercas e pontes.
 * Tudo em metros, com o pé em y = 0 e a frente em +Z. Paredes têm a face de fora em z = 0.
 */
import { type V2, type V3, DEG, TAU, add, clamp, cross, dist, dot, fromFrame, lerp, mad, mix, mul, norm, sub } from './math.ts';
import { Mesh, join } from './mesh.ts';
import { Rng, noise3 } from './noise.ts';
import { cut } from './ops.ts';
import { box, cylinder } from './prims.ts';
import { Shape, rect } from './shape2d.ts';
import { extrudeShape, lathe, tube } from './surface.ts';

/** malha montada face a face, com grupo, coordenadas de construção e um sorteio por peça (attr id) */
class Raw {
  P: number[] = [];
  S = [0];
  C: number[] = [];
  G: number[] = [];
  st: number[] = [];
  I: number[] = [];
  names: string[] = ['*'];
  id = 0;
  v(p: V3) {
    this.P.push(p[0], p[1], p[2]);
    this.I.push(this.id);
    return this.I.length - 1;
  }
  g(n = '*') {
    let i = this.names.indexOf(n);
    if (i < 0) i = this.names.push(n) - 1;
    return i;
  }
  f(ix: number[], st: V2[], g = 0) {
    for (let i = 0; i < ix.length; i++) {
      this.C.push(ix[i]);
      this.st.push(st[i][0], st[i][1]);
    }
    this.S.push(this.C.length);
    this.G.push(g);
  }
  mesh(smooth = 35): Mesh {
    const m = new Mesh(this.P, this.S, this.C, this.G);
    m.groups = this.names;
    m.st = Float32Array.from(this.st);
    m.attrs = { id: { size: 1, data: Float32Array.from(this.I) } };
    m.smooth = smooth;
    return m;
  }
}
/** dá o mesmo sorteio a todos os pontos: o material varia a cor de cada tábua, telha ou pedra */
export function tag(m: Mesh, id: number): Mesh {
  return m.share({ attrs: { ...m.attrs, id: { size: 1, data: new Float32Array(m.nV).fill(id) } } });
}
/** empena levemente, como obra feita à mão */
export function wonky(m: Mesh, amount = 0.012, size = 1.4, seed = 1): Mesh {
  const P = m.P.slice(),
    q = 1 / size;
  for (let i = 0; i < P.length; i += 3) {
    const x = m.P[i] * q + seed * 3.7,
      y = m.P[i + 1] * q,
      z = m.P[i + 2] * q;
    P[i] += amount * noise3(x, y, z);
    P[i + 1] += amount * 0.6 * noise3(x + 31, y, z);
    P[i + 2] += amount * noise3(x, y + 17, z);
  }
  return m.share({ P });
}

/* ---------- vigas e tábuas ---------- */
export interface BeamOpts {
  /** direção da face larga */ up?: V3;
  /** quina quebrada, em metros */ edge?: number;
  /** barriga e tortuosidade, em metros */ wob?: number;
  seg?: number;
  id?: number;
  /** grupo das faces */ group?: string;
}
/** Viga de a até b com seção [largura, espessura]. O veio segue o comprimento (use o material 'timber'). */
export function beam(a: V3, b: V3, s: number | [number, number] = 0.14, o: BeamOpts = {}): Mesh {
  const r = new Raw();
  beamTo(r, a, b, typeof s === 'number' ? [s, s] : s, o);
  return r.mesh();
}
function beamTo(r: Raw, a: V3, b: V3, [w, h]: [number, number], o: BeamOpts = {}) {
  const T = norm(sub(b, a)),
    L = dist(a, b),
    u0 = o.up ?? (Math.abs(T[2]) > 0.9 ? ([0, 1, 0] as V3) : ([0, 0, 1] as V3)),
    U = norm(sub(u0, mul(T, dot(u0, T)))),
    X = cross(U, T),
    e = Math.min(o.edge ?? 0.012, w * 0.3, h * 0.3),
    n = Math.max(1, o.seg ?? (o.wob ? 3 : 1)),
    id = o.id ?? (Math.abs(a[0] * 12.9 + a[1] * 78.2 + b[2] * 37.7 + b[0] * 9.1) * 43.7) % 1,
    g = r.g(o.group),
    pr: V2[] = [
      [-w / 2 + e, -h / 2],
      [w / 2 - e, -h / 2],
      [w / 2, -h / 2 + e],
      [w / 2, h / 2 - e],
      [w / 2 - e, h / 2],
      [-w / 2 + e, h / 2],
      [-w / 2, h / 2 - e],
      [-w / 2, -h / 2 + e],
    ],
    per = [0];
  for (let i = 0; i < 8; i++) per.push(per[i] + Math.hypot(pr[(i + 1) % 8][0] - pr[i][0], pr[(i + 1) % 8][1] - pr[i][1]));
  r.id = id;
  const rows: number[][] = [];
  for (let j = 0; j <= n; j++) {
    const t = j / n,
      q = o.wob ?? 0,
      ox = q * noise3(id * 91 + t * 1.7, 3, 7) * (j && j < n ? 1 : 0.4),
      oy = q * 0.6 * noise3(5, id * 57 + t * 1.7, 9) * (j && j < n ? 1 : 0.3),
      k = 1 + (q ? 0.05 * noise3(id * 13, t * 3, 1) : 0),
      c = add(mix(a, b, t), add(mul(X, ox), mul(U, oy)));
    rows.push(pr.map(([x, y]) => r.v(add(c, add(mul(X, x * k), mul(U, y * k))))));
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < 8; i++) {
      const k = (i + 1) % 8,
        y0 = (j / n) * L,
        y1 = ((j + 1) / n) * L;
      r.f(
        [rows[j][i], rows[j][k], rows[j + 1][k], rows[j + 1][i]],
        [
          [per[i], y0],
          [per[i + 1], y0],
          [per[i + 1], y1],
          [per[i], y1],
        ],
        g,
      );
    }
  r.f(rows[0].slice().reverse(), pr.map((p) => [p[0], p[1]] as V2).reverse(), g);
  r.f(
    rows[n].slice(),
    pr.map((p) => [p[0], p[1]] as V2),
    g,
  );
}
/** várias vigas numa malha só: [de, até, seção] */
export function beams(list: [V3, V3, (number | [number, number])?][], o: BeamOpts = {}): Mesh {
  const r = new Raw();
  list.forEach(([a, b, s = 0.14], i) =>
    beamTo(r, a, b, typeof s === 'number' ? [s, s] : s, { ...o, id: o.id ?? (i * 0.61803 + 0.13) % 1 }),
  );
  return r.mesh();
}

/* ---------- paredes ---------- */
export interface Hole {
  /** centro do vão */ x: number;
  /** pé do vão */ y: number;
  w: number;
  h: number;
  /** flecha do arco em cima, em metros; w/2 = arco pleno */ arch?: number;
}
export interface WallOpts {
  t?: number;
  holes?: Hole[];
  /** altura da empena acima da parede (telhado de duas águas) */ gable?: number;
  /** ponta da empena fora do centro */ apex?: number;
}
/** contorno de um vão, reto ou em arco */
export function opening(h: Hole, grow = 0, floor = 0): V2[] {
  const w = h.w / 2 + grow,
    a = h.arch ?? 0,
    top = h.y + h.h + grow,
    p: V2[] = [
      [h.x - w, h.y - floor],
      [h.x + w, h.y - floor],
    ];
  if (a <= 0) p.push([h.x + w, top], [h.x - w, top]);
  else {
    const f = Math.min(a + grow * 0.3, w),
      R = (w * w + f * f) / (2 * f),
      cy = top - R,
      s = Math.asin(clamp(w / R, -1, 1)),
      n = 10;
    for (let i = 0; i <= n; i++) {
      const q = s - (2 * s * i) / n;
      p.push([h.x + Math.sin(q) * R, cy + Math.cos(q) * R]);
    }
  }
  return p;
}
/** Parede com vãos. Grupos: '*' por fora, 'vao' nas espessuras. */
export function wall(w: number, h: number, o: WallOpts = {}): Mesh {
  const t = o.t ?? 0.24,
    out: V2[] = [
      [-w / 2, 0],
      [w / 2, 0],
      [w / 2, h],
    ];
  if (o.gable) out.push([o.apex ?? 0, h + o.gable]);
  out.push([-w / 2, h]);
  let s = Shape.of(out);
  for (const q of o.holes ?? []) s = s.subtract(opening(q, 0, q.y <= 0.001 ? 0.01 : 0));
  const m = extrudeShape(s, t).move(0, 0, -t / 2);
  return m.regroup((f) => (Math.abs(f.nz) > 0.5 ? '*' : 'vao'));
}

/* ---------- janelas e portas ---------- */
export interface WindowOpts {
  /** vidros na largura e na altura */ panes?: [number, number];
  arch?: number;
  /** largura do caixilho */ frame?: number;
  /** quanto a janela fica para dentro da parede */ inset?: number;
  sill?: boolean;
  /** folhas: 'open' (abertas ao lado), 'closed' ou nada */ shutters?: 'open' | 'closed' | false;
  /** moldura em volta, largura em metros */ trim?: number;
  /** verga de pedra ou madeira por cima */ lintel?: boolean;
  /** vidros em losango */ lead?: boolean;
}
const flat = (m: Mesh, g: string) => m.regroup(() => g);
/**
 * Janela inteira para um vão w × h com o pé em y = 0. Grupos: 'caixilho', 'vidro', 'peitoril', 'folha', 'moldura'.
 * O vidro tem st de 0 a 1 no vão todo: combine com o material 'pane'.
 */
export function windowUnit(w: number, h: number, o: WindowOpts = {}): Mesh {
  const f = o.frame ?? 0.055,
    ins = o.inset ?? 0.1,
    [nx, ny] = o.panes ?? [2, 2],
    hole: Hole = { x: 0, y: 0, w, h, arch: o.arch },
    L: Mesh[] = [],
    dp = 0.06,
    outer = Shape.of(opening(hole)),
    inner = Shape.of(opening({ x: 0, y: f, w: w - 2 * f, h: h - 2 * f, arch: o.arch ? Math.max(0.01, o.arch - f * 0.6) : 0 }));
  L.push(flat(extrudeShape(outer.subtract(inner), dp, { bevel: 0.008, bevelSegments: 1 }).move(0, 0, -ins - dp / 2 + 0.02), 'caixilho'));
  const gz = -ins - 0.035,
    g = extrudeShape(inner.offset(0.01), 0.008)
      .keep((q) => q.nz > 0.5)
      .move(0, 0, gz);
  const st = new Float32Array(g.C.length * 2);
  for (let c = 0; c < g.C.length; c++) {
    st[2 * c] = g.P[3 * g.C[c]] / w + 0.5;
    st[2 * c + 1] = g.P[3 * g.C[c] + 1] / h;
  }
  L.push(flat(g.share({ st }), 'vidro'));
  const bar = o.lead ? 0.012 : 0.026,
    iw = w - 2 * f,
    ih = h - 2 * f,
    cut = (m: Mesh) => (o.arch ? m : m),
    topAt = (x: number) => {
      if (!o.arch) return h - f;
      const a = Math.min(o.arch, w / 2),
        R = (w * w * 0.25 + a * a) / (2 * a);
      return h - R + Math.sqrt(Math.max(0, R * R - x * x)) - f * 0.8;
    };
  if (o.lead) {
    // losangos de chumbo
    const s = Math.max(0.12, iw / Math.max(3, nx * 2)),
      list: [V3, V3, [number, number]][] = [];
    for (let k = -Math.ceil(ih / s); k <= Math.ceil((iw + ih) / s) + 1; k++)
      for (const d of [1, -1]) {
        // reta x = x0 + d·(y - f), recortada no vão
        const x0 = d > 0 ? -iw / 2 + k * s - 0.0 : iw / 2 - k * s;
        let a = f,
          b = h - f;
        const at = (y: number) => x0 + d * (y - f) * 0.62;
        const y1 = f + ((d > 0 ? -iw / 2 : iw / 2) - x0) / (d * 0.62),
          y2 = f + ((d > 0 ? iw / 2 : -iw / 2) - x0) / (d * 0.62);
        a = Math.max(a, Math.min(y1, y2));
        b = Math.min(b, Math.max(y1, y2));
        while (b > a && b > topAt(at(b))) b -= 0.02;
        if (b - a > 0.05)
          list.push([
            [at(a), a, gz + 0.004],
            [at(b), b, gz + 0.004],
            [bar, 0.012],
          ]);
      }
    if (list.length) L.push(flat(beams(list, { edge: 0.002 }), 'caixilho'));
    if (nx > 1) L.push(flat(box(0.04, ih, 0.045, { round: 0.006, roundSeg: 1 }).move(0, h / 2, gz + 0.022), 'caixilho'));
  } else {
    for (let i = 1; i < nx; i++) {
      const x = -iw / 2 + (iw * i) / nx,
        k = i === nx / 2 ? 1.7 : 1,
        t = topAt(x);
      L.push(
        cut(flat(box(bar * k, t - f + 0.01, 0.035 * k, { round: 0.005, roundSeg: 1 }).move(x, (t + f) / 2, gz + 0.016 * k), 'caixilho')),
      );
    }
    for (let j = 1; j < ny; j++) {
      const y = f + (((o.arch ? topAt(iw * 0.48) : h - f) - f) * j) / ny;
      L.push(flat(box(iw + 0.01, bar, 0.034, { round: 0.005, roundSeg: 1 }).move(0, y, gz + 0.015), 'caixilho'));
    }
  }
  const tr = o.trim ?? 0;
  if (tr) {
    const a = Shape.of(opening(hole, tr)).intersect(rect(w * 4, h * 3).move(0, h * 1.5)),
      b = Shape.of(opening(hole, 0, 1));
    L.push(flat(extrudeShape(a.subtract(b), 0.05, { bevel: 0.008, bevelSegments: 1 }).move(0, 0, 0.02), 'moldura'));
  }
  if (o.lintel) L.push(flat(box(w + 0.34, 0.17, 0.1, { round: 0.014, roundSeg: 1 }).move(0, h + 0.085 + tr, 0.02), 'moldura'));
  if (o.sill !== false)
    L.push(flat(box(w + 0.16 + 2 * tr, 0.055, ins + 0.13, { round: 0.012, roundSeg: 1 }).move(0, -0.028, (0.13 - ins) / 2), 'peitoril'));
  if (o.shutters)
    for (const s of [-1, 1]) {
      const q = shutter(w / 2, h);
      L.push(
        flat(
          o.shutters === 'closed' ? q.move((s * w) / 4, 0, 0.012) : q.rotate(0, s * -9, 0).move(s * (w * 0.75 + tr + 0.015), 0, 0.035),
          'folha',
        ),
      );
    }
  return join(L);
}
/** folha de janela em tábuas com travessas */
function shutter(w: number, h: number): Mesh {
  const n = Math.max(2, Math.round(w / 0.12)),
    L: Mesh[] = [];
  for (let i = 0; i < n; i++)
    L.push(
      tag(
        box(w / n - 0.004, h - 0.01, 0.024, { round: 0.005, roundSeg: 1 }).move(-w / 2 + (w * (i + 0.5)) / n, h / 2, 0),
        (i * 0.37 + 0.2) % 1,
      ),
    );
  for (const y of [0.2, 0.8]) L.push(tag(box(w - 0.03, 0.07, 0.018, { round: 0.005, roundSeg: 1 }).move(0, h * y, 0.02), y));
  return join(L);
}
export interface DoorOpts {
  arch?: number;
  /** 'planks' (tábuas e ferragem), 'panel' (almofadada), 'glass' (vidro) */ style?: 'planks' | 'panel' | 'glass';
  /** duas folhas */ double?: boolean;
  frame?: number;
  inset?: number;
  trim?: number;
}
/** Porta para um vão w × h. Grupos: 'folha', 'marco', 'ferragem', 'vidro', 'moldura'. */
export function doorUnit(w: number, h: number, o: DoorOpts = {}): Mesh {
  const f = o.frame ?? 0.07,
    ins = o.inset ?? 0.1,
    st = o.style ?? 'planks',
    L: Mesh[] = [],
    hole: Hole = { x: 0, y: 0, w, h, arch: o.arch },
    inn: Hole = { x: 0, y: 0, w: w - 2 * f, h: h - f, arch: o.arch ? Math.max(0.01, o.arch - f * 0.5) : 0 },
    outer = Shape.of(opening(hole)),
    inner = Shape.of(opening(inn, 0, 0.01));
  L.push(flat(extrudeShape(outer.subtract(inner), 0.12, { bevel: 0.01, bevelSegments: 1 }).move(0, 0, -ins), 'marco'));
  const leaves = o.double ? 2 : 1,
    lw = inn.w / leaves;
  for (let k = 0; k < leaves; k++) {
    const cx = -inn.w / 2 + lw * (k + 0.5),
      s = leaves === 2 ? (k ? 1 : -1) : -1,
      clipTo = Shape.of(opening(inn)),
      z = -ins - 0.02;
    if (st === 'planks') {
      const n = Math.max(3, Math.round(lw / 0.17));
      for (let i = 0; i < n; i++) {
        const x = cx - lw / 2 + (lw * (i + 0.5)) / n,
          p = clipTo.intersect(rect(lw / n - 0.008, h * 2.2).move(x, h));
        if (p.area() > 1e-4)
          L.push(
            tag(flat(extrudeShape(p, 0.045, { bevel: 0.007, bevelSegments: 1 }).move(0, 0, z), 'folha'), (i * 0.37 + k * 0.5 + 0.11) % 1),
          );
      }
      for (const y of [0.16, 0.78]) {
        // dobradiça em tira, com ponta
        const len = lw * 0.82,
          x0 = cx + (s * lw) / 2,
          tip: V2[] = [
            [0, -0.028],
            [len * 0.86, -0.02],
            [len * 0.9, -0.045],
            [len, 0],
            [len * 0.9, 0.045],
            [len * 0.86, 0.02],
            [0, 0.028],
          ];
        L.push(
          flat(
            extrudeShape(Shape.of(s < 0 ? tip : tip.map(([a, b]) => [-a, b] as V2)), 0.012, { bevel: 0.003, bevelSegments: 1 }).move(
              x0,
              h * y,
              z + 0.028,
            ),
            'ferragem',
          ),
        );
        for (const q of [0.12, 0.42, 0.72])
          L.push(
            flat(
              cylinder(0.011, 0.012, { segments: 8 })
                .rotate(90, 0, 0)
                .move(x0 - s * len * q, h * y, z + 0.036),
              'ferragem',
            ),
          );
      }
      // argola
      const hx = cx - s * lw * 0.33;
      L.push(
        flat(
          cylinder(0.035, 0.012, { segments: 14 })
            .rotate(90, 0, 0)
            .move(hx, h * 0.47, z + 0.028),
          'ferragem',
        ),
      );
      L.push(
        flat(
          tube(
            Array.from({ length: 14 }, (_, i) => [Math.sin((i / 14) * TAU) * 0.055, -0.045 + Math.cos((i / 14) * TAU) * 0.055, 0] as V3),
            { radius: 0.007, segments: 6, closed: true },
          ).move(hx, h * 0.47, z + 0.042),
          'ferragem',
        ),
      );
    } else {
      const body = clipTo.intersect(rect(lw - 0.006, h * 2.2).move(cx, h)),
        m = 0.1,
        rows =
          st === 'glass'
            ? [[0.06, 0.96]]
            : [
                [0.05, 0.42],
                [0.47, 0.95],
              ];
      let frame = body;
      for (const [a, b] of rows) {
        const q = body.offset(-m).intersect(rect(lw, (b - a) * h).move(cx, ((a + b) / 2) * h));
        frame = frame.subtract(q);
        if (st === 'glass') {
          const g = extrudeShape(q.offset(0.008), 0.008)
              .keep((e) => e.nz > 0.5)
              .move(0, 0, z),
            uv = new Float32Array(g.C.length * 2);
          for (let c = 0; c < g.C.length; c++) {
            uv[2 * c] = g.P[3 * g.C[c]] / w + 0.5;
            uv[2 * c + 1] = g.P[3 * g.C[c] + 1] / h;
          }
          L.push(flat(g.share({ st: uv }), 'vidro'));
        } else {
          L.push(flat(extrudeShape(q.offset(0.004), 0.02).move(0, 0, z), 'folha'));
          L.push(flat(extrudeShape(q.offset(-0.035), 0.032, { bevel: 0.014, bevelSegments: 1 }).move(0, 0, z + 0.004), 'folha'));
        }
      }
      L.push(flat(extrudeShape(frame, 0.045, { bevel: 0.006, bevelSegments: 1 }).move(0, 0, z), 'folha'));
      const hx = cx - s * (lw / 2 - 0.05);
      if (st === 'glass')
        L.push(
          flat(
            tube(
              [
                [hx, h * 0.36, z + 0.03],
                [hx, h * 0.37, z + 0.07],
                [hx, h * 0.58, z + 0.07],
                [hx, h * 0.59, z + 0.03],
              ],
              { radius: 0.012, segments: 8 },
            ),
            'ferragem',
          ),
        );
      else {
        L.push(flat(box(0.05, 0.2, 0.01, { round: 0.004, roundSeg: 1 }).move(hx, h * 0.46, z + 0.026), 'ferragem'));
        L.push(
          flat(
            lathe(
              [
                [0.001, 0],
                [0.026, 0.004],
                [0.03, 0.016],
                [0.02, 0.03],
                [0.011, 0.036],
                [0.011, 0.06],
              ],
              { segments: 14 },
            )
              .rotate(-90, 0, 0)
              .move(hx, h * 0.47, z + 0.088),
            'ferragem',
          ),
        );
      }
    }
  }
  if (o.trim) {
    const a = Shape.of(opening(hole, o.trim)),
      b = Shape.of(opening(hole, 0, 1));
    L.push(
      flat(
        extrudeShape(a.subtract(b).intersect(rect(w * 4, h * 4).move(0, h * 2)), 0.06, { bevel: 0.01, bevelSegments: 1 }).move(0, 0, 0.02),
        'moldura',
      ),
    );
  }
  return join(L);
}

/* ---------- enxaimel ---------- */
export interface FrameOpts {
  holes?: Hole[];
  /** largura das peças */ size?: number;
  /** quanto saem da parede */ out?: number;
  /** vão máximo entre montantes */ gap?: number;
  /** escoras inclinadas 0..1 */ brace?: number;
  /** travessa no meio */ rail?: boolean;
  gable?: number;
  seed?: number;
}
/** Estrutura de madeira aparente sobre uma parede w × h, desviando dos vãos. */
export function timberFrame(w: number, h: number, o: FrameOpts = {}): Mesh {
  const r = new Raw(),
    s = o.size ?? 0.17,
    out = o.out ?? 0.035,
    t = 0.12,
    z = out - t / 2,
    R = new Rng((o.seed ?? 1) * 311 + 5),
    H = o.holes ?? [],
    put = (a: V2, b: V2, k = s, dz = 0) =>
      beamTo(r, [a[0], a[1], z + dz], [b[0], b[1], z + dz], [k, t], { up: [0, 0, 1], id: R.next(), wob: 0.02, seg: 2, edge: 0.014 });
  put([-w / 2, s / 2], [w / 2, s / 2], s * 1.1, 0.012);
  put([-w / 2, h - s / 2], [w / 2, h - s / 2], s * 1.1, 0.012);
  // montantes: cantos, lados dos vãos e o que faltar para não passar do vão máximo
  let xs = [-w / 2 + s / 2, w / 2 - s / 2];
  for (const q of H) xs.push(q.x - q.w / 2 - s / 2, q.x + q.w / 2 + s / 2);
  xs = xs.filter((x) => Math.abs(x) <= w / 2 - s / 2 + 1e-6).sort((a, b) => a - b);
  xs = xs.filter((x, i) => !i || x - xs[i - 1] > s * 0.9);
  const all: number[] = [];
  const holed = (a: number, b: number) => H.find((q) => q.x > a && q.x < b);
  xs.forEach((x, i) => {
    all.push(x);
    const n = xs[i + 1];
    if (n === undefined || holed(x, n)) return;
    const k = Math.floor((n - x) / (o.gap ?? 1.15));
    for (let j = 1; j <= k; j++) all.push(x + ((n - x) * j) / (k + 1));
  });
  all.forEach((x) => put([x, s], [x, h - s]));
  all.forEach((x, i) => {
    const n = all[i + 1];
    if (n === undefined) return;
    const q = holed(x, n),
      a = x + s / 2,
      b = n - s / 2;
    if (q) {
      if (q.y > s * 1.4) {
        put([a, q.y - s * 0.4], [b, q.y - s * 0.4], s * 0.8);
        // cruz ou escora embaixo da janela
        if (q.y > 0.6 && (o.brace ?? 0.6) > 0) {
          put([a, s], [b, q.y - s * 0.8], s * 0.62, -0.006);
          put([a, q.y - s * 0.8], [b, s], s * 0.62, -0.012);
        }
      }
      if (h - (q.y + q.h) > s * 1.5) put([a, q.y + q.h + s * 0.4], [b, q.y + q.h + s * 0.4], s * 0.8);
      return;
    }
    const end = i === 0 || i === all.length - 2;
    if (b - a < 0.3) return;
    if (R.chance((o.brace ?? 0.6) * (end ? 1.5 : 0.35))) {
      const up = i === 0 ? true : i === all.length - 2 ? false : R.chance(0.5);
      put([up ? a : b, s], [up ? b : a, h - s], s * 0.78, -0.008);
    } else if (o.rail !== false) put([a, h * 0.52], [b, h * 0.52], s * 0.75, -0.005);
  });
  if (o.gable) {
    const g = o.gable,
      e = (x: number) => h + g * (1 - Math.abs(x) / (w / 2)),
      m = Math.max(1, Math.round(w / 2 / 1.1));
    for (let i = -m + 1; i < m; i++) {
      const x = (i / m) * (w / 2);
      if (e(x) - h > 0.35 && !H.some((q) => q.y > h && Math.abs(q.x - x) < q.w / 2 + s / 2)) put([x, h], [x, e(x) - 0.05]);
    }
    const y = h + g * 0.45,
      x1 = (w / 2) * 0.53,
      hit = H.find((q) => q.y > h && y > q.y - 0.05 && y < q.y + q.h + 0.05);
    if (hit) {
      put([-x1, y], [hit.x - hit.w / 2, y], s * 0.8);
      put([hit.x + hit.w / 2, y], [x1, y], s * 0.8);
      put([hit.x - hit.w / 2 - s / 2, h], [hit.x - hit.w / 2 - s / 2, Math.min(hit.y + hit.h + 0.1, e(hit.x - hit.w / 2 - s / 2))]);
      put([hit.x + hit.w / 2 + s / 2, h], [hit.x + hit.w / 2 + s / 2, Math.min(hit.y + hit.h + 0.1, e(hit.x + hit.w / 2 + s / 2))]);
      put([hit.x - hit.w / 2 - s, hit.y - s * 0.4], [hit.x + hit.w / 2 + s, hit.y - s * 0.4], s * 0.8);
      put([hit.x - hit.w / 2 - s, hit.y + hit.h + s * 0.4], [hit.x + hit.w / 2 + s, hit.y + hit.h + s * 0.4], s * 0.8);
    } else put([-x1, y], [x1, y], s * 0.8);
  }
  return r.mesh();
}

/* ---------- telhados ---------- */
export type TileKind = 'shingle' | 'slate' | 'clay' | 'thatch';
export interface TileOpts {
  kind?: TileKind;
  /** largura de uma telha */ w?: number;
  /** parte que aparece de cada fiada */ e?: number;
  /** espessura */ t?: number;
  seed?: number;
  /** desalinho 0..1 */ jitter?: number;
  /** limites em x de cada altura da água: recorta espigões e rincões */ span?: (y: number) => [number, number] | null;
}
/**
 * Campo de telhas numa água: x ao longo do beiral (centrado), y subindo do beiral à cumeeira, +Z para fora.
 * st: x na telha, y do pé para cima; attr id: sorteio por telha.
 */
export function tileField(W: number, L: number, o: TileOpts = {}): Mesh {
  const kind = o.kind ?? 'shingle',
    R = new Rng((o.seed ?? 1) * 977 + 11),
    j = o.jitter ?? 0.6,
    span = o.span ?? (() => [-W / 2, W / 2] as [number, number]),
    r = new Raw();
  if (kind === 'clay') {
    const w = o.w ?? 0.24,
      e = (o.e ?? 0.34) * 1,
      rows = Math.max(1, Math.round(L / e)),
      len = L / rows,
      n = 6,
      t = o.t ?? 0.018;
    // capa em meia-cana cônica por cima, canal por baixo
    for (let q = 0; q < rows; q++) {
      const y0 = q * len,
        sp = span(y0 + len * 0.5);
      if (!sp) continue;
      const c = Math.max(1, Math.round((sp[1] - sp[0]) / w)),
        W1 = (sp[1] - sp[0]) / c;
      for (let i = 0; i <= c; i++)
        for (const cap of [1, 0]) {
          if (!cap && i === c) continue;
          const x = sp[0] + W1 * (i + (cap ? 0 : 0.5)),
            id = R.next(),
            dy = j * R.range(-0.02, 0.02),
            tw = j * R.range(-0.03, 0.03),
            r0 = W1 * (cap ? 0.36 : 0.34),
            y1 = y0 + len * 1.12 + dy,
            row = (y: number, rr: number, z: number) => {
              const b: number[] = [];
              for (let k = 0; k <= n; k++) {
                const a = (k / n) * Math.PI,
                  u = -Math.cos(a) * rr,
                  v = Math.sin(a) * rr * 0.82 * (cap ? 1 : -0.55);
                b.push(r.v([x + u + tw * (y - y0), y, z + v]));
              }
              return b;
            };
          r.id = id;
          const zb = cap ? 0.052 : 0.05,
            zt = cap ? 0.02 : 0.018,
            A = row(y0 + dy - 0.02, r0 * 1.06, zb),
            B = row(y1, r0 * 0.9, zt);
          for (let k = 0; k < n; k++) {
            const u0 = (k / n) * r0 * 3,
              u1 = ((k + 1) / n) * r0 * 3;
            if (cap)
              r.f(
                [A[k + 1], A[k], B[k], B[k + 1]].reverse(),
                [
                  [u1, 0],
                  [u0, 0],
                  [u0, len],
                  [u1, len],
                ].reverse() as V2[],
              );
            else
              r.f(
                [A[k], A[k + 1], B[k + 1], B[k]],
                [
                  [u0, 0],
                  [u1, 0],
                  [u1, len],
                  [u0, len],
                ],
              );
          }
          if (cap) {
            // boca da telha com espessura
            const C = A.map((_, k) => {
              const a = (k / n) * Math.PI;
              return r.v([x - Math.cos(a) * (r0 * 1.06 - t), y0 + dy - 0.02, zb + Math.sin(a) * (r0 * 1.06 - t) * 0.82]);
            });
            for (let k = 0; k < n; k++)
              r.f(
                [A[k], A[k + 1], C[k + 1], C[k]].reverse(),
                [
                  [0, 0],
                  [0.05, 0],
                  [0.05, 0.02],
                  [0, 0.02],
                ].reverse() as V2[],
              );
          }
        }
    }
    return r.mesh(50);
  }
  if (kind === 'thatch') {
    // palha: camadas grossas com barra desfiada
    const rows = Math.max(3, Math.round(L / (o.e ?? 0.75))),
      len = L / rows,
      nx = Math.max(8, Math.round(W / 0.16)),
      t = o.t ?? 0.16;
    for (let q = 0; q < rows; q++) {
      const y0 = q * len,
        sp = span(y0 + len * 0.3);
      if (!sp) continue;
      r.id = R.next();
      const line = (y: number, z: number, wob: number) =>
          Array.from({ length: nx + 1 }, (_, i) => {
            const x = lerp(sp[0], sp[1], i / nx),
              k = noise3(x * 5.1 + q * 7, 2, 1) + 0.6 * noise3(x * 13, 5, q);
            return r.v([x, y + wob * k * 0.06, z + wob * 0.012 * noise3(x * 9, q, 8)]);
          }),
        rowsV = [
          line(y0 - (q ? 0.1 : 0.06), q ? 0.03 : 0, 1),
          line(y0 - (q ? 0.1 : 0.06), t * (q ? 0.62 : 1), 1),
          line(y0 + 0.07, t * 1.08, 0.4),
          line(y0 + len * 0.55, t * 0.92, 0.2),
          line(y0 + len * 1.04, t * 0.62, 0),
        ];
      let s = 0;
      for (let a = 0; a < rowsV.length - 1; a++) {
        const d = [t, 0.14, len * 0.5, len * 0.5][a];
        for (let i = 0; i < nx; i++) {
          const x0 = (i / nx) * W,
            x1 = ((i + 1) / nx) * W;
          r.f(
            [rowsV[a][i], rowsV[a][i + 1], rowsV[a + 1][i + 1], rowsV[a + 1][i]],
            [
              [x0, s],
              [x1, s],
              [x1, s + d],
              [x0, s + d],
            ],
          );
        }
        s += d;
      }
    }
    return r.mesh(70);
  }
  const w = o.w ?? (kind === 'slate' ? 0.24 : 0.2),
    e = o.e ?? (kind === 'slate' ? 0.2 : 0.24),
    t = o.t ?? (kind === 'slate' ? 0.014 : 0.026),
    rows = Math.max(1, Math.round(L / e)),
    len = L / rows;
  for (let q = 0; q < rows; q++) {
    const y0 = q * len,
      sp = span(y0 + len * 0.6);
    if (!sp) continue;
    let x = sp[0] - R.range(0, 0.5) * w * 0.4;
    while (x < sp[1] - 0.03) {
      const ww = w * (kind === 'slate' ? R.range(0.96, 1.04) : R.range(0.7, 1.25)),
        a = Math.max(x, sp[0]) + 0.004,
        b = Math.min(x + ww, sp[1]) - 0.004;
      x += ww;
      if (b - a < 0.035) continue;
      r.id = R.next();
      const dy = j * R.range(-0.035, 0.035) * (kind === 'slate' ? 0.4 : 1),
        up = j * Math.pow(R.next(), 3) * 0.03,
        rot = j * R.range(-0.02, 0.02),
        y = y0 - e * 0.18 + dy,
        y1 = y0 + len * 1.55,
        k = Math.min(0.03, (b - a) * 0.22),
        c = (a + b) / 2,
        // pé com cantos gastos; levanta um pouco da fiada de baixo
        O: V2[] = [
          [a, y1],
          [a, y + k],
          [a + k, y + R.range(0, 0.008) * j],
          [b - k, y + R.range(0, 0.008) * j],
          [b, y + k * R.range(0.5, 1.4)],
          [b, y1],
        ],
        z = (py: number) => lerp(t * 2.15 + up, t * 0.05, clamp((py - y) / (y1 - y), 0, 1)),
        F = O.map(([px, py]) => r.v([px + rot * (py - y1), py, z(py) + t])),
        B = O.map(([px, py]) => r.v([px + rot * (py - y1), py, z(py)]));
      r.f(
        F,
        O.map(([px, py]) => [px - c, py - y] as V2),
      );
      for (let i = 0; i < 5; i++)
        r.f(
          [F[i + 1], F[i], B[i], B[i + 1]],
          [
            [0, 0],
            [0.1, 0],
            [0.1, t],
            [0, t],
          ],
        );
      void F;
      r.f(B.slice().reverse(), O.map(([px, py]) => [px - c, py - y] as V2).reverse());
    }
  }
  return r.mesh(30);
}
export interface RoofOpts extends TileOpts {
  /** inclinação em graus */ pitch?: number;
  /** beiral na frente e atrás */ over?: number;
  /** beiral nas empenas */ side?: number;
  /** 'gable' (duas águas), 'hip' (quatro águas), 'shed' (uma água, sobe para trás) */ shape?: 'gable' | 'hip' | 'shed';
  /** barriga da cumeeira, em metros */ sag?: number;
  /** pontas dos caibros aparecendo */ rafters?: boolean;
}
export interface Roof {
  /** telhas */ tiles: Mesh;
  /** cumeeira e espigões */ ridge: Mesh | null;
  /** forro, caibros e tábuas de beira */ wood: Mesh;
  /** altura da cumeeira acima do topo da parede */ rise: number;
}
/** Telhado sobre uma planta w × d, com o topo da parede em y = 0 e a cumeeira ao longo de X. */
export function roof(w: number, d: number, o: RoofOpts = {}): Roof {
  const shape = o.shape ?? 'gable',
    p = (o.pitch ?? 42) * DEG,
    ov = o.over ?? 0.42,
    sd = shape === 'hip' ? ov : (o.side ?? 0.35),
    sp = Math.sin(p),
    cp = Math.cos(p),
    run = shape === 'shed' ? d + 2 * ov : d / 2 + ov,
    L = run / cp,
    W = w + 2 * sd,
    rise = shape === 'shed' ? d * Math.tan(p) : (d / 2) * Math.tan(p),
    y0 = -ov * Math.tan(p),
    kind = o.kind ?? 'shingle',
    th = 0.05,
    S: Mesh[] = [],
    B: Mesh[] = [],
    K: Mesh[] = [],
    // água: origem no beiral, X ao longo, Y subindo, Z para fora
    slope = (m: Mesh, turn: number, off: number): Mesh =>
      m.transform(fromFrame([1, 0, 0], [0, sp, -cp], [0, cp, sp], [0, y0, off])).rotate(0, turn, 0),
    seed = o.seed ?? 1;
  const deck = (ww: number, l: number, cut?: V2[]) =>
    extrudeShape(cut ? Shape.of(cut) : rect(ww, l).move(0, l / 2), th).move(0, 0, -th / 2 + 0.004);
  const lift = kind === 'thatch' ? 0 : 0.004;
  if (shape === 'hip') {
    const hipRun = run, // mesma inclinação nas quatro águas
      half = W / 2,
      ridgeHalf = Math.max(0, half - hipRun),
      main = (y: number): [number, number] | null => {
        const x = half - Math.min(1, y / L) * (half - ridgeHalf);
        return x > 0.05 ? [-x, x] : null;
      },
      hw = d / 2 + ov,
      endL = Math.min(half, hipRun) / cp,
      end = (y: number): [number, number] | null => {
        const x = hw * (1 - Math.min(1, y / endL));
        return x > 0.05 ? [-x, x] : null;
      };
    for (const t of [0, 180]) {
      S.push(slope(tileField(W, L, { ...o, span: main, seed: seed + t }).move(0, 0, lift), t, run));
      B.push(
        slope(
          deck(W, L, [
            [-half, 0],
            [half, 0],
            [ridgeHalf, L],
            [-ridgeHalf - 1e-3, L],
          ]),
          t,
          run,
        ),
      );
    }
    for (const t of [90, 270]) {
      S.push(slope(tileField(2 * hw, endL, { ...o, span: end, seed: seed + t }).move(0, 0, lift), t, half));
      B.push(
        slope(
          deck(2 * hw, endL, [
            [-hw, 0],
            [hw, 0],
            [0, endL],
          ]),
          t,
          half,
        ),
      );
    }
    const yr = y0 + L * sp;
    if (ridgeHalf > 0.05) K.push(ridgeRow([-ridgeHalf, yr, 0], [ridgeHalf, yr, 0], kind, seed));
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        K.push(
          ridgeRow(
            [sx * half, y0, sz * hw],
            [sx * ridgeHalf, y0 + Math.min(L, endL) * sp, sz * Math.max(0, hw - Math.min(half, hipRun))],
            kind,
            seed + sx + 2 * sz,
          ),
        );
  } else {
    const sides = shape === 'shed' ? [0] : [0, 180];
    for (const t of sides) {
      const off = shape === 'shed' ? d / 2 + ov : run;
      S.push(slope(tileField(W, L, { ...o, seed: seed + t }).move(0, 0, lift), t, off));
      B.push(slope(deck(W - 0.04, L - 0.02), t, off));
      // tábuas de beira nas empenas
      const r = new Raw();
      for (const x of [-1, 1])
        beamTo(r, [(x * (W - 0.05)) / 2, 0.01, -0.1], [(x * (W - 0.05)) / 2, L - (shape === 'shed' ? 0 : 0.02), -0.1], [0.05, 0.2], {
          up: [0, 0, 1],
          id: (x + 2) * 0.31,
          edge: 0.01,
        });
      beamTo(r, [-W / 2 + 0.05, 0.03, -0.05], [W / 2 - 0.05, 0.03, -0.05], [0.045, 0.12], { up: [0, 0, 1], id: 0.4, edge: 0.01 });
      if (o.rafters !== false) {
        const n = Math.max(2, Math.round(w / 0.75));
        for (let i = 0; i <= n; i++) {
          const x = -w / 2 + (w * i) / n;
          beamTo(r, [x, 0.06, -0.12], [x, Math.min(L, (ov + 0.12) / cp), -0.12], [0.09, 0.13], {
            up: [0, 0, 1],
            id: (i * 0.618) % 1,
            edge: 0.012,
          });
        }
      }
      B.push(slope(r.mesh(), t, off));
    }
    if (shape === 'gable') K.push(ridgeRow([-W / 2, y0 + L * sp, 0], [W / 2, y0 + L * sp, 0], kind, seed));
  }
  const sag = o.sag ?? 0,
    bend = (m: Mesh) => {
      if (!sag) return m;
      const P = m.P.slice();
      for (let i = 0; i < P.length; i += 3) {
        const t = clamp((P[i + 1] - y0) / (rise - y0), 0, 1.1),
          x = P[i] / (W / 2);
        P[i + 1] -= sag * (1 - x * x) * t;
      }
      return m.share({ P });
    };
  // comprimento extra na malha para a barriga aparecer curva
  return {
    tiles: bend(join(S)),
    ridge: K.length ? bend(join(K)) : null,
    wood: bend(sag ? cutX(join(B), W, 8) : join(B)),
    rise: rise,
  };
}
/** divide em x para poder curvar peças compridas */
function cutX(m: Mesh, W: number, n: number): Mesh {
  let q = m;
  for (let i = 1; i < n; i++) q = cut(q, { normal: [1, 0, 0], offset: -W / 2 + (W * i) / n, cap: false });
  return q;
}
/** fileira de peças de cumeeira, uma por cima da outra */
export function ridgeRow(a: V3, b: V3, kind: TileKind = 'shingle', seed = 1): Mesh {
  const L = dist(a, b),
    r = new Raw(),
    R = new Rng(seed * 37 + 3),
    T = norm(sub(b, a)),
    X = norm(cross([0, 1, 0], T)),
    U = cross(T, X),
    clay = kind === 'clay',
    thatch = kind === 'thatch',
    e = clay ? 0.3 : thatch ? L / Math.max(1, Math.round(L / 1.1)) : 0.26,
    n = Math.max(1, Math.round(L / e)),
    k = clay ? 7 : thatch ? 6 : 2,
    w = clay ? 0.13 : thatch ? 0.36 : 0.15,
    th = clay ? 0.02 : thatch ? 0.09 : 0.026;
  for (let i = 0; i < n; i++) {
    r.id = R.next();
    const y0 = (i / n) * L - 0.02,
      y1 = ((i + 1) / n) * L + 0.04,
      row = (y: number, z: number, s: number) =>
        Array.from({ length: k + 1 }, (_, q) => {
          const t = q / k,
            p: V2 =
              clay || thatch
                ? [-Math.cos(t * Math.PI) * w * s, Math.sin(t * Math.PI) * w * 0.8 * s - w * 0.32]
                : [(t - 0.5) * 2 * w * s, -Math.abs(t - 0.5) * 2 * w * 0.92];
          return r.v(add(mad(a, T, clamp(y, -0.03, L + 0.03)), add(mul(X, p[0]), mul(U, p[1] + z + R.range(0, 0.004)))));
        }),
      A = row(y0, th * 1.5, 1),
      B = row(y1, th * 0.5, 0.96),
      A2 = row(y0, th * 0.4, 1);
    for (let q = 0; q < k; q++) {
      const u0 = (q / k) * w * 2.4,
        u1 = ((q + 1) / k) * w * 2.4;
      r.f(
        [A[q + 1], A[q], B[q], B[q + 1]].reverse(),
        [
          [u1, 0],
          [u0, 0],
          [u0, e],
          [u1, e],
        ].reverse() as V2[],
      );
      r.f(
        [A[q], A[q + 1], A2[q + 1], A2[q]].reverse(),
        [
          [u0, 0],
          [u1, 0],
          [u1, th],
          [u0, th],
        ].reverse() as V2[],
      );
    }
  }
  return r.mesh(clay || thatch ? 60 : 30);
}

/* ---------- alvenaria ---------- */
/** Pedras de canto intercaladas numa quina vertical; +X e +Z são os lados de fora. */
export function quoins(h: number, o: { size?: number; long?: number; seed?: number; out?: number } = {}): Mesh {
  const s = o.size ?? 0.3,
    n = Math.max(1, Math.round(h / s)),
    e = h / n,
    R = new Rng((o.seed ?? 1) * 71),
    L: Mesh[] = [],
    q = o.out ?? 0.03;
  for (let i = 0; i < n; i++) {
    const a = (o.long ?? 0.42) * R.range(0.9, 1.1),
      b = a * 0.62,
      [x, z] = i % 2 ? [a, b] : [b, a];
    L.push(tag(box(x, e - 0.012, z, { round: 0.018, roundSeg: 1 }).move(q - x / 2, e * (i + 0.5), q - z / 2), R.next()));
  }
  return join(L);
}
/** Escada reta: sobe para −Z, com o último degrau encostado em z = 0. */
export function stairs(w: number, h: number, o: { rise?: number; run?: number; nose?: number; wall?: number } = {}): Mesh {
  const n = Math.max(1, Math.round(h / (o.rise ?? 0.17))),
    r = h / n,
    g = o.run ?? 0.29,
    L: Mesh[] = [];
  for (let i = 0; i < n; i++)
    L.push(
      tag(
        box(w, r * (i + 1) - 0.002 * i, g + (o.nose ?? 0.02), { round: 0.014, roundSeg: 1 }).move(0, (r * (i + 1)) / 2, (n - i - 0.5) * g),
        (i * 0.37) % 1,
      ),
    );
  if (o.wall)
    for (const s of [-1, 1])
      L.push(
        tag(
          extrudeShape(
            Shape.of([
              [0, 0],
              [n * g + 0.12, 0],
              [n * g + 0.12, r + 0.12],
              [0, h + 0.12],
            ] as V2[]),
            o.wall,
            { bevel: 0.014, bevelSegments: 1 },
          )
            .rotate(0, -90, 0)
            .move(s * (w / 2 + o.wall / 2), 0, 0),
          0.5 + 0.2 * s,
        ),
      );
  return join(L);
}

/* ---------- cercas, guarda-corpos e pontes ---------- */
export interface FenceOpts {
  kind?: 'rail' | 'picket' | 'iron' | 'stone' | 'rope';
  h?: number;
  /** distância entre mourões */ gap?: number;
  seed?: number;
}
/** Cerca seguindo os pontos (com a altura do chão em cada um). Madeira e ferro acompanham o material da peça. */
export function fence(path: V3[], o: FenceOpts = {}): Mesh {
  const kind = o.kind ?? 'rail',
    h = o.h ?? (kind === 'stone' ? 0.8 : kind === 'picket' ? 0.95 : 1.1),
    gap = o.gap ?? (kind === 'iron' ? 2 : kind === 'picket' ? 1.8 : 1.9),
    R = new Rng((o.seed ?? 1) * 131 + 7),
    P: V3[] = [path[0]];
  // pontos igualmente espaçados
  for (let i = 1; i < path.length; i++) {
    const l = dist(path[i], path[i - 1]),
      n = Math.max(1, Math.round(l / gap));
    for (let k = 1; k <= n; k++) P.push(mix(path[i - 1], path[i], k / n));
  }
  const r = new Raw(),
    up: V3 = [0, 1, 0],
    M: Mesh[] = [];
  P.forEach((p, i) => {
    const n = P[i + 1],
      side = norm(cross(up, norm(sub(n ?? p, n ? p : (P[i - 1] ?? [p[0] + 1, p[1], p[2]]))))),
      lean: V3 = kind === 'iron' ? [0, 0, 0] : [R.range(-0.03, 0.03), 0, R.range(-0.03, 0.03)],
      sz = kind === 'iron' ? 0.05 : kind === 'picket' ? 0.09 : 0.13;
    if (kind !== 'stone') {
      beamTo(r, add(p, [0, -0.12, 0]), add(add(p, [0, h * (kind === 'rail' ? R.range(1, 1.08) : 1.06), 0]), mul(lean, h)), [sz, sz], {
        up: side,
        id: R.next(),
        edge: 0.014,
        wob: kind === 'iron' ? 0 : 0.012,
      });
      if (kind === 'iron')
        M.push(
          lathe(
            [
              [0.001, 0.11],
              [0.03, 0.08],
              [0.018, 0.04],
              [0.035, 0.02],
              [0.035, 0],
            ],
            { segments: 10 },
          ).move(p[0], p[1] + h * 1.06, p[2]),
        );
    }
    if (!n) return;
    const L = dist(p, n),
      d = norm(sub(n, p));
    if (kind === 'rail')
      for (const [k, s] of [
        [0.42, 0.95],
        [0.82, 1],
      ] as const) {
        const w = R.range(-0.035, 0.035);
        beamTo(
          r,
          add(mad(p, d, -0.12), add([0, h * k + w, 0], mul(side, 0.075))),
          add(mad(n, d, 0.12), add([0, h * k - w, 0], mul(side, 0.075))),
          [0.12 * s, 0.045],
          { up: side, id: R.next(), wob: 0.025, seg: 3, edge: 0.012 },
        );
      }
    else if (kind === 'picket') {
      for (const k of [0.26, 0.74])
        beamTo(r, add(p, [0, h * k, 0]), add(n, [0, h * k, 0]), [0.08, 0.035], { up: side, id: R.next(), edge: 0.008 });
      const m = Math.max(2, Math.round(L / 0.14));
      for (let q = 0; q < m; q++) {
        const c = add(mad(p, d, (L * (q + 0.5)) / m), mul(side, 0.032)),
          y = h * R.range(0.95, 1.02);
        // ripa com ponta
        r.id = R.next();
        const w = 0.042,
          t = 0.011,
          O: V2[] = [
            [-w, 0.06],
            [w, 0.06],
            [w, y - 0.07],
            [0, y],
            [-w, y - 0.07],
          ],
          F = O.map(([a, b]) => r.v(add(c, add(mul(d, a), add([0, b, 0], mul(side, t)))))),
          B = O.map(([a, b]) => r.v(add(c, add(mul(d, a), add([0, b, 0], mul(side, -t))))));
        const flip = dot(cross(d, up), side) < 0,
          face = (ix: number[], st: V2[]) => (flip ? r.f(ix.slice().reverse(), st.slice().reverse()) : r.f(ix, st));
        face(F, O);
        face(B.slice().reverse(), O.slice().reverse());
        for (let e = 0; e < 5; e++)
          face(
            [F[(e + 1) % 5], F[e], B[e], B[(e + 1) % 5]],
            [
              [0, 0],
              [0.02, 0],
              [0.02, 0.1],
              [0, 0.1],
            ],
          );
      }
    } else if (kind === 'iron') {
      for (const k of [0.1, 0.9])
        beamTo(r, add(p, [0, h * k, 0]), add(n, [0, h * k, 0]), [0.04, 0.016], { up: side, id: 0.5, edge: 0.003 });
      const m = Math.max(2, Math.round(L / 0.13));
      for (let q = 1; q < m; q++) {
        const c = mad(p, d, (L * q) / m);
        beamTo(r, add(c, [0, 0.04, 0]), add(c, [0, h * 0.98, 0]), [0.018, 0.018], { up: side, id: 0.5, edge: 0.004 });
        M.push(
          lathe(
            [
              [0.001, 0.09],
              [0.016, 0.035],
              [0.009, 0],
            ],
            { segments: 6 },
          ).move(c[0], c[1] + h * 0.98, c[2]),
        );
      }
    } else if (kind === 'rope') {
      const sag = L * 0.09;
      for (const k of [0.55, 0.95])
        M.push(
          tube(
            Array.from({ length: 9 }, (_, q) => {
              const t = q / 8;
              return add(mix(p, n, t), [0, h * k - sag * 4 * t * (1 - t), 0]);
            }),
            { radius: 0.016, segments: 6 },
          ),
        );
    } else {
      // muro de pedra seca: fiadas irregulares
      const rows = Math.max(2, Math.round(h / 0.19));
      for (let q = 0; q < rows; q++) {
        let x = q % 2 ? -0.05 : -0.16;
        while (x < L) {
          const w = R.range(0.22, 0.42),
            c = add(mad(p, d, x + w / 2), [0, (h * (q + 0.5)) / rows - 0.03, 0]),
            m = box(w - 0.012, h / rows - 0.006, 0.34 - 0.012 * q + R.range(-0.03, 0.03), { round: 0.035, roundSeg: 1 }),
            z = side;
          M.push(
            tag(
              m.transform(fromFrame(mul(d, dot(cross(up, z), d) < 0 ? -1 : 1), up, z, add(c, mul(side, R.range(-0.015, 0.015))))),
              R.next(),
            ),
          );
          x += w;
        }
      }
    }
  });
  const b = r.S.length > 1 ? [r.mesh()] : [];
  return join([...b, ...M]);
}
/** Arco de blocos (aduelas) em pé no plano XY. */
export function voussoirs(w: number, rise: number, o: { t?: number; depth?: number; n?: number; seed?: number } = {}): Mesh {
  const a = w / 2,
    f = Math.min(rise, a),
    r0 = (a * a + f * f) / (2 * f),
    s = Math.asin(clamp(a / r0, -1, 1)),
    t = o.t ?? 0.35,
    n = o.n ?? Math.max(5, Math.round((2 * s * r0) / 0.38) | 1),
    cy = f - r0,
    R = new Rng((o.seed ?? 1) * 19),
    L: Mesh[] = [];
  for (let i = 0; i < n; i++) {
    const a0 = -s + (2 * s * i) / n + 0.006,
      a1 = -s + (2 * s * (i + 1)) / n - 0.006,
      k = i === (n - 1) / 2 ? 1.16 : 1,
      p = (q: number, r: number): V2 => [Math.sin(q) * r, cy + Math.cos(q) * r];
    L.push(
      tag(
        extrudeShape(Shape.of([p(a0, r0), p(a0, r0 + t * k), p(a1, r0 + t * k), p(a1, r0)]), (o.depth ?? 0.4) * R.range(0.98, 1.03), {
          bevel: 0.015,
          bevelSegments: 1,
        }),
        R.next(),
      ),
    );
  }
  return join(L);
}
export interface BridgeOpts {
  width?: number;
  /** flecha do tabuleiro */ rise?: number;
  kind?: 'stone' | 'wood';
  seed?: number;
}
/** Ponte de L metros ao longo de X, com as cabeceiras em y = 0. Grupos (pedra): '*', 'piso', 'arco', 'guarda'. */
export function bridge(L: number, o: BridgeOpts = {}): Mesh {
  const w = o.width ?? 2.6,
    f = o.rise ?? L * 0.1,
    deck = (x: number) => f * (1 - Math.pow((2 * x) / L, 2)),
    n = 24;
  if (o.kind === 'wood') {
    const R = new Rng((o.seed ?? 1) * 53),
      B: [V3, V3, [number, number]][] = [],
      m = Math.round(L / 0.2);
    for (let i = 0; i < m; i++) {
      const x = -L / 2 + (L * (i + 0.5)) / m,
        q = R.range(-0.05, 0.05);
      B.push([
        [x, deck(x) + 0.03, -w / 2 - 0.06 + q],
        [x, deck(x) + 0.03 + R.range(-0.008, 0.008), w / 2 + 0.06 + q],
        [L / m - 0.016, 0.05],
      ]);
    }
    const parts = [flat(beams(B, { up: [0, 1, 0], wob: 0.008, edge: 0.008 }), 'piso')];
    const r = new Raw(),
      s = 8;
    for (const z of [-1, 1]) {
      for (let i = 0; i < s; i++) {
        const a = -L / 2 + (L * i) / s,
          b = -L / 2 + (L * (i + 1)) / s;
        beamTo(r, [a, deck(a) - 0.12, (z * w * 0.8) / 2], [b, deck(b) - 0.12, (z * w * 0.8) / 2], [0.16, 0.22], { up: [0, 1, 0], id: 0.3 });
        for (const h of [0.5, 0.95])
          beamTo(r, [a, deck(a) + h, (z * w) / 2], [b, deck(b) + h, (z * w) / 2], [0.07, 0.09], { up: [0, 1, 0], id: R.next(), wob: 0.01 });
      }
      for (let i = 0; i <= s / 2; i++) {
        const x = -L / 2 + (2 * L * i) / s;
        beamTo(r, [x, deck(x) - 0.3, (z * w) / 2], [x, deck(x) + 1.08, (z * w) / 2], [0.12, 0.12], {
          up: [0, 0, 1],
          id: R.next(),
          wob: 0.01,
          edge: 0.014,
        });
      }
    }
    return join([...parts, r.mesh()]);
  }
  const span = L * 0.62,
    ar = Math.min(span / 2, Math.max(f + 0.7, span * 0.34)),
    foot = -(ar + 0.55 - f),
    top: V2[] = [],
    t = 0.24;
  for (let i = 0; i <= n; i++) {
    const x = L / 2 - (L * i) / n;
    top.push([x, deck(x)]);
  }
  const arch = opening({ x: 0, y: foot, w: span, h: ar, arch: ar }, 0, 0.5),
    body = Shape.of([[-L / 2, foot], [L / 2, foot], ...top] as V2[]).subtract(arch),
    par = Shape.of([...top.map(([x, y]) => [x, y + 0.62] as V2).reverse(), ...top.map(([x, y]) => [x, y - 0.02] as V2)]);
  const parts = [
    extrudeShape(body, w).regroup((q) => (q.ny > 0.5 && q.y > -0.05 ? 'piso' : '*')),
    ...[-1, 1].flatMap((z) => [
      flat(extrudeShape(par, t, { bevel: 0.03, bevelSegments: 1 }).move(0, 0, z * (w / 2 - t / 2 + 0.05)), 'guarda'),
      flat(voussoirs(span, ar, { t: 0.36, depth: 0.16, seed: o.seed }).move(0, foot, z * (w / 2 + 0.02)), 'arco'),
      ...[-1, 1].map((x) =>
        flat(box(0.46, 1.25, 0.46, { round: 0.03, roundSeg: 1 }).move(x * (L / 2 - 0.1), 0.3, z * (w / 2 - 0.07)), 'guarda'),
      ),
      ...[-1, 1].map((x) =>
        flat(box(0.56, 0.1, 0.56, { round: 0.03, roundSeg: 1 }).move(x * (L / 2 - 0.1), 0.95, z * (w / 2 - 0.07)), 'guarda'),
      ),
    ]),
  ];
  return join(parts);
}
