// Desenhos do Salão de Beleza, tudo em canvas e SVG (nada baixado): o rosto do cliente com cabelo,
// olhos, boca e maquiagem; as regiões que dá para pintar (pele, pálpebras, bochechas, lábios,
// cabelo, cada unha); a mão e o pé; o fundo do salão com a decoração; miniaturas para o mural;
// ícones das ferramentas e dos pedidos. As coordenadas "lógicas" do rosto vão de 0 a 400 × 480.
import * as S from '../salao.js';

export const LW = 400;
export const LH = 480;
const TAU = Math.PI * 2;

// ---------- caminhos suaves ----------
export function suave(pts, fechado = true, p = new Path2D()) {
  const n = pts.length;
  if (n < 2) return p;
  const get = (i) => pts[fechado ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  p.moveTo(pts[0][0], pts[0][1]);
  const lim = fechado ? n : n - 1;
  for (let i = 0; i < lim; i++) {
    const p0 = get(i - 1); const p1 = get(i); const p2 = get(i + 1); const p3 = get(i + 2);
    p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (fechado) p.closePath();
  return p;
}
function arco(cx, cy, rx, ry, a0, a1, n, onda = () => 0) {
  const r = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n; const a = a0 + (a1 - a0) * t; const o = onda(t, a);
    r.push([cx + (rx + o) * Math.cos(a), cy + (ry + o) * Math.sin(a)]);
  }
  return r;
}
const cachos = (lobos, amp) => (t) => amp * Math.abs(Math.sin(t * lobos * Math.PI));
const ondas = (n, amp) => (t) => amp * Math.sin(t * n * TAU);
const nada = () => 0;
function caixa(pts) {
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1 };
}
function juntarCaixas(cs) {
  return cs.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }));
}
function elipse(cx, cy, rx, ry, rot = 0, p = new Path2D()) { p.moveTo(cx + rx * Math.cos(rot), cy + rx * Math.sin(rot)); p.ellipse(cx, cy, rx, ry, rot, 0, TAU); return p; }

export function misturar(a, b, t) {
  const pa = hex(a); const pb = hex(b);
  return `rgb(${Math.round(pa[0] + (pb[0] - pa[0]) * t)},${Math.round(pa[1] + (pb[1] - pa[1]) * t)},${Math.round(pa[2] + (pb[2] - pa[2]) * t)})`;
}
function hex(c) {
  if (c.startsWith('rgb')) return c.match(/\d+/g).slice(0, 3).map(Number);
  const h = c.replace('#', '');
  const v = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
}
export const escurecer = (c, t) => misturar(c, '#1a0f1a', t);
export const clarear = (c, t) => misturar(c, '#ffffff', t);
export const rgba = (c, a) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; };
function rng(s) { let x = s >>> 0 || 1; return () => { x = (x * 1103515245 + 12345) >>> 0; return ((x >>> 8) & 0xffff) / 0x10000; }; }

// ---------- geometria do rosto ----------
const cacheGeo = new Map();
export function tipoDoCabelo(look) {
  const c = S.clientePorId(look.c);
  if (look.cabelo.penteado === 'liso') return 'liso';
  if (look.cabelo.penteado === 'cachos') return c.cabelo.tipo === 'crespo' ? 'crespo' : 'cacheado';
  return c.cabelo.tipo;
}

export function geometria(look) {
  const c = S.clientePorId(look.c);
  const tipo = tipoDoCabelo(look);
  const chave = `${c.id}|${look.cabelo.penteado}|${look.cabelo.comp}|${tipo}`;
  if (cacheGeo.has(chave)) return cacheGeo.get(chave);
  const bicho = c.tipo !== 'pessoa';
  const adulto = c.idade !== 'crianca';
  const cx = 200; const cy = 245;
  const rx = bicho ? 112 : 104; const ry = bicho ? 110 : adulto ? 124 : 120;
  const pr = [];
  for (let k = 0; k < 56; k++) {
    const a = (k / 56) * TAU; const sn = Math.sin(a);
    const queixo = !bicho && sn > 0 ? 1 - 0.14 * sn * sn : 1;
    pr.push([cx + rx * Math.cos(a) * queixo, cy + ry * sn * (sn < 0 ? 0.96 : 1)]);
  }
  const rosto = suave(pr);
  const oy = bicho ? 250 : 254; const odx = bicho ? 40 : 40;
  const orx = adulto ? 16 : 18; const ory = adulto ? 18 : 21;
  const olhos = [{ x: cx - odx, y: oy, rx: orx, ry: ory }, { x: cx + odx, y: oy, rx: orx, ry: ory }];
  const palpebras = new Path2D();
  const olheiras = new Path2D();
  for (const o of olhos) { elipse(o.x, o.y - 12, o.rx + 13, o.ry + 6, 0, palpebras); elipse(o.x, o.y + o.ry + 7, o.rx + 4, 8, 0, olheiras); }
  const bochechas = new Path2D();
  elipse(cx - 66, 304, 30, 19, 0, bochechas); elipse(cx + 66, 304, 30, 19, 0, bochechas);
  const labios = new Path2D();
  labios.moveTo(174, 326); labios.bezierCurveTo(184, 316, 194, 316, 200, 321); labios.bezierCurveTo(206, 316, 216, 316, 226, 326);
  labios.bezierCurveTo(218, 340, 182, 340, 174, 326); labios.closePath();
  const cabelo = bicho ? cabeloBicho(look) : cabeloPessoa(look, tipo);
  const g = { cx, cy, rx, ry, rosto, olhos, palpebras, olheiras, bochechas, labios, boca: { x: 200, y: 327 }, nariz: { x: 200, y: 292 }, cabelo, bicho, adulto, tipo };
  cacheGeo.set(chave, g);
  return g;
}

function cabeloPessoa(look, tipo) {
  const comp = look.cabelo.comp;
  const pent = look.cabelo.penteado;
  const preso = ['rabo', 'coque', 'tranca', 'marias'].includes(pent);
  const partes = []; // { path, lugar: 'tras' | 'frente', pts? }
  const caixas = [];
  const add = (pts, lugar, extra = {}) => { partes.push({ path: suave(pts), lugar, ...extra }); caixas.push(caixa(pts)); };
  if (preso) {
    // cabelo puxado para trás: uma touca justa e o que sai dela
    const topo = arco(200, 224, 121, 125, Math.PI, TAU, 26, tipo === 'crespo' ? cachos(18, 5) : tipo === 'cacheado' ? cachos(14, 3) : nada);
    add([...topo, [318, 270], [262, 300], [200, 306], [138, 300], [82, 270]], 'tras');
    const ext = arco(200, 226, 122, 124, Math.PI + 0.1, TAU - 0.1, 24, tipo === 'crespo' ? cachos(16, 4) : nada);
    add([[92, 262], ...ext, [306, 262], [296, 254], [292, 206], [264, 160], [200, 142], [136, 160], [108, 206], [104, 254]], 'frente');
    const fimRabo = comp === 'longo' ? 432 : 346;
    const bump = tipo === 'crespo' || tipo === 'cacheado' ? 1 : 0;
    const rabo = (lado) => {
      const m = (x) => (lado > 0 ? x : 400 - x);
      const pts = [[290, 150], [318, 146], [346, 172], [364, 222], [366, 282], [358, fimRabo - 46], [340, fimRabo], [322, fimRabo - 52], [326, 262], [318, 212], [300, 184]];
      const r = rng(lado > 0 ? 3 : 7);
      return pts.map(([x, y], k) => [m(x + (bump && k > 1 && k < 9 ? (r() - 0.5) * 14 : 0)), y]);
    };
    if (pent === 'rabo') add(rabo(1), 'tras', { elastico: [302, 166] });
    if (pent === 'marias') {
      const pts = (lado) => {
        const m = (x) => (lado > 0 ? x : 400 - x);
        const fim = comp === 'longo' ? 418 : 338;
        return [[298, 168], [324, 164], [346, 196], [356, 254], [352, fim - 34], [338, fim], [322, fim - 44], [318, 258], [308, 212]].map(([x, y]) => [m(x), y]);
      };
      add(pts(1), 'tras', { elastico: [304, 176] });
      add(pts(-1), 'tras', { elastico: [96, 176] });
    }
    if (pent === 'coque') {
      const pts = arco(200, 98, 48, 44, 0, TAU, 40, tipo === 'liso' ? nada : cachos(12, 5)).slice(0, -1);
      add(pts, 'tras', { coque: true, elastico: [200, 138] });
    }
    if (pent === 'tranca') {
      const fim = comp === 'longo' ? 462 : 386;
      const p = new Path2D();
      const n = Math.round((fim - 262) / 24);
      const pts = [];
      for (let k = 0; k <= n; k++) {
        const y = 262 + k * 24; const x = 292 + k * 1.6 + (k % 2 ? 6 : -6);
        const r = 21 - k * 0.5;
        elipse(x, y, r, 15, k % 2 ? -0.5 : 0.5, p);
        pts.push([x - r, y - 15], [x + r, y + 15]);
      }
      const yf = 262 + n * 24;
      const ponta = [[284, yf + 10], [306, yf + 10], [312, yf + 34], [296, yf + 40], [282, yf + 32]];
      suave(ponta, true, p);
      pts.push(...ponta);
      partes.push({ path: p, lugar: 'frente', tranca: true, elastico: [296, yf + 12] });
      caixas.push(caixa(pts));
    }
  } else if (tipo === 'crespo') {
    const R = { curto: [150, 136], medio: [172, 160], longo: [188, 182] }[comp];
    const yc = comp === 'curto' ? 206 : comp === 'medio' ? 214 : 226;
    add(arco(200, yc, R[0], R[1], 0, TAU, 110, cachos(26, 10)).slice(0, -1), 'tras');
    const ext = arco(200, 226, 124, 126, Math.PI + 0.1, TAU - 0.1, 30, cachos(14, 6));
    const borda = []; for (let k = 0; k <= 12; k++) { const t = k / 12; borda.push([294 - t * 188, 152 - 12 * Math.sin(t * Math.PI) + 5 * Math.abs(Math.sin(t * 9 * Math.PI))]); }
    add([[94, 262], ...ext, [306, 262], [296, 256], [294, 200], ...borda, [106, 200], [104, 256]], 'frente');
  } else {
    // solto: liso, ondulado ou cacheado
    const yF = { curto: 300, medio: 394, longo: 462 }[comp];
    const ladoFim = { curto: 314, medio: 334, longo: 338 }[comp];
    const ondaTopo = tipo === 'cacheado' ? cachos(16, 9) : tipo === 'ondulado' ? ondas(6, 2) : nada;
    const topo = arco(200, 222, 132, 134, Math.PI, TAU, 30, ondaTopo);
    const m = Math.max(3, Math.round((yF - 222) / 22));
    const dir = [];
    for (let k = 1; k <= m; k++) {
      const t = k / m; const y = 222 + (yF - 222) * t;
      const o = tipo === 'cacheado' ? 10 * Math.abs(Math.sin(t * m * 0.5 * Math.PI)) : tipo === 'ondulado' ? 7 * Math.sin(t * (yF - 222) / 60 * TAU) : 0;
      dir.push([332 + (ladoFim - 332) * t + o, y]);
    }
    const baixo = [];
    const nb = 14;
    for (let k = 1; k < nb; k++) {
      const t = k / nb; const x = ladoFim - (2 * ladoFim - 400) * t;
      const o = tipo === 'cacheado' ? 12 * Math.abs(Math.sin(t * 7 * Math.PI)) : tipo === 'ondulado' ? 7 * Math.sin(t * 4 * TAU) : 0;
      baixo.push([x, yF + 6 * Math.sin(t * Math.PI) + o]);
    }
    const esq = dir.map(([x, y]) => [400 - x, y]).reverse();
    add([...topo, ...dir, ...baixo, ...esq], 'tras');
    const ext = arco(200, 226, 126, 126, Math.PI + 0.12, TAU - 0.12, 26, tipo === 'cacheado' ? cachos(12, 7) : nada);
    let franja;
    if (tipo === 'liso') franja = [[284, 186], [252, 170], [216, 160], [186, 150], [158, 156], [132, 174], [114, 200]];
    else {
      franja = [];
      for (let k = 0; k <= 12; k++) {
        const t = k / 12;
        const o = tipo === 'cacheado' ? 14 * Math.abs(Math.sin(t * 6 * Math.PI)) : 7 * Math.sin(t * 3.5 * TAU);
        franja.push([286 - t * 172, 168 - 10 * Math.sin(t * Math.PI) + o]);
      }
    }
    add([[92, 268], ...ext, [308, 268], [292, 262], [288, 214], ...franja, [112, 214], [108, 262]], 'frente');
  }
  return { partes, caixa: juntarCaixas(caixas) };
}

function cabeloBicho(look) {
  const tipo = tipoDoCabelo(look);
  const partes = [];
  const pts = [...arco(200, 146, 56, 36, Math.PI, TAU, 30, tipo === 'liso' ? ondas(3, 2) : cachos(5, 11)), [252, 156], [226, 150], [200, 158], [174, 150], [148, 156]];
  partes.push({ path: suave(pts), lugar: 'frente' });
  const caixas = [caixa(pts)];
  if (look.cabelo.penteado === 'coque') {
    const b = arco(200, 102, 26, 24, 0, TAU, 24, cachos(8, 3)).slice(0, -1);
    partes.push({ path: suave(b), lugar: 'frente', coque: true, elastico: [200, 124] });
    caixas.push(caixa(b));
  }
  return { partes, caixa: juntarCaixas(caixas) };
}

// pontos de amostra dentro de uma região (para medir quanto já foi pintado)
let ctxTeste = null;
function testador() {
  if (!ctxTeste) ctxTeste = (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(4, 4) : document.createElement('canvas')).getContext('2d');
  return ctxTeste;
}
export function amostras(paths, cx, passo = 7) {
  const t = testador();
  t.setTransform(1, 0, 0, 1, 0, 0);
  const lst = Array.isArray(paths) ? paths : [paths];
  const r = [];
  for (let y = cx.y0 + passo / 2; y < cx.y1; y += passo) for (let x = cx.x0 + passo / 2; x < cx.x1; x += passo) {
    if (lst.some((p) => t.isPointInPath(p, x, y))) r.push(x, y);
  }
  return new Float32Array(r);
}
export function dentro(paths, x, y) {
  const t = testador();
  t.setTransform(1, 0, 0, 1, 0, 0);
  return (Array.isArray(paths) ? paths : [paths]).some((p) => t.isPointInPath(p, x, y));
}

// ---------- tintas e brilhos ----------
const ARCOIRIS = ['#ff4d6d', '#ff9f40', '#ffe14d', '#4ddc7a', '#4da6ff', '#9b6bff'];
export function preenchimento(ctx, item, cx) {
  if (!item) return '#000';
  const { x0, y0, x1, y1 } = cx;
  if (item.efeito === 'arcoiris') {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    ARCOIRIS.forEach((c, k) => g.addColorStop(k / (ARCOIRIS.length - 1), c));
    return g;
  }
  if (item.efeito === 'galaxia') {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#2b1a6b'); g.addColorStop(0.5, '#6a3fd0'); g.addColorStop(1, '#2f7ad9');
    return g;
  }
  if (item.efeito === 'pordosol') {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, '#ffd166'); g.addColorStop(0.5, '#ff8c42'); g.addColorStop(1, '#ff5d8f');
    return g;
  }
  if (item.efeito === 'metal') {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, clarear(item.cor, 0.5)); g.addColorStop(0.35, item.cor); g.addColorStop(0.55, clarear(item.cor, 0.6)); g.addColorStop(1, escurecer(item.cor, 0.15));
    return g;
  }
  if (item.efeito === 'holo') {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    ['#ffd1f2', '#c9f0ff', '#e2d1ff', '#d1ffe9', '#ffd1f2'].forEach((c, k) => g.addColorStop(k / 4, c));
    return g;
  }
  return item.cor;
}
export function faiscas(ctx, cx, n, semente = 1, cor = '#fff', tam = 2.2) {
  const r = rng(semente);
  ctx.fillStyle = cor;
  for (let k = 0; k < n; k++) {
    const x = cx.x0 + r() * (cx.x1 - cx.x0); const y = cx.y0 + r() * (cx.y1 - cx.y0); const s = tam * (0.5 + r());
    estrelinha(ctx, x, y, s);
  }
}
export function estrelinha(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y - s * 2); ctx.quadraticCurveTo(x, y, x + s * 2, y); ctx.quadraticCurveTo(x, y, x, y + s * 2); ctx.quadraticCurveTo(x, y, x - s * 2, y); ctx.quadraticCurveTo(x, y, x, y - s * 2);
  ctx.fill();
}

// ---------- o cliente ----------
// opts: { expr: 'normal'|'feliz'|'uau'|'relax'|'hmm', piscar, vetor (maquiagem do look), hook(nome, ctx, g),
//         molhado, toalha, pepino, semOculos, balanco (cabelo balançando), mechasPendentes, ombrePendente, decor }
export function desenharCliente(ctx, look, opts = {}) {
  const c = S.clientePorId(look.c);
  const g = geometria(look);
  const pele = S.corDaPele(c);
  const corCab = S.corDoCabelo(look);
  const hook = opts.hook ?? (() => {});
  // cadeira
  const cad = S.porId(S.DECOR.cadeira, opts.decor?.cadeira ?? 'rosa') ?? S.DECOR.cadeira[0];
  desenharCadeira(ctx, cad);
  // cabelo de trás
  for (const p of g.cabelo.partes.filter((x) => x.lugar === 'tras')) desenharMecha(ctx, look, g, p, corCab, opts, hook);
  // orelhas de bichinho
  if (g.bicho) orelhasBicho(ctx, c, pele);
  // pescoço e capa
  ctx.fillStyle = escurecer(pele, 0.12);
  ctx.beginPath(); ctx.roundRect(174, 340, 52, 76, 18); ctx.fill();
  capa(ctx, opts.decor);
  // orelhas de gente
  if (!g.bicho) {
    for (const x of [97, 303]) {
      ctx.fillStyle = pele; ctx.beginPath(); ctx.ellipse(x, 266, 14, 22, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = escurecer(pele, 0.12); ctx.beginPath(); ctx.ellipse(x + (x < 200 ? 2 : -2), 268, 7, 13, 0, 0, TAU); ctx.fill();
    }
  }
  // rosto
  ctx.save();
  ctx.clip(g.rosto);
  const gr = ctx.createRadialGradient(176, 220, 20, 200, 250, 150);
  gr.addColorStop(0, clarear(pele, 0.12)); gr.addColorStop(1, escurecer(pele, 0.06));
  ctx.fillStyle = gr; ctx.fillRect(80, 110, 240, 280);
  if (c.pele === 'panda') {
    ctx.fillStyle = '#2a2026';
    for (const o of g.olhos) { ctx.beginPath(); ctx.ellipse(o.x, o.y + 4, 30, 36, o.x < 200 ? 0.5 : -0.5, 0, TAU); ctx.fill(); }
  }
  if (g.bicho && c.pele !== 'panda') { ctx.fillStyle = clarear(pele, 0.55); ctx.beginPath(); ctx.ellipse(200, 312, 58, 44, 0, 0, TAU); ctx.fill(); }
  if (c.extras.includes('barba')) { ctx.fillStyle = rgba(corCab, 0.2); ctx.beginPath(); ctx.ellipse(200, 352, 84, 46, 0, 0, TAU); ctx.fill(); }
  if (c.extras.includes('sardas')) {
    ctx.fillStyle = 'rgba(160,90,50,.45)';
    for (const [x, y] of [[150, 292], [160, 300], [140, 302], [250, 292], [240, 300], [260, 302], [194, 288], [206, 286]]) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, TAU); ctx.fill(); }
  }
  hook('pele', ctx, g);
  if (opts.vetor) maquiagemVetor(ctx, look, g, 'pele');
  ctx.restore();
  // pálpebras (sombra)
  ctx.save(); ctx.clip(g.palpebras); hook('palpebras', ctx, g); if (opts.vetor) maquiagemVetor(ctx, look, g, 'palpebras'); ctx.restore();
  // olhos, sobrancelhas, nariz, boca
  olhosEBoca(ctx, look, g, c, pele, corCab, opts, hook);
  if (c.extras.includes('bigode')) {
    ctx.fillStyle = corCab;
    ctx.beginPath(); ctx.moveTo(200, 306); ctx.bezierCurveTo(186, 298, 170, 304, 168, 314); ctx.bezierCurveTo(180, 312, 192, 314, 200, 310);
    ctx.bezierCurveTo(208, 314, 220, 312, 232, 314); ctx.bezierCurveTo(230, 304, 214, 298, 200, 306); ctx.fill();
  }
  if (c.idade === 'idoso') {
    ctx.strokeStyle = rgba(escurecer(pele, 0.4), 0.5); ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (const o of g.olhos) { const s = o.x < 200 ? -1 : 1; ctx.beginPath(); ctx.moveTo(o.x + s * (o.rx + 6), o.y - 4); ctx.lineTo(o.x + s * (o.rx + 13), o.y - 7); ctx.moveTo(o.x + s * (o.rx + 6), o.y + 2); ctx.lineTo(o.x + s * (o.rx + 13), o.y + 3); ctx.stroke(); }
  }
  if (opts.pepino) pepinos(ctx, g);
  if (c.extras.includes('oculos') && !opts.semOculos && !opts.pepino) oculos(ctx, g);
  // cabelo da frente
  for (const p of g.cabelo.partes.filter((x) => x.lugar === 'frente')) desenharMecha(ctx, look, g, p, corCab, opts, hook);
  if (c.pele === 'panda' && g.bicho) { /* as orelhas do panda ficam atrás do topete */ }
  if (opts.toalha) toalha(ctx, opts.toalha);
  if (look.cabelo.acessorio && !opts.toalha) acessorio(ctx, look, g);
  hook('final', ctx, g);
}

function desenharCadeira(ctx, cad) {
  const cor = cad.cor;
  ctx.fillStyle = escurecer(cor, 0.18);
  ctx.beginPath(); ctx.roundRect(78, 300, 244, 200, 46); ctx.fill();
  const g = ctx.createLinearGradient(0, 300, 0, 480);
  g.addColorStop(0, clarear(cor, 0.15)); g.addColorStop(1, cor);
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(86, 306, 228, 190, 40); ctx.fill();
  ctx.fillStyle = rgba(escurecer(cor, 0.3), 0.5);
  for (const [x, y] of [[120, 350], [280, 350], [110, 420], [290, 420]]) { ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill(); }
  if (cad.id === 'dourada') { ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(92, 312, 216, 178, 36); ctx.stroke(); }
}

function capa(ctx) {
  const p = new Path2D();
  p.moveTo(40, 480); p.bezierCurveTo(50, 430, 90, 410, 150, 400); p.quadraticCurveTo(200, 420, 250, 400);
  p.bezierCurveTo(310, 410, 350, 430, 360, 480); p.closePath();
  const g = ctx.createLinearGradient(0, 400, 0, 480);
  g.addColorStop(0, '#c9b6ff'); g.addColorStop(1, '#a98bf0');
  ctx.fillStyle = g; ctx.fill(p);
  ctx.save(); ctx.clip(p);
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  for (let y = 410; y < 480; y += 18) for (let x = 40 + ((y / 18) % 2) * 9; x < 360; x += 18) { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, TAU); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(150, 400); ctx.quadraticCurveTo(200, 424, 250, 400); ctx.quadraticCurveTo(200, 412, 150, 400); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(152, 401); ctx.quadraticCurveTo(200, 422, 248, 401); ctx.stroke();
}

function orelhasBicho(ctx, c, pele) {
  if (c.tipo === 'gato') {
    for (const s of [-1, 1]) {
      const m = (x) => 200 + s * (x - 200);
      ctx.fillStyle = pele; ctx.beginPath(); ctx.moveTo(m(116), 186); ctx.lineTo(m(112), 92); ctx.lineTo(m(186), 146); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffb3c7'; ctx.beginPath(); ctx.moveTo(m(126), 172); ctx.lineTo(m(124), 112); ctx.lineTo(m(172), 148); ctx.closePath(); ctx.fill();
    }
  } else if (c.tipo === 'coelho') {
    for (const s of [-1, 1]) {
      ctx.fillStyle = pele; ctx.beginPath(); ctx.ellipse(200 + s * 44, 76, 24, 70, s * 0.18, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffc2d4'; ctx.beginPath(); ctx.ellipse(200 + s * 44, 82, 12, 54, s * 0.18, 0, TAU); ctx.fill();
    }
  } else if (c.tipo === 'panda') {
    ctx.fillStyle = '#2a2026';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(200 + s * 84, 156, 32, 0, TAU); ctx.fill(); }
  }
}

function olhosEBoca(ctx, look, g, c, pele, corCab, opts, hook) {
  const expr = opts.expr ?? 'normal';
  const fechado = expr === 'relax' || opts.piscar || opts.pepino;
  const m = look.maq;
  // sobrancelhas
  if (!g.bicho) {
    ctx.strokeStyle = escurecer(S.CORES_NATURAIS[c.cabelo.cor] ?? corCab, c.cabelo.cor === 'branco' || c.cabelo.cor === 'grisalho' ? 0.3 : 0.1);
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const o of g.olhos) {
      const s = o.x < 200 ? -1 : 1; const sobe = expr === 'uau' ? -6 : 0;
      ctx.beginPath(); ctx.moveTo(o.x - s * 14, o.y - o.ry - 14 + sobe); ctx.quadraticCurveTo(o.x + s * 2, o.y - o.ry - 22 + sobe, o.x + s * 16, o.y - o.ry - 14 + sobe); ctx.stroke();
    }
  }
  for (const o of g.olhos) {
    const s = o.x < 200 ? -1 : 1;
    if (fechado) {
      ctx.strokeStyle = '#3a2330'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(o.x - o.rx, o.y); ctx.quadraticCurveTo(o.x, o.y + o.ry * 0.7, o.x + o.rx, o.y); ctx.stroke();
      if (m.cilios || m.rimel || !g.bicho) {
        ctx.lineWidth = m.cilios ? 2.8 : 2;
        for (let k = 0; k < (m.cilios ? 5 : 3); k++) {
          const t = 0.3 + k * (m.cilios ? 0.15 : 0.22); const x = o.x + (t - 0.5) * 2 * o.rx; const y = o.y + Math.sin(t * Math.PI) * o.ry * 0.35;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (t - 0.5) * 8, y + (m.cilios ? 10 : 6)); ctx.stroke();
        }
      }
      continue;
    }
    const grande = expr === 'uau' ? 1.08 : 1;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(o.x, o.y, o.rx * grande, o.ry * grande, 0, 0, TAU); ctx.fill();
    const ir = o.rx * 0.78 * grande;
    const gi = ctx.createRadialGradient(o.x, o.y + 3, 2, o.x, o.y + 2, ir);
    gi.addColorStop(0, clarear(c.olhos, 0.35)); gi.addColorStop(1, escurecer(c.olhos, 0.2));
    ctx.fillStyle = gi; ctx.beginPath(); ctx.ellipse(o.x, o.y + 2, ir, ir * 1.08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1d1218'; ctx.beginPath(); ctx.ellipse(o.x, o.y + 3, ir * 0.5, ir * 0.55, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(o.x - ir * 0.35, o.y - ir * 0.3, ir * 0.3, ir * 0.36, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(o.x + ir * 0.35, o.y + ir * 0.4, ir * 0.13, 0, TAU); ctx.fill();
    if (expr === 'uau') { ctx.fillStyle = 'rgba(255,255,255,.95)'; estrelinha(ctx, o.x + ir * 0.3, o.y - ir * 0.35, 2.6); }
    // pálpebra de cima
    ctx.strokeStyle = '#3a2330'; ctx.lineWidth = m.delineador ? 5.5 : 3.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(o.x, o.y, o.rx * grande, o.ry * grande, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    if (m.delineador) {
      ctx.fillStyle = '#2a1a24';
      ctx.beginPath(); ctx.moveTo(o.x + s * o.rx * 0.8, o.y - o.ry * 0.55); ctx.lineTo(o.x + s * (o.rx + 12), o.y - o.ry * 0.8); ctx.lineTo(o.x + s * o.rx * 0.98, o.y - o.ry * 0.1); ctx.closePath(); ctx.fill();
    }
    // cílios
    const qtd = m.cilios ? 5 : m.rimel ? 4 : g.bicho ? 0 : 2;
    ctx.lineWidth = m.cilios ? 3.2 : m.rimel ? 2.6 : 2.2;
    for (let k = 0; k < qtd; k++) {
      const t = qtd === 2 ? 0.78 + k * 0.1 : 0.15 + (k / (qtd - 1)) * 0.75;
      const tt = s > 0 ? t : 1 - t;
      const a = Math.PI * (1.08 + 0.84 * tt);
      const x = o.x + Math.cos(a) * o.rx * grande; const y = o.y + Math.sin(a) * o.ry * grande;
      const len = m.cilios ? 12 : m.rimel ? 8 : 6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len - 2); ctx.stroke();
    }
  }
  // nariz
  if (g.bicho) {
    ctx.fillStyle = c.tipo === 'panda' ? '#2a2026' : '#ff8fab';
    ctx.beginPath(); ctx.moveTo(190, 288); ctx.quadraticCurveTo(200, 284, 210, 288); ctx.quadraticCurveTo(206, 298, 200, 300); ctx.quadraticCurveTo(194, 298, 190, 288); ctx.fill();
    if (c.tipo === 'gato') {
      ctx.strokeStyle = rgba('#5a4a55', 0.6); ctx.lineWidth = 1.8;
      for (const s of [-1, 1]) for (const dy of [-6, 4]) { ctx.beginPath(); ctx.moveTo(200 + s * 34, 306 + dy / 2); ctx.lineTo(200 + s * 78, 300 + dy * 1.5); ctx.stroke(); }
    }
  } else {
    ctx.strokeStyle = rgba(escurecer(pele, 0.35), 0.7); ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(196, 296); ctx.quadraticCurveTo(201, 300, 206, 295); ctx.stroke();
  }
  // lábios e boca
  ctx.save(); ctx.clip(g.labios);
  ctx.fillStyle = g.bicho ? rgba('#ff9fb6', 0.35) : misturar(pele, '#e0707f', 0.38);
  ctx.fillRect(170, 312, 60, 32);
  hook('labios', ctx, g);
  if (opts.vetor && m.batom) { ctx.fillStyle = preenchimento(ctx, S.porId(S.BATONS, m.batom), { x0: 174, y0: 316, x1: 226, y1: 338 }); ctx.fillRect(170, 312, 60, 32); if (S.porId(S.BATONS, m.batom)?.efeito === 'glitter') faiscas(ctx, { x0: 176, y0: 318, x1: 224, y1: 336 }, 8, 5, '#fff', 1.1); }
  ctx.restore();
  if (m.gloss) { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(208, 332, 7, 2.6, -0.1, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(190, 320, 4, 1.6, -0.2, 0, TAU); ctx.fill(); }
  ctx.lineCap = 'round';
  if (expr === 'feliz') {
    ctx.fillStyle = '#7a2a3a';
    ctx.beginPath(); ctx.moveTo(180, 327); ctx.quadraticCurveTo(200, 352, 220, 327); ctx.quadraticCurveTo(200, 333, 180, 327); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(184, 328); ctx.quadraticCurveTo(200, 333, 216, 328); ctx.lineTo(214, 332); ctx.quadraticCurveTo(200, 336, 186, 332); ctx.fill();
  } else if (expr === 'uau') {
    ctx.fillStyle = '#7a2a3a'; ctx.beginPath(); ctx.ellipse(200, 334, 9, 11, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff8fa3'; ctx.beginPath(); ctx.ellipse(200, 340, 6, 4, 0, 0, TAU); ctx.fill();
  } else if (expr === 'hmm') {
    ctx.strokeStyle = '#6a2a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(186, 329); ctx.lineTo(214, 327); ctx.stroke();
  } else {
    ctx.strokeStyle = '#7a3040'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(178, 326); ctx.quadraticCurveTo(200, 336, 222, 326); ctx.stroke();
  }
  if (g.bicho && c.tipo === 'coelho') { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#d9c9b8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(193, 330, 14, 10, 2); ctx.fill(); ctx.stroke(); }
  // bochechas rosadas de sempre
  ctx.fillStyle = 'rgba(255,120,150,.16)';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(200 + s * 66, 304, 20, 11, 0, 0, TAU); ctx.fill(); }
}

function pepinos(ctx, g) {
  for (const o of g.olhos) {
    ctx.fillStyle = '#5c9a3a'; ctx.beginPath(); ctx.arc(o.x, o.y, 26, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d9f2b0'; ctx.beginPath(); ctx.arc(o.x, o.y, 22, 0, TAU); ctx.fill();
    ctx.fillStyle = '#bfe38c'; ctx.beginPath(); ctx.arc(o.x, o.y, 12, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f4ffe0';
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; ctx.beginPath(); ctx.ellipse(o.x + Math.cos(a) * 8, o.y + Math.sin(a) * 8, 2.2, 3.4, a, 0, TAU); ctx.fill(); }
  }
}

function oculos(ctx, g) {
  ctx.strokeStyle = '#7a4fd8'; ctx.lineWidth = 4;
  for (const o of g.olhos) { ctx.beginPath(); ctx.roundRect(o.x - 28, o.y - 24, 56, 46, 18); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(g.olhos[0].x + 28, g.olhos[0].y - 6); ctx.quadraticCurveTo(200, g.olhos[0].y - 14, g.olhos[1].x - 28, g.olhos[1].y - 6); ctx.stroke();
  ctx.fillStyle = 'rgba(200,230,255,.18)';
  for (const o of g.olhos) { ctx.beginPath(); ctx.roundRect(o.x - 26, o.y - 22, 52, 42, 16); ctx.fill(); }
}

function toalha(ctx, t = 1) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, t);
  const p = new Path2D();
  p.moveTo(86, 214); p.bezierCurveTo(70, 120, 150, 60, 210, 66); p.bezierCurveTo(290, 70, 340, 130, 316, 216);
  p.bezierCurveTo(300, 190, 260, 176, 200, 178); p.bezierCurveTo(140, 178, 104, 192, 86, 214); p.closePath();
  const g = ctx.createLinearGradient(0, 70, 0, 220);
  g.addColorStop(0, '#fff'); g.addColorStop(1, '#ffd6e6');
  ctx.fillStyle = g; ctx.fill(p);
  ctx.strokeStyle = 'rgba(230,140,180,.55)'; ctx.lineWidth = 3;
  for (const [a, b, cc, d] of [[110, 180, 170, 90], [170, 176, 240, 80], [240, 180, 296, 120]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + cc) / 2 + 20, (b + d) / 2, cc, d); ctx.stroke(); }
  ctx.fillStyle = '#ffc2da'; ctx.beginPath(); ctx.ellipse(250, 86, 34, 22, 0.5, 0, TAU); ctx.fill();
  ctx.restore();
}

export function desenharMecha(ctx, look, g, parte, corCab, opts, hook) {
  const cx = g.cabelo.caixa;
  ctx.save();
  if (opts.balanco && parte.lugar === 'tras') {
    const a = opts.balanco;
    ctx.translate(200, 160); ctx.transform(1, 0, a * 0.12, 1, 0, 0); ctx.translate(-200, -160);
  }
  ctx.save();
  ctx.clip(parte.path);
  // base
  const tinta = S.pinturaDoCabelo(look);
  ctx.fillStyle = tinta ? preenchimento(ctx, tinta, cx) : corCab;
  ctx.fillRect(cx.x0 - 4, cx.y0 - 4, cx.x1 - cx.x0 + 8, cx.y1 - cx.y0 + 8);
  // sombra embaixo e luz em cima
  const gs = ctx.createLinearGradient(0, cx.y0, 0, cx.y1);
  gs.addColorStop(0, 'rgba(255,255,255,.14)'); gs.addColorStop(0.6, 'rgba(0,0,0,0)'); gs.addColorStop(1, 'rgba(0,0,0,.16)');
  ctx.fillStyle = gs; ctx.fillRect(cx.x0 - 4, cx.y0 - 4, cx.x1 - cx.x0 + 8, cx.y1 - cx.y0 + 8);
  // ombré e mechas do look
  const ombre = opts.ombrePendente ?? (look.cabelo.ombre ? S.porId(S.TINTAS, look.cabelo.ombre) : null);
  if (ombre) pintarOmbre(ctx, ombre, cx, opts.ombrePendente ? 0.75 : 1);
  for (const m of look.cabelo.mechas) pintarMechaVetor(ctx, S.porId(S.TINTAS, m.cor), m.x, cx, 1);
  hook('cabelo', ctx, g, parte);
  textura(ctx, g, parte, cx, look);
  if (tinta && (tinta.efeito === 'glitter' || tinta.efeito === 'galaxia')) faiscas(ctx, cx, 40, 9, 'rgba(255,255,255,.9)', 1.6);
  if (opts.molhado) {
    ctx.fillStyle = 'rgba(20,30,60,.2)'; ctx.fillRect(cx.x0, cx.y0, cx.x1 - cx.x0, cx.y1 - cx.y0);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    const r = rng(4);
    for (let k = 0; k < 14; k++) { ctx.beginPath(); ctx.ellipse(cx.x0 + r() * (cx.x1 - cx.x0), cx.y0 + r() * (cx.y1 - cx.y0), 2, 3.5, 0, 0, TAU); ctx.fill(); }
  }
  // papel-alumínio das mechas esperando a tinta
  if (opts.mechasPendentes) for (const m of opts.mechasPendentes) aluminio(ctx, m.x, cx, S.porId(S.TINTAS, m.cor));
  ctx.restore();
  ctx.strokeStyle = rgba(escurecer(corCab, 0.45), 0.35); ctx.lineWidth = 1.5;
  ctx.stroke(parte.path);
  if (parte.elastico) {
    const [ex, ey] = parte.elastico;
    ctx.fillStyle = '#ff5d8f'; ctx.beginPath(); ctx.ellipse(ex, ey, parte.coque ? 30 : 11, parte.coque ? 7 : 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(ex - 3, ey - 2, parte.coque ? 12 : 4, 2, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

export function pintarOmbre(ctx, tinta, cx, alfa = 1) {
  const y0 = cx.y0 + (cx.y1 - cx.y0) * 0.45;
  const fill = preenchimento(ctx, tinta, cx);
  ctx.save();
  ctx.globalAlpha = alfa;
  // máscara de degradê: pinta a cor e apaga a parte de cima aos poucos
  const g = ctx.createLinearGradient(0, y0, 0, cx.y1);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,1)');
  if (typeof fill === 'string') {
    const [r, gg, b] = hex(fill);
    const g2 = ctx.createLinearGradient(0, y0, 0, cx.y1);
    g2.addColorStop(0, `rgba(${r},${gg},${b},0)`); g2.addColorStop(0.55, `rgba(${r},${gg},${b},.85)`); g2.addColorStop(1, `rgba(${r},${gg},${b},1)`);
    ctx.fillStyle = g2;
  } else ctx.fillStyle = fill;
  ctx.fillRect(cx.x0 - 4, y0, cx.x1 - cx.x0 + 8, cx.y1 - y0 + 6);
  ctx.restore();
}

export function pintarMechaVetor(ctx, tinta, x, cx, alfa = 1) {
  if (!tinta) return;
  const px = cx.x0 + ((x + 1) / 2) * (cx.x1 - cx.x0);
  ctx.save();
  ctx.globalAlpha = alfa;
  ctx.strokeStyle = preenchimento(ctx, tinta, cx);
  ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(200 + (px - 200) * 0.3, cx.y0 - 10); ctx.quadraticCurveTo(px, (cx.y0 + cx.y1) / 2 - 40, px + (px - 200) * 0.12, cx.y1 + 10); ctx.stroke();
  ctx.restore();
}

function aluminio(ctx, x, cx, tinta) {
  const px = cx.x0 + ((x + 1) / 2) * (cx.x1 - cx.x0);
  const y0 = (cx.y0 + cx.y1) / 2 - 30; const y1 = Math.min(cx.y1 - 6, y0 + 110);
  const g = ctx.createLinearGradient(px - 12, 0, px + 12, 0);
  g.addColorStop(0, '#9aa3b2'); g.addColorStop(0.45, '#f4f6fa'); g.addColorStop(1, '#a7b0bf');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(px - 12, y0, 24, y1 - y0, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(110,120,140,.5)'; ctx.lineWidth = 1;
  for (let y = y0 + 16; y < y1; y += 18) { ctx.beginPath(); ctx.moveTo(px - 12, y); ctx.lineTo(px + 12, y + 3); ctx.stroke(); }
  if (tinta) { ctx.fillStyle = preenchimento(ctx, tinta, cx); ctx.fillRect(px - 9, y0 - 6, 18, 7); }
}

function textura(ctx, g, parte, cx, look) {
  const tipo = g.tipo;
  ctx.lineCap = 'round';
  // fios
  ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 2;
  if (parte.tranca) {
    ctx.strokeStyle = 'rgba(0,0,0,.18)';
    for (let y = cx.y0; y < cx.y1; y += 24) { ctx.beginPath(); ctx.moveTo(280, y + 262 % 24); ctx.quadraticCurveTo(296, y + 8, 312, y + 2); ctx.stroke(); }
  } else if (tipo === 'crespo' || tipo === 'cacheado') {
    const r = rng(parte.lugar === 'tras' ? 11 : 12);
    const n = tipo === 'crespo' ? 60 : 40;
    for (let k = 0; k < n; k++) {
      const x = cx.x0 + r() * (cx.x1 - cx.x0); const y = cx.y0 + r() * (cx.y1 - cx.y0); const rr = tipo === 'crespo' ? 4 + r() * 3 : 6 + r() * 5;
      ctx.beginPath(); ctx.arc(x, y, rr, r() * TAU, r() * TAU + 4); ctx.stroke();
    }
  } else {
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      const x0 = 200 + i * 9; const x1 = 200 + i * (parte.lugar === 'tras' ? 24 : 18);
      ctx.moveTo(x0, cx.y0 + 6);
      if (tipo === 'ondulado') ctx.bezierCurveTo(x1 - 12, cx.y0 + (cx.y1 - cx.y0) * 0.35, x1 + 14, cx.y0 + (cx.y1 - cx.y0) * 0.65, x1, cx.y1);
      else ctx.quadraticCurveTo(x1, cx.y0 + (cx.y1 - cx.y0) * 0.4, x1, cx.y1);
      ctx.stroke();
    }
  }
  // brilho
  // mais discreto no cabelo escuro (senão vira uma faixa cinza)
  const claro = hex(S.corDoCabelo(look)).reduce((a, b) => a + b, 0) / 765;
  ctx.strokeStyle = `rgba(255,255,255,${((look.cabelo.penteado === 'liso' ? 0.5 : 0.3) * (0.35 + 0.65 * claro)).toFixed(2)})`;
  ctx.lineWidth = look.cabelo.penteado === 'liso' ? 12 : 9;
  if (parte.coque) { ctx.beginPath(); ctx.arc(200, parte.path ? 98 : 98, 30, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke(); }
  else if (!parte.tranca) { ctx.beginPath(); ctx.ellipse(200, 222, 104, 100, 0, Math.PI * 1.18, Math.PI * 1.55); ctx.stroke(); }
}

function maquiagemVetor(ctx, look, g, onde) {
  const m = look.maq;
  if (onde === 'pele') {
    if (m.base) { ctx.fillStyle = rgba(S.porId(S.BASES, m.base).cor, 0.45); ctx.fillRect(80, 110, 240, 280); }
    if (m.blush) {
      const cor = S.porId(S.BLUSHES, m.blush).cor;
      for (const s of [-1, 1]) {
        const gr = ctx.createRadialGradient(200 + s * 66, 304, 2, 200 + s * 66, 304, 30);
        gr.addColorStop(0, rgba(cor, 0.6)); gr.addColorStop(1, rgba(cor, 0));
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(200 + s * 66, 304, 32, 22, 0, 0, TAU); ctx.fill();
      }
    }
    m.pinturinhas.forEach((id, k) => {
      const pos = [[268, 296], [132, 296], [244, 344]][k % 3];
      desenharPinturinha(ctx, id, pos[0], pos[1], 1);
    });
    if (m.brilho) faiscas(ctx, { x0: 120, y0: 270, x1: 280, y1: 320 }, 14, 21, 'rgba(255,255,255,.95)', 1.5);
  } else if (onde === 'palpebras' && m.sombras.length) {
    for (const o of g.olhos) {
      const cores = m.sombras.map((id) => S.porId(S.SOMBRAS, id).cor);
      const gr = ctx.createLinearGradient(o.x - 30, 0, o.x + 30, 0);
      const lst = o.x < 200 ? [...cores].reverse() : cores;
      lst.forEach((c, k) => gr.addColorStop(lst.length === 1 ? 0 : k / (lst.length - 1), rgba(c, 0.85)));
      if (lst.length === 1) gr.addColorStop(1, rgba(lst[0], 0.85));
      ctx.fillStyle = gr; ctx.fillRect(o.x - 34, o.y - 44, 68, 50);
    }
    if (m.sombras.some((id) => S.porId(S.SOMBRAS, id).efeito === 'glitter')) for (const o of g.olhos) faiscas(ctx, { x0: o.x - 26, y0: o.y - 34, x1: o.x + 26, y1: o.y - 14 }, 6, o.x, '#fff', 1);
  }
}

// ---------- pinturinhas, desenhos de unha e adesivos ----------
export function coracao(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.7, y - s * 1.3, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.7, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s * 0.9);
  ctx.fill();
}
export function estrela(ctx, x, y, r, pontas = 5) {
  ctx.beginPath();
  for (let k = 0; k < pontas * 2; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / pontas; const rr = k % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
}
function flor(ctx, x, y, r, cor, miolo = '#ffd23f') {
  ctx.fillStyle = cor;
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, 0, TAU); ctx.fill(); }
  ctx.fillStyle = miolo; ctx.beginPath(); ctx.arc(x, y, r * 0.38, 0, TAU); ctx.fill();
}
function borboleta(ctx, x, y, r, cor) {
  ctx.fillStyle = cor;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(x + s * r * 0.55, y - r * 0.3, r * 0.6, r * 0.5, s * 0.5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + s * r * 0.45, y + r * 0.45, r * 0.42, r * 0.36, -s * 0.4, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = '#4a2a5a'; ctx.beginPath(); ctx.ellipse(x, y, r * 0.14, r * 0.7, 0, 0, TAU); ctx.fill();
}
function arcoIris(ctx, x, y, r) {
  ctx.lineWidth = r * 0.22; ctx.lineCap = 'butt';
  ARCOIRIS.slice(0, 5).forEach((c, k) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(x, y + r * 0.4, r - k * r * 0.2, Math.PI, TAU); ctx.stroke(); });
}
export function desenharPinturinha(ctx, id, x, y, s = 1) {
  const it = S.porId(S.PINTURINHAS, id);
  if (!it) return;
  ctx.save();
  if (id === 'coracao') { ctx.fillStyle = it.cor; coracao(ctx, x, y, 9 * s); }
  else if (id === 'estrela') { ctx.fillStyle = it.cor; estrela(ctx, x, y, 11 * s); }
  else if (id === 'sardinhas') { ctx.fillStyle = rgba(it.cor, 0.7); for (const [dx, dy] of [[-10, -3], [0, 2], [10, -2], [-5, 7], [6, 8]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, 2.2 * s, 0, TAU); ctx.fill(); } }
  else if (id === 'arcoiris') arcoIris(ctx, x, y, 13 * s);
  else if (id === 'lua') { ctx.fillStyle = it.cor; ctx.beginPath(); ctx.arc(x, y, 10 * s, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(x + 5 * s, y - 3 * s, 8.5 * s, 0, TAU); ctx.fill(); }
  else if (id === 'borboleta') borboleta(ctx, x, y, 11 * s, it.cor);
  ctx.restore();
}
// desenho de unha, nas coordenadas do canvas da unha (u, v em pixels)
export function estampa(ctx, id, x, y, s, corBase) {
  const it = S.porId(S.DESENHOS, id);
  if (!it) return;
  const claro = corBase && hex(corBase).reduce((a, b) => a + b, 0) > 600;
  ctx.save();
  if (id === 'bolinhas') { ctx.fillStyle = claro ? '#ff5d8f' : '#fff'; for (const [dx, dy] of [[0, 0], [-0.55, -0.6], [0.55, -0.5], [-0.45, 0.6], [0.5, 0.7]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, s * 0.18, 0, TAU); ctx.fill(); } }
  else if (id === 'listras') { ctx.strokeStyle = claro ? '#7a4fd8' : '#fff'; ctx.lineWidth = s * 0.18; for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(x - s * 2, y + k * s * 0.5 - s); ctx.lineTo(x + s * 2, y + k * s * 0.5 + s); ctx.stroke(); } }
  else if (id === 'coracoes') { ctx.fillStyle = claro ? it.cor : '#fff'; coracao(ctx, x, y + s * 0.15, s * 0.42); coracao(ctx, x - s * 0.5, y - s * 0.55, s * 0.24); coracao(ctx, x + s * 0.5, y - s * 0.45, s * 0.2); }
  else if (id === 'estrelas') { ctx.fillStyle = it.cor; estrela(ctx, x, y, s * 0.55); ctx.fillStyle = '#fff'; estrela(ctx, x + s * 0.55, y - s * 0.6, s * 0.2); }
  else if (id === 'flores') flor(ctx, x, y, s * 0.55, claro ? it.cor : '#fff');
  else if (id === 'nuvens') { ctx.fillStyle = claro ? '#8fd0ff' : '#fff'; for (const [dx, dy, r] of [[-0.3, 0.05, 0.3], [0.05, -0.12, 0.38], [0.38, 0.06, 0.28]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU); ctx.fill(); } }
  else if (id === 'arcoiris') arcoIris(ctx, x, y, s * 0.6);
  else if (id === 'borboletas') borboleta(ctx, x, y, s * 0.5, claro ? it.cor : '#fff');
  ctx.restore();
}
export function desenharAdesivo(ctx, id, x, y, r) {
  ctx.save();
  if (id === 'pedrinha' || id === 'diamante') {
    const cor = id === 'diamante' ? '#bfe8ff' : '#e9f6ff';
    ctx.fillStyle = escurecer(cor, 0.25);
    ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.fill();
    ctx.fillStyle = cor; ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; ctx.lineTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62); } ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; estrelinha(ctx, x - r * 0.25, y - r * 0.25, r * 0.22);
  } else if (id === 'perola') {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    g.addColorStop(0, '#fff'); g.addColorStop(1, '#e6d8e2');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 0.85, 0, TAU); ctx.fill();
  } else if (id === 'estrela') { ctx.fillStyle = '#e0a810'; estrela(ctx, x, y, r * 1.05); ctx.fillStyle = '#ffe066'; estrela(ctx, x, y, r * 0.8); }
  else if (id === 'coracao') { ctx.fillStyle = '#c81d4a'; coracao(ctx, x, y + 1, r * 0.85); ctx.fillStyle = '#ff4f7a'; coracao(ctx, x, y, r * 0.7); }
  else if (id === 'cereja') { ctx.strokeStyle = '#3f8a3a'; ctx.lineWidth = r * 0.18; ctx.beginPath(); ctx.moveTo(x - r * 0.4, y); ctx.quadraticCurveTo(x, y - r * 1.2, x + r * 0.4, y); ctx.stroke(); ctx.fillStyle = '#e8344a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * r * 0.45, y + r * 0.2, r * 0.42, 0, TAU); ctx.fill(); } }
  else if (id === 'borboleta') borboleta(ctx, x, y, r, '#8fb8ff');
  else if (id === 'unicornio') {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y + r * 0.1, r * 0.7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(x - r * 0.2, y - r * 0.4); ctx.lineTo(x, y - r * 1.2); ctx.lineTo(x + r * 0.2, y - r * 0.4); ctx.fill();
    ctx.fillStyle = '#ff8fc4'; ctx.beginPath(); ctx.arc(x - r * 0.5, y - r * 0.2, r * 0.25, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a1a24'; ctx.beginPath(); ctx.arc(x + r * 0.2, y, r * 0.09, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function acessorio(ctx, look, g) {
  const id = look.cabelo.acessorio;
  const it = S.porId(S.ACESSORIOS, id);
  if (!it) return;
  const topo = g.bicho ? 116 : 96;
  ctx.save();
  if (id === 'laco') {
    const x = g.bicho ? 236 : 266; const y = g.bicho ? 128 : 128;
    ctx.fillStyle = escurecer(it.cor, 0.15);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + s * 18, y - 26, x + s * 40, y - 14, x + s * 34, y + 6); ctx.bezierCurveTo(x + s * 28, y + 18, x + s * 10, y + 8, x, y); ctx.fill(); }
    ctx.fillStyle = it.cor; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(x - 18, y - 8, 6, 3, -0.5, 0, TAU); ctx.fill();
  } else if (id === 'presilha' || id === 'estrelas') {
    for (const [x, y, a] of [[124, 172, -0.6], [140, 154, -0.4]]) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      if (id === 'estrelas') { ctx.fillStyle = it.cor; estrela(ctx, 0, 0, 11); }
      else { ctx.fillStyle = it.cor; ctx.beginPath(); ctx.roundRect(-16, -5, 32, 10, 5); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-12, -3, 18, 2); }
      ctx.restore();
    }
  } else if (id === 'tiara' || id === 'perolas') {
    ctx.strokeStyle = it.cor; ctx.lineWidth = id === 'perolas' ? 2 : 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(200, g.bicho ? 170 : 222, g.bicho ? 70 : 118, g.bicho ? 60 : 112, 0, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    if (id === 'perolas') {
      for (let k = 0; k <= 14; k++) { const a = Math.PI * (1.12 + 0.76 * (k / 14)); desenharAdesivo(ctx, 'perola', 200 + Math.cos(a) * (g.bicho ? 70 : 118), (g.bicho ? 170 : 222) + Math.sin(a) * (g.bicho ? 60 : 112), 6); }
    } else { ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(200, 220, 116, 110, 0, Math.PI * 1.25, Math.PI * 1.5); ctx.stroke(); }
  } else if (id === 'flores') {
    for (const [x, y, r] of [[260, 140, 13], [284, 162, 10], [238, 128, 9]]) flor(ctx, x, y, r, it.cor);
  } else if (id === 'coroa') {
    ctx.fillStyle = it.cor;
    ctx.beginPath(); ctx.moveTo(160, topo + 20); ctx.lineTo(164, topo - 20); ctx.lineTo(182, topo); ctx.lineTo(200, topo - 30); ctx.lineTo(218, topo); ctx.lineTo(236, topo - 20); ctx.lineTo(240, topo + 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff4f7a'; ctx.beginPath(); ctx.arc(200, topo + 6, 6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4d9cff'; ctx.beginPath(); ctx.arc(176, topo + 9, 4, 0, TAU); ctx.arc(224, topo + 9, 4, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; estrelinha(ctx, 214, topo - 6, 2);
  } else if (id === 'orelhas') {
    ctx.strokeStyle = '#3a2a40'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(200, 222, 120, 114, 0, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#3a2a40'; ctx.beginPath(); ctx.moveTo(200 + s * 50, 116); ctx.lineTo(200 + s * 84, 70); ctx.lineTo(200 + s * 94, 134); ctx.closePath(); ctx.fill();
      ctx.fillStyle = it.cor; ctx.beginPath(); ctx.moveTo(200 + s * 62, 118); ctx.lineTo(200 + s * 83, 88); ctx.lineTo(200 + s * 88, 128); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

// ---------- mão e pé ----------
const cacheMao = new Map();
export function geometriaMao(pes, bicho = false) {
  const chave = `${pes}|${bicho}`;
  if (cacheMao.has(chave)) return cacheMao.get(chave);
  let dedos;
  let corpo;
  if (!pes) {
    const enc = bicho ? 0.78 : 1;
    dedos = [
      { bx: 130, by: 410, ang: -46, len: 88 * enc, w: 46 },
      { bx: 158, by: 322, ang: -12, len: 126 * enc, w: 42 },
      { bx: 202, by: 308, ang: -2, len: 142 * enc, w: 44 },
      { bx: 246, by: 316, ang: 8, len: 130 * enc, w: 42 },
      { bx: 284, by: 338, ang: 18, len: 102 * enc, w: 36 },
    ];
    corpo = new Path2D();
    corpo.moveTo(130, 500); corpo.bezierCurveTo(118, 440, 108, 400, 126, 352); corpo.bezierCurveTo(140, 314, 250, 300, 290, 330);
    corpo.bezierCurveTo(316, 352, 310, 420, 290, 500); corpo.closePath();
  } else {
    dedos = [
      { bx: 140, by: 232, ang: -8, len: 64, w: 64 },
      { bx: 202, by: 214, ang: 2, len: 50, w: 44 },
      { bx: 246, by: 226, ang: 10, len: 44, w: 40 },
      { bx: 284, by: 246, ang: 18, len: 38, w: 36 },
      { bx: 316, by: 272, ang: 28, len: 32, w: 32 },
    ];
    corpo = new Path2D();
    corpo.moveTo(106, 500); corpo.bezierCurveTo(96, 400, 98, 280, 128, 226); corpo.bezierCurveTo(170, 196, 290, 210, 330, 262);
    corpo.bezierCurveTo(350, 300, 320, 400, 300, 500); corpo.closePath();
  }
  const unhas = dedos.map((d) => {
    const a = (d.ang * Math.PI) / 180;
    const ux = Math.sin(a); const uy = -Math.cos(a);
    const dist = d.len - d.w * (pes ? 0.42 : 0.5);
    return { cx: d.bx + ux * dist, cy: d.by + uy * dist, ang: a, hw: d.w * (pes ? 0.34 : 0.32), hh: d.w * (pes ? 0.36 : 0.46) };
  });
  const g = { dedos, corpo, unhas, pes };
  cacheMao.set(chave, g);
  return g;
}

// formato da unha em unidades locais (u, v de -1 a 1; a ponta fica em v = -1)
const cacheUnha = new Map();
export function caminhoUnha(formato) {
  if (cacheUnha.has(formato)) return cacheUnha.get(formato);
  const p = new Path2D();
  p.moveTo(-1, 0.85);
  if (formato === 'quadrado') { p.lineTo(-1, -0.82); p.quadraticCurveTo(-1, -1, -0.8, -1); p.lineTo(0.8, -1); p.quadraticCurveTo(1, -1, 1, -0.82); }
  else if (formato === 'amendoado') { p.lineTo(-1, -0.15); p.bezierCurveTo(-0.95, -0.75, -0.3, -1.2, 0, -1.25); p.bezierCurveTo(0.3, -1.2, 0.95, -0.75, 1, -0.15); }
  else { p.lineTo(-1, -0.25); p.bezierCurveTo(-1, -1.1, 1, -1.1, 1, -0.25); }
  p.lineTo(1, 0.85); p.quadraticCurveTo(0, 1.15, -1, 0.85); p.closePath();
  cacheUnha.set(formato, p);
  return p;
}
// tamanho do canvas de cada unha: u de -1.2 a 1.2 e v de -1.35 a 1.25
export const UNHA_W = 60; export const UNHA_H = 80;
export const unhaParaPx = (u, v) => [((u + 1.2) / 2.4) * UNHA_W, ((v + 1.35) / 2.6) * UNHA_H];
export const pxParaUnha = (x, y) => [(x / UNHA_W) * 2.4 - 1.2, (y / UNHA_H) * 2.6 - 1.35];

// estado de cada unha: { formato, canvas, camadas, base, cuticula (0..1), brilho, molhado, adesivos: [{id,u,v}] }
export function desenharMao(ctx, look, unhas, opts = {}) {
  const c = S.clientePorId(look.c);
  const g = geometriaMao(!!opts.pes, c.tipo !== 'pessoa');
  const pele = S.corDaPele(c);
  const sombra = escurecer(pele, 0.14);
  ctx.save();
  ctx.fillStyle = sombra; ctx.fill(g.corpo);
  for (const d of g.dedos) {
    ctx.save(); ctx.translate(d.bx, d.by); ctx.rotate((d.ang * Math.PI) / 180);
    ctx.fillStyle = sombra; ctx.beginPath(); ctx.roundRect(-d.w / 2 - 2, -d.len - 2, d.w + 4, d.len + 34, d.w / 2 + 2); ctx.fill();
    ctx.restore();
  }
  const gr = ctx.createLinearGradient(0, 200, 0, 480);
  gr.addColorStop(0, clarear(pele, 0.1)); gr.addColorStop(1, pele);
  ctx.fillStyle = gr; ctx.fill(g.corpo);
  for (const d of g.dedos) {
    ctx.save(); ctx.translate(d.bx, d.by); ctx.rotate((d.ang * Math.PI) / 180);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.roundRect(-d.w / 2, -d.len, d.w, d.len + 30, d.w / 2); ctx.fill();
    if (!opts.pes) { ctx.strokeStyle = rgba(escurecer(pele, 0.3), 0.35); ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-d.w * 0.22, -d.len * 0.42); ctx.quadraticCurveTo(0, -d.len * 0.38, d.w * 0.22, -d.len * 0.42); ctx.stroke(); }
    ctx.restore();
  }
  if (opts.molhado) {
    ctx.fillStyle = 'rgba(255,255,255,.6)';
    const r = rng(6);
    for (let k = 0; k < 16; k++) { ctx.beginPath(); ctx.ellipse(110 + r() * 200, 240 + r() * 200, 2.4, 4, 0, 0, TAU); ctx.fill(); }
  }
  g.unhas.forEach((u, i) => desenharUnha(ctx, u, unhas?.[i], opts));
  ctx.restore();
  return g;
}

function desenharUnha(ctx, u, st, opts) {
  const formato = st?.formato ?? 'redondo';
  const path = caminhoUnha(formato);
  ctx.save();
  ctx.translate(u.cx, u.cy); ctx.rotate(u.ang); ctx.scale(u.hw, u.hh);
  ctx.fillStyle = '#ffd4cf'; ctx.fill(path);
  ctx.save(); ctx.clip(path);
  ctx.fillStyle = '#fff1ec'; ctx.fillRect(-1.3, -1.4, 2.6, 0.5);
  if (st?.canvas) {
    ctx.globalAlpha = st.camadas >= 2 ? 1 : 0.72;
    ctx.drawImage(st.canvas, -1.2, -1.35, 2.4, 2.6);
    ctx.globalAlpha = 1;
  }
  if (st?.extra) ctx.drawImage(st.extra, -1.2, -1.35, 2.4, 2.6);
  if (st && st.cuticula > 0) { ctx.fillStyle = `rgba(240,160,160,${0.55 * st.cuticula})`; ctx.beginPath(); ctx.ellipse(0, 1.05, 1.1, 0.32, 0, 0, TAU); ctx.fill(); }
  // brilho da base / top coat / esmalte molhado
  const brilho = (st?.base ? 0.25 : 0.12) + (st?.brilho ? 0.45 : 0) + (st?.molhado ? 0.15 : 0);
  ctx.fillStyle = `rgba(255,255,255,${brilho})`;
  ctx.beginPath(); ctx.ellipse(-0.42, -0.2, 0.2, 0.62, 0.1, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.4 / u.hw; ctx.strokeStyle = 'rgba(160,90,90,.45)'; ctx.stroke(path);
  ctx.restore();
  if (st?.adesivos?.length) {
    for (const a of st.adesivos) {
      const x = u.cx + (a.u * u.hw) * Math.cos(u.ang) - (a.v * u.hh) * Math.sin(u.ang);
      const y = u.cy + (a.u * u.hw) * Math.sin(u.ang) + (a.v * u.hh) * Math.cos(u.ang);
      desenharAdesivo(ctx, a.id, x, y, Math.min(u.hw, u.hh) * 0.55);
    }
  }
}

export function pontoNaUnha(u, x, y) {
  const dx = x - u.cx; const dy = y - u.cy;
  const c = Math.cos(-u.ang); const s = Math.sin(-u.ang);
  return [(dx * c - dy * s) / u.hw, (dx * s + dy * c) / u.hh];
}
export function dentroDaUnha(formato, uu, vv) {
  const t = testador();
  t.setTransform(100, 0, 0, 100, 0, 0);
  const r = t.isPointInPath(caminhoUnha(formato), uu * 100, vv * 100);
  t.setTransform(1, 0, 0, 1, 0, 0);
  return r;
}

// ---------- fundo do salão ----------
export function desenharFundo(ctx, w, h, decor = {}, escuro = false) {
  const par = S.porId(S.DECOR.parede, decor.parede ?? 'listras') ?? S.DECOR.parede[0];
  const base = escuro ? escurecer(par.cor, 0.78) : par.cor;
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  const det = escuro ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.55)';
  const det2 = escuro ? 'rgba(255,255,255,.08)' : rgba(escurecer(par.cor, 0.12), 0.55);
  ctx.save();
  if (par.id === 'listras') { ctx.fillStyle = det; for (let x = 0; x < w; x += 36) ctx.fillRect(x, 0, 16, h); }
  else if (par.id === 'bolinhas') { ctx.fillStyle = det2; for (let y = 14; y < h; y += 34) for (let x = (y / 34) % 2 ? 30 : 13; x < w; x += 34) { ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill(); } }
  else if (par.id === 'estrelas') { ctx.fillStyle = escuro ? 'rgba(255,240,180,.16)' : 'rgba(255,200,80,.5)'; for (let y = 20; y < h; y += 46) for (let x = (y / 46) % 2 ? 40 : 16; x < w; x += 48) estrela(ctx, x, y, 7); }
  else if (par.id === 'nuvens') { ctx.fillStyle = det; for (let y = 30; y < h; y += 80) for (let x = (y / 80) % 2 ? 70 : 10; x < w; x += 120) { for (const [dx, dy, r] of [[0, 0, 14], [16, -8, 18], [34, 0, 13]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, TAU); ctx.fill(); } } }
  else if (par.id === 'floral') { for (let y = 24; y < h; y += 56) for (let x = (y / 56) % 2 ? 44 : 14; x < w; x += 60) flor(ctx, x, y, 8, escuro ? 'rgba(255,170,200,.18)' : 'rgba(255,150,190,.5)', escuro ? 'rgba(255,220,120,.2)' : 'rgba(255,210,80,.7)'); }
  ctx.restore();
  // rodapé
  ctx.fillStyle = escuro ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.5)';
  ctx.fillRect(0, h - 10, w, 10);
  // espelho no canto de cima
  const esp = S.porId(S.DECOR.espelho, decor.espelho ?? 'redondo') ?? S.DECOR.espelho[0];
  const ex = w - 46; const ey = 54;
  ctx.save();
  if (esp.id === 'coracao') { ctx.fillStyle = esp.cor; coracao(ctx, ex, ey + 6, 40); ctx.fillStyle = escuro ? '#3a4a66' : '#d8ecff'; coracao(ctx, ex, ey + 6, 32); }
  else {
    ctx.fillStyle = esp.cor; ctx.beginPath(); ctx.ellipse(ex, ey, 40, 50, 0, 0, TAU); ctx.fill();
    const gv = ctx.createLinearGradient(ex - 30, ey - 40, ex + 30, ey + 40);
    gv.addColorStop(0, escuro ? '#4a5a7a' : '#eef7ff'); gv.addColorStop(1, escuro ? '#26304a' : '#bcd8f2');
    ctx.fillStyle = gv; ctx.beginPath(); ctx.ellipse(ex, ey, 31, 41, 0, 0, TAU); ctx.fill();
    if (esp.id === 'luzes') { ctx.fillStyle = '#fff6c8'; for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; ctx.beginPath(); ctx.arc(ex + Math.cos(a) * 40, ey + Math.sin(a) * 50, 4.5, 0, TAU); ctx.fill(); } }
  }
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(ex - 12, ey - 16, 5, 12, 0.4, 0, TAU); ctx.fill();
  ctx.restore();
  // planta no canto de baixo
  const pl = decor.planta ?? 'nenhuma';
  if (pl !== 'nenhuma') {
    const px = 34; const py = h - 10;
    ctx.save();
    if (pl === 'samambaia') { ctx.strokeStyle = '#3f9a5a'; ctx.lineWidth = 3; for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(px, py - 30); ctx.quadraticCurveTo(px + k * 14, py - 80, px + k * 22, py - 60 + Math.abs(k) * 8); ctx.stroke(); } }
    else if (pl === 'flores') { ctx.strokeStyle = '#3f9a5a'; ctx.lineWidth = 3; for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(px, py - 30); ctx.lineTo(px + k * 16, py - 72 - (k ? 0 : 10)); ctx.stroke(); flor(ctx, px + k * 16, py - 72 - (k ? 0 : 10), 9, ['#ff8fb8', '#ffd23f', '#b99cff'][k + 1], '#fff3c4'); } }
    else if (pl === 'cacto') { ctx.fillStyle = '#5fb36a'; ctx.beginPath(); ctx.roundRect(px - 10, py - 80, 20, 54, 10); ctx.fill(); ctx.beginPath(); ctx.roundRect(px - 24, py - 64, 12, 26, 6); ctx.roundRect(px + 12, py - 70, 12, 26, 6); ctx.fill(); ctx.fillStyle = '#ff8fb8'; ctx.beginPath(); ctx.arc(px, py - 82, 6, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#d9825b'; ctx.beginPath(); ctx.moveTo(px - 22, py - 32); ctx.lineTo(px + 22, py - 32); ctx.lineTo(px + 16, py); ctx.lineTo(px - 16, py); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c56f4a'; ctx.fillRect(px - 24, py - 36, 48, 8);
    ctx.restore();
  }
}

// ---------- miniaturas (mural, escolha do cliente, pedidos) ----------
export function miniatura(look, largura = 90, opts = {}) {
  const alt = Math.round(largura * 1.12);
  const cv = document.createElement('canvas');
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  cv.width = Math.round(largura * dpr); cv.height = Math.round(alt * dpr);
  cv.style.width = `${largura}px`; cv.style.height = `${alt}px`;
  const ctx = cv.getContext('2d');
  const esc = (largura * dpr) / 360;
  ctx.scale(esc, esc);
  if (opts.fundo !== false) {
    const g = ctx.createRadialGradient(180, 180, 20, 180, 200, 260);
    g.addColorStop(0, opts.cor1 ?? '#fff2f8'); g.addColorStop(1, opts.cor2 ?? '#ffd6e8');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 360, 404);
  }
  ctx.translate(-20, -28);
  desenharCliente(ctx, look, { vetor: true, expr: opts.expr ?? 'normal', decor: opts.decor });
  return cv;
}

// ---------- ícones (SVG) ----------
const svg = (corpo, vb = '0 0 48 48') => `<svg viewBox="${vb}" aria-hidden="true">${corpo}</svg>`;
const frasco = (cor, tampa = '#fff') => `<rect x="15" y="16" width="18" height="26" rx="6" fill="${cor}"/><rect x="18" y="8" width="12" height="9" rx="2" fill="${tampa}" stroke="#d9c4d8"/><rect x="18" y="22" width="12" height="8" rx="2" fill="#fff" opacity=".7"/>`;
const pincelSvg = (cor) => `<path d="M30 6l6 6-14 18-6-6z" fill="#c9a27a"/><path d="M16 24l6 6-4 4c-3 3-8 3-10 1 2-2 2-5 3-7z" fill="${cor}"/><path d="M30 6l6 6-2 2-6-6z" fill="#9aa3b2"/>`;
// ids únicos para os gradientes dos SVGs (vários ícones iguais na mesma tela)
let contaIds = 0;
const uid = (nome) => `sal-${nome}-${++contaIds}`;
export const FERRAMENTAS_SVG = {
  sabonete: () => svg(`<ellipse cx="24" cy="30" rx="16" ry="10" fill="#ffc2da"/><ellipse cx="24" cy="27" rx="13" ry="7" fill="#ffd9e8"/><circle cx="14" cy="14" r="5" fill="#e6f4ff" stroke="#9ccfff"/><circle cx="26" cy="10" r="4" fill="#e6f4ff" stroke="#9ccfff"/><circle cx="34" cy="17" r="3" fill="#e6f4ff" stroke="#9ccfff"/>`),
  agua: () => svg(`<path d="M10 12h16l4 6H14z" fill="#9aa3b2"/><circle cx="22" cy="24" r="9" fill="#cfd8e6"/><g fill="#4da6ff"><circle cx="14" cy="36" r="2.4"/><circle cx="22" cy="40" r="2.4"/><circle cx="30" cy="36" r="2.4"/><circle cx="18" cy="44" r="1.8"/><circle cx="27" cy="44" r="1.8"/></g><path d="M26 12l14-6v6z" fill="#7a8598"/>`),
  esfoliante: () => svg(`<rect x="10" y="20" width="28" height="20" rx="6" fill="#ffb3c7"/><rect x="8" y="14" width="32" height="8" rx="3" fill="#ff8fab"/><g fill="#c94f6d"><circle cx="18" cy="30" r="1.5"/><circle cx="25" cy="34" r="1.5"/><circle cx="30" cy="28" r="1.5"/><circle cx="21" cy="25" r="1.2"/></g>`),
  cotonete: () => svg(`<rect x="22" y="10" width="4" height="30" rx="2" fill="#7fb8ff" transform="rotate(30 24 24)"/><ellipse cx="17" cy="11" rx="5" ry="7" fill="#fff" stroke="#ddd" transform="rotate(30 17 11)"/><ellipse cx="31" cy="37" rx="5" ry="7" fill="#fff" stroke="#ddd" transform="rotate(30 31 37)"/>`),
  vapor: () => svg(`<rect x="12" y="26" width="24" height="16" rx="5" fill="#9fe0c8"/><rect x="20" y="20" width="8" height="8" rx="2" fill="#7cc7ad"/><path d="M18 16q-4-5 0-10M24 16q4-5 0-10M30 16q-4-5 0-10" stroke="#9ab" stroke-width="2.4" fill="none" stroke-linecap="round"/>`),
  mascara: (cor = '#9cc98a') => svg(`<ellipse cx="24" cy="30" rx="16" ry="11" fill="#fff" stroke="#e5d3e0"/><ellipse cx="24" cy="27" rx="13" ry="6" fill="${cor}"/><path d="M30 6l4 4-10 14-3-3z" fill="#c9a27a"/>`),
  toalha: () => svg(`<rect x="8" y="12" width="32" height="26" rx="6" fill="#ffd6e6"/><path d="M8 20h32M8 30h32" stroke="#ffb3cf" stroke-width="3"/><rect x="8" y="12" width="32" height="5" rx="2" fill="#fff"/>`),
  tonico: () => svg(`<rect x="16" y="18" width="16" height="24" rx="5" fill="#bfe8ff"/><rect x="20" y="10" width="8" height="9" fill="#7a8598"/><path d="M28 12h6" stroke="#7a8598" stroke-width="3"/><g fill="#9fd4ff"><circle cx="40" cy="8" r="1.6"/><circle cx="42" cy="14" r="1.6"/><circle cx="38" cy="18" r="1.3"/></g>`),
  hidratante: () => svg(`<rect x="10" y="22" width="28" height="18" rx="6" fill="#fff0f6" stroke="#ffc2da"/><rect x="8" y="16" width="32" height="8" rx="3" fill="#ffc2da"/><path d="M18 30q6 4 12 0" stroke="#ff8fb8" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  xampu: () => svg(frasco('#ff8fb8', '#ffd9e8') + '<circle cx="38" cy="12" r="4" fill="#e6f4ff" stroke="#9ccfff"/><circle cx="10" cy="20" r="3" fill="#e6f4ff" stroke="#9ccfff"/>'),
  condicionador: () => svg(frasco('#b99cff', '#efe6ff')),
  toalhaQuente: () => svg(`<rect x="8" y="18" width="32" height="20" rx="8" fill="#ffd6e6"/><path d="M8 26h32" stroke="#ffb3cf" stroke-width="3"/><path d="M16 14q-3-4 0-8M24 14q3-4 0-8M32 14q-3-4 0-8" stroke="#ff9a7a" stroke-width="2.4" fill="none" stroke-linecap="round"/>`),
  secador: () => svg(`<path d="M8 14h22a10 10 0 0 1 0 20H8z" fill="#ff8fb8"/><circle cx="30" cy="24" r="6" fill="#ffd9e8"/><rect x="14" y="30" width="8" height="14" rx="3" fill="#e06b9a"/><path d="M38 18h6M38 24h8M38 30h6" stroke="#9ab" stroke-width="2.4" stroke-linecap="round"/>`),
  escova: () => svg(`<rect x="8" y="10" width="20" height="16" rx="8" fill="#b99cff"/><g stroke="#5a3f9a" stroke-width="2"><path d="M12 26v6M17 26v6M22 26v6"/></g><rect x="24" y="16" width="18" height="6" rx="3" fill="#8f6fe0" transform="rotate(30 24 16)"/>`),
  tesoura: () => svg(`<circle cx="14" cy="34" r="6" fill="none" stroke="#ff5d8f" stroke-width="4"/><circle cx="30" cy="36" r="6" fill="none" stroke="#ff5d8f" stroke-width="4"/><path d="M17 29L36 6M27 31L14 6" stroke="#9aa3b2" stroke-width="4" stroke-linecap="round"/>`),
  tinta: (cor = '#9a5cf0') => svg(`<path d="M8 30h22l-3 12H11z" fill="#fff" stroke="#ddd"/><ellipse cx="19" cy="30" rx="11" ry="4" fill="${cor}"/>` + pincelSvg(cor).replace('M30 6', 'M34 4')),
  relogio: () => svg(`<circle cx="24" cy="26" r="15" fill="#fff" stroke="#ff8fb8" stroke-width="4"/><path d="M24 26V17M24 26l6 4" stroke="#5a3f6a" stroke-width="3" stroke-linecap="round"/><rect x="20" y="5" width="8" height="5" rx="2" fill="#ff8fb8"/>`),
  chapinha: () => svg(`<rect x="8" y="10" width="8" height="30" rx="4" fill="#5a3f6a" transform="rotate(-8 12 25)"/><rect x="30" y="10" width="8" height="30" rx="4" fill="#5a3f6a" transform="rotate(8 34 25)"/><rect x="13" y="8" width="20" height="6" rx="3" fill="#ff8fb8"/>`),
  penteado: () => svg(`<path d="M10 22c0-10 6-16 14-16s14 6 14 16" fill="#7a4a2c"/><path d="M36 20q8 10 2 24-4-8-6-16" fill="#7a4a2c"/><ellipse cx="34" cy="20" rx="4" ry="3" fill="#ff5d8f"/>`),
  acessorio: () => svg(`<path d="M24 24c-6-10-18-8-16 2 2 8 12 4 16-2zM24 24c6-10 18-8 16 2-2 8-12 4-16-2z" fill="#ff5d8f"/><circle cx="24" cy="24" r="5" fill="#ff8fb8"/>`),
  tigela: () => svg(`<path d="M6 22h36a18 18 0 0 1-36 0z" fill="#bfe8ff"/><path d="M6 22h36" stroke="#7fb8ff" stroke-width="3"/><circle cx="18" cy="14" r="3" fill="#e6f4ff" stroke="#9ccfff"/><circle cx="28" cy="10" r="2.4" fill="#e6f4ff" stroke="#9ccfff"/>`),
  lixa: () => svg(`<rect x="20" y="4" width="8" height="40" rx="4" fill="#ffb3c7" transform="rotate(35 24 24)"/><rect x="21.5" y="8" width="5" height="32" rx="2.5" fill="#f08aa6" transform="rotate(35 24 24)"/>`),
  cuticula: () => svg(`<rect x="22" y="8" width="4" height="34" rx="2" fill="#9aa3b2" transform="rotate(30 24 24)"/><ellipse cx="15" cy="9" rx="5" ry="3" fill="#cfd8e6" transform="rotate(30 15 9)"/>`),
  base: () => svg(frasco('rgba(230,240,255,.9)', '#9aa3b2').replace('fill="rgba(230,240,255,.9)"', 'fill="#eaf2ff" stroke="#c9d6ea"')),
  esmalte: (cor = '#ff7eb6') => svg(`<rect x="13" y="20" width="22" height="22" rx="7" fill="${cor}" stroke="rgba(0,0,0,.12)"/><rect x="19" y="6" width="10" height="15" rx="3" fill="#3a2a40"/><ellipse cx="19" cy="28" rx="3" ry="6" fill="#fff" opacity=".45"/>`),
  segunda: (cor = '#ff7eb6') => svg(`<rect x="13" y="20" width="22" height="22" rx="7" fill="${cor}"/><rect x="19" y="6" width="10" height="15" rx="3" fill="#3a2a40"/><text x="24" y="37" font-size="13" font-weight="800" text-anchor="middle" fill="#fff">2</text>`),
  decoracao: (_, dg = uid('dg')) => svg(`<path d="M12 10h12v28a6 6 0 0 1-12 0z" fill="#ff7eb6"/><path d="M12 10h12v8H12z" fill="#fff"/><path d="M28 10h10v28a5 5 0 0 1-10 0z" fill="url(#${dg})"/><defs><linearGradient id="${dg}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a5cf0"/><stop offset="1" stop-color="#ffd6f0"/></linearGradient></defs>`),
  carimbo: () => svg(`<rect x="16" y="6" width="16" height="16" rx="5" fill="#b99cff"/><rect x="12" y="22" width="24" height="8" rx="3" fill="#8f6fe0"/><path d="M24 34l2.6 5.4 5.9.8-4.3 4.1 1 5.8L24 47.4l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" fill="#ffd23f" transform="translate(0 -6)"/>`),
  adesivo: () => svg(`<path d="M24 6l14 12-14 24L10 18z" fill="#bfe8ff" stroke="#7fb8ff" stroke-width="2"/><path d="M10 18h28M24 6l-6 12 6 24 6-24z" stroke="#7fb8ff" stroke-width="1.5" fill="none"/>`),
  topcoat: () => svg(frasco('#f4f8ff', '#ffd23f') + '<path d="M38 8l1.6 3.4 3.4 1.6-3.4 1.6L38 18l-1.6-3.4L33 13l3.4-1.6z" fill="#ffd23f"/>'),
  secarUnha: () => svg(`<circle cx="22" cy="24" r="14" fill="#d6c4ff"/><g fill="#fff"><ellipse cx="22" cy="16" rx="3" ry="7"/><ellipse cx="29" cy="27" rx="3" ry="7" transform="rotate(120 29 27)"/><ellipse cx="15" cy="27" rx="3" ry="7" transform="rotate(240 15 27)"/></g><circle cx="22" cy="24" r="3" fill="#8f6fe0"/><path d="M40 16h6M40 24h7M40 32h6" stroke="#9ab" stroke-width="2.4" stroke-linecap="round"/>`),
  primer: () => svg(`<rect x="16" y="14" width="16" height="28" rx="6" fill="#ffe9f2" stroke="#ffc2da"/><rect x="19" y="6" width="10" height="9" rx="2" fill="#ff8fb8"/><path d="M38 10l1.4 3 3 1.4-3 1.4L38 19l-1.4-3-3-1.4 3-1.4z" fill="#ffd23f"/>`),
  baseMaq: (cor = '#e7b088') => svg(`<rect x="14" y="16" width="20" height="26" rx="5" fill="${cor}" stroke="rgba(0,0,0,.15)"/><rect x="18" y="8" width="12" height="9" rx="2" fill="#3a2a40"/>`),
  corretivo: () => svg(`<rect x="19" y="10" width="10" height="28" rx="4" fill="#f6dcc4" stroke="#d9b89a"/><rect x="19" y="30" width="10" height="12" rx="3" fill="#ff8fb8"/>`),
  blush: (cor = '#ff8fb0') => svg(`<circle cx="22" cy="28" r="15" fill="#3a2a40"/><circle cx="22" cy="28" r="11" fill="${cor}"/><path d="M34 6l6 6-8 10-6-6z" fill="#c9a27a"/><ellipse cx="29" cy="18" rx="5" ry="7" fill="#ffd9e8" transform="rotate(45 29 18)"/>`),
  sombra: (cor = '#b99cff') => svg(`<rect x="6" y="14" width="36" height="22" rx="5" fill="#3a2a40"/><circle cx="15" cy="25" r="6" fill="${cor}"/><circle cx="27" cy="25" r="6" fill="#ff9cc8"/><circle cx="37" cy="25" r="4" fill="#ffd23f"/>`),
  delineador: () => svg(`<rect x="22" y="4" width="5" height="34" rx="2.5" fill="#3a2a40" transform="rotate(25 24 24)"/><path d="M14 40q8-2 16-10" stroke="#2a1a24" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  rimel: () => svg(`<rect x="22" y="4" width="7" height="26" rx="3" fill="#ff5d8f" transform="rotate(25 24 24)"/><path d="M14 34l-4 10M18 35l-2 9M22 34l1 8" stroke="#2a1a24" stroke-width="2.4" stroke-linecap="round"/>`),
  cilios: () => svg(`<path d="M8 30q16-14 32 0" stroke="#2a1a24" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M12 25l-4-8M18 21l-2-9M24 20v-10M30 21l2-9M36 25l4-8" stroke="#2a1a24" stroke-width="3" stroke-linecap="round"/>`),
  iluminador: () => svg(`<circle cx="22" cy="28" r="15" fill="#3a2a40"/><circle cx="22" cy="28" r="11" fill="#fff3d6"/><path d="M22 20l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffd23f"/>`),
  batom: (cor = '#ee3f5c') => svg(`<rect x="16" y="26" width="16" height="18" rx="2" fill="#3a2a40"/><rect x="18" y="18" width="12" height="10" fill="#ffd23f"/><path d="M19 18V10l10-5v13z" fill="${cor}"/>`),
  gloss: () => svg(`<rect x="18" y="16" width="12" height="28" rx="4" fill="rgba(255,190,220,.9)" stroke="#ff9cc8"/><rect x="19" y="6" width="10" height="11" rx="3" fill="#fff" stroke="#ddd"/><ellipse cx="22" cy="28" rx="2" ry="7" fill="#fff" opacity=".7"/>`),
  brilho: () => svg(`<g fill="#ffd23f"><path d="M14 8l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M32 20l1.6 4.4 4.4 1.6-4.4 1.6L32 32l-1.6-4.4-4.4-1.6 4.4-1.6z"/><path d="M18 30l1.2 3.2 3.2 1.2-3.2 1.2L18 39l-1.2-3.2-3.2-1.2 3.2-1.2z"/></g>`),
  pinturinha: () => svg(`<path d="M24 40C8 30 8 18 16 14c4-2 7 0 8 4 1-4 4-6 8-4 8 4 8 16-8 26z" fill="#ff4f7a"/>` + pincelSvg('#ffd23f').replace('M30 6', 'M36 2')),
  borracha: () => svg(`<rect x="8" y="16" width="32" height="20" rx="5" fill="#fff" stroke="#ffc2da" stroke-width="2"/><path d="M14 24q10-6 20 0" stroke="#ffc2da" stroke-width="2" fill="none"/><path d="M20 12q4-6 8 0" stroke="#ff8fb8" stroke-width="2" fill="none"/>`),
};
export function svgFerramenta(id, cor) { return (FERRAMENTAS_SVG[id] ?? FERRAMENTAS_SVG.brilho)(cor); }

// ícone de um item de pedido (para o balão)
export function iconeItem(item) {
  const t = item.t; const v = item.v;
  const ai = uid('ai'); const om = uid('om');
  const cab = (fill, extra = '') => svg(`<path d="M8 40V22c0-10 7-16 16-16s16 6 16 16v18h-6V24c-3 4-12 6-20 4v12z" fill="${fill}"/>${extra}`);
  const unha = (fill, extra = '') => svg(`<path d="M14 44V16c0-7 4-11 10-11s10 4 10 11v28z" fill="#ffd4cf"/><path d="M17 26V15c0-5 3-7.5 7-7.5s7 2.5 7 7.5v11c0 2-14 2-14 0z" fill="${fill}"/>${extra}`);
  const lab = (fill) => svg(`<path d="M6 24c6-8 12-9 18-5 6-4 12-3 18 5-6 10-30 10-36 0z" fill="${fill}"/><path d="M8 24q16 6 32 0" stroke="rgba(0,0,0,.25)" stroke-width="2" fill="none"/>`);
  const corT = (lst) => { const it = S.porId(lst, v); return it?.efeito === 'arcoiris' ? `url(#${ai})` : it?.cor ?? '#ccc'; };
  const defAI = `<defs><linearGradient id="${ai}" x1="0" x2="1"><stop offset="0" stop-color="#ff4d6d"/><stop offset=".35" stop-color="#ffe14d"/><stop offset=".65" stop-color="#4ddc7a"/><stop offset="1" stop-color="#9b6bff"/></linearGradient></defs>`;
  if (t === 'cabeloCor') return cab(corT(S.TINTAS), defAI);
  if (t === 'mechas') return cab('#8a6a55', `<path d="M16 10v30M24 7v26M32 10v30" stroke="${corT(S.TINTAS)}" stroke-width="4"/>`);
  if (t === 'ombre') return cab(`url(#${om})`, `<defs><linearGradient id="${om}" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#7a4a2c"/><stop offset="1" stop-color="${corT(S.TINTAS)}"/></linearGradient></defs>`);
  if (t === 'corte') return svg(`<path d="M8 6v${v === 'curto' ? 16 : v === 'medio' ? 26 : 36}h6M40 6v${v === 'curto' ? 16 : v === 'medio' ? 26 : 36}h-6" stroke="#7a4a2c" stroke-width="6" stroke-linecap="round" fill="none"/>` + '<g transform="translate(12 10) scale(.5)">' + FERRAMENTAS_SVG.tesoura().replace(/<\/?svg[^>]*>/g, '') + '</g>');
  if (t === 'penteado') {
    const p = { rabo: '<path d="M34 14q12 8 6 30-6-10-8-24z" fill="#7a4a2c"/>', tranca: '<g fill="#7a4a2c"><ellipse cx="34" cy="26" rx="5" ry="4"/><ellipse cx="35" cy="33" rx="5" ry="4"/><ellipse cx="34" cy="40" rx="4" ry="3.5"/></g>', coque: '<circle cx="24" cy="6" r="6" fill="#7a4a2c"/>', marias: '<path d="M8 14q-8 10-2 26 4-10 6-20zM40 14q8 10 2 26-4-10-6-20z" fill="#7a4a2c"/>', liso: '<path d="M10 22v22M38 22v22" stroke="#7a4a2c" stroke-width="5"/>', cachos: '<g fill="none" stroke="#7a4a2c" stroke-width="3"><circle cx="10" cy="32" r="4"/><circle cx="10" cy="41" r="4"/><circle cx="38" cy="32" r="4"/><circle cx="38" cy="41" r="4"/></g>' }[v] ?? '';
    return svg(`<circle cx="24" cy="24" r="12" fill="#f6cfae"/><path d="M11 22c0-9 6-14 13-14s13 5 13 14c-6-4-20-4-26 0z" fill="#7a4a2c"/>${p}`);
  }
  if (t === 'acessorio') {
    const it = S.porId(S.ACESSORIOS, v);
    const p = { laco: FERRAMENTAS_SVG.acessorio().replace(/<\/?svg[^>]*>/g, ''), coroa: '<path d="M8 36V14l8 10 8-14 8 14 8-10v22z" fill="#f2c23c"/><circle cx="24" cy="28" r="3" fill="#ff4f7a"/>', tiara: '<path d="M6 34a18 18 0 0 1 36 0" stroke="#9a5cf0" stroke-width="6" fill="none" stroke-linecap="round"/>', flores: '<g fill="#ff8fb8"><circle cx="18" cy="20" r="6"/><circle cx="30" cy="20" r="6"/><circle cx="18" cy="31" r="6"/><circle cx="30" cy="31" r="6"/></g><circle cx="24" cy="25.5" r="5" fill="#ffd23f"/>', presilha: '<rect x="8" y="16" width="32" height="7" rx="3.5" fill="#ffd23f"/><rect x="8" y="28" width="32" height="7" rx="3.5" fill="#ffd23f"/>', orelhas: '<path d="M8 36L14 8l12 18zM40 36L34 8 22 26z" fill="#3a2a40"/><path d="M12 30l3-16 6 10zM36 30l-3-16-6 10z" fill="#ffb3d1"/>', estrelas: '<path d="M24 8l4.7 9.6 10.6 1.5-7.7 7.4 1.8 10.5L24 32l-9.4 5 1.8-10.5-7.7-7.4 10.6-1.5z" fill="#ffe066"/>', perolas: '<g fill="#f6eef6" stroke="#d8c8d6"><circle cx="8" cy="30" r="4"/><circle cx="16" cy="22" r="4"/><circle cx="24" cy="19" r="4"/><circle cx="32" cy="22" r="4"/><circle cx="40" cy="30" r="4"/></g>' }[v];
    return svg(p ?? `<circle cx="24" cy="24" r="12" fill="${it?.cor ?? '#ccc'}"/>`);
  }
  if (t === 'unhaCor') return unha(S.porId(S.ESMALTES, v)?.cor ?? '#ccc');
  if (t === 'francesinha') return unha('#ffe6e2', '<path d="M17 15c0-5 3-7.5 7-7.5s7 2.5 7 7.5c-4-2-10-2-14 0z" fill="#fff" stroke="#eee"/>');
  if (t === 'unhaFormato') return svg(`<path d="${v === 'quadrado' ? 'M14 44V8h20v36z' : 'M14 44V18C14 10 20 4 24 3c4 1 10 7 10 15v26z'}" fill="#ffd4cf" stroke="#e8a59e" stroke-width="2"/>`);
  if (t === 'unhaDesenho') return unha('#ff9cc8', `<g transform="translate(24 18)">${{ bolinhas: '<g fill="#fff"><circle cx="-3" cy="-3" r="2"/><circle cx="3" cy="0" r="2"/><circle cx="-2" cy="4" r="2"/></g>', listras: '<path d="M-7-4l14 6M-7 2l14 6" stroke="#fff" stroke-width="2"/>', coracoes: '<path d="M0 5C-7 0-6-5-3-5c2 0 3 2 3 3 0-1 1-3 3-3 3 0 4 5-3 10z" fill="#fff"/>', estrelas: '<path d="M0-6l1.8 3.8 4.2.6-3 3 .7 4.2L0 3.6l-3.7 2 .7-4.2-3-3 4.2-.6z" fill="#ffd23f"/>', flores: '<g fill="#fff"><circle cx="0" cy="-3" r="2.4"/><circle cx="3" cy="0" r="2.4"/><circle cx="0" cy="3" r="2.4"/><circle cx="-3" cy="0" r="2.4"/></g><circle r="1.6" fill="#ffd23f"/>' }[v] ?? '<circle r="4" fill="#fff"/>'}</g>`);
  if (t === 'adesivo') return unha('#ffe6f0', '<path d="M24 12l5 5-5 9-5-9z" fill="#bfe8ff" stroke="#7fb8ff"/>');
  if (t === 'batom') return lab(S.porId(S.BATONS, v)?.cor ?? '#e44');
  if (t === 'sombra') return svg(`<path d="M6 26q18-22 36 0" fill="${S.porId(S.SOMBRAS, v)?.cor ?? '#b9f'}"/><path d="M6 26q18 14 36 0q-18-12-36 0z" fill="#fff" stroke="#3a2330" stroke-width="2"/><circle cx="24" cy="27" r="6" fill="#4a3326"/><circle cx="22" cy="25" r="2" fill="#fff"/>`);
  if (t === 'blush') return svg(`<circle cx="24" cy="24" r="16" fill="#f6cfae"/><ellipse cx="15" cy="28" rx="6" ry="4" fill="#ff8fb0"/><ellipse cx="33" cy="28" rx="6" ry="4" fill="#ff8fb0"/><path d="M19 33q5 4 10 0" stroke="#7a3040" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  if (t === 'cilios') return FERRAMENTAS_SVG.cilios();
  if (t === 'pinturinha') {
    const it = S.porId(S.PINTURINHAS, v);
    return svg({ coracao: '<path d="M24 40C8 30 8 18 16 14c4-2 7 0 8 4 1-4 4-6 8-4 8 4 8 16-8 26z" fill="#ff4f7a"/>', estrela: '<path d="M24 6l5.3 10.8 11.9 1.7-8.6 8.4 2 11.8L24 33.1l-10.6 5.6 2-11.8-8.6-8.4 11.9-1.7z" fill="#ffcf3f"/>', sardinhas: '<circle cx="24" cy="24" r="16" fill="#f6cfae"/><g fill="#a8673e"><circle cx="16" cy="26" r="2"/><circle cx="21" cy="30" r="2"/><circle cx="27" cy="30" r="2"/><circle cx="32" cy="26" r="2"/></g>' }[v] ?? `<circle cx="24" cy="24" r="12" fill="${it?.cor ?? '#ccc'}"/>`);
  }
  if (t === 'mascara') {
    const cor = S.porId(S.MASCARAS, v)?.cor ?? '#9c8';
    return svg(`<ellipse cx="24" cy="25" rx="17" ry="20" fill="${cor}"/>${v === 'pepino' ? '<circle cx="17" cy="22" r="5" fill="#d9f2b0" stroke="#5c9a3a" stroke-width="2"/><circle cx="31" cy="22" r="5" fill="#d9f2b0" stroke="#5c9a3a" stroke-width="2"/>' : '<path d="M14 22q3-3 6 0M28 22q3-3 6 0" stroke="#3a2330" stroke-width="2" fill="none"/>'}${v === 'morango' ? '<g fill="#ffe066"><circle cx="18" cy="32" r="1.2"/><circle cx="26" cy="35" r="1.2"/><circle cx="32" cy="31" r="1.2"/></g>' : ''}<path d="M19 34q5 3 10 0" stroke="#3a2330" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  }
  if (t === 'pele') return svg(`<circle cx="24" cy="26" r="16" fill="#ffe1cc"/><g fill="#ffd23f"><path d="M38 6l1.6 3.4 3.4 1.6-3.4 1.6L38 16l-1.6-3.4L33 11l3.4-1.6z"/><path d="M10 8l1.2 2.6 2.6 1.2-2.6 1.2L10 16l-1.2-2.6L6.2 12l2.6-1.2z"/></g><path d="M17 24q2-2 4 0M27 24q2-2 4 0M19 31q5 4 10 0" stroke="#7a3040" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  return svg('<circle cx="24" cy="24" r="10" fill="#ccc"/>');
}

export const ICONE = `<svg viewBox="0 0 100 100"><defs><linearGradient id="sl-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe0ee"/><stop offset="1" stop-color="#e9dcff"/></linearGradient></defs>
<rect width="100" height="100" rx="18" fill="url(#sl-f)"/>
<ellipse cx="50" cy="44" rx="30" ry="34" fill="#f0d7a0"/><ellipse cx="50" cy="44" rx="24" ry="28" fill="#dff0ff"/>
<path d="M30 46c0-16 9-24 20-24s20 8 20 24c0 6-2 14-4 18H34c-2-4-4-12-4-18z" fill="#9a5cf0"/>
<ellipse cx="50" cy="50" rx="13" ry="15" fill="#f6cfae"/>
<path d="M37 44c2-10 8-14 13-14s11 4 13 14c-6-6-20-6-26 0z" fill="#9a5cf0"/>
<circle cx="45" cy="51" r="2.2" fill="#2a1a24"/><circle cx="55" cy="51" r="2.2" fill="#2a1a24"/>
<path d="M46 57q4 3 8 0" stroke="#ee3f5c" stroke-width="2.2" fill="none" stroke-linecap="round"/>
<ellipse cx="41" cy="55" rx="3" ry="1.8" fill="#ff8fb0" opacity=".7"/><ellipse cx="59" cy="55" rx="3" ry="1.8" fill="#ff8fb0" opacity=".7"/>
<path d="M62 30c-4-6-11-5-10 1 1 4 7 2 10-1zM62 30c4-6 11-5 10 1-1 4-7 2-10-1z" fill="#ff5d8f"/><circle cx="62" cy="30" r="2.6" fill="#ff8fb8"/>
<rect x="14" y="70" width="12" height="18" rx="4" fill="#ff5d8f"/><rect x="17" y="62" width="6" height="9" rx="2" fill="#3a2a40"/>
<rect x="76" y="66" width="9" height="22" rx="2" fill="#3a2a40"/><rect x="77" y="60" width="7" height="7" fill="#ffd23f"/><path d="M77 60v-6l7-3v9z" fill="#ee3f5c"/>
<g fill="#fff"><path d="M84 14l1.4 3 3 1.4-3 1.4L84 23l-1.4-3-3-1.4 3-1.4z"/><path d="M16 22l1 2.2 2.2 1-2.2 1L16 29l-1-2.2-2.2-1 2.2-1z"/></g></svg>`;
