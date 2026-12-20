// Desenhos do Squishy de Cera no canvas: o squishy (corpo, carinha e detalhes), as camadas de
// cera (com brilho de molhado, glitter, perolado, neon, arco-íris e a que brilha no escuro),
// os pingos que endurecem, miniaturas para a estante e as panelinhas dos botões (SVG).
import * as cr from '../cera.js';

// ---------- Cores ----------
const cacheCor = new Map();
export function rgb(hex) {
  if (cacheCor.has(hex)) return cacheCor.get(hex);
  const h = hex.replace('#', '');
  const v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  cacheCor.set(hex, v);
  return v;
}
export function misturar(a, b, t) {
  const x = rgb(a); const y = rgb(b);
  const c = x.map((v, k) => Math.round(v + (y[k] - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
export const clarear = (c, t) => misturar(c, '#ffffff', t);
export const escurecer = (c, t) => misturar(c, '#1a1020', t);
const NOITE = '#0c0f26';
const ARCOIRIS = ['#ff4d6d', '#ff9a3c', '#ffd84a', '#5fd38a', '#4aa8ff', '#a477f2'];

// ---------- Caminhos ----------
export function caminho(ctx, f, R) {
  const p = f.pts;
  ctx.moveTo(p[0][0] * R, p[0][1] * R);
  for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0] * R, p[i][1] * R);
  ctx.closePath();
}

// borda ondulada do corte de um mergulho pela metade (cada camada tem a sua onda)
function recorte(ctx, camada, R, k) {
  const L = 4 * R;
  if (camada.m === 'g') {
    ctx.rect(-L, -L, 2 * L, 2 * L);
    const r = (camada.r ?? 0) * R;
    if (r > 0.5) {
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const rr = r + Math.sin(a * 5 + k * 1.7) * R * 0.018;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
    }
    return;
  }
  const [dx, dy] = cr.direcao(camada.a ?? 0);
  const ex = -dy; const ey = dx;
  const h = (camada.h ?? -9) * R;
  const N = 20;
  for (let i = 0; i <= N; i++) {
    const s = -L + (2 * L * i) / N;
    const onda = Math.sin(s / R * 7 + k * 2.3) * R * 0.022 + Math.sin(s / R * 13 + k) * R * 0.01;
    const x = dx * (h + onda) + ex * s; const y = dy * (h + onda) + ey * s;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.lineTo(dx * (h + L) + ex * L, dy * (h + L) + ey * L);
  ctx.lineTo(dx * (h + L) - ex * L, dy * (h + L) - ey * L);
  ctx.closePath();
}

// ---------- O squishy ----------
const DETALHES = {
  pao(ctx) {
    const g = ctx.createLinearGradient(0, -0.8, 0, 0.1);
    g.addColorStop(0, '#c9772f'); g.addColorStop(1, 'rgba(232,160,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -0.25, 1, 0.6, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(160,90,40,.45)'; ctx.lineWidth = 0.05; ctx.lineCap = 'round';
    for (const x of [-0.45, 0, 0.45]) { ctx.beginPath(); ctx.moveTo(x - 0.12, -0.55); ctx.quadraticCurveTo(x, -0.62, x + 0.12, -0.5); ctx.stroke(); }
    return { y: 0.18 };
  },
  gato(ctx) {
    ctx.fillStyle = '#ff9fc0';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.7, -0.3); ctx.lineTo(s * 0.62, -0.78); ctx.lineTo(s * 0.34, -0.55); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = 'rgba(120,70,90,.5)'; ctx.lineWidth = 0.025; ctx.lineCap = 'round';
    for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.5, 0.36 + k * 0.06); ctx.lineTo(s * 0.82, 0.32 + k * 0.1); ctx.stroke(); }
    return { y: 0.18, boca: 'w' };
  },
  morango(ctx) {
    ctx.fillStyle = '#ffe79a';
    const sem = [[-0.5, -0.1], [0, -0.25], [0.5, -0.1], [-0.25, 0.5], [0.25, 0.5], [-0.6, 0.3], [0.6, 0.3], [0, 0.72], [-0.15, 0.25], [0.32, 0.12], [-0.38, 0.12]];
    for (const [x, y] of sem) { ctx.beginPath(); ctx.ellipse(x, y + 0.05, 0.035, 0.055, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#4cc46a';
    ctx.beginPath(); ctx.moveTo(-0.6, -0.86);
    for (let k = 0; k <= 6; k++) { const x = -0.6 + k * 0.2; ctx.lineTo(x, k % 2 ? -0.52 : -0.9); }
    ctx.lineTo(0.6, -1); ctx.lineTo(-0.6, -1); ctx.closePath(); ctx.fill();
    return { y: 0.12 };
  },
  nuvem() { return { y: 0.14 }; },
  urso(ctx) {
    ctx.fillStyle = '#f3c9a5';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 0.62, -0.6, 0.16, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(0, 0.42, 0.32, 0.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a3524'; ctx.beginPath(); ctx.ellipse(0, 0.33, 0.09, 0.065, 0, 0, Math.PI * 2); ctx.fill();
    return { y: 0.1, boca: 'urso' };
  },
  sorvete(ctx) {
    ctx.fillStyle = '#f0b86a'; ctx.beginPath(); ctx.moveTo(-0.66, 0.16); ctx.lineTo(0.66, 0.16); ctx.lineTo(0, 1.2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(170,100,40,.55)'; ctx.lineWidth = 0.035;
    for (let k = -4; k <= 4; k++) { ctx.beginPath(); ctx.moveTo(k * 0.2 - 0.4, 0.16); ctx.lineTo(k * 0.2 + 0.3, 1.2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(k * 0.2 + 0.4, 0.16); ctx.lineTo(k * 0.2 - 0.3, 1.2); ctx.stroke(); }
    ctx.fillStyle = '#ffb3d1'; ctx.beginPath(); ctx.moveTo(-0.86, -0.1);
    for (let k = 0; k <= 8; k++) { const x = -0.86 + k * 0.215; ctx.quadraticCurveTo(x - 0.1, 0.38 + (k % 2) * 0.08, x, 0.16); }
    ctx.lineTo(0.86, -0.4); ctx.lineTo(-0.86, -0.4); ctx.closePath(); ctx.fill();
    const cores = ['#ff5a7a', '#5ab8ff', '#ffe066', '#7ee08a', '#fff'];
    [[-0.5, -0.6], [0.4, -0.7], [0.1, -0.85], [-0.2, -0.45], [0.6, -0.35], [-0.65, -0.25]].forEach(([x, y], k) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(k * 1.1); ctx.fillStyle = cores[k % cores.length]; ctx.fillRect(-0.06, -0.018, 0.12, 0.036); ctx.restore();
    });
    return { y: -0.2 };
  },
  coracao() { return { y: 0.05 }; },
  donut(ctx) {
    ctx.fillStyle = '#ff9cc4'; ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; const r = 0.78 + Math.sin(a * 7) * 0.05; const x = Math.cos(a) * r; const y = Math.sin(a) * r * 0.82; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.fill();
    const cores = ['#ffffff', '#5ab8ff', '#ffe066', '#7ee08a', '#b48bff'];
    for (let k = 0; k < 16; k++) {
      const a = k * 2.4; const r = 0.42 + (k % 3) * 0.12;
      ctx.save(); ctx.translate(Math.cos(a) * r, Math.sin(a) * r * 0.82); ctx.rotate(a * 1.7); ctx.fillStyle = cores[k % cores.length]; ctx.fillRect(-0.055, -0.016, 0.11, 0.032); ctx.restore();
    }
    const g = ctx.createRadialGradient(0, -0.05, 0.02, 0, 0, 0.26);
    g.addColorStop(0, '#8a5a30'); g.addColorStop(1, '#d9a160');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 0.24, 0.19, 0, 0, Math.PI * 2); ctx.fill();
    return { y: 0.05, dx: 0.46, bocaY: 0.42 };
  },
  abacate(ctx) {
    ctx.fillStyle = '#e8f5a6'; ctx.beginPath(); ctx.ellipse(0, 0.22, 0.66, 0.62, 0, 0, Math.PI * 2); ctx.ellipse(0, -0.4, 0.4, 0.46, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(-0.08, 0.28, 0.02, 0, 0.36, 0.32);
    g.addColorStop(0, '#c58a5a'); g.addColorStop(1, '#7d4a28');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0.38, 0.3, 0, Math.PI * 2); ctx.fill();
    return { y: -0.28, tam: 0.8, bocaY: -0.12 };
  },
  coelho(ctx) {
    ctx.fillStyle = '#ffc1d8';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 0.36, -0.62, 0.1, 0.34, 0, 0, Math.PI * 2); ctx.fill(); }
    return { y: 0.3 };
  },
};

function rosto(ctx, d, feliz) {
  const y = d.y ?? 0.1; const dx = d.dx ?? 0.3; const t = d.tam ?? 1;
  ctx.fillStyle = 'rgba(255,120,150,.45)';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * (dx + 0.14 * t), y + 0.16 * t, 0.11 * t, 0.065 * t, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#2a1c22'; ctx.strokeStyle = '#2a1c22'; ctx.lineWidth = 0.045 * t; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    if (feliz) { ctx.beginPath(); ctx.arc(s * dx, y + 0.03 * t, 0.075 * t, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); continue; }
    ctx.beginPath(); ctx.ellipse(s * dx, y, 0.075 * t, 0.095 * t, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * dx - 0.025 * t, y - 0.035 * t, 0.028 * t, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#2a1c22';
  }
  const by = d.bocaY ?? y + 0.13 * t;
  ctx.lineWidth = 0.035 * t; ctx.beginPath();
  if (d.boca === 'w') { ctx.moveTo(-0.09 * t, by); ctx.quadraticCurveTo(-0.045 * t, by + 0.07 * t, 0, by); ctx.quadraticCurveTo(0.045 * t, by + 0.07 * t, 0.09 * t, by); }
  else if (d.boca === 'urso') { ctx.moveTo(-0.08, by + 0.12); ctx.quadraticCurveTo(0, by + 0.2, 0.08, by + 0.12); }
  else ctx.arc(0, by - 0.02 * t, (feliz ? 0.08 : 0.06) * t, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

export function desenharCorpo(ctx, sqId, R, { feliz = false, escuro = false } = {}) {
  const sq = cr.squishyPorId(sqId); const f = cr.forma(sqId);
  ctx.save();
  ctx.beginPath(); caminho(ctx, f, R);
  const g = ctx.createRadialGradient(-0.3 * R, -0.4 * R, 0.05 * R, 0, 0, 1.25 * R);
  g.addColorStop(0, clarear(sq.cor, 0.45)); g.addColorStop(0.55, sq.cor); g.addColorStop(1, sq.cor2);
  ctx.fillStyle = g; ctx.fill();
  ctx.clip();
  ctx.save();
  ctx.scale(R * f.escala, R * f.escala); ctx.translate(f.desloc[0], f.desloc[1]);
  const d = DETALHES[sqId]?.(ctx) ?? { y: 0.1 };
  rosto(ctx, d, feliz);
  ctx.restore();
  // brilho macio de squishy
  const b = ctx.createRadialGradient(-0.38 * R, -0.5 * R, 0, -0.38 * R, -0.5 * R, 0.5 * R);
  b.addColorStop(0, 'rgba(255,255,255,.55)'); b.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = b; ctx.fillRect(-R, -R, 2 * R, 2 * R);
  if (escuro) { ctx.fillStyle = 'rgba(12,15,38,.78)'; ctx.fillRect(-1.5 * R, -1.5 * R, 3 * R, 3 * R); }
  ctx.restore();
}

// ---------- Camadas de cera ----------
const pontosGlitter = new WeakMap();
function glitterDe(f, camada, k, T) {
  if (pontosGlitter.has(camada)) return pontosGlitter.get(camada);
  let s = 97 + k * 31;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const r = [];
  for (let n = 0; n < 160 && r.length < 70; n++) {
    const x = rnd() * 2.4 - 1.2; const y = rnd() * 2.4 - 1.2;
    if (!cr.cobre(camada, x, y)) continue;
    if (!cr.dentroDoPoligono(f.pts, x, y) && cr.distanciaAoContorno(f.pts, x, y) > T) continue;
    r.push([x, y, rnd(), rnd()]);
  }
  pontosGlitter.set(camada, r);
  return r;
}

function estiloDaCamada(ctx, cera, R, escuro) {
  if (escuro && cera.efeito !== 'brilha') {
    const g = ctx.createRadialGradient(-0.35 * R, -0.45 * R, 0.05 * R, 0, 0, 1.7 * R);
    g.addColorStop(0, misturar(cera.cor, NOITE, 0.62)); g.addColorStop(1, misturar(cera.cor, NOITE, 0.84));
    return g;
  }
  if (cera.efeito === 'brilha' && escuro) return '#c9ff7f';
  if (cera.efeito === 'arcoiris') {
    const g = ctx.createLinearGradient(-1.3 * R, -1.1 * R, 1.3 * R, 1.1 * R);
    ARCOIRIS.forEach((c, k) => g.addColorStop(k / (ARCOIRIS.length - 1), c));
    return g;
  }
  const g = ctx.createRadialGradient(-0.35 * R, -0.45 * R, 0.05 * R, 0, 0, 1.6 * R);
  const base = cera.efeito === 'neon' ? cera.cor : cera.cor;
  g.addColorStop(0, clarear(base, cera.id === 'preta' ? 0.25 : 0.4)); g.addColorStop(0.45, base); g.addColorStop(1, escurecer(base, 0.28));
  return g;
}

// Pingo endurecido: uma gotinha comprida que sai do contorno na direção em que o squishy pingou.
function pingo(ctx, bx, by, dx, dy, len, larg) {
  const ex = -dy; const ey = dx;
  const tx = bx + dx * len; const ty = by + dy * len;
  const rb = larg * 0.95;
  ctx.moveTo(bx + ex * larg * 1.4 - dx * larg, by + ey * larg * 1.4 - dy * larg);
  ctx.quadraticCurveTo(bx + ex * larg * 0.5 + dx * len * 0.4, by + ey * larg * 0.5 + dy * len * 0.4, tx + ex * rb, ty + ey * rb);
  ctx.arc(tx, ty, rb, Math.atan2(ey, ex), Math.atan2(ey, ex) + Math.PI, true);
  ctx.quadraticCurveTo(bx - ex * larg * 0.5 + dx * len * 0.4, by - ey * larg * 0.5 + dy * len * 0.4, bx - ex * larg * 1.4 - dx * larg, by - ey * larg * 1.4 - dy * larg);
  ctx.closePath();
}

// estados[k] (opcional, só enquanto a cera está mole): { molhada: 0..1, pingo: 0..1 }
export function desenharCamadas(ctx, sqId, camadas, R, { estados = [], t = 0, escuro = false, ate = camadas.length } = {}) {
  const f = cr.forma(sqId);
  let T = 0;
  for (let k = 0; k < Math.min(ate, camadas.length); k++) {
    const c = camadas[k];
    const cera = cr.ceraPorId(c.c);
    T += c.e;
    const est = estados[k] ?? { molhada: 0, pingo: 1 };
    const estilo = estiloDaCamada(ctx, cera, R, escuro);
    const brilhaNoEscuro = escuro && cera.efeito === 'brilha';
    ctx.save();
    if (cera.efeito === 'neon' && !escuro) { ctx.shadowColor = cera.cor; ctx.shadowBlur = R * 0.22; }
    if (brilhaNoEscuro) { ctx.shadowColor = '#b6ff5a'; ctx.shadowBlur = R * 0.35; }
    // pingos: os desta camada e os das camadas de baixo, cobertos de novo por esta cera
    // (só onde esta camada cobre), cada vez mais gordinhos
    ctx.save();
    ctx.beginPath(); recorte(ctx, c, R, k); ctx.clip('evenodd');
    ctx.beginPath();
    let temPingo = false;
    let Tj = 0;
    for (let j = 0; j <= k; j++) {
      const cj = camadas[j];
      Tj += cj.e;
      if (!cj.gt?.length || cj.m === 'g') continue;
      const [dx, dy] = cr.direcao(cj.a ?? 0);
      const cresce = j === k ? est.pingo : 1;
      const extra = T - Tj;
      for (const [i, len] of cj.gt) {
        const p = f.pts[i % f.pts.length]; if (!p) continue;
        const L = len * cresce;
        if (L < 0.005) continue;
        temPingo = true;
        pingo(ctx, (p[0] + dx * (Tj - cj.e * 0.5)) * R, (p[1] + dy * (Tj - cj.e * 0.5)) * R, dx, dy, (L + cj.e * 0.5 + extra * 0.5) * R, (Math.max(0.028, cj.e * 0.95) + extra * 0.35) * R);
      }
    }
    if (temPingo) {
      // pingo com a cor cheia da cera (o degradê do corpo deixaria a pontinha escura)
      ctx.fillStyle = escuro && cera.efeito !== 'brilha' ? misturar(cera.cor, NOITE, 0.7) : cera.efeito === 'arcoiris' ? estilo : brilhaNoEscuro ? '#c9ff7f' : cera.cor;
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath(); recorte(ctx, c, R, k); ctx.clip('evenodd');
    ctx.beginPath(); caminho(ctx, f, R);
    ctx.fillStyle = estilo; ctx.strokeStyle = estilo;
    ctx.lineJoin = 'round'; ctx.lineWidth = 2 * T * R;
    ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    if (!escuro || brilhaNoEscuro) {
      if (cera.efeito === 'perola') {
        const g = ctx.createLinearGradient(-R, -R, R, R);
        g.addColorStop(0, 'rgba(255,170,220,.45)'); g.addColorStop(0.35, 'rgba(170,220,255,.4)'); g.addColorStop(0.65, 'rgba(190,255,220,.4)'); g.addColorStop(1, 'rgba(255,200,170,.45)');
        ctx.fillStyle = g; ctx.strokeStyle = g; ctx.fill(); ctx.stroke();
      }
      if (cera.efeito === 'arcoiris') {
        const g = ctx.createRadialGradient(-0.3 * R, -0.4 * R, 0.1 * R, 0, 0, 1.5 * R);
        g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(40,0,60,.25)');
        ctx.fillStyle = g; ctx.strokeStyle = g; ctx.fill(); ctx.stroke();
      }
      if (cera.efeito === 'glitter') {
        for (const [x, y, a, b] of glitterDe(f, c, k, T)) {
          const pisca = t ? 0.45 + 0.55 * Math.abs(Math.sin(t * 2.2 + a * 9)) : 0.4 + a * 0.6;
          ctx.fillStyle = b < 0.5 ? `rgba(255,255,255,${pisca})` : `rgba(255,236,160,${pisca})`;
          const s = (0.012 + b * 0.022) * R;
          ctx.beginPath(); ctx.moveTo(x * R, y * R - s * 1.8); ctx.lineTo(x * R + s * 0.5, y * R); ctx.lineTo(x * R, y * R + s * 1.8); ctx.lineTo(x * R - s * 0.5, y * R); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(x * R - s * 1.8, y * R); ctx.lineTo(x * R, y * R + s * 0.5); ctx.lineTo(x * R + s * 1.8, y * R); ctx.lineTo(x * R, y * R - s * 0.5); ctx.closePath(); ctx.fill();
        }
      }
    }
    // brilho: molhado é um reflexo forte e nítido; seco, um brilho de cetim
    if (!escuro) {
      ctx.beginPath(); caminho(ctx, f, R); ctx.clip();
      const m = est.molhada;
      const x0 = -0.4 * R; const y0 = -0.52 * R;
      const g = ctx.createRadialGradient(x0, y0, 0, x0, y0, (0.42 - m * 0.12) * R);
      g.addColorStop(0, `rgba(255,255,255,${0.2 + m * 0.6})`); g.addColorStop(0.5 + m * 0.3, `rgba(255,255,255,${0.08 + m * 0.3})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(-1.2 * R, -1.2 * R, 2.4 * R, 2.4 * R);
      if (m > 0.02) {
        ctx.fillStyle = `rgba(255,255,255,${0.75 * m})`;
        ctx.beginPath(); ctx.ellipse(-0.5 * R, -0.32 * R, 0.05 * R, 0.13 * R, 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(0.42 * R, -0.5 * R, 0.035 * R, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(0.35 * R, 0.45 * R, 0.14 * R, 0.03 * R, -0.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }
}

export function desenharSquishy(ctx, sqId, camadas, R, opts = {}) {
  desenharCorpo(ctx, sqId, R, opts);
  desenharCamadas(ctx, sqId, camadas, R, opts);
}

// Miniatura para a estante (e para os pedidos): um canvas pequeno, já pronto.
export function miniatura(sqId, camadas, px = 96, { fundo = null } = {}) {
  const cv = document.createElement('canvas');
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  cv.width = cv.height = Math.round(px * dpr);
  cv.style.width = cv.style.height = `${px}px`;
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  if (fundo) { ctx.fillStyle = fundo; ctx.fillRect(0, 0, px, px); }
  const T = cr.espessuraTotal(camadas);
  const R = (px * 0.4) / (1 + T + 0.12);
  ctx.translate(px / 2, px / 2);
  desenharSquishy(ctx, sqId, camadas, R);
  return cv;
}

// ---------- SVG: panelinha de cera e squishy para os botões ----------
let idSvg = 0;
export function panelaSvg(ceraId) {
  const c = cr.ceraPorId(ceraId);
  const id = `cp${idSvg++}`;
  let tampa = `<ellipse cx="24" cy="21" rx="16" ry="5" fill="${c.cor}"/>`;
  let defs = '';
  if (c.efeito === 'arcoiris') {
    defs = `<linearGradient id="${id}" x1="0" x2="1">${ARCOIRIS.map((x, k) => `<stop offset="${k / 5}" stop-color="${x}"/>`).join('')}</linearGradient>`;
    tampa = `<ellipse cx="24" cy="21" rx="16" ry="5" fill="url(#${id})"/>`;
  } else if (c.efeito === 'perola') {
    defs = `<linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#ffd6ef"/><stop offset=".5" stop-color="#d6ecff"/><stop offset="1" stop-color="#dcffe9"/></linearGradient>`;
    tampa = `<ellipse cx="24" cy="21" rx="16" ry="5" fill="url(#${id})"/>`;
  }
  const brilho = c.efeito === 'glitter' ? '<g fill="#fff"><circle cx="16" cy="20" r=".9"/><circle cx="27" cy="22" r=".7"/><circle cx="31" cy="19.5" r="1"/><circle cx="21" cy="22.5" r=".6"/></g>'
    : c.efeito === 'neon' ? `<ellipse cx="24" cy="21" rx="16" ry="5" fill="none" stroke="${c.cor}" stroke-width="2" opacity=".6" filter="blur(1px)"/>`
      : c.efeito === 'brilha' ? '<ellipse cx="24" cy="21" rx="12" ry="3" fill="#f4ffd9"/>' : '';
  const vapor = '<g class="cera-vapor" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".35"><path d="M18 13q-2-3 0-6"/><path d="M25 12q2-3 0-6"/><path d="M31 13q-2-3 0-6"/></g>';
  return `<svg viewBox="0 0 48 44" aria-hidden="true"><defs>${defs}</defs>${vapor}
    <path d="M6 21h36l-3 15a5 5 0 0 1-5 4H14a5 5 0 0 1-5-4Z" fill="#b8c2d1"/><path d="M6 21h36l-.6 3H6.6Z" fill="#d9e0ea"/>
    <path d="M42 23h4a1.6 1.6 0 0 1 0 3.2h-4.6" fill="#7b5a43"/>
    <ellipse cx="24" cy="21" rx="18" ry="6" fill="#8f9bb0"/>${tampa}${brilho}
    <path d="M12 30q1 5 6 6" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`;
}

export const ICONE = '<svg viewBox="0 0 12 12"><defs><linearGradient id="cera-ic" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb3d1"/><stop offset="1" stop-color="#b48bff"/></linearGradient></defs><rect width="12" height="12" rx="2" fill="#fff0f6"/><path d="M1.6 7.2h8.8l-.8 3.2a1.2 1.2 0 0 1-1.2.9H3.6a1.2 1.2 0 0 1-1.2-.9Z" fill="#b8c2d1"/><ellipse cx="6" cy="7.2" rx="4.4" ry="1.3" fill="#ff8fbd"/><path d="M3.4 6.4c0-2.6 1.1-4.4 2.6-4.4s2.6 1.8 2.6 4.4" fill="url(#cera-ic)"/><path d="M3.4 6.4c0-1 .3-1.9.7-2.5h3.8c.4.6.7 1.5.7 2.5Z" fill="#ffd84a"/><path d="M3.9 6.1c.1-.8.3-1.4.6-1.8h3c.3.4.5 1 .6 1.8Z" fill="#5fd38a"/><circle cx="5.2" cy="3.4" r=".3" fill="#2a1c22"/><circle cx="6.8" cy="3.4" r=".3" fill="#2a1c22"/><path d="M4.1 3q.3-.6.8-.7" stroke="#fff" stroke-width=".4" stroke-linecap="round"/><path d="M6.2 8.3v1.4" stroke="#ff8fbd" stroke-width=".7" stroke-linecap="round"/><circle cx="6.2" cy="10" r=".45" fill="#ff8fbd"/></svg>';
