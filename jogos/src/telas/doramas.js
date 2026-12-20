// Tela do Quiz de Doramas: capa com a Raposinha de hanbok e o menu, mapa de temporadas e
// episódios com estrelas, partidas (episódio, rápida, contra o relógio, sobrevivência, desafio do
// dia e treino por categoria), resultado com confete, conquistas, álbum de figurinhas, loja de
// ajudas e temas e recordes. A lógica pura fica em ../doramas.js.
import { el } from '../comum.js';
import { prefs, guardar } from '../dados.js';
import * as dr from '../doramas.js';

// Moeda dourada desenhada: o emoji de moeda aparece cinza no iPhone.
const MOEDA = '<svg class="dr-moeda" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#f2b81f"/><circle cx="12" cy="12" r="8" fill="#ffd54a" stroke="#e0a210" stroke-width="1.2"/><path d="M12 7.2l1.4 2.9 3.2.4-2.3 2.2.6 3.2L12 14.4l-2.9 1.5.6-3.2-2.3-2.2 3.2-.4z" fill="#f2b81f"/><ellipse cx="8.6" cy="8" rx="2.2" ry="1.2" fill="#fff6c8" opacity=".8" transform="rotate(-35 8.6 8)"/></svg>';
// Calendário com a data de hoje (o emoji 📅 do iPhone mostra sempre 17 de julho).
const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const calendarioHoje = () => { const d = new Date(); return `<span class="dr-cal" aria-hidden="true"><i>${MESES[d.getMonth()]}</i><b>${d.getDate()}</b></span>`; };


export const INFO = {
  id: 'doramas',
  nome: 'Quiz de Doramas',
  descricao: 'Perguntas sobre doramas coreanos, do fácil ao expert',
  solo: true,
  semNivel: true,
  rotuloNovo: 'Menu do quiz',
  regras: [
    `Responda perguntas sobre doramas coreanos (K-dramas): doramas famosos, atores e atrizes, personagens, episódios, figurinos, comidas e cultura, palavras em coreano, lugares, músicas, prêmios e clichês. São ${dr.PERGUNTAS.length} perguntas, cada uma com 4 alternativas e uma curiosidade depois da resposta.`,
    `📺 Episódios: ${dr.EPISODIOS.length} episódios de ${dr.POR_EPISODIO} perguntas em quatro temporadas (Fácil, Médio, Difícil e Fã de Carteirinha). Acerte 6 para passar e abrir o próximo; 8 dá ⭐⭐ e 10 dá ⭐⭐⭐.`,
    '⚡ Partida rápida: 10 perguntas do nível escolhido. ⏱️ Contra o relógio: o máximo de acertos em 60 segundos. ❤️ Sobrevivência: 3 vidas, até errar três vezes. 📅 Desafio do dia: 5 perguntas, as mesmas para todo mundo no mesmo dia. 🎯 Treino: escolha a categoria.',
    `Com o relógio ligado, cada pergunta tem ${dr.TEMPO_PERGUNTA} segundos; responder rápido e acertar várias seguidas (combo) dá mais pontos. Dá para desligar o relógio no menu.`,
    'Ajudas: ✂️ eliminar 2 alternativas, ⏭️ pular a pergunta, ⏳ +10 segundos e 🦊 a dica da Raposinha. Você começa com 2 de cada, ganha mais jogando (episódio com 3 estrelas e a cada 10 acertos numa partida) e pode comprar na loja.',
    `Moedas ${MOEDA}: 5 por estrela na primeira vez em cada episódio (3 por estrela nova depois), 3 por acerto no Desafio do dia e 1 a cada 2 acertos nos outros modos, até ${dr.LIMITE_MOEDAS_DIA} por dia. Elas servem na loja do quiz (ajudas e temas) e nos outros jogos do app.`,
    'Ganhe conquistas, figurinhas para o álbum e suba de título: Iniciante, Dorameira(o), Maratonista de Doramas, Oppa/Unnie dos Doramas e Lenda da Hallyu.',
  ],
};

export const ICONE = '<svg viewBox="0 0 12 12"><rect width="12" height="12" rx="2" fill="#ffe3ec"/><rect x="1.6" y="2.8" width="8.8" height="6.4" rx="1.2" fill="#3a2f6b"/><rect x="2.3" y="3.5" width="7.4" height="5" rx=".7" fill="#ffd1dc"/><path d="M6 7.7 4.4 6.2a.95.95 0 0 1 1.6-1 .95.95 0 0 1 1.6 1Z" fill="#e85d8a"/><path d="M4.4 9.2 3.6 10.6M7.6 9.2l.8 1.4" stroke="#3a2f6b" stroke-width=".6" stroke-linecap="round"/><path d="M4.6 1.2 6 2.6l1.4-1.4" fill="none" stroke="#3a2f6b" stroke-width=".55" stroke-linecap="round"/><circle cx="10" cy="2" r="1.3" fill="#fff"/><path d="M8.9 2a1.1 1.1 0 0 1 2.2 0Z" fill="#e5484d"/><path d="M8.9 2a1.1 1.1 0 0 0 2.2 0Z" fill="#2f6bd6"/></svg>';

function lerDados() { return dr.normalizarDados(prefs.doramas); }

export function resumo() {
  const d = lerDados();
  const est = dr.totalEstrelas(d);
  const t = dr.tituloDe(d.stats.acertos);
  const max = dr.EPISODIOS.length * 3;
  return {
    cartao: d.stats.respondidas ? `<b>${d.stats.acertos}</b> acertos · ⭐ ${est}` : 'Nenhuma pergunta ainda',
    placar: `<span class="lado"><span class="avatar voce">${t.icone}</span>${t.nome}</span><span class="x">·</span><span class="lado">Estrelas <span class="num">${est}/${max}</span></span>`,
    painel: { valor: `${d.stats.acertos}`, rotulo: d.stats.acertos === 1 ? 'acerto no quiz' : 'acertos no quiz', sub: `${est} de ${max} estrelas · ${Object.keys(d.figurinhas).length} figurinhas` },
  };
}

// ---------- Arte ----------
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const reduzido = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// A Raposinha de hanbok, mascote do quiz. humor: feliz, pensando, surpresa, triste, festa.
export function raposa(humor = 'feliz') {
  const olhos = {
    feliz: '<path d="M47 52q4-5 8 0M65 52q4-5 8 0" fill="none" stroke="#3b2418" stroke-width="2.6" stroke-linecap="round"/>',
    festa: '<path d="M47 52q4-5 8 0M65 52q4-5 8 0" fill="none" stroke="#3b2418" stroke-width="2.6" stroke-linecap="round"/>',
    pensando: '<circle cx="51" cy="51" r="3.4" fill="#3b2418"/><circle cx="69" cy="49" r="3.4" fill="#3b2418"/><circle cx="52" cy="50" r="1" fill="#fff"/><circle cx="70" cy="48" r="1" fill="#fff"/>',
    surpresa: '<circle cx="51" cy="51" r="4.2" fill="#3b2418"/><circle cx="69" cy="51" r="4.2" fill="#3b2418"/><circle cx="52.3" cy="49.6" r="1.3" fill="#fff"/><circle cx="70.3" cy="49.6" r="1.3" fill="#fff"/>',
    triste: '<path d="M47 50q4 4 8 0M65 50q4 4 8 0" fill="none" stroke="#3b2418" stroke-width="2.6" stroke-linecap="round"/><path d="M73 55q2 4 0 6" fill="#7cc7ff"/>',
  }[humor] ?? '';
  const boca = { feliz: '<path d="M55 63q5 5 10 0" fill="none" stroke="#3b2418" stroke-width="2.2" stroke-linecap="round"/>', festa: '<path d="M54 62q6 9 12 0Z" fill="#c2414e"/>', pensando: '<path d="M56 64h8" stroke="#3b2418" stroke-width="2.2" stroke-linecap="round"/>', surpresa: '<ellipse cx="60" cy="65" rx="3" ry="3.6" fill="#c2414e"/>', triste: '<path d="M55 66q5-4 10 0" fill="none" stroke="#3b2418" stroke-width="2.2" stroke-linecap="round"/>' }[humor] ?? '';
  const mao = humor === 'pensando' ? '<circle cx="73" cy="70" r="5" fill="#f08a3c"/>' : humor === 'festa' ? '<circle cx="28" cy="80" r="5" fill="#f08a3c"/><circle cx="92" cy="80" r="5" fill="#f08a3c"/>' : '';
  return `<svg class="dr-raposa" viewBox="0 0 120 140" aria-hidden="true">
    <path d="M86 112q26-6 24-32-10 14-24 16Z" fill="#f08a3c"/><path d="M104 88q6-4 6-8-4 8-12 10Z" fill="#fff"/>
    <path d="M34 98q-4 34 26 38 30-4 26-38Z" fill="#e85d8a"/><path d="M38 104q22 8 44 0" stroke="#fff" stroke-width="1.4" fill="none" opacity=".6"/>
    <path d="M38 84q22-10 44 0l4 16q-26 8-52 0Z" fill="#fff5f8"/>
    <path d="M38 84l-12 18 10 4 6-12M82 84l12 18-10 4-6-12" fill="#ffd34d"/><path d="M27 100l9 4M93 100l-9 4" stroke="#2fbf71" stroke-width="3"/><path d="M29 97l8 4M91 97l-8 4" stroke="#4aa8ff" stroke-width="2.4"/>
    <path d="M50 86l10 12 10-12" fill="none" stroke="#c2414e" stroke-width="2.2"/><path d="M60 98l-8 14M60 98l9 12" stroke="#c2414e" stroke-width="3" stroke-linecap="round"/>
    ${mao}
    <path d="M30 22l10 26 14-12Z" fill="#f08a3c"/><path d="M90 22l-10 26-14-12Z" fill="#f08a3c"/><path d="M34 28l7 16 7-7Z" fill="#3b2418" opacity=".55"/><path d="M86 28l-7 16-7-7Z" fill="#3b2418" opacity=".55"/>
    <path d="M60 30c-22 0-32 14-32 28 0 14 14 22 32 22s32-8 32-22c0-14-10-28-32-28Z" fill="#f08a3c"/>
    <path d="M60 50c-10 0-20 8-20 16 0 8 10 14 20 14s20-6 20-14c0-8-10-16-20-16Z" fill="#fff"/>
    <ellipse cx="60" cy="58" rx="4" ry="3" fill="#3b2418"/>
    ${olhos}${boca}
    <ellipse cx="44" cy="62" rx="5" ry="3" fill="#ff9db3" opacity=".7"/><ellipse cx="76" cy="62" rx="5" ry="3" fill="#ff9db3" opacity=".7"/>
    <path d="M72 30q6-8 12-2-4 6-12 2Z" fill="#e85d8a"/><circle cx="78" cy="29" r="2.4" fill="#ffd34d"/>
  </svg>`;
}

// Figurinhas: desenhos originais num círculo de 100 × 100.
const FIG_ARTE = {
  romance: '<rect x="22" y="28" width="56" height="40" rx="7" fill="#3a2f6b"/><rect x="27" y="33" width="46" height="30" rx="4" fill="#ffd1dc"/><path d="M50 58 41 49a5.5 5.5 0 0 1 9-6 5.5 5.5 0 0 1 9 6Z" fill="#e85d8a"/><path d="M40 68l-6 10M60 68l6 10" stroke="#3a2f6b" stroke-width="3" stroke-linecap="round"/>',
  estrela: '<path d="M50 18l9 20 22 2-17 14 5 22-19-12-19 12 5-22-17-14 22-2Z" fill="#ffd34d" stroke="#e0a400" stroke-width="2"/><circle cx="44" cy="46" r="2.4" fill="#3b2418"/><circle cx="56" cy="46" r="2.4" fill="#3b2418"/><path d="M45 53q5 4 10 0" stroke="#3b2418" stroke-width="2" fill="none" stroke-linecap="round"/>',
  mascara: '<path d="M18 30q16-6 30 0 0 26-15 30-15-4-15-30Z" fill="#ffd34d"/><path d="M26 40q3-3 6 0M37 40q3-3 6 0M28 50q6 6 12 0" stroke="#3b2418" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M52 40q16-6 30 0 0 26-15 30-15-4-15-30Z" fill="#7cc7ff"/><path d="M60 48q3 3 6 0M71 48q3 3 6 0M62 62q6-6 12 0" stroke="#22324a" stroke-width="2" fill="none" stroke-linecap="round"/>',
  lupa: '<circle cx="44" cy="44" r="20" fill="#d9f1ff" stroke="#3b2418" stroke-width="5"/><path d="M58 58l18 18" stroke="#8d5a2b" stroke-width="8" stroke-linecap="round"/><path d="M34 40q4-8 12-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><text x="44" y="51" text-anchor="middle" font-size="16" font-weight="800" fill="#e85d8a">?</text>',
  claquete: '<rect x="22" y="40" width="56" height="38" rx="4" fill="#2b2b36"/><path d="M22 30l52-10 4 12-52 10Z" fill="#2b2b36"/><path d="M30 28l6 11M44 25l6 11M58 22l6 11" stroke="#fff" stroke-width="4"/><rect x="28" y="48" width="44" height="4" rx="2" fill="#fff" opacity=".7"/><rect x="28" y="58" width="30" height="4" rx="2" fill="#fff" opacity=".5"/>',
  cabide: '<path d="M50 18a6 6 0 1 1 6 6v6" fill="none" stroke="#8a8f9a" stroke-width="3" stroke-linecap="round"/><path d="M50 30 20 46h60Z" fill="none" stroke="#8a8f9a" stroke-width="3" stroke-linejoin="round"/><path d="M36 46h28l4 10-6 4 8 22H30l8-22-6-4Z" fill="#e85d8a"/><path d="M44 46l6 10 6-10" fill="#fff"/>',
  tteokbokki: '<ellipse cx="50" cy="56" rx="32" ry="12" fill="#c2414e"/><path d="M18 56q0 24 32 24t32-24" fill="#f4f1ea"/><g fill="#fff4ec" stroke="#e1735e" stroke-width="1.5"><rect x="30" y="44" width="16" height="7" rx="3.5" transform="rotate(-15 38 47)"/><rect x="48" y="46" width="16" height="7" rx="3.5" transform="rotate(10 56 50)"/><rect x="40" y="52" width="16" height="7" rx="3.5"/></g><path d="M64 26l-4 24M70 28l-6 22" stroke="#c49a6c" stroke-width="3" stroke-linecap="round"/>',
  balao: '<path d="M18 26h64a6 6 0 0 1 6 6v30a6 6 0 0 1-6 6H44l-14 12 2-12H18a6 6 0 0 1-6-6V32a6 6 0 0 1 6-6Z" fill="#fff" stroke="#4aa8ff" stroke-width="3"/><text x="50" y="54" text-anchor="middle" font-size="20" font-weight="800" fill="#3a2f6b">안녕!</text>',
  torre: '<path d="M10 82h80" stroke="#2fbf71" stroke-width="10" stroke-linecap="round"/><path d="M14 80q36-28 72 0Z" fill="#7ccb6d"/><rect x="47" y="30" width="6" height="40" fill="#e9e3d6"/><path d="M40 34h20l-3 8H43Z" fill="#4aa8ff"/><rect x="49" y="12" width="2" height="18" fill="#e5484d"/><circle cx="50" cy="12" r="2" fill="#e5484d"/>',
  microfone: '<rect x="38" y="16" width="24" height="36" rx="12" fill="#8a8f9a"/><path d="M38 30h24M38 38h24" stroke="#5f646e" stroke-width="2"/><path d="M30 42q0 20 20 20t20-20" fill="none" stroke="#3b2418" stroke-width="4"/><path d="M50 62v14M38 80h24" stroke="#3b2418" stroke-width="4" stroke-linecap="round"/><text x="78" y="30" font-size="16" fill="#e85d8a">♪</text><text x="14" y="34" font-size="14" fill="#4aa8ff">♫</text>',
  trofeu: '<path d="M32 20h36v16a18 18 0 0 1-36 0Z" fill="#ffd34d" stroke="#e0a400" stroke-width="2"/><path d="M32 26H20q0 16 14 16M68 26h12q0 16-14 16" fill="none" stroke="#e0a400" stroke-width="4"/><rect x="45" y="54" width="10" height="12" fill="#e0a400"/><rect x="34" y="66" width="32" height="10" rx="2" fill="#8d5a2b"/><path d="M50 26l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1Z" fill="#fff"/>',
  guardachuva: '<path d="M14 50q36-44 72 0Z" fill="#ffd34d" stroke="#e0a400" stroke-width="2"/><path d="M14 50q9-8 18 0 9-8 18 0 9-8 18 0 9-8 18 0" fill="#ffe58a" stroke="#e0a400" stroke-width="2"/><path d="M50 50v26q0 6-6 6t-6-6" fill="none" stroke="#5b3a26" stroke-width="4" stroke-linecap="round"/><g fill="#7cc7ff"><path d="M20 64l-2 6M30 74l-2 6M74 66l-2 6M84 76l-2 6"/></g><path d="M20 64l-2 6M30 74l-2 6M74 66l-2 6M84 76l-2 6" stroke="#7cc7ff" stroke-width="2.4" stroke-linecap="round"/>',
  hanbok: '<path d="M30 30q20-10 40 0l6 18q-26 8-52 0Z" fill="#fff5f8"/><path d="M30 30l-12 20 10 4 6-12M70 30l12 20-10 4-6-12" fill="#2fbf71"/><path d="M19 47l9 4M81 47l-9 4" stroke="#ffd34d" stroke-width="3"/><path d="M42 32l8 10 8-10" fill="none" stroke="#c2414e" stroke-width="2.4"/><path d="M50 42l-6 12M50 42l7 11" stroke="#c2414e" stroke-width="3" stroke-linecap="round"/><path d="M26 48q-4 30 24 34 28-4 24-34Z" fill="#4aa8ff"/><path d="M30 60q20 6 40 0" stroke="#fff" stroke-width="1.6" fill="none" opacity=".6"/>',
  coroa: '<path d="M16 66l6-34 16 16 12-24 12 24 16-16 6 34Z" fill="#ffd34d" stroke="#e0a400" stroke-width="2.4" stroke-linejoin="round"/><rect x="16" y="66" width="68" height="10" rx="3" fill="#e0a400"/><circle cx="50" cy="56" r="5" fill="#e85d8a"/><circle cx="32" cy="58" r="3.6" fill="#4aa8ff"/><circle cx="68" cy="58" r="3.6" fill="#2fbf71"/>',
};
const CORES_FIG = { romance: '#ffe3ec', estrela: '#fff4cc', mascara: '#efe6ff', lupa: '#e3f4ff', claquete: '#f1f1f4', cabide: '#ffeaf3', tteokbokki: '#ffe8de', balao: '#e8f3ff', torre: '#e8f8ef', microfone: '#f3ecff', trofeu: '#fff6d8', guardachuva: '#fff9dc', hanbok: '#e8fbff', coroa: '#fff0c4' };
const figurinhaSvg = (id, ganha = true) => `<svg viewBox="0 0 100 100" class="dr-fig-svg${ganha ? '' : ' bloqueada'}" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="${CORES_FIG[id] ?? '#fff'}"/>${FIG_ARTE[id] ?? ''}</svg>`;

const MODOS = {
  episodio: { nome: 'Episódio', icone: '📺' },
  rapida: { nome: 'Partida rápida', icone: '⚡' },
  relogio: { nome: 'Contra o relógio', icone: '⏱️' },
  sobrevivencia: { nome: 'Sobrevivência', icone: '❤️' },
  dia: { nome: 'Desafio do dia', icone: '📅' },
  diaRepetido: { nome: 'Desafio do dia (de novo)', icone: '📅' },
  treino: { nome: 'Treino', icone: '🎯' },
};
const LETRAS = ['A', 'B', 'C', 'D'];

// ---------- Tela ----------
export function montar(area, ctl) {
  let dados = lerDados();
  let relogios = []; // relógios da página atual
  let relogioPartida = null; // o relógio de 60 s do Contra o relógio, que atravessa as perguntas
  let raiz;

  const salvarDados = () => { prefs.doramas = dados; guardar(); };
  const moedas = () => prefs.carteira?.moedas ?? 0;
  const limpar = () => { for (const r of relogios) clearInterval(r); relogios = []; };
  const pararPartida = () => { if (relogioPartida) clearInterval(relogioPartida); relogioPartida = null; };
  // Some sozinho quando a pessoa sai do jogo (o app muda a geração).
  const intervalo = (fn, ms, daPartida = false) => {
    const ok = ctl.ativa();
    const id = setInterval(() => { if (!ok()) { clearInterval(id); return; } fn(); }, ms);
    if (daPartida) relogioPartida = id; else relogios.push(id);
    return id;
  };

  function pagina(classe = '') {
    limpar();
    if (classe !== 'dr-jogando') pararPartida();
    area.replaceChildren();
    // o botão "Menu do quiz" do app não faz nada quando já estamos no menu: some só nele
    const acoesApp = area.parentElement?.querySelector(':scope > .acoes');
    if (acoesApp) acoesApp.hidden = classe === 'dr-inicio';
    raiz = el('div', `dr tema-${dados.tema} ${classe}`);
    area.append(raiz);
    return raiz;
  }
  function topo(titulo, voltar = inicio) {
    const t = el('div', 'dr-topo');
    const b = el('button', 'dr-voltar', '‹ Menu');
    b.setAttribute('aria-label', 'Voltar ao menu do quiz');
    b.onclick = () => { ctl.som('clique'); voltar(); };
    t.append(b, el('h3', 'dr-titulo', titulo), el('span', 'dr-moedas', `${MOEDA} <b>${moedas().toLocaleString('pt-BR')}</b>`));
    raiz.append(t);
  }
  function aviso(texto, tipo = '') {
    const a = el('div', `dr-aviso ${tipo}`, texto);
    raiz.append(a);
    setTimeout(() => a.remove(), 2600);
  }

  // ---------- Capa e menu ----------
  function inicio() {
    pagina('dr-inicio');
    ctl.status('Escolha um modo para jogar');
    const t = dr.tituloDe(dados.stats.acertos);
    const prog = t.proximo ? Math.round(((dados.stats.acertos - t.min) / (t.proximo.min - t.min)) * 100) : 100;
    const est = dr.totalEstrelas(dados);
    const capa = el('div', 'dr-capa', `
      <div class="dr-capa-raposa">${raposa('feliz')}</div>
      <div class="dr-capa-texto">
        <small>Quiz de</small><strong>Doramas</strong>
        <span class="dr-balao-capa">Annyeong! Eu sou a Raposinha. Vamos ver quanto você sabe de K-dramas? 🇰🇷</span>
      </div>`);
    raiz.append(capa);
    raiz.append(el('div', 'dr-perfil', `
      <div class="dr-titulo-atual"><span class="dr-titulo-ic">${t.icone}</span><span><small>Seu título</small><b>${esc(t.nome)}</b></span></div>
      <div class="dr-progresso" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${prog}"><i style="width:${prog}%"></i></div>
      <small class="dr-prox">${t.proximo ? `Faltam ${t.proximo.min - dados.stats.acertos} acertos para ${esc(t.proximo.nome)} ${t.proximo.icone}` : 'Você chegou ao topo! 👑'}</small>
      <div class="dr-contas"><span>✅ <b>${dados.stats.acertos}</b> acertos</span><span>⭐ <b>${est}</b></span><span>${MOEDA} <b>${moedas().toLocaleString('pt-BR')}</b></span></div>`));

    const menu = el('div', 'dr-menu');
    const botao = (classe, icone, nome, sub, acao) => {
      const b = el('button', `dr-modo ${classe}`, `<span class="dr-modo-ic">${icone}</span><strong>${nome}</strong><small>${sub}</small>`);
      b.onclick = () => { ctl.som('clique'); acao(); };
      menu.append(b);
      return b;
    };
    const prox = dr.proximoEpisodio(dados);
    botao('dr-modo-ep', '📺', 'Episódios', `Continuar no episódio ${prox}`, mapa);
    botao('dr-modo-rapida', '⚡', 'Partida rápida', '10 perguntas', () => escolherNivel('rapida'));
    botao('dr-modo-relogio', '⏱️', 'Contra o relógio', '60 segundos', () => escolherNivel('relogio'));
    botao('dr-modo-sobre', '❤️', 'Sobrevivência', '3 vidas', () => escolherNivel('sobrevivencia'));
    const feito = dr.fezDesafioHoje(dados);
    botao(`dr-modo-dia${feito ? ' feito' : ''}`, calendarioHoje(), 'Desafio do dia', feito ? `Feito hoje: ${dados.dia.acertos}/${dr.POR_DIA} ✓` : '5 perguntas do dia', desafioDoDia);
    botao('dr-modo-treino', '🎯', 'Treino', 'Escolha a categoria', treino);
    raiz.append(menu);

    const extras = el('div', 'dr-extras');
    for (const [ic, nome, acao, sel] of [['🏆', 'Conquistas', conquistas, `${Object.keys(dados.conquistas).length}/${dr.CONQUISTAS.length}`], ['📔', 'Álbum', album, `${Object.keys(dados.figurinhas).length}/${dr.FIGURINHAS.length}`], ['🛍️', 'Loja', loja, MOEDA], ['📊', 'Recordes', recordes, '']]) {
      const b = el('button', 'dr-extra', `<span>${ic}</span><b>${nome}</b>${sel ? `<small>${sel}</small>` : ''}`);
      b.onclick = () => { ctl.som('clique'); acao(); };
      extras.append(b);
    }
    raiz.append(extras);

    const rel = el('label', 'dr-chave', `<input type="checkbox" ${dados.relogio ? 'checked' : ''}><span>⏳ Relógio de ${dr.TEMPO_PERGUNTA} s por pergunta</span>`);
    rel.querySelector('input').onchange = (e) => { dados = { ...dados, relogio: e.target.checked }; salvarDados(); ctl.som('clique'); };
    raiz.append(rel);
  }

  // ---------- Mapa de episódios ----------
  function mapa(rolarPara) {
    pagina('dr-mapa');
    topo('📺 Episódios');
    const est = dr.totalEstrelas(dados);
    ctl.status(`${est} de ${dr.EPISODIOS.length * 3} estrelas`);
    raiz.append(el('p', 'dr-sub', `⭐ <b>${est}</b> / ${dr.EPISODIOS.length * 3} · acerte 6 de 10 para abrir o próximo episódio`));
    const atual = dr.proximoEpisodio(dados);
    for (const t of dr.TEMPORADAS) {
      const eps = dr.EPISODIOS.filter((e) => e.dif === t.dif);
      const feitos = eps.filter((e) => dados.episodios[e.n] >= 1).length;
      const bloco = el('section', `dr-temporada dif-${t.dif}`);
      bloco.append(el('h4', 'dr-temp-titulo', `<span>${t.icone}</span> Temporada ${t.n}: ${t.nome} <small>${feitos}/${eps.length}</small>`));
      const trilha = el('div', 'dr-trilha');
      eps.forEach((ep, k) => {
        const aberto = dr.liberado(dados, ep.n);
        const e = dados.episodios[ep.n] ?? 0;
        const b = el('button', `dr-ep${aberto ? '' : ' fechado'}${ep.n === atual ? ' atual' : ''}${e === 3 ? ' perfeito' : ''}`, `
          <span class="dr-ep-num">${aberto ? ep.ep : '🔒'}</span>
          <span class="dr-ep-est">${[1, 2, 3].map((i) => `<i class="${i <= e ? 'on' : ''}">★</i>`).join('')}</span>`);
        b.style.setProperty('--desvio', `${[0, 26, 40, 26, 0, -26, -40, -26][k % 8]}px`);
        b.setAttribute('aria-label', `Temporada ${t.n}, episódio ${ep.ep}${aberto ? `, ${e} ${e === 1 ? 'estrela' : 'estrelas'}` : ', bloqueado'}`);
        b.disabled = !aberto;
        b.onclick = () => { ctl.som('clique'); introEpisodio(ep); };
        if (ep.n === atual) b.append(el('span', 'dr-ep-eu', raposa('feliz')));
        trilha.append(b);
      });
      bloco.append(trilha);
      raiz.append(bloco);
    }
    const alvo = raiz.querySelector(rolarPara ? `.dr-ep:nth-child(1)` : '.dr-ep.atual');
    if (alvo && alvo.scrollIntoView) setTimeout(() => alvo.scrollIntoView({ block: 'center', behavior: reduzido() ? 'auto' : 'smooth' }), 60);
  }

  function introEpisodio(ep) {
    const fundo = el('div', 'dr-modal');
    const t = dr.TEMPORADAS[ep.temporada - 1];
    const e = dados.episodios[ep.n] ?? 0;
    fundo.innerHTML = `<div class="dr-modal-caixa" role="dialog" aria-label="Episódio ${ep.ep}">
      <div class="dr-modal-raposa">${raposa('pensando')}</div>
      <small class="dr-chip dif-${t.dif}">${t.icone} Temporada ${t.n}: ${t.nome}</small>
      <h4>Episódio ${ep.ep}</h4>
      <p>${dr.POR_EPISODIO} perguntas · ⭐ 6 acertos · ⭐⭐ 8 · ⭐⭐⭐ 10</p>
      <p class="dr-modal-est">${e ? `Seu melhor: ${'★'.repeat(e)}${'☆'.repeat(3 - e)}` : 'Ainda não jogado'}</p>
      <div class="dr-linha"><button class="botao secundario dr-cancelar">Voltar</button><button class="botao dr-ir">▶ Começar</button></div>
    </div>`;
    fundo.querySelector('.dr-cancelar').onclick = () => { ctl.som('clique'); fundo.remove(); };
    fundo.onclick = (ev) => { if (ev.target === fundo) fundo.remove(); };
    fundo.querySelector('.dr-ir').onclick = () => { fundo.remove(); comecar({ modo: 'episodio', episodio: ep.n, dif: ep.dif }); };
    raiz.append(fundo);
    fundo.querySelector('.dr-ir').focus?.();
  }

  // ---------- Escolhas ----------
  function escolherNivel(modo) {
    pagina('dr-escolha');
    topo(`${MODOS[modo].icone} ${MODOS[modo].nome}`);
    const explica = { rapida: '10 perguntas sorteadas do nível que você escolher.', relogio: `Acerte o máximo que conseguir em ${dr.TEMPO_RELOGIO} segundos!`, sobrevivencia: `Você tem ${dr.VIDAS} vidas: cada erro tira uma. Até onde você chega?` }[modo];
    ctl.status(explica);
    raiz.append(el('div', 'dr-explica', `<div class="dr-mini-raposa">${raposa('pensando')}</div><p>${explica}</p>`));
    const lista = el('div', 'dr-niveis');
    for (const n of dr.NIVEIS) {
      const d = dr.DIFICULDADES[n];
      const rec = dados.recordes[`${modo}-${n}`];
      const b = el('button', `dr-nivel dif-${n}`, `<span>${d.icone}</span><strong>${d.nome}</strong><small>${dr.doNivel(n).length} perguntas${rec ? ` · recorde ${rec.toLocaleString('pt-BR')}` : ''}</small>`);
      b.onclick = () => { ctl.som('clique'); comecar({ modo, dif: n }); };
      lista.append(b);
    }
    raiz.append(lista);
  }

  function treino() {
    pagina('dr-escolha');
    topo('🎯 Treino por categoria');
    ctl.status('Escolha uma categoria para treinar');
    const lista = el('div', 'dr-cats');
    for (const [id, c] of Object.entries(dr.CATEGORIAS)) {
      const total = dr.daCategoria(id).length;
      const ac = dados.stats.porCat[id] ?? 0;
      const b = el('button', 'dr-cat', `<span class="dr-cat-ic">${c.icone}</span><strong>${c.nome}</strong><small>${total} perguntas · ${ac} acertos</small>`);
      b.onclick = () => { ctl.som('clique'); comecar({ modo: 'treino', cat: id }); };
      lista.append(b);
    }
    raiz.append(lista);
  }

  function desafioDoDia() {
    const ja = dr.fezDesafioHoje(dados);
    comecar({ modo: ja ? 'diaRepetido' : 'dia' });
  }

  // ---------- A partida ----------
  function poolDe(cfg) {
    if (cfg.modo === 'treino') return dr.daCategoria(cfg.cat);
    if (cfg.modo === 'dia' || cfg.modo === 'diaRepetido') return dr.PERGUNTAS;
    return dr.doNivel(cfg.dif);
  }

  function comecar(cfg) {
    const p = { ...cfg, fila: [], i: 0, acertos: 0, erros: 0, pontos: 0, combo: 0, vidas: dr.VIDAS, inicio: Date.now(), usadas: new Set(), restante: dr.TEMPO_RELOGIO, acabou: false };
    if (cfg.modo === 'episodio') p.fila = dr.embaralhar(dr.episodio(cfg.episodio).ids.map((id) => dr.porId.get(id)));
    else if (cfg.modo === 'dia' || cfg.modo === 'diaRepetido') p.fila = dr.perguntasDoDia(dr.diaDe());
    else if (cfg.modo === 'rapida' || cfg.modo === 'treino') p.fila = dr.sortear(poolDe(cfg), dr.POR_EPISODIO, { recentes: dados.recentes });
    p.total = p.fila.length || null; // null = sem fim (relógio e sobrevivência)
    for (const q of p.fila) p.usadas.add(q.id);
    pergunta(p);
    if (cfg.modo === 'relogio') {
      const fim = () => p.inicio + dr.TEMPO_RELOGIO * 1000 + (p.bonusRelogio ?? 0);
      let ultimo = null;
      intervalo(() => {
        p.restante = Math.max(0, (fim() - Date.now()) / 1000);
        const barra = raiz.querySelector('.dr-tempo i');
        if (barra) barra.style.width = `${(p.restante / dr.TEMPO_RELOGIO) * 100}%`;
        const txt = raiz.querySelector('.dr-hud-tempo b');
        if (txt) txt.textContent = Math.ceil(p.restante);
        const s = Math.ceil(p.restante);
        if (s <= 5 && s !== ultimo && s > 0) { ultimo = s; ctl.som('tiquetaque'); }
        if (p.restante <= 0 && !p.acabou) terminar(p);
      }, 100, true);
    }
  }

  function proximaDaFila(p) {
    if (p.total) return p.fila[p.i] ?? null;
    if (!p.fila[p.i]) {
      const nova = dr.sortear(poolDe(p), 1, { recentes: dados.recentes, evitar: [...p.usadas] })[0]
        ?? dr.sortear(poolDe(p), 1, { recentes: dados.recentes })[0]; // acabaram as perguntas: recomeça
      p.fila[p.i] = nova;
      p.usadas.add(nova.id);
    }
    return p.fila[p.i];
  }

  function pergunta(p) {
    const q = proximaDaFila(p);
    if (!q) return terminar(p);
    pagina('dr-jogando');
    const { opcoes, certa } = dr.alternativas(q);
    const cat = dr.CATEGORIAS[q.cat];
    const dif = dr.DIFICULDADES[q.dif];
    const temRelogioPergunta = dados.relogio && p.modo !== 'relogio';
    const hud = el('div', 'dr-hud');
    const sair = el('button', 'dr-voltar', '✕');
    sair.setAttribute('aria-label', 'Sair da partida');
    sair.onclick = () => { ctl.som('clique'); if (confirmarSaida()) { p.acabou = true; inicio(); } };
    const contagem = p.total ? `<span class="dr-hud-n">${MODOS[p.modo].icone} <b>${p.i + 1}</b>/${p.total}</span>` : `<span class="dr-hud-n">${MODOS[p.modo].icone} <b>${p.acertos}</b> ${p.acertos === 1 ? 'acerto' : 'acertos'}</span>`;
    const extra = p.modo === 'sobrevivencia' ? `<span class="dr-hud-vidas" aria-label="${p.vidas} vidas">${'❤️'.repeat(p.vidas)}${'🤍'.repeat(dr.VIDAS - p.vidas)}</span>`
      : p.modo === 'relogio' ? `<span class="dr-hud-tempo">⏱️ <b>${Math.ceil(p.restante)}</b>s</span>` : '';
    hud.innerHTML = `${contagem}<span class="dr-hud-pontos">✨ <b>${p.pontos.toLocaleString('pt-BR')}</b></span>${p.combo >= 2 ? `<span class="dr-hud-combo">🔥 ${p.combo}</span>` : ''}${extra}`;
    hud.prepend(sair);
    raiz.append(hud);
    if (p.total) raiz.append(el('div', 'dr-pontinhos', p.fila.map((_, k) => `<i class="${k < p.i ? (p.res?.[k] ? 'ok' : 'x') : k === p.i ? 'agora' : ''}"></i>`).join('')));
    if (temRelogioPergunta || p.modo === 'relogio') raiz.append(el('div', 'dr-tempo', `<i style="width:${p.modo === 'relogio' ? (p.restante / dr.TEMPO_RELOGIO) * 100 : 100}%"></i>`));

    const cartao = el('div', 'dr-cartao-pergunta', `
      <div class="dr-chips"><span class="dr-chip">${cat.icone} ${cat.nome}</span><span class="dr-chip dif-${q.dif}">${dif.icone} ${dif.nome}</span></div>
      <p class="dr-pergunta">${esc(q.p)}</p>`);
    raiz.append(cartao);
    const lista = el('div', 'dr-opcoes');
    const botoes = opcoes.map((o, k) => {
      const b = el('button', 'dr-opcao', `<span class="dr-letra">${LETRAS[k]}</span><span class="dr-op-texto">${esc(o)}</span>`);
      b.onclick = () => responder(k);
      lista.append(b);
      return b;
    });
    raiz.append(lista);

    const ajudasBarra = el('div', 'dr-ajudas');
    const botoesAjuda = {};
    for (const [tipo, a] of Object.entries(dr.AJUDAS)) {
      if (tipo === 'tempo' && !temRelogioPergunta && p.modo !== 'relogio') continue;
      const b = el('button', 'dr-ajuda', `<span>${a.icone}</span><small>${a.nome}</small><b>${dados.ajudas[tipo]}</b>`);
      b.setAttribute('aria-label', `${a.nome}: ${a.texto} Você tem ${dados.ajudas[tipo]}.`);
      b.disabled = !(dados.ajudas[tipo] > 0);
      b.onclick = () => usarAjuda(tipo);
      botoesAjuda[tipo] = b;
      ajudasBarra.append(b);
    }
    raiz.append(ajudasBarra);
    const mascote = el('div', 'dr-mascote', `<div class="dr-mascote-raposa">${raposa('pensando')}</div><div class="dr-fala" aria-live="polite">${esc(falaInicial(p))}</div>`);
    raiz.append(mascote);
    ctl.status(p.total ? `Pergunta ${p.i + 1} de ${p.total}` : `${p.acertos} ${p.acertos === 1 ? 'acerto' : 'acertos'}`);

    let respondida = false;
    let limite = Date.now() + dr.TEMPO_PERGUNTA * 1000;
    let ultimoTique = null;
    const falar = (texto, humor) => {
      mascote.querySelector('.dr-fala').textContent = texto;
      if (humor) mascote.querySelector('.dr-mascote-raposa').innerHTML = raposa(humor);
    };
    if (temRelogioPergunta) {
      p.relogioPergunta = intervalo(() => {
        if (respondida) return;
        const resta = Math.max(0, (limite - Date.now()) / 1000);
        const barra = raiz.querySelector('.dr-tempo i');
        if (barra) { barra.style.width = `${(resta / dr.TEMPO_PERGUNTA) * 100}%`; barra.parentElement.classList.toggle('urgente', resta <= 5); }
        const s = Math.ceil(resta);
        if (s <= 5 && s > 0 && s !== ultimoTique) { ultimoTique = s; ctl.som('tiquetaque'); }
        if (resta <= 0) responder(-1);
      }, 100);
    }

    function usarAjuda(tipo) {
      if (respondida) return;
      const r = dr.usarAjuda(dados, tipo);
      if (r.erro) return;
      dados = r.dados;
      salvarDados();
      ctl.som('item');
      botoesAjuda[tipo].querySelector('b').textContent = dados.ajudas[tipo];
      botoesAjuda[tipo].disabled = true; // uma de cada por pergunta
      if (tipo === 'cinquenta') {
        for (const k of dr.eliminarDuas(opcoes, certa)) { botoes[k].disabled = true; botoes[k].classList.add('eliminada'); }
        falar('Tirei duas que com certeza não são! ✂️', 'feliz');
      } else if (tipo === 'tempo') {
        if (p.modo === 'relogio') { p.bonusRelogio = (p.bonusRelogio ?? 0) + 10000; } else { limite += 10000; }
        falar('Mais 10 segundinhos para pensar! ⏳', 'feliz');
      } else if (tipo === 'dica') {
        falar(dr.textoDica(q), 'pensando');
      } else if (tipo === 'pular') {
        respondida = true;
        p.usadas.add(q.id);
        const nova = dr.sortear(poolDe(p), 1, { recentes: dados.recentes, evitar: [...p.usadas] })[0];
        if (nova) { p.fila[p.i] = nova; p.usadas.add(nova.id); } else if (p.total) { p.fila[p.i] = q; }
        pergunta(p);
      }
    }

    function responder(k) {
      if (respondida || p.acabou) return;
      respondida = true;
      if (p.relogioPergunta) { clearInterval(p.relogioPergunta); p.relogioPergunta = null; }
      const acertou = k === certa;
      const sobra = temRelogioPergunta ? Math.max(0, (limite - Date.now()) / 1000) : (p.modo === 'relogio' ? 0 : dr.TEMPO_PERGUNTA / 2);
      p.res = p.res ?? [];
      p.res[p.i] = acertou;
      if (acertou) {
        p.combo += 1;
        p.acertos += 1;
        const ganho = dr.pontosDaResposta(q.dif, p.combo, sobra);
        p.pontos += ganho;
        ctl.som('acerto');
        mostrarPontos(`+${ganho}${p.combo >= 3 ? ` · combo ${p.combo}!` : ''}`);
      } else {
        p.combo = 0;
        p.erros += 1;
        if (p.modo === 'sobrevivencia') p.vidas -= 1;
        ctl.som('erro');
      }
      dados = dr.registrarResposta(dados, q, acertou, p.combo);
      salvarDados();
      for (const [j, b] of botoes.entries()) {
        b.disabled = true;
        if (j === certa) b.classList.add('certa');
        else if (j === k) b.classList.add('errada');
      }
      for (const b of Object.values(botoesAjuda)) b.disabled = true;
      const hudP = raiz.querySelector('.dr-hud-pontos b');
      if (hudP) hudP.textContent = p.pontos.toLocaleString('pt-BR');
      const fimDaPartida = (p.total && p.i + 1 >= p.total) || (p.modo === 'sobrevivencia' && p.vidas <= 0);
      if (p.modo === 'relogio') {
        falar(acertou ? 'Isso! ✨' : `Era: ${q.c}`, acertou ? 'festa' : 'triste');
        const ok = ctl.ativa();
        setTimeout(() => { if (ok() && !p.acabou) { p.i += 1; pergunta(p); } }, acertou ? 550 : 1100);
        return;
      }
      falar(acertou ? frase(FRASES_ACERTO, p.combo) : (k < 0 ? 'O tempo acabou! ⏰' : frase(FRASES_ERRO)), acertou ? 'festa' : 'triste');
      const cur = el('div', `dr-curiosidade ${acertou ? 'ok' : 'x'}`, `
        <strong>${acertou ? '🎉 Acertou!' : k < 0 ? '⏰ O tempo acabou' : '💭 Não foi dessa vez'}</strong>
        ${acertou ? '' : `<p class="dr-certa">Resposta certa: <b>${esc(q.c)}</b></p>`}
        <p class="dr-info">💡 ${esc(q.info)}</p>
        <button class="botao dr-proxima">${fimDaPartida ? 'Ver resultado 🏁' : 'Próxima ▶'}</button>`);
      raiz.querySelector('.dr-mascote').after(cur);
      const prox = cur.querySelector('.dr-proxima');
      prox.onclick = () => {
        ctl.som('clique');
        if (fimDaPartida) terminar(p);
        else { p.i += 1; pergunta(p); }
      };
      prox.focus?.({ preventScroll: true });
      if (cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', behavior: reduzido() ? 'auto' : 'smooth' });
    }
  }

  function mostrarPontos(texto) {
    const b = el('div', 'dr-pontos-voando', texto);
    raiz.append(b);
    setTimeout(() => b.remove(), 1200);
  }
  function confirmarSaida() {
    return typeof confirm !== 'function' || confirm('Sair da partida? O que você já respondeu fica contando nas estatísticas.');
  }

  const FRASES_ACERTO = ['Daebak! Você manda bem! ✨', 'Isso mesmo! Hwaiting! 💪', 'Acertou! Merece um chimaek! 🍗', 'Uau, que fã! 💖', 'Perfeito! A Raposinha aprova! 🦊'];
  const FRASES_ERRO = ['Aigoo… quase! Leia a curiosidade 💭', 'Tudo bem, gwaenchana! Na próxima vai 💪', 'Ops! Agora você já sabe essa 😉'];
  function frase(lista, combo = 0) {
    if (combo >= 10) return `${combo} seguidas! Você é uma lenda da Hallyu! 👑`;
    if (combo >= 5) return `${combo} seguidas! Que maratona! 🔥`;
    return lista[Math.floor(Math.random() * lista.length)];
  }
  function falaInicial(p) {
    if (p.modo === 'relogio') return 'Rápido, rápido! ⏱️';
    if (p.modo === 'sobrevivencia') return p.vidas < dr.VIDAS ? `Cuidado: ${p.vidas} ${p.vidas === 1 ? 'vida' : 'vidas'}!` : 'Três vidas. Vamos lá!';
    if (p.i === 0) return 'Pense com calma. Você consegue! 🍀';
    return ['Hmm, essa é boa…', 'Qual será? 🤔', 'Essa eu adoro!', 'Vai fundo! Hwaiting!'][p.i % 4];
  }

  // ---------- Resultado ----------
  function terminar(p) {
    if (p.acabou) return;
    p.acabou = true;
    limpar();
    pararPartida();
    const tempo = Math.round((Date.now() - p.inicio) / 1000);
    const respondidas = p.total ?? (p.acertos + p.erros);
    const r = dr.fecharPartida(dados, { modo: p.modo, dif: p.dif, cat: p.cat, episodio: p.episodio, acertos: p.acertos, total: respondidas, pontos: p.pontos, erros: p.erros });
    dados = r.dados;
    if (r.moedas) prefs.carteira.moedas = (prefs.carteira.moedas ?? 0) + r.moedas;
    salvarDados();

    pagina('dr-resultado-tela');
    const venceu = p.modo === 'episodio' ? r.estrelas >= 1 : p.acertos >= Math.ceil(respondidas / 2);
    const est = p.modo === 'episodio' ? r.estrelas : dr.estrelasDe(p.acertos, respondidas || 1);
    const titulo = p.modo === 'episodio' ? (r.estrelas >= 1 ? `Episódio ${dr.episodio(p.episodio).ep} concluído!` : 'Quase lá!')
      : p.modo === 'relogio' ? 'O tempo acabou!' : p.modo === 'sobrevivencia' ? 'Fim da sobrevivência!' : venceu ? 'Muito bem!' : 'Boa tentativa!';
    const quem = p.modo === 'episodio' ? `${dr.TEMPORADAS[dr.episodio(p.episodio).temporada - 1].icone} Temporada ${dr.episodio(p.episodio).temporada}`
      : p.modo === 'treino' ? `${dr.CATEGORIAS[p.cat].icone} ${dr.CATEGORIAS[p.cat].nome}`
        : p.dif ? `${MODOS[p.modo].icone} ${MODOS[p.modo].nome} · ${dr.DIFICULDADES[p.dif].nome}` : `${MODOS[p.modo].icone} ${MODOS[p.modo].nome}`;
    const caixa = el('div', `dr-resultado ${venceu ? 'venceu' : 'perdeu'}`);
    caixa.innerHTML = `
      <div class="dr-res-raposa">${raposa(venceu ? 'festa' : 'triste')}</div>
      <small class="dr-res-modo">${quem}</small>
      <h4>${titulo}</h4>
      <div class="dr-res-estrelas" aria-label="${est} de 3 estrelas">${[1, 2, 3].map((i) => `<span class="${i <= est ? 'on' : ''}" style="--atraso:${i * 0.25}s">★</span>`).join('')}</div>
      <div class="dr-res-numeros">
        <span><b>${p.acertos}</b><small>${p.total ? `de ${p.total}` : ''} acertos</small></span>
        <span><b>${p.pontos.toLocaleString('pt-BR')}</b><small>pontos</small></span>
        <span><b>${Math.floor(tempo / 60)}:${String(tempo % 60).padStart(2, '0')}</b><small>tempo</small></span>
      </div>
      ${r.recorde ? '<p class="dr-res-recorde">🏆 Novo recorde!</p>' : ''}
      ${r.moedas ? `<p class="dr-res-moedas">+${r.moedas} ${MOEDA}</p>` : r.moedasPrevistas ? '<p class="dr-res-sem">Você já ganhou as moedas de hoje no quiz. Volte amanhã! 🌙</p>' : p.modo === 'episodio' && r.estrelasAntes >= 1 && r.estrelas <= r.estrelasAntes ? '<p class="dr-res-sem">Faça mais estrelas que antes para ganhar moedas</p>' : p.modo === 'diaRepetido' ? '<p class="dr-res-sem">O prêmio do desafio é uma vez por dia 😉</p>' : ''}
      ${r.ajudasGanhas.length ? `<p class="dr-res-ajudas">Presente: ${r.ajudasGanhas.map((t) => `${dr.AJUDAS[t].icone} ${dr.AJUDAS[t].nome}`).join(', ')}</p>` : ''}`;
    raiz.append(caixa);
    const novos = el('div', 'dr-novidades');
    for (const c of r.novasConquistas) novos.append(el('div', 'dr-novidade', `<span>${c.icone}</span><span><small>Conquista nova!</small><b>${esc(c.nome)}</b></span>`));
    for (const f of r.novasFigurinhas) novos.append(el('div', 'dr-novidade fig', `${figurinhaSvg(f.id)}<span><small>Figurinha nova!</small><b>${esc(f.nome)}</b></span>`));
    if (novos.children.length) raiz.append(novos);

    const acoes = el('div', 'dr-linha dr-res-acoes');
    const add = (texto, classe, fn) => { const b = el('button', `botao ${classe}`, texto); b.onclick = () => { ctl.som('clique'); fn(); }; acoes.append(b); return b; };
    if (p.modo === 'episodio') {
      const prox = dr.EPISODIOS[p.episodio];
      if (r.estrelas >= 1 && prox) add(`Próximo episódio ▶`, '', () => introEpisodio(prox));
      add('🔁 Jogar de novo', 'secundario', () => comecar({ modo: 'episodio', episodio: p.episodio, dif: p.dif }));
      add('🗺️ Mapa', 'secundario', () => mapa());
    } else if (p.modo === 'dia' || p.modo === 'diaRepetido') {
      add('Menu do quiz', '', inicio);
    } else {
      add('🔁 Jogar de novo', '', () => comecar({ modo: p.modo, dif: p.dif, cat: p.cat }));
      add('Menu do quiz', 'secundario', inicio);
    }
    raiz.append(acoes);
    if (venceu) { confete(); ctl.som('fanfarra'); }
    if (r.novasConquistas.length || r.novasFigurinhas.length) setTimeout(() => ctl.som('premio'), 700);
    if (r.moedas) setTimeout(() => ctl.som('moeda'), 400);
    const texto = `${titulo} ${p.acertos} ${p.acertos === 1 ? 'acerto' : 'acertos'}, ${p.pontos} pontos${r.moedas ? `, +${r.moedas} moedas` : ''}`;
    ctl.fim(p.modo === 'relogio' || p.modo === 'sobrevivencia' ? 'concluida' : venceu ? 'vitoria' : 'derrota', texto, null, { modo: p.modo, acertos: p.acertos, pontos: p.pontos, tempo: venceu && p.total ? tempo : undefined });
  }

  function confete() {
    if (reduzido()) return;
    const c = el('div', 'dr-confete');
    const cores = ['#e85d8a', '#ffd34d', '#4aa8ff', '#2fbf71', '#ff8a3d', '#8e5bd6'];
    for (let k = 0; k < 48; k++) {
      const i = document.createElement('i');
      i.style.left = `${Math.random() * 100}%`;
      i.style.background = cores[k % cores.length];
      i.style.animationDelay = `${Math.random() * 0.6}s`;
      i.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
      i.style.setProperty('--giro', `${Math.random() * 720 - 360}deg`);
      c.append(i);
    }
    raiz.append(c);
    setTimeout(() => c.remove(), 3500);
  }

  // ---------- Conquistas ----------
  function conquistas() {
    pagina('dr-conquistas');
    topo('🏆 Conquistas');
    const n = Object.keys(dados.conquistas).length;
    ctl.status(`${n} de ${dr.CONQUISTAS.length} conquistas`);
    const t = dr.tituloDe(dados.stats.acertos);
    raiz.append(el('div', 'dr-titulos', dr.TITULOS.map((x) => `<span class="${dados.stats.acertos >= x.min ? 'on' : ''}${x.nome === t.nome ? ' atual' : ''}"><i>${x.icone}</i><b>${x.nome}</b><small>${x.min} acertos</small></span>`).join('')));
    const grade = el('div', 'dr-grade-conq');
    for (const c of dr.CONQUISTAS) {
      const ok = dados.conquistas[c.id];
      grade.append(el('div', `dr-conq${ok ? ' on' : ''}`, `<span class="dr-conq-ic">${ok ? c.icone : '🔒'}</span><b>${esc(c.nome)}</b><small>${esc(c.texto)}</small>`));
    }
    raiz.append(grade);
  }

  // ---------- Álbum ----------
  function album() {
    pagina('dr-album');
    topo('📔 Álbum de figurinhas');
    const n = Object.keys(dados.figurinhas).length;
    ctl.status(`${n} de ${dr.FIGURINHAS.length} figurinhas`);
    raiz.append(el('p', 'dr-sub', `<b>${n}</b> de ${dr.FIGURINHAS.length} figurinhas coladas`));
    const grade = el('div', 'dr-grade-fig');
    for (const f of dr.FIGURINHAS) {
      const ok = !!dados.figurinhas[f.id];
      const prog = f.cat ? Math.min(f.meta, dados.stats.porCat[f.cat] ?? 0) : null;
      grade.append(el('div', `dr-fig${ok ? ' on' : ''}`, `${figurinhaSvg(f.id, ok)}<b>${ok ? esc(f.nome) : '???'}</b><small>${ok ? '✓ colada' : `${esc(dr.textoFigurinha(f))}${prog !== null ? ` (${prog}/${f.meta})` : ''}`}</small>`));
    }
    raiz.append(grade);
  }

  // ---------- Loja ----------
  function loja() {
    pagina('dr-loja');
    topo('🛍️ Loja do quiz');
    ctl.status('Compre ajudas e temas com as moedas do app');
    raiz.append(el('div', 'dr-explica', `<div class="dr-mini-raposa">${raposa('feliz')}</div><p>As moedas ${MOEDA} são as mesmas dos outros jogos. Você tem <b>${moedas().toLocaleString('pt-BR')}</b>.</p>`));
    raiz.append(el('h4', 'dr-secao', 'Ajudas'));
    const lista = el('div', 'dr-loja-lista');
    for (const [tipo, a] of Object.entries(dr.AJUDAS)) {
      const item = el('div', 'dr-item', `<span class="dr-item-ic">${a.icone}</span><span class="dr-item-txt"><b>${a.nome}</b><small>${a.texto}</small><small>Você tem <b>${dados.ajudas[tipo]}</b></small></span>`);
      const b = el('button', 'botao dr-comprar', `${MOEDA} ${a.preco}`);
      b.disabled = moedas() < a.preco;
      b.setAttribute('aria-label', `Comprar ${a.nome} por ${a.preco} moedas`);
      b.onclick = () => {
        const r = dr.comprarAjuda(prefs.carteira, dados, tipo);
        if (r.erro) { aviso(r.erro, 'erro'); ctl.som('erro'); return; }
        prefs.carteira = r.carteira;
        dados = { ...r.dados, stats: { ...r.dados.stats, compras: r.dados.stats.compras + 1 } };
        dados = dr.verificarPremios(dados).dados;
        salvarDados();
        ctl.som('moeda');
        loja();
        aviso(`Comprou ${a.icone} ${a.nome}!`, 'ok');
      };
      item.append(b);
      lista.append(item);
    }
    raiz.append(lista);
    raiz.append(el('h4', 'dr-secao', 'Temas do quiz'));
    const temas = el('div', 'dr-temas');
    for (const t of dr.TEMAS) {
      const tem = dados.temas.includes(t.id);
      const usando = dados.tema === t.id;
      const c = el('div', `dr-tema-cartao${usando ? ' usando' : ''}`, `<span class="dr-tema-amostra" style="background:linear-gradient(135deg, ${t.cores[0]}, ${t.cores[1]})"><i style="background:${t.cores[2]}"></i></span><b>${t.nome}</b>`);
      const b = el('button', `botao ${tem ? 'secundario' : ''}`, usando ? '✓ Usando' : tem ? 'Usar' : `${MOEDA} ${t.preco}`);
      b.disabled = usando || (!tem && moedas() < t.preco);
      b.onclick = () => {
        if (tem) { dados = { ...dados, tema: t.id }; salvarDados(); ctl.som('clique'); loja(); return; }
        const r = dr.comprarTema(prefs.carteira, dados, t.id);
        if (r.erro) { aviso(r.erro, 'erro'); ctl.som('erro'); return; }
        prefs.carteira = r.carteira;
        dados = { ...r.dados, stats: { ...r.dados.stats, compras: r.dados.stats.compras + 1 } };
        dados = dr.verificarPremios(dados).dados;
        salvarDados();
        ctl.som('moeda');
        loja();
        aviso(`Tema ${t.nome} liberado!`, 'ok');
      };
      c.append(b);
      temas.append(c);
    }
    raiz.append(temas);
    raiz.append(el('p', 'dr-sub', `Moedas que ainda dá para ganhar hoje no quiz: <b>${dr.moedasRestantesHoje(dados)}</b> de ${dr.LIMITE_MOEDAS_DIA}`));
  }

  // ---------- Recordes ----------
  function recordes() {
    pagina('dr-recordes');
    topo('📊 Recordes');
    ctl.status('Suas melhores pontuações');
    const s = dados.stats;
    raiz.append(el('div', 'dr-stats', `
      <span><b>${s.respondidas}</b><small>respondidas</small></span>
      <span><b>${s.respondidas ? Math.round((s.acertos / s.respondidas) * 100) : 0}%</b><small>de acertos</small></span>
      <span><b>${s.melhorCombo}</b><small>maior combo</small></span>
      <span><b>${s.partidas}</b><small>partidas</small></span>`));
    const tab = el('table', 'dr-tabela');
    const linhas = [];
    for (const m of ['rapida', 'relogio', 'sobrevivencia']) {
      linhas.push(`<tr><th>${MODOS[m].icone} ${MODOS[m].nome}</th>${dr.NIVEIS.map((n) => { const v = dados.recordes[`${m}-${n}`]; return `<td>${v ? v.toLocaleString('pt-BR') : '—'}</td>`; }).join('')}</tr>`);
    }
    tab.innerHTML = `<thead><tr><th>Modo</th>${dr.NIVEIS.map((n) => `<th>${dr.DIFICULDADES[n].icone}<span class="sr">${dr.DIFICULDADES[n].nome}</span></th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody>`;
    raiz.append(tab);
    raiz.append(el('div', 'dr-stats', `
      <span><b>${s.melhorRelogio}</b><small>acertos em 60 s</small></span>
      <span><b>${s.melhorSobrevivencia}</b><small>na sobrevivência</small></span>
      <span><b>${(dados.recordes.dia ?? 0).toLocaleString('pt-BR')}</b><small>pontos no desafio do dia</small></span>`));
    raiz.append(el('h4', 'dr-secao', 'Acertos por categoria'));
    const cats = el('div', 'dr-cat-barras');
    const max = Math.max(1, ...Object.values(s.porCat));
    for (const [id, c] of Object.entries(dr.CATEGORIAS)) {
      const v = s.porCat[id] ?? 0;
      cats.append(el('div', 'dr-cat-barra', `<span>${c.icone} ${c.nome}</span><i><em style="width:${(v / max) * 100}%"></em></i><b>${v}</b>`));
    }
    raiz.append(cats);
  }

  inicio();
  return { reiniciar() { inicio(); } };
}
