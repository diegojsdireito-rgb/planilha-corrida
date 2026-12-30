import * as voz from '../voz.js';
import * as doce from '../docinhos.js';
import { el } from '../comum.js';
import { prefs, guardar } from '../dados.js';
import { retrato } from '../personagem.js';
import { CENARIOS, placa, nuvem, estrelinha } from './docinhos-mapa-arte.js';

// Cada tipo tem forma e cor próprias: dá para distinguir mesmo sem enxergar bem as cores.
const DESENHO = [
  // 0 coração de morango
  '<path d="M50 84 C20 62 12 44 22 30 C32 17 46 22 50 33 C54 22 68 17 78 30 C88 44 80 62 50 84Z" fill="#ef4b5f"/><path d="M30 34 q6 -8 14 -2" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>',
  // 1 pirulito de laranja
  '<circle cx="50" cy="50" r="34" fill="#ff9a1f"/><path d="M50 50 m0 -6 a6 6 0 1 1 -6 6 a12 12 0 1 1 12 12 a18 18 0 1 1 -18 -18 a24 24 0 1 1 24 24" fill="none" stroke="#ffd08a" stroke-width="5" stroke-linecap="round"/>',
  // 2 estrela de limão
  '<path d="M50 12 L61 38 L89 40 L67 58 L74 86 L50 71 L26 86 L33 58 L11 40 L39 38Z" fill="#ffd21f" stroke="#e0a800" stroke-width="3" stroke-linejoin="round"/><circle cx="42" cy="40" r="5" fill="#fff" opacity=".7"/>',
  // 3 bala de menta embrulhada
  '<path d="M8 36 L24 44 L24 56 L8 64Z M92 36 L76 44 L76 56 L92 64Z" fill="#7fdc9a"/><rect x="22" y="28" width="56" height="44" rx="20" fill="#2fb66a"/><path d="M34 30 v40 M50 30 v40 M66 30 v40" stroke="#bff2cf" stroke-width="5" opacity=".8"/>',
  // 4 gota de mirtilo
  '<path d="M50 12 C66 36 80 50 80 64 A30 30 0 0 1 20 64 C20 50 34 36 50 12Z" fill="#3e8bff"/><ellipse cx="40" cy="58" rx="7" ry="10" fill="#fff" opacity=".55"/>',
  // 5 diamante de uva
  '<path d="M50 12 L84 42 L50 88 L16 42Z" fill="#9b5cf6"/><path d="M16 42 H84 M50 12 L36 42 L50 88 L64 42Z" fill="none" stroke="#d7c2ff" stroke-width="3" stroke-linejoin="round"/>',
];
const ARCOIRIS = '<circle cx="50" cy="50" r="36" fill="#5b3a29"/>' + Array.from({ length: 14 }, (_, k) => {
  const a = k * 2.4;
  const r = 10 + (k % 4) * 6;
  const cores = ['#ef4b5f', '#ff9a1f', '#ffd21f', '#2fb66a', '#3e8bff', '#9b5cf6'];
  return `<rect x="${(50 + Math.cos(a) * r - 5).toFixed(1)}" y="${(50 + Math.sin(a) * r - 2).toFixed(1)}" width="10" height="4" rx="2" fill="${cores[k % 6]}" transform="rotate(${(k * 47) % 180} ${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)})"/>`;
}).join('');
const NOME_TIPO = ['coração vermelho', 'pirulito laranja', 'estrela amarela', 'bala verde', 'gota azul', 'diamante roxo'];
const NOME_ESPECIAL = { linha: 'listrado na horizontal', coluna: 'listrado na vertical', bomba: 'bomba', arcoiris: 'arco-íris' };

const PEDRA_SVG = (forca) => `<path d="M18 62 L14 40 L30 20 L58 14 L80 26 L88 50 L78 78 L50 88 L26 82Z" fill="${forca > 1 ? '#6f7480' : '#9aa0aa'}" stroke="#4d525c" stroke-width="4" stroke-linejoin="round"/>
  <path d="M30 26 L44 22 M66 22 L76 32 M22 54 L28 46" stroke="#c9ced6" stroke-width="5" stroke-linecap="round" opacity=".8"/>
  ${forca > 1 ? '<path d="M26 70 L40 66 M60 76 L72 70" stroke="#4d525c" stroke-width="4" stroke-linecap="round"/>' : '<path d="M50 14 L46 34 L56 46 L48 62 L54 88 M46 34 L32 40 M56 46 L72 50" fill="none" stroke="#3b3f47" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>'}`;
// gelo por cima do doce: bloco azul-claro transparente; com duas camadas, mais grosso e com borda dupla
const GELO_SVG = (camadas) => `<rect x="6" y="6" width="88" height="88" rx="16" fill="#bfe9ff" fill-opacity="${camadas > 1 ? 0.62 : 0.45}" stroke="#ffffff" stroke-width="${camadas > 1 ? 7 : 4}"/>
  ${camadas > 1 ? '<rect x="15" y="15" width="70" height="70" rx="10" fill="none" stroke="#e8f8ff" stroke-width="3"/>' : ''}
  <path d="M18 34 L34 18 M18 50 L50 18" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>`;

// corrente de alcaçuz: duas cordinhas torcidas vermelhas cruzando o doce, com um cadeado de bala no meio
const CORRENTE_SVG = `<g stroke-linecap="round">
  <path d="M8 22 L92 78 M8 78 L92 22" stroke="#7a0f26" stroke-width="15"/>
  <path d="M8 22 L92 78 M8 78 L92 22" stroke="#e0284d" stroke-width="10"/>
  <path d="M8 22 L92 78 M8 78 L92 22" stroke="#ff9db0" stroke-width="3.5" stroke-dasharray="5 7"/></g>
  <rect x="36" y="44" width="28" height="24" rx="6" fill="#ffd34d" stroke="#b57a00" stroke-width="3"/>
  <path d="M42 45 v-6 a8 8 0 0 1 16 0 v6" fill="none" stroke="#b57a00" stroke-width="4"/><circle cx="50" cy="55" r="3.5" fill="#7a4a00"/>`;
// chocolate: tablete com gomos e uma gota escorrendo
const CHOCOLATE_SVG = `<rect x="8" y="8" width="84" height="84" rx="14" fill="#5a2e17"/>
  <rect x="8" y="8" width="84" height="80" rx="14" fill="#7a4124"/>
  ${[[14, 14], [52, 14], [14, 50], [52, 50]].map(([x, y]) => `<rect x="${x}" y="${y}" width="34" height="32" rx="7" fill="#8e4f2c"/><path d="M${x + 5} ${y + 6} h22" stroke="#b97a52" stroke-width="4" stroke-linecap="round" opacity=".8"/>`).join('')}
  <path d="M66 88 q2 8 6 8 q4 0 4 -8 Z" fill="#5a2e17"/>`;
// caixa de presente: a cor muda conforme as camadas que faltam
const COR_CAIXA = { 3: ['#8a4fd6', '#b98cff'], 2: ['#e0457b', '#ff8fb5'], 1: ['#2fb6a6', '#8be8dc'] };
const CAIXA_SVG = (camadas) => {
  const [c1, c2] = COR_CAIXA[Math.min(3, camadas)] ?? COR_CAIXA[1];
  return `<rect x="12" y="34" width="76" height="58" rx="8" fill="${c1}"/><rect x="8" y="26" width="84" height="20" rx="6" fill="${c2}"/>
  <rect x="44" y="26" width="12" height="66" fill="#ffd34d"/><path d="M50 26 C36 6 20 14 30 26 Z M50 26 C64 6 80 14 70 26 Z" fill="#ffd34d" stroke="#e0a000" stroke-width="2"/>
  <circle cx="50" cy="26" r="6" fill="#ffc61a" stroke="#e0a000" stroke-width="2"/>
  ${Array.from({ length: camadas }, (_, k) => `<circle cx="${24 + k * 9}" cy="80" r="3.4" fill="#fff" opacity=".9"/>`).join('')}
  <path d="M18 52 q4 -6 10 -6" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".5"/>`;
};
// cereja: duas cerejinhas com cabinho e folha
const CEREJA_SVG = `<path d="M34 62 Q42 30 58 14 M66 64 Q62 36 58 14" stroke="#4d8a2a" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M58 14 q16 -6 26 4 q-14 8 -26 -4 Z" fill="#4fc46a"/>
  <circle cx="32" cy="68" r="20" fill="#d6143c"/><circle cx="68" cy="70" r="20" fill="#e8264e"/>
  <circle cx="25" cy="61" r="6" fill="#fff" opacity=".7"/><circle cx="61" cy="63" r="6" fill="#fff" opacity=".7"/>`;

const corpo = (svg) => svg.replace(/^<svg[^>]*>|<\/svg>$/g, '');
function rotulo(d) {
  if (d.pedra) return `pedra${d.pedra > 1 ? ' dura' : ''}`;
  if (d.chocolate) return 'chocolate';
  if (d.caixa) return `caixa de presente, ${d.caixa} ${d.caixa === 1 ? 'batida' : 'batidas'}`;
  if (d.cereja) return 'cereja';
  return `${d.especial ? NOME_ESPECIAL[d.especial] : ''} ${d.especial === 'arcoiris' ? '' : NOME_TIPO[d.tipo]}${d.gelo ? ' congelado' : ''}${d.corrente ? ' acorrentado' : ''}`.trim();
}

function svgDoce(d) {
  if (d.pedra) return `<svg viewBox="0 0 100 100">${PEDRA_SVG(d.pedra)}</svg>`;
  if (d.chocolate) return `<svg viewBox="0 0 100 100">${CHOCOLATE_SVG}</svg>`;
  if (d.caixa) return `<svg viewBox="0 0 100 100">${CAIXA_SVG(d.caixa)}</svg>`;
  if (d.cereja) return `<svg viewBox="0 0 100 100">${CEREJA_SVG}</svg>`;
  if (d.gelo) return `<svg viewBox="0 0 100 100">${corpo(svgDoce({ ...d, gelo: 0 }))}${GELO_SVG(d.gelo)}</svg>`;
  if (d.corrente) return `<svg viewBox="0 0 100 100">${corpo(svgDoce({ ...d, corrente: 0 }))}${CORRENTE_SVG}</svg>`;
  if (d.especial === 'arcoiris') return `<svg viewBox="0 0 100 100">${ARCOIRIS}</svg>`;
  let extra = '';
  if (d.especial === 'linha') extra = '<path d="M14 44 H86 M14 56 H86" stroke="#fff" stroke-width="6" opacity=".9" stroke-linecap="round"/>';
  if (d.especial === 'coluna') extra = '<path d="M44 14 V86 M56 14 V86" stroke="#fff" stroke-width="6" opacity=".9" stroke-linecap="round"/>';
  if (d.especial === 'bomba') extra = '<circle cx="50" cy="50" r="44" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="10 7"/>';
  return `<svg viewBox="0 0 100 100">${DESENHO[d.tipo]}${extra}</svg>`;
}

// Bônus guardados (por jogador). Quem nunca jogou com bônus ganha alguns de cada para começar.
// Quem já tinha o estoque antigo ganha 2 de cada bônus novo (veja doce.estoqueBonus).
function estoque() {
  const e = doce.estoqueBonus(prefs.bonusDocinhos);
  if (e !== prefs.bonusDocinhos) prefs.bonusDocinhos = e;
  return e;
}

// O que o placar mostra de cada obstáculo.
const META_OB = [
  { id: 'gelo', icone: '🧊', titulo: 'Gelo para quebrar', nome: 'congelados' },
  { id: 'pedra', icone: '🪨', titulo: 'Pedras para quebrar', nome: 'pedras' },
  { id: 'corrente', icone: '⛓️', titulo: 'Correntes para soltar', nome: 'correntes' },
  { id: 'chocolate', icone: '🍫', titulo: 'Chocolates para derreter', nome: 'chocolates' },
  { id: 'caixa', icone: '🎀', titulo: 'Camadas das caixas de presente', nome: 'caixas de presente' },
];
const ELOGIOS = ['Doce!', 'Uau!', 'Que delícia!', 'Incrível!', 'Demais!'];

export const nivelLiberado = () => doce.progresso(prefs.historico).liberada;

export function montar(area, ctl) {
  const topo = el('div', 'doce-topo');
  const mascote = el('div', 'mascote');
  const fala = el('div', 'balao');
  const placar = el('div', 'doce-placar');
  topo.append(mascote, placar);
  const tabuleiro = el('div', 'doce-grade');
  tabuleiro.setAttribute('role', 'grid');
  tabuleiro.setAttribute('aria-label', 'Tabuleiro de doces');
  const fases = el('div', 'doce-fases');
  const botoes = el('div', 'acoes-solo');
  const dicaEl = el('button', 'botao secundario', '🤖 Dica do robô');
  botoes.append(dicaEl);
  const barraBonus = el('div', 'doce-bonus');
  barraBonus.setAttribute('role', 'group'); barraBonus.setAttribute('aria-label', 'Bônus');
  const mapa = el('div', 'doce-mapa');
  area.append(mapa, topo, fases, tabuleiro, barraBonus, botoes);
  const telaJogo = [topo, fases, tabuleiro, barraBonus, botoes];
  let noMapa = false;
  mascote.append(fala);

  let f; let grade; let pontos; let movimentos; let coletadas = 0; let ocupado = false; let acabou = false;
  let selecionada = null; let ocioso = null;
  let bonusAtivo = null; let trocaA = null; // bônus escolhido, esperando o toque na mesa
  let paleta = null; // pincel: a casa escolhida, esperando a cor

  function desenharBonus() {
    const est = estoque();
    barraBonus.innerHTML = '';
    for (const b of doce.BONUS) {
      const botao = el('button', `bonus${bonusAtivo === b.id ? ' ativo' : ''}${doce.BONUS_NOVOS.includes(b.id) ? ' novo' : ''}`, `<span class="ic">${b.icone}</span><span class="nome">${b.curto ?? b.nome}</span><b class="qtd">${est[b.id]}</b>`);
      botao.dataset.bonus = b.id;
      botao.disabled = !est[b.id] || acabou || (ocupado && bonusAtivo !== b.id);
      botao.title = b.texto; botao.setAttribute('aria-label', `${b.nome}: ${b.texto} Você tem ${est[b.id]}.`);
      botao.setAttribute('aria-pressed', String(bonusAtivo === b.id));
      botao.onclick = () => escolherBonus(b);
      barraBonus.append(botao);
    }
    tabuleiro.classList.toggle('mirando', Boolean(bonusAtivo));
  }

  function gastar(id) { estoque()[id]--; guardar(); }

  async function escolherBonus(b) {
    if (ocupado || acabou) return;
    pararDica();
    selecionada = null;
    fecharPaleta();
    if (bonusAtivo === b.id) { bonusAtivo = null; trocaA = null; ctl.som('clique'); falar('Bônus guardado.'); desenharBonus(); desenharGrade(false); return; }
    ctl.som('clique');
    if (b.id === 'mais5') {
      gastar(b.id); movimentos += 5; desenharPlacar(); desenharBonus(); salvar();
      falar('+5 movimentos!'); desenharMascote('uau'); ctl.som('premio');
      return;
    }
    if (b.id === 'mistura') {
      gastar(b.id); desenharBonus();
      tabuleiro.classList.add('mistura'); falar('Misturando!');
      grade = doce.embaralhar(grade);
      desenharGrade(false);
      if (!await ctl.esperar(450)) return;
      tabuleiro.classList.remove('mistura'); salvar(); agendarDica();
      return;
    }
    if (b.id === 'descongelar') {
      const r = doce.descongelar(grade, f.tipos);
      if (!r) { ctl.som('erro'); falar('Não tem gelo, corrente nem chocolate para derreter.'); return; }
      gastar(b.id); desenharBonus();
      ctl.som('derrete'); falar('Derretendo!');
      efeito('calor', null);
      const derreteu = r.etapas[0].derreteu;
      for (const i of derreteu) elementos.get(grade[i].id)?.classList.add('derrete');
      ocupado = true;
      if (!await ctl.esperar(420)) return;
      tabuleiro.querySelectorAll('.derrete').forEach((e) => e.classList.remove('derrete'));
      await animar(r);
      return;
    }
    if (b.id === 'presente') {
      const r = doce.presente(grade);
      if (!r) { ctl.som('erro'); return; }
      gastar(b.id); desenharBonus();
      ctl.som('presente'); falar('Surpresa!');
      ocupado = true;
      for (const i of r.casas) efeito('presente', i);
      if (!await ctl.esperar(380)) return;
      for (const i of r.casas) { elementos.get(grade[i].id)?.remove(); elementos.delete(grade[i].id); }
      grade = r.grade;
      desenharGrade(false);
      for (const i of r.casas) elementos.get(grade[i].id)?.classList.add('surge');
      ocupado = false; desenharBonus(); salvar(); agendarDica();
      return;
    }
    bonusAtivo = b.id; trocaA = null;
    falar(b.texto);
    desenharBonus();
  }

  // Efeitos por cima da mesa: explosão, raios do foguete, calor, pincel, presente.
  function efeito(tipo, i, extra = '') {
    const e = el('span', `doce-efeito ${tipo}`, extra);
    if (i !== null) { e.style.left = `${(i % doce.LADO) * 12.5 + 6.25}%`; e.style.top = `${Math.floor(i / doce.LADO) * 12.5 + 6.25}%`; }
    tabuleiro.append(e);
    setTimeout(() => e.remove(), 1100);
    return e;
  }

  // Pincel: depois do doce, uma paleta com as outras cores.
  function abrirPaleta(i) {
    fecharPaleta();
    paleta = i;
    const caixa = el('div', 'doce-paleta');
    caixa.setAttribute('role', 'group'); caixa.setAttribute('aria-label', 'Escolha a nova cor');
    caixa.append(el('span', 'titulo', '🎨 Nova cor:'));
    for (let t = 0; t < f.tipos; t++) {
      if (t === grade[i].tipo) continue;
      const b = el('button', 'cor', svgDoce({ tipo: t, especial: null }));
      b.setAttribute('aria-label', NOME_TIPO[t]);
      b.dataset.cor = t;
      b.onclick = (ev) => { ev.stopPropagation(); pintar(t); };
      caixa.append(b);
    }
    tabuleiro.append(caixa);
    elementos.get(grade[i].id)?.classList.add('sel');
  }
  function fecharPaleta() {
    paleta = null;
    tabuleiro.querySelectorAll('.doce-paleta').forEach((x) => x.remove());
  }
  async function pintar(cor) {
    const i = paleta;
    fecharPaleta();
    const r = doce.pincel(grade, i, cor, f.tipos);
    if (!r) { ctl.som('erro'); return; }
    gastar('pincel'); bonusAtivo = null; desenharBonus();
    ctl.som('pincel'); falar('Pintando!');
    efeito('pincelada', i, '🖌️');
    ocupado = true;
    const pintados = r.etapas[0].pintados;
    pintados.forEach((k, n) => { const e = elementos.get(grade[k].id); if (e) { e.style.setProperty('--atraso', `${n * 40}ms`); e.classList.add('pinta'); } });
    if (!await ctl.esperar(300 + pintados.length * 40)) return;
    await animar(r);
    tabuleiro.querySelectorAll('.pinta').forEach((e) => e.classList.remove('pinta'));
  }

  // O toque na mesa com um bônus escolhido.
  async function usarBonus(i) {
    const id = bonusAtivo;
    let r = null;
    if (id === 'troca') {
      if (trocaA === null) { trocaA = i; selecionada = i; ctl.som('clique'); desenharGrade(false); falar('Agora o vizinho.'); return; }
      if (trocaA === i) { trocaA = null; selecionada = null; desenharGrade(false); return; }
      if (!doce.vizinhas(trocaA, i)) { trocaA = i; selecionada = i; ctl.som('clique'); desenharGrade(false); return; }
      const a = trocaA; trocaA = null; selecionada = null;
      r = doce.trocaLivre(grade, a, i, f.tipos);
      if (!r) { ctl.som('erro'); falar('Doce congelado e pedra não saem do lugar.'); desenharGrade(false); return; }
      const ea = elementos.get(grade[a].id); const eb = elementos.get(grade[i].id);
      posicionar(ea, i); posicionar(eb, a);
    } else if (id === 'martelo') r = doce.martelo(grade, i, f.tipos);
    else if (id === 'vassoura') r = doce.vassoura(grade, i, f.tipos);
    else if (id === 'bomba') r = doce.explodir(grade, i, f.tipos);
    else if (id === 'foguete') r = doce.foguete(grade, i, f.tipos);
    else if (id === 'pincel') {
      if (!(grade[i].tipo >= 0)) { ctl.som('erro'); falar('Escolha um doce colorido.'); return; }
      ctl.som('clique'); abrirPaleta(i); falar('Agora escolha a nova cor!');
      return;
    } else if (id === 'listrado') {
      const g = doce.virarListrado(grade, i);
      if (!g) { ctl.som('erro'); falar('Escolha um doce comum.'); return; }
      gastar(id); bonusAtivo = null;
      ctl.som('listra');
      elementos.get(grade[i].id)?.classList.add('vira');
      ocupado = true;
      if (!await ctl.esperar(260)) return;
      elementos.get(grade[i].id)?.remove(); elementos.delete(grade[i].id);
      grade = g;
      desenharGrade(false);
      elementos.get(grade[i].id)?.classList.add('surge');
      ocupado = false; desenharBonus(); salvar(); agendarDica();
      falar('Doce listrado!');
      return;
    } else if (id === 'arcoiris') {
      if (!doce.virarArcoiris(grade, i)) { ctl.som('erro'); falar('Escolha um doce solto, sem gelo nem corrente.'); return; }
      gastar(id); bonusAtivo = null;
      elementos.get(grade[i].id)?.classList.add('estoura');
      ctl.som('estrela');
      ocupado = true;
      if (!await ctl.esperar(200)) return;
      elementos.get(grade[i].id)?.remove(); elementos.delete(grade[i].id);
      grade = doce.virarArcoiris(grade, i);
      ocupado = false;
      desenharGrade(false); desenharBonus(); salvar();
      falar('Troque o arco-íris com uma cor!');
      agendarDica();
      return;
    }
    if (!r) { ctl.som('erro'); if (grade[i]?.cereja) falar('A cereja não quebra: leve até o chão!'); return; }
    gastar(id); bonusAtivo = null;
    desenharBonus();
    if (id === 'bomba') { ctl.som('explosao'); efeito('explosao', i); tabuleiro.classList.add('treme'); setTimeout(() => tabuleiro.classList.remove('treme'), 400); }
    else if (id === 'foguete') { ctl.som('foguete'); efeito('raio-h', i); efeito('raio-v', i); efeito('foguetinho esq', i, '🚀'); efeito('foguetinho dir', i, '🚀'); }
    else ctl.som(id === 'martelo' || id === 'vassoura' ? 'captura' : 'clique');
    if (id === 'bomba' || id === 'foguete') await ctl.esperar(160);
    await animar(r);
    desenharBonus();
  }
  const elementos = new Map();

  const desenharMascote = (humor = 'feliz') => {
    mascote.innerHTML = retrato({ ...prefs.personagem, estilo: prefs.carteira?.estilo, sorriso: humor });
    mascote.append(fala);
  };
  const falar = (texto) => {
    fala.textContent = texto;
    fala.classList.remove('mostra');
    void fala.offsetWidth;
    fala.classList.add('mostra'); voz.contar([['mascote', texto]]);
  };

  function desenharPlacar() {
    const pct = Math.min(1, pontos / (f.meta * 2));
    const marcas = [1, 1.5, 2].map((m) => `<i style="left:${(m / 2) * 100}%" class="${pontos >= f.meta * m ? 'ok' : ''}">★</i>`).join('');
    const ob = doce.obstaculos(grade);
    const metaOb = META_OB.filter((m) => f[m.id] || ob[m.id]).map((m) => `<span class="meta-ob ${ob[m.id] ? '' : 'ok'}" title="${m.titulo}">${m.icone} ${ob[m.id] || '✓'}</span>`).join('')
      + (f.cerejas ? `<span class="meta-ob cereja ${coletadas >= f.cerejas ? 'ok' : ''}" title="Cerejas levadas até o chão">🍒 ${Math.min(coletadas, f.cerejas)}/${f.cerejas}</span>` : '');
    placar.innerHTML = `
      <div class="linha-placar"><span>Pontos</span><span>Movimentos <b class="${movimentos <= 3 ? 'poucos' : ''}">${movimentos}</b></span></div>
      <div class="pontos-doce">${pontos.toLocaleString('pt-BR')}<small> / meta ${f.meta.toLocaleString('pt-BR')}</small></div>
      <div class="barra-meta"><span style="width:${pct * 100}%"></span>${marcas}</div>
      ${metaOb ? `<div class="metas-ob">${metaOb}</div>` : ''}`;
  }

  function desenharFases() {
    fases.innerHTML = '';
    const voltar = el('button', 'botao secundario botao-mapa', '🗺️ Mapa');
    voltar.disabled = ocupado;
    voltar.onclick = () => { ctl.som('clique'); salvarSeJogando(); mostrarMapa(); };
    const est = doce.progresso(prefs.historico).melhor[f.nivel]?.estrelas ?? 0;
    fases.append(voltar, el('span', '', `${doce.regiaoDa(f.nivel).icone} Fase ${f.nivel} de ${doce.TOTAL_FASES} · ${'★'.repeat(est)}${'☆'.repeat(3 - est)}`));
  }
  const salvarSeJogando = () => { if (!acabou && f && grade) salvar(); };

  // ---------- Mapa das fases ----------
  // Um caminho que sobe: fase 1 embaixo, as próximas para cima. Fases passadas mostram as estrelas
  // (tocando dá para jogar de novo e melhorar); a fase da vez fica com a personagem; as outras, trancadas.
  const ESPACO = 92; const BORDA = 70;
  const posicao = (n) => ({ x: 50 + Math.sin(n * 0.95) * 30, y: (doce.TOTAL_FASES - n) * ESPACO + BORDA });
  function mostrarMapa(foco = null) {
    noMapa = true;
    pararDica();
    for (const e of telaJogo) e.hidden = true;
    mapa.hidden = false;
    const p = doce.progresso(prefs.historico);
    const salvo = ctl.salvo();
    const atual = foco ?? (salvo?.grade ? salvo.nivel : p.liberada);
    const altura = (doce.TOTAL_FASES - 1) * ESPACO + BORDA * 2;
    const pontos = Array.from({ length: doce.TOTAL_FASES }, (_, k) => posicao(k + 1));
    const regioes = doce.REGIOES.map((r, k) => {
      const porRegiao = doce.TOTAL_FASES / doce.REGIOES.length;
      const topo = (doce.TOTAL_FASES - (k + 1) * porRegiao) * ESPACO + BORDA - ESPACO / 2;
      const alto = porRegiao * ESPACO;
      return `<div class="mapa-regiao lugar-${k}" style="top:${Math.max(0, topo)}px;height:${alto + (k === 0 ? BORDA : 0) + (k === doce.REGIOES.length - 1 ? BORDA : 0)}px;background-color:${r.cor[0]};--c1:${r.cor[1]};--c2:${r.cor[0]}"></div>`;
    }).join('');
    // docinhos espalhados pelos lados do caminho
    // cenário: dos lados do caminho, desenhos do lugar; nuvens passando e estrelinhas piscando
    let semente = 9;
    const sorte = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
    const porRegiao = doce.TOTAL_FASES / doce.REGIOES.length;
    const enfeites = [];
    for (let n = 1; n <= doce.TOTAL_FASES; n++) {
      const cena = CENARIOS[Math.min(CENARIOS.length - 1, Math.floor((n - 1) / porRegiao))];
      const q = posicao(n + 0.5);
      const lado = q.x > 50 ? -1 : 1; // do lado oposto ao caminho
      const x = Math.min(86, Math.max(14, q.x + lado * (30 + sorte() * 12)));
      const tam = 56 + sorte() * 26;
      const peca = cena.pecas[Math.floor(sorte() * cena.pecas.length)]();
      // o espaço antes de cada lugar novo fica para a placa
      if (n % porRegiao !== 0) enfeites.push(`<span class="mapa-deco${sorte() < 0.35 ? ' balanca' : ''}" style="left:${x}%;top:${q.y - tam / 2}px;width:${tam}px;animation-delay:${(-sorte() * 3).toFixed(2)}s">${peca}</span>`);
      if (n % 2) enfeites.push(`<span class="mapa-enfeite" style="left:${Math.min(92, Math.max(8, q.x - lado * 34))}%;top:${posicao(n).y - 20}px">${svgDoce({ tipo: n % 6, especial: null })}</span>`);
      if (n % 3 === 0) enfeites.push(`<span class="mapa-brilho" style="left:${(8 + sorte() * 84).toFixed(1)}%;top:${(posicao(n).y + sorte() * 60 - 30).toFixed(0)}px;animation-delay:${(-sorte() * 2).toFixed(2)}s">${estrelinha()}</span>`);
      if (n % 5 === 2) enfeites.push(`<span class="mapa-nuvem" style="top:${posicao(n).y - 40}px;animation-duration:${(26 + sorte() * 20).toFixed(0)}s;animation-delay:${(-sorte() * 40).toFixed(1)}s">${nuvem()}</span>`);
    }
    // placa com o nome no começo de cada lugar
    doce.REGIOES.forEach((r, k) => {
      // entre a última fase do lugar anterior e a primeira deste, do lado oposto da trilha
      const n = k * porRegiao + 1; const q = posicao(n); const ant = posicao(Math.max(1, n - 1));
      const meioX = k ? (q.x + ant.x) / 2 : q.x; const meioY = k ? (q.y + ant.y) / 2 : q.y + 60;
      enfeites.push(`<span class="mapa-placa-lugar" style="left:${meioX > 50 ? 23 : 77}%;top:${meioY + 22}px">${placa(r.nome, r.icone, CENARIOS[k].placa)}</span>`);
    });
    const nos = pontos.map((q, k) => {
      const n = k + 1; const m = p.melhor[n];
      const estado = n > p.liberada ? 'trancada' : n === atual ? 'atual' : m?.estrelas ? 'feita' : 'aberta';
      const est = m?.estrelas ?? 0;
      const andamento = salvo?.grade && salvo.nivel === n;
      return `<button class="mapa-fase ${estado}${n % 15 === 0 ? ' chefe' : ''}" data-fase="${n}" style="left:${q.x}%;top:${q.y}px" aria-label="Fase ${n}${estado === 'trancada' ? ', trancada' : `, ${est} estrela${est === 1 ? '' : 's'}`}">
        ${estado === 'trancada' ? '🔒' : `<b>${n}</b>`}
        ${estado !== 'trancada' ? `<span class="mapa-estrelas">${[1, 2, 3].map((e) => `<i class="${e <= est ? 'ok' : ''}">★</i>`).join('')}</span>` : ''}
        ${andamento ? '<span class="mapa-andamento">▶</span>' : ''}
        ${n === atual ? `<span class="mapa-eu">${retrato({ ...prefs.personagem, estilo: prefs.carteira?.estilo, sorriso: 'feliz' })}</span>` : ''}
      </button>`;
    }).join('');
    mapa.innerHTML = `
      <div class="mapa-topo"><span>⭐ <b>${p.estrelas}</b> / ${p.maxEstrelas}</span><span>Fase <b>${p.liberada}</b> de ${doce.TOTAL_FASES}</span></div>
      <div class="mapa-rolagem"><div class="mapa-caminho" style="height:${altura}px">
        ${regioes}${enfeites.join('')}
        <svg class="mapa-trilha"></svg>
        ${nos}
      </div></div>
      <div class="mapa-detalhe" hidden></div>`;
    // a trilha é desenhada em pixels, depois de saber a largura: curvas suaves entre as fases,
    // e o trecho já percorrido fica colorido
    const svg = mapa.querySelector('.mapa-trilha');
    const largura = mapa.querySelector('.mapa-caminho').clientWidth || 360;
    const px = pontos.map((q) => [q.x / 100 * largura, q.y]);
    const curva = (lista) => lista.map(([x, y], k) => {
      if (!k) return `M${x.toFixed(1)} ${y}`;
      const [x0, y0] = lista[k - 1]; const my = (y0 + y) / 2;
      return `C${x0.toFixed(1)} ${my} ${x.toFixed(1)} ${my} ${x.toFixed(1)} ${y}`;
    }).join(' ');
    svg.setAttribute('viewBox', `0 0 ${largura} ${altura}`);
    svg.innerHTML = `<path d="${curva(px)}" class="fundo"/><path d="${curva(px.slice(0, p.liberada))}" class="feito"/><path d="${curva(px)}" class="pontilhado"/>`;
    const rolagem = mapa.querySelector('.mapa-rolagem');
    const alvo = posicao(atual).y;
    requestAnimationFrame(() => { rolagem.scrollTop = alvo - rolagem.clientHeight / 2; });
    mapa.querySelectorAll('[data-fase]').forEach((b) => { b.onclick = () => escolherFase(Number(b.dataset.fase), p, salvo); });
    ctl.status(p.liberada === 1 && !p.melhor[1] ? 'Toque na fase 1 para começar!' : 'Escolha uma fase. Nas que você já passou, dá para jogar de novo e ganhar mais estrelas.', 'voce');
  }

  function escolherFase(n, p, salvo) {
    const caixa = mapa.querySelector('.mapa-detalhe');
    if (n > p.liberada) { ctl.som('erro'); ctl.status(`Passe a fase ${p.liberada} para abrir esta.`, ''); return; }
    ctl.som('clique');
    const fz = doce.fase(n); const m = p.melhor[n]; const est = m?.estrelas ?? 0;
    const andamento = salvo?.grade && salvo.nivel === n;
    const obst = [...META_OB.filter((m) => fz[m.id]).map((m) => `${m.icone} ${fz[m.id]} ${m.nome}`), fz.cerejas ? `🍒 leve ${fz.cerejas} cerejas até o chão` : ''].filter(Boolean).join(' · ');
    caixa.innerHTML = `<div class="mapa-cartao">
      <button class="botao-icone fechar" aria-label="Fechar">✕</button>
      <small>${doce.regiaoDa(n).icone} ${doce.regiaoDa(n).nome}</small>
      <strong>Fase ${n}</strong>
      <span class="estrelas-fim">${'★'.repeat(est)}${'☆'.repeat(3 - est)}</span>
      <p>Meta: <b>${fz.meta.toLocaleString('pt-BR')}</b> pontos em ${fz.movimentos} movimentos${obst ? `<br>Quebre: ${obst}` : ''}</p>
      ${doce.novidade(n) ? `<p class="novidade-mini">✨ Novidade: ${doce.novidade(n).icone} ${doce.novidade(n).nome}</p>` : ''}
      ${m?.pontos ? `<p class="recorde">Seu recorde: <b>${m.pontos.toLocaleString('pt-BR')}</b> pontos${est < 3 ? ` · ★★★ com ${(fz.meta * 2).toLocaleString('pt-BR')}` : ''}</p>` : ''}
      ${andamento ? '<button class="botao" data-continuar>▶ Continuar de onde parou</button><button class="botao secundario" data-jogar>Começar de novo</button>' : `<button class="botao" data-jogar>${m?.estrelas ? 'Jogar de novo' : 'Jogar'}</button>`}
    </div>`;
    caixa.hidden = false;
    caixa.querySelector('.fechar').onclick = () => { ctl.som('clique'); caixa.hidden = true; };
    caixa.onclick = (e) => { if (e.target === caixa) caixa.hidden = true; };
    caixa.querySelector('[data-continuar]')?.addEventListener('click', () => { ctl.som('clique'); iniciar(salvo); });
    caixa.querySelector('[data-jogar]').onclick = () => { ctl.som('clique'); iniciar(null, n); };
  }

  function posicionar(e, i, linhaInicial = null) {
    const r = linhaInicial ?? Math.floor(i / doce.LADO);
    e.style.transform = `translate(${(i % doce.LADO) * 100}%, ${r * 100}%)`;
  }

  // Sincroniza os elementos com a grade: os existentes deslizam, os novos caem de cima.
  function desenharGrade(animarNovos = true) {
    const vivos = new Set();
    const novosPorColuna = {};
    grade.forEach((d, i) => {
      vivos.add(d.id);
      let e = elementos.get(d.id);
      if (!e) {
        e = el('button', 'doce');
        e.dataset.id = d.id;
        elementos.set(d.id, e);
        tabuleiro.append(e);
        if (animarNovos) {
          const c = i % doce.LADO;
          novosPorColuna[c] = (novosPorColuna[c] ?? 0) + 1;
          e.style.transition = 'none';
          posicionar(e, i, -novosPorColuna[c] - 0.2);
          void e.offsetWidth;
          e.style.transition = '';
        }
      }
      const chave = `${d.tipo}${d.especial}${d.gelo ?? 0}${d.pedra ?? 0}${d.corrente ?? 0}${d.caixa ?? 0}${d.chocolate ? 'c' : ''}${d.cereja ? 'z' : ''}`;
      if (e.dataset.desenho !== chave) {
        e.innerHTML = svgDoce(d);
        e.dataset.desenho = chave;
      }
      e.dataset.i = i;
      e.classList.toggle('sel', i === selecionada);
      e.setAttribute('aria-label', rotulo(d));
      posicionar(e, i);
    });
    for (const [id, e] of elementos) if (!vivos.has(id)) { e.remove(); elementos.delete(id); }
  }

  const salvar = () => ctl.salvar({ nivel: f.nivel, grade, pontos, movimentos, coletadas });

  async function tentar(a, b) {
    if (ocupado || acabou || !doce.vizinhas(a, b)) return;
    pararDica();
    selecionada = null;
    const r = doce.trocar(grade, a, b, f.tipos, Math.random, { cerejas: f.cerejas - coletadas });
    ocupado = true;
    const ea = elementos.get(grade[a].id); const eb = elementos.get(grade[b].id);
    posicionar(ea, b); posicionar(eb, a);
    ctl.som('clique');
    if (!await ctl.esperar(200)) return;
    if (!r) {
      posicionar(ea, a); posicionar(eb, b);
      ctl.som('erro');
      const p = doce.preso(grade[a]) ? grade[a] : doce.preso(grade[b]) ? grade[b] : null;
      if (p) falar(p.corrente ? 'Acorrentado não troca: faça uma trinca com ele!' : 'Esse não sai do lugar: estoure doces ao lado!');
      await ctl.esperar(220);
      ocupado = false;
      desenharGrade(false);
      agendarDica();
      return;
    }
    movimentos--;
    desenharPlacar();
    await animar(r);
  }

  // Mostra as etapas de uma jogada ou de um bônus: estoura, cai, cascatas e pontos.
  async function animar(r) {
    ocupado = true;
    let passo = 0;
    for (const etapa of r.etapas) {
      if (etapa.embaralhou) {
        falar('Sem jogadas: misturando!');
        tabuleiro.classList.add('mistura');
      }
      const especial = etapa.espalhou !== undefined ? 'espalha' : etapa.cereja !== undefined ? 'chega' : etapa.coletadas ? 'colhe' : 'estoura';
      for (const id of etapa.removidos) elementos.get(id)?.classList.add(especial);
      if (etapa.espalhou !== undefined) { ctl.som('chocolate'); falar('O chocolate cresceu!'); }
      else if (etapa.coletadas) { ctl.som('cereja'); falar(etapa.coletadas > 1 ? 'Cerejas no chão!' : 'Uma cereja no chão!'); }
      else if (etapa.cereja === undefined && etapa.removidos.length) ctl.som(passo === 0 ? (etapa.removidos.length > 4 ? 'captura' : 'estrela') : 'acerto');
      if (etapa.quebrados?.corrente) ctl.som('corrente');
      if (etapa.quebrados?.caixa) ctl.som('caixa');
      if (!await ctl.esperar(etapa.removidos.length ? 230 : 0)) return;
      for (const id of etapa.removidos) { elementos.get(id)?.remove(); elementos.delete(id); }
      grade = etapa.grade;
      pontos += etapa.pontos;
      coletadas += etapa.coletadas ?? 0;
      desenharGrade();
      if (etapa.espalhou !== undefined) elementos.get(grade[etapa.espalhou].id)?.classList.add('cresce');
      desenharPlacar();
      if (passo === 1) { falar(ELOGIOS[Math.floor(Math.random() * ELOGIOS.length)]); desenharMascote('uau'); }
      if (!await ctl.esperar(300)) return;
      tabuleiro.classList.remove('mistura');
      passo++;
    }
    if (etapaComEspecial(r)) falar('Doce especial!');
    desenharMascote();
    ocupado = false;
    desenharBonus();
    if (movimentos <= 0) return terminar();
    salvar();
    agendarDica();
  }

  const etapaComEspecial = (r) => r.etapas.some((e) => e.criados.length);

  function terminar() {
    acabou = true;
    pararDica();
    const faltamCerejas = Math.max(0, (f.cerejas ?? 0) - coletadas);
    const sobra = doce.obstaculos(grade).total + faltamCerejas;
    const venceu = doce.venceu(pontos, f, grade, coletadas);
    const est = venceu ? doce.estrelas(pontos, f.meta) : 0;
    desenharMascote(venceu ? 'uau' : 'feliz');
    const cartao = el('div', 'faixa-fim doce-fim', `<div>
      <strong>${venceu ? `Fase ${f.nivel} concluída!` : 'Quase lá!'}</strong>
      <span class="estrelas-fim">${'★'.repeat(est)}${'☆'.repeat(3 - est)}</span>
      <small>${pontos.toLocaleString('pt-BR')} pontos · meta ${f.meta.toLocaleString('pt-BR')}${sobra - faltamCerejas ? ` · faltou quebrar ${sobra - faltamCerejas}` : ''}${faltamCerejas ? ` · faltou levar ${faltamCerejas} 🍒` : ''}</small>
    </div>`);
    cartao.style.pointerEvents = 'auto';
    // prêmio: um bônus sorteado por estrela
    if (venceu) {
      const ganhos = doce.sortearPremio(est);
      for (const g of ganhos) estoque()[g.id]++;
      guardar();
      cartao.firstChild.append(el('small', 'premio-bonus', `Você ganhou: ${ganhos.map((g) => `${g.icone} ${g.nome}`).join(' · ')}`));
      desenharBonus();
    }
    const proxima = Math.min(doce.TOTAL_FASES, f.nivel + 1);
    const b = el('button', 'botao', venceu ? (f.nivel < doce.TOTAL_FASES ? 'Próxima fase ›' : 'Jogar de novo') : 'Tentar de novo');
    b.onclick = () => { ctl.som('clique'); cartao.remove(); iniciar(null, venceu ? proxima : f.nivel); };
    const bm = el('button', 'botao secundario', '🗺️ Mapa');
    bm.onclick = () => { ctl.som('clique'); cartao.remove(); mostrarMapa(venceu ? proxima : f.nivel); };
    const linhaBotoes = el('div', 'fim-botoes'); linhaBotoes.append(bm, b);
    cartao.firstChild.append(linhaBotoes);
    if (venceu && f.nivel === doce.TOTAL_FASES) cartao.firstChild.insertBefore(el('small', 'premio-bonus', '🏆 Você terminou o caminho inteiro!'), linhaBotoes);
    ctl.fim(venceu ? 'vitoria' : 'derrota', venceu ? `Fase ${f.nivel} concluída com ${est} estrela${est > 1 ? 's' : ''}!` : pontos < f.meta ? `Faltaram ${(f.meta - pontos).toLocaleString('pt-BR')} pontos${sobra ? ` e ${sobra} ${sobra === 1 ? 'obstáculo' : 'obstáculos'}` : ''}. Tente de novo!` : `Faltou quebrar ${sobra} ${sobra === 1 ? 'obstáculo' : 'obstáculos'}. Tente de novo!`, null, { nivel: f.nivel, pontos, estrelas: est });
    tabuleiro.append(cartao);
    desenharFases();
    desenharBonus();
  }

  // Dica do robô: depois de um tempo parado, ou no botão.
  function pararDica() {
    clearTimeout(ocioso);
    tabuleiro.querySelectorAll('.dica').forEach((e) => e.classList.remove('dica'));
  }
  function mostrarDica() {
    pararDica();
    const j = doce.encontrarJogada(grade, true);
    if (!j) return;
    j.forEach((i) => elementos.get(grade[i].id)?.classList.add('dica'));
  }
  function agendarDica() {
    clearTimeout(ocioso);
    const ativa = ctl.ativa();
    ocioso = setTimeout(() => { if (ativa() && !ocupado && !acabou) mostrarDica(); }, 7000);
  }
  dicaEl.onclick = () => { if (!ocupado && !acabou) { ctl.som('clique'); mostrarDica(); falar('Que tal estes dois?'); } };

  // Arrastar um doce para o lado troca; tocar num e depois no vizinho também.
  let inicio = null;
  tabuleiro.addEventListener('pointerdown', (e) => {
    const alvo = e.target.closest('.doce');
    if (!alvo || ocupado || acabou) return;
    if (paleta !== null) { ctl.som('clique'); fecharPaleta(); desenharGrade(false); falar('Escolha outro doce para pintar.'); return; }
    if (bonusAtivo) { usarBonus(Number(alvo.dataset.i)); return; }
    inicio = { i: Number(alvo.dataset.i), x: e.clientX, y: e.clientY };
    tabuleiro.setPointerCapture?.(e.pointerId);
  });
  tabuleiro.addEventListener('pointermove', (e) => {
    if (!inicio) return;
    const dx = e.clientX - inicio.x; const dy = e.clientY - inicio.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
    const i = inicio.i;
    inicio = null;
    const c = i % doce.LADO;
    let j;
    if (Math.abs(dx) > Math.abs(dy)) j = dx > 0 ? (c < 7 ? i + 1 : -1) : (c > 0 ? i - 1 : -1);
    else j = dy > 0 ? i + doce.LADO : i - doce.LADO;
    if (j >= 0 && j < 64) tentar(i, j);
  });
  tabuleiro.addEventListener('pointerup', () => {
    if (!inicio) return;
    const i = inicio.i;
    inicio = null;
    if (selecionada !== null && selecionada !== i && doce.vizinhas(selecionada, i)) { const a = selecionada; selecionada = null; tentar(a, i); return; }
    selecionada = selecionada === i ? null : i;
    ctl.som('clique');
    desenharGrade(false);
  });

  function iniciar(salvo, nivel) {
    noMapa = false;
    mapa.hidden = true;
    for (const e of telaJogo) e.hidden = false;
    pararDica();
    acabou = false; ocupado = false; selecionada = null; bonusAtivo = null; trocaA = null;
    fecharPaleta();
    tabuleiro.querySelectorAll('.faixa-fim, .doce-novidade, .doce-efeito').forEach((x) => x.remove());
    for (const e of elementos.values()) e.remove();
    elementos.clear();
    if (salvo?.grade) {
      f = doce.fase(salvo.nivel);
      ({ grade, pontos, movimentos } = salvo);
      coletadas = salvo.coletadas ?? 0;
    } else {
      f = doce.fase(nivel ?? nivelLiberado());
      grade = doce.comObstaculos(doce.novaGrade(f.tipos), f);
      pontos = 0; coletadas = 0;
      movimentos = f.movimentos;
      ctl.apagar();
    }
    // a mesa ganha a cara do lugar (nos lugares novos)
    const lugar = doce.REGIOES.indexOf(doce.regiaoDa(f.nivel));
    tabuleiro.className = `doce-grade${lugar >= 4 ? ` mesa-lugar-${lugar}` : ''}`;
    desenharMascote();
    desenharPlacar();
    desenharFases();
    desenharGrade();
    desenharBonus();
    const tarefas = [f.gelo ? 'o gelo' : '', f.pedra ? 'as pedras' : '', f.corrente ? 'as correntes' : '', f.chocolate ? 'o chocolate' : '', f.caixa ? 'as caixas' : ''].filter(Boolean);
    const lista = tarefas.length > 1 ? `${tarefas.slice(0, -1).join(', ')} e ${tarefas.at(-1)}` : tarefas[0];
    const pedidos = [`faça ${f.meta.toLocaleString('pt-BR')} pontos`, lista ? `quebre ${lista}` : '', f.cerejas ? `leve ${f.cerejas} 🍒 até o chão` : ''].filter(Boolean);
    const frase = pedidos.length > 1 ? `${pedidos.slice(0, -1).join(', ')} e ${pedidos.at(-1)}` : pedidos[0];
    ctl.status(salvo ? 'Partida retomada' : `${frase[0].toUpperCase()}${frase.slice(1)} em ${f.movimentos} movimentos`, 'voce');
    falar(salvo ? 'Vamos continuar!' : f.nivel === 1 ? 'Arraste um doce para trocar!' : f.nivel === 3 ? 'Estoure doces perto do gelo para quebrar!' : f.nivel === 4 ? 'Estoure doces ao lado das pedras!' : f.chefe ? `Fase chefe ${f.nivel}!` : `Fase ${f.nivel}!`);
    if (!salvo && doce.novidade(f.nivel)) mostrarNovidade(doce.novidade(f.nivel));
    agendarDica();
  }

  // Faixa "Novidade!" na primeira fase em que um obstáculo aparece.
  function mostrarNovidade(nv) {
    setTimeout(() => voz.contar([['mascote', nv.texto]]), 500);
    const amostra = { gelo: { tipo: 4, especial: null, gelo: 1 }, pedra: { tipo: -2, pedra: 1 }, corrente: { tipo: 0, especial: null, corrente: 1 }, chocolate: { tipo: -3, chocolate: 1 }, cerejas: { tipo: -5, cereja: true }, caixa: { tipo: -4, caixa: 3 } }[nv.id];
    const caixa = el('div', 'doce-novidade', `<div class="cartao-novidade">
      <span class="fita">✨ Novidade!</span>
      <span class="amostra">${svgDoce(amostra)}</span>
      <strong>${nv.icone} ${nv.nome}</strong>
      <p>${nv.texto}</p>
      <button class="botao">Entendi!</button>
    </div>`);
    caixa.querySelector('button').onclick = () => { ctl.som('clique'); caixa.remove(); };
    tabuleiro.append(caixa);
    ctl.som('item');
  }

  // Abre no mapa; "Nova partida" joga de novo a fase aberta (ou a próxima, a partir do mapa).
  mostrarMapa();
  return { reiniciar: () => (noMapa ? iniciar(null, nivelLiberado()) : iniciar(null, f?.nivel)) };
}
