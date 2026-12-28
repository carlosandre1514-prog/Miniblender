/** O comportamento da arma: gatilho, rajada, munição, recarga, carregador e ferrolho. Não desenha nem toca nada: avisa. */
import type { PackClip } from './pack.ts';

/** nomes das animações que ele usa */
export const ACTS = {
  recarga: 'Recarga',
  vazia: 'Recarga vazia',
  tira: 'Tirar o carregador',
  poe: 'Colocar o carregador',
  ferrolho: 'Puxar o ferrolho',
} as const;
export type Act = keyof typeof ACTS;
export class Shooter {
  /** relógio da arma, em segundos */ now = 0;
  readonly room: number;
  /** segundos entre dois tiros da rajada */ readonly gap: number;
  /** quanto segurar para virar rajada: um toque curto dá um tiro só */ hold = 0.2;
  /** no carregador e na câmara */ mag: number;
  chamber = true;
  /** o carregador está na arma */ inside = true;
  act: { id: Act; t: number; seconds: number } | null = null;
  held = false;
  /** hora do próximo tiro da rajada */ next = 0;
  last = -99;
  shots = 0;
  /** aviso de cada acontecimento, com a hora exata no relógio da arma */ on: (event: string, at: number) => void = () => {};
  private clips: Map<string, PackClip>;
  /** o que fazer sozinho, e quando */ private later: { at: number; do: () => void } | null = null;
  constructor(clips: Map<string, PackClip>, room = 30, perMinute = 600) {
    this.clips = clips;
    this.room = room;
    this.gap = 60 / perMinute;
    this.mag = room - 1;
  }
  get rounds() {
    return (this.inside ? this.mag : 0) + (this.chamber ? 1 : 0);
  }
  press() {
    if (this.held) return;
    this.held = true;
    if (this.act) return;
    if (!this.chamber) return this.dry();
    this.next = this.now;
    this.shoot(this.now, this.hold);
  }
  release() {
    this.held = false;
  }
  /** apertou sem munição: o cão bate no vazio e a arma se recarrega */
  private dry() {
    this.held = false;
    this.on('seco', this.now);
    if (!this.later) this.later = { at: this.now + 0.42, do: () => this.reload() };
  }
  private shoot(at: number, gap = this.gap) {
    this.chamber = false;
    if (this.inside && this.mag > 0) {
      this.mag--;
      this.chamber = true;
    }
    this.last = at;
    this.next = at + gap;
    this.shots++;
    this.on('tiro', at);
  }
  /** segundos até o próximo tiro da rajada, ou nada: deixa o som ser marcado antes, na hora exata */
  ahead(): number | null {
    return this.held && !this.act && this.chamber ? Math.max(0, this.next - this.now) : null;
  }
  private start(id: Act) {
    const c = this.clips.get(ACTS[id]);
    if (!c || this.act) return false;
    this.later = null;
    this.act = { id, t: 0, seconds: c.seg };
    return true;
  }
  reload() {
    if (!this.inside) return this.start('poe');
    return this.start(this.chamber ? 'recarga' : 'vazia');
  }
  /** tira ou põe o carregador */
  swap() {
    return this.start(this.inside ? 'tira' : 'poe');
  }
  rack() {
    return this.start('ferrolho');
  }
  private feed() {
    if (this.chamber || !this.inside || this.mag < 1) return;
    this.mag--;
    this.chamber = true;
  }
  private cue(id: Act, name: string, at: number) {
    if (name === 'carregador_solta') this.inside = false;
    if (name === 'carregador_trava') {
      // recarga traz um carregador cheio; pôr de volta devolve o mesmo
      if (id !== 'poe') this.mag = this.room - (this.chamber ? 1 : 0);
      this.inside = true;
    }
    if (name === 'ferrolho_fecha') this.feed();
    this.on(name, at);
  }
  step(dt: number) {
    const was = this.now;
    this.now += dt;
    const a = this.act;
    if (a) {
      const t0 = a.t,
        cues = this.clips.get(ACTS[a.id])!.sinais;
      a.t += dt;
      for (const [t, n] of cues) if (t > t0 && t <= a.t) this.cue(a.id, n, was + t - t0);
      if (a.t >= a.seconds) {
        this.act = null;
        // ferrolho aberto: puxado antes da cinta, a primeira bala entra no próprio disparo
        if (a.id === 'vazia') this.feed();
        this.on('pronto', this.now);
        // pôs o carregador com a câmara vazia: falta puxar o ferrolho
        if (a.id === 'poe' && !this.chamber && this.mag > 0) this.later = { at: this.now + 0.12, do: () => this.rack() };
        this.next = this.now;
      }
    }
    if (this.later && this.now >= this.later.at) {
      const f = this.later.do;
      this.later = null;
      f();
    }
    while (this.held && !this.act && this.now >= this.next) {
      if (!this.chamber) {
        this.dry();
        break;
      }
      this.shoot(this.next);
    }
  }
}
