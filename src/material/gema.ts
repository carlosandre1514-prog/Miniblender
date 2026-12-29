/**
 * Miolo de pedra lapidada (esmeralda, rubi, vidro facetado), o mesmo para a textura assada e para o sombreador ao vivo.
 * A pedra é repartida em poliedros convexos; o olhar entra num deles e rebate nas faces por dentro, como num espelho,
 * antes de sair na direção de alguma luz. Cada face vista por dentro vira um caco claro ou escuro, igual na esmeralda lapidada.
 */
export const GEMA_LIB = /* glsl */ `
uvec3 gmPcg(uvec3 v){ v = v*1664525u + 1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v >> 16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v; }
vec3 gmSorte(vec3 c){ return vec3(gmPcg(uvec3(ivec3(floor(c)))) >> 8u) / 16777215.0; }
/* p em tamanhos de faceta, d já dobrado para dentro. D: para onde o olhar segue depois de cada rebate; L: quanto já andou */
void gmTraca(vec3 p, vec3 d, out vec3 D[3], out float L[3]){
  vec3 b=floor(p), o=p-b, c[27], c0=vec3(0.5); float m=1e9, s=0.0; int k0=13;
  for(int i=0;i<27;i++){ vec3 g=vec3(i%3,(i/3)%3,i/9)-1.0; c[i]=g+0.5+0.84*(gmSorte(b+g+0.5)-0.5); vec3 w=c[i]-o; float q=dot(w,w); if(q<m){ m=q; c0=c[i]; k0=i; } }
  for(int k=0;k<3;k++){ float t=2.5; vec3 n=d;
    for(int i=0;i<27;i++){ if(i==k0) continue; vec3 w=c[i]-c0; float v=dot(w,d); if(v<1e-4) continue; float u=dot(0.5*(c[i]+c0)-o,w)/v; if(u<t){ t=u; n=w; } }
    t=max(t,0.0); o+=d*t; s+=t; n=normalize(n); d=normalize(d-2.0*dot(d,n)*n); D[k]=d; L[k]=s; } }
/* luzes de joalheria que andam com o mundo: caixas pequenas e fortes sobre um fundo calmo, para a pedra faiscar em qualquer cena */
float gmEstudio(vec3 w){ return 0.13+0.27*smoothstep(-0.9,1.0,w.y)
  +2.4*smoothstep(0.80,0.88,dot(w,vec3(-0.497,0.746,0.443)))+1.6*smoothstep(0.88,0.94,dot(w,vec3(0.783,0.261,-0.564)))+1.1*smoothstep(0.84,0.91,dot(w,vec3(0.291,-0.388,0.874)))
  +1.4*smoothstep(0.86,0.93,dot(w,vec3(-0.690,0.099,-0.717)))+0.9*smoothstep(0.88,0.95,dot(w,vec3(0.100,-0.350,-0.931)))+1.2*smoothstep(0.90,0.95,dot(w,vec3(0.612,0.688,0.390))); }
/* quanto mais fundo a luz anda, mais escura e mais pura fica a cor */
vec3 gmTinta(vec3 cor, float L){ vec3 c=cor/max(max(cor.r,max(cor.g,cor.b)),1e-3); return c*exp(-(0.50+0.9*(1.0-c))*L)*1.65; }`;
