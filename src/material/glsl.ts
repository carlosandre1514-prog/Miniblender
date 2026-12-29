import { GEMA_LIB } from './gema.ts';

/** Biblioteca GLSL disponível para qualquer camada de material. Coordenadas em metros. */
export const LIB = /* glsl */ `
struct Surf { vec3 color; float rough; float metal; float height; vec3 emit; float alpha; float coat; };
uvec3 pcg3(uvec3 v){ v = v*1664525u + 1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v >> 16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v; }
vec3 hash3(vec3 c){ return vec3(pcg3(uvec3(ivec3(floor(c)))) >> 8u) / 16777215.0; }
float hash(float n){ return hash3(vec3(n, 17.0, 5.0)).x; }
float hash(vec2 p){ return hash3(vec3(p, 3.0)).x; }
float hash(vec3 p){ return hash3(p).x; }
vec2 hash2(vec2 p){ return hash3(vec3(p, 9.0)).xy; }
vec2 hash2(float n){ return hash3(vec3(n, 31.0, 9.0)).xy; }
float sat(float x){ return clamp(x, 0.0, 1.0); }
/* metros por texel; fine(tamanho) vale 1 quando o detalhe cabe na textura e 0 quando viraria mancha */
float TX=0.0005;
float fine(float size){ return smoothstep(2.4, 4.6, size/max(TX,1e-7)); }
float remap(float x, float a, float b){ return clamp((x-a)/(b-a), 0.0, 1.0); }
float gdot(vec3 c, vec3 f){ return dot(hash3(c)*2.0-1.0, f); }
/* linha de meia largura w (metros) a uma distância d, sem serrilhar quando é mais fina que o texel */
float line(float d, float w){ float t=max(TX*0.7, w*0.3); return smoothstep(w+t, max(0.0,w-t), abs(d))*min(1.0, 2.0*w/max(TX,1e-7)); }
/* ruído de gradiente, aprox. -1..1 */
float noise(vec3 p){ vec3 i=floor(p), f=p-i, u=f*f*f*(f*(f*6.0-15.0)+10.0); vec2 e=vec2(1,0);
  return 1.25*mix(mix(mix(gdot(i,f), gdot(i+e.xyy,f-e.xyy), u.x), mix(gdot(i+e.yxy,f-e.yxy), gdot(i+e.xxy,f-e.xxy), u.x), u.y), mix(mix(gdot(i+e.yyx,f-e.yyx), gdot(i+e.xyx,f-e.xyx), u.x), mix(gdot(i+e.yxx,f-e.yxx), gdot(i+e.xxx,f-e.xxx), u.x), u.y), u.z); }
float noise(vec2 p){ return noise(vec3(p, 0.37)); }
/* fractal -1..1 */
float fbm(vec3 p, int oct){ float a=0.5, s=0.0; for(int i=0;i<oct;i++){ s+=a*noise(p); p=p*2.03+vec3(11.7,3.1,7.9); a*=0.5; } return s*1.35; }
float fbm(vec3 p){ return fbm(p, 5); }
float fbm(vec2 p, int oct){ return fbm(vec3(p, 0.37), oct); }
/* cristas 0..1 (veios, montanhas, rachaduras) */
float ridge(vec3 p, int oct){ float a=0.5, s=0.0, w=1.0; for(int i=0;i<oct;i++){ float n=1.0-abs(noise(p)); n*=n; s+=a*n*w; w=sat(n*1.6); p=p*2.07+vec3(5.3,1.7,9.2); a*=0.5; } return s; }
vec3 warp(vec3 p, float amt, float freq){ return p + amt*vec3(noise(p*freq), noise(p*freq+vec3(19.1,7.3,2.9)), noise(p*freq+vec3(3.7,23.3,13.1))); }
/* células: x=dist. ao centro, y=2ª dist., z=dist. à borda, w=id 0..1 */
vec4 cells(vec3 p){ vec3 i=floor(p), f=p-i, mb=vec3(0), mr=vec3(0); float d=9.0, d2=9.0, id=0.0; for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec3 g=vec3(x,y,z), h=hash3(i+g), r=g+h-f; float q=dot(r,r); if(q<d){ d2=d; d=q; mb=g; mr=r; id=h.x; } else if(q<d2) d2=q; }
  float e=9.0; for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec3 g=mb+vec3(x,y,z), r=g+hash3(i+g)-f, k=r-mr; if(dot(k,k)>1e-5) e=min(e, dot(0.5*(mr+r), normalize(k))); } return vec4(sqrt(d), sqrt(d2), e, id); }
/* pontos soltos, mais barato que cells: x=dist. ao mais perto, y=id 0..1 */
vec2 dots(vec3 p){ vec3 i=floor(p), f=p-i; float d=9.0, id=0.0; for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec3 g=vec3(x,y,z), h=hash3(i+g), r=g+h-f; float q=dot(r,r); if(q<d){ d=q; id=h.x; } } return vec2(sqrt(d), id); }
vec4 cells(vec2 p){ vec2 i=floor(p), f=p-i, mb=vec2(0), mr=vec2(0); float d=9.0, d2=9.0, id=0.0; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), h=hash2(i+g), r=g+h-f; float q=dot(r,r); if(q<d){ d2=d; d=q; mb=g; mr=r; id=h.x; } else if(q<d2) d2=q; }
  float e=9.0; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=mb+vec2(x,y), r=g+hash2(i+g)-f, k=r-mr; if(dot(k,k)>1e-5) e=min(e, dot(0.5*(mr+r), normalize(k))); } return vec4(sqrt(d), sqrt(d2), e, id); }
/* riscos finos e retos, 0..1 (1 = risco) */
float scratches(vec2 p, float dens, float width){ float s=0.0; for(int k=0;k<4;k++){ float a=hash(float(k)*7.3+1.0)*6.283, c=cos(a), n=sin(a); vec2 q=mat2(c,n,-n,c)*p; q*=dens*vec2(0.18,1.0); q.x+=float(k)*3.7; vec2 i=floor(q), f=fract(q); vec2 h=hash2(i+float(k)*31.0); float l=0.25+0.7*h.x, bend=(f.x-0.5)*(h.y-0.5)*0.6; float d=abs(f.y-0.5-(h.y-0.5)*0.5-bend); s=max(s, smoothstep(width,0.0,d)*step(h.x,0.55)*smoothstep(0.5*l,0.5*l-0.1,abs(f.x-0.5))); } return s; }
/* tijolos: xy = coord. local 0..1, z = dist. à junta (unid. de tijolo), w = id */
vec4 bricks(vec2 p, vec2 size, float gap){ vec2 q=p/size; float row=floor(q.y); q.x+=0.5*mod(row,2.0); vec2 i=floor(q), f=q-i; vec2 e=min(f,1.0-f)*size; return vec4(f, min(e.x,e.y)-gap*0.5, hash(i+0.5)); }
/* hexágonos: xy = local, z = dist. à borda 0..0.5, w = id */
vec4 hexes(vec2 p){ const vec2 r=vec2(1.0,1.7320508), h=r*0.5; vec2 a=mod(p,r)-h, b=mod(p-h,r)-h, g=dot(a,a)<dot(b,b)?a:b, id=p-g; vec2 q=abs(g); return vec4(g, 0.5-max(dot(q,normalize(r)), q.x), hash(floor(id*4.0+0.5))); }
/* trama de tecido: altura -1..1; id do fio em y */
vec2 weave(vec2 p){ vec2 i=floor(p), f=fract(p)-0.5; float o=mod(i.x+i.y,2.0); vec2 g=o>0.5?f:f.yx; float h=sqrt(max(0.0,1.0-4.0*g.x*g.x))*(0.55+0.45*cos(g.y*3.14159)); return vec2(h*2.0-1.0, o); }
vec3 hsv(vec3 c){ vec3 p=abs(fract(c.xxx+vec3(0,2./3.,1./3.))*6.0-3.0); return c.z*mix(vec3(1), clamp(p-1.0,0.0,1.0), c.y); }
vec3 tint(vec3 c, float hue, float s, float v){ vec4 K=vec4(0,-1./3.,2./3.,-1); vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)), q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r)); float d=q.x-min(q.w,q.y); vec3 h=vec3(abs(q.z+(q.w-q.y)/(6.0*d+1e-10)), d/(q.x+1e-10), q.x); return hsv(vec3(h.x+hue, sat(h.y*(1.0+s)), max(0.0,h.z*(1.0+v)))); }
vec3 toLinear(vec3 c){ return mix(c/12.92, pow((max(c,0.0)+0.055)/1.055, vec3(2.4)), step(0.04045,c)); }
float luma(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }
vec3 ramp3(vec3 a, vec3 b, vec3 c, float t){ return t<0.5?mix(a,b,t*2.0):mix(b,c,t*2.0-1.0); }
vec2 rot2(vec2 p, float deg){ float a=radians(deg), c=cos(a), s=sin(a); return mat2(c,s,-s,c)*p; }
Surf mixSurf(Surf a, Surf b, float t){ return Surf(mix(a.color,b.color,t), mix(a.rough,b.rough,t), mix(a.metal,b.metal,t), mix(a.height,b.height,t), mix(a.emit,b.emit,t), mix(a.alpha,b.alpha,t), mix(a.coat,b.coat,t)); }

${GEMA_LIB}`;
/** nomes para o guia */
export const LIB_DOC = `noise(p) fbm(p[,oct]) -1..1 · ridge(p,oct) 0..1 · cells(p)->vec4(dist,dist2,borda,id) · dots(p)->vec2(dist,id) pontos soltos · warp(p,amt,freq) · scratches(vec2,dens,larg) · bricks(vec2,tam,junta)->(local.xy,dist junta,id) · hexes(vec2)->(local.xy,borda,id) · weave(vec2)->(altura,fio) · hash(x) hash2 hash3 · fine(tamanho)->0..1 apaga detalhe menor que o texel · line(dist,meia largura) 0..1 linha sem serrilhado · sat remap(x,a,b) tint(cor,hue,sat,val) hsv ramp3(a,b,c,t) rot2(p,graus) luma`;
