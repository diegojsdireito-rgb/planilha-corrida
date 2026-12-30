// Tela do Laboratório de Slime: escolher o tipo, fazer a massa na tigela (despejar, pingar o
// ativador e mexer até o ponto), decorar com corantes e enfeites e brincar (apertar, esticar até
// rasgar, juntar de novo e estourar bolhas). Modos Livre e Encomendas (mapa de 30 pedidos), estante
// de potinhos, loja e conquistas, com as moedas do app.
import * as voz from '../voz.js';
import * as Falas from '../falas.js';
import { el, MOEDA } from '../comum.js';
import { prefs, guardar } from '../dados.js';
import * as sl from '../slime.js';
import * as F from '../slime-fisica.js';
import * as arte from './slime-arte.js';
import { somSlime, vibrar } from './slime-som.js';

export const INFO = {
  id: 'slime',
  nome: 'Laboratório de Slime',
  descricao: 'Faça, decore e brinque com slime',
  solo: true,
  semNivel: true,
  rotuloNovo: 'Voltar ao começo do jogo',
  regras: [
    'Escolha o tipo de slime: fofinho, transparente, manteiga e crocante são de graça; glitter, metálico, que muda de cor, que brilha no escuro, geleia, argila e holográfico saem na 🛍️ Loja, com as moedas do app.',
    'Fazer: toque nos frascos para pôr os ingredientes da receita na tigela, pingue o ativador aos pouquinhos e mexa com a colher fazendo rodinhas. A barrinha mostra o ponto do slime: pouco ativador deixa grudento, demais deixa duro e quebradiço. Ficou duro? Uma colher de água amolece.',
    'Decorar: escolha até 3 corantes (2 ou 3 fazem um redemoinho marmorizado) e toque no slime para pôr glitter, confeitos, miçangas, estrelas, frutinhas e charms.',
    'Brincar: aperte e cutuque (a massa afunda e volta devagar), arraste para esticar e dobrar, estique muito para rasgar e junte os pedaços de novo. Dobrar faz bolhas: toque nelas para estourar! Cada tipo tem jeito e som próprios.',
    'Encomendas: 30 pedidos dos bichinhos da Lojinha de Slime. Estrelas: 1 pelo pedido certinho (tipo, cores e enfeites), 1 pelo ponto perfeito e 1 pelo desafio. Na primeira vez, cada estrela vale 10 moedas ' + MOEDA + '; jogando de novo, cada estrela nova vale 5. Guardar um slime na estante vale 3. Dá para ganhar até ' + sl.LIMITE_MOEDAS_DIA + ' moedas por dia aqui (as conquistas dão moedas extras).',
    'Guarde seus slimes em potinhos na 🫙 Estante, com nome. Na loja tem potinhos decorados.',
    'Na vida real, slime só com um adulto por perto, e nunca leve à boca! 🧪',
  ],
};

export const ICONE = arte.ICONE;

const dadosDe = () => sl.normalizarDados(prefs.slime);
export function resumo() {
  const d = dadosDe();
  const est = sl.totalEstrelas(d);
  const feitos = d.stats.feitos;
  return {
    cartao: feitos ? `<b>${feitos}</b> ${feitos === 1 ? 'slime' : 'slimes'} · ${est} ★` : 'Nenhum slime ainda',
    placar: `<span class="lado"><span class="avatar voce">🧪</span>Slimes <span class="num">${feitos}</span></span><span class="x">·</span><span class="lado">Estrelas <span class="num">${est}/${sl.TOTAL_FASES * 3}</span></span>`,
    painel: { valor: `${feitos}`, rotulo: feitos === 1 ? 'slime feito' : 'slimes feitos', sub: `${est} de ${sl.TOTAL_FASES * 3} estrelas nas encomendas` },
  };
}

const fmt = (n) => n.toLocaleString('pt-BR');
const estrelasHtml = (e, cls = '') => `<span class="slime-est ${cls}">${[1, 2, 3].map((k) => `<i class="${k <= e ? 'ok' : ''}">★</i>`).join('')}</span>`;
const pt = (ev, cv) => { const r = cv.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };

export function montar(area, ctl) {
  const raiz = el('div', 'slime');
  area.append(raiz);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const temaEscuro = matchMedia('(prefers-color-scheme: dark)');
  let pararCena = null;
  const demo = new URLSearchParams(location.search).has('demo') ? {} : null;
  if (demo) window.slimeDemo = demo;

  const dados = () => (prefs.slime = sl.normalizarDados(prefs.slime));
  const moedas = () => prefs.carteira?.moedas ?? 0;
  const salvoBom = () => {
    const s = ctl.salvo();
    if (!s || !sl.TIPOS.some((t) => t.id === s.tipo) || !['decorar', 'brincar'].includes(s.etapa)) return null;
    if (s.modo === 'encomenda' && !sl.fasePorNumero(s.fase)) return null;
    const v = sl.slimeValido({ ...s, t: 1 });
    return { modo: s.modo === 'encomenda' ? 'encomenda' : 'livre', fase: s.fase, tipo: s.tipo, etapa: s.etapa, slime: { ...v, ponto: Number(s.ponto) || 1 } };
  };

  // o botão do app ("Voltar ao começo do jogo") não faz nada no menu: some só nele
  const acoesApp = () => area.parentElement?.querySelector(':scope > .acoes');
  function limpar(noMenu = false) {
    pararCena?.();
    pararCena = null;
    raiz.replaceChildren();
    raiz.className = 'slime';
    const a = acoesApp(); if (a) a.hidden = noMenu;
  }

  function barra(titulo, voltar) {
    const b = el('div', 'slime-barra');
    const v = el('button', 'slime-voltar', '‹ Voltar');
    v.onclick = () => { ctl.som('clique'); voltar(); };
    b.append(v, el('h3', '', titulo), el('span', 'slime-moedas', `${MOEDA} <b>${fmt(moedas())}</b>`));
    return b;
  }

  function pergunta(conteudo, sim, nao = 'Agora não') {
    return new Promise((ok) => {
      const fundo = el('div', 'slime-pergunta');
      const caixa = el('div', 'slime-pergunta-caixa');
      if (typeof conteudo === 'string') caixa.append(el('p', '', conteudo)); else caixa.append(conteudo);
      const acoes = el('div', 'slime-acoes');
      const bn = el('button', 'botao secundario', nao);
      const bs = el('button', 'botao', sim);
      bn.onclick = () => { fundo.remove(); ok(false); };
      bs.onclick = () => { fundo.remove(); ok(true); };
      if (!sim) bs.hidden = true;
      acoes.append(bn, bs);
      caixa.append(acoes);
      fundo.append(caixa);
      raiz.append(fundo);
      (sim ? bs : bn).focus();
    });
  }

  const ITEM = {
    tipo: (id) => sl.tipoPorId(id),
    enfeite: (id) => sl.enfeitePorId(id),
    pote: (id) => sl.potePorId(id),
  };
  async function oferecerCompra(cat, id) {
    const item = ITEM[cat](id);
    if (moedas() < item.preco) {
      ctl.som('erro');
      await pergunta(`${item.nome} custa ${MOEDA} ${item.preco}. Você tem ${fmt(moedas())}: faltam ${item.preco - moedas()} moedas. Ganhe moedas nas encomendas e nos outros jogos!`, '', 'Entendi');
      return false;
    }
    if (!(await pergunta(`Comprar <b>${item.nome}</b> por ${MOEDA} ${item.preco}?`, 'Comprar'))) return false;
    const r = sl.comprar(prefs.carteira, dados(), cat, id);
    if (r.erro) { ctl.som('erro'); ctl.status(r.erro); return false; }
    prefs.carteira = r.carteira; prefs.slime = r.dados; guardar();
    ctl.som('moeda');
    ctl.status(`${item.nome} é seu! 🎉`);
    return true;
  }

  // confere conquistas novas, dá as moedas de presente e mostra um aviso
  function conferirConquistas(onde = raiz) {
    const r = sl.novasConquistas(dados());
    prefs.slime = r.dados;
    if (!r.novas.length) { guardar(); return []; }
    prefs.carteira = { ...prefs.carteira, moedas: moedas() + r.moedas };
    guardar();
    r.novas.forEach((c, k) => setTimeout(() => {
      const t = el('div', 'slime-toast', `<span class="ic">${c.icone}</span><span><small>Conquista!</small><b>${c.nome}</b></span><span class="m">+${c.moedas} ${MOEDA}</span>`);
      onde.append(t);
      somSlime('estrela');
      setTimeout(() => t.remove(), 3200);
    }, 300 + k * 3400));
    return r.novas;
  }

  // ---------- Começo ----------
  function menu() {
    limpar(true);
    ctl.status('');
    const d = dados();
    const est = sl.totalEstrelas(d);
    raiz.append(el('div', 'slime-heroi', heroiSvg()));
    raiz.append(el('div', 'slime-carteira', `<span>${MOEDA} <b>${fmt(moedas())}</b> moedas</span><span>⭐ <b>${est}</b> de ${sl.TOTAL_FASES * 3}</span><span>🫙 <b>${d.estante.length}</b> na estante</span>`));
    const s = salvoBom();
    if (s) {
      const b = el('button', 'slime-continuar', `<span class="mini"></span><span><strong>Continuar o slime</strong><small>${s.modo === 'encomenda' ? `Encomenda ${s.fase}` : 'Modo livre'} · ${sl.tipoPorId(s.tipo).nome}</small></span><span class="seta">▶</span>`);
      b.querySelector('.mini').append(arte.miniatura(s.slime, 48));
      b.onclick = () => { ctl.som('clique'); oficina({ modo: s.modo, fase: s.fase, tipo: s.tipo, etapa: s.etapa, slime: s.slime }); };
      raiz.append(b);
    }
    const grade = el('div', 'slime-menu');
    const itens = [
      ['livre', '🧪', 'Modo Livre', 'Faça o slime que quiser', () => escolherTipo()],
      ['encomendas', '📦', 'Encomendas', `Pedido ${sl.proximaFase(d)} · ${est} ★`, () => mapa()],
      ['estante', '🫙', 'Estante', d.estante.length ? `${d.estante.length} ${d.estante.length === 1 ? 'potinho' : 'potinhos'}` : 'Seus potinhos de slime', () => estante()],
      ['loja', '🛍️', 'Loja', 'Tipos, enfeites e potinhos', () => loja()],
      ['conquistas', '🏆', 'Conquistas', `${Object.keys(d.conquistas).length} de ${sl.CONQUISTAS.length}`, () => conquistas()],
    ];
    for (const [id, ic, nome, sub, acao] of itens) {
      const b = el('button', `slime-menu-item slime-menu-${id}`, `<span class="ic">${ic}</span><strong>${nome}</strong><small>${sub}</small>`);
      b.onclick = () => { ctl.som('clique'); acao(); };
      grade.append(b);
    }
    raiz.append(grade);
    raiz.append(el('p', 'slime-aviso', '🧪 Na vida real, slime só com um adulto por perto, e nunca leve à boca!'));
  }

  // ---------- Escolher o tipo ----------
  function escolherTipo() {
    limpar();
    ctl.status('Escolha o tipo de slime');
    raiz.append(barra('Que slime vamos fazer?', menu));
    const grade = el('div', 'slime-tipos');
    const d = dados();
    for (const t of sl.TIPOS) {
      const tem = sl.temTipo(d, t.id);
      const b = el('button', `slime-tipo${tem ? '' : ' trancado'}${d.ultimo === t.id ? ' ultimo' : ''}`, `<span class="img"></span><strong>${t.nome}</strong><small>${tem ? t.frase : `🔒 ${MOEDA} ${t.preco}`}</small>`);
      b.querySelector('.img').append(arte.miniatura({ tipo: t.id, cores: t.id === 'geleia' ? ['rosa'] : [], enfeites: {} }, 74));
      b.setAttribute('aria-label', tem ? `${t.nome}: ${t.frase}` : `${t.nome}, custa ${t.preco} moedas`);
      b.onclick = async () => {
        ctl.som('clique');
        if (!tem && !(await oferecerCompra('tipo', t.id))) return;
        oficina({ modo: 'livre', tipo: t.id, etapa: 'tigela' });
      };
      grade.append(b);
    }
    raiz.append(grade);
  }

  // ---------- Loja ----------
  function loja() {
    limpar();
    ctl.status('');
    raiz.append(barra('Loja', menu));
    const d = dados();
    const secao = (titulo, cat, itens, prev, sub) => {
      raiz.append(el('p', 'slime-rotulo', titulo));
      const lst = el('div', 'slime-loja');
      for (const it of itens.filter((x) => x.preco > 0)) {
        const tem = cat === 'tipo' ? sl.temTipo(d, it.id) : cat === 'enfeite' ? sl.temEnfeite(d, it.id) : sl.temPote(d, it.id);
        const linha = el('div', `slime-item${tem ? ' tem' : ''}`, `<span class="prev"></span><span class="txt"><b>${it.nome}</b><small>${sub(it)}</small></span>`);
        linha.querySelector('.prev').append(prev(it));
        const bt = el('button', tem ? 'botao secundario pequeno' : 'botao pequeno', tem ? '✓ Seu' : `${MOEDA} ${it.preco}`);
        bt.disabled = tem;
        bt.setAttribute('aria-label', tem ? `${it.nome}: já é seu` : `Comprar ${it.nome} por ${it.preco} moedas`);
        bt.onclick = async () => { if (await oferecerCompra(cat, it.id)) loja(); };
        linha.append(bt);
        lst.append(linha);
      }
      raiz.append(lst);
    };
    secao('Tipos de slime', 'tipo', sl.TIPOS, (t) => arte.miniatura({ tipo: t.id, cores: t.id === 'geleia' ? ['rosa'] : [], enfeites: {} }, 52), (t) => t.frase);
    secao('Enfeites', 'enfeite', sl.ENFEITES, (e) => arte.amostraEnfeite(e.id, 40), (e) => ({ glitter: 'Pitadas de brilho', fruta: 'Frutinha de biscuit', charm: 'Charm fofo' }[e.forma] ?? 'Enfeite'));
    secao('Potinhos', 'pote', sl.POTES, (p) => arte.potinho({ tipo: 'fofinho', cores: ['rosa'], enfeites: {} }, p.id, 40), () => 'Para a estante');
    raiz.append(el('p', 'slime-aviso', 'As moedas ' + MOEDA + ' são as mesmas dos outros jogos: ganhe nas encomendas, na Pescaria, na Corrida…'));
  }

  // ---------- Conquistas ----------
  function conquistas() {
    limpar();
    ctl.status('');
    raiz.append(barra('Conquistas', menu));
    const d = dados();
    const lst = el('div', 'slime-conquistas');
    for (const c of sl.CONQUISTAS) {
      const quando = d.conquistas[c.id];
      lst.append(el('div', `slime-conq${quando !== undefined ? ' ok' : ''}`, `<span class="ic">${quando !== undefined ? c.icone : '🔒'}</span><span class="txt"><b>${c.nome}</b><small>${c.texto}</small></span><span class="m">${quando !== undefined ? '✓' : `+${c.moedas} ${MOEDA}`}</span>`));
    }
    raiz.append(lst);
  }

  // ---------- Estante ----------
  function estante() {
    limpar();
    ctl.status('');
    raiz.append(barra('Estante', menu));
    const d = dados();
    if (!d.estante.length) {
      raiz.append(el('p', 'slime-vazio', 'A estante está vazia. Depois de brincar com um slime, toque em 🫙 Guardar no potinho.'));
      return;
    }
    const escuro = temaEscuro.matches;
    const prat = el('div', 'slime-estante');
    for (const item of [...d.estante].reverse()) {
      const b = el('button', 'slime-pote');
      b.append(arte.potinho(item, item.pote, 76, { escuro }), el('span', 'nome', item.nome));
      b.setAttribute('aria-label', `${item.nome}, slime ${sl.tipoPorId(item.tipo).nome.toLowerCase()}`);
      b.onclick = () => { ctl.som('clique'); detalheDaEstante(item); };
      prat.append(b);
    }
    raiz.append(prat);
  }

  function detalheDaEstante(item) {
    const fundo = el('div', 'slime-pergunta');
    const caixa = el('div', 'slime-pergunta-caixa slime-detalhe');
    const quando = item.t ? new Date(item.t).toLocaleDateString('pt-BR') : '';
    caixa.append(arte.potinho(item, item.pote, 150, { escuro: temaEscuro.matches }));
    caixa.append(el('p', '', `<b>${item.nome}</b><br><small>Slime ${sl.tipoPorId(item.tipo).nome.toLowerCase()} · ${sl.textoCores(item.cores)}${quando ? ` · ${quando}` : ''}</small>`));
    const enf = Object.entries(item.enfeites);
    if (enf.length) caixa.append(el('p', 'slime-pequeno', enf.map(([id, n]) => `${n}× ${sl.enfeitePorId(id).nome.toLowerCase()}`).join(', ')));
    const acoes = el('div', 'slime-acoes coluna');
    const bb = el('button', 'botao', '✋ Brincar com ele');
    const ba = el('button', 'botao secundario', '🗑️ Tirar da estante');
    const bf = el('button', 'botao secundario', 'Fechar');
    bb.onclick = () => { fundo.remove(); oficina({ modo: 'livre', tipo: item.tipo, etapa: 'brincar', slime: { ...item, ponto: 1 }, daEstante: true }); };
    ba.onclick = () => { prefs.slime = sl.apagarDaEstante(dados(), item.t); guardar(); fundo.remove(); ctl.som('clique'); estante(); };
    bf.onclick = () => fundo.remove();
    acoes.append(bb, ba, bf);
    caixa.append(acoes);
    fundo.append(caixa);
    raiz.append(fundo);
    bb.focus();
  }

  // ---------- Mapa das encomendas ----------
  function mapa(foco = null, abrirPedido = false) {
    limpar();
    ctl.status('');
    raiz.append(barra('Encomendas', menu));
    const d = dados();
    const est = sl.totalEstrelas(d);
    const prox = sl.proximaFase(d);
    raiz.append(el('div', 'slime-carteira', `<span>⭐ <b>${est}</b> de ${sl.TOTAL_FASES * 3}</span><span>Próximo pedido: <b>${prox}</b></span>`));
    const ESP = 86; const TOPO = 72;
    const pos = (n) => ({ x: 50 + Math.sin(n * 0.95) * 30, y: TOPO + (n - 1) * ESP + Math.floor((n - 1) / sl.POR_LUGAR) * 64 });
    const altura = pos(sl.TOTAL_FASES).y + 70;
    const caminho = el('div', 'slime-mapa');
    caminho.style.height = `${altura}px`;
    let html = '';
    sl.LUGARES.forEach((l, k) => {
      const y0 = pos(k * sl.POR_LUGAR + 1).y - 66;
      const y1 = k === sl.LUGARES.length - 1 ? altura : pos((k + 1) * sl.POR_LUGAR + 1).y - 66;
      html += `<div class="slime-regiao" style="top:${y0}px;height:${y1 - y0}px;--c1:${l.cor[0]};--c2:${l.cor[1]}"><span>${l.icone} ${l.nome}</span></div>`;
    });
    const pts = Array.from({ length: sl.TOTAL_FASES }, (_, k) => pos(k + 1));
    html += `<svg class="slime-trilha" viewBox="0 0 100 ${altura}" preserveAspectRatio="none"><path d="M${pts.map((p) => `${p.x} ${p.y}`).join(' L')}" /></svg>`;
    for (const f of sl.FASES) {
      const p = pos(f.n);
      const e = d.fases[f.n] ?? 0;
      const aberta = sl.faseLiberada(d, f.n);
      const estado = !aberta ? 'trancada' : f.n === prox && !e ? 'atual' : e ? 'feita' : 'aberta';
      html += `<button class="slime-fase ${estado}" data-fase="${f.n}" style="left:${p.x}%;top:${p.y}px" aria-label="Encomenda ${f.n}${aberta ? `, ${e} estrelas` : ', trancada'}">
        ${aberta ? `<b>${f.n}</b>` : '🔒'}<span class="cliente">${f.cliente.icone}</span>
        ${aberta ? estrelasHtml(e, 'mini') : ''}</button>`;
    }
    caminho.innerHTML = html;
    const detalhe = el('div', 'slime-mapa-detalhe');
    detalhe.hidden = true;
    caminho.querySelectorAll('.slime-fase').forEach((b) => {
      b.onclick = () => {
        const n = Number(b.dataset.fase);
        if (!sl.faseLiberada(dados(), n)) { ctl.som('erro'); ctl.status(`Termine a encomenda ${n - 1} para abrir esta.`); return; }
        ctl.som('clique');
        mostrarPedido(detalhe, n);
      };
    });
    raiz.append(caminho, detalhe);
    const alvo = caminho.querySelector(`[data-fase="${foco ?? prox}"]`);
    requestAnimationFrame(() => alvo?.scrollIntoView({ block: 'center', behavior: 'instant' }));
    if (abrirPedido && foco) mostrarPedido(detalhe, foco);
  }

  function mostrarPedido(detalhe, n) {
    const f = sl.fasePorNumero(n);
    const e = dados().fases[n] ?? 0;
    detalhe.hidden = false;
    detalhe.innerHTML = '';
    const caixa = el('div', 'slime-pedido');
    const lugar = sl.LUGARES.find((l) => l.id === f.lugar);
    caixa.append(el('div', 'slime-pedido-topo', `<span class="cliente">${f.cliente.icone}</span><span><small>Encomenda ${n} · ${lugar.nome}</small><b>${f.cliente.nome} pediu:</b></span>`));
    const meio = el('div', 'slime-pedido-meio');
    const prev = el('div', 'slime-pedido-prev');
    prev.append(arte.miniatura({ tipo: f.tipo, cores: f.cores, enfeites: Object.fromEntries(f.enfeites.map((x) => [x.id, x.min])) }, 92));
    meio.append(prev, el('div', 'slime-pedido-txt', `<p>${sl.textoPedido(f)}</p>${f.emprestado && !sl.temTipo(dados(), f.tipo) ? '<p class="slime-pequeno">✨ A cliente trouxe o ingrediente especial!</p>' : ''}`));
    caixa.append(meio);
    caixa.append(el('ul', 'slime-metas', `
      <li class="${e >= 1 ? 'ok' : ''}">★ Fazer o pedido certinho</li>
      <li class="${e >= 2 ? 'ok' : ''}">★ Acertar o ponto do slime</li>
      <li class="${e >= 3 ? 'ok' : ''}">★ ${sl.textoDesafio(f.desafio)}</li>`));
    const acoes = el('div', 'slime-acoes');
    const fechar = el('button', 'botao secundario', 'Fechar');
    fechar.onclick = () => { detalhe.hidden = true; voz.calar(); };
    const ir = el('button', 'botao', e ? 'Fazer de novo' : 'Começar');
    ir.onclick = () => { ctl.som('clique'); ctl.apagar(); oficina({ modo: 'encomenda', fase: n, tipo: f.tipo, etapa: 'tigela' }); };
    acoes.append(fechar, ir);
    caixa.append(acoes);
    detalhe.append(caixa); voz.contar(Falas.encomenda(sl.textoPedido(f)));
    ir.focus({ preventScroll: true });
  }

  // ---------- A oficina: tigela, decorar, brincar ----------
  function oficina({ modo, fase = null, tipo, etapa: etapaInicial = 'tigela', slime: slimeInicial = null, daEstante = false }) {
    limpar();
    raiz.classList.add('slime-jogando');
    const f = modo === 'encomenda' ? sl.fasePorNumero(fase) : null;
    const T = sl.tipoPorId(tipo);
    const somTipo = T.som;

    // DOM
    const topo = el('div', 'slime-barra');
    const voltar = el('button', 'slime-voltar', '‹ Voltar');
    const titulo = el('div', 'slime-titulo');
    const luz = el('button', 'slime-luz', '🌙');
    luz.setAttribute('aria-label', 'Apagar a luz');
    luz.setAttribute('aria-pressed', 'false');
    topo.append(voltar, titulo, luz);
    const palco = el('div', 'slime-palco');
    const cv = el('canvas', 'slime-canvas');
    cv.setAttribute('role', 'application');
    const dica = el('div', 'slime-dica');
    const cartao = el('div', 'slime-cartao');
    cartao.hidden = true;
    palco.append(cv, dica, cartao);
    const controles = el('div', 'slime-controles');
    const lado = el('div', 'slime-lado');
    lado.append(controles);
    raiz.append(topo, palco, lado);
    const ctx = cv.getContext('2d');
    const pintor = arte.criarPintor();

    let W = 0; let H = 0; let dpr = 1; let cel = 3;
    let fundo = null; let fundoChave = '';
    let luzApagada = false;
    const escuro = () => luzApagada || temaEscuro.matches;
    const deitado = () => matchMedia('(orientation: landscape) and (max-height: 560px)').matches;
    function medir() {
      const largura = palco.clientWidth || 360;
      let alto;
      if (deitado()) alto = Math.max(240, innerHeight - 64);
      else {
        // a tela rola até a barra da oficina: o palco fica logo abaixo dela e os botões cabem embaixo
        const acima = palco.getBoundingClientRect().top - topo.getBoundingClientRect().top;
        const reserva = (etapa === 'tigela' ? 262 : etapa === 'decorar' ? 200 : 112) + (f ? 56 : 0);
        alto = Math.max(300, Math.min(largura * 1.35, innerHeight - acima - reserva - 10, 680));
      }
      dpr = Math.min(2, devicePixelRatio || 1);
      W = largura; H = Math.round(alto);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.height = `${H}px`;
      cel = W * H > 260000 ? 3.5 : 3;
      fundoChave = '';
    }

    // estado geral
    let etapa = etapaInicial;
    let m = null; // a massa que está na tela
    let R0 = 80;
    let receita = sl.novaReceita();
    let massa = sl.estadoDaMassa(tipo, receita);
    let faixaAntes = 'liquido';
    const slime = slimeInicial ? { cores: [...slimeInicial.cores], ponto: slimeInicial.ponto ?? 1, qualidade: slimeInicial.qualidade ?? 100, faixa: slimeInicial.faixa ?? 'perfeito' } : { cores: [], ponto: 1, qualidade: 0, faixa: 'perfeito' };
    let enfeites = []; // [{ id, pecas: [{ id, i, dx, dy, v }] }]
    let automaticos = [];
    let bolhas = []; // { i, dx, dy, r, t }
    let efeitos = []; // estouros e brilhinhos
    let gotas = []; // ingredientes caindo na tigela
    const brinc = { apertos: 0, bolhas: 0, rasgos: 0, esticou: 1, juntou: false };
    let pedacosAntes = 1;
    let enfeiteSel = null;
    let juntando = 0;
    let relogio = 0;
    let quadro = 0;
    let terminou = false;
    let tigela = { cx: 0, cy: 0, r: 100 };
    let colher = null; // { x, y, ang, ativa }
    let voltas = 0; let ultimoAng = null; let proxSomMexe = 0;
    let ultimoEstica = 0;
    let tempoSemToque = 0;
    medir();
    const rolar = () => requestAnimationFrame(() => topo.scrollIntoView({ block: 'start', behavior: 'instant' }));
    rolar();

    const especificacao = () => ({ tipo, cores: slime.cores, enfeites: sl.contarEnfeites(enfeites), qualidade: slime.qualidade, faixa: slime.faixa });

    function salvar() {
      if (etapa === 'tigela' || terminou) return;
      ctl.salvar({ modo, fase, tipo, etapa, cores: slime.cores, enfeites: sl.contarEnfeites(enfeites), ponto: slime.ponto, qualidade: slime.qualidade, faixa: slime.faixa });
    }

    voltar.onclick = async () => {
      ctl.som('clique');
      if (etapa === 'tigela' && (receita.ing['cola-branca'] ?? 0) + (receita.ing['cola-transparente'] ?? 0) > 0 && !(await pergunta('Sair e jogar fora a massa da tigela?', 'Sair', 'Ficar'))) return;
      salvar();
      if (f) mapa(f.n); else menu();
    };
    luz.onclick = () => {
      luzApagada = !luzApagada;
      luz.setAttribute('aria-pressed', String(luzApagada));
      luz.setAttribute('aria-label', luzApagada ? 'Acender a luz' : 'Apagar a luz');
      luz.textContent = luzApagada ? '💡' : '🌙';
      ctl.som('clique');
      fundoChave = '';
      if (luzApagada && T.look.efeito === 'brilha') textoDica('Que lindo, ele brilha no escuro! ✨');
    };

    let tDica = 0;
    function textoDica(t, ms = 0) {
      clearTimeout(tDica);
      dica.textContent = t;
      dica.hidden = !t;
      if (ms) tDica = setTimeout(() => { dica.hidden = true; }, ms);
    }

    function desenharTitulo() {
      const nomes = { tigela: 'Fazer a massa', decorar: 'Decorar', brincar: 'Brincar' };
      titulo.innerHTML = f
        ? `<span class="cliente">${f.cliente.icone}</span><span><b>Encomenda ${f.n}</b><small>${T.nome} · ${nomes[etapa]}</small></span>`
        : `<span><b>${T.nome}</b><small>${nomes[etapa]}</small></span>`;
    }

    // ---------- a massa na tela ----------
    function massaDaMesa() {
      m = F.criarMassa({ cap: 260, h: 15, fis: sl.fisicaDe(tipo, slime.ponto), limites: { tipo: 'caixa', x0: 30, y0: 30, x1: W - 30, y1: H - 30 } });
      R0 = Math.max(62, Math.min(W * 0.25, H * 0.21, 110));
      F.bolaDeMassa(m, W / 2, H * 0.48, R0);
      arte.pintarCores(m, tipo, slime.cores, 1);
      automaticos = arte.enfeitesAutomaticos(m, tipo);
      bolhas = [];
      const nb = T.bolhas ?? (T.look.transp > 0.3 ? 4 : 2);
      for (let k = 0; k < nb; k++) novaBolha(Math.floor(Math.random() * m.n));
      pedacosAntes = 1;
    }
    function novaBolha(i, r = null) {
      if (!m || i < 0 || bolhas.length >= 26) return;
      bolhas.push({ i, dx: (Math.random() - 0.5) * m.h * 0.6, dy: (Math.random() - 0.5) * m.h * 0.6, r: r ?? 3 + Math.random() * (T.look.transp > 0.3 ? 7 : 4), t: 0 });
    }
    function espalharEnfeites(contagem) {
      enfeites = [];
      for (const [id, n] of Object.entries(contagem ?? {})) for (let k = 0; k < n; k++) {
        const i = Math.floor(Math.random() * m.n);
        colocarEnfeite(id, m.x[i], m.y[i], false);
      }
    }
    function colocarEnfeite(id, x, y, comSom = true) {
      if (enfeites.length >= sl.MAX_ENFEITES) { if (comSom) { ctl.som('erro'); textoDica(`Já tem ${sl.MAX_ENFEITES} enfeites!`, 2000); } return false; }
      const e = sl.enfeitePorId(id);
      const pecas = [];
      const n = arte.pecasDoEnfeite(id);
      const espalha = e.forma === 'glitter' ? 26 : n > 1 ? 16 : 0;
      for (let k = 0; k < n; k++) {
        const px = x + (Math.random() - 0.5) * espalha * 2; const py = y + (Math.random() - 0.5) * espalha * 2;
        const { i } = F.maisPerto(m, px, py);
        pecas.push({ id, i, dx: Math.max(-6, Math.min(6, px - m.x[i])), dy: Math.max(-6, Math.min(6, py - m.y[i])), v: Math.floor(Math.random() * 7) });
      }
      enfeites.push({ id, pecas });
      if (comSom) {
        somSlime('enfeite', e.forma); vibrar(6);
        if (!calmo) for (let k = 0; k < 5; k++) efeitos.push({ tipo: 'brilho', x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 30, t: -Math.random() * 0.2 });
      }
      return true;
    }

    // ---------- tigela ----------
    function prepararTigela() {
      tigela = { cx: W / 2, cy: H * 0.55, r: Math.min(W * 0.4, H * 0.36) };
      m = F.criarMassa({ cap: 260, h: 13, fis: sl.fisicaDe(tipo, 0), limites: { tipo: 'circulo', cx: tigela.cx, cy: tigela.cy, r: tigela.r } });
      m.atrito = 0;
      automaticos = [];
      bolhas = [];
    }
    const INGS = () => {
      const r = Object.keys(T.receita);
      const ordem = [...r.filter((id) => id.startsWith('cola')), ...r.filter((id) => !id.startsWith('cola') && id !== 'agua')];
      return [...ordem, 'agua', 'ativador'];
    };
    function despejar(id) {
      const ing = sl.ingredientePorId(id);
      const gota = id === 'ativador';
      receita = sl.adicionar(receita, id, 1);
      const tipoSom = gota ? 'gota' : id === 'espuma' ? 'espuma' : id.startsWith('po') || id === 'isopor' || id === 'amido' ? 'po' : 'cola';
      somSlime('despeja', tipoSom);
      vibrar(5);
      const n = gota ? 2 : id === 'isopor' ? 4 : 10;
      const ang = Math.random() * Math.PI * 2; const rr = Math.random() * tigela.r * 0.35;
      const tx = tigela.cx + Math.cos(ang) * rr; const ty = tigela.cy + Math.sin(ang) * rr;
      const cor = sl.hexParaRgb(ing.cor);
      for (let k = 0; k < n; k++) gotas.push({ x: tx + (Math.random() - 0.5) * 8, y: -10 - k * (gota ? 14 : 7), tx: tx + (Math.random() - 0.5) * 22, ty: ty + (Math.random() - 0.5) * 22, vy: 0, cor, r: gota ? 5 : 6, ing: id });
      atualizarMassa();
      atualizarIngredientes();
    }
    function atualizarMassa() {
      massa = sl.estadoDaMassa(tipo, receita);
      if (m) {
        // na tigela: até ficar no ponto ela escorre (mole) e gruda na colher
        const fis = sl.fisicaDe(tipo, massa.ponto);
        if (massa.faixa === 'liquido') fis.junta = 0.5;
        m.fis = fis;
      }
      if (massa.faixa !== faixaAntes) {
        if (faixaAntes === 'liquido' && massa.faixa !== 'liquido') { somSlime('ploc'); vibrar(15); }
        faixaAntes = massa.faixa;
      }
      atualizarPonto();
    }

    let elPonto = null; let elIngs = null; let btTirar = null;
    function controlesTigela() {
      controles.replaceChildren();
      const ponto = el('div', 'slime-ponto', `<div class="rotulo"><span>Ponto do slime</span><b></b></div><div class="barra"><i class="zona liq"></i><i class="zona gru"></i><i class="zona per"></i><i class="zona dur"></i><span class="marca"></span></div><div class="legenda"><span>Mole</span><span>Grudento</span><span>Perfeito</span><span>Duro</span></div>`);
      elPonto = ponto;
      const ings = el('div', 'slime-ings');
      elIngs = ings;
      for (const id of INGS()) {
        const ing = sl.ingredientePorId(id);
        const b = el('button', 'slime-ing', `${arte.frascoSvg(id)}<span class="n">${ing.nome}</span><small></small>`);
        b.dataset.ing = id;
        b.onclick = () => { despejar(id); };
        ings.append(b);
      }
      const acoes = el('div', 'slime-acoes');
      const rec = el('button', 'botao secundario', '🔁 De novo');
      rec.onclick = async () => {
        if (!(await pergunta('Jogar fora a massa e começar de novo?', 'Começar de novo', 'Não'))) return;
        receita = sl.novaReceita(); faixaAntes = 'liquido'; gotas = [];
        prepararTigela(); atualizarMassa(); atualizarIngredientes(); textoDica(textoReceita());
      };
      btTirar = el('button', 'botao', '✋ Tirar da tigela');
      btTirar.onclick = () => tirarDaTigela();
      acoes.append(rec, btTirar);
      controles.append(ponto, ings, acoes);
      atualizarIngredientes();
      atualizarPonto();
    }
    function atualizarIngredientes() {
      if (!elIngs) return;
      for (const b of elIngs.children) {
        const id = b.dataset.ing;
        const tem = receita.ing[id] ?? 0; const quer = T.receita[id];
        b.querySelector('small').textContent = id === 'ativador' ? `${tem} ${tem === 1 ? 'gotinha' : 'gotinhas'}` : quer ? `${tem}/${quer}` : `${tem}`;
        b.classList.toggle('feito', !!quer && tem >= quer);
      }
    }
    function atualizarPonto() {
      if (!elPonto || etapa !== 'tigela') return;
      const nomes = { liquido: 'Ainda mole', grudento: 'Grudento', perfeito: 'Perfeito!', duro: 'Duro' };
      elPonto.querySelector('.rotulo b').textContent = nomes[massa.faixa];
      elPonto.querySelector('.rotulo b').className = massa.faixa;
      elPonto.querySelector('.marca').style.left = `${sl.posicaoNaBarra(massa.ponto) * 100}%`;
      if (btTirar) btTirar.disabled = !massa.pronto;
    }
    function textoReceita() {
      const partes = Object.entries(T.receita).map(([id, q]) => `${q} ${q === 1 ? 'colher' : 'colheres'} de ${sl.ingredientePorId(id).nome.toLowerCase()}`);
      return `Receita do ${T.nome.toLowerCase()}: ${partes.join(', ')} e ativador aos pouquinhos. Depois mexa!`;
    }

    function tirarDaTigela() {
      if (!massa.pronto) return;
      slime.ponto = massa.ponto; slime.faixa = massa.faixa; slime.qualidade = massa.qualidade;
      prefs.slime = sl.registrarSlime(dados(), { tipo, faixa: massa.faixa });
      conferirConquistas(palco);
      somSlime('pronto');
      vibrar([10, 40, 10]);
      etapa = 'decorar';
      medir();
      massaDaMesa();
      enfeites = [];
      desenharTitulo();
      controlesDecorar();
      const frase = { perfeito: `Ponto perfeito! (${slime.qualidade}) 🎉`, grudento: 'Ficou meio grudento: ele gruda no dedo e estica mais!', duro: 'Ficou duro: ele quebra fácil! Da próxima vez, menos ativador.' }[slime.faixa];
      textoDica(`${frase} Agora escolha as cores e os enfeites.`, 5000);
      salvar();
    }

    // ---------- decorar ----------
    let abaDecorar = 'cores';
    function controlesDecorar() {
      controles.replaceChildren();
      if (f) controles.append(painelPedido());
      const abas = el('div', 'slime-abas');
      const corpo = el('div', 'slime-escolhas');
      const ba = el('button', '', '🎨 Cores'); const be = el('button', '', '✨ Enfeites');
      const mostrar = () => {
        ba.setAttribute('aria-pressed', String(abaDecorar === 'cores')); be.setAttribute('aria-pressed', String(abaDecorar === 'enfeites'));
        corpo.replaceChildren(abaDecorar === 'cores' ? escolhaCores() : escolhaEnfeites());
      };
      ba.onclick = () => { abaDecorar = 'cores'; ctl.som('clique'); mostrar(); };
      be.onclick = () => { abaDecorar = 'enfeites'; ctl.som('clique'); mostrar(); };
      abas.append(ba, be);
      const acoes = el('div', 'slime-acoes');
      const desf = el('button', 'botao secundario', '↩️ Desfazer');
      desf.onclick = () => { if (enfeites.pop()) { ctl.som('clique'); salvar(); atualizarPedido(); } };
      const ir = el('button', 'botao', 'Brincar ▶');
      ir.onclick = () => { ctl.som('clique'); comecarBrincar(); };
      acoes.append(desf, ir);
      controles.append(abas, corpo, acoes);
      mostrar();
    }
    function escolhaCores() {
      const box = el('div', 'slime-cores');
      for (const c of sl.CORES) {
        const k = slime.cores.indexOf(c.id);
        const b = el('button', `slime-cor${c.cor ? '' : ' natural'}`, `<i style="--c:${c.cor ?? '#ffffff'}"></i><span>${c.nome}</span>${k >= 0 ? `<b>${k + 1}</b>` : ''}`);
        b.setAttribute('aria-pressed', String(c.cor ? k >= 0 : !slime.cores.length));
        b.onclick = () => {
          slime.cores = c.cor ? sl.alternarCor(slime.cores, c.id) : [];
          arte.pintarCores(m, tipo, slime.cores, 1 + Math.floor(Math.random() * 5));
          somSlime('cor'); vibrar(8);
          if (slime.cores.length >= 2) textoDica(slime.cores.length === 3 ? 'Três cores: redemoinho! Estique e dobre para misturar 🌀' : 'Duas cores: marmorizado! Ponha mais uma ou vá brincar.', 3000);
          salvar(); atualizarPedido();
          box.replaceWith(escolhaCores());
        };
        box.append(b);
      }
      return box;
    }
    function escolhaEnfeites() {
      const box = el('div', 'slime-enfeites');
      const d = dados();
      for (const e of sl.ENFEITES) {
        const tem = sl.temEnfeite(d, e.id);
        const b = el('button', `slime-enf${tem ? '' : ' trancado'}`, `<span class="am"></span><span>${e.nome.replace(/ de biscuit|Charm de /g, '')}</span>${tem ? '' : `<small>🔒 ${e.preco}</small>`}`);
        b.querySelector('.am').append(arte.amostraEnfeite(e.id, 30));
        b.setAttribute('aria-pressed', String(enfeiteSel === e.id));
        b.setAttribute('aria-label', tem ? e.nome : `${e.nome}, custa ${e.preco} moedas`);
        b.onclick = async () => {
          ctl.som('clique');
          if (!tem && !(await oferecerCompra('enfeite', e.id))) return;
          enfeiteSel = e.id;
          textoDica(`Toque no slime para pôr ${e.nome.toLowerCase()}.`, 2500);
          box.replaceWith(escolhaEnfeites());
        };
        box.append(b);
      }
      return box;
    }

    let elPedido = null;
    function painelPedido() {
      elPedido = el('div', 'slime-pedido-mini');
      atualizarPedido();
      return elPedido;
    }
    function atualizarPedido() {
      if (!elPedido || !f) return;
      const c = sl.conferirPedido(f, especificacao());
      const ok = (b) => (b ? '<b class="ok">✓</b>' : '<b class="nao">·</b>');
      elPedido.innerHTML = `<span class="cliente">${f.cliente.icone}</span><span class="itens">
        <span>${ok(c.tipo)} ${T.nome}</span>
        <span>${ok(c.cores)} ${f.cores.map((id) => `<i class="bol" style="--c:${sl.corPorId(id).cor}" title="${sl.corPorId(id).nome}"></i>`).join('')} ${sl.textoCores(f.cores).replace(' (marmorizado)', '')}</span>
        ${c.enfeites.map((e) => `<span>${ok(e.ok)} ${Math.min(e.tem, e.min)}/${e.min} ${sl.enfeitePorId(e.id).nome.toLowerCase()}</span>`).join('')}
        ${etapa === 'brincar' ? `<span>${ok(sl.cumpriuDesafio(f.desafio, slime, brinc))} ${sl.textoDesafio(f.desafio)}${progressoDesafio()}</span>` : ''}
      </span>`;
    }
    function progressoDesafio() {
      const d = f.desafio;
      if (d.tipo === 'apertos') return ` (${Math.min(brinc.apertos, d.alvo)}/${d.alvo})`;
      if (d.tipo === 'bolhas') return ` (${Math.min(brinc.bolhas, d.alvo)}/${d.alvo})`;
      if (d.tipo === 'esticar') return ` (${Math.round(brinc.esticou * 100)}%)`;
      return '';
    }

    // ---------- brincar ----------
    let elInfo = null;
    function comecarBrincar() {
      etapa = 'brincar';
      enfeiteSel = null;
      desenharTitulo();
      controlesBrincar();
      textoDica(['Aperte, cutuque e arraste para esticar!', 'Estique bem rápido para rasgar e junte de novo.', 'Dobrar faz bolhas: toque nelas para estourar!'][Math.floor(Math.random() * 3)], 4000);
      salvar();
      if (T.look.efeito === 'brilha' && escuro()) { prefs.slime = sl.registrarBrincadeira(dados(), { escuro: true }); conferirConquistas(palco); }
    }
    function controlesBrincar() {
      controles.replaceChildren();
      if (f) controles.append(painelPedido());
      elInfo = el('div', 'slime-info');
      atualizarInfo();
      const acoes = el('div', 'slime-acoes');
      const enf = el('button', 'botao secundario', '🎨 Enfeitar');
      enf.onclick = () => { ctl.som('clique'); etapa = 'decorar'; desenharTitulo(); controlesDecorar(); salvar(); };
      const jun = el('button', 'botao secundario', '🔄 Juntar');
      jun.onclick = () => { juntando = 1.1; somSlime('junta'); ctl.som('clique'); };
      const fim = el('button', 'botao', f ? '📦 Entregar' : '🫙 Guardar');
      fim.onclick = () => { ctl.som('clique'); if (f) entregar(); else guardarPote(); };
      acoes.append(enf, jun, fim);
      controles.append(elInfo, acoes);
    }
    function atualizarInfo() {
      if (!elInfo) return;
      elInfo.innerHTML = `<span>✋ <b>${brinc.apertos}</b></span><span>🫧 <b>${brinc.bolhas}</b></span><span>↔️ <b>${Math.round(brinc.esticou * 100)}%</b></span><span>💔 <b>${brinc.rasgos}</b></span>`;
      atualizarPedido();
    }

    function registrarTudo() {
      prefs.slime = sl.registrarBrincadeira(dados(), { ...brinc, cores: slime.cores.length, enfeites: enfeites.length, escuro: T.look.efeito === 'brilha' && escuro() });
    }

    async function guardarPote() {
      const d = dados();
      const box = el('div', 'slime-guardar');
      box.append(el('p', '', '<b>Guardar no potinho</b>'));
      const nome = el('input', 'slime-nome');
      nome.type = 'text'; nome.maxLength = 24; nome.value = sl.nomeSugerido(especificacao());
      nome.setAttribute('aria-label', 'Nome do slime');
      box.append(nome);
      let pote = sl.POTES.find((p) => sl.temPote(d, p.id)).id;
      const potes = el('div', 'slime-potes');
      const desenharPotes = () => {
        potes.replaceChildren();
        for (const p of sl.POTES) {
          const tem = sl.temPote(dados(), p.id);
          const b = el('button', `slime-pote-esc${tem ? '' : ' trancado'}`);
          b.append(arte.potinho(especificacao(), p.id, 46, { escuro: temaEscuro.matches }));
          if (!tem) b.append(el('small', '', `🔒 ${p.preco}`));
          b.setAttribute('aria-pressed', String(pote === p.id));
          b.setAttribute('aria-label', tem ? p.nome : `${p.nome}, custa ${p.preco} moedas`);
          b.onclick = async () => { if (!tem && !(await oferecerCompra('pote', p.id))) return; pote = p.id; ctl.som('clique'); desenharPotes(); };
          potes.append(b);
        }
      };
      desenharPotes();
      box.append(potes);
      if (!(await pergunta(box, '🫙 Guardar', 'Cancelar'))) return;
      terminou = true;
      registrarTudo();
      const spec = { ...especificacao(), nome: sl.limparNome(nome.value, especificacao()), pote };
      prefs.slime = sl.guardarNaEstante(dados(), spec);
      const r = daEstante ? { ganhas: 0, dados: dados() } : sl.receberMoedas(dados(), 3);
      prefs.slime = r.dados;
      if (r.ganhas) prefs.carteira = { ...prefs.carteira, moedas: moedas() + r.ganhas };
      guardar();
      conferirConquistas(palco);
      somSlime('pronto');
      ctl.fim('vitoria', `${spec.nome} foi para a estante! 🫙${r.ganhas ? ` +${r.ganhas} moedas` : ''}`, null, { tipo, ponto: slime.qualidade });
      mostrarCartao(`<strong>Guardado! 🫙</strong>`, [arte.potinho(spec, pote, 120, { escuro: temaEscuro.matches })],
        `<p class="slime-nome-fim">${spec.nome}</p>${r.ganhas ? `<p class="slime-ganho">+${r.ganhas} ${MOEDA}</p>` : ''}`,
        [['Estante', 'secundario', () => estante()], ['Brincar mais', 'secundario', () => { cartao.hidden = true; terminou = false; }], ['Fazer outro', '', () => escolherTipo()]]);
    }

    function entregar() {
      const spec = especificacao();
      const r = sl.estrelasDaEncomenda(f, spec, brinc);
      if (!r.estrelas) {
        ctl.som('erro');
        const faltas = [];
        if (!r.conf.tipo) faltas.push(`o tipo era ${sl.tipoPorId(f.tipo).nome.toLowerCase()}`);
        if (!r.conf.cores) faltas.push(`as cores: ${sl.textoCores(f.cores)}`);
        for (const e of r.conf.enfeites) if (!e.ok) faltas.push(`${e.min} ${sl.enfeitePorId(e.id).nome.toLowerCase()} (tem ${e.tem})`);
        mostrarCartao(`<p class="cliente-grande">${f.cliente.icone}</p><strong>Quase!</strong>`, [], `<p>${f.cliente.nome} pediu ${sl.textoPedido(f).replace(/^Um/, 'um')}</p><p class="slime-pequeno">Falta: ${faltas.join('; ')}.</p>`,
          [['Mapa', 'secundario', () => mapa(f.n)], ['Arrumar', '', () => { cartao.hidden = true; etapa = 'decorar'; desenharTitulo(); controlesDecorar(); }]]);
        return;
      }
      terminou = true;
      registrarTudo();
      const reg = sl.registrarFase(dados(), f.n, r.estrelas);
      const rm = sl.receberMoedas(reg.dados, reg.moedas);
      prefs.slime = rm.dados;
      if (rm.ganhas) prefs.carteira = { ...prefs.carteira, moedas: moedas() + rm.ganhas };
      guardar();
      conferirConquistas(palco);
      somSlime('pronto');
      setTimeout(() => somSlime('estrela'), 400);
      ctl.fim('vitoria', `Encomenda ${f.n}: ${r.estrelas} ${r.estrelas === 1 ? 'estrela' : 'estrelas'}!${rm.ganhas ? ` +${rm.ganhas} moedas` : ''}`, null, { nivel: f.n, estrelas: r.estrelas, moedas: rm.ganhas });
      const prox = f.n < sl.TOTAL_FASES && sl.faseLiberada(prefs.slime, f.n + 1) ? f.n + 1 : null;
      const moedaTxt = rm.ganhas ? `<p class="slime-ganho">+${rm.ganhas} ${MOEDA}</p>`
        : reg.moedas ? '<p class="slime-pequeno">Você já ganhou as moedas de hoje no laboratório. Volte amanhã! 🌙</p>'
          : reg.antes >= 3 ? '<p class="slime-pequeno">Você já tinha as 3 estrelas aqui.</p>'
            : reg.antes ? `<p class="slime-pequeno">Faça mais de ${reg.antes} ${reg.antes === 1 ? 'estrela' : 'estrelas'} para ganhar moedas.</p>` : '';
      const botoes = [['Mapa', 'secundario', () => mapa(f.n)], ['De novo', 'secundario', () => oficina({ modo: 'encomenda', fase: f.n, tipo: f.tipo, etapa: 'tigela' })]];
      if (prox) botoes.push(['Próxima ▶', '', () => mapa(prox, true)]);
      mostrarCartao(`<p class="cliente-grande">${f.cliente.icone}</p><strong>${f.cliente.nome} amou! 💖</strong>${estrelasHtml(r.estrelas, 'grande')}`, [],
        `<ul class="slime-metas"><li class="ok">★ Pedido certinho</li><li class="${r.ponto ? 'ok' : ''}">★ Ponto perfeito${r.ponto ? '' : ` (ficou ${sl.nomeDaFaixa(slime.faixa).toLowerCase()})`}</li><li class="${r.desafio ? 'ok' : ''}">★ ${sl.textoDesafio(f.desafio)}</li></ul>${moedaTxt}`, botoes);
    }

    function mostrarCartao(cabeca, nos, html, botoes) {
      cartao.innerHTML = '';
      const caixa = el('div', 'slime-cartao-caixa', cabeca);
      for (const n of nos) caixa.append(n);
      caixa.insertAdjacentHTML('beforeend', html);
      const acoes = el('div', 'slime-acoes');
      for (const [t, cls, fn] of botoes) { const b = el('button', `botao ${cls}`, t); b.onclick = () => { ctl.som('clique'); fn(); }; acoes.append(b); }
      caixa.append(acoes);
      cartao.append(caixa);
      cartao.hidden = false;
      acoes.lastChild?.focus({ preventScroll: true });
    }

    // ---------- toques ----------
    const toques = new Map(); // id -> { x0, y0, t0, naMassa, modo, movido }
    cv.addEventListener('pointerdown', (ev) => {
      if (!cartao.hidden) return;
      ev.preventDefault();
      cv.setPointerCapture?.(ev.pointerId);
      const p = pt(ev, cv);
      tempoSemToque = 0;
      if (etapa === 'tigela') {
        if (Math.hypot(p.x - tigela.cx, p.y - tigela.cy) > tigela.r + 30) return;
        F.dedoDescer(m, ev.pointerId, p.x, p.y, 'mexe', 20);
        if (m.fis.gruda > 0.3 && m.n) F.dedoDescer(m, `g${ev.pointerId}`, p.x, p.y, 'puxa', 14);
        colher = { x: p.x, y: p.y, id: ev.pointerId };
        ultimoAng = Math.atan2(p.y - tigela.cy, p.x - tigela.cx);
        toques.set(ev.pointerId, { x0: p.x, y0: p.y, t0: performance.now(), naMassa: true, modo: 'mexe' });
        return;
      }
      const perto = F.bolinhasPerto(m, p.x, p.y, m.h * 1.4) > 0 || pintor.dentro(p.x, p.y);
      // estourar bolha
      for (let k = bolhas.length - 1; k >= 0; k--) {
        // bolha que acabou de nascer não estoura: senão o próximo aperto vira "poc" sem querer
        const b = bolhas[k]; if (b.i >= m.n || b.t < 0.8) continue;
        const bx = m.x[b.i] + b.dx; const by = m.y[b.i] + b.dy;
        if (Math.hypot(p.x - bx, p.y - by) < Math.max(12, b.r + 7)) {
          bolhas.splice(k, 1);
          efeitos.push({ tipo: 'poc', x: bx, y: by, r: b.r, t: 0 });
          somSlime('poc'); vibrar(12);
          if (etapa === 'brincar') { brinc.bolhas++; atualizarInfo(); }
          toques.set(ev.pointerId, { x0: p.x, y0: p.y, t0: performance.now(), naMassa: false, modo: 'bolha' });
          return;
        }
      }
      if (!perto) { toques.set(ev.pointerId, { x0: p.x, y0: p.y, t0: performance.now(), naMassa: false, modo: 'nada' }); return; }
      F.dedoDescer(m, ev.pointerId, p.x, p.y, 'aperta', 24);
      somSlime('squish', somTipo, 0.75); vibrar(T.look.textura === 'crocante' ? [6, 20, 6] : 8);
      if (etapa === 'brincar') { brinc.apertos++; atualizarInfo(); }
      toques.set(ev.pointerId, { x0: p.x, y0: p.y, t0: performance.now(), naMassa: true, modo: 'aperta' });
    });
    cv.addEventListener('pointermove', (ev) => {
      const tq = toques.get(ev.pointerId);
      if (!tq) return;
      ev.preventDefault();
      const p = pt(ev, cv);
      if (tq.modo === 'mexe') {
        F.dedoMover(m, ev.pointerId, p.x, p.y);
        F.dedoMover(m, `g${ev.pointerId}`, p.x, p.y);
        colher = { x: p.x, y: p.y, id: ev.pointerId };
        const a = Math.atan2(p.y - tigela.cy, p.x - tigela.cx);
        const dist = Math.hypot(p.x - tigela.cx, p.y - tigela.cy);
        if (ultimoAng !== null && dist > tigela.r * 0.12 && dist < tigela.r + 30) {
          let da = a - ultimoAng; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
          const v = Math.abs(da) / (Math.PI * 2);
          if (m.n && (receita.ing['cola-branca'] || receita.ing['cola-transparente'])) {
            voltas += v;
            receita = sl.mexer(receita, v / 3);
            m.mistura = 2.5;
            atualizarMassa();
            if (voltas > proxSomMexe) { proxSomMexe = voltas + 0.3; somSlime('mexe', Math.min(1, massa.ponto)); if (massa.faixa !== 'liquido') vibrar(4); }
          }
        }
        ultimoAng = a;
        return;
      }
      if (!tq.naMassa) return;
      const mov = Math.hypot(p.x - tq.x0, p.y - tq.y0);
      if (tq.modo === 'aperta' && mov > 10) {
        F.trocarModo(m, ev.pointerId, 'puxa');
        tq.modo = 'puxa'; tq.px = tq.x0; tq.py = tq.y0;
      }
      F.dedoMover(m, ev.pointerId, p.x, p.y);
      if (tq.modo === 'puxa') {
        const agora = performance.now();
        const tensao = Math.min(1, mov / (R0 * 1.8));
        if (agora - ultimoEstica > 140 - tensao * 50) { ultimoEstica = agora; somSlime('estica', tensao, somTipo); if (tensao > 0.5) vibrar(3); }
      }
    });
    const soltar = (ev) => {
      const tq = toques.get(ev.pointerId);
      if (!tq) return;
      toques.delete(ev.pointerId);
      const p = pt(ev, cv);
      if (tq.modo === 'mexe') { F.dedoSubir(m, ev.pointerId); F.dedoSubir(m, `g${ev.pointerId}`); colher = colher?.id === ev.pointerId ? { ...colher, solta: true } : colher; m.mistura = 0.2; return; }
      if (!tq.naMassa) return;
      const rapido = performance.now() - tq.t0 < 320 && Math.hypot(p.x - tq.x0, p.y - tq.y0) < 12;
      F.dedoSubir(m, ev.pointerId);
      if (etapa === 'decorar' && enfeiteSel && rapido) {
        if (colocarEnfeite(enfeiteSel, tq.x0, tq.y0)) { salvar(); atualizarPedido(); }
        return;
      }
      if (tq.modo === 'aperta') {
        somSlime('solta', somTipo);
        // apertar e soltar prende arzinho: às vezes nasce uma bolha
        const chance = T.look.transp > 0.3 ? 0.45 : 0.22;
        if (Math.random() < chance) { const { i } = F.maisPerto(m, tq.x0, tq.y0); novaBolha(i); }
      }
      if (m.fis.gruda > 0.3 && tq.modo === 'puxa' && etapa !== 'tigela') textoDica('Está grudando no dedo! Um slime no ponto gruda menos.', 2500);
    };
    cv.addEventListener('pointerup', soltar);
    cv.addEventListener('pointercancel', soltar);
    cv.addEventListener('lostpointercapture', soltar);

    // ---------- atualização ----------
    function atualizar(dt) {
      relogio += dt;
      quadro++;
      tempoSemToque += dt;
      if (juntando > 0) juntando -= dt;
      F.passo(m, dt, juntando > 0 ? 7 : etapa === 'tigela' && massa.faixa !== 'liquido' ? 0.8 + Math.min(1.5, massa.ponto) : 0);
      if (etapa === 'tigela') {
        // ingredientes caindo
        for (const g of gotas) {
          g.vy += 1400 * dt; g.y += g.vy * dt; g.x += (g.tx - g.x) * Math.min(1, dt * 3);
          if (g.y >= g.ty) {
            g.caiu = true;
            const cor = g.ing === 'ativador' ? [190, 228, 255] : g.cor;
            F.adicionarBolinha(m, g.tx, g.ty, cor, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60);
            if (!calmo && Math.random() < 0.3) efeitos.push({ tipo: 'respingo', x: g.tx, y: g.ty, t: 0, cor });
          }
        }
        gotas = gotas.filter((g) => !g.caiu);
        if (m.mistura > 0.2 && !toques.size) m.mistura = Math.max(0.2, m.mistura - dt * 2);
        if (colher?.solta) colher = null;
      } else {
        // bolhas novas quando pedaços se juntam (dobrar prende ar)
        if (m.eventos.juntas > 0) {
          const n = Math.min(3, m.eventos.juntas);
          for (let k = 0; k < n; k++) if (Math.random() < 0.35) novaBolha(Math.floor(Math.random() * m.n));
          m.eventos.juntas = 0;
        }
        if (quadro % 6 === 0) {
          const ped = F.pedacosGrandes(m, 6);
          if (ped > pedacosAntes) {
            somSlime('rasga', somTipo); vibrar([20, 30, 20]);
            if (etapa === 'brincar') { brinc.rasgos++; atualizarInfo(); }
            textoDica(brinc.juntou ? 'Rasgou de novo! 💔' : 'Rasgou! Junte os pedaços de novo, encostando um no outro.', 2600);
            if (!calmo) for (let k = 0; k < 8; k++) { const i = Math.floor(Math.random() * m.n); efeitos.push({ tipo: 'brilho', x: m.x[i], y: m.y[i], t: -Math.random() * 0.3 }); }
          } else if (ped < pedacosAntes) {
            somSlime('junta'); vibrar(10);
            if (etapa === 'brincar' && brinc.rasgos) { brinc.juntou = true; atualizarInfo(); }
          }
          pedacosAntes = ped;
          if (toques.size && etapa === 'brincar') {
            const e = F.esticamento(m, R0);
            if (e > brinc.esticou + 0.01) { brinc.esticou = Math.round(e * 100) / 100; atualizarInfo(); }
          }
        }
        for (const b of bolhas) b.t += dt;
        bolhas = bolhas.filter((b) => b.i < m.n);
      }
      for (const e of efeitos) e.t += dt;
      efeitos = efeitos.filter((e) => e.t < 0.6);
    }

    // ---------- desenho ----------
    function desenharFundo() {
      const chave = `${W}x${H}:${etapa === 'tigela'}:${escuro()}`;
      if (chave === fundoChave) return;
      fundoChave = chave;
      fundo = document.createElement('canvas');
      fundo.width = cv.width; fundo.height = cv.height;
      const c = fundo.getContext('2d');
      c.scale(dpr, dpr);
      if (etapa === 'tigela') arte.desenharTigela(c, W, H, tigela, escuro()); else arte.desenharMesa(c, W, H, escuro());
    }
    function desenhar() {
      desenharFundo();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(fundo, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const esc = escuro();
      const tipoLook = etapa === 'tigela' && massa.faixa === 'liquido' ? (tipo === 'fofinho' || tipo === 'manteiga' || tipo === 'argila' ? tipo : 'transparente') : tipo;
      if (m.n) pintor.pintar(ctx, m, { W, H, cel, tipo: tipoLook, escuro: esc, t: relogio });
      for (const it of automaticos) arte.desenharEnfeite(ctx, m, it, relogio, esc);
      for (const g of enfeites) for (const it of g.pecas) arte.desenharEnfeite(ctx, m, it, relogio, esc);
      for (const b of bolhas) {
        const k = Math.min(1, b.t * 4);
        arte.desenharBolha(ctx, m.x[b.i] + b.dx, m.y[b.i] + b.dy, b.r * (0.4 + 0.6 * k) * (0.8 + 0.2 * m.z[b.i]), esc, k);
      }
      // ingredientes caindo
      for (const g of gotas) {
        ctx.fillStyle = `rgb(${g.cor[0]},${g.cor[1]},${g.cor[2]})`;
        ctx.strokeStyle = 'rgba(80,90,140,.35)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(g.x, g.y, g.r * 0.8, g.r * 1.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      // efeitos
      for (const e of efeitos) {
        if (e.t < 0) continue;
        const k = e.t / 0.6;
        if (e.tipo === 'poc') {
          ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(e.x, e.y, e.r + k * 16, 0, Math.PI * 2); ctx.stroke();
          for (let a = 0; a < 6; a++) { const an = (a / 6) * Math.PI * 2; ctx.fillStyle = `rgba(255,255,255,${1 - k})`; ctx.beginPath(); ctx.arc(e.x + Math.cos(an) * (e.r + k * 22), e.y + Math.sin(an) * (e.r + k * 22), 1.6, 0, Math.PI * 2); ctx.fill(); }
        } else if (e.tipo === 'brilho') {
          ctx.fillStyle = `rgba(255,255,255,${(1 - k) * 0.95})`;
          const s = 3 + 5 * Math.sin(k * Math.PI);
          ctx.beginPath(); ctx.moveTo(e.x, e.y - s); ctx.lineTo(e.x + s * 0.3, e.y); ctx.lineTo(e.x, e.y + s); ctx.lineTo(e.x - s * 0.3, e.y); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(e.x - s, e.y); ctx.lineTo(e.x, e.y + s * 0.3); ctx.lineTo(e.x + s, e.y); ctx.lineTo(e.x, e.y - s * 0.3); ctx.closePath(); ctx.fill();
        } else if (e.tipo === 'respingo') {
          ctx.fillStyle = `rgba(${e.cor[0]},${e.cor[1]},${e.cor[2]},${1 - k})`;
          for (let a = 0; a < 4; a++) { const an = (a / 4) * Math.PI * 2 + 0.4; ctx.beginPath(); ctx.arc(e.x + Math.cos(an) * k * 18, e.y + Math.sin(an) * k * 18 - k * 6, 2, 0, Math.PI * 2); ctx.fill(); }
        }
      }
      if (etapa === 'tigela') {
        const cx = colher ? colher.x : tigela.cx + tigela.r * 0.55; const cy = colher ? colher.y : tigela.cy + tigela.r * 0.35;
        const ang = Math.atan2(cy - tigela.cy, cx - tigela.cx) - Math.PI / 2 - 0.35;
        arte.desenharColher(ctx, cx, cy, ang, esc);
      }
    }

    // ---------- laço ----------
    const vivoApp = ctl.ativa();
    let ligado = true;
    const vivo = () => ligado && vivoApp() && raiz.isConnected;
    let raf = 0; let ultimo = 0;
    const medidas = []; const custos = [];
    function laco(agora) {
      if (!vivo()) { desligar(); return; }
      const dt = Math.min(0.05, ultimo ? (agora - ultimo) / 1000 : 0.016);
      if (demo && ultimo) { medidas.push(agora - ultimo); if (medidas.length > 900) medidas.shift(); }
      ultimo = agora;
      const t0 = demo ? performance.now() : 0;
      atualizar(dt);
      desenhar();
      if (demo) { custos.push(performance.now() - t0); if (custos.length > 900) custos.shift(); }
      raf = requestAnimationFrame(laco);
    }
    const aoMudar = () => {
      if (Math.abs((palco.clientWidth || W) - W) < 2) return;
      const W0 = W; const H0 = H;
      medir();
      if (etapa === 'tigela') {
        const t0 = { ...tigela };
        tigela = { cx: W / 2, cy: H * 0.55, r: Math.min(W * 0.4, H * 0.36) };
        const s = tigela.r / t0.r;
        for (let i = 0; i < m.n; i++) { m.x[i] = tigela.cx + (m.x[i] - t0.cx) * s; m.y[i] = tigela.cy + (m.y[i] - t0.cy) * s; m.ax[i] = m.x[i]; m.ay[i] = m.y[i]; }
        m.limites = { tipo: 'circulo', cx: tigela.cx, cy: tigela.cy, r: tigela.r };
      } else {
        const dx = (W - W0) / 2; const dy = (H - H0) / 2;
        for (let i = 0; i < m.n; i++) { m.x[i] += dx; m.y[i] += dy; m.ax[i] = m.x[i]; m.ay[i] = m.y[i]; }
        m.limites = { tipo: 'caixa', x0: 30, y0: 30, x1: W - 30, y1: H - 30 };
      }
    };
    window.addEventListener('resize', aoMudar);
    const aoTema = () => { fundoChave = ''; };
    temaEscuro.addEventListener?.('change', aoTema);
    function desligar() { ligado = false; cancelAnimationFrame(raf); clearTimeout(tDica); window.removeEventListener('resize', aoMudar); temaEscuro.removeEventListener?.('change', aoTema); F.soltarTudo(m ?? { dedos: new Map() }); }
    pararCena = desligar;

    if (demo) {
      Object.assign(demo, {
        estado: () => ({ etapa, receita, massa, slime: { ...slime }, enfeites: sl.contarEnfeites(enfeites), brinc: { ...brinc }, bolhas: bolhas.length, n: m?.n ?? 0, ligacoes: m?.nl ?? 0, pedacos: m ? F.pedacosGrandes(m, 6) : 0, escuro: escuro() }),
        quadros: () => medidas.splice(0),
        custos: () => custos.splice(0),
        geometria: () => {
          const r = cv.getBoundingClientRect();
          const [cx, cy] = m && m.n ? F.centro(m) : [W / 2, H / 2];
          return { x: r.left, y: r.top, W, H, tigela, cx, cy, R0 };
        },
        // bolhas na tela, para o teste estourar
        bolhas: () => { const r = cv.getBoundingClientRect(); return bolhas.filter((b) => b.t > 0.8).map((b) => ({ x: r.left + m.x[b.i] + b.dx, y: r.top + m.y[b.i] + b.dy })); },
        novaBolha: () => novaBolha(Math.floor(Math.random() * m.n), 8),
      });
    }

    // começa
    if (etapa === 'tigela') {
      prepararTigela();
      controlesTigela();
      textoDica(textoReceita());
      if (f) ctl.status(`Encomenda ${f.n}: ${f.cliente.nome}`); else ctl.status('Mãos à obra!');
      if (f?.emprestado && !sl.temTipo(dados(), tipo)) setTimeout(() => vivo() && textoDica(`${f.cliente.nome} trouxe o ingrediente especial do ${T.nome.toLowerCase()}! ✨ ${textoReceita()}`), 50);
    } else {
      massaDaMesa();
      espalharEnfeites(slimeInicial?.enfeites);
      if (etapa === 'decorar') controlesDecorar(); else comecarBrincar();
      ctl.status(f ? `Encomenda ${f.n}` : 'Hora de brincar!');
    }
    desenharTitulo();
    raf = requestAnimationFrame(laco);
  }

  // ---------- desenho do topo ----------
  function heroiSvg() {
    return `<svg viewBox="0 0 320 150" role="img" aria-label="Laboratório de slime com tigela, frascos e um slime sorridente">
      <defs>
        <linearGradient id="sh-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--slime-fundo1)"/><stop offset="1" stop-color="var(--slime-fundo2)"/></linearGradient>
        <radialGradient id="sh-s" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="#b8f5d2"/><stop offset=".7" stop-color="#4fd69a"/><stop offset="1" stop-color="#2fae74"/></radialGradient>
        <radialGradient id="sh-r" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".25" stop-color="#ffc6e2"/><stop offset="1" stop-color="#ff6fae"/></radialGradient>
        <linearGradient id="sh-t" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffc6e2"/></linearGradient>
      </defs>
      <rect width="320" height="150" fill="url(#sh-f)"/>
      <g opacity=".55" fill="#fff"><circle cx="24" cy="22" r="6"/><circle cx="298" cy="30" r="8"/><circle cx="270" cy="12" r="3"/><circle cx="60" cy="48" r="3"/><circle cx="210" cy="20" r="4"/></g>
      <rect x="0" y="118" width="320" height="32" fill="var(--slime-mesa)"/>
      <g transform="translate(22 66)"><path d="M6 14h24v34a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6Z" fill="#f4f1ea" stroke="#d8cfe8" stroke-width="1.5"/><path d="M11 6h14l3 8H8Z" fill="#ff8cc6"/><rect x="9" y="26" width="18" height="12" rx="2" fill="#fff"/><text x="18" y="34.5" font-size="6.5" font-weight="800" text-anchor="middle" fill="#e04a8f">COLA</text></g>
      <g transform="translate(58 82)"><path d="M6 10h12v22a6 6 0 0 1-12 0Z" fill="#8fd0ff" stroke="#4a9ad6" stroke-width="1.5"/><rect x="8" y="2" width="8" height="9" rx="2" fill="#4a9ad6"/><path d="M12 36c-2 3-2 5 0 5s2-2 0-5Z" fill="#8fd0ff"/></g>
      <g transform="translate(250 70)"><rect x="4" y="12" width="20" height="36" rx="5" fill="#7fc3ff"/><rect x="4" y="24" width="20" height="10" fill="#fff" opacity=".85"/><rect x="9" y="4" width="10" height="9" rx="2" fill="#e8eef6"/><circle cx="30" cy="6" r="4" fill="#fff"/><circle cx="36" cy="12" r="3" fill="#fff"/></g>
      <g transform="translate(286 92)"><path d="M2 8h18v20a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4Z" fill="#fff" stroke="#cfc4ea" stroke-width="1.2"/><rect x="0" y="3" width="22" height="6" rx="2" fill="#b084ff"/><path d="M5 22c2-4 5-5 6-5s4 1 6 5v4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z" fill="url(#sh-r)"/></g>
      <ellipse cx="160" cy="128" rx="78" ry="12" fill="rgba(80,50,120,.15)"/>
      <path d="M86 92h148c0 22-30 38-74 38s-74-16-74-38Z" fill="url(#sh-t)" stroke="#f3a6c8" stroke-width="2"/>
      <ellipse cx="160" cy="92" rx="74" ry="14" fill="#f3a6c8"/>
      <ellipse cx="160" cy="93" rx="68" ry="11" fill="#fff6fb"/>
      <g class="slime-heroi-massa">
        <path d="M106 92c0-24 22-42 54-42s54 18 54 42c0 6-6 8-12 8-4 0-5 8-11 8s-6-7-11-7-6 10-12 10-6-9-11-9-7 6-12 6-6-8-12-8c-10 0-27-2-27-8Z" fill="url(#sh-s)"/>
        <ellipse cx="141" cy="74" rx="5" ry="6.5" fill="#1f3a2c"/><ellipse cx="179" cy="74" rx="5" ry="6.5" fill="#1f3a2c"/>
        <circle cx="139.5" cy="71.5" r="2" fill="#fff"/><circle cx="177.5" cy="71.5" r="2" fill="#fff"/>
        <path d="M152 84q8 7 16 0" stroke="#1f3a2c" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <ellipse cx="128" cy="83" rx="7" ry="4" fill="#ff7ab8" opacity=".45"/><ellipse cx="192" cy="83" rx="7" ry="4" fill="#ff7ab8" opacity=".45"/>
        <ellipse cx="132" cy="60" rx="10" ry="5" fill="#fff" opacity=".75" transform="rotate(-25 132 60)"/>
        <circle cx="196" cy="64" r="4" fill="#fff" opacity=".6" stroke="#fff"/><circle cx="120" cy="80" r="2.5" fill="#fff" opacity=".6"/>
        <path d="M168 58l2 4 4.4.6-3.2 3 .8 4.4-4-2.1-4 2.1.8-4.4-3.2-3 4.4-.6z" fill="#ffd23f"/>
      </g>
      <text x="160" y="26" text-anchor="middle" class="slime-heroi-titulo">Laboratório de Slime</text>
    </svg>`;
  }

  // ---------- começo ----------
  menu();
  return { reiniciar: () => menu() };
}
