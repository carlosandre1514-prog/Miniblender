// Monta os acessórios do Doca 7: roda pecas.js, calcula a sombra dos cantos e guarda tudo em godot/acessorios/pecas.{json,bin}.
// Uso: node ferramentas/acessorios/monta.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { zstdCompressSync } from 'node:zlib';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execute } from '../../src/runtime/api.ts';
import { initManifold } from '../../src/kernel/wasm.ts';
import { setFonts } from '../../src/kernel/text.ts';
import { unpack } from '../../src/runtime/pack.ts';
import { buffers } from '../../src/kernel/render.ts';
import { MeshoptSimplifier } from 'meshoptimizer';

// cor, aspereza, metal, aceita pintura (0 a 1), grão (0 liso, 1 fosco, 2 madeira, 3 borracha)
const MAT = {
  anodizado: ['#26282c', 0.46, 0.55, 0.0, 1], aco: ['#36373b', 0.4, 0.8, 0.0, 1], polimero: ['#1a1b1d', 0.62, 0.0, 1.0, 1], borracha: ['#151617', 0.86, 0.0, 0.0, 3],
  madeira: ['#7a4a26', 0.5, 0.0, 1.0, 2], areia: ['#80704f', 0.6, 0.05, 1.0, 1], verde_russo: ['#333a30', 0.5, 0.35, 0.0, 1], latao: ['#b08d42', 0.3, 0.95, 0.0, 0], cobre: ['#a5623a', 0.32, 0.95, 0.0, 0],
  vermelho: ['#a3231c', 0.5, 0.0, 0.0, 0], ponto_laranja: ['#ff6a1f', 0.5, 0.0, 0.0, 0], fibra: ['#c4301c', 0.2, 0.0, 0.0, 0], fume: ['#3a2f22', 0.18, 0.0, 0.0, 0],
  lente_azul: ['#10204a', 0.04, 0.6, 0.0, 0], lente_ambar: ['#5a3210', 0.04, 0.6, 0.0, 0], lente_termica: ['#5a3a4a', 0.08, 0.9, 0.0, 0], lente_vermelha: ['#4a0d0a', 0.05, 0.5, 0.0, 0], lente_clara: ['#c9d2d8', 0.06, 0.9, 0.0, 0],
};
// sombra dos cantos: raios num volume de caixinhas simples (lista de triângulos por célula)
const raios = (n) => Array.from({ length: n }, (_, i) => { const z = 1 - (i + 0.5) / n, a = i * 2.399963; const q = Math.sqrt(1 - z * z); return [Math.cos(a) * q, Math.sin(a) * q, z]; });
const DIR = raios(40);
function sombra(T) {
  const c = 0.004, G = new Map(), k = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);
  for (let t = 0; t < T.length; t += 9) {
    const f = (o, m) => Math.floor(Math[m](T[t + o], T[t + 3 + o], T[t + 6 + o]) / c);
    for (let x = f(0, 'min'); x <= f(0, 'max'); x++) for (let y = f(1, 'min'); y <= f(1, 'max'); y++) for (let z = f(2, 'min'); z <= f(2, 'max'); z++) { const h = k(x, y, z); let l = G.get(h); if (!l) G.set(h, (l = [])); l.push(t); }
  }
  const bate = (o, d, max) => {
    // anda pelas células
    let X = Math.floor(o[0] / c), Y = Math.floor(o[1] / c), Z = Math.floor(o[2] / c);
    const s = d.map((v) => (v > 0 ? 1 : -1)), td = d.map((v) => Math.abs(c / (v || 1e-9))), I = [X, Y, Z], tm = I.map((i, a) => ((s[a] > 0 ? (i + 1) * c : i * c) - o[a]) / (d[a] || 1e-9));
    let melhor = max;
    for (let n = 0; n < 60; n++) {
      const l = G.get(k(I[0], I[1], I[2]));
      if (l) for (const t of l) {
        const e1 = [T[t + 3] - T[t], T[t + 4] - T[t + 1], T[t + 5] - T[t + 2]], e2 = [T[t + 6] - T[t], T[t + 7] - T[t + 1], T[t + 8] - T[t + 2]];
        const px = d[1] * e2[2] - d[2] * e2[1], py = d[2] * e2[0] - d[0] * e2[2], pz = d[0] * e2[1] - d[1] * e2[0], det = e1[0] * px + e1[1] * py + e1[2] * pz;
        if (Math.abs(det) < 1e-16) continue;
        const i = 1 / det, tx = o[0] - T[t], ty = o[1] - T[t + 1], tz = o[2] - T[t + 2], u = (tx * px + ty * py + tz * pz) * i;
        if (u < 0 || u > 1) continue;
        const qx = ty * e1[2] - tz * e1[1], qy = tz * e1[0] - tx * e1[2], qz = tx * e1[1] - ty * e1[0], v = (d[0] * qx + d[1] * qy + d[2] * qz) * i;
        if (v < 0 || u + v > 1) continue;
        const w = (e2[0] * qx + e2[1] * qy + e2[2] * qz) * i;
        if (w > 1e-6 && w < melhor) melhor = w;
      }
      const a = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : tm[1] < tm[2] ? 1 : 2;
      if (melhor < tm[a] || tm[a] > max) return melhor;
      tm[a] += td[a]; I[a] += s[a];
    }
    return melhor;
  };
  return (p, n) => {
    const a = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    let t = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]]; const l = Math.hypot(...t); t = t.map((v) => v / l);
    const b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], o = p.map((v, i) => v + n[i] * 0.00025);
    let s = 0, w = 0;
    for (const q of DIR) { const d = [0, 1, 2].map((i) => t[i] * q[0] + b[i] * q[1] + n[i] * q[2]); const h = bate(o, d, 0.03); w += q[2]; s += q[2] * Math.min(1, h / 0.03) ** 0.6; }
    return s / w;
  };
}
// cada linha de trabalho calcula a sombra de algumas peças
if (!isMainThread) {
  for (const [id, S, L] of workerData) { const ao = sombra(S), o = new Uint8Array(L.length / 6); for (let i = 0; i < o.length; i++) o[i] = Math.round(255 * ao([L[6 * i], L[6 * i + 1], L[6 * i + 2]], [L[6 * i + 3], L[6 * i + 4], L[6 * i + 5]])); parentPort.postMessage([id, o]); }
  process.exit(0);
}
const nomes = Object.keys(MAT);
await initManifold();
setFonts(JSON.parse(readFileSync(new URL('../../src/assets/fonts.json', import.meta.url), 'utf8')));
await MeshoptSimplifier.ready;
const code = readFileSync(new URL('./pecas.js', import.meta.url), 'utf8');
console.time('receita');
const r = await execute({ code, params: {} }, () => {});
console.timeEnd('receita');
const medidas = JSON.parse(r.logs.filter((l) => l.startsWith('@@')).map((l) => l.slice(2)).join(''));
const P = {};
for (const o of r.objs) {
  if (!o.id.includes('|')) continue;
  const [id, mat] = o.id.split('|');
  if (!MAT[mat]) throw new Error(`${id}: material "${mat}" não existe`);
  const b = buffers(unpack(r.meshes[o.mesh]));
  // o que não muda a forma nem 0,05 mm sai
  const alvo = Math.floor(b.index.length * 0.2 / 3) * 3;
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(b.index), b.position, 3, b.normal, 3, [0.12, 0.12, 0.12], null, alvo, 0.00012, ['ErrorAbsolute']);
  (P[id] ??= []).push({ b, idx, mat: nomes.indexOf(mat) });
}
const oct = (n) => { const l = Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]) || 1; let x = n[0] / l, y = n[1] / l; if (n[2] < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)]; return [x, y].map((v) => Math.round((v * 0.5 + 0.5) * 255)); };
const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return +(c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).toFixed(5); });
const J = { materiais: nomes.map((n) => [...lin(MAT[n][0]), ...MAT[n].slice(1)]), nomes, medidas, pecas: {} }, blocos = [];
let onde = 0, tt = 0;
console.time('sombra');
const W = {};
for (const id in P) {
  const V = new Map(), v = [], I = [], S = [], L = [];
  for (const { b, idx, mat } of P[id]) for (const i of idx) {
    const p = [...b.position.subarray(3 * i, 3 * i + 3)], N = [...b.normal.subarray(3 * i, 3 * i + 3)], n = oct(N), h = p.map((x) => Math.round(x * 2e4)).join() + '|' + n + '|' + mat;
    S.push(...p);
    let q = V.get(h);
    if (q === undefined) { V.set(h, (q = v.length)); v.push({ p, n, mat }); L.push(...p, ...N); }
    I.push(q);
  }
  if (v.length > 65535) throw new Error(id + ' tem vértices demais');
  W[id] = { v, I, S: Float32Array.from(S), L: Float32Array.from(L) };
}
// o que não mudou desde a última vez já tem a sombra pronta
const guarda = `${tmpdir()}/doca7_sombra/`, falta = [];
mkdirSync(guarda, { recursive: true });
for (const id in W) { const w = W[id]; w.k = guarda + createHash('sha1').update(w.S).update(w.L).digest('hex'); if (existsSync(w.k)) w.ao = readFileSync(w.k); else falta.push(id); }
const lotes = Array.from({ length: Math.min(4, falta.length) }, () => []), peso = lotes.map(() => 0);
for (const id of falta.sort((a, b) => W[b].L.length - W[a].L.length)) { const i = peso.indexOf(Math.min(...peso)); lotes[i].push([id, W[id].S, W[id].L]); peso[i] += W[id].L.length; }
await Promise.all(lotes.map((l) => new Promise((ok, erro) => { const w = new Worker(new URL(import.meta.url), { workerData: l }); w.on('message', ([id, o]) => { W[id].ao = o; writeFileSync(W[id].k, o); }); w.on('error', erro); w.on('exit', ok); })));
for (const id in W) {
  const { v, I, ao } = W[id], lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const q of v) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q.p[k]); hi[k] = Math.max(hi[k], q.p[k]); }
  // fileiras separadas, cada número guardado como a diferença para o anterior: aperta muito melhor
  // ordem: x y z (byte de baixo e de cima), normal, material, sombra, índices (maior já visto + 1 − índice)
  const N = v.length, B = Buffer.alloc(N * 10 + I.length * 2);
  for (let k = 0; k < 3; k++) { let a = 0; v.forEach((q, i) => { const x = Math.round(((q.p[k] - lo[k]) / (hi[k] - lo[k] || 1)) * 16383), d = (x - a) & 65535, z = d & 32768 ? ((~d & 65535) << 1) | 1 : d << 1; a = x; B[N * 2 * k + i] = z & 255; B[N * (2 * k + 1) + i] = (z >> 8) & 255; }); }
  v.forEach((q, i) => { B[N * 6 + i] = q.n[0]; B[N * 7 + i] = q.n[1]; B[N * 8 + i] = q.mat; B[N * 9 + i] = ao[i] & 0xf8; });
  let m = 0;
  I.forEach((q, i) => { const d = m - q; if (q === m) m++; B[N * 10 + i] = d & 255; B[N * 10 + I.length + i] = d >> 8; });
  J.pecas[id] = { de: onde, v: N, i: I.length, lo: lo.map((x) => +x.toFixed(6)), hi: hi.map((x) => +x.toFixed(6)) };
  onde += B.length; blocos.push(B); tt += I.length / 3;
  if (process.argv.includes('-v')) console.log(id.padEnd(16), String(I.length / 3).padStart(6), 'tri', String(N).padStart(6), 'v ', lo.map((x) => Math.round(x * 1000)).join(' '), '→', hi.map((x) => Math.round(x * 1000)).join(' '));
}
console.timeEnd('sombra');
const D = new URL('../../godot/acessorios/', import.meta.url);
mkdirSync(D, { recursive: true });
const cru = Buffer.concat(blocos), z = zstdCompressSync(cru, { params: { 100: 19 } });
J.cru = cru.length;
writeFileSync(new URL('pecas.bin', D), z);
writeFileSync(new URL('pecas.json', D), JSON.stringify(J));
console.log(Object.keys(P).length, 'peças', tt, 'triângulos', (z.length / 1024).toFixed(0), 'KB de', (cru.length / 1024).toFixed(0));
