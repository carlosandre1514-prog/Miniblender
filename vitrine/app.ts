/** Estande da AK Dragão de Cristal: girar, atirar, recarregar, tirar o pente. Os motores são os mesmos da Forja e do jogo. */
import * as THREE from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { frameOf } from '../src/fx/engine.ts';
import { fxLights } from '../src/fx/lights.ts';
import { FxScene, type FxStage } from '../src/fx/render.ts';
import { Body, Casings, boxShape } from '../src/player/bodies.ts';
import { FxQueue } from '../src/player/effects.ts';
import { Gun, type GunMaps, dials, receive } from '../src/player/gun.ts';
import { Look } from '../src/player/look.ts';
import { type PackFile, openPack } from '../src/player/pack.ts';
import { ACTS, Shooter } from '../src/player/shooter.ts';
import { type Playing, Voices } from '../src/player/voices.ts';
import { type EnvDef, makeEnv } from '../src/render/env.ts';
import { skyTexture } from '../src/render/sky.ts';
import { CHAO, Caverna } from './caverna.ts';

declare const __PESOS__: Record<string, number>;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T,
  ARMA = 'akcristal/',
  TIRO = 'Disparo',
  REAL = 'AK-47 de verdade',
  calmo = matchMedia('(prefers-reduced-motion: reduce)').matches,
  lim = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)),
  suave = (x: number) => ((x = lim(x, 0, 1)), x * x * (3 - 2 * x)),
  acaso = (a: number, b: number) => a + Math.random() * (b - a),
  fase = (f: string) => (document.body.dataset.fase = f);

/* ---------- baixar ---------- */
let veio = 0,
  peso = 1;
const mb = (n: number) => (n / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
  anota = (n: number) => {
    veio += n;
    const k = lim(veio / peso, 0, 1);
    $('barra').setAttribute('aria-valuenow', String(Math.round(k * 100)));
    ($('barra').firstElementChild as HTMLElement).style.width = k * 100 + '%';
    $('peso').textContent = k < 1 ? `Carregando a arma: ${mb(veio)} de ${mb(peso)} MB` : 'Montando a arma';
  };
async function baixa(f: string, conta = false): Promise<ArrayBuffer> {
  for (let vez = 0; ; vez++) {
    let n = 0;
    try {
      const r = await fetch('dados/' + ARMA + f);
      if (!r.ok) throw new Error(`${f} respondeu ${r.status}`);
      if (!conta || !r.body) return await r.arrayBuffer();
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
      if (conta) anota(-n);
      if (vez > 1) throw e;
      await new Promise((ok) => setTimeout(ok, 500 * (vez + 1)));
    }
  }
}
const pesa = (l: string[]) => l.reduce((s, f) => s + (__PESOS__[ARMA + f] ?? 0), 0);

const TEX = ['cor', 'orm', 'luz', 'normal'] as const;
/** o aparelho abre texturas compactadas para a placa? Precisa do formato e de um ajudante em WebAssembly, que a página pode não deixar criar */
async function compacta(ktx: KTX2Loader): Promise<boolean> {
  const c = (ktx as any).workerConfig as Record<string, boolean>;
  if (!(c.astcSupported || c.etc2Supported || c.bptcSupported || c.dxtSupported)) return false;
  let w: Worker | null = null;
  try {
    const u = URL.createObjectURL(
      new Blob(
        [
          // o descompressor também monta funções na hora: testa as duas permissões
          "try{new Function('return 1')();WebAssembly.instantiate(new Uint8Array([0,97,115,109,1,0,0,0])).then(()=>postMessage(1),()=>postMessage(0))}catch{postMessage(0)}",
        ],
        {
          type: 'text/javascript',
        },
      ),
    );
    w = new Worker(u);
    return await new Promise<boolean>((ok) => {
      w!.onmessage = (e) => ok(!!e.data);
      w!.onerror = () => ok(false);
      setTimeout(() => ok(false), 4000);
    });
  } catch {
    return false;
  } finally {
    w?.terminate();
  }
}
/** as compactadas; se não abrirem, as comuns */
async function texturas(r: THREE.WebGLRenderer, ktx: KTX2Loader | null): Promise<GunMaps> {
  const out = {} as GunMaps,
    arruma = (k: (typeof TEX)[number], t: THREE.Texture) => {
      t.colorSpace = k === 'cor' || k === 'luz' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy());
      t.needsUpdate = true;
      out[k] = t;
    };
  if (ktx) {
    try {
      const dados = await Promise.all(TEX.map((k) => baixa(k + '.ktx2', true)));
      await Promise.race([
        Promise.all(
          TEX.map((k, i) => new Promise<void>((ok, no) => (ktx as any).parse(dados[i], (t: THREE.Texture) => (arruma(k, t), ok()), no))),
        ),
        new Promise((_, no) => setTimeout(() => no(new Error('demorou')), 9000)),
      ]);
      ktx.dispose();
      return out;
    } catch (e) {
      console.warn('As texturas compactadas não abriram; usando as comuns.', e);
    }
  }
  await Promise.all(
    TEX.map(async (k) => {
      const b = await createImageBitmap(new Blob([await baixa(k + '.webp', !ktx)], { type: 'image/webp' }), {
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      });
      const t = new THREE.Texture(b as any);
      t.flipY = false;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      arruma(k, t);
    }),
  );
  return out;
}

/** luz da caverna: caixa alta na frente, duas faixas de recorte atrás e o roxo dos cristais por baixo */
const CEU: EnvDef = {
  l: 'caverna',
  bg: ['#17131c', '#17131c', '#17131c'],
  level: 0.8,
  sky: (y) => {
    const t = suave((y + 1) / 1.2),
      b = [0.052, 0.03, 0.085],
      a = [0.045, 0.043, 0.052];
    return [0, 1, 2].map((i) => b[i] + (a[i] - b[i]) * t) as [number, number, number];
  },
  lamps: [
    { az: -26, el: 56, w: 0.46, h: 0.42, i: 6.5, c: [1, 0.96, 0.9] },
    { az: 34, el: 30, w: 0.3, h: 0.5, i: 2.4, c: [1, 0.98, 0.96] },
    { az: 114, el: 20, w: 0.17, h: 1.05, i: 13, c: [0.95, 0.96, 1.05] },
    { az: -114, el: 20, w: 0.17, h: 1.05, i: 13, c: [0.95, 0.96, 1.05] },
    { az: 180, el: 40, w: 0.8, h: 0.3, i: 6, c: [0.94, 0.92, 1.05] },
  ],
};

async function monta() {
  /* ---------- placa de vídeo ---------- */
  const tela = $<HTMLCanvasElement>('cena');
  let r: THREE.WebGLRenderer;
  try {
    r = new THREE.WebGLRenderer({ canvas: tela, antialias: false, depth: false, powerPreference: 'high-performance' });
  } catch {
    throw new Error('Este aparelho não abriu o 3D (WebGL 2). Atualize o navegador ou tente em outro aparelho.');
  }
  r.setClearColor(0x15111a, 1);
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.shadowMap.autoUpdate = false;
  tela.addEventListener('webglcontextlost', () => {
    $('peso').textContent = 'A placa de vídeo reiniciou. Abra a página de novo.';
    fase('erro');
  });

  /* ---------- pacote ---------- */
  const lista = Object.keys(__PESOS__)
      .filter((f) => f.startsWith(ARMA + 'sons/'))
      .map((f) => f.slice(ARMA.length)),
    antes = lista.filter((f) => f.endsWith('.mp3') || /disparo[123]\.wav$/.test(f)),
    depois = lista.filter((f) => !antes.includes(f)).sort((a, b) => +/verdade/.test(a) - +/verdade/.test(b));
  const leitor = new KTX2Loader().setTranscoderPath('basis/').detectSupport(r),
    ktx = (await compacta(leitor)) ? leitor : null;
  peso = pesa(['arma.json', ...TEX.map((k) => k + (ktx ? '.ktx2' : '.webp')), ...antes]);
  const [ficha, mapas, gravados] = await Promise.all([
      baixa('arma.json', true).then((b) => JSON.parse(new TextDecoder().decode(b)) as PackFile),
      texturas(r, ktx),
      Promise.all(antes.map(async (f) => [f, await baixa(f, true)] as const)),
    ]),
    voz = new Voices(ficha.sons, { seconds: 2.1, level: 0.16 });
  await Promise.all(gravados.map(([f, b]) => voz.open(f, b)));

  /* ---------- cena ---------- */
  const cena = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(40, 1, 0.05, 30),
    U = fxLights(),
    env = makeEnv(CEU, { w: 512 }),
    pm = new THREE.PMREMGenerator(r);
  cena.environment = skyTexture(pm, env);
  pm.dispose();
  const luz = new THREE.DirectionalLight(new THREE.Color(1, 0.955, 0.89), 2.7);
  luz.position.set(-0.95, 1.7, 1.25);
  luz.castShadow = true;
  luz.shadow.mapSize.setScalar(innerWidth * devicePixelRatio > 1600 ? 2048 : 1024);
  luz.shadow.bias = -0.0003;
  luz.shadow.normalBias = 0.0012;
  luz.shadow.radius = 1.6;
  Object.assign(luz.shadow.camera, { left: -0.56, right: 0.56, top: 0.56, bottom: -0.56, near: 0.6, far: 4 });
  cena.add(luz, luz.target);

  const arma = new Gun(ficha, openPack(ficha), mapas, U),
    /** gira e inclina a arma; dentro dele, o tranco do tiro; dentro, a arma centrada */ mesa = new THREE.Group(),
    tranco = new THREE.Group(),
    meio = new THREE.Group();
  meio.position.set(0.055, 0.012, 0);
  meio.add(arma.root);
  tranco.add(meio);
  mesa.add(tranco);
  cena.add(mesa);
  arma.joint('eixo_capsula').visible = false;

  const sh = Array.from({ length: 9 }, (_, i) => new THREE.Vector3().fromArray(env.shRest, 3 * i)),
    palco: FxStage = {
      r,
      U: { ...U, uSH: { value: sh } },
      es: { floor: true },
      floorY: CHAO,
      root: mesa,
      env: { key: { dir: luz.position.clone().normalize().toArray(), color: [1.9, 1.8, 1.7] } },
    },
    fx = new FxScene(
      palco,
      arma.host((c) => receive(new THREE.MeshStandardMaterial({ color: c }), U)),
    ),
    fila = new FxQueue(fx, ficha.efeitos),
    gruta = new Caverna(U, fx.grain());
  cena.add(gruta.group, fx.group);

  /* ---------- cápsulas e pente velho ---------- */
  const base = {
      map: mapas.cor,
      roughnessMap: mapas.orm,
      metalnessMap: mapas.orm,
      metalness: 1,
      roughness: 1,
    },
    capsulas = new Casings(arma.meshes.get('eixo_capsula')!.geometry, receive(new THREE.MeshStandardMaterial(base), U), 48);
  capsulas.mesh.castShadow = false;
  cena.add(capsulas.mesh);
  const malhaPente = arma.meshes.get('eixo_carregador')!,
    caixa = malhaPente.geometry.boundingBox!,
    centro = caixa.getCenter(new THREE.Vector3()),
    velho = {
      d: dials(-0.047),
      g: new THREE.Group(),
      corpo: null as Body | null,
      forma: boxShape(caixa.getSize(new THREE.Vector3()).multiplyScalar(0.46), 0.1),
      caiu: 0,
    };
  {
    const novo = (m: THREE.MeshStandardMaterial) => receive(m.clone(), U, velho.d),
      q = new THREE.Mesh(malhaPente.geometry, [novo(arma.crystal), novo(arma.stone)]);
    q.position.copy(centro).negate();
    q.frustumCulled = false;
    velho.g.add(q);
    velho.g.visible = false;
    cena.add(velho.g);
  }

  /* ---------- estado ---------- */
  const atirador = new Shooter(arma.clips),
    look = new Look(r),
    /** olhar: o que a pessoa pediu e onde já está */ olho = {
      giro: -0.85,
      alvoG: -0.85,
      sobe: 0.2,
      alvoS: 0.2,
      zoom: 1,
      alvoZ: 1,
      cx: 0,
      cy: 0,
      alvoX: 0,
      alvoY: 0,
      vg: 0,
      vs: 0,
      tocou: false,
      base: -0.85,
      /** meio e meia-altura da área livre da tela, de -1 a 1 */ topo: 0.1,
      livre: 0.6,
      lado: 0.94,
      /** cano para cima: na tela em pé a arma cabe maior na diagonal */ sobeCano: 0.4,
      perto: 1.3,
      dist: 2,
      dx: 0,
      dy: 0,
      alto: 0,
      fov: 40,
    },
    /** molas do tranco: recuo, subida do cano, desvio */ mola = { x: 0, vx: 0, s: 0, vs: 0, y: 0, vy: 0, r: 0, vr: 0 },
    agenda: { at: number; faz: () => void }[] = [];
  let tempo = 0,
    escala = 1,
    alvoEscala = 1,
    tremor = 0,
    choque = 9,
    aceso = 0,
    desdeAceso = -1,
    dedo = 0,
    zumbido: Playing | null = null,
    real = false,
    marcado: Playing | null = null,
    ultimaCapsula = -1,
    solto = 0;
  let pronto = false,
    folga = 0.47;
  const V = new THREE.Vector3(),
    W = new THREE.Vector3(),
    M = new THREE.Matrix4(),
    M2 = new THREE.Matrix4(),
    UM = new THREE.Vector3(1, 1, 1),
    Q = new THREE.Quaternion(),
    QI = new THREE.Quaternion(),
    depoisDe = (s: number, faz: () => void) => agenda.push({ at: atirador.now + s, faz }),
    ritmo = () => (escala > 0.7 ? 1 : 0.5),
    /** toca o que espera por um acontecimento */
    soa = (ev: string, o: Parameters<Voices['play']>[1] = {}) => {
      for (const s of ficha.sons) if (s.quando.includes(ev) && ev !== 'tiro') voz.play(s.nome, { rate: ritmo(), ...o });
    },
    estampido = (wait = 0) =>
      voz.play(real && voz.has(REAL) ? REAL : TIRO, { wait, rate: (escala > 0.7 ? 1 : 0.42) * acaso(0.985, 1.015) }),
    vibra = (ms: number) => {
      try {
        navigator.vibrate?.(ms);
      } catch {
        /* sem permissão para vibrar */
      }
    };

  /* ---------- o tiro ---------- */
  function ejeta() {
    const s = arma.joint('soquete_ejecao');
    s.updateWorldMatrix(true, false);
    s.matrixWorld.decompose(V, Q, W);
    // para cima e para o lado direito da arma, um pouco para a frente: igual em qualquer inclinação
    const lado = W.set(0, 0, 1).applyQuaternion(Q).setY(0).normalize().clone(),
      frente = W.set(1, 0, 0).applyQuaternion(Q).setY(0).normalize().clone(),
      v = new THREE.Vector3(0, acaso(1.75, 2.45), 0).addScaledVector(lado, acaso(0.3, 0.7)).addScaledVector(frente, acaso(0.15, 0.95));
    capsulas.throw(V, Q, v, new THREE.Vector3(acaso(-14, 14), acaso(12, 30), acaso(-26, -8)).applyQuaternion(Q));
  }
  capsulas.onLand = (p, v) => {
    if (tempo - ultimaCapsula < 0.05) return;
    ultimaCapsula = tempo;
    soa('capsula', { gain: lim(v / 3.2, 0.25, 1) * 0.8, pan: lim(p.x * 0.9, -0.8, 0.8), rate: ritmo() * acaso(0.94, 1.08) });
  };
  function tiro(at: number) {
    if (marcado) marcado = null;
    else estampido();
    fila.fire('tiro', at);
    depoisDe(0.036, ejeta);
    const k = calmo ? 0.4 : 1;
    mola.vx -= 1.75 * k;
    mola.vs += acaso(2.3, 3) * k;
    mola.vy += acaso(-0.9, 0.9) * k;
    mola.vr += acaso(-1.6, 1.6) * k;
    tremor = Math.min(1, tremor + 0.5) * k;
    choque = calmo ? 9 : 0;
    const b = arma.joint('soquete_boca');
    b.updateWorldMatrix(true, false);
    V.setFromMatrixPosition(b.matrixWorld);
    gruta.bate(V.x, V.z, atirador.shots % 3 === 1 || escala < 0.7 ? 1 : 0.45);
    V.project(cam);
    look.shock.set(V.x * 0.5 + 0.5, V.y * 0.5 + 0.5, 0, 0);
    vibra(16);
    $('dica').classList.add('some');
  }
  atirador.on = (ev, at) => {
    if (ev === 'tiro') tiro(at);
    else if (ev !== 'pronto' && ev !== 'capsula') {
      soa(ev);
      fila.fire(ev, at);
      if (ev === 'carregador_trava') vibra(22);
    }
    conta();
  };

  /* ---------- pente ---------- */
  const SAIU = { p: new THREE.Vector3(-0.0413, -0.083, 0), a: 0.559 },
    PAIRA = { p: new THREE.Vector3(-0.022, -0.2, 0), a: 0.36 },
    pente = arma.joint('eixo_carregador'),
    EZ = new THREE.Vector3(0, 0, 1),
    entre = (k: number, balanco: number) => {
      pente.position.lerpVectors(SAIU.p, PAIRA.p, k);
      pente.position.y += Math.sin(tempo * 1.7) * 0.004 * balanco;
      pente.quaternion.setFromAxisAngle(EZ, SAIU.a + (PAIRA.a - SAIU.a) * k + Math.sin(tempo * 1.1) * 0.02 * balanco);
    },
    so = (id: string) => (x: string) => x === id;
  function largaPente() {
    pente.updateWorldMatrix(true, false);
    const c = (velho.corpo = new Body(velho.forma, 0.3, 0.4));
    pente.matrixWorld.decompose(V, c.q, W);
    c.p.copy(centro).applyMatrix4(pente.matrixWorld);
    c.v.set(acaso(-0.1, 0.1), -1.1, acaso(0, 0.15));
    c.w.set(acaso(-1.5, 1.5), acaso(-1, 1), acaso(-3.5, -1.5));
    velho.caiu = 0;
    velho.d.uForma.value = 1;
    velho.d.uVida.value = arma.mag.uVida.value;
    velho.g.visible = true;
  }
  function posePente(dt: number) {
    const a = atirador.act,
      d = arma.mag;
    let vida = 1;
    if (a?.id === 'recarga' || a?.id === 'vazia') {
      const t = a.t;
      if (t < 0.74) arma.pose(ACTS.recarga, t, so('eixo_carregador'));
      else {
        if (!solto) {
          largaPente();
          d.uForma.value = 0;
        }
        // o novo se forma no ar, lasca por lasca, e sobe para encaixar
        solto = 1;
        d.uForma.value = lim((t - 0.86) / 0.44, 0, 1);
        if (t < 1.5) entre(1 - suave((t - 1.2) / 0.3), 0.4);
        else arma.pose(ACTS.poe, t - 1.2, so('eixo_carregador'));
        vida = t < 1.78 ? 0.75 : 1;
      }
    } else if (a?.id === 'tira') {
      if (a.t < 0.426) arma.pose(ACTS.tira, a.t, so('eixo_carregador'));
      else entre(suave((solto = Math.min(1, solto + dt / 0.55))), solto);
    } else if (a?.id === 'poe') {
      if (a.t < 0.3) entre(1 - suave(a.t / 0.3), 1 - a.t / 0.3);
      else arma.pose(ACTS.poe, a.t, so('eixo_carregador'));
    } else if (atirador.inside) {
      arma.relax('eixo_carregador');
      solto = 0;
      d.uForma.value = 1;
    } else {
      solto = Math.min(1, solto + dt / 0.55);
      entre(suave(solto), solto);
    }
    if (!atirador.inside) vida = Math.min(vida, 0.8);
    d.uVida.value += (vida - d.uVida.value) * (1 - Math.exp(-dt * 9));
    arma.magGlow(d.uVida.value * lim((d.uForma.value - 0.9) * 10, 0, 1));
    /* o velho cai, bate e se desfaz */
    const c = velho.corpo;
    if (!c) return;
    const v = c.step(dt, CHAO);
    velho.g.position.copy(c.p);
    velho.g.quaternion.copy(c.q);
    if (c.hits && !velho.caiu) {
      velho.caiu = tempo;
      fila.fire('carregador_cai', atirador.now, frameOf([c.p.x, CHAO + 0.03, c.p.z], [0, 1, 0]));
      soa('carregador_cai', { gain: lim(v / 2.5, 0.5, 1), pan: lim(c.p.x, -0.7, 0.7) });
      gruta.bate(c.p.x, c.p.z, 0.7);
    }
    if (velho.caiu) {
      const k = (tempo - velho.caiu) / 0.26;
      velho.d.uForma.value = 1 - k;
      if (k >= 1) {
        velho.g.visible = false;
        velho.corpo = null;
      }
    }
  }

  /* ---------- pose da arma ---------- */
  const raiz = arma.root.name;
  function pose(dt: number) {
    const a = atirador.act,
      s = atirador.now - atirador.last;
    for (const id of ['eixo_ferrolho', 'eixo_retem']) {
      if (a && id === 'eixo_ferrolho' && a.id !== 'vazia' && a.id !== 'ferrolho') arma.relax(id);
      else if (a) arma.pose(ACTS[a.id], a.t, so(id));
      else if (id === 'eixo_ferrolho' && s < 0.1) arma.pose('Rajada', s, so(id));
      else arma.relax(id);
    }
    arma.pose('Rajada', 0, so('eixo_seletor'));
    dedo += ((atirador.held || s < 0.07 ? 1 : 0) - dedo) * (1 - Math.exp(-dt * 60));
    arma.joint('eixo_gatilho').quaternion.setFromAxisAngle(EZ, -0.2266 * dedo);
    if (a?.id === 'recarga' || a?.id === 'vazia') arma.pose(ACTS[a.id], a.t, so(raiz));
    else arma.relax(raiz);
    arma.root.quaternion.slerp(QI, 0.25);
    posePente(dt);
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

  /* ---------- câmera ---------- */
  /** pontas da arma: bastam para saber quanto ela ocupa, sem olhar os oitenta mil triângulos */
  const clarao: THREE.Vector3[] = [];
  const pontas = (() => {
    const L: { p: THREE.Vector3; pente: boolean }[] = [];
    arma.root.updateMatrixWorld(true);
    const volta = arma.root.matrixWorld.clone().invert();
    for (const [id, m] of arma.meshes) {
      if (id === 'eixo_capsula') continue;
      const p = m.geometry.getAttribute('position'),
        M = new THREE.Matrix4().multiplyMatrices(volta, m.matrixWorld),
        pente = id === 'eixo_carregador',
        ja = new Set<number>();
      for (let k = 0; k < 40; k++) {
        // direções bem espalhadas em volta da peça
        const y = 1 - (2 * k + 1) / 40,
          a = k * 2.39996,
          q = Math.sqrt(1 - y * y);
        let best = -1e9,
          at = 0;
        for (let i = 0; i < p.count; i++) {
          const d = p.getX(i) * Math.cos(a) * q + p.getY(i) * y + p.getZ(i) * Math.sin(a) * q;
          if (d > best) {
            best = d;
            at = i;
          }
        }
        if (ja.has(at)) continue;
        ja.add(at);
        const v = new THREE.Vector3().fromBufferAttribute(p as THREE.BufferAttribute, at);
        L.push({ p: pente ? v : v.applyMatrix4(M), pente });
      }
    }
    // na frente do cano sobra lugar para o clarão: mais quando está atirando
    for (const y of [-0.045, 0.06])
      L.push(
        { p: new THREE.Vector3(0.4, y, 0), pente: false },
        { p: (clarao[clarao.length] = new THREE.Vector3(0.47, y, 0)), pente: false },
      );
    return L;
  })();
  function enquadra() {
    const w = innerWidth,
      h = innerHeight,
      a = w / h,
      pe = a < 0.85,
      cima = pe ? 118 : h * 0.09,
      baixo = pe ? 206 : h * 0.17;
    olho.fov = pe ? 44 : 28;
    olho.topo = (baixo - cima) / h;
    olho.livre = 1 - (baixo + cima) / h;
    olho.lado = pe ? 0.95 : 0.8;
    olho.sobeCano = pe ? 0.52 : 0.16;
    olho.base = pe ? -0.88 : -0.5;
    olho.perto = pe ? 1.1 : 1.45;
    meio.rotation.z = olho.sobeCano;
    if (!olho.tocou) olho.giro = olho.alvoG = olho.base;
  }
  function filma(dt: number) {
    const o = olho,
      k = 1 - Math.exp(-dt * 13);
    if (!o.tocou && !calmo) o.alvoG = o.base + Math.sin(tempo * 0.32) * 0.16;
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
    // a câmera sobe e desce até onde o chão deixa; o que passar disso é a arma que inclina
    const el = lim(o.sobe, -0.1, 0.62),
      vivo = calmo ? 0 : 1,
      az = 0.1 * Math.sin(o.giro - o.base) + 0.012 * Math.sin(tempo * 0.21) * vivo,
      T = tremor * tremor * 0.008,
      dir = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)),
      tras = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)),
      cima = new THREE.Vector3().crossVectors(tras, dir);
    mesa.rotation.set(o.sobe - el, o.giro, 0, 'XYZ');
    /* quanto a arma ocupa vista daqui: a distância e o centro saem direto da conta, sem tentativa */
    const tv = Math.tan((o.fov * Math.PI) / 360),
      th = tv * (innerWidth / innerHeight) * o.lado,
      tl = tv * o.livre;
    let R = -9,
      L = -9,
      C = -9,
      B = -9,
      chao = 9;
    folga += ((atirador.now - atirador.last < 1.6 && atirador.shots > 1 ? 0.57 : 0.47) - folga) * (1 - Math.exp(-dt * 5));
    for (const q of clarao) q.x = folga;
    pente.updateMatrix();
    M.compose(meio.position, meio.quaternion, UM).premultiply(M2.makeRotationFromEuler(mesa.rotation));
    for (const q of pontas) {
      V.copy(q.p);
      if (q.pente) V.applyMatrix4(pente.matrix);
      V.applyMatrix4(M);
      const x = V.dot(dir),
        y = V.dot(cima),
        z = V.dot(tras);
      R = Math.max(R, x / th + z);
      L = Math.max(L, z - x / th);
      C = Math.max(C, y / tl + z);
      B = Math.max(B, z - y / tl);
      chao = Math.min(chao, V.y);
    }
    const j = pronto ? 1 - Math.exp(-dt * 7) : 1;
    pronto = true;
    o.dist += (Math.max((R + L) / 2, (C + B) / 2, o.perto) - o.dist) * j;
    o.dx += ((th * (R - L)) / 2 - o.dx) * j;
    o.dy += ((tl * (C - B)) / 2 - o.dy) * j;
    // nunca encosta no chão: sobe o que faltar
    o.alto += (Math.max(0, CHAO + 0.05 - chao) - o.alto) * j;
    mesa.position.y = o.alto + Math.sin(tempo * 0.9) * 0.005 * vivo;
    const mira = V.set(0, o.alto, 0).addScaledVector(dir, o.dx).addScaledVector(cima, o.dy);
    cam.position.copy(mira).addScaledVector(tras, o.dist / o.zoom ** 0.35);
    cam.position.y = Math.max(cam.position.y, CHAO + 0.09);
    cam.up.set(0, 1, 0);
    cam.lookAt(mira);
    cam.rotateX(T * Math.sin(tempo * 97));
    cam.rotateY(T * Math.sin(tempo * 83 + 1.7));
    cam.rotateZ(T * 0.8 * Math.sin(tempo * 71 + 0.6));
    cam.fov = olho.fov;
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    const P = cam.projectionMatrix.elements,
      z = o.zoom ** 0.65;
    P[0] *= z;
    P[5] *= z;
    P[8] = -o.cx;
    P[9] = -(o.topo + o.cy);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
  }

  /* ---------- um passo do tempo ---------- */
  function passo(real_: number) {
    escala += (alvoEscala - escala) * (1 - Math.exp(-real_ * 9));
    if (Math.abs(alvoEscala - escala) < 0.002) escala = alvoEscala;
    const dt = real_ * escala;
    tempo += dt;
    atirador.step(dt);
    // o próximo tiro da rajada é marcado antes, para sair na hora exata
    const falta = atirador.ahead();
    if (falta !== null && !marcado && falta / escala < 0.035) marcado = estampido(falta / escala);
    for (let i = agenda.length; i--;) if (agenda[i].at <= atirador.now) agenda.splice(i, 1)[0].faz();
    filma(real_);
    pose(dt);
    mesa.updateMatrixWorld(true);
    capsulas.step(dt, CHAO);
    tremor *= Math.exp(-real_ * 7);
    choque += dt;
    look.shock.z = choque * 3.4;
    look.shock.w = choque < 0.3 ? 0.013 * Math.exp(-choque * 13) : 0;
    /* a arma acende da coronha para a boca, e a caverna responde */
    if (desdeAceso >= 0) desdeAceso += real_;
    aceso = calmo ? +(desdeAceso >= 0) : suave(desdeAceso / 2.2);
    const x = desdeAceso < 0 ? -9 : calmo ? 9 : -0.56 + desdeAceso * 0.85;
    arma.body.uAcorda.value = arma.mag.uAcorda.value = velho.d.uAcorda.value = x > 1.2 ? 9 : x;
    fila.steady = lim(aceso * 1.6 - 0.5, 0, 1);
    cena.environmentIntensity = 0.42 + 0.58 * aceso;
    luz.intensity = 0.55 + 2.15 * aceso;
    look.exposure = 0.92 + 0.08 * aceso;
    gruta.anda(dt, 0.72 + 0.28 * aceso, 0.05 + 0.33 * aceso);
    fila.update(atirador.now);
  }

  /* ---------- desenho ---------- */
  const PASSOS = [1, 0.86, 0.74, 0.62, 0.52];
  let q = (navigator.hardwareConcurrency ?? 8) <= 4 ? 1 : 0,
    larg = 0,
    alt = 0,
    quadros = 0;
  function mede() {
    const d = Math.min(devicePixelRatio || 1, 2) * PASSOS[q];
    larg = Math.max(2, Math.round(innerWidth * d));
    alt = Math.max(2, Math.round(innerHeight * d));
    r.setSize(larg, alt, false);
    look.size(larg, alt);
    enquadra();
  }
  const enfeites = () => {
    const l: THREE.Object3D[] = [];
    for (const g of arma.joints.values()) for (const c of g.children) if (c.userData.helper) l.push(c);
    return l;
  };
  function desenha() {
    gruta.ponto(alt, 2 * Math.atan(1 / cam.projectionMatrix.elements[5]) * (180 / Math.PI));
    fx.prepare(cam, -1, alt);
    r.shadowMap.needsUpdate = true;
    const e = q > 2 ? 0.34 : 0.5;
    gruta.reflete(r, cena, cam, Math.round(larg * e), Math.round(alt * e), enfeites());
    r.setRenderTarget(look.rt);
    r.render(cena, cam);
    look.show(quadros++);
  }

  /* ---------- placar e botões ---------- */
  const balas = $('balas'),
    bot = {
      atirar: $('atirar'),
      pente: $('pente'),
      lenta: $('lenta'),
      mudo: $('mudo'),
      rec: $('recarregar'),
      fer: $('ferrolho'),
      cristal: $('som-cristal'),
      real: $('som-real'),
    };
  // trinta lascas em volta do gatilho: uma para cada bala
  balas.innerHTML = Array.from({ length: 30 }, (_, i) => {
    const a = (i / 30) * 2 * Math.PI - Math.PI / 2 + Math.PI / 30,
      p = (r: number, d: number) => `${(Math.cos(a + d) * r).toFixed(2)} ${(Math.sin(a + d) * r).toFixed(2)}`;
    return `<path d="M${p(43.5, 0)}L${p(48.5, 0.078)}L${p(57 - (i % 2) * 2.4, 0.012)}L${p(48.5, -0.078)}Z"/>`;
  }).join('');
  let visto = '';
  function conta() {
    const n = atirador.rounds,
      a = atirador.act,
      k = `${n}|${a?.id}|${atirador.inside}|${atirador.chamber}`;
    if (k === visto) return;
    visto = k;
    $('conta').textContent = String(n);
    [...balas.children].forEach((b, i) => b.setAttribute('class', i < n ? 'tem' : ''));
    const fora = !atirador.inside;
    bot.pente.querySelector('span')!.textContent = fora && a?.id !== 'recarga' && a?.id !== 'vazia' ? 'Pôr o pente' : 'Tirar o pente';
    for (const b of [bot.pente, bot.rec, bot.fer]) b.setAttribute('aria-disabled', String(!!a));
  }
  const aperta = () => {
      if (desdeAceso < 0.4) return;
      voz.unlock();
      bot.atirar.classList.add('aperta');
      atirador.press();
    },
    solta = () => {
      bot.atirar.classList.remove('aperta');
      atirador.release();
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
    if (e.detail || atirador.now - atirador.last < 0.5) return;
    aperta();
    solta();
  });
  const troca = (sim: boolean) => {
    real = sim;
    bot.cristal.setAttribute('aria-pressed', String(!sim));
    bot.real.setAttribute('aria-pressed', String(sim));
  };
  const faz = {
    recarrega: () => atirador.reload(),
    pente: () => atirador.swap(),
    ferrolho: () => atirador.rack(),
    lenta: () => {
      alvoEscala = alvoEscala < 1 ? 1 : 0.09;
      bot.lenta.setAttribute('aria-pressed', String(alvoEscala < 1));
      zumbido?.rate.setTargetAtTime(alvoEscala < 1 ? 0.6 : 1, 0, 0.1);
    },
    mudo: () => {
      voz.mute = !voz.mute;
      bot.mudo.setAttribute('aria-pressed', String(voz.mute));
      bot.mudo.setAttribute('aria-label', voz.mute ? 'Ligar o som' : 'Desligar o som');
    },
  };
  const clica = (b: HTMLElement, f: () => unknown) =>
    b.addEventListener('click', () => {
      voz.unlock();
      f();
      conta();
    });
  clica(bot.rec, faz.recarrega);
  clica(bot.pente, faz.pente);
  clica(bot.fer, faz.ferrolho);
  clica(bot.lenta, faz.lenta);
  clica(bot.mudo, faz.mudo);
  clica(bot.cristal, () => troca(false));
  clica(bot.real, () => troca(true));

  /* ---------- girar, aproximar ---------- */
  const arrasta = new Map<number, { x: number; y: number }>();
  let toque = { t: 0, x: 0, y: 0 },
    ult = 0;
  const perto = (s: number, x: number, y: number) => {
      const z = lim(olho.alvoZ * s, 0.75, 4.5),
        k = z / olho.alvoZ,
        mx = (x / innerWidth) * 2 - 1,
        my = 1 - (y / innerHeight) * 2 - olho.topo;
      olho.alvoX = mx - (mx - olho.alvoX) * k;
      olho.alvoY = my - (my - olho.alvoY) * k;
      olho.alvoZ = z;
      segura();
    },
    segura = () => {
      const m = Math.max(0, olho.alvoZ - 0.8);
      olho.alvoX = lim(olho.alvoX, -m, m);
      olho.alvoY = lim(olho.alvoY, -m * 0.6, m * 0.6);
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
        alvoS: 0.2,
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
    if (gira) {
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
  document.addEventListener('visibilitychange', () => {
    solta();
    voz.sleep(document.hidden);
  });

  /* ---------- aquecer: tudo o que o primeiro tiro usa já fica pronto na placa ---------- */
  mede();
  passo(0);
  await r.compileAsync(cena, cam);
  velho.g.visible = true;
  capsulas.throw(new THREE.Vector3(), QI, V.set(0, 0, 0), W.set(0, 0, 0));
  capsulas.step(0, CHAO);
  for (const ev of ['tiro', 'carregador_trava', 'carregador_cai']) fila.fire(ev, -0.02);
  fila.steady = 1;
  fila.update(0);
  desenha();
  fila.clear();
  capsulas.clear();
  velho.g.visible = false;
  conta();

  /* ---------- começar ---------- */
  function acende() {
    voz.unlock();
    desdeAceso = 0;
    soa('carregador_trava');
    gruta.bate(-0.4, 0, 1.1);
    fase('pronta');
    bot.atirar.focus({ preventScroll: true });
    bot.atirar.blur();
    // o que falta dos sons chega enquanto a pessoa olha
    void (async () => {
      for (const f of depois.filter((f) => /zumbido/.test(f)).concat(depois.filter((f) => !/zumbido/.test(f)))) {
        await voz.open(f, await baixa(f));
        if (/zumbido/.test(f)) {
          zumbido = voz.play('Zumbido dos cristais', { loop: true, gain: 0, echo: 0 });
          zumbido?.gain.setTargetAtTime(1, 0, 1.2);
        }
      }
    })().catch(() => {});
  }
  $('acender').addEventListener('click', acende);
  $('barra').hidden = true;
  $('peso').hidden = true;
  $('acender').hidden = false;
  fase('espera');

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
    if (ms > 250) return;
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
  if (location.search.includes('teste'))
    Object.assign(window, {
      vitrine: {
        THREE,
        r,
        cena,
        cam,
        arma,
        atirador,
        fila,
        fx,
        gruta,
        look,
        olho,
        mola,
        voz,
        capsulas,
        luz,
        faz,
        aperta,
        solta,
        acende,
        passo,
        desenha,
        mede,
        para: () => (parado = true),
        qualidade: (n: number) => ((q = n), mede()),
        corre: () => ((parado = false), (antesT = performance.now()), requestAnimationFrame(quadro)),
      },
    });
}
monta().catch((e) => {
  console.error(e);
  $('peso').textContent = e?.message?.includes('WebGL') ? e.message : 'A arma não carregou. Confira a internet e abra a página de novo.';
  fase('erro');
});
