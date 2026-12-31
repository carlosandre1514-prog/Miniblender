// Assador de luz de cenário: sol, céu, lâmpadas e rebatidas, em mapa de luz (superfícies grandes) e por vértice (objetos miúdos).
// gcc -O3 -march=native -ffast-math -fopenmp luz.c -o luz -lm ; ./luz cena.bin luz.bin [raios]
#include <math.h>
#include <omp.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <immintrin.h>
typedef struct { float x, y, z; } V;
static inline V v(float x, float y, float z) { return (V){x, y, z}; }
static inline V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, float k) { return v(a.x * k, a.y * k, a.z * k); }
static inline V had(V a, V b) { return v(a.x * b.x, a.y * b.y, a.z * b.z); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline V norm(V a) { float l = sqrtf(dot(a, a)); return l > 0 ? mul(a, 1 / l) : v(0, 1, 0); }
static inline float lum(V a) { return .2126f * a.x + .7152f * a.y + .0722f * a.z; }
static inline uint32_t hash(uint32_t x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16; return x; }
static inline float rnd(uint32_t *s) { *s = *s * 747796405u + 2891336453u; uint32_t w = ((*s >> ((*s >> 28) + 4)) ^ *s) * 277803737u; w = (w >> 22) ^ w; return (w >> 8) * (1.0f / 16777216.0f); }

typedef struct { V c, e; float T; float flag; } Mat; // cor média, luz própria, quanto deixa passar, 1 = não faz sombra e 0,25 = chapa que vale dos dois lados
typedef struct { V p, d, c; float tipo, len, r; } Lamp;
static int nT, nM, nV, W, H, nL;
static float *P, *UV, *VS; static int *MI, *VI; static Mat *M; static Lamp *L; static V sun, sunC, skyT, skyH; static float sunR;
// ---- árvore de caixas
typedef struct { float lo[2][3], hi[2][3]; int c[2], n[2]; } Node;
static Node *N; static int nN = 1, *ID; static V *T0, *E1, *E2; static float *BB, *CC;
static void grow(float *lo, float *hi, const float *b) { for (int k = 0; k < 3; k++) { if (b[k] < lo[k]) lo[k] = b[k]; if (b[k + 3] > hi[k]) hi[k] = b[k + 3]; } }
static float area(const float *lo, const float *hi) { float a = hi[0] - lo[0], b = hi[1] - lo[1], c = hi[2] - lo[2]; return a < 0 ? 0 : a * b + b * c + c * a; }
static void build(int node, int a, int b) { // separa [a,b) em dois filhos do nó
  float cl[3] = {1e9, 1e9, 1e9}, ch[3] = {-1e9, -1e9, -1e9}; for (int i = a; i < b; i++) for (int k = 0; k < 3; k++) { float c = CC[3 * ID[i] + k]; if (c < cl[k]) cl[k] = c; if (c > ch[k]) ch[k] = c; }
  enum { B = 16 }; float best = 1e30f; int bk = -1, bs = 0;
  for (int k = 0; k < 3; k++) { float w = ch[k] - cl[k]; if (w < 1e-6f) continue; float lo[B][3], hi[B][3]; int n[B] = {0}; for (int i = 0; i < B; i++) for (int q = 0; q < 3; q++) lo[i][q] = 1e9, hi[i][q] = -1e9;
    for (int i = a; i < b; i++) { int q = (CC[3 * ID[i] + k] - cl[k]) / w * B; if (q >= B) q = B - 1; n[q]++; grow(lo[q], hi[q], BB + 6 * ID[i]); }
    float ra[B]; int rn[B]; float l[3] = {1e9, 1e9, 1e9}, h[3] = {-1e9, -1e9, -1e9}; int c = 0; for (int i = B - 1; i > 0; i--) { float t[6] = {lo[i][0], lo[i][1], lo[i][2], hi[i][0], hi[i][1], hi[i][2]}; grow(l, h, t); c += n[i]; ra[i] = area(l, h); rn[i] = c; }
    for (int q = 0; q < 3; q++) l[q] = 1e9, h[q] = -1e9; c = 0; for (int i = 1; i < B; i++) { float t[6] = {lo[i - 1][0], lo[i - 1][1], lo[i - 1][2], hi[i - 1][0], hi[i - 1][1], hi[i - 1][2]}; grow(l, h, t); c += n[i - 1]; float s = c && rn[i] ? area(l, h) * c + ra[i] * rn[i] : 1e30f; if (s < best) best = s, bk = k, bs = i; } }
  int m = (a + b) / 2; if (bk >= 0) { int i = a, j = b - 1; float w = ch[bk] - cl[bk]; while (i <= j) { int q = (CC[3 * ID[i] + bk] - cl[bk]) / w * B; if (q >= B) q = B - 1; if (q < bs) i++; else { int t = ID[i]; ID[i] = ID[j]; ID[j--] = t; } } if (i > a && i < b) m = i; }
  int r[2][2] = {{a, m}, {m, b}};
  for (int s = 0; s < 2; s++) { float lo[3] = {1e9, 1e9, 1e9}, hi[3] = {-1e9, -1e9, -1e9}; for (int i = r[s][0]; i < r[s][1]; i++) grow(lo, hi, BB + 6 * ID[i]); memcpy(N[node].lo[s], lo, 12); memcpy(N[node].hi[s], hi, 12); int n = r[s][1] - r[s][0]; if (n <= 4) { N[node].c[s] = r[s][0]; N[node].n[s] = n; } else { int c = nN++; N[node].c[s] = c; N[node].n[s] = 0; build(c, r[s][0], r[s][1]); } }
}
typedef struct { float t, u, v; int id, back; } Hit;
static inline float slab(const float *lo, const float *hi, V o, V i, float tm) { float a = (lo[0] - o.x) * i.x, b = (hi[0] - o.x) * i.x, c = (lo[1] - o.y) * i.y, d = (hi[1] - o.y) * i.y, e = (lo[2] - o.z) * i.z, f = (hi[2] - o.z) * i.z; float n = fmaxf(fmaxf(fminf(a, b), fminf(c, d)), fmaxf(fminf(e, f), 0)), x = fminf(fminf(fmaxf(a, b), fmaxf(c, d)), fminf(fmaxf(e, f), tm)); return n <= x ? n : 1e30f; }
static int trace(V o, V d, float tm, int any, uint32_t seed, Hit *h) {
  V i = v(1 / (fabsf(d.x) < 1e-9f ? 1e-9f : d.x), 1 / (fabsf(d.y) < 1e-9f ? 1e-9f : d.y), 1 / (fabsf(d.z) < 1e-9f ? 1e-9f : d.z)); int st[64], sp = 0, n = 0; h->id = -1; h->t = tm;
  for (;;) { Node *q = N + n; float t[2]; for (int s = 0; s < 2; s++) { t[s] = slab(q->lo[s], q->hi[s], o, i, h->t); if (t[s] < 1e29f && q->n[s]) { for (int k = q->c[s]; k < q->c[s] + q->n[s]; k++) { V p = cross(d, E2[k]); float det = dot(E1[k], p); if (fabsf(det) < 1e-12f) continue; float id = 1 / det; V w = sub(o, T0[k]); float u = dot(w, p) * id; if (u < 0 || u > 1) continue; V x = cross(w, E1[k]); float z = dot(d, x) * id; if (z < 0 || u + z > 1) continue; float tt = dot(E2[k], x) * id; if (tt < 1e-4f || tt >= h->t) continue; float T = M[MI[ID[k]]].T; if (T > 0 && (hash(seed + k * 7919u) >> 8) * (1.0f / 16777216.0f) < T) continue; h->t = tt; h->u = u; h->v = z; h->id = k; h->back = det < 0; if (any) return 1; } t[s] = 1e30f; } }
    int a = t[0] < 1e29f, b = t[1] < 1e29f; if (a && b) { int f = t[1] < t[0]; st[sp++] = q->c[!f]; n = q->c[f]; } else if (a) n = q->c[0]; else if (b) n = q->c[1]; else if (sp) n = st[--sp]; else break; }
  return h->id >= 0;
}
static V sky(V d) { // céu claro com névoa quente perto do sol
  float y = d.y; if (y < 0) return mul(skyH, .18f); float k = powf(1 - y, 3.2f), s = fmaxf(0, dot(d, sun)); V c = add(mul(skyT, 1 - k), mul(skyH, k)); return add(c, mul(sunC, .035f * powf(s, 24) + .02f * powf(s, 5)));
}
static void basis(V n, V *t, V *b) { *t = norm(fabsf(n.y) < .9f ? cross(v(0, 1, 0), n) : cross(v(1, 0, 0), n)); *b = cross(n, *t); }
// ---- pontos onde a luz é guardada
typedef struct { V p, n; } Pt;
static int w2, h2; static V *Em, *Ev, *Et; static float *Sm, *Sv; static int *cid2; // Em em meia resolução; Et = soma usada nas rebatidas
static int *CID; // recorte de cada triângulo
/** holofote (tipo 3): `fora` é o cosseno em que o facho acaba; ele chega à força toda a 60% do caminho até o centro */
static inline float foco(float c, float fora) { float t = (c - fora) / ((1 - fora) * .6f); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
static V direct(Pt q, uint32_t *s, int n) { // lâmpadas
  V e = v(0, 0, 0); Hit h; for (int l = 0; l < nL; l++) { Lamp *a = L + l; V d0 = sub(a->p, q.p); if (dot(d0, d0) > a->r * a->r) continue; for (int i = 0; i < n; i++) { V p = add(a->p, a->tipo > .5f ? mul(a->d, (rnd(s) - .5f) * a->len) : mul(v(rnd(s) - .5f, rnd(s) - .5f, rnd(s) - .5f), .16f)); V d = sub(p, q.p); float r2 = dot(d, d), r = sqrtf(r2); d = mul(d, 1 / r); float c = dot(d, q.n); if (c <= 0) continue; float g = a->tipo > 2.5f ? foco(-dot(d, a->d), a->len) : a->tipo > 1.5f ? .35f + .65f * fmaxf(0, d.y) : a->tipo > .5f ? .25f + .75f * fmaxf(0, d.y) : fmaxf(0, d.y) * 1.0f + .06f; float f = 1 - r2 / (a->r * a->r); if (f <= 0) continue; if (trace(q.p, d, r - .12f, 1, *s, &h)) continue; e = add(e, mul(a->c, c * g * f * f / (r2 + .12f) / n)); } }
  return e;
}
static float sol(Pt q, uint32_t *s, int n) { if (dot(q.n, sun) <= 0) return 0; V t, b; basis(sun, &t, &b); float k = 0; Hit h; float a0 = rnd(s) * 6.2832f; for (int i = 0; i < n; i++) { float r = sqrtf((i + rnd(s)) / n) * sunR, a = a0 + i * 2.39996f; V d = norm(add(sun, add(mul(t, r * cosf(a)), mul(b, r * sinf(a))))); if (!trace(q.p, d, 400, 1, hash(*s + i), &h)) k += 1; if (i == 3 && (k == 0 || k == 4)) return k / 4; } return k / n; }
static inline V at(const Hit *h) { // luz total que chega no ponto atingido
  int t = ID[h->id]; if (VI[3 * t] >= 0) { V a = Ev[VI[3 * t]], b = Ev[VI[3 * t + 1]], c = Ev[VI[3 * t + 2]]; return add(mul(a, 1 - h->u - h->v), add(mul(b, h->u), mul(c, h->v))); }
  float *u = UV + 6 * t, x = u[0] + h->u * (u[2] - u[0]) + h->v * (u[4] - u[0]), y = u[1] + h->u * (u[3] - u[1]) + h->v * (u[5] - u[1]); int i = x * .5f, j = y * .5f; if (i < 0) i = 0; if (j < 0) j = 0; if (i >= w2) i = w2 - 1; if (j >= h2) j = h2 - 1; return Et[j * w2 + i];
}
/** colhe a luz do hemisfério; devolve a fração de raios que bateram por trás (ponto enterrado em outra peça) */
static float gather(Pt q, uint32_t s0, int n, V *E, float *er) {
  V t, b, e = v(0, 0, 0); basis(q.n, &t, &b); uint32_t s = hash(s0); float r1 = rnd(&s), r2 = rnd(&s), m = 0, m2 = 0; int back = 0; Hit h;
  for (int i = 0; i < n; i++) { float a = r1 + i * .7548776662f, c = r2 + i * .5698402910f; a -= floorf(a); c -= floorf(c); float r = sqrtf(a), f = c * 6.2831853f, z = sqrtf(fmaxf(0, 1 - a)); V d = add(add(mul(t, r * cosf(f)), mul(b, r * sinf(f))), mul(q.n, z)), k; if (!trace(q.p, d, 500, 0, hash(s + i), &h)) k = sky(d); else { Mat *x = M + MI[ID[h.id]]; int tras = h.back && x->flag < .1f; /* chapa fina vale dos dois lados */ if (tras && h.t < 1.5f) back++; k = add(x->e, tras ? v(0, 0, 0) : had(x->c, at(&h))); } float l = lum(k); if (l > 6) k = mul(k, 6 / l), l = 6; m += l; m2 += l * l; e = add(e, k); }
  *E = mul(e, 1.0f / n); m /= n; if (er) *er = sqrtf(fmaxf(0, m2 / n - m * m) / n); return (float)back / n;
}
// ---- texels: ponto do mundo no centro de cada um, em escala f
typedef struct { V p; int t; } Px;
static Px *raster(float f, int w, int h) {
  Px *R = malloc(sizeof(Px) * (size_t)w * h); float *D = malloc(4 * (size_t)w * h); for (size_t i = 0; i < (size_t)w * h; i++) R[i].t = -1, D[i] = 1e9;
  for (int t = 0; t < nT; t++) { if (VI[3 * t] >= 0) continue; float *u = UV + 6 * t, ax = u[0] * f, ay = u[1] * f, bx = u[2] * f, by = u[3] * f, cx = u[4] * f, cy = u[5] * f, d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (fabsf(d) < 1e-9f) continue; int i0 = fmaxf(0, floorf(fminf(ax, fminf(bx, cx)) - 1)), i1 = fminf(w - 1, ceilf(fmaxf(ax, fmaxf(bx, cx)) + 1)), j0 = fmaxf(0, floorf(fminf(ay, fminf(by, cy)) - 1)), j1 = fminf(h - 1, ceilf(fmaxf(ay, fmaxf(by, cy)) + 1)); float *q = P + 9 * t; V a = v(q[0], q[1], q[2]), b = v(q[3], q[4], q[5]), c = v(q[6], q[7], q[8]);
    for (int j = j0; j <= j1; j++) for (int i = i0; i <= i1; i++) { float x = i + .5f, y = j + .5f, U = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / d, Z = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / d, e = 0;
        if (U < 0 || Z < 0 || U + Z > 1) { // ponto mais perto do triângulo no plano do mapa
          float be = 1e9, bu = 0, bz = 0; float E[3][4] = {{ax, ay, bx, by}, {bx, by, cx, cy}, {cx, cy, ax, ay}}; for (int k = 0; k < 3; k++) { float ex = E[k][2] - E[k][0], ey = E[k][3] - E[k][1], l = ex * ex + ey * ey, g = l > 0 ? ((x - E[k][0]) * ex + (y - E[k][1]) * ey) / l : 0; g = g < 0 ? 0 : g > 1 ? 1 : g; float px = E[k][0] + g * ex - x, py = E[k][1] + g * ey - y, z = px * px + py * py; if (z < be) { be = z; bu = k == 0 ? g : k == 1 ? 1 - g : 0; bz = k == 0 ? 0 : k == 1 ? g : 1 - g; } } e = be; U = bu; Z = bz; if (e > 1.2f) continue; }
        size_t o = (size_t)j * w + i; if (e < D[o]) { D[o] = e; R[o].t = t; R[o].p = add(a, add(mul(sub(b, a), U), mul(sub(c, a), Z))); } } }
  free(D); return R;
}
static Pt ponto(Px *r) { int t = r->t; float *q = P + 9 * t; V a = v(q[0], q[1], q[2]), b = v(q[3], q[4], q[5]), c = v(q[6], q[7], q[8]), n = norm(cross(sub(b, a), sub(c, a))); V g = mul(add(a, add(b, c)), 1 / 3.f), k = sub(g, r->p); float l = sqrtf(dot(k, k)); Pt o; o.p = add(add(r->p, mul(k, l > 0 ? fminf(.004f / l, .3f) : 0)), mul(n, .004f)); o.n = n; return o; }
static double t0; static void diz(const char *m) { fprintf(stderr, "%6.1f s  %s\n", omp_get_wtime() - t0, m); }
/** preenche pontos inválidos com a média dos vizinhos do mesmo recorte */
static void tapa(V *E, float *S, uint8_t *ok, int *cid, int w, int h, int vezes) { for (int k = 0; k < vezes; k++) { uint8_t *no = malloc((size_t)w * h); memcpy(no, ok, (size_t)w * h);
#pragma omp parallel for schedule(dynamic, 64)
    for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) { size_t o = (size_t)j * w + i; if (ok[o] || cid[o] < 0) continue; V e = v(0, 0, 0); float s = 0; int n = 0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { int a = i + x, b = j + y; if (a < 0 || b < 0 || a >= w || b >= h) continue; size_t q = (size_t)b * w + a; if (!ok[q] || cid[q] != cid[o]) continue; if (E) e = add(e, E[q]); if (S) s += S[q]; n++; } if (n) { if (E) E[o] = mul(e, 1.f / n); if (S) S[o] = s / n; no[o] = 1; } }
    memcpy(ok, no, (size_t)w * h); free(no); } }
int main(int c, char **a) {
  t0 = omp_get_wtime(); FILE *f = fopen(a[1], "rb"); int hd[8]; if (!f || fread(hd, 4, 8, f) != 8) return 1; nT = hd[0]; nM = hd[1]; nV = hd[2]; W = hd[3]; H = hd[4]; nL = hd[5]; int leve = hd[6], nF = hd[7]; /* nF: os primeiros pontos são de folhas, que pegam sol dos dois lados */ /* 1: o sol só entra nas rebatidas (a sombra dele vem de outro lugar) e basta um ponto em cada quatro */ int R = c > 3 ? atoi(a[3]) : 128; float g[13]; size_t ok = fread(g, 4, 13, f); sun = norm(v(g[0], g[1], g[2])); sunC = v(g[3], g[4], g[5]); skyT = v(g[6], g[7], g[8]); skyH = v(g[9], g[10], g[11]); sunR = g[12];
  P = malloc(36L * nT); MI = malloc(4L * nT); UV = malloc(24L * nT); VI = malloc(12L * nT); CID = malloc(4L * nT); M = malloc(sizeof(Mat) * nM); VS = malloc(24L * nV + 24); L = malloc(sizeof(Lamp) * (nL + 1)); ok += fread(P, 36, nT, f) + fread(MI, 4, nT, f) + fread(UV, 24, nT, f) + fread(VI, 12, nT, f) + fread(CID, 4, nT, f) + fread(M, sizeof(Mat), nM, f) + fread(VS, 24, nV, f) + fread(L, sizeof(Lamp), nL, f); fclose(f);
  ID = malloc(4L * nT); BB = malloc(24L * nT); CC = malloc(12L * nT); int n = 0; for (int t = 0; t < nT; t++) { if (M[MI[t]].flag > .5f) continue; ID[n++] = t; for (int k = 0; k < 3; k++) { float x = P[9 * t + k], y = P[9 * t + 3 + k], z = P[9 * t + 6 + k]; BB[6 * t + k] = fminf(x, fminf(y, z)); BB[6 * t + 3 + k] = fmaxf(x, fmaxf(y, z)); CC[3 * t + k] = (x + y + z) / 3; } }
  N = malloc(sizeof(Node) * (n + 1)); build(0, 0, n); T0 = malloc(sizeof(V) * n); E1 = malloc(sizeof(V) * n); E2 = malloc(sizeof(V) * n); for (int k = 0; k < n; k++) { float *q = P + 9 * ID[k]; T0[k] = v(q[0], q[1], q[2]); E1[k] = sub(v(q[3], q[4], q[5]), T0[k]); E2[k] = sub(v(q[6], q[7], q[8]), T0[k]); } diz("árvore pronta");
  w2 = W / 2; h2 = H / 2; size_t n1 = (size_t)W * H, n2 = (size_t)w2 * h2; Px *A = raster(1, W, H), *B = raster(.5f, w2, h2); Sm = calloc(n1, 4); Sv = calloc(nV + 1, 4); Em = calloc(n2, sizeof(V)); Et = calloc(n2, sizeof(V)); Ev = calloc(nV + 1, sizeof(V)); int *c1 = malloc(4 * n1), *c2 = malloc(4 * n2); for (size_t i = 0; i < n1; i++) c1[i] = A[i].t < 0 ? -1 : CID[A[i].t]; for (size_t i = 0; i < n2; i++) c2[i] = B[i].t < 0 ? -1 : CID[B[i].t]; uint8_t *k1 = calloc(n1, 1), *k2 = calloc(n2, 1), *kv = calloc(nV + 1, 1); size_t u1 = 0, u2 = 0; for (size_t i = 0; i < n1; i++) u1 += A[i].t >= 0; for (size_t i = 0; i < n2; i++) u2 += B[i].t >= 0; fprintf(stderr, "%.1f milhões de texels de sol, %.1f de céu, %.2f de vértices, %d triângulos\n", u1 / 1e6, u2 / 1e6, nV / 1e6, nT);
  // sol em resolução cheia
#pragma omp parallel for schedule(dynamic, 16)
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) { size_t o = (size_t)j * W + i; if (A[o].t < 0 || (leve && ((i | j) & 1))) continue; uint32_t s = hash(o * 3 + 1); Sm[o] = sol(ponto(A + o), &s, leve ? 6 : 16); }
  if (leve) for (int j = 0; j < H; j += 2) for (int i = 0; i < W; i += 2) { size_t o = (size_t)j * W + i; Sm[o + 1] = Sm[o + W] = Sm[o + W + 1] = Sm[o]; } diz("sol no mapa");
  V *Ld = calloc(n2, sizeof(V)), *Lv = calloc(nV + 1, sizeof(V)); // lâmpadas
  // válido = não está enterrado em outra peça
#pragma omp parallel for schedule(dynamic, 16)
  for (int j = 0; j < h2; j++) for (int i = 0; i < w2; i++) { size_t o = (size_t)j * w2 + i; if (B[o].t < 0) continue; Pt q = ponto(B + o); uint32_t s = hash(o * 5 + 2); V e; k2[o] = gather(q, s, 12, &e, 0) < .3f; Ld[o] = direct(q, &s, 4); float z = 0; for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) z += Sm[(size_t)(2 * j + y) * W + 2 * i + x]; V fn = q.n; Et[o] = add(Ld[o], mul(sunC, z * .25f * fmaxf(0, dot(fn, sun)))); }
  // vértice enterrado em outra peça anda para dentro do maior triângulo dele até ver a luz
  V *VC = calloc(nV + 1, sizeof(V)); float *VA = calloc(nV + 1, 4); for (int t = 0; t < nT; t++) if (VI[3 * t] >= 0) { float *q = P + 9 * t; V a = v(q[0], q[1], q[2]), b = v(q[3], q[4], q[5]), c = v(q[6], q[7], q[8]), x = cross(sub(b, a), sub(c, a)); float r = dot(x, x); for (int k = 0; k < 3; k++) { int o = VI[3 * t + k]; if (r > VA[o]) VA[o] = r, VC[o] = mul(add(a, add(b, c)), 1 / 3.f); } }
#pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < nV; i++) { V p0 = v(VS[6 * i], VS[6 * i + 1], VS[6 * i + 2]), n = v(VS[6 * i + 3], VS[6 * i + 4], VS[6 * i + 5]), e; if (!VA[i]) continue; static const float F[5] = {0, .12f, .3f, .55f, .9f}; for (int k = 0; k < 5; k++) { Pt q = {k ? add(add(p0, mul(sub(VC[i], p0), F[k])), mul(n, .004f)) : p0, n}; if (gather(q, hash(i * 23 + k), 16, &e, 0) < .2f) { VS[6 * i] = q.p.x; VS[6 * i + 1] = q.p.y; VS[6 * i + 2] = q.p.z; break; } } }
#pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < nV; i++) { Pt q = {v(VS[6 * i], VS[6 * i + 1], VS[6 * i + 2]), v(VS[6 * i + 3], VS[6 * i + 4], VS[6 * i + 5])}; uint32_t s = hash(i * 7 + 3); V e; kv[i] = gather(q, s, 12, &e, 0) < .3f; Pt qs = {i < nF ? add(q.p, mul(sun, .6f)) : q.p, i < nF ? sun : q.n}; /* o próprio cacho não conta como sombra */ Sv[i] = sol(qs, &s, 16); Lv[i] = direct(q, &s, 4); Ev[i] = add(Lv[i], mul(sunC, Sv[i] * (i < nF ? .55f : fmaxf(0, dot(q.n, sun))))); } diz("sol e lâmpadas");
  tapa(Et, 0, k2, c2, w2, h2, 3); V *D0 = malloc(n2 * sizeof(V)), *D1 = malloc((nV + 1) * sizeof(V)); memcpy(D0, Et, n2 * sizeof(V)); memcpy(D1, Ev, (nV + 1) * sizeof(V)); V *G = calloc(n2, sizeof(V)), *Gv = calloc(nV + 1, sizeof(V)); float *er = calloc(n2, 4);
  // rebatidas em passos largos, usando a luz já guardada; a última colhe tudo com calma
  for (int b = 0; b < 4; b++) { int fim = b == 3, st = fim ? 1 : 4, nr = fim ? R : 28; memset(G, 0, n2 * sizeof(V));
#pragma omp parallel for schedule(dynamic, 8)
    for (int j = 0; j < h2; j += st) for (int i = 0; i < w2; i += st) { if (fim) { size_t o = (size_t)j * w2 + i; if (B[o].t >= 0) { gather(ponto(B + o), hash(o * 11 + b), nr, G + o, er + o); } } else { // um ponto por recorte em cada bloco
          int id[4], q = 0; V val[4]; for (int y = j; y < j + st && y < h2; y++) for (int x = i; x < i + st && x < w2; x++) { size_t o = (size_t)y * w2 + x; if (c2[o] < 0) continue; int k = 0; while (k < q && id[k] != c2[o]) k++; if (k == q) { if (q == 4) k = 3; else { id[q] = c2[o]; int yy = y + 1 < h2 && c2[o + w2] == c2[o] ? 1 : 0; gather(ponto(B + o + yy * w2), hash(o * 11 + b), nr, val + q, 0); q++; } } G[o] = val[k]; } } }
#pragma omp parallel for schedule(dynamic, 256)
    for (int i = 0; i < nV; i++) { Pt q = {v(VS[6 * i], VS[6 * i + 1], VS[6 * i + 2]), v(VS[6 * i + 3], VS[6 * i + 4], VS[6 * i + 5])}; gather(q, hash(i * 13 + b), fim ? R : 16, Gv + i, 0); }
    if (!fim) { for (size_t i = 0; i < n2; i++) Et[i] = add(D0[i], G[i]); for (int i = 0; i < nV; i++) Ev[i] = add(D1[i], Gv[i]); }
    char m[60]; sprintf(m, "rebatida %d", b + 1); diz(m); }
  // junta lâmpadas, tapa buracos e alisa o ruído sem passar de um recorte para outro
  for (size_t i = 0; i < n2; i++) { G[i] = add(G[i], Ld[i]); k2[i] = 0; }
#pragma omp parallel for schedule(dynamic, 16)
  for (int j = 0; j < h2; j++) for (int i = 0; i < w2; i++) { size_t o = (size_t)j * w2 + i; if (B[o].t < 0) continue; V e; k2[o] = gather(ponto(B + o), hash(o * 17 + 5), 16, &e, 0) < .3f; }
  tapa(G, 0, k2, c2, w2, h2, 4); for (int it = 0; it < 3; it++) { int s = 1 << it; V *O = malloc(n2 * sizeof(V));
#pragma omp parallel for schedule(dynamic, 32)
    for (int j = 0; j < h2; j++) for (int i = 0; i < w2; i++) { size_t o = (size_t)j * w2 + i; O[o] = G[o]; if (c2[o] < 0) continue; static const float K[3] = {.375f, .25f, .0625f}; float l0 = lum(G[o]), sg = 2.2f * er[o] + .012f * l0 + 1e-4f, w = 0; V e = v(0, 0, 0); for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { int p = i + x * s, q = j + y * s; if (p < 0 || q < 0 || p >= w2 || q >= h2) continue; size_t z = (size_t)q * w2 + p; if (c2[z] != c2[o]) continue; float dl = (lum(G[z]) - l0) / sg, k = K[abs(x)] * K[abs(y)] * expf(-.5f * dl * dl); w += k; e = add(e, mul(G[z], k)); } O[o] = mul(e, 1 / w); }
    memcpy(G, O, n2 * sizeof(V)); free(O); }
  // sol: ponto enterrado pega do vizinho
#pragma omp parallel for schedule(dynamic, 16)
  for (int j = 0; j < (leve ? 0 : H); j++) for (int i = 0; i < W; i++) { size_t o = (size_t)j * W + i; if (A[o].t < 0) continue; size_t q = (size_t)(j / 2) * w2 + i / 2; k1[o] = 1; if (B[q].t >= 0) { V e; Pt p = ponto(A + o); if (Sm[o] < .01f) k1[o] = gather(p, hash(o * 19 + 7), 8, &e, 0) < .3f; } }
  if (!leve) tapa(0, Sm, k1, c1, W, H, 4);
  // vértices: soma as lâmpadas e conserta os enterrados pelos vizinhos do mesmo triângulo
  for (int i = 0; i < nV; i++) Gv[i] = add(Gv[i], Lv[i]); for (int it = 0; it < 3; it++) { V *se = calloc(nV + 1, sizeof(V)); float *ss = calloc(nV + 1, 4); int *q = calloc(nV + 1, 4); for (int t = 0; t < nT; t++) if (VI[3 * t] >= 0) for (int k = 0; k < 3; k++) { int o = VI[3 * t + k]; if (kv[o]) continue; for (int z = 0; z < 3; z++) { int p = VI[3 * t + z]; if (kv[p]) se[o] = add(se[o], Gv[p]), ss[o] += Sv[p], q[o]++; } } for (int i = 0; i < nV; i++) if (!kv[i] && q[i]) Gv[i] = mul(se[i], 1.f / q[i]), Sv[i] = ss[i] / q[i], kv[i] = 1; free(se); free(ss); free(q); }
  // espalha a borda dos recortes para a filtragem da textura
  for (int k = 0; k < 6; k++) for (int z = 0; z < 2 - leve; z++) { int w = z ? W : w2, h = z ? H : h2, *id = z ? c1 : c2; int *no = malloc(4L * w * h); memcpy(no, id, 4L * w * h); for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) { size_t o = (size_t)j * w + i; if (id[o] >= 0) continue; V e = v(0, 0, 0); float s = 0; int m = 0, q0 = -1; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { int p = i + x, q = j + y; if (p < 0 || q < 0 || p >= w || q >= h) continue; size_t t = (size_t)q * w + p; if (id[t] < 0) continue; if (z) s += Sm[t]; else e = add(e, G[t]); m++; q0 = id[t]; } if (m) { if (z) Sm[o] = s / m; else G[o] = mul(e, 1.f / m); no[o] = q0; } } memcpy(id, no, 4L * w * h); free(no); }
  f = fopen(a[2], "wb"); int o[4] = {W, H, nV, 0}; fwrite(o, 4, 4, f); fwrite(G, sizeof(V), n2, f); if (!leve) fwrite(Sm, 4, n1, f); fwrite(Gv, sizeof(V), nV, f); fwrite(Sv, 4, nV, f); fwrite(kv, 1, nV, f); fclose(f); diz("pronto"); (void)ok; return 0;
}
