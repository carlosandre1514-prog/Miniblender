/** Sombreadores dos efeitos: volumes de fogo e fumaça, faíscas, anéis, cristais, e o brilho desenhado na pele das peças. */

import { FXL } from '../render/surface.ts';

const LIGHTS = /* glsl */ `uniform int uFxN; uniform vec4 uFxP[ ${FXL} ]; uniform vec3 uFxC[ ${FXL} ];`;

/* ---------- partículas ---------- */
export const SPRITE_VERT = /* glsl */ `
attribute vec4 a0; attribute vec4 a1; attribute vec4 a2; attribute vec4 a3; attribute vec4 a4;
uniform float uPx; uniform float uJit; uniform float uFloor;
${LIGHTS}
flat varying vec4 f0; flat varying vec4 f1; flat varying vec4 f2; flat varying vec4 f3; flat varying vec4 f4; flat varying vec3 fN;
varying vec3 vW; varying vec2 vQ; varying vec3 vL;
float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
void main(){
  float kind=a4.x; bool planar=kind>99.5; if(planar) kind-=100.0;
  vec3 c=a0.xyz, back=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]), toCam=isOrthographic?back:normalize(cameraPosition-c);
  float r=a0.w, dist=isOrthographic?1.0:distance(cameraPosition,c), hl=length(a1.xyz), k=1.0, rmin=uPx*dist*0.75;
  bool ax=!planar&&hl>1e-7, vol=kind>2.5&&kind<6.5||kind>17.5;
  // mais fina do que um pixel ela tremeria: engorda e perde brilho na mesma medida
  if(r<rmin){ float q=r/rmin; k=ax?q:q*q; r=rmin; }
  vec3 u,v; float hu=r, hv=r;
  if(planar){ vec3 n=a1.xyz/max(hl,1e-9); vec3 x=normalize(abs(n.y)<0.95?cross(vec3(0,1,0),n):vec3(1,0,0)), y=cross(n,x); float s=sin(a1.w), w=cos(a1.w); u=x*w+y*s; v=y*w-x*s; fN=n; }
  else if(ax){ vec3 d=a1.xyz/hl; u=d-toCam*dot(d,toCam); float s=length(u); u=s>1e-3?u/s:normalize(cross(toCam,vec3(0.3,1.0,0.2))); v=cross(toCam,u); hu=vol?sqrt(hl*hl*s*s+r*r*(1.0-s*s)):kind<1.5||kind>11.5?hl*s+r:max(hl*s,r); fN=toCam; }
  else { vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]), x=normalize(cross(up,toCam)), y=cross(toCam,x); float s=sin(a1.w), w=cos(a1.w); u=x*w+y*s; v=y*w-x*s; fN=toCam; }
  float m=vol?1.1:1.0;
  vec3 P=c+(u*position.x*hu+v*position.y*hv)*m;
  vQ=position.xy*m; vW=P;
  f0=vec4(c,r); f1=ax?vec4(a1.xyz/hl,hl):vec4(u,r); if(planar) f1=vec4(u,r);
  f2=vec4(a2.rgb*(kind>4.5&&kind<6.5||kind==10.0||kind==11.0||kind==14.0||kind==16.0||kind==17.0?1.0:k),a2.a*k); f3=vec4(a3.rgb*k,a3.a); f4=vec4(kind,a4.yzw);
  // luzes dos próprios efeitos, sentidas pela fumaça
  vL=vec3(0.0); for(int i=0;i<uFxN;i++){ vec3 q=uFxP[i].xyz-P; vL+=uFxC[i]/(dot(q,q)+r*r*0.6+uFxP[i].w); }
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.0);
  // a folha fica um pouco à frente do centro; no acúmulo ela passeia pela espessura e o corte contra as peças some
  float jt=fract(uJit+a4.y*7.31); bool glare=(kind<0.5||kind==2.0||kind==8.0)&&a3.a>0.5&&!planar;
  float sh=planar?r*0.02+0.0004*dist:glare?r*(uJit<0.0?1.6:0.3+2.6*jt):(uJit<0.0?0.35:(2.0*jt-1.0)*0.85)*(vol?r:r*0.4); sh=min(sh,dist*0.7);
  vec4 z=projectionMatrix*viewMatrix*vec4(P+toCam*sh,1.0); gl_Position.z=z.z/z.w*gl_Position.w;
}`;

export const SPRITE_FRAG = /* glsl */ `
precision highp sampler3D;
uniform sampler3D uN3; uniform float uJit; uniform vec3 uKeyD; uniform vec3 uKeyC; uniform vec3 uSH[9]; uniform float uFloor;
flat varying vec4 f0; flat varying vec4 f1; flat varying vec4 f2; flat varying vec4 f3; flat varying vec4 f4; flat varying vec3 fN;
varying vec3 vW; varying vec2 vQ; varying vec3 vL;
float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec3 h3(float x){ return fract(sin(vec3(x*127.1,x*269.5+1.7,x*419.2+5.3))*43758.5453); }
float sat(float x){ return clamp(x,0.0,1.0); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715)))); }
vec3 shIrr(vec3 n){ return max(vec3(0), uSH[0]*0.886227+2.0*0.511664*(uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x)+2.0*0.429043*(uSH[4]*n.x*n.y+uSH[5]*n.y*n.z+uSH[7]*n.x*n.z)+uSH[6]*(0.743125*n.z*n.z-0.247708)+uSH[8]*0.429043*(n.x*n.x-n.y*n.y)); }
vec3 lamb(vec3 n){ return (shIrr(n)+uKeyC*max(dot(n,uKeyD),0.0)+vL)*0.3183; }
/* densidade de um sopro: esfera roída por ruído em duas escalas, que se desfaz em fiapos com a idade */
float puff(vec3 q, vec3 off, float det, float age, float fr, out float fine){
  float w=1.0-length(q); fine=0.5; if(w<=0.0) return 0.0;
  vec3 p=q*0.25*fr+off+vec3(0.0,-age*0.11,age*0.07);
  vec4 n=texture(uN3,p), m=texture(uN3,p*2.9+(n.a-0.5)*0.4+0.31);
  float b=n.g*0.5+n.r*0.16+m.g*0.34; fine=n.r*0.55+m.r*0.45;
  return sat((w*1.8-(1.0-mix(0.62,b,0.35+0.65*det))*mix(0.55,1.75,det)-age*0.32*det)*2.0)*smoothstep(0.0,0.2,w);
}
/* a mesma nuvem com uma leitura só, para saber quanta luz chega ali */
float shade(vec3 q, vec3 off, float det, float age, float fr){ float w=1.0-length(q); if(w<=0.0) return 0.0; vec4 n=texture(uN3,q*0.25*fr+off+vec3(0.0,-age*0.11,age*0.07)); return sat((w*1.8-(1.0-mix(0.62,n.g*0.8+n.r*0.2,0.35+0.65*det))*mix(0.55,1.75,det)-age*0.32*det)*2.0); }
/* língua de fogo: x de −1 (base) a 1 (ponta) */
float tongue(vec3 q, vec3 off, float det, float age){
  float s=q.x*0.5+0.5; if(s<=0.0||s>=1.0) return 0.0;
  vec3 nq=vec3(q.x*0.30-age*0.9,q.y*0.24,q.z*0.24)+off;
  vec4 n=texture(uN3,nq), m=texture(uN3,nq*vec3(2.1,2.9,2.9)+(n.a-0.5)*0.3+0.37);
  float rho=length(q.yz+vec2(n.a-0.5,m.a-0.5)*vec2(0.9,0.7)*s*det);
  float w=pow(s,0.45)*pow(1.0-s,0.62)*1.34*(0.8+0.7*(n.r-0.5)*det+0.5*(m.g-0.5)*det);
  return sat((w-rho)*(2.7-1.1*s))*sat(1.4-s*0.5-det*(1.0-m.g)*(0.35+s)*1.15);
}
/* cor pelo calor: fiapo escuro na cor da borda, miolo na cor quente */
vec3 heat(float h, vec3 A, vec3 B){ float h2=h*h; return A*(h2*0.75+h*0.04)+B*h2*h2*0.95; }
vec4 volume(int k){
  vec3 X=f1.xyz, Y=normalize(abs(X.y)<0.9?cross(X,vec3(0,1,0)):cross(X,vec3(1,0,0))), Z=cross(X,Y);
  float sd=f4.y, age=f4.z, det=f4.w, ca=cos(sd*6.2832), sa=sin(sd*6.2832); vec3 y2=Y*ca+Z*sa; Z=Z*ca-Y*sa; Y=y2;
  float hl=f1.w, r=f0.w;
  vec3 rd=isOrthographic?-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]):normalize(vW-cameraPosition), ro=(isOrthographic?vW-rd*r*4.0:cameraPosition)-f0.xyz;
  vec3 o=vec3(dot(ro,X)/hl,dot(ro,Y)/r,dot(ro,Z)/r), d=vec3(dot(rd,X)/hl,dot(rd,Y)/r,dot(rd,Z)/r), L=normalize(vec3(dot(uKeyD,X),dot(uKeyD,Y),dot(uKeyD,Z)));
  float a=dot(d,d), b=dot(o,d), c=dot(o,o)-1.0, h=b*b-a*c; if(h<=0.0) discard; h=sqrt(h);
  float t0=max((-b-h)/a,0.0), t1=(-b+h)/a; if(t1<=t0) discard;
  // a opacidade entra como densidade: nuvem rala afina para a borda em vez de virar um disco
  float K=-log(1.0-min(f2.a,0.985))*0.62;
  const int N=5; float dt=(t1-t0)/float(N), ds=dt*sqrt(a), j=uJit<0.0?0.5+(fract(ign(gl_FragCoord.xy)-uJit)-0.5)*0.8:fract(ign(gl_FragCoord.xy)+uJit), T=1.0; vec3 acc=vec3(0), off=h3(sd*91.7)*3.0;
  float fr=k==6?1.7:k==4?1.1:1.0;
  for(int i=0;i<N;i++){
    vec3 q=o+d*(t0+(float(i)+j)*dt); float e, g; vec3 s=vec3(0);
    if(k==3){ e=tongue(q,off,det,age); g=e*ds*K*1.3; float x=q.x*0.5+0.5; s=heat(sat(e*1.35-x*0.35-age*0.22+0.12),f2.rgb,f3.rgb); }
    else if(k==18){ float R=length(q); vec4 n=texture(uN3,q*0.34+off+vec3(age*0.35,age*0.2,0)), m=texture(uN3,q*0.8+off.yzx-vec3(0,age*0.5,0)); float v=1.0-abs(n.r*2.0-1.0); v=pow(sat(v*1.05*(0.7+0.6*m.g)),mix(2.0,7.0,det)); float w=sat(1.0-R); e=w*w*2.2+v*smoothstep(0.0,0.35,w)*1.3+smoothstep(0.35,0.0,abs(R-0.9)*4.0)*0.25; g=e*ds*K*0.55; s=mix(f2.rgb,f3.rgb,sat(w*1.5*w+v*0.6))*e; }
    else { float fine; e=puff(q,off,det,age,fr,fine); g=e*ds*K*(k==4?1.5:1.0); vec3 n=normalize(X*q.x+Y*q.y+Z*q.z+1e-4);
      // no fogo o calor varia por dentro: onde esfria sobra fuligem escura, que tapa em vez de brilhar
      if(k==4){ float hot=sat(0.40+e*0.62+(fine-0.5)*2.1*det-age*1.05-length(q)*0.22); s=heat(hot,f2.rgb,f3.rgb)+(1.0-hot)*0.055*lamb(n); }
      else { float up=exp(-shade(q+L*0.45,off,det,age,fr)*(0.7+K*0.9)), sh=up*(0.6+0.4*dot(normalize(q+1e-4),L)); vec3 lit=(shIrr(n)*(0.5+0.5*exp(-e*K*0.7))+uKeyC*sh*0.8+vL*0.9)*0.3183; float z=1.0-age; z*=z; z*=z; s=f2.rgb*lit+f3.rgb*e*z*z; } }
    float tr=exp(-g); acc+=T*(1.0-tr)*s; T*=tr;
  }
  return vec4(acc,1.0-T);
}
float poly(vec2 p, float n, float rot, float sd, float vary){ float a=atan(p.y,p.x)+rot, seg=6.2831853/n, i=floor(a/seg), R=1e3; for(int k=-1;k<=1;k++){ float c=(i+float(k)+0.5)*seg-rot; float rr=1.0-vary*h1(sd*17.0+mod(i+float(k)+n*4.0,n)*3.7); R=min(R,rr-dot(p,vec2(cos(c),sin(c)))); } return R; }
void main(){
  int k=int(f4.x+0.5); vec2 p=vQ; float r=length(p), sd=f4.y, age=f4.z, det=f4.w; vec3 A=f2.rgb, B=f3.rgb, em=vec3(0); float cov=0.0; bool vol=k>=3&&k<=6||k==18;
  if(vol){ vec4 v=volume(k); em=v.rgb; cov=v.a; }
  else if(k==0){ if(r>1.0) discard; float g=exp(-r*r*4.6)-0.01005, c=exp(-r*r*26.0); em=A*g*0.55+B*c; cov=sat(g*1.05); }
  else if(k==1){ // faísca: cabeça em +x, cauda que afina
    float L=f1.w/f0.w+1.0, x=p.x*L, over=max(abs(x)-(L-1.0),0.0), t=sat((p.x+1.0)*0.5), w=mix(0.25,1.0,t*t); float v=length(vec2(over,p.y))/w; if(v>1.0) discard; float g=pow(1.0-v*v,2.0), c=exp(-v*v*7.0); float f=mix(0.02,1.0,t*t); em=(A*g*0.8+B*c)*f; cov=g*f; }
  else if(k==2){ // clarão: miolo e pétalas soltas, cada uma com seu rumo, largura e comprimento
    float a=atan(p.y,p.x), nz=texture(uN3,vec3(p*0.55,sd*7.0)).g, nw=texture(uN3,vec3(p*0.9,sd*3.0+0.5)).r-0.5, n=5.0+floor(sd*3.99), pet=0.0;
    for(int i=0;i<8;i++){ float q=float(i); if(q>=n) break; vec2 h=vec2(h1(sd*17.0+q*3.1),h1(sd*29.0+q*5.3)); float b=(q+0.75*(h.x-0.5))/n*6.2832+sd*40.0, len=(0.38+0.62*h.y*h.y)*(0.8+0.4*nz), x=cos(a-b)*r/len, y=(sin(a-b)*r+nw*0.10*r)/len; if(x<=0.0||x>=1.0) continue; float w=mix(0.30,0.11,det)*pow(x+0.02,0.35)*(1.0-x); pet=max(pet,sat(1.0-abs(y)/max(w,1e-4))*(1.0-x)*(1.0-0.35*x)); }
    float core=exp(-r*r*64.0), halo=exp(-r*r*9.0)*smoothstep(1.0,0.55,r); em=heat(sat(pet*1.25+core*0.9+halo*0.18),A,B)+B*core*0.7+A*halo*0.04; em*=smoothstep(1.0,0.86,r); cov=sat(pet+core); }
  else if(k==7){ // anel ou onda de choque
    float a=atan(p.y,p.x), nz=texture(uN3,vec3(cos(a),sin(a),sd*5.0)*0.32+age*0.05).r-0.5, R=0.86+nz*0.16*det, w=mix(0.03,0.13,det)*(0.7+0.9*(nz+0.5)*det); float x=(r-R)/w, g=x>0.0?exp(-x*x*3.0):exp(-abs(x)*0.75); if(r>1.0) discard; g*=smoothstep(1.0,0.96,r); em=mix(A,B,g*g)*g; cov=g; }
  else if(k==8){ // brilho em cruz
    vec2 q=abs(p); float c=exp(-r*r*34.0), x=exp(-q.y*mix(34.0,60.0,det))*exp(-q.x*4.2)+exp(-q.x*mix(34.0,60.0,det))*exp(-q.y*4.2); vec2 e=abs(vec2(p.x+p.y,p.x-p.y))*0.7071; float y=(exp(-e.y*70.0)*exp(-e.x*9.0)+exp(-e.x*70.0)*exp(-e.y*9.0))*0.45; float f=smoothstep(1.0,0.55,r); em=(A*(x*0.75+y+exp(-r*r*9.0)*0.18)+B*(c+x*x*0.6))*f; cov=sat(x+c)*f; }
  else if(k==9){ // lasca de cristal: losango facetado
    float L=f1.w/f0.w, w=0.42+0.35*h1(sd*3.1), tip=0.15+0.5*h1(sd*5.7), s=p.x, lim=s>tip?(1.0-s)/(1.0-tip):(1.0+s)/(1.0+tip); float y=p.y/max(w*2.2*sat(lim)+1e-4,1e-4); if(abs(y)>1.0||lim<=0.0) discard; float f=floor((y+1.0)*1.5+0.001), side=s>tip?1.0:0.0, b=h1(sd*31.0+f*7.0+side*3.0), ed=max(smoothstep(0.86,1.0,abs(y)),max(smoothstep(0.05,0.0,abs(fract((y+1.0)*1.5)-0.5)*-1.0+0.5)*0.55,smoothstep(0.05,0.0,abs(s-tip))*0.5)); em=mix(A*(0.25+0.85*b),B,sat(ed+b*b*0.35)); cov=1.0; }
  else if(k==10){ if(abs(p.y)>1.0||abs(p.x)>1.0) discard; float t=p.x*0.5+0.5, w=sqrt(max(0.0,1.0-p.x*p.x))*mix(0.55,1.0,t); float y=p.y/max(w,1e-3); if(abs(y)>1.0) discard; float z=sqrt(1.0-y*y); vec3 v=normalize(cross(fN,f1.xyz)), n=normalize(v*y+fN*z+f1.xyz*p.x*0.5), V=fN; float fre=0.04+0.96*pow(1.0-sat(dot(n,V)),5.0); vec3 Rf=reflect(-V,n); em=A*lamb(n)*1.1+shIrr(Rf)*0.3183*fre+uKeyC*pow(sat(dot(Rf,uKeyD)),60.0)*1.2+vL*0.25*fre; cov=1.0; em+=B*0.6; }
  else if(k==11){ // caco opaco
    float d=poly(p,5.0+floor(sd*3.0),sd*6.2832,sd,0.5+0.3*det); if(d<0.0) discard; vec3 v=cross(fN,f1.xyz); float s=step(dot(p,vec2(cos(sd*50.0),sin(sd*50.0))),0.08); vec3 n=normalize(fN*0.75+(f1.xyz*(h1(sd*3.0+s)-0.5)+v*(h1(sd*5.0+s)-0.5))*1.9); em=A*(0.75+0.4*h1(sd*7.0+s))*lamb(n)+B; cov=1.0; }
  else if(k==12){ // trecho de raio, com as pontas que se somam às do vizinho
    float L=f1.w/f0.w+1.0, x=abs(p.x)*L-(L-1.0), y=abs(p.y); float cap=smoothstep(1.0,-1.0,x/max(0.25,min(1.0,f1.w/f0.w))); float v=y*5.0; float core=exp(-v*v*1.7), glow=exp(-y*5.2)*(1.0-y)*(1.0-y)*0.16; em=(B*core+A*(glow+core*0.35))*cap; cov=core*cap; }
  else if(k==13){ // círculo mágico
    float a=atan(p.y,p.x)/6.2831853+0.5, l=0.0, fw=max(fwidth(r),0.002); if(r>1.0) discard;
    #define RING(R,W) (1.0-smoothstep(W,W+fw*1.5,abs(r-(R))))
    l+=RING(0.95,0.008)+RING(0.80,0.006)+RING(0.52,0.006)*0.8;
    float n=24.0, id=floor(a*n), fa=fract(a*n)-0.5; vec2 g=vec2(fa*6.2832*0.87/n,r-0.875)*vec2(1.0,1.0)/0.055; float hh=h1(id*3.7+floor(sd*99.0)); float gl=0.0; vec2 ag=abs(g); gl=max(gl,step(ag.x,0.10)*step(ag.y,0.8)*step(0.25,hh)); gl=max(gl,step(abs(g.y-(hh*2.0-1.0)*0.5),0.10)*step(ag.x,0.6)); gl=max(gl,step(abs(abs(g.x+g.y*(hh-0.5)*2.0)-0.45),0.09)*step(ag.y,0.75)*step(hh,0.6)); l+=gl*0.8;
    float m=3.0+floor(sd*3.0); for(int i=0;i<2;i++){ float ro=float(i)*3.14159/m; float seg=6.2831853/m, aa=mod(a*6.2831853+ro,seg)-seg*0.5; l+=(1.0-smoothstep(0.006,0.006+fw*1.5,abs(r*cos(aa)-0.80*cos(seg*0.5)))); }
    float gw=exp(-abs(r-0.8)*9.0)*0.16+exp(-r*r*5.0)*0.10; l=min(l,1.4); em=A*(gw+l*0.35)+B*l*0.8; cov=sat(l); }
  else if(k==14){ // furo de bala
    float a=atan(p.y,p.x), nz=texture(uN3,vec3(cos(a)*0.7,sin(a)*0.7,sd*9.0)).r, n2=texture(uN3,vec3(p*0.9,sd*3.0)).g; float hole=0.17+0.07*(nz-0.5), rim=0.36+0.35*(nz-0.5)*(0.4+det); float ray=0.0; for(int i=0;i<7;i++){ float b=(float(i)+h1(sd*9.0+float(i)))*0.8976, da=abs(mod(a-b+3.14159,6.28318)-3.14159), len=0.45+0.5*h1(sd*4.0+float(i)*2.0); ray=max(ray,smoothstep(0.045/max(r,0.1),0.0,da+0.01*(n2-0.5))*smoothstep(len,hole,r)*det); }
    float in0=smoothstep(hole+0.02,hole-0.02,r), in1=smoothstep(rim+0.05,rim-0.05,r); vec3 n=normalize(fN+(f1.xyz*p.x+cross(fN,f1.xyz)*p.y)*-1.6*in1*(1.0-in0)); vec3 base=A*(0.7+0.6*n2); em=mix(base*lamb(n),vec3(0.004),in0); cov=max(max(in0,in1*0.9),ray*0.75); em=mix(A*0.12*lamb(fN),em,max(in0,in1)); em*=cov; em+=B*in0*0.8; gl_FragColor=vec4(em*f2.a,cov*f2.a); return; }
  else if(k==15){ if(r>1.0) discard; float z=sqrt(1.0-r*r), f=pow(1.0-z,2.2); vec3 ir=0.5+0.5*cos(6.2832*(vec3(0.0,0.33,0.67)+z*1.4+sd+texture(uN3,vec3(p*0.2,sd+age*0.2)).r*1.2)); vec2 hp=p-vec2(-0.42,0.46); float hl=exp(-dot(hp,hp)*110.0); em=mix(A,A*ir*1.7,0.75)*f*1.05+B*(hl+smoothstep(0.90,0.985,r)*smoothstep(1.0,0.985,r)*0.35); cov=f*0.6; }
  else if(k==16){ if(r>1.0) discard; float a=smoothstep(1.0,0.15,r); em=A*lamb(normalize(fN+vec3(0,0.6,0)))*1.05*a+B*a; cov=a; em*=f2.a; gl_FragColor=vec4(em*mix(1.0,1.0,f3.a),cov*f2.a*(1.0-f3.a)); return; }
  else if(k==17){ // folha com nervura
    float x=p.x, w=0.46*pow(max(0.0,1.0-x*x),0.75)*(1.0+0.35*x); if(abs(p.y)>w) discard; float rib=smoothstep(0.035,0.0,abs(p.y))*0.35+smoothstep(0.05,0.0,abs(fract((abs(p.y)*0.9-x)*3.2)-0.5)*0.5)*0.0; vec3 n=gl_FrontFacing?fN:-fN; n=normalize(n+cross(n,f1.xyz)*p.y*0.8); em=A*(1.0+rib)*(0.82+0.36*texture(uN3,vec3(p*0.4,sd)).r)*(lamb(n)+lamb(-n)*0.35)+B; cov=1.0; }
  // opacidade e quanto tapa
  float op=vol?1.0:f2.a; if(uFloor>-1e5) op*=smoothstep(0.0,max(f0.w*0.35,1e-5),vW.y-uFloor+f0.w*0.12);
  if(k==9||k==10||k==11||k==17) em*=cov;
  em*=op; cov*=op*(1.0-f3.a);
  if(max(max(em.r,em.g),max(em.b,cov))<1e-4) discard;
  gl_FragColor=vec4(em,cov);
}`;

/* ---------- ruído 3D em repetição ---------- */
/** uma fatia por vez: R = nuvem, G = bolotas, B = rachaduras (distância até a borda da célula), A = outra nuvem */
export const NOISE_FRAG = /* glsl */ `
precision highp float; in vec2 vUv; out vec4 o; uniform float uZ;
vec3 hh(vec3 p, float n){ p=mod(p,n); uvec3 v=uvec3(ivec3(p))+uvec3(71u,137u,29u); v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return vec3(v>>8u)/16777216.0; }
float per(vec3 x, float n){ x*=n; vec3 i=floor(x), f=x-i, u=f*f*f*(f*(f*6.0-15.0)+10.0); float r[8]; int k=0; for(int c=0;c<2;c++)for(int b=0;b<2;b++)for(int a=0;a<2;a++){ vec3 g=vec3(a,b,c); r[k++]=dot(normalize(hh(i+g,n)*2.0-1.0+1e-4),f-g); } return mix(mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y),mix(mix(r[4],r[5],u.x),mix(r[6],r[7],u.x),u.y),u.z); }
float wor(vec3 x, float n, out float edge){ x*=n; vec3 i=floor(x), f=x-i, mr=vec3(0), mg=vec3(0); float d=9.0; for(int c=-1;c<=1;c++)for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){ vec3 g=vec3(a,b,c), r=g+hh(i+g+11.0,n)-f; float q=dot(r,r); if(q<d){ d=q; mr=r; mg=g; } } edge=9.0; for(int c=-2;c<=2;c++)for(int b=-2;b<=2;b++)for(int a=-2;a<=2;a++){ vec3 g=mg+vec3(a,b,c), r=g+hh(i+g+11.0,n)-f, v=r-mr; if(dot(v,v)>1e-5) edge=min(edge,dot(0.5*(mr+r),normalize(v))); } return sqrt(d); }
void main(){ vec3 p=vec3(vUv,uZ); float e,z; float a=per(p,4.0)+0.5*per(p+0.31,8.0)+0.25*per(p+0.73,16.0)+0.125*per(p+0.17,32.0), b=per(p+0.5,3.0)+0.5*per(p+0.2,7.0)+0.25*per(p+0.9,14.0);
  float w=(1.0-wor(p,4.0,z))*0.6+(1.0-wor(p+0.37,8.0,z))*0.27+(1.0-wor(p+0.61,16.0,z))*0.13; wor(p,5.0,e);
  o=vec4(a*0.72+0.5, clamp((w-0.1)*1.35,0.0,1.0), clamp(e*2.2,0.0,1.0), b*0.78+0.5); }`;

/* ---------- brilho na pele ---------- */
export const SKIN_VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
uniform mat4 uRest; varying vec3 vR; varying vec3 vM; varying vec3 vN; varying vec3 vV; varying vec3 vE; varying vec2 vU;
void main(){
  vU=uv;
  vec4 rp=vec4(position,1.0); vec3 rn=normal;
  #ifdef USE_INSTANCING
  rp=instanceMatrix*rp; rn=mat3(instanceMatrix)*rn;
  #endif
  vR=(uRest*rp).xyz; vM=mat3(uRest)*rn;
  /* de onde se olha, no mesmo espaço do desenho: é o que dá fundo à energia de dentro */
  vE=(uRest*(isPerspectiveMatrix(projectionMatrix)?inverse(modelViewMatrix)*vec4(0,0,0,1):rp+vec4((inverse(modelViewMatrix)*vec4(0,0,1,0)).xyz,0.0))).xyz-vR;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 mv=vec4(transformed,1.0); vec3 on=objectNormal;
  #ifdef USE_INSTANCING
  mv=instanceMatrix*mv; on=mat3(instanceMatrix)*on;
  #endif
  mv=modelViewMatrix*mv; vV=-mv.xyz; vN=normalMatrix*on; gl_Position=projectionMatrix*mv;
}`;
export const SKIN_FRAG = /* glsl */ `
precision highp sampler3D;
uniform sampler3D uN3; uniform sampler2D tMap; uniform sampler2D tOrm; uniform sampler2D tEmi; uniform sampler2D tNor; uniform bvec4 uHas;
uniform int uPat; uniform int uOnde; uniform vec3 uCor; uniform vec3 uCor2; uniform vec3 uAlvo; uniform float uK; uniform float uAnda; uniform float uFase; uniform float uEsc; uniform float uLarg; uniform float uFundo; uniform float uBorda; uniform float uFunda; uniform float uJit; uniform vec3 uDir; uniform float uSeed;
varying vec3 vR; varying vec3 vM; varying vec3 vN; varying vec3 vV; varying vec3 vE; varying vec2 vU;
float sat(float x){ return clamp(x,0.0,1.0); }
vec3 h33(vec3 p){ p=fract(p*vec3(0.1031,0.1030,0.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
vec3 hue(float h){ return sat(1.0)*clamp(abs(mod(h*6.0+vec3(0,4,2),6.0)-3.0)-1.0,0.0,1.0); }
void main(){
  vec3 N=normalize(vN), V=normalize(vV); if(dot(N,V)<0.0) N=-N; float fre=1.0-sat(dot(N,V));
  float m=1.0;
  if(uOnde==1) m=uHas.z?smoothstep(0.004,0.05,max(max(texture2D(tEmi,vU).r,texture2D(tEmi,vU).g),texture2D(tEmi,vU).b)):0.0;
  else if(uOnde==2) m=uHas.y?smoothstep(0.35,0.95,1.0-texture2D(tOrm,vU).r*(uHas.w?texture2D(tNor,vU).z:1.0)):0.3;
  else if(uOnde==3) m=uHas.y?smoothstep(0.4,0.9,texture2D(tOrm,vU).b):0.0;
  else if(uOnde==4){ vec3 c=uHas.x?texture2D(tMap,vU).rgb:vec3(0.5); float cs=length(c); vec3 a=c/max(cs,1e-4), b=uAlvo/max(length(uAlvo),1e-4); m=smoothstep(0.42,0.16,length(a-b))*smoothstep(0.004,0.03,cs); }
  if(m<0.004) discard;
  vec3 P=vR/uEsc, D=normalize(uDir); float s=dot(vR,D)/uEsc, lw=mix(0.02,0.5,uLarg), I=1.0, hot=0.5; vec3 A=uCor, B=uCor2; vec3 so=h33(vec3(uSeed,1.7,3.1))*5.0;
  vec4 n1=texture(uN3,P*0.17+so);
  if(uPat==0){ I=0.75+0.5*(n1.r-0.5); hot=I*I; }
  else if(uPat==1){ float w=s*0.5+(n1.r-0.5)*2.2-uAnda; float b=0.5+0.5*cos(w*6.2831853); vec4 n2=texture(uN3,P*0.45+so.yzx); float f=1.0-abs(n2.r*2.0-1.0); I=pow(b,mix(9.0,1.4,uLarg))*(0.45+0.75*pow(f,3.0)); hot=pow(b,6.0)*f; }
  else if(uPat==2){ vec3 q=P*0.2+so+(n1.rag-0.5)*0.055; float e=texture(uN3,q).b, e2=texture(uN3,q*2.3+0.4).b; float l=1.0-smoothstep(lw*0.25,lw*1.1,e), l2=(1.0-smoothstep(lw*0.2,lw*0.9,e2))*0.4*smoothstep(0.5,0.2,e); float go=0.5+0.5*cos((s*0.35+(n1.a-0.5)*1.6-uAnda)*6.2831853); I=max(l,l2)*(0.35+0.85*go*go); hot=l*go; I+=0.22*(1.0-smoothstep(0.0,0.6,e))*go; }
  else if(uPat==3){ float x=fract(s-uAnda+0.5)-0.5; float w=mix(0.03,0.4,uLarg); I=exp(-x*x/(w*w)*2.0); hot=I*I; }
  else if(uPat==4){ I=pow(fre,mix(6.0,1.3,uLarg)); hot=pow(fre,7.0); }
  else if(uPat==5){ float jump=floor(uAnda*6.0); vec3 q=P*0.23+h33(vec3(jump,uSeed,2.0)); vec3 w=(texture(uN3,q*2.2).rag-0.5)*0.12; float n=texture(uN3,q+w).r, k=texture(uN3,q*1.7+w+0.4).a; float l=smoothstep(lw*0.10+0.004,0.0,abs(n-0.5)), l2=smoothstep(lw*0.06+0.003,0.0,abs(k-0.52))*0.6; float gate=smoothstep(0.45,0.7,texture(uN3,P*0.07+h33(vec3(jump*1.7,uSeed,5.0))).a); I=(l+l2)*(0.25+1.1*gate); hot=l*gate; }
  else if(uPat==6){ vec3 c=hue(fract(s*0.5+fre*0.35+(n1.r-0.5)*0.25*uLarg-uAnda)); A=mix(c,c*c,0.4); B=mix(c,vec3(1),0.45); I=0.55+0.45*pow(fre,1.5); hot=pow(fre,4.0); }
  else if(uPat==7){ vec3 q=vec3(P.x,P.y-uAnda*1.0,P.z); float a=texture(uN3,q*vec3(0.42,0.2,0.42)+so).g, b=texture(uN3,(q*vec3(0.9,0.5,0.9)-vec3(0,uAnda*0.5,0))+so.zxy).r; float f=a*0.75+b*0.45; float up=0.62+0.38*normalize(vM).y; f=smoothstep(mix(0.72,0.40,uLarg),mix(1.0,0.86,uLarg),f*(0.75+0.45*up)); I=f; hot=f*f; }
  else if(uPat==8){ float a=texture(uN3,P*0.09+so).r, b=texture(uN3,P*0.21-so).a; float neb=smoothstep(0.35,0.85,a*0.6+b*0.5); A=mix(uCor,uCor2,smoothstep(0.35,0.7,b)); I=neb*neb*0.8; hot=0.0; for(int i=0;i<3;i++){ float z=2.2*pow(1.9,float(i)); vec3 c=P*z, id=floor(c), h=h33(id+uSeed+float(i)*17.0); vec3 o=c-id-0.25-0.5*h; float tw=0.55+0.45*cos(6.2831853*(floor(1.0+h.y*3.0)*uFase+h.x)); float st=smoothstep(0.17*(0.35+h.z*0.65),0.0,length(o))*step(0.62,h.x)*tw; I+=st*2.6; hot=max(hot,st); } B=vec3(1.0); }
  else if(uPat==9){ vec3 an=abs(normalize(vM)); vec3 U=normalize(abs(D.y)<0.9?cross(D,vec3(0,1,0)):vec3(0,0,1)); vec3 W=cross(D,U); vec3 aw=vec3(abs(dot(an,abs(D)))*0.5,abs(dot(normalize(vM),W))*0.75,abs(dot(normalize(vM),U))); vec2 q=aw.x>max(aw.y,aw.z)?vec2(dot(P,W),dot(P,U)):vec2(dot(P,D),aw.y>aw.z?dot(P,U):dot(P,W)); q*=1.6; vec2 id=floor(q), f=fract(q)-0.5; float h=h33(vec3(id,uSeed)).x; if(h>0.5) f.x=-f.x; float w=lw*0.16+0.012, aa=fwidth(q.x)*1.2+1e-4; float a=min(max(abs(f.x),-f.y),1.0), l=1.0; l=min(abs(f.y)+step(0.0,-f.x-0.5),9.0); float d1=h<0.33||h>0.8?abs(f.y):max(abs(f.x-f.y*0.0),0.0); d1=h<0.33?abs(f.y):h<0.62?min(max(abs(f.y),f.x-0.0),max(abs(f.x),-f.y)):h<0.8?abs(f.x):min(abs(f.y),length(f)-0.0); float ln=1.0-smoothstep(w,w+aa,d1); float dot2=(1.0-smoothstep(0.11,0.11+aa,length(f)))*step(0.86,h); float go=pow(0.5+0.5*cos((s*0.22+h33(vec3(id.y,3.0,uSeed)).y-uAnda)*6.2831853),5.0); I=max(ln,dot2)*(0.3+1.1*go); hot=max(ln,dot2)*go; }
  else if(uPat==10){ vec3 U=normalize(abs(D.y)<0.9?cross(D,vec3(0,1,0)):vec3(0,0,1)), W=cross(D,U); float an=abs(dot(normalize(vM),W)); vec2 q=vec2(dot(P,D),mix(dot(P,W),dot(P,U),step(0.7,an)))*1.8; q.y*=1.15; float best=9.0, tone=0.0; for(int j=0;j<3;j++){ float row=floor(q.x)-float(j)+1.0, o=0.5*mod(row,2.0); vec2 c=vec2(row,floor(q.y-o)+0.5+o), d=(q-c)*vec2(0.72,1.0); float R=length(d); if(q.x>=row&&R<0.62){ best=0.62-R; tone=h33(vec3(c,uSeed)).x; break; } } float ed=1.0-smoothstep(lw*0.12,lw*0.42+0.02,best); float go=0.5+0.5*cos((s*0.3+tone*0.35-uAnda)*6.2831853); I=ed*(0.4+0.8*go)+0.22*pow(go,8.0); hot=ed*go; }
  else if(uPat==12){ /* energia por dentro: o olhar dobra na superfície e atravessa oito camadas de luz no fundo da peça */
    vec3 Q=normalize(vM), E=normalize(vE); if(dot(Q,E)<0.0) Q=-Q; vec3 d=refract(-E,Q,0.64)*uFunda; float w=6.2831853*uFase, nu=0.0, fi=0.0, gr=0.0, jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715)))+abs(uJit)); vec3 gi=0.07*vec3(cos(w),sin(w),cos(w+2.1));
    float lum=uHas.z?sat(max(max(texture2D(tEmi,vU).r,texture2D(tEmi,vU).g),texture2D(tEmi,vU).b)*1.25):0.7;
    for(int i=0;i<8;i++){ float z=(float(i)+jit)*0.125, k=0.125*mix(1.25,0.7,z); vec3 q=(vR+d*z)/uEsc; vec4 a=texture(uN3,q*0.15+so+gi), b=texture(uN3,q*0.36+so.zxy-gi.yzx*1.6+(a.rag-0.5)*0.22);
      float nv=smoothstep(0.38,0.78,a.r), l=1.0-abs(b.r*2.0-1.0), l2=1.0-abs(b.a*2.0-1.0); nu+=nv*k; fi+=(pow(l,mix(26.0,7.0,uLarg))+0.6*pow(l2,mix(34.0,10.0,uLarg)))*(0.25+1.1*nv)*k;
      if(i==2||i==5){ vec3 c=q*2.2+float(i)*3.7, id=floor(c), h=h33(id+uSeed); float tw=pow(0.5+0.5*cos(w*floor(1.0+h.y*3.0)+h.x*6.2831853),4.0); gr+=smoothstep(0.10*(0.4+0.6*h.z),0.0,length(c-id-0.3-0.4*h))*step(0.72,h.x)*tw; } }
    float go=0.5+0.5*cos((s*0.22+(n1.a-0.5)*0.8-uAnda)*6.2831853), m0=mix(0.3,1.5,lum); go*=go;
    I=(nu*(0.5+0.7*go)+fi*(1.1+2.2*go)+gr*1.5)*m0; hot=sat(fi*(0.9+1.6*go)+gr); }
  else { vec4 a=texture(uN3,P*0.3+so), b=texture(uN3,P*0.9+so.zxy); float r1=1.0-abs(a.r*2.0-1.0), r2=1.0-abs(b.a*2.0-1.0); float f=pow(sat(r1*0.65+r2*0.5),mix(10.0,2.5,uLarg)); vec3 id=floor(P*3.4), h=h33(id+uSeed); float gl=pow(sat(1.0-abs(dot(normalize(h-0.5),V)+0.2*sin(6.2831853*(uFase+h.x)))*6.0),2.0)*step(0.6,h.z); I=f*(0.55+0.45*n1.g)+gl*0.9+0.35*pow(fre,2.5); hot=max(gl,f*f); }
  I=mix(I,1.0,uFundo*0.6)*m; float e=uBorda*pow(fre,2.6)*m;
  gl_FragColor=vec4((mix(A,B,sat(hot))*I+A*e)*uK,0.0);
}`;
