// A ferramenta inteira num arquivo só, que abre com dois cliques e sem internet:
// npx vite build -c ferramentas/um-arquivo.config.ts --outDir <pasta>
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

const motor: Plugin = {
  name: 'argila-motor-dentro',
  enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('/src/runtime/client.ts')) {
      const de = /new Worker\(new URL\('\.\/worker\.ts', import\.meta\.url\), \{[^}]*\}\)/;
      if (!de.test(code)) throw new Error('O motor mudou de lugar em client.ts');
      return `import Motor from './worker.ts?worker&inline';\n` + code.replace(de, 'new Motor()');
    }
    if (id.endsWith('/src/ui/app.tsx')) {
      if (!code.includes("new URL('human.txt', base).href")) throw new Error('O corpo humano mudou de lugar em app.tsx');
      return code.replace("new URL('human.txt', base).href", '(window as any).__corpoHumano');
    }
  },
};
const junta: Plugin = {
  name: 'argila-um-arquivo',
  enforce: 'post',
  generateBundle(_, bundle) {
    const p = bundle['index.html'] as any,
      texto = (f: any): string => (f.type === 'chunk' ? f.code : typeof f.source === 'string' ? f.source : new TextDecoder().decode(f.source)),
      js = Object.values(bundle).filter((f: any) => f.fileName.endsWith('.js')) as any[],
      css = Object.values(bundle).filter((f: any) => f.fileName.endsWith('.css')) as any[];
    if (js.length !== 1) throw new Error('Sobrou mais de um arquivo de código: ' + js.map((f) => f.fileName));
    const icone = 'data:image/svg+xml;base64,' + readFileSync('public/icon.svg').toString('base64'),
      corpo = 'data:text/plain;base64,' + readFileSync('public/human.txt').toString('base64');
    let h = texto(p)
      .replace(/<script[^>]*src="[^"]*"[^>]*><\/script>/g, '')
      .replace(/<link rel="(stylesheet|modulepreload|manifest|apple-touch-icon)"[^>]*>/g, '')
      .replace(/href="[^"]*icon\.svg"/, () => `href="${icone}"`);
    h = h.replace('</head>', () => `<style>${css.map(texto).join('\n')}</style>\n<script>window.__corpoHumano=${JSON.stringify(corpo)}</script>\n</head>`);
    h = h.replace('</body>', () => `<script type="module">${texto(js[0]).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')}</script>\n</body>`);
    p.source = h;
    for (const k of Object.keys(bundle)) if (k !== 'index.html') delete bundle[k];
  },
};
export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [motor, junta],
  build: { target: 'es2022', assetsInlineLimit: 1e9, cssCodeSplit: false, chunkSizeWarningLimit: 1e5, modulePreload: false, rollupOptions: { output: { codeSplitting: false } } },
});
