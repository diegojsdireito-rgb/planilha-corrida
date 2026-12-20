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
    const queixo = sn > 0 ? (bicho ? 1 + 0.05 * sn - 0.08 * sn ** 4 : 1 - 0.08 * sn * sn - 0.1 * sn ** 4) : 1;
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
  const g = { chave, cx, cy, rx, ry, rosto, olhos, palpebras, olheiras, bochechas, labios, boca: { x: 200, y: 327 }, nariz: { x: 200, y: 292 }, cabelo, bicho, adulto, tipo };
  cacheGeo.set(chave, g);
  return g;
}

function cabeloPessoa(look, tipo) {
  const comp = look.cabelo.comp;
  const pent = look.cabelo.penteado;
  const preso = ['rabo', 'coque', 'tranca', 'marias'].includes(pent);
  const partes = []; // { path, lugar: 'tras' | 'frente', pts? }
  const caixas = [];
  const add = (pts, lugar, extra = {}) => { const cx = caixa(pts); partes.push({ path: suave(pts), lugar, cx, ...extra }); caixas.push(cx); };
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
      add(pts, 'tras', { coque: true, elastico: [200, 138], centro: [200, 98], raio: 48 });
    }
    if (pent === 'tranca') {
      const fim = comp === 'longo' ? 462 : 386;
      const p = new Path2D();
      const n = Math.round((fim - 262) / 24);
      const pts = [];
      const segs = [];
      for (let k = 0; k <= n; k++) {
        const y = 262 + k * 24; const x = 292 + k * 1.6 + (k % 2 ? 6 : -6);
        const r = 21 - k * 0.5;
        elipse(x, y, r, 15, k % 2 ? -0.5 : 0.5, p);
        segs.push({ x, y, r, a: k % 2 ? -0.5 : 0.5 });
        pts.push([x - r, y - 15], [x + r, y + 15]);
      }
      const yf = 262 + n * 24;
      const ponta = [[284, yf + 10], [306, yf + 10], [312, yf + 34], [296, yf + 40], [282, yf + 32]];
      suave(ponta, true, p);
      pts.push(...ponta);
      const cxT = caixa(pts);
      partes.push({ path: p, lugar: 'frente', tranca: true, elastico: [296, yf + 12], cx: cxT, segs });
      caixas.push(cxT);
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
  partes.forEach((x, k) => { x.id = k; });
  return { partes, caixa: juntarCaixas(caixas) };
}

function cabeloBicho(look) {
  const tipo = tipoDoCabelo(look);
  const partes = [];
  const pts = [...arco(200, 146, 56, 36, Math.PI, TAU, 30, tipo === 'liso' ? ondas(3, 2) : cachos(5, 11)), [252, 156], [226, 150], [200, 158], [174, 150], [148, 156]];
  const caixas = [caixa(pts)];
  partes.push({ path: suave(pts), lugar: 'frente', cx: caixas[0], id: 0 });
  if (look.cabelo.penteado === 'coque') {
    const b = arco(200, 102, 26, 24, 0, TAU, 24, cachos(8, 3)).slice(0, -1);
    caixas.push(caixa(b));
    partes.push({ path: suave(b), lugar: 'frente', coque: true, elastico: [200, 124], cx: caixas[1], id: 1, centro: [200, 102], raio: 26 });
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

// ---------- tons derivados: sombras e contornos saem do próprio tom (nunca cinza nem preto puro) ----------
const lum = (c) => { const [r, g, b] = hex(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
export const sombraDe = (c, t) => misturar(c, '#5a1f3c', t);
export const contornoDe = (c) => misturar(c, '#3d1630', lum(c) > 0.6 ? 0.5 : 0.42);
const luzDe = (c, t) => misturar(c, '#fffaf0', t);
// brilho do cabelo: no escuro é um reflexo azulado (não vira faixa cinza); no claro, um creme quente
function brilhoDoCabelo(c) { const l = lum(c); return l < 0.3 ? misturar(c, '#8fa2ff', 0.46) : misturar(c, '#fffbea', 0.42 + 0.3 * (1 - l)); }
const sombraDoCabelo = (c) => misturar(c, '#2a0c24', lum(c) < 0.3 ? 0.3 : 0.5);

// ---------- cache das partes que não mudam (desenhadas uma vez num canvas fora da tela) ----------
const cacheImg = new Map();
let pixelsNoCache = 0;
const LIMITE_PIXELS = 9e6;
function novoCanvas(w, h) {
  const cv = typeof document !== 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(w, h);
  cv.width = w; cv.height = h;
  return cv;
}
function escalaDe(ctx) { const m = ctx.getTransform?.(); return m ? Math.hypot(m.a, m.b) : 1; }
// desenha "desenhar(c2)" (em coordenadas lógicas, dentro da caixa cx) num canvas guardado e cola aqui.
// Sem rotação, o canvas guardado tem exatamente a escala da tela e é colado alinhado aos pixels (cópia
// direta, sem reamostrar), o que é bem mais leve que redesenhar.
function comCache(ctx, chave, cx, desenhar) {
  const m = ctx.getTransform?.() ?? { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const alinhado = m.b === 0 && m.c === 0 && m.a > 0 && Math.abs(m.a - m.d) < 1e-6;
  const esc = alinhado ? Math.round(m.a * 1000) / 1000 : Math.min(3, Math.max(0.5, Math.ceil(Math.hypot(m.a, m.b) * 2) / 2));
  const k = `${chave}@${esc}`;
  let item = cacheImg.get(k);
  if (item) { cacheImg.delete(k); cacheImg.set(k, item); } else {
    const w = Math.max(1, Math.ceil((cx.x1 - cx.x0) * esc)); const h = Math.max(1, Math.ceil((cx.y1 - cx.y0) * esc));
    const cv = novoCanvas(w, h);
    const c2 = cv.getContext('2d');
    c2.setTransform(esc, 0, 0, esc, -cx.x0 * esc, -cx.y0 * esc);
    desenhar(c2, esc);
    item = { cv, x: cx.x0, y: cx.y0, w: w / esc, h: h / esc, px: w * h };
    cacheImg.set(k, item);
    pixelsNoCache += item.px;
    while (pixelsNoCache > LIMITE_PIXELS && cacheImg.size > 1) {
      const [k0, v0] = cacheImg.entries().next().value;
      cacheImg.delete(k0); pixelsNoCache -= v0.px;
    }
  }
  if (alinhado) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(item.cv, Math.round(m.a * item.x + m.e), Math.round(m.d * item.y + m.f));
    ctx.restore();
  } else ctx.drawImage(item.cv, item.x, item.y, item.w, item.h);
}
// sombra borrada de um caminho (deslocado), sem desenhar o caminho em si
function sombraDoCaminho(c2, path, esc, dx, dy, blur, cor) {
  c2.save();
  c2.shadowColor = cor; c2.shadowBlur = blur * esc;
  c2.shadowOffsetX = dx * esc; c2.shadowOffsetY = (dy + 3000) * esc;
  c2.translate(0, -3000);
  c2.fillStyle = '#000'; c2.fill(path);
  c2.restore();
}
const caixaRosto = (g) => ({ x0: g.cx - g.rx - 4, y0: g.cy - g.ry - 4, x1: g.cx + g.rx + 4, y1: g.cy + g.ry + 4 });
const folga = (b, d) => ({ x0: b.x0 - d, y0: b.y0 - d, x1: b.x1 + d, y1: b.y1 + d });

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
  comCache(ctx, `cad|${cad.id}`, { x0: 72, y0: 294, x1: 328, y1: 482 }, (c2) => desenharCadeira(c2, cad));
  // cabelo de trás
  for (const p of g.cabelo.partes) if (p.lugar === 'tras') desenharMecha(ctx, look, g, p, corCab, opts, hook);
  // orelhas de bichinho, pescoço, capa e orelhas de gente
  const orelhas = { gato: { x0: 92, y0: 82, x1: 308, y1: 202 }, coelho: { x0: 124, y0: 2, x1: 276, y1: 160 }, panda: { x0: 80, y0: 120, x1: 320, y1: 192 } }[c.tipo];
  if (orelhas) comCache(ctx, `orelhas|${c.id}`, orelhas, (c2) => orelhasBicho(c2, c, pele));
  comCache(ctx, `corpo|${c.id}`, { x0: 34, y0: 236, x1: 366, y1: 482 }, (c2, esc) => corpo(c2, c, g, pele, esc));
  // rosto (as partes guardadas já vêm recortadas no formato do rosto)
  comCache(ctx, `rosto|${c.id}`, caixaRosto(g), (c2, esc) => rostoBase(c2, c, g, pele, esc));
  ctx.save();
  ctx.clip(g.rosto);
  if (c.extras.includes('barba')) {
    const gb = ctx.createRadialGradient(200, 360, 30, 200, 350, 92);
    gb.addColorStop(0, rgba(corCab, 0.3)); gb.addColorStop(0.7, rgba(corCab, 0.22)); gb.addColorStop(1, rgba(corCab, 0));
    ctx.fillStyle = gb; ctx.beginPath(); ctx.ellipse(200, 352, 90, 50, 0, 0, TAU); ctx.fill();
  }
  hook('pele', ctx, g);
  if (opts.vetor) maquiagemVetor(ctx, look, g, 'pele');
  ctx.restore();
  comCache(ctx, `sombra|${g.chave}`, caixaRosto(g), (c2, esc) => rostoSombra(c2, c, g, pele, esc));
  ctx.strokeStyle = contornoDe(pele); ctx.lineWidth = 2; ctx.stroke(g.rosto);
  // pálpebras (sombra)
  ctx.save(); ctx.clip(g.palpebras); hook('palpebras', ctx, g); if (opts.vetor) maquiagemVetor(ctx, look, g, 'palpebras'); ctx.restore();
  // olhos, sobrancelhas, nariz, boca
  olhosEBoca(ctx, look, g, c, pele, corCab, opts, hook);
  if (c.extras.includes('bigode')) {
    const p = new Path2D();
    p.moveTo(200, 306); p.bezierCurveTo(186, 297, 168, 302, 164, 316); p.bezierCurveTo(178, 312, 192, 315, 200, 311);
    p.bezierCurveTo(208, 315, 222, 312, 236, 316); p.bezierCurveTo(232, 302, 214, 297, 200, 306); p.closePath();
    const gm = ctx.createLinearGradient(0, 298, 0, 316);
    gm.addColorStop(0, luzDe(corCab, 0.3)); gm.addColorStop(1, sombraDoCabelo(corCab));
    ctx.fillStyle = gm; ctx.fill(p);
    ctx.strokeStyle = contornoDe(corCab); ctx.lineWidth = 1.4; ctx.stroke(p);
  }
  if (c.idade === 'idoso') {
    ctx.strokeStyle = rgba(sombraDe(pele, 0.45), 0.45); ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    for (const o of g.olhos) { const s = o.x < 200 ? -1 : 1; ctx.beginPath(); ctx.moveTo(o.x + s * (o.rx + 7), o.y - 3); ctx.quadraticCurveTo(o.x + s * (o.rx + 11), o.y - 5, o.x + s * (o.rx + 14), o.y - 8); ctx.moveTo(o.x + s * (o.rx + 7), o.y + 3); ctx.quadraticCurveTo(o.x + s * (o.rx + 11), o.y + 4, o.x + s * (o.rx + 14), o.y + 4); ctx.stroke(); }
  }
  if (opts.pepino) pepinos(ctx, g);
  if (c.extras.includes('oculos') && !opts.semOculos && !opts.pepino) oculos(ctx, g);
  // cabelo da frente
  for (const p of g.cabelo.partes) if (p.lugar === 'frente') desenharMecha(ctx, look, g, p, corCab, opts, hook);
  if (opts.toalha) toalha(ctx, opts.toalha);
  if (look.cabelo.acessorio && !opts.toalha) acessorio(ctx, look, g);
  hook('final', ctx, g);
}

function desenharCadeira(ctx, cad) {
  const cor = cad.cor;
  const fora = new Path2D(); fora.roundRect(78, 300, 244, 200, 48);
  const dentro = new Path2D(); dentro.roundRect(90, 311, 220, 190, 38);
  // sombra no fundo
  ctx.save(); ctx.shadowColor = 'rgba(90,30,70,.22)'; ctx.shadowBlur = 14 * escalaDe(ctx); ctx.shadowOffsetY = 4 * escalaDe(ctx);
  ctx.fillStyle = escurecer(cor, 0.2); ctx.fill(fora); ctx.restore();
  const gf = ctx.createLinearGradient(78, 0, 322, 0);
  gf.addColorStop(0, escurecer(cor, 0.12)); gf.addColorStop(0.5, escurecer(cor, 0.04)); gf.addColorStop(1, escurecer(cor, 0.2));
  ctx.fillStyle = gf; ctx.fill(fora);
  // almofada
  const g = ctx.createLinearGradient(0, 311, 0, 480);
  g.addColorStop(0, clarear(cor, 0.28)); g.addColorStop(0.5, clarear(cor, 0.08)); g.addColorStop(1, escurecer(cor, 0.06));
  ctx.fillStyle = g; ctx.fill(dentro);
  ctx.save(); ctx.clip(dentro);
  const gl = ctx.createLinearGradient(90, 0, 310, 0);
  gl.addColorStop(0, rgba(escurecer(cor, 0.3), 0.25)); gl.addColorStop(0.18, rgba(cor, 0)); gl.addColorStop(0.82, rgba(cor, 0)); gl.addColorStop(1, rgba(escurecer(cor, 0.3), 0.3));
  ctx.fillStyle = gl; ctx.fillRect(90, 311, 220, 190);
  // capitonê: botõezinhos com vincos
  const vinco = rgba(escurecer(cor, 0.35), 0.35);
  const botoes = [[124, 352], [276, 352], [200, 340], [112, 424], [288, 424], [162, 392], [238, 392]];
  ctx.strokeStyle = vinco; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (const [x, y] of botoes) for (const [dx, dy] of [[-14, -10], [14, -10], [-14, 10], [14, 10]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + dx * 0.4, y + dy * 0.7, x + dx, y + dy); ctx.stroke(); }
  for (const [x, y] of botoes) {
    const gb = ctx.createRadialGradient(x - 1.5, y - 1.5, 0.5, x, y, 5);
    gb.addColorStop(0, clarear(cor, 0.35)); gb.addColorStop(1, escurecer(cor, 0.3));
    ctx.fillStyle = gb; ctx.beginPath(); ctx.arc(x, y, 4.6, 0, TAU); ctx.fill();
  }
  // brilho do vinil
  ctx.fillStyle = 'rgba(255,255,255,.32)';
  ctx.beginPath(); ctx.ellipse(132, 326, 34, 7, -0.12, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.beginPath(); ctx.ellipse(272, 328, 18, 4, 0.12, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = rgba(escurecer(cor, 0.35), 0.6); ctx.lineWidth = 1.6; ctx.stroke(dentro);
  ctx.strokeStyle = contornoDe(cor); ctx.lineWidth = 2.2; ctx.stroke(fora);
  if (cad.id === 'dourada') {
    const gd = ctx.createLinearGradient(0, 300, 0, 480);
    gd.addColorStop(0, '#fff6cf'); gd.addColorStop(0.5, '#f2c94c'); gd.addColorStop(1, '#c9962a');
    ctx.strokeStyle = gd; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(84, 305, 232, 194, 43); ctx.stroke();
  }
}

function corpo(ctx, c, g, pele, esc) {
  // pescoço com a sombra do queixo
  const pesc = new Path2D();
  pesc.moveTo(175, 318); pesc.bezierCurveTo(178, 356, 175, 388, 166, 418); pesc.lineTo(234, 418); pesc.bezierCurveTo(225, 388, 222, 356, 225, 318); pesc.closePath();
  const gp = ctx.createLinearGradient(166, 0, 234, 0);
  gp.addColorStop(0, sombraDe(pele, 0.22)); gp.addColorStop(0.35, sombraDe(pele, 0.06)); gp.addColorStop(0.7, sombraDe(pele, 0.08)); gp.addColorStop(1, sombraDe(pele, 0.26));
  ctx.fillStyle = gp; ctx.fill(pesc);
  ctx.save(); ctx.clip(pesc);
  sombraDoCaminho(ctx, g.rosto, esc, 0, 10, 8, rgba(sombraDe(pele, 0.6), 0.75));
  ctx.restore();
  ctx.strokeStyle = contornoDe(pele); ctx.lineWidth = 2; ctx.stroke(pesc);
  // pelinhos nas bochechas da gatinha e da coelha
  if (c.tipo === 'gato' || c.tipo === 'coelho') {
    for (const s of [-1, 1]) {
      const m = (x) => 200 + s * (x - 200);
      const p = new Path2D();
      p.moveTo(m(94), 270); p.quadraticCurveTo(m(84), 280, m(80), 288); p.quadraticCurveTo(m(88), 289, m(92), 292); p.quadraticCurveTo(m(86), 300, m(84), 306); p.quadraticCurveTo(m(94), 305, m(100), 302); p.closePath();
      ctx.fillStyle = sombraDe(pele, 0.06); ctx.fill(p);
      ctx.strokeStyle = contornoDe(pele); ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke(p);
    }
  }
  capa(ctx, esc);
  // orelhas de gente
  if (!g.bicho) {
    for (const s of [-1, 1]) {
      const x = 200 + s * 103;
      const p = new Path2D();
      p.moveTo(x - s * 4, 246); p.bezierCurveTo(x + s * 14, 238, x + s * 20, 262, x + s * 12, 278); p.bezierCurveTo(x + s * 8, 288, x - s * 2, 290, x - s * 6, 284); p.closePath();
      const ge = ctx.createLinearGradient(x - s * 6, 0, x + s * 18, 0);
      ge.addColorStop(0, sombraDe(pele, 0.18)); ge.addColorStop(0.6, pele); ge.addColorStop(1, sombraDe(pele, 0.08));
      ctx.fillStyle = ge; ctx.fill(p);
      ctx.strokeStyle = contornoDe(pele); ctx.lineWidth = 2; ctx.stroke(p);
      ctx.strokeStyle = rgba(sombraDe(pele, 0.45), 0.7); ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + s * 2, 254); ctx.bezierCurveTo(x + s * 12, 252, x + s * 13, 268, x + s * 6, 276); ctx.stroke();
      ctx.fillStyle = rgba('#ff8fa8', 0.25); ctx.beginPath(); ctx.ellipse(x + s * 7, 264, 5, 9, 0, 0, TAU); ctx.fill();
    }
  }
}

function capa(ctx, esc) {
  const p = new Path2D();
  p.moveTo(40, 482); p.bezierCurveTo(50, 430, 90, 410, 150, 400); p.quadraticCurveTo(200, 420, 250, 400);
  p.bezierCurveTo(310, 410, 350, 430, 360, 482); p.closePath();
  const g = ctx.createLinearGradient(0, 400, 0, 482);
  g.addColorStop(0, '#d2c2ff'); g.addColorStop(1, '#a487ee');
  ctx.fillStyle = g; ctx.fill(p);
  ctx.save(); ctx.clip(p);
  const gx = ctx.createLinearGradient(40, 0, 360, 0);
  gx.addColorStop(0, 'rgba(70,30,130,.28)'); gx.addColorStop(0.25, 'rgba(70,30,130,0)'); gx.addColorStop(0.7, 'rgba(70,30,130,0)'); gx.addColorStop(1, 'rgba(70,30,130,.32)');
  ctx.fillStyle = gx; ctx.fillRect(40, 396, 320, 90);
  // bolinhas
  ctx.fillStyle = 'rgba(255,255,255,.3)';
  for (let y = 412; y < 486; y += 16) for (let x = 40 + ((y / 16) % 2) * 8; x < 360; x += 16) { ctx.beginPath(); ctx.arc(x, y, 2, 0, TAU); ctx.fill(); }
  // dobras do tecido
  for (const [x, dx, s] of [[118, -14, -1], [166, -4, -1], [234, 4, 1], [282, 14, 1]]) {
    const d = new Path2D();
    d.moveTo(x, 410); d.quadraticCurveTo(x + dx * 0.4 + s * 4, 446, x + dx, 486); d.lineTo(x + dx + s * 12, 486); d.quadraticCurveTo(x + dx * 0.4 + s * 8, 446, x + s * 2, 410); d.closePath();
    ctx.fillStyle = 'rgba(80,40,150,.2)'; ctx.fill(d);
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - s * 3, 414); ctx.quadraticCurveTo(x + dx * 0.4 - s * 2, 446, x + dx - s * 5, 486); ctx.stroke();
  }
  // luz nos ombros
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  ctx.beginPath(); ctx.ellipse(98, 438, 36, 12, -0.5, 0, TAU); ctx.fill();
  // sombra da gola
  ctx.strokeStyle = 'rgba(80,40,150,.3)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(150, 405); ctx.quadraticCurveTo(200, 428, 250, 405); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#7d5fcf'; ctx.lineWidth = 2.2; ctx.stroke(p);
  // gola branca
  const gola = new Path2D();
  gola.moveTo(146, 399); gola.quadraticCurveTo(200, 428, 254, 399); gola.lineTo(250, 394); gola.quadraticCurveTo(200, 416, 150, 394); gola.closePath();
  const gg = ctx.createLinearGradient(0, 394, 0, 426);
  gg.addColorStop(0, '#ffffff'); gg.addColorStop(1, '#e9dcff');
  ctx.fillStyle = gg; ctx.fill(gola);
  ctx.strokeStyle = '#b9a2ee'; ctx.lineWidth = 1.4; ctx.stroke(gola);
  // botãozinho
  const gb = ctx.createRadialGradient(198, 409, 0.5, 200, 411, 6);
  gb.addColorStop(0, '#ffd1e3'); gb.addColorStop(1, '#ff6fa3');
  ctx.fillStyle = gb; ctx.beginPath(); ctx.arc(200, 411, 5, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#d4497f'; ctx.lineWidth = 1; ctx.stroke();
}

function orelhasBicho(ctx, c, pele) {
  ctx.lineJoin = 'round';
  if (c.tipo === 'gato') {
    for (const s of [-1, 1]) {
      const m = (x) => 200 + s * (x - 200);
      const p = new Path2D();
      p.moveTo(m(112), 196); p.quadraticCurveTo(m(100), 128, m(114), 90); p.quadraticCurveTo(m(122), 86, m(130), 92); p.quadraticCurveTo(m(164), 116, m(190), 150); p.closePath();
      const ge = ctx.createLinearGradient(0, 90, 0, 196);
      ge.addColorStop(0, sombraDe(pele, 0.12)); ge.addColorStop(1, sombraDe(pele, 0.28));
      ctx.fillStyle = ge; ctx.fill(p);
      ctx.strokeStyle = contornoDe(pele); ctx.lineWidth = 2.2; ctx.stroke(p);
      const q = new Path2D();
      q.moveTo(m(124), 182); q.quadraticCurveTo(m(114), 136, m(122), 106); q.quadraticCurveTo(m(152), 126, m(174), 152); q.closePath();
      const gi = ctx.createLinearGradient(0, 106, 0, 182);
      gi.addColorStop(0, '#ffb6c9'); gi.addColorStop(1, '#ff8fae');
      ctx.fillStyle = gi; ctx.fill(q);
      ctx.strokeStyle = clarear(pele, 0.6); ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      for (const k of [0, 1, 2]) { ctx.beginPath(); ctx.moveTo(m(130 + k * 8), 176 - k * 4); ctx.quadraticCurveTo(m(128 + k * 6), 160 - k * 4, m(132 + k * 4), 148 - k * 6); ctx.stroke(); }
    }
  } else if (c.tipo === 'coelho') {
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(200 + s * 44, 80); ctx.rotate(s * 0.18);
      const p = new Path2D(); p.ellipse(0, 0, 24, 72, 0, 0, TAU);
      const ge = ctx.createLinearGradient(-24, 0, 24, 0);
      ge.addColorStop(0, sombraDe(pele, s < 0 ? 0.08 : 0.16)); ge.addColorStop(0.5, pele); ge.addColorStop(1, sombraDe(pele, s < 0 ? 0.16 : 0.08));
      ctx.fillStyle = ge; ctx.fill(p);
      ctx.strokeStyle = contornoDe(pele); ctx.lineWidth = 2.2; ctx.stroke(p);
      const gi = ctx.createLinearGradient(0, -56, 0, 60);
      gi.addColorStop(0, '#ffd0dd'); gi.addColorStop(1, '#ff9fba');
      ctx.fillStyle = gi; ctx.beginPath(); ctx.ellipse(0, 6, 12, 54, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(-4, -20, 3, 22, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
  } else if (c.tipo === 'panda') {
    for (const s of [-1, 1]) {
      const x = 200 + s * 84;
      const ge = ctx.createRadialGradient(x - 8, 146, 4, x, 156, 34);
      ge.addColorStop(0, '#4a3e48'); ge.addColorStop(1, '#221a20');
      ctx.fillStyle = ge; ctx.beginPath(); ctx.arc(x, 156, 32, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#140e12'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,190,210,.25)'; ctx.beginPath(); ctx.arc(x, 158, 15, 0, TAU); ctx.fill();
    }
  }
}

function rostoBase(ctx, c, g, pele, esc) {
  ctx.save(); ctx.clip(g.rosto);
  const b = caixaRosto(g);
  ctx.fillStyle = pele; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  const gl = ctx.createRadialGradient(184, 236, 8, 196, 250, 150);
  const luzPele = misturar(pele, '#ffe2c4', 0.32);
  gl.addColorStop(0, rgba(luzPele, 0.6)); gl.addColorStop(0.6, rgba(luzPele, 0));
  ctx.fillStyle = gl; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  if (c.pele === 'panda') {
    for (const o of g.olhos) {
      const s = o.x < 200 ? -1 : 1;
      ctx.save(); ctx.translate(o.x + s * 2, o.y + 6); ctx.rotate(s * -0.5);
      const gp = ctx.createRadialGradient(0, -4, 4, 0, 0, 38);
      gp.addColorStop(0, '#3a2e36'); gp.addColorStop(0.85, '#2a2026'); gp.addColorStop(1, 'rgba(42,32,38,0)');
      ctx.fillStyle = gp;
      ctx.save(); ctx.shadowColor = '#2a2026'; ctx.shadowBlur = 3 * esc;
      ctx.beginPath(); ctx.ellipse(0, 0, 29, 36, 0, 0, TAU); ctx.fill(); ctx.restore();
      ctx.restore();
    }
  }
  if (g.bicho) {
    // focinho: mais claro e fofinho
    const corF = c.pele === 'panda' ? '#ffffff' : clarear(pele, 0.62);
    const f = new Path2D();
    elipse(184, 310, 26, 21, -0.15, f); elipse(216, 310, 26, 21, 0.15, f); elipse(200, 326, 22, 17, 0, f);
    ctx.save(); ctx.shadowColor = rgba(corF, 0.9); ctx.shadowBlur = 8 * esc;
    ctx.fillStyle = corF; ctx.fill(f); ctx.restore();
    // pontinhos dos bigodes
    if (c.tipo !== 'panda') {
      ctx.fillStyle = rgba(sombraDe(pele, 0.4), 0.45);
      for (const s of [-1, 1]) for (const [dx, dy] of [[18, -2], [26, 4], [17, 8]]) { ctx.beginPath(); ctx.arc(200 + s * dx, 306 + dy, 1.4, 0, TAU); ctx.fill(); }
    }
    // listrinhas na testa da gatinha
    if (c.tipo === 'gato') {
      ctx.fillStyle = rgba(sombraDe(pele, 0.32), 0.7);
      for (const [x, y, a, l] of [[200, 160, 0, 30], [178, 166, -0.25, 22], [222, 166, 0.25, 22]]) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(-5, 0); ctx.quadraticCurveTo(0, l * 0.2, 0, l); ctx.quadraticCurveTo(0, l * 0.2, 5, 0); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
  }
  if (c.extras.includes('sardas')) {
    ctx.fillStyle = rgba(sombraDe(pele, 0.5), 0.45);
    const r = rng(17);
    for (const [x, y] of [[148, 292], [160, 300], [140, 302], [152, 308], [250, 292], [240, 300], [260, 302], [248, 308], [194, 286], [206, 285]]) { ctx.beginPath(); ctx.arc(x, y, 1.4 + r() * 1.2, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

function nariz(ctx, c, g, pele) {
  if (g.bicho) {
    const p = new Path2D();
    p.moveTo(189, 289); p.quadraticCurveTo(200, 283, 211, 289); p.quadraticCurveTo(208, 298, 200, 301); p.quadraticCurveTo(192, 298, 189, 289); p.closePath();
    const gn = ctx.createLinearGradient(0, 284, 0, 301);
    if (c.tipo === 'panda') { gn.addColorStop(0, '#4a3a44'); gn.addColorStop(1, '#1f171c'); } else { gn.addColorStop(0, '#ffb3c6'); gn.addColorStop(1, '#f2708f'); }
    ctx.fillStyle = gn; ctx.fill(p);
    ctx.strokeStyle = c.tipo === 'panda' ? '#140e12' : '#c9506e'; ctx.lineWidth = 1.4; ctx.stroke(p);
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(196, 288.5, 4, 1.8, -0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(contornoDe(pele), 0.6); ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(200, 301); ctx.lineTo(200, 314); ctx.stroke();
    if (c.tipo === 'gato' || c.tipo === 'coelho') {
      ctx.strokeStyle = rgba(contornoDe(pele), c.tipo === 'gato' ? 0.55 : 0.35); ctx.lineWidth = 1.5;
      const fios = c.tipo === 'gato' ? [[-5, -10], [2, 0], [8, 12]] : [[-2, -6], [5, 6]];
      for (const s of [-1, 1]) for (const [dy0, dy1] of fios) { ctx.beginPath(); ctx.moveTo(200 + s * 32, 310 + dy0 * 0.3); ctx.quadraticCurveTo(200 + s * 58, 306 + dy1 * 0.5, 200 + s * 86, 304 + dy1 * 1.4); ctx.stroke(); }
    }
  } else {
    ctx.strokeStyle = rgba(sombraDe(pele, 0.5), 0.6); ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(194.5, 296); ctx.quadraticCurveTo(200, 301, 206, 296.5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(199, 291, 1.8, 1.3, 0, 0, TAU); ctx.fill();
  }
}

function rostoSombra(ctx, c, g, pele, esc) {
  ctx.save(); ctx.clip(g.rosto);
  const b = caixaRosto(g);
  const sh = sombraDe(pele, 0.5);
  // laterais e queixo mais escuros: dá volume
  const ge = ctx.createRadialGradient(192, 226, g.rx * 0.5, 200, 238, g.rx * 1.3);
  ge.addColorStop(0, rgba(sh, 0)); ge.addColorStop(0.7, rgba(sh, 0.12)); ge.addColorStop(1, rgba(sh, 0.42));
  ctx.fillStyle = ge; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  // sombra do cabelo da frente na testa
  for (const p of g.cabelo.partes) if (p.lugar === 'frente' && !p.tranca && !p.coque) sombraDoCaminho(ctx, p.path, esc, 1, 8, 9, rgba(sombraDe(pele, 0.55), 0.7));
  // luz de borda (lado direito)
  ctx.save(); ctx.translate(-4, -2);
  ctx.strokeStyle = rgba(misturar(pele, '#ffe6d0', 0.45), 0.35); ctx.lineWidth = 5; ctx.stroke(g.rosto);
  ctx.restore();
  // bochechas rosadas de sempre
  for (const s of [-1, 1]) {
    const x = 200 + s * 64; const y = 302;
    const gb = ctx.createRadialGradient(x, y, 2, x, y, 30);
    gb.addColorStop(0, 'rgba(255,105,140,.3)'); gb.addColorStop(1, 'rgba(255,105,140,0)');
    ctx.fillStyle = gb; ctx.beginPath(); ctx.ellipse(x, y, 32, 22, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(x - s * 4, y - 9, 7, 3.4, s * -0.3, 0, TAU); ctx.fill();
  }
  ctx.restore();
  nariz(ctx, c, g, pele);
}

function sobrancelha(ctx, o, s, cor, sobe) {
  const yb = o.y - o.ry - 13 + sobe;
  const xi = o.x - s * 15; const xp = o.x + s * 4; const xt = o.x + s * 20;
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.moveTo(xi, yb + 2.8);
  ctx.quadraticCurveTo(xp, yb - 6, xt, yb + 1.5);
  ctx.quadraticCurveTo(xp, yb - 12, xi, yb - 2.8);
  ctx.quadraticCurveTo(xi - s * 2.4, yb, xi, yb + 2.8);
  ctx.fill();
}

// um cílio curvinho (forma cheia, fina na ponta)
function cilio(ctx, x, y, ang, len, w, curva) {
  const ca = Math.cos(ang); const sa = Math.sin(ang);
  const px = -sa; const py = ca;
  const tx = x + ca * len + px * curva; const ty = y + sa * len + py * curva;
  const mx = x + ca * len * 0.55; const my = y + sa * len * 0.55;
  ctx.beginPath();
  ctx.moveTo(x - px * w, y - py * w);
  ctx.quadraticCurveTo(mx - px * w * 0.3, my - py * w * 0.3, tx, ty);
  ctx.quadraticCurveTo(mx + px * w * 0.6, my + py * w * 0.6, x + px * w, y + py * w);
  ctx.closePath(); ctx.fill();
}

const COR_LINHA = '#3b1e2e';
function olhoAberto(ctx, o, s, c, g, m, grande, expr, pele) {
  const rx = o.rx * grande; const ry = o.ry * grande;
  const forma = new Path2D(); forma.ellipse(o.x, o.y, rx, ry, 0, 0, TAU);
  ctx.save(); ctx.clip(forma);
  const gw = ctx.createLinearGradient(0, o.y - ry, 0, o.y + ry);
  gw.addColorStop(0, '#e9dbe6'); gw.addColorStop(0.4, '#fffdfd'); gw.addColorStop(1, '#fbf3f6');
  ctx.fillStyle = gw; ctx.fillRect(o.x - rx, o.y - ry, rx * 2, ry * 2);
  // íris
  const ir = rx * 0.8; const iry = ir * 1.1; const iy = o.y + ry * 0.06;
  const gi = ctx.createLinearGradient(0, iy - iry, 0, iy + iry);
  gi.addColorStop(0, escurecer(c.olhos, 0.5)); gi.addColorStop(0.45, c.olhos); gi.addColorStop(1, clarear(c.olhos, 0.5));
  ctx.fillStyle = gi; ctx.beginPath(); ctx.ellipse(o.x, iy, ir, iry, 0, 0, TAU); ctx.fill();
  // raiozinhos da íris
  ctx.strokeStyle = rgba(clarear(c.olhos, 0.4), 0.35); ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU + 0.3; ctx.moveTo(o.x + Math.cos(a) * ir * 0.5, iy + Math.sin(a) * iry * 0.5); ctx.lineTo(o.x + Math.cos(a) * ir * 0.86, iy + Math.sin(a) * iry * 0.86); }
  ctx.stroke();
  ctx.strokeStyle = escurecer(c.olhos, 0.55); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(o.x, iy, ir, iry, 0, 0, TAU); ctx.stroke();
  // pupila
  ctx.fillStyle = misturar(escurecer(c.olhos, 0.7), '#140a12', 0.5);
  ctx.beginPath(); ctx.ellipse(o.x, iy + 1, ir * 0.44, iry * 0.48, 0, 0, TAU); ctx.fill();
  // reflexo claro embaixo da íris
  ctx.fillStyle = rgba(clarear(c.olhos, 0.65), 0.55);
  ctx.beginPath(); ctx.ellipse(o.x + ir * 0.1, iy + iry * 0.62, ir * 0.5, iry * 0.22, 0, 0, TAU); ctx.fill();
  // sombra da pálpebra em cima do olho
  const gs = ctx.createLinearGradient(0, o.y - ry, 0, o.y - ry * 0.2);
  gs.addColorStop(0, 'rgba(60,20,50,.42)'); gs.addColorStop(1, 'rgba(60,20,50,0)');
  ctx.fillStyle = gs; ctx.fillRect(o.x - rx, o.y - ry, rx * 2, ry);
  ctx.restore();
  // brilhos
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(o.x - ir * 0.34, o.y - ir * 0.3, ir * 0.3, ir * 0.36, -0.3, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(o.x + ir * 0.38, o.y + ir * 0.44, ir * 0.13, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(o.x + ir * 0.12, o.y - ir * 0.52, ir * 0.07, 0, TAU); ctx.fill();
  if (expr === 'uau') { ctx.fillStyle = 'rgba(255,255,255,.95)'; estrelinha(ctx, o.x + ir * 0.3, o.y - ir * 0.35, 2.6); }
  // linha de baixo (bem suave)
  ctx.strokeStyle = rgba(sombraDe(pele, 0.6), 0.45); ctx.lineWidth = 1.3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(o.x, o.y + 0.5, rx, ry, 0, s > 0 ? 0.08 * Math.PI : 0.45 * Math.PI, s > 0 ? 0.55 * Math.PI : 0.92 * Math.PI); ctx.stroke();
  // vinco da pálpebra
  if (!g.bicho) {
    ctx.strokeStyle = rgba(sombraDe(pele, 0.55), 0.5); ctx.lineWidth = 1.5;
    const a0 = s > 0 ? 1.25 : 1.15; const a1 = s > 0 ? 1.85 : 1.75;
    ctx.beginPath(); ctx.ellipse(o.x + s * 1, o.y - 1, rx + 3, ry + 6, 0, Math.PI * a0, Math.PI * a1); ctx.stroke();
  }
  // linha de cima: mais grossa no canto de fora, com uma pontinha
  const lw = m.delineador ? 1.7 : 1;
  const dentro = []; const fora = [];
  for (let k = 0; k <= 18; k++) {
    const t = k / 18; const a = Math.PI * (1.04 + 0.92 * t);
    const ext = s > 0 ? t : 1 - t;
    const th = (1.8 + 4.4 * ext * ext + 1.2 * Math.sin(t * Math.PI)) * lw;
    dentro.push([o.x + Math.cos(a) * rx, o.y + Math.sin(a) * ry]);
    fora.push([o.x + Math.cos(a) * (rx + th * 0.5), o.y + Math.sin(a) * (ry + th)]);
  }
  const ponta = [o.x + s * (rx + 5 + (m.delineador ? 10 : 0)), o.y - ry * (m.delineador ? 0.62 : 0.38)];
  ctx.fillStyle = COR_LINHA;
  ctx.beginPath();
  const seq = s > 0 ? dentro : [...dentro].reverse();
  const seqF = s > 0 ? [...fora].reverse() : fora;
  ctx.moveTo(seq[0][0], seq[0][1]);
  for (const [x, y] of seq) ctx.lineTo(x, y);
  ctx.lineTo(ponta[0], ponta[1]);
  for (const [x, y] of seqF) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
  // cílios no canto de fora
  const qtd = m.cilios ? 5 : m.rimel ? 4 : g.bicho ? 0 : 3;
  const len = m.cilios ? 14 : m.rimel ? 11 : 8;
  for (let k = 0; k < qtd; k++) {
    const t = qtd === 1 ? 0.9 : 0.56 + (k / (qtd - 1)) * 0.4;
    const tt = s > 0 ? t : 1 - t;
    const a = Math.PI * (1.04 + 0.92 * tt);
    const x = o.x + Math.cos(a) * (rx + 1.5); const y = o.y + Math.sin(a) * (ry + 2.5);
    const dirA = a + s * 0.25;
    cilio(ctx, x, y, dirA, len * (0.75 + 0.25 * t), m.cilios ? 1.7 : 1.4, s * len * 0.3);
  }
  if (m.cilios) {
    for (let k = 0; k < 3; k++) {
      const t = 0.15 + k * 0.12; const a = s > 0 ? Math.PI * t : Math.PI * (1 - t);
      cilio(ctx, o.x + Math.cos(a) * rx, o.y + Math.sin(a) * ry, a + s * 0.2, 5, 0.8, s * 1.2);
    }
  }
}

function olhoFechado(ctx, o, s, m, g, cor = COR_LINHA) {
  ctx.strokeStyle = cor; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(o.x - o.rx, o.y + 1); ctx.quadraticCurveTo(o.x, o.y + o.ry * 0.62, o.x + o.rx, o.y + 1); ctx.stroke();
  if (m.cilios || m.rimel || !g.bicho) {
    ctx.fillStyle = cor;
    const qtd = m.cilios ? 5 : 3;
    for (let k = 0; k < qtd; k++) {
      const t = 0.62 + (k / (qtd - 1)) * 0.34; const tt = s > 0 ? t : 1 - t;
      const x = o.x - o.rx + 2 * o.rx * tt; const y = o.y + 1 + o.ry * 0.62 * 2 * tt * (1 - tt) * 2 * 0.5;
      cilio(ctx, x, y, Math.PI / 2 + s * (0.5 + 0.5 * t), m.cilios ? 10 : 6, 1.1, -s * 1.5);
    }
  }
}

function olhosEBoca(ctx, look, g, c, pele, corCab, opts, hook) {
  const expr = opts.expr ?? 'normal';
  const fechado = expr === 'relax' || opts.piscar || opts.pepino;
  const m = look.maq;
  // sobrancelhas da cor do cabelo (mais escura)
  if (!g.bicho) {
    const natural = S.CORES_NATURAIS[c.cabelo.cor] ?? corCab;
    const cor = c.cabelo.cor === 'branco' || c.cabelo.cor === 'grisalho' ? misturar(natural, '#6a5a66', 0.45) : misturar(natural, '#2a0c20', lum(natural) > 0.5 ? 0.35 : 0.2);
    for (const o of g.olhos) sobrancelha(ctx, o, o.x < 200 ? -1 : 1, cor, expr === 'uau' ? -6 : 0);
  }
  for (const o of g.olhos) {
    const s = o.x < 200 ? -1 : 1;
    if (fechado) olhoFechado(ctx, o, s, m, g, c.pele === 'panda' ? '#f3e9ef' : COR_LINHA);
    else {
      const grande = expr === 'uau' ? 1.08 : 1;
      const chave = `olho|${c.id}|${g.adulto ? 1 : 0}|${s}|${m.delineador ? 1 : 0}${m.cilios ? 1 : 0}${m.rimel ? 1 : 0}|${expr === 'uau' ? 1 : 0}`;
      const cx = { x0: o.x - o.rx - 30, y0: o.y - o.ry - 24, x1: o.x + o.rx + 30, y1: o.y + o.ry + 10 };
      comCache(ctx, chave, cx, (c2) => olhoAberto(c2, o, s, c, g, m, grande, expr, pele));
    }
  }
  // lábios e boca
  ctx.save(); ctx.clip(g.labios);
  ctx.fillStyle = g.bicho ? rgba('#ff9fb6', 0.45) : misturar(pele, '#e0707f', 0.4);
  ctx.fillRect(170, 312, 60, 32);
  hook('labios', ctx, g);
  if (opts.vetor && m.batom) { ctx.fillStyle = preenchimento(ctx, S.porId(S.BATONS, m.batom), { x0: 174, y0: 316, x1: 226, y1: 338 }); ctx.fillRect(170, 312, 60, 32); if (S.porId(S.BATONS, m.batom)?.efeito === 'glitter') faiscas(ctx, { x0: 176, y0: 318, x1: 224, y1: 336 }, 8, 5, '#fff', 1.1); }
  // lábio de cima um pouco mais escuro e um brilho no de baixo
  ctx.fillStyle = 'rgba(110,20,50,.16)'; ctx.fillRect(170, 312, 60, 14);
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.ellipse(207, 333, 6, 2, -0.08, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = rgba(sombraDe(misturar(pele, '#e0707f', 0.4), 0.4), 0.35); ctx.lineWidth = 1; ctx.stroke(g.labios);
  if (m.gloss) { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(208, 332, 7, 2.6, -0.1, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(190, 320, 4, 1.6, -0.2, 0, TAU); ctx.fill(); }
  ctx.lineCap = 'round';
  if (expr === 'feliz') {
    const b = new Path2D();
    b.moveTo(180, 326); b.quadraticCurveTo(200, 354, 220, 326); b.quadraticCurveTo(200, 331, 180, 326); b.closePath();
    ctx.fillStyle = '#6e1f36'; ctx.fill(b);
    ctx.save(); ctx.clip(b);
    ctx.fillStyle = '#ff7f98'; ctx.beginPath(); ctx.ellipse(200, 347, 12, 7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(178, 324); ctx.quadraticCurveTo(200, 332, 222, 324); ctx.lineTo(222, 331); ctx.quadraticCurveTo(200, 338, 178, 331); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#5a1a2c'; ctx.lineWidth = 1.6; ctx.stroke(b);
  } else if (expr === 'uau') {
    const b = new Path2D(); b.ellipse(200, 334, 9, 11, 0, 0, TAU);
    ctx.fillStyle = '#6e1f36'; ctx.fill(b);
    ctx.save(); ctx.clip(b);
    ctx.fillStyle = '#ff7f98'; ctx.beginPath(); ctx.ellipse(200, 343, 7, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(190, 322, 20, 4);
    ctx.restore();
    ctx.strokeStyle = '#5a1a2c'; ctx.lineWidth = 1.6; ctx.stroke(b);
  } else if (expr === 'hmm') {
    ctx.strokeStyle = '#7a2a3e'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(186, 329); ctx.quadraticCurveTo(200, 325, 214, 328); ctx.stroke();
  } else {
    ctx.strokeStyle = '#8a3348'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(180, 325); ctx.quadraticCurveTo(200, 335, 220, 325); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = rgba('#8a3348', 0.7);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(200 + s * 19, 322.5); ctx.quadraticCurveTo(200 + s * 22, 325, 200 + s * 20.5, 328); ctx.stroke(); }
  }
  if (g.bicho && c.tipo === 'coelho' && expr !== 'uau' && expr !== 'feliz') {
    const gd = ctx.createLinearGradient(0, 330, 0, 341);
    gd.addColorStop(0, '#ffffff'); gd.addColorStop(1, '#efe4d8');
    ctx.fillStyle = gd; ctx.strokeStyle = '#c9b5a3'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(193, 330, 14, 11, [1, 1, 3, 3]); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(200, 331); ctx.lineTo(200, 340); ctx.stroke();
  }
}

function pepinos(ctx, g) {
  for (const o of g.olhos) {
    ctx.save(); ctx.shadowColor = 'rgba(40,70,20,.3)'; ctx.shadowBlur = 6 * escalaDe(ctx); ctx.shadowOffsetY = 2 * escalaDe(ctx);
    ctx.fillStyle = '#4f8f32'; ctx.beginPath(); ctx.arc(o.x, o.y, 26, 0, TAU); ctx.fill(); ctx.restore();
    const gc = ctx.createRadialGradient(o.x - 4, o.y - 4, 2, o.x, o.y, 22);
    gc.addColorStop(0, '#f2ffd9'); gc.addColorStop(1, '#c4e690');
    ctx.fillStyle = gc; ctx.beginPath(); ctx.arc(o.x, o.y, 22, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(160,210,100,.6)'; ctx.beginPath(); ctx.arc(o.x, o.y, 12, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f6ffe4';
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; ctx.beginPath(); ctx.ellipse(o.x + Math.cos(a) * 8, o.y + Math.sin(a) * 8, 2.2, 3.4, a, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#3a6e24'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(o.x, o.y, 26, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(o.x - 9, o.y - 12, 6, 2.4, -0.5, 0, TAU); ctx.fill();
  }
}

function oculos(ctx, g) {
  ctx.fillStyle = 'rgba(200,230,255,.16)';
  for (const o of g.olhos) { ctx.beginPath(); ctx.roundRect(o.x - 26, o.y - 22, 52, 42, 16); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (const o of g.olhos) { ctx.beginPath(); ctx.moveTo(o.x - 16, o.y + 12); ctx.lineTo(o.x - 6, o.y - 14); ctx.stroke(); }
  ctx.strokeStyle = '#6a3fcf'; ctx.lineWidth = 4.4;
  for (const o of g.olhos) { ctx.beginPath(); ctx.roundRect(o.x - 28, o.y - 24, 56, 46, 18); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(g.olhos[0].x + 28, g.olhos[0].y - 6); ctx.quadraticCurveTo(200, g.olhos[0].y - 14, g.olhos[1].x - 28, g.olhos[1].y - 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.4;
  for (const o of g.olhos) { ctx.beginPath(); ctx.roundRect(o.x - 27, o.y - 23, 54, 44, 17); ctx.stroke(); }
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
  ctx.save(); ctx.clip(p);
  ctx.fillStyle = 'rgba(230,140,180,.18)';
  for (const [a, b, cc, d] of [[110, 180, 170, 90], [170, 176, 240, 80], [240, 180, 296, 120]]) { ctx.beginPath(); ctx.moveTo(a - 8, b); ctx.quadraticCurveTo((a + cc) / 2 + 20, (b + d) / 2, cc, d); ctx.quadraticCurveTo((a + cc) / 2 + 34, (b + d) / 2, a + 10, b); ctx.fill(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(230,140,180,.55)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (const [a, b, cc, d] of [[110, 180, 170, 90], [170, 176, 240, 80], [240, 180, 296, 120]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + cc) / 2 + 20, (b + d) / 2, cc, d); ctx.stroke(); }
  ctx.strokeStyle = '#e59ab9'; ctx.lineWidth = 2; ctx.stroke(p);
  ctx.fillStyle = '#ffc2da'; ctx.beginPath(); ctx.ellipse(250, 86, 34, 22, 0.5, 0, TAU); ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(238, 78, 12, 5, 0.5, 0, TAU); ctx.fill();
  ctx.restore();
}

export function desenharMecha(ctx, look, g, parte, corCab, opts, hook) {
  const cx = g.cabelo.caixa;
  const b = parte.cx ?? cx;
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
  ctx.fillRect(b.x0 - 4, b.y0 - 4, b.x1 - b.x0 + 8, b.y1 - b.y0 + 8);
  // ombré e mechas do look
  const ombre = opts.ombrePendente ?? (look.cabelo.ombre ? S.porId(S.TINTAS, look.cabelo.ombre) : null);
  if (ombre) pintarOmbre(ctx, ombre, cx, opts.ombrePendente ? 0.75 : 1);
  for (const m of look.cabelo.mechas) pintarMechaVetor(ctx, S.porId(S.TINTAS, m.cor), m.x, cx, 1);
  hook('cabelo', ctx, g, parte);
  ctx.restore();
  // volume, fios, cachos e brilho (guardado pronto, já recortado)
  comCache(ctx, `cab|${g.chave}|${parte.id}|${corCab}`, folga(b, 4), (c2) => { c2.clip(parte.path); sombreadoCabelo(c2, g, parte, corCab); });
  const brilhante = tinta && (tinta.efeito === 'glitter' || tinta.efeito === 'galaxia');
  if (brilhante || opts.molhado || opts.mechasPendentes) {
  ctx.save();
  ctx.clip(parte.path);
  if (brilhante) faiscas(ctx, cx, 40, 9, 'rgba(255,255,255,.9)', 1.6);
  if (opts.molhado) {
    ctx.fillStyle = 'rgba(20,30,60,.2)'; ctx.fillRect(cx.x0, cx.y0, cx.x1 - cx.x0, cx.y1 - cx.y0);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    const r = rng(4);
    for (let k = 0; k < 14; k++) { ctx.beginPath(); ctx.ellipse(cx.x0 + r() * (cx.x1 - cx.x0), cx.y0 + r() * (cx.y1 - cx.y0), 2, 3.5, 0, 0, TAU); ctx.fill(); }
  }
  // papel-alumínio das mechas esperando a tinta
  if (opts.mechasPendentes) for (const m of opts.mechasPendentes) aluminio(ctx, m.x, cx, S.porId(S.TINTAS, m.cor));
  ctx.restore();
  }
  ctx.strokeStyle = contornoDe(corCab); ctx.lineWidth = 2; ctx.lineJoin = 'round';
  if (parte.lugar === 'frente' && !parte.tranca && !parte.coque && !g.bicho && (g.tipo === 'crespo' || g.tipo === 'cacheado')) {
    // a emenda com o cabelo de trás não aparece: só o contorno em cima da testa
    ctx.save(); ctx.clip(g.rosto); ctx.stroke(parte.path); ctx.restore();
  } else ctx.stroke(parte.path);
  if (parte.elastico) {
    const [ex, ey] = parte.elastico;
    const rx = parte.coque ? (g.bicho ? 18 : 30) : 11; const ry = parte.coque ? 7 : 8;
    const ge = ctx.createLinearGradient(0, ey - ry, 0, ey + ry);
    ge.addColorStop(0, '#ff9fc0'); ge.addColorStop(0.5, '#ff5d8f'); ge.addColorStop(1, '#d93a6e');
    ctx.fillStyle = ge; ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#b52d5c'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(ex - rx * 0.25, ey - ry * 0.35, rx * 0.4, ry * 0.22, 0, 0, TAU); ctx.fill();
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

// volume (raiz mais funda, pontas na sombra), fios ou cachos com contornos internos e o brilho
function sombreadoCabelo(ctx, g, parte, cor) {
  const b = parte.cx ?? g.cabelo.caixa;
  const W = b.x1 - b.x0; const H = b.y1 - b.y0;
  const tipo = g.tipo;
  const escuro = sombraDoCabelo(cor);
  const luz = brilhoDoCabelo(cor);
  const claro = lum(cor);
  const r = rng(11 + parte.id * 7);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const fill = (st) => { ctx.fillStyle = st; ctx.fillRect(b.x0 - 6, b.y0 - 6, W + 12, H + 12); };
  // da raiz às pontas
  const gv = ctx.createLinearGradient(0, b.y0, 0, b.y1);
  gv.addColorStop(0, rgba(luz, 0.14)); gv.addColorStop(0.3, rgba(luz, 0)); gv.addColorStop(0.7, rgba(escuro, 0.06)); gv.addColorStop(1, rgba(escuro, 0.3));
  fill(gv);
  // laterais arredondadas
  const gx = ctx.createLinearGradient(b.x0, 0, b.x1, 0);
  gx.addColorStop(0, rgba(escuro, 0.26)); gx.addColorStop(0.22, rgba(escuro, 0)); gx.addColorStop(0.78, rgba(escuro, 0)); gx.addColorStop(1, rgba(escuro, 0.3));
  fill(gx);
  // o cabelo de trás fica na sombra da cabeça
  if (parte.lugar === 'tras' && !parte.coque && !parte.elastico && !g.bicho) {
    const gr = ctx.createRadialGradient(200, 300, 30, 200, 292, 180);
    gr.addColorStop(0, rgba(escuro, 0.6)); gr.addColorStop(0.55, rgba(escuro, 0.28)); gr.addColorStop(1, rgba(escuro, 0));
    fill(gr);
  }
  if (parte.tranca) { texturaTranca(ctx, parte, escuro, luz); return; }
  const enrolado = (tipo === 'crespo' || tipo === 'cacheado') && !g.bicho;
  if (enrolado) texturaCachos(ctx, g, parte, b, tipo, escuro, luz, claro, r);
  else texturaFios(ctx, g, parte, b, tipo, escuro, luz, r);
  // brilho
  const forte = 0.5 + 0.25 * (1 - claro);
  if (parte.coque) {
    const [cx0, cy0] = parte.centro;
    anelDeBrilho(ctx, cx0, cy0, parte.raio * 0.62, parte.raio * 0.58, Math.PI * 1.08, Math.PI * 1.62, luz, r, forte, enrolado ? 0.6 : 1);
  } else if (g.bicho) {
    anelDeBrilho(ctx, 200, 152, 40, 24, Math.PI * 1.15, Math.PI * 1.75, luz, r, forte * 0.45, 0.5);
  } else if (parte.elastico) {
    const [ex, ey] = parte.elastico;
    ctx.strokeStyle = rgba(luz, forte * 0.5); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(ex + (ex > 200 ? 14 : -14), ey + 30); ctx.quadraticCurveTo(ex + (ex > 200 ? 34 : -34), (ey + b.y1) / 2, ex + (ex > 200 ? 30 : -30), b.y1 - 40); ctx.stroke();
  } else if (parte.lugar === 'frente' && !enrolado) {
    anelDeBrilho(ctx, 200, 228, 106, 100, Math.PI * 1.12, Math.PI * 1.88, luz, r, forte);
  } else if (!enrolado && b.y1 > 330) {
    // cabelo comprido: reflexos nas laterais
    ctx.strokeStyle = rgba(luz, forte * 0.35); ctx.lineWidth = 6;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(200 + s * 116, 280); ctx.quadraticCurveTo(200 + s * 122, (280 + b.y1) / 2, 200 + s * 116, b.y1 - 30); ctx.stroke(); }
  }
}

// faixa de brilho feita de traços curtinhos que seguem os fios
function anelDeBrilho(ctx, cx, cy, rx, ry, a0, a1, luz, r, alfa, quebra = 1) {
  ctx.strokeStyle = rgba(luz, alfa * 0.3); ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, a0 + 0.08, a1 - 0.08); ctx.stroke();
  const n = 26;
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1); const a = a0 + (a1 - a0) * t;
    if (quebra < 1 && r() > quebra) continue;
    const fade = Math.sin(t * Math.PI);
    const len = (7 + r() * 10) * (0.5 + 0.5 * fade);
    const x = cx + Math.cos(a) * rx; const y = cy + Math.sin(a) * ry;
    const nx = Math.cos(a); const ny = Math.sin(a);
    ctx.strokeStyle = rgba(luz, alfa * (0.45 + 0.55 * fade)); ctx.lineWidth = (2.2 + r() * 2.6) * (0.6 + 0.4 * fade);
    ctx.beginPath(); ctx.moveTo(x - nx * len * 0.55, y - ny * len * 0.55); ctx.lineTo(x + nx * len * 0.45, y + ny * len * 0.45); ctx.stroke();
  }
}

function texturaFios(ctx, g, parte, b, tipo, escuro, luz, r) {
  const W = b.x1 - b.x0; const H = b.y1 - b.y0;
  // de onde os fios saem: o alto da cabeça, o elástico do rabo ou a base do topete do bichinho
  let ox = 200; let oy = b.y0 + 6; let sobe = false;
  if (parte.elastico && !parte.coque) { [ox, oy] = parte.elastico; }
  if (g.bicho) { ox = 200; oy = b.y1 + 70; sobe = true; }
  const onda = tipo === 'ondulado';
  if (parte.coque) {
    // fios enrolados em volta do coque
    const [cx0, cy0] = parte.centro;
    for (let k = 0; k < 9; k++) {
      const rr = parte.raio * (0.3 + 0.08 * k); const a = r() * TAU;
      ctx.strokeStyle = rgba(escuro, 0.35); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(cx0, cy0, rr, rr * 0.9, 0, a, a + 2 + r() * 2); ctx.stroke();
    }
    return;
  }
  const n = Math.max(10, Math.round(W / 11));
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    const xe = b.x0 + t * W + (r() - 0.5) * 6;
    const ye = sobe ? b.y0 - 4 : b.y1 + 4;
    const espalha = parte.elastico ? 0.25 : 1.12;
    const cx1 = ox + (xe - ox) * espalha; const cy1 = oy + (ye - oy) * 0.28;
    const w = 1.2 + r() * 1.4;
    for (const [dx, cor, a, lw] of [[0, escuro, 0.34, w], [2.4, luz, 0.2, w * 0.7]]) {
      ctx.strokeStyle = rgba(cor, a); ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(ox + dx * 0.3, oy);
      if (onda) {
        const amp = 8 + r() * 4;
        ctx.bezierCurveTo(cx1 + dx - amp, oy + (ye - oy) * 0.4, xe + dx + amp, oy + (ye - oy) * 0.7, xe + dx, ye);
      } else ctx.quadraticCurveTo(cx1 + dx, cy1, xe + dx, ye);
      ctx.stroke();
    }
  }
  // mechinhas separadas nas pontas do cabelo solto
  if (parte.lugar === 'tras' && !parte.elastico && !g.bicho && H > 120) {
    ctx.fillStyle = rgba(escuro, 0.26);
    for (let k = 0; k < 9; k++) {
      const x = b.x0 + 12 + r() * (W - 24); const h = 30 + r() * 50;
      ctx.beginPath(); ctx.moveTo(x - 4, b.y1 + 6); ctx.quadraticCurveTo(x - 1, b.y1 - h * 0.5, x + (x - 200) * 0.03, b.y1 - h); ctx.quadraticCurveTo(x + 1, b.y1 - h * 0.5, x + 4, b.y1 + 6); ctx.fill();
    }
  }
  // franja: pontinhas marcadas
  if (parte.lugar === 'frente' && !g.bicho && !parte.elastico) {
    ctx.fillStyle = rgba(escuro, 0.22);
    for (let k = 0; k < 7; k++) {
      const x = 124 + k * 26 + (r() - 0.5) * 8;
      ctx.beginPath(); ctx.moveTo(x - 6, 220); ctx.quadraticCurveTo(x, 184, x + 2, 150); ctx.quadraticCurveTo(x + 2, 186, x + 6, 220); ctx.fill();
    }
  }
}

function texturaCachos(ctx, g, parte, b, tipo, escuro, luz, claro, r) {
  const W = b.x1 - b.x0; const H = b.y1 - b.y0;
  const crespo = tipo === 'crespo';
  const gr = ctx.createRadialGradient(b.x0 + W * 0.36, b.y0 + H * 0.28, 6, b.x0 + W / 2, b.y0 + H * 0.45, Math.max(W, H) * 0.62);
  gr.addColorStop(0, rgba(luz, crespo ? 0.22 : 0.14)); gr.addColorStop(0.45, rgba(luz, 0)); gr.addColorStop(1, rgba(escuro, 0.26));
  ctx.fillStyle = gr; ctx.fillRect(b.x0 - 6, b.y0 - 6, W + 12, H + 12);
  // tufos em camadas (como nuvem): luz em cima, contorno embaixo
  const lx = b.x0 + W * 0.36; const ly = b.y0 + H * 0.28;
  const dmax = Math.max(W, H) * 0.8;
  const luzEm = (x, y) => Math.max(0, 1 - Math.hypot(x - lx, y - ly) / dmax);
  const R = crespo ? 17 : 14;
  let linha = 0;
  for (let y = b.y0 + R * 0.5; y < b.y1 + R; y += R * (0.9 + r() * 0.35), linha++) {
    for (let x = b.x0 + (linha % 2) * R * 0.9 + r() * R * 0.4; x < b.x1 + R; x += R * (1.5 + r() * 0.8)) {
      const jx = x + (r() - 0.5) * R * 0.7; const jy = y + (r() - 0.5) * R * 0.6;
      const rr = R * (0.7 + r() * 0.6);
      const lf = luzEm(jx, jy);
      const gt = ctx.createRadialGradient(jx - rr * 0.3, jy - rr * 0.38, rr * 0.08, jx, jy, rr);
      gt.addColorStop(0, rgba(luz, 0.08 + 0.3 * lf)); gt.addColorStop(0.55, rgba(luz, 0)); gt.addColorStop(1, rgba(escuro, 0.18));
      ctx.fillStyle = gt; ctx.beginPath(); ctx.arc(jx, jy, rr, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(escuro, crespo ? 0.3 : 0.38); ctx.lineWidth = 1.8;
      const a0 = (0.05 + r() * 0.2) * Math.PI; const a1 = (0.7 + r() * 0.25) * Math.PI;
      ctx.beginPath(); ctx.arc(jx, jy, rr, a0, a1); ctx.stroke();
    }
  }
  // textura fininha de molinhas
  const passo = crespo ? 7 : 12;
  const raio = crespo ? 2.4 : 5.6;
  linha = 0;
  for (let y = b.y0 + passo * 0.4; y < b.y1 + passo; y += passo * 0.8, linha++) {
    for (let x = b.x0 + (linha % 2) * passo * 0.5; x < b.x1 + passo; x += passo) {
      const jx = x + (r() - 0.5) * passo * 0.5; const jy = y + (r() - 0.5) * passo * 0.5;
      const rr = raio * (0.8 + r() * 0.45);
      const lf = luzEm(jx, jy);
      ctx.strokeStyle = rgba(escuro, crespo ? 0.2 : 0.32); ctx.lineWidth = crespo ? 1.2 : 1.8;
      ctx.beginPath(); ctx.arc(jx, jy, rr, -0.1 * Math.PI, 0.95 * Math.PI); ctx.stroke();
      const al = (crespo ? 0.06 : 0.14) + 0.5 * lf * lf;
      if (al > 0.08) {
        ctx.strokeStyle = rgba(luz, al); ctx.lineWidth = crespo ? 1.2 : 1.6;
        ctx.beginPath(); ctx.arc(jx - 0.5, jy - 0.5, rr * 0.75, 1.05 * Math.PI, 1.7 * Math.PI); ctx.stroke();
      }
    }
  }
  // cacheado comprido: molinhas descendo
  if (!crespo && parte.lugar === 'tras' && H > 120) {
    for (let k = 0; k < 9; k++) {
      const xc = b.x0 + 14 + ((k + 0.5) / 9) * (W - 28);
      if (Math.abs(xc - 200) < 70) continue;
      const y0 = 250 + r() * 20;
      for (const [dx, cor, a, lw] of [[0, escuro, 0.45, 2.2], [-1.6, luz, 0.3, 1.4]]) {
        ctx.strokeStyle = rgba(cor, a); ctx.lineWidth = lw;
        ctx.beginPath();
        for (let u = 0; u < (b.y1 - y0) / 2.4; u += 0.35) {
          const px = xc + dx + 6 * Math.sin(u); const py = y0 + dx + u * 2.4 + 5.5 * Math.cos(u);
          if (u === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }
  }
}

function texturaTranca(ctx, parte, escuro, luz) {
  for (const s of parte.segs) {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a);
    ctx.strokeStyle = rgba(escuro, 0.5); ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 0, s.r - 1, 14, 0, 0.05 * Math.PI, 0.95 * Math.PI); ctx.stroke();
    ctx.strokeStyle = rgba(escuro, 0.3); ctx.lineWidth = 1.4;
    for (const k of [-0.45, 0, 0.45]) { ctx.beginPath(); ctx.moveTo(-s.r * 0.8, k * 12); ctx.quadraticCurveTo(0, k * 12 + 6, s.r * 0.8, k * 12); ctx.stroke(); }
    ctx.strokeStyle = rgba(luz, 0.5); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(-2, -3, s.r * 0.6, 7, 0, 1.15 * Math.PI, 1.8 * Math.PI); ctx.stroke();
    ctx.restore();
  }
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
  const linha = contornoDe(it.cor);
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (id === 'laco') {
    const x = g.bicho ? 236 : 266; const y = 128;
    // fitinhas
    ctx.fillStyle = escurecer(it.cor, 0.12); ctx.strokeStyle = linha; ctx.lineWidth = 1.6;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x - 3 * s, y + 4); ctx.lineTo(x + s * 12, y + 28); ctx.lineTo(x + s * 4, y + 26); ctx.lineTo(x + s * 2, y + 32); ctx.lineTo(x + s * 3, y + 6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    for (const s of [-1, 1]) {
      const p = new Path2D();
      p.moveTo(x, y); p.bezierCurveTo(x + s * 16, y - 28, x + s * 42, y - 16, x + s * 36, y + 6); p.bezierCurveTo(x + s * 30, y + 20, x + s * 10, y + 9, x, y); p.closePath();
      const gl = ctx.createLinearGradient(x, y - 24, x, y + 18);
      gl.addColorStop(0, clarear(it.cor, 0.3)); gl.addColorStop(1, escurecer(it.cor, 0.15));
      ctx.fillStyle = gl; ctx.fill(p); ctx.stroke(p);
      ctx.strokeStyle = rgba(escurecer(it.cor, 0.35), 0.5); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x + s * 8, y - 2); ctx.quadraticCurveTo(x + s * 20, y - 10, x + s * 30, y - 6); ctx.moveTo(x + s * 8, y + 3); ctx.quadraticCurveTo(x + s * 20, y + 6, x + s * 28, y + 8); ctx.stroke();
      ctx.strokeStyle = linha; ctx.lineWidth = 1.6;
    }
    const gk = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, 10);
    gk.addColorStop(0, clarear(it.cor, 0.35)); gk.addColorStop(1, escurecer(it.cor, 0.1));
    ctx.fillStyle = gk; ctx.beginPath(); ctx.ellipse(x, y, 8, 9.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(x - 20, y - 10, 6, 2.6, -0.5, 0, TAU); ctx.fill();
  } else if (id === 'presilha' || id === 'estrelas') {
    for (const [x, y, a] of [[124, 172, -0.6], [140, 154, -0.4]]) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      const gp = ctx.createLinearGradient(0, -8, 0, 8);
      gp.addColorStop(0, clarear(it.cor, 0.4)); gp.addColorStop(1, escurecer(it.cor, 0.12));
      ctx.fillStyle = gp; ctx.strokeStyle = linha; ctx.lineWidth = 1.4;
      if (id === 'estrelas') { estrela(ctx, 0, 0, 11); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-2, -4, 2.4, 1.4, -0.4, 0, TAU); ctx.fill(); }
      else { ctx.beginPath(); ctx.roundRect(-16, -5, 32, 10, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.fillRect(-12, -3, 18, 2); }
      ctx.restore();
    }
  } else if (id === 'tiara' || id === 'perolas') {
    const cy = g.bicho ? 170 : 222; const rx = g.bicho ? 70 : 118; const ry = g.bicho ? 60 : 112;
    if (id === 'perolas') {
      ctx.strokeStyle = rgba(linha, 0.6); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(200, cy, rx, ry, 0, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      for (let k = 0; k <= 14; k++) { const a = Math.PI * (1.12 + 0.76 * (k / 14)); desenharAdesivo(ctx, 'perola', 200 + Math.cos(a) * rx, cy + Math.sin(a) * ry, 6); }
    } else {
      ctx.strokeStyle = linha; ctx.lineWidth = 11.5;
      ctx.beginPath(); ctx.ellipse(200, cy, rx, ry, 0, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      ctx.strokeStyle = it.cor; ctx.lineWidth = 8.5; ctx.stroke();
      ctx.strokeStyle = rgba(clarear(it.cor, 0.6), 0.75); ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(200, cy - 2, rx - 1, ry - 1, 0, Math.PI * 1.22, Math.PI * 1.52); ctx.stroke();
      // pedrinha no meio
      ctx.fillStyle = '#ff7eb6'; ctx.strokeStyle = linha; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(200, cy - ry, 6, 7, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(198, cy - ry - 2.5, 1.8, 0, TAU); ctx.fill();
    }
  } else if (id === 'flores') {
    for (const [x, y, r] of [[260, 140, 13], [284, 162, 10], [238, 128, 9]]) {
      ctx.fillStyle = it.cor; ctx.strokeStyle = linha; ctx.lineWidth = 1.2;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU - Math.PI / 2;
        const px = x + Math.cos(a) * r * 0.62; const py = y + Math.sin(a) * r * 0.62;
        const gp = ctx.createRadialGradient(x, y, 1, px, py, r * 0.55);
        gp.addColorStop(0, clarear(it.cor, 0.5)); gp.addColorStop(1, it.cor);
        ctx.fillStyle = gp; ctx.beginPath(); ctx.arc(px, py, r * 0.52, 0, TAU); ctx.fill(); ctx.stroke();
      }
      const gm = ctx.createRadialGradient(x - 1, y - 1, 0.5, x, y, r * 0.4);
      gm.addColorStop(0, '#fff3b0'); gm.addColorStop(1, '#f2b62a');
      ctx.fillStyle = gm; ctx.beginPath(); ctx.arc(x, y, r * 0.36, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#c98a1a'; ctx.stroke();
    }
  } else if (id === 'coroa') {
    const p = new Path2D();
    p.moveTo(160, topo + 20); p.lineTo(163, topo - 20); p.lineTo(182, topo); p.lineTo(200, topo - 30); p.lineTo(218, topo); p.lineTo(237, topo - 20); p.lineTo(240, topo + 20);
    p.quadraticCurveTo(200, topo + 26, 160, topo + 20); p.closePath();
    const gc = ctx.createLinearGradient(0, topo - 30, 0, topo + 24);
    gc.addColorStop(0, '#fff1b8'); gc.addColorStop(0.45, it.cor); gc.addColorStop(1, '#c68f1e');
    ctx.fillStyle = gc; ctx.fill(p);
    ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 1.8; ctx.stroke(p);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(164, topo + 12); ctx.quadraticCurveTo(200, topo + 17, 236, topo + 12); ctx.stroke();
    for (const [x, y, r, cor] of [[200, topo + 6, 6, '#ff4f7a'], [176, topo + 9, 4, '#4d9cff'], [224, topo + 9, 4, '#4d9cff']]) {
      ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = escurecer(cor, 0.35); ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.32, 0, TAU); ctx.fill();
    }
    for (const [x, y] of [[163, topo - 20], [200, topo - 30], [237, topo - 20]]) { ctx.fillStyle = '#fff6d0'; ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill(); ctx.strokeStyle = '#a8741a'; ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.7)'; estrelinha(ctx, 214, topo - 6, 2);
  } else if (id === 'orelhas') {
    ctx.strokeStyle = '#2a1a30'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(200, 222, 120, 114, 0, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    ctx.strokeStyle = '#4a3456'; ctx.lineWidth = 5; ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#3a2a40'; ctx.strokeStyle = '#1f1424'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(200 + s * 50, 116); ctx.quadraticCurveTo(200 + s * 72, 78, 200 + s * 84, 70); ctx.quadraticCurveTo(200 + s * 92, 100, 200 + s * 94, 134); ctx.closePath(); ctx.fill(); ctx.stroke();
      const gi = ctx.createLinearGradient(0, 88, 0, 128);
      gi.addColorStop(0, clarear(it.cor, 0.3)); gi.addColorStop(1, it.cor);
      ctx.fillStyle = gi; ctx.beginPath(); ctx.moveTo(200 + s * 62, 118); ctx.quadraticCurveTo(200 + s * 76, 94, 200 + s * 83, 88); ctx.quadraticCurveTo(200 + s * 88, 108, 200 + s * 88, 128); ctx.closePath(); ctx.fill();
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
  const bicho = c.tipo !== 'pessoa';
  const g = geometriaMao(!!opts.pes, bicho);
  const pele = S.corDaPele(c);
  ctx.save();
  comCache(ctx, `mao|${opts.pes ? 1 : 0}|${bicho ? 1 : 0}|${pele}`, { x0: 60, y0: opts.pes ? 140 : 120, x1: 360, y1: 506 }, (c2, esc) => corpoDaMao(c2, g, pele, !!opts.pes, esc));
  if (opts.molhado) {
    ctx.fillStyle = 'rgba(255,255,255,.6)';
    const r = rng(6);
    for (let k = 0; k < 16; k++) { ctx.beginPath(); ctx.ellipse(110 + r() * 200, 240 + r() * 200, 2.4, 4, 0, 0, TAU); ctx.fill(); }
  }
  g.unhas.forEach((u, i) => desenharUnha(ctx, u, unhas?.[i], opts));
  ctx.restore();
  return g;
}

// um dedo em coordenadas locais: base em y = 30, ponta arredondada em y = -len
function caminhoDedo(d, pes) {
  const w = d.w; const len = d.len;
  const p = new Path2D();
  const wt = w * (pes ? 0.5 : 0.46); const rt = wt;
  p.moveTo(-w / 2, 34);
  p.bezierCurveTo(-w / 2, 0, -wt * 1.02, -len * 0.55, -wt, -len + rt);
  p.arc(0, -len + rt, rt, Math.PI, TAU);
  p.bezierCurveTo(wt * 1.02, -len * 0.55, w / 2, 0, w / 2, 34);
  p.closePath();
  return p;
}

function corpoDaMao(ctx, g, pele, pes, esc) {
  const contorno = contornoDe(pele);
  const sombra = sombraDe(pele, 0.4);
  const luz = misturar(pele, '#fff3e6', 0.5);
  const dedos = g.dedos.map((d) => ({ d, p: caminhoDedo(d, pes), a: (d.ang * Math.PI) / 180 }));
  const emDedo = (f, fn) => { ctx.save(); ctx.translate(f.d.bx, f.d.by); ctx.rotate(f.a); fn(); ctx.restore(); };
  // sombrinha no fundo
  ctx.save();
  ctx.shadowColor = 'rgba(90,40,70,.22)'; ctx.shadowBlur = 16 * esc; ctx.shadowOffsetY = 8 * esc;
  ctx.fillStyle = pele; ctx.fill(g.corpo);
  for (const f of dedos) emDedo(f, () => ctx.fill(f.p));
  ctx.restore();
  // contorno de fora (desenhado grosso por baixo; o recheio cobre as linhas de dentro)
  ctx.strokeStyle = contorno; ctx.lineWidth = 4.4; ctx.lineJoin = 'round';
  ctx.stroke(g.corpo);
  for (const f of dedos) emDedo(f, () => ctx.stroke(f.p));
  // dorso da mão
  const gr = ctx.createLinearGradient(0, 200, 0, 480);
  gr.addColorStop(0, misturar(pele, '#fff3e6', 0.12)); gr.addColorStop(1, sombraDe(pele, 0.08));
  ctx.fillStyle = gr; ctx.fill(g.corpo);
  ctx.save(); ctx.clip(g.corpo);
  const gl = ctx.createLinearGradient(100, 0, 320, 0);
  gl.addColorStop(0, rgba(sombra, 0.3)); gl.addColorStop(0.3, rgba(sombra, 0)); gl.addColorStop(0.75, rgba(sombra, 0)); gl.addColorStop(1, rgba(sombra, 0.34));
  ctx.fillStyle = gl; ctx.fillRect(90, 180, 260, 320);
  const cy = pes ? 300 : 392;
  const gh = ctx.createRadialGradient(190, cy - 6, 4, 196, cy, 60);
  gh.addColorStop(0, rgba(luz, 0.16)); gh.addColorStop(1, rgba(luz, 0));
  ctx.fillStyle = gh; ctx.beginPath(); ctx.ellipse(196, cy, 64, 40, -0.2, 0, TAU); ctx.fill();
  ctx.restore();
  // dedos: cada um redondinho (claro no meio, sombra nas bordas)
  dedos.forEach((f, i) => emDedo(f, () => {
    const { w, len } = f.d;
    const gd = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    gd.addColorStop(0, sombraDe(pele, 0.16)); gd.addColorStop(0.32, misturar(pele, '#fff3e6', 0.14)); gd.addColorStop(0.62, pele); gd.addColorStop(1, sombraDe(pele, 0.26));
    ctx.fillStyle = gd; ctx.fill(f.p);
    // risquinho nas laterais da base (separa um dedo do outro e da mão)
    ctx.strokeStyle = rgba(contorno, 0.7); ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * (w / 2 - 0.8), pes ? 6 : 10); ctx.bezierCurveTo(s * (w / 2 - 0.8), -len * 0.12, s * (w / 2 - 1.2), -len * 0.22, s * (w / 2 - 1.6), -len * 0.3); ctx.stroke(); }
    if (!pes) {
      // dobrinhas das juntas
      ctx.strokeStyle = rgba(sombraDe(pele, 0.5), 0.45); ctx.lineWidth = 1.6;
      for (const [yy, ww] of [[-len * 0.38, 0.24], [-len * 0.34, 0.16], [-len * 0.66, 0.14]]) {
        ctx.beginPath(); ctx.moveTo(-w * ww, yy); ctx.quadraticCurveTo(0, yy + 3, w * ww, yy); ctx.stroke();
      }
      // luzinha no nó do dedo
      ctx.fillStyle = rgba(luz, 0.35); ctx.beginPath(); ctx.ellipse(-w * 0.08, -len * 0.38 - 6, w * 0.14, 3, 0, 0, TAU); ctx.fill();
    }
    // brilho comprido no lado de cima
    ctx.strokeStyle = rgba(luz, 0.35); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-w * 0.22, -len * 0.15); ctx.quadraticCurveTo(-w * 0.27, -len * 0.5, -w * 0.18, -len + w * 0.6); ctx.stroke();
    if (i === 0 && !pes) {
      ctx.strokeStyle = rgba(sombraDe(pele, 0.5), 0.35); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(w * 0.5, 20); ctx.quadraticCurveTo(w * 0.7, 0, w * 0.48, -16); ctx.stroke();
    }
  }));
}

function desenharUnha(ctx, u, st, opts) {
  const formato = st?.formato ?? 'redondo';
  const path = caminhoUnha(formato);
  ctx.save();
  ctx.translate(u.cx, u.cy); ctx.rotate(u.ang); ctx.scale(u.hw, u.hh);
  const gn = ctx.createLinearGradient(0, -1.3, 0, 1.1);
  gn.addColorStop(0, '#fff3ef'); gn.addColorStop(0.3, '#ffd9d3'); gn.addColorStop(1, '#f6b8b4');
  ctx.fillStyle = gn; ctx.fill(path);
  ctx.save(); ctx.clip(path);
  ctx.fillStyle = '#fff4f0'; ctx.fillRect(-1.3, -1.4, 2.6, 0.5);
  if (st?.canvas) {
    ctx.globalAlpha = st.camadas >= 2 ? 1 : 0.72;
    ctx.drawImage(st.canvas, -1.2, -1.35, 2.4, 2.6);
    ctx.globalAlpha = 1;
  }
  if (st?.extra) ctx.drawImage(st.extra, -1.2, -1.35, 2.4, 2.6);
  if (st && st.cuticula > 0) { ctx.fillStyle = `rgba(240,160,160,${0.55 * st.cuticula})`; ctx.beginPath(); ctx.ellipse(0, 1.05, 1.1, 0.32, 0, 0, TAU); ctx.fill(); }
  // unha curvinha: sombra nas laterais
  const gc = ctx.createLinearGradient(-1, 0, 1, 0);
  gc.addColorStop(0, 'rgba(90,20,50,.16)'); gc.addColorStop(0.3, 'rgba(90,20,50,0)'); gc.addColorStop(0.7, 'rgba(90,20,50,0)'); gc.addColorStop(1, 'rgba(90,20,50,.22)');
  ctx.fillStyle = gc; ctx.fillRect(-1.3, -1.4, 2.6, 2.8);
  // brilho da base / top coat / esmalte molhado
  const brilho = (st?.base ? 0.3 : 0.2) + (st?.brilho ? 0.45 : 0) + (st?.molhado ? 0.15 : 0);
  ctx.fillStyle = `rgba(255,255,255,${brilho})`;
  ctx.beginPath(); ctx.ellipse(-0.45, -0.15, 0.17, 0.62, 0.08, 0, TAU); ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${Math.min(1, brilho + 0.2)})`;
  ctx.beginPath(); ctx.ellipse(0.42, -0.62, 0.11, 0.09, 0, 0, TAU); ctx.fill();
  if (st?.brilho) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(0.5, 0.2, 0.07, 0.32, -0.08, 0, TAU); ctx.fill(); }
  ctx.restore();
  ctx.lineWidth = 1.5 / u.hw; ctx.strokeStyle = 'rgba(150,70,85,.6)'; ctx.stroke(path);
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
