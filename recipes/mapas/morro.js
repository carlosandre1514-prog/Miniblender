// MORRO: mapa de morro com favela, da entrada (y = 0) até o campo no topo (y = 26). Metros; x para a direita, z para a frente, y para cima.
/* ---------- materiais em repetição ---------- */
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
const lona = (cor, nome) => mat({ color: cor, rough: 0.6 }).name(nome).glsl(`
  vec2 q=P.xy; float a=max(line(abs(fract(q.x/0.009)-0.5)*0.009,0.0007),line(abs(fract(q.y/0.009)-0.5)*0.009,0.0007))*fine(0.009), m=fbm(vec3(q*1.6,2.0),4), n=fbm(vec3(q*8.0,6.0),4), v=ridge(vec3(warp(vec3(q,1.0),0.2,1.8)*1.7),4);
  s.color=$cor*(0.9+0.2*m+0.08*a); s.color=mix(s.color,vec3(0.2,0.175,0.145),smoothstep(0.0,0.6,n*0.5+m*0.6)*0.45); s.height=a*0.0002+v*0.005+m*0.004; s.rough=0.55+0.15*n;
`, { cor }).tile(2);
const vidro = mat({ color: '#28343a', rough: 0.12 }).name('Vidro sujo').glsl(`
  vec2 q=P.xy; float n=fbm(vec3(q*3.0,1.0),5), e=fbm(vec3(q.x*11.0,q.y*0.6,4.0),4), po=smoothstep(-0.5,0.9,n+0.4*e); s.color=mix(vec3(0.02,0.027,0.03),vec3(0.2,0.19,0.165),0.12+po*0.3); s.rough=mix(0.09,0.5,po); s.height=0.0;
`).tile(2).res(0.5);
const luz = (cor, power) => mat({ color: '#f4f1e6', rough: 0.4, emit: cor, power }).name('Luz ' + cor).tile(0.5).res(0.1);
const preto = mat({ color: '#121314', rough: 0.7 }).name('Preto fosco').glsl(`vec2 q=P.xy; float n=fbm(vec3(q*8.0,1.0),4); s.color*=0.9+0.3*n; s.rough=0.62+0.14*n;`).tile(1).res(0.4);
/** tijolo baiano: bloco furado de 29 x 19 cm, frisado, com massa escorrida na junta */
const tijolo = mat({ color: '#a8552f', rough: 0.88 }).name('Tijolo baiano').glsl(`
  vec2 q=P.xy; q+=0.004*vec2(noise(vec3(q*5.0,1.0)),noise(vec3(q*5.0,6.0)));
  vec4 b=bricks(q,vec2(0.3,0.2),0.016); float gr=noise(vec3(q*260.0,1.0)), n=fbm(vec3(q*26.0,b.w*9.0),4), g=fbm(vec3(q*0.8,2.0),4), m=noise(vec3(q*34.0,4.0));
  float t=smoothstep(-0.001,0.005,b.z+m*0.005), fr=smoothstep(0.25,0.75,abs(fract(q.y/0.0222)-0.5)*2.0);
  vec3 c=ramp3(vec3(0.3,0.105,0.05),vec3(0.43,0.165,0.08),vec3(0.52,0.24,0.13),fract(b.w*7.31)); c*=0.86+0.3*n+0.08*gr; c*=0.86+0.14*fr;
  vec3 a=vec3(0.36,0.34,0.31)*(0.82+0.3*n+0.12*gr); float suja=smoothstep(0.42,0.62,noise(vec3(q*vec2(6.0,9.0),12.0))+0.25*n)*0.75; c=mix(c,a,suja);
  s.color=mix(a,c,t); float e=fbm(vec3(q.x*5.0,q.y*0.3,9.0),4); s.color*=1.0-0.42*smoothstep(0.05,0.6,e)-0.2*smoothstep(0.1,0.6,g);
  s.height=t*0.007+t*fr*0.0012*(1.0-suja)+n*0.0012+(1.0-t)*m*0.002+suja*0.002; s.rough=0.9-0.05*n;
`).tile(4.2, 4.2);
/** chapisco: massa crua jogada na parede */
const chapisco = mat({ color: '#8d8880', rough: 0.95 }).name('Chapisco').glsl(`
  vec2 q=P.xy; float n=fbm(vec3(q*30.0,1.0),5), m=fbm(vec3(q*0.8,3.0),5), e=fbm(vec3(q.x*5.0,q.y*0.3,9.0),4), f=noise(vec3(q*140.0,2.0));
  s.color=vec3(0.3,0.285,0.262)*(0.88+0.3*n+0.18*m+0.1*f); s.color*=1.0-0.45*smoothstep(0.0,0.6,e); s.height=n*0.005+f*0.0008; s.rough=0.95;
`).tile(4);
/** cimento de rua de morro: despejado à mão, com remendo, trinca e frisos para o pneu não escorregar */
const rua = mat({ color: '#98938a', rough: 0.9 }).name('Cimento de rua').glsl(`
  vec2 q=P.xy; float m=fbm(vec3(q*0.55,3.0),5), n=fbm(vec3(q*5.0,1.0),5), f=noise(vec3(q*210.0,2.0)); vec4 c=cells(q*120.0);
  s.color=vec3(0.32,0.305,0.28)*(0.92+0.24*m+0.15*n+0.07*f); s.color=mix(s.color,vec3(0.2,0.19,0.175)*(0.6+0.8*c.w),(1.0-smoothstep(0.1,0.5,c.x))*0.4*smoothstep(-0.2,0.3,m));
  float r2=smoothstep(0.17,0.2,noise(vec3(q*0.5,30.0))); s.color*=mix(1.0,0.78,r2);
  vec3 w=warp(vec3(q,5.0),0.2,2.2); float r=line(abs(noise(w*0.55)),0.004); s.color*=1.0-0.6*r; float po=smoothstep(0.05,0.5,fbm(vec3(q*0.7,33.0),4)); s.color=mix(s.color,vec3(0.3,0.225,0.155),po*0.45);
  s.height=n*0.002+m*0.004+f*0.0003-r*0.005+r2*0.002; s.rough=0.9-0.08*m;
`).tile(6);
/** telha ondulada: só a cor e a ferrugem; a onda é de verdade, na malha */
const zincado = (cor, nome, fer) => mat({ color: cor, rough: 0.55, metal: 0.3 }).name(nome).glsl(`
  vec2 q=P.xy; float n=fbm(vec3(q*2.2,1.0),5), m=fbm(vec3(q*0.6,7.0),4), k=fbm(vec3(q*14.0,3.0),4), e=fbm(vec3(q.x*9.0,q.y*0.7,5.0),4), f=noise(vec3(q*180.0,2.0));
  float fe=smoothstep(1.0-$fer,1.0-$fer+0.28,0.5+0.55*n+0.35*e+0.2*k+0.25*m);
  vec3 z=$cor*(0.86+0.2*m+0.12*k+0.05*f), ru=ramp3(vec3(0.075,0.03,0.018),vec3(0.21,0.083,0.036),vec3(0.36,0.17,0.08),sat(0.5+0.8*k+0.2*f));
  s.color=mix(z,ru,fe); s.color*=1.0-0.35*smoothstep(0.1,0.6,e); s.metal=mix(0.35,0.0,fe); s.rough=mix(0.48,0.93,fe); s.height=fe*k*0.0012;
`, { cor, fer }).tile(5).phys({ double: true });
/* ---------- kit de construção ---------- */
const R0 = rng(7);
/** tudo que é fixo vai para um saco por região e material: no fim cada saco vira uma malha só */
/* a textura é medida na peça ainda reta e viaja com ela: dá para girar uma casa inteira sem esticar tijolo nem tábua */
const RETO = new Map(), reto = (m) => { const t = m.spec.tile, k = m.spec.name; if (!t || t.by === 'st') return m; if (!RETO.has(k)) RETO.set(k, m.tile(t.w, t.h, { by: 'st', turn: t.turn, shift: t.shift })); return RETO.get(k); };
const mede = (m, q) => { // projeção pelos eixos; em tábua, o veio segue o comprimento de cada pedaço
  const t = m.spec.tile; if (!t || t.by === 'st' || !q.nF) return q;
  const { P, S, C, nF } = q, N = q.faceNormals(), st = new Float32Array(C.length * 2), tab = t.by === 'tabua', pai = tab ? Uint32Array.from({ length: P.length / 3 }, (_, i) => i) : null, raiz = (x) => { while (pai[x] !== x) x = pai[x] = pai[pai[x]]; return x; }, ext = new Map();
  if (tab) { for (let f = 0; f < nF; f++) for (let c = S[f] + 1; c < S[f + 1]; c++) { const a = raiz(C[S[f]]), b = raiz(C[c]); if (a !== b) pai[Math.max(a, b)] = Math.min(a, b); } for (let c = 0; c < C.length; c++) { const r = raiz(C[c]); let e = ext.get(r); if (!e) ext.set(r, (e = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9])); for (let k = 0; k < 3; k++) { const x = P[3 * C[c] + k]; if (x < e[k]) e[k] = x; if (x > e[k + 3]) e[k + 3] = x; } } }
  for (let f = 0; f < nF; f++) {
    const nx = N[4 * f], ny = N[4 * f + 1], nz = N[4 * f + 2], ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz); let sx = 0, sy = 0, L = -1;
    if (tab) { const e = ext.get(raiz(C[S[f]])), d = [e[3] - e[0], e[4] - e[1], e[5] - e[2]]; L = d[0] >= d[1] && d[0] >= d[2] ? 0 : d[1] >= d[2] ? 1 : 2; const h = Math.sin(e[0] * 12.99 + e[1] * 78.23 + e[2] * 37.72 + d[0] * 9.1) * 43758.5; sx = (h - Math.floor(h)) * t.w; sy = (h * 7.3 - Math.floor(h * 7.3)) * t.h; }
    for (let c = S[f]; c < S[f + 1]; c++) { const v = 3 * C[c], x = P[v], y = P[v + 1], z = P[v + 2]; let u, w; if (ay >= ax && ay >= az) { u = x; w = -z * Math.sign(ny || 1); if (L === 2) [u, w] = [-w, u]; } else if (ax >= az) { u = -z * Math.sign(nx || 1); w = y; if (L === 1) [u, w] = [w, -u]; } else { u = x * Math.sign(nz || 1); w = y; if (L === 1) [u, w] = [w, -u]; } st[2 * c] = u + sx; st[2 * c + 1] = w + sy; }
  }
  return q.share({ st });
};
/** posição corrente: o que é montado em volta de (0,0) vai para o lugar certo. um conjunto dentro do outro soma as posições */
let TR = null;
const emCasa = (x, y, z, g, f) => { const a = TR; TR = a ? (m) => a(m.rotate(0, g, 0).move(x, y, z)) : (m) => m.rotate(0, g, 0).move(x, y, z); f(); TR = a; };
const emGiro = (g, f) => emCasa(0, 0, 0, g, f);
/** conjunto montado em volta de (x0, z0) vai para (x1, z1), girado g graus e dy metros mais alto */
const gira = (x0, z0, x1, z1, dy, g, f) => { TR = (m) => m.move(-x0, 0, -z0).rotate(0, g, 0).move(x1, dy, z1); f(); TR = null; };
/** zona de cada coisa → um saco por material, para juntar tudo no fim */
const SACO = new Map();
const poe = (zona, m, malha) => {
  if (Array.isArray(malha)) malha = join(malha);
  if (!(m instanceof Mat)) {
    for (const g in m) { const q = malha.keep((f) => f.group === g); if (q.nF && m[g]) poe(zona, m[g], q); }
    return;
  }
  if (!malha.nF) return;
  malha = mede(m, malha); if (TR) malha = TR(malha); m = reto(m);
  const k = zona + ' · ' + m.spec.name;
  if (!SACO.has(k)) SACO.set(k, { m, L: [] });
  SACO.get(k).L.push(malha.regroup(() => ''));
};
/** colisão: caixas e rampas simples, na mesma medida do que se vê. tipo diz do que é feito, para o som do passo e do tiro */
const COL = [];
const colide = (tipo, malha) => COL.push([tipo, TR ? TR(malha) : malha]);
/** pano de a × b pontos: f(linha, coluna) */
const pano = (a, b, f, o) => gridSurface(a - 1, b - 1, f, o);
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
/** objeto que se repete: monta(p) recebe um saco por material; lugares = [x, y, z, giro]; col = [[tipo, malha], …] */
const LAMPADAS = []; // [x, y, z, tipo]
const objeto = (nome, monta, lugares, col = []) => {
  if (!lugares.length) return;
  const S = new Map(), p = (m, q) => { q = mede(m, join([q].flat())).regroup(() => ''); m = reto(m); const k = m.spec.name; if (!S.has(k)) S.set(k, { m, L: [] }); S.get(k).L.push(q); };
  const L = lugares.map(([x, y, z, g = 0]) => { const a = (g * Math.PI) / 180; return { p: [x, y, z], n: [0, 1, 0], t: [Math.cos(a), 0, -Math.sin(a)], face: -1, i: 0, r: 0.5 }; });
  monta(p); const G = group(nome, { instances: L });
  for (const [k, { m, L: Q }] of S) add(nome + ' · ' + k, join(Q), m, { parent: G });
  for (const [x, y, z, g = 0] of lugares) for (const [t, q] of col) colide(t, q.rotate(0, g, 0).move(x, y, z));
};
const poly = (P, s = 1) => shape(P.map(([x, y]) => [x * s, y]));
/* ---------- materiais com papel certo ---------- */
const CONC = lajeado(0, '#a5a097').name('Concreto aparente'), PISO = lajeado(0, '#8f8a80').name('Cimento de laje');
const FERRO = ferro('#34393a', 'Ferro escuro'), FERROST = ferro('#34393a', 'Tubo de ferro', 'st'), VIDRO = vidro, ZINCO = zinco(), ZI = zinco('st').name('Tubo galvanizado');
const TIJ = tijolo, CHA = chapisco, VELHA = madeira('#7c6348', 'Madeira velha', 0.85), TABUA = madeira('#a9824f', 'Tábua de obra', 0.5);
const REB = { creme: reboco('#bdb193', 'Reboco creme', 0.5), azul: reboco('#8c9994', 'Reboco azul', 0.6), ocre: reboco('#bd8a4c', 'Reboco ocre', 0.5), branco: reboco('#c4c1b6', 'Reboco branco', 0.5), verde: reboco('#8a9582', 'Reboco verde', 0.62), rosa: reboco('#b9786a', 'Reboco rosado', 0.5), tijolo: TIJ, cru: CHA };
const TELHA = [zincado('#9da2a2', 'Telha de zinco', 0.36), zincado('#8b8a84', 'Telha enferrujada', 0.7), zincado('#b4b4ae', 'Telha nova', 0.16), zincado('#8f8d86', 'Telha de amianto', 0.02), zincado('#6c6d6a', 'Telha escura', 0.4), zincado('#77858f', 'Telha azulada', 0.3), zincado('#97907f', 'Telha manchada', 0.56)], TIPO = { c: TELHA[0], f: TELHA[1], b: TELHA[2], z: TELHA[3], e: TELHA[4], a: TELHA[5], g: TELHA[6] };
const PIN = Object.fromEntries(Object.entries({ branco: '#c9c9c2', azul: '#27527d', vermelho: '#8c3226', verde: '#3d6b53', amarelo: '#b88a22', cinza: '#7d8284', preto: '#1d2022', laranja: '#b3591f' }).map(([k, c]) => [k, pintado(c, 'Tinta ' + k, 0.45)]));
const LATA = Object.fromEntries(Object.entries({ branco: '#d3d3cd', prata: '#8f9598', preto: '#17191b', vermelho: '#7e1f18', azul: '#1f3f66' }).map(([k, c]) => [k, pintado(c, 'Lataria ' + k, 0.08)]));
const LON = { laranja: lona('#c8652a', 'Lona laranja'), azul: lona('#1f4f9a', 'Lona azul'), amarelo: lona('#d1a01f', 'Lona amarela'), branco: lona('#d5d2c6', 'Lona branca'), vermelho: lona('#a5281f', 'Lona vermelha'), verde: lona('#2f7a4a', 'Lona verde'), palha: lona('#a8905f', 'Lona crua') };
const AZULC = pintado('#1d4a86', 'Tinta de contêiner', 0.5);
const AZULAGUA = pintado('#2a66a8', 'Polietileno azul', 0.12), demao = (cor, nome) => mat({ color: cor, rough: 0.7 }).name(nome).glsl(`vec2 q=P.xy; float n=fbm(vec3(q*2.2,3.0),5), g=fbm(vec3(q*14.0,7.0),4); s.color=$cor*(0.8+0.25*n+0.15*g); s.color=mix(s.color,vec3(0.2,0.19,0.175),smoothstep(0.2,0.5,n*0.6+g*0.5)*0.7); s.rough=0.75;`, { cor }).tile(3);
const TBR = demao('#d8d5c9', 'Pintura branca'), TVM = demao('#b3261a', 'Pintura vermelha'), TAM = demao('#cf9a22', 'Pintura amarela'), TAZ = demao('#1f5f9a', 'Pintura azul');
/** calçamento de paralelepípedo velho, com barro nas juntas e remendo de cimento */
const PARAL = mat({ color: '#93897a', rough: 0.92 }).name('Paralelepípedo').glsl(`
  vec2 q=P.xy; q+=0.018*vec2(noise(vec3(q*3.1,1.0)),noise(vec3(q*3.1,6.0))); vec4 b=bricks(q,vec2(0.26,0.15),0.026);
  float m=fbm(vec3(q*0.55,3.0),5), n=fbm(vec3(q*7.0,1.0),5), f=noise(vec3(q*190.0,2.0)), g=fbm(vec3(q*24.0,b.w*7.0),4);
  float t=smoothstep(-0.002,0.012,b.z+0.006*n); vec3 p=mix(vec3(0.225,0.2,0.17),vec3(0.375,0.34,0.292),fract(b.w*5.7))*(0.86+0.26*g+0.1*f);
  vec3 j=mix(vec3(0.15,0.12,0.088),vec3(0.125,0.13,0.07),smoothstep(0.0,0.35,m))*(0.8+0.4*n);
  s.color=mix(j,p,t); float c=smoothstep(0.13,0.19,m+0.12*n); s.color=mix(s.color,vec3(0.31,0.285,0.248)*(0.86+0.25*n+0.08*f),c*0.82);
  float barro=smoothstep(0.02,0.42,fbm(vec3(q*0.9,14.0),5)); s.color=mix(s.color,vec3(0.27,0.205,0.135)*(0.85+0.3*n),barro*0.5); s.color*=0.94+0.2*m;
  s.height=mix(0.0,smoothstep(0.0,0.05,b.z)*0.011+g*0.0018,1.0-c*0.85)+n*0.002; s.rough=0.92;
`).tile(6.24, 6);
const PAPEL = mat({ color: '#b08a5a', rough: 0.95 }).name('Papelão').glsl('vec2 q=P.xy; float n=fbm(vec3(q*2.0,3.0),4), f=noise(vec3(q*vec2(260.0,12.0),2.0)); s.color*=0.82+0.25*n+0.1*f; s.rough=0.95;').tile(1.5).res(0.5);
const AREIAO = mat({ color: '#a58a63', rough: 0.97 }).name('Terra e areia de obra').glsl('vec2 q=P.xy; float n=fbm(vec3(q*4.0,1.0),5), f=noise(vec3(q*300.0,2.0)), g=fbm(vec3(q*0.9,4.0),4); s.color=mix(vec3(0.35,0.225,0.125),vec3(0.42,0.335,0.235),sat(0.5+1.1*g+0.3*n))*(0.84+0.26*n+0.14*f); s.height=n*0.012+f*0.0006;').tile(3);
const GRAMA = mat({ color: '#3f7a38', rough: 0.95 }).name('Grama sintética').glsl('vec2 q=P.xy; float n=fbm(vec3(q*1.1,3.0),5), g=noise(vec3(q*vec2(300.0,190.0),1.0)), k=fbm(vec3(q*9.0,2.0),4), l=step(0.5,fract(q.x/4.0)); s.color=mix(vec3(0.05,0.13,0.035),vec3(0.085,0.185,0.05),0.5+0.5*g)*(0.86+0.2*l+0.25*n+0.2*k); s.color=mix(s.color,vec3(0.2,0.17,0.1),smoothstep(0.32,0.6,n+0.4*k)*0.55); s.height=g*0.003; s.rough=0.95;').tile(8);
const SOLO = mat({ color: '#5c6b38', rough: 0.95 }).name('Solo do morro').glsl('vec2 q=P.xy; float n=fbm(vec3(q*0.9,3.0),5), g=fbm(vec3(q*11.0,1.0),5); s.color=mix(vec3(0.085,0.12,0.032),vec3(0.17,0.125,0.075),smoothstep(-0.1,0.45,n+0.4*g))*(0.8+0.4*g); s.height=g*0.01; s.rough=0.95;').tile(4);
const ROCHA = mat({ color: '#77726a', rough: 0.9 }).name('Granito do morro').glsl('vec2 q=P.xy; float n=fbm(vec3(q*0.8,3.0),6), g=fbm(vec3(q*7.0,1.0),5), f=noise(vec3(q*160.0,2.0)), e=fbm(vec3(q.x*3.0,q.y*0.35,9.0),5); vec3 w=warp(vec3(q,2.0),0.3,1.4); float r=line(abs(noise(w*0.9)),0.012); s.color=mix(vec3(0.2,0.185,0.165),vec3(0.36,0.335,0.3),sat(0.5+0.8*n+0.3*g))*(0.9+0.16*f); s.color*=1.0-0.55*smoothstep(0.0,0.5,e); s.color=mix(s.color,vec3(0.1,0.12,0.045),smoothstep(0.25,0.55,g*0.7+n*0.6)*0.5); s.color*=1.0-0.6*r; s.height=n*0.03+g*0.014-r*0.02+f*0.0006; s.rough=0.92;').tile(4);
// cerca do campo: arame branco soldado em quadradinhos de 5 cm, onde só passa um dedo
const TELA = mat({ color: '#f3f4f0', rough: 0.42, metal: 0.15 }).name('Alambrado').glsl('vec2 q=P.xy/0.05, d=abs(fract(q)-0.5); float w=max(d.x,d.y), n=noise(vec3(P.xy*6.0,2.0)); s.color=vec3(0.88,0.89,0.87)*(0.9+0.14*n); s.height+=0.0016*smoothstep(0.44,0.5,w); s.alpha=smoothstep(0.445,0.462,w); s.metal=0.1; s.rough=0.42;').tile(0.5).res(1).phys({ alpha: 'blend', double: true });
const BRANCO = mat({ color: '#eeefea', rough: 0.4, metal: 0.1 }).name('Ferro branco').glsl('float n=fbm(P*5.0,4), f=fbm(P*22.0,4); s.color*=0.86+0.2*n; float o=smoothstep(0.66,0.78,f*0.6+n*0.4); s.color=mix(s.color,vec3(0.20,0.10,0.05),o*0.55); s.rough=0.4+0.4*o;').tile(1).res(0.5);
const REDE = mat({ color: '#dddddd', rough: 0.9 }).name('Rede de gol').glsl('vec2 d=abs(fract(P.xy/0.125)-0.5); s.color=vec3(0.7); s.alpha=step(0.455,max(d.x,d.y));').tile(1).phys({ alpha: 'cutout', double: true });
const PRETO = mat({ color: '#0d0e0f', rough: 0.95 }).name('Vão escuro').tile(1).res(0.1);

/* ---------- relevo: platôs, ruas e casas dizem a altura; o resto do morro é o meio-termo entre eles ---------- */
const suave = (P, passo = 0.8) => { // curva pelos pontos [x, z, y]
  const o = [P[0]];
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], n = Math.max(1, Math.ceil(compr(b, c) / passo));
    for (let k = 1; k <= n; k++) { const t = k / n; o.push([0, 1, 2].map((e) => e === 2 ? lerp(b[2], c[2], t) : 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); }
  }
  for (let k = 0; k < 3; k++) for (let i = 1; i + 1 < o.length; i++) o[i][2] = (o[i - 1][2] + o[i][2] * 2 + o[i + 1][2]) / 4;
  return o;
};
const PLAT = { // platôs: contorno [x, z] e altura
  base: { y: 0, p: [[-20, 69], [-26.4, 65.4], [-31.6, 61.8], [-36.8, 58.4], [-41.6, 54.4], [-46.4, 50.4], [-45, 47.8], [-41.8, 43.8], [-38, 39.9], [-35.2, 38.4], [-31.8, 36.6], [-27.8, 39], [-24, 40.4], [-20, 41], [1.4, 41], [3.4, 41.6], [3.4, 45.8], [2, 47.6], [1.2, 50.4], [1.2, 69]] },
  beco: { y: 6.5, p: [[-6.8, 24.9], [-1.8, 24.9], [-1.8, 27.2], [8.9, 27.2], [8.9, 30.1], [-3.9, 30.1], [-3.9, 26.9], [-6.8, 26.9]] },
  patamar: { y: 10.2, p: [[-1.6, 19.9], [1.7, 19.9], [1.7, 22.6], [-1.6, 22.6]] },
  feira: { y: 13, p: [[-15.4, 11.7], [-12.3, 14.2], [-9, 16.9], [-6, 18.3], [-3, 19.1], [2, 19.5], [6.3, 19.6], [6.3, 21.3], [7.9, 21.3], [7.9, 19.6], [9.4, 19.6], [14.4, 19.2], [17.6, 15.6], [20.2, 9.4], [12, -2.6], [8.9, -2.7], [3.6, -1], [-2.1, 0.2], [-3.6, 0.9], [-7.6, 3.2], [-9.9, 4], [-14.6, 7.9]] },
  obra: { y: 15.2, p: [[-25.9, -3.9], [-15.4, 6.8], [-10.5, 3.2], [-8, 2.4], [-4.7, 0.2], [-6.2, -4.1], [-11.2, -9.1], [-14.8, -14.4], [-20.6, -9.4]] },
  predio: { y: 16.6, p: [[-5.7, -10.3], [-3.1, -4.7], [1.2, -1.1], [3.2, -2.6], [6.1, -3.2], [7.7, -2], [8.6, -3], [8.5, -6.8], [8, -8], [1.6, -14.1], [-1.6, -12.9], [-4.4, -10.9]] },
  topo: { y: 23.5, p: [[3, -18.7], [4.1, -24.1], [6.1, -26.9], [14, -32.4], [29.9, -41.4], [38.8, -40.7], [44.5, -33.2], [47.8, -24.7], [47, -14.8], [40.5, -12.8], [32, -8.2], [25.7, -6.6], [19.1, -9], [13.4, -12.6], [12.2, -11.6], [10.4, -9.6], [9.1, -12], [5.2, -15]] },
};
const VIAS = {
  subida: { w: 4.6, p: suave([[3.4, 43.8, 0], [7.5, 43.4, 0.4], [15.2, 42, 1.2], [21.1, 41.1, 2], [27.1, 38.7, 3], [31.6, 35.9, 4.3], [36.6, 32.3, 5.8], [40.6, 27.2, 7.1], [43, 21.4, 8.4], [43.4, 17.6, 9.2], [42, 13.8, 10], [39.4, 11.2, 10.9], [35.9, 10.2, 11.5], [31.2, 10.7, 12], [26.3, 12, 12.4], [21.6, 12.8, 12.8], [17.4, 13, 13]]) },
  esquerda: { w: 3.3, p: suave([[-33.6, 38.8, 0], [-36, 35.6, 0.3], [-39.2, 31.9, 1.2], [-42.6, 28.9, 2.2], [-45.4, 26.2, 3.3], [-46.8, 23.6, 4.4], [-46, 21.4, 5.2], [-44.4, 20, 5.8], [-42.2, 19.5, 6]]) },
  rota: { w: 1.9, p: suave([[-26.8, 28.6, 4.2], [-28.2, 26.9, 4.7], [-31, 25.1, 6], [-34, 22.6, 7.3], [-36.4, 20, 8.6], [-37.8, 17, 10], [-37.9, 13.6, 10.9], [-38, 11.2, 11.1]]) },
  ruaAlta: { w: 3.7, p: suave([[-39.6, 12.4, 11], [-38.8, 9, 11.2], [-36, 6.2, 11.5], [-32.2, 4.4, 11.8], [-27.9, 2.8, 12.2], [-24.3, 2.7, 12.4], [-20.6, 5.4, 12.6], [-17.2, 9, 12.9], [-13, 10.4, 13]]) },
  predio: { w: 3.2, p: suave([[-1.6, 0.8, 13], [-2.3, -2.4, 13.3], [-4.1, -6.1, 14.2], [-7, -9.4, 15.6], [-8, -12.2, 16.7], [-7, -14.3, 18], [-4.4, -15.6, 19.6], [-1.4, -16.7, 21.3], [1.8, -17.3, 23], [4.4, -17.6, 23.5]]) },
  vereda: { w: 1.7, p: suave([[6.9, -2.9, 16.6], [9.6, -3.1, 16.6], [13.2, -2.6, 16.8], [16.6, -2.2, 17.1], [19.6, -3.4, 17.5]]) },
  becoEsq: { w: 1.5, p: suave([[-5.2, 25.9, 6.5], [-9, 24.7, 6.4], [-13, 24.2, 6.1], [-15.3, 27.2, 5.8], [-16.4, 30.8, 5.5], [-18.6, 31.8, 5.35], [-21.4, 31, 5.2], [-24, 29.3, 5.1], [-27, 28.3, 4.4]]) },
  becoDir: { w: 1.6, p: suave([[7.6, 28.2, 6.5], [10, 26.3, 6.6], [14.4, 25.9, 6.7], [19, 25.2, 6.9], [23.6, 23.4, 7.1], [27, 22.6, 7.2], [29.6, 22.6, 7.25], [31.8, 24.8, 7.25], [34.8, 26.4, 7.2], [39.4, 27.6, 7]]) },
  meio: { w: 1.7, p: suave([[-19.6, 14.4, 11], [-19.6, 11.8, 11.9], [-19.4, 8.6, 12.65]]) },
  trilha: { w: 1.5, trilha: true, p: suave([[46.6, -14.6, 23.4], [50.6, -11.4, 21.4], [52.4, -5, 18.4], [52.6, 1.5, 15.2], [53.2, 6.2, 12.6], [50.4, 9.8, 11.2], [46.6, 11.8, 10.2], [43.2, 13.6, 9.9]]) },
  // da praia para dentro: por onde sobe quem cai na areia
  cais: { w: 5.4, p: suave([[-2.6, 62, 0], [-3, 68, -0.05], [-4.4, 74, -0.55], [-6.4, 80, -1.05], [-7.6, 85.4, -1.3]]) },
  praiaOeste: { w: 1.6, trilha: true, p: suave([[-85, 19, -1.6], [-79.6, 22.4, -0.9], [-73, 19.8, 0.2], [-66.4, 22.4, 1.5], [-60.2, 20.2, 2.7], [-55, 21.6, 3.7], [-51.4, 22.4, 4.2], [-47.8, 23.4, 4.45]]) },
  praiaSudoeste: { w: 2, trilha: true, p: suave([[-63, 71, -1.6], [-58.4, 66.6, -1.1], [-55.8, 60.6, -0.7], [-51.4, 56.4, -0.4], [-49.4, 52, -0.1], [-45.4, 49.4, 0]]) },
  praiaLeste: { w: 1.9, trilha: true, p: suave([[85.4, 27, -1.6], [79.4, 29.6, -0.6], [72.6, 25.4, 1.2], [66, 27.4, 3], [59.6, 23.2, 5], [53.6, 24, 6.9], [48.6, 20.6, 8.3], [44.8, 18.6, 9.1]]) },
  praiaSudeste: { w: 2, trilha: true, p: suave([[51, 76, -1.6], [47.4, 70.4, -0.9], [49.6, 63.6, -0.1], [44.8, 57.4, 0.8], [45, 50.6, 1.9], [40, 45.2, 2.9], [36, 40.6, 3.7], [33.4, 37, 4.3]]) },
  praiaNorte: { w: 1.8, trilha: true, p: suave([[-3, -71, -1.6], [-0.4, -64.4, 0.6], [-6.6, -58, 3], [-14.6, -53.6, 5.4], [-20, -46.6, 7.8], [-16.6, -39.4, 10.2], [-9.4, -35.4, 12.6], [-4.4, -29, 15.2], [-6.6, -22.6, 17], [-7, -16.6, 18]]) },
  praiaNoroeste: { w: 1.9, trilha: true, p: suave([[-79, -23, -1.6], [-72.4, -19.4, 0.2], [-67, -13, 2], [-59.6, -11.4, 4.2], [-53.6, -5.4, 6.4], [-47.4, -2.6, 8.4], [-43.4, 3.4, 10], [-39.8, 8, 11.1]]) },
  costaoLeste: { w: 1.7, trilha: true, p: suave([[86, -9, -1.4], [79.6, -13, 1.2], [73, -8.6, 3.8], [70.4, -1.4, 6], [63.6, 2.4, 8.4], [58, 0.8, 10.6], [53.6, 3.6, 13]]) },
  escorrega: { w: 1.3, trilha: true, p: suave([[16.2, 18.2, 13], [18.6, 20.2, 11.2], [20.7, 22.2, 9], [20.2, 24.8, 7]]) },
};
const ESC = { // escadas: a = pé, b = topo
  mestra: { a: [-1, 40.7], b: [-1, 30.1], y0: 0, y1: 6.5, w: 4 },
  meioA: { a: [0, 27.3], b: [0, 22.6], y0: 6.5, y1: 10.2, w: 2.2 },
  meioB: { a: [1.6, 20.6], b: [6.3, 20.6], y0: 10.2, y1: 13, w: 1.3 },
  ingreme: { a: [-42.2, 19.4], b: [-39.7, 13], y0: 6, y1: 11, w: 2.2 },
  rota: { a: [-31, 35.8], b: [-26.8, 28.6], y0: 0.1, y1: 4.2, w: 2.4 },
  meio1: { a: [-23.4, 28.2], b: [-25.7, 23.8], y0: 5.1, y1: 7.4, w: 1.8 },
  meio2: { a: [-24.5, 22.2], b: [-19.7, 14.4], y0: 7.4, y1: 11, w: 1.7 },
  escadinha: { a: [3.8, 1.5], b: [6.9, -2.6], y0: 13, y1: 16.6, w: 1.7 },
  cume: { a: [19.2, -3.6], b: [11.3, -10.6], y0: 17.5, y1: 23.5, w: 2.4 },
  obraE: { a: [-5.1, -6], b: [-7, -4.6], y0: 14.1, y1: 15.2, w: 1.8 },
  obraO: { a: [-28.6, 1.0], b: [-25.4, -3.6], y0: 12.1, y1: 15.2, w: 1.3 },
};
const dentro = (P, x, z) => { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) q = !q; return q; };
const dSeg = (x, z, a, b) => { const ux = b[0] - a[0], uz = b[1] - a[1], t = clamp(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1e-9), 0, 1); return [Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t), t]; };
/** distância até a beira do contorno: negativa do lado de dentro */
const sPoly = (P, x, z) => { let d = 1e9; for (let i = 0; i < P.length; i++) d = Math.min(d, dSeg(x, z, P[i], P[(i + 1) % P.length])[0]); return dentro(P, x, z) ? -d : d; };
const dPoly = (P, x, z) => { if (dentro(P, x, z)) return 0; let d = 1e9; for (let i = 0; i < P.length; i++) d = Math.min(d, dSeg(x, z, P[i], P[(i + 1) % P.length])[0]); return d; };
const FEIC = []; // cada feição devolve [distância, altura]
/* onde a imagem mostra muro de arrimo o barranco cai a pique na beira: quantos metros de encosta o muro engole */
const CORTE = { feira: 3.1, obra: 3, predio: 3.2, topo: 1.5, patamar: 1.6, beco: 1.2, subida: 2.3, ruaAlta: 2, esquerda: 1.2, predioRua: 1.4, rota: 0.8 };
for (const k in PLAT) { const f = PLAT[k]; FEIC.push({ d: (x, z) => [dPoly(f.p, x, z), f.y], s: (x, z) => sPoly(f.p, x, z), corte: CORTE[k], fundo: 0.14, dura: true }); }
for (const k in VIAS) { const v = VIAS[k], Q = v.p.filter((_, i) => i % 2 === 0 || i === v.p.length - 1); FEIC.push({ d: (x, z) => { let b = 1e9, y = 0; for (let i = 0; i + 1 < Q.length; i++) { const [d, t] = dSeg(x, z, Q[i], Q[i + 1]); if (d < b) { b = d; y = lerp(Q[i][2], Q[i + 1][2], t); } } return [Math.max(0, b - v.w / 2 - 0.15), y]; }, s: (x, z) => { let b = 1e9; for (let i = 0; i + 1 < Q.length; i++) b = Math.min(b, dSeg(x, z, Q[i], Q[i + 1])[0]); return b - v.w / 2 - 0.15; }, corte: v.trilha ? 0 : CORTE[k === 'predio' ? 'predioRua' : k], fundo: v.trilha ? 0 : 0.16, trilha: v.trilha, dura: !v.trilha }); }
for (const k in ESC) { const e = ESC[k]; FEIC.push({ d: (x, z) => { const [d, t] = dSeg(x, z, e.a, e.b); return [Math.max(0, d - e.w / 2 - 0.1), lerp(e.y0, e.y1, t)]; }, fundo: 0.45, dura: true }); }
const FORA = [[-70, 60, -0.6], [-68, 46, 0.2], [-74, 32, 0.8], [-70, 8, 2.6], [-58, -2, 5], [-48, -14, 6.4], [-34, -22, 8.4], [-24, -32, 9], [4, -46, 9.6], [22, -58, 7.6], [44, -56, 7.4], [58, -42, 7.4], [66, -22, 6.6], [66, -4, 6], [64, 14, 4.6], [60, 32, 2.6], [55, 44, 0.8], [36, 54, 0.6], [20, 57, 0.2], [64, 58, -0.6], [-36, 72, -0.8], [-24, 78, -1.2], [12, 70, -0.5], [28, 72, -0.6], [78, 12, 2], [78, 40, 0.8], [76, -34, 4.4], [-80, 2, 1.8], [-66, -26, 3.4], [-46, -38, 5], [6, 56, -0.1], [-26, -8, 11.5], [-38, -2, 9], [-52, 8, 7], [-10, -24, 16], [60, -8, 10], [59, 5, 8.4], [-68, -40, 2], [68, -60, 1], [0, -64, 6]];
/* pé dos paredões: linha [x, z, y] onde a encosta para de cair a pique */
const PES = [[[23.4, -3.4, 21], [30, -3.8, 21.3], [37, -6.2, 21.5], [43.4, -9.2, 21.6]], [[22.6, 4.4, 15.6], [30, 4.4, 15.2], [36, 3.4, 15], [41.4, 3.4, 14.2], [45.6, 4.6, 12.8]], [[53.4, -14, 14.6], [54.6, -22, 13.4], [51, -31, 12.8], [44.4, -40, 12.6]], [[-14.6, 15.8, 9.6], [-9.4, 19.4, 9.2], [-3.6, 21.6, 9.6]], [[2.6, 23.2, 9.6], [8.4, 22.9, 9.8], [13, 22.2, 9.4], [16.6, 21.2, 9.4]],
  // lado de fora da subida, mais baixo que a rua, e o barranco do lado de dentro, mais alto
  [[6.4, 47.2, -0.9], [14.4, 45.8, -0.6], [22, 44.8, 0.2], [28.8, 42.2, 1.2], [34.2, 38.9, 2.3], [39.8, 34.9, 3.7], [44, 29.2, 5], [46.6, 22.6, 6.2], [47.2, 16.8, 7.4]], [[25.2, 8.6, 15], [30.2, 7.3, 14.8], [35.8, 6.6, 14.4], [40.6, 7.8, 13.2], [44, 10.6, 11.4]]];
const campoLiso = (x, z, com = FEIC) => { // [altura, distância da feição mais perto, rebaixo, trilha]
  let sw = 0, sy = 0, m = 1e9, fu = 0, tr = 0;
  for (const f of com) { const [d, y] = f.d(x, z), w = 1 / (d * d * d + 1e-4); sw += w; sy += w * y; if (d < m) m = d; if (d < 0.35) fu = Math.max(fu, f.fundo); if (f.trilha && d < 1.4) tr = Math.max(tr, 1 - d / 1.4); }
  for (const P of PES) for (let i = 0; i + 1 < P.length; i++) { const [d, t] = dSeg(x, z, P[i], P[i + 1]), w = 0.8 / (d * d * d + 0.25); sw += w; sy += w * lerp(P[i][2], P[i + 1][2], t); }
  for (const [a, b, y] of FORA) { const d = Math.hypot(x - a, z - b), w = 5 / (d * d * d + 20); sw += w; sy += w * y; }
  return [sy / sw, m, fu, tr];
};
/** o relevo com os cortes: junto de um platô ou rua com muro, a altura é a da encosta alguns metros adiante, e o degrau que sobra é o muro */
const campo = (x, z) => {
  const R = campoLiso(x, z); if (R[1] > 8) return R;
  let f = null, s = 1e9, d2 = 1e9; for (const g of FEIC) if (g.corte) { const e = g.s(x, z); if (e < s) { s = e; f = g; } }
  if (!f || s < -0.62 || s > 7) return R;
  let yb = 0, vao = 1e9; const ya = f.d(x, z)[1], d1 = Math.max(0, s);
  for (const g of FEIC) if (g !== f && (g.dura || g.trilha)) { const [e, y] = g.d(x, z); if (e < d2) d2 = e; if (g.dura && Math.abs(y - ya) > 0.5 && y > ya - 5.5 && y < ya + 5.5 && (y < ya || g.corte) && e < vao) { vao = e; yb = Math.min(y, ya); } }
  // entre o platô e a rua logo embaixo não sobra barranco: o chão de baixo encosta no muro
  const junto = d2 < vao - 0.01 && d2 < 0.9 ? 0 : 1 - smoothstep(2.6, 4.6, d1 + vao);
  const k = Math.min(f.corte * (1 - clamp((s + 0.6) / 7.6, 0, 1)), Math.max(0, (d2 - d1) * 0.62)); if (k < 0.05 && junto < 0.01) return R;
  const h = 0.12, gx = f.s(x + h, z) - f.s(x - h, z), gz = f.s(x, z + h) - f.s(x, z - h), l = Math.hypot(gx, gz); if (l < 0.02) return R;
  const e = k - Math.min(0, s), q = campoLiso(x + (gx / l) * e, z + (gz / l) * e); return [lerp(q[0], Math.min(q[0], yb), junto), R[1], s < 0 ? 0 : R[2], R[3]];
};
/* casas: [x, z, altura do pé, giro, largura, fundo, andares, frente, cobertura, remendos do telhado, extras], medidas nos cantos dos telhados da imagem.
   remendos: uma linha por fileira de telhas, do alto para a beira — b clara, c zinco, z cinza, e escura, a azulada, g manchada, f ferrugem */
const ANDAR = 2.55, CASAS = [
  // fileira de baixo, de frente para o estacionamento
  [-24.86, 34.68, 0.2, -18.6, 3.93, 6.8, 2, 'verde', 'laje', '', { entulho: true, muros: '0011' }],
  [-20.58, 36.28, 0.2, -15.1, 4.1, 7.3, 2, 'tijolo', 'zinco', 'zcgc/gcfc/gcgf', { aberta: true, garagem: 'azul' }],
  [-13.68, 36.25, 0.2, -6.6, 4.32, 6.76, 2, 'tijolo', 'zinco', 'ccfcc/ccfcc/ccbzc', { garagem: 'cinza' }],
  [-9.04, 36.07, 0.2, -4, 4.07, 6.99, 1, 'verde', 'laje', '', { entulho: true, muros: '1110', semCaixa: true }],
  [-11.83, 28.39, 2.7, -9.4, 4.43, 5.31, 3, 'tijolo', 'zinco', 'gfcbb/zcccc/cbcfc'],
  [-7.01, 29.83, 2.4, -8.3, 4.51, 6.56, 2, 'tijolo', 'zinco', 'zcbfc/zcbff/zcffb', { aberta: true }],
  [-19, 28.4, 5.6, -31, 3.2, 3, 1, 'cru', 'zinco', 'gbfg/ggzb'],
  [-21.36, 25.4, 6.6, -45.3, 3.2, 2.8, 1, 'creme', 'ferrugem', 'fgfg/gfgg'],
  // casa com torre, em cima do barranco
  [-17.3, 20.1, 8.5, -43.5, 6.6, 6.9, 1, 'branco', 'zinco', 'ccgccz/czccgc/gcczcc'],
  [-17.5, 19.2, 11.05, -43.5, 3.6, 4, 1, 'tijolo', 'zinco', 'ccgg/ggcc', { cima: true }],
  // subida do meio
  [-33.38, 29.21, 0.7, -42.3, 4.62, 6.08, 2, 'tijolo', 'zinco', 'aaezg/ezfcc/zczcb', { toldos: ['laranja', 'azul'], loja: 'BAR DO MORRO' }],
  [-38.8, 23.9, 2.2, -41, 6.1, 6.6, 2, 'tijolo', 'laje', 'fcz/gzc/ggc', { aberta: true, coberta: true, semCaixa: true }],
  [-29.7, 19.6, 5.8, -46.1, 4.39, 5.83, 2, 'tijolo', 'zinco', 'zcfzc/ccccb/ccfzg', { aberta: true, terreo: 'cru' }],
  [-34, 15.8, 10.8, 28.4, 4.6, 5.8, 1, 'tijolo', 'laje', 'eeeee/ceezb/bbbbg', { entulho: true, muros: '1111', baixa: true }],
  [-28.22, 10.72, 10, 27.5, 5.4, 3.6, 2, 'cru', 'zinco', 'zzzccc/zzcccc'],
  [-24.17, 13.27, 8.6, -53.9, 3.51, 3.45, 2, 'cru', 'zinco', 'zccb/zbcb'],
  [-26.6, 13.9, 7.9, -53.3, 3.4, 1.8, 1, 'creme', 'ferrugem', 'gfgg/ggfg'],
  // lado de lá da rua
  [-50.11, 17.91, 5.6, 44.2, 5.2, 5.67, 2, 'tijolo', 'zinco', 'czczzc/zzccfc/ccgzcf', { terreo: 'cru' }],
  [-45.3, 16.72, 6.9, 44.1, 3.22, 2.5, 2, 'cru', 'zinco', 'cccc/cbcb', { puxado: true }],
  [-55.89, 26.92, 5.2, 28, 4.91, 3.32, 1, 'cru', 'zinco', 'zzzzz/zzzzz'],
  [-52.41, 24.61, 4.8, 27.6, 2.2, 2.9, 1, 'cru', 'zinco', 'zz/zz'],
  [-49.68, 30.4, 2.8, 30.7, 5.33, 3.88, 2, 'tijolo', 'zinco', 'zzzzcc/zzccff'],
  [-54.61, 33.77, 1.8, 37.3, 3.87, 3.66, 2, 'tijolo', 'zinco', 'zzzz/zzzz'],
  [-49, 41.65, 0.15, 44.4, 6.3, 6.7, 2, 'creme', 'laje', '', { muros: '1110', baixa: true, semCaixa: true, lados: 'creme' }],
  [-49.65, 40.95, 5.25, 44.4, 6.2, 4.9, 1, 'creme', 'zinco', 'zczzcz/zzczzz/czzzzz', { cima: true, lados: 'creme' }],
  [-42.94, 37.85, 0.15, 40.6, 5.31, 7.05, 2, 'tijolo', 'laje', '', { entulho: true, muros: '0011' }],
  [-63.2, 36.8, 0.2, 31, 8.6, 8.8, 2, 'cru', 'laje', '', { muros: '1111', baixa: true, semCaixa: true, lados: 'cru' }],
  [-41.2, 57.4, -0.1, -29, 8.4, 7, 1, 'cru', 'laje', '', { muros: '1111', baixa: true, semCaixa: true, lados: 'cru' }],
  // lado direito da escadaria
  [4.75, 37.4, 0.2, 0, 6.1, 6.3, 3, 'branco', 'laje', '', { loja: 'MERCEARIA', toldos: ['azul'], muros: '0000', varanda: true, lados: 'branco', baixo: 'tijolo' }],
  [5.6, 36.6, 7.85, 0, 3.5, 3.6, 1, 'cru', 'laje', '', { cima: true, muros: '0000', semCaixa: true, lados: 'cru' }],
  [12.26, 30.65, 1.2, 4.6, 4.98, 6.51, 3, 'tijolo', 'zinco', 'ccgcc/ccbcc/ccfgc'],
  [17.84, 31.85, 1.8, 8.9, 4.47, 6.11, 2, 'azul', 'zinco', 'cccfg/ecgff/ecccf', { aberta: true, lados: 'azul' }],
  [27.28, 27.55, 2.6, 14.7, 5.55, 6.51, 3, 'tijolo', 'zinco', 'ccfgcc/zccccc/bccgcc', { aberta: true, caixa: [-1.5, -1.2] }],
  [35.75, 20.05, 7.5, 32, 5.45, 5.87, 2, 'creme', 'zinco', 'cgcfcz/cbcffz/ccccbb', { aberta: true, lados: 'creme', caixa: [0.4, -1.6] }],
  [31.2, 20.6, 7.6, 31.8, 2.4, 2.6, 1, 'cru', 'ferrugem', 'gfe/zgz'],
  // casa cinza atrás da obra
  [-11, -16.2, 17, -38.3, 3.6, 3.6, 2, 'cru', 'zinco', 'zzcz/ccec', { lados: 'cru' }],
].map(([x, z, y, g, w, d, n, cor, topo, telhas, o = {}]) => ({ x, z, y, g, w, d, n, cor, topo, telhas, ...o }));
{ const novo = CASAS.filter((c) => !c.cima).map((c) => { const a = (c.g * Math.PI) / 180, C = Math.cos(a), S = Math.sin(a), q = (u, v) => [c.x + u * C + v * S, c.z - u * S + v * C], W = c.w / 2 + 0.3, D = c.d / 2 + 0.3, P = [q(-W, -D), q(W, -D), q(W, D), q(-W, D)]; return { d: (x, z) => [Math.hypot(x - c.x, z - c.z) > 60 ? 60 : dPoly(P, x, z), c.y - 0.12], fundo: 0.1, dura: true, casa: true }; }); FEIC.push(...novo); }
/* ---------- ilha: contorno da costa [x, z], praia larga na frente e nos lados, costão atrás e à direita ---------- */
const MAR = -3, COSTA = (() => { const C = [[-93, 6], [-90, 30], [-82, 52], [-69, 70], [-52, 82], [-30, 91], [-13, 86], [4, 87], [22, 91], [42, 84], [58, 70], [73, 56], [87, 36], [92, 12], [84, -10], [87, -32], [77, -54], [57, -70], [35, -74], [14, -70], [-8, -76], [-28, -66], [-47, -53], [-68, -40], [-84, -20]], n = C.length, o = []; for (let i = 0; i < n; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map((k) => C[(i + k + n) % n]); for (let k = 0; k < 6; k++) { const t = k / 6; o.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); } } return o; })();
/** distância até a costa: positiva em terra, negativa no mar */
const costa = (x, z) => { const a = x + fbm(x * 0.045, 11, z * 0.045, 4) * 7, b = z + fbm(x * 0.045, 23, z * 0.045, 4) * 7; let d = 1e9; for (let i = 0; i < COSTA.length; i++) d = Math.min(d, dSeg(a, b, COSTA[i], COSTA[(i + 1) % COSTA.length])[0]); return dentro(COSTA, a, b) ? d : -d; };
/** quanto a costa é de pedra (1) ou de areia (0) neste rumo */
const costao = (x, z) => smoothstep(-0.15, 0.35, fbm(x * 0.018, 5, z * 0.018, 3) * 0.9 + 0.75 * smoothstep(-20, -62, z) + 0.5 * smoothstep(60, 84, x) - 0.75 * smoothstep(50, 74, z));
/** desce o relevo até o mar */
const praia = (x, z, y) => { const d = costa(x, z), p = costao(x, z); if (d <= 0) return [Math.max(-9.5, MAR + d * lerp(0.13, 0.55, p) - 0.05), d, p]; const areia = MAR + 0.02 + d * 0.105 + 0.25 * smoothstep(0, 9, d), k = smoothstep(lerp(5, 0.2, p), lerp(20, 7, p), d); return [lerp(areia, Math.max(y, areia), k), d, p]; };
/* penhasco: nestes contornos a encosta vira degraus de pedra, com patamares de capim entre um e outro */
const PENHA = [[[14.4, -8.2], [20, -5.8], [27, -3.6], [35, -5.2], [42, -8.4], [47.4, -10.8], [50, -6], [50.2, 2], [48.6, 7.4], [43.4, 6.4], [36, 5.6], [29, 6.2], [23.6, 7.6], [20.8, 2], [21.8, -2.6]], [[55.6, -6], [63, -9], [66, 4], [63, 15], [56, 16], [55.4, 8]], [[13, 20.6], [22, 20.4], [30, 18.4], [31, 21], [24.6, 21.8], [19.6, 23.8], [12.4, 24.6]], [[-14.4, 15], [-10.4, 17.6], [-5.6, 20.4], [-4, 23], [-9, 23.6], [-13.8, 20.6]]];
const degraus = (x, z, y) => { let k = 0; for (const P of PENHA) k = Math.max(k, smoothstep(0.4, -2.4, sPoly(P, x, z))); if (k < 0.01) return y; const H = 2.7, n = 0.42 * fbm(x * 0.13, 5, z * 0.13, 3) + 0.1 * noise(x * 0.6, 2, z * 0.6), q = y / H + n, i = Math.floor(q); return lerp(y, H * (i + smoothstep(0.42, 0.95, q - i) - n), 0.72 * k); };
const LADO = 224, TER = terrain({ size: [LADO, LADO], res: 374, kind: 'flat', fn: (x, z) => {
  if (costa(x, z) < -1) return praia(x, z, 0)[0];
  const [y0, d, fu] = campo(x, z), k = smoothstep(0.9, 6, d), e = fbm(x * 0.09, 3, z * 0.09, 4), r = fbm(x * 0.45, 7, z * 0.45, 4), n = y0 - fu + k * (e * 2.2 + r * 0.55) + smoothstep(0.25, 1.5, d) * r * 0.22, y = d > 0.9 ? lerp(n, degraus(x, z, n), smoothstep(0.9, 2.4, d)) : n;
  return d < 0.9 ? y : praia(x, z, y)[0];
} });
/* rocha partida: onde o barranco é íngreme, blocos com alturas diferentes e fendas entre eles */
const blocos = (x, z, c, sem) => { let a = 9, b = 9, id = 0; const i0 = Math.floor(x / c), j0 = Math.floor(z / c); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const h = (k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + sem) * 43758.5453; return s - Math.floor(s); }, d = Math.hypot(x / c - i - h(1), z / c - j - h(2)); if (d < a) { b = a; a = d; id = h(3); } else if (d < b) b = d; } return [id * 2 - 1, b - a]; };
{ const Y = []; TER.edit((x, z, y) => { const g = TER.slope(x, z); if (g < 29 || y < MAR) { Y.push(y); return y; } const d = campo(x, z)[1], k = smoothstep(29, 44, g) * smoothstep(0.7, 2.6, d); if (k < 0.01) { Y.push(y); return y; } const w = 0.5 * noise(x * 0.5, 1, z * 0.5), [a, e] = blocos(x + w, z * 1.25 - w, 3.1, 1), [b, f] = blocos(x - w, z + w, 1.25, 5); Y.push(y + 0.45 * k * (a * 0.95 + b * 0.3 - 0.5 * (1 - smoothstep(0, 0.16, e)) - 0.16 * (1 - smoothstep(0, 0.2, f)))); return y; }); let i = 0; TER.edit(() => Y[i++]); }
TER.paint((x, z) => { const [, d, , t] = campo(x, z); return Math.max(t, 0.75 * (1 - smoothstep(0.2, 1.9, d))); });
const chaoY = (x, z) => TER.y(x, z);
/** fita maciça ao longo de pontos [x, z, topo, fundo]: rua, muro, mureta */
const fita = (Q, w, lado = 0) => {
  const P = [], F = [], n = Q.length;
  Q.forEach((q, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(n - 1, i + 1)], l = compr(a, b) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; for (const s of [-1, 1]) { const k = s * w / 2 + lado; P.push([q[0] + nx * k, q[2], q[1] + nz * k], [q[0] + nx * k, q[3], q[1] + nz * k]); } });
  for (let i = 0; i + 1 < n; i++) { const a = i * 4, b = a + 4; F.push([a, a + 2, b + 2, b], [a + 2, a + 3, b + 3, b + 2], [a + 1, a, b, b + 1], [a + 3, a + 1, b + 1, b + 3]); }
  F.push([0, 1, 3, 2], [4 * n - 4, 4 * n - 2, 4 * n - 1, 4 * n - 3]);
  return mesh(P, F).shade(35);
};
/** pontos a cada passo numa linha quebrada [x, z] */
const passo = (L, s = 1.2) => { const o = [L[0]]; for (let i = 0; i + 1 < L.length; i++) { const n = Math.max(1, Math.ceil(compr(L[i], L[i + 1]) / s)); for (let k = 1; k <= n; k++) o.push([lerp(L[i][0], L[i + 1][0], k / n), lerp(L[i][1], L[i + 1][1], k / n)]); } return o; };
const baixo = (x, z, r = 1.1) => Math.min(...[[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => chaoY(x + a, z + b))) - 0.5;
/** muro de arrimo: topo numa altura só, pé no terreno */
const arrimo = (zona, L, y, m = CONC, t = 0.34) => { const Q = passo(L).map(([x, z]) => [x, z, y + 0.03, baixo(x, z)]); const f = fita(Q, t); poe(zona, m, f); colide('concreto', f); };
const mureta = (zona, L, y, h = 0.85, m = CHA, t = 0.18) => { const Q = passo(L).map(([x, z, yy]) => [x, z, (yy ?? y) + h, (yy ?? y) - 0.2]); const f = fita(Q, t); poe(zona, m, f); colide('concreto', f); poe(zona, CONC, fita(Q.map((q) => [q[0], q[1], q[2] + 0.07, q[2]]), t + 0.09)); };
const desvia = (P, k) => P.map((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = compr(a, b) || 1; return [q[0] - ((b[1] - a[1]) / l) * k, q[1] + ((b[0] - a[0]) / l) * k, q[2], q[3]]; });
/* ---------- ruas, becos e escadarias ---------- */
for (const k in VIAS) { const v = VIAS[k]; if (v.trilha) continue; const f = fita(v.p.map(([x, z, y]) => [x, z, y - 0.012, y - 0.6]), v.w); poe('Ruas', { subida: PARAL, ruaAlta: PARAL, predio: PARAL, rota: PARAL, esquerda: rua }[k] ?? rua, f); colide('concreto', f); }
{ const CHAO = { base: asfalto, beco: rua, feira: PARAL, obra: terra, predio: rua, topo: terra }; for (const k in PLAT) { const f = PLAT[k], q = extrudeShape(shape(f.p.map(([x, z]) => [x, -z])), 0.4, { axis: 'y' }), b = q.bounds(), s = q.move(0, f.y - b.max[1], 0); poe('Ruas', CHAO[k], s); colide(CHAO[k] === terra ? 'terra' : 'concreto', s); } }
/** altura do calçamento da rua mais perto */
const chaoRua = (x, z, y0) => { let m = 1e9, y = y0; for (const k in VIAS) { const v = VIAS[k]; for (let i = 0; i + 1 < v.p.length; i++) { const [d, t] = dSeg(x, z, v.p[i], v.p[i + 1]); if (d < m) { m = d; y = lerp(v.p[i][2], v.p[i + 1][2], t); } } } return y; };
/** o que há neste ponto, na mesma altura: rua, escada, platô ou casa. É por onde o muro abre */
const passa = (x, z, y, menos, folga = 0.3) => {
  for (const k in VIAS) if (k !== menos) { const v = VIAS[k]; for (let i = 0; i + 1 < v.p.length; i++) { const [d, t] = dSeg(x, z, v.p[i], v.p[i + 1]); if (d < v.w / 2 + folga && Math.abs(lerp(v.p[i][2], v.p[i + 1][2], t) - y) < 0.9) return k; } }
  for (const k in ESC) if (k !== menos) { const e = ESC[k], [d, t] = dSeg(x, z, e.a, e.b); if (d < e.w / 2 + folga + 0.05 && Math.abs(lerp(e.y0, e.y1, t) - y) < 1.1) return k; }
  for (const k in PLAT) if (k !== menos && Math.abs(PLAT[k].y - y) < 0.9 && dPoly(PLAT[k].p, x, z) < folga) return k;
  for (const c of CASAS) if (Math.abs(c.x - x) + Math.abs(c.z - z) < 9) { const a = (c.g * Math.PI) / 180, u = (x - c.x) * Math.cos(a) - (z - c.z) * Math.sin(a), v = (x - c.x) * Math.sin(a) + (z - c.z) * Math.cos(a); if (Math.abs(u) < c.w / 2 + 0.25 && Math.abs(v) < c.d / 2 + (v > 0 ? 0.9 : 0.25)) return 'casa'; }
  return null;
};
/** percorre uma beira [x, z, y] (lado de fora à esquerda de quem anda) e levanta arrimo, mureta ou muro de contenção onde o barranco pede */
const beira = (P, menos, o = {}) => {
  const n = P.length, T = P.map(([x, z, y], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = compr(a, b) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, f = chaoY(x + nx * 1.3, z + nz * 1.3), g = Math.min(f, chaoY(x + nx * 2.2, z + nz * 2.2)); return { ab: passa(x, z, y, menos) || passa(x + nx * 0.5, z + nz * 0.5, y, menos, 0.1), cai: y - g, sobe: Math.max(f, chaoY(x + nx * 0.8, z + nz * 0.8)) - y }; });
  const trechos = (ok) => { const R = []; let r = null; T.forEach((t, i) => { if (ok(t)) { if (!r) R.push((r = [])); r.push(P[i]); } else r = null; }); return R.filter((q) => q.length > 1); };
  const poeFita = (Q, t, m, tampa) => { const f = fita(Q, t); poe('Arrimos', m, f); colide('concreto', f); if (tampa) poe('Arrimos', CONC, fita(Q.map((q) => [q[0], q[1], q[2] + 0.07, q[2] - 0.004]), t + 0.1)); };
  if (o.arrimo) for (const Q of trechos((t) => t.cai > 0.35 && t.ab !== 'casa')) poeFita(Q.map(([x, z, y]) => [x, z, y + 0.03, Math.min(y - 0.5, baixo(x, z))]), o.arrimo, CONC);
  for (const Q of trechos((t) => t.cai > 0.9 && !t.ab)) poeFita(Q.map(([x, z, y]) => [x, z, y + (o.h ?? 0.85), o.arrimo ? y - 0.2 : Math.min(y - 0.4, baixo(x, z, 0.8))]), 0.2, o.m ?? CHA, true);
  for (const Q of trechos((t) => t.sobe > 0.8 && !t.ab)) poeFita(Q.map(([x, z, y]) => [x, z, y + Math.min(3.4, Math.max(0.6, Math.max(chaoY(x, z), chaoY(x + 0.01, z)) - y + 0.5)), y - 0.5]), 0.26, CONC, true);
};
for (const k in PLAT) { const f = PLAT[k]; let A = 0; f.p.forEach((q, i) => { const b = f.p[(i + 1) % f.p.length]; A += q[0] * b[1] - b[0] * q[1]; }); const L = A > 0 ? [...f.p, f.p[0]] : [...f.p, f.p[0]].reverse(); if (k === 'base') continue; beira(passo(L, 0.8).map(([x, z]) => [x, z, f.y]), k, { arrimo: 0.4, h: k === 'obra' ? 0.5 : 0.85 }); }
for (const k in VIAS) { const v = VIAS[k]; if (v.trilha) continue; const Q = v.p.map(([x, z, y]) => [x, z, y]); beira(desvia(Q, -(v.w / 2 + 0.1)), k, { h: v.w > 3 ? 0.75 : 0.65 }); beira(desvia(Q, v.w / 2 + 0.1).reverse(), k, { h: v.w > 3 ? 0.75 : 0.65 }); }
{ // escadas, com muretas inclinadas dos dois lados
  for (const k in ESC) { const e = ESC[k]; escada('Escadarias', CONC, e.a, e.b, e.y0, e.y1 - 0.012, e.w); const n = Math.max(2, Math.round(compr(e.a, e.b) / 0.9)), P = Array.from({ length: n + 1 }, (_, i) => [lerp(e.a[0], e.b[0], i / n), lerp(e.a[1], e.b[1], i / n), lerp(e.y0, e.y1, i / n) + 0.1]);
    for (const s of [-1, 1]) { const Q = desvia(P, s * (e.w / 2 + 0.1)).map(([x, z, y]) => [x, z, y + 0.75, Math.min(baixo(x, z), y - 0.4)]), f = fita(Q, 0.2); poe('Escadarias', CHA, f); colide('concreto', f); poe('Escadarias', CONC, fita(Q.map((q) => [q[0], q[1], q[2] + 0.06, q[2]]), 0.28)); } }
  const e = ESC.mestra; for (const s of [-1, 1]) { const x = e.a[0] + s * (e.w / 2 - 0.12); guarda('Escadarias', FERRO, [[x, 0.2, e.a[1] - 0.4], [x, e.y1, e.b[1] + 0.3]], { h: 0.95, gap: 2, niveis: [0.95], rodape: false }); } }
/* degraus largos e rasos que cortam a subida, como na imagem */
for (const [x, z, y, g, w] of [[21.4, 13.2, 12.78, 4, 4.4], [24.4, 12.6, 12.56, 10, 4.4], [27.4, 11.8, 12.32, 14, 4.4], [27, 38.8, 3.05, 34, 4.4], [30, 37.1, 3.86, 33, 4.4], [33, 35.2, 4.72, 34, 4.4]]) for (let i = 0; i < 4; i++) { const a = (g * Math.PI) / 180, s = cx(0.34, 0.09, w, 0, 0, 0, 0.012).rotate(0, g, 0).move(x + i * 0.5 * Math.cos(a), chaoRua(x + i * 0.5 * Math.cos(a), z - i * 0.5 * Math.sin(a), y) - 0.02, z - i * 0.5 * Math.sin(a)); poe('Ruas', PISO, s); colide('concreto', s); }
/* calçadas: na frente das casas de baixo, no pé da escadaria e a ilha entre a rua e as vagas */
for (const [L, w] of [[[[-28.4, 38.9], [-24.6, 40.1], [-20.6, 41], [-14, 41], [-3.4, 41]], 1.5], [[[1.6, 41.6], [8.6, 41.5]], 1.2], [[[-31.2, 41.3], [-28.8, 42.6], [-21.6, 43.7], [-12.4, 46.5], [-7.2, 48.2]], 1.1]]) { const f = fita(passo(L, 1).map(([x, z]) => [x, z, 0.14, -0.3]), w); poe('Ruas', CONC, f); colide('concreto', f); }
{ // a trilha leva degraus de tronco
  for (const k of ['trilha', 'escorrega']) { const P = VIAS[k].p; for (let i = 2; i < P.length - 1; i += 2) { const [x, z] = P[i], b = P[i + 1], g = (-Math.atan2(b[1] - z, b[0] - x) * 180) / Math.PI; poe('Trilha', VELHA, cylinder(0.07, 1.35, { segments: 7 }).rotate(90, 0, 0).rotate(0, g, 0).move(x, chaoY(x, z) + 0.02, z)); } } }

/* ---------- casas ---------- */
const POR = [PIN.azul, PIN.verde, PIN.branco, PIN.vermelho, VELHA, PIN.cinza];
/** janela de correr de alumínio com vidro, às vezes com grade */
const jan = (zona, W, v, r) => { const y = W.y0 + v.y, x0 = v.u - v.w / 2, x1 = v.u + v.w / 2, z = -0.07, f = 0.04, B = (a, b, c, d, e = 0.03, q = 0) => de(a, b, z - e + q, c, d, z + e + q, 0), m = r.next() < 0.55 ? ZINCO : PIN.branco;
  poe(zona, m, [B(x0, y, x1, y + f), B(x0, y + v.h - f, x1, y + v.h), B(x0, y, x0 + f, y + v.h), B(x1 - f, y, x1, y + v.h), B(v.u - 0.025, y, v.u + 0.025, y + v.h)].map(W.leva)); poe(zona, VIDRO, [B(x0 + f, y + f, v.u, y + v.h - f, 0.004, 0.012), B(v.u, y + f, x1 - f, y + v.h - f, 0.004, -0.012)].map(W.leva)); poe(zona, CONC, W.leva(de(x0 - 0.06, y - 0.06, -0.02, x1 + 0.06, y, 0.06, 0)));
  if (r.next() < 0.45) { const G = [de(x0, y + 0.05, 0.03, x1, y + 0.075, 0.045, 0), de(x0, y + v.h - 0.075, 0.03, x1, y + v.h - 0.05, 0.045, 0)]; for (let i = 0; i <= 8; i++) { const u = lerp(x0 + 0.02, x1 - 0.02, i / 8); G.push(de(u - 0.008, y, 0.03, u + 0.008, y + v.h, 0.046, 0)); } poe(zona, FERRO, G.map(W.leva)); }
  colide('vidro', W.leva(box(v.w, v.h, 0.05).move(v.u, y + v.h / 2, z))); };
/** folha de zinco com a onda de verdade: de z0 (alta) a z1 (baixa) */
const ondulada = (x0, x1, z0, z1, y0, y1, r) => { const n = Math.max(8, Math.round((x1 - x0) / 0.044)), j = r.range(-0.03, 0.03), am = 0.02; return pano(3, n + 1, (i, k) => { const x = lerp(x0, x1, k / n), t = i / 2; return [x + j * t, lerp(y0, y1, t) + Math.sin(k * 1.5708) * am + (i === 1 ? 0.012 : 0) * Math.sin(x * 1.7), lerp(z0, z1, t)]; }).shade(50); };
/** telhado de uma água: o: { telhas: 'bcz/fgc' } diz a cor de cada folha, fileira por fileira, do alto para a beira */
const cobreZinco = (zona, w, d, y, r, o = {}) => {
  const L = (o.telhas || 'cgcc/ccgc').split('/'), nl = L.length, h = o.h ?? 0.1 + d * 0.045, W = w / 2 + (o.beiral ?? 0.28), Z0 = -(d / 2) - (o.beiral ?? 0.28), Z1 = d / 2 + (o.beiral ?? 0.28) + 0.08, C = Z1 - Z0;
  const Y = (z) => lerp(y + h + 0.16, y + 0.1, (z - Z0) / C);
  L.forEach((F, i) => { const n = F.length, fx = (2 * W) / n; for (let k = 0; k < n; k++) { const m = TIPO[F[k]] ?? TELHA[0], za = Z0 + (C * i) / nl - (i ? 0.12 : r.range(-0.06, 0.08)), zb = Z0 + (C * (i + 1)) / nl + (i < nl - 1 ? r.range(-0.03, 0.14) : r.range(-0.1, 0.13)), sobe = (nl - 1 - i) * 0.03 + (k % 2) * 0.012, torto = r.next() < 0.12 ? r.range(-0.05, 0.05) : 0; poe(zona, m, ondulada(-W + k * fx - 0.05, -W + (k + 1) * fx + 0.05, za, zb, Y(za) + sobe, Y(zb) + sobe + 0.002, r).move(torto, 0, 0)); } });
  for (let i = 0; i < 4; i++) { const z = lerp(Z0 + 0.25, Z1 - 0.3, i / 3); poe(zona, VELHA, cx(2 * W - 0.1, 0.09, 0.06, 0, Y(z) - 0.125, z, 0)); }
  const T = r.int(3, 6); for (let i = 0; i < T; i++) { const x = r.range(-W + 0.3, W - 0.3), z = r.range(Z0 + 0.4, Z1 - 0.4), q = r.next(); if (q < 0.16) poe(zona, borracha, torus(0.24, 0.085, { segments: 14, sides: 6 }).rotate(6, 0, 0).move(x, Y(z) + 0.12, z)); else if (q < 0.4) poe(zona, VELHA, cx(r.range(0.9, 1.9), 0.05, 0.11, 0, 0, 0, 0).rotate(3, r.range(-14, 14), 0).move(clamp(x, -W + 1, W - 1), Y(z) + 0.06, z)); else poe(zona, q < 0.8 ? TIJ : CONC, cx(0.29, 0.09, 0.19, 0, 0, 0, 0).rotate(3, r.range(0, 90), 0).move(x, Y(z) + 0.055, z)); }
  const q = extrudeShape(shape([[-Z1, Y(Z1) - 0.05], [-Z0, Y(Z0) - 0.05], [-Z0, Y(Z0) + 0.04], [-Z1, Y(Z1) + 0.04]]), 2 * W).rotate(0, 90, 0); colide('metal', q);
  return Y; };
const caixaDagua = (zona, x, y, z, r) => { for (const [a, b] of [[-0.4, -0.35], [0.4, -0.35], [-0.4, 0.35], [0.4, 0.35]]) poe(zona, TIJ, cx(0.29, 0.6, 0.19, x + a, y, z + b, 0)); poe(zona, CONC, cx(1.35, 0.07, 1.25, x, y + 0.6, z, 0.01)); poe(zona, r.next() < 0.75 ? AZULAGUA : CONC, lathe([[0.001, 0], [0.52, 0], [0.56, 0.04], [0.68, 0.62], [0.72, 0.64], [0.72, 0.7], [0.66, 0.74], [0.3, 0.86], [0.001, 0.88]], { segments: 22 }).move(x, y + 0.67, z)); poe(zona, PIN.branco, tube([[x + 0.6, y + 0.8, z], [x + 0.95, y + 0.8, z], [x + 0.95, y + 0.02, z]], { radius: 0.016, segments: 5, steps: 4 })); colide('metal', cylinder(0.7, 1.5, { segments: 8 }).move(x, y + 0.75, z)); };
const antenaP = (zona, x, y, z, g) => { poe(zona, ZI, cano(0.018, 1.1, x, y, z, { segments: 6 })); poe(zona, PIN.cinza, lathe([[0.001, 0], [0.16, 0.02], [0.3, 0.08], [0.305, 0.095], [0.16, 0.035], [0.001, 0.015]], { segments: 18 }).rotate(58, g, 0).move(x, y + 1.05, z)); };
const varal = (zona, a, b, r) => { const L = compr([a[0], a[2]], [b[0], b[2]]); for (const p of [a, b]) poe(zona, VELHA, cano(0.03, 1.8, p[0], p[1], p[2], { segments: 6 })); poe(zona, PIN.branco, tube([[a[0], a[1] + 1.7, a[2]], [(a[0] + b[0]) / 2, a[1] + 1.6, (a[2] + b[2]) / 2], [b[0], b[1] + 1.7, b[2]]], { radius: 0.005, segments: 3, steps: 6 })); const ang = (-Math.atan2(b[2] - a[2], b[0] - a[0]) * 180) / Math.PI, n = Math.floor(L / 0.62); for (let i = 0; i < n; i++) { const w = r.range(0.35, 0.55), h = r.range(0.45, 0.8), m = r.pick(Object.values(LON)), f = r.range(0, 9); poe(zona, m, pano(5, 6, (j, k) => [(k / 5 - 0.5) * w, -j / 4 * h, 0.045 * Math.sin(k * 1.9 + f) * (j / 4)]).solidify(0.006).rotate(0, ang, 0).move(a[0] + ((b[0] - a[0]) * (i + 0.7)) / (n + 0.4), a[1] + 1.62, a[2] + ((b[2] - a[2]) * (i + 0.7)) / (n + 0.4))); } };
/** sobra de obra em cima da laje: montes baixos, cacos de bloco, tábuas e pilhas de tijolo */
const entulhoLaje = (Z, w, d, y, r, quanto = 1) => {
  for (let i = 0; i < 2 + quanto; i++) { const R = r.range(0.5, 1.0) * Math.min(1, w / 2.2), x = r.range(-w + R + 0.2, w - R - 0.2), z = r.range(-d + R + 0.2, d - R - 0.2); poe(Z, i % 2 ? AREIAO : brita, lathe([[0.001, 0.26], [R * 0.4, 0.2], [R * 0.8, 0.06], [R * 1.05, -0.02]].reverse(), { segments: 20 }).displace((v) => fbm(v.x * 2.3 + x, v.y * 2, v.z * 2.3, 4) * 0.12).move(x, y, z)); }
  const C = [[], [], []], n = Math.round(w * d * 5 * quanto); for (let i = 0; i < n; i++) { const s = r.range(0.07, 0.3), k = r.next() < 0.45 ? 0 : r.next() < 0.75 ? 1 : 2; C[k].push(cx(s, s * r.range(0.3, 0.7), s * r.range(0.5, 1), 0, 0, 0, 0).rotate(r.range(-25, 25), r.range(0, 180), r.range(-25, 25)).move(r.range(-w + 0.25, w - 0.25), y + 0.02, r.range(-d + 0.25, d - 0.25))); } poe(Z, CONC, C[0]); poe(Z, TIJ, C[1]); poe(Z, CHA, C[2]);
  for (let i = 0; i < 3 + quanto * 2; i++) { const l = r.range(0.9, Math.min(2.2, w * 1.2)); poe(Z, r.next() < 0.5 ? TABUA : VELHA, cx(l, 0.03, 0.2, 0, 0, 0, 0).rotate(0, r.range(0, 180), r.range(-3, 3)).move(r.range(-w + 0.9, w - 0.9) * 0.8, y + 0.05 + i * 0.025, r.range(-d + 0.8, d - 0.8))); }
  const L = [], px = -w + 0.7, pz = -d + 0.6; for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) for (let j = 0; j < 4; j++) if (j < 3 || r.next() < 0.5) L.push(cx(0.285, 0.18, 0.185, px + i * 0.3 - 0.3, y + j * 0.19, pz + k * 0.2, 0)); poe(Z, TIJ, L); colide('concreto', de(px - 0.45, y, pz - 0.1, px + 0.75, y + 0.72, pz + 0.3, 0));
};
/** porta de enrolar de aço no vão v da parede W */
const enrolar = (Z, W, v, y, m, aberta = 0) => { const L = [], t = v.h * (1 - aberta), n = Math.max(2, Math.round(t / 0.07)); for (let s = 0; s < n; s++) L.push(de(v.u - v.w / 2, y + v.h - (s + 1) * (t / n) + 0.004, -0.11 + (s % 2) * 0.014, v.u + v.w / 2, y + v.h - s * (t / n), -0.085 + (s % 2) * 0.014, 0)); poe(Z, m, L.map(W.leva)); if (aberta < 0.5) colide('metal', W.leva(de(v.u - v.w / 2, y + v.h - t, -0.12, v.u + v.w / 2, y + v.h, -0.07, 0))); poe(Z, CONC, W.leva(de(v.u - v.w / 2 - 0.08, y + v.h, -0.02, v.u + v.w / 2 + 0.08, y + v.h + 0.09, 0.05, 0))); };
/** toldo de lona em cano, preso na parede W entre u0 e u1 */
const toldo = (Z, W, m, u0, u1, y, sai = 1.25, cai = 0.38) => { const n = Math.max(3, Math.round((u1 - u0) / 0.42)); poe(Z, m, W.leva(pano(5, n * 3 + 1, (i, k) => { const t = i / 4, u = lerp(u0, u1, k / (n * 3)); return [u, y - cai * t - 0.045 * Math.sin(t * Math.PI) * (0.6 + 0.4 * Math.cos((k / 3) * TAU)), 0.03 + sai * t]; }).solidify(0.01))); poe(Z, m, W.leva(pano(2, n * 3 + 1, (i, k) => [lerp(u0, u1, k / (n * 3)), y - cai - i * (0.17 + 0.03 * Math.cos((k / 3) * TAU)), 0.03 + sai + 0.004]).solidify(0.008))); poe(Z, ZI, [[u0 + 0.04, u0 + 0.04], [u1 - 0.04, u1 - 0.04]].map(([a, b]) => W.leva(tube([[a, y - 0.75, 0.02], [b, y - cai - 0.03, sai]], { radius: 0.014, segments: 5, steps: 1 }))).concat([W.leva(tube([[u0, y - cai - 0.02, sai + 0.01], [u1, y - cai - 0.02, sai + 0.01]], { radius: 0.016, segments: 5, steps: 1 }))])); };
const portaC = (Z, W, v, y, m, aberta) => { const G = [de(v.u - v.w / 2 - 0.05, y, -0.13, v.u - v.w / 2 + 0.03, y + v.h, 0.02, 0), de(v.u + v.w / 2 - 0.03, y, -0.13, v.u + v.w / 2 + 0.05, y + v.h, 0.02, 0), de(v.u - v.w / 2, y + v.h - 0.03, -0.13, v.u + v.w / 2, y + v.h + 0.05, 0.02, 0)]; poe(Z, m, G.map(W.leva)); if (aberta) return; poe(Z, m, [W.leva(de(v.u - v.w / 2 + 0.03, y + 0.02, -0.1, v.u + v.w / 2 - 0.03, y + v.h - 0.03, -0.06, 0.004)), W.leva(de(v.u - 0.3, y + 1.15, -0.065, v.u + 0.3, y + 1.85, -0.05, 0.004)), W.leva(de(v.u - 0.3, y + 0.25, -0.065, v.u + 0.3, y + 0.95, -0.05, 0.004))]); poe(Z, ZI, W.leva(sphere(0.035, { seg: 3 }).move(v.u + v.w / 2 - 0.12, y + 1.0, -0.03))); colide('madeira', W.leva(de(v.u - v.w / 2, y, -0.12, v.u + v.w / 2, y + v.h, -0.04, 0))); };
const casa = (c, i) => {
  const r = rng(i * 37 + 5), Z = 'Casas ' + (c.x < -30 ? 'oeste' : c.x < 1 ? 'centro' : 'leste'), H = ANDAR, w = c.w / 2, d = c.d / 2, F = REB[c.cor], lado = c.lados ? REB[c.lados] : c.cor === 'tijolo' || r.next() < 0.6 ? TIJ : CHA, fundo = r.next() < 0.7 ? TIJ : CHA;
  const C = [[-w, d], [w, d], [w, -d], [-w, -d]], a = (c.g * Math.PI) / 180; let lo = c.y - 0.6; for (const [u, v] of [...C, [0, d], [0, -d], [w, 0], [-w, 0]]) lo = Math.min(lo, chaoY(c.x + u * Math.cos(a) + v * Math.sin(a), c.z - u * Math.sin(a) + v * Math.cos(a)) - 0.5);
  emCasa(c.x, c.y, c.z, c.g, () => {
    if (!c.cima) { const s = box(c.w - 0.02, c.y - lo, c.d - 0.02).move(0, (lo - c.y) / 2, 0).regroup((f) => (f.ny > 0.5 ? 'cima' : 'lado')); poe(Z, { cima: PISO, lado: c.y - lo > 1.5 ? CONC : CHA }, s); colide('concreto', s); }
    for (let k = 0; k < c.n; k++) {
      const y = k * H, ult = k === c.n - 1, nj = Math.max(1, Math.round(c.w / 2.1)), Vf = [], pu = (c.w * (r.int(0, nj - 1) + 0.5)) / nj, lj = c.loja && !k, terr = !k && c.n > 1 && c.terreo, vr = c.varanda && ult, mf = !k && c.baixo ? REB[c.baixo] : terr ? REB[c.terreo] : F, ml = !k && c.baixo ? REB[c.baixo] : terr ? REB[c.terreo] : lado;
      if (vr) Vf.push({ u: c.w * 0.36, y: 0, w: c.w * 0.56, h: 2.1, passa: true, vazio: true }, { u: c.w * 0.83, y: 0.95, w: 0.95, h: 1.05 });
      else if (lj) Vf.push({ u: c.w * 0.36, y: 0, w: c.w * 0.5, h: 2.1, loja: true }, { u: c.w * 0.83, y: 0, w: 0.88, h: 2.1, porta: true });
      else if (c.garagem && !k) Vf.push({ u: c.w * 0.32, y: 0, w: c.w * 0.46, h: 2.1, enrola: PIN[c.garagem] }, { u: c.w * 0.79, y: 0, w: 0.9, h: 2.1, porta: true });
      else { if (!k) Vf.push({ u: pu, y: 0, w: 0.88, h: 2.1, porta: true }); for (let j = 0; j < nj; j++) { const u = (c.w * (j + 0.5)) / nj; if (Vf.every((v) => Math.abs(v.u - u) > 1.05)) Vf.push({ u, y: 0.95, w: r.pick([0.85, 1.0, 1.1]), h: 1.0 }); } }
      const jl = (e) => { const L = [], m = Math.max(1, Math.round(c.d / 2.6)); for (let j = 0; j < m; j++) if (r.next() < 0.72) L.push({ u: (c.d * (j + 0.5)) / m + r.range(-0.2, 0.2), y: 0.98, w: r.pick([0.75, 0.9, 1.05]), h: 0.95 }); return L; }, Vl = jl(3), Vr = jl(1), Vb = c.aberta && !k ? [{ u: c.w * 0.3, y: 0, w: 0.95, h: 2.1, livre: true }] : r.next() < 0.6 ? [{ u: c.w * 0.5, y: 1.3, w: 0.8, h: 0.7 }] : [];
      const o = { t: 0.15, y, som: 'concreto' }, m = (f) => ({ fora: f, dentro: CHA, vao: CHA }), P = [[C[0], C[1], Vf, mf], [C[1], C[2], Vr, ml], [C[2], C[3], Vb, fundo], [C[3], C[0], Vl, ml]];
      P.forEach(([p, q, V, f], e) => { const W = parede(Z, p, q, H - 0.16, m(f), { ...o, vaos: V, ini: e % 2 ? 0.15 : 0, fim: e % 2 ? 0.15 : 0 });
        for (const v of V) {
          if (v.vazio) { guarda(Z, FERRO, [[-w + v.u - v.w / 2, y, d - 0.08], [-w + v.u + v.w / 2, y, d - 0.08]], { h: 0.95, gap: 0.28, rodape: false }); poe(Z, CHA, de(-w + 0.15, y, d - 1.55, -w + v.u + v.w / 2 + 0.1, y + H - 0.17, d - 1.45, 0)); }
          else if (v.loja) { enrolar(Z, W, v, y, PIN.cinza, 0.72); poe(Z, VELHA, W.leva(de(v.u - v.w / 2, y, -0.55, v.u + v.w / 2 - 0.9, y + 1.0, -0.14, 0.01))); colide('madeira', W.leva(de(v.u - v.w / 2, y, -0.55, v.u + v.w / 2 - 0.9, y + 1.0, -0.14, 0))); }
          else if (v.enrola) enrolar(Z, W, v, y, v.enrola);
          else if (v.porta || v.livre) { portaC(Z, W, v, y, r.pick(POR), c.aberta); if (!k && !v.livre && !c.cima) poe(Z, PISO, W.leva(de(v.u - 0.6, -0.3, 0, v.u + 0.6, -0.01, 0.55, 0.02))); }
          else jan(Z, W, v, r);
        }
        if (!e && lj) { const tx = textShape(c.loja, { font: 'display', size: 0.42, center: true }); poe(Z, r.pick([PIN.vermelho, PIN.azul, PIN.amarelo]), W.leva(de(0.2, y + 2.14, 0, c.w - 0.2, y + 2.54, 0.05, 0.01))); poe(Z, TBR, W.leva(fillShape(tx.scale(Math.min(0.78, (c.w - 0.8) / (c.loja.length * 0.27)))).move(c.w / 2, y + 2.34, 0.054))); }
        if (!e && !k && c.toldos) { const T = c.toldos, L = (c.w - 0.3) / T.length; T.forEach((t, j) => toldo(Z, W, LON[t], 0.15 + j * L, 0.1 + (j + 1) * L, y + 2.12, 1.45, 0.42)); }
      });
      // esqueleto de concreto: pilares nos cantos e a laje aparecendo
      if (F === TIJ || F === CHA) for (const [u, v] of C) poe(Z, CONC, cx(0.2, H - 0.16, 0.2, u - Math.sign(u) * 0.088, y, v - Math.sign(v) * 0.088, 0));
      if (!(ult && c.topo !== 'laje')) { const s = cx(c.w + (ult ? 0.2 : 0.1), 0.16, c.d + (ult ? 0.2 : 0.1), 0, y + H - 0.16, 0, 0.01); poe(Z, ult ? PISO : CONC, s); colide('concreto', s); }
      if (!k && c.n > 1 && c.w > 5 && r.next() < 0.5 && !c.loja && !c.toldos && !c.garagem) { const yb = H; poe(Z, CONC, cx(c.w * 0.6, 0.12, 0.95, 0, yb - 0.14, d + 0.45, 0.01)); colide('concreto', cx(c.w * 0.6, 0.12, 0.95, 0, yb - 0.14, d + 0.45, 0)); guarda(Z, r.pick([FERRO, PIN.branco, PIN.azul]), [[-c.w * 0.3, yb, d], [-c.w * 0.3, yb, d + 0.87], [c.w * 0.3, yb, d + 0.87], [c.w * 0.3, yb, d]], { h: 0.95, gap: 0.45, rodape: false }); }
    }
    const y = c.n * H;
    if (c.topo !== 'laje') { const Y = cobreZinco(Z, c.w, c.d, y - 0.24, r, { telhas: c.telhas }); for (const s of [-1, 1]) { const q = extrudeShape(shape([[-d, y - 0.17], [d, y - 0.17], [d, Y(-d) - 0.1], [-d, Y(d) - 0.1]]), 0.14).rotate(0, 90, 0).move(s * (w - 0.075), 0, 0); poe(Z, lado, q); } poe(Z, fundo, de(-w, y - 0.17, -d, w, Y(-d) - 0.1, -d + 0.14, 0)); if (c.caixa) caixaDagua(Z, c.caixa[0], Y(c.caixa[1]) + 0.02, c.caixa[1], r); }
    else { // laje de uso: mureta, arranques, caixa d'água, varal e sobra de obra
      const mu = c.muros ?? (r.next() < 0.5 ? '1110' : '0111'), hp = c.baixa ? 0.5 : 0.85, R = [[C[0], C[1]], [C[1], C[2]], [C[2], C[3]], [C[3], C[0]]], mm = c.lados ? REB[c.lados] : TIJ; R.forEach(([p, q], e) => { if (mu[e] === '0') return; const W = parede(Z, p, q, hp, { fora: mm, dentro: CHA, vao: CONC }, { t: 0.13, y, ini: e % 2 ? 0.13 : 0, fim: e % 2 ? 0.13 : 0 }); poe(Z, CONC, W.leva(de(0, y + hp, -0.16, W.L, y + hp + 0.05, 0.03, 0.008))); });
      if (!c.baixa && !c.varanda) for (const [u, v] of C) { const px = u - Math.sign(u) * 0.1, pz = v - Math.sign(v) * 0.1, h = r.range(0.5, 1.15); poe(Z, CONC, cx(0.2, h, 0.2, px, y, pz, 0.01)); for (const [e, f] of [[-0.06, -0.06], [0.06, 0.06], [-0.06, 0.06], [0.06, -0.06]]) poe(Z, FERROST, tube([[px + e, y + h - 0.1, pz + f], [px + e * 1.3, y + h + 0.4, pz + f * 1.2], [px + e * r.range(1, 4), y + h + r.range(0.5, 0.75), pz + f * r.range(1, 4)]], { radius: 0.006, segments: 4, steps: 3 })); }
      if (c.entulho) entulhoLaje(Z, w, d, y, r); if (!c.semCaixa) caixaDagua(Z, c.varanda ? w - 1 : -w + 1.0, y, c.varanda ? d - 1.4 : -d + 1.0, r); if (!c.semCaixa && !c.entulho && r.next() < 0.75) varal(Z, [-w + 0.4, y, d - 0.6], [w - 0.4, y, d - 0.5], r); if (c.coberta) emTelha(Z, w, d, y, r, c.telhas); }
    if (c.puxado) { const n = 3, f = (c.w * 0.86) / n; for (let k = 0; k < n; k++) poe(Z, TIPO['zez'[k]], ondulada(-c.w * 0.43 + k * f - 0.03, -c.w * 0.43 + (k + 1) * f + 0.03, d + 0.02, d + 1.15, 2.5, 2.28, r)); for (const s of [-1, 1]) poe(Z, VELHA, cano(0.045, 2.24, s * c.w * 0.4, 0, d + 1.02, { segments: 6 })); }
    if (r.next() < 0.8 && !c.cima) antenaP(Z, w - 0.35, c.topo !== 'laje' ? y + 0.05 : y + (c.muros?.[1] === '0' ? 0 : 0.8), d - 0.3, r.range(0, 360));
    if (r.next() < 0.5) { const yy = (c.n - 1) * H + 2.0; poe(Z, PIN.branco, cx(0.78, 0.52, 0.32, w * 0.3, yy - 0.15, d + 0.17, 0.02)); poe(Z, PRETO, cylinder(0.19, 0.01, { segments: 18 }).rotate(90, 0, 0).move(w * 0.3 - 0.13, yy + 0.11, d + 0.332)); }
    if (!c.cima) { poe(Z, PIN.cinza, cx(0.36, 0.5, 0.18, -w + 0.45, 1.25, d + 0.09, 0.01)); poe(Z, ZI, cano(0.02, c.n * H - 0.2 - 1.75, -w + 0.45, 1.75, d + 0.05, { segments: 6 })); poe(Z, PIN.branco, cano(0.045, c.n * H - 0.3, w - 0.12, 0, d + 0.06, { segments: 7 })); } // relógio de luz e cano de descida
  });
};
/** meia cobertura de zinco sobre a laje, em quatro paus */
const emTelha = (Z, w, d, y, r, telhas) => { const a = w * 0.98, ys = [y + 2.45, y + 2.2]; for (const [x, z, k] of [[0.1, -d + 0.2, 0], [w - 0.25, -d + 0.2, 0], [0.1, d - 0.3, 1], [w - 0.25, d - 0.3, 1]]) poe(Z, VELHA, cano(0.05, ys[k] - y, x, y, z, { segments: 7 })); const L = (telhas || 'cgfc/gccf').split('/'), nl = L.length; L.forEach((F, i) => { const n = F.length, za = lerp(-d - 0.1, d + 0.15, i / nl), zb = lerp(-d - 0.1, d + 0.15, (i + 1) / nl), Y = (z) => lerp(ys[0], ys[1], (z + d + 0.1) / (2 * d + 0.25)); for (let k = 0; k < n; k++) poe(Z, TIPO[F[k]] ?? TELHA[0], ondulada(-0.15 + (k * (a + 0.2)) / n - 0.04, -0.15 + ((k + 1) * (a + 0.2)) / n + 0.05, za - (i ? 0.1 : 0), zb + 0.05, Y(za) + 0.06 + (nl - i) * 0.025 + (k % 2) * 0.012, Y(zb) + 0.06 + (nl - i) * 0.025 + (k % 2) * 0.012, r)); }); for (const z of [-d + 0.2, 0, d - 0.3]) poe(Z, VELHA, cx(a + 0.2, 0.08, 0.06, a / 2 - 0.05, lerp(ys[0], ys[1], (z + d + 0.1) / (2 * d + 0.25)) - 0.03, z, 0)); };
CASAS.forEach(casa);
/* ---------- alvos pintados no chão ---------- */
/** alvo: anéis de `lados` lados e um losango branco no meio, como os dois da imagem */
const alvo = (zona, x, y, z, R, lados, g = 0) => {
  const pol = (r) => shape(Array.from({ length: lados }, (_, i) => { const a = ((i + 0.5) / lados) * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; })), los = (r) => shape([[r, 0], [0, r], [-r, 0], [0, -r]]), lv = (q, h) => q.rotate(-90, 0, 0).rotate(0, g, 0).move(x, y + h, z);
  poe(zona, TVM, lv(fillShape(pol(R).subtract(pol(R * 0.74)).union(pol(R * 0.64).subtract(pol(R * 0.52)))), 0)); poe(zona, PIN.preto, lv(fillShape(los(R * 0.4).subtract(los(R * 0.27))), 0.001)); poe(zona, TBR, lv(fillShape(los(R * 0.25)), 0.001)); };

/* ---------- prédio da bomba A: dois andares, térreo aberto para o quintal, terraço com o alvo ---------- */
const PA = { x: 1.4, z: -7.35, w: 8.4, d: 7, y: 16.6, H: 2.55, g: -43.5 };
{ const Z = 'Prédio A', { x, y, z, w: L, d: D, H } = PA, w = L / 2, d = D / 2, y2 = 2 * H, r = rng(77), F = REB.creme, BAR = reboco('#a5614a', 'Reboco de barro', 0.55);
  emCasa(x, y, z, PA.g, () => {
    const C = [[-w, d], [w, d], [w, -d], [-w, -d]], J = (u, l = 0.95, h = 0.95, b = 1.05) => ({ u, y: b, w: l, h, livre: true }), Pt = (u, l = 1.2, h = 2.15) => ({ u, y: 0, w: l, h, passa: true });
    const V = [[[Pt(0.95, 1.35), Pt(4.1, 3.2), J(7.15, 1.5, 1.1, 0.95)], [Pt(1.5, 1.5), J(4.6, 0.8, 0.7, 1.3)], [J(2.2, 0.9, 0.7, 1.3), Pt(L - 1.5, 1)], [Pt(1.4, 1.2), J(5)]], [[J(0.95), J(2.75), J(5.1), J(7.1)], [J(1.6), J(3.9), J(5.9)], [Pt(1.6, 1.0), J(5.4)], [J(1.8), J(5)]]];
    for (const k of [0, 1]) C.forEach((p, e) => { const q = C[(e + 1) % 4], W = parede(Z, p, q, H - 0.18, { fora: F, dentro: CHA, vao: CONC }, { t: 0.18, y: k * H, vaos: V[k][e], ini: e % 2 ? 0.18 : 0, fim: e % 2 ? 0.18 : 0 }); for (const v of V[k][e]) if (v.livre) { if (r.next() < 0.55) jan(Z, W, v, r); else { poe(Z, CONC, W.leva(de(v.u - v.w / 2 - 0.08, k * H + v.y - 0.07, -0.2, v.u + v.w / 2 + 0.08, k * H + v.y, 0.07, 0.01))); poe(Z, PIN.preto, [W.leva(de(v.u - v.w / 2, k * H + v.y, -0.13, v.u - v.w / 2 + 0.05, k * H + v.y + v.h, -0.06, 0)), W.leva(de(v.u + v.w / 2 - 0.05, k * H + v.y, -0.13, v.u + v.w / 2, k * H + v.y + v.h, -0.06, 0)), W.leva(de(v.u - 0.025, k * H + v.y, -0.12, v.u + 0.025, k * H + v.y + v.h, -0.07, 0))]); } } if (k) poe(Z, CONC, W.leva(de(0, k * H - 0.18, -0.02, W.L, k * H + 0.02, 0.045, 0.008))); });
    for (const u of [-w + 1.95, -w + 5.95]) poe(Z, REB.azul, cx(0.3, H - 0.18, 0.24, u, 0, d - 0.1, 0.01));
    poe(Z, PISO, plane(L - 0.3, D - 0.3).move(0, 0.012, 0));
    // lajes; a do primeiro andar tem o furo da escada de dentro
    laje(Z, { cima: PISO, baixo: CONC, lado: CONC }, -w - 0.04, -d - 0.04, w + 0.04, d + 0.04, H, 0.18, [[-3.7, 0.4, 0.5, 1.7]]); laje(Z, { cima: PISO, baixo: CONC, lado: CONC }, -w - 0.06, -d - 0.06, w + 0.06, d + 0.06, y2, 0.18);
    escada(Z, CONC, [0.5, 1.05], [-3.7, 1.05], 0, H, 1.2); guarda(Z, FERRO, [[-3.7, H, 1.75], [0.55, H, 1.75], [0.55, H, 0.35], [-2.8, H, 0.35]], { gap: 0.7 });
    parede(Z, [0.9, -d + 0.18], [0.9, d - 0.18], H - 0.18, { fora: REB.verde, vao: CONC }, { t: 0.14, vaos: [{ u: 3.4, y: 0, w: 1.2, h: 2.15 }] }); parede(Z, [w - 0.18, 0.2], [-w + 0.18, 0.2], H - 0.18, { fora: REB.azul, vao: CONC }, { t: 0.14, y: H, vaos: [{ u: 2.0, y: 0, w: 1.3, h: 2.15 }, { u: 6.4, y: 0, w: 1.2, h: 2.15 }] });
    // mureta do terraço, da cor de barro por fora, com a entrada da escada atrás, à direita
    [[C[0], C[1]], [C[1], C[2]], [C[2], C[3]], [C[3], C[0]]].forEach(([p, q], e) => { const T = e === 2 ? [[0, 0.35], [1.65, L]] : [[0, L]], W = parede(Z, p, q, 0.72, { fora: BAR, dentro: BAR, vao: CONC }, { t: 0.16, y: y2, ini: e % 2 ? 0.16 : 0, fim: e % 2 ? 0.16 : 0, vaos: e === 2 ? [{ u: 1.0, y: 0, w: 1.3, h: 0.72 }] : [] }); for (const [a, b] of T) poe(Z, CONC, W.leva(de(a, y2 + 0.72, -0.21, Math.min(b, W.L), y2 + 0.79, 0.05, 0.01))); });
    { const f = plane(L - 0.34, D - 0.34).move(0, y2 + 0.004, 0); poe(Z, demao('#a4574a', 'Piso vermelho gasto'), f); } alvo(Z, -0.3, y2 + 0.009, 0.1, 2.9, 8);
    // escada de fora, atrás: do quintal ao terraço
    escada(Z, CONC, [-w - 0.5, -d - 0.72], [w - 1.65, -d - 0.72], 0.02, y2, 1.1); { const f = de(w - 1.67, y2 - 0.18, -d - 1.27, w - 0.25, y2, -d - 0.1, 0.01); poe(Z, CONC, f); colide('concreto', f); poe(Z, CONC, cx(0.22, y2 - 0.18, 0.22, w - 0.4, 0, -d - 1.12, 0.01)); } guarda(Z, FERRO, [[-w - 0.5, 0.2, -d - 1.24], [w - 1.65, y2, -d - 1.24], [w - 0.28, y2, -d - 1.24], [w - 0.28, y2, -d - 0.12]], { gap: 1.2, rodape: false });
    // coisas do quintal e do terraço
    poe(Z, LON.laranja, pano(4, 5, (i, k) => [-1.55 + k * 0.36, 1.95 - i * 0.42, d + 0.12 + 0.05 * Math.sin(k * 1.7 + i)]).solidify(0.012)); poe(Z, VELHA, cx(2.6, 0.08, 0.08, -0.4, 2.0, d + 0.1, 0));
    for (const [a, b, c, e, h] of [[-2.9, -2.3, 1.2, 0.8, 0.75], [3.1, -1.6, 0.9, 1.3, 0.7]]) { const q = cx(c, h, e, a, y2, b, 0.02); poe(Z, TABUA, q); colide('madeira', q); }
    for (const [a, b, c, h] of [[-0.6, d + 1.3, 1.1, 0.5], [1.6, d + 1.1, 0.8, 0.45], [w + 1.0, 1.2, 0.7, 0.6]]) { const q = cx(c, h, 0.6, a, 0, b, 0.02).rotate(0, 0, 0); poe(Z, VELHA, q); colide('madeira', q); }
    const A = textShape('A', { font: 'display', size: 1.3, center: true }); poe(Z, TVM, fillShape(A).rotate(0, 90, 0).move(w + 0.006, 1.35, -2.2)); poe(Z, TVM, fillShape(A).rotate(0, -90, 0).move(-w - 0.006, H + 1.35, 0));
  });
}
/* ---------- canteiro de obra: paredes pela metade, colunas com ferro de espera, chão de terra ---------- */
emCasa(-14.8, 15.2, -2.6, -46, () => { const Z = 'Obra', r = rng(9), CZ = TER.y, m = (h, a, b, mt = CHA, vs = [], t = 0.17) => { const W = parede(Z, a, b, h, { fora: mt, dentro: mt === TIJ ? TIJ : CHA, vao: CONC }, { t, vaos: vs }); poe(Z, CONC, W.leva(de(0, h, -t - 0.02, W.L, h + 0.06, 0.02, 0.008))); return W; }; void CZ;
  { const f = extrudeShape(shape([[-8.6, -6.9], [6.2, -6.8], [7, -0.8], [8.6, 1.2], [9.1, 5.3], [4.8, 7.1], [-2.2, 7], [-8.7, 8.4]]), 0.16, { axis: 'y' }), b = f.bounds(); poe(Z, AREIAO, f.move(0, 0.03 - b.max[1], 0)); }
  poe(Z, PISO, [cx(4.4, 0.05, 3.2, -0.6, 0.02, 1.2, 0.02).rotate(0, 14, 0), cx(3, 0.05, 2.6, -5.4, 0.02, 2.4, 0.02)]); poe(Z, TIJ, cx(3.6, 0.045, 2.2, 1.6, 0.02, 5.2, 0.01));
  const coluna = (x, z, h, k = 0.28) => { const p = cx(k, h, k, x, -0.1, z, 0.01); poe(Z, CONC, p); colide('concreto', p); for (const [a, b] of [[-0.08, -0.08], [0.08, 0.08], [-0.08, 0.08], [0.08, -0.08]]) poe(Z, FERROST, tube([[x + a, h - 0.2, z + b], [x + a, h + 0.42, z + b], [x + a * r.range(1, 3), h + r.range(0.55, 0.8), z + b * r.range(1, 3)]], { radius: 0.008, segments: 4, steps: 3 })); };
  const viga = (a, b, y) => { const q = arch.beam([a[0], y, a[1]], [b[0], y, b[1]], [0.24, 0.22]); poe(Z, CONC, q); colide('concreto', q); };
  // frente: muro de tijolo com janela e a volta dele
  m(2.05, [-6.9, 7.0], [-0.5, 7.05], TIJ, [{ u: 4.7, y: 0.75, w: 0.7, h: 0.95 }]); m(2.15, [-0.5, 7.05], [-0.5, 5.1], TIJ); m(0.28, [-0.3, 7.0], [6.3, 6.95], CONC); m(0.3, [6.3, 6.95], [7.1, 0.9], CONC);
  // canto esquerdo: esqueleto de colunas e vigas, parede rebocada no fundo
  coluna(-8.4, 4.3, 2.6); coluna(-4.55, 4.7, 2.4); coluna(-7.0, 4.4, 2.2, 0.22); viga([-8.4, 4.3], [-4.55, 4.7], 2.45); m(2.1, [-8.85, 5.8], [-8.85, -1.2], CHA); m(1.7, [-8.3, 6.6], [-8.85, 5.8], CHA); viga([-8.4, 4.3], [-8.85, 1.5], 2.3);
  // sala cinza sem telhado, com a porta tapada de tijolo
  m(2.6, [-7.6, -0.3], [-3.3, 0.2], CHA, [{ u: 1.1, y: 0, w: 1.0, h: 2.1, passa: true }]); m(2.6, [-3.3, 0.2], [-2.3, -4.5], CHA, [{ u: 3.1, y: 0, w: 1.15, h: 2.1, passa: true }]); m(2.5, [-2.3, -4.5], [-6.2, -5.1], CHA); m(2.5, [-6.2, -5.1], [-7.6, -0.3], CHA); m(1.3, [-6.9, -2.7], [-4.9, -2.4], CHA); for (let i = 0; i < 22; i++) poe(Z, TIJ, cx(0.28, 0.17, 0.18, -2.75 + r.range(-0.5, 0.5), 0.02 + Math.floor(i / 8) * 0.17, -2.95 + r.range(-0.35, 0.35), 0).rotate(0, 0, 0));
  // colunas altas soltas e a do meio
  coluna(-0.35, 5.06, 3.7); coluna(-2.05, -0.15, 1.9, 0.22); coluna(3.85, 2.55, 3.3, 0.34); coluna(-3.4, -6.3, 2.9); coluna(-1.9, -7.0, 4.5, 0.32); coluna(4.3, -4.85, 3.7, 0.32); coluna(-1.8, -4.1, 1.7, 0.22);
  // quartinho de tijolo baixo e a sala de reboco à direita
  m(1.0, [-0.6, -2.7], [2.2, -2.5], TIJ, [{ u: 0.8, y: 0, w: 0.95, h: 1.0, passa: true }]); m(0.85, [-0.6, -5.0], [-0.6, -2.7], TIJ); m(2.7, [2.2, -2.5], [3.35, -2.3], CHA); m(2.7, [3.35, -2.3], [3.65, -5.3], CHA, [{ u: 1.7, y: 0, w: 1.0, h: 2.1, passa: true }]); m(2.4, [3.65, -5.3], [0.7, -5.4], CHA); m(1.4, [2.2, -5.35], [2.2, -2.5], TIJ, [{ u: 1.5, y: 0, w: 0.95, h: 1.4, passa: true }]);
  // divisa do fundo, muro baixo e portão para a rua do prédio
  m(2.0, [-2.3, -7.1], [-8.6, -8.3], CHA); m(2.1, [2.9, -6.4], [-2.2, -7.1], REB.cru); m(0.95, [4.9, -7.0], [2.9, -6.4], CHA); m(0.7, [-8.85, -1.2], [-8.7, -8.2], CHA);
  // muro com faixa verde-amarela na esquina e a volta dele
  { const W = m(2.3, [8.25, -1.4], [8.85, -3.9], REB.azul, [], 0.2); poe(Z, demao('#8a8a2c', 'Faixa verde-amarela'), W.leva(de(0.35, 0.55, 0, W.L, 1.35, 0.008, 0))); const W2 = m(1.7, [8.85, -3.9], [9.2, -5.6], REB.azul, [], 0.2); poe(Z, demao('#8a8a2c', 'Faixa verde-amarela'), W2.leva(de(0, 0.55, 0, W2.L - 0.2, 1.35, 0.008, 0))); m(2.2, [6.7, -1.3], [8.25, -1.4], REB.cru, [], 0.2); m(0.6, [7.1, 0.9], [6.7, -1.3], CONC); }
  // tocos de parede e pilhas de tijolo perto da frente
  m(2.3, [2.4, 6.6], [3.5, 6.6], TIJ); m(2.4, [4.0, 6.6], [4.9, 6.6], TIJ); m(2.4, [4.9, 6.6], [4.9, 5.7], TIJ);
  const pilha = (x, z, a, b, c, g) => { const L = []; for (let i = 0; i < a; i++) for (let k = 0; k < b; k++) for (let j = 0; j < c; j++) if (j < c - 1 || r.next() < 0.6) L.push(cx(0.285, 0.18, 0.185, (i - (a - 1) / 2) * 0.3, j * 0.19, (k - (b - 1) / 2) * 0.2, 0).rotate(0, r.range(-2, 2), 0)); poe(Z, TIJ, join(L).rotate(0, g, 0).move(x, 0.02, z)); colide('concreto', cx(a * 0.3, c * 0.19 - 0.1, b * 0.2, 0, 0, 0, 0).rotate(0, g, 0).move(x, 0, z)); };
  pilha(1.2, 6.0, 4, 3, 5, 4); pilha(5.7, 4.2, 4, 4, 4, 60); pilha(-3.2, 3.0, 5, 3, 3, -12); pilha(0.6, -1.3, 3, 3, 4, 20);
  const monte = (x, z, R, h, mt) => { const q = lathe([[0.001, h], [R * 0.25, h * 0.86], [R * 0.6, h * 0.44], [R * 0.9, h * 0.08], [R * 1.04, -0.12]].reverse(), { segments: 26 }).displace((v) => fbm(v.x * 1.7 + x, v.y * 2, v.z * 1.7, 4) * R * 0.18).move(x, 0, z); poe(Z, mt, q); colide('saco', lathe([[0.001, h * 0.9], [R, 0]].reverse(), { segments: 8 }).move(x, 0, z)); };
  monte(4.9, 4.9, 1.0, 0.7, AREIAO); monte(-0.9, 2.6, 1.1, 0.5, AREIAO); monte(6.0, 0.6, 0.9, 0.55, brita); monte(-6.4, 1.2, 0.8, 0.4, brita);
  const cac = [[], []]; for (let i = 0; i < 150; i++) { const s = r.range(0.07, 0.24); cac[r.next() < 0.6 ? 0 : 1].push(cx(s, s * 0.5, s * 0.8, 0, 0, 0, 0).rotate(r.range(-20, 20), r.range(0, 180), r.range(-20, 20)).move(r.range(-8, 6), 0.03, r.range(-5.6, 6.4))); } poe(Z, TIJ, cac[0]); poe(Z, CONC, cac[1]);
  for (let i = 0; i < 9; i++) poe(Z, r.next() < 0.5 ? TABUA : VELHA, cx(r.range(1.2, 2.8), 0.035, 0.22, 0, 0, 0, 0).rotate(0, r.range(0, 180), 0).move(r.range(-5, 5), 0.05 + i * 0.012, r.range(-1.5, 4.5)));
  emCasa(1.6, 0, -0.2, 35, () => { poe(Z, PIN.laranja, lathe([[0.001, -0.42], [0.2, -0.42], [0.44, -0.12], [0.46, 0.1], [0.27, 0.48], [0.25, 0.48], [0.43, 0.1], [0.001, -0.36]], { segments: 22 }).rotate(0, 0, -38).move(0, 0.98, 0)); poe(Z, FERRO, [arch.beam([-0.5, 0.1, -0.35], [-0.2, 0.95, 0], [0.05, 0.05]), arch.beam([-0.5, 0.1, 0.35], [-0.2, 0.95, 0], [0.05, 0.05]), arch.beam([0.55, 0.05, 0], [0.1, 0.8, 0], [0.05, 0.05]), arch.beam([-0.5, 0.2, -0.4], [-0.5, 0.2, 0.4], [0.05, 0.05])]); poe(Z, borracha, [-0.42, 0.42].map((k) => torus(0.16, 0.05, { segments: 14, sides: 6 }).rotate(90, 0, 0).move(-0.5, 0.21, k))); colide('metal', cx(1, 1.5, 0.9, 0, 0, 0, 0)); });
});
// casinha de laje na calçada, encostada na esquina da obra, e o cano torto
emCasa(-8.75, 13, 5.5, -46, () => { const Z = 'Obra', q = cx(2.3, 1.35, 2.3, 0, -0.1, 0, 0.02), t = cx(2.6, 0.14, 2.6, 0, 1.25, 0, 0.02); poe(Z, CHA, q); poe(Z, CONC, t); colide('concreto', q); colide('concreto', t); poe(Z, PIN.cinza, cx(0.8, 1.0, 0.04, -0.3, 0.05, 1.16, 0.005)); });
poe('Obra', ZI, tube([[-12.9, 15.4, 5.4], [-12.8, 14.2, 5.9], [-12.4, 13.7, 7.2], [-11.7, 13.1, 9]], { radius: 0.06, segments: 9, steps: 5 }));
/* ---------- feira: barracas, contêiner, vans e bomba B ---------- */
{ const Z = 'Feira', y = 13, r = rng(31);
  alvo(Z, -1.4, 13.006, 10.7, 4.1, 4, 45);
  const caixa = (x, z, g, w, h, d, m, t = 'madeira', ripa = VELHA) => { const q = cx(w, h, d, 0, 0, 0, 0.015).rotate(0, g, 0).move(x, y, z); poe(Z, m, q); colide(t, q); if (ripa) for (const s of [-1, 1]) poe(Z, ripa, [cx(w + 0.02, 0.09, 0.02, 0, 0.05, s * d / 2, 0), cx(w + 0.02, 0.09, 0.02, 0, h - 0.14, s * d / 2, 0), cx(0.02, 0.09, d + 0.02, s * w / 2, h - 0.14, 0, 0), cx(0.09, h - 0.1, 0.03, s * (w / 2 - 0.05), 0.05, d / 2, 0), cx(0.09, h - 0.1, 0.03, s * (w / 2 - 0.05), 0.05, -d / 2, 0)].map((k) => k.rotate(0, g, 0).move(x, y, z))); };
  // contêiner azul
  emCasa(-6.3, y, 10.2, -48, () => { const w = 3.4, d = 1.5, h = 1.55, on = (L, H, z, giro) => pano(2, Math.round(L / 0.055) + 1, (i, k) => { const u = (k * 0.055) / 0.22, t = ((u % 1) + 1) % 1; return [-L / 2 + Math.min(L, k * 0.055), 0.1 + i * (H - 0.2), z + (t < 0.3 ? 0 : t < 0.5 ? (t - 0.3) * 0.15 : t < 0.8 ? 0.03 : (1 - t) * 0.15)]; }).rotate(0, giro, 0); emGiro(90, () => { poe(Z, AZULC, [on(w - 0.16, h, d / 2 - 0.05, 0), on(w - 0.16, h, d / 2 - 0.05, 180), on(d - 0.16, h, w / 2 - 0.05, 90), on(d - 0.16, h, w / 2 - 0.05, -90)]); poe(Z, AZULC, [cx(w - 0.06, 0.05, d - 0.06, 0, h - 0.06, 0, 0), ...[-1, 1].flatMap((a) => [cx(w, 0.12, 0.09, 0, 0, a * (d / 2 - 0.045), 0.01), cx(w, 0.12, 0.09, 0, h - 0.12, a * (d / 2 - 0.045), 0.01), cx(0.09, 0.12, d, a * (w / 2 - 0.045), 0, 0, 0.01), cx(0.09, 0.12, d, a * (w / 2 - 0.045), h - 0.12, 0, 0.01), ...[-1, 1].map((b) => cx(0.1, h, 0.1, a * (w / 2 - 0.05), 0, b * (d / 2 - 0.05), 0.012))])]); colide('metal', cx(w, h, d, 0, 0, 0, 0)); }); });
  // caixote grande de papelão e madeira, pilha de paletes e tábuas amarelas
  caixa(-7.75, 14.35, -41, 2.9, 1.45, 1.05, TABUA, 'madeira', VELHA); poe(Z, PAPEL, cx(2.8, 0.05, 0.95, 0, 1.45, 0, 0.01).rotate(0, -41, 0).move(-7.75, y, 14.35));
  emCasa(-6.0, y, 16.95, -14, () => { for (let i = 0; i < 4; i++) for (const k of [-0.55, 0, 0.55]) poe(Z, i % 2 ? TABUA : VELHA, cx(1.9, 0.09, 0.32, 0, i * 0.12, k, 0.006)); poe(Z, TAM, [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6].map((k) => cx(2.2, 0.14, 0.2, 0.05, 0.48, k, 0.01))); colide('madeira', cx(2.1, 0.62, 1.45, 0, 0, 0, 0)); }); emCasa(-8.9, y, 15.6, -33, () => { for (let i = 0; i < 6; i++) poe(Z, i % 2 ? TABUA : VELHA, cx(2.7, 0.05, 0.18, r.range(-0.2, 0.2), 0.02 + i * 0.052, r.range(-0.12, 0.12), 0.004).rotate(0, r.range(-5, 5), 0)); });
  // banca escura fechada, caixa de concreto e tendas
  emCasa(-3.55, y, 15.0, -40, () => { const w = 2.7, d = 1.5; poe(Z, VELHA, [cx(w, 1.45, d, 0, 0, 0, 0.015)]); poe(Z, CONC, cx(w + 0.4, 0.1, d + 0.4, 0, 1.5, 0, 0.02)); for (const k of [-1, 0, 1]) poe(Z, PIN.preto, cx(0.7, 0.75, 0.03, k * 0.86, 0.55, d / 2, 0)); colide('madeira', cx(w, 1.6, d, 0, 0, 0, 0)); });
  emCasa(-3.25, y, 5.0, -45, () => { const q = cx(1.35, 0.95, 1.15, 0, 0, 0, 0.03); poe(Z, CONC, q); poe(Z, TABUA, cx(1.0, 0.22, 0.8, 0.08, 0.95, 0, 0.02)); poe(Z, PIN.cinza, cx(0.45, 0.3, 0.4, 0.2, 1.17, 0, 0.02)); colide('concreto', cx(1.35, 1.2, 1.15, 0, 0, 0, 0)); });
  const FC = {}, FRUTA = (c) => (FC[c] ??= mat({ color: c, rough: 0.45 }).name('Fruta ' + c).glsl('vec2 q=P.xy; float n=fbm(vec3(q*30.0,1.0),4); s.color*=0.85+0.4*n; s.rough=0.45;').tile(0.5).res(0.3)), COR = [['#c8451c', 0.045], ['#d99a1c', 0.05], ['#5b8c2a', 0.055], ['#a81e1a', 0.04]];
  const bancada = (w, x, z, g) => emCasa(x, 0, z, g, () => { poe(Z, VELHA, [cx(w, 0.05, 0.85, 0, 0.82, 0, 0.006), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => cx(0.07, 0.82, 0.07, a * (w / 2 - 0.1), 0, b * 0.36, 0)))]); colide('madeira', cx(w, 0.87, 0.85, 0, 0, 0, 0)); const k = Math.floor((w - 0.1) / 0.52); for (let i = 0; i < k; i++) { const px = -w / 2 + 0.31 + i * 0.52, [c, R] = r.pick(COR), B = []; poe(Z, TABUA, [de(px - 0.23, 0.87, -0.34, px + 0.23, 1.0, -0.32, 0), de(px - 0.23, 0.87, 0.32, px + 0.23, 1.0, 0.34, 0), de(px - 0.23, 0.87, -0.34, px - 0.21, 1.0, 0.34, 0), de(px + 0.21, 0.87, -0.34, px + 0.23, 1.0, 0.34, 0)]); for (let q = 0; q < 30; q++) B.push(icosphere(R, 1).move(px + r.range(-0.17, 0.17), 0.95 + r.range(0, 0.07), r.range(-0.28, 0.28))); poe(Z, FRUTA(c), B); } });
  // tenda de duas águas, de lona crua
  emCasa(0.55, y, 5.75, -46, () => { const w = 3.0, d = 2.1; for (const a of [-1, 1]) for (const b of [-1, 1]) poe(Z, VELHA, cano(0.05, 1.75, a * (w / 2 - 0.05), 0, b * (d / 2 - 0.05), { segments: 6 })); poe(Z, LON.palha, pano(7, 9, (i, k) => { const t = i / 6 - 0.5; return [(k / 8 - 0.5) * (w + 0.3), 2.42 - Math.abs(t) * 1.25 - 0.05 * Math.sin((k / 8) * Math.PI) * (1 - Math.abs(t)), t * (d + 0.45)]; }).solidify(0.012)); for (const s of [-1, 1]) poe(Z, LON.palha, pano(3, 7, (i, k) => [(k / 6 - 0.5) * (w + 0.2), 1.75 - i * 0.62, s * (d / 2 + 0.03) + 0.03 * Math.sin(k * 2 + i)]).solidify(0.01)); bancada(2.4, 0, 0, 0); colide('tecido', cx(w, 0.1, d, 0, 2.1, 0, 0)); });
  // tenda branca de arco, com a fruta na frente
  emCasa(3.0, y, 8.55, -46, () => { const w = 3.7, d = 2.2, A = (t) => [1.62 + 0.62 * Math.sin(t * Math.PI), (t - 0.5) * (d + 0.3)]; for (const a of [-1, 0, 1]) { poe(Z, ZI, tube(Array.from({ length: 9 }, (_, i) => { const [q, z] = A(i / 8); return [a * (w / 2 - 0.04), q - 0.02, z]; }), { radius: 0.022, segments: 6, steps: 10 })); for (const b of [-1, 1]) poe(Z, ZI, cano(0.025, 1.65, a * (w / 2 - 0.04), 0, b * (d / 2 + 0.12), { segments: 6 })); } poe(Z, LON.branco, pano(13, 10, (i, k) => { const [q, z] = A(i / 12); return [(k / 9 - 0.5) * (w + 0.12), q + 0.012 * Math.cos((k / 9) * TAU * 2), z]; }).solidify(0.012)); for (const s of [-1, 1]) poe(Z, LON.branco, mesh([[s * (w / 2 + 0.05), 1.62, -(d + 0.3) / 2], ...Array.from({ length: 7 }, (_, i) => { const [q, z] = A((i + 1) / 8); return [s * (w / 2 + 0.05), q, z]; }), [s * (w / 2 + 0.05), 1.62, (d + 0.3) / 2]], [Array.from({ length: 9 }, (_, i) => i)]).solidify(0.01)); poe(Z, LON.palha, pano(3, 9, (i, k) => [(k / 8 - 0.5) * (w - 0.1), 1.6 - i * 0.5, -(d / 2 + 0.1) + 0.03 * Math.sin(k * 2 + i)]).solidify(0.01)); bancada(3.0, 0, 0.75, 0); bancada(1.6, 0.6, -0.4, 0); colide('tecido', cx(w, 0.1, d, 0, 2.0, 0, 0)); });
  // quiosque verde, cavalete de madeira com poste, banco verde e a floreira
  emCasa(11.7, y, 15.95, -44, () => { const w = 1.6, d = 1.05; poe(Z, PIN.verde, [cx(w, 0.95, d, 0, 0, 0, 0.02), cx(w, 0.1, d, 0, 1.55, 0, 0.01), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => cx(0.08, 0.7, 0.08, a * (w / 2 - 0.05), 0.9, b * (d / 2 - 0.05), 0)))]); poe(Z, LON.palha, cx(w + 0.35, 0.12, d + 0.4, 0, 1.65, 0, 0.03)); poe(Z, TAM, cx(w + 0.01, 0.16, d + 0.01, 0, 0.62, 0, 0.005)); colide('metal', cx(w, 1.75, d, 0, 0, 0, 0)); });
  emCasa(9.7, y, 18.55, 0, () => { poe(Z, VELHA, [cx(1.7, 0.08, 1.0, 0, 0.42, 0, 0.01), ...[-0.75, 0.75].flatMap((a) => [cx(0.09, 1.0, 0.09, a, 0, -0.4, 0.005), cx(0.09, 0.45, 0.09, a, 0, 0.4, 0.005)]), cx(1.7, 0.16, 0.05, 0, 0.82, -0.4, 0.005), arch.beam([-0.75, 0.45, 0.35], [0, 1.3, -0.3], [0.06, 0.06]), arch.beam([0.75, 0.45, 0.35], [0, 1.3, -0.3], [0.06, 0.06])]); poe(Z, FERROST, cano(0.06, 2.6, -0.55, 0, -0.45, { segments: 8 })); colide('madeira', cx(1.7, 0.9, 1.0, 0, 0, 0, 0)); });
  for (const [x, z, m] of [[12, 18.8, PIN.verde], [-1.4, 18.6, VELHA], [0.2, 18.7, VELHA]]) { const q = [cx(1.5, 0.06, 0.4, 0, 0.42, 0, 0.01), cx(0.08, 0.42, 0.36, -0.6, 0, 0, 0), cx(0.08, 0.42, 0.36, 0.6, 0, 0, 0), cx(1.5, 0.3, 0.04, 0, 0.5, -0.19, 0.01)].map((p) => p.move(x, y, z)); poe(Z, m, q); colide('madeira', cx(1.5, 0.48, 0.4, x, y, z, 0)); }
  emCasa(1.2, y, 14.2, -35, () => { const q = cx(1.0, 0.5, 0.8, 0, 0, 0, 0.03); poe(Z, CONC, q); poe(Z, AREIAO, cx(0.86, 0.03, 0.66, 0, 0.49, 0, 0)); colide('concreto', q); poe(Z, PIN.cinza, cx(0.7, 0.55, 0.6, 1.0, 0, 0.1, 0.03)); colide('metal', cx(0.7, 0.55, 0.6, 1.0, 0, 0.1, 0)); });
  for (const [x, z, g] of [[-0.5, 14.9, 0], [-0.1, 15.1, 0]]) poe(Z, borracha, [0, 0.17, 0.34].map((h) => torus(0.26, 0.085, { segments: 18, sides: 8 }).move(x, y + 0.085 + h, z)));
  // guarda-corpo de ferro na beira da praça
  { const P = [[-8.6, 16.9], [-6, 18.1], [-3, 18.9], [2, 19.3], [6.1, 19.4]].map(([a, b]) => [a, 13, b]); guarda(Z, FERROST, P, { h: 0.95, gap: 2.2, niveis: [0.5, 0.95], rodape: false }); guarda(Z, FERROST, [[8.1, 13, 19.4], [14.2, 13, 19.0], [16.9, 13, 16]], { h: 0.95, gap: 2.2, niveis: [0.5, 0.95], rodape: false }); }
}
/* ---------- correr de lojas de quina para a praça: parede cega, terraço de piso laranja, três toldos e barracões de zinco atrás ---------- */
emCasa(12.9, 13, 5.3, -47, () => { const Z = 'Lojas', r = rng(12), x0 = -7.4, x1 = 7.2, z0 = -2.5, z1 = 2.7, H = 2.5, X = [-3.0, 0.35, 3.75, x1], CORES = [REB.creme, REB.azul, REB.azul], NOMES = ['PADARIA', 'HORTIFRUTI', 'BAZAR'];
  const bl = (u) => ({ u, y: 0, w: 2.5, h: 2.05 }), W = parede(Z, [x0, z1], [x1, z1], H - 0.16, { fora: REB.creme, dentro: CHA, vao: CONC }, { t: 0.16, vaos: [0, 1, 2].map((i) => bl((X[i] + X[i + 1]) / 2 - x0)) });
  parede(Z, [x1, z1], [x1, z0], H - 0.16, { fora: REB.azul, dentro: CHA, vao: CONC }, { t: 0.16, ini: 0.16, fim: 0.16, vaos: [{ u: 3.6, y: 0, w: 0.95, h: 2.05, passa: true }] }); parede(Z, [x1, z0], [x0, z0], H - 0.16, { fora: CHA, dentro: CHA, vao: CONC }, { t: 0.16, vaos: [] }); parede(Z, [x0, z0], [x0, z1], H - 0.16, { fora: REB.creme, dentro: CHA, vao: CONC }, { t: 0.16, ini: 0.16, fim: 0.16 });
  for (const x of [-3.4, 0.35, 3.75]) parede(Z, [x, z1 - 0.16], [x, z0 + 0.16], H - 0.16, { fora: CHA, vao: CONC }, { t: 0.12, vaos: x > 0 ? [{ u: 3.4, y: 0, w: 1.0, h: 2.05, passa: true }] : [] });
  { const l = cx(x1 - x0 + 0.1, 0.16, z1 - z0 + 0.1, (x0 + x1) / 2, H - 0.16, (z0 + z1) / 2, 0.01); poe(Z, PISO, l); colide('concreto', l); poe(Z, PISO, plane(x1 - x0 - 0.3, z1 - z0 - 0.3).move((x0 + x1) / 2, 0.012, (z0 + z1) / 2)); }
  [0, 1, 2].forEach((i) => { const u = (X[i] + X[i + 1]) / 2 - x0; if (i === 1) { enrolar(Z, W, bl(u), 0, PIN.cinza, 0.8); poe(Z, VELHA, cx(1.6, 0.95, 0.5, u + x0 - 0.3, 0, z1 - 0.9, 0.01)); colide('madeira', cx(1.6, 0.95, 0.5, u + x0 - 0.3, 0, z1 - 0.9, 0)); } else enrolar(Z, W, bl(u), 0, [PIN.verde, null, PIN.azul][i], i ? 0.65 : 0); toldo(Z, W, LON[['amarelo', 'azul', 'azul'][i]], X[i] - x0 + 0.08, X[i + 1] - x0 - 0.08, 2.38, 1.7, 0.5); poe(Z, TBR, W.leva(fillShape(textShape(NOMES[i], { font: 'display', size: 0.26, center: true })).move(u, 2.52, 0.006))); poe(Z, CORES[i], W.leva(de(X[i] - x0 + 0.03, 0, 0, X[i] - x0 + 0.42, 2.05, 0.012, 0))); });
  // mercadoria na calçada
  for (let i = 0; i < 9; i++) { const x = lerp(-2.6, 6.8, i / 8) + r.range(-0.2, 0.2), h = r.range(0.25, 0.6); poe(Z, r.pick([TABUA, PIN.azul, PIN.vermelho, PIN.amarelo, PAPEL]), cx(0.5, h, 0.4, x, 0, z1 + r.range(0.35, 0.7), 0.02)); }
  // mureta do terraço: laranja de barro na ponta da direita, reboco no resto
  const BARRO = reboco('#b0662f', 'Reboco laranja', 0.5), M = (a, b, h, m, v = []) => { const q = parede(Z, a, b, h, { fora: m, dentro: m, vao: CONC }, { t: 0.14, y: H, vaos: v }); poe(Z, CONC, q.leva(de(0, H + h, -0.18, q.L, H + h + 0.06, 0.04, 0.008))); };
  M([x0, z1], [-0.4, z1], 0.75, REB.creme); M([-0.4, z1], [x1, z1], 0.42, TIJ); M([x1, z1], [x1, z0], 0.6, BARRO); M([x0, z0], [x0, z1], 0.75, REB.creme, [{ u: 1.3, y: 0, w: 1.0, h: 0.75, passa: true }]); M([-0.4, z1], [-0.4, 0.3], 0.75, REB.creme); M([-4.7, 0.5], [-4.7, z1], 0.75, BARRO); M([-0.4, 0.45], [-4.7, 0.5], 0.4, BARRO, [{ u: 2.1, y: 0, w: 1.0, h: 0.4, passa: true }]);
  { const f = plane(4.1, 2.0).move(-2.55, H + 0.006, 1.55); poe(Z, demao('#c06a2c', 'Piso laranja'), f); }
  // barracões de zinco atrás do terraço
  for (const [a, b, m, ht, prof] of [[-5.5, -3.35, 'g', 2.05, 0.4], [-3.4, 1.0, 'a', 2.3, 0.9], [1.5, 5.1, 'g', 2.15, 0.9]]) { const n = Math.round((b - a) / 1.05), Y = (z) => H + ht - (z - z0) * 0.07; for (let i = 0; i < n; i++) poe(Z, r.next() < 0.8 ? TIPO[m] : TELHA[1], ondulada(a - 0.1 + (i * (b - a + 0.2)) / n - 0.03, a - 0.1 + ((i + 1) * (b - a + 0.2)) / n + 0.04, z0 - 0.2, prof, Y(z0) + 0.05 + (i % 2) * 0.012, Y(prof) + 0.05 + (i % 2) * 0.012, r)); for (const x of [a + 0.08, b - 0.08]) for (const z of [z0 + 0.1, prof - 0.35]) { const p = cano(0.05, Y(z) - H, x, H, z, { segments: 6 }); poe(Z, VELHA, p); } const q = parede(Z, [b, z0 + 0.05], [a, z0 + 0.05], ht - 0.05, { fora: TIPO.e, dentro: TIPO.e, vao: VELHA }, { t: 0.05, y: H, som: 'metal' }); void q; parede(Z, [a, z0 + 0.05], [a, prof - 0.4], ht - 0.12, { fora: TIPO.g, dentro: TIPO.e, vao: VELHA }, { t: 0.05, y: H, som: 'metal' }); colide('metal', de(a - 0.1, H + ht - 0.1, z0 - 0.2, b + 0.1, H + ht, prof, 0)); for (let i = 0; i < 6; i++) poe(Z, r.pick([PIN.vermelho, PIN.azul, TABUA, VELHA, PIN.laranja, PAPEL]), cx(r.range(0.4, 0.8), r.range(0.4, 1.2), 0.5, lerp(a + 0.5, b - 0.5, i / 5), H, z0 + r.range(0.5, 1.0), 0.02)); }
  // lona estendida, mesas e a armação de ferro da ponta esquerda
  poe(Z, LON.branco, pano(5, 5, (i, k) => [1.9 + k * 0.4, H + 0.5 + 0.06 * Math.sin(i * 1.7 + k), 1.1 + i * 0.3]).solidify(0.01)); poe(Z, VELHA, [cx(1.5, 0.05, 1.1, 2.7, H + 0.42, 1.7, 0.01), ...[-0.6, 0.6].flatMap((a) => [-0.4, 0.4].map((b) => cx(0.06, 0.42, 0.06, 2.7 + a, H, 1.7 + b, 0)))]); colide('madeira', cx(1.5, 0.47, 1.1, 2.7, H, 1.7, 0));
  for (const [a, b] of [[-0.75, 2.2], [0.05, 1.7]]) poe(Z, PIN.azul, cx(0.45, 0.75, 0.45, a + 0.6, H, b - 0.6, 0.02));
  { const P = [[x0 - 0.35, 0, z1 + 0.35], [x0 - 0.35, 3.55, z1 + 0.35], [x0 - 0.35, 3.75, z0 + 0.4]]; poe(Z, FERRO, [arch.beam(P[0], P[1], [0.14, 0.14]), arch.beam(P[1], P[2], [0.12, 0.14]), arch.beam([x0 - 0.35, 2.5, z0 + 0.4], [x0 - 0.35, 3.75, z0 + 0.4], [0.12, 0.12])]); colide('metal', cx(0.16, 3.5, 0.16, P[0][0], 0, P[0][2], 0)); }
});
/* ---------- veículos ---------- */
const roda = (r, w) => lathe([[r * 0.62, -w / 2], [r * 0.92, -w / 2], [r, -w * 0.36], [r, w * 0.36], [r * 0.92, w / 2], [r * 0.62, w / 2], [r * 0.55, w * 0.3], [r * 0.55, -w * 0.3], [r * 0.62, -w / 2]], { segments: 22 }).rotate(0, 0, 90), calota = (r, w) => lathe([[0.001, w * 0.34], [r * 0.2, w * 0.36], [r * 0.5, w * 0.26], [r * 0.58, w * 0.4]], { segments: 18 }).rotate(0, 0, -90);
/** carro montado pela silhueta de lado (frente em +x): corpo, faixa de vidros, teto e caixas de roda recortadas */
const CARRO = {
  hatch: { L: 3.85, w: 1.66, R: 0.3, ex: [-1.15, 1.25], corpo: [[-1.9, 0.34], [-1.92, 0.62], [-1.86, 0.92], [1.0, 0.95], [1.72, 0.84], [1.9, 0.68], [1.92, 0.36], [1.7, 0.22], [-1.75, 0.22]], vid: [[-1.8, 0.9], [-1.42, 1.38], [0.05, 1.42], [0.98, 0.93]], teto: [[-1.52, 1.34], [-1.3, 1.44], [-0.2, 1.47], [0.12, 1.4]] },
  sedan: { L: 4.3, w: 1.7, R: 0.31, ex: [-1.3, 1.36], corpo: [[-2.1, 0.34], [-2.14, 0.66], [-2.06, 0.94], [1.02, 0.94], [1.86, 0.83], [2.1, 0.66], [2.12, 0.36], [1.9, 0.22], [-1.9, 0.22]], vid: [[-1.62, 0.92], [-1.0, 1.37], [0.12, 1.4], [1.0, 0.92]], teto: [[-1.1, 1.33], [-0.86, 1.42], [-0.1, 1.45], [0.2, 1.38]] },
  van: { L: 4.7, w: 1.84, R: 0.34, ex: [-1.45, 1.5], corpo: [[-2.32, 0.4], [-2.35, 1.2], [1.42, 1.2], [2.2, 0.98], [2.34, 0.7], [2.34, 0.4], [2.1, 0.28], [-2.2, 0.28]], vid: [[-2.3, 1.18], [-2.24, 1.86], [0.95, 1.9], [1.62, 1.12]], teto: [[-2.26, 1.78], [-2.18, 2.02], [0.6, 2.05], [1.04, 1.86]], cega: true },
};
const carro = (nome, tipo, cor, lugares) => { const K = CARRO[tipo], w = K.w / 2, S = new Map(), p = (m, q) => { const k = m.spec.name; if (!S.has(k)) S.set(k, { m, L: [] }); S.get(k).L.push(join([q].flat()).regroup(() => '')); };
  const ap = (y) => 1 - 0.2 * smoothstep(0.85, K.vid[1][1] + 0.1, y) * (tipo === 'van' ? 0.45 : 1), afina = (v) => { const u = Math.abs(v.x) / (K.L / 2); return [v.x, v.y, v.z * ap(v.y) * (1 - 0.13 * Math.max(0, u - 0.6) / 0.4) * (1 - 0.05 * smoothstep(0.55, 0.22, v.y))]; };
  let s = shape(K.corpo).round(0.05); for (const e of K.ex) s = s.subtract(circle(K.R + 0.055, 28).move(e, K.R)); p(cor, extrudeShape(s, K.w, { bevel: 0.05, bevelSegments: 2 }).warp(afina)); p(PRETO, cx(K.L - 0.5, 0.3, K.w - 0.3, 0, 0.24, 0, 0));
  p(VIDRO, extrudeShape(shape(K.vid), K.w - 0.03).warp(afina)); p(cor, extrudeShape(shape([...K.teto, [K.teto[3][0] - 0.02, K.teto[3][1] - 0.05], [K.teto[0][0] + 0.03, K.teto[0][1] - 0.04]]), K.w - 0.02, { bevel: 0.015, bevelSegments: 1 }).warp(afina));
  const [a, b, c, d] = K.vid, col = (x0, y0, x1, y1, e) => { for (const k of [-1, 1]) p(cor, mesh([[x0 - e, y0, 0], [x0 + e, y0, 0], [x1 + e, y1, 0], [x1 - e, y1, 0]].map(([x, y]) => afina({ x, y, z: k * (w - 0.005) })), [k > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]]).solidify(0.012)); };
  col(a[0] + 0.05, a[1], b[0] + 0.05, b[1], 0.09); col(d[0] - 0.05, d[1], c[0] - 0.03, c[1], 0.045); col(-0.28, a[1], -0.3, b[1] + 0.03, 0.045); if (K.cega) for (const k of [-1, 1]) p(cor, mesh([[-2.28, 1.1, 0], [-0.3, 1.1, 0], [-0.3, 1.88, 0], [-2.22, 1.86, 0]].map(([x, y]) => afina({ x, y, z: k * w })), [k > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]]).solidify(0.014));
  for (const e of K.ex) for (const k of [-1, 1]) { p(borracha, roda(K.R, 0.19).rotate(0, 90, 0).move(e, K.R, k * (w - 0.12))); p(PIN.cinza, calota(K.R, 0.19).rotate(0, k > 0 ? -90 : 90, 0).move(e, K.R, k * (w - 0.12))); }
  const f = K.L / 2, yf = K.corpo[5][1] - 0.04; for (const k of [-1, 1]) { p(TBR, box(0.1, 0.13, 0.32, { round: 0.03, roundSeg: 1 }).move(f - 0.17, yf, k * (w - 0.3))); p(PIN.vermelho, box(0.06, tipo === 'van' ? 0.4 : 0.16, 0.2, { round: 0.02, roundSeg: 1 }).move(-f + 0.05, tipo === 'van' ? 0.95 : 0.74, k * (w - 0.23))); p(cor, box(0.13, 0.11, 0.18, { round: 0.03, roundSeg: 1 }).move(d[0] - 0.22, d[1] + 0.1, k * (w + 0.06))); }
  p(PRETO, [box(0.05, 0.12, K.w * 0.5, { round: 0.01, roundSeg: 1 }).move(f - 0.075, 0.42, 0), cx(0.04, 0.13, 0.42, -f + 0.035, 0.46, 0, 0)]);
  const G = group(nome, { instances: lugares.map(([x, y, z, g]) => { const t = (g * Math.PI) / 180; return { p: [x, y, z], n: [0, 1, 0], t: [Math.cos(t), 0, -Math.sin(t)], face: -1, i: 0, r: 0.5 }; }) });
  for (const [k, { m, L }] of S) add(nome + ' · ' + k, join(L), m, { parent: G }); for (const [x, y, z, g] of lugares) { colide('metal', cx(K.L - 0.1, 0.95, K.w, 0, 0, 0, 0).rotate(0, g, 0).move(x, y, z)); colide('metal', cx(b[0] ? c[0] - b[0] + 0.5 : 2, K.teto[2][1] - 0.9, K.w * 0.84, (b[0] + c[0]) / 2, 0.9, 0, 0).rotate(0, g, 0).move(x, y, z)); } };
carro('Hatch branco', 'hatch', LATA.branco, [[-27.2, 0, 45.6, 58]]); carro('Hatch vermelho', 'hatch', LATA.vermelho, [[-37.6, 0, 42.4, 46]]); carro('Sedã prata', 'sedan', LATA.prata, [[-17.4, 0, 48.9, 74], [-26.3, 0, 61.2, 62]]);
carro('Van branca', 'van', LATA.branco, [[7.35, 13, 12.6, -45], [5.6, 13, 17.4, -4], [-33.8, 0, 57.2, 50]]);
/* ---------- caixa d'água ---------- */
const LUZC = luz('#fff2d6', 3).name('Refletor');
{ const Z = 'Caixa d’água', x = 7.6, z = -18.6, y = 23.5, h = 6.8, G = [], a0 = 12 * Math.PI / 180, v = (a, b, s) => G.push(arch.beam(a, b, [s, s], { edge: 0.006 })), R = (t) => lerp(2.15, 1.62, t), P = (e, t) => { const a = a0 + (e * Math.PI) / 2; return [x + Math.cos(a) * R(t), y + h * t, z + Math.sin(a) * R(t)]; };
  for (let e = 0; e < 4; e++) { const a = P(e, 0); v(a, P(e, 1), 0.24); const s = cx(0.75, 0.35, 0.75, a[0], y - 0.1, a[2], 0.02); poe(Z, CONC, s); colide('concreto', s); const c = P(e, 0.25); colide('metal', cx(0.26, h, 0.26, c[0], y, c[2], 0)); for (const [t0, t1] of [[0, 0.3], [0.3, 0.64], [0.64, 1]]) { v(P(e, t1), P((e + 1) % 4, t1), 0.13); v(P(e, t0), P((e + 1) % 4, t1), 0.07); v(P((e + 1) % 4, t0), P(e, t1), 0.07); } }
  poe(Z, ZINCO, G); poe(Z, FERRO, cylinder(2.2, 0.12, { segments: 36 }).move(x, y + h + 0.06, z)); colide('metal', cylinder(2.2, 0.2, { segments: 12 }).move(x, y + h, z)); poe(Z, TELHA[0], lathe([[0.001, 0], [1.7, 0], [1.74, 0.04], [1.74, 3.35], [1.82, 3.37], [1.82, 3.46], [1.0, 3.86], [0.24, 4.1], [0.001, 4.14]], { segments: 44 }).move(x, y + h + 0.12, z)); poe(Z, CONC, lathe([[0.001, 0.0], [0.24, 0.0], [0.24, 0.1], [0.001, 0.14]], { segments: 12 }).move(x, y + h + 4.24, z)); for (const t of [0.85, 1.7, 2.55]) poe(Z, ZI, torus(1.755, 0.026, { segments: 44, sides: 6 }).move(x, y + h + 0.12 + t, z)); colide('metal', cylinder(1.75, 4, { segments: 12 }).move(x, y + h + 2.1, z));
  guarda(Z, FERROST, Array.from({ length: 17 }, (_, i) => [x + 2.14 * Math.cos(i * TAU / 16), y + h + 0.12, z + 2.14 * Math.sin(i * TAU / 16)]), { h: 0.8, gap: 1.6, rodape: false });
  const E = []; for (const s of [-0.22, 0.22]) E.push(tube([[x + s, y, z + 2.2], [x + s, y + h + 1.2, z + 2.2]], { radius: 0.022, segments: 6, steps: 1 })); for (let i = 0; i < 26; i++) E.push(tube([[x - 0.22, y + 0.3 + i * 0.28, z + 2.2], [x + 0.22, y + 0.3 + i * 0.28, z + 2.2]], { radius: 0.013, segments: 5, steps: 1 })); poe(Z, FERROST, E); poe(Z, ZI, tube([[x, y - 0.3, z], [x, y + h, z]], { radius: 0.13, segments: 12, steps: 1 }));
  // casa de bombas de oito lados, de tijolo, com a porta escura
  emCasa(12.9, 23.5, -17.9, 0, () => { const R8 = 1.42, C = Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 2 + ((i - 0.5) * TAU) / 8; return [Math.cos(a) * -R8, Math.sin(a) * R8]; }); C.forEach((p, e) => { const q = C[(e + 1) % 8], W = parede(Z, p, q, 2.25, { fora: TIJ, dentro: CHA, vao: CONC }, { t: 0.15, vaos: e ? [] : [{ u: compr(p, q) / 2, y: 0, w: 0.8, h: 1.9 }] }); if (!e) { poe(Z, PIN.preto, W.leva(de(compr(p, q) / 2 - 0.4, 0.02, -0.12, compr(p, q) / 2 + 0.4, 1.9, -0.07, 0.005))); colide('metal', W.leva(de(0.1, 0, -0.14, compr(p, q) - 0.1, 1.9, -0.06, 0))); } }); const t = cylinder(R8 + 0.12, 0.16, { segments: 8 }).rotate(0, 22.5, 0).move(0, 2.33, 0); poe(Z, CONC, t); colide('concreto', t); poe(Z, CONC, cylinder(R8 + 0.12, 0.2, { segments: 8 }).rotate(0, 22.5, 0).subtract(cylinder(R8 - 0.05, 0.4, { segments: 8 }).rotate(0, 22.5, 0)).move(0, 2.5, 0)); });
  // cisterna baixa, redonda, com respiros escuros
  emCasa(11.4, 23.5, -23.7, 10, () => { const b = cylinder(1.75, 0.35, { segments: 24 }).move(0, 0.1, 0), c = cylinder(1.15, 0.95, { segments: 6 }).move(0, 0.72, 0), t = cylinder(1.35, 0.16, { segments: 6 }).move(0, 1.26, 0); poe(Z, CONC, [b, t]); poe(Z, CHA, c); colide('concreto', b); colide('concreto', cylinder(1.3, 1.3, { segments: 6 }).move(0, 0.65, 0)); for (let i = 0; i < 6; i++) { const a = ((i + 0.5) * TAU) / 6; poe(Z, PIN.preto, cx(0.8, 0.42, 0.03, 0, 0.58, 1.0, 0).rotate(0, (a * 180) / Math.PI, 0)); } });
}
/* ---------- portão do cume, toldo, caçamba azul e balaústres ---------- */
{ const Z = 'Cume', y = 23.5; for (const [x, z] of [[17.6, -10.1], [18.6, -10.6]]) { const p = cx(0.24, 3.4, 0.24, x, y - 0.2, z, 0.015); poe(Z, REB.branco, p); colide('concreto', p); } poe(Z, REB.branco, arch.beam([17.6, y + 3.1, -10.1], [18.6, y + 3.1, -10.6], [0.2, 0.2])); { const p = cx(0.85, 0.8, 0.6, 18.2, y, -10.2, 0.02); poe(Z, CONC, p); colide('concreto', p); }
  emCasa(18.2, y, -13.9, -54, () => { for (const a of [-1.05, 1.05]) for (const b of [-0.6, 0.6]) poe(Z, ZI, cano(0.03, 2.0 + (b < 0 ? 0.25 : 0), a, 0, b, { segments: 6 })); poe(Z, LON.azul, pano(5, 6, (i, k) => [(k / 5 - 0.5) * 2.4, 2.3 - i * 0.075 - 0.05 * Math.sin((k / 5) * Math.PI), (i / 4 - 0.5) * 1.5]).solidify(0.012)); });
  emCasa(20.2, y, -13.0, -54, () => { poe(Z, PIN.azul, [box(0.95, 0.95, 0.75, { round: 0.04, roundSeg: 1 }).move(0, 0.62, 0), box(1.02, 0.1, 0.84, { round: 0.03, roundSeg: 1 }).move(0, 1.13, 0)]); poe(Z, borracha, [-0.32, 0.32].map((k) => cylinder(0.09, 0.06, { segments: 10 }).rotate(0, 0, 90).move(k, 0.09, 0.3))); colide('metal', cx(0.98, 1.15, 0.8, 0, 0, 0, 0)); });
  guarda(Z, CONC, [[13.4, y, -11.9], [15.2, y, -10.6], [16.9, y, -9.5]], { h: 0.75, gap: 0.5, niveis: [0.75], rodape: false }); }
/* ---------- campo de futebol, arquibancada, vestiário, antena ---------- */
const CAMPO = { x: 27.9, z: -21.2, g: -55, L: 20.4, W: 13.4 };
emCasa(CAMPO.x, 23.5, CAMPO.z, CAMPO.g, () => { const Z = 'Campo', { L, W } = CAMPO, y = 0.02, X1 = L / 2, X0 = -X1, Z1 = W / 2, Z0 = -Z1, E = 0.1;
  poe(Z, GRAMA, plane(L, W).move(0, y, 0)); poe(Z, demao('#a4604a', 'Beira de barro'), [plane(L + 2.2, 0.9).move(0, y - 0.006, Z1 + 0.5), plane(L + 2.2, 1.1).move(0, y - 0.006, Z0 - 0.6), plane(0.9, W + 0.6).move(X0 - 0.5, y - 0.008, 0), plane(0.9, W + 0.6).move(X1 + 0.5, y - 0.008, 0)]); const deita = (s) => fillShape(s).rotate(-90, 0, 0).move(0, y + 0.008, 0), anel = (w, h) => rect(w, h).subtract(rect(w - 2 * E, h - 2 * E)), G = [anel(L - 0.5, W - 0.5), rect(E, W - 0.5), circle(1.75, 48).subtract(circle(1.75 - E, 48)), circle(0.11, 16)]; for (const s of [-1, 1]) { const q = rect(3.2, 7).move(s * (L / 2 - 1.85), 0); G.push(q.subtract(rect(3.2 - 2 * E, 7 - 2 * E).move(s * (L / 2 - 1.85), 0)), circle(0.1, 14).move(s * (L / 2 - 2.6), 0)); } poe(Z, TBR, G.map(deita));
  for (const s of [-1, 1]) { const x = s * (L / 2 - 0.3), b = 0.8, P = [[x, y, -1.35], [x, y + 1.75, -1.35], [x, y + 1.75, 1.35], [x, y, 1.35]]; for (let i = 0; i < 3; i++) poe(Z, PIN.branco, tube([P[i], P[i + 1]], { radius: 0.05, segments: 10, steps: 1, caps: 'round' })); poe(Z, REDE, [mesh([[x + s * b, y, -1.35], [x + s * b, y, 1.35], [x + s * 0.45, y + 1.7, 1.35], [x + s * 0.45, y + 1.7, -1.35]], [[0, 1, 2, 3]]), mesh([[x, y + 1.75, -1.35], [x, y + 1.75, 1.35], [x + s * 0.45, y + 1.7, 1.35], [x + s * 0.45, y + 1.7, -1.35]], [[0, 1, 2, 3]]), ...[-1.35, 1.35].map((k) => mesh([[x, y, k], [x + s * b, y, k], [x + s * 0.45, y + 1.7, k], [x, y + 1.75, k]], [[0, 1, 2, 3]]))]); for (const k of [-1.35, 1.35]) colide('metal', cx(0.1, 1.75, 0.1, x, y, k, 0)); }
  // cerca do campo, toda branca: mureta baixa, postes de ferro, travessas e a tela de quadradinhos. portas = [centro, largura] ao longo do lance
  const cerca = (a, b, h, portas = []) => { const L = compr(a, b), lv = naParede(a, b), V0 = portas.map(([c, w]) => [c - w / 2, c + w / 2]).sort((p, q) => p[0] - q[0]), T = []; let x = 0; for (const [p, q] of V0) { T.push([x, p]); x = q; } T.push([x, L]);
    const barra = (x0, y0, x1, y1, r = 0.022) => poe(Z, BRANCO, lv(tube([[x0, y0, 0], [x1, y1, 0]], { radius: r, segments: 7, steps: 1 }))), poste = (x, k = h) => { poe(Z, BRANCO, lv(cano(0.042, k + 0.06, x, 0, 0, { segments: 9 }))); poe(Z, BRANCO, lv(sphere(0.05, { seg: 3 }).move(x, k + 0.07, 0))); };
    const tela = (x0, x1, y0, y1) => { if (y1 - y0 > 0.05) poe(Z, TELA, lv(mesh([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], [[0, 1, 2, 3]]))); };
    for (const [p, q] of T) { const l = q - p; if (l < 0.05) continue; const n = Math.max(1, Math.round(l / 2.6)); const m = de(p, -0.12, -0.09, q, 0.2, 0.09, 0.012); poe(Z, REB.branco, lv(m)); colide('concreto', lv(m)); for (let i = 0; i <= n; i++) poste(p + (l * i) / n); for (const k of [0.27, h * 0.52, h]) barra(p, k, q, k); tela(p, q, 0.27, h); colide('grade', lv(de(p, 0.2, -0.03, q, h, 0.03, 0))); }
    for (const [p, q] of V0) { const H = 2.2; if (h > H + 0.2) { barra(p, H, q, H); barra(p, h, q, h); tela(p, q, H, h); colide('grade', lv(de(p, H, -0.03, q, h, 0.03, 0))); }
      // folha do portão aberta para fora, encostada na cerca
      const w = Math.min(1.4, q - p); emCasa(0, 0, 0, 0, () => { const k = 0.09, F = (x0, y0, x1, y1) => poe(Z, BRANCO, lv(tube([[x0, y0, k], [x1, y1, k]], { radius: 0.024, segments: 7, steps: 1 }))); F(p - w, 0.12, p, 0.12); F(p - w, H - 0.1, p, H - 0.1); F(p - w, 1.1, p, 1.1); F(p - w, 0.12, p - w, H - 0.1); F(p - 0.02, 0.12, p - 0.02, H - 0.1); poe(Z, TELA, lv(mesh([[p - w, 0.12, k], [p, 0.12, k], [p, H - 0.1, k], [p - w, H - 0.1, k]], [[0, 1, 2, 3]]))); }); } };
  const f = 0.75, f2 = 0.95; cerca([X0 - f2, Z1 + f], [X1 + f2, Z1 + f], 3, [[(L + 2 * f2) / 2, 2.2]]); cerca([X1 + f2, Z1 + f], [X1 + f2, Z0 + 0.9], 3, [[3.4, 1.6]]); cerca([X0 - f2, Z0 - f], [X0 - f2, Z1 + f], 3.6, [[W * 0.72, 2]]); cerca([X0 + 2.1, Z0 - f], [X0 - f2, Z0 - f], 3.6);
  // dois lances de arquibancada
  for (const [a, b] of [[X0 + 2.3, -0.4], [1.3, 5.3]]) for (let i = 0; i < 5; i++) { const q = de(a, 0, Z0 - 1.35 - i * 0.62, b, 0.38 + i * 0.36, Z0 - 1.35 - (i + 1) * 0.62 - 0.02, 0.02); poe(Z, CONC, q); colide('concreto', q); poe(Z, i % 2 ? REB.branco : CONC, cx(b - a - 0.1, 0.05, 0.3, (a + b) / 2, 0.38 + i * 0.36, Z0 - 1.62 - i * 0.62, 0.01)); } { const q = de(-0.35, 0, Z0 - 1.4, 1.25, 0.2, Z0 - 3.2, 0.02); poe(Z, PISO, q); colide('concreto', q); for (const x of [-0.4, 1.3, 5.3]) guarda(Z, FERROST, [[x, 0.4, Z0 - 1.5], [x, 1.8, Z0 - 4.3]], { h: 0.85, gap: 1.2, niveis: [0.85], rodape: false }); }
  // vestiário de tijolo atrás da arquibancada
  emCasa(-4.5, 0, Z0 - 6.05, 0, () => { const w = 3.25, d = 1.5, H = 2.9, C = [[-w, d], [w, d], [w, -d], [-w, -d]]; C.forEach((p, e) => { const T = compr(p, C[(e + 1) % 4]), V0 = e === 0 ? [{ u: 0.7, y: 1.2, w: 0.7, h: 1.1 }, { u: 2.6, y: 1.2, w: 1.5, h: 1.1 }, { u: 4.9, y: 1.2, w: 1.0, h: 1.1 }] : e === 1 ? [{ u: 1.5, y: 1.2, w: 0.7, h: 1.0 }] : e === 2 ? [{ u: 1.5, y: 0, w: 1.0, h: 2.1, passa: true }] : [], S = parede(Z, p, C[(e + 1) % 4], H, { fora: TIJ, dentro: CHA, vao: CONC }, { t: 0.16, vaos: V0, ini: e % 2 ? 0.16 : 0, fim: e % 2 ? 0.16 : 0 }); void T; for (const v of V0) if (v.y) poe(Z, PIN.preto, [S.leva(de(v.u - v.w / 2, v.y, -0.12, v.u + v.w / 2, v.y + 0.05, -0.06, 0)), S.leva(de(v.u - 0.03, v.y, -0.12, v.u + 0.03, v.y + v.h, -0.06, 0)), S.leva(de(v.u - v.w / 2, v.y + v.h - 0.05, -0.12, v.u + v.w / 2, v.y + v.h, -0.06, 0))]); }); const t = cx(2 * w + 0.7, 0.15, 2 * d + 0.7, 0, H, 0, 0.02); poe(Z, CONC, t); colide('concreto', t); });
  // casa dos rádios com a torre em cima
  emCasa(8.9, 0, Z0 - 4.8, 0, () => { const w = 2.5, d = 1.85, H = 2.3, C = [[-w, d], [w, d], [w, -d], [-w, -d]]; C.forEach((p, e) => { parede('Antena', p, C[(e + 1) % 4], H, { fora: REB.creme, dentro: CHA, vao: CONC }, { t: 0.15, ini: e % 2 ? 0.15 : 0, fim: e % 2 ? 0.15 : 0, vaos: e === 0 ? [{ u: 0.9, y: 0, w: 0.9, h: 2.0, passa: true }, { u: 2.4, y: 0.95, w: 0.8, h: 0.8 }, { u: 4.1, y: 0.9, w: 0.85, h: 0.9 }] : e === 1 ? [{ u: 1.9, y: 0.95, w: 0.8, h: 0.8 }] : [] }); }); const s = cx(2 * w + 0.5, 0.18, 2 * d + 0.5, 0, H, 0, 0.02); poe('Antena', CONC, s); colide('concreto', s); poe('Antena', PIN.cinza, cx(0.9, 0.8, 0.6, -1.5, H + 0.18, -0.8, 0.02));
    const y0 = H + 0.18, h = 8.2, G = [], x = 0.7, z = 0, P = (i, t) => { const a = (i * TAU) / 4 + 0.78, R = lerp(1.0, 0.34, t); return [x + Math.cos(a) * R, y0 + h * t, z + Math.sin(a) * R]; }; for (let i = 0; i < 4; i++) { G.push(arch.beam(P(i, 0), P(i, 1), [0.09, 0.09])); for (let k = 0; k < 8; k++) G.push(arch.beam(P(i, k / 8), P((i + 1) % 4, (k + 1) / 8), [0.04, 0.04]), arch.beam(P((i + 1) % 4, k / 8), P(i, (k + 1) / 8), [0.04, 0.04]), arch.beam(P(i, (k + 1) / 8), P((i + 1) % 4, (k + 1) / 8), [0.045, 0.045])); } poe('Antena', ZINCO, G); colide('metal', cx(1.1, h, 1.1, x, y0, z, 0));
    for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; poe('Antena', PIN.branco, box(0.28, 1.6, 0.14, { round: 0.03, roundSeg: 1 }).move(0, 0, 0.95).rotate(0, (a * 180) / Math.PI, 0).move(x, y0 + h - 0.7, z)); poe('Antena', FERRO, box(0.05, 0.05, 0.9).move(0, 0, 0.48).rotate(0, (a * 180) / Math.PI, 0).move(x, y0 + h - 0.5, z)); } for (const [t, g, R] of [[0.5, 200, 0.42], [0.62, 330, 0.34]]) poe('Antena', PIN.branco, lathe([[0.001, 0], [R, 0.02], [R, 0.2], [0.001, 0.27]], { segments: 24 }).rotate(90, g, 0).move(x + Math.sin((g * Math.PI) / 180) * 0.75, y0 + h * t, z + Math.cos((g * Math.PI) / 180) * 0.75)); poe('Antena', PIN.vermelho, sphere(0.09, { seg: 4 }).move(x, y0 + h + 0.1, z)); });
});
/* postes de luz do cume: cano escuro com cacho de refletores */
for (const [x, z, h, n, g] of [[14.1, -27.4, 5.8, 2, 40], [20.4, -16.2, 5.6, 0, 0], [21.2, -6.9, 6.6, 0, 0], [29.2, -7.9, 6.6, 4, 150], [30.2, -32.0, 6.4, 4, 330], [45.0, -16.2, 5.4, 1, 200]]) { const Z = 'Campo'; emCasa(x, 23.4, z, g, () => { poe(Z, FERROST, cano(0.085, h, 0, 0, 0, { r2: 0.06, segments: 9 })); colide('metal', cx(0.17, h, 0.17, 0, 0, 0, 0)); if (n === 1) poe(Z, ZI, tube([[0, h - 0.2, 0], [0, h + 0.3, 0.3], [0, h + 0.25, 0.75]], { radius: 0.04, segments: 7, steps: 5 })); if (n > 1) { poe(Z, FERRO, cx(1.3, 0.07, 0.07, 0, h - 0.05, 0, 0)); for (let i = 0; i < n; i++) { const u = lerp(-0.55, 0.55, n > 1 ? i / (n - 1) : 0.5), k = i % 2 ? 0.28 : 0; poe(Z, PIN.preto, box(0.34, 0.28, 0.13, { round: 0.02, roundSeg: 1 }).rotate(30, 0, 0).move(u, h + 0.1 + k, 0.1)); poe(Z, LUZC, box(0.28, 0.21, 0.02).rotate(30, 0, 0).move(u, h + 0.068 + k, 0.17)); } LAMPADAS.push([x, 23.4 + h, z, 'campo']); } }); }
/* ---------- mirante redondo na ponta do cume ---------- */
{ const x = 48.0, z = -16.9, R = 2.85, y = 23.5, q = cylinder(R, 2.6, { segments: 40, bevel: 0.03 }).move(x, y - 1.27, z), P = []; poe('Mirante', CHA, q); poe('Mirante', PISO, cylinder(R - 0.1, 0.03, { segments: 40 }).move(x, y + 0.03, z)); colide('concreto', q); for (let i = 0; i <= 26; i++) { const a = -2.5 + (i / 26) * 4.5; P.push([x + Math.cos(a) * (R - 0.12), z + Math.sin(a) * (R - 0.12), y + 0.85, y - 0.1]); } const m = fita(P, 0.22); poe('Mirante', CHA, m); colide('concreto', m); poe('Mirante', CONC, fita(P.map((q) => [q[0], q[1], y + 0.92, y + 0.84]), 0.32)); const b = cx(1.4, 0.44, 0.42, x - 0.3, y, z + 0.9, 0.02); poe('Mirante', CONC, b); colide('concreto', b); { const c = tube([[x + 1.2, y, z - 0.6], [x + 1.2, y + 1.15, z - 0.6]], { radius: 0.05, segments: 8, steps: 1 }); poe('Mirante', FERRO, c); poe('Mirante', PIN.azul, cylinder(0.13, 0.5, { segments: 12 }).rotate(78, 60, 0).move(x + 1.2, y + 1.25, z - 0.6)); } }
/* ---------- estacionamento, cobertura das ruas e o que se repete ---------- */
/** lugar numa rua: t de 0 a 1 ao longo dela, lado em metros a partir do meio; devolve [x, y, z, giro] com +x no sentido da subida */
const naRua = (v, t, lado = 0, g = 0) => { const P = v.p, i = clamp(Math.round(t * (P.length - 1)), 0, P.length - 2), a = P[i], b = P[i + 1], l = compr(a, b); return [a[0] - ((b[1] - a[1]) / l) * lado, a[2], a[1] + ((b[0] - a[0]) / l) * lado, (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + g]; };
{ const Z = 'Entrada', r = rng(17);
  // vagas pintadas na diagonal, no lugar das da imagem, e a faixa amarela da esquina
  const vaga = (x0, z0, x1, z1) => { const l = compr([x0, z0], [x1, z1]); poe(Z, TBR, fillShape(rect(l, 0.1)).rotate(-90, 0, 0).rotate(0, (-Math.atan2(z1 - z0, x1 - x0) * 180) / Math.PI, 0).move((x0 + x1) / 2, 0.006, (z0 + z1) / 2)); };
  for (let i = 0; i < 8; i++) { const x = -25.4 + i * 2.05, z = 44.4 + i * 0.62; vaga(x, z, x - 1.75, z + 4.9); } for (let i = 0; i < 8; i++) { const x = -31 + i * 2.5; vaga(x + 1.9, 55.2 + i * 0.35, x - 0.3, 60 + i * 0.62); }
  { const b = circle(2.35, 28).subtract(circle(0.75, 20)).intersect(shape([[0, 3], [-3, 3], [-3, -3], [1.2, -3], [0.2, 0]])), f = Array.from({ length: 8 }, (_, i) => rect(6, 0.13).rotate(24).move(0, -2.5 + i * 0.62)); poe(Z, TAM, [b.subtract(b.offset(-0.11)), ...f.map((q) => q.intersect(b))].map((q) => fillShape(q).rotate(-90, 0, 0).move(-29.9, 0.006, 42.7))); const c = cylinder(0.95, 0.16, { segments: 26 }).move(-29.4, 0.08, 42.5); poe(Z, CONC, c); colide('concreto', c); poe(Z, FERROST, tube([[-29.9, 0.1, 42.2], [-29.9, 1.5, 42.0], [-30.2, 1.75, 41.7], [-30.6, 1.75, 41.4]], { radius: 0.03, segments: 7, steps: 5 })); }
  // muro do pátio à esquerda, com a passagem da trilha, e o barracão de telha na frente
  mureta(Z, [[-46.4, 50.9], [-41.8, 54.9], [-37, 58.9], [-31.8, 62.3], [-26.6, 65.9], [-20.2, 69.4]], 0, 1.15, CHA); mureta(Z, [[1.5, 69], [1.5, 50.6], [2.3, 47.9]], 0, 0.9); mureta(Z, [[-20.2, 69.4], [-7.4, 69.4]], 0, 1.15, CHA);
  emCasa(-11.6, 0, 62.6, 0, () => { const w = 3.9, d = 3.4, H = 2.35, C = [[-w, d], [w, d], [w, -d], [-w, -d]]; C.forEach((p, e) => parede(Z, p, C[(e + 1) % 4], H, { fora: CHA, dentro: CHA, vao: CONC }, { t: 0.16, ini: e % 2 ? 0.16 : 0, fim: e % 2 ? 0.16 : 0, vaos: e === 2 ? [{ u: 2.2, y: 0, w: 2.6, h: 2.1, passa: true }] : e === 1 ? [{ u: 3.2, y: 0, w: 1.0, h: 2.1, passa: true }] : [] })); cobreZinco(Z, 2 * w, 2 * d, H - 0.3, r, { telhas: 'gczzcgz/zcgzzcz/czgczzc', h: 0.25 }); poe(Z, PIN.preto, cx(1.1, 0.7, 1.0, -w + 0.9, H + 0.25, -d + 1.0, 0.03)); poe(Z, PIN.cinza, cylinder(0.36, 0.06, { segments: 18 }).move(-w + 0.9, H + 0.99, -d + 1.0)); poe(Z, CHA, [de(-w - 0.2, H - 0.05, -d - 0.25, w + 0.2, H + 0.42, -d - 0.05, 0.01), de(-w - 0.25, H - 0.05, -d - 0.25, -w - 0.08, H + 0.42, d + 0.3, 0.01)]); });
  // caçambas: uma com entulho, uma coberta e uma menor
  const cacamba = (x, z, g, cor, cheia, lona) => emCasa(x, 0, z, g, () => { const P = poly([[-1.75, 0.95], [-1.15, 0], [1.15, 0], [1.75, 0.95], [1.75, 1.3], [-1.75, 1.3]]), c = extrudeShape(P, 1.7), v = extrudeShape(poly([[-1.68, 1.32], [-1.1, 0.06], [1.1, 0.06], [1.68, 1.32]]), 1.58); poe(Z, cor, c.subtract(v)); poe(Z, cor, [cx(3.6, 0.09, 0.09, 0, 1.24, 0.87, 0.01), cx(3.6, 0.09, 0.09, 0, 1.24, -0.87, 0.01), ...[-0.9, 0, 0.9].flatMap((x) => [cx(0.08, 1.2, 0.06, x, 0.05, 0.87, 0), cx(0.08, 1.2, 0.06, x, 0.05, -0.87, 0)])]); if (!cheia) { poe(Z, lona, pano(5, 9, (i, j) => [(j / 8 - 0.5) * 3.6, 1.36 + 0.1 * Math.cos((i / 4 - 0.5) * 3) - 0.02 * Math.sin(j * 2.1), (i / 4 - 0.5) * 1.86]).solidify(0.015)); } else poe(Z, CHA, pano(9, 13, (i, j) => { const x = (j / 12 - 0.5) * 3.1, z = (i / 8 - 0.5) * 1.56; return [x, 1.0 + fbm(x * 1.6, 2, z * 1.6, 4) * 0.55 - Math.abs(x) * 0.08, z]; })); if (cheia) for (let i = 0; i < 16; i++) poe(Z, r.next() < 0.6 ? TIJ : CONC, cx(0.28, 0.18, 0.18, 0, 0, 0, 0).rotate(r.range(0, 50), r.range(0, 180), r.range(0, 40)).move(r.range(-1.2, 1.2), r.range(0.95, 1.2), r.range(-0.6, 0.6))); colide('metal', cx(3.4, 1.3, 1.7, 0, 0, 0, 0)); });
  cacamba(-11.5, 49.6, 87, PIN.cinza, true, LON.palha); cacamba(-8.6, 49.4, 88, PIN.preto, false, LON.palha); cacamba(-8.8, 54.2, 4, PIN.cinza, false, LON.palha);
  const SACO_L = mat({ color: '#101113', rough: 0.35 }).name('Saco de lixo').glsl('vec2 q=P.xy; float n=ridge(vec3(q*7.0,1.0),4), m=fbm(vec3(q*3.0,2.0),4); s.color=vec3(0.012,0.012,0.014); s.height=n*0.012+m*0.01; s.rough=0.32+0.2*m;').tile(1);
  objeto('Saco de lixo', (p) => p(SACO_L, sphere(0.36, { seg: 6 }).warp((v) => { const k = v.y > 0 ? 1 - 0.75 * smoothstep(0.12, 0.36, v.y) : 1; return [v.x * k, v.y * (v.y > 0 ? 1.25 : 0.72) + 0.24, v.z * k]; }).displace((v) => fbm(v.x * 6, v.y * 5, v.z * 6, 3) * 0.05)), [[-5.8, 0, 46.9, 0], [-5.3, 0, 47.3, 70], [-6.1, 0, 47.6, 150], [-37.4, 0, 45.6, 20], [-37.9, 0, 46.2, 200], [4.9, 13, 3.4, 40], [5.4, 13, 3.9, 100], [18.4, 13, 11.2, 10], [18.1, 13, 11.8, 90], [-6.1, 6.5, 25.6, 0], [-5.5, 6.5, 25.5, 60], [32.6, 7.2, 25.6, 0], [-45.1, 4.6, 22, 30]].map(([x, y, z, g]) => [x, Math.max(y, chaoY(x, z)), z, g]));
  // barreiras, tambores e caixotes: cobertura na ladeira, nos becos e na base
  const jer = extrudeShape(poly([[-0.3, 0], [0.3, 0], [0.3, 0.09], [0.15, 0.3], [0.1, 0.86], [-0.1, 0.86], [-0.15, 0.3], [-0.3, 0.09]]), 2).rotate(0, 90, 0), S = VIAS.subida, L = VIAS.ruaAlta;
  objeto('Barreira de concreto', (p) => { p(CONC, jer); p(TAM, [cx(0.5, 0.18, 0.012, -0.6, 0.5, 0.135, 0), cx(0.5, 0.18, 0.012, 0.6, 0.5, 0.135, 0)].map((q) => q.rotate(-6, 0, 0))); }, [naRua(S, 0.12, -1.2, 90), naRua(S, 0.3, 1.3, 90), naRua(S, 0.52, -1.3, 90), naRua(S, 0.72, 1.2, 90), naRua(S, 0.9, -1, 90), naRua(L, 0.4, 0.8, 90), naRua(L, 0.78, -0.8, 90), [-3.2, 0, 57.2, 4], [-0.6, 0, 60.4, -10], [-36.6, 0, 50.8, 60]].map(([x, y, z, g]) => [x, y - 0.02, z, g]), [['concreto', cx(2, 0.86, 0.34, 0, 0, 0, 0)]]);
  const tamb = lathe([[0.001, 0.02], [0.28, 0.02], [0.29, 0], [0.295, 0.02], [0.285, 0.05], [0.285, 0.28], [0.298, 0.295], [0.285, 0.31], [0.285, 0.57], [0.298, 0.585], [0.285, 0.6], [0.285, 0.84], [0.295, 0.87], [0.285, 0.88], [0.275, 0.855], [0.001, 0.855]], { segments: 22 }), CT = [['metal', cylinder(0.29, 0.88, { segments: 8 }).move(0, 0.44, 0)]];
  objeto('Tambor azul', (p) => p(PIN.azul, tamb), [naRua(S, 0.3, -1.6), naRua(S, 0.315, -1.2), naRua(S, 0.72, -1.7), [8.4, 6.5, 27.8, 0], [-11.9, 13, 11.6, 0], [21.6, 23.5, -11.4, 0]].map(([x, y, z, g]) => [x, Math.max(y, 0) - 0.03, z, g]), CT); objeto('Tambor vermelho', (p) => p(PIN.vermelho, tamb), [naRua(S, 0.52, 1.6), [8.3, 6.5, 28.5, 0], [-2.6, 16.6, -9.6, 0], [15.8, 13, 16.6, 0]].map(([x, y, z, g]) => [x, y - 0.03, z, g]), CT);
  const cxm = (w, h, d) => (p) => { p(TABUA, cx(w, h, d, 0, 0, 0, 0.012)); const F = []; for (const s of [-1, 1]) { for (const y of [0.05, h - 0.14]) F.push(cx(w + 0.03, 0.09, 0.025, 0, y, (s * d) / 2, 0), cx(0.025, 0.09, d + 0.03, (s * w) / 2, y, 0, 0)); for (const u of [-1, 1]) F.push(cx(0.09, h - 0.06, 0.03, u * (w / 2 - 0.045), 0.03, (s * d) / 2, 0)); } p(VELHA, F); };
  objeto('Caixote grande', cxm(1.25, 1.2, 1.25), [naRua(S, 0.42, -1.4, 8), naRua(S, 0.62, 1.4, -12), naRua(S, 0.82, -1.5, 5), [-0.4, 0, 53.6, -20], [-2.9, 6.5, 28.1, 6], [6.2, 16.6, -4.6, 40], [16.4, 23.5, -14.8, 38], [43.6, 23.5, -18.6, -10], [40, 23.5, -14.4, 25], [9.6, 23.5, -25.6, 12]].map(([x, y, z, g]) => [x, y - 0.05, z, g]), [['madeira', cx(1.25, 1.2, 1.25, 0, 0, 0, 0)]]);
  objeto('Caixote pequeno', cxm(0.85, 0.8, 0.85), [naRua(S, 0.44, -0.6, 30), naRua(S, 0.62, 0.3, 20), [-3, 6.5, 29.1, 30], [16.2, 23.5, -13.6, 62], [44.6, 23.5, -18.4, 5], [-0.2, 0, 54.9, 15]].map(([x, y, z, g]) => [x, y - 0.04, z, g]), [['madeira', cx(0.85, 0.8, 0.85, 0, 0, 0, 0)]]);
  const moto = (cor) => (p) => { p(borracha, [-0.62, 0.64].map((x) => torus(0.245, 0.055, { segments: 20, sides: 8 }).rotate(90, 0, 0).move(x, 0.3, 0))); p(PIN.cinza, [-0.62, 0.64].flatMap((x) => [torus(0.2, 0.014, { segments: 18, sides: 5 }).rotate(90, 0, 0).move(x, 0.3, 0), cylinder(0.05, 0.14, { segments: 10 }).rotate(90, 0, 0).move(x, 0.3, 0), ...[0, 60, 120].map((g) => cx(0.4, 0.018, 0.012, 0, -0.009, 0, 0).rotate(0, 0, g).move(x, 0.3, 0))])); const T = (P, rr) => tube(P, { radius: rr, segments: 7, steps: 4, kind: 'linear' }); p(PIN.preto, [T([[-0.62, 0.3, 0.1], [-0.15, 0.42, 0.1], [0.12, 0.3, 0.09]], 0.018), T([[-0.62, 0.3, -0.1], [-0.15, 0.42, -0.1], [0.12, 0.3, -0.09]], 0.018), T([[-0.72, 0.74, 0], [-0.1, 0.72, 0], [0.4, 0.86, 0], [0.24, 0.32, 0]], 0.022), T([[-0.55, 0.36, 0.11], [-0.42, 0.72, 0.1]], 0.024), T([[-0.55, 0.36, -0.11], [-0.42, 0.72, -0.1]], 0.024), box(0.66, 0.09, 0.23, { round: 0.04, roundSeg: 2 }).move(-0.36, 0.8, 0), box(0.3, 0.26, 0.2, { round: 0.04, roundSeg: 1 }).move(0.06, 0.42, 0), T([[0.4, 1.0, 0.33], [0.36, 0.98, 0.1], [0.36, 0.98, -0.1], [0.4, 1.0, -0.33]], 0.014)]); p(PIN.cinza, [T([[0.64, 0.3, 0.075], [0.42, 0.94, 0.075]], 0.02), T([[0.64, 0.3, -0.075], [0.42, 0.94, -0.075]], 0.02), T([[0.16, 0.36, -0.13], [0.02, 0.2, -0.14], [-0.3, 0.24, -0.15], [-0.78, 0.36, -0.16]], 0.032), cylinder(0.075, 0.2, { segments: 12 }).move(0.1, 0.6, 0)]); p(cor, [box(0.44, 0.19, 0.25, { round: 0.08, roundSeg: 2 }).move(0.17, 0.83, 0), box(0.34, 0.16, 0.21, { round: 0.04, roundSeg: 1 }).rotate(0, 0, -14).move(-0.62, 0.72, 0), box(0.34, 0.03, 0.12, { round: 0.012, roundSeg: 1 }).rotate(0, 0, -8).move(0.66, 0.62, 0)]); p(PIN.vermelho, box(0.04, 0.07, 0.12, { round: 0.015, roundSeg: 1 }).move(-0.81, 0.74, 0)); p(TBR, cylinder(0.075, 0.06, { segments: 14 }).rotate(0, 0, 90).move(0.53, 0.9, 0)); };
  const CM = [['metal', cx(1.6, 0.9, 0.3, 0, 0, 0, 0)]]; objeto('Moto vermelha', moto(LATA.vermelho), [[2.6, 0, 42.6, 160], [-32.4, 11.75, 6, 28]], CM); objeto('Moto azul', moto(LATA.azul), [[-19.4, 0, 42.4, 172], [4.6, 13, 6.4, 120]], CM); objeto('Moto preta', moto(LATA.preto), [[-13.2, 0, 43.4, 186]], CM);
}

/* ---------- postes, luz da rua e fios ---------- */
const POSTE = [[-29.3, 42.4], [-37.5, 38], [-44.4, 32.2], [-16.6, 45.8], [-6.9, 48.4], [3.4, 42.4], [14.9, 38.6], [26.7, 41.9], [23.4, 34.8], [39.3, 23.8], [40.2, 8.8], [30.4, 14.2], [17.4, 16.9], [-10.4, 13.9], [-19.2, 11.6], [-26.2, 5.5], [-36.8, 9.6], [-43.4, 20.6], [-5.6, 0.2], [-6.6, -6.6], [-10.2, -11.6], [5.4, -20.6], [15.9, -12.9], [-6.6, 24.6], [11.6, 24.6]];
const LINHA = [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5], [5, 6], [6, 8], [6, 7], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 16], [16, 17], [17, 2], [13, 18], [18, 19], [19, 20], [20, 21], [21, 22], [4, 23], [23, 13], [5, 24], [24, 12]];
{ const Z = 'Postes', r = rng(41), topo = POSTE.map(([x, z]) => chaoY(x, z)), FIO = mat({ color: '#15171a', rough: 0.7 }).name('Fio').tile(1).res(0.1), fio = (a, b, s, R = 0.011) => tube(Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - s * 4 * t * (1 - t), lerp(a[2], b[2], t)]; }), { radius: R, segments: 3, steps: 9, caps: 'none' });
  const dir = POSTE.map((p, i) => { let a = 0, b = 0; for (const [u, v] of LINHA) if (u === i || v === i) { const o = POSTE[u === i ? v : u], g = Math.atan2(o[1] - p[1], o[0] - p[0]) * 2; a += Math.cos(g); b += Math.sin(g); } return Math.atan2(b, a) / 2; }), F = [];
  POSTE.forEach(([x, z], i) => { const y = topo[i], g = (-dir[i] * 180) / Math.PI; emCasa(x, y, z, g, () => { poe(Z, CONC, cano(0.17, 8.6, 0, -0.4, 0, { r2: 0.105, segments: 10 })); poe(Z, VELHA, [cx(0.1, 0.11, 2.0, 0.13, 7.55, 0, 0.006), cx(0.09, 0.1, 1.2, 0.13, 6.75, 0, 0.006)]); for (const u of [-0.85, -0.3, 0.3, 0.85]) poe(Z, PIN.branco, lathe([[0.001, 0], [0.03, 0], [0.045, 0.05], [0.025, 0.07], [0.04, 0.1], [0.02, 0.13], [0.001, 0.13]], { segments: 8 }).move(0.13, 7.66, u)); if (i % 4 === 1) { poe(Z, PIN.cinza, [cylinder(0.29, 0.85, { segments: 18, bevel: 0.03 }).move(-0.46, 6.2, 0), cx(0.3, 0.06, 0.3, -0.25, 5.9, 0, 0)]); for (const u of [-0.14, 0, 0.14]) poe(Z, PIN.branco, cano(0.03, 0.18, -0.46, 6.62, u, { segments: 7 })); } if (r.next() < 0.6) poe(Z, FIO, [torus(0.26, 0.022, { segments: 16, sides: 4 }).rotate(90, 0, 12).move(0.05, 6.1, 0.2), torus(0.22, 0.018, { segments: 16, sides: 4 }).rotate(90, 0, -9).move(0.02, 5.9, 0.21)]); poe(Z, PIN.cinza, [tube([[0, 6.95, 0], [0, 7.25, 0.7], [0, 7.28, 1.5]], { radius: 0.03, segments: 7, steps: 4 }), box(0.24, 0.1, 0.62, { round: 0.04, roundSeg: 1 }).move(0, 7.27, 1.72)]); poe(Z, LUZC, box(0.17, 0.02, 0.42).move(0, 7.212, 1.74)); colide('concreto', cx(0.26, 8.2, 0.26, 0, 0, 0, 0)); }); const c = Math.cos(dir[i]), s = Math.sin(dir[i]); LAMPADAS.push([x - s * 1.74, y + 7.15, z + c * 1.74, 'poste']); });
  const pt = (i, u, y) => [POSTE[i][0] - Math.sin(dir[i]) * u, topo[i] + y, POSTE[i][1] + Math.cos(dir[i]) * u]; for (const [a, b] of LINHA) { const s = Math.cos(dir[a] - dir[b]) < 0 ? -1 : 1, L = compr(POSTE[a], POSTE[b]); for (const u of [-0.85, -0.3, 0.3, 0.85]) F.push(fio(pt(a, u, 7.79), pt(b, u * s, 7.79), L * 0.018)); for (const [u, y] of [[-0.5, 6.86], [0.1, 6.86], [0.5, 6.86], [0.05, 6.4], [0.16, 6.1]]) F.push(fio(pt(a, u, y), pt(b, u * s, y), L * r.range(0.025, 0.05), r.range(0.011, 0.02))); }
  for (const c of CASAS) { const a = (c.g * Math.PI) / 180, u = -c.w / 2 + 0.45, v = c.d / 2 + 0.07, q = [c.x + u * Math.cos(a) + v * Math.sin(a), c.y + c.n * ANDAR - 0.3, c.z - u * Math.sin(a) + v * Math.cos(a)], N = POSTE.map((p, i) => [compr(p, [q[0], q[2]]), i]).sort((p, q) => p[0] - q[0]); if (N[0][0] > 22) continue; for (let k = 0; k < 3; k++) F.push(fio(pt(N[0][1], r.range(-0.3, 0.3), 6.86 - k * 0.3), [q[0] + k * 0.04, q[1], q[2]], N[0][0] * r.range(0.03, 0.07), 0.01)); }
  poe(Z, FIO, F); }

/* ---------- pedras, mata e capim: onde nasce cada coisa ---------- */
const longe = (x, z) => campo(x, z)[1], girado = (x, y, z, a, s) => ({ p: [x, y, z], n: [0, 1, 0], t: [Math.cos(a), 0, -Math.sin(a)], face: -1, i: 0, r: s });
const VERDE = param('vegetacao', true, { label: 'Mata completa', section: 'Mapa' }), cop = (L) => (VERDE ? L : L.slice(0, 1)); // sem ela, uma planta de cada: abre bem mais rápido
{ const r = rng(63), TIPO = [['cliff', [5.4, 5.6, 3.6], 3], ['cliff', [4.2, 4.4, 3.2], 11], ['sharp', [3.8, 3.0, 3.0], 7], ['boulder', [2.6, 1.9, 2.2], 5], ['slab', [4.4, 1.7, 3.4], 9]], L = TIPO.map(() => []), CO = [];
  const P = TER.scatter(150, { seed: 5, dist: 3.4, slope: [40, 88], margin: 1.5, density: (x, z) => (longe(x, z) > 1.5 ? 1 : 0) });
  for (const s of P) { const [x, y, z] = s.p, d = longe(x, z), k = Math.min(1.1, Math.max(0, (d - 0.5) / 3)) * r.range(0.6, 1); if (k < 0.3) continue; const i = r.pick(s.n[1] < 0.66 ? [0, 0, 1, 1, 2] : [1, 2, 4, 4, 3]), [, T] = TIPO[i], h = Math.hypot(s.n[0], s.n[2]) || 1, a = Math.atan2(s.n[0] / h, s.n[2] / h) + r.range(-0.35, 0.35); L[i].push([x - (s.n[0] / h) * T[2] * k * 0.24, y - T[1] * k * 0.54, z - (s.n[2] / h) * T[2] * k * 0.24, a, k]); if (d < 7) CO.push([i, L[i].at(-1)]); }
  // os matacões da imagem: pé da ladeira à direita e o barranco entre o beco e a praça
  for (const [x, z, k] of [[33.8, 42.2, 1.75], [30.2, 42.9, 0.9], [38, 44.8, 1.15], [41.2, 42.2, 0.95], [35.6, 46.4, 0.7], [44.2, 35.8, 0.9], [46.4, 31, 1], [12.9, 23.4, 1.1], [15, 22.6, 1.3], [16.4, 24.2, 0.8], [13.6, 21.4, 0.9], [-7.4, 21.6, 1.15], [-9.6, 22.4, 1.2], [-11.9, 21.4, 1.1], [-8.2, 23.2, 0.7], [-10.8, 18.8, 1], [22.4, 21.6, 0.7], [24.8, 20.8, 0.8], [47.6, 6.4, 0.9], [55.6, -3, 1.2], [55.4, 4.6, 1.0], [56, -11, 1.3], [46.8, 14.8, 1], [-27.4, 16.9, 0.5]]) { L[3].push([x, chaoY(x, z) - 0.35 * k, z, r.range(0, 6), k]); CO.push([3, L[3].at(-1)]); }
  TIPO.forEach(([kind, size, seed], i) => { const m = rock({ kind, size, seed, detail: 1, rough: 1 }).decimate(kind === 'boulder' ? 0.3 : 0.36).shade(38); add('Pedra ' + (i + 1), m, ROCHA, { instances: L[i].map(([x, y, z, a]) => girado(x, y, z, a, 0.5)), inst: { scale: (q, j) => L[i][j]?.[4] ?? 1 } }); });
  const B = TIPO.map(([kind, size, seed]) => rock({ kind, size, seed, detail: 0.2, rough: 0.6 })); for (const [i, [x, y, z, a, k]] of CO) colide('pedra', B[i].scale(k).rotate(0, (a * 180) / Math.PI, 0).move(x, y, z)); }
{ const base = (x, z) => dPoly(PLAT.base.p, x, z), fora = (x, z) => base(x, z) > 2.6 && !CASAS.some((c) => Math.hypot(c.x - x, c.z - z) < Math.hypot(c.w, c.d) / 2 + 1.6), arv = (n, d, seed, f) => TER.scatter(n, { seed, dist: d, slope: [0, 48], margin: 2, density: (x, z, y) => (fora(x, z) ? f(longe(x, z), x, z, y) : 0) }), borda = (d, x, z) => (d < 3.4 ? 0 : d > 8 || x > 45 || x < -46 || z < -34 || z > 47 ? 0.97 : 0.34);
  const nasce = (L) => L.map((s) => ({ ...s, n: [0, 1, 0], p: [s.p[0], s.p[1] - 0.12, s.p[2]] })), fixo = (L) => L.map(([x, z, k = 0.5], i) => ({ p: [x, chaoY(x, z) - 0.12, z], n: [0, 1, 0], t: [Math.cos(i * 2.1), 0, Math.sin(i * 2.1)], face: -1, i, r: k }));
  const A = cop([...fixo([[2, -27], [41.6, -30.6], [28.2, -4.4], [50, -26], [9.6, 49], [15.4, 48.6], [22.4, 49.6], [45.6, 38.6], [52, 41.6]]), ...nasce(arv(80, 4.8, 11, borda))]), B = cop([...fixo([[5, -30], [33.4, -5], [53, -23], [40.4, -8.6], [12.6, 52.6], [47.6, 26.6], [51.2, 33], [30, 50], [48.2, 19.6]]), ...nasce(arv(130, 3.9, 12, borda))]), C = cop([...fixo([[9.6, -7.2], [23.4, -4.8], [-4.6, 35.4]]), ...nasce(arv(46, 3.1, 13, (d) => (d > 1.8 && d < 9 ? 0.5 : 0)))]);
  tree('Mangueira', { kind: 'oak', detail: 0.3, height: 6.6, width: 6.6, seed: 5, color: '#34562a', color2: '#5f7d38', instances: A, inst: { scale: [0.7, 1.15], seed: 2 } }); tree('Jaqueira', { kind: 'maple', detail: 0.3, height: 7.4, width: 5.6, seed: 9, color: '#3a5f2b', color2: '#6b8a3c', instances: B, inst: { scale: [0.65, 1.15], seed: 4 } }); tree('Goiabeira', { kind: 'oak', detail: 0.22, branches: 0.6, height: 3.8, width: 3.6, seed: 14, leaves: 0.8, color: '#42692d', color2: '#7a9444', instances: C, inst: { scale: [0.7, 1.2], seed: 6 } });
  // palmeiras no lugar exato das que aparecem na imagem, e umas poucas na mata
  const PALM = [[12.4, -20.6, 0.72], [22.2, -38.4, 0.85], [-0.9, -25, 0.8], [42.8, 8.4, 0.85], [35.9, 38.6, 0.72], [33.2, 27.2, 0.6], [24.2, 19, 0.6], [28.2, 16.2, 0.62], [-4.6, 36.8, 0.5], [-39.6, 58.6, 0.85], [47.4, -31.4, 0.8], [-54.6, 11.8, 0.8], [-31.6, -6, 0.75], [50.8, 22.6, 0.8], [-46.8, 49.8, 0.8], [17.2, 52.4, 0.7]].map(([x, z, k]) => [x, chaoY(x, z) - 0.1, z, k]);
  tree('Palmeira', { kind: 'palm', detail: 0.5, height: 8.6, seed: 4, instances: cop(PALM).map(([x, y, z], i) => girado(x, y, z, i * 1.7, 0.5)), inst: { scale: (q, j) => PALM[j]?.[3] ?? 1 } });
  for (const [L, R] of [[A, 0.3], [B, 0.26], [C, 0.15], [PALM.map(([x, y, z]) => ({ p: [x, y, z] })), 0.18]]) for (const s of L) if (longe(s.p[0], s.p[2]) < 9) colide('madeira', cylinder(R, 3.4, { segments: 6 }).move(s.p[0], s.p[1] + 1.5, s.p[2]));
  const perto = (a, b, k) => (x, z) => { const d = longe(x, z); return d > a && d < b && base(x, z) > 0.3 ? k : 0; };
  const BAN = cop([...fixo([[-8.9, 19.8], [-5.9, 20.9], [-13.6, 17.4], [8.9, 23.9], [21.4, 18.6], [26.8, 18]]), ...nasce(TER.scatter(26, { seed: 21, dist: 1.6, slope: [0, 42], density: perto(0.9, 3.4, 0.6) }))]); tree('Bananeira', { kind: 'palm', height: 2.6, seed: 8, leafSize: 1.5, trunk: 0.09, color: '#4f8f34', color2: '#a3c653', instances: BAN, inst: { scale: [0.7, 1.2], seed: 8 } });
  const M1 = cop(nasce(TER.scatter(420, { seed: 31, dist: 1, slope: [0, 60], density: perto(0.7, 40, 0.6) }))), M2 = cop(nasce(TER.scatter(260, { seed: 32, dist: 0.9, slope: [0, 62], density: perto(0.6, 12, 0.6) }))); tree('Moita', { kind: 'bush', detail: 0.12, branches: 0.3, height: 1.35, width: 1.9, seed: 3, leaves: 0.7, color: '#3f6329', color2: '#6f8a3a', instances: M1, inst: { scale: [0.5, 1.35], seed: 9 } }); tree('Arbusto', { kind: 'bush', detail: 0.12, branches: 0.3, height: 0.95, width: 1.25, seed: 6, leaves: 0.55, color: '#4c6c2c', color2: '#86964a', instances: M2, inst: { scale: [0.6, 1.5], seed: 10 } });
  const G1 = cop(TER.scatter(1300, { seed: 41, dist: 0.45, slope: [0, 50], density: perto(0.3, 9, 0.7) })), G2 = cop(TER.scatter(1000, { seed: 42, dist: 0.4, slope: [0, 52], density: perto(0.22, 6, 0.8) })), G3 = cop(TER.scatter(260, { seed: 43, dist: 0.9, slope: [12, 62], density: perto(0.4, 8, 0.6) })); plant('Capim alto', { kind: 'tallgrass', instances: G1, inst: { scale: [0.55, 1.25], tilt: 8, seed: 11 } }); plant('Capim', { kind: 'grass', instances: G2, inst: { scale: [0.7, 1.5], tilt: 8, seed: 12 } }); plant('Samambaia', { kind: 'fern', instances: G3, inst: { scale: [0.6, 1.25], tilt: 12, seed: 13 } }); }

/* ---------- chão do morro ---------- */
add('Terreno', TER.mesh().group((f) => { const n = f.ny + 0.09 * noise(f.x * 0.6, 3, f.z * 0.6); return n < 0.69; }, 'pedra'), { '*': SOLO, pedra: ROCHA });

/* ---------- junta tudo ---------- */
for (const [k, { m, L }] of SACO) add(k, join(L), m);
/* pontos do jogo: grupos vazios com nome, que viram nós no arquivo */
const JOGO = {
  NASCE_ATAQUE: [[-6.6, 49.6], [-3.8, 49.2], [-1.2, 49.8], [-5.6, 52], [-3, 51.8], [-0.4, 51.6], [-4.4, 54.4], [-1.6, 55.2]].map(([x, z]) => [x, 0, z, 180]),
  NASCE_DEFESA: [[41.6, -15.2], [43.2, -16.4], [45, -17.4], [44.4, -19.6], [46, -21.4], [38.4, -13.2], [23.6, -9.6], [21.6, -10.6]].map(([x, z]) => [x, 23.5, z, 0]),
  BOMBA_A: [[PA.x, 21.7, PA.z, 0]], BOMBA_B: [[-1.4, 13, 10.7, 0]],
  LUGAR_Entrada: [[0.4, 0, 44, 0]], LUGAR_Estacionamento: [[-22, 0, 53, 0]], LUGAR_Escadaria: [[-0.9, 3.4, 34.6, 0]], LUGAR_Beco: [[1, 6.5, 25.6, 0]], LUGAR_Feira: [[1, 13, 11, 0]], LUGAR_Obra: [[-14, 15, -4, 0]], LUGAR_Bairro_Baixo: [[-42, 2, 29, 0]], LUGAR_Escada_Ingreme: [[-41, 8.4, 16.2, 0]], LUGAR_Ladeira: [[40.6, 7.1, 27.2, 0]], LUGAR_Predio: [[PA.x, 16.6, PA.z, 0]], LUGAR_Terraco: [[PA.x, 21.7, PA.z, 0]], LUGAR_Caixa_dAgua: [[9, 23.5, -16, 0]], LUGAR_Campo: [[27, 23.5, -22.4, 0]], LUGAR_Mirante: [[48, 23.5, -19, 0]], LUGAR_Trilha: [[52.4, 18.6, -5, 0]],
};
for (const k in JOGO) JOGO[k].forEach(([x, y, z, g], i, L) => group(k + (L.length > 1 ? '_' + (i + 1) : ''), { at: [x, y, z], rotate: [0, g, 0] }));
/* limite do jogo: o mar. A parede invisível fica longe da praia, para dar para entrar na água rasa */
{ const B = COSTA.filter((_, i) => i % 6 === 0).map(([x, z]) => { const l = Math.hypot(x, z); return [x * (1 + 13 / l), z * (1 + 13 / l)]; }); B.forEach((a, i) => { const b = B[(i + 1) % B.length], L = compr(a, b), g = (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; colide('limite', box(L + 0.3, 60, 0.3).rotate(0, g, 0).move((a[0] + b[0]) / 2, 20, (a[1] + b[1]) / 2)); }); }
/* colisão: um corpo por tipo de chão ou parede, invisível no jogo */
const verCol = param('verColisao', false, { label: 'Ver colisão', section: 'Jogo' });
{ const T = new Map([['terra', [terrain({ size: [LADO, LADO], res: 260, kind: 'flat', fn: (x, z) => chaoY(x, z) }).mesh()]]]); for (const [t, m] of COL) { if (!T.has(t)) T.set(t, []); T.get(t).push(m); }
  const cor = { concreto: '#9a9a98', metal: '#5b7fa6', madeira: '#b58a4e', vidro: '#9fd2dd', grade: '#d8b13a', saco: '#a08f62', pedra: '#77726a', terra: '#6d5c47', tecido: '#775577', limite: '#d04040' };
  for (const [t, L] of T) add('COLISAO_' + t, join(L), mat({ color: cor[t] ?? '#888888', rough: 0.9 }), { hidden: !verCol }); }
{ const N = {}; for (const [x, y, z, t] of LAMPADAS) { const n = (N[t] = (N[t] ?? 0) + 1); group(`LUZ_${t}_${n}`, { at: [x, y, z] }); } }
scene({ light: 'dia', floor: false, turn: 25 }); camera({ az: 0, el: 32, fov: 34 });
