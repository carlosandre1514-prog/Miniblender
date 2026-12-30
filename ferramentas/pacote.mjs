/** Pacote leve de uma arma, para as páginas e para o jogo: receita, malha, animações, texturas e sons. Usado por vitrine.mjs e arsenal.mjs. */
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { zlibSync } from 'fflate';
const S = new URL('../src/', import.meta.url).href,
  R = new URL('../recipes/', import.meta.url),
  src = (f) => readFileSync(new URL(S + f), 'utf8');
const { initManifold } = await import(S + 'kernel/wasm.ts'),
  { execute } = await import(S + 'runtime/api.ts'),
  { setFonts } = await import(S + 'kernel/text.ts'),
  { setReliefs } = await import(S + 'kernel/relief.ts'),
  { gemOf } = await import(S + 'material/spec.ts'),
  { initSimplifier } = await import(S + 'kernel/detail.ts'),
  { render } = await import(S + 'sound/engine.ts');
await initManifold();
await initSimplifier();
setFonts(JSON.parse(src('assets/fonts.json')));
setReliefs(JSON.parse(src('assets/relevos.json')));
/** roda a receita: efeitos, sons e animações já resolvidos */
export const abre = (id) => execute({ code: readFileSync(new URL(`armas/${id}.js`, R), 'utf8'), params: {} }, () => {});

/** o jeito da pedra, para o sombreador dela */
const pedraDe = (m) => {
  const p = m.phys,
    g = gemOf(m);
  return {
    ...(g.color ? { cor: g.color } : {}),
    tam: g.size,
    luz: g.glow,
    ...(g.fill ? { cheia: g.fill } : {}),
    ambiente: p.gem,
    ior: p.ior ?? 1.58,
    capa: p.clearcoat ?? 0,
    capaAspera: p.clearcoatRoughness ?? 0,
    espelho: p.specularIntensity ?? 1,
  };
};
/** quanto o vidro tapa, como está na receita */
const vidroDe = (doc) =>
  doc.objs
    .flatMap((o) => Object.values(o.mats ?? {}))
    .filter((m) => m?.phys?.alpha === 'blend')
    .map((m) => m.layers.findLast((l) => typeof l.p?.alpha === 'number')?.p.alpha)
    .find((x) => x !== undefined);
/**
 * Malha e animações do GLB de jogo num arquivo de texto só; imagens: as texturas como saíram do GLB.
 * alfa: falso quando a textura de cor vai ser guardada sem transparência; aí a do vidro fica escrita na ficha.
 */
export function empacota(doc, glb, { alfa = true } = {}) {
  /* ---------- a malha ---------- */
  const b = glb,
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
      for (let k = 0; k < a.count; k++)
        out.set(new T(v.buffer.slice(v.byteOffset + o + k * step, v.byteOffset + o + k * step + w * T.BYTES_PER_ELEMENT)), k * w);
      return out;
    };
  /** as peças que os efeitos tratam juntas viram um pedaço contíguo da malha */
  const lists = [
      ...new Map(doc.fx.flatMap((e) => e.camadas.map((c) => c.pecas).filter(Boolean)).map((l) => [JSON.stringify(l), l])).values(),
    ],
    /** pedra lapidada: vai num pedaço só dela, porque o sombreador ao vivo é outro */
    gemas = new Map(
      doc.objs.flatMap((o) => {
        const m = Object.values(o.mats ?? {}).find((m) => m?.phys?.gem !== undefined);
        return m ? [[o.id, m]] : [];
      }),
    ),
    sign = (p) => lists.map((l) => +l.includes(p)).join('') + (gemas.has(p) ? 'g' : ''),
    atoms = new Map(),
    up = new Map(G.nodes.flatMap((q, i) => (q.children ?? []).map((c) => [c, i])));
  let far = 0;
  for (const q of G.nodes)
    if (q.mesh !== undefined)
      for (const p of G.meshes[q.mesh].primitives) for (const v of read(p.attributes.POSITION)) far = Math.max(far, Math.abs(v));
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
        const o = {
            id: q.name,
            pai: up.has(i) ? G.nodes[up.get(i)].name : null,
            em: q.translation ?? [0, 0, 0],
            giro: q.rotation ?? [0, 0, 0, 1],
            tam: q.scale ?? [1, 1, 1],
          },
          d = doc.objs.find((x) => x.id === q.name);
        if (d) Object.assign(o, { at: d.at, rot: d.rot, scale: d.scale });
        const m = (q.children ?? []).map((c) => G.nodes[c]).find((c) => c.mesh !== undefined);
        if (!m) return o;
        // um pedaço para cada material; os vértices são os mesmos
        const prims = G.meshes[m.mesh].primitives,
          Is = prims.map((p) => read(p.indices)),
          A = Object.fromEntries(Object.entries(prims[0].attributes).map(([k, v]) => [k, read(v)])),
          parts = m.extras.pecas
            // a mira viva desenha o vidro e a luz dela no lugar destas
            .filter(([nome]) => !doc.optica?.some?.includes(nome))
            .map(([nome, g, a, c]) => ({ nome, g, m: prims[g].material ?? 0, s: sign(nome), a, c }))
            .sort((x, y) => x.m - y.m || (x.s < y.s ? 1 : x.s > y.s ? -1 : x.a - y.a)),
          order = [],
          at = new Map(),
          J = [];
        o.pecas = [];
        for (const x of parts) {
          const last = o.pecas.at(-1),
            key = `${x.s}@${q.name}@${x.m}`;
          if (last?.key === key) {
            last.n += x.c;
            last.tem.push(x.nome);
          } else o.pecas.push({ key, i: J.length, n: x.c, tem: [x.nome], ...(x.m ? { mat: x.m } : {}) });
          for (let k = x.a; k < x.a + x.c; k++) {
            const v = Is[x.g][k];
            let w = at.get(v);
            if (w === undefined) at.set(v, (w = order.push(v) - 1));
            J.push(w);
          }
        }
        for (const x of o.pecas) {
          const s = x.key.split('@')[0],
            luz = /1/.test(s),
            pedra = s.endsWith('g');
          x.id = luz ? `luz ${atoms.size + 1}` : `resto ${q.name}${x.mat ? ' ' + x.mat : ''}${pedra ? ' pedra' : ''}`;
          if (luz) atoms.set(x.id, s);
          if (pedra) x.gema = true;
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
    fx = doc.fx.map((e) => ({
      ...e,
      ...(e.peca ? { peca: holder(e.peca) } : {}),
      camadas: e.camadas.map((c) => ({ ...c, ...(c.pecas ? { pecas: swap(c.pecas) } : {}), ...(c.peca ? { peca: holder(c.peca) } : {}) })),
    }));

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
          if (s.interpolation && s.interpolation !== 'LINEAR' && s.interpolation !== 'STEP')
            throw new Error('Curva que o pacote não lê: ' + s.interpolation);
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

  /* ---------- texturas e materiais ---------- */
  const M = G.materials[0],
    pick = {
      cor: M.pbrMetallicRoughness.baseColorTexture,
      orm: M.pbrMetallicRoughness.metallicRoughnessTexture,
      luz: M.emissiveTexture,
      normal: M.normalTexture,
    },
    imagens = Object.fromEntries(
      Object.entries(pick)
        .filter(([, t]) => t)
        .map(([k, t]) => [k, view(G.images[G.textures[t.index].source].bufferView)]),
    ),
    arma = {
      nome: doc.name,
      escala: far / 32767,
      brilho: M.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1,
      ...(G.materials.length > 1
        ? {
            materiais: G.materials.map((m) => ({
              ...(m.alphaMode === 'BLEND'
                ? { vidro: true, opacidade: m.pbrMetallicRoughness.baseColorFactor?.[3] ?? (alfa ? 1 : (vidroDe(doc) ?? 1)) }
                : {}),
              ...(m.alphaMode === 'MASK' ? { recorte: true } : {}),
            })),
          }
        : {}),
      ...(gemas.size ? { gema: pedraDe([...gemas.values()][0]) } : {}),
      ...(doc.optica ? { optica: doc.optica } : {}),
      nos: nodes,
      clipes: clips,
      efeitos: fx,
      bytes: all.length,
      dados: Buffer.from(zlibSync(all, { level: 9 })).toString('base64'),
    };
  return { arma, imagens, grupos: atoms.size, bruto: all.length };
}

/* ---------- sons ---------- */
/** uma gravação em WAV de 16 bits */
export const wav = (t, mono) => {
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
  for (let i = 0; i < N; i++)
    for (let k = 0; k < c; k++) o.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[k][i])) * 32767), 44 + 2 * (i * c + k));
  return o;
};
export const slug = (s) =>
  s
    .normalize('NFD')
    .replace(/[^\x20-\x7e]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_');
/**
 * Grava as variações de um som. O tiro pode sair sem perda, para o estouro chegar inteiro; o resto vai em MP3.
 * Volta a ficha do som, com o instante em que ele de fato começa: quem abre o MP3 põe um silêncio na frente, e isso deixa descontar.
 */
export function grava(dir, s, nome, quantas, { cru = false, q = 2, pasta = 'sons' } = {}) {
  const arquivos = [];
  let seg = 0,
    ataque = 0;
  for (let v = 0; v < quantas; v++) {
    const t = render(s, v),
      f = `${pasta}/${slug(nome)}${quantas > 1 ? v + 1 : ''}`;
    seg = Math.max(seg, t.ch[0].length / t.rate);
    writeFileSync(`${dir}/${f}.wav`, wav(t, false));
    if (cru || t.loop) arquivos.push(f + '.wav');
    else {
      execFileSync('ffmpeg', [
        '-y',
        '-loglevel',
        'error',
        '-i',
        `${dir}/${f}.wav`,
        '-c:a',
        'libmp3lame',
        '-q:a',
        String(q),
        `${dir}/${f}.mp3`,
      ]);
      rmSync(`${dir}/${f}.wav`);
      arquivos.push(f + '.mp3');
    }
    if (!v) {
      const x = t.ch[0];
      let p = 0;
      for (const q of x) p = Math.max(p, Math.abs(q));
      ataque = +(x.findIndex((q) => Math.abs(q) > p * 0.2) / t.rate).toFixed(5);
    }
  }
  return { nome, quando: s.quando ?? [], arquivos, seg: +seg.toFixed(3), volta: s.repete ?? undefined, ataque };
}
