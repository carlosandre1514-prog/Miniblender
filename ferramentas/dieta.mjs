// Tira de um GLB do jogo (meshopt + KTX2) uma versão leve: menos triângulos e texturas menores, sem comprimir de novo.
// node ferramentas/dieta.mjs entrada.glb saida.glb --lado 1024 --tri 0.33 [--normal 512] [--erro 0.004]
//   --lado / --normal  maior lado das texturas (as de relevo podem ter outro)
//   --tri              parte dos triângulos que fica; --erro limita o quanto a forma pode mudar (fração do tamanho)
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

/** apaga do arquivo KTX2 os níveis maiores que `lado`; o que sobra é idêntico ao original */
export function encolhe(b, lado) {
  const d = new DataView(b.buffer, b.byteOffset, b.length),
    u = (o) => d.getUint32(o, true),
    U = (o) => Number(d.getBigUint64(o, true));
  let [w, h, n] = [u(20), u(24), u(40)],
    tira = 0;
  while (Math.max(w, h) > lado && n - tira > 1) {
    w = Math.max(1, w >> 1);
    h = Math.max(1, h >> 1);
    tira++;
  }
  if (!tira) return b;
  const esquema = u(44),
    [dfdO, dfdN, kvO, kvN] = [u(48), u(52), u(56), u(60)],
    [sgO, sgN] = [U(64), U(72)];
  let sg = b.subarray(sgO, sgO + sgN);
  if (esquema === 1) {
    // BasisLZ: cabeçalho de 20 bytes e uma descrição de 20 bytes por nível, do maior para o menor; as tabelas são de todos
    sg = Buffer.concat([sg.subarray(0, 20), sg.subarray(20 + 20 * tira)]);
  }
  const niveis = [];
  for (let k = tira; k < n; k++) niveis.push({ d: b.subarray(U(80 + 24 * k), U(80 + 24 * k) + U(88 + 24 * k)), cru: U(96 + 24 * k) });
  const m = niveis.length,
    pecas = [],
    cab = Buffer.alloc(80 + 24 * m);
  b.copy ? b.copy(cab, 0, 0, 48) : cab.set(b.subarray(0, 48));
  cab.writeUInt32LE(w, 20);
  cab.writeUInt32LE(h, 24);
  cab.writeUInt32LE(m, 40);
  let o = cab.length;
  const poe = (x, a) => {
    const f = (a - (o % a)) % a;
    if (f) pecas.push(Buffer.alloc(f));
    o += f;
    const onde = o;
    pecas.push(Buffer.from(x));
    o += x.length;
    return onde;
  };
  cab.writeUInt32LE(poe(b.subarray(dfdO, dfdO + dfdN), 4), 48);
  cab.writeUInt32LE(dfdN, 52);
  cab.writeUInt32LE(kvN ? poe(b.subarray(kvO, kvO + kvN), 4) : 0, 56);
  cab.writeUInt32LE(kvN, 60);
  cab.writeBigUInt64LE(BigInt(sg.length ? poe(sg, 8) : 0), 64);
  cab.writeBigUInt64LE(BigInt(sg.length), 72);
  for (let k = m - 1; k >= 0; k--) {
    // o menor nível vem primeiro no arquivo
    const q = niveis[k];
    cab.writeBigUInt64LE(BigInt(poe(q.d, esquema ? 1 : 16)), 80 + 24 * k);
    cab.writeBigUInt64LE(BigInt(q.d.length), 88 + 24 * k);
    cab.writeBigUInt64LE(BigInt(q.cru), 96 + 24 * k);
  }
  return Buffer.concat([cab, ...pecas]);
}

const TIPO = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array },
  NUM = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 },
  NORMA = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535, 5125: 1, 5126: 1 };

export async function dieta(b, { lado = 1024, normal = lado, tri = 1, erro = 0.004 }) {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  const n = b.readUInt32LE(12),
    J = JSON.parse(b.subarray(20, 20 + n)),
    bin = b.subarray(28 + n),
    cache = new Map(),
    V = J.bufferViews;
  const vista = (i) => {
    if (cache.has(i)) return cache.get(i);
    const v = V[i],
      e = v.extensions?.EXT_meshopt_compression;
    let r;
    if (e) {
      r = new Uint8Array(e.count * e.byteStride);
      MeshoptDecoder.decodeGltfBuffer(r, e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter);
    } else r = new Uint8Array(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength));
    cache.set(i, r);
    return r;
  };
  /** dados de um acessor, sem buracos: [vetor, componentes] */
  const le = (i) => {
    const a = J.accessors[i],
      A = TIPO[a.componentType],
      c = NUM[a.type],
      s = V[a.bufferView].byteStride ?? c * A.BYTES_PER_ELEMENT,
      u = vista(a.bufferView),
      r = new A(a.count * c),
      o = (a.byteOffset ?? 0) + u.byteOffset;
    for (let k = 0; k < a.count; k++) r.set(new A(u.buffer.slice(o + k * s, o + k * s + c * A.BYTES_PER_ELEMENT)), k * c);
    return [r, c, a];
  };
  const fora = [];
  let tam = 0;
  const guarda = (d, extra = {}) => {
    const f = (8 - (tam % 8)) % 8;
    if (f) fora.push(Buffer.alloc(f));
    tam += f;
    fora.push(Buffer.from(d.buffer, d.byteOffset, d.byteLength));
    const o = tam;
    tam += d.byteLength;
    return { byteOffset: o, byteLength: d.byteLength, ...extra };
  };
  const vistas = [],
    acs = [],
    mapaAc = new Map(),
    mapaV = new Map();
  let cru = 0; // tamanho do "buffer" descomprimido de reserva
  const comprime = (dado, count, stride, modo, alvo) => {
    const u = new Uint8Array(dado.buffer, dado.byteOffset, dado.byteLength),
      e = MeshoptEncoder.encodeGltfBuffer(u, count, stride, modo),
      g = guarda(e),
      v = {
        buffer: 1,
        byteOffset: cru,
        byteLength: u.length,
        target: alvo,
        extensions: { EXT_meshopt_compression: { buffer: 0, ...g, mode: modo, byteStride: stride, count } },
      };
    if (modo === 'ATTRIBUTES') v.byteStride = stride;
    cru += u.length + ((8 - (u.length % 8)) % 8);
    vistas.push(v);
    return vistas.length - 1;
  };
  let antes = 0,
    depois = 0;
  const total = J.meshes.reduce((s, m) => s + m.primitives.reduce((t, p) => t + J.accessors[p.indices].count / 3, 0), 0);
  for (const m of J.meshes)
    for (const p of m.primitives) {
      const [I0, ,] = le(p.indices),
        nomes = Object.keys(p.attributes),
        A = Object.fromEntries(nomes.map((k) => [k, le(p.attributes[k])])),
        nv = J.accessors[p.attributes.POSITION].count,
        flut = ([r, c, a], x = c) => {
          const f = new Float32Array(nv * x),
            q = a.normalized ? NORMA[a.componentType] : 1;
          for (let i = 0; i < nv; i++) for (let k = 0; k < x; k++) f[i * x + k] = r[i * c + k] / q;
          return f;
        };
      let I = Uint32Array.from(I0);
      antes += I.length / 3;
      if (tri < 1 && I.length > 300) {
        const P = flut(A.POSITION, 3),
          N = flut(A.NORMAL, 3),
          T = flut(A.TEXCOORD_0, 2),
          at = new Float32Array(nv * 5);
        for (let i = 0; i < nv; i++) at.set([N[3 * i], N[3 * i + 1], N[3 * i + 2], T[2 * i], T[2 * i + 1]], 5 * i);
        // peças pequenas perdem menos: a conta é por peça, com um mínimo
        const parte = I.length / 3 / total,
          alvo = Math.max(300, Math.round((I.length * Math.min(1, tri * (parte < 0.04 ? 1.35 : 1))) / 3) * 3),
          [S] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, at, 5, [0.35, 0.35, 0.35, 0.6, 0.6], null, alvo, erro, ['Prune']);
        I = S;
      }
      depois += I.length / 3;
      const [novo, usados] = MeshoptEncoder.reorderMesh(I, true, true);
      for (const k of nomes) {
        const [r, c, a] = A[k],
          B = r.constructor,
          s = Math.ceil((c * B.BYTES_PER_ELEMENT) / 4) * 4,
          w = s / B.BYTES_PER_ELEMENT,
          q = new B(usados * w),
          lo = Array(c).fill(Infinity),
          hi = Array(c).fill(-Infinity);
        for (let i = 0; i < nv; i++) {
          const z = novo[i];
          if (z === 0xffffffff) continue;
          for (let e = 0; e < c; e++) {
            const x = r[i * c + e];
            q[z * w + e] = x;
            if (x < lo[e]) lo[e] = x;
            if (x > hi[e]) hi[e] = x;
          }
        }
        acs.push({
          type: a.type,
          componentType: a.componentType,
          count: usados,
          normalized: a.normalized,
          bufferView: comprime(q, usados, s, 'ATTRIBUTES', 34962),
          byteOffset: 0,
          ...(k === 'POSITION' ? { min: lo, max: hi } : {}),
        });
        p.attributes[k] = acs.length - 1;
      }
      const curto = usados < 65535,
        X = curto ? Uint16Array.from(I) : I;
      acs.push({
        type: 'SCALAR',
        componentType: curto ? 5123 : 5125,
        count: X.length,
        bufferView: comprime(X, X.length, curto ? 2 : 4, 'TRIANGLES', 34963),
        byteOffset: 0,
      });
      p.indices = acs.length - 1;
    }
  // o resto (ossos, animações) passa como estava
  const passaV = (i) => {
      if (mapaV.has(i)) return mapaV.get(i);
      const v = structuredClone(V[i]),
        e = v.extensions?.EXT_meshopt_compression;
      if (e) {
        Object.assign(e, guarda(bin.subarray(e.byteOffset, e.byteOffset + e.byteLength)));
        v.byteOffset = cru;
        cru += v.byteLength + ((8 - (v.byteLength % 8)) % 8);
      } else Object.assign(v, guarda(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)));
      vistas.push(v);
      mapaV.set(i, vistas.length - 1);
      return vistas.length - 1;
    },
    passaA = (i) => {
      if (!mapaAc.has(i)) {
        const a = structuredClone(J.accessors[i]);
        if (a.bufferView !== undefined) a.bufferView = passaV(a.bufferView);
        acs.push(a);
        mapaAc.set(i, acs.length - 1);
      }
      return mapaAc.get(i);
    };
  for (const s of J.skins ?? []) if (s.inverseBindMatrices !== undefined) s.inverseBindMatrices = passaA(s.inverseBindMatrices);
  for (const a of J.animations ?? [])
    for (const s of a.samplers) {
      s.input = passaA(s.input);
      s.output = passaA(s.output);
    }
  const deRelevo = new Set(
    (J.materials ?? [])
      .filter((m) => m.normalTexture)
      .map((m) => J.textures[m.normalTexture.index])
      .map((t) => t.extensions?.KHR_texture_basisu?.source ?? t.source),
  );
  (J.images ?? []).forEach((im, i) => {
    const v = V[im.bufferView];
    let d = Buffer.from(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength));
    if (im.mimeType === 'image/ktx2') d = encolhe(d, deRelevo.has(i) ? normal : lado);
    vistas.push({ buffer: 0, ...guarda(d) });
    im.bufferView = vistas.length - 1;
  });
  J.bufferViews = vistas;
  J.accessors = acs;
  J.buffers = [{ byteLength: tam }, { byteLength: cru, extensions: { EXT_meshopt_compression: { fallback: true } } }];
  let t = Buffer.from(JSON.stringify(J));
  t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)]);
  const c = Buffer.concat([...fora, Buffer.alloc((4 - (tam % 4)) % 4)]),
    cab = Buffer.alloc(20),
    cb = Buffer.alloc(8);
  cab.writeUInt32LE(0x46546c67, 0);
  cab.writeUInt32LE(2, 4);
  cab.writeUInt32LE(28 + t.length + c.length, 8);
  cab.writeUInt32LE(t.length, 12);
  cab.writeUInt32LE(0x4e4f534a, 16);
  cb.writeUInt32LE(c.length, 0);
  cb.writeUInt32LE(0x004e4942, 4);
  return { glb: Buffer.concat([cab, t, cb, c]), antes, depois };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , de, para, ...r] = process.argv,
    o = {};
  for (let i = 0; i < r.length; i += 2) o[r[i].slice(2)] = +r[i + 1];
  const b = readFileSync(de),
    s = await dieta(b, o);
  writeFileSync(para, s.glb);
  console.log(
    para.split('/').pop(),
    `${(b.length / 1048576).toFixed(1)} → ${(s.glb.length / 1048576).toFixed(1)} MB;`,
    `${Math.round(s.antes)} → ${Math.round(s.depois)} triângulos`,
  );
}
