// Colisão do mapa: triângulos soltos numa grade. O corpo é um cilindro que sobe degrau e não atravessa parede.
// Nada aqui cria objeto durante a partida: as listas e as respostas são sempre as mesmas, reaproveitadas.
const { min, max, abs, floor, hypot, sqrt } = Math;
export class Fisica {
  constructor(T, tipos, cel = 2) {
    this.T = T;
    const n = (this.n = T.length / 9);
    this.tipo = new Uint8Array(n);
    this.nomes = tipos.map((t) => t.tipo);
    for (const [k, t] of tipos.entries()) this.tipo.fill(k, t.at / 36, t.at / 36 + t.tris);
    this.N = new Float32Array(n * 3);
    this.cel = cel;
    this.visto = new Uint32Array(n);
    this.vez = 0;
    this.L = new Int32Array(n); // resposta de perto()
    this.q = new Float64Array(3);
    this.toque = { t: 0, n: [0, 0, 0], tipo: '' }; // resposta de raio()
    let x0 = 1e9,
      z0 = 1e9,
      x1 = -1e9,
      z1 = -1e9;
    for (let i = 0; i < n; i++) {
      const o = 9 * i,
        ax = T[o + 3] - T[o],
        ay = T[o + 4] - T[o + 1],
        az = T[o + 5] - T[o + 2],
        bx = T[o + 6] - T[o],
        by = T[o + 7] - T[o + 1],
        bz = T[o + 8] - T[o + 2],
        x = ay * bz - az * by,
        y = az * bx - ax * bz,
        z = ax * by - ay * bx,
        l = hypot(x, y, z) || 1;
      this.N[3 * i] = x / l;
      this.N[3 * i + 1] = y / l;
      this.N[3 * i + 2] = z / l;
      for (let k = 0; k < 9; k += 3) {
        x0 = min(x0, T[o + k]);
        x1 = max(x1, T[o + k]);
        z0 = min(z0, T[o + k + 2]);
        z1 = max(z1, T[o + k + 2]);
      }
    }
    // grade corrida: onde começa a lista de cada célula, e as listas uma atrás da outra
    const gx = (this.gx = floor(x0 / cel)),
      gz = (this.gz = floor(z0 / cel)),
      nx = (this.nx = floor(x1 / cel) - gx + 1),
      nz = (this.nz = floor(z1 / cel) - gz + 1),
      em = (this.em = new Uint32Array(nx * nz + 1)),
      passa = (f) => {
        for (let i = 0; i < n; i++) {
          const o = 9 * i,
            a0 = floor(min(T[o], T[o + 3], T[o + 6]) / cel) - gx,
            a1 = floor(max(T[o], T[o + 3], T[o + 6]) / cel) - gx,
            b0 = floor(min(T[o + 2], T[o + 5], T[o + 8]) / cel) - gz,
            b1 = floor(max(T[o + 2], T[o + 5], T[o + 8]) / cel) - gz;
          for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) f(a * nz + b, i);
        }
      };
    passa((c) => em[c + 1]++);
    for (let c = 0; c < nx * nz; c++) em[c + 1] += em[c];
    const cabe = em.slice();
    this.g = new Uint32Array(em[nx * nz]);
    passa((c, i) => (this.g[cabe[c]++] = i));
  }
  /** triângulos perto de um ponto, cada um uma vez: enche this.L e devolve quantos */
  perto(x, z, r) {
    const { cel: c, gx, gz, nx, nz, em, g, visto, L } = this,
      vez = ++this.vez,
      a0 = max(0, floor((x - r) / c) - gx),
      a1 = min(nx - 1, floor((x + r) / c) - gx),
      b0 = max(0, floor((z - r) / c) - gz),
      b1 = min(nz - 1, floor((z + r) / c) - gz);
    let n = 0;
    for (let a = a0; a <= a1; a++)
      for (let b = b0; b <= b1; b++) {
        const k = a * nz + b;
        for (let j = em[k]; j < em[k + 1]; j++) {
          const i = g[j];
          if (visto[i] !== vez) {
            visto[i] = vez;
            L[n++] = i;
          }
        }
      }
    return n;
  }
  /** altura do piso mais alto abaixo de `teto`, numa rodela de raio r; −Infinity se não houver */
  piso(x, z, teto, r = 0.16) {
    const { T, N, L } = this,
      n = this.perto(x, z, r);
    let m = -Infinity,
      tipo = 0;
    for (let j = 0; j < n; j++) {
      const i = L[j];
      if (N[3 * i + 1] < 0.35) continue;
      const o = 9 * i,
        d = (T[o + 3] - T[o]) * (T[o + 8] - T[o + 2]) - (T[o + 6] - T[o]) * (T[o + 5] - T[o + 2]);
      if (abs(d) < 1e-9) continue;
      for (let k = 0; k < 5; k++) {
        const px = x + (k === 1 ? r : k === 2 ? -r : 0),
          pz = z + (k === 3 ? r : k === 4 ? -r : 0),
          u = ((px - T[o]) * (T[o + 8] - T[o + 2]) - (T[o + 6] - T[o]) * (pz - T[o + 2])) / d,
          v = ((T[o + 3] - T[o]) * (pz - T[o + 2]) - (px - T[o]) * (T[o + 5] - T[o + 2])) / d;
        if (u < -1e-4 || v < -1e-4 || u + v > 1.0002) continue;
        const y = T[o + 1] + u * (T[o + 4] - T[o + 1]) + v * (T[o + 7] - T[o + 1]);
        if (y <= teto && y > m) {
          m = y;
          tipo = this.tipo[i];
        }
      }
    }
    this.tipoPiso = tipo;
    return m;
  }
  /** tira o corpo de dentro das paredes: esferas empilhadas de y0 a y1 */
  empurra(p, y0, y1, r) {
    const { T, N, L, q } = this;
    for (let it = 0; it < 4; it++) {
      let mexeu = false;
      const n = this.perto(p.x, p.z, r);
      for (let j = 0; j < n; j++) {
        const i = L[j],
          o = 9 * i;
        if (max(T[o + 1], T[o + 4], T[o + 7]) < y0 || min(T[o + 1], T[o + 4], T[o + 7]) > y1) continue;
        for (let y = y0 + r; ; y += r * 0.9) {
          const f = min(y, max(y0 + r, y1 - r));
          maisPerto(T, o, p.x, f, p.z, q);
          const dx = p.x - q[0],
            dy = f - q[1],
            dz = p.z - q[2],
            h = sqrt(dx * dx + dz * dz),
            falta = r * r - dy * dy;
          if (falta > 0 && h * h < falta) {
            const s = sqrt(falta) - h;
            if (h > 1e-5) {
              p.x += (dx / h) * s;
              p.z += (dz / h) * s;
            } else {
              const l = sqrt(N[3 * i] ** 2 + N[3 * i + 2] ** 2);
              if (l > 0.2) {
                p.x += (N[3 * i] / l) * s;
                p.z += (N[3 * i + 2] / l) * s;
              }
            }
            mexeu = true;
          }
          if (y >= y1 - r) break;
        }
      }
      if (!mexeu) break;
    }
  }
  /** teto mais baixo acima de y */
  teto(x, z, y) {
    const { T, N, L } = this,
      n = this.perto(x, z, 0.05);
    let m = Infinity;
    for (let j = 0; j < n; j++) {
      const i = L[j];
      if (N[3 * i + 1] > -0.5) continue;
      const o = 9 * i,
        d = (T[o + 3] - T[o]) * (T[o + 8] - T[o + 2]) - (T[o + 6] - T[o]) * (T[o + 5] - T[o + 2]);
      if (abs(d) < 1e-9) continue;
      const u = ((x - T[o]) * (T[o + 8] - T[o + 2]) - (T[o + 6] - T[o]) * (z - T[o + 2])) / d,
        v = ((T[o + 3] - T[o]) * (z - T[o + 2]) - (x - T[o]) * (T[o + 5] - T[o + 2])) / d;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const h = T[o + 1] + u * (T[o + 4] - T[o + 1]) + v * (T[o + 7] - T[o + 1]);
      if (h > y && h < m) m = h;
    }
    return m;
  }
  /** raio: { t, n, tipo } ou null. Anda célula por célula e para na primeira batida; a resposta é sempre o mesmo objeto */
  raio(ox, oy, oz, dx, dy, dz, longe = 200) {
    const { T, cel, gx, gz, nx, nz, em, g, visto } = this,
      vez = ++this.vez,
      ix = dx ? 1 / dx : 1e12,
      iz = dz ? 1 / dz : 1e12;
    let t = longe,
      q = -1,
      t0 = 0;
    // entra na grade, se a origem estiver fora dela
    const X0 = gx * cel,
      X1 = (gx + nx) * cel,
      Z0 = gz * cel,
      Z1 = (gz + nz) * cel,
      ta = (X0 - ox) * ix,
      tb = (X1 - ox) * ix,
      tc = (Z0 - oz) * iz,
      td = (Z1 - oz) * iz,
      sai = min(max(ta, tb), max(tc, td), longe);
    if ((!dx && (ox < X0 || ox >= X1)) || (!dz && (oz < Z0 || oz >= Z1))) return null;
    t0 = max(0, min(ta, tb), min(tc, td));
    if (t0 > sai) return null;
    let a = min(nx - 1, max(0, floor((ox + dx * t0) / cel) - gx)),
      b = min(nz - 1, max(0, floor((oz + dz * t0) / cel) - gz));
    const pa = dx > 0 ? 1 : -1,
      pb = dz > 0 ? 1 : -1;
    let na = ((a + gx + (dx > 0 ? 1 : 0)) * cel - ox) * ix,
      nb = ((b + gz + (dz > 0 ? 1 : 0)) * cel - oz) * iz;
    if (!dx) na = Infinity;
    if (!dz) nb = Infinity;
    const da = abs(cel * ix),
      db = abs(cel * iz);
    for (;;) {
      const k = a * nz + b;
      for (let j = em[k]; j < em[k + 1]; j++) {
        const i = g[j];
        if (visto[i] === vez) continue;
        visto[i] = vez;
        const o = 9 * i,
          ax = T[o + 3] - T[o],
          ay = T[o + 4] - T[o + 1],
          az = T[o + 5] - T[o + 2],
          bx = T[o + 6] - T[o],
          by = T[o + 7] - T[o + 1],
          bz = T[o + 8] - T[o + 2],
          px = dy * bz - dz * by,
          py = dz * bx - dx * bz,
          pz = dx * by - dy * bx,
          det = ax * px + ay * py + az * pz;
        if (abs(det) < 1e-10) continue;
        const f = 1 / det,
          sx = ox - T[o],
          sy = oy - T[o + 1],
          sz = oz - T[o + 2],
          u = (sx * px + sy * py + sz * pz) * f;
        if (u < 0 || u > 1) continue;
        const qx = sy * az - sz * ay,
          qy = sz * ax - sx * az,
          qz = sx * ay - sy * ax,
          v = (dx * qx + dy * qy + dz * qz) * f;
        if (v < 0 || u + v > 1) continue;
        const h = (bx * qx + by * qy + bz * qz) * f;
        if (h > 1e-4 && h < t) {
          t = h;
          q = i;
        }
      }
      const prox = min(na, nb);
      if (t <= prox || prox > sai) break;
      if (na < nb) {
        a += pa;
        na += da;
        if (a < 0 || a >= nx) break;
      } else {
        b += pb;
        nb += db;
        if (b < 0 || b >= nz) break;
      }
    }
    if (q < 0) return null;
    const N = this.N,
      s = N[3 * q] * dx + N[3 * q + 1] * dy + N[3 * q + 2] * dz > 0 ? -1 : 1,
      R = this.toque;
    R.t = t;
    R.n[0] = N[3 * q] * s;
    R.n[1] = N[3 * q + 1] * s;
    R.n[2] = N[3 * q + 2] * s;
    R.tipo = this.nomes[this.tipo[q]];
    return R;
  }
}
/** ponto do triângulo mais perto de (x,y,z), escrito em q */
function maisPerto(T, o, x, y, z, q) {
  const ax = T[o],
    ay = T[o + 1],
    az = T[o + 2],
    abx = T[o + 3] - ax,
    aby = T[o + 4] - ay,
    abz = T[o + 5] - az,
    acx = T[o + 6] - ax,
    acy = T[o + 7] - ay,
    acz = T[o + 8] - az,
    d1 = abx * (x - ax) + aby * (y - ay) + abz * (z - az),
    d2 = acx * (x - ax) + acy * (y - ay) + acz * (z - az);
  let u = 0,
    v = 0;
  if (d1 > 0 || d2 > 0) {
    const bx = x - T[o + 3],
      by = y - T[o + 4],
      bz = z - T[o + 5],
      d3 = abx * bx + aby * by + abz * bz,
      d4 = acx * bx + acy * by + acz * bz;
    if (d3 >= 0 && d4 <= d3) u = 1;
    else {
      const vc = d1 * d4 - d3 * d2;
      if (vc <= 0 && d1 >= 0 && d3 <= 0) u = d1 / (d1 - d3);
      else {
        const cx = x - T[o + 6],
          cy = y - T[o + 7],
          cz = z - T[o + 8],
          d5 = abx * cx + aby * cy + abz * cz,
          d6 = acx * cx + acy * cy + acz * cz;
        if (d6 >= 0 && d5 <= d6) v = 1;
        else {
          const vb = d5 * d2 - d1 * d6,
            va = d3 * d6 - d5 * d4;
          if (vb <= 0 && d2 >= 0 && d6 <= 0) v = d2 / (d2 - d6);
          else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
            v = (d4 - d3) / (d4 - d3 + (d5 - d6));
            u = 1 - v;
          } else {
            const s = 1 / (va + vb + vc);
            u = vb * s;
            v = vc * s;
          }
        }
      }
    }
  }
  q[0] = ax + abx * u + acx * v;
  q[1] = ay + aby * u + acy * v;
  q[2] = az + abz * u + acz * v;
}
