/** Ligação com o conector local (mcp/server.mjs): recebe os pedidos do Claude, executa aqui e devolve o resultado. */
import { signal } from '@preact/signals';
import type { Studio } from '../doc/studio.ts';
import { type ToolResult, callTool, toolTitle } from './tools.ts';
import { addStep } from './log.ts';

interface Ask {
  id?: string;
  ferramenta: string;
  argumentos: Record<string, any>;
  parar?: string;
}
/** 'fora' = esta página não veio do conector */
export const link = signal<'fora' | 'ligado' | 'caiu'>('fora');

const base64 = (b: Blob): Promise<string> =>
  new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(',')[1] ?? '');
    r.onerror = () => no(r.error);
    r.readAsDataURL(b);
  });

/** ready: quando o projeto inicial terminou de abrir; só então os pedidos começam */
export function startBridge(s: Studio, ready: Promise<unknown>) {
  const key = document.querySelector<HTMLMetaElement>('meta[name="argila-ponte"]')?.content;
  if (!key) return;
  const me = Math.random().toString(36).slice(2),
    running = new Map<string, AbortController>();
  const post = (path: string, body: BodyInit, type = 'application/json') =>
    fetch(`/ponte/${path}`, { method: 'POST', headers: { 'content-type': type, 'x-chave': key }, body });
  let queue = ready.catch(() => {});

  async function answer(q: Ask) {
    const stop = new AbortController(),
      id = q.id!;
    running.set(id, stop);
    const args = { ...q.argumentos };
    let r: ToolResult;
    const step = addStep(toolTitle(q.ferramenta), args.rotulo ?? args.nome ?? '');
    try {
      if (args.arquivo) {
        const { ref, nome } = args.arquivo,
          f = await fetch(`/ponte/arquivo/${ref}`, { headers: { 'x-chave': key! } });
        if (!f.ok) throw new Error('O arquivo não chegou à página.');
        const b = await f.blob();
        args.arquivo = new File([b], nome, { type: b.type });
      }
      r = await callTool(s, q.ferramenta, args, {
        signal: stop.signal,
        onStep: (t) => void post(`passo/${id}`, JSON.stringify({ texto: t })).catch(() => {}),
      });
    } catch (e: any) {
      r = { text: String(e?.message ?? e), isError: true };
    }
    running.delete(id);
    step.done(r);
    const images = await Promise.all(
        (r.images ?? []).map(async (i) => ({ label: i.label, type: i.blob.type, data: await base64(i.blob) })),
      ),
      files: { name: string; ref: string }[] = [];
    for (const f of r.files ?? [])
      files.push({ name: f.name, ref: (await (await post('arquivo', f.data as BodyInit, f.type)).json()).ref });
    await post(`resposta/${id}`, JSON.stringify({ text: r.text, isError: r.isError, images, files }));
  }

  const es = new EventSource(`/ponte/eventos/${me}?chave=${encodeURIComponent(key)}`);
  es.onopen = () => {
    link.value = 'ligado';
    state();
  };
  es.onerror = () => (link.value = 'caiu');
  es.onmessage = (e) => {
    const q = JSON.parse(e.data) as Ask;
    if (q.parar) return running.get(q.parar)?.abort();
    queue = queue.then(() => answer(q)).catch(() => {});
  };
  const state = () => void post(`estado/${me}`, JSON.stringify({ visivel: document.visibilityState === 'visible' })).catch(() => {});
  document.addEventListener('visibilitychange', state);
  addEventListener('focus', state);
}
