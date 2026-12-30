// Sons do Rota dos Portos, feitos na hora: a máquina grave do navio, o mar, a chuva, a buzina, o
// guindaste (motor e o "clonc" da caixa), a batida e o trovão. Tudo para de uma vez em desligar().
import { contextoDeAudio } from './som.js';

function ruido(c, s, marrom) { const b = c.createBuffer(1, Math.floor(c.sampleRate * s), c.sampleRate); const d = b.getChannelData(0); let u = 0; for (let i = 0; i < d.length; i++) { const r = Math.random() * 2 - 1; u = marrom ? u * 0.97 + r * 0.2 : r; d[i] = u; } return b; }
export function criarSomDoNavio() {
  let c = null; let n = null;
  function ligar() {
    if (n) return true; c = contextoDeAudio(); if (!c) return false;
    try {
      const mestre = c.createGain(); mestre.gain.value = 0.0001; mestre.gain.setTargetAtTime(0.9, c.currentTime, 0.4); mestre.connect(c.destination);
      const laco = (buf, tipo, freq, q) => { const f = c.createBufferSource(); f.buffer = buf; f.loop = true; const fi = c.createBiquadFilter(); fi.type = tipo; fi.frequency.value = freq; fi.Q.value = q; const g = c.createGain(); g.gain.value = 0.0001; f.connect(fi).connect(g).connect(mestre); f.start(); return { f, fi, g }; };
      const br = ruido(c, 3, false); const ma = ruido(c, 4, true);
      const mar = laco(ma, 'lowpass', 620, 0.4); const agua = laco(br, 'bandpass', 1500, 0.4); const chuva = laco(br, 'highpass', 2600, 0.3);
      const g = c.createGain(); g.gain.value = 0.0001; const fi = c.createBiquadFilter(); fi.type = 'lowpass'; fi.frequency.value = 190; const o1 = c.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 26; const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 52; o1.connect(fi); o2.connect(fi); fi.connect(g).connect(mestre); o1.start(); o2.start();
      const gg = c.createGain(); gg.gain.value = 0.0001; const go = c.createOscillator(); go.type = 'triangle'; go.frequency.value = 180; go.connect(gg).connect(mestre); go.start();
      n = { mestre, mar, agua, chuva, g, o1, o2, gg, go, br, ma };
    } catch { n = null; return false; }
    return true;
  }
  const ir = (p, v, t = 0.25) => p.setTargetAtTime(Math.max(0.0001, v), c.currentTime, t);
  return {
    ligar,
    atualizar({ maquina = 0, vel = 0, onda = 1, chuva = 0, guindaste = 0, mudo = false }) {
      if (!n && !ligar()) return; const m = Math.abs(maquina); ir(n.mestre.gain, mudo ? 0 : 0.9, 0.15);
      ir(n.g.gain, 0.05 + m * 0.13); ir(n.o1.frequency, 24 + m * 22, 0.7); ir(n.o2.frequency, 48.6 + m * 44, 0.7); ir(n.mar.fi.frequency, 480 + onda * 120);
      ir(n.mar.g.gain, 0.12 + onda * 0.07 + 0.03 * Math.sin(c.currentTime * 0.7), 0.5); ir(n.agua.g.gain, Math.min(1, Math.abs(vel) / 13) * 0.05); ir(n.chuva.g.gain, chuva * 0.06); ir(n.gg.gain, guindaste ? 0.018 : 0, 0.08); ir(n.go.frequency, 130 + guindaste * 110, 0.1);
    },
    buzina() { if (!n && !ligar()) return; const t = c.currentTime; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.12); g.gain.setValueAtTime(0.22, t + 1.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.3); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 720; f.connect(g).connect(n.mestre); for (const h of [98, 123.5, 147]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; o.connect(f); o.start(t); o.stop(t + 2.4); } },
    radio() { if (!n && !ligar()) return; const t = c.currentTime; const f = c.createBufferSource(); f.buffer = n.br; const fi = c.createBiquadFilter(); fi.type = 'bandpass'; fi.frequency.value = 1900; fi.Q.value = 1.2; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.02); g.gain.setValueAtTime(0.1, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); f.connect(fi).connect(g).connect(n.mestre); f.start(t); f.stop(t + 0.32); },
    golpe(forte = 0.5) { if (!n && !ligar()) return; const t = c.currentTime; const g = c.createGain(); g.gain.setValueAtTime(0.35 * forte, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); g.connect(n.mestre); for (const h of [140, 233, 391]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(h, t); o.frequency.exponentialRampToValueAtTime(h * 0.7, t + 0.4); o.connect(g); o.start(t); o.stop(t + 0.5); } },
    trovao() { if (!n) return; const t = c.currentTime; const f = c.createBufferSource(); f.buffer = n.ma; const fi = c.createBiquadFilter(); fi.type = 'lowpass'; fi.frequency.setValueAtTime(420, t); fi.frequency.exponentialRampToValueAtTime(70, t + 3); const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4); f.connect(fi).connect(g).connect(n.mestre); f.start(t); f.stop(t + 3.5); },
    desligar() { if (!n) return; const v = n; n = null; try { v.mestre.gain.setTargetAtTime(0.0001, c.currentTime, 0.08); setTimeout(() => { for (const o of [v.mar.f, v.agua.f, v.chuva.f, v.o1, v.o2, v.go]) try { o.stop(); } catch { /* já parou */ } v.mestre.disconnect(); }, 400); } catch { /* sem áudio */ } },
  };
}
