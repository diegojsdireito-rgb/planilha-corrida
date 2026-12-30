// Sons gerados na hora com Web Audio: nenhum arquivo de áudio para baixar.
import { prefs } from './dados.js';

let ctx = null;
let liberado = false;
let audioMudo = null;
let presoDesde = 0; let jaTocou = false; let relogio = { t: -1, em: 0 };

function contexto() {
  if (!prefs.som) return null;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    // no iPhone o áudio fica "suspended" ou "interrupted" (depois de ligação ou de sair do app)
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch { return null; }
  return ctx;
}

// Um <audio> tocando silêncio põe a página no modo "mídia": no iPhone antigo, é o que faz
// o som tocar mesmo com a chave lateral no silencioso.
function silencioEmLaco() {
  if (audioMudo) return audioMudo;
  const taxa = 8000; const n = taxa / 2;
  const buf = new ArrayBuffer(44 + n);
  const v = new DataView(buf);
  const txt = (o, t) => [...t].forEach((ch, k) => v.setUint8(o + k, ch.charCodeAt(0)));
  txt(0, 'RIFF'); v.setUint32(4, 36 + n, true); txt(8, 'WAVE'); txt(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, taxa, true);
  v.setUint32(28, taxa, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); txt(36, 'data'); v.setUint32(40, n, true);
  for (let k = 0; k < n; k++) v.setUint8(44 + k, 128);
  audioMudo = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
  audioMudo.loop = true;
  audioMudo.setAttribute('playsinline', '');
  return audioMudo;
}

// Chamado a cada toque: o iPhone só libera o áudio dentro de um gesto da pessoa.
export function destravar() {
  if (!prefs.som) return;
  // às vezes, depois de uma ligação ou da voz do aparelho, o áudio do iPhone não volta mais: com a
  // pessoa tocando na tela e nada de som por 2 segundos, começa um contexto novo
  if (ctx && ctx.state === 'running') presoDesde = 0;
  else if (ctx && jaTocou) { const a = performance.now(); presoDesde ||= a; if (a - presoDesde > 2000) { try { ctx.close().catch(() => {}); } catch { /* já fechado */ } ctx = null; liberado = jaTocou = false; presoDesde = 0; } }
  // Safari 16.4 em diante: som do jogo como mídia, que toca mesmo no modo silencioso
  try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch { /* sem suporte */ }
  const c = contexto();
  if (!c) return;
  if (liberado && c.state === 'running') return;
  try {
    // tocar um silêncio curtinho dentro do gesto é o que destrava o áudio no iPhone
    const b = c.createBuffer(1, 1, 22050);
    const src = c.createBufferSource();
    src.buffer = b;
    src.connect(c.destination);
    src.start(0);
  } catch { /* nada */ }
  if (!navigator.audioSession) silencioEmLaco().play().catch(() => {});
  liberado = c.state === 'running'; jaTocou ||= liberado;
}

// Para os jogos que montam o próprio som contínuo (o motor do Céu Aberto): o contexto já destravado.
// Chamado várias vezes por segundo enquanto o som contínuo toca: se o áudio parou, manda voltar.
export function contextoDeAudio() {
  const c = contexto(); if (!c) return null; const a = performance.now();
  if (c.currentTime !== relogio.t) relogio = { t: c.currentTime, em: a };
  else if (c.state === 'running' && a - relogio.em > 1500) { relogio.em = a; c.suspend?.().then(() => c.resume()).catch(() => {}); } // diz que toca, mas o relógio parou
  return c;
}

// Para conferir em testes e no aparelho.
export const estadoDoAudio = () => ({ ligado: prefs.som, contexto: ctx?.state ?? 'nenhum', sessao: navigator.audioSession?.type ?? 'sem suporte' });

function tom(c, freq, inicio, dur, { tipo = 'sine', vol = 0.18, ate = null } = {}) {
  const o = c.createOscillator();
  const g = c.createGain();
  const t0 = c.currentTime + inicio;
  o.type = tipo;
  o.frequency.setValueAtTime(freq, t0);
  if (ate) o.frequency.exponentialRampToValueAtTime(ate, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function ruido(c, inicio, dur, { vol = 0.25, freq = 2500 } = {}) {
  const n = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start(c.currentTime + inicio);
}

// Ruído com filtro passa-baixa que desliza (motor de avião, vento) e volume que cresce e some.
function rumor(c, inicio, dur, { de = 300, ate = 1200, vol = 0.3, subida = 0.3 } = {}) {
  const n = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  const t0 = c.currentTime + inicio;
  f.frequency.setValueAtTime(de, t0);
  f.frequency.exponentialRampToValueAtTime(ate, t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + dur * subida);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

// Tom que passa por várias frequências (sirene, risada, pio de coruja).
function curva(c, pontos, inicio, { tipo = 'sine', vol = 0.12 } = {}) {
  const o = c.createOscillator();
  const g = c.createGain();
  const t0 = c.currentTime + inicio;
  const fim = pontos[pontos.length - 1][0];
  o.type = tipo;
  o.frequency.setValueAtTime(pontos[0][1], t0);
  for (const [t, f] of pontos.slice(1)) o.frequency.linearRampToValueAtTime(f, t0 + t);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.03);
  g.gain.setValueAtTime(vol, t0 + Math.max(0.04, fim - 0.08));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + fim);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + fim + 0.02);
}

const SONS = {
  clique: (c) => tom(c, 660, 0, 0.05, { tipo: 'triangle', vol: 0.08 }),
  mover: (c) => { tom(c, 420, 0, 0.09, { tipo: 'sine', vol: 0.2, ate: 300 }); ruido(c, 0, 0.03, { vol: 0.15, freq: 1800 }); },
  robo: (c) => { tom(c, 340, 0, 0.09, { tipo: 'sine', vol: 0.18, ate: 240 }); ruido(c, 0, 0.03, { vol: 0.12, freq: 1400 }); },
  captura: (c) => { ruido(c, 0, 0.08, { vol: 0.35, freq: 900 }); tom(c, 260, 0, 0.16, { tipo: 'square', vol: 0.06, ate: 130 }); },
  dado: (c) => { for (let k = 0; k < 5; k++) ruido(c, k * 0.055, 0.035, { vol: 0.3, freq: 3000 + k * 300 }); },
  passo: (c) => tom(c, 900, 0, 0.035, { tipo: 'triangle', vol: 0.05 }),
  carta: (c) => ruido(c, 0, 0.07, { vol: 0.3, freq: 4200 }),
  vupt: (c) => { ruido(c, 0, 0.17, { vol: 0.22, freq: 1500 }); tom(c, 300, 0, 0.17, { tipo: 'sine', vol: 0.13, ate: 820 }); }, // a cambalhota da corrida
  xeque: (c) => { tom(c, 880, 0, 0.09, { tipo: 'square', vol: 0.06 }); tom(c, 880, 0.12, 0.09, { tipo: 'square', vol: 0.06 }); },
  moeda: (c) => { tom(c, 1318, 0, 0.06, { tipo: 'square', vol: 0.05 }); tom(c, 1760, 0.05, 0.12, { tipo: 'square', vol: 0.05 }); },
  superpulo: (c) => tom(c, 300, 0, 0.3, { tipo: 'triangle', vol: 0.16, ate: 1200 }),
  voo: (c) => { ruido(c, 0, 0.5, { vol: 0.25, freq: 600 }); tom(c, 200, 0, 0.5, { tipo: 'sawtooth', vol: 0.05, ate: 500 }); },
  turbo: (c) => { tom(c, 220, 0, 0.45, { tipo: 'sawtooth', vol: 0.07, ate: 880 }); tom(c, 660, 0.3, 0.3, { tipo: 'triangle', vol: 0.12 }); },
  skate: (c) => { ruido(c, 0, 0.2, { vol: 0.2, freq: 1200 }); tom(c, 520, 0, 0.15, { tipo: 'triangle', vol: 0.12, ate: 780 }); },
  quebra: (c) => ruido(c, 0, 0.18, { vol: 0.4, freq: 500 }),
  // patinete: a campainha do guidão (trim-trim) e o rodopio da manobra (vento subindo e plim)
  patinete: (c) => { for (const ini of [0, 0.13]) { tom(c, 2350, ini, 0.12, { tipo: 'sine', vol: 0.12 }); tom(c, 3130, ini, 0.1, { tipo: 'sine', vol: 0.05 }); } ruido(c, 0.26, 0.18, { vol: 0.15, freq: 1500 }); },
  manobra: (c) => { ruido(c, 0, 0.3, { vol: 0.22, freq: 2200 }); [988, 1319, 1760].forEach((f, k) => tom(c, f, 0.12 + k * 0.06, 0.13, { tipo: 'triangle', vol: 0.12 })); },
  decolar: (c) => { ruido(c, 0, 0.6, { vol: 0.35, freq: 900 }); tom(c, 120, 0, 0.6, { tipo: 'sawtooth', vol: 0.08, ate: 420 }); tom(c, 660, 0.15, 0.25, { tipo: 'triangle', vol: 0.1, ate: 990 }); },
  // capa: fanfarra de super-heroína subindo
  heroi: (c) => {
    [392, 523, 659, 784].forEach((f, k) => tom(c, f, k * 0.09, 0.22, { tipo: 'square', vol: 0.06 }));
    tom(c, 1046, 0.36, 0.5, { tipo: 'triangle', vol: 0.14 });
    ruido(c, 0, 0.5, { vol: 0.18, freq: 1500 });
  },
  'pouso-heroi': (c) => { tom(c, 784, 0, 0.12, { tipo: 'triangle', vol: 0.12 }); tom(c, 523, 0.1, 0.25, { tipo: 'triangle', vol: 0.12 }); },
  // nave: o feixe de teletransporte, um "uííu" de ficção científica
  teletransporte: (c) => {
    tom(c, 300, 0, 0.7, { tipo: 'sine', vol: 0.16, ate: 1800 });
    tom(c, 1800, 0.05, 0.6, { tipo: 'sine', vol: 0.06, ate: 300 });
    for (let k = 0; k < 8; k++) tom(c, 1400 + k * 180, k * 0.06, 0.06, { tipo: 'triangle', vol: 0.05 });
  },
  'pouso-jato': (c) => { ruido(c, 0, 0.25, { vol: 0.3, freq: 300 }); tom(c, 180, 0, 0.2, { tipo: 'sine', vol: 0.2, ate: 90 }); },
  dobro: (c) => [523, 784, 1046, 1568].forEach((f, k) => tom(c, f, k * 0.06, 0.16, { tipo: 'square', vol: 0.05 })),
  bau: (c) => { for (let k = 0; k < 9; k++) tom(c, 1200 + (k % 4) * 260, k * 0.045, 0.08, { tipo: 'square', vol: 0.04 }); ruido(c, 0, 0.12, { vol: 0.2, freq: 3000 }); },
  item: (c) => { tom(c, 880, 0, 0.08, { tipo: 'triangle', vol: 0.14 }); tom(c, 1320, 0.07, 0.14, { tipo: 'triangle', vol: 0.14 }); },
  'poder-fim': (c) => tom(c, 700, 0, 0.18, { tipo: 'triangle', vol: 0.08, ate: 350 }),
  apito: (c) => { for (const [ini, dur] of [[0, 0.18], [0.24, 0.42]]) { tom(c, 2900, ini, dur, { tipo: 'sine', vol: 0.12 }); tom(c, 3050, ini, dur, { tipo: 'sine', vol: 0.06 }); } },
  rugido: (c) => { ruido(c, 0, 0.9, { vol: 0.4, freq: 260 }); tom(c, 160, 0, 0.9, { tipo: 'sawtooth', vol: 0.12, ate: 75 }); tom(c, 110, 0.05, 0.8, { tipo: 'square', vol: 0.05, ate: 60 }); },
  urso: (c) => { ruido(c, 0, 0.6, { vol: 0.35, freq: 200 }); tom(c, 120, 0, 0.6, { tipo: 'sawtooth', vol: 0.1, ate: 70 }); },
  panda: (c) => { tom(c, 520, 0, 0.18, { tipo: 'triangle', vol: 0.16, ate: 760 }); tom(c, 640, 0.2, 0.22, { tipo: 'triangle', vol: 0.14, ate: 480 }); },
  // quem persegue nos cenários novos: ursinho de goma (boing), coelho (buzininha), raposa (latidinho) e etezinho (bip-bop)
  goma: (c) => { tom(c, 220, 0, 0.35, { tipo: 'sine', vol: 0.2, ate: 520 }); tom(c, 520, 0.18, 0.3, { tipo: 'sine', vol: 0.14, ate: 260 }); tom(c, 330, 0.3, 0.2, { tipo: 'triangle', vol: 0.08, ate: 440 }); },
  coelho: (c) => { for (const [ini, f] of [[0, 740], [0.16, 990]]) { tom(c, f, ini, 0.12, { tipo: 'square', vol: 0.06, ate: f * 0.85 }); tom(c, f * 1.5, ini, 0.1, { tipo: 'triangle', vol: 0.05 }); } },
  raposa: (c) => { for (const ini of [0, 0.17]) { tom(c, 900, ini, 0.11, { tipo: 'triangle', vol: 0.16, ate: 1500 }); ruido(c, ini, 0.05, { vol: 0.12, freq: 2200 }); } },
  alien: (c) => [1320, 880, 1760, 1175].forEach((f, k) => tom(c, f, k * 0.08, 0.09, { tipo: 'sine', vol: 0.13, ate: f * (k % 2 ? 0.8 : 1.25) })),
  caranguejo: (c) => { for (let k = 0; k < 4; k++) { ruido(c, k * 0.09, 0.03, { vol: 0.45, freq: 2600 }); tom(c, 1400, k * 0.09, 0.03, { tipo: 'square', vol: 0.05 }); } },
  // Docinhos: bônus e obstáculos novos
  explosao: (c) => { ruido(c, 0, 0.5, { vol: 0.5, freq: 380 }); tom(c, 140, 0, 0.45, { tipo: 'sawtooth', vol: 0.1, ate: 45 }); tom(c, 880, 0.05, 0.12, { tipo: 'triangle', vol: 0.08, ate: 1500 }); },
  foguete: (c) => { ruido(c, 0, 0.45, { vol: 0.3, freq: 1600 }); tom(c, 300, 0, 0.45, { tipo: 'sawtooth', vol: 0.06, ate: 1800 }); tom(c, 1568, 0.35, 0.15, { tipo: 'triangle', vol: 0.1 }); },
  listra: (c) => [880, 1175, 1568].forEach((f, k) => tom(c, f, k * 0.05, 0.1, { tipo: 'square', vol: 0.04, ate: f * 1.2 })),
  derrete: (c) => { tom(c, 900, 0, 0.6, { tipo: 'sine', vol: 0.12, ate: 260 }); for (let k = 0; k < 4; k++) tom(c, 1400 - k * 180, 0.12 + k * 0.1, 0.07, { tipo: 'sine', vol: 0.08 }); },
  pincel: (c) => { ruido(c, 0, 0.25, { vol: 0.25, freq: 3800 }); [659, 784, 988, 1319].forEach((f, k) => tom(c, f, 0.08 + k * 0.06, 0.12, { tipo: 'triangle', vol: 0.1 })); },
  presente: (c) => { ruido(c, 0, 0.1, { vol: 0.3, freq: 2400 }); [784, 1046, 1319, 1568, 2093].forEach((f, k) => tom(c, f, 0.06 + k * 0.05, 0.14, { tipo: 'triangle', vol: 0.11 })); },
  cereja: (c) => { tom(c, 523, 0, 0.1, { tipo: 'triangle', vol: 0.16 }); tom(c, 784, 0.09, 0.1, { tipo: 'triangle', vol: 0.16 }); tom(c, 1046, 0.18, 0.22, { tipo: 'triangle', vol: 0.16 }); },
  chocolate: (c) => { tom(c, 220, 0, 0.25, { tipo: 'sine', vol: 0.2, ate: 150 }); ruido(c, 0.02, 0.12, { vol: 0.15, freq: 500 }); },
  corrente: (c) => { for (let k = 0; k < 3; k++) { tom(c, 2200 + k * 300, k * 0.05, 0.05, { tipo: 'square', vol: 0.035 }); ruido(c, k * 0.05, 0.03, { vol: 0.2, freq: 5000 }); } },
  caixa: (c) => { ruido(c, 0, 0.08, { vol: 0.3, freq: 1200 }); tom(c, 660, 0.03, 0.12, { tipo: 'triangle', vol: 0.12, ate: 990 }); },
  // ---- Detetive pelo Mundo ----
  // sirene de polícia subindo e descendo: o trapalhão fugindo
  sirene: (c) => { const p = []; for (let k = 0; k <= 6; k++) p.push([k * 0.3, k % 2 ? 1250 : 700]); curva(c, p, 0, { tipo: 'square', vol: 0.045 }); curva(c, p.map(([t, f]) => [t, f * 1.5]), 0, { tipo: 'triangle', vol: 0.05 }); },
  // turbina crescendo e o avião subindo
  decolagem: (c) => { rumor(c, 0, 2.2, { de: 250, ate: 2600, vol: 0.32, subida: 0.6 }); tom(c, 110, 0, 2.2, { tipo: 'sawtooth', vol: 0.045, ate: 360 }); tom(c, 1800, 0.3, 1.8, { tipo: 'sine', vol: 0.025, ate: 3400 }); },
  // turbina baixando, o pneu chiando na pista e o tranco das rodas
  pouso: (c) => { rumor(c, 0, 1.6, { de: 2200, ate: 300, vol: 0.28, subida: 0.15 }); tom(c, 340, 0, 1.4, { tipo: 'sawtooth', vol: 0.04, ate: 110 }); ruido(c, 1.15, 0.28, { vol: 0.35, freq: 3800 }); ruido(c, 1.18, 0.12, { vol: 0.5, freq: 160 }); },
  // carimbo batendo no passaporte
  carimbo: (c) => { ruido(c, 0, 0.09, { vol: 0.6, freq: 180 }); tom(c, 150, 0, 0.12, { tipo: 'sine', vol: 0.25, ate: 70 }); ruido(c, 0.01, 0.05, { vol: 0.2, freq: 1800 }); },
  // vinheta de plantão do jornal da TV
  plantao: (c) => { [[0, 392], [0.18, 392], [0.36, 523], [0.62, 784]].forEach(([t, f], k) => { tom(c, f, t, k === 3 ? 0.55 : 0.15, { tipo: 'sawtooth', vol: 0.05 }); tom(c, f / 2, t, k === 3 ? 0.55 : 0.15, { tipo: 'square', vol: 0.04 }); }); ruido(c, 0.62, 0.3, { vol: 0.15, freq: 5000 }); },
  // pio da Dona Coruja: uh-uh
  coruja: (c) => { curva(c, [[0, 420], [0.12, 470], [0.26, 380]], 0, { vol: 0.2 }); curva(c, [[0, 400], [0.18, 450], [0.42, 340]], 0.34, { vol: 0.2 }); },
  // balão novo na conversa
  balao: (c) => { tom(c, 620, 0, 0.07, { tipo: 'sine', vol: 0.14, ate: 1100 }); ruido(c, 0, 0.03, { vol: 0.12, freq: 3000 }); },
  // os três pontinhos de "digitando"
  digitando: (c) => [0, 0.09, 0.18].forEach((t) => tom(c, 1500, t, 0.035, { tipo: 'sine', vol: 0.07 })),
  // pista anotada: brilhinho de lupa
  pista: (c) => { [1047, 1319, 1568, 2093].forEach((f, k) => tom(c, f, k * 0.05, 0.18, { tipo: 'sine', vol: 0.09 })); ruido(c, 0, 0.2, { vol: 0.08, freq: 7000 }); },
  // ninguém viu nada: "hum…" desanimado
  nada: (c) => { curva(c, [[0, 330], [0.25, 300], [0.5, 250]], 0, { tipo: 'triangle', vol: 0.12 }); },
  // passos apressados de quem corre
  passos: (c) => { for (let k = 0; k < 6; k++) { ruido(c, k * 0.11, 0.05, { vol: 0.45, freq: k % 2 ? 260 : 340 }); } },
  // risada de trapalhão: rá, rá, rá!
  risada: (c) => [0, 0.2, 0.4].forEach((t, k) => { curva(c, [[0, 520 - k * 50], [0.12, 380 - k * 50]], t, { tipo: 'sawtooth', vol: 0.11 }); ruido(c, t, 0.06, { vol: 0.12, freq: 1200 }); }),
  // capanga atrapalhando: quém-quém do pato de chapéu
  capanga: (c) => [0, 0.2].forEach((t) => { curva(c, [[0, 700], [0.1, 520], [0.16, 480]], t, { tipo: 'sawtooth', vol: 0.06 }); ruido(c, t, 0.12, { vol: 0.15, freq: 900 }); }),
  // suspense: notas graves tremendo
  suspense: (c) => { [[0, 98], [0.5, 104], [1.0, 98], [1.5, 117]].forEach(([t, f]) => tom(c, f, t, 0.45, { tipo: 'triangle', vol: 0.18 })); tom(c, 196, 1.5, 0.6, { tipo: 'sine', vol: 0.06, ate: 185 }); },
  // portinhola da jaula fechando
  jaula: (c) => { ruido(c, 0, 0.15, { vol: 0.4, freq: 2500 }); [1180, 1770, 2360].forEach((f) => tom(c, f, 0, 0.6, { tipo: 'triangle', vol: 0.05, ate: f * 0.98 })); ruido(c, 0.02, 0.1, { vol: 0.4, freq: 200 }); },
  // jornal girando e parando na mesa
  jornal: (c) => { rumor(c, 0, 0.6, { de: 1500, ate: 5000, vol: 0.18, subida: 0.5 }); ruido(c, 0.62, 0.12, { vol: 0.35, freq: 900 }); },
  // tique-taque de relógio (dois pares, o segundo mais grave)
  tiquetaque: (c) => { for (let k = 0; k < 6; k++) { tom(c, k % 2 ? 1250 : 1650, k * 0.42, 0.04, { tipo: 'square', vol: 0.05 }); ruido(c, k * 0.42, 0.025, { vol: 0.25, freq: k % 2 ? 2600 : 3600 }); } },
  // relógio-comunicador chamando: bip-bip, bip-bip
  chamada: (c) => [0, 0.16, 0.6, 0.76].forEach((t) => { tom(c, 1480, t, 0.11, { tipo: 'square', vol: 0.045 }); tom(c, 1975, t, 0.11, { tipo: 'sine', vol: 0.06 }); }),
  // grilos: cri-cri… cri-cri…
  grilos: (c) => [0, 0.5, 1.1].forEach((t) => [0, 0.07, 0.14].forEach((d) => tom(c, 4200, t + d, 0.05, { tipo: 'sine', vol: 0.05, ate: 4500 }))),
  // vento soprando folhas
  vento: (c) => { rumor(c, 0, 1.6, { de: 500, ate: 1400, vol: 0.18, subida: 0.5 }); curva(c, [[0, 520], [0.6, 760], [1.3, 480]], 0.1, { vol: 0.03 }); },
  // ronco de sono: rrrr… fiu
  ronco: (c) => [0, 1.1].forEach((t) => { rumor(c, t, 0.55, { de: 180, ate: 420, vol: 0.2, subida: 0.6 }); tom(c, 95, t, 0.5, { tipo: 'sawtooth', vol: 0.05, ate: 120 }); tom(c, 900, t + 0.6, 0.3, { tipo: 'sine', vol: 0.05, ate: 1500 }); }),
  // cocoricó do galo
  galo: (c) => { curva(c, [[0, 700], [0.1, 900]], 0, { tipo: 'sawtooth', vol: 0.06 }); curva(c, [[0, 880], [0.12, 1050]], 0.14, { tipo: 'sawtooth', vol: 0.06 }); curva(c, [[0, 1000], [0.25, 1250], [0.55, 950]], 0.3, { tipo: 'sawtooth', vol: 0.07 }); },
  // martelinho do juiz: toc, toc!
  martelo: (c) => [0, 0.22].forEach((t) => { ruido(c, t, 0.06, { vol: 0.6, freq: 700 }); tom(c, 330, t, 0.1, { tipo: 'triangle', vol: 0.16, ate: 200 }); }),
  // fanfarra de medalha
  fanfarra: (c) => { [[0, 523], [0.14, 523], [0.28, 523], [0.42, 659], [0.7, 784], [0.86, 659], [1.0, 784, 0.6]].forEach(([t, f, d = 0.13]) => { tom(c, f, t, d, { tipo: 'sawtooth', vol: 0.05 }); tom(c, f * 2, t, d, { tipo: 'triangle', vol: 0.05 }); }); ruido(c, 1.0, 0.4, { vol: 0.1, freq: 6000 }); },
  premio: (c) => [784, 988, 1175, 1568, 1976].forEach((f, k) => tom(c, f, k * 0.07, 0.18, { tipo: 'triangle', vol: 0.14 })),
  acerto: (c) => tom(c, 1046, 0, 0.12, { tipo: 'sine', vol: 0.12 }),
  erro: (c) => tom(c, 180, 0, 0.22, { tipo: 'sawtooth', vol: 0.07, ate: 120 }),
  vitoria: (c) => [523, 659, 784, 1046].forEach((f, k) => tom(c, f, k * 0.11, k === 3 ? 0.45 : 0.14, { tipo: 'triangle', vol: 0.2 })),
  derrota: (c) => [392, 330, 262].forEach((f, k) => tom(c, f, k * 0.16, k === 2 ? 0.5 : 0.18, { tipo: 'triangle', vol: 0.18 })),
  empate: (c) => { tom(c, 523, 0, 0.18, { tipo: 'triangle' }); tom(c, 523, 0.2, 0.3, { tipo: 'triangle' }); },
  // ---------- Guerra dos Castelos ----------
  // tiro de canhão: estouro grave com um "pum" que desce
  canhao: (c) => { ruido(c, 0, 0.35, { vol: 0.55, freq: 220 }); tom(c, 140, 0, 0.4, { tipo: 'sine', vol: 0.32, ate: 45 }); ruido(c, 0, 0.08, { vol: 0.3, freq: 1600 }); rumor(c, 0.05, 0.7, { de: 900, ate: 200, vol: 0.12, subida: 0.15 }); },
  // assobio da bola voando: fiuuu descendo
  assobio: (c) => { curva(c, [[0, 1700], [0.5, 1500], [1.3, 900]], 0.08, { vol: 0.035 }); rumor(c, 0.05, 1.3, { de: 1800, ate: 700, vol: 0.06, subida: 0.4 }); },
  // bola batendo no castelo e tijolos caindo
  impacto: (c) => { ruido(c, 0, 0.3, { vol: 0.55, freq: 380 }); tom(c, 110, 0, 0.25, { tipo: 'sine', vol: 0.28, ate: 55 }); for (let k = 0; k < 4; k++) ruido(c, 0.08 + k * 0.07 + Math.random() * 0.04, 0.06, { vol: 0.25, freq: 900 + Math.random() * 900 }); },
  baque: (c) => { ruido(c, 0, 0.22, { vol: 0.4, freq: 200 }); tom(c, 90, 0, 0.2, { tipo: 'sine', vol: 0.22, ate: 50 }); },
  tijolos: (c) => { for (let k = 0; k < 3; k++) ruido(c, k * 0.05 + Math.random() * 0.03, 0.07, { vol: 0.22, freq: 700 + Math.random() * 1100 }); tom(c, 180 + Math.random() * 60, 0, 0.08, { tipo: 'triangle', vol: 0.06, ate: 120 }); },
  tijolinho: (c) => ruido(c, 0, 0.05, { vol: 0.13, freq: 1200 + Math.random() * 1500 }),
  // muita coisa caindo junto: estrondo comprido
  desmorona: (c) => { rumor(c, 0, 1.4, { de: 160, ate: 520, vol: 0.32, subida: 0.15 }); for (let k = 0; k < 9; k++) ruido(c, 0.05 + k * 0.12 + Math.random() * 0.06, 0.08, { vol: 0.2, freq: 500 + Math.random() * 1400 }); },
  // a coroa caindo: plim-plim descendo e um tlim no fim
  coroa: (c) => { [1568, 1319, 1175, 988, 784].forEach((f, k) => tom(c, f, k * 0.08, 0.16, { tipo: 'triangle', vol: 0.12 })); tom(c, 2093, 0.5, 0.5, { tipo: 'sine', vol: 0.1 }); tom(c, 3136, 0.52, 0.35, { tipo: 'sine', vol: 0.04 }); },
  // fanfarra de trompete da vitória
  'fanfarra-castelo': (c) => {
    [[0, 392, 0.12], [0.14, 392, 0.12], [0.28, 523, 0.18], [0.5, 659, 0.12], [0.64, 523, 0.12], [0.78, 659, 0.12], [0.92, 784, 0.55]].forEach(([t, f, d]) => {
      tom(c, f, t, d, { tipo: 'sawtooth', vol: 0.06 }); tom(c, f * 2, t, d, { tipo: 'square', vol: 0.025 }); tom(c, f / 2, t, d, { tipo: 'triangle', vol: 0.08 });
    });
    ruido(c, 0.92, 0.5, { vol: 0.1, freq: 6000 });
  },
  // rajada de vento forte
  ventania: (c) => { rumor(c, 0, 1.8, { de: 300, ate: 1100, vol: 0.2, subida: 0.45 }); curva(c, [[0, 400], [0.8, 700], [1.6, 380]], 0.1, { vol: 0.025 }); },
  // bola de fogo estourando
  fogo: (c) => { ruido(c, 0, 0.5, { vol: 0.6, freq: 300 }); rumor(c, 0, 0.9, { de: 2000, ate: 250, vol: 0.25, subida: 0.08 }); for (let k = 0; k < 6; k++) ruido(c, 0.1 + k * 0.08 + Math.random() * 0.05, 0.03, { vol: 0.2, freq: 3000 + Math.random() * 2000 }); },
  // bomba de tinta: splash molhado e um boing
  tinta: (c) => { ruido(c, 0, 0.25, { vol: 0.45, freq: 700 }); rumor(c, 0, 0.4, { de: 2500, ate: 300, vol: 0.2, subida: 0.1 }); curva(c, [[0, 300], [0.12, 620], [0.3, 380]], 0.12, { tipo: 'triangle', vol: 0.12 }); },
  // a tripla se dividindo no ar
  dividir: (c) => [880, 1175, 1568].forEach((f, k) => tom(c, f, k * 0.05, 0.1, { tipo: 'triangle', vol: 0.1 })),
  // guardinhas assustados: ui-ui!
  esconder: (c) => { curva(c, [[0, 900], [0.08, 1400], [0.16, 1100]], 0, { tipo: 'triangle', vol: 0.07 }); curva(c, [[0, 1000], [0.08, 1500], [0.16, 1200]], 0.2, { tipo: 'triangle', vol: 0.06 }); },
};

export function tocar(nome) {
  const c = contexto();
  if (!c || !SONS[nome]) return;
  try { SONS[nome](c); } catch { /* áudio indisponível */ }
}

// ---------- Sons contínuos: o ronco da mochila a jato e o ambiente de cada cenário ----------
function ruidoEmLaco(c, segundos = 2) {
  const n = Math.floor(c.sampleRate * segundos);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  let ultimo = 0;
  for (let i = 0; i < n; i++) { ultimo = ultimo * 0.97 + (Math.random() * 2 - 1) * 0.3; d[i] = ultimo; } // ruído "marrom", mais grave
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  return src;
}

// Cada laço devolve uma função que o desliga suavemente.
function montarLaco(c, volume, ligar) {
  const saida = c.createGain();
  saida.gain.setValueAtTime(0.0001, c.currentTime);
  saida.gain.exponentialRampToValueAtTime(volume, c.currentTime + 0.4);
  saida.connect(c.destination);
  const partes = [];
  const timers = [];
  ligar(saida, partes, timers);
  return () => {
    const t = c.currentTime;
    saida.gain.cancelScheduledValues(t);
    saida.gain.setValueAtTime(Math.max(0.0001, saida.gain.value), t);
    saida.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    timers.forEach(clearInterval);
    setTimeout(() => { partes.forEach((p) => { try { p.stop(); } catch { /* já parou */ } }); saida.disconnect(); }, 450);
  };
}

function filtro(c, tipo, freq, q = 0.8) { const f = c.createBiquadFilter(); f.type = tipo; f.frequency.value = freq; f.Q.value = q; return f; }

function oscilar(c, alvo, freq, profundidade, partes) {
  const lfo = c.createOscillator(); const g = c.createGain();
  lfo.frequency.value = freq; g.gain.value = profundidade;
  lfo.connect(g).connect(alvo); lfo.start(); partes.push(lfo);
}

const LACOS = {
  jato: (c) => montarLaco(c, 0.22, (saida, partes) => {
    const r = ruidoEmLaco(c); const f = filtro(c, 'bandpass', 650, 0.6); const g = c.createGain(); g.gain.value = 1;
    r.connect(f).connect(g).connect(saida); r.start(); partes.push(r);
    oscilar(c, g.gain, 11, 0.25, partes); // tremor do jato
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 72; const go = c.createGain(); go.gain.value = 0.12;
    o.connect(filtro(c, 'lowpass', 300)).connect(go).connect(saida); o.start(); partes.push(o);
  }),
  // vento forte enquanto voa de capa
  capa: (c) => montarLaco(c, 0.16, (saida, partes) => {
    const r = ruidoEmLaco(c, 3); const f = filtro(c, 'bandpass', 900, 0.5); const g = c.createGain(); g.gain.value = 0.8;
    r.connect(f).connect(g).connect(saida); r.start(); partes.push(r);
    oscilar(c, f.frequency, 0.6, 400, partes);
    oscilar(c, g.gain, 3.2, 0.25, partes); // a capa tremulando
  }),
  // zumbido da nave: tom grave com um "uóuóuó" de disco voador
  nave: (c) => montarLaco(c, 0.12, (saida, partes) => {
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = 180; const g = c.createGain(); g.gain.value = 0.7;
    o.connect(g).connect(saida); o.start(); partes.push(o);
    oscilar(c, o.frequency, 5, 40, partes);
    const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 90; const g2 = c.createGain(); g2.gain.value = 0.35;
    o2.connect(g2).connect(saida); o2.start(); partes.push(o2);
    oscilar(c, g2.gain, 0.7, 0.2, partes);
  }),
  cidade: (c) => montarLaco(c, 0.06, (saida, partes, timers) => {
    const r = ruidoEmLaco(c); r.connect(filtro(c, 'lowpass', 260)).connect(saida); r.start(); partes.push(r);
    timers.push(setInterval(() => { if (Math.random() < 0.35) tocarNo(c, saida, (cc, s2) => carroPassando(cc, s2)); }, 2500));
  }),
  praia: (c) => montarLaco(c, 0.12, (saida, partes, timers) => {
    const r = ruidoEmLaco(c, 3); const f = filtro(c, 'lowpass', 700); const g = c.createGain(); g.gain.value = 0.55;
    r.connect(f).connect(g).connect(saida); r.start(); partes.push(r);
    oscilar(c, g.gain, 0.13, 0.45, partes); // ondas indo e vindo
    timers.push(setInterval(() => { if (Math.random() < 0.3) tocarNo(c, saida, gaivota); }, 3000));
  }),
  floresta: (c) => montarLaco(c, 0.1, (saida, partes, timers) => {
    const r = ruidoEmLaco(c); const g = c.createGain(); g.gain.value = 0.25;
    r.connect(filtro(c, 'bandpass', 500, 0.4)).connect(g).connect(saida); r.start(); partes.push(r);
    timers.push(setInterval(() => { if (Math.random() < 0.7) tocarNo(c, saida, passarinho); }, 1300));
  }),
  neve: (c) => montarLaco(c, 0.1, (saida, partes, timers) => {
    const r = ruidoEmLaco(c, 3); const f = filtro(c, 'bandpass', 600, 1.2);
    r.connect(f).connect(saida); r.start(); partes.push(r);
    oscilar(c, f.frequency, 0.2, 350, partes); // vento assoviando
    timers.push(setInterval(() => { if (Math.random() < 0.25) tocarNo(c, saida, sininho); }, 3500));
  }),
  // Terra dos Doces: caixinha de música tocando notinhas e um zumbido doce bem baixinho
  doces: (c) => montarLaco(c, 0.09, (saida, partes, timers) => {
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = 262; const g = c.createGain(); g.gain.value = 0.12;
    o.connect(g).connect(saida); o.start(); partes.push(o);
    oscilar(c, g.gain, 0.25, 0.08, partes);
    timers.push(setInterval(() => { if (Math.random() < 0.8) tocarNo(c, saida, caixinhaDeMusica); }, 1400));
  }),
  // Parque de Diversões: o órgão do carrossel e o burburinho do povo, com sininhos de vez em quando
  parque: (c) => montarLaco(c, 0.08, (saida, partes, timers) => {
    const r = ruidoEmLaco(c, 3); const g = c.createGain(); g.gain.value = 0.35;
    r.connect(filtro(c, 'bandpass', 900, 0.5)).connect(g).connect(saida); r.start(); partes.push(r);
    oscilar(c, g.gain, 0.3, 0.12, partes);
    let k = 0;
    timers.push(setInterval(() => { tocarNo(c, saida, (cc, s2) => orgao(cc, s2, k++)); }, 1600));
  }),
  // Deserto: vento quente e arrastado, com o sino do camelo de vez em quando
  deserto: (c) => montarLaco(c, 0.11, (saida, partes, timers) => {
    const r = ruidoEmLaco(c, 3); const f = filtro(c, 'bandpass', 420, 0.7); const g = c.createGain(); g.gain.value = 0.8;
    r.connect(f).connect(g).connect(saida); r.start(); partes.push(r);
    oscilar(c, f.frequency, 0.12, 200, partes);
    oscilar(c, g.gain, 0.18, 0.35, partes); // rajadas
    timers.push(setInterval(() => { if (Math.random() < 0.35) tocarNo(c, saida, sinoDeCamelo); }, 2600));
  }),
  // Lua: zumbido grave do espaço e os bipes do rádio da base
  lua: (c) => montarLaco(c, 0.1, (saida, partes, timers) => {
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = 55; const g = c.createGain(); g.gain.value = 0.5;
    o.connect(g).connect(saida); o.start(); partes.push(o);
    const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 82.5; const g2 = c.createGain(); g2.gain.value = 0.18;
    o2.connect(g2).connect(saida); o2.start(); partes.push(o2);
    oscilar(c, g2.gain, 0.15, 0.12, partes);
    timers.push(setInterval(() => { if (Math.random() < 0.45) tocarNo(c, saida, radioDaBase); }, 2200));
  }),
};

function tocarNo(c, saida, som) { try { som(c, saida); } catch { /* nada */ } }

function bip(c, saida, freq, inicio, dur, { tipo = 'sine', vol = 0.3, ate = null } = {}) {
  const o = c.createOscillator(); const g = c.createGain(); const t0 = c.currentTime + inicio;
  o.type = tipo; o.frequency.setValueAtTime(freq, t0); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(saida); o.start(t0); o.stop(t0 + dur + 0.05);
}
const passarinho = (c, s) => { const f = 2400 + Math.random() * 1600; for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) bip(c, s, f, k * 0.12, 0.08, { vol: 0.5, ate: f * 1.4 }); };
const gaivota = (c, s) => { bip(c, s, 1400, 0, 0.35, { tipo: 'triangle', vol: 0.35, ate: 900 }); bip(c, s, 1300, 0.4, 0.3, { tipo: 'triangle', vol: 0.3, ate: 850 }); };
const sininho = (c, s) => [1568, 2093].forEach((f, k) => bip(c, s, f, k * 0.15, 0.6, { vol: 0.25 }));
const carroPassando = (c, s) => {
  const o = c.createOscillator(); o.type = 'sawtooth'; const g = c.createGain(); const t0 = c.currentTime;
  o.frequency.setValueAtTime(90, t0); o.frequency.linearRampToValueAtTime(70, t0 + 1.4);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.4);
  o.connect(filtro(c, 'lowpass', 400)).connect(g).connect(s); o.start(t0); o.stop(t0 + 1.5);
};

const ESCALA = [1047, 1175, 1319, 1568, 1760, 2093];
const caixinhaDeMusica = (c, s) => { const n = 2 + Math.floor(Math.random() * 3); for (let k = 0; k < n; k++) bip(c, s, ESCALA[Math.floor(Math.random() * ESCALA.length)], k * 0.22, 0.5, { tipo: 'triangle', vol: 0.18 }); };
const MELODIA = [[392, 494, 587], [440, 523, 659], [392, 494, 587], [349, 440, 523]];
const orgao = (c, s, k) => { const acorde = MELODIA[k % MELODIA.length]; acorde.forEach((f, j) => { bip(c, s, f, j * 0.18, 0.3, { tipo: 'square', vol: 0.05 }); bip(c, s, f / 2, j * 0.18, 0.3, { tipo: 'triangle', vol: 0.1 }); }); };
const sinoDeCamelo = (c, s) => [784, 659].forEach((f, k) => { bip(c, s, f, k * 0.35, 0.7, { tipo: 'triangle', vol: 0.18 }); bip(c, s, f * 2.7, k * 0.35, 0.3, { tipo: 'sine', vol: 0.05 }); });
const radioDaBase = (c, s) => { const f = 1400 + Math.random() * 800; for (let k = 0; k < 3; k++) bip(c, s, k === 2 ? f * 1.5 : f, k * 0.12, 0.07, { vol: 0.22 }); };

const ligados = new Map();
export function ligarLaco(nome) {
  if (ligados.has(nome)) return;
  const c = contexto();
  if (!c || !LACOS[nome]) return;
  try { ligados.set(nome, LACOS[nome](c)); } catch { /* áudio indisponível */ }
}
export function desligarLaco(nome) {
  ligados.get(nome)?.();
  ligados.delete(nome);
}
export function desligarLacos() { for (const nome of [...ligados.keys()]) desligarLaco(nome); }
export const lacoLigado = (nome) => ligados.has(nome);
