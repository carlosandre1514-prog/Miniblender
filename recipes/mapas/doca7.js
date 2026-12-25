/* ---------- materiais em repetição ---------- */
const vaza = (b, s) => `float mz=smoothstep(${b.toFixed(3)},${(b + s).toFixed(3)},`;
/** asfalto velho de pátio: pedra aparecendo, trincas e manchas de óleo */
const asfalto = mat({ color: '#4c4b49', rough: 0.9 }).name('Asfalto').glsl(`
  vec2 q=P.xy; vec4 c=cells(q*95.0), d=cells(q*210.0+7.0); float g=1.0-smoothstep(0.12,0.62,c.x), h=1.0-smoothstep(0.1,0.6,d.x);
  float m=fbm(vec3(q*0.7,1.3),4), n=fbm(vec3(q*4.0,5.1),4);
  float gasto=smoothstep(-0.35,0.45,m+0.35*n);
  vec3 pedra=mix(vec3(0.16,0.155,0.148),vec3(0.31,0.295,0.275),c.w); pedra=mix(pedra,vec3(0.24,0.2,0.165),step(0.82,d.w)*0.7);
  s.color=mix(vec3(0.045,0.0445,0.044),pedra,g*(0.25+0.6*gasto)); s.color=mix(s.color,vec3(0.2),h*0.16*gasto); s.color*=0.92+0.22*n+0.16*m;
  s.height=g*0.0011*(0.35+0.65*gasto)+h*0.0004+m*0.0015;
  vec3 w=warp(vec3(q,2.0),0.16,2.4); float r=abs(noise(w*0.62)), r2=abs(noise(w*1.9+9.0));
  float t=line(r,0.0042)*smoothstep(-0.15,0.2,noise(vec3(q*0.55,8.0))), t2=line(r2,0.0036)*smoothstep(0.12,0.4,noise(vec3(q*0.9,14.0)));
  float k=max(t,t2*0.8); s.color=mix(s.color,vec3(0.022),k*0.85); s.height-=k*0.0032;
  float o=smoothstep(0.3,0.55,fbm(vec3(q*1.15,21.0),3)); s.color*=1.0-0.42*o; s.rough=mix(0.93,0.62,o*0.75)-0.1*g*gasto;
  float po=smoothstep(0.05,0.5,fbm(vec3(q*0.9,33.0),4)); s.color=mix(s.color,vec3(0.25,0.225,0.19),po*0.2*(1.0-g*0.6));
`).tile(4);
/** laje de concreto: junta serrada, desempeno e manchas */
const lajeado = (junta = 1, tom = '#a09c94') => mat({ color: tom, rough: 0.8 }).name(junta ? 'Laje de concreto' : 'Concreto liso').glsl(`
  vec2 q=P.xy; float m=fbm(vec3(q*0.8,3.0),5), n=fbm(vec3(q*6.0,1.0),4), f=noise(vec3(q*260.0,2.0)), a=fbm(vec3(rot2(q,27.0)*vec2(2.0,7.0),6.0),4);
  vec4 c=cells(q*140.0);
  s.color=$tom*(0.93+0.17*m+0.1*n+0.05*f+0.06*a); s.color=mix(s.color,$tom*vec3(0.72,0.69,0.65),smoothstep(0.05,0.55,fbm(vec3(q*1.7,12.0),4))*0.55);
  s.color=mix(s.color,$tom*(0.6+0.75*c.w),(1.0-smoothstep(0.1,0.45,c.x))*0.35);
  float poro=step(0.93,hash(floor(q*70.0)))*(1.0-smoothstep(0.1,0.42,length(fract(q*70.0)-0.5))); s.color*=1.0-0.45*poro;
  s.height=m*0.0012+n*0.0005+f*0.00008-poro*0.0011;
  s.rough=0.82-0.16*smoothstep(-0.1,0.5,a)-0.06*m;
  vec3 w=warp(vec3(q,5.0),0.12,3.0); float r=line(abs(noise(w*0.8)),0.0014)*smoothstep(0.05,0.3,noise(vec3(q*0.6,18.0))); s.color*=1.0-0.62*r; s.height-=r*0.0012;
  vec2 j=abs(q-vec2(2.0)); float e=min(j.x,j.y)+0.0015*noise(vec3(q*30.0,1.0)); float k=$junta*(1.0-smoothstep(0.004,0.0062,e)), su=$junta*exp(-max(e-0.004,0.0)*26.0);
  s.color*=1.0-0.22*su*(0.6+0.6*n); s.color=mix(s.color,vec3(0.035,0.033,0.03),k); s.height-=k*0.007; s.rough=mix(s.rough,0.95,k);
`, { tom, junta }).tile(4);
/** painel de concreto pré-moldado: furos de amarração, bolhas e escorridos */
const painel = mat({ color: '#a39e95', rough: 0.85 }).name('Concreto de muro').glsl(`
  vec2 q=P.xy; float m=fbm(vec3(q*0.7,4.0),5), n=fbm(vec3(q*5.0,2.0),4), f=noise(vec3(q*230.0,3.0));
  float e=fbm(vec3(q.x*5.5,q.y*0.28,9.0),4), e2=fbm(vec3(q.x*17.0,q.y*0.7,19.0),3);
  s.color=$tom*(0.95+0.16*m+0.09*n+0.045*f); s.color=mix(s.color,$tom*vec3(0.5,0.485,0.455),smoothstep(0.02,0.6,e)*0.62); s.color=mix(s.color,$tom*vec3(0.62,0.6,0.55),smoothstep(0.1,0.6,e2)*0.3);
  float ta=abs(fract(q.y/0.5+0.03*noise(vec3(q*0.7,2.0)))-0.5)*0.5, lin=line(ta,0.0016); s.height=m*0.001+n*0.0006+f*0.00007+lin*0.0011*(0.5+0.5*noise(vec3(q*3.0,7.0))); s.color*=1.0-0.1*lin;
  vec4 b=cells(q*vec2(26.0,30.0)+3.0); float bo=step(0.72,b.w)*(1.0-smoothstep(0.07+0.13*fract(b.w*37.0),0.1+0.15*fract(b.w*37.0),b.x)); s.height-=bo*0.0028; s.color*=1.0-0.5*bo;
  vec2 g=abs(fract(q/vec2(2.0,1.5))-0.5)*vec2(2.0,1.5); float d=length(g), fu=1.0-smoothstep(0.0165,0.019,d), an=smoothstep(0.045,0.0365,d)*(1.0-fu); s.height-=fu*0.016+an*0.0016; s.color*=1.0-0.72*fu-0.07*an;
  float es=(1.0-smoothstep(0.004,0.024,abs(g.x)))*step(fract(q.y/1.5),0.5)*exp(-fract(0.5-q.y/1.5)*1.5*2.6); s.color*=1.0-0.3*es;
  s.rough=0.88-0.05*m; 
`, { tom: '#a8a299' }).tile(4, 3);
/** tijolo aparente antigo */
const tijolo = mat({ color: '#8b4a34', rough: 0.85 }).name('Tijolo').glsl(`
  vec2 q=P.xy; q+=0.0022*vec2(noise(vec3(q*9.0,1.0)),noise(vec3(q*9.0,6.0)));
  vec4 b=bricks(q,vec2(0.222,0.077),0.012); float qb=noise(vec3(q*42.0,4.0))*0.0032+noise(vec3(q*110.0,4.0))*0.0014, t=smoothstep(-0.0005,0.0042,b.z+qb-0.0008);
  vec2 id=vec2(b.w*91.0,b.w*37.0); float n=fbm(vec3(q*38.0,b.w*9.0),4), g=fbm(vec3(q*0.9,2.0),4), gr=noise(vec3(q*320.0,1.0));
  vec3 c=ramp3(vec3(0.2,0.058,0.034),vec3(0.31,0.105,0.058),vec3(0.42,0.185,0.105),fract(b.w*7.31)); c=mix(c,vec3(0.11,0.055,0.042),step(0.92,fract(b.w*53.0))*0.5);
  c*=0.9+0.34*n+0.1*gr; c=mix(c,vec3(0.5,0.44,0.38),smoothstep(0.35,0.75,fbm(vec3(q*3.1,17.0),4))*0.3);
  vec3 a=vec3(0.36,0.335,0.3)*(0.86+0.25*n+0.14*gr); a=mix(a,vec3(0.14,0.125,0.11),smoothstep(-0.1,0.5,g)*0.55);
  s.color=mix(a,c,t); s.color*=1.0-0.28*smoothstep(0.0,0.6,g+0.3*n);
  float lasca=step(0.86,fract(b.w*19.0))*smoothstep(0.2,0.45,noise(vec3(q*17.0,8.0))); s.height=t*0.0062+t*(n*0.0012+gr*0.0002)+t*(fract(b.w*11.0)-0.5)*0.0018+(1.0-t)*gr*0.0004-lasca*t*0.004;
  s.color=mix(s.color,s.color*vec3(1.25,1.1,1.0),lasca*t*0.6); s.rough=mix(0.94,0.84-0.1*n,t);
`).tile(4.44, 4.312);
/** reboco pintado: tinta que descasca e mostra a massa */
const reboco = (cor, nome, gasto = 0.5) => mat({ color: cor, rough: 0.8 }).name(nome).glsl(`
  vec2 q=P.xy; float m=fbm(vec3(q*0.9,3.0),5), n=fbm(vec3(q*9.0,5.0),4), gr=noise(vec3(q*300.0,2.0)), e=fbm(vec3(q.x*6.0,q.y*0.35,4.0),4);
  float d=fbm(vec3(warp(vec3(q*1.25,7.0),0.25,1.7)),6)+0.12*n, lim=mix(0.78,0.05,$gasto), p=smoothstep(lim+0.012,lim-0.012,d), b=smoothstep(lim-0.05,lim-0.012,d)*p;
  vec3 massa=vec3(0.4,0.375,0.34)*(0.84+0.25*n+0.12*gr); float fundo=smoothstep(lim+0.16,lim+0.2,d); massa=mix(massa,vec3(0.25,0.225,0.2)*(0.8+0.4*n),fundo);
  vec3 t=$cor*(0.95+0.13*m+0.05*n); t=mix(t,t*vec3(0.62,0.57,0.5),smoothstep(0.0,0.65,e)*0.6); t=mix(t,t*1.12+0.02,b*0.5);
  s.color=mix(massa,t,p); s.height=p*0.0013+(1.0-p)*gr*0.0004+n*0.0007+m*0.002-fundo*0.003+b*0.0005;
  vec3 w=warp(vec3(q,3.0),0.1,3.0); float r=line(abs(noise(w*0.75+4.0)),0.0016)*smoothstep(0.0,0.25,noise(vec3(q*0.7,28.0))); s.color*=1.0-0.6*r; s.height-=r*0.0014;
  s.rough=mix(0.93,0.7+0.1*n,p);
`, { cor, gasto }).tile(4);
/** azulejo branco antigo, com rejunte sujo e peças trincadas */
const azulejo = mat({ color: '#d9d8cf', rough: 0.15 }).name('Azulejo').glsl(`
  vec2 q=P.xy, i=floor(q/0.15), f=fract(q/0.15); vec2 e=min(f,1.0-f)*0.15; float d=min(e.x,e.y), t=smoothstep(0.0012,0.0034,d), id=hash(i+0.5), n=fbm(vec3(q*8.0,2.0),4), m=fbm(vec3(q*0.9,6.0),4);
  vec3 c=vec3(0.66,0.655,0.6)*(0.9+0.13*id); c=mix(c,vec3(0.5,0.47,0.38),smoothstep(0.1,0.7,m+0.2*n)*0.4); c=mix(c,c*0.72,exp(-d*160.0)*0.6);
  float tr=step(0.93,id)*line(abs(noise(vec3(q*9.0,id*20.0))),0.006); float falta=step(0.993,hash(i+7.5));
  vec3 massa=vec3(0.34,0.31,0.27)*(0.8+0.4*n); vec3 rej=vec3(0.2,0.18,0.15)*(0.8+0.5*n);
  s.color=mix(rej,mix(c,vec3(0.12,0.1,0.08),tr*0.8),t); s.color=mix(s.color,massa,falta*t); s.height=t*0.0022*(1.0-falta)+(id-0.5)*0.0006*t+n*0.0001-tr*0.0004; s.height+=falta*n*0.001;
  s.rough=mix(0.9,0.14+0.22*smoothstep(-0.1,0.6,n+m),t*(1.0-falta)); s.coat=0.0;
`).tile(3);
/** ladrilho hidráulico: piso de escritório antigo */
const ladrilho = mat({ color: '#8d8a80', rough: 0.4 }).name('Ladrilho hidráulico').glsl(`
  vec2 q=P.xy, i=floor(q/0.2), f=fract(q/0.2), c=f-0.5; vec2 g=min(f,1.0-f)*0.2; float d=min(g.x,g.y), id=hash(i+0.5), n=fbm(vec3(q*7.0,2.0),4), m=fbm(vec3(q*0.8,5.0),4);
  float a=atan(c.y,c.x), r=length(c), flor=smoothstep(0.012,-0.012,r-(0.2+0.09*cos(4.0*a))), miolo=smoothstep(0.012,-0.012,r-0.085), k=length(abs(c)-0.5), canto=smoothstep(0.012,-0.012,abs(k-0.25)-0.045), pt=smoothstep(0.012,-0.012,k-0.12);
  vec3 base=vec3(0.47,0.44,0.37), az=vec3(0.062,0.1,0.125), te=vec3(0.27,0.085,0.05);
  vec3 cor=mix(base,az,flor); cor=mix(cor,base,miolo); cor=mix(cor,te,canto); cor=mix(cor,az,pt);
  float gasto=smoothstep(-0.2,0.6,m+0.3*n); cor=mix(cor,vec3(0.33,0.31,0.27),gasto*0.38); cor*=0.86+0.16*id+0.16*n;
  float t=smoothstep(0.0006,0.0018,d); s.color=mix(vec3(0.08,0.07,0.06),cor,t); s.height=t*0.0012+(id-0.5)*0.0009*t+n*0.0002; s.rough=mix(0.9,0.36+0.3*gasto+0.12*n,t);
`).tile(3.2);
/** paralelepípedo: pedras de granito gastas com terra nas juntas */
const paralelo = mat({ color: '#77736c', rough: 0.75 }).name('Paralelepípedo').glsl(`
  vec2 q=P.xy; q+=0.007*vec2(noise(vec3(q*4.0,1.0)),noise(vec3(q*4.0,9.0))); vec2 z=vec2(0.2,0.125); vec4 b=bricks(q,z,0.018); vec2 u=b.xy-0.5;
  float n=fbm(vec3(q*26.0,b.w*7.0),4), gr=noise(vec3(q*380.0,2.0)), sp=noise(vec3(q*170.0,4.0)), m=fbm(vec3(q*0.7,3.0),4);
  float bz=b.z+0.0055*noise(vec3(q*24.0,3.0)), t=smoothstep(-0.003,0.011,bz), dom=1.0-pow(abs(u.x)*2.0,4.0)*0.5-pow(abs(u.y)*2.0,4.0)*0.5;
  vec3 c=mix(vec3(0.15,0.145,0.14),vec3(0.33,0.315,0.295),fract(b.w*7.7)); c=mix(c,vec3(0.27,0.21,0.17),step(0.8,fract(b.w*31.0))*0.6); c*=0.86+0.2*n+0.24*sp+0.1*gr;
  vec3 terra=vec3(0.11,0.092,0.07)*(0.75+0.5*n+0.3*gr); terra=mix(terra,vec3(0.075,0.1,0.035),smoothstep(0.1,0.5,noise(vec3(q*1.8,12.0)))*0.55);
  s.color=mix(terra,c,t)*(0.95+0.16*m); s.height=t*(0.0085+0.005*dom)+t*n*0.0016+(fract(b.w*13.0)-0.5)*0.005*t+(1.0-t)*(n*0.002+gr*0.0007); s.rough=mix(0.97,0.64+0.14*n,t);
`).tile(4, 4);
/** telha trapezoidal galvanizada: onda a cada 25 cm, emenda e ferrugem */
const chapaOnda = (cor, nome, fer = 0.5) => mat({ color: cor, rough: 0.5, metal: 0.4 }).name(nome).glsl(`
  vec2 q=P.xy; float x=abs(fract(q.x/0.25)-0.5)*0.25, on=1.0-smoothstep(0.03,0.052,x), nerv=(1.0-smoothstep(0.004,0.009,abs(x-0.095)));
  float m=fbm(vec3(q*0.9,3.0),5), n=fbm(vec3(q*8.0,1.0),4), e=fbm(vec3(q.x*9.0,q.y*0.4,7.0),4), gr=noise(vec3(q*240.0,2.0));
  float em=q.y/2.0+0.004, la=fract(em)*2.0, lap=smoothstep(0.0,0.004,la)*exp(-la*14.0); vec2 pf=vec2(fract(q.x/0.25)-0.5,0.0)*0.25; float par=length(vec2(pf.x,la-0.05)), ca=1.0-smoothstep(0.0085,0.0105,par), arr=1.0-smoothstep(0.0145,0.0165,par);
  float fe=smoothstep(mix(0.75,0.12,$fer),mix(0.95,0.42,$fer),e*0.75+n*0.35+m*0.45+0.5*exp(-la*9.0)*$fer+0.55*exp(-par*34.0)*$fer);
  vec3 c=$cor*(0.93+0.14*m+0.07*n+0.04*gr); c=mix(c,c*0.66,smoothstep(0.05,0.6,e)*0.5);
  vec3 r=mix(vec3(0.105,0.036,0.016),vec3(0.31,0.115,0.04),sat(0.5+0.8*n)); s.color=mix(c,r,fe*0.92); s.metal=mix($met,0.05,fe); s.rough=mix(0.46+0.12*n,0.93,fe);
  s.height=on*0.02+nerv*0.0024+lap*0.0016*0.0+ca*0.004+arr*0.0018+n*0.0004+fe*gr*0.0003; s.color=mix(s.color,vec3(0.3,0.29,0.28)*(1.0-0.5*fe),ca*0.8); s.color*=1.0-0.4*(1.0-smoothstep(0.0,0.012,la));
`, { cor, fer, met: 0.0 }).tile(2);
/** chapa pintada de contêiner, portão e máquina: riscos, lascas e ferrugem escorrida */
const pintado = (cor, nome, uso = 0.5, o = {}) => mat({ color: cor, rough: 0.5 }).name(nome).glsl(`
  vec2 q=P.xy; float m=fbm(vec3(q*0.9,3.0),5), n=fbm(vec3(q*7.0,1.0),4), n2=fbm(vec3(q*26.0,8.0),4), e=fbm(vec3(q.x*8.0,q.y*0.32,7.0),4), gr=noise(vec3(q*260.0,2.0));
  vec3 c=$cor*(0.94+0.13*m+0.05*n); float l=luma(c); c=mix(c,vec3(l)*1.25+0.03,0.16*smoothstep(-0.2,0.6,m)); c=mix(c,c*vec3(0.55,0.5,0.46),smoothstep(0.02,0.6,e)*0.5*$uso);
  float d=n2*0.55+n*0.75+m*0.35, lim=mix(0.95,0.24,$uso), fe=smoothstep(lim,lim+0.025,d), au=smoothstep(lim-0.09,lim,d);
  float ri=scratches(q*3.2,3.2,0.035)*smoothstep(0.1,0.5,noise(vec3(q*1.3,40.0)))*$uso; vec3 pr=vec3(0.26,0.25,0.235);
  vec3 r=mix(vec3(0.085,0.03,0.014),vec3(0.3,0.105,0.034),sat(0.5+0.9*n2)); c=mix(c,c*vec3(0.72,0.5,0.36),au*0.55*(1.0-fe)); c=mix(c,pr,ri*0.55);
  float esc=smoothstep(0.38,0.7,fbm(vec3(q.x*21.0,q.y*0.8,3.0),3))*smoothstep(lim-0.42,lim-0.05,d+0.12); c=mix(c,vec3(0.24,0.1,0.045),esc*0.42*$uso);
  s.color=mix(c,r,fe); s.metal=0.0; s.rough=mix(0.42+0.14*n+0.1*m,0.93,fe)+0.08*ri; s.height=(1.0-fe)*0.0004+n*0.00025+fe*(gr*0.0002+n2*0.0003)-ri*0.0001; 
`, { cor, uso }).tile(o.w ?? 2, o.h ?? o.w ?? 2, o);
/** ferro de estrutura, trilho e grade */
const ferro = (cor = '#3a3d3e', nome = 'Aço pintado', by = 'box') => mat({ color: cor, rough: 0.5 }).name(nome).glsl(`
  vec2 q=P.xy; float n=fbm(vec3(q*9.0,1.0),4), n2=fbm(vec3(q*34.0,8.0),4), m=fbm(vec3(q*1.6,4.0),4), gr=noise(vec3(q*280.0,2.0)); float d=n2*0.5+n*0.7+m*0.4, fe=smoothstep(0.36,0.42,d);
  s.color=$cor*(0.9+0.2*m+0.1*n); s.color=mix(s.color,mix(vec3(0.075,0.028,0.014),vec3(0.24,0.09,0.034),sat(0.5+0.9*n2)),fe*0.95); s.rough=mix(0.48+0.12*n,0.92,fe); s.metal=0.0; s.height=(1.0-fe)*0.0003+gr*0.0001*fe+n*0.0002;
`, { cor }).tile(1.2, 1.2, { by });
const zinco = (by = 'box') => mat({ color: '#9a9c9c', rough: 0.45, metal: 1 }).name('Aço galvanizado').glsl(`
  vec2 q=P.xy; vec4 c=cells(q*46.0+noise(vec3(q*30.0,2.0))*0.3); float n=fbm(vec3(q*7.0,1.0),4), m=fbm(vec3(q*1.7,4.0),4), gr=noise(vec3(q*250.0,2.0)); float fe=smoothstep(0.42,0.62,n*0.8+m*0.5);
  s.color=vec3(0.44,0.45,0.455)*(0.82+0.26*c.w+0.12*n); s.color=mix(s.color,vec3(0.36,0.355,0.34),smoothstep(-0.1,0.5,m)*0.6); s.rough=0.42+0.13*c.w+0.12*n; s.metal=1.0-0.45*smoothstep(-0.1,0.5,m);
  s.color=mix(s.color,vec3(0.19,0.078,0.032),fe*0.7); s.metal=mix(s.metal,0.0,fe*0.85); s.rough=mix(s.rough,0.92,fe); s.height=n*0.0002+gr*0.00005;
`).tile(1.2, 1.2, { by });
/** madeira serrada; o veio corre em x */
const madeira = (cor, nome, velha = 0.5) => mat({ color: cor, rough: 0.8 }).name(nome).glsl(`
  vec2 q=P.xy; float w=noise(vec3(q*vec2(0.9,2.2),3.0))*0.045; vec2 g=vec2(q.x,q.y+w); float an=sin((g.y*62.0+4.0*noise(vec3(g*vec2(0.7,7.0),2.0)))*2.2)*0.5+0.5;
  float f=fbm(vec3(g.x*4.5,g.y*190.0,2.0),4), f2=fbm(vec3(g.x*1.2,g.y*48.0,8.0),4), m=fbm(vec3(q*1.4,4.0),4), gr=noise(vec3(q.x*60.0,q.y*420.0,1.0));
  vec4 no=cells(q*vec2(1.7,5.0)+11.0); float nk=step(0.86,no.w)*(1.0-smoothstep(0.03,0.09,no.x)); float ne=step(0.86,no.w)*(1.0-smoothstep(0.07,0.25,no.x));
  vec3 c=$cor*(0.86+0.2*an+0.2*f+0.13*f2); vec3 ci=vec3(luma($cor))*vec3(1.02,0.99,0.94)*(0.72+0.34*f+0.2*f2+0.12*an); c=mix(c,ci,$velha*(0.62+0.5*m)); c=mix(c,c*0.42,nk*0.85); c*=1.0-0.2*ne*an;
  float ra=smoothstep(0.42,0.62,fbm(vec3(g.x*0.9,g.y*62.0,21.0),4))*$velha; c*=1.0-0.62*ra; c=mix(c,c*vec3(0.55,0.5,0.45),smoothstep(0.15,0.7,fbm(vec3(q*2.4,31.0),4))*0.5);
  s.color=c; s.height=f*0.00035*(0.4+$velha)+an*0.00025-ra*0.0016+f2*0.0003+nk*0.0004; s.rough=0.78+0.12*f+0.08*ra; 
`, { cor, velha }).tile(2.4, 0.8, { by: 'tabua' });
/** brita de ferrovia */
const brita = mat({ color: '#6f6a63', rough: 0.95 }).name('Brita').glsl(`
  vec2 q=P.xy; vec4 a=cells(q*21.0), b=cells(q*34.0+5.0); float fa=smoothstep(0.02,0.2,a.z), fb=smoothstep(0.02,0.2,b.z), n=fbm(vec3(q*60.0,a.w*9.0),3), gr=noise(vec3(q*260.0,1.0));
  float ha=fa*(0.5+0.5*a.w)*0.022*(1.0-a.x*0.5), hb=fb*(0.4+0.4*b.w)*0.014; float t=step(hb,ha); float id=mix(b.w,a.w,t), fo=mix(fb,fa,t); vec2 di=vec2(fract(id*17.0)-0.5,fract(id*41.0)-0.5);
  vec3 c=mix(vec3(0.12,0.115,0.11),vec3(0.34,0.32,0.295),fract(id*9.7)); c=mix(c,vec3(0.29,0.2,0.14),step(0.8,fract(id*23.0))*0.6); c*=0.82+0.28*n+0.12*gr; c=mix(vec3(0.045,0.036,0.028),c,fo); c=mix(c,vec3(0.16,0.085,0.045),smoothstep(0.1,0.6,fbm(vec3(q*1.1,8.0),4))*0.4);
  s.color=c; s.height=max(ha,hb)+dot(di,(fract(q*21.0)-0.5))*0.012*fo+n*0.0012; s.rough=0.95;
`).tile(2);
const terra = mat({ color: '#6d5c47', rough: 0.95 }).name('Terra batida').glsl(`
  vec2 q=P.xy; float m=fbm(vec3(q*0.9,3.0),5), n=fbm(vec3(q*7.0,1.0),5), gr=noise(vec3(q*230.0,2.0)); vec4 c=cells(q*31.0), d=cells(q*80.0+4.0); float p=step(0.8,c.w)*(1.0-smoothstep(0.12,0.3,c.x)), p2=step(0.7,d.w)*(1.0-smoothstep(0.12,0.3,d.x));
  s.color=vec3(0.2,0.15,0.1)*(0.86+0.35*m+0.25*n+0.1*gr); s.color=mix(s.color,vec3(0.34,0.31,0.27)*(0.7+0.5*fract(c.w*9.0)),p); s.color=mix(s.color,vec3(0.28,0.25,0.2),p2*0.7); s.height=m*0.006+n*0.0035+p*0.006+p2*0.002+gr*0.0004; s.rough=0.95;
`).tile(3);
const borracha = mat({ color: '#1c1c1d', rough: 0.85 }).name('Borracha').glsl(`vec2 q=P.xy; float n=fbm(vec3(q*9.0,1.0),4), gr=noise(vec3(q*300.0,2.0)); s.color=vec3(0.017,0.0168,0.0165)*(1.0+0.3*n); s.color=mix(s.color,vec3(0.13,0.12,0.105),smoothstep(-0.05,0.6,fbm(vec3(q*3.0,7.0),4))*0.42); s.rough=0.82+0.1*n; s.height=n*0.0003+gr*0.00006;`).tile(0.8).res(0.6);
const saco = mat({ color: '#8a7a5c', rough: 0.95 }).name('Saco de areia').glsl(`
  vec2 q=P.xy; vec2 w=weave(q/0.0052); float n=fbm(vec3(q*12.0,1.0),4), m=fbm(vec3(q*2.5,4.0),4), k=fine(0.0052);
  s.color=vec3(0.3,0.245,0.155)*(0.86+0.2*m+0.14*n)*(1.0+0.22*w.x*k); s.color=mix(s.color,vec3(0.16,0.12,0.08),smoothstep(0.0,0.6,m+0.3*n)*0.5); s.height=w.x*0.0006*k+n*0.0015; s.rough=0.96;
`).tile(1);
const lona = (cor, nome) => mat({ color: cor, rough: 0.6 }).name(nome).glsl(`
  vec2 q=P.xy; float a=max(line(abs(fract(q.x/0.009)-0.5)*0.009,0.0007),line(abs(fract(q.y/0.009)-0.5)*0.009,0.0007))*fine(0.009), m=fbm(vec3(q*1.6,2.0),4), n=fbm(vec3(q*8.0,6.0),4), v=ridge(vec3(warp(vec3(q,1.0),0.2,1.8)*1.7),4);
  s.color=$cor*(0.9+0.2*m+0.08*a); s.color=mix(s.color,vec3(0.2,0.175,0.145),smoothstep(0.0,0.6,n*0.5+m*0.6)*0.45); s.height=a*0.0002+v*0.005+m*0.004; s.rough=0.55+0.15*n;
`, { cor }).tile(2);
const vidro = mat({ color: '#28343a', rough: 0.12 }).name('Vidro sujo').glsl(`
  vec2 q=P.xy; float n=fbm(vec3(q*3.0,1.0),5), e=fbm(vec3(q.x*11.0,q.y*0.6,4.0),4), po=smoothstep(-0.5,0.9,n+0.4*e); s.color=mix(vec3(0.02,0.027,0.03),vec3(0.2,0.19,0.165),0.12+po*0.3); s.rough=mix(0.09,0.5,po); s.height=0.0;
`).tile(2).res(0.5);
const luz = (cor, power) => mat({ color: '#f4f1e6', rough: 0.4, emit: cor, power }).name('Luz ' + cor).tile(0.5).res(0.1);
const preto = mat({ color: '#121314', rough: 0.7 }).name('Preto fosco').glsl(`vec2 q=P.xy; float n=fbm(vec3(q*8.0,1.0),4); s.color*=0.9+0.3*n; s.rough=0.62+0.14*n;`).tile(1).res(0.4);
/* ---------- kit de construção ---------- */
const R0 = rng(7);
/** tudo que é fixo vai para um saco por região e material: no fim cada saco vira uma malha só */
const SACO = new Map();
const poe = (zona, m, malha) => {
  if (Array.isArray(malha)) malha = join(malha);
  if (!(m instanceof Mat)) {
    for (const g in m) { const q = malha.keep((f) => f.group === g); if (q.nF && m[g]) poe(zona, m[g], q); }
    return;
  }
  const k = zona + ' · ' + m.spec.name;
  if (!SACO.has(k)) SACO.set(k, { m, L: [] });
  SACO.get(k).L.push(malha.regroup(() => ''));
};
/** colisão: caixas e rampas simples, na mesma medida do que se vê. tipo diz do que é feito, para o som do passo e do tiro */
const COL = [];
const colide = (tipo, malha) => COL.push([tipo, malha]);
/** caixa com o pé em y e as quinas quebradas */
const cx = (w, h, d, x = 0, y = 0, z = 0, r = 0.008) => (r > 0 ? box(w, h, d, { round: Math.min(r, w * 0.3, h * 0.3, d * 0.3), roundSeg: 1 }) : box(w, h, d)).move(x, y + h / 2, z);
/** caixa pelos cantos */
const de = (x0, y0, z0, x1, y1, z1, r = 0.008) => cx(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), (x0 + x1) / 2, Math.min(y0, y1), (z0 + z1) / 2, r);
const cano = (r, h, x = 0, y = 0, z = 0, o = {}) => cylinder(r, h, { segments: 12, ...o }).move(x, y + h / 2, z);
/** leva do plano da parede (x ao longo, y altura, z para fora) para o lugar: de a até b, com o lado de fora à direita de quem anda */
const naParede = (a, b) => { const g = (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; return (m) => m.rotate(0, g, 0).move(a[0], 0, a[1]); };
/** vão num ponto [x,z] da parede a–b */
const vao = (a, b, x, z, w, h, y = 0, o = {}) => ({ u: ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / Math.hypot(b[0] - a[0], b[1] - a[1]), w, h, y, ...o });
const compr = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** retângulos cheios de uma parede com vãos, para a colisão */
const cheios = (L, y0, h, vaos) => {
  const xs = [...new Set([0, L, ...vaos.flatMap((v) => [v.u - v.w / 2, v.u + v.w / 2])])].filter((x) => x >= -1e-6 && x <= L + 1e-6).sort((a, b) => a - b), o = [];
  for (let i = 0; i + 1 < xs.length; i++) {
    if (xs[i + 1] - xs[i] < 1e-4) continue;
    const c = (xs[i] + xs[i + 1]) / 2, H = vaos.filter((v) => Math.abs(c - v.u) < v.w / 2).sort((a, b) => (a.y ?? 0) - (b.y ?? 0));
    let y = y0;
    for (const v of H) { const b = y0 + (v.y ?? 0); if (b > y + 1e-4) o.push([xs[i], xs[i + 1], y, b]); y = b + v.h; }
    if (y0 + h > y + 1e-4) o.push([xs[i], xs[i + 1], y, y0 + h]);
  }
  // junta vizinhos iguais
  return o.reduce((r, q) => { const p = r.find((k) => Math.abs(k[1] - q[0]) < 1e-4 && Math.abs(k[2] - q[2]) < 1e-4 && Math.abs(k[3] - q[3]) < 1e-4); if (p) p[1] = q[1]; else r.push(q); return r; }, []);
};
/**
 * Parede de a até b, com vãos {u: centro ao longo, y: peitoril, w, h, arco}. A face de fora fica na linha a–b e a espessura cresce para dentro.
 * mats: {fora, dentro, vao}
 */
const parede = (zona, a, b, h, mats, o = {}) => {
  const L = compr(a, b), t = o.t ?? 0.3, y0 = o.y ?? 0, V = o.vaos ?? [], poe1 = naParede(a, b), ini = o.ini ?? 0, fim = L - (o.fim ?? 0);
  let s = o.empena ? shape([[ini, 0], [fim, 0], [fim, h], [(o.cume ?? L / 2), h + o.empena], [ini, h]]) : rect(fim - ini, h).move((ini + fim) / 2, h / 2);
  for (const v of V) {
    const y = v.y ?? 0, f = y < 1e-3 ? 0.02 : 0;
    s = s.subtract(v.arco ? shape(arch.opening({ x: v.u, y, w: v.w, h: v.h, arch: v.arco }, 0, f)) : rect(v.w, v.h + f).move(v.u, y + v.h / 2 - f / 2));
  }
  const m = extrudeShape(s, t).move(0, y0, -t / 2).regroup((f) => (f.nz > 0.5 ? 'fora' : f.nz < -0.5 ? 'dentro' : 'vao'));
  poe(zona, { fora: mats.fora, dentro: mats.dentro ?? mats.fora, vao: mats.vao ?? mats.fora }, poe1(m));
  if (o.col !== false) for (const [x0, x1, b0, b1] of cheios(L, y0, h, V)) if (x1 - x0 > 0.01) colide(o.som ?? 'concreto', poe1(box(Math.min(x1, fim) - Math.max(x0, ini), b1 - b0, t).move((Math.max(x0, ini) + Math.min(x1, fim)) / 2, (b0 + b1) / 2, -t / 2)));
  return { L, t, y0, h, V, leva: poe1 };
};
/** faixa corrida ao longo da parede (rodapé, cinta, pingadeira), interrompida nos vãos que ela cruza */
const faixa = (zona, m, W, y, h, sai, o = {}) => {
  const c = W.V.filter((v) => (v.y ?? 0) + W.y0 < y + h - 1e-3 && (v.y ?? 0) + W.y0 + v.h > y + 1e-3).sort((p, q) => p.u - q.u), g = o.folga ?? 0;
  let x = o.ini ?? 0; const fim = W.L - (o.fim ?? 0), P = [];
  for (const v of [...c, { u: fim + 10, w: 20 - 2 * g }]) { const e = Math.min(fim, v.u - v.w / 2 - g); if (e - x > 0.02) P.push([x, e]); x = Math.max(x, v.u + v.w / 2 + g); }
  // embaixo do peitoril a faixa continua até ele
  const B = c.filter((v) => W.y0 + (v.y ?? 0) > y + 0.12).map((v) => [v.u - v.w / 2 - g, v.u + v.w / 2 + g, W.y0 + v.y - (o.dentro ? 0.0 : 0.05)]);
  for (const [p, q, t] of B) poe(zona, m, W.leva(de(Math.max(p, o.ini ?? 0), y, o.dentro ? -W.t - sai : -0.01, Math.min(q, fim), t, o.dentro ? -W.t + 0.01 : sai, 0)));
  for (const [p, q] of P) poe(zona, m, W.leva(de(p, y, o.dentro ? -W.t - sai : -0.01, q, y + h, o.dentro ? -W.t + 0.01 : sai, o.r ?? 0.012)));
};
/** capeamento do topo: cobre a espessura e passa um pouco dos dois lados */
const capa = (zona, m, W, o = {}) => { const s = o.sai ?? 0.05, h = o.h ?? 0.1; poe(zona, m, W.leva(de(-(o.a ?? 0), W.y0 + W.h, -W.t - s, W.L + (o.b ?? 0), W.y0 + W.h + h, s, 0.02))); };
/** coluna de reforço encostada na parede */
const pilar = (zona, m, W, us, o = {}) => { for (const u of us) { const w = o.w ?? 0.36, s = o.sai ?? 0.09, h = o.h ?? W.h; poe(zona, m, W.leva(de(u - w / 2, W.y0, o.dentro ? -W.t - s : -0.02, u + w / 2, W.y0 + h, o.dentro ? -W.t + 0.02 : s, 0.015))); } };
/** forro ou laje com furos retangulares [x0,z0,x1,z1] */
const laje = (zona, mats, x0, z0, x1, z1, y, esp, furos = [], o = {}) => {
  let s = rect(x1 - x0, z1 - z0).move((x0 + x1) / 2, -(z0 + z1) / 2);
  for (const f of furos) s = s.subtract(rect(f[2] - f[0], f[3] - f[1]).move((f[0] + f[2]) / 2, -(f[1] + f[3]) / 2));
  const m = extrudeShape(s, esp, { axis: 'y' }), b = m.bounds(), q = m.move(0, y - b.max[1], 0).regroup((f) => (f.ny > 0.5 ? 'cima' : f.ny < -0.5 ? 'baixo' : 'lado'));
  poe(zona, { cima: mats.cima, baixo: mats.baixo ?? mats.cima, lado: mats.lado ?? mats.baixo ?? mats.cima }, q);
  if (o.col !== false) colide(o.som ?? 'concreto', extrudeShape(s, esp, { axis: 'y' }).move(0, y - b.max[1], 0));
};
/** piso no chão: só a face de cima */
const chao = (zona, m, x0, z0, x1, z1, y = 0) => poe(zona, m, plane(x1 - x0, z1 - z0).move((x0 + x1) / 2, y, (z0 + z1) / 2));
/** degraus de a (pé) até b (topo) no chão, largura w; desenho em degraus, colisão em rampa */
const escada = (zona, m, a, b, y0, y1, w, o = {}) => {
  const L = compr(a, b), n = o.n ?? Math.round((y1 - y0) / 0.18), r = (y1 - y0) / n, g = L / n, lv = naParede(a, b), G = [];
  for (let i = 0; i < n; i++) {
    const x = i * g;
    if (o.metal) G.push(de(x - 0.02, y0 + r * (i + 1) - 0.035, -w / 2, x + g + 0.02, y0 + r * (i + 1), w / 2, 0.005));
    else G.push(de(x - (i ? 0.018 : 0), y0 + r * i, -w / 2, L, y0 + r * (i + 1), w / 2, 0.01));
  }
  poe(zona, m, G.map(lv));
  const ang = (Math.atan2(y1 - y0, L) * 180) / Math.PI;
  if (o.metal) for (const s of [-1, 1]) {
    const v = box(Math.hypot(L, y1 - y0) + 0.1, 0.24, 0.05, { round: 0.006, roundSeg: 1 }).rotate(0, 0, ang).move(L / 2, (y0 + y1) / 2 - 0.02, s * (w / 2 + 0.025));
    poe(zona, o.viga ?? m, lv(v));
  }
  const e = o.metal ? 0.12 : 0;
  colide(o.metal ? 'metal' : 'concreto', lv(o.metal ? box(Math.hypot(L, y1 - y0), 0.1, w + 0.1).move(0, -0.05, 0).rotate(0, 0, ang).move(L / 2, (y0 + y1) / 2 + r / 2, 0)
    : extrudeShape(shape([[0, y0], [L, y0], [L, y1], [0, y0 + r * 0.5]]), w)));
  return { lv, L, n, r, g, ang };
};
/** guarda-corpo de tubo ao longo de pontos [x,y,z] */
const guarda = (zona, m, P, o = {}) => {
  const h = o.h ?? 1.05, G = [], up = (p, k) => [p[0], p[1] + k, p[2]];
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], l = V.dist(a, b), n = Math.max(1, Math.round(l / (o.gap ?? 1.4)));
    for (const k of o.niveis ?? [h, h * 0.52]) G.push(tube([up(a, k), up(b, k)], { radius: k === h ? 0.024 : 0.017, segments: 8, steps: 1, caps: 'flat' }));
    for (let j = i ? 1 : 0; j <= n; j++) { const p = V.mix(a, b, j / n); G.push(cano(0.022, h, p[0], p[1], p[2], { segments: 8 })); }
    if (o.rodape !== false) G.push(arch.beam(up(a, 0.06), up(b, 0.06), [0.008, 0.12]));
    const d = V.sub(b, a), w = Math.hypot(d[0], d[2]);
    colide('grade', extrudeShape(shape([[0, a[1]], [w, b[1]], [w, b[1] + h], [0, a[1] + h]]), 0.05).rotate(0, (-Math.atan2(d[2], d[0]) * 180) / Math.PI, 0).move(a[0], 0, a[2]));
  }
  poe(zona, m, G);
};
/** batente e verga de porta; folha: 'aberta' encosta a folha na parede, 0 = só o vão */
const porta = (zona, W, v, m, o = {}) => {
  const e = o.larg ?? 0.09, s = o.sai ?? 0.03, t = W.t, y = W.y0 + (v.y ?? 0), G = [];
  for (const k of [-1, 1]) G.push(de(v.u + k * (v.w / 2 - 0.035), y, -t - s, v.u + k * (v.w / 2 + e), y + v.h, s, 0.01));
  G.push(de(v.u - v.w / 2 - e, y + v.h - 0.035, -t - s, v.u + v.w / 2 + e, y + v.h + e, s, 0.01));
  poe(zona, m, G.map(W.leva));
  if (o.soleira) poe(zona, o.soleira, W.leva(de(v.u - v.w / 2 + 0.03, y - 0.02, -t - 0.02, v.u + v.w / 2 - 0.03, y + 0.012, 0.02, 0.006)));
  if (o.folha) {
    // folha aberta, girada para fora e quase encostada na parede
    const k = o.lado ?? 1, w = v.w - 0.08, d = o.dentro ? -1 : 1, z0 = d > 0 ? s + 0.05 : -t - s - 0.05, F = [cx(w, v.h - 0.06, 0.045, 0, 0, 0, 0.006)], X = [];
    for (const q of [0.12, 0.5, 0.88]) X.push(cx(w - 0.16, 0.05, 0.012, 0, (v.h - 0.06) * q, 0.026 * d, 0.003));
    X.push(cx(0.03, 0.14, 0.05, -k * d * (w / 2 - 0.09), 1, 0.045 * d, 0.006));
    const lv = (q) => W.leva(q.rotate(0, -k * 7 * d, 0).move(v.u + k * (v.w / 2 + e + w / 2 + 0.03), y + 0.02, z0 + d * w * 0.062));
    poe(zona, o.folha, F.map(lv)); poe(zona, o.ferro ?? o.folha, X.map(lv));
    colide('metal', lv(cx(w, v.h - 0.06, 0.06, 0, 0, 0, 0)));
  }
};
/** janela basculante de ferro: quadro, travessas e vidros, alguns quebrados. aberto = sem vidro nem travessa no meio */
const janela = (zona, W, v, o = {}) => {
  const f = 0.045, [nx, ny] = o.vidros ?? [Math.max(2, Math.round(v.w / 0.42)), Math.max(2, Math.round(v.h / 0.4))], z = -W.t * (o.fundo ?? 0.5), y = W.y0 + v.y, G = [], K = [], r = rng(Math.round((v.u * 71 + v.y * 13 + W.L * 7) * 10));
  const X = (i) => v.u - v.w / 2 + f + ((v.w - 2 * f) * i) / nx, Y = (j) => y + f + ((v.h - 2 * f) * j) / ny;
  G.push(de(v.u - v.w / 2, y, z - 0.03, v.u - v.w / 2 + f, y + v.h, z + 0.03, 0.005), de(v.u + v.w / 2 - f, y, z - 0.03, v.u + v.w / 2, y + v.h, z + 0.03, 0.005), de(v.u - v.w / 2, y, z - 0.03, v.u + v.w / 2, y + f, z + 0.03, 0.005), de(v.u - v.w / 2, y + v.h - f, z - 0.03, v.u + v.w / 2, y + v.h, z + 0.03, 0.005));
  if (!o.aberto) {
    for (let i = 1; i < nx; i++) G.push(de(X(i) - 0.013, y + f, z - 0.018, X(i) + 0.013, y + v.h - f, z + 0.018, 0));
    for (let j = 1; j < ny; j++) G.push(de(v.u - v.w / 2 + f, Y(j) - 0.013, z - 0.018, v.u + v.w / 2 - f, Y(j) + 0.013, z + 0.018, 0));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const q = r.next();
      if (q < (o.quebra ?? 0.12)) {
        if (q < (o.quebra ?? 0.12) * 0.6) { // caco preso no canto
          const c = [[X(i), Y(j)], [lerp(X(i), X(i + 1), r.range(0.35, 0.9)), Y(j)], [lerp(X(i), X(i + 1), r.range(0.15, 0.4)), lerp(Y(j), Y(j + 1), r.range(0.2, 0.45))], [X(i), lerp(Y(j), Y(j + 1), r.range(0.4, 0.9))]];
          K.push(extrudeShape(shape(c), 0.005).move(0, 0, z));
        }
        continue;
      }
      K.push(box(X(i + 1) - X(i), Y(j + 1) - Y(j), 0.005).move((X(i) + X(i + 1)) / 2, (Y(j) + Y(j + 1)) / 2, z));
    }
    colide('vidro', W.leva(box(v.w, v.h, 0.04).move(v.u, y + v.h / 2, z)));
  }
  poe(zona, o.ferro ?? FERRO, G.map(W.leva)); if (K.length) poe(zona, VIDRO, K.map(W.leva));
  if (o.peitoril !== false) poe(zona, o.pedra ?? CONC, [W.leva(de(v.u - v.w / 2 - 0.08, y - 0.07, -0.02, v.u + v.w / 2 + 0.08, y + 0.012, 0.07, 0.012)), W.leva(de(v.u - v.w / 2, y - 0.02, -W.t - 0.03, v.u + v.w / 2, y + 0.012, -0.01, 0.006))]);
  if (o.verga) poe(zona, o.pedra ?? CONC, W.leva(de(v.u - v.w / 2 - 0.18, y + v.h, -0.03, v.u + v.w / 2 + 0.18, y + v.h + 0.2, 0.025, 0.012)));
};
/* ---------- materiais com papel certo ---------- */
const CONC = lajeado(0, '#a5a097').name('Concreto aparente'), PISO = lajeado(1), PISOESC = lajeado(0, '#85817a').name('Cimento queimado');
const FERRO = ferro('#34393a', 'Ferro escuro'), FERROAM = pintado('#b5862a', 'Tinta amarela', 0.55, { w: 1.2 }), FERROST = ferro('#34393a', 'Tubo de ferro', 'st');
const CREME = reboco('#cdbd97', 'Reboco creme', 0.42), AZUL = reboco('#5d8a92', 'Reboco azul', 0.62), OCRE = reboco('#bd8a4c', 'Reboco ocre', 0.55), BRANCO = reboco('#c9c7bd', 'Reboco branco', 0.5), VINHO = reboco('#7a4a3e', 'Barrado vinho', 0.5), CINZAB = reboco('#6e7573', 'Barrado cinza', 0.55), VERDE = reboco('#7f9a84', 'Reboco verde', 0.45);
const ONDA = chapaOnda('#a3a8a8', 'Telha metálica', 0.55), ONDAV = (() => { const m = chapaOnda('#a3a8a8', 'Telha metálica', 0.55); return m.tile(2, 2, { turn: true }); })(), PORTAO = chapaOnda('#5b7a6a', 'Portão verde', 0.6), PORTAOA = chapaOnda('#3f6283', 'Portão azul', 0.6);
const VIDRO = vidro, ZINCO = zinco();
const ZI = zinco('st').name('Tubo galvanizado');
const translu = mat({ color: '#cfd6cf', rough: 0.5 }).name('Telha translúcida').glsl(`vec2 q=P.xy; float x=abs(fract(q.x/0.25)-0.5)*0.25, on=1.0-smoothstep(0.03,0.052,x), n=fbm(vec3(q*3.0,1.0),4); s.color=mix(vec3(0.55,0.58,0.52),vec3(0.32,0.29,0.22),smoothstep(-0.1,0.6,n)*0.7); s.alpha=0.35+0.4*smoothstep(-0.2,0.6,n); s.height=on*0.012; s.rough=0.5;`).phys({ alpha: 'blend' }).tile(2, 2, { turn: true });

/* ---------- muro de fora: painéis pré-moldados, pilares e concertina ---------- */
const HP = 6.2, X1 = 38, Z1 = 31;
const arame = mat({ color: '#8d9092', rough: 0.5, metal: 0.8 }).name('Concertina').glsl(`
  vec2 q=vec2(P.x,P.y-0.45); float a=0.0; for(int i=0;i<5;i++){ float c=(float(i)+0.5)*0.3; for(int k=-1;k<=1;k++){ vec2 d=vec2(q.x-c-float(k)*1.5,q.y); float r=length(d/vec2(0.27,0.34)); a=max(a,1.0-smoothstep(0.014,0.026,abs(r-1.0)));
  float an=atan(d.y/0.34,d.x/0.27), g=abs(fract(an*3.5)-0.5); a=max(a,(1.0-smoothstep(0.05,0.075,abs(r-1.0)))*(1.0-smoothstep(0.05,0.12,g))); } }
  s.color=mix(vec3(0.33,0.335,0.34),vec3(0.2,0.09,0.045),smoothstep(0.0,0.4,noise(vec3(q*5.0,2.0)))*0.6); s.metal=0.6; s.rough=0.5; s.alpha=a;
`).phys({ alpha: 'cutout', double: true }).tile(1.5, 0.9);
const muroFora = (a, b, us) => {
  const W = parede('Muro', a, b, HP, { fora: painel, vao: CONC }, { t: 0.35 });
  faixa('Muro', CONC, W, 0, 0.32, 0.05); capa('Muro', CONC, W, { sai: 0.07, h: 0.12 });
  const L = W.L, n = Math.round(L / 4), U = us ?? Array.from({ length: n + 1 }, (_, i) => clamp((i * L) / n, 0.2, L - 0.2));
  pilar('Muro', CONC, W, U, { w: 0.42, sai: 0.12, h: HP + 0.02 });
  // braços inclinados para dentro, três fios e a concertina em cima
  const y = HP + 0.12, G = [], F = [];
  for (const u of Array.from({ length: Math.round(L / 3) + 1 }, (_, i) => clamp((i * L) / Math.round(L / 3), 0.15, L - 0.15))) G.push(arch.beam([u, y - 0.02, -0.17], [u, y + 0.62, 0.26], [0.045, 0.045]));
  for (const k of [0.22, 0.52, 0.86]) F.push(tube([[0, y - 0.02 + 0.64 * k, -0.17 + 0.43 * k + 0.03], [L, y - 0.02 + 0.64 * k, -0.17 + 0.43 * k + 0.03]], { radius: 0.0035, segments: 3, steps: 1, caps: 'none' }));
  poe('Muro', FERRO, [...G, ...F].map(W.leva));
  const q = plane(L, 0.9).rotate(90, 0, 0), up = (g) => q.rotate(g, 0, 0).move(L / 2, y + 0.33, -0.17);
  poe('Muro', arame, [up(-32), up(32)].map(W.leva));
  return W;
};
const MN = muroFora([-14.7, -Z1], [X1, -Z1]), ML = muroFora([X1, -Z1], [X1, Z1]), MS = muroFora([X1, Z1], [-X1, Z1]), MO = muroFora([-X1, Z1], [-X1, 18]);

/* ---------- muros de dentro ---------- */
const muro = (zona, a, b, m, o = {}) => {
  const W = parede(zona, a, b, o.h ?? 4.6, { fora: m, dentro: o.dentro ?? m, vao: CONC }, { t: 0.3, ...o });
  if (o.base !== false) { faixa(zona, o.barra ?? CONC, W, 0, o.hb ?? 0.35, 0.03); faixa(zona, o.barra ?? CONC, W, 0, o.hb ?? 0.35, 0.03, { dentro: true }); }
  capa(zona, CONC, W, { sai: 0.05, h: 0.1 });
  for (const p of o.pilares ?? []) { pilar(zona, CONC, W, [p], { w: 0.4, sai: 0.08 }); pilar(zona, CONC, W, [p], { w: 0.4, sai: 0.08, dentro: true }); }
  for (const v of W.V) if (!v.arco && !v.y) porta(zona, W, v, o.quadro ?? CONC, { larg: 0.22, sai: 0.06 });
  return W;
};
// base da defesa, de frente para o meio (portão largo)
const mA1 = [[-14.7, -20], [-3.8, -20]], mA2 = [[3.8, -20], [13.3, -20]];
muro('Base norte', ...mA1, BRANCO, { barra: CINZAB, hb: 1.1, pilares: [0.22, 5.4, 10.68] });
muro('Base norte', ...mA2, BRANCO, { barra: CINZAB, hb: 1.1, pilares: [0.22, 4.7, 9.28] });
// meio e base da defesa contra o pátio A (anda para o norte: fora = leste, o pátio)
const mM2 = [[13.3, -7], [13.3, -31]], PASSA = vao(...mM2, 13.3, -14.7, 3.2, 2.9, 1.2), PORTA_A = vao(...mM2, 13.3, -26, 5, 3.7);
const W2 = muro('Pátio A', ...mM2, painel, { vaos: [PASSA, PORTA_A], pilares: [0.22, 4.2, 11.4, 14.6, 23.78], quadro: FERROAM });
porta('Pátio A', W2, PASSA, CONC, { larg: 0.2, sai: 0.05 });
// divisa do pátio A com o cais
const mM5 = [[28, -7], [38, -7]], PORTA_C = vao(...mM5, 33.7, -7, 4.6, 3.5);
muro('Cais', ...mM5, painel, { vaos: [PORTA_C], pilares: [0.25], quadro: FERROAM });
// meio contra o quintal
muro('Quintal', [-14.7, -9], [-8, -9], tijolo, { dentro: tijolo, pilares: [3.2] });
const mQ = [[-8, 0], [-8, -9]], ARCO = vao(...mQ, -8, -5, 3.1, 3.3, 0, { arco: 0.75 });
const WQ = muro('Quintal', ...mQ, tijolo, { vaos: [ARCO], base: true });
// base do ataque
const mS1 = [[-12, 21], [-4.2, 21]], mS2 = [[4.2, 21], [12, 21]];
muro('Base sul', ...mS1, tijolo, { pilares: [3.9, 7.58] }); muro('Base sul', ...mS2, tijolo, { pilares: [0.22, 3.9] });
const mE = [[12, 31], [12, 14]], mW = [[-12, 18], [-12, 31]];
muro('Base sul', ...mE, tijolo, { vaos: [vao(...mE, 12, 25.8, 4.4, 3.6)], pilares: [0.22, 10.2, 16.6], quadro: FERROAM });
muro('Base sul', ...mW, tijolo, { vaos: [vao(...mW, -12, 25.8, 4.4, 3.6)], pilares: [0.4, 3.2, 12.78], quadro: FERROAM });
/* ---------- telhados ---------- */
/** água de telhado: planta x0..x1 (desce de y1 para y0) ao longo de z0..z1, com furos [s0,z0,s1,z1] em fração do comprimento */
const agua = (zona, m, xa, ya, xb, yb, z0, z1, furos = []) => {
  if (xb < xa) return agua(zona, m, xb, yb, xa, ya, z0, z1, furos.map(([a, b, c, d]) => [1 - c, b, 1 - a, d]));
  const L = Math.hypot(xb - xa, yb - ya), g = (Math.atan2(yb - ya, xb - xa) * 180) / Math.PI;
  let s = rect(L, z1 - z0).move(L / 2, -(z0 + z1) / 2);
  for (const f of furos) s = s.subtract(rect((f[2] - f[0]) * L, f[3] - f[1]).move(((f[0] + f[2]) / 2) * L, -(f[1] + f[3]) / 2));
  const lv = (q) => q.rotate(0, 0, g).move(xa, ya, 0);
  poe(zona, m, lv(extrudeShape(s, 0.04, { axis: 'y' }).center({ x: false, y: 'min', z: false })));
  for (const f of furos) {
    poe(zona, translu, lv(plane((f[2] - f[0]) * L + 0.1, f[3] - f[1] + 0.1).move(((f[0] + f[2]) / 2) * L, 0.06, (f[1] + f[3]) / 2)));
  }
  colide('metal', lv(box(L, 0.08, z1 - z0).move(L / 2, 0.02, (z0 + z1) / 2)));
  return lv;
};
const viga = (a, b, s = [0.1, 0.1], o = {}) => arch.beam(a, b, s, { edge: 0.004, ...o });
/** perfil I de aço */
const perfilI = (a, b, w, h, up) => { const f = 0.014, d = [viga(a, b, [w, f]), viga(a, b, [w, f]), viga(a, b, [0.01, h - f])]; const n = up ?? [0, 1, 0], k = (h - f) / 2; return join([d[0].move(V.mul(n, k)), d[1].move(V.mul(n, -k)), d[2]]); };
/** tesoura de aço entre xa e xb, com altura h no meio e telhado subindo r */
const tesoura = (zona, m, z, xa, xb, y0, r, n = 6) => {
  const G = [], M = (xa + xb) / 2, H = 0.75, top = (x) => y0 + H + r * (1 - Math.abs(x - M) / ((xb - xa) / 2));
  G.push(viga([xa, y0, z], [xb, y0, z], [0.1, 0.12]), viga([xa, top(xa), z], [M, top(M), z], [0.1, 0.12]), viga([M, top(M), z], [xb, top(xb), z], [0.1, 0.12]));
  for (let i = 0; i <= n; i++) { const x = lerp(xa, xb, i / n); G.push(viga([x, y0, z], [x, top(x), z], [0.06, 0.06])); if (i < n) { const q = lerp(xa, xb, (i + 1) / n); G.push(i < n / 2 ? viga([x, y0, z], [q, top(q), z], [0.05, 0.05]) : viga([x, top(x), z], [q, y0, z], [0.05, 0.05])); } }
  poe(zona, m, G);
};
/** calha e tubo de queda */
const calha = (zona, a, b, y, quedas = [], ate = 0.1) => {
  poe(zona, ZINCO, sweep([[a[0], y, a[1]], [b[0], y, b[1]]], shape([[-0.075, 0.07], [-0.075, -0.06], [0.075, -0.06], [0.075, 0.07], [0.068, 0.07], [0.068, -0.052], [-0.068, -0.052], [-0.068, 0.07]]), { steps: 1, up: [0, 1, 0], caps: 'flat' }));
  for (const [x, z, dx = 0, dz = 0] of quedas) {
    poe(zona, ZI, tube([[x, y - 0.03, z], [x, y - 0.2, z], [x + dx, y - 0.45, z + dz], [x + dx, ate, z + dz]], { radius: 0.05, segments: 10, steps: 1 }));
    const B = []; for (let q = ate + 0.6; q < y - 0.6; q += 1.6) B.push(cano(0.058, 0.04, x + dx, q, z + dz, { segments: 10 })); if (B.length) poe(zona, FERROST, B);
  }
};

/* ---------- armazém (bomba B) ---------- */
{
  const Z = 'Armazém', H = 7, X0 = -38, XF = -14.7, ZN = -31, ZS = -9, T = 0.4, CM = (X0 + XF) / 2, M = { fora: tijolo, dentro: tijolo, vao: CONC }, R = 2.5;
  const S = [[X0, ZS], [XF, ZS]], E = [[XF, ZS], [XF, ZN]], N = [[XF, ZN], [X0, ZN]], O = [[X0, ZN], [X0, ZS]];
  const JA = (a, b, L, y = 4.3, w = 2.6, h = 1.7) => L.map(([x, z]) => vao(a, b, x, z, w, h, y));
  const tunel = vao(...S, -33.4, ZS, 2.4, 2.8), quebrada = vao(...S, -20.6, ZS, 2.2, 1.35, 1.0);
  const portaMeio = vao(...E, XF, -12.7, 1.5, 2.5), portao = vao(...E, XF, -26.8, 3.6, 3.9);
  const jS = JA(...S, [[-29.6, 0], [-24.6, 0], [-19.6, 0]]), jE = JA(...E, [[0, -12.2], [0, -17], [0, -21.6]]), jN = JA(...N, [[-19, 0], [-24, 0], [-29, 0], [-34, 0]]), jO = JA(...O, [[0, -27], [0, -21.5], [0, -16], [0, -11.5]]);
  const WS = parede(Z, ...S, H, M, { t: T, vaos: [tunel, quebrada, ...jS], empena: R }), WE = parede(Z, ...E, H, M, { t: T, ini: T, fim: T, vaos: [portaMeio, portao, ...jE] });
  const WN = parede(Z, ...N, H, M, { t: T, vaos: jN, empena: R }), WO = parede(Z, ...O, H, M, { t: T, ini: T, fim: T, vaos: jO });
  jS.forEach((v) => janela(Z, WS, v, { verga: true })); jE.forEach((v) => janela(Z, WE, v, { verga: true })); jN.forEach((v) => janela(Z, WN, v)); jO.forEach((v) => janela(Z, WO, v));
  janela(Z, WS, quebrada, { aberto: true, verga: true });
  porta(Z, WS, tunel, CONC, { larg: 0.2, sai: 0.04 }); porta(Z, WE, portaMeio, FERRO, { folha: PORTAOA, ferro: FERRO, lado: 1 }); porta(Z, WE, portao, CONC, { larg: 0.28, sai: 0.05 });
  // cinta de concreto, barrado interno e pilares que recebem as tesouras
  for (const W of [WS, WE]) { faixa(Z, CONC, W, 0, 0.55, 0.04); faixa(Z, CONC, W, 3.75, 0.28, 0.035); }
  for (const W of [WS, WE, WN, WO]) { faixa(Z, VERDE, W, 0, 1.5, 0.012, { dentro: true, r: 0.004, ini: T, fim: T }); faixa(Z, CONC, W, 3.75, 0.24, 0.03, { dentro: true, ini: T, fim: T }); }
  const zt = [-14.7, -20.1, -25.5];
  pilar(Z, CONC, WS, [0.3, 5.9, 11.5, 15.9, 23.0], { w: 0.44, sai: 0.1 }); pilar(Z, CONC, WE, zt.map((z) => ZS - z).concat([0.22, 21.78]), { w: 0.44, sai: 0.1 });
  pilar(Z, CONC, WE, zt.map((z) => ZS - z), { w: 0.4, sai: 0.18, dentro: true, h: 6.5 }); pilar(Z, CONC, WO, zt.map((z) => z - ZN), { w: 0.4, sai: 0.18, dentro: true, h: 6.5 });
  // telhado de duas águas com telhas translúcidas
  const y0 = H + 0.06, yc = H + R + 0.06, f = [[0.2, -28.8, 0.72, -27.8], [0.2, -23.2, 0.72, -22.2], [0.2, -17.8, 0.72, -16.8], [0.2, -12.2, 0.72, -11.2]];
  const des = (R / ((XF - X0) / 2)) * 0.35;
  agua(Z, ONDAV, CM, yc, XF + 0.35, y0 - des, ZN - 0.1, ZS + 0.3, f.map(([a, b, c, d]) => [a, b, c, d])); agua(Z, ONDAV, CM, yc, X0 - 0.1, y0 - des * 0.3, ZN - 0.1, ZS + 0.3, f);
  poe(Z, ZINCO, [de(CM - 0.02, yc + 0.05, ZN - 0.1, CM + 0.3, yc + 0.075, ZS + 0.3, 0.004).rotateAxis([0, 0, 1], -12, [CM, yc, 0]), de(CM - 0.3, yc + 0.05, ZN - 0.1, CM + 0.02, yc + 0.075, ZS + 0.3, 0.004).rotateAxis([0, 0, 1], 12, [CM, yc, 0])]);
  for (const z of zt) tesoura(Z, FERRO, z, X0 + T, XF - T, 6.2, R - 0.12, 10);
  const terc = []; for (const k of [-1, 1]) for (let i = 1; i <= 6; i++) { const q = i / 6.3, x = CM + k * q * ((XF - X0) / 2); terc.push(viga([x, yc - q * R - 0.12, ZN + T], [x, yc - q * R - 0.12, ZS - T], [0.06, 0.12])); }
  poe(Z, FERRO, terc);
  calha(Z, [XF + 0.42, ZN + 0.2], [XF + 0.42, ZS + 0.25], y0 - des - 0.05, [[XF + 0.42, -20.6, -0.2, 0], [XF + 0.42, -9.5, -0.2, 0]]);
  // colunas do meio
  for (const z of zt) { poe(Z, CONC, [cx(0.42, 6.2, 0.42, CM, 0, z, 0.03), cx(0.62, 0.35, 0.62, CM, 0, z, 0.03)]); poe(Z, FERROAM, [cx(0.45, 1.1, 0.45, CM, 0.4, z, 0.03)]); colide('concreto', cx(0.45, 6.2, 0.45, CM, 0, z, 0)); }
  // portão de correr, aberto, pendurado no trilho do lado de fora
  const gz = -22.9; poe(Z, PORTAOA, de(XF + 0.09, 0.06, gz - 1.95, XF + 0.13, 3.98, gz + 1.95, 0));
  poe(Z, FERRO, [de(XF + 0.07, 0.04, gz - 1.97, XF + 0.16, 0.14, gz + 1.97), de(XF + 0.07, 3.9, gz - 1.97, XF + 0.16, 4.0, gz + 1.97), de(XF + 0.07, 0.04, gz - 1.97, XF + 0.16, 4, gz - 1.89), de(XF + 0.07, 0.04, gz + 1.89, XF + 0.16, 4, gz + 1.97), de(XF + 0.05, 4.1, -29, XF + 0.19, 4.2, -20.8), de(XF + 0.09, 3.95, gz - 1.5, XF + 0.13, 4.14, gz - 1.42), de(XF + 0.09, 3.95, gz + 1.42, XF + 0.13, 4.14, gz + 1.5)]);
  colide('metal', de(XF, 0, gz - 1.97, XF + 0.16, 4, gz + 1.97, 0));
  // mezanino de aço no fundo, com escada
  const my = 3.05, m0 = -31.6 + 1.2 + 0, mz0 = ZN + T, mz1 = -27.3, mx0 = -31, mx1 = -18.6;
  const PL = pintado('#4d5a57', 'Chapa de piso', 0.45);
  laje(Z, { cima: PL, baixo: PL }, mx0, mz0, mx1, mz1, my, 0.05, [], { som: 'metal' });
  poe(Z, FERROAM, [perfilI([mx0, my - 0.17, mz1 - 0.06], [mx1, my - 0.17, mz1 - 0.06], 0.12, 0.22), ...[0, 0.25, 0.5, 0.75, 1].map((k) => { const x = lerp(mx0 + 0.07, mx1 - 0.07, k); return perfilI([x, my - 0.17, mz0], [x, my - 0.17, mz1 - 0.07], 0.1, 0.2); })]);
  for (const k of [0, 1 / 3, 2 / 3, 1]) { const x = lerp(mx0 + 0.1, mx1 - 0.1, k); poe(Z, FERROAM, [cx(0.14, my - 0.28, 0.14, x, 0, mz1 - 0.1, 0.01), cx(0.3, 0.02, 0.3, x, 0, mz1 - 0.1, 0.004)]); colide('metal', cx(0.16, my - 0.2, 0.16, x, 0, mz1 - 0.1, 0)); }
  escada(Z, PL, [mx1 - 0.75, mz1 + 5.1], [mx1 - 0.75, mz1], 0, my, 1.2, { metal: true, n: 17, viga: FERROAM });
  guarda(Z, FERROAM, [[mx0 + 0.04, my, mz0 + 0.1], [mx0 + 0.04, my, mz1 - 0.04], [mx1 - 1.42, my, mz1 - 0.04]]); guarda(Z, FERROAM, [[mx1 - 0.04, my, mz1 - 0.04], [mx1 - 0.04, my, mz0 + 0.1]]);
  guarda(Z, FERROAM, [[mx1 - 0.12, 0.1, mz1 + 5.0], [mx1 - 0.12, my, mz1]], { niveis: [0.95, 0.5], rodape: false }); guarda(Z, FERROAM, [[mx1 - 1.38, 0.1, mz1 + 5.0], [mx1 - 1.38, my, mz1]], { niveis: [0.95, 0.5], rodape: false });
  // chapa de cobertura no guarda-corpo: dá abrigo agachado
  for (const [a, b] of [[-30.2, -27.8], [-25.4, -22.6]]) { poe(Z, PORTAOA, de(a, my + 0.05, mz1 - 0.025, b, my + 1.02, mz1 - 0.005, 0)); colide('metal', de(a, my, mz1 - 0.05, b, my + 1.05, mz1, 0)); }
  chao(Z, PISOESC, X0 + T, ZN + T, XF - T, ZS - T, 0.002);
}
/* ---------- vestiário e túnel ---------- */
{
  const Z = 'Túnel', H = 4.1, X0 = -38, XF = -28, ZN = -9, ZS = 18, T = 0.3, M = { fora: OCRE, dentro: BRANCO, vao: CONC };
  const S = [[X0, ZS], [XF, ZS]], E = [[XF, ZS], [XF, ZN]], O = [[X0, ZN], [X0, ZS]];
  const ent = vao(...S, -33.2, ZS, 2.6, 2.7), beco = vao(...E, XF, 11.2, 1.5, 2.4), j = [[0, 15], [0, 7.4], [0, 2.4], [0, -4.2]].map(([, z]) => vao(...E, XF, z, 1.8, 0.75, 2.55));
  const WS = parede(Z, ...S, H, M, { t: T, vaos: [ent] }), WE = parede(Z, ...E, H, M, { t: T, ini: T, vaos: [beco, ...j] }), WO = parede(Z, ...O, H, M, { t: T, fim: T });
  j.forEach((v) => janela(Z, WE, v)); porta(Z, WS, ent, CONC, { larg: 0.2, sai: 0.05 }); porta(Z, WE, beco, FERRO, { folha: PORTAO, ferro: FERRO, lado: -1 });
  for (const W of [WS, WE]) { faixa(Z, VINHO, W, 0, 1.05, 0.025); capa(Z, CONC, W, { sai: 0.08, h: 0.12 }); }
  // paredes de dentro: salão, estreito e túnel até o armazém
  const mi = { fora: BRANCO, dentro: BRANCO, vao: CONC }, HI = 3.4, i = { t: 0.2 };
  const D1 = [[-28.3, 6.4], [-38 + T, 6.4]].map((q) => q), d1 = vao(...D1, -33.4, 6.4, 2.4, 2.6), A1 = parede(Z, ...D1, HI, mi, { ...i, vaos: [d1] }); porta(Z, A1, d1, CONC, { larg: 0.16, sai: 0.03 });
  const L1 = parede(Z, [-35.6, -9], [-35.6, 6.2], HI, mi, { ...i }), L2 = parede(Z, [-31.2, 6.2], [-31.2, -9], HI, mi, { ...i });
  // meia parede de armários no salão: quebra a linha de tiro
  const A2 = parede(Z, [-31.8, 13.6], [-37.7, 13.6], 2.35, { fora: azulejo, dentro: azulejo, vao: CONC }, { t: 0.2 }); capa(Z, CONC, A2, { sai: 0.02, h: 0.05 });
  // azulejo até 2,1 m em volta, com friso
  const az = (W, o = {}) => { faixa(Z, azulejo, W, 0, 2.1, 0.012, { r: 0, ...o }); faixa(Z, VINHO, W, 2.1, 0.09, 0.02, { r: 0.006, ...o }); };
  az(WS, { dentro: true, ini: T, fim: T, folga: 0.2 }); az(WE, { dentro: true, ini: T, fim: 11.9, folga: 0.12 }); az(WO, { dentro: true, ini: 15.7, fim: T }); az(A1, { folga: 0.16 }); az(L1, {}); az(L2, {});
  laje(Z, { cima: CONC, baixo: BRANCO, lado: CONC }, X0, ZN, XF, ZS, H + 0.001, 0.001, [], { col: false });
  laje(Z, { cima: CONC, baixo: BRANCO, lado: CONC }, X0 + T, ZN, XF - T, ZS - T, HI + 0.2, 0.2);
  chao(Z, PISOESC, X0 + T, ZN - 0.02, XF - T, ZS - T, 0.002);
}
/* ---------- oficina ---------- */
{
  const Z = 'Oficina', H = 6.8, X0 = -25, XF = -8, ZN = 0, ZS = 18, T = 0.3, CM = -16.5, R = 1.7, M = { fora: AZUL, dentro: BRANCO, vao: CONC };
  const S = [[X0, ZS], [XF, ZS]], E = [[XF, ZS], [XF, ZN]], N = [[XF, ZN], [X0, ZN]], O = [[X0, ZN], [X0, ZS]];
  const gs = vao(...S, -18.6, ZS, 3.6, 3.7), pe = vao(...E, XF, 14.6, 1.5, 2.4), pass = vao(...E, XF, 7.8, 1.5, 2.3, 3.6), pn = vao(...N, -21.4, ZN, 1.5, 2.4), po = vao(...O, X0, 12.4, 1.5, 2.4);
  const jm = [vao(...E, XF, 11.2, 2.2, 1.3, 1.25), vao(...E, XF, 2.6, 2.2, 1.3, 1.25)], jn = [vao(...N, -12.6, ZN, 2.8, 1.6, 1.3), vao(...N, -16.8, ZN, 2.2, 1.6, 1.3)], jo = [vao(...O, X0, 3.4, 2.6, 1.5, 3.6), vao(...O, X0, 8, 2.6, 1.5, 3.6)], js = [vao(...S, -11, ZS, 2.4, 1.6, 3.4)], je = [vao(...E, XF, 3, 2.4, 1.2, 4.6)];
  const WS = parede(Z, ...S, H, M, { t: T, vaos: [gs, ...js], empena: R }), WE = parede(Z, ...E, H, M, { t: T, ini: T, fim: T, vaos: [pe, pass, ...jm, ...je] }), WN = parede(Z, ...N, H, M, { t: T, vaos: [pn, ...jn], empena: R }), WO = parede(Z, ...O, H, M, { t: T, ini: T, fim: T, vaos: [po, ...jo] });
  janela(Z, WE, jm[0], { aberto: true, verga: true }); janela(Z, WE, jm[1], { quebra: 0.35, verga: true }); jn.forEach((v, i) => janela(Z, WN, v, { quebra: 0.3, verga: true })); jo.forEach((v) => janela(Z, WO, v, { verga: true })); js.forEach((v) => janela(Z, WS, v, { verga: true })); je.forEach((v) => janela(Z, WE, v, { verga: true }));
  porta(Z, WS, gs, CONC, { larg: 0.25, sai: 0.05 }); porta(Z, WE, pe, FERRO, { folha: PORTAO, ferro: FERRO, lado: 1 }); porta(Z, WE, pass, FERRO); porta(Z, WN, pn, FERRO, { folha: PORTAO, ferro: FERRO, lado: -1 }); porta(Z, WO, po, FERRO, { folha: PORTAO, ferro: FERRO, lado: 1 });
  for (const W of [WS, WE, WN, WO]) { faixa(Z, CINZAB, W, 0, 1.15, 0.022, { folga: 0.1 }); faixa(Z, CONC, W, 3.18, 0.26, 0.035, { folga: 0.1 }); faixa(Z, VERDE, W, 0, 1.6, 0.012, { dentro: true, ini: T, fim: T, r: 0.004, folga: 0.1 }); }
  for (const W of [WS, WN]) pilar(Z, CONC, W, [0.2, 16.8], { w: 0.4, sai: 0.07 }); for (const W of [WE, WO]) pilar(Z, CONC, W, [0.2, 6, 12.2, 17.8], { w: 0.4, sai: 0.07 });
  const y0 = H + 0.05, yc = H + R + 0.05, k = (R / 8.5) * 0.3, f = [[0.25, 2.6, 0.8, 3.6], [0.25, 8.6, 0.8, 9.6], [0.25, 14.4, 0.8, 15.4]];
  agua(Z, ONDAV, CM, yc, XF + 0.3, y0 - k, ZN - 0.3, ZS + 0.3, f); agua(Z, ONDAV, CM, yc, X0 - 0.3, y0 - k, ZN - 0.3, ZS + 0.3, f);
  poe(Z, ZINCO, [de(CM - 0.02, yc + 0.05, ZN - 0.3, CM + 0.3, yc + 0.075, ZS + 0.3, 0.004).rotateAxis([0, 0, 1], -11, [CM, yc, 0]), de(CM - 0.3, yc + 0.05, ZN - 0.3, CM + 0.02, yc + 0.075, ZS + 0.3, 0.004).rotateAxis([0, 0, 1], 11, [CM, yc, 0])]);
  for (const z of [5.8, 12]) tesoura(Z, FERRO, z, X0 + T, XF - T, 6.05, R - 0.1, 8);
  const terc = []; for (const s of [-1, 1]) for (let i = 1; i <= 5; i++) { const q = i / 5.3, x = CM + s * q * 8.5; terc.push(viga([x, yc - q * R - 0.1, ZN + T], [x, yc - q * R - 0.1, ZS - T], [0.05, 0.1])); } poe(Z, FERRO, terc);
  calha(Z, [XF + 0.37, ZN - 0.2], [XF + 0.37, ZS + 0.2], y0 - k - 0.05, [[XF + 0.37, 0.25, -0.22, 0], [XF + 0.37, 17.4, -0.22, 0]]); calha(Z, [X0 - 0.37, ZN - 0.2], [X0 - 0.37, ZS + 0.2], y0 - k - 0.05, [[X0 - 0.37, 5.4, 0.22, 0]]);
  // mezanino que recebe a passarela
  const my = 3.6, a0 = -12.6, z0 = 4.6, z1 = 10.6, xi = XF - T;
  laje(Z, { cima: PISOESC, baixo: BRANCO, lado: CONC }, a0, z0, xi, z1, my, 0.22);
  poe(Z, CONC, [de(a0, my - 0.5, z0, a0 + 0.24, my - 0.2, z1, 0.012), cx(0.28, my - 0.45, 0.28, a0 + 0.14, 0, z0 + 0.16, 0.02), cx(0.28, my - 0.45, 0.28, a0 + 0.14, 0, z1 - 0.16, 0.02)]);
  for (const z of [z0 + 0.16, z1 - 0.16]) colide('concreto', cx(0.28, my - 0.3, 0.28, a0 + 0.14, 0, z, 0));
  escada(Z, CONC, [a0 - 5.4, z1 - 0.65], [a0, z1 - 0.65], 0, my, 1.3, { n: 20 });
  guarda(Z, FERROAM, [[a0 + 0.05, my, z1 - 1.36], [a0 + 0.05, my, z0 + 0.05], [xi - 0.1, my, z0 + 0.05]]); guarda(Z, FERROAM, [[a0 + 0.05, my, z1 - 0.05], [xi - 0.1, my, z1 - 0.05]]);
  guarda(Z, FERROAM, [[a0 - 5.3, 0.1, z1 - 1.24], [a0, my, z1 - 1.24]], { niveis: [0.95, 0.5], rodape: false }); guarda(Z, FERROAM, [[a0 - 5.3, 0.1, z1 - 0.06], [a0, my, z1 - 0.06]], { niveis: [0.95, 0.5], rodape: false });
  chao(Z, PISOESC, X0 + T, ZN + T, XF - T, ZS - T, 0.002);
}
/* ---------- alfândega: dois andares ---------- */
{
  const Z = 'Alfândega', X0 = 9.5, XF = 28, ZN = -7, ZS = 14, T = 0.3, Y2 = 3.6, H = 7.3, M = { fora: CREME, dentro: BRANCO, vao: CONC };
  const S = [[X0, ZS], [XF, ZS]], E = [[XF, ZS], [XF, ZN]], N = [[XF, ZN], [X0, ZN]], O = [[X0, ZN], [X0, ZS]];
  const pm = vao(...O, X0, 11.6, 1.6, 2.5), pass = vao(...O, X0, 7.8, 1.5, 2.3, Y2), pc = vao(...E, XF, 8, 1.8, 2.5), pi = vao(...N, 23.9, ZN, 1.3, 2.3, Y2);
  const jnA = [15.4, 18.2, 21].map((x) => vao(...N, x, ZN, 1.7, 1.35, Y2 + 0.95)), jnB = [16.4, 20.6, 25.6].map((x) => vao(...N, x, ZN, 1.7, 1.1, 1.9)), jeA = [vao(...E, XF, -2.6, 1.7, 1.35, Y2 + 0.95), vao(...E, XF, 4.6, 1.7, 1.35, Y2 + 0.95), vao(...E, XF, 10.6, 1.7, 1.35, Y2 + 0.95)], jeB = [vao(...E, XF, 11.6, 1.9, 1.3, 1.1)], joA = [vao(...O, X0, -3.6, 1.7, 1.35, Y2 + 0.95), vao(...O, X0, 1.6, 1.7, 1.35, Y2 + 0.95), vao(...O, X0, 11.6, 1.7, 1.35, Y2 + 0.95)], joB = [vao(...O, X0, 6.6, 1.9, 1.3, 1.1)];
  const jsA = [13, 18.7, 24.4].map((x) => vao(...S, x, ZS, 1.7, 1.35, Y2 + 0.95)), jsB = [16, 21.6].map((x) => vao(...S, x, ZS, 2.0, 1.3, 1.2));
  const WS = parede(Z, ...S, H, M, { t: T, vaos: [...jsA, ...jsB] }), WE = parede(Z, ...E, H, M, { t: T, ini: T, fim: T, vaos: [pc, ...jeA, ...jeB] }), WN = parede(Z, ...N, H, M, { t: T, vaos: [pi, ...jnA, ...jnB] }), WO = parede(Z, ...O, H, M, { t: T, ini: T, fim: T, vaos: [pm, pass, ...joA, ...joB] });
  janela(Z, WN, jnA[0], { aberto: true, verga: true }); janela(Z, WN, jnA[1], { verga: true, quebra: 0.25 }); janela(Z, WN, jnA[2], { aberto: true, verga: true }); jnB.forEach((v) => janela(Z, WN, v, { verga: true, quebra: 0.05 }));
  janela(Z, WE, jeA[0], { aberto: true, verga: true }); [jeA[1], jeA[2]].forEach((v) => janela(Z, WE, v, { verga: true })); jeB.forEach((v) => janela(Z, WE, v, { verga: true, quebra: 0.4 })); joA.forEach((v) => janela(Z, WO, v, { verga: true })); joB.forEach((v) => janela(Z, WO, v, { verga: true, quebra: 0.4 })); [...jsA, ...jsB].forEach((v) => janela(Z, WS, v, { verga: true, quebra: 0.08 }));
  porta(Z, WO, pm, CONC, { larg: 0.2, sai: 0.05 }); porta(Z, WO, pass, FERRO); porta(Z, WE, pc, CONC, { larg: 0.2, sai: 0.05 }); porta(Z, WN, pi, FERRO, { folha: PORTAO, ferro: FERRO, lado: -1 });
  for (const W of [WS, WE, WN, WO]) { faixa(Z, VINHO, W, 0, 1.0, 0.03, { folga: 0.2 }); faixa(Z, CONC, W, 3.3, 0.3, 0.06, { folga: 0.09 }); faixa(Z, CONC, W, H - 0.35, 0.22, 0.1); }
  for (const W of [WS, WN]) pilar(Z, CONC, W, [0.24, 18.26], { w: 0.48, sai: 0.075 }); for (const W of [WE, WO]) pilar(Z, CONC, W, [0.24, 20.76], { w: 0.48, sai: 0.075 });
  // platibanda e laje de cobertura
  const P = (a, b, i = 0) => { const W = parede(Z, a, b, 0.75, { fora: CREME, dentro: CREME, vao: CREME }, { y: H, t: 0.2, ini: i, fim: i }); capa(Z, CONC, W, { sai: 0.05, h: 0.09 }); };
  P(...S); P(...N); P(...E, 0.2); P(...O, 0.2);
  laje(Z, { cima: CONC, baixo: BRANCO }, X0 + 0.1, ZN + 0.1, XF - 0.1, ZS - 0.1, H + 0.05, 0.25);
  // piso do segundo andar com o vão da escada; saguão embaixo, escritório e corredor em cima
  const x2 = 14.5, ze = 3.9;
  laje(Z, { cima: ladrilho, baixo: BRANCO, lado: CONC }, X0 + T, ZN + T, XF - T, ZS - T, Y2, 0.26, [[12.75, 7.2, 14.45, 12.9]]);
  const mi = { fora: BRANCO, dentro: BRANCO, vao: CONC }, c = { t: 0.18 };
  // térreo: fecha o depósito do norte
  const T1 = parede(Z, [XF - T, ze], [X0 + T, ze], Y2 - 0.26, mi, c); T1.zona = 1;
  // em cima: corredor do lado do meio e parede do escritório
  const pe2 = vao([XF - T, ze], [X0 + T, ze], 11.4, ze, 1.5, 2.25), T2 = parede(Z, [XF - T, ze], [X0 + T, ze], H - 0.2 - Y2, mi, { ...c, y: Y2, vaos: [pe2] }); porta(Z, T2, pe2, FERRO);
  const T3 = parede(Z, [x2 + 0.18, ZS - T], [x2 + 0.18, ze], H - 0.2 - Y2, mi, { ...c, y: Y2 });
  // meia divisória do escritório
  const T4 = parede(Z, [19.6, ze - 0.18], [19.6, -1.6], H - 0.2 - Y2, mi, { ...c, y: Y2 });
  for (const W of [T1]) { faixa(Z, VERDE, W, 0, 1.3, 0.012, { dentro: true, r: 0.004 }); }
  const bar = (W, y, o) => faixa(Z, VERDE, W, y, 1.25, 0.012, { dentro: true, r: 0.004, folga: 0.1, ...o });
  bar(WS, 0, { ini: T, fim: T }); bar(WE, 0, { ini: T, fim: 10.9 }); bar(WO, 0, { ini: 10.9, fim: T }); bar(WN, Y2, { ini: T, fim: T }); bar(WE, Y2, { ini: 10.3, fim: T }); bar(WO, Y2, { ini: T, fim: T });
  for (const W of [T2, T3, T4]) { faixa(Z, VERDE, W, Y2, 1.25, 0.012, { r: 0.004, folga: 0.1 }); faixa(Z, VERDE, W, Y2, 1.25, 0.012, { r: 0.004, folga: 0.1, dentro: true }); }
  escada(Z, CONC, [13.6, 12.8], [13.6, 7.2], 0, Y2, 1.6, { n: 20 });
  // parede baixa que protege o vão e corrimão
  guarda(Z, FERROAM, [[12.7, Y2, 7.3], [12.7, Y2, 12.95], [14.4, Y2, 12.95]]);
  guarda(Z, FERROAM, [[12.84, 0.1, 12.75], [12.84, Y2 - 0.05, 7.25]], { niveis: [0.95, 0.5], rodape: false });
  // colunas do saguão
  for (const x of [18.6, 23.2]) { poe(Z, CONC, [cx(0.38, Y2 - 0.26, 0.38, x, 0, 9, 0.03)]); poe(Z, VERDE, cx(0.4, 1.3, 0.4, x, 0, 9, 0.03)); colide('concreto', cx(0.4, Y2 - 0.26, 0.4, x, 0, 9, 0)); }
  chao(Z, ladrilho, X0 + T, ze, XF - T, ZS - T, 0.002);
  // escada de fora, do pátio A para o escritório
  const pl = 1.5, FX = 23.9; laje('Pátio A', { cima: pintado('#4d5a57', 'Chapa de piso', 0.45) }, FX - 0.9, ZN - pl, FX + 0.9, ZN - 0.03, Y2, 0.05, [], { som: 'metal' });
  escada('Pátio A', pintado('#4d5a57', 'Chapa de piso', 0.45), [FX - 6.5, ZN - pl / 2 - 0.02], [FX - 0.9, ZN - pl / 2 - 0.02], 0, Y2, 1.25, { metal: true, n: 20, viga: FERROAM });
  poe('Pátio A', FERROAM, [perfilI([FX - 0.9, Y2 - 0.14, ZN - pl + 0.05], [FX + 0.9, Y2 - 0.14, ZN - pl + 0.05], 0.1, 0.18), perfilI([FX - 0.85, Y2 - 0.14, ZN - pl], [FX - 0.85, Y2 - 0.14, ZN - 0.02], 0.1, 0.18), perfilI([FX + 0.85, Y2 - 0.14, ZN - pl], [FX + 0.85, Y2 - 0.14, ZN - 0.02], 0.1, 0.18), cx(0.12, Y2 - 0.23, 0.12, FX + 0.83, 0, ZN - pl + 0.07, 0.01), cx(0.12, Y2 - 0.23, 0.12, FX - 0.83, 0, ZN - pl + 0.07, 0.01)]);
  for (const s of [-1, 1]) colide('metal', cx(0.14, Y2 - 0.1, 0.14, FX + s * 0.83, 0, ZN - pl + 0.07, 0));
  guarda('Pátio A', FERROAM, [[FX - 0.86, Y2, ZN - pl + 0.04], [FX + 0.86, Y2, ZN - pl + 0.04], [FX + 0.86, Y2, ZN - 0.08]]); guarda('Pátio A', FERROAM, [[FX - 6.4, 0.1, ZN - pl + 0.09], [FX - 0.86, Y2, ZN - pl + 0.09]], { niveis: [0.95, 0.5], rodape: false });
}
/* ---------- passarela sobre o meio ---------- */
{
  const Z = 'Meio', y = 3.6, x0 = -8, x1 = 9.5, z0 = 6.9, z1 = 8.7, PL = pintado('#4d5a57', 'Chapa de piso', 0.45), AZP = pintado('#3a5a73', 'Tinta azul de ponte', 0.55);
  laje(Z, { cima: PL }, x0, z0, x1, z1, y, 0.03, [], { col: false }); colide('metal', de(x0, y - 0.3, z0, x1, y, z1, 0));
  poe(Z, AZP, [perfilI([x0, y - 0.21, z0 + 0.09], [x1, y - 0.21, z0 + 0.09], 0.16, 0.36), perfilI([x0, y - 0.21, z1 - 0.09], [x1, y - 0.21, z1 - 0.09], 0.16, 0.36), ...Array.from({ length: 9 }, (_, i) => perfilI([lerp(x0, x1, (i + 0.5) / 9), y - 0.12, z0 + 0.1], [lerp(x0, x1, (i + 0.5) / 9), y - 0.12, z1 - 0.1], 0.08, 0.16))]);
  for (const z of [z0 + 0.03, z1 - 0.03]) guarda(Z, FERROAM, [[x0 + 0.05, y, z], [x1 - 0.05, y, z]], { gap: 1.75 });
  // chapas presas ao guarda-corpo: metade da ponte tem proteção
  for (const [a, b, z] of [[-6.3, -2.8, z0 - 0.01], [2.45, 5.95, z0 - 0.01], [-2.8, 0.7, z1 + 0.01], [4.2, 7.7, z1 + 0.01]]) { poe(Z, ONDA, de(a, y + 0.04, z - 0.008, b, y + 1.04, z + 0.008, 0)); colide('metal', de(a, y, z - 0.03, b, y + 1.05, z + 0.03, 0)); }
}
/* ---------- plataforma de carga entre o meio e o pátio A ---------- */
{
  const Z = 'Meio', y = 1.2;
  // do lado do meio: escada e rampa; dentro do pátio: plataforma com queda
  poe(Z, CONC, [de(10.6, 0, -16.6, 13.02, y, -12.8, 0.03)]); colide('concreto', de(10.6, 0, -16.6, 13.05, y, -12.8, 0));
  escada(Z, CONC, [8.55, -15.6], [10.6, -15.6], 0, y, 1.9, { n: 7 });
  const rampa = extrudeShape(shape([[0, 0], [3.9, 0], [3.9, y], [0, 0.02]]), 1.35).rotate(0, 90, 0).move(11.35, 0, -8.9); // sobe para o norte
  poe(Z, PISOESC, rampa); colide('concreto', rampa);
  poe(Z, FERROAM, [de(10.58, y - 0.12, -16.62, 10.66, y + 0.01, -16.55), de(10.56, y - 0.1, -14.6, 10.62, y + 0.012, -12.78, 0.01)]);
  guarda(Z, FERROAM, [[10.66, y, -14.55], [10.66, y, -12.86]]);
  const A = 'Pátio A'; poe(A, CONC, de(13.0, 0, -17.2, 16.6, y, -12.4, 0.03)); colide('concreto', de(12.95, 0, -17.2, 16.6, y, -12.4, 0));
  poe(A, FERROAM, [de(16.53, y - 0.14, -17.22, 16.63, y + 0.01, -12.38, 0.01)]); escada(A, CONC, [14.6, -19.3], [14.6, -17.2], 0, y, 1.8, { n: 7 });
}
/* ---------- pisos ---------- */
const PEDRA = paralelo, TERRA = terra, ASF = asfalto, BRITA = brita;
chao('Piso', PISO, -14.7, -31, 13.3, -20);
chao('Piso', PISO, 13.3, -31, 38, -7);
chao('Piso', PEDRA, 28, -7, 38, 14); chao('Piso', PEDRA, 12, 14, 38, 31);
chao('Piso', ASF, -12, 21, 12, 31); chao('Piso', ASF, -38, 18, -12, 31); chao('Piso', ASF, -12, 18, -2.2, 21);
chao('Piso', PISO, -28, 0, -25, 18);
chao('Piso', TERRA, -28, -9, -8, 0);
// meio: asfalto dos lados e calçamento de pedra com os trilhos embutidos
chao('Piso', ASF, -8, -20, -2.2, 18); chao('Piso', ASF, 2.2, -20, 13.3, -7); chao('Piso', ASF, 2.2, -7, 9.5, 14); chao('Piso', ASF, 2.2, 14, 12, 21); chao('Piso', ASF, -14.7, -20, -8, -9);
chao('Piso', PEDRA, -2.2, -20, 2.2, 21);
colide('concreto', box(76.7, 0.5, 62.7).move(0, -0.25, 0));
// guias rentes entre um piso e outro, e soleiras dos portões
{
  const g = (x0, z0, x1, z1) => poe('Piso', CONC, de(x0, -0.05, z0, x1, 0.012, z1, 0.006));
  for (const x of [-2.2, 2.2]) g(x - 0.07, -19.85, x + 0.07, 20.85);
  g(-3.8, -20.32, 3.8, -19.98); g(-4.2, 20.98, 4.2, 21.32); g(11.98, 23.6, 12.32, 28); g(-12.32, 23.6, -11.98, 28); g(12.98, -28.5, 13.32, -23.5); g(31.4, -7.32, 36, -6.98); g(-8.32, -6.55, -7.98, -3.45); g(-28.02, -0.12, -25, 0.12); g(-28.02, 17.88, -25, 18.12);
  // passeio de concreto em volta das construções, com o chanfro da guia
  const p = (x0, z0, x1, z1) => poe('Piso', PISOESC, de(x0, -0.05, z0, x1, 0.03, z1, 0.015));
  p(8.85, -4.8, 9.5, 10.6); p(8.85, 12.6, 9.5, 14); p(-8, 0.1, -7.4, 13.6); p(-8, 15.5, -7.4, 18.2); p(28, 0, 28.6, 6.9); p(28, 9.1, 28.6, 14.6); p(12.5, 14, 28.6, 14.6); p(-24.6, -0.6, -22.3, 0); p(-20.5, -0.6, -8, 0); p(-14.6, -20, -14, -13.6);
  // caminho de placas no quintal
  const r = rng(5); for (let i = 0; i < 9; i++) poe('Piso', PISOESC, box(1.1, 0.09, 1.1, { round: 0.02, roundSeg: 1 }).rotate(r.range(-1, 1), r.range(-5, 5), r.range(-1, 1)).move(-9.4 - i * 1.32, 0.0, -4.9 + 0.25 * Math.sin(i * 0.9)));
  for (let i = 0; i < 3; i++) poe('Piso', PISOESC, box(1.1, 0.09, 1.1, { round: 0.02, roundSeg: 1 }).rotate(0, r.range(-5, 5), 0).move(-21.4, 0.0, -3.7 + i * 1.32));
  // trilhos: boleto rente ao piso e canal da roda
  for (const x of [-0.8, 0.8]) { poe('Piso', FERRO, [de(x - 0.036, -0.1, -20, x + 0.036, 0.018, 21, 0.006)]); poe('Piso', preto, de(x + (x < 0 ? 0.036 : -0.096), -0.1, -20, x + (x < 0 ? 0.096 : -0.036), 0.004, 21, 0)); }
  // canaletas com grelha
  for (const [x0, z0, x1, z1] of [[-7.3, -19, -7.05, 17], [13.7, -30.6, 13.95, -28.8], [37.3, -30.5, 37.55, 30.4]]) {
    const n = Math.round((z1 - z0) / 0.05), B = []; poe('Piso', preto, de(x0, -0.1, z0, x1, 0.003, z1, 0));
    B.push(de(x0 - 0.03, -0.05, z0, x0, 0.012, z1, 0), de(x1, -0.05, z0, x1 + 0.03, 0.012, z1, 0)); for (let i = 0; i <= Math.min(n, 1400); i += 1) B.push(plane(x1 - x0, 0.022).move((x0 + x1) / 2, 0.0105, z0 + i * 0.05)); poe('Piso', FERRO, B);
  }
  // tampas de bueiro
  for (const [x, z] of [[5.2, 3.5], [-5.1, 16.8], [25, 22], [-24, 24.6], [30, -9.2], [-5, -17], [5, 25]]) { const T = [cylinder(0.31, 0.02, { segments: 28, bevel: 0.003 }).move(x, 0.006, z), lathe([[0.32, 0.0], [0.32, 0.013], [0.375, 0.013], [0.375, 0]], { segments: 28 }).move(x, 0, z)]; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j < 11) T.push(box(0.045, 0.005, 0.045).move(x + i * 0.08, 0.018, z + j * 0.08)); poe('Piso', FERRO, T); }
}
/* ---------- objetos repetidos ---------- */
const LAMPADAS = []; // [x, y, z, tipo]
/** objeto que se repete: monta(p) recebe um saco por material; lugares = [x, y, z, giro]; col = [[tipo, malha], …] */
const objeto = (nome, monta, lugares, col = []) => {
  if (!lugares.length) return;
  const S = new Map(), p = (m, q) => { const k = m.spec.name; if (!S.has(k)) S.set(k, { m, L: [] }); S.get(k).L.push(join([q].flat()).regroup(() => '')); };
  const L = lugares.map(([x, y, z, g = 0]) => { const a = (g * Math.PI) / 180; return { p: [x, y, z], n: [0, 1, 0], t: [Math.cos(a), 0, -Math.sin(a)], face: -1, i: 0, r: 0.5 }; });
  monta(p); const G = group(nome, { instances: L });
  for (const [k, { m, L: Q }] of S) add(nome + ' · ' + k, join(Q), m, { parent: G });
  for (const [x, y, z, g = 0] of lugares) for (const [t, q] of col) colide(t, q.rotate(0, g, 0).move(x, y, z));
};
const poly = (P, s = 1) => shape(P.map(([x, y]) => [x * s, y]));
const roda = (r, w, dupla) => { // eixo em x
  const pn = lathe([[r * 0.56, -w / 2 + 0.012], [r * 0.6, -w / 2], [r * 0.93, -w / 2], [r, -w * 0.36], [r, -w * 0.13], [r - 0.012, -w * 0.12], [r - 0.012, -w * 0.05], [r, -w * 0.04], [r, w * 0.04], [r - 0.012, w * 0.05], [r - 0.012, w * 0.12], [r, w * 0.13], [r, w * 0.36], [r * 0.93, w / 2], [r * 0.6, w / 2], [r * 0.56, w / 2 - 0.012]], { segments: 28 }).rotate(0, 0, 90);
  const ar = lathe([[0.001, 0.02], [r * 0.2, 0.02], [r * 0.24, -0.02], [r * 0.42, -0.035], [r * 0.5, 0.0], [r * 0.57, w * 0.42], [r * 0.6, w * 0.42], [r * 0.57, -w * 0.42], [0.001, -w * 0.3]].map(([a, b]) => [a, b]), { segments: 24 }).rotate(0, 0, -90);
  return [pn, ar];
};
const papelao = mat({ color: '#a07c53', rough: 0.9 }).name('Papelão').glsl(`vec2 q=P.xy; float n=fbm(vec3(q*9.0,1.0),4), m=fbm(vec3(q*1.8,4.0),4), g=noise(vec3(q.x*30.0,q.y*600.0,2.0)); s.color=vec3(0.35,0.225,0.125)*(0.9+0.16*m+0.1*n+0.06*g); s.color=mix(s.color,vec3(0.2,0.13,0.08),smoothstep(0.1,0.6,m+0.3*n)*0.4); s.height=n*0.0006+g*0.00006; s.rough=0.88;`).tile(1);
const PINUS = madeira('#a9824f', 'Pinus', 0.5), VELHA = madeira('#7c6348', 'Madeira velha', 0.85), COMP = madeira('#7a5b3c', 'Compensado', 0.35);
const CORC = { vermelho: '#8c3226', azul: '#27527d', verde: '#3d6b53', laranja: '#b3591f', cinza: '#8c9192', amarelo: '#b88a22' };
const TINTA = Object.fromEntries(Object.entries(CORC).map(([k, c]) => [k, pintado(c, 'Tinta ' + k, 0.55)]));
const BRTX = pintado('#c9c9c2', 'Tinta branca', 0.4), AZUX = pintado('#2f5a8a', 'Azul de prateleira', 0.35), LARX = pintado('#c0601c', 'Laranja de prateleira', 0.35), MAQ = pintado('#5f7a68', 'Verde de máquina', 0.45), ARMC = pintado('#7d8a8c', 'Aço de armário', 0.4);
const luzFria = luz('#e9f3ff', 5), luzQuente = luz('#ffd9a0', 6);

/* contêiner ISO: comprimento em x, porta em +x */
const conteiner = (Lc, tinta, o = {}) => (p) => {
  const H = 2.591, W = 2.438, q = 0.278, c = tinta, w2 = W / 2;
  const onda = (L, d) => { const n = Math.round(L / q), k = L / n, F = []; for (let i = 0; i < n; i++) { const x = -L / 2 + i * k; F.push([x, 0], [x + k * 0.26, 0], [x + k * 0.5, -d], [x + k * 0.76, -d]); } F.push([L / 2, 0]); return F; };
  const chapa = (L, d, h) => { const F = onda(L, d), B = F.map(([x, y]) => [x, y - 0.006]).reverse(); return extrudeShape(shape([...B, ...F].reverse()), h, { axis: 'y' }).center({ x: false, y: 'min', z: false }); };
  const Li = Lc - 0.3, lado = chapa(Li, 0.036, H - 0.3);
  // chapa vem com a onda em -z..0; de um lado é girada
  p(c, [lado.rotate(0, 180, 0).move(0, 0.17, -w2 + 0.02), lado.move(0, 0.17, w2 - 0.02)]);
  if (!o.vazado) p(c, chapa(W - 0.3, 0.036, H - 0.3).rotate(0, -90, 0).move(-Lc / 2 + 0.03, 0.17, 0));
  // teto
  p(c, extrudeShape(shape([...onda(Li, 0.02).map(([x, y]) => [x, y - 0.008]).reverse(), ...onda(Li, 0.02)].reverse()), W - 0.14).move(0, H - 0.02, 0));
  const G = [], b = (x0, y0, z0, x1, y1, z1, r = 0.006) => G.push(de(x0, y0, z0, x1, y1, z1, r)), X = Lc / 2;
  for (const s of [-1, 1]) { b(-X + 0.16, 0.02, s * (w2 - 0.05), X - 0.16, 0.18, s * w2); b(-X + 0.16, H - 0.14, s * (w2 - 0.06), X - 0.16, H - 0.015, s * w2); for (const t of [-1, 1]) b(t * X, 0.1, s * w2, t * (X - 0.12), H - 0.1, s * (w2 - 0.13)); }
  for (const t of [-1, 1]) { b(t * X, 0.02, -w2 + 0.16, t * (X - 0.08), 0.17, w2 - 0.16); b(t * X, H - 0.15, -w2 + 0.16, t * (X - 0.08), H - 0.015, w2 - 0.16); }
  p(c, G);
  // cantoneiras fundidas com os furos
  const Q = []; for (const t of [-1, 1]) for (const s of [-1, 1]) for (const y of [0, H - 0.118]) Q.push(de(t * (X + 0.004), y, s * (w2 + 0.004), t * (X - 0.178), y + 0.118, s * (w2 - 0.162), 0.012)); p(c, Q);
  const Fu = []; for (const t of [-1, 1]) for (const s of [-1, 1]) for (const y of [0.059, H - 0.059]) Fu.push(cylinder(0.024, 0.003, { segments: 12 }).scale(1, 1, 1.6).rotate(90, 0, 0).move(t * (X - 0.089), y, s * (w2 + 0.0045)), cylinder(0.024, 0.003, { segments: 12 }).scale(1, 1, 1.6).rotate(0, 0, 90).move(t * (X + 0.0045), y, s * (w2 - 0.08))); p(preto, Fu);
  // assoalho de compensado
  p(COMP, de(-X + 0.05, 0.13, -w2 + 0.06, X - 0.05, 0.16, w2 - 0.06, 0));
  // portas
  const folha = (s) => { const L = [], D = w2 - 0.08; const M = [de(0, 0.18, 0, 0.045, H - 0.16, s * D, 0.004)]; for (let i = 0; i < 4; i++) M.push(de(0.045, 0.27 + i * 0.53, s * 0.1, 0.062, 0.27 + i * 0.53 + 0.34, s * (D - 0.1), 0.012)); L.push([c, M]);
    const F = []; for (const k of [0.3, 0.72]) { const z = s * D * k; F.push(cano(0.017, H - 0.3, 0.085, 0.13, z, { segments: 10 })); for (const y of [0.32, 1.25, 2.2]) F.push(de(0.06, y, z - 0.035, 0.1, y + 0.05, z + 0.035, 0.004)); F.push(de(0.09, 0.98 + k * 0.12, z - 0.012, 0.115, 1.02 + k * 0.12, z + s * 0.36, 0.006)); } for (const y of [0.35, 1.0, 1.65, 2.25]) F.push(cano(0.016, 0.12, 0.055, y - 0.06, s * (D + 0.005), { segments: 8 })); L.push([FERRO, F]); return L; };
  const fechada = (s) => { for (const [m, L] of folha(s)) p(m, L.map((k) => k.move(X - 0.075, 0, 0))); };
  // aberta: gira na dobradiça e encosta por fora da lateral; k = 1 na ponta +x, -1 na outra
  const aberta = (s, k, g) => { for (const [m, L] of folha(s)) p(m, L.map((q) => { const r = q.move(0, 0, -s * (w2 - 0.08)).rotate(0, -s * g, 0).move(X + 0.02, 0, s * (w2 + 0.07)); return k > 0 ? r : r.rotate(0, 180, 0); })); };
  for (const s of [-1, 1]) { if (!o.vazado && !o.aberto) fechada(s); else aberta(s, 1, s > 0 ? 264 : 258); if (o.vazado) aberta(s, -1, s > 0 ? 261 : 266); }
};
const colCont = (Lc, o = {}) => { const H = 2.591, w2 = 1.219, X = Lc / 2; return o.vazado || o.aberto ? [['metal', de(-X, 0, w2 - 0.07, X, H, w2, 0)], ['metal', de(-X, 0, -w2, X, H, -w2 + 0.07, 0)], ['metal', de(-X, H - 0.08, -w2, X, H, w2, 0)], ['madeira', de(-X, 0, -w2, X, 0.16, w2, 0)], ...(o.vazado ? [] : [['metal', de(-X, 0, -w2, -X + 0.07, H, w2, 0)]])] : [['metal', de(-X, 0, -w2, X, H, w2, 0)]]; };
const H20 = 2.591, D20 = 6.058, D40 = 12.192;
objeto('Contêiner 40 azul', conteiner(D40, TINTA.azul), [[26.6, 0, -29.15, 180]], colCont(D40));
objeto('Contêiner 20 vermelho', conteiner(D20, TINTA.vermelho), [[23.4, H20, -29.1, 0], [-6.55, 0, 11.6 - 24, 90]], colCont(D20));
objeto('Contêiner 20 verde', conteiner(D20, TINTA.verde), [[19.4, 0, -21.2, 90], [36.4, H20, -20.6, -90]], colCont(D20));
objeto('Contêiner 20 laranja', conteiner(D20, TINTA.laranja), [[36.4, 0, -20.4, 90], [24.4, 0, 21.6, 10]], colCont(D20));
objeto('Contêiner 20 aberto', conteiner(D20, TINTA.cinza, { vazado: true }), [[29.2, 0, -10.6, 0]], colCont(D20, { vazado: true }));
objeto('Contêiner 20 azul', conteiner(D20, TINTA.azul), [[36.45, 0, -0.4, 90], [31.6, 0, 28.9, 180], [31.9, H20, 28.8, 178]], colCont(D20));
objeto('Contêiner 20 amarelo', conteiner(D20, TINTA.amarelo), [[18.2, 0, 28.9, 0]], colCont(D20));

/* caixote de madeira */
const caixote = (w, h, d) => (p) => {
  const t = 0.022, m = 0.1, G = [], K = [], face = (W, Hh, lv) => {
    const n = Math.max(3, Math.round(W / 0.17)), a = W / n; for (let i = 0; i < n; i++) K.push(lv(de(-W / 2 + i * a + 0.003, 0.01, -t, -W / 2 + (i + 1) * a - 0.003, Hh - 0.01, 0, 0)));
    G.push(lv(de(-W / 2, 0, 0, W / 2, m, t, 0.004)), lv(de(-W / 2, Hh - m, 0, W / 2, Hh, t, 0.004)), lv(de(-W / 2, m, 0, -W / 2 + m, Hh - m, t, 0.004)), lv(de(W / 2 - m, m, 0, W / 2, Hh - m, t, 0.004)));
    const dx = W / 2 - m, L = Math.hypot(2 * dx, Hh - 2 * m) - 0.02, an = (Math.atan2(Hh - 2 * m, 2 * dx) * 180) / Math.PI; G.push(lv(box(L, m * 0.95, t * 0.9).rotate(0, 0, an).move(0, Hh / 2, t * 0.45)));
  };
  for (const g of [0, 180]) face(w, h, (q) => q.move(0, 0, d / 2 - t).rotate(0, g, 0)); for (const g of [90, 270]) face(d - 2 * t, h, (q) => q.move(0, 0, w / 2 - t).rotate(0, g, 0));
  face(w - 2 * t, d - 2 * t, (q) => q.rotate(-90, 0, 0).move(0, h - t, d / 2 - t));
  p(PINUS, K); p(VELHA, G);
};
const caixa3 = (w, h, d) => [['madeira', cx(w, h, d, 0, 0, 0, 0)]];
/* ---------- carga e cobertura ---------- */
objeto('Caixote grande', caixote(1.2, 1.2, 1.2), [
  // pátio A: pilha do ponto da bomba
  [26.4, 0, -17.6, 3], [27.65, 0, -17.4, -4], [26.9, 1.2, -17.5, 12], [22.7, 0, -14.6, 8],
  // armazém
  [-30.6, 0, -19.6, 4], [-30.4, 0, -18.35, -3], [-30.5, 1.2, -19.1, 9], [-36.6, 0, -12.6, 5], [-18.2, 0, -11.0, 2], [-36.7, 0, -25.2, -4],
  // meio
  [5.6, 0, 13.6, 6], [4.35, 0, 13.9, -5], [-6.9, 0, -18.6, 3], [8.3, 0, -18.9, 4], [-5.2, 0, -7.6, 8],
  // cais e bases
  [29.0, 0, 3.4 + 0.9, 3], [35.2, 0, 10.6, 12], [-9.6, 0, 23.2, 7], [-8.35, 0, 23.4, -3], [9.4, 0, 28.6, 4], [-12.8, 0, -23, 3], [-12.7, 0, -24.3, -5], [6.5, 0, -29.6, 6],
  // oficina e pátio oeste
  [-10.2, 0, 1.4, 4], [-22.8, 0, 16.2, 5], [-20.6, 0, 27.4, 20], [-35.8, 0, 22.4, -8], [-26.2, 0, 20.2, 4],
], caixa3(1.2, 1.2, 1.2));
objeto('Caixote baixo', caixote(1.0, 0.72, 1.0), [
  [-20.4, 0, -8.35, 4], [-21, 0, -10.0, -6], [2.45, 0, -0.6, 3], [-2.45, 0, -0.4, -4], [24.9, 0, -16.5, 14], [28.7, 0, -18.7, -9], [-29.2, 0, -17.6, 12], [15.8, 0, -13.2 + 0.9, 90], [21.6, 0, -15.4, -14], [6.8, 0, 13.4, 9], [-12.6, 0, -21.9, 9], [33.9, 0, 10.2, -8], [-23.5, 0, 14.9, 3], [-36.8, 0, -11.2, 11], [12.2, 3.6, -4.2, 6], [17.6, 3.6, 2.8, -5],
], caixa3(1.0, 0.72, 1.0));
objeto('Caixote comprido', caixote(2.4, 1.1, 1.0), [
  [-24.2, 0, -12.4, 0], [30.2, 0, -21.4, 78], [36.9, 0, 5.4, 90], [-4.9, 0, 9.4, 90], [-14.2, 0, 14.6, 90], [-31.0, 0, 26.6, 24], [-17.0, 0, -21.4, 90], [2.0, 0, 29.6, 0],
], caixa3(2.4, 1.1, 1.0));
/* tambor de 200 litros */
const tambor = (m) => (p) => {
  const r = 0.29, h = 0.88, B = [[0.001, 0.012], [r - 0.03, 0.012], [r - 0.024, 0], [r + 0.003, 0], [r + 0.005, 0.012], [r - 0.004, 0.02]]; for (const y of [0.29, 0.59]) B.push([r - 0.004, y - 0.02], [r + 0.006, y - 0.007], [r + 0.006, y + 0.007], [r - 0.004, y + 0.02]);
  B.push([r - 0.004, h - 0.02], [r + 0.005, h - 0.012], [r + 0.003, h], [r - 0.022, h], [r - 0.028, h - 0.016], [0.001, h - 0.016]); p(m, lathe(B, { segments: 26 })); p(FERRO, [cylinder(0.035, 0.014, { segments: 14, bevel: 0.003 }).move(0.19, h - 0.01, 0), cylinder(0.018, 0.012, { segments: 12, bevel: 0.002 }).move(-0.2, h - 0.01, 0)]);
};
const colT = [['metal', cylinder(0.29, 0.88, { segments: 8 }).move(0, 0.44, 0)]];
const TAZ = pintado('#2b4f7a', 'Tambor azul', 0.6, { w: 2, by: 'st' }), TVE = pintado('#8a2f22', 'Tambor vermelho', 0.75, { w: 2, by: 'st' }), TCI = pintado('#5d6a5b', 'Tambor verde', 0.7, { w: 2, by: 'st' });
objeto('Tambor azul', tambor(TAZ), [[-7.3, 0, -10.2, 10], [-6.72, 0, -10.5, 80], [34.7, 0, -24.0, 0], [35.35, 0, -24.1, 40], [35.0, 0, -23.5, 120], [-16.1, 0, -28.9, 20], [-15.7, 0, -29.5, 0], [-9.0, 0, 16.9, 0], [30.0, 0, 13.4, 0], [30.6, 0, 13.2, 60], [-26.0, 0, 16.6, 0]], colT);
objeto('Tambor vermelho', tambor(TVE), [[21.0, 0, -28.4 + 1.5, 0], [-6.9, 0, -9.95 - 1.2, 0], [-16.4, 0, -29.55, 70], [-9.6, 0, 16.5, 40], [30.35, 0, 12.7, 0], [-26.55, 0, 16.9, 30], [10.9, 0, 22.0, 0], [11.3, 0, 22.6, 0], [-31.9, 0, -9.9, 0], [36.2, 0, -8.6, 0]], colT);
objeto('Tambor verde', tambor(TCI), [[16.0, 0, -8.0, 0], [16.6, 0, -7.7, 30], [-13.6, 0, 1.0, 0], [-14.2, 0, 0.8, 60], [-37.0, 0, 29.9, 0], [-36.4, 0, 30.1, 50], [12.9, 0, 17.4, 0], [-13.3, 0, -30.1, 0]], colT);
/* palete */
const paletePecas = (() => { const B = []; for (let i = 0; i < 7; i++) B.push(de(-0.6, 0.122, -0.5 + i * 0.15, 0.6, 0.144, -0.4 + i * 0.15, 0)); for (const z of [-0.45, 0, 0.45]) { B.push(de(-0.6, 0.1, z - 0.05, 0.6, 0.122, z + 0.05, 0), de(-0.6, 0, z - 0.05, 0.6, 0.022, z + 0.05, 0)); for (const x of [-0.53, 0, 0.53]) B.push(de(x - 0.07, 0.022, z - 0.05, x + 0.07, 0.1, z + 0.05, 0)); } return B; })();
objeto('Pilha de paletes', (p) => { const r = rng(3); for (let i = 0; i < 6; i++) p(VELHA, paletePecas.map((q) => q.rotate(0, r.range(-3, 3), 0).move(r.range(-0.03, 0.03), i * 0.146, r.range(-0.03, 0.03)))); }, [[-13.6, 0, -11.2, 5], [35.0, 0, -28.6, 90], [-34.6, 0, 20.0, 12], [16.4, 0, 16.4, 4], [-36.9, 0, -29.6, 0], [-9.2, 0, -7.9, 90]], [['madeira', cx(1.2, 0.88, 1.0, 0, 0, 0, 0)]]);
/* sacaria: sacos de carga em palete */
const sacoM = (w, h, d, sem) => { const r = rng(sem), a = r.range(0, 9); return sphere(0.5, { seg: 5 }).warp((v) => { const f = (t, e) => Math.sign(t) * Math.pow(Math.abs(t) * 2, e) * 0.5, x = f(v.x, 0.42), y = f(v.y, 0.62), z = f(v.z, 0.45), b = 1 - 0.22 * Math.pow(Math.abs(x) * 2, 5); return [x * w, y * h * b + 0.008 * Math.sin(x * 9 + a) * Math.cos(z * 8 + a), z * d * (1 - 0.1 * Math.pow(Math.abs(x) * 2, 4))]; }); };
const SACOB = lona('#b9b4a4', 'Saco de ráfia');
objeto('Palete com sacas', (p) => { p(VELHA, paletePecas); const r = rng(9), V4 = [0, 1, 2, 3].map((i) => sacoM(0.6, 0.17, 0.42, i + 2)); for (let y = 0; y < 6; y++) for (let i = 0; i < 5; i++) { const g = y % 2, L = g ? [[-0.38, -0.29, 90], [-0.38, 0.29, 90], [0.06, -0.3, 90], [0.06, 0.29, 90], [0.44, 0, 90]] : [[-0.29, -0.28, 0], [0.31, -0.28, 0], [-0.29, 0.02 + 0.13, 0], [0.31, 0.15, 0], [0, 0.4, 0]], q = L[i]; p(SACOB, V4[(i + y) % 4].rotate(r.range(-2, 2), q[2] + r.range(-4, 4), r.range(-2, 2)).move(q[0] + r.range(-0.015, 0.015), 0.225 + y * 0.148, q[1])); } }, [[-24.6, 0, -18.6, 0], [-24.5, 0, -17.2, 90], [-22.9, 0, -29.6, 3], [22.0, 0, -8.6, 5], [-16.0, 0, -14.6, 90]], [['saco', cx(1.24, 1.08, 1.04, 0, 0, 0, 0)]]);
/* parede de sacos de areia, curvada */
const trincheira = (n, H, arc) => (p) => { const r = rng(n * 7 + H), B = [0, 1, 2, 3, 4].map((i) => sacoM(0.56, 0.175, 0.32, i + 20)), dx = 0.47, R = arc ? (n * dx) / ((arc * Math.PI) / 180) : 0;
  for (let y = 0; y < H; y++) { const k = n - (y === H - 1 ? 1 : 0), o = (y % 2 ? 0.5 : 0) * dx; for (let i = 0; i < k; i++) { const s = (i - (k - 1) / 2) * dx + (y % 2 ? o - dx * 0.25 : -dx * 0.25), a = R ? s / R : 0, x = R ? Math.sin(a) * R : s, z = R ? R - Math.cos(a) * R : 0; for (const f of y < H - 2 ? [-0.15, 0.15] : [0]) p(saco, B[r.int(0, 4)].rotate(r.range(-4, 4), (-a * 180) / Math.PI + r.range(-6, 6), r.range(-3, 3)).move(x + r.range(-0.02, 0.02), 0.078 + y * 0.145, z + f + r.range(-0.015, 0.015))); } } };
objeto('Sacos de areia', trincheira(6, 8, 0), [[-3.6, 0, 19.0 - 4.9, 4], [3.9, 0, -13.4, -6], [32.0, 0, 2.6, 2], [-20.2, 0, 21.6, 0], [23.6, 0, -25.6, 90]], [['saco', cx(2.9, 1.17, 0.5, 0, 0, 0, 0)]]);
objeto('Trincheira em curva', trincheira(8, 8, 95), [[-8.6, 0, -27.6, 118], [7.6, 0, 27.2, -120]], [-1, 0, 1].map((k) => ['saco', cx(1.45, 1.17, 0.5, 0, 0, 0, 0).rotate(0, -k * 32, 0).move(k * 1.2, 0, Math.abs(k) * 0.36 + 0.06)]));
/* barreira de concreto */
objeto('Barreira de concreto', (p) => { const m = extrudeShape(poly([[-0.3, 0], [0.3, 0], [0.3, 0.08], [0.14, 0.33], [0.085, 0.95], [-0.085, 0.95], [-0.14, 0.33], [-0.3, 0.08]]), 2.8, { bevel: 0.015, bevelSegments: 1 }).rotate(0, 90, 0); p(CONC, m.center({ x: true, y: 'min', z: true })); p(FERRO, [-0.8, 0.8].map((x) => tube([[x - 0.09, 0.94, 0], [x - 0.08, 1.0, 0], [x + 0.08, 1.0, 0], [x + 0.09, 0.94, 0]], { radius: 0.011, segments: 8, smooth: true }))); },
  [[0.2, 0, 17.4, 0], [6.6, 0, -8.6, 88], [31.6, 0, 8.0 + 3.6, 90], [35.0, 0, -4.6, 6], [-15.2, 0, 24.0, 90], [15.6, 0, 24.6, 92], [15.4, 0, 21.4, 85], [-3.0, 0, -22.6, 6], [3.1, 0, -23.2, -4], [20.2, 0, -11.0, 0], [-28.6, 0, 23.4, 12], [6.2, 0, 19.0, 90]], [['concreto', extrudeShape(poly([[-0.3, 0], [0.3, 0], [0.1, 0.95], [-0.1, 0.95]]), 2.8).rotate(0, 90, 0).center({ x: true, y: 'min', z: true })]]);
/* carretel de cabo */
objeto('Carretel de cabo', (p) => { const R = 0.85, w = 0.95; for (const s of [-1, 1]) { const D = []; for (let i = 0; i < 9; i++) { const a = -R + (i * 2 * R) / 9, b = a + (2 * R) / 9 - 0.006; D.push(extrudeShape(circle(R, 40).intersect(rect(b - a, 2 * R).move((a + b) / 2, 0)), 0.045).move(0, 0, s * (w / 2 - 0.02))); } p(VELHA, D); p(VELHA, extrudeShape(circle(R * 0.98, 40).subtract(circle(R * 0.8, 40)), 0.03).move(0, 0, s * (w / 2 + 0.018))); p(FERRO, [cylinder(0.09, 0.03, { segments: 16, bevel: 0.004 }).rotate(90, 0, 0).move(0, 0, s * (w / 2 + 0.015)), ...[0, 1, 2, 3, 4, 5].map((i) => cylinder(0.02, 0.05, { segments: 8, bevel: 0.003 }).rotate(90, 0, 0).move(Math.cos(i * 1.047) * 0.36, Math.sin(i * 1.047) * 0.36, s * (w / 2 + 0.01)))]); }
    const F = []; for (let i = 0; i <= 56; i++) { const y = -w / 2 + 0.06 + ((w - 0.12) * i) / 56; F.push([0.56 + (i % 2 ? 0.018 : 0), y]); } p(borracha, lathe(F, { segments: 32 }).rotate(90, 0, 0)); }, [[33.6, 0.86, 3.4, 20], [13.2, 0.86, 15.9 + 3.2, 80], [-23.0, 0.86, 29.0, 35], [-11.4, 0.86, -28.6, 60], [17.2, 0.86, -29.6, 0]], [['madeira', cylinder(0.86, 1.02, { segments: 12 }).rotate(90, 0, 0)]]);
/* pneus */
const pneuM = lathe([[0.2, -0.09], [0.21, -0.105], [0.3, -0.11], [0.335, -0.08], [0.335, -0.03], [0.327, -0.028], [0.327, -0.018], [0.335, -0.016], [0.335, 0.016], [0.327, 0.018], [0.327, 0.028], [0.335, 0.03], [0.335, 0.08], [0.3, 0.11], [0.21, 0.105], [0.2, 0.09], [0.24, 0.07], [0.29, 0.06], [0.29, -0.06], [0.24, -0.07], [0.2, -0.09]], { segments: 26 });
objeto('Pilha de pneus', (p) => { const r = rng(4); for (let i = 0; i < 4; i++) p(borracha, pneuM.rotate(r.range(-2, 2), r.range(0, 90), r.range(-2, 2)).move(r.range(-0.04, 0.04), 0.115 + i * 0.215, r.range(-0.04, 0.04))); }, [[-9.0, 0, 3.4, 0], [-9.1, 0, 4.15 - 1.5, 40], [-23.9, 0, 5.0, 10], [-23.8, 0, 5.75, 70], [-14.8, 0, 29.8, 20], [-14.1, 0, 29.6, 0]], [['borracha', cylinder(0.33, 0.87, { segments: 8 }).move(0, 0.435, 0)]]);
/* tubos de aço empilhados */
objeto('Tubos empilhados', (p) => { const T = [], R = 0.21; for (let y = 0; y < 4; y++) for (let i = 0; i < 5 - y; i++) T.push(cylinder(R, 5, { segments: 20, hole: R - 0.02 }).rotate(0, 0, 90).move((i * 7 + y * 3) % 5 * 0.03 - 0.06, 0.1 + R + y * R * 1.735, (i - (4 - y) / 2) * R * 2.01)); p(ZI, T); for (const x of [-1.8, 1.8]) p(VELHA, [de(x - 0.05, 0, -1.2, x + 0.05, 0.1, 1.2, 0.004), de(x - 0.05, 0.1, -1.18, x + 0.05, 0.62, -1.07, 0.004), de(x - 0.05, 0.1, 1.07, x + 0.05, 0.62, 1.18, 0.004)]); }, [[34.2, 0, 17.0, 90], [-33.2, 0, 29.4, 0]], [['metal', cx(5, 1.05, 2.1, 0, 0, 0, 0)], ['metal', cx(5, 1.6, 0.9, 0, 0, 0, 0)]]);
/* ---------- vagão, caminhão, empilhadeira e móveis ---------- */
const VAG = pintado('#6e3a2c', 'Vermelho de vagão', 0.75), CAM = pintado('#2f6a72', 'Verde de caminhão', 0.45), EMP = pintado('#c98a1c', 'Amarelo de máquina', 0.5), CHAS = ferro('#26292b', 'Chassi'), CROMO = mat({ color: '#b9bcbe', rough: 0.25, metal: 1 }).name('Aço polido').glsl('vec2 q=P.xy; float n=fbm(vec3(q*8.0,1.0),4); s.rough=0.24+0.16*n; s.color*=0.9+0.15*n;').tile(1).res(0.5), LENTE = mat({ color: '#d9dcd8', rough: 0.12 }).name('Lente').tile(1).res(0.2), LVERM = mat({ color: '#7e1410', rough: 0.2 }).name('Lente vermelha').tile(1).res(0.2), ESTOF = mat({ color: '#2a2c2f', rough: 0.8 }).name('Estofado').glsl('vec2 q=P.xy; float n=fbm(vec3(q*30.0,1.0),4), m=fbm(vec3(q*3.0,4.0),4); s.color*=0.85+0.25*n+0.2*m; s.height=n*0.0006;').tile(1).res(0.6);
/* vagão fechado: comprimento em x */
objeto('Vagão', (p) => {
  const L = 9.6, W = 2.8, y0 = 1.12, H = 2.75, P2 = 2.5 / 2, w2 = W / 2, xs = [];
  for (const s of [-1, 1]) {
    // laterais de chapa com nervuras, com o vão da porta no meio
    for (const k of [-1, 1]) { const a = k * P2, b = k * (L / 2); p(VAG, de(a, y0, s * (w2 - 0.03), b, y0 + H, s * w2, 0)); for (let i = 0; i <= 5; i++) { const x = lerp(a, b, i / 5); p(VAG, de(x - 0.045, y0 + 0.02, s * (w2 - 0.005), x + 0.045, y0 + H - 0.02, s * (w2 + 0.06), 0.01)); } p(VAG, viga([a, y0 + 0.12, s * (w2 + 0.03)], [b, y0 + 0.12, s * (w2 + 0.03)], [0.05, 0.14])); }
    // porta corrediça, aberta, com reforços e trinco
    const xd = s * (P2 + 1.22), z = s * (w2 + 0.11); p(VAG, de(xd - 1.28, y0 + 0.05, z - 0.022, xd + 1.28, y0 + H - 0.1, z + 0.022, 0.004)); for (const y of [0.08, 0.9, 1.75, 2.52]) p(VAG, de(xd - 1.26, y0 + y, z + s * 0.02 - 0.02, xd + 1.26, y0 + y + 0.09, z + s * 0.045 + 0.0, 0.006)); for (const x of [-1.24, 0, 1.24]) p(VAG, de(xd + x - 0.04, y0 + 0.08, z + s * 0.018, xd + x + 0.04, y0 + 2.6, z + s * 0.05, 0.006));
    p(CHAS, [de(-L / 2 + 0.7, y0 + H - 0.07, s * (w2 + 0.05), L / 2 - 0.7, y0 + H - 0.01, s * (w2 + 0.17), 0.005), de(-L / 2 + 0.7, y0 - 0.03, s * (w2 + 0.05), L / 2 - 0.7, y0 + 0.03, s * (w2 + 0.17), 0.005), cano(0.014, 0.4, xd - s * 1.1, y0 + 1.1, z + s * 0.09, { segments: 8 })]);
    // longarina, estribos e escada na ponta
    p(CHAS, de(-L / 2, y0 - 0.26, s * (w2 - 0.32) - 0.05, L / 2, y0 - 0.05, s * (w2 - 0.32) + 0.05, 0.008)); for (let i = 0; i < 7; i++) p(CHAS, tube([[s * (L / 2 - 0.5), y0 - 0.35 + i * 0.4, s * (w2 + 0.02)], [s * (L / 2 - 0.5), y0 - 0.35 + i * 0.4, s * (w2 + 0.12)], [s * (L / 2 - 0.12), y0 - 0.35 + i * 0.4, s * (w2 + 0.12)], [s * (L / 2 - 0.12), y0 - 0.35 + i * 0.4, s * (w2 + 0.02)]], { radius: 0.011, segments: 6, steps: 1 }));
    p(VAG, de(-P2, y0 + H - 0.16, s * (w2 - 0.06), P2, y0 + H, s * w2, 0.006));
  }
  for (const k of [-1, 1]) { p(VAG, de(k * (L / 2 - 0.03), y0, -w2, k * L / 2, y0 + H, w2, 0)); for (const z of [-0.9, -0.3, 0.3, 0.9]) p(VAG, de(k * (L / 2 - 0.005), y0, z - 0.05, k * (L / 2 + 0.07), y0 + H, z + 0.05, 0.01)); p(CHAS, [de(k * (L / 2 - 0.05), y0 - 0.34, -w2 + 0.1, k * (L / 2 + 0.14), y0 - 0.02, w2 - 0.1, 0.012), box(0.5, 0.2, 0.24, { round: 0.03, roundSeg: 2 }).move(k * (L / 2 + 0.36), y0 - 0.2, 0), box(0.16, 0.3, 0.32, { round: 0.04, roundSeg: 2 }).move(k * (L / 2 + 0.62), y0 - 0.2, 0.03)]); }
  // assoalho de tábuas e forro
  const T = []; for (let i = 0; i < 48; i++) T.push(de(-L / 2 + 0.03 + i * 0.1988, y0 - 0.05, -w2 + 0.03, -L / 2 + 0.03 + (i + 1) * 0.1988 - 0.006, y0, w2 - 0.03, 0)); p(VELHA, T);
  // teto curvo
  const A = []; for (let i = 0; i <= 14; i++) { const t = i / 14, z = lerp(-w2 - 0.09, w2 + 0.09, t); A.push([z, 0.34 * (1 - Math.pow(Math.abs(t * 2 - 1), 2.2))]); } p(ZINCO, extrudeShape(shape([...A.map(([a, b]) => [a, b - 0.025]), ...A.map((q) => q).reverse()]), L + 0.14, { bevel: 0 }).rotate(0, 90, 0).center({ x: true, y: 'min', z: true }).move(0, y0 + H - 0.03, 0));
  for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) p(ZINCO, tube(A.map(([z, y]) => [x, y0 + H - 0.0 + y - 0.02, z]), { radius: 0.02, segments: 6 }));
  // pontas do teto
  for (const k of [-1, 1]) p(VAG, extrudeShape(shape([[-w2, 0], [w2, 0], ...A.slice(1, -1).map(([z, y]) => [z * 0.98, y * 0.95]).reverse()]), 0.03).rotate(0, 90, 0).move(k * (L / 2 - 0.02), y0 + H - 0.03, 0));
  // truques: dois eixos por ponta, com laterais e molas
  for (const k of [-1, 1]) { const xc = k * 3.1; for (const dx of [-0.85, 0.85]) { p(CHAS, cano(0.07, 1.9, 0, -0.95, 0, { segments: 12 }).rotate(90, 0, 0).move(xc + dx, 0.44, 0)); for (const s of [-1, 1]) { p(CHAS, lathe([[0.001, -0.02], [0.13, -0.02], [0.16, 0.015], [0.34, 0.02], [0.37, -0.03], [0.42, -0.034], [0.425, 0.05], [0.45, 0.06], [0.45, 0.085], [0.36, 0.085], [0.33, 0.05], [0.001, 0.05]], { segments: 30 }).rotate(-90 * s, 0, 0).move(xc + dx, 0.44, s * 0.8)); p(CHAS, box(0.3, 0.28, 0.2, { round: 0.03, roundSeg: 1 }).move(xc + dx, 0.46, s * 1.02)); } }
    for (const s of [-1, 1]) { p(CHAS, extrudeShape(shape([[-1.05, 0.05], [-0.7, 0.18], [0.7, 0.18], [1.05, 0.05], [1.05, -0.05], [0.62, -0.06], [0.32, -0.24], [-0.32, -0.24], [-0.62, -0.06], [-1.05, -0.05]]).subtract(rect(0.44, 0.2, 0.03).move(0, -0.03)), 0.12, { bevel: 0.01, bevelSegments: 1 }).move(xc, 0.6, s * 1.02)); for (const x of [-0.12, 0, 0.12]) p(FERRO, tube(helix({ radius: 0.045, turns: 3.5, height: 0.2, steps: 10 }), { radius: 0.012, segments: 5, steps: 1 }).move(xc + x, 0.38, s * 1.02)); } p(CHAS, de(xc - 0.22, 0.5, -1, xc + 0.22, 0.86, 1, 0.02)); }
  // tubo de freio e cilindro de ar
  p(CHAS, [tube([[-4.6, 0.72, 0.4], [4.6, 0.72, 0.4]], { radius: 0.022, segments: 8, steps: 1 }), cylinder(0.17, 0.9, { segments: 18, bevel: 0.03 }).rotate(0, 0, 90).move(0.3, 0.68, -0.5)]);
}, [[0, 0, -1.0, 90]], (() => { const L = 9.6, w = 1.4, y = 1.12, H = 2.75, Q = [['madeira', de(-L / 2, 0.45, -w, L / 2, y, w, 0)], ['metal', de(-L / 2, y + H - 0.03, -w, L / 2, y + H + 0.3, w, 0)], ['metal', de(-4.2, 0, -1.05, -2, 0.5, 1.05, 0)], ['metal', de(2, 0, -1.05, 4.2, 0.5, 1.05, 0)]]; for (const k of [-1, 1]) { Q.push(['metal', de(k * (L / 2 - 0.06), y, -w, k * L / 2, y + H, w, 0)]); for (const s of [-1, 1]) Q.push(['metal', de(k * 1.25, y, s * (w - 0.07), k * L / 2, y + H, s * w, 0)]); Q.push(['metal', de(k * L / 2, 0.75, -1.2, k * (L / 2 + 0.6), 1.1, 1.2, 0)]); } return Q; })());

/* caminhão-baú de cabine avançada: frente em +x */
objeto('Caminhão', (p) => {
  const w2 = 1.16, xf = 3.75;
  // cabine por seções: perfil lateral recortado com janelas
  const perf = shape([[1.78, 0.62], [3.55, 0.62], [3.72, 0.72], [3.75, 1.35], [3.58, 2.35], [3.46, 2.52], [3.2, 2.6], [1.78, 2.6]]);
  const jan = shape([[2.05, 1.5], [3.42, 1.5], [3.3, 2.28], [2.05, 2.28]]), arcoR = circle(0.55, 28).move(2.72, 0.46);
  let cab = extrudeShape(perf.subtract(arcoR), 2 * w2, { bevel: 0.05, bevelSegments: 3 }).center({ x: false, y: false, z: true });
  const oco = extrudeShape(shape([[1.84, 0.95], [3.6, 0.95], [3.66, 1.38], [3.5, 2.34], [3.2, 2.53], [1.84, 2.53]]), 2 * w2 - 0.12).center({ x: false, y: false, z: true });
  const vj = extrudeShape(jan.offset(0), 3).center({ x: false, y: false, z: true }), vp = box(1.2, 0.86, 2.02, { round: 0.03, roundSeg: 1 }).rotate(0, 0, 9).move(3.95, 1.93, 0);
  cab = cab.subtract(oco).subtract(vj).subtract(vp); p(CAM, cab);
  p(VIDRO, [extrudeShape(jan.offset(0.02), 0.008).move(0, 0, w2 - 0.05), extrudeShape(jan.offset(0.02), 0.008).move(0, 0, -w2 + 0.045), box(0.01, 0.92, 2.06).rotate(0, 0, 9.6).move(3.655, 1.93, 0)]);
  for (const s of [-1, 1]) { p(preto, [de(3.28, 1.5, s * (w2 - 0.02), 3.31, 2.28, s * (w2 + 0.004), 0)]); p(preto, tube([[2.0, 0.98, s * (w2 + 0.001)], [2.0, 2.36, s * (w2 + 0.001)], [3.36, 2.36, s * (w2 + 0.001)], [3.5, 1.42, s * (w2 + 0.001)], [3.36, 1.06, s * (w2 + 0.001)]], { radius: 0.005, segments: 5, steps: 1 }));
    p(preto, [box(0.17, 0.035, 0.03, { round: 0.01 }).move(2.2, 1.38, s * (w2 + 0.02)), tube([[3.5, 2.3, s * w2], [3.72, 2.26, s * (w2 + 0.22)], [3.72, 1.62, s * (w2 + 0.22)], [3.62, 1.5, s * w2]], { radius: 0.014, segments: 8, steps: 1 }), box(0.07, 0.5, 0.2, { round: 0.025, roundSeg: 2 }).move(3.7, 1.95, s * (w2 + 0.24))]); p(CROMO, box(0.004, 0.44, 0.15).move(3.663, 1.95, s * (w2 + 0.24)));
    p(preto, [de(2.95, 0.5, s * (w2 - 0.35), 3.42, 0.56, s * (w2 - 0.02), 0.01), extrudeShape(circle(0.62, 28).subtract(circle(0.55, 28)).intersect(rect(2, 1).move(0, 0.5)), 0.3).move(2.72, 0.46, s * (w2 - 0.13))]);
    p(LENTE, box(0.05, 0.17, 0.32, { round: 0.02, roundSeg: 2 }).move(3.75, 0.87, s * 0.86)); p(LVERM, box(0.04, 0.1, 0.24, { round: 0.01 }).move(-3.74, 0.66, s * 0.95)); }
  // grade, para-choque, limpadores, placa
  const g = []; for (let i = 0; i < 6; i++) g.push(box(0.03, 0.032, 1.3, { round: 0.008, roundSeg: 1 }).move(3.752, 1.02 + i * 0.056, 0)); p(preto, [box(0.02, 0.37, 1.36, { round: 0.008 }).move(3.733, 1.16, 0), ...g]); p(CHAS, box(0.16, 0.26, 2.36, { round: 0.05, roundSeg: 2 }).move(3.75, 0.58, 0)); p(BRTX, box(0.01, 0.13, 0.4).move(3.835, 0.58, 0)); for (const z of [-0.6, 0.35]) p(preto, tube([[3.72, 1.45, z], [3.68, 1.74, z + 0.35], [3.655, 1.86, z + 0.5]], { radius: 0.008, segments: 5 }));
  // bancos, painel e volante
  p(ESTOF, [...[-0.62, 0.62].flatMap((z) => [box(0.5, 0.14, 0.52, { round: 0.05, roundSeg: 2 }).move(2.35, 1.12, z), box(0.13, 0.72, 0.5, { round: 0.05, roundSeg: 2 }).rotate(0, 0, 8).move(2.06, 1.5, z)]), box(0.36, 0.4, 2.1, { round: 0.06, roundSeg: 2 }).move(3.42, 1.22, 0)]); p(preto, torus(0.21, 0.016, { segments: 24, sides: 8 }).rotate(0, 0, -58).move(3.12, 1.5, 0.62));
  // chassi, tanque, rodas
  for (const z of [-0.42, 0.42]) p(CHAS, de(-3.7, 0.62, z - 0.04, 3.2, 0.86, z + 0.04, 0.006)); for (const x of [-3.4, -1, 0.3, 1.4]) p(CHAS, de(x - 0.05, 0.64, -0.4, x + 0.05, 0.82, 0.4, 0.004)); p(CROMO, cylinder(0.26, 0.85, { segments: 24, bevel: 0.03 }).rotate(0, 0, 90).move(0.7, 0.58, 0.82)); p(CHAS, box(0.6, 0.42, 0.42, { round: 0.03, roundSeg: 1 }).move(0.7, 0.62, -0.8));
  const fr = roda(0.46, 0.26), tr = roda(0.46, 0.25), R = (m, x, z, g) => m.rotate(0, g, 0).move(x, 0.46, z);
  for (const s of [-1, 1]) { p(borracha, R(fr[0], 2.72, s * 0.98, 90)); p(BRTX, R(fr[1], 2.72, s * 0.98, s > 0 ? -90 : 90)); for (const z of [0.72, 1.0]) { p(borracha, R(tr[0], -2.2, s * z, 90)); p(BRTX, R(tr[1], -2.2, s * z, s > 0 ? -90 : 90)); } p(preto, [de(-2.85, 1.0, s * 0.6, -1.55, 1.03, s * 1.14, 0.008), box(0.02, 0.5, 0.5).move(-2.88, 0.72, s * 0.88)]); }
  p(CHAS, [cano(0.09, 1.6, 0, -0.8, 0).rotate(90, 0, 0).move(-2.2, 0.46, 0), sphere(0.2, { seg: 8 }).move(-2.2, 0.46, 0), cano(0.07, 1.6, 0, -0.8, 0).rotate(90, 0, 0).move(2.72, 0.46, 0)]);
  // baú: chapa lisa com perfis, portas traseiras
  p(BRTX, [de(-3.72, 1.02, -1.2, 1.6, 3.35, -1.17, 0), de(-3.72, 1.02, 1.17, 1.6, 3.35, 1.2, 0), de(1.57, 1.02, -1.2, 1.6, 3.35, 1.2, 0), de(-3.72, 3.32, -1.2, 1.6, 3.35, 1.2, 0), de(-3.74, 1.08, -1.14, -3.71, 3.28, -0.01, 0.004), de(-3.74, 1.08, 0.01, -3.71, 3.28, 1.14, 0.004)]);
  const F = []; for (const s of [-1, 1]) { F.push(de(-3.73, 0.92, s * 1.14, 1.62, 1.06, s * 1.22, 0.008), de(-3.73, 3.28, s * 1.15, 1.62, 3.37, s * 1.22, 0.012)); for (const x of [-3.7, 1.58]) F.push(de(x - 0.035, 1.0, s * 1.15, x + 0.035, 3.33, s * 1.22, 0.01)); for (let i = 1; i < 9; i++) F.push(de(-3.7 + i * 0.587 - 0.018, 1.06, s * 1.195, -3.7 + i * 0.587 + 0.018, 3.28, s * 1.212, 0)); for (const z of [0.3, 0.8]) F.push(cano(0.014, 2.3, -3.755, 1.03, s * z, { segments: 8 })); }
  F.push(de(-3.75, 0.92, -1.2, -3.66, 1.08, 1.2, 0.008), de(-3.75, 3.26, -1.2, -3.66, 3.37, 1.2, 0.008), de(-3.82, 0.5, -1.1, -3.72, 0.6, 1.1, 0.01)); p(ZINCO, F);
}, [[21.4, 0, 17.1, 180], [-22.6, 0, 25.4, 8]], [['metal', de(-3.8, 0.9, -1.22, 1.6, 3.36, 1.22, 0)], ['metal', de(1.78, 0.5, -1.16, 3.8, 2.6, 1.16, 0)], ['metal', de(-2.9, 0, -1.16, -1.5, 1, 1.16, 0)], ['metal', de(2.2, 0, -1.16, 3.2, 0.6, 1.16, 0)], ['metal', de(-3.7, 0.55, -0.5, 3.2, 0.95, 0.5, 0)], ['metal', de(0.2, 0.3, -1.05, 1.2, 0.9, 1.1, 0)]]);

/* empilhadeira: garfo em +x */
objeto('Empilhadeira', (p) => {
  const corpo = extrudeShape(shape([[-1.05, 0.28], [-1.12, 0.55], [-1.1, 0.98], [-0.95, 1.12], [-0.25, 1.12], [-0.22, 0.62], [0.42, 0.56], [0.62, 0.95], [0.78, 0.95], [0.8, 0.28]]), 1.06, { bevel: 0.03, bevelSegments: 2 }).center({ x: false, y: false, z: true }); p(EMP, corpo);
  p(CHAS, [extrudeShape(shape([[-1.2, 0.3], [-1.26, 0.6], [-1.2, 1.02], [-1.02, 1.12], [-0.9, 1.12], [-0.9, 0.3]]), 1.04, { bevel: 0.05, bevelSegments: 2 }).center({ x: false, y: false, z: true })]);
  p(ESTOF, [box(0.46, 0.12, 0.5, { round: 0.04, roundSeg: 2 }).move(-0.35, 1.2, 0), box(0.12, 0.46, 0.48, { round: 0.04, roundSeg: 2 }).rotate(0, 0, 10).move(-0.62, 1.45, 0)]);
  const V1 = [[0.62, 0.95], [0.38, 2.12], [-0.92, 2.12], [-1.0, 1.1]]; for (const s of [-1, 1]) p(CHAS, tube(V1.map(([x, y]) => [x, y, s * 0.46]), { radius: 0.03, segments: 8, steps: 1 })); for (let i = 0; i < 8; i++) p(CHAS, de(0.36 - i * 0.18, 2.105, -0.46, 0.33 - i * 0.18, 2.135, 0.46, 0.004));
  p(CHAS, tube([[0.55, 0.9, 0.05], [0.3, 1.25, 0.05]], { radius: 0.025, segments: 8, steps: 1 })); p(preto, torus(0.16, 0.014, { segments: 24, sides: 8 }).rotate(0, 0, -55 + 90).move(0.28, 1.28, 0.05));
  // torre, corrente, carro e garfos
  for (const s of [-1, 1]) { p(CHAS, [de(0.86, 0.1, s * 0.3, 0.98, 2.15, s * 0.4, 0.006), de(0.98, 0.12, s * 0.22, 1.06, 2.05, s * 0.3, 0.006), de(1.12, 0.05, s * 0.2, 1.17, 0.6, s * 0.32, 0.004), de(1.12, 0.05, s * 0.2, 2.2, 0.09, s * 0.32, 0.006)]); p(CROMO, cano(0.025, 1.7, 0.93, 0.25, s * 0.2, { segments: 10 })); p(CHAS, de(1.0, 0.3, s * 0.08, 1.02, 1.9, s * 0.12, 0)); p(LENTE, cylinder(0.07, 0.06, { segments: 16, bevel: 0.01 }).rotate(0, 0, 90).move(0.72, 1.62, s * 0.42)); }
  p(CHAS, [de(0.84, 2.08, -0.42, 0.99, 2.16, 0.42, 0.006), de(1.06, 0.16, -0.46, 1.12, 0.24, 0.46, 0.004), de(1.06, 0.48, -0.46, 1.12, 0.56, 0.46, 0.004), de(1.08, 0.56, -0.46, 1.1, 1.2, -0.43, 0), de(1.08, 0.56, 0.43, 1.1, 1.2, 0.46, 0), de(1.08, 1.17, -0.46, 1.1, 1.2, 0.46, 0), ...[-0.22, 0, 0.22].map((z) => de(1.08, 0.56, z - 0.012, 1.1, 1.18, z + 0.012, 0))]);
  const a = roda(0.31, 0.2), b = roda(0.25, 0.17); for (const s of [-1, 1]) { p(borracha, [a[0].rotate(0, 90, 0).move(0.52, 0.31, s * 0.53), b[0].rotate(0, 90, 0).move(-0.78, 0.25, s * 0.48)]); p(EMP, [a[1].rotate(0, s > 0 ? -90 : 90, 0).move(0.52, 0.31, s * 0.53), b[1].rotate(0, s > 0 ? -90 : 90, 0).move(-0.78, 0.25, s * 0.48)]); }
  p(BRTX, cylinder(0.15, 0.62, { segments: 20, bevel: 0.03 }).rotate(90, 0, 0).move(-0.92, 1.28, 0));
}, [[17.6, 0, -9.9, -35], [-23.4, 0, -25.0, 200], [30.6, 0, 19.6, 250]], [['metal', cx(2.0, 1.15, 1.1, -0.2, 0, 0, 0)], ['metal', cx(1.6, 2.15, 1.0, -0.25, 0, 0, 0).move(0, 0, 0)], ['metal', cx(0.4, 2.15, 0.9, 0.97, 0, 0, 0)], ['metal', cx(1.05, 0.1, 0.7, 1.67, 0, 0, 0)]]);

/* porta-paletes com carga */
const caixas = (p, w, d, h, sem) => { const r = rng(sem); let y = 0; while (y < h - 0.2) { const k = r.pick([0.24, 0.3, 0.36]); const n = r.int(2, 3), a = w / n; for (let i = 0; i < n; i++) if (r.next() > 0.12 || y === 0) for (const z of [-d / 4, d / 4]) p(papelao, box(a - 0.015, k - 0.006, d / 2 - 0.015, { round: 0.006, roundSeg: 1 }).rotate(0, r.range(-3, 3), 0).move(-w / 2 + (i + 0.5) * a, y + k / 2, z)); y += k; } };
const estante = (sem) => (p) => { const n = 2, B = 2.4, L = n * B, D = 1.0, H = 3.9, ys = [1.45, 2.95];
  for (let i = 0; i <= n; i++) { const x = -L / 2 + i * B; for (const z of [-D / 2, D / 2]) p(AZUX, [de(x - 0.045, 0, z - 0.035, x + 0.045, H, z + 0.035, 0.005), de(x - 0.08, 0, z - 0.07, x + 0.08, 0.012, z + 0.07, 0)]); for (let k = 0; k < 4; k++) p(AZUX, viga([x, 0.25 + k * 0.9, k % 2 ? D / 2 : -D / 2], [x, 0.25 + (k + 1) * 0.9, k % 2 ? -D / 2 : D / 2], [0.03, 0.03])); }
  for (const y of ys) for (let i = 0; i < n; i++) for (const z of [-D / 2, D / 2]) p(LARX, de(-L / 2 + i * B + 0.045, y - 0.1, z - 0.025, -L / 2 + (i + 1) * B - 0.045, y, z + 0.025, 0.006));
  const r = rng(sem); [0, ...ys].forEach((y, a) => { for (let i = 0; i < 2 * n; i++) { if (r.next() < (a ? 0.22 : 0.1)) continue; const x = -L / 2 + (i + 0.5) * (B / 2); p(VELHA, paletePecas.map((q) => q.rotate(0, 90, 0).move(x, y, 0))); caixas((m, q) => p(m, [q].flat().map((k) => k.move(x, y + 0.146, 0))), 0.98, 1.05, r.range(0.7, 1.05), sem * 10 + i + a * 5); } }); };
const colE = [['madeira', cx(4.9, 1.35, 1.1, 0, 0, 0, 0)], ['madeira', cx(4.9, 2.5, 1.1, 0, 1.4, 0, 0)]];
objeto('Porta-paletes', estante(3), [[-20.6, 0, -17.0, 90], [-37.0, 0, -18.4, 90]], colE); objeto('Porta-paletes 2', estante(8), [[-29.8, 0, -10.05, 0]], colE);

/* oficina */
objeto('Bancada', (p) => { p(MAQ, [[-1.1, -0.3], [-1.1, 0.3], [1.1, -0.3], [1.1, 0.3]].map(([x, z]) => cx(0.06, 0.84, 0.06, x, 0, z, 0.004))); p(MAQ, [cx(2.2, 0.03, 0.6, 0, 0.2, 0, 0.004), cx(2.26, 0.08, 0.66, 0, 0.76, 0, 0.005)]); const T = []; for (let i = 0; i < 4; i++) T.push(de(-1.2, 0.84, -0.36 + i * 0.18, 1.2, 0.9, -0.36 + (i + 1) * 0.18 - 0.004, 0.004)); p(VELHA, T);
  p(MAQ, cx(0.5, 0.5, 0.56, 0.75, 0.24, 0, 0.006)); for (let i = 0; i < 3; i++) p(CROMO, cx(0.16, 0.015, 0.02, 0.75, 0.36 + i * 0.15, 0.295, 0.004)); // torno de bancada, caixa, latas
  p(CHAS, [cx(0.16, 0.05, 0.2, -0.85, 0.9, 0.2, 0.01), cx(0.1, 0.12, 0.12, -0.85, 0.94, 0.16, 0.012), cx(0.15, 0.06, 0.05, -0.85, 1.03, 0.24, 0.008), cx(0.15, 0.06, 0.05, -0.85, 1.03, 0.32, 0.008), cx(0.05, 0.05, 0.3, -0.85, 0.97, 0.3, 0.006), cano(0.008, 0.24, 0, -0.12, 0, { segments: 6 }).rotate(0, 0, 90).move(-0.85, 0.995, 0.46)]);
  p(TVE, [cx(0.46, 0.2, 0.22, 0.05, 0.9, -0.1, 0.012), cx(0.4, 0.03, 0.18, 0.05, 1.1, -0.1, 0.008)]); p(CROMO, tube([[-0.08, 1.13, -0.1], [-0.08, 1.19, -0.1], [0.18, 1.19, -0.1], [0.18, 1.13, -0.1]], { radius: 0.007, segments: 6, steps: 1 })); for (const [x, z, h] of [[0.5, -0.15, 0.2], [0.63, -0.2, 0.14], [0.95, -0.18, 0.25], [0.93, 0.1, 0.12]]) p(ZI, cylinder(0.045, h, { segments: 14, bevel: 0.004 }).move(x, 0.9 + h / 2, z));
  // painel de ferramentas
  p(COMP, de(-1.15, 1.25, -0.42, 1.15, 2.15, -0.395, 0.002)); const F = []; for (let i = 0; i < 9; i++) { const h = 0.18 + (i % 4) * 0.05; F.push(cx(0.022, h, 0.012, -1 + i * 0.13, 1.95 - h, -0.385, 0.003), cx(0.05, 0.04, 0.014, -1 + i * 0.13, 1.92, -0.385, 0.006)); } for (const x of [0.35, 0.62, 0.9]) F.push(cano(0.012, 0.3, x, 1.5, -0.375, { segments: 6 }), cx(0.11, 0.045, 0.035, x, 1.79, -0.375, 0.008)); p(CROMO, F); }, [[-24.25, 0, 2.6, 90], [-21.0, 0, 17.1, 180]], [['madeira', cx(2.4, 0.9, 0.72, 0, 0, 0, 0)]]);
objeto('Torno mecânico', (p) => { p(MAQ, [cx(0.62, 0.62, 0.5, -0.85, 0, 0, 0.02), cx(0.5, 0.62, 0.5, 0.95, 0, 0, 0.02), cx(2.4, 0.09, 0.62, 0, 0.6, 0, 0.012), box(0.62, 0.52, 0.52, { round: 0.04, roundSeg: 2 }).move(-0.88, 1.13, 0), box(0.3, 0.32, 0.26, { round: 0.04, roundSeg: 2 }).move(0.95, 1.0, 0), box(0.36, 0.2, 0.52, { round: 0.02, roundSeg: 1 }).move(0.05, 0.93, 0.02), box(0.34, 0.3, 0.1, { round: 0.02, roundSeg: 1 }).move(0.05, 0.74, 0.34)]); p(CROMO, [de(-0.56, 0.69, -0.17, 1.2, 0.8, -0.08, 0.008), de(-0.56, 0.69, 0.08, 1.2, 0.8, 0.17, 0.008), cylinder(0.13, 0.12, { segments: 24, bevel: 0.008 }).rotate(0, 0, 90).move(-0.5, 1.12, 0), cylinder(0.035, 1.0, { segments: 16 }).rotate(0, 0, 90).move(0.05, 1.12, 0), cylinder(0.03, 0.2, { segments: 12, bevel: 0.01 }).rotate(0, 0, 90).move(0.72, 1.1, 0), box(0.12, 0.09, 0.14, { round: 0.008 }).move(0.05, 1.07, 0.12), torus(0.08, 0.009, { segments: 24, sides: 8 }).rotate(90, 0, 0).move(0.05, 0.76, 0.42), torus(0.07, 0.008, { segments: 24, sides: 8 }).rotate(0, 0, 90).move(1.15, 1.0, 0), cano(0.012, 1.7, 0, -0.85, 0, { segments: 8 }).rotate(0, 0, 90).move(0.3, 0.72, 0.33)]); }, [[-19.6, 0, 3.0, 12]], [['metal', cx(2.4, 1.15, 0.7, 0, 0, 0, 0)]]);
objeto('Guincho de motor', (p) => { p(TVE, [viga([-0.75, 0.12, -0.42], [0.75, 0.12, -0.3], [0.08, 0.08]), viga([-0.75, 0.12, 0.42], [0.75, 0.12, 0.3], [0.08, 0.08]), cx(0.1, 0.1, 0.9, -0.72, 0.07, 0, 0.006), viga([-0.72, 0.12, 0], [-0.68, 1.55, 0], [0.09, 0.09]), viga([-0.78, 1.5, 0], [0.62, 1.95, 0], [0.08, 0.09]), viga([-0.7, 0.4, 0], [-0.72, 0.15, 0.36], [0.05, 0.05])]); p(CROMO, [tube([[-0.62, 0.72, 0], [-0.1, 1.68, 0]], { radius: 0.035, segments: 12, steps: 1 }), tube([[0.6, 1.92, 0], [0.6, 1.15, 0]], { radius: 0.012, segments: 6, steps: 1 })]); for (const [x, z] of [[-0.72, -0.42], [-0.72, 0.42], [0.74, -0.3], [0.74, 0.3]]) p(CHAS, cylinder(0.055, 0.035, { segments: 14, bevel: 0.006 }).rotate(90, 0, 0).move(x, 0.055, z));
  p(CHAS, [box(0.62, 0.34, 0.3, { round: 0.03, roundSeg: 1 }).move(0.6, 0.86, 0), box(0.58, 0.1, 0.24, { round: 0.02, roundSeg: 1 }).move(0.6, 1.08, 0), box(0.56, 0.12, 0.22, { round: 0.02, roundSeg: 1 }).move(0.6, 0.64, 0), cylinder(0.12, 0.05, { segments: 20, bevel: 0.006 }).rotate(0, 0, 90).move(0.26, 0.8, 0), cylinder(0.06, 0.12, { segments: 14, bevel: 0.006 }).rotate(90, 0, 0).move(0.45, 0.82, 0.2)]); p(ZI, [0, 1, 2, 3].map((i) => tube([[0.4 + i * 0.13, 1.0, -0.15], [0.4 + i * 0.13, 1.0, -0.26], [0.5 + i * 0.06, 0.86, -0.3]], { radius: 0.022, segments: 8 }))); }, [[-20.6, 0, 6.6, -30]], [['metal', cx(0.8, 1.2, 0.5, 0.55, 0, 0, 0)], ['metal', cx(0.3, 1.6, 0.9, -0.7, 0, 0, 0)]]);
objeto('Compressor', (p) => { p(TVE, cylinder(0.27, 1.25, { segments: 26, bevel: 0.09, bevelSeg: 3 }).rotate(0, 0, 90).move(0, 0.5, 0)); p(CHAS, [box(0.3, 0.26, 0.26, { round: 0.03 }).move(-0.25, 0.92, 0), box(0.12, 0.2, 0.18, { round: 0.02 }).move(-0.25, 1.12, 0), ...[0, 1, 2, 3, 4].map((i) => box(0.18, 0.012, 0.24).move(-0.25, 1.05 + i * 0.03, 0)), cylinder(0.11, 0.32, { segments: 18, bevel: 0.01 }).rotate(0, 0, 90).move(0.3, 0.89, 0), cylinder(0.2, 0.03, { segments: 24, bevel: 0.004 }).rotate(90, 0, 0).move(-0.25, 0.93, 0.2), cylinder(0.08, 0.03, { segments: 18, bevel: 0.004 }).rotate(90, 0, 0).move(0.3, 0.89, 0.2)]); for (const x of [-0.45, 0.45]) for (const z of [-0.18, 0.18]) p(CHAS, cx(0.05, 0.3, 0.05, x, 0, z, 0.004)); }, [[-24.2, 0, 9.4, 90]], [['metal', cx(1.3, 1.2, 0.6, 0, 0, 0, 0)]]);

/* armários de aço, bancos, pias */
objeto('Armários de vestiário', (p) => { const n = 5, w = 0.38, H = 1.9, D = 0.45; p(ARMC, [cx(n * w, H - 0.1, D - 0.02, 0, 0.1, -0.01, 0.004), cx(n * w - 0.04, 0.1, D - 0.08, 0, 0, -0.02, 0)]); const r = rng(4); for (let i = 0; i < n; i++) for (const k of [0, 1]) { const x = -((n - 1) * w) / 2 + i * w, y = 0.12 + k * 0.89, ab = i === 1 && k === 1; const f = [cx(w - 0.014, 0.87, 0.016, 0, 0, 0, 0.003)], lv = (q) => (ab ? q.move(-w / 2, 0, 0).rotate(0, 0, 0).rotate(0, -70, 0).move(x + w / 2 - 0, y, D / 2 - 0.0) : q.move(x, y, D / 2 - 0.008)); p(ARMC, f.map(lv)); p(preto, [...[0, 1, 2, 3].flatMap((j) => [cx(0.17, 0.006, 0.004, 0, 0.72 + j * 0.022, 0.0085, 0), cx(0.17, 0.006, 0.004, 0, 0.06 + j * 0.022, 0.0085, 0)]), ...(ab ? [] : [])].map(lv)); p(CROMO, [cx(0.02, 0.1, 0.02, w / 2 - 0.05, 0.4, 0.014, 0.004)].map(lv)); } }, [[-37.42, 0, 8.1, 90], [-37.42, 0, 10.0, 90], [-37.42, 0, 11.9, 90], [-34.87, 0, 9.15, -90], [-34.87, 0, 11.05, -90], [-34.42, 0, 9.15, 90], [-34.42, 0, 11.05, 90], [-29.9, 0, 6.68, 0]], [['metal', cx(1.9, 1.9, 0.45, 0, 0, 0, 0)]]);
const banco = (L) => (p) => { p(VELHA, [-0.12, 0, 0.12].map((z) => cx(L, 0.035, 0.1, 0, 0.42, z, 0.006))); for (const x of [-L / 2 + 0.2, L / 2 - 0.2]) p(FERRO, [cx(0.04, 0.42, 0.04, x, 0, -0.13, 0.003), cx(0.04, 0.42, 0.04, x, 0, 0.13, 0.003), cx(0.04, 0.03, 0.3, x, 0.2, 0, 0.003)]); };
objeto('Banco', banco(1.8), [[-36.2, 0, 9.6, 90], [-33.2, 0, 10.2, 90], [-29.0, 0, 14.6, 90], [14.2 + 3.4, 0, 13.2, 0], [20.4, 0, 13.2, 0], [27.1, 0, 5.4, 90]], [['madeira', cx(1.8, 0.45, 0.36, 0, 0, 0, 0)]]);
const LOUCA = mat({ color: '#d6d5cc', rough: 0.18 }).name('Louça').glsl('vec2 q=P.xy; float n=fbm(vec3(q*6.0,1.0),4); s.color=mix(s.color,vec3(0.4,0.34,0.24),smoothstep(0.1,0.6,n)*0.4); s.rough=0.16+0.2*smoothstep(0.0,0.6,n);').tile(1).res(0.5), ESPELHO = mat({ color: '#c8cccb', rough: 0.08, metal: 1 }).name('Espelho').glsl('vec2 q=P.xy; float n=fbm(vec3(q*5.0,1.0),5); s.rough=0.07+0.5*smoothstep(0.1,0.6,n); s.color*=1.0-0.4*smoothstep(0.1,0.6,n);').tile(1).res(0.5);
objeto('Pia', (p) => { const c = lathe([[0.001, 0], [0.09, 0.0], [0.15, 0.05], [0.19, 0.13], [0.2, 0.19]], { segments: 28 }).scale(1.12, 1, 0.8).move(0, 0.66, 0.21); p(LOUCA, [c, cx(0.52, 0.12, 0.05, 0, 0.8, 0.025, 0.01), extrudeShape(rect(0.52, 0.44, 0.1).subtract(rect(0.42, 0.3, 0.09).move(0, -0.02)), 0.03, { axis: 'y', bevel: 0.008, bevelSegments: 2 }).move(0, 0.85, 0.22)]); p(preto, cx(0.41, 0.004, 0.29, 0, 0.838, 0.24, 0)); p(CROMO, [tube([[0, 0.86, 0.06], [0, 0.98, 0.06], [0, 1.0, 0.1], [0, 0.97, 0.18]], { radius: 0.012, segments: 10, smooth: true }), cylinder(0.022, 0.03, { segments: 12, bevel: 0.005 }).move(0, 1.015, 0.055), tube([[0, 0.66, 0.2], [0, 0.5, 0.2], [0, 0.5, 0.02]], { radius: 0.018, segments: 10 })]); p(ESPELHO, cx(0.46, 0.62, 0.006, 0, 1.2, 0.006, 0)); p(CROMO, [cx(0.5, 0.02, 0.014, 0, 1.18, 0.006, 0), cx(0.5, 0.02, 0.014, 0, 1.82, 0.006, 0)]); }, [-37.0, -36.2, -35.4, -34.6].map((x) => [x + 0.2, 0, 13.612, 0]), [['concreto', cx(0.52, 0.9, 0.44, 0, 0, 0.22, 0)]]);

/* escritório */
objeto('Escrivaninha', (p) => { p(COMP, [cx(1.4, 0.035, 0.7, 0, 0.72, 0, 0.005), cx(0.03, 0.72, 0.62, -0.66, 0, 0, 0.003), cx(1.3, 0.4, 0.02, 0, 0.3, -0.28, 0.002)]); p(ARMC, cx(0.42, 0.68, 0.6, 0.46, 0.03, 0, 0.006)); for (let i = 0; i < 3; i++) p(CROMO, cx(0.12, 0.012, 0.02, 0.46, 0.16 + i * 0.22, 0.305, 0.003));
  const bege = mat({ color: '#b3aa92', rough: 0.55 }).name('Plástico bege').glsl('vec2 q=P.xy; float n=fbm(vec3(q*9.0,1.0),4); s.color*=0.88+0.2*n;').tile(1).res(0.5); p(bege, [box(0.38, 0.34, 0.1, { round: 0.02, roundSeg: 2 }).move(-0.2, 1.0, 0.0), extrudeShape(poly([[-0.17, -0.15], [0.17, -0.15], [0.13, 0.13], [-0.13, 0.13]]), 0.26, { bevel: 0.02 }).move(-0.2, 1.0, -0.17), box(0.24, 0.05, 0.24, { round: 0.015 }).move(-0.2, 0.79, -0.06), box(0.44, 0.022, 0.16, { round: 0.006 }).rotate(3, 0, 0).move(-0.2, 0.772, 0.22)]); p(preto, [box(0.3, 0.24, 0.004).move(-0.2, 1.01, 0.051), box(0.41, 0.008, 0.13).rotate(3, 0, 0).move(-0.2, 0.783, 0.22)]); p(BRTX, [[0.35, 0.1, 8], [0.42, 0.0, -14], [0.2, 0.24, 30]].map(([x, z, g], i) => cx(0.21, 0.012, 0.297, 0, 0.756 + i * 0.001, 0, 0).rotate(0, g, 0).move(x, 0, z))); }, [[16.6, 3.6, -4.4, 180], [22.2, 3.6, -3.4, 0], [25.4, 3.6, 1.6, -90], [17.0, 3.6, 1.0, 90], [18.0, 3.6, 7.0, 12], [22.0, 3.6, 10.6, 170], [24.8, 3.6, 7.4, -80]], [['madeira', cx(1.4, 0.76, 0.7, 0, 0, 0, 0)]]);
objeto('Cadeira', (p) => { p(ESTOF, [box(0.44, 0.07, 0.42, { round: 0.03, roundSeg: 2 }).move(0, 0.47, 0), box(0.4, 0.34, 0.05, { round: 0.03, roundSeg: 2 }).rotate(-8, 0, 0).move(0, 0.84, -0.2)]); p(FERRO, [cano(0.024, 0.32, 0, 0.12, 0), tube([[0, 0.43, -0.1], [0, 0.44, -0.26], [0, 0.8, -0.23]], { radius: 0.014, segments: 8 }), ...[0, 1, 2, 3, 4].map((i) => box(0.28, 0.028, 0.04, { round: 0.008 }).rotate(0, 0, -6).move(0.15, 0.1, 0).rotate(0, i * 72, 0)), ...[0, 1, 2, 3, 4].map((i) => cylinder(0.028, 0.03, { segments: 10, bevel: 0.005 }).rotate(90, 0, 0).move(0.28, 0.03, 0).rotate(0, i * 72, 0))]); }, [[16.4, 3.6, -3.6, 160], [22.1, 3.6, -2.6, 190], [24.6, 3.6, 1.7, 80], [17.8, 3.6, 0.9, -70], [18.1, 3.6, 7.8, 200], [21.8, 3.6, 9.8, 10], [21.5, 0, 5.3, 20], [13.4 + 2, 3.6, 12.6, 40]], []);
objeto('Arquivo de aço', (p) => { p(ARMC, cx(0.47, 1.33, 0.6, 0, 0, 0, 0.006)); for (let i = 0; i < 4; i++) { p(ARMC, cx(0.44, 0.31, 0.012, 0, 0.03 + i * 0.325, 0.304, 0.004)); p(CROMO, [cx(0.12, 0.014, 0.022, 0, 0.17 + i * 0.325, 0.316, 0.004), cx(0.07, 0.04, 0.004, 0, 0.24 + i * 0.325, 0.311, 0)]); } }, [[27.35, 3.6, -5.8, -90], [27.35, 3.6, -5.3, -90], [26.8, 3.6, 13.3, 180], [26.3, 3.6, 13.3, 180], [15.2, 3.6, 5.0, 90], [15.2, 3.6, 5.5, 90], [26.9, 0, 4.4, 0], [26.4, 0, 4.4, 0], [20.1, 3.6, 3.2, 180]], [['metal', cx(0.47, 1.33, 0.6, 0, 0, 0, 0)]]);
objeto('Balcão', (p) => { p(COMP, [cx(4.4, 1.0, 0.08, 0, 0.05, 0.3, 0.004), cx(0.08, 1.0, 0.6, -2.16, 0.05, 0, 0.004), cx(0.08, 1.0, 0.6, 2.16, 0.05, 0, 0.004)]); p(preto, cx(4.36, 0.05, 0.05, 0, 0, 0.3, 0)); p(CONC, cx(4.6, 0.05, 0.8, 0, 1.05, 0.02, 0.012)); for (let i = 0; i <= 4; i++) p(CROMO, cx(0.035, 0.95, 0.035, -2.15 + i * 1.075, 1.1, 0.2, 0.004)); p(CROMO, cx(4.34, 0.04, 0.045, 0, 2.05, 0.2, 0.004)); for (const i of [0, 1, 3]) p(VIDRO, cx(1.04, 0.78, 0.008, -1.61 + i * 1.075, 1.27, 0.2, 0)); }, [[22.3, 0, 6.6, 0]], [['madeira', cx(4.5, 1.1, 0.75, 0, 0, 0.02, 0)], ['vidro', cx(4.34, 0.95, 0.04, 0, 1.1, 0.2, 0)]]);

/* do lado de fora */
objeto('Caixa d’água', (p) => { p(CONC, [...[[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]].map(([x, z]) => cx(0.22, 2.6, 0.22, x, 0, z, 0.015)), cx(2.0, 0.16, 2.0, 0, 2.6, 0, 0.02), cx(1.5, 0.2, 0.14, 0, 1.3, -0.75, 0.01), cx(1.5, 0.2, 0.14, 0, 1.3, 0.75, 0.01)]); const AC = mat({ color: '#2e6fa3', rough: 0.5 }).name('Polietileno azul').glsl('vec2 q=P.xy; float n=fbm(vec3(q*4.0,1.0),4), e=fbm(vec3(q.x*9.0,q.y*0.5,4.0),4); s.color*=0.86+0.2*n; s.color=mix(s.color,vec3(0.2,0.2,0.18),smoothstep(0.0,0.6,e)*0.4); s.height=n*0.0004;').tile(2); p(AC, [lathe([[0.001, 0], [0.62, 0], [0.7, 0.06], [0.76, 0.5], [0.8, 0.95], [0.82, 0.97], [0.82, 1.0], [0.8, 1.02]], { segments: 40 }).move(0, 2.76, 0), lathe([[0.84, 0.98], [0.845, 1.05], [0.8, 1.07], [0.5, 1.13], [0.2, 1.16], [0.001, 1.16]], { segments: 40 }).move(0, 2.76, 0), ...[0.25, 0.5, 0.75].map((y) => torus(0.745 + y * 0.07, 0.012, { segments: 24, sides: 8 }).move(0, 2.76 + y, 0))]); p(ZI, [tube([[0.4, 2.8, 0.5], [0.4, 2.4, 0.5], [0.9, 2.4, 0.5], [0.9, 0, 0.5]], { radius: 0.03, segments: 10, steps: 1 })]); }, [[-26.5, 0, -7.4, 0]], [...[[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]].map(([x, z]) => ['concreto', cx(0.24, 2.6, 0.24, x, 0, z, 0)]), ['concreto', cx(2, 0.16, 2, 0, 2.6, 0, 0)], ['borracha', cylinder(0.8, 1.15, { segments: 10 }).move(0, 3.33, 0)]]);
objeto('Caçamba de entulho', (p) => { const f = shape([[-1.3, 0.1], [1.3, 0.1], [1.75, 0.75], [1.75, 1.25], [-1.75, 1.25], [-1.75, 0.75]]), W = 1.6; const o = extrudeShape(f, W).center({ x: false, y: false, z: true }).subtract(extrudeShape(f.offset(-0.03).union(rect(3.4, 0.5).move(0, 1.4)), W - 0.06).center({ x: false, y: false, z: true })); p(EMP, o); p(EMP, [de(-1.82, 1.18, -0.86, 1.82, 1.28, -0.78, 0.01), de(-1.82, 1.18, 0.78, 1.82, 1.28, 0.86, 0.01), de(-1.83, 1.18, -0.86, -1.72, 1.28, 0.86, 0.01), de(1.72, 1.18, -0.86, 1.83, 1.28, 0.86, 0.01)]); for (const x of [-0.9, 0, 0.9]) for (const s of [-1, 1]) p(EMP, de(x - 0.05, 0.12, s * 0.8, x + 0.05, 1.2, s * 0.85, 0.008)); for (const x of [-0.8, 0.8]) for (const s of [-1, 1]) p(FERRO, cylinder(0.05, 0.14, { segments: 14, bevel: 0.01 }).rotate(90, 0, 0).move(x, 0.75, s * 0.9)); p(TERRA, plane(3.2, 1.45, { seg: [20, 9], height: (x, z) => 0.16 * fbm(x * 1.7, z * 1.7, 3) + 0.2 * (1 - (x / 1.7) ** 2) }).move(0, 0.92, 0)); const r = rng(6); p(CONC, Array.from({ length: 16 }, () => box(r.range(0.12, 0.4), r.range(0.08, 0.2), r.range(0.1, 0.3), { round: 0.015, roundSeg: 1 }).rotate(r.range(-40, 40), r.range(0, 180), r.range(-40, 40)).move(r.range(-1.3, 1.3), r.range(1.0, 1.22), r.range(-0.55, 0.55)))); p(VELHA, [box(2.3, 0.04, 0.12).rotate(4, 24, 14).move(0.2, 1.3, 0.1), box(1.7, 0.04, 0.1).rotate(-3, -30, -10).move(-0.6, 1.26, -0.2)]); }, [[-12.0, 0, -1.4, 0], [36.4, 0, 24.6, 90], [-12.9, 0, -17.6, 90]], [['metal', de(-1.75, 0, -0.84, 1.75, 1.28, 0.84, 0)]]);
objeto('Gerador', (p) => { p(EMP, [cx(2.4, 1.25, 1.0, 0, 0.25, 0, 0.02)]); p(CHAS, [cx(2.5, 0.25, 1.05, 0, 0, 0, 0.01), cx(2.44, 0.05, 1.04, 0, 1.48, 0, 0.012)]); for (const s of [-1, 1]) for (const x of [-0.75, 0.05]) { const G = []; for (let i = 0; i < 12; i++) G.push(box(0.6, 0.018, 0.03).rotate(s * 35, 0, 0).move(x, 0.55 + i * 0.05, s * 0.505)); p(preto, [box(0.62, 0.64, 0.006).move(x, 0.83, s * 0.501), ...G]); } p(ARMC, cx(0.4, 0.5, 0.02, 0.85, 0.75, 0.505, 0.005)); p(LENTE, [cylinder(0.04, 0.02, { segments: 14 }).rotate(90, 0, 0).move(0.78, 1.1, 0.52), cylinder(0.04, 0.02, { segments: 14 }).rotate(90, 0, 0).move(0.92, 1.1, 0.52)]); p(ZI, tube([[-0.9, 1.5, 0.2], [-0.9, 1.85, 0.2], [-1.05, 1.98, 0.2]], { radius: 0.045, segments: 12 })); }, [[9.6, 0, -21.6, 0], [15.0, 0, 30.1, 0]], [['metal', cx(2.5, 1.5, 1.05, 0, 0, 0, 0)]]);
objeto('Cabeço de amarração', (p) => { p(CHAS, [lathe([[0.001, 0.62], [0.2, 0.6], [0.27, 0.54], [0.27, 0.48], [0.17, 0.4], [0.14, 0.25], [0.17, 0.08], [0.3, 0.05], [0.3, 0], [0.001, 0]], { segments: 26 }), ...[0, 1, 2, 3, 4, 5].map((i) => cylinder(0.025, 0.03, { segments: 6 }).move(Math.cos(i * 1.047) * 0.245, 0.06, Math.sin(i * 1.047) * 0.245))]); p(VELHA, tube(helix({ radius: 0.18, turns: 3.2, height: 0.13, steps: 16 }), { radius: 0.024, segments: 6, steps: 1 }).move(0, 0.26, 0)); }, [[37.0, 0, 7.6, 0], [37.0, 0, 12.4, 40], [37.0, 0, -5.4, 0], [37.0, 0, 19.6, 90]], [['metal', cx(0.5, 0.62, 0.5, 0, 0, 0, 0)]]);
/* ---------- luminárias ---------- */
const poeLuz = (tipo, L) => L.forEach((q) => LAMPADAS.push([...q, tipo]));
{
  const P = [-14.7 - 2.8, -20.1 - 2.6, -25.5 - 2.4, -11.6].flatMap((z) => [[-32.2, 5.75, z], [-20.6, 5.75, z]]), O = [[-20.6, 5.6, 3], [-12.8, 5.6, 2.6], [-20.6, 5.6, 9], [-20.6, 5.6, 14.9], [-12.4, 5.6, 14.6]];
  objeto('Luminária industrial', (p) => { p(MAQ, lathe([[0.03, 0.34], [0.06, 0.33], [0.09, 0.24], [0.1, 0.2], [0.24, 0.05], [0.26, 0], [0.255, -0.004], [0.23, 0.045], [0.09, 0.19], [0.03, 0.2]], { segments: 28 })); p(luzQuente, sphere(0.075, { seg: 8 }).scale(1, 1.3, 1).move(0, 0.09, 0)); p(FERRO, [cano(0.011, 1.5, 0, 0.33, 0, { segments: 8 }), cylinder(0.05, 0.03, { segments: 14 }).move(0, 1.83, 0)]); }, P.concat(O).map(([x, y, z]) => [x, y - 0.4, z, 0]));
  poeLuz('pendente', P.concat(O).map(([x, y, z]) => [x, y - 0.42, z]));
  const F = [[17, 3.33, 9, 0], [21, 3.33, 11.4, 0], [21, 3.33, 6.6, 0], [25.6, 3.33, 9, 0], [12.2, 7.03, 0.4, 0], [16.8, 7.03, -1.6, 0], [23.5, 7.03, -3.6, 0], [23.5, 7.03, 1.4, 0], [11.4, 7.03, 9.4, 90], [18.6, 7.03, 9.4, 0], [24, 7.03, 9.4, 0], [-33.4, 3.36, -6.4, 90], [-33.4, 3.36, -1.6, 90], [-33.4, 3.36, 3.6, 90], [-36.0, 3.36, 9.8, 90], [-31.2, 3.36, 9.8, 90], [-33.2, 3.36, 15.8, 0]];
  objeto('Luminária fluorescente', (p) => { p(BRTX, [cx(1.28, 0.05, 0.16, 0, -0.05, 0, 0.008), cx(0.05, 0.06, 0.16, -0.62, -0.1, 0, 0.006), cx(0.05, 0.06, 0.16, 0.62, -0.1, 0, 0.006)]); p(luzFria, [-0.04, 0.04].map((z) => cylinder(0.014, 1.19, { segments: 10 }).rotate(0, 0, 90).move(0, -0.075, z))); }, F);
  poeLuz('fluorescente', F.map(([x, y, z, g]) => [x, y - 0.12, z, g]));
  const W = [[-14.55, 4.5, -26.8, 90], [-14.55, 3.1, -12.7, 90], [9.32, 3.2, 11.6, -90], [28.2, 3.2, 8, 90], [-8 + 0.22, 3.1, 14.6, 90], [-33.2, 3.2, 18.22, 0], [-27.8, 2.95, 11.2 - 1.2, 90], [-25.2, 3.0, 12.4 + 1.2, -90], [-18.6, 4.4, 18.22, 0], [-21.4, 3.1, -0.2, 180], [23.9, 6.35, -7.2, 180], [13.55, 4.2, -26, 90]];
  objeto('Arandela tartaruga', (p) => { p(FERRO, [box(0.2, 0.14, 0.05, { round: 0.02, roundSeg: 2 }).move(0, 0, 0.02), torus(0.085, 0.01, { segments: 20, sides: 6 }).scale(1.15, 1, 0.8).rotate(90, 0, 0).move(0, 0, 0.055), ...[-0.05, 0, 0.05].map((x) => tube([[x, -0.066, 0.05], [x, -0.05, 0.11], [x, 0.05, 0.11], [x, 0.066, 0.05]], { radius: 0.005, segments: 5, smooth: true }))]); p(luzQuente, sphere(0.06, { seg: 6 }).scale(1.35, 0.9, 0.7).move(0, 0, 0.055)); }, W);
  poeLuz('arandela', W.map(([x, y, z, g]) => [x + Math.sin((g * Math.PI) / 180) * 0.25, y, z + Math.cos((g * Math.PI) / 180) * 0.25]));
  objeto('Poste', (p) => { p(CONC, extrudeShape(shape([[-0.1, 0], [0.1, 0], [0.065, 9], [-0.065, 9]]), 0.16, { bevel: 0.02 }).center({ x: false, y: false, z: true })); p(ZI, [tube([[0, 8.3, 0], [0.5, 8.9, 0], [1.6, 9.1, 0]], { radius: 0.03, segments: 10, smooth: true })]); p(ZINCO, box(0.62, 0.12, 0.26, { round: 0.05, roundSeg: 2 }).move(1.8, 9.11, 0)); p(LENTE, box(0.5, 0.04, 0.2, { round: 0.02 }).move(1.82, 9.04, 0)); for (const y of [7.4, 7.7, 8.0]) p(BRTX, [cylinder(0.035, 0.08, { segments: 10, bevel: 0.01 }).move(0, y, 0.13), cylinder(0.035, 0.08, { segments: 10, bevel: 0.01 }).move(0, y, -0.13)]); p(FERRO, [cx(0.3, 0.45, 0.2, 0, 1.6, 0.14, 0.01)]); }, [[37.2, 0, -30.2, 135], [13.9, 0, -20.4, 0], [37.1, 0, 15.6, 180], [26.6, 0, 14.95, -90], [-37.2, 0, 30.2, 45], [-13.0, 0, 18.6, 180], [7.2, 0, 20.4, 90], [-7.6, 0, -19.4, -45]], [['concreto', cx(0.24, 9, 0.2, 0, 0, 0, 0)]]);
}
/* ---------- instalações ---------- */
objeto('Ar-condicionado', (p) => { p(BRTX, box(0.82, 0.56, 0.3, { round: 0.02, roundSeg: 2 }).move(0, 0.28, 0.22)); p(preto, cylinder(0.225, 0.006, { segments: 28 }).rotate(90, 0, 0).move(-0.12, 0.28, 0.372)); p(BRTX, [0.06, 0.11, 0.16, 0.21].map((r) => torus(r, 0.005, { segments: 24, sides: 5 }).rotate(90, 0, 0).move(-0.12, 0.28, 0.378)).concat([0, 60, 120].map((g) => box(0.45, 0.012, 0.008).rotate(0, 0, g).move(-0.12, 0.28, 0.38)))); p(preto, Array.from({ length: 8 }, (_, i) => box(0.004, 0.012, 0.22).move(0.411, 0.1 + i * 0.05, 0.22))); p(FERRO, [-0.32, 0.32].flatMap((x) => [viga([x, -0.02, 0], [x, -0.02, 0.4], [0.03, 0.03]), viga([x, -0.3, 0.015], [x, -0.03, 0.36], [0.025, 0.025])])); p(preto, tube([[0.44, 0.16, 0.12], [0.5, 0.1, 0.1], [0.5, -0.5, 0.04], [0.5, -0.9, 0.03]], { radius: 0.018, segments: 8, smooth: true })); }, [[9.47, 5.5, 4.9, -90], [9.47, 5.5, -1.0, -90], [28.03, 5.5, 2.4, 90], [28.03, 5.5, 7.6, 90], [-25.03, 2.7, 6.4, -90], [-25.03, 2.7, 9.4, -90], [21.6, 5.4, 14.03, 0], [15.8, 5.4, 14.03, 0], [-27.97, 2.75, 14.8, 90]]);
objeto('Quadro de luz', (p) => { p(ARMC, [box(0.5, 0.7, 0.2, { round: 0.015, roundSeg: 1 }).move(0, 1.5, 0.1), box(0.44, 0.64, 0.02, { round: 0.008 }).move(0, 1.5, 0.21)]); p(CROMO, box(0.03, 0.08, 0.03, { round: 0.006 }).move(0.16, 1.5, 0.23)); p(ZI, [cano(0.022, 2.2, -0.12, 1.85, 0.05, { segments: 10 }), cano(0.022, 2.2, 0.0, 1.85, 0.05, { segments: 10 }), cano(0.028, 1.15, 0.1, 0, 0.05, { segments: 10 })]); p(FERRO, [2.4, 3.2, 3.9].map((y) => box(0.26, 0.03, 0.09).move(-0.06, y, 0.045))); p(EMP, extrudeShape(ngon(3, 0.09), 0.003).rotate(0, 0, 90).move(0, 1.62, 0.222)); p(preto, extrudeShape(shape([[0.004, 0.045], [-0.022, -0.005], [-0.002, -0.005], [-0.006, -0.04], [0.02, 0.012], [0.0, 0.012]]), 0.002).move(0, 1.615, 0.226)); }, [[-14.56, 0, -10.6, 90], [-8 + 0.03, 0, 4.6, 90], [9.47, 0, -5.4, -90], [28.03, 0, 1.2, 90], [-27.96, 0, 3.4, 90], [-10.4, 0, -20.36, 180], [13.0, 0, -9.4, -90], [27.65, 0, 12.8, -90], [-37.58, 0, -10.4, 90]]);
objeto('Extintor', (p) => { p(TVE, [lathe([[0.001, 0], [0.075, 0], [0.085, 0.015], [0.085, 0.42], [0.07, 0.48], [0.035, 0.52], [0.03, 0.54]], { segments: 22 }).move(0, 0.95, 0.11)]); p(preto, [cx(0.1, 0.03, 0.03, 0.03, 1.5, 0.11, 0.006), cx(0.12, 0.02, 0.025, 0.04, 1.545, 0.11, 0.005), tube([[-0.02, 1.5, 0.11], [-0.11, 1.48, 0.12], [-0.11, 1.2, 0.13], [-0.1, 1.05, 0.15]], { radius: 0.011, segments: 8, smooth: true })]); p(BRTX, extrudeShape(rect(0.13, 0.14), 0.002).move(0, 1.22, 0.198)); p(TVE, cx(0.26, 0.26, 0.006, 0, 1.85, 0.004, 0)); p(BRTX, extrudeShape(textShape('EXTINTOR', { size: 0.03, center: true }), 0.002).move(0, 1.98, 0.009)); }, [[-15.12, 0, -11.2, -90], [-37.58, 0, -14.6, 90], [-8.33, 0, 12.8, -90], [-24.68, 0, 11.0, 90], [9.83, 0, 13.0, 90], [27.68, 0, 6.6, -90], [14.7, 3.6, 8.9, 90], [-28.32, 0, 9.4, -90], [13.02, 0, -23.2, -90], [-28.33, 0, 16.6, -90]]);
{ // canos no teto do túnel, eletrocalha, fios entre os prédios
  const T = []; for (const [x, y, r] of [[-31.55, 3.1, 0.055], [-31.72, 3.13, 0.035], [-31.86, 3.14, 0.025]]) T.push(tube([[x, y, 6.1], [x, y, -9.3], [x, y, -9.5]], { radius: r, segments: 10, steps: 1 })); poe('Túnel', ZI, T); const G = []; for (let z = 5; z > -9; z -= 2.1) G.push(cx(0.5, 0.03, 0.04, -31.7, 3.02, z, 0.004), cano(0.006, 0.36, -31.5, 3.04, z, { segments: 6 }), cano(0.006, 0.36, -31.92, 3.04, z, { segments: 6 })); poe('Túnel', FERRO, G);
  const fio = (a, b, s = 0.5, r = 0.011) => { const P = []; for (let i = 0; i <= 14; i++) { const t = i / 14; P.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) - s * 4 * t * (1 - t), lerp(a[2], b[2], t)]); } return tube(P, { radius: r, segments: 4, caps: 'none' }); };
  const F = []; for (const d of [-0.13, 0.13]) for (const y of [7.4, 7.7, 8.0]) F.push(fio([7.2, y, 20.4 + d], [26.6, y, 14.95 + d], 0.7), fio([26.6, y, 14.95 + d], [37.1, y, 15.6 + d], 0.4), fio([7.2, y, 20.4 + d], [-13, y, 18.6 + d], 0.7), fio([-13, y, 18.6 + d], [-37.2, y, 30.2 + d], 0.8), fio([-7.6, y, -19.4 + d], [13.9, y, -20.4 + d], 0.7), fio([13.9, y, -20.4 + d], [37.2, y, -30.2 + d], 0.8));
  F.push(fio([-7.9, 6.2, 3.2], [9.5, 6.6, 3.0], 0.45, 0.014), fio([-7.9, 6.3, 3.4], [9.5, 6.7, 3.3], 0.55, 0.01), fio([-14.6, 6.4, -14.6], [-7.6, 7.5, -19.4], 0.3), fio([7.2, 7.5, 20.4], [9.5, 6.9, 13.4], 0.2), fio([13.9, 7.5, -20.4], [14.5, 6.9, -7.0], 0.4), fio([-28.0, 3.9, 4], [-25, 5.6, 4.2], 0.2), fio([-28.0, 3.9, 13], [-25, 5.5, 13.4], 0.25)); poe('Fiação', preto, F);
}
/* ---------- letreiros, placas e pintura de chão ---------- */
const demao = (cor, nome) => mat({ color: cor, rough: 0.7 }).name(nome).glsl(`vec2 q=P.xy; float n=fbm(vec3(q*2.2,3.0),5), g=fbm(vec3(q*14.0,7.0),4), f=noise(vec3(q*120.0,1.0)); s.color=$cor*(0.86+0.2*n+0.08*f); s.alpha=smoothstep(-0.42,-0.2,n*0.6+g*0.7+f*0.12)*0.93; s.rough=0.62+0.15*g;`, { cor }).phys({ alpha: 'blend' }).tile(3);
const TBR = demao('#cfccc0', 'Pintura branca'), TAM = demao('#c9921e', 'Pintura amarela'), TVM = demao('#8e2a1e', 'Pintura vermelha'), TPR = demao('#17191a', 'Pintura preta');
const noChao = (z, m, s, x, y, zz, g = 0) => poe(z, m, fillShape(s).rotate(-90, 0, 0).rotate(0, g, 0).move(x, y + 0.004, zz));
const naPar = (z, m, s, x, y, zz, g = 0, f = 0.004) => poe(z, m, fillShape(s).move(0, 0, f).rotate(0, g, 0).move(x, y, zz)); // g: 0 olha +z, 90 olha +x
const letra = (t, h, o = {}) => textShape(t, { font: 'display', size: h, center: true, ...o });
const marca = (t, h) => letra(t, h).union(circle(h * 0.98, 48).subtract(circle(h * 0.84, 48)));
const setaS = (L, h) => shape([[-L / 2, -h * 0.16], [L * 0.12, -h * 0.16], [L * 0.12, -h / 2], [L / 2, 0], [L * 0.12, h / 2], [L * 0.12, h * 0.16], [-L / 2, h * 0.16]]);
const estencil = (s) => s; 
// zona das bombas: moldura listrada e letra no chão e na parede
const zonaB = (z, m, xc, zc, w, d, t) => { const e = 0.14, L = rect(w, d).subtract(rect(w - 2 * e, d - 2 * e)); noChao(z, m, L, xc, 0, zc); const H = []; for (let i = -14; i < 14; i++) H.push(shape([[i * 0.7, -d / 2], [i * 0.7 + 0.24, -d / 2], [i * 0.7 + 0.24 + d, d / 2], [i * 0.7 + d, d / 2]])); let u = H[0]; for (const h of H.slice(1)) u = u.union(h); noChao(z, m, u.intersect(rect(w - 2 * e - 0.12, d - 2 * e - 0.12).subtract(rect(w - 1.5, d - 1.5))), xc, 0, zc); };
zonaB('Pintura A', TAM, 26.7, -17.0, 7.6, 7.6); zonaB('Pintura B', TAM, -30.8, -18.4, 6.6, 7.8);
noChao('Pintura A', TBR, marca('A', 1.15), 24.6, 0, -14.6, 0); noChao('Pintura B', TBR, marca('B', 1.1), -29.2, 0, -21.4, 0);
naPar('Pintura A', TBR, marca('A', 1.25), 34.9, 3.9, -30.65, 0); naPar('Pintura A', TBR, marca('A', 1.25), 37.65, 3.7, -13.6, -90);
naPar('Pintura B', TBR, marca('B', 1.05), -37.6, 2.95, -23.9, 90, 0.016); naPar('Pintura B', TBR, marca('B', 1.15), -26.35 + 5.6, 2.4 + 0.2, -9.4, 180, 0.016);
// setas de caminho
const rumo = (z, m, t, x, y, zz, g, dir, h = 0.62, f) => { const L = letra(t, h).move(dir * -0.45 * (h / 0.62), 0), s = setaS(1.05 * (h / 0.62), 0.72 * (h / 0.62)); naPar(z, m, L.union((dir > 0 ? s : s.rotate(180)).move(dir * 0.62 * (h / 0.62), 0)), x, y, zz, g, f); };
rumo('Pintura A', TBR, 'A', 13.0, 2.75, -11.4, -90, 1, 0.6); rumo('Pintura A', TBR, 'A', 8.7, 2.9, -19.7, 0, 1, 0.6, 0.004); rumo('Pintura A', TBR, 'A', 12.0 + 0.0, 2.7, 22.3, -90, 1, 0.55, 0.004); rumo('Pintura A', TBR, 'A', 30.3, 2.9, -6.7, 0, 1, 0.6, 0.004); rumo('Pintura A', TBR, 'A', 37.65, 3.1, 9.6, -90, 1, 0.75, 0.004);
rumo('Pintura B', TBR, 'B', -8.0, 3.7, -1.4, 90, -1, 0.5, 0.004); rumo('Pintura B', TBR, 'B', -9.2, 2.9, -19.7, 0, -1, 0.6, 0.004); rumo('Pintura B', TBR, 'B', -11.7, 2.7, 22.3, 90, -1, 0.55, 0.004); rumo('Pintura B', TBR, 'B', -35.9, 2.4, 18.0, 0, 1, 0.6, 0.004); rumo('Pintura B', TBR, 'B', -24.0, 2.3, -9.0, 0, 1, 0.7, 0.045);
// letreiros em relevo
const relevo = (z, m, t, h, x, y, zz, g, e = 0.05, f = 'display') => poe(z, m, extrudeShape(textShape(t, { font: f, size: h, center: true }), e, { bevel: 0.006, bevelSegments: 1 }).move(0, 0, e / 2 + 0.01).rotate(0, g, 0).move(x, y, zz));
relevo('Alfândega', FERRO, 'ALFÂNDEGA', 0.62, 9.5, 6.95 - 0.55, 8.9 - 4.9, -90, 0.06, 'serif'); relevo('Alfândega', FERRO, 'ALFÂNDEGA', 0.62, 28, 6.4, 7.6, 90, 0.06, 'serif'); relevo('Armazém', BRTX, 'DOCA 7', 1.0, -14.7, 5.35, -26.9, 90, 0.08); relevo('Oficina', BRTX, 'OFICINA', 0.6, -18.6, 5.1, 18, 0, 0.06);
naPar('Pintura', TBR, letra('DOCA 7', 2.1), 0, 3.5, 30.65, 180, 0.004); naPar('Pintura', TBR, letra('ARMAZÉM 02', 1.1), -26.3, 5.9 + 1.0, -9.0, 0, 0.006); naPar('Pintura', TVM, letra('PERIGO', 0.3), -14.7, 1.6, -21.6, 90, 0.2);
naPar('Pintura', TBR, letra('07', 1.7), 37.65, 3.6, 21.5, -90, 0.004); naPar('Pintura', TBR, letra('03', 1.7), -37.65, 3.6, 24.6, 90, 0.004);
// placas de aço
const placa = (z, w, h, fundo, L, x, y, zz, g) => { const lv = (q) => q.rotate(0, g, 0).move(x, y, zz); poe(z, fundo, lv(box(w, h, 0.006, { round: 0.0025, roundSeg: 1 }).move(0, 0, 0.006))); poe(z, FERRO, [-1, 1].flatMap((i) => [-1, 1].map((j) => lv(cylinder(0.009, 0.006, { segments: 8 }).rotate(90, 0, 0).move(i * (w / 2 - 0.03), j * (h / 2 - 0.03), 0.011))))); for (const [m, s] of L) poe(z, m, lv(extrudeShape(s, 0.0014).move(0, 0, 0.0098))); };
const tx = (t, h, x = 0, y = 0) => textShape(t, { size: h, center: true }).move(x, y), P1 = AZUX, moldura = (w, h) => rect(w - 0.03, h - 0.03).subtract(rect(w - 0.05, h - 0.05)), tri = (r) => ngon(3, r).rotate(90);
const aviso = (t1, t2) => [[preto, rect(0.56, 0.13).move(0, 0.115)], [preto, tx(t2, 0.042, 0, -0.06)], [EMP, tx(t1, 0.075, 0, 0.115)]];
for (const [x, y, z, g] of [[-14.66, 1.75, -24.2 + 3.5 - 0.7, 90], [9.45, 1.8, 13.1, -90], [-8.0, 1.8, 13.0 - 0.1, 90], [28.05, 1.8, 10.3, 90]]) placa('Placas', 0.62, 0.42, EMP, aviso('ATENÇÃO', 'USE CAPACETE'), x + Math.sin((g * Math.PI) / 180) * 0.05, y, z, g);
for (const [x, y, z, g] of [[13.35, 1.8, -21.6, 90], [-27.95, 1.8, 13.4, 90], [-14.64, 2.0, -14.8, 90], [-25.05, 1.9, 1.6, -90]]) placa('Placas', 0.62, 0.42, EMP, aviso('PERIGO', 'ALTA TENSÃO'), x, y, z, g);
for (const [t, x, y, z, g] of [['TRILHOS', 4.95, 2.6, -19.66 - 0.04, 0], ['CAIS', 27.4 + 1.5, 2.3, -7.35, 180], ['VESTIÁRIO', -30.7, 2.3, 18.06, 0], ['PÁTIO A', 13.0 - 0.06, 3.2, -28.95 + 5.8 + 0.0, -90], ['ARMAZÉM B', -14.64, 2.9, -10.9, 90], ['OFICINA', -7.94, 3.0, 16.6, 90], ['ALFÂNDEGA', 9.44, 3.0, 9.9, -90], ['SAÍDA', -8.36, 2.75, 14.6, -90], ['SAÍDA', 27.62, 2.95, 8.0, -90]]) { const w = 0.3 + t.length * 0.115; placa('Placas', w, 0.3, P1, [[BRTX, tx(t, 0.115).union(moldura(w, 0.3))]], x, y, z, g); }
// linhas do pátio de contêineres e faixas de segurança
for (const [x, z, w, d] of [[17.6, -21.2, 0.12, 7.4], [21.2, -21.2, 0.12, 7.4], [34.6, -20.4, 0.12, 8], [30.4, -8.2, 0.0, 0]]) if (w) noChao('Pintura', TBR, rect(w, d), x, 0, z); noChao('Pintura', TBR, rect(3.7, 0.12), 19.4, 0, -17.5); noChao('Pintura', TBR, rect(3.7, 0.12), 19.4, 0, -24.9);
for (let i = 0; i < 9; i++) { noChao('Pintura', TBR, rect(0.42, 2.6), -3.4 + i * 0.86, 0.001, 19.3 - 0.0); } for (let i = 0; i < 6; i++) noChao('Pintura', TAM, rect(2.2, 0.13), 29.6 + 0, 0.002, -5.2 + i * 3.6, 90);
for (const [x, z, g] of [[33.6, -4.2, 90], [32.9, 11.0, 90], [-19, -13.0, 180], [6.2, -4.6, 90]]) noChao('Pintura', TBR, setaS(2.2, 0.9), x, 0.002, z, g);
// listras de perigo nas quinas da plataforma e nas colunas
const listra = (w, h) => { let u = null; for (let i = -Math.ceil(h / 0.24) - 1; i * 0.24 < w + 0.1; i++) { const q = shape([[-w / 2 + i * 0.24, -h / 2], [-w / 2 + i * 0.24 + 0.12, -h / 2], [-w / 2 + i * 0.24 + 0.12 + h, h / 2], [-w / 2 + i * 0.24 + h, h / 2]]); u = u ? u.union(q) : q; } return u.intersect(rect(w, h)); };
naPar('Pintura', TPR, listra(4.7, 0.13), 16.63, 1.14, -14.8, 90, 0.004); for (const z of [-14.7, -20.1, -25.5]) for (const g of [0, 90, 180, 270]) naPar('Pintura', TPR, listra(0.4, 1.0), -26.35 + 0, 0.95, z, g, 0.23);
/* ---------- sujeira, poças e mato ---------- */
const sujo = mat({ color: '#2a251f', rough: 0.95 }).name('Sujeira de pé de parede').glsl(`vec2 q=P.xy; float y=q.y/0.9, n=fbm(vec3(q.x*2.1,q.y*2.4,3.0),5), e=fbm(vec3(q.x*11.0,q.y*0.9,6.0),4), g=fbm(vec3(q*16.0,2.0),4); s.color=mix(vec3(0.05,0.042,0.034),vec3(0.055,0.07,0.03),smoothstep(0.1,0.5,noise(vec3(q.x*1.3,q.y,9.0)))*0.7)*(0.8+0.5*g); s.alpha=sat(pow(1.0-sat(y+0.25*n+0.2*e),1.7)*0.85+0.1*g*(1.0-y))*smoothstep(1.0,0.75,y); s.rough=0.95;`).phys({ alpha: 'blend' }).tile(4, 0.9);
const sujeira = (z, a, b, sai, tira = [], y = 0) => { const L = compr(a, b), lv = naParede(a, b); let x = 0.05; const c = [...tira].sort((p, q) => p[0] - q[0]).concat([[L - 0.05, L + 9]]); for (const [p, q] of c) { if (p - x > 0.15) poe(z, sujo, lv(plane(p - x, 0.9).rotate(90, 0, 0).move((x + p) / 2, y + 0.45, sai))); x = Math.max(x, q); } };
const vv = (W, g = 0.24) => W.V.filter((v) => !(v.y > 0.5)).map((v) => [v.u - v.w / 2 - g, v.u + v.w / 2 + g]);
for (const [a, b, us] of [[[-14.7, -31], [38, -31]], [[38, -31], [38, 31]], [[38, 31], [-38, 31]], [[-38, 31], [-38, 18]]]) { const L = compr(a, b), n = Math.round(L / 4), t = Array.from({ length: n + 1 }, (_, i) => clamp((i * L) / n, 0.2, L - 0.2)).map((u) => [u - 0.22, u + 0.22]); void us; const A = [a[0] === b[0] ? a[0] - Math.sign(a[0]) * 0 : a[0], a[1]]; sujeira('Sujeira', A, b, 0.055, t); }
sujeira('Sujeira', [-38, -9], [-14.7, -9], 0.045, [[3.3, 5.9]]); sujeira('Sujeira', [-14.7, -9], [-14.7, -31], 0.045, [[2.6, 4.8], [15.6, 20]]); sujeira('Sujeira', [-28, 18], [-28, -9], 0.03, [[5.7, 7.9]]); sujeira('Sujeira', [-25, 0], [-25, 18], 0.027, [[11.4, 13.4]]); sujeira('Sujeira', [-25, 18], [-8, 18], 0.027, [[4.2, 8.5]]); sujeira('Sujeira', [-8, 18], [-8, 0], 0.027, [[2.4, 4.4]], 0.03); sujeira('Sujeira', [-8, 0], [-25, 0], 0.027, [[12.4, 14.4]], 0.03); sujeira('Sujeira', [9.5, 14], [28, 14], 0.035, [], 0.03); sujeira('Sujeira', [28, 14], [28, -7], 0.035, [[4.8, 7.2]], 0.03); sujeira('Sujeira', [28, -7], [9.5, -7], 0.035, [[14.6, 18.5]]); sujeira('Sujeira', [9.5, -7], [9.5, 14], 0.035, [[17.6, 19.6]], 0.03); sujeira('Sujeira', [-38, 18], [-28, 18], 0.03, [[3.3, 6.4]]);
for (const [a, b, V0] of [[...mA1, []], [...mA2, []], [...mM2, [[2.4 + 3.6, 9.4], [16.2, 21.8]]], [...mM5, [[3.2, 8.3]]], [...mQ, [[3.3, 6.7]]], [...mS1, []], [...mS2, []], [...mE, [[2.7, 7.7]]], [...mW, [[5.3, 10.3]]]]) { sujeira('Sujeira', a, b, 0.035, V0); const L = compr(a, b), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; const nx = uz * 0.3, nz = -ux * 0.3; sujeira('Sujeira', [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz], 0.035, V0.map(([p, q]) => [L - q, L - p])); }
const manchaM = (nome, corpo, blend = true) => mat({ color: '#111111', rough: 0.3 }).name(nome).glsl(corpo).phys({ alpha: 'blend' });
const POCA = manchaM('Poça d’água', `vec2 q=P.xz; float r=length(q/vec2(1.35,0.8)), n=fbm(vec3(q*1.5,SEED*9.0),4); float d=1.0-r+0.42*n; s.color=vec3(0.03,0.028,0.024); s.alpha=smoothstep(0.02,0.16,d)*0.62; s.rough=mix(0.5,0.045,smoothstep(0.04,0.2,d)); s.height=0.0;`), OLEO = manchaM('Mancha de óleo', `vec2 q=P.xz; float r=length(q), n=fbm(vec3(q*2.6,SEED*9.0),5), g=fbm(vec3(q*11.0,4.0),4); float d=1.0-r*1.15+0.55*n; s.color=vec3(0.014,0.013,0.012); s.alpha=(smoothstep(0.0,0.4,d)*0.72+smoothstep(-0.1,0.1,d)*0.12)*(0.85+0.3*g); s.rough=mix(0.8,0.34,smoothstep(0.2,0.6,d));`), PNEUS = manchaM('Marca de pneu', `vec2 q=P.xz; float n=fbm(vec3(q.x*0.9,q.y*9.0,3.0),4), g=fbm(vec3(q*vec2(6.0,30.0),5.0),3), e=1.0-smoothstep(0.08,0.12,abs(q.y+0.03*sin(q.x*1.3))), x=1.0-smoothstep(1.9,2.9,abs(q.x)); float s1=smoothstep(0.35,0.6,fract(q.x*11.0)); s.color=vec3(0.02,0.019,0.018); s.alpha=e*x*(0.34+0.4*n+0.15*g)*(0.65+0.35*s1); s.rough=0.7;`);
const giro = (L) => L.map(([x, z, g = 0, y = 0.005]) => { const a = (g * Math.PI) / 180; return { p: [x, y, z], n: [0, 1, 0], t: [Math.cos(a), 0, -Math.sin(a)], face: -1, i: 0, r: 0.5 }; });
add('Poças', plane(2.9, 1.9), POCA, { instances: giro([[4.9, -2.4, 20], [-5.0, 2.6, 80], [31.2, 1.0, 100], [34.6, 7.6, 30], [17.2, -26.6, 10], [30.6, -25.4, 60], [-20.0, 28.9, 5], [-31.6, 21.4, 40], [5.4, 17.3, 0], [-26.6, 9.2, 92], [22.6, 26.0, 15], [-9.6, -26.4, 30], [-4.6, -11.0, 75]]), inst: { scale: [0.75, 1.25] } });
add('Manchas de óleo', plane(2.4, 2.4), OLEO, { instances: giro([[21.0, -12.2, 0], [-18.2, 5.2, 40, 0.007], [-21.4, 7.4, 90, 0.007], [-14.6, 11.9, 20, 0.007], [24.6, 17.3, 0], [-19.4, 25.6, 0], [17.4, -10.4, 70], [-22.6, -24.4, 30, 0.007], [9.8, -20.9, 10], [3.6, 6.4, 60], [-33.2, -13.4, 0, 0.007], [30.4, 20.4, 40], [-24.0, 3.0, 0, 0.007]]), inst: { scale: [0.6, 1.1] } });
add('Marcas de pneu', plane(6, 0.3), PNEUS, { instances: giro([[17.6, 21.9, 14], [18.2, 23.6, 11], [-16.6, 23.6, -6], [-16.4, 25.2, -4], [33.0, -2.6, 88], [34.5, -2.4, 91], [27.4, 25.2, 4], [27.0, 26.8, 7], [15.8, -25.0, 3], [15.9, -26.7, 1], [5.4, -9.2, 86], [7.0, -9.0, 89], [-29.0, 26.6, 170]]) });
/* mato nas juntas e no quintal */
{
  const r = rng(21), G = [], pe = (x0, z0, x1, z1, n) => { for (let i = 0; i < n; i++) G.push([lerp(x0, x1, r.next()) + r.range(-0.05, 0.05), 0, lerp(z0, z1, r.next()) + r.range(-0.05, 0.05)]); };
  pe(-27.7, -8.8, -8.4, -8.75, 34); pe(-27.8, -8.6, -27.75, -0.4, 14); pe(-20, -0.75, -8.4, -0.7, 16); pe(-24, -8, -9, -6.4, 22); pe(-24, -3.0, -14, -1.4, 16); pe(37.45, -30, 37.5, 30, 34); pe(-37, 30.4, 37, 30.45, 40); pe(-14, -30.4, 37, -30.45, 24); pe(-37.45, 19, -37.5, 30, 12); pe(13.7, -22, 13.75, -8, 9); pe(-14.4, -20.5, -14.35, -13.8, 5); pe(-8.4, -19.8, 8, -19.75, 0); pe(12.4, 15, 12.45, 23, 7); pe(28.8, 14.8, 29, 14.4, 2);
  const mg = join([0, 60, 120].map((g) => card(0.55, 0.42, { nx: 1, ny: 2, bend: 14, normal: 'up' }).move(0, 0, 0.03).rotate(0, g, 0)));
  const capim = mat({ color: '#5d6b32', rough: 0.9 }).name('Capim').glsl(`vec2 u=ST; float a=0.0, t=0.0; vec3 c=vec3(0.0); for(int i=0;i<16;i++){ float f=float(i), h1=hash(f*1.37+0.3), h2=hash(f*2.71+4.0), h3=hash(f*5.1+9.0); float x0=0.5+(h1-0.5)*0.42, H=0.45+0.53*h2, k=(h3-0.5)*0.75, y=u.y/H; if(y>1.0) continue; float x=x0+k*y*y, w=0.017*(1.0-y*y)+0.0015; float e=1.0-smoothstep(w*0.75,w,abs(u.x-x)); if(e>a){ a=e; c=mix(vec3(0.13,0.17,0.045),vec3(0.3,0.27,0.11),h2*h3*1.3)*(0.55+0.6*y); } } s.color=c; s.alpha=a; s.rough=0.85;`).phys({ alpha: 'cutout', double: true });
  add('Mato', mg, capim, { instances: G, inst: { scale: [0.45, 1.15], tilt: 7, seed: 4 } });
  const lixo = [[-13.9, -12.6], [6.4, 15.6], [-6.4, 5.9], [29.5, -1.2], [21.4, -24.6], [-26.7, 2.8], [14.4, 22.9], [-34, 25], [10.4, -25.4], [-17.8, -7.0], [31, 25.6], [3.6, -16.7], [-7.2, 19.4]].map(([x, z], i) => [x, z, i * 47, 0.012]);
  add('Papéis soltos', plane(0.21, 0.297, { seg: [4, 5], height: (x, z) => 0.008 * Math.sin(x * 22) + 0.01 * Math.cos(z * 17) }), mat({ color: '#b9b4a5', rough: 0.9 }).name('Papel velho').glsl('vec2 q=P.xz; float n=fbm(vec3(q*9.0,1.0),4), l=step(0.55,fract(q.y*70.0))*step(abs(q.x),0.08)*step(q.y,0.1)*step(-0.12,q.y)*step(0.25,noise(vec3(q.x*90.0,floor(q.y*70.0)*3.0,2.0))+0.45); s.color=vec3(0.5,0.47,0.4)*(0.85+0.3*n)*(1.0-0.6*l); s.rough=0.9;').res(4).phys({ double: true }), { instances: giro(lixo.concat(lixo.map(([x, z, g]) => [x + 0.7, z - 0.9, g + 77, 0.012]))) });
}
/* ---------- o porto em volta: só se vê por cima do muro ---------- */
{
  const Z = 'Porto', AZG = pintado('#2f5f8f', 'Azul de guindaste', 0.4), VMG = pintado('#a63a26', 'Vermelho de casco', 0.6), CZ = pintado('#aeb1ad', 'Cinza de silo', 0.5), BRN = pintado('#c4c4bb', 'Branco de navio', 0.45);
  // chão de fora e água
  poe(Z, ASF, [[-90, -80, 46, -31.35], [-90, 31.35, 46, 80], [-90, -31.35, -38.35, 31.35], [38.35, -31.35, 46, 31.35]].map(([a, b, c, d]) => plane(c - a, d - b).move((a + c) / 2, -0.02, (b + d) / 2)));
  const agua1 = mat({ color: '#2f4a4c', rough: 0.12 }).name('Água do porto').glsl('vec2 q=P.xy; float n=fbm(vec3(q*0.7,1.0),5), m=noise(vec3(q*2.6,5.0)); s.color=vec3(0.028,0.06,0.062)*(0.9+0.2*n); s.height=(n*0.05+m*0.012); s.rough=0.1;').tile(8);
  poe(Z, agua1, plane(120, 220).move(106, -1.8, 0)); poe(Z, CONC, de(45.4, -3, -110, 46, 0.1, 110, 0.03));
  // guindaste de cais: pórtico, lança sobre a água, cabine e tirantes
  const guind = (zc) => { const G = [], v = (a, b, s) => G.push(arch.beam(a, b, [s, s], { edge: 0.02 })), x0 = 47.5, x1 = 60, H = 27, w = 7;
    for (const z of [zc - w, zc + w]) { v([x0, 0, z], [x0, H, z], 0.9); v([x1, 0, z], [x1, H, z], 0.9); v([x0, 9, z], [x1, 9, z], 0.7); v([x0, H, z], [x1, H, z], 0.8); v([x0, 9, z], [x1, H, z], 0.45); v([x0, 0.8, z], [x1, 0.8, z], 0.6); v([x1, H, z], [x1 - 3, H + 17, zc + (z - zc) * 0.25], 0.6); v([x0, H, z], [x1 - 3, H + 17, zc + (z - zc) * 0.25], 0.45); }
    for (const x of [x0, x1]) { v([x, 9, zc - w], [x, 9, zc + w], 0.7); v([x, H, zc - w], [x, H, zc + w], 0.8); }
    for (const z of [zc - 1.7, zc + 1.7]) { v([x0 - 14, H + 1.2, z], [x1 + 34, H + 1.2, z], 0.75); for (let i = 0; i < 15; i++) v([x0 - 14 + i * 4, H + 1.2, z], [x0 - 14 + i * 4 + 2, H - 0.4, z], 0.22), v([x0 - 14 + i * 4 + 2, H - 0.4, z], [x0 - 14 + i * 4 + 4, H + 1.2, z], 0.22); v([x0 - 14, H - 0.4, z], [x1 + 34, H - 0.4, z], 0.35); v([x1 - 3, H + 17, zc], [x1 + 30, H + 1.4, z], 0.18); v([x1 - 3, H + 17, zc], [x1 + 14, H + 1.4, z], 0.18); v([x1 - 3, H + 17, zc], [x0 - 12, H + 1.4, z], 0.2); }
    for (let i = 0; i < 16; i++) v([x0 - 14 + i * 3.9, H + 1.2, zc - 1.7], [x0 - 14 + i * 3.9, H + 1.2, zc + 1.7], 0.25);
    poe(Z, AZG, G); poe(Z, BRN, [cx(6, 3.4, 4.6, x0 - 3, H + 1.6, zc, 0.05), cx(2.2, 2.3, 2, x1 + 9, H - 4, zc, 0.05)]); poe(Z, VIDRO, cx(2.24, 1.1, 2.04, x1 + 9, H - 3.4, zc, 0)); for (const z of [-0.5, 0.5]) poe(Z, FERRO, tube([[x1 + 13, H - 0.6, zc + z], [x1 + 13, 13, zc + z]], { radius: 0.05, segments: 4, steps: 1 })); poe(Z, EMP, cx(6, 0.6, 2.4, x1 + 13, 12.4, zc, 0.04)); };
  guind(-13); guind(27);
  // navio: casco, contêineres no convés e a torre
  { const C = shape([[-9, -70], [9, -70], [11, -55], [11, 45], [7, 62], [0, 74], [-7, 62], [-11, 45], [-11, -55]]); const cs = extrudeShape(C, 11, { axis: 'y' }); const b = cs.bounds(); const m = cs.move(76, -2 - b.min[1], 0); poe(Z, VMG, m); poe(Z, BRN, [cx(20, 14, 9, 76, 9, 47, 0.08), cx(24, 2.6, 6, 76, 23, 46, 0.08), cx(6, 7, 5, 76, 20, 52, 0.08), cx(0.8, 8, 0.8, 76, 25.6, 46, 0.03)]); const J = []; for (let y = 0; y < 5; y++) for (let i = 0; i < 9; i++) J.push(cx(1.1, 1, 0.1, 67.5 + i * 2.1, 10.6 + y * 2.5, 42.45, 0)); poe(Z, preto, J); poe(Z, preto, cx(22, 1.1, 0.1, 76, 23.9, 42.95, 0));
    const r = rng(12), cor = Object.values(TINTA); for (let z = -60; z < 36; z += 6.5) for (let i = 0; i < 8; i++) { const h = r.int(2, 5); for (let y = 0; y < h; y++) poe(Z, r.pick(cor), cx(2.42, 2.57, 6.05, 67.2 + i * 2.52, 9 + y * 2.6, z, 0)); } }
  // silos com passarela
  for (let i = 0; i < 4; i++) { const x = -62 + i * 8.4, z = -50; poe(Z, CZ, lathe([[3.95, 0], [3.95, 17], [4.05, 17.05], [4.05, 17.25], [2.0, 19.6], [0.7, 19.9], [0.7, 20.6], [0.001, 20.6]], { segments: 36 }).move(x, 0, z)); for (let k = 1; k < 9; k++) poe(Z, CZ, torus(3.98, 0.06, { segments: 36, sides: 5 }).move(x, k * 1.95, z)); }
  { const T = []; for (const s of [-0.8, 0.8]) T.push(arch.beam([-66, 21.2, -50 + s], [-33, 21.2, -50 + s], [0.2, 0.3])); for (let i = 0; i < 17; i++) T.push(arch.beam([-66 + i * 2.06, 21.2, -50.8], [-66 + i * 2.06, 22.3, -50.8], [0.06, 0.06]), arch.beam([-66 + i * 2.06, 21.2, -49.2], [-66 + i * 2.06, 22.3, -49.2], [0.06, 0.06])); for (const s of [-0.8, 0.8]) T.push(arch.beam([-66, 22.3, -50 + s], [-33, 22.3, -50 + s], [0.06, 0.06])); T.push(cx(3, 5, 3, -31.5, 20, -50, 0.04), cx(1.2, 20, 1.2, -31.5, 0, -50, 0.03)); poe(Z, CZ, T); }
  // galpões, chaminé listrada e caixa d'água de torre
  const galpao = (x, z, w, d, h, m, g = 0) => { const s = shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + w * 0.13], [-w / 2, h]]), q = extrudeShape(s, d).rotate(0, g, 0).move(x, 0, z); poe(Z, m, q); poe(Z, ZINCO, extrudeShape(shape([[-w / 2 - 0.5, h - 0.06], [0, h + w * 0.13 + 0.05], [w / 2 + 0.5, h - 0.06], [w / 2 + 0.5, h + 0.12], [0, h + w * 0.13 + 0.25], [-w / 2 - 0.5, h + 0.12]]), d + 1).rotate(0, g, 0).move(x, 0, z)); };
  galpao(8, -50, 22, 26, 9, ONDA); galpao(33, -52, 20, 28, 10.5, tijolo); galpao(-58, 6, 24, 34, 9.5, CREME); galpao(-2, 54, 30, 24, 10, ONDA); galpao(-40, 56, 22, 26, 9, tijolo);
  { const P = []; for (let i = 0; i < 9; i++) { const a = i / 9, b = (i + 1) / 9; poe(Z, i % 2 ? BRN : VMG, lathe([[lerp(2.0, 1.25, a), a * 36], [lerp(2.0, 1.25, b), b * 36]], { segments: 28 }).move(-50, 0, 48)); } poe(Z, FERRO, torus(1.5, 0.08, { segments: 28, sides: 6 }).move(-50, 34, 48)); void P; }
  { const T = [], x = 30, z = 50; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) T.push(arch.beam([x + a * 3.2, 0, z + b * 3.2], [x + a * 2.2, 19, z + b * 2.2], [0.35, 0.35])); for (const y of [5, 10, 15]) { const k = lerp(3.2, 2.2, y / 19); for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) T.push(arch.beam([x + a * k, y, z + b * k], [x + c * k, y, z + d * k], [0.18, 0.18]), arch.beam([x + a * k, y, z + b * k], [x + c * k * 0.93, y + 4.8, z + d * k * 0.93], [0.09, 0.09])); } poe(Z, CZ, T); poe(Z, CZ, lathe([[0.001, 18.6], [2, 18.9], [3.6, 20], [3.7, 20.3], [3.7, 24.6], [3.5, 24.9], [0.4, 26.6], [0.001, 26.7]], { segments: 36 }).move(x, 0, z)); }
  // pilhas de contêineres atrás do muro sul e norte
  { const r = rng(5), cor = Object.values(TINTA); for (const [x0, z0] of [[14, 38], [-22, -37]]) for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { const h = r.int(3, 5); for (let y = 0; y < h; y++) poe(Z, r.pick(cor), cx(6.05, 2.57, 2.42, x0 + i * 6.4, y * 2.6, z0 + k * 2.6, 0)); } }
}
// palmeiras do lado de fora, uma malha só repetida
{
  const A = [[-44, 10], [-43.6, -3], [-44.4, 22], [-20, 37.5], [-7, 36.6], [10, 36.2], [-26, -36.5 - 6]]; tree('Palmeira', { kind: 'palm', height: 13, seed: 4, instances: A.map(([x, z], i) => ({ p: [x, 0, z], n: [0, 1, 0], t: [Math.cos(i * 1.7), 0, Math.sin(i * 1.7)], face: -1, i, r: 0.5 })), inst: { scale: [0.85, 1.15], seed: 3 } });
}
/* ---------- junta tudo ---------- */
for (const [k, { m, L }] of SACO) add(k, join(L), m);
/* pontos do jogo: grupos vazios com nome, que viram nós no arquivo */
const JOGO = {
  NASCE_ATAQUE: [[-7, 29], [-4, 28.6], [-1, 27.4], [2, 27.2], [5, 29.4], [-6, 25], [0, 24.8], [4, 24.6]].map(([x, z]) => [x, 0, z, 180]),
  NASCE_DEFESA: [[-8, -29], [-5, -29.4], [-2, -28.6], [1, -29], [4, -28.4], [8.5, -27.6], [-3, -26], [2, -25.6]].map(([x, z]) => [x, 0, z, 0]),
  BOMBA_A: [[26.6, 0, -16.6, 0]], BOMBA_B: [[-30.4, 0, -17.6, 0]],
  LUGAR_Meio: [[4.5, 0, 0, 0]], LUGAR_Passarela: [[0, 3.6, 7.8, 0]], LUGAR_Cais: [[33, 0, 3, 0]], LUGAR_Alfandega: [[20, 0, 9, 0]], LUGAR_Escritorio: [[20, 3.6, 0, 0]], LUGAR_Oficina: [[-16, 0, 8, 0]], LUGAR_Mezanino: [[-10.5, 3.6, 7.5, 0]], LUGAR_Vestiario: [[-33, 0, 10, 0]], LUGAR_Tunel: [[-33.4, 0, -2, 0]], LUGAR_Beco: [[-26.5, 0, 6, 0]], LUGAR_Quintal: [[-17, 0, -4.5, 0]], LUGAR_Plataforma: [[12, 1.2, -14.7, 0]], LUGAR_Jirau: [[-25, 3.05, -29, 0]],
};
for (const k in JOGO) JOGO[k].forEach(([x, y, z, g], i, L) => group(k + (L.length > 1 ? '_' + (i + 1) : ''), { at: [x, y, z], rotate: [0, g, 0] }));
/* colisão: um corpo por tipo de chão ou parede, invisível no jogo */
const verCol = param('verColisao', false, { label: 'Ver colisão', section: 'Jogo' });
{
  const T = new Map(); for (const [t, m] of COL) { if (!T.has(t)) T.set(t, []); T.get(t).push(m); }
  const cor = { concreto: '#9a9a98', metal: '#5b7fa6', madeira: '#b58a4e', vidro: '#9fd2dd', grade: '#d8b13a', saco: '#a08f62', borracha: '#444444', tecido: '#775577' };
  for (const [t, L] of T) add('COLISAO_' + t, join(L), mat({ color: cor[t] ?? '#888888', rough: 0.9 }), { hidden: !verCol });
}
/* lâmpadas: um nó por lâmpada, para o motor acender onde ela está pendurada */
{ const N = {}; for (const q of LAMPADAS) { const t = q.at(-1), n = (N[t] = (N[t] ?? 0) + 1), g = q.length > 4 ? q[3] : 0; group(`LUZ_${t}_${n}`, { at: [q[0], q[1], q[2]], rotate: [0, g, 0] }); } }
scene({ light: 'dia', floor: false, turn: 25 }); camera({ az: 25, el: 42, fov: 34 });
