// Tela do Céu Aberto: o voo livre no Arquipélago Azul com o Sabiá, o Gavião, o Albatroz ou o Condor. A
// física fica em voo.js, o mundo em voo-mundo.js, o 3D em voo3d.js, o painel em voo-painel.js, o mapa
// em voo-mapa.js, os sons em voo-som.js, as lições da Escola de Aviação em voo-escola.js, as missões
// especiais em voo-missoes.js e os aviões e as panes surpresa em voo-avioes.js; aqui ficam a escolha do
// voo, a Escola (lista, apresentação, instrutor, metas e nota), os controles na tela (manche, potência,
// flaps, freio, leme, trem, fumaça, manivela, câmeras), a bússola, o minimapa e o mapa, o teclado, a
// inclinação do celular e o laço do jogo.
import { el, MOEDA } from '../comum.js';
import { prefs, guardar, perfilAtual } from '../dados.js';
import * as voz from '../voz.js';
import * as V from '../voo.js';
import * as E from '../voo-escola.js';
import * as A from '../voo-avioes.js';
import * as MI from '../voo-missoes.js';
import * as mundo from '../voo-mundo.js';
import { layoutPainel, desenharPainel } from '../voo-painel.js';
import { criarSomDoVoo } from '../voo-som.js';
import { prepararFundo, desenharMapa, desenharMinimapa, desenharFita, desenharRosa } from '../voo-mapa.js';

export const INFO = {
  id: 'voo',
  nome: 'Céu Aberto',
  descricao: 'Simulador de voo: decole, voe e pouse o Sabiá, o Gavião, o Albatroz, o Condor e o jato Falcão',
  solo: true,
  semNivel: true,
  rotuloNovo: '🎲 Voo surpresa',
  regras: [
    'Você pilota o Sabiá, um monomotor de treinamento, no Arquipélago Azul: a Ilha Azul (com o Pico do Condor nevado, a Vila do Porto, o rio, a lagoa e o farol), a Ilha da Serra e a Ilha da Baía. Ele voa de verdade: precisa de velocidade para sustentar, perde velocidade quando sobe e estola se o nariz ficar alto demais e devagar.',
    'São cinco aviões: o Sabiá (treinador) e o jato Falcão (o mais rápido, com fogo no motor e rastro branco; reduza a potência bem antes de pousar), liberados para todo mundo, o Gavião (acrobático, ágil, faz looping e solta fumaça colorida; abre com a lição 6), o Albatroz (hidroavião com flutuadores: decola e pousa só na água, na raia de boias da Base de Hidroavião, no mar calmo ou na Lagoa Verde; abre com a lição 9) e o Condor (bimotor rápido, com trem de pouso que recolhe e precisa de pista comprida; abre com as 12 lições). No Condor e no Falcão, toque em TREM para recolher e baixar as rodas: se descer para pousar com o trem recolhido, toca o pi-pi-pi; pousar de barriga não vale!',
    'Na aba 🎓 Escola de Aviação há 12 lições, uma abrindo a outra: conhecer a cabine, taxiar, decolar, subir e nivelar, curvas, estol, circuito de tráfego, primeiro pouso, arremeter, vento cruzado, voo noturno e pane no motor. O instrutor explica em balões (dá para pausar e repetir), as metas ganham ✓ e cada lição vale de 1 a 3 estrelas, com 10 moedas ' + MOEDA + ' por estrela nova. Quem completa as 12 ganha a Carteira de Piloto Mirim. Embaixo das lições ficam as missões especiais, três de cada avião novo: Looping, Tonneau e Show aéreo com fumaça (Gavião); primeiro pouso na água, táxi até o píer e voo para a Lagoa Verde (Albatroz); trem de pouso, viagem até a pista curta da Serra e voo com um motor só (Condor).',
    'No voo livre dá para ligar as “Panes surpresa”: em algum momento do voo o motor para (no Condor, só um), o combustível vaza, os flaps travam, o trem não baixa (no Condor e no Falcão: segure o botão MANIVELA uns segundos) ou o velocímetro trava. A torre avisa e dá a dica; pousar inteiro depois da pane vale 10 moedas a mais.',
    'Há quatro aeroportos, e pousar em qualquer um vale: Ilha Azul (pista grande 09/27, com torre e PAPI), Aeroporto da Serra (pista curta 11/29 num platô entre montanhas, com vento de montanha), Fazenda (pista de terra 08/26, que freia mais; cuidado com as vacas) e Base de Hidroavião (numa baía calma com boias e píer; o Sabiá usa a pista de terra 06/24 ao lado).',
    'Escolha o aeroporto de partida, se começa na cabeceira (pronto para decolar) ou no ar (a uns 3 km e 1.000 pés, alinhado para pousar), a hora (manhã dourada, meio-dia, pôr do sol ou noite, com estrelas, lua e as luzes das pistas e das vilas), o tempo (sol, nuvens, mar de nuvens, com os picos saindo da camada branca, chuva ou neblina) e o vento (calmo, fraco ou forte, com rajadas). Perto das montanhas o ar balança um pouco. O botão “Voo surpresa” sorteia tudo.',
    'Para decolar: potência toda para cima, deixe correr até uns 55 nós e puxe o manche de leve. Suba a uns 65 a 75 nós. Para curvar, incline o manche para o lado; para nivelar, solte.',
    'Para pousar: alinhe com a pista, reduza a potência, baixe os flaps e desça a uns 60 a 65 nós. As quatro luzes do PAPI, do lado esquerdo da pista, mostram a rampa: duas brancas e duas vermelhas é o certo; tudo branco é alto demais; tudo vermelho, baixo demais. Pouco antes de encostar, puxe de leve para tocar suave, e use o freio no chão.',
    'No celular, deitado: o manche fica à esquerda (arraste a bolinha; puxar para baixo levanta o nariz) ou, se você escolher, é só inclinar o celular. A potência fica à direita, com os botões de flaps (cada toque desce 10°, até 30°, e depois sobe de 10 em 10), freio (segure), leme e câmera.',
    'Câmeras: cabine, perseguição, perseguição longe, lateral, de frente, na cauda, torre (do aeroporto mais perto, com zoom), de cima e livre (arraste a tela para girar em volta do avião, dois dedos dão zoom, toque duplo volta). O botão CÂMERA passa por elas; segure o botão para escolher direto.',
    'No computador, além disso: G recolhe ou baixa o trem (Condor), X liga a fumaça (Gavião) e segurar H gira a manivela de emergência do trem.',
    'Para se orientar: nas vistas de fora, a fita no alto mostra a proa e os pontos cardeais (N, L, S, O) e o ✈ amarelo marca o aeroporto mais perto, com a distância; a rosa dos ventos mostra onde fica o norte. O minimapa no canto mostra as ilhas em volta (toque para girar com a proa ou deixar o norte para cima; segure para abrir o mapa). O botão 🗺️ abre o mapa grande, com a distância e o rumo de cada aeroporto: toque num deles para traçar a rota.',
    'No computador: setas ou W A S D no manche (seta para baixo ou S puxa o nariz para cima), Q e E no leme, Shift ou + para mais potência, Ctrl ou − para menos, F baixa os flaps e V recolhe, B segura o freio, C troca a câmera, M abre o mapa e P ou Esc pausa.',
    'Ajuda ao piloto: no Fácil o avião não deixa estolar nem inclinar demais, nivela as asas quando você solta o manche e mexe o leme sozinho; no Médio só o leme é automático e há o aviso de estol na tela; no Realista é tudo com você.',
    'A torre (ou o rádio) de cada aeroporto fala com você por mensagens no alto da tela. Cada pouso ganha uma nota (suave, firme ou duro, e se foi no centro da pista) e, se for na pista, de 5 a 15 moedas ' + MOEDA + ', até 45 por dia. Se o avião encostar no chão, na água, num prédio ou numa árvore fora da hora, é só tentar de novo.',
  ],
};

export const ICONE = '<svg viewBox="0 0 12 12"><defs><linearGradient id="voo-ic" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f9be8"/><stop offset="1" stop-color="#cdeaff"/></linearGradient></defs><rect width="12" height="12" rx="2" fill="url(#voo-ic)"/><ellipse cx="3" cy="3" rx="1.6" ry=".5" fill="#fff" opacity=".9"/><ellipse cx="9.4" cy="2.2" rx="1.3" ry=".4" fill="#fff" opacity=".8"/><path d="M0 9.4q2.5-1 5 0t7-.4V10a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2Z" fill="#2f86d6"/><path d="M2.4 9.6q1.6-1.1 3.4-.3l-.6.5Z" fill="#7cc05a"/><g transform="rotate(-14 6 6)"><path d="M1.6 5.6h8.8l-.2.6H1.8Z" fill="#f6f3ec"/><path d="M1.6 5.6h1.1l-.1.6h-1Z M10.4 5.6H9.3l.1.6h1Z" fill="#e8453c"/><ellipse cx="6" cy="6.6" rx="1.5" ry=".75" fill="#f6f3ec"/><path d="M5.7 4.6h.6l.1 1.4h-.8Z" fill="#e8453c"/><ellipse cx="6" cy="6.3" rx=".6" ry=".35" fill="#6fb7ef"/><circle cx="5.2" cy="7.6" r=".28" fill="#333"/><circle cx="6.8" cy="7.6" r=".28" fill="#333"/></g></svg>';

const fmt = (n) => Math.round(n).toLocaleString('pt-BR');
const opcoes = () => (prefs.voo = V.normalizarOpcoes(prefs.voo));

function pousos() { return prefs.historico.filter((h) => h.j === 'voo' && h.r === 'vitoria'); }

export function resumo() {
  const p = pousos();
  const melhor = p.reduce((m, h) => Math.max(m, h.estrelas ?? 0), 0);
  const est = melhor ? ` · melhor ${'★'.repeat(melhor)}` : '';
  return {
    cartao: p.length ? `<b>${p.length}</b> ${p.length === 1 ? 'pouso' : 'pousos'}${est}` : 'Nenhum pouso ainda',
    placar: `<span class="lado"><span class="avatar voce">🛬</span>Pousos <span class="num">${p.length}</span></span><span class="x">·</span><span class="lado">Melhor nota <span class="num">${melhor ? '★'.repeat(melhor) : '—'}</span></span>`,
    painel: { valor: String(p.length), rotulo: p.length === 1 ? 'pouso' : 'pousos', sub: melhor ? `melhor nota: ${melhor} ${melhor === 1 ? 'estrela' : 'estrelas'}` : 'decole e pouse o Sabiá' },
  };
}

const HEROI = `<svg viewBox="0 0 320 150" aria-hidden="true">
  <defs><linearGradient id="voo-ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f9be8"/><stop offset=".7" stop-color="#bfe3ff"/><stop offset="1" stop-color="#e9f6ff"/></linearGradient>
  <linearGradient id="voo-mar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d8fd0"/><stop offset="1" stop-color="#1f5d99"/></linearGradient></defs>
  <rect width="320" height="150" fill="url(#voo-ceu)"/>
  <circle cx="272" cy="34" r="14" fill="#fff6c9"/>
  <g fill="#fff" opacity=".92"><ellipse cx="64" cy="34" rx="26" ry="8"/><ellipse cx="82" cy="28" rx="16" ry="9"/><ellipse cx="208" cy="22" rx="20" ry="6"/><ellipse cx="220" cy="18" rx="11" ry="6"/></g>
  <rect y="104" width="320" height="46" fill="url(#voo-mar)"/>
  <path d="M30 108 L80 84 L104 92 L140 70 L176 90 L210 98 L250 108Z" fill="#6aa35c"/>
  <path d="M140 70 L150 77 L131 76Z" fill="#fff"/>
  <path d="M20 109 Q130 96 262 109Z" fill="#e9d6a5"/>
  <path d="M60 106 L190 102 L192 105 L62 109Z" fill="#4a4d55"/>
  <g transform="translate(206 100)"><rect width="4" height="9" fill="#fff"/><rect y="2.5" width="4" height="2" fill="#e33"/><circle cx="2" cy="-1" r="2" fill="#ffd84a"/></g>
  <path d="M70 92 Q150 60 214 56" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="4 7" stroke-linecap="round" opacity=".85"/>
  <g transform="translate(226 54) rotate(-10)">
    <path d="M-44 -4 H44 L43 0 H-43Z" fill="#f6f3ec"/>
    <path d="M-44 -4 H-36 L-36.5 0 H-43Z M44 -4 H36 L36.5 0 H43Z" fill="#e8453c"/>
    <ellipse cx="0" cy="4" rx="13" ry="7" fill="#f6f3ec"/>
    <ellipse cx="0" cy="1.5" rx="7" ry="3.6" fill="#7fc7ff"/>
    <path d="M-2.5 -17 H2.5 L3 -3 H-3Z" fill="#e8453c"/>
    <path d="M-16 8 H16 L15 10.5 H-15Z" fill="#f6f3ec"/>
    <line x1="-12" y1="-2" x2="-6" y2="7" stroke="#cfcac0" stroke-width="1.2"/><line x1="12" y1="-2" x2="6" y2="7" stroke="#cfcac0" stroke-width="1.2"/>
    <g fill="#333"><circle cx="-8" cy="14" r="2.6"/><circle cx="8" cy="14" r="2.6"/></g>
    <circle cx="0" cy="5" r="1.6" fill="#e8453c"/>
  </g>
</svg>`;

const TEXTO_PANE = {
  agua: 'O avião encostou na água. Avião de rodas não pousa no mar: só o Albatroz, que tem flutuadores!',
  terreno: 'O Sabiá encostou no chão (ou num morro) fora da hora. Perto das montanhas, voe mais alto; perto do chão, asas niveladas.',
  'pouso-duro': 'O pouso foi forte demais para o trem de pouso. Na próxima, desça mais devagar e puxe de leve pouco antes de encostar.',
  predio: 'O Sabiá chegou perto demais de um prédio.',
  arvore: 'O Sabiá raspou nas árvores. Perto da pista, fique na rampa (o PAPI ajuda) e suba logo depois de decolar.',
};
// o texto da pane com o nome do avião (os do Sabiá ficam como eram)
function textoPane(motivo, tipo) {
  if ((tipo ?? 'sabia') === 'sabia' && TEXTO_PANE[motivo]) return TEXTO_PANE[motivo];
  if (motivo === 'agua') return TEXTO_PANE.agua;
  const nome = A.aviao(tipo).nome;
  return MI.textoDaPane(motivo, nome);
}
// desenho pequeno de cada avião (cartões do voo livre e das missões)
const SILHUETA = {
  sabia: '<svg viewBox="0 0 64 32" aria-hidden="true"><path d="M6 11h52l-1 3H7Z" fill="#f6f3ec"/><path d="M6 11h7l-.3 3H7Z M58 11h-7l.3 3H57Z" fill="#e8453c"/><ellipse cx="32" cy="17" rx="11" ry="5" fill="#f6f3ec"/><ellipse cx="33" cy="14.5" rx="5" ry="2.6" fill="#7fc7ff"/><path d="M44 16l12-4 1 3-12 4Z" fill="#f6f3ec"/><path d="M53 6h3l1 8h-4Z" fill="#e8453c"/><path d="M20 15h-2v6h2Z" fill="#e8453c"/><g fill="#333"><circle cx="28" cy="24" r="2"/><circle cx="37" cy="24" r="2"/></g></svg>',
  gaviao: '<svg viewBox="0 0 64 32" aria-hidden="true"><path d="M8 19h48l-1 3H9Z" fill="#e8453c"/><path d="M8 19h5v3H9Z M56 19h-5v3h4Z" fill="#fff"/><ellipse cx="32" cy="17" rx="12" ry="4.5" fill="#e8453c"/><ellipse cx="31" cy="13.5" rx="4.5" ry="3" fill="#7fc7ff"/><path d="M44 16l11-3 1 2-11 4Z" fill="#e8453c"/><path d="M52 7h3l1 7h-4Z" fill="#fff"/><path d="M20 15h-2v5h2Z" fill="#ffd84a"/><path d="M57 14q6 1 7 3" stroke="#ffd84a" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="30" cy="24" r="1.8" fill="#333"/></svg>',
  albatroz: '<svg viewBox="0 0 64 32" aria-hidden="true"><path d="M4 8h56l-1 3H5Z" fill="#f6f3ec"/><path d="M4 8h7l-.3 3H5Z M60 8h-7l.3 3H59Z" fill="#2f7fd8"/><ellipse cx="32" cy="15" rx="11" ry="5" fill="#f6f3ec"/><ellipse cx="33" cy="12.5" rx="5" ry="2.6" fill="#7fc7ff"/><path d="M44 14l12-4 1 3-12 4Z" fill="#f6f3ec"/><path d="M53 4h3l1 8h-4Z" fill="#2f7fd8"/><path d="M14 25h34q4 0 3 2H16q-4 0-2-2Z" fill="#e8e4da"/><path d="M26 19l-3 6M38 19l3 6" stroke="#9aa0a8" stroke-width="1.4"/><path d="M8 29q8-2 16 0t16 0 16 0" stroke="#7fc7ff" stroke-width="1.5" fill="none"/></svg>',
  condor: '<svg viewBox="0 0 64 32" aria-hidden="true"><path d="M5 18h54l-1 3H6Z" fill="#f6f3ec"/><path d="M5 18h6l-.3 3H6Z M59 18h-6l.3 3H58Z" fill="#1f4e8c"/><path d="M14 16h28q8 0 10 2v3H14q-6 0-6-2.5T14 16Z" fill="#f6f3ec"/><path d="M14 18.5h38" stroke="#1f4e8c" stroke-width="1.4"/><g fill="#7fc7ff"><circle cx="22" cy="17.5" r="1"/><circle cx="27" cy="17.5" r="1"/><circle cx="32" cy="17.5" r="1"/></g><path d="M50 16l9-8h2l-4 10Z" fill="#1f4e8c"/><ellipse cx="20" cy="21" rx="5" ry="2" fill="#f6f3ec"/><ellipse cx="38" cy="21" rx="5" ry="2" fill="#f6f3ec"/><path d="M15 21v-3M33 21v-3" stroke="#3a3d44" stroke-width="1.6"/></svg>',
  falcao: '<svg viewBox="0 0 64 32" aria-hidden="true"><path d="M4 19q14-6 26-6h20q6 1 8 4l-2 4H18Q8 21 4 19Z" fill="#f6f3ec"/><path d="M16 15q6-5 14-4l4 2.5Z" fill="#2f6fa8"/><path d="M44 14l9-10h5l-3 12Z" fill="#1c3f94"/><path d="M26 18h20l8 5H42Z" fill="#1c3f94"/><path d="M6 19.5q26-3 50-1l-.6 1.4Q30 18 6 19.5Z" fill="#ff8a1f"/><path d="M57 16l6 2.5-6 2.5Z" fill="#ffb52e"/></svg>',
};
const CAMERAS = [
  ['cabine', 'Cabine', '🧑‍✈️'], ['fora', 'Perseguição', '🎥'], ['longe', 'Perseguição longe', '🔭'], ['lateral', 'Lateral', '↔️'],
  ['frente', 'De frente', '👀'], ['cauda', 'Na cauda', '🛩️'], ['torre', 'Torre', '🗼'], ['cima', 'De cima', '⬇️'], ['livre', 'Livre (arraste)', '🔄'],
];
const nomeCamera = (id) => CAMERAS.find((c) => c[0] === id) ?? CAMERAS[1];
const ORBITA = { az: 0.6, el: 0.22, dist: 20 };
const SORTEIO = { aeroporto: V.OPCOES.aeroporto, inicio: ['pista', 'ar', 'ar'], hora: V.OPCOES.hora.filter((h) => h !== 'noite'), tempo: ['sol', 'sol', 'nuvens', 'mar', 'chuva', 'neblina'], vento: ['calmo', 'fraco', 'fraco', 'forte'] };

export function montar(area, ctl) {
  const raiz = el('div', 'voo');
  const inicio = el('div', 'voo-inicio');
  const palco = el('div', 'voo-palco');
  palco.hidden = true;
  const tela3d = el('canvas', 'voo-3d');
  tela3d.setAttribute('role', 'img');
  tela3d.setAttribute('aria-label', 'Vista do voo: o Sabiá sobre a Ilha Azul');
  const telaPainel = el('canvas', 'voo-painel');
  telaPainel.setAttribute('aria-hidden', 'true');
  const topo = el('div', 'voo-topo');
  const sairEl = el('button', 'botao-icone voo-sair', '‹');
  sairEl.setAttribute('aria-label', 'Sair do voo');
  const hudEl = el('div', 'voo-pilula voo-hud');
  hudEl.setAttribute('aria-live', 'off');
  const camEl = el('button', 'voo-pilula voo-cam-topo', '🎥 Cabine');
  camEl.setAttribute('aria-label', 'Trocar a câmera (segure para escolher)');
  const mapaBtn = el('button', 'botao-icone voo-mapa-btn', '🗺️');
  mapaBtn.setAttribute('aria-label', 'Abrir o mapa');
  const pausaEl = el('button', 'botao-icone voo-pausa', 'Ⅱ');
  pausaEl.setAttribute('aria-label', 'Pausar');
  topo.append(sairEl, hudEl, camEl, mapaBtn, pausaEl);
  // bússola em fita (vistas de fora), rosa dos ventos e minimapa
  const fitaEl = el('canvas', 'voo-fita'); fitaEl.setAttribute('aria-hidden', 'true');
  const rosaEl = el('canvas', 'voo-rosa'); rosaEl.setAttribute('aria-hidden', 'true');
  const miniEl = el('canvas', 'voo-mini');
  miniEl.setAttribute('role', 'button');
  miniEl.setAttribute('aria-label', 'Minimapa: toque para girar com a proa ou deixar o norte para cima; segure para abrir o mapa');
  const avisoCam = el('div', 'voo-aviso-cam'); avisoCam.setAttribute('aria-live', 'polite');
  const menuCam = el('div', 'voo-menu-cam'); menuCam.hidden = true;
  menuCam.setAttribute('role', 'menu');
  // chuva no vidro (cabine) e o branco de dentro da nuvem
  const gotasEl = el('canvas', 'voo-gotas'); gotasEl.setAttribute('aria-hidden', 'true'); gotasEl.hidden = true;
  const nuvemEl = el('div', 'voo-nuvem'); nuvemEl.setAttribute('aria-hidden', 'true');
  const mapaEl = el('div', 'voo-mapa'); mapaEl.hidden = true;
  const torreEl = el('div', 'voo-torre');
  torreEl.setAttribute('role', 'status');
  torreEl.setAttribute('aria-live', 'polite');
  const alertaEl = el('div', 'voo-alerta', '⚠️ ESTOL! Baixe o nariz e dê potência');
  alertaEl.hidden = true;
  const avisoTremEl = el('div', 'voo-alerta voo-alerta-trem', '⚠️ TREM! Baixe o trem de pouso');
  avisoTremEl.hidden = true;
  const papiEl = el('div', 'voo-papi');
  papiEl.hidden = true;
  // Escola: o instrutor (balão, metas), o destaque que pisca na lição 1 e a bolinha da lição 5
  const escolaEl = el('div', 'voo-escola', '<div class="voo-esc-cab"><div class="voo-esc-fala" role="button" tabindex="0" aria-label="Próxima fala do instrutor"><span class="voo-esc-ic" aria-hidden="true">🧑‍✈️</span><p class="voo-esc-txt" aria-live="polite"></p></div><div class="voo-esc-ctl"><button data-f="voltar" aria-label="Repetir a fala anterior">↻</button><button data-f="pausa" aria-label="Pausar as falas">⏸</button></div></div><button data-f="mini" class="voo-esc-conta"></button><ul class="voo-esc-metas"></ul>');
  escolaEl.hidden = true;
  const alvoEl = el('div', 'voo-alvo'); alvoEl.hidden = true; alvoEl.setAttribute('aria-hidden', 'true');
  const bolinhaEl = el('div', 'voo-bolinha', '<span class="voo-bolinha-tubo"><i></i></span><small>BOLINHA NO MEIO</small>');
  bolinhaEl.hidden = true; bolinhaEl.setAttribute('aria-hidden', 'true');
  // controles
  const manche = el('div', 'voo-manche', '<span class="voo-manche-rotulo">MANCHE</span><span class="voo-bola"></span>');
  manche.setAttribute('role', 'slider');
  manche.setAttribute('aria-label', 'Manche: arraste para os lados para inclinar, para baixo para subir o nariz');
  const bolaEl = manche.querySelector('.voo-bola');
  const lemes = el('div', 'voo-lemes', '<button data-leme="-1" aria-label="Leme para a esquerda">◀ LEME</button><button data-leme="1" aria-label="Leme para a direita">LEME ▶</button>');
  const potencia = el('div', 'voo-potencia', '<span class="voo-pot-rotulo">POTÊNCIA</span><span class="voo-pot-trilho"><span class="voo-pot-cheio"></span><span class="voo-alavanca"></span></span><span class="voo-pot-valor">0%</span>');
  potencia.setAttribute('role', 'slider');
  potencia.setAttribute('aria-label', 'Potência do motor');
  const botoes = el('div', 'voo-botoes', '<button data-acao="trem" class="voo-btn voo-btn-trem" hidden>TREM<b>▼</b></button><button data-acao="manivela" class="voo-btn voo-btn-manivela" hidden>MANIV.<b>0%</b></button><button data-acao="fumaca" class="voo-btn voo-btn-fumaca" hidden aria-pressed="false">FUMAÇA<b>○</b></button><button data-acao="flaps" class="voo-btn">FLAPS<b>0°</b></button><button data-acao="freio" class="voo-btn">FREIO</button><button data-acao="camera" class="voo-btn" aria-label="Trocar a câmera">🎥<b>CÂMERA</b></button>');
  const camada = el('div', 'voo-camada');
  camada.hidden = true;
  const girar = el('div', 'voo-girar', '<div class="voo-girar-cartao"><div class="voo-celular" aria-hidden="true">📱</div><strong>Vire o celular</strong><p>O Céu Aberto fica melhor com o celular deitado: o manche fica de um lado e a potência do outro.</p><button class="botao secundario">Jogar em pé mesmo</button></div>');
  girar.hidden = true;
  palco.append(tela3d, gotasEl, nuvemEl, telaPainel, topo, fitaEl, rosaEl, miniEl, avisoCam, torreEl, alertaEl, avisoTremEl, papiEl, escolaEl, bolinhaEl, alvoEl, manche, lemes, potencia, botoes, menuCam, mapaEl, camada, girar);
  raiz.append(inicio, palco);
  area.append(raiz);

  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const som = criarSomDoVoo();
  let cena = null;
  let av = null; let voo = null; let vento = null; let ajuda = 'facil'; let amb = null;
  let camera = opcoes().camera; let orbita = { ...ORBITA }; let destino = null;
  let tempoId = 'sol'; let partida = 'ilha-azul';
  let saidaCena = { nuvem: 0, chovendo: false, proaCamera: 0 };
  let pausado = false; let rodando = false; let geracao = 0; let lacoId = 0;
  let acumulador = 0; let anterior = 0; let tempoTorre = 0; let tempoHud = 0; let tempoPainel = 0;
  let W = 1; let H = 1; let dpr = 1;
  let comecouEm = 'pista';
  let tempoMini = 1; let tempoFita = 0;
  let girarDispensado = false;
  let ultimoAlerta = false;
  let aba = 'livre'; let escola = null; let horaId = 'manha'; let flapsDir = 1;
  let tipo = 'sabia'; let panes = null; let ultimoAvisoTrem = false; let tempoTotal = 0;
  const demo = new URLSearchParams(location.search).has('demo') ? { quadros: [], piloto: null, tPiloto: 0 } : null;
  // comandos do piloto (o que os controles pedem)
  const bruto = V.comandoNeutro();
  const entrada = { joy: null, teclas: new Set(), kx: 0, ky: 0, leme: 0, lemeBotao: 0, freioBotao: false, inclinar: null };

  // ---------- Tela inicial: Voo livre e Escola de Aviação ----------
  const grupo = (o, chave, rotulo, itens) => `<p class="rotulo">${rotulo}</p><div class="voo-opcoes voo-op-${chave}" role="radiogroup" aria-label="${rotulo}">${itens.map(([id, em, nome, sub]) => `<button role="radio" data-op="${chave}" data-valor="${id}" aria-checked="${o[chave] === id}"><span class="em">${em}</span><b>${nome}</b>${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}</div>`;
  const AJUDAS = [['facil', '🐣', 'Fácil', 'não deixa estolar'], ['medio', '🧭', 'Médio', 'leme automático'], ['realista', '🎓', 'Realista', 'tudo manual']];
  const estrelinhas = (n, cls = 'voo-li-est') => `<span class="${cls}" aria-hidden="true">${[1, 2, 3].map((k) => `<i class="${k <= n ? 'sim' : ''}">★</i>`).join('')}</span>`;
  function telaInicial(msg = '') {
    geracao++;
    sairDoVoo();
    escola = null;
    const o = opcoes();
    const p = pousos();
    const hoje = V.moedasHoje(prefs.historico);
    const temInclinar = typeof window.DeviceOrientationEvent !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    const abas = `<div class="voo-abas" role="tablist" aria-label="Modo"><button role="tab" data-aba="livre" aria-selected="${aba === 'livre'}">✈️ Voo livre</button><button role="tab" data-aba="escola" aria-selected="${aba === 'escola'}">🎓 Escola de Aviação</button></div>`;
    const aviaoAgora = A.aviaoDoVoo(o);
    const cartoesAvioes = A.AVIOES.map((a) => {
      const ok = A.aviaoLiberado(a.id, o.licoes);
      const marcado = aviaoAgora === a.id;
      return `<button role="radio" data-aviao="${a.id}" aria-checked="${marcado}" class="voo-cav${ok ? '' : ' trava'}" aria-label="${a.nome}, ${a.sub}${ok ? '' : `: ${A.textoCadeado(a.id)}`}"${ok ? '' : ' aria-disabled="true"'}><span class="voo-cav-img">${SILHUETA[a.id]}</span><b>${ok ? '' : '🔒 '}${a.nome}</b><small>${ok ? a.sub : A.textoCadeado(a.id)}</small></button>`;
    }).join('');
    const aeroportos = aviaoAgora === 'albatroz'
      ? '<p class="rotulo">Aeroporto de partida</p><p class="voo-dica voo-dica-hidro">🌊 O Albatroz parte da água: raia de boias da Base de Hidroavião. Ele pousa em qualquer água calma (a raia, o mar perto da costa, a Lagoa Verde), nunca na terra.</p>'
      : grupo(o, 'aeroporto', 'Aeroporto de partida', [['ilha-azul', '🏝️', 'Ilha Azul', 'pista 09/27, grande'], ['serra', '⛰️', 'Serra', aviaoAgora === 'condor' ? 'curta: difícil para o Condor' : 'pista curta 11/29'], ['fazenda', '🌾', 'Fazenda', 'terra 08/26'], ['hidro', '🌊', 'Hidroavião', 'baía e terra 06/24']]);
    const livre = `
      <h3 class="voo-titulo">✈️ Voo livre · Arquipélago Azul</h3>
      <p class="rotulo">Avião</p>
      <div class="voo-cavs" role="radiogroup" aria-label="Avião">${cartoesAvioes}</div>
      <p class="voo-pequeno voo-cav-resumo">${A.aviao(aviaoAgora).resumo}</p>
      ${aeroportos}
      ${grupo(o, 'inicio', 'Onde começar', [['pista', '🛫', 'Na cabeceira', 'pronto para decolar'], ['ar', '🛬', 'No ar', '3 km, 1.000 pés, para pousar']])}
      ${grupo(o, 'hora', 'Hora do dia', [['manha', '🌅', 'Manhã', 'sol baixo, dourado'], ['tarde', '☀️', 'Meio-dia', 'sol alto, céu azul'], ['por', '🌇', 'Pôr do sol'], ['noite', '🌙', 'Noite', 'luzes acesas']])}
      ${grupo(o, 'tempo', 'Tempo', [['sol', '☀️', 'Sol'], ['nuvens', '☁️', 'Nuvens', 'teto baixo'], ['mar', '🌤️', 'Mar de nuvens', 'suba acima delas'], ['chuva', '🌧️', 'Chuva'], ['neblina', '🌫️', 'Neblina']])}
      ${grupo(o, 'vento', 'Vento', [['calmo', '🍃', 'Calmo'], ['fraco', '💨', 'Fraco', '8 nós'], ['forte', '🌬️', 'Forte', '18 nós, com rajadas']])}
      ${grupo(o, 'ajuda', 'Ajuda ao piloto', AJUDAS)}
      ${grupo(o, 'panes', 'Panes surpresa', [['nao', '🙂', 'Sem panes', 'voo tranquilo'], ['sim', '🔧', 'Panes surpresa', 'a torre ajuda · +10 ' + MOEDA + '']])}
      ${temInclinar ? grupo(o, 'manche', 'Manche', [['tela', '🕹️', 'Na tela'], ['inclinar', '📱', 'Inclinar o celular']]) : ''}
      <button class="botao grande voo-voar" data-voar>✈️ Voar com o ${A.aviao(aviaoAgora).nome}!</button>`;
    inicio.hidden = false;
    inicio.innerHTML = `
      <div class="voo-heroi">${HEROI}</div>
      <div class="voo-carteira"><span>🛬 <b>${p.length}</b> ${p.length === 1 ? 'pouso' : 'pousos'}</span><span>${MOEDA} <b>${fmt(prefs.carteira?.moedas ?? 0)}</b> moedas</span><span>hoje: <b>${hoje}</b> de ${V.LIMITE_MOEDAS_DIA}</span></div>
      ${msg ? `<p class="voo-msg" role="status">${msg}</p>` : ''}
      ${abas}
      ${aba === 'escola' ? htmlEscola(o, temInclinar) : livre}`;
    inicio.querySelectorAll('[data-op]').forEach((b) => {
      b.onclick = () => { prefs.voo = { ...opcoes(), [b.dataset.op]: b.dataset.valor }; guardar(); ctl.som('clique'); telaInicial(); };
    });
    inicio.querySelectorAll('[data-aviao]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.aviao;
        if (!A.aviaoLiberado(id, opcoes().licoes)) { ctl.som('erro'); ctl.status(`🔒 ${A.aviao(id).nome}: ${A.textoCadeado(id)} da Escola de Aviação para liberar.`, 'voce'); b.classList.remove('treme'); void b.offsetWidth; b.classList.add('treme'); return; }
        prefs.voo = { ...opcoes(), aviao: id }; guardar(); ctl.som('clique'); telaInicial();
      };
    });
    inicio.querySelectorAll('[data-missao]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.missao;
        if (!MI.missaoLiberada(opcoes().licoes, id)) { ctl.som('erro'); ctl.status(`🔒 ${MI.cadeadoDaMissao(id)} para liberar o ${MI.nomeDoAviao(id)} e as missões dele.`, 'voce'); return; }
        ctl.som('clique'); apresentarMissao(id);
      };
    });
    inicio.querySelectorAll('[data-aba]').forEach((b) => {
      b.onclick = () => { if (aba === b.dataset.aba) return; aba = b.dataset.aba; ctl.som('clique'); telaInicial(); };
    });
    inicio.querySelector('[data-voar]')?.addEventListener('click', () => voar());
    inicio.querySelectorAll('[data-licao]').forEach((b) => {
      b.onclick = () => {
        const n = Number(b.dataset.licao);
        if (!E.liberada(opcoes().licoes, n)) { ctl.som('erro'); ctl.status(`Termine a lição ${n - 1} (pelo menos 1 ⭐) para abrir esta.`, 'voce'); return; }
        ctl.som('clique'); apresentar(n);
      };
    });
    inicio.querySelector('[data-carteira]')?.addEventListener('click', () => { ctl.som('clique'); telaCarteira(); });
    ctl.status(aba === 'escola' ? 'Escolha uma lição da Escola de Aviação' : 'Escolha como quer voar e toque em Voar!', 'voce');
  }

  function htmlEscola(o, temInclinar) {
    const lic = o.licoes ?? {};
    const r = E.resumoEscola(lic);
    const proxima = E.LICOES.find((l) => E.liberada(lic, l.n) && !lic[l.n])?.n;
    const lista = E.LICOES.map((l) => {
      const est = lic[l.n] ?? 0;
      const aberta = E.liberada(lic, l.n);
      const cls = `voo-li${est ? ' ok' : ''}${aberta ? '' : ' trava'}${l.n === proxima ? ' prox' : ''}`;
      const rotulo = `Lição ${l.n}: ${l.titulo}${aberta ? (est ? `, ${est} de 3 estrelas` : ', nova') : ', trancada'}`;
      return `<button class="${cls}" data-licao="${l.n}" aria-label="${rotulo}"${aberta ? '' : ' aria-disabled="true"'}><span class="voo-li-n">${aberta ? l.n : '🔒'}</span><span class="voo-li-ic" aria-hidden="true">${l.icone}</span><span class="voo-li-txt"><b>${l.titulo}</b><small>${l.sub}</small></span>${estrelinhas(est)}</button>`;
    }).join('');
    const mis = o.missoes ?? {};
    const rm = MI.resumoMissoes(mis);
    const blocos = ['gaviao', 'albatroz', 'condor'].map((a) => {
      const ok = A.aviaoLiberado(a, lic);
      const av0 = A.aviao(a);
      const itens = MI.missoesDoAviao(a).map((m) => {
        const est = mis[m.id] ?? 0;
        const rotulo = `Missão ${m.titulo}, ${av0.nome}${ok ? (est ? `, ${est} de 3 estrelas` : ', nova') : `, trancada: ${A.textoCadeado(a)}`}`;
        return `<button class="voo-li voo-mi${est ? ' ok' : ''}${ok ? '' : ' trava'}" data-missao="${m.id}" aria-label="${rotulo}"${ok ? '' : ' aria-disabled="true"'}><span class="voo-li-ic" aria-hidden="true">${ok ? m.icone : '🔒'}</span><span class="voo-li-txt"><b>${m.titulo}</b><small>${ok ? m.sub : A.textoCadeado(a)}</small></span>${estrelinhas(est)}</button>`;
      }).join('');
      return `<div class="voo-mis-av${ok ? '' : ' trava'}"><p class="voo-mis-cab"><span class="voo-mis-img">${SILHUETA[a]}</span><b>${av0.nome}</b><small>${ok ? av0.sub : `🔒 ${A.textoCadeado(a)}`}</small></p><div class="voo-mis-lista">${itens}</div></div>`;
    }).join('');
    return `
      <div class="voo-brev">
        <div class="voo-brev-topo"><span class="voo-brev-ic" aria-hidden="true">🪪</span><div class="voo-brev-txt"><b>Carteira de Piloto Mirim</b><small>${r.feitas} de ${r.total} lições · ${r.estrelas} ⭐</small></div>${r.completa ? '<button class="botao secundario voo-brev-ver" data-carteira>Ver 🪪</button>' : ''}</div>
        <div class="voo-barra" role="progressbar" aria-label="Lições feitas" aria-valuemin="0" aria-valuemax="${r.total}" aria-valuenow="${r.feitas}"><i style="width:${(r.feitas / r.total) * 100}%"></i></div>
      </div>
      <div class="voo-licoes">${lista}</div>
      ${grupo(o, 'ajuda', 'Ajuda ao piloto nas lições', AJUDAS)}
      ${temInclinar ? grupo(o, 'manche', 'Manche', [['tela', '🕹️', 'Na tela'], ['inclinar', '📱', 'Inclinar o celular']]) : ''}
      <h3 class="voo-titulo voo-mis-titulo">🏅 Missões especiais <small>${rm.feitas} de ${rm.total} · ${rm.estrelas} ⭐</small></h3>
      <p class="voo-pequeno">Cada avião novo tem três missões. Elas valem estrelas e moedas como as lições.</p>
      <div class="voo-missoes">${blocos}</div>`;
  }

  // a apresentação da lição: título, objetivo, o que vai aprender e como ganhar as estrelas
  function apresentar(n) {
    geracao++;
    sairDoVoo();
    escola = null; aba = 'escola';
    const l = E.licao(n);
    const o = opcoes();
    const est = o.licoes?.[n] ?? 0;
    const nomeAjuda = { facil: 'Fácil', medio: 'Médio', realista: 'Realista' }[o.ajuda];
    inicio.hidden = false;
    inicio.innerHTML = `
      <div class="voo-apres">
        <div class="voo-apres-cab"><span class="voo-apres-ic" aria-hidden="true">${l.icone}</span><div><p class="voo-apres-n">Lição ${n} de ${E.LICOES.length}</p><h3>${l.titulo}</h3></div></div>
        <p class="voo-apres-obj">🎯 ${l.objetivo}</p>
        ${n === 6 ? '<p class="voo-aviso">⚠️ Nesta lição a proteção contra estol fica desligada, mesmo no Fácil: o Sabiá vai estolar de verdade (bem alto, sem perigo).</p>' : ''}
        ${n === 5 ? '<p class="voo-dica">💡 No Fácil, o leme automático ajuda a deixar a bolinha no meio.</p>' : ''}
        ${n === 11 ? '<p class="voo-dica">🌙 À noite, as luzes brancas marcam as bordas da pista e as verdes, a cabeceira. O painel fica iluminado.</p>' : ''}
        <div class="voo-apres-col">
          <div><p class="rotulo">Você vai aprender</p><ul>${l.aprende.map((a) => `<li>${a}</li>`).join('')}</ul></div>
          <div><p class="rotulo">Estrelas</p><ul class="voo-apres-est">${l.estrelas.map((a) => `<li>${a}</li>`).join('')}</ul></div>
        </div>
        <p class="voo-pequeno">${est ? `Seu melhor: ${estrelinhas(est, 'voo-li-est grande')} · ` : ''}Ajuda ao piloto: ${nomeAjuda}</p>
        <button class="botao grande voo-voar" data-comecar>${l.icone} Começar a lição</button>
        <button class="botao secundario" data-voltar>Voltar à Escola</button>
      </div>`;
    inicio.querySelector('[data-comecar]').onclick = () => voar(null, n);
    inicio.querySelector('[data-voltar]').onclick = () => { ctl.som('clique'); telaInicial(); };
    inicio.querySelector('[data-comecar]').focus({ preventScroll: true });
    inicio.scrollIntoView?.({ block: 'start' });
    ctl.status(`Lição ${n}: ${l.titulo}`, 'voce');
  }

  // a apresentação de uma missão especial (com o avião dela)
  function apresentarMissao(id) {
    geracao++;
    sairDoVoo();
    escola = null; aba = 'escola';
    const m = MI.missao(id);
    const o = opcoes();
    const est = o.missoes?.[id] ?? 0;
    const av0 = A.aviao(m.aviao);
    const lista = MI.missoesDoAviao(m.aviao);
    const nomeAjuda = { facil: 'Fácil', medio: 'Médio', realista: 'Realista' }[o.ajuda];
    const dica = {
      looping: '💡 No Fácil, o Gavião não limita a inclinação: dá para virar de cabeça para baixo. Com o manche todo puxado, a proteção só evita o estol.',
      tonneau: '💡 O Gavião gira muito rápido: segure o manche todo para o lado por uns 2 segundos e solte.',
      show: '💡 O botão FUMAÇA liga e desliga a fumaça colorida (no teclado, X).',
      'pouso-agua': '💡 O Albatroz não tem freio: na água, ele para sozinho quando a potência sai.',
      pier: '💡 Na água, o LEME vira o Albatroz (os lemes d’água ficam atrás dos flutuadores).',
      lagoa: '💡 Abra o mapa 🗺️ para ver a Lagoa Verde no meio da Ilha Azul.',
      trem: '💡 TREM recolhe e baixa as rodas (no teclado, G). Leva uns 5 segundos.',
      viagem: '💡 A Serra fica a uns 20 km. Voe alto (3.000 pés) e desça só perto da pista.',
      'um-motor': '💡 No Fácil e no Médio o leme automático ajuda; no Realista, segure o LEME do lado do motor bom.',
    }[id];
    inicio.hidden = false;
    inicio.innerHTML = `
      <div class="voo-apres">
        <div class="voo-apres-cab"><span class="voo-apres-ic" aria-hidden="true">${m.icone}</span><div><p class="voo-apres-n">Missão especial · ${av0.nome} (${lista.indexOf(m) + 1} de ${lista.length})</p><h3>${m.titulo}</h3></div><span class="voo-apres-av">${SILHUETA[m.aviao]}</span></div>
        <p class="voo-apres-obj">🎯 ${m.objetivo}</p>
        ${dica ? `<p class="voo-dica">${dica}</p>` : ''}
        <div class="voo-apres-col">
          <div><p class="rotulo">O que fazer</p><ul>${m.metas.map(([, t]) => `<li>${t}</li>`).join('')}</ul></div>
          <div><p class="rotulo">Estrelas</p><ul class="voo-apres-est">${m.estrelas.map((a) => `<li>${a}</li>`).join('')}</ul></div>
        </div>
        <p class="voo-pequeno">${est ? `Seu melhor: ${estrelinhas(est, 'voo-li-est grande')} · ` : ''}Ajuda ao piloto: ${nomeAjuda}</p>
        <button class="botao grande voo-voar" data-comecar>${m.icone} Começar a missão</button>
        <button class="botao secundario" data-voltar>Voltar à Escola</button>
      </div>`;
    inicio.querySelector('[data-comecar]').onclick = () => voar(null, null, id);
    inicio.querySelector('[data-voltar]').onclick = () => { ctl.som('clique'); telaInicial(); };
    inicio.querySelector('[data-comecar]').focus({ preventScroll: true });
    inicio.scrollIntoView?.({ block: 'start' });
    ctl.status(`Missão: ${m.titulo} (${av0.nome})`, 'voce');
  }

  // a Carteira de Piloto Mirim (depois das 12 lições)
  const escapar = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function telaCarteira() {
    geracao++;
    sairDoVoo();
    escola = null; aba = 'escola';
    const lic = opcoes().licoes ?? {};
    const r = E.resumoEscola(lic);
    const perfil = perfilAtual();
    const foto = !perfil.avatar || perfil.avatar === 'menina' ? '👧' : perfil.avatar;
    inicio.hidden = false;
    inicio.innerHTML = `
      <div class="voo-cp" role="img" aria-label="Carteira de Piloto Mirim de ${escapar(perfil.nome)}: ${r.estrelas} de ${r.maximo} estrelas">
        <div class="voo-cp-topo"><span>🪪 CARTEIRA DE PILOTO MIRIM</span><small>Escola de Aviação da Ilha Azul</small></div>
        <div class="voo-cp-corpo">
          <div class="voo-cp-foto" aria-hidden="true">${foto}</div>
          <dl><dt>Nome</dt><dd>${escapar(perfil.nome || 'Piloto')}</dd><dt>Aviões</dt><dd>${A.AVIOES.filter((a) => A.aviaoLiberado(a.id, lic)).map((a) => a.nome).join(', ')}</dd><dt>Lições</dt><dd>${r.feitas} de ${r.total} · ${r.estrelas} de ${r.maximo} ⭐</dd></dl>
        </div>
        <div class="voo-cp-licoes">${E.LICOES.map((l) => `<span title="${l.titulo}"><b aria-hidden="true">${l.icone}</b>${estrelinhas(lic[l.n] ?? 0, 'voo-cp-est')}</span>`).join('')}</div>
        <div class="voo-cp-asas" aria-hidden="true">✈️</div>
      </div>
      ${r.completa ? '' : `<p class="voo-msg">Faltam ${r.total - r.feitas} lições para a carteira ficar completa.</p>`}
      <button class="botao grande voo-voar" data-voltar>Voltar à Escola</button>`;
    inicio.querySelector('[data-voltar]').onclick = () => { ctl.som('clique'); telaInicial(); };
    ctl.status('Parabéns, piloto mirim! 🪪', 'vitoria');
  }

  // ---------- Começar o voo ----------
  async function voar(onde = null, licaoN = null, missaoId = null) {
    ctl.som('clique');
    voz.liberarVoz(); voz.carregarFalas('voo');
    const minha = ++geracao;
    const o = opcoes();
    escola = licaoN ? { n: licaoN } : missaoId ? { n: null, missao: missaoId } : null;
    comecouEm = onde ?? o.inicio;
    ajuda = o.ajuda;
    mostrarPalco();
    const nomeAv = A.aviao(missaoId ? MI.missao(missaoId).aviao : licaoN ? 'sabia' : A.aviaoDoVoo(o)).nome;
    cartao(`<strong>Preparando o ${nomeAv}…</strong><p class="voo-carregando">✈️ ☁️ 🏝️</p><p class="voo-pequeno">Montando as ilhas e o mapa</p>`, []);
    const fundoMapa = prepararFundo();
    if (o.manche === 'inclinar' && !entrada.inclinar) await ligarInclinacao();
    if (minha !== geracao) return;
    if (!cena) {
      try {
        const m = await import('../voo3d.js');
        if (minha !== geracao) return;
        cena = m.criarCena(tela3d, { reduzirMovimento: reduzir });
      } catch (e) { console.error(e); cena = null; }
    }
    if (minha !== geracao) return;
    if (!cena) {
      cartao('<strong>Ops! Este aparelho não conseguiu abrir o 3D</strong><p>O Céu Aberto precisa de gráficos 3D (WebGL). Tente atualizar o navegador ou jogar em outro aparelho.</p>', [['Voltar', () => telaInicial()]]);
      return;
    }
    await fundoMapa;
    if (minha !== geracao) return;
    medir();
    som.ligar();
    if (escola) reiniciarLicao(); else reiniciarVoo();
    camada.hidden = true;
    rodando = true; pausado = false; anterior = 0;
    pausaEl.textContent = 'Ⅱ'; pausaEl.setAttribute('aria-label', 'Pausar');
    const id = ++lacoId;
    requestAnimationFrame((t) => laco(t, id));
  }

  function reiniciarVoo() {
    const o = opcoes();
    partida = o.aeroporto; tempoId = o.tempo; horaId = o.hora;
    vento = V.sortearVento(o.vento);
    amb = V.ambienteDoVoo(vento);
    tipo = A.aviaoDoVoo(o);
    // o Albatroz parte da água, na raia de boias da Base de Hidroavião
    if (tipo === 'albatroz') partida = 'hidro';
    cena.montar({ hora: o.hora, tempo: o.tempo, semente: vento.semente % 1000 });
    cena.licao({});
    cena.trocarAviao(tipo);
    palco.classList.remove('em-licao');
    palco.dataset.aviao = tipo;
    escolaEl.hidden = true; alvoEl.hidden = true; bolinhaEl.hidden = true;
    const r = V.comecarVoo(comecouEm, partida, amb, tipo);
    av = r.av;
    cena.preparar(av.p.x, av.p.y, av.p.z);
    Object.assign(bruto, r.cmd, { manche: { x: 0, y: 0 }, leme: 0, freio: 0, trem: av.trem ?? 1, fumaca: false, manivela: false });
    flapsDir = bruto.flaps >= 3 ? -1 : 1;
    voo = V.novoVoo({ inicio: comecouEm, vento, ap: partida, aviao: tipo });
    panes = o.panes === 'sim' ? A.novasPanes() : null;
    destino = null; tempoMini = 1;
    acumulador = 0; tempoTorre = 0;
    entrada.kx = 0; entrada.ky = 0;
    if (entrada.inclinar) entrada.inclinar.zero = null; // recalibra
    palco.dataset.ajuda = ajuda;
    desenharBotoes();
    torreEl.classList.remove('mostra');
    const ap = mundo.aeroporto(partida); const pista = tipo === 'albatroz' ? 'raia 06' : `cabeceira ${mundo.cabeceiras(ap)[0].nome}`;
    const nome = A.aviao(tipo).nome;
    ctl.status(comecouEm === 'pista' ? `${nome} · ${ap.nome}, ${pista}: potência toda e boa decolagem!` : `${nome} no ar, a 1.000 pés: pouse na ${pista.replace('cabeceira', 'pista')} (${ap.nome})!`, 'voce');
  }

  // ---------- Começar (ou recomeçar) uma lição da Escola ----------
  // as lições e as missões funcionam do mesmo jeito: estas são as diferenças
  const daEscola = () => (escola?.missao ? {
    prep: () => MI.preparoDaMissao(escola.missao), nova: () => MI.novaMissao(escola.missao), acompanhar: MI.acompanharMissao,
    titulo: () => MI.missao(escola.missao).titulo, def: () => MI.missao(escola.missao), rotulo: () => `Missão ${MI.missao(escola.missao).titulo}`,
  } : {
    prep: () => E.preparoDaLicao(escola.n), nova: () => E.novaLicao(escola.n), acompanhar: E.acompanharLicao,
    titulo: () => E.licao(escola.n).titulo, def: () => E.licao(escola.n), rotulo: () => `Lição ${escola.n}`,
  });
  function reiniciarLicao() {
    const n = escola.n;
    const D = daEscola();
    const prep = D.prep();
    Object.assign(escola, { prep, L: D.nova(), falas: [], fala: '', historico: [], tFala: 0, falaPausada: false, mini: escola.mini ?? false, vista: -1, terminou: false });
    partida = 'ilha-azul'; tempoId = prep.tempo; horaId = prep.hora;
    tipo = prep.aviao ?? 'sabia'; panes = null;
    vento = prep.vento;
    amb = V.ambienteDoVoo(vento);
    cena.montar({ hora: prep.hora, tempo: prep.tempo, semente: 7 });
    cena.licao({ aros: prep.aros, obstaculo: prep.obstaculo });
    cena.trocarAviao(tipo);
    palco.dataset.aviao = tipo;
    av = prep.av;
    cena.preparar(av.p.x, av.p.y, av.p.z);
    Object.assign(bruto, { potencia: prep.cmd.potencia, flaps: prep.cmd.flaps }, { manche: { x: 0, y: 0 }, leme: 0, freio: 0, trem: av.trem ?? 1, fumaca: false, manivela: false });
    flapsDir = bruto.flaps >= 3 ? -1 : 1;
    voo = V.novoVoo({ inicio: 'ar', vento, ap: partida });
    if (prep.camera && prep.camera !== camera) { camera = prep.camera; if (camera === 'livre') orbita = { ...ORBITA }; } // sem mudar a câmera preferida
    destino = null; tempoMini = 1;
    acumulador = 0; tempoTorre = 0; pendentes.length = 0;
    entrada.kx = 0; entrada.ky = 0;
    if (entrada.inclinar) entrada.inclinar.zero = null;
    palco.dataset.ajuda = ajuda;
    palco.classList.add('em-licao');
    palco.dataset.licao = String(n ?? escola.missao);
    torreEl.classList.remove('mostra');
    escolaEl.hidden = false;
    escolaEl.querySelector('.voo-esc-txt').textContent = '';
    bolinhaEl.hidden = true; alvoEl.hidden = true;
    desenharBotoes();
    medir();
    processar(D.acompanhar(escola.L, { av, info: V.leitura(av), eventos: [], dt: 0, cmd: bruto }));
    desenharEscola();
    ctl.status(`${D.rotulo()}: ${D.titulo()}`, 'voce');
  }

  // o que a lição devolve: falas do instrutor, metas, torre, aros, a pane do motor e o fim
  function processar(saida, imediato = false) {
    if (!escola) return;
    const falas = [];
    for (const s of saida) {
      if (s.fala) falas.push(s.fala);
      if (s.torre) falarTorre(s.torre);
      if (s.meta) ctl.som('acerto');
      if (s.aro !== undefined) { cena?.aroAtual(s.aro + 1); ctl.som(s.bom ? 'item' : 'clique'); }
      if (s.pane === 'motor') ctl.status('Pane no motor! Planar a 65 nós até a pista', 'derrota');
      if (s.panemotor !== undefined) { ctl.status('Um motor parou! Leme para o lado do motor bom', 'derrota'); ctl.som('erro'); }
      if (s.fim) fimDaLicao(s.fim);
    }
    if (falas.length) {
      // depois de um toque (ou junto de um chamado da torre ou de uma pane), a fala aparece na hora
      const urgente = imediato || saida.some((x) => x.torre || x.pane || x.panemotor !== undefined);
      if (urgente) { escola.falas = imediato ? [falas.join(' ')] : falas; mostrarFala(); } else {
        escola.falas.push(...falas);
        if (escola.falas.length > 4) escola.falas.splice(0, escola.falas.length - 4); // não deixa o instrutor ficar muito atrasado
        if (!escola.fala) mostrarFala();
      }
    }
    if (escola.L.versao !== escola.vista) desenharEscola();
  }
  function mostrarFala(texto = null) {
    const t = texto ?? escola.falas.shift();
    if (t === undefined) return;
    escola.fala = t;
    if (!texto) escola.historico.push(t);
    escola.tFala = Math.max(2.6, t.length * 0.055);
    escola.idade = 0;
    voz.falar(t, 'instrutor');
    const p = escolaEl.querySelector('.voo-esc-txt');
    p.textContent = t;
    if (!reduzir) { p.classList.remove('nova'); void p.offsetWidth; p.classList.add('nova'); }
  }
  function atualizarFala(dt) {
    if (!escola?.L) return;
    // uma fala antiga fica mais fraca (pode não valer mais), mas continua lá para reler
    escola.idade = (escola.idade ?? 0) + dt;
    const velha = escola.idade > 9 && !escola.falas.length;
    const p = escolaEl.querySelector('.voo-esc-txt');
    if (p.classList.contains('velha') !== velha) p.classList.toggle('velha', velha);
    if (escola.falaPausada || !escola.falas.length) return;
    escola.tFala -= dt * (escola.falas.length > 3 ? 2 : 1);
    if (escola.tFala <= 0 && (escola.falas.length > 3 || !voz.falando('instrutor'))) mostrarFala(); // espera a voz terminar
  }
  function desenharEscola() {
    if (!escola?.L) return;
    const L = escola.L;
    escola.vista = L.versao;
    const feitas = L.metas.filter((m) => m.feito).length;
    escolaEl.classList.toggle('mini', !!escola.mini);
    const conta = escolaEl.querySelector('[data-f="mini"]');
    conta.textContent = `${escola.mini ? '▸' : '▾'} Metas ${feitas}/${L.metas.length}`;
    conta.setAttribute('aria-label', `${feitas} de ${L.metas.length} metas. ${escola.mini ? 'Mostrar as metas' : 'Esconder as metas'}`);
    const pausa = escolaEl.querySelector('[data-f="pausa"]');
    pausa.textContent = escola.falaPausada ? '▶' : '⏸';
    pausa.setAttribute('aria-label', escola.falaPausada ? 'Continuar as falas' : 'Pausar as falas');
    const proxima = L.metas.find((m) => !m.feito);
    escolaEl.querySelector('.voo-esc-metas').innerHTML = L.metas.map((m) => `<li class="${m.feito ? 'feito' : m === proxima ? 'agora' : ''}"><span aria-hidden="true">${m.feito ? '✓' : m === proxima ? '➜' : '○'}</span>${m.texto}${m.feito ? '<i class="sr"> (feito)</i>' : ''}</li>`).join('');
  }
  escolaEl.querySelector('.voo-esc-fala').addEventListener('click', () => { if (escola?.falas.length) { ctl.som('clique'); mostrarFala(); } });
  escolaEl.querySelector('[data-f="voltar"]').onclick = () => {
    if (!escola?.L) return;
    ctl.som('clique');
    const h = escola.historico;
    const k = h.lastIndexOf(escola.fala);
    const anterior = k > 0 ? h[k - 1] : escola.fala;
    if (anterior !== escola.fala) escola.falas.unshift(escola.fala);
    mostrarFala(anterior);
    escola.tFala = Math.max(escola.tFala, 4);
  };
  escolaEl.querySelector('[data-f="pausa"]').onclick = () => { if (!escola?.L) return; ctl.som('clique'); escola.falaPausada = !escola.falaPausada; desenharEscola(); };
  escolaEl.querySelector('[data-f="mini"]').onclick = () => { if (!escola?.L) return; ctl.som('clique'); escola.mini = !escola.mini; desenharEscola(); };

  // lição 1: onde fica cada instrumento (no painel desenhado) e cada comando (nos controles da tela)
  const INSTRUMENTOS = ['velocimetro', 'horizonte', 'altimetro', 'coordenador', 'bussola', 'variometro'];
  function retanguloDe(id) {
    const k = INSTRUMENTOS.indexOf(id);
    if (k >= 0) {
      if (camera !== 'cabine' || !layout) return null;
      const c = layout.centros[k]; const r = layout.d / 2 + 5;
      return { x: c.x - r, y: c.y - r, w: 2 * r, h: 2 * r, redondo: true };
    }
    const alvo = { potencia, manche, flaps: botoes.querySelector('[data-acao="flaps"]'), freio: freioBtn }[id];
    if (!alvo) return null;
    const pr = palco.getBoundingClientRect(); const r = alvo.getBoundingClientRect();
    return { x: r.left - pr.left - 5, y: r.top - pr.top - 5, w: r.width + 10, h: r.height + 10, redondo: id === 'manche' };
  }
  function posicionarAlvo() {
    const L = escola?.L;
    const r = L && L.destaque && L.alvo && !L.fim ? retanguloDe(L.alvo) : null;
    if (!r) { if (!alvoEl.hidden) alvoEl.hidden = true; return; }
    alvoEl.hidden = false;
    Object.assign(alvoEl.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, borderRadius: r.redondo ? '50%' : '18px' });
  }
  function tocarCabine(id) {
    if (!escola?.L || escola.n !== 1) return;
    processar(E.tocarNaCabine(escola.L, id), true);
    posicionarAlvo();
  }
  palco.addEventListener('pointerdown', (e) => {
    if (!escola?.L || escola.n !== 1 || !escola.L.alvo || escola.L.fim || !camada.hidden || pausado) return;
    let id = null;
    if (e.target.closest('.voo-potencia')) id = 'potencia';
    else if (e.target.closest('.voo-manche')) id = 'manche';
    else if (e.target.closest('[data-acao="flaps"]')) id = 'flaps';
    else if (e.target.closest('[data-acao="freio"]')) id = 'freio';
    else if (e.target === tela3d && camera === 'cabine' && layout) {
      const pr = palco.getBoundingClientRect(); const x = e.clientX - pr.left; const y = e.clientY - pr.top;
      layout.centros.forEach((c, k) => { if (Math.hypot(x - c.x, y - c.y) <= layout.d / 2 + 6) id = INSTRUMENTOS[k]; });
    }
    if (id) tocarCabine(id);
  }, true);

  // o fim da lição: estrelas, critérios, moedas e os botões
  function fimDaLicao(fim) {
    if (!escola || escola.terminou) return;
    if (escola.missao) { fimDaMissao(fim); return; }
    escola.terminou = true;
    const n = escola.n;
    let ganho = 0; let completou = false; let novos = [];
    if (fim.ok) {
      const antes = opcoes().licoes ?? {};
      const r = E.registrarLicao(antes, n, fim.estrelas);
      ganho = r.moedas;
      completou = !E.resumoEscola(antes).completa && E.resumoEscola(r.licoes).completa;
      novos = A.avioesNovos(antes, r.licoes);
      prefs.voo = { ...opcoes(), licoes: r.licoes };
      if (ganho) prefs.carteira = { ...prefs.carteira, moedas: (prefs.carteira?.moedas ?? 0) + ganho };
      guardar();
    }
    ctl.status(fim.ok ? `Lição ${n}: ${fim.estrelas} ${fim.estrelas === 1 ? 'estrela' : 'estrelas'}!` : 'Quase! Vamos tentar de novo', fim.ok ? 'vitoria' : 'derrota');
    const minha = geracao;
    setTimeout(() => {
      if (minha !== geracao || !rodando || !escola) return;
      if (fim.ok) ctl.som(fim.estrelas === 3 ? 'premio' : 'acerto'); else ctl.som('erro');
      const est = `<p class="voo-estrelas" aria-label="${fim.estrelas} de 3 estrelas">${[1, 2, 3].map((k) => `<i class="${k <= fim.estrelas ? 'sim' : ''}">★</i>`).join('')}</p>`;
      const crit = fim.criterios.length ? `<ul class="voo-criterios">${fim.criterios.map((c) => `<li class="${c.ok ? 'ok' : 'nao'}"><span aria-hidden="true">${c.ok ? '✓' : '✗'}</span><span>${c.texto}${c.detalhe ? ` <small>(${c.detalhe})</small>` : ''}<i class="sr">${c.ok ? ': sim' : ': não'}</i></span></li>`).join('')}</ul>` : '';
      const titulo = fim.titulo ?? (fim.ok ? (fim.estrelas === 3 ? 'Perfeito! 🎉' : 'Lição concluída! 🎉') : 'Quase lá!');
      const ganhoH = ganho ? `<p class="voo-ganho">+${ganho} ${MOEDA}</p>` : '';
      const final = (completou ? '<p class="voo-dica">🪪 Você completou as 12 lições: ganhou a Carteira de Piloto Mirim!</p>' : '')
        + novos.map((a) => `<p class="voo-dica voo-novo-av"><span class="voo-novo-img">${SILHUETA[a]}</span><span>Avião novo: <b>${A.aviao(a).nome}</b> (${A.aviao(a).sub})! Já dá para voar com ele no voo livre e fazer as missões dele.</span></p>`).join('');
      const bts = [];
      if (completou) bts.push(['🪪 Ver minha carteira', () => telaCarteira()]);
      if (fim.ok && n < E.LICOES.length) bts.push(['Próxima lição', () => apresentar(n + 1)]);
      bts.push(['Tentar de novo', () => { reiniciarLicao(); camada.hidden = true; som.pausar(false); anterior = 0; }]);
      bts.push(['Voltar', () => { aba = 'escola'; telaInicial(); }]);
      cartao(`<p class="voo-pequeno">Lição ${n} · ${E.licao(n).titulo}</p><strong>${titulo}</strong>${est}${fim.texto ? `<p>${fim.texto}</p>` : ''}${crit}${ganhoH}${final}`, bts);
      camada.querySelector('.voo-cartao').classList.add('voo-cartao-licao');
    }, n === 1 ? 700 : 1500);
  }
  function fimDaMissao(fim) {
    escola.terminou = true;
    const id = escola.missao;
    const m = MI.missao(id);
    let ganho = 0;
    if (fim.ok) {
      const r = MI.registrarMissao(opcoes().missoes ?? {}, id, fim.estrelas);
      ganho = r.moedas;
      prefs.voo = { ...opcoes(), missoes: r.missoes };
      if (ganho) prefs.carteira = { ...prefs.carteira, moedas: (prefs.carteira?.moedas ?? 0) + ganho };
      guardar();
    }
    ctl.status(fim.ok ? `Missão ${m.titulo}: ${fim.estrelas} ${fim.estrelas === 1 ? 'estrela' : 'estrelas'}!` : 'Quase! Vamos tentar de novo', fim.ok ? 'vitoria' : 'derrota');
    const minha = geracao;
    setTimeout(() => {
      if (minha !== geracao || !rodando || !escola) return;
      if (fim.ok) ctl.som(fim.estrelas === 3 ? 'premio' : 'acerto'); else ctl.som('erro');
      const est = `<p class="voo-estrelas" aria-label="${fim.estrelas} de 3 estrelas">${[1, 2, 3].map((k) => `<i class="${k <= fim.estrelas ? 'sim' : ''}">★</i>`).join('')}</p>`;
      const crit = fim.criterios.length ? `<ul class="voo-criterios">${fim.criterios.map((c) => `<li class="${c.ok ? 'ok' : 'nao'}"><span aria-hidden="true">${c.ok ? '✓' : '✗'}</span><span>${c.texto}${c.detalhe ? ` <small>(${c.detalhe})</small>` : ''}<i class="sr">${c.ok ? ': sim' : ': não'}</i></span></li>`).join('')}</ul>` : '';
      const titulo = fim.titulo ?? (fim.ok ? (fim.estrelas === 3 ? 'Missão perfeita! 🎉' : 'Missão cumprida! 🎉') : 'Quase lá!');
      const ganhoH = ganho ? `<p class="voo-ganho">+${ganho} ${MOEDA}</p>` : '';
      const lista = MI.missoesDoAviao(m.aviao);
      const prox = lista[lista.indexOf(m) + 1];
      const bts = [];
      if (fim.ok && prox) bts.push([`Próxima: ${prox.titulo}`, () => apresentarMissao(prox.id)]);
      bts.push(['Tentar de novo', () => { reiniciarLicao(); camada.hidden = true; som.pausar(false); anterior = 0; }]);
      bts.push(['Voltar', () => { aba = 'escola'; telaInicial(); }]);
      cartao(`<p class="voo-pequeno">Missão especial · ${A.aviao(m.aviao).nome} · ${m.titulo}</p><strong>${titulo}</strong>${est}${fim.texto ? `<p>${fim.texto}</p>` : ''}${crit}${ganhoH}`, bts);
      camada.querySelector('.voo-cartao').classList.add('voo-cartao-licao');
    }, 1500);
  }

  function mostrarPalco() {
    inicio.hidden = true;
    palco.hidden = false;
    palco.classList.add('tela-cheia');
    document.documentElement.classList.add('jogo-tela-cheia');
    palco.dataset.camera = camera;
    medir();
  }

  function sairDoVoo() {
    rodando = false; pausado = false;
    voz.calar();
    palco.hidden = true;
    palco.classList.remove('tela-cheia');
    document.documentElement.classList.remove('jogo-tela-cheia');
    camada.hidden = true;
    som.desligar();
    soltarTudo();
    escolaEl.hidden = true; alvoEl.hidden = true; bolinhaEl.hidden = true;
    palco.classList.remove('em-licao');
  }

  // ---------- Laço ----------
  const cmdAmb = () => amb;
  function laco(agora, id) {
    if (id !== lacoId) return;
    if (!rodando || !raiz.isConnected || palco.hidden) { rodando = false; return; }
    const dt = anterior ? Math.min(0.25, (agora - anterior) / 1000) : 0;
    anterior = agora;
    const parado = pausado || !camada.hidden || !girar.hidden || !mapaEl.hidden || av.pane;
    lerControles(dt);
    if (escola?.prep?.parado) { bruto.potencia = 0; bruto.freio = 1; } // lição 1: parado e freado
    const ajudaOpts = { protecaoEstol: escola?.prep ? escola.prep.protecaoEstol : true };
    let cmd = V.aplicarAjuda(av, bruto, ajuda, ajudaOpts);
    const vel = demo?.vel ?? 1; // só nas capturas (?demo) o tempo pode correr mais rápido
    if (!parado) {
      acumulador += dt * vel;
      const amb = cmdAmb();
      let n = 0;
      while (acumulador >= V.DT && n < 12 * vel) {
        if (demo?.piloto) { demo.tPiloto += V.DT; if (demo.tPiloto >= 0.05) { demo.piloto({ av, info: V.leitura(av), L: escola?.L, bruto, dt: demo.tPiloto }); demo.tPiloto = 0; } }
        cmd = V.aplicarAjuda(av, bruto, ajuda, ajudaOpts);
        const eventos = V.passo(av, cmd, amb, V.DT);
        if (eventos.length) tratarEventos(eventos);
        acumulador -= V.DT; n++;
        if (av.pane) break;
      }
      if (n >= 12 * vel) acumulador = 0; // aparelho lento: fica em câmera lenta em vez de travar
    }
    const info = V.leitura(av);
    if (!parado) {
      tempoTorre += dt * vel;
      if (tempoTorre >= 0.1) {
        if (escola?.L) {
          // na Escola quem acompanha é a lição ou a missão (os pousos delas não entram no placar do voo livre)
          if (!escola.L.fim) processar(daEscola().acompanhar(escola.L, { av, info, eventos: pendentes.splice(0), dt: tempoTorre, cmd: bruto }));
          else pendentes.length = 0;
        } else {
          const evs = pendentes.splice(0);
          const saida = V.acompanharVoo(voo, av, info, evs, tempoTorre);
          for (const s of saida) { if (s.torre) falarTorre(s.torre, s.quem); if (s.pousou) pousou(s.pousou); }
          // panes surpresa: a torre avisa e dá a dica
          for (const s of A.acompanharPanes(panes, av, info, evs, tempoTorre)) {
            if (s.torre) falarTorre(s.torre, mundo.aeroportoMaisPerto(av.p.x, av.p.z).ap.radio);
            if (s.pane) { ctl.som('erro'); ctl.status(`${A.PANES[s.pane].icone} Pane: ${A.PANES[s.pane].nome}!`, 'derrota'); desenharBotoes(); }
          }
          if (av.tremTravado !== (botoes.querySelector('[data-acao="manivela"]').hidden === false)) desenharBotoes();
        }
        tempoTorre = 0;
      }
    }
    tempoTotal += dt;
    // aviso de trem (Condor): pi-pi-pi e o aviso na tela
    const avisoTrem = !parado && A.avisoDoTrem(av, info, bruto);
    if (avisoTrem !== ultimoAvisoTrem) { avisoTremEl.hidden = !avisoTrem; ultimoAvisoTrem = avisoTrem; }
    if (escola?.L) {
      if (!pausado) atualizarFala(dt * vel);
      if (escola.n === 1) posicionarAlvo();
      const bola = escola.n === 5 && camera !== 'cabine' && !parado;
      if (bolinhaEl.hidden === bola) bolinhaEl.hidden = !bola;
      if (bola) bolinhaEl.querySelector('i').style.transform = `translateX(${(Math.max(-1, Math.min(1, info.bola)) * 30).toFixed(1)}px)`;
    }
    const vw = V.ventoEm(cmdAmb(), av.t);
    saidaCena = cena.quadro(parado ? 0 : dt, { av, camera, orbita, painel: camera === 'cabine' ? painelFrac : 0, controles: cmd, vento: vw, fumaca: tipo === 'gaviao' && bruto.fumaca });
    som.atualizar({ tipo, rpm: av.rpm, rpms: av.rpms, velocidade: av.ias, estol: av.estol && !parado, motorLigado: av.combustivel > 0 && !av.motorParado, chuva: saidaCena.chovendo ? 1 : 0, agua: av.naAgua ? Math.hypot(av.v.x, av.v.z) : 0, avisoTrem });
    // dentro da nuvem, tudo branco; chuva no vidro da cabine
    nuvemEl.style.opacity = (saidaCena.nuvem * 0.85).toFixed(3);
    const gotas = saidaCena.chovendo && camera === 'cabine';
    if (gotasEl.hidden === gotas) { gotasEl.hidden = !gotas; }
    if (gotas) desenharGotas(dt, info);
    tempoFita += dt; tempoMini += dt;
    if (tempoFita > 1 / 20) { tempoFita = 0; desenharBussolas(info); }
    if (tempoMini > 0.25) { tempoMini = 0; desenharMini(info); }
    // estol na tela (fácil e médio), luzes e painel
    const alerta = av.estol && (ajuda !== 'realista' || escola?.n === 6) && !parado;
    if (alerta !== ultimoAlerta) { alertaEl.hidden = !alerta; ultimoAlerta = alerta; }
    tempoHud += dt;
    if (tempoHud > 0.1) { tempoHud = 0; desenharHud(info); }
    tempoPainel += dt;
    if (camera === 'cabine' && (tempoPainel > 1 / 30 || dt === 0)) { tempoPainel = 0; desenharPainelAgora(info); }
    if (demo) demo.quadros.push(dt);
    requestAnimationFrame((t) => laco(t, id));
  }

  const pendentes = [];
  function tratarEventos(eventos) {
    for (const ev of eventos) {
      pendentes.push(ev);
      if (ev.tipo === 'toque') { if (ev.agua) som.respingo(Math.min(1, Math.max(0.3, ev.vs / 2))); else som.toque(Math.min(1, Math.max(0.2, ev.vs / 3))); }
      if (ev.tipo === 'trem' || ev.tipo === 'manivela') { desenharBotoes(); if (ev.tipo === 'manivela') ctl.som('acerto'); }
      if (ev.tipo === 'engasgou') ctl.status('O motor engasgou: de cabeça para baixo a gasolina não chega! Desvire o Gavião.', 'derrota');
      if (ev.tipo === 'pane') { if (escola?.L) paneNaLicao(); else pane(ev.motivo); }
    }
  }

  // ---------- Torre ----------
  let torreRelogio = null;
  function falarTorre(texto, quem = 'Torre Ilha Azul') {
    torreEl.innerHTML = `<span class="ic">${/Rádio/.test(quem) ? '📻' : '🗼'}</span><span><b>${quem}:</b> “${texto}”</span>`;
    torreEl.classList.remove('mostra'); void torreEl.offsetWidth; torreEl.classList.add('mostra');
    som.radio();
    voz.falar(texto, 'radio');
    clearTimeout(torreRelogio);
    torreRelogio = setTimeout(() => torreEl.classList.remove('mostra'), Math.max(7000, 2500 + texto.length * 75));
  }

  // ---------- Pouso e pane ----------
  function pousou(nota) {
    const jaHoje = V.moedasHoje(prefs.historico);
    const bonus = A.bonusDaPane(panes, nota);
    const moedas = V.moedasDoPouso(nota, jaHoje) + bonus;
    if (moedas) { prefs.carteira = { ...prefs.carteira, moedas: (prefs.carteira?.moedas ?? 0) + moedas }; guardar(); }
    const como = { suave: 'suave', firme: 'firme', duro: 'duro' }[nota.toque];
    const onde = nota.agua ? (nota.ap === 'hidro' ? (nota.centralizado ? 'dentro da raia de boias' : 'fora das boias') : nota.ap === 'lagoa' ? 'na Lagoa Verde' : 'no mar calmo') : !nota.naPista ? 'fora da pista' : nota.centralizado ? 'bem no centro da pista' : `${Math.abs(nota.desvio).toFixed(0)} m fora do centro`;
    if (nota.naPista) ctl.fim('vitoria', `Pouso ${como} ${nota.em ?? `em ${nota.aeroporto}`}, ${onde}${moedas ? ` · +${moedas} moedas` : ''}`, null, { moedas, estrelas: nota.estrelas, toque: nota.toque, fpm: nota.fpm, ap: nota.ap });
    else ctl.status(`Pouso ${como} ${onde}`, 'voce');
    setTimeout(() => {
      if (!rodando || av.pane) return;
      const est = `<p class="voo-estrelas" aria-label="${nota.estrelas} de 3 estrelas">${[1, 2, 3].map((k) => `<i class="${k <= nota.estrelas ? 'sim' : ''}">★</i>`).join('')}</p>`;
      const ganho = moedas ? `<p class="voo-ganho">+${moedas} ${MOEDA}</p>` : nota.naPista && jaHoje >= V.LIMITE_MOEDAS_DIA ? '<p class="voo-pequeno">Você já ganhou as moedas de hoje. Amanhã tem mais!</p>' : '';
      const extra = bonus ? `<p class="voo-dica">🔧 Pousou inteiro depois da pane (${A.PANES[panes.id].nome.toLowerCase()}): +${bonus} moedas de bônus!</p>` : '';
      const titulo = nota.agua ? (nota.naPista ? 'Pouso na água! 🌊' : 'Pousou na água!') : nota.naPista ? 'Pouso feito! 🎉' : 'Pousou fora da pista!';
      cartao(`<strong>${titulo}</strong>${est}<p>${nota.aeroporto}: toque ${como} (${fmt(nota.fpm)} pés/min), ${onde}.</p>${ganho}${extra}`,
        [['Continuar voando', () => { camada.hidden = true; anterior = 0; }], ['Voltar ao começo', () => { reiniciarVoo(); camada.hidden = true; anterior = 0; }], ['Voo livre', () => telaInicial()]]);
    }, 1400);
  }

  function paneNaLicao() {
    som.pausar(true);
    processar(E.acompanharLicao(escola.L, { av, info: V.leitura(av), eventos: pendentes.splice(0), dt: 0, cmd: bruto }));
  }

  function pane(motivo) {
    som.pausar(true);
    ctl.status('Ops! Vamos tentar de novo', 'derrota');
    setTimeout(() => {
      if (!rodando) return;
      const titulo = MI.TITULO_PANE[motivo] ?? 'Ops! Vamos tentar de novo';
      cartao(`<strong>${titulo}</strong><p>${textoPane(motivo, tipo)}</p><p class="voo-pequeno">O ${A.aviao(tipo).nome} volta inteirinho para o começo. 🛠️</p>`,
        [['Tentar de novo', () => { reiniciarVoo(); camada.hidden = true; som.pausar(false); anterior = 0; }], ['Começar no ar', () => { comecouEm = 'ar'; reiniciarVoo(); camada.hidden = true; som.pausar(false); anterior = 0; }], ['Voo livre', () => telaInicial()]]);
    }, 700);
  }

  function cartao(html, botoesCartao) {
    camada.hidden = false;
    camada.innerHTML = `<div class="voo-cartao">${html}<div class="voo-cartao-botoes"></div></div>`;
    const caixa = camada.querySelector('.voo-cartao-botoes');
    botoesCartao.forEach(([txt, fn], k) => {
      const b = el('button', `botao${k ? ' secundario' : ''}`, txt);
      b.onclick = () => { ctl.som('clique'); fn(); };
      caixa.append(b);
    });
    camada.querySelector('button')?.focus({ preventScroll: true });
    soltarTudo();
  }

  // ---------- HUD e painel ----------
  // O aeroporto que a fita e o HUD mostram: o escolhido no mapa ou o mais perto.
  function alvoAtual() {
    const ap = destino ? mundo.aeroporto(destino) : mundo.aeroportoMaisPerto(av.p.x, av.p.z).ap;
    return { ap, ...V.rumoEDistancia(av, ap) };
  }
  const alvoDaLicao = () => (escola?.L ? (escola.missao ? MI.alvoDaMissao(escola.L, av) : E.alvoDaLicao(escola.L, av)) : null);
  function desenharHud(info) {
    const alvo = alvoAtual();
    const la = alvoDaLicao();
    const ondeAp = la ? `<span>🎯</span>${la.texto} ${V.textoDistancia(la.d)}` : `<span>📍</span>${alvo.ap.curto} ${V.textoDistancia(alvo.d)}`;
    if (camera === 'cabine') hudEl.innerHTML = ondeAp;
    else hudEl.innerHTML = `<span>⚡</span>${fmt(info.velocidade)} nós · <span>⬆</span>${fmt(Math.max(0, info.altitude))} pés · <span>🧭</span>${String(Math.round(info.rumo) % 360).padStart(3, '0')}°<span class="voo-hud-ap"> · ${ondeAp}</span>${Math.abs(info.vs) > 150 ? `<b class="voo-hud-vs"> · ${info.vs > 0 ? '↗' : '↘'} ${fmt(Math.round(Math.abs(info.vs) / 10) * 10)}</b>` : ''}`;
    potencia.querySelector('.voo-pot-valor').textContent = `${Math.round(bruto.potencia * 100)}%`;
    const pct = `${bruto.potencia * 100}%`;
    potencia.style.setProperty('--pot', pct);
    // PAPI na vista de fora, quando perto de uma pista com PAPI (na cabine dá para ver as luzes de verdade)
    const pp = !av.noChao && info.alturaSolo < 1500 ? V.papiMaisPerto(av) : null;
    const perto = pp && pp.d < 6000;
    papiEl.hidden = !perto || camera === 'cabine';
    if (perto) papiEl.innerHTML = `<span>PAPI ${pp.papi.pista}</span>${V.papiParaAviao(av).map((b) => `<i class="${b ? 'branca' : 'vermelha'}"></i>`).join('')}`;
  }

  // ---------- Bússola, rosa dos ventos e minimapa ----------
  const de = (c) => c.getContext('2d');
  function ajustarCanvas(c) {
    const w = c.clientWidth; const h = c.clientHeight;
    if (!w || !h) return false;
    const W2 = Math.round(w * dpr); const H2 = Math.round(h * dpr);
    if (c.width !== W2 || c.height !== H2) { c.width = W2; c.height = H2; }
    de(c).setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }
  function desenharBussolas(info) {
    const fora = camera !== 'cabine';
    if (fitaEl.hidden === fora) fitaEl.hidden = !fora;
    if (rosaEl.hidden === fora) rosaEl.hidden = !fora;
    if (!fora) return;
    const alvo = alvoAtual();
    const la = alvoDaLicao();
    const fitaAlvo = la ? { rumo: la.rumo, texto: `${la.texto} ${V.textoDistancia(la.d)}` } : { rumo: alvo.rumo, texto: `${alvo.ap.curto} ${V.textoDistancia(alvo.d)}` };
    if (ajustarCanvas(fitaEl)) desenharFita(de(fitaEl), fitaEl.clientWidth, fitaEl.clientHeight, { proa: info.rumo, alvo: fitaAlvo });
    if (ajustarCanvas(rosaEl)) desenharRosa(de(rosaEl), rosaEl.clientWidth, saidaCena.proaCamera ?? info.rumo);
  }
  function desenharMini(info) {
    const modo = opcoes().minimapa;
    miniEl.hidden = modo === 'oculto';
    if (miniEl.hidden || !ajustarCanvas(miniEl)) return;
    const alcance = alcanceAgora(info);
    // sem motor, o minimapa se afasta para o círculo de planeio caber
    const mpp = Math.max(V.escalaMinimapa(info.alturaSolo, info.velocidade), alcance / (miniEl.clientWidth * 0.42));
    desenharMinimapa(de(miniEl), miniEl.clientWidth, { x: av.p.x, z: av.p.z, proa: info.rumo, girar: modo === 'proa', mpp, destino, alcance });
  }
  // lição 12: até onde o Sabiá chega planando (o círculo no minimapa e no mapa)
  const alcanceAgora = (info) => (escola?.L && av.motorParado && !av.noChao ? E.alcanceDePlaneio(info.alturaSolo / V.PES) : 0);
  // gotas de chuva no para-brisa: escorrem e, com velocidade, vão para os lados
  const gotas = [];
  function desenharGotas(dt, info) {
    if (!ajustarCanvas(gotasEl)) return;
    const ctx = de(gotasEl); const w = gotasEl.clientWidth; const h = gotasEl.clientHeight * (1 - painelFrac);
    ctx.clearRect(0, 0, gotasEl.clientWidth, gotasEl.clientHeight);
    const vel = Math.min(1, info.velocidade / 90);
    while (gotas.length < 70) gotas.push({ x: Math.random() * w, y: Math.random() * h, r: 1.5 + Math.random() * 3.5, v: 0, vida: 0 });
    for (const g of gotas) {
      g.vida += dt;
      // pingos novos aparecem; os grandes escorrem (no voo, o vento empurra para cima e para fora)
      g.v = g.r > 3.2 || vel > 0.3 ? 40 + g.r * 12 : 0;
      const ang = Math.atan2(g.x - w / 2, h * 0.6) * vel;
      g.x += Math.sin(ang) * g.v * dt * (0.5 + vel);
      g.y += (vel > 0.3 ? -0.6 : 1) * g.v * dt * Math.cos(ang);
      if (g.y > h || g.y < 0 || g.x < 0 || g.x > w || g.vida > 6) { g.x = Math.random() * w; g.y = Math.random() * h; g.vida = 0; g.r = 1.5 + Math.random() * 3.5; }
      ctx.fillStyle = 'rgba(220,235,255,.35)'; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(g.x, g.y, g.r, g.r * 1.2, 0, 0, 7); ctx.fill(); ctx.stroke();
      if (g.v) { ctx.strokeStyle = 'rgba(220,235,255,.18)'; ctx.lineWidth = g.r; ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(g.x - Math.sin(ang) * 20, g.y - (vel > 0.3 ? -14 : 14)); ctx.stroke(); }
    }
  }

  let painelFrac = 0;
  let layout = null;
  function desenharPainelAgora(info) {
    const ctx = telaPainel.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    desenharPainel(ctx, W, H, info, layout, { estolVisivel: true, noite: horaId === 'noite', avisoTrem: ultimoAvisoTrem, tempo: tempoTotal });
  }

  function medir() {
    const r = palco.getBoundingClientRect();
    W = r.width || window.innerWidth; H = r.height || window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cena?.redimensionar(W, H, window.devicePixelRatio || 1);
    telaPainel.width = Math.round(W * dpr); telaPainel.height = Math.round(H * dpr);
    const m = manche.getBoundingClientRect(); const pt = potencia.getBoundingClientRect();
    const deitado = W >= H;
    palco.classList.toggle('deitado', deitado);
    palco.classList.toggle('em-pe', !deitado);
    const baixo = deitado ? 0 : Math.max(0, H - Math.min(m.top, pt.top, botoes.getBoundingClientRect().top, lemes.getBoundingClientRect().top)) + 6;
    const bt = botoes.getBoundingClientRect();
    layout = layoutPainel(W, H, { mE: m.right - r.left + 10, mD: r.right - Math.min(pt.left, bt.left) + 10, baixo });
    painelFrac = layout.altura / H;
    palco.style.setProperty('--painel', `${layout.altura}px`);
    const pequeno = Math.min(W, H) < 700 && H > W;
    girar.hidden = !pequeno || girarDispensado || palco.hidden;
    if (!telaPainel.hidden && av && camera === 'cabine') desenharPainelAgora(V.leitura(av));
  }
  const observador = new ResizeObserver(() => { if (!palco.hidden) medir(); });
  observador.observe(palco);
  girar.querySelector('button').onclick = () => { girarDispensado = true; girar.hidden = true; ctl.som('clique'); anterior = 0; };

  // ---------- Controles na tela ----------
  function lerControles(dt) {
    if (demo?.piloto) return; // o piloto automático das capturas manda nos comandos
    // manche: joystick > teclado > inclinação
    const k = entrada.teclas;
    const tx = (k.has('ArrowRight') || k.has('d') ? 1 : 0) - (k.has('ArrowLeft') || k.has('a') ? 1 : 0);
    const ty = (k.has('ArrowDown') || k.has('s') ? 1 : 0) - (k.has('ArrowUp') || k.has('w') ? 1 : 0);
    const f = Math.min(1, dt * 3.5);
    entrada.kx += (tx * 0.8 - entrada.kx) * f; entrada.ky += (ty * 0.7 - entrada.ky) * f;
    if (entrada.joy) { bruto.manche.x = entrada.joy.x; bruto.manche.y = entrada.joy.y; }
    else if (tx || ty || Math.abs(entrada.kx) > 0.02 || Math.abs(entrada.ky) > 0.02) { bruto.manche.x = entrada.kx; bruto.manche.y = entrada.ky; }
    else if (entrada.inclinar?.valor) { bruto.manche.x = entrada.inclinar.valor.x; bruto.manche.y = entrada.inclinar.valor.y; }
    else { bruto.manche.x *= 1 - f * 2; bruto.manche.y *= 1 - f * 2; if (Math.abs(bruto.manche.x) < 0.01) bruto.manche.x = 0; if (Math.abs(bruto.manche.y) < 0.01) bruto.manche.y = 0; }
    if (!entrada.joy) desenharBola();
    // leme
    const tl = (k.has('e') ? 1 : 0) - (k.has('q') ? 1 : 0) + entrada.lemeBotao;
    entrada.leme += (Math.max(-1, Math.min(1, tl)) - entrada.leme) * Math.min(1, dt * 5);
    bruto.leme = Math.abs(entrada.leme) < 0.02 ? 0 : entrada.leme;
    // potência pelo teclado
    const tp = (k.has('Shift') || k.has('+') || k.has('=') || k.has('PageUp') ? 1 : 0) - (k.has('Control') || k.has('-') || k.has('PageDown') ? 1 : 0);
    if (tp) { bruto.potencia = Math.max(0, Math.min(1, bruto.potencia + tp * dt * 0.6)); desenharPotencia(); }
    bruto.freio = entrada.freioBotao || k.has('b') ? 1 : 0;
    botoes.querySelector('[data-acao="freio"]').classList.toggle('ativo', !!bruto.freio);
    bruto.manivela = !!(entrada.manivela || k.has('h'));
    if (bruto.manivela && av?.tremTravado) { tempoManivela += dt; if (tempoManivela > 0.2) { tempoManivela = 0; desenharBotoes(); } }
  }

  let tempoManivela = 0;
  function desenharBola() {
    const r = manche.clientWidth / 2 - bolaEl.clientWidth / 2;
    bolaEl.style.transform = `translate(${bruto.manche.x * r}px, ${bruto.manche.y * r}px)`;
  }
  function desenharPotencia() {
    potencia.style.setProperty('--pot', `${bruto.potencia * 100}%`);
    potencia.querySelector('.voo-pot-valor').textContent = `${Math.round(bruto.potencia * 100)}%`;
  }
  let botaoExtra = null;
  function desenharBotoes() {
    const prox = bruto.flaps >= 3 ? -1 : bruto.flaps <= 0 ? 1 : flapsDir;
    botoes.querySelector('[data-acao="flaps"] b').textContent = `${V.FLAPS[bruto.flaps]}°${prox > 0 ? '↓' : '↑'}`;
    botoes.querySelector('[data-acao="flaps"]').setAttribute('aria-label', `Flaps ${V.FLAPS[bruto.flaps]} graus: toque para ${prox > 0 ? 'baixar' : 'recolher'} 10`);
    // botões de cada avião: TREM (Condor), MANIVELA (trem travado) e FUMAÇA (Gavião)
    const S = V.TIPOS[tipo] ?? V.SABIA;
    const bTrem = botoes.querySelector('[data-acao="trem"]'); const bMan = botoes.querySelector('[data-acao="manivela"]'); const bFum = botoes.querySelector('[data-acao="fumaca"]');
    const travado = !!av?.tremTravado;
    bTrem.hidden = !S.tremRetratil || travado; bMan.hidden = !S.tremRetratil || !travado; bFum.hidden = tipo !== 'gaviao';
    const extra = !bTrem.hidden || !bMan.hidden || !bFum.hidden; if (extra !== botaoExtra) { botaoExtra = extra; requestAnimationFrame(() => { if (layout && palco.isConnected) medir(); }); } // o painel se ajusta ao espaço que sobrou
    // na água não tem freio: o Albatroz para sozinho quando tira a potência
    botoes.querySelector('[data-acao="freio"]').hidden = !!S.flutuadores;
    if (!bTrem.hidden) {
      const tr = av?.trem ?? 1; const pede = bruto.trem ?? 1;
      bTrem.querySelector('b').textContent = tr >= 0.99 ? '▼ ●●●' : tr <= 0.01 ? '▲' : pede ? '▼ …' : '▲ …';
      bTrem.classList.toggle('recolhido', tr <= 0.01);
      bTrem.setAttribute('aria-label', tr >= 0.99 ? 'Trem embaixo: toque para recolher' : tr <= 0.01 ? 'Trem recolhido: toque para baixar' : 'Trem se mexendo');
    }
    if (!bMan.hidden) bMan.querySelector('b').textContent = `${Math.round(Math.min(1, (av?.manivela ?? 0) / V.TEMPO_MANIVELA) * 100)}%`;
    if (!bFum.hidden) { bFum.querySelector('b').textContent = bruto.fumaca ? '●' : '○'; bFum.classList.toggle('ativo', !!bruto.fumaca); bFum.setAttribute('aria-pressed', String(!!bruto.fumaca)); }
    palco.classList.toggle('mais-botoes', !bTrem.hidden || !bMan.hidden || !bFum.hidden);
    const [, nomeCam, icCam] = nomeCamera(camera);
    camEl.textContent = `${icCam} ${nomeCam}`;
    palco.dataset.camera = camera;
    telaPainel.hidden = camera !== 'cabine';
    desenharPotencia();
  }

  manche.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    entrada.joy = { id: e.pointerId, x: 0, y: 0 };
    try { manche.setPointerCapture(e.pointerId); } catch { /* nada */ }
    moverManche(e);
    manche.classList.add('ativo');
  });
  function moverManche(e) {
    if (!entrada.joy || e.pointerId !== entrada.joy.id) return;
    const r = manche.getBoundingClientRect();
    const raio = r.width / 2 - bolaEl.clientWidth / 2;
    let x = (e.clientX - (r.left + r.width / 2)) / raio; let y = (e.clientY - (r.top + r.height / 2)) / raio;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    entrada.joy.x = x; entrada.joy.y = y;
    bolaEl.style.transform = `translate(${x * raio}px, ${y * raio}px)`;
  }
  manche.addEventListener('pointermove', moverManche);
  const soltarManche = (e) => { if (entrada.joy && e.pointerId === entrada.joy.id) { entrada.joy = null; manche.classList.remove('ativo'); } };
  manche.addEventListener('pointerup', soltarManche);
  manche.addEventListener('pointercancel', soltarManche);

  let arrastoPot = null;
  potencia.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    arrastoPot = e.pointerId;
    try { potencia.setPointerCapture(e.pointerId); } catch { /* nada */ }
    moverPotencia(e);
  });
  function moverPotencia(e) {
    if (arrastoPot !== e.pointerId) return;
    const t = potencia.querySelector('.voo-pot-trilho').getBoundingClientRect();
    bruto.potencia = Math.max(0, Math.min(1, 1 - (e.clientY - t.top) / t.height));
    if (bruto.potencia < 0.03) bruto.potencia = 0;
    if (bruto.potencia > 0.97) bruto.potencia = 1;
    desenharPotencia();
  }
  potencia.addEventListener('pointermove', moverPotencia);
  potencia.addEventListener('pointerup', () => { arrastoPot = null; });
  potencia.addEventListener('pointercancel', () => { arrastoPot = null; });

  lemes.querySelectorAll('[data-leme]').forEach((b) => {
    const v = Number(b.dataset.leme);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); entrada.lemeBotao = v; b.classList.add('ativo'); try { b.setPointerCapture(e.pointerId); } catch { /* nada */ } });
    const solta = () => { if (entrada.lemeBotao === v) entrada.lemeBotao = 0; b.classList.remove('ativo'); };
    b.addEventListener('pointerup', solta); b.addEventListener('pointercancel', solta);
  });
  const freioBtn = botoes.querySelector('[data-acao="freio"]');
  freioBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); entrada.freioBotao = true; try { freioBtn.setPointerCapture(e.pointerId); } catch { /* nada */ } });
  freioBtn.addEventListener('pointerup', () => { entrada.freioBotao = false; });
  freioBtn.addEventListener('pointercancel', () => { entrada.freioBotao = false; });
  // trem (Condor), fumaça (Gavião) e a manivela de emergência (segurar)
  function trocarTrem() {
    if (!V.TIPOS[tipo]?.tremRetratil || av?.tremTravado) return;
    if (av.noChao && (bruto.trem ?? 1) >= 1) { ctl.som('erro'); ctl.status('No chão o trem não recolhe (a trava não deixa)', 'voce'); return; }
    bruto.trem = (bruto.trem ?? 1) >= 1 ? 0 : 1;
    ctl.som('clique'); som.trem();
    desenharBotoes();
  }
  function trocarFumaca() {
    if (tipo !== 'gaviao') return;
    bruto.fumaca = !bruto.fumaca;
    ctl.som('clique');
    desenharBotoes();
  }
  botoes.querySelector('[data-acao="trem"]').onclick = () => trocarTrem();
  botoes.querySelector('[data-acao="fumaca"]').onclick = () => trocarFumaca();
  const manivelaBtn = botoes.querySelector('[data-acao="manivela"]');
  manivelaBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); entrada.manivela = true; manivelaBtn.classList.add('ativo'); try { manivelaBtn.setPointerCapture(e.pointerId); } catch { /* nada */ } });
  const soltaManivela = () => { entrada.manivela = false; manivelaBtn.classList.remove('ativo'); };
  manivelaBtn.addEventListener('pointerup', soltaManivela);
  manivelaBtn.addEventListener('pointercancel', soltaManivela);
  // flaps: cada toque desce 10° até 30° e depois sobe de 10 em 10 (para recolher aos poucos na arremetida)
  botoes.querySelector('[data-acao="flaps"]').onclick = () => {
    if (bruto.flaps >= 3) flapsDir = -1; else if (bruto.flaps <= 0) flapsDir = 1;
    mudarFlaps(flapsDir);
  };
  segurar(botoes.querySelector('[data-acao="camera"]'), () => trocarCamera(), abrirMenuCam);
  segurar(camEl, () => trocarCamera(), abrirMenuCam);
  palco.addEventListener('pointerdown', (e) => { if (!menuCam.hidden && !e.target.closest('.voo-menu-cam, [data-acao="camera"], .voo-cam-topo')) menuCam.hidden = true; });
  // minimapa: toque alterna proa/norte; segurar abre o mapa grande
  segurar(miniEl, () => {
    const o = opcoes(); prefs.voo = { ...o, minimapa: o.minimapa === 'proa' ? 'norte' : 'proa' }; guardar(); ctl.som('clique'); tempoMini = 1;
  }, () => abrirMapa());
  mapaBtn.onclick = () => { ctl.som('clique'); abrirMapa(); };

  // ---------- Câmera livre: arrastar gira, dois dedos (ou a rodinha) dão zoom, toque duplo volta ----------
  const dedos = new Map(); let pinca = null; let ultimoToque = 0;
  tela3d.addEventListener('pointerdown', (e) => {
    if (camera !== 'livre') return;
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { tela3d.setPointerCapture(e.pointerId); } catch { /* nada */ }
    if (dedos.size === 2) { const [a, b] = [...dedos.values()]; pinca = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: orbita.dist }; }
    const agora = performance.now();
    if (dedos.size === 1 && agora - ultimoToque < 320) orbita = { ...ORBITA };
    ultimoToque = agora;
  });
  tela3d.addEventListener('pointermove', (e) => {
    const d = dedos.get(e.pointerId);
    if (!d || camera !== 'livre') return;
    const dx = e.clientX - d.x; const dy = e.clientY - d.y;
    d.x = e.clientX; d.y = e.clientY;
    if (dedos.size >= 2 && pinca) {
      const [a, b] = [...dedos.values()];
      orbita.dist = Math.max(8, Math.min(120, pinca.dist * pinca.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y))));
    } else {
      orbita.az -= dx * 0.008;
      orbita.el = Math.max(-0.15, Math.min(1.45, orbita.el + dy * 0.006));
    }
  });
  const soltaDedo = (e) => { dedos.delete(e.pointerId); if (dedos.size < 2) pinca = null; };
  tela3d.addEventListener('pointerup', soltaDedo);
  tela3d.addEventListener('pointercancel', soltaDedo);
  tela3d.addEventListener('wheel', (e) => { if (camera !== 'livre') return; e.preventDefault(); orbita.dist = Math.max(8, Math.min(120, orbita.dist * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });

  // ---------- Mapa grande ----------
  function abrirMapa() {
    if (!rodando || !av || av.pane) return;
    menuCam.hidden = true;
    som.pausar(true);
    mapaEl.hidden = false;
    soltarTudo();
    desenharMapaGrande();
  }
  function fecharMapa() { mapaEl.hidden = true; anterior = 0; if (!pausado) som.pausar(false); }
  function desenharMapaGrande() {
    const info = V.leitura(av);
    const lista = mundo.AEROPORTOS.map((ap) => {
      const r = V.rumoEDistancia(av, ap);
      return `<button class="voo-mapa-ap${destino === ap.id ? ' escolhido' : ''}" data-ap="${ap.id}" aria-pressed="${destino === ap.id}"><b>${ap.nome}</b><small>pista ${mundo.nomePista(ap)} · ${V.textoDistancia(r.d)} · rumo ${String(Math.round(r.rumo) % 360).padStart(3, '0')}°</small></button>`;
    }).join('');
    mapaEl.innerHTML = `<div class="voo-mapa-caixa"><canvas class="voo-mapa-tela" role="img" aria-label="Mapa do Arquipélago Azul com o avião e os quatro aeroportos"></canvas>
      <div class="voo-mapa-lado"><strong>🗺️ Arquipélago Azul</strong><p class="voo-pequeno">Você: ${fmt(Math.max(0, info.altitude))} pés, proa ${String(Math.round(info.rumo) % 360).padStart(3, '0')}°. Toque num aeroporto para traçar a rota.</p>${lista}<button class="botao" data-fechar>Voltar a voar</button></div></div>`;
    const tela = mapaEl.querySelector('canvas');
    requestAnimationFrame(() => {
      if (!ajustarCanvas(tela)) return;
      desenharMapa(de(tela), tela.clientWidth, tela.clientHeight, { av: { x: av.p.x, z: av.p.z, proa: info.rumo }, destino, alcance: alcanceAgora(info) });
    });
    mapaEl.querySelectorAll('[data-ap]').forEach((b) => { b.onclick = () => { destino = destino === b.dataset.ap ? null : b.dataset.ap; ctl.som('clique'); tempoMini = 1; desenharMapaGrande(); }; });
    mapaEl.querySelector('[data-fechar]').onclick = () => { ctl.som('clique'); fecharMapa(); };
    mapaEl.querySelector('[data-fechar]').focus({ preventScroll: true });
  }

  function mudarFlaps(d) {
    bruto.flaps = Math.max(0, Math.min(3, bruto.flaps + d));
    ctl.som('clique');
    desenharBotoes();
  }
  function trocarCamera(para = null) {
    const ids = CAMERAS.map((c) => c[0]);
    camera = para ?? ids[(ids.indexOf(camera) + 1) % ids.length];
    if (camera === 'livre') orbita = { ...ORBITA };
    prefs.voo = { ...opcoes(), camera }; guardar();
    ctl.som('clique');
    desenharBotoes();
    medir();
    // o nome da câmera aparece por um segundo
    const [, nome, ic] = nomeCamera(camera);
    avisoCam.textContent = `${ic} ${nome}`;
    avisoCam.classList.remove('mostra'); void avisoCam.offsetWidth; avisoCam.classList.add('mostra');
    clearTimeout(avisoCam.relogio);
    avisoCam.relogio = setTimeout(() => avisoCam.classList.remove('mostra'), 1000);
  }
  // segurar o botão da câmera abre o menu para escolher direto
  function abrirMenuCam() {
    menuCam.innerHTML = CAMERAS.map(([id, nome, ic]) => `<button role="menuitemradio" aria-checked="${id === camera}" data-cam="${id}"><span>${ic}</span>${nome}</button>`).join('');
    menuCam.hidden = false;
    menuCam.querySelectorAll('[data-cam]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); menuCam.hidden = true; trocarCamera(b.dataset.cam); }; });
  }
  function segurar(botao, curto, longo) {
    let relogio = null; let longoFeito = false;
    botao.addEventListener('pointerdown', (e) => { e.preventDefault(); longoFeito = false; relogio = setTimeout(() => { longoFeito = true; longo(); }, 480); });
    const solta = () => { clearTimeout(relogio); };
    botao.addEventListener('pointerup', () => { solta(); if (!longoFeito) curto(); });
    botao.addEventListener('pointercancel', solta);
    botao.addEventListener('pointerleave', solta);
    botao.addEventListener('contextmenu', (e) => e.preventDefault());
    botao.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); curto(); } });
  }
  function soltarTudo() {
    entrada.joy = null; entrada.teclas.clear(); entrada.lemeBotao = 0; entrada.freioBotao = false; entrada.manivela = false; arrastoPot = null;
    manche.classList.remove('ativo');
  }
  palco.addEventListener('touchmove', (e) => { if (!e.target.closest('.voo-cartao')) e.preventDefault(); }, { passive: false });
  palco.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- Teclado ----------
  const normal = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  const teclaDesce = (e) => {
    if (!raiz.isConnected) { limparOuvintes(); return; }
    if (palco.hidden) return;
    const k = normal(e);
    if (!mapaEl.hidden) { if (k === 'Escape' || k === 'm') { e.preventDefault(); fecharMapa(); } return; }
    if (k === 'Escape' || k === 'p') { e.preventDefault(); pausar(!pausado); return; }
    if (!camada.hidden) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'PageUp', 'PageDown'].includes(k)) e.preventDefault();
    if (e.repeat) return;
    if (k === 'f') { mudarFlaps(e.shiftKey ? -1 : 1); return; }
    if (k === 'v') { mudarFlaps(-1); return; }
    if (k === 'c') { trocarCamera(); return; }
    if (k === 'm') { abrirMapa(); return; }
    if (k === 'g') { trocarTrem(); return; }
    if (k === 'x') { trocarFumaca(); return; }
    entrada.teclas.add(k);
  };
  const teclaSobe = (e) => { entrada.teclas.delete(normal(e)); if (e.key === 'Shift') entrada.teclas.delete('Shift'); };
  document.addEventListener('keydown', teclaDesce);
  document.addEventListener('keyup', teclaSobe);
  const perdeuFoco = () => soltarTudo();
  window.addEventListener('blur', perdeuFoco);

  // ---------- Inclinar o celular ----------
  async function ligarInclinacao() {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission();
        if (r !== 'granted') throw new Error('negado');
      }
    } catch {
      prefs.voo = { ...opcoes(), manche: 'tela' }; guardar();
      cartao('<strong>Sem inclinar, tudo bem!</strong><p>O celular não deixou usar a inclinação. O manche fica na tela: arraste a bolinha do lado esquerdo.</p>', [['Entendi', () => { camada.hidden = true; anterior = 0; }]]);
      return;
    }
    entrada.inclinar = { zero: null, valor: null };
    window.addEventListener('deviceorientation', aoInclinar);
  }
  function aoInclinar(e) {
    const inc = entrada.inclinar;
    if (!inc || e.beta == null || e.gamma == null) return;
    const s = V.inclinacaoDaTela(e.beta, e.gamma, anguloDaTela());
    if (!inc.zero) inc.zero = s;
    const zona = (v, z = 3, max = 24) => { const a = Math.abs(v) - z; return a <= 0 ? 0 : Math.sign(v) * Math.min(1, a / (max - z)); };
    inc.valor = { x: zona(s.rolagem), y: zona(s.arfagem - inc.zero.arfagem) };
  }
  const anguloDaTela = () => (screen.orientation?.angle ?? window.orientation ?? 0);

  // ---------- Pausa e saída ----------
  function pausar(sim) {
    if (!rodando || palco.hidden || (av?.pane && sim)) return;
    if (sim && !mapaEl.hidden) fecharMapa();
    pausado = sim;
    pausaEl.textContent = sim ? '▶' : 'Ⅱ';
    pausaEl.setAttribute('aria-label', sim ? 'Continuar' : 'Pausar');
    som.pausar(sim);
    if (sim) {
      voz.calar();
      const o = opcoes();
      const mini = { proa: 'girando com a proa', norte: 'norte para cima', oculto: 'escondido' }[o.minimapa];
      const opcoesCartao = [['Continuar', () => pausar(false)], [`Câmera: ${nomeCamera(camera)[1]}`, () => { trocarCamera(); pausar(true); }], [`Minimapa: ${mini}`, () => {
        const ord = ['proa', 'norte', 'oculto'];
        prefs.voo = { ...opcoes(), minimapa: ord[(ord.indexOf(opcoes().minimapa) + 1) % 3] }; guardar(); tempoMini = 1; pausar(true);
      }], ['🗺️ Mapa', () => { pausar(false); abrirMapa(); }]];
      if (voz.temVoz()) opcoesCartao.push([`🗣️ Voz: ${voz.vozLigada() ? 'ligada' : 'desligada'}`, () => { voz.trocarVoz(); pausar(true); }]);
      if (entrada.inclinar) opcoesCartao.push(['Recentralizar a inclinação', () => { entrada.inclinar.zero = null; pausar(false); }]);
      const nomeAjuda = { facil: 'Fácil', medio: 'Médio', realista: 'Realista' }[o.ajuda];
      if (escola?.L) {
        const qual = escola.missao ? 'a missão' : 'a lição';
        opcoesCartao.push([`Recomeçar ${qual}`, () => { reiniciarLicao(); pausar(false); }], [`Sair d${qual}`, () => { aba = 'escola'; telaInicial(); }]);
        const D = daEscola(); const l = D.def();
        cartao(`<strong>Pausado</strong><p>${D.rotulo()}: ${l.titulo} · ajuda ${nomeAjuda}</p><p class="voo-pequeno">🎯 ${l.objetivo}</p>`, opcoesCartao);
      } else {
        opcoesCartao.push(['Recomeçar', () => { reiniciarVoo(); pausar(false); }], ['Sair do voo', () => telaInicial()]);
        const pn = panes?.aconteceu ? ` · pane: ${A.PANES[panes.id].nome.toLowerCase()}` : panes ? ' · panes surpresa' : '';
        cartao(`<strong>Pausado</strong><p>${A.aviao(tipo).nome} · ${mundo.aeroporto(partida).nome} · ${mundo.tempoDe(tempoId).nome} · ${V.textoVento(vento)} · ajuda ${nomeAjuda}${pn}</p>`, opcoesCartao);
      }
    } else { camada.hidden = true; anterior = 0; }
  }
  pausaEl.onclick = () => { ctl.som('clique'); pausar(!pausado); };
  sairEl.onclick = () => { ctl.som('clique'); telaInicial(); };
  const aoEsconder = () => {
    if (document.hidden && rodando && !pausado && camada.hidden) pausar(true);
    if (document.hidden) som.pausar(true);
    else if (!pausado && camada.hidden) som.pausar(false);
  };
  document.addEventListener('visibilitychange', aoEsconder);

  function limparOuvintes() {
    document.removeEventListener('keydown', teclaDesce);
    document.removeEventListener('keyup', teclaSobe);
    document.removeEventListener('visibilitychange', aoEsconder);
    window.removeEventListener('blur', perdeuFoco);
    window.removeEventListener('deviceorientation', aoInclinar);
  }

  // Ao sair do jogo, libera o 3D, desliga os sons e devolve a rolagem ao app.
  const vigia = setInterval(() => {
    if (raiz.isConnected) return;
    clearInterval(vigia);
    geracao++;
    sairDoVoo();
    observador.disconnect();
    limparOuvintes();
    cena?.destruir();
    cena = null;
  }, 1000);

  // Só para capturas e testes (?demo no endereço): ver o estado do voo.
  if (demo) {
    window.vooDemo = {
      estado: () => (av ? { tipo, trem: av.trem, tremTravado: av.tremTravado, rpms: av.rpms, naAgua: av.naAgua, motorFalho: av.motorFalho, motorParado: av.motorParado, panes: panes ? { ...panes } : null, avisoTrem: ultimoAvisoTrem, fumaca: !!bruto.fumaca, efeitos: cena?.efeitos?.(), botoes: [...botoes.querySelectorAll('button')].filter((b) => !b.hidden).map((b) => b.dataset.acao), info: V.leitura(av), p: { ...av.p }, pane: av.pane, voo: { fase: voo.fase, pousos: voo.pousos, autorizado: voo.autorizado, ap: voo.ap }, camera, pausado, cartao: !camada.hidden, mapa: !mapaEl.hidden, potencia: bruto.potencia, flaps: bruto.flaps, manche: { ...bruto.manche }, ajuda, cena: cena?.info(), torre: torreEl.textContent, papi: V.papiParaAviao(av), moedas: prefs.carteira?.moedas, nuvem: saidaCena.nuvem, chovendo: saidaCena.chovendo, minimapa: opcoes().minimapa, destino } : null),
      quadros: () => demo.quadros.splice(0),
      voar,
      camera: (c) => trocarCamera(c),
      orbita: (o) => { Object.assign(orbita, o); },
      abrirMapa,
      fecharMapa,
      destino: (d) => { destino = d; },
      teletransportar: (x, y, z, rumo, nos, extra = {}) => { const r = V.aviaoEmVoo({ x, z, altitude: y, rumo, velocidade: nos / V.KT, tipo, ...extra }); av = r.av; bruto.potencia = r.potencia; bruto.trem = av.trem; voo.fase = 'voando'; cena.preparar(x, y, z); desenharBotoes(); },
      // aviões, missões e panes
      aviao: (id) => { prefs.voo = { ...opcoes(), aviao: id }; guardar(); },
      opcoes: (o) => { prefs.voo = { ...opcoes(), ...o }; guardar(); },
      missao: (id) => voar(null, null, id),
      apresentarMissao,
      missoes: (m) => { prefs.voo = { ...opcoes(), missoes: m }; guardar(); },
      pane: (id) => { const r = A.aplicarPane(av, id); if (panes) Object.assign(panes, { id, aconteceu: true }); else panes = { ...A.novasPanes(), id, aconteceu: true }; falarTorre(r.torre, mundo.aeroportoMaisPerto(av.p.x, av.p.z).ap.radio); desenharBotoes(); return r; },
      trem: () => trocarTrem(),
      fumaca: (v) => { if (!!bruto.fumaca !== v) trocarFumaca(); },
      manivela: (v) => { entrada.manivela = v; },
      av: () => av,
      pausar,
      reiniciar: reiniciarVoo,
      combustivel: (c) => { av.combustivel = c; },
      // Escola
      licao: (n) => voar(null, n),
      apresentar,
      aba: (a) => { aba = a; telaInicial(); },
      carteira: telaCarteira,
      escola: () => (escola?.L ? { n: escola.n, missao: escola.missao ?? null, fase: escola.L.fase, t: escola.L.t, alvo: escola.L.alvo, destaque: escola.L.destaque, metas: escola.L.metas.map((m) => ({ ...m })), fim: escola.L.fim, m: JSON.parse(JSON.stringify(escola.L.m)), fala: escola.fala, falas: escola.falas.length, motorParado: !!av.motorParado, rpm: av.rpm, hora: horaId, camera } : null),
      alvoNaTela: (id) => retanguloDe(id ?? escola?.L?.alvo),
      piloto: (fn) => { demo.piloto = fn; demo.tPiloto = 0; },
      velocidade: (k) => { demo.vel = k; },
      licoes: (l) => { prefs.voo = { ...opcoes(), licoes: l }; guardar(); },
    };
  }

  telaInicial();
  // O botão do app embaixo da tela: sorteia um voo (aeroporto, começo, hora, tempo e vento) e decola.
  function vooSurpresa() {
    const r = (l) => l[Math.floor(Math.random() * l.length)];
    prefs.voo = { ...opcoes(), aeroporto: r(SORTEIO.aeroporto), inicio: r(SORTEIO.inicio), hora: r(SORTEIO.hora), tempo: r(SORTEIO.tempo), vento: r(SORTEIO.vento) };
    guardar();
    telaInicial();
    voar();
  }
  if (voz.vozLigada()) voz.carregarFalas('voo'); // a voz já vem vindo enquanto a pessoa escolhe
  return { reiniciar: () => vooSurpresa() };
}
