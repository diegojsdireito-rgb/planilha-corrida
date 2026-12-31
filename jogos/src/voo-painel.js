// O painel da cabine do Céu Aberto, desenhado em 2D por cima do 3D: os seis instrumentos básicos
// (velocímetro, horizonte artificial, altímetro, coordenador de curva, direção e variômetro) e uma
// faixa com combustível, flaps, trem, RPM e a luz de estol.
import { TIPOS } from './voo.js';
const RAD = Math.PI / 180;
const fmt = (n) => (Math.round(n) + 0).toLocaleString('pt-BR');

// Onde fica cada coisa, conforme o tamanho da tela e onde estão os controles.
// mE e mD: espaço ocupado pelo manche (esquerda) e pela potência (direita), em pixels.
export function layoutPainel(W, H, { mE = 160, mD = 90, baixo = 0 } = {}) {
  if (W >= H) {
    const ph = Math.round(Math.max(112, Math.min(200, H * 0.36)));
    const faixa = 20;
    const livre = W - mE - mD;
    const d = Math.max(52, Math.min((ph - faixa - 8) * 0.98, livre / 6.25));
    const gap = (livre - 6 * d) / 7;
    const cy = H - (ph - faixa) / 2 - 2;
    const centros = Array.from({ length: 6 }, (_, k) => ({ x: mE + gap + d / 2 + k * (d + gap), y: cy }));
    return { topo: H - ph, altura: ph, d, centros, faixaY: H - ph + 13, faixaX: W / 2, deitado: true };
  }
  // em pé: duas fileiras de três acima dos controles
  const d = Math.max(60, Math.min(118, (W - 30) / 3.25));
  const faixa = 22;
  const ph = Math.round(2 * d + faixa + 22) + baixo;
  const gap = (W - 3 * d) / 4;
  const y1 = H - ph + faixa + 8 + d / 2;
  const centros = [];
  for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) centros.push({ x: gap + d / 2 + k * (d + gap), y: y1 + r * (d + 6) });
  return { topo: H - ph, altura: ph, d, centros, faixaY: H - ph + 15, faixaX: W / 2, deitado: false };
}

export function desenharPainel(ctx, W, H, info, L, { estolVisivel = true, noite = false, avisoTrem = false, tempo = 0 } = {}) {
  ctx.clearRect(0, 0, W, H);
  // moldura da cabine: o teto curvo e os montantes
  ctx.fillStyle = '#23272f';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H * 0.09);
  ctx.quadraticCurveTo(W / 2, -H * 0.015, 0, H * 0.09); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(35,39,47,.92)';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W * 0.035, 0); ctx.lineTo(W * 0.012, L.topo); ctx.lineTo(0, L.topo); ctx.fill();
  ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(W * 0.965, 0); ctx.lineTo(W * 0.988, L.topo); ctx.lineTo(W, L.topo); ctx.fill();
  // painel
  const g = ctx.createLinearGradient(0, L.topo, 0, H);
  g.addColorStop(0, noite ? '#1c1f27' : '#3a3f4a'); g.addColorStop(1, noite ? '#0c0e12' : '#1d2027');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, L.topo + 16); ctx.quadraticCurveTo(W / 2, L.topo - 14, W, L.topo + 16); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, L.topo + 16); ctx.quadraticCurveTo(W / 2, L.topo - 14, W, L.topo + 16); ctx.stroke();

  const r = L.d / 2;
  const [c1, c2, c3, c4, c5, c6] = L.centros;
  velocimetro(ctx, c1.x, c1.y, r, info.velocidade, faixasDoVelocimetro(info.tipo));
  horizonte(ctx, c2.x, c2.y, r, info.arfagem, info.inclinacao);
  altimetro(ctx, c3.x, c3.y, r, info.altitude);
  coordenador(ctx, c4.x, c4.y, r, info.taxaCurva, info.bola);
  bussola(ctx, c5.x, c5.y, r, info.rumo);
  variometro(ctx, c6.x, c6.y, r, info.vs);
  faixa(ctx, L, info, estolVisivel, avisoTrem && (tempo % 0.6) < 0.35);
  // à noite, a luz do painel: um brilho quente em cada instrumento
  if (noite) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const c of L.centros) {
      const gl = ctx.createRadialGradient(c.x, c.y - r * 0.3, r * 0.1, c.x, c.y, r * 1.05);
      gl.addColorStop(0, 'rgba(255,170,90,.16)'); gl.addColorStop(1, 'rgba(255,170,90,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(c.x, c.y, r * 1.05, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function aro(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x, y - r * 0.2, r * 0.1, x, y, r);
  g.addColorStop(0, '#1d2129'); g.addColorStop(1, '#0b0d11');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.07); ctx.strokeStyle = '#5a5f68'; ctx.stroke();
}

function texto(ctx, t, x, y, tam, cor = '#fff', peso = 700, alinhar = 'center') {
  ctx.font = `${peso} ${Math.round(tam)}px -apple-system, "Segoe UI", Roboto, sans-serif`;
  ctx.fillStyle = cor; ctx.textAlign = alinhar; ctx.textBaseline = 'middle';
  ctx.fillText(t, x, y);
}

function ponteiro(ctx, x, y, ang, comp, larg, cor = '#fff') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = cor;
  ctx.beginPath(); ctx.moveTo(-larg / 2, comp * 0.15); ctx.lineTo(-larg * 0.3, -comp); ctx.lineTo(larg * 0.3, -comp); ctx.lineTo(larg / 2, comp * 0.15); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function centro(ctx, x, y, r) { ctx.fillStyle = '#c9ccd2'; ctx.beginPath(); ctx.arc(x, y, r * 0.09, 0, Math.PI * 2); ctx.fill(); }

// ângulo a partir do topo, no sentido do relógio → ângulo do canvas
const doTopo = (a) => (a - 90) * RAD;

function arco(ctx, x, y, r, a0, a1, cor, larg) {
  ctx.strokeStyle = cor; ctx.lineWidth = larg;
  ctx.beginPath(); ctx.arc(x, y, r, doTopo(a0), doTopo(a1)); ctx.stroke();
}

// As faixas coloridas do velocímetro de cada avião: branca (flaps), verde (normal), amarela (cuidado)
// e o risco vermelho (nunca passar). O Sabiá fica como sempre foi.
export function faixasDoVelocimetro(tipo = 'sabia') {
  if (!tipo || tipo === 'sabia' || !TIPOS[tipo]) return { branca: [35, 85], verde: [45, 111], amarela: [111, 149], vermelha: 149, max: 170, numeros: [40, 60, 80, 100, 120, 140] };
  const n = TIPOS[tipo].nos;
  const max = Math.ceil((n.maxima + 21) / 10) * 10;
  const passo = max > 190 ? 40 : 20;
  if (max > 300) return { branca: [n.estolFlaps - 5, n.aprox + 40], verde: [n.estol, n.cruzeiro + 40], amarela: [n.cruzeiro + 40, n.maxima], vermelha: n.maxima, max, numeros: [100, 400] }; // jato: os do meio ficariam em cima do número grande
  const numeros = [];
  for (let k = 40; k < max - 5; k += passo) numeros.push(k);
  return { branca: [n.estolFlaps - 5, n.aprox + 22], verde: [n.estol, n.cruzeiro + 12], amarela: [n.cruzeiro + 12, n.maxima], vermelha: n.maxima, max, numeros };
}

function velocimetro(ctx, x, y, r, v, f = faixasDoVelocimetro()) {
  aro(ctx, x, y, r);
  const ang = (k) => 25 + Math.min(f.max, Math.max(0, k)) / f.max * 310;
  const ri = r * 0.84;
  arco(ctx, x, y, ri, ang(f.branca[0]), ang(f.branca[1]), '#f2f2f2', r * 0.08);
  arco(ctx, x, y, ri - r * 0.09, ang(f.verde[0]), ang(f.verde[1]), '#2fbf4f', r * 0.09);
  arco(ctx, x, y, ri - r * 0.09, ang(f.amarela[0]), ang(f.amarela[1]), '#ffd000', r * 0.09);
  ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = r * 0.05;
  const a = doTopo(ang(f.vermelha));
  ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62); ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); ctx.stroke();
  ctx.strokeStyle = '#e6e8ec';
  const fino = f.max > 300 ? 50 : f.max > 190 ? 20 : 10;
  for (let k = 0; k <= f.max - 10; k += fino) {
    const t = doTopo(ang(k)); const l = k % (fino * 2) ? 0.06 : 0.11;
    ctx.lineWidth = k % (fino * 2) ? 1 : 2;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(t) * r * 0.7, y + Math.sin(t) * r * 0.7); ctx.lineTo(x + Math.cos(t) * r * (0.7 - l), y + Math.sin(t) * r * (0.7 - l)); ctx.stroke();
  }
  for (const k of f.numeros) {
    const t = doTopo(ang(k));
    texto(ctx, String(k), x + Math.cos(t) * r * 0.46, y + Math.sin(t) * r * 0.46, r * 0.15, '#e6e8ec');
  }
  texto(ctx, 'NÓS', x, y - r * 0.2, r * 0.13, '#aab0ba');
  texto(ctx, fmt(v), x, y + r * 0.36, r * 0.2, '#9ff0e0', 800);
  ponteiro(ctx, x, y, ang(v) * RAD, r * 0.8, r * 0.1);
  centro(ctx, x, y, r);
}

function horizonte(ctx, x, y, r, arf, inc) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r * 0.97, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y); ctx.rotate(-inc * RAD);
  const px = r / 28; // pixels por grau
  const dy = Math.max(-r * 1.4, Math.min(r * 1.4, arf * px));
  ctx.fillStyle = '#3e8fe0'; ctx.fillRect(-r * 2, -r * 3 + dy, r * 4, r * 3);
  ctx.fillStyle = '#9a6435'; ctx.fillRect(-r * 2, dy, r * 4, r * 3);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, r * 0.04);
  ctx.beginPath(); ctx.moveTo(-r * 2, dy); ctx.lineTo(r * 2, dy); ctx.stroke();
  ctx.lineWidth = Math.max(1, r * 0.025);
  for (let k = -30; k <= 30; k += 5) {
    if (!k) continue;
    const yy = dy - k * px; const w = k % 10 ? r * 0.18 : r * 0.36;
    ctx.beginPath(); ctx.moveTo(-w / 2, yy); ctx.lineTo(w / 2, yy); ctx.stroke();
  }
  ctx.restore();
  // escala de inclinação e o aviãozinho fixo
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, r * 0.035);
  for (const a of [-60, -30, -20, -10, 10, 20, 30, 60]) {
    const t = doTopo(a);
    const l = Math.abs(a) % 30 ? 0.08 : 0.14;
    ctx.beginPath(); ctx.moveTo(Math.cos(t) * r * 0.95, Math.sin(t) * r * 0.95); ctx.lineTo(Math.cos(t) * r * (0.95 - l), Math.sin(t) * r * (0.95 - l)); ctx.stroke();
  }
  ctx.rotate(-inc * RAD);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -r * 0.92); ctx.lineTo(-r * 0.07, -r * 0.8); ctx.lineTo(r * 0.07, -r * 0.8); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#ffb000'; ctx.lineWidth = Math.max(3, r * 0.08); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x - r * 0.56, y); ctx.lineTo(x - r * 0.18, y); ctx.lineTo(x, y + r * 0.13); ctx.lineTo(x + r * 0.18, y); ctx.lineTo(x + r * 0.56, y); ctx.stroke();
  ctx.fillStyle = '#ffb000'; ctx.beginPath(); ctx.arc(x, y, r * 0.05, 0, Math.PI * 2); ctx.fill();
  ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.lineWidth = Math.max(2, r * 0.07); ctx.strokeStyle = '#5a5f68'; ctx.stroke();
}

function altimetro(ctx, x, y, r, alt) {
  aro(ctx, x, y, r);
  ctx.strokeStyle = '#e6e8ec';
  for (let k = 0; k < 50; k++) {
    const t = doTopo(k * 7.2); const l = k % 5 ? 0.07 : 0.14;
    ctx.lineWidth = k % 5 ? 1 : 2;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(t) * r * 0.9, y + Math.sin(t) * r * 0.9); ctx.lineTo(x + Math.cos(t) * r * (0.9 - l), y + Math.sin(t) * r * (0.9 - l)); ctx.stroke();
  }
  for (let k = 0; k < 10; k++) { const t = doTopo(k * 36); texto(ctx, String(k), x + Math.cos(t) * r * 0.62, y + Math.sin(t) * r * 0.62, r * 0.2, '#fff'); }
  const a = Math.max(0, alt);
  texto(ctx, `${fmt(a)} pés`, x, y + r * 0.42, r * 0.17, '#9ff0e0', 800);
  ponteiro(ctx, x, y, ((a % 10000) / 10000) * Math.PI * 2, r * 0.45, r * 0.16, '#d9dde3');
  ponteiro(ctx, x, y, ((a % 1000) / 1000) * Math.PI * 2, r * 0.82, r * 0.09);
  centro(ctx, x, y, r);
}

function coordenador(ctx, x, y, r, taxa, bola) {
  aro(ctx, x, y, r);
  texto(ctx, 'CURVA', x, y - r * 0.55, r * 0.15, '#aab0ba');
  texto(ctx, 'E', x - r * 0.7, y + r * 0.3, r * 0.15, '#aab0ba'); texto(ctx, 'D', x + r * 0.7, y + r * 0.3, r * 0.15, '#aab0ba');
  // marcas da curva padrão (3°/s)
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, r * 0.05);
  for (const a of [-90, 90, -70, 70]) {
    const t = doTopo(a);
    ctx.beginPath(); ctx.moveTo(x + Math.cos(t) * r * 0.92, y + Math.sin(t) * r * 0.92); ctx.lineTo(x + Math.cos(t) * r * 0.78, y + Math.sin(t) * r * 0.78); ctx.stroke();
  }
  const inc = Math.max(-35, Math.min(35, (taxa / 3) * 20));
  ctx.save(); ctx.translate(x, y); ctx.rotate(inc * RAD);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(3, r * 0.08); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-r * 0.7, 0); ctx.lineTo(r * 0.7, 0); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -r * 0.12); ctx.lineTo(0, -r * 0.26); ctx.stroke();
  ctx.restore(); ctx.lineCap = 'butt';
  // tubo com a bolinha
  const tw = r * 1.05; const th = r * 0.24; const ty = y + r * 0.5;
  ctx.fillStyle = '#d8d3c4';
  ctx.beginPath(); ctx.roundRect(x - tw / 2, ty - th / 2, tw, th, th / 2); ctx.fill();
  ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x - th * 0.6, ty - th / 2); ctx.lineTo(x - th * 0.6, ty + th / 2); ctx.moveTo(x + th * 0.6, ty - th / 2); ctx.lineTo(x + th * 0.6, ty + th / 2); ctx.stroke();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(x + bola * (tw / 2 - th / 2), ty, th * 0.42, 0, Math.PI * 2); ctx.fill();
}

function bussola(ctx, x, y, r, rumo) {
  aro(ctx, x, y, r);
  ctx.save(); ctx.translate(x, y); ctx.rotate(-rumo * RAD);
  ctx.strokeStyle = '#e6e8ec';
  for (let k = 0; k < 72; k++) {
    const t = doTopo(k * 5); const l = k % 2 ? 0.07 : 0.13;
    ctx.lineWidth = k % 2 ? 1 : 2;
    ctx.beginPath(); ctx.moveTo(Math.cos(t) * r * 0.9, Math.sin(t) * r * 0.9); ctx.lineTo(Math.cos(t) * r * (0.9 - l), Math.sin(t) * r * (0.9 - l)); ctx.stroke();
  }
  const rotulos = { 0: 'N', 90: 'L', 180: 'S', 270: 'O' };
  for (let a = 0; a < 360; a += 30) {
    const t = doTopo(a);
    ctx.save(); ctx.translate(Math.cos(t) * r * 0.62, Math.sin(t) * r * 0.62); ctx.rotate(a * RAD);
    texto(ctx, rotulos[a] ?? String(a / 10), 0, 0, r * (rotulos[a] ? 0.22 : 0.17), rotulos[a] ? '#ffd27a' : '#fff', 800);
    ctx.restore();
  }
  ctx.restore();
  // avião fixo e marca da proa
  ctx.fillStyle = '#ffb000';
  ctx.beginPath(); ctx.moveTo(x, y - r * 0.3); ctx.lineTo(x + r * 0.18, y + r * 0.22); ctx.lineTo(x, y + r * 0.12); ctx.lineTo(x - r * 0.18, y + r * 0.22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.moveTo(x, y - r * 0.9); ctx.lineTo(x - r * 0.07, y - r * 1.02); ctx.lineTo(x + r * 0.07, y - r * 1.02); ctx.fill();
  texto(ctx, `${String(Math.round(rumo) % 360).padStart(3, '0')}°`, x, y + r * 0.46, r * 0.17, '#9ff0e0', 800);
}

function variometro(ctx, x, y, r, vs) {
  aro(ctx, x, y, r);
  const ang = (v) => -90 + (Math.max(-2000, Math.min(2000, v)) / 2000) * 170;
  ctx.strokeStyle = '#e6e8ec';
  for (let v = -2000; v <= 2000; v += 100) {
    const t = doTopo(ang(v)); const l = v % 500 ? 0.07 : 0.14;
    ctx.lineWidth = v % 500 ? 1 : 2;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(t) * r * 0.9, y + Math.sin(t) * r * 0.9); ctx.lineTo(x + Math.cos(t) * r * (0.9 - l), y + Math.sin(t) * r * (0.9 - l)); ctx.stroke();
  }
  for (const v of [0, 500, 1000, 1500, -500, -1000, -1500]) {
    const t = doTopo(ang(v));
    texto(ctx, String(Math.abs(v / 100)), x + Math.cos(t) * r * 0.6, y + Math.sin(t) * r * 0.6, r * 0.17, '#fff');
  }
  texto(ctx, 'SOBE', x + r * 0.08, y - r * 0.32, r * 0.13, '#aab0ba');
  texto(ctx, 'DESCE', x + r * 0.08, y + r * 0.32, r * 0.13, '#aab0ba');
  const v = Math.round(vs / 10) * 10 + 0;
  texto(ctx, `${v > 0 ? '+' : ''}${fmt(v)}`, x + r * 0.42, y, r * 0.16, '#9ff0e0', 800);
  ponteiro(ctx, x, y, ang(vs) * RAD, r * 0.82, r * 0.09);
  centro(ctx, x, y, r);
}

function faixa(ctx, L, info, estolVisivel, piscaTrem = false) {
  const y = L.faixaY;
  const tam = L.deitado ? 11 : 12;
  const itens = [];
  const comb = Math.max(0, Math.min(1, info.combustivel));
  itens.push({ t: 'COMBUSTÍVEL', barra: comb, cor: comb < 0.15 ? '#ff5a4a' : comb < 0.3 ? '#ffd000' : '#2fbf4f' });
  itens.push({ t: `FLAPS ${Math.round(info.flaps)}°` });
  const S = TIPOS[info.tipo] ?? TIPOS.sabia;
  // o trem: fixo (Sabiá e Gavião), flutuadores (Albatroz) ou retrátil (Condor), com as três luzes
  if (S.flutuadores) itens.push({ t: 'FLUTUADORES', fixo: true });
  else if (!S.tremRetratil) itens.push({ t: 'TREM ▼ ●●●', fixo: true });
  else {
    const tr = info.trem ?? 1;
    const t = tr >= 0.99 ? 'TREM ▼ ●●●' : tr <= 0.01 ? 'TREM ▲ ○○○' : 'TREM ◆ ●○●';
    itens.push({ t, corTexto: piscaTrem ? '#ff5a4a' : tr >= 0.99 ? '#5be37d' : tr <= 0.01 ? '#cfd5dd' : '#ffd000' });
  }
  const rpms = info.rpms ?? [info.rpm];
  itens.push({ t: S.jato ? `TURBINA ${Math.min(100, Math.round((rpms[0] / S.rpmMax) * 100))}%` : `RPM ${rpms.map((x) => fmt(Math.round(x / 10) * 10)).join(' | ')}` });
  itens.push({ t: `TRIM ${info.trim > 0.02 ? '▲' : info.trim < -0.02 ? '▼' : '•'}` });
  let sep = 16;
  const luz = 54;
  const medir = () => {
    ctx.font = `700 ${tam}px -apple-system, "Segoe UI", Roboto, sans-serif`;
    const l = itens.map((i) => ctx.measureText(i.t).width + (i.barra !== undefined ? 46 : 0));
    return [l, l.reduce((a, b) => a + b, 0) + sep * (itens.length - 1) + luz + sep];
  };
  let [larg, total] = medir();
  // tela estreita (celular em pé): encurta os nomes e tira o trem, que é fixo mesmo
  if (total > L.faixaX * 2 - 16) {
    itens[0].t = 'COMB.'; sep = 10; if (S.jato) itens[itens.length - 2].t = itens[itens.length - 2].t.replace('TURBINA', 'TURB.');
    if (itens[2].fixo) itens.splice(2, 1); else itens[2].t = itens[2].t.replace('TREM ', '');
    if (rpms.length > 1) itens[itens.length - 2].t = `RPM ${rpms.map((x) => fmt(Math.round(x / 100) * 100)).join('|')}`;
    [larg, total] = medir();
  }
  let x = L.faixaX - total / 2;
  itens.forEach((i, k) => {
    texto(ctx, i.t, x, y, tam, i.corTexto ?? '#cfd5dd', 700, 'left');
    if (i.barra !== undefined) {
      const bx = x + larg[k] - 40;
      ctx.fillStyle = '#15181d'; ctx.beginPath(); ctx.roundRect(bx, y - 4, 38, 8, 4); ctx.fill();
      ctx.fillStyle = i.cor; ctx.beginPath(); ctx.roundRect(bx, y - 4, Math.max(4, 38 * i.barra), 8, 4); ctx.fill();
    }
    x += larg[k] + sep;
  });
  // luz de estol
  const acesa = estolVisivel && info.estol;
  ctx.fillStyle = acesa ? '#ff3b30' : '#3b2a2a';
  ctx.beginPath(); ctx.roundRect(x, y - 8, luz, 16, 5); ctx.fill();
  texto(ctx, 'ESTOL', x + luz / 2, y + 0.5, tam - 1, acesa ? '#fff' : '#7a5a5a', 800);
}
