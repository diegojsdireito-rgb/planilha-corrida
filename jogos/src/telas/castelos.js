// Tela da Guerra dos Castelos: escolha do jogo, arsenal e a batalha em 3D (tela cheia).
import { el, MOEDA } from '../comum.js';
import { prefs, guardar, placarDe } from '../dados.js';
import * as cs from '../castelos.js';

export const INFO = {
  id: 'castelos',
  nome: 'Guerra dos Castelos',
  descricao: 'Derrube a coroa do robô a canhão',
  regras: [
    'Cada um tem uma fortaleza de pedras de um lado do vale: torres com telhados pontudos, muralhas, portão, pontes e, no alto da torre mais alta, a coroa. Ganha quem derrubar a coroa do outro primeiro: ela precisa cair lá de cima da torre (bem abaixo de onde estava, contando do chão onde o castelo está, mesmo que seja no alto de uma montanha) ou sair de cima do castelo. Acertar a coroa em cheio quase sempre derruba; de raspão, quase nunca. As pedras caem, rolam morro abaixo e se soltam de verdade.',
    'Na sua vez, encoste o dedo em qualquer lugar da tela, puxe para trás (para baixo e para a esquerda) e solte, como um estilingue: quanto mais longe você puxa, mais forte o tiro. A linha pontilhada mostra o começo do voo; no fácil ela é comprida e conta o vento, no médio é curta e no difícil é curtinha e não conta o vento. No computador, as setas também miram e a barra de espaço atira.',
    'O vento muda a cada tiro: a seta e os tracinhos lá em cima mostram para onde ele sopra e com que força. Ele empurra a bola no ar.',
    'Munições: a bola de ferro nunca acaba. A cada partida você ganha uma de cada especial: 🔥 bola de fogo (estoura e quebra os blocos de perto), ✳️ tripla (lá no alto vira três bolas), ⚫ gigante (enorme e pesada) e 🎨 bomba de tinta (pinta o castelo de todas as cores). Mais delas se compram no Arsenal com as moedas ' + MOEDA + ' do app.',
    'Depois de você, o robô atira. No fácil ele erra bastante, no médio acerta às vezes e no difícil é bem certeiro. O robô também tem uma especial de cada.',
    'Vencer dá moedas: 20 no fácil, 35 no médio e 50 no difícil. Os guardinhas dos castelos nunca se machucam: quando o castelo treme, eles se escondem atrás do escudo ou saem correndo.',
    'Escolha o cenário (dia, pôr do sol ou noite com neve) e o terreno: Planície, com um rio no meio; Montanhas, com os dois castelos no alto de penhascos e o vale lá embaixo; Montanha × Vale, um lá no alto e o outro embaixo; Colinas, com um vale fundo no meio; e Desfiladeiro, com um abismo e uma ponte de cordas. Ou deixe sortear. A bola que bate no morro para ali mesmo, então mire por cima!',
    'No Montanha × Vale, atirar de baixo para cima é mais difícil (precisa de mais força). Para ficar justo, quem fica no vale ganha +1 bola de fogo e +1 gigante na partida, seja você ou o robô.',
    'Desafios: treze fases para derrubar a coroa de um castelo com poucas bolas. Sobrar 2 ou mais bolas vale 3 estrelas, sobrar 1 vale 2 e acertar na última vale 1. Cada estrela nova dá 10 moedas.',
  ],
};

export const ICONE = '<svg viewBox="0 0 12 12"><defs><linearGradient id="cast-ic" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc8ff"/><stop offset="1" stop-color="#d9f1ff"/></linearGradient></defs><rect width="12" height="12" rx="2" fill="url(#cast-ic)"/><path d="M0 9.6q3-.9 6 0t6 0V10a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2Z" fill="#6cc04f"/><rect x="1.6" y="4.4" width="1.6" height="5.4" fill="#9fb2ea"/><rect x="5.2" y="4.4" width="1.6" height="5.4" fill="#9fb2ea"/><rect x="3" y="5.8" width="2.4" height="4" fill="#b9c9f4"/><path d="M1.3 4.5 2.4 2.4 3.5 4.5ZM4.9 4.5 6 2.4 7.1 4.5Z" fill="#25b39e"/><path d="M3.3 5.8 3.6 4.9 4 5.4 4.2 4.7 4.4 5.4 4.8 4.9 5.1 5.8Z" fill="#ffc83d"/><rect x="3.9" y="7.9" width=".7" height="1.9" rx=".35" fill="#9a6640"/><path d="M7.6 5.2Q9.3 2.2 10.8 3.6" fill="none" stroke="#fff" stroke-width=".35" stroke-dasharray=".5 .45" stroke-linecap="round"/><circle cx="10.6" cy="4.2" r=".75" fill="#3a3f4c"/><circle cx="10.35" cy="3.95" r=".22" fill="#9aa3b5"/></svg>';

const dados = () => (prefs.castelos = cs.normalizarDados(prefs.castelos));

export function resumo() {
  const p = placarDe('castelos');
  const est = cs.totalEstrelas(prefs.castelos);
  return {
    cartao: `<b>${p.v} × ${p.d}</b> você × robô${est ? ` · ${est} ★` : ''}`,
    placar: `<span class="lado"><span class="avatar voce">🙂</span>Você <span class="num">${p.v}</span></span><span class="x">×</span><span class="lado"><span class="num">${p.d}</span> Robô <span class="avatar robo">🤖</span></span>${est ? `<span class="emp">${est} ★ desafios</span>` : ''}`,
    painel: { valor: `${p.v} × ${p.d}`, rotulo: 'você × robô', sub: `${est} ${est === 1 ? 'estrela' : 'estrelas'} nos desafios` },
  };
}

// Desenhos das munições (pequenos, para os botões).
export function iconeMunicao(tipo) {
  const bola = (cor, brilho = '#ffffff') => `<circle cx="12" cy="12" r="8" fill="${cor}"/><circle cx="9" cy="9" r="2.4" fill="${brilho}" opacity=".55"/>`;
  const svg = {
    normal: bola('#3a3f4c', '#b9c2d6'),
    fogo: `<path d="M12 2c1 4 6 5 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 1.5 1 2 2 2 3 1-2 2-4 2-7Z" fill="#ff8a2a"/><path d="M12 9c.6 2 3 3 3 6a3 3 0 0 1-6 0c0-1.5 1-2 1-3.5.8.6 1.1 1.1 1.1 1.6.5-1.1.9-2.4.9-4.1Z" fill="#ffd23f"/>`,
    tripla: `<circle cx="7" cy="15" r="4.4" fill="#5a6478"/><circle cx="17" cy="15" r="4.4" fill="#5a6478"/><circle cx="12" cy="7.4" r="4.4" fill="#5a6478"/><g fill="#c7d0e2" opacity=".7"><circle cx="5.6" cy="13.6" r="1.2"/><circle cx="15.6" cy="13.6" r="1.2"/><circle cx="10.6" cy="6" r="1.2"/></g>`,
    gigante: `<circle cx="12" cy="12" r="10.5" fill="#4a4f5c"/><circle cx="8.2" cy="8.2" r="3" fill="#aab3c6" opacity=".6"/><path d="M5 17.5h14" stroke="#2b2f38" stroke-width="1.2" stroke-linecap="round" opacity=".6"/>`,
    tinta: `<circle cx="12" cy="13" r="7.5" fill="#ff4f9a"/><circle cx="4" cy="6" r="2" fill="#ffd21f"/><circle cx="20" cy="6.5" r="2.3" fill="#35d07f"/><circle cx="20.5" cy="19" r="1.7" fill="#3fa9ff"/><circle cx="3.6" cy="19" r="1.5" fill="#a66bff"/><circle cx="9.5" cy="10.5" r="2" fill="#fff" opacity=".5"/>`,
  }[tipo];
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${svg}</svg>`;
}

// Miniatura de um terreno: o perfil da lógica com os dois castelinhos em cima.
export function miniTerreno(id, alto = 'robo') {
  const t = cs.gerarTerreno(id, { alto });
  const W = 64; const H = 36; const xm = 22; const yBase = 15;
  const sx = (x) => W / 2 + (x / xm) * (W / 2);
  const sy = (y) => (y >= 0 ? 30 - y * (yBase / 9) : 30 - y * (6 / 14));
  const pts = t.perfil.filter(([x]) => Math.abs(x) <= xm + 1).map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`);
  const castelo = (lado, cor, teto) => {
    const x = sx(cs.centroDe(lado)); const y = sy(t.base[lado]);
    return `<rect x="${x - 4}" y="${y - 8}" width="8" height="8" fill="${cor}"/><rect x="${x - 6}" y="${y - 11}" width="3" height="11" fill="${cor}"/><path d="M${x - 7} ${y - 11}l2.5-4 2.5 4Z" fill="${teto}"/>`;
  };
  const rio = t.id === 'desfiladeiro' || !t.rio.largura ? '' : `<rect x="${sx(t.rio.x - t.rio.largura / 2 - 0.3)}" y="${sy(t.rio.y) - 1.2}" width="${(t.rio.largura + 0.6) * (W / 2 / xm)}" height="2" fill="#3fb6f0"/>`;
  const ponte = t.id === 'desfiladeiro' ? `<path d="M${sx(-cs.BORDA)} 30Q32 34 ${sx(cs.BORDA)} 30" fill="none" stroke="#a0703e" stroke-width="1.4"/>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect width="${W}" height="${H}" rx="5" fill="#bfe6ff"/><path d="M0 ${H}L${pts.join('L')}L${W} ${H}Z" fill="#6cc04f"/><path d="M${pts.join('L')}" fill="none" stroke="#4f9a3a" stroke-width="1"/>${rio}${ponte}${castelo('voce', '#9fb2ea', '#25b39e')}${castelo('robo', '#f1c47e', '#ec6a3c')}</svg>`;
}
const MINI_SORTEAR = '<svg viewBox="0 0 64 36" aria-hidden="true"><rect width="64" height="36" rx="5" fill="#e8e1ff"/><rect x="22" y="8" width="20" height="20" rx="4" fill="#fff" stroke="#8a6cff" stroke-width="1.6"/><g fill="#8a6cff"><circle cx="27" cy="13" r="1.8"/><circle cx="32" cy="18" r="1.8"/><circle cx="37" cy="23" r="1.8"/><circle cx="37" cy="13" r="1.8"/><circle cx="27" cy="23" r="1.8"/></g></svg>';

const SETA_VENTO = '<svg viewBox="0 0 24 12" aria-hidden="true"><path d="M2 6h16M14 2l5 4-5 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const HEROI = `<svg viewBox="0 0 320 150" aria-hidden="true">
  <defs><linearGradient id="cast-ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5db6ff"/><stop offset="1" stop-color="#dff4ff"/></linearGradient></defs>
  <rect width="320" height="150" fill="url(#cast-ceu)"/>
  <circle cx="268" cy="30" r="14" fill="#fff3b0"/>
  <g fill="#fff" opacity=".9"><ellipse cx="70" cy="30" rx="22" ry="8"/><ellipse cx="86" cy="25" rx="14" ry="9"/><ellipse cx="200" cy="40" rx="18" ry="6"/></g>
  <path d="M0 98 Q60 80 120 96 T240 92 T320 96 V150 H0Z" fill="#86a9d6" opacity=".6"/>
  <path d="M0 118 Q80 104 160 116 T320 114 V150 H0Z" fill="#79c95a"/>
  <rect x="150" y="110" width="20" height="40" fill="#3fb6f0" opacity=".85"/>
  <g transform="translate(18 54)">
    <rect x="0" y="6" width="18" height="62" fill="#9fb2ea"/><path d="M-4 8 9 -12 22 8Z" fill="#25b39e"/>
    <rect x="18" y="26" width="40" height="42" fill="#b9c9f4"/><rect x="58" y="16" width="18" height="52" fill="#9fb2ea"/><path d="M54 18 67 -2 80 18Z" fill="#25b39e"/>
    <rect x="30" y="50" width="14" height="18" rx="7" fill="#9a6640"/><rect x="24" y="34" width="6" height="8" fill="#41528a"/><rect x="46" y="34" width="6" height="8" fill="#41528a"/>
    <path d="M30 26 32 18 36 23 38 15 40 23 44 18 46 26Z" fill="#ffc83d"/>
    <path d="M9 -12v-10l10 4-10 4" fill="#ffd84d"/>
  </g>
  <g transform="translate(222 54)">
    <rect x="62" y="6" width="18" height="62" fill="#f1c47e"/><path d="M58 8 71 -12 84 8Z" fill="#ec6a3c"/>
    <rect x="22" y="26" width="40" height="42" fill="#f7d79a"/><rect x="4" y="16" width="18" height="52" fill="#f1c47e"/><path d="M0 18 13 -2 26 18Z" fill="#ec6a3c"/>
    <rect x="36" y="50" width="14" height="18" rx="7" fill="#7a4a2a"/><rect x="28" y="34" width="6" height="8" fill="#6a4630"/><rect x="50" y="34" width="6" height="8" fill="#6a4630"/>
    <path d="M34 26 36 18 40 23 42 15 44 23 48 18 50 26Z" fill="#ffc83d"/>
    <path d="M71 -12v-10l10 4-10 4" fill="#5ae6ff"/>
  </g>
  <path d="M104 104 Q170 10 236 70" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 6" stroke-linecap="round"/>
  <circle cx="232" cy="66" r="7" fill="#3a3f4c"/><circle cx="230" cy="64" r="2" fill="#aab3c6"/>
  <g transform="translate(98 104)"><circle cx="-4" cy="10" r="6" fill="#7a4a28"/><circle cx="8" cy="10" r="6" fill="#7a4a28"/><rect x="-8" y="0" width="20" height="8" fill="#9a6236"/><rect x="0" y="-8" width="16" height="9" rx="4" fill="#3b4150" transform="rotate(-40 2 -4)"/></g>
</svg>`;

const fmt = (n) => n.toLocaleString('pt-BR');

export function montar(area, ctl) {
  const raiz = el('div', 'castelos');
  const inicio = el('div', 'cast-inicio');
  const palco = el('div', 'cast-palco');
  palco.hidden = true;
  const tela3d = el('canvas', 'cast-3d');
  tela3d.setAttribute('role', 'img');
  tela3d.setAttribute('aria-label', 'Batalha de castelos: puxe para trás e solte para atirar com o canhão');
  const topo = el('div', 'cast-topo');
  const sairEl = el('button', 'botao-icone cast-sair', '‹');
  sairEl.setAttribute('aria-label', 'Sair da partida');
  const vezEl = el('div', 'cast-pilula cast-vez');
  const ventoEl = el('div', 'cast-pilula cast-vento');
  const pausaEl = el('button', 'botao-icone cast-pausa', 'Ⅱ');
  pausaEl.setAttribute('aria-label', 'Pausar');
  topo.append(sairEl, vezEl, ventoEl, pausaEl);
  const extraEl = el('div', 'cast-extra');
  const municoesEl = el('div', 'cast-municoes');
  municoesEl.setAttribute('role', 'group');
  municoesEl.setAttribute('aria-label', 'Munição');
  const miraEl = el('div', 'cast-mira');
  miraEl.innerHTML = '<svg><line class="elastico"/><circle class="ponta" r="14"/><circle class="base" r="9"/></svg><span class="forca"></span>';
  const dicaEl = el('div', 'cast-dica', '<span class="mao">👆</span><b>Puxe para trás e solte!</b>');
  dicaEl.hidden = true;
  const avisoEl = el('div', 'cast-aviso');
  avisoEl.setAttribute('role', 'status');
  avisoEl.setAttribute('aria-live', 'polite');
  const camada = el('div', 'cast-camada');
  camada.hidden = true;
  palco.append(tela3d, miraEl, topo, extraEl, municoesEl, dicaEl, avisoEl, camada);
  raiz.append(inicio, palco);
  area.append(raiz);

  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let batalha = null;
  let partida = null;
  let geracao = 0;
  let aba = 'robo';
  let pausado = false;
  let rodando = false;
  let relogio = 0;
  let anterior = 0;
  let W = 1; let H = 1;
  let escolhida = 'normal';
  let pedidoTiro = null; // promessa da vez do jogador
  let puxao = null;
  let ultimoLance = null;
  let jaAtirou = false;
  let cenarioAtual = 'dia';
  let terreno = cs.PLANO;
  const esperas = [];
  const espera = (ms) => new Promise((r) => esperas.push({ ate: relogio + ms / 1000, r }));
  const esperaAte = (cond, maxMs) => new Promise((r) => esperas.push({ ate: relogio + maxMs / 1000, cond, r }));

  // ---------- Tela inicial do jogo ----------
  function telaInicial(msg = '') {
    geracao++;
    sairDaBatalha();
    const d = dados();
    const moedas = prefs.carteira?.moedas ?? 0;
    const est = cs.totalEstrelas(d);
    inicio.hidden = false;
    inicio.innerHTML = `
      <div class="cast-heroi">${HEROI}</div>
      <div class="cast-carteira"><span>${MOEDA} <b>${fmt(moedas)}</b> moedas</span><span>⭐ <b>${est}</b> de ${cs.FASES.length * 3}</span></div>
      <div class="cast-abas" role="tablist">
        <button role="tab" data-aba="robo" aria-selected="${aba === 'robo'}">⚔️ Contra o robô</button>
        <button role="tab" data-aba="desafios" aria-selected="${aba === 'desafios'}">🎯 Desafios</button>
      </div>
      ${msg ? `<p class="cast-msg" role="status">${msg}</p>` : ''}
      ${aba === 'robo' ? conteudoRobo(d) : conteudoDesafios(d)}`;
    inicio.querySelectorAll('[data-aba]').forEach((b) => { b.onclick = () => { aba = b.dataset.aba; ctl.som('clique'); telaInicial(); }; });
    inicio.querySelectorAll('[data-cenario]').forEach((b) => {
      b.onclick = () => { prefs.castelos = { ...dados(), cenario: b.dataset.cenario }; guardar(); ctl.som('clique'); telaInicial(); };
    });
    inicio.querySelectorAll('[data-terreno]').forEach((b) => {
      b.onclick = () => { prefs.castelos = { ...dados(), terreno: b.dataset.terreno }; guardar(); ctl.som('clique'); telaInicial(); };
    });
    inicio.querySelectorAll('[data-comprar]').forEach((b) => {
      b.onclick = () => {
        const tipo = b.dataset.comprar;
        const r = cs.comprarMunicao(prefs.carteira, dados(), tipo, 1);
        if (r.erro) { ctl.som('erro'); telaInicial(r.erro); return; }
        prefs.carteira = r.carteira; prefs.castelos = r.dados; guardar();
        ctl.som('moeda');
        telaInicial(`+1 ${cs.MUNICOES[tipo].nome.toLowerCase()} no arsenal!`);
      };
    });
    inicio.querySelectorAll('[data-jogar]').forEach((b) => { b.onclick = () => jogar('robo'); });
    inicio.querySelectorAll('[data-fase]').forEach((b) => { b.onclick = () => jogar('desafio', Number(b.dataset.fase)); });
    ctl.status(aba === 'robo' ? 'Derrube a coroa do castelo do robô!' : 'Derrube a coroa com poucas bolas', 'voce');
  }

  function conteudoRobo(d) {
    const cen = [['sortear', '🎲', 'Sortear'], ...cs.CENARIOS.map((c) => [c.id, c.emoji, c.nome])];
    return `<p class="cast-sub">Os dois castelos ficam frente a frente, cada um com uma coroa lá no alto. Derrube a do robô antes que ele derrube a sua!</p>
      <p class="rotulo">Cenário</p>
      <div class="cast-cenarios">${cen.map(([id, em, nome]) => `<button data-cenario="${id}" aria-pressed="${d.cenario === id}" class="cen-${id}"><span>${em}</span>${nome}</button>`).join('')}</div>
      <p class="rotulo">Terreno</p>
      <div class="cast-terrenos">${[['sortear', 'Sortear', 'Um terreno diferente a cada partida.'], ...cs.TERRENOS.map((t) => [t.id, t.nome, t.descricao])].map(([id, nome, desc]) => `<button data-terreno="${id}" aria-pressed="${d.terreno === id}" title="${desc}">${id === 'sortear' ? MINI_SORTEAR : miniTerreno(id)}<span>${nome}</span></button>`).join('')}</div>
      <p class="cast-dica-terreno">${d.terreno === 'sortear' ? 'Um terreno diferente a cada partida.' : cs.TERRENOS.find((t) => t.id === d.terreno).descricao}</p>
      <p class="rotulo">Arsenal</p>
      <div class="cast-arsenal">${cs.ESPECIAIS.map((t) => {
        const m = cs.MUNICOES[t];
        return `<div class="cast-item"><span class="ic">${iconeMunicao(t)}</span><span class="txt"><b>${m.nome}</b><small>${m.descricao}</small><small class="qtd">1 grátis por partida · guardadas: <b>${d.estoque[t]}</b></small></span><button class="botao pequeno" data-comprar="${t}" aria-label="Comprar ${m.nome} por ${m.preco} moedas">${MOEDA} ${m.preco}</button></div>`;
      }).join('')}</div>
      <button class="botao grande cast-jogar" data-jogar>⚔️ Jogar</button>`;
  }

  function conteudoDesafios(d) {
    return `<p class="cast-sub">Sem robô atirando de volta: derrube a coroa com as bolas que a fase dá. Quanto mais bolas sobrarem, mais estrelas.</p>
      <div class="cast-fases">${cs.FASES.map((f) => {
        const livre = cs.faseLiberada(d, f.n);
        const e = d.desafios[f.n] ?? 0;
        const extras = Object.keys(f.extras ?? {}).map((t) => `<i class="mini-ic">${iconeMunicao(t)}</i>`).join('');
        return `<button class="cast-fase${livre ? '' : ' trancada'}" data-fase="${f.n}" ${livre ? '' : 'disabled'} aria-label="Fase ${f.n}: ${f.nome}${livre ? `, ${e} estrelas` : ', trancada'}">
          <span class="num">${livre ? f.n : '🔒'}</span><b>${f.nome}</b>
          <small>${'⚫'.repeat(f.bolas)} ${f.vento ? `· 💨${f.vento}` : ''}${extras}</small>
          ${f.terreno ? `<span class="terreno">${miniTerreno(f.terreno, f.alto)}</span>` : ''}
          <span class="estrelas">${[1, 2, 3].map((k) => `<i class="${k <= e ? 'sim' : ''}">★</i>`).join('')}</span></button>`;
      }).join('')}</div>`;
  }

  // ---------- Batalha ----------
  function mostrarPalco() {
    inicio.hidden = true;
    palco.hidden = false;
    palco.classList.add('tela-cheia');
    document.documentElement.classList.add('jogo-tela-cheia');
    medir();
  }

  function sairDaBatalha() {
    rodando = false;
    pausado = false;
    pedidoTiro = null; puxao = null;
    esperas.length = 0;
    palco.hidden = true;
    palco.classList.remove('tela-cheia');
    document.documentElement.classList.remove('jogo-tela-cheia');
    camada.hidden = true;
    dicaEl.hidden = true;
    miraEl.classList.remove('ativa');
  }

  async function jogar(modo, fase = null) {
    ctl.som('clique');
    const minha = ++geracao;
    mostrarPalco();
    cartao('<strong>Montando os castelos…</strong><p class="cast-carregando">🏰 🧱 🧱 🏰</p>', []);
    if (!batalha) {
      try {
        const m = await import('../castelos3d.js');
        if (minha !== geracao) return;
        batalha = m.criarBatalha(tela3d, { som: ctl.som, reduzirMovimento: reduzir });
      } catch { batalha = null; }
    }
    if (minha !== geracao) return;
    if (!batalha) {
      cartao('<strong>Ops! Este aparelho não conseguiu abrir o 3D</strong><p>A Guerra dos Castelos precisa de gráficos 3D (WebGL). Tente atualizar o navegador ou jogar em outro aparelho.</p>', [['Voltar', () => telaInicial()]]);
      return;
    }
    partida = cs.novaPartida({ nivel: ctl.nivel(), modo, fase, roboComeca: modo === 'robo' && ctl.roboComeca(), terreno: dados().terreno });
    terreno = cs.terrenoDaPartida(partida);
    cenarioAtual = cs.escolherCenario(dados().cenario);
    palco.dataset.cenario = cenarioAtual;
    medir();
    batalha.montar({ cenario: cenarioAtual, varianteVoce: modo === 'desafio' ? 'classico' : partida.variante, varianteRobo: partida.variante, terreno });
    camada.hidden = true;
    escolhida = 'normal';
    jaAtirou = false;
    relogio = 0; anterior = 0;
    rodando = true; pausado = false;
    const id = ++lacoId;
    requestAnimationFrame((t) => laco(t, id));
    desenharHud();
    if (terreno.alto && modo === 'robo') {
      cartao(`<strong>${terreno.alto === 'voce' ? 'Você está lá no alto! ⛰️' : 'Você está no vale! 🏞️'}</strong><p>${terreno.alto === 'voce' ? 'O robô está lá embaixo, no vale. Por isso ele ganhou +1 bola de fogo e +1 gigante.' : 'Atirar morro acima precisa de mais força. Por isso você ganhou +1 bola de fogo 🔥 e +1 gigante ⚫.'}</p>`, [['Vamos lá!', () => { camada.hidden = true; }]]);
      await esperaAte(() => camada.hidden, 60000);
      if (minha !== geracao) return;
    }
    const nomeTerreno = cs.TERRENOS.find((t) => t.id === terreno.id)?.nome ?? '';
    const noVale = terreno.alto ? (terreno.alto === 'voce' ? 'Você está no alto da montanha!' : 'Você está no vale: atire com força!') : '';
    ctl.status(modo === 'desafio' ? `Fase ${fase}: ${cs.FASES.find((f) => f.n === fase).nome}${noVale ? ` · ${noVale}` : ''}` : `${nomeTerreno}: derrube a coroa do robô!${noVale ? ` ${noVale}` : ''}${terreno.alto && modo === 'robo' ? ` Quem está no vale ganhou +1 🔥 e +1 ⚫.` : ''}`, 'voce');
    try { await ciclo(minha); } catch { /* partida trocada */ }
  }

  const viva = (minha) => minha === geracao && rodando;

  async function ciclo(minha) {
    while (viva(minha) && !partida.fim) {
      batalha.definirVento(partida.vento.ax);
      desenharHud();
      if (partida.vento.forca >= 3) ctl.som('ventania');
      if (partida.vez === 'voce') {
        avisar(partida.modo === 'desafio' ? `Bola ${partida.tiros.voce + 1} de ${partida.tiros.voce + partida.bolas}` : 'Sua vez!');
        const t = await vezDoJogador();
        if (!viva(minha) || !t) return;
        atirar('voce', t.tipo, t.angulo, t.v);
      } else {
        avisar('Vez do robô 🤖');
        await espera(900);
        if (!viva(minha)) return;
        const tipo = cs.escolherMunicaoRobo(partida);
        const g = cs.gastarMunicao(partida, null, 'robo', tipo);
        if (!g.erro) partida = g.partida;
        const alvo = batalha.coroas().voce;
        // o robô mira na coroa por cima das torres da frente (os blocos como estão agora)
        const m = cs.mirarRobo({ alvo: { x: alvo.x, y: alvo.y }, ax: partida.vento.ax, nivel: partida.nivel, terreno, obstaculos: batalha.obstaculos('voce') });
        batalha.mirar('robo', m.angulo, null);
        await espera(800);
        if (!viva(minha)) return;
        atirar('robo', g.erro ? 'normal' : tipo, m.angulo, m.v);
      }
      await assentar();
      if (!viva(minha)) return;
      partida = cs.depoisDoTiro(partida, { caiuVoce: batalha.caiu('voce'), caiuRobo: batalha.caiu('robo') });
      batalha.voltarCamera();
      if (!partida.fim) await espera(350);
    }
    if (viva(minha)) terminar();
  }

  function atirar(lado, tipo, angulo, v) {
    batalha.tiro(lado, tipo, angulo, v);
    if (tipo !== 'normal') avisar(`${cs.MUNICOES[tipo].nome}!`);
    desenharHud();
  }

  // Espera a bola acabar e o castelo parar de desmoronar (no máximo uns segundos).
  async function assentar() {
    const comeco = relogio;
    await esperaAte(() => !batalha.emVoo(), 12000);
    await espera(900);
    let calmo = 0;
    await esperaAte(() => {
      calmo = batalha.movimento() < 2 ? calmo + 1 : 0;
      return calmo > 20 || relogio - comeco > 9;
    }, 7000);
    await espera(300);
  }

  function vezDoJogador() {
    obstaculosMira = null;
    const promessa = new Promise((r) => { pedidoTiro = r; });
    desenharMunicoes();
    if (!jaAtirou) mostrarDica();
    return promessa;
  }

  function terminar() {
    rodando = true; // continua desenhando a cena atrás do cartão
    const f = partida.fim;
    desenharHud();
    if (partida.modo === 'desafio') {
      const fase = cs.FASES.find((x) => x.n === partida.fase);
      if (f.resultado === 'vitoria') {
        const r = cs.registrarDesafio(dados(), fase.n, f.estrelas);
        prefs.castelos = r.dados;
        if (r.moedas) prefs.carteira = { ...prefs.carteira, moedas: (prefs.carteira?.moedas ?? 0) + r.moedas };
        guardar();
        ctl.som('fanfarra-castelo');
        const proxima = cs.FASES.find((x) => x.n === fase.n + 1);
        ctl.status(`Fase ${fase.n} concluída com ${f.estrelas} ${f.estrelas === 1 ? 'estrela' : 'estrelas'}!`, 'vitoria');
        cartao(`<strong>A coroa caiu! 👑</strong><p class="cast-estrelas">${[1, 2, 3].map((k) => `<i class="${k <= f.estrelas ? 'sim' : ''}">★</i>`).join('')}</p><p>Fase ${fase.n}: ${fase.nome}</p>${r.moedas ? `<p class="cast-ganho">+${r.moedas} ${MOEDA}</p>` : r.antes >= 3 ? '<p>Você já tinha as 3 estrelas aqui.</p>' : `<p>Faça mais de ${r.antes} ${r.antes === 1 ? 'estrela' : 'estrelas'} para ganhar moedas.</p>`}`,
          [...(proxima ? [['Próxima fase ▶', () => jogar('desafio', proxima.n)]] : []), ['Jogar de novo', () => jogar('desafio', fase.n)], ['Desafios', () => { aba = 'desafios'; telaInicial(); }]]);
      } else {
        ctl.som('derrota');
        ctl.status('As bolas acabaram. Tente de novo!', 'derrota');
        cartao(`<strong>As bolas acabaram</strong><p>A coroa ainda está lá em cima. Tente outro jeito: mais alto, mais forte ou nas torres da frente!</p>`, [['Tentar de novo', () => jogar('desafio', fase.n)], ['Desafios', () => { aba = 'desafios'; telaInicial(); }]]);
      }
      return;
    }
    const nivel = partida.nivel;
    if (f.resultado === 'vitoria') {
      const moedas = cs.moedasPorVitoria(nivel);
      prefs.carteira = { ...prefs.carteira, moedas: (prefs.carteira?.moedas ?? 0) + moedas };
      guardar();
      ctl.fim('vitoria', `Você derrubou a coroa do robô! +${moedas} moedas`, null, { moedas, tiros: partida.tiros.voce });
      setTimeout(() => ctl.som('fanfarra-castelo'), 500);
      cartao(`<strong>Você venceu! 🎉</strong><p>A coroa do robô foi ao chão.</p><p class="cast-ganho">+${moedas} ${MOEDA}</p><p class="cast-pequeno">${partida.tiros.voce} ${partida.tiros.voce === 1 ? 'tiro' : 'tiros'}</p>`, [['Jogar de novo', () => jogar('robo')], ['Voltar', () => telaInicial()]]);
    } else if (f.resultado === 'derrota') {
      ctl.fim('derrota', 'O robô derrubou a sua coroa 🤖', null, { tiros: partida.tiros.voce });
      cartao('<strong>O robô venceu 🤖</strong><p>Sua coroa caiu. Os guardinhas já estão arrumando tudo para a revanche!</p>', [['Revanche', () => jogar('robo')], ['Voltar', () => telaInicial()]]);
    } else {
      ctl.fim('empate', 'Empate: as bolas acabaram 🤝', null, { tiros: partida.tiros.voce });
      cartao('<strong>Empate 🤝</strong><p>Foram muitos tiros e as duas coroas continuam firmes.</p>', [['Jogar de novo', () => jogar('robo')], ['Voltar', () => telaInicial()]]);
    }
  }

  function cartao(html, botoes) {
    camada.hidden = false;
    camada.innerHTML = `<div class="cast-cartao">${html}<div class="cast-botoes"></div></div>`;
    const caixa = camada.querySelector('.cast-botoes');
    botoes.forEach(([txt, fn], k) => {
      const b = el('button', `botao${k ? ' secundario' : ''}`, txt);
      b.onclick = () => { ctl.som('clique'); fn(); };
      caixa.append(b);
    });
    camada.querySelector('button')?.focus({ preventScroll: true });
  }

  // ---------- HUD ----------
  function desenharHud() {
    if (!partida) return;
    const vez = partida.vez === 'voce' ? '<span>🙂</span>Sua vez' : '<span>🤖</span>Vez do robô';
    vezEl.innerHTML = partida.modo === 'desafio' ? `<span>🎯</span>Fase ${partida.fase}` : vez;
    vezEl.classList.toggle('robo', partida.vez === 'robo' && partida.modo === 'robo');
    const v = partida.vento;
    ventoEl.innerHTML = v.forca
      ? `<span class="seta" style="transform:scaleX(${v.sentido})">${SETA_VENTO}</span><span class="tracos">${Array.from({ length: cs.VENTO_MAX.dificil }, (_, k) => `<i class="${k < v.forca ? 'sim' : ''}"></i>`).join('')}</span>`
      : '<span class="calmo">Sem vento</span>';
    ventoEl.setAttribute('aria-label', v.forca ? `Vento ${v.forca} para a ${v.sentido > 0 ? 'direita, a favor' : 'esquerda, contra'}` : 'Sem vento');
    extraEl.innerHTML = partida.modo === 'desafio'
      ? `<span class="bolas" aria-label="${partida.bolas} bolas">${Array.from({ length: partida.bolas + partida.tiros.voce }, (_, k) => `<i class="${k < partida.bolas ? 'sim' : ''}"></i>`).join('')}</span>`
      : '';
    desenharMunicoes();
  }

  function desenharMunicoes() {
    if (!partida) return;
    const minhaVez = partida.vez === 'voce' && !!pedidoTiro;
    municoesEl.innerHTML = '';
    for (const t of ['normal', ...cs.ESPECIAIS]) {
      const n = cs.disponivel(partida, dados(), 'voce', t);
      if (partida.modo === 'desafio' && t !== 'normal' && n <= 0) continue;
      const b = el('button', `cast-mun${escolhida === t ? ' escolhida' : ''}`, `${iconeMunicao(t)}<small>${n === Infinity ? '∞' : n}</small>`);
      b.setAttribute('aria-label', `${cs.MUNICOES[t].nome}${n === Infinity ? '' : `: ${n}`}`);
      b.setAttribute('aria-pressed', String(escolhida === t));
      b.disabled = !minhaVez || n <= 0;
      b.onclick = () => { escolhida = t; ctl.som('clique'); desenharMunicoes(); avisar(cs.MUNICOES[t].nome); };
      municoesEl.append(b);
    }
  }

  let avisoRelogio = null;
  function avisar(txt) {
    avisoEl.textContent = txt;
    avisoEl.classList.remove('some'); void avisoEl.offsetWidth; avisoEl.classList.add('some');
    clearTimeout(avisoRelogio);
    avisoRelogio = setTimeout(() => { avisoEl.textContent = ''; }, 1800);
  }

  function mostrarDica() {
    const c = batalha.canhao('voce');
    dicaEl.style.left = `${Math.max(70, Math.min(W - 70, c.x))}px`;
    dicaEl.style.top = `${Math.max(90, Math.min(H - 150, c.y + 40))}px`;
    dicaEl.hidden = false;
  }

  // ---------- Laço ----------
  let lacoId = 0;
  function laco(agora, id) {
    if (id !== lacoId) return;
    if (!rodando || !raiz.isConnected || palco.hidden) { rodando = false; return; }
    const dt = anterior ? (agora - anterior) / 1000 : 0;
    anterior = agora;
    if (!pausado) {
      relogio += Math.min(dt, 0.1);
      for (let k = esperas.length - 1; k >= 0; k--) {
        const e = esperas[k];
        if (relogio >= e.ate || (e.cond && e.cond())) { esperas.splice(k, 1); e.r(true); }
      }
    }
    if (puxao && dicaEl.hidden === false) dicaEl.hidden = true;
    if (!dicaEl.hidden) mostrarDica();
    batalha.quadro(dt, pausado);
    if (demo) demo.quadros.push(dt);
    requestAnimationFrame((t) => laco(t, id));
  }

  function medir() {
    const r = palco.getBoundingClientRect();
    W = r.width || window.innerWidth; H = r.height || window.innerHeight;
    batalha?.redimensionar(W, H, window.devicePixelRatio || 1);
  }
  const observador = new ResizeObserver(() => { if (!palco.hidden) medir(); });
  observador.observe(palco);

  // ---------- Mira (estilingue) ----------
  // a linha pontilhada e, no fácil e no médio, o alvo onde a bola vai bater (no castelo do robô ou no chão)
  let obstaculosMira = null;
  function mostrarMira(angulo, v) {
    obstaculosMira ??= batalha.obstaculos('robo');
    const m = cs.miraCompleta(partida.nivel, angulo, v, partida.vento.ax, 'voce', terreno, obstaculosMira);
    batalha.mirar('voce', angulo, m.pontos, m.impacto);
  }
  const raioPuxao = () => Math.max(110, Math.min(230, Math.min(W, H) * 0.42));
  function atualizarMira(x, y) {
    const dx = x - puxao.x; const dy = y - puxao.y;
    const l = cs.lancamentoDoPuxao(dx, dy, raioPuxao());
    puxao.lance = l;
    const c = batalha.canhao('voce');
    const svg = miraEl.querySelector('svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const lim = Math.min(1, raioPuxao() / Math.max(1, Math.hypot(dx, dy)));
    const px = c.x + dx * lim; const py = c.y + dy * lim;
    const linha = svg.querySelector('.elastico');
    linha.setAttribute('x1', c.x); linha.setAttribute('y1', c.y); linha.setAttribute('x2', px); linha.setAttribute('y2', py);
    svg.querySelector('.ponta').setAttribute('cx', px); svg.querySelector('.ponta').setAttribute('cy', py);
    svg.querySelector('.base').setAttribute('cx', c.x); svg.querySelector('.base').setAttribute('cy', c.y);
    const f = miraEl.querySelector('.forca');
    if (l) {
      f.textContent = `${Math.round(l.forca * 100)}% · ${Math.round(l.angulo)}°`;
      f.style.left = `${px}px`; f.style.top = `${py + 22}px`;
      mostrarMira(l.angulo, l.v);
      miraEl.classList.toggle('forte', l.forca > 0.85);
    } else {
      f.textContent = 'Puxe mais';
      f.style.left = `${px}px`; f.style.top = `${py + 22}px`;
      batalha.mirar('voce', batalha && ultimoLance ? ultimoLance.angulo : 40, null);
    }
  }

  function soltar(l) {
    if (!pedidoTiro || !l) return;
    const g = cs.gastarMunicao(partida, dados(), 'voce', escolhida);
    let tipo = escolhida;
    if (g.erro) tipo = 'normal';
    else { partida = g.partida; if (g.de === 'estoque') { prefs.castelos = g.dados; guardar(); } }
    const r = pedidoTiro; pedidoTiro = null;
    jaAtirou = true;
    dicaEl.hidden = true;
    ultimoLance = l;
    escolhida = 'normal';
    desenharMunicoes();
    r({ tipo, angulo: l.angulo, v: l.v });
  }

  palco.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || !pedidoTiro || pausado || !camada.hidden) return;
    puxao = { x: e.clientX, y: e.clientY, id: e.pointerId, lance: null };
    try { palco.setPointerCapture(e.pointerId); } catch { /* nada */ }
    miraEl.classList.add('ativa');
    atualizarMira(e.clientX, e.clientY);
  });
  palco.addEventListener('pointermove', (e) => { if (puxao && e.pointerId === puxao.id) atualizarMira(e.clientX, e.clientY); });
  const fimPuxao = (e, cancelar) => {
    if (!puxao || e.pointerId !== puxao.id) return;
    const l = puxao.lance; puxao = null;
    miraEl.classList.remove('ativa');
    if (cancelar || !l) { batalha?.mirar('voce', ultimoLance?.angulo ?? 40, null); if (!jaAtirou) mostrarDica(); return; }
    soltar(l);
  };
  palco.addEventListener('pointerup', (e) => fimPuxao(e, false));
  palco.addEventListener('pointercancel', (e) => fimPuxao(e, true));
  palco.addEventListener('touchmove', (e) => { if (!e.target.closest('.cast-cartao')) e.preventDefault(); }, { passive: false });

  // teclado: setas miram, espaço atira
  let tecla = { angulo: 45, forca: 0.6 };
  const teclas = (e) => {
    if (!raiz.isConnected) { document.removeEventListener('keydown', teclas); return; }
    if (palco.hidden) return;
    if (e.key === 'Escape' || e.key === 'p') { e.preventDefault(); pausar(!pausado); return; }
    if (!pedidoTiro || pausado) return;
    const mapa = { ArrowUp: ['angulo', 2], ArrowDown: ['angulo', -2], ArrowRight: ['forca', 0.03], ArrowLeft: ['forca', -0.03] };
    if (mapa[e.key]) {
      e.preventDefault();
      const [k, d] = mapa[e.key];
      tecla[k] = k === 'angulo' ? Math.max(cs.ANG_MIN, Math.min(cs.ANG_MAX, tecla[k] + d)) : Math.max(0, Math.min(1, tecla[k] + d));
      const v = cs.VMIN + (cs.VMAX - cs.VMIN) * tecla.forca;
      mostrarMira(tecla.angulo, v);
      avisar(`${Math.round(tecla.forca * 100)}% · ${tecla.angulo}°`);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      soltar({ angulo: tecla.angulo, forca: tecla.forca, v: cs.VMIN + (cs.VMAX - cs.VMIN) * tecla.forca });
    }
  };
  document.addEventListener('keydown', teclas);

  // ---------- Pausa e saída ----------
  function pausar(sim) {
    if (!rodando || palco.hidden || (partida?.fim && sim)) return;
    pausado = sim;
    pausaEl.textContent = sim ? '▶' : 'Ⅱ';
    pausaEl.setAttribute('aria-label', sim ? 'Continuar' : 'Pausar');
    if (sim) {
      puxao = null; miraEl.classList.remove('ativa');
      cartao('<strong>Pausado</strong><p>A batalha espera por você.</p>', [['Continuar', () => pausar(false)], ['Sair da partida', () => telaInicial()]]);
    } else { camada.hidden = true; anterior = 0; }
  }
  pausaEl.onclick = () => { ctl.som('clique'); pausar(!pausado); };
  sairEl.onclick = () => { ctl.som('clique'); telaInicial(); };
  const aoEsconder = () => { if (document.hidden && rodando && !partida?.fim) pausar(true); };
  document.addEventListener('visibilitychange', aoEsconder);

  // Ao sair do jogo, libera o 3D e devolve a rolagem ao app.
  const vigia = setInterval(() => {
    if (raiz.isConnected) return;
    clearInterval(vigia);
    geracao++;
    sairDaBatalha();
    observador.disconnect();
    document.removeEventListener('visibilitychange', aoEsconder);
    document.removeEventListener('keydown', teclas);
    batalha?.destruir();
    batalha = null;
  }, 1500);

  // Só para capturas de tela e testes: com ?demo no endereço, dá para ver o estado e pedir uma mira certeira.
  const demo = new URLSearchParams(location.search).has('demo') ? { quadros: [] } : null;
  if (demo) {
    window.castelosDemo = {
      estado: () => ({ partida, info: batalha?.info(), coroas: batalha?.coroas(), minhaVez: !!pedidoTiro, pausado, cenario: cenarioAtual, terreno, moedas: prefs.carteira?.moedas, dados: dados() }),
      quadros: () => demo.quadros.splice(0),
      // o puxão (em pixels) que acerta a coroa do robô com este ângulo, sem erro
      puxaoCerteiro(angulo = 55, mira = 'coroa') {
        const c = batalha.coroas().robo;
        const b = terreno.base.robo;
        const alvos = { coroa: { x: c.x, y: c.y }, encosta: { x: cs.BORDA - 0.9, y: cs.alturaDoChao(terreno, cs.BORDA - 0.9) }, frente: { x: cs.xDe('robo', 3.7), y: b + 1.2 }, fundo: { x: cs.xDe('robo', -5.0), y: b + 3.0 }, topo: { x: c.x, y: c.y - 1.3 } };
        const alvo = alvos[mira] ?? { x: c.x, y: c.y - 2.8 };
        const v = cs.velocidadePara('voce', angulo, alvo, partida.vento.ax, terreno);
        if (!v) return null;
        const len = ((v - cs.VMIN) / (cs.VMAX - cs.VMIN)) * raioPuxao();
        const a = (angulo * Math.PI) / 180;
        return { dx: -Math.cos(a) * len, dy: Math.sin(a) * len };
      },
      canhao: () => batalha.canhao('voce'),
      foco: (lado, segundos, dist) => batalha.focoEm(lado, segundos, dist),
      posicoes: () => batalha.posicoes(),
      jogar,
      pausar,
    };
  }

  telaInicial();
  return { reiniciar: () => telaInicial() };
}
