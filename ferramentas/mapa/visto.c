// O que se enxerga de cada lugar do mapa: para cada célula da arena, quais blocos aparecem para um olho que esteja nela.
// O jogo só desenha esses. gcc -O3 -march=native -ffast-math -fopenmp visto.c -o visto -lm ; ./visto entrada.bin saida.bin raios
// entrada: int nT, nB, nC; float tris[nT][9]; int bloco[nT]; uchar tapa[nB]; float cel[nC][6] (cantos do volume onde o olho pode estar)
// saida: nC conjuntos de (nB+7)/8 bytes
#include <math.h>
#include <omp.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float lo[3], hi[3]; int a, n; } No; // n > 0: folha com n triângulos a partir de a; senão os filhos são a e a+1
static int nT, nB, nC, nN = 1, nO, *B, *id; static float *P, *cc; static No *N; static uint8_t *tapa;
static inline uint32_t mix(uint32_t x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; return x ^ (x >> 16); }
static inline float rnd(uint32_t *s) { *s = *s * 747796405u + 2891336453u; uint32_t w = ((*s >> ((*s >> 28) + 4)) ^ *s) * 277803737u; w = (w >> 22) ^ w; return (w >> 8) * (1.f / 16777216.f); }
static int eixo; static int cmp(const void *a, const void *b) { float x = cc[3 * *(int *)a + eixo], y = cc[3 * *(int *)b + eixo]; return x < y ? -1 : x > y; }
static void faz(int no, int a, int b) {
  No *q = N + no; float c0[3] = {1e9, 1e9, 1e9}, c1[3] = {-1e9, -1e9, -1e9}; for (int k = 0; k < 3; k++) q->lo[k] = 1e9, q->hi[k] = -1e9;
  for (int i = a; i < b; i++) for (int k = 0; k < 9; k++) { float v = P[9 * id[i] + k]; int e = k % 3; if (v < q->lo[e]) q->lo[e] = v; if (v > q->hi[e]) q->hi[e] = v; }
  for (int i = a; i < b; i++) for (int e = 0; e < 3; e++) { float v = cc[3 * id[i] + e]; if (v < c0[e]) c0[e] = v; if (v > c1[e]) c1[e] = v; }
  if (b - a <= 4) { q->a = a; q->n = b - a; return; }
  int e = 0; for (int k = 1; k < 3; k++) if (c1[k] - c0[k] > c1[e] - c0[e]) e = k;
  // corte pela área: 16 fatias no eixo mais comprido
  int m = -1; float w = c1[e] - c0[e]; if (w > 1e-6f) {
    int n[16] = {0}; float lo[16][3], hi[16][3]; for (int i = 0; i < 16; i++) for (int k = 0; k < 3; k++) lo[i][k] = 1e9, hi[i][k] = -1e9;
    for (int i = a; i < b; i++) { int f = (int)((cc[3 * id[i] + e] - c0[e]) / w * 15.999f); n[f]++; for (int k = 0; k < 9; k++) { float v = P[9 * id[i] + k]; int x = k % 3; if (v < lo[f][x]) lo[f][x] = v; if (v > hi[f][x]) hi[f][x] = v; } }
    float melhor = 1e30f; int onde = -1; for (int c = 1; c < 16; c++) { float A[2]; int q2[2] = {0, 0}; for (int l = 0; l < 2; l++) { float x0[3] = {1e9, 1e9, 1e9}, x1[3] = {-1e9, -1e9, -1e9}; for (int f = l ? c : 0; f < (l ? 16 : c); f++) if (n[f]) { q2[l] += n[f]; for (int k = 0; k < 3; k++) { if (lo[f][k] < x0[k]) x0[k] = lo[f][k]; if (hi[f][k] > x1[k]) x1[k] = hi[f][k]; } } float d[3] = {x1[0] - x0[0], x1[1] - x0[1], x1[2] - x0[2]}; A[l] = q2[l] ? d[0] * d[1] + d[1] * d[2] + d[2] * d[0] : 0; } if (!q2[0] || !q2[1]) continue; float s = A[0] * q2[0] + A[1] * q2[1]; if (s < melhor) melhor = s, onde = c; }
    if (onde > 0) { int i = a, j = b - 1; while (i <= j) { int f = (int)((cc[3 * id[i] + e] - c0[e]) / w * 15.999f); if (f < onde) i++; else { int t = id[i]; id[i] = id[j]; id[j--] = t; } } m = i; } }
  if (m <= a || m >= b) { eixo = e; qsort(id + a, b - a, sizeof(int), cmp); m = (a + b) / 2; }
  int f = nN; nN += 2; q->a = f; q->n = 0; faz(f, a, m); faz(f + 1, m, b);
}
/** alguém tapa o caminho? os triângulos do próprio bloco procurado não contam */
static int tapado(const float *o, const float *d, int bloco) {
  float i[3] = {1 / (fabsf(d[0]) > 1e-9f ? d[0] : 1e-9f), 1 / (fabsf(d[1]) > 1e-9f ? d[1] : 1e-9f), 1 / (fabsf(d[2]) > 1e-9f ? d[2] : 1e-9f)}; int st[64], n = 0; st[n++] = 0;
  while (n) { No *q = N + st[--n]; float t0 = 0, t1 = .9995f; for (int k = 0; k < 3; k++) { float a = (q->lo[k] - o[k]) * i[k], b = (q->hi[k] - o[k]) * i[k]; if (a > b) { float t = a; a = b; b = t; } if (a > t0) t0 = a; if (b < t1) t1 = b; } if (t0 > t1) continue;
    if (!q->n) { st[n++] = q->a; st[n++] = q->a + 1; continue; }
    for (int j = q->a; j < q->a + q->n; j++) { int t = id[j]; if (B[t] == bloco) continue; const float *T = P + 9 * t; float ax = T[3] - T[0], ay = T[4] - T[1], az = T[5] - T[2], bx = T[6] - T[0], by = T[7] - T[1], bz = T[8] - T[2], px = d[1] * bz - d[2] * by, py = d[2] * bx - d[0] * bz, pz = d[0] * by - d[1] * bx, det = ax * px + ay * py + az * pz; if (fabsf(det) < 1e-12f) continue; float f = 1 / det, sx = o[0] - T[0], sy = o[1] - T[1], sz = o[2] - T[2], u = (sx * px + sy * py + sz * pz) * f; if (u < 0 || u > 1) continue; float qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = (d[0] * qx + d[1] * qy + d[2] * qz) * f; if (v < 0 || u + v > 1) continue; float h = (bx * qx + by * qy + bz * qz) * f; if (h > 1e-4f && h < .9995f) return 1; } }
  return 0;
}
int main(int c, char **a) {
  if (c < 4) return 1; double t0 = omp_get_wtime(); FILE *f = fopen(a[1], "rb"); int h[3]; if (!f || fread(h, 4, 3, f) != 3) return 1; nT = h[0]; nB = h[1]; nC = h[2]; int raios = atoi(a[3]);
  P = malloc(36L * nT); B = malloc(4L * nT); tapa = malloc(nB); float *C = malloc(24L * nC); if (fread(P, 36, nT, f) != (size_t)nT || fread(B, 4, nT, f) != (size_t)nT || fread(tapa, 1, nB, f) != (size_t)nB || fread(C, 24, nC, f) != (size_t)nC) return 1; fclose(f);
  cc = malloc(12L * nT); id = malloc(4L * nT); for (int i = 0; i < nT; i++) { for (int e = 0; e < 3; e++) cc[3 * i + e] = (P[9 * i + e] + P[9 * i + 3 + e] + P[9 * i + 6 + e]) / 3; if (tapa[B[i]]) id[nO++] = i; }
  N = malloc(sizeof(No) * 2L * nO); faz(0, 0, nO); fprintf(stderr, "%d triângulos que tapam, %d nós, %.1f s\n", nO, nN, omp_get_wtime() - t0);
  // sorteio de pontos dentro de cada bloco, pela área
  int *ini = calloc(nB + 1, 4), *lt = malloc(4L * nT); for (int i = 0; i < nT; i++) ini[B[i] + 1]++; for (int b = 0; b < nB; b++) ini[b + 1] += ini[b]; int *q = malloc(4L * nB); memcpy(q, ini, 4L * nB); for (int i = 0; i < nT; i++) lt[q[B[i]]++] = i;
  float *ac = malloc(4L * nT); for (int b = 0; b < nB; b++) { float s = 0; for (int j = ini[b]; j < ini[b + 1]; j++) { const float *T = P + 9 * lt[j]; float x[3], y[3]; for (int k = 0; k < 3; k++) x[k] = T[3 + k] - T[k], y[k] = T[6 + k] - T[k]; float n0 = x[1] * y[2] - x[2] * y[1], n1 = x[2] * y[0] - x[0] * y[2], n2 = x[0] * y[1] - x[1] * y[0]; s += sqrtf(n0 * n0 + n1 * n1 + n2 * n2) + 1e-7f; ac[j] = s; } }
  int L = (nB + 7) / 8; uint8_t *S = calloc(nC, L); long vistos = 0, feitos = 0;
#pragma omp parallel for schedule(dynamic, 4) reduction(+ : vistos, feitos)
  for (int k = 0; k < nC; k++) { const float *v = C + 6 * k; for (int b = 0; b < nB; b++) { uint32_t s = mix(k * 7919u + b * 104729u + 1); int n0 = ini[b], n1 = ini[b + 1]; if (n0 == n1) continue; float tot = ac[n1 - 1];
      for (int r = 0; r < raios; r++) { float o[3], d[3], z = rnd(&s) * tot; int x = n0, y = n1 - 1; while (x < y) { int m = (x + y) / 2; if (ac[m] < z) x = m + 1; else y = m; } const float *T = P + 9 * lt[x]; float u = rnd(&s), w = rnd(&s); if (u + w > 1) u = 1 - u, w = 1 - w;
        for (int e = 0; e < 3; e++) o[e] = v[e] + (v[e + 3] - v[e]) * rnd(&s), d[e] = T[e] + u * (T[3 + e] - T[e]) + w * (T[6 + e] - T[e]) - o[e]; feitos++; if (!tapado(o, d, b)) { S[(size_t)k * L + (b >> 3)] |= 1 << (b & 7); vistos++; break; } } } }
  f = fopen(a[2], "wb"); fwrite(S, L, nC, f); fclose(f); fprintf(stderr, "%d células, em média %.0f de %d blocos; %.0f milhões de raios, %.1f s\n", nC, (double)vistos / nC, nB, feitos / 1e6, omp_get_wtime() - t0); return 0;
}
