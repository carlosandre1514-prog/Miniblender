import * as THREE from 'three';
import { Baker, type BakeGeo, type Paint, type TexSet } from '../material/baker.ts';
import { LAYERS } from '../material/library.ts';
import type { MatSpec } from '../material/spec.ts';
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
    const pk = JSON.stringify(s.mats.map((m) => [m.phys, microOf(m), a!.tex ? 0 : flatColor(m)]));
    const old = a.src;
    a.src = s;
    if (a.materials.length !== s.geo.groups.length || pk !== a.geometry.userData.pk) {
      const d = Math.hypot(...s.geo.size),
        prev = a.materials;
      a.materials = s.geo.groups.map((_, i) => surface(s.mats[i], this.U, d, s.geo.density, flatColor(s.mats[i])));
      if (a.tex) for (const m of a.materials) applyTextures(m, a.tex);
      prev.forEach((m) => m.dispose());
      a.geometry.userData.pk = pk;
    }
    void old;
    return a;
  }
  /** descarta o que não está mais em uso */
  prune(keep: Set<string>) {
    for (const [k, a] of this.map)
      if (!keep.has(k)) {
        a.tex?.dispose();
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
    const L = [...this.map.values()],
      side = (a: Asset, t: number) => {
        const r = Math.max(...a.src.mats.map((m) => m.res ?? 1)),
          w = (t / a.src.geo.density) * a.src.scale * r;
        return Math.max(64, Math.min(this.q.max, a.src.geo.maxRes ?? Infinity, 2 ** Math.round(Math.log2(Math.max(1, w)))));
      };
    let t = 2600 / Math.max(1e-4, radius);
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
    return [...this.map.values()].filter((a) => a.baked !== this.sig(a, a.want));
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
          if (a.aoq < dirs) {
            const ao = await this.baker.ambient(a.geometry, a.src.geo, { dirs, res: aoRes });
            a.ao?.dispose();
            a.ao = ao;
            a.aoq = dirs;
          }
          if (job.signal.aborted) return;
          const paint = a.src.paint ?? (a.src.paintKey ? await this.paint(a.src.paintKey) : undefined),
            sg = this.sig(a, res),
            t = await this.baker.bake(a.geometry, a.src.geo, a.src.mats, a.ao!.texture, {
              res,
              ss,
              signal: job.signal,
              paint,
              slice: o.slice,
            });
          a.tex?.dispose();
          a.tex = t;
          a.error = '';
          for (const m of a.materials) applyTextures(m, t);
          a.baked = final ? sg : '';
          this.onChange();
        } catch (e: any) {
          if (e?.name === 'AbortError') return;
          a.error = String(e?.message ?? e);
          a.baked = this.sig(a, a.want);
          errs.push(a.error);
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
