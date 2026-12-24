/**
 * Folhagem desenhada em cartões: ramos, agulhas, frondes, capim e flores.
 * Cada cartão usa st de 0 a 1 (x na largura, y do pé para a ponta) e recorta a transparência.
 */
export const LEAF_LIB = /* glsl */ `
/* meia largura da folha na altura y (0 pé, 1 ponta): 0 oval, 1 ponta longa, 2 recortada, 3 coração, 4 fina, 5 estrela */
float leafW(float y, float k){ if(y<=0.0||y>=1.0) return -1.0;
  if(k<0.5) return 0.31*pow(sin(3.14159*pow(y,0.78)),0.80);
  if(k<1.5) return 0.27*pow(sin(3.14159*pow(y,0.60)),0.9)*(1.0-0.22*y);
  if(k<2.5){ float e=0.34*pow(sin(3.14159*pow(y,1.12)),0.62); return e*(0.80+0.24*cos(y*24.0+0.6)); }
  if(k<3.5) return 0.44*pow(sin(3.14159*pow(y,0.50)),0.85)*(1.0-0.30*y*y);
  if(k<4.5) return 0.105*pow(sin(3.14159*pow(y,0.62)),0.8);
  return 0.30*sin(3.14159*pow(y,0.7)); }
/* folha palmada: distância até a borda pelas pontas em estrela */
float leafStar(vec2 p){ vec2 q=p-vec2(0.0,0.32); float a=atan(q.x,q.y), r=length(q), t=abs(fract(a/1.2566+0.5)-0.5)*2.0, L=mix(0.66,0.50,smoothstep(0.6,2.6,abs(a)))*(1.0-0.62*pow(t,0.75)); return min(L-r, 0.6)*(r>0.001?1.0:1.0); }
/* a: cobertura; p: posição na folha; d: distância à borda; id: sorteio; s: inclinação no cartão; sh: luz; st: galho */
struct Leaf { float a; vec2 p; float d; float id; vec2 s; float sh; float st; };
Leaf sprig(vec2 q, float kind, float size, float n, float tw, float bend, float seed){
  Leaf r=Leaf(0.0,vec2(0.0),0.0,0.0,vec2(0.0),1.0,0.0); float top=-1.0;
  for(float t=0.0;t<tw+0.5;t+=1.0){
    float h1=hash(vec2(t+3.0,seed)), side=mod(t,2.0)<0.5?-1.0:1.0, k=t<0.5?0.0:(t-0.6)/max(1.0,tw), b=t<0.5?0.0:mix(0.06,0.74,k), L=t<0.5?0.86:mix(0.50,0.22,k)*(0.85+0.3*h1), A=t<0.5?0.0:side*mix(66.0,36.0,k)+(h1-0.5)*18.0;
    vec2 p=rot2(q-vec2(bend*0.20*sin(b*2.6)*b,b*0.88),A); float bd=t<0.5?bend*0.20:-side*0.20; p.x-=t<0.5?bd*sin(p.y*2.6)*p.y:bd*p.y*p.y/max(L,0.01);
    float sw=mix(t<0.5?0.011:0.007,0.002,sat(p.y/L)); if(p.y>-0.004&&p.y<L&&abs(p.x)<sw&&top<0.0){ r.st=1.0; r.a=1.0; r.s=vec2(p.x/sw*0.8,0.0); }
    float m=t<0.5?n+2.0:n;
    for(float i=0.0;i<m+0.5;i+=1.0){ bool tip=i>m-0.5; float u=(i+(t<0.5?1.2:0.7))/(m+(t<0.5?0.8:0.3)), s2=mod(i,2.0)<0.5?-1.0:1.0; vec3 h=hash3(vec3(t*37.0+i,seed,7.0));
      float la=tip?(h.x-0.5)*20.0:s2*mix(74.0,40.0,u)+(h.x-0.5)*38.0, ll=size*mix(1.04,0.74,u)*(0.78+0.44*h.y);
      vec2 g=rot2(p-vec2(0.0,min(u,1.0)*L*0.97),la)/ll; g.x+=(h.z-0.5)*0.5*g.y*g.y; if(g.y<-0.16||g.y>1.1||abs(g.x)>0.75) continue;
      float d=kind>4.5?leafStar(g):leafW(g.y,kind)-abs(g.x), z=0.2+0.6*h.z+(tip?0.25:0.0)+0.15*u;
      if(g.y<0.03&&g.y>-0.10&&abs(g.x)<0.018&&top<0.0){ r.st=1.0; r.a=1.0; }
      if(z>top){ if(d>0.0){ top=z; r.a=1.0; r.st=0.0; r.p=g; r.d=d; r.id=fract(h.x*7.13+h.y*3.7); r.sh=1.0; float w=max(leafW(g.y,min(kind,3.0)),0.05); vec2 l=vec2((g.x>0.0?0.42:-0.42)+0.55*clamp(g.x/w,-1.0,1.0),0.9*(g.y-0.35))+(hash3(vec3(i,t,seed+2.0)).xy-0.5)*1.1; r.s=rot2(l,-(A+la)); } else if(d>-0.13) r.sh=min(r.sh,mix(0.52,1.0,smoothstep(0.0,0.13,-d))); } } }
  return r; }
`;
export interface LeafDef {
  id: string;
  l: string;
  p: Record<string, [string | number, number?, number?, string?]>;
  g: string;
  sss: string;
}
/** cor comum às folhas: variação por folha, nervuras, sombra das de cima e pontas secas */
const TONE = `s.metal=0.0; s.coat=0.0;`;
const SL = (e: string) => `gSl=(${e}).x*gTs+(${e}).y*gTt;`;
export const FOLIAGE: LeafDef[] = [
  {
    id: 'leaves',
    l: 'Ramo de folhas',
    p: {
      color: ['#4c7a2a'],
      color2: ['#7da23a', , , 'Folhas novas'],
      vein: ['#a8c26a', , , 'Nervura'],
      stem: ['#5a4632', , , 'Galho'],
      kind: [0, 0, 5, 'Forma da folha'],
      size: [0.3, 0.06, 0.6, 'Tamanho'],
      count: [5, 1, 12, 'Folhas por galho'],
      twigs: [5, 0, 9, 'Galhos'],
      dry: [0.08, 0, 1, 'Seca'],
      vary: [0.6, 0, 1, 'Variação'],
      bend: [0.4, -1, 1, 'Curva'],
    },
    g: `Leaf f=sprig(vec2(ST.x-0.5,ST.y),$kind,$size,floor($count),floor($twigs),$bend,floor(SEED)); float w=max(leafW(f.p.y,min($kind,3.0)),0.05), x=f.p.x/w, mid=smoothstep(0.11,0.02,abs(x))*(1.0-0.5*f.p.y), sd=abs(fract(f.p.y*7.0-abs(x)*1.3)-0.5)*2.0, lat=smoothstep(0.86,1.0,sd)*smoothstep(1.0,0.2,abs(x)), a=fbm(vec3(f.p*7.0,f.id*31.0),3);
  vec3 c0=mix($color,$color2,sat(f.id*f.id*$vary*1.5)); c0=tint(c0,0.035*$vary*(f.id-0.5),0.0,0.45*$vary*(hash(f.id*91.0)-0.5)); c0*=(0.86+0.22*f.p.y)*(1.0+0.10*a); c0=mix(c0,$vein,0.60*mid+0.24*lat); float dr=smoothstep(0.62,1.0,$dry*1.15+0.35*a-0.9*f.d+0.35*(fract(f.id*53.0)-0.6)); c0=mix(c0,vec3(0.32,0.17,0.05)*(0.8+0.5*a),dr*sat($dry*3.0));
  s.color=f.st>0.5?$stem*(0.8+0.5*fbm(P*60.0,3)):c0*f.sh; if(f.a<0.5) s.color=$color*0.9; s.alpha=f.a; s.rough=f.st>0.5?0.85:sat(0.52+0.14*a+0.2*dr); ${TONE} ${SL('f.s*0.55')}`,
    sss: '#a5d43c',
  },
  {
    id: 'needles',
    l: 'Ramo de agulhas',
    p: {
      color: ['#2f5230'],
      color2: ['#6d8f3f', , , 'Pontas novas'],
      stem: ['#5b4531', , , 'Galho'],
      needle: [0.085, 0.02, 0.3, 'Agulha'],
      count: [58, 12, 160, 'Quantidade'],
      twigs: [15, 0, 24, 'Galhos'],
      wide: [0.46, 0.05, 0.5, 'Largura'],
      dry: [0.05, 0, 1, 'Seca'],
      vary: [0.6, 0, 1, 'Variação'],
    },
    g: `vec2 q=vec2(ST.x-0.5,ST.y); float A=0.0, top=-1.0, tn=floor($twigs), sd=floor(SEED); vec3 cc=$color*0.9; vec2 sl=vec2(0.0); float rr=0.6;
  for(float t=0.0;t<tn+0.5;t+=1.0){ float h=hash(vec2(t+1.0,sd)), side=mod(t,2.0)<0.5?-1.0:1.0, k=(t-0.5)/max(1.0,tn), b=t<0.5?0.0:mix(0.03,0.90,k), prof=pow(sat(1.0-b),0.75)*smoothstep(-0.25,0.16,b), L=t<0.5?0.98:$wide*1.12*prof*(0.82+0.36*h)+0.02, an=t<0.5?0.0:side*(mix(62.0,40.0,k)+(h-0.5)*16.0);
    vec2 p=rot2(q-vec2(0.0,b*0.96),an); if(t>0.5) p.x+=side*0.16*p.y*p.y/max(L,0.02); float u=p.y/L; if(u<-0.03||u>1.10) continue; float x=abs(p.x), nl=$needle*(t<0.5?0.9:1.0)*mix(1.0,0.55,sat(u))*(0.8+0.4*h), sw=mix(t<0.5?0.012:0.005,0.0015,sat(u));
    float z=0.3+0.5*h+0.1*u; if(x<sw&&u<1.0&&u>0.0){ if(z+0.02>top){ top=z+0.02; A=1.0; cc=$stem*(0.7+0.5*h); rr=0.9; sl=vec2(0.0); } }
    else if(x<nl){ float s1=p.x>0.0?1.0:0.0, ky=(p.y-x*mix(0.75,1.5,sat(u)))*$count+s1*0.5+h*7.0, id=floor(ky), f=abs(fract(ky)-0.5)*2.0, hn=hash(vec3(id,t*2.0+s1,sd)), e=x/(nl*(0.68+0.32*hn)); if(e<1.0&&f<0.78*(1.0-0.75*e*e)&&z+0.1*hn>top){ top=z+0.1*hn; A=1.0; cc=mix($color,$color2,sat($vary*(0.75*smoothstep(0.45,1.0,u)+0.5*(hn-0.5)+0.25*e)))*(0.62+0.38*smoothstep(0.0,0.6,e)+0.25*(hn-0.5)); cc=mix(cc,vec3(0.30,0.18,0.07),sat($dry*2.0)*step(1.0-$dry*0.6,hash(vec3(id,t,sd+5.0)))); rr=0.55; sl=rot2(vec2((p.x>0.0?0.5:-0.5)+(hn-0.5)*0.9,(h-0.5)*0.8),-an); } } }
  s.color=cc; s.alpha=A; s.rough=rr; ${TONE} ${SL('sl')}`,
    sss: '#8fc24a',
  },
  {
    id: 'frond',
    l: 'Fronde (palmeira, samambaia)',
    p: {
      color: ['#4d7d34'],
      color2: ['#9fb24a', , , 'Ponta'],
      stem: ['#8a8a4a', , , 'Talo'],
      count: [34, 8, 90, 'Folíolos'],
      width: [0.62, 0.2, 1, 'Largura do folíolo'],
      slant: [0.9, 0, 2.5, 'Inclinação'],
      dry: [0.12, 0, 1, 'Seca'],
      vary: [0.5, 0, 1, 'Variação'],
      split: [0.35, 0, 1, 'Falhas'],
    },
    g: `vec2 q=vec2(ST.x-0.5,ST.y); float x=abs(q.x), s1=q.x>0.0?1.0:0.0, prof=0.485*pow(sat(sin(3.14159*pow(sat(q.y*0.92+0.07),0.62))),0.62), sw=mix(0.014,0.002,q.y);
  float ky=(q.y-x*$slant*mix(0.6,1.25,q.y)+0.35*x*x)*$count+s1*0.5, id=floor(ky), f=fract(ky)-0.5, h=hash(vec3(id,s1,floor(SEED))), h2=hash(vec3(id,s1+4.0,floor(SEED))), L=prof*(0.80+0.24*h), e=x/max(L,0.001); f+=(h2-0.5)*0.5*e; float w=0.5*$width*pow(sat(1.0-e),0.42)*smoothstep(-0.05,0.10,e), A=step(abs(f),w)*step(e,1.0)*step(0.04,q.y-x*$slant*0.4)*step($split*0.35*smoothstep(0.35,1.0,e),h2);
  float st=step(x,sw)*step(q.y,0.985), fold=f/max(w,0.02); vec3 c0=mix($color,$color2,sat($vary*(0.55*e*e+0.5*(h-0.35)+0.35*q.y)))*(0.84+0.30*h2); c0=mix(c0,c0*1.25,smoothstep(0.22,0.0,abs(fold))); float dr=sat($dry*2.2)*smoothstep(1.0-$dry*0.8,1.05,0.75*e+0.4*h); c0=mix(c0,vec3(0.42,0.27,0.09),dr);
  s.color=st>0.5?$stem*(0.9+0.2*h):c0; s.alpha=max(A,st); s.rough=st>0.5?0.6:0.46+0.2*dr; ${TONE} ${SL('vec2((h-0.5)*0.4,fold*0.55+(h2-0.5)*0.5)')}`,
    sss: '#b5d84a',
  },
  {
    id: 'blades',
    l: 'Tufo de capim',
    p: {
      color: ['#4a7527'],
      color2: ['#a7b757', , , 'Ponta'],
      count: [22, 3, 48, 'Folhas'],
      width: [0.022, 0.004, 0.09, 'Largura'],
      lean: [0.5, 0, 1.4, 'Abertura'],
      dry: [0.15, 0, 1, 'Seca'],
      vary: [0.6, 0, 1, 'Variação'],
      seeds: [0, 0, 1, 'Espigas'],
    },
    g: `vec2 q=vec2(ST.x-0.5,ST.y); float A=0.0, top=-1.0, sd=floor(SEED); vec3 cc=mix($color,$color2,sat(q.y))*0.9; vec2 sl=vec2(0.0);
  for(float i=0.0;i<floor($count);i+=1.0){ vec3 h=hash3(vec3(i,sd,11.0)), g=hash3(vec3(i,sd,23.0)); float H=0.42+0.57*pow(h.x,0.7), x0=(h.y-0.5)*0.5, ln=((h.y-0.5)*1.3+(h.z-0.5)*0.9)*$lean*0.55, u=q.y/H; if(u>1.0||u<0.0) continue; float cx=x0+ln*u*u, w=$width*(0.75+0.5*g.x)*(1.0-0.92*pow(u,1.7)), d=q.x-cx; if($seeds>0.0&&g.y<$seeds*0.5&&u>0.72) w=$width*0.9*(0.5+0.5*abs(sin(u*70.0)))*(1.0-smoothstep(0.92,1.0,u)*0.8);
    if(abs(d)<w&&g.z>top){ top=g.z; A=1.0; vec3 c0=mix($color*(0.45+0.55*smoothstep(0.0,0.45,u)),$color2,sat(pow(u,1.4)*0.85+$vary*(g.x-0.5)*0.7)); c0=mix(c0,vec3(0.55,0.42,0.18),step(1.0-$dry,fract(g.y*7.7))*0.85); if($seeds>0.0&&g.y<$seeds*0.5&&u>0.72) c0=mix(vec3(0.62,0.47,0.22),c0,0.25); cc=c0*(0.82+0.36*h.z); sl=vec2(d/w*0.7+(g.x-0.5)*0.6,(h.z-0.5)*0.4); } }
  s.color=cc; s.alpha=A; s.rough=0.55; ${TONE} ${SL('sl')}`,
    sss: '#b9d94a',
  },
  {
    id: 'flowers',
    l: 'Flores do campo',
    p: {
      color: ['#4a7527', , , 'Folhagem'],
      petal: ['#f2c12e', , , 'Pétala'],
      petal2: ['#ffffff', , , 'Pétala 2'],
      core: ['#8a4a12', , , 'Miolo'],
      count: [7, 1, 18, 'Flores'],
      size: [0.085, 0.02, 0.3, 'Tamanho'],
      petals: [6, 3, 14, 'Pétalas'],
      mix: [0, 0, 1, 'Mistura'],
    },
    g: `vec2 q=vec2(ST.x-0.5,ST.y); float A=0.0, top=-1.0, sd=floor(SEED); vec3 cc=$color; vec2 sl=vec2(0.0);
  for(float i=0.0;i<22.0;i+=1.0){ vec3 h=hash3(vec3(i,sd,5.0)); float H=0.25+0.33*h.x, u=q.y/H; if(u>1.0||u<0.0) continue; float cx=(h.y-0.5)*0.75+(h.z-0.5)*0.45*u*u, w=0.016*(1.0-0.9*u*u); if(abs(q.x-cx)<w&&h.z*0.4>top){ top=h.z*0.4; A=1.0; cc=$color*(0.5+0.6*u)*(0.8+0.4*h.x); sl=vec2((q.x-cx)/w*0.7,0.0); } }
  for(float i=0.0;i<floor($count);i+=1.0){ vec3 h=hash3(vec3(i,sd,41.0)), g=hash3(vec3(i,sd,43.0)); float H=0.50+0.42*h.x, x1=(((i+0.5)/floor($count))-0.5)*0.80+(h.y-0.5)*0.12, x0=x1*0.45, u=q.y/H, cx=mix(x0,x1,u*u); if(u>0.0&&u<1.0&&abs(q.x-cx)<0.006&&0.45>top){ top=0.45; A=1.0; cc=$color*0.9; }
    vec2 p=q-vec2(x1,H); float sz=$size*(0.75+0.5*g.x); p.y/=mix(0.62,1.0,g.y); float r=length(p)/sz, a=atan(p.x,p.y)+g.z*6.283, k=0.62+0.38*pow(abs(cos(a*floor($petals)*0.5)),0.7); if(r<k&&0.5+0.4*h.z>top){ top=0.5+0.4*h.z; A=1.0; vec3 pc=mix($petal,$petal2,step(1.0-$mix,g.x)); cc=r<0.27?$core*(0.8+0.5*fbm(vec3(p*90.0/sz*0.1,1.0),3)):pc*(0.70+0.34*r+0.12*cos(a*floor($petals)*3.0)); sl=normalize(p+1e-5)*(r<0.27?0.9*r/0.27:0.35); } }
  s.color=cc; s.alpha=A; s.rough=0.6; ${TONE} ${SL('sl')}`,
    sss: '#ffe08a',
  },
];
