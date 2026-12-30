import { copyFileSync, cpSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { ARMAS } from './armas.ts';

/* ARMA=m4a1esmeralda npx vite build -c vitrine/vite.config.ts : a página de uma arma, em dist-vitrine-<id>. Sem ARMA, a do Dragão de Cristal, em dist-vitrine */
const ARMA = process.env.ARMA ?? 'akcristal',
  E = ARMAS[ARMA];
if (!E) throw new Error(`O estande não conhece a arma ${ARMA}. Conhece: ${Object.keys(ARMAS).join(', ')}`);
const aqui = fileURLToPath(new URL('.', import.meta.url)),
  saida = join(aqui, ARMA === 'akcristal' ? '../dist-vitrine' : `../dist-vitrine-${ARMA}`),
  basis = join(aqui, '../node_modules/three/examples/jsm/libs/basis'),
  pesos: Record<string, number> = {},
  soma = (dir: string, nome = '') => {
    for (const f of readdirSync(join(dir, nome), { withFileTypes: true }))
      f.isDirectory() ? soma(dir, join(nome, f.name)) : (pesos[join(nome, f.name)] = statSync(join(dir, nome, f.name)).size);
  };
soma(join(aqui, 'dados'), ARMA);
/** o pacote da arma e o descompressor de texturas vão soltos, ao lado da página */
const soltos = (): Plugin => ({
  name: 'vitrine-soltos',
  apply: 'build',
  closeBundle() {
    const out = saida;
    cpSync(join(aqui, 'dados', ARMA), join(out, 'dados', ARMA), { recursive: true });
    mkdirSync(join(out, 'basis'), { recursive: true });
    for (const f of ['basis_transcoder.js', 'basis_transcoder.wasm']) copyFileSync(join(basis, f), join(out, 'basis', f));
  },
});
/** na bancada, o descompressor sai direto da biblioteca */
const bancada = (): Plugin => ({
  name: 'vitrine-basis',
  apply: 'serve',
  configureServer(s) {
    s.middlewares.use((q, r, next) => {
      const f = /^\/basis\/(basis_transcoder\.(js|wasm))/.exec(q.url ?? '');
      if (!f) return next();
      r.setHeader('Content-Type', f[2] === 'js' ? 'text/javascript' : 'application/wasm');
      import('node:fs').then((fs) => fs.createReadStream(join(basis, f[1])).pipe(r));
    });
  },
});
/** nome, textos e botões da arma escolhida entram na página */
const letreiro = (): Plugin => ({
  name: 'vitrine-letreiro',
  transformIndexHtml: {
    order: 'pre',
    handler: (h) => {
      const t: Record<string, string> = { letreiro: E.nome, ...(E as any), puxa: E.trava ? 'Alavanca' : 'Ferrolho' };
      for (const k of ['aura', 'mira', 'seletor'] as const) t['so-' + k] = E[k] ? '' : 'hidden';
      return h.replace(/\{([a-z-]+)\}/g, (_, k: string) => {
        if (typeof t[k] !== 'string') throw new Error('A página pede {' + k + '}, que a arma não tem');
        return t[k];
      });
    },
  },
});
/** a folha de estilo é da própria página: não precisa do pedido entre origens */
const simples = (): Plugin => ({
  name: 'vitrine-link',
  apply: 'build',
  enforce: 'post',
  transformIndexHtml: { order: 'post', handler: (h) => h.replace(/ crossorigin(?= (?:href|src))/g, '') },
});
export default defineConfig({
  root: aqui,
  base: './',
  publicDir: false,
  define: { __PESOS__: JSON.stringify(pesos), __ARMA__: JSON.stringify(ARMA) },
  server: { host: '127.0.0.1', port: +(process.env.PORTA ?? 5399), strictPort: true, fs: { allow: [join(aqui, '..')] } },
  build: {
    target: 'es2022',
    outDir: saida,
    emptyOutDir: true,
    chunkSizeWarningLimit: 4000,
    assetsInlineLimit: 0,
    modulePreload: false,
  },
  plugins: [letreiro(), soltos(), bancada(), simples()],
});
