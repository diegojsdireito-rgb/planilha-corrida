// Sons do Squishy de Cera, feitos na hora com Web Audio: o crocante da casca rachando (cada vez
// um pouco diferente), o "blup" da cera, os pingos, o apertar macio do squishy e o vento.
import { contextoDeAudio } from '../som.js';

let ruidoBuf = null;
function ruidoBranco(c) {
  if (ruidoBuf && ruidoBuf.sampleRate === c.sampleRate) return ruidoBuf;
  const n = Math.floor(c.sampleRate * 1.5);
  ruidoBuf = c.createBuffer(1, n, c.sampleRate);
  const d = ruidoBuf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return ruidoBuf;
}

function estalo(c, t0, { freq = 3000, q = 1.5, dur = 0.02, vol = 0.3, tipo = 'bandpass' } = {}) {
  const src = c.createBufferSource();
  src.buffer = ruidoBranco(c);
  const f = c.createBiquadFilter(); f.type = tipo; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0, Math.random() * 1.2, dur + 0.02);
}

function tom(c, t0, freq, dur, { ate = null, vol = 0.12, tipo = 'sine' } = {}) {
  const o = c.createOscillator(); const g = c.createGain();
  o.type = tipo; o.frequency.setValueAtTime(freq, t0);
  if (ate) o.frequency.exponentialRampToValueAtTime(ate, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}

const SONS = {
  // rachadinha: poucos estalos agudos e secos
  racha(c, forca = 0.5) {
    const t = c.currentTime;
    const n = 2 + Math.floor(Math.random() * 3 + forca * 3);
    for (let k = 0; k < n; k++) estalo(c, t + k * (0.008 + Math.random() * 0.02), { freq: 2200 + Math.random() * 4200, q: 1 + Math.random() * 3, dur: 0.008 + Math.random() * 0.02, vol: 0.12 + forca * 0.22 });
  },
  // a lasca soltando: crocante grande, com um "toc" grave por baixo
  crocante(c, forca = 0.6) {
    const t = c.currentTime;
    const n = 6 + Math.floor(forca * 10 + Math.random() * 4);
    for (let k = 0; k < n; k++) estalo(c, t + Math.random() * (0.05 + forca * 0.09), { freq: 1400 + Math.random() * 5200, q: 0.8 + Math.random() * 2.5, dur: 0.01 + Math.random() * 0.03, vol: 0.18 + Math.random() * 0.22 });
    estalo(c, t, { freq: 420 + Math.random() * 200, q: 0.9, dur: 0.07, vol: 0.25 + forca * 0.15, tipo: 'lowpass' });
  },
  // lasca batendo na mesa
  tic(c) { estalo(c, c.currentTime, { freq: 3800 + Math.random() * 2000, q: 4, dur: 0.012, vol: 0.08 }); },
  blup(c) {
    const t = c.currentTime;
    tom(c, t, 260, 0.22, { ate: 110, vol: 0.2 });
    tom(c, t + 0.06, 520, 0.12, { ate: 300, vol: 0.06 });
    estalo(c, t, { freq: 600, q: 0.7, dur: 0.18, vol: 0.12, tipo: 'lowpass' });
  },
  shlup(c) { const t = c.currentTime; tom(c, t, 180, 0.2, { ate: 560, vol: 0.12 }); estalo(c, t + 0.05, { freq: 900, q: 0.8, dur: 0.12, vol: 0.07, tipo: 'lowpass' }); },
  plic(c) { const t = c.currentTime; const f = 900 + Math.random() * 700; tom(c, t, f, 0.09, { ate: f * 0.45, vol: 0.1 }); },
  bolha(c) { const t = c.currentTime; const f = 200 + Math.random() * 200; tom(c, t, f, 0.07, { ate: f * 2.2, vol: 0.035 }); },
  squish(c) {
    const t = c.currentTime;
    const o = c.createOscillator(); const g = c.createGain(); const lfo = c.createOscillator(); const lg = c.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(220, t + 0.25);
    lfo.frequency.value = 28; lg.gain.value = 26; lfo.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g).connect(c.destination); o.start(t); lfo.start(t); o.stop(t + 0.3); lfo.stop(t + 0.3);
  },
  vento(c) {
    const t = c.currentTime;
    const src = c.createBufferSource(); src.buffer = ruidoBranco(c);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(1600, t + 0.35);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    src.connect(f).connect(g).connect(c.destination); src.start(t, Math.random(), 0.5);
  },
  pronto(c) { [784, 988, 1319].forEach((f, k) => tom(c, c.currentTime + k * 0.08, f, 0.16, { vol: 0.1, tipo: 'triangle' })); },
  brilho(c) { [1568, 2093, 2637].forEach((f, k) => tom(c, c.currentTime + k * 0.05, f, 0.12, { vol: 0.05, tipo: 'sine' })); },
};

export function somCera(nome, ...args) {
  const c = contextoDeAudio();
  if (!c || !SONS[nome]) return;
  try { SONS[nome](c, ...args); } catch { /* sem áudio */ }
}

// vibração curtinha no celular, quando houver
export function vibrar(ms) {
  try { navigator.vibrate?.(ms); } catch { /* sem vibração */ }
}
