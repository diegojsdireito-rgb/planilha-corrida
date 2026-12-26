// Telas. As contas ficam em motor.js; aqui só se mostra e se recolhe o que a pessoa digita.
import * as M from './motor.js';
import { exemplo, vazio } from './exemplo.js';
import * as A from './avisos.js';
import * as G from './google.js';
import { CHAVE_GOOGLE } from './chave-google.js';
import * as C from './copias.js';
import { montarPdf, intervalo, CORES, MOLDURAS } from './impressao.js';
import { graficoMeses, pizza, maiores, corDe } from './graficos.js';

const VERSAO = '2.5'; // a mesma de sw.js
const $ = (s) => document.querySelector(s);
const h = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const hoje = () => M.iso(new Date());
const R = (v) => (Math.abs(v) < 0.005 ? 0 : v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const N = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
const campoN = (v) => (v == null ? '' : String(Math.round(v * 1e4) / 1e4).replace('.', ','));
const PL = { un: ['unidade', 'unidades'], bdj: ['bandeja', 'bandejas'], pct: ['pacote', 'pacotes'], lata: ['lata', 'latas'], L: ['litro', 'litros'], kg: ['kg', 'kg'] };
const Q = (v, un) => {
  const m = M.MENORES[un];
  if (m && v && Math.abs(v) < 1) return `${N(Math.round(v * m[1]))} ${m[0]}`;
  return `${N(v)} ${PL[un][Math.abs(v) >= 2 || v === 0 ? 1 : 0]}`;
};
const dt = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => M.dataDe(s).toLocaleDateString('pt-BR', o);
const curta = (s) => dt(s, { day: '2-digit', month: '2-digit' });
const quando = (s) => { const n = Math.round((M.dataDe(s) - M.dataDe(hoje())) / 864e5); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : dt(s, { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', ''); };
const horas = (m) => { const t = Math.round(m); return t < 60 ? `${t} min` : `${Math.floor(t / 60)}h${t % 60 ? String(t % 60).padStart(2, '0') : ''}`; };
const nomeMes = (m) => dt(`${m}-15`, { month: 'long', year: 'numeric' });
const outroMes = (m, n) => { const d = M.dataDe(`${m}-15`); d.setMonth(d.getMonth() + n); return M.iso(d).slice(0, 7); };
const ico = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const VISTO = ico('M5 12.5l4.5 4.5L19 7.5');

// ---------- Guardar ----------
const CHAVE = 'confeitaria-v1';
let db;
try { db = JSON.parse(localStorage.getItem(CHAVE)); } catch { /* sem armazenamento: usa o exemplo */ }
const inteiro = (d) => M.juntarClientes({ ...vazio(), ...d });
if (!db?.insumos) db = exemplo(hoje());
db = inteiro(db);
let ui = { ge: '', gq: '3', gm: 'resumo', gs: '', gt: 'colunas', gn: '6', gp: 'custos', gk: 'pizza', lado: 'comprar', sub: 'contas', cli: 'todos', sit: 'todos', mais: 1, ra: hoje().slice(0, 7), rb: outroMes(hoje().slice(0, 7), -1), aba: 'inicio', pmes: '', per: '7', de: hoje(), ate: M.somaDias(hoje(), 7), ver: 'tudo', modo: 'lista', mes: hoje().slice(0, 7), dia: hoje(), busca: '', est: 'todos', fin: hoje().slice(0, 7), folha: null, gasto: '', esc: 'dia' };
let antes = null, relogio;

const acha = (lista, id) => db[lista].find((x) => x.id === id);
const prod = (id) => acha('produtos', id) || { nome: 'Produto', un: '', receita: [], rende: 1 };
const vivos = (l) => db[l].filter((x) => !x.arquivado).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
const nomes = (p) => p.itens.map((i) => `${N(i.qtd)} ${unv(prod(i.produto), i.qtd)}`).join(' + ');
// "3 bolo de morango" soa mal: bolos aparecem como "3× Bolo de morango", e litro ou cento com a unidade.
function unv(p, q) { return /^(litro|cento|kg|fatia|pote|bandeja|unidade)$/.test(p.un) ? `${p.un}${q >= 2 && p.un !== 'kg' ? 's' : ''} de ${p.nome.toLowerCase()}` : `× ${p.nome.toLowerCase()}`; }

function mudar(texto, fn) {
  const foto = JSON.stringify(db);
  const r = fn();
  if (r === false) return;
  antes = foto;
  salvar(); pintar(); avisar(typeof r === 'string' ? r : texto, true);
}
let guardou = true;
function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(db)); guardou = true; } catch { guardou = false; } cop.mudou = C.carimbo(new Date()); guardarCop(); googleSozinho(); }
function avisar(t, desfaz) {
  if (!guardou) t = 'Atenção: não coube no aparelho, e a última mudança não ficou guardada. Desfaça, tire algumas fotos ou apague histórico antigo em Memória.';
  const a = $('#aviso');
  a.innerHTML = `<span>${h(t)}</span>${desfaz ? '<button type="button" data-a="desfazer">Desfazer</button>' : ''}`;
  a.classList.add('on'); clearTimeout(relogio); relogio = setTimeout(() => a.classList.remove('on'), 7000);
}

// ---------- Período, usado na Agenda e em Comprar ----------
const PER = [['0', 'Hoje'], ['1', 'Amanhã'], ['3', '3 dias'], ['7', '7 dias'], ['sem', 'Próxima semana'], ['30', '30 dias'], ['x', 'Escolher datas']];
function faixa() {
  const t = hoje();
  if (ui.per === 'x') return ui.de <= ui.ate ? [ui.de, ui.ate] : [ui.ate, ui.de];
  if (ui.per === 'sem') return intervalo('semana', M.somaDias(t, 7));
  return ui.per === '1' ? [M.somaDias(t, 1), M.somaDias(t, 1)] : [t, M.somaDias(t, +ui.per)];
}
const escolha = (nome, lista, atual) => lista.map(([v, t]) => `<button type="button" data-a="ui" data-k="${nome}" data-v="${v}" aria-pressed="${v === atual}">${t}</button>`).join('');
const periodo = () => `<div class="chips" role="group" aria-label="Período">${escolha('per', PER, ui.per)}</div>
${ui.per === 'x' ? `<div class="g2"><label>De<input type="date" id="pde" data-ui="de" value="${ui.de}"></label><label>Até<input type="date" id="pate" data-ui="ate" value="${ui.ate}"></label></div>` : ''}`;

// ---------- Agenda ----------
const SIT = { aberto: ['A produzir', ''], produzido: ['Pronto', 'gema'], entregue: ['Entregue', 'ok'] };
const selo = (p) => { const atraso = p.status !== 'entregue' && p.entrega.slice(0, 10) < hoje(); return `<span class="selo ${atraso ? 'ruim' : SIT[p.status][1]}">${atraso ? 'Atrasado' : SIT[p.status][0]}</span>`; };
const mini = (p) => { const l = p.itens.map((i) => prod(i.produto)).filter((x) => x.foto); return l.length ? `<span class="minis">${l.slice(0, 3).map((x) => `<img src="${h(x.foto)}" alt="${h(x.nome)}">`).join('')}</span>` : ''; };
const TIPO = { mercado: 'Mercado', producao: 'Cozinha', outro: 'Tarefa' };

// Procura sem ligar para acento nem maiúscula, e com as palavras em qualquer ordem.
const plano = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const combina = (texto, b) => { const t = plano(texto); return plano(b).split(/\s+/).every((x) => t.includes(x)); };
const textoCli = (c) => `${c.nome} ${c.fone} ${c.fone.replace(/\D/g, '')} @${c.insta}`;
const textoPed = (p) => `${p.cliente} ${p.balcao ? 'pronta entrega' : ''} ${nomes(p)} ${p.obs} ${M.contatoDe(db, p)}`;
const campoBusca = (rot, dica = '') => `<label>${rot}<input id="busca" type="search" data-ui="busca" value="${h(ui.busca)}" placeholder="${dica}" autocomplete="off" enterkeyhint="search"></label>`;
const liCliente = ({ c, f }) => `<div class="desl"><button type="button" class="tras" data-a="excluircliente" data-id="${c.id}" tabindex="-1" aria-hidden="true">Excluir</button><div class="item cli"><button type="button" class="abrir" data-a="vercliente" data-id="${c.id}"><b>${h(c.nome)}</b><small>${f.entregues ? `${f.entregues === 1 ? '1 entregue' : `${f.entregues} entregues`}, ${R(f.total)}. Último em ${curta(f.ultimo)}/${f.ultimo.slice(2, 4)}` : f.abertos ? `${f.abertos === 1 ? '1 pedido' : `${f.abertos} pedidos`} por entregar` : 'Sem pedidos'}</small>${f.entregues || f.abertos ? '<span class="ver">Ver compras e pagamentos</span>' : ''}</button>${seloCli(f)}</div></div>`;
const comValor = (p) => comData(p, M.dataPedido(p)).replace(/<small>Entregar (.*?)<\/small>/, (_, x) => `<small>${x}. ${R(M.totalPedido(p))}</small>`);
// Pesquisa do Início: clientes, pedidos e produtos de uma vez.
function achados(b) {
  const cs = db.clientes.filter((c) => combina(textoCli(c), b)).sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR')), ps = db.pedidos.filter((p) => combina(textoPed(p), b)).sort((x, y) => M.dataPedido(y).localeCompare(M.dataPedido(x))), pr = vivos('produtos').filter((p) => combina(p.nome, b));
  const mais = (l, v) => (l.length > 5 ? `<div><button type="button" class="b v" data-a="parte" data-v="${v}" data-q="${h(b)}">Ver os ${l.length}</button></div>` : '');
  return [cs.length && `<h2>Clientes</h2><div class="dia">${cs.slice(0, 5).map((c) => liCliente({ c, f: M.perfilCliente(db, c.id, hoje()) })).join('')}</div>${mais(cs, 'clientes')}`, ps.length && `<h2>Pedidos</h2><div class="dia">${ps.slice(0, 5).map(comValor).join('')}</div>${mais(ps, 'pedidos')}`, pr.length && `<h2>Produtos</h2><div class="dia">${pr.slice(0, 5).map((p) => `<div class="item cli"><button type="button" class="abrir" data-a="produto" data-id="${p.id}"><b>${h(p.nome)}</b><small>${p.preco ? `${R(p.preco)} por ${h(p.un)}` : 'Sem preço de venda'}</small></button></div>`).join('')}</div>`].filter(Boolean).join('') || '<p class="mute">Nada encontrado. Confira o nome ou tente só uma parte dele.</p>';
}
const pedidosDe = (id) => db.pedidos.filter((p) => p.clienteId === id).sort((a, b) => b.entrega.localeCompare(a.entrega));
// Toque no @ abre o perfil; no telefone, a conversa ou a ligação.
function contatos(c) {
  const w = M.whats(c?.fone), tel = String(c?.fone ?? '').replace(/[^\d+]/g, ''), i = M.insta(c?.insta), a = (u, t, r) => `<a class="b s p" href="${u}" target="_blank" rel="noopener noreferrer" aria-label="${r}">${t}</a>`;
  const l = [i && a(`https://www.instagram.com/${i}/`, `@${h(i)}`, `Abrir o Instagram de ${h(c.nome)}`), w && a(`https://wa.me/${w}`, 'WhatsApp', `Conversar com ${h(c.nome)} no WhatsApp`), tel && `<a class="b s p" href="tel:${tel}" aria-label="Ligar para ${h(c.nome)}">Ligar</a>`].filter(Boolean);
  return l.length ? `<div><div class="contatos">${l.join('')}</div>${tel ? `<p class="mute">Telefone: ${h(c.fone)}</p>` : ''}</div>` : '';
}
const quem = (p, vazio = 'Sem nome') => p.cliente || (p.balcao ? 'Pronta entrega' : vazio);
const liPedido = (p) => `<div class="item"><time>${p.entrega.slice(11, 16)}</time><button type="button" class="abrir" data-a="pedido" data-id="${p.id}"><b>${h(quem(p))}</b><small>Entregar ${h(nomes(p))}</small>${mini(p)}</button>${selo(p)}</div>`;
const liProduzir = (p) => (p.plano ? `<div class="item"><time>${p.horaProduzir || 'Fazer'}</time><button type="button" class="abrir" data-a="fornada" data-id="${p.id}"><b>${h(nomes(p))}</b><small>Para vender, sem encomenda. ${horas(M.minutosDe(db, p.itens))} de trabalho</small>${mini(p)}</button><button type="button" class="marcar" data-a="fazerplano" data-id="${p.id}" aria-label="Marcar ${h(nomes(p))} como produzido">${VISTO}</button></div>` : `<div class="item"><time>${p.horaProduzir || 'Fazer'}</time><button type="button" class="abrir" data-a="pedido" data-id="${p.id}"><b>${h(nomes(p))}</b><small>Para ${h(p.cliente || 'sem nome')}, ${quando(p.entrega.slice(0, 10))} às ${p.entrega.slice(11, 16)}. ${horas(M.minutosDe(db, p.itens))} de trabalho</small>${mini(p)}</button><button type="button" class="marcar" data-a="produzir" data-id="${p.id}" aria-label="Marcar ${h(nomes(p))} como produzido">${VISTO}</button></div>`);
function liTarefa(t) {
  let extra = TIPO[t.tipo] || 'Tarefa';
  if (t.tipo === 'mercado' && t.cobrir && !t.feita) { const l = listaMercado(t); extra = l.length ? `${l.length} ${l.length > 1 ? 'itens' : 'item'} na lista, para os pedidos até ${curta(t.cobrir)}` : `Nada falta para os pedidos até ${curta(t.cobrir)}`; }
  return `<div class="item ${t.feita ? 'feita' : ''}"><time>${t.hora || 'Tarefa'}</time><button type="button" class="abrir" data-a="tarefa" data-id="${t.id}"><b>${h(t.titulo)}</b><small>${extra}${t.repetir ? `. Repete ${t.repetir === 'mensal' ? 'todo mês' : 'toda semana'}` : ''}</small></button><button type="button" class="marcar" data-a="feita" data-id="${t.id}" aria-pressed="${!!t.feita}" aria-label="${t.feita ? 'Reabrir' : 'Concluir'} ${h(t.titulo)}">${VISTO}</button></div>`;
}
const listaMercado = (t) => M.necessidade(db, hoje(), t.cobrir).filter((x) => x.comprar > 0);

function blocoDia(d) {
  const v = ui.ver, partes = [];
  if (v !== 'entregas' && v !== 'producao') partes.push(...d.tarefas.map((t) => [t.hora || '00', liTarefa(t)]));
  if (v === 'producao') partes.push(...d.tarefas.filter((t) => t.tipo === 'producao').map((t) => [t.hora || '00', liTarefa(t)]));
  if (v === 'tudo' || v === 'producao') partes.push(...d.produzir.map((p) => [p.horaProduzir || '00', liProduzir(p)]));
  if (v === 'tudo' || v === 'entregas') partes.push(...d.entregar.map((p) => [p.entrega.slice(11), liPedido(p)]));
  if (!partes.length) return '';
  partes.sort((a, b) => a[0].localeCompare(b[0]));
  const t = quando(d.data), nome = ['hoje', 'amanhã'].includes(t) ? `${t}, ${dt(d.data, { day: 'numeric', month: 'long' })}` : dt(d.data);
  return `<section class="dia"><header><h2>${nome}</h2>${d.minutos && v !== 'entregas' && v !== 'tarefas' ? `<span class="mute">${horas(d.minutos)} de cozinha</span>` : ''}</header>${partes.map((x) => x[1]).join('')}</section>`;
}

// Quanto a produção do período gasta de cada ingrediente e se o estoque dá, já descontados os pedidos anteriores.
function gastos(de, ate) {
  const l = M.necessidade(db, de <= hoje() ? '0' : de, ate).filter((x) => x.usar > 0), f = l.filter((x) => x.comprar > 0).length;
  const per = de === ate ? `em ${curta(de)}` : `de ${curta(de)} a ${curta(ate)}`;
  const semR = avisoReceita(abertosEntre(de, ate));
  if (!l.length) return { titulo: 'Ingredientes', nota: semR, corpo: semR ? '' : `<p class="mute">Nada para produzir ${per}.</p>` };
  return { titulo: `Vai gastar ${per}`, nota: `${semR}<p class="nota ${f ? 'ruim' : 'ok'}">${f ? `<b>${f > 1 ? `Faltam ${f} itens` : 'Falta 1 item'}.</b> Os outros estão no estoque.`.replace(l.length === f ? ' Os outros estão no estoque.' : '', '') : '<b>O estoque dá para tudo.</b>'}</p>`, corpo: `<ul class="lista">${l.sort((a, b) => !!b.comprar - !!a.comprar || a.insumo.nome.localeCompare(b.insumo.nome, 'pt-BR')).map((x) => `<li><div><b>${h(x.insumo.nome)}: ${Q(x.usar, x.insumo.un)}</b><small>Tem ${Q(x.tem, x.insumo.un)}${x.antes ? `, mas pedidos anteriores usam ${Q(x.antes, x.insumo.un)}` : ''}</small></div><span class="selo ${x.comprar ? 'ruim' : 'ok'}">${x.comprar ? `Comprar ${Q(x.comprar, x.insumo.un)}` : 'Tem'}</span></li>`).join('')}</ul><p class="mute">Conta pelo dia de produzir, não pelo de entregar.</p>` };
}

// O que dá para fazer de uma vez no dia, somando os pedidos.
function levasDoDia(dia) {
  const l = M.producao(db, dia, dia).filter((x) => M.etapasDe(x.produto).some((e) => e.lote));
  if (!l.length) return '';
  return `<div class="card"><h2>Fazer junto</h2>${l.map(({ produto: p, qtd }) => `<div><b>${N(qtd)} ${h(unv(p, qtd))}</b><ul class="lista conta">${M.etapasDe(p).filter((e) => e.nome).map((e) => { const v = M.vezesDe(p, e, qtd); return `<li><span>${h(e.nome)}</span><b>${e.lote ? `${N(v)} ${v > 1 ? 'levas' : 'leva'} de até ${N(e.lote)}` : 'separado'}${e.minutos ? `, ${horas(e.minutos * v)}` : ''}</b></li>`; }).join('')}${Object.entries(M.ligado(p, qtd)).map(([k, m]) => `<li><span>${M.EQUIP[k]}</span><b>ligado ${horas(m)}</b></li>`).join('')}</ul></div>`).join('')}<p class="mute">Junta os pedidos que ainda faltam produzir neste dia.</p></div>`;
}

function atrasados() {
  const t = hoje();
  return [...db.pedidos.filter((p) => p.status !== 'entregue' && (p.entrega.slice(0, 10) < t || (p.status === 'aberto' && p.produzir < t))).map((p) => (p.status === 'aberto' ? liProduzir(p) : liPedido(p))), ...db.planos.filter((p) => p.produzir < t).map(liProduzir), ...db.tarefas.filter((x) => !x.feita && x.data < t).map(liTarefa)];
}

const SEMANA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((x) => `<small>${x}</small>`).join('');
const calendario = () => ['dia', 'semana', 'mes'].includes(ui.modo);
function celulas(ini, fim, atributos) {
  const ag = Object.fromEntries(M.agenda(db, ini, fim).map((d) => [d.data, d]));
  let c = '';
  for (let d = ini; d <= fim; d = M.somaDias(d, 1)) {
    const x = ag[d], ps = x ? [x.entregar.length && 'pe', x.produzir.length && 'pp', x.tarefas.length && 'pt'].filter(Boolean) : [];
    c += `<button type="button" class="${d === hoje() ? 'hj' : ''}" ${atributos(d)} aria-label="${dt(d)}${x ? `, ${x.entregar.length} entregas, ${x.produzir.length} produções, ${x.tarefas.length} tarefas` : ''}">${+d.slice(8)}<i>${ps.map((k) => `<span class="${k}"></span>`).join('')}</i></button>`;
  }
  return c;
}
// Um dia ou uma semana por vez, com setas para andar.
function telaPasso(topo, filtro) {
  const sem = ui.modo === 'semana', [de, ate] = intervalo(ui.modo, ui.dia), g = gastos(de, ate), aqui = de <= hoje() && hoje() <= ate;
  const nome = sem ? `${curta(de)} a ${curta(ate)}` : dt(de), que = sem ? ['Semana anterior', 'Próxima semana'] : ['Dia anterior', 'Próximo dia'];
  const dias = M.agenda(db, de, ate).map(blocoDia).join('');
  return `${topo}<div class="card"><div class="linha passo"><button type="button" class="b s p" data-a="andar" data-v="-1" aria-label="${que[0]}">‹</button><h2 aria-live="polite">${nome}</h2><button type="button" class="b s p" data-a="andar" data-v="1" aria-label="${que[1]}">›</button></div>
  ${sem ? `<div class="mes">${SEMANA}${celulas(de, ate, (d) => `data-a="verdia" data-v="${d}"`)}</div><p class="mute">Toque num dia para ver só ele.</p>` : ''}
  ${aqui ? '' : `<button type="button" class="b v" data-a="andar" data-v="0">Voltar para ${sem ? 'esta semana' : 'hoje'}</button>`}</div>
  <div class="card"><div class="linha"><h2>${g.titulo}</h2>${g.nota ? `<button type="button" class="b s p" data-a="ui" data-k="gasto" data-v="${ui.gasto ? '' : '1'}" aria-expanded="${!!ui.gasto}">${ui.gasto ? 'Esconder' : 'Ver ingredientes'}</button>` : ''}</div>${g.nota}${ui.gasto || !g.nota ? g.corpo : ''}</div>
  ${sem ? '' : levasDoDia(de)}${filtro}${dias || `<div class="card"><h2>Nada marcado ${sem ? 'nesta semana' : 'neste dia'}</h2></div>`}`;
}

function telaAgenda() {
  const [de, ate] = faixa(), b = ui.busca.trim().toLowerCase();
  const topo = `<div class="linha"><div class="seg" role="group" aria-label="Forma de ver" style="flex:1 1 340px">${escolha('modo', [['lista', 'Lista'], ['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['busca', 'Pedidos']], ui.modo)}</div><button type="button" class="b s" data-a="imprimir">Imprimir</button><button type="button" class="b s" data-a="avisos">Avisos</button></div>`;
  const filtro = `<div class="chips" role="group" aria-label="O que mostrar">${escolha('ver', [['tudo', 'Tudo'], ['producao', 'Produção'], ['entregas', 'Entregas'], ['tarefas', 'Tarefas']], ui.ver)}</div>`;
  if (ui.modo === 'busca') {
    return `${topo}${PARTE.historico()}`;
  }
  if (ui.modo === 'dia' || ui.modo === 'semana') return telaPasso(topo, filtro);
  if (ui.modo === 'mes') {
    const ini = `${ui.mes}-01`, vazios = (M.dataDe(ini).getDay() + 6) % 7, fim = M.somaDias(`${outroMes(ui.mes, 1)}-01`, -1);
    const c = '<span></span>'.repeat(vazios) + celulas(ini, fim, (d) => `data-a="ui" data-k="dia" data-v="${d}" aria-pressed="${d === ui.dia}"`);
    const d = M.agenda(db, ui.dia, ui.dia)[0], g = gastos(...intervalo(ui.esc, ui.dia));
    return `${topo}<div class="dois"><div class="card"><div class="linha"><button type="button" class="b s p" data-a="mes" data-k="mes" data-v="-1" aria-label="Mês anterior">‹</button><h2>${nomeMes(ui.mes)}</h2><button type="button" class="b s p" data-a="mes" data-k="mes" data-v="1" aria-label="Próximo mês">›</button></div><div class="mes">${SEMANA}${c}</div><div class="leg"><span style="--c:#e8365a">Entrega</span><span style="--c:var(--gema)">Produção</span><span style="--c:#4a9bd4">Tarefa</span></div></div>
    <div class="dia">${filtro}${(d && blocoDia(d)) || `<h2>${dt(ui.dia)}</h2><p class="mute">Nada marcado neste dia.</p>`}</div>
    <div class="card"><h2>${g.titulo}</h2><div class="seg" role="group" aria-label="Somar os ingredientes de">${escolha('esc', [['dia', 'Este dia'], ['semana', 'A semana'], ['mes', 'O mês']], ui.esc)}</div>${g.nota}${g.corpo}</div></div>`;
  }
  const dias = M.agenda(db, de, ate).map(blocoDia).join('');
  const falta = M.necessidade(db, hoje(), ate).filter((x) => x.comprar > 0);
  const g = gastos(de, ate), atr = atrasados();
  const prox = db.tarefas.filter((t) => t.tipo === 'mercado' && !t.feita && t.data >= hoje()).sort((x, y) => x.data.localeCompare(y.data))[0];
  const tarde = falta.length && falta[0].faltaEm < (prox?.data || '9');
  return `${topo}${periodo()}${filtro}
  ${falta.length ? `<div class="nota gema"><b>${falta.length > 1 ? `Faltam ${falta.length} itens` : 'Falta 1 item'} para os pedidos até ${curta(ate)}.</b> O primeiro a faltar é ${h(falta[0].insumo.nome.toLowerCase())}, na produção de ${quando(falta[0].faltaEm)}${prox ? (tarde ? `, e o mercado está marcado só para ${quando(prox.data)}` : '') : ', e não há ida ao mercado marcada'}.<br><button type="button" class="b" data-a="parte" data-v="comprar">Ver lista de compras</button></div>` : ''}
  <div class="card"><div class="linha"><h2>${g.titulo}</h2><button type="button" class="b s p" data-a="ui" data-k="gasto" data-v="${ui.gasto ? '' : '1'}" aria-expanded="${!!ui.gasto}">${ui.gasto ? 'Esconder' : 'Ver ingredientes'}</button></div>${ui.gasto ? g.nota + g.corpo : ''}</div>
  ${avisoCopia()}${avisoGoogle()}${atr.length ? `<section class="dia"><header><h2>Ficou para trás</h2></header>${atr.join('')}</section>` : ''}
  ${dias || `<div class="card"><h2>Nada marcado neste período</h2><p>Registre um pedido ou uma tarefa no botão amarelo.</p></div>`}`;
}

// ---------- Início ----------
// Colunas que se tocam. l: [{ v, rot, pe, nome, atr, on }], com todos os valores escritos em cima.
function colunas(l, titulo) {
  const max = Math.max(...l.map((x) => x.v), 1e-9);
  return `<div class="cols" role="group" aria-label="${titulo}">${l.map((x) => `<button type="button" ${x.atr} aria-label="${h(x.nome)}" class="${x.on ? 'on' : ''}"><b>${x.rot}</b><i style="height:${x.v > 0 ? Math.max(3, Math.round(110 * x.v / max)) : 0}px"></i><small>${x.pe}</small></button>`).join('')}</div>`;
}
const curto = (v) => (v >= 1e4 ? `${(v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : Math.round(v).toLocaleString('pt-BR'));

function telaInicio() {
  const t = hoje(), mesAtual = t.slice(0, 7), sete = M.somaDias(t, 6), d = M.agenda(db, t, t)[0], atr = atrasados().length;
  const falta = M.necessidade(db, t, sete).filter((x) => x.comprar > 0);
  const n = (v, um, varios, modo) => `<button type="button" data-a="ir" data-v="${modo}"><b>${v}</b><small>${v === 1 ? um : varios}</small></button>`;
  const meses = M.ultimosMeses(db, mesAtual), f = meses.find((x) => x.mes === ui.pmes) || meses.at(-1), nm = dt(`${f.mes}-15`, { month: 'long' });
  const vend = [...f.produtos].sort((a, b) => b.vendas - a.vendas).slice(0, 5), topo = vend[0]?.vendas || 1;
  const abertos = db.pedidos.filter((p) => p.status !== 'entregue').sort((a, b) => a.entrega.localeCompare(b.entrega)), rec = M.aReceber(db), soma = (l, k) => l.reduce((s, x) => s + k(x), 0);
  const ag = Object.fromEntries(M.agenda(db, t, sete).map((x) => [x.data, x.minutos])), dias = Array.from({ length: 7 }, (_, i) => M.somaDias(t, i)), min = soma(dias, (x) => ag[x] || 0);
  const linha = (r, v, k = '') => `<li><span>${r}</span><b class="${k}">${v < -0.005 ? '−' : ''}${R(Math.abs(v))}</b></li>`;
  const busca = db.pedidos.length || db.clientes.length ? campoBusca('Procurar cliente, pedido ou produto', 'Nome, telefone ou @') : '';
  if (busca && ui.busca.trim()) return `${busca}${achados(ui.busca.trim())}`;
  return `${busca}${comecar()}<div class="card"><h2>Hoje</h2><div class="tri">${n(d?.produzir.length || 0, 'produção', 'produções', 'dia')}${n(d?.entregar.filter((p) => p.status !== 'entregue').length || 0, 'entrega', 'entregas', 'dia')}${n(d?.tarefas.filter((x) => !x.feita).length || 0, 'tarefa', 'tarefas', 'dia')}</div></div>
  ${atr ? `<div class="nota ruim"><b>${atr > 1 ? `${atr} coisas ficaram para trás.` : 'Uma coisa ficou para trás.'}</b><br><button type="button" class="b" data-a="ir" data-v="lista">Ver o que ficou</button></div>` : ''}
  ${falta.length ? `<div class="nota gema"><b>${falta.length > 1 ? `Faltam ${falta.length} itens` : 'Falta 1 item'} para os próximos 7 dias.</b> O primeiro é ${h(falta[0].insumo.nome.toLowerCase())}, na produção de ${quando(falta[0].faltaEm)}.<br><button type="button" class="b" data-a="parte" data-v="comprar">Ver lista de compras</button></div>` : ''}
  ${avisoCopia()}${avisoGoogle()}
  ${cartaoProntos()}<div class="dois"><div class="card"><h2>Vendas em ${nm}</h2><p class="grande">${R(f.vendas)}</p><p class="mute">${f.pedidos === 1 ? '1 pedido entregue' : `${f.pedidos} pedidos entregues`}${f.mes === mesAtual ? ' até agora' : ''}.</p>
  ${meses.length > 1 ? `${colunas(meses.map((x) => ({ v: x.vendas, rot: curto(x.vendas), pe: dt(`${x.mes}-15`, { month: 'short' }).replace('.', ''), nome: `${nomeMes(x.mes)}: ${R(x.vendas)}`, atr: `data-a="ui" data-k="pmes" data-v="${x.mes}" aria-pressed="${x === f}"`, on: x === f })), 'Vendas por mês, em reais')}<p class="mute">Em reais. Toque num mês para ver os números dele.</p>` : '<p class="mute">O gráfico por mês aparece a partir do segundo mês com vendas.</p>'}
  <ul class="lista conta">${linha('Sobrou para você', f.sobra, `t ${f.sobra < 0 ? 'neg' : 'pos'}`)}${linha('Lucro depois de pagar seu tempo', f.lucro, `t ${f.lucro < 0 ? 'neg' : 'pos'}`)}</ul></div>
  <div class="card"><h2>Cozinha nos próximos 7 dias</h2>${min ? `<p class="mute">${horas(min)} de trabalho no total. Toque num dia para abrir.</p>${colunas(dias.map((x) => ({ v: ag[x] || 0, rot: ag[x] ? horas(ag[x]) : '', pe: x === t ? 'hoje' : dt(x, { weekday: 'short' }).replace('.', ''), nome: `${dt(x)}: ${ag[x] ? horas(ag[x]) : 'nada para produzir'}`, atr: `data-a="ir" data-v="dia" data-dia="${x}"`, on: true })), 'Horas de cozinha por dia')}` : '<p class="mute">Nada para produzir.</p>'}</div>
  <div class="card"><h2>Encomendas</h2><ul class="lista conta"><li><span>Para entregar</span><b>${abertos.length === 1 ? '1 pedido' : `${abertos.length} pedidos`}</b></li>${linha('Valor desses pedidos', soma(abertos, M.totalPedido))}${linha('A receber dos clientes', soma(rec, (x) => x.falta), 't')}</ul>${abertos[0] ? `<p class="mute">Próxima entrega: ${h(abertos[0].cliente || 'sem nome')}, ${quando(abertos[0].entrega.slice(0, 10))} às ${abertos[0].entrega.slice(11, 16)}.</p>` : ''}<div class="linha" style="justify-content:start"><button type="button" class="b s p" data-a="ir" data-v="busca">Ver pedidos</button><button type="button" class="b s p" data-a="parte" data-v="clientes">Clientes</button><button type="button" class="b s p" data-a="ui" data-k="aba" data-v="financeiro">Ver quem falta pagar</button></div></div>
  <div class="card"><h2>Mais vendidos em ${nm}</h2>${vend.length ? `<ul class="barras">${vend.map((x) => `<li><span>${h(prod(x.produto).nome)}</span><b>${R(x.vendas)}</b><i style="width:${Math.max(1, 100 * x.vendas / topo)}%"></i><small>${N(x.qtd)} ${x.qtd === 1 ? 'vendido' : 'vendidos'}, ${x.lucro < 0 ? 'prejuízo' : 'lucro'} de ${R(Math.abs(x.lucro))}</small></li>`).join('')}</ul>` : '<p class="mute">Nenhuma entrega neste mês.</p>'}</div>${db.exemplo ? '' : `<div class="card"><h2>Cópia de segurança</h2><p>${resumoCopia()}${semCopia() && cop.fora ? ' Houve mudanças depois dela.' : ''}</p><div class="linha" style="justify-content:start"><button type="button" class="b ${semCopia() ? '' : 's'}" data-a="copia">Salvar cópia agora</button><button type="button" class="b s" data-a="memoria">Memória</button></div></div>`}</div>`;
}

// ---------- Comprar ----------
function telaComprar() {
  const [de0, ate] = faixa(), de = de0 <= hoje() ? '0' : de0, l = M.necessidade(db, de, ate);
  const c = l.filter((x) => x.comprar > 0), ok = l.filter((x) => !x.comprar && (x.usar || x.antes));
  const total = c.reduce((s, x) => s + (x.valor || 0), 0), sem = c.filter((x) => x.valor === null).length;
  const l0 = M.aProduzir(db).filter((p) => p.produzir <= ate), pl = l0.filter((p) => p.plano).length, n = l0.length - pl;
  const det = (x) => `Vai usar ${Q(x.usar, x.insumo.un)}${x.antes ? `, mais ${Q(x.antes, x.insumo.un)} em pedidos anteriores` : ''}. Tem ${Q(x.tem, x.insumo.un)}`;
  return `${periodo()}
  <div class="card"><p>Para produzir ${[(n || !pl) && (n === 1 ? '1 pedido' : `${n} pedidos`), pl && (pl === 1 ? '1 produção para vender' : `${pl} produções para vender`)].filter(Boolean).join(' e ')} até ${dt(ate, { weekday: 'long', day: 'numeric', month: 'long' })}, ${c.length ? (total ? 'ainda falta comprar cerca de' : 'ainda falta comprar o que está abaixo.') : 'não falta comprar nada.'}</p>${c.length ? `${total ? `<p class="grande">${R(total)}</p>` : ''}<p class="mute">Pelos preços que você já registrou.${sem ? ` ${sem} sem preço, fora da soma.` : ''}</p><div class="linha" style="justify-content:start"><button type="button" class="b" data-a="marcarmercado">Marcar ida ao mercado</button><button type="button" class="b s" data-a="copiar">Copiar lista</button></div>` : ''}${avisoReceita(abertosEntre('0', ate))}</div>
  <div class="dois">${c.length ? `<div class="card"><h2>Comprar</h2><ul class="lista">${c.map((x) => `<li><div><b>${h(x.insumo.nome)}: ${Q(x.comprar, x.insumo.un)}</b><small>${det(x)}. Falta a partir de ${quando(x.faltaEm)}</small></div><button type="button" class="b s p" data-a="compra" data-id="${x.id}" data-q="${x.comprar}">Comprei</button></li>`).join('')}</ul></div>` : ''}
  ${ok.length ? `<div class="card"><h2>Já tem o bastante</h2><ul class="lista">${ok.map((x) => `<li><div><b>${h(x.insumo.nome)}</b><small>${det(x)}</small></div></li>`).join('')}</ul></div>` : ''}</div>`;
}

// ---------- Estoque ----------
function telaEstoque() {
  const lados = `<div class="seg" role="group" aria-label="Parte do estoque">${escolha('lado', [['comprar', 'O que comprar'], ['tenho', 'O que tenho'], ['prontos', 'Prontos']], ui.lado)}</div>`;
  if (ui.lado === 'comprar') return `${lados}${telaComprar()}`;
  if (ui.lado === 'prontos') return `${lados}${telaProntos()}`;
  const est = M.estoque(db), res = M.reservado(db);
  let l = vivos('insumos').map((i) => ({ i, ...est[i.id], res: res[i.id] || 0 })).map((x) => ({ ...x, livre: x.qtd - x.res, baixo: x.qtd < 0 || x.qtd < i0(x.i.min) }));
  const valor = l.reduce((s, x) => s + Math.max(0, x.qtd) * (x.custo || 0), 0), falta = l.filter((x) => x.livre < -1e-6 || x.baixo);
  if (ui.est === 'falta') l = falta; else if (ui.est !== 'todos') l = l.filter((x) => ehEmb(x.i) === (ui.est === 'emb'));
  return `${lados}<div class="card"><p>Parado na prateleira</p><p class="grande">${R(valor)}</p><p class="mute">A entrada é a compra. A saída acontece sozinha quando o pedido é marcado como produzido ou entregue. Um item só começa a ser descontado depois da primeira compra ou contagem dele.</p><div class="linha" style="justify-content:start"><button type="button" class="b" data-a="compra">Registrar compra</button><button type="button" class="b s" data-a="insumo">Novo ingrediente</button><button type="button" class="b s" data-a="insumo" data-v="emb">Nova embalagem</button></div></div>
  <div class="chips" role="group" aria-label="Filtro">${escolha('est', [['todos', 'Tudo'], ['ing', 'Ingredientes'], ['emb', 'Embalagens'], ['falta', `Atenção (${falta.length})`]], ui.est)}</div>
  <div class="dois">${l.map((x) => `<div class="card"><div class="linha"><h3>${h(x.i.nome)}</h3>${x.livre < -1e-6 ? '<span class="selo ruim">Falta para pedidos</span>' : x.baixo ? '<span class="selo gema">Abaixo do mínimo</span>' : ''}</div>
  <div class="tri"><div><small>Tem</small><b>${Q(x.qtd, x.i.un)}</b></div><div><small>Reservado</small><b>${Q(x.res, x.i.un)}</b></div><div><small>${x.livre < 0 ? 'Falta' : 'Livre'}</small><b class="${x.livre < -1e-6 ? 'neg' : ''}">${Q(Math.abs(x.livre), x.i.un)}</b></div></div>
  <p class="mute">${x.custo == null ? 'Sem preço registrado' : `${db.movs.some((m) => m.insumo === x.i.id && m.tipo === 'compra') ? 'Preço médio' : 'Preço informado:'} ${R(x.custo)} por ${M.UNIDADES[x.i.un]}`}${x.i.min ? `. Mínimo ${Q(x.i.min, x.i.un)}` : ''}</p>
  <div class="linha" style="justify-content:start"><button type="button" class="b s p" data-a="compra" data-id="${x.i.id}">Comprei</button><button type="button" class="b s p" data-a="acerto" data-id="${x.i.id}">Perda ou contagem</button><button type="button" class="b v" data-a="insumo" data-id="${x.i.id}">Abrir</button></div></div>`).join('') || `<p class="mute">${vivos('insumos').length ? 'Nada por aqui.' : 'Os ingredientes das suas receitas aparecem aqui sozinhos. Depois é só registrar o que você já tem ou o que comprar.'}</p>`}</div>`;
}
const i0 = (v) => v || 0;

// ---------- Prontos para vender ----------
const prontos = () => { const e = M.estoqueProntos(db); return Object.entries(e).filter(([id, x]) => x.qtd > 0 && acha('produtos', id)).map(([id, x]) => ({ p: prod(id), ...x })).sort((a, b) => a.p.nome.localeCompare(b.p.nome, 'pt-BR')); };
const venceLogo = (x) => x.lotes.filter((l) => l.vence && l.vence <= M.somaDias(hoje(), 1));
const textoVence = (d) => (d < hoje() ? `venceu ${quando(d)}` : `vence ${quando(d)}`);
function avisoVence(l) {
  const v = l.flatMap((x) => venceLogo(x).map((y) => `${N(y.qtd)} ${h(unv(x.p, y.qtd))} (${textoVence(y.vence)})`));
  return v.length ? `<div class="nota gema"><b>Venda primeiro:</b> ${v.join(', ')}.</div>` : '';
}
const botoesProntos = (l) => `<div class="linha" style="justify-content:start">${l.length ? '<button type="button" class="b" data-a="venda">Registrar venda</button>' : ''}<button type="button" class="b ${l.length ? 's' : ''}" data-a="fornada" data-v="feito">Já produzi</button><button type="button" class="b s" data-a="fornada" data-v="plano">Programar produção</button></div>`;
function cartaoProntos() {
  const l = prontos(); if (!l.length && !db.prontos.length) return '';
  return `${avisoVence(l)}<div class="card"><h2>Pronta entrega</h2>${l.length ? `<ul class="lista conta">${l.map((x) => `<li><span>${h(x.p.nome)}</span><b>${N(x.qtd)}</b></li>`).join('')}</ul>` : '<p class="mute">Nada pronto para vender agora.</p>'}${botoesProntos(l)}</div>`;
}
function telaProntos() {
  const l = prontos(), planos = [...db.planos].sort((a, b) => a.produzir.localeCompare(b.produzir)), dia = db.pedidos.filter((p) => p.balcao && p.entregueEm === hoje());
  const valor = l.reduce((s, x) => s + x.qtd * x.p.preco, 0);
  return `<div class="card"><p>Pronto para vender</p><p class="grande">${R(valor)}</p><p class="mute">Pelo preço de venda. Entra aqui o que você faz sem encomenda, como bolo de pote. Os ingredientes saem do estoque quando você registra a produção.</p>${dia.length ? `<p>Hoje: ${dia.length === 1 ? '1 venda' : `${dia.length} vendas`}, ${R(dia.reduce((s, p) => s + M.totalPedido(p), 0))}.</p>` : ''}${botoesProntos(l)}</div>
  ${avisoVence(l)}<div class="dois">${l.map((x) => `<div class="card"><div class="linha"><h3>${h(x.p.nome)}</h3>${venceLogo(x).length ? '<span class="selo gema">Vence logo</span>' : ''}</div><div class="tri"><div><small>Prontos</small><b>${N(x.qtd)}</b></div><div><small>Preço</small><b>${x.p.preco ? R(x.p.preco) : '–'}</b></div><div><small>Custo de cada</small><b>${x.custo && !x.custo.falta ? R(x.custo.ingredientes + x.custo.tempo + x.custo.fixos) : '–'}</b></div></div>
  ${x.lotes[0]?.vence ? `<p class="mute">O mais antigo ${textoVence(x.lotes[0].vence)}.</p>` : ''}<div class="linha" style="justify-content:start"><button type="button" class="b s p" data-a="venda" data-id="${x.p.id}">Vendi</button><button type="button" class="b s p" data-a="pronto" data-id="${x.p.id}">Perda, contagem e histórico</button></div></div>`).join('') || '<p class="mute">Nada pronto no momento.</p>'}</div>
  ${planos.length ? `<section class="dia"><h2>Produção programada</h2>${planos.map((p) => liProduzir(p).replace(/<time>.*?<\/time>/, `<time>${curta(p.produzir)}</time>`)).join('')}</section>` : ''}`;
}

// ---------- Produtos ----------
// Com etapas em lote, fazer mais de uma vez barateia cada unidade: mostra a comparação.
function comparaLote(p, base = db) {
  const max = Math.max(0, ...M.etapasDe(p).map((e) => e.lote));
  if (!(max > p.rende)) return '';
  return `<div><h3>Fazendo juntos</h3><ul class="lista conta">${[p.rende, ...(max >= p.rende * 4 ? [max / 2] : []), max].map((q) => { const c = M.custoProduto(base, p, q); return `<li><span>${N(q)} de uma vez<small>${horas(M.minutosProduto(p, q))} de trabalho no total</small></span><b>${R(c.total)} cada</b></li>`; }).join('')}</ul><p class="mute">A conta acima é para ${N(p.rende)}. Os pedidos do mesmo dia dividem as levas sozinhos.</p></div>`;
}
const contaPreco = (c, preco, un, base) => `${!c.total ? '' : `<ul class="lista conta"><li><span>Ingredientes</span><b>${R(c.ingredientes - c.embalagem)}</b></li>${c.embalagem ? `<li><span>Embalagem e entrega</span><b>${R(c.embalagem)}</b></li>` : ''}<li><span>Seu tempo</span><b>${R(c.tempo)}</b></li>${c.forno ? `<li><span>Forno e fogão</span><b>${R(c.forno)}</b></li>` : ''}<li><span>${c.forno ? 'Outras contas do mês' : 'Luz, gás e outras contas'}</span><b>${R(c.fixos)}</b></li><li><span>Custa para fazer</span><b class="t">${R(c.total)}</b></li>${preco ? `<li><span>Vende por${un ? ` ${h(un)}` : ''}</span><b class="t">${R(preco)}</b></li>${c.semPreco.length ? '' : `<li><span>${c.lucro < 0 ? 'Prejuízo' : 'Lucro'}</span><b class="t ${c.lucro < 0 ? 'neg' : 'pos'}">${R(Math.abs(c.lucro))}</b></li>`}` : ''}</ul>`}
${c.semForno.length ? `<p class="erro">Falta dizer quanto gasta: ${c.semForno.map((k) => M.EQUIP[k].toLowerCase()).join(', ')}. Preencha em Financeiro, Forno e fogão.</p>` : ''}${c.semPreco.length ? `<div class="nota gema"><b>O custo ainda está incompleto.</b> Falta o preço de: ${h(c.semPreco.map((i) => (base || db).insumos.find((x) => x.id === i).nome.toLowerCase()).join(', '))}.${base ? ' Você pode salvar assim e pôr os preços depois.' : '<br><button type="button" class="b" data-a="precos">Pôr os preços</button>'}</div>` : c.total ? `<p class="mute">Para sobrar ${N(db.config.margem)}% da venda, o preço seria ${R(c.sugerido)}.</p>` : ''}`;
function telaProdutos() {
  const l = vivos('produtos');
  return `<div class="dois">${l.map((p) => { const c = M.custoProduto(db, p); return `<div class="card">${p.foto ? `<img class="foto" src="${h(p.foto)}" alt="Foto de ${h(p.nome)}">` : ''}<div class="linha"><h2>${h(p.nome)}</h2><button type="button" class="b s p" data-a="produto" data-id="${p.id}">${p.receita.length ? 'Editar receita' : 'Pôr receita'}</button></div>${p.receita.length ? `<p class="mute">A receita rende ${N(p.rende)} ${h(p.un)}${p.rende >= 2 && p.un !== 'kg' ? 's' : ''}${M.minutosProduto(p, p.rende) ? ` e leva ${horas(M.minutosProduto(p, p.rende))}` : ''}. Abaixo, o que vai em cada etapa e quanto ela custa por ${h(p.un)}.</p><div>${lerReceita(p, 1, c)}</div>${contaPreco(c, p.preco, p.un)}${comparaLote(p)}` : '<p class="mute">Ainda sem receita. Com ela, os pedidos passam a dizer quanto vai de cada ingrediente e o que falta comprar.</p>'}${p.preco ? (p.receita.length ? '' : `<p>Vende por ${R(p.preco)}.</p>`) : '<p class="nota">Falta o preço de venda.</p>'}</div>`; }).join('')}</div>${l.length ? '' : `<div class="card"><h2>Comece pelo que você faz</h2><p>Bolos, doces, salgados, bobó: cadastre cada um com a receita. É só escrever o nome do ingrediente e a quantidade. Não precisa ter nada no estoque.</p><button type="button" class="b" data-a="produto">Cadastrar o primeiro produto</button></div>`}`;
}

// ---------- Financeiro ----------
const rodapeApp = () => `<p class="ex">${db.exemplo ? 'Os nomes, preços e receitas mostrados são inventados.' : ''} Os dados ficam só neste aparelho. Versão ${VERSAO}. <button type="button" class="b v" data-a="copias">Cópia de segurança</button> <button type="button" class="b v" data-a="memoria">Memória</button> <button type="button" class="b v" data-a="zerar">${db.exemplo ? 'Começar com o caderno vazio' : 'Voltar ao exemplo'}</button></p>`;
const FREQ = { recorrente: ['Assíduo', 'ok'], esporadico: ['Esporádico', ''], um: ['Um pedido só', 'gema'], nenhum: ['Nada entregue ainda', ''] };
const seloCli = (f) => `<span class="selo ${FREQ[f.tipo][1]}">${FREQ[f.tipo][0]}</span>`;
const inteiros = (v) => `${v < -0.5 ? '−' : ''}R$ ${Math.abs(Math.round(v)).toLocaleString('pt-BR')}`;
const comData = (p, d) => liPedido(p).replace(/<time>.*?<\/time>/, `<time>${curta(d)}</time>`);
// ---------- Gráficos do relatório ----------
const mesCurto = (m) => dt(`${m}-15`, { month: 'short' }).replace('.', '');
const compacto = (v) => (v < 0 ? `−${curto(-v)}` : curto(v));
const opcoes = (l, atual) => l.map(([v, n]) => `<option value="${h(v)}" ${v === atual ? 'selected' : ''}>${h(n)}</option>`).join('');
// O que o gráfico mês a mês mostra: os meses, as séries e as partes que dá para escolher.
function dadosMeses() {
  const todos = M.mesesComDados(db, ui.ra > hoje().slice(0, 7) ? `${ui.ra}-01` : hoje()), n = +ui.gn, i = todos.indexOf(ui.ra), ini = i >= n ? i - n + 1 : 0, meses = todos.slice(ini, ini + n).reverse(), med = ui.gm;
  const partes = {}; if (['vendas', 'custos', 'contas', 'compras', 'lucro'].includes(med)) for (const m of meses) for (const p of M.partesMes(db, m, med)) partes[p.id] ||= p.nome;
  const so = partes[ui.gs] ? ui.gs : '', serie = (nome, cor, k) => ({ nome, cor, v: meses.map((m) => M.valorMes(db, m, k, so)) });
  const series = med === 'resumo' ? [serie('Faturamento', 0, 'vendas'), serie('Custos', 1, 'custos'), serie('Lucro', 2, 'lucro')] : [serie(so ? partes[so] : M.POR_MES[med], 0, med)];
  return { meses, series, so, partes: Object.entries(partes).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')), titulo: so ? `${M.POR_MES[med]}: ${partes[so]}` : M.POR_MES[med] };
}
// No PDF vai sempre o resumo e, se for outro, também o gráfico escolhido na tela.
function grafPdf() {
  const um = () => { const d = dadosMeses(); return { titulo: d.titulo, series: d.series, curto: compacto, meses: d.meses.map((m) => ({ rot: mesCurto(m) })) }; }, g = ui.gm;
  ui.gm = 'resumo'; const l = [um()]; ui.gm = g;
  return g === 'resumo' ? l : [...l, um()];
}
function cartoesGraficos(b) {
  const d = dadosMeses(), v = (x) => (ui.gm === 'pedidos' ? N(x) : R(x)), i = d.meses.indexOf(ui.ra), larg = innerWidth < 800 ? Math.max(240, Math.min(innerWidth - 64, 700)) : 440;
  const g = graficoMeses({ series: d.series, tipo: ui.gt, larg, curto: compacto, meses: d.meses.map((m) => ({ rot: larg < 300 && d.meses.length > 6 ? mesCurto(m)[0] : mesCurto(m), on: m === ui.ra })) });
  const vb = (k) => (b ? `<small>${mesCurto(ui.rb)}: ${v(k)}</small>` : ''), sw = (c) => `<i class="cor" style="background:var(--g${c + 1})"></i>`;
  const evol = `<div class="card"><h2>Mês a mês</h2><div class="g2"><label>Mostrar<select data-ui="gm" id="s-gm">${opcoes(Object.entries(M.POR_MES), ui.gm)}</select></label>${d.partes.length ? `<label>De quê<select data-ui="gs" id="s-gs">${opcoes([['', 'Tudo'], ...d.partes], d.so)}</select></label>` : ''}</div>
    <div class="g2"><div class="seg" role="group" aria-label="Tipo de gráfico">${escolha('gt', [['colunas', 'Colunas'], ['linha', 'Linha']], ui.gt)}</div><div class="seg" role="group" aria-label="Quantos meses">${escolha('gn', [['6', '6 meses'], ['12', '12 meses']], ui.gn)}</div></div>
    <div class="graf" role="group" aria-label="${h(d.titulo)}, mês a mês">${g.svg}${d.meses.map((m, k) => { const t = `${nomeMes(m)}: ${d.series.map((s) => `${s.nome} ${v(s.v[k])}`).join(', ')}`; return `<button type="button" data-a="ui" data-k="ra" data-v="${m}" aria-pressed="${m === ui.ra}" aria-label="${h(t)}" title="${h(t)}" style="left:${(g.esq + g.cada * k).toFixed(2)}%;width:${g.cada.toFixed(2)}%"></button>`; }).join('')}</div>
    <div><h3>${nomeMes(ui.ra)}</h3><ul class="legenda">${d.series.map((s, k) => `<li>${sw(s.cor)}<span>${h(s.nome)}${vb(M.valorMes(db, ui.rb, ui.gm === 'resumo' ? ['vendas', 'custos', 'lucro'][k] : ui.gm, d.so))}</span><b class="${s.v[i] < 0 ? 'neg' : ''}">${v(s.v[i] ?? 0)}</b></li>`).join('')}</ul></div>
    <p class="mute">${ui.gm === 'pedidos' ? '' : 'Em reais. '}Toque num mês para ver o relatório dele.${['resumo', 'custos', 'lucro'].includes(ui.gm) ? ' Custos incluem o valor do seu tempo.' : ''}</p></div>`;
  const todas = M.partesMes(db, ui.ra, ui.gp), outro = b ? Object.fromEntries(M.partesMes(db, ui.rb, ui.gp).map((x) => [x.id, x.v])) : {}, neg = todas.some((x) => x.v < 0), pz = ui.gk === 'pizza' && !neg, l = maiores(todas, pz ? 5 : 11), tot = todas.reduce((s, x) => s + x.v, 0), topo = Math.max(...l.map((x) => Math.abs(x.v)), 1e-9);
  const pct = (x) => (neg ? '' : `${Math.round((100 * x.v) / tot)}%`), comB = (x) => (b && !x.outros ? `${mesCurto(ui.rb)}: ${R(outro[x.id] || 0)}` : '');
  const div = `<div class="card"><h2>Como se divide em ${dt(`${ui.ra}-15`, { month: 'long' })}</h2><label>Mostrar<select data-ui="gp" id="s-gp">${opcoes(Object.entries(M.DIVISAO), ui.gp)}</select></label><div class="seg" role="group" aria-label="Tipo de gráfico">${escolha('gk', [['pizza', 'Pizza'], ['barras', 'Barras']], ui.gk)}</div>
    ${!todas.length ? '<p class="mute">Nada registrado neste mês.</p>' : `${neg && ui.gk === 'pizza' ? '<p class="mute">Há prejuízo em algum item, e a pizza não mostra valor negativo. Por isso, aqui vão barras.</p>' : ''}
    ${pz ? `${pizza(l)}<ul class="legenda">${l.map((x, k) => `<li>${sw(corDe(x, k))}<span>${h(x.nome)}<small>${[pct(x), comB(x)].filter(Boolean).join('. ')}</small></span><b>${R(x.v)}</b></li>`).join('')}</ul>` : `<ul class="barras">${l.map((x) => `<li><span>${h(x.nome)}</span><b class="${x.v < 0 ? 'neg' : ''}">${R(x.v)}</b><i style="width:${Math.max(1, (100 * Math.abs(x.v)) / topo)}%;background:var(--${x.v < 0 ? 'ruim' : 'g1'})"></i><small>${[pct(x), comB(x)].filter(Boolean).join('. ')}</small></li>`).join('')}</ul>`}
    <div class="linha total"><span>Total</span><b>${R(tot)}</b></div>${ui.gp === 'lucro' ? '<p class="mute">Cada produto já desconta uma parte das contas, pelas horas de trabalho. Por isso a soma pode ser diferente do lucro do mês.</p>' : ''}`}</div>`;
  return `<div class="dois">${evol}${div}</div>`;
}
// Os n meses que terminam no mês do relatório, sem passar do começo dos registros.
const janela = (n) => { const l = M.mesesComDados(db, `${ui.ra}-28`); return l.slice(0, n).reverse(); };
const pctM = (x) => (x == null ? '' : Math.abs(x) < 0.05 ? 'igual' : `${x > 0 ? '+' : '−'}${N(Math.round(Math.abs(x) * 10) / 10)}%`);
const corAlta = (x) => (x > 0.05 ? 'neg' : x < -0.05 ? 'pos' : '');
function cartoesPrecos() {
  const meses = janela(+ui.gq), e = M.evolucao(db, meses); if (!e.itens.length && !e.produtos.length) return '';
  const lista = [...e.produtos.map((x) => ({ ...x, k: `p:${x.id}` })), ...e.itens.map((x) => ({ ...x, k: `i:${x.id}` }))], x = lista.find((y) => y.k === ui.ge) || lista[0], pr = x.k[0] === 'p', p = pr && prod(x.id), c = pr && M.custoProduto(db, p);
  const dois = (v) => (Math.abs(v) < 100 && v % 1 ? v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : compacto(v)), larg = innerWidth < 800 ? Math.max(240, Math.min(innerWidth - 64, 700)) : 440;
  const series = pr ? [{ nome: 'Custo', cor: 1, v: x.custo }, { nome: 'Vendido por', cor: 0, v: x.vendido }] : [{ nome: 'Preço pago', cor: 0, v: x.v }];
  const g = graficoMeses({ series, tipo: 'linha', larg, curto: dois, menor: 0.01, meses: meses.map((m) => ({ rot: larg < 300 && meses.length > 6 ? mesCurto(m)[0] : mesCurto(m), on: m === ui.ra })) }), vv = (v) => (v == null ? '–' : R(v)), base = pr ? x.custo : x.v;
  const linhas = meses.map((m, k) => { const ant = k && base[k - 1] != null && base[k] != null ? (100 * (base[k] - base[k - 1])) / base[k - 1] : null; return `<tr><th scope="row">${mesCurto(m)}/${m.slice(2, 4)}</th><td><b>${vv(base[k])}</b></td>${pr ? `<td>${vv(x.vendido[k])}</td>` : ''}<td class="${corAlta(ant)}">${pctM(ant) || '–'}</td></tr>`; }).reverse().join('');
  const novo = c && !c.semPreco.length ? (c.sugerido < 10 ? Math.ceil(c.sugerido * 10 - 1e-6) / 10 : Math.ceil(c.sugerido - 1e-6)) : 0, sobra = c && p.preco ? Math.round((100 * (p.preco - c.total)) / p.preco) : 0;
  const altas = lista.filter((y) => y.dif != null && Math.abs(y.dif) >= 0.05).sort((a, b) => b.dif - a.dif), li = (y) => `<li><button type="button" class="b v" data-a="ui" data-k="ge" data-v="${y.k}">${h(y.nome)}</button><b class="${corAlta(y.dif)}">${pctM(y.dif)}</b></li>`, qd = (t, k) => { const l = altas.filter((y) => y.k[0] === k); return l.length ? `<h3>${t}</h3><ul class="lista altas">${l.slice(0, 8).map(li).join('')}</ul>` : ''; };
  return `<div class="dois"><div class="card"><h2>Preços e custos</h2><label>Mostrar<select data-ui="ge" id="s-ge">${[['Custo dos produtos', 'p'], ['Preço dos ingredientes e embalagens', 'i']].map(([t, k]) => { const l = lista.filter((y) => y.k[0] === k); return l.length ? `<optgroup label="${t}">${opcoes(l.map((y) => [y.k, y.nome]), x.k)}</optgroup>` : ''; }).join('')}</select></label><div class="seg" role="group" aria-label="Quantos meses">${escolha('gq', [['3', '3 meses'], ['6', '6 meses'], ['12', '12 meses']], ui.gq)}</div>
    <div class="graf">${g.svg}</div>${pr ? `<ul class="legenda lado">${series.map((k) => `<li><i class="cor" style="background:var(--g${k.cor + 1})"></i><span>${k.nome}</span></li>`).join('')}</ul>` : ''}
    <table class="comp"><thead><tr><th scope="col">Mês</th><th scope="col">${pr ? 'Custo' : `Por ${M.UNIDADES[x.un]}`}</th>${pr ? '<th scope="col">Vendeu por</th>' : ''}<th scope="col">Mudou</th></tr></thead><tbody>${linhas}</tbody></table>
    <p class="mute">${pr ? 'É a receita de hoje com os preços e as contas de cada mês, e inclui o seu tempo. Antes da primeira compra de um ingrediente, vale o primeiro preço dele.' : 'Em mês sem compra, vale o último preço pago.'}</p>
    ${!pr ? '' : c.semPreco.length ? '<div class="nota gema">Falta o preço de algum ingrediente para calcular o custo de hoje.</div>' : `<div class="nota"><b>Preço de venda hoje: ${p.preco ? R(p.preco) : 'ainda sem preço'}.</b> O custo está em ${R(c.total)}${p.preco ? sobra < 0 ? ', acima do que você cobra' : `, e sobram ${sobra}%` : ''}. Para sobrar ${N(db.config.margem)}%, o preço seria ${R(c.sugerido)}.${novo > p.preco + 0.005 ? `<br><button type="button" class="b" data-a="novopreco" data-id="${p.id}" data-v="${novo}">Passar a vender por ${R(novo)}</button>` : ''}</div>`}</div>
    <div class="card"><h2>O que mudou em ${meses.length} ${meses.length === 1 ? 'mês' : 'meses'}</h2>${qd('Custo dos produtos', 'p')}${qd('Preço dos ingredientes', 'i')}${altas.length ? '<p class="mute">Toque num nome para ver mês a mês.</p>' : '<p class="mute">Nenhum preço mudou neste período. Os preços vêm das compras que você registra.</p>'}</div></div>`;
}
const diaTodo = (d) => dt(d, { day: '2-digit', month: '2-digit', year: 'numeric' });
const formaDe = (x) => M.FORMAS[x.forma] || 'Forma não informada';
const formasOps = () => [['', 'Escolha'], ...Object.entries(M.FORMAS)];
// Um pedido inteiro no histórico do cliente: datas, produtos, valores e como foi pago.
function fichaPedido(p) {
  const falta = M.totalPedido(p) - M.recebido(p);
  return `<div class="ficha"><div class="linha"><h4>${p.status === 'entregue' ? `${p.balcao ? 'Pronta entrega em' : 'Entregue em'} ${diaTodo(p.entregueEm)}` : `Entrega em ${diaTodo(p.entrega.slice(0, 10))}, ${p.entrega.slice(11, 16)}`}</h4>${selo(p)}</div>${p.balcao ? '' : `<p class="mute">Pedido feito em ${diaTodo(M.feitoEm(p))}</p>`}
  <ul>${p.itens.map((i) => `<li><span>${N(i.qtd)} ${h(unv(prod(i.produto), i.qtd))}<small>${R(i.preco)} cada</small></span><b>${R(i.qtd * i.preco)}</b></li>`).join('')}<li class="tot"><span>Total</span><b>${R(M.totalPedido(p))}</b></li>${p.pagamentos.map((x) => `<li><span>${formaDe(x)}<small>Pago em ${diaTodo(x.data)}</small></span><b class="pos">${R(x.valor)}</b></li>`).join('')}${falta > 0.005 ? `<li><span>Falta pagar</span><b class="neg">${R(falta)}</b></li>` : ''}</ul>${p.obs ? `<p class="mute">${h(p.obs)}</p>` : ''}<button type="button" class="b v" data-a="pedido" data-id="${p.id}">Abrir pedido</button></div>`;
}
const PARTE = {
  relatorio() {
    const meses = M.mesesComDados(db, hoje()), atual = hoje().slice(0, 7), a = M.relatorio(db, ui.ra), b = ui.rb && ui.rb !== ui.ra ? M.relatorio(db, ui.rb) : null;
    const sel = (k, rot, vazia) => `<label>${rot}<select data-ui="${k}" id="s-${k}">${vazia ? `<option value="">${vazia}</option>` : ''}${[...new Set([...meses, ui[k]].filter(Boolean))].sort().reverse().map((m) => `<option value="${m}" ${m === ui[k] ? 'selected' : ''}>${dt(`${m}-15`, { month: 'short' }).replace('.', '')} de ${m.slice(0, 4)}</option>`).join('')}</select></label>`;
    const cab = (m) => dt(`${m}-15`, { month: 'short', year: '2-digit' }).replace('.', '').replace(' de ', '/').replace('./', '/'), v = (x, d) => (d ? inteiros(x) : N(x));
    const dif = (l) => { const x = a[l[1]] - b[l[1]], z = Math.abs(x) < 0.5; return `<td class="${z || !l[3] ? '' : x * l[3] > 0 ? 'pos' : 'neg'}">${z ? 'igual' : `${x > 0 ? '+' : ''}${v(x, l[2])}`}</td>`; };
    const tab = ([t, ls]) => `<div class="card"><h2>${t}</h2><table class="comp"><thead><tr><th scope="col"><span class="so">Item</span></th><th scope="col">${cab(ui.ra)}</th>${b ? `<th scope="col">${cab(ui.rb)}</th><th scope="col">Diferença</th>` : ''}</tr></thead><tbody>${ls.map((l) => `<tr><th scope="row">${l[0]}</th><td><b>${b ? v(a[l[1]], l[2]) : l[2] ? R(a[l[1]]) : N(a[l[1]])}</b></td>${b ? `<td>${v(b[l[1]], l[2])}</td>${dif(l)}` : ''}</tr>`).join('')}</tbody></table></div>`;
    return `<div class="card"><div class="g2">${sel('ra', 'Mês do relatório')}${sel('rb', 'Comparar com', 'Não comparar')}</div>${b && (ui.ra === atual || ui.rb === atual) ? `<p class="mute">O mês de ${nomeMes(atual)} ainda está em andamento, e as contas do mês já entram inteiras.</p>` : ''}<button type="button" class="b" data-a="relatorio">Gerar PDF do relatório</button></div>
    ${a.incompletos ? `<p class="nota gema"><b>${a.incompletos === 1 ? '1 pedido entregue está' : `${a.incompletos} pedidos entregues estão`} sem o custo completo.</b> Faltava receita ou preço quando foi produzido, então o lucro real é menor.</p>` : ''}
    ${cartoesGraficos(b)}
    ${cartoesPrecos()}
    <div class="dois">${M.LINHAS.map(tab).join('')}
    <div class="card"><h2>O que produziu em ${nomeMes(ui.ra)}</h2>${a.producao.length ? `<ul class="lista">${a.producao.map((x) => { const f = a.produtos.find((k) => k.produto === x.produto); return `<li><div><b>${h(prod(x.produto).nome)}</b><small>${f ? `Entregues: ${N(f.qtd)}, ${R(f.vendas)}` : 'Nada entregue ainda'}</small></div><b class="num">${N(x.qtd)} ${h(prod(x.produto).un)}${x.qtd >= 2 && prod(x.produto).un !== 'kg' ? 's' : ''}</b></li>`; }).join('')}</ul>` : '<p class="mute">Nada produzido neste mês.</p>'}</div></div>
    <div class="linha"><h2>Entregas de ${nomeMes(ui.ra)}</h2><button type="button" class="b v" data-a="parte" data-v="pedidos">Todos os pedidos</button></div><div class="dia">${a.entregues.map(comValor).join('') || '<p class="mute">Nenhuma entrega neste mês.</p>'}</div>`;
  },
  historico() {
    const b = ui.busca.trim(), l = db.pedidos.filter((p) => (ui.sit === 'todos' || (ui.sit === 'entregue') === (p.status === 'entregue')) && (!b || combina(textoPed(p), b))).sort((x, y) => M.dataPedido(y).localeCompare(M.dataPedido(x)) || y.entrega.localeCompare(x.entrega));
    const g = {}; for (const p of l) (g[M.dataPedido(p).slice(0, 7)] ||= []).push(p);
    const ms = Object.keys(g), ver = ms.slice(0, 6 * ui.mais), tot = (x) => x.reduce((s, p) => s + M.totalPedido(p), 0);
    return `${campoBusca('Procurar por cliente ou produto')}<div class="chips" role="group" aria-label="Situação">${escolha('sit', [['todos', 'Todos'], ['entregue', 'Entregues'], ['aberto', 'Por entregar']], ui.sit)}</div>
    <p class="mute">${l.length === 1 ? '1 pedido' : `${l.length} pedidos`}, ${R(tot(l))} no total.</p>
    ${ver.map((m) => `<section class="dia"><div class="linha"><h2>${nomeMes(m)}</h2><small class="mute">${g[m].length === 1 ? '1 pedido' : `${g[m].length} pedidos`}, ${R(tot(g[m]))}</small></div>${g[m].map(comValor).join('')}</section>`).join('') || '<p class="mute">Nenhum pedido encontrado.</p>'}
    ${ms.length > ver.length ? '<button type="button" class="b s" data-a="maishist">Ver meses anteriores</button>' : ''}`;
  },
  clientes() {
    const b = ui.busca.trim(), t = db.clientes.map((c) => ({ c, f: M.perfilCliente(db, c.id, hoje()) })), n = (k) => t.filter((x) => x.f.tipo === k).length;
    const l = t.filter((x) => (ui.cli === 'todos' || x.f.tipo === ui.cli) && (!b || combina(textoCli(x.c), b))).sort((x, y) => y.f.total - x.f.total || x.c.nome.localeCompare(y.c.nome, 'pt-BR'));
    return `${campoBusca('Procurar por nome, telefone ou Instagram')}<div class="chips" role="group" aria-label="Tipo de cliente">${escolha('cli', [['todos', `Todos (${t.length})`], ['recorrente', `Assíduos (${n('recorrente')})`], ['esporadico', `Esporádicos (${n('esporadico')})`], ['um', `Um pedido só (${n('um')})`]], ui.cli)}</div>
    <p class="mute">Quem mais comprou vem primeiro. Assíduo é quem recebeu 3 ou mais pedidos nos últimos 6 meses.${l.length && matchMedia('(pointer:coarse)').matches ? ' Para excluir, puxe o cliente para a esquerda.' : ''}</p>
    <div class="dia">${l.map(liCliente).join('') || '<p class="mute">Nenhum cliente encontrado.</p>'}</div>`;
  },
};
function telaFinanceiro() {
  const f = M.financeiro(db, ui.fin), rec = M.aReceber(db), custos = db.custos.filter((c) => (c.tipo === 'mensal' ? c.desde <= ui.fin && (!c.ate || c.ate >= ui.fin) : c.data.slice(0, 7) === ui.fin));
  const li = (t, v, s = '−', k = '') => `<li><span>${t}</span><b class="${k}">${s}${R(Math.abs(v))}</b></li>`;
  const sinal = (v) => (v < -0.005 ? '−' : '');
  const partes = `<div class="seg" role="group" aria-label="Parte do financeiro">${escolha('sub', [['contas', 'Contas do mês'], ['relatorio', 'Relatório']], ui.sub)}</div>`;
  if (ui.sub === 'relatorio') return `${partes}${PARTE.relatorio()}${rodapeApp()}`;
  return `${partes}<div class="linha"><button type="button" class="b s p" data-a="mes" data-k="fin" data-v="-1" aria-label="Mês anterior">‹</button><h2>${nomeMes(ui.fin)}</h2><button type="button" class="b s p" data-a="mes" data-k="fin" data-v="1" aria-label="Próximo mês">›</button></div>
  <div class="dois"><div class="card"><h2>Encontro de contas</h2><p class="mute">${f.pedidos === 1 ? '1 pedido entregue' : `${f.pedidos} pedidos entregues`} no mês.</p><ul class="lista conta">${li('Vendas entregues', f.vendas, '')}${li('Ingredientes e embalagens usados', f.ingredientes)}${f.perdas ? li('Perdas', f.perdas) : ''}${li('Contas do mês', f.mensais)}${f.avulsos ? li('Gastos avulsos', f.avulsos) : ''}${li('Sobrou para você', f.sobra, sinal(f.sobra), `t ${f.sobra < 0 ? 'neg' : 'pos'}`)}${li('Valor do seu tempo', f.tempo)}${li('Lucro depois de pagar seu tempo', f.lucro, sinal(f.lucro), `t ${f.lucro < 0 ? 'neg' : 'pos'}`)}</ul></div>
  <div class="card"><h2>Dinheiro no caixa</h2><p class="mute">O que entrou e saiu de fato, com sinais recebidos e compras que ainda estão na prateleira.</p><ul class="lista conta">${li('Recebido de clientes', f.entrou, '')}${li('Compras de ingredientes e embalagens', f.compras)}${li('Contas e gastos', f.mensais + f.avulsos)}${li('Saldo do mês', f.caixa, sinal(f.caixa), `t ${f.caixa < 0 ? 'neg' : 'pos'}`)}</ul></div>
  <div class="card"><h2>O que mais dá lucro</h2>${f.produtos.length ? `<ul class="lista">${f.produtos.map((x) => `<li><div><b>${h(prod(x.produto).nome)}</b><small>${N(x.qtd)} vendidos por ${R(x.vendas)}, custo de ${R(x.custo)}</small></div><b class="num ${x.lucro < 0 ? 'neg' : 'pos'}">${sinal(x.lucro)}${R(Math.abs(x.lucro))}</b></li>`).join('')}</ul><p class="mute">O custo já inclui ingredientes, tempo e a parte das contas.</p>` : '<p class="mute">Nenhuma entrega neste mês.</p>'}</div>
  <div class="card"><h2>A receber: ${R(rec.reduce((s, x) => s + x.falta, 0))}</h2>${rec.length ? `<ul class="lista">${rec.map((x) => `<li><div><b>${h(quem(x.p))}</b><small>${x.p.status === 'entregue' ? 'Já entregue' : 'Entrega'} ${quando(x.p.entrega.slice(0, 10))}</small></div><b class="num">${R(x.falta)}</b><button type="button" class="b s p" data-a="pedido" data-id="${x.p.id}">Abrir</button></li>`).join('')}</ul>` : '<p class="mute">Tudo recebido.</p>'}</div>
  <div class="card"><h2>Contas e gastos</h2><p class="mute">O que não se compra para a receita: energia, gás, internet, consertos, entregas.</p><ul class="lista">${custos.map((c) => `<li><div><b>${h(c.nome)}</b><small>${c.tipo === 'mensal' ? 'Todo mês' : `Avulso, ${curta(c.data)}`}</small></div><b class="num">${R(c.valor)}</b><button type="button" class="b s p" data-a="custo" data-id="${c.id}">Editar</button></li>`).join('')}</ul><button type="button" class="b s" data-a="custo">Adicionar conta ou gasto</button></div>
  <div class="card"><h2>Forno e fogão</h2><p class="mute">Quanto custa cada hora ligado. Entra no custo dos produtos pelo tempo de cada etapa.</p><ul class="lista conta">${Object.entries(M.custoHora(db)).map(([k, v]) => `<li><span>${M.EQUIP[k]}</span><b>${v === null ? 'Falta preencher' : `${R(v)} por hora`}</b></li>`).join('')}</ul><button type="button" class="b s" data-a="forno">${db.forno?.botijao || db.forno?.potencia ? 'Alterar' : 'Preencher'}</button></div>
  <div class="card"><h2>Seu tempo e sua margem</h2><ul class="lista conta"><li><span>Sua hora de trabalho</span><b>${R(db.config.valorHora)}</b></li><li><span>Horas de cozinha por mês</span><b>${N(db.config.horasMes)}h</b></li><li><span>Contas por hora trabalhada</span><b>${R(M.fixoPorHora(db))}</b></li><li><span>Quanto quer que sobre da venda</span><b>${N(db.config.margem)}%</b></li></ul><button type="button" class="b s" data-a="config">Alterar</button></div></div>
  ${rodapeApp()}`;
}

// ---------- Formulários ----------
// ui.folha = { tipo, id, d } — `d` guarda o que está sendo digitado, para não se perder.
const F = (k, rot, mais = '', v = ui.folha.d[k]) => `<label>${rot}<input id="f-${k}" data-f="${k}" value="${h(v)}" ${mais}></label>`;
const num = 'inputmode="decimal" autocomplete="off"';
const S = (k, rot, ops, v = ui.folha.d[k]) => {
  const um = ([o, t]) => `<option value="${h(o)}" ${o === v ? 'selected' : ''}>${h(t)}</option>`, gr = [...new Set(ops.map((x) => x[2] || ''))];
  return `<label>${rot}<select id="f-${k.replace(/\./g, '-')}" data-f="${k}">${gr.length > 1 ? gr.map((g) => `<optgroup label="${g}">${ops.filter((x) => (x[2] || '') === g).map(um).join('')}</optgroup>`).join('') : ops.map(um).join('')}</select></label>`;
};
const INSTA = 'autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="@perfil"';
const ehEmb = (i) => i?.tipo === 'emb';
// Item da receita: digita-se o nome. O que já existe aparece como sugestão, e o que é novo entra na lista sozinho.
const listas = () => [['ing', false], ['emb', true]].map(([k, e]) => `<datalist id="lis-${k}">${vivos('insumos').filter((i) => ehEmb(i) === e).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map((i) => `<option value="${h(i.nome)}"></option>`).join('')}</datalist>`).join('');
const medOps = (nome, med) => { const i = M.achaItem(db, nome), l = Object.entries(M.MEDIDAS).filter(([, m]) => !i || m[0] === i.un || M.medidaLivre(db, i.id, ui.folha?.id)); return l.map(([k, m]) => `<option value="${k}" ${k === med ? 'selected' : ''}>${m[2]}</option>`).join(''); };
const avisoReceita = (itens) => { const l = M.semReceita(db, itens); return l.length ? `<p class="nota gema"><b>${h(l.map((p) => p.nome).join(', '))}</b> ${l.length > 1 ? 'ainda estão' : 'ainda está'} sem receita, então os ingredientes não entram nesta conta.</p>` : ''; };
const abertosEntre = (de, ate) => M.aProduzir(db).filter((p) => p.produzir >= de && p.produzir <= ate).flatMap((p) => p.itens);
const insOps = () => vivos('insumos').map((i) => [i.id, `${i.nome} (${M.UNIDADES[i.un]})`, ehEmb(i) ? 'Embalagens' : 'Ingredientes']).sort((a, b) => b[2].localeCompare(a[2]));
const rodape = (t, apagar) => `<p class="erro" id="erro" role="alert"></p><div class="linha"><button type="button" class="b" data-a="gravar">${t}</button><span>${apagar ? `<button type="button" class="b v" data-a="apagar">${apagar}</button>` : ''}<button type="button" class="b v" data-a="fechar">Fechar</button></span></div>`;

// ---------- Etapas da receita ----------
const SUGESTOES = ['Massa', 'Recheio', 'Cobertura', 'Montagem e decoração', 'Embalagem e entrega'];
const ehEntrega = (nome) => /embal|entreg/i.test(nome);
function formEtapa(e, n, todas) {
  const emb = ehEntrega(e.nome), k = `etapas.${n}`, item = emb ? 'item' : 'ingrediente';
  return `<fieldset class="etapa"><legend class="so">${h(e.nome || `Etapa ${n + 1}`)}</legend><div class="g2"><label>Nome da etapa<input id="f-e${n}" data-f="${k}.nome" value="${h(e.nome)}" autocomplete="off" maxlength="40" placeholder="Massa, recheio…"></label><label>Minutos ${e.modo === 'lote' ? 'de cada leva' : 'para uma receita'}<input id="f-m${n}" data-f="${k}.minutos" value="${h(e.minutos)}" ${num}></label></div>
    <div class="g2">${S(`${k}.modo`, 'Como faz', [['um', 'Uma por vez'], ['lote', 'Em lote']], e.modo)}${e.modo === 'lote' ? `<label>Até quantos por leva<input id="f-l${n}" data-f="${k}.lote" value="${h(e.lote)}" ${num}></label>` : ''}</div>${e.modo === 'lote' ? '<p class="mute">Quantos cabem no seu forno ou na sua panela de uma vez. O tempo, a luz e o gás contam uma vez por leva, mesmo que ela não esteja cheia.</p>' : ''}
    <div class="g2">${S(`${k}.equip`, 'Usa forno ou fogão?', [['', 'Não usa'], ...Object.entries(M.EQUIP)], e.equip)}${e.equip ? `<label>Minutos ligado${e.modo === 'lote' ? ' por leva' : ''}<input id="f-g${n}" data-f="${k}.forno" value="${h(e.forno)}" ${num}></label>` : ''}</div>${e.equip ? '<p class="mute">Conte também o tempo de aquecer. No tempo de trabalho, ponha só o que ocupa você.</p>' : ''}
    ${e.receita.map((x, m) => { const c = `${k}.receita.${m}`, i = `f-etapas-${n}-receita-${m}`; return `<div class="li r"><label>${emb ? 'Item' : 'Ingrediente'}<input id="${i}-nome" data-f="${c}.nome" value="${h(x.nome)}" list="lis-${emb ? 'emb' : 'ing'}" autocomplete="off" maxlength="60" placeholder="${emb ? 'Caixa, forminha…' : 'Farinha, ovos…'}"></label><label>Quanto<input id="f-q${n}-${m}" data-f="${c}.qtd" value="${h(x.qtd)}" ${num}></label><label>Medida<select id="${i}-med" data-f="${c}.med">${medOps(x.nome, x.med)}</select></label><button type="button" data-a="tirar" data-e="${n}" data-v="${m}" aria-label="Tirar ${h(x.nome || item)}">×</button>${ui.folha.d.mover ? `<label class="tudo">Passar para<select data-mover="${n}.${m}">${todas.map((t, z) => `<option value="${z}" ${z === n ? 'selected' : ''}>${h(t.nome || `Etapa ${z + 1}`)}</option>`).join('')}</select></label>` : ''}</div>`; }).join('')}
    <div class="linha"><button type="button" class="b s p" data-a="somar" data-e="${n}">Mais um ${item}</button>${todas.length > 1 ? `<button type="button" class="b v" data-a="tiraretapa" data-v="${n}">Tirar etapa</button>` : ''}</div>
    <label>${emb ? 'Como montar e entregar (opcional)' : 'Modo de preparo (opcional)'}<textarea id="f-p${n}" data-f="${k}.preparo" rows="2">${h(e.preparo)}</textarea></label></fieldset>`;
}
// Receita para ler: `vezes` multiplica as quantidades; `custo`, se vier, põe o valor de cada etapa por unidade vendida.
const lerReceita = (p, vezes = 1, custo = null) => M.etapasDe(p).map((e, n) => `<div class="passos"><div class="linha"><b>${h(e.nome || 'Receita')}</b>${custo && custo.etapas[n].valor ? `<b class="num">${R(custo.etapas[n].valor)}</b>` : ''}</div>${e.linhas.length ? `<dl class="rec">${e.linhas.map((x) => { const i = acha('insumos', x.insumo); return `<dt>${h(i.nome)}</dt><dd>${Q(x.qtd * vezes, i.un)}</dd>`; }).join('')}</dl>` : ''}${e.minutos || e.forno ? `<p class="mute">${[custo && e.minutos ? `Tempo: ${horas(e.minutos)}` : '', e.forno ? `${M.EQUIP[e.equip]}: ${horas(e.forno)}` : ''].filter(Boolean).join('. ')}${(custo && e.minutos) || e.forno ? (e.lote ? `, por leva de até ${N(e.lote)}` : ', por receita') : ''}</p>` : ''}${e.preparo && !custo ? `<p>${h(e.preparo)}</p>` : ''}</div>`).join('');

const FORM = {
  escolher: () => `<h2 id="ft">O que você quer registrar?</h2><button type="button" class="b" data-a="novopedido">Pedido de cliente</button><button type="button" class="b s" data-a="venda">Venda de pronta entrega</button><button type="button" class="b s" data-a="fornada" data-v="${ui.aba === 'agenda' ? 'plano' : 'feito'}">Produção para vender</button><button type="button" class="b s" data-a="novatarefa" data-v="mercado">Ida ao mercado</button><button type="button" class="b s" data-a="novatarefa" data-v="producao">Tarefa da cozinha</button><button type="button" class="b s" data-a="novatarefa" data-v="outro">Outra tarefa</button><button type="button" class="b v" data-a="fechar">Fechar</button>`,
  pedido: (f) => `<h2 id="ft">${f.id ? 'Editar pedido' : 'Novo pedido'}</h2><div class="g2">${F('cliente', 'Nome do cliente', 'autocomplete="off" list="lis-cli" maxlength="60"')}${F('fone', 'Telefone', 'type="tel" autocomplete="off" placeholder="(75) 90000-0000"')}</div>${F('insta', 'Instagram (opcional)', INSTA)}<div id="cli" aria-live="polite"></div><datalist id="lis-cli">${[...new Set(db.clientes.map((c) => c.nome))].sort((a, b) => a.localeCompare(b, 'pt-BR')).map((n) => `<option value="${h(n)}"></option>`).join('')}</datalist>
    <div class="g2">${F('dia', 'Entregar em', 'type="date"')}${F('hora', 'Horário da entrega', 'type="time"')}</div><div class="g2">${F('produzir', 'Produzir em', 'type="date"')}${F('horaProduzir', 'Começar às (opcional)', 'type="time"')}</div>
    <h3>Produtos</h3>${f.d.itens.map((i, n) => `<div class="li">${S(`itens.${n}.produto`, 'Produto', vivos('produtos').map((p) => [p.id, `${p.nome} (${p.un})`]), i.produto)}<label>Quantos<input id="f-q${n}" data-f="itens.${n}.qtd" value="${h(i.qtd)}" ${num}></label><label>Preço de cada<input id="f-p${n}" data-f="itens.${n}.preco" value="${h(i.preco)}" ${num}></label><button type="button" data-a="tirar" data-v="${n}" aria-label="Tirar produto">×</button></div>`).join('')}<div><button type="button" class="b s p" data-a="somar">Mais um produto</button></div>
    <div><h3>Embalagem do pedido</h3><p class="mute">Para o que junta tudo: cesta, bandeja grande, sacola. O que já está na receita de cada produto não precisa repetir.</p></div>${f.d.extras.map((x, n) => `<div class="li x"><label>Item<input id="f-extras-${n}-nome" data-f="extras.${n}.nome" value="${h(x.nome)}" list="lis-emb" autocomplete="off" maxlength="60" placeholder="Cesta, bandeja…"></label><label>Quanto<input id="f-x${n}" data-f="extras.${n}.qtd" value="${h(x.qtd)}" ${num}></label><button type="button" data-a="tiraextra" data-v="${n}" aria-label="Tirar ${h(x.nome || 'item')}">×</button></div>`).join('')}${listas()}<div><button type="button" class="b s p" data-a="somaextra">Pôr embalagem</button></div>
    <label>Observações<textarea id="f-obs" data-f="obs" rows="2">${h(f.d.obs)}</textarea></label>${f.id ? '' : `<div class="g2">${F('sinal', 'Sinal já recebido (R$)', num)}${S('sinalforma', 'Forma do sinal', formasOps())}</div>`}<div id="calc" aria-live="polite"></div>${rodape('Salvar pedido', f.id && 'Excluir')}`,
  cliente: (f) => `<h2 id="ft">${f.id ? 'Editar cliente' : 'Novo cliente'}</h2>${F('nome', 'Nome', 'autocomplete="off" maxlength="60"')}${F('fone', 'Telefone (opcional)', 'type="tel" autocomplete="off" placeholder="(75) 90000-0000"')}${F('insta', 'Instagram (opcional)', INSTA)}<p class="mute">No Instagram, escreva o @ ou cole o endereço do perfil.</p>${rodape('Salvar cliente', f.id && 'Excluir')}`,
  vercliente: (f) => {
    const c = acha('clientes', f.id), l = pedidosDe(c.id).sort((p, q) => M.dataPedido(q).localeCompare(M.dataPedido(p))), x = M.perfilCliente(db, c.id, hoje()), falta = l.reduce((s, p) => s + Math.max(0, M.totalPedido(p) - M.recebido(p)), 0), li = (r, v) => `<li><span>${r}</span><b>${v}</b></li>`, n = f.d.n || 10;
    const formas = {}; for (const y of l.flatMap((p) => p.pagamentos)) if (y.forma) formas[y.forma] = (formas[y.forma] || 0) + 1;
    const mais = Object.entries(formas).sort((p, q) => q[1] - p[1])[0]?.[0];
    return `<div class="linha"><h2 id="ft">${h(c.nome)}</h2>${seloCli(x)}</div>${contatos(c) || '<p class="mute">Ainda sem telefone e sem Instagram.</p>'}
    <ul class="lista conta">${li('Pedidos entregues', x.entregues)}${x.entregues ? li('Já comprou', R(x.total)) + li('Valor médio', R(x.total / x.entregues)) + li('Último entregue', diaTodo(x.ultimo)) : ''}${x.cada ? li('Compra em média a cada', x.cada === 1 ? '1 dia' : `${x.cada} dias`) : ''}${x.favorito ? li('O que mais pede', h(prod(x.favorito).nome)) : ''}${mais ? li('Costuma pagar com', M.FORMAS[mais]) : ''}${falta > 0.005 ? li('Falta pagar', R(falta)) : ''}</ul>
    <h3>Histórico de pedidos (${l.length})</h3>${l.length ? l.slice(0, n).map(fichaPedido).join('') : '<p class="mute">Nenhum pedido ainda.</p>'}${l.length > n ? `<button type="button" class="b s" data-a="maisficha">Ver pedidos mais antigos (${l.length - n})</button>` : ''}
    <div class="uma"><button type="button" class="b" data-a="novopedido" data-id="${c.id}">Novo pedido</button><button type="button" class="b s" data-a="cliente" data-id="${c.id}" aria-label="Editar cliente">Editar</button><button type="button" class="b perigo" data-a="excluircliente" data-id="${c.id}" aria-label="Excluir cliente">Excluir</button><button type="button" class="b v" data-a="fechar">Fechar</button></div>`;
  },
  excluircliente: (f) => {
    const c = acha('clientes', f.id), l = pedidosDe(c.id), pagos = l.filter((p) => p.status === 'entregue' && M.recebido(p) >= M.totalPedido(p) - 0.005).length, vivo = l.length - pagos;
    return `<h2 id="ft">Excluir ${h(c.nome)}?</h2><p>O cadastro sai da lista de clientes, com o telefone e o Instagram.</p>${l.length ? `<p>${l.length === 1 ? 'O pedido feito fica no histórico' : `Os ${l.length} pedidos feitos ficam no histórico`} só com o nome, para as contas do Financeiro não mudarem.</p>` : ''}
    ${vivo ? `<p class="nota gema"><b>${vivo === 1 ? '1 pedido ainda está' : `${vivo} pedidos ainda estão`} por entregar ou por receber.</b> ${vivo === 1 ? 'Ele continua' : 'Eles continuam'} na agenda e no valor a receber, mas sem o contato.</p>` : ''}
    ${pagos ? `<div><label class="check"><input type="checkbox" id="f-tudo" data-f="tudo" ${f.d.tudo ? 'checked' : ''}>Apagar também ${pagos === 1 ? 'o pedido já entregue e pago' : `os ${pagos} pedidos já entregues e pagos`}</label><p class="mute">Marcando, esses valores saem do faturamento e dos relatórios.</p></div>` : ''}
    <div class="linha"><button type="button" class="b perigo cheio" data-a="excluirja">Confirmar exclusão</button><button type="button" class="b s" data-a="vercliente" data-id="${c.id}">Cancelar</button></div>`;
  },
  verpedido: (f) => {
    const p = acha('pedidos', f.id), falta = M.totalPedido(p) - M.recebido(p), custo = M.custoPedido(p);
    return `<div class="linha"><h2 id="ft">${h(quem(p))}</h2>${selo(p)}</div><p>${p.balcao ? `Venda de pronta entrega, ${quando(p.entregueEm)}.</p><p hidden>` : ''}Entregar ${quando(p.entrega.slice(0, 10))}, ${dt(p.entrega.slice(0, 10), { day: 'numeric', month: 'long' })}, às ${p.entrega.slice(11, 16)}. ${p.status === 'aberto' ? `Produzir ${quando(p.produzir)}${p.horaProduzir ? ` às ${p.horaProduzir}` : ''}.` : `Produzido ${quando(p.produzidoEm)}.`}</p>${contatos(acha('clientes', p.clienteId))}${p.clienteId ? `<div><button type="button" class="b v" data-a="vercliente" data-id="${p.clienteId}">Ver cadastro do cliente</button></div>` : ''}${p.obs ? `<p class="nota">${h(p.obs)}</p>` : ''}
    ${p.itens.some((i) => prod(i.produto).foto) ? `<div class="fotos">${p.itens.filter((i) => prod(i.produto).foto).map((i) => `<figure><img src="${h(prod(i.produto).foto)}" alt=""><figcaption>${h(prod(i.produto).nome)}</figcaption></figure>`).join('')}</div>` : ''}
    <ul class="lista conta">${p.itens.map((i) => `<li><span>${N(i.qtd)} ${h(unv(prod(i.produto), i.qtd))}</span><b>${R(i.qtd * i.preco)}</b></li>`).join('')}${(p.extras || []).map((x) => { const i = acha('insumos', x.insumo); return `<li><span>Embalagem: ${h(i.nome.toLowerCase())}</span><b>${Q(x.qtd, i.un)}</b></li>`; }).join('')}<li><span>Total</span><b class="t">${R(M.totalPedido(p))}</b></li><li><span>Recebido</span><b>${R(M.recebido(p))}</b></li>${custo === null ? '' : `<li><span>Lucro deste pedido</span><b>${R(M.totalPedido(p) - custo)}</b></li>`}</ul>
    ${p.status === 'entregue' ? '' : `<details><summary>Receita deste pedido, por etapa</summary>${p.itens.map((i) => { const x = prod(i.produto); return `<h3>${N(i.qtd)} ${h(unv(x, i.qtd))}</h3>${lerReceita(x, i.qtd / x.rende)}`; }).join('')}</details>`}
    ${p.status === 'aberto' && M.temPronto(db, p.itens) ? `<div class="nota ok"><b>Você já tem isto pronto.</b> Dá para atender sem produzir de novo.<br><button type="button" class="b s" data-a="usarpronto" data-id="${p.id}">Usar os prontos</button></div>` : ''}${p.status === 'aberto' ? avisoEstoque(p) : ''}<div class="linha" style="justify-content:start">${p.status === 'aberto' ? `<button type="button" class="b" data-a="produzir" data-id="${p.id}">Marcar como produzido</button>` : ''}${p.status === 'entregue' ? '' : `<button type="button" class="b ${p.status === 'aberto' ? 's' : ''}" data-a="entregar" data-id="${p.id}">Marcar como entregue</button>`}</div>
    ${p.pagamentos.length ? `<div><h3>Pagamentos</h3><ul class="pags">${p.pagamentos.map((x, n) => `<li><span><b>${R(x.valor)}</b><small>${diaTodo(x.data)}</small></span><select data-forma="${n}" id="forma-${n}" aria-label="Forma do pagamento de ${R(x.valor)}">${[['', 'Não informada'], ...Object.entries(M.FORMAS)].map(([k, t]) => `<option value="${k}" ${k === (x.forma || '') ? 'selected' : ''}>${t}</option>`).join('')}</select><button type="button" class="b v" data-a="tirarpag" data-n="${n}" aria-label="Tirar o pagamento de ${R(x.valor)}">Tirar</button></li>`).join('')}</ul></div>` : ''}
    ${falta > 0.005 ? `<div><h3>Registrar pagamento</h3><div class="g2">${F('valor', 'Valor (R$)', num, f.d.valor ?? campoN(falta))}${S('forma', 'Forma de pagamento', formasOps(), f.d.forma || '')}${F('quando', 'Recebido em', 'type="date"', f.d.quando || hoje())}<button type="button" class="b s" data-a="pagar">Recebi</button></div></div>` : '<p class="nota ok">Pedido todo pago.</p>'}
    ${p.status === 'entregue' ? '' : noGoogle(`entregar-${p.id}`, p.entrega.slice(0, 10))}<p class="erro" id="erro" role="alert"></p><div class="linha">${p.status === 'aberto' ? `<button type="button" class="b v" data-a="editarpedido" data-id="${p.id}">Editar pedido</button>` : p.balcao ? `<button type="button" class="b perigo" data-a="cancelarvenda" data-id="${p.id}">Cancelar venda</button>` : `<button type="button" class="b v" data-a="reabrir" data-id="${p.id}">Voltar para “a produzir”</button>`}<button type="button" class="b v" data-a="fechar">Fechar</button></div>`;
  },
  fornada: (f) => `<h2 id="ft">${f.id ? 'Produção programada' : 'Produção para vender'}</h2>${S('feito', 'Situação', [['plano', 'Vou produzir: marcar na agenda'], ['feito', 'Já produzi: pôr nos prontos']])}
    <div class="g2">${F('dia', f.d.feito === 'plano' ? 'Produzir em' : 'Produzido em', 'type="date"')}${f.d.feito === 'plano' ? F('hora', 'Começar às (opcional)', 'type="time"') : ''}${F('vale', 'Vale por quantos dias (opcional)', num)}</div>
    <h3>O que ${f.d.feito === 'plano' ? 'vai fazer' : 'fez'} e quantos</h3>${f.d.itens.map((i, n) => `<div class="li x">${S(`itens.${n}.produto`, 'Produto', vivos('produtos').map((p) => [p.id, `${p.nome} (${p.un})`]), i.produto)}<label>Quantos<input id="f-q${n}" data-f="itens.${n}.qtd" value="${h(i.qtd)}" ${num}></label><button type="button" data-a="tirar" data-v="${n}" aria-label="Tirar produto">×</button></div>`).join('')}<div><button type="button" class="b s p" data-a="somar">Mais um produto</button></div>
    ${f.d.feito === 'plano' ? '' : `<div><label class="check"><input type="checkbox" id="f-tirar" data-f="tirar" ${f.d.tirar ? 'checked' : ''}>Tirar os ingredientes do estoque</label><p class="mute">Desmarque só para o que já estava pronto antes de você começar a usar esta parte.</p></div>`}<div id="calc" aria-live="polite"></div>${rodape(f.d.feito === 'plano' ? 'Salvar na agenda' : 'Pôr nos prontos', f.id && 'Excluir')}`,
  venda: (f) => `<h2 id="ft">Venda de pronta entrega</h2><div class="vend">${f.d.itens.map((i, n) => `<div><b>${h(prod(i.produto).nome)}</b><small>${N(i.tem)} ${i.tem === 1 ? 'pronto' : 'prontos'}</small><label>Quantos<input id="f-q${n}" data-f="itens.${n}.qtd" value="${h(i.qtd)}" placeholder="0" ${num}></label><label>Preço de cada<input id="f-p${n}" data-f="itens.${n}.preco" value="${h(i.preco)}" ${num}></label></div>`).join('')}</div>
    <div class="g2">${S('forma', 'Como pagou', [...formasOps(), ['depois', 'Vai pagar depois']])}${F('dia', 'Dia da venda', 'type="date"')}</div>${F('cliente', 'Cliente (opcional)', 'autocomplete="off" list="lis-cli" maxlength="60"')}<datalist id="lis-cli">${[...new Set(db.clientes.map((c) => c.nome))].map((n) => `<option value="${h(n)}"></option>`).join('')}</datalist><p class="mute">Com o nome, a venda entra no histórico do cliente.</p><div id="calc" aria-live="polite"></div>${rodape('Registrar venda')}`,
  pronto: (f) => {
    const p = prod(f.id), e = M.estoqueProntos(db)[f.id] || { qtd: 0, lotes: [] }, T = { feito: 'Produção', venda: 'Venda', perda: 'Perda', contagem: 'Contagem', sobra: 'Sobra do histórico apagado' };
    const l = db.prontos.map((m, n) => [m, n]).filter(([m]) => m.produto === f.id && T[m.tipo]).sort((a, b) => b[0].data.localeCompare(a[0].data) || b[1] - a[1]).slice(0, 15);
    return `<h2 id="ft">${h(p.nome)}</h2><p>${N(e.qtd)} ${e.qtd === 1 ? 'pronto' : 'prontos'} para vender.</p>${e.lotes.length ? `<ul class="lista conta">${e.lotes.map((x) => `<li><span>Feito ${quando(x.data)}${x.vence ? `, ${textoVence(x.vence)}` : ''}</span><b>${N(x.qtd)}</b></li>`).join('')}</ul>` : ''}
    <div class="g2">${S('tipo', 'O que aconteceu', [['perda', 'Estragou, quebrou ou dei'], ['contagem', 'Contei e o número é outro']])}<label>${f.d.tipo === 'perda' ? 'Quantos' : 'Quantos há de verdade'}<input id="f-qtd" data-f="qtd" value="${h(f.d.qtd)}" ${num}></label></div>${rodape('Salvar acerto')}
    <h3>Entradas e saídas</h3><ul class="lista conta">${l.map(([m]) => `<li><span>${T[m.tipo]}${m.pedido && acha('pedidos', m.pedido)?.cliente ? ` para ${h(acha('pedidos', m.pedido).cliente)}` : ''}<small>${curta(m.data)}${m.tipo === 'feito' ? ` <button type="button" class="b v" data-a="desfornada" data-id="${m.fornada}">Desfazer</button>` : m.pedido && acha('pedidos', m.pedido) ? ` <button type="button" class="b v" data-a="pedido" data-id="${m.pedido}">Abrir</button>` : ''}</small></span><b class="${m.qtd < 0 ? 'neg' : 'pos'}">${m.qtd < 0 ? '−' : '+'}${N(Math.abs(m.qtd))}</b></li>`).join('')}</ul>`;
  },
  tarefa: (f) => `<h2 id="ft">${f.id ? 'Tarefa' : f.d.tipo === 'mercado' ? 'Ida ao mercado' : 'Nova tarefa'}</h2>${F('titulo', 'O que fazer', 'autocomplete="off"')}<div class="g2">${F('data', 'Dia', 'type="date"')}${F('hora', 'Horário (opcional)', 'type="time"')}</div><div class="g2">${S('tipo', 'Tipo', [['mercado', 'Mercado e compras'], ['producao', 'Cozinha e produção'], ['outro', 'Outra coisa']])}${S('repetir', 'Repetir', [['', 'Não repete'], ['semanal', 'Toda semana'], ['mensal', 'Todo mês']])}</div>${f.d.tipo === 'mercado' ? F('cobrir', 'Comprar para os pedidos produzidos até', 'type="date"') : ''}<label>Observações<textarea id="f-obs" data-f="obs" rows="2">${h(f.d.obs)}</textarea></label><div id="calc" aria-live="polite"></div>${f.id ? noGoogle(`tarefa-${f.id}`, acha('tarefas', f.id)?.data) : ''}${rodape('Salvar tarefa', f.id && 'Excluir')}`,
  compra: () => `<h2 id="ft">Registrar compra</h2>${S('insumo', 'O que comprou', insOps())}<div class="g2"><label><span>Quantidade <span id="un"></span></span><input id="f-qtd" data-f="qtd" value="${h(ui.folha.d.qtd)}" ${num}></label>${F('data', 'Data', 'type="date"')}</div><div class="g2">${F('preco', 'Preço de cada (R$)', num)}${F('total', 'ou valor total pago (R$)', num)}</div><div id="calc" aria-live="polite"></div>${rodape('Salvar compra')}`,
  insumo: (f) => `<h2 id="ft">${f.id ? h(acha('insumos', f.id).nome) : f.d.tipo === 'emb' ? 'Nova embalagem' : 'Novo ingrediente'}</h2>${F('nome', 'Nome', 'autocomplete="off"')}${S('tipo', 'O que é', [['ing', 'Ingrediente'], ['emb', 'Embalagem ou item de entrega']])}<div class="g2">${f.id ? '' : S('un', 'Como você compra', Object.entries(M.UNIDADES))}${F('min', 'Avisar quando tiver menos de', num)}</div>${f.id ? (db.movs.some((m) => m.insumo === f.id && m.tipo === 'compra') ? '' : F('preco', `Quanto custa cada ${M.UNIDADES[acha('insumos', f.id).un]} (R$), até registrar uma compra`, num)) + historico(f.id) : `<p class="mute">${f.d.tipo === 'emb' ? 'Caixa, forminha, bandeja, cesta, fita, sacola: o que vai junto na entrega entra no custo e na lista de compras.' : 'O preço entra no custo de cada receita.'}</p><div class="g2">${F('qtd', 'Quanto tem agora (opcional)', num)}${F('preco', 'Preço de cada (R$)', num)}</div>`}${rodape('Salvar', f.id && 'Excluir')}`,
  acerto: (f) => { const i = acha('insumos', f.id), q = M.estoque(db)[f.id].qtd; return `<h2 id="ft">${h(i.nome)}</h2><p>O caderno diz que há ${Q(q, i.un)}.</p>${S('tipo', 'O que aconteceu', [['perda', 'Estragou, quebrou ou usei em casa'], ['contagem', 'Contei e o número é outro']])}<label>${f.d.tipo === 'perda' ? 'Quanto perdeu' : 'Quanto tem de verdade'} (${M.UNIDADES[i.un]})<input id="f-qtd" data-f="qtd" value="${h(f.d.qtd)}" ${num}></label>${rodape('Salvar')}`; },
  produto: (f) => `<h2 id="ft">${f.id ? 'Editar produto' : 'Novo produto'}</h2>${F('nome', 'Nome', 'autocomplete="off" placeholder="Bolo de morango, bobó…"')}<div class="amostra">${f.d.foto ? `<img class="gr" src="${h(f.d.foto)}" alt="Foto do produto">` : ''}<label class="b s arq">${f.d.foto ? 'Trocar foto' : 'Pôr foto do produto'}<input type="file" id="arqfoto" accept="image/*"></label>${f.d.foto ? '<button type="button" class="b v" data-a="semfoto">Remover foto</button>' : ''}</div><div class="g2">${F('un', 'Vendido por (bolo, litro, cento…)', 'autocomplete="off"')}${F('preco', 'Preço de venda (R$, opcional)', num)}</div>${F('rende', 'A receita rende quantos', num)}<div><h3>Etapas da receita</h3><p class="mute">Separe o preparo em partes: massa, recheio, cobertura, embalagem. As quantidades são para a receita inteira. Se quiser, salve só o nome agora e ponha a receita depois.</p></div>${listas()}
    ${f.d.etapas.map(formEtapa).join('')}
    <div><h3>Mais uma etapa</h3><div class="mais">${SUGESTOES.filter((x) => !f.d.etapas.some((e) => e.nome.trim().toLowerCase() === x.toLowerCase())).map((x) => `<button type="button" class="b s p" data-a="etapa" data-v="${x}">${x}</button>`).join('')}<button type="button" class="b s p" data-a="etapa" data-v="">Outra</button></div>${f.d.etapas.length > 1 && !f.d.mover ? '<button type="button" class="b v" data-a="mover">Mudar ingredientes de etapa</button>' : ''}</div><div id="calc" aria-live="polite"></div>${rodape('Salvar produto', f.id && 'Excluir')}`,
  custo: (f) => `<h2 id="ft">${f.id ? 'Editar gasto' : 'Conta ou gasto'}</h2>${F('nome', 'Nome', 'placeholder="Energia, gás, entrega…"')}<div class="g2">${F('valor', 'Valor (R$)', num)}${S('tipo', 'Quando', [['mensal', 'Todo mês'], ['avulso', 'Só uma vez']])}</div>${f.d.tipo === 'avulso' ? F('data', 'Data', 'type="date"') : '<p class="mute">Na energia e no gás da casa, lance só a parte da cozinha. Se o valor mudar, os meses anteriores ficam como estavam.</p>'}${rodape('Salvar', f.id && (f.d.tipo === 'mensal' ? 'Encerrar' : 'Excluir'))}`,
  precos: (f) => `<h2 id="ft">Quanto custa cada item</h2><p class="mute">Preencha os que souber. Se um pacote de 5 kg custa R$ 20,00, o quilo sai a R$ 4,00. Isso não põe nada no estoque: serve para calcular o custo até você registrar uma compra.</p>${f.d.itens.map((x, n) => { const i = acha('insumos', x.id); return `<label>${h(i.nome)}: R$ por ${M.UNIDADES[i.un]}<input id="f-v${n}" data-f="itens.${n}.preco" value="${h(x.preco)}" ${num}></label>`; }).join('')}${rodape('Salvar preços')}`,
  forno: (f) => `<h2 id="ft">Forno e fogão</h2><p class="mute">Preencha só o que você usa.</p><h3>A gás</h3><div class="g2">${F('botijao', 'Preço do botijão (R$)', num)}${F('quilos', 'Quilos do botijão', num)}</div><div class="g2">${F('gasForno', 'Forno: quilos por hora', num)}${F('gasFogao', 'Uma boca: quilos por hora', num)}</div><p class="mute">O número certo está na etiqueta do Inmetro ou no manual. Sem ele, deixe os que já vieram: são estimativas para fogão de casa. Forno costuma gastar de 0,2 a 0,4.</p>
    <h3>Elétrico</h3><div class="g2">${F('potencia', 'Potência do forno (watts)', num)}${F('tarifa', 'Preço do kWh (R$)', num)}</div><p class="mute">A potência está na etiqueta do forno, e o preço do kWh, na conta de luz. O forno liga e desliga sozinho para manter o calor, então o gasto real costuma ser um pouco menor.</p><div id="calc" aria-live="polite"></div>
    ${f.d.contas.length ? `<div><h3>Contas do mês que já são do forno ou do fogão</h3><p class="mute">Marque a do gás, para ela não contar duas vezes no custo. A de energia, só se for toda do forno; se não for, deixe sem marcar e lance nela só o resto da cozinha. No Financeiro, todas continuam sendo descontadas.</p>${f.d.contas.map((c, n) => `<label class="check"><input type="checkbox" id="f-c${n}" data-f="contas.${n}.forno" ${c.forno ? 'checked' : ''}>${h(c.nome)}</label>`).join('')}</div>` : ''}${rodape('Salvar')}`,
  config: () => `<h2 id="ft">Seu tempo e sua margem</h2>${F('valorHora', 'Quanto vale sua hora (R$)', num)}${F('horasMes', 'Horas de cozinha por mês', num)}<p class="mute">As contas do mês são divididas por essas horas. Um bolo que leva mais tempo carrega uma parte maior de luz e gás.</p>${F('margem', 'Quanto quer que sobre de cada venda (%)', num)}${rodape('Salvar')}`,
  imprimir: (f) => { const p = f.d; return `<h2 id="ft">Imprimir para o mural</h2><div class="seg" role="group" aria-label="Período">${[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['livre', 'Datas']].map(([v, t]) => `<button type="button" data-a="ptipo" data-v="${v}" aria-pressed="${p.tipo === v}">${t}</button>`).join('')}</div>
    <div class="g2">${F('ref', p.tipo === 'livre' ? 'De' : p.tipo === 'dia' ? 'Dia' : p.tipo === 'semana' ? 'Um dia dessa semana' : 'Um dia desse mês', 'type="date"')}${p.tipo === 'livre' ? F('fim', 'Até', 'type="date"') : ''}</div>
    <div><h3>O que sai no papel</h3>${[['agenda', 'Agenda: tarefas, produção e entregas'], ['ingredientes', 'Ingredientes e embalagens: quanto vai gastar no período'], ['receitas', 'Receitas por etapa, já multiplicadas pela quantidade']].map(([k, t]) => `<label class="check"><input type="checkbox" id="f-${k}" data-f="${k}" ${p[k] ? 'checked' : ''}>${t}</label>`).join('')}</div>
    <div id="calc" aria-live="polite"></div><p class="erro" id="erro" role="alert"></p><div class="linha"><span><button type="button" class="b" data-a="pdf">Gerar PDF</button> ${!noClaude && matchMedia('(pointer:fine)').matches ? '<button type="button" class="b s" data-a="papel">Imprimir direto</button>' : ''}</span><button type="button" class="b v" data-a="fechar">Fechar</button></div>`; },
  marca: (f) => `<h2 id="ft">Seu negócio</h2><p class="mute">Aparece no topo do app e nas folhas impressas. Fica guardado só neste aparelho.</p>${F('nome', 'Nome da doceria', 'autocomplete="off" maxlength="60"')}${F('pessoa', 'Seu nome, para a saudação (opcional)', 'autocomplete="off" maxlength="30"')}${F('contato', 'Telefone ou Instagram (opcional)', 'autocomplete="off" maxlength="60"')}
    <div class="amostra">${f.d.logo ? `<img src="${h(f.d.logo)}" alt="Seu logotipo">` : ''}<label class="b s arq">${f.d.logo ? 'Trocar logotipo' : 'Escolher logotipo'}<input type="file" id="arqlogo" accept="image/*"></label>${f.d.logo ? '<button type="button" class="b v" data-a="semlogo">Tirar</button>' : ''}</div>
    <div><h3>Cor do app</h3><div class="cores" style="margin-top:8px">${Object.entries(CORES).map(([k, c]) => `<button type="button" data-a="cor" data-v="${k}" aria-pressed="${f.d.cor === k}"><i style="background:${c[4]};border:2px solid ${c[2]}"></i>${c[3]}</button>`).join('')}</div></div>${S('moldura', 'Moldura das folhas impressas', Object.entries(MOLDURAS))}${rodape('Salvar')}
    <button type="button" class="b s" data-a="copias">Cópia de segurança</button>`,
  avisos: (f) => { const c = avs, liga = (k, t) => `<label class="check"><input type="checkbox" id="f-${k}" data-av="${k}" ${c[k] ? 'checked' : ''}>${t}</label>`, hora = (k) => `<label>Às<input type="time" id="f-${k}" data-av="${k}" value="${c[k]}"></label>`, antes = (k) => `<label>Quanto antes<select id="f-${k}" data-av="${k}">${[[0, 'Na hora'], [15, '15 minutos'], [30, '30 minutos'], [60, '1 hora'], [120, '2 horas'], [240, '4 horas'], [1440, '1 dia']].map(([v, t]) => `<option value="${v}" ${v === +c[k] ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
    return `<h2 id="ft">Avisos</h2><div><h3>Do que lembrar</h3>${liga('amanha', 'A agenda do dia seguinte')}${c.amanha ? hora('horaAmanha') : ''}${liga('tarefas', 'Tarefas e ida ao mercado')}${c.tarefas ? antes('antesTarefa') : ''}${liga('pedidos', 'Hora de produzir e de entregar')}${c.pedidos ? antes('antesPedido') : ''}${liga('estoque', 'Conferir o estoque, toda semana')}${c.estoque ? `<div class="g2"><label>Dia<select id="f-diaEstoque" data-av="diaEstoque">${A.DIAS.map((d, i) => `<option value="${i}" ${i === +c.diaEstoque ? 'selected' : ''}>${d}</option>`).join('')}</select></label>${hora('horaEstoque')}</div>` : ''}</div>
    ${!CHAVE_GOOGLE || noClaude ? '' : `<div><h3>Google Agenda</h3>${avs.google ? `<p class="nota ok">Ligado. As agendas Pedidos e Tarefas estão na sua conta do Google.${avs.googleEm ? ` Última atualização: ${quando(avs.googleEm.slice(0, 10))}, às ${avs.googleEm.slice(11)}.` : ''}</p><div class="linha" style="justify-content:start;margin-top:8px"><button type="button" class="b" data-a="google">Atualizar agora</button><button type="button" class="b v" data-a="semgoogle">Desligar</button></div>` : '<p class="mute">O app cria duas agendas na sua conta, Pedidos e Tarefas, com alarme, e mantém as duas em dia. Ele não vê suas outras agendas. O nome do cliente e o pedido vão para o seu Google.</p><button type="button" class="b" data-a="google" style="margin-top:8px">Ligar ao Google Agenda</button>'}</div>`}
    <div><h3>Na agenda do celular</h3><p class="mute">É o jeito de receber o pop-up com o app fechado. O arquivo leva os próximos 30 dias, com alarme, e abre na agenda do iPhone, no Outlook e em outras. O Google Agenda recebe o arquivo pelo computador, em Configurações, Importar, e usa os alarmes que você deixou nele.</p><p>${f.d.mudou ? '<b>A agenda mudou desde o último envio.</b> Mande de novo.' : c.enviado ? `Último envio: ${quando(c.enviado.slice(0, 10))}, às ${c.enviado.slice(11)}.` : 'Ainda não foi enviada.'}</p><button type="button" class="b" data-a="ics" style="margin-top:8px">Mandar para a agenda</button><p class="mute" style="margin-top:8px">O que for excluído aqui precisa ser apagado também lá.</p></div>
    ${noClaude ? '' : `<div><h3>Pop-up do próprio app</h3><p class="mute">Aparece com o app aberto. O que passou nas últimas 12 horas aparece quando ele for aberto de novo.</p>${typeof Notification === 'undefined' ? '<p>Neste navegador não há pop-up. No iPhone, instale o app na Tela de Início e abra por lá.</p>' : Notification.permission === 'denied' ? '<p>Os pop-ups estão bloqueados. Libere as notificações deste app nas configurações do aparelho.</p>' : c.popup ? '<p class="nota ok">Ligado.</p><button type="button" class="b v" data-a="popup" data-v="0">Desligar</button>' : '<button type="button" class="b s" data-a="popup" data-v="1" style="margin-top:8px">Ligar pop-ups</button>'}</div>`}
    <button type="button" class="b v" data-a="fechar">Fechar</button>`; },
  memoria: (f) => { const t = M.tamanhos(db), cabe = t.total + f.d.livre, pct = Math.min(100, (100 * t.total) / cabe), v = f.d.ritmo, li = (r, n) => `<li><span>${r}</span><b>${kb(n)}</b></li>`; return `<h2 id="ft">Memória</h2>
    <div><p><b>${kb(t.total)} em uso</b>, de cerca de ${kb(cabe)} neste aparelho (${pct < 1 ? 'menos de 1' : Math.round(pct)}%).</p><div class="medidor" role="img" aria-label="${Math.round(pct)}% da memória em uso"><i style="width:${Math.max(1, pct)}%"></i></div>
    <p class="mute">${v ? `Seus pedidos ocupam cerca de ${kb(v)} por mês. Nesse ritmo, ${f.d.livre / v > 120 ? 'cabem mais de 10 anos' : f.d.livre / v > 23 ? `cabem mais uns ${Math.floor(f.d.livre / v / 12)} anos` : `cabem mais uns ${Math.floor(f.d.livre / v)} meses`} de pedidos.` : 'Depois do primeiro mês de uso, aparece aqui quanto tempo ainda cabe.'}</p></div>
    <ul class="lista conta">${li('Fotos e logotipo', t.fotos)}${li('Pedidos', t.pedidos)}${li('Entradas e saídas do estoque', t.movs)}${li('Receitas, clientes e o resto', t.resto)}</ul>
    ${f.d.copias ? `<div><h3>Cópias dentro do app</h3><p class="mute">${f.d.copias === 1 ? 'Há 1 cópia guardada' : `Há ${f.d.copias} cópias guardadas`}, cerca de ${kb(f.d.copias * t.total)}. Elas usam outro espaço, bem maior, e o app fica só com as ${C.GUARDA} mais novas.</p>${f.d.copias > 5 ? '<button type="button" class="b s" data-a="poucas">Deixar só as 5 mais novas</button>' : ''}</div>` : ''}
    <div><h3>Apagar histórico antigo</h3><p class="mute">Receitas, clientes, estoque e pedidos por entregar ficam como estão. Os relatórios e o histórico dos clientes perdem o período apagado. A cópia salva antes continua com tudo.</p></div>
    ${S('quanto', 'O que apagar', [['12', 'Tudo com mais de 1 ano'], ['6', 'Tudo com mais de 6 meses'], ['3', 'Tudo com mais de 3 meses'], ['livre', 'Escolher dias, semanas ou meses']])}${f.d.quanto === 'livre' ? `<div class="g2">${F('de', 'Do dia', 'type="date"')}${F('ate', 'Até o dia', 'type="date"')}</div>` : ''}
    <div>${[['pedidos', 'Pedidos entregues e pagos'], ['estoque', 'Entradas e saídas do estoque'], ['tarefas', 'Tarefas feitas'], ['gastos', 'Gastos que aconteceram só uma vez']].map(([k, x]) => `<label class="check"><input type="checkbox" id="f-${k}" data-f="${k}" ${f.d[k] ? 'checked' : ''}>${x}</label>`).join('')}</div>
    <div id="calc" aria-live="polite"></div><p class="erro" id="erro" role="alert"></p><div class="linha"><button type="button" class="b" data-a="limpar">${f.d.salvou ? 'Cópia salva. Apagar agora' : 'Salvar cópia e continuar'}</button><button type="button" class="b v" data-a="fechar">Fechar</button></div>`; },
  copias: (f) => { const n = cop.horas.length; return `<h2 id="ft">Cópia de segurança</h2><div><p>${resumoCopia()}${semCopia() && cop.fora ? ' Houve mudanças depois dela.' : ''}</p><div class="linha" style="justify-content:start;margin-top:8px"><button type="button" class="b" data-a="copia">Salvar cópia agora</button><button type="button" class="b s" data-a="memoria">Memória e limpeza</button></div></div>
    <div><h3>Fazer sozinho</h3><div class="seg" role="group" aria-label="Quantas vezes por dia" style="margin-top:8px">${[[0, 'Desligado'], [1, '1 vez'], [2, '2 vezes'], [3, '3 vezes']].map(([v, t]) => `<button type="button" data-a="vezes" data-v="${v}" aria-pressed="${v === n}">${t}</button>`).join('')}</div></div>
    ${n ? `<div class="g2">${cop.horas.map((x, k) => `<label>${n > 1 ? `${k + 1}º horário` : 'Horário'}<input type="time" id="f-h${k}" data-hora="${k}" value="${x}"></label>`).join('')}</div><p class="mute">Se o app estiver fechado no horário, a cópia sai assim que ele for aberto.</p>` : ''}
    <div><h3>Onde guardar</h3>${C.pastaPossivel() ? `<p class="mute">${pasta ? `Pasta escolhida: <b>${h(pasta.name)}</b>. Ficam nela as ${C.GUARDA} cópias mais novas.` : 'Escolha uma pasta, e o app grava nela sozinho. Se for uma pasta do Google Drive, OneDrive ou iCloud, a cópia também fica na nuvem.'}</p><div class="linha" style="justify-content:start;margin-top:8px"><button type="button" class="b" data-a="pasta">${pasta ? 'Trocar pasta' : 'Escolher pasta'}</button>${pasta ? '<button type="button" class="b v" data-a="sempasta">Parar de usar</button>' : ''}</div>` : `<p class="mute">${noClaude ? 'Dentro do Claude não dá para gravar em pasta. No app instalado, dá no computador, pelo Chrome ou Edge.' : 'Este navegador não deixa um site gravar em pasta sozinho. No horário marcado, a Agenda mostra um aviso, e com um toque você escolhe onde salvar.'}</p>`}</div>
    <div class="linha" style="justify-content:start"><label class="b s arq">Abrir uma cópia<input type="file" id="arqcopia" accept=".json,application/json"></label></div>
    ${f.d.lista?.length ? `<div><h3>Guardadas neste aparelho</h3><p class="mute">Servem para voltar atrás num engano. Se o aparelho se perder, elas se perdem junto.</p><ul class="lista">${f.d.lista.slice(0, 10).map((q) => `<li><span>${quando(q.slice(0, 10))}, ${q.slice(11)}</span><button type="button" class="b s p" data-a="voltar" data-id="${q}">Voltar para esta</button></li>`).join('')}</ul></div>` : ''}<p class="erro" id="erro" role="alert"></p><button type="button" class="b v" data-a="fechar">Fechar</button>`; },
  zerar: () => `<h2 id="ft">${db.exemplo ? 'Começar com o caderno vazio?' : 'Voltar ao exemplo?'}</h2><p>${db.exemplo ? 'Os dados de exemplo saem, e você cadastra os seus.' : 'Tudo o que você cadastrou sai da tela e entra o exemplo.'} Dá para desfazer logo em seguida.</p><div class="linha"><button type="button" class="b" data-a="zerarja">${db.exemplo ? 'Esvaziar' : 'Trocar pelo exemplo'}</button><button type="button" class="b v" data-a="fechar">Cancelar</button></div>`,
};
function historico(id) {
  const i = acha('insumos', id), l = db.movs.filter((m) => m.insumo === id).map((m, n) => [m, n]).sort((a, b) => b[0].data.localeCompare(a[0].data) || b[1] - a[1]).slice(0, 15);
  const T = { compra: 'Compra', producao: 'Produção', perda: 'Perda', contagem: 'Contagem', saldo: 'Saldo do histórico apagado' };
  return `<h3>Últimas entradas e saídas</h3><ul class="lista conta">${l.map(([m]) => `<li><span>${T[m.tipo]}${m.fornada ? ' para vender' : m.pedido ? ` para ${h(acha('pedidos', m.pedido)?.cliente || 'sem nome')}` : ''}<small>${curta(m.data)}${m.preco ? `, ${R(m.preco)} cada` : ''}</small></span><b class="${m.qtd < 0 ? 'neg' : 'pos'}">${m.qtd < 0 ? '−' : '+'}${Q(Math.abs(m.qtd), i.un)}</b></li>`).join('') || '<li>Nada ainda.</li>'}</ul>`;
}
function avisoEstoque(p, base = db) {
  if (!p.produzir || !p.itens.length) return '';
  const semR = avisoReceita(p.itens), seu = M.consumoPedido(base, p), l = M.necessidade(base, '0', p.produzir, p).filter((x) => x.comprar > 0 && seu[x.id]);
  if (!Object.keys(seu).length) return semR;
  return semR + (l.length ? `<div class="nota ruim"><b>Falta comprar até ${quando(p.produzir)}:</b><dl class="rec">${l.map((x) => `<dt>${h(x.insumo.nome)}</dt><dd>${Q(x.comprar, x.insumo.un)}</dd>`).join('')}</dl><small>Já conta o que os pedidos anteriores vão usar.</small></div>` : `<p class="nota ok">O estoque dá para ${p.plano ? 'esta produção' : 'este pedido'}, já contando os anteriores.</p>`);
}

const extrasDe = (d) => M.itensDigitados(db, d.extras.map((x) => ({ nome: x.nome, qtd: M.numero(x.qtd) || 0, emb: true })));
const itensDe = (d) => d.itens.map((i) => ({ produto: i.produto, qtd: M.numero(i.qtd) || 0, preco: M.numero(i.preco) || 0 }));
// Do que foi digitado para o que se guarda. Etapa em branco é descartada.
function receitaDe(d, id) {
  const l = d.etapas.map((e) => ({ nome: e.nome.trim(), minutos: M.numero(e.minutos) || 0, preparo: e.preparo.trim(), lote: (e.modo === 'lote' && M.numero(e.lote)) || 0, equip: e.equip, forno: (e.equip && M.numero(e.forno)) || 0, linhas: e.receita.map((x) => ({ nome: x.nome, med: x.med, qtd: M.numero(x.qtd) || 0, emb: ehEntrega(e.nome) })).filter((x) => x.nome.trim() && x.qtd > 0) })).filter((e) => e.nome || e.minutos || e.forno || e.preparo || e.linhas.length);
  const rende = M.numero(d.rende) || 1, it = M.itensDigitados(db, l.flatMap((e, etapa) => e.linhas.map((x) => ({ ...x, etapa }))), id);
  return { base: it.db, erro: it.erro, dados: { minutos: l.reduce((s, e) => s + e.minutos * M.vezesDe({ rende }, e, rende), 0), etapas: l.map(({ linhas, ...e }) => e), receita: it.linhas } };
}

// Contas que mudam enquanto se digita.
// Nome mudado num pedido que é o único da pessoa: é correção do cadastro, não outra pessoa.
const soCorrige = (d) => !!ui.folha.id && !!d.clienteId && acha('pedidos', ui.folha.id).clienteId === d.clienteId && pedidosDe(d.clienteId).length === 1;
// No pedido: diz se o nome já tem cadastro e deixa escolher entre pessoas de mesmo nome.
function pintarCliente(d) {
  const iguais = M.clientesDe(db, d.cliente), c = $('#cli'), bot = (x) => `<button type="button" class="b s p" data-a="escolhercliente" data-id="${x.id}">${h(x.nome)}, ${h(x.fone || (x.insta ? `@${x.insta}` : 'sem contato'))}</button>`;
  c.innerHTML = !iguais.length ? '' : `<p class="mute">${d.clienteId ? 'Já está nos seus clientes. O que mudar aqui muda no cadastro.' : 'Vai ficar como um cadastro novo, com o mesmo nome.'}</p><div class="linha" style="justify-content:start">${iguais.filter((x) => x.id !== d.clienteId).map(bot).join('')}${d.clienteId ? '<button type="button" class="b v" data-a="outrocliente">É outra pessoa</button>' : ''}</div>`;
}
function usarCliente(c) { // põe ou tira os contatos do cadastro, sem apagar o que foi digitado à mão
  const d = ui.folha.d, veio = d.veio || {};
  for (const k of ['fone', 'insta']) { const era = k === 'insta' && veio[k] ? `@${veio[k]}` : veio[k]; if (!d[k] || d[k] === era) d[k] = c?.[k] ? (k === 'insta' ? `@${c[k]}` : c[k]) : ''; $(`#f-${k}`).value = d[k]; }
  d.clienteId = c?.id || ''; d.veio = c ? { fone: c.fone, insta: c.insta } : null;
}
function calcular() {
  const f = ui.folha, c = $('#calc');
  if (c && f?.tipo === 'memoria') { c.innerHTML = previaLimpar(f.d); return; }
  if (!f || !c) return;
  if (f.tipo === 'pedido') {
    pintarCliente(f.d);
    const itens = itensDe(f.d).filter((i) => i.qtd > 0), ex = extrasDe(f.d), extras = ex.linhas, est = M.estoque(ex.db), emb = extras.reduce((s, x) => s + x.qtd * (est[x.insumo]?.custo || 0), 0), tot = itens.reduce((s, i) => s + i.qtd * i.preco, 0), mais = (i) => M.juntos(db, f.d.produzir, i.produto, f.id), noDia = (i) => mais(i) + itens.filter((x) => x.produto === i.produto).reduce((s, x) => s + x.qtd, 0), custo = itens.reduce((s, i) => s + i.qtd * M.custoProduto(db, prod(i.produto), noDia(i)).total, 0) + emb;
    const falta = M.semReceita(db, itens).length || itens.some((i) => M.custoProduto(db, prod(i.produto)).semPreco.length) || extras.some((x) => est[x.insumo].custo === null);
    const junta = itens.find((i) => mais(i) && M.etapasDe(prod(i.produto)).some((e) => e.lote));
    c.innerHTML = itens.length ? `<ul class="lista conta"><li><span>Total do pedido</span><b class="t">${R(tot)}</b></li>${emb ? `<li><span>Embalagem do pedido</span><b>${R(emb)}</b></li>` : ''}${falta ? '' : `<li><span>${emb ? 'Custo previsto, com ela' : 'Custo previsto'}</span><b>${R(custo)}</b></li><li><span>${tot < custo ? 'Prejuízo previsto' : 'Lucro previsto'}</span><b class="${tot < custo ? 'neg' : 'pos'}">${R(Math.abs(tot - custo))}</b></li>`}</ul>${falta ? '<p class="mute">O custo e o lucro aparecem quando todos os produtos tiverem receita e os ingredientes tiverem preço.</p>' : ''}${junta && !falta ? `<p class="mute">Nesse dia já há mais ${N(mais(junta))} ${h(unv(prod(junta.produto), mais(junta)))}. O custo já conta as levas divididas.</p>` : ''}${avisoEstoque({ id: f.id || 'novo', status: 'aberto', produzir: f.d.produzir, itens, extras }, ex.db)}` : '';
  } else if (f.tipo === 'fornada') {
    const itens = itensDe(f.d).filter((i) => i.produto && i.qtd > 0); if (!itens.length) { c.innerHTML = ''; return; }
    const plano = f.d.feito === 'plano', aviso = plano || f.d.tirar ? avisoEstoque({ id: f.id || 'novo', status: 'aberto', plano: true, produzir: plano ? f.d.dia : hoje(), itens, extras: [] }) : '';
    c.innerHTML = `<ul class="lista conta"><li><span>Tempo de trabalho</span><b>${horas(M.minutosDe(db, itens))}</b></li>${itens.map((i) => { const x = M.custoProduto(db, prod(i.produto), i.qtd); return x.semPreco.length || !prod(i.produto).receita.length ? '' : `<li><span>Custo de cada ${h(prod(i.produto).nome.toLowerCase())}</span><b>${R(x.total)}</b></li>`; }).join('')}</ul>${avisoReceita(itens)}${aviso}`;
  } else if (f.tipo === 'venda') {
    const t = itensDe(f.d).reduce((s, i) => s + i.qtd * i.preco, 0); c.innerHTML = `<ul class="lista conta"><li><span>Total da venda</span><b class="t">${R(t)}</b></li></ul>`;
  } else if (f.tipo === 'forno') {
    const v = M.custoHora({ forno: Object.fromEntries(CAMPOS_FORNO.map((k) => [k, M.numero(f.d[k]) || 0])) });
    c.innerHTML = `<ul class="lista conta">${Object.entries(v).filter((x) => x[1]).map(([k, x]) => `<li><span>${M.EQUIP[k]}</span><b>${R(x)} por hora</b></li>`).join('')}</ul>`;
  } else if (f.tipo === 'produto') {
    const { dados, base } = receitaDe(f.d, f.id), p = { preco: M.numero(f.d.preco) || 0, rende: M.numero(f.d.rende) || 1, ...dados };
    const cp = M.custoProduto(base, p);
    c.innerHTML = p.receita.length ? `<h3>Quanto custa cada um</h3>${cp.etapas.length > 1 && cp.ingredientes ? `<ul class="lista conta">${cp.etapas.map((e, n) => `<li><span>${h(e.nome || `Etapa ${n + 1}`)}</span><b>${R(e.valor)}</b></li>`).join('')}</ul><p class="mute">Material de cada etapa. A conta completa vem abaixo.</p>` : ''}${contaPreco(cp, p.preco, f.d.un, base)}${comparaLote(p, base)}` : '';
  } else if (f.tipo === 'compra') {
    const i = acha('insumos', f.d.insumo), q = M.numero(f.d.qtd), t = M.numero(f.d.total), u = M.numero(f.d.preco) ?? (q && t != null ? t / q : null);
    $('#un').textContent = i ? `(${M.UNIDADES[i.un]})` : '';
    const at = i && M.estoque(db)[i.id].custo;
    c.innerHTML = i && q > 0 && u != null ? `<p class="nota">${Q(q, i.un)} a ${R(u)} cada, total de ${R(u * q)}.${at ? ` O preço médio até aqui era ${R(at)}.` : ''}</p>` : '';
  } else if (f.tipo === 'imprimir') {
    if (!f.d.ref || (f.d.tipo === 'livre' && !f.d.fim)) { c.innerHTML = ''; return; }
    const [de, ate] = intervalo(f.d.tipo, f.d.ref, f.d.fim), l = M.necessidade(db, de, ate).filter((x) => x.usar > 0);
    c.innerHTML = `<h3>Vai gastar ${de === ate ? `em ${curta(de)}` : `de ${curta(de)} a ${curta(ate)}`}</h3>${l.length ? `<ul class="lista conta">${l.map((x) => `<li><span>${h(x.insumo.nome)}<small>${x.comprar ? `Comprar ${Q(x.comprar, x.insumo.un)}` : 'Já tem'}</small></span><b>${Q(x.usar, x.insumo.un)}</b></li>`).join('')}</ul>` : '<p class="mute">Nenhuma produção em aberto nesse período.</p>'}`;
  } else if (f.tipo === 'tarefa') {
    if (f.d.tipo !== 'mercado' || !f.d.cobrir) { c.innerHTML = ''; return; }
    const l = listaMercado(f.d);
    c.innerHTML = l.length ? `<h3>Lista para levar</h3><ul class="lista">${l.map((x) => `<li><div><b>${h(x.insumo.nome)}: ${Q(x.comprar, x.insumo.un)}</b><small>Falta a partir de ${quando(x.faltaEm)}${x.faltaEm < f.d.data ? ', antes desta ida ao mercado' : ''}</small></div></li>`).join('')}</ul>` : '<p class="nota ok">Nada falta para os pedidos até essa data.</p>';
  }
}

// ---------- Papel e arquivos ----------
const noClaude = !!globalThis.claude?.use;
const baixar = noClaude ? claude.use('downloads') : null;
const fmt = { R, Q, N, nomes, horas };
const roteiro = (nome) => new Promise((ok, no) => { const e = document.createElement('script'); e.src = nome; e.onload = ok; e.onerror = () => { e.remove(); no(new Error(nome)); }; document.head.append(e); });
// O nome do negócio com a mesma letra do topo do app, como imagem, porque o PDF não tem essa fonte.
async function nomeDesenhado() {
  const nome = db.marca.nome || 'Caderno da confeitaria', f = '400 120px Pacifico, Fredoka, cursive';
  try {
    await document.fonts.load(f, nome);
    const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = f;
    const m = x.measureText(nome), e = Math.ceil(m.actualBoundingBoxLeft) + 6, a = Math.ceil(m.actualBoundingBoxAscent) + 6;
    c.width = e + Math.ceil(m.actualBoundingBoxRight) + 6; c.height = a + Math.ceil(m.actualBoundingBoxDescent) + 6;
    x.font = f; x.fillStyle = (CORES[db.marca.cor] || CORES.rosa)[2]; x.fillText(nome, e, a);
    return { png: c.toDataURL('image/png'), w: c.width, h: c.height };
  } catch { return null; }
}
async function fazerPdf(d) {
  if (!globalThis.jspdf) await roteiro('vendor/jspdf.umd.min.js');
  if (!globalThis.jspdf_autotable && !jspdf.jsPDF.API.autoTable) await roteiro('vendor/jspdf.plugin.autotable.min.js');
  const [de, ate] = intervalo(d.tipo, d.ref, d.fim), aT = globalThis.jspdf_autotable?.autoTable;
  return { doc: montarPdf({ jsPDF: jspdf.jsPDF, autoTable: (x, o) => (aT ? aT(x, o) : x.autoTable(o)) }, db, { tipo: d.tipo, de, ate, partes: d, nomeImg: await nomeDesenhado() }, fmt), nome: `agenda-${de}${de === ate ? '' : `-a-${ate}`}.pdf` };
}
// true: entregue; false: a pessoa desistiu.
async function guardarArquivo(nome, dados, tipo) {
  if (noClaude) {
    const dl = await baixar;
    if (!dl) throw new Error('indisponível');
    await dl.save({ filename: nome, data: dados }); return true;
  }
  const arq = new File([dados], nome, { type: tipo });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [arq] })) {
    try { await navigator.share({ files: [arq] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(arq); a.download = nome; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  return true;
}
const falhou = (e) => (['declined', 'denied', 'user_declined'].includes(e?.code) ? 'O arquivo não foi salvo.' : 'Não consegui gerar o arquivo agora. Tente de novo.');
// Reduz a imagem para caber no aparelho: logotipo em PNG (fundo transparente), foto em JPEG.
async function lerImagem(arq, maior, tipo) {
  const url = URL.createObjectURL(arq), img = new Image();
  try { img.src = url; await img.decode(); } finally { URL.revokeObjectURL(url); }
  const w = img.naturalWidth || 480, a = img.naturalHeight || 480, k = Math.min(1, maior / Math.max(w, a)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(a * k));
  const x = c.getContext('2d');
  if (tipo === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
  x.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL(tipo, 0.75);
}
document.addEventListener('change', async (e) => {
  const arq = e.target.files?.[0];
  if (!arq) return;
  const f = ui.folha;
  if (e.target.id === 'arqlogo' || e.target.id === 'arqfoto') { const logo = e.target.id === 'arqlogo'; try { const l = await lerImagem(arq, logo ? 480 : 640, logo ? 'image/png' : 'image/jpeg'); if (ui.folha === f) { f.d[logo ? 'logo' : 'foto'] = l; folha(); } } catch { $('#erro').textContent = 'Não consegui abrir essa imagem. Tente um arquivo PNG ou JPG.'; } }
  if (e.target.id === 'arqcopia') { try { const novo = M.lerCopia(await arq.text()); fechar(); mudar('Cópia aberta. Ela tomou o lugar do que estava aqui.', () => { db = inteiro(novo); }); } catch (x) { $('#erro').textContent = x.message; } }
});

// ---------- Avisos ----------
const CHAVE_AV = 'confeitaria-avisos';
let avs = { ...A.PADRAO, popup: false, desde: 0, vistos: [], enviado: '', marca: '' };
try { avs = { ...avs, ...JSON.parse(localStorage.getItem(CHAVE_AV)) }; } catch { /* usa o padrão */ }
const guardarAvs = () => { try { localStorage.setItem(CHAVE_AV, JSON.stringify(avs)); } catch { /* sem armazenamento */ } };
const paraAgenda = () => A.eventos(db, avs, hoje(), 30, fmt);
// Resumo do que já foi mandado, sem o que é de hoje, que some da lista conforme as horas passam.
const resumo = () => { let x = 0; for (const c of JSON.stringify(paraAgenda().filter((e) => M.iso(e.inicio) > hoje() && !/^(amanha|estoque)/.test(e.id)))) x = (x * 31 + c.charCodeAt(0)) | 0; return `${hoje()}:${x}`; };
function noGoogle(id, dia) {
  const c = dia && A.compromissos(db, avs, dia, fmt).find((x) => x.id === id);
  return c ? `<p><a class="gcal" href="${h(A.linkGoogle(c))}" target="_blank" rel="noopener">Pôr no Google Agenda</a></p>` : '';
}
// O que foi mandado por último ao Google: { código: [marca, início] }. Serve para saber se há mudança a enviar.
const assina = (c) => G.marca(`${c.titulo}|${+c.inicio}|${c.dura}|${c.antes}`);
const paraGoogle = () => A.eventos(db, avs, hoje(), 60, fmt);
function googleAtrasado() {
  if (!avs.google || !CHAVE_GOOGLE || noClaude || db.exemplo) return false;
  const la = avs.mandado || {}, l = paraGoogle().filter((c) => !/^(amanha|estoque)-/.test(c.id)), tem = new Set(l.map((c) => c.id));
  // Pedido marcado para longe entra sozinho quando chegar perto: só cobra o que é dos próximos 30 dias.
  return l.some((c) => la[c.id]?.[0] !== assina(c) && c.inicio - Date.now() < 30 * 864e5) || Object.entries(la).some(([k, v]) => v[1] > Date.now() && !/^(amanha|estoque)-/.test(k) && !tem.has(k));
}
const avisoGoogle = () => (googleAtrasado() && !G.temPasse() ? '<div class="nota"><b>Há mudanças para mandar ao Google Agenda.</b><br><button type="button" class="b" data-a="google">Atualizar</button></div>' : '');
let indo = false, espera;
async function mandarGoogle(fala) {
  if (indo) return;
  indo = true;
  try {
    const l = paraGoogle();
    db.google = await G.sincronizar(db.google || {}, db.marca.nome, l, (ids) => { db.google = { ...ids }; salvar(); });
    avs.google = true; avs.googleEm = C.carimbo(new Date()); avs.mandado = Object.fromEntries(l.map((c) => [c.id, [assina(c), +c.inicio]])); guardarAvs();
    if (fala) avisar('Google Agenda atualizado.');
  } catch (e) { if (fala) avisar(e.status === 403 || e.status === 429 ? 'O Google recusou agora. Espere uns minutos e tente de novo.' : e.status === 401 ? 'A permissão do Google venceu. Toque em Atualizar de novo.' : 'Não consegui falar com o Google. Confira a internet e tente de novo.'); }
  indo = false;
  if (ui.folha?.tipo === 'avisos') folha(); else if (!ui.folha) pintar();
}
// Enquanto a permissão vale (cerca de uma hora), cada mudança vai sozinha.
function googleSozinho() { clearTimeout(espera); if (avs.google && G.temPasse() && googleAtrasado()) espera = setTimeout(() => mandarGoogle(false), 3000); }

async function mostrarPopups() {
  if (!avs.popup || db.exemplo || noClaude) return;
  const agora = new Date(), l = A.popups(db, avs, new Date(Math.max(avs.desde, agora - 432e5)), agora, fmt).filter((x) => !avs.vistos.includes(x.id));
  if (!l.length) return;
  avs.vistos = [...avs.vistos, ...l.map((x) => x.id)].slice(-300); guardarAvs();
  const reg = await navigator.serviceWorker?.getRegistration().catch(() => null);
  for (const x of l) {
    const o = { body: x.texto, icon: 'icones/app-192.png', tag: x.id, lang: 'pt-BR' };
    try { if (Notification.permission !== 'granted') throw 0; if (reg?.active) await reg.showNotification(x.titulo, o); else new Notification(x.titulo, o); } catch { avisar(x.titulo); }
  }
}

// ---------- Memória ----------
const kb = (n) => (n < 1024 ? 'menos de 1 KB' : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${N(Math.round(n / 104857.6) / 10)} MB`);
// Mede quanto ainda cabe neste aparelho, gravando um texto de teste e apagando em seguida.
function espacoLivre() {
  const k = 'confeitaria-teste'; let de = 0, ate = 6e6;
  try { while (ate - de > 6e4) { const m = Math.round((de + ate) / 2); try { localStorage.setItem(k, '–'.repeat(m)); de = m; } catch { ate = m; } } } finally { try { localStorage.removeItem(k); } catch { /* sem armazenamento */ } }
  return de;
}
const periodoLimpar = (d) => (d.quanto === 'livre' ? [d.de, d.ate] : ['0000-01-01', M.somaDias(`${outroMes(hoje().slice(0, 7), -d.quanto)}-01`, -1)]);
const oQueSai = (l) => [[l.pedidos.length, 'pedido', 'pedidos'], [l.movs.length, 'entrada ou saída do estoque', 'entradas e saídas do estoque'], [l.prontos.length, 'registro de prontos', 'registros de prontos'], [l.tarefas.length, 'tarefa feita', 'tarefas feitas'], [l.custos.length, 'gasto avulso', 'gastos avulsos']].filter((x) => x[0]).map(([n, a, b]) => `${n} ${n === 1 ? a : b}`).join(', ');
function previaLimpar(d) {
  const [de, ate] = periodoLimpar(d); if (!de || !ate) return '<p class="mute">Escolha as duas datas.</p>';
  if (de > ate) return '<p class="erro">A primeira data precisa vir antes da segunda.</p>';
  if (ate >= hoje()) return '<p class="erro">Escolha até ontem, no máximo.</p>';
  const l = M.aLimpar(db, de, ate, d), s = oQueSai(l);
  return `<p><b>${s ? `Vão sair ${s}.` : 'Não há nada para apagar neste período.'}</b> ${s ? `Libera cerca de ${kb(l.letras)}.` : ''}${l.devendo ? ` ${l.devendo === 1 ? '1 pedido fica, porque ainda tem' : `${l.devendo} pedidos ficam, porque ainda têm`} valor a receber.` : ''}</p>`;
}

// ---------- Cópia automática ----------
// Preferência deste aparelho, fora do `db`: horários, última cópia interna e última fora do aparelho.
const CHAVE_COP = 'confeitaria-copia';
let cop = { horas: C.HORARIOS[2], ligou: false, dentro: '', fora: '' }, pasta = null, copiando = false;
try { cop = { ...cop, ...JSON.parse(localStorage.getItem(CHAVE_COP)) }; } catch { /* usa o padrão */ }
const guardarCop = () => { try { localStorage.setItem(CHAVE_COP, JSON.stringify(cop)); } catch { /* sem armazenamento */ } };
const resumoCopia = () => (cop.fora ? `Última cópia fora do app: ${quando(cop.fora.slice(0, 10))}, às ${cop.fora.slice(11)}.` : 'Ainda não há cópia fora do app. Se o aparelho se perder, os dados vão junto.');
const faltaFora = () => !db.exemplo && !noClaude && cop.ligou && C.vencida(cop.horas, cop.fora);
const avisoCopia = () => (faltaFora() ? `<div class="nota"><b>Hora da cópia de segurança.</b> ${pasta ? `O navegador pede sua autorização para gravar na pasta ${h(pasta.name)}.` : 'Escolha onde salvar.'}<br><button type="button" class="b" data-a="copia">${pasta ? 'Autorizar e salvar' : 'Salvar agora'}</button></div>` : '');

const semCopia = () => !db.exemplo && !!cop.mudou && (!cop.fora || cop.mudou > cop.fora);
async function copiaNaHora() {
  if (copiando || db.exemplo) return;
  copiando = true;
  try {
    const agora = C.carimbo(new Date());
    if (C.vencida(cop.horas, cop.dentro)) { await C.guardar(agora, M.copiaTexto(db)); cop.dentro = agora; guardarCop(); }
    if (pasta && faltaFora() && await C.autorizada(pasta, false)) {
      const q = C.carimbo(new Date());
      await C.gravarNaPasta(pasta, q, M.copiaTexto(db)); cop.fora = q; guardarCop(); pintar(); avisar(`Cópia automática salva na pasta ${pasta.name}.`);
    }
  } catch { /* fica vencida: o aviso na Agenda oferece salvar */ }
  copiando = false;
  if (['inicio', 'agenda'].includes(ui.aba) && !ui.folha && faltaFora() && !$('#tela .nota [data-a=copia]')) pintar();
}

function abrir(tipo, d = {}, id = null) { ui.folha = { tipo, d, id }; folha(true); }
function fechar() { ui.folha = null; folha(); }
let foco;
function folha(novo) {
  const f = ui.folha, el = $('#folha'), sec = el.firstElementChild;
  if (novo && el.hidden) foco = document.activeElement;
  el.hidden = !f; document.body.style.overflow = f ? 'hidden' : '';
  if (!f) { sec.innerHTML = ''; if (foco?.isConnected) foco.focus(); return; }
  const y = sec.scrollTop;
  sec.innerHTML = FORM[f.tipo](f); calcular();
  sec.scrollTop = novo ? 0 : y;
  if (novo) sec.focus();
}

// ---------- Gravar cada formulário ----------
function atualizarCliente(c, x) { Object.assign(c, x); for (const p of db.pedidos) if (p.clienteId === c.id) { p.cliente = c.nome; p.fone = c.fone; } }
const GRAVAR = {
  cliente(d, id) {
    const nome = d.nome.trim(), insta = M.insta(d.insta), fone = d.fone.trim();
    if (!nome) return 'Diga o nome do cliente.';
    if (insta === null) return 'Confira o Instagram: só letras, números, ponto e _.';
    if (id) atualizarCliente(acha('clientes', id), { nome, fone, insta }); else db.clientes.push({ id: M.novoId(), nome, fone, insta });
  },
  pedido(d, id) {
    if (!d.cliente.trim()) return 'Diga o nome de quem fez o pedido.';
    const insta = M.insta(d.insta); if (insta === null) return 'Confira o Instagram: só letras, números, ponto e _.';
    const itens = itensDe(d).filter((i) => i.produto && i.qtd > 0);
    if (!itens.length) return 'Escolha ao menos um produto e a quantidade.';
    if (!d.dia || !d.hora || !d.produzir) return 'Preencha o dia e o horário da entrega e o dia de produzir.';
    if (d.produzir > d.dia) return 'O dia de produzir está depois da entrega.';
    if (!id && M.numero(d.sinal) > 0 && !d.sinalforma) return 'Escolha a forma de pagamento do sinal.';
    const ex = extrasDe(d); if (ex.erro) return ex.erro;
    db.insumos = ex.db.insumos;
    const cad = { nome: d.cliente.trim(), fone: d.fone.trim(), insta };
    let c = acha('clientes', d.clienteId);
    if (c) atualizarCliente(c, cad); else db.clientes.push(c = { id: M.novoId(), ...cad });
    const x = { clienteId: c.id, cliente: cad.nome, fone: cad.fone, entrega: `${d.dia}T${d.hora}`, produzir: d.produzir, horaProduzir: d.horaProduzir, itens, extras: ex.linhas, obs: d.obs.trim() };
    if (id) { delete acha('pedidos', id).semCadastro; Object.assign(acha('pedidos', id), x); }
    else { const s = M.numero(d.sinal); db.pedidos.push({ id: M.novoId(), feitoEm: hoje(), ...x, status: 'aberto', pagamentos: s > 0 ? [{ data: hoje(), valor: s, forma: d.sinalforma }] : [] }); }
  },
  fornada(d, id) {
    const itens = itensDe(d).filter((i) => i.produto && i.qtd > 0).map(({ produto, qtd }) => ({ produto, qtd })), vale = M.numero(d.vale) || 0;
    if (!itens.length) return 'Escolha ao menos um produto e a quantidade.';
    if (!d.dia) return 'Diga o dia.';
    if (d.vale.trim() && !(vale > 0 && Number.isInteger(vale))) return 'A validade é um número inteiro de dias.';
    if (d.feito === 'plano') {
      const x = { plano: true, status: 'aberto', cliente: '', produzir: d.dia, horaProduzir: d.hora, entrega: `${d.dia}T23:59`, itens, vale, obs: '' };
      if (id) Object.assign(acha('planos', id), x); else db.planos.push({ id: M.novoId(), ...x });
      return;
    }
    if (d.dia > hoje()) return 'Esse dia ainda não chegou. Para uma data futura, escolha “Vou produzir”.';
    const corte = M.cortePronto(db, itens); if (corte && d.dia <= corte) return `O histórico até ${diaTodo(corte)} foi apagado. Use uma data depois desse dia.`;
    M.fazerPronto(db, { itens, dia: d.dia, vale, tirar: d.tirar, plano: id });
  },
  venda(d) {
    const itens = itensDe(d).filter((i) => i.qtd > 0), nome = d.cliente.trim();
    if (!itens.length) return 'Diga quantos vendeu.';
    const pouco = itens.find((i) => !M.temPronto(db, [i])); if (pouco) return `Só há ${N(M.estoqueProntos(db)[pouco.produto]?.qtd || 0)} de ${prod(pouco.produto).nome}. Se fez mais, registre a produção primeiro.`;
    if (itens.some((i) => !(i.preco > 0))) return 'Confira o preço.';
    if (!d.forma) return 'Diga como pagou.';
    if (d.forma === 'depois' && !nome) return 'Para pagar depois, ponha o nome do cliente.';
    if (!d.dia || d.dia > hoje()) return 'Confira o dia da venda.';
    const corte = M.cortePronto(db, itens.map((i) => ({ produto: i.produto, qtd: 0 }))); if (corte && d.dia <= corte) return `O histórico até ${diaTodo(corte)} foi apagado. Use uma data depois desse dia.`;
    let c = nome ? M.clientesDe(db, nome)[0] : null; if (nome && !c) db.clientes.push(c = { id: M.novoId(), nome, fone: '', insta: '' });
    M.venderPronto(db, { itens, dia: d.dia, hora: new Date().toTimeString().slice(0, 5), cliente: c, forma: d.forma === 'depois' ? '' : d.forma });
  },
  pronto(d, id) {
    const q = M.numero(d.qtd); if (q == null || q < 0 || (d.tipo === 'perda' && !q)) return 'Diga a quantidade.';
    if (!M.acertarPronto(db, id, d.tipo, q, hoje())) return 'Não há tantos prontos assim.';
  },
  tarefa(d, id) {
    if (!d.titulo.trim() || !d.data) return 'Diga o que fazer e em que dia.';
    const x = { ...d, titulo: d.titulo.trim(), cobrir: d.tipo === 'mercado' ? d.cobrir : '' };
    if (id) Object.assign(acha('tarefas', id), x); else db.tarefas.push({ ...x, id: M.novoId(), feita: false });
  },
  compra(d) {
    const q = M.numero(d.qtd), t = M.numero(d.total), u = M.numero(d.preco) ?? (q && t != null ? t / q : null);
    if (!d.insumo || !(q > 0) || !d.data) return 'Diga o que comprou, a quantidade e a data.';
    if (!(u >= 0)) return 'Diga o preço de cada um ou o total pago.';
    const corte = M.saldoAte(db, d.insumo); if (corte && d.data < corte) return `O histórico deste item até ${dt(corte, { day: '2-digit', month: '2-digit', year: 'numeric' })} foi apagado. Use uma data a partir desse dia.`;
    db.movs.push({ id: M.novoId(), data: d.data, insumo: d.insumo, qtd: q, preco: u, tipo: 'compra' });
  },
  insumo(d, id) {
    const nome = d.nome.trim(), min = M.numero(d.min) || 0;
    if (!nome) return 'Dê um nome ao item.';
    if (db.insumos.some((i) => i.id !== id && !i.arquivado && M.chave(i.nome) === M.chave(nome))) return 'Já existe um item com esse nome.';
    if (id) { const p = M.numero(d.preco); if (d.preco?.trim() && !(p >= 0)) return 'Confira o preço.'; Object.assign(acha('insumos', id), { nome, min, tipo: d.tipo, preco: p || null }); return; }
    const q = M.numero(d.qtd), p = M.numero(d.preco), n = M.novoId();
    if (q > 0 && p == null) return 'Diga o preço do que já tem, para o custo sair certo.';
    db.insumos.push({ id: n, nome, un: d.un, min, tipo: d.tipo, preco: p || null });
    if (q > 0) db.movs.push({ id: M.novoId(), data: hoje(), insumo: n, qtd: q, preco: p, tipo: 'compra' });
  },
  acerto(d, id) {
    const q = M.numero(d.qtd), e = M.estoque(db)[id];
    if (q == null || q < 0 || (d.tipo === 'perda' && q === 0)) return 'Diga a quantidade.';
    db.movs.push({ id: M.novoId(), data: hoje(), insumo: id, qtd: d.tipo === 'perda' ? -q : q - e.qtd, tipo: d.tipo, custo: e.custo || 0 });
  },
  produto(d, id) {
    const rec = receitaDe(d, id), x = { nome: d.nome.trim(), un: d.un.replace(/[^\p{L}\p{N} _:.-]/gu, ' ').trim().toLowerCase() || 'unidade', preco: M.numero(d.preco), rende: M.numero(d.rende), ...rec.dados, foto: d.foto || '' };
    if (!x.nome) return 'Dê um nome ao produto.';
    if (d.preco.trim() && !(x.preco > 0)) return 'Confira o preço de venda.';
    x.preco ||= 0;
    if (!(x.rende > 0)) return 'Diga quanto a receita rende (1 bolo, 4 litros…).';
    const meia = d.etapas.flatMap((e) => e.receita).find((l) => l.nome.trim() ? !(M.numero(l.qtd) > 0) : l.qtd.trim());
    if (meia) return meia.nome.trim() ? `Diga quanto vai de ${meia.nome.trim()}.` : 'Há uma quantidade sem o nome do ingrediente.';
    if (rec.erro) return rec.erro;
    if (x.etapas.length > 1 && x.etapas.some((e) => !e.nome)) return 'Dê um nome a cada etapa, como massa ou recheio.';
    if (d.etapas.some((e) => e.equip && !(M.numero(e.forno) > 0))) return 'Diga quantos minutos o forno ou o fogão fica ligado.';
    if (d.etapas.some((e) => e.modo === 'lote' && !(M.numero(e.lote) > 0))) return 'Diga até quantos você faz por leva nas etapas em lote.';
    db.insumos = rec.base.insumos;
    if (id) Object.assign(acha('produtos', id), x); else db.produtos.push({ id: M.novoId(), ...x });
  },
  custo(d, id) {
    const valor = M.numero(d.valor), nome = d.nome.trim(), mes = hoje().slice(0, 7), c = id && acha('custos', id);
    if (!nome || !(valor > 0) || (d.tipo === 'avulso' && !d.data)) return 'Preencha o nome, o valor e a data.';
    if (c && c.tipo === 'mensal' && d.tipo === 'mensal' && c.desde < mes && c.valor !== valor && !c.ate) { c.ate = outroMes(mes, -1); db.custos.push({ id: M.novoId(), nome, tipo: 'mensal', valor, desde: mes, ...(c.forno && { forno: true }) }); return; }
    const x = { nome, valor, tipo: d.tipo, data: d.data, desde: c?.desde || mes };
    if (c) Object.assign(c, x); else db.custos.push({ id: M.novoId(), ...x });
  },
  marca(d) { db.marca = { nome: d.nome.trim(), pessoa: (d.pessoa || '').trim(), contato: d.contato.trim(), cor: d.cor, logo: d.logo, moldura: d.moldura }; },
  precos(d) {
    if (d.itens.some((x) => x.preco.trim() && !(M.numero(x.preco) > 0))) return 'Confira os preços.';
    for (const x of d.itens) if (x.preco.trim()) acha('insumos', x.id).preco = M.numero(x.preco);
  },
  forno(d) {
    const v = Object.fromEntries(CAMPOS_FORNO.map((k) => [k, d[k] === '' ? null : M.numero(d[k])]));
    if (CAMPOS_FORNO.some((k) => d[k] !== '' && !(v[k] >= 0))) return 'Confira os números.';
    db.forno = v;
    for (const c of d.contas) acha('custos', c.id).forno = c.forno;
  },
  config(d) {
    const v = M.numero(d.valorHora), q = M.numero(d.horasMes), m = M.numero(d.margem);
    if (!(v >= 0) || !(q > 0) || !(m >= 0 && m < 95)) return 'Confira os números. A margem vai de 0 a 94%.';
    db.config = { valorHora: v, horasMes: q, margem: m };
  },
};
const CAMPOS_FORNO = ['botijao', 'quilos', 'gasForno', 'gasFogao', 'potencia', 'tarifa'];
const FEITO = { fornada: 'Produção salva.', venda: 'Venda registrada.', pronto: 'Acerto salvo.', cliente: 'Cliente salvo.', precos: 'Preços salvos.', forno: 'Forno e fogão atualizados.', pedido: 'Pedido salvo.', tarefa: 'Tarefa salva.', compra: 'Compra somada ao estoque.', insumo: 'Salvo no estoque.', acerto: 'Estoque acertado.', produto: 'Produto salvo.', custo: 'Gasto salvo.', config: 'Valores atualizados.', marca: 'Seu negócio foi atualizado.' };

function apagar({ tipo, id }) {
  if (tipo === 'insumo') {
    const u = db.produtos.filter((p) => !p.arquivado && p.receita.some((x) => x.insumo === id)).map((p) => p.nome);
    if (u.length) return `Está na receita de ${u.join(', ')}. Tire de lá primeiro.`;
    if (db.pedidos.some((p) => p.status === 'aberto' && p.extras?.some((x) => x.insumo === id))) return 'Há pedido em aberto com esta embalagem.';
    acha('insumos', id).arquivado = true;
  } else if (tipo === 'produto') {
    if (db.pedidos.some((p) => p.status === 'aberto' && p.itens.some((i) => i.produto === id))) return 'Há pedido em aberto com este produto.';
    if (db.planos.some((p) => p.itens.some((i) => i.produto === id))) return 'Há produção programada com este produto.';
    if (M.estoqueProntos(db)[id]?.qtd > 0) return 'Ainda há deste produto pronto para vender. Acerte em Estoque, Prontos.';
    acha('produtos', id).arquivado = true;
  } else if (tipo === 'custo' && acha('custos', id).tipo === 'mensal' && acha('custos', id).desde < hoje().slice(0, 7)) acha('custos', id).ate = outroMes(hoje().slice(0, 7), -1);
  else if (tipo === 'fornada') db.planos = db.planos.filter((x) => x.id !== id);
  else { const l = `${tipo}s`; db[l] = db[l].filter((x) => x.id !== id); }
}

// ---------- Toques ----------
const novoItem = () => { const p = vivos('produtos')[0]; return { produto: p?.id || '', qtd: '1', preco: campoN(p?.preco || null) }; };
const ultimaLeva = () => vivos('produtos').flatMap((p) => M.etapasDe(p)).map((e) => e.lote).filter(Boolean).at(-1);
// O tamanho da leva já usado em outro produto vem preenchido nas etapas que costumam ser feitas em lote.
const novaEtapa = (nome = '') => ({ nome, minutos: '', preparo: '', equip: '', forno: '', ...(/^(massa|recheio|cobertura)$/i.test(nome) && ultimaLeva() ? { modo: 'lote', lote: campoN(ultimaLeva()) } : { modo: 'um', lote: '' }), receita: /montagem/i.test(nome) ? [] : [novaLinha(ehEntrega(nome))] });
const novaLinha = (emb) => ({ nome: '', qtd: '', med: emb ? 'un' : 'g' });
// Atalhos para uma parte de uma aba.
const LUGAR = { pedidos: { aba: 'agenda', modo: 'busca' }, clientes: { aba: 'clientes' }, comprar: { aba: 'estoque', lado: 'comprar' }, tenho: { aba: 'estoque', lado: 'tenho' }, prontos: { aba: 'estoque', lado: 'prontos' } };
const ACAO = {
  ui: (b) => { const k = b.dataset.k; ui[k] = b.dataset.v; ui.mais = 1; if (k === 'aba' || k === 'sub') ui.busca = ''; if (k === 'aba' || k === 'sub') scrollTo(0, 0); if (k === 'aba') { ui.sub = 'contas'; ui.lado = M.aProduzir(db).length ? 'comprar' : 'tenho'; } pintar(); },
  parte: (b) => { fechar(); Object.assign(ui, LUGAR[b.dataset.v], { busca: b.dataset.q || '', sit: 'todos', cli: 'todos', mais: 1 }); scrollTo(0, 0); pintar(); },
  novopreco: (b) => mudar(`Novo preço: ${R(+b.dataset.v)}. Os pedidos já anotados continuam com o preço combinado.`, () => { prod(b.dataset.id).preco = +b.dataset.v; }),
  maishist: () => { ui.mais++; pintar(); },
  relatorio: async () => { try { const { doc } = await fazerPdf({ tipo: 'mes', ref: `${ui.ra}-15`, relatorio: { mes: ui.ra, com: ui.rb !== ui.ra && ui.rb, graf: { meses: grafPdf(), precos: janela(Math.min(6, +ui.gq)) } } }); if (await guardarArquivo(`relatorio-${ui.ra}${ui.rb && ui.rb !== ui.ra ? `-e-${ui.rb}` : ''}.pdf`, doc.output('blob'), 'application/pdf')) avisar('Relatório pronto.'); } catch (e) { avisar(falhou(e)); } },
  ir: (b) => { ui.aba = 'agenda'; ui.modo = b.dataset.v; ui.busca = ''; ui.dia = b.dataset.dia || hoje(); ui.mes = ui.dia.slice(0, 7); scrollTo(0, 0); pintar(); },
  andar: (b) => { const n = +b.dataset.v; ui.dia = n ? M.somaDias(ui.dia, n * (ui.modo === 'semana' ? 7 : 1)) : hoje(); ui.mes = ui.dia.slice(0, 7); pintar(); },
  verdia: (b) => { ui.dia = b.dataset.v; ui.mes = ui.dia.slice(0, 7); ui.modo = 'dia'; pintar(); },
  mes: (b) => { ui[b.dataset.k] = outroMes(ui[b.dataset.k], +b.dataset.v); if (b.dataset.k === 'mes') ui.dia = ui.mes === hoje().slice(0, 7) ? hoje() : `${ui.mes}-01`; pintar(); },
  novo: () => ({ inicio: () => abrir('escolher'), agenda: () => abrir('escolher'), clientes: () => ACAO.cliente({ dataset: {} }), estoque: () => (ui.lado === 'prontos' ? ACAO.fornada({ dataset: { v: 'feito' } }) : ACAO.compra({ dataset: {} })), produtos: () => ACAO.produto({ dataset: {} }), financeiro: () => ACAO.custo({ dataset: {} }) })[ui.aba](),
  cliente: (b) => { const c = acha('clientes', b.dataset.id); abrir('cliente', c ? { nome: c.nome, fone: c.fone, insta: c.insta && `@${c.insta}` } : { nome: '', fone: '', insta: '' }, c?.id); },
  vercliente: (b) => abrir('vercliente', {}, b.dataset.id),
  escolhercliente: (b) => { const d = ui.folha.d; d.fone = d.insta = ''; usarCliente(acha('clientes', b.dataset.id)); calcular(); },
  outrocliente: () => { usarCliente(null); calcular(); $('#f-fone').focus(); },
  novopedido: (b) => {
    if (!vivos('produtos').length) { fechar(); ui.aba = 'produtos'; pintar(); avisar('Cadastre primeiro um produto.'); return; }
    const dia = calendario() && ui.dia > hoje() ? ui.dia : M.somaDias(hoje(), 2);
    const c = acha('clientes', b?.dataset.id);
    abrir('pedido', { cliente: c?.nome || '', fone: c?.fone || '', insta: c?.insta ? `@${c.insta}` : '', clienteId: c?.id || '', veio: c && { fone: c.fone, insta: c.insta }, dia, hora: '15:00', produzir: M.somaDias(dia, -1), horaProduzir: '', itens: [novoItem()], extras: [], obs: '', sinal: '', sinalforma: '' });
  },
  novatarefa: (b) => { const t = b.dataset.v, dia = calendario() && ui.dia >= hoje() ? ui.dia : M.somaDias(hoje(), 1); abrir('tarefa', { titulo: t === 'mercado' ? 'Ir ao mercado' : '', tipo: t, data: dia, hora: '', repetir: '', obs: '', cobrir: M.somaDias(dia, 7) }); },
  marcarmercado: () => { const [, ate] = faixa(), f = M.necessidade(db, '0', ate).find((x) => x.comprar), v = f && f.faltaEm > hoje() ? M.somaDias(f.faltaEm, -1) : hoje(); abrir('tarefa', { titulo: 'Ir ao mercado', tipo: 'mercado', data: v, hora: '08:00', repetir: '', obs: '', cobrir: ate }); },
  tarefa: (b) => { const { id, feita, ...d } = acha('tarefas', b.dataset.id); abrir('tarefa', { cobrir: '', ...d }, id); },
  feita: (b) => { const t = acha('tarefas', b.dataset.id); if (t.feita) mudar('Tarefa reaberta.', () => { t.feita = false; }); else mudar('', () => { const n = M.concluirTarefa(db, t.id, hoje()); return n ? `Feito. A próxima ficou para ${quando(n.data)}.` : 'Tarefa feita.'; }); },
  pedido: (b) => abrir('verpedido', {}, b.dataset.id),
  editarpedido: (b) => { const p = acha('pedidos', b.dataset.id); const c = acha('clientes', p.clienteId); abrir('pedido', { cliente: p.cliente, fone: c?.fone || p.fone || '', insta: c?.insta ? `@${c.insta}` : '', clienteId: c?.id || '', veio: c && { fone: c.fone, insta: c.insta }, dia: p.entrega.slice(0, 10), hora: p.entrega.slice(11, 16), produzir: p.produzir, horaProduzir: p.horaProduzir || '', obs: p.obs, itens: p.itens.map((i) => ({ produto: i.produto, qtd: campoN(i.qtd), preco: campoN(i.preco) })), extras: (p.extras || []).map((x) => ({ nome: acha('insumos', x.insumo).nome, qtd: campoN(x.qtd) })) }, p.id); },
  produzir: (b) => { mudar('', () => { M.produzir(db, b.dataset.id, hoje()); return negativo(b.dataset.id, 'Produzido. Os ingredientes saíram do estoque.'); }); },
  entregar: (b) => { mudar('', () => { const aberto = acha('pedidos', b.dataset.id).status === 'aberto'; M.entregar(db, b.dataset.id, hoje()); return aberto ? negativo(b.dataset.id, 'Entregue. Os ingredientes saíram do estoque.') : 'Entregue.'; }); },
  reabrir: (b) => mudar('Voltou para “a produzir”, e os ingredientes voltaram ao estoque.', () => M.reabrir(db, b.dataset.id)),
  pagar: () => {
    const p = acha('pedidos', ui.folha.id), v = M.numero($('#f-valor').value), forma = $('#f-forma').value, data = $('#f-quando').value, e = !(v > 0) ? 'Digite o valor recebido.' : !forma ? 'Escolha a forma de pagamento.' : !data || data > hoje() ? 'Confira o dia do recebimento.' : '';
    if (e) { $('#erro').textContent = e; return; }
    for (const k of ['valor', 'forma', 'quando']) delete ui.folha.d[k];
    mudar('Pagamento registrado.', () => { p.pagamentos.push({ data, valor: v, forma }); });
  },
  tirarpag: (b) => mudar('Pagamento tirado.', () => { acha('pedidos', ui.folha.id).pagamentos.splice(+b.dataset.n, 1); delete ui.folha.d.valor; }),
  maisficha: () => { ui.folha.d.n = (ui.folha.d.n || 10) + 10; folha(); },
  excluircliente: (b) => abrir('excluircliente', { tudo: false }, b.dataset.id),
  excluirja: () => { const { id, d } = ui.folha, nome = acha('clientes', id).nome; fechar(); mudar(`${nome} saiu dos seus clientes.`, () => { M.excluirCliente(db, id, d.tudo); }); },
  compra: (b) => { if (!vivos('insumos').length) { ACAO.insumo({ dataset: {} }); return; } abrir('compra', { insumo: b.dataset.id || vivos('insumos')[0].id, qtd: b.dataset.q ? campoN(+b.dataset.q) : '', preco: '', total: '', data: hoje() }); },
  insumo: (b) => { const i = acha('insumos', b.dataset.id), emb = b.dataset.v === 'emb'; abrir('insumo', i ? { nome: i.nome, tipo: i.tipo || 'ing', min: campoN(i.min), preco: campoN(i.preco) } : { nome: '', tipo: emb ? 'emb' : 'ing', un: emb ? 'un' : 'kg', min: '', qtd: '', preco: '' }, i?.id); },
  fornada: (b) => {
    if (!vivos('produtos').length) { avisar('Cadastre primeiro o produto, na aba Produtos.'); return; }
    const p = acha('planos', b.dataset.id); if (p) { abrir('fornada', { feito: 'plano', dia: p.produzir, hora: p.horaProduzir, vale: campoN(p.vale || null), tirar: true, itens: p.itens.map((i) => ({ produto: i.produto, qtd: campoN(i.qtd), preco: '' })) }, p.id); return; }
    const plano = b.dataset.v === 'plano', ult = db.prontos.findLast((m) => m.tipo === 'feito'), dia = plano ? (ui.aba === 'agenda' && ['dia', 'mes'].includes(ui.modo) && ui.dia >= hoje() ? ui.dia : M.somaDias(hoje(), 1)) : hoje();
    abrir('fornada', { feito: plano ? 'plano' : 'feito', dia, hora: '', vale: ult?.vence ? String(Math.round((M.dataDe(ult.vence) - M.dataDe(ult.data)) / 864e5)) : '', tirar: true, itens: [{ ...novoItem(), ...(acha('produtos', ult?.produto) && !prod(ult.produto).arquivado && { produto: ult.produto }), qtd: '' }] });
  },
  fazerplano: (b) => mudar('', () => { const id = M.fazerPlano(db, b.dataset.id, hoje()); return id && negativo(id, 'Produzido. Já está nos prontos, e os ingredientes saíram do estoque.'); }),
  venda: (b) => {
    const l = prontos(); if (!l.length) { avisar('Ainda não há nada pronto. Registre a produção primeiro.'); if (!ui.folha || ui.folha.tipo === 'escolher') ACAO.fornada({ dataset: { v: 'feito' } }); return; }
    abrir('venda', { forma: '', dia: hoje(), cliente: '', itens: l.filter((x) => !b.dataset.id || x.p.id === b.dataset.id).map((x) => ({ produto: x.p.id, tem: x.qtd, qtd: b.dataset.id ? '1' : '', preco: campoN(x.p.preco || null) })) });
  },
  pronto: (b) => abrir('pronto', { tipo: 'perda', qtd: '' }, b.dataset.id),
  desfornada: (b) => mudar('Produção desfeita, e os ingredientes voltaram ao estoque.', () => { if (!M.desfazerPronto(db, b.dataset.id)) { avisar('Parte dessa produção já saiu. Use a contagem para acertar.'); return false; } }),
  usarpronto: (b) => mudar('Pronto. Saiu dos prontos, sem gastar ingredientes.', () => M.usarPronto(db, b.dataset.id, hoje())),
  cancelarvenda: (b) => { const id = b.dataset.id; fechar(); mudar('Venda cancelada. Os produtos voltaram para os prontos.', () => { M.cancelarVenda(db, id); }); },
  acerto: (b) => abrir('acerto', { tipo: 'perda', qtd: '' }, b.dataset.id),
  produto: (b) => {
    if (ui.aba !== 'produtos') { ui.aba = 'produtos'; scrollTo(0, 0); pintar(); }
    const p = acha('produtos', b.dataset.id);
    abrir('produto', p ? { foto: p.foto || '', nome: p.nome, un: p.un, preco: campoN(p.preco || null), rende: campoN(p.rende), etapas: M.etapasDe(p).map((e) => ({ nome: e.nome, minutos: e.minutos ? campoN(e.minutos) : '', preparo: e.preparo, modo: e.lote ? 'lote' : 'um', lote: e.lote ? campoN(e.lote) : '', equip: e.equip, forno: e.forno ? campoN(e.forno) : '', receita: e.linhas.map((x) => { const i = acha('insumos', x.insumo), m = M.MENORES[i.un], peq = m && x.qtd < 1; return { nome: i.nome, qtd: campoN(peq ? x.qtd * m[1] : x.qtd), med: peq ? m[0] : i.un }; }) })) } : { foto: '', nome: '', un: '', preco: '', rende: '1', etapas: [novaEtapa()] }, p?.id);
  },
  custo: (b) => { const c = acha('custos', b.dataset.id); abrir('custo', c ? { nome: c.nome, valor: campoN(c.valor), tipo: c.tipo, data: c.data || hoje() } : { nome: '', valor: '', tipo: 'mensal', data: hoje() }, c?.id); },
  forno: () => { const m = hoje().slice(0, 7); abrir('forno', { ...Object.fromEntries(CAMPOS_FORNO.map((k) => [k, campoN(db.forno[k])])), contas: db.custos.filter((c) => c.tipo === 'mensal' && !c.ate && c.desde <= m).map((c) => ({ id: c.id, nome: c.nome, forno: !!c.forno })) }); },
  precos: () => { const est = M.estoque(db), uso = new Set(vivos('produtos').flatMap((p) => p.receita.map((x) => x.insumo))); abrir('precos', { itens: vivos('insumos').filter((i) => est[i.id].custo === null).sort((a, b) => uso.has(b.id) - uso.has(a.id) || a.nome.localeCompare(b.nome, 'pt-BR')).map((i) => ({ id: i.id, preco: '' })) }); },
  config: () => abrir('config', Object.fromEntries(Object.entries(db.config).map(([k, v]) => [k, campoN(v)]))),
  somar: (b) => { const f = ui.folha; if (f.tipo === 'pedido' || f.tipo === 'fornada') f.d.itens.push(f.tipo === 'fornada' ? { ...novoItem(), qtd: '' } : novoItem()); else { const e = f.d.etapas[+b.dataset.e]; e.receita.push(novaLinha(ehEntrega(e.nome))); } folha(); if (f.tipo === 'produto') $(`#f-etapas-${b.dataset.e}-receita-${f.d.etapas[+b.dataset.e].receita.length - 1}-nome`).focus(); },
  tirar: (b) => { const f = ui.folha; (f.d.itens ? f.d.itens : f.d.etapas[+b.dataset.e].receita).splice(+b.dataset.v, 1); folha(); },
  etapa: (b) => {
    const l = ui.folha.d.etapas, nome = b.dataset.v, u = l[0];
    // Produto novo começa com uma etapa em branco: a primeira escolha dá nome a ela.
    if (nome && l.length === 1 && !u.nome.trim() && !u.receita.some((x) => x.qtd || x.nome) && !u.minutos && !u.preparo && !u.equip) l[0] = novaEtapa(nome); else l.push(novaEtapa(nome));
    folha(); const c = $(`#f-e${l.length - 1}`); c?.closest('fieldset').scrollIntoView({ block: 'nearest' }); if (!nome) c?.focus();
  },
  somaextra: () => { const l = ui.folha.d.extras; l.push({ nome: '', qtd: '1' }); folha(); $(`#f-extras-${l.length - 1}-nome`).focus(); },
  tiraextra: (b) => { ui.folha.d.extras.splice(+b.dataset.v, 1); folha(); },
  tiraretapa: (b) => { ui.folha.d.etapas.splice(+b.dataset.v, 1); folha(); },
  mover: () => { ui.folha.d.mover = true; folha(); },
  gravar: () => { const f = ui.folha, foto = JSON.stringify(db), e = GRAVAR[f.tipo](f.d, f.id); if (e) { $('#erro').textContent = e; $('#erro').scrollIntoView({ block: 'nearest' }); return; } antes = foto; salvar(); fechar(); pintar(); avisar(FEITO[f.tipo], true); },
  apagar: () => { if (ui.folha.tipo === 'cliente') { abrir('excluircliente', { tudo: false }, ui.folha.id); return; } const f = ui.folha, foto = JSON.stringify(db), e = apagar(f); if (e) { $('#erro').textContent = e; return; } antes = foto; salvar(); fechar(); pintar(); avisar(f.tipo === 'custo' && f.d.tipo === 'mensal' ? 'Conta encerrada.' : 'Excluído.', true); },
  copiar: async () => { const [, ate] = faixa(), t = `Compras até ${curta(ate)}\n${M.necessidade(db, '0', ate).filter((x) => x.comprar > 0).map((x) => `- ${x.insumo.nome}: ${Q(x.comprar, x.insumo.un)}`).join('\n')}`; try { await navigator.clipboard.writeText(t); avisar('Lista copiada. É só colar no WhatsApp.'); } catch { avisar('Não consegui copiar neste navegador.'); } },
  marca: () => abrir('marca', { moldura: 'renda', ...db.marca }),
  cor: (b) => { ui.folha.d.cor = b.dataset.v; folha(); },
  semfoto: () => { ui.folha.d.foto = ''; folha(); },
  semlogo: () => { ui.folha.d.logo = ''; folha(); },
  avisos: () => (CHAVE_GOOGLE && !noClaude && G.preparar().catch(() => {}), abrir('avisos', { mudou: !!avs.marca && avs.marca.slice(0, 10) === hoje() && avs.marca !== resumo() })),
  google: async () => {
    if (db.exemplo) { avisar('Os dados ainda são de exemplo. Esvazie o caderno em Financeiro antes de ligar.'); return; }
    if (!G.temPasse()) {
      if (!G.pronto()) { G.preparar().then(() => avisar('Pronto. Toque de novo para entrar no Google.'), () => avisar('Sem internet para falar com o Google.')); return; }
      try { await G.entrar(CHAVE_GOOGLE); } catch (e) { avisar(e.message === 'popup_failed_to_open' ? 'O navegador bloqueou a janela do Google. Libere e tente de novo.' : e.message === 'sem_escopo' ? 'Falta marcar a permissão da agenda na tela do Google.' : 'A entrada no Google não foi concluída.'); return; }
    }
    avisar('Mandando para o Google Agenda…'); await mandarGoogle(true);
  },
  semgoogle: () => { G.esquecerPasse(); avs.google = false; avs.mandado = {}; guardarAvs(); folha(); avisar('Desligado. As duas agendas continuam no seu Google; apague lá se quiser.'); },
  ics: async () => {
    const l = paraAgenda();
    if (!l.length) { avisar('Nada marcado nos próximos 30 dias.'); return; }
    try {
      if (!await guardarArquivo(`agenda-${hoje()}.ics`, A.ics(l, db.marca.nome || 'Confeitaria'), 'text/calendar')) return;
      avs.enviado = C.carimbo(new Date()); avs.marca = resumo(); guardarAvs(); if (ui.folha?.tipo === 'avisos') { ui.folha.d.mudou = false; folha(); }
      avisar(`${l.length} ${l.length > 1 ? 'compromissos prontos' : 'compromisso pronto'}. Abra o arquivo para pôr na agenda.`);
    } catch (e) { avisar(falhou(e)); }
  },
  popup: async (b) => {
    if (b.dataset.v === '0') avs.popup = false;
    else { if (await Notification.requestPermission() !== 'granted') { folha(); avisar('Sem a permissão, o pop-up não aparece.'); return; } avs.popup = true; avs.desde = Date.now(); }
    guardarAvs(); folha(); avisar(avs.popup ? 'Pop-ups ligados.' : 'Pop-ups desligados.');
  },
  copias: async () => { const l = await C.listar().catch(() => []); abrir('copias', { lista: l }); },
  memoria: async () => {
    const l = await C.listar().catch(() => []), ate = hoje().slice(0, 7), ms = [0, 1, 2].map((n) => outroMes(ate, -n)), usa = ms.map((m) => { const p = db.pedidos.filter((x) => M.dataPedido(x).slice(0, 7) === m), ids = new Set(p.map((x) => x.id)); return p.length ? JSON.stringify(p).length + JSON.stringify(db.movs.filter((x) => ids.has(x.pedido))).length : 0; }).filter(Boolean);
    abrir('memoria', { livre: espacoLivre(), copias: l.length, ritmo: usa.length ? usa.reduce((a, b) => a + b, 0) / usa.length : 0, quanto: '12', de: '', ate: '', pedidos: true, estoque: true, tarefas: true, gastos: false, salvou: false });
  },
  poucas: async () => { try { await C.manter(5); ui.folha.d.copias = Math.min(5, ui.folha.d.copias); folha(); avisar('Ficaram as 5 cópias mais novas.'); } catch { avisar('Não consegui apagar as cópias.'); } },
  limpar: async () => {
    const f = ui.folha, [de, ate] = periodoLimpar(f.d), l = de && ate && de <= ate && ate < hoje() ? M.aLimpar(db, de, ate, f.d) : null;
    if (!l || !oQueSai(l)) { $('#erro').textContent = l ? 'Não há nada para apagar neste período.' : 'Confira as datas.'; return; }
    if (!f.d.salvou) { if (await ACAO.copia() && ui.folha === f) { f.d.salvou = true; folha(); } return; }
    fechar(); mudar(`Histórico apagado: ${oQueSai(l)}.`, () => { M.limpar(db, de, ate, f.d); });
  },
  vezes: (b) => { cop.horas = [...C.HORARIOS[b.dataset.v]]; cop.ligou = cop.horas.length > 0; guardarCop(); folha(); copiaNaHora(); },
  pasta: async () => {
    let p;
    try { p = await C.escolherPasta(); } catch (e) { if (e.name !== 'AbortError') avisar('Não consegui usar essa pasta. Escolha outra.'); return; }
    pasta = p;
    if (!cop.horas.length) cop.horas = [...C.HORARIOS[2]];
    cop.ligou = true; guardarCop(); await ACAO.copia();
  },
  sempasta: async () => { await C.esquecerPasta().catch(() => {}); pasta = null; folha(); avisar('O app não grava mais nessa pasta. As cópias que estão nela continuam lá.'); },
  copia: async () => {
    const q = C.carimbo(new Date()), t = M.copiaTexto(db);
    try {
      if (pasta) {
        if (!await C.autorizada(pasta, true)) { avisar('Sem a autorização, a cópia não foi salva.'); return; }
        await C.gravarNaPasta(pasta, q, t);
      } else if (!await guardarArquivo(C.nomeArquivo(q), t, 'application/json')) return;
      cop.fora = q; guardarCop(); pintar(); if (ui.folha?.tipo === 'copias') folha(); avisar(pasta ? `Cópia salva na pasta ${pasta.name}.` : 'Cópia salva.'); return true;
    } catch (e) { avisar(pasta ? 'Não consegui gravar nessa pasta. Confira se ela ainda existe ou escolha outra.' : falhou(e)); }
  },
  voltar: async (b) => { try { const novo = M.lerCopia(await C.ler(b.dataset.id)); fechar(); mudar('Dados daquele horário de volta.', () => { db = inteiro(novo); }); } catch (e) { $('#erro').textContent = e.message; } },
  imprimir: () => abrir('imprimir', { tipo: calendario() ? ui.modo : ['0', '1'].includes(ui.per) ? 'dia' : ui.per === 'x' ? 'livre' : ui.per === '30' ? 'mes' : 'semana', ref: calendario() ? ui.dia : ui.per === '7' ? hoje() : faixa()[0], fim: faixa()[1], agenda: true, ingredientes: true, receitas: false }),
  ptipo: (b) => { ui.folha.d.tipo = b.dataset.v; folha(); },
  pdf: async () => {
    const d = ui.folha.d, erro = errosPapel(d);
    if (erro) { $('#erro').textContent = erro; return; }
    try { const { doc, nome } = await fazerPdf(d); if (await guardarArquivo(nome, doc.output('blob'), 'application/pdf')) avisar('PDF pronto para imprimir.'); } catch (e) { avisar(falhou(e)); }
  },
  papel: async () => {
    const d = ui.folha.d, erro = errosPapel(d);
    if (erro) { $('#erro').textContent = erro; return; }
    const w = open('', '_blank'); // aberta já no toque, senão o navegador bloqueia
    try { const { doc } = await fazerPdf(d); doc.autoPrint(); const u = URL.createObjectURL(doc.output('blob')); if (w) w.location = u; else avisar('O navegador bloqueou a janela. Use Gerar PDF.'); setTimeout(() => URL.revokeObjectURL(u), 6e5); } catch (e) { w?.close(); avisar(falhou(e)); }
  },
  zerar: () => abrir('zerar'),
  zerarja: () => { fechar(); const m = db.marca, esvaziar = db.exemplo; mudar('Pronto.', () => { db = inteiro({ ...(esvaziar ? vazio() : exemplo(hoje())), marca: m, ...(db.google && { google: db.google }) }); }); if (esvaziar && !m.nome) ACAO.marca(); },
  desfazer: () => { if (!antes) return; const g = db.google; db = JSON.parse(antes); if (g) db.google = g; antes = null; salvar(); if (ui.folha?.id && ui.folha.tipo === 'verpedido' && !acha('pedidos', ui.folha.id)) ui.folha = null; pintar(); avisar('Desfeito.'); },
  fechar,
};
const errosPapel = (d) => (!d.agenda && !d.ingredientes && !d.receitas ? 'Marque ao menos uma parte para imprimir.' : !d.ref || (d.tipo === 'livre' && !d.fim) ? 'Escolha a data.' : '');
function negativo(id, ok) {
  const e = M.estoque(db), n = db.movs.filter((m) => (m.pedido === id || m.fornada === id) && e[m.insumo].qtd < -1e-6).map((m) => acha('insumos', m.insumo).nome.toLowerCase());
  return n.length ? `Baixa feita, mas o estoque ficou negativo em ${n.join(', ')}. Registre a compra que faltou.` : ok;
}

document.addEventListener('click', (e) => {
  if (e.target.id === 'folha') { fechar(); return; }
  const b = e.target.closest('[data-a]');
  if (b) ACAO[b.dataset.a](b);
});
document.addEventListener('keydown', (e) => {
  if (!ui.folha) return;
  if (e.key === 'Escape') fechar();
  if (e.key === 'Enter' && e.target.matches('#folha input') && $('#folha [data-a=gravar]')) { e.preventDefault(); ACAO.gravar(); }
  if (e.key === 'Tab') { const l = [...document.querySelectorAll('#folha button,#folha input,#folha select,#folha textarea')], a = l[0], z = l.at(-1); if (e.shiftKey && (document.activeElement === a || document.activeElement === $('#folha section'))) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
});
document.addEventListener('input', (e) => {
  const { f, ui: k } = e.target.dataset;
  if (k) { if (!e.target.value && k !== 'busca' && !['rb', 'gs'].includes(k)) return; if (k === 'gm') ui.gs = ''; ui[k] = e.target.value; if (k === 'busca') { pintar(); const b = $('#busca'); b.focus(); b.setSelectionRange(b.value.length, b.value.length); } return; }
  if (!f || !ui.folha) return;
  const c = f.split('.'), d = ui.folha.d, v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  if (c.length === 5) {
    const l = d.etapas[+c[1]].receita[+c[3]]; l[c[4]] = v;
    if (c[4] === 'nome') { // só a lista de medidas muda; redesenhar tudo tiraria o teclado da tela
      const i = M.achaItem(db, v), s = $(`#f-etapas-${c[1]}-receita-${c[3]}-med`);
      if (i && M.MEDIDAS[l.med][0] !== i.un) l.med = M.MENORES[i.un]?.[0] || i.un;
      s.innerHTML = medOps(v, l.med);
    }
  } else if (c.length === 3) {
    const l = d[c[0]][+c[1]]; l[c[2]] = v;
    if (c[2] === 'modo') { if (v === 'lote' && !l.lote) l.lote = campoN(ultimaLeva()); folha(); }
    if (c[2] === 'equip') folha();
    if (c[2] === 'produto') { l.preco = campoN(prod(v).preco || null); folha(); }
  } else {
    const era = d[f]; d[f] = v;
    if (f === 'cliente' && ui.folha.tipo === 'pedido') { const l = M.clientesDe(db, v); if (!l.some((c) => c.id === d.clienteId) && (l.length || !soCorrige(d))) usarCliente(l[0]); }
    if (f === 'dia' && v && (d.produzir === M.somaDias(era || v, -1) || d.produzir > v)) { d.produzir = M.somaDias(v, -1); $('#f-produzir').value = d.produzir; }
    if (f === 'preco' && ui.folha.tipo === 'compra') { d.total = ''; $('#f-total').value = ''; }
    if (f === 'total') { d.preco = ''; $('#f-preco').value = ''; }
    if (f === 'tipo' || (f === 'feito' && ui.folha.tipo === 'fornada')) folha();
  }
  if (ui.folha.tipo === 'memoria') { if (d.salvou) { d.salvou = false; folha(); } if (f === 'quanto') folha(); }
  calcular();
});
document.addEventListener('change', (e) => {
  const k = e.target.dataset.av;
  if (!k || e.target.value === '') return;
  avs[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'time' ? e.target.value : +e.target.value;
  guardarAvs(); folha(); $(`#f-${k}`)?.focus();
});
document.addEventListener('change', (e) => {
  const k = e.target.dataset.hora;
  if (k === undefined || !e.target.value) return;
  cop.horas[k] = e.target.value; cop.horas = [...new Set(cop.horas)].sort(); cop.ligou = true; guardarCop(); folha(); copiaNaHora();
});
document.addEventListener('change', (e) => {
  if (!e.target.dataset.mover) return;
  const [n, m] = e.target.dataset.mover.split('.').map(Number), l = ui.folha.d.etapas;
  l[+e.target.value].receita.push(...l[n].receita.splice(m, 1)); folha();
});
document.addEventListener('change', (e) => { if (['de', 'ate', 'ra', 'rb', 'gm', 'gs', 'gp', 'ge'].includes(e.target.dataset.ui)) pintar(); });

// ---------- Pintar ----------
const ABAS = [['inicio', 'Início', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', 'Registrar'], ['agenda', 'Agenda', 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4', 'Registrar'], ['produtos', 'Produtos', 'M5 20h14v-8H5zM5 15q3.500 3 7 0t7 0M12 12V8M12 4v1', 'Produto'], ['estoque', 'Estoque', 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9', 'Compra'], ['clientes', 'Clientes', 'M12 12a4 4 0 1 0-.01 0M4.500 20q0-5 7.500-5t7.500 5', 'Cliente'], ['financeiro', 'Financeiro', 'M12 3a9 9 0 1 0 .01 0M14.500 9q-1-1.500-2.500-1.500-2.500 0-2.500 2t2.500 2.300 2.500 2.200-2.500 2q-1.500 0-2.500-1.500M12 6v12', 'Gasto']];
const passo = (n, feito, t, txt, bot) => `<li class="${feito ? 'feito' : ''}"><i aria-hidden="true">${feito ? '✓' : n}</i><div><b>${t}</b><small>${txt}</small>${feito ? '' : bot}</div></li>`;
function comecar() {
  const p = vivos('produtos'), rec = p.length && p.every((x) => x.receita.length), ped = db.pedidos.length, est = db.movs.length;
  if (rec && ped) return '';
  return `<div class="card"><h2>Por onde começar</h2><ol class="passo">${passo(1, rec, 'Cadastre o que você faz, com a receita', p.length && !rec ? 'Ainda há produto sem receita.' : 'Bolos, doces, salgados. Não precisa ter estoque.', `<button type="button" class="b p" data-a="${p.length ? 'ui' : 'produto'}" data-k="aba" data-v="produtos">${p.length ? 'Ver produtos' : 'Cadastrar produto'}</button>`)}${passo(2, ped, 'Registre os pedidos', 'O app soma as receitas e diz quanto vai de cada ingrediente.', p.length ? '<button type="button" class="b s p" data-a="novopedido">Registrar pedido</button>' : '')}${passo(3, est, 'Registre o estoque, se quiser', 'Com o que você já tem em casa, ele desconta e mostra só o que falta comprar.', vivos('insumos').length ? '<button type="button" class="b s p" data-a="parte" data-v="tenho">Ver estoque</button>' : '')}</ol></div>`;
}
const TELA = { inicio: telaInicio, agenda: telaAgenda, estoque: telaEstoque, clientes: () => PARTE.clientes(), produtos: telaProdutos, financeiro: telaFinanceiro };
const SUB = { inicio: () => { const t = dt(hoje()); return t[0].toUpperCase() + t.slice(1); }, agenda: () => { const d = M.agenda(db, hoje(), hoje())[0], n = (q, s, p) => (q ? `${q} ${q > 1 ? p : s}` : ''); return `Hoje: ${[n(d?.produzir.length, 'produção', 'produções'), n(d?.entregar.filter((p) => p.status !== 'entregue').length, 'entrega', 'entregas'), n(d?.tarefas.filter((t) => !t.feita).length, 'tarefa', 'tarefas')].filter(Boolean).join(', ') || 'nada pendente'}`; }, estoque: () => (ui.lado === 'comprar' ? 'O que falta para os pedidos' : 'O que tem e o que já está reservado'), clientes: () => 'Quem compra, quanto e com que frequência', produtos: () => 'Receitas, custo e preço de venda', financeiro: () => 'O que gastou e o que lucrou' };
const saudacao = () => { const n = new Date().getHours(); return `${n >= 5 && n < 12 ? 'Bom dia' : n >= 12 && n < 18 ? 'Boa tarde' : 'Boa noite'}${db.marca.pessoa ? `, ${db.marca.pessoa}` : ''}!`; };
const titulo = (a) => (a[0] === 'inicio' ? saudacao() : a[1]);
function pintar() {
  const a = ABAS.find((x) => x[0] === ui.aba), x = $('.chips') && [...document.querySelectorAll('#tela .chips')].map((c) => c.scrollLeft);
  const at = document.activeElement?.closest?.('#tela [data-a]'), sel = at && `#tela ${Object.entries(at.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('')}`;
  const m = db.marca, cor = CORES[m.cor] || CORES.rosa, raiz = document.documentElement.style;
  raiz.setProperty('--hu', cor[0]); raiz.setProperty('--cr', cor[1]); $('meta[name=theme-color]').content = cor[4];
  $('#marca').className = m.nome ? `tem${m.nome.length > 28 ? ' xl' : m.nome.length > 15 ? ' l' : ''}` : '';
  $('#marca').innerHTML = `<span>${h(m.nome || 'Pôr o nome da doceria')}</span>${ico('M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3')}`;
  $('#logo').hidden = !m.logo; $('#semlogo').hidden = !!m.logo; if (m.logo) $('#logo').src = m.logo;
  $('#titulo').textContent = titulo(a); $('#sub').textContent = SUB[ui.aba]();
  $('#tela').innerHTML = (db.exemplo && ui.aba !== 'financeiro' ? '<p class="ex">Dados de exemplo, inventados. Para usar os seus, esvazie em Financeiro.</p>' : '') + TELA[ui.aba]();
  document.querySelectorAll('#tela .chips').forEach((c, i) => { c.scrollLeft = x?.[i] || 0; });
  if (sel) $(sel)?.focus({ preventScroll: true });
  $('#abas').innerHTML = ABAS.map(([k, t, d]) => `<button type="button" data-a="ui" data-k="aba" data-v="${k}" ${k === ui.aba ? 'aria-current="page"' : ''}>${ico(d)}${t}</button>`).join('');
  $('#mais span').textContent = ui.aba === 'estoque' && ui.lado === 'prontos' ? 'Produção' : a[3];
  if (ui.folha) folha();
}

const hot = globalThis.claude?.hot;
hot?.snapshot?.(() => ({ ui }));
const iniciar = (d) => { if (d?.ui && TELA[d.ui.aba]) ui = { ...ui, ...d.ui }; pintar(); };
// Depois de puxar para atualizar, volta para a mesma tela. Vale uma vez só: abrir o app de novo começa no Início.
const ondeEstava = () => { try { const t = sessionStorage.getItem('confeitaria-tela'); sessionStorage.removeItem('confeitaria-tela'); return t ? { ui: JSON.parse(t) } : null; } catch { return null; } };
if (hot?.ready) hot.ready(iniciar); else iniciar(hot?.data || ondeEstava());

if (!noClaude && 'serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
if (!noClaude) navigator.storage?.persist?.().catch(() => {});
// Confere o horário a cada minuto e sempre que o app volta para a tela.
(async () => {
  if (avs.google && CHAVE_GOOGLE && !noClaude) G.preparar().catch(() => {});
  if (C.pastaPossivel()) pasta = await C.lerPasta().catch(() => null) || null;
  const conferir = async () => { if (ui.aba === 'inicio' && !ui.folha && ($('#titulo').textContent !== saudacao() || $('#sub').textContent !== SUB.inicio())) pintar(); await copiaNaHora(); await mostrarPopups(); };
  await conferir();
  setInterval(conferir, 6e4);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) conferir(); });
})();

// ---------- Puxar para baixo atualiza ----------
// Busca a versão nova do app. Os dados não mudam: ficam guardados no aparelho.
async function atualizar() {
  try {
    // Sem internet, o sw.js devolveria a página guardada: só o arquivo verdadeiro tem a VERSAO.
    if (!/const VERSAO/.test(await (await fetch('sw.js', { cache: 'no-store' })).text())) throw new Error('sem internet');
    await (await navigator.serviceWorker?.getRegistration())?.update();
  } catch { avisar('Sem internet agora. Tente atualizar mais tarde.'); return; }
  try { sessionStorage.setItem('confeitaria-atualizou', '1'); sessionStorage.setItem('confeitaria-tela', JSON.stringify({ ...ui, folha: null })); } catch { /* só perde o aviso */ }
  location.reload();
}
if (!noClaude) {
  let ini = null, pronto = false;
  const p = $('#puxar'), larga = () => { ini = null; pronto = false; p.classList.remove('on'); };
  document.addEventListener('touchstart', (e) => { ini = scrollY <= 0 && !ui.folha && e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!ini) return;
    const dx = Math.abs(e.touches[0].clientX - ini[0]), dy = e.touches[0].clientY - ini[1];
    if (scrollY > 0 || (dx > 10 && dx > dy)) { larga(); return; }
    pronto = dy > 90; p.classList.toggle('on', pronto);
  }, { passive: true });
  document.addEventListener('touchend', () => { const vai = pronto; larga(); if (vai) { avisar('Atualizando…'); atualizar(); } });
  document.addEventListener('touchcancel', larga);
  try { if (sessionStorage.getItem('confeitaria-atualizou')) { sessionStorage.removeItem('confeitaria-atualizou'); avisar(`Atualizado. Versão ${VERSAO}.`); } } catch { /* nada */ }
}
document.addEventListener('change', (e) => { const n = e.target.dataset.forma; if (n) mudar('Forma de pagamento anotada.', () => { acha('pedidos', ui.folha.id).pagamentos[+n].forma = e.target.value; }); });

// ---------- Puxar para a esquerda ----------
// Mostra o botão Excluir atrás do cartão. Soltar não exclui nada: ainda há a tela de confirmação.
{
  const LARG = 96; let alvo = null, x0 = 0, y0 = 0, base = 0, x = 0, indo = false, aberto = null, arrastou = 0;
  const por = (el, v, solta) => { el.style.transition = solta ? 'transform .18s' : 'none'; el.style.transform = v ? `translateX(${v}px)` : ''; el.parentElement.classList.toggle('on', v < 0); };
  const fecha = () => { if (aberto?.isConnected) por(aberto, 0, true); aberto = null; };
  document.addEventListener('touchstart', (e) => {
    const el = e.target.closest('.desl > .item'); if (aberto && el !== aberto && !e.target.closest('.tras')) fecha();
    alvo = el && e.touches.length === 1 ? el : null; if (!alvo) return;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; base = x = alvo === aberto ? -LARG : 0; indo = false;
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!alvo) return; const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
    if (!indo) { if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { alvo = null; return; } if (Math.abs(dx) < 10) return; indo = true; }
    x = Math.max(-LARG - 16, Math.min(0, base + dx)); por(alvo, x);
  }, { passive: true });
  const solta = () => { if (alvo && indo) { const abre = x < -LARG / 2; por(alvo, abre ? -LARG : 0, true); aberto = abre ? alvo : null; arrastou = Date.now(); } alvo = null; };
  document.addEventListener('touchend', solta); document.addEventListener('touchcancel', solta);
  // Logo depois de um arrasto o navegador pode engolir o clique: o Excluir responde ao próprio toque.
  let tras = null;
  document.addEventListener('touchstart', (e) => { const b = e.target.closest('.tras'), t = e.touches[0]; tras = b && e.touches.length === 1 ? [b, t.clientX, t.clientY] : null; }, { passive: true });
  document.addEventListener('touchend', (e) => { const t = e.changedTouches[0], x = tras; tras = null; if (!x || Math.hypot(t.clientX - x[1], t.clientY - x[2]) > 12) return; e.preventDefault(); aberto = null; ACAO.excluircliente(x[0]); }, { passive: false });
  // O toque que terminou um arrasto não abre a ficha; tocar no cartão aberto só o fecha.
  document.addEventListener('click', (e) => { const el = e.target.closest('.desl > .item'); if (el && (Date.now() - arrastou < 350 || el === aberto)) { e.stopPropagation(); e.preventDefault(); if (Date.now() - arrastou >= 350) fecha(); } }, true);
}
