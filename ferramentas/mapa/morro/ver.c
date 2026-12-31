// O que dá para ver: de cada lugar onde alguém pode estar, quais triângulos aparecem e quais blocos do mapa cada cela enxerga.
// gcc -O3 -march=native -ffast-math -fopenmp ver.c -o ver -lm ; ./ver entrada saida raios
// entrada: i32 nT nM nO nB nC 0 0 0; f32 9nT (pontos); i32 nT (material); f32 8nM (materiais de luz.c); i32 nT (bloco, −1 nenhum); f32 4nO (lugar e cela)
// saída: u8 nT (1 visto de frente, 2 visto por trás); bits nC × ceil(nB / 8)
#define main luz_main
#include "../luz.c"
#undef main
static float raio_livre(V a, V b, uint32_t s) { V d = sub(b, a); float l = sqrtf(dot(d, d)); if (l < .02f) return 1; Hit h; return !trace(a, mul(d, 1 / l), l - .006f, 1, s, &h); }
int main(int c, char **a) {
  t0 = omp_get_wtime(); FILE *f = fopen(a[1], "rb"); int hd[8]; if (!f || fread(hd, 4, 8, f) != 8) return 1; nT = hd[0]; nM = hd[1]; int nO = hd[2], nB = hd[3], nC = hd[4], R = c > 3 ? atoi(a[3]) : 256, um = (nB + 7) / 8;
  P = malloc(36L * nT); MI = malloc(4L * nT); M = malloc(sizeof(Mat) * nM); int *BL = malloc(4L * nT); float *O = malloc(16L * nO); size_t ok = fread(P, 36, nT, f) + fread(MI, 4, nT, f) + fread(M, sizeof(Mat), nM, f) + fread(BL, 4, nT, f) + fread(O, 16, nO, f); fclose(f); (void)ok;
  for (int m = 0; m < nM; m++) if (M[m].T > .2f && M[m].T < .7f) M[m].T = .85f; // folhagem tem furo: quase não esconde o que está atrás
  ID = malloc(4L * nT); BB = malloc(24L * nT); CC = malloc(12L * nT); for (int t = 0; t < nT; t++) { ID[t] = t; for (int k = 0; k < 3; k++) { float x = P[9 * t + k], y = P[9 * t + 3 + k], z = P[9 * t + 6 + k]; BB[6 * t + k] = fminf(x, fminf(y, z)); BB[6 * t + 3 + k] = fmaxf(x, fmaxf(y, z)); CC[3 * t + k] = (x + y + z) / 3; } }
  int n = nT; N = malloc(sizeof(Node) * (n + 1)); build(0, 0, n); T0 = malloc(sizeof(V) * n); E1 = malloc(sizeof(V) * n); E2 = malloc(sizeof(V) * n); for (int k = 0; k < n; k++) { float *q = P + 9 * ID[k]; T0[k] = v(q[0], q[1], q[2]); E1[k] = sub(v(q[3], q[4], q[5]), T0[k]); E2[k] = sub(v(q[6], q[7], q[8]), T0[k]); }
  uint8_t *vi = calloc(nT, 1), *bits = calloc((size_t)nC * um + 1, 1); long tot = 0;
#pragma omp parallel for schedule(dynamic, 32) reduction(+ : tot)
  for (int o = 0; o < nO; o++) { V p = v(O[4 * o], O[4 * o + 1], O[4 * o + 2]); int cel = O[4 * o + 3]; uint32_t s = hash(o * 31 + 7); float r1 = rnd(&s), r2 = rnd(&s); Hit h;
    for (int i = 0; i < R; i++) { float y = 1 - 2 * ((i + r1) / R), r = sqrtf(fmaxf(0, 1 - y * y)), g = i * 2.39996323f + r2 * 6.2832f; if (!trace(p, v(r * cosf(g), y, r * sinf(g)), 500, 0, hash(s + i), &h)) continue; tot++; int t = ID[h.id]; uint8_t lado = h.back ? 2 : 1; if (!(vi[t] & lado)) {
#pragma omp atomic
        vi[t] |= lado; } if (cel >= 0 && BL[t] >= 0) { uint8_t *b = bits + (size_t)cel * um + BL[t] / 8, m = 1 << (BL[t] % 8); if (!(*b & m)) {
#pragma omp atomic
          *b |= m; } } } }
  long v1 = 0; for (int t = 0; t < nT; t++) v1 += vi[t] > 0; fprintf(stderr, "%.1f s  %ld triângulos vistos de %d com raios soltos\n", omp_get_wtime() - t0, v1, nT);
  // o que nenhum raio achou: tenta ligar pontos dele a lugares de perto e de longe
#pragma omp parallel for schedule(dynamic, 512)
  for (int t = 0; t < nT; t++) { int quer = M[MI[t]].flag > .1f ? 3 : 1; if ((vi[t] & quer) == quer) continue; float *q = P + 9 * t; V A = v(q[0], q[1], q[2]), B = sub(v(q[3], q[4], q[5]), A), C = sub(v(q[6], q[7], q[8]), A), nn = norm(cross(B, C)); uint32_t s = hash(t * 13 + 5);
    int perto[24], np = 0; float raio2 = 100; for (int k = 0; k < 400 && np < 24; k++) { int o = rnd(&s) * nO; if (o >= nO) o = nO - 1; V d = sub(v(O[4 * o], O[4 * o + 1], O[4 * o + 2]), A); if (dot(d, d) < (k < 250 ? raio2 * 4 : raio2 * 40)) perto[np++] = o; }
    for (int k = 0; k < 72; k++) { int o = k < 2 * np ? perto[k % np] : (int)(rnd(&s) * nO); if (o >= nO) o = nO - 1; V p = v(O[4 * o], O[4 * o + 1], O[4 * o + 2]); float u = rnd(&s), z = rnd(&s); if (u + z > 1) u = 1 - u, z = 1 - z; V x = add(A, add(mul(B, u), mul(C, z))); float la = dot(sub(p, x), nn); int lado = la > 0 ? 1 : 2; if (!(quer & lado) || (vi[t] & lado)) continue; x = add(x, mul(nn, la > 0 ? .003f : -.003f)); if (raio_livre(p, x, hash(s + k))) { vi[t] |= lado; if ((vi[t] & quer) == quer) break; } } }
  long v2 = 0; for (int t = 0; t < nT; t++) v2 += vi[t] > 0; fprintf(stderr, "%.1f s  %ld depois de procurar um a um\n", omp_get_wtime() - t0, v2);
  if (nC > 0) { // cela por cela, bloco por bloco: pontos sorteados dos dois lados
    int *ini = calloc(nB + 1, 4), *lis = malloc(4L * nT), *co = calloc(nC + 1, 4), *lo = malloc(4L * nO); for (int t = 0; t < nT; t++) if (BL[t] >= 0) ini[BL[t] + 1]++; for (int b = 0; b < nB; b++) ini[b + 1] += ini[b]; int *w = malloc(4L * (nB + 1)); memcpy(w, ini, 4L * (nB + 1)); for (int t = 0; t < nT; t++) if (BL[t] >= 0) lis[w[BL[t]]++] = t;
    for (int o = 0; o < nO; o++) if (O[4 * o + 3] >= 0) co[(int)O[4 * o + 3] + 1]++; for (int k = 0; k < nC; k++) co[k + 1] += co[k]; int *w3 = malloc(4L * (nC + 1)); memcpy(w3, co, 4L * (nC + 1)); for (int o = 0; o < nO; o++) if (O[4 * o + 3] >= 0) lo[w3[(int)O[4 * o + 3]]++] = o;
#pragma omp parallel for schedule(dynamic, 8)
    for (int k = 0; k < nC; k++) { int m = co[k + 1] - co[k]; if (!m) continue; uint32_t s = hash(k * 77 + 3); for (int b = 0; b < nB; b++) { int l = ini[b + 1] - ini[b]; if (!l || (bits[(size_t)k * um + b / 8] >> (b % 8)) & 1) continue; for (int i = 0; i < 40; i++) { int o = lo[co[k] + (int)(rnd(&s) * m * .9999f)], t = lis[ini[b] + (int)(rnd(&s) * l * .9999f)]; float *q = P + 9 * t, u = rnd(&s), z = rnd(&s); if (u + z > 1) u = 1 - u, z = 1 - z; V A = v(q[0], q[1], q[2]), B = sub(v(q[3], q[4], q[5]), A), C = sub(v(q[6], q[7], q[8]), A), nn = norm(cross(B, C)), x = add(A, add(mul(B, u), mul(C, z))), p = v(O[4 * o], O[4 * o + 1], O[4 * o + 2]); x = add(x, mul(nn, dot(sub(p, x), nn) > 0 ? .003f : -.003f)); if (raio_livre(p, x, hash(s + i))) { bits[(size_t)k * um + b / 8] |= 1 << (b % 8); break; } } } }
    fprintf(stderr, "%.1f s  celas prontas\n", omp_get_wtime() - t0); }
  f = fopen(a[2], "wb"); fwrite(vi, 1, nT, f); fwrite(bits, um, nC, f); fclose(f); return 0;
}
