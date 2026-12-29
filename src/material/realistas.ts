/**
 * Texturas realistas: cada uma soma o que a matéria tem de verdade em várias escalas (grão, uso, sujeira nas frestas, brilho irregular).
 * O detalhe que não cabe no texel some sozinho por fine(); EDGE, CAV e AO vêm da própria peça.
 */
import type { LayerDef, PDef, PV } from './library.ts';

const n = (v: number, min: number, max: number, l: string): PDef => ({ v, min, max, l }),
  c = (v: PV, l = 'Cor'): PDef => ({ v, l }),
  SC = n(1, 0.1, 10, 'Escala');

export const REALISTAS: LayerDef[] = [
  {
    id: 'real_skin',
    l: 'Pele real',
    cat: 'Realista',
    p: {
      color: c('#b98767'),
      blood: c('#a23a2b', 'Sangue'),
      flush: n(0.5, 0, 1, 'Rubor'),
      tan: n(0.35, 0, 1, 'Sol'),
      pores: n(0.65, 0, 1, 'Poros'),
      lines: n(0.55, 0, 1, 'Linhas da pele'),
      veins: n(0.35, 0, 1, 'Veias'),
      moles: n(0.25, 0, 1, 'Pintas'),
      sweat: n(0.35, 0, 1, 'Suor'),
      scale: SC,
    },
    g: `
  vec3 q=P*$scale; float a=fbm(q*15.0,4), m=fbm(q*64.0,4), b=fbm(q*5.5+3.0,3), ck=attr('cheek'), ns=attr('nose'), er=attr('ear'), ey=attr('eye'), lip=smoothstep(0.12,0.42,attr('lip'));
  vec2 p1=dots(q*760.0), p2=dots(q*330.0+5.0); float f1=fine(0.0013/$scale), f2=fine(0.0030/$scale), poro=smoothstep(0.34,0.06,p1.x)*f1, furo=smoothstep(0.26,0.05,p2.x)*step(0.42,p2.y)*f2;
  vec4 lz=cells(warp(vec3(q.x*430.0,q.y*640.0,q.z*430.0),0.35,0.8)); float rede=smoothstep(0.17,0.0,lz.z)*fine(0.0022/$scale);
  vec3 vq=warp(vec3(q.x*12.0+4.0,q.y*7.0,q.z*12.0),0.6,1.2); float veia=pow(1.0-abs(noise(vq)),24.0)*smoothstep(-0.05,0.35,noise(q*6.0+9.0))*$veins;
  float rub=sat(0.14+0.55*ck+0.60*ns+0.70*er+0.55*CAV+0.40*b+0.25*m)*$flush, sol=$tan*smoothstep(-0.35,0.85,N.y+0.35*a);
  s.color=$color*(1.0+0.13*a+0.14*m+0.06*b)*(1.0+0.10*noise(q*190.0)*fine(0.0050/$scale)); s.color=mix(s.color,s.color*vec3(1.06,0.97,0.78),sat(0.6*b+0.5*a));  s.color=mix(s.color,s.color*($blood/max(luma($blood),0.05))*luma($color)*1.30,rub*0.62); s.color=mix(s.color,s.color*vec3(0.78,0.66,0.56),sol*0.55);
  s.color=mix(s.color,s.color*vec3(0.74,0.86,1.02),veia*0.75); s.color*=1.0-0.34*poro*$pores-0.44*furo*$pores-0.24*rede*$lines; s.color*=mix(vec3(1.0),vec3(0.62,0.50,0.46),sat(CAV*0.85+(1.0-AO)*0.55));
  vec2 pt=dots(q*34.0+1.7); float pinta=smoothstep(0.075,0.035,pt.x+0.02*m)*step(0.88,pt.y)*$moles; s.color=mix(s.color,vec3(0.085,0.038,0.022),pinta*0.85);
  s.color=mix(s.color,s.color*vec3(0.70,0.60,0.62),ey*0.45); s.color=mix(s.color,mix($blood*0.80,$color*vec3(0.80,0.42,0.38),0.55),lip*0.85);
  float oleo=sat(0.45+0.9*b+0.5*ns+0.25*ck); s.rough=sat(0.56-0.24*$sweat*oleo+0.07*m+0.08*rede*$lines+0.10*furo-0.10*lip); s.metal=0.0;
  s.height+=(-0.00013*poro*$pores-0.00026*furo*$pores-0.00011*rede*$lines+0.00060*veia+0.00007*m+0.00012*pinta)/$scale-0.00014*lip*sat(noise(vec3(q.x*700.0,q.y*50.0,1.0)));`,
    phys: { subsurface: 0.5, subsurfaceColor: '#c95f45', sheen: 0.1, sheenColor: '#ffe2d2', sheenRoughness: 0.5 },
  },
  {
    id: 'antique_gold',
    l: 'Ouro antigo',
    cat: 'Realista',
    p: {
      color: c('#dfa14a'),
      light: c('#ffe6b4', 'Aresta polida'),
      dark: c('#2f1507', 'Pátina'),
      rough: n(0.24, 0.05, 0.8, 'Rugosidade'),
      patina: n(0.7, 0, 1, 'Pátina'),
      wear: n(0.6, 0, 1, 'Uso'),
      dents: n(0.45, 0, 1, 'Marcas de martelo'),
      scale: SC,
    },
    g: `
  vec3 q=P*$scale; float a=fbm(q*20.0,4), g=fbm(q*190.0,3), m=fbm(q*62.0+7.0,3), dedo=fbm(warp(q*11.0,0.7,1.4),3); vec2 mt=dots(warp(q*88.0,0.35,0.9)), pi=dots(q*470.0);
  float mart=smoothstep(0.62,0.08,mt.x)*step(0.30,mt.y)*fine(0.0085/$scale), poro=smoothstep(0.20,0.06,pi.x)*step(0.74,pi.y)*fine(0.0021/$scale), r1=scratches(vec2(q.x+q.z*0.7,q.y+q.z*0.3)*15.0,1.0,0.035)*fine(0.0010), r2=scratches(vec2(q.x-q.z*0.6,q.y-q.z*0.5)*58.0+3.0,1.0,0.07)*fine(0.0007), risco=sat(r1+0.6*r2)*$wear;
  float vao=sat(CAV*1.35+(1.0-AO)*0.72+0.16*a), pat=$patina*smoothstep(0.10,0.72,vao+0.22*sat(a)+0.10*m), quina=smoothstep(0.30,0.82,EDGE+0.18*a)*$wear;
  s.color=$color*(1.0+0.10*a+0.12*m)*mix(vec3(1.0),vec3(1.04,0.94,0.80),sat(0.5+dedo)); s.color=mix(s.color,s.color*vec3(0.62,0.42,0.26),pat); s.color=mix(s.color,$dark,smoothstep(0.35,1.0,pat)*0.92); s.color=mix(s.color,$light,sat(0.78*quina+0.30*risco*(1.0-pat))); s.color*=1.0-0.45*poro;
  s.metal=sat(1.0-0.55*smoothstep(0.4,1.0,pat)); s.rough=sat($rough+0.12*dedo+0.07*g+0.05*m+0.42*pat-0.10*quina+0.12*risco+0.15*poro); s.height+=(-0.00016*mart*$dents-0.00010*poro+0.00002*g+0.00003*m)/$scale-0.000035*risco;`,
  },
  {
    id: 'night_steel',
    l: 'Aço azul-noite',
    cat: 'Realista',
    p: {
      color: c('#0e1624'),
      light: c('#4c6c94', 'Reflexo'),
      bare: c('#b9c6d6', 'Metal nu'),
      rough: n(0.36, 0.05, 0.9, 'Rugosidade'),
      wear: n(0.55, 0, 1, 'Uso'),
      scale: SC,
    },
    g: `
  vec3 q=P*$scale; float a=fbm(q*17.0,4), g=fbm(q*220.0,3), fio=fbm(vec3(q.x*75.0+q.y*9.0,q.y*9.0,q.z*75.0),4), m=fbm(q*70.0,3); vec2 pi=dots(q*300.0);
  float poro=smoothstep(0.24,0.06,pi.x)*step(0.70,pi.y)*fine(0.0033/$scale), r1=scratches(vec2(q.x+q.z*0.7,q.y+0.2*q.z)*17.0,1.0,0.03)*fine(0.0009), r2=scratches(vec2(q.x-q.z*0.6,q.y)*63.0+5.0,1.0,0.06)*fine(0.0007), risco=sat(r1+0.5*r2)*$wear;
  float quina=smoothstep(0.34,0.80,EDGE+0.20*a)*$wear, vao=sat(CAV*1.4+(1.0-AO)*0.62), cima=smoothstep(-0.35,0.95,N.y+0.18*fio), lasca=smoothstep(0.18,0.30,a+0.35*m+0.35*EDGE-0.12)*$wear*0.5;
  s.color=mix($color,$light,sat(0.05+0.36*cima+0.26*fio+0.10*m)); s.color=mix(s.color,$bare*0.55,sat(0.72*quina+0.45*risco+0.35*lasca)); s.color*=1.0-0.5*poro; s.color=mix(s.color,$color*0.16,smoothstep(0.14,0.85,vao));
  s.metal=sat(0.55+0.35*quina+0.25*risco-0.45*vao); s.rough=sat($rough+0.10*a+0.07*fio+0.05*g-0.10*quina+0.35*vao+0.10*poro); s.height+=(0.00004*fio+0.00003*g-0.00012*poro-0.00005*lasca)/$scale-0.00004*risco;`,
    phys: { clearcoat: 0.18, clearcoatRoughness: 0.3 },
  },
  {
    id: 'worn_leather',
    l: 'Couro gasto',
    cat: 'Realista',
    p: {
      color: c('#4a2f20'),
      dark: c('#150c08', 'Sulcos'),
      worn: c('#b48a63', 'Gasto'),
      size: n(0.0021, 0.0008, 0.02, 'Grão'),
      creases: n(0.6, 0, 1, 'Vincos'),
      wear: n(0.55, 0, 1, 'Uso'),
      rough: n(0.5, 0.1, 1, 'Rugosidade'),
    },
    g: `
  vec3 q=warp(P/$size,0.5,0.7); vec4 v=cells(q); float k1=fine($size*1.1), grao=mix(0.80,smoothstep(0.0,0.24,v.z),k1), dome=mix(0.5,1.0-sat(v.x),k1), a=fbm(P*11.0,4), m=fbm(P*52.0,4), pelo=noise(P/$size*4.2)*fine($size*0.45);
  vec3 vq=warp(vec3(P.x*21.0+P.y*8.0,P.y*17.0-P.x*5.0,P.z*21.0),0.55,1.1); float v1=pow(1.0-abs(noise(vq)),16.0), v2=pow(1.0-abs(noise(vq*2.7+3.0)),18.0), vinco=sat(v1+0.6*v2)*$creases*smoothstep(-0.35,0.25,a+0.3*m), beira=smoothstep(0.55,0.0,abs(noise(vq)))*$creases;
  float risco=scratches(vec2(P.x+0.7*P.z,P.y)*24.0,1.0,0.045)*fine(0.0008)*$wear, vao=sat(CAV*1.3+(1.0-AO)*0.75), gasto=sat(smoothstep(0.30,0.85,EDGE+0.25*m)+0.55*smoothstep(0.12,0.55,a+0.35*m)*dome+0.6*risco)*$wear;
  s.color=mix($dark,$color,sat(0.18+0.82*grao)*(0.72+0.42*dome))*(1.0+0.20*a+0.12*m+0.16*(v.w-0.5)*k1); s.color=mix(s.color,mix($color*1.5,$worn,0.6),gasto*0.62); s.color=mix(s.color,$dark,sat(0.75*vinco+smoothstep(0.18,1.0,vao)*0.85));
  s.metal=0.0; s.rough=sat($rough+0.20*(1.0-grao)+0.08*m-0.12*gasto+0.12*vinco+0.15*vao); s.height+=$size*(0.11*grao*k1+0.06*dome+0.014*pelo)-0.00055*vinco+0.00018*beira-0.00006*risco+0.00012*m;`,
    phys: { clearcoat: 0.08, clearcoatRoughness: 0.4, specularIntensity: 0.7 },
  },
  {
    id: 'heavy_cloth',
    l: 'Pano encorpado',
    cat: 'Realista',
    p: {
      color: c('#234f86'),
      weft: c('#173a68', 'Trama'),
      worn: c('#8fb3d6', 'Desbotado'),
      size: n(0.0011, 0.0004, 0.01, 'Fio'),
      wrinkles: n(0.6, 0, 1, 'Amassado'),
      wear: n(0.4, 0, 1, 'Uso'),
      dirt: n(0.35, 0, 1, 'Sujeira'),
    },
    g: `
  vec2 q=S/$size+0.12*vec2(noise(P*120.0),noise(P*120.0+4.0)); float fk=fine($size), a=fbm(P*8.0,4), m=fbm(P*46.0,4), grosso=noise(vec3(q.x*0.07,q.y*1.0,2.0))*0.6+noise(vec3(q.x*1.0,q.y*0.07,8.0))*0.6; vec2 w=mix(vec2(0.313,0.5),weave(q),fk); float fibra=noise(vec3(S/$size*3.6,1.0))*fine($size*0.5);
  vec3 vq=warp(vec3(P.x*9.0+P.y*3.0,P.y*6.0,P.z*9.0-P.y*2.0),0.6,0.9); float r1=1.0-abs(noise(vq)), r2=1.0-abs(noise(vq*2.6+5.0)), r3=1.0-abs(noise(vq*6.1+9.0)), am=$wrinkles*(0.60*pow(r1,6.0)+0.30*pow(r2,6.0)+0.14*pow(r3,5.0)), bx=$wrinkles*smoothstep(0.6,0.1,r1)*smoothstep(0.8,0.3,r2);
  float vao=sat(CAV*1.2+(1.0-AO)*0.8+0.25*bx), topo=sat(smoothstep(0.25,0.80,EDGE+0.2*m)+0.55*am+0.25*smoothstep(0.1,0.6,a))*$wear, bola=smoothstep(0.16,0.05,dots(P*260.0).x)*step(0.8,dots(P*260.0).y)*fine(0.0038);
  s.color=mix($color,$weft,w.y)*(0.66+0.34*(w.x*0.5+0.5))*(1.0+0.16*grosso*fk+0.10*fibra+0.10*m); s.color=mix(s.color,$worn*(0.75+0.25*w.x),topo*0.42); s.color=mix(s.color,s.color*vec3(0.42,0.36,0.30),$dirt*sat(0.55*vao+0.6*smoothstep(0.05,0.6,a+0.2*m)*vao+0.35*smoothstep(0.35,0.0,BB.y+0.12*a))); s.color*=(1.0-0.55*vao)*(1.0-0.34*bx)*(1.0+0.30*a); s.color=mix(s.color,$worn,0.3*bola);
  s.metal=0.0; s.rough=sat(0.90-0.06*topo+0.05*fibra); s.height+=$size*(0.30*w.x+0.10*grosso)*fk+0.0036*am+0.00022*m+0.00012*bola;`,
    phys: { sheen: 0.45, sheenColor: '#9fb8d8', sheenRoughness: 0.5, double: true },
    coords: 'uv',
  },
  {
    id: 'sea_silk',
    l: 'Seda d’água',
    cat: 'Realista',
    p: {
      color: c('#0f2f63', 'Alto'),
      hem: c('#1f9fdc', 'Barra'),
      vein: c('#bfe9ff', 'Veios'),
      fade: n(1, 0, 1, 'Degradê'),
      veins: n(0.7, 0, 1, 'Veios'),
      size: n(0.09, 0.01, 0.6, 'Malha'),
      width: n(0.0011, 0.0002, 0.01, 'Traço'),
      glow: n(0.25, 0, 2, 'Luz própria'),
    },
    g: `
  float a=fbm(P*6.0,4), m=fbm(P*38.0,4), d=max(attr('desce'),0.0), t=sat(($fade)*(d>0.0?d:1.0-BB.y)+0.14*a), fk=fine(0.0009); vec2 w=mix(vec2(0.313,0.5),weave(S/0.0009),fk);
  vec3 q=warp(warp(vec3(P.x+0.30*P.y,P.y*0.45,P.z-0.20*P.y)/$size,0.42,0.9),0.085,5.3); float n1=noise(q*0.85), n2=noise(q*1.9+7.0), n3=noise(q*4.3+3.0), some=smoothstep(-0.35,0.30,noise(q*0.31+3.0)+0.45*t), d1=abs(n1)*TX/max(length(vec2(dFdx(n1),dFdy(n1))),1e-5), d2=abs(n2)*TX/max(length(vec2(dFdx(n2),dFdy(n2))),1e-5), d3=abs(n3)*TX/max(length(vec2(dFdx(n3),dFdy(n3))),1e-5), gr=0.6+0.9*sat(0.5+a+0.6*m), l1=line(d1,$width*gr)*some, l2=line(d2,$width*0.60*gr)*smoothstep(0.62,0.10,abs(n1))*(0.45+0.55*some), l3=line(d3,$width*0.36)*smoothstep(0.40,0.05,abs(n2))*smoothstep(0.70,0.15,abs(n1))*0.75, halo=(exp(-d1/($width*5.0))+0.45*exp(-d2/($width*3.0))*smoothstep(0.62,0.10,abs(n1)))*some; vec2 pg=dots(P*120.0); float gota=smoothstep(0.13,0.04,pg.x)*step(0.90,pg.y), veio=sat(l1+0.85*l2+l3+0.7*gota)*$veins;
  float vao=sat(CAV*1.1+(1.0-AO)*0.75), topo=smoothstep(0.35,0.85,EDGE+0.15*m), agua=smoothstep(0.25,1.0,t);
  s.color=mix($color,$hem,smoothstep(0.35,1.10,t+0.10*m)); s.color*=(0.80+0.20*w.x)*(1.0+0.34*a+0.22*m); s.color=mix(s.color,$hem*1.25,sat(0.60*halo)*$veins*(0.45+0.55*t)); s.color*=1.0-0.68*smoothstep(0.08,0.95,vao); s.color=mix(s.color,$vein,sat(veio*(0.72+0.28*t)+0.30*topo*t));
  s.metal=0.0; s.rough=sat(mix(0.62,0.34,agua)+0.10*m-0.18*veio); s.emit=$vein*veio*$glow*(0.35+0.65*t)+s.color*$glow*(0.08+0.42*agua); s.height+=0.00016*w.x*fk+0.00035*veio+0.00020*m+0.0005*a;`,
    phys: { sheen: 0.4, sheenColor: '#8fd0ff', sheenRoughness: 0.4, clearcoat: 0.15, clearcoatRoughness: 0.35, double: true },
    coords: 'uv',
  },
  {
    id: 'sapphire',
    l: 'Gema lapidada',
    cat: 'Realista',
    p: {
      color: c('#0c57b8'),
      deep: c('#04163d', 'Fundo'),
      light: c('#8fdcff', 'Fogo'),
      fire: n(0.6, 0, 1, 'Fogo'),
      flaws: n(0.35, 0, 1, 'Inclusões'),
      glow: n(0.3, 0, 2, 'Luz própria'),
    },
    g: `
  vec2 fc=dots(N*2.6+7.3); float a=fbm(P*70.0,4), id=fc.y, id2=fract(fc.y*7.31+0.13), lado=dot(N,normalize(vec3(-0.35,0.75,0.55))); vec3 q=P*160.0+N*3.0; float nuvem=smoothstep(0.05,0.65,fbm(warp(q*0.45,0.6,1.3),4)), fenda=pow(1.0-abs(noise(vec3(q.x*0.7+q.y*0.4,q.y*0.25,q.z*0.7))),22.0)*$flaws, estrela=pow(sat(1.0-abs(noise(q*0.33+id*7.0))*3.4),3.0);
  float claro=sat(0.18+0.55*id+0.45*lado+0.25*a); s.color=mix($deep,$color,claro); s.color=mix(s.color,$light,$fire*sat(0.75*step(0.72,id2)*smoothstep(-0.3,0.6,a+0.6*lado)+0.55*estrela*claro)); s.color=mix(s.color,$light*0.8,0.35*fenda+0.18*nuvem*$flaws); s.color=mix(s.color,$light,0.75*smoothstep(0.42,0.85,EDGE)); s.color*=1.0-0.55*sat(CAV*1.2+(1.0-AO)*0.7);
  s.metal=0.0; s.rough=sat(0.05+0.05*sat(a)+0.10*fenda); s.emit=$glow*(mix($deep,$color,claro)*0.55+$light*$fire*0.5*step(0.72,id2)*claro);`,
    phys: { clearcoat: 1, clearcoatRoughness: 0.03, ior: 1.77, specularIntensity: 1 },
  },
  {
    id: 'cracked_slate',
    l: 'Pedra rachada',
    cat: 'Realista',
    p: {
      color: c('#3a3f47'),
      light: c('#838a94', 'Quebra clara'),
      crack: c('#0a0c10', 'Fenda'),
      size: n(0.05, 0.005, 1, 'Placas'),
      cracks: n(0.7, 0, 1, 'Rachaduras'),
      dust: n(0.4, 0, 1, 'Poeira'),
    },
    g: `
  vec3 q=warp(P/$size,0.35,1.4); vec4 v=cells(q), w=cells(q*3.1+5.0); float a=fbm(P/$size*0.55,5), g=fbm(P/$size*9.0,4), gr=noise(P/$size*46.0)*fine($size/46.0*2.0), camada=fbm(vec3(q.x*0.5,q.y*4.5,q.z*0.5),4);
  float f1=smoothstep(0.045+0.03*a,0.0,v.z)*smoothstep(-0.35,0.2,a+0.3), f2=smoothstep(0.05,0.0,w.z)*smoothstep(0.0,0.4,noise(q*0.8+2.0))*0.7, fenda=sat(f1+f2)*$cracks, quebra=smoothstep(0.16,0.03,v.z)*(1.0-f1)*$cracks, vao=sat(CAV*1.1+(1.0-AO)*0.8);
  s.color=$color*(0.80+0.45*v.w)*(1.0+0.35*a+0.22*g+0.18*camada+0.12*gr); s.color=mix(s.color,$light,sat(0.45*quebra*sat(0.4+g)+0.60*smoothstep(0.35,0.85,EDGE+0.2*g))); s.color=mix(s.color,$light*vec3(0.92,0.88,0.80),$dust*0.45*smoothstep(0.35,0.95,N.y+0.35*a)*(0.6+0.4*g)); s.color=mix(s.color,$crack,sat(0.95*fenda+0.6*smoothstep(0.2,1.0,vao)));
  s.metal=0.0; s.rough=sat(0.80+0.10*g-0.10*quebra); s.height+=$size*(0.045*(v.w-0.5)*(1.0-fenda)+0.020*g+0.014*camada-0.085*fenda+0.004*gr);`,
  },
  {
    id: 'living_water',
    l: 'Água viva',
    cat: 'Realista',
    p: {
      color: c('#0b4f8a', 'Fundo'),
      shallow: c('#2fc0e8', 'Raso'),
      foam: c('#eafaff', 'Espuma'),
      size: n(0.12, 0.01, 2, 'Onda'),
      foamAmt: n(0.4, 0, 1, 'Espuma'),
      glow: n(0.25, 0, 2, 'Luz própria'),
    },
    g: `
  vec3 q=warp(P/$size,0.8,0.8); float a=fbm(q*0.7,4), o1=1.0-abs(noise(q*1.3)), o2=1.0-abs(noise(q*2.9+4.0)), onda=0.65*pow(o1,3.0)+0.35*pow(o2,3.0); vec4 v=cells(warp(q*1.6,0.5,1.7)), u=cells(q*7.0+2.0); float rede=pow(sat(1.0-v.z*2.6),5.0)*smoothstep(-0.4,0.3,a+0.2), esp=smoothstep(0.52,0.95,onda+0.35*a+0.35*EDGE)*$foamAmt, bolha=smoothstep(0.30,0.12,u.x)*esp;
  s.color=mix($color,$shallow,sat(0.15+0.75*onda+0.35*a)); s.color=mix(s.color,$foam,sat(0.55*rede+esp*(0.55+0.45*sat(noise(q*14.0)+0.4)))); s.color*=1.0-0.35*sat(CAV); s.metal=0.0; s.rough=sat(0.06+0.55*esp+0.05*a); s.emit=$glow*($shallow*0.35*onda+$foam*0.5*rede); s.height+=$size*(0.10*onda+0.035*rede+0.02*esp)+0.0006*bolha;`,
    phys: { clearcoat: 1, clearcoatRoughness: 0.05, ior: 1.33 },
  },
  {
    id: 'silver_hair',
    l: 'Mecha grisalha',
    cat: 'Realista',
    p: {
      color: c('#c9c5d6'),
      root: c('#5d5670', 'Raiz e vãos'),
      shine: c('#fbf8ff', 'Fio claro'),
      dark: c('#14101c', 'Fundo'),
      strands: n(90, 10, 600, 'Fios na largura'),
      vary: n(0.6, 0, 1, 'Variação'),
      rough: n(0.4, 0.15, 0.9, 'Rugosidade'),
      gaps: n(1, 0, 1.5, 'Sombra nos vãos'),
      contrast: n(0.3, 0, 1, 'Contraste dos fios'),
    },
    g: `
  float u=ST.x, v=ST.y, f0=fbm(vec3(u*$strands*0.24,v*1.3,1.0),3), f1=fbm(vec3(u*$strands*0.80,v*2.2,5.0),3), f2=noise(vec3(u*$strands*2.3,v*4.0,9.0)), f3=noise(vec3(u*$strands*4.7,v*6.0,3.0)), tom=fbm(P*13.0,3), du=length(vec2(dFdx(u),dFdy(u)))*$strands, vao=sat((CAV*1.25+(1.0-AO)*1.05)*$gaps);
  vec4 cabe=smoothstep(vec4(0.55),vec4(0.22),du*vec4(0.24,0.80,2.3,4.7)); f0*=cabe.x; f1*=cabe.y; f2*=cabe.z; f3*=cabe.w; // fio mais fino que o texel some em vez de virar pontinho
  float fio=0.52*f0+0.36*f1+0.24*f2+0.14*f3; s.color=mix($root,$color,smoothstep(-0.44+0.30*$contrast,0.21-0.14*$contrast,fio+0.06)); s.color=mix(s.color,$shine,sat(0.95*smoothstep(0.05,0.46-0.20*$contrast,fio)+0.30*smoothstep(0.35,0.85,EDGE))); s.color*=1.0+$vary*0.28*tom; s.color=mix(s.color,s.color*vec3(0.88,0.86,1.02),$vary*sat(0.5+tom)); s.color=mix(s.color,$root,0.55*smoothstep(0.10,0.0,v)); s.color=mix(s.color,$dark,smoothstep(0.10,0.88,vao));
  s.metal=0.0; s.rough=sat($rough+0.14*f2+0.10*f1); s.height+=0.00042*f0+0.00034*f1+0.00016*f2+0.00006*f3;`,
    phys: { sheen: 0.3, sheenColor: '#dcd6ee', sheenRoughness: 0.35, double: true },
    coords: 'st',
  },
];
