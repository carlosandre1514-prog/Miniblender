#!/usr/bin/env node
/**
 * Conector local da Forja.
 *
 *   node mcp/server.mjs              fala MCP por stdio e abre o estúdio em http://127.0.0.1:7707
 *   node mcp/server.mjs --http       só o servidor web, com MCP em http://127.0.0.1:7707/mcp
 *
 * Opções: --porta N · --invisivel (não abre janela) · --pasta DIR (onde gravar exportações) · --app URL (usa o Vite em desenvolvimento)
 */
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { basename, dirname, extname, isAbsolute, join, normalize, resolve, sep } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { INSTRUCTIONS, toolDefs } from '../src/claude/defs.mjs';
import { hasScreen, openHidden, openVisible } from './browser.mjs';
import { createHandler, toContent } from './protocol.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)),
  ROOT = join(HERE, '..'),
  DIST = join(ROOT, 'dist'),
  VERSION = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;
const argv = process.argv.slice(2),
  flag = (n) => argv.includes('--' + n),
  opt = (n, d) => (flag(n) ? argv[argv.indexOf('--' + n) + 1] : d);
const PORT = Number(opt('porta', process.env.FORJA_PORTA ?? process.env.ARGILA_PORTA ?? 7707)),
  OUT = resolve(opt('pasta', process.env.FORJA_PASTA ?? process.env.ARGILA_PASTA ?? join(homedir(), 'Forja'))),
  APP = opt('app', ''),
  HIDDEN = flag('invisivel'),
  URL_ = `http://127.0.0.1:${PORT}`,
  KEY = randomBytes(18).toString('base64url');
// o stdout é do protocolo: qualquer aviso vai para o stderr
const say = (...a) => console.error('[forja]', ...a);

/* ---------- páginas ligadas ---------- */
/** @type {Map<string, { res: any, visible: boolean, seen: number }>} */
const pages = new Map();
/** @type {Map<string, { ok: Function, no: Function, step: Function, page: string }>} */
const calls = new Map();
/** @type {Map<string, { data: Buffer, name: string, type: string }>} */
const files = new Map();
let waiting = [],
  closeHidden = null;

const best = () => [...pages].sort((a, b) => Number(b[1].visible) - Number(a[1].visible) || b[1].seen - a[1].seen)[0];
const until = (ms) =>
  new Promise((ok) => {
    if (pages.size) return ok(true);
    const t = setTimeout(() => ok(false), ms);
    waiting.push(() => (clearTimeout(t), ok(true)));
  });

let opening = null;
/** garante uma página aberta */
function page() {
  if (pages.size) return Promise.resolve(best());
  return (opening ??= (async () => {
    try {
      await build();
      if (!HIDDEN && hasScreen()) {
        openVisible(URL_);
        if (await until(12000)) return best();
      }
      closeHidden?.();
      closeHidden = openHidden(URL_ + '/?vazio&invisivel');
      if (!closeHidden)
        throw new Error(
          `Nenhuma página da Forja está aberta e não achei um Chrome para abrir sozinho. Abra ${URL_} no navegador e tente de novo.`,
        );
      if (await until(30000)) return best();
      throw new Error(`A página da Forja não respondeu. Abra ${URL_} no navegador e tente de novo.`);
    } finally {
      opening = null;
    }
  })());
}
/** na primeira vez, prepara os arquivos do site */
function build() {
  if (APP || existsSync(join(DIST, 'index.html'))) return;
  const vite = join(ROOT, 'node_modules/vite/bin/vite.js');
  if (!existsSync(vite)) throw new Error(`Falta preparar a Forja: rode "npm install" em ${ROOT}.`);
  say('preparando os arquivos do site (só na primeira vez)');
  return new Promise((ok, no) => {
    const p = spawn(process.execPath, [vite, 'build'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
    p.on('exit', (c) => (c ? no(new Error('A preparação do site falhou.')) : ok()));
  });
}

/* ---------- arquivos do computador ---------- */
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
};
const PICS = ['.png', '.jpg', '.jpeg', '.webp', '.gif'],
  MODELS = ['.glb', '.gltf', '.obj', '.fbx', '.stl', '.ply', '.forja', '.argila', '.zip'];
const local = (p) => {
  const q = p.startsWith('~') ? join(homedir(), p.slice(1)) : p;
  return isAbsolute(q) ? q : resolve(q);
};
/** põe um arquivo local ao alcance da página, por um endereço que só ela conhece */
function lend(path, accept) {
  const p = local(path),
    ext = extname(p).toLowerCase();
  if (!accept.includes(ext)) throw new Error(`Não abro "${ext || 'sem extensão'}" aqui. Aceitos: ${accept.join(', ')}.`);
  if (!existsSync(p) || !statSync(p).isFile()) throw new Error(`O arquivo ${p} não existe.`);
  if (statSync(p).size > 300 * 1048576) throw new Error('O arquivo passa de 300 MB.');
  const ref = randomBytes(12).toString('hex');
  files.set(ref, { data: readFileSync(p), name: basename(p), type: TYPES[ext] ?? 'application/octet-stream' });
  setTimeout(() => files.delete(ref), 600000).unref();
  return { ref, nome: basename(p) };
}
/** grava uma exportação sem passar por cima de nada */
function save(want, f) {
  const p = want ? local(want) : OUT,
    dir = !want || /[\\/]$/.test(want) || (existsSync(p) && statSync(p).isDirectory()) || !extname(p),
    name = f.name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_'),
    to = dir ? join(p, name) : p,
    ext = extname(to);
  mkdirSync(dirname(to), { recursive: true });
  let out = to;
  for (let i = 2; existsSync(out); i++) out = `${to.slice(0, to.length - ext.length)}-${i}${ext}`;
  writeFileSync(out, f.data);
  return out;
}

/* ---------- chamada de ferramenta ---------- */
async function call(name, args, { signal, onStep }) {
  const { caminho, ...rest } = args ?? {};
  let send = args ?? {};
  if (caminho && name === 'importar') send = { ...args, arquivo: lend(caminho, MODELS) };
  if (caminho && name === 'referencia') send = { ...args, arquivo: lend(caminho, PICS) };
  if (name === 'exportar') send = rest;
  const [pid, pg] = await page(),
    id = randomBytes(9).toString('hex');
  const r = await new Promise((ok, no) => {
    const stop = (m) => {
      calls.delete(id);
      no(new Error(m));
    };
    calls.set(id, { ok, no: stop, step: onStep, page: pid });
    signal?.addEventListener('abort', () => {
      emit(pg, { parar: id });
      stop('Interrompido.');
    });
    emit(pg, { id, ferramenta: name, argumentos: send });
  });
  calls.delete(id);
  for (const f of r.files ?? []) {
    const q = files.get(f.ref);
    if (!q) continue;
    files.delete(f.ref);
    r.text += `\nGravado em ${save(name === 'exportar' ? caminho : '', { ...q, name: f.name })}`;
  }
  return toContent(r);
}
const emit = (pg, o) => pg.res.write(`data: ${JSON.stringify(o)}\n\n`);

/* ---------- servidor web ---------- */
const body = (req, max) =>
  new Promise((ok, no) => {
    const L = [];
    let n = 0;
    req.on('data', (c) => {
      n += c.length;
      if (n > max) {
        no(new Error('grande demais'));
        req.destroy();
      } else L.push(c);
    });
    req.on('end', () => ok(Buffer.concat(L)));
    req.on('error', no);
  });
const reply = (res, code, data, type = 'application/json') => {
  res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  res.end(typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data));
};
/** só esta máquina, e só páginas servidas daqui: impede que outro site aberto no navegador comande o estúdio */
function trusted(req) {
  const host = req.headers.host ?? '',
    from = req.headers.origin;
  if (!['127.0.0.1', 'localhost'].some((h) => host === `${h}:${PORT}`)) return false;
  return !from || from === `http://${host}`;
}
const POLICY =
  "default-src 'self' blob: data:; script-src 'self' blob: 'unsafe-eval' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self' blob: data: https://api.anthropic.com; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'";
const inject = (html) => html.replace('</title>', `</title><meta name="forja-ponte" content="${KEY}">`);

async function site(req, res, path) {
  if (APP) {
    const up = await fetch(new URL(req.url, APP), { headers: { accept: req.headers.accept ?? '*/*' } }),
      type = up.headers.get('content-type') ?? 'application/octet-stream';
    const data = Buffer.from(await up.arrayBuffer());
    return reply(res, up.status, path === '/' ? inject(data.toString('utf8')) : data, type);
  }
  await build();
  const file = normalize(join(DIST, path === '/' ? 'index.html' : decodeURIComponent(path)));
  if (!file.startsWith(DIST + sep) || !existsSync(file) || !statSync(file).isFile())
    return reply(res, 404, 'Não encontrado', 'text/plain; charset=utf-8');
  const type = TYPES[extname(file)] ?? 'application/octet-stream',
    head = {
      'content-type': type,
      'x-content-type-options': 'nosniff',
      'content-security-policy': POLICY,
      'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    };
  if (file.endsWith('index.html')) {
    res.writeHead(200, head);
    return res.end(inject(readFileSync(file, 'utf8')));
  }
  res.writeHead(200, head);
  createReadStream(file).pipe(res);
}

/** rotas usadas pela página aberta */
async function bridge(req, res, url) {
  const [, , what, id] = url.pathname.split('/');
  if (what === 'quem') return reply(res, 200, { nome: 'forja', versao: VERSION });
  if ((url.searchParams.get('chave') ?? req.headers['x-chave']) !== KEY) return reply(res, 403, { erro: 'chave' });
  if (req.method === 'GET' && what === 'eventos') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
    res.write('retry: 1500\n\n');
    pages.set(id, { res, visible: true, seen: Date.now() });
    waiting.splice(0).forEach((f) => f());
    const beat = setInterval(() => res.write(': vivo\n\n'), 15000);
    return req.on('close', () => {
      clearInterval(beat);
      if (pages.get(id)?.res === res) pages.delete(id);
      for (const c of [...calls.values()]) if (c.page === id) c.no('A página da Forja foi fechada ou recarregada durante o trabalho.');
    });
  }
  if (req.method === 'GET' && what === 'arquivo') {
    const f = files.get(id);
    files.delete(id);
    return f ? reply(res, 200, f.data, f.type) : reply(res, 404, { erro: 'arquivo' });
  }
  if (req.method !== 'POST') return reply(res, 405, { erro: 'método' });
  const data = await body(req, 600 * 1048576);
  if (what === 'arquivo') {
    const ref = randomBytes(12).toString('hex');
    files.set(ref, { data, name: '', type: req.headers['content-type'] });
    return reply(res, 200, { ref });
  }
  const j = JSON.parse(data.toString('utf8') || '{}');
  if (what === 'estado') Object.assign(pages.get(id) ?? {}, { visible: !!j.visivel, seen: Date.now() });
  else if (what === 'passo') calls.get(id)?.step(j.texto);
  else if (what === 'resposta') calls.get(id)?.ok(j);
  else return reply(res, 404, { erro: 'rota' });
  reply(res, 200, {});
}

const tools = toolDefs(JSON.parse(readFileSync(join(ROOT, 'src/claude/tools.json'), 'utf8')), 'mcp');
const handler = (c) => createHandler({ tools, instructions: INSTRUCTIONS, version: VERSION, call: c });

/** MCP por HTTP (Streamable HTTP, sem sessão) */
const web = handler(call);
async function mcp(req, res) {
  if (req.method !== 'POST') return reply(res, 405, { erro: 'Use POST.' });
  let msg;
  try {
    msg = JSON.parse((await body(req, 32 * 1048576)).toString('utf8'));
  } catch {
    return reply(res, 400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido.' } });
  }
  const stream = /text\/event-stream/.test(req.headers.accept ?? '') && [msg].flat().some((m) => m?.method === 'tools/call');
  if (!stream) {
    const r = await web(msg);
    return r ? reply(res, 200, r) : (res.writeHead(202), res.end());
  }
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
  const out = (m) => res.write(`event: message\ndata: ${JSON.stringify(m)}\n\n`),
    beat = setInterval(() => res.write(': vivo\n\n'), 10000);
  try {
    out(await web(msg, out));
  } finally {
    clearInterval(beat);
    res.end();
  }
}

const server = createServer((req, res) => {
  if (!trusted(req)) return reply(res, 403, { erro: 'origem' });
  const url = new URL(req.url, URL_),
    p = url.pathname;
  const run =
    p === '/mcp'
      ? mcp(req, res)
      : p.startsWith('/ponte/')
        ? bridge(req, res, url)
        : req.method === 'GET' || req.method === 'HEAD'
          ? site(req, res, p)
          : reply(res, 405, { erro: 'método' });
  Promise.resolve(run).catch((e) => (res.headersSent ? res.end() : reply(res, 500, { erro: String(e.message) })));
});

/* ---------- início ---------- */
const listen = () =>
  new Promise((ok, no) => {
    server.once('error', no);
    server.listen(PORT, '127.0.0.1', () => {
      server.off('error', no);
      ok(true);
    });
  });
/** outra conversa já abriu a Forja nesta porta: usa o mesmo estúdio */
const forward = async (name, args, { signal }) => {
  const r = await fetch(`${URL_}/mcp`, {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
  }).catch(() => null);
  if (!r) {
    // quem tinha a porta saiu: assume o lugar
    await listen();
    active = call;
    return call(name, args, { signal, onStep: () => {} });
  }
  const j = await r.json();
  if (j.error) throw new Error(j.error.message);
  return j.result;
};
let active = call;
try {
  await listen();
  say(`estúdio em ${URL_}`);
} catch (e) {
  const who =
    e.code === 'EADDRINUSE'
      ? await fetch(`${URL_}/ponte/quem`).then(
          (r) => r.json(),
          () => null,
        )
      : null;
  if (who?.nome !== 'forja') {
    say(e.code === 'EADDRINUSE' ? `a porta ${PORT} está ocupada por outro programa; escolha outra com --porta` : e.message);
    process.exit(1);
  }
  say('usando o estúdio que já está aberto');
  active = forward;
}
const bye = () => {
  closeHidden?.();
  process.exit(0);
};
process.on('SIGINT', bye);
process.on('SIGTERM', bye);

if (!flag('http')) {
  const talk = handler((...a) => active(...a)),
    write = (m) => process.stdout.write(JSON.stringify(m) + '\n');
  const lines = createInterface({ input: process.stdin });
  lines.on('line', async (l) => {
    if (!l.trim()) return;
    let m;
    try {
      m = JSON.parse(l);
    } catch {
      return write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido.' } });
    }
    const r = await talk(m, write);
    if (r) write(r);
  });
  lines.on('close', bye);
}
