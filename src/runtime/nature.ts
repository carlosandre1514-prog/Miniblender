/** Natureza pronta para a cena: árvores, plantas de chão e rochas já com materiais, no formato que os jogos usam. */
import type { ColorIn, V3 } from '../kernel/math.ts';
import { type InstOpts, type Spot } from '../kernel/bvh.ts';
import { Mesh, join } from '../kernel/mesh.ts';
import { type RockOpts, type TreeKind, type TreeOpts, card, rock, tree } from '../kernel/plant.ts';
import { fromFrame, norm, rotateAround, cross } from '../kernel/math.ts';
import { Rng } from '../kernel/noise.ts';
import { Terrain, type TerrainOpts } from '../kernel/terrain.ts';
import { Mat, mat } from '../material/spec.ts';
import type { AddOpts, Piece, Run } from './api.ts';

type Season = 'summer' | 'spring' | 'autumn' | 'winter';
export interface TreeAll extends TreeOpts {
  /** cor da folhagem */ color?: ColorIn;
  /** folhas novas, mais claras */ color2?: ColorIn;
  /** cor ou material da casca */ bark?: ColorIn | Mat;
  /** material próprio para os ramos de folha */ leaf?: Mat;
  season?: Season;
  /** musgo no tronco 0..1 */ moss?: number;
  at?: V3;
  rotate?: V3;
  scale?: number | V3;
  parent?: string | Piece;
  instances?: (Spot | V3)[];
  inst?: InstOpts;
}
const LEAF: Record<TreeKind, [string, string]> = {
    oak: ['#48702a', '#86a040'],
    maple: ['#4c7d2e', '#8fae3e'],
    birch: ['#6a9335', '#adc057'],
    willow: ['#6f9440', '#b3c566'],
    pine: ['#33563a', '#6f9150'],
    spruce: ['#294b3a', '#5d8256'],
    cypress: ['#2f5234', '#547a40'],
    palm: ['#4d7d34', '#a3b04c'],
    bush: ['#4b7a2c', '#8dac42'],
    dead: ['#6b5a45', '#6b5a45'],
  },
  FALL: Partial<Record<TreeKind, [string, string]>> = {
    oak: ['#a4581c', '#d59a34'],
    maple: ['#b8321a', '#e8862a'],
    birch: ['#d3a022', '#efcb4a'],
    willow: ['#b99a34', '#dcc55c'],
    bush: ['#9c4a22', '#d08a34'],
  },
  SPRING: Partial<Record<TreeKind, [string, string]>> = {
    oak: ['#6f9c34', '#b6cc5c'],
    maple: ['#7da83a', '#c2d466'],
    birch: ['#8bb540', '#c9dc74'],
    willow: ['#92b84a', '#cfdf82'],
    bush: ['#6f9f36', '#b4cd5e'],
  };
/** forma e quantidade das folhas de cada espécie */
const SPRIG: Record<string, Record<string, number>> = {
  oak: { kind: 2, size: 0.15, count: 8, twigs: 8, bend: 0.3 },
  maple: { kind: 5, size: 0.2, count: 6, twigs: 7, bend: 0.3 },
  birch: { kind: 3, size: 0.14, count: 8, twigs: 7, bend: 0.5 },
  bush: { kind: 0, size: 0.17, count: 7, twigs: 8, bend: 0.3 },
};
const BIRCH = `vec3 Q=vec3(attr(bx),attr(by),attr(bz)); float a=fbm(Q*vec3(8.0,2.4,8.0),4), h=noise(vec3(Q.x*10.0,Q.y*70.0,Q.z*10.0)), l=smoothstep(0.42,0.60,h)*smoothstep(-0.2,0.25,noise(Q*vec3(24.0,30.0,24.0))), b=smoothstep(0.42,0.62,a+0.10*noise(Q*30.0)); s.color=mix($color*(1.0+0.10*a+0.05*h),$dark,sat(0.85*l+0.9*b)); s.rough=0.72; s.metal=0.0; s.height+=0.0022*b-0.0009*l+0.0006*h;`;
const RINGS = `vec3 Q=vec3(attr(bx),attr(by),attr(bz)); float y=Q.y*9.0+0.35*noise(Q*6.0), r=abs(fract(y)-0.5)*2.0, a=fbm(vec3(Q.x*60.0,Q.y*9.0,Q.z*60.0),4); s.color=mix($dark,$color,smoothstep(0.02,0.35,r)*(0.75+0.25*a))*(1.0+0.22*a); s.rough=0.9; s.metal=0.0; s.height+=0.010*smoothstep(0.0,0.5,r)+0.003*a;`;
function barkOf(k: TreeKind, c: ColorIn | Mat | undefined, moss: number, h: number): Mat {
  if (c instanceof Mat) return c;
  const col = c as string | undefined,
    sc = Math.max(0.5, Math.min(2, 8 / h));
  if (k === 'birch')
    return mat({ color: '#e6e2d8', rough: 0.7 })
      .glsl(BIRCH, { color: col ?? '#e2ded3', dark: '#2a241f' }, { label: 'Casca de bétula' })
      .name('Casca');
  if (k === 'palm')
    return mat({ color: '#8d775b', rough: 0.9 })
      .glsl(RINGS, { color: col ?? '#978165', dark: '#4a3b2a' }, { label: 'Casca de palmeira' })
      .name('Casca');
  const D: Record<string, [string, string, number]> = {
    pine: ['#8a5f42', '#2c1a10', 0.55],
    spruce: ['#6f5a49', '#241812', 0.35],
    cypress: ['#7a6350', '#2a1d14', 0.3],
    dead: ['#8b8378', '#322b24', 0.45],
    willow: ['#6b5c48', '#231a11', 0.6],
    maple: ['#776a5b', '#2b221a', 0.35],
  };
  const [a, d, dp] = D[k] ?? ['#75614c', '#231810', 0.5];
  return mat('bark', { color: col ?? a, dark: d, depth: dp, scale: sc, moss }).name('Casca');
}
const HEAD = ['at', 'rotate', 'scale', 'parent', 'instances', 'inst'] as const;
/** Árvore inteira num grupo: tronco com galhos e ramos de folha em cópias. */
export function addTree(run: Run, name: string, o: TreeAll = {}): Piece {
  const known = [
    'kind',
    'seed',
    'height',
    'width',
    'trunk',
    'base',
    'bend',
    'roots',
    'leaves',
    'leafSize',
    'branches',
    'style',
    'detail',
    'color',
    'color2',
    'bark',
    'leaf',
    'season',
    'moss',
    ...HEAD,
  ];
  for (const k in o) if (!known.includes(k)) throw new Error(`tree("${name}"): opção "${k}" não existe. Use: ${known.join(', ')}.`);
  run.say(`Árvore: ${name}`);
  const kind = o.kind ?? 'oak',
    bare = o.season === 'winter' && !['pine', 'spruce', 'cypress', 'palm'].includes(kind),
    t = tree(bare ? { ...o, leaves: 0.001, branches: o.branches } : o),
    head: AddOpts = {};
  for (const k of HEAD) if (o[k] !== undefined) (head as any)[k] = o[k];
  const g = run.group(name, head),
    [c1, c2] = (o.season === 'autumn' ? FALL[kind] : o.season === 'spring' ? SPRING[kind] : undefined) ?? LEAF[kind],
    A = (o.color ?? c1) as string,
    B = (o.color2 ?? (o.color ? o.color : c2)) as string,
    snow = o.season === 'winter';
  if (t.wood) {
    let b = barkOf(kind, o.bark, o.moss ?? (kind === 'oak' ? 0.3 : 0.1), t.height);
    if (snow) b = b.layer('snowcap', { amount: 0.5 });
    run.add(`${name}: tronco`, t.wood, b, { parent: g.name });
  }
  if (!bare)
    t.leaves.forEach((s, i) => {
      let m: Mat;
      if (o.leaf) m = o.leaf.seed(i + 1);
      else if (s.role === 'blob')
        m = mat({ color: A, rough: 0.8 })
          .glsl('s.color=mix($a,$b,sat(0.5+0.6*N.y+0.25*fbm(P*1.5,3)));', { a: A, b: B }, { label: 'Folhagem' })
          .name('Folhagem');
      else if (kind === 'palm') m = mat('frond', { color: A, color2: B, count: 46, width: 0.72, dry: i === 2 ? 0.4 : 0.08 });
      else if (kind === 'pine') m = mat('needles', { color: A, color2: B, needle: 0.11, count: 46, twigs: 13 });
      else if (kind === 'spruce') m = mat('needles', { color: A, color2: B, needle: 0.055, count: 84, twigs: 19 });
      else if (kind === 'cypress') m = mat('needles', { color: A, color2: B, needle: 0.075, count: 110, twigs: 18, wide: 0.34 });
      else if (kind === 'willow') m = mat('leaves', { color: A, color2: B, kind: 4, size: 0.2, count: 11, twigs: 2, bend: 0.25 });
      else m = mat('leaves', { color: A, color2: B, ...SPRIG[kind] });
      if (!o.leaf && s.role !== 'blob')
        m = m
          .name('Folhagem')
          .seed(i + 1 + (o.seed ?? 0) * 3)
          .res(1.6);
      if (snow) m = m.layer('snowcap', { amount: 0.6 });
      const p = run.add(`${name}: folhas`, s.mesh, m, { parent: g.name });
      p.inst = s.at;
    });
  return g;
}

export type PlantKind = 'grass' | 'tallgrass' | 'reeds' | 'fern' | 'flowers';
export interface PlantAll {
  kind?: PlantKind;
  height?: number;
  width?: number;
  seed?: number;
  color?: ColorIn;
  color2?: ColorIn;
  /** flores: cor das pétalas */ petal?: ColorIn;
  petal2?: ColorIn;
  /** quantidade de lâminas, folhas ou flores: 1 = normal */ count?: number;
  dry?: number;
  leaf?: Mat;
  at?: V3;
  rotate?: V3;
  scale?: number | V3;
  parent?: string | Piece;
  instances?: (Spot | V3)[];
  inst?: InstOpts;
}
/** Tufo de planta de chão: use instances com os pontos do terreno para cobrir uma área inteira. */
export function addPlant(run: Run, name: string, o: PlantAll = {}): Piece {
  const known = ['kind', 'height', 'width', 'seed', 'color', 'color2', 'petal', 'petal2', 'count', 'dry', 'leaf', ...HEAD],
    kind = o.kind ?? 'grass',
    D: Record<PlantKind, [number, number]> = {
      grass: [0.42, 0.6],
      tallgrass: [0.95, 0.8],
      reeds: [1.5, 0.7],
      fern: [0.75, 1.3],
      flowers: [0.5, 0.55],
    };
  for (const k in o) if (!known.includes(k)) throw new Error(`plant("${name}"): opção "${k}" não existe. Use: ${known.join(', ')}.`);
  if (!D[kind]) throw new Error(`plant("${name}"): kind "${kind}" não existe. Use: ${Object.keys(D).join(', ')}.`);
  const h = o.height ?? D[kind][0],
    w = o.width ?? D[kind][1] * (h / D[kind][0]),
    n = o.count ?? 1,
    sd = o.seed ?? 1,
    head: AddOpts = {};
  for (const k of HEAD) if (o[k] !== undefined) (head as any)[k] = o[k];
  let m: Mesh, L: Mat;
  const c = (a: string, b: string) => ({ color: (o.color ?? a) as string, color2: (o.color2 ?? o.color ?? b) as string });
  if (kind === 'fern') {
    const R = new Rng(sd * 31),
      k = Math.max(5, Math.round(10 * n)),
      l = w * 0.62,
      f = card(0.36 * l, l, { nx: 2, ny: 5, bend: 78, fold: 18, normal: 'up' });
    m = join(
      Array.from({ length: k }, (_, i) => {
        const a = (i / k) * Math.PI * 2 + R.range(-0.2, 0.2),
          e = R.range(0.95, 1.25),
          d = norm([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]),
          s = norm(cross(d, [-Math.sin(a), 0, Math.cos(a)])),
          z = rotateAround(s[1] < 0 ? ([-s[0], -s[1], -s[2]] as V3) : s, d, R.range(-0.2, 0.2)),
          x = cross(d, z),
          q = R.range(0.8, 1.1);
        const g = f.transform(
          fromFrame([x[0] * q, x[1] * q, x[2] * q], [d[0] * q, d[1] * q, d[2] * q], [z[0] * q, z[1] * q, z[2] * q], [0, 0, 0]),
        );
        return g.share({ attrs: f.attrs });
      }),
    );
    L = mat('frond', { ...c('#4a7c30', '#8bab45'), count: 26, width: 0.95, slant: 0.45, dry: o.dry ?? 0.05, split: 0 });
  } else {
    m = card(w, h, { nx: 1, ny: 2, bend: kind === 'reeds' ? 6 : 12, planes: 3, normal: 'up', spread: w * 0.05 });
    if (kind === 'flowers')
      L = mat('flowers', {
        color: (o.color ?? '#4a7527') as string,
        petal: (o.petal ?? '#f2c12e') as string,
        petal2: (o.petal2 ?? o.petal ?? '#ffffff') as string,
        mix: o.petal2 ? 0.45 : 0,
        count: Math.round(7 * n),
      });
    else if (kind === 'reeds')
      L = mat('blades', { ...c('#5b7a34', '#b3a55a'), count: Math.round(16 * n), width: 0.016, lean: 0.28, seeds: 0.8, dry: o.dry ?? 0.2 });
    else if (kind === 'tallgrass')
      L = mat('blades', {
        ...c('#6b8335', '#c4b45c'),
        count: Math.round(26 * n),
        width: 0.013,
        lean: 0.55,
        seeds: 0.55,
        dry: o.dry ?? 0.35,
      });
    else L = mat('blades', { ...c('#4a7527', '#9ab64c'), count: Math.round(24 * n), width: 0.02, lean: 0.75, dry: o.dry ?? 0.12 });
  }
  return run.add(name, m, o.leaf ?? L.name('Folhagem').seed(sd), head);
}
/** cores prontas de chão e folhagem por clima */
export const CLIMATES: Record<string, Record<string, any>> = {
  campo: { grass: '#56792f', grass2: '#8a9a45', soil: '#6e5138', rock: '#8b867c', sand: '#c9b083', road: '#a58a64' },
  floresta: { grass: '#3f5f2b', grass2: '#6b7f3a', soil: '#4d3a28', rock: '#77766c', sand: '#a08a63', road: '#7c6447' },
  outono: { grass: '#8a7432', grass2: '#c08a35', soil: '#6a472c', rock: '#8a8278', sand: '#bfa078', road: '#947450' },
  tropical: { grass: '#4f8a34', grass2: '#8fb548', soil: '#8a5a3a', rock: '#7d7a72', sand: '#ead7ab', road: '#c9a878' },
  deserto: { grass: '#b58a55', grass2: '#d2ab72', soil: '#a86b42', rock: '#b5714a', sand: '#dfc08c', road: '#c99d6a', steep: 0.24 },
  neve: { grass: '#6d7a5a', grass2: '#8a8f6b', soil: '#5a4a3c', rock: '#7f858c', sand: '#a9a596', road: '#8c8072', snow: 0.72 },
  vulcanico: { grass: '#2c2a2a', grass2: '#45403d', soil: '#3a2a24', rock: '#3b3838', sand: '#2a2725', road: '#5a4a42', steep: 0.22 },
};
const WATERS: Record<string, [string, string]> = {
  tropical: ['#74d0c0', '#0f5f80'],
  deserto: ['#7fb8a4', '#1b5a5e'],
  neve: ['#86aeb8', '#1c3f52'],
  floresta: ['#5d8a6f', '#16352f'],
  vulcanico: ['#5b7a72', '#10242a'],
  outono: ['#6f9a86', '#1b3f44'],
};
export interface LandAll {
  /** campo, floresta, outono, tropical, deserto, neve ou vulcanico */ climate?: string;
  /** cores e ajustes do solo, por cima do clima */ look?: Record<string, any>;
  /** material próprio do chão */ mat?: Mat;
  /** espessura do bloco, em metros; 0 deixa só a superfície */ base?: number;
  /** cor da lateral do bloco */ side?: ColorIn;
  water?: Record<string, any> | Mat | false;
  at?: V3;
  parent?: string | Piece;
}
/** Põe o terreno na cena: chão com grama, terra, rocha, areia e caminhos, e a água. */
export function addLand(run: Run, name: string, t: Terrain, o: LandAll = {}): Piece {
  if (!(t instanceof Terrain)) throw new Error(`land("${name}"): o segundo argumento é um terrain({...}).`);
  const known = ['climate', 'look', 'mat', 'base', 'side', 'water', 'at', 'parent'];
  for (const k in o) if (!known.includes(k)) throw new Error(`land("${name}"): opção "${k}" não existe. Use: ${known.join(', ')}.`);
  const cl = o.climate ?? 'campo',
    C = CLIMATES[cl];
  if (!C) throw new Error(`land("${name}"): clima "${cl}" não existe. Use: ${Object.keys(CLIMATES).join(', ')}.`);
  run.say(`Terreno: ${name}`);
  const g = run.group(name, { at: o.at, parent: o.parent }),
    base = o.base ?? Math.max(1.2, Math.max(t.w, t.d) * 0.035),
    top = o.mat ?? mat('land', { ...C, ...o.look }).name('Solo'),
    side = mat({ color: (o.side ?? C.soil) as string, rough: 0.95 })
      .glsl(
        'float a=fbm(P*0.7,4), b=fbm(P*vec3(1.6,3.0,1.6),4), l=noise(vec3(P.x*0.18,P.y*1.5+0.8*a,P.z*0.18)), t=smoothstep(0.55,0.05,uBmin.y+uBsize.y-P.y); vec4 v=cells(P*1.5); float st=step(0.72,v.w)*smoothstep(0.36,0.28,v.x); s.color=$c*(0.72+0.30*l+0.26*b); s.color=mix(s.color,$r*(0.7+0.5*fract(v.w*9.0)),st); s.height+=0.05*l+0.03*b+0.10*st; s.rough=0.94;',
        { c: (o.side ?? C.soil) as string, r: C.rock },
        { label: 'Corte de terra' },
      )
      .name('Corte');
  run.add(`${name}: solo`, t.mesh(base > 0 ? { base } : {}), base > 0 ? { '*': top, lado: side, fundo: side } : top, { parent: g.name });
  if (o.water !== false) {
    const w = t.waterMesh({ base: base > 0 });
    if (w) {
      const [a, b] = WATERS[cl] ?? ['#5fa79a', '#123f4c'];
      run.add(`${name}: água`, w, o.water instanceof Mat ? o.water : mat('water', { shallow: a, deep: b, ...o.water }).name('Água'), {
        parent: g.name,
      });
    }
  }
  return g;
}
export const terrain = (o: TerrainOpts = {}): Terrain => new Terrain(o);
export type { RockOpts, TreeOpts };
export { card, rock, tree };
