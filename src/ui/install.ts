import { signal } from '@preact/signals';

/** o navegador ofereceu instalar */
export const canInstall = signal(false);
let ask: any = null;
/** no iPhone e no iPad a instalação é pelo menu Compartilhar */
export const appleHint = () =>
  /iP(hone|ad|od)/.test(navigator.userAgent) && !(navigator as any).standalone && !document.querySelector('meta[name="argila-ponte"]');

export async function install() {
  const e = ask;
  ask = null;
  canInstall.value = false;
  await e?.prompt();
}
/** instala o trabalhador offline e liga a abertura de arquivos pelo sistema */
export function startApp(open: (f: File[]) => void) {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    ask = e;
    canInstall.value = true;
  });
  addEventListener('appinstalled', () => (canInstall.value = false));
  (window as any).launchQueue?.setConsumer(async (p: any) => {
    if (p.files?.length) open(await Promise.all(p.files.map((f: any) => f.getFile())));
  });
  // na página do conector os arquivos vêm sempre do disco; dentro do claude.ai não há trabalhador
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || document.querySelector('meta[name="argila-ponte"]')) return;
  if (location.protocol !== 'https:' && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  navigator.serviceWorker
    .register('./offline.js')
    .then(async () => {
      const r = await navigator.serviceWorker.ready;
      if ((navigator as any).connection?.saveData) return;
      setTimeout(() => r.active?.postMessage('resto'), 12000);
    })
    .catch(() => {});
}
