// A oficina de cada estação do Salão de Beleza: o cliente grande no palco, a bandeja de ferramentas
// embaixo e as opções (cores, formatos, penteados) logo acima. A criança escolhe a ferramenta (ou
// arrasta da bandeja) e esfrega ou toca no rosto, no cabelo ou nas unhas. A pintura é de verdade:
// cada camada é um canvas recortado pela sua região (pele, pálpebras, bochechas, lábios, cabelo,
// cada unha) e o quanto já foi coberto é medido lendo uma cópia pequenininha da camada.
import { el, MOEDA } from '../comum.js';
import * as S from '../salao.js';
import * as A from './salao-arte.js';
import { somSalao, vibrar } from './salao-som.js';

const TAU = Math.PI * 2;
const Q = 1.5; // resolução das camadas (pixels por unidade lógica)

// ---------- camadas pintáveis ----------
const CONF = {
  espuma: { clip: 'rosto', alfa: 0.96, pincel: 'espuma' },
  esfol: { clip: 'rosto', alfa: 0.85, pincel: 'granulos', cor: '#ffb8c9' },
  mascara: { clip: 'rosto', alfa: 0.93, pincel: 'massa' },
  hidra: { clip: 'rosto', alfa: 0.4, pincel: 'macio', cor: '#fff6fa' },
  primer: { clip: 'rosto', alfa: 0.3, pincel: 'macio', cor: '#fff4fb' },
  base: { clip: 'rosto', alfa: 0.5, pincel: 'macio' },
  corretivo: { clip: 'olheiras', alfa: 0.55, pincel: 'macio', cor: '#ffe9da' },
  blush: { clip: 'bochechas', alfa: 0.6, pincel: 'macio' },
  ilum: { clip: 'rosto', alfa: 0.85, pincel: 'brilho', cor: '#fff8e0' },
  arte: { clip: 'rosto', alfa: 1, pincel: 'nenhum' },
  sombra: { clip: 'palpebras', alfa: 0.85, pincel: 'macio' },
  batom: { clip: 'labios', alfa: 0.94, pincel: 'liso' },
  espumaC: { clip: 'cabelo', alfa: 0.96, pincel: 'espuma' },
  creme: { clip: 'cabelo', alfa: 0.8, pincel: 'creme', cor: '#fff3f8' },
  tinta: { clip: 'cabelo', alfa: 0.8, pincel: 'liso' },
};
const ORDEM_PELE = ['base', 'primer', 'corretivo', 'blush', 'ilum', 'arte', 'hidra', 'esfol', 'mascara', 'espuma'];
const ORDEM_CABELO = ['tinta', 'creme', 'espumaC'];
const MAQ = ['primer', 'base', 'corretivo', 'blush', 'ilum', 'arte', 'sombra', 'batom'];

function novoCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
let mini = null;
function miniCtx() { if (!mini) { mini = novoCanvas(100, 120).getContext('2d', { willReadFrequently: true }); } return mini; }

export function camada(atend, nome) {
  if (atend.camadas.has(nome)) return atend.camadas.get(nome);
  const cv = novoCanvas(Math.round(A.LW * Q), Math.round(A.LH * Q));
  const ctx = cv.getContext('2d');
  ctx.setTransform(Q, 0, 0, Q, 0, 0);
  const c = { nome, cv, ctx, ...CONF[nome], usada: false };
  atend.camadas.set(nome, c);
  return c;
}

// pontos de amostra de cada região (em coordenadas lógicas), refeitos quando o cabelo muda
function regiao(atend, nome) {
  const g = A.geometria(atend.look);
  const chave = `${nome}|${nome === 'cabelo' ? `${atend.look.c}|${atend.look.cabelo.penteado}|${atend.look.cabelo.comp}` : atend.look.c}`;
  atend.amostras ??= new Map();
  if (atend.amostras.has(chave)) return atend.amostras.get(chave);
  let paths; let cx;
  if (nome === 'cabelo') { paths = g.cabelo.partes.map((p) => p.path); cx = g.cabelo.caixa; }
  else if (nome === 'rosto') { paths = g.rosto; cx = { x0: 90, y0: 120, x1: 310, y1: 372 }; }
  else if (nome === 'bochechas') { paths = g.bochechas; cx = { x0: 100, y0: 280, x1: 300, y1: 326 }; }
  else if (nome === 'palpebras') { paths = g.palpebras; cx = { x0: 110, y0: 210, x1: 290, y1: 262 }; }
  else if (nome === 'olheiras') { paths = g.olheiras; cx = { x0: 130, y0: 270, x1: 270, y1: 296 }; }
  else if (nome === 'labios') { paths = g.labios; cx = { x0: 172, y0: 314, x1: 228, y1: 340 }; }
  const pts = A.amostras(paths, cx, nome === 'labios' ? 2.5 : nome === 'rosto' || nome === 'cabelo' ? 8 : 4);
  atend.amostras.set(chave, pts);
  return pts;
}

export function cobertura(atend, nome, clip = null) {
  const c = atend.camadas.get(nome);
  if (!c || !c.usada) return 0;
  const pts = regiao(atend, clip ?? c.clip);
  if (!pts.length) return 0;
  const m = miniCtx();
  m.clearRect(0, 0, 100, 120);
  m.drawImage(c.cv, 0, 0, 100, 120);
  const d = m.getImageData(0, 0, 100, 120).data;
  let n = 0;
  for (let k = 0; k < pts.length; k += 2) {
    const x = Math.min(99, Math.max(0, Math.floor(pts[k] / 4))); const y = Math.min(119, Math.max(0, Math.floor(pts[k + 1] / 4)));
    if (d[(y * 100 + x) * 4 + 3] > 50) n++;
  }
  return n / (pts.length / 2);
}

function rngr() { return Math.random(); }

// um pedacinho de pincel, do ponto a ao ponto b
function pintar(c, a, b, raio, estilo = {}) {
  const ctx = c.ctx;
  c.usada = true;
  ctx.save();
  const cor = estilo.cor ?? c.cor ?? '#fff';
  const pincel = estilo.pincel ?? c.pincel;
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  if (estilo.apagar) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round'; ctx.lineWidth = raio * 2; ctx.strokeStyle = '#000';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x + 0.01, b.y); ctx.stroke();
  } else if (pincel === 'liso' || pincel === 'massa') {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = raio * 2;
    ctx.strokeStyle = estilo.fill ?? cor;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x + 0.01, b.y); ctx.stroke();
    if (pincel === 'massa' && estilo.pontinhos) {
      ctx.fillStyle = estilo.pontinhos;
      for (let k = 0; k < 2; k++) { const t = rngr(); ctx.beginPath(); ctx.ellipse(a.x + (b.x - a.x) * t + (rngr() - 0.5) * raio * 1.6, a.y + (b.y - a.y) * t + (rngr() - 0.5) * raio * 1.6, 1.4, 2.2, rngr() * 3, 0, TAU); ctx.fill(); }
    }
    if (pincel === 'massa' && estilo.lustro) {
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = raio * 0.5;
      ctx.beginPath(); ctx.moveTo(a.x - raio * 0.3, a.y - raio * 0.3); ctx.lineTo(b.x - raio * 0.3, b.y - raio * 0.3); ctx.stroke();
    }
    if (estilo.glitter) { ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let k = 0; k < 3; k++) { const t = rngr(); A.estrelinha(ctx, a.x + (b.x - a.x) * t + (rngr() - 0.5) * raio * 1.6, a.y + (b.y - a.y) * t + (rngr() - 0.5) * raio * 1.6, 0.9); } }
  } else if (pincel === 'macio' || pincel === 'creme') {
    const passos = Math.max(1, Math.ceil(dist / (raio * 0.35)));
    for (let k = 0; k <= passos; k++) {
      const t = k / passos; const x = a.x + (b.x - a.x) * t; const y = a.y + (b.y - a.y) * t;
      const g = ctx.createRadialGradient(x, y, 0, x, y, raio);
      g.addColorStop(0, A.rgba(cor, pincel === 'creme' ? 0.9 : 0.5)); g.addColorStop(0.6, A.rgba(cor, pincel === 'creme' ? 0.6 : 0.3)); g.addColorStop(1, A.rgba(cor, 0));
      ctx.fillStyle = g; ctx.fillRect(x - raio, y - raio, raio * 2, raio * 2);
    }
    if (pincel === 'creme') {
      ctx.strokeStyle = 'rgba(255,200,225,.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo((a.x + b.x) / 2 + 6, (a.y + b.y) / 2, b.x, b.y); ctx.stroke();
    }
    if (estilo.glitter) { ctx.fillStyle = 'rgba(255,255,255,.95)'; for (let k = 0; k < 2; k++) A.estrelinha(ctx, b.x + (rngr() - 0.5) * raio, b.y + (rngr() - 0.5) * raio, 0.8); }
  } else if (pincel === 'espuma') {
    const n = Math.max(1, Math.round(dist / 5));
    for (let k = 0; k < n; k++) {
      const t = rngr(); const x = a.x + (b.x - a.x) * t + (rngr() - 0.5) * raio * 1.5; const y = a.y + (b.y - a.y) * t + (rngr() - 0.5) * raio * 1.5;
      const r = 3 + rngr() * raio * 0.45;
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(160,200,240,.55)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,1)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, TAU); ctx.fill();
    }
  } else if (pincel === 'granulos') {
    ctx.lineCap = 'round'; ctx.lineWidth = raio * 1.8; ctx.strokeStyle = cor;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x + 0.01, b.y); ctx.stroke();
    ctx.fillStyle = '#d9607e';
    for (let k = 0; k < Math.max(2, dist / 3); k++) { const t = rngr(); ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * t + (rngr() - 0.5) * raio * 1.6, a.y + (b.y - a.y) * t + (rngr() - 0.5) * raio * 1.6, 1.1, 0, TAU); ctx.fill(); }
  } else if (pincel === 'brilho') {
    const n = Math.max(1, Math.round(dist / 4));
    for (let k = 0; k < n; k++) {
      const t = rngr(); const x = a.x + (b.x - a.x) * t + (rngr() - 0.5) * raio * 1.4; const y = a.y + (b.y - a.y) * t + (rngr() - 0.5) * raio * 1.4;
      ctx.fillStyle = rngr() < 0.5 ? 'rgba(255,255,255,.95)' : A.rgba(cor, 0.9);
      A.estrelinha(ctx, x, y, 0.8 + rngr() * 1.2);
    }
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, raio);
    g.addColorStop(0, A.rgba(cor, 0.35)); g.addColorStop(1, A.rgba(cor, 0));
    ctx.fillStyle = g; ctx.fillRect(b.x - raio, b.y - raio, raio * 2, raio * 2);
  }
  ctx.restore();
}

// desenha as camadas pintadas por cima do desenho do cliente (usado na oficina, na cadeira e no espelho)
export function ganchoCamadas(atend) {
  const est = atend.estado;
  return function hook(nome, c2, g) {
    if (nome === 'pele') {
        // cravinhos: por baixo da espuma, da máscara e da maquiagem
        for (const k of est.cravos) {
          const gk = c2.createRadialGradient(k.x - 0.6, k.y - 0.6, 0.3, k.x, k.y, 3.4);
          gk.addColorStop(0, 'rgba(105,62,45,.85)'); gk.addColorStop(0.6, 'rgba(130,80,60,.5)'); gk.addColorStop(1, 'rgba(150,95,70,0)');
          c2.fillStyle = gk; c2.beginPath(); c2.arc(k.x, k.y, 3.4, 0, TAU); c2.fill();
        }
        for (const n of ORDEM_PELE) {
          const L = atend.camadas.get(n);
          if (!L?.usada) continue;
          c2.save();
          if (L.clip === 'bochechas') c2.clip(g.bochechas);
          if (L.clip === 'olheiras') c2.clip(g.olheiras);
          // o hidratante e o primer "entram na pele" depois de espalhados: fica só um brilho leve
          const absorvido = (n === 'hidra' && atend.log.includes('p.hidratante')) || (n === 'primer' && atend.log.includes('m.primer'));
          c2.globalAlpha = absorvido ? 0.1 : L.alfa;
          c2.drawImage(L.cv, 0, 0, A.LW, A.LH);
          c2.restore();
        }
        // o brilho da pele radiante
        const rad = S.brilhoDaPele(atend.log);
        if (rad > 0.3) {
          for (const [x, y, rx, ry, rot] of [[166, 206, 30, 14, -0.4], [252, 288, 18, 9, -0.3], [148, 288, 14, 7, 0.3]]) {
            c2.save(); c2.translate(x, y); c2.rotate(rot); c2.scale(1, ry / rx);
            const gb = c2.createRadialGradient(0, 0, 1, 0, 0, rx);
            gb.addColorStop(0, `rgba(255,255,255,${0.3 * rad})`); gb.addColorStop(1, 'rgba(255,255,255,0)');
            c2.fillStyle = gb; c2.beginPath(); c2.arc(0, 0, rx, 0, TAU); c2.fill();
            c2.restore();
          }
        }
      } else if (nome === 'palpebras' || nome === 'labios') {
        const L = atend.camadas.get(nome === 'palpebras' ? 'sombra' : 'batom');
        if (L?.usada) { c2.globalAlpha = L.alfa; c2.drawImage(L.cv, 0, 0, A.LW, A.LH); c2.globalAlpha = 1; }
      } else if (nome === 'cabelo') {
        for (const n of ORDEM_CABELO) {
          const L = atend.camadas.get(n);
          if (!L?.usada) continue;
          c2.globalAlpha = n === 'tinta' ? (est.tintaEsperada || !est.tintaPendente ? 0.95 : L.alfa) : L.alfa;
          c2.drawImage(L.cv, 0, 0, A.LW, A.LH);
        }
        c2.globalAlpha = 1;
      }
  };
}

// o retrato do cliente com tudo o que já foi feito (para a cadeira e o espelho)
export function desenharRetrato(cv, atend, { largura, altura, decor, expr = 'normal', fundo = true, escuro = false }) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(largura * dpr); cv.height = Math.round(altura * dpr);
  cv.style.width = `${largura}px`; cv.style.height = `${altura}px`;
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (fundo) A.desenharFundo(ctx, largura, altura, decor, escuro);
  const v = { x: 10, y: 40, w: 380, h: 440 };
  const s = Math.min(largura / v.w, altura / v.h);
  ctx.translate((largura - v.w * s) / 2 - v.x * s, (altura - v.h * s) / 2 - v.y * s);
  ctx.scale(s, s);
  A.desenharCliente(ctx, atend.look, { hook: ganchoCamadas(atend), expr, decor });
}

// ---------- unhas ----------
export function novaUnha() { return { formato: 'redondo', canvas: null, extra: null, camadas: 0, cor: null, base: 0, cuticula: 1, brilho: false, molhado: false, adesivos: [], lixa: 0, cov: 0, topo: 0 }; }
function canvasDaUnha(st, qual = 'canvas') { if (!st[qual]) st[qual] = novoCanvas(A.UNHA_W, A.UNHA_H); return st[qual]; }
const cacheAmUnha = new Map();
function amostrasUnha(formato) {
  if (cacheAmUnha.has(formato)) return cacheAmUnha.get(formato);
  const r = [];
  for (let y = 2; y < A.UNHA_H; y += 5) for (let x = 2; x < A.UNHA_W; x += 5) { const [u, v] = A.pxParaUnha(x, y); if (A.dentroDaUnha(formato, u, v)) r.push(x, y); }
  cacheAmUnha.set(formato, r);
  return r;
}
function coberturaUnha(st) {
  if (!st.canvas) return 0;
  const d = st.canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, A.UNHA_W, A.UNHA_H).data;
  const pts = amostrasUnha(st.formato);
  let n = 0;
  for (let k = 0; k < pts.length; k += 2) if (d[(pts[k + 1] * A.UNHA_W + pts[k]) * 4 + 3] > 60) n++;
  return n / (pts.length / 2 || 1);
}

// ---------- ferramentas ----------
const F = (id, etapa, nome, svg, tipo, extra = {}) => ({ id, etapa, nome, svg, tipo, ...extra });
const FERRAMENTAS = {
  pele: [
    F('sabonete', 'p.espuma', 'Sabonete', 'sabonete', 'esfregar', { dica: 'Esfregue o sabonete no rosto para fazer espuma 🫧' }),
    F('agua', 'p.enxaguar', 'Água', 'agua', 'esfregar', { dica: 'Passe a água para tirar a espuma' }),
    F('esfoliante', 'p.esfoliar', 'Esfoliante', 'esfoliante', 'esfregar', { dica: 'Esfregue devagarinho o esfoliante' }),
    F('cotonete', 'p.cravos', 'Cravinhos', 'cotonete', 'tocar', { dica: 'Toque nos pontinhos para eles sumirem ✨' }),
    F('vapor', 'p.vapor', 'Vapor', 'vapor', 'segurar', { dica: 'Segure o dedo no rosto para o vapor quentinho' }),
    F('mascara', 'p.mascara', 'Máscara', 'mascara', 'esfregar', { opcoes: 'mascaras', dica: 'Escolha a máscara e passe no rosto todo' }),
    F('toalha', 'p.tirarMascara', 'Toalha', 'toalha', 'esfregar', { dica: 'Tire a máscara com a toalha' }),
    F('tonico', 'p.tonico', 'Tônico', 'tonico', 'tocar', { dica: 'Toque no rosto para borrifar o tônico (3 vezes)' }),
    F('hidratante', 'p.hidratante', 'Hidratante', 'hidratante', 'esfregar', { dica: 'Espalhe o hidratante para a pele brilhar' }),
  ],
  cabelo: [
    F('xampu', 'c.xampu', 'Xampu', 'xampu', 'esfregar', { dica: 'Esfregue o xampu no cabelo 🫧' }),
    F('chuveirinho', 'c.enxaguar', 'Chuveirinho', 'agua', 'esfregar', { dica: 'Enxágue o cabelo com o chuveirinho' }),
    F('condicionador', 'c.condicionador', 'Tratamento', 'condicionador', 'esfregar', { dica: 'Passe o creme de tratamento' }),
    F('toalhaQ', 'c.toalha', 'Toalha quente', 'toalhaQuente', 'tocar', { dica: 'Toque no cabelo para enrolar a toalha quentinha' }),
    F('secador', 'c.secar', 'Secador', 'secador', 'esfregar', { dica: 'Passe o secador pelo cabelo' }),
    F('escova', 'c.escovar', 'Escova', 'escova', 'esfregar', { dica: 'Escove o cabelo para ficar brilhante' }),
    F('tesoura', 'c.cortar', 'Tesoura', 'tesoura', 'tocar', { opcoes: 'comprimentos', dica: 'Escolha o tamanho e toque no cabelo para cortar ✂️' }),
    F('tinta', 'c.pintar', 'Pintura', 'tinta', 'esfregar', { opcoes: 'tintas', dica: 'Escolha a cor e o jeito, e pinte o cabelo com o pincel' }),
    F('relogio', 'c.esperar', 'Esperar', 'relogio', 'tocar', { dica: 'Toque para esperar a tinta agir ⏳' }),
    F('penteado', 'c.penteado', 'Penteado', 'penteado', 'tocar', { opcoes: 'penteados', dica: 'Escolha o penteado e toque no cabelo' }),
    F('acessorio', 'c.acessorio', 'Enfeites', 'acessorio', 'tocar', { opcoes: 'acessorios', dica: 'Escolha um enfeite e toque no cabelo' }),
  ],
  unhas: [
    F('tigela', 'u.molhar', 'Molhar', 'tigela', 'tocar', { dica: 'Toque na mão para molhar na tigelinha' }),
    F('lixa', 'u.lixar', 'Lixa', 'lixa', 'esfregar', { opcoes: 'formatos', dica: 'Escolha o formato e lixe cada unha' }),
    F('cuticula', 'u.cuticula', 'Cutícula', 'cuticula', 'esfregar', { dica: 'Empurre a cutícula de cada unha' }),
    F('base', 'u.base', 'Base', 'base', 'esfregar', { dica: 'Passe a base transparente nas unhas' }),
    F('esmalte', 'u.esmalte', 'Esmalte', 'esmalte', 'esfregar', { opcoes: 'esmaltes', dica: 'Escolha a cor e pinte as unhas 💅' }),
    F('segunda', 'u.segunda', '2ª camada', 'segunda', 'esfregar', { dica: 'Passe a segunda camada para a cor ficar forte' }),
    F('decoracao', 'u.decoracao', 'Degradê', 'decoracao', 'tocar', { opcoes: 'decoracao', dica: 'Toque na unha para fazer degradê ou francesinha' }),
    F('carimbo', 'u.desenho', 'Desenhos', 'carimbo', 'tocar', { opcoes: 'desenhos', dica: 'Escolha o desenho e toque nas unhas' }),
    F('adesivo', 'u.adesivo', 'Adesivos', 'adesivo', 'tocar', { opcoes: 'adesivos', dica: 'Toque na unha para colar (com o esmalte sequinho!)' }),
    F('topcoat', 'u.topcoat', 'Top coat', 'topcoat', 'esfregar', { dica: 'Passe o brilho por cima de tudo ✨' }),
    F('secarUnha', 'u.secar', 'Secar', 'secarUnha', 'segurar', { dica: 'Segure o dedo na mão para secar com o ventinho' }),
  ],
  maq: [
    F('primer', 'm.primer', 'Primer', 'primer', 'esfregar', { dica: 'Espalhe o primer no rosto' }),
    F('baseMaq', 'm.base', 'Base', 'baseMaq', 'esfregar', { opcoes: 'bases', dica: 'Escolha a base da cor da pele e espalhe' }),
    F('corretivo', 'm.corretivo', 'Corretivo', 'corretivo', 'esfregar', { dica: 'Passe o corretivo embaixo dos olhos' }),
    F('blush', 'm.blush', 'Blush', 'blush', 'esfregar', { opcoes: 'blushes', dica: 'Passe o blush nas bochechas' }),
    F('sombra', 'm.sombra', 'Sombra', 'sombra', 'esfregar', { opcoes: 'sombras', dica: 'Escolha a cor e pinte em cima dos olhos' }),
    F('delineador', 'm.delineador', 'Delineador', 'delineador', 'tocar', { dica: 'Toque nos olhos para o delineador' }),
    F('rimel', 'm.rimel', 'Rímel', 'rimel', 'tocar', { dica: 'Toque nos olhos para o rímel' }),
    F('cilios', 'm.cilios', 'Cílios', 'cilios', 'tocar', { dica: 'Toque nos olhos para colar cílios grandes' }),
    F('iluminador', 'm.iluminador', 'Iluminador', 'iluminador', 'esfregar', { dica: 'Passe o iluminador nas maçãs do rosto ✨' }),
    F('batom', 'm.batom', 'Batom', 'batom', 'esfregar', { opcoes: 'batons', dica: 'Escolha o batom e pinte a boca 💋' }),
    F('gloss', 'm.gloss', 'Gloss', 'gloss', 'tocar', { dica: 'Toque na boca para o gloss brilhar' }),
    F('brilho', 'm.brilho', 'Brilho', 'brilho', 'tocar', { dica: 'Toque no rosto para jogar brilhinhos' }),
    F('pinturinha', 'm.pinturinha', 'Pinturinha', 'pinturinha', 'tocar', { opcoes: 'pinturinhas', dica: 'Escolha a pinturinha e toque no rosto' }),
    F('borracha', null, 'Lencinho', 'borracha', 'esfregar', { dica: 'O lencinho tira a maquiagem onde você passar' }),
  ],
};
export const ferramentasDe = (estacao) => FERRAMENTAS[estacao];
const VISAO = { pele: { x: 56, y: 100, w: 288, h: 316 }, maq: { x: 56, y: 100, w: 288, h: 316 }, cabelo: { x: -14, y: 24, w: 428, h: 456 }, unhas: { x: 40, y: 150, w: 320, h: 330 }, pes: { x: 60, y: 150, w: 300, h: 330 } };

// Abre a estação. ao: { voltar(), comprar(chave) -> Promise<boolean>, mudou() }
export function abrirEstacao({ raiz, ctl, atend, estacao, dados, ao, demo }) {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const look = atend.look;
  const cliente = S.clientePorId(look.c);
  const est = atend.estado;
  raiz.replaceChildren();
  raiz.className = `salao salao-oficina salao-est-${estacao}`;

  // ---------- DOM ----------
  const info = S.ESTACOES.find((e) => e.id === estacao);
  const topo = el('div', 'salao-barra');
  const voltar = el('button', 'salao-voltar', '‹ Cadeira');
  voltar.setAttribute('aria-label', 'Voltar para a cadeira do salão');
  topo.append(voltar, el('h3', '', `${info.icone} ${info.nome}`));
  const pedidoEst = atend.pedido.filter((it) => S.TIPOS_PEDIDO[it.t]?.estacao === estacao);
  const lado = el('div', 'salao-lado');
  const palco = el('div', 'salao-palco');
  const cv = el('canvas', 'salao-canvas');
  cv.setAttribute('role', 'application');
  cv.setAttribute('aria-label', `${cliente.nome} na estação ${info.nome}. Escolha uma ferramenta embaixo e esfregue ou toque no cliente.`);
  const dica = el('div', 'salao-dica');
  const cursor = el('div', 'salao-cursor');
  cursor.hidden = true;
  palco.append(cv, dica, cursor);
  if (pedidoEst.length) {
    const b = el('div', 'salao-balao-mini', pedidoEst.map((it) => `<span class="it" data-t="${it.t}" title="${S.textoDoItem(it)}">${A.iconeItem(it)}</span>`).join(''));
    b.setAttribute('aria-label', `Pedido: ${S.textoDoPedido(pedidoEst)}`);
    palco.append(b);
  }
  const prog = el('div', 'salao-prog', '<span class="rot"></span><span class="trilho"><i></i></span><span class="pct"></span>');
  const extras = el('div', 'salao-extras');
  const opcoes = el('div', 'salao-opcoes');
  opcoes.setAttribute('role', 'group');
  const bandeja = el('div', 'salao-bandeja');
  bandeja.setAttribute('role', 'toolbar');
  bandeja.setAttribute('aria-label', 'Ferramentas');
  lado.append(prog, extras, opcoes, bandeja);
  raiz.append(topo, palco, lado);
  const ctx = cv.getContext('2d');

  // ---------- tamanho ----------
  let W = 0; let H = 0; let dpr = 1; let s = 1; let ox = 0; let oy = 0;
  let visao = estacao === 'unhas' ? (est.pes ? VISAO.pes : VISAO.unhas) : VISAO[estacao];
  let fundoCache = null;
  const escuroTema = matchMedia('(prefers-color-scheme: dark)');
  function medir() {
    const deitado = innerWidth > innerHeight && innerHeight < 560;
    // deitado: o palco ganha largura própria (a coluna da grade é do tamanho dele)
    palco.style.width = deitado ? `${Math.round(Math.min(innerWidth * 0.5, (innerHeight - 16) * 1.05))}px` : '';
    const largura = palco.clientWidth || 360;
    const topoY = palco.getBoundingClientRect().top + scrollY;
    const alto = deitado ? Math.max(240, innerHeight - 16) : Math.round(Math.max(280, Math.min(largura * 1.18, innerHeight - topoY - (lado.offsetHeight || 230) - 10, 640)));
    dpr = Math.min(2, devicePixelRatio || 1);
    W = largura; H = alto;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.height = `${H}px`;
    ajustarVisao();
    fundoCache = null;
  }
  function ajustarVisao() {
    s = Math.min(W / visao.w, H / visao.h);
    ox = (W - visao.w * s) / 2 - visao.x * s;
    oy = (H - visao.h * s) / 2 - visao.y * s;
  }
  const paraLogico = (px, py) => ({ x: (px - ox) / s, y: (py - oy) / s });
  const paraTela = (lx, ly) => ({ x: ox + lx * s, y: oy + ly * s });

  // ---------- estado da sessão ----------
  let ferramenta = null;
  const sel = {
    mascara: est.selMascara ?? 'argila', tinta: est.selTinta ?? 'rosa', modoTinta: est.modoTinta ?? 'tudo', comp: look.cabelo.comp, penteado: 'rabo', acessorio: est.selAcess ?? 'laco',
    formato: look.unhas.formato === 'redondo' ? 'amendoado' : look.unhas.formato, esmalte: est.selEsmalte ?? 'rosa', decoracao: 'francesinha', desenho: 'coracoes', adesivo: 'pedrinha',
    base: S.BASES[typeof cliente.pele === 'number' ? cliente.pele : 2].id, blush: 'rosa', sombra: 'rosa', batom: est.selBatom ?? 'morango', pinturinha: 'coracao',
  };
  if (!S.penteadoCabe(sel.penteado, look.cabelo.comp)) sel.penteado = 'coque';
  let expr = 'normal'; let exprAte = 0; let piscarAte = 0; let proxPiscar = 2 + Math.random() * 3;
  const parts = []; // { tipo, x, y, vx, vy, t, vida, r, cor }
  let segurando = null; // { t } quando a ferramenta é de segurar
  let espera = null; // relógio da tinta
  let toalhaQ = 0;
  let balanco = 0; let balancoV = 0;
  let relogio = 0;
  let somAte = 0; let vibAte = 0;
  let flash = 0;

  const feitas = () => new Set(atend.log);
  function registrar(etapa, { silencio = false } = {}) {
    if (!etapa) return;
    const nova = !atend.log.includes(etapa);
    atend.log.push(etapa);
    atend.log = atend.log.slice(-200);
    if (nova && !silencio) {
      somSalao('etapa'); vibrar(15);
      alegrar(1.2);
      brilhos(200, estacao === 'unhas' ? 300 : 250, 10);
      const e = S.etapaPorId(etapa);
      textoDica(`${e.nome}: pronto! ✓`, 1800);
    }
    atualizarLook();
    atualizarBandeja();
    atualizarProgresso();
    ao.mudou?.();
  }
  function alegrar(seg = 1) { expr = 'feliz'; exprAte = relogio + seg; }

  function atualizarLook() {
    const f = feitas();
    look.pele.limpa = f.has('p.espuma') && f.has('p.enxaguar');
    look.pele.radiante = S.brilhoDaPele(atend.log);
    // unhas: a cor que aparece na maioria
    const todas = [...atend.unhas.maos, ...atend.unhas.pes];
    const cont = new Map();
    for (const u of todas) if (u.cor && u.cov >= 0.5) cont.set(u.cor, (cont.get(u.cor) ?? 0) + 1);
    look.unhas.cor = [...cont.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    look.unhas.brilho = todas.some((u) => u.brilho);
  }

  // ---------- dica ----------
  let tDica = 0;
  function textoDica(t, ms = 4200) {
    dica.textContent = t; dica.hidden = !t;
    clearTimeout(tDica);
    if (t && ms) tDica = setTimeout(() => { dica.hidden = true; }, ms);
  }

  // ---------- progresso ----------
  function atualizarProgresso() {
    const v = estacao === 'pele' ? S.brilhoDaPele(atend.log) : S.progressoDaEstacao(estacao, atend.log);
    prog.querySelector('.rot').textContent = estacao === 'pele' ? '✨ Pele radiante' : `${info.icone} ${info.curto}`;
    prog.querySelector('i').style.width = `${Math.round(v * 100)}%`;
    prog.querySelector('.pct').textContent = `${Math.round(v * 100)}%`;
    prog.classList.toggle('cheio', v >= 0.999);
  }

  // ---------- bandeja ----------
  const lista = FERRAMENTAS[estacao];
  function corDaFerramenta(f) {
    if (f.id === 'mascara') return S.porId(S.MASCARAS, sel.mascara).cor;
    if (f.id === 'tinta') return S.porId(S.TINTAS, sel.tinta).efeito === 'arcoiris' ? '#ff7ad1' : S.porId(S.TINTAS, sel.tinta).cor;
    if (f.id === 'esmalte' || f.id === 'segunda') return S.porId(S.ESMALTES, sel.esmalte).cor;
    if (f.id === 'baseMaq') return S.porId(S.BASES, sel.base).cor;
    if (f.id === 'blush') return S.porId(S.BLUSHES, sel.blush).cor;
    if (f.id === 'sombra') return S.porId(S.SOMBRAS, sel.sombra).cor;
    if (f.id === 'batom') return S.porId(S.BATONS, sel.batom).cor;
    return undefined;
  }
  function atualizarBandeja() {
    const f = feitas();
    bandeja.replaceChildren();
    for (const t of lista) {
      const b = el('button', `salao-ferr${ferramenta === t ? ' ativa' : ''}${t.etapa && f.has(t.etapa) ? ' feita' : ''}`, `<span class="ic">${A.svgFerramenta(t.svg, corDaFerramenta(t))}</span><span class="nm">${t.nome}</span>${t.etapa && f.has(t.etapa) ? '<b class="ok">✓</b>' : ''}`);
      b.dataset.f = t.id;
      b.setAttribute('aria-pressed', String(ferramenta === t));
      b.addEventListener('pointerdown', (ev) => comecarArrasto(ev, t));
      b.onclick = () => escolher(t);
      bandeja.append(b);
    }
  }
  function escolher(t) {
    if (ferramenta !== t) { ctl.som('clique'); }
    ferramenta = t;
    for (const b of bandeja.children) { const on = b.dataset.f === t.id; b.classList.toggle('ativa', on); b.setAttribute('aria-pressed', String(on)); }
    cursor.innerHTML = A.svgFerramenta(t.svg, corDaFerramenta(t));
    mostrarOpcoes();
    let txt = t.dica;
    if (t.id === 'relogio' && !est.tintaPendente) txt = 'Primeiro pinte o cabelo com a 🎨 Pintura.';
    if (t.id === 'cotonete' && !est.cravos.length) txt = 'Os cravinhos já sumiram todos! ✨';
    textoDica(txt);
    if (t.id === 'relogio' && est.tintaPendente && !est.tintaEsperada) comecarEspera();
  }

  // ---------- opções ----------
  function chip(rotulo, { ativo, cor, svg, trancado, preco, onclick, aria, classe = '' }) {
    const b = el('button', `salao-chip ${classe}${ativo ? ' ativo' : ''}${trancado ? ' trancado' : ''}`, `${cor ? `<i class="bolinha" style="--c:${cor}"></i>` : ''}${svg ?? ''}<span>${rotulo}</span>${trancado ? `<small>🔒 ${MOEDA} ${preco}</small>` : ''}`);
    b.setAttribute('aria-pressed', String(!!ativo));
    if (aria) b.setAttribute('aria-label', aria);
    b.onclick = onclick;
    return b;
  }
  const corCss = (item) => (item.efeito === 'arcoiris' ? 'linear-gradient(90deg,#ff4d6d,#ffe14d,#4ddc7a,#4da6ff,#9b6bff)' : item.efeito === 'galaxia' ? 'linear-gradient(135deg,#2b1a6b,#6a3fd0,#2f7ad9)' : item.efeito === 'pordosol' ? 'linear-gradient(#ffd166,#ff8c42,#ff5d8f)' : item.efeito === 'holo' ? 'linear-gradient(135deg,#ffd1f2,#c9f0ff,#e2d1ff)' : item.cor);
  async function tentarComprar(chave) {
    const ok = await ao.comprar(chave);
    if (ok) { dados = ao.dados(); mostrarOpcoes(); }
    return ok;
  }
  function listaDeCores(itens, cat, chaveSel, extra = {}) {
    for (const it of itens) {
      const chave = `${cat}:${it.id}`;
      const temIt = !cat || S.tem(dados, chave);
      opcoes.append(chip(it.nome, {
        ativo: sel[chaveSel] === it.id, cor: corCss(it), trancado: !temIt, preco: it.preco, classe: it.efeito ? `ef-${it.efeito}` : '',
        aria: temIt ? it.nome : `${it.nome}, custa ${it.preco} moedas`,
        onclick: async () => {
          if (!temIt && !(await tentarComprar(chave))) return;
          sel[chaveSel] = it.id; extra.aoEscolher?.(it);
          ctl.som('clique');
          mostrarOpcoes();
          cursor.innerHTML = ferramenta ? A.svgFerramenta(ferramenta.svg, corDaFerramenta(ferramenta)) : '';
          atualizarBandeja();
        },
      }));
    }
  }
  function mostrarOpcoes() {
    opcoes.replaceChildren();
    const t = ferramenta;
    opcoes.hidden = !t?.opcoes;
    if (!t?.opcoes) return;
    opcoes.setAttribute('aria-label', `Opções: ${t.nome}`);
    const o = t.opcoes;
    if (o === 'mascaras') listaDeCores(S.MASCARAS, null, 'mascara', { aoEscolher: (it) => { est.selMascara = it.id; } });
    else if (o === 'tintas') {
      const modos = el('div', 'salao-modos');
      for (const [id, nome] of [['tudo', '🖌️ Tudo'], ['mechas', '🎀 Mechas'], ['ombre', '🌅 Pontas']]) {
        const b = el('button', sel.modoTinta === id ? 'ativo' : '', nome);
        b.setAttribute('aria-pressed', String(sel.modoTinta === id));
        b.onclick = () => { sel.modoTinta = id; est.modoTinta = id; ctl.som('clique'); mostrarOpcoes(); textoDica(id === 'tudo' ? 'Pinte o cabelo com o pincel (ou use o balde 🪣 para pintar tudo)' : id === 'mechas' ? 'Toque no cabelo para fazer mechas com papel-alumínio' : 'Toque no cabelo para pintar as pontas em degradê'); };
        modos.append(b);
      }
      if (sel.modoTinta === 'tudo') {
        const balde = el('button', 'balde', '🪣 Pintar tudo');
        balde.onclick = () => pintarTudo();
        modos.append(balde);
      }
      opcoes.append(modos);
      listaDeCores(S.TINTAS, 'tinta', 'tinta', { aoEscolher: (it) => { est.selTinta = it.id; } });
    } else if (o === 'comprimentos') {
      for (const c of S.COMPRIMENTOS) {
        const pode = S.podeComprimento(look.cabelo.comp, c);
        const b = chip(S.NOMES_COMP[c][0].toUpperCase() + S.NOMES_COMP[c].slice(1), { ativo: sel.comp === c, onclick: () => { if (!pode) { ctl.som('erro'); textoDica('O cabelo cortado não cresce de volta! Escolha um tamanho menor.'); return; } sel.comp = c; ctl.som('clique'); mostrarOpcoes(); } });
        b.disabled = !pode;
        opcoes.append(b);
      }
    } else if (o === 'penteados') {
      for (const p of S.PENTEADOS) {
        const cabe = S.penteadoCabe(p.id, look.cabelo.comp) && !(cliente.tipo !== 'pessoa' && ['tranca', 'rabo', 'marias'].includes(p.id));
        const b = chip(p.nome, { ativo: sel.penteado === p.id, onclick: () => { if (!cabe) { ctl.som('erro'); textoDica('Esse penteado precisa de cabelo médio ou longo.'); return; } sel.penteado = p.id; ctl.som('clique'); mostrarOpcoes(); } });
        if (!cabe) b.classList.add('apagado');
        opcoes.append(b);
      }
    } else if (o === 'acessorios') {
      opcoes.append(chip('Tirar', { ativo: false, onclick: () => { look.cabelo.acessorio = null; ctl.som('clique'); textoDica('Enfeite tirado.'); ao.mudou?.(); } }));
      listaDeCores(S.ACESSORIOS, 'acessorio', 'acessorio', { aoEscolher: (it) => { est.selAcess = it.id; } });
    } else if (o === 'formatos') {
      for (const f of S.FORMATOS) opcoes.append(chip(f.nome, { ativo: sel.formato === f.id, svg: `<svg viewBox="-1.3 -1.4 2.6 2.7" class="mini-unha"><path d="${{ redondo: 'M-1 .85V-.25C-1-1.1 1-1.1 1-.25V.85Q0 1.15-1 .85Z', quadrado: 'M-1 .85V-1H1V.85Q0 1.15-1 .85Z', amendoado: 'M-1 .85V-.15C-.95-.75-.3-1.2 0-1.25.3-1.2.95-.75 1-.15V.85Q0 1.15-1 .85Z' }[f.id]}" fill="#ffd4cf" stroke="#c98" stroke-width=".12"/></svg>`, onclick: () => { sel.formato = f.id; ctl.som('clique'); mostrarOpcoes(); } }));
    } else if (o === 'esmaltes') listaDeCores(S.ESMALTES, 'esmalte', 'esmalte', { aoEscolher: (it) => { est.selEsmalte = it.id; } });
    else if (o === 'decoracao') {
      opcoes.append(chip('Francesinha', { ativo: sel.decoracao === 'francesinha', onclick: () => { sel.decoracao = 'francesinha'; ctl.som('clique'); mostrarOpcoes(); } }));
      opcoes.append(chip('Degradê', { ativo: sel.decoracao === 'degrade', cor: `linear-gradient(${S.porId(S.ESMALTES, sel.esmalte).cor}, #fff)`, onclick: () => { sel.decoracao = 'degrade'; ctl.som('clique'); mostrarOpcoes(); } }));
    } else if (o === 'desenhos') listaDeCores(S.DESENHOS, 'desenho', 'desenho');
    else if (o === 'adesivos') listaDeCores(S.ADESIVOS, 'adesivo', 'adesivo');
    else if (o === 'bases') listaDeCores(S.BASES, null, 'base', { aoEscolher: (it) => { if (cliente.tipo === 'pessoa' && it.tom !== cliente.pele) textoDica(it.tom < cliente.pele ? 'Essa base é mais clarinha que a pele da cliente.' : 'Essa base é mais escura que a pele da cliente.'); else textoDica('Essa combina com a pele! 👍'); } });
    else if (o === 'blushes') listaDeCores(S.BLUSHES, null, 'blush');
    else if (o === 'sombras') {
      for (const p of S.PALETAS) {
        const temP = S.tem(dados, `paleta:${p.id}`);
        if (!temP) {
          const b = chip(p.nome, { trancado: true, preco: p.preco, cor: `linear-gradient(90deg,${S.SOMBRAS.filter((x) => x.paleta === p.id).map((x) => x.cor).join(',')})`, onclick: async () => { await tentarComprar(`paleta:${p.id}`); } });
          opcoes.append(b);
          continue;
        }
        for (const it of S.SOMBRAS.filter((x) => x.paleta === p.id)) opcoes.append(chip(it.nome, { ativo: sel.sombra === it.id, cor: corCss(it), classe: it.efeito ? `ef-${it.efeito}` : '', onclick: () => { sel.sombra = it.id; ctl.som('clique'); mostrarOpcoes(); atualizarBandeja(); } }));
      }
    } else if (o === 'batons') listaDeCores(S.BATONS, 'batom', 'batom', { aoEscolher: (it) => { est.selBatom = it.id; } });
    else if (o === 'pinturinhas') listaDeCores(S.PINTURINHAS, 'pinturinha', 'pinturinha');
    const ativo = opcoes.querySelector('.ativo');
    if (ativo) requestAnimationFrame(() => { opcoes.scrollLeft = Math.max(0, ativo.offsetLeft - opcoes.clientWidth / 2 + ativo.offsetWidth / 2); });
  }

  // extras: mãos/pés e "todas iguais" nas unhas
  function montarExtras() {
    extras.replaceChildren();
    extras.hidden = estacao !== 'unhas';
    if (estacao !== 'unhas') return;
    const seg = el('div', 'salao-modos');
    for (const [pes, nome] of [[false, '✋ Mãos'], [true, '🦶 Pés']]) {
      const b = el('button', !!est.pes === pes ? 'ativo' : '', nome);
      b.setAttribute('aria-pressed', String(!!est.pes === pes));
      b.onclick = () => { est.pes = pes; visao = pes ? VISAO.pes : VISAO.unhas; ajustarVisao(); ctl.som('clique'); montarExtras(); };
      seg.append(b);
    }
    const iguais = el('button', `iguais${est.iguais !== false ? ' ativo' : ''}`, est.iguais !== false ? '🔗 Todas iguais' : '☝️ Uma por uma');
    iguais.setAttribute('aria-pressed', String(est.iguais !== false));
    iguais.onclick = () => { est.iguais = est.iguais === false; ctl.som('clique'); montarExtras(); textoDica(est.iguais !== false ? 'Agora o que você faz numa unha vai para todas.' : 'Agora cada unha é de um jeito!'); };
    seg.append(iguais);
    extras.append(seg);
  }

  // ---------- desenho ----------
  function desenharFundo() {
    if (!fundoCache || fundoCache.width !== cv.width) {
      fundoCache = novoCanvas(cv.width, cv.height);
      const fc = fundoCache.getContext('2d');
      fc.scale(dpr, dpr);
      A.desenharFundo(fc, W, H, ao.dados().decor, escuroTema.matches);
    }
    ctx.drawImage(fundoCache, 0, 0, W, H);
  }
  const hook = ganchoCamadas(atend);
  function desenhar() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    desenharFundo();
    ctx.save();
    ctx.translate(ox, oy); ctx.scale(s, s);
    if (estacao === 'unhas') {
      A.desenharMao(ctx, look, est.pes ? atend.unhas.pes : atend.unhas.maos, { pes: !!est.pes, molhado: est.maoMolhada > 0 });
    } else {
      const fechado = expr === 'relax' || relogio < piscarAte;
      A.desenharCliente(ctx, look, {
        hook, expr: fechado ? 'relax' : expr, decor: ao.dados().decor, semOculos: estacao === 'pele' || estacao === 'maq',
        molhado: est.molhadoCab, pepino: est.pepino, toalha: toalhaQ > 0 ? Math.min(1, toalhaQ * 3) : 0, balanco: calmo ? 0 : balanco,
        mechasPendentes: est.mechasPend.length ? est.mechasPend : null, ombrePendente: est.ombrePend ? S.porId(S.TINTAS, est.ombrePend) : null,
      });
    }
    desenharParticulas();
    if (espera) desenharRelogio();
    ctx.restore();
    if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.6})`; ctx.fillRect(0, 0, W, H); }
  }
  function desenharRelogio() {
    const p = Math.min(1, espera.t / espera.dur);
    const cx = estacao === 'cabelo' ? 330 : 200; const cy = 90;
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(cx, cy, 34, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ff8fb8'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(cx, cy, 30, -Math.PI / 2, -Math.PI / 2 + p * TAU); ctx.stroke();
    ctx.strokeStyle = '#5a3f6a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(p * TAU * 4) * 18, cy - Math.cos(p * TAU * 4) * 18); ctx.stroke();
    ctx.font = '700 13px system-ui, sans-serif'; ctx.fillStyle = '#5a3f6a'; ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil((1 - p) * espera.dur)}s`, cx, cy + 52);
  }
  function desenharParticulas() {
    for (const p of parts) {
      const a = Math.max(0, 1 - p.t / p.vida);
      if (p.tipo === 'bolha') {
        ctx.strokeStyle = `rgba(150,200,255,${0.8 * a})`; ctx.lineWidth = 1.4; ctx.fillStyle = `rgba(255,255,255,${0.35 * a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${0.9 * a})`; ctx.beginPath(); ctx.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.25, 0, TAU); ctx.fill();
      } else if (p.tipo === 'gota') {
        ctx.fillStyle = `rgba(90,170,255,${0.85 * a})`; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 0.7, p.r, 0, 0, TAU); ctx.fill();
      } else if (p.tipo === 'vapor') {
        ctx.fillStyle = `rgba(255,255,255,${0.35 * a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + p.t), 0, TAU); ctx.fill();
      } else if (p.tipo === 'brilho') {
        const b = Math.sin(Math.min(1, p.t / p.vida) * Math.PI);
        ctx.fillStyle = p.cor ? A.rgba(p.cor, b) : `rgba(255,255,255,${b})`; A.estrelinha(ctx, p.x, p.y, p.r * b);
      } else if (p.tipo === 'fio') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.strokeStyle = A.rgba(p.cor, a); ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-p.r, 0); ctx.quadraticCurveTo(0, -4, p.r, 2); ctx.stroke(); ctx.restore();
      } else if (p.tipo === 'vento') {
        ctx.strokeStyle = `rgba(255,255,255,${0.75 * a})`; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.06, p.y - p.vy * 0.06); ctx.stroke();
      } else if (p.tipo === 'nevoa') {
        ctx.fillStyle = `rgba(190,230,255,${0.6 * a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
      } else if (p.tipo === 'po') {
        ctx.fillStyle = `rgba(255,220,220,${0.8 * a})`; ctx.fillRect(p.x, p.y, p.r, p.r);
      } else if (p.tipo === 'coracao') {
        ctx.fillStyle = `rgba(255,95,140,${a})`; A.coracao(ctx, p.x, p.y, p.r);
      }
    }
  }
  function brilhos(x, y, n, espalho = 90, cor) {
    if (calmo) n = Math.ceil(n / 3);
    for (let k = 0; k < n; k++) parts.push({ tipo: 'brilho', x: x + (Math.random() - 0.5) * espalho * 2, y: y + (Math.random() - 0.5) * espalho * 1.6, vx: 0, vy: -10, t: -Math.random() * 0.3, vida: 0.7 + Math.random() * 0.4, r: 3 + Math.random() * 3, cor });
  }

  // ---------- regras de cada ferramenta ----------
  const raioDe = (t) => ({ sabonete: 26, agua: 28, esfoliante: 20, mascara: 26, toalha: 30, hidratante: 26, xampu: 30, chuveirinho: 32, condicionador: 28, tinta: est.modoTinta === 'tudo' ? 18 : 18, primer: 26, baseMaq: 24, corretivo: 12, blush: 18, sombra: 10, iluminador: 14, batom: 6, borracha: 14 }[t.id] ?? 20);
  const dentroDe = (nome, p) => {
    const g = A.geometria(look);
    if (nome === 'cabelo') return A.dentro(g.cabelo.partes.map((x) => x.path), p.x, p.y);
    return A.dentro(g[nome], p.x, p.y);
  };
  let acum = 0; // distância esfregada (para secador, escova, enxágue da tinta)
  let ultimoGesto = 0;
  function somDeEsfregar(t) {
    if (relogio < somAte) return;
    somAte = relogio + 0.13;
    const nome = { sabonete: 'espuma', xampu: 'espuma', agua: 'agua', chuveirinho: 'agua', secador: 'secador', lixa: 'lixa', mascara: 'creme', condicionador: 'creme', hidratante: 'creme', esfoliante: 'esfregar', toalha: 'toalha', escova: 'esfregar', borracha: 'esfregar' }[t.id] ?? 'pincel';
    somSalao(nome);
    if (relogio > vibAte) { vibAte = relogio + 0.3; vibrar(5); }
  }

  function esfregar(t, a, b) {
    const r = raioDe(t);
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    somDeEsfregar(t);
    if (estacao === 'unhas') return esfregarUnhas(t, a, b);
    switch (t.id) {
      case 'sabonete': if (dentroDe('rosto', b)) { pintar(camada(atend, 'espuma'), a, b, r); if (Math.random() < 0.3) bolha(b); } break;
      case 'xampu': if (dentroDe('cabelo', b)) { pintar(camada(atend, 'espumaC'), a, b, r); est.molhadoCab = true; if (Math.random() < 0.35) bolha(b); } break;
      case 'agua': {
        for (const n of ['espuma', 'esfol']) if (atend.camadas.get(n)?.usada) pintar(camada(atend, n), a, b, r, { apagar: true });
        gotas(b, 2); break;
      }
      case 'chuveirinho': {
        for (const n of ['espumaC', 'creme']) if (atend.camadas.get(n)?.usada) pintar(camada(atend, n), a, b, r, { apagar: true });
        est.molhadoCab = true; gotas(b, 3);
        if (dentroDe('cabelo', b)) acum += d;
        break;
      }
      case 'esfoliante': if (dentroDe('rosto', b)) pintar(camada(atend, 'esfol'), a, b, r); break;
      case 'mascara': {
        const m = S.porId(S.MASCARAS, sel.mascara);
        const L = camada(atend, 'mascara');
        if (dentroDe('rosto', b)) pintar(L, a, b, r, { cor: m.cor, pontinhos: m.id === 'morango' ? '#ffe066' : m.id === 'argila' ? 'rgba(80,120,60,.4)' : null, lustro: m.id === 'mel' });
        est.mascaraTipo = m.id;
        break;
      }
      case 'toalha': for (const n of ['mascara', 'espuma', 'esfol']) if (atend.camadas.get(n)?.usada) pintar(camada(atend, n), a, b, r, { apagar: true }); break;
      case 'hidratante': if (dentroDe('rosto', b)) pintar(camada(atend, 'hidra'), a, b, r); break;
      case 'condicionador': if (dentroDe('cabelo', b)) pintar(camada(atend, 'creme'), a, b, r); break;
      case 'secador': {
        if (dentroDe('cabelo', b) || dentroDe('rosto', b)) acum += d;
        balancoV += (b.x - a.x) * 0.02;
        if (!calmo && Math.random() < 0.6) parts.push({ tipo: 'vento', x: b.x, y: b.y, vx: (b.x - a.x) * 8 + (Math.random() - 0.5) * 60, vy: 60 + Math.random() * 40, t: 0, vida: 0.4 });
        break;
      }
      case 'escova': if (dentroDe('cabelo', b)) { acum += d; if (Math.random() < 0.25) brilhos(b.x, b.y, 1, 16); balancoV += (b.x - a.x) * 0.006; } break;
      case 'tinta': if (sel.modoTinta === 'tudo' && dentroDe('cabelo', b)) {
        const it = S.porId(S.TINTAS, sel.tinta);
        const g = A.geometria(look);
        const L = camada(atend, 'tinta');
        pintar(L, a, b, r, { fill: A.preenchimento(L.ctx, it, g.cabelo.caixa), glitter: it.efeito === 'glitter' || it.efeito === 'galaxia' });
        est.tintaCor = it.id; est.tintaPendente = true; est.tintaEsperada = false;
      } break;
      case 'primer': if (dentroDe('rosto', b)) pintar(camada(atend, 'primer'), a, b, r); break;
      case 'baseMaq': if (dentroDe('rosto', b)) { pintar(camada(atend, 'base'), a, b, r, { cor: S.porId(S.BASES, sel.base).cor }); est.baseUsada = sel.base; } break;
      case 'corretivo': pintar(camada(atend, 'corretivo'), a, b, r); break;
      case 'blush': pintar(camada(atend, 'blush'), a, b, r, { cor: S.porId(S.BLUSHES, sel.blush).cor }); est.blushUsado = sel.blush; break;
      case 'sombra': {
        const it = S.porId(S.SOMBRAS, sel.sombra);
        if (dentroDe('palpebras', b)) { pintar(camada(atend, 'sombra'), a, b, r, { cor: it.cor, glitter: it.efeito === 'glitter' }); est.sombrasUsadas = [...new Set([...(est.sombrasUsadas ?? []), it.id])].slice(-4); }
        expr = 'relax'; exprAte = relogio + 0.6;
        break;
      }
      case 'iluminador': if (dentroDe('rosto', b)) pintar(camada(atend, 'ilum'), a, b, r); break;
      case 'batom': {
        const it = S.porId(S.BATONS, sel.batom);
        const L = camada(atend, 'batom');
        pintar(L, a, b, r, { fill: A.preenchimento(L.ctx, it, { x0: 174, y0: 316, x1: 226, y1: 338 }), glitter: it.efeito === 'glitter' });
        est.batomUsado = it.id;
        break;
      }
      case 'borracha': {
        for (const n of MAQ) if (atend.camadas.get(n)?.usada) pintar(camada(atend, n), a, b, r, { apagar: true });
        est.estampas = (est.estampas ?? []).filter((e) => Math.hypot(e.x - b.x, e.y - b.y) > r + 6);
        const g = A.geometria(look);
        if (g.olhos.some((o) => Math.hypot(o.x - b.x, o.y - b.y) < 30)) { look.maq.delineador = false; look.maq.cilios = false; look.maq.rimel = false; }
        if (Math.hypot(b.x - 200, b.y - 328) < 28) look.maq.gloss = false;
        break;
      }
      default: break;
    }
  }

  function bolha(p) { if (!calmo) parts.push({ tipo: 'bolha', x: p.x + (Math.random() - 0.5) * 30, y: p.y, vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 30, t: 0, vida: 1.2, r: 4 + Math.random() * 6 }); }
  function gotas(p, n) { if (calmo) return; for (let k = 0; k < n; k++) parts.push({ tipo: 'gota', x: p.x + (Math.random() - 0.5) * 40, y: p.y + Math.random() * 10, vx: (Math.random() - 0.5) * 30, vy: 60 + Math.random() * 80, t: 0, vida: 0.8, r: 3 + Math.random() * 2 }); }

  // confere as etapas que dependem do quanto foi pintado (ao soltar o dedo)
  function conferir(t) {
    const f = feitas();
    const cob = (n, clip) => cobertura(atend, n, clip);
    switch (t.id) {
      case 'sabonete': { const c = cob('espuma'); if (c >= 0.3) est.sujo = true; if (c >= 0.5) registrar('p.espuma'); else if (c > 0.05) textoDica(`Espuma em ${Math.round(c * 100)}% do rosto. Continue!`, 1600); break; }
      case 'agua': if (est.sujo && cob('espuma') < 0.1 && cob('esfol') < 0.1) { est.sujo = false; registrar('p.enxaguar'); } else if (!est.sujo && !f.has('p.espuma')) textoDica('Primeiro o sabonete, depois a água!', 2000); break;
      case 'esfoliante': if (cob('esfol') >= 0.45) { est.sujo = true; registrar('p.esfoliar'); } break;
      case 'mascara': if (cob('mascara') >= 0.55) {
        est.temMascara = true;
        if (!look.pele.mascaras.includes(est.mascaraTipo)) look.pele.mascaras = [...look.pele.mascaras, est.mascaraTipo];
        if (est.mascaraTipo === 'pepino' && !est.pepino) { est.pepino = true; somSalao('ploc'); }
        registrar('p.mascara');
        if (atend.log.filter((x) => x === 'p.mascara').length === 1) textoDica('Que relaxante! 😌 Depois tire a máscara com a toalha.', 3200);
      } break;
      case 'toalha': if (est.temMascara && cob('mascara') < 0.08) { est.temMascara = false; est.pepino = false; registrar('p.tirarMascara'); } if (est.sujo && cob('espuma') < 0.1 && cob('esfol') < 0.1 && !f.has('p.enxaguar')) { est.sujo = false; registrar('p.enxaguar'); } break;
      case 'hidratante': if (cob('hidra') >= 0.5) registrar('p.hidratante'); break;
      case 'xampu': { const c = cob('espumaC'); if (c >= 0.25) est.cabSujo = true; if (c >= 0.45) registrar('c.xampu'); break; }
      case 'chuveirinho': {
        if (est.cabSujo && cob('espumaC') < 0.1 && cob('creme') < 0.1) { est.cabSujo = false; registrar('c.enxaguar'); }
        if (est.tintaPendente) {
          if (!est.tintaEsperada) textoDica('Espere a tinta agir primeiro ⏳ (toque no relógio)', 2600);
          else if (acum >= 520) enxaguarTinta();
        }
        break;
      }
      case 'condicionador': if (cob('creme') >= 0.45) { est.cabSujo = true; registrar('c.condicionador'); } break;
      case 'secador': if (acum >= 650) { acum = 0; if (est.molhadoCab) { est.molhadoCab = false; flash = 0.2; } registrar('c.secar'); } break;
      case 'escova': if (acum >= 560) { acum = 0; registrar('c.escovar'); } break;
      case 'tinta': if (sel.modoTinta === 'tudo') { const c = cob('tinta'); if (c >= 0.15) registrar('c.pintar', { silencio: f.has('c.pintar') }); if (c > 0.02 && c < 0.9) textoDica(`Tinta em ${Math.round(c * 100)}% do cabelo. Depois toque no ⏳ relógio.`, 1800); } break;
      case 'primer': if (cob('primer') >= 0.45) registrar('m.primer'); break;
      case 'baseMaq': { const c = cob('base'); if (c >= 0.5) { look.maq.base = est.baseUsada; registrar('m.base'); } break; }
      case 'corretivo': if (cob('corretivo', 'olheiras') >= 0.35) registrar('m.corretivo'); break;
      case 'blush': if (cob('blush', 'bochechas') >= 0.3) { look.maq.blush = est.blushUsado; registrar('m.blush'); } break;
      case 'sombra': if (cob('sombra', 'palpebras') >= 0.25) { look.maq.sombras = [...(est.sombrasUsadas ?? [])]; registrar('m.sombra'); } break;
      case 'iluminador': if (cob('ilum') >= 0.06) registrar('m.iluminador'); break;
      case 'batom': if (cob('batom', 'labios') >= 0.5) { look.maq.batom = est.batomUsado; registrar('m.batom'); } else textoDica(`Batom em ${Math.round(cob('batom', 'labios') * 100)}% da boca`, 1400); break;
      case 'borracha': {
        if (cob('batom', 'labios') < 0.2) look.maq.batom = null;
        if (cob('blush', 'bochechas') < 0.12) look.maq.blush = null;
        if (cob('sombra', 'palpebras') < 0.08) { look.maq.sombras = []; est.sombrasUsadas = []; }
        if (cob('base') < 0.2) look.maq.base = null;
        look.maq.pinturinhas = [...new Set((est.estampas ?? []).filter((e) => e.id !== 'brilho').map((e) => e.id))];
        look.maq.brilho = (est.estampas ?? []).some((e) => e.id === 'brilho');
        redesenharArte();
        ao.mudou?.();
        break;
      }
      default: break;
    }
    if (estacao === 'unhas') conferirUnhas(t);
  }

  function pintarTudo() {
    const it = S.porId(S.TINTAS, sel.tinta);
    const L = camada(atend, 'tinta');
    const g = A.geometria(look);
    L.usada = true;
    L.ctx.save(); L.ctx.fillStyle = A.preenchimento(L.ctx, it, g.cabelo.caixa); L.ctx.fillRect(-20, -20, A.LW + 40, A.LH + 40); L.ctx.restore();
    if (it.efeito === 'glitter' || it.efeito === 'galaxia') { L.ctx.save(); A.faiscas(L.ctx, g.cabelo.caixa, 50, 3, 'rgba(255,255,255,.9)', 1.4); L.ctx.restore(); }
    est.tintaCor = it.id; est.tintaPendente = true; est.tintaEsperada = false;
    somSalao('pincel'); vibrar(10);
    registrar('c.pintar', { silencio: feitas().has('c.pintar') });
    textoDica('Agora toque no ⏳ relógio para esperar a tinta agir.', 2600);
  }

  function comecarEspera() {
    if (espera) return;
    espera = { t: 0, dur: calmo ? 1.2 : 3 };
    somSalao('tic');
    textoDica('Esperando a tinta agir… ⏳');
  }

  function enxaguarTinta() {
    acum = 0;
    const L = atend.camadas.get('tinta');
    const c = L?.usada ? cobertura(atend, 'tinta') : 0;
    if (c >= 0.4 && est.tintaCor) {
      look.cabelo.cor = est.tintaCor;
      look.cabelo.mechas = [];
      look.cabelo.ombre = null;
      L.ctx.save(); L.ctx.setTransform(1, 0, 0, 1, 0, 0); L.ctx.clearRect(0, 0, L.cv.width, L.cv.height); L.ctx.restore(); L.usada = false;
    }
    if (est.mechasPend.length) { look.cabelo.mechas = [...look.cabelo.mechas, ...est.mechasPend].slice(-12); est.mechasPend = []; }
    if (est.ombrePend) { look.cabelo.ombre = est.ombrePend; est.ombrePend = null; }
    est.tintaPendente = false; est.tintaEsperada = false;
    est.molhadoCab = true;
    somSalao('uau'); flash = 0.5;
    brilhos(200, 200, 24, 140);
    registrar('c.enxaguarTinta');
    alegrar(2);
    textoDica(look.cabelo.cor === 'arcoiris' ? 'Cabelo arco-íris! 🌈 Agora seque com o secador.' : 'Que cor linda! Agora seque com o secador. 💨', 3000);
  }

  function tocar(t, p) {
    const g = estacao === 'unhas' ? null : A.geometria(look);
    if (estacao === 'unhas') return tocarUnhas(t, p);
    switch (t.id) {
      case 'cotonete': {
        const i = est.cravos.findIndex((k) => Math.hypot(k.x - p.x, k.y - p.y) < 22);
        if (i >= 0) {
          const k = est.cravos.splice(i, 1)[0];
          somSalao('plim'); vibrar(8); brilhos(k.x, k.y, 6, 14);
          if (!est.cravos.length) registrar('p.cravos');
          else textoDica(`Faltam ${est.cravos.length} pontinhos`, 1200);
        } else if (est.cravos.length) textoDica('Toque bem em cima dos pontinhos marrons', 1500);
        break;
      }
      case 'tonico': {
        if (!dentroDe('rosto', p)) return;
        somSalao('borrifo'); vibrar(6);
        if (!calmo) for (let k = 0; k < 18; k++) parts.push({ tipo: 'nevoa', x: p.x + (Math.random() - 0.5) * 70, y: p.y + (Math.random() - 0.5) * 50, vx: 0, vy: 10, t: 0, vida: 0.7 + Math.random() * 0.4, r: 2 + Math.random() * 3 });
        est.tonico = (est.tonico ?? 0) + 1;
        if (est.tonico >= 3) registrar('p.tonico'); else textoDica(`Borrifou ${est.tonico} de 3`, 1000);
        break;
      }
      case 'toalhaQ': if (dentroDe('cabelo', p) || dentroDe('rosto', p)) { toalhaQ = calmo ? 1 : 1.8; somSalao('toalha'); vibrar(10); textoDica('Toalha quentinha… relaxando 😌', 1800); } break;
      case 'tesoura': {
        if (!dentroDe('cabelo', p)) return;
        const antes = look.cabelo.comp;
        somSalao('tesoura'); vibrar(12);
        const corC = S.corDoCabelo(look);
        if (!calmo) for (let k = 0; k < 10; k++) parts.push({ tipo: 'fio', x: p.x + (Math.random() - 0.5) * 80, y: Math.max(p.y, 300) + Math.random() * 40, vx: (Math.random() - 0.5) * 40, vy: 40 + Math.random() * 60, t: 0, vida: 1.4, r: 6 + Math.random() * 6, rot: Math.random() * 3, cor: corC });
        if (sel.comp !== antes && S.podeComprimento(antes, sel.comp)) {
          look.cabelo.comp = sel.comp;
          if (!S.penteadoCabe(look.cabelo.penteado, look.cabelo.comp)) look.cabelo.penteado = 'solto';
          textoDica(`Cabelo ${S.NOMES_COMP[sel.comp]}! ✂️`, 1800);
          mostrarOpcoes();
        } else textoDica('Aparou as pontinhas ✂️', 1400);
        registrar('c.cortar');
        break;
      }
      case 'tinta': {
        if (sel.modoTinta === 'tudo') return;
        if (!dentroDe('cabelo', p)) return;
        const it = S.porId(S.TINTAS, sel.tinta);
        if (sel.modoTinta === 'mechas') {
          const cx = g.cabelo.caixa;
          const x = Math.max(-1, Math.min(1, ((p.x - cx.x0) / (cx.x1 - cx.x0)) * 2 - 1));
          if (est.mechasPend.some((m) => Math.abs(m.x - x) < 0.08)) return;
          if (est.mechasPend.length >= 10) { textoDica('Já tem bastante mecha! Agora espere a tinta ⏳', 1800); return; }
          est.mechasPend.push({ x: +x.toFixed(3), cor: it.id });
          somSalao('toalha'); vibrar(6);
          textoDica(`${est.mechasPend.length} ${est.mechasPend.length === 1 ? 'mecha' : 'mechas'} no papel-alumínio. Depois, ⏳ esperar.`, 1800);
        } else {
          est.ombrePend = it.id;
          somSalao('pincel'); vibrar(6);
          textoDica('Pontas pintadas! Agora toque no ⏳ relógio.', 1800);
        }
        est.tintaPendente = true; est.tintaEsperada = false;
        registrar('c.pintar', { silencio: feitas().has('c.pintar') });
        break;
      }
      case 'relogio': if (est.tintaPendente && !est.tintaEsperada) comecarEspera(); else if (!est.tintaPendente) textoDica('Primeiro pinte o cabelo com a 🎨 Pintura.', 1800); else textoDica('A tinta já agiu! Enxágue com o chuveirinho 🚿', 1800); break;
      case 'penteado': {
        if (!dentroDe('cabelo', p) && !dentroDe('rosto', p)) return;
        if (!S.penteadoCabe(sel.penteado, look.cabelo.comp)) { ctl.som('erro'); textoDica('Esse penteado precisa de cabelo médio ou longo.'); return; }
        look.cabelo.penteado = sel.penteado;
        somSalao(sel.penteado === 'liso' ? 'chapinha' : sel.penteado === 'cachos' ? 'boing' : 'plim'); vibrar(12);
        brilhos(200, 180, 18, 120); flash = 0.25;
        registrar('c.penteado');
        if (est.molhadoCab) textoDica('Dica: seque o cabelo antes do penteado! 💨', 2400);
        break;
      }
      case 'acessorio': {
        if (!dentroDe('cabelo', p) && !dentroDe('rosto', p)) return;
        look.cabelo.acessorio = sel.acessorio;
        somSalao('ploc'); vibrar(10); brilhos(p.x, p.y, 8, 30);
        registrar('c.acessorio');
        break;
      }
      case 'delineador': case 'rimel': case 'cilios': {
        if (!g.olhos.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 44)) { textoDica('Toque bem nos olhos', 1200); return; }
        look.maq[t.id] = true;
        somSalao(t.id === 'cilios' ? 'ploc' : 'pincel'); vibrar(8);
        brilhos(200, 254, 6, 50);
        registrar(t.etapa);
        break;
      }
      case 'gloss': if (Math.hypot(p.x - 200, p.y - 328) < 40) { look.maq.gloss = true; somSalao('plim'); vibrar(8); registrar('m.gloss'); } else textoDica('Toque na boca', 1200); break;
      case 'brilho': case 'pinturinha': {
        if (!dentroDe('rosto', p)) return;
        const id = t.id === 'brilho' ? 'brilho' : sel.pinturinha;
        est.estampas = [...(est.estampas ?? []), { id, x: p.x, y: p.y }].slice(-30);
        redesenharArte();
        somSalao(t.id === 'brilho' ? 'plim' : 'carimbo'); vibrar(8);
        if (t.id === 'brilho') { est.brilhos = (est.brilhos ?? 0) + 1; brilhos(p.x, p.y, 6, 26); look.maq.brilho = true; registrar('m.brilho', { silencio: est.brilhos > 1 }); }
        else { look.maq.pinturinhas = [...new Set([...look.maq.pinturinhas, id])].slice(-6); registrar('m.pinturinha'); }
        break;
      }
      default: break;
    }
  }
  function redesenharArte() {
    const L = camada(atend, 'arte');
    L.ctx.save(); L.ctx.setTransform(1, 0, 0, 1, 0, 0); L.ctx.clearRect(0, 0, L.cv.width, L.cv.height); L.ctx.restore();
    for (const e of est.estampas ?? []) {
      if (e.id === 'brilho') { L.ctx.save(); A.faiscas(L.ctx, { x0: e.x - 22, y0: e.y - 16, x1: e.x + 22, y1: e.y + 16 }, 8, Math.round(e.x * 7 + e.y), 'rgba(255,255,255,.95)', 1.3); A.faiscas(L.ctx, { x0: e.x - 18, y0: e.y - 12, x1: e.x + 18, y1: e.y + 12 }, 5, Math.round(e.y * 3), 'rgba(255,215,90,.95)', 1.1); L.ctx.restore(); }
      else A.desenharPinturinha(L.ctx, e.id, e.x, e.y, 1);
    }
    L.usada = (est.estampas ?? []).length > 0;
  }

  // ---------- unhas ----------
  const unhasAtuais = () => (est.pes ? atend.unhas.pes : atend.unhas.maos);
  const geoMao = () => A.geometriaMao(!!est.pes, cliente.tipo !== 'pessoa');
  function unhaEm(p) {
    const g = geoMao(); const lst = unhasAtuais();
    let melhor = -1; let dm = Infinity;
    g.unhas.forEach((u, i) => {
      const [uu, vv] = A.pontoNaUnha(u, p.x, p.y);
      const d = Math.hypot(uu, vv * 0.85);
      if (Math.abs(uu) < 1.45 && vv > -1.6 && vv < 1.5 && d < dm) { dm = d; melhor = i; }
    });
    return melhor >= 0 ? { i: melhor, st: lst[melhor], u: g.unhas[melhor], local: A.pontoNaUnha(g.unhas[melhor], p.x, p.y) } : null;
  }
  const alvosDaUnha = (i) => (est.iguais !== false ? unhasAtuais().map((st, k) => ({ st, k })) : [{ st: unhasAtuais()[i], k: i }]);
  let ultUnha = null;
  function esfregarUnhas(t, a, b) {
    const h = unhaEm(b);
    if (!h) { ultUnha = null; return; }
    const [u1, v1] = h.local;
    const [u0, v0] = ultUnha && ultUnha.i === h.i ? ultUnha.local : [u1, v1];
    ultUnha = h;
    const p0 = A.unhaParaPx(u0, v0); const p1 = A.unhaParaPx(u1, v1);
    const dd = Math.hypot(u1 - u0, v1 - v0) + 0.05;
    for (const { st } of alvosDaUnha(h.i)) {
      if (t.id === 'lixa') { st.lixa += dd * 0.6; if (st.lixa >= 1 && st.formato !== sel.formato) { st.formato = sel.formato; if (st.canvas || st.extra) { /* o desenho acompanha */ } } if (!calmo && Math.random() < 0.3) parts.push({ tipo: 'po', x: b.x + (Math.random() - 0.5) * 16, y: b.y - 10, vx: (Math.random() - 0.5) * 50, vy: 40, t: 0, vida: 0.6, r: 2 }); }
      else if (t.id === 'cuticula') st.cuticula = Math.max(0, st.cuticula - dd * 0.5);
      else if (t.id === 'base') st.base = Math.min(1, st.base + dd * 0.35);
      else if (t.id === 'topcoat') { st.topo = Math.min(1, st.topo + dd * 0.35); if (st.topo >= 0.6) { st.brilho = true; st.molhado = true; } }
      else if (t.id === 'esmalte') {
        const it = S.porId(S.ESMALTES, sel.esmalte);
        const c = canvasDaUnha(st).getContext('2d');
        if (st.cor && st.cor !== it.id) st.camadas = 1;
        c.save(); c.lineCap = 'round'; c.lineWidth = 26; c.strokeStyle = A.preenchimento(c, it, { x0: 0, y0: 0, x1: A.UNHA_W, y1: A.UNHA_H });
        c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0] + 0.01, p1[1]); c.stroke();
        if (it.efeito === 'glitter') { c.fillStyle = 'rgba(255,255,255,.95)'; for (let k = 0; k < 4; k++) A.estrelinha(c, p1[0] + (Math.random() - 0.5) * 24, p1[1] + (Math.random() - 0.5) * 24, 0.9); }
        if (it.efeito === 'perola') { c.fillStyle = 'rgba(255,220,240,.35)'; c.beginPath(); c.arc(p1[0], p1[1], 8, 0, TAU); c.fill(); }
        c.restore();
        st.cor = it.id; st.camadas = Math.max(1, st.camadas); st.molhado = true;
      } else if (t.id === 'segunda') {
        if (st.cov >= 0.5) { st.seg = (st.seg ?? 0) + dd * 0.4; if (st.seg >= 0.6) st.camadas = 2; st.molhado = true; }
      }
    }
  }
  function conferirUnhas(t) {
    const lst = unhasAtuais();
    for (const st of lst) st.cov = coberturaUnha(st);
    const quantas = (f) => lst.filter(f).length;
    const quase = (f) => quantas(f) >= 4;
    if (t.id === 'lixa' && quase((st) => st.lixa >= 1)) { look.unhas.formato = sel.formato; registrar('u.lixar'); }
    if (t.id === 'cuticula' && quase((st) => st.cuticula <= 0.2)) registrar('u.cuticula');
    if (t.id === 'base' && quase((st) => st.base >= 0.6)) registrar('u.base');
    if (t.id === 'esmalte') {
      atualizarLook();
      if (quase((st) => st.cov >= 0.6)) registrar('u.esmalte');
      else textoDica(`${quantas((st) => st.cov >= 0.6)} de 5 unhas pintadas`, 1400);
    }
    if (t.id === 'segunda') { if (!lst.some((st) => st.cov >= 0.5)) textoDica('Primeiro passe o esmalte!', 1600); else if (quase((st) => st.camadas >= 2)) registrar('u.segunda'); }
    if (t.id === 'topcoat' && quase((st) => st.brilho)) registrar('u.topcoat');
    atualizarLook();
  }
  function tocarUnhas(t, p) {
    if (t.id === 'tigela') {
      est.maoMolhada = calmo ? 1 : 2.2; somSalao('agua'); vibrar(10);
      if (!calmo) for (let k = 0; k < 14; k++) bolha({ x: 140 + Math.random() * 140, y: 300 + Math.random() * 100 });
      registrar('u.molhar');
      return;
    }
    const h = unhaEm(p);
    if (!h) { textoDica('Toque numa unha', 1000); return; }
    const [uu, vv] = h.local;
    if (t.id === 'decoracao') {
      for (const { st } of alvosDaUnha(h.i)) {
        if (sel.decoracao === 'francesinha') {
          const c = canvasDaUnha(st, 'extra').getContext('2d');
          c.save(); c.fillStyle = '#fffdfb'; c.beginPath();
          const [x0, y0] = A.unhaParaPx(-1.3, -1.4); const [x1] = A.unhaParaPx(1.3, -0.55); const [, ym] = A.unhaParaPx(0, -0.55); const [, yb] = A.unhaParaPx(0, -0.85);
          c.moveTo(x0, y0); c.lineTo(x1, y0); c.lineTo(x1, ym); c.quadraticCurveTo(A.UNHA_W / 2, yb, x0, ym); c.closePath(); c.fill(); c.restore();
          look.unhas.franc = true;
        } else {
          const it = S.porId(S.ESMALTES, sel.esmalte);
          const c = canvasDaUnha(st).getContext('2d');
          const gr = c.createLinearGradient(0, 0, 0, A.UNHA_H);
          gr.addColorStop(0, it.cor); gr.addColorStop(0.55, A.misturar(it.cor, '#ffffff', 0.55)); gr.addColorStop(1, '#fff6f4');
          c.fillStyle = gr; c.fillRect(0, 0, A.UNHA_W, A.UNHA_H);
          st.cor = it.id; st.camadas = 2; st.molhado = true;
          look.unhas.degrade = [it.id, 'branco'];
        }
      }
      somSalao('pincel'); vibrar(8); registrar('u.decoracao');
    } else if (t.id === 'carimbo') {
      for (const { st } of alvosDaUnha(h.i)) {
        const c = canvasDaUnha(st, 'extra').getContext('2d');
        const [x, y] = A.unhaParaPx(Math.max(-0.6, Math.min(0.6, uu)), Math.max(-0.6, Math.min(0.7, vv)));
        A.estampa(c, sel.desenho, x, y, 22, st.cor ? S.porId(S.ESMALTES, st.cor).cor : '#ffd4cf');
      }
      look.unhas.desenhos = [...new Set([...look.unhas.desenhos, sel.desenho])].slice(-8);
      somSalao('carimbo'); vibrar(10); registrar('u.desenho');
    } else if (t.id === 'adesivo') {
      const molhada = unhasAtuais().some((st) => st.molhado) && atend.log.includes('u.esmalte');
      for (const { st } of alvosDaUnha(h.i)) { if (st.adesivos.length < 3) st.adesivos.push({ id: sel.adesivo, u: Math.max(-0.5, Math.min(0.5, uu)), v: Math.max(-0.6, Math.min(0.6, vv)) }); }
      look.unhas.adesivos = [...new Set([...look.unhas.adesivos, sel.adesivo])].slice(-8);
      somSalao('ploc'); vibrar(10); registrar('u.adesivo');
      if (molhada) textoDica('Ops! O esmalte ainda estava molhado. Da próxima vez, seque antes 💨', 2800);
    }
  }

  // ---------- segurar (vapor e secar unhas) ----------
  function segurarPasso(t, dt, p) {
    if (t.id === 'vapor') {
      est.vapor = Math.min(1, (est.vapor ?? 0) + dt / 2.2);
      expr = 'relax'; exprAte = relogio + 0.4;
      if (!calmo && Math.random() < 0.5) parts.push({ tipo: 'vapor', x: p.x + (Math.random() - 0.5) * 120, y: p.y + 40, vx: (Math.random() - 0.5) * 10, vy: -40, t: 0, vida: 1.4, r: 10 + Math.random() * 10 });
      if (relogio > somAte) { somAte = relogio + 0.35; somSalao('vapor'); }
      if (est.vapor >= 1 && !feitas().has('p.vapor')) registrar('p.vapor');
      prog.querySelector('.pct').textContent = `vapor ${Math.round(est.vapor * 100)}%`;
    } else if (t.id === 'secarUnha') {
      est.secando = Math.min(1, (est.secando ?? 0) + dt / 2);
      if (!calmo && Math.random() < 0.6) parts.push({ tipo: 'vento', x: 120 + Math.random() * 160, y: 180, vx: (Math.random() - 0.5) * 40, vy: 220, t: 0, vida: 0.5 });
      if (relogio > somAte) { somAte = relogio + 0.25; somSalao('secador'); }
      if (est.secando >= 1) {
        est.secando = 0;
        for (const st of [...atend.unhas.maos, ...atend.unhas.pes]) st.molhado = false;
        brilhos(200, 260, 12, 100);
        registrar('u.secar');
        if (atend.log.filter((x) => x === 'u.secar').length > 1) textoDica('Sequinhas! ✨', 1200);
        segurando = null;
      }
    }
  }

  // ---------- ponteiro ----------
  let ptr = null; // { id, ult (lógico), tela }
  function posTela(ev) { const r = cv.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top, dentro: ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom }; }
  function moverCursor(ev) {
    const r = palco.getBoundingClientRect();
    cursor.hidden = false;
    cursor.style.transform = `translate(${ev.clientX - r.left - 18}px, ${ev.clientY - r.top - 52}px)`;
  }
  function iniciar(ev) {
    if (!ferramenta) { textoDica('Escolha uma ferramenta embaixo 👇', 1800); return; }
    const pt = posTela(ev);
    const p = paraLogico(pt.x, pt.y);
    ptr = { id: ev.pointerId, ult: p };
    ultUnha = null;
    moverCursor(ev);
    if (ferramenta.tipo === 'tocar' || (ferramenta.id === 'tinta' && sel.modoTinta !== 'tudo')) tocar(ferramenta, p);
    else if (ferramenta.tipo === 'segurar') segurando = { p };
    else esfregar(ferramenta, p, p);
  }
  function mover(ev) {
    if (!ptr || ev.pointerId !== ptr.id) return;
    moverCursor(ev);
    const pt = posTela(ev);
    const p = paraLogico(pt.x, pt.y);
    if (ferramenta?.tipo === 'esfregar' && !(ferramenta.id === 'tinta' && sel.modoTinta !== 'tudo')) {
      // eventos juntados pelo navegador: usa todos para o traço sair liso
      const lst = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [];
      if (lst.length > 1) {
        const r = cv.getBoundingClientRect();
        for (const e of lst) { const q = paraLogico(e.clientX - r.left, e.clientY - r.top); esfregar(ferramenta, ptr.ult, q); ptr.ult = q; }
      } else { esfregar(ferramenta, ptr.ult, p); ptr.ult = p; }
      medir2 = true;
    } else if (segurando) segurando.p = p;
    ptr.ult = p;
  }
  let medir2 = false;
  function soltar(ev) {
    if (!ptr || (ev && ev.pointerId !== ptr.id)) return;
    if (ferramenta?.tipo === 'esfregar' && !(ferramenta.id === 'tinta' && sel.modoTinta !== 'tudo')) conferir(ferramenta);
    ptr = null; segurando = null; ultUnha = null;
    cursor.hidden = true;
    if (estacao === 'pele') prog.querySelector('.pct').textContent = `${Math.round(S.brilhoDaPele(atend.log) * 100)}%`;
  }
  cv.addEventListener('pointerdown', (ev) => { ev.preventDefault(); cv.setPointerCapture?.(ev.pointerId); iniciar(ev); });
  cv.addEventListener('pointermove', mover);
  cv.addEventListener('pointerup', soltar);
  cv.addEventListener('pointercancel', soltar);
  // arrastar da bandeja para o cliente
  let arrasto = null;
  function comecarArrasto(ev, t) {
    arrasto = { id: ev.pointerId, t, x0: ev.clientX, y0: ev.clientY, ativo: false };
  }
  const aoMoverDoc = (ev) => {
    if (!arrasto || ev.pointerId !== arrasto.id) return;
    if (!arrasto.ativo && Math.abs(ev.clientY - arrasto.y0) > 24 && Math.abs(ev.clientY - arrasto.y0) > Math.abs(ev.clientX - arrasto.x0)) {
      arrasto.ativo = true;
      escolher(arrasto.t);
    }
    if (!arrasto.ativo) return;
    moverCursor(ev);
    const pt = posTela(ev);
    if (pt.dentro) {
      if (!ptr) iniciar(ev); else mover(ev);
    }
  };
  const aoSoltarDoc = (ev) => { if (arrasto && ev.pointerId === arrasto.id) { if (arrasto.ativo) soltar(ev); arrasto = null; cursor.hidden = true; } };
  document.addEventListener('pointermove', aoMoverDoc);
  document.addEventListener('pointerup', aoSoltarDoc);
  document.addEventListener('pointercancel', aoSoltarDoc);

  voltar.onclick = () => { ctl.som('clique'); sair(); ao.voltar(); };

  // ---------- laço ----------
  function atualizar(dt) {
    relogio += dt;
    flash = Math.max(0, flash - dt * 2);
    if (relogio > exprAte && expr !== 'normal') expr = 'normal';
    if (est.pepino || (segurando && ferramenta?.id === 'vapor')) expr = 'relax';
    proxPiscar -= dt;
    if (proxPiscar <= 0) { piscarAte = relogio + 0.13; proxPiscar = 2.5 + Math.random() * 3; }
    if (segurando && ferramenta) segurarPasso(ferramenta, dt, segurando.p);
    if (espera) {
      espera.t += dt;
      if (Math.floor(espera.t) !== Math.floor(espera.t - dt)) somSalao('tic');
      if (espera.t >= espera.dur) { espera = null; est.tintaEsperada = true; somSalao('sino'); registrar('c.esperar'); textoDica('A tinta agiu! Agora enxágue com o 🚿 chuveirinho.', 3000); }
    }
    if (toalhaQ > 0) { toalhaQ -= dt; if (!calmo && Math.random() < 0.15) parts.push({ tipo: 'vapor', x: 160 + Math.random() * 80, y: 90, vx: 0, vy: -30, t: 0, vida: 1, r: 8 }); if (toalhaQ <= 0) registrar('c.toalha'); }
    if (est.maoMolhada > 0) est.maoMolhada -= dt;
    // o cabelo balança com o secador e volta devagar
    balancoV += -balanco * 18 * dt; balancoV *= Math.pow(0.08, dt); balanco += balancoV * dt * 6; balanco = Math.max(-1.2, Math.min(1.2, balanco));
    for (const p of parts) {
      p.t += dt;
      if (p.t < 0) continue;
      p.x += (p.vx ?? 0) * dt; p.y += (p.vy ?? 0) * dt;
      if (p.tipo === 'gota' || p.tipo === 'fio' || p.tipo === 'po') p.vy += 500 * dt;
    }
    for (let k = parts.length - 1; k >= 0; k--) if (parts[k].t >= parts[k].vida) parts.splice(k, 1);
    if (parts.length > 260) parts.splice(0, parts.length - 260);
  }
  const vivoApp = ctl.ativa();
  let ligado = true;
  let raf = 0; let ultimo = 0;
  const medidas = [];
  function laco(agora) {
    if (!ligado || !vivoApp()) { sair(); return; }
    const dt = Math.min(0.05, ultimo ? (agora - ultimo) / 1000 : 0.016);
    if (demo && ultimo && medir2) { medidas.push(agora - ultimo); if (medidas.length > 600) medidas.shift(); }
    medir2 = false;
    ultimo = agora;
    atualizar(dt);
    desenhar();
    raf = requestAnimationFrame(laco);
  }
  const aoMudar = () => { if (Math.abs((palco.clientWidth || W) - W) < 2 && Math.abs(innerHeight - (aoMudar.h ?? innerHeight)) < 120) return; aoMudar.h = innerHeight; medir(); };
  window.addEventListener('resize', aoMudar);
  const aoTema = () => { fundoCache = null; };
  escuroTema.addEventListener?.('change', aoTema);
  function sair() {
    if (!ligado) return;
    ligado = false; cancelAnimationFrame(raf); clearTimeout(tDica);
    window.removeEventListener('resize', aoMudar);
    escuroTema.removeEventListener?.('change', aoTema);
    document.removeEventListener('pointermove', aoMoverDoc);
    document.removeEventListener('pointerup', aoSoltarDoc);
    document.removeEventListener('pointercancel', aoSoltarDoc);
  }

  if (demo) {
    Object.assign(demo, {
      estacao,
      estado: () => ({ log: [...atend.log], look: JSON.parse(JSON.stringify(look)), est: { tintaPendente: est.tintaPendente, tintaEsperada: est.tintaEsperada, cravos: est.cravos.length, mechas: est.mechasPend.length } }),
      quadros: () => medidas.splice(0),
      tela: (lx, ly) => { const r = cv.getBoundingClientRect(); const q = paraTela(lx, ly); return { x: r.left + q.x, y: r.top + q.y }; },
      unha: (i) => { const u = geoMao().unhas[i]; const r = cv.getBoundingClientRect(); const q = paraTela(u.cx, u.cy); return { x: r.left + q.x, y: r.top + q.y, hw: u.hw * s, hh: u.hh * s, ang: u.ang }; },
      cravos: () => est.cravos.map((k) => { const r = cv.getBoundingClientRect(); const q = paraTela(k.x, k.y); return { x: r.left + q.x, y: r.top + q.y }; }),
      escala: () => s,
    });
  }

  // começa
  medir();
  montarExtras();
  atualizarBandeja();
  atualizarProgresso();
  mostrarOpcoes();
  if (innerHeight < 560) requestAnimationFrame(() => palco.scrollIntoView({ block: 'start', behavior: 'instant' }));
  // de novo depois que a bandeja ganhou tamanho
  requestAnimationFrame(() => { medir(); });
  const primeira = {
    pele: 'Comece com o sabonete! Escolha uma ferramenta e esfregue no rosto.',
    cabelo: 'Lave, trate, pinte e penteie! Escolha uma ferramenta embaixo.',
    unhas: 'Escolha uma ferramenta e passe nas unhas. 💅',
    maq: feitas().has('p.enxaguar') || cliente.tipo !== 'pessoa' ? 'Hora da maquiagem! Comece pelo primer.' : 'Dica: limpe a pele antes da maquiagem (estação Pele)! 🧖',
  }[estacao];
  textoDica(primeira, 4200);
  raf = requestAnimationFrame(laco);
  return sair;
}
