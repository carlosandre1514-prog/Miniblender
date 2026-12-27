/** Abre a página do estúdio: de preferência no navegador da pessoa, para ela ver o modelo nascer; sem tela, num Chrome invisível. */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { platform, env } = process;
export const hasScreen = () =>
  !env.SSH_CONNECTION && !env.CI && (platform === 'darwin' || platform === 'win32' || !!(env.DISPLAY || env.WAYLAND_DISPLAY));

export function openVisible(url) {
  const [cmd, args] =
    platform === 'darwin' ? ['open', [url]] : platform === 'win32' ? ['cmd', ['/c', 'start', '""', url]] : ['xdg-open', [url]];
  const p = spawn(cmd, args, { stdio: 'ignore', detached: true });
  p.on('error', () => {});
  p.unref();
}

function findChrome() {
  const W = [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean);
  const list = {
    darwin: ['Google Chrome', 'Microsoft Edge', 'Chromium', 'Brave Browser'].map((n) => `/Applications/${n}.app/Contents/MacOS/${n}`),
    win32: W.flatMap((d) => [join(d, 'Google/Chrome/Application/chrome.exe'), join(d, 'Microsoft/Edge/Application/msedge.exe')]),
    linux: ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser'].flatMap((n) =>
      (env.PATH ?? '').split(':').map((d) => join(d, n)),
    ),
  };
  const own = [env.FORJA_NAVEGADOR ?? env.ARGILA_NAVEGADOR, ...(list[platform] ?? list.linux)].find((p) => p && existsSync(p));
  if (own) return own;
  for (const n of ['playwright', 'playwright-core', 'puppeteer']) {
    try {
      const m = createRequire(import.meta.url)(n),
        p = m.chromium?.executablePath?.() ?? m.executablePath?.();
      if (p && existsSync(p)) return p;
    } catch {
      /* não instalado */
    }
  }
  return ['/opt/pw-browsers/chromium'].find((p) => existsSync(p)) ?? null;
}

/** devolve uma função que fecha o navegador, ou null se nenhum foi encontrado */
export function openHidden(url) {
  const exe = findChrome();
  if (!exe) return null;
  const home = mkdtempSync(join(tmpdir(), 'forja-')),
    root = process.getuid?.() === 0;
  const args = [
    '--headless=new',
    `--user-data-dir=${home}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--mute-audio',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--disable-extensions',
    '--window-size=1280,860',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ];
  // o Chrome se recusa a abrir como root com a caixa de areia ligada
  if (root) args.push('--no-sandbox');
  const p = spawn(exe, [...args, url], { stdio: 'ignore' });
  let open = true;
  p.on('error', () => (open = false));
  p.on('exit', () => {
    open = false;
    // um filho do Chrome ainda pode estar gravando ali: sobrar uma pasta temporária não pode derrubar o conector
    const wipe = (n) => {
      try {
        rmSync(home, { recursive: true, force: true });
      } catch {
        if (n) setTimeout(wipe, 500, n - 1).unref();
      }
    };
    wipe(6);
  });
  return () => open && p.kill();
}
