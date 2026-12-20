// Sons do Laboratório de Slime, feitos na hora com Web Audio: o squish de cada tipo (o fofinho
// abafado, o transparente molhado, a manteiga cremosa, o crocante estalando, a geleia balançando),
// o "poc" das bolhas, o esticar, o rasgar, o "ploc" da massa engrossando, a cola caindo, o spray de
// espuma, a gotinha de ativador e a colher mexendo. Cada vez sai um pouco diferente.
import { contextoDeAudio } from '../som.js';

let ruidoBuf = null;
function ruido(c) {
  if (ruidoBuf && ruidoBuf.sampleRate === c.sampleRate) return ruidoBuf;
  const n = Math.floor(c.sampleRate * 2);
  ruidoBuf = c.createBuffer(1, n, c.sampleRate);
  const d = ruidoBuf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return ruidoBuf;
}
const vari = (v, p = 0.15) => v * (1 - p + Math.random() * p * 2);

// ruído filtrado com envelope
function chiado(c, t0, { freq = 1000, ate = null, q = 1, dur = 0.1, vol = 0.2, tipo = 'bandpass', ataque = 0.005 } = {}) {
  const src = c.createBufferSource(); src.buffer = ruido(c);
  const f = c.createBiquadFilter(); f.type = tipo; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
  if (ate) f.frequency.exponentialRampToValueAtTime(ate, t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0, Math.random() * 1.5, dur + 0.05);
}

function tom(c, t0, freq, dur, { ate = null, vol = 0.12, tipo = 'sine', ataque = 0.008, vib = 0, vibF = 18 } = {}) {
  const o = c.createOscillator(); const g = c.createGain();
  o.type = tipo; o.frequency.setValueAtTime(freq, t0);
  if (ate) o.frequency.exponentialRampToValueAtTime(ate, t0 + dur);
  if (vib) { const l = c.createOscillator(); const lg = c.createGain(); l.frequency.value = vibF; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(t0); l.stop(t0 + dur + 0.05); }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

// estalinhos (crocante)
function estalos(c, t0, n, { vol = 0.18, espalha = 0.12 } = {}) {
  for (let k = 0; k < n; k++) chiado(c, t0 + Math.random() * espalha, { freq: 1800 + Math.random() * 5000, q: 1 + Math.random() * 3, dur: 0.008 + Math.random() * 0.02, vol: vol * (0.6 + Math.random() * 0.6), ataque: 0.001 });
}

// o "squish" molhado básico: ruído grave que abre e fecha + um tom que escorrega
function squishBase(c, t, { grave = 380, vol = 0.22, dur = 0.22, molhado = 0.5 } = {}) {
  chiado(c, t, { freq: vari(grave), ate: vari(grave * 2.6), q: 0.9, dur, vol, tipo: 'lowpass', ataque: 0.02 });
  if (molhado > 0) tom(c, t + 0.01, vari(180), dur * 0.8, { ate: vari(420), vol: 0.05 * molhado, tipo: 'sine', vib: 30, vibF: 24 });
}

const SQUISH = {
  fofo(c, f) { const t = c.currentTime; chiado(c, t, { freq: vari(500), ate: vari(260), q: 0.6, dur: 0.38, vol: 0.18 * f, tipo: 'lowpass', ataque: 0.06 }); chiado(c, t + 0.05, { freq: 2600, q: 0.5, dur: 0.25, vol: 0.025 * f, ataque: 0.05 }); },
  vidro(c, f) { const t = c.currentTime; squishBase(c, t, { grave: 600, vol: 0.18 * f, dur: 0.2, molhado: 1 }); tom(c, t + 0.03, vari(700), 0.06, { ate: 1300, vol: 0.04 * f }); },
  manteiga(c, f) { const t = c.currentTime; chiado(c, t, { freq: vari(420), ate: vari(700), q: 0.7, dur: 0.32, vol: 0.2 * f, tipo: 'lowpass', ataque: 0.04 }); },
  crocante(c, f) { const t = c.currentTime; estalos(c, t, 5 + Math.floor(f * 8), { vol: 0.16 + 0.1 * f, espalha: 0.16 }); squishBase(c, t, { grave: 500, vol: 0.1 * f, dur: 0.18, molhado: 0.4 }); },
  glitter(c, f) { const t = c.currentTime; squishBase(c, t, { grave: 520, vol: 0.16 * f, molhado: 0.8 }); [2093, 2637, 3136].forEach((q, k) => tom(c, t + 0.04 + k * 0.035, vari(q, 0.05), 0.12, { vol: 0.018 })); },
  metal(c, f) { const t = c.currentTime; squishBase(c, t, { grave: 450, vol: 0.17 * f, molhado: 0.6 }); chiado(c, t, { freq: vari(3200), q: 18, dur: 0.3, vol: 0.05 * f }); },
  termo(c, f) { const t = c.currentTime; squishBase(c, t, { grave: 420, vol: 0.18 * f, molhado: 0.5 }); },
  brilha(c, f) { const t = c.currentTime; squishBase(c, t, { grave: 450, vol: 0.16 * f, molhado: 0.6 }); tom(c, t + 0.05, vari(1568), 0.25, { ate: 2093, vol: 0.02 }); },
  geleia(c, f) { const t = c.currentTime; tom(c, t, vari(160), 0.4, { ate: 110, vol: 0.16 * f, tipo: 'sine', vib: 22, vibF: 9 }); chiado(c, t, { freq: 700, ate: 1400, q: 0.8, dur: 0.15, vol: 0.08 * f, tipo: 'lowpass' }); },
  argila(c, f) { const t = c.currentTime; chiado(c, t, { freq: vari(300), q: 0.7, dur: 0.16, vol: 0.22 * f, tipo: 'lowpass', ataque: 0.01 }); },
  holo(c, f) { const t = c.currentTime; squishBase(c, t, { grave: 520, vol: 0.16 * f, molhado: 0.9 }); tom(c, t + 0.02, vari(1200), 0.18, { ate: 1800, vol: 0.02, tipo: 'triangle' }); },
};

const SONS = {
  squish(c, tipoSom = 'fofo', forca = 0.7) { (SQUISH[tipoSom] ?? SQUISH.fofo)(c, Math.max(0.3, Math.min(1.2, forca))); },
  // massa voltando/soltando (curtinho, enquanto aperta e solta)
  solta(c, tipoSom = 'fofo') {
    const t = c.currentTime;
    if (tipoSom === 'crocante') { estalos(c, t, 3, { vol: 0.1 }); return; }
    tom(c, t, vari(260), 0.09, { ate: vari(520), vol: tipoSom === 'fofo' ? 0.025 : 0.045 });
  },
  // esticando: rangidinho molhado, mais agudo quanto mais esticado
  estica(c, tensao = 0.5, tipoSom = 'fofo') {
    const t = c.currentTime;
    const f = 300 + tensao * 900;
    chiado(c, t, { freq: vari(f), ate: vari(f * 1.4), q: 2.5, dur: 0.12, vol: 0.06 + tensao * 0.05, ataque: 0.02 });
    if (tipoSom === 'crocante') estalos(c, t, 2, { vol: 0.08 });
    if (tipoSom === 'vidro' || tipoSom === 'glitter' || tipoSom === 'holo') tom(c, t, vari(220 + tensao * 200), 0.1, { ate: 500 + tensao * 400, vol: 0.025, vib: 20 });
  },
  rasga(c, tipoSom = 'fofo') {
    const t = c.currentTime;
    chiado(c, t, { freq: 1200, ate: 300, q: 1.2, dur: 0.18, vol: 0.22, ataque: 0.002 });
    tom(c, t, 520, 0.12, { ate: 140, vol: 0.12, tipo: 'triangle' });
    if (tipoSom === 'crocante') estalos(c, t, 10, { vol: 0.2, espalha: 0.1 });
  },
  junta(c) { const t = c.currentTime; tom(c, t, vari(200), 0.14, { ate: 120, vol: 0.12 }); chiado(c, t, { freq: 500, q: 0.8, dur: 0.1, vol: 0.06, tipo: 'lowpass' }); },
  poc(c) {
    const t = c.currentTime; const f = vari(900, 0.25);
    tom(c, t, f, 0.06, { ate: f * 0.4, vol: 0.16, ataque: 0.002 });
    chiado(c, t, { freq: 3000, q: 1.5, dur: 0.02, vol: 0.12, ataque: 0.001 });
  },
  bolhinha(c) { const t = c.currentTime; const f = vari(320, 0.3); tom(c, t, f, 0.08, { ate: f * 2.2, vol: 0.04 }); },
  // a massa engrossou (passou de mole para massa)
  ploc(c) { const t = c.currentTime; tom(c, t, 300, 0.16, { ate: 90, vol: 0.2 }); chiado(c, t, { freq: 800, ate: 200, q: 0.9, dur: 0.14, vol: 0.1, tipo: 'lowpass' }); },
  // despejar: glub-glub da cola, psss da espuma, plic da gotinha
  despeja(c, tipo = 'cola') {
    const t = c.currentTime;
    if (tipo === 'espuma') { chiado(c, t, { freq: 5000, q: 0.7, dur: 0.6, vol: 0.12, tipo: 'highpass', ataque: 0.03 }); return; }
    if (tipo === 'gota') { const f = vari(1100, 0.2); tom(c, t + 0.18, f, 0.09, { ate: f * 0.45, vol: 0.13 }); return; }
    if (tipo === 'po') { chiado(c, t, { freq: 6000, q: 0.5, dur: 0.35, vol: 0.06, tipo: 'highpass' }); for (let k = 0; k < 5; k++) chiado(c, t + Math.random() * 0.3, { freq: 7000, q: 4, dur: 0.01, vol: 0.04 }); return; }
    for (let k = 0; k < 3; k++) { const tt = t + 0.08 + k * vari(0.11, 0.3); tom(c, tt, vari(230), 0.1, { ate: vari(120), vol: 0.1 }); chiado(c, tt, { freq: 500, q: 0.9, dur: 0.08, vol: 0.05, tipo: 'lowpass' }); }
  },
  // colher mexendo: chuá molhado
  mexe(c, espesso = 0.5) {
    const t = c.currentTime;
    const f = 500 + (1 - espesso) * 900;
    chiado(c, t, { freq: vari(f), ate: vari(f * 0.6), q: 1.1, dur: 0.22, vol: 0.06 + espesso * 0.04, tipo: 'bandpass', ataque: 0.05 });
    if (espesso > 0.6) tom(c, t, vari(150), 0.12, { ate: 260, vol: 0.03, vib: 16 });
  },
  enfeite(c, forma = 'charm') {
    const t = c.currentTime;
    if (forma === 'glitter') { [2637, 3136, 3951, 4699].forEach((q, k) => tom(c, t + k * 0.03, vari(q, 0.04), 0.1, { vol: 0.025 })); return; }
    if (forma === 'confeito' || forma === 'perola' || forma === 'bolinha') { for (let k = 0; k < 4; k++) chiado(c, t + k * vari(0.03, 0.4), { freq: vari(3500), q: 5, dur: 0.015, vol: 0.06, ataque: 0.001 }); return; }
    tom(c, t, vari(880, 0.05), 0.08, { ate: 1320, vol: 0.07, tipo: 'triangle' });
  },
  cor(c) { const t = c.currentTime; tom(c, t, 400, 0.16, { ate: 700, vol: 0.06, vib: 30, vibF: 12 }); chiado(c, t, { freq: 900, q: 0.8, dur: 0.15, vol: 0.05, tipo: 'lowpass' }); },
  pronto(c) { [784, 988, 1175, 1568].forEach((f, k) => tom(c, c.currentTime + k * 0.08, f, 0.18, { vol: 0.09, tipo: 'triangle' })); },
  estrela(c) { [1319, 1568, 2093].forEach((f, k) => tom(c, c.currentTime + k * 0.06, f, 0.14, { vol: 0.07 })); },
};

export function somSlime(nome, ...args) {
  const c = contextoDeAudio();
  if (!c || !SONS[nome]) return;
  try { SONS[nome](c, ...args); } catch { /* sem áudio */ }
}

// vibração curtinha no celular, quando houver
export function vibrar(ms) {
  try { navigator.vibrate?.(ms); } catch { /* sem vibração */ }
}
