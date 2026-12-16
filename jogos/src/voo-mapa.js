// O mapa do Arquipélago Azul em 2D, no estilo do desenho: mar azul, ilhas verdes com a borda de
// areia, montanhas, neve no Pico do Condor, rio, lagoa, estradas e plantações. O fundo é desenhado
// uma vez só (aos poucos, sem travar) e depois serve para o mapa grande e para o minimapa.
import * as mundo from './voo-mundo.js';

const RAD = Math.PI / 180;
const M_POR_PX = 62.5; // o fundo tem 640 × 400 pixels para 40 × 25 km
const LW = Math.round((mundo.MAPA.x1 - mundo.MAPA.x0) / M_POR_PX);
const LH = Math.round((mundo.MAPA.z1 - mundo.MAPA.z0) / M_POR_PX);
let FUNDO = null; let PROMESSA = null;

const COR = {
  mar: [44, 124, 207], mar2: [58, 140, 216], raso: [92, 176, 226], areia: [240, 220, 160], grama: [140, 197, 106], grama2: [122, 182, 92],
  mato: [96, 160, 80], morro: [168, 152, 124], rocha: [150, 140, 128], neve: [248, 250, 255], agua: [96, 178, 240], estrada: [236, 226, 196],
  campos: [[226, 201, 90], [170, 210, 100], [214, 160, 90], [130, 180, 80]], pista: [62, 64, 72], terra: [176, 136, 92],
};

function corEm(x, z) {
  const h = mundo.altura(x, z);
  const nv = mundo.nivelAgua(x, z);
  if (h < nv) {
    if (nv > 0.5) return COR.agua;
    return h > -6 ? COR.raso : h > -22 ? COR.mar2 : COR.mar; // mais claro perto da praia
  }
  if (h < 3) return COR.areia;
  const s = mundo.superficie(x, z, h);
  if (s === 'pista' || s === 'asfalto') return COR.pista;
  if (s === 'terra') return COR.terra;
  if (mundo.distEstrada(x, z) < 22) return COR.estrada;
  const pl = mundo.plantacao(x, z);
  if (pl >= 0) return COR.campos[pl];
  if (h > 980) return COR.neve;
  if (h > 600) return COR.rocha;
  if (h > 300) return COR.morro;
  const mt = mundo.mato(x, z);
  if (mt > 0.62 && h > 6) return COR.mato;
  return (Math.floor(x / 700) + Math.floor(z / 700)) % 2 ? COR.grama : COR.grama2;
}

// Desenha o fundo aos poucos (algumas linhas por vez), devolvendo uma promessa com o canvas.
export function prepararFundo() {
  if (FUNDO) return Promise.resolve(FUNDO);
  if (PROMESSA) return PROMESSA;
  PROMESSA = new Promise((resolve) => {
    const c = document.createElement('canvas');
    c.width = LW; c.height = LH;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(LW, LH);
    let j = 0;
    const linhas = () => {
      const t0 = performance.now();
      while (j < LH && performance.now() - t0 < 12) {
        for (let i = 0; i < LW; i++) {
          const x = mundo.MAPA.x0 + (i + 0.5) * M_POR_PX; const z = mundo.MAPA.z0 + (j + 0.5) * M_POR_PX;
          const cor = corEm(x, z);
          const o = (j * LW + i) * 4;
          img.data[o] = cor[0]; img.data[o + 1] = cor[1]; img.data[o + 2] = cor[2]; img.data[o + 3] = 255;
        }
        j++;
      }
      if (j < LH) { setTimeout(linhas, 0); return; }
      ctx.putImageData(img, 0, 0);
      // sombra suave nas montanhas (luz vindo do noroeste)
      ctx.globalCompositeOperation = 'multiply';
      for (const I of mundo.ILHAS) for (const m of I.morros) {
        if (m.h < 250 || m.plato) continue;
        const px = (m.x - mundo.MAPA.x0) / M_POR_PX; const pz = (m.z - mundo.MAPA.z0) / M_POR_PX; const r = (m.r * 1.2) / M_POR_PX;
        const g = ctx.createRadialGradient(px + r * 0.35, pz + r * 0.35, 0, px + r * 0.35, pz + r * 0.35, r);
        g.addColorStop(0, 'rgba(120,100,90,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px + r * 0.35, pz + r * 0.35, r, 0, 7); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      // ondinhas no mar, como no desenho
      ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1;
      for (let y = 30; y < LH; y += 70) { ctx.beginPath(); for (let x = 0; x <= LW; x += 10) ctx.lineTo(x, y + Math.sin(x * 0.03 + y) * 3); ctx.stroke(); }
      FUNDO = c;
      resolve(c);
    };
    linhas();
  });
  return PROMESSA;
}
export const fundoPronto = () => FUNDO;

// Do mundo para o fundo (pixels).
const px = (x) => (x - mundo.MAPA.x0) / M_POR_PX;
const pz = (z) => (z - mundo.MAPA.z0) / M_POR_PX;

function setinha(ctx, x, y, ang, tam, cor = '#e8453c') {
  // o Sabiá visto de cima, apontando na proa
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(tam / 20, tam / 20);
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 4;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1d2433'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -11); ctx.lineTo(2.2, -6); ctx.lineTo(2.2, -3); ctx.lineTo(11, -2); ctx.lineTo(11, 1.5); ctx.lineTo(2, 1.5); ctx.lineTo(1.4, 7);
  ctx.lineTo(4.5, 8.5); ctx.lineTo(4.5, 10.5); ctx.lineTo(-4.5, 10.5); ctx.lineTo(-4.5, 8.5); ctx.lineTo(-1.4, 7); ctx.lineTo(-2, 1.5); ctx.lineTo(-11, 1.5); ctx.lineTo(-11, -2); ctx.lineTo(-2.2, -3); ctx.lineTo(-2.2, -6);
  ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0; ctx.stroke();
  ctx.fillStyle = cor; ctx.fillRect(-11, -2, 2.4, 3.5); ctx.fillRect(8.6, -2, 2.4, 3.5);
  ctx.restore();
}

function pistaNoMapa(ctx, ap, escala, larg) {
  const [a, b] = mundo.cabeceiras(ap);
  ctx.strokeStyle = ap.pista.piso === 'terra' ? '#8a6a44' : '#33363e'; ctx.lineWidth = larg; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(px(a.x) * escala, pz(a.z) * escala); ctx.lineTo(px(b.x) * escala, pz(b.z) * escala); ctx.stroke();
}

function rotulo(ctx, texto, x, y, { tam = 13, cor = '#fff', fundo = 'rgba(20,30,60,.55)', alinhar = 'left' } = {}) {
  ctx.font = `800 ${tam}px -apple-system, "Segoe UI", Roboto, sans-serif`;
  const w = ctx.measureText(texto).width;
  // sem sair pela borda do mapa
  const largura = ctx.canvas.width / (ctx.getTransform().a || 1);
  const x0 = Math.max(5, Math.min(largura - w - 6, alinhar === 'center' ? x - w / 2 : x));
  ctx.fillStyle = fundo;
  const r = tam * 0.55; const h = tam * 1.45;
  ctx.beginPath(); ctx.roundRect(x0 - 5, y - h / 2, w + 10, h, r); ctx.fill();
  ctx.fillStyle = cor; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillText(texto, x0, y + 0.5);
}

// Seta do norte com o N vermelho.
export function setaNorte(ctx, x, y, r, ang = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8453c'; ctx.beginPath(); ctx.moveTo(0, -r * 0.82); ctx.lineTo(r * 0.3, 0); ctx.lineTo(-r * 0.3, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4b5263'; ctx.beginPath(); ctx.moveTo(0, r * 0.82); ctx.lineTo(r * 0.3, 0); ctx.lineTo(-r * 0.3, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.translate(x, y);
  const nx = Math.sin(ang) * (r + 9); const ny = -Math.cos(ang) * (r + 9);
  ctx.font = `900 ${Math.round(r * 0.9 + 4)}px -apple-system, "Segoe UI", Roboto, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.strokeText('N', nx, ny);
  ctx.fillStyle = '#ff5a4f'; ctx.fillText('N', nx, ny);
  ctx.restore();
}

const ICONE_AP = { 'ilha-azul': '✈', serra: '⛰', fazenda: '🌾', hidro: '🌊' };

// ---------- Mapa grande ----------
// av: { x, z, proa }; destino: id do aeroporto escolhido (rota tracejada até ele)
export function desenharMapa(ctx, W, H, { av, destino = null, alcance = 0 }) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = `rgb(${COR.mar})`; ctx.fillRect(0, 0, W, H);
  const escala = Math.min(W / LW, H / LH);
  const ox = (W - LW * escala) / 2; const oy = (H - LH * escala) / 2;
  ctx.save(); ctx.translate(ox, oy);
  if (FUNDO) { ctx.imageSmoothingEnabled = true; ctx.drawImage(FUNDO, 0, 0, LW * escala, LH * escala); }
  // pistas
  for (const ap of mundo.AEROPORTOS) pistaNoMapa(ctx, ap, escala, Math.max(3, 5 * escala));
  // lugares
  const t = Math.max(10, Math.min(14, 13 * escala));
  for (const l of mundo.LUGARES) {
    const x = px(l.x) * escala; const y = pz(l.z) * escala;
    const ic = { pico: '▲', vila: '🏘️', farol: '🗼', lagoa: '💧' }[l.tipo] ?? '•';
    rotulo(ctx, `${ic} ${l.nome}`, x + 6, y - 10, { tam: t - 1, fundo: 'rgba(20,30,60,.35)' });
  }
  // rota até o destino
  const dest = destino ? mundo.aeroporto(destino) : null;
  if (dest && av) {
    ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(px(av.x) * escala, pz(av.z) * escala); ctx.lineTo(px(dest.pista.x) * escala, pz(dest.pista.z) * escala); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const ap of mundo.AEROPORTOS) {
    const x = px(ap.pista.x) * escala; const y = pz(ap.pista.z) * escala;
    rotulo(ctx, `${ICONE_AP[ap.id]} ${ap.nome} · ${mundo.nomePista(ap)}`, x + 10, y + 16, { tam: t, fundo: ap.id === destino ? 'rgba(200,140,0,.9)' : 'rgba(20,30,60,.7)' });
  }
  if (av && alcance > 0) circuloAlcance(ctx, px(av.x) * escala, pz(av.z) * escala, (alcance / M_POR_PX) * escala);
  if (av) setinha(ctx, px(av.x) * escala, pz(av.z) * escala, av.proa * RAD, 26);
  ctx.restore();
  // norte e escala
  setaNorte(ctx, W - 30, 34, 14);
  const km5 = (5000 / M_POR_PX) * escala;
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(14, H - 22, km5, 4);
  ctx.fillRect(14, H - 28, 2, 10); ctx.fillRect(14 + km5 - 2, H - 28, 2, 10);
  ctx.font = '800 12px -apple-system, "Segoe UI", Roboto, sans-serif'; ctx.textBaseline = 'bottom'; ctx.textAlign = 'left';
  ctx.fillText('5 km', 14, H - 30);
}

// ---------- Minimapa ----------
// Redondo, com o avião no meio. girar: a proa fica para cima (senão, o norte). mpp: metros por pixel.
// Sem motor: até onde dá para chegar planando (um círculo tracejado em volta do avião).
function circuloAlcance(ctx, x, y, raio) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,216,74,.13)'; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]);
  ctx.beginPath(); ctx.arc(x, y, raio, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function desenharMinimapa(ctx, S, { x, z, proa, girar = true, mpp = 40, destino = null, alcance = 0 }) {
  const r = S / 2;
  ctx.clearRect(0, 0, S, S);
  ctx.save();
  ctx.beginPath(); ctx.arc(r, r, r - 1.5, 0, 7); ctx.clip();
  ctx.fillStyle = `rgb(${COR.mar})`; ctx.fillRect(0, 0, S, S);
  const ang = girar ? -proa * RAD : 0;
  ctx.translate(r, r); ctx.rotate(ang);
  const k = M_POR_PX / mpp; // pixels do minimapa por pixel do fundo
  if (FUNDO) { ctx.imageSmoothingEnabled = true; ctx.drawImage(FUNDO, -px(x) * k, -pz(z) * k, LW * k, LH * k); }
  // pistas e aeroportos (os nomes ficam de pé)
  ctx.save(); ctx.translate(-px(x) * k, -pz(z) * k);
  for (const ap of mundo.AEROPORTOS) pistaNoMapa(ctx, ap, k, Math.max(2.5, 3 * k));
  ctx.restore();
  for (const ap of mundo.AEROPORTOS) {
    let dx = (ap.pista.x - x) / mpp; let dz = (ap.pista.z - z) / mpp;
    const d = Math.hypot(dx, dz);
    const fora = d > r - 12;
    if (fora) { dx *= (r - 12) / d; dz *= (r - 12) / d; }
    // de volta para a tela, sem girar o texto
    const c = Math.cos(ang); const s = Math.sin(ang);
    const sx = dx * c - dz * s; const sy = dx * s + dz * c;
    ctx.save(); ctx.rotate(-ang);
    if (fora) {
      ctx.fillStyle = ap.id === destino ? '#ffd84a' : 'rgba(255,255,255,.9)';
      ctx.beginPath(); ctx.arc(sx, sy, 4, 0, 7); ctx.fill();
    } else rotulo(ctx, `${ICONE_AP[ap.id]} ${ap.curto}`, sx, sy - 11, { tam: 10, alinhar: 'center', fundo: ap.id === destino ? 'rgba(200,140,0,.9)' : 'rgba(20,30,60,.7)' });
    ctx.restore();
  }
  if (alcance > 0) circuloAlcance(ctx, 0, 0, alcance / mpp);
  ctx.restore();
  // o avião no meio
  setinha(ctx, r, r, girar ? 0 : proa * RAD, 18);
  // anel e o N na borda
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(r, r, r - 1.5, 0, 7); ctx.stroke();
  const an = girar ? -proa * RAD : 0;
  const nx = r + Math.sin(an) * (r - 9); const ny = r - Math.cos(an) * (r - 9);
  ctx.fillStyle = '#e8453c'; ctx.beginPath(); ctx.arc(nx, ny, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '900 11px -apple-system, "Segoe UI", Roboto, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('N', nx, ny + 0.5);
}

// ---------- Bússola em fita ----------
// A proa no meio, com N, NE, L, SE, S, SO, O, NO e os graus; um ✈ marca o aeroporto (alvo).
const CARDEAIS = { 0: 'N', 45: 'NE', 90: 'L', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' };
export function desenharFita(ctx, W, H, { proa, alvo = null }) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(20,24,40,.55)';
  ctx.beginPath(); ctx.roundRect(0, 0, W, H, H / 2); ctx.fill();
  const grausVisiveis = 100;
  const ppg = W / grausVisiveis;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(0, 0, W, H, H / 2); ctx.clip();
  const fonte = (t, p = 800) => `${p} ${t}px -apple-system, "Segoe UI", Roboto, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const ini = Math.floor((proa - grausVisiveis / 2) / 5) * 5;
  for (let g = ini; g <= proa + grausVisiveis / 2; g += 5) {
    const x = W / 2 + (g - proa) * ppg;
    const gg = ((g % 360) + 360) % 360;
    const card = CARDEAIS[gg];
    if (card) {
      ctx.font = fonte(card.length > 1 ? 12 : 15, 900);
      ctx.fillStyle = card === 'N' ? '#ff5a4f' : '#ffffff';
      ctx.fillText(card, x, H * 0.42);
    } else if (gg % 15 === 0) {
      ctx.font = fonte(10, 700); ctx.fillStyle = 'rgba(255,255,255,.75)';
      ctx.fillText(String(gg).padStart(3, '0'), x, H * 0.42);
    }
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.fillRect(x - 0.5, H - (gg % 15 === 0 ? 8 : 5), 1, gg % 15 === 0 ? 8 : 5);
  }
  // alvo: o aeroporto mais perto (ou o escolhido no mapa)
  if (alvo) {
    let dg = ((alvo.rumo - proa + 540) % 360) - 180;
    const fora = Math.abs(dg) > grausVisiveis / 2 - 6;
    dg = Math.max(-grausVisiveis / 2 + 6, Math.min(grausVisiveis / 2 - 6, dg));
    const x = W / 2 + dg * ppg;
    ctx.font = fonte(11, 900); ctx.fillStyle = '#ffd84a';
    const txt = `${fora ? (dg < 0 ? '◀ ' : '') : ''}✈ ${alvo.texto}${fora && dg > 0 ? ' ▶' : ''}`;
    const w = ctx.measureText(txt).width;
    const xx = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x));
    ctx.fillText(txt, xx, H * 0.82);
  }
  ctx.restore();
  // a proa no meio
  ctx.fillStyle = '#ffd84a';
  ctx.beginPath(); ctx.moveTo(W / 2 - 6, 0); ctx.lineTo(W / 2 + 6, 0); ctx.lineTo(W / 2, 7); ctx.closePath(); ctx.fill();
}

// ---------- Rosa dos ventos pequena ----------
// Gira conforme a câmera: o N aponta para o norte de verdade na tela.
export function desenharRosa(ctx, S, proaCamera) {
  const r = S / 2;
  ctx.clearRect(0, 0, S, S);
  ctx.save(); ctx.translate(r, r);
  ctx.fillStyle = 'rgba(20,24,40,.5)'; ctx.beginPath(); ctx.arc(0, 0, r - 1, 0, 7); ctx.fill();
  ctx.rotate(-proaCamera * RAD);
  const ponta = (ang, comp, cor) => {
    ctx.save(); ctx.rotate(ang * RAD);
    ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(0, -comp); ctx.lineTo(comp * 0.22, 0); ctx.lineTo(-comp * 0.22, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  };
  for (const a of [45, 135, 225, 315]) ponta(a, r * 0.42, 'rgba(255,255,255,.55)');
  ponta(90, r * 0.6, '#e9edf3'); ponta(180, r * 0.6, '#e9edf3'); ponta(270, r * 0.6, '#e9edf3');
  ponta(0, r * 0.62, '#e8453c');
  ctx.font = `900 ${Math.round(r * 0.36)}px -apple-system, "Segoe UI", Roboto, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const [a, t] of [[0, 'N'], [90, 'L'], [180, 'S'], [270, 'O']]) {
    const x = Math.sin(a * RAD) * r * 0.8; const y = -Math.cos(a * RAD) * r * 0.8;
    ctx.save(); ctx.translate(x, y); ctx.rotate(proaCamera * RAD);
    ctx.fillStyle = t === 'N' ? '#ff5a4f' : '#ffffff'; ctx.fillText(t, 0, 0.5);
    ctx.restore();
  }
  ctx.restore();
}

// Nome do ponto cardeal de um rumo (para textos): 0 → "norte", 95 → "leste"...
export function pontoCardeal(rumo) {
  const nomes = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'];
  return nomes[Math.round((((rumo % 360) + 360) % 360) / 45) % 8];
}
