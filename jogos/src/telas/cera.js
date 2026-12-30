// Tela do Squishy de Cera: escolher o squishy, mergulhar nas panelinhas de cera derretida
// (camada por camada), esfriar soprando e apertar para a casca rachar e descascar em lascas.
// Modos Livre e Encomendas (mapa de 30 fases), estante com as fotos e loja com as moedas do app.
import * as voz from '../voz.js';
import * as F from '../falas.js';
import { el, MOEDA } from '../comum.js';
import { prefs, guardar } from '../dados.js';
import * as cr from '../cera.js';
import * as arte from './cera-arte.js';
import { somCera, vibrar } from './cera-som.js';

export const INFO = {
  id: 'cera',
  nome: 'Squishy de Cera',
  descricao: 'Mergulhe squishies na cera colorida e aperte para descascar',
  solo: true,
  semNivel: true,
  rotuloNovo: 'Voltar ao começo do jogo',
  regras: [
    'Escolha um squishy e mergulhe ele nas panelinhas de cera derretida: arraste o squishy para dentro da panela, ou segure o dedo na panela. Quanto mais tempo lá dentro, mais grossa fica a camada.',
    'Troque de cor e mergulhe de novo para fazer até 8 camadas. Mergulhe só um pouquinho para pintar a metade de baixo, use ↘️ Inclinado ou ➡️ De lado para pintar de lado e 🔄 Girando para fazer só uma borda. Assim saem degradês e listras. Errou? ↩️ Desfaz a última camada.',
    'Ao sair da panela, a cera escorre e pinga. Quando terminar, toque em ❄️ Esfriar e toque na tela para soprar: a cera endurece e fica fosca. Dá para guardar uma foto na 🧸 Estante antes de descascar.',
    'Agora é a melhor parte: aperte o squishy! Onde você aperta, a casca racha; segurando mais tempo, a rachadura cresce e sai uma lasca maior. Arrastar o dedo faz uma rachadura comprida. Nas lascas dá para ver as camadas por dentro.',
    'Pontos: cada camada, cada cor diferente, a grossura da casca, cada lasca, a lasca bem grande (descascada perfeita!) e os combos: arco-íris em ordem, todas as cores diferentes, ceras com brilho, degradê e oito camadas.',
    'Encomendas: 30 pedidos dos bichinhos da vila. Faça as camadas na ordem pedida (de dentro para fora). Estrelas: 1 pelo pedido certo, 1 pela meta de pontos e 1 pelo desafio. Na primeira vez, cada estrela vale 10 moedas ' + MOEDA + '; jogando de novo, cada estrela nova vale 5.',
    'Na 🛍️ Loja, as moedas do app compram squishies novos e ceras especiais: glitter, perolada, neon, a que brilha no escuro (apague a luz com 🌙 para ver) e arco-íris.',
    'Na vida real, cera quente é só com um adulto por perto! Aqui no jogo a cera não queima ninguém. 🕯️',
  ],
};

export const ICONE = arte.ICONE;

const dadosDe = () => cr.normalizarDados(prefs.cera);
export function resumo() {
  const d = dadosDe();
  const est = cr.totalEstrelas(d);
  return {
    cartao: d.criados ? `<b>${d.criados}</b> ${d.criados === 1 ? 'squishy' : 'squishies'} · ${est} ★` : 'Nenhum squishy ainda',
    placar: `<span class="lado"><span class="avatar voce">🕯️</span>Squishies <span class="num">${d.criados}</span></span><span class="x">·</span><span class="lado">Estrelas <span class="num">${est}/${cr.TOTAL_FASES * 3}</span></span>`,
    painel: { valor: `${d.criados}`, rotulo: d.criados === 1 ? 'squishy descascado' : 'squishies descascados', sub: `${est} de ${cr.TOTAL_FASES * 3} estrelas nas encomendas` },
  };
}

const fmt = (n) => n.toLocaleString('pt-BR');
const MODOS = [
  { id: 'reto', icone: '⬇️', nome: 'Reto', a: 0 },
  { id: 'inclinado', icone: '↘️', nome: 'Inclinado', a: 45 },
  { id: 'lado', icone: '➡️', nome: 'De lado', a: 90 },
  { id: 'girar', icone: '🔄', nome: 'Girando', girar: true },
];
const ICONE_MODO = { metade: '½', lado: '↘', borda: '◯' };

// camadas "de vitrine" para mostrar um pedido pronto
function camadasDoPedido(fase) {
  const fm = cr.forma(fase.s);
  return fase.pedido.map((p) => {
    if (p.modo === 'borda') return { c: p.c, e: 0.04, m: 'g', r: 0.62 };
    if (p.modo === 'metade') { const { M, m } = cr.extensao(fm, [0, 1]); return { c: p.c, e: 0.04, m: 'p', a: 0, h: M - (M - m) * 0.5 }; }
    if (p.modo === 'lado') return { c: p.c, e: 0.04, m: 'p', a: 90, h: 0.05 };
    return { c: p.c, e: 0.04, m: 'p', a: 0, h: -9 };
  });
}

function ponto(ev, cv) {
  const r = cv.getBoundingClientRect();
  return { x: ev.clientX - r.left, y: ev.clientY - r.top };
}

export function montar(area, ctl) {
  const raiz = el('div', 'cera');
  area.append(raiz);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pararCena = null;
  const demo = new URLSearchParams(location.search).has('demo') ? {} : null;
  if (demo) window.ceraDemo = demo;

  const dados = () => (prefs.cera = cr.normalizarDados(prefs.cera));
  const moedas = () => prefs.carteira?.moedas ?? 0;
  const salvoBom = () => {
    const s = ctl.salvo();
    const c = s && cr.criacaoValida(s.criacao);
    if (!c || !c.camadas.length) return null;
    if (s.modo === 'encomenda' && !cr.fasePorNumero(s.fase)) return null;
    return { modo: s.modo === 'encomenda' ? 'encomenda' : 'livre', fase: s.fase, criacao: c };
  };

  // o botão do app ("Voltar ao começo do jogo") não faz nada no menu: some só nele
  const acoesApp = () => area.parentElement?.querySelector(':scope > .acoes');
  function limpar(noMenu = false) {
    pararCena?.();
    pararCena = null;
    raiz.replaceChildren();
    raiz.className = 'cera';
    const a = acoesApp(); if (a) a.hidden = noMenu;
  }

  function barra(titulo, voltar) {
    const b = el('div', 'cera-barra');
    const v = el('button', 'cera-voltar', '‹ Voltar');
    v.onclick = () => { ctl.som('clique'); voltar(); };
    b.append(v, el('h3', '', titulo), el('span', 'cera-moedas', `${MOEDA} <b>${fmt(moedas())}</b>`));
    return b;
  }

  // pergunta dentro do jogo (sem a janelinha do navegador)
  function pergunta(texto, sim, nao = 'Agora não') {
    return new Promise((ok) => {
      const fundo = el('div', 'cera-pergunta');
      const caixa = el('div', 'cera-pergunta-caixa', `<p>${texto}</p>`);
      const acoes = el('div', 'cera-pergunta-acoes');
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

  async function oferecerCompra(tipo, id) {
    const item = tipo === 'squishy' ? cr.squishyPorId(id) : cr.ceraPorId(id);
    if (moedas() < item.preco) {
      ctl.som('erro');
      await pergunta(`${item.nome} custa ${MOEDA} ${item.preco}. Você tem ${fmt(moedas())}: faltam ${item.preco - moedas()} moedas. Ganhe moedas nas encomendas e nos outros jogos!`, '', 'Entendi');
      return false;
    }
    if (!(await pergunta(`Comprar <b>${item.nome}</b> por ${MOEDA} ${item.preco}?`, 'Comprar'))) return false;
    const r = cr.comprar(prefs.carteira, dados(), tipo, id);
    if (r.erro) { ctl.som('erro'); ctl.status(r.erro); return false; }
    prefs.carteira = r.carteira; prefs.cera = r.dados; guardar();
    ctl.som('moeda');
    ctl.status(`${item.nome} é seu! 🎉`);
    return true;
  }

  // ---------- Começo ----------
  function menu() {
    limpar(true);
    ctl.status('');
    const d = dados();
    const est = cr.totalEstrelas(d);
    raiz.append(el('div', 'cera-heroi', heroiSvg()));
    raiz.append(el('div', 'cera-carteira', `<span>${MOEDA} <b>${fmt(moedas())}</b> moedas</span><span>⭐ <b>${est}</b> de ${cr.TOTAL_FASES * 3}</span><span>🧸 <b>${d.estante.length}</b> na estante</span>`));
    const s = salvoBom();
    if (s) {
      const b = el('button', 'cera-continuar', `<span class="mini"></span><span><strong>Continuar o squishy</strong><small>${s.modo === 'encomenda' ? `Encomenda ${s.fase}` : 'Modo livre'} · ${s.criacao.camadas.length} ${s.criacao.camadas.length === 1 ? 'camada' : 'camadas'}</small></span><span class="seta">▶</span>`);
      b.querySelector('.mini').append(arte.miniatura(s.criacao.s, s.criacao.camadas, 48));
      b.onclick = () => { ctl.som('clique'); oficina(s); };
      raiz.append(b);
    }
    const grade = el('div', 'cera-menu');
    const itens = [
      ['livre', '🎨', 'Modo Livre', 'Crie e descasque à vontade', () => escolherSquishy()],
      ['encomendas', '📦', 'Encomendas', `Fase ${cr.proximaFase(d)} · ${est} ★`, () => mapa()],
      ['estante', '🧸', 'Estante', d.estante.length ? `${d.estante.length} ${d.estante.length === 1 ? 'squishy guardado' : 'squishies guardados'}` : 'Suas fotos de squishies', () => estante()],
      ['loja', '🛍️', 'Loja', 'Squishies e ceras especiais', () => loja()],
    ];
    for (const [id, ic, nome, sub, acao] of itens) {
      const b = el('button', `cera-menu-item cera-menu-${id}`, `<span class="ic">${ic}</span><strong>${nome}</strong><small>${sub}</small>`);
      b.onclick = () => { ctl.som('clique'); acao(); };
      grade.append(b);
    }
    raiz.append(grade);
    raiz.append(el('p', 'cera-aviso', '🕯️ Na vida real, cera quente é só com um adulto por perto!'));
  }

  // ---------- Escolher o squishy ----------
  function escolherSquishy() {
    limpar();
    ctl.status('Escolha o seu squishy');
    raiz.append(barra('Escolha o squishy', menu));
    const grade = el('div', 'cera-squishies');
    const d = dados();
    for (const s of cr.SQUISHIES) {
      const tem = cr.temSquishy(d, s.id);
      const b = el('button', `cera-sq${tem ? '' : ' trancado'}${d.ultimo === s.id ? ' ultimo' : ''}`, `<span class="img"></span><strong>${s.nome}</strong>${tem ? '' : `<small>🔒 ${MOEDA} ${s.preco}</small>`}`);
      b.querySelector('.img').append(arte.miniatura(s.id, [], 76));
      b.setAttribute('aria-label', tem ? s.nome : `${s.nome}, custa ${s.preco} moedas`);
      b.onclick = async () => {
        ctl.som('clique');
        if (!tem && !(await oferecerCompra('squishy', s.id))) return;
        prefs.cera = { ...dados(), ultimo: s.id }; guardar();
        oficina({ modo: 'livre', criacao: cr.novaCriacao(s.id) });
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
    const secao = (titulo, itens, tipo, prev) => {
      raiz.append(el('p', 'cera-rotulo', titulo));
      const lst = el('div', 'cera-loja');
      for (const it of itens.filter((x) => x.preco > 0)) {
        const tem = tipo === 'squishy' ? cr.temSquishy(d, it.id) : cr.temCera(d, it.id);
        const linha = el('div', `cera-item${tem ? ' tem' : ''}`, `<span class="prev"></span><span class="txt"><b>${it.nome}</b><small>${tipo === 'squishy' ? 'Squishy' : ({ glitter: 'Cera com glitter', perola: 'Cera perolada', neon: 'Cera neon', brilha: 'Brilha no escuro', arcoiris: 'Todas as cores' }[it.efeito] ?? 'Cera de cor nova')}</small></span>`);
        const p = linha.querySelector('.prev');
        if (tipo === 'squishy') p.append(arte.miniatura(it.id, [], 44)); else p.innerHTML = prev(it.id);
        const bt = el('button', tem ? 'botao secundario pequeno' : 'botao pequeno', tem ? '✓ Seu' : `${MOEDA} ${it.preco}`);
        bt.disabled = tem;
        bt.setAttribute('aria-label', tem ? `${it.nome}: já é seu` : `Comprar ${it.nome} por ${it.preco} moedas`);
        bt.onclick = async () => { if (await oferecerCompra(tipo, it.id)) loja(); };
        linha.append(bt);
        lst.append(linha);
      }
      raiz.append(lst);
    };
    secao('Squishies', cr.SQUISHIES, 'squishy');
    secao('Ceras especiais', cr.CERAS, 'cera', arte.panelaSvg);
    raiz.append(el('p', 'cera-aviso', 'As moedas ' + MOEDA + ' são as mesmas dos outros jogos: ganhe nas encomendas, na Pescaria, na Corrida…'));
  }

  // ---------- Estante ----------
  function estante() {
    limpar();
    ctl.status('');
    raiz.append(barra('Estante', menu));
    const d = dados();
    if (!d.estante.length) {
      raiz.append(el('p', 'cera-vazio', 'A estante está vazia. Depois de esfriar um squishy, toque em 📸 Foto para a estante.'));
      return;
    }
    const prat = el('div', 'cera-estante');
    for (const item of [...d.estante].reverse()) {
      const b = el('button', 'cera-foto');
      b.append(arte.miniatura(item.s, item.camadas, 74));
      b.setAttribute('aria-label', `${cr.squishyPorId(item.s).nome} com ${item.camadas.length} camadas`);
      b.onclick = () => { ctl.som('clique'); detalheDaEstante(item); };
      prat.append(b);
    }
    raiz.append(prat);
  }

  async function detalheDaEstante(item) {
    const fundo = el('div', 'cera-pergunta');
    const caixa = el('div', 'cera-pergunta-caixa cera-detalhe');
    const quando = item.t ? new Date(item.t).toLocaleDateString('pt-BR') : '';
    caixa.append(arte.miniatura(item.s, item.camadas, 170));
    caixa.append(el('p', '', `<b>${cr.squishyPorId(item.s).nome}</b> · ${item.camadas.length} ${item.camadas.length === 1 ? 'camada' : 'camadas'}${quando ? ` · ${quando}` : ''}`));
    caixa.append(el('div', 'cera-chips', item.camadas.map((c) => `<i style="--c:${cr.ceraPorId(c.c).cor}" title="${cr.ceraPorId(c.c).nome}"></i>`).join('')));
    const acoes = el('div', 'cera-pergunta-acoes coluna');
    const bd = el('button', 'botao', '✋ Descascar uma cópia');
    const ba = el('button', 'botao secundario', '🗑️ Tirar da estante');
    const bf = el('button', 'botao secundario', 'Fechar');
    bd.onclick = () => { fundo.remove(); oficina({ modo: 'livre', criacao: { s: item.s, camadas: item.camadas }, etapa: 'esfriar', copia: true }); };
    ba.onclick = () => { prefs.cera = cr.apagarDaEstante(dados(), item.t); guardar(); fundo.remove(); ctl.som('clique'); estante(); };
    bf.onclick = () => fundo.remove();
    acoes.append(bd, ba, bf);
    caixa.append(acoes);
    fundo.append(caixa);
    raiz.append(fundo);
  }

  // ---------- Mapa das encomendas ----------
  function mapa(foco = null, abrirPedido = false) {
    limpar();
    ctl.status('');
    raiz.append(barra('Encomendas', menu));
    const d = dados();
    const est = cr.totalEstrelas(d);
    const prox = cr.proximaFase(d);
    raiz.append(el('div', 'cera-carteira', `<span>⭐ <b>${est}</b> de ${cr.TOTAL_FASES * 3}</span><span>Próxima: <b>${prox}</b></span>`));
    const ESP = 86; const TOPO = 70;
    const pos = (n) => ({ x: 50 + Math.sin(n * 0.95) * 30, y: TOPO + (n - 1) * ESP + Math.floor((n - 1) / cr.POR_LUGAR) * 64 });
    const altura = pos(cr.TOTAL_FASES).y + 70;
    const caminho = el('div', 'cera-mapa');
    caminho.style.height = `${altura}px`;
    let html = '';
    cr.LUGARES.forEach((l, k) => {
      const y0 = pos(k * cr.POR_LUGAR + 1).y - 66;
      const y1 = k === cr.LUGARES.length - 1 ? altura : pos((k + 1) * cr.POR_LUGAR + 1).y - 66;
      html += `<div class="cera-regiao" style="top:${y0}px;height:${y1 - y0}px;--c1:${l.cor[0]};--c2:${l.cor[1]}"><span>${l.icone} ${l.nome}</span></div>`;
    });
    const pts = Array.from({ length: cr.TOTAL_FASES }, (_, k) => pos(k + 1));
    html += `<svg class="cera-trilha" viewBox="0 0 100 ${altura}" preserveAspectRatio="none"><path d="M${pts.map((p) => `${p.x} ${p.y}`).join(' L')}" /></svg>`;
    for (const f of cr.FASES) {
      const p = pos(f.n);
      const e = d.fases[f.n] ?? 0;
      const aberta = cr.faseLiberada(d, f.n);
      const estado = !aberta ? 'trancada' : f.n === prox && !e ? 'atual' : e ? 'feita' : 'aberta';
      html += `<button class="cera-fase ${estado}" data-fase="${f.n}" style="left:${p.x}%;top:${p.y}px" aria-label="Encomenda ${f.n}${aberta ? `, ${e} estrelas` : ', trancada'}">
        ${aberta ? `<b>${f.n}</b>` : '🔒'}<span class="cliente">${f.cliente.icone}</span>
        ${aberta ? `<span class="est">${[1, 2, 3].map((k) => `<i class="${k <= e ? 'ok' : ''}">★</i>`).join('')}</span>` : ''}</button>`;
    }
    caminho.innerHTML = html;
    const detalhe = el('div', 'cera-mapa-detalhe');
    detalhe.hidden = true;
    caminho.querySelectorAll('.cera-fase').forEach((b) => {
      b.onclick = () => {
        const n = Number(b.dataset.fase);
        if (!cr.faseLiberada(dados(), n)) { ctl.som('erro'); ctl.status(`Termine a encomenda ${n - 1} para abrir esta.`); return; }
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
    const f = cr.fasePorNumero(n);
    const e = dados().fases[n] ?? 0;
    detalhe.hidden = false;
    detalhe.innerHTML = '';
    const caixa = el('div', 'cera-pedido');
    const topo = el('div', 'cera-pedido-topo', `<span class="cliente">${f.cliente.icone}</span><span><small>Encomenda ${n} · ${cr.LUGARES.find((l) => l.id === f.lugar).nome}</small><b>${f.cliente.nome} pediu:</b></span>`);
    const prev = el('div', 'cera-pedido-prev');
    prev.append(arte.miniatura(f.s, camadasDoPedido(f), 96));
    const txt = el('div', 'cera-pedido-txt', `<p>${cr.textoPedido(f)}</p>${pilha(f.pedido)}`);
    const metas = el('ul', 'cera-metas', `
      <li class="${e >= 1 ? 'ok' : ''}">★ Fazer o pedido certinho</li>
      <li class="${e >= 2 ? 'ok' : ''}">★ Fazer ${f.meta} pontos</li>
      <li class="${e >= 3 ? 'ok' : ''}">★ ${cr.textoDesafio(f.desafio)}</li>`);
    const acoes = el('div', 'cera-pergunta-acoes');
    const fechar = el('button', 'botao secundario', 'Fechar');
    fechar.onclick = () => { detalhe.hidden = true; voz.calar(); };
    const ir = el('button', 'botao', e ? 'Jogar de novo' : 'Começar');
    ir.onclick = () => { ctl.som('clique'); ctl.apagar(); oficina({ modo: 'encomenda', fase: n, criacao: cr.novaCriacao(f.s) }); };
    acoes.append(fechar, ir);
    caixa.append(topo, el('div', 'cera-pedido-meio'), metas, acoes);
    caixa.querySelector('.cera-pedido-meio').append(prev, txt);
    detalhe.append(caixa); voz.contar(F.encomenda(cr.textoPedido(f)));
    ir.focus({ preventScroll: true });
  }

  // a pilha de camadas de um pedido: bolinhas de cor, de dentro para fora
  function pilha(pedido, estados = null) {
    return `<div class="cera-pilha" aria-label="Camadas pedidas">${pedido.map((p, k) => {
      const c = cr.ceraPorId(p.c);
      const st = estados ? estados[k] : '';
      return `<span class="cam ${st}" title="${c.nome}${p.modo ? ` (${cr.NOMES_MODO[p.modo]})` : ''}"><i style="--c:${c.cor}" class="${c.efeito ?? ''}"></i>${p.modo ? `<em>${ICONE_MODO[p.modo]}</em>` : ''}${st === 'ok' ? '<b>✓</b>' : st === 'errada' ? '<b>✗</b>' : ''}</span>`;
    }).join('<span class="seta">›</span>')}</div>`;
  }

  // ---------- A oficina: mergulhar, esfriar, apertar ----------
  function oficina({ modo, fase = null, criacao, etapa: etapaInicial = 'mergulho', copia = false }) {
    limpar();
    raiz.classList.add('cera-jogando');
    const f = modo === 'encomenda' ? cr.fasePorNumero(fase) : null;
    let cri = { s: criacao.s, camadas: [...criacao.camadas] };
    const fm = cr.forma(cri.s);

    // DOM
    const topo = el('div', 'cera-barra');
    const voltar = el('button', 'cera-voltar', '‹ Voltar');
    const titulo = el('div', 'cera-titulo');
    const luz = el('button', 'cera-luz', '🌙');
    luz.setAttribute('aria-label', 'Apagar a luz');
    luz.setAttribute('aria-pressed', 'false');
    topo.append(voltar, titulo, luz);
    const palco = el('div', 'cera-palco');
    const cv = el('canvas', 'cera-canvas');
    cv.setAttribute('role', 'application');
    cv.setAttribute('aria-label', 'Squishy. Arraste para a panela para mergulhar; depois aperte para descascar.');
    const dica = el('div', 'cera-dica');
    const cartao = el('div', 'cera-cartao');
    cartao.hidden = true;
    palco.append(cv, dica, cartao);
    const controles = el('div', 'cera-controles');
    raiz.append(topo, palco, controles);
    const ctx = cv.getContext('2d');

    let W = 0; let H = 0; let dpr = 1;
    let cores = {};
    function lerCores() {
      const s = getComputedStyle(raiz);
      cores = { f1: s.getPropertyValue('--cera-fundo1').trim() || '#ffeef6', f2: s.getPropertyValue('--cera-fundo2').trim() || '#efe6ff', mesa: s.getPropertyValue('--cera-mesa').trim() || '#f6d9c0', mesa2: s.getPropertyValue('--cera-mesa2').trim() || '#e9bf9c' };
    }
    function medir() {
      const largura = palco.clientWidth || 360;
      // o palco ocupa o que sobra da tela, deixando lugar para os botões embaixo
      const topo = palco.getBoundingClientRect().top + scrollY;
      const alto = Math.round(Math.max(260, Math.min(largura * 1.12, innerHeight - topo - 250, 600)));
      dpr = Math.min(2, devicePixelRatio || 1);
      W = largura; H = alto;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.height = `${H}px`;
      lerCores();
    }
    medir();
    // em tela baixa (celular deitado), traz o palco para a vista
    if (innerHeight < 560) requestAnimationFrame(() => palco.scrollIntoView({ block: 'start', behavior: calmo ? 'instant' : 'smooth' }));

    // estado geral
    let etapa = etapaInicial;
    let escuro = false;
    const T = () => cr.espessuraTotal(cri.camadas);
    const R = () => Math.min(W * 0.21, H * 0.19);
    const ys = () => H * 0.63; // superfície da cera
    const potRx = () => Math.min(W * 0.42, R() * 2.7 + 16);
    let sy = 0; let alvoY = 0; let ang = 0; let giro = 0;
    let modoM = MODOS[0];
    let panela = (f ? f.panelas[0] : cr.CERAS.find((c) => cr.temCera(dados(), c.id)).id);
    let estados = cri.camadas.map(() => ({ molhada: 0, pingo: 1 }));
    let mergulho = null; // { t, hMin, rMin }
    let arrasto = null;
    let potOff = 0;
    let esf = 0; // esfriar 0..1
    let durinho = false;
    const parts = { vapor: [], bolhas: [], ondas: [], gotas: [], vento: [], migalhas: [], brilhos: [] };
    let relogio = 0;
    let tVapor = 0; let tBolha = 0;

    const cy0 = () => ys() - R() * (1 + T()) - 22;
    sy = alvoY = cy0();
    if (etapa !== 'mergulho') { sy = alvoY = H * 0.44; potOff = H; }

    function salvar() {
      if (copia) return;
      if (cri.camadas.length) ctl.salvar({ modo, fase, criacao: cri }); else ctl.apagar();
    }

    // ---------- título, dica e botões de cada etapa ----------
    function desenharTitulo() {
      if (f) {
        const conf = cr.conferirPedido(f, cri);
        const sts = f.pedido.map((_, k) => (k === cri.camadas.length ? 'atual' : conf.itens[k] === 'falta' ? '' : conf.itens[k]));
        titulo.innerHTML = `<span class="cliente">${f.cliente.icone}</span>${pilha(f.pedido, sts)}${conf.sobra ? `<span class="sobra">+${conf.sobra}</span>` : ''}`;
        titulo.setAttribute('aria-label', `Encomenda ${f.n}: ${cr.textoPedido(f)}`);
      } else {
        titulo.innerHTML = `<b>${cr.squishyPorId(cri.s).nome}</b><small>${cri.camadas.length} de ${cr.MAX_CAMADAS} camadas</small>`;
      }
    }
    // a dica some sozinha depois de uns segundos, para não esconder o squishy
    let tDica = 0;
    const textoDica = (t, ms = 5000) => {
      dica.textContent = t; dica.hidden = !t;
      clearTimeout(tDica);
      if (t && ms) tDica = setTimeout(() => { dica.hidden = true; }, ms);
    };

    function controlesMergulho() {
      controles.innerHTML = '';
      const modos = el('div', 'cera-modos');
      modos.setAttribute('role', 'group'); modos.setAttribute('aria-label', 'Jeito de mergulhar');
      for (const m of MODOS) {
        const b = el('button', '', `<span>${m.icone}</span>${m.nome}`);
        b.setAttribute('aria-pressed', String(m === modoM));
        b.onclick = () => { modoM = m; ctl.som('clique'); for (const o of modos.children) o.setAttribute('aria-pressed', String(o === b)); };
        modos.append(b);
      }
      const pans = el('div', 'cera-panelas');
      pans.setAttribute('role', 'group'); pans.setAttribute('aria-label', 'Panelas de cera');
      const lista = f ? f.panelas.map(cr.ceraPorId) : cr.CERAS;
      const d = dados();
      for (const c of lista) {
        const tem = f || cr.temCera(d, c.id);
        const b = el('button', `cera-panela${tem ? '' : ' trancada'}`, `${arte.panelaSvg(c.id)}<span>${c.nome}</span>${tem ? '' : `<small>🔒 ${c.preco}</small>`}`);
        b.setAttribute('aria-pressed', String(c.id === panela));
        b.setAttribute('aria-label', tem ? `Cera ${c.nome}` : `Cera ${c.nome}, custa ${c.preco} moedas`);
        b.dataset.cera = c.id;
        b.onclick = async () => {
          if (!tem) { if (await oferecerCompra('cera', c.id)) { panela = c.id; controlesMergulho(); } return; }
          panela = c.id; ctl.som('clique'); somCera('bolha');
          for (const o of pans.children) o.setAttribute('aria-pressed', String(o === b));
        };
        pans.append(b);
      }
      const acoes = el('div', 'cera-acoes');
      const desf = el('button', 'botao secundario', '↩️ Desfazer');
      desf.disabled = !cri.camadas.length;
      desf.onclick = () => {
        if (!cri.camadas.length) return;
        cri = cr.desfazer(cri); estados.pop(); ctl.som('clique'); salvar(); desenharTitulo(); controlesMergulho();
        textoDica(cri.camadas.length ? `Pronto, voltou para ${cri.camadas.length} ${cri.camadas.length === 1 ? 'camada' : 'camadas'}.` : 'Sem camadas. Mergulhe na cera!');
      };
      const pronto = el('button', 'botao', '❄️ Esfriar');
      pronto.disabled = !cri.camadas.length;
      pronto.onclick = () => {
        if (f) {
          const conf = cr.conferirPedido(f, cri);
          if (!conf.certo) {
            ctl.som('erro');
            const k = conf.itens.findIndex((i) => i !== 'ok');
            textoDica(conf.sobra && k < 0 ? `Tem camada a mais! O pedido é de ${f.pedido.length} camadas. Use ↩️ Desfazer.`
              : conf.itens[k] === 'falta' ? `Ainda falta: camada ${k + 1}, ${cr.ceraPorId(f.pedido[k].c).nome.toLowerCase()}${f.pedido[k].modo ? ` (${cr.NOMES_MODO[f.pedido[k].modo]})` : ''}.`
                : `A camada ${k + 1} ficou diferente do pedido: era ${cr.ceraPorId(f.pedido[k].c).nome.toLowerCase()}${f.pedido[k].modo ? ` (${cr.NOMES_MODO[f.pedido[k].modo]})` : ' (inteiro)'}. Use ↩️ Desfazer.`);
            return;
          }
        }
        comecarEsfriar();
      };
      acoes.append(desf, pronto);
      controles.append(modos, pans, acoes);
    }

    function comecarEsfriar() {
      etapa = 'esfriar'; esf = 0; durinho = false; alvoY = H * 0.44; mergulho = null; arrasto = null;
      ctl.som('clique');
      textoDica('Toque na tela para soprar e esfriar mais rápido! 💨');
      controles.innerHTML = '';
      const barraE = el('div', 'cera-esfria', '<span>❄️ Esfriando…</span><span class="cera-barra-prog"><i></i></span>');
      const acoes = el('div', 'cera-acoes');
      const foto = el('button', 'botao secundario', '📸 Foto');
      foto.setAttribute('aria-label', 'Guardar uma foto na estante');
      foto.disabled = copia;
      foto.onclick = () => {
        prefs.cera = cr.guardarNaEstante(dados(), cri, 0); guardar();
        foto.disabled = true; foto.textContent = '✓ Na estante';
        somCera('brilho'); ctl.status('Foto guardada na estante! 🧸');
        flash = 1;
      };
      const apertar = el('button', 'botao', '✋ Apertar!');
      apertar.disabled = true;
      apertar.onclick = () => comecarApertar();
      acoes.append(foto, apertar);
      controles.append(barraE, acoes);
      salvar();
    }
    let flash = 0;

    // ---------- Apertar ----------
    let casca = null; // { claro, escuro, corpo, feliz, placas, pesos, estado, render, C }
    let aperto = null; // { x, y, t, caminho: [[x,y]], raios }
    let sq = 0; let sqAlvo = 0; let sqX = 0;
    let lascas = 0; let maior = 0; let voando = []; let mesa = []; let terminou = false; let restanteFim = 0;

    function comecarApertar() {
      if (etapa === 'apertar') return;
      etapa = 'apertar';
      ctl.som('clique');
      sy = H * 0.44;
      prepararCasca();
      textoDica('Aperte o squishy! Segure mais tempo para uma lasca maior. ✋');
      controles.innerHTML = '';
      const info = el('div', 'cera-info');
      const soltar = el('button', 'botao secundario', '✨ Soltar o resto');
      soltar.hidden = true;
      soltar.onclick = () => terminar();
      controles.append(info, el('div', 'cera-acoes'));
      controles.lastChild.append(soltar);
      atualizarInfo();
    }

    function atualizarInfo() {
      const info = controles.querySelector('.cera-info');
      if (!info || !casca) return;
      const rest = restante();
      info.innerHTML = `<span>🧩 <b>${lascas}</b> ${lascas === 1 ? 'lasca' : 'lascas'}</span><span>✨ <b>${Math.round((1 - rest) * 100)}%</b> descascado</span>${maior >= 0.1 ? `<span>💥 maior: <b>${Math.round(maior * 100)}%</b></span>` : ''}`;
      const soltar = controles.querySelector('.cera-acoes .botao');
      if (soltar) soltar.hidden = !(rest < 0.18 && !terminou);
    }

    const restante = () => casca.placas.reduce((t, p, k) => t + (casca.estado[k] === 'solta' ? 0 : casca.pesos[k]), 0);

    function prepararCasca() {
      const r = R(); const tt = T();
      const ext = 1 + tt + 0.4;
      const C = Math.ceil(2 * ext * r * dpr);
      const novo = () => { const c = document.createElement('canvas'); c.width = c.height = C; const x = c.getContext('2d'); x.translate(C / 2, C / 2); x.scale(dpr, dpr); return [c, x]; };
      const [claro, xc] = novo(); arte.desenharCamadas(xc, cri.s, cri.camadas, r, {});
      const [esc, xe] = novo(); arte.desenharCamadas(xe, cri.s, cri.camadas, r, { escuro: true });
      const [corpo, xb] = novo(); arte.desenharCorpo(xb, cri.s, r, {});
      const [feliz, xf] = novo(); arte.desenharCorpo(xf, cri.s, r, { feliz: true });
      const [corpoE, xbe] = novo(); arte.desenharCorpo(xbe, cri.s, r, { escuro: true });
      const [felizE, xfe] = novo(); arte.desenharCorpo(xfe, cri.s, r, { feliz: true, escuro: true });
      const cx = fm.caixa; const m = tt + 0.28;
      const caixa = { x0: cx.x0 - m, y0: cx.y0 - m, x1: cx.x1 + m, y1: cx.y1 + m };
      const qtd = Math.round(30 + (caixa.x1 - caixa.x0) * (caixa.y1 - caixa.y0) * 6);
      const placas = cr.voronoi(cr.sementes(caixa, qtd), caixa);
      // dentro da casca: alguma camada cobre e o ponto está no squishy engrossado por ela
      let acum = 0; const limites = cri.camadas.map((c) => (acum += c.e));
      const dentro = (x, y) => {
        const dentroCorpo = cr.dentroDoPoligono(fm.pts, x, y);
        const dist = dentroCorpo ? 0 : cr.distanciaAoContorno(fm.pts, x, y);
        return cri.camadas.some((c, k) => dist <= limites[k] && cr.cobre(c, x, y));
      };
      const pesos = cr.pesosDasPlacas(placas, dentro, caixa, 0.035);
      const centros = placas.map((p) => cr.centroide(p.pts));
      casca = { claro, escuro: esc, corpo, feliz, corpoE, felizE, C, placas, pesos, centros, estado: placas.map(() => 'presa'), racha: placas.map(() => 0), render: document.createElement('canvas'), dentro };
      casca.render.width = casca.render.height = C;
      renderCasca();
    }

    // arestas tortinhas (iguais dos dois lados) para as rachaduras
    const tortas = new Map();
    function arestaTorta(a, b, i, j) {
      const chave = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (tortas.has(chave)) { const t = tortas.get(chave); return i < j ? t : [...t].reverse(); }
      let s = (Math.min(i, j) * 131 + Math.max(i, j) * 17) % 997 + 1;
      const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const [p, q] = i < j ? [a, b] : [b, a];
      const nx = -(q[1] - p[1]); const ny = q[0] - p[0];
      const len = Math.hypot(nx, ny) || 1;
      const pts = [p];
      for (let k = 1; k < 4; k++) { const t = k / 4; const o = (rnd() - 0.5) * 0.05; pts.push([p[0] + (q[0] - p[0]) * t + (nx / len) * o, p[1] + (q[1] - p[1]) * t + (ny / len) * o]); }
      pts.push(q);
      tortas.set(chave, pts);
      return i < j ? pts : [...pts].reverse();
    }

    // camadas que cobrem um ponto, de fora para dentro (para pintar as listras do corte)
    function coresNoPonto(x, y) {
      const r = [];
      for (let k = cri.camadas.length - 1; k >= 0; k--) if (cr.cobre(cri.camadas[k], x, y)) r.push(cri.camadas[k]);
      return r.length ? r : [cri.camadas[cri.camadas.length - 1]];
    }

    function listras(x, placa, kPlaca, r, dentroDe) {
      // desenha, para cada aresta do pedaço que encosta num buraco, faixas com as cores das camadas
      const [cx, cy] = casca.centros[kPlaca];
      const cams = coresNoPonto(cx, cy);
      const total = Math.min(9, Math.max(4, cr.espessuraTotal(cams) * r * 1.1));
      for (let a = 0; a < placa.pts.length; a++) {
        const v = placa.arestas[a];
        if (!dentroDe(v)) continue;
        const p = placa.pts[a]; const q = placa.pts[(a + 1) % placa.pts.length];
        const linha = arestaTorta(p, q, kPlaca, v);
        cams.forEach((c, k) => {
          const cera = cr.ceraPorId(c.c);
          x.strokeStyle = escuro && cera.efeito !== 'brilha' ? arte.misturar(cera.cor, '#0c0f26', 0.7) : cera.efeito === 'arcoiris' ? '#ff9a3c' : cera.cor;
          x.lineWidth = (total * 2 * (cams.length - k)) / cams.length;
          x.beginPath(); linha.forEach(([px, py], n) => (n ? x.lineTo(px * r, py * r) : x.moveTo(px * r, py * r))); x.stroke();
        });
        // sombrinha do degrau
        x.strokeStyle = 'rgba(60,20,40,.25)'; x.lineWidth = 1.2;
        x.beginPath(); linha.forEach(([px, py], n) => (n ? x.lineTo(px * r, py * r) : x.moveTo(px * r, py * r))); x.stroke();
      }
    }

    function renderCasca() {
      const { C, placas, estado } = casca;
      const r = R();
      const x = casca.render.getContext('2d');
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, C, C);
      x.translate(C / 2, C / 2); x.scale(dpr, dpr);
      const presas = placas.map((_, k) => k).filter((k) => estado[k] === 'presa');
      if (!presas.length) return;
      x.save();
      x.beginPath();
      for (const k of presas) { const p = placas[k].pts; x.moveTo(p[0][0] * r, p[0][1] * r); for (let i = 1; i < p.length; i++) x.lineTo(p[i][0] * r, p[i][1] * r); x.closePath(); }
      x.clip();
      x.drawImage(escuro ? casca.escuro : casca.claro, -C / 2 / dpr, -C / 2 / dpr, C / dpr, C / dpr);
      x.restore();
      x.lineCap = 'round'; x.lineJoin = 'round';
      // listras das camadas na beirada dos buracos
      for (const k of presas) {
        x.save();
        const p = placas[k].pts;
        x.beginPath(); x.moveTo(p[0][0] * r, p[0][1] * r); for (let i = 1; i < p.length; i++) x.lineTo(p[i][0] * r, p[i][1] * r); x.closePath(); x.clip();
        listras(x, placas[k], k, r, (v) => v >= 0 && estado[v] === 'solta');
        x.restore();
      }
      // rachaduras entre pedaços que ainda estão presos
      for (const k of presas) {
        const pl = placas[k];
        for (let a = 0; a < pl.pts.length; a++) {
          const v = pl.arestas[a];
          if (v < 0 || v < k || estado[v] !== 'presa') continue;
          const forca = Math.max(casca.racha[k], casca.racha[v]);
          if (forca <= 0) continue;
          const linha = arestaTorta(pl.pts[a], pl.pts[(a + 1) % pl.pts.length], k, v);
          for (const [cor, larg, dx] of [['rgba(255,255,255,.55)', 1.6, 0.8], ['rgba(50,20,40,.6)', 1.3, 0]]) {
            x.strokeStyle = cor; x.lineWidth = larg * (0.6 + forca * 0.6);
            x.beginPath(); linha.forEach(([px, py], n) => (n ? x.lineTo(px * r + dx, py * r + dx) : x.moveTo(px * r + dx, py * r + dx))); x.stroke();
          }
        }
      }
      // tudo o que passou da casca (listras e riscos fora da cera) some
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalCompositeOperation = 'destination-in';
      x.drawImage(escuro ? casca.escuro : casca.claro, 0, 0);
      x.globalCompositeOperation = 'source-over';
    }

    // lasca: um canvas pequeno com o pedaço da casca e as camadas na beirada
    function fazerLasca(grupo) {
      const r = R(); const { placas } = casca;
      const noGrupo = new Set(grupo);
      let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
      for (const k of grupo) for (const [px, py] of placas[k].pts) { x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); }
      const pad = 4;
      const w = Math.ceil((x1 - x0) * r * dpr + pad * 2); const h = Math.ceil((y1 - y0) * r * dpr + pad * 2);
      if (w < 2 || h < 2 || w > 4000 || h > 4000) return null;
      const cvs = document.createElement('canvas'); cvs.width = w; cvs.height = h;
      const x = cvs.getContext('2d');
      const ox = pad - x0 * r * dpr; const oy = pad - y0 * r * dpr;
      x.translate(ox, oy); x.scale(dpr, dpr);
      x.save();
      x.beginPath();
      for (const k of grupo) { const p = placas[k].pts; x.moveTo(p[0][0] * r, p[0][1] * r); for (let i = 1; i < p.length; i++) x.lineTo(p[i][0] * r, p[i][1] * r); x.closePath(); }
      x.clip();
      x.drawImage(escuro ? casca.escuro : casca.claro, -casca.C / 2 / dpr, -casca.C / 2 / dpr, casca.C / dpr, casca.C / dpr);
      x.lineCap = 'round'; x.lineJoin = 'round';
      for (const k of grupo) listras(x, placas[k], k, r, (v) => !noGrupo.has(v));
      x.restore();
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalCompositeOperation = 'destination-in';
      x.drawImage(escuro ? casca.escuro : casca.claro, ox - casca.C / 2, oy - casca.C / 2);
      // o verso: a cor da camada de dentro, fosca
      const verso = document.createElement('canvas'); verso.width = w; verso.height = h;
      const v = verso.getContext('2d');
      v.drawImage(cvs, 0, 0);
      v.globalCompositeOperation = 'source-in';
      const dentroCor = cr.ceraPorId(cri.camadas[0].c).cor;
      v.fillStyle = escuro ? arte.misturar(dentroCor, '#0c0f26', 0.7) : arte.escurecer(dentroCor, 0.12); v.fillRect(0, 0, w, h);
      v.globalCompositeOperation = 'source-over';
      v.fillStyle = 'rgba(255,255,255,.18)'; v.fillRect(0, 0, w, h * 0.4);
      v.globalCompositeOperation = 'destination-in'; v.drawImage(cvs, 0, 0);
      const peso = grupo.reduce((t, k) => t + casca.pesos[k], 0);
      return { cvs, verso, w: w / dpr, h: h / dpr, ox: ox / dpr, oy: oy / dpr, peso };
    }

    function soltarGrupo(grupo, conta = true) {
      const { placas, estado } = casca;
      // placas vazias (só fora da casca) vizinhas vão junto, para não sobrar pedacinho solto
      const g = new Set(grupo);
      for (const k of grupo) for (const v of placas[k].vizinhos) if (estado[v] === 'presa' && casca.pesos[v] < 0.002) g.add(v);
      const lista = [...g];
      const l = fazerLasca(lista);
      for (const k of lista) { estado[k] = 'solta'; casca.racha[k] = 0; }
      for (const k of lista) for (const v of placas[k].vizinhos) if (estado[v] === 'presa') casca.racha[v] = Math.max(casca.racha[v], 0.35);
      if (!l || l.peso < 0.0005) return 0;
      const r = R();
      const [cxl, cyl] = cr.centroide(lista.flatMap((k) => placas[k].pts));
      const dir = Math.atan2(cyl, cxl);
      voando.push({
        ...l,
        x: W / 2 + sqX, y: sy, // posição do centro do squishy (a lasca é desenhada no mesmo sistema)
        dx: 0, dy: 0,
        vx: Math.cos(dir) * (70 + Math.random() * 110), vy: -140 - Math.random() * 120 + Math.sin(dir) * 40,
        rot: 0, vr: (Math.random() - 0.5) * 7, giro: 0, vg: (2 + Math.random() * 5) * (Math.random() < 0.5 ? -1 : 1),
        chao: H - 14 - Math.random() * H * 0.1, pousou: false, quica: 0,
        // o ponto de giro é o centro da lasca, em coordenadas do squishy
        px: cxl * r, py: cyl * r,
      });
      if (!calmo) for (let k = 0; k < 6 + l.peso * 60; k++) {
        const cera = cr.ceraPorId(cri.camadas[Math.floor(Math.random() * cri.camadas.length)].c);
        parts.migalhas.push({ x: W / 2 + cxl * r, y: sy + cyl * r, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 220, cor: cera.cor, t: 0, s: 1.5 + Math.random() * 2.5 });
      }
      if (conta) { lascas++; maior = Math.max(maior, l.peso); }
      return l.peso;
    }

    function terminar() {
      if (terminou) return;
      terminou = true;
      restanteFim = restante();
      const { estado } = casca;
      const presas = casca.placas.map((_, k) => k).filter((k) => estado[k] === 'presa');
      for (const g of cr.gruposLigados(casca.placas, presas)) soltarGrupo(g, false);
      renderCasca();
      somCera('crocante', 0.4);
      setTimeout(() => { if (vivo()) somCera('pronto'); }, 500);
      for (let k = 0; k < (calmo ? 4 : 18); k++) parts.brilhos.push({ x: W / 2 + (Math.random() - 0.5) * R() * 2.4, y: sy + (Math.random() - 0.5) * R() * 2.2, t: -Math.random() * 0.6 });
      atualizarInfo();
      setTimeout(() => { if (vivo()) resultado(); }, 1300);
    }

    function resultado() {
      etapa = 'fim';
      textoDica('');
      const res = { lascas, maior, descascado: Math.max(0, 1 - restanteFim) };
      const p = cr.pontuar({ camadas: cri.camadas, ...res });
      const d = dados();
      cartao.innerHTML = '';
      const caixa = el('div', 'cera-cartao-caixa');
      let botoes = [];
      if (f) {
        const r = cr.estrelasDaEncomenda(f, cri, res);
        const reg = cr.registrarFase(d, f.n, r.estrelas);
        prefs.cera = { ...reg.dados, criados: reg.dados.criados + 1, recorde: Math.max(reg.dados.recorde, p.total) };
        if (reg.moedas) prefs.carteira = { ...prefs.carteira, moedas: moedas() + reg.moedas };
        guardar();
        caixa.innerHTML = `<p class="cliente-grande">${f.cliente.icone}</p><strong>${r.estrelas ? `${f.cliente.nome} amou! 💖` : 'Quase!'}</strong>
          <p class="cera-estrelas">${[1, 2, 3].map((k) => `<i class="${k <= r.estrelas ? 'ok' : ''}">★</i>`).join('')}</p>
          <p class="cera-pontos"><b>${fmt(p.total)}</b> pontos</p>
          <ul class="cera-metas">
            <li class="ok">★ Pedido certinho</li>
            <li class="${r.meta ? 'ok' : ''}">★ ${f.meta} pontos</li>
            <li class="${r.desafio ? 'ok' : ''}">★ ${cr.textoDesafio(f.desafio)}</li></ul>
          ${reg.moedas ? `<p class="cera-ganho">+${reg.moedas} ${MOEDA}</p>` : reg.antes >= 3 ? '<p class="cera-pequeno">Você já tinha as 3 estrelas aqui.</p>' : reg.antes ? `<p class="cera-pequeno">Faça mais de ${reg.antes} ${reg.antes === 1 ? 'estrela' : 'estrelas'} para ganhar moedas.</p>` : ''}
          <ul class="cera-itens">${p.itens.map((i) => `<li><span>${i.nome}</span><b>+${i.pontos}</b></li>`).join('')}</ul>`;
        ctl.fim(r.estrelas ? 'vitoria' : 'derrota', `Encomenda ${f.n}: ${r.estrelas} ${r.estrelas === 1 ? 'estrela' : 'estrelas'}!${reg.moedas ? ` +${reg.moedas} moedas` : ''}`, null, { nivel: f.n, estrelas: r.estrelas, pontos: p.total, moedas: reg.moedas });
        const prox = f.n < cr.TOTAL_FASES && cr.faseLiberada(prefs.cera, f.n + 1) ? f.n + 1 : null;
        botoes = [['🗺️ Mapa', 'secundario', () => mapa(f.n)], ['De novo', 'secundario', () => oficina({ modo: 'encomenda', fase: f.n, criacao: cr.novaCriacao(f.s) })]];
        if (prox) botoes.push(['Próxima ▶', '', () => mapa(prox, true)]);
      } else {
        const recorde = p.total > d.recorde;
        prefs.cera = { ...d, criados: d.criados + (copia ? 0 : 1), recorde: Math.max(d.recorde, p.total) };
        guardar();
        caixa.innerHTML = `<strong>Que crocante! 🎉</strong>
          <p class="cera-estrelas">${[1, 2, 3].map((k) => `<i class="${k <= p.estrelas ? 'ok' : ''}">★</i>`).join('')}</p>
          <p class="cera-pontos"><b>${fmt(p.total)}</b> pontos${recorde ? ' · <em>recorde!</em>' : ''}</p>
          <ul class="cera-itens">${p.itens.map((i) => `<li><span>${i.nome}</span><b>+${i.pontos}</b></li>`).join('')}</ul>`;
        if (copia) ctl.status(`Que crocante! ${fmt(p.total)} pontos`);
        else ctl.fim('vitoria', `Que crocante! ${fmt(p.total)} pontos`, null, { pontos: p.total, estrelas: p.estrelas, camadas: cri.camadas.length });
        botoes = [['Menu', 'secundario', () => menu()], ['Fazer outro', '', () => escolherSquishy()]];
      }
      const acoes = el('div', 'cera-pergunta-acoes');
      for (const [t, cls, fn] of botoes) { const b = el('button', `botao ${cls}`, t); b.onclick = () => { ctl.som('clique'); fn(); }; acoes.append(b); }
      caixa.append(acoes);
      cartao.append(caixa);
      cartao.hidden = false;
      controles.innerHTML = '';
    }

    // ---------- toque ----------
    function local(p) { const r = R(); return { x: (p.x - W / 2 - sqX) / r, y: (p.y - sy) / r }; }
    function naCasca(q) {
      const dentroCorpo = cr.dentroDoPoligono(fm.pts, q.x, q.y);
      return dentroCorpo || cr.distanciaAoContorno(fm.pts, q.x, q.y) <= T() + 0.12;
    }
    let ultimoRacha = 0;
    function rachar(q, raio) {
      const { centros, estado } = casca;
      let novas = 0;
      for (let k = 0; k < centros.length; k++) {
        if (estado[k] !== 'presa') continue;
        const dd = Math.hypot(centros[k][0] - q.x, centros[k][1] - q.y);
        if (dd <= raio && casca.racha[k] < 1) { casca.racha[k] = 1; if (casca.pesos[k] > 0.001) novas++; }
        else if (dd <= raio + 0.16 && casca.racha[k] < 0.5) casca.racha[k] = 0.5;
      }
      if (novas) {
        const agora = performance.now();
        if (agora - ultimoRacha > 45) { somCera('racha', Math.min(1, 0.3 + novas * 0.15)); vibrar(8); ultimoRacha = agora; }
        renderCasca();
      }
      return novas;
    }
    function raiosDoAperto(q) {
      const raios = [];
      const n = 6 + Math.floor(Math.random() * 3);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + Math.random() * 0.6;
        const pts = [[q.x, q.y]];
        let x = q.x; let y = q.y; let dir = a;
        for (let s = 0; s < 10; s++) {
          dir += (Math.random() - 0.5) * 0.7;
          x += Math.cos(dir) * 0.08; y += Math.sin(dir) * 0.08;
          if (!casca.dentro(x, y)) break;
          pts.push([x, y]);
        }
        raios.push(pts);
      }
      return raios;
    }

    cv.addEventListener('pointerdown', (ev) => {
      if (!vivo()) return;
      const p = ponto(ev, cv);
      try { cv.setPointerCapture(ev.pointerId); } catch { /* nada */ }
      if (etapa === 'mergulho') {
        if (cri.camadas.length >= cr.MAX_CAMADAS) { ctl.som('erro'); textoDica('Já tem 8 camadas! Toque em ❄️ Esfriar.'); return; }
        if (p.y > ys() - 6) arrasto = { panela: true };
        else arrasto = { y0: p.y, s0: alvoY };
        ev.preventDefault();
      } else if (etapa === 'esfriar') {
        if (durinho) { comecarApertar(); return; }
        soprar(p);
      } else if (etapa === 'apertar' && !terminou) {
        const q = local(p);
        if (!naCasca(q)) return;
        aperto = { x: q.x, y: q.y, t: 0, caminho: [[q.x, q.y]], raios: raiosDoAperto(q), id: ev.pointerId };
        dica.hidden = true;
        sqAlvo = 0.55; sqX = 0;
        somCera('squish');
        rachar(q, 0.12);
        ev.preventDefault();
      }
    });
    cv.addEventListener('pointermove', (ev) => {
      const p = ponto(ev, cv);
      if (etapa === 'mergulho' && arrasto && !arrasto.panela) {
        alvoY = Math.max(cy0() - 30, Math.min(yFundo(), arrasto.s0 + (p.y - arrasto.y0)));
      } else if (etapa === 'apertar' && aperto && ev.pointerId === aperto.id) {
        const q = local(p);
        const ult = aperto.caminho[aperto.caminho.length - 1];
        if (Math.hypot(q.x - ult[0], q.y - ult[1]) > 0.06 && naCasca(q)) {
          aperto.caminho.push([q.x, q.y]);
          rachar(q, 0.13);
          if (aperto.caminho.length % 3 === 0) aperto.raios.push(...raiosDoAperto(q).slice(0, 2));
        }
      }
    });
    const soltar = () => {
      if (etapa === 'mergulho' && arrasto) { arrasto = null; alvoY = cy0(); }
      if (etapa === 'apertar' && aperto) {
        const { estado } = casca;
        const ids = casca.placas.map((_, k) => k).filter((k) => estado[k] === 'presa' && casca.racha[k] >= 1);
        let total = 0;
        for (const g of cr.gruposLigados(casca.placas, ids)) total += soltarGrupo(g);
        if (total > 0) { somCera('crocante', Math.min(1, 0.35 + total * 3)); vibrar(Math.round(18 + total * 80)); }
        aperto = null; sqAlvo = 0;
        renderCasca();
        atualizarInfo();
        if (restante() < 0.025) terminar();
      }
    };
    cv.addEventListener('pointerup', soltar);
    cv.addEventListener('pointercancel', soltar);
    cv.addEventListener('lostpointercapture', soltar);

    function soprar(p) {
      esf = Math.min(1, esf + 0.14);
      somCera('vento');
      if (!calmo) for (let k = 0; k < 8; k++) parts.vento.push({ x: p.x < W / 2 ? -20 : W + 20, y: sy + (Math.random() - 0.5) * R() * 2.4, v: (p.x < W / 2 ? 1 : -1) * (380 + Math.random() * 260), t: 0, l: 30 + Math.random() * 50 });
    }

    luz.onclick = () => {
      escuro = !escuro;
      luz.setAttribute('aria-pressed', String(escuro));
      luz.textContent = escuro ? '💡' : '🌙';
      luz.setAttribute('aria-label', escuro ? 'Acender a luz' : 'Apagar a luz');
      ctl.som('clique');
      if (casca) renderCasca();
      if (escuro && !cri.camadas.some((c) => cr.ceraPorId(c.c).efeito === 'brilha')) textoDica('Luz apagada! Só a cera que brilha no escuro aparece. ✨');
    };
    voltar.onclick = () => {
      ctl.som('clique');
      if (etapa === 'mergulho' || etapa === 'esfriar') salvar();
      if (f) mapa(f.n); else menu();
    };

    // ---------- mergulho: profundidade e camadas ----------
    function extremos(a) {
      const d = cr.direcao(a);
      return cr.extensao(fm, d);
    }
    // onde o squishy fica todo dentro da cera
    function yFundo() {
      const r = R(); const tt = T();
      if (modoM.girar) return ys() + r * (1 + tt) + 6;
      const { m } = extremos(modoM.a);
      return ys() + (-m + tt) * r + 8;
    }

    function atualizarMergulho(dt) {
      const r = R(); const tt = T();
      if (arrasto?.panela) alvoY = yFundo();
      const vel = arrasto ? 14 : 7;
      sy += (alvoY - sy) * Math.min(1, dt * vel);
      // ângulo
      if (modoM.girar) { giro += dt * (mergulho ? 7 : 2.5); ang += (0 - ang) * Math.min(1, dt * 8); }
      else { giro += (Math.round(giro / (Math.PI * 2)) * Math.PI * 2 - giro) * Math.min(1, dt * 8); ang += (modoM.a - ang) * Math.min(1, dt * 8); }
      const angOk = modoM.girar || Math.abs(ang - modoM.a) < 3;
      // está dentro da cera?
      let dentroCera = false; let h = 0; let rr = 0;
      if (modoM.girar) {
        const maxR = Math.max(...fm.pts.map(([x, y]) => Math.hypot(x, y)));
        dentroCera = sy + (maxR + tt) * r > ys();
        rr = Math.max(0, (ys() - sy) / r);
      } else {
        const { M } = extremos(modoM.a);
        dentroCera = angOk && sy + (M + tt) * r > ys();
        h = (ys() - sy) / r;
      }
      if (dentroCera && cri.camadas.length < cr.MAX_CAMADAS) {
        if (!mergulho) {
          mergulho = { t: 0, hMin: h, rMin: rr, modo: modoM, cera: panela };
          somCera('blup');
          parts.ondas.push({ r: r * 0.4, t: 0 });
        }
        mergulho.t += dt * 1000;
        mergulho.hMin = Math.min(mergulho.hMin, h);
        mergulho.rMin = Math.min(mergulho.rMin, rr);
        if (Math.random() < dt * 6) parts.ondas.push({ r: r * (0.5 + Math.random() * 0.4), t: 0 });
      } else if (mergulho) {
        const m = mergulho; mergulho = null;
        const cam = m.modo.girar ? { c: m.cera, m: 'g', r: m.rMin } : { c: m.cera, m: 'p', a: m.modo.a, h: m.hMin };
        cam.e = cr.espessuraDoTempo(m.t);
        const fr = cr.fracaoCoberta(fm, cam);
        if (fr < 0.08) return;
        if (cam.m === 'p') {
          const qtd = 2 + Math.round(cam.e * 55) + (Math.random() < 0.5 ? 1 : 0);
          cam.gt = cr.pontosDePingo(fm, cam.a, qtd).map((i) => [i, 0.04 + Math.random() * (0.05 + cam.e * 1.5)]);
        }
        cri = cr.mergulhar(cri, cam);
        estados.push({ molhada: 1, pingo: 0, t0: relogio });
        somCera('shlup');
        if (!calmo && cam.m === 'p') {
          const d = cr.direcao(cam.a);
          const rot = (ang * Math.PI) / 180;
          for (const [i] of cam.gt.slice(0, 3)) {
            const [px, py] = fm.pts[i];
            const lx = (px + d[0] * (T())) * r; const ly = (py + d[1] * (T())) * r;
            parts.gotas.push({ x: W / 2 + lx * Math.cos(rot) - ly * Math.sin(rot), y: sy + lx * Math.sin(rot) + ly * Math.cos(rot), vy: 0, t: -0.4 - Math.random() * 0.9, cor: cr.ceraPorId(cam.c).cor });
          }
        }
        salvar(); desenharTitulo(); controlesMergulho();
        const n = cri.camadas.length;
        const modoTxt = cr.NOMES_MODO[cr.modoDaCamada(fm, cri.camadas[n - 1])];
        textoDica(n >= cr.MAX_CAMADAS ? 'Oito camadas! Agora toque em ❄️ Esfriar.' : `Camada ${n} (${cr.ceraPorId(cam.c).nome.toLowerCase()}, ${modoTxt})! Troque de cor e mergulhe de novo, ou toque em ❄️ Esfriar.`);
        if (demo) demo.ultimaCamada = cri.camadas[n - 1];
      }
    }

    function atualizarEstados() {
      for (const e of estados) {
        if (e.t0 === undefined) continue;
        const idade = relogio - e.t0;
        e.pingo = Math.min(1, idade / 1.3);
        const seca = etapa === 'mergulho' ? Math.max(0, Math.min(1, (idade - 1.6) / 4)) : 1;
        e.molhada = Math.min(1 - seca * 0.85, etapa === 'mergulho' ? 1 : 1 - esf);
      }
    }

    // ---------- desenho ----------
    function fundo() {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      if (escuro) { g.addColorStop(0, '#0a0b1f'); g.addColorStop(1, '#141032'); }
      else { g.addColorStop(0, cores.f1); g.addColorStop(1, cores.f2); }
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (!escuro) {
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        for (let k = 0; k < 14; k++) { const x = (k * 73.3) % W; const y = (k * 41.7) % (H * 0.55); ctx.beginPath(); ctx.arc(x, y, 3 + (k % 3) * 2, 0, Math.PI * 2); ctx.fill(); }
      }
    }

    function ceraEstilo(c, x0, x1) {
      if (escuro && c.efeito !== 'brilha') return arte.misturar(c.cor, '#0c0f26', 0.7);
      if (c.efeito === 'brilha' && escuro) return '#c9ff7f';
      if (c.efeito === 'arcoiris') { const g = ctx.createLinearGradient(x0, 0, x1, 0); ['#ff4d6d', '#ff9a3c', '#ffd84a', '#5fd38a', '#4aa8ff', '#a477f2'].forEach((cc, k) => g.addColorStop(k / 5, cc)); return g; }
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, arte.clarear(c.cor, 0.25)); g.addColorStop(0.5, c.cor); g.addColorStop(1, arte.escurecer(c.cor, 0.15));
      return g;
    }

    function panelaFundo(t) {
      const y = ys() + potOff; const rx = potRx(); const ry = rx * 0.2; const cx = W / 2;
      // fogareiro
      const fg = ctx.createRadialGradient(cx, H - 6 + potOff, 2, cx, H - 6 + potOff, rx * 0.8);
      fg.addColorStop(0, escuro ? 'rgba(255,150,60,.5)' : 'rgba(255,150,60,.35)'); fg.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = fg; ctx.fillRect(cx - rx, H - rx * 0.6 + potOff, rx * 2, rx);
      // borda de trás
      ctx.fillStyle = '#6f7a8f'; ctx.beginPath(); ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      // cera derretida
      const c = cr.ceraPorId(panela);
      ctx.save();
      if (c.efeito === 'neon' && !escuro) { ctx.shadowColor = c.cor; ctx.shadowBlur = 18; }
      if (c.efeito === 'brilha' && escuro) { ctx.shadowColor = '#b6ff5a'; ctx.shadowBlur = 24; }
      ctx.fillStyle = ceraEstilo(c, cx - rx, cx + rx);
      ctx.beginPath(); ctx.ellipse(cx, y + 2, rx * 0.93, ry * 0.82, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.beginPath(); ctx.ellipse(cx, y + 2, rx * 0.93, ry * 0.82, 0, 0, Math.PI * 2); ctx.clip();
      if (!escuro) {
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        ctx.beginPath(); ctx.ellipse(cx - rx * 0.3 + Math.sin(t * 0.8) * 6, y - ry * 0.25, rx * 0.35, ry * 0.18, 0, 0, Math.PI * 2); ctx.fill();
        if (c.efeito === 'perola') { const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, 'rgba(255,170,220,.5)'); g.addColorStop(0.5, 'rgba(170,220,255,.45)'); g.addColorStop(1, 'rgba(190,255,220,.5)'); ctx.fillStyle = g; ctx.fillRect(cx - rx, y - ry, rx * 2, ry * 2); }
        if (c.efeito === 'glitter') for (let k = 0; k < 26; k++) { const a = (k * 2.39996) % (Math.PI * 2); const rr = Math.sqrt((k + 0.5) / 26); ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.7 * Math.abs(Math.sin(t * 2 + k))})`; ctx.fillRect(cx + Math.cos(a) * rr * rx * 0.88 - 1, y + 2 + Math.sin(a) * rr * ry * 0.75 - 1, 2.2, 2.2); }
      }
      // bolhas
      for (const b of parts.bolhas) { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(b.x, b.y + potOff, b.r * b.s, b.r * b.s * 0.5, 0, 0, Math.PI * 2); ctx.stroke(); }
      // ondinhas
      for (const o of parts.ondas) { ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - o.t)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, y + 2, o.r + o.t * rx * 0.5, (o.r + o.t * rx * 0.5) * 0.2, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    }

    function panelaFrente(t) {
      const y = ys() + potOff; const rx = potRx(); const ry = rx * 0.2; const cx = W / 2;
      const fundoP = H - 18 + potOff;
      const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
      if (escuro) { g.addColorStop(0, '#2a3040'); g.addColorStop(0.35, '#4a5468'); g.addColorStop(1, '#1e2230'); }
      else { g.addColorStop(0, '#9aa6b8'); g.addColorStop(0.3, '#eef2f7'); g.addColorStop(0.55, '#c9d1dd'); g.addColorStop(1, '#8792a6'); }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(cx - rx, y); ctx.ellipse(cx, y, rx, ry, 0, Math.PI, 0, true);
      ctx.lineTo(cx + rx * 0.9, fundoP - 12); ctx.quadraticCurveTo(cx + rx * 0.88, fundoP, cx + rx * 0.7, fundoP);
      ctx.lineTo(cx - rx * 0.7, fundoP); ctx.quadraticCurveTo(cx - rx * 0.88, fundoP, cx - rx * 0.9, fundoP - 12); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = escuro ? '#5a6478' : '#f7f9fc'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI); ctx.stroke();
      // cabo
      ctx.fillStyle = escuro ? '#3a2a20' : '#8a5a3c';
      ctx.beginPath(); ctx.roundRect?.(cx + rx - 2, y + ry * 0.6, rx * 0.35, 12, 6); ctx.fill();
      // chaminhas
      {
        for (let k = -2; k <= 2; k++) {
          const fx = cx + k * rx * 0.28; const fy = H - 4 + potOff; const s = 1 + Math.sin(t * 9 + k * 2) * (calmo ? 0 : 0.18);
          ctx.fillStyle = 'rgba(255,170,60,.85)'; ctx.beginPath(); ctx.ellipse(fx, fy - 5 * s, 4, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(90,150,255,.9)'; ctx.beginPath(); ctx.ellipse(fx, fy - 1, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
      // vapor
      for (const v of parts.vapor) {
        ctx.globalAlpha = (escuro ? 0.25 : 0.55) * Math.sin(Math.min(1, v.t) * Math.PI);
        const s = v.r * (1 + v.t * 1.6);
        ctx.drawImage(fumaca(), v.x + Math.sin(v.t * 3 + v.f) * 10 - s, v.y + potOff - s, s * 2, s * 2);
      }
      ctx.globalAlpha = 1;
    }

    let fumacaCv = null;
    function fumaca() {
      if (fumacaCv) return fumacaCv;
      fumacaCv = document.createElement('canvas'); fumacaCv.width = fumacaCv.height = 64;
      const x = fumacaCv.getContext('2d');
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      return fumacaCv;
    }

    function palito(rot) {
      // o palitinho que segura o squishy, com um prendedor
      const r = R();
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, ys() + potOff - 1); ctx.clip();
      ctx.fillStyle = escuro ? '#4a3626' : '#d9a86c';
      ctx.fillRect(W / 2 - 3, -4, 6, sy - r * 0.2);
      ctx.fillStyle = escuro ? '#5a2a40' : '#ff8fbd';
      ctx.beginPath(); ctx.roundRect?.(W / 2 - 9, sy - r * 1.02 - 14 + (rot ? 6 : 0), 18, 22, 5); ctx.fill();
      ctx.restore();
    }

    function desenharSquishyVivo(t) {
      const r = R();
      ctx.save();
      ctx.translate(W / 2, sy);
      if (etapa === 'mergulho' && sy + r * 1.8 > ys()) {
        // só aparece o que está acima da cera
        ctx.beginPath(); ctx.rect(-W, -H * 2, W * 2, ys() - sy + H * 2); ctx.clip();
      }
      ctx.rotate((ang * Math.PI) / 180 + (modoM.girar && etapa === 'mergulho' ? giro : 0));
      arte.desenharSquishy(ctx, cri.s, cri.camadas, r, { estados, t: calmo ? 0 : t, escuro });
      ctx.restore();
    }

    function desenharApertar(t) {
      const r = R(); const { C } = casca;
      // mesa
      const my = H * 0.83;
      const g = ctx.createLinearGradient(0, my, 0, H);
      g.addColorStop(0, escuro ? '#1d1838' : cores.mesa); g.addColorStop(1, escuro ? '#120f26' : cores.mesa2);
      ctx.fillStyle = g; ctx.fillRect(0, my, W, H - my);
      ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(0, my, W, 2);
      // sombra
      ctx.fillStyle = 'rgba(60,20,50,.18)';
      ctx.beginPath(); ctx.ellipse(W / 2, my + 6, r * (1.1 + sq * 0.15), 9, 0, 0, Math.PI * 2); ctx.fill();
      // lascas na mesa
      for (const l of mesa) desenharLasca(l);
      // o squishy amassando
      ctx.save();
      const base = sy + r * 0.95;
      ctx.translate(W / 2 + sqX * sq, base);
      const wob = calmo ? 0 : Math.sin(t * 18) * 0.012 * sq;
      ctx.scale(1 + 0.13 * sq + wob, 1 - 0.13 * sq - wob);
      ctx.translate(0, -(base - sy));
      const corpo = terminou ? (escuro ? casca.felizE : casca.feliz) : (escuro ? casca.corpoE : casca.corpo);
      ctx.drawImage(corpo, -C / 2 / dpr, -C / 2 / dpr, C / dpr, C / dpr);
      ctx.drawImage(casca.render, -C / 2 / dpr, -C / 2 / dpr, C / dpr, C / dpr);
      // rachaduras do aperto
      if (aperto) {
        const alcance = 0.12 + 0.75 * (1 - Math.exp(-aperto.t / 0.9));
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const raio of aperto.raios) {
          const [ox, oy] = raio[0];
          for (const [cor, larg, d] of [['rgba(255,255,255,.6)', 2, 1], ['rgba(50,20,40,.75)', 1.5, 0]]) {
            ctx.strokeStyle = cor; ctx.lineWidth = larg;
            ctx.beginPath(); ctx.moveTo(ox * r + d, oy * r + d);
            for (let k = 1; k < raio.length; k++) {
              const [x, y] = raio[k];
              if (Math.hypot(x - ox, y - oy) > alcance) break;
              ctx.lineTo(x * r + d, y * r + d);
            }
            ctx.stroke();
          }
        }
      }
      ctx.restore();
      for (const l of voando) desenharLasca(l);
    }

    function desenharLasca(l) {
      ctx.save();
      ctx.translate(l.x + l.px + l.dx, l.y + l.py + l.dy);
      ctx.rotate(l.rot);
      const c = Math.cos(l.giro);
      ctx.scale(Math.abs(c) < 0.08 ? 0.08 * Math.sign(c || 1) : c, 1);
      const img = c >= 0 ? l.cvs : l.verso;
      // a imagem foi feita com o centro do squishy em (ox, oy); o giro é em volta do centro da lasca
      ctx.drawImage(img, -l.ox - l.px, -l.oy - l.py, l.w, l.h);
      ctx.restore();
    }

    function desenhar(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fundo();
      if (etapa === 'mergulho' || (etapa === 'esfriar' && potOff < H)) {
        panelaFundo(t);
        if (etapa === 'mergulho') palito(ang);
        desenharSquishyVivo(t);
        // menisco: a cera sobe um pouquinho em volta do squishy
        if (mergulho) {
          const c = cr.ceraPorId(mergulho.cera);
          ctx.strokeStyle = escuro ? 'rgba(255,255,255,.15)' : arte.clarear(c.cor, 0.35); ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(W / 2, ys() + 1, R() * 0.75, R() * 0.12, 0, 0, Math.PI * 2); ctx.stroke();
        }
        panelaFrente(t);
      } else if (etapa === 'esfriar') {
        const r = R();
        // pratinho
        ctx.fillStyle = escuro ? '#2a2a44' : 'rgba(255,255,255,.75)';
        ctx.beginPath(); ctx.ellipse(W / 2, sy + r * (1 + T()) * 0.95, r * 1.25, r * 0.22, 0, 0, Math.PI * 2); ctx.fill();
        desenharSquishyVivo(t);
      } else if (etapa === 'apertar' || etapa === 'fim') {
        desenharApertar(t);
      }
      // gotas caindo
      for (const g of parts.gotas) {
        if (g.t < 0) continue;
        ctx.fillStyle = g.cor; ctx.beginPath(); ctx.ellipse(g.x, g.y, 3, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      }
      for (const v of parts.vento) {
        ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - v.t)})`; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(v.x, v.y); ctx.lineTo(v.x - Math.sign(v.v) * v.l, v.y); ctx.stroke();
        ctx.fillStyle = `rgba(220,240,255,${0.9 * (1 - v.t)})`; ctx.font = '14px sans-serif'; ctx.fillText('❄', v.x, v.y - 6);
      }
      for (const m of parts.migalhas) { ctx.fillStyle = m.cor; ctx.fillRect(m.x, m.y, m.s, m.s); }
      for (const b of parts.brilhos) {
        if (b.t < 0) continue;
        const a = Math.sin(Math.min(1, b.t) * Math.PI);
        ctx.fillStyle = `rgba(255,255,255,${a})`; const s = 4 + a * 6;
        ctx.beginPath(); ctx.moveTo(b.x, b.y - s); ctx.lineTo(b.x + s * 0.3, b.y); ctx.lineTo(b.x, b.y + s); ctx.lineTo(b.x - s * 0.3, b.y); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(b.x - s, b.y); ctx.lineTo(b.x, b.y + s * 0.3); ctx.lineTo(b.x + s, b.y); ctx.lineTo(b.x, b.y - s * 0.3); ctx.closePath(); ctx.fill();
      }
      if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.8})`; ctx.fillRect(0, 0, W, H); }
    }

    function atualizar(dt) {
      relogio += dt;
      flash = Math.max(0, flash - dt * 3);
      if (etapa === 'mergulho') atualizarMergulho(dt);
      else if (etapa === 'esfriar') {
        sy += (alvoY - sy) * Math.min(1, dt * 4);
        ang += (0 - ang) * Math.min(1, dt * 6);
        potOff = Math.min(H, potOff + dt * H * 1.6);
        esf = Math.min(1, esf + dt / 7);
        const barraP = controles.querySelector('.cera-barra-prog i');
        if (barraP) barraP.style.width = `${Math.round(esf * 100)}%`;
        if (!durinho && esf >= 1) {
          durinho = true;
          somCera('pronto');
          const ap = controles.querySelector('.cera-acoes .botao:not(.secundario)');
          if (ap) ap.disabled = false;
          const txt = controles.querySelector('.cera-esfria span');
          if (txt) txt.textContent = '✅ Durinho!';
          textoDica('Prontinho, a cera endureceu! Agora aperte o squishy. ✋');
        }
      } else if (etapa === 'apertar' || etapa === 'fim') {
        if (aperto) {
          aperto.t += dt;
          const alcance = 0.12 + 0.75 * (1 - Math.exp(-aperto.t / 0.9));
          rachar({ x: aperto.x, y: aperto.y }, alcance);
          sqAlvo = Math.min(1, 0.55 + aperto.t * 0.5);
          sqX = Math.max(-8, Math.min(8, -aperto.x * 6));
        }
        sq += (sqAlvo - sq) * Math.min(1, dt * (sqAlvo > sq ? 12 : 2.4));
        for (const l of voando) {
          l.vy += 1500 * dt; l.dx += l.vx * dt; l.dy += l.vy * dt; l.rot += l.vr * dt; l.giro += l.vg * dt;
          if (l.y + l.py + l.dy > l.chao) {
            l.dy = l.chao - l.y - l.py;
            if (l.quica < 1 && l.vy > 200) { l.vy *= -0.28; l.vx *= 0.5; l.vr *= 0.4; l.quica++; somCera('tic'); }
            else { l.pousou = true; l.giro = Math.cos(l.giro) >= 0 ? 0 : Math.PI; }
          }
        }
        const pousadas = voando.filter((l) => l.pousou);
        if (pousadas.length) { mesa.push(...pousadas); voando = voando.filter((l) => !l.pousou); if (mesa.length > 70) mesa.splice(0, mesa.length - 70); }
      }
      atualizarEstados();
      // partículas
      if (etapa === 'mergulho' && !calmo) {
        tVapor -= dt;
        if (tVapor <= 0) { tVapor = 0.28; parts.vapor.push({ x: W / 2 + (Math.random() - 0.5) * potRx() * 1.6, y: ys() - 6, r: 12 + Math.random() * 12, t: 0, f: Math.random() * 6 }); }
        tBolha -= dt;
        if (tBolha <= 0) { tBolha = 0.35 + Math.random() * 0.5; const rx = potRx() * 0.8; parts.bolhas.push({ x: W / 2 + (Math.random() - 0.5) * rx * 1.7, y: ys() + 2 + (Math.random() - 0.5) * rx * 0.25, r: 3 + Math.random() * 5, s: 0, t: 0 }); if (Math.random() < 0.25) somCera('bolha'); }
      }
      for (const v of parts.vapor) { v.t += dt * 0.55; v.y -= dt * 34; }
      parts.vapor = parts.vapor.filter((v) => v.t < 1);
      for (const b of parts.bolhas) { b.t += dt; b.s = Math.min(1, b.t * 3); }
      parts.bolhas = parts.bolhas.filter((b) => b.t < 0.7);
      for (const o of parts.ondas) o.t += dt * 1.4;
      parts.ondas = parts.ondas.filter((o) => o.t < 1);
      for (const g of parts.gotas) {
        g.t += dt;
        if (g.t < 0) continue;
        g.vy += 1200 * dt; g.y += g.vy * dt;
        if (g.y >= ys() && !g.caiu) { g.caiu = true; somCera('plic'); parts.ondas.push({ r: 4, t: 0.3 }); }
      }
      parts.gotas = parts.gotas.filter((g) => !g.caiu);
      for (const v of parts.vento) { v.t += dt * 1.6; v.x += v.v * dt; }
      parts.vento = parts.vento.filter((v) => v.t < 1);
      for (const m of parts.migalhas) { m.t += dt; m.vy += 900 * dt; m.x += m.vx * dt; m.y += m.vy * dt; }
      parts.migalhas = parts.migalhas.filter((m) => m.t < 1.2 && m.y < H);
      for (const b of parts.brilhos) b.t += dt * 1.3;
      parts.brilhos = parts.brilhos.filter((b) => b.t < 1);
    }

    // ---------- laço ----------
    const vivoApp = ctl.ativa();
    let ligado = true;
    const vivo = () => ligado && vivoApp();
    let raf = 0; let ultimo = 0;
    const medidas = [];
    function laco(agora) {
      if (!vivo()) { desligar(); return; }
      const dt = Math.min(0.05, ultimo ? (agora - ultimo) / 1000 : 0.016);
      if (demo && ultimo) { medidas.push(agora - ultimo); if (medidas.length > 600) medidas.shift(); }
      ultimo = agora;
      atualizar(dt);
      desenhar(agora / 1000);
      raf = requestAnimationFrame(laco);
    }
    // só refaz o tamanho se a largura mudar (a barra do Safari aparecendo não conta), e nunca no meio do apertar
    const aoMudar = () => { if (etapa === 'apertar' || etapa === 'fim' || Math.abs((palco.clientWidth || W) - W) < 2) return; medir(); };
    window.addEventListener('resize', aoMudar);
    const tema = matchMedia('(prefers-color-scheme: dark)');
    const aoTema = () => lerCores();
    tema.addEventListener?.('change', aoTema);
    function desligar() { ligado = false; cancelAnimationFrame(raf); clearTimeout(tDica); window.removeEventListener('resize', aoMudar); tema.removeEventListener?.('change', aoTema); }
    pararCena = desligar;
    raf = requestAnimationFrame(laco);

    if (demo) {
      Object.assign(demo, {
        estado: () => ({ etapa, camadas: cri.camadas, esf, lascas, maior, restante: casca ? restante() : 1, terminou, pedido: f ? cr.conferirPedido(f, cri) : null }),
        quadros: () => medidas.splice(0),
        // centros (na tela) dos pedaços de casca que ainda estão presos, do maior para o menor
        alvos: () => {
          if (!casca) return [];
          const rect = cv.getBoundingClientRect(); const r = R();
          return casca.placas.map((_, k) => k).filter((k) => casca.estado[k] === 'presa' && casca.pesos[k] > 0.004)
            .sort((a, b) => casca.pesos[b] - casca.pesos[a])
            .map((k) => ({ x: rect.left + W / 2 + casca.centros[k][0] * r, y: rect.top + sy + casca.centros[k][1] * r, peso: casca.pesos[k] }));
        },
        geometria: () => {
          const rect = cv.getBoundingClientRect();
          return { x: rect.left, y: rect.top, W, H, ys: ys(), sy, R: R(), yFundo: yFundo(), cy0: cy0() };
        },
      });
    }

    // começa
    desenharTitulo();
    if (etapa === 'mergulho') {
      controlesMergulho();
      textoDica(cri.camadas.length ? 'Continue mergulhando ou toque em ❄️ Esfriar.' : f ? `${f.cliente.nome} quer: ${cr.textoPedido(f)} Arraste o squishy para a panela!` : 'Arraste o squishy para dentro da panela (ou segure o dedo na panela). Mais tempo na cera, camada mais grossa!');
      ctl.status(f ? `Encomenda ${f.n}` : 'Mergulhe na cera!');
    } else {
      comecarEsfriar();
    }
  }

  // ---------- desenho do topo ----------
  function heroiSvg() {
    return `<svg viewBox="0 0 320 150" role="img" aria-label="Squishy sendo mergulhado na cera colorida">
      <defs>
        <linearGradient id="ch-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--cera-fundo1)"/><stop offset="1" stop-color="var(--cera-fundo2)"/></linearGradient>
        <linearGradient id="ch-p" x1="0" x2="1"><stop offset="0" stop-color="#9aa6b8"/><stop offset=".35" stop-color="#eef2f7"/><stop offset="1" stop-color="#8792a6"/></linearGradient>
        <radialGradient id="ch-s" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffe0ee"/><stop offset=".5" stop-color="#ff8fbd"/><stop offset="1" stop-color="#e0457d"/></radialGradient>
      </defs>
      <rect width="320" height="150" fill="url(#ch-f)"/>
      <g opacity=".5" fill="#fff"><circle cx="30" cy="25" r="5"/><circle cx="290" cy="40" r="7"/><circle cx="250" cy="15" r="3"/><circle cx="70" cy="60" r="3"/></g>
      <g transform="translate(40 92)"><path d="M0 0h56l-4 26a6 6 0 0 1-6 5H10a6 6 0 0 1-6-5Z" fill="url(#ch-p)"/><ellipse cx="28" cy="0" rx="28" ry="7" fill="#7b869a"/><ellipse cx="28" cy="1" rx="25" ry="5.5" fill="#ffd84a"/><path class="cera-vapor" d="M18-8q-3-6 0-12M30-8q3-6 0-12M42-8q-3-6 0-12" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/></g>
      <g transform="translate(224 92)"><path d="M0 0h56l-4 26a6 6 0 0 1-6 5H10a6 6 0 0 1-6-5Z" fill="url(#ch-p)"/><ellipse cx="28" cy="0" rx="28" ry="7" fill="#7b869a"/><ellipse cx="28" cy="1" rx="25" ry="5.5" fill="#4aa8ff"/><g fill="#fff"><circle cx="20" cy="1" r="1"/><circle cx="34" cy="2" r="1.2"/></g></g>
      <g transform="translate(160 80)">
        <rect x="-3" y="-80" width="6" height="40" fill="#d9a86c"/>
        <path d="M-46 4c0-30 20-48 46-48s46 18 46 48c0 22-20 34-46 34s-46-12-46-34Z" fill="url(#ch-s)"/>
        <path d="M-46 8c0 20 20 30 46 30s46-10 46-30c-12 6-28 9-46 9s-34-3-46-9Z" fill="#ffd84a"/>
        <path d="M-44 20c6 12 22 18 44 18s38-6 44-18c-12 5-27 7-44 7s-32-2-44-7Z" fill="#5fd38a"/>
        <path d="M-20 38q2 9 0 14a3 3 0 0 0 6 0q-2-5 0-14Z" fill="#5fd38a"/><path d="M14 36q2 6 0 10a3 3 0 0 0 6 0q-2-4 0-10Z" fill="#ffd84a"/>
        <ellipse cx="-16" cy="-6" rx="4" ry="5" fill="#2a1c22"/><ellipse cx="16" cy="-6" rx="4" ry="5" fill="#2a1c22"/>
        <circle cx="-17.5" cy="-8" r="1.5" fill="#fff"/><circle cx="14.5" cy="-8" r="1.5" fill="#fff"/>
        <path d="M-5 3q5 5 10 0" stroke="#2a1c22" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <ellipse cx="-27" cy="4" rx="6" ry="3.5" fill="#ff6fa0" opacity=".5"/><ellipse cx="27" cy="4" rx="6" ry="3.5" fill="#ff6fa0" opacity=".5"/>
        <ellipse cx="-24" cy="-26" rx="8" ry="4" fill="#fff" opacity=".7" transform="rotate(-30 -24 -26)"/>
      </g>
    </svg>`;
  }

  // ---------- começo ----------
  menu();
  return { reiniciar: () => menu() };
}
