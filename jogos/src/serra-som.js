// Sons do Guardiões da Serra, feitos na hora: o vento, o lançador, a bola estourando (com eco na
// montanha), o robô desligando, a luz que se apaga e o chiado do rádio.
import { contextoDeAudio } from './som.js';
export function criarSomDaSerra() {
  let c = null; let n = null;
  function ligar() {
    if (n) return true; c = contextoDeAudio(); if (!c) return false;
    try {
      const mestre = c.createGain(); mestre.gain.value = 0.0001; const teto = c.createDynamicsCompressor(); teto.threshold.value = -14; teto.ratio.value = 5; mestre.connect(teto).connect(c.destination);
      const br = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = br.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const vivos = [];
      const vento = (freq, q, hz, taxa) => { const f = c.createBufferSource(); f.buffer = br; f.loop = true; f.playbackRate.value = taxa; const fi = c.createBiquadFilter(); fi.type = 'bandpass'; fi.frequency.value = freq; fi.Q.value = q; const g = c.createGain(); g.gain.value = 0.0001; const o = c.createOscillator(); o.frequency.value = hz; const m = c.createGain(); m.gain.value = freq * 0.35; o.connect(m).connect(fi.frequency); f.connect(fi).connect(g).connect(mestre); f.start(); o.start(); vivos.push(f, o); return g; };
      const v1 = vento(480, 1.3, 0.07, 0.8); const v2 = vento(1150, 8, 0.045, 1); const v3 = vento(170, 7, 11, 0.7); // v3: a hélice dos Zumbidinhos
      // o eco: volta duas ou três vezes, cada vez mais abafado
      const eco = c.createGain(); eco.gain.value = 0.55; const at = c.createDelay(1.5); at.delayTime.value = 0.46; const ab = c.createBiquadFilter(); ab.type = 'lowpass'; ab.frequency.value = 900; const volta = c.createGain(); volta.gain.value = 0.42; eco.connect(at).connect(ab).connect(volta).connect(at); ab.connect(mestre);
      n = { mestre, br, v1, v2, v3, eco, vivos };
    } catch { n = null; return false; }
    return true;
  }
  const ir = (p, v, t = 0.25) => p.setTargetAtTime(Math.max(0.0001, v), c.currentTime, t);
  function sopro(de, ate, dur, vol, eco = 0, tipo = 'bandpass', q = 0.8) { if (!n) return; const t = c.currentTime; const f = c.createBufferSource(); f.buffer = n.br; const fi = c.createBiquadFilter(); fi.type = tipo; fi.Q.value = q; fi.frequency.setValueAtTime(de, t); fi.frequency.exponentialRampToValueAtTime(ate, t + dur); const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); f.connect(fi).connect(g).connect(n.mestre); if (eco) { const e = c.createGain(); e.gain.value = eco; g.connect(e).connect(n.eco); } f.start(t, Math.random()); f.stop(t + dur + 0.05); }
  function nota(de, ate, dur, vol, tipo = 'triangle', quando = 0, eco = 0) { if (!n) return; const t = c.currentTime + quando; const o = c.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur); const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(n.mestre); if (eco) { const e = c.createGain(); e.gain.value = eco; g.connect(e).connect(n.eco); } o.start(t); o.stop(t + dur + 0.05); }
  return {
    ligar,
    atualizar({ vento = 0, neve = 0, helice = 0, fala = false, mudo = false }) { const vivo = contextoDeAudio(); if (!vivo) { if (n) ir(n.mestre.gain, 0, 0.1); return; } if (n && vivo !== c) n = null; if (!n && !ligar()) return; const v = Math.min(1, Math.abs(vento) / 2); ir(n.mestre.gain, mudo ? 0 : fala ? 0.45 : 0.9, 0.15); ir(n.v1.gain, 0.12 + v * 0.16 + neve * 0.05, 0.8); ir(n.v2.gain, 0.03 + v * 0.13, 0.8); ir(n.v3.gain, helice * 0.5, 0.5); },
    lancar() { sopro(2600, 260, 0.28, 0.5, 0.5); nota(320, 90, 0.18, 0.4, 'triangle', 0, 0.4); },
    carregou() { nota(620, 900, 0.07, 0.07); },
    // vol cai com a distância
    neve(vol = 1) { sopro(1500, 320, 0.3, 0.42 * vol, 0.7, 'lowpass'); nota(210, 95, 0.14, 0.28 * vol, 'sine', 0, 0.6); },
    lata(vol = 1) { for (const [h, k] of [[523, 1], [811, 0.6], [1290, 0.4]]) nota(h, h * 0.97, 0.5, 0.13 * k * vol, 'triangle', 0, 0.7); },
    desligar_(vol = 1) { nota(900, 130, 0.75, 0.13 * vol, 'square', 0.05, 0.5); nota(1350, 190, 0.75, 0.08 * vol, 'triangle', 0.05, 0.5); },
    passo(vol = 1) { nota(74, 34, 0.32, 0.5 * vol, 'sine', 0, 0.35); sopro(300, 90, 0.22, 0.24 * vol, 0.3, 'lowpass'); },
    tampa(vol = 1) { for (const [h, k] of [[392, 1], [587, 0.8], [1046, 0.5], [1570, 0.3]]) nota(h, h * 0.99, 1.1, 0.16 * k * vol, 'triangle', 0, 0.8); },
    acendeu() { nota(330, 660, 0.25, 0.16); nota(660, 990, 0.35, 0.14, 'triangle', 0.18); },
    apagou() { nota(660, 330, 0.25, 0.16, 'triangle'); nota(440, 165, 0.5, 0.18, 'triangle', 0.22); },
    radio() { sopro(1900, 1700, 0.13, 0.12, 0, 'bandpass', 1.4); },
    desligar() { if (!n) return; const v = n; n = null; try { v.mestre.gain.setTargetAtTime(0.0001, c.currentTime, 0.08); setTimeout(() => { for (const o of v.vivos) try { o.stop(); } catch { /* já parou */ } v.mestre.disconnect(); }, 500); } catch { /* áudio fechado */ } },
  };
}
