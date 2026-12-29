/** Fila de efeitos do jogo: acende na hora certa, prende o que já saiu da arma no lugar onde saiu e segura o custo da rajada. */
import { hears } from '../doc/ctl.ts';
import type { M4 } from '../kernel/math.ts';
import { sparks, twin } from '../fx/cues.ts';
import { type Effect, duration } from '../fx/engine.ts';
import type { FxScene, Live } from '../fx/render.ts';

interface Flying extends Live {
  at: number;
  end: number;
  /** pesado: só alguns ao mesmo tempo */ heavy: boolean;
}
/** camadas que demoram: a fumaça de um tiro ainda está no ar quando saem os vinte seguintes */
const slow = (e: Effect, yes: boolean): Effect | null => {
  const camadas = e.camadas.filter((c) => (c.tipo === 'particulas' && (c as any).forma === 'fumaca') === yes);
  return camadas.length ? { ...e, nome: e.nome + (yes ? ' · fumaça' : ''), camadas } : null;
};
/** a aura com outra densidade: o vapor muda por metro, sem estourar; o que brilha junto só enfraquece */
function thin(e: Effect, k: number): Effect[] {
  const auras = e.camadas.filter((c) => c.tipo === 'aura'),
    resto = e.camadas.filter((c) => c.tipo !== 'aura');
  if (!auras.length || k === 1) return [e];
  if (k <= 0) return [];
  const mais = auras.map((c) => ({ ...c, opacidade: 1 - (1 - Math.min(0.985, (c as any).opacidade ?? 0.6)) ** k }) as typeof c);
  return [
    { ...e, camadas: mais },
    ...(resto.length ? [{ ...e, nome: e.nome + ' · brilhos', camadas: resto, forca: e.forca * Math.min(1, k) }] : []),
  ];
}
export class FxQueue {
  /** força dos efeitos que nunca param, de 0 a 1 */ steady = 1;
  /** quantos efeitos com fumaça cabem no ar */ heavy = 5;
  /** espera entre duas fumaças na rajada, em segundos */ smoke = 0.24;
  private list: Flying[] = [];
  private always: Effect[];
  private base: Effect[];
  private dens = 1;
  private fast: Effect[];
  private late: Effect[];
  private n = 0;
  private puff = -9;
  private scene: FxScene;
  constructor(scene: FxScene, all: Effect[]) {
    this.scene = scene;
    this.always = this.base = all.filter((e) => e.continuo && !e.oculto);
    const once = all.filter((e) => !e.continuo && !e.oculto);
    this.fast = once.map((e) => slow(e, false)).filter((e) => !!e);
    this.late = once.map((e) => slow(e, true)).filter((e) => !!e);
  }
  /** acende tudo o que espera por um acontecimento. `where` prende os efeitos num lugar da cena; `k` enfraquece todos */
  fire(event: string, at: number, where?: M4, k = 1) {
    const n = this.n++ % 24;
    const put = (e: Effect, heavy: boolean) => {
      // brilho na pele acompanha a arma; o que sai voando fica onde saiu
      const free = e.camadas.some((c) => c.tipo !== 'skin'),
        w = twin(e, n),
        q = k === 1 ? w : { ...w, forca: w.forca * k };
      this.list.push({ e: q, t: 0, at, end: at + duration(e), heavy, m: where ?? (free ? this.scene.matrix(e) : undefined) });
    };
    for (const e of sparks(event, this.fast)) put(e, false);
    const L = this.late.filter((e) => hears(e.quando, event));
    if (!L.length || (event === 'tiro' && at - this.puff < this.smoke)) return;
    if (event === 'tiro') this.puff = at;
    for (const e of L) put(e, true);
    let sobra = this.list.filter((f) => f.heavy).length;
    this.list = this.list.filter((f) => !f.heavy || sobra-- <= this.heavy);
  }
  update(now: number) {
    this.list = this.list.filter((f) => f.end > now);
    for (const f of this.list) f.t = now - f.at;
    const k = this.steady;
    this.scene.set([
      ...(k > 0.001 ? this.always.map((e) => ({ e: k < 0.999 ? { ...e, forca: e.forca * k } : e, t: now % duration(e) })) : []),
      ...this.list.filter((f) => f.t >= 0),
    ]);
  }
  /** densidade das auras: 0 apaga, 1 é a da receita, 2 é o dobro de vapor */
  get aura() {
    return this.dens;
  }
  set aura(k: number) {
    this.dens = Math.max(0, k);
    this.always = this.base.flatMap((e) => thin(e, this.dens));
  }
  get flying() {
    return this.list.length;
  }
  clear() {
    this.list = [];
  }
}
