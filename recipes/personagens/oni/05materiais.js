/* ---------- pintura: laca, ouro velho, corda, panos bordados. Tudo calculado no ponto da peça, sem emenda ---------- */
// riscos compridos de pincel que correm no sentido da altura; dão o brilho em fios da laca preta
const FIOS = 'float fio=0.6*fbm(vec3(P.x*62.0+P.y*9.0,P.y*8.0,P.z*62.0),4)+0.55*fbm(vec3(P.x*170.0,P.y*20.0,P.z*170.0),3), man=fbm(P*17.0,4); ';
const laca = (base, claro, aresta, { rough = 0.3, metal = 0.35, fundo = '#050406', coat = 0.55, brilho = 1, lasca = 0 } = {}) => mat({ color: base, rough, metal }).glsl(FIOS + `
  float quina=smoothstep(0.30,0.78,EDGE+0.16*man), vao=sat(CAV*1.5+(1.0-AO)*0.55);
  float risco=fine(0.0006)*scratches(vec2(P.x+P.z*0.7,P.y)*26.0,1.0,0.03), pena=pow(1.0-abs(noise(vec3(P.x*34.0+P.y*18.0,P.y*7.0,P.z*34.0))),9.0);
  float pincel=pow(1.0-abs(noise(vec3(P.x*95.0+P.y*24.0,P.y*7.0,P.z*95.0))),5.0)*smoothstep(-0.25,0.35,man+0.4*fio);
  s.color=mix($base,$claro,$brilho*sat(0.05+0.07*sat(man+0.30)+0.45*smoothstep(0.12,0.50,fio)+0.36*pena+0.42*pincel)); s.color=mix(s.color,$aresta,0.35*risco);
  vec3 lp=warp(vec3(P.x*40.0+P.y*17.0,P.y*9.0,P.z*40.0-P.y*9.0),0.3,1.0); vec4 lv=cells(lp); float lc=$lasca*step(0.80,lv.w)*smoothstep(0.27,0.18,lv.x), lb=$lasca*step(0.80,lv.w)*smoothstep(0.34,0.27,lv.x)*(1.0-lc);
  s.color=mix(s.color,$aresta,quina*0.6); s.color=mix(s.color,mix(vec3(0.42,0.008,0.012),vec3(0.80,0.05,0.03),sat(fio+0.3)),lc*0.92); s.color=mix(s.color,vec3(0.02,0.012,0.022),lb*0.7); s.color=mix(s.color,$fundo,smoothstep(0.12,0.85,vao));
  s.color=mix(s.color,$aresta*0.62,0.45*pincel*(1.0-lc)*(1.0-sat(vao*1.6))); s.metal=sat($metal+0.62*pincel)*(1.0-0.8*sat(vao))*(1.0-lc); s.rough=sat($rough+0.04*man-0.12*pincel-0.08*smoothstep(0.1,0.5,fio)+0.35*vao); s.height+=0.00014*fio+0.00004*man+0.00026*pena+0.00034*pincel-0.00004*risco+0.0005*lc-0.0003*lb;`, { base, claro, aresta, fundo, rough, metal, brilho, lasca }).phys({ clearcoat: coat, clearcoatRoughness: 0.22, specularIntensity: 0.55 });
// ouro velho: claro na aresta, queimado no fundo. tom = claro e escuro lidos na referência, nas peças que têm essa máscara
const ouroVelho = (tom, cores = { ouro: '#cc8a5c', claro: '#ffd9b8', cobre: '#96452a', fundo: '#210c08' }) => mat({ color: '#b98943', rough: 0.28, metal: 1 }).glsl(`
  float a=fbm(P*24.0,4), g=fbm(P*150.0,3), quina=smoothstep(0.24,0.72,EDGE+0.14*a), vao=sat(CAV*1.45+(1.0-AO)*0.62+0.12*a);
  ${tom ? 'float t=attr(tom); quina=max(quina*0.75,smoothstep(0.42,0.86,t)); vao=sat(vao*0.55+smoothstep(0.26,0.02,t)*0.72);' : ''}
  s.color=mix($ouro*(1.0+0.14*a),$claro,quina); s.color=mix(s.color,$cobre,smoothstep(0.12,0.45,vao)*0.75); s.color=mix(s.color,$fundo,smoothstep(0.38,0.95,vao));
  s.metal=0.86-0.40*smoothstep(0.45,1.0,vao); s.rough=sat(0.34+0.09*g+0.08*a+0.36*smoothstep(0.3,1.0,vao)-0.08*quina); s.height+=0.00004*g;`, cores);
// pano grosso: trama mesclada, vincos de dobra em relevo com a crista clara e o fundo escuro. lingua = manchas escuras do pano vermelho rasgado
const tecido = (cor, claro, fundo, { fibra = 0.0016, sheen = '#8f8598', forca = 0.35, lingua = 0, vinco = 1 } = {}) => mat({ color: cor, rough: 0.86 }).glsl(`
  vec2 q=S/$fibra; float fk=fine($fibra), n1=fbm(P*13.0,4), n2=fbm(vec3(P.x*60.0,P.y*22.0,P.z*60.0),4), sal=noise(P*430.0)*0.6+noise(P*210.0)*0.4; vec2 w=mix(vec2(0.35,0.5),weave(q+0.10*vec2(noise(P*90.0),noise(P*90.0+3.0))),fk);
  vec3 pd=warp(vec3(P.x*7.5+P.y*2.6,P.y*4.0,P.z*7.5-P.y*2.0),0.5,0.9); float r1=1.0-abs(noise(pd)), r2=1.0-abs(noise(pd*2.3+vec3(4.0,1.0,7.0))), cr=($vinco)*(0.65*pow(r1,7.0)+0.35*pow(r2,6.0)), bx=($vinco)*smoothstep(0.55,0.05,r1)*smoothstep(0.75,0.3,r2);
  float topo=smoothstep(0.16,0.70,EDGE+0.20*n2+0.06), vao=sat(CAV*1.25+(1.0-AO)*0.85+0.28*bx);
  s.color=mix($cor,$claro,sat(0.04+0.09*sat(n1+0.15)+0.14*smoothstep(0.1,0.5,n2)+0.72*cr*cr))*(0.80+0.34*w.x+0.40*sal); s.color=mix(s.color,$claro*1.35,topo*0.5);
  float lg=smoothstep(-0.02,0.07,fbm(warp(vec3(P.x*26.0+P.y*9.0,P.y*17.0,P.z*26.0),0.9,0.8),3)+0.12*n2-0.03)*$lingua; s.color=mix(s.color,$fundo,lg*0.86); s.color=mix(s.color,$fundo,smoothstep(0.10,0.9,vao));
  s.rough=sat(0.90-0.12*topo-0.08*cr); s.metal=0.0; s.height+=$fibra*0.30*w.x+0.00012*n2+0.0030*cr;`, { cor, claro, fundo, fibra, lingua, vinco }, { coords: 'uv' }).phys({ sheen: forca, sheenColor: sheen, sheenRoughness: 0.45 });
const cordao = (cor, claro, fundo) => mat({ color: cor, rough: 0.72 }).glsl(`
  float f=fbm(vec3(ST.x*34.0,ST.y*260.0,2.0),3), n=fbm(P*30.0,3), vao=sat(CAV*1.35+(1.0-AO)*0.95); s.color=mix($cor,$claro,sat(0.22+0.55*f+0.25*n+0.55*EDGE)); s.color=mix(s.color,$fundo,smoothstep(0.10,0.85,vao)); s.rough=sat(0.70+0.12*f); s.metal=0.0; s.height+=0.00016*f;`, { cor, claro, fundo }).phys({ sheen: 0.28, sheenColor: '#ff5a55', sheenRoughness: 0.4 });
const MT = {
  // máscara: vermelho vivo laqueado, sombras quase pretas nos vincos, quinas gastas e claras
  laca: mat({ color: '#b30f17', rough: 0.24 }).glsl(FIOS + `
    float quina=smoothstep(0.26,0.74,EDGE+0.14*man), vao=sat(CAV*1.5+(1.0-AO)*0.7);
    s.color=mix($base,$vivo,sat(0.18+0.5*smoothstep(-0.1,0.5,fio)+0.25*man)); s.color=mix(s.color,$claro,quina*0.55); s.color=mix(s.color,$fundo,smoothstep(0.16,0.85,vao)); s.rough=sat(0.24+0.14*man+0.4*vao); s.metal=0.0; s.height+=0.00006*fio;`, { base: '#99040d', vivo: '#ec0f1a', claro: '#ff6248', fundo: '#170209' }).phys({ clearcoat: 0.9, clearcoatRoughness: 0.14 }),
  mascara: mat({ color: '#b30f17', rough: 0.24 }).glsl(FIOS + `
    float t=attr(tom), quina=smoothstep(0.34,0.80,EDGE+0.10*man), vao=sat(CAV*0.75+(1.0-AO)*0.30);
    s.color=mix($fundo,$escuro,smoothstep(0.03,0.20,t)); s.color=mix(s.color,$base,smoothstep(0.16,0.46,t)); s.color=mix(s.color,$vivo,smoothstep(0.42,0.86,t+0.10*fio)); s.color=mix(s.color,$claro,0.30*smoothstep(0.80,1.0,t+0.06*fio)+0.38*quina*smoothstep(0.1,0.4,t));
    s.color=mix(s.color,$fundo,smoothstep(0.20,0.95,vao)); s.rough=sat(0.30+0.06*man+0.30*vao+0.25*smoothstep(0.3,0.05,t)); s.metal=0.0; s.height+=0.00004*fio;`, { base: '#a3050e', vivo: '#ff1119', claro: '#ff6a55', escuro: '#4a040a', fundo: '#0c0205' }).phys({ clearcoat: 0.6, clearcoatRoughness: 0.14, specularIntensity: 0.8 }),
  orbita: mat({ color: '#0a0305', rough: 0.85 }).glsl('float n=fbm(P*40.0,3); s.color=mix($a,$b,smoothstep(1.905,1.925,P.y)*0.8+0.1*n); s.rough=0.8; s.metal=0.0;', { a: '#060203', b: '#3a040a' }),
  chifre: mat({ color: '#a01218', rough: 0.26 }).glsl(`
    float alto=sat(ST.y), e=fbm(vec3(ST.x*46.0,ST.y*3.0,1.0),4), n=fbm(P*30.0,3), vao=sat(CAV*1.4+(1.0-AO)*0.5); s.color=mix($base,$vivo,smoothstep(0.05,0.6,alto)); s.color=mix(s.color,$claro,sat(0.42*smoothstep(0.0,0.5,e)+0.15*EDGE+0.30*smoothstep(0.75,1.0,alto))); s.color=mix(s.color,$fundo,sat(smoothstep(0.2,0.9,vao)+0.75*smoothstep(0.10,0.0,alto))); s.rough=sat(0.34+0.14*n+0.12*e); s.metal=0.0; s.height+=0.00018*e;`, { base: '#6a030a', vivo: '#d8050f', claro: '#ff2a1c', fundo: '#140206' }).phys({ clearcoat: 0.35, clearcoatRoughness: 0.2, specularIntensity: 0.7 }),
  // lados da cabeça: couro preto, com o vermelho, o ouro e a orelha lidos na referência
  lado: mat({ color: '#1a1318', rough: 0.42 }).glsl(FIOS + `
    float v=smoothstep(0.25,0.75,attr(verm))*smoothstep(0.112,0.128,P.z), o=smoothstep(0.30,0.75,attr(ouro)), or=attr(orelha), t=attr(tom), vao=sat(CAV*1.2+(1.0-AO)*0.6+smoothstep(0.2,0.0,t)*0.5);
    s.color=mix($preto,$cinza,sat(0.9*t+0.25*fio)); s.color=mix(s.color,mix($vb,$vv,sat(1.3*t)),v); s.color=mix(s.color,mix($ob,$ov,sat(1.4*t)),o); s.metal=o*0.95; s.rough=mix(0.44+0.12*man,0.30,o); s.color=mix(s.color,$fundo,smoothstep(0.2,1.0,vao));`, { preto: '#0f0c10', cinza: '#4c4453', vb: '#5c070d', vv: '#d11a22', ob: '#7a5123', ov: '#efc684', fundo: '#070406' }).phys({ clearcoat: 0.4, clearcoatRoughness: 0.3 }),
  carne: mat({ color: '#4a0d10', rough: 0.28 }).glsl('float n=fbm(P*60.0,3), vao=sat(CAV*1.2+(1.0-AO)*1.0); s.color=mix($a,$b,sat(0.5+n)); s.color=mix(s.color,$c,smoothstep(0.2,0.9,vao)); s.rough=0.26+0.1*n;', { a: '#4b0a10', b: '#8d1a20', c: '#0d0204' }).phys({ clearcoat: 0.7, clearcoatRoughness: 0.2 }),
  marfim: mat({ color: '#d9c39a', rough: 0.3 }).glsl('float n=fbm(vec3(P.x*90.0,P.y*30.0,P.z*90.0),4), b=fbm(P*22.0,3), vao=sat(CAV*1.3+(1.0-AO)*0.95); s.color=mix($a,$b,sat(0.45+0.6*n+0.3*EDGE)); s.color=mix(s.color,$c,sat(0.8*smoothstep(0.18,1.0,vao)+0.12*sat(b))); s.rough=sat(0.28+0.14*n+0.25*vao); s.metal=0.0; s.height+=0.00008*n;', { a: '#ffcf9e', b: '#fff1de', c: '#7c3216' }).phys({ clearcoat: 0.35, clearcoatRoughness: 0.25 }),
  olho: mat('glow', { color: '#ff2a08', power: 1.15 }), miolo: mat('glow', { color: '#ffb183', power: 1.5 }), brasa: mat('glow', { color: '#ff5a12', power: 0.7 }),
  ouro: ouroVelho(false), bronze: ouroVelho(false, { ouro: '#8a5836', claro: '#e2ab7c', cobre: '#5e2a18', fundo: '#150805' }), ouroOni: ouroVelho(true),
  chapa: laca('#0b090c', '#474049', '#b3a8b2', { rough: 0.44, metal: 0.12, coat: 0.16, fundo: '#040206', lasca: 1 }), ferro: laca('#0b090d', '#3e3740', '#a399a4', { rough: 0.38, metal: 0.3, coat: 0.3, fundo: '#040206' }), couro: laca('#0b090b', '#2e282e', '#746a74', { rough: 0.55, metal: 0.05, coat: 0.12 }),
  aco: laca('#4a4550', '#a79db0', '#efe6ec', { rough: 0.34, metal: 0.75, coat: 0.2, fundo: '#120e14' }),
  lilas: laca('#4b4358', '#8d81a0', '#cfc4de', { rough: 0.4, metal: 0.3, coat: 0.3, fundo: '#0c0a10' }),
  madeira: mat({ color: '#171216', rough: 0.6 }).glsl('float v=fbm(vec3(P.x*24.0,P.y*210.0,P.z*24.0),5), n=fbm(P*30.0,3), vao=sat(CAV*1.3+(1.0-AO)*0.7); s.color=mix($a,$b,sat(0.35+0.8*v+0.5*smoothstep(0.3,0.8,EDGE))); s.color=mix(s.color,$c,smoothstep(0.2,0.9,vao)); s.rough=sat(0.5+0.2*n); s.metal=0.0; s.height+=0.00022*v;', { a: '#0d0809', b: '#33201f', c: '#040203' }).phys({ clearcoat: 0.25, clearcoatRoughness: 0.35 }),
  corda: cordao('#96040f', '#f8141f', '#190106'), conta: mat({ color: '#0d0b10', rough: 0.08 }).glsl('float n=fbm(P*26.0,4), v=fbm(vec3(P.x*30.0,P.y*150.0,P.z*30.0),4); s.color=mix($a,$b,sat(0.25+0.6*v+0.3*n)); s.rough=sat(0.24+0.12*n+0.35*CAV); s.metal=0.0;', { a: '#0e0b11', b: '#3d3447' }).phys({ clearcoat: 0.55, clearcoatRoughness: 0.14 }),
  pano: tecido('#131113', '#6b6166', '#040304', { forca: 0.06 }), panoV: tecido('#8c040e', '#f2202b', '#140208', { sheen: '#ff4a48', fibra: 0.0018, forca: 0.1, lingua: 0.9, vinco: 1 }),
  // bordado: fio de seda vermelho em relevo; onde a trama da nuvem some (tom baixo) volta o pano
  bordado: mat({ color: '#a8121c', rough: 0.6 }).glsl(`
    float m=attr(tom), t=smoothstep(0.08,0.30,m), k=fine(0.0013), p=0.5+0.5*sin((S.x+S.y)*4300.0+3.0*noise(P*60.0)), p2=0.5+0.5*sin((S.x-S.y)*4300.0+3.0*noise(P*70.0)), n=fbm(P*46.0,3), vao=sat(CAV*1.25+(1.0-AO)*0.8);
    s.color=mix($a,$b,sat(0.05+1.0*smoothstep(0.25,0.85,m)+0.22*n)); s.color*=0.72+0.42*mix(0.5,p*p2,k); s.color=mix(s.color,$c,sat(0.75*smoothstep(0.22,0.75,EDGE)+0.45*smoothstep(0.80,0.98,m))); s.color=mix($pano,s.color,t); s.color=mix(s.color,$f,smoothstep(0.12,0.9,vao)*0.9);
    s.rough=mix(0.88,0.64,t); s.metal=0.0; s.height+=0.00016*p*p2*k*t;`, { a: '#7c040d', b: '#ee0f1c', c: '#ff4a50', pano: '#120e15', f: '#150206' }, { coords: 'uv' }).phys({ sheen: 0.18, sheenColor: '#ff5a55', sheenRoughness: 0.35 }),
  // cabelo: prata lilás, raiz e vãos escuros, cada mecha com seu tom e fios corridos
  cabelo: mat({ color: '#b5b2c8', rough: 0.42 }).glsl(`
    float f=fbm(vec3(ST.x*30.0,ST.y*1.6,1.0),4), f2=fbm(vec3(ST.x*95.0,ST.y*3.0,7.0),3), n=fbm(P*17.0,3), vao=sat(CAV*1.2+(1.0-AO)*1.05); s.color=mix($meio,$claro,sat(0.38+0.95*f+0.55*f2+0.35*EDGE)); s.color=mix(s.color,$sombra,sat(0.75*smoothstep(0.05,-0.35,f)+0.30*sat(n))); s.color=mix(s.color,$fundo,smoothstep(0.08,0.85,vao)); s.rough=sat(0.40+0.16*f2); s.metal=0.0; s.height+=0.00022*f+0.00008*f2;`, { claro: '#f1e8fa', meio: '#b5a7c9', sombra: '#5f5277', fundo: '#17111f' }).phys({ sheen: 0.35, sheenColor: '#cbbfd6', sheenRoughness: 0.35, double: true }).res(1.8),
};
