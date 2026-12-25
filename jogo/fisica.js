// Colisão do mapa: triângulos soltos numa grade. O corpo é um cilindro que sobe degrau e não atravessa parede.
export class Fisica {
  constructor(T, tipos, cel = 2) {
    this.T = T; this.n = T.length / 9; this.tipo = new Uint8Array(this.n); this.nomes = tipos.map((t) => t.tipo);
    for (const [k, t] of tipos.entries()) this.tipo.fill(k, t.at / 36, t.at / 36 + t.tris);
    this.N = new Float32Array(this.n * 3); this.g = new Map(); this.cel = cel; this.visto = new Uint32Array(this.n); this.vez = 0;
    for (let i = 0; i < this.n; i++) {
      const o = 9 * i, ax = T[o + 3] - T[o], ay = T[o + 4] - T[o + 1], az = T[o + 5] - T[o + 2], bx = T[o + 6] - T[o], by = T[o + 7] - T[o + 1], bz = T[o + 8] - T[o + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1;
      this.N.set([x / l, y / l, z / l], 3 * i); const [x0, x1, z0, z1] = [Math.min(T[o], T[o + 3], T[o + 6]), Math.max(T[o], T[o + 3], T[o + 6]), Math.min(T[o + 2], T[o + 5], T[o + 8]), Math.max(T[o + 2], T[o + 5], T[o + 8])];
      for (let a = Math.floor(x0 / cel); a <= Math.floor(x1 / cel); a++) for (let b = Math.floor(z0 / cel); b <= Math.floor(z1 / cel); b++) { const k = a * 4096 + b; let L = this.g.get(k); if (!L) this.g.set(k, (L = [])); L.push(i); }
    }
  }
  /** triângulos perto de um ponto, cada um uma vez */
  perto(x, z, r, f) {
    const c = this.cel; this.vez++;
    for (let a = Math.floor((x - r) / c); a <= Math.floor((x + r) / c); a++) for (let b = Math.floor((z - r) / c); b <= Math.floor((z + r) / c); b++) for (const i of this.g.get(a * 4096 + b) ?? []) if (this.visto[i] !== this.vez) { this.visto[i] = this.vez; f(i); }
  }
  /** altura do piso mais alto abaixo de `teto`, numa rodela de raio r; −Infinity se não houver */
  piso(x, z, teto, r = 0.16) {
    let m = -Infinity, tipo = 0; const T = this.T, N = this.N;
    this.perto(x, z, r, (i) => {
      if (N[3 * i + 1] < 0.35) return; const o = 9 * i, d = (T[o + 3] - T[o]) * (T[o + 8] - T[o + 2]) - (T[o + 6] - T[o]) * (T[o + 5] - T[o + 2]); if (Math.abs(d) < 1e-9) return;
      for (let k = 0; k < 5; k++) { const px = x + (k === 1 ? r : k === 2 ? -r : 0), pz = z + (k === 3 ? r : k === 4 ? -r : 0), u = ((px - T[o]) * (T[o + 8] - T[o + 2]) - (T[o + 6] - T[o]) * (pz - T[o + 2])) / d, v = ((T[o + 3] - T[o]) * (pz - T[o + 2]) - (px - T[o]) * (T[o + 5] - T[o + 2])) / d; if (u < -1e-4 || v < -1e-4 || u + v > 1.0002) continue; const y = T[o + 1] + u * (T[o + 4] - T[o + 1]) + v * (T[o + 7] - T[o + 1]); if (y <= teto && y > m) { m = y; tipo = this.tipo[i]; } }
    });
    this.tipoPiso = tipo; return m;
  }
  /** tira o corpo de dentro das paredes: esferas empilhadas de y0 a y1 */
  empurra(p, y0, y1, r) {
    const T = this.T, q = [0, 0, 0];
    for (let it = 0; it < 4; it++) { let mexeu = false;
      this.perto(p.x, p.z, r, (i) => { const o = 9 * i, lo = Math.min(T[o + 1], T[o + 4], T[o + 7]), hi = Math.max(T[o + 1], T[o + 4], T[o + 7]); if (hi < y0 || lo > y1) return;
        for (let y = y0 + r; ; y += r * 0.9) { const f = Math.min(y, Math.max(y0 + r, y1 - r)); maisPerto(T, o, p.x, f, p.z, q); const dx = p.x - q[0], dy = f - q[1], dz = p.z - q[2], h = Math.hypot(dx, dz), falta = r * r - dy * dy; if (falta > 0 && h * h < falta) { const s = Math.sqrt(falta) - h; if (h > 1e-5) { p.x += (dx / h) * s; p.z += (dz / h) * s; } else { const N = this.N, l = Math.hypot(N[3 * i], N[3 * i + 2]); if (l > 0.2) { p.x += (N[3 * i] / l) * s; p.z += (N[3 * i + 2] / l) * s; } } mexeu = true; } if (y >= y1 - r) break; } });
      if (!mexeu) break; }
  }
  /** teto mais baixo acima de y */
  teto(x, z, y) { let m = Infinity; const T = this.T; this.perto(x, z, 0.05, (i) => { if (this.N[3 * i + 1] > -0.5) return; const o = 9 * i, d = (T[o + 3] - T[o]) * (T[o + 8] - T[o + 2]) - (T[o + 6] - T[o]) * (T[o + 5] - T[o + 2]); if (Math.abs(d) < 1e-9) return; const u = ((x - T[o]) * (T[o + 8] - T[o + 2]) - (T[o + 6] - T[o]) * (z - T[o + 2])) / d, v = ((T[o + 3] - T[o]) * (z - T[o + 2]) - (x - T[o]) * (T[o + 5] - T[o + 2])) / d; if (u < 0 || v < 0 || u + v > 1) return; const h = T[o + 1] + u * (T[o + 4] - T[o + 1]) + v * (T[o + 7] - T[o + 1]); if (h > y && h < m) m = h; }); return m; }
  /** raio: { t, n, tipo } ou null */
  raio(ox, oy, oz, dx, dy, dz, max = 200) {
    let t = max, q = -1; const T = this.T;
    for (let i = 0, o = 0; i < this.n; i++, o += 9) { const ax = T[o + 3] - T[o], ay = T[o + 4] - T[o + 1], az = T[o + 5] - T[o + 2], bx = T[o + 6] - T[o], by = T[o + 7] - T[o + 1], bz = T[o + 8] - T[o + 2], px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz; if (Math.abs(det) < 1e-10) continue; const f = 1 / det, sx = ox - T[o], sy = oy - T[o + 1], sz = oz - T[o + 2], u = (sx * px + sy * py + sz * pz) * f; if (u < 0 || u > 1) continue; const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = (dx * qx + dy * qy + dz * qz) * f; if (v < 0 || u + v > 1) continue; const h = (bx * qx + by * qy + bz * qz) * f; if (h > 1e-4 && h < t) { t = h; q = i; } }
    if (q < 0) return null; const s = this.N[3 * q] * dx + this.N[3 * q + 1] * dy + this.N[3 * q + 2] * dz > 0 ? -1 : 1; return { t, n: [this.N[3 * q] * s, this.N[3 * q + 1] * s, this.N[3 * q + 2] * s], tipo: this.nomes[this.tipo[q]] };
  }
}
/** ponto do triângulo mais perto de (x,y,z) */
function maisPerto(T, o, x, y, z, q) {
  const ax = T[o], ay = T[o + 1], az = T[o + 2], abx = T[o + 3] - ax, aby = T[o + 4] - ay, abz = T[o + 5] - az, acx = T[o + 6] - ax, acy = T[o + 7] - ay, acz = T[o + 8] - az, d1 = abx * (x - ax) + aby * (y - ay) + abz * (z - az), d2 = acx * (x - ax) + acy * (y - ay) + acz * (z - az), P = (u, v) => { q[0] = ax + abx * u + acx * v; q[1] = ay + aby * u + acy * v; q[2] = az + abz * u + acz * v; };
  if (d1 <= 0 && d2 <= 0) return P(0, 0); const bx = x - T[o + 3], by = y - T[o + 4], bz = z - T[o + 5], d3 = abx * bx + aby * by + abz * bz, d4 = acx * bx + acy * by + acz * bz; if (d3 >= 0 && d4 <= d3) return P(1, 0);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return P(d1 / (d1 - d3), 0); const cx = x - T[o + 6], cy = y - T[o + 7], cz = z - T[o + 8], d5 = abx * cx + aby * cy + abz * cz, d6 = acx * cx + acy * cy + acz * cz; if (d6 >= 0 && d5 <= d6) return P(0, 1);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return P(0, d2 / (d2 - d6)); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); return P(1 - w, w); } const s = 1 / (va + vb + vc); P(vb * s, vc * s);
}
