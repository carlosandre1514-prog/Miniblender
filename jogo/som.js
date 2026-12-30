// Sons do jogo. Tiros, mãos na arma, cápsulas, passos e batidas são gravações calculadas pelo motor de som da ferramenta
// (ferramentas/sons.ts → dados/sons/pacote.bin); a música e o porto vêm de ferramentas/musica.py. O que falta é feito na hora.
let C, saida, trilha, ruido;
export const volume = { v: 1, m: 0.6 };
const agora = () => C.currentTime;
export function ligaSom() {
  if (C) return C.state === 'running' ? undefined : C.resume?.();
  try {
    C = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    // segura só os picos: o tiro continua tendo pancada
    saida = new DynamicsCompressorNode(C, { threshold: -9, knee: 5, ratio: 9, attack: 0.0015, release: 0.13 });
    const g = new GainNode(C, { gain: 0.85 });
    saida.connect(g).connect(C.destination);
    trilha = new GainNode(C, { gain: 1 });
    trilha.connect(C.destination);
    ruido = C.createBuffer(1, C.sampleRate * 2, C.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (const n of [...crus.keys()]) abre(n);
    fundo.acerta();
  } catch {
    C = null;
  }
}
function sopro(freq, q, ganho, dur, tipo = 'lowpass', atraso = 0, ate = freq) {
  if (!C || !volume.v) return;
  const t = agora() + atraso,
    s = C.createBufferSource(),
    f = C.createBiquadFilter(),
    g = C.createGain();
  s.buffer = ruido;
  s.loop = true;
  f.type = tipo;
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, ate), t + dur);
  f.Q.value = q;
  g.gain.setValueAtTime(ganho * volume.v, t);
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  s.connect(f).connect(g).connect(saida);
  s.start(t, Math.random());
  s.stop(t + dur + 0.02);
}
function tom(f0, f1, ganho, dur, tipo = 'sine', atraso = 0) {
  if (!C || !volume.v) return;
  const t = agora() + atraso,
    o = C.createOscillator(),
    g = C.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(ganho * volume.v, t);
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  o.connect(g).connect(saida);
  o.start(t);
  o.stop(t + dur + 0.02);
}
/** nota que entra e sai devagar, para o apito do navio */
function apito(f, ganho, dur, atraso = 0) {
  if (!C || !volume.v) return;
  const t = agora() + atraso,
    o = C.createOscillator(),
    q = C.createBiquadFilter(),
    g = C.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(f * 0.97, t);
  o.frequency.linearRampToValueAtTime(f, t + 0.18);
  q.type = 'lowpass';
  q.frequency.value = f * 5;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(ganho * volume.v, t + 0.14);
  g.gain.setValueAtTime(ganho * volume.v, t + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  o.connect(q).connect(g).connect(saida);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/* ---------- gravações: o que ainda não chegou simplesmente não toca ---------- */
const crus = new Map(),
  abertas = new Map();
function abre(n) {
  const b = crus.get(n);
  if (!C || !b) return;
  crus.delete(n);
  C.decodeAudioData(b)
    .then((d) => abertas.set(n, d))
    .catch(() => {});
}
export function grava(n, b) {
  crus.set(n, b);
  abre(n);
}
/** pacote.bin: tamanho do índice, o índice {nome: [começo, bytes]} e um WAV de 16 bits por som. Cada um é aberto na primeira vez que toca */
let pacote = null;
export function gravaPacote(b) {
  const n = new DataView(b).getUint32(0, true);
  pacote = { b, em: 4 + n, J: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) };
}
function pega(n) {
  let d = abertas.get(n);
  if (d || !C || !pacote?.J[n]) return d;
  const [o, tam] = pacote.J[n],
    v = new DataView(pacote.b, pacote.em + o, tam),
    q = (tam - 44) >> 1;
  d = C.createBuffer(1, q, v.getUint32(24, true));
  const x = d.getChannelData(0);
  for (let i = 0; i < q; i++) x[i] = v.getInt16(44 + i * 2, true) / 32768;
  abertas.set(n, d);
  return d;
}
/** deixa abertos os sons de uma arma antes do primeiro tiro */
export function aquece(id) {
  if (!C || !pacote) return;
  for (const n in pacote.J) if (n.startsWith(`tiro_${id}_`)) pega(n);
}
/** toca uma gravação; devolve o volume dela, para quem quiser apagar o resto depois */
function toca(n, ganho = 1, vel = 1, atraso = 0, corta = 0) {
  if (!C || !volume.v) return null;
  const d = pega(n);
  if (!d) return null;
  const s = C.createBufferSource(),
    g = C.createGain(),
    t = agora() + atraso;
  s.buffer = d;
  s.playbackRate.value = vel;
  g.gain.value = ganho * volume.v;
  if (corta) s.connect(new BiquadFilterNode(C, { type: 'lowpass', frequency: corta })).connect(g);
  else s.connect(g);
  g.connect(saida);
  s.start(t);
  return { g, s, t };
}
const sorte = (n) => 1 + Math.floor(Math.random() * n),
  perto = (a = 0.04) => 1 - a + Math.random() * a * 2;
/** em rajada, só as últimas caudas continuam soando: não embola e não pesa */
const caudas = [];
function comCauda(v) {
  if (!v) return false;
  caudas.push(v);
  while (caudas.length > 5) {
    const c = caudas.shift(),
      t = agora();
    c.g.gain.setTargetAtTime(0.0001, t, 0.03);
    try {
      c.s.stop(t + 0.2);
    } catch {}
  }
  return true;
}

/* ---------- música da tela inicial e o porto ao fundo ---------- */
/** segundos de uma volta (ferramentas/musica.py); a cauda do eco, depois disso, é somada no começo e a emenda some */
const VOLTA = { tema: 41.7391, porto: 24 };
async function dobra(nome, b) {
  const d = await new OfflineAudioContext(1, 1, 32000).decodeAudioData(b.slice(0)),
    x = d.getChannelData(0),
    n = Math.round(VOLTA[nome] * d.sampleRate),
    o = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: d.sampleRate }),
    y = o.getChannelData(0);
  for (let i = 0; i < x.length; i++) y[i % n] += x[i];
  return o;
}
export const fundo = {
  bytes: {},
  no: {},
  quer: { tema: 0, porto: 0 },
  dentro: false,
  guarda(nome, b) {
    this.bytes[nome] = b;
    this.acerta();
  },
  /** onde a pessoa está: na tela inicial toca o tema; na partida, só o porto */
  lugar(onde) {
    this.quer = onde === 'doca' ? { tema: 1, porto: 0.3 } : { tema: 0, porto: 0.5 };
    this.acerta();
  },
  abafa(dentro) {
    if (dentro === this.dentro) return;
    this.dentro = dentro;
    const p = this.no.porto;
    if (p?.f) p.f.frequency.setTargetAtTime(dentro ? 420 : 9000, agora(), 0.25);
  },
  alto(nome) {
    return this.quer[nome] * (nome === 'tema' ? volume.m * 0.75 : volume.v * 0.55);
  },
  acerta() {
    if (!C) return;
    for (const nome in this.quer) {
      const v = document.hidden ? 0 : this.alto(nome),
        p = this.no[nome];
      if (p?.g) {
        p.g.gain.cancelScheduledValues(agora());
        p.g.gain.setTargetAtTime(v, agora(), v ? 0.5 : 0.35);
        clearTimeout(p.fim);
        // calada de vez, a música sai da memória
        if (!v) p.fim = setTimeout(() => this.larga(nome), 2500);
      } else if (v && !p && this.bytes[nome]) this.comeca(nome);
    }
  },
  async comeca(nome) {
    this.no[nome] = {};
    try {
      const b = await dobra(nome, this.bytes[nome]),
        s = new AudioBufferSourceNode(C, { buffer: b, loop: true }),
        g = new GainNode(C, { gain: 0 }),
        f = new BiquadFilterNode(C, { type: 'lowpass', frequency: 15000 });
      s.connect(f).connect(g).connect(trilha);
      s.start();
      this.no[nome] = { s, g, f };
      this.acerta();
    } catch {
      delete this.no[nome];
      delete this.bytes[nome];
    }
  },
  larga(nome) {
    const p = this.no[nome];
    if (!p?.s) return;
    p.s.stop();
    p.g.disconnect();
    delete this.no[nome];
  },
};
/** saiu do jogo: a música some e o som inteiro dorme, para não gastar bateria nem tocar por cima de outro aplicativo */
let dorme;
document.addEventListener('visibilitychange', () => {
  fundo.acerta();
  clearTimeout(dorme);
  if (document.hidden) dorme = setTimeout(() => document.hidden && C?.suspend?.(), 900);
  else if (C && C.state !== 'running') C.resume?.()?.catch?.(() => {});
});

/* ---------- o que cada coisa soa ---------- */
const FAMILIA = {
  m4a1mk2: 'ar',
  m4a1dragao: 'ar',
  m4a1esmeralda: 'ar',
  scarl: 'ar',
  parafal: 'ar',
  ak47dragao: 'ak',
  akcristal: 'ak',
  akm: 'ak',
  mp5a3: 'submetralhadora',
  ump45: 'submetralhadora',
  glock17: 'pistola',
  rem870: 'escopeta',
  puma: 'escopeta',
  awm: 'ferrolho',
};
/** [altura, volume] de quem é mais pesado ou mais leve que o som da família */
const PORTE = { parafal: [0.9, 1.1], mp5a3: [1.08, 1], ump45: [0.94, 1], puma: [1.12, 0.9], m4a1mk2: [1.04, 1], m4a1dragao: [1.04, 1], m4a1esmeralda: [1.04, 1] },
  PISO = { concreto: 'chao', metal: 'grade', grade: 'grade', madeira: 'madeira', saco: 'saco', vidro: 'chao', borracha: 'saco' },
  BATE = {
    concreto: 'bala_concreto',
    metal: 'bala_metal',
    grade: 'bala_metal',
    madeira: 'bala_madeira',
    saco: 'bala_terra',
    vidro: 'bala_concreto',
    borracha: 'bala_terra',
  };
let vezCristal = 0,
  vezPasso = 0;
export const som = {
  /** o disparo da arma, com duas gravações ao ar livre e uma no galpão */
  tiro(arma, dentro = false) {
    if (arma.cristal) {
      vezCristal = (vezCristal + sorte(2)) % 4;
      if (comCauda(toca('cristal_tiro' + (1 + vezCristal), 0.95, perto(0.02)))) return;
    }
    const id = arma.cristal ? 'akm' : arma.id;
    if (comCauda(toca(dentro ? `tiro_${id}_dentro` : `tiro_${id}_fora${sorte(2)}`, 0.95, perto(0.025)))) return;
    const k = arma.som ?? 1;
    sopro(5200 * k, 0.6, 1.1, 0.09, 'lowpass', 0, 900 * k);
    sopro(900 * k, 0.8, 0.9, 0.22, 'lowpass', 0, 160);
    tom(170 * k, 42, 0.9, 0.13);
  },
  /** as mãos na arma: sai, encaixa, abre, fecha, cartucho, bomba_tras, bomba_frente, bate, pano */
  mao(arma, oque, ganho = 0.5, atraso = 0) {
    const f = FAMILIA[arma.id] ?? 'ar',
      [alt, vol] = PORTE[arma.id] ?? [1, 1];
    if (oque === 'pano') return sopro(420, 0.8, 0.09, 0.16, 'bandpass', atraso, 260);
    if (oque === 'bate') return toca('escopeta_cartucho1', ganho * 0.8, 0.72, atraso);
    if (oque === 'cartucho') return toca('escopeta_cartucho' + sorte(2), ganho, perto() * alt, atraso);
    const nome = f === 'escopeta' ? { abre: 'escopeta_bomba_tras', fecha: 'escopeta_bomba_frente' }[oque] : `${f}_${oque}`;
    if (!toca(nome, ganho * vol, perto(0.02) * alt, atraso)) this.clique(1500, 0.2, atraso);
  },
  quebra() {
    toca('cristal_quebra', 0.8, perto());
  },
  forma(a = 0) {
    toca('cristal_forma', 0.7, 1, a);
  },
  /** apito grave do navio, com o eco no dique */
  buzina() {
    for (const [f, g, a, d] of [
      [74, 0.34, 0, 2.1],
      [111, 0.2, 0.02, 2.0],
      [148.5, 0.12, 0.03, 1.9],
      [74, 0.07, 0.55, 2.3],
      [111, 0.05, 0.6, 2.2],
    ])
      apito(f, g, d, a);
    sopro(420, 0.7, 0.05, 1.8, 'bandpass');
  },
  agua() {
    sopro(900, 1.2, 0.14, 0.16, 'bandpass', 0, 2600);
    tom(620, 1500, 0.05, 0.09, 'sine', 0.03);
    tom(480, 980, 0.035, 0.1, 'sine', 0.11);
  },
  caixa() {
    if (toca('tela_confirmar', 0.5)) return;
    tom(1760, 1740, 0.12, 0.12, 'triangle');
    tom(2640, 2600, 0.1, 0.3, 'triangle', 0.07);
  },
  nega() {
    toca('tela_negar', 0.4);
  },
  /** toque num botão da tela inicial */
  botao() {
    if (!toca('tela_clique', 0.35)) this.clique(1500, 0.2);
  },
  /** a bala pegou: um estalo curto; na cabeça, mais agudo */
  acerto(cabeca) {
    toca('tela_acerto', cabeca ? 0.75 : 0.55, cabeca ? 1.28 : 1);
  },
  /** a comporta: motor, trilho e a batida do aço no fim */
  comporta() {
    sopro(180, 0.8, 0.5, 0.42, 'lowpass', 0, 90);
    tom(58, 46, 0.3, 0.4, 'sawtooth');
    sopro(1300, 3, 0.12, 0.36, 'bandpass');
    tom(96, 40, 0.8, 0.5, 'sine', 0.4);
    sopro(700, 0.7, 0.5, 0.16, 'lowpass', 0.4, 120);
  },
  seco() {
    if (!toca('seco', 0.5)) sopro(3800, 3, 0.18, 0.03, 'bandpass');
  },
  clique(f = 2600, g = 0.22, a = 0) {
    sopro(f, 4, g, 0.045, 'bandpass', a);
    tom(f * 0.32, f * 0.2, g * 0.3, 0.03, 'square', a);
  },
  capsula(a = 0.35, cartucho = false) {
    toca(cartucho ? 'cartucho' + sorte(2) : 'capsula' + sorte(3), 0.13, perto(0.08), a);
  },
  passo(tipo, forte) {
    vezPasso = (vezPasso + sorte(4)) % 5;
    toca(`passo_${PISO[tipo] ?? 'chao'}${1 + vezPasso}`, 0.34 * forte, perto(0.06) * (tipo === 'metal' ? 0.86 : 1));
  },
  queda(tipo, forte) {
    if (forte > 0.9) toca('queda', Math.min(0.8, 0.4 * forte), perto(0.05));
    else this.passo(tipo, forte * 1.4);
  },
  bate(tipo, d) {
    const g = Math.min(0.7, 5 / (d + 5)),
      a = d / 340,
      corta = d > 14 ? 9000 / (1 + d / 18) : 0;
    if (tipo === 'alvo') return toca('alvo' + sorte(2), g * 1.1, perto(0.05), a, corta);
    toca((BATE[tipo] ?? 'bala_concreto') + sorte(3), g * 0.75, perto(0.08), a, corta);
    if (d > 5 && /concreto|metal|grade/.test(tipo) && Math.random() < 0.14) toca('ricochete' + sorte(2), g * 0.35, perto(0.12), a + 0.02);
  },
};
