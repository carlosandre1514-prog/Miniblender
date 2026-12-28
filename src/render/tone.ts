/** Curvas de tom em GLSL e JS (o JS serve para achar a cor de fundo exata). */
export type Look = 'natural' | 'filme' | 'suave';
export const LOOKS: Record<Look, string> = { natural: 'Natural', filme: 'Cinema', suave: 'Suave' };
export const TONE_GLSL = /* glsl */ `
vec3 toneNeutral(vec3 c){ float x=min(c.r,min(c.g,c.b)), o=x<0.08?x-6.25*x*x:0.04; c-=o; float p=max(c.r,max(c.g,c.b)); const float S=0.76, D=0.15; if(p<S) return c; float d=1.0-S, n=1.0-d*d/(p+d-S); c*=n/p; float g=1.0-1.0/(D*(p-n)+1.0); return mix(c,vec3(n),g); }
vec3 curve(vec3 x){ return (x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14); }
vec3 toneFilm(vec3 c){ c*=0.72; float l=dot(c,vec3(0.2126,0.7152,0.0722)), m=max(c.r,max(c.g,c.b)); c=mix(c,vec3(m),0.35*smoothstep(1.2,9.0,m)); vec3 a=curve(c); float b=curve(vec3(l)).r; vec3 k=l>1e-5?c*(b/l):vec3(b); return clamp(mix(a,k,0.42),0.0,1.0); }
vec3 toneSoft(vec3 c){ c=1.0-exp(-c*1.05); vec3 s=c*c*(3.0-2.0*c); return mix(c,s,0.35); }
vec3 tone(vec3 c, int k){ c=max(c,0.0); return k==0?toneNeutral(c):k==1?toneFilm(c):toneSoft(c); }
vec3 toSRGB(vec3 c){ c=clamp(c,0.0,1.0); return mix(c*12.92, 1.055*pow(max(c,vec3(0.0031308)),vec3(1.0/2.4))-0.055, step(0.0031308,c)); }`;
type C = [number, number, number];
const curve = (x: number) => (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14),
  sst = (a: number, b: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  map = (c: C, f: (x: number) => number): C => [f(c[0]), f(c[1]), f(c[2])];
export function tone(c: C, look: Look): C {
  c = map(c, (x) => Math.max(0, x));
  if (look === 'natural') {
    const x = Math.min(...c),
      o = x < 0.08 ? x - 6.25 * x * x : 0.04;
    c = map(c, (v) => v - o);
    const p = Math.max(...c),
      S = 0.76,
      d = 1 - S;
    if (p < S) return c;
    const n = 1 - (d * d) / (p + d - S),
      g = 1 - 1 / (0.15 * (p - n) + 1);
    return map(c, (v) => ((v * n) / p) * (1 - g) + n * g);
  }
  if (look === 'filme') {
    c = map(c, (v) => v * 0.72);
    const l = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722,
      m = Math.max(...c),
      w = 0.35 * sst(1.2, 9, m);
    const q = map(c, (v) => v * (1 - w) + m * w),
      b = curve(l);
    return [0, 1, 2].map((i) => Math.max(0, Math.min(1, curve(q[i]) * 0.58 + (l > 1e-5 ? q[i] * (b / l) : b) * 0.42))) as C;
  }
  return map(c, (v) => {
    const x = 1 - Math.exp(-v * 1.05);
    return x * 0.65 + x * x * (3 - 2 * x) * 0.35;
  });
}
/** cor HDR que, depois da curva, vira exatamente a cor pedida (linear) */
export function untone(c: C, look: Look): C {
  // no 'natural' a conta tem volta exata: a busca abaixo se perde nas cores quase pretas (o fundo saía esverdeado)
  const m = Math.min(...c);
  if (look === 'natural' && Math.max(...c) < 0.76) return map(c, (v) => v - m + (m < 0.04 ? Math.sqrt(m / 6.25) : m + 0.04));
  let x: C = [Math.max(0.004, c[0]), Math.max(0.004, c[1]), Math.max(0.004, c[2])];
  for (let i = 0; i < 160; i++) {
    const t = tone(x, look);
    x = [0, 1, 2].map((k) => Math.min(24, x[k] * Math.min(1.6, Math.max(0.6, (c[k] + 1e-4) / (t[k] + 1e-4)) ** 0.8))) as C;
  }
  return x;
}
