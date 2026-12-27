/** Cabine de som: guarda os sons já calculados, toca pelo alto-falante e entrega as gravações trazidas para o projeto. */
import { digest } from '../runtime/pack.ts';
import { RATE, type Sound, type Take } from './engine.ts';

/** um som tocando agora */
export interface Voice {
  /** segundos desde o começo, dentro do som */ at: () => number;
  stop: () => void;
  done: Promise<void>;
}
interface Slot {
  p: Promise<Take>;
  take: Take | null;
  buf: AudioBuffer | null;
  size: number;
  used: number;
}
/** memória máxima para sons prontos */
const ROOM = 160e6;
/** o que muda o resultado: nome, nota e acontecimentos não contam */
const recipe = (s: Sound): string => {
  const { nome: _a, nota: _b, quando: _c, variacoes: _d, ...q } = s;
  return JSON.stringify(q);
};
export class Booth {
  private bank = new Map<string, Slot>();
  private voices = new Set<{ stop: () => void }>();
  private ctx: AudioContext | null = null;
  private out: AudioNode | null = null;
  private tick = 0;
  private rest = 0;
  private make: (s: Sound, variation: number) => Promise<Take>;
  constructor(make: (s: Sound, variation: number) => Promise<Take>) {
    this.make = make;
  }
  private key = (s: Sound, v: number) => `${v}|${digest([recipe(s)])}`;
  /** o som pronto, calculado uma vez só */
  take(s: Sound, v = 0): Promise<Take> {
    const k = this.key(s, v);
    let q = this.bank.get(k);
    if (!q) {
      const p = this.make(s, v),
        n: Slot = { p, take: null, buf: null, size: 0, used: ++this.tick };
      q = n;
      this.bank.set(k, n);
      p.then(
        (t) => {
          n.take = t;
          n.size = t.ch[0].length * 8;
          this.trim();
        },
        () => this.bank.delete(k),
      );
    }
    q.used = ++this.tick;
    return q.p;
  }
  /** já calculado? devolve na hora, ou nada */
  ready(s: Sound, v = 0): Take | null {
    return this.bank.get(this.key(s, v))?.take ?? null;
  }
  private trim() {
    let all = 0;
    for (const q of this.bank.values()) all += q.size;
    if (all < ROOM) return;
    for (const [k, q] of [...this.bank].sort((a, b) => a[1].used - b[1].used)) {
      if (all < ROOM * 0.7) return;
      if (!q.take) continue;
      all -= q.size;
      this.bank.delete(k);
    }
  }
  /** liga o alto-falante. O navegador só deixa dentro de um toque ou clique */
  unlock(): AudioContext | null {
    if (typeof AudioContext === 'undefined') return null;
    if (!this.ctx) {
      this.ctx = new AudioContext({ latencyHint: 'interactive' });
      const c = this.ctx.createDynamicsCompressor(),
        g = this.ctx.createGain();
      // vários tiros juntos passam do teto: segura só o que estouraria
      c.threshold.value = -3;
      c.knee.value = 3;
      c.ratio.value = 14;
      c.attack.value = 0.001;
      c.release.value = 0.08;
      g.gain.value = 0.9;
      g.connect(c).connect(this.ctx.destination);
      this.out = g;
    }
    clearTimeout(this.rest);
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    return this.ctx;
  }
  /** parado há um tempo: devolve o aparelho de som, que gasta bateria */
  private nap() {
    clearTimeout(this.rest);
    this.rest = setTimeout(() => {
      if (!this.voices.size && this.ctx?.state === 'running') void this.ctx.suspend().catch(() => {});
    }, 30000) as any;
  }
  /** toca um som já pronto; na hora, sem espera */
  sing(t: Take, o: { gain?: number; loop?: boolean; from?: number; key?: string } = {}): Voice | null {
    const c = this.unlock();
    if (!c || !t.ch[0].length) return null;
    const slot = [...this.bank.values()].find((q) => q.take === t);
    let b = slot?.buf ?? null;
    if (!b) {
      b = c.createBuffer(2, t.ch[0].length, t.rate || RATE);
      b.copyToChannel(t.ch[0] as Float32Array<ArrayBuffer>, 0);
      b.copyToChannel(t.ch[1] as Float32Array<ArrayBuffer>, 1);
      if (slot) slot.buf = b;
    }
    const n = c.createBufferSource(),
      g = c.createGain(),
      loop = o.loop ?? t.loop,
      from = Math.min(o.from ?? 0, b.duration - 0.001);
    n.buffer = b;
    n.loop = loop;
    g.gain.value = o.gain ?? 1;
    n.connect(g).connect(this.out!);
    const t0 = c.currentTime;
    n.start(t0, Math.max(0, from));
    let end = () => {};
    const done = new Promise<void>((ok) => (end = ok)),
      v = {
        at: () => {
          const x = c.currentTime - t0 + from;
          return loop ? x % b!.duration : Math.min(x, b!.duration);
        },
        stop: () => {
          // corte seco estala: apaga em poucos milésimos
          g.gain.setTargetAtTime(0, c.currentTime, 0.008);
          try {
            n.stop(c.currentTime + 0.05);
          } catch {
            /* já parou */
          }
        },
        done,
      };
    this.voices.add(v);
    n.onended = () => {
      g.disconnect();
      this.voices.delete(v);
      this.nap();
      end();
    };
    return v;
  }
  /** calcula, se preciso, e toca */
  async play(s: Sound, o: { variation?: number; gain?: number; loop?: boolean; from?: number } = {}): Promise<Voice | null> {
    this.unlock();
    return this.sing(await this.take(s, o.variation ?? 0), o);
  }
  hush() {
    for (const v of [...this.voices]) v.stop();
  }
}
/** gravação em qualquer formato que o navegador abra → um canal, 48 mil amostras por segundo */
export async function decodeAudio(data: Uint8Array): Promise<Float32Array> {
  const c = new OfflineAudioContext(1, 1, RATE);
  let b: AudioBuffer;
  try {
    b = await c.decodeAudioData(data.slice().buffer as ArrayBuffer);
  } catch {
    throw new Error('Este navegador não abriu a gravação. Tente em WAV, MP3, OGG ou M4A.');
  }
  const x = new Float32Array(b.length);
  for (let k = 0; k < b.numberOfChannels; k++) {
    const y = b.getChannelData(k);
    for (let i = 0; i < x.length; i++) x[i] += y[i] / b.numberOfChannels;
  }
  return x;
}
