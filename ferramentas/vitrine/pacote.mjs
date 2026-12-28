// node pacote.mjs <ficha.mjs> <pasta com os .glb e nomes.json> <saida>
// Junta as partes exportadas (exporta.cjs com "grupos"), calcula a sombra de contato e o balanço do vento em cada ponto,
// faz a malha leve da sombra, comprime tudo em malha.bin e separa as figuras.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { MeshoptEncoder } from 'meshoptimizer/encoder';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { DETALHES } from './detalhe.js';

/* árvore de caixas e raio: a sombra de contato é quanto de cada ponto o resto do corpo tapa */
function arvore(P, I) {
  const n = I.length / 3,
    C = new Float32Array(n * 3),
    B = new Float32Array(n * 6),
    id = new Uint32Array(n),
    box = new Float32Array(n * 12),
    info = new Int32Array(n * 4);
  for (let t = 0; t < n; t++) {
    id[t] = t;
    for (let k = 0; k < 3; k++) {
      const a = P[3 * I[3 * t] + k],
        b = P[3 * I[3 * t + 1] + k],
        c = P[3 * I[3 * t + 2] + k];
      B[6 * t + k] = Math.min(a, b, c);
      B[6 * t + 3 + k] = Math.max(a, b, c);
      C[3 * t + k] = (a + b + c) / 3;
    }
  }
  let m = 0;
  const faz = (s, e) => {
    const k = m++,
      b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9],
      q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let i = s; i < e; i++)
      for (let c = 0; c < 3; c++) {
        const t = id[i];
        b[c] = Math.min(b[c], B[6 * t + c]);
        b[c + 3] = Math.max(b[c + 3], B[6 * t + 3 + c]);
        q[c] = Math.min(q[c], C[3 * t + c]);
        q[c + 3] = Math.max(q[c + 3], C[3 * t + c]);
      }
    box.set(b, 6 * k);
    if (e - s <= 4) {
      info[2 * k] = -s - 1;
      info[2 * k + 1] = e - s;
      return k;
    }
    const d = [0, 1, 2].map((c) => q[c + 3] - q[c]),
      ax = d.indexOf(Math.max(...d)),
      meio = (q[ax] + q[ax + 3]) / 2;
    let i = s,
      j = e - 1;
    while (i <= j)
      if (C[3 * id[i] + ax] < meio) i++;
      else [id[i], id[j--]] = [id[j], id[i]];
    if (i === s || i === e) i = (s + e) >> 1;
    faz(s, i);
    info[2 * k] = faz(i, e);
    return k;
  };
  faz(0, n);
  return { box: box.slice(0, 6 * m), info: info.slice(0, 2 * m), id };
}
function raio(P, I, { box, info, id }) {
  const pilha = new Int32Array(128);
  return (ox, oy, oz, dx, dy, dz, D) => {
    const ix = 1 / dx,
      iy = 1 / dy,
      iz = 1 / dz;
    let s = 1,
      best = D;
    pilha[0] = 0;
    while (s) {
      const k = pilha[--s],
        b = 6 * k;
      let a = (box[b] - ox) * ix,
        c = (box[b + 3] - ox) * ix,
        lo = Math.min(a, c),
        hi = Math.max(a, c);
      a = (box[b + 1] - oy) * iy;
      c = (box[b + 4] - oy) * iy;
      lo = Math.max(lo, Math.min(a, c));
      hi = Math.min(hi, Math.max(a, c));
      a = (box[b + 2] - oz) * iz;
      c = (box[b + 5] - oz) * iz;
      lo = Math.max(lo, Math.min(a, c));
      hi = Math.min(hi, Math.max(a, c));
      if (hi < Math.max(0, lo) || lo > best) continue;
      const w = info[2 * k];
      if (w >= 0) {
        pilha[s++] = w;
        pilha[s++] = k + 1;
        continue;
      }
      for (let q = -w - 1, e = q + info[2 * k + 1]; q < e; q++) {
        const t = 3 * id[q],
          p0 = 3 * I[t],
          p1 = 3 * I[t + 1],
          p2 = 3 * I[t + 2],
          ax = P[p1] - P[p0],
          ay = P[p1 + 1] - P[p0 + 1],
          az = P[p1 + 2] - P[p0 + 2],
          bx = P[p2] - P[p0],
          by = P[p2 + 1] - P[p0 + 1],
          bz = P[p2 + 2] - P[p0 + 2],
          hx = dy * bz - dz * by,
          hy = dz * bx - dx * bz,
          hz = dx * by - dy * bx,
          det = ax * hx + ay * hy + az * hz;
        if (Math.abs(det) < 1e-14) continue;
        const f = 1 / det,
          sx = ox - P[p0],
          sy = oy - P[p0 + 1],
          sz = oz - P[p0 + 2],
          u = f * (sx * hx + sy * hy + sz * hz);
        if (u < 0 || u > 1) continue;
        const qx = sy * az - sz * ay,
          qy = sz * ax - sx * az,
          qz = sx * ay - sy * ax,
          v = f * (dx * qx + dy * qy + dz * qz);
        if (v < 0 || u + v > 1) continue;
        const d = f * (bx * qx + by * qy + bz * qz);
        if (d > 1e-5 && d < best) best = d;
      }
    }
    return best;
  };
}
const RAIOS = 72,
  ALCANCE = 0.55;
if (!isMainThread) {
  const { P, I, A, V, N, de, ate } = workerData,
    R = raio(P, I, A),
    out = new Uint8Array(ate - de),
    dirs = Array.from({ length: RAIOS }, (_, i) => {
      const u = (i + 0.5) / RAIOS,
        r = Math.sqrt(u),
        a = i * 2.399963;
      return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)];
    });
  for (let i = de; i < ate; i++) {
    const [x, y, z] = V.subarray(3 * i, 3 * i + 3),
      [nx, ny, nz] = N.subarray(3 * i, 3 * i + 3),
      s = nz >= 0 ? 1 : -1,
      a = -1 / (s + nz),
      b = nx * ny * a,
      t = [1 + s * nx * nx * a, s * b, -s * nx],
      q = [b, s + ny * ny * a, -ny],
      g = ((i * 0.618034) % 1) * 6.2832,
      cg = Math.cos(g),
      sg = Math.sin(g);
    let o = 0;
    for (const [u0, v0, w] of dirs) {
      const u = u0 * cg - v0 * sg,
        v = u0 * sg + v0 * cg,
        d = R(
          x + nx * 0.0016,
          y + ny * 0.0016,
          z + nz * 0.0016,
          u * t[0] + v * q[0] + w * nx,
          u * t[1] + v * q[1] + w * ny,
          u * t[2] + v * q[2] + w * nz,
          ALCANCE,
        );
      if (d < ALCANCE) o += (1 - d / ALCANCE) ** 1.3;
    }
    out[i - de] = Math.round(255 * Math.max(0, 1 - o / RAIOS));
  }
  parentPort.postMessage(out);
} else {
  const [, , arqFicha, dir, saida] = process.argv,
    F = (await import(pathToFileURL(path.resolve(arqFicha)).href)).default,
    t0 = Date.now(),
    diz = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s', ...a);
  fs.mkdirSync(saida, { recursive: true });
  await MeshoptEncoder.ready;
  await MeshoptSimplifier.ready;

  /* lê os .glb */
  const TIPO = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array },
    COMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 },
    G = F.partes.map((nome) => {
      const b = fs.readFileSync(`${dir}/${nome}.glb`),
        nj = b.readUInt32LE(12),
        j = JSON.parse(b.subarray(20, 20 + nj).toString()),
        bin = b.subarray(28 + nj),
        L = { P: [], N: [], T: [], U: [], I: [] },
        acc = (i) => {
          const a = j.accessors[i],
            v = j.bufferViews[a.bufferView],
            K = TIPO[a.componentType],
            n = COMP[a.type],
            o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0),
            sz = K.BYTES_PER_ELEMENT,
            st = v.byteStride || n * sz,
            out = new K(a.count * n),
            raw = new Uint8Array(out.buffer);
          for (let k = 0; k < a.count; k++) raw.set(bin.subarray(o + k * st, o + k * st + n * sz), k * n * sz);
          return out;
        },
        junta = (k, a) => {
          for (const v of a) L[k].push(v);
        };
      for (const nd of j.nodes) {
        if (nd.mesh === undefined) continue;
        if (nd.matrix || nd.rotation || nd.scale || nd.translation) throw new Error('Nó com transformação: ' + nd.name);
        for (const p of j.meshes[nd.mesh].primitives) {
          const base = L.P.length / 3,
            a = p.attributes;
          junta('P', acc(a.POSITION));
          junta('N', acc(a.NORMAL));
          junta('T', acc(a.TANGENT));
          junta('U', acc(a.TEXCOORD_0));
          for (const v of acc(p.indices)) L.I.push(v + base);
        }
      }
      return {
        nome,
        j,
        bin,
        P: Float32Array.from(L.P),
        N: Float32Array.from(L.N),
        T: Float32Array.from(L.T),
        U: Float32Array.from(L.U),
        I: Uint32Array.from(L.I),
      };
    }),
    nv = G.reduce((a, q) => a + q.P.length / 3, 0),
    ni = G.reduce((a, q) => a + q.I.length, 0),
    sab = (K, n) => new K(new SharedArrayBuffer(n * K.BYTES_PER_ELEMENT)),
    P = sab(Float32Array, nv * 3),
    N = sab(Float32Array, nv * 3),
    I = sab(Uint32Array, ni);
  let b = 0,
    c = 0;
  for (const q of G) {
    P.set(q.P, 3 * b);
    N.set(q.N, 3 * b);
    q.b = b;
    for (let i = 0; i < q.I.length; i++) I[c + i] = q.I[i] + b;
    b += q.P.length / 3;
    c += q.I.length;
  }
  diz(nv, 'pontos', ni / 3, 'triângulos');

  /* sombra de contato no corpo e no chão, em quatro linhas de execução */
  const A = arvore(P, I),
    roda = async (V, NN, n) => {
      const L = await Promise.all(
          [0, 1, 2, 3].map(
            (k) =>
              new Promise((ok, no) => {
                const w = new Worker(new URL(import.meta.url), {
                  workerData: { P, I, A, V, N: NN, de: Math.floor((n * k) / 4), ate: Math.floor((n * (k + 1)) / 4) },
                });
                w.on('message', ok);
                w.on('error', no);
              }),
          ),
        ),
        o = new Uint8Array(n);
      let p = 0;
      for (const q of L) {
        o.set(q, p);
        p += q.length;
      }
      return o;
    },
    // a conta é demorada: só refaz se alguma parte mudou
    guardada = `${saida}/oclusao.bin`,
    vale = fs.existsSync(guardada) && F.partes.every((n) => fs.statSync(`${dir}/${n}.glb`).mtimeMs < fs.statSync(guardada).mtimeMs),
    AO = vale ? new Uint8Array(fs.readFileSync(guardada)) : await roda(P, N, nv),
    K = 160,
    LC = 2.2,
    V = sab(Float32Array, K * K * 3),
    NC = sab(Float32Array, K * K * 3);
  for (let j = 0; j < K; j++)
    for (let i = 0; i < K; i++) {
      V.set([((i + 0.5) / K - 0.5) * LC, 0.0005, ((j + 0.5) / K - 0.5) * LC], 3 * (j * K + i));
      NC[3 * (j * K + i) + 1] = 1;
    }
  if (!vale) {
    fs.writeFileSync(`${saida}/chao.bin`, await roda(V, NC, K * K));
    fs.writeFileSync(guardada, AO);
  }
  diz('sombra de contato pronta');

  /* de que peça veio cada ponto: a peça detalhada mais próxima */
  const NM = JSON.parse(fs.readFileSync(`${dir}/nomes.json`)),
    le = (s, T) => {
      const u = Uint8Array.from(Buffer.from(s, 'base64'));
      return new T(u.buffer);
    },
    Q = le(NM.p, Float32Array),
    D = le(NM.d, Uint16Array),
    H = 0.012,
    cel = new Map(),
    key = (x, y, z) => (Math.floor(x / H) + 512) * 1048576 + (Math.floor(y / H) + 512) * 1024 + Math.floor(z / H) + 512;
  for (let i = 0; i < D.length; i++) {
    const k = key(Q[3 * i], Q[3 * i + 1], Q[3 * i + 2]),
      L = cel.get(k);
    L ? L.push(i) : cel.set(k, [i]);
  }
  const nomeDe = (x, y, z) => {
      let bd = 1e9,
        bi = -1;
      for (let r = 1; r < 3 && bi < 0; r++)
        for (let a = -r; a <= r; a++)
          for (let e = -r; e <= r; e++)
            for (let f = -r; f <= r; f++)
              for (const j of cel.get(key(x + a * H, y + e * H, z + f * H)) ?? []) {
                const d = (Q[3 * j] - x) ** 2 + (Q[3 * j + 1] - y) ** 2 + (Q[3 * j + 2] - z) ** 2;
                if (d < bd) [bd, bi] = [d, D[j]];
              }
      return bi < 0 ? '' : NM.nomes[bi];
    },
    vento = new Uint8Array(2 * nv),
    materia = new Uint8Array(nv);
  for (const q of G)
    for (let i = 0; i < q.P.length / 3; i++) {
      const [x, y, z] = q.P.subarray(3 * i, 3 * i + 3),
        onde = { parte: q.nome, peca: nomeDe(x, y, z), x, y, z },
        [w, f] = F.vento(onde) ?? [0, 0];
      materia[q.b + i] = 1 + DETALHES.indexOf(F.materia?.(onde) ?? '');
      vento[2 * (q.b + i)] = Math.round(255 * Math.max(0, Math.min(1, w)));
      vento[2 * (q.b + i) + 1] = Math.round(255 * (((f % 1) + 1) % 1));
    }
  diz('vento e matéria prontos');

  /* caixa comum, arredondamento e compressão */
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < 3 * nv; i++) {
    lo[i % 3] = Math.min(lo[i % 3], P[i]);
    hi[i % 3] = Math.max(hi[i % 3], P[i]);
  }
  const ficha = {
      titulo: F.titulo,
      busca: F.busca,
      tema: F.tema,
      cores: F.cores,
      botao: F.botao,
      detalhe: !!F.materia,
      exposicao: F.exposicao,
      luz: F.luz,
      caixa: [lo, hi],
      chao: { lado: K, metros: LC },
      vistas: F.vistas,
      partes: [],
    },
    blocos = [],
    // só os bits que se enxergam: o resto é ruído que não comprime
    s16 = (v, bits) => Math.max(-32767, Math.min(32767, Math.round(v * 2 ** (bits - 1)) * 2 ** (16 - bits))),
    u16 = (v, bits) => Math.max(0, Math.min(65535, Math.round(v * 2 ** bits) * 2 ** (16 - bits)));
  let off = 0;
  const poe = (u) => {
    const o = off,
      f = (4 - (u.length & 3)) & 3;
    blocos.push(u, new Uint8Array(f));
    off += u.length + f;
    return [o, u.length];
  };
  for (const q of G) {
    const m = q.j.materials[0],
      tri = Array.from({ length: q.I.length / 3 }, (_, t) => t),
      // folha grande demais para o compressor: vira duas, a metade esquerda e a direita (nenhuma peça passa do meio)
      pedacos = F.metades?.includes(q.nome) ? [0, 1] : [null];
    for (const lado of pedacos) {
      const nome = q.nome + (lado === null ? '' : lado + 1),
        idx = Uint32Array.from(
          tri
            .filter((t) => lado === null || +(q.U[2 * q.I[3 * t]] + q.U[2 * q.I[3 * t + 1]] + q.U[2 * q.I[3 * t + 2]] > 1.5) === lado)
            .flatMap((t) => [...q.I.subarray(3 * t, 3 * t + 3)]),
        ),
        [mapa, un] = MeshoptEncoder.reorderMesh(idx, true, true),
        buf = new ArrayBuffer(un * 32),
        dv = new DataView(buf),
        pos = new Float32Array(un * 3);
      for (let i = 0; i < mapa.length; i++) {
        const w = mapa[i];
        if (w === 0xffffffff) continue;
        const o = w * 32;
        for (let k = 0; k < 3; k++) {
          const v = q.P[3 * i + k];
          pos[3 * w + k] = v;
          dv.setUint16(o + 2 * k, u16((v - lo[k]) / (hi[k] - lo[k]), 15), true);
          dv.setInt16(o + 8 + 2 * k, s16(q.N[3 * i + k], 10), true);
          dv.setInt16(o + 16 + 2 * k, s16(q.T[4 * i + k], 8), true);
        }
        dv.setInt16(o + 22, q.T[4 * i + 3] < 0 ? -32767 : 32767, true);
        dv.setUint16(o + 24, u16(lado === null ? q.U[2 * i] : 2 * q.U[2 * i] - lado, 14), true);
        dv.setUint16(o + 26, u16(q.U[2 * i + 1], 14), true);
        dv.setUint8(o + 28, AO[q.b + i]);
        dv.setUint8(o + 29, vento[2 * (q.b + i)]);
        dv.setUint8(o + 30, vento[2 * (q.b + i) + 1]);
        dv.setUint8(o + 31, materia[q.b + i]);
      }
      const [leve0] = MeshoptSimplifier.simplify(idx, pos, 3, 3 * Math.floor((idx.length / 3) * (F.sombra ?? 0.25)), 0.02, ['Permissive']),
        leve = Uint32Array.from(leve0),
        bytes = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength),
        v = poe(MeshoptEncoder.encodeVertexBuffer(new Uint8Array(buf), un, 32)),
        i = poe(MeshoptEncoder.encodeIndexBuffer(bytes(idx), idx.length, 4)),
        s = poe(MeshoptEncoder.encodeIndexBuffer(bytes(leve), leve.length, 4));
      ficha.partes.push({
        nome,
        vertices: un,
        indices: idx.length,
        leve: leve.length,
        v,
        i,
        s,
        luz: !!m.emissiveTexture,
        brilho: m.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1,
      });
      diz(
        nome,
        un,
        'pontos',
        idx.length / 3,
        'triângulos',
        leve.length / 3,
        'na sombra',
        ((v[1] + i[1] + s[1]) / 1048576).toFixed(2),
        'MB',
      );
    }
    const figura = (t, k) => {
      if (!t) return;
      const im = q.j.images[q.j.textures[t.index].source],
        bv = q.j.bufferViews[im.bufferView],
        a = bv.byteOffset ?? 0;
      fs.writeFileSync(`${saida}/${q.nome}_${k}.png`, q.bin.subarray(a, a + bv.byteLength));
    };
    figura(m.pbrMetallicRoughness.baseColorTexture, 'cor');
    figura(m.pbrMetallicRoughness.metallicRoughnessTexture, 'orm');
    figura(m.normalTexture, 'normal');
    figura(m.emissiveTexture, 'luz');
  }
  fs.writeFileSync(`${saida}/malha.bin`, Buffer.concat(blocos.map((u) => Buffer.from(u.buffer, u.byteOffset, u.byteLength))));
  fs.writeFileSync(`${saida}/ficha.json`, JSON.stringify(ficha));
  diz('malha.bin', (off / 1048576).toFixed(2), 'MB');
}
