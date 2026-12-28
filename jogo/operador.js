// O operador: esqueleto, camadas de animação, mira do tronco, arma na mão e braço esquerdo ajustado a cada arma.
import * as T from './lib/tres.js';
import { comLuz, comTom, pinta } from './mundo.js';
import { uniformesDaRoupa, poeParte, parteDosBracos, pintaRoupa } from './visual.js';
import { poeEnergia, doisPentes, anda as andaCristal } from './cristal.js';
import { alonga, Manejo } from './manejo.js';
const V = () => new T.Vector3(), Q = () => new T.Quaternion(), BAIXO = /^(hips|thigh|shin|foot|toes|Apoio_do_joelho)/, limpa = (s) => s.replace(/\s/g, '_').replace(/[[\].:/]/g, '');
/** onde a mão esquerda segura cada arma, a partir do centro da empunhadura, e o que mais muda de uma para outra. A M4A1 é a medida de base */
export const ARMAS = [
  { id: 'm4a1mk2', nome: 'M4A1 MK2', calibre: '5,56 mm', apoio: [0.215, 0.08], pente: [0.13, 0.06], gatilho: [0.05, 0.019], cad: 0.085, auto: true, tiros: 30, som: 1, tiro: 'Rajada', luneta: 4, lente: [-0.151, 0.071, 0.0176], ocular: [-0.1562, 0.0179], capa: '#ff9a4a', reticulo: 0 },
  { id: 'ak47dragao', nome: 'AK-47 Dragão', calibre: '7,62 mm', apoio: [0.262, 0.085], pente: [0.165, 0.047], cad: 0.1, auto: true, tiros: 30, som: 0.82, tiro: 'Rajada' },
  { id: 'akcristal', nome: 'AK Dragão de Cristal', curto: 'AK de Cristal', calibre: '7,62 mm', apoio: [0.262, 0.085], pente: [0.165, 0.047], cad: 0.1, auto: true, tiros: 30, som: 0.82, tiro: 'Rajada', cristal: true },
  { id: 'akm', nome: 'AKM', calibre: '7,62 mm', apoio: [0.262, 0.085], pente: [0.165, 0.047], cad: 0.1, auto: true, tiros: 30, som: 0.82, tiro: 'Rajada' },
  { id: 'scarl', nome: 'SCAR-L', calibre: '5,56 mm', apoio: [0.255, 0.075], pente: [0.129, 0.06], cad: 0.1, auto: true, tiros: 30, som: 0.96, tiro: 'Rajada', atras: 0.23 },
  { id: 'parafal', nome: 'ParaFAL', calibre: '7,62 mm', apoio: [0.285, 0.085], pente: [0.196, 0.046], cad: 0.09, auto: true, tiros: 20, som: 0.74, tiro: 'Rajada' },
  { id: 'mp5a3', nome: 'MP5A3', calibre: '9 mm', apoio: [0.25, 0.07], pente: [0.165, 0.05], cad: 0.075, auto: true, tiros: 30, som: 1.25, tiro: 'Rajada' },
  { id: 'ump45', nome: 'UMP45', calibre: '.45', apoio: [0.262, 0.073], pente: [0.154, 0.05], cad: 0.1, auto: true, tiros: 25, som: 1.1, tiro: 'Rajada', atras: 0.24 },
  { id: 'rem870', nome: 'Remington 870', calibre: 'calibre 12', apoio: [0.325, 0.026], pente: [0.2, 0.03], cad: 1.0, tiros: 7, som: 0.55, tiro: 'Atirar e bombear', cicla: 'eixo_telha', cartucho: true, chumbos: 9 },
  { id: 'puma', nome: 'Rossi Puma', calibre: '.38', apoio: [0.268, 0.045], pente: [0.12, 0.04], cad: 1.25, tiros: 10, som: 0.9, tiro: 'Atirar e recarregar', direita: 'eixo_alavanca', cartucho: true },
  { id: 'awm', nome: 'AWM', calibre: '.338', apoio: [0.27, 0.06], pente: [0.182, 0.036], cad: 1.75, tiros: 5, som: 0.5, tiro: 'Atirar e ciclar', direita: 'eixo_giro', puxa: true, luneta: 7, lente: [-0.2955, 0.063, 0.0184], ocular: [-0.3005, 0.0184], capa: '#8a6bff', reticulo: 1 },
  { id: 'glock17', nome: 'Glock 17', calibre: '9 mm', pistola: true, cad: 0.13, tiros: 17, som: 1.4, atras: 0.34 },
];
const M4 = ARMAS[0];
/** o modelo sai com os nomes de osso que a Unity reconhece; aqui dentro eles são curtos */
const OSSO = { Hips: 'hips', Spine: 'spine', Chest: 'chest', Neck: 'neck', Head: 'head' }; for (const [l, s] of [['Left', 'L'], ['Right', 'R']]) for (const [a, b] of [['Shoulder', 'clavicle'], ['UpperArm', 'upperarm'], ['LowerArm', 'forearm'], ['Hand', 'hand'], ['UpperLeg', 'thigh'], ['LowerLeg', 'shin'], ['Foot', 'foot'], ['Toes', 'toes']]) OSSO[l + a] = `${b}_${s}`;
/** uma metade do corpo: toca um clipe por vez, com passagem suave */
class Camada {
  constructor(mix, clipes, ok) { this.a = new Map(); for (const c of clipes) { const L = c.tracks.filter((t) => ok(t.name.split('.')[0])); if (!L.length) continue; const a = mix.clipAction(new T.AnimationClip(c.name + (ok('hips') ? ' baixo' : ok('head') ? ' cima' : ' noite'), c.duration, L)); a.enabled = true; a.setEffectiveWeight(0); this.a.set(c.name, a); } this.peso = new Map(); this.nome = ''; }
  toca(nome, { some = 0.18, laco = true, vel = 1, do0 = false, junto } = {}) {
    const a = this.a.get(nome); if (!a) { if (!nome) { this.nome = ''; this.velSome = 1 / (0.2); } return; } a.setEffectiveTimeScale(vel); if (nome === this.nome && !do0) return; if (nome !== this.nome || do0) { a.setLoop(laco ? T.LoopRepeat : T.LoopOnce, Infinity); a.clampWhenFinished = !laco; if (!a.isRunning() || do0 || !laco) { a.reset(); a.play(); } a.paused = false; if (junto && junto.nome === nome) a.time = junto.a.get(nome).time; if (!this.peso.has(a)) this.peso.set(a, 0); this.nome = nome; this.velSome = 1 / Math.max(0.001, some); }
  }
  anda(dt) { const at = this.a.get(this.nome); let s = 0; for (const [a, w] of this.peso) { const n = a === at ? Math.min(1, w + dt * this.velSome) : Math.max(0, w - dt * this.velSome); this.peso.set(a, n); s += n; } for (const [a, w] of this.peso) { a.setEffectiveWeight(s ? w / s : 0); if (!w && a !== at) { a.stop(); this.peso.delete(a); } } }
  get acao() { return this.a.get(this.nome); }
}
export class Operador {
  /** pecas: de abrePecas, diz a que peça da roupa cada vértice pertence */
  constructor(gltf, uni, cena, pecas) {
    this.uni = uni; this.roupa = uniformesDaRoupa(); this.raiz = new T.Group(); this.corpo = gltf.scene; this.raiz.add(this.corpo); cena.add(this.raiz); this.cena = cena; this.o = {}; this.malhas = []; this.vivos = [];
    for (const c of gltf.animations) for (const t of c.tracks) { const i = t.name.lastIndexOf('.'), n = OSSO[t.name.slice(0, i)]; if (n) t.name = n + t.name.slice(i); }
    this.corpo.traverse((o) => { o.name = OSSO[o.name] ?? o.name; this.o[o.name] = o; if (o.isMesh) { this.malhas.push(o); this.veste(o); } });
    for (const m of this.malhas) poeParte(m, m.isSkinnedMesh && !/lente/.test(m.material.name) ? pecas?.(m.material.name, m.geometry.attributes.position.count) : null);
    this.mix = new T.AnimationMixer(this.corpo); this.clipes = gltf.animations; const bx = (n) => BAIXO.test(n), nv = (n) => /^(Eixo_do_braço|Trilho_do_braço|Eixo_da_ponte)$/.test(n); this.camadaNoite = () => new Camada(this.mix, gltf.animations.filter((c) => /visão noturna/.test(c.name)), nv);
    this.baixo = new Camada(this.mix, gltf.animations, bx); this.cima = new Camada(this.mix, gltf.animations, (n) => !bx(n) && !nv(n));
    this.E = this.o['Encaixe_da_arma']; this.rep = {}; for (const n of ['eixo_carregador', 'eixo_carregador_novo', 'eixo_ferrolho', 'eixo_gatilho', 'eixo_retem', 'eixo_retem_ferrolho', 'eixo_alavanca', 'eixo_capsula']) { const o = this.o[n]; if (o) this.rep[n] = { o, p: o.position.clone(), q: o.quaternion.clone() }; }
    this.P = this.o['Pistola']; this.repP = {}; for (const [a, b] of [['Ferrolho_da_pistola', 'eixo_ferrolho'], ['Gatilho_da_pistola', 'eixo_gatilho'], ['Cápsula_da_pistola', 'eixo_capsula']]) { const o = this.o[a]; if (o) this.repP[b] = { o, p: o.position.clone(), q: o.quaternion.clone() }; }
    for (const m of this.malhas) if (/istola/.test(m.name)) m.userData.pistola = true;
    this.arma = new T.Group(); this.arma.matrixAutoUpdate = false; cena.add(this.arma); this.armas = new Map(); this.mira = 0; this.alvo = { yaw: 0, pitch: 0 }; this.giroPernas = 0; this.recuo = 0; this.mE = new T.Matrix4(); this.passada = 0; this.raiz.updateMatrixWorld(true); this.manejo = new Manejo(this);
  }
  /** braços com mais malha e textura, para a primeira pessoa: mesmos ossos, mesmo movimento */
  bracosDePerto(gltf) {
    const L = []; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((m) => { if (m.isSkinnedMesh) { L.push(m); for (const b of m.skeleton.bones) b.name = OSSO[b.name] ?? b.name; } }); this.perto = L; alonga(L);
    for (const m of L) { const ossos = m.skeleton.bones.map((b) => this.o[OSSO[b.name] ?? b.name]); if (ossos.some((b) => !b)) throw new Error('braços: osso que falta'); const k = m.skeleton.boneInverses; this.corpo.add(m); m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.setScalar(1); m.bind(new T.Skeleton(ossos, k), new T.Matrix4()); parteDosBracos(m); this.veste(m); m.visible = false; }
    // do cotovelo para cima o braço é parte da camisa: entra só o pedaço preso ao braço, sem o tronco
    for (const v of this.malhas) if (/bracos/i.test(v.material.name)) {
      const g = v.geometry, J = g.attributes.skinIndex, W = g.attributes.skinWeight, X = g.index, B = v.skeleton.bones.map((b) => /upperarm|UpperArm/.test(b.name)), I = [], q = (i) => { let k = 0; for (let c = 0; c < 4; c++) if (B[J.getComponent(i, c)]) k += W.getComponent(i, c); return k; };
      for (let i = 0; i < X.count; i += 3) { const t = [X.getX(i), X.getX(i + 1), X.getX(i + 2)], k = t.map(q); if (Math.min(...k) > 0.3 && k[0] + k[1] + k[2] > 1.35) I.push(...t); }
      const n = new T.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(I); const m = new T.SkinnedMesh(n, v.material); v.parent.add(m); m.position.copy(v.position); m.quaternion.copy(v.quaternion); m.scale.copy(v.scale); m.bind(v.skeleton, v.bindMatrix); m.frustumCulled = false; m.visible = false; L.push(m);
    }
  }
  /** a pistola que está na mão é a própria Glock do arsenal */
  get glock() { return !!(this.info?.pistola && this.w?.pistola); }
  veste(o) { o.castShadow = false; o.receiveShadow = true; o.frustumCulled = false; const M = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => { if (!m.userData.luz) { if (/^(OPERADOR|BRACOS)/.test(m.name)) m.userData.roupa = this.roupa; comLuz(m, this.uni, true); m.userData.luz = true; } return m; }); this.vivos.push(...M); o.layers.enable(1); }
  /** roupa do corpo e dos braços da primeira pessoa */
  farda(partes) { pintaRoupa(this.roupa, partes); }
  /** pintura de uma arma já aberta */
  pintaArma(id, tons, p) { this.armas.get(id)?.g.traverse((o) => { if (o.isMesh) for (const k of [o.material].flat()) pinta(k, tons, p); }); }
  poeArma(info, gltf) {
    let w = this.armas.get(info.id);
    if (!w && gltf) { const g = gltf.scene, n = {}; g.traverse((o) => { n[o.name] = o; if (o.isMesh) { for (const m of [o.material].flat()) if (!m.transparent) { comTom(m, 2.4); if (info.cristal && !m.userData.cristal) poeEnergia(m, /_CRISTAL$/.test(m.name)); } this.veste(o); } }); const d = n.soquete_mao_direita ? n.soquete_mao_direita.position : new T.Vector3(-0.18, -0.08, 0); w = { g, n, d: d.clone(), rep: {}, mix: new T.AnimationMixer(g), cl: new Map(gltf.animations.map((c) => [c.name, c])), pistola: !!(info.pistola && this.P) }; if (w.pistola) w.d.set(-0.158, -0.07, 0); else if (this.pg?.armas[info.id]) w.d.add(this.pg.armas[info.id].passo); for (const k in n) if (k.startsWith('eixo_') && !k.endsWith('_malha')) w.rep[k] = { p: n[k].position.clone(), q: n[k].quaternion.clone() }; this.pente2(w); if (info.cristal) w.pentes = doisPentes(w, (o) => this.veste(o)); this.armas.set(info.id, w); }
    if (!w) return false; this.arma.clear(); this.w = w; this.info = info; w.g.position.copy(w.d).negate(); this.arma.add(w.g); w.mix.stopAllAction(); this.solta(); return true;
  }
  /** volta as peças da arma ao lugar */
  solta() { const w = this.w; for (const k in w.rep) { w.n[k].position.copy(w.rep[k].p); w.n[k].quaternion.copy(w.rep[k].q); w.n[k].scale.setScalar(1); } this.some2(w); }
  clipeArma(nome, vel = 1) { const c = this.w?.cl.get(nome); if (!c) return 0; this.w.mix.stopAllAction(); this.solta(); const a = this.w.mix.clipAction(c); a.setLoop(T.LoopOnce); a.clampWhenFinished = false; a.reset(); a.timeScale = vel; a.play(); this.propria = c.duration / vel; return c.duration / vel; }
  mundo(o, v) { return v.setFromMatrixPosition(o.matrixWorld); }
  /** gira um osso no mundo e atualiza os filhos */
  gira(o, q) { const p = o.parent.getWorldQuaternion(Q()), a = p.clone().invert().multiply(q).multiply(p); o.quaternion.premultiply(a); o.updateWorldMatrix(false, true); }
  /** dois ossos até um ponto, mantendo o lado do cotovelo ou joelho; a mão guarda o giro que tinha */
  alcanca(a, b, c, alvo, giro) {
    const A = this.mundo(a, V()), B = this.mundo(b, V()), C = this.mundo(c, V()), qc = c.getWorldQuaternion(Q()), l1 = A.distanceTo(B), l2 = B.distanceTo(C), d0 = V().subVectors(alvo, A), D = Math.min(d0.length(), (l1 + l2) * 0.9985), dir = d0.normalize(), ac = V().subVectors(C, A).normalize();
    const n = V().subVectors(B, A).cross(V().subVectors(C, A)); if (n.lengthSq() < 1e-10) n.set(0, 0, 1); n.normalize(); // plano do cotovelo
    const q0 = Q().setFromUnitVectors(ac, dir); n.applyQuaternion(q0); const cosA = T.MathUtils.clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), pol = V().crossVectors(n, dir).normalize(), nb = V().copy(dir).multiplyScalar(cosA * l1).addScaledVector(pol, -Math.sqrt(1 - cosA * cosA) * l1); if (nb.dot(V().subVectors(B, A).applyQuaternion(q0).addScaledVector(dir, -V().subVectors(B, A).applyQuaternion(q0).dot(dir))) < 0) nb.addScaledVector(pol, 2 * Math.sqrt(1 - cosA * cosA) * l1);
    const u0 = V().subVectors(B, A).applyQuaternion(q0).normalize(); this.gira(a, Q().setFromUnitVectors(u0, nb.clone().normalize()).multiply(q0)); this.mundo(b, B); this.mundo(c, C); this.gira(b, Q().setFromUnitVectors(V().subVectors(C, B).normalize(), V().copy(dir).multiplyScalar(D).add(A).sub(B).normalize()));
    c.quaternion.copy(b.getWorldQuaternion(Q()).invert().multiply(giro ?? qc)); c.updateWorldMatrix(false, true);
  }
  /** o misturador só escreve num osso quando a animação muda: o que o jogo girou por cima tem de sair antes de cada quadro */
  anima(dt) { this.ossos ??= Object.values(this.o).filter((o) => o.isBone).map((o) => ({ o, q: o.quaternion.clone() })); for (const x of this.ossos) x.o.quaternion.copy(x.q); this.baixo.anda(dt); this.cima.anda(dt); this.mix.update(dt); for (const x of this.ossos) x.q.copy(x.o.quaternion); this.corpo.updateWorldMatrix(true, true); }
  /** um quadro: anima, vira as pernas para onde anda, aponta o tronco e encaixa a arma */
  quadro(dt, e) {
    const w = this.w, o = this.o; this.ombro0 ??= o.upperarm_L.position.clone(); o.upperarm_L.position.copy(this.ombro0); this.anima(dt); const pist = !!this.info?.pistola; // a pistola mora no coldre da coxa: na mão, ela acompanha a mão
    if (pist && this.P) this.naMao = o.hand_R.matrixWorld.clone().invert().multiply(this.P.matrixWorld);
    const Y = new T.Vector3(0, 1, 0); this.giroPernas += (e.giroPernas - this.giroPernas) * Math.min(1, dt * 9); if (Math.abs(this.giroPernas) > 0.01) { this.gira(o.hips, Q().setFromAxisAngle(Y, this.giroPernas)); this.gira(o.spine, Q().setFromAxisAngle(Y, -this.giroPernas)); }
    if (e.passoAgachado > 0.01) this.andaAgachado(dt, e);
    this.recuo = Math.max(0, this.recuo - dt * 7);
    // tronco: leva o cano até a direção do olhar
    this.mira += ((e.aponta ? 1 : 0) - this.mira) * Math.min(1, dt * 11); if (this.E && this.mira > 0.01) for (const [osso, f] of [['spine', 0.5], ['chest', 1]]) { const X = this.cano(V()), dir = V().set(Math.sin(e.yaw) * Math.cos(e.pitch), Math.sin(e.pitch + this.recuo * 0.035), Math.cos(e.yaw) * Math.cos(e.pitch)); const q = Q().setFromUnitVectors(X, dir.normalize()); if (2 * Math.acos(Math.min(1, Math.abs(q.w))) < 1.6) this.gira(o[osso], Q().slerp(q, f * this.mira)); }
    else if (o.neck) { this.gira(o.neck, Q().setFromAxisAngle(V().set(1, 0, 0).applyAxisAngle(Y, e.yaw), -e.pitch * 0.55 * (1 - this.mira))); if (e.vira) { this.gira(o.neck, Q().setFromAxisAngle(Y, e.vira * 0.45)); this.gira(o.head, Q().setFromAxisAngle(Y, e.vira * 0.45)); } }
    if (!w) return; this.arma.visible = pist ? w.pistola : !w.pistola && e.temArma !== false; if (!this.arma.visible) return;
    // a arma fica onde a mão direita está; daqui em diante a mão pode sair dela sem levar a arma junto
    this.mE.copy(this.encaixe()); this.uni.uGrude.value.copy(this.mE).invert(); const rec = V().set(-this.recuo * 0.012, 0, 0); this.arma.matrix.copy(this.mE).multiply(new T.Matrix4().makeTranslation(rec.x, 0, 0)); this.arma.updateMatrixWorld(true);
    if (this.propria > 0) { this.propria -= dt; w.mix.update(dt); if (this.propria <= 0) { w.mix.stopAllAction(); this.solta(); } } else this.copiaPecas(w, pist ? this.repP : this.rep);
    this.arma.updateMatrixWorld(true); if (w.pentes) { andaCristal(dt); w.pentes.anda(dt, this.aoQuebrar); } this.alvoE = null; this.solto = !!(e.cotovelo && e.ombro); this.maos(w); this.desceOmbro(e.cotovelo ? e.ombro : null); if (e.cotovelo) for (const [l, k] of [['L', 1], ['R', 0.5]]) this.baixaCotovelo(l, e.cotovelo * k);
  }
  encaixe() { return this.info?.pistola && this.naMao ? (this.mP ??= new T.Matrix4()).multiplyMatrices(this.o.hand_R.matrixWorld, this.naMao) : this.E.matrixWorld; }
  cano(v) { return v.set(1, 0, 0).transformDirection(this.encaixe()); }
  /** carregador, ferrolho e gatilho seguem a animação feita com a M4A1, no lugar de cada arma */
  /** a recarga usa dois carregadores, o que cai e o que entra; a arma traz um só, então o segundo é uma cópia que divide a mesma malha */
  pente2(w) { const c = w.n.eixo_carregador; if (!c || w.pistola) return; const n = c.clone(true); n.name = 'eixo_carregador_novo'; n.visible = false; c.parent.add(n); w.n.eixo_carregador_novo = n; w.rep.eixo_carregador_novo = { p: c.position.clone(), q: c.quaternion.clone() }; }
  /** o novo só aparece enquanto o velho está fora do lugar */
  some2(w) { const c = w.n.eixo_carregador, n = w.n.eixo_carregador_novo; if (n) n.visible = n.scale.x > 0.5 && c.position.distanceTo(w.rep.eixo_carregador.p) > 0.2; }
  copiaPecas(w, R) { for (const k in R) { const r = R[k], d = w.rep[k], n = w.n[k]; if (!n || !d) continue; n.position.copy(d.p).add(V().subVectors(r.o.position, r.p)); n.quaternion.copy(d.q).multiply(r.q.clone().invert().multiply(r.o.quaternion)); n.scale.copy(r.o.scale); } this.some2(w); }
  /** pegada medida de cada arma (ferramentas/pegada.ts): giros prontos para os ossos; a base é a da M4A1, lida da própria animação */
  usaPegadas(j) {
    const f = (g) => { if (!g) return g; const r = { p: V().fromArray(g.p), q: Q().fromArray(g.q), d: g.d.map((q) => Q().fromArray(q)) }; for (const k of ['no', 'puxa']) if (g[k]) r[k] = g[k].map((q) => Q().fromArray(q)); return r; };
    const o = this.o, lados = [['L', 'Left'], ['R', 'Right']]; this.juntas = Object.fromEntries(lados.map(([l, n]) => [l, ['Thumb', 'Index', 'Middle', 'Ring', 'Little'].flatMap((d) => ['Proximal', 'Intermediate', 'Distal'].map((j) => o[n + d + j]))])); this.torce = Object.fromEntries(lados.map(([l, n]) => [l, [[o[n + 'LowerArmTwist'], 1 / 3], [o[n + 'LowerArmTwist2'], 2 / 3]].filter((x) => x[0])])); if (!this.E) return;
    const mx = new T.AnimationMixer(this.corpo), em = (nome, t) => { mx.stopAllAction(); const c = this.clipes.find((x) => x.name === nome); mx.clipAction(c).play(); mx.setTime(Math.min(t, c.duration - 1e-3)); this.corpo.updateMatrixWorld(true); return c.duration; };
    const tira = (l, M) => { const m = o['hand_' + l].matrixWorld.clone().premultiply(M.clone().invert()), r = { p: V(), q: Q(), d: this.juntas[l].map((b) => b.quaternion.clone()) }; m.decompose(r.p, r.q, V()); return r; };
    em('Arma baixa', 0); const D = tira('R', this.E.matrixWorld); em('Mirar', 0); const E = tira('L', this.E.matrixWorld); D.no = this.juntas.R.slice(3, 6).map((b) => b.quaternion.clone());
    // no carregador: o instante em que ele já saiu do lugar e a mão o leva sem escorregar
    const c = this.rep.eixo_carregador_novo, n = 90; let P, menor = Infinity, antes; const dur = em('Recarregar', 0); for (let i = 1; i < n; i++) { em('Recarregar', (dur * i) / n); if (c.o.scale.x < 0.5 || c.o.position.distanceTo(c.p) < 0.03) { antes = null; continue; } const h = tira('L', c.o.matrixWorld); if (antes) { const v = h.p.distanceTo(antes.p) + 0.1 * h.q.angleTo(antes.q); if (v < menor) { menor = v; P = h; } } antes = h; }
    mx.stopAllAction(); mx.uncacheRoot(this.corpo); this.corpo.updateMatrixWorld(true);
    this.pg = { base: { D, E, P }, armas: Object.fromEntries(Object.entries(j).map(([k, x]) => { const m = x.medidas.gatilho, r = Object.fromEntries(['D', 'E', 'P', 'F'].map((q) => [q, f(x[q])])); r.passo = V().set(m.frente / 1000 - M4.gatilho[0], m.alto / 1000 - M4.gatilho[1], 0); r.D.p.sub(r.passo); r.E.p.sub(r.passo); return [k, r]; })) };
  }
  /** leva a mão da pegada A (a da animação) para a pegada B (a desta arma), nos eixos de Ma e Mb; o que a mão estiver fazendo a mais continua */
  pega(l, A, Ma, B, Mb, k, dedos = true) {
    if (k < 0.002) return; const o = this.o, h = o['hand_' + l], ia = Q().setFromRotationMatrix(Ma), ib = Q().setFromRotationMatrix(Mb), q = h.getWorldQuaternion(Q()), p = this.mundo(h, V());
    const pa = V().copy(p).applyMatrix4(Ma.clone().invert()).sub(A.p), alvo = V().copy(B.p).add(pa).applyMatrix4(Mb), qa = ib.multiply(B.q).multiply(A.q.clone().invert()).multiply(ia.invert()).multiply(q);
    this.leva(l, p.lerp(alvo, k), q.slerp(qa, k)); if (dedos) this.fecha(l, A, B, k);
  }
  /** ombro que avança: a clavícula gira só o que falta para a mão chegar com o cotovelo ainda dobrado, até 20 graus */
  avanca(l, p) {
    const o = this.o, c = o['clavicle_' + l], C = this.mundo(c, V()), A = this.mundo(o['upperarm_' + l], V()), B = this.mundo(o['forearm_' + l], V()), L = 0.965 * (A.distanceTo(B) + B.distanceTo(this.mundo(o['hand_' + l], V()))); if (A.distanceTo(p) <= L) return;
    const u = V().subVectors(A, C), e = V().crossVectors(u, V().subVectors(p, A)).normalize(), falta = (g) => V().copy(u).applyAxisAngle(e, g).add(C).distanceTo(p) - L; let a = 0, b = 0.35; if (falta(b) < 0) for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (falta(m) > 0) a = m; else b = m; } this.gira(c, Q().setFromAxisAngle(e, b));
  }
  /** pulso no lugar; o antebraço divide o giro da mão com o pulso, como numa pessoa */
  leva(l, p, q) {
    if (l === 'L') { this.alvoE = p.clone(); if (!this.solto) this.avanca(l, p); }
    const o = this.o, h = o['hand_' + l], f = o['forearm_' + l], y = (a) => 2 * Math.atan2(a.y, a.w), n = (a) => Math.atan2(Math.sin(a), Math.cos(a)), t0 = y(h.quaternion); this.alcanca(o['upperarm_' + l], f, h, p, q); const dt = n(y(h.quaternion) - t0);
    for (const [b, k] of this.torce[l]) b.quaternion.multiply(Q().setFromAxisAngle(V().set(0, 1, 0), dt * k)); f.updateWorldMatrix(false, true);
  }
  /** cada junta anda a diferença entre as duas pegadas */
  fecha(l, A, B, k) {
    const U = this.juntas[l], I = Q(); for (let i = 0; i < 15; i++) {
      const b = U[i]; let d = B.d[i].clone().multiply(A.d[i].clone().invert());
      if (i > 2 && i < 6 && A.no && B.no) { const a0 = b.quaternion.angleTo(A.d[i]), a1 = b.quaternion.angleTo(A.no[i - 3]), t = a0 / (a0 + a1 || 1); d.slerp(B.no[i - 3].clone().multiply(A.no[i - 3].clone().invert()), t); }
      b.quaternion.premultiply(I.identity().slerp(d, k)); }
    this.o['hand_' + l].updateWorldMatrix(false, true);
  }
  /** quanto a mão está nesta pegada: 1 = nela, 0 = a mais de um palmo */
  nela(l, A, M) { const p = this.mundo(this.o['hand_' + l], V()).applyMatrix4(M.clone().invert()); return 1 - T.MathUtils.smoothstep(p.distanceTo(A.p), 0.015, 0.11); }
  maos(w) {
    const I = this.info, o = this.o; if (I === M4) return; if (I.pistola) return this.trocaPente(w); const g = this.pg?.armas[I.id], a = this.pg?.base; if (!g) return;
    const M = this.mE, cart = this.rep.eixo_carregador, novo = this.rep.eixo_carregador_novo, mp = w.n.eixo_carregador;
    // mão direita no cabo desta arma
    this.pega('R', a.D, M, g.D, M, this.nela('R', a.D, M));
    // mão esquerda: no guarda-mão ou no carregador, o que estiver mais perto
    const Me = M.clone(); if (I.cicla && w.n[I.cicla]) Me.multiply(new T.Matrix4().makeTranslation(w.n[I.cicla].position.x - w.rep[I.cicla].p.x, 0, 0));
    const L = [[this.nela('L', a.E, M), a.E, M, g.E, Me]]; for (const r of [cart, novo]) if (r && r.o.scale.x > 0.5) { const k = this.nela('L', a.P, r.o.matrixWorld); if (g.P && mp) { const b = w.rep.eixo_carregador, X = new T.Matrix4().compose(V().copy(b.p).add(r.o.position).sub(cart.p).sub(w.d), r.o.quaternion, new T.Vector3(1, 1, 1)).premultiply(M); L.push([k, a.P, r.o.matrixWorld, g.P, X]); } else L.push([k, a.P, r.o.matrixWorld, a.P, new T.Matrix4().makeTranslation(I.pente[0] - g.passo.x - M4.pente[0], I.pente[1] - g.passo.y - M4.pente[1], 0).premultiply(M).multiply(M.clone().invert()).multiply(r.o.matrixWorld)]); }
    const m = L.reduce((x, y) => (y[0] > x[0] ? y : x)); this.pega('L', ...m.slice(1), m[0]);
    // ferrolho e alavanca são da mão direita
    if (I.direita && this.propria > 0) { const n = w.n[I.direita], r = w.rep[I.direita]; if (n) {
      if (I.puxa && g.F) { const c = w.cl.get(I.tiro), t = c.duration - this.propria, S = T.MathUtils.smoothstep, k = S(t, 0.42, 0.7) * (1 - S(t, 1.65, 1.95)), X = new T.Matrix4().multiplyMatrices(n.matrixWorld, new T.Matrix4().makeRotationFromQuaternion(r.q.clone().invert())), R = this.mundo(o.hand_R, V()), q = o.hand_R.getWorldQuaternion(Q()), alvo = V().copy(g.F.p).applyMatrix4(X), giro = Q().setFromRotationMatrix(M).slerp(Q().setFromRotationMatrix(X), 0.35).multiply(g.F.q); this.leva('R', R.lerp(alvo, k).addScaledVector(V().set(0, 0, 1).transformDirection(M), 0.05 * Math.sin(Math.PI * k) * (k < 1 ? 1 : 0)), q.slerp(giro, k)); this.fecha('R', { d: this.juntas.R.map((b) => b.quaternion.clone()) }, g.F, k); }
      else { const D = n.parent.matrixWorld.clone().multiply(n.matrix).multiply(new T.Matrix4().compose(r.p, r.q, new T.Vector3(1, 1, 1)).invert()).multiply(n.parent.matrixWorld.clone().invert()), q = o.hand_R.getWorldQuaternion(Q()); this.leva('R', this.mundo(o.hand_R, V()).applyMatrix4(D), Q().setFromRotationMatrix(D).multiply(q)); } } }
  }
  /** recarga da pistola: a mão esquerda leva o carregador para fora e traz de volta */
  trocaPente(w) {
    const n = w.n.eixo_carregador, c = this.propria > 0 && this.recarga; if (!n || !c) return; const o = this.o, t = c - this.propria, S = T.MathUtils.smoothstep, k = S(t, 0, 0.22) * (1 - S(t, c - 0.35, c - 0.05)), H = this.mundo(o.hand_L, V()), q = o.hand_L.getWorldQuaternion(Q());
    const p = V().copy(w.rep.eixo_carregador.p), d = V().subVectors(n.position, p), alvo = V().copy(p).add(V().set(Math.max(-0.12, Math.min(0.05, d.x)), Math.max(-0.26, d.y), d.z)).add(V().set(0.012, -0.115, -0.03)).sub(w.d).applyMatrix4(this.mE); H.lerp(alvo, k); this.alcanca(o.upperarm_L, o.forearm_L, o.hand_L, H, q);
  }
  /** só na primeira pessoa: o ombro esquerdo desce e o antebraço chega à arma por baixo; a mão não sai do lugar */
  desceOmbro(d) {
    const o = this.o, a = o.upperarm_L; const H = this.alvoE ?? this.mundo(o.hand_L, V()), q = o.hand_L.getWorldQuaternion(Q()); if (!d) return;
    const w = V().set(...d).applyQuaternion(this.corpo.getWorldQuaternion(Q())), A = this.mundo(a, V()), B = this.mundo(o.forearm_L, V()), L = (A.distanceTo(B) + B.distanceTo(this.mundo(o.hand_L, V()))) * 0.93, p = A.clone().add(w), f = V().subVectors(H, p), falta = f.length() - L; if (falta > 0) p.addScaledVector(f.normalize(), falta); a.position.copy(a.parent.worldToLocal(p)); a.updateWorldMatrix(true, true); this.alcanca(a, o.forearm_L, o.hand_L, H, q);
  }
  /** gira o braço em volta da linha ombro–mão até o cotovelo apontar mais para baixo; a mão não sai do lugar e o giro se divide pelo antebraço */
  baixaCotovelo(l, k) {
    const o = this.o, a = o['upperarm_' + l], b = o['forearm_' + l], c = o['hand_' + l], A = this.mundo(a, V()), B = this.mundo(b, V()), C = this.mundo(c, V()), d = V().subVectors(C, A).normalize(), p = V().subVectors(B, A), alvo = V().set(0, -1, 0); p.addScaledVector(d, -p.dot(d)).normalize(); alvo.addScaledVector(d, -alvo.dot(d)).normalize();
    const ang = Math.atan2(V().crossVectors(p, alvo).dot(d), p.dot(alvo)) * k, qm = c.getWorldQuaternion(Q()); this.gira(a, Q().setFromAxisAngle(d, ang)); this.mundo(b, B); const eixo = V().subVectors(this.mundo(c, C), B).normalize(), U = l === 'L' ? 'Left' : 'Right';
    for (const [n, f] of [['LowerArmTwist', 0.36], ['LowerArmTwist2', 0.72]]) if (o[U + n]) this.gira(o[U + n], Q().setFromAxisAngle(eixo, -ang * f)); c.quaternion.copy(b.getWorldQuaternion(Q()).invert().multiply(qm)); c.updateWorldMatrix(false, true);
  }
  /** agachado andando: os pés dão a passada por baixo do corpo parado */
  andaAgachado(dt, e) { this.passada += dt * 1.25; const d = V().set(Math.sin(e.rumo), 0, Math.cos(e.rumo)); for (const [s, f] of [['L', 0], ['R', 0.5]]) { const t = (this.passada + f) % 1, F = this.mundo(this.o['foot_' + s], V()), g = t < 0.55 ? 1 - (2 * t) / 0.55 : -1 + (2 * (t - 0.55)) / 0.45, alto = t < 0.55 ? 0 : Math.sin(((t - 0.55) / 0.45) * Math.PI) * 0.075; F.addScaledVector(d, g * 0.17 * e.passoAgachado); F.y += alto * e.passoAgachado; this.alcanca(this.o['thigh_' + s], this.o['shin_' + s], this.o['foot_' + s], F); } }
  boca(v) { if (this.info?.pistola && !this.glock) return this.cano(v).multiplyScalar(0.17).add(V().setFromMatrixPosition(this.encaixe())); const n = this.w?.n.soquete_boca; return n ? this.mundo(n, v) : this.mundo(this.E, v); }
  /** linha de mira da arma: um ponto atrás dela, por onde o olho enxerga */
  olhoMira(v, atras = 0.13) { const w = this.w, n = w?.n.soquete_mira; if (!n) return null; return v.set(n.position.x - w.d.x - atras, n.position.y - w.d.y + (this.info.alturaMira ?? 0), 0).applyMatrix4(this.mE); }
}
export { limpa };
