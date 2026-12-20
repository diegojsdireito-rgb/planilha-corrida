// Desenhos do Laboratório de Slime: a massa (um campo de "metabolas" calculado numa grade e
// iluminado pixel a pixel, com reflexo, transparência, metal, holográfico e brilho no escuro),
// os enfeites, as bolhas, a tigela, a colher, os frascos, os potinhos e as miniaturas.
import * as sl from '../slime.js';
import { criarMassa, bolaDeMassa } from '../slime-fisica.js';

export const ICONE = '<svg viewBox="0 0 12 12"><defs><radialGradient id="slime-ic" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#b8f5d2"/><stop offset="1" stop-color="#3fcf8e"/></radialGradient><linearGradient id="slime-ic2" x1="0" x2="1"><stop offset="0" stop-color="#ff9bd0"/><stop offset="1" stop-color="#b084ff"/></linearGradient></defs><rect width="12" height="12" rx="2" fill="#f1ecff"/><path d="M2.2 4.4h7.6v5.4a1.4 1.4 0 0 1-1.4 1.4H3.6a1.4 1.4 0 0 1-1.4-1.4Z" fill="#fff" stroke="#cfc4ea" stroke-width=".35"/><rect x="1.8" y="3.2" width="8.4" height="1.5" rx=".6" fill="url(#slime-ic2)"/><path d="M2.6 7.2c.8-1.4 2-1.9 3.4-1.9s2.7.5 3.4 1.9v2.5a1 1 0 0 1-1 1H3.6a1 1 0 0 1-1-1Z" fill="url(#slime-ic)"/><path d="M4.6 3.6c0-1.6.6-2.4 1.4-2.4s1 .8 .8 1.6c-.2.7 .2 1 .6 1.2" fill="none" stroke="#3fcf8e" stroke-width=".9" stroke-linecap="round"/><circle cx="4.6" cy="8.4" r=".45" fill="#fff" opacity=".85"/><circle cx="7.4" cy="8.9" r=".3" fill="#ffd23f"/><path d="M6.2 7.4l.25.5.55.08-.4.38.1.55-.5-.26-.5.26.1-.55-.4-.38.55-.08z" fill="#ff7ab8"/></svg>';

const RGB = (hex) => sl.hexParaRgb(hex);
const BRANCO = [255, 255, 255];

// ---------- cores das bolinhas ----------
// cor base de cada tipo; corantes: 1 cor pinta tudo, 2 ou 3 viram um redemoinho (marmorizado)
export function corBase(tipoId, corId) {
  const t = sl.tipoPorId(tipoId);
  const c = sl.corPorId(corId);
  if (!c.cor) return RGB(t.cor);
  const rgb = RGB(c.cor);
  if (t.look.textura === 'fofa') return sl.misturar(rgb, BRANCO, 0.32); // a espuma deixa tudo clarinho
  if (t.look.efeito === 'metal') return sl.misturar(rgb, [200, 205, 215], 0.35);
  if (t.look.textura === 'fosca' || t.look.textura === 'cetim') return sl.misturar(rgb, BRANCO, 0.15);
  return rgb;
}

export function pintarCores(m, tipoId, cores, semente = 1) {
  const lista = cores.length ? cores : ['natural'];
  const rgbs = lista.map((c) => corBase(tipoId, c));
  let cx = 0; let cy = 0;
  for (let i = 0; i < m.n; i++) { cx += m.x[i]; cy += m.y[i]; }
  cx /= m.n || 1; cy /= m.n || 1;
  const n = rgbs.length;
  const fase = semente * 1.7;
  for (let i = 0; i < m.n; i++) {
    let k = 0;
    if (n > 1) {
      const dx = m.x[i] - cx; const dy = m.y[i] - cy;
      const a = Math.atan2(dy, dx); const r = Math.hypot(dx, dy) / m.h;
      // espiral com ondinhas: faixas tortas que parecem cores dobradas
      const v = (a / (Math.PI * 2)) * n * 2 + r * 0.33 + Math.sin(r * 0.9 + fase) * 0.35 + Math.sin(a * 3 + fase) * 0.2 + fase;
      k = ((Math.floor(v) % n) + n) % n;
    }
    const c = rgbs[k];
    m.r[i] = c[0]; m.g[i] = c[1]; m.b[i] = c[2];
  }
  if (sl.tipoPorId(tipoId).look.efeito === 'termo') prepararQuente(m);
}

export function prepararQuente(m) {
  if (!m.qr) { m.qr = new Float32Array(m.cap); m.qg = new Float32Array(m.cap); m.qb = new Float32Array(m.cap); }
  for (let i = 0; i < m.n; i++) { const q = sl.corQuente([m.r[i], m.g[i], m.b[i]]); m.qr[i] = q[0]; m.qg[i] = q[1]; m.qb[i] = q[2]; }
}

// ---------- o pintor da massa ----------
function arcoiris(h) {
  // h em 0..1
  const k = (n) => (n + h * 6) % 6;
  const f = (n) => 1 - Math.max(0, Math.min(k(n), 4 - k(n), 1));
  return [255 * f(5), 255 * f(3), 255 * f(1)];
}

export function criarPintor() {
  let gw = 0; let gh = 0; let cel = 3;
  let S; let Hh; let CR; let CG; let CB; let CW; let ruido;
  let off; let octx; let img; let sombra; let sctx; let mini; let mctx;

  function preparar(W, H, c) {
    const nw = Math.ceil(W / c) + 2; const nh = Math.ceil(H / c) + 2;
    if (nw === gw && nh === gh && c === cel) return;
    gw = nw; gh = nh; cel = c;
    const N = gw * gh;
    S = new Float32Array(N); Hh = new Float32Array(N); CR = new Float32Array(N); CG = new Float32Array(N); CB = new Float32Array(N); CW = new Float32Array(N);
    ruido = new Float32Array(N);
    for (let i = 0; i < N; i++) ruido[i] = Math.random();
    for (let p = 0; p < 2; p++) for (let i = gw + 1; i < N - gw - 1; i++) ruido[i] = (ruido[i] * 2 + ruido[i - 1] + ruido[i + 1] + ruido[i - gw] + ruido[i + gw]) / 6;
    const mk = (w, h) => { const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }); return cv; };
    off = mk(gw, gh); octx = off.getContext('2d');
    img = octx.createImageData(gw, gh);
    sombra = mk(gw, gh); sctx = sombra.getContext('2d');
    mini = mk(Math.max(8, gw >> 2), Math.max(8, gh >> 2)); mctx = mini.getContext('2d');
  }

  // carimba um "pingo" de campo no ponto (px, py), em px da tela
  function carimbo(px, py, R, w, wz, r, g, b) {
    const gx = px / cel; const gy = py / cel; const rc = R / cel; const R2 = rc * rc;
    const x0 = Math.max(1, Math.ceil(gx - rc)); const x1 = Math.min(gw - 2, Math.floor(gx + rc));
    const y0 = Math.max(1, Math.ceil(gy - rc)); const y1 = Math.min(gh - 2, Math.floor(gy + rc));
    for (let yy = y0; yy <= y1; yy++) {
      const dy = yy - gy; const dy2 = dy * dy; let o = yy * gw + x0;
      for (let xx = x0; xx <= x1; xx++, o++) {
        const dx = xx - gx; const q = dx * dx + dy2;
        if (q >= R2) continue;
        const t = 1 - q / R2; const k = t * t;
        S[o] += k * w; Hh[o] += k * wz;
        const k2 = k * k * w;
        CR[o] += r * k2; CG[o] += g * k2; CB[o] += b * k2; CW[o] += k2;
      }
    }
    return [x0, y0, x1, y1];
  }

  // o: { W, H, cel, tipo, escuro, t, alfa }
  function pintar(ctx, m, o) {
    preparar(o.W, o.H, o.cel ?? 3);
    const N = gw * gh;
    S.fill(0); Hh.fill(0); CR.fill(0); CG.fill(0); CB.fill(0); CW.fill(0);
    const look = sl.tipoPorId(o.tipo).look;
    const termo = look.efeito === 'termo' && m.qr;
    const R = m.h * 1.75;
    let bx0 = gw; let by0 = gh; let bx1 = 0; let by1 = 0;
    const caixa = (c) => { if (c[0] < bx0) bx0 = c[0]; if (c[1] < by0) by0 = c[1]; if (c[2] > bx1) bx1 = c[2]; if (c[3] > by1) by1 = c[3]; };
    for (let i = 0; i < m.n; i++) {
      let r = m.r[i]; let g = m.g[i]; let b = m.b[i];
      if (termo && m.calor[i] > 0.02) { const q = Math.min(1, m.calor[i] * 1.8); r += (m.qr[i] - r) * q; g += (m.qg[i] - g) * q; b += (m.qb[i] - b) * q; }
      caixa(carimbo(m.x[i], m.y[i], R, 1, m.z[i], r, g, b));
    }
    // fios: as ligações esticadas viram fios que afinam quanto mais compridos
    const h = m.h;
    for (let q = 0; q < m.nl; q++) {
      const i = m.la[q]; const j = m.lb[q];
      const dx = m.x[j] - m.x[i]; const dy = m.y[j] - m.y[i]; const d = Math.sqrt(dx * dx + dy * dy);
      if (d < h * 1.3) continue;
      const esp = Math.max(0.26, Math.min(0.7, (1.0 * h) / d));
      const ns = Math.ceil(d / (h * 0.45));
      for (let s = 1; s < ns; s++) {
        const t = s / ns;
        carimbo(m.x[i] + dx * t, m.y[i] + dy * t, R * esp, 0.95, 0.6 * esp, m.r[i] + (m.r[j] - m.r[i]) * t, m.g[i] + (m.g[j] - m.g[i]) * t, m.b[i] + (m.b[j] - m.b[i]) * t);
      }
    }
    if (bx1 < bx0) return;
    bx0 = Math.max(1, bx0 - 1); by0 = Math.max(1, by0 - 1); bx1 = Math.min(gw - 2, bx1 + 1); by1 = Math.min(gh - 2, by1 + 1);

    // ilumina
    const d = img.data;
    d.fill(0);
    const escuro = !!o.escuro;
    const brilha = look.efeito === 'brilha' && escuro;
    const transp = look.transp; const brilho = look.brilho;
    const fosco = look.textura === 'fofa' || look.textura === 'fosca';
    const K = 1.5 * (cel / 3);
    const Lx = -0.42; const Ly = -0.62; const Lz = 0.66;
    const Hx = Lx; const Hy = Ly; const Hz = Lz + 1; const hn = Math.hypot(Hx, Hy, Hz);
    const hx = Hx / hn; const hy = Hy / hn; const hz = Hz / hn;
    const luz = escuro && !brilha ? 0.62 : 1;
    const tt = o.t ?? 0;
    const TM = 0.7;
    for (let yy = by0; yy <= by1; yy++) {
      let idx = yy * gw + bx0;
      for (let xx = bx0; xx <= bx1; xx++, idx++) {
        const s = S[idx];
        if (s < 0.22) continue;
        // borda lisa: distância até o contorno (campo ÷ inclinação), em células, vira a transparência
        const gsx = S[idx + 1] - S[idx - 1]; const gsy = S[idx + gw] - S[idx - gw];
        const gs = Math.sqrt(gsx * gsx + gsy * gsy) * 0.5 + 1e-4;
        let a = 0.5 + ((s - TM) / gs) * 0.75;
        if (a <= 0) continue;
        if (a > 1) a = 1;
        const gxv = Math.sqrt(Hh[idx + 1]) - Math.sqrt(Hh[idx - 1]);
        const gyv = Math.sqrt(Hh[idx + gw]) - Math.sqrt(Hh[idx - gw]);
        let nx = -gxv * K; let ny = -gyv * K; let nz = 1;
        const nl = 1 / Math.sqrt(nx * nx + ny * ny + 1); nx *= nl; ny *= nl; nz *= nl;
        const cw = CW[idx] || 1;
        let r = CR[idx] / cw; let g = CG[idx] / cw; let b = CB[idx] / cw;
        const ndl = Math.max(0, nx * Lx + ny * Ly + nz * Lz);
        let nh = nx * hx + ny * hy + nz * hz; if (nh < 0) nh = 0;
        let spec;
        if (fosco) spec = nh * nh * nh * nh * 0.12;
        else { const n2 = nh * nh; const n4 = n2 * n2; const n8 = n4 * n4; const n16 = n8 * n8; spec = brilho > 0.6 ? n16 * n16 * 1.15 + n4 * 0.1 : n8 * 0.45 + n2 * 0.05; spec *= brilho; }
        let dif = 0.6 + 0.48 * ndl;
        if (fosco) dif *= 0.95 + ruido[idx] * 0.1;
        let alfa = a;
        if (look.efeito === 'metal') {
          // cromado: reflete um "céu" com faixas claras e escuras que se mexem com a curva da massa
          const env = 0.5 + 0.5 * Math.sin(nx * 4.2 + ny * 6.5 + yy * 0.045 + xx * 0.018 + 0.4);
          const e2 = env * env;
          r = r * (0.4 + 0.58 * env) + 40 * e2; g = g * (0.4 + 0.58 * env) + 40 * e2; b = b * (0.42 + 0.58 * env) + 46 * e2;
          dif = 0.72 + 0.38 * ndl;
        } else if (look.efeito === 'holo') {
          const c = arcoiris((((nx * 0.9 + ny * 1.2) * 0.8 + xx * 0.006 + yy * 0.004 + tt * 0.05) % 1 + 1) % 1);
          r = r * 0.4 + c[0] * 0.6; g = g * 0.4 + c[1] * 0.6; b = b * 0.4 + c[2] * 0.6;
        }
        if (brilha) {
          // acende: cor de vaga-lume misturada com a cor do slime, mais forte no meio
          const hh = Math.min(1, Math.sqrt(Hh[idx]) * 0.8);
          const gl = 0.55 + 0.45 * hh;
          r = (r * 0.45 + 150) * gl; g = (g * 0.45 + 255 * 0.62) * gl + 40; b = (b * 0.45 + 90) * gl;
          dif = 1;
        }
        r = r * dif * luz + spec * 255 * (escuro ? 0.7 : 1);
        g = g * dif * luz + spec * 255 * (escuro ? 0.7 : 1);
        b = b * dif * luz + spec * 255 * (escuro ? 0.75 : 1);
        if (transp > 0) {
          // vidro: deixa ver a mesa no meio e fica mais forte nas bordas (onde a massa "se curva")
          const borda = 1 - nz;
          alfa *= Math.min(1, 1 - transp + borda * 2.4 + spec * 0.8);
          r *= 1 - borda * 0.25; g *= 1 - borda * 0.2; b *= 1 - borda * 0.12;
        }
        const p = idx * 4;
        d[p] = r > 255 ? 255 : r; d[p + 1] = g > 255 ? 255 : g; d[p + 2] = b > 255 ? 255 : b; d[p + 3] = alfa * (o.alfa ?? 1) * 255;
      }
    }
    octx.putImageData(img, 0, 0);
    const ox = o.ox ?? 0; const oy = o.oy ?? 0;
    // sombra na mesa
    sctx.globalCompositeOperation = 'copy'; sctx.drawImage(off, 0, 0);
    sctx.globalCompositeOperation = 'source-in'; sctx.fillStyle = escuro ? '#000' : '#5a2a55'; sctx.fillRect(0, 0, gw, gh);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = escuro ? 0.35 : 0.16 * (1 - transp * 0.5);
    ctx.drawImage(sombra, ox + 3, oy + 7, gw * cel, gh * cel);
    ctx.globalAlpha = 1;
    if (brilha) {
      // auréola: a imagem pequenininha esticada fica borrada; somada com "lighter" vira luz
      mctx.globalCompositeOperation = 'copy';
      mctx.drawImage(off, 0, 0, mini.width, mini.height);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.55 + 0.1 * Math.sin(tt * 2);
      ctx.drawImage(mini, ox - cel * 6, oy - cel * 6, gw * cel + cel * 12, gh * cel + cel * 12);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.drawImage(off, ox, oy, gw * cel, gh * cel);
    ctx.restore();
  }

  // altura do campo num ponto (para saber se um toque caiu na massa)
  function dentro(x, y) {
    if (!S) return false;
    const gx = Math.round(x / cel); const gy = Math.round(y / cel);
    if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) return false;
    return S[gy * gw + gx] > 0.6;
  }
  return { pintar, dentro };
}

// ---------- enfeites ----------
const sprites = new Map();
function folha(tam) {
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(tam, tam) : Object.assign(document.createElement('canvas'), { width: tam, height: tam });
  return [c, c.getContext('2d')];
}
const CORES_CONFEITO = ['#ff5f8f', '#5fb4ff', '#ffd23f', '#6ee08f', '#b084ff', '#ffa64d', '#ffffff'];
const CORES_BOLINHA = ['#ff8cc6', '#7fd3ff', '#ffe066', '#8ff0b5', '#c7a6ff', '#ffb36b'];

function estrelaPath(c, x, y, r1, r2, n = 5, rot = -Math.PI / 2) {
  c.beginPath();
  for (let k = 0; k < n * 2; k++) { const r = k % 2 ? r2 : r1; const a = rot + (k * Math.PI) / n; c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
  c.closePath();
}
function coracaoPath(c, x, y, s) {
  c.beginPath();
  c.moveTo(x, y + s * 0.85);
  c.bezierCurveTo(x - s * 1.25, y + s * 0.05, x - s * 0.7, y - s * 0.95, x, y - s * 0.35);
  c.bezierCurveTo(x + s * 0.7, y - s * 0.95, x + s * 1.25, y + s * 0.05, x, y + s * 0.85);
  c.closePath();
}
function bola(c, x, y, r, cor, brilho = 0.75) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, cor); g.addColorStop(1, sombrear(cor, 0.72));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  c.fillStyle = `rgba(255,255,255,${brilho})`; c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.42, r * 0.28, r * 0.18, -0.6, 0, Math.PI * 2); c.fill();
}
export function sombrear(hex, f) { const [r, g, b] = RGB(hex); return `rgb(${r * f | 0},${g * f | 0},${b * f | 0})`; }

function desenharCharm(c, id, s) {
  // s = raio; centro (0, 0)
  c.lineJoin = 'round'; c.lineCap = 'round';
  const contorno = (cor = 'rgba(70,40,70,.55)') => { c.strokeStyle = cor; c.lineWidth = s * 0.09; c.stroke(); };
  const olhos = (dy = 0, esp = 0.32) => { c.fillStyle = '#2b1d2a'; for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * s * esp, dy, s * 0.09, 0, Math.PI * 2); c.fill(); } };
  const bochechas = (dy = s * 0.18) => { c.fillStyle = 'rgba(255,110,150,.55)'; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * s * 0.5, dy, s * 0.13, s * 0.08, 0, 0, Math.PI * 2); c.fill(); } };
  if (id === 'unicornio') {
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, s * 0.12, s * 0.78, s * 0.7, 0, 0, Math.PI * 2); c.fill(); contorno();
    // crina
    for (const [x, y, r, cor] of [[-0.62, -0.2, 0.3, '#ff9bd0'], [-0.7, 0.2, 0.26, '#b084ff'], [-0.5, -0.55, 0.26, '#7fd3ff']]) { c.fillStyle = cor; c.beginPath(); c.arc(x * s, y * s, r * s, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(-s * 0.12, -s * 0.5); c.lineTo(s * 0.12, -s * 0.5); c.lineTo(0, -s * 1.15); c.closePath(); c.fill(); contorno('rgba(150,100,20,.6)');
    olhos(s * 0.02, 0.3); bochechas();
  } else if (id === 'docinho') {
    c.fillStyle = '#e8a96a'; c.beginPath(); c.moveTo(-s * 0.62, s * 0.05); c.lineTo(s * 0.62, s * 0.05); c.lineTo(s * 0.45, s * 0.85); c.lineTo(-s * 0.45, s * 0.85); c.closePath(); c.fill(); contorno();
    c.fillStyle = '#ffb3d6'; c.beginPath(); c.arc(-s * 0.35, -s * 0.05, s * 0.36, 0, Math.PI * 2); c.arc(s * 0.35, -s * 0.05, s * 0.36, 0, Math.PI * 2); c.arc(0, -s * 0.35, s * 0.44, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ff3d5e'; c.beginPath(); c.arc(0, -s * 0.82, s * 0.16, 0, Math.PI * 2); c.fill();
    olhos(s * 0.45, 0.22); bochechas(s * 0.58);
  } else if (id === 'ursinho') {
    c.fillStyle = '#c98a5a'; for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * s * 0.55, -s * 0.55, s * 0.28, 0, Math.PI * 2); c.fill(); }
    c.beginPath(); c.arc(0, 0, s * 0.78, 0, Math.PI * 2); c.fill(); contorno();
    c.fillStyle = '#f4d3b3'; c.beginPath(); c.ellipse(0, s * 0.25, s * 0.34, s * 0.25, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2b1d2a'; c.beginPath(); c.ellipse(0, s * 0.15, s * 0.1, s * 0.07, 0, 0, Math.PI * 2); c.fill();
    olhos(-s * 0.1, 0.3); bochechas(s * 0.15);
  } else if (id === 'gatinho') {
    c.fillStyle = '#ffd9a8';
    c.beginPath(); c.moveTo(-s * 0.75, -s * 0.15); c.lineTo(-s * 0.6, -s * 0.9); c.lineTo(-s * 0.15, -s * 0.6); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(s * 0.75, -s * 0.15); c.lineTo(s * 0.6, -s * 0.9); c.lineTo(s * 0.15, -s * 0.6); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(0, s * 0.05, s * 0.8, s * 0.7, 0, 0, Math.PI * 2); c.fill(); contorno();
    c.fillStyle = '#ff9bb5'; c.beginPath(); c.moveTo(-s * 0.07, s * 0.12); c.lineTo(s * 0.07, s * 0.12); c.lineTo(0, s * 0.22); c.closePath(); c.fill();
    olhos(-s * 0.05, 0.32); bochechas(s * 0.22);
  } else {
    // patinho
    c.fillStyle = '#ffd94a'; c.beginPath(); c.arc(0, s * 0.05, s * 0.78, 0, Math.PI * 2); c.fill(); contorno();
    c.fillStyle = '#ff9a3c'; c.beginPath(); c.ellipse(0, s * 0.28, s * 0.3, s * 0.14, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffd94a'; c.beginPath(); c.ellipse(0, -s * 0.78, s * 0.1, s * 0.2, 0.3, 0, Math.PI * 2); c.fill();
    olhos(-s * 0.08, 0.3); bochechas(s * 0.15);
  }
}

// sprite de um enfeite (variante v), em px de tela * 2 para ficar nítido
function sprite(id, v = 0) {
  const chave = `${id}:${v}`;
  if (sprites.has(chave)) return sprites.get(chave);
  const e = sl.enfeitePorId(id) ?? { forma: id.replace('_', '') }; // '_isopor': as bolinhas do crocante
  const T = 64; const [cv, c] = folha(T);
  c.translate(T / 2, T / 2);
  let tam = 10; // tamanho na tela (diâmetro aproximado, px)
  switch (e.forma) {
    case 'isopor': bola(c, 0, 0, 24, '#ffffff', 0.9); c.strokeStyle = 'rgba(150,170,200,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 23, 0, Math.PI * 2); c.stroke(); tam = 5 + (v % 3); break;
    case 'perola': bola(c, 0, 0, 24, ['#fff6fb', '#ffe2f0', '#e8f6ff'][v % 3], 0.95); tam = 9; break;
    case 'bolinha': bola(c, 0, 0, 24, CORES_BOLINHA[v % CORES_BOLINHA.length]); tam = 9; break;
    case 'confeito': {
      c.rotate(v * 0.9);
      c.fillStyle = CORES_CONFEITO[v % CORES_CONFEITO.length];
      c.beginPath(); c.roundRect(-24, -7, 48, 14, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.roundRect(-18, -5, 30, 4, 2); c.fill();
      tam = 12; break;
    }
    case 'estrela': {
      c.rotate(v * 0.35);
      estrelaPath(c, 0, 0, 28, 12);
      const g = c.createLinearGradient(-20, -24, 20, 24); g.addColorStop(0, '#fff3a6'); g.addColorStop(0.5, e.cor ?? '#ffd23f'); g.addColorStop(1, '#f0a21f');
      c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(160,100,10,.5)'; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-6, -9, 5, 3, -0.6, 0, Math.PI * 2); c.fill();
      tam = 17; break;
    }
    case 'coracao': {
      c.rotate((v % 5 - 2) * 0.15);
      coracaoPath(c, 0, 0, 24);
      const g = c.createLinearGradient(-20, -20, 20, 22); g.addColorStop(0, '#ffb3cc'); g.addColorStop(0.5, e.cor ?? '#ff5f8f'); g.addColorStop(1, '#d6336c');
      c.fillStyle = g; c.fill();
      c.fillStyle = 'rgba(255,255,255,.65)'; c.beginPath(); c.ellipse(-9, -6, 5, 3, -0.6, 0, Math.PI * 2); c.fill();
      tam = 15; break;
    }
    case 'fruta': {
      c.rotate((v % 7) * 0.5);
      if (id === 'morango') {
        c.fillStyle = '#ff4d63'; c.beginPath(); c.moveTo(0, 26); c.bezierCurveTo(-30, 4, -24, -20, 0, -16); c.bezierCurveTo(24, -20, 30, 4, 0, 26); c.fill();
        c.fillStyle = '#ffe9a8'; for (const [x, y] of [[-8, -4], [8, -4], [0, 6], [-10, 8], [10, 8], [0, 16], [-4, -10], [5, -10]]) { c.beginPath(); c.ellipse(x, y, 1.8, 2.6, 0, 0, Math.PI * 2); c.fill(); }
        c.fillStyle = '#3fae4f'; estrelaPath(c, 0, -17, 12, 5, 5, Math.PI / 2); c.fill();
      } else {
        const casca = id === 'kiwi' ? '#7a5634' : '#ff8c1a'; const polpa = id === 'kiwi' ? '#8fd14f' : '#ffb347'; const miolo = id === 'kiwi' ? '#f2ffd9' : '#fff1c9';
        c.fillStyle = casca; c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2); c.fill();
        c.fillStyle = polpa; c.beginPath(); c.arc(0, 0, 22, 0, Math.PI * 2); c.fill();
        if (id === 'kiwi') {
          c.fillStyle = miolo; c.beginPath(); c.arc(0, 0, 7, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#2b1d2a'; for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; c.beginPath(); c.ellipse(Math.cos(a) * 11, Math.sin(a) * 11, 1.6, 2.6, a, 0, Math.PI * 2); c.fill(); }
        } else {
          c.strokeStyle = miolo; c.lineWidth = 2.5; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 21, Math.sin(a) * 21); c.stroke(); }
          c.fillStyle = miolo; c.beginPath(); c.arc(0, 0, 4, 0, Math.PI * 2); c.fill();
        }
      }
      c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-9, -10, 7, 4, -0.6, 0, Math.PI * 2); c.fill();
      tam = 18; break;
    }
    case 'charm': desenharCharm(c, id, 26); tam = 24; break;
    case 'glitter': {
      const cor = e.cor === 'arcoiris' ? ['#ff5f8f', '#ffd23f', '#6ee08f', '#5fb4ff', '#b084ff'][v % 5] : e.cor ?? '#eef3ff';
      c.fillStyle = cor;
      estrelaPath(c, 0, 0, 30, 6, 4, 0); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 6, 0, Math.PI * 2); c.fill();
      tam = 6; break;
    }
    default: bola(c, 0, 0, 20, '#ccc'); tam = 6;
  }
  const s = { cv, tam, brilha: e.forma === 'glitter' };
  sprites.set(chave, s);
  return s;
}

// quantas peças um enfeite espalha quando colocado (o glitter espalha uma pitada)
export function pecasDoEnfeite(id) {
  const e = sl.enfeitePorId(id);
  if (!e) return 1;
  if (e.forma === 'glitter') return 14;
  if (e.forma === 'confeito') return 6;
  if (e.forma === 'perola' || e.forma === 'bolinha') return 4;
  return 1;
}

// item: { id, i (bolinha), dx, dy, v } ; z da bolinha encolhe um pouco o enfeite quando afunda
export function desenharEnfeite(ctx, m, item, t, escuro) {
  const i = item.i;
  if (i < 0 || i >= m.n) return;
  const sp = sprite(item.id, item.v);
  const z = Math.min(1, m.z[i]);
  const x = m.x[i] + item.dx; const y = m.y[i] + item.dy;
  let tam = sp.tam * (0.75 + 0.25 * z) * (item.s ?? 1);
  let a = 1;
  if (sp.brilha) {
    // brilhinho: pisca
    const p = 0.5 + 0.5 * Math.sin(t * 5 + item.v * 2.1 + i);
    a = 0.35 + 0.65 * p; tam *= 0.7 + 0.5 * p;
  }
  if (escuro && item.id !== '_isopor') a *= 0.85;
  ctx.globalAlpha = a;
  ctx.drawImage(sp.cv, x - tam / 2, y - tam / 2, tam, tam);
  ctx.globalAlpha = 1;
}

export function desenharBolha(ctx, x, y, r, escuro, k = 1) {
  ctx.save();
  ctx.globalAlpha = k;
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, 'rgba(255,255,255,.08)'); g.addColorStop(0.8, 'rgba(255,255,255,.12)'); g.addColorStop(1, escuro ? 'rgba(220,240,255,.5)' : 'rgba(255,255,255,.75)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,140,170,.35)'; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.ellipse(x - r * 0.38, y - r * 0.4, r * 0.28, r * 0.17, -0.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------- cenário ----------
export function desenharMesa(ctx, W, H, escuro) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (escuro) { g.addColorStop(0, '#1d1830'); g.addColorStop(1, '#141024'); } else { g.addColorStop(0, '#f2fbff'); g.addColorStop(1, '#e6f2ff'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // tapetinho de corte com grade, para ver a massa esticando
  const m = 12; const r = 18;
  ctx.fillStyle = escuro ? '#25213d' : '#d9f2e6';
  ctx.beginPath(); ctx.roundRect(m, m, W - m * 2, H - m * 2, r); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(m, m, W - m * 2, H - m * 2, r); ctx.clip();
  ctx.strokeStyle = escuro ? 'rgba(160,150,220,.13)' : 'rgba(40,140,100,.16)'; ctx.lineWidth = 1;
  const passo = 26;
  ctx.beginPath();
  for (let x = m + passo; x < W - m; x += passo) { ctx.moveTo(x + 0.5, m); ctx.lineTo(x + 0.5, H - m); }
  for (let y = m + passo; y < H - m; y += passo) { ctx.moveTo(m, y + 0.5); ctx.lineTo(W - m, y + 0.5); }
  ctx.stroke();
  ctx.strokeStyle = escuro ? 'rgba(160,150,220,.22)' : 'rgba(40,140,100,.25)';
  ctx.beginPath();
  for (let x = m + passo * 4; x < W - m; x += passo * 4) { ctx.moveTo(x + 0.5, m); ctx.lineTo(x + 0.5, H - m); }
  for (let y = m + passo * 4; y < H - m; y += passo * 4) { ctx.moveTo(m, y + 0.5); ctx.lineTo(W - m, y + 0.5); }
  ctx.stroke();
  ctx.restore();
}

export function desenharTigela(ctx, W, H, t, escuro) {
  desenharMesa(ctx, W, H, escuro);
  const { cx, cy, r } = t;
  // sombra
  ctx.fillStyle = escuro ? 'rgba(0,0,0,.4)' : 'rgba(80,60,120,.16)';
  ctx.beginPath(); ctx.ellipse(cx + 6, cy + 12, r + 26, r + 24, 0, 0, Math.PI * 2); ctx.fill();
  // borda da tigela (cerâmica)
  const g = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.5, r * 0.2, cx, cy, r + 26);
  g.addColorStop(0, escuro ? '#8a7fc0' : '#ffffff'); g.addColorStop(0.7, escuro ? '#5e558e' : '#ffd1e6'); g.addColorStop(1, escuro ? '#463f70' : '#f3a6c8');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r + 22, 0, Math.PI * 2); ctx.fill();
  // bolinhas pintadas na borda
  ctx.fillStyle = escuro ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.75)';
  for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (r + 11), cy + Math.sin(a) * (r + 11), 3, 0, Math.PI * 2); ctx.fill(); }
  // fundo de dentro
  const f = ctx.createRadialGradient(cx + r * 0.25, cy + r * 0.3, r * 0.1, cx, cy, r);
  f.addColorStop(0, escuro ? '#3b3560' : '#ffffff'); f.addColorStop(0.75, escuro ? '#2e2950' : '#f3f0fb'); f.addColorStop(1, escuro ? '#221e3d' : '#d9d2ee');
  ctx.fillStyle = f; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = escuro ? 'rgba(255,255,255,.15)' : 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, r + 21, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
}

export function desenharColher(ctx, x, y, ang, escuro) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = 'rgba(40,20,40,.18)'; ctx.beginPath(); ctx.ellipse(5, 8, 17, 23, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-2, 20, 12, 120);
  const g = ctx.createLinearGradient(-10, 0, 12, 0); g.addColorStop(0, '#d99a5b'); g.addColorStop(0.5, '#f3c48b'); g.addColorStop(1, '#c98747');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(-5, 14, 10, 130, 5); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(120,60,20,.25)'; ctx.beginPath(); ctx.ellipse(1, 2, 11, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(-6, -8, 4, 7, -0.3, 0, Math.PI * 2); ctx.fill();
  if (escuro) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 0, 16, 22, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// frasco de ingrediente (botão): SVG
export function frascoSvg(id) {
  const ing = sl.ingredientePorId(id);
  const cor = ing.cor;
  const rot = { 'cola-branca': 'COLA', 'cola-transparente': 'COLA', espuma: '', amido: 'AMIDO', agua: '', massinha: '', isopor: '', gel: 'GEL', 'po-glitter': '', 'tinta-metal': '', 'po-magico': '', 'po-brilha': '', 'po-holo': '', ativador: '' }[id] ?? '';
  if (id === 'espuma') return '<svg viewBox="0 0 40 48" aria-hidden="true"><rect x="11" y="12" width="18" height="32" rx="5" fill="#7fc3ff"/><rect x="11" y="22" width="18" height="10" fill="#fff" opacity=".85"/><rect x="15" y="5" width="10" height="8" rx="2" fill="#e8eef6"/><path d="M25 7h7" stroke="#e8eef6" stroke-width="3" stroke-linecap="round"/><circle cx="34" cy="6" r="2.5" fill="#fff" stroke="#cfd8e6"/><circle cx="37" cy="10" r="1.8" fill="#fff" stroke="#cfd8e6"/></svg>';
  if (id === 'ativador') return '<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M14 18h12v20a6 6 0 0 1-12 0Z" fill="#8fd0ff" stroke="#4a9ad6" stroke-width="1.5"/><rect x="16" y="9" width="8" height="10" rx="2" fill="#4a9ad6"/><ellipse cx="20" cy="8" rx="5" ry="3.5" fill="#ff8cc6"/><path d="M20 40c-2 3-2 5 0 5s2-2 0-5Z" fill="#8fd0ff"/><path d="M17 24v10" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/></svg>';
  if (id === 'agua') return '<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M10 14h20l-2 28a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4Z" fill="#e8f6ff" stroke="#9ccdf0" stroke-width="1.5"/><path d="M11.5 24h17l-1.4 18a3 3 0 0 1-3 3h-8.2a3 3 0 0 1-3-3Z" fill="#8fd0ff"/><path d="M14 18v8" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
  if (id === 'isopor' || id === 'po-glitter' || id === 'po-magico' || id === 'po-brilha' || id === 'po-holo' || id === 'tinta-metal' || id === 'amido') {
    const pontos = id === 'isopor' ? '<g fill="#fff" stroke="#cfd8e6" stroke-width=".6"><circle cx="15" cy="30" r="3"/><circle cx="22" cy="34" r="3"/><circle cx="26" cy="27" r="3"/><circle cx="18" cy="38" r="3"/><circle cx="25" cy="39" r="3"/></g>'
      : id === 'po-glitter' ? '<g fill="#fff"><path d="M16 30l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/><path d="M25 35l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/><circle cx="22" cy="28" r="1"/><circle cx="17" cy="38" r="1"/></g>'
        : id === 'po-holo' ? '<path d="M12 26h16v14H12z" fill="url(#holo-f)" opacity=".85"/>'
          : '';
    const fundo = id === 'po-holo' ? '<defs><linearGradient id="holo-f" x1="0" x2="1"><stop offset="0" stop-color="#ff9bd0"/><stop offset=".5" stop-color="#9be7ff"/><stop offset="1" stop-color="#d6b8ff"/></linearGradient></defs>' : '';
    return `<svg viewBox="0 0 40 48" aria-hidden="true">${fundo}<rect x="9" y="14" width="22" height="30" rx="6" fill="${cor}" stroke="rgba(80,60,120,.35)" stroke-width="1.2"/><rect x="8" y="8" width="24" height="8" rx="3" fill="#b084ff"/>${pontos}${rot ? `<text x="20" y="34" font-size="6.5" font-weight="800" text-anchor="middle" fill="#7a5fb0">${rot}</text>` : ''}${id === 'po-brilha' ? '<circle cx="20" cy="31" r="6" fill="#d8ff8a" opacity=".8"/>' : ''}${id === 'tinta-metal' ? '<path d="M12 22h16v6H12z" fill="#fff" opacity=".6"/>' : ''}</svg>`;
  }
  // cola, massinha, gel
  return `<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M12 16h16v24a5 5 0 0 1-5 5h-6a5 5 0 0 1-5-5Z" fill="${cor}" stroke="rgba(80,60,120,.35)" stroke-width="1.2"/><path d="M16 9h8l2 7H14Z" fill="#ff8cc6"/><path d="M19 3h2v7h-2z" fill="#ff8cc6"/><rect x="13" y="24" width="14" height="10" rx="2" fill="#fff" opacity=".9"/>${rot ? `<text x="20" y="31.5" font-size="5.5" font-weight="800" text-anchor="middle" fill="#e04a8f">${rot}</text>` : ''}${id === 'massinha' ? '<circle cx="20" cy="29" r="4" fill="#ffb36b"/>' : ''}</svg>`;
}

// ---------- miniaturas (estante, menu, loja) ----------
const cacheMini = new Map();
function semente(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) % 10000) / 10000; }; }

// spec: { tipo, cores, enfeites: {id: n} }
export function miniatura(spec, tam, { escuro = false } = {}) {
  const dpr = typeof devicePixelRatio === 'number' ? Math.min(2, devicePixelRatio) : 1;
  const chave = `${JSON.stringify([spec.tipo, spec.cores, spec.enfeites])}:${tam}:${escuro}:${dpr}`;
  let fonte = cacheMini.get(chave);
  if (!fonte) {
    fonte = document.createElement('canvas');
    fonte.width = Math.round(tam * dpr); fonte.height = Math.round(tam * dpr);
    const ctx = fonte.getContext('2d');
    ctx.scale(dpr, dpr);
    const h = tam / 9;
    const m = criarMassa({ cap: 120, h });
    const rnd = semente(chave);
    bolaDeMassa(m, tam / 2, tam / 2 + tam * 0.02, tam * 0.33);
    // massa achatada e meio torta, como um slime parado
    for (let i = 0; i < m.n; i++) { const dx = m.x[i] - tam / 2; m.x[i] = tam / 2 + dx * 1.12; m.y[i] = tam / 2 + (m.y[i] - tam / 2) * 0.92 + Math.sin(dx / tam * 6) * tam * 0.015; m.z[i] = 0.9 + rnd() * 0.15; }
    pintarCores(m, spec.tipo, spec.cores ?? [], 2);
    criarPintor().pintar(ctx, m, { W: tam, H: tam, cel: Math.max(1.2, tam / 60), tipo: spec.tipo, escuro, t: 0 });
    const itens = enfeitesAutomaticos(m, spec.tipo, rnd, 0.5);
    for (const [id, n] of Object.entries(spec.enfeites ?? {})) {
      for (let k = 0; k < Math.min(n, 8); k++) {
        const pecas = Math.min(pecasDoEnfeite(id), 5);
        const i0 = Math.floor(rnd() * m.n);
        for (let p = 0; p < pecas; p++) itens.push({ id, i: i0, dx: (rnd() - 0.5) * h * 2, dy: (rnd() - 0.5) * h * 2, v: Math.floor(rnd() * 7), s: tam < 90 ? 0.6 : 0.8 });
      }
    }
    for (const it of itens) desenharEnfeite(ctx, m, it, 0.6, escuro);
    cacheMini.set(chave, fonte);
  }
  const cv = document.createElement('canvas');
  cv.width = fonte.width; cv.height = fonte.height;
  cv.style.width = `${tam}px`; cv.style.height = `${tam}px`;
  cv.getContext('2d').drawImage(fonte, 0, 0);
  return cv;
}

// enfeites que vêm com o tipo: bolinhas de isopor no crocante, brilhinhos no glitter
export function enfeitesAutomaticos(m, tipoId, rnd = Math.random, fracao = 1) {
  const itens = [];
  const ef = sl.tipoPorId(tipoId).look;
  if (ef.textura === 'crocante') {
    for (let i = 0; i < m.n; i++) if (rnd() < 0.9 * fracao + 0.1) itens.push({ id: '_isopor', i, dx: (rnd() - 0.5) * m.h * 0.9, dy: (rnd() - 0.5) * m.h * 0.9, v: Math.floor(rnd() * 3), s: m.h / 15 });
  }
  if (ef.efeito === 'glitter') {
    for (let i = 0; i < m.n; i++) if (rnd() < 0.8) itens.push({ id: 'glitter-arcoiris', i, dx: (rnd() - 0.5) * m.h, dy: (rnd() - 0.5) * m.h, v: Math.floor(rnd() * 5), s: m.h / 15 });
  }
  return itens;
}

// potinho com o slime dentro (canvas), para a estante
export function potinho(spec, pote, tam, { escuro = false } = {}) {
  const dpr = typeof devicePixelRatio === 'number' ? Math.min(2, devicePixelRatio) : 1;
  const cv = document.createElement('canvas');
  const W = tam; const H = Math.round(tam * 1.12);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  cv.style.width = `${W}px`; cv.style.height = `${H}px`;
  const c = cv.getContext('2d');
  c.scale(dpr, dpr);
  const p = sl.potePorId(pote);
  const x0 = W * 0.1; const x1 = W * 0.9; const y0 = H * 0.24; const y1 = H * 0.96;
  // vidro
  c.fillStyle = escuro ? 'rgba(180,200,255,.12)' : 'rgba(255,255,255,.55)';
  c.strokeStyle = escuro ? 'rgba(200,210,255,.35)' : 'rgba(120,110,170,.35)'; c.lineWidth = 1.5;
  c.beginPath(); c.roundRect(x0, y0, x1 - x0, y1 - y0, W * 0.14); c.fill(); c.stroke();
  // slime dentro
  const mini = miniatura(spec, Math.round(W * 0.84), { escuro });
  c.save(); c.beginPath(); c.roundRect(x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4, W * 0.12); c.clip();
  c.drawImage(mini, W * 0.08, y1 - W * 0.78, W * 0.84, W * 0.84);
  c.restore();
  // reflexo do vidro
  c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.roundRect(x0 + W * 0.07, y0 + H * 0.08, W * 0.06, (y1 - y0) * 0.55, 3); c.fill();
  // tampa
  const ty = H * 0.08; const th = H * 0.17;
  let fill = p.tampa;
  if (p.tampa === 'arcoiris') { const g = c.createLinearGradient(x0, 0, x1, 0); ['#ff5f8f', '#ffa64d', '#ffd23f', '#6ee08f', '#5fb4ff', '#b084ff'].forEach((k, i) => g.addColorStop(i / 5, k)); fill = g; }
  c.fillStyle = fill; c.beginPath(); c.roundRect(x0 - W * 0.03, ty, x1 - x0 + W * 0.06, th, W * 0.07); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.roundRect(x0, ty + th * 0.18, x1 - x0, th * 0.22, 3); c.fill();
  c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x0 - W * 0.03, ty + th * 0.78, x1 - x0 + W * 0.06, th * 0.22);
  // adesivo
  if (p.adesivo) {
    const ax = W * 0.74; const ay = y0 + H * 0.12; const ar = W * 0.1;
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ax, ay, ar * 1.15, 0, Math.PI * 2); c.fill();
    if (p.adesivo === 'estrela') { estrelaPath(c, ax, ay, ar, ar * 0.45); c.fillStyle = '#ffd23f'; c.fill(); }
    else if (p.adesivo === 'coracao') { coracaoPath(c, ax, ay, ar * 0.85); c.fillStyle = '#ff5f8f'; c.fill(); }
    else if (p.adesivo === 'nuvem') { c.fillStyle = '#8fd0ff'; c.beginPath(); c.arc(ax - ar * 0.4, ay + ar * 0.1, ar * 0.45, 0, Math.PI * 2); c.arc(ax + ar * 0.35, ay + ar * 0.1, ar * 0.5, 0, Math.PI * 2); c.arc(ax, ay - ar * 0.25, ar * 0.5, 0, Math.PI * 2); c.fill(); }
    else if (p.adesivo === 'urso') { c.save(); c.translate(ax, ay); desenharCharm(c, 'ursinho', ar * 0.95); c.restore(); }
    else if (p.adesivo === 'coroa') { c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(ax - ar, ay + ar * 0.5); c.lineTo(ax - ar, ay - ar * 0.4); c.lineTo(ax - ar * 0.5, ay); c.lineTo(ax, ay - ar * 0.7); c.lineTo(ax + ar * 0.5, ay); c.lineTo(ax + ar, ay - ar * 0.4); c.lineTo(ax + ar, ay + ar * 0.5); c.closePath(); c.fill(); }
    else if (p.adesivo === 'arcoiris') { ['#ff5f8f', '#ffd23f', '#5fb4ff'].forEach((k, i) => { c.strokeStyle = k; c.lineWidth = ar * 0.28; c.beginPath(); c.arc(ax, ay + ar * 0.45, ar * (0.95 - i * 0.3), Math.PI, 0); c.stroke(); }); }
  }
  return cv;
}

// enfeite em miniatura para os botões (canvas pequeno)
export function amostraEnfeite(id, tam = 28) {
  const dpr = typeof devicePixelRatio === 'number' ? Math.min(2, devicePixelRatio) : 1;
  const cv = document.createElement('canvas');
  cv.width = cv.height = Math.round(tam * dpr);
  cv.style.width = cv.style.height = `${tam}px`;
  const c = cv.getContext('2d');
  c.scale(dpr, dpr);
  const e = sl.enfeitePorId(id);
  if (e.forma === 'glitter' || e.forma === 'confeito' || e.forma === 'perola' || e.forma === 'bolinha') {
    const pos = [[0.3, 0.32], [0.68, 0.3], [0.5, 0.58], [0.28, 0.72], [0.72, 0.7], [0.52, 0.2]];
    pos.forEach(([x, y], k) => { const sp = sprite(id, k); const t = Math.min(tam * 0.5, sp.tam * (tam / 22)); c.drawImage(sp.cv, x * tam - t / 2, y * tam - t / 2, t, t); });
  } else { const sp = sprite(id, 1); c.drawImage(sp.cv, tam * 0.08, tam * 0.08, tam * 0.84, tam * 0.84); }
  return cv;
}
