import type { RunIn, RunOut } from './api.ts';
import type { Cooked, Packed } from './pack.ts';

export class RecipeError extends Error {
  line: number;
  constructor(m: string, line = 0) {
    super(m);
    this.line = line;
  }
}
interface Job {
  ok: (v: any) => void;
  no: (e: Error) => void;
  say?: (s: string) => void;
}
class Agent {
  w: Worker;
  jobs = new Map<number, Job>();
  n = 0;
  constructor(human: string) {
    this.w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module', name: 'argila' });
    this.w.onmessage = (e) => {
      const { id, say, ok, err } = e.data,
        j = this.jobs.get(id);
      if (!j) return;
      if (say !== undefined) return j.say?.(say);
      this.jobs.delete(id);
      err ? j.no(Object.assign(new RecipeError(err.message, err.line), { kind: err.kind })) : j.ok(ok);
    };
    this.w.onerror = (e) => {
      const m = new Error('O motor parou: ' + (e.message || 'não foi possível iniciar o processo de cálculo.'));
      this.jobs.forEach((j) => j.no(m));
      this.jobs.clear();
    };
    void this.call('init', { human });
  }
  call(op: string, data: any, say?: (s: string) => void): Promise<any> {
    const id = ++this.n;
    return new Promise((ok, no) => {
      this.jobs.set(id, { ok, no, say });
      this.w.postMessage({ id, op, data });
    });
  }
  kill(m: string) {
    this.w.terminate();
    const e = new Error(m);
    e.name = 'AbortError';
    this.jobs.forEach((j) => j.no(e));
    this.jobs.clear();
  }
}
/** linha do erro de sintaxe: um processo vazio tenta ler o código e devolve a posição */
export function locateSyntax(code: string): Promise<{ line: number; message: string } | null> {
  return new Promise((done) => {
    const u = URL.createObjectURL(new Blob([`async function _(){\n${code}\n}`], { type: 'text/javascript' })),
      w = new Worker(u),
      end = (r: any) => {
        w.terminate();
        URL.revokeObjectURL(u);
        done(r);
      };
    w.onerror = (e) => {
      e.preventDefault();
      end(e.lineno ? { line: e.lineno - 1, message: (e.message || '').replace(/^Uncaught SyntaxError: /, '') } : null);
    };
    setTimeout(() => end(null), 1500);
  });
}

/** Lado da página: um processo para receitas (pode ser interrompido) e alguns para preparar malhas. */
export class Runtime {
  human: string;
  private runner: Agent | null = null;
  private pool: Agent[] = [];
  private size: number;
  private cooked = new Map<string, Promise<Cooked>>();
  private busy = false;
  constructor(o: { human: string; pool?: number }) {
    this.human = o.human;
    this.size = o.pool ?? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
  }
  get running() {
    return this.busy;
  }
  async run(inp: RunIn, o: { say?: (s: string) => void; signal?: AbortSignal; timeout?: number } = {}): Promise<RunOut> {
    if (this.busy) this.stop('Nova execução pedida.');
    this.runner ??= new Agent(this.human);
    const me = this.runner;
    this.busy = true;
    const stop = (m: string) => {
        if (this.runner === me) this.runner = null;
        me.kill(m);
      },
      t = setTimeout(
        () =>
          stop(
            `A receita passou de ${Math.round((o.timeout ?? 180000) / 1000)} s e foi interrompida. Procure laços sem fim ou detalhe alto demais.`,
          ),
        o.timeout ?? 180000,
      ),
      ab = () => stop('Interrompido.');
    o.signal?.addEventListener('abort', ab);
    try {
      return await me.call('run', inp, o.say);
    } catch (e: any) {
      if (e?.kind === 'syntax') {
        const s = await locateSyntax(inp.code);
        throw new RecipeError(s ? `Erro de sintaxe: ${s.message}` : e.message, s?.line ?? 0);
      }
      throw e;
    } finally {
      clearTimeout(t);
      o.signal?.removeEventListener('abort', ab);
      if (this.runner === me || !this.runner) this.busy = false;
    }
  }
  stop(m = 'Interrompido.') {
    const r = this.runner;
    this.runner = null;
    this.busy = false;
    r?.kill(m);
  }
  /** o processo mais livre */
  private agent(): Agent {
    let a = this.pool.find((q) => !q.jobs.size);
    if (!a && this.pool.length < this.size) this.pool.push((a = new Agent(this.human)));
    return a ?? this.pool.reduce((x, y) => (y.jobs.size < x.jobs.size ? y : x));
  }
  get workers() {
    return this.size;
  }
  /** uma tarefa para quem estiver livre */
  task<T>(op: string, data: any, say?: (s: string) => void): Promise<T> {
    return this.agent().call(op, data, say);
  }
  /** a mesma tarefa para todos os processos */
  all<T>(op: string, data: any): Promise<T[]> {
    while (this.pool.length < this.size) this.pool.push(new Agent(this.human));
    return Promise.all(this.pool.map((a) => a.call(op, data)));
  }
  cook(id: string, p: Packed): Promise<Cooked> {
    let c = this.cooked.get(id);
    if (!c) {
      c = this.agent().call('cook', p);
      this.cooked.set(id, c);
      c.catch(() => this.cooked.delete(id));
    }
    return c;
  }
  /** esquece preparos que não são mais usados */
  prune(keep: Set<string>) {
    for (const k of this.cooked.keys()) if (!keep.has(k)) this.cooked.delete(k);
  }
}
