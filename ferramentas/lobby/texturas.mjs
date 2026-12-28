// Texturas do dique da tela inicial, desenhadas por conta no navegador e gravadas cruas para o texturas_ktx2.mjs.
// node ferramentas/lobby/texturas.mjs pasta-de-saida [nomes…]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , saida, ...so] = process.argv;
mkdirSync(saida, { recursive: true });

const RUIDO = `
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float pn(vec2 p, vec2 r){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h1(mod(i,r)), h1(mod(i+vec2(1,0),r)), f.x), mix(h1(mod(i+vec2(0,1),r)), h1(mod(i+vec2(1,1),r)), f.x), f.y); }
float pf(vec2 p, vec2 r, int n){ float s = 0., a = .5, t = 0.; for (int k = 0; k < 9; k++) { if (k >= n) break; s += a * pn(p, r); t += a; p = p * 2. + r * 0. + 17.; r *= 2.; a *= .52; } return s / t; }
vec3 cel(vec2 p, vec2 r){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), q = mod(i + g, r), o = vec2(h1(q + 3.1), h1(q + 71.7)); float d = length(g + o - f); if (d < a) { b = a; a = d; id = h1(q + 9.); } else if (d < b) b = d; } return vec3(a, b, id); }
float sat(float x){ return clamp(x, 0., 1.); }
float ss(float a, float b, float x){ return smoothstep(a, b, x); }`;

// cada textura: tamanho, tipo e a conta que devolve a cor; nas de relevo, alt(p) é a altura em milímetros e `metros` o lado do ladrilho
const T = {
  aco_d: {
    w: 1024,
    h: 1024,
    tipo: 'orm',
    q: 215,
    f: `vec4 cor(vec2 p){
  float larga = pf(p*3., vec2(3), 5), fina = pf(p*48., vec2(48), 3), risca = pf(p*vec2(20., 2.), vec2(20, 2), 4);
  float lum = .5 + (larga - .5) * .55 + (fina - .5) * .16 + (risca - .5) * .22;
  float lasca = pf(p*9., vec2(9), 7), ponto = 1. - cel(p*14., vec2(14)).x; lasca = mix(lasca, ponto, .28) ;
  lasca = sat((lasca - .3) * 1.9);
  vec2 q = p; float s = 0.; for (int k = 0; k < 7; k++) { float a = float(k) * 1.31 + .2; vec2 d = vec2(cos(a), sin(a)); vec2 c = vec2(h1(vec2(k, 1.)), h1(vec2(k, 2.))); vec2 z = fract(q - c + .5) - .5; float u = dot(z, d), v = dot(z, vec2(-d.y, d.x)) + .01 * sin(u * 30.); s = max(s, ss(.0016, .0004, abs(v)) * ss(.13, .10, abs(u)) * ss(.35, .6, pn(vec2(u * 60. + 50., float(k)), vec2(512)))); }
  float asp = .46 + (larga - .5) * .5 + (fina - .5) * .3 + s * .25;
  return vec4(sat(lum + s * .18), lasca, sat(asp), 1.); }`,
  },
  aco_n: {
    w: 1024,
    h: 1024,
    tipo: 'normal',
    metros: 2,
    f: `float alt(vec2 p){ float a = pf(p*5., vec2(5), 3) * 3.0 + pf(p*70., vec2(70), 3) * .34; float l = pf(p*9., vec2(9), 7), k = 1. - cel(p*14., vec2(14)).x; l = sat((mix(l, k, .28) - .3) * 1.9); return a - ss(.70, .78, l) * .9 + ss(.80, .95, l) * pf(p*160., vec2(160), 2) * .9; }`,
  },
  piso_d: {
    w: 1024,
    h: 1024,
    tipo: 'orm',
    q: 215,
    f: `float racha(vec2 p){ vec2 w = p + .035 * vec2(pf(p*7., vec2(7), 4), pf(p*7. + 40., vec2(7), 4)); vec3 c = cel(w*3., vec2(3)); float e = c.y - c.x; return ss(.011, .002, e) * ss(.42, .62, pf(p*4. + 9., vec2(4), 3)); }
vec4 cor(vec2 p){ float g = pf(p*3., vec2(3), 6), m = pf(p*14., vec2(14), 5), f = pf(p*120., vec2(120), 3); vec3 c = cel(p*92., vec2(92)); float pedra = ss(.34, .2, c.x) * step(.62, c.z);
  float lum = .5 + (g - .5) * .5 + (m - .5) * .35 + (f - .5) * .3 + pedra * (c.z > .85 ? .16 : -.13); float r = racha(p); lum *= 1. - .72 * r;
  float poro = ss(.17, .08, cel(p*46. + 5., vec2(46)).x) * step(.7, cel(p*46. + 5., vec2(46)).z); lum *= 1. - .5 * poro;
  float asp = .62 + (g - .5) * .5 + (f - .5) * .35 - pedra * .08 + r * .2; return vec4(sat(lum), sat(.5 + (m - .5) * 1.2 + (f - .5) * .5 - r * .5 - poro * .3), sat(asp), 1.); }`,
  },
  piso_n: {
    w: 1024,
    h: 1024,
    tipo: 'normal',
    metros: 4,
    f: `float racha(vec2 p){ vec2 w = p + .035 * vec2(pf(p*7., vec2(7), 4), pf(p*7. + 40., vec2(7), 4)); vec3 c = cel(w*3., vec2(3)); float e = c.y - c.x; return ss(.014, .002, e) * ss(.42, .62, pf(p*4. + 9., vec2(4), 3)); }
float alt(vec2 p){ vec3 c = cel(p*92., vec2(92)); vec3 q = cel(p*46. + 5., vec2(46)); return pf(p*3., vec2(3), 4) * 9. + pf(p*40., vec2(40), 4) * 3.4 + ss(.36, .1, c.x) * step(.55, c.z) * 1.5 - ss(.18, .05, q.x) * step(.7, q.z) * 3.2 - racha(p) * 6.; }`,
  },
  // o chão perto do personagem: r = onde a água empoça, g = manchas, b = juntas (abaixo de meio) e tinta (acima)
  chao_m: {
    w: 2048,
    h: 2048,
    tipo: 'orm',
    q: 225,
    f: `float faixa(float x, float c, float l){ return ss(l + .012, l - .012, abs(x - c)); }
vec4 cor(vec2 u){ vec2 p = vec2(mix(-17., 17., u.x), mix(9., -36., u.y));
  vec2 w = p + 1.1 * vec2(pf(p*.35 + 30., vec2(99), 4), pf(p*.35 + 60., vec2(99), 4)) - .55;
  float poca = pf(w*.30 + 12.3, vec2(99), 5) * .75 + pf(w*1.3 + 4., vec2(99), 4) * .25;
  poca += .13 * exp(-dot(p - vec2(.5, 1.0), p - vec2(.5, 1.0)) / 5.) + .10 * exp(-dot((p - vec2(-1.7, -4.2)) * vec2(1., .7), (p - vec2(-1.7, -4.2)) * vec2(1., .7)) / 4.) + .08 * exp(-dot(p - vec2(2.6, -3.4), p - vec2(2.6, -3.4)) / 3.);
  poca -= .16 * exp(-dot(p - vec2(0., -.2), p - vec2(0., -.2)) / .55);
  vec2 jj = abs(fract(p / vec2(4.25, 5.) + vec2(.5, .3)) - .5) * vec2(4.25, 5.); float junta = min(jj.x, jj.y); poca += .05 * ss(.5, .0, junta);
  float oleo = 0.; for (int k = 0; k < 26; k++) { vec2 c = vec2(h1(vec2(k, 5.)) * 26. - 13., 6. - h1(vec2(k, 8.)) * 28.); float r = .12 + .55 * pow(h1(vec2(k, 3.)), 3.); vec2 z = p - c + .25 * (vec2(pf(p*2.5, vec2(99), 3), pf(p*2.5 + 9., vec2(99), 3)) - .5); oleo = max(oleo, ss(r, r * .55, length(z)) * (.5 + .5 * h1(vec2(k, 1.)))); }
  float ferr = ss(.56, .78, pf(p*vec2(.8, .5) + 50., vec2(99), 6)) * .6; float suja = sat(oleo + ferr * .55);
  float gasta = pf(p*5. + 3., vec2(400), 6), tinta = 0.;
  tinta = max(tinta, max(faixa(p.x, -1.95, .06), faixa(p.x, 1.95, .06)) * step(-13., p.y) * step(p.y, 9.));
  tinta = max(tinta, faixa(p.y, -2.9, .06) * step(abs(p.x), 1.95));
  { float d = fract((p.x + p.y) / .52); tinta = max(tinta, step(.5, d) * step(abs(p.x), 1.95) * faixa(p.y, -3.28, .26) * .98); }
  tinta = max(tinta, faixa(p.x, 10.4, .07) * step(p.y, 3.));
  tinta *= ss(.30, .50, gasta) * (.72 + .28 * pf(p*22., vec2(999), 3));
  float b = .5 * ss(.004, .022, junta) ; b = mix(b, 1., tinta * ss(.01, .03, junta));
  return vec4(sat((poca - .2) * 1.45), suja, b, 1.); }`,
  },
  // casco, um bordo em cada metade: r = ferrugem escorrida, g = sujeira, b = tinta desbotada e remendos
  casco_d: {
    w: 4096,
    h: 2048,
    tipo: 'orm',
    q: 225,
    f: `vec4 cor(vec2 u){ float l = floor(u.x * 2.), a = fract(u.x * 2.), d = 58. * pow(a, 1.9), h = 23.4 * u.y, s = l * 37. + 5.; vec2 p = vec2(d, h);
  float fio = pf(vec2(d*7. + s, h*.32), vec2(999), 5), fio2 = pf(vec2(d*19. + s, h*.7), vec2(999), 4), larga = pf(p*.32 + s, vec2(99), 5), fina = pf(p*3.4 + s, vec2(999), 6);
  float r = 0.;
  { vec2 z = vec2(d - 7.2, 17.4 - h); float w = .35 + .05 * z.y; r = max(r, ss(w, w * .2, abs(z.x + .12 * sin(h * 1.7))) * step(0., z.y) * exp(-z.y * .17) * ss(.25, .6, fio2 + .1) * 1.25); }
  for (int k = 0; k < 15; k++) { float c = 1.5 + 3.1 * float(k) + 1.6 * h1(vec2(k, s)), t = 12. + 11. * h1(vec2(k, s + 2.)), L = 1.5 + 5. * h1(vec2(k, s + 4.)), g = .05 + .10 * h1(vec2(k, s + 6.)); float y = t - h; r = max(r, ss(g + .035 * y, .0, abs(d - c + .05 * sin(h * 2.3 + float(k)))) * step(0., y) * exp(-y / L) * (.35 + .65 * fio2)); }
  vec2 ch = vec2(9.2, 2.35); vec2 q = p / ch; q.x += .5 * mod(floor(q.y), 2.); vec2 e = min(fract(q), 1. - fract(q)) * ch; float solda = ss(.055, .0, min(e.x, e.y)); r = max(r, solda * ss(.55, .75, fina) * .8);
  r = max(r, ss(.70, .82, fina * .62 + larga * .38) * .8);
  float agua = ss(1.9, .0, abs(h - 10.6)) * ss(.36, .66, fio) + .5 * ss(.5, .0, abs(h - 11.)); float limo = ss(6., 0., h) * ss(.35, .7, larga) * .55; float esc = ss(.5, .78, fio) * .55 + ss(.58, .8, fio2) * .25;
  float g = sat(agua * .75 + limo + esc * (.35 + .65 * larga));
  float rem = 0.; for (int k = 0; k < 12; k++) { vec2 c = vec2(1. + 26. * pow(h1(vec2(k, s + 11.)), 1.5), 2. + 19. * h1(vec2(k, s + 13.))), z = abs(p - c) - vec2(.5 + 1.3 * h1(vec2(k, s + 15.)), .3 + .8 * h1(vec2(k, s + 17.))); float m = ss(.06, -.06, max(z.x, z.y) + .12 * (fina - .5)); rem = mix(rem, h1(vec2(k, s + 19.)) > .5 ? .5 : -.5, m); }
  float rolo = pf(vec2(d*.6, h*5.) + s, vec2(999), 3); float b = .5 + (larga - .5) * .8 + (fina - .5) * .22 + (rolo - .5) * .12 + rem * .34; return vec4(sat(r), g, sat(b), 1.); }`,
  },
};

const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  pg = await b.newPage();
pg.on('console', (m) => console.log(m.text()));
const lista = [];
for (const [nome, t] of Object.entries(T)) {
  if (so.length && !so.includes(nome)) continue;
  const relevo = t.tipo === 'normal',
    corpo = relevo
      ? `${t.f}\nvec4 cor(vec2 p){ float e = 1. / ${t.w.toFixed(1)}, k = ${(1 / 1000 / t.metros).toFixed(8)} / (2. * e); vec2 g = vec2(alt(p + vec2(e, 0.)) - alt(p - vec2(e, 0.)), alt(p + vec2(0., e)) - alt(p - vec2(0., e))) * k; return vec4(normalize(vec3(-g, 1.)) * .5 + .5, 1.); }`
      : t.f;
  const px = await pg.evaluate(
    ({ w, h, fs }) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }),
        P = g.createProgram();
      for (const [q, s] of [
        [
          g.VERTEX_SHADER,
          '#version 300 es\nvoid main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }',
        ],
        [g.FRAGMENT_SHADER, fs],
      ]) {
        const x = g.createShader(q);
        g.shaderSource(x, s);
        g.compileShader(x);
        if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x));
        g.attachShader(P, x);
      }
      g.linkProgram(P);
      g.useProgram(P);
      g.uniform2f(g.getUniformLocation(P, 'R'), w, h);
      g.enable(g.SCISSOR_TEST);
      g.viewport(0, 0, w, h);
      // em faixas, para o desenho não passar do tempo que o navegador permite
      for (let y = 0; y < h; y += 128) {
        g.scissor(0, y, w, 128);
        g.drawArrays(g.TRIANGLES, 0, 3);
        g.finish();
      }
      const a = new Uint8Array(w * h * 4);
      g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, a);
      let s = '';
      for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768));
      return btoa(s);
    },
    {
      w: t.w,
      h: t.h,
      fs: `#version 300 es\nprecision highp float; uniform vec2 R; out vec4 o;\n${RUIDO}\n${corpo}\nvoid main(){ o = cor(gl_FragCoord.xy / R); }`,
    },
  );
  const cru = Buffer.from(px, 'base64'),
    cab = Buffer.alloc(8);
  cab.writeUInt32LE(t.w, 0);
  cab.writeUInt32LE(t.h, 4);
  writeFileSync(`${saida}/${nome}.rgba`, Buffer.concat([cab, cru]));
  lista.push({ de: `${saida}/${nome}.rgba`, para: `${saida}/${nome}.ktx2`, tipo: t.tipo, q: t.q });
  console.log(nome, t.w + '×' + t.h);
}
writeFileSync(`${saida}/lista.json`, JSON.stringify(lista));
await b.close();
