// Tela do Guardiões da Serra: as fases, a mira com o dedo, a luneta e o resultado.
import { el, MOEDA } from '../comum.js';
import { prefs, guardar } from '../dados.js';
import * as S from '../serra.js';
import * as voz from '../voz.js';

export const INFO = {
  id: 'serra', nome: 'Guardiões da Serra', descricao: 'Pare os robôs com bolas de neve e proteja a vila', solo: true, semNivel: true, rotuloNovo: '▶ Próxima fase',
  regras: [
    'Robôs atrapalhados descem a serra para apagar as cinco luzes da vila. Você fica no mirante com o lançador de bolas de neve. Quem leva a bolada vira boneco de neve; ninguém se machuca.',
    'Arraste o dedo pela tela para mirar. O botão 🔭 aproxima a vista: toque uma vez para 4× e outra para 9×.',
    'Segure o botão LANÇAR para firmar a mão, porque a mira balança um pouquinho, e solte para lançar. Para desistir, leve o dedo para fora do botão antes de soltar.',
    'A bola demora a chegar, cai no caminho e o vento a empurra. O círculo amarelo já faz essa conta: ponha o círculo em cima do robô. Verde quer dizer que vai acertar.',
    'Desligue o círculo na tela inicial para jogar só no olho: cada fase vencida assim paga 5 moedas a mais.',
    'O Caminhante para de vez em quando. O Ligeirinho corre em zigue-zague. O Casca-dura aguenta dois acertos. O Zumbidinho vem voando. Na luz vermelha, qualquer um desses desliga na hora.',
    'O Trambolhão é o chefão das fases 14 e 20. Cada bolada tira 1 ponto da barra dele, e na luz vermelha tira 2. Quando ele levanta a tampa de panela, só a luz vermelha vale.',
    'São 20 fases em três partes: a Serra nevada, o Vale da Neblina e a Nevasca à noite. Quando há rajadas, o vento muda durante a fase.',
    'Na Oficina, troque moedas por melhorias: lançador mais rápido, mão mais firme, bola maior e um gerador que reacende a primeira luz apagada.',
    'Na névoa, procure as luzes vermelhas. As setas vermelhas na beira da tela mostram robôs fora da vista.',
    'Vencer com as cinco luzes acesas e acertar metade das bolas dá 3 estrelas. Com quatro luzes, 2 estrelas.',
    'No computador: mouse ou setas para mirar, espaço para lançar e Z para a luneta.',
  ],
};
export const ICONE = '<svg viewBox="0 0 12 12"><defs><linearGradient id="sr-ic" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f7fc4"/><stop offset="1" stop-color="#cfe2f2"/></linearGradient></defs><rect width="12" height="12" rx="2.400" fill="url(#sr-ic)"/><path d="M0 8L3.200 3 5.500 6 8 2l4 5.500V9.600A2.400 2.400 0 0 1 9.600 12H2.400A2.400 2.400 0 0 1 0 9.600Z" fill="#5d7086"/><path d="M3.200 3L2 4.900l1.200-.4 1 .5.400-.2ZM8 2L6.700 4l1.200-.3 1.200.5.500-.1Z" fill="#fff"/><path d="M0 9.500Q3 8 6 9t6-.6v1.200A2.400 2.400 0 0 1 9.600 12H2.400A2.400 2.400 0 0 1 0 9.600Z" fill="#f2f6fc"/><g transform="translate(6 7.300)"><rect x="-1.300" y="-.2" width="2.600" height="2" rx=".8" fill="#3f8fb5"/><rect x="-1" y="-1.900" width="2" height="1.600" rx=".7" fill="#3f8fb5"/><rect x="-.8" y="-1.500" width="1.600" height=".8" rx=".4" fill="#1c2630"/><circle cx="-.35" cy="-1.100" r=".22" fill="#fff"/><circle cx=".35" cy="-1.100" r=".22" fill="#fff"/><circle cy="-2.300" r=".4" fill="#ff3a26"/><path d="M-.6 1.800v.9M.6 1.800v.9" stroke="#2b3640" stroke-width=".5"/></g></svg>';
const dados = () => (prefs.serra = S.normalizarDados(prefs.serra)); const soma = (d) => d.estrelas.reduce((a, b) => a + b, 0); const TOTAL = S.FASES.length * 3;
export function resumo() {
  const d = S.normalizarDados(prefs.serra); const e = soma(d);
  return { cartao: e ? `<b>${e}</b> de ${TOTAL} ★ · ${d.robos} robôs` : 'Novo! Proteja a vila', placar: `<span class="lado"><span class="avatar voce">❄️</span>Estrelas <span class="num">${e}</span></span><span class="x">·</span><span class="lado">Robôs <span class="num">${d.robos}</span></span>`, painel: { valor: String(e), rotulo: 'estrelas', sub: `${d.robos} robôs viraram boneco de neve` } };
}
const HEROI = `<svg viewBox="0 0 320 150" aria-hidden="true"><defs><linearGradient id="sr-ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6fb8"/><stop offset=".75" stop-color="#bcd9ee"/><stop offset="1" stop-color="#f3e4cf"/></linearGradient></defs><rect width="320" height="150" fill="url(#sr-ceu)"/><path d="M0 104L46 44 78 78 128 20 176 82 214 42 258 88 292 58 320 86V150H0Z" fill="#6c8199"/><path d="M46 44L30 65l12-4 9 7 10-6ZM128 20L104 48l15-5 10 9 12-8 9 3ZM214 42l-18 21 13-4 8 6 13-7ZM292 58l-14 13 10-2 6 4 10-4Z" fill="#fff"/><path d="M0 112Q70 80 150 104T320 92V150H0Z" fill="#dfe9f5"/><path d="M0 130Q90 104 190 126T320 116V150H0Z" fill="#f7faff"/>
<g fill="#39594d"><path d="M20 118l9-26 9 26ZM42 124l7-20 7 20ZM276 112l9-27 9 27ZM298 118l8-22 8 22Z"/></g><g><rect x="226" y="104" width="24" height="16" fill="#a8674a"/><path d="M222 106l16-13 16 13Z" fill="#fff"/><rect x="231" y="109" width="5" height="6" fill="#ffd27a"/><rect x="241" y="109" width="5" height="6" fill="#ffd27a"/></g>
<g transform="translate(132 88)"><rect x="-13" y="-4" width="26" height="22" rx="9" fill="#3f8fb5"/><rect x="-10" y="-23" width="20" height="17" rx="8" fill="#3f8fb5"/><rect x="-8" y="-19" width="16" height="9" rx="4.500" fill="#1c2630"/><circle cx="-3.500" cy="-14.500" r="2.400" fill="#fff"/><circle cx="3.500" cy="-14.500" r="2.400" fill="#fff"/><path d="M-9-6H9" stroke="#d8572e" stroke-width="4" stroke-linecap="round"/><circle cy="-28" r="4" fill="#ff3a26"/><circle cy="-28" r="9" fill="#ff3a26" opacity=".25"/><path d="M-6 18v10M6 18v10" stroke="#2b3640" stroke-width="4"/><path d="M-13 2l-9-8M13 2l9 7" stroke="#2b3640" stroke-width="4" stroke-linecap="round"/></g>
<g transform="translate(74 108)"><circle r="12" cy="8" fill="#fff"/><circle r="8.500" cy="-8" fill="#fff"/><circle r="6" cy="-20" fill="#fff"/><path d="M0-20l10 2-10 1Z" fill="#e8772a"/><path d="M-6-13H7" stroke="#c8372d" stroke-width="3"/><circle cx="-2" cy="-22" r="1" fill="#222"/><circle cx="3" cy="-22" r="1" fill="#222"/></g><circle cx="176" cy="60" r="6" fill="#fff"/><path d="M184 57q20-6 44 0" stroke="#fff" stroke-width="2" fill="none" stroke-dasharray="4 5"/></svg>`;
const est = (n) => [0, 1, 2].map((i) => `<span>${i < n ? '★' : '☆'}</span>`).join('');

export function montar(area, ctl) {
  const raiz = el('div', 'navio serra'); const inicio = el('div'); const palco = el('div', 'nv-palco sr-palco'); palco.hidden = true; raiz.append(inicio, palco); area.append(raiz);
  palco.innerHTML = `<canvas class="nv-3d" role="img" aria-label="Serra nevada vista do mirante"></canvas><div class="sr-luneta" aria-hidden="true"></div><div class="sr-cruz" aria-hidden="true"></div><div class="sr-aro" aria-hidden="true" hidden></div><div class="sr-marcas" aria-hidden="true"></div>
    <div class="nv-topo"><button class="botao-icone" data-sair aria-label="Sair">‹</button><div class="nv-pil" data-luzes></div><div class="nv-pil" data-robos style="margin-right:auto"></div><div class="nv-pil" data-vento></div><button class="botao-icone" data-pausa aria-label="Pausar">Ⅱ</button></div>
    <div class="sr-chefe" data-chefe hidden><b>Trambolhão</b><i></i></div><div class="nv-msg" role="status" aria-live="polite"></div>
    <div data-ctl hidden><button class="sr-zoom" data-zoom aria-label="Luneta">🔭<b>1×</b></button><button class="sr-lancar" data-lancar><i></i><span>LANÇAR</span></button></div><div class="nv-camada" data-camada hidden></div>`;
  const $ = (q) => palco.querySelector(q); let tela = $('.nv-3d'); const camada = $('[data-camada]'); const msgEl = $('.nv-msg'); const bL = $('[data-lancar]'); const aro = $('.sr-aro'); const marcas = $('.sr-marcas'); const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cena = null; let som = null; let E = null; let fase = 'fora'; let geracao = 0; let rodando = false; let pausado = false; let ant = 0; let t = 0; let zoom = 1; const ang = { giro: 0, alto: -0.1 }; const teclas = new Set(); let firme = null; let folego = 1; let atrasos = []; let msgAte = 0; let hudAte = 0; let ultimaFala = -9; let erros = 0; let ditos = new Set(); let V = null; let W = 1; let H = 1; let olhar = null; let confirma = null; let msgOf = ''; let pisou = 0;

  function desenharInicio() {
    const d = dados(); const prox = S.FASES.findIndex((_, k) => !d.estrelas[k]);
    inicio.innerHTML = `<div class="nv-heroi">${HEROI}</div><div class="nv-fichas"><span>⭐ <b>${soma(d)}</b> de ${TOTAL}</span><span>🤖 <b>${d.robos}</b> robôs</span><span>${MOEDA} <b>${(prefs.carteira?.moedas ?? 0).toLocaleString('pt-BR')}</b></span></div>${S.CAPITULOS.map((c) => `<h3 class="nv-t">${c.nome}</h3><div class="sr-fases">${S.FASES.slice(c.de, c.ate).map((f, i) => { const k = c.de + i; const ok = S.liberada(d, k); return `<button data-fase="${k}"${ok ? '' : ' disabled'}${k === prox ? ' class="prox"' : ''} aria-label="Fase ${k + 1}, ${f.nome}${ok ? `, ${d.estrelas[k]} estrelas` : ', fechada'}"><b>${ok ? k + 1 : '🔒'}</b><span>${f.vidaChefe ? '👑 ' : ''}${f.nome}</span><i>${est(d.estrelas[k])}</i></button>`; }).join('')}</div>`).join('')}
      <h3 class="nv-t">🔧 Oficina</h3><div class="sr-oficina">${msgOf ? `<p class="nv-aviso" role="status">${msgOf}</p>` : ''}${S.MELHORIAS.map((m) => { const n = d.melhorias[m.id]; const p = S.precoDe(d, m.id); return `<div class="nv-cq ok"><i>${m.icone}</i><span><b>${m.nome} <em aria-label="nível ${n} de ${m.precos.length}">${m.precos.map((_, i) => (i < n ? '●' : '○')).join('')}</em></b><small>${m.textos[Math.min(n, m.precos.length - 1)]}</small></span>${p === null ? '<span class="pg">✓ Completo</span>' : `<button class="nv-compra" data-mel="${m.id}" aria-label="Comprar ${m.nome} por ${p} moedas">${confirma === m.id ? 'Confirmar?' : `${p} ${MOEDA}`}</button>`}</div>`; }).join('')}</div>
      <button class="sr-ajuda" role="switch" aria-checked="${d.ajuda}" data-ajuda><i></i><span><b>Círculo de ajuda na mira</b><small>${d.ajuda ? 'Mostra onde a bola vai chegar.' : 'Desligado: cada fase vencida paga 5 moedas a mais.'}</small></span></button>`;
    for (const b of inicio.querySelectorAll('[data-mel]')) b.onclick = () => comprar(b.dataset.mel);
    for (const b of inicio.querySelectorAll('[data-fase]')) b.onclick = () => { ctl.som('clique'); entrar(Number(b.dataset.fase)); }; inicio.querySelector('[data-ajuda]').onclick = () => { ctl.som('clique'); d.ajuda = !d.ajuda; guardar(); desenharInicio(); };
  }
  function comprar(id) { // o segundo toque confirma
    const d = dados(); const p = S.precoDe(d, id); const tenho = prefs.carteira?.moedas ?? 0; const m = S.MELHORIAS.find((q) => q.id === id); if (p === null) return;
    if (tenho < p) { confirma = null; msgOf = `Faltam ${p - tenho} moedas para ${m.nome}. Vença mais fases!`; ctl.som('erro'); }
    else if (confirma !== id) { confirma = id; msgOf = `${m.nome} custa ${p} moedas. Toque de novo para comprar.`; ctl.som('clique'); }
    else { S.comprar(d, id, tenho); prefs.carteira = { ...prefs.carteira, moedas: tenho - p }; guardar(); confirma = null; msgOf = `${m.nome} instalado! Já vale na próxima fase.`; ctl.som('acerto'); }
    desenharInicio(); inicio.querySelector(`[data-mel="${id}"]`)?.focus({ preventScroll: true });
  }
  function abrir(html, botoes = []) { camada.innerHTML = `<div class="nv-caixa" role="dialog" aria-modal="true">${html}<div class="linha"></div></div>`; const l = camada.querySelector('.linha'); botoes.forEach(([txt, f], i) => { const b = el('button', i ? '' : 'sim', txt); b.onclick = () => { ctl.som('clique'); f(b); }; l.append(b); }); camada.hidden = false; l.querySelector('button')?.focus({ preventScroll: true }); }
  const fechar = () => { camada.hidden = true; camada.innerHTML = ''; };
  const dizer = (texto, ms = 3200) => { msgEl.innerHTML = `<small>📻 Vigia</small>${texto}`; msgEl.classList.add('ver'); msgAte = performance.now() + ms; };
  function falar(qual, sempre = false) { if (!sempre && t - ultimaFala < 5) return; const l = S.FALAS[qual]; const f = l[Math.floor(Math.random() * l.length)]; ultimaFala = t; som.radio(); dizer(f); voz.falar(f, 'radio'); }

  async function entrar(k) {
    if (fase !== 'fora') return; voz.liberarVoz(); const g = ++geracao; fase = 'carregando'; voz.carregarFalas('serra'); palco.hidden = false; inicio.hidden = true; document.documentElement.classList.add('jogo-tela-cheia'); abrir('<h2>❄️ Subindo ao mirante…</h2><p>Juntando neve para o lançador.</p>');
    som ??= (await import('../serra-som.js')).criarSomDaSerra(); som.ligar();
    await abrirCena(k, g); if (g !== geracao) return; if (!cena) { semCena(); return; }
    preparar(k); rodando = true; ant = performance.now(); requestAnimationFrame(quadro);
  }
  // Cada lugar tem o seu cenário: ao trocar de lugar, o outro é desfeito.
  async function abrirCena(k, g) {
    const lugar = S.FASES[k].lugar; if (cena?.lugar === lugar) return; cena?.destruir(); cena = null; const nova = tela.cloneNode(false); tela.replaceWith(nova); tela = nova;
    try { const m = await import('../serra3d.js'); await new Promise((r) => setTimeout(r, 60)); if (g !== geracao) return; S.usarLugar(lugar); cena = m.criarCena(tela, { reduzirMovimento: reduzir }); } catch { cena = null; } medir();
  }
  const semCena = () => abrir('<h2>Não deu para abrir o 3D</h2><p>Este aparelho não conseguiu montar o cenário. Feche outros aplicativos e tente de novo.</p>', [['Voltar', sair]]);
  async function irPara(k) { if (cena?.lugar === S.FASES[k].lugar) { preparar(k); return; } const g = ++geracao; fase = 'carregando'; rodando = false; E = null; abrir('<h2>❄️ Mudando de mirante…</h2><p>Só um instante.</p>'); await abrirCena(k, g); if (g !== geracao) return; if (!cena) { semCena(); return; } preparar(k); rodando = true; ant = performance.now(); requestAnimationFrame(quadro); }
  function preparar(k) {
    E = S.criarPartida(k, dados().melhorias); pisou = 0; cena.montar(E); fase = 'pronta'; pausado = false; t = 0; zoom = 1; firme = null; folego = 1; atrasos = []; ultimaFala = -9; erros = 0; ditos = new Set(); Object.assign(ang, { giro: 0, alto: H > W ? -0.12 : -0.05 }); msgEl.classList.remove('ver'); $('[data-ctl]').hidden = true; bL.classList.remove('firme'); desenharZoom(); hud(); const F = E.F; const tipos = [...new Set(F.lista.map((r) => r.tipo))];
    abrir(`<h2>Fase ${k + 1}: ${F.nome}</h2><p>${F.dica}</p><ul class="nv-lista"><li>🤖 ${F.lista.length} robôs: ${tipos.map((q) => S.TIPOS[q].nome).join(', ')}</li><li>💨 ${F.vento ? `Vento ${Math.abs(F.vento) < 1.1 ? 'fraco' : Math.abs(F.vento) < 1.7 ? 'médio' : 'forte'}, para a ${F.vento > 0 ? 'direita' : 'esquerda'}` : F.rajada ? 'Vento que muda de lado' : 'Sem vento'}${F.vento && F.rajada ? ', com rajadas' : ''}</li><li>👆 Arraste para mirar. Segure LANÇAR para firmar e solte.</li></ul>`, [['Começar', () => { fechar(); fase = 'jogo'; $('[data-ctl]').hidden = false; falar(F.hora === 'noite' && k === 14 ? 'noite' : F.rajada > 1.5 ? 'rajada' : 'comeco', true); }], ['Voltar', sair]]);
  }
  function sair() { geracao++; rodando = false; fase = 'fora'; pausado = false; firme = null; voz.calar(); fechar(); som?.desligar(); cena?.destruir(); cena = null; E = null; marcas.innerHTML = ''; palco.hidden = true; inicio.hidden = false; document.documentElement.classList.remove('jogo-tela-cheia'); desenharInicio(); }
  function pausar() { if (pausado || fase !== 'jogo') return; pausado = true; firme = null; bL.classList.remove('firme'); teclas.clear(); voz.calar(); cartaoPausa(); }
  function cartaoPausa() { abrir('<h2>⏸️ Pausado</h2><p>Os robôs esperam por você.</p>', [['Continuar', () => { fechar(); pausado = false; }], ...(voz.temVoz() ? [[`🗣️ Voz: ${voz.vozLigada() ? 'ligada' : 'desligada'}`, () => { if (voz.trocarVoz()) voz.carregarFalas('serra'); cartaoPausa(); }]] : []), ['Recomeçar', () => { voz.calar(); preparar(E.k); }], ['Sair', sair]]); }
  function terminar() {
    fase = 'fim'; $('[data-ctl]').hidden = true; firme = null; zoom = 1; desenharZoom(); const g = geracao; const ganhou = E.fim.ganhou; falar(ganhou ? (E.F.vidaChefe ? 'chefeFim' : 'venceu') : 'perdeu', true); ctl.som(ganhou ? 'vitoria' : 'derrota');
    const d = dados(); const p = S.fechar(d, E); if (p.moedas) prefs.carteira = { ...prefs.carteira, moedas: (prefs.carteira?.moedas ?? 0) + p.moedas }; guardar(); const k = E.k; const pc = Math.round(S.mira(E) * 100);
    setTimeout(() => { if (g !== geracao || fase !== 'fim') return;
      abrir(`<h2>${ganhou ? 'A vila está a salvo!' : 'As luzes se apagaram'}</h2>${ganhou ? `<div class="nv-est" role="img" aria-label="${p.estrelas} de 3 estrelas">${[0, 1, 2].map((i) => (i < p.estrelas ? '⭐' : '<span>⭐</span>')).join('')}</div><div class="nv-ganho">+${p.moedas} ${MOEDA}</div>` : '<p>Cuide primeiro de quem está mais perto da vila. Você consegue!</p>'}<ul class="nv-lista"><li>💡 Luzes acesas: ${S.acesas(E)} de 5</li><li>🎯 Acertos: ${E.acertos} de ${E.tiros} bolas (${pc}%)</li><li>🔴 Na luz vermelha: ${E.naLuz}</li>${ganhou && p.estrelas < 3 ? `<li>${S.acesas(E) < 5 ? '⭐ Para 3 estrelas: não deixe apagar nenhuma luz' : '⭐ Para 3 estrelas: acerte pelo menos metade das bolas'}</li>` : ''}${p.semAjuda ? '<li>👁️ Sem o círculo de ajuda: +5 moedas</li>' : ''}${p.chefe ? '<li>👑 Chefão vencido: +20 moedas</li>' : ''}</ul>`,
        [...(ganhou && k + 1 < S.FASES.length ? [['Próxima fase', () => irPara(k + 1)]] : []), [ganhou ? 'Jogar de novo' : 'Tentar de novo', () => preparar(k)], ['Escolher fase', sair]]);
    }, ganhou ? 2200 : 1500);
  }

  // ---------- A mira ----------
  const direcao = (g, a) => ({ x: -Math.sin(g) * Math.cos(a), y: Math.sin(a), z: -Math.cos(g) * Math.cos(a) });
  // a mão balança um pouquinho; segurando o botão (até acabar o fôlego) ela firma
  function maos() { const f = firme && folego > 0 ? 0.12 : 1; const q = (reduzir ? 0.0009 : 0.0017) * (E?.P.balanco ?? 1) * f * (zoom > 1 ? 1 : 0.6); return [ang.giro + (Math.sin(t * 1.1) + 0.5 * Math.sin(t * 2.7 + 1)) * q, ang.alto + (Math.cos(t * 0.9 + 2) + 0.5 * Math.sin(t * 2.1)) * q]; }
  const prender = () => { ang.giro = Math.max(-0.95, Math.min(0.95, ang.giro)); ang.alto = Math.max(-0.75, Math.min(0.4, ang.alto)); };
  const mover = (dx, dy) => { const f = (cena.abertura(zoom) * Math.PI) / 180 / H; ang.giro -= dx * f * 1.15; ang.alto -= dy * f * 1.15; prender(); };
  function trocarZoom() { if (fase !== 'jogo' || pausado) return; ctl.som('clique'); zoom = zoom === 1 ? 4 : zoom === 4 ? 9 : 1; desenharZoom(); }
  function desenharZoom() { $('[data-zoom] b').textContent = `${zoom}×`; $('[data-zoom]').setAttribute('aria-label', `Luneta: ${zoom} vezes`); palco.classList.toggle('luneta', zoom > 1); }
  function firmar() { if (fase !== 'jogo' || pausado || firme) return; firme = { t }; bL.classList.add('firme'); }
  function largar(lanca) { if (!firme) return; firme = null; bL.classList.remove('firme'); if (!lanca || fase !== 'jogo' || pausado) return; if (S.atirar(E, direcao(...maos()))) { som.lancar(); cena.lancou(); navigator.vibrate?.(18); } }
  bL.addEventListener('pointerdown', (e) => { e.preventDefault(); try { bL.setPointerCapture(e.pointerId); } catch { /* evento de teste */ } firmar(); }); bL.addEventListener('pointerup', (e) => { const r = bL.getBoundingClientRect(); const m = 26; largar(e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m); }); bL.addEventListener('pointercancel', () => largar(false)); bL.addEventListener('contextmenu', (e) => e.preventDefault()); bL.addEventListener('click', (e) => { if (e.detail === 0) { firmar(); largar(true); } }); // leitor de tela
  palco.addEventListener('pointerdown', (e) => { if (e.target !== tela || fase !== 'jogo' || olhar) return; olhar = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { tela.setPointerCapture(e.pointerId); } catch { /* evento de teste */ } }); palco.addEventListener('pointermove', (e) => { if (olhar?.id !== e.pointerId || pausado || fase !== 'jogo') return; mover(e.clientX - olhar.x, e.clientY - olhar.y); olhar.x = e.clientX; olhar.y = e.clientY; }); for (const f of ['pointerup', 'pointercancel', 'lostpointercapture']) palco.addEventListener(f, (e) => { if (olhar?.id === e.pointerId) olhar = null; });
  $('[data-zoom]').onclick = trocarZoom; $('[data-pausa]').onclick = pausar; $('[data-sair]').onclick = () => { if (fase === 'jogo') pausar(); else sair(); };
  const tecla = (e) => { if (fase !== 'jogo' || pausado) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k === ' ' || /^Arrow/.test(k)) e.preventDefault(); if (e.type === 'keydown') { teclas.add(k); if (e.repeat) return; if (k === ' ') firmar(); if (k === 'z') trocarZoom(); if (k === 'Escape' || k === 'p') pausar(); } else { teclas.delete(k); if (k === ' ') largar(true); } };

  // ---------- O que acontece ----------
  function acontecer(e) {
    if (e.tipo === 'chegou') { if (!ditos.has(e.r.tipo) && S.FALAS[e.r.tipo]) { ditos.add(e.r.tipo); falar(e.r.tipo, true); } return; }
    if (e.tipo === 'apagou') { cena.apagar(e.i); som.apagou(); falar(S.acesas(E) === 1 ? 'ultima' : 'apagou', true); hudAte = 0; return; }
    if (e.tipo === 'voltou') { cena.acender(e.i); som.acendeu(); falar('voltou', true); hudAte = 0; return; }
    if (e.tipo === 'guarda') { if (!ditos.has('guarda')) { ditos.add('guarda'); falar('guarda', true); } return; }
    // primeiro se vê o estouro; o som chega depois, conforme a distância
    cena.estouro(e.x, e.y, e.z, e.tipo !== 'chao'); const vol = Math.max(0.35, 1 - e.d / 700); atrasos.push({ em: t + e.d / S.SOM, f: () => { som.neve(vol); if (e.tipo === 'escudo') som.tampa(vol); else if (e.tipo !== 'chao') som.lata(vol); if (e.tipo === 'desligou') som.desligar_(vol); } });
    if (e.tipo === 'chao') { if (++erros >= 3) { erros = 0; falar('erro'); } return; } erros = 0; hudAte = 0; if (e.tipo === 'escudo') { falar('escudo'); return; } const v = $('.sr-cruz'); v.classList.remove('acertou'); void v.offsetWidth; v.classList.add('acertou'); navigator.vibrate?.(35); if (E.fim) return;
    if (e.tipo === 'casca') { if (e.r.tipo !== 'chefe') falar('casca', true); else if (e.tonto) falar('tonto'); } else falar(e.luz ? 'luz' : 'acerto');
  }
  const desenharVento = (v) => (v ? `💨 <span class="sr-seta" style="transform:scaleX(${v < 0 ? -1 : 1})">${'➤'.repeat(Math.abs(v) < 1.1 ? 1 : Math.abs(v) < 1.7 ? 2 : 3)}</span>` : '💨 0');
  function hud() { $('[data-luzes]').innerHTML = E.luzes.map((v) => `<span class="sr-l${v ? '' : ' nao'}">💡</span>`).join(''); $('[data-luzes]').setAttribute('aria-label', `${S.acesas(E)} luzes acesas`); $('[data-robos]').textContent = `🤖 ${E.robos.filter((r) => r.estado !== 'dorme').length}`; $('[data-vento]').innerHTML = desenharVento(Math.abs(E.vento) < 0.15 ? 0 : E.vento); const c = E.robos.find((r) => r.tipo === 'chefe'); const b = $('[data-chefe]'); b.hidden = !c || !S.ativo(c) || fase !== 'jogo'; if (!b.hidden) { b.style.setProperty('--v', (c.vida / E.F.vidaChefe).toFixed(3)); b.classList.toggle('guarda', c.guarda); b.setAttribute('aria-label', `Trambolhão: ${c.vida} de ${E.F.vidaChefe}`); } }
  function desenharMarcas() {
    const l = V.robos.map((q) => { const m = 26; const topo = 74; const fora = q.tras || q.x < m || q.x > W - m || q.y < topo || q.y > H - m; if (!fora) return zoom === 1 ? `<i class="em" style="left:${q.x.toFixed(1)}px;top:${q.y.toFixed(1)}px"></i>` : ''; let dx = q.x - W / 2; let dy = q.y - H / 2; if (q.tras) { dx = -dx; dy = -dy; } const e = Math.min((W / 2 - m) / Math.abs(dx || 1), (H / 2 - topo) / Math.abs(dy || 1)); return `<i class="fora${q.r.estado === 'vila' ? ' perigo' : ''}" style="left:${(W / 2 + dx * e).toFixed(1)}px;top:${(H / 2 + dy * e).toFixed(1)}px;transform:translate(-50%,-50%) rotate(${(Math.atan2(dy, dx) * 180 / Math.PI).toFixed(0)}deg)"></i>`; }); marcas.innerHTML = fase === 'jogo' ? l.join('') : '';
  }
  function quadro(agora) {
    if (!rodando) return; requestAnimationFrame(quadro); const real = Math.min(0.25, (agora - ant) / 1000); ant = agora; const dt = pausado ? 0 : Math.min(0.1, real); t += dt;
    if (!pausado && (fase === 'jogo' || fase === 'fim')) {
      const v = (cena.abertura(zoom) * Math.PI / 180) * 0.6 * dt; if (teclas.has('ArrowLeft')) ang.giro += v; if (teclas.has('ArrowRight')) ang.giro -= v; if (teclas.has('ArrowUp')) ang.alto += v; if (teclas.has('ArrowDown')) ang.alto -= v; prender();
      folego = Math.max(0, Math.min(1, folego + (firme ? -dt / E.P.folego : dt / 2))); const antes = E.carga; let r = dt; while (r > 1e-6) { const p = Math.min(r, 1 / 60); S.passo(E, p); r -= p; } for (const e of E.eventos.splice(0)) acontecer(e); if (antes > 0 && E.carga === 0) som.carregou(); if (fase === 'jogo' && E.fim) terminar();
      const ch = E.robos.find((r) => r.tipo === 'chefe'); if (ch && S.ativo(ch)) { const p = Math.floor(ch.passo * (4.4 / ch.T.alto) * 1.15 / Math.PI); if (p !== pisou) { pisou = p; som.passo(Math.max(0.3, 1 - S.distancia(ch) / 650)); } }
      atrasos = atrasos.filter((a) => (a.em <= t ? (a.f(), false) : true));
    }
    const [g, a] = maos(); const aj = fase === 'jogo' && dados().ajuda ? S.ajuda(E, direcao(g, a)) : null; V = cena.quadro(dt, real, { giro: g, alto: a, zoom, ponto: aj?.p }); desenharMarcas();
    aro.hidden = !V.ponto || V.ponto.tras; if (!aro.hidden) { const d = S.distancia(aj.p); const raio = Math.max(7, V.porMetro(d) * (aj.r ? aj.r.T.raio : 1.4)); const bom = aj.r && S.vaiAcertar(aj.r, aj.p); aro.classList.toggle('bom', !!bom); aro.style.cssText = `left:${V.ponto.x.toFixed(1)}px;top:${V.ponto.y.toFixed(1)}px;width:${(raio * 2).toFixed(1)}px;height:${(raio * 2).toFixed(1)}px`; }
    bL.style.setProperty('--c', (1 - E.carga / E.P.recarga).toFixed(3)); bL.style.setProperty('--f', folego.toFixed(3)); bL.classList.toggle('vazio', E.carga > 0);
    if (agora > hudAte) { hudAte = agora + 250; hud(); som.atualizar({ vento: E.vento, neve: Math.min(1, E.F.neve), helice: Math.max(0, ...E.robos.filter((r) => r.T.voo && S.ativo(r)).map((r) => 1 - S.distancia(r) / 420)), fala: voz.falando(), mudo: pausado || document.hidden }); } if (agora > msgAte) msgEl.classList.remove('ver');
  }
  const some = () => { if (document.hidden) pausar(); }; const medir = () => { if (cena && !palco.hidden) { W = palco.clientWidth; H = palco.clientHeight; cena.redimensionar(W, H, devicePixelRatio); } };
  document.addEventListener('keydown', tecla); document.addEventListener('keyup', tecla); document.addEventListener('visibilitychange', some); const obs = new ResizeObserver(medir); obs.observe(palco); desenharInicio(); if (voz.vozLigada()) voz.carregarFalas('serra');
  if (location.search.includes('demo')) window.serraDemo = { S, E: () => E, ang, irPara, estado: () => ({ fase, t, zoom, tiros: E?.tiros, acertos: E?.acertos, info: cena?.info() }), zoom: (z) => { zoom = z; desenharZoom(); }, mirar(r, noOlho) { const d = S.mirarEm(E, r, noOlho); ang.giro = Math.atan2(-d.x, -d.z); ang.alto = Math.atan2(d.y, Math.hypot(d.x, d.z)); }, pular(s) { for (let i = 0; i < s * 60; i++) S.passo(E, 1 / 60); } };
  const vigia = setInterval(() => { if (raiz.isConnected) return; clearInterval(vigia); voz.calar(); geracao++; rodando = false; document.removeEventListener('keydown', tecla); document.removeEventListener('keyup', tecla); document.removeEventListener('visibilitychange', some); obs.disconnect(); som?.desligar(); cena?.destruir(); cena = null; if (!document.querySelector('.tela-cheia, .nv-palco:not([hidden])')) document.documentElement.classList.remove('jogo-tela-cheia'); }, 1000);
  return { reiniciar() { const d = dados(); const k = S.FASES.findIndex((_, i) => !d.estrelas[i]); entrar(k < 0 ? S.FASES.length - 1 : k); } };
}
