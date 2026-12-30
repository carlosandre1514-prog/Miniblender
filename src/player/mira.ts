/**
 * A mira viva. Holográfica e ponto vermelho: dois vidros com película que muda de cor conforme o ângulo, um desenho de luz que fica no
 * alvo mesmo quando a armação balança, o reflexo que corre pelo vidro e a onda do tiro. Mira de ferro: os pontos que brilham na alça e na massa.
 * Dentro do sombreador tudo é milímetro, medido do eixo da mira: x para a direita, y para cima, z para o alvo.
 */
import * as THREE from 'three';
import { type Pane, RETICLES, type Sight } from '../doc/sight.ts';

const VERT = `varying vec2 vQ; uniform vec3 uEixo;
void main(){ vQ=vec2(position.z-uEixo.z,position.y-uEixo.y)*1000.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;

/** contas que servem ao vidro e ao desenho; o jogo usa as mesmas */
export const LENTE = `
float sorte(vec2 p){ vec3 q=fract(vec3(p.xyx)*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float nevoa(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.0-2.0*f); return mix(mix(sorte(i),sorte(i+vec2(1.0,0.0)),f.x),mix(sorte(i+vec2(0.0,1.0)),sorte(i+vec2(1.0,1.0)),f.x),f.y); }
float caixa(vec2 p,vec2 b,float r){ vec2 d=abs(p)-b+r; return length(max(d,0.0))+min(max(d.x,d.y),0.0)-r; }
/* escamas em fileiras: devolve o fio de cada uma e um tom sorteado */
vec2 escamas(vec2 p){ float r=floor(p.y); for(int k=0;k<2;k++){ float R=r-float(k),m=0.5*mod(R,2.0); vec2 c=vec2(floor(p.x-m)+0.5+m,R+1.0); float d=length((p-c)*vec2(1.0,0.62)); if(d<0.62) return vec2(smoothstep(0.42,0.60,d),sorte(c)); } return vec2(1.0,0.5); }
/* facetas de pedra: triângulos, com o fio e o tom de cada um */
vec2 facetas(vec2 p){ vec2 u=vec2(p.x+p.y*0.57735,p.y*1.1547),i=floor(u),f=u-i; float s=step(1.0,f.x+f.y); vec3 b=s<0.5?vec3(f,1.0-f.x-f.y):vec3(1.0-f,f.x+f.y-1.0); return vec2(smoothstep(0.09,0.0,min(b.x,min(b.y,b.z))),sorte(i+s*17.0)); }
/* o desenho de luz, com o aro de raio 1. l: 0 apagado, 1 inteiro; ele se fecha na frente do olho */
float desenho(vec2 q,float l){
  float r=length(q), a=smoothstep(0.05,0.60,l), b=smoothstep(0.30,0.85,l), c=smoothstep(0.55,1.0,l);
  vec2 e=abs(q); if(e.y>e.x) e=e.yx;
#if DESENHO == 0
  return r-c;
#elif DESENHO == 1
  float aro=max(abs(r-1.0)-0.078,(abs(atan(q.x,q.y))/3.14159-a)*r*2.0-0.001);
  float t=caixa(e-vec2(1.20+(1.0-b)*0.8,0.0),vec2(0.46*b,0.074),0.03);
  return min(min(aro,b>0.0?t:9.0),r-0.205*c-(1.0-c)*-0.02);
#elif DESENHO == 2
  float aro=max(abs(r-1.0)-0.056,(abs(atan(q.x,q.y))/3.14159-a)*r*2.0-0.001);
  float x=e.x-(1.0-b)*0.9, w=mix(0.030,0.082,clamp((x-0.32)/0.62,0.0,1.0));
  float t=caixa(vec2(x-0.86,e.y),vec2(0.54*b,w),0.026);
  return min(min(aro,b>0.0?t:9.0),caixa(q,vec2(0.215*c),0.07*c)+(1.0-c)*0.02);
#elif DESENHO == 3
  float t=caixa(e-vec2(0.70+(1.0-b)*0.7,0.0),vec2(0.30*b,0.030),0.012);
  return min(b>0.0?t:9.0,r-0.055*c);
#else
  float t=caixa(e-vec2(3.0,0.0),vec2(2.86*b,e.x>1.9?0.05:0.010),0.004);
  float m=length(vec2(mod(e.x+0.125,0.25)-0.125,e.y))-0.020; if(e.x<0.12||e.x>1.80) m=9.0;
  return min(b>0.0?min(t,m):9.0,r-0.016*c);
#endif
}`;

const FRAG = `
precision highp float;
uniform vec3 uArestas[LADOS]; uniform vec3 uOlho; uniform vec3 uCentro; uniform vec4 uVivo; uniform vec4 uReflexo;
uniform vec3 uCor; uniform vec3 uBeira; uniform vec3 uPa; uniform vec3 uPb; uniform vec2 uVidro;
varying vec2 vQ;
${LENTE}
void main(){
  float beira=1e3; vec2 lado=vec2(0.0);
  for(int i=0;i<LADOS;i++){ float d=uArestas[i].z-dot(uArestas[i].xy,vQ); if(d<beira){ beira=d; lado=uArestas[i].xy; } }
  vec3 D=normalize(vec3(vQ,0.0)-uOlho);
  float t=uVivo.x, reto=abs(D.z), desdeTiro=uVivo.w;
  /* película: a cor depende da espessura da camada e do caminho que a luz faz dentro dela */
  float esp=0.60+0.16*nevoa(vQ*0.13+vec2(t*0.035,-t*0.021))+0.05*nevoa(vQ*0.5-t*0.06)+0.011*vQ.y+0.16*exp(-beira/2.4);
  float fase=esp*sqrt(max(1.0-(1.0-reto*reto)/2.1,0.0));
  float anda=0.5+0.5*cos(6.28318*fase*2.5+vQ.x*0.10-vQ.y*0.05), meia=4.0*anda*(1.0-anda);
  vec3 pel=mix(uPa,uPb,smoothstep(0.10,0.90,anda));
  /* no meio do caminho entre as duas cores, a mistura fica viva em vez de cinza */
  vec3 viva=max(uPa,uPb); viva*=mix(vec3(1.0),vec3(1.0,0.35,1.0),step(viva.g,max(viva.r,viva.b))); pel=mix(pel,viva,0.55*meia);
  pel+=0.16*pel*cos(6.28318*(fase*vec3(6.1,7.3,8.7)));
  float fio=exp(-beira/0.75), larga=exp(-beira/3.4), rasante=0.03+0.97*pow(1.0-reto,4.0);
  /* reflexo: uma lâmina de luz na diagonal, com um fio do lado, que corre quando a arma se mexe */
  float s=dot(vQ,vec2(0.809,0.588))/10.0-uReflexo.x, z=max(fwidth(s),0.004);
  float lamina=smoothstep(-z,z,s)*exp(-max(s,0.0)*4.2)+0.5*smoothstep(-z,z,s+0.30)*smoothstep(z,-z,s+0.19);
  /* a onda do tiro sai do centro e acende o relevo por baixo da película */
  float raio=length(vQ-uCentro.xy), w=(raio-desdeTiro*130.0)/1.7, onda=exp(-w*w)*exp(-desdeTiro*7.5);
  float v=(raio-uVivo.y*17.0)/2.4, acorda=exp(-v*v)*(1.0-smoothstep(0.75,1.0,uVivo.y));
#if PELE == 1
  vec2 rel=escamas(vQ/1.75);
#elif PELE == 2
  vec2 rel=facetas(vQ/2.6);
#else
  vec2 rel=vec2(0.0,0.5);
#endif
  float relevo=0.25*rel.y+rel.x;
  vec3 luz=pel*(larga*0.050+fio*0.10+rasante*0.42+relevo*(onda*0.75+acorda*0.55+larga*0.022)+onda*0.10)*uReflexo.z;
  luz+=mix(pel,vec3(1.0),0.5)*lamina*uReflexo.y*(0.65+0.35*rel.y);
  /* chanfro do vidro: um fio claro nos lados que olham para a luz */
  float ch=smoothstep(0.20,0.06,abs(beira-0.34));
  luz+=mix(uPb,vec3(1.0),0.35)*ch*(0.02+0.10*max(dot(lado,vec2(-0.35,0.94)),0.0)+0.22*max(-lado.y,0.0))*uReflexo.z;
  float tapa=uVidro.x+(1.0-uVidro.x)*0.62*exp(-beira/0.55);
#if RETICULO == 1
  {
    vec2 q=(vQ-uCentro.xy)/uCentro.z;
    float px=0.5*(fwidth(q.x)+fwidth(q.y)), d=desenho(q,uVivo.y), f=max(d,0.0);
    /* grão da luz de laser: dança quando o olho sai do lugar */
    float grao=0.74+0.52*nevoa(q*21.0+uOlho.xy*1.6+t*0.5);
    float pisca=uVivo.y>=1.0?1.0:step(0.34,sorte(vec2(floor(uVivo.y*17.0),3.0)));
    float miolo=smoothstep(px,-px,d), cheio=smoothstep(0.0,max(0.045,2.0*px),-d);
    vec3 cor=mix(uBeira,uCor,0.30+0.70*cheio)*miolo*mix(1.0,grao,0.55);
    vec3 halo=uBeira*(0.30*exp(-f/0.055)+0.085*exp(-f/0.24)+0.020*exp(-f/0.95));
#if DESENHO == 0
    float g=abs(sin(atan(q.y,q.x)*3.0+0.5)); halo+=uCor*0.10*exp(-g*9.0)*exp(-raio/uCentro.z*0.42)*smoothstep(0.5,1.5,length(q));
#endif
    /* segunda reflexão, dentro da espessura do vidro */
    float e=desenho(q*1.012-vec2(0.105,-0.045),uVivo.y);
    vec3 dupla=uBeira*vec3(1.0,0.30,0.22)*smoothstep(px,-px,e)*0.055;
    luz+=(cor+halo+dupla)*uReflexo.w*uVivo.z*pisca*(D.z>0.0?1.0:0.16);
  }
#endif
  gl_FragColor=vec4(luz*uVidro.y,tapa*uVidro.y);
}`;

const PONTO_VERT = `attribute float raio; attribute vec3 tom; varying vec3 vCor; uniform vec2 uTela;
void main(){ vec4 p=modelViewMatrix*vec4(position,1.0); vCor=tom; gl_Position=projectionMatrix*p; gl_PointSize=clamp(raio*uTela.x*projectionMatrix[1][1]/gl_Position.w,2.0,uTela.x*0.25); }`,
  PONTO_FRAG = `varying vec3 vCor; uniform float uForca; void main(){ float r=length(gl_PointCoord-0.5)*8.0; float m=smoothstep(1.12,0.86,r); gl_FragColor=vec4((mix(vCor,vec3(1.0),0.45*smoothstep(0.9,0.2,r))*m+vCor*0.10*exp(-r*0.9)*smoothstep(4.0,2.4,r))*uForca,m); }`;

/** o que a mira precisa saber a cada quadro */
export interface Olhar {
  /** onde está o olho, em metros, no espaço da arma */ em: THREE.Vector3;
  /** 0 com a arma solta, 1 com o olho atrás do vidro */ k: number;
  /** quanto a mira já ligou: 0 apagada, 1 acesa */ acesa: number;
  /** giro da arma para o lado e para cima, em radianos: leva o reflexo junto */ giro: number;
  sobe: number;
  /** altura do desenho em pontos, para o tamanho dos pontos de luz */ alto?: number;
}
const cor = (h: string) => {
    const c = new THREE.Color(h);
    return new THREE.Vector3(c.r, c.g, c.b);
  },
  suave = (x: number) => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * (3 - 2 * t);
  };

export class Mira {
  /** tudo o que a mira desenha: entra no mesmo nó que a arma */ readonly grupo = new THREE.Group();
  readonly s: Sight;
  /** liga (1) ou desliga (0) a luz do desenho */ forca = 1;
  private vidros: { m: THREE.ShaderMaterial; x: number; tras: boolean }[] = [];
  private pontos: THREE.ShaderMaterial | null = null;
  private t = 0;
  private liga = 0;
  private desde = 99;
  private golpe = 0;
  private corrida = 9;
  private antes = 0;
  constructor(s: Sight) {
    this.s = s;
    this.grupo.name = 'mira viva';
    this.grupo.userData.helper = true;
    if (s.reticulo && s.vidro && s.tipo !== 'luneta') {
      if (s.frente) this.lamina(s.frente, false);
      this.lamina(s.vidro, true);
    }
    if (s.pontos?.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          s.pontos.flatMap((p) => p.em),
          3,
        ),
      );
      // o ponto ocupa um quarto da folha: o resto é o halo
      g.setAttribute(
        'raio',
        new THREE.Float32BufferAttribute(
          s.pontos.map((p) => p.raio * 4),
          1,
        ),
      );
      g.setAttribute(
        'tom',
        new THREE.Float32BufferAttribute(
          s.pontos.flatMap((p) => cor(p.cor).toArray()),
          3,
        ),
      );
      this.pontos = new THREE.ShaderMaterial({
        vertexShader: PONTO_VERT,
        fragmentShader: PONTO_FRAG,
        uniforms: { uTela: { value: new THREE.Vector2(720, 0) }, uForca: { value: 0 } },
        depthWrite: false,
        ...SOMA,
      });
      const p = new THREE.Points(g, this.pontos);
      p.frustumCulled = false;
      p.renderOrder = 9990;
      p.userData.helper = true;
      this.grupo.add(p);
    }
  }
  private lamina(p: Pane, tras: boolean) {
    const { s } = this,
      B = p.borda,
      R = s.reticulo!,
      area = B.reduce((a, [x, y], i) => a + x * B[(i + 1) % B.length][1] - B[(i + 1) % B.length][0] * y, 0),
      giro = Math.sign(area) || 1,
      g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        B.flatMap(([z, y]) => [p.x, s.y + y, s.z + z]),
        3,
      ),
    );
    g.setIndex(B.slice(2).flatMap((_, i) => [0, i + 1, i + 2]));
    const m = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      defines: {
        LADOS: B.length,
        DESENHO: RETICLES[R.desenho],
        RETICULO: tras ? 1 : 0,
        PELE: { escamas: 1, facetas: 2, lisa: 0 }[s.pele ?? 'lisa'],
      },
      uniforms: {
        uEixo: { value: new THREE.Vector3(p.x, s.y, s.z) },
        // cada lado do vidro: para onde ele olha e a que distância do eixo está
        uArestas: {
          value: B.map(([x, y], i) => {
            const [a, b] = B[(i + 1) % B.length],
              l = Math.hypot(a - x, b - y) * giro,
              n = [(b - y) / l, -(a - x) / l];
            return new THREE.Vector3(n[0], n[1], (n[0] * x + n[1] * y) * 1000);
          }),
        },
        uOlho: { value: new THREE.Vector3() },
        uCentro: { value: new THREE.Vector3() },
        /** tempo, quanto ligou, força da luz, segundos desde o tiro */ uVivo: { value: new THREE.Vector4(0, 0, 0, 99) },
        /** onde está a lâmina de reflexo, a força dela, a da película e a do desenho */ uReflexo: { value: new THREE.Vector4(9, 0, 1, 1) },
        uCor: { value: cor(R.cor) },
        uBeira: { value: cor(R.beira) },
        uPa: { value: cor(s.pelicula?.[0] ?? '#ff9a3a') },
        uPb: { value: cor(s.pelicula?.[1] ?? '#5a7bff') },
        /** quanto o vidro escurece e quanto dele aparece */ uVidro: { value: new THREE.Vector2(0.1, 1) },
      },
      side: THREE.DoubleSide,
      depthWrite: false,
      ...SOMA,
    });
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = tras ? 9989 : 9988;
    o.userData.helper = true;
    this.vidros.push({ m, x: p.x, tras });
    this.grupo.add(o);
  }
  /** o estouro: a onda corre pelo vidro e o desenho abre um instante */
  tiro(forca = 1) {
    this.desde = 0;
    this.golpe = Math.min(1.4, this.golpe * 0.4 + forca);
  }
  passo(dt: number, o: Olhar) {
    const { s } = this;
    this.t += dt;
    this.desde += dt;
    this.golpe *= Math.exp(-dt * 13);
    // ligar demora um pouco mais que apagar
    this.liga += Math.max(-dt / 0.18, Math.min(dt / 0.75, o.acesa - this.liga));
    // o reflexo atravessa o vidro uma vez quando o olho chega
    if (o.k > 0.35 && this.antes <= 0.35) this.corrida = 0;
    this.antes = o.k;
    this.corrida += dt / 0.62;
    const passa = this.corrida < 1 ? this.corrida : 1,
      R = s.reticulo;
    for (const { m, x, tras } of this.vidros) {
      const U = m.uniforms,
        d = (x - o.em.x) * 1000,
        ey = (o.em.y - s.y) * 1000,
        ez = (o.em.z - s.z) * 1000,
        k = suave((o.k - 0.45) / 0.55);
      U.uOlho.value.set(ez, ey, -d);
      /* de fora, o desenho mora no vidro e boia um pouco atrás dele; de olho na mira, fica no infinito: o centro segue o olho e o tamanho é um ângulo */
      const fora = 0.9 / Math.max(40, Math.hypot(d, ey, ez)),
        lim = (v: number, a: number) => Math.max(-a, Math.min(a, v));
      U.uCentro.value.set(
        (1 - k) * lim(-ez * fora * 1.4, 1.1) + k * ez,
        (1 - k) * lim(-ey * fora * 1.4, 0.9) + k * ey,
        ((1 - k) * R!.fora * 1000 + k * Math.max(1, d) * Math.tan((R!.abre * Math.PI) / 180)) * (1 + 0.1 * this.golpe),
      );
      U.uVivo.value.set(this.t + (tras ? 0 : 7.3), this.liga, this.forca * (1 + 0.9 * this.golpe), this.desde);
      const lado = tras ? 1 : -0.7,
        repouso = 1.02 + lado * (o.giro * 2.4 + o.sobe * 1.7 + (ez / Math.max(60, Math.abs(d))) * 1.6 + ey * 0.012);
      U.uReflexo.value.set(
        passa < 1 ? -1.9 + 3.9 * suave(passa) : repouso + 0.25 * this.golpe,
        (tras ? 0.075 : 0.045) * (0.55 + 0.45 * o.acesa) + (passa < 1 ? 0.42 * Math.sin(Math.PI * passa) : 0) + 0.1 * this.golpe,
        (tras ? 1 : 0.6) * (0.35 + 0.65 * o.acesa),
        R!.forca,
      );
      U.uVidro.value.x = tras ? 0.2 - 0.12 * k : 0.12 - 0.06 * k;
    }
    if (this.pontos) {
      this.pontos.uniforms.uForca.value = this.forca * (0.25 + 1.5 * this.liga);
      if (o.alto) this.pontos.uniforms.uTela.value.x = o.alto;
    }
  }
  solta() {
    this.grupo.removeFromParent();
    this.grupo.traverse((q) => {
      if (q instanceof THREE.Mesh || q instanceof THREE.Points) {
        q.geometry.dispose();
        (q.material as THREE.Material).dispose();
      }
    });
  }
}
/** soma a luz e tapa o que está atrás pela opacidade; não mexe na máscara do foco, que mora no canal da transparência */
const SOMA = {
  transparent: true,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
} as const;
