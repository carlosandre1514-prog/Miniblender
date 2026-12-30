import { type V2, type V3, type ColorIn, toHex, srgb, norm, basis, dot, len, mad, mul, sub } from '../kernel/math.ts';
import type { TileSpec } from '../kernel/tile.ts';
import { LAYERS, type PV, type Phys } from './library.ts';

export type Coords = 'box' | 'st' | 'uv' | 'cyl' | 'cylx' | 'cylz' | 'sph';
export interface DecalSpec {
  /** contornos 2D (evenodd) já normalizados em -0.5..0.5 */ loops?: V2[][];
  image?: string;
  at: V3;
  n: V3;
  up: V3;
  size: V2;
  depth: number;
  color?: string;
  back?: string;
  rough?: number;
  metal?: number;
  height?: number;
  wrap?: 'plane' | 'cyl';
  radius?: number;
  facing?: number;
  soft?: number;
  flat?: [string, string];
}
export interface LayerSpec {
  id?: string;
  glsl?: string;
  p: Record<string, PV>;
  opacity?: number;
  mask?: string;
  coords?: Coords;
  on?: boolean;
  label?: string;
  decal?: DecalSpec;
  /** imagens guardadas no projeto, lidas nas coordenadas st */ tex?: {
    color?: string;
    orm?: string;
    emit?: string;
    normal?: string;
    /** -1: verde do relevo aponta para baixo na imagem (glTF) */ up?: number;
  };
}
export interface MatSpec {
  name?: string;
  layers: LayerSpec[];
  phys: Phys;
  res?: number;
  seed?: number;
  /** quadro que se repete pela superfície, em vez de textura única da peça */ tile?: TileSpec;
}
/** como a pedra lapidada se mostra ao vivo. O que a receita pôs em phys vale primeiro; depois, os números da camada da pedra. Cor nula: o tom vem da textura, ponto a ponto */
export interface GemLook {
  color: string | null;
  /** tamanho da faceta, em metros */ size: number;
  glow: number;
  /** cor cheia; sem ela, só os cacos de luz */ fill?: number;
}
export function gemOf(m: MatSpec): GemLook | null {
  if (m.phys.gem === undefined) return null;
  const l = m.layers.find((l) => l.id === 'jewel' && l.on !== false),
    n = (k: string) => (l?.p?.[k] ?? LAYERS.jewel.p[k].v) as number;
  const fill = m.phys.gemFill ?? n('fill');
  return {
    color: m.phys.gemColor ?? null,
    size: m.phys.gemSize ?? n('size'),
    glow: m.phys.gemGlow ?? n('glow'),
    ...(fill > 0 ? { fill } : {}),
  };
}
export interface LayerOpts {
  opacity?: number;
  mask?: string;
  coords?: Coords;
  label?: string;
}
export interface DecalOpts {
  text?: string;
  font?: string;
  shape?: any;
  svg?: string;
  image?: string;
  at: V3;
  normal?: V3;
  up?: V3;
  size?: number | V2;
  depth?: number;
  color?: ColorIn;
  back?: ColorIn;
  rough?: number;
  metal?: number;
  height?: number;
  opacity?: number;
  wrap?: 'plane' | 'cyl';
  radius?: number;
  facing?: number;
  mask?: string;
  soft?: number;
  /** nomes de dois atributos da malha (as medidas no molde plano): a estampa acompanha o pano dobrado */ flat?: [string, string];
}

const COLOR = /^(#|rgb|hsl|[a-z]+$)/i;
function cleanParams(p: Record<string, any>, where: string): Record<string, PV> {
  const o: Record<string, PV> = {};
  for (const [k, v] of Object.entries(p ?? {})) {
    if (typeof v === 'number' || typeof v === 'boolean') {
      if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${where}: parâmetro ${k} não é um número válido.`);
      o[k] = v;
    } else if (k === 'axis' && /^[xyz]$/.test(v)) o[k] = 'xyz'.indexOf(v);
    else if (typeof v === 'string' && COLOR.test(v)) o[k] = toHex(srgb(v));
    else if (Array.isArray(v) && v.length === 3) o[k] = [+v[0], +v[1], +v[2]];
    else if (v === undefined) continue;
    else throw new Error(`${where}: parâmetro ${k} deve ser número, cor ou [x,y,z].`);
  }
  return o;
}
/** nomes que se tenta por hábito e o que existe de verdade */
const ALIAS: Record<string, string> = {
  ceramic: 'glaze',
  enamel: 'glaze',
  pottery: 'terracotta',
  stone: 'rock',
  cement: 'concrete',
  stucco: 'plaster',
  bricks: 'brick',
  tile: 'tiles',
  shingles: 'rooftile',
  aluminum: 'anodized',
  aluminium: 'anodized',
  silver: 'metal',
  bronze: 'brass',
  cloth: 'fabric',
  cotton: 'fabric',
  linen: 'fabric',
  wool: 'knit',
  suede: 'velvet',
  satin: 'silk',
  jeans: 'denim',
  emissive: 'glow',
  neon: 'glow',
  water: 'liquid',
  dirtground: 'ground',
  soil: 'ground',
  oak: 'wood',
  walnut: 'wood',
  pine: 'wood',
};
/** Constrói materiais por camadas. Cada chamada devolve um material novo. */
export class Mat {
  spec: MatSpec;
  static shapeOf: ((o: DecalOpts) => { loops: V2[][]; w: number; h: number; c: V2 }) | null = null;
  constructor(spec: MatSpec) {
    this.spec = spec;
  }
  private with(f: (s: MatSpec) => void): Mat {
    const s: MatSpec = { ...this.spec, layers: this.spec.layers.slice(), phys: { ...this.spec.phys } };
    f(s);
    return new Mat(s);
  }
  /** acrescenta uma camada pronta por cima */
  layer(id: string, p: Record<string, any> = {}, o: LayerOpts = {}): Mat {
    const d = LAYERS[id];
    if (!d) throw new Error(`Camada "${id}" não existe. Use: ${Object.keys(LAYERS).join(', ')}`);
    // toda base aceita rough, mesmo as que têm brilho próprio (cromo, folha, neve…)
    if (p.rough !== undefined && !('rough' in d.p) && d.cat !== 'Efeito') {
      const { rough, ...q } = p;
      return this.layer(id, q, o).glsl('s.rough=mix(s.rough,$rough,0.85);', { rough }, { ...o, label: 'Rugosidade' });
    }
    for (const k of Object.keys(p))
      if (!(k in d.p)) throw new Error(`A camada "${id}" não tem o parâmetro "${k}". Ela aceita: ${Object.keys(d.p).join(', ')}`);
    return this.with((s) => {
      s.layers.push({ id, p: cleanParams(p, id), ...o });
      if (d.phys && s.layers.length === 1) s.phys = { ...d.phys, ...s.phys };
    });
  }
  /** camada GLSL própria: altera s.color, s.rough, s.metal, s.height (metros), s.emit, s.alpha, s.coat; use $param */
  glsl(code: string, p: Record<string, any> = {}, o: LayerOpts = {}): Mat {
    if (typeof code !== 'string' || !code.trim()) throw new Error('glsl(): código vazio.');
    return this.with((s) => {
      s.layers.push({ glsl: code, p: cleanParams(p, 'glsl'), ...o });
    });
  }
  decal(o: DecalOpts, label?: string): Mat {
    if (!o?.at) throw new Error('decal(): informe at:[x,y,z].');
    const n = norm(o.normal ?? [0, 0, 1]),
      up = o.up ?? ((Math.abs(n[1]) > 0.9 ? [0, 0, -1] : [0, 1, 0]) as V3);
    let loops: V2[][] | undefined,
      asp = 1,
      real: { w: number; h: number; c: V2 } | null = null;
    if (!o.image) {
      if (!Mat.shapeOf) throw new Error('decal(): formas indisponíveis aqui.');
      const r = Mat.shapeOf(o);
      loops = r.loops;
      asp = r.h / r.w;
      // forma sem size: vale nas próprias medidas, com a origem dela em at
      if (o.shape && o.size === undefined) real = r;
    }
    const sz: V2 = real ? [real.w, real.h] : Array.isArray(o.size) ? o.size : [o.size ?? 0.1, (o.size ?? 0.1) * asp];
    const [X, Y] = basis(n, up);
    let at = real ? mad(mad(o.at, X, real.c[0]), Y, real.c[1]) : o.at,
      radius = o.radius;
    if (o.wrap === 'cyl') {
      // at vem na superfície; o sombreador trabalha a partir do eixo do cilindro
      const r = len(sub(at, mul(Y, dot(at, Y))));
      radius ??= r || 0.1;
      if (r > radius * 0.5) at = mad(at, n, -radius);
    }
    const d: DecalSpec = {
      loops,
      image: o.image,
      at,
      n,
      up: Y,
      size: sz,
      depth: o.depth ?? Math.max(...sz) * 0.5,
      color: o.color !== undefined ? toHex(srgb(o.color)) : undefined,
      back: o.back !== undefined ? toHex(srgb(o.back)) : undefined,
      rough: o.rough,
      metal: o.metal,
      height: o.height,
      wrap: o.wrap,
      radius,
      facing: o.facing,
      soft: o.soft,
      flat: o.flat,
    };
    return this.with((s) => {
      s.layers.push({ decal: d, p: {}, opacity: o.opacity, mask: o.mask, label: label ?? o.text ?? 'Decalque' });
    });
  }
  /** de onde vêm as coordenadas 2D da última camada: box, st (forma), uv, cyl, cylx, cylz, sph */
  coords(c: Coords): Mat {
    return this.with((s) => {
      if (s.layers.length) s.layers[s.layers.length - 1] = { ...s.layers[s.layers.length - 1], coords: c };
    });
  }
  phys(p: Phys): Mat {
    return this.with((s) => {
      Object.assign(s.phys, p);
    });
  }
  /** multiplica a resolução da textura (0.25 a 4) */
  res(k: number): Mat {
    return this.with((s) => {
      s.res = Math.max(0.125, Math.min(4, k));
    });
  }
  /**
   * Textura em repetição para cenário: um quadro de w × h metros, sem emenda, que serve a qualquer tamanho de superfície com a mesma nitidez.
   * O desenho é calculado num quadro plano (P.x, P.y em metros): EDGE, CAV e a altura da peça não existem aqui.
   * Padrões regulares (tijolo, azulejo) só fecham se a medida do quadro for múltipla deles.
   */
  tile(w: number, h: number = w, o: { by?: TileSpec['by']; turn?: boolean; shift?: [number, number] } = {}): Mat {
    if (!(w > 0.01 && h > 0.01)) throw new Error('tile(): informe a largura e a altura do quadro em metros.');
    if (o.by && !['box', 'st', 'tabua'].includes(o.by)) throw new Error("tile(): by deve ser 'box', 'st' ou 'tabua'.");
    return this.with((s) => {
      s.tile = { w, h, by: o.by ?? 'box', ...(o.turn ? { turn: true } : {}), ...(o.shift ? { shift: o.shift } : {}) };
    });
  }
  name(n: string): Mat {
    return this.with((s) => {
      s.name = n;
    });
  }
  seed(n: number): Mat {
    return this.with((s) => {
      s.seed = n;
    });
  }
}
/** mat('wood',{color:'#…'}) ou mat('#aabbcc') ou mat({color,rough,metal,emit}) */
export function mat(
  base: string | ({ color?: ColorIn; rough?: number; metal?: number; emit?: ColorIn; power?: number; alpha?: number } & Phys) = '#c8c8c8',
  p: Record<string, any> = {},
): Mat {
  const e = new Mat({ layers: [], phys: {} });
  if (p?.coords) {
    const { coords, ...rest } = p;
    return mat(base, rest).coords(coords);
  }
  if (typeof base === 'string') {
    base = LAYERS[base] ? base : (ALIAS[base] ?? base);
    if (LAYERS[base]) {
      const own: Record<string, any> = {},
        ph: Record<string, any> = {};
      for (const k in p) (k in LAYERS[base].p || !PHYS.includes(k) ? own : ph)[k] = p[k];
      const m = e.layer(base, own);
      return Object.keys(ph).length ? m.phys(ph) : m;
    }
    let color: string;
    try {
      if (!COLOR.test(base)) throw 0;
      color = toHex(srgb(base));
    } catch {
      throw new Error(`Material "${base}" não existe. Use: ${Object.keys(LAYERS).join(', ')}, uma cor ou {color,rough,metal}.`);
    }
    return mat({ color, ...p });
  }
  const { color = '#c8c8c8', rough = 0.5, metal = 0, emit, power = 1, alpha = 1, ...phys } = base;
  return e
    .glsl(
      's.color=$color; s.rough=$rough; s.metal=$metal; s.alpha=$alpha;' + (emit !== undefined ? ' s.emit=$emit*$power;' : ''),
      { color: toHex(srgb(color)), rough, metal, alpha, ...(emit !== undefined ? { emit: toHex(srgb(emit)), power } : {}) },
      { label: 'Base' },
    )
    .phys({ ...(alpha < 1 ? { alpha: 'blend' as const } : {}), ...(phys as Phys) });
}
const PHYS = [
  'clearcoat',
  'clearcoatRoughness',
  'sheen',
  'sheenColor',
  'sheenRoughness',
  'transmission',
  'ior',
  'thickness',
  'attenuationColor',
  'attenuationDistance',
  'iridescence',
  'iridescenceIOR',
  'anisotropy',
  'anisotropyRotation',
  'specularIntensity',
  'subsurface',
  'subsurfaceColor',
  'subsurfaceRadius',
  'emissiveIntensity',
  'double',
  'foliage',
  'alpha',
  'dispersion',
  'gem',
  'gemColor',
  'gemSize',
  'gemGlow',
  'gemFill',
];
