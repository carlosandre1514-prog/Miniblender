import { cpSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

const aqui = fileURLToPath(new URL('.', import.meta.url));
/** os pacotes das armas vão soltos, ao lado da página: só desce a que a pessoa escolhe */
const soltos = (): Plugin => ({
  name: 'arsenal-soltos',
  apply: 'build',
  closeBundle() {
    cpSync(join(aqui, 'dados'), join(aqui, '../dist-arsenal/dados'), {
      recursive: true,
      // as fichas já estão dentro da página
      filter: (f) => !/(ficha|lista|sons[\\/][^\\/]+)\.json$/.test(f),
    });
  },
});
/** a folha de estilo é da própria página: não precisa do pedido entre origens */
const simples = (): Plugin => ({
  name: 'arsenal-link',
  apply: 'build',
  enforce: 'post',
  transformIndexHtml: { order: 'post', handler: (h) => h.replace(/ crossorigin(?= (?:href|src))/g, '') },
});
export default defineConfig({
  root: aqui,
  base: './',
  publicDir: false,
  server: { host: '127.0.0.1', port: 5398, strictPort: true, fs: { allow: [join(aqui, '..')] } },
  build: {
    target: 'es2022',
    outDir: '../dist-arsenal',
    emptyOutDir: true,
    chunkSizeWarningLimit: 4000,
    assetsInlineLimit: 0,
    modulePreload: false,
  },
  plugins: [soltos(), simples()],
});
