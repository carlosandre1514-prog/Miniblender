/** Biblioteca de materiais: cada item é uma camada GLSL. $nome vira uniform (controle deslizante na interface). */
import { FOLIAGE } from './foliage.ts';
import { REALISTAS } from './realistas.ts';

export type PV = number | string | [number, number, number] | boolean;
export interface PDef {
  v: PV;
  min?: number;
  max?: number;
  l?: string;
}
export interface Phys {
  clearcoat?: number;
  clearcoatRoughness?: number;
  sheen?: number;
  sheenColor?: string;
  sheenRoughness?: number;
  transmission?: number;
  ior?: number;
  thickness?: number;
  attenuationColor?: string;
  attenuationDistance?: number;
  iridescence?: number;
  iridescenceIOR?: number;
  anisotropy?: number;
  anisotropyRotation?: number;
  specularIntensity?: number;
  subsurface?: number;
  subsurfaceColor?: string;
  subsurfaceRadius?: number;
  emissiveIntensity?: number;
  double?: boolean;
  /** folhagem em cartões: a luz segue a copa, sem inverter no verso */ foliage?: boolean;
  alpha?: 'opaque' | 'cutout' | 'blend';
  dispersion?: number;
  /** pedra lapidada: quanto da luz do ambiente rebate nas facetas do fundo e volta (0,5 = joia) */ gem?: number;
  /** cor que a pedra deixa passar; sem ela, o tom vem da textura, ponto a ponto */ gemColor?: string;
  /** tamanho das facetas do fundo, em metros */ gemSize?: number;
  /** luz própria da pedra, para faiscar também no escuro */ gemGlow?: number;
  /** cor cheia: quanto o tom da textura enche a pedra inteira, por baixo dos cacos de luz */ gemFill?: number;
}
export interface LayerDef {
  id: string;
  l: string;
  cat: string;
  p: Record<string, PDef>;
  g: string;
  phys?: Phys;
  coords?: string;
}
/** detalhe miúdo que o sombreador desenha na hora, nítido em qualquer distância */
export interface Micro {
  /** 0 trama, 1 sarja, 2 tricô, 3 grão de couro, 4 poros, 5 fios */ kind: number;
  /** metros por repetição */ size: number;
  depth: number;
  /** cores dos dois fios, para o contraste */ a?: string;
  b?: string;
}
export const MICRO: Record<string, (p: Record<string, any>) => Micro> = {
  fabric: (p) => ({ kind: 0, size: p.size, depth: p.depth, a: p.color, b: p.color2 }),
  canvas: (p) => ({ kind: 0, size: p.size, depth: 0.9 }),
  denim: (p) => ({ kind: 1, size: p.size, depth: 0.8, a: p.color, b: p.light }),
  knit: (p) => ({ kind: 2, size: p.size, depth: p.depth }),
  leather: (p) => ({ kind: 3, size: p.size * 0.42, depth: 0.55 }),
  skin: (p) => ({ kind: 4, size: 0.0011 / p.scale, depth: p.pores }),
  hair: (p) => ({ kind: 5, size: 0.00042, depth: 1, a: p.color, b: p.tip }),
  real_skin: (p) => ({ kind: 4, size: 0.0011 / p.scale, depth: p.pores }),
  worn_leather: (p) => ({ kind: 3, size: p.size * 0.42, depth: 0.55 }),
  heavy_cloth: (p) => ({ kind: 0, size: p.size, depth: 0.8, a: p.color, b: p.weft }),
};
export const LAYERS: Record<string, LayerDef> = {};
const n = (v: number, min: number, max: number, l?: string): PDef => ({ v, min, max, l }),
  c = (v: string, l = 'Cor'): PDef => ({ v, l });
const def = (id: string, l: string, cat: string, p: Record<string, PDef>, g: string, phys?: Phys, coords?: string) => {
  LAYERS[id] = { id, l, cat, p, g, phys, coords };
};
const SC = n(1, 0.1, 10, 'Escala');

/* ---------- metais ---------- */
def(
  'steel',
  'Aço escovado',
  'Metal',
  { color: c('#b9bcc0'), rough: n(0.32, 0.05, 0.9, 'Rugosidade'), brush: n(0.5, 0, 1, 'Escovado'), scale: SC },
  `
  vec2 q=S*$scale; float b=fbm(vec3(q.x*14.0,q.y*900.0,1.0),4), m=fbm(P*$scale*9.0,4); s.color=$color*(1.0+0.10*m+0.10*b*$brush); s.rough=sat($rough+0.12*b*$brush+0.10*m); s.metal=1.0; s.height+=b*0.000012*$brush;`,
);
def(
  'metal',
  'Metal liso',
  'Metal',
  { color: c('#c9ccd1'), rough: n(0.22, 0.02, 0.9, 'Rugosidade'), wear: n(0.35, 0, 1, 'Uso'), scale: SC },
  `
  float m=fbm(P*$scale*7.0), f=fbm(P*$scale*60.0,3); s.color=$color*(1.0+0.05*m); s.rough=sat($rough+$wear*(0.16*m+0.05*f)); s.metal=1.0; s.rough=mix(s.rough,sat(s.rough+0.18),$wear*0.6*scratches(S*$scale*8.0,3.0,0.05));`,
);
def('chrome', 'Cromado', 'Metal', { color: c('#e6e8ea') }, `s.color=$color; s.rough=0.045+0.025*sat(fbm(P*12.0)); s.metal=1.0;`);
def(
  'gold',
  'Ouro',
  'Metal',
  { color: c('#ffc659'), rough: n(0.2, 0.02, 0.8, 'Rugosidade'), scale: SC },
  `float m=fbm(P*$scale*10.0); s.color=$color*(1.0+0.06*m); s.rough=sat($rough+0.10*m+0.05*fbm(P*$scale*90.0,3)); s.metal=1.0; s.height+=0.00003*m;`,
);
def(
  'copper',
  'Cobre com pátina',
  'Metal',
  {
    color: c('#d98e6b'),
    patina: c('#5fa58f', 'Pátina'),
    amount: n(0.35, 0, 1, 'Quantidade'),
    rough: n(0.32, 0.05, 0.9, 'Rugosidade'),
    scale: SC,
  },
  `
  float m=fbm(P*$scale*8.0), a=fbm(warp(P*$scale*5.0,0.6,1.7)); float k=smoothstep(0.62,0.38,1.0-$amount+0.35*a-0.45*CAV+0.35*EDGE-0.25*(1.0-AO)); s.color=mix($color*(0.85+0.25*m),ramp3($patina*0.55,$patina,$patina*1.35,sat(0.5+0.8*fbm(P*$scale*30.0))),k); s.metal=1.0-k; s.rough=mix(sat($rough+0.15*m),0.85,k); s.height+=k*0.00025*(1.0+0.6*noise(P*$scale*160.0));`,
);
def(
  'brass',
  'Latão envelhecido',
  'Metal',
  {
    color: c('#d8b25e'),
    dark: c('#4a3416', 'Oxidação'),
    amount: n(0.4, 0, 1, 'Oxidação'),
    rough: n(0.28, 0.03, 0.9, 'Rugosidade'),
    scale: SC,
  },
  `
  float a=fbm(P*$scale*9.0), k=sat($amount*(0.9*CAV*1.6+0.7*(1.0-AO)+0.45*sat(a+0.25))*(1.0-EDGE)); s.color=mix($color*(1.0+0.08*a),$dark,k*0.85); s.metal=1.0-0.35*k; s.rough=sat($rough+0.14*a+0.4*k);`,
);
def(
  'iron',
  'Ferro fundido',
  'Metal',
  { color: c('#3d3f42'), rough: n(0.55, 0.2, 1, 'Rugosidade'), grain: n(0.5, 0, 1, 'Granulado'), scale: SC },
  `
  float g=noise(P*$scale*520.0)*0.6+noise(P*$scale*210.0)*0.4, m=fbm(P*$scale*8.0); s.color=$color*(1.0+0.18*m+0.10*g)*(1.0+0.9*EDGE); s.metal=0.85; s.rough=sat($rough+0.12*m-0.22*EDGE); s.height+=$grain*0.00012*g;`,
);
def(
  'hammered',
  'Metal martelado',
  'Metal',
  {
    color: c('#c3a06a'),
    rough: n(0.28, 0.03, 0.9, 'Rugosidade'),
    size: n(0.02, 0.003, 0.1, 'Tamanho'),
    depth: n(0.5, 0, 1, 'Profundidade'),
  },
  `
  vec4 v=cells(P/$size); float d=v.x; s.color=$color*(0.92+0.16*v.w); s.metal=1.0; s.rough=sat($rough+0.08*fbm(P*40.0,3)); s.height+=$size*$depth*0.10*smoothstep(0.0,0.75,d*d); s.color*=mix(1.0,0.55,CAV);`,
);
def(
  'damascus',
  'Aço damasco',
  'Metal',
  { light: c('#c8ccd0', 'Claro'), dark: c('#4c5054', 'Escuro'), scale: SC, contrast: n(0.8, 0, 1, 'Contraste') },
  `
  vec3 q=warp(P*$scale*22.0,1.3,0.35); float w=sin((q.x*0.35+q.y+q.z*0.6+0.8*fbm(q*0.35,3))*9.0); w=smoothstep(-0.35,0.35,w); s.color=mix($light,mix($light,$dark,w),$contrast); s.metal=1.0; s.rough=mix(0.2,0.42,w); s.height-=w*0.00001;`,
);
def(
  'anodized',
  'Alumínio anodizado',
  'Metal',
  { color: c('#2f6fb3'), rough: n(0.34, 0.1, 0.7, 'Rugosidade') },
  `float g=noise(P*2600.0); s.color=$color*(1.0+0.05*g+0.04*fbm(P*6.0)); s.metal=1.0; s.rough=sat($rough+0.05*g); s.color=mix(s.color,vec3(0.75),EDGE*0.25);`,
);
def(
  'galvanized',
  'Aço galvanizado',
  'Metal',
  { color: c('#a9b0b5'), scale: SC },
  `vec4 v=cells(warp(P*$scale*26.0,0.35,1.1)); float t=v.w; s.color=$color*(0.78+0.44*t); s.metal=1.0; s.rough=0.36+0.22*fract(t*7.3); s.height+=0.00001*t;`,
);

/* ---------- pintura e plástico ---------- */
def(
  'paint',
  'Pintura',
  'Pintura',
  { color: c('#c8452f'), rough: n(0.38, 0.03, 1, 'Rugosidade'), orange: n(0.3, 0, 1, 'Casca de laranja'), vary: n(0.3, 0, 1, 'Variação') },
  `
  float m=fbm(P*5.0); s.color=tint($color,0.008*m*$vary,0.12*m*$vary,0.10*m*$vary); s.rough=sat($rough+0.07*m*$vary); s.metal=0.0; s.height+=$orange*0.000018*fbm(P*420.0,2);`,
);
def(
  'carpaint',
  'Pintura automotiva',
  'Pintura',
  { color: c('#8f1018'), flake: n(0.5, 0, 1, 'Flocos') },
  `
  vec3 h=hash3(floor(P*5200.0)); s.color=$color*(1.0+$flake*0.9*step(0.9,h.x)*h.y); s.metal=0.45; s.rough=0.38; s.coat=1.0;`,
  { clearcoat: 1, clearcoatRoughness: 0.03 },
);
def(
  'wornpaint',
  'Pintura descascada',
  'Pintura',
  {
    color: c('#3f7f86'),
    under: c('#8b8e90', 'Base'),
    rust: c('#6e3517', 'Ferrugem'),
    amount: n(0.45, 0, 1, 'Desgaste'),
    rough: n(0.5, 0.05, 1, 'Rugosidade'),
    scale: SC,
  },
  `
  float a=fbm(P*$scale*11.0,6), b=fbm(P*$scale*55.0,4), e=EDGE*1.5+0.40*a+0.20*b; float t=1.05-$amount*0.95, chip=smoothstep(t,t+0.035,e), rim=smoothstep(t-0.10,t,e)*(1.0-chip); float r=chip*smoothstep(-0.05,0.35,fbm(P*$scale*22.0+9.0)+0.25*(1.0-AO));
  vec3 pc=$color*(1.0+0.10*fbm(P*$scale*4.0)); s.color=mix(mix(pc,pc*0.75,rim),$under*(0.8+0.3*b),chip); s.color=mix(s.color,$rust*(0.7+0.8*sat(b+0.5)),r*0.85); s.metal=chip*(1.0-r); s.rough=mix($rough+0.08*a,mix(0.42,0.85,r),chip); s.height+=mix(0.00022,r*0.0001*(1.0+b),chip);`,
);
def(
  'plastic',
  'Plástico',
  'Plástico',
  { color: c('#e9e6df'), rough: n(0.35, 0.03, 1, 'Rugosidade'), grain: n(0.25, 0, 1, 'Textura') },
  `
  float g=noise(P*1500.0)*0.6+noise(P*720.0)*0.4; s.color=$color*(1.0+0.02*fbm(P*6.0)); s.metal=0.0; s.rough=sat($rough+0.05*fbm(P*18.0,3)+0.06*EDGE); s.height+=$grain*0.00004*g;`,
);
def(
  'rubber',
  'Borracha',
  'Plástico',
  { color: c('#1b1c1e'), rough: n(0.8, 0.3, 1, 'Rugosidade') },
  `float m=fbm(P*14.0); s.color=$color*(1.0+0.25*m)+0.012*sat(m); s.rough=sat($rough+0.10*m); s.metal=0.0; s.height+=0.00003*noise(P*900.0);`,
);
def(
  'carbon',
  'Fibra de carbono',
  'Plástico',
  { color: c('#16181b'), size: n(0.004, 0.001, 0.02, 'Trama') },
  `
  vec2 q=S/$size, i=floor(q); float o=mod(i.x+i.y*1.0,4.0)<2.0?1.0:0.0; vec2 f=fract(q)-0.5; float a=o>0.5?f.x:f.y, h=cos(a*3.14159); s.color=$color*(o>0.5?2.6:0.9)*(0.55+0.6*h); s.rough=0.32; s.metal=0.25; s.height+=$size*0.03*h; s.coat=1.0;`,
  { clearcoat: 1, clearcoatRoughness: 0.05 },
  'st',
);
def(
  'glow',
  'Luz emissiva',
  'Efeito',
  { color: c('#7fe9ff'), power: n(4, 0, 30, 'Intensidade') },
  `s.color=$color*0.4; s.emit=$color*$power; s.rough=0.4; s.metal=0.0;`,
);

/* ---------- vidro e líquidos ---------- */
def(
  'glass',
  'Vidro',
  'Vidro',
  { color: c('#ffffff'), rough: n(0.02, 0, 0.7, 'Rugosidade') },
  `s.color=$color; s.rough=$rough; s.metal=0.0;`,
  { transmission: 1, ior: 1.5, thickness: 0.01, specularIntensity: 1 },
);
def(
  'frosted',
  'Vidro jateado',
  'Vidro',
  { color: c('#eef6f5'), rough: n(0.45, 0.1, 0.8, 'Rugosidade') },
  `s.color=$color; s.rough=sat($rough+0.06*fbm(P*30.0)); s.metal=0.0; s.height+=0.00002*noise(P*1800.0);`,
  { transmission: 1, ior: 1.45, thickness: 0.02 },
);
def('liquid', 'Líquido', 'Vidro', { color: c('#a03a18') }, `s.color=$color; s.rough=0.03; s.metal=0.0;`, {
  transmission: 1,
  ior: 1.33,
  thickness: 0.05,
  attenuationColor: '#a03a18',
  attenuationDistance: 0.04,
});
def('gem', 'Gema', 'Vidro', { color: c('#1f9d6b') }, `s.color=$color; s.rough=0.02; s.metal=0.0;`, {
  transmission: 1,
  ior: 1.77,
  thickness: 0.02,
  attenuationColor: '#1f9d6b',
  attenuationDistance: 0.02,
  dispersion: 2,
});

// esmeralda, rubi, safira... A textura já traz os rebates de dentro como numa foto de estúdio; ao vivo, o `gem` faz os cacos de luz andarem.
// Com as máscaras rim e ridge (gemcut, chisel), as arestas ganham o fio claro da lapidação. Com mesh em 1, o tom vem das cores da malha: uma pedra só pode ir do roxo ao azul
// Com fill acima de zero a cor enche a faceta inteira, como cristal aceso por dentro, e os cacos de luz só passam por cima. A curva de cinema puxa o azul para o verde e o roxo para o rosa: a raiz desfaz parte disso, para a cor da tela ser a pedida. A textura guarda o tom a 0,36 e o fio das arestas no canal de metal: assim o fio não suja a cor quando a imagem encolhe. O sombreador ao vivo conta com isso
def(
  'jewel',
  'Pedra lapidada',
  'Vidro',
  {
    color: c('#0fc92a'),
    size: n(0.006, 0.0005, 0.2, 'Tamanho da faceta'),
    glow: n(1, 0, 3, 'Luz própria'),
    edge: n(0.7, 0, 1, 'Fio das arestas'),
    mesh: n(0, 0, 1, 'Cor da malha'),
    fill: n(0, 0, 2, 'Cor cheia'),
  },
  `
  vec3 tom=mix($color,VC,$mesh); float le=attr('rim'), lr=abs(attr('ridge')), tem=step(1e-5,abs(le)+lr), lado=0.5+0.5*dot(N,normalize(vec3(-0.34,0.80,(N.z<0.0?-1.0:1.0)*0.50))), pe=0.50, L[3]; vec3 D[3], g=vec3(0.0); gmTraca((P-N*2e-5)/$size,-N,D,L);
  for(int i=0;i<3;i++){ g+=pe*gmTinta(tom,L[i])*gmEstudio(vec3(D[i].xy,N.z<0.0?-D[i].z:D[i].z)); pe*=0.66; }
  float fio=tem*max(line(lr*0.001,0.00020),0.85*line(le*0.001,0.00016))*step(-0.05,le)*(0.35+0.65*lado); vec3 pura=tom/max(max(tom.r,max(tom.g,tom.b)),1e-3), clara=mix(pura,vec3(1.0),0.42); g*=0.40+0.85*lado;
  s.color=mix(tom*(0.25+0.95*lado),clara,fio*$edge); s.emit=mix(g,clara,fio*$edge)*$glow; s.rough=0.04; s.metal=0.0;
  if($fill>0.0){ vec3 y=min(tom,vec3(0.90)), A=2.51-2.43*y, B=0.03-0.59*y, luz=(sqrt(B*B+0.56*A*y)-B)/(2.0*A); float m=max(luz.r,max(luz.g,luz.b)), v=min(1.0,m/0.9);
    vec3 q=mix(pura,luz/max(m,1e-3),0.45); s.metal=fio*$edge; s.color=q*0.36*v; s.emit=mix(q*($fill*(0.80+0.30*N.y)+0.5*min(dot(g,vec3(0.30,0.45,0.25)),1.2)),mix(q,vec3(1.0),0.25)*1.4,s.metal)*max(v,0.4*s.metal)*$glow; }`,
  { gem: 0.35, ior: 1.58, clearcoat: 0.7, clearcoatRoughness: 0.02, specularIntensity: 0.15 },
);

/* ---------- cerâmica ---------- */
def(
  'porcelain',
  'Porcelana',
  'Cerâmica',
  { color: c('#f2efe8'), rough: n(0.12, 0.02, 0.6, 'Rugosidade') },
  `float m=fbm(P*8.0); s.color=$color*(1.0+0.02*m); s.rough=sat($rough+0.04*m); s.metal=0.0; s.height+=0.00004*fbm(P*24.0,3);`,
  { clearcoat: 0.6, clearcoatRoughness: 0.04 },
);
def(
  'glaze',
  'Esmalte cerâmico',
  'Cerâmica',
  {
    color: c('#7fae9b'),
    pool: c('#2f6d63', 'Acúmulo'),
    body: c('#b98d63', 'Barro'),
    crackle: n(0.35, 0, 1, 'Craquelê'),
    size: n(0.02, 0.004, 0.08, 'Tamanho'),
    edge: n(0.6, 0, 1, 'Borda aparente'),
  },
  `
  float m=fbm(P*9.0), sp=fbm(P*140.0,3); float pool=sat(CAV*1.5+(1.0-AO)*0.6-CURV*0.8+0.2*m); s.color=mix($color,$pool,pool*0.85); s.color*=1.0+0.05*m; s.color=mix(s.color,$body,sat(EDGE*1.6+0.25*m*EDGE)*$edge); s.color*=1.0-0.30*step(0.62,sp)*0.5;
  vec4 v=cells(warp(P/$size,0.3,1.3)); float ck=smoothstep(0.035,0.0,v.z)*$crackle; s.color*=1.0-0.55*ck; s.rough=0.10+0.05*m+0.25*EDGE*$edge; s.metal=0.0; s.height+=0.0003*pool+0.00006*fbm(P*40.0,3)-0.00001*ck; s.coat=1.0-0.7*EDGE*$edge;`,
  { clearcoat: 0.8, clearcoatRoughness: 0.05 },
);
def(
  'terracotta',
  'Terracota',
  'Cerâmica',
  { color: c('#b9623d'), pale: c('#d9a581', 'Eflorescência'), amount: n(0.4, 0, 1, 'Manchas'), scale: SC },
  `
  float a=fbm(P*$scale*7.0), g=noise(P*$scale*380.0), p=smoothstep(0.05,0.6,a+0.3*fbm(P*$scale*40.0,3)+0.2*(1.0-BB.y)-0.15); s.color=$color*(1.0+0.16*fbm(P*$scale*20.0)+0.06*g); s.color=mix(s.color,$pale,p*$amount*0.8); s.rough=sat(0.86+0.08*a); s.metal=0.0; s.height+=0.00010*g+0.0002*fbm(P*$scale*60.0,3);`,
);
def(
  'clay',
  'Argila crua',
  'Cerâmica',
  { color: c('#a98d78'), prints: n(0.3, 0, 1, 'Marcas') },
  `float a=fbm(P*12.0); s.color=$color*(1.0+0.08*a); s.rough=sat(0.78+0.08*a); s.metal=0.0; s.height+=$prints*0.0006*fbm(P*30.0,4)+0.00004*noise(P*600.0);`,
);

/* ---------- pedra e construção ---------- */
def(
  'marble',
  'Mármore',
  'Pedra',
  { color: c('#efece6'), vein: c('#6f7178', 'Veios'), amount: n(0.55, 0, 1, 'Veios'), rough: n(0.14, 0.02, 0.8, 'Rugosidade'), scale: SC },
  `
  vec3 q=P*$scale*5.0; vec3 w=q+1.1*vec3(fbm(q*0.8),fbm(q*0.8+7.1),fbm(q*0.8+3.3)); float v1=1.0-abs(noise(w*0.9)*1.6), v2=1.0-abs(noise(w*2.3+4.0)*1.6), v3=1.0-abs(noise(w*5.1+8.0)*1.6); float v=pow(sat(v1),14.0)+0.45*pow(sat(v2),18.0)+0.25*pow(sat(v3),20.0), cl=sat(0.5+0.7*fbm(q*0.6+2.0)); s.color=$color*(0.94+0.08*cl)*(1.0+0.02*noise(P*900.0)); s.color=mix(s.color,mix($vein,$vein*1.5,cl),sat(v*$amount*(0.4+0.9*cl))); s.color=mix(s.color,$color*0.86,0.35*sat(fbm(w*0.7))); s.rough=sat($rough+0.05*fbm(P*30.0,3)); s.metal=0.0;`,
  { clearcoat: 0.25, clearcoatRoughness: 0.1 },
);
def(
  'granite',
  'Granito',
  'Pedra',
  {
    color: c('#8d8a86'),
    dark: c('#2b2a2c', 'Grão escuro'),
    light: c('#d9d4cb', 'Grão claro'),
    size: n(0.006, 0.001, 0.05, 'Grão'),
    rough: n(0.3, 0.05, 1, 'Rugosidade'),
  },
  `
  vec4 v=cells(warp(P/$size,0.4,1.7)), w=cells(P/$size*0.55+5.0); vec3 k=$color*(0.8+0.4*v.w); k=mix(k,$dark,step(0.72,fract(v.w*13.7))); k=mix(k,$light,step(0.78,fract(w.w*17.3))); s.color=k*(1.0+0.08*fbm(P*8.0)); s.rough=sat($rough+0.18*fract(v.w*5.1)-0.05); s.metal=0.0; s.height-=0.00001*v.w;`,
);
def(
  'concrete',
  'Concreto',
  'Pedra',
  { color: c('#9b9994'), pores: n(0.5, 0, 1, 'Poros'), stains: n(0.5, 0, 1, 'Manchas'), scale: SC },
  `
  float a=fbm(P*$scale*2.6,6), b=fbm(P*$scale*26.0,4), g=noise(P*$scale*700.0); vec4 v=cells(P*$scale*38.0); float r=0.07+0.20*fract(v.w*9.1), po=smoothstep(r,r*0.55,v.x)*step(0.62,v.w)*$pores; s.color=$color*(1.0+0.16*a*$stains+0.07*b+0.05*g); s.color*=1.0-0.45*po; s.color*=1.0-0.22*$stains*smoothstep(0.1,0.7,fbm(vec3(P.x*7.0,P.y*1.2,P.z*7.0)*$scale))*sat(1.0-abs(N.y)*1.4); s.rough=sat(0.86+0.08*b); s.metal=0.0; s.height+=0.00025*b+0.00006*g-0.0014/$scale*po;`,
);
def(
  'rock',
  'Rocha',
  'Pedra',
  { color: c('#7d7468'), dark: c('#3a342e', 'Fendas'), light: c('#b4a892', 'Topo'), relief: n(0.5, 0, 1, 'Relevo'), scale: SC },
  `
  vec3 q=warp(P*$scale*4.0,0.5,1.2); float r=ridge(q,6), b=fbm(P*$scale*24.0,5), g=noise(P*$scale*420.0); float cr=pow(sat(1.0-abs(fbm(q*1.3+3.0,5))*3.2),6.0); s.color=mix($color*(0.85+0.4*b),$light*(0.9+0.2*b),sat(N.y*0.55+0.35*b+0.5*EDGE)); s.color=mix(s.color,$dark,sat(cr*0.8+CAV*0.9+0.5*(1.0-AO))); s.color*=1.0+0.07*g; s.rough=sat(0.88+0.08*b); s.metal=0.0; s.height+=$relief*(0.006*r+0.0022*b+0.00025*g-0.003*cr)/$scale;`,
);
def(
  'sandstone',
  'Arenito',
  'Pedra',
  { color: c('#c9a26f'), band: c('#a5713f', 'Camadas'), scale: SC, erosion: n(0.5, 0, 1, 'Erosão') },
  `
  float y=P.y*$scale*38.0+1.6*fbm(P*$scale*4.0), l=fbm(vec3(0.3,y,0.7),4), g=noise(P*$scale*850.0); s.color=mix($color,$band,sat(0.5+0.9*l))*(1.0+0.10*g+0.10*fbm(P*$scale*12.0)); s.rough=0.93; s.metal=0.0; s.height+=$erosion*(0.0022*l+0.0008*fbm(P*$scale*30.0,4))/$scale+0.00012*g;`,
);
def(
  'brick',
  'Tijolos',
  'Construção',
  {
    color: c('#9c4a33'),
    mortar: c('#b9b2a6', 'Argamassa'),
    w: n(0.21, 0.02, 1, 'Largura'),
    h: n(0.065, 0.01, 0.6, 'Altura'),
    gap: n(0.01, 0.001, 0.05, 'Junta'),
    wear: n(0.5, 0, 1, 'Desgaste'),
  },
  `
  vec2 q=S+$wear*0.0035*vec2(noise(P*60.0),noise(P*60.0+9.0)); vec4 b=bricks(q,vec2($w,$h),$gap); float a=fbm(P*38.0,5), g=noise(P*620.0), k=smoothstep(-0.0008,0.0022+0.002*$wear*sat(a+0.3),b.z); vec3 bc=tint($color,0.015*(b.w-0.5),0.2*(fract(b.w*7.0)-0.5),0.5*(fract(b.w*13.0)-0.55)); bc*=1.0+0.22*a+0.07*g; vec3 mc=$mortar*(0.9+0.16*fbm(P*90.0,3)+0.08*g); s.color=mix(mc,bc,k); s.rough=mix(0.95,0.86+0.08*a,k); s.metal=0.0; s.height+=mix(-0.0045+0.0006*g,0.0008*a+0.0012*(b.w-0.5)+0.00015*g-$wear*0.002*smoothstep(0.35,0.7,fbm(P*24.0+b.w*20.0)),k);`,
  undefined,
  'box',
);
def(
  'tiles',
  'Azulejos',
  'Construção',
  {
    color: c('#dfe7e4'),
    grout: c('#8f8a80', 'Rejunte'),
    size: n(0.1, 0.01, 1, 'Tamanho'),
    gap: n(0.003, 0.0005, 0.02, 'Junta'),
    vary: n(0.3, 0, 1, 'Variação'),
    rough: n(0.12, 0.02, 1, 'Rugosidade'),
  },
  `
  vec2 q=S/$size, i=floor(q), f=fract(q); vec2 e=min(f,1.0-f)*$size; float d=min(e.x,e.y)-$gap*0.5, k=smoothstep(0.0,0.0012,d), id=hash(i+0.5); s.color=mix($grout*(0.9+0.2*fbm(P*80.0,3)),tint($color,0.0,0.0,$vary*(id-0.5)*0.5),k); s.rough=mix(0.9,$rough+0.04*fbm(P*20.0,3),k); s.metal=0.0; s.height+=-0.0016*(1.0-smoothstep(0.0,0.003,d))+k*0.0006*(id-0.5)*(f.x-0.5);`,
  undefined,
  'box',
);
def(
  'plaster',
  'Reboco',
  'Construção',
  { color: c('#e6dccb'), relief: n(0.4, 0, 1, 'Relevo'), age: n(0.3, 0, 1, 'Idade') },
  `
  float a=fbm(P*9.0,6), g=noise(P*480.0); float cr=pow(sat(1.0-abs(fbm(warp(P*3.0,0.5,1.5),6))*5.0),10.0)*$age; s.color=$color*(1.0+0.05*a+0.02*g); s.color=mix(s.color,$color*vec3(0.62,0.55,0.45),$age*sat(0.6*fbm(P*2.0)+0.5*(1.0-AO)+0.3*(1.0-BB.y)-0.15)); s.color*=1.0-0.45*cr; s.rough=0.92; s.metal=0.0; s.height+=$relief*0.0011*a+0.00006*g-0.0012*cr;`,
);
def(
  'rooftile',
  'Telhas',
  'Construção',
  { color: c('#a5533a'), w: n(0.18, 0.03, 0.6, 'Largura'), h: n(0.28, 0.03, 1, 'Altura') },
  `
  vec2 q=S/vec2($w,$h); float r=floor(q.y); q.x+=0.5*mod(r,2.0); vec2 i=vec2(floor(q.x),r), f=fract(q); float id=hash(i+0.5), arc=sqrt(max(0.0,1.0-pow(abs(f.x*2.0-1.0),2.0))), lip=f.y; float a=fbm(P*30.0,4); s.color=tint($color,0.02*(id-0.5),0.0,0.5*(fract(id*9.0)-0.5))*(1.0+0.18*a)*(0.6+0.4*smoothstep(0.0,0.10,f.y)); s.rough=0.88; s.metal=0.0; s.height+=$w*0.10*arc+$h*0.05*(1.0-lip);`,
  undefined,
  'box',
);

/* ---------- madeira ---------- */
def(
  'wood',
  'Madeira',
  'Madeira',
  {
    color: c('#a9774a'),
    dark: c('#5e381b', 'Veio'),
    rough: n(0.5, 0.05, 1, 'Rugosidade'),
    scale: SC,
    ring: n(0.006, 0.001, 0.05, 'Largura dos anéis'),
    axis: n(-1, -1, 2, 'Eixo do veio (-1=maior lado 0=x 1=y 2=z)'),
    knots: n(0.3, 0, 1, 'Nós'),
    contrast: n(0.55, 0, 1, 'Contraste'),
  },
  `
  float ax=$axis<-0.5?(SZ.x>=SZ.y&&SZ.x>=SZ.z?0.0:(SZ.y>=SZ.z?1.0:2.0)):$axis; vec3 q=(ax<0.5?P.yxz:(ax<1.5?P.xyz:P.xzy))*$scale; q+=vec3(0.0,SEED*3.7,0.0); vec4 kv=cells(vec3(q.x*2.7+3.0,q.y*1.4,q.z*2.7)); float kd=kv.x+0.05*noise(q*22.0), kn=smoothstep(0.30,0.02,kd)*step(0.72,kv.w)*$knots;
  vec2 c0=q.xz+vec2(0.085,0.052)+0.022*vec2(noise(vec3(q.x*2.5,q.y*1.1,q.z*2.5)),noise(vec3(q.x*2.5,q.y*1.1,q.z*2.5)+5.0))+0.0016*vec2(fbm(vec3(q.x*30.0,q.y*4.0,q.z*30.0),3),fbm(vec3(q.x*30.0,q.y*4.0,q.z*30.0)+4.0,3)); float rad=length(c0)+0.05*kn*kn; float r=rad/$ring+0.9*noise(vec3(rad*55.0,1.0,q.y*0.4))+kn*3.0, id=floor(r), f=r-id; float late=pow(f,2.6)*smoothstep(1.0,0.90,f)*(0.35+0.75*hash(id+3.0));
  vec3 fb=vec3(q.x*760.0,q.y*11.0,q.z*760.0); float fib=noise(fb)*0.6+noise(fb*0.37+9.0)*0.6, pore=smoothstep(0.38,0.72,noise(vec3(q.x*1050.0,q.y*26.0,q.z*1050.0)))*(1.0-0.6*f), tone=fbm(vec3(q.x*7.0,q.y*1.1,q.z*7.0),4), band=noise(vec3(rad*21.0,2.0,3.0));
  vec3 w=$color*(1.0+0.16*tone+0.13*band); w=mix(w,$dark,late*$contrast); w=mix(w,$dark*0.55,sat(kn*1.25)); w*=1.0+0.11*fib; w*=1.0-0.38*pore*$contrast; s.color=w; s.rough=sat($rough+0.10*late+0.10*pore-0.05*tone+0.03*fib); s.metal=0.0; s.height+=(0.00004*fib-0.00013*pore+0.00005*late)/$scale;`,
);
def(
  'planks',
  'Tábuas',
  'Madeira',
  {
    color: c('#9a6b42'),
    dark: c('#4e2f18', 'Veio'),
    w: n(0.12, 0.02, 0.5, 'Largura'),
    len: n(1.2, 0.1, 5, 'Comprimento'),
    gap: n(0.003, 0.0005, 0.02, 'Fresta'),
    rough: n(0.55, 0.05, 1, 'Rugosidade'),
    wear: n(0.4, 0, 1, 'Desgaste'),
    turn: n(0, 0, 1, 'Deitar (0 em pé, 1 deitada)'),
  },
  `
  vec2 q=$turn>0.5?S:S.yx; q=q.yx; float col=floor(q.x/$w), sh=hash(col+3.0)*$len, seg=floor((q.y+sh)/$len); vec2 f=vec2(fract(q.x/$w),fract((q.y+sh)/$len)); float id=hash(vec2(col,seg)+0.5); vec2 e=vec2(min(f.x,1.0-f.x)*$w,min(f.y,1.0-f.y)*$len); float d=min(e.x,e.y)-$gap*0.5, k=smoothstep(0.0,0.0014,d);
  vec3 g=vec3(q.x+id*9.0,q.y,id*17.0); vec2 c0=vec2((f.x-0.5)*$w+0.10*(id-0.5),0.022+0.05*fract(id*5.3))+vec2(0.018*noise(vec3(g.x*2.0,g.y*1.3,g.z)),0.02*noise(vec3(g.y*0.9,g.z,2.0))); float rad=length(c0)+0.0012*fbm(vec3(g.x*30.0,g.y*4.0,g.z),3), r=rad/0.0052+0.8*noise(vec3(rad*60.0,g.z,1.0)), ri=floor(r), rf=r-ri, late=pow(rf,2.6)*smoothstep(1.0,0.9,rf)*(0.35+0.75*hash(ri+id*31.0));
  float fib=noise(vec3(g.x*760.0,g.y*11.0,g.z))*0.6+noise(vec3(g.x*280.0,g.y*5.0,g.z))*0.6, pore=smoothstep(0.38,0.72,noise(vec3(g.x*1050.0,g.y*26.0,g.z)));
  vec3 bc=tint($color,0.012*(id-0.5),0.0,0.42*(fract(id*7.7)-0.5)); bc=mix(bc*(1.0+0.14*fbm(vec3(g.x*7.0,g.y*1.1,g.z),4)),$dark,late*0.55)*(1.0+0.11*fib)*(1.0-0.34*pore); bc=mix(bc,bc*0.55,$wear*sat(fbm(P*6.0)+0.15)*0.6); s.color=mix($dark*0.10,bc,k); s.rough=mix(0.95,sat($rough+0.10*late+0.15*$wear*fbm(P*9.0)),k); s.metal=0.0; s.height+=mix(-0.004,0.00005*fib-0.00014*pore+0.0009*(id-0.5)-0.0012*$wear*smoothstep(0.004,0.0,d),smoothstep(0.0,0.0025,d));`,
  undefined,
  'box',
);
def(
  'bark',
  'Casca de árvore',
  'Madeira',
  { color: c('#75614c'), dark: c('#231810', 'Fendas'), depth: n(0.5, 0, 1, 'Profundidade'), scale: SC, moss: n(0.2, 0, 1, 'Musgo') },
  `
  vec3 P=attr('bk')>0.5?vec3(attr('bx'),attr('by'),attr('bz')):P;
  vec3 q=vec3(P.x,P.y*0.24,P.z)*$scale*34.0; q+=0.55*vec3(fbm(q*0.9,4),0.4*fbm(q*0.9+5.0,3),fbm(q*0.9+9.0,4)); vec4 v=cells(q); float pl=smoothstep(0.02,0.24,v.z), b=fbm(vec3(P.x,P.y*0.30,P.z)*$scale*95.0,5), f2=fbm(P*$scale*320.0,3), cr=pow(sat(1.0-abs(fbm(vec3(P.x,P.y*0.18,P.z)*$scale*70.0+7.0,4))*2.6),5.0);
  float top=pl*(1.0-0.75*cr); vec3 pc=mix($color*vec3(0.72,0.60,0.50),$color*(0.85+0.45*v.w),smoothstep(-0.35,0.45,b+0.25*f2)); s.color=mix($dark,pc,top)*(1.0+0.22*f2); s.rough=0.95; s.metal=0.0; s.height+=$depth*(0.011*pl-0.004*cr*pl+0.0034*b+0.0009*f2)/$scale; float mo=smoothstep(0.40,0.70,fbm(P*$scale*9.0,5)+0.40*N.y+0.32)*$moss*smoothstep(0.2,0.8,top); s.color=mix(s.color,vec3(0.10,0.15,0.03)*(0.8+0.8*sat(f2+0.4)),mo); s.height+=mo*0.0015;`,
);
def(
  'fabric',
  'Tecido',
  'Tecido',
  {
    color: c('#5d7490'),
    color2: c('#48597a', 'Trama'),
    size: n(0.0016, 0.0003, 0.02, 'Fio'),
    depth: n(0.6, 0, 1, 'Relevo'),
    fuzz: n(0.4, 0, 1, 'Desfiado'),
  },
  `
  vec2 q=S/$size+0.12*vec2(noise(P*90.0),noise(P*90.0+3.0)); float fk=fine($size); vec2 w=mix(vec2(0.313,0.5),weave(q),fk); float fr=fk*(noise(vec3(q*vec2(7.0,1.5),1.0))*0.5+noise(vec3(q*vec2(1.5,7.0),4.0))*0.5); s.color=mix($color,$color2,w.y)*(0.72+0.28*(w.x*0.5+0.5))*(1.0+0.16*fr)*(1.0+0.08*fbm(P*14.0)); s.rough=0.92; s.metal=0.0; s.height+=$size*0.30*$depth*w.x+$size*0.05*$fuzz*fr;`,
  { sheen: 0.5, sheenColor: '#8fa3c0', sheenRoughness: 0.6 },
  'uv',
);
def(
  'denim',
  'Jeans',
  'Tecido',
  { color: c('#2e4a73'), light: c('#b9c4d4', 'Fio claro'), size: n(0.0014, 0.0003, 0.01, 'Fio'), wash: n(0.4, 0, 1, 'Lavagem') },
  `
  vec2 q=S/$size; float fk=fine($size), t=fract((q.x+q.y*0.5)/3.0), tw=mix(0.34,smoothstep(0.62,0.70,t),fk), y=fract(q.x)-0.5, fr=fk*noise(vec3(q.x*3.0,q.y*0.5,2.0)), sl=0.6*noise(vec3(floor(q.x*0.5)*0.7,q.y*0.012,1.0))+0.7*noise(vec3(q.x*0.09,q.y*0.006,4.0)); float h=mix(0.637,cos(y*3.14159),fk)*(1.0-tw*0.7); float w=$wash*sat(0.35+EDGE*1.4+0.7*fbm(P*7.0)-CAV); s.color=mix($color*(0.82+0.42*sl),$light,sat(tw*0.75+w*0.45))*(0.72+0.28*h)*(1.0+0.15*fr); s.rough=0.93; s.metal=0.0; s.height+=$size*0.32*h;`,
  { sheen: 0.3, sheenColor: '#8fa3c0', sheenRoughness: 0.7 },
  'uv',
);
def(
  'knit',
  'Tricô',
  'Tecido',
  { color: c('#c9b79c'), size: n(0.008, 0.002, 0.04, 'Ponto'), depth: n(0.7, 0, 1, 'Relevo') },
  `
  vec2 q=S/$size; q.y*=1.25; float cx=fract(q.x)-0.5, sg=sign(cx); float y=fract(q.y-abs(cx)*0.95); float a=abs(abs(cx)-0.25)/0.25, st=sqrt(max(0.0,1.0-a*a)); float loop=st*(0.65+0.35*sin(y*3.14159)); float fb=noise(vec3((q.x*sg+q.y*0.8)*9.0,(q.y-abs(cx))*3.0,1.0)); float fk=fine($size*0.5); loop=mix(0.52,loop,fk); fb*=fk; s.color=$color*(0.38+0.66*loop)*(1.0+0.14*fb)*(1.0+0.06*fbm(P*10.0)); s.rough=0.95; s.metal=0.0; s.height+=$size*0.34*$depth*loop+$size*0.03*fb;`,
  { sheen: 0.8, sheenColor: '#e8dcc6', sheenRoughness: 0.55 },
  'uv',
);
def(
  'velvet',
  'Veludo',
  'Tecido',
  { color: c('#5b1224') },
  `float m=fbm(P*11.0), f=noise(P*1300.0); s.color=$color*(0.85+0.22*m+0.10*f); s.rough=0.95; s.metal=0.0; s.height+=0.00005*f+0.0004*m;`,
  { sheen: 1, sheenColor: '#d0607a', sheenRoughness: 0.35 },
);
def(
  'silk',
  'Seda',
  'Tecido',
  { color: c('#c7a6b4'), rough: n(0.36, 0.1, 0.8, 'Brilho') },
  `float w=noise(vec3(S.x*2600.0,S.y*300.0,1.0)); s.color=$color*(1.0+0.05*w+0.05*fbm(P*9.0)); s.rough=sat($rough+0.05*w); s.metal=0.12; s.height+=0.000008*w;`,
  { sheen: 0.7, sheenColor: '#ffffff', sheenRoughness: 0.3 },
  'uv',
);
def(
  'leather',
  'Couro',
  'Tecido',
  {
    color: c('#6f4128'),
    dark: c('#2e170d', 'Sulcos'),
    size: n(0.0032, 0.0008, 0.03, 'Grão'),
    rough: n(0.46, 0.1, 1, 'Rugosidade'),
    wear: n(0.4, 0, 1, 'Uso'),
  },
  `
  vec3 q=warp(P/$size,0.45,0.7); vec4 v=cells(q), w=cells(q*0.31+7.0); float k1=fine($size*1.2), k2=fine($size*3.2), g=mix(0.86,smoothstep(0.0,0.20,v.z),k1), g2=mix(0.93,smoothstep(0.0,0.07,w.z),k2), a=fbm(P*9.0), h=g*(0.55+0.45*g2); s.color=mix(mix($color,$dark,0.62),$color*(1.0+0.12*(v.w-0.5)*k1),h); s.color=mix(s.color,$color*1.55+0.025,$wear*sat(EDGE*1.3+0.30*a)*0.55); s.color*=(1.0+0.14*a)*mix(1.0,0.62,CAV*0.8); s.rough=sat($rough+0.16*(1.0-h)+0.08*a-0.12*$wear*EDGE); s.metal=0.0; s.height+=$size*(0.10*g+0.05*g2+0.018*noise(P/$size*5.0)*fine($size*0.4));`,
);
def(
  'canvas',
  'Lona',
  'Tecido',
  { color: c('#8a7f62'), size: n(0.0022, 0.0005, 0.02, 'Fio'), dirt: n(0.4, 0, 1, 'Sujeira') },
  `
  float fk=fine($size); vec2 w=mix(vec2(0.313,0.5),weave(S/$size),fk); float a=fbm(P*5.0,6); s.color=$color*(0.70+0.30*(w.x*0.5+0.5))*(1.0+0.12*fk*noise(vec3(S/$size*4.0,1.0))); s.color=mix(s.color,s.color*vec3(0.5,0.42,0.32),$dirt*sat(a+0.6*(1.0-AO)+0.4*CAV)); s.rough=0.94; s.metal=0.0; s.height+=$size*0.28*w.x+0.0004*a;`,
  undefined,
  'uv',
);

/* ---------- orgânicos ---------- */
def(
  'skin',
  'Pele',
  'Orgânico',
  {
    color: c('#c99b80'),
    blood: c('#a8483a', 'Rubor'),
    flush: n(0.4, 0, 1, 'Rubor'),
    pores: n(0.5, 0, 1, 'Poros'),
    freckles: n(0.0, 0, 1, 'Sardas'),
    oil: n(0.4, 0, 1, 'Oleosidade'),
    scale: SC,
  },
  `
  vec3 q=P*$scale; float a=fbm(q*18.0,4), m=fbm(q*70.0,4), blot=fbm(q*7.0+3.0,3); vec4 v=cells(q*900.0), v2=cells(q*420.0); float lip=attr('lip'), ck=attr('cheek'), ns=attr('nose'), er=attr('ear'), ey=attr('eye'), fl=sat(0.10+0.55*ck+0.55*ns+0.7*er+0.45*CAV+0.20*blot)*$flush;
  s.color=$color*(1.0+0.05*a+0.05*m); s.color=mix(s.color,s.color*($blood/max(luma($blood),0.05))*luma($color)*1.35,fl*0.55); s.color=tint(s.color,0.0,0.10*blot,0.0); s.color=mix(s.color,s.color*vec3(0.80,0.72,0.74),ey*0.35); s.color=mix(s.color,mix($blood*0.95,$color*vec3(0.92,0.55,0.50),0.55),smoothstep(0.12,0.42,lip)*0.85);
  vec4 fv=cells(q*210.0+3.0); float fk=smoothstep(0.34,0.12,fv.x)*step(0.55,fv.w)*smoothstep(-0.2,0.4,blot+0.8*(ck+ns))*$freckles; s.color=mix(s.color,s.color*vec3(0.62,0.42,0.30),fk*0.8); s.rough=sat(0.56-0.20*$oil*(0.3+ns+0.3*ck)+0.06*m-0.14*smoothstep(0.1,0.4,lip)); s.metal=0.0;
  s.height+=$pores*(0.00008*mix(0.75,smoothstep(0.0,0.45,v.x),fine(0.0011/$scale))+0.00007*mix(0.6,smoothstep(0.0,0.28,v2.z),fine(0.0022/$scale)))/$scale*(1.0-0.6*lip)+0.00006*m; s.height-=lip*0.00012*sat(noise(vec3(q.x*900.0,q.y*60.0,1.0)));`,
  { subsurface: 0.5, subsurfaceColor: '#d0705a', sheen: 0.12, sheenColor: '#ffe6dc', sheenRoughness: 0.5 },
);
def(
  'eye',
  'Olho',
  'Orgânico',
  {
    iris: c('#4b6b3c', 'Íris'),
    size: n(0.49, 0.15, 0.95, 'Tamanho da íris'),
    pupil: n(0.36, 0.05, 0.9, 'Pupila'),
    slit: n(0, 0, 1, 'Pupila em fenda'),
    white: c('#dcd3ca', 'Branco'),
    veins: n(0.35, 0, 1, 'Veias'),
  },
  `
  vec3 d=vec3(attr('ex'),attr('ey'),attr('ez')); if(dot(d,d)<1e-4) d=(P-uBmin-uBsize*0.5)/(max(uBsize.x,uBsize.y)*0.5); d=normalize(d);
  float r=length(d.xy)/$size, a=atan(d.y,d.x), f=step(0.0,d.z), ir=smoothstep(1.04,0.93,r)*f, pr=length(vec2(d.x/mix(1.0,0.16,$slit),d.y/mix(1.0,1.9,$slit)))/$size, pu=smoothstep($pupil+0.05,$pupil-0.03,pr)*f;
  float fb=noise(vec3(cos(a)*7.0,sin(a)*7.0,r*1.6))*0.55+noise(vec3(cos(a)*21.0,sin(a)*21.0,r*2.2))*0.55, crypt=smoothstep(0.25,0.7,noise(vec3(cos(a)*5.0,sin(a)*5.0,r*4.0)+7.0));
  vec3 iris=tint($iris,0.0,-0.30,0.0), ic=iris*(0.95+0.95*fb)*(0.70+1.1*smoothstep(1.0,0.45,r)); ic=mix(ic,tint($iris,-0.05,0.15,0.45),smoothstep($pupil+0.30,$pupil+0.04,pr)*(0.55+0.4*fb)); ic*=1.0-0.35*crypt; ic=mix(ic,$iris*0.10,smoothstep(0.76,1.0,r)); ic*=0.75+0.45*smoothstep(0.5,-0.8,d.y/$size);
  float ve=pow(sat(1.0-abs(fbm(warp(d*3.1,0.55,1.4),5))*2.6),10.0)*smoothstep(1.25,2.0,r)*$veins; vec3 sc=$white*(1.0-0.10*smoothstep(1.35,1.0,r)); sc=mix(sc,vec3(0.52,0.09,0.06),ve*0.5); sc=mix(sc,$white*vec3(0.95,0.62,0.55),smoothstep(0.80,1.0,abs(d.x))*0.5+0.12*smoothstep(1.4,2.0,r));
  s.color=mix(sc,ic,ir); s.color=mix(s.color,vec3(0.003),pu); s.rough=mix(0.30,0.12,ir); s.metal=0.0; s.coat=1.0; s.height+=ve*0.00001;`,
  { clearcoat: 1, clearcoatRoughness: 0.02 },
);
def(
  'scales',
  'Escamas',
  'Orgânico',
  {
    color: c('#4d6b3f'),
    belly: c('#c2b27a', 'Barriga'),
    dark: c('#17200f', 'Sulco'),
    size: n(0.012, 0.002, 0.1, 'Tamanho'),
    depth: n(0.6, 0, 1, 'Relevo'),
    gloss: n(0.5, 0, 1, 'Brilho'),
  },
  `
  vec4 v=cells(warp(P/$size,0.25,0.5)); float e=smoothstep(0.0,0.16,v.z), dome=1.0-smoothstep(0.0,0.85,v.x), a=fbm(P*7.0,4), b=smoothstep(0.1,-0.6,N.y+0.25*a); vec3 k=mix($color,$belly,b)*(0.75+0.5*v.w)*(1.0+0.22*a); s.color=mix($dark,k,e)*(0.75+0.45*dome); s.rough=sat(0.62-0.34*$gloss*dome+0.05*a); s.metal=0.0; s.height+=$size*$depth*(0.16*e*0.6+0.13*dome);`,
);
def(
  'chitin',
  'Carapaça',
  'Orgânico',
  { color: c('#1f4a3a'), sheenc: c('#7b3fa0', 'Reflexo'), rough: n(0.22, 0.05, 0.8, 'Rugosidade'), pits: n(0.5, 0, 1, 'Pontos') },
  `float m=fbm(P*22.0), fz=pow(1.0-abs(N.y),2.0); vec4 v=cells(P*260.0); s.color=mix($color,$sheenc,sat(0.4*fz+0.35*m))*(1.0+0.1*m); s.metal=0.55; s.rough=sat($rough+0.06*m+0.2*CAV); s.height-=$pits*0.00012*smoothstep(0.28,0.05,v.x)*step(0.4,v.w); s.color*=1.0-0.6*CAV;`,
  { clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0.6, iridescenceIOR: 1.6 },
);
def(
  'bone',
  'Osso',
  'Orgânico',
  { color: c('#e2d3b4'), stain: c('#7a5a35', 'Mancha'), age: n(0.5, 0, 1, 'Idade') },
  `float a=fbm(P*14.0,5), f=noise(vec3(P.x*160.0,P.y*22.0,P.z*160.0)), p=smoothstep(0.35,0.7,noise(P*320.0)); s.color=mix($color*(1.0+0.07*a),$stain,$age*sat(0.8*CAV+0.7*(1.0-AO)+0.30*a+0.12*p)); s.rough=sat(0.58+0.12*a+0.1*p); s.metal=0.0; s.height+=0.00012*f-0.00022*p*$age+0.0002*a;`,
  { subsurface: 0.25, subsurfaceColor: '#d8a86a' },
);
def(
  'horn',
  'Chifre',
  'Orgânico',
  { color: c('#6b5a45'), tip: c('#1f1915', 'Ponta'), rings: n(0.5, 0, 1, 'Anéis') },
  `float t=BB.y, a=fbm(vec3(P.x*40.0,P.y*6.0,P.z*40.0),4), r=sin(P.y*420.0+3.0*a); s.color=mix($color*(1.0+0.28*a),$tip,smoothstep(0.35,1.0,t)); s.rough=sat(0.42+0.18*a); s.metal=0.0; s.height+=$rings*0.0006*r+0.0002*a;`,
);
def(
  'keratin',
  'Chifre e garra',
  'Orgânico',
  {
    color: c('#54463a'),
    tip: c('#120f0d', 'Ponta'),
    root: c('#8d785c', 'Raiz'),
    polish: n(0.5, 0, 1, 'Brilho'),
    grain: n(0.6, 0, 1, 'Fibras'),
  },
  // t, arc, ca e sa vêm das peças de criatura (taper): ponta, distância da raiz e lado em volta do eixo
  `
  float t=attr('t'), l=attr('arc'); vec2 d=vec2(attr('ca'),attr('sa')); float a=fbm(P*22.0,4), f=noise(vec3(d*13.0,l*16.0)), g=noise(vec3(d*34.0,l*30.0)), y=noise(vec3(1.0,2.0,l*230.0+2.0*a));
  s.color=mix($root,$color,smoothstep(0.02,0.30,t+0.10*a)); s.color=mix(s.color,$tip,smoothstep(0.34,0.92,t+0.12*a+0.05*f)); s.color*=1.0+$grain*(0.22*f+0.14*g+0.10*y)+0.16*a; s.color*=mix(1.0,0.50,sat(CAV*1.1+0.5*(1.0-AO))); s.color=mix(s.color,s.color*1.5+0.02,0.35*EDGE*(1.0-t));
  s.rough=sat(0.66-0.40*$polish*(0.35+0.65*t)+0.10*a+0.10*CAV); s.metal=0.0; s.height+=$grain*(0.00016*f+0.00009*g+0.00010*y)*(1.0-0.7*t);`,
  { subsurface: 0.12, subsurfaceColor: '#c98a4a' },
);
def(
  'monster',
  'Pele de criatura',
  'Orgânico',
  {
    color: c('#8a2a20'),
    belly: c('#b8654c', 'Barriga'),
    dark: c('#35100f', 'Costas e manchas'),
    blood: c('#4a0c10', 'Boca e veias'),
    light: n(0.6, 0, 1, 'Barriga clara'),
    spots: n(0.45, 0, 1, 'Manchas'),
    wrinkle: n(0.5, 0, 1, 'Rugas'),
    warts: n(0.1, 0, 1, 'Verrugas'),
    veins: n(0.3, 0, 1, 'Veias'),
    wet: n(0.35, 0, 1, 'Umidade'),
    scale: SC,
  },
  // belly = frente do tronco e lado de dentro dos membros; root = pele calejada em volta de chifre e espinho
  `
  vec3 q=P*$scale; float b=attr('belly'), k=attr('root'), lip=smoothstep(0.12,0.5,attr('lip')), ey=attr('eye'), ns=attr('nose'), a=fbm(q*7.0,4), m=fbm(q*38.0,4), bl=fbm(warp(q*4.2+3.0,0.5,1.2),4);
  s.color=mix($color,$belly,smoothstep(0.15,0.95,b+0.20*a)*$light); s.color=mix(s.color,$dark,smoothstep(0.0,0.45,bl+0.32*(0.45-b))*$spots*0.85); s.color*=1.0+0.14*a+0.10*m;
  vec4 v=cells(warp(q*105.0,0.40,0.55)), w=cells(q*265.0+5.0), t=cells(q*46.0+9.0); float g=smoothstep(0.0,0.18,v.z), g2=smoothstep(0.0,0.22,w.z), cr=(1.0-smoothstep(0.0,0.15,abs(fbm(warp(q*vec3(15.0,33.0,15.0),0.55,1.2),4))))*$wrinkle, wt=smoothstep(0.34,0.06,t.x)*step(1.0-0.45*$warts,t.w)*(1.0-lip);
  float ve=pow(sat(1.0-abs(fbm(warp(q*8.0,0.6,1.3),4))*3.6),7.0)*smoothstep(-0.15,0.35,a+0.3*bl)*$veins*(1.0-lip);
  s.color*=(0.84+0.16*mix(1.0,g,fine(0.009/$scale)))*(1.0-0.20*cr); s.color=mix(s.color,mix($blood,$dark,0.35),ve*0.42); s.color=mix(s.color,s.color*1.22,wt*0.6);
  s.color=mix(s.color,s.color*0.50,sat(0.85*CAV+0.35*(1.0-AO))); s.color=mix(s.color,s.color*1.30+0.012,0.50*EDGE); s.color=mix(s.color,mix($blood,s.color,0.30),lip*0.9); s.color=mix(s.color,s.color*0.46,smoothstep(0.1,0.9,ey)*0.7); s.color=mix(s.color,mix($blood,s.color,0.7),ns*0.35); s.color=mix(s.color,mix($dark,s.color,0.25),k*0.85);
  s.rough=sat(0.64-0.30*$wet+0.10*m-0.16*lip+0.08*cr+0.10*k-0.10*wt*$wet); s.metal=0.0;
  s.height+=(0.00026*g*(1.0-0.5*lip)+0.00012*g2-0.00055*cr+0.00130*wt+0.00055*ve+0.00012*m+k*0.0005*cells(q*150.0).w)/$scale;`,
  { subsurface: 0.3, subsurfaceColor: '#b0402c', sheen: 0.08, sheenColor: '#ffd8c8', sheenRoughness: 0.5 },
);
def(
  'reptile',
  'Pele de réptil',
  'Orgânico',
  {
    color: c('#4a6334'),
    belly: c('#c3b27c', 'Barriga'),
    dark: c('#1d2a14', 'Costas e manchas'),
    size: n(0.013, 0.003, 0.08, 'Escama'),
    depth: n(0.7, 0, 1, 'Relevo'),
    spots: n(0.6, 0, 1, 'Manchas'),
    gloss: n(0.5, 0, 1, 'Brilho'),
  },
  // escama graúda no corpo, miúda no rosto e placas atravessadas na barriga
  `
  float b=attr('belly'), fc=sat(attr('eye')+attr('lip')+0.8*attr('nose')), a=fbm(P*7.0,4), bl=fbm(warp(P*5.0+2.0,0.6,1.2),4), be=smoothstep(0.52,0.74,b+0.06*a);
  vec4 v=cells(P/$size), w=cells(P/($size*0.42)+3.0); float e=smoothstep(0.03,0.20,v.z), dm=1.0-smoothstep(0.0,0.75,v.x), e2=smoothstep(0.03,0.22,w.z), d2=1.0-smoothstep(0.0,0.8,w.x);
  float y=P.y/($size*2.1)+0.12*a, f=fract(y), pl=smoothstep(0.0,0.12,f)*smoothstep(1.0,0.90,f), pd=smoothstep(0.0,0.6,f), id=hash(floor(y));
  float E=mix(mix(e,e2,fc),pl,be), D=mix(mix(dm,d2,fc),pd,be), I=mix(mix(v.w,w.w,fc),id,be);
  vec3 k=mix($color,$belly,smoothstep(0.35,0.75,b+0.10*a)); k=mix(k,$dark,smoothstep(0.02,0.36,bl+0.30*(0.40-b))*$spots*(1.0-0.8*be)); k*=(0.78+0.44*I)*(1.0+0.16*a);
  s.color=mix($dark*0.45,k,0.18+0.82*E)*(0.74+0.36*D); s.color*=mix(1.0,0.55,sat(0.8*CAV+0.3*(1.0-AO))); s.color=mix(s.color,s.color*1.35+0.01,0.4*EDGE); s.color=mix(s.color,s.color*0.5,smoothstep(0.1,0.9,attr('eye'))*0.6);
  s.rough=sat(0.66-0.36*$gloss*D*E+0.06*a); s.metal=0.0; s.height+=$size*$depth*mix(mix(1.0,0.42,fc)*(0.09*E+0.11*D),0.10*E+0.05*D,be);`,
  { clearcoat: 0.25, clearcoatRoughness: 0.35 },
);
def(
  'wingskin',
  'Membrana de asa',
  'Orgânico',
  { color: c('#5a1d18'), dark: c('#1c0909', 'Beira e veias'), veins: n(0.6, 0, 1, 'Veias'), wet: n(0.3, 0, 1, 'Umidade') },
  `
  float t=attr('t'), r=attr('rib'), a=fbm(P*6.0,4), m=fbm(P*60.0,4), ve=pow(sat(1.0-abs(fbm(warp(P*11.0,0.7,1.2),5))*3.2),6.0)*$veins, st=noise(vec3(P.x*40.0,P.y*220.0,P.z*40.0));
  s.color=mix($color*1.25,$dark,sat(0.15+0.65*smoothstep(0.55,0.0,r)+0.55*smoothstep(0.72,1.0,t)+0.25*a)); s.color=mix(s.color,$dark,0.7*ve); s.color*=1.0+0.12*m; s.rough=sat(0.60-0.28*$wet+0.08*m); s.metal=0.0; s.height+=0.0006*ve+0.00016*st+0.0001*m;`,
  { double: true, subsurface: 0.8, subsurfaceColor: '#ff5a30', subsurfaceRadius: 0.05 },
);
def(
  'cracks',
  'Rachaduras acesas',
  'Orgânico',
  {
    glow: c('#ff5a1e', 'Luz'),
    power: n(4, 0, 12, 'Força'),
    size: n(0.1, 0.01, 0.6, 'Espaço'),
    width: n(0.05, 0.005, 0.3, 'Largura'),
    amount: n(0.6, 0, 1, 'Quantidade'),
  },
  // por cima de qualquer pele ou pedra
  `vec4 v=cells(warp(P/$size,0.35,1.1)); float on=smoothstep(0.12,-0.12,fbm(P/$size*0.55+4.0,3)-($amount-0.5)*0.9), c1=(1.0-smoothstep($width*0.35,$width,v.z))*on, h=(1.0-smoothstep(0.0,$width*3.0,v.z))*on; s.color=mix(s.color,s.color*0.22,h); s.emit+=mix($glow,vec3(1.0,0.85,0.55),0.35*c1)*$power*c1+$glow*$power*0.10*h*h; s.rough=mix(s.rough,0.92,h); s.height-=0.0014*h;`,
);
def(
  'rot',
  'Carne podre',
  'Orgânico',
  {
    flesh: c('#6b1a16', 'Carne'),
    edge: c('#1d1410', 'Beira'),
    mold: c('#5c6a3c', 'Mofo'),
    amount: n(0.4, 0, 1, 'Quantidade'),
    size: n(0.12, 0.02, 0.6, 'Tamanho'),
  },
  // feridas abertas e mofo por cima da pele
  `
  float a=fbm(warp(P/$size,0.6,1.3),5), th=0.52-0.60*$amount, w=smoothstep(th,th+0.07,a), r=smoothstep(th-0.12,th,a)*(1.0-w), f=noise(vec3(P.x*90.0,P.y*420.0,P.z*90.0)), g=smoothstep(0.05,0.45,fbm(P/$size*1.7+9.0,4)), m=fbm(P*170.0,3);
  s.color=mix(s.color,s.color*mix(vec3(1.0),$mold*2.2,0.55*g*$amount),1.0); s.color=mix(s.color,$edge,0.75*r); s.color=mix(s.color,mix($flesh*0.55,$flesh*1.35,sat(0.5+0.8*f+0.5*m)),w); s.rough=mix(s.rough,0.28+0.14*m,w); s.height+=-0.0024*w+0.0007*r+w*0.0005*f;`,
);
def(
  'warpaint',
  'Pintura de guerra',
  'Orgânico',
  { color: c('#e8e2d2'), crack: n(0.5, 0, 1, 'Gasto') },
  `float a=fbm(P*32.0,4), c1=smoothstep(0.02,0.13,cells(warp(P*130.0,0.4,0.6)).z), k=smoothstep(0.36,0.58,attr('paint')+0.24*a)*mix(1.0,c1*smoothstep(-0.45,0.05,a),$crack); s.color=mix(s.color,$color*(0.92+0.14*a),0.92*k); s.rough=mix(s.rough,0.82,k); s.height+=0.00012*k;`,
);
def(
  'leaf',
  'Folha',
  'Orgânico',
  { color: c('#4f7d2c'), vein: c('#a9c46c', 'Nervura'), dry: n(0.15, 0, 1, 'Seca'), veins: n(9, 2, 30, 'Nervuras') },
  `
  vec2 q=ST; float hw=max(SZ.x,0.001)*0.5, x=q.x/hw, y=q.y/max(SZ.y,0.001); float mid=smoothstep(0.05,0.0,abs(x)), sd=abs(fract(y*$veins-abs(x)*1.6)-0.5)*2.0, lat=smoothstep(0.90,1.0,sd)*smoothstep(1.0,0.1,abs(x)); float c1=smoothstep(0.08,0.0,cells(vec2(x*9.0,y*26.0)).z)*0.35, a=fbm(P*40.0,4); s.color=mix($color*(1.0+0.22*a),$vein,sat(mid*0.8+lat*0.55+c1*0.35)); s.color=mix(s.color,vec3(0.36,0.20,0.05),$dry*sat(0.3+1.2*a+0.9*pow(abs(x),3.0)+0.4*y)); s.rough=0.46+0.12*a; s.metal=0.0; s.height+=0.0004*(-mid-0.6*lat)+0.00012*a;`,
  { double: true, subsurface: 0.7, subsurfaceColor: '#9fd13a' },
);
def(
  'petal',
  'Pétala',
  'Orgânico',
  { color: c('#e7a3b5'), base: c('#f6ecd2', 'Base'), veins: n(0.4, 0, 1, 'Nervuras') },
  `vec2 q=ST; float hw=max(SZ.x,0.001)*0.5, x=q.x/hw, y=q.y/max(SZ.y,0.001), v=noise(vec3(x*16.0/(0.25+y),y*2.0,1.0)); s.color=mix($base,$color*(1.0+0.12*v*$veins),smoothstep(0.02,0.55,y+0.1*v)); s.rough=0.55; s.metal=0.0; s.height+=0.0001*v*$veins;`,
  { double: true, subsurface: 0.8, subsurfaceColor: '#ffb0b0', sheen: 0.4, sheenColor: '#ffffff', sheenRoughness: 0.5 },
);
def(
  'hair',
  'Cabelo',
  'Orgânico',
  { color: c('#3a2416'), tip: c('#6b4527', 'Pontas'), vary: n(0.5, 0, 1, 'Variação'), rough: n(0.42, 0.15, 0.9, 'Brilho') },
  `float r=attr('root'), k=attr('strand')*917.0, h=hash(vec3(k+0.5,3.0,1.0)), h2=hash(vec3(k+0.5,8.0,2.0)); s.color=mix($color,$tip,sat(r*0.75+0.35*$vary*(h2-0.35))); s.color=tint(s.color,0.012*$vary*(h-0.5),0.25*$vary*(h2-0.5),0.0)*(1.0+$vary*(h-0.45)*0.85)*(0.72+0.28*smoothstep(0.0,0.25,r)); s.rough=sat($rough+0.10*(h2-0.5)); s.metal=0.0;`,
  { double: true, anisotropy: 0.8, subsurface: 0.35, subsurfaceColor: '#d98a4a', subsurfaceRadius: 0.012 },
  'st',
);
def(
  'fur',
  'Pelo curto',
  'Orgânico',
  { color: c('#8a6a48'), dark: c('#4c3823', 'Escuro'), size: n(0.02, 0.004, 0.1, 'Tufo') },
  `vec3 q=P/$size; float a=fbm(q*0.5,4), f=noise(vec3(q.x*14.0,q.y*2.2,q.z*14.0)+a*2.0), g=noise(vec3(q.x*34.0,q.y*5.0,q.z*34.0)); s.color=mix($dark,$color,sat(0.6+0.55*f+0.3*a))*(1.0+0.16*g); s.rough=0.88; s.metal=0.0; s.height+=$size*(0.08*f+0.04*g+0.06*a);`,
  { sheen: 0.7, sheenColor: '#e6cfae', sheenRoughness: 0.6 },
);

/* ---------- folhagem em cartões ---------- */
for (const f of FOLIAGE) {
  const p: Record<string, PDef> = {};
  for (const [k, [v, min, max, l]] of Object.entries(f.p)) p[k] = { v, min, max, l: l ?? 'Cor' };
  def(
    f.id,
    f.l,
    'Folhagem',
    p,
    f.g,
    { alpha: 'cutout', double: true, foliage: true, subsurface: 0.6, subsurfaceColor: f.sss, subsurfaceRadius: 0.4 },
    'st',
  );
}

/* ---------- texturas realistas ---------- */
for (const d of REALISTAS) LAYERS[d.id] = d;

/* ---------- terreno ---------- */
def(
  'ground',
  'Terra',
  'Terreno',
  { color: c('#5d4530'), light: c('#8f7252', 'Seca'), stones: n(0.4, 0, 1, 'Pedras'), scale: SC },
  `
  float a=fbm(P*$scale*4.0,6), b=fbm(P*$scale*40.0,5), g=noise(P*$scale*500.0); vec4 cl=cells(warp(P*$scale*62.0,0.3,1.0)); float clod=(1.0-cl.x)*(0.4+0.6*cl.w), st=0.0, sh=0.0, si=0.0; for(int i=0;i<2;i++){ vec3 q=P*$scale*(i==0?30.0:85.0)+float(i)*7.0; vec4 v=cells(q); float r=0.20+0.22*fract(v.w*17.0), k=smoothstep(r,r-0.06,v.x+0.06*noise(q*3.0))*step(1.0-0.55*$stones,fract(v.w*5.3)); if(k>st){ st=k; sh=sqrt(max(0.0,1.0-v.x*v.x/(r*r)))*(i==0?0.011:0.0038); si=fract(v.w*9.7); } }
  s.color=mix($color,$light,sat(0.40+0.75*a+0.25*b))*(1.0+0.22*b+0.10*g)*(0.72+0.42*clod); s.color=mix(s.color,mix(vec3(0.20,0.185,0.165),vec3(0.34,0.29,0.23),si)*(0.75+0.5*si+0.25*b),st); s.rough=mix(0.96,0.78,st); s.metal=0.0; s.height+=0.0045*a/$scale+(0.0030*b+0.0035*clod+0.0003*g+st*sh)/$scale;`,
);
def(
  'sand',
  'Areia',
  'Terreno',
  { color: c('#d8bd8c'), ripple: n(0.5, 0, 1, 'Ondas'), scale: SC },
  `float a=fbm(P*$scale*3.0), g=noise(P*1800.0), w=sin((P.x*0.8+P.z)*$scale*70.0+5.0*a); s.color=$color*(1.0+0.07*a+0.14*g+0.05*w*$ripple); s.rough=0.95; s.metal=0.0; s.height+=$ripple*0.0035*w/$scale+0.00018*g+0.002*a;`,
);
def(
  'grass',
  'Grama rasteira',
  'Terreno',
  { color: c('#4f7a2b'), dry: c('#a39a4c', 'Seca'), scale: SC },
  `float a=fbm(P*$scale*3.0,5), f=noise(vec3(P.x*260.0,P.y*60.0,P.z*260.0)*$scale), g=noise(P*$scale*90.0); s.color=mix($color,$dry,sat(0.25+0.8*a))*(0.7+0.45*f+0.25*g); s.rough=0.92; s.metal=0.0; s.height+=0.004*f+0.004*g;`,
);
def(
  'land',
  'Solo de mapa',
  'Terreno',
  {
    grass: c('#56792f', 'Grama'),
    grass2: c('#8a9a45', 'Grama clara'),
    soil: c('#6e5138', 'Terra'),
    rock: c('#8b867c', 'Rocha'),
    sand: c('#c9b083', 'Areia'),
    road: c('#a58a64', 'Caminho'),
    steep: n(0.3, 0.02, 0.9, 'Inclinação da rocha'),
    stones: n(0.6, 0, 1, 'Pedras no caminho'),
    paved: n(0, 0, 1, 'Calçamento'),
    snow: n(0, 0, 1, 'Neve'),
    scale: SC,
  },
  `
  vec3 Q=P*$scale; float a=fbm(Q*0.13+3.0,4), b=fbm(Q*0.62+7.0,5), f=fbm(Q*2.9,5), g=noise(Q*13.0), g2=noise(Q*31.0), sl=1.0-N.y;
  vec3 gr=mix($grass,$grass2,sat(0.42+0.85*a+0.45*b)); gr=mix(gr,$soil*1.05,0.55*smoothstep(0.30,0.62,b-0.35*a+0.15*f)); gr*=0.90+0.22*f+0.16*g+0.10*g2; float h=0.012*g+0.008*g2+0.02*f;
  float fl=attr('flow'), so=smoothstep($steep-0.17,$steep-0.04,sl+0.12*f+0.06*b); vec3 e=$soil*(0.92+0.36*f+0.16*g); e=mix(e,$soil*0.62,0.5*fl); float x=max(so,0.7*smoothstep(0.75,0.98,fl)*smoothstep(0.04,0.12,sl));
  vec3 cr=warp(Q*vec3(0.55,1.0,0.55),0.5,0.8); float ly=noise(vec3(Q.x*0.25,Q.y*3.2+1.4*b,Q.z*0.25)), rg=ridge(cr*1.1,5), rk=smoothstep($steep-0.02,$steep+0.07,sl+0.10*f+0.08*b); vec4 vc=cells(cr*1.25);
  vec3 ro=$rock*(0.78+0.26*f+0.24*ly+0.12*g+0.16*(vc.w-0.5)); ro=mix(ro,$rock*0.38,0.75*smoothstep(0.075,0.0,vc.z)); ro=mix(ro,mix($rock,$grass,0.5),0.45*smoothstep(0.25,0.6,b)*smoothstep(0.75,0.35,sl));
  s.color=mix(gr,e,x); s.color=mix(s.color,ro,rk); s.height+=mix(h,0.02*f+0.01*g,x)*(1.0-rk)+rk*(0.16*ly+0.12*rg+0.13*smoothstep(0.0,0.16,vc.z)+0.05*f); s.rough=mix(0.94,0.84,rk);
  float w=attr('wet'), sa=smoothstep(0.30,0.52,w+0.12*f+0.10*b)*(1.0-0.75*rk); vec3 sd=$sand*(0.95+0.14*f+0.10*g2); sd=mix(sd,$sand*0.50,smoothstep(0.72,0.95,w)); s.color=mix(s.color,sd,sa); s.rough=mix(s.rough,mix(0.92,0.42,smoothstep(0.72,0.95,w)),sa); s.height-=0.012*f*sa;
  float dp=attr('deep'); s.color*=mix(vec3(1.0),vec3(0.42,0.52,0.50),smoothstep(0.0,1.2,dp));
  float pt=attr('path'), pa=smoothstep(0.34,0.56,pt+0.22*f+0.10*b), core=smoothstep(0.55,0.95,pt); vec3 rd=$road*(0.88+0.24*f+0.12*g+0.08*g2)*(0.86+0.18*core); vec4 pb=cells(Q*4.2); float ps=step(1.0-0.55*$stones,pb.w)*smoothstep(0.34,0.26,pb.x+0.08*g); rd=mix(rd,mix($rock,$road,0.25)*(0.8+0.6*fract(pb.w*7.0)),ps); float ph=0.035*ps*sqrt(max(0.0,1.0-pb.x*pb.x*9.0));
  if($paved>0.0){ vec4 pv=cells(warp(Q*vec3(2.1,0.6,2.1),0.18,1.0)); float j=smoothstep(0.03,0.10,pv.z); vec3 k=$rock*(0.86+0.42*(pv.w-0.5)+0.18*f+0.12*g); rd=mix(rd,mix($soil*0.7,k,j),$paved*step(0.10*(1.0-pt)*6.0,pv.w+0.35)); ph=mix(ph,0.045*j+0.012*f,$paved); }
  s.color=mix(s.color,rd,pa*(1.0-rk*0.6)); s.height+=pa*(ph-0.02*core); s.rough=mix(s.rough,0.88,pa);
  float sn=smoothstep(1.0-$snow*1.05,1.10-$snow*0.75,0.72*N.y+0.18*b+0.12*f+0.10)*step(0.001,$snow)*(1.0-0.45*pa)*(1.0-sa*0.8); s.color=mix(s.color,vec3(0.86,0.90,0.95)*(1.0+0.04*f),sn); s.rough=mix(s.rough,0.66,sn); s.height+=0.05*sn; s.metal=0.0;`,
);
def(
  'water',
  'Água de mapa',
  'Terreno',
  {
    shallow: c('#5fa79a', 'Raso'),
    deep: c('#123f4c', 'Fundo'),
    clear: n(1.1, 0.1, 6, 'Turvação'),
    foam: n(0.7, 0, 1, 'Espuma'),
    waves: n(0.5, 0, 1, 'Ondas'),
    scale: SC,
  },
  `vec3 Q=P*$scale; float d=max(0.0,attr('depth')), a=fbm(Q*0.35,4), b=fbm(warp(Q*vec3(1.3,1.0,1.3),0.6,0.7),5), k=1.0-exp(-d*$clear*1.6); s.color=mix($shallow,$deep,sat(k*1.08))*(1.0+0.10*a+0.07*b); float e=0.13+0.05*a, fo=$foam*smoothstep(e,e*0.35,d+0.06*b)*smoothstep(-0.25,0.35,noise(Q*4.6)+0.35); s.color=mix(s.color,vec3(0.86,0.91,0.90),fo); s.alpha=max(mix(0.30,0.94,sat(k*1.25)),fo*0.95)*smoothstep(-0.02,0.02,attr('depth')); s.rough=mix(0.07,0.55,fo); s.metal=0.0; s.height+=$waves*(0.05*b+0.012*noise(Q*5.5))+0.01*fo;`,
  { alpha: 'blend' },
);
def(
  'snow',
  'Neve',
  'Terreno',
  { color: c('#eef3f8') },
  `float a=fbm(P*9.0,5), g=noise(P*1500.0); s.color=$color*(1.0+0.015*a); s.rough=sat(0.62+0.14*a+0.2*g); s.metal=0.0; s.height+=0.0016*a+0.00012*g;`,
  { subsurface: 0.4, subsurfaceColor: '#9cc6f0' },
);
def(
  'ice',
  'Gelo',
  'Terreno',
  { color: c('#cfe6ee'), crack: n(0.5, 0, 1, 'Trincas') },
  `vec4 v=cells(warp(P*12.0,0.6,1.2)); float cr=smoothstep(0.03,0.0,v.z)*$crack, a=fbm(P*10.0); s.color=mix($color,vec3(0.95),cr*0.7+0.2*sat(a)); s.rough=sat(0.10+0.14*a+0.4*cr); s.metal=0.0; s.height+=0.0005*a-0.0006*cr;`,
  { transmission: 0.75, ior: 1.31, thickness: 0.08, attenuationColor: '#8fc7da', attenuationDistance: 0.2 },
);
def(
  'lava',
  'Lava',
  'Terreno',
  { crust: c('#1a1412', 'Crosta'), hot: c('#ff5a14', 'Quente'), power: n(6, 0, 30, 'Intensidade'), scale: SC },
  `vec4 v=cells(warp(P*$scale*9.0,0.7,1.1)); float c1=smoothstep(0.0,0.16,v.z), b=fbm(P*$scale*40.0,5); s.color=$crust*(1.0+0.5*b); s.emit=mix(vec3(1.0,0.75,0.3),$hot,sat(c1*3.0))*$power*pow(1.0-c1,2.0); s.rough=0.9; s.metal=0.0; s.height+=0.012*c1/$scale+0.002*b;`,
);

/* ---------- comida ---------- */
def(
  'chocolate',
  'Chocolate',
  'Comida',
  { color: c('#4a2513'), rough: n(0.34, 0.05, 0.9, 'Rugosidade') },
  `float a=fbm(P*22.0,4); s.color=$color*(1.0+0.10*a); s.rough=sat($rough+0.10*a); s.metal=0.0; s.height+=0.0001*a;`,
  { clearcoat: 0.25, clearcoatRoughness: 0.3, subsurface: 0.15, subsurfaceColor: '#7a2f12' },
);
def(
  'bread',
  'Pão',
  'Comida',
  { color: c('#c98a45'), dark: c('#6e3512', 'Tostado'), pale: c('#ecd3a0', 'Miolo') },
  `float a=fbm(P*30.0,5), t=sat(0.45+0.7*N.y+0.6*EDGE+0.35*a); s.color=ramp3($pale,$color,$dark,t)*(1.0+0.12*fbm(P*120.0,3)); s.rough=sat(0.62+0.14*a); s.metal=0.0; s.height+=0.0007*a+0.0003*noise(P*260.0);`,
  { subsurface: 0.25, subsurfaceColor: '#e0a050' },
);
def(
  'fruit',
  'Fruta',
  'Comida',
  { color: c('#c2241c'), color2: c('#e6b23c', 'Segunda cor'), blend: n(0.35, 0, 1, 'Mistura'), specks: n(0.5, 0, 1, 'Pintas') },
  `float st=noise(vec3(atan(P.x,P.z)*9.0,P.y*7.0,1.0)), a=fbm(P*14.0,4); vec4 v=cells(P*170.0); float k=smoothstep(0.25,0.85,$blend+0.45*a+0.30*st-0.25*N.y); s.color=mix($color,$color2,k)*(1.0+0.12*st); s.color=mix(s.color,$color2*1.2,$specks*smoothstep(0.17,0.06,v.x)*step(0.35,v.w)); s.rough=sat(0.28+0.09*a); s.metal=0.0; s.height+=0.00015*a;`,
  { clearcoat: 0.4, clearcoatRoughness: 0.12, subsurface: 0.35, subsurfaceColor: '#ff7a3a' },
);
def(
  'citrus',
  'Casca cítrica',
  'Comida',
  { color: c('#ee8a1d'), pores: n(0.6, 0, 1, 'Poros') },
  `vec4 v=cells(P*330.0); float a=fbm(P*12.0), po=smoothstep(0.42,0.10,v.x); s.color=$color*(1.0+0.10*a)*(1.0-0.22*po*$pores); s.rough=0.40+0.1*a; s.metal=0.0; s.height+=0.0004*a-0.00045*po*$pores;`,
  { clearcoat: 0.3, clearcoatRoughness: 0.25, subsurface: 0.3, subsurfaceColor: '#ffb040' },
);
def(
  'icing',
  'Glacê',
  'Comida',
  { color: c('#f4c9d4'), rough: n(0.3, 0.05, 0.8, 'Rugosidade') },
  `float a=fbm(P*26.0,3); s.color=$color*(1.0+0.03*a); s.rough=sat($rough+0.06*a); s.metal=0.0; s.height+=0.00015*a;`,
  { clearcoat: 0.5, clearcoatRoughness: 0.2, subsurface: 0.35, subsurfaceColor: '#ffd0c0' },
);

/* ---------- efeitos por cima ---------- */
def(
  'edgewear',
  'Desgaste nas arestas',
  'Efeito',
  {
    color: c('#c9ccd0'),
    amount: n(0.5, 0, 1, 'Quantidade'),
    metal: n(1, 0, 1, 'Metálico'),
    rough: n(0.35, 0.02, 1, 'Rugosidade'),
    scale: SC,
  },
  `float a=fbm(P*$scale*26.0,5), k=smoothstep(0.52,0.66,EDGE*1.15*(0.4+$amount)+0.32*a+0.42*($amount-0.5)*EDGE+0.12); k*=smoothstep(0.05,0.25,EDGE); s.color=mix(s.color,$color*(1.0+0.1*a),k); s.metal=mix(s.metal,$metal,k); s.rough=mix(s.rough,$rough+0.1*a,k); s.height-=k*0.00012;`,
);
def(
  'dirt',
  'Sujeira',
  'Efeito',
  { color: c('#3a2c1e'), amount: n(0.5, 0, 1, 'Quantidade'), scale: SC, bottom: n(0.3, 0, 1, 'Acúmulo embaixo') },
  `float a=fbm(P*$scale*8.0,6), g=fbm(P*$scale*60.0,3), k=sat((CAV*1.6+(1.0-AO)*1.3+0.75*a+0.22*g+$bottom*1.2*smoothstep(0.40,0.0,BB.y)+0.02)*$amount*1.7); s.color=mix(s.color,$color*(1.0+0.25*a),k*0.88); s.rough=mix(s.rough,0.92,k); s.metal*=1.0-k*0.9; s.coat*=1.0-k; s.height+=0.0001*k*(1.0+a);`,
);
def(
  'dust',
  'Poeira',
  'Efeito',
  { color: c('#b3a58d'), amount: n(0.4, 0, 1, 'Quantidade'), scale: SC },
  `float a=fbm(P*$scale*10.0,5), k=smoothstep(0.20,0.95,N.y*0.75+0.45*a+0.30*(1.0-AO)+0.15)*sat($amount*1.35); s.color=mix(s.color,$color,k*0.75); s.rough=mix(s.rough,0.95,k); s.metal*=1.0-k*0.7; s.coat*=1.0-k*0.8;`,
);
def(
  'rust',
  'Ferrugem',
  'Efeito',
  { color: c('#7a3b17'), light: c('#b9692c', 'Clara'), amount: n(0.45, 0, 1, 'Quantidade'), scale: SC, drips: n(0.4, 0, 1, 'Escorrido') },
  `float a=fbm(warp(P*$scale*7.0,0.5,1.4),6), b=fbm(P*$scale*48.0,4), dr=fbm(vec3(P.x*34.0,P.y*2.2,P.z*34.0)*$scale,4)*$drips*(1.0-abs(N.y)); float k=smoothstep(0.40,0.56,$amount*0.92+0.62*a+0.10*b+0.26*CAV+0.24*(1.0-AO)+0.34*dr+0.16*EDGE-0.04); s.color=mix(s.color,mix($color*0.55,$light,sat(0.5+0.8*b))*(1.0+0.2*a),k); s.rough=mix(s.rough,0.93,k); s.metal*=1.0-k; s.coat*=1.0-k; s.height+=k*0.00035*(1.0+b);`,
);
def(
  'scratch',
  'Riscos',
  'Efeito',
  { amount: n(0.4, 0, 1, 'Quantidade'), scale: SC, depth: n(0.4, 0, 1, 'Profundidade') },
  `float k=max(max(scratches(S*$scale*9.0,2.0,0.045),0.8*scratches(S*$scale*21.0+4.0,2.0,0.06)),0.6*scratches(S*$scale*47.0+9.0,2.0,0.08)); k*=smoothstep(-0.30,0.25,fbm(P*$scale*5.0)+0.6*($amount-0.4))*sat($amount*1.8); s.rough=sat(s.rough+0.30*k); s.color=mix(s.color,s.color*1.25+0.10,0.75*k); s.height-=0.00006*$depth*k;`,
);
def(
  'smudge',
  'Marcas de uso',
  'Efeito',
  { amount: n(0.4, 0, 1, 'Quantidade'), scale: SC },
  `float a=fbm(warp(P*$scale*9.0,0.8,0.7),5), b=fbm(P*$scale*3.0); s.rough=sat(s.rough+$amount*(0.55*sat(a+0.25)+0.22*b+0.05)); s.coat*=1.0-0.45*$amount*sat(a+0.25); s.color*=1.0-0.10*$amount*sat(a);`,
);
def(
  'moss',
  'Musgo',
  'Efeito',
  { color: c('#4d6a1f'), amount: n(0.5, 0, 1, 'Quantidade'), scale: SC },
  `float a=fbm(P*$scale*7.0,5), g=noise(P*$scale*520.0), h=noise(P*$scale*160.0); float k=smoothstep(0.45,0.62,$amount*0.75+0.38*N.y+0.34*a+0.30*(1.0-AO)-0.05); s.color=mix(s.color,$color*(0.65+0.5*h+0.35*g),k); s.rough=mix(s.rough,0.96,k); s.metal*=1.0-k; s.coat*=1.0-k; s.height+=k*(0.0022+0.0010*h+0.0005*g);`,
);
def(
  'snowcap',
  'Neve por cima',
  'Efeito',
  { amount: n(0.5, 0, 1, 'Quantidade') },
  `float a=fbm(P*9.0,5), k=smoothstep(0.50,0.62,N.y*0.62+$amount*0.5+0.18*a-0.12); s.color=mix(s.color,vec3(0.86,0.90,0.95),k); s.rough=mix(s.rough,0.7,k); s.metal*=1.0-k; s.coat*=1.0-k; s.height+=k*0.004*(1.0+0.3*a);`,
);
def(
  'wet',
  'Molhado',
  'Efeito',
  { amount: n(0.6, 0, 1, 'Quantidade'), drops: n(0.3, 0, 1, 'Gotas') },
  `float a=fbm(P*6.0); float k=$amount*smoothstep(-0.5,0.3,a+0.4*(1.0-AO)); vec4 v=cells(P*110.0); float dr=smoothstep(0.30,0.22,v.x)*step(1.0-$drops,v.w); s.color*=1.0-0.35*k*(1.0-s.metal); s.rough=mix(s.rough,0.06,max(k*0.85,dr)); s.height+=dr*0.0012*sqrt(max(0.0,1.0-v.x*v.x*11.0));`,
);
def(
  'panels',
  'Painéis sci-fi',
  'Efeito',
  {
    size: n(0.18, 0.02, 1, 'Tamanho'),
    gap: n(0.002, 0.0003, 0.02, 'Sulco'),
    depth: n(0.0015, 0, 0.01, 'Profundidade'),
    vary: n(0.25, 0, 1, 'Variação'),
    bolts: n(0.5, 0, 1, 'Parafusos'),
  },
  `
  vec2 q=S/$size, i=floor(q), f=q-i; float id=hash(i+0.5); vec2 sp=vec2(id>0.5?1.0:(id>0.25?0.5:1.0),fract(id*7.0)>0.6?0.5:1.0); vec2 j=floor(f/sp), g=f/sp-j; float id2=hash(i*3.0+j+0.7); vec2 e=min(g,1.0-g)*sp*$size; float d=min(e.x,e.y), k=smoothstep($gap*0.5,$gap*0.5+0.0006,d); s.color*=mix(0.30,1.0+$vary*(id2-0.5)*0.55,k); s.rough=sat(s.rough+$vary*(fract(id2*5.0)-0.5)*0.25+(1.0-k)*0.3); s.height-=(1.0-smoothstep($gap*0.35,$gap*0.9,d))*$depth; vec2 b=e-$gap*0.5-0.010; float bo=length(b), bm=step(1.0-$bolts,fract(id2*11.0)); s.height+=bm*(smoothstep(0.0042,0.0034,bo)*0.0010); s.color*=1.0-bm*0.5*smoothstep(0.0012,0.0,abs(bo-0.0046)); s.metal=mix(s.metal,1.0,bm*smoothstep(0.0042,0.0036,bo)*0.8);`,
  undefined,
  'box',
);
def(
  'stripes',
  'Listras',
  'Efeito',
  { color: c('#e8c33a'), width: n(0.04, 0.002, 1, 'Largura'), angle: n(45, 0, 180, 'Ângulo'), rough: n(0.5, 0, 1, 'Rugosidade') },
  `vec2 q=rot2(S,$angle); float t=abs(fract(q.x/$width*0.5)-0.5)*2.0, k=smoothstep(0.5-0.004/$width*0.25,0.5+0.004/$width*0.25,t); s.color=mix(s.color,$color*(1.0+0.05*fbm(P*12.0)),k); s.rough=mix(s.rough,$rough,k);`,
  undefined,
  'box',
);
def(
  'checker',
  'Xadrez',
  'Efeito',
  { color: c('#1d1f22'), size: n(0.05, 0.002, 1, 'Tamanho') },
  `vec2 i=floor(S/$size); s.color=mix(s.color,$color,mod(i.x+i.y,2.0));`,
  undefined,
  'box',
);
def(
  'dots',
  'Bolinhas',
  'Efeito',
  { color: c('#f3efe6'), size: n(0.03, 0.003, 0.5, 'Espaço'), radius: n(0.3, 0.05, 0.5, 'Raio') },
  `vec4 v=hexes(S/$size); s.color=mix(s.color,$color,smoothstep($radius+0.02,$radius-0.02,length(v.xy)));`,
  undefined,
  'box',
);
def(
  'hex',
  'Colmeia',
  'Efeito',
  { color: c('#22262b'), size: n(0.02, 0.003, 0.3, 'Tamanho'), gap: n(0.08, 0.01, 0.4, 'Borda'), depth: n(0.001, 0, 0.01, 'Relevo') },
  `vec4 v=hexes(S/$size); float k=smoothstep($gap*0.5,$gap*0.5+0.05,v.z); s.color=mix($color,s.color,k); s.height+=(k-1.0)*$depth; s.rough=mix(0.8,s.rough,k);`,
  undefined,
  'box',
);
def(
  'gradient',
  'Degradê',
  'Efeito',
  { color: c('#20303c'), from: n(0, 0, 1, 'Início'), to: n(1, 0, 1, 'Fim'), axis: n(1, 0, 2, 'Eixo') },
  `float t=$axis<0.5?BB.x:($axis<1.5?BB.y:BB.z); s.color=mix(s.color,$color,remap(t+0.03*fbm(P*8.0),$from,$to));`,
);
def(
  'cavitycolor',
  'Cor nas cavidades',
  'Efeito',
  { color: c('#1a1410'), amount: n(0.7, 0, 1, 'Quantidade') },
  `s.color=mix(s.color,$color,sat((CAV*1.6+(1.0-AO)*0.9)*$amount));`,
);
def(
  'bump',
  'Relevo de ruído',
  'Efeito',
  { size: n(0.01, 0.0005, 0.3, 'Tamanho'), depth: n(0.0005, 0, 0.02, 'Profundidade'), oct: n(4, 1, 8, 'Detalhe') },
  `s.height+=$depth*fbm(P/$size,int($oct));`,
);
def('vertexcolor', 'Cor da malha', 'Efeito', { mult: n(1, 0, 2, 'Intensidade') }, `s.color=VC*$mult;`);
def(
  'speckle',
  'Salpicado',
  'Efeito',
  { color: c('#5b4632'), size: n(0.006, 0.0008, 0.1, 'Tamanho'), amount: n(0.35, 0, 1, 'Quantidade') },
  `vec4 v=cells(P/$size); float r=0.12+0.26*fract(v.w*7.7), k=smoothstep(r,r*0.7,v.x)*step(1.0-$amount,v.w); s.color=mix(s.color,$color,k*0.9);`,
);
def(
  'seams',
  'Costuras',
  'Efeito',
  { color: c('#d8cbb0'), spacing: n(0.25, 0.02, 2, 'Espaço'), stitch: n(0.006, 0.001, 0.03, 'Ponto') },
  `vec2 q=S; float x=(fract(q.x/$spacing)-0.5)*$spacing, y=fract(q.y/$stitch/1.6); float line=smoothstep(0.0014,0.0004,abs(x)); float st=smoothstep(0.0011,0.0006,abs(abs(x)-0.005))*step(0.18,y)*step(y,0.82); s.height-=0.0009*line; s.color*=1.0-0.4*line; s.color=mix(s.color,$color,st); s.height+=0.0006*st*sin(y*3.14159);`,
  undefined,
  'uv',
);
export const LAYER_IDS = Object.keys(LAYERS);
