export function el(tag, classe, conteudo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (conteudo !== undefined) e.innerHTML = conteudo;
  return e;
}

export function svgEl(tag, attrs = {}) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

export const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

export function formatarTempo(seg) {
  const s = Math.max(0, Math.round(seg));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

export const SVG_X = '<svg viewBox="0 0 10 10"><path d="M2 2 8 8M8 2 2 8" stroke="var(--vermelho)" stroke-width="1.6" stroke-linecap="round"/></svg>';
export const SVG_O = '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="3.2" fill="none" stroke="var(--azul)" stroke-width="1.6"/></svg>';
export const COROA = '<svg viewBox="0 0 24 24"><path d="M3 18h18l-1.5-10-4.5 4-3-7-3 7-4.5-4z"/></svg>';

// Faz a peça que já está na casa final parecer sair da origem e passar pelas casas do caminho.
// `casas` é a lista de elementos do tabuleiro; `caminho` vai da origem ao destino.
export function deslizar(casas, caminho, ms, seletor = '.pc, .pedra') {
  const destino = casas[caminho[caminho.length - 1]];
  const peca = destino?.querySelector(seletor);
  if (!peca || !peca.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rd = destino.getBoundingClientRect();
  const quadros = caminho.map((i) => {
    const r = casas[i].getBoundingClientRect();
    return { transform: `translate(${r.left - rd.left}px, ${r.top - rd.top}px) scale(${i === caminho[0] ? 1 : 1.12})` };
  });
  quadros[quadros.length - 1] = { transform: 'translate(0, 0) scale(1)' };
  destino.style.zIndex = '4';
  peca.style.zIndex = '4';
  const anim = peca.animate(quadros, { duration: ms, easing: 'cubic-bezier(.35, .1, .25, 1)' });
  anim.onfinish = anim.oncancel = () => { destino.style.zIndex = ''; };
}

// Moeda dourada desenhada (o emoji de moeda aparece cinza no iPhone). Use em HTML; em texto puro fica o emoji.
export const MOEDA = '<svg class="moeda-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#f2b81f"/><circle cx="12" cy="12" r="8" fill="#ffd54a" stroke="#e0a210" stroke-width="1.2"/><path d="M12 7.2l1.4 2.9 3.2.4-2.3 2.2.6 3.2L12 14.4l-2.9 1.5.6-3.2-2.3-2.2 3.2-.4z" fill="#f2b81f"/><ellipse cx="8.6" cy="8" rx="2.2" ry="1.2" fill="#fff6c8" opacity=".8" transform="rotate(-35 8.6 8)"/></svg><span class="sr-only">moedas</span>';
