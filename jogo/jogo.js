// Laço do jogo: carregamento, controles, tiro, câmera, tela inicial e partida.
import * as T from './lib/tres.js';
import { Fisica } from './fisica.js';
import { Mundo } from './mundo.js';
import { Operador, ARMAS } from './operador.js';
import * as Maos from './acoes.js';
import { giroArma, OLHAR } from './corpo.js';
import { Luneta } from './luneta.js';
import { Capsulas } from './capsulas.js';
import { Fogo } from './fogo.js';
import { som, ligaSom, volume, grava, gravaPacote, aquece, fundo } from './som.js';
import { Lascas, acende as acendeCristal, fundo as fundoCristal } from './cristal.js';
import { Lobby } from './lobby/lobby.js';
import { Cais } from './lobby/cena.js';
import { Fotos } from './lobby/fotos.js';
import { PAGA, FARDAS } from './lobby/itens.js';
import { NIVEIS, detecta, Resolucao } from './nivel.js';
import { devolve } from './piscina.js';
import { Deposito } from './deposito.js';
import { abrePecas } from './visual.js';
import * as memoria from './memoria.js';
const $ = (id) => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lim = T.MathUtils.clamp, mis = T.MathUtils.lerp, URLQ = new URLSearchParams(location.search);
const Giro = window.Giro, dedo = Giro.toque; if (dedo) document.body.classList.add('dedo');
const Aj = { escala: 1, sens: 1, auto: true, nivel: 'auto' }; try { Object.assign(Aj, JSON.parse(localStorage.getItem('doca7') ?? '{}')); } catch {} volume.v = Aj.som ?? 1; volume.m = Aj.musica ?? 0.6; const guarda = () => { try { localStorage.setItem('doca7', JSON.stringify(Aj)); } catch {} };
/* ---------- nível do aparelho ---------- */
const APARELHO = await (async () => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return { nivel: 'baixo' }; const r = await detecta(g); g.getExtension('WEBGL_lose_context')?.loseContext(); return r; })();
let N = NIVEIS[URLQ.get('nivel')] ?? NIVEIS[Aj.nivel] ?? NIVEIS[APARELHO.nivel]; const fraco = N.id !== 'alto';
/* ---------- arquivos: do aparelho quando já estão nele, da internet quando não ---------- */
const deposito = new Deposito(N.pacote); await deposito.abre(); await deposito.figuras();
let LISTA = {}, lido = 0, total = 1, tFase = 'Abrindo';
const anota = () => (lobby.abrindo ? lobby.abertura('Abrindo', Math.min(1, lido / total)) : lobby.progresso(Math.min(0.97, lido / total), tFase)), chegou = (n) => { lido += n; anota(); };
async function passo(url, tipo, conta = true) { const b = await deposito.pega(url, conta ? chegou : null); if (tipo === 'json') return JSON.parse(new TextDecoder().decode(b)); if (tipo === 'img') return createImageBitmap(new Blob([b], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); return b; }
const fase = (t) => { tFase = t; anota(); };
/* ---------- cena ---------- */
fundoCristal.camadas = { baixo: 2, medio: 3, alto: 5 }[N.id];
/** com pouca memória, o Android apaga o desenho do jogo quando se troca de aplicativo. As cópias das texturas já foram soltas para o jogo ficar leve, então o certo é reabrir: os arquivos, as moedas e os itens estão guardados no aparelho */
let apagou = false; $('tela').addEventListener('webglcontextlost', (e) => {
  e.preventDefault(); if (apagou) return; apagou = true; $('volta').hidden = false; let v = [];
  if (!document.hidden) try { v = [...JSON.parse(sessionStorage.doca7apagou ?? '[]').filter((t) => Date.now() - t < 18e4), Date.now()]; sessionStorage.doca7apagou = JSON.stringify(v); } catch {} // só conta com o jogo na tela: em segundo plano é o aparelho arrumando espaço para outro aplicativo
  if (v.length > 2 && Aj.nivel !== 'baixo') { Aj.nivel = 'baixo'; guarda(); $('volta').lastChild.textContent = 'O gráfico passou para o nível Baixo, para o jogo não cair de novo. Dá para mudar nos ajustes.'; } if (v.length > 5) return; // seis vezes em três minutos: para de tentar
  const vai = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', vai); setTimeout(() => location.reload(), 350); }; document.addEventListener('visibilitychange', vai); vai();
});
const render = new T.WebGLRenderer({ canvas: $('tela'), antialias: N.msaa, powerPreference: 'high-performance' }); render.toneMapping = T.ACESFilmicToneMapping; render.shadowMap.enabled = true; render.shadowMap.type = T.PCFShadowMap; render.info.autoReset = false;
const cena = new T.Scene(); cena.fog = new T.Fog('#a9b6c2', 60, 420); const cam = new T.PerspectiveCamera(70, 1, 0.045, 700); cam.layers.enable(0); cena.add(cam);
const camA = new T.PerspectiveCamera(62, 1, 0.012, 8); camA.layers.set(1); cena.add(camA); // câmera dos braços e da arma em primeira pessoa
/** quadros por segundo: o do nível, ou o que a pessoa escolheu nos ajustes */
const fps = () => Aj.quadros ?? N.fps, quem = () => N.id + fps(), resol = new Resolucao({ fps: fps(), maior: N.nitidezMax / N.nitidez, lugares: Aj.nitidez?.[0] === quem() ? Aj.nitidez[1] : {} }), ritmo = () => resol.muda({ fps: fps(), maior: N.nitidezMax / N.nitidez });
function mede() { resol.lugar(lobby?.aberto ? 'doca' : 'partida'); const w = Giro.w, h = Giro.h, tela = devicePixelRatio || 1, p = Math.min(tela, 2.2, Math.min(tela, lobby?.aberto ? Math.max(1.6, N.nitidez) : N.nitidez) * Aj.escala * resol.k); render.setPixelRatio(p); render.setSize(w, h, false); cam.aspect = camA.aspect = w / h; cam.updateProjectionMatrix(); camA.updateProjectionMatrix(); cais?.mede(w, h, p); tLivre = 0; } addEventListener('resize', () => mede());
const ktx = new T.KTX2Loader().setTranscoderPath('lib/').setWorkerLimit(fraco ? 2 : 4).detectSupport(render), abreK = (b) => new Promise((f, n) => ktx.parse(b, f, n)), gltf = new T.GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(T.MeshoptDecoder);
let mundo, fis, op, pronto = false, jogando = false; // pronto: tudo baixado; jogando: fora da tela inicial
/* ---------- jogador ---------- */
const J = { p: V(-1, 0, 27.4), v: V(), yaw: Math.PI, pitch: 0, corpo: Math.PI, chao: true, alto: 1.8, agachado: false, mirando: false, correndo: false, anda: 0, primeira: false, exibe: null, noite: false, fogo: false, soltou: true, prox: 0, atirou: -9, acao: null, recarga: false, mira: 0, zoom: 1, orbita: { yaw: 0.5, pitch: 0.08, d: 3.1 }, passos: 0, derrubados: 0 };
const cofre = {}; for (const a of ARMAS) cofre[a.id] = a.tiros; let arma = ARMAS[0], ultima = ARMAS[0], carregando = false;
const EN = { x: 0, y: 0, corre: false, teclas: new Set() };
/* ---------- armas ---------- */
const modelos = new Map();
const GRAVADOS = { akcristal: ['cristal_tiro1', 'cristal_tiro2', 'cristal_tiro3', 'cristal_tiro4', 'cristal_quebra', 'cristal_forma'] };
async function modelo(id) { if (!modelos.has(id)) for (const n of GRAVADOS[id] ?? []) passo(`dados/sons/${n}.wav`, 'bin', false).then((b) => grava(n, b)).catch(() => {}); if (!modelos.has(id)) modelos.set(id, passo(`dados/${id}.glb`, 'bin', id === 'm4a1mk2' && lobby.abrindo).then((b) => gltf.parseAsync(b, ''))); return modelos.get(id); }
async function troca(a) {
  if (a === arma || J.acao || carregando) return;
  carregando = true; $('nomeArma').textContent = 'Abrindo ' + a.nome; let g; try { g = await modelo(a.id); } catch { modelos.delete(a.id); carregando = false; mostraMunicao(); lobby.falhouArma(); avisa('Não consegui baixar a arma. Tente de novo.'); return; } carregando = false;
  const poe = () => { arma = a; if (!a.pistola) ultima = a; op.poeArma(a, g, !cofre[a.id]); VM.ok = false; lun.poe(a, op.w); mostraMunicao(); lobby.aberto ? som.botao() : som.mao(a, 'pano'); aquece(a.id); marcaArma(); pintaArma(a.id); };
  // na tela inicial e na folha de animações ela já aparece nas mãos; na partida uma desce, ou vai para o coldre, e a outra sobe
  if (lobby.aberto || J.exibe) { largaAcao(); poe(); op.manejo.poe(lobby.aberto ? 'doca' : 'pronta', true); return; }
  J.recarga = false; age('Trocar', arma.pistola ? Maos.guarda() : Maos.abaixa(), () => { poe(); op.manejo.poe('baixa'); if (a.pistola) op.manejo.coldre.k = 1; age('Trocar', a.pistola ? Maos.saca() : Maos.levanta()); });
}
/** as duas vagas: a arma da mão, com a munição, e a outra, que entra com um toque */
const PISTOLA = ARMAS.find((a) => a.pistola), outraArma = () => (arma.pistola ? ultima : PISTOLA), figura = (e, id) => { if (e.dataset.id === id) return; e.dataset.id = id; e.style.setProperty('--fig', `url("${deposito.endereco(`dados/lobby/arma-${id}.webp`)}")`); };
const pouca = () => cofre[arma.id] <= Math.ceil(arma.tiros * 0.2);
function mostraMunicao() { const o = outraArma(); $('nomeArma').textContent = arma.nome; $('tiros').textContent = cofre[arma.id]; $('pente').textContent = arma.tiros; $('vArma').classList.toggle('pouca', pouca()); figura($('vArma'), arma.id); figura($('vOutra'), o.id); $('nomeOutra').textContent = o.nome; }
$('vArma').onclick = () => folha('armas'); $('vOutra').onclick = () => troca(outraArma());
let tAviso; function avisa(t) { const p = $('placar'); p.textContent = t; clearTimeout(tAviso); tAviso = setTimeout(() => (p.textContent = ''), 2600); }
/** uma ação das mãos (acoes.js); enquanto ela dura, J.acao diz qual é */
function age(nome, fila, fim) { const a = (J.acao = { nome }); op.manejo.faz(nome, fila, () => { if (J.acao === a) J.acao = null; fim?.(); }); }
/** larga o que estava fazendo: as mãos voltam para a arma */
function largaAcao() { J.acao = null; J.recarga = false; op?.manejo.para(); }
/** o que as mãos fizeram neste quadro: barulho e munição */
function ouveMaos() { const L = op.manejo.avisos; for (const [o, a, b] of L) if (J.exibe) continue; else if (o === 'som') som.mao(arma, a, b); else if (o === 'conta') { cofre[arma.id] = Math.min(arma.tiros, cofre[arma.id] + a); mostraMunicao(); } L.length = 0; }
function recarrega() {
  if (J.acao || carregando || cofre[arma.id] === arma.tiros) return; if (op.propria > 0 || op.manejo.acao) { J.recarga = true; return; } // primeiro termina a bomba, a alavanca ou o ferrolho
  J.recarga = false; age('Recarregar', Maos.recarga(arma.id, { vazia: op.manejo.vazia || !cofre[arma.id], faltam: arma.tiros - cofre[arma.id] }));
}
function noite() { if (J.acao || carregando || op.manejo.acao) return; J.noite = !J.noite; op.nvg.toca(J.noite ? 'Ativar visão noturna' : 'Desativar visão noturna', { laco: false, do0: true, some: 0.01 }); age('nvg', Maos.visor(J.noite)); $('tNoite').classList.toggle('on', J.noite); }
/* ---------- tiro ---------- */
const furos = { n: 0, max: 90 }, rastros = [], poeiras = [], alvos = []; let chama, luzTiro, lascas, fogos, capsulas;
function efeitos() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, '#050403'); g.addColorStop(0.28, '#14110eee'); g.addColorStop(0.42, '#6d655b99'); g.addColorStop(1, '#8a817500'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  furos.m = new T.InstancedMesh(new T.PlaneGeometry(0.075, 0.075), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), furos.max); furos.m.count = 0; furos.m.frustumCulled = false; furos.m.renderOrder = 4; cena.add(furos.m);
  const quente = { luz: new T.Color('#ffb765'), rastro: new T.Color('#ffd9a0') }, roxo = { luz: new T.Color('#9a4bff'), rastro: new T.Color('#b98aff') }; fogos = (a) => (a.cristal ? roxo : quente); lascas = new Lascas(cena); capsulas = new Capsulas(cena, (o) => { op.veste(o); o.layers.set(0); }); op.aoQuebrar = pentQuebra; chama = new Fogo(cena, fraco ? { fumacas: 4, faiscas: 16 } : { fumacas: 8, faiscas: 28 }); luzTiro = new T.PointLight('#ffb765', 0, 9, 1.8); cena.add(luzTiro);
  const f = document.createElement('canvas'); f.width = f.height = 64; const z = f.getContext('2d'), h = z.createRadialGradient(32, 32, 0, 32, 32, 31); h.addColorStop(0, '#d8cfbfcc'); h.addColorStop(1, '#d8cfbf00'); z.fillStyle = h; z.fillRect(0, 0, 64, 64); const tp = new T.CanvasTexture(f);
  for (let i = 0; i < 14; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: tp, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; cena.add(s); poeiras.push({ s, t: 1, v: V() }); const l = new T.Mesh(new T.BoxGeometry(0.012, 0.012, 1), new T.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false })); l.visible = false; cena.add(l); rastros.push({ l, t: 0 }); }
}
let iP = 0, iR = 0; const mTmp = new T.Matrix4(), eTmp = new T.Object3D();
const PO = { concreto: '#d8cfbf', metal: '#9b9a98', grade: '#9b9a98', madeira: '#b08a5e', saco: '#c0a06c', borracha: '#77736d', vidro: '#e6edf0' };
function furo(p, n, tipo) { const a = V(...n); eTmp.position.copy(p).addScaledVector(a, 0.004); eTmp.quaternion.setFromUnitVectors(V(0, 0, 1), a); eTmp.rotateZ(Math.random() * 6); eTmp.scale.setScalar(0.8 + Math.random() * 0.5); eTmp.updateMatrix(); furos.m.setMatrixAt(furos.n++ % furos.max, eTmp.matrix); furos.m.count = Math.min(furos.n, furos.max); furos.m.instanceMatrix.needsUpdate = true; const q = poeiras[iP++ % poeiras.length]; q.s.position.copy(p).addScaledVector(a, 0.06); q.v.copy(a).multiplyScalar(0.7).add(V(0, 0.25, 0)); q.t = 0; q.s.material.color.set(PO[tipo] ?? PO.concreto); if (/metal|grade/.test(tipo)) chama.faisca(p, a, 6, arma.cristal); }
function atira() {
  // municiando um por um, o gatilho interrompe: a arma fecha com o que já entrou
  if (J.acao?.nome === 'Recarregar' && arma.cartucho && J.soltou && cofre[arma.id] > 0) { J.soltou = false; age('Fechar', Maos.fecha(arma.id, op.manejo.vazia)); return; }
  if (tempo < J.prox || J.acao || carregando) return; if (cofre[arma.id] <= 0) { if (J.soltou) { som.seco(); J.soltou = false; recarrega(); } return; } if (!arma.auto && !J.soltou) return; J.soltou = false; J.prox = tempo + arma.cad; J.atirou = tempo; cofre[arma.id]--; mostraMunicao();
  op.recuo = Math.min(1.6, op.recuo + 0.9); som.tiro(arma, J.dentro); const sai = arma.cicla ? 0.44 : arma.direita ? 0.62 : 0.02; som.capsula(sai + 0.45 + Math.random() * 0.15, !!arma.chumbos); capsulas.solta(arma, janela, V(-Math.cos(J.yaw), 0, Math.sin(J.yaw)), V(Math.sin(J.yaw), 0, Math.cos(J.yaw)), () => J.p.y, sai); ganho.tiros++; tiroNasMaos(); op.manejo.vazia = !cofre[arma.id];
  if (arma.cicla) { som.mao(arma, 'abre', 0.55, 0.43); som.mao(arma, 'fecha', 0.6, 0.64); } if (arma.direita) { som.mao(arma, 'abre', 0.5, 0.56); som.mao(arma, 'fecha', 0.55, 1.02); }
  const forte = arma.som < 0.7 ? 2.6 : 1; const sobe = (0.0055 + Math.random() * 0.004) * forte * (J.mirando ? 0.7 : 1); J.pitch = Math.min(1.35, J.pitch + sobe); J.sobe = Math.min(0.14, (J.sobe ?? 0) + sobe * 0.75); /* parte do que o cano subiu volta quando o dedo solta */ J.yaw += (Math.random() - 0.5) * 0.007 * forte;
  const o = cam.position, dir = cam.getWorldDirection(V()), solto = (J.mirando ? 0.0012 : 0.011) + Math.min(0.03, J.anda * 0.004), fogo = fogos(arma); boca(); if (arma.cristal) { acendeCristal(1); lascas.solta(bocaP, dir, 6, { vel: J.primeira ? 7 : 5, abre: 0.42, tam: 0.0085, vida: 0.42 }); }
  let pegou = false; for (let k = 0; k < (arma.chumbos ?? 1); k++) { const s = arma.chumbos ? 0.028 : solto, d = dir.clone().add(V((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2)).normalize(); let h = fis.raio(o.x, o.y, o.z, d.x, d.y, d.z, 160); const al = acerta(o, d, h ? h.t : 160); if (al) { h = null; pegou = true; som.bate('alvo', al.t); chama.faisca(o.clone().addScaledVector(d, al.t - 0.03), d.clone().negate(), 9, arma.cristal); } if (h) { const p = o.clone().addScaledVector(d, h.t); if (J.primeira || p.distanceTo(bocaP) > 0.4) { furo(p, h.n, h.tipo); if (arma.cristal) lascas.solta(p, V(...h.n), 5, { vel: 2.6, abre: 0.9, tam: 0.013, vida: 0.6 }); if (!k) som.bate(h.tipo, h.t); } } const fim = o.clone().addScaledVector(d, al ? al.t : h ? h.t : 90), r = rastros[iR++ % rastros.length], L = fim.distanceTo(bocaP); if (L > 3 && (k < 3)) { r.l.material.color.copy(fogo.rastro); r.a = bocaP.clone(); r.d = fim.sub(bocaP).normalize(); r.L = L; r.t = 0; r.vivo = true; } }
  if (pegou) ganho.pegou++; mostraTreino(); luzTiro.color.copy(fogo.luz); luzTiro.intensity = 26; chama.dispara(arma, J.primeira ? 0.8 : 1); chama.fumaca(bocaP, dir, { forca: J.primeira ? 0.17 : 0.26, tam: arma.chumbos ? 0.4 : 0.25, vel: 1.7, cor: arma.cristal ? '#c9b4ff' : '#fff' });
}
/** a arma empurra o ombro, o cano sobe e as peças dela andam */
function tiroNasMaos() { op.manejo.dispara(); op.clipeArma(arma.tiro ?? 'Atirar') || op.clipeArma('Atirar'); }
/** janela por onde a cápsula sai, no lugar em que a arma aparece */
function janela(p) { const n = op.w?.n.soquete_ejecao; n ? op.mundo(n, p) : op.boca(p); praCena(p); }
const bocaP = V(), bocaA = V(), eixo = V();
/** ponta do cano: em primeira pessoa, do lugar onde a arma aparece para o lugar no mapa */
function boca() { op.boca(bocaA); praCena(bocaP.copy(bocaA)); }
/** um ponto da arma, visto na primeira pessoa, no lugar do mapa em que ele aparece */
function praCena(p) { if (J.primeira && !J.exibe) { p.applyMatrix4(camA.matrixWorldInverse); const k = Math.tan((cam.fov * Math.PI) / 360) / Math.tan((camA.fov * Math.PI) / 360); p.x *= k; p.y *= k; p.applyMatrix4(cam.matrixWorld); } return p; }
/** o pente velho estoura em lascas assim que a mão o larga */
function pentQuebra(p) { if (!jogando) return; praCena(p); lascas.solta(p, null, 26, { vel: 2.1, tam: 0.012, vida: 0.95, raio: 0.045, chao: J.p.y + 0.012 }); som.quebra(); som.forma(0.12); acendeCristal(0.35); }
/* ---------- alvos de aço ---------- */
const POSTOS = [[4.4, -6], [-1.5, -12.5], [22, -20], [31, -11], [-22, -24], [-33, -13], [33.5, 9], [-16.5, 9], [19.5, 3], [1.5, -24], [-33, 14], [29, 24]];
function poeAlvos() {
  const f = new T.Shape(); f.moveTo(-0.23, 0); f.lineTo(0.23, 0); f.lineTo(0.25, 1.28); f.quadraticCurveTo(0.24, 1.45, 0.09, 1.5); f.lineTo(0.08, 1.54); f.absarc(0, 1.65, 0.13, -0.95, Math.PI + 0.95, false); f.lineTo(-0.09, 1.5); f.quadraticCurveTo(-0.24, 1.45, -0.25, 1.28); f.closePath(); const g = new T.ExtrudeGeometry(f, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 14 }), m = new T.MeshStandardMaterial({ color: '#d8622a', roughness: 0.55, metalness: 0.2 }), b = new T.MeshStandardMaterial({ color: '#23282a', roughness: 0.6, metalness: 0.7 }), pe = new T.BoxGeometry(0.62, 0.05, 0.4);
  for (const [x, z] of POSTOS) { const y = fis.piso(x, z, 1.1); if (!isFinite(y)) continue; const o = new T.Group(), q = new T.Group(); q.add(new T.Mesh(g, m)); q.position.y = 0.05; o.add(q, new T.Mesh(pe, b)); o.children[1].position.y = 0.025; o.position.set(x, y, z); o.traverse((k) => { if (k.isMesh) { op.veste(k); k.castShadow = false; k.layers.set(0); } }); cena.add(o); alvos.push({ o, q, caido: 0, a: 0, va: 0 }); }
}
/** o alvo em pé no caminho da linha, até max metros; folga alarga o alvo, para a mira que ajuda */
function noAlvo(o, d, max, folga = 0) {
  let m = null;
  for (const a of alvos) {
    if (a.caido > 0) continue; const w = a.o.position, nx = Math.sin(a.o.rotation.y), nz = Math.cos(a.o.rotation.y), k = d.x * nx + d.z * nz; if (Math.abs(k) < 1e-3) continue; const t = ((w.x - o.x) * nx + (w.z - o.z) * nz) / k; if (t < 0.3 || t > max) continue;
    const x = o.x + d.x * t - w.x, y = o.y + d.y * t - w.y - 0.05, z = o.z + d.z * t - w.z, l = x * nz - z * nx; if ((Math.abs(l) < 0.25 + folga && y > -folga && y < 1.5) || Math.hypot(l, y - 1.65) < 0.14 + folga) if (!m || t < m.t) m = { t, a, cabeca: y > 1.52 };
  }
  return m;
}
function acerta(o, d, max) { const m = noAlvo(o, d, max); if (m) { m.a.caido = 4.5; m.a.va = 3; J.derrubados++; const g = m.cabeca ? PAGA.cabeca : PAGA.alvo; ganho.moedas += g; ganho.alvos++; if (m.cabeca) ganho.cabecas++; Aj.derrubados++; lobby.bolsa.ganha(g); som.acerto(m.cabeca); pontua(g, m.cabeca); } return m; }
/** o xis na mira e o que o tiro pagou */
const seq = { n: 0, t: -9 }, xis = $('acerto');
function pontua(g, cabeca) {
  seq.n = tempo - seq.t < 4 ? seq.n + 1 : 1; seq.t = tempo; xis.className = cabeca ? 'cabeca' : ''; for (const a of xis.getAnimations()) a.cancel(); xis.animate([{ opacity: 1, transform: 'scale(1.6)' }, { opacity: 1, transform: 'scale(1)', offset: 0.35 }, { opacity: 0, transform: 'scale(1)' }], 300); navigator.vibrate?.(cabeca ? 24 : 10);
  const P = $('pontos'), p = el('p', { className: cabeca ? 'cabeca' : '' }, el('b', {}, '+' + g), (cabeca ? 'Na cabeça' : 'Alvo derrubado') + (seq.n > 1 ? ` x${seq.n}` : '')); P.prepend(p); while (P.children.length > 3) P.lastChild.remove(); p.animate([{ opacity: 0, transform: 'translateX(16px) scale(1.12)' }, { opacity: 1, transform: 'none', offset: 0.08 }, { opacity: 1, offset: 0.78 }, { opacity: 0 }], 1800).onfinish = () => p.remove();
}
/** o anel em volta da mira enche junto com a recarga */
const voltaMira = $('anel'); function anel(a) { if (voltaMira.hidden !== !a) voltaMira.hidden = !a; if (a) voltaMira.style.setProperty('--k', lim(a.t / (a.dur || 1), 0, 1).toFixed(3)); }
const precisao = () => (ganho.tiros ? Math.round((100 * ganho.pegou) / ganho.tiros) : 0);
function mostraTreino() { $('nAlvos').textContent = ganho.alvos; $('nMoedas').textContent = ganho.moedas; $('nPrecisao').textContent = precisao() + '%'; }
/** a mira fica vermelha em cima de um alvo; no toque, o olhar segura um pouco perto dele */
let sobre = 0; function olhaAlvo() { const o = cam.position, d = cam.getWorldDirection(V()), m = noAlvo(o, d, 70, 0.3), h = m && fis.raio(o.x, o.y, o.z, d.x, d.y, d.z, m.t); sobre = !m || h ? 0 : noAlvo(o, d, 70) ? 2 : 1; $('mira').classList.toggle('alvo', sobre === 2); }
/* ---------- controles ---------- */
addEventListener('keydown', (e) => { if (!jogando || e.repeat || e.target.tagName === 'INPUT') return; const k = e.code; EN.teclas.add(k); if (k === 'KeyR') recarrega(); else if (k === 'KeyV') vista(); else if (k === 'KeyN') noite(); else if (k === 'KeyC' || k === 'ControlLeft') agacha(); else if (k === 'Space') { pula(); e.preventDefault(); } else if (k === 'KeyB') folha('armas'); else if (k === 'KeyF') folha('anim'); else if (/^Digit/.test(k)) { const a = ARMAS[(+k[5] + 9) % 10]; if (a) troca(a); } else if (k === 'KeyQ') troca(outraArma()); else if (k === 'KeyM' || (k === 'Escape' && !aberta)) abreLobby(); else if (k === 'Escape') folha(null); });
addEventListener('keyup', (e) => EN.teclas.delete(e.code)); addEventListener('blur', () => { EN.teclas.clear(); J.fogo = false; });
const olha = (dx, dy, s = 1) => { const k = 0.0024 * Aj.sens * s; if (J.exibe) { J.orbita.yaw -= dx * k * 2.2; J.orbita.pitch = lim(J.orbita.pitch + dy * k * 1.6, -0.35, 1.3); return; } const z = (J.mirando ? 0.62 / Math.max(1, J.zoom * 0.8) : 1) * (dedo && sobre ? 0.62 : 1); J.yaw -= dx * k * z; J.pitch = lim(J.pitch - dy * k * z, -1.35, 1.35); if (dy > 0 && J.sobe) J.sobe = Math.max(0, J.sobe - dy * k * z); /* quem já puxou para baixo não desce de novo */ };
const tela = $('tela'); let trava = false, arrasta = false;
tela.addEventListener('mousedown', (e) => { if (!jogando || dedo) return; if (J.exibe) { arrasta = true; return; } if (document.pointerLockElement !== tela) { try { const r = tela.requestPointerLock?.(); r?.catch?.(() => (trava = true)); } catch { trava = true; } if (!trava) return; } if (e.button === 0) { J.fogo = true; J.soltou = true; } if (e.button === 2) mira(true); arrasta = trava; });
addEventListener('mouseup', (e) => { arrasta = false; if (e.button === 0) { J.fogo = false; J.soltou = true; } if (e.button === 2) mira(false); }); addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('mousemove', (e) => { if (document.pointerLockElement === tela || arrasta) olha(e.movementX, e.movementY); });
addEventListener('wheel', (e) => { if (!jogando) return; if (J.exibe) { if (e.target === tela) J.orbita.d = lim(J.orbita.d * (e.deltaY > 0 ? 1.1 : 0.9), 0.8, 6); return; } if (e.target !== tela || J.acao) return; const i = ARMAS.indexOf(arma); troca(ARMAS[(i + (e.deltaY > 0 ? 1 : ARMAS.length - 1)) % ARMAS.length]); }, { passive: true });
document.addEventListener('pointerlockerror', () => (trava = true));
const dedos = new Map(), alav = $('alav'), bola = alav.firstChild;
tela.addEventListener('touchstart', (e) => { e.preventDefault(); if (!jogando) return; for (const t of e.changedTouches) { const x = Giro.x(t), y = Giro.y(t), esq = x < Giro.w * 0.42 && y > Giro.h * 0.3 && !J.exibe; if (esq && ![...dedos.values()].some((d) => d.tipo === 'anda')) { dedos.set(t.identifier, { tipo: 'anda', x, y }); alav.style.left = x - 62 + 'px'; alav.style.bottom = Giro.h - y - 62 + 'px'; } else dedos.set(t.identifier, { tipo: 'olha', x, y }); } }, { passive: false });
const moveDedo = (e) => { if (!dedos.size) return; /* dedo numa lista: ela rola */ e.preventDefault?.(); let abre = null; for (const t of e.changedTouches) { const d = dedos.get(t.identifier); if (!d) continue; const tx = Giro.x(t), ty = Giro.y(t); if (d.tipo === 'anda') { let x = (tx - d.x) / 52, y = (ty - d.y) / 52; const l = Math.hypot(x, y); EN.corre = l > 1.25 && y < -0.5; if (l > 1) { x /= l; y /= l; } EN.x = x; EN.y = -y; bola.style.transform = `translate(${x * 40}px,${y * 40}px)`; } else { const n = [...dedos.values()].filter((q) => q.tipo === 'olha'); if (J.exibe && n.length > 1) { const o = n.find((q) => q !== d), a = Math.hypot(d.x - o.x, d.y - o.y), b = Math.hypot(tx - o.x, ty - o.y); abre = a / Math.max(10, b); } else olha(tx - d.x, ty - d.y, 2.1); d.x = tx; d.y = ty; } } if (abre) J.orbita.d = lim(J.orbita.d * abre, 0.8, 6); };
const soltaDedo = (e) => { for (const t of e.changedTouches) { const d = dedos.get(t.identifier); if (d?.tipo === 'anda') { EN.x = EN.y = 0; EN.corre = false; bola.style.transform = ''; alav.style.left = alav.style.bottom = ''; } dedos.delete(t.identifier); } };
addEventListener('touchmove', moveDedo, { passive: false }); addEventListener('touchend', soltaDedo); addEventListener('touchcancel', soltaDedo);
const bot = (id, desce, sobe) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); b._x = Giro.x(e); b._y = Giro.y(e); desce(); }); b.addEventListener('pointermove', (e) => { if (b._x == null || !/^tFogo/.test(id)) return; olha(Giro.x(e) - b._x, Giro.y(e) - b._y, 2.1); b._x = Giro.x(e); b._y = Giro.y(e); }); const f = () => { b._x = null; sobe?.(); }; b.addEventListener('pointerup', f); b.addEventListener('pointercancel', f); };
for (const f of ['tFogo', 'tFogo2']) bot(f, () => { J.fogo = true; J.soltou = true; $(f).classList.add('on'); }, () => { J.fogo = false; J.soltou = true; $(f).classList.remove('on'); }); bot('tMira', () => mira(!J.mirando)); bot('tPula', () => pula()); bot('tAgacha', () => agacha()); bot('tRecarrega', () => recarrega()); bot('tNoite', () => noite());
function mira(q) { J.mirando = q; $('tMira').classList.toggle('on', q); } function agacha() { J.agachado = !J.agachado; $('tAgacha').classList.toggle('on', J.agachado); } function pula() { if (J.agachado) return agacha(); if (J.chao && !J.exibe) { J.v.y = 4.6; J.chao = false; J.pulo = tempo; } }
function vista() { J.primeira = !J.primeira; $('vistaDiz').textContent = J.primeira ? '1ª' : '3ª'; } $('bVista').onclick = vista;
/* ---------- folhas ---------- */
let aberta = null; const F = $('folha'), corpo = $('fCorpo'); $('fFecha').onclick = () => folha(null); $('bMais').onclick = () => folha('mais'); $('bMenu').onclick = () => abreLobby();
const el = (t, p = {}, ...f) => { const e = Object.assign(document.createElement(t), p); e.append(...f); return e; };
function marcaArma() { if (aberta === 'armas') for (const b of corpo.children) b.setAttribute('aria-pressed', b.dataset.id === arma.id); }
/** os ajustes que valem no jogo e na tela inicial */
function faixas(alvo) { const faixa = (t, k, a, b, s, f) => { const i = el('input', { type: 'range', min: a, max: b, step: s, value: Aj[k] ?? 1, oninput: () => { Aj[k] = +i.value; f?.(); guarda(); } }); i.id = 'aj-' + k; alvo.append(el('p', {}, el('label', { htmlFor: i.id }, t), i)); }; faixa('Velocidade do olhar', 'sens', 0.3, 2.5, 0.05); faixa('Nitidez da imagem', 'escala', 0.5, 1.3, 0.05, mede); faixa('Som', 'som', 0, 1, 0.05, () => { volume.v = Aj.som; fundo.acerta(); }); Aj.musica ??= 0.6; faixa('Música da tela inicial', 'musica', 0, 1, 0.05, () => { volume.m = Aj.musica; fundo.acerta(); }); niveisNa(alvo); }
const GRUPOS = [['Com arma longa', ['Arma baixa', 'Andar com arma', 'Correr com arma', 'Mirar', 'Andar mirando', 'Agachado mirando', 'Atirar', 'Recarregar', 'Recarga vazia']], ['Pistola', ['Sacar pistola', 'Mirar pistola', 'Atirar pistola', 'Recarregar pistola', 'Guardar pistola']], ['Corpo livre', ['Parado', 'Andar', 'Correr', 'Pular', 'Agachado']], ['Sinais', ['Sinal de parar', 'Sinal de avançar', 'Acenar']], ['Visão noturna', ['Ativar visão noturna', 'Desativar visão noturna']]]; let velExibe = 1;
/** com arma na mão: clipe das pernas, estado, e a ação que se repete, com a duração dela */
const recarregaMostra = (vazia, q = {}) => ({ pernas: 'Arma baixa', estado: 'pronta', acao: () => Maos.recarga(arma.id, { vazia, faltam: 3 }), vazia, ...q }), atiraMostra = (pernas) => ({ pernas, estado: 'mira', tiro: true });
const MOSTRA = { 'Arma baixa': { estado: 'doca' }, 'Andar com arma': { estado: 'pronta', passo: 1 }, 'Correr com arma': { estado: 'corre', passo: 1 }, Mirar: { estado: 'mira' }, 'Andar mirando': { estado: 'mira', passo: 1 }, 'Agachado mirando': { estado: 'mira' }, Atirar: atiraMostra('Mirar'), Recarregar: recarregaMostra(false), 'Recarga vazia': recarregaMostra(true),
  'Sacar pistola': { pernas: 'Mirar pistola', estado: 'mira', acao: Maos.saca }, 'Mirar pistola': { estado: 'mira' }, 'Atirar pistola': atiraMostra('Mirar pistola'), 'Recarregar pistola': recarregaMostra(true, { pernas: 'Mirar pistola' }), 'Guardar pistola': { pernas: 'Mirar pistola', estado: 'mira', acao: Maos.guarda },
  'Ativar visão noturna': { pernas: 'Arma baixa', estado: 'pronta', acao: () => Maos.visor(true) }, 'Desativar visão noturna': { pernas: 'Arma baixa', estado: 'pronta', acao: () => Maos.visor(false) } };
/** quanto dura o que a folha mostra, em segundos */
const dura = (n) => { const m = MOSTRA[n]; return m?.acao ? m.acao().dur : (op.clipes.find((c) => c.name === (m?.tiro ? 'Atirar' : n)) ?? { duration: 0 }).duration; };
function folha(q) {
  if (q === aberta) q = null; aberta = q; F.hidden = !q; $('bMais').setAttribute('aria-pressed', q === 'mais' || q === 'anim'); if (q) document.exitPointerLock?.(); if (q !== 'anim' && J.exibe) paraExibir(); if (!q) return; corpo.replaceChildren(); $('fTit').textContent = { armas: 'Armas', anim: 'Animações', mais: 'Ajustes' }[q];
  if (q === 'armas') { for (const a of ARMAS) { const b = el('button', { className: 'escolhe', onclick: () => { folha(null); troca(a); } }, el('i', { className: 'silhueta' }), el('span', {}, el('b', {}, a.nome), el('small', {}, `${a.classe}, ${a.calibre}`))); figura(b, a.id); b.setAttribute('aria-pressed', a === arma); corpo.append(b); } }
  if (q === 'anim') {
    const tem = new Set(op.clipes.map((c) => c.name)), vb = el('div', { className: 'l' }); for (const [n, v] of [['Normal', 1], ['Lenta', 0.35], ['Parada', 0]]) { const b = el('button', { onclick: () => { velExibe = v; for (const x of vb.children) x.setAttribute('aria-pressed', x === b); } }, n); b.style.flex = 1; b.setAttribute('aria-pressed', v === velExibe); vb.append(b); } corpo.append(vb);
    for (const [t, L] of GRUPOS) { const l = L.filter((n) => MOSTRA[n] || tem.has(n)); if (!l.length) continue; corpo.append(el('h3', {}, t)); for (const n of l) { const d = dura(n), b = el('button', { className: 'l', onclick: () => { exibe(n); for (const x of corpo.querySelectorAll('button[data-c]')) x.setAttribute('aria-pressed', x === b); } }, n, el('small', {}, d.toFixed(1).replace('.', ',') + ' s')); b.dataset.c = 1; b.setAttribute('aria-pressed', J.exibe === n); corpo.append(b); } }
    corpo.append(el('p', {}, 'Arraste a tela para girar em volta do operador.')); exibe(J.exibe ?? 'Arma baixa');
  }
  if (q === 'mais') { faixas(corpo); const nasce = (t, n) => corpo.append(el('button', { onclick: () => { const p = mundo.J.nos[n]; J.p.set(...p.at); J.p.y = isFinite(fis.piso(p.at[0], p.at[2], p.at[1] + 1)) ? fis.piso(p.at[0], p.at[2], p.at[1] + 1) : p.at[1]; J.v.set(0, 0, 0); if (n.startsWith('NASCE_A')) J.yaw = Math.PI; if (n.startsWith('NASCE_D')) J.yaw = 0; folha(null); } }, t)); corpo.append(el('h3', {}, 'Ir para')); for (const [t, n] of [['Base de ataque', 'NASCE_ATAQUE_3'], ['Base de defesa', 'NASCE_DEFESA_3'], ['Área A', 'BOMBA_A'], ['Área B', 'BOMBA_B'], ['Meio', 'LUGAR_Meio'], ['Escritório', 'LUGAR_Escritorio'], ['Oficina', 'LUGAR_Oficina'], ['Passarela', 'LUGAR_Passarela']]) if (mundo.J.nos[n]) nasce(t, n); corpo.append(el('p', {}, dedo ? 'Arraste do lado esquerdo para andar e empurre até o fim para correr. Do lado direito, para olhar.' : 'W A S D anda, Shift corre, C agacha, espaço pula, R recarrega, V troca a vista, N liga a visão noturna, 1 a 0 troca a arma, Q pega a pistola, F abre as animações.'), el('button', { onclick: () => folha('anim') }, 'Ver as animações do operador')); }
}
async function exibe(n, repete) {
  const m = MOSTRA[n], velho = J.exibe; J.exibe = n; if (!repete) { mira(false); if (!velho) { J.orbita.yaw = J.corpo + 0.45; J.orbita.pitch = 0.06; } const quer = m && (/istola/.test(n) ? ARMAS.at(-1) : arma.pistola ? ultima : arma); if (quer && quer !== arma) { await troca(quer); if (J.exibe !== n || arma !== quer) return; } }
  largaAcao(); J.tExibe = 0; J.volta = Infinity; const laco = !!m || /^(Andar|Correr|Agachado|Parado)/.test(n), some = velho ? 0.12 : 0.25;
  op.baixo.toca(m?.pernas ?? n, { laco, do0: !m, some }); op.cima.toca(m ? '' : n, { laco, do0: true, some }); op.nvg.toca(/visão noturna/.test(n) ? n : '', { laco: false, do0: true, some: 0.01 }); if (!m) { J.volta = laco ? Infinity : dura(n) + 0.5; return; }
  const M = op.manejo; if (!velExibe) M.poe(m.estado); M.vazia = !!m.vazia; if (m.acao) { const a = m.acao(); M.faz(n, a); J.volta = a.dur + 0.9; } if (m.tiro) { tiroNasMaos(); J.volta = Math.max(0.55, arma.cad + 0.3); }
}
function paraExibir() { J.exibe = null; largaAcao(); op.manejo.vazia = !cofre[arma.id]; op.cima.toca(''); op.baixo.nome = ''; if (!J.noite) op.nvg.toca('', {}); velExibe = 1; op.mix.timeScale = 1; }
/* ---------- minimapa ---------- */
const mini = $('mini'), mx = mini.getContext('2d'), base = document.createElement('canvas'), MK = 6.2; const LUG = { LUGAR_Meio: 'Meio', LUGAR_Passarela: 'Passarela', LUGAR_Cais: 'Cais', LUGAR_Alfandega: 'Alfândega', LUGAR_Escritorio: 'Escritório', LUGAR_Oficina: 'Oficina', LUGAR_Mezanino: 'Mezanino', LUGAR_Vestiario: 'Vestiário', LUGAR_Tunel: 'Túnel', LUGAR_Jirau: 'Jirau', BOMBA_A: 'Área A', BOMBA_B: 'Área B', NASCE_ATAQUE_3: 'Base de ataque', NASCE_DEFESA_3: 'Base de defesa' };
function planta() { base.width = 78 * MK; base.height = 64 * MK; const c = base.getContext('2d'), P = fis.T; c.lineWidth = 1.6; c.lineCap = 'round'; for (const [h, cor] of [[0.6, '#a9927277'], [1.9, '#f1ebe0']]) { c.strokeStyle = cor; c.beginPath(); for (let i = 0, o = 0; i < fis.n; i++, o += 9) { const pt = []; for (let k = 0; k < 3; k++) { const a = o + 3 * k, b = o + 3 * ((k + 1) % 3), ya = P[a + 1] - h, yb = P[b + 1] - h; if (ya < 0 !== yb < 0) { const t = ya / (ya - yb); pt.push([(P[a] + t * (P[b] - P[a]) + 39) * MK, (P[a + 2] + t * (P[b + 2] - P[a + 2]) + 32) * MK]); } } if (pt.length === 2) { c.moveTo(...pt[0]); c.lineTo(...pt[1]); } } c.stroke(); } c.font = '800 34px "Big Shoulders Display",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [n, t] of [['BOMBA_A', 'A'], ['BOMBA_B', 'B']]) { const p = mundo.J.nos[n].at; c.fillStyle = '#ffc400'; c.fillText(t, (p[0] + 39) * MK, (p[2] + 32) * MK); } }
function desenhaMini() { const w = 300, h = 250, z = 0.62, x = (J.p.x + 39) * MK, y = (J.p.z + 32) * MK; mx.clearRect(0, 0, w, h); mx.save(); mx.translate(w / 2, h / 2); mx.scale(z / 0.62, z / 0.62); mx.rotate(J.yaw - Math.PI); mx.drawImage(base, -x, -y); mx.fillStyle = '#d8622a'; for (const a of alvos) if (a.caido <= 0) { mx.beginPath(); mx.arc((a.o.position.x + 39) * MK - x, (a.o.position.z + 32) * MK - y, 4, 0, 7); mx.fill(); } mx.restore(); mx.fillStyle = '#7fd4ff'; mx.beginPath(); mx.moveTo(w / 2, h / 2 - 13); mx.lineTo(w / 2 + 9, h / 2 + 9); mx.lineTo(w / 2, h / 2 + 4); mx.lineTo(w / 2 - 9, h / 2 + 9); mx.fill(); let m = 1e9, q = ''; for (const n in LUG) { const p = mundo.J.nos[n]?.at; if (!p) continue; const d = Math.hypot(p[0] - J.p.x, p[2] - J.p.z) + Math.abs(p[1] - J.p.y) * 4; if (d < m) { m = d; q = LUG[n]; } } if (q && $('lugar').textContent !== q) $('lugar').textContent = q; }
/** faixa de rumos no alto da tela, com as áreas A e B */
const bus = $('bussola'), bx = bus.getContext('2d'), RUMOS = { 0: 'N', 45: 'NE', 90: 'L', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' };
function desenhaBussola() {
  if (!bus.clientWidth) return; const w = 640, g = 180 - J.yaw / GR, abre = 116, px = w / abre, letra = (t, x, y, f, cor) => { bx.font = f; bx.lineWidth = 5; bx.strokeStyle = '#000a'; bx.strokeText(t, x, y); bx.fillStyle = cor; bx.fillText(t, x, y); }; bx.clearRect(0, 0, w, 60); bx.textAlign = 'center'; bx.lineJoin = 'round';
  for (let a = Math.ceil((g - abre / 2) / 5) * 5; a <= g + abre / 2; a += 5) { const x = w / 2 + (a - g) * px, q = ((a % 360) + 360) % 360, r = RUMOS[q]; if (r) letra(r, x, 30, '800 34px "Big Shoulders Display",sans-serif', '#fff'); else if (q % 15 === 0) letra(q, x, 26, '600 20px Barlow,sans-serif', '#ffffffb0'); bx.fillStyle = r ? '#fff' : '#ffffff80'; bx.fillRect(x - 1.5, 40, 3, r || q % 15 === 0 ? 12 : 7); }
  for (const [n, t] of [['BOMBA_A', 'A'], ['BOMBA_B', 'B']]) { const p = mundo.J.nos[n]?.at; if (!p) continue; const d = dif(J.yaw, Math.atan2(p[0] - J.p.x, p[2] - J.p.z)) / GR; if (Math.abs(d) > abre / 2 - 4) continue; const x = w / 2 + d * px; bx.fillStyle = '#ffc400'; bx.fillRect(x - 13, 34, 26, 25); bx.fillStyle = '#1a0d04'; bx.font = '800 25px "Big Shoulders Display",sans-serif'; bx.fillText(t, x, 56); }
  for (const a of alvos) { if (a.caido > 0) continue; const p = a.o.position, d = dif(J.yaw, Math.atan2(p.x - J.p.x, p.z - J.p.z)) / GR; if (Math.abs(d) > abre / 2 - 3) continue; const x = w / 2 + d * px, t = 7 - Math.min(3, Math.hypot(p.x - J.p.x, p.z - J.p.z) / 14); /* losango laranja: alvo em pé; o maior é o mais perto */ bx.fillStyle = '#ff7a2f'; bx.strokeStyle = '#000a'; bx.lineWidth = 3; bx.beginPath(); bx.moveTo(x, 46 - t); bx.lineTo(x + t, 46); bx.lineTo(x, 46 + t); bx.lineTo(x - t, 46); bx.closePath(); bx.stroke(); bx.fill(); }
  bx.fillStyle = '#ffc400'; bx.beginPath(); bx.moveTo(w / 2 - 8, 0); bx.lineTo(w / 2 + 8, 0); bx.lineTo(w / 2, 9); bx.fill();
}
/* ---------- sombra do que se mexe ---------- */
const somb = { cam: new T.OrthographicCamera(-1.7, 1.7, 1.7, -1.7, 0.5, 12), rt: new T.WebGLRenderTarget(1024, 1024, { depthTexture: new T.DepthTexture(1024, 1024, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter }), mat: new T.MeshDepthMaterial() };
function sombra() { const ar = chama.solto.visible; chama.solto.visible = false; mundo.uni.tSomb.value = somb.rt.depthTexture; const S = mundo.J.sol, c = somb.cam, a = V(J.p.x, J.p.y + 0.95, J.p.z); c.position.set(a.x + S[0] * 5, a.y + S[1] * 5, a.z + S[2] * 5); c.lookAt(a); c.updateMatrixWorld(); mundo.uni.mSomb.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); mundo.uni.uSomb.value = 1; const v = [mundo.grupo.visible, mundo.domo.visible, furos.m.visible, chama.g.visible, cena.environment, cena.fog], esc = op.malhas.map((m) => m.visible); op.malhas.forEach((m) => (m.visible = true)); mundo.grupo.visible = mundo.domo.visible = furos.m.visible = chama.g.visible = false; const al = alvos.map((a) => a.o.visible); alvos.forEach((a) => (a.o.visible = false)); for (const p of poeiras) p.s.material.visible = false; for (const r of rastros) r.l.material.visible = false; cena.overrideMaterial = somb.mat; const st = render.shadowMap.enabled; render.shadowMap.autoUpdate = false; render.setRenderTarget(somb.rt); render.clear(); render.render(cena, c); render.setRenderTarget(null); cena.overrideMaterial = null; [mundo.grupo.visible, mundo.domo.visible, furos.m.visible, chama.g.visible] = v; chama.solto.visible = ar; op.malhas.forEach((m, i) => (m.visible = esc[i])); alvos.forEach((a, i) => (a.o.visible = al[i])); for (const p of poeiras) p.s.material.visible = true; for (const r of rastros) r.l.material.visible = true; void st; }
/** em primeira pessoa, braços e arma são desenhados por cima do mundo, com a câmera quase encostada neles */
const PERTO = { sonda: 2.2, luz: 1.05, lado: 3, longe: 0.9, ladoLonge: 2.8, noite: 2.8, freio: 6 };
/** as luzes que acompanham a câmera ganham a cor e a força da luz do lugar */
function acendePerto(k, lado) { const u = mundo.uni; let r = 0, g = 0, b = 0; for (const v of u.uSonda.value) { r += v.x; g += v.y; b += v.z; } const l = r * 0.3 + g * 0.55 + b * 0.15, q = (k * lim(l, 0.1, 3)) / Math.max(1e-4, l), h = u.uAmb.value; u.uPerto.value.set(r * q * h.x ** 0.35, g * q * h.y ** 0.35, b * q * h.z ** 0.35, lado); }
 let camadaFp = null, armaFp = null, lun = null; const velho = { yaw: 0, pitch: 0 };
/** pintura clara pede menos luz de perto do que o aço escuro, senão estoura: 1 = sem pintura */
const freios = new WeakMap(); function freio() { const p = lobby.bolsa.pintura(arma.id); let f = freios.get(p); if (f == null) { const c = new T.Color(), L = p.tons ?? []; let l = 0; for (const t of L) { c.set(t); l += (c.r * 0.21 + c.g * 0.72 + c.b * 0.07) / L.length; } freios.set(p, (f = 1 / (1 + PERTO.freio * l))); } return f; }
function desenha(dt) {
  const fp = J.primeira && !J.exibe, d = arma.lente && op.arma.visible ? lun.discos.get(arma.id) : null, m = lim((J.mira - 0.3) / 0.45, 0, 1), mira = m * m * (3 - 2 * m); if (fp !== camadaFp || op.w !== armaFp) { camadaFp = fp; armaFp = op.w; for (const g of [op.raiz, op.arma]) g.traverse((o) => o.layers.set(fp ? 1 : 0)); chama.camada(fp ? 1 : 0); }
  if (d) { d.visible = fp; const i = 1 / Math.max(dt, 0.004); lun.anda(dt, dif(velho.yaw, J.yaw) * i * 0.16, (J.pitch - velho.pitch) * i * -0.16, J.mirando && !J.acao, op.recuo); } velho.yaw = J.yaw; velho.pitch = J.pitch;
  cam.layers.set(0); render.autoClear = true; cam.updateMatrixWorld(); const vidro = fp && d, luz = mundo.uni.uSonda.value; if (vidro) lun.vista(cam, camA, arma, d, mira); if (!fp) { acendePerto(PERTO.longe * (1 + (PERTO.noite - 1) * mundo.uni.uLuzes.value), PERTO.ladoLonge); for (const v of luz) v.multiplyScalar(1.8); } /* de costas para a câmera ele estava sumindo na sombra */ render.render(cena, cam); if (!fp) { mundo.uni.uPerto.value.w = 0; for (const v of luz) v.multiplyScalar(1 / 1.8); return; }
  render.autoClear = false; if (vidro) lun.fundo(camA, arma, d, mira); const u = mundo.uni, so = u.uSomb.value; u.uSomb.value = 0; const f = freio(), sonda = 1 + (PERTO.sonda - 1) * f; acendePerto(PERTO.luz * f * (arma.claro ? 0.5 : 1), PERTO.lado); for (const v of u.uSonda.value) v.multiplyScalar(sonda); // de perto o corpo não faz sombra nos próprios braços, e a luz do lugar pesa mais
  const lt = luzTiro.intensity; luzTiro.intensity *= 0.07; render.clearDepth(); render.render(cena, camA); render.autoClear = true; luzTiro.intensity = lt; u.uSomb.value = so; u.uPerto.value.w = 0; for (const v of u.uSonda.value) v.multiplyScalar(1 / sonda);
}
/* ---------- tela inicial ---------- */
let guardado = null, abreOlho = false, tLivre = 0, trocaHora = 0; const ganho = { moedas: 0, alvos: 0, cabecas: 0, tiros: 0, pegou: 0, antes: 0 }, calmo = matchMedia('(prefers-reduced-motion:reduce)').matches; // abreOlho: acerta a exposição de uma vez, sem esperar o olho acostumar
/** botões de nível: a nitidez, a sombra e os quadros por segundo mudam na hora; os arquivos mudam na próxima vez que abrir */
function niveisNa(alvo) {
  const l = el('div', { className: 'escolhas' }), q = el('div', { className: 'escolhas' }), t = el('p', { className: 'nada' }), diz = () => { for (const b of q.children) b.setAttribute('aria-pressed', +b.dataset.f === fps()); t.textContent = `${Aj.nivel === 'auto' ? `Escolhido pelo aparelho: ${NIVEIS[APARELHO.nivel].nome}. ` : ''}${fps()} quadros por segundo, até ${memoria.emMB(N.teto.total)} MB de memória.`; };
  for (const [id, n] of [['auto', 'Automático'], ['baixo', 'Baixo'], ['medio', 'Médio'], ['alto', 'Alto']]) { const b = el('button', { onclick: () => { Aj.nivel = id; guarda(); N = NIVEIS[id] ?? NIVEIS[APARELHO.nivel]; ritmo(); mede(); for (const x of l.children) x.setAttribute('aria-pressed', x === b); diz(); } }, n); b.setAttribute('aria-pressed', (Aj.nivel ?? 'auto') === id); l.append(b); }
  for (const f of [30, 60]) { const b = el('button', { onclick: () => { Aj.quadros = f; guarda(); ritmo(); mede(); diz(); } }, f + ' quadros'); b.dataset.f = f; q.append(b); }
  diz(); alvo.append(el('p', { className: 'faixa' }, 'Desempenho'), l, t, q, el('p', { className: 'nada' }, 'Com 60 quadros o movimento fica mais solto. Se o aparelho não acompanhar, a imagem perde um pouco de nitidez.'));
}
const pintaArma = (id) => { const p = lobby.bolsa.pintura(id); op.pintaArma(id, p.tons, p.p); };
const lobby = new Lobby({ figura: (u) => deposito.endereco(u),
  armas: ARMAS, toque: dedo, arma: () => arma, ocupado: () => !!J.acao || carregando || !op, troca, ajustes: faixas, perfil: Aj, guarda,
  clique: () => { ligaSom(); som.botao(); }, caixa: () => som.caixa(), veste: (f, brilha) => { op?.farda(f.partes); if (brilha && !calmo) D.brilho = 1; }, foto: (i, w, h) => fotos.pede(i, w, h), semFotos: () => fotos.esvazia(), pinta: (id, p) => op?.pintaArma(id, p.tons, p.p),
  hora: () => (trocaHora = 1.6), vista: (p) => { cais?.vai(p); tLivre = 0; }, comeca: () => entraNaPartida(), tentaDeNovo: () => carregaPartida(),
});
const cais = new Cais({ render, le: (u, t) => passo(u, t), ktx: abreK, leve: N.lobbyLeve }); let area = null; const fotos = new Fotos({ render, cais, op: () => op, mundo: () => mundo, arma: () => arma, medeArma: () => medeArma(), devolve: () => lobby.repoe() }); cais.livre = () => (area && tLivre-- > 0 ? area : ((tLivre = 24), (area = lobby.livre())));
/** gestos de quem está na doca: tocar nele, no fundo ou no navio */
const D = { mira: -9, yaw: 0, pitch: 0, vira: 0, sobe: 0, gesto: 0, brilho: 0 }; const GESTOS = ['Recarregar', 'Ativar visão noturna', 'Desativar visão noturna'];
function tocou(oque, q) {
  ligaSom();
  if (oque === 'navio') { som.buzina(); cais.batida = 1; }
  if (oque === 'chao') som.agua();
  if (oque === 'corpo') { if (!op || J.acao) return; const g = GESTOS[D.gesto++ % GESTOS.length]; if (g === 'Recarregar') { cofre[arma.id] = Math.min(cofre[arma.id], arma.tiros - 1); recarrega(); } else { J.noite = g === 'Desativar visão noturna'; noite(); J.noite = false; } return; }
  if (q?.p && op && !J.acao) { D.mira = tempo + 1.5; D.yaw = Math.atan2(q.p.x, q.p.z); D.pitch = Math.atan2(q.p.y - 1.45, Math.hypot(q.p.x, q.p.z)); }
}
const eLobby = { estado: 'doca', yaw: 0, pitch: 0, giroPernas: 0, passoAgachado: 0 };
/** sem ninguém tocando, ele vigia o dique: olha para um lado, para o outro, confere a arma e volta a encarar quem joga. [giro, altura, segundos] */
const VIGIA = [[0.66, 0.03, 2.4], [0, 0, 5.5], [-0.52, 0.06, 2.1], [0, 0, 4.5], [0.12, -0.3, 1.5], [0, 0, 6.5]], ocio = { i: 5, t: 4.5 };
function passoLobby(dt) {
  lobby.quadro(dt); if (!cais.pronto || !op) return;
  if (trocaHora > 0) { trocaHora -= dt; cais.hora(lobby.hora, trocaHora > 0 ? 1 - Math.exp(-dt * 4.5) : 1); }
  const arsenal = cais.mostraArma, mirando = tempo < D.mira && !arsenal, pist = arma.pistola; cais.ilumina(mundo.uni, arsenal); cais.vitrine(arsenal, dt); J.yaw = mirando ? D.yaw : cais.giro; J.corpo = mirando ? J.corpo + dif(J.yaw, J.corpo) * Math.min(1, dt * 8) : tempo < D.mira + 0.8 ? J.corpo + dif(J.yaw, J.corpo) * Math.min(1, dt * 7) : cais.giro;
  op.raiz.visible = !arsenal; if (D.brilho > 0) { D.brilho = Math.max(0, D.brilho - dt * 3.4); mundo.uni.uAmb.value.addScalar(5 * D.brilho * D.brilho); }
  if (op.raiz.visible || arsenal) {
    const b = pist ? 'Mirar pistola' : mirando ? 'Mirar' : 'Arma baixa'; op.baixo.toca(b, { some: 0.25 }); op.cima.toca('');
    // a cabeça acompanha o dedo ou o mouse
    if (cais.dedo !== D.ult) { D.ult = cais.dedo; D.tUlt = tempo; } const segue = cais.dedo && tempo - D.tUlt < 5; if (segue || mirando || J.acao || calmo || lobby.pagina !== 'inicio') Object.assign(ocio, { i: 5, t: 4.5 }); else if ((ocio.t -= dt) < 0) { ocio.i = (ocio.i + 1) % VIGIA.length; ocio.t = VIGIA[ocio.i][2] * (0.85 + Math.random() * 0.4); }
    let vx = 0, vy = 0; if (segue && !mirando && !J.acao && !calmo) { const f = area ?? { x: 0, y: 0, w: Giro.w, h: Giro.h }; vx = lim((cais.dedo[0] - f.x - f.w / 2) / Giro.w, -0.5, 0.5) * 1.5; vy = lim((f.y + f.h * 0.2 - cais.dedo[1]) / Giro.h, -0.5, 0.5) * 0.7; } const g = dif(vx, J.corpo), k = Math.min(1, dt * (segue ? 5 : 2.6)), o = VIGIA[ocio.i]; D.vira += ((segue ? (Math.abs(g) < 1.4 ? lim(g, -0.9, 0.9) : 0) : o[0]) - D.vira) * k; D.sobe += ((segue ? vy : o[1]) - D.sobe) * k;
    op.raiz.position.set(0, 0, 0); op.raiz.rotation.y = J.corpo; eLobby.estado = mirando ? 'mira' : 'doca'; eLobby.yaw = (mirando ? dif(J.yaw, J.corpo) : D.vira) / GR; eLobby.pitch = (mirando ? D.pitch : D.sobe) / GR; op.quadro(dt, eLobby); ouveMaos();
  } else op.arma.visible = false;
  if (arsenal && op.w) naBancada(); cais.sombra(arsenal ? null : op); if (op.w) fotos.anda(); cais.quadro(dt, { calmo }); cais.desenha();
}
/** a arma escolhida gira em cima da bancada */
const cxArma = new T.Box3(), cArma = V(), tArma = V(), mGiro = new T.Matrix4(), mCentro = new T.Matrix4();
/** meio, comprimento e altura da arma aberta */
function medeArma() { const w = op.w; if (!w.meio) { mCentro.copy(op.arma.matrix); op.arma.matrix.identity(); op.arma.updateMatrixWorld(true); cxArma.setFromObject(w.g); w.meio = cxArma.getCenter(V()); cxArma.getSize(tArma); w.comp = tArma.x; w.alto = tArma.y; op.arma.matrix.copy(mCentro); op.arma.updateMatrixWorld(true); } return w; }
function naBancada() {
  const w = medeArma(), b = cais.J.lugar.bancada;
  cais.compArma = Math.max(0.42, w.comp * 1.06); op.arma.visible = true; mGiro.makeRotationY(cais.giro + 0.84 + Math.PI); /* de lado para a câmera, com um pouco de quina */ mGiro.setPosition(b[0], b[1], b[2]); op.arma.matrix.copy(mGiro).multiply(mCentro.makeTranslation(cArma.copy(w.meio).negate())); op.arma.updateMatrixWorld(true); mundo.uni.uGrude.value.copy(op.arma.matrix).invert();
}
/** no celular: tela cheia e deitada a partir do primeiro toque. Onde o navegador não deixa, a página já está girada (giro.js) */
let foiCheia = false; async function telaCheia(quer) { if (!dedo || document.fullscreenElement || (foiCheia && !quer)) return; foiCheia = true; try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch {} }
addEventListener('click', () => telaCheia(), true); for (const e of ['click', 'touchend', 'keydown']) addEventListener(e, () => ligaSom(), { capture: true, passive: true }); // o navegador só deixa o som começar depois de um toque
/** a comporta do dique fecha, a cena troca por trás dela e ela abre na partida */
const comporta = (f) => new Promise((ok) => { $('comporta').classList.toggle('fecha', f); setTimeout(ok, calmo ? 30 : 440); }), umQuadro = () => new Promise((f) => requestAnimationFrame(() => setTimeout(f, 0))); let trocando = false;
async function entraNaPartida() {
  if (!pronto || trocando || !lobby.aberto) return; trocando = true; ligaSom(); som.comporta();
  if (dedo) telaCheia(true); else try { tela.requestPointerLock?.()?.catch?.(() => {}); } catch {}
  await comporta(true); lobby.esconde(); cena.add(op.raiz, op.arma); if (N.soltaLobby) { cais.solta(); lobby.cena3d = false; lobby.raiz.classList.remove('viva'); }
  Object.assign(ganho, { moedas: 0, alvos: 0, cabecas: 0, tiros: 0, pegou: 0, antes: Aj.derrubados }); mostraTreino(); seq.t = -9; $('pontos').replaceChildren(); fundo.lugar('partida'); aquece(arma.id); J.derrubados = J.sobe = 0; largaAcao(); op.manejo.poe('pronta'); op.baixo.nome = ''; const { p, v, ...resto } = guardado; J.p.copy(p); J.v.copy(v); Object.assign(J, resto); VM.ok = false; estavel.d = undefined; op.raiz.visible = op.arma.visible = true; mundo.hora(lobby.hora); refaz(); abreOlho = true; $('hud').hidden = false; mostraMunicao();
  render.setRenderTarget(null); mede(); for (let i = 0; i < 3; i++) { passoJogo(0.016); await umQuadro(); } jogando = true; trocando = false; anuncia($('lMapa').textContent, `Derrube os alvos laranja: ${PAGA.alvo} moedas, ${PAGA.cabeca} na cabeça`); await comporta(false);
}
/** o nome do mapa e o que fazer, por alguns segundos, quando a comporta abre */
function anuncia(titulo, linha) { const c = $('chegada'), sobe = calmo ? 'none' : 'translateY(12px)'; c.children[0].textContent = titulo; c.children[1].textContent = linha; for (const a of c.getAnimations()) a.cancel(); c.animate([{ opacity: 0, transform: sobe }, { opacity: 1, transform: 'none', offset: 0.1 }, { opacity: 1, transform: 'none', offset: 0.86 }, { opacity: 0, transform: 'none' }], { duration: 3600, easing: 'ease-out' }); }
/** guarda onde a pessoa estava e leva o operador de volta para a doca */
async function abreLobby() {
  if (!pronto || trocando || lobby.aberto) return; trocando = true; folha(null); document.exitPointerLock?.(); jogando = false; mira(false); J.fogo = false; J.correndo = false; EN.teclas.clear(); EN.x = EN.y = 0; EN.corre = false; dedos.clear(); bola.style.transform = ''; som.comporta(); await comporta(true);
  guardado = { p: J.p.clone(), v: J.v.clone(), yaw: J.yaw, pitch: J.pitch, corpo: J.corpo, primeira: J.primeira, agachado: J.agachado, chao: J.chao, noite: J.noite }; if (J.noite) op.nvg.toca('Desativar visão noturna', { laco: false, do0: true, some: 0.01 }); Object.assign(J, { agachado: false, primeira: false, mira: 0, atirou: -9, noite: false, anda: 0, chao: true }); largaAcao(); $('hud').hidden = true; $('noite').hidden = true; tela.classList.remove('noite'); visiveis(true); paraFx();
  fundo.lugar('doca'); lobby.mostra(ganho); await levaParaDoca(); trocando = false; await comporta(false);
}
/** operador e arma na cena da doca, com a hora escolhida */
async function levaParaDoca() {
  if (!cais.pronto) await cais.carrega(); for (const g of [op.raiz, op.arma]) g.traverse((o) => o.layers.set(0)); camadaFp = null; cais.cena.add(op.raiz, op.arma); op.raiz.visible = op.arma.visible = true; mede(); cais.hora(lobby.hora); cais.ilumina(mundo.uni); cais.salta = true; op.baixo.nome = ''; op.manejo.poe('doca'); passoLobby(0.016); lobby.cenaPronta(); area = null; cais.salta = cais.chega = true; /* agora as placas estão na tela: ele se enquadra entre elas */
}
const paraFx = () => { chama?.apaga(); if (luzTiro) luzTiro.intensity = 0; };
/* ---------- laço ---------- */
let tempo = 0, antes = 0, quadros = 0, tMini = 0, expo = 0.5, lento = 0, tFps = 0; const olho = V(), alvoCam = V();
function anda(dt) {
  const t = EN.teclas, k = (a, b) => (t.has(a) || t.has(b) ? 1 : 0); let ix = EN.x + k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), iy = EN.y + k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'); if (J.exibe) ix = iy = 0; const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; } const corre = (EN.corre || t.has('ShiftLeft') || t.has('ShiftRight')) && iy > 0.4 && !J.mirando && !J.agachado && !J.fogo && !J.acao; J.correndo = corre; const vm = J.agachado ? 1.25 : J.mirando ? 1.5 : corre ? 4.7 : 2.35;
  const s = Math.sin(J.yaw), c = Math.cos(J.yaw), qx = (s * iy - c * ix) * vm, qz = (c * iy + s * ix) * vm, a = 1 - Math.exp(-dt * (J.chao ? 11 : 2)); J.v.x += (qx - J.v.x) * a; J.v.z += (qz - J.v.z) * a; J.anda = Math.hypot(J.v.x, J.v.z);
  J.alto += ((J.agachado ? 1.25 : 1.78) - J.alto) * Math.min(1, dt * 10); if (J.agachado === false && J.alto > 1.4) { const h = fis.teto(J.p.x, J.p.z, J.p.y + 1); if (h < J.p.y + 1.7) { J.agachado = true; $('tAgacha').classList.add('on'); } }
  const n = Math.max(1, Math.ceil((J.anda * dt) / 0.12)); for (let i = 0; i < n; i++) { J.p.x += (J.v.x * dt) / n; J.p.z += (J.v.z * dt) / n; fis.empurra(J.p, J.p.y + 0.42, J.p.y + J.alto, 0.29); }
  J.v.y -= 13.5 * dt; const y0 = J.p.y; let y = y0 + J.v.y * dt; if (J.v.y > 0) { const h = fis.teto(J.p.x, J.p.z, y0 + 1); if (y + J.alto > h) { y = h - J.alto; J.v.y = 0; } } const piso = fis.piso(J.p.x, J.p.z, y0 + 0.44);
  if (J.v.y <= 0 && (y <= piso || (J.chao && y0 - piso < 0.36))) { if (!J.chao) som.queda(fis.nomes[fis.tipoPiso], Math.min(2, -J.v.y / 3)); J.p.y = piso > y0 ? Math.min(piso, y0 + dt * 3.2 + (piso - y0) * Math.min(1, dt * 14)) : Math.max(piso, y0 - dt * 4 - (y0 - piso) * Math.min(1, dt * 14)); J.v.y = 0; J.chao = true; J.tipo = fis.nomes[fis.tipoPiso]; } else { J.p.y = y; J.chao = false; } if (J.p.y < -4) { J.p.set(-1, 0.1, 27.4); J.v.set(0, 0, 0); }
  if (J.chao && J.anda > 0.5) { J.passos += J.anda * dt; const p = corre ? 1.15 : 0.72; if (J.passos > p) { J.passos = 0; som.passo(J.tipo, (corre ? 1.3 : 0.7) * (J.agachado ? 0.35 : 1)); } }
}
/** o que o corpo faz neste quadro: estado da arma, olhar (graus, a partir do corpo), passada e pernas */
const eJogo = { estado: 'pronta', yaw: 0, pitch: 0, fase: 0, passo: 0, giroPernas: 0, passoAgachado: 0, rumo: 0, temArma: true, vel: 1 }, FASE = { 'Andar com arma': 0.2, 'Andar mirando': 0.19, 'Correr com arma': 0.33 };
/** passada do clipe das pernas, de 0 a 1 a partir do pé esquerdo no meio do caminho para a frente */
const passada = () => { const a = op.baixo.acao; return a ? a.time / a.getClip().duration + (FASE[op.baixo.nome] ?? 0) : 0; };
function anima(dt) {
  const E = eJogo, M = op.manejo; op.raiz.position.copy(J.p);
  if (J.exibe) { const m = MOSTRA[J.exibe]; J.tExibe += dt * velExibe; if (J.tExibe > J.volta) exibe(J.exibe, true); op.mix.timeScale = E.vel = velExibe; op.raiz.rotation.y = J.corpo; E.estado = m?.estado ?? 'pronta'; E.yaw = E.pitch = E.giroPernas = E.passoAgachado = 0; E.passo = m?.passo ?? 0; E.fase = passada(); E.temArma = !!m; op.quadro(dt, E); ouveMaos(); return; }
  if (J.recarga && !(op.propria > 0) && !M.acao) recarrega();
  const pist = arma.pistola, mirando = J.mirando || J.fogo || tempo - J.atirou < 0.9, aponta = J.primeira || mirando || J.agachado || pist, andando = J.anda > 0.35, rumo = Math.atan2(J.v.x, J.v.z); let alvo = J.yaw; if (!aponta && andando && !J.acao) alvo = rumo; else if (!aponta && !andando && !J.acao) alvo = Math.abs(dif(J.yaw, J.corpo)) > 1.0 || J.virando ? J.yaw : J.corpo; J.virando = Math.abs(dif(J.yaw, J.corpo)) > 0.05 && (J.virando || Math.abs(dif(J.yaw, J.corpo)) > 1.0); J.corpo += dif(alvo, J.corpo) * (J.primeira ? 1 : Math.min(1, dt * (aponta ? 18 : 8)));
  let giro = andando ? dif(rumo, J.corpo) : 0, re = 1; if (Math.abs(giro) > 1.75) { giro = dif(giro + Math.PI, 0); re = -1; } giro = lim(giro, -1.45, 1.45);
  let b, vb = 1; if (!J.chao && tempo - (J.pulo ?? -9) < 1.2) { b = 'Pular'; } else if (J.agachado) b = 'Agachado mirando'; else if (andando) { if (J.correndo) { b = 'Correr com arma'; vb = (J.anda / 3.3) * 0.92; } else if (aponta) { b = 'Andar mirando'; vb = (J.anda / 0.79) * 0.72; } else { b = 'Andar com arma'; vb = (J.anda / 1.2) * 0.82; } } else b = pist ? 'Mirar pistola' : aponta ? 'Mirar' : 'Arma baixa';
  op.baixo.toca(b, { vel: b === 'Pular' ? 1 : vb * re, laco: b !== 'Pular', some: 0.16 }); op.cima.toca(''); op.raiz.rotation.y = J.corpo;
  E.estado = J.primeira || mirando || J.agachado ? 'mira' : J.correndo ? 'corre' : 'pronta'; E.temArma = true; E.vel = 1; E.giroPernas = giro; E.rumo = rumo; E.passoAgachado = J.agachado ? Math.min(1, J.anda) : 0; E.fase = passada(); E.passo += ((andando && J.chao && !J.agachado ? Math.min(1, J.anda / (J.correndo ? 4.5 : 2.2)) : 0) - E.passo) * Math.min(1, dt * 8);
  // sem mirar, só a cabeça segue a câmera, até onde o pescoço vai; quando a câmera está nas costas, ele olha para a frente
  let y = dif(J.yaw, J.corpo) / GR, p = lim(J.pitch / GR, -OLHAR, OLHAR); if (E.estado !== 'mira') { y = lim(y, -50, 50) * lim((140 - Math.abs(y)) / 40, 0, 1); p = lim(p * 0.6, -28, 28); } const k = Math.min(1, dt * (E.estado === 'mira' ? 26 : 9)); if (J.primeira) E.yaw = E.pitch = 0; else { E.yaw += (y - E.yaw) * k; E.pitch += (p - E.pitch) * k; }
  if (J.primeira) poeVista(dt); op.quadro(dt, E); ouveMaos();
}
const dif = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; }, eOlho = V(-0.03, 0.05, 0.1), estavel = { y: 1.66 };
function camera(dt) {
  const dir = V(Math.sin(J.yaw) * Math.cos(J.pitch), Math.sin(J.pitch), Math.cos(J.yaw) * Math.cos(J.pitch)), dirt = V(-Math.cos(J.yaw), 0, Math.sin(J.yaw)); let fov = 72; $('mira').hidden = !!J.exibe || (J.primeira && J.mira > 0.5); $('mira').style.setProperty('--a', (J.mirando ? 5 : 9 + J.anda * 3 + op.recuo * 7) + 'px');
  if (J.exibe) { const O = J.orbita, d = V(Math.sin(O.yaw) * Math.cos(O.pitch), Math.sin(O.pitch), Math.cos(O.yaw) * Math.cos(O.pitch)); alvoCam.set(J.p.x, J.p.y + 0.98, J.p.z); const h = fis.raio(alvoCam.x, alvoCam.y, alvoCam.z, d.x, d.y, d.z, O.d); cam.position.copy(alvoCam).addScaledVector(d, h ? Math.max(0.6, h.t - 0.15) : O.d); cam.lookAt(alvoCam); const paisagem = Giro.w > 700; cam.setViewOffset(Giro.w, Giro.h, paisagem ? Math.min(330, Giro.w * 0.62) / 2 : 0, Giro.w < 600 && Giro.h > Giro.w ? Giro.h * 0.2 : 0, Giro.w, Giro.h); fov = 46; visiveis(true); }
  else if (J.primeira) {
    if (cam.view?.enabled) cam.clearViewOffset(); bal.t += dt * (J.chao ? J.anda * 2.1 : 0); const pe = J.p.y + J.alto * 0.925, passo = Math.min(1, J.anda / 3) * (1 - J.mira * 0.8); estavel.y += (pe - estavel.y) * Math.min(1, dt * 16); if (Math.abs(pe - estavel.y) > 0.6) estavel.y = pe;
    cam.position.set(J.p.x, estavel.y + Math.sin(bal.t * 2) * 0.014 * passo, J.p.z).addScaledVector(dirt, Math.cos(bal.t) * 0.01 * passo); cam.up.set(0, 1, 0); cam.lookAt(V().copy(cam.position).add(dir)); fov = mis(J.correndo ? 80 : 74, 50, J.mira); J.zoom = arma.luneta && J.mira > 0.6 ? arma.luneta * 0.55 : 1; visiveis(false); camBracos();
  } else { if (cam.view?.enabled) cam.clearViewOffset(); J.zoom = 1; const alto = J.agachado ? 1.12 : 1.52; estavel.t = mis(estavel.t ?? alto, alto, Math.min(1, dt * 9)); alvoCam.set(J.p.x, J.p.y + estavel.t, J.p.z); const lado = mis(0.42, 0.46, J.mira), h0 = fis.raio(alvoCam.x, alvoCam.y, alvoCam.z, dirt.x, dirt.y, dirt.z, lado + 0.2); alvoCam.addScaledVector(dirt, h0 ? Math.max(0, h0.t - 0.2) : lado); const D = mis(2.35, 1.15, J.mira), h = fis.raio(alvoCam.x, alvoCam.y, alvoCam.z, -dir.x, -dir.y, -dir.z, D + 0.2), q = h ? Math.max(0.25, h.t - 0.2) : D; estavel.d = q < (estavel.d ??= D) ? q : mis(estavel.d, q, Math.min(1, dt * 6)); cam.position.copy(alvoCam).addScaledVector(dir, -estavel.d); cam.position.y += 0.1 * (estavel.d / D); cam.lookAt(V().copy(cam.position).add(dir)); fov = mis(J.correndo ? 74 : 68, 50, J.mira); visiveis(estavel.d > 0.55); }
  if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = mis(cam.fov, fov, Math.min(1, dt * 14)); cam.updateProjectionMatrix(); }
}
/** os braços e a arma são os do operador, na mesma postura que os outros veem; a câmera deles fica perto do olho dele e se acerta pela arma: em prontidão ela descansa de lado, sobe para apontar e, ao mirar, a linha de mira vem para o olho */
const VM = { v: new Float64Array(7), ok: false, gx: 0, gy: 0, yaw: 0, pitch: 0, an: 0, queda: 0, k: 0 }, YV = V(0, 1, 0), GR = Math.PI / 180, bal = { t: 0 };
/** cabo na vista [direita, cima, frente] em metros, arma [para a esquerda, para cima, tombada para a direita] em graus, e abertura da câmera */
const POSES = { aponta: [0.1, -0.165, 0.24, 3, 1, -3, 60], pronta: [0.1, -0.178, 0.26, 9, -4, -5, 62], corre: [0.06, -0.21, 0.26, 48, 12, 14, 64], recarga: [0.1, -0.15, 0.27, 10, 14, 10, 62], baixa: [0.12, -0.42, 0.2, 14, -42, 0, 62], pistola: [0.055, -0.13, 0.4, 0, 0, 0, 60], pistolaPronta: [0.05, -0.17, 0.36, 12, 6, -6, 60], pistolaCorre: [0.07, -0.19, 0.33, 22, 26, -6, 60], pistolaRecarga: [0.07, -0.075, 0.36, 6, 30, 32, 60], recargaDireita: [0.085, -0.15, 0.29, 14, 16, -26, 62], visor: [0.05, -0.19, 0.26, 8, -8, 0, 64], pistolaVisor: [0.05, -0.16, 0.36, 6, 0, 0, 60], pistolaBaixa: [0.14, -0.44, 0.22, 0, -46, 0, 60] };
/** aponta enquanto atira ou logo depois; no resto do tempo a arma descansa em prontidão */
const poseAgora = () => { const a = J.acao?.nome, n = a === 'Trocar' ? (op.manejo.acao?.postura === 'baixa' ? 'baixa' : 'aponta') : a === 'nvg' ? 'visor' : a === 'Recarregar' ? (arma.direita && arma.cartucho ? 'recargaDireita' : 'recarga') : J.fogo || J.mirando || tempo - J.atirou < 0.75 ? 'aponta' : J.correndo ? 'corre' : 'pronta'; return arma.pistola ? (n === 'aponta' ? 'pistola' : 'pistola' + n[0].toUpperCase() + n.slice(1)) : n; };
function poeVista(dt) {
  const M = op.manejo, w = VM.v, nome = VM.fixa ?? poseAgora(), P = POSES[nome], v = VM.ok ? 1 - Math.exp(-dt * (/^(aponta|pistola)$/.test(nome) ? 17 : /aixa$/.test(nome) ? 12 : 8)) : 1; for (let i = 0; i < 7; i++) w[i] += (P[i] - w[i]) * v; VM.ok = true;
  // balanço do passo e atraso ao virar
  const m = J.mira, k = (VM.k = m * m * (3 - 2 * m)), l = 1 - k, i = 1 / Math.max(dt, 0.004), a = Math.min(1, dt * 10), an = Math.min(1, J.anda / 4.7) * (J.chao ? 1 : 0.2), f = bal.t * (J.correndo ? 0.82 : 1); VM.an += (an - VM.an) * a; VM.gx += (lim(dif(J.yaw, VM.yaw) * i * 0.014, -0.07, 0.07) - VM.gx) * a; VM.gy += (lim((J.pitch - VM.pitch) * i * 0.014, -0.06, 0.06) - VM.gy) * a; VM.yaw = J.yaw; VM.pitch = J.pitch; VM.queda += ((J.chao ? 0 : lim(-J.v.y * 0.012, -0.05, 0.05)) - VM.queda) * a;
  const c = Math.cos(f), s = Math.abs(Math.sin(f)), K = M.tranco, L = M.vista.lugar, o = op.olhoMira(arma.lente ? Luneta.recuo(arma, op.w) : (arma.atras ?? 0.15)), z = arma.lente ? 0.25 : 1; // K: a arma empurra o ombro
  L[0] = mis(w[0] + c * 0.026 * VM.an, 0, k); L[1] = mis(w[1] - s * 0.03 * VM.an + Math.sin(tempo * 1.5) * 0.0022 + VM.queda, -o[1], k); L[2] = mis(w[2] - K[0] * 1.6, -o[0] - K[0] * z, k);
  giroArma(M.vista.giro, (w[3] + (c * 0.03 * VM.an - VM.gx) / GR) * l, (w[4] + (Math.sin(f * 2) * 0.02 * VM.an - VM.gy) / GR + K[1] * 1.3) * l, (w[5] - (c * 0.05 * VM.an - VM.gx * 0.8) / GR) * l);
}
/** a câmera dos braços fica onde a arma aparece no lugar certo da tela (Manejador.deOnde) */
const MEIA = new T.Quaternion(0, 1, 0, 0);
function camBracos() { const M = op.manejo; camA.position.fromArray(M.olho).applyMatrix4(op.raiz.matrixWorld); camA.quaternion.fromArray(M.olhar).premultiply(op.raiz.quaternion).multiply(MEIA); const f = mis(VM.v[6], 50, VM.k); if (Math.abs(camA.fov - f) > 1e-3) { camA.fov = f; camA.updateProjectionMatrix(); } camA.updateMatrixWorld(); }
function visiveis(q) { const g = op.glock, p = op.perto; for (const m of op.malhas) m.visible = (q || (!!m.userData.braco && !p)) && !(g && m.userData.pistola); if (p) for (const m of p) m.visible = !q; }
function quadro(agora) {
  if (apagou) return; requestAnimationFrame(quadro); if (trocando || document.hidden) { antes = agora; return; } const real = (agora - antes) / 1000; if (real < resol.alvo - 0.005) return; /* trava nos quadros escolhidos, para o ritmo ficar igual */ antes = agora; const dt = lim(real || 0.016, 0, 0.05); /* o relógio do primeiro quadro pode estar atrás de antes */ passoJogo(dt); if (Aj.auto && resol.anda(real)) { mede(); Aj.nitidez = [quem(), resol.memoria()]; guarda(); } }
function passoJogo(dt) {
  tempo += dt; quadros++; render.info.reset(); devolve(); if (lobby.aberto) return passoLobby(dt); { anda(dt); if (J.fogo && !J.exibe && !J.correndo) atira(); if (J.sobe && tempo - J.atirou > 0.13) { const v = J.sobe < 2e-4 ? J.sobe : J.sobe * (1 - Math.exp(-dt * 7)); J.sobe -= v; J.pitch -= v; } const puxa = arma.puxa && op.propria > 0.25 && tempo - J.atirou > 0.22; J.mira += ((J.mirando && !J.acao && !puxa ? 1 : 0) - J.mira) * Math.min(1, dt * 13); anima(dt); camera(dt); }
  // luz do lugar no personagem e na arma, e o olho que se acostuma com claro e escuro
  if (quadros % 3 === 1) { const S = mundo.uni.uSonda.value, N = (op.sondaN ??= S.map(() => V())); if (mundo.sonda(V(J.p.x, J.p.y + 1, J.p.z), N)) S.forEach((v, i) => v.lerp(N[i], 0.35)); const c = cam.position, C = (op.sondaC ??= S.map(() => V())); if (mundo.sonda(c, C)) { const l = C.reduce((s, v) => s + v.x * 0.3 + v.y * 0.55 + v.z * 0.15, 0) / 6; J.dentro = l < 0.17; expo = 0.7 * Math.pow(0.4 / (l + 0.04), 0.5); if (abreOlho) { abreOlho = false; render.toneMappingExposure = lim(expo, 0.55, 2.1) * (mundo.clima?.abre ?? 1); } } } render.toneMappingExposure += (lim(expo, 0.55, 2.1) * (mundo.clima?.abre ?? 1) - render.toneMappingExposure) * Math.min(1, dt * 2.2); if (quadros % 8 === 2) mundo.acende(cam.position);
  anel(J.acao?.nome === 'Recarregar' && !J.exibe ? op.manejo.acao : null); if (chama.g.visible) { boca(); luzTiro.position.copy(bocaP); } chama.anda(dt, bocaA, eixo.setFromMatrixColumn(op.w.g.matrixWorld, 0).normalize()); luzTiro.intensity *= Math.exp(-dt * 45); lascas?.anda(dt); capsulas.anda(dt);
  for (const r of rastros) { r.l.visible = !!r.vivo; if (r.vivo) { const a = r.t * 260, b = Math.min(r.L, a + 5); if (a > r.L) { r.vivo = false; r.l.visible = false; continue; } r.l.scale.z = b - a; r.l.position.copy(r.a).addScaledVector(r.d, (a + b) / 2); r.l.quaternion.setFromUnitVectors(V(0, 0, 1), r.d); r.t += dt; } } for (const q of poeiras) { if (q.t < 0.7) { q.t += dt; q.s.visible = true; q.s.position.addScaledVector(q.v, dt); q.s.scale.setScalar(0.08 + q.t * 0.65); q.s.material.opacity = 0.42 * (1 - q.t / 0.7); } else q.s.visible = false; }
  for (const a of alvos) { if (a.caido > 0) { a.caido -= dt; a.va += dt * 16; a.a = Math.min(1.5, a.a + a.va * dt); } else { a.a = Math.max(0, a.a - dt * 2.4); a.va = 0; const d = Math.atan2(J.p.x - a.o.position.x, J.p.z - a.o.position.z); a.o.rotation.y += dif(d, a.o.rotation.y) * Math.min(1, dt * 1.5); } a.q.rotation.x = -a.a; }
  const nvg = J.noite && J.primeira && !(J.acao?.nome === 'nvg'); $('noite').hidden = !nvg; tela.classList.toggle('noite', nvg); if (nvg) tela.style.setProperty('--ganho', lim(1.05 + (render.toneMappingExposure - 0.62) * 2.2, 1, 2.7).toFixed(2)); /* o tubo se regula: menos ganho no claro */ if (tempo - tMini > 0.066) { tMini = tempo; desenhaMini(); desenhaBussola(); olhaAlvo(); fundo.abafa(!!J.dentro); const f = J.exibe || J.acao || !pouca() ? '' : cofre[arma.id] ? 'Pouca munição' : 'Sem munição', e = $('falta'); if (e.textContent !== f) { e.textContent = f; e.hidden = !f; } }
  mundo.domo.position.copy(cam.position); sombra(); desenha(dt);
}
/* ---------- começa ---------- */
/** o reflexo do mapa nos metais é uma foto da arena: muda a hora, tira outra */
let horaDoReflexo = ''; function refaz() { const h = lobby.hora; if (h === horaDoReflexo) return; horaDoReflexo = h; const e = render.toneMappingExposure, v = [...alvos.map((q) => q.o), op.raiz, op.arma].map((o) => [o, o.visible]); v.forEach(([o]) => (o.visible = false)); mundo.reflexo(); v.forEach(([o, k]) => (o.visible = k)); render.toneMappingExposure = e; }
const DOCA = ['operador.glb', 'm4a1mk2.glb', 'pecas.bin', 'pegadas.json', 'lista.json', 'lobby/cena.json', 'lobby/cena.bin', 'lobby/luz.webp', ...['aco_d', 'aco_n', 'piso_d', 'piso_n', 'chao_m', 'casco_d'].map((n) => `lobby/${n}.ktx2`)], ARENA = ['mapa.json', 'mapa.bin', 'luz.webp', 'bracos.glb', ...[0, 1, 2, 3, 4, 5].map((n) => `texturas${n}.bin`)];
/** o progresso passa a contar estes arquivos */
const conta = (l, t) => { lido = 0; total = deposito.tamanho(l.map((u) => deposito.acha('dados/' + u))) || 1; fase(t); };
/** na primeira entrada baixa o jogo inteiro e guarda; nas outras, só o que uma atualização mudou. Se a rede cair, continua de onde parou */
async function trazTudo() {
  let quando; for (;;) try {
    quando ??= await deposito.atualiza(); const falta = deposito.falta(); if (!deposito.db || !falta.length) break; const ja = quando === 'primeira' ? deposito.tamanho(deposito.usa()) - deposito.tamanho(falta) : 0;
    const [t, linha] = { primeira: ['Baixando o jogo', 'Só desta vez. Fica guardado no aparelho e depois abre direto.'], atualizou: ['Baixando a atualização', 'Só o que mudou. O resto já está no aparelho.'], igual: [`Baixando o nível ${N.nome}`, 'Só os arquivos que este nível usa e ainda não estão no aparelho.'] }[quando];
    let vez = 0; await deposito.baixaTudo((f, tot) => { const a = performance.now(); if (a - vez < 90 && f < tot) return; vez = a; lobby.abertura(t, (ja + f) / (ja + tot), { feito: ja + f, total: ja + tot, linha }); }); break;
  } catch (e) { console.warn(e); await lobby.esperaRede(navigator.onLine === false ? 'Sem internet' : 'A internet falhou', quando === 'primeira' ? 'O que já baixou está guardado: continua de onde parou.' : 'Assim que voltar, o jogo continua sozinho.'); }
  await deposito.figuras(); if (deposito.cheio) lobby.avisa('O aparelho está sem espaço para guardar o jogo: ele vai baixar de novo a cada entrada.');
}
/** o leitor das texturas também vem do aparelho: é o que o KTX2Loader faz sozinho, sem a parte de buscar lib/basis_transcoder.* na internet */
async function leitorDeTexturas() {
  const K = T.KTX2Loader, [js, wasm] = await Promise.all(['js', 'wasm'].map((e) => deposito.pega('lib/basis_transcoder.' + e))), f = K.BasisWorker.toString();
  const fonte = URL.createObjectURL(new Blob([['EngineFormat', 'EngineType', 'TranscoderFormat', 'BasisFormat'].map((n) => `let _${n} = ${JSON.stringify(K[n])}`).join('\n'), '\n', js, '\n', f.slice(f.indexOf('{') + 1, f.lastIndexOf('}'))]));
  ktx.workerPool.setWorkerCreator(() => { const w = new Worker(fonte), t = wasm.slice(0); w.postMessage({ type: 'init', config: ktx.workerConfig, transcoderBinary: t }, [t]); return w; });
}
/** os sons chegam depois da imagem; a música começa no primeiro toque */
function trazSons() { fundo.lugar('doca'); for (const [n, f] of [['pacote.bin', gravaPacote], ['tema.mp3', (b) => fundo.guarda('tema', b)], ['porto.mp3', (b) => fundo.guarda('porto', b)]]) passo('dados/sons/' + n, 'bin', false).then(f).catch(() => {}); }
/** primeiro a doca com o operador; a partida se prepara por trás, com o botão mostrando quanto falta */
async function comeca() {
  await trazTudo(); ktx.transcoderPending = leitorDeTexturas(); conta(DOCA, 'Abrindo'); mundo = new Mundo(render, cena, fraco); LISTA = await passo('dados/lista.json', 'json'); const pegadas = passo('dados/pegadas.json', 'json');
  const [, g, a, pc] = await Promise.all([cais.carrega(), passo('dados/operador.glb', 'bin').then((b) => gltf.parseAsync(b, '')), modelo('m4a1mk2'), passo('dados/pecas.bin', 'bin')]);
  op = new Operador(g, mundo.uni, cais.cena, abrePecas(pc)); op.nvg = op.camadaNoite(); op.usaPegadas(await pegadas); for (const m of op.malhas) if (/bracos/i.test(m.material.name)) m.userData.braco = true; lun = new Luneta(render, cena); op.poeArma(ARMAS[0], a); lun.poe(ARMAS[0], op.w); op.farda(lobby.bolsa.farda().partes); pintaArma(ARMAS[0].id); op.manejo.poe('doca'); op.baixo.toca('Arma baixa', { some: 0 });
  guardado = { p: J.p.clone(), v: J.v.clone(), yaw: J.yaw, pitch: 0, corpo: J.corpo, primeira: false, agachado: false, chao: true, noite: false }; cais.liga($('lPalco'), tocou); await levaParaDoca(); antes = performance.now(); requestAnimationFrame(quadro); trazSons(); if (!URLQ.has('semmapa')) await carregaPartida();
}
async function carregaPartida() {
  try {
    conta(ARENA, 'Preparando a partida'); lobby.erro = null; $('entrar').classList.remove('erro'); if (!mundo.J) await mundo.carrega(passo); fis ??= new Fisica(mundo.colisao, mundo.J.colisao.tipos); if (!chama) efeitos(); if (!alvos.length) poeAlvos(); for (const l of [mundo.luzSol, luzTiro]) l.layers.enable(1); somb.cam.layers.enable(1); await document.fonts?.load('800 34px "Big Shoulders Display"').catch(() => {}); planta();
    const [bp] = await Promise.all([op.perto ? null : passo('dados/bracos.glb', 'bin').then((b) => gltf.parseAsync(b, '')), mundo.texturas(abreK, passo, LISTA.texturas)]); if (bp) op.bracosDePerto(bp); await umQuadro();
    mundo.luzSol.shadow.needsUpdate = true; const e = render.toneMappingExposure; cam.position.set(2, 7.5, 25); cam.lookAt(6, 1.5, -6); await render.compileAsync(cena, cam).catch(() => {}); render.toneMappingExposure = e; mundo.hora(lobby.hora); refaz(); pronto = true; lobby.partidaPronta();
  } catch (e) { console.error(e); lobby.falhou('A internet falhou. Toque para tentar de novo.'); }
}
comeca().catch((e) => { console.error(e); lobby.falhou('Não consegui abrir: ' + e.message); });
window.doca = { T, PERTO, ocio, FARDAS, lobby, cais, abreLobby, J, EN, D, cofre, get op() { return op; }, get mundo() { return mundo; }, get fis() { return fis; }, get N() { return N; }, get pronto() { return pronto; }, get jogando() { return jogando; }, cam, render, cena, troca, ARMAS, VM, POSES, recarrega, noite, atira, folha, exibe, passo: passoJogo, vista, agacha, mira, tocou, resol, memoria, entra: entraNaPartida };
