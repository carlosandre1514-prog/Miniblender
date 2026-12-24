/** Protocolo MCP (JSON-RPC 2.0), sem depender de nada. Serve ao processo local e ao conector na nuvem. */
const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

const PROMPT = {
  name: 'modelar',
  title: 'Modelar em 3D',
  description: 'Cria ou melhora um modelo 3D no Argila, com texturas, conferindo os renders.',
  arguments: [{ name: 'pedido', description: 'O que modelar ou mudar', required: true }],
};

/**
 * @param {{ tools: any[], instructions: string, version: string,
 *   call: (name: string, args: any, o: { signal: AbortSignal, onStep: (s: string) => void }) => Promise<any> }} o
 * @returns {(msg: any, notify?: (m: any) => void) => Promise<any>} resposta, ou null para notificações
 */
export function createHandler({ tools, instructions, version, call }) {
  const running = new Map();
  const ok = (id, result) => ({ jsonrpc: '2.0', id, result });
  const no = (id, code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });

  async function callTool(msg, notify) {
    const { name, arguments: args = {}, _meta } = msg.params ?? {};
    if (!tools.some((t) => t.name === name)) return no(msg.id, -32602, `A ferramenta "${name}" não existe.`);
    const stop = new AbortController(),
      token = _meta?.progressToken;
    let step = 0;
    running.set(msg.id, stop);
    const onStep = (message) =>
      token !== undefined &&
      notify?.({ jsonrpc: '2.0', method: 'notifications/progress', params: { progressToken: token, progress: ++step, message } });
    try {
      return ok(msg.id, await call(name, args, { signal: stop.signal, onStep }));
    } catch (e) {
      return ok(msg.id, { content: [{ type: 'text', text: String(e?.message ?? e) }], isError: true });
    } finally {
      running.delete(msg.id);
    }
  }

  return async function handle(msg, notify) {
    if (Array.isArray(msg)) {
      const R = (await Promise.all(msg.map((m) => handle(m, notify)))).filter(Boolean);
      return R.length ? R : null;
    }
    if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string')
      return msg && 'method' in msg ? no(msg.id, -32600, 'Pedido inválido.') : null;
    if (msg.id === undefined) {
      if (msg.method === 'notifications/cancelled') running.get(msg.params?.requestId)?.abort();
      return null;
    }
    switch (msg.method) {
      case 'initialize': {
        const want = msg.params?.protocolVersion;
        return ok(msg.id, {
          protocolVersion: VERSIONS.includes(want) ? want : VERSIONS[0],
          capabilities: { tools: { listChanged: false }, prompts: { listChanged: false } },
          serverInfo: { name: 'argila', title: 'Argila, estúdio 3D', version },
          instructions,
        });
      }
      case 'ping':
        return ok(msg.id, {});
      case 'tools/list':
        return ok(msg.id, { tools });
      case 'tools/call':
        return callTool(msg, notify);
      case 'prompts/list':
        return ok(msg.id, { prompts: [PROMPT] });
      case 'prompts/get':
        if (msg.params?.name !== PROMPT.name) return no(msg.id, -32602, 'Esse modelo de pedido não existe.');
        return ok(msg.id, {
          description: PROMPT.description,
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: `Use as ferramentas do Argila para isto: ${msg.params.arguments?.pedido ?? ''}\n\nConfira os renders e refine até ficar com acabamento de estúdio.`,
              },
            },
          ],
        });
      case 'resources/list':
        return ok(msg.id, { resources: [] });
      case 'resources/templates/list':
        return ok(msg.id, { resourceTemplates: [] });
      case 'logging/setLevel':
        return ok(msg.id, {});
      default:
        return no(msg.id, -32601, `Método desconhecido: ${msg.method}`);
    }
  };
}

/** resultado da página (texto e imagens em base64) no formato do MCP */
export const toContent = (r) => ({
  content: [
    { type: 'text', text: r.text || 'Pronto.' },
    ...(r.images ?? []).flatMap((i) => [{ type: 'image', data: i.data, mimeType: i.type }]),
  ],
  ...(r.isError ? { isError: true } : {}),
});
