/* ---------- rosto bravo, esculpido sobre a cabeça da base. O quadro ampliado da folha tem o eixo em x = 1144,5, os olhos em y = 147 e a 33 px do eixo ---------- */
const PXR = 33 / J.eye_L[0], OY = J.eye_L[1], RX = (a) => a / PXR, RY = (y) => OY - (y - 147) / PXR, RYi = (y) => 147 - (y - OY) * PXR;
const distP = (L) => (x, y) => { let d = 1e9; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], ux = b[0] - a[0], uy = b[1] - a[1], t = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1), 0, 1); d = Math.min(d, Math.hypot(x - a[0] - ux * t, y - a[1] - uy * t)); } return d; };
// traço no rosto: [pontos (distância do eixo, altura), largura px, altura mm]; o traço some nas pontas
const traco = ([P, w, mm, fim = 0.25]) => { const L = curve(P.map(([a, b]) => [a, b, 0])).points(16), D = distP(L), n = L.length - 1; return (a, y) => { if (Math.abs(y - P[0][1]) > 60) return 0; const d = D(a, y); if (d > 3 * w) return 0; let t = 0, bd = 1e9; for (let i = 0; i <= n; i++) { const q = Math.hypot(a - L[i][0], y - L[i][1]); if (q < bd) { bd = q; t = i / n; } } return mm / 1000 * Math.exp(-((d / w) ** 2)) * (fim ? S01(0, fim, t) * S01(1, 1 - fim, t) * 0.85 + 0.15 : 1); }; };
const RUGAS = [
  [[[7, 143], [20, 141], [35, 132], [50, 123.5], [60, 127]], 6.5, 3.4], // osso da sobrancelha
  [[[12, 147.5], [24, 141.5], [38, 137.6], [52, 139]], 2, -2], // dobra da pálpebra
  [[[10, 131], [18, 127.5], [31, 120], [45, 116], [57, 119]], 1.7, -1.5], [[[12, 138], [16, 132], [23, 127]], 1.1, -0.9], [[[18, 138], [23, 132.5], [30, 127.5]], 1.1, -0.9], [[[25, 135], [30, 129.5], [37, 125]], 1.1, -0.8], [[[32, 131], [37, 126], [44, 121.5]], 1.1, -0.6], // músculo franzido acima dela
  [[[4, 124], [14, 118], [29, 111], [44, 108]], 1.8, -0.9], [[[8, 114], [22, 107], [38, 101]], 2, -0.6], // testa
  [[[6, 131], [5.2, 139], [6, 149]], 1.5, -3, 0.15], [[[11, 133], [10, 141], [11, 149]], 4.2, 2.4], [[[0, 151.5], [5, 150.6], [9, 151.4]], 1.3, -0.7, 0], [[[0, 148], [4, 147.6]], 2.4, 0.9, 0], // rugas entre as sobrancelhas
  [[[14, 154], [23, 158], [35, 158], [47, 152]], 1.5, -1.1], [[[15, 151], [24, 154.6], [35, 154.4], [44, 150]], 2.4, 0.9], [[[14, 158], [26, 164.5], [40, 163.5], [51, 156]], 2, -1], [[[46, 148], [54, 145.5], [61, 146]], 1.1, -0.7], [[[47, 152], [55, 152.5], [62, 156]], 1.1, -0.6], // olheira e pés de galinha
  [[[17.5, 183], [21, 189], [28, 197], [35, 207]], 2, -2.4], [[[23, 177], [31, 188], [40, 200]], 6, 1.9], // do nariz ao canto da boca
  [[[30, 171], [42, 167], [54, 160]], 1.3, -0.6], // malar
  [[[14, 184], [16, 190]], 4, 1.9, 0], [[[10, 178], [15.5, 178.6], [19.6, 183], [19.4, 190]], 1.3, -2, 0.1], [[[0, 158], [0, 180]], 5.4, 2.1], [[[9.5, 158], [9.5, 176]], 2, -1.1], [[[0, 188], [0, 191]], 6, 1.4, 0], // nariz
].map(traco);
// volumes largos: [distância do eixo, altura, raio na horizontal, na vertical, mm]
const VOLUMES = [[50, 163, 15, 8, 3.2], [57, 190, 13, 17, -5], [30, 206, 9, 9, 1.6], [0, 172, 9, 20, 1.2], [22, 172, 8, 12, -1.4]];
const PRO = 7; // versão do rosto
const noRosto1 = (v) => { if (v.z < 0.02 || v.y > OY + 0.075 || v.y < OY - 0.1) return 0; const a = Math.abs(v.x) * PXR, y = RYi(v.y); if (a > 82) return 0; let s = 0; for (const f of RUGAS) s += f(a, y); for (const [ca, cy, ra, ry, mm] of VOLUMES) s += mm / 1000 * Math.exp(-(((a - ca) / ra) ** 2) - ((y - cy) / ry) ** 2); return s * S01(-0.05, 0.3, v.nz) * S01(82, 66, a); };
// a sobrancelha desce no meio e avança sobre os olhos
const franze = (v) => { const a = Math.abs(v.x) * PXR, y = RYi(v.y); if (v.z < 0.05 || a > 80 || y > 146 || y < 95) return [v.x, v.y, v.z]; const k = S01(143.5, 135, y) * S01(96, 124, y), m = Math.exp(-(((a - 16) / 26) ** 2)); return [v.x * (1 - 0.05 * k * m), v.y - 0.0062 * k * m, v.z + 0.0046 * k * Math.exp(-(((a - 22) / 32) ** 2))]; };
// do olho para baixo a folha tem o rosto um nada mais curto que a base
const encurta = (v) => { const d = OY - 0.012 - v.y; return d > 0 && v.z > 0.02 ? [v.x, v.y + d * 0.03 * S01(0.02, 0.06, v.z), v.z] : [v.x, v.y, v.z]; };
// o nariz da folha é comprido: a base fica 52 px abaixo dos olhos, com a boca no mesmo lugar; e a pálpebra de cima desce sobre a íris
const alongaNariz = (v) => { const a = Math.abs(v.x) * PXR, y = RYi(v.y); if (v.z < 0.05 || a > 60 || y < 134 || y > 224) return [v.x, v.y, v.z]; return [v.x, v.y - (9 * S01(150, 191, y) * S01(223, 195, y) * S01(48, 22, a) + 1.7 * Math.exp(-(((y - 142.5) / 3.2) ** 2)) * S01(14, 24, a) * S01(52, 42, a)) / PXR, v.z]; };
const ROSTO = cache('rei-rosto' + PRO, CORPO, () => relevo(PELE.clip((v) => Math.min(v.y - 1.765, 0.1 - 0)).refine({ edge: 0.0014, sel: (f) => f.center[2] > 0.01 && f.center[1] > OY - 0.09 && f.center[1] < OY + 0.06, limit: 220000 }).warp(franze).displace(noRosto1).warp(encurta).warp(alongaNariz).relax(1, { strength: 0.3, sel: (v) => v.z > 0.045 }), 120, 0.0034).shade(70));
