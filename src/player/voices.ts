/** Sons prontos de um pacote: abre os arquivos, acerta o começo de cada um e toca na hora marcada. */
import type { PackSound } from './pack.ts';

export interface Playing {
  stop: (fade?: number) => void;
  gain: AudioParam;
  rate: AudioParam;
}
interface Take {
  b: AudioBuffer;
  /** silêncio que a compressão pôs na frente */ skip: number;
}
export class Voices {
  private bank = new Map<string, Take[]>();
  private last = new Map<string, number>();
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private out: GainNode | null = null;
  private wet: GainNode | null = null;
  private off = false;
  private list: PackSound[];
  /** eco do lugar: segundos e quanto entra */ hall: { seconds: number; level: number };
  constructor(list: PackSound[], hall = { seconds: 0, level: 0 }) {
    this.list = [...list];
    this.hall = hall;
  }
  /** mais sons no mesmo alto-falante; os que ele já conhece ficam como estão */
  learn(more: PackSound[]) {
    for (const s of more) if (!this.list.some((q) => q.nome === s.nome)) this.list.push(s);
  }
  /** solta as gravações de um som; abrir os arquivos de novo traz de volta */
  forget(name: string) {
    this.bank.delete(name);
    this.last.delete(name);
  }
  /** transforma um arquivo em som pronto; pode ser antes do primeiro toque na tela */
  async open(file: string, data: ArrayBuffer): Promise<void> {
    const s = this.list.find((q) => q.arquivos.includes(file));
    if (!s) return;
    const b = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(data),
      x = b.getChannelData(0);
    let top = 0,
      at = 0;
    for (const v of x) top = Math.max(top, Math.abs(v));
    while (at < x.length && Math.abs(x[at]) <= top * 0.2) at++;
    const l = this.bank.get(s.nome) ?? [];
    l.push({ b, skip: Math.max(0, at / b.sampleRate - s.ataque) });
    this.bank.set(s.nome, l);
  }
  has(name: string) {
    return !!this.bank.get(name)?.length;
  }
  /** liga o alto-falante. O navegador só deixa dentro de um toque */
  unlock(): boolean {
    if (typeof AudioContext === 'undefined') return false;
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext({ latencyHint: 'interactive' })),
        k = c.createDynamicsCompressor();
      // vários tiros juntos passam do teto: segura só o que estouraria
      k.threshold.value = -3;
      k.knee.value = 3;
      k.ratio.value = 14;
      k.attack.value = 0.001;
      k.release.value = 0.08;
      this.out = c.createGain();
      this.out.gain.value = this.off ? 0 : 0.9;
      this.bus = c.createGain();
      this.bus.connect(k).connect(this.out).connect(c.destination);
      if (this.hall.level > 0) {
        const v = c.createConvolver();
        v.buffer = cave(c, this.hall.seconds);
        this.wet = c.createGain();
        this.wet.gain.value = this.hall.level;
        this.wet.connect(v).connect(k);
      }
    }
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    return true;
  }
  /** a pessoa já tocou na tela e o som pode sair */
  get awake() {
    return !!this.ctx;
  }
  sleep(yes: boolean) {
    if (!this.ctx) return;
    void (yes ? this.ctx.suspend() : this.ctx.resume()).catch(() => {});
  }
  get mute() {
    return this.off;
  }
  set mute(v: boolean) {
    this.off = v;
    if (this.ctx) this.out!.gain.setTargetAtTime(v ? 0 : 0.9, this.ctx.currentTime, 0.015);
  }
  /** toca daqui a `wait` segundos, sem repetir a mesma gravação duas vezes seguidas */
  play(name: string, o: { wait?: number; gain?: number; rate?: number; loop?: boolean; pan?: number; echo?: number } = {}): Playing | null {
    const c = this.ctx,
      l = this.bank.get(name);
    if (!c || !l?.length) return null;
    const was = this.last.get(name) ?? -1;
    let i = Math.floor(Math.random() * l.length);
    if (i === was && l.length > 1) i = (i + 1 + Math.floor(Math.random() * (l.length - 1))) % l.length;
    this.last.set(name, i);
    const { b, skip } = l[i],
      n = c.createBufferSource(),
      g = c.createGain(),
      p = o.pan && c.createStereoPanner ? c.createStereoPanner() : null,
      at = c.currentTime + Math.max(0, o.wait ?? 0);
    n.buffer = b;
    n.playbackRate.value = o.rate ?? 1;
    n.loop = !!o.loop;
    if (o.loop) {
      const s = this.list.find((q) => q.nome === name)!;
      n.loopStart = skip;
      n.loopEnd = Math.min(b.duration, skip + s.seg);
    }
    g.gain.value = o.gain ?? 1;
    n.connect(g);
    const end = p ? g.connect(p) : g;
    if (p) p.pan.value = Math.max(-1, Math.min(1, o.pan!));
    end.connect(this.bus!);
    let e: GainNode | null = null;
    if (this.wet && (o.echo ?? 1) > 0) {
      e = c.createGain();
      e.gain.value = o.echo ?? 1;
      end.connect(e).connect(this.wet);
    }
    n.start(at, skip);
    n.onended = () => {
      g.disconnect();
      p?.disconnect();
      e?.disconnect();
    };
    return {
      gain: g.gain,
      rate: n.playbackRate,
      stop: (fade = 0.01) => {
        // corte seco estala: apaga em poucos milésimos
        g.gain.setTargetAtTime(0, c.currentTime, fade);
        try {
          n.stop(c.currentTime + fade * 6);
        } catch {
          /* já parou */
        }
      },
    };
  }
}
/** resposta de uma caverna de pedra: primeiros ecos soltos e uma cauda que perde o agudo antes do grave */
function cave(c: BaseAudioContext, seconds: number): AudioBuffer {
  const n = Math.floor(c.sampleRate * seconds),
    b = c.createBuffer(2, n, c.sampleRate);
  let s = 9871;
  const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let k = 0; k < 2; k++) {
    const x = b.getChannelData(k);
    let lo = 0;
    for (let i = 0; i < n; i++) {
      const t = i / c.sampleRate,
        // corta o agudo cada vez mais cedo
        f = 1 - Math.exp((-2 * Math.PI * (700 + 5200 * Math.exp(-t * 5))) / c.sampleRate);
      lo += (r() * 2 - 1 - lo) * f;
      x[i] = lo * Math.exp((-6.9 * t) / seconds) * Math.min(1, Math.max(0, t - 0.012) / 0.03);
    }
    for (let e = 0; e < 9; e++) {
      const t = 0.011 + 0.075 * ((e + r()) / 9),
        g = (0.5 * Math.exp(-t * 14) * (r() > 0.5 ? 1 : -1)) / (1 + e * 0.15),
        w = 6 + Math.floor(r() * 14),
        i0 = Math.floor(t * c.sampleRate);
      for (let i = 0; i < w * 4 && i0 + i < n; i++) x[i0 + i] += g * Math.exp(-i / w);
    }
  }
  // mesma energia para qualquer duração
  let p = 0;
  const x = b.getChannelData(0);
  for (const v of x) p += v * v;
  const g = 1 / Math.sqrt(p || 1);
  for (let k = 0; k < 2; k++) {
    const y = b.getChannelData(k);
    for (let i = 0; i < n; i++) y[i] *= g;
  }
  return b;
}
