// Sons do Céu Aberto, feitos na hora com Web Audio: o ronco do motor acompanha o RPM (cada avião com
// o seu: o Sabiá de 4 cilindros, o Gavião mais agudo e áspero, o Albatroz grave e o Condor com dois
// motores, um de cada lado, que "batem" entre si), o vento cresce com a velocidade, a buzina de estol
// toca perto do estol, o pi-pi-pi do aviso de trem, a água batendo nos flutuadores, o chiado das rodas
// (ou o respingo) no pouso, o bipe do rádio e o barulho da chuva. Tudo para de uma vez em desligar().
import { contextoDeAudio } from './som.js';

function ruido(c, segundos = 2, marrom = true) {
  const n = Math.floor(c.sampleRate * segundos);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  let u = 0;
  for (let i = 0; i < n; i++) { const r = Math.random() * 2 - 1; u = marrom ? u * 0.96 + r * 0.25 : r; d[i] = u; }
  return buf;
}

// O jeito de cada motor: explosões por volta (cilindros / 2), o filtro (mais aberto = mais agudo e
// áspero), o volume, a mistura da onda quadrada e o rpm máximo (para o volume).
export const MOTORES = {
  sabia: { explosoes: 2, filtro: [180, 0.22], vol: 1, quadrada: 0.35, rpmMax: 2700 },
  gaviao: { explosoes: 3, filtro: [260, 0.34], vol: 1.1, quadrada: 0.6, rpmMax: 2800 },
  albatroz: { explosoes: 2, filtro: [130, 0.17], vol: 1.05, quadrada: 0.25, rpmMax: 2400, grave: 0.5 },
  condor: { explosoes: 3, filtro: [160, 0.2], vol: 0.8, quadrada: 0.3, rpmMax: 2600, dois: true },
  falcao: { explosoes: 2, filtro: [200, 0.02], vol: 0, quadrada: 0, rpmMax: 15000, jato: true },
};

export function criarSomDoVoo() {
  let c = null;
  let n = null; // nós do grafo
  let mudo = false;
  let perfil = MOTORES.sabia;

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
      // segundo motor (Condor): outra serrilhada, um pouco desafinada, do outro lado
      const motor2 = c.createGain(); motor2.gain.value = 0.0001;
      const filtro2 = c.createBiquadFilter(); filtro2.type = 'lowpass'; filtro2.frequency.value = 400; filtro2.Q.value = 2;
      const o3 = c.createOscillator(); o3.type = 'sawtooth';
      const o4 = c.createOscillator(); o4.type = 'square';
      const g4 = c.createGain(); g4.gain.value = 0.3;
      o3.connect(filtro2); o4.connect(g4).connect(filtro2);
      const lados = c.createStereoPanner ? [c.createStereoPanner(), c.createStereoPanner()] : null;
      if (lados) { lados[0].pan.value = -0.35; lados[1].pan.value = 0.35; filtro2.connect(motor2).connect(lados[1]).connect(mestre); } else filtro2.connect(motor2).connect(mestre);
      // ronco grave do motor radial (Albatroz)
      const grave = c.createOscillator(); grave.type = 'triangle';
      const graveG = c.createGain(); graveG.gain.value = 0.0001;
      grave.connect(graveG).connect(mestre);
      // água batendo nos flutuadores
      const agua = c.createBufferSource(); agua.buffer = ruido(c, 2.2); agua.loop = true;
      const aguaF = c.createBiquadFilter(); aguaF.type = 'bandpass'; aguaF.frequency.value = 600; aguaF.Q.value = 0.7;
      const aguaG = c.createGain(); aguaG.gain.value = 0.0001;
      agua.connect(aguaF).connect(aguaG).connect(mestre);
      // aviso de trem: pi-pi-pi agudo
      const avisoO = c.createOscillator(); avisoO.type = 'square'; avisoO.frequency.value = 1950;
      const avisoF = c.createBiquadFilter(); avisoF.type = 'lowpass'; avisoF.frequency.value = 3000;
      const avisoG = c.createGain(); avisoG.gain.value = 0.0001;
      avisoO.connect(avisoF).connect(avisoG).connect(mestre);
      // jato: o sopro grave e largo da turbina e o assobio fininho, que sobe com a potência
      const sopro = c.createBufferSource(); sopro.buffer = ruido(c, 3); sopro.loop = true;
      const soproF = c.createBiquadFilter(); soproF.type = 'lowpass'; soproF.frequency.value = 400;
      const soproG = c.createGain(); soproG.gain.value = 0.0001;
      sopro.connect(soproF).connect(soproG).connect(mestre);
      const assobio = c.createOscillator(); assobio.type = 'sine'; assobio.frequency.value = 900;
      const assobioG = c.createGain(); assobioG.gain.value = 0.0001;
      assobio.connect(assobioG).connect(mestre);
      const fontes = [sopro, assobio, o1, o2, lfo, esc, vento, buz1, buz2, chuva, o3, o4, grave, agua, avisoO];
      fontes.forEach((f) => f.start());
      n = { mestre, motor, filtro, o1, o2, g2, lfo, escF, ventoG, ventoF, buzG, chuvaG, motor2, filtro2, o3, o4, graveG, grave, aguaG, aguaF, avisoG, soproF, soproG, assobio, assobioG, fontes };
      return true;
    } catch { n = null; return false; }
  }

  // Chamado a cada quadro com o estado do avião. rpms: um por motor (o Condor tem dois); agua: a
  // velocidade na água (m/s, o Albatroz); avisoTrem: o pi-pi-pi do trem recolhido perto do chão.
  function atualizar({ tipo = 'sabia', rpm = 0, rpms = null, velocidade = 0, estol = false, motorLigado = true, chuva = 0, agua = 0, avisoTrem = false }) {
    if (!n || !c) return;
    const vivo = contextoDeAudio(); if (vivo && vivo !== c) { n = null; if (!ligar()) return; } // faz o som voltar depois de uma interrupção
    const t = c.currentTime;
    perfil = MOTORES[tipo] ?? MOTORES.sabia;
    const r1 = rpms?.[0] ?? rpm; const r2 = rpms?.[1] ?? 0;
    const f = Math.max(8, (r1 / 60) * perfil.explosoes);
    n.o1.frequency.setTargetAtTime(f, t, 0.05);
    n.o2.frequency.setTargetAtTime(f / 2, t, 0.05);
    n.g2.gain.setTargetAtTime(perfil.quadrada, t, 0.1);
    n.lfo.frequency.setTargetAtTime(Math.max(1, (r1 / 60) * 2), t, 0.05);
    n.filtro.frequency.setTargetAtTime(perfil.filtro[0] + r1 * perfil.filtro[1], t, 0.08);
    n.escF.frequency.setTargetAtTime(150 + r1 * 0.12, t, 0.1);
    const volDe = (r) => (motorLigado && r > 100 ? (0.05 + 0.11 * Math.min(1, r / perfil.rpmMax)) * perfil.vol : Math.min(0.03, r / 20000));
    n.motor.gain.setTargetAtTime(mudo ? 0.0001 : volDe(r1), t, 0.12);
    const jt = perfil.jato && !mudo ? Math.min(1, r1 / perfil.rpmMax) : 0; const fogo = Math.max(0, (jt - 0.8) / 0.2);
    n.soproF.frequency.setTargetAtTime(220 + jt * jt * 1500 + fogo * 500, t, 0.15);
    n.soproG.gain.setTargetAtTime(0.0001 + jt * jt * 0.24 + fogo * 0.12, t, 0.15);
    n.assobio.frequency.setTargetAtTime(500 + jt * 2300, t, 0.15);
    n.assobioG.gain.setTargetAtTime(0.0001 + (jt > 0.05 ? 0.012 * (1 - fogo * 0.5) : 0), t, 0.15);
    // o segundo motor, um pouquinho mais rápido: as duas ondas "batem" (uom-uom-uom)
    const f2 = Math.max(8, (r2 / 60) * perfil.explosoes * 1.012);
    n.o3.frequency.setTargetAtTime(f2, t, 0.05);
    n.o4.frequency.setTargetAtTime(f2 / 2, t, 0.05);
    n.filtro2.frequency.setTargetAtTime(perfil.filtro[0] + r2 * perfil.filtro[1], t, 0.08);
    n.motor2.gain.setTargetAtTime(mudo || !perfil.dois ? 0.0001 : volDe(r2), t, 0.12);
    n.grave.frequency.setTargetAtTime(Math.max(6, (r1 / 60) * 0.5), t, 0.08);
    n.graveG.gain.setTargetAtTime(mudo || !perfil.grave || r1 < 100 ? 0.0001 : perfil.grave * 0.12 * Math.min(1, r1 / perfil.rpmMax), t, 0.12);
    const va = Math.min(1, agua / 20);
    n.aguaG.gain.setTargetAtTime(mudo || agua <= 0 ? 0.0001 : 0.03 + va * 0.2, t, 0.15);
    n.aguaF.frequency.setTargetAtTime(350 + va * 1100, t, 0.2);
    n.avisoG.gain.setTargetAtTime(!mudo && avisoTrem && (t * 3.5) % 1 < 0.5 ? 0.05 : 0.0001, t, 0.01);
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

  // respingo de um pouso na água (mais forte num toque firme)
  function respingo(forca = 0.5) {
    umaVez((cc, saida) => {
      const src = cc.createBufferSource(); src.buffer = ruido(cc, 1.2, true);
      const f = cc.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
      const g = cc.createGain(); const t0 = cc.currentTime;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25 + 0.4 * forca, t0 + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.1);
      src.connect(f).connect(g).connect(saida); src.start(t0); src.stop(t0 + 1.2);
    });
  }

  // o trem descendo ou subindo: um zumbido curto do motor elétrico e um "clac" no fim
  function trem() {
    umaVez((cc, saida) => {
      const t0 = cc.currentTime;
      const o = cc.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(140, t0); o.frequency.linearRampToValueAtTime(190, t0 + 1.2);
      const f = cc.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600;
      const g = cc.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.03, t0 + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.4);
      o.connect(f).connect(g).connect(saida); o.start(t0); o.stop(t0 + 1.5);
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

  return { ligar, atualizar, toque, respingo, trem, radio, pausar, desligar, ligado: () => !!n };
}
