// Sons feitos na hora, sem arquivo: estampido, cápsula, passo, carregador.
let C, saida, ruido;
export function ligaSom() { if (C) return C.resume?.(); try { C = new (window.AudioContext || window.webkitAudioContext)(); saida = C.createDynamicsCompressor(); const g = C.createGain(); g.gain.value = 0.7; saida.connect(g).connect(C.destination); ruido = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; for (const n of [...crus.keys()]) abre(n); } catch { C = null; } }
export let volume = { v: 1 };
function sopro(freq, q, ganho, dur, tipo = 'lowpass', atraso = 0, ate = freq) { if (!C || !volume.v) return; const t = C.currentTime + atraso, s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = ruido; s.loop = true; f.type = tipo; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, ate), t + dur); f.Q.value = q; g.gain.setValueAtTime(ganho * volume.v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); s.connect(f).connect(g).connect(saida); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
function tom(f0, f1, ganho, dur, tipo = 'sine', atraso = 0) { if (!C || !volume.v) return; const t = C.currentTime + atraso, o = C.createOscillator(), g = C.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(ganho * volume.v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(g).connect(saida); o.start(t); o.stop(t + dur + 0.02); }
/** nota que entra e sai devagar, para o apito do navio */
function apito(f, ganho, dur, atraso = 0) { if (!C || !volume.v) return; const t = C.currentTime + atraso, o = C.createOscillator(), q = C.createBiquadFilter(), g = C.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.18); q.type = 'lowpass'; q.frequency.value = f * 5; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(ganho * volume.v, t + 0.14); g.gain.setValueAtTime(ganho * volume.v, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(q).connect(g).connect(saida); o.start(t); o.stop(t + dur + 0.05); }
/** gravações: chegam com a arma e ficam abertas; o que ainda não abriu simplesmente não toca */
const crus = new Map(), abertas = new Map();
function abre(n) { const b = crus.get(n); if (!C || !b) return; crus.delete(n); C.decodeAudioData(b).then((d) => abertas.set(n, d)).catch(() => {}); }
export function grava(n, b) { crus.set(n, b); abre(n); }
function toca(n, ganho = 1, vel = 1, atraso = 0) { const d = abertas.get(n); if (!C || !volume.v || !d) return false; const s = C.createBufferSource(), g = C.createGain(); s.buffer = d; s.playbackRate.value = vel; g.gain.value = ganho * volume.v; s.connect(g).connect(saida); s.start(C.currentTime + atraso); return true; }
let vezCristal = 0;
export const som = {
  /** AK Dragão de Cristal: quatro gravações que se revezam, com o tom um pouco diferente a cada tiro */
  cristal(dentro = false) { if (!toca('cristal_tiro' + (1 + (vezCristal = (vezCristal + 1 + Math.floor(Math.random() * 2)) % 4)), 0.95, 0.98 + Math.random() * 0.04)) this.tiro(0.82, dentro); else if (dentro) sopro(1200, 0.4, 0.22, 0.5, 'lowpass', 0.05, 260); },
  quebra() { toca('cristal_quebra', 0.8, 0.96 + Math.random() * 0.08); },
  forma(a = 0) { toca('cristal_forma', 0.7, 1, a); },
  /** apito grave do navio, com o eco no dique */
  buzina() { for (const [f, g, a, d] of [[74, 0.34, 0, 2.1], [111, 0.2, 0.02, 2.0], [148.5, 0.12, 0.03, 1.9], [74, 0.07, 0.55, 2.3], [111, 0.05, 0.6, 2.2]]) apito(f, g, d, a); sopro(420, 0.7, 0.05, 1.8, 'bandpass'); },
  agua() { sopro(900, 1.2, 0.14, 0.16, 'bandpass', 0, 2600); tom(620, 1500, 0.05, 0.09, 'sine', 0.03); tom(480, 980, 0.035, 0.1, 'sine', 0.11); },
  caixa() { tom(1760, 1740, 0.12, 0.12, 'triangle'); tom(2640, 2600, 0.1, 0.3, 'triangle', 0.07); sopro(5200, 2, 0.08, 0.05, 'highpass', 0.02); },
  /** a comporta: motor, trilho e a batida do aço no fim */
  comporta() { sopro(180, 0.8, 0.5, 0.42, 'lowpass', 0, 90); tom(58, 46, 0.3, 0.4, 'sawtooth'); sopro(1300, 3, 0.12, 0.36, 'bandpass'); tom(96, 40, 0.8, 0.5, 'sine', 0.4); sopro(700, 0.7, 0.5, 0.16, 'lowpass', 0.4, 120); },
  tiro(k = 1, dentro = false) { sopro(5200 * k, 0.6, 1.1, 0.09, 'lowpass', 0, 900 * k); sopro(900 * k, 0.8, 0.9, 0.22, 'lowpass', 0, 160); tom(170 * k, 42, 0.9, 0.13); sopro(1500 * k, 0.4, dentro ? 0.3 : 0.14, dentro ? 0.55 : 0.95, 'lowpass', 0.05, 260); },
  seco() { sopro(3800, 3, 0.18, 0.03, 'bandpass'); },
  clique(f = 2600, g = 0.22, a = 0) { sopro(f, 4, g, 0.045, 'bandpass', a); tom(f * 0.32, f * 0.2, g * 0.3, 0.03, 'square', a); },
  capsula(a = 0.35) { for (let i = 0; i < 3; i++) tom(4300 + Math.random() * 1600, 3900, 0.035 / (i + 1), 0.07, 'triangle', a + i * 0.09); },
  passo(tipo, forte) { const [f, q, g] = { metal: [900, 5, 0.2], madeira: [340, 2, 0.22], grade: [1300, 6, 0.16], saco: [500, 1, 0.12] }[tipo] ?? [620, 0.8, 0.15]; sopro(f * (0.9 + Math.random() * 0.2), q, g * forte, 0.09, 'bandpass'); if (tipo === 'metal' || tipo === 'grade') tom(210, 150, 0.05 * forte, 0.16, 'triangle'); },
  bate(tipo, d) { const g = Math.min(0.3, 1.6 / (d + 3)); if (tipo === 'metal' || tipo === 'grade' || tipo === 'alvo') { tom(1500 + Math.random() * 900, 900, g * 0.6, tipo === 'alvo' ? 0.5 : 0.18, 'triangle', d / 340); } sopro(tipo === 'madeira' ? 700 : 2400, 1.4, g, 0.08, 'bandpass', d / 340); },
};
