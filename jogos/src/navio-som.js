// Sons do Rota dos Portos, feitos na hora: a máquina grave do navio, o mar, a chuva, a buzina, o
// guindaste (motor e o "clonc" da caixa), o vento, as gaivotas, a batida e o trovão. O alto-falante do
// celular não toca graves: tudo aqui tem bastante som acima de 300 Hz. Tudo para de uma vez em desligar().
import { contextoDeAudio } from './som.js';

function ruido(c, s, marrom) { const b = c.createBuffer(1, Math.floor(c.sampleRate * s), c.sampleRate); const d = b.getChannelData(0); let u = 0; for (let i = 0; i < d.length; i++) { const r = Math.random() * 2 - 1; u = marrom ? u * 0.97 + r * 0.2 : r; d[i] = u; } return b; }
export function criarSomDoNavio() {
  let c = null; let n = null;
  function ligar() {
    if (n) return true; c = contextoDeAudio(); if (!c) return false;
    try {
      const mestre = c.createGain(); mestre.gain.value = 0.0001; mestre.gain.setTargetAtTime(0.9, c.currentTime, 0.4); const teto = c.createDynamicsCompressor(); teto.threshold.value = -14; teto.ratio.value = 5; mestre.connect(teto).connect(c.destination);
      const laco = (buf, tipo, freq, q) => { const f = c.createBufferSource(); f.buffer = buf; f.loop = true; const fi = c.createBiquadFilter(); fi.type = tipo; fi.frequency.value = freq; fi.Q.value = q; const g = c.createGain(); g.gain.value = 0.0001; f.connect(fi).connect(g).connect(mestre); f.start(); return { f, fi, g }; };
      const br = ruido(c, 3, false); const ma = ruido(c, 4, true);
      const mar = laco(ma, 'lowpass', 620, 0.4); const agua = laco(br, 'bandpass', 1500, 0.4); const chuva = laco(br, 'highpass', 2600, 0.3);
      const g = c.createGain(); g.gain.value = 0.0001; const fi = c.createBiquadFilter(); fi.type = 'lowpass'; fi.frequency.value = 190; const o1 = c.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 26; const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 52; o1.connect(fi); o2.connect(fi); fi.connect(g).connect(mestre); o1.start(); o2.start();
      const gg = c.createGain(); gg.gain.value = 0.0001; const go = c.createOscillator(); go.type = 'triangle'; go.frequency.value = 180; go.connect(gg).connect(mestre); go.start();
      // a mesma máquina uma oitava e meia acima, em pulsos: é a parte que o celular consegue tocar
      const g3 = c.createGain(); g3.gain.value = 0.0001; const f3 = c.createBiquadFilter(); f3.type = 'bandpass'; f3.frequency.value = 430; f3.Q.value = 0.7; const pulso = c.createGain(); pulso.gain.value = 0.6; const o3 = c.createOscillator(); o3.type = 'sawtooth'; o3.frequency.value = 78; const lp = c.createOscillator(); lp.frequency.value = 4; const lg = c.createGain(); lg.gain.value = 0.4; lp.connect(lg).connect(pulso.gain); o3.connect(f3).connect(pulso).connect(g3).connect(mestre); o3.start(); lp.start();
      // ondas que chegam e vão embora (duas, fora de compasso) e o vento em rajadas
      const sobe = (alvo, hz, quanto) => { const o = c.createOscillator(); o.frequency.value = hz; const q = c.createGain(); q.gain.value = quanto; o.connect(q).connect(alvo); o.start(); return o; };
      const onda1 = laco(br, 'bandpass', 620, 0.5); const onda2 = laco(br, 'bandpass', 1050, 0.6); const vento = laco(br, 'bandpass', 520, 1.6); const assobio = laco(br, 'bandpass', 1250, 9); onda2.f.playbackRate.value = 0.83; vento.f.playbackRate.value = 0.71;
      const vai = (l, hz) => { const v = c.createGain(); v.gain.value = 0.55; l.g.disconnect(); l.g.connect(v).connect(mestre); return sobe(v.gain, hz, 0.45); };
      const ritmo = [vai(onda1, 0.15), vai(onda2, 0.113), vai(vento, 0.071), vai(assobio, 0.047), sobe(vento.fi.frequency, 0.09, 170), sobe(assobio.fi.frequency, 0.061, 320)];
      const vivos = [onda1.f, onda2.f, vento.f, assobio.f, o3, lp, ...ritmo];
      n = { onda1, onda2, vento, assobio, g3, o3, lp, vivos, mestre, mar, agua, chuva, g, o1, o2, gg, go, br, ma };
    } catch { n = null; return false; }
    return true;
  }
  const ir = (p, v, t = 0.25) => p.setTargetAtTime(Math.max(0.0001, v), c.currentTime, t);
  // Gaivota: três a seis gritos que sobem e caem, de um lado ou do outro.
  function gaivota(perto = 1) {
    if (!n && !ligar()) return; const t0 = c.currentTime + 0.02; const tom = 0.88 + Math.random() * 0.3; const q = 3 + Math.floor(Math.random() * 4); const vol = (0.05 + Math.random() * 0.05) * perto;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2100 * tom; f.Q.value = 0.9; let fim = f; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.random() * 1.6 - 0.8; f.connect(p); fim = p; } fim.connect(n.mestre);
    for (let k = 0; k < q; k++) { const t = t0 + k * (0.3 + Math.random() * 0.05); const d = 0.2 + Math.random() * 0.08; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * (1 - k * 0.1), t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g.connect(f); for (const [m, tipo] of [[1, 'sawtooth'], [2.02, 'triangle']]) { const o = c.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(780 * tom * m, t); o.frequency.exponentialRampToValueAtTime(1320 * tom * m, t + 0.07); o.frequency.exponentialRampToValueAtTime(820 * tom * m, t + d); o.connect(g); o.start(t); o.stop(t + d + 0.02); } }
  }
  let proxima = 0;
  return {
    ligar, gaivota,
    atualizar({ maquina = 0, vel = 0, onda = 1, chuva = 0, guindaste = 0, vento = 0.4, gaivotas = 0, fala = false, mudo = false }) {
      const vivo = contextoDeAudio(); if (!vivo) { if (n) ir(n.mestre.gain, 0, 0.1); return; } if (n && vivo !== c) n = null; if (!n && !ligar()) return; // depois de uma ligação ou de sair do app, o iPhone deixa o som parado: aqui ele volta
      const m = Math.abs(maquina); ir(n.mestre.gain, mudo ? 0 : fala ? 0.42 : 0.9, 0.15);
      ir(n.g.gain, 0.05 + m * 0.13); ir(n.o1.frequency, 24 + m * 22, 0.7); ir(n.o2.frequency, 48.6 + m * 44, 0.7); ir(n.mar.fi.frequency, 480 + onda * 120);
      ir(n.mar.g.gain, 0.05 + onda * 0.035, 0.5); ir(n.chuva.g.gain, chuva * 0.06); const v = Math.min(1, Math.abs(vel) / 13);
      ir(n.agua.g.gain, 0.012 + v * 0.09); ir(n.onda1.g.gain, 0.26 + onda * 0.08, 0.6); ir(n.onda2.g.gain, 0.13 + onda * 0.05, 0.6); ir(n.vento.g.gain, 0.05 + vento * 0.2 + v * 0.05, 0.8); ir(n.assobio.g.gain, vento * 0.16, 0.8);
      ir(n.g3.gain, 0.025 + m * 0.085); ir(n.o3.frequency, 72 + m * 44, 0.7); ir(n.lp.frequency, 3 + m * 4.5, 0.7);
      if (!mudo && gaivotas > 0 && c.currentTime > proxima) { if (proxima) gaivota(0.5 + gaivotas * 0.5); proxima = c.currentTime + (4 + Math.random() * 9) / (0.25 + gaivotas * 0.75); }
      ir(n.gg.gain, guindaste ? 0.018 : 0, 0.08); ir(n.go.frequency, 130 + guindaste * 110, 0.1);
    },
    buzina() { if (!n && !ligar()) return; const t = c.currentTime; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.12); g.gain.setValueAtTime(0.22, t + 1.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.3); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 720; f.connect(g).connect(n.mestre); for (const h of [98, 123.5, 147]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; o.connect(f); o.start(t); o.stop(t + 2.4); } },
    radio() { if (!n && !ligar()) return; const t = c.currentTime; const f = c.createBufferSource(); f.buffer = n.br; const fi = c.createBiquadFilter(); fi.type = 'bandpass'; fi.frequency.value = 1900; fi.Q.value = 1.2; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.02); g.gain.setValueAtTime(0.1, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); f.connect(fi).connect(g).connect(n.mestre); f.start(t); f.stop(t + 0.32); },
    golpe(forte = 0.5) { if (!n && !ligar()) return; const t = c.currentTime; const g = c.createGain(); g.gain.setValueAtTime(0.35 * forte, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); g.connect(n.mestre); for (const h of [140, 233, 391]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(h, t); o.frequency.exponentialRampToValueAtTime(h * 0.7, t + 0.4); o.connect(g); o.start(t); o.stop(t + 0.5); } },
    // covo caindo na água (ou saindo dela): um chape com borbulhas
    espirrar() { if (!n) return; const t = c.currentTime; const f = c.createBufferSource(); f.buffer = n.br; const fi = c.createBiquadFilter(); fi.type = 'bandpass'; fi.Q.value = 0.6; fi.frequency.setValueAtTime(2200, t); fi.frequency.exponentialRampToValueAtTime(480, t + 0.7); const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); f.connect(fi).connect(g).connect(n.mestre); f.start(t); f.stop(t + 1); for (let k = 0; k < 5; k++) { const o = c.createOscillator(); const q = c.createGain(); const u = t + 0.25 + k * 0.09; o.frequency.setValueAtTime(380 + k * 60, u); o.frequency.exponentialRampToValueAtTime(760 + k * 80, u + 0.07); q.gain.setValueAtTime(0.0001, u); q.gain.exponentialRampToValueAtTime(0.05, u + 0.02); q.gain.exponentialRampToValueAtTime(0.0001, u + 0.09); o.connect(q).connect(n.mestre); o.start(u); o.stop(u + 0.1); } },
    trovao() { if (!n) return; const t = c.currentTime; const f = c.createBufferSource(); f.buffer = n.ma; const fi = c.createBiquadFilter(); fi.type = 'lowpass'; fi.frequency.setValueAtTime(420, t); fi.frequency.exponentialRampToValueAtTime(70, t + 3); const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4); f.connect(fi).connect(g).connect(n.mestre); f.start(t); f.stop(t + 3.5); },
    desligar() { if (!n) return; const v = n; n = null; try { v.mestre.gain.setTargetAtTime(0.0001, c.currentTime, 0.08); setTimeout(() => { for (const o of [v.mar.f, v.agua.f, v.chuva.f, v.o1, v.o2, v.go, ...v.vivos]) try { o.stop(); } catch { /* já parou */ } v.mestre.disconnect(); }, 400); } catch { /* sem áudio */ } },
  };
}
