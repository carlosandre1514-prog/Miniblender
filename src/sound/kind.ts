/** O que é um tipo de som: os controles que ele oferece e a função que o constrói. */
import type { Rnd } from './dsp.ts';
import type { Track } from './sources.ts';

export type Value = number | string;
export type Values = Record<string, Value>;
export interface Ctl {
  k: string;
  label: string;
  def: Value;
  min?: number;
  max?: number;
  step?: number;
  /** escolha entre nomes: [valor, rótulo] */ options?: [string, string][];
  unit?: string;
  hint?: string;
}
/** acabamento do som depois do lugar */
export interface Finish {
  /** 0 = limpo; 1 = microfone no limite, como numa gravação de tiro */ drive?: number;
  hard?: number;
  /** corta abaixo desta frequência */ low?: number;
  /** quanto a cauda é trazida para a frente */ squash?: number;
  /** quanto do lugar entra */ wet?: number;
  /** volume final em relação ao teto */ level?: number;
}
export interface Kind {
  id: string;
  name: string;
  note: string;
  ctl: Ctl[];
  /** som contínuo, feito para repetir sem emenda */ loop?: (p: Reader) => boolean;
  /** duração exata de um ciclo que já fecha sozinho (passos, motor), perto da duração pedida */ cycle?: (
    p: Reader,
    want: number,
  ) => number;
  make: (T: Track, p: Reader, r: Rnd, o: MakeIn) => Finish | void;
}
export interface MakeIn {
  /** metros até quem ouve */ distance: number;
  /** duração que o ciclo pede no lugar da escolhida */ seconds?: number;
  /** gravação importada, em mono e na taxa do motor */ sample?: ArrayLike<number>;
}
/** lê os controles já com o padrão de cada um */
export class Reader {
  private v: Values;
  private c: Ctl[];
  constructor(ctl: Ctl[], v: Values) {
    this.c = ctl;
    this.v = v;
  }
  private find(k: string): Ctl {
    const c = this.c.find((q) => q.k === k);
    if (!c) throw new Error(`Controle "${k}" não existe.`);
    return c;
  }
  n(k: string): number {
    const c = this.find(k),
      v = Number(this.v[k] ?? c.def);
    return Number.isFinite(v) ? Math.min(c.max ?? Infinity, Math.max(c.min ?? -Infinity, v)) : Number(c.def);
  }
  s(k: string): string {
    const c = this.find(k),
      v = String(this.v[k] ?? c.def);
    return c.options && !c.options.some((o) => o[0] === v) ? String(c.def) : v;
  }
}
export const num = (k: string, label: string, def: number, min: number, max: number, step = 0.01, unit?: string, hint?: string): Ctl => ({
  k,
  label,
  def,
  min,
  max,
  step,
  unit,
  hint,
});
export const pick = (k: string, label: string, options: Record<string, string>, def = Object.keys(options)[0], hint?: string): Ctl => ({
  k,
  label,
  def,
  options: Object.entries(options),
  hint,
});
