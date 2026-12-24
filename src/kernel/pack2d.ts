/**
 * Encaixe de ilhas num quadrado pelas formas de verdade: ilhas pequenas entram nos vãos das grandes.
 * Cada ilha vem como triângulos 2D (x,y por canto, começando em zero) na mesma unidade.
 */
export interface Chart {
  tri: Float32Array;
  w: number;
  h: number;
}
export interface Placed {
  /** pixels da grade por unidade */ scale: number;
  size: number;
  /** x, y e giro (0 ou 1 = 90°) de cada ilha, em pixels da grade */ at: Float32Array;
  ok: boolean;
}
interface Bits {
  w: number;
  h: number;
  /** início das faixas de cada linha em S */ r: Uint32Array;
  S: Uint16Array;
  n: number;
}

/** desenha a ilha na grade, cobrindo todo pixel tocado, e guarda faixas por linha */
function raster(c: Chart, s: number, turn: boolean, buf: { a: Uint8Array }): Bits {
  const w = Math.max(1, Math.ceil((turn ? c.h : c.w) * s + 1e-6)),
    h = Math.max(1, Math.ceil((turn ? c.w : c.h) * s + 1e-6)),
    n = w * h;
  if (buf.a.length < n) buf.a = new Uint8Array(n * 2);
  const A = buf.a.fill(0, 0, n),
    T = c.tri,
    H = c.h;
  for (let i = 0; i < T.length; i += 6) {
    let x0: number, y0: number, x1: number, y1: number, x2: number, y2: number;
    if (turn) {
      x0 = (H - T[i + 1]) * s;
      y0 = T[i] * s;
      x1 = (H - T[i + 3]) * s;
      y1 = T[i + 2] * s;
      x2 = (H - T[i + 5]) * s;
      y2 = T[i + 4] * s;
    } else {
      x0 = T[i] * s;
      y0 = T[i + 1] * s;
      x1 = T[i + 2] * s;
      y1 = T[i + 3] * s;
      x2 = T[i + 4] * s;
      y2 = T[i + 5] * s;
    }
    const ya = Math.max(0, Math.floor(Math.min(y0, y1, y2))),
      yb = Math.min(h - 1, Math.floor(Math.max(y0, y1, y2)));
    for (let y = ya; y <= yb; y++) {
      // trecho do triângulo dentro da linha
      let lo = Infinity,
        hi = -Infinity;
      const t = y,
        b = y + 1;
      for (let k = 0; k < 3; k++) {
        const ax = k === 0 ? x0 : k === 1 ? x1 : x2,
          ay = k === 0 ? y0 : k === 1 ? y1 : y2,
          bx = k === 0 ? x1 : k === 1 ? x2 : x0,
          by = k === 0 ? y1 : k === 1 ? y2 : y0;
        if (ay >= t && ay <= b) {
          if (ax < lo) lo = ax;
          if (ax > hi) hi = ax;
        }
        for (const q of [t, b])
          if (ay < q !== by < q) {
            const x = ax + ((q - ay) / (by - ay)) * (bx - ax);
            if (x < lo) lo = x;
            if (x > hi) hi = x;
          }
      }
      if (hi < lo) continue;
      const a = Math.max(0, Math.floor(lo)),
        e = Math.min(w - 1, Math.floor(hi));
      A.fill(1, y * w + a, y * w + e + 1);
    }
  }
  const r = new Uint32Array(h + 1),
    S: number[] = [];
  let k = 0;
  for (let y = 0; y < h; y++) {
    let x = 0;
    const o = y * w;
    while (x < w) {
      while (x < w && !A[o + x]) x++;
      if (x >= w) break;
      const a = x;
      while (x < w && A[o + x]) x++;
      S.push(a, x);
      k += x - a;
    }
    r[y + 1] = S.length;
  }
  return { w, h, r, S: Uint16Array.from(S), n: k };
}

/** tenta encaixar tudo na escala s */
function attempt(C: Chart[], ord: number[], s: number, W: number, pad: number, buf: { a: Uint8Array }): Float32Array | null {
  // próxima posição ocupada e próxima livre a partir de cada pixel da linha
  const occ = new Uint8Array(W * W),
    busy = new Uint16Array(W * (W + 1)).fill(W),
    free = new Uint16Array(W * (W + 1)),
    at = new Float32Array(C.length * 3),
    disk = Array.from({ length: 2 * pad + 1 }, (_, i) => Math.floor(Math.sqrt((pad + 0.4) ** 2 - (i - pad) ** 2)));
  for (let y = 0; y < W; y++) for (let x = 0; x <= W; x++) free[y * (W + 1) + x] = x;
  const hint = new Map<number, number>();
  const find = (b: Bits, from: number, lim: number): [number, number] | null => {
    const { w, h, r, S } = b;
    if (w > W || h > W) return null;
    // começa pela linha mais larga: é a que mais barra
    let wide = 0,
      ww = 0;
    for (let i = 0; i < h; i++)
      if (r[i + 1] > r[i] && S[r[i + 1] - 1] - S[r[i]] > ww) {
        ww = S[r[i + 1] - 1] - S[r[i]];
        wide = i;
      }
    for (let y = from; y + h <= W && y < lim; y++) {
      let x = 0,
        i = wide,
        left = h;
      while (left > 0) {
        const o = (y + i) * (W + 1);
        let moved = false;
        for (let k = r[i]; k < r[i + 1]; k += 2) {
          const p = busy[o + x + S[k]];
          if (p < x + S[k + 1]) {
            x = free[o + p] - S[k];
            moved = true;
            break;
          }
        }
        if (moved) {
          if (x + w > W) break;
          left = h;
          continue;
        }
        left--;
        if (++i === h) i = 0;
      }
      if (left === 0) return [x, y];
    }
    return null;
  };
  for (const c of ord) {
    const a = raster(C[c], s, false, buf),
      sq = Math.abs(a.w - a.h) <= 1 && a.w < 6,
      b = sq ? null : raster(C[c], s, true, buf),
      key = Math.round(Math.log2(a.w * a.h + 1) * 2),
      st = Math.max(0, (hint.get(key) ?? 0) - Math.max(2, Math.min(a.w, a.h)));
    let p = find(a, st, W),
      q = b && find(b, st, p ? p[1] + a.h + 1 : W);
    if (!p && !q) return null;
    // fica com o giro que sobe menos
    let bits = a,
      turn = 0;
    if (q && (!p || q[1] + b!.h < p[1] + a.h)) {
      p = q;
      bits = b!;
      turn = 1;
    }
    const [x, y] = p!;
    hint.set(key, y);
    at[3 * c] = x;
    at[3 * c + 1] = y;
    at[3 * c + 2] = turn;
    // marca com a folga em volta
    const y0 = Math.max(0, y - pad),
      y1 = Math.min(W - 1, y + bits.h - 1 + pad);
    for (let j = 0; j < bits.h; j++)
      for (let k = bits.r[j]; k < bits.r[j + 1]; k += 2)
        for (let d = -pad; d <= pad; d++) {
          const yy = y + j + d;
          if (yy < 0 || yy >= W) continue;
          const g = disk[d + pad];
          occ.fill(1, yy * W + Math.max(0, x + bits.S[k] - g), yy * W + Math.min(W, x + bits.S[k + 1] + g));
        }
    for (let yy = y0; yy <= y1; yy++) {
      const o = yy * W,
        z = yy * (W + 1);
      let nb = W,
        nf = W;
      busy[z + W] = W;
      free[z + W] = W;
      for (let i = W - 1; i >= 0; i--) {
        if (occ[o + i]) nb = i;
        else nf = i;
        busy[z + i] = nb;
        free[z + i] = nf;
      }
    }
  }
  return at;
}

/** maior escala em que todas as ilhas cabem */
export function packCharts(C: Chart[], pad: number, W = 1024): Placed {
  let A = 0,
    per = 0,
    big = 0;
  for (const c of C) {
    for (let i = 0; i < c.tri.length; i += 6) {
      const T = c.tri;
      A += Math.abs((T[i + 2] - T[i]) * (T[i + 5] - T[i + 1]) - (T[i + 4] - T[i]) * (T[i + 3] - T[i + 1])) / 2;
    }
    per += c.w + c.h;
    big = Math.max(big, Math.min(c.w, c.h), Math.max(c.w, c.h));
  }
  const ord = C.map((_, i) => i).sort((a, b) => Math.max(C[b].w, C[b].h) - Math.max(C[a].w, C[a].h) || C[b].w * C[b].h - C[a].w * C[a].h),
    buf = { a: new Uint8Array(4096) },
    guess = (k: number) => {
      const b = per * (pad + 1.2);
      return (-b + Math.sqrt(b * b + 4 * A * k * W * W)) / (2 * A + 1e-30);
    };
  let lo = 0,
    hi = Math.min(W / (big || 1), guess(1.0)),
    s = Math.min(hi, guess(0.8)),
    best: Float32Array | null = null,
    bs = 0;
  for (let i = 0; i < 24; i++) {
    const r = attempt(C, ord, s, W, pad, buf);
    if (r) {
      best = r;
      bs = lo = s;
    } else hi = s;
    if (best && (hi - lo < hi * 0.012 || i >= 7)) break;
    s = best ? (lo + hi) / 2 : s * 0.9;
  }
  return { scale: bs || 1, size: W, at: best ?? new Float32Array(C.length * 3), ok: !!best };
}
