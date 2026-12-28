/** Arsenal Ferrabrás: escolher a arma, girar, atirar e recarregar. Os motores são os mesmos da Forja e do jogo. */
import * as THREE from 'three';
import { fxLights } from '../src/fx/lights.ts';
import { FxScene, type FxStage } from '../src/fx/render.ts';
import { Casings } from '../src/player/bodies.ts';
import { FxQueue } from '../src/player/effects.ts';
import { Gun, type GunMaps, receive } from '../src/player/gun.ts';
import { Look } from '../src/player/look.ts';
import { type PackFile, type PackSound, openPack } from '../src/player/pack.ts';
import { ACTS, Shooter } from '../src/player/shooter.ts';
import { type Playing, Voices } from '../src/player/voices.ts';
import { type EnvDef, makeEnv } from '../src/render/env.ts';
import { skyTexture } from '../src/render/sky.ts';
import LISTA from './dados/lista.json';
import { Sala } from './sala.ts';

interface Ficha {
  id: string;
  nome: string;
  serie: string;
  tipo: string;
  calibre: string;
  /** comprimento em centímetros */ cm: number;
  tiros: number;
  rpm: number;
  cinta: boolean;
  extras: string[];
  sons: PackSound[];
  peso: number;
}
const lista = LISTA as unknown as Ficha[],
  $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T,
  calmo = matchMedia('(prefers-reduced-motion: reduce)').matches,
  lim = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)),
  suave = (x: number) => ((x = lim(x, 0, 1)), x * x * (3 - 2 * x)),
  acaso = (a: number, b: number) => a + Math.random() * (b - a),
  fase = (f: string) => (document.body.dataset.fase = f),
  mb = (n: number) => (n / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/* ---------- baixar ---------- */
async function baixa(f: string, anota?: (n: number) => void, sinal?: AbortSignal): Promise<ArrayBuffer> {
  for (let vez = 0; ; vez++) {
    let n = 0;
    try {
      const r = await fetch('dados/' + f, { signal: sinal });
      if (!r.ok) throw new Error(`${f} respondeu ${r.status}`);
      if (!anota || !r.body) return await r.arrayBuffer();
      const q = r.body.getReader(),
        L: Uint8Array[] = [];
      for (;;) {
        const { done, value } = await q.read();
        if (done) break;
        L.push(value);
        n += value.length;
        anota(value.length);
      }
      const o = new Uint8Array(n);
      let at = 0;
      for (const b of L) {
        o.set(b, at);
        at += b.length;
      }
      return o.buffer;
    } catch (e) {
      anota?.(-n);
      if (sinal?.aborted || vez > 1) throw e;
      await new Promise((ok) => setTimeout(ok, 500 * (vez + 1)));
    }
  }
}
const imagem = async (b: ArrayBuffer | string) =>
  createImageBitmap(typeof b === 'string' ? await (await fetch(b)).blob() : new Blob([b], { type: 'image/webp' }), {
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  });
function textura(b: ImageBitmap, aniso = 1, srgb = false): THREE.Texture {
  const t = new THREE.Texture(b as any);
  t.flipY = false;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = aniso;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

/** a sala vista do metal: lâmpada quente em cima, janela fria à esquerda, uma fresta atrás e a madeira embaixo */
const CEU: EnvDef = {
  l: 'sala de armas',
  bg: ['#b9b09a', '#b9b09a', '#b9b09a'],
  sky: (y, az) => {
    const parede = [0.62, 0.55, 0.43],
      teto = [0.16, 0.15, 0.13],
      oleo = [0.13, 0.2, 0.165],
      mesa = [0.17, 0.105, 0.066],
      // a claridade da porta, atrás de quem olha, é o que mostra a lateral de metal escuro: mais forte em cima
      frente = Math.max(0, Math.cos(az)) ** 2 * suave((y + 0.6) / 0.9),
      mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t),
      p = mix(oleo, parede, suave((y + 0.2) / 0.14)),
      c = mix(mix(mesa, p, suave((y + 0.52) / 0.16)), teto, suave((y - 0.6) / 0.3));
    return c.map((v, i) => v + frente * [0.9, 0.92, 0.95][i]) as [number, number, number];
  },
  lamps: [
    { az: -10, el: 66, w: 0.44, h: 0.34, i: 16, c: [1, 0.9, 0.74], round: true, soft: 0.25 },
    { az: -84, el: 16, w: 0.4, h: 0.62, i: 7, c: [0.84, 0.94, 1.06] },
    { az: 132, el: 24, w: 0.13, h: 1.1, i: 12, c: [0.92, 0.97, 1.04] },
    // dois clarões macios na altura dos olhos: é o que corre pela lateral quando a arma ou a lâmpada se mexe
    { az: 46, el: 22, w: 0.5, h: 0.5, i: 10, c: [1, 0.97, 0.9], soft: 0.35 },
    { az: -40, el: 18, w: 0.4, h: 0.45, i: 7, c: [0.92, 0.97, 1.05], soft: 0.35 },
  ],
};

/** o brilho da lâmpada no metal já vem do reflexo da sala, com o tamanho dela: do ponto de luz fica a claridade, a sombra e só uma
 *  sobra do brilho, senão chapa que cai bem no ângulo vira branco puro */
function lampadaLarga(m: THREE.MeshStandardMaterial) {
  const antes = m.onBeforeCompile,
    chave = m.customProgramCacheKey() + ' larga',
    fim = '#include <lights_fragment_end>';
  m.onBeforeCompile = (s, r) => {
    antes.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace(fim, `reflectedLight.directSpecular *= 0.5;\n\t${fim}`);
  };
  m.customProgramCacheKey = () => chave;
}

/** uma arma posta na mesa, com tudo o que é só dela */
interface Posto {
  f: Ficha;
  arma: Gun;
  mapas: GunMaps;
  fila: FxQueue;
  atirador: Shooter;
  capsulas: Casings;
  /** de onde a cápsula sai e com que velocidade, no espaço da arma */ jorro: { em: THREE.Vector3; v: THREE.Vector3; espera: number };
  pontas: THREE.Vector3[];
  /** lugares na frente do cano, para o clarão caber na tela */ clarao: THREE.Vector3[];
  boca: number;
  /** centro da arma: é em volta dele que ela gira */ centro: THREE.Vector3;
  raio: number;
}

async function monta() {
  /* ---------- placa de vídeo ---------- */
  const tela = $<HTMLCanvasElement>('cena');
  let r: THREE.WebGLRenderer;
  try {
    r = new THREE.WebGLRenderer({ canvas: tela, antialias: false, depth: false, powerPreference: 'high-performance' });
  } catch {
    throw new Error('Este aparelho não abriu o 3D (WebGL 2). Atualize o navegador ou tente em outro aparelho.');
  }
  r.setClearColor(0x4a4335, 1);
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.shadowMap.autoUpdate = false;
  tela.addEventListener('webglcontextlost', () => {
    $('peso').textContent = 'A placa de vídeo reiniciou. Abra a página de novo.';
    fase('erro');
  });
  const aniso = Math.min(8, r.capabilities.getMaxAnisotropy());

  /* ---------- sala ---------- */
  const [parede, mesaT, emblema] = await Promise.all(
      [
        new URL('./arte/parede.webp', import.meta.url),
        new URL('./arte/mesa.webp', import.meta.url),
        new URL('./arte/emblema.webp', import.meta.url),
      ].map(async (u) => {
        const t = textura(await imagem(u.href), aniso);
        t.flipY = false;
        return t;
      }),
    ),
    cena = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(40, 1, 0.05, 30),
    U = fxLights(),
    env = makeEnv(CEU, { w: 512 }),
    pm = new THREE.PMREMGenerator(r),
    sala = new Sala(U, parede, mesaT, emblema);
  cena.environment = skyTexture(pm, env);
  cena.environmentIntensity = 1.6;
  pm.dispose();
  cena.add(sala.group);
  const luz = new THREE.SpotLight(new THREE.Color(1, 0.88, 0.7), 26, 0, 0.55, 0.35, 2);
  luz.castShadow = true;
  luz.shadow.mapSize.setScalar(1024);
  luz.shadow.bias = -0.0008;
  luz.shadow.normalBias = 0.0012;
  luz.shadow.radius = 2;
  luz.shadow.camera.near = 0.3;
  luz.shadow.camera.far = 4;
  cena.add(luz, luz.target);
  /** gira e inclina a arma; dentro, o tranco do tiro; dentro, a arma centrada */
  const mesa = new THREE.Group(),
    tranco = new THREE.Group(),
    meio = new THREE.Group();
  tranco.add(meio);
  mesa.add(tranco);
  cena.add(mesa);
  const palco: FxStage = {
      r,
      U: { ...U, uSH: { value: Array.from({ length: 9 }, (_, i) => new THREE.Vector3().fromArray(env.shRest, 3 * i)) } },
      es: { floor: true },
      floorY: -0.5,
      root: mesa,
      env: { key: { dir: [-0.1, 0.9, 0.42], color: [1.9, 1.7, 1.4] } },
    },
    solido = (c: string) => receive(new THREE.MeshStandardMaterial({ color: c }), U),
    fx = new FxScene(palco, { nodes: new Map(), mesh: () => undefined, solid: solido }),
    look = new Look(r),
    voz = new Voices([], { seconds: 1.3, level: 0.1 });
  look.vignette = 0.34;
  look.bloom = 0.06;
  cena.add(fx.group);

  /* ---------- estado ---------- */
  let P: Posto | null = null;
  const /** olhar: o que a pessoa pediu e onde já está */ olho = {
      giro: -0.6,
      alvoG: -0.6,
      sobe: 0.14,
      alvoS: 0.14,
      zoom: 1,
      alvoZ: 1,
      cx: 0,
      cy: 0,
      alvoX: 0,
      alvoY: 0,
      vg: 0,
      vs: 0,
      tocou: false,
      base: -0.6,
      /** meio e meia-altura da área livre da tela, de -1 a 1 */ topo: 0.1,
      livre: 0.6,
      lado: 0.94,
      /** cano para cima: na tela em pé a arma cabe maior na diagonal */ sobeCano: 0.3,
      perto: 1.3,
      dist: 2,
      dx: 0,
      dy: 0,
      fov: 40,
    },
    /** molas do tranco: recuo, subida do cano, desvio */ mola = { x: 0, vx: 0, s: 0, vs: 0, y: 0, vy: 0, r: 0, vr: 0 },
    /** lâmpada: ângulo do balanço e força de quem balança */ lamp = { fase: 0, forca: 1 },
    agenda: { at: number; faz: () => void }[] = [],
    V = new THREE.Vector3(),
    W = new THREE.Vector3(),
    M = new THREE.Matrix4(),
    M2 = new THREE.Matrix4(),
    UM = new THREE.Vector3(1, 1, 1),
    Q = new THREE.Quaternion(),
    QI = new THREE.Quaternion();
  let tempo = 0,
    escala = 1,
    alvoEscala = 1,
    tremor = 0,
    dedo = 0,
    marcado: Playing | null = null,
    ultimaCapsula = -1,
    /** 1 = fora do quadro, 0 = no lugar */ longe = 1,
    alvoLonge = 1,
    /** uma peça que se mexe por pedido: tampa, bipé, coronha */ gesto: { nome: string; t: number; seg: number } | null = null,
    qualGesto = 0,
    novo = true,
    folga = 0.07;
  const ritmo = () => (escala > 0.7 ? 1 : 0.5),
    /** toca o que espera por um acontecimento */
    soa = (ev: string, o: Parameters<Voices['play']>[1] = {}) => {
      if (!P) return;
      const L = P.f.sons.filter((s) => s.quando.includes(ev));
      for (const s of L.length || ev === 'pronto' || ev === 'seco' ? L : P.f.sons.filter((s) => s.quando.includes('retem')))
        voz.play(s.nome, { rate: ritmo(), ...o });
    },
    estampido = (wait = 0) => voz.play(P!.f.id + ' tiro', { wait, rate: (escala > 0.7 ? 1 : 0.42) * acaso(0.985, 1.015), gain: 0.9 }),
    vibra = (ms: number) => {
      try {
        navigator.vibrate?.(ms);
      } catch {
        /* sem permissão para vibrar */
      }
    };

  /* ---------- pôr uma arma na mesa ---------- */
  function jorro(arma: Gun): Posto['jorro'] {
    const c = arma.clips.get('Atirar'),
      k = c?.trilhas.find((t) => t.no === 'eixo_capsula' && t.de === 'em'),
      tiro = c?.sinais.find((s) => s[1] === 'tiro')?.[0] ?? 0;
    if (k)
      for (let i = 1; i + 1 < k.t.length; i++) {
        const a = new THREE.Vector3().fromArray(k.v, 3 * i),
          b = new THREE.Vector3().fromArray(k.v, 3 * i + 3);
        if (a.lengthSq() > 1e-6 && a.distanceTo(b) > 0.004)
          return { em: a, v: b.sub(a).divideScalar(k.t[i + 1] - k.t[i]), espera: Math.max(0, k.t[i] - tiro) };
      }
    return { em: arma.joint('soquete_ejecao').position.clone(), v: new THREE.Vector3(0.2, 1.8, 1.2), espera: 0.03 };
  }
  /** pontas da arma: bastam para saber quanto ela ocupa, sem olhar todos os triângulos */
  function medidas(arma: Gun) {
    const L: THREE.Vector3[] = [],
      B = new THREE.Box3();
    arma.root.updateMatrixWorld(true);
    const volta = arma.root.matrixWorld.clone().invert();
    for (const [id, m] of arma.meshes) {
      if (id === 'eixo_capsula') continue;
      const p = m.geometry.getAttribute('position'),
        A = p.array,
        N = new THREE.Matrix4().multiplyMatrices(volta, m.matrixWorld),
        ja = new Set<number>(),
        salto = Math.max(1, Math.floor(p.count / 9000)) * 3;
      for (let k = 0; k < 40; k++) {
        // direções bem espalhadas em volta da peça
        const y = 1 - (2 * k + 1) / 40,
          a = k * 2.39996,
          q = Math.sqrt(1 - y * y),
          dx = Math.cos(a) * q,
          dz = Math.sin(a) * q;
        let best = -1e9,
          at = 0;
        for (let i = 0; i < A.length; i += salto) {
          const d = A[i] * dx + A[i + 1] * y + A[i + 2] * dz;
          if (d > best) {
            best = d;
            at = i;
          }
        }
        if (ja.has(at)) continue;
        ja.add(at);
        const v = new THREE.Vector3(A[at], A[at + 1], A[at + 2]).applyMatrix4(N);
        B.expandByPoint(v);
        L.push(v);
      }
    }
    return { L, B };
  }
  interface Carga {
    f: Ficha;
    pacote: PackFile;
    imagens: ImageBitmap[];
  }
  async function carrega(f: Ficha, anota: (n: number) => void, sinal: AbortSignal): Promise<Carga> {
    const faltam = f.sons.flatMap((s) => (voz.has(s.nome) ? [] : s.arquivos.map((a) => ({ a, conta: s.nome === f.id + ' tiro' }))));
    voz.learn(f.sons);
    const [pacote, imagens] = await Promise.all([
      baixa(f.id + '/arma.json', anota, sinal).then((b) => JSON.parse(new TextDecoder().decode(b)) as PackFile),
      Promise.all(['cor', 'orm', 'normal'].map(async (k) => imagem(await baixa(`${f.id}/${k}.webp`, anota, sinal)))),
      Promise.all(faltam.map(async ({ a, conta }) => voz.open(a, await baixa(a, conta ? anota : undefined, sinal)))),
    ]);
    return { f, pacote, imagens };
  }
  function tira() {
    if (!P) return;
    solta();
    const v = P;
    P = null;
    agenda.length = 0;
    gesto = null;
    fx.set([]);
    v.arma.root.removeFromParent();
    v.capsulas.mesh.removeFromParent();
    v.capsulas.mesh.geometry.dispose();
    v.capsulas.mesh.dispose();
    v.arma.dispose();
    for (const t of Object.values(v.mapas) as THREE.Texture[]) {
      (t.image as ImageBitmap).close?.();
      t.dispose();
    }
    voz.forget(v.f.id + ' tiro');
  }
  function poe(c: Carga) {
    tira();
    const [cor, orm, normal] = c.imagens.map((b, i) => textura(b, aniso, !i)),
      mapas: GunMaps = { cor, orm, normal },
      arma = new Gun(c.pacote, openPack(c.pacote), mapas, U);
    arma.mats.forEach(lampadaLarga);
    arma.joint('eixo_capsula').visible = false;
    fx.swap(arma.host(solido));
    const { L, B } = medidas(arma),
      boca = arma.joint('soquete_boca').position,
      /** a arma gira em volta do meio do cano à coronha, um pouco abaixo do cano */
      centro = new THREE.Vector3((B.min.x + B.max.x) / 2, Math.max(-0.05, (B.min.y + B.max.y) / 2), 0),
      clarao = [-0.04, 0.05].map((y) => new THREE.Vector3(boca.x + 0.07, boca.y + y, 0)),
      capsulas = new Casings(arma.meshes.get('eixo_capsula')!.geometry, arma.mats[0], 48);
    meio.add(arma.root);
    capsulas.mesh.castShadow = capsulas.mesh.receiveShadow = true;
    capsulas.onLand = (p, v) => {
      if (tempo - ultimaCapsula < 0.05) return;
      ultimaCapsula = tempo;
      soa('capsula', { gain: lim(v / 3.2, 0.25, 1) * 0.75, pan: lim(p.x * 0.9, -0.8, 0.8), rate: ritmo() * acaso(0.94, 1.08) });
    };
    cena.add(capsulas.mesh);
    P = {
      f: c.f,
      arma,
      mapas,
      fila: new FxQueue(fx, c.pacote.efeitos),
      atirador: new Shooter(arma.clips, c.f.tiros, c.f.rpm),
      capsulas,
      jorro: jorro(arma),
      pontas: [...L, ...clarao],
      clarao,
      boca: boca.x,
      centro,
      raio: Math.max(...L.map((p) => p.distanceTo(centro))),
    };
    P.atirador.on = ouve;
    qualGesto = 0;
    novo = true;
    visto = '';
    dedo = 0;
    enquadra();
  }

  /* ---------- o tiro ---------- */
  function ejeta() {
    if (!P) return;
    const R = P.arma.root;
    R.updateWorldMatrix(true, false);
    R.matrixWorld.decompose(V, Q, W);
    const em = P.jorro.em.clone().applyMatrix4(R.matrixWorld),
      k = acaso(0.8, 1.12),
      v = P.jorro.v
        .clone()
        .multiplyScalar(k * 0.78)
        .add(W.set(acaso(-0.2, 0.2), acaso(-0.1, 0.25), acaso(-0.15, 0.15)))
        .applyQuaternion(Q);
    P.capsulas.throw(em, Q, v, new THREE.Vector3(acaso(-14, 14), acaso(12, 30), acaso(-26, -8)).applyQuaternion(Q));
  }
  function tiro(at: number) {
    const { f, fila, arma, jorro: j } = P!;
    if (marcado) marcado = null;
    else estampido();
    fila.fire('tiro', at);
    agenda.push({ at: at + j.espera, faz: ejeta });
    // calibre grande empurra mais; metralhadora pesada mexe menos
    const k = (calmo ? 0.4 : 1) * (/7,62×5/.test(f.calibre) ? 1.25 : 1) * (/^Metral/.test(f.tipo) ? 0.62 : 1);
    mola.vx -= 1.75 * k;
    mola.vs += acaso(2, 2.7) * k;
    mola.vy += acaso(-0.8, 0.8) * k;
    mola.vr += acaso(-1.5, 1.5) * k;
    tremor = Math.min(1, tremor + 0.45) * (calmo ? 0.4 : 1);
    lamp.forca = Math.min(1.7, lamp.forca + 0.05);
    arma.joint('soquete_boca').updateWorldMatrix(true, false);
    vibra(16);
    $('dica').classList.add('some');
  }
  function ouve(ev: string, at: number) {
    if (ev === 'tiro') tiro(at);
    else if (ev !== 'pronto' && ev !== 'capsula') {
      if (ev === 'seco') soa('retem');
      else soa(ev);
      P!.fila.fire(ev, at);
      if (ev === 'carregador_trava') vibra(22);
    }
    conta();
  }

  /* ---------- pose da arma ---------- */
  const guia = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  function pose(dt: number) {
    if (P) {
      const { arma, atirador } = P,
        a = atirador.act,
        s = atirador.now - atirador.last,
        raiz = arma.root.name,
        gat = arma.joints.get('eixo_gatilho');
      arma.relax();
      // carregador fora da arma: fica onde a animação de tirar deixou
      if (!atirador.inside && (!a || a.id === 'ferrolho')) arma.pose(ACTS.tira, 99);
      if (gesto) arma.pose(gesto.nome, gesto.t);
      else if (a) arma.pose(ACTS[a.id], a.t);
      else {
        arma.pose('Rajada', 0, (id) => id === 'eixo_seletor');
        if (s < atirador.gap) arma.pose('Rajada', s, (id) => !(id === raiz || id === 'eixo_capsula' || id === 'eixo_gatilho'));
      }
      dedo += ((atirador.held || s < 0.07 ? 1 : 0) - dedo) * (1 - Math.exp(-dt * 60));
      if (gat && dedo > 0.001 && !a && !gesto) {
        guia.p.copy(gat.position);
        guia.q.copy(gat.quaternion);
        arma.pose('Rajada', 0, (id) => id === 'eixo_gatilho');
        gat.position.lerpVectors(guia.p, gat.position, dedo);
        gat.quaternion.slerpQuaternions(guia.q, gat.quaternion.clone(), dedo);
      }
      // a inclinação da recarga serve a quem segura a arma; aqui basta uma parte
      arma.root.quaternion.slerp(QI, 0.3);
      // cinta gasta não fica pendurada
      const vazia = atirador.inside && atirador.mag < 1 && !(a?.id === 'recarga' || a?.id === 'vazia');
      for (const id of ['eixo_cinta', 'eixo_cinta_desce']) {
        const c = arma.joints.get(id);
        if (c) c.visible = !vazia;
      }
      if (gesto && (gesto.t += dt) >= gesto.seg) {
        gesto = null;
        conta();
      }
    }
    /* molas: um empurrão por tiro */
    const n = Math.max(1, Math.ceil(dt / 0.004)),
      h = dt / n,
      m = mola;
    for (let i = 0; i < n; i++) {
      m.vx += (-m.x * 640 - m.vx * 34) * h;
      m.x += m.vx * h;
      m.vs += (-m.s * 560 - m.vs * 32) * h;
      m.s += m.vs * h;
      m.vy += (-m.y * 420 - m.vy * 24) * h;
      m.y += m.vy * h;
      m.vr += (-m.r * 420 - m.vr * 22) * h;
      m.r += m.vr * h;
    }
    tranco.position.set(m.x, Math.max(0, m.s) * 0.05, 0);
    tranco.rotation.set(m.r, m.y, m.s);
  }
  /** mexe a próxima peça móvel e diz qual é */
  function mexe() {
    if (!P || P.atirador.act || gesto || longe > 0.2) return;
    const L = P.f.extras,
      nome = L[qualGesto++ % L.length],
      c = P.arma.clips.get(nome);
    if (!c) return;
    solta();
    gesto = { nome, t: 0, seg: c.seg };
    for (const [t, ev] of c.sinais) agenda.push({ at: P.atirador.now + t, faz: () => gesto && soa(ev) });
    diz(nome);
  }

  /* ---------- câmera ---------- */
  function enquadra() {
    const w = innerWidth,
      h = innerHeight,
      a = w / h,
      pe = a < 0.85,
      topo = $('titulo').getBoundingClientRect().bottom,
      acoes = $('acoes').getBoundingClientRect(),
      cima = pe ? topo + 6 : Math.min(topo * 0.45, h * 0.2),
      baixo = pe ? h - acoes.top + 10 : h - acoes.top + 4;
    olho.fov = pe ? 40 : 28;
    olho.topo = (baixo - cima) / h;
    olho.livre = Math.max(0.2, 1 - (baixo + cima) / h);
    olho.lado = pe ? 0.95 : a > 1.9 ? 0.74 : 0.86;
    olho.sobeCano = pe ? 0.5 : 0.12;
    olho.base = pe ? -0.8 : -0.46;
    olho.perto = pe ? 1.25 : 1.45;
    meio.rotation.z = olho.sobeCano;
    if (P)
      meio.position
        .copy(P.centro)
        .negate()
        .applyAxisAngle(W.set(0, 0, 1), olho.sobeCano);
    if (!olho.tocou) olho.giro = olho.alvoG = olho.base;
    // a mesa começa logo acima dos botões; a tinta muda de cor um pouco acima dela
    const chao = pe ? -0.62 : -0.34;
    palco.floorY = chao;
    sala.arruma(chao, chao + (pe ? 0.3 : 0.16), pe ? [0.05, 0.62, 0.78] : [0.62, 0.28, 0.86]);
    luz.target.position.set(0, 0, 0);
  }
  const mira = new THREE.Vector3(),
    dir = new THREE.Vector3(),
    tras = new THREE.Vector3(),
    alto = new THREE.Vector3();
  function filma(dt: number) {
    const o = olho,
      k = 1 - Math.exp(-dt * 13);
    if (!o.tocou && !calmo) o.alvoG = o.base + Math.sin(tempo * 0.35) * 0.2;
    else if (!arrasta.size) {
      o.alvoG += o.vg * dt;
      o.alvoS += o.vs * dt;
      const f = Math.exp(-dt * 3.2);
      o.vg *= f;
      o.vs *= f;
    }
    o.alvoS = lim(o.alvoS, -1.35, 1.4);
    o.giro += (o.alvoG - o.giro) * k;
    o.sobe += (o.alvoS - o.sobe) * k;
    o.zoom += (o.alvoZ - o.zoom) * k;
    o.cx += (o.alvoX - o.cx) * k;
    o.cy += (o.alvoY - o.cy) * k;
    // a câmera só sobe um pouco: o fundo continua a parede; o resto é a arma que inclina
    const el = lim(o.sobe, 0.03, 0.17),
      vivo = calmo ? 0 : 1,
      az = 0.07 * Math.sin(o.giro - o.base) + 0.01 * Math.sin(tempo * 0.21) * vivo,
      T = tremor * tremor * 0.006;
    dir.set(Math.cos(az), 0, -Math.sin(az));
    tras.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    alto.crossVectors(tras, dir);
    mesa.rotation.set(o.sobe - el, o.giro, 0, 'XYZ');
    if (P) {
      /* quanto a arma ocupa vista daqui: a distância e o centro saem direto da conta, sem tentativa */
      const tv = Math.tan((o.fov * Math.PI) / 360),
        th = tv * (innerWidth / innerHeight) * o.lado,
        tl = tv * o.livre,
        { atirador } = P;
      let R = -9,
        L = -9,
        C = -9,
        B = -9;
      folga += ((atirador.now - atirador.last < 1.6 && atirador.shots > 1 ? 0.16 : 0.07) - folga) * (1 - Math.exp(-dt * 5));
      for (const q of P.clarao) q.x = P.boca + folga;
      M.compose(meio.position, meio.quaternion, UM).premultiply(M2.makeRotationFromEuler(mesa.rotation));
      for (const q of P.pontas) {
        V.copy(q).applyMatrix4(M);
        const x = V.dot(dir),
          y = V.dot(alto),
          z = V.dot(tras);
        R = Math.max(R, x / th + z);
        L = Math.max(L, z - x / th);
        C = Math.max(C, y / tl + z);
        B = Math.max(B, z - y / tl);
      }
      const j = novo ? 1 : 1 - Math.exp(-dt * 7);
      novo = false;
      o.dist += (Math.max((R + L) / 2, (C + B) / 2, o.perto) - o.dist) * j;
      o.dx += ((th * (R - L)) / 2 - o.dx) * j;
      o.dy += ((tl * (C - B)) / 2 - o.dy) * j;
    }
    mesa.position.set(longe * longe * (alvoLonge ? -1.7 : 1.7), Math.sin(tempo * 0.9) * 0.004 * vivo, 0);
    mira.set(0, 0, 0).addScaledVector(dir, o.dx).addScaledVector(alto, o.dy);
    cam.position.copy(mira).addScaledVector(tras, o.dist / o.zoom ** 0.35);
    cam.up.set(0, 1, 0);
    cam.lookAt(mira);
    cam.rotateX(T * Math.sin(tempo * 97));
    cam.rotateY(T * Math.sin(tempo * 83 + 1.7));
    cam.rotateZ(T * 0.8 * Math.sin(tempo * 71 + 0.6));
    cam.fov = olho.fov;
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    const p = cam.projectionMatrix.elements,
      z = o.zoom ** 0.65;
    p[0] *= z;
    p[5] *= z;
    p[8] = -o.cx;
    p[9] = -(o.topo + o.cy);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
  }

  /* ---------- um passo do tempo ---------- */
  function passo(seg: number) {
    escala += (alvoEscala - escala) * (1 - Math.exp(-seg * 9));
    if (Math.abs(alvoEscala - escala) < 0.002) escala = alvoEscala;
    const dt = seg * escala;
    tempo += dt;
    longe += (alvoLonge - longe) * (1 - Math.exp(-seg * (alvoLonge ? 16 : 8)));
    if (Math.abs(alvoLonge - longe) < 0.002) longe = alvoLonge;
    if (P) {
      const { atirador } = P;
      atirador.step(dt);
      // o próximo tiro da rajada é marcado antes, para sair na hora exata
      const falta = atirador.ahead();
      if (falta !== null && !marcado && falta / escala < 0.035) marcado = estampido(falta / escala);
      for (let i = agenda.length; i--;) if (agenda[i].at <= atirador.now) agenda.splice(i, 1)[0].faz();
    }
    /* a lâmpada balança devagar e a rajada a empurra: o brilho corre pelo metal */
    lamp.forca += (1 - lamp.forca) * (1 - Math.exp(-dt * 0.5));
    lamp.fase += dt * 0.85;
    const a = calmo ? -0.3 : Math.sin(lamp.fase) * 0.5 * lamp.forca;
    sala.lampada.set(Math.sin(a) * 1.15, 1.32 - Math.cos(a) * 0.12, 0.72 + (calmo ? 0 : Math.sin(lamp.fase * 0.7) * 0.1));
    luz.position.copy(sala.lampada);
    cena.environmentRotation.set(0, a * 0.8, 0);
    filma(seg);
    pose(dt);
    mesa.updateMatrixWorld(true);
    P?.capsulas.step(dt, palco.floorY + 0.001);
    tremor *= Math.exp(-seg * 7);
    P?.fila.update(P.atirador.now);
  }

  /* ---------- desenho ---------- */
  const PASSOS = [1, 0.86, 0.74, 0.62, 0.52];
  let q = (navigator.hardwareConcurrency ?? 8) <= 4 ? 1 : 0,
    larg = 0,
    altu = 0,
    quadros = 0;
  function mede() {
    const d = Math.min(devicePixelRatio || 1, 2) * PASSOS[q];
    larg = Math.max(2, Math.round(innerWidth * d));
    altu = Math.max(2, Math.round(innerHeight * d));
    r.setSize(larg, altu, false);
    look.size(larg, altu);
    enquadra();
  }
  function desenha() {
    // o cone de sombra abraça só a arma: sobra definição
    if (P) luz.angle = lim(Math.asin(Math.min(0.72, (P.raio + 0.06) / luz.position.length())), 0.3, 0.8);
    fx.prepare(cam, -1, altu);
    r.shadowMap.needsUpdate = true;
    r.setRenderTarget(look.rt);
    r.render(cena, cam);
    look.show(quadros++);
  }

  /* ---------- placar e botões ---------- */
  const bot = {
      atirar: $('atirar'),
      pente: $('pente'),
      lenta: $('lenta'),
      mudo: $('mudo'),
      rec: $('recarregar'),
      fer: $('ferrolho'),
      peca: $('pecas'),
    },
    aro = $('aro') as unknown as SVGCircleElement,
    VOLTA = 2 * Math.PI * 54;
  aro.style.strokeDasharray = String(VOLTA);
  let visto = '',
    calaDica = 0;
  function diz(t: string, seg = 2.6) {
    const d = $('dica');
    d.textContent = t;
    d.classList.remove('some');
    clearTimeout(calaDica);
    calaDica = window.setTimeout(() => d.classList.add('some'), seg * 1000);
  }
  function conta() {
    if (!P) return;
    const { atirador, f } = P,
      n = atirador.rounds,
      a = atirador.act,
      k = `${f.id}|${n}|${a?.id}|${atirador.inside}|${!!gesto}`;
    if (k === visto) return;
    visto = k;
    $('conta').textContent = String(n);
    aro.style.strokeDashoffset = String(VOLTA * (1 - n / f.tiros));
    const fora = !atirador.inside && a?.id !== 'recarga' && a?.id !== 'vazia',
      oque = f.cinta ? 'a cinta' : 'o carregador';
    bot.pente.textContent = fora ? `Pôr ${oque}` : `Tirar ${oque}`;
    for (const b of [bot.pente, bot.rec, bot.fer, bot.peca]) b.setAttribute('aria-disabled', String(!!a || !!gesto));
  }
  const aperta = () => {
      if (!P || longe > 0.25) return;
      gesto = null;
      voz.unlock();
      bot.atirar.classList.add('aperta');
      P.atirador.press();
    },
    solta = () => {
      bot.atirar.classList.remove('aperta');
      P?.atirador.release();
      // tiro da rajada que já estava marcado e não vai sair
      if (marcado) marcado.stop(0.001);
      marcado = null;
    };
  bot.atirar.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault();
    bot.atirar.setPointerCapture?.(e.pointerId);
    aperta();
  });
  for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) bot.atirar.addEventListener(e, solta);
  bot.atirar.addEventListener('contextmenu', (e) => e.preventDefault());
  // leitor de tela e controles externos mandam só o clique
  bot.atirar.addEventListener('click', (e) => {
    if (!P || e.detail || P.atirador.now - P.atirador.last < 0.5) return;
    aperta();
    solta();
  });
  const livre = () => !!P && !gesto && longe < 0.25,
    faz = {
      recarrega: () => livre() && P!.atirador.reload(),
      pente: () => livre() && P!.atirador.swap(),
      ferrolho: () => livre() && P!.atirador.rack(),
      pecas: mexe,
      lenta: () => {
        alvoEscala = alvoEscala < 1 ? 1 : 0.09;
        bot.lenta.setAttribute('aria-pressed', String(alvoEscala < 1));
      },
      mudo: () => {
        voz.mute = !voz.mute;
        bot.mudo.setAttribute('aria-pressed', String(voz.mute));
        bot.mudo.setAttribute('aria-label', voz.mute ? 'Ligar o som' : 'Desligar o som');
      },
    };
  for (const [b, f] of [
    [bot.rec, faz.recarrega],
    [bot.pente, faz.pente],
    [bot.fer, faz.ferrolho],
    [bot.peca, faz.pecas],
    [bot.lenta, faz.lenta],
    [bot.mudo, faz.mudo],
  ] as [HTMLElement, () => unknown][])
    b.addEventListener('click', () => {
      voz.unlock();
      f();
      conta();
    });

  /* ---------- escolher a arma ---------- */
  const grupos = [...new Set(lista.map((f) => f.tipo))],
    abas = $('abas'),
    fila = $('fila');
  let aba = '',
    vez = 0,
    corta: AbortController | null = null,
    querida: Ficha | null = null;
  for (const g of grupos) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = g;
    b.addEventListener('click', () => abre(g));
    abas.append(b);
  }
  function abre(g: string) {
    if (g === aba) return;
    aba = g;
    [...abas.children].forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === g)));
    fila.replaceChildren(
      ...lista
        .filter((f) => f.tipo === g)
        .map((f) => {
          const li = document.createElement('li'),
            b = document.createElement('button'),
            i = document.createElement('img'),
            s = document.createElement('span');
          b.type = 'button';
          b.dataset.id = f.id;
          i.src = `dados/${f.id}/foto.webp`;
          i.alt = '';
          i.width = 104;
          i.height = 48;
          s.textContent = f.nome;
          b.append(i, s);
          b.addEventListener('click', () => {
            voz.unlock();
            void escolhe(f);
          });
          li.append(b);
          return li;
        }),
    );
    fila.scrollLeft = 0;
    marca();
  }
  function marca() {
    for (const b of fila.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.id === querida?.id));
    const b = fila.querySelector<HTMLElement>('[aria-pressed=true]');
    if (b) fila.scrollTo({ left: b.offsetLeft - (fila.clientWidth - b.offsetWidth) / 2, behavior: calmo ? 'auto' : 'smooth' });
  }
  async function escolhe(f: Ficha) {
    if (querida === f && document.body.dataset.fase !== 'erro') return;
    const n = ++vez;
    querida = f;
    corta?.abort();
    corta = new AbortController();
    solta();
    history.replaceState(null, '', '#' + f.id);
    abre(f.tipo);
    marca();
    $('nome').textContent = f.nome;
    $('ficha').innerHTML = '<span></span><span></span>';
    $('ficha').children[0].textContent = `${/^Fuz/.test(f.tipo) ? 'Fuzil' : 'Metralhadora leve'} ${f.calibre}, ${f.cm} cm`;
    $('ficha').children[1].textContent = `${f.rpm.toLocaleString('pt-BR')} tiros por minuto`;
    $('serie').textContent = `© 2026 Ferrabrás, série ${f.serie}`;
    bot.peca.hidden = !f.extras.length;
    alvoLonge = 1;
    let veio = 0;
    const anota = (k: number) => {
      if (n !== vez) return;
      veio += k;
      const p = lim(veio / f.peso, 0, 1);
      $('barra').setAttribute('aria-valuenow', String(Math.round(p * 100)));
      ($('barra').firstElementChild as HTMLElement).style.width = p * 100 + '%';
      $('peso').textContent = p < 1 ? `Carregando: ${mb(veio)} de ${mb(f.peso)} MB` : 'Montando a arma';
    };
    anota(0);
    if (document.body.dataset.fase !== 'carrega') fase('troca');
    try {
      const [c] = await Promise.all([carrega(f, anota, corta.signal), new Promise((ok) => setTimeout(ok, P ? 260 : 0))]);
      if (n !== vez) return;
      poe(c);
      await aquece();
      if (n !== vez) return;
      longe = 1;
      alvoLonge = 0;
      if (calmo) longe = 0;
      fase('pronta');
      conta();
      if (voz.awake) soa('carregador_trava');
      // o convite inicial fica o tempo de ler
      else diz($('dica').textContent!, 9);
    } catch (e) {
      if (n !== vez) return;
      console.error(e);
      $('peso').textContent = 'A arma não carregou. Confira a internet e toque nela de novo.';
      fase('erro');
    }
  }

  /* ---------- aquecer: tudo o que o primeiro tiro usa já fica pronto na placa ---------- */
  let quente = false;
  async function aquece() {
    const { arma, mapas, capsulas, fila: F } = P!;
    for (const t of Object.values(mapas) as THREE.Texture[]) {
      r.initTexture(t);
      await new Promise((ok) => requestAnimationFrame(ok));
      if (!P || P.arma !== arma) return;
    }
    passo(0);
    await r.compileAsync(cena, cam);
    if (!P || P.arma !== arma || quente) return;
    quente = true;
    capsulas.throw(new THREE.Vector3(), QI, V.set(0, 0, 0), W.set(0, 0, 0));
    capsulas.step(0, palco.floorY);
    F.fire('tiro', -0.02);
    F.update(0);
    desenha();
    F.clear();
    capsulas.clear();
  }

  /* ---------- girar, aproximar ---------- */
  const arrasta = new Map<number, { x: number; y: number }>();
  let toque = { t: 0, x: 0, y: 0 },
    ult = 0;
  const segura = () => {
      const m = Math.max(0, olho.alvoZ - 0.8);
      olho.alvoX = lim(olho.alvoX, -m, m);
      olho.alvoY = lim(olho.alvoY, -m * 0.6, m * 0.6);
    },
    perto = (s: number, x: number, y: number) => {
      const z = lim(olho.alvoZ * s, 0.75, 5),
        k = z / olho.alvoZ,
        mx = (x / innerWidth) * 2 - 1,
        my = 1 - (y / innerHeight) * 2 - olho.topo;
      olho.alvoX = mx - (mx - olho.alvoX) * k;
      olho.alvoY = my - (my - olho.alvoY) * k;
      olho.alvoZ = z;
      segura();
    };
  tela.addEventListener('pointerdown', (e) => {
    tela.setPointerCapture?.(e.pointerId);
    arrasta.set(e.pointerId, { x: e.clientX, y: e.clientY });
    olho.tocou = true;
    olho.vg = olho.vs = 0;
    ult = e.timeStamp;
    if (arrasta.size > 1) return;
    if (e.timeStamp - toque.t < 320 && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) < 30) {
      Object.assign(olho, {
        alvoZ: 1,
        alvoX: 0,
        alvoY: 0,
        alvoS: 0.14,
        alvoG: olho.base + Math.round((olho.alvoG - olho.base) / (2 * Math.PI)) * 2 * Math.PI,
      });
      toque.t = 0;
    } else toque = { t: e.timeStamp, x: e.clientX, y: e.clientY };
  });
  tela.addEventListener('pointermove', (e) => {
    const p = arrasta.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y,
      s = Math.max(0.004, (e.timeStamp - ult) / 1000);
    if (arrasta.size === 1) {
      const k = 5.2 / Math.min(innerWidth, 900) / Math.max(1, olho.zoom ** 0.6),
        j = 3.4 / Math.min(innerHeight, 900) / Math.max(1, olho.zoom ** 0.6);
      olho.alvoG += dx * k;
      olho.alvoS += dy * j;
      olho.vg += ((dx * k) / s - olho.vg) * 0.35;
      olho.vs += ((dy * j) / s - olho.vs) * 0.35;
      ult = e.timeStamp;
    } else if (arrasta.size === 2) {
      const [a, b] = [...arrasta.values()],
        d0 = Math.hypot(a.x - b.x, a.y - b.y),
        m0 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      p.x = e.clientX;
      p.y = e.clientY;
      const d1 = Math.hypot(a.x - b.x, a.y - b.y),
        m1 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      perto(d1 / Math.max(20, d0), m1.x, m1.y);
      olho.alvoX += ((m1.x - m0.x) / innerWidth) * 2;
      olho.alvoY -= ((m1.y - m0.y) / innerHeight) * 2;
      segura();
      olho.vg = olho.vs = 0;
    }
    p.x = e.clientX;
    p.y = e.clientY;
  });
  const larga = (e: PointerEvent) => {
    if (e.timeStamp - ult > 80) olho.vg = olho.vs = 0;
    arrasta.delete(e.pointerId);
  };
  tela.addEventListener('pointerup', larga);
  tela.addEventListener('pointercancel', larga);
  tela.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      olho.tocou = true;
      perto(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0014)), e.clientX, e.clientY);
    },
    { passive: false },
  );
  addEventListener('keydown', (e) => {
    if (document.body.dataset.fase !== 'pronta' || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase(),
      emBotao = (e.target as HTMLElement).tagName === 'BUTTON' && e.target !== bot.atirar;
    if (k === 'f' || ((k === ' ' || k === 'enter') && !emBotao)) {
      e.preventDefault();
      if (!e.repeat) aperta();
      return;
    }
    if (e.repeat && !k.startsWith('arrow')) return;
    const gira = { arrowleft: [-0.14, 0], arrowright: [0.14, 0], arrowup: [0, -0.1], arrowdown: [0, 0.1] }[k];
    if (gira && !emBotao) {
      olho.tocou = true;
      olho.alvoG += gira[0];
      olho.alvoS += gira[1];
      e.preventDefault();
    } else if (k === 'r') faz.recarrega();
    else if (k === 'p') faz.pente();
    else if (k === 'b') faz.ferrolho();
    else if (k === 'l') faz.lenta();
    else if (k === 'm') faz.mudo();
    else return;
    voz.unlock();
    conta();
  });
  addEventListener('keyup', (e) => {
    if (['f', ' ', 'enter'].includes(e.key.toLowerCase())) solta();
  });
  addEventListener('blur', solta);
  addEventListener('resize', mede);
  addEventListener('hashchange', () => {
    const f = lista.find((x) => '#' + x.id === location.hash);
    if (f) void escolhe(f);
  });
  document.addEventListener('visibilitychange', () => {
    solta();
    voz.sleep(document.hidden);
  });

  /* ---------- começar ---------- */
  await document.fonts?.ready;
  mede();
  passo(0);
  /* ---------- correr ---------- */
  let antesT = performance.now(),
    soma = 0,
    nq = 0,
    teto = 0,
    calma = 0,
    parado = false;
  function quadro(agora: number) {
    if (parado) return;
    requestAnimationFrame(quadro);
    const ms = agora - antesT;
    antesT = agora;
    passo(Math.min(0.05, Math.max(0, ms / 1000)));
    desenha();
    // aparelho que não acompanha ganha uma imagem um pouco menor, em vez de travar
    if (ms > 250 || document.body.dataset.fase !== 'pronta') return;
    soma += ms;
    if (++nq < 36) return;
    const m = soma / nq;
    soma = nq = 0;
    if (m > 21.5 && q < PASSOS.length - 1) {
      teto = ++q;
      calma = 0;
      mede();
    } else if (m < 17.4 && q > teto && ++calma > 6) {
      q--;
      calma = 0;
      mede();
    }
  }
  requestAnimationFrame(quadro);
  void escolhe(lista.find((x) => '#' + x.id === location.hash) ?? lista[0]);
  if (location.search.includes('teste'))
    Object.assign(window, {
      arsenal: {
        THREE,
        r,
        cena,
        cam,
        fx,
        look,
        olho,
        mola,
        lamp,
        voz,
        luz,
        sala,
        faz,
        lista,
        escolhe,
        aperta,
        solta,
        passo,
        desenha,
        mede,
        posto: () => P,
        chega: () => (longe = alvoLonge = 0),
        para: () => (parado = true),
        qualidade: (n: number) => ((q = n), mede()),
        corre: () => ((parado = false), (antesT = performance.now()), requestAnimationFrame(quadro)),
      },
    });
}
monta().catch((e) => {
  console.error(e);
  $('peso').textContent = e?.message?.includes('WebGL') ? e.message : 'O arsenal não carregou. Confira a internet e abra a página de novo.';
  fase('erro');
});
