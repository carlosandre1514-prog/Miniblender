/** Árvore de triângulos em vetores simples: milhões de raios e buscas do ponto mais próximo sem criar objetos. */
export class Tree {
  P: Float32Array;
  I: Uint32Array;
  /** etiqueta de cada triângulo (peça de origem) */ tag: Int32Array;
  /** triângulo original de cada posição da árvore */ order: Uint32Array;
  private B: Float32Array;
  private L: Int32Array;
  private N: Int32Array;
  private st = new Int32Array(256);
  private sd = new Float64Array(256);
  /** último resultado: triângulo, distância e coordenadas dentro dele */ tri = -1;
  t = 0;
  u = 0;
  v = 0;
  constructor(P: Float32Array, I: Uint32Array, tag?: ArrayLike<number>) {
    const n = I.length / 3,
      lo = new Float32Array(n * 3),
      hi = new Float32Array(n * 3),
      cen = new Float32Array(n * 3);
    for (let t = 0; t < n; t++)
      for (let k = 0; k < 3; k++) {
        const a = P[3 * I[3 * t] + k],
          b = P[3 * I[3 * t + 1] + k],
          c = P[3 * I[3 * t + 2] + k];
        lo[3 * t + k] = Math.min(a, b, c);
        hi[3 * t + k] = Math.max(a, b, c);
        cen[3 * t + k] = (a + b + c) / 3;
      }
    const O = new Uint32Array(n);
    for (let i = 0; i < n; i++) O[i] = i;
    const cap = Math.max(1, 2 * n),
      B = new Float32Array(cap * 6),
      L = new Int32Array(cap),
      N = new Int32Array(cap),
      BIN = 12,
      cnt = new Int32Array(BIN),
      bb = new Float64Array(BIN * 6),
      sr = new Float64Array(BIN);
    let nn = 1;
    const st = [0, 0, n];
    const area = (a: ArrayLike<number>, o: number) => {
      const x = a[o + 3] - a[o],
        y = a[o + 4] - a[o + 1],
        z = a[o + 5] - a[o + 2];
      return x < 0 ? 0 : x * y + y * z + z * x;
    };
    while (st.length) {
      const e = st.pop()!,
        s = st.pop()!,
        id = st.pop()!;
      let x0 = Infinity,
        y0 = Infinity,
        z0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity,
        z1 = -Infinity,
        cx0 = Infinity,
        cy0 = Infinity,
        cz0 = Infinity,
        cx1 = -Infinity,
        cy1 = -Infinity,
        cz1 = -Infinity;
      for (let i = s; i < e; i++) {
        const t = 3 * O[i];
        if (lo[t] < x0) x0 = lo[t];
        if (lo[t + 1] < y0) y0 = lo[t + 1];
        if (lo[t + 2] < z0) z0 = lo[t + 2];
        if (hi[t] > x1) x1 = hi[t];
        if (hi[t + 1] > y1) y1 = hi[t + 1];
        if (hi[t + 2] > z1) z1 = hi[t + 2];
        if (cen[t] < cx0) cx0 = cen[t];
        if (cen[t] > cx1) cx1 = cen[t];
        if (cen[t + 1] < cy0) cy0 = cen[t + 1];
        if (cen[t + 1] > cy1) cy1 = cen[t + 1];
        if (cen[t + 2] < cz0) cz0 = cen[t + 2];
        if (cen[t + 2] > cz1) cz1 = cen[t + 2];
      }
      const q = 6 * id;
      B[q] = x0;
      B[q + 1] = y0;
      B[q + 2] = z0;
      B[q + 3] = x1;
      B[q + 4] = y1;
      B[q + 5] = z1;
      const m = e - s;
      if (m <= 3) {
        L[id] = s;
        N[id] = m;
        continue;
      }
      const dx = cx1 - cx0,
        dy = cy1 - cy0,
        dz = cz1 - cz0,
        ax = dx > dy ? (dx > dz ? 0 : 2) : dy > dz ? 1 : 2,
        c0 = ax === 0 ? cx0 : ax === 1 ? cy0 : cz0,
        w = ax === 0 ? dx : ax === 1 ? dy : dz;
      let i = s;
      if (w > 0) {
        // corte de menor custo entre poucas faixas
        const k = (BIN * 0.9999) / w;
        cnt.fill(0);
        for (let b = 0; b < BIN; b++) {
          bb[6 * b] = bb[6 * b + 1] = bb[6 * b + 2] = Infinity;
          bb[6 * b + 3] = bb[6 * b + 4] = bb[6 * b + 5] = -Infinity;
        }
        for (let j = s; j < e; j++) {
          const t = 3 * O[j],
            b = Math.floor((cen[t + ax] - c0) * k),
            o = 6 * b;
          cnt[b]++;
          for (let r = 0; r < 3; r++) {
            if (lo[t + r] < bb[o + r]) bb[o + r] = lo[t + r];
            if (hi[t + r] > bb[o + 3 + r]) bb[o + 3 + r] = hi[t + r];
          }
        }
        const acc = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
        let nr = 0;
        for (let b = BIN - 1; b > 0; b--) {
          nr += cnt[b];
          for (let r = 0; r < 3; r++) {
            if (bb[6 * b + r] < acc[r]) acc[r] = bb[6 * b + r];
            if (bb[6 * b + 3 + r] > acc[3 + r]) acc[3 + r] = bb[6 * b + 3 + r];
          }
          sr[b] = nr ? area(acc, 0) * nr : 0;
        }
        acc.fill(Infinity, 0, 3);
        acc.fill(-Infinity, 3, 6);
        let best = Infinity,
          cut = -1,
          nl = 0;
        for (let b = 0; b < BIN - 1; b++) {
          nl += cnt[b];
          for (let r = 0; r < 3; r++) {
            if (bb[6 * b + r] < acc[r]) acc[r] = bb[6 * b + r];
            if (bb[6 * b + 3 + r] > acc[3 + r]) acc[3 + r] = bb[6 * b + 3 + r];
          }
          if (!nl || nl === m) continue;
          const c = area(acc, 0) * nl + sr[b + 1];
          if (c < best) {
            best = c;
            cut = b;
          }
        }
        if (cut >= 0) {
          let j = e - 1;
          while (i <= j) {
            if (Math.floor((cen[3 * O[i] + ax] - c0) * k) <= cut) i++;
            else {
              const t = O[i];
              O[i] = O[j];
              O[j--] = t;
            }
          }
        }
      }
      if (i === s || i === e) i = (s + e) >> 1;
      const l = nn;
      nn += 2;
      L[id] = l;
      st.push(l, s, i, l + 1, i, e);
    }
    this.P = P;
    this.order = O;
    this.I = new Uint32Array(3 * n);
    this.tag = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const t = O[i];
      this.I[3 * i] = I[3 * t];
      this.I[3 * i + 1] = I[3 * t + 1];
      this.I[3 * i + 2] = I[3 * t + 2];
      this.tag[i] = tag ? tag[t] : 0;
    }
    this.B = B.slice(0, nn * 6);
    this.L = L.slice(0, nn);
    this.N = N.slice(0, nn);
  }
  get size() {
    return this.order.length;
  }
  /**
   * Raio entre t0 e t1. Guarda em tri, t, u, v o primeiro choque aceito.
   * ok(tag) diz quais peças contam; face: 1 só frentes, −1 só costas, 0 tanto faz. any para no primeiro que achar.
   */
  cast(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    t0: number,
    t1: number,
    ok: Uint8Array | null = null,
    face = 0,
    any = false,
  ): boolean {
    const { B, L, N, I, P, tag, st, sd } = this;
    this.tri = -1;
    if (!this.order.length) return false;
    const ix = 1 / (dx || 1e-30),
      iy = 1 / (dy || 1e-30),
      iz = 1 / (dz || 1e-30);
    let sp = 0,
      best = t1;
    st[0] = 0;
    sd[0] = t0;
    sp = 1;
    while (sp > 0) {
      const id = st[--sp];
      if (sd[sp] > best) continue;
      const n = N[id];
      if (n) {
        for (let t = L[id], e = t + n; t < e; t++) {
          if (ok && !ok[tag[t]]) continue;
          const a = 3 * I[3 * t],
            b = 3 * I[3 * t + 1],
            c = 3 * I[3 * t + 2],
            px = P[a],
            py = P[a + 1],
            pz = P[a + 2],
            ax = P[b] - px,
            ay = P[b + 1] - py,
            az = P[b + 2] - pz,
            bx = P[c] - px,
            by = P[c + 1] - py,
            bz = P[c + 2] - pz,
            hx = dy * bz - dz * by,
            hy = dz * bx - dx * bz,
            hz = dx * by - dy * bx,
            det = ax * hx + ay * hy + az * hz;
          if (det === 0 || (face > 0 && det < 0) || (face < 0 && det > 0)) continue;
          const f = 1 / det,
            sx = ox - px,
            sy = oy - py,
            sz = oz - pz,
            u = f * (sx * hx + sy * hy + sz * hz);
          if (!(u >= -1e-7 && u <= 1.0000001)) continue;
          const qx = sy * az - sz * ay,
            qy = sz * ax - sx * az,
            qz = sx * ay - sy * ax,
            v = f * (dx * qx + dy * qy + dz * qz);
          if (v < -1e-7 || u + v > 1.0000001) continue;
          const q = f * (bx * qx + by * qy + bz * qz);
          if (q >= t0 && q < best) {
            best = q;
            this.tri = t;
            this.u = u;
            this.v = v;
            if (any) {
              this.t = q;
              return true;
            }
          }
        }
        continue;
      }
      const l = L[id];
      let da = 0,
        db = 0,
        ha = false,
        hb = false;
      for (let k = 0; k < 2; k++) {
        const i = 6 * (l + k),
          x0 = (B[i] - ox) * ix,
          x1 = (B[i + 3] - ox) * ix,
          y0 = (B[i + 1] - oy) * iy,
          y1 = (B[i + 4] - oy) * iy,
          z0 = (B[i + 2] - oz) * iz,
          z1 = (B[i + 5] - oz) * iz;
        let n0 = x0 < x1 ? x0 : x1,
          f0 = x0 < x1 ? x1 : x0;
        const ny = y0 < y1 ? y0 : y1,
          fy = y0 < y1 ? y1 : y0,
          nz = z0 < z1 ? z0 : z1,
          fz = z0 < z1 ? z1 : z0;
        if (ny > n0) n0 = ny;
        if (nz > n0) n0 = nz;
        if (fy < f0) f0 = fy;
        if (fz < f0) f0 = fz;
        const hit = f0 * 1.0000004 >= n0 && f0 >= t0 && n0 <= best;
        if (k) {
          hb = hit;
          db = n0;
        } else {
          ha = hit;
          da = n0;
        }
      }
      if (ha && hb) {
        const near = da <= db ? 0 : 1;
        st[sp] = l + 1 - near;
        sd[sp++] = near ? da : db;
        st[sp] = l + near;
        sd[sp++] = near ? db : da;
      } else if (ha) {
        st[sp] = l;
        sd[sp++] = da;
      } else if (hb) {
        st[sp] = l + 1;
        sd[sp++] = db;
      }
    }
    if (this.tri < 0) return false;
    this.t = best;
    return true;
  }
  /** ponto mais próximo até a distância max; com n, só triângulos virados para o mesmo lado */
  near(
    x: number,
    y: number,
    z: number,
    max: number,
    ok: Uint8Array | null = null,
    nx = 0,
    ny = 0,
    nz = 0,
    minDot = -2,
  ): boolean {
    const { B, L, N, I, P, tag, st, sd } = this;
    this.tri = -1;
    if (!this.order.length) return false;
    let best = max * max,
      sp = 1;
    st[0] = 0;
    sd[0] = 0;
    while (sp > 0) {
      const id = st[--sp];
      if (sd[sp] >= best) continue;
      const n = N[id];
      if (n) {
        for (let t = L[id], e = t + n; t < e; t++) {
          if (ok && !ok[tag[t]]) continue;
          const a = 3 * I[3 * t],
            b = 3 * I[3 * t + 1],
            c = 3 * I[3 * t + 2],
            ax = P[a],
            ay = P[a + 1],
            az = P[a + 2],
            e1x = P[b] - ax,
            e1y = P[b + 1] - ay,
            e1z = P[b + 2] - az,
            e2x = P[c] - ax,
            e2y = P[c + 1] - ay,
            e2z = P[c + 2] - az;
          if (minDot > -2) {
            const mx = e1y * e2z - e1z * e2y,
              my = e1z * e2x - e1x * e2z,
              mz = e1x * e2y - e1y * e2x,
              l = Math.sqrt(mx * mx + my * my + mz * mz);
            if (l < 1e-30 || (mx * nx + my * ny + mz * nz) / l < minDot) continue;
          }
          const px = x - ax,
            py = y - ay,
            pz = z - az,
            d1 = e1x * px + e1y * py + e1z * pz,
            d2 = e2x * px + e2y * py + e2z * pz;
          let u = 0,
            v = 0;
          if (d1 <= 0 && d2 <= 0) {
            u = v = 0;
          } else {
            const qx = px - e1x,
              qy = py - e1y,
              qz = pz - e1z,
              d3 = e1x * qx + e1y * qy + e1z * qz,
              d4 = e2x * qx + e2y * qy + e2z * qz;
            if (d3 >= 0 && d4 <= d3) {
              u = 1;
              v = 0;
            } else {
              const vc = d1 * d4 - d3 * d2;
              if (vc <= 0 && d1 >= 0 && d3 <= 0) {
                u = d1 / (d1 - d3 || 1);
                v = 0;
              } else {
                const rx = px - e2x,
                  ry = py - e2y,
                  rz = pz - e2z,
                  d5 = e1x * rx + e1y * ry + e1z * rz,
                  d6 = e2x * rx + e2y * ry + e2z * rz;
                if (d6 >= 0 && d5 <= d6) {
                  u = 0;
                  v = 1;
                } else {
                  const vb = d5 * d2 - d1 * d6;
                  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
                    u = 0;
                    v = d2 / (d2 - d6 || 1);
                  } else {
                    const va = d3 * d6 - d5 * d4;
                    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
                      v = (d4 - d3) / (d4 - d3 + d5 - d6 || 1);
                      u = 1 - v;
                    } else {
                      const w = 1 / (va + vb + vc);
                      u = vb * w;
                      v = vc * w;
                    }
                  }
                }
              }
            }
          }
          const qx = px - e1x * u - e2x * v,
            qy = py - e1y * u - e2y * v,
            qz = pz - e1z * u - e2z * v,
            d = qx * qx + qy * qy + qz * qz;
          if (d < best) {
            best = d;
            this.tri = t;
            this.u = u;
            this.v = v;
          }
        }
        continue;
      }
      const l = L[id];
      let da = 0,
        db = 0;
      for (let k = 0; k < 2; k++) {
        const i = 6 * (l + k),
          ax = B[i] > x ? B[i] - x : x > B[i + 3] ? x - B[i + 3] : 0,
          ay = B[i + 1] > y ? B[i + 1] - y : y > B[i + 4] ? y - B[i + 4] : 0,
          az = B[i + 2] > z ? B[i + 2] - z : z > B[i + 5] ? z - B[i + 5] : 0,
          d = ax * ax + ay * ay + az * az;
        if (k) db = d;
        else da = d;
      }
      const near = da <= db ? 0 : 1,
        dn = near ? db : da,
        df = near ? da : db;
      if (df < best) {
        st[sp] = l + 1 - near;
        sd[sp++] = df;
      }
      if (dn < best) {
        st[sp] = l + near;
        sd[sp++] = dn;
      }
    }
    if (this.tri < 0) return false;
    this.t = Math.sqrt(best);
    return true;
  }
}
