// node ferramentas/vitrine.mjs <arma> <arma_jogo.glb> <pasta> : pacote leve de uma arma para as páginas e para o jogo.
// Sai arma.json (malha, eixos, animações, efeitos e sons, tudo em texto), as texturas soltas em PNG e os sons em WAV e MP3.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { zlibSync } from 'fflate';
const [id, glb, dir] = process.argv.slice(2),
  S = new URL('../src/', import.meta.url).href,
  R = new URL('../recipes/', import.meta.url),
  src = (f) => readFileSync(new URL(S + f), 'utf8');
if (!dir) throw new Error('Use: node ferramentas/vitrine.mjs <arma> <arma_jogo.glb> <pasta>');
mkdirSync(dir + '/sons', { recursive: true });

/* ---------- a receita: efeitos e sons já resolvidos ---------- */
const { initManifold } = await import(S + 'kernel/wasm.ts'),
  { execute } = await import(S + 'runtime/api.ts'),
  { setFonts } = await import(S + 'kernel/text.ts'),
  { setReliefs } = await import(S + 'kernel/relief.ts'),
  { initSimplifier } = await import(S + 'kernel/detail.ts'),
  { render } = await import(S + 'sound/engine.ts'),
  { soundOf } = await import(S + 'sound/presets.ts');
await initManifold();
await initSimplifier();
setFonts(JSON.parse(src('assets/fonts.json')));
setReliefs(JSON.parse(src('assets/relevos.json')));
const doc = await execute({ code: readFileSync(new URL(`armas/${id}.js`, R), 'utf8'), params: {} }, () => {});

/* ---------- a malha ---------- */
const b = readFileSync(glb),
  n = b.readUInt32LE(12),
  G = JSON.parse(b.subarray(20, 20 + n).toString()),
  bin = b.subarray(28 + n),
  view = (i) => bin.subarray(G.bufferViews[i].byteOffset ?? 0, (G.bufferViews[i].byteOffset ?? 0) + G.bufferViews[i].byteLength),
  KIND = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array },
  WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 },
  read = (i) => {
    const a = G.accessors[i],
      T = KIND[a.componentType],
      w = WIDE[a.type],
      v = view(a.bufferView),
      o = a.byteOffset ?? 0,
      step = G.bufferViews[a.bufferView].byteStride ?? w * T.BYTES_PER_ELEMENT,
      out = new T(a.count * w);
    for (let k = 0; k < a.count; k++) out.set(new T(v.buffer.slice(v.byteOffset + o + k * step, v.byteOffset + o + k * step + w * T.BYTES_PER_ELEMENT)), k * w);
    return out;
  };
/** as peças que os efeitos tratam juntas viram um pedaço contíguo da malha */
const lists = [...new Map(doc.fx.flatMap((e) => e.camadas.map((c) => c.pecas).filter(Boolean)).map((l) => [JSON.stringify(l), l])).values()],
  sign = (p) => lists.map((l) => +l.includes(p)).join(''),
  atoms = new Map(),
  up = new Map(G.nodes.flatMap((q, i) => (q.children ?? []).map((c) => [c, i])));
let far = 0;
for (const q of G.nodes) if (q.mesh !== undefined) for (const p of G.meshes[q.mesh].primitives) for (const v of read(p.attributes.POSITION)) far = Math.max(far, Math.abs(v));
const planes = [],
  /** números vizinhos parecidos: guarda a diferença, com o byte baixo longe do alto */
  delta = (A, w, bits) => {
    const n = A.length / w,
      m = bits === 16 ? 65535 : 255;
    for (let c = 0; c < w; c++) {
      const lo = new Uint8Array(n),
        hi = bits === 16 ? new Uint8Array(n) : null;
      let was = 0;
      for (let i = 0; i < n; i++) {
        const v = A[i * w + c] & m,
          d = (v - was) & m,
          z = d > m >> 1 ? ((m + 1 - d) << 1) - 1 : d << 1;
        lo[i] = z & 255;
        if (hi) hi[i] = z >> 8;
        was = v;
      }
      planes.push(lo);
      if (hi) planes.push(hi);
    }
  },
  nodes = G.nodes
    .map((q, i) => ({ q, i }))
    .filter(({ q }) => q.mesh === undefined)
    .map(({ q, i }) => {
      const o = { id: q.name, pai: up.has(i) ? G.nodes[up.get(i)].name : null, em: q.translation ?? [0, 0, 0], giro: q.rotation ?? [0, 0, 0, 1], tam: q.scale ?? [1, 1, 1] },
        d = doc.objs.find((x) => x.id === q.name);
      if (d) Object.assign(o, { at: d.at, rot: d.rot, scale: d.scale });
      const m = (q.children ?? []).map((c) => G.nodes[c]).find((c) => c.mesh !== undefined);
      if (!m) return o;
      const p = G.meshes[m.mesh].primitives[0],
        I = read(p.indices),
        A = Object.fromEntries(Object.entries(p.attributes).map(([k, v]) => [k, read(v)])),
        parts = m.extras.pecas.map(([nome, , a, c]) => ({ nome, s: sign(nome), a, c })).sort((x, y) => (x.s < y.s ? 1 : x.s > y.s ? -1 : x.a - y.a)),
        order = [],
        at = new Map(),
        J = [];
      o.pecas = [];
      for (const x of parts) {
        const last = o.pecas.at(-1),
          key = `${x.s}@${q.name}`;
        if (last?.key === key) {
          last.n += x.c;
          last.tem.push(x.nome);
        } else o.pecas.push({ key, i: J.length, n: x.c, tem: [x.nome] });
        for (let k = x.a; k < x.a + x.c; k++) {
          let w = at.get(I[k]);
          if (w === undefined) at.set(I[k], (w = order.push(I[k]) - 1));
          J.push(w);
        }
      }
      for (const x of o.pecas) {
        x.id = /1/.test(x.key) ? `luz ${atoms.size + 1}` : `resto ${q.name}`;
        if (/1/.test(x.key)) atoms.set(x.id, x.key);
        delete x.key;
      }
      const N = order.length,
        pos = new Int16Array(3 * N),
        nor = new Int16Array(3 * N),
        uv = new Uint16Array(2 * N),
        tan = new Int8Array(4 * N);
      order.forEach((w, k) => {
        for (let c = 0; c < 3; c++) {
          pos[3 * k + c] = Math.round((A.POSITION[3 * w + c] / far) * 32767);
          nor[3 * k + c] = Math.round(A.NORMAL[3 * w + c] * 32767);
        }
        for (let c = 0; c < 2; c++) uv[2 * k + c] = Math.round(A.TEXCOORD_0[2 * w + c] * 65535);
        for (let c = 0; c < 4; c++) tan[4 * k + c] = Math.round(A.TANGENT[4 * w + c] * 127);
      });
      delta(pos, 3, 16);
      delta(nor, 3, 16);
      delta(uv, 2, 16);
      delta(tan, 4, 8);
      // os vértices estão na ordem em que aparecem: cada índice é a distância até o próximo ainda não usado
      const E = new Uint32Array(J.length);
      let top = 0;
      J.forEach((v, k) => {
        E[k] = top - v;
        if (v === top) top++;
      });
      for (let s = 0; s < 24; s += 8) planes.push(Uint8Array.from(E, (v) => (v >> s) & 255));
      o.malha = { v: N, i: J.length };
      return o;
    });
const all = Buffer.concat(planes),
  swap = (l) => [...atoms].filter(([, k]) => k[lists.findIndex((q) => JSON.stringify(q) === JSON.stringify(l))] === '1').map(([a]) => a),
  holder = (p) => nodes.flatMap((q) => q.pecas ?? []).find((x) => x.tem.includes(p))?.id ?? p,
  fx = doc.fx.map((e) => ({ ...e, ...(e.peca ? { peca: holder(e.peca) } : {}), camadas: e.camadas.map((c) => ({ ...c, ...(c.pecas ? { pecas: swap(c.pecas) } : {}), ...(c.peca ? { peca: holder(c.peca) } : {}) })) }));

/* ---------- animações ---------- */
const round = (A, k) => Array.from(A, (v) => Math.round(v * k) / k),
  clips = G.animations.map((a) => {
    const d = doc.anims.find((x) => x.name === a.name);
    return {
      nome: a.name,
      seg: d.seconds,
      volta: !!d.loop,
      sinais: d.cues ?? [],
      trilhas: a.channels.map((c) => {
        const s = a.samplers[c.sampler];
        if (s.interpolation && s.interpolation !== 'LINEAR' && s.interpolation !== 'STEP') throw new Error('Curva que o pacote não lê: ' + s.interpolation);
        return {
          no: G.nodes[c.target.node].name,
          de: { translation: 'em', rotation: 'giro', scale: 'tam' }[c.target.path],
          salto: s.interpolation === 'STEP' || undefined,
          t: round(read(s.input), 1e4),
          v: round(read(s.output), 1e5),
        };
      }),
    };
  });

/* ---------- texturas ---------- */
const M = G.materials[0],
  pick = { cor: M.pbrMetallicRoughness.baseColorTexture, orm: M.pbrMetallicRoughness.metallicRoughnessTexture, luz: M.emissiveTexture, normal: M.normalTexture };
for (const k in pick) if (pick[k]) writeFileSync(`${dir}/${k}.png`, view(G.images[G.textures[pick[k].index].source].bufferView));

/* ---------- sons ---------- */
const wav = (t, mono) => {
    const L = mono ? [t.ch[0].map((v, i) => (v + t.ch[1][i]) / 2)] : t.ch,
      c = L.length,
      N = L[0].length,
      o = Buffer.alloc(44 + N * 2 * c);
    o.write('RIFF', 0);
    o.writeUInt32LE(36 + N * 2 * c, 4);
    o.write('WAVEfmt ', 8);
    o.writeUInt32LE(16, 16);
    o.writeUInt16LE(1, 20);
    o.writeUInt16LE(c, 22);
    o.writeUInt32LE(t.rate, 24);
    o.writeUInt32LE(t.rate * 2 * c, 28);
    o.writeUInt16LE(2 * c, 32);
    o.writeUInt16LE(16, 34);
    o.write('data', 36);
    o.writeUInt32LE(N * 2 * c, 40);
    for (let i = 0; i < N; i++) for (let k = 0; k < c; k++) o.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[k][i])) * 32767), 44 + 2 * (i * c + k));
    return o;
  },
  slug = (s) => s.normalize('NFD').replace(/[^\x20-\x7e]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_'),
  sounds = [];
/** o tiro sai sem perda, para o estouro chegar inteiro; o resto vai comprimido */
const write = (s, name, count, raw, extra = {}) => {
  const files = [];
  let len = 0;
  for (let v = 0; v < count; v++) {
    const t = render(s, v),
      f = `sons/${slug(name)}${count > 1 ? v + 1 : ''}`;
    len = Math.max(len, t.ch[0].length / t.rate);
    writeFileSync(`${dir}/${f}.wav`, wav(t, false));
    if (raw || t.loop) files.push(f + '.wav');
    else {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${dir}/${f}.wav`, '-c:a', 'libmp3lame', '-q:a', '2', `${dir}/${f}.mp3`]);
      rmSync(`${dir}/${f}.wav`);
      files.push(f + '.mp3');
    }
    // onde o som de fato começa: quem abre o MP3 põe um silêncio na frente, e isto deixa descontar
    if (!v) {
      const x = t.ch[0];
      let p = 0;
      for (const q of x) p = Math.max(p, Math.abs(q));
      extra.ataque = +(x.findIndex((q) => Math.abs(q) > p * 0.2) / t.rate).toFixed(5);
    }
  }
  sounds.push({ nome: name, quando: s.quando ?? [], arquivos: files, seg: +len.toFixed(3), volta: s.repete ?? undefined, ...extra });
};
for (const s of doc.sounds) write(s, s.nome, s.quando?.includes('tiro') ? 8 : Math.min(3, Math.max(1, Math.round(s.variacoes))), !!s.quando?.includes('tiro'), {});
write({ ...soundOf('Disparo de AK-47', { modelo: 'ak47' }), quando: [] }, 'AK-47 de verdade', 6, true, {});

const out = {
  nome: doc.name ?? id,
  escala: far / 32767,
  brilho: M.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1,
  nos: nodes,
  clipes: clips,
  efeitos: fx,
  sons: sounds,
  bytes: all.length,
  dados: Buffer.from(zlibSync(all, { level: 9 })).toString('base64'),
};
writeFileSync(`${dir}/arma.json`, JSON.stringify(out));
console.log('arma.json', (JSON.stringify(out).length / 1e6).toFixed(2), 'MB · malha', (all.length / 1e6).toFixed(2), 'MB →', ((out.dados.length * 0.75) / 1e6).toFixed(2), 'MB · grupos', [...atoms.keys()].length, '· sons', sounds.map((s) => `${s.nome} ×${s.arquivos.length} ${s.seg}s`).join(', '));
