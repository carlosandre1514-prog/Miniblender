import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** escreve offline.js com a lista do que guardar para o app abrir sem internet */
const offline = (): Plugin => ({
  name: 'argila-offline',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const late = /(human\.txt|Loader-|sdk-|node\.browser|\.map$|icon-(192|512|180|cheio))/,
      all = [...Object.keys(bundle).filter((f) => f !== 'index.html'), ...readdirSync('public')].filter((f) => !/\.map$/.test(f)).sort(),
      h = createHash('sha256');
    for (const f of Object.keys(bundle).sort()) h.update(f);
    for (const f of readdirSync('public').sort()) h.update(f).update(readFileSync('public/' + f));
    const list = (l: string[]) => JSON.stringify(l),
      code = readFileSync('src/offline.js', 'utf8');
    h.update(code);
    this.emitFile({
      type: 'asset',
      fileName: 'offline.js',
      source: code
        .replace('__VERSAO__', h.digest('hex').slice(0, 12))
        .replace('__BASE__', () => list(['index.html', ...all.filter((f) => !late.test(f))]))
        .replace('__RESTO__', () => list(all.filter((f) => late.test(f)))),
    });
  },
});

export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', port: 5199, strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  plugins: [offline()],
});
