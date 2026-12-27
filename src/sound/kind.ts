/** O que é um tipo de som: os controles que ele oferece e a função que o constrói. */
import type { Rnd } from './dsp.ts';
import type { Track } from './sources.ts';
import type { Ctl, Reader } from '../doc/ctl.ts';

export { type Ctl, Reader, type Value, type Values, num, pick } from '../doc/ctl.ts';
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
