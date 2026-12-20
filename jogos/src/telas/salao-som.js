// Sons do Salão de Beleza, feitos na hora com Web Audio: espuma, água, tesoura, secador, pincel,
// borrifo, lixa, carimbo, o "plim" de brilho e o "uau" dos clientes. Cada vez um pouco diferente.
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

function chiado(c, t0, { freq = 2000, q = 1, dur = 0.1, vol = 0.15, tipo = 'bandpass', ate = null, ataque = 0.01 } = {}) {
  const src = c.createBufferSource();
  src.buffer = ruidoBranco(c);
  const f = c.createBiquadFilter(); f.type = tipo; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
  if (ate) f.frequency.exponentialRampToValueAtTime(ate, t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0, Math.random() * 1.2, dur + 0.05);
}

function tom(c, t0, freq, dur, { ate = null, vol = 0.1, tipo = 'sine' } = {}) {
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
  // espuma: bolhinhas estourando
  espuma(c) {
    const t = c.currentTime;
    for (let k = 0; k < 4; k++) { const f = 500 + Math.random() * 900; tom(c, t + k * 0.03 + Math.random() * 0.02, f, 0.05, { ate: f * 1.8, vol: 0.035 }); }
    chiado(c, t, { freq: 3000, q: 0.8, dur: 0.12, vol: 0.04 });
  },
  agua(c) { const t = c.currentTime; chiado(c, t, { freq: 5000, q: 0.5, dur: 0.22, vol: 0.09, tipo: 'highpass', ataque: 0.03 }); chiado(c, t, { freq: 1200, q: 0.6, dur: 0.2, vol: 0.05 }); },
  esfregar(c) { chiado(c, c.currentTime, { freq: 1800 + Math.random() * 1200, q: 2, dur: 0.09, vol: 0.05 }); },
  pincel(c) { chiado(c, c.currentTime, { freq: 4200 + Math.random() * 1500, q: 1.2, dur: 0.12, vol: 0.05, ataque: 0.03 }); },
  creme(c) { const t = c.currentTime; chiado(c, t, { freq: 700, q: 1.5, dur: 0.12, vol: 0.06, tipo: 'lowpass' }); tom(c, t, 200 + Math.random() * 60, 0.1, { ate: 320, vol: 0.03, tipo: 'triangle' }); },
  tesoura(c) {
    const t = c.currentTime;
    chiado(c, t, { freq: 6000, q: 6, dur: 0.03, vol: 0.2 });
    chiado(c, t + 0.07, { freq: 7000, q: 8, dur: 0.025, vol: 0.18 });
    tom(c, t + 0.07, 2400, 0.04, { vol: 0.04, tipo: 'square' });
  },
  secador(c) { chiado(c, c.currentTime, { freq: 900, q: 0.7, dur: 0.25, vol: 0.12, ate: 1400, ataque: 0.05 }); },
  vapor(c) { chiado(c, c.currentTime, { freq: 3500, q: 0.6, dur: 0.4, vol: 0.06, tipo: 'highpass', ataque: 0.1 }); },
  borrifo(c) { const t = c.currentTime; chiado(c, t, { freq: 6500, q: 0.7, dur: 0.16, vol: 0.14, tipo: 'highpass' }); },
  lixa(c) { chiado(c, c.currentTime, { freq: 2600 + Math.random() * 800, q: 3, dur: 0.07, vol: 0.09 }); },
  carimbo(c) { const t = c.currentTime; tom(c, t, 300, 0.08, { ate: 140, vol: 0.12 }); chiado(c, t, { freq: 900, q: 1, dur: 0.05, vol: 0.06 }); },
  ploc(c) { const t = c.currentTime; tom(c, t, 900, 0.08, { ate: 1600, vol: 0.08 }); tom(c, t + 0.05, 2200, 0.08, { vol: 0.04 }); },
  chapinha(c) { const t = c.currentTime; chiado(c, t, { freq: 5000, q: 1, dur: 0.3, vol: 0.06, tipo: 'highpass' }); tom(c, t, 600, 0.2, { ate: 900, vol: 0.03, tipo: 'triangle' }); },
  boing(c) { const t = c.currentTime; tom(c, t, 300, 0.3, { ate: 900, vol: 0.08, tipo: 'triangle' }); tom(c, t + 0.12, 500, 0.2, { ate: 1200, vol: 0.05, tipo: 'sine' }); },
  toalha(c) { chiado(c, c.currentTime, { freq: 600, q: 0.6, dur: 0.25, vol: 0.08, tipo: 'lowpass', ataque: 0.06 }); },
  tic(c) { tom(c, c.currentTime, 1800, 0.03, { vol: 0.05, tipo: 'square' }); },
  plim(c) { [1568, 2093, 2637].forEach((f, k) => tom(c, c.currentTime + k * 0.05, f, 0.16, { vol: 0.06 })); },
  etapa(c) { [784, 988, 1319].forEach((f, k) => tom(c, c.currentTime + k * 0.07, f, 0.16, { vol: 0.08, tipo: 'triangle' })); },
  uau(c) {
    const t = c.currentTime;
    tom(c, t, 440, 0.35, { ate: 880, vol: 0.08, tipo: 'triangle' });
    [1046, 1319, 1568, 2093].forEach((f, k) => tom(c, t + 0.2 + k * 0.07, f, 0.2, { vol: 0.06 }));
  },
  hmm(c) { tom(c, c.currentTime, 330, 0.3, { ate: 250, vol: 0.07, tipo: 'triangle' }); },
  sino(c) { const t = c.currentTime; tom(c, t, 1319, 0.5, { vol: 0.08 }); tom(c, t, 2637, 0.4, { vol: 0.03 }); },
};

export function somSalao(nome, ...args) {
  const c = contextoDeAudio();
  if (!c || !SONS[nome]) return;
  try { SONS[nome](c, ...args); } catch { /* sem áudio */ }
}

// vibração curtinha no celular, quando houver
export function vibrar(ms) {
  try { navigator.vibrate?.(ms); } catch { /* sem vibração */ }
}
