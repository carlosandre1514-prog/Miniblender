import * as THREE from 'three';
import { Baker, WRAP, type BakeGeo, type Paint, type TexSet } from '../material/baker.ts';
import { LAYERS } from '../material/library.ts';
import { gemOf, type MatSpec } from '../material/spec.ts';
import { digest } from '../runtime/pack.ts';
import { applyTextures, microOf, surface, type Shared } from './surface.ts';

export interface AssetIn {
  key: string;
  geo: BakeGeo;
  mats: MatSpec[];
  /** maior escala usada na cena */ scale: number;
  paint?: Paint;
  paintKey?: string;
}
export interface Quality {
  /** orçamento total de texels */ budget: number;
  max: number;
  ss: number;
  aoDirs: number;
  aoRes: number;
}
export const QUALITY: Record<'leve' | 'alta' | 'maxima' | 'rapida', Quality> = {
  rapida: { budget: 6e6, max: 1024, ss: 1, aoDirs: 48, aoRes: 256 },
  leve: { budget: 14e6, max: 2048, ss: 4, aoDirs: 64, aoRes: 256 },
  alta: { budget: 48e6, max: 4096, ss: 4, aoDirs: 128, aoRes: 512 },
  maxima: { budget: 120e6, max: 4096, ss: 4, aoDirs: 256, aoRes: 1024 },
};
/** cor aproximada de um material antes de assar */
export function flatColor(m: MatSpec): string {
  for (const l of m.layers) {
    if (l.on === false || l.decal) continue;
    const c = l.p.color ?? (l.id ? (LAYERS[l.id]?.p.color?.v ?? LAYERS[l.id]?.p.light?.v ?? LAYERS[l.id]?.p.white?.v) : undefined);
    if (typeof c === 'string') return c;
  }
  return '#b8b5ae';
}

/** pontos de textura por metro de um quadro em repetição */
const SHARP = 640;
/** quadro plano, com a margem que depois se funde com o lado oposto */
function frame(w: number, h: number): BakeGeo {
  const W = w * (1 + WRAP),
    H = h * (1 + WRAP),
    f = (...a: number[]) => new Float32Array(a);
  return {
    position: f(0, 0, 0, W, 0, 0, W, H, 0, 0, H, 0),
    normal: f(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1),
    uv: f(0, 0, 1, 0, 1, 1, 0, 1),
    st: f(0, 0, W, 0, W, H, 0, H),
    tangent: f(1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1),
    metric: f(W, H, W, H, W, H, W, H),
    color: null,
    index: new Uint32Array([0, 1, 2, 0, 2, 3]),
    groups: [{ name: '', start: 0, count: 6 }],
    attrs: {},
    geo: { data: new Uint8Array([0, 0, 128, 255]), res: 1, radius: 0.01 },
    density: 1 / W,
    min: [0, 0, 0],
    size: [W, H, 0],
  };
}
export class Asset {
  key: string;
  src: AssetIn;
  geometry: THREE.BufferGeometry;
  materials: THREE.MeshPhysicalMaterial[] = [];
  tex: TexSet | null = null;
  ao: THREE.WebGLRenderTarget | null = null;
  aoq = 0;
  baked = '';
  want = 0;
  refs = 0;
  error = '';
  /** quadros em repetição que esta peça usa, um por grupo; as texturas são deles */ tiles: Asset[] | null = null;
  /** este é um quadro */ frame = false;
  constructor(k: string, s: AssetIn, g: THREE.BufferGeometry) {
    this.key = k;
    this.src = s;
    this.geometry = g;
  }
}
/** Guarda geometrias e texturas na GPU e assa o que estiver velho, do rascunho ao final. */
export class Assets {
  baker: Baker;
  map = new Map<string, Asset>();
  U: Shared;
  q: Quality;
  onChange = () => {};
  /** abre a pintura à mão guardada no projeto */ paint: (key: string) => Promise<Paint | undefined> = async () => undefined;
  onProgress: (done: number, total: number, label: string) => void = () => {};
  private job: AbortController | null = null;
  private running: Promise<void> = Promise.resolve();
  /** o que esta placa aguenta em tempo razoável, medido no rascunho */ private cap = Infinity;
  private timed = false;
  /** tempo máximo, em ms, para o acabamento de todas as texturas */ patience = 16000;
  constructor(r: THREE.WebGLRenderer, U: Shared, q: Quality) {
    this.baker = new Baker(r);
    this.U = U;
    this.q = q;
  }
  /** cria ou atualiza; devolve o objeto com geometria e materiais já utilizáveis */
  ensure(s: AssetIn): Asset {
    let a = this.map.get(s.key);
    if (!a) {
      a = new Asset(s.key, s, this.baker.geometry(s.geo));
      this.map.set(s.key, a);
    }
    const pk = JSON.stringify(s.mats.map((m) => [m.phys, gemOf(m), microOf(m), a!.tex ? 0 : flatColor(m)]));
    const old = a.src;
    a.src = s;
    if (a.materials.length !== s.geo.groups.length || pk !== a.geometry.userData.pk) {
      const d = Math.hypot(...s.geo.size),
        prev = a.materials;
      a.materials = s.geo.groups.map((_, i) =>
        surface(s.mats[i], this.U, d, s.geo.tiled ? 1 / (s.mats[i].tile?.w ?? 2) : s.geo.density, flatColor(s.mats[i])),
      );
      if (s.geo.tiled) {
        a.tiles = s.mats.map((m) => this.tile(m));
        this.dressTiled(a);
      } else if (a.tex) for (const m of a.materials) applyTextures(m, a.tex);
      prev.forEach((m) => m.dispose());
      a.geometry.userData.pk = pk;
    }
    void old;
    return a;
  }
  /** quadro de um material em repetição, dividido por todas as peças que o usam */
  private tile(m: MatSpec): Asset {
    const { w, h } = m.tile ?? { w: 2, h: 2 },
      k = 'quadro|' + digest([JSON.stringify([m.layers, m.seed, m.phys, m.res, w, h])]);
    let a = this.map.get(k);
    if (!a) {
      const geo = frame(w, h);
      a = new Asset(k, { key: k, geo, mats: [m], scale: 1 }, this.baker.geometry(geo));
      a.materials = [surface(m, this.U, Math.hypot(w, h), 1 / w, flatColor(m))];
      a.frame = true;
      this.map.set(k, a);
    }
    return a;
  }
  /** veste a peça com o que os quadros dela já têm pronto */
  private dressTiled(a: Asset) {
    a.tiles!.forEach((t, i) => t.tex && applyTextures(a.materials[i], t.tex));
    a.error = a.tiles!.map((t) => t.error).find(Boolean) ?? '';
    if (a.tiles!.every((t) => t.tex || t.error)) a.tex = a.tiles!.find((t) => t.tex)?.tex ?? null;
  }
  /** descarta o que não está mais em uso */
  prune(keep: Set<string>) {
    const used = new Set<Asset>();
    for (const [k, a] of this.map) if (keep.has(k)) a.tiles?.forEach((t) => used.add(t));
    for (const [k, a] of this.map)
      if (!keep.has(k) && !used.has(a)) {
        if (!a.tiles) a.tex?.dispose();
        a.ao?.dispose();
        a.geometry.dispose();
        a.materials.forEach((m) => m.dispose());
        this.map.delete(k);
      }
  }
  private sig(a: Asset, res: number) {
    return res + '|' + JSON.stringify(a.src.mats.map((m) => [m.layers, m.seed])) + '|' + (a.src.paintKey ?? '');
  }
  /** escolhe a resolução de cada objeto dentro do orçamento */
  plan(radius: number) {
    const L = [...this.map.values()].filter((a) => !a.tiles),
      t0 = 2600 / Math.max(1e-4, radius),
      // num cenário as peças de textura própria (manchas, plantas) seguem a nitidez dos quadros, e não o tamanho do mapa
      base = L.some((a) => a.frame) ? (SHARP * 0.4) / t0 : 0,
      side = (a: Asset, t: number) => {
        if (a.frame) {
          // quadro de cenário: nitidez fixa por metro, seja qual for o tamanho da cena
          const { w = 2, h = 2 } = a.src.mats[0].tile ?? {},
            q = Math.max(w, h) * SHARP * (a.src.mats[0].res ?? 1) * (t / t0);
          return Math.max(64, Math.min(this.q.max / 2, 2 ** Math.round(Math.log2(q))));
        }
        const r = Math.max(...a.src.mats.map((m) => m.res ?? 1)),
          w = (Math.max(t, t * base) / a.src.geo.density) * a.src.scale * r;
        return Math.max(
          64,
          Math.min(base ? this.q.max / 2 : this.q.max, a.src.geo.maxRes ?? Infinity, 2 ** Math.round(Math.log2(Math.max(1, w)))),
        );
      };
    let t = t0;
    for (let i = 0; i < 60; i++) {
      let s = 0;
      for (const a of L) s += side(a, t) ** 2;
      if (s <= Math.min(this.q.budget, Math.max(1.2e6, this.cap / this.ss))) break;
      t *= 0.86;
    }
    for (const a of L) a.want = side(a, t);
  }
  /** superamostragem que cabe no tempo */
  private get ss() {
    return this.cap < this.q.budget * 0.5 ? 1 : this.q.ss;
  }
  private measure() {
    this.cap = this.baker.speed * this.patience;
    this.timed = true;
  }
  get stale() {
    return [...this.map.values()].filter((a) => !a.tiles && a.baked !== this.sig(a, a.want));
  }
  /** assa tudo que mudou; chamadas novas cancelam a anterior */
  async bake(radius: number, o: { preview?: boolean; slice?: number } = {}): Promise<string[]> {
    this.job?.abort();
    const job = (this.job = new AbortController());
    await this.running.catch(() => {});
    if (job.signal.aborted) return [];
    this.plan(radius);
    const errs: string[] = [];
    let done!: () => void;
    this.running = new Promise((k) => (done = k));
    try {
      let L = this.stale.sort((a, b) => a.want - b.want),
        n = 0;
      const small = o.preview === false ? [] : L.filter((a) => (a.want > 512 || !this.timed) && !a.tex);
      let total = L.length + small.length;
      const one = async (a: Asset, res: number, ss: number, dirs: number, aoRes: number, final: boolean) => {
        if (job.signal.aborted) return;
        try {
          if (a.aoq < dirs && !a.frame) {
            const ao = await this.baker.ambient(a.geometry, a.src.geo, { dirs, res: aoRes });
            a.ao?.dispose();
            a.ao = ao;
            a.aoq = dirs;
          }
          if (job.signal.aborted) return;
          const paint = a.src.paint ?? (a.src.paintKey ? await this.paint(a.src.paintKey) : undefined),
            sg = this.sig(a, res),
            t = await this.baker.bake(a.geometry, a.src.geo, a.src.mats, a.ao?.texture ?? null, {
              res,
              wrap: a.frame,
              ss,
              signal: job.signal,
              paint,
              slice: o.slice,
            });
          a.tex?.dispose();
          a.tex = t;
          a.error = '';
          for (const m of a.materials) applyTextures(m, t);
          if (a.frame) for (const q of this.map.values()) if (q.tiles?.includes(a)) this.dressTiled(q);
          a.baked = final ? sg : '';
          this.onChange();
        } catch (e: any) {
          if (e?.name === 'AbortError') return;
          a.error = String(e?.message ?? e);
          a.baked = this.sig(a, a.want);
          errs.push(a.error);
          if (a.frame) for (const q of this.map.values()) if (q.tiles?.includes(a)) this.dressTiled(q);
        }
        this.onProgress(++n, total, a.key);
      };
      for (const a of small) await one(a, 256, 1, 32, 128, false);
      if (small.length) {
        this.measure();
        this.plan(radius);
        L = this.stale.sort((a, b) => a.want - b.want);
        total = L.length + n;
      }
      for (const a of L) await one(a, a.want, this.ss, this.q.aoDirs, Math.min(this.q.aoRes, Math.max(64, a.want)), true);
      if (!job.signal.aborted) this.baker.trim();
    } finally {
      done();
      if (this.job === job) this.job = null;
    }
    return errs;
  }
  cancel() {
    this.job?.abort();
  }
  /** assa uma peça à parte, em outra resolução, sem mexer na que está na tela */
  async sharp(a: Asset, res: number): Promise<TexSet> {
    const ao = a.ao ?? (a.ao = await this.baker.ambient(a.geometry, a.src.geo, { dirs: this.q.aoDirs, res: this.q.aoRes })),
      paint = a.src.paint ?? (a.src.paintKey ? await this.paint(a.src.paintKey) : undefined);
    return this.baker.bake(a.geometry, a.src.geo, a.src.mats, ao.texture, { res, ss: this.ss, paint });
  }
}
