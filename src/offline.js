// Trabalhador offline: o build troca as marcas abaixo pela versão e pelas listas de arquivos (vite.config.ts).
const V = 'forja-' + '__VERSAO__',
  CORE = __BASE__,
  REST = __RESTO__,
  at = (p) => new URL(p, self.registration.scope).href,
  known = new Set([...CORE, ...REST].map(at));

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(CORE.map((p) => new Request(at(p), { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (/^(forja|argila)-/.test(k) && k !== V) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});
// partes pesadas e raras (corpo humano, leitores de arquivo) chegam depois, com o app parado
self.addEventListener('message', (e) => {
  if (e.data !== 'resto') return;
  e.waitUntil(
    (async () => {
      const c = await caches.open(V);
      for (const p of REST) if (!(await c.match(at(p), { ignoreVary: true }))) await c.add(at(p)).catch(() => {});
    })(),
  );
});
const page = async (r) => {
  const c = await caches.open(V);
  try {
    const q = await Promise.race([fetch(r), new Promise((_, no) => setTimeout(no, 4000, 0))]);
    if (q.ok) return q;
  } catch {
    /* sem rede: usa a cópia guardada */
  }
  return (await c.match(at('index.html'), { ignoreVary: true })) ?? fetch(r);
};
const file = async (r) => {
  const c = await caches.open(V),
    hit = await c.match(r, { ignoreSearch: true, ignoreVary: true });
  if (hit) return hit;
  const q = await fetch(r);
  if (q.ok && q.status === 200) void c.put(r, q.clone());
  return q;
};
self.addEventListener('fetch', (e) => {
  const r = e.request,
    u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') {
    if (u.href.split(/[?#]/)[0] === at('./') || u.href.split(/[?#]/)[0] === at('index.html')) e.respondWith(page(r));
  } else if (known.has(u.origin + u.pathname)) e.respondWith(file(r));
});
