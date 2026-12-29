// Lança raios de cada cela do mapa por onde a câmera passa e anota os blocos que eles encontram: é a lista do que dá para ver dali.
// Entrada e saída são binários de godot/ferramentas/visao.gd. Uso: raios <entrada> <saída> <raios por cela> <processos>
#include <math.h>
#include <pthread.h>
#include <stdatomic.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct { float a[3], u[3], v[3], n[3]; uint16_t bloco; uint8_t fura, dupla; } Tri;
typedef struct { float lo[3]; int32_t i; float hi[3]; int32_t n; } No; // n > 0: folha com n triângulos a partir de i; senão, filhos i e i + 1

static Tri *T;
static No *A;
static int nT, nA = 1, nB, nC, porCela;
static float (*C3)[3];
static int32_t *ordem;
static int32_t *celaId, *celaIni;
static float (*P)[3];
static uint16_t *conta; // nC x nB
static atomic_int prox;

static void caixa(int i, int n, float *lo, float *hi) {
  for (int k = 0; k < 3; k++) lo[k] = 1e9f, hi[k] = -1e9f;
  for (int q = i; q < i + n; q++) {
    Tri *t = T + ordem[q];
    for (int k = 0; k < 3; k++) {
      float x = t->a[k], y = x + t->u[k], z = x + t->v[k];
      lo[k] = fminf(lo[k], fminf(x, fminf(y, z)));
      hi[k] = fmaxf(hi[k], fmaxf(x, fmaxf(y, z)));
    }
  }
}
static float area(const float *lo, const float *hi) {
  float x = hi[0] - lo[0], y = hi[1] - lo[1], z = hi[2] - lo[2];
  return x < 0 ? 0 : x * y + y * z + z * x;
}
static void monta(int no, int i, int n) {
  No *N = A + no;
  caixa(i, n, N->lo, N->hi);
  N->i = i;
  N->n = n;
  if (n <= 3) return;
  enum { B = 16 };
  float cl[3] = {1e9f, 1e9f, 1e9f}, ch[3] = {-1e9f, -1e9f, -1e9f}, melhor = area(N->lo, N->hi) * n;
  for (int q = i; q < i + n; q++)
    for (int k = 0; k < 3; k++) cl[k] = fminf(cl[k], C3[ordem[q]][k]), ch[k] = fmaxf(ch[k], C3[ordem[q]][k]);
  int ek = -1, eb = 0;
  for (int k = 0; k < 3; k++) {
    if (ch[k] - cl[k] < 1e-6f) continue;
    float s = B / (ch[k] - cl[k]) * 0.9999f, lo[B][3], hi[B][3];
    int c[B] = {0};
    for (int b = 0; b < B; b++)
      for (int j = 0; j < 3; j++) lo[b][j] = 1e9f, hi[b][j] = -1e9f;
    for (int q = i; q < i + n; q++) {
      Tri *t = T + ordem[q];
      int b = (int)((C3[ordem[q]][k] - cl[k]) * s);
      c[b]++;
      for (int j = 0; j < 3; j++) {
        float x = t->a[j], y = x + t->u[j], z = x + t->v[j];
        lo[b][j] = fminf(lo[b][j], fminf(x, fminf(y, z)));
        hi[b][j] = fmaxf(hi[b][j], fmaxf(x, fmaxf(y, z)));
      }
    }
    float ad[B], l[3] = {1e9f, 1e9f, 1e9f}, h[3] = {-1e9f, -1e9f, -1e9f};
    int cd[B], m = 0;
    for (int b = B - 1; b > 0; b--) {
      m += c[b];
      for (int j = 0; j < 3; j++) l[j] = fminf(l[j], lo[b][j]), h[j] = fmaxf(h[j], hi[b][j]);
      ad[b] = area(l, h);
      cd[b] = m;
    }
    m = 0;
    for (int j = 0; j < 3; j++) l[j] = 1e9f, h[j] = -1e9f;
    for (int b = 0; b < B - 1; b++) {
      m += c[b];
      for (int j = 0; j < 3; j++) l[j] = fminf(l[j], lo[b][j]), h[j] = fmaxf(h[j], hi[b][j]);
      if (!m || !cd[b + 1]) continue;
      float custo = area(l, h) * m + ad[b + 1] * cd[b + 1] + area(N->lo, N->hi) * 0.7f;
      if (custo < melhor) melhor = custo, ek = k, eb = b;
    }
  }
  int m = i;
  if (ek < 0) {
    if (n <= 12) return;
    m = i + n / 2; // sem corte que valha a pena: ao meio
  } else {
    float s = B / (ch[ek] - cl[ek]) * 0.9999f;
    int f = i + n - 1;
    while (m <= f) {
      if ((int)((C3[ordem[m]][ek] - cl[ek]) * s) <= eb) m++;
      else {
        int t = ordem[m];
        ordem[m] = ordem[f];
        ordem[f--] = t;
      }
    }
  }
  int f = nA;
  nA += 2;
  A[no].i = f;
  A[no].n = 0;
  monta(f, i, m - i);
  monta(f + 1, m, i + n - m);
}

/** o triângulo que tapa mais perto; os que não tapam (grade, vidro, planta) entram em "fura" */
static int raio(const float *o, const float *d, float alcance, float *onde, int *fura, float *furaT, int *nf) {
  float inv[3], tm = alcance;
  for (int k = 0; k < 3; k++) inv[k] = 1.f / (fabsf(d[k]) < 1e-9f ? 1e-9f : d[k]);
  int pilha[96], s = 0, no = 0, achou = -1;
  for (;;) {
    const No *N = A + no;
    if (N->n) {
      for (int q = N->i; q < N->i + N->n; q++) {
        const Tri *t = T + q;
        float dn = d[0] * t->n[0] + d[1] * t->n[1] + d[2] * t->n[2];
        if (dn >= 0 && !t->dupla) continue; // de costas: não é desenhado
        float px = d[1] * t->v[2] - d[2] * t->v[1], py = d[2] * t->v[0] - d[0] * t->v[2], pz = d[0] * t->v[1] - d[1] * t->v[0],
              det = t->u[0] * px + t->u[1] * py + t->u[2] * pz;
        if (fabsf(det) < 1e-12f) continue;
        float id = 1.f / det, sx = o[0] - t->a[0], sy = o[1] - t->a[1], sz = o[2] - t->a[2], u = (sx * px + sy * py + sz * pz) * id;
        if (u < 0 || u > 1) continue;
        float qx = sy * t->u[2] - sz * t->u[1], qy = sz * t->u[0] - sx * t->u[2], qz = sx * t->u[1] - sy * t->u[0],
              v = (d[0] * qx + d[1] * qy + d[2] * qz) * id;
        if (v < 0 || u + v > 1) continue;
        float tt = (t->v[0] * qx + t->v[1] * qy + t->v[2] * qz) * id;
        if (tt < 1e-3f || tt >= tm) continue;
        if (t->fura) {
          if (nf && *nf < 24) fura[*nf] = t->bloco, furaT[(*nf)++] = tt;
        } else tm = tt, achou = q;
      }
    } else {
      const No *a = A + N->i, *b = a + 1;
      float ta0 = 0, ta1 = tm, tb0 = 0, tb1 = tm;
      for (int k = 0; k < 3; k++) {
        float x = (a->lo[k] - o[k]) * inv[k], y = (a->hi[k] - o[k]) * inv[k];
        ta0 = fmaxf(ta0, fminf(x, y)), ta1 = fminf(ta1, fmaxf(x, y));
        x = (b->lo[k] - o[k]) * inv[k], y = (b->hi[k] - o[k]) * inv[k];
        tb0 = fmaxf(tb0, fminf(x, y)), tb1 = fminf(tb1, fmaxf(x, y));
      }
      int qa = ta0 <= ta1, qb = tb0 <= tb1;
      if (qa && qb) {
        no = ta0 <= tb0 ? N->i : N->i + 1;
        pilha[s++] = ta0 <= tb0 ? N->i + 1 : N->i;
        continue;
      }
      if (qa || qb) {
        no = N->i + (qa ? 0 : 1);
        continue;
      }
    }
    if (!s) break;
    no = pilha[--s];
  }
  *onde = tm;
  return achou;
}

static inline uint32_t sorte(uint64_t *x) {
  *x ^= *x << 13;
  *x ^= *x >> 7;
  *x ^= *x << 17;
  return (uint32_t)(*x >> 32);
}
static inline float f01(uint64_t *x) { return sorte(x) * (1.f / 4294967296.f); }

static void *trabalha(void *_) {
  (void)_;
  for (;;) {
    int c = atomic_fetch_add(&prox, 1);
    if (c >= nC) return 0;
    uint64_t x = 0x9E3779B97F4A7C15ull * (uint64_t)(celaId[c] + 7);
    uint16_t *K = conta + (size_t)c * nB;
    int a = celaIni[c], n = celaIni[c + 1] - a, fura[24];
    float o[3], ft[24];
    for (int r = 0; r < porCela; r++) {
      if (r % 24 == 0) { // troca de lugar: um ponto por onde a câmera passa, com uma folga em volta
        const float *p = P[a + sorte(&x) % n];
        float d[3] = {(f01(&x) - .5f) * .7f, (f01(&x) - .5f) * .4f, (f01(&x) - .5f) * .7f}, t, m = sqrtf(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) + 1e-6f, u[3] = {d[0] / m, d[1] / m, d[2] / m};
        raio(p, u, m + .06f, &t, 0, 0, 0);
        float anda = fmaxf(0, fminf(m, t - .06f));
        for (int k = 0; k < 3; k++) o[k] = p[k] + u[k] * anda;
      }
      // metade para todo lado, metade perto da linha do horizonte, que é onde ficam as coisas longe
      float y = r & 1 ? 2 * f01(&x) - 1 : (f01(&x) + f01(&x) - 1) * .32f, g = 6.2831853f * f01(&x), s = sqrtf(1 - y * y), d[3] = {s * cosf(g), y, s * sinf(g)}, t;
      int nf = 0, h = raio(o, d, 400, &t, fura, ft, &nf);
      if (h >= 0 && K[T[h].bloco] < 65535) K[T[h].bloco]++;
      for (int q = 0; q < nf; q++)
        if (ft[q] < t && K[fura[q]] < 65535) K[fura[q]]++;
    }
  }
}

int main(int ac, char **av) {
  FILE *f = fopen(av[1], "rb");
  int32_t cab[4];
  if (ac < 5 || !f || fread(cab, 4, 4, f) != 4) return 1;
  nT = cab[0], nB = cab[1], nC = cab[2];
  int nP = cab[3];
  porCela = atoi(av[3]);
  float *V = malloc(36ull * nT);
  uint32_t *I = malloc(4ull * nT);
  celaId = malloc(4ull * nC);
  celaIni = malloc(4ull * (nC + 1));
  P = malloc(12ull * nP);
  if (fread(V, 36, nT, f) != (size_t)nT || fread(I, 4, nT, f) != (size_t)nT || fread(celaId, 4, nC, f) != (size_t)nC || fread(celaIni, 4, nC + 1, f) != (size_t)nC + 1 || fread(P, 12, nP, f) != (size_t)nP) return 2;
  fclose(f);
  T = malloc(sizeof(Tri) * (size_t)nT);
  C3 = malloc(12ull * nT);
  ordem = malloc(4ull * nT);
  A = malloc(sizeof(No) * (2ull * nT + 2));
  for (int i = 0; i < nT; i++) {
    float *v = V + 9 * i;
    Tri *t = T + i;
    for (int k = 0; k < 3; k++) t->a[k] = v[k], t->u[k] = v[3 + k] - v[k], t->v[k] = v[6 + k] - v[k], C3[i][k] = (v[k] + v[3 + k] + v[6 + k]) / 3;
    // no motor, a frente do triângulo é a do sentido horário
    t->n[0] = t->v[1] * t->u[2] - t->v[2] * t->u[1];
    t->n[1] = t->v[2] * t->u[0] - t->v[0] * t->u[2];
    t->n[2] = t->v[0] * t->u[1] - t->v[1] * t->u[0];
    t->bloco = I[i] & 0xffff;
    t->fura = I[i] >> 16 & 1;
    t->dupla = I[i] >> 17 & 1;
    ordem[i] = i;
  }
  monta(0, 0, nT);
  Tri *N = malloc(sizeof(Tri) * (size_t)nT); // na ordem das folhas, para a memória andar junto
  for (int i = 0; i < nT; i++) N[i] = T[ordem[i]];
  T = N;
  conta = calloc((size_t)nC * nB, 2);
  int p = atoi(av[4]);
  pthread_t th[64];
  for (int i = 0; i < p; i++) pthread_create(th + i, 0, trabalha, 0);
  for (int i = 0; i < p; i++) pthread_join(th[i], 0);
  f = fopen(av[2], "wb");
  fwrite(conta, 2, (size_t)nC * nB, f);
  fclose(f);
  printf("%d triângulos, %d nós, %d celas, %d raios por cela\n", nT, nA, nC, porCela);
  return 0;
}
