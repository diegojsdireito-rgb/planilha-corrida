// Sons do Céu Aberto, feitos na hora com Web Audio: o ronco do motor acompanha o RPM, o vento cresce
// com a velocidade, a buzina de estol toca enquanto o avião está perto do estol, e há o chiado das
// rodas no pouso, o bipe do rádio e o barulho da chuva. Tudo para de uma vez em desligar().
import { contextoDeAudio } from './som.js';

function ruido(c, segundos = 2, marrom = true) {
  const n = Math.floor(c.sampleRate * segundos);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  let u = 0;
  for (let i = 0; i < n; i++) { const r = Math.random() * 2 - 1; u = marrom ? u * 0.96 + r * 0.25 : r; d[i] = u; }
  return buf;
}

export function criarSomDoVoo() {
  let c = null;
  let n = null; // nós do grafo
  let mudo = false;

  function ligar() {
    if (n) return true;
    c = contextoDeAudio();
    if (!c) return false;
    try {
      const mestre = c.createGain(); mestre.gain.value = 0.0001; mestre.connect(c.destination);
      mestre.gain.setTargetAtTime(1, c.currentTime, 0.3);
      // motor: duas ondas serrilhadas (explosões dos cilindros) por um filtro grave, com "batida" da hélice
      const motor = c.createGain(); motor.gain.value = 0.0001;
      const filtro = c.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 400; filtro.Q.value = 2;
      const o1 = c.createOscillator(); o1.type = 'sawtooth';
      const o2 = c.createOscillator(); o2.type = 'square';
      const g2 = c.createGain(); g2.gain.value = 0.35;
      const batida = c.createGain(); batida.gain.value = 0.75;
      const lfo = c.createOscillator(); lfo.type = 'sine';
      const lfoG = c.createGain(); lfoG.gain.value = 0.25;
      lfo.connect(lfoG).connect(batida.gain);
      o1.connect(filtro); o2.connect(g2).connect(filtro);
      filtro.connect(batida).connect(motor).connect(mestre);
      // chiado do escapamento
      const esc = c.createBufferSource(); esc.buffer = ruido(c, 2); esc.loop = true;
      const escF = c.createBiquadFilter(); escF.type = 'bandpass'; escF.frequency.value = 300; escF.Q.value = 0.8;
      const escG = c.createGain(); escG.gain.value = 0.5;
      esc.connect(escF).connect(escG).connect(motor);
      // vento
      const vento = c.createBufferSource(); vento.buffer = ruido(c, 3); vento.loop = true;
      const ventoF = c.createBiquadFilter(); ventoF.type = 'bandpass'; ventoF.frequency.value = 800; ventoF.Q.value = 0.5;
      const ventoG = c.createGain(); ventoG.gain.value = 0.0001;
      vento.connect(ventoF).connect(ventoG).connect(mestre);
      // buzina de estol: um tom áspero e contínuo
      const buz1 = c.createOscillator(); buz1.type = 'square'; buz1.frequency.value = 610;
      const buz2 = c.createOscillator(); buz2.type = 'square'; buz2.frequency.value = 915;
      const buzF = c.createBiquadFilter(); buzF.type = 'lowpass'; buzF.frequency.value = 1800;
      const buzG = c.createGain(); buzG.gain.value = 0.0001;
      buz1.connect(buzF); buz2.connect(buzF); buzF.connect(buzG).connect(mestre);
      // chuva: um chiado agudo e constante
      const chuva = c.createBufferSource(); chuva.buffer = ruido(c, 2.5, false); chuva.loop = true;
      const chuvaF = c.createBiquadFilter(); chuvaF.type = 'highpass'; chuvaF.frequency.value = 1800;
      const chuvaF2 = c.createBiquadFilter(); chuvaF2.type = 'lowpass'; chuvaF2.frequency.value = 7000;
      const chuvaG = c.createGain(); chuvaG.gain.value = 0.0001;
      chuva.connect(chuvaF).connect(chuvaF2).connect(chuvaG).connect(mestre);
      const fontes = [o1, o2, lfo, esc, vento, buz1, buz2, chuva];
      fontes.forEach((f) => f.start());
      n = { mestre, motor, filtro, o1, o2, lfo, escF, ventoG, ventoF, buzG, chuvaG, fontes };
      return true;
    } catch { n = null; return false; }
  }

  // Chamado a cada quadro com o estado do avião.
  function atualizar({ rpm = 0, velocidade = 0, estol = false, motorLigado = true, chuva = 0 }) {
    if (!n || !c) return;
    const t = c.currentTime;
    const f = Math.max(8, (rpm / 60) * 2); // 4 cilindros: duas explosões por volta
    n.o1.frequency.setTargetAtTime(f, t, 0.05);
    n.o2.frequency.setTargetAtTime(f / 2, t, 0.05);
    n.lfo.frequency.setTargetAtTime(Math.max(1, (rpm / 60) * 2), t, 0.05);
    n.filtro.frequency.setTargetAtTime(180 + rpm * 0.22, t, 0.08);
    n.escF.frequency.setTargetAtTime(150 + rpm * 0.12, t, 0.1);
    const vol = motorLigado && rpm > 100 ? 0.05 + 0.11 * Math.min(1, rpm / 2700) : Math.min(0.03, rpm / 20000);
    n.motor.gain.setTargetAtTime(mudo ? 0.0001 : vol, t, 0.12);
    const v = Math.min(1, velocidade / 60);
    n.ventoG.gain.setTargetAtTime(mudo ? 0.0001 : 0.0001 + v * v * 0.22, t, 0.2);
    n.ventoF.frequency.setTargetAtTime(500 + v * 900, t, 0.2);
    n.buzG.gain.setTargetAtTime(!mudo && estol ? 0.05 : 0.0001, t, 0.03);
    n.chuvaG.gain.setTargetAtTime(mudo ? 0.0001 : 0.0001 + chuva * (0.05 + 0.04 * v), t, 0.4);
  }

  function umaVez(fn) {
    if (!n || !c || mudo) return;
    try { fn(c, n.mestre); } catch { /* nada */ }
  }

  // chiado dos pneus encostando na pista (mais forte num pouso firme)
  function toque(forca = 0.5) {
    umaVez((cc, saida) => {
      const src = cc.createBufferSource(); src.buffer = ruido(cc, 0.4, false);
      const f = cc.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 3;
      const g = cc.createGain(); const t0 = cc.currentTime;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.12 + 0.25 * forca, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
      src.connect(f).connect(g).connect(saida); src.start(t0); src.stop(t0 + 0.4);
      const o = cc.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(90, t0); o.frequency.exponentialRampToValueAtTime(45, t0 + 0.2);
      const go = cc.createGain(); go.gain.setValueAtTime(0.0001, t0); go.gain.exponentialRampToValueAtTime(0.2 * forca + 0.05, t0 + 0.01); go.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
      o.connect(go).connect(saida); o.start(t0); o.stop(t0 + 0.3);
    });
  }

  // bipe do rádio antes de a torre falar
  function radio() {
    umaVez((cc, saida) => {
      const t0 = cc.currentTime;
      [0, 0.11].forEach((d, k) => {
        const o = cc.createOscillator(); o.type = 'sine'; o.frequency.value = k ? 1320 : 990;
        const g = cc.createGain(); g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.08, t0 + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.09);
        o.connect(g).connect(saida); o.start(t0 + d); o.stop(t0 + d + 0.12);
      });
    });
  }

  function pausar(sim) {
    mudo = sim;
    if (!n || !c) return;
    n.mestre.gain.setTargetAtTime(sim ? 0.0001 : 1, c.currentTime, 0.08);
  }

  function desligar() {
    if (!n || !c) { n = null; return; }
    const nos = n; n = null;
    try { nos.mestre.gain.setTargetAtTime(0.0001, c.currentTime, 0.05); } catch { /* nada */ }
    setTimeout(() => {
      nos.fontes.forEach((f) => { try { f.stop(); } catch { /* já parou */ } });
      try { nos.mestre.disconnect(); } catch { /* nada */ }
    }, 250);
  }

  return { ligar, atualizar, toque, radio, pausar, desligar, ligado: () => !!n };
}
