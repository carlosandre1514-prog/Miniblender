/** Para cada ponto da textura única, acha o ponto da peça detalhada que ele deve copiar. */
import type { High, Low } from './low.ts';
import { Tree } from './tree.ts';

/** lado do ladrilho em que se anota quais peças aparecem */
export const TILE = 64;
export interface Band {
  /** 4 números por ponto: triângulo (15 bits altos com marca de válido), u e v */ map: Uint16Array;
  /** pares ladrilho, peça */ tiles: Uint32Array;
  /** quantos pontos caíram na busca de emergência */ lost: number;
  n: number;
}
export class Match {
  private T: Tree;
  private low: Low;
  private own: Uint8Array[];
  private rel: Uint8Array | null = null;
  private all: Uint8Array;
  private flat: number;
  private D: number;
  private h: number;
  constructor(low: Low, high: High) {
    this.low = low;
    this.flat = high.flat;
    this.T = new Tree(high.position, high.index, high.tag);
    const n = high.flat * 2;
    this.own = Array.from({ length: high.flat }, (_, k) => {
      const o = new Uint8Array(n);
      o[k] = 1;
      return o;
    });
    this.all = new Uint8Array(n).fill(1);
    for (let i = 0; i < high.tag.length; i++)
      if (high.tag[i] >= high.flat) {
        this.rel ??= new Uint8Array(n);
        this.rel[high.tag[i]] = 1;
      }
    this.D = Math.min(low.diag * 0.02, Math.max(low.error * 3.5, low.diag * 0.0025));
    this.h = low.diag * 0.02;
  }
  /** faixa da textura: res é o lado inteiro; x0, y0, w, h o pedaço pedido */
  band(res: number, x0: number, y0: number, w: number, h: number): Band {
    const { low, T, own, rel, all, D, flat } = this,
      { position: P, normal: N, uv: U, index: I, tag } = low,
      map = new Uint16Array(w * h * 4),
      state = new Uint8Array(w * h),
      tw = Math.ceil(w / TILE),
      seen = new Map<number, Set<number>>(),
      H = this.h;
    let lost = 0,
      count = 0;
    for (const t of low.own) {
      const a = I[3 * t],
        b = I[3 * t + 1],
        c = I[3 * t + 2],
        ax = U[2 * a] * res - x0,
        ay = U[2 * a + 1] * res - y0,
        bx = U[2 * b] * res - x0,
        by = U[2 * b + 1] * res - y0,
        cx = U[2 * c] * res - x0,
        cy = U[2 * c + 1] * res - y0,
        mx = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 1.2)),
        Mx = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx) + 0.2)),
        my = Math.max(0, Math.floor(Math.min(ay, by, cy) - 1.2)),
        My = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy) + 0.2));
      if (mx > Mx || my > My) continue;
      const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(det) < 1e-9) continue;
      // quanto de peso cada pixel de distância até a aresta representa
      const ea = Math.hypot(cx - bx, cy - by) / Math.abs(det),
        eb = Math.hypot(ax - cx, ay - cy) / Math.abs(det),
        ec = Math.hypot(bx - ax, by - ay) / Math.abs(det),
        part = tag[t],
        ok = own[part];
      for (let y = my; y <= My; y++)
        for (let x = mx; x <= Mx; x++) {
          const px = x + 0.5,
            py = y + 0.5;
          let wb = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / det,
            wc = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / det,
            wa = 1 - wb - wc,
            st = 2;
          if (wa < -1e-6 || wb < -1e-6 || wc < -1e-6) {
            // borda: o ponto logo ao lado da ilha copia o da aresta, para o filtro não puxar cor de fora
            if (wa < -0.8 * ea || wb < -0.8 * eb || wc < -0.8 * ec) continue;
            st = 1;
            wa = Math.max(0, wa);
            wb = Math.max(0, wb);
            wc = Math.max(0, wc);
            const s = 1 / (wa + wb + wc);
            wa *= s;
            wb *= s;
            wc *= s;
          }
          const q = y * w + x;
          if (state[q] >= st) continue;
          if (!state[q]) count++;
          state[q] = st;
          const X = P[3 * a] * wa + P[3 * b] * wb + P[3 * c] * wc,
            Y = P[3 * a + 1] * wa + P[3 * b + 1] * wb + P[3 * c + 1] * wc,
            Z = P[3 * a + 2] * wa + P[3 * b + 2] * wb + P[3 * c + 2] * wc;
          let nx = N[3 * a] * wa + N[3 * b] * wb + N[3 * c] * wc,
            ny = N[3 * a + 1] * wa + N[3 * b + 1] * wb + N[3 * c + 1] * wc,
            nz = N[3 * a + 2] * wa + N[3 * b + 2] * wb + N[3 * c + 2] * wc;
          const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
          nx /= l;
          ny /= l;
          nz /= l;
          let tri = -1,
            u = 0,
            v = 0,
            at = 0;
          if (T.cast(X, Y, Z, nx, ny, nz, 0, D, ok, -1)) {
            tri = T.tri;
            u = T.u;
            v = T.v;
            at = T.t;
          }
          if (T.cast(X, Y, Z, -nx, -ny, -nz, 0, tri < 0 ? D : at, ok, 1)) {
            tri = T.tri;
            u = T.u;
            v = T.v;
            at = -T.t;
          }
          if (tri < 0) {
            if (!T.near(X, Y, Z, D * 3, ok, nx, ny, nz, 0.3)) {
              lost++;
              if (!T.near(X, Y, Z, 1e9, ok, nx, ny, nz, -0.2) && !T.near(X, Y, Z, 1e9, ok)) T.near(X, Y, Z, 1e9, all);
            }
            tri = T.tri;
            u = T.u;
            v = T.v;
            at = 0;
          }
          // o que virou relevo aparece se estiver por cima
          if (rel && T.cast(X + nx * H, Y + ny * H, Z + nz * H, -nx, -ny, -nz, 0, H - at + D * 0.02, rel, 1)) {
            tri = T.tri;
            u = T.u;
            v = T.v;
          }
          if (tri < 0) continue;
          const o = T.order[tri],
            j = 4 * q;
          map[j] = o & 0xffff;
          map[j + 1] = (o >>> 16) | 0x8000;
          map[j + 2] = Math.min(65535, Math.max(0, Math.round(u * 65535)));
          map[j + 3] = Math.min(65535, Math.max(0, Math.round(v * 65535)));
          const g = ((y / TILE) | 0) * tw + ((x / TILE) | 0),
            k = T.tag[tri] % flat;
          let s = seen.get(k);
          if (!s) seen.set(k, (s = new Set()));
          s.add(g);
        }
    }
    const tiles: number[] = [];
    for (const [k, s] of seen) for (const g of s) tiles.push(g, k);
    return { map, tiles: Uint32Array.from(tiles), lost, n: count };
  }
}
