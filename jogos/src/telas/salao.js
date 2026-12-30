// Tela do Salão de Beleza: menu, escolha do cliente, a cadeira do salão (com o pedido e as quatro
// estações), o espelho com o antes e depois, o mapa dos dias de salão, a loja, o mural de fotos e as
// conquistas. As oficinas de cada estação ficam em salao-oficina.js e os desenhos em salao-arte.js.
import * as voz from '../voz.js';
import * as F from '../falas.js';
import { el, MOEDA } from '../comum.js';
import { prefs, guardar } from '../dados.js';
import * as S from '../salao.js';
import * as A from './salao-arte.js';
import { abrirEstacao, novaUnha, camada, desenharRetrato, ferramentasDe } from './salao-oficina.js';
import { somSalao, vibrar } from './salao-som.js';

export const INFO = {
  id: 'salao',
  nome: 'Salão de Beleza',
  descricao: 'Pele, cabelo, unhas e maquiagem para os clientes',
  solo: true,
  semNivel: true,
  rotuloNovo: 'Voltar ao começo do jogo',
  regras: [
    'Os clientes chegam com um pedido no balão (o desenho mostra o que querem). Na cadeira do salão, escolha uma das quatro estações: 🧖 Pele, 💇 Cabelo, 💅 Unhas e 💄 Maquiagem, na ordem que quiser.',
    'Em cada estação, escolha uma ferramenta na bandeja de baixo (ou arraste ela até o cliente) e esfregue ou toque no rosto, no cabelo ou nas unhas. A tinta aparece onde você passa o dedo.',
    'Pele: sabonete e água, esfoliante, cravinhos, vapor, máscara (argila, pepino, morango ou mel), toalha, tônico e hidratante. A barra mostra a pele ficando radiante.',
    'Cabelo: xampu, chuveirinho, tratamento, toalha quente, secador, escova e tesoura. Na pintura, pinte tudo, faça mechas com papel-alumínio ou pinte só as pontas em degradê; espere a tinta agir ⏳ e enxágue. Depois, penteados e enfeites.',
    'Unhas (mãos ou pés): molhar, lixar no formato, cutícula, base, esmalte, segunda camada, degradê ou francesinha, desenhos, adesivos, top coat e secar. "Todas iguais" faz o mesmo em todas as unhas de uma vez.',
    'Maquiagem: primer, base da cor da pele, corretivo, blush, sombras, delineador, rímel, cílios, iluminador, batom, gloss, brilho e pinturinhas. O lencinho apaga.',
    'Capricho conta: pele limpa antes da maquiagem, base antes do esmalte, esmalte sequinho antes dos adesivos, cabelo seco antes do penteado… No 🪞 Espelho, o cliente dá de 1 a 3 estrelas: pelo pedido e pelo capricho.',
    'Dia de Salão: 30 dias com 1 a 3 clientes cada. Na primeira vez, cada estrela do dia vale 10 moedas; jogando de novo, cada estrela nova vale 5. Os clientes também dão gorjeta (até 40 moedas por dia).',
    'Na 🛍️ Loja, as moedas do app compram tintas e esmaltes especiais, paletas de sombra, enfeites, adesivos, pinturinhas, clientes novos e decoração para o salão. Cada cliente atendido ganha uma foto de antes e depois no 🖼️ Mural.',
  ],
};
export const ICONE = A.ICONE;

const dadosDe = () => S.normalizarDados(prefs.salao);
export function resumo() {
  const d = dadosDe();
  const est = S.totalEstrelas(d);
  return {
    cartao: d.atendidos ? `<b>${d.atendidos}</b> ${d.atendidos === 1 ? 'cliente' : 'clientes'} · ${est} ★` : 'Nenhum cliente ainda',
    placar: `<span class="lado"><span class="avatar voce">💇</span>Clientes <span class="num">${d.atendidos}</span></span><span class="x">·</span><span class="lado">Estrelas <span class="num">${est}/${S.TOTAL_DIAS * 3}</span></span>`,
    painel: { valor: `${d.atendidos}`, rotulo: d.atendidos === 1 ? 'cliente atendido' : 'clientes atendidos', sub: `${est} de ${S.TOTAL_DIAS * 3} estrelas nos dias de salão` },
  };
}

const fmt = (n) => n.toLocaleString('pt-BR');
// clientes meninos (o resto fala no feminino)
const MENINOS = new Set(['davi', 'tom', 'beto', 'ze', 'pipo']);
const fem = (id, f, m) => (MENINOS.has(id) ? m : f);
const { REACOES } = F;

function cravosNovos(bicho) {
  // gente: no nariz e em volta; bichinho: na testa e nas bochechas (nunca no focinho)
  const base = bicho
    ? [[182, 198], [218, 198], [200, 212], [132, 300], [268, 300], [146, 322], [254, 322]]
    : [[184, 284], [216, 282], [168, 302], [232, 304], [200, 272], [150, 314], [250, 314]];
  const n = bicho ? 4 : 6;
  return base.sort(() => Math.random() - 0.5).slice(0, n).map(([x, y]) => ({ x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 6 }));
}

function novoAtendimento(clienteId, pedido = []) {
  const c = S.clientePorId(clienteId);
  return {
    look: S.novoLook(c.id), log: [], pedido, camadas: new Map(), amostras: new Map(),
    unhas: { maos: Array.from({ length: 5 }, novaUnha), pes: Array.from({ length: 5 }, novaUnha) },
    estado: { cravos: cravosNovos(c.tipo !== 'pessoa'), mechasPend: [], ombrePend: null, molhadoCab: false, tintaPendente: false, tintaEsperada: false, iguais: true, pes: false },
    tIni: Date.now(),
  };
}

// Recria as camadas a partir do look guardado (ao continuar um atendimento)
function assar(atend) {
  const g = A.geometria(atend.look);
  const m = atend.look.maq;
  const encher = (nome, path, cor) => { const L = camada(atend, nome); L.usada = true; L.ctx.save(); L.ctx.fillStyle = cor; L.ctx.fill(path); L.ctx.restore(); };
  if (m.base) encher('base', g.rosto, S.porId(S.BASES, m.base).cor);
  if (m.blush) encher('blush', g.bochechas, S.porId(S.BLUSHES, m.blush).cor);
  if (m.sombras.length) encher('sombra', g.palpebras, S.porId(S.SOMBRAS, m.sombras[0]).cor);
  if (m.batom) encher('batom', g.labios, S.porId(S.BATONS, m.batom).cor);
  const est = atend.estado;
  est.estampas = m.pinturinhas.map((id, k) => ({ id, x: [268, 132, 244][k % 3], y: [296, 296, 344][k % 3] }));
  if (m.brilho) est.estampas.push({ id: 'brilho', x: 200, y: 300 });
  if (est.estampas.length) {
    const L = camada(atend, 'arte'); L.usada = true;
    for (const e of est.estampas) if (e.id !== 'brilho') A.desenharPinturinha(L.ctx, e.id, e.x, e.y, 1); else A.faiscas(L.ctx, { x0: 170, y0: 284, x1: 230, y1: 316 }, 10, 3, '#fff', 1.3);
  }
  const u = atend.look.unhas;
  for (const st of [...atend.unhas.maos, ...atend.unhas.pes]) {
    st.formato = u.formato;
    if (u.cor) {
      st.canvas = document.createElement('canvas'); st.canvas.width = A.UNHA_W; st.canvas.height = A.UNHA_H;
      const c = st.canvas.getContext('2d'); c.fillStyle = S.porId(S.ESMALTES, u.cor).cor; c.fillRect(0, 0, A.UNHA_W, A.UNHA_H);
      st.cor = u.cor; st.camadas = 2; st.cov = 1;
    }
    if (u.desenhos.length) { st.extra = document.createElement('canvas'); st.extra.width = A.UNHA_W; st.extra.height = A.UNHA_H; A.estampa(st.extra.getContext('2d'), u.desenhos[0], A.UNHA_W / 2, A.UNHA_H / 2, 22, u.cor ? S.porId(S.ESMALTES, u.cor).cor : '#ffd4cf'); }
    if (u.adesivos.length) st.adesivos = [{ id: u.adesivos[0], u: 0, v: 0.1 }];
    st.brilho = u.brilho; st.cuticula = atend.log.includes('u.cuticula') ? 0 : 1; st.base = atend.log.includes('u.base') ? 1 : 0;
  }
}

export function montar(area, ctl) {
  const raiz = el('div', 'salao');
  area.append(raiz);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const escuro = () => matchMedia('(prefers-color-scheme: dark)').matches;
  const demo = new URLSearchParams(location.search).has('demo') ? {} : null;
  if (demo) window.salaoDemo = demo;
  let pararCena = null;
  let sessao = null; // { modo, n, fila, idx, estrelas, gorjetas }
  let atend = null;

  const dados = () => (prefs.salao = S.normalizarDados(prefs.salao));
  const moedas = () => prefs.carteira?.moedas ?? 0;

  function limpar(noMenu = false) {
    pararCena?.(); pararCena = null;
    raiz.replaceChildren();
    raiz.className = 'salao';
    const acoesApp = area.parentElement?.querySelector(':scope > .acoes');
    if (acoesApp) acoesApp.hidden = noMenu; // no menu do próprio jogo, o botão do app não faz nada
    if (demo) { for (const k of Object.keys(demo)) delete demo[k]; Object.assign(demo, apiDemo); }
  }
  function barra(titulo, voltar, rotulo = '‹ Voltar') {
    const b = el('div', 'salao-barra');
    const v = el('button', 'salao-voltar', rotulo);
    v.onclick = () => { ctl.som('clique'); voltar(); };
    b.append(v, el('h3', '', titulo), el('span', 'salao-moedas', `${MOEDA} <b>${fmt(moedas())}</b>`));
    return b;
  }
  function pergunta(texto, sim, nao = 'Agora não') {
    return new Promise((ok) => {
      const fundo = el('div', 'salao-pergunta');
      const caixa = el('div', 'salao-pergunta-caixa', `<p>${texto}</p>`);
      const acoes = el('div', 'salao-pergunta-acoes');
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
  async function comprar(chave) {
    const r0 = S.itemDaLoja(chave);
    if (!r0) return false;
    const { item } = r0;
    if (moedas() < item.preco) {
      ctl.som('erro');
      await pergunta(`${item.nome} custa ${MOEDA} ${item.preco}. Você tem ${fmt(moedas())}: faltam ${item.preco - moedas()} moedas. Ganhe moedas nos dias de salão e nos outros jogos!`, '', 'Entendi');
      return false;
    }
    if (!(await pergunta(`Comprar <b>${item.nome}</b> por ${MOEDA} ${item.preco}?`, 'Comprar'))) return false;
    const r = S.comprar(prefs.carteira, dados(), chave);
    if (r.erro) { ctl.som('erro'); ctl.status(r.erro); return false; }
    prefs.carteira = r.carteira; prefs.salao = r.dados;
    darConquistas({});
    guardar();
    ctl.som('moeda'); somSalao('plim');
    ctl.status(`${item.nome} é seu! 🎉`);
    return true;
  }
  function darConquistas(evento) {
    const novas = S.novasConquistas(dados(), evento);
    if (!novas.length) return [];
    prefs.salao = S.marcarConquistas(dados(), novas);
    guardar();
    // uma de cada vez, para não ficarem umas por cima das outras
    novas.forEach((id, k) => setTimeout(() => {
      const c = S.CONQUISTAS.find((x) => x.id === id);
      const t = el('div', 'salao-trofeu', `<span>${c.icone}</span><div><small>Conquista!</small><b>${c.nome}</b></div>`);
      t.setAttribute('role', 'status');
      area.append(t);
      setTimeout(() => t.remove(), 3200);
    }, k * 2600));
    somSalao('uau');
    return novas;
  }

  const salvoBom = () => {
    const s = ctl.salvo();
    const look = s && S.lookValido(s.look);
    if (!look || !Array.isArray(s.log)) return null;
    if (s.modo === 'dia' && !S.diaPorNumero(s.n)) return null;
    return s;
  };
  function salvarAtendimento() {
    if (!atend || !sessao) return;
    ctl.salvar({ modo: sessao.modo, n: sessao.n, idx: sessao.idx, estrelas: sessao.estrelas, gorjetas: sessao.gorjetas, look: atend.look, log: atend.log.filter((x) => S.etapaPorId(x)).slice(-120), pedido: atend.pedido, t: atend.tIni });
  }
  function continuar(s) {
    if (s.modo === 'dia') {
      const dia = S.diaPorNumero(s.n);
      sessao = { modo: 'dia', n: s.n, fila: dia.clientes, idx: Math.min(s.idx ?? 0, dia.clientes.length - 1), estrelas: Array.isArray(s.estrelas) ? s.estrelas.slice(0, dia.clientes.length) : [], gorjetas: s.gorjetas ?? 0 };
    } else sessao = { modo: 'livre', estrelas: [], gorjetas: 0 };
    const look = S.lookValido(s.look);
    atend = novoAtendimento(look.c, sessao.modo === 'dia' ? sessao.fila[sessao.idx].itens : []);
    atend.look = look;
    atend.log = s.log.filter((x) => S.etapaPorId(x));
    atend.estado.cravos = atend.log.includes('p.cravos') ? [] : atend.estado.cravos;
    assar(atend);
    cadeira();
  }

  // ---------- Menu ----------
  function menu() {
    limpar(true);
    ctl.status('');
    const d = dados();
    const est = S.totalEstrelas(d);
    raiz.append(el('div', 'salao-heroi', heroiSvg()));
    raiz.append(el('div', 'salao-carteira', `<span>${MOEDA} <b>${fmt(moedas())}</b> moedas</span><span>⭐ <b>${est}</b> de ${S.TOTAL_DIAS * 3}</span><span>💖 <b>${d.atendidos}</b> ${d.atendidos === 1 ? 'cliente' : 'clientes'}</span>`));
    const s = salvoBom();
    if (s) {
      const b = el('button', 'salao-continuar', `<span class="mini"></span><span><strong>Continuar o atendimento</strong><small>${S.clientePorId(s.look.c).nome} · ${s.modo === 'dia' ? `Dia ${s.n}` : 'Modo livre'}</small></span><span class="seta">▶</span>`);
      b.querySelector('.mini').append(A.miniatura(S.lookValido(s.look), 46));
      b.onclick = () => { ctl.som('clique'); continuar(s); };
      raiz.append(b);
    }
    const grade = el('div', 'salao-menu');
    const itens = [
      ['livre', '💇', 'Modo Livre', 'Escolha um cliente e capriche', () => escolherCliente()],
      ['dias', '💈', 'Dia de Salão', `Dia ${S.proximoDia(d)} · ${est} ★`, () => mapa()],
      ['mural', '🖼️', 'Mural', d.mural.length ? `${d.mural.length} ${d.mural.length === 1 ? 'foto' : 'fotos'}` : 'Fotos de antes e depois', () => mural()],
      ['loja', '🛍️', 'Loja', 'Cores, enfeites e decoração', () => loja()],
    ];
    for (const [id, ic, nome, sub, acao] of itens) {
      const b = el('button', `salao-menu-item salao-menu-${id}`, `<span class="ic">${ic}</span><strong>${nome}</strong><small>${sub}</small>`);
      b.onclick = () => { ctl.som('clique'); acao(); };
      grade.append(b);
    }
    raiz.append(grade);
    const bc = el('button', 'salao-conquistas-bt', `🏆 Conquistas <b>${Object.keys(d.conquistas).length}/${S.CONQUISTAS.length}</b>`);
    bc.onclick = () => { ctl.som('clique'); conquistas(); };
    raiz.append(bc);
  }

  // ---------- Escolher o cliente ----------
  function escolherCliente() {
    limpar();
    ctl.status('Quem vai ser atendido?');
    raiz.append(barra('Escolha o cliente', menu));
    const grade = el('div', 'salao-clientes');
    const d = dados();
    for (const c of S.CLIENTES) {
      const tem = S.tem(d, `cliente:${c.id}`);
      const b = el('button', `salao-cli${tem ? '' : ' trancado'}${d.ultimo === c.id ? ' ultimo' : ''}`, `<span class="img"></span><strong>${c.nome}</strong>${tem ? '' : `<small>🔒 ${MOEDA} ${c.preco}</small>`}`);
      b.querySelector('.img').append(A.miniatura(S.novoLook(c.id), 92));
      b.setAttribute('aria-label', tem ? c.nome : `${c.nome}, custa ${c.preco} moedas`);
      b.onclick = async () => {
        ctl.som('clique');
        if (!tem && !(await comprar(`cliente:${c.id}`))) return;
        prefs.salao = { ...dados(), ultimo: c.id }; guardar();
        sessao = { modo: 'livre', estrelas: [], gorjetas: 0 };
        atend = novoAtendimento(c.id, []);
        chegada();
      };
      grade.append(b);
    }
    raiz.append(grade);
  }

  // o cliente entra no salão
  function chegada() {
    somSalao('sino');
    cadeira(true);
  }

  // ---------- A cadeira do salão ----------
  function cadeira(chegou = false) {
    limpar();
    raiz.classList.add('salao-na-cadeira');
    const c = S.clientePorId(atend.look.c);
    salvarAtendimento();
    raiz.append(barra(c.nome, sairDoAtendimento, '‹ Sair'));
    if (sessao.modo === 'dia') {
      const fila = el('div', 'salao-fila', `<span class="rot">Dia ${sessao.n}</span>`);
      sessao.fila.forEach((f, k) => {
        const it = el('span', `pessoa${k === sessao.idx ? ' atual' : k < sessao.idx ? ' feita' : ''}`);
        it.append(A.miniatura(S.novoLook(f.c), 34, { fundo: false }));
        if (k < sessao.idx) it.append(el('b', '', '✓'));
        fila.append(it);
      });
      raiz.append(fila);
    }
    const palco = el('div', 'salao-cadeira');
    const cv = el('canvas', 'salao-retrato');
    palco.append(cv);
    const balao = el('div', 'salao-balao');
    const pedido = atend.pedido;
    if (pedido.length) {
      balao.innerHTML = `<p class="quem">${c.nome} quer:</p><div class="itens">${pedido.map((it) => `<span class="it${S.itemCumprido(atend.look, it) ? ' ok' : ''}">${A.iconeItem(it)}<small>${S.textoDoItem(it)}</small>${S.itemCumprido(atend.look, it) ? '<b>✓</b>' : ''}</span>`).join('')}</div>`;
    } else balao.innerHTML = `<p class="quem">${c.nome} diz:</p><p>${chegou ? `Oi! Pode me deixar ${fem(c.id, 'linda', 'lindo')} do jeito que quiser! 💖` : 'Estou adorando! O que mais vamos fazer?'}</p>`;
    if (chegou) voz.contar(pedido.length ? F.pedidoDoSalao(c.id, pedido) : F.oiDoSalao(c.id, fem(c.id, 'linda', 'lindo')));
    balao.setAttribute('aria-live', 'polite');
    palco.append(balao);
    raiz.append(palco);
    const largura = Math.min(raiz.clientWidth || 360, 540);
    const alt = Math.round(Math.min(largura * 0.95, Math.max(250, innerHeight * 0.42)));
    desenharRetrato(cv, atend, { largura, altura: alt, decor: dados().decor, expr: chegou ? 'feliz' : 'normal', escuro: escuro() });
    const grade = el('div', 'salao-estacoes');
    for (const e of S.ESTACOES) {
      const p = e.id === 'pele' ? S.brilhoDaPele(atend.log) : S.progressoDaEstacao(e.id, atend.log);
      const temPedido = pedido.some((it) => S.TIPOS_PEDIDO[it.t]?.estacao === e.id && !S.itemCumprido(atend.look, it));
      const b = el('button', `salao-estacao salao-estacao-${e.id}${temPedido ? ' pedida' : ''}`, `<span class="ic">${e.icone}</span><strong>${e.curto}</strong><span class="trilho"><i style="width:${Math.round(p * 100)}%"></i></span>${temPedido ? '<em>pedido</em>' : ''}`);
      b.setAttribute('aria-label', `${e.nome}: ${Math.round(p * 100)}%${temPedido ? ', tem pedido aqui' : ''}`);
      b.onclick = () => { ctl.som('clique'); estacao(e.id); };
      grade.append(b);
    }
    raiz.append(grade);
    const fim = el('button', 'botao salao-terminar', '🪞 Espelho! Terminar');
    fim.onclick = () => espelho();
    raiz.append(fim);
    ctl.status(pedido.length ? `${c.nome}: ${S.textoDoPedido(pedido)}` : `${c.nome} está na cadeira`);
  }

  async function sairDoAtendimento() {
    if (atend.log.length && !(await pergunta(`Sair agora? ${S.clientePorId(atend.look.c).nome} vai embora sem terminar.`, 'Sair', 'Ficar'))) return;
    ctl.apagar();
    atend = null; sessao = null;
    menu();
  }

  function estacao(id) {
    limpar();
    pararCena = abrirEstacao({
      raiz, ctl, atend, estacao: id, dados: dados(), demo,
      ao: {
        voltar: () => { pararCena = null; cadeira(); },
        comprar: (chave) => comprar(chave),
        dados: () => dados(),
        mudou: () => {},
      },
    });
  }

  // ---------- Espelho ----------
  function espelho() {
    const c = S.clientePorId(atend.look.c);
    const r = S.avaliar(atend.pedido, atend.look, atend.log);
    const segundos = (Date.now() - atend.tIni) / 1000;
    const rapido = segundos <= S.TEMPO_POR_CLIENTE;
    const gorj = S.gorjeta(r.estrelas, rapido && atend.pedido.length > 0);
    const reg = S.registrarAtendimento(dados(), { look: atend.look, estrelas: r.estrelas, gorjeta: gorj });
    prefs.salao = reg.dados;
    if (reg.ganhas) prefs.carteira = { ...prefs.carteira, moedas: moedas() + reg.ganhas };
    guardar();
    sessao.estrelas.push(r.estrelas);
    sessao.gorjetas += reg.ganhas;
    limpar();
    raiz.classList.add('salao-no-espelho');
    raiz.append(barra('Espelho', () => {}, ' '));
    raiz.querySelector('.salao-voltar').hidden = true;
    const moldura = el('div', 'salao-espelho');
    const antes = el('div', 'antes', '<small>Antes</small>');
    antes.append(A.miniatura(S.novoLook(c.id), 92, { expr: 'normal' }));
    const depois = el('div', 'depois');
    const cv = el('canvas');
    depois.append(cv);
    const largura = Math.min((raiz.clientWidth || 360) - 40, 380);
    desenharRetrato(cv, atend, { largura, altura: Math.round(largura * 1.05), decor: dados().decor, expr: r.estrelas >= 2 ? 'uau' : r.estrelas === 1 ? 'feliz' : 'hmm', fundo: true, escuro: escuro() });
    moldura.append(depois, antes);
    raiz.append(moldura);
    const f0 = REACOES[r.reacao][Math.floor(Math.random() * REACOES[r.reacao].length)];
    const fala = Array.isArray(f0) ? fem(atend.look.c, ...f0) : f0;
    setTimeout(() => { if (moldura.isConnected) voz.contar([[F.vozDoCliente(atend.look.c), fala]]); }, 700);
    const res = el('div', 'salao-resultado');
    res.innerHTML = `<p class="fala">“${fala}”</p><div class="estrelas" aria-label="${r.estrelas} de 3 estrelas">${[1, 2, 3].map((k) => `<i class="${k <= r.estrelas ? 'ok' : ''}" style="--d:${k * 0.25}s">★</i>`).join('')}</div>`;
    if (atend.pedido.length) res.innerHTML += `<ul class="itens">${r.itens.map((it) => `<li class="${it.ok ? 'ok' : 'nao'}">${A.iconeItem(it)}<span>${S.textoDoItem(it)}</span><b>${it.ok ? '✓' : '✗'}</b></li>`).join('')}</ul>`;
    if (r.capricho.ok) res.innerHTML += '<p class="capricho ok">✨ Tudo com capricho!</p>';
    else res.innerHTML += `<p class="capricho">Para caprichar mais: ${r.capricho.textos.slice(0, 2).map((t) => t.toLowerCase()).join('; ')}.</p>`;
    if (reg.ganhas) res.innerHTML += `<p class="ganho">Gorjeta: +${reg.ganhas} ${MOEDA}${rapido && atend.pedido.length ? ' <small>(rapidinho!)</small>' : ''}</p>`;
    else if (gorj > 0) res.innerHTML += '<p class="sem">As gorjetas de hoje já acabaram. Volte amanhã! 🌙</p>';
    res.innerHTML += '<p class="sem">📸 A foto foi para o mural.</p>';
    raiz.append(res);
    const acoes = el('div', 'salao-pergunta-acoes coluna');
    if (sessao.modo === 'dia') {
      if (sessao.idx < sessao.fila.length - 1) {
        const prox = el('button', 'botao', 'Próximo cliente ▶');
        prox.onclick = () => { ctl.som('clique'); sessao.idx++; atend = novoAtendimento(sessao.fila[sessao.idx].c, sessao.fila[sessao.idx].itens); chegada(); };
        acoes.append(prox);
      } else {
        const fecha = el('button', 'botao', '🌙 Fechar o salão');
        fecha.onclick = () => fimDoDia();
        acoes.append(fecha);
      }
    } else {
      const nova = el('button', 'botao', 'Atender outro cliente');
      nova.onclick = () => { ctl.som('clique'); atend = null; escolherCliente(); };
      const m = el('button', 'botao secundario', 'Menu');
      m.onclick = () => { ctl.som('clique'); atend = null; menu(); };
      acoes.append(nova, m);
      ctl.fim(r.estrelas ? 'vitoria' : 'derrota', `${c.nome}: ${r.estrelas} ${r.estrelas === 1 ? 'estrela' : 'estrelas'}!${reg.ganhas ? ` +${reg.ganhas} 🪙` : ''}`, null, { estrelas: r.estrelas, pontos: r.pontos });
    }
    raiz.append(acoes);
    const novas = darConquistas({ log: atend.log, look: atend.look });
    somSalao(r.estrelas >= 2 ? 'uau' : r.estrelas === 1 ? 'etapa' : 'hmm');
    vibrar(r.estrelas >= 2 ? [20, 40, 20] : 15);
    if (r.estrelas >= 2 && !calmo) confete(moldura);
    if (sessao.modo === 'dia') ctl.salvar({ modo: 'dia', n: sessao.n, idx: Math.min(sessao.idx + 1, sessao.fila.length - 1), estrelas: sessao.estrelas, gorjetas: sessao.gorjetas, look: S.novoLook(sessao.fila[Math.min(sessao.idx + 1, sessao.fila.length - 1)].c), log: [], pedido: [] });
    if (sessao.modo === 'dia' && sessao.idx >= sessao.fila.length - 1) ctl.apagar();
    if (demo) demo.resultado = { estrelas: r.estrelas, itens: r.itens.map((i) => i.ok), capricho: r.capricho.quebradas, novas };
  }

  function confete(alvo) {
    const cores = ['#ff7eb6', '#ffd23f', '#9a5cf0', '#47d6c4', '#4d9cff'];
    for (let k = 0; k < 26; k++) {
      const p = el('i', 'salao-confete');
      p.style.left = `${Math.random() * 100}%`;
      p.style.background = cores[k % cores.length];
      p.style.animationDelay = `${Math.random() * 0.5}s`;
      p.style.setProperty('--x', `${(Math.random() - 0.5) * 120}px`);
      alvo.append(p);
      setTimeout(() => p.remove(), 2400);
    }
  }

  function fimDoDia() {
    const n = sessao.n;
    const est = S.estrelasDoDia(sessao.estrelas);
    const reg = S.registrarDia(dados(), n, est);
    prefs.salao = reg.dados;
    if (reg.moedas) prefs.carteira = { ...prefs.carteira, moedas: moedas() + reg.moedas };
    guardar();
    ctl.apagar();
    limpar();
    raiz.append(barra(`Dia ${n}`, () => mapa(n)));
    const caixa = el('div', 'salao-fimdia');
    caixa.innerHTML = `<div class="sol">🌙</div><h3>${est ? 'O salão fechou! Dia de sucesso!' : 'O salão fechou'}</h3>
      <div class="estrelas">${[1, 2, 3].map((k) => `<i class="${k <= est ? 'ok' : ''}" style="--d:${k * 0.25}s">★</i>`).join('')}</div>
      <p>${sessao.estrelas.map((e, k) => `${S.clientePorId(sessao.fila[k].c).nome}: ${'★'.repeat(e)}${'☆'.repeat(3 - e)}`).join(' · ')}</p>
      ${reg.moedas ? `<p class="ganho">+${reg.moedas} ${MOEDA} pelas estrelas do dia</p>` : est && reg.antes >= est ? '<p class="sem">Faça mais estrelas que antes para ganhar moedas.</p>' : ''}
      ${sessao.gorjetas ? `<p class="ganho">+${sessao.gorjetas} ${MOEDA} de gorjetas</p>` : ''}`;
    raiz.append(caixa);
    const acoes = el('div', 'salao-pergunta-acoes coluna');
    if (est && n < S.TOTAL_DIAS) {
      const prox = el('button', 'botao', `Dia ${n + 1} ▶`);
      prox.onclick = () => { ctl.som('clique'); comecarDia(n + 1); };
      acoes.append(prox);
    }
    const de = el('button', `botao${est ? ' secundario' : ''}`, est ? 'Ver o mapa' : 'Tentar de novo');
    de.onclick = () => { ctl.som('clique'); if (est) mapa(n); else comecarDia(n); };
    acoes.append(de);
    raiz.append(acoes);
    darConquistas({});
    ctl.fim(est ? 'vitoria' : 'derrota', `Dia ${n}: ${est} ${est === 1 ? 'estrela' : 'estrelas'}!${reg.moedas + sessao.gorjetas ? ` +${reg.moedas + sessao.gorjetas} 🪙` : ''}`, null, { nivel: n, estrelas: est, moedas: reg.moedas });
    if (demo) demo.fimDia = { n, estrelas: est, moedas: reg.moedas };
    sessao = null; atend = null;
  }

  // ---------- Mapa dos dias ----------
  function mapa(foco = null) {
    limpar();
    ctl.status('');
    raiz.append(barra('Dia de Salão', menu));
    const d = dados();
    const est = S.totalEstrelas(d);
    const prox = S.proximoDia(d);
    raiz.append(el('div', 'salao-carteira', `<span>⭐ <b>${est}</b> de ${S.TOTAL_DIAS * 3}</span><span>Próximo: <b>dia ${prox}</b></span>`));
    const ESP = 86; const TOPO = 74;
    const pos = (n) => ({ x: 50 + Math.sin(n * 0.9) * 30, y: TOPO + (n - 1) * ESP + Math.floor((n - 1) / S.POR_LUGAR) * 66 });
    const altura = pos(S.TOTAL_DIAS).y + 70;
    const caminho = el('div', 'salao-mapa');
    caminho.style.height = `${altura}px`;
    let html = '';
    S.LUGARES.forEach((l, k) => {
      const y0 = pos(k * S.POR_LUGAR + 1).y - 68;
      const y1 = k === S.LUGARES.length - 1 ? altura : pos((k + 1) * S.POR_LUGAR + 1).y - 68;
      html += `<div class="salao-regiao" style="top:${y0}px;height:${y1 - y0}px;--c1:${l.cor[0]};--c2:${l.cor[1]}"><span>${l.icone} ${l.nome}</span></div>`;
    });
    const pts = Array.from({ length: S.TOTAL_DIAS }, (_, k) => pos(k + 1));
    html += `<svg class="salao-trilha" viewBox="0 0 100 ${altura}" preserveAspectRatio="none"><path d="M${pts.map((p) => `${p.x} ${p.y}`).join(' L')}" /></svg>`;
    for (const dia of S.DIAS) {
      const p = pos(dia.n);
      const e = d.dias[dia.n] ?? 0;
      const aberto = S.diaLiberado(d, dia.n);
      const estado = !aberto ? 'trancado' : dia.n === prox && !e ? 'atual' : e ? 'feito' : 'aberto';
      html += `<button class="salao-dia ${estado}" data-dia="${dia.n}" style="left:${p.x}%;top:${p.y}px" aria-label="Dia ${dia.n}${aberto ? `, ${e} estrelas` : ', trancado'}">
        ${aberto ? `<b>${dia.n}</b>` : '🔒'}<span class="qtd">${dia.clientes.length > 1 ? `${dia.clientes.length}👤` : '👤'}</span>
        ${aberto ? `<span class="est">${[1, 2, 3].map((k) => `<i class="${k <= e ? 'ok' : ''}">★</i>`).join('')}</span>` : ''}</button>`;
    }
    caminho.innerHTML = html;
    const detalhe = el('div', 'salao-mapa-detalhe');
    detalhe.hidden = true;
    caminho.querySelectorAll('.salao-dia').forEach((b) => {
      b.onclick = () => {
        const n = Number(b.dataset.dia);
        if (!S.diaLiberado(dados(), n)) { ctl.som('erro'); ctl.status(`Termine o dia ${n - 1} para abrir este.`); return; }
        ctl.som('clique');
        mostrarDia(detalhe, n);
      };
    });
    raiz.append(caminho, detalhe);
    const alvo = caminho.querySelector(`[data-dia="${foco ?? prox}"]`);
    requestAnimationFrame(() => alvo?.scrollIntoView({ block: 'center', behavior: 'instant' }));
  }

  function mostrarDia(detalhe, n) {
    const dia = S.diaPorNumero(n);
    const e = dados().dias[n] ?? 0;
    detalhe.hidden = false;
    detalhe.innerHTML = '';
    const caixa = el('div', 'salao-pedido');
    caixa.append(el('p', 'topo', `<small>${S.LUGARES.find((l) => l.id === dia.lugar).nome}</small><b>Dia ${n}: ${dia.clientes.length} ${dia.clientes.length === 1 ? 'cliente' : 'clientes'}</b>`));
    for (const f of dia.clientes) {
      const linha = el('div', 'cli');
      linha.append(A.miniatura(S.novoLook(f.c), 52));
      linha.append(el('div', 'txt', `<b>${S.clientePorId(f.c).nome}</b><span class="icones">${f.itens.map((it) => A.iconeItem(it)).join('')}</span><small>${S.textoDoPedido(f.itens)}</small>`));
      caixa.append(linha);
    }
    caixa.append(el('p', 'metas', `${'★'.repeat(e)}${'☆'.repeat(3 - e)} · Estrelas pelo pedido certinho e pelo capricho`));
    const acoes = el('div', 'salao-pergunta-acoes');
    const fechar = el('button', 'botao secundario', 'Fechar');
    fechar.onclick = () => { detalhe.hidden = true; };
    const ir = el('button', 'botao', e ? 'Jogar de novo' : 'Abrir o salão');
    ir.onclick = () => { ctl.som('clique'); comecarDia(n); };
    acoes.append(fechar, ir);
    caixa.append(acoes);
    detalhe.append(caixa);
    ir.focus({ preventScroll: true });
  }

  function comecarDia(n) {
    const dia = S.diaPorNumero(n);
    ctl.apagar();
    sessao = { modo: 'dia', n, fila: dia.clientes, idx: 0, estrelas: [], gorjetas: 0 };
    atend = novoAtendimento(dia.clientes[0].c, dia.clientes[0].itens);
    chegada();
  }

  // ---------- Loja ----------
  function loja() {
    limpar();
    ctl.status('');
    raiz.append(barra('Loja', menu));
    const d = dados();
    const porCat = new Map();
    for (const chave of S.LOJA) { const [cat] = chave.split(':'); if (!porCat.has(cat)) porCat.set(cat, []); porCat.get(cat).push(chave); }
    const ordem = ['cliente', 'tinta', 'esmalte', 'paleta', 'batom', 'acessorio', 'desenho', 'adesivo', 'pinturinha', 'decor-parede', 'decor-cadeira', 'decor-espelho', 'decor-planta'];
    for (const cat of ordem) {
      const lst = porCat.get(cat);
      if (!lst) continue;
      raiz.append(el('p', 'salao-rotulo', S.NOMES_CATALOGO[cat]));
      const grade = el('div', 'salao-loja');
      for (const chave of lst) {
        const { id, item } = S.itemDaLoja(chave);
        const tem = S.tem(d, chave);
        const linha = el('div', `salao-item${tem ? ' tem' : ''}`, `<span class="prev"></span><span class="txt"><b>${item.nome}</b></span>`);
        const prev = linha.querySelector('.prev');
        if (cat === 'cliente') prev.append(A.miniatura(S.novoLook(id), 44, { fundo: false }));
        else if (cat === 'paleta') prev.innerHTML = `<span class="paleta">${S.SOMBRAS.filter((s) => s.paleta === id).map((s) => `<i style="background:${s.cor}"></i>`).join('')}</span>`;
        else if (cat === 'tinta') prev.innerHTML = A.iconeItem({ t: 'cabeloCor', v: id });
        else if (cat === 'esmalte') prev.innerHTML = A.svgFerramenta('esmalte', item.efeito === 'holo' ? '#d8c8ff' : item.cor);
        else if (cat === 'batom') prev.innerHTML = A.iconeItem({ t: 'batom', v: id });
        else if (cat === 'acessorio') prev.innerHTML = A.iconeItem({ t: 'acessorio', v: id });
        else if (cat === 'desenho') prev.innerHTML = A.iconeItem({ t: 'unhaDesenho', v: id });
        else if (cat === 'adesivo') prev.innerHTML = `<canvas width="88" height="88"></canvas>`;
        else if (cat === 'pinturinha') prev.innerHTML = `<canvas width="88" height="88"></canvas>`;
        else prev.innerHTML = `<i class="amostra" style="background:${item.cor}"></i>`;
        const cvp = prev.querySelector('canvas');
        if (cvp) { const cc = cvp.getContext('2d'); cc.scale(2, 2); if (cat === 'adesivo') A.desenharAdesivo(cc, id, 22, 24, 15); else A.desenharPinturinha(cc, id, 22, 24, 1.6); }
        let bt;
        if (cat.startsWith('decor-') && tem) {
          const cdec = cat.slice(6);
          const usando = d.decor[cdec] === id;
          bt = el('button', usando ? 'botao secundario pequeno' : 'botao pequeno', usando ? '✓ No salão' : 'Usar');
          bt.disabled = usando;
          bt.onclick = () => { prefs.salao = S.usarDecor(dados(), cdec, id); darConquistas({}); guardar(); ctl.som('clique'); loja(); };
        } else {
          bt = el('button', tem ? 'botao secundario pequeno' : 'botao pequeno', tem ? '✓ Seu' : `${MOEDA} ${item.preco}`);
          bt.disabled = tem;
          bt.setAttribute('aria-label', tem ? `${item.nome}: já é seu` : `Comprar ${item.nome} por ${item.preco} moedas`);
          bt.onclick = async () => { if (await comprar(chave)) loja(); };
        }
        linha.append(bt);
        grade.append(linha);
      }
      raiz.append(grade);
      if (cat === 'decor-planta') {
        // decoração de graça para voltar ao começo
        const volta = el('div', 'salao-decor-gratis');
        for (const cdec of Object.keys(S.DECOR)) {
          const it = S.DECOR[cdec][0];
          if (d.decor[cdec] === it.id) continue;
          const b = el('button', 'botao secundario pequeno', `${S.NOMES_DECOR[cdec]}: voltar para ${it.nome.toLowerCase()}`);
          b.onclick = () => { prefs.salao = S.usarDecor(dados(), cdec, it.id); guardar(); ctl.som('clique'); loja(); };
          volta.append(b);
        }
        if (volta.children.length) raiz.append(volta);
      }
    }
    raiz.append(el('p', 'salao-aviso', `As moedas ${MOEDA} são as mesmas dos outros jogos: ganhe nos dias de salão, na Pescaria, na Corrida…`));
    if (demo) demo.loja = true;
  }

  // ---------- Mural ----------
  function mural() {
    limpar();
    ctl.status('');
    raiz.append(barra('Mural de fotos', menu));
    const d = dados();
    if (!d.mural.length) { raiz.append(el('p', 'salao-vazio', 'O mural está vazio. Cada cliente atendido ganha uma foto de antes e depois aqui! 📸')); return; }
    const grade = el('div', 'salao-mural');
    [...d.mural].reverse().forEach((m, k) => {
      const b = el('button', 'salao-foto');
      b.style.setProperty('--r', `${((k * 37) % 7) - 3}deg`);
      const dupla = el('span', 'dupla');
      const a = A.miniatura(S.novoLook(m.look.c), 48, { cor1: '#f4f4f4', cor2: '#dcdcdc' }); a.classList.add('antes');
      dupla.append(a, A.miniatura(m.look, 84));
      b.append(dupla, el('span', 'legenda', `${S.clientePorId(m.look.c).nome} <b>${'★'.repeat(m.e)}</b>`));
      b.setAttribute('aria-label', `Foto de ${S.clientePorId(m.look.c).nome}, ${m.e} estrelas`);
      b.onclick = () => { ctl.som('clique'); detalheFoto(m); };
      grade.append(b);
    });
    raiz.append(grade);
  }
  function detalheFoto(m) {
    const fundo = el('div', 'salao-pergunta');
    const caixa = el('div', 'salao-pergunta-caixa salao-detalhe');
    const quando = m.t ? new Date(m.t).toLocaleDateString('pt-BR') : '';
    const dupla = el('div', 'dupla');
    const a = el('div', 'antes', '<small>Antes</small>'); a.append(A.miniatura(S.novoLook(m.look.c), 90));
    const dd = el('div', 'depois', '<small>Depois</small>'); dd.append(A.miniatura(m.look, 150, { expr: m.e >= 2 ? 'feliz' : 'normal' }));
    dupla.append(a, dd);
    caixa.append(dupla);
    const u = m.look.unhas;
    const chips = [];
    if (u.cor) chips.push(`<i class="unha" style="--c:${S.porId(S.ESMALTES, u.cor).cor}"></i>`);
    if (u.franc) chips.push('<span>francesinha</span>');
    for (const id of u.desenhos) chips.push(`<span>${S.porId(S.DESENHOS, id).nome.toLowerCase()}</span>`);
    caixa.append(el('p', '', `<b>${S.clientePorId(m.look.c).nome}</b> · ${'★'.repeat(m.e)}${'☆'.repeat(3 - m.e)}${quando ? ` · ${quando}` : ''}`));
    if (chips.length) caixa.append(el('div', 'salao-chips-unha', `💅 ${chips.join('')}`));
    const acoes = el('div', 'salao-pergunta-acoes');
    const ba = el('button', 'botao secundario', '🗑️ Tirar do mural');
    const bf = el('button', 'botao', 'Fechar');
    ba.onclick = () => { prefs.salao = S.apagarDoMural(dados(), m.t); guardar(); fundo.remove(); ctl.som('clique'); mural(); };
    bf.onclick = () => fundo.remove();
    acoes.append(ba, bf);
    caixa.append(acoes);
    fundo.append(caixa);
    raiz.append(fundo);
  }

  // ---------- Conquistas ----------
  function conquistas() {
    limpar();
    raiz.append(barra('Conquistas', menu));
    const d = dados();
    const lst = el('div', 'salao-conquistas');
    for (const c of S.CONQUISTAS) {
      const tem = d.conquistas[c.id] !== undefined;
      lst.append(el('div', `salao-conq${tem ? ' tem' : ''}`, `<span class="ic">${tem ? c.icone : '🔒'}</span><span><b>${c.nome}</b><small>${c.texto}</small></span>`));
    }
    raiz.append(lst);
  }

  // ---------- desenho do topo ----------
  function heroiSvg() {
    return `<svg viewBox="0 0 320 150" role="img" aria-label="Salão de beleza com espelho, cadeira e esmaltes">
      <defs>
        <linearGradient id="sh-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--salao-f1)"/><stop offset="1" stop-color="var(--salao-f2)"/></linearGradient>
        <linearGradient id="sh-e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef7ff"/><stop offset="1" stop-color="#bcd8f2"/></linearGradient>
      </defs>
      <rect width="320" height="150" fill="url(#sh-f)"/>
      <g opacity=".55" fill="#fff">${Array.from({ length: 9 }, (_, k) => `<rect x="${k * 36}" width="16" height="150"/>`).join('')}</g>
      <rect y="128" width="320" height="22" fill="#f3c6d9" opacity=".7"/>
      <g transform="translate(160 64)">
        <ellipse rx="56" ry="62" fill="#f0d7a0"/><ellipse rx="46" ry="52" fill="url(#sh-e)"/>
        ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<circle cx="${Math.cos((k / 10) * 6.283) * 56}" cy="${Math.sin((k / 10) * 6.283) * 62}" r="4.5" fill="#fff6c8" class="salao-luz" style="animation-delay:${k * 0.15}s"/>`).join('')}
        <path d="M-30 6c0-24 12-36 30-36s30 12 30 36c0 14-4 30-8 40h-44c-4-10-8-26-8-40z" fill="#9a5cf0"/>
        <ellipse cy="10" rx="20" ry="23" fill="#e7b088"/>
        <path d="M-22 0c3-15 12-21 22-21s19 6 22 21c-9-8-35-8-44 0z" fill="#9a5cf0"/>
        <path d="M14 -24c-6-8-16-7-15 1 1 6 10 3 15-1zM14 -24c6-8 16-7 15 1-1 6-10 3-15-1z" fill="#ff5d8f"/>
        <ellipse cx="-8" cy="10" rx="3" ry="3.6" fill="#2a1a24"/><ellipse cx="8" cy="10" rx="3" ry="3.6" fill="#2a1a24"/>
        <circle cx="-9" cy="9" r="1" fill="#fff"/><circle cx="7" cy="9" r="1" fill="#fff"/>
        <path d="M-5 20q5 4 10 0" stroke="#ee3f5c" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <ellipse cx="-13" cy="17" rx="4" ry="2.4" fill="#ff8fb0" opacity=".7"/><ellipse cx="13" cy="17" rx="4" ry="2.4" fill="#ff8fb0" opacity=".7"/>
      </g>
      <g transform="translate(36 96)"><rect x="0" y="10" width="20" height="26" rx="6" fill="#ff7eb6"/><rect x="5" y="0" width="10" height="12" rx="2" fill="#3a2a40"/><rect x="26" y="14" width="18" height="22" rx="6" fill="#47d6c4"/><rect x="30" y="5" width="10" height="10" rx="2" fill="#3a2a40"/><rect x="50" y="12" width="18" height="24" rx="6" fill="#ffd23f"/><rect x="54" y="3" width="10" height="10" rx="2" fill="#3a2a40"/></g>
      <g transform="translate(240 92)"><path d="M4 40h22l-3-24H7z" fill="#9aa3b2"/><rect x="0" y="0" width="30" height="18" rx="9" fill="#ff8fb8"/><circle cx="26" cy="9" r="5" fill="#ffd9e8"/><rect x="40" y="6" width="10" height="34" rx="3" fill="#3a2a40"/><rect x="41" y="0" width="8" height="8" fill="#ffd23f"/><path d="M41 0v-6l8-3v9z" fill="#ee3f5c"/></g>
      <g fill="#fff"><path d="M286 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M30 30l1.5 3.5 3.5 1.5-3.5 1.5L30 40l-1.5-3.5L25 35l3.5-1.5z"/></g>
    </svg>`;
  }

  // API para os testes no navegador
  const apiDemo = {
    tela: () => raiz.className,
    dados: () => dados(),
    sessao: () => (sessao ? { ...sessao, fila: sessao.fila?.map((f) => f.c) } : null),
    atend: () => (atend ? { look: JSON.parse(JSON.stringify(atend.look)), log: [...atend.log], pedido: atend.pedido } : null),
    ferramentas: (est) => ferramentasDe(est).map((f) => f.id),
  };
  if (demo) Object.assign(demo, apiDemo);

  menu();
  return { reiniciar: () => { atend = null; sessao = null; menu(); } };
}
