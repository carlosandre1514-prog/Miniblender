// O operador: esqueleto, pernas pelos clipes, e tronco, braços e arma pelo manejo (manejo.js).
import * as T from './lib/tres.js';
import { comLuz, comTom, pinta } from './mundo.js';
import { uniformesDaRoupa, poeParte, parteDosBracos, pintaRoupa } from './visual.js';
import { poeEnergia, doisPentes, anda as andaCristal } from './cristal.js';
import { alonga, Manejo } from './manejo.js';
const V = () => new T.Vector3(), Q = () => new T.Quaternion(), BAIXO = /^(hips|thigh|shin|foot|toes|Apoio_do_joelho)/, Y = new T.Vector3(0, 1, 0), lim = T.MathUtils.clamp, limpa = (s) => s.replace(/\s/g, '_').replace(/[[\].:/]/g, '');
/** da arma só mexem as peças: o empurrão do tiro e o jeito da recarga vêm do corpo que a segura */
const soPecas = (c) => new T.AnimationClip(c.name, c.duration, c.tracks.filter((t) => t.name.startsWith('eixo_')));
/** o que muda de uma arma para outra. Como cada uma é segura e recarregada está em acoes.js e em dados/pegadas.json */
export const ARMAS = [
  { id: 'm4a1mk2', nome: 'M4A1', classe: 'Fuzil', calibre: '5,56 mm', cad: 0.085, auto: true, tiros: 30, som: 1, tiro: 'Rajada', luneta: 4, lente: [-0.151, 0.071, 0.0176], ocular: [-0.1562, 0.0179, 0.0236], capa: '#ff9a4a', reticulo: 0 },
  { id: 'ak47dragao', nome: 'Dragão Supremo', classe: 'Fuzil', calibre: '7,62 mm', cad: 0.1, auto: true, tiros: 30, som: 0.82, tiro: 'Rajada' },
  { id: 'akcristal', nome: 'Dragão de Cristal', classe: 'Fuzil', calibre: '7,62 mm', cad: 0.1, auto: true, tiros: 30, som: 0.82, tiro: 'Rajada', cristal: true, claro: 2.4 },
  { id: 'akm', nome: 'AKM', classe: 'Fuzil', calibre: '7,62 mm', cad: 0.1, auto: true, tiros: 30, som: 0.82, tiro: 'Rajada' },
  { id: 'scarl', nome: 'MK16', classe: 'Fuzil', calibre: '5,56 mm', cad: 0.1, auto: true, tiros: 30, som: 0.96, tiro: 'Rajada', atras: 0.22, alturaMira: 0.0245 },
  { id: 'parafal', nome: 'ParaFAL', classe: 'Fuzil', calibre: '7,62 mm', cad: 0.09, auto: true, tiros: 20, som: 0.74, tiro: 'Rajada' },
  { id: 'mp5a3', nome: 'Quati', classe: 'Submetralhadora', calibre: '9 mm', cad: 0.075, auto: true, tiros: 30, som: 1.25, tiro: 'Rajada' },
  { id: 'ump45', nome: 'Caititu', classe: 'Submetralhadora', calibre: '.45', cad: 0.1, auto: true, tiros: 25, som: 1.1, tiro: 'Rajada', atras: 0.25, alturaMira: 0.0118 },
  { id: 'rem870', nome: 'Bacamarte', classe: 'Escopeta', calibre: 'calibre 12', cad: 1.0, tiros: 7, som: 0.55, tiro: 'Atirar e bombear', cicla: 'eixo_telha', cartucho: true, chumbos: 9, atras: 0.15, alturaMira: 0.014 },
  { id: 'puma', nome: 'Boiadeira', classe: 'Carabina', calibre: '.38', cad: 1.25, tiros: 10, som: 0.9, tiro: 'Atirar e recarregar', direita: 'eixo_alavanca', cartucho: true },
  { id: 'awm', nome: 'L115A3', classe: 'Precisão', calibre: '.338', cad: 1.75, tiros: 5, som: 0.5, tiro: 'Atirar e ciclar', direita: 'eixo_giro', puxa: true, luneta: 7, lente: [-0.2955, 0.063, 0.0184], ocular: [-0.3005, 0.0184, 0.0238], capa: '#8a6bff', reticulo: 1 },
  { id: 'glock17', nome: 'Mutuca', classe: 'Pistola', calibre: '9 mm', pistola: true, cad: 0.13, tiros: 17, som: 1.4, atras: 0.34 },
];
/** armas que são só pintura de outra no jogo do celular (godot/LEIAME.md): aqui servem para medir a pegada e gravar os movimentos */
export const SKINS = [
  { id: 'm4a1dragao', nome: 'M4A1 Dragão', classe: 'Fuzil', calibre: '5,56 mm', cad: 0.085, auto: true, tiros: 30, som: 1, tiro: 'Rajada' },
  { id: 'm4a1esmeralda', nome: 'M4A1 Esmeralda', classe: 'Fuzil', calibre: '5,56 mm', cad: 0.085, auto: true, tiros: 30, som: 1, tiro: 'Rajada' },
];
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
    this.E = this.o['Encaixe_da_arma']; this.P = this.o['Pistola'];
    for (const m of this.malhas) if (/istola/.test(m.name)) m.userData.pistola = true;
    this.arma = new T.Group(); this.arma.matrixAutoUpdate = false; cena.add(this.arma); this.armas = new Map(); this.giroPernas = 0; this.recuo = 0; this.propria = 0; this.mE = new T.Matrix4(); this.passada = 0; this.raiz.updateMatrixWorld(true); this.manejo = new Manejo(this);
  }
  /** braços com mais malha e textura, para a primeira pessoa: mesmos ossos, mesmo movimento */
  bracosDePerto(gltf) {
    const L = []; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((m) => { if (m.isSkinnedMesh) { L.push(m); for (const b of m.skeleton.bones) b.name = OSSO[b.name] ?? b.name; } }); this.perto = L; alonga(L);
    for (const m of L) { const ossos = m.skeleton.bones.map((b) => this.o[OSSO[b.name] ?? b.name]); if (ossos.some((b) => !b)) throw new Error('braços: osso que falta'); const k = m.skeleton.boneInverses; this.corpo.add(m); m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.setScalar(1); m.bind(new T.Skeleton(ossos, k), new T.Matrix4()); parteDosBracos(m); this.veste(m); m.visible = false; }
    // do cotovelo para cima o braço é parte da camisa: entra só o pedaço preso ao braço, sem o tronco
    for (const v of this.malhas) if (/bracos/i.test(v.material.name)) {
      const g = v.geometry, J = g.attributes.skinIndex, W = g.attributes.skinWeight, X = g.index, B = v.skeleton.bones.map((b) => /upperarm|UpperArm/.test(b.name)), I = [], q = (i) => { let k = 0; for (let c = 0; c < 4; c++) if (B[J.getComponent(i, c)]) k += W.getComponent(i, c); return k; };
      for (let i = 0; i < X.count; i += 3) { const t = [X.getX(i), X.getX(i + 1), X.getX(i + 2)], k = t.map(q); if (Math.min(...k) > 0.3 && k[0] + k[1] + k[2] > 1.35) I.push(...t); }
      if (!I.length) continue;
      const n = new T.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(I); const m = new T.SkinnedMesh(n, v.material); v.parent.add(m); m.position.copy(v.position); m.quaternion.copy(v.quaternion); m.scale.copy(v.scale); m.bind(v.skeleton, v.bindMatrix); m.frustumCulled = false; m.visible = false; L.push(m);
    }
  }
  /** a pistola que está na mão é a própria pistola do arsenal */
  get glock() { return !!(this.info?.pistola && this.w?.pistola); }
  veste(o) { o.castShadow = false; o.receiveShadow = true; o.frustumCulled = false; const M = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => { if (!m.userData.luz) { if (/^(OPERADOR|BRACOS)/.test(m.name)) m.userData.roupa = this.roupa; comLuz(m, this.uni, true); m.userData.luz = true; } return m; }); this.vivos.push(...M); o.layers.enable(1); }
  /** roupa do corpo e dos braços da primeira pessoa */
  farda(partes) { pintaRoupa(this.roupa, partes); }
  /** pintura de uma arma já aberta */
  pintaArma(id, tons, p) { this.armas.get(id)?.g.traverse((o) => { if (o.isMesh) for (const k of [o.material].flat()) pinta(k, tons, p); }); }
  /** põe outra arma na mão; vazia = sem munição, com o ferrolho preso atrás */
  poeArma(info, gltf, vazia = false) {
    let w = this.armas.get(info.id);
    if (!w && gltf) { const g = gltf.scene, n = {}; g.traverse((o) => { n[o.name] = o; if (o.isMesh) { for (const m of [o.material].flat()) if (!m.transparent) { comTom(m, info.claro ?? 1.15); if (info.cristal && !m.userData.cristal) poeEnergia(m, /_CRISTAL$/.test(m.name)); } this.veste(o); } }); const d = n.soquete_mao_direita ? n.soquete_mao_direita.position : new T.Vector3(-0.18, -0.08, 0); w = { g, n, d: d.clone(), rep: {}, mix: new T.AnimationMixer(g), cl: new Map(gltf.animations.map((c) => [c.name, soPecas(c)])), pistola: !!info.pistola }; for (const k in n) if (k.startsWith('eixo_') && !k.endsWith('_malha')) w.rep[k] = { p: n[k].position.clone(), q: n[k].quaternion.clone() }; this.pente2(w); if (info.cristal) w.pentes = doisPentes(w, (o) => this.veste(o)); this.armas.set(info.id, w); }
    if (!w) return false; this.arma.clear(); this.w = w; this.info = info; w.g.position.copy(w.d).negate(); this.arma.add(w.g); w.mix.stopAllAction(); this.propria = 0; this.solta(); const d = this.pegadas?.[info.id]; if (d) this.manejo.usa(info.id, d, vazia); return true;
  }
  /** volta as peças da arma ao lugar */
  solta() { const w = this.w; for (const k in w.rep) { w.n[k].position.copy(w.rep[k].p); w.n[k].quaternion.copy(w.rep[k].q); w.n[k].scale.setScalar(1); } }
  /** toca um movimento das peças da arma, a partir de tantos segundos dele */
  clipeArma(nome, desde = 0, ate) { const c = this.w?.cl.get(nome); if (!c) return 0; this.w.mix.stopAllAction(); this.solta(); const a = this.w.mix.clipAction(c); a.setLoop(T.LoopOnce); a.clampWhenFinished = false; a.reset(); a.time = desde; a.play(); this.para = ate; return (this.propria = (ate ?? c.duration) - desde); }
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
  /** pernas para onde ele anda: o quadril vira até metade do caminho e o resto é da coxa, como numa pessoa */
  viraPernas(dt, alvo) { const o = this.o; this.giroPernas += (alvo - this.giroPernas) * Math.min(1, dt * 9); const g = this.giroPernas; if (Math.abs(g) < 0.01) return; this.gira(o.hips, Q().setFromAxisAngle(Y, g * 0.55)); this.gira(o.spine, Q().setFromAxisAngle(Y, -g * 0.55)); for (const k of ['thigh_L', 'thigh_R']) this.gira(o[k], Q().setFromAxisAngle(Y, g * 0.45)); }
  /** um quadro: pernas do clipe, e tronco, braços e arma do manejo. e = { estado, yaw, pitch, fase, passo (manejo.js), giroPernas, passoAgachado, rumo, temArma, vel } */
  quadro(dt, e) {
    this.anima(dt); this.viraPernas(dt, e.giroPernas ?? 0); if (e.passoAgachado > 0.01) this.andaAgachado(dt, e); this.recuo = Math.max(0, this.recuo - dt * 7);
    const w = this.w; if (!(this.arma.visible = !!w && !!this.pegadas && e.temArma !== false)) return;
    const d = dt * (e.vel ?? 1); if (this.propria > 0) { this.propria -= d; w.mix.update(d); if (this.propria <= 0 && this.para == null) { w.mix.stopAllAction(); this.solta(); } }
    this.manejo.quadro(d, e); this.mE.copy(this.arma.matrix); this.uni.uGrude.value.copy(this.mE).invert(); if (this.w.pentes) { andaCristal(dt); this.w.pentes.anda(dt, this.aoQuebrar); }
  }
  /** a recarga usa dois carregadores, o que cai e o que entra; a arma traz um só, então o segundo é uma cópia que divide a mesma malha */
  pente2(w) { const c = w.n.eixo_carregador; if (!c) return; const n = c.clone(true); n.name = 'eixo_carregador_novo'; n.visible = false; c.parent.add(n); w.n.eixo_carregador_novo = n; w.rep.eixo_carregador_novo = { p: c.position.clone(), q: c.quaternion.clone() }; }
  /** como cada arma é segura, medido por ferramentas/postura.ts */
  usaPegadas(j) { this.pegadas = j.armas; this.manejo.descanso = j.soltas; }
  /** agachado andando: os pés dão a passada por baixo do corpo parado */
  andaAgachado(dt, e) { this.passada += dt * 1.25; const d = V().set(Math.sin(e.rumo), 0, Math.cos(e.rumo)); for (const [s, f] of [['L', 0], ['R', 0.5]]) { const t = (this.passada + f) % 1, F = this.mundo(this.o['foot_' + s], V()), g = t < 0.55 ? 1 - (2 * t) / 0.55 : -1 + (2 * (t - 0.55)) / 0.45, alto = t < 0.55 ? 0 : Math.sin(((t - 0.55) / 0.45) * Math.PI) * 0.075; F.addScaledVector(d, g * 0.17 * e.passoAgachado); F.y += alto * e.passoAgachado; this.alcanca(this.o['thigh_' + s], this.o['shin_' + s], this.o['foot_' + s], F); } }
  /** ponta do cano */
  boca(v) { const n = this.w?.n.soquete_boca; return n ? this.mundo(n, v) : this.mundo(this.E, v); }
  /** linha de mira a partir do cabo: um ponto atrás dela, por onde o olho enxerga: [à frente do cabo, acima dele] */
  olhoMira(atras = 0.13) { const w = this.w, n = w?.n.soquete_mira; return n ? [n.position.x - w.d.x - atras, n.position.y - w.d.y + (this.info.alturaMira ?? 0)] : null; }
}
export { limpa };
