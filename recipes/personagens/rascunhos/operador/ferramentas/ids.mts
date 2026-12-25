// ids.mts receita.js saida pxm x0,x1,h0,h1 : roda a receita no node e pinta, nas 4 vistas da câmera da ficha (0,95 m; 4,67 m), qual peça|grupo cobre cada pixel → saida.ids (Uint16 por vista) e saida.ids.json
import { readFileSync, writeFileSync } from 'node:fs';
const R = '/home/user/Miniblender/';
const { initSimplifier } = await import(R + 'src/kernel/detail.ts'); const { initManifold } = await import(R + 'src/kernel/wasm.ts');
const { triangulateCorners } = await import(R + 'src/kernel/mesh.ts');
const api = await import(R + 'src/runtime/api.ts'); const { setFonts } = await import(R + 'src/kernel/text.ts');
await Promise.all([initManifold(), initSimplifier()]); setFonts(JSON.parse(readFileSync(R + 'src/assets/fonts.json', 'utf8')));
const { loadHuman } = await import(R + 'tests/ajuda.ts'); loadHuman();
const [, , rec, saida, px, faixa] = process.argv, S = +px, [x0, x1, h0, h1] = faixa.split(',').map(Number), W = Math.round((x1 - x0) * S), H = Math.round((h1 - h0) * S), AZ = [0, -90, 180, 90];
const Z = AZ.map(() => new Float32Array(W * H).fill(-1e9)), I = AZ.map(() => new Uint16Array(W * H)), nomes: string[] = ['']; const t0 = Date.now();
(globalThis as any).pinta_ = (n: string, m: any) => {
  const { tri, face } = triangulateCorners(m), P = m.P, C = m.C, ig = new Map<number, number>();
  AZ.forEach((az, v) => { const a = az * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), z = Z[v], id = I[v], n3 = m.nV, X = new Float32Array(n3), Y = new Float32Array(n3), D = new Float32Array(n3);
    for (let i = 0; i < n3; i++) { const x = P[3 * i], y = P[3 * i + 1], w = P[3 * i + 2], d = x * s + w * c, k = 4.67 / (4.67 - d); X[i] = ((x * c - w * s) * k - x0) * S; Y[i] = (h1 - (0.95 + (y - 0.95) * k)) * S; D[i] = d; }
    for (let t = 0; t < face.length; t++) { const i = C[tri[3 * t]], j = C[tri[3 * t + 1]], l = C[tri[3 * t + 2]], ax = X[i], ay = Y[i], bx = X[j], by = Y[j], cx = X[l], cy = Y[l], den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(den) < 1e-9) continue;
      const u0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), u1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), v0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), v1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5)); if (u1 < u0 || v1 < v0) continue;
      const g = m.G[face[t]]; let q = ig.get(g); if (q === undefined) { q = nomes.length; nomes.push(n + '|' + (m.groups[g] ?? '')); ig.set(g, q); }
      for (let y = v0; y <= v1; y++) for (let x = u0; x <= u1; x++) { const px2 = x + 0.5 - cx, py = y + 0.5 - cy, w0 = ((by - cy) * px2 + (cx - bx) * py) / den, w1 = ((cy - ay) * px2 + (ax - cx) * py) / den, w2 = 1 - w0 - w1; if (w0 < -1e-5 || w1 < -1e-5 || w2 < -1e-5) continue; const d = w0 * D[i] + w1 * D[j] + w2 * D[l], k = y * W + x; if (d > z[k]) { z[k] = d; id[k] = q; } } } }); };
const casas: Record<string, string[]> = {}; (globalThis as any).casa_ = (n: string, mt: any) => { casas[n] = mt && typeof mt === 'object' && !mt.layer ? Object.keys(mt) : ['*']; };
const pre = `const NOMES_ = []; { const a0 = add; add = (n, ...r) => { const p = a0(n, ...r); casa_(p.name, r[1]); if (!r[2]?.hidden) NOMES_.push(p.name); return p; }; }\n`, code = pre + readFileSync(rec, 'utf8') + `\n;for (const n of NOMES_) pinta_(n, get(n).world());`;
await api.execute({ code, params: {}, check: false } as any, () => {});
const T = new Uint16Array(4 * W * H); I.forEach((a, v) => T.set(a, v * W * H)); writeFileSync(saida + '.ids', new Uint8Array(T.buffer)); writeFileSync(saida + '.ids.json', JSON.stringify({ W, H, px: S, x0, x1, h0, h1, az: AZ, nomes, casas })); console.log(nomes.length, 'grupos', W, 'x', H, ((Date.now() - t0) / 1000).toFixed(1), 's');
