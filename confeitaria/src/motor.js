// Contas do app: estoque, receita, lista de compras, custo e resultado do mês. Só funções puras ou que mudam o `db` recebido.
// db = { insumos, produtos, pedidos, tarefas, movs, custos, config, marca }
// O estoque nunca é digitado como número solto: é sempre a soma das movimentações (compra, produção, perda, contagem).

export const UNIDADES = { kg: 'kg', L: 'litro', un: 'unidade', bdj: 'bandeja', pct: 'pacote', lata: 'lata' };
const INTEIRAS = ['un', 'bdj', 'pct', 'lata'];
// Na receita, quem compra em quilo pode escrever em gramas, e quem compra em litro, em ml.
export const MENORES = { kg: ['g', 1000], L: ['ml', 1000] };

// Como a pessoa escreve na receita: [unidade do estoque, quantas cabem nela, nome].
export const MEDIDAS = { g: ['kg', 1000, 'g'], kg: ['kg', 1, 'kg'], ml: ['L', 1000, 'ml'], L: ['L', 1, 'litro'], un: ['un', 1, 'unidade'], lata: ['lata', 1, 'lata'], pct: ['pct', 1, 'pacote'], bdj: ['bdj', 1, 'bandeja'] };
// "Ovos", "ovo" e " OVO " são o mesmo item.
export const chave = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().split(/\s+/).map((x) => (x.length > 3 ? x.replace(/s$/, '') : x)).join(' ');
export const achaItem = (db, nome) => { const c = chave(nome); return c ? db.insumos.find((i) => !i.arquivado && chave(i.nome) === c) : undefined; };
// A medida de um item só pode mudar enquanto nada mais depende dela.
export const medidaLivre = (db, id, produto) => !db.movs.some((m) => m.insumo === id) && !db.produtos.some((p) => p.id !== produto && p.receita.some((x) => x.insumo === id)) && !db.pedidos.some((p) => p.extras?.some((x) => x.insumo === id));
// Transforma nomes digitados em itens. O que ainda não existe é criado sem estoque nenhum: cadastrar a receita não depende dele.
// Devolve as linhas com o código do item, um `db` que já inclui os novos e, se houver, o que está errado.
export function itensDigitados(db, linhas, produto) {
  const insumos = db.insumos.map((i) => ({ ...i })), base = { ...db, insumos }, vistos = {}; let erro = '';
  const r = linhas.filter((x) => chave(x.nome) && x.qtd > 0).map((x) => {
    let i = achaItem(base, x.nome); const m = MEDIDAS[x.med] || [i?.un || 'un', 1];
    if (!i) insumos.push(i = { id: novoId(), nome: x.nome.trim(), un: m[0], min: 0, tipo: x.emb ? 'emb' : 'ing' });
    else if (i.un !== m[0]) {
      if (!vistos[i.id] && medidaLivre(db, i.id, produto)) i.un = m[0];
      else erro ||= `${i.nome} já está em ${UNIDADES[i.un]}. Use a mesma medida.`;
    }
    vistos[i.id] = true;
    return { insumo: i.id, qtd: x.qtd / m[1], ...(x.etapa !== undefined && { etapa: x.etapa }) };
  });
  return { linhas: r, db: base, erro };
}
export const semReceita = (db, itens) => [...new Set(itens.map((i) => i.produto))].map((id) => porId(db.produtos, id)).filter((p) => p && !p.receita.length);

const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dataDe = (s) => new Date(`${s}T12:00`);
export const somaDias = (s, n) => { const d = dataDe(s); d.setDate(d.getDate() + n); return iso(d); };
export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const limpa = (n) => Math.round(n * 1e6) / 1e6;
const porId = (lista, id) => lista.find((x) => x.id === id);

// "1.234,50", "1234.5" e "0,3" viram número. Vazio ou texto vira null.
export function numero(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  let s = String(v ?? '').trim().replace(/^R\$\s*/, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  return /^-?\d*\.?\d+$/.test(s) ? Number(s) : null;
}

// ---------- Estoque ----------
// Saldo e custo médio ponderado de cada item, na ordem das datas.
export function estoque(db) {
  const r = {};
  for (const i of db.insumos) r[i.id] = { qtd: 0, custo: null };
  const ordem = db.movs.map((m, n) => [m, n]).sort((a, b) => (a[0].data < b[0].data ? -1 : a[0].data > b[0].data ? 1 : a[1] - b[1]));
  // Quem não controla o estoque de um item não fica devendo: a saída só conta a partir da primeira compra ou contagem dele.
  const inicio = {};
  ordem.forEach(([m], k) => { if (!inicio[m.insumo] && ['compra', 'contagem', 'saldo'].includes(m.tipo)) inicio[m.insumo] = { data: m.data, k, conta: m.tipo === 'contagem' }; });
  for (let k = 0; k < ordem.length; k++) {
    const m = ordem[k][0], e = r[m.insumo], ini = inicio[m.insumo];
    if (!e) continue;
    if (m.tipo === 'saldo') { e.qtd = m.qtd; e.custo = m.preco; continue; } // resumo do histórico apagado: recomeça daqui
    if (m.qtd < 0 && m.tipo !== 'contagem' && (!ini || m.data < ini.data || (ini.conta && k < ini.k))) continue;
    if (m.tipo === 'compra') {
      e.custo = e.custo === null || e.qtd <= 0 ? m.preco : (e.qtd * e.custo + m.qtd * m.preco) / (e.qtd + m.qtd);
    }
    e.qtd = limpa(e.qtd + m.qtd);
  }
  // Sem compra registrada, vale o preço que ela informou no cadastro.
  for (const i of db.insumos) if (r[i.id].custo === null && i.preco > 0) r[i.id].custo = i.preco;
  return r;
}

// O pedido gasta as receitas e mais a embalagem própria dele (`extras`), como a cesta que junta vários produtos.
export function consumoPedido(db, p) {
  const r = consumo(db, p.itens);
  for (const x of p.extras || []) r[x.insumo] = limpa((r[x.insumo] || 0) + x.qtd);
  return r;
}
// Quanto cada item da receita gasta para fazer estes produtos.
export function consumo(db, itens) {
  const r = {};
  for (const it of itens) {
    const p = porId(db.produtos, it.produto);
    if (!p || !it.qtd) continue;
    for (const x of p.receita) r[x.insumo] = limpa((r[x.insumo] || 0) + (x.qtd * it.qtd) / p.rende);
  }
  return r;
}

// Pedidos por fazer e a produção programada para vender (`planos`), que tem a mesma forma de um pedido, sem cliente nem entrega.
export const aProduzir = (db) => [...db.pedidos.filter((p) => p.status === 'aberto'), ...(db.planos || [])];
const soma = (alvo, mais) => { for (const k in mais) alvo[k] = limpa((alvo[k] || 0) + mais[k]); };

// O que falta para produzir tudo até `ate`. Pedidos produzidos antes de `de` usam o estoque primeiro.
// `extra` é um pedido ainda não salvo (substitui o de mesmo id).
export function necessidade(db, de, ate, extra) {
  const lista = aProduzir(db).filter((p) => p.id !== extra?.id);
  if (extra) lista.push(extra);
  lista.sort((a, b) => (a.produzir < b.produzir ? -1 : a.produzir > b.produzir ? 1 : 0));
  const est = estoque(db), antes = {}, usar = {}, total = {}, faltaEm = {};
  for (const p of lista) {
    if (p.produzir > ate) continue;
    const c = consumoPedido(db, p);
    soma(p.produzir < de ? antes : usar, c);
    soma(total, c);
    for (const k in c) if (!faltaEm[k] && total[k] > (est[k]?.qtd ?? 0) + 1e-6) faltaEm[k] = p.produzir;
  }
  return Object.keys(total).map((id) => {
    const i = porId(db.insumos, id), tem = est[id]?.qtd ?? 0;
    const falta = limpa(Math.max(0, total[id] - tem));
    const comprar = Math.max(0, INTEIRAS.includes(i.un) ? Math.ceil(falta - 1e-6) : Math.ceil(falta * 1000 - 1e-6) / 1000);
    return { id, insumo: i, antes: antes[id] || 0, usar: usar[id] || 0, tem, falta, comprar, faltaEm: falta ? faltaEm[id] : null, valor: est[id]?.custo == null ? null : comprar * est[id].custo };
  }).sort((a, b) => (a.faltaEm || '9').localeCompare(b.faltaEm || '9') || a.insumo.nome.localeCompare(b.insumo.nome, 'pt-BR'));
}

// Tudo o que os pedidos em aberto ainda vão gastar, sem limite de data.
export function reservado(db) {
  const r = {};
  for (const p of aProduzir(db)) soma(r, consumoPedido(db, p));
  return r;
}

// ---------- Pedidos ----------
export const totalPedido = (p) => p.itens.reduce((s, i) => s + i.qtd * i.preco, 0);
export const FORMAS = { pix: 'Pix', dinheiro: 'Dinheiro', credito: 'Cartão de crédito', debito: 'Cartão de débito', transferencia: 'Transferência', outro: 'Outra forma' };
export const recebido = (p) => p.pagamentos.reduce((s, x) => s + x.valor, 0);

// Dá baixa uma única vez, na produção. O custo do dia fica gravado no pedido, para o lucro não mudar com o preço futuro.
export function produzir(db, id, dia) {
  const p = porId(db.pedidos, id);
  if (!p || p.status !== 'aberto') return false;
  const gasto = consumoPedido(db, p), est = estoque(db);
  for (const x of p.extras || []) x.custo = est[x.insumo]?.custo || 0;
  for (const it of p.itens) {
    const c = custoProduto(db, porId(db.produtos, it.produto), juntos(db, p.produzir, it.produto) || undefined);
    it.custo = { ingredientes: c.ingredientes, tempo: c.tempo, fixos: c.fixos + c.forno, ...((c.semPreco.length || c.semForno.length || !porId(db.produtos, it.produto).receita.length) && { falta: true }) };
  }
  for (const k in gasto) db.movs.push({ id: novoId(), data: dia, insumo: k, qtd: -gasto[k], tipo: 'producao', pedido: id });
  p.status = 'produzido';
  p.produzidoEm = dia;
  return true;
}

// Entregar sem ter marcado a produção também dá a baixa.
export function entregar(db, id, dia) {
  const p = porId(db.pedidos, id);
  if (!p || p.status === 'entregue') return false;
  if (p.status === 'aberto') produzir(db, id, dia);
  p.status = 'entregue';
  p.entregueEm = dia;
  return true;
}

// Volta o pedido para "a produzir" e devolve os ingredientes ao estoque.
export function reabrir(db, id) {
  const p = porId(db.pedidos, id);
  if (!p) return;
  // Se parte do histórico já virou saldo, a devolução entra depois dele.
  for (const m of db.movs.filter((x) => x.pedido === id && saldoAte(db, x.insumo) >= x.data)) db.movs.push({ id: novoId(), data: saldoAte(db, m.insumo), insumo: m.insumo, qtd: -m.qtd, tipo: 'contagem' });
  db.movs = db.movs.filter((m) => m.pedido !== id);
  devolverProntos(db, id);
  p.status = 'aberto';
  delete p.pronto;
  delete p.produzidoEm; delete p.entregueEm;
  for (const it of [...p.itens, ...(p.extras || [])]) delete it.custo;
}

// ---------- Pronta entrega ----------
// O que já está feito e ainda não tem dono. `prontos` guarda as entradas e saídas: feito, venda, perda, contagem e saldo (resumo do histórico apagado).
// Devolve, por produto, a quantidade, o custo médio de cada um e o que resta de cada produção. Sai primeiro o que vence primeiro.
const PARTES = ['ingredientes', 'tempo', 'fixos'];
export function estoqueProntos(db) {
  const r = {}, l = (db.prontos || []).map((m, n) => [m, n]).sort((a, b) => a[0].data.localeCompare(b[0].data) || a[1] - b[1]);
  for (const [m] of l) {
    const e = r[m.produto] ||= { qtd: 0, custo: null, lotes: [] };
    if (m.tipo === 'saldo') Object.assign(e, { qtd: 0, custo: null, lotes: [] });
    if (m.qtd > 0) {
      if (m.custo) {
        const q = Math.max(0, e.qtd), c = e.custo || m.custo;
        e.custo = { ...Object.fromEntries(PARTES.map((k) => [k, (q * c[k] + m.qtd * m.custo[k]) / (q + m.qtd)])), ...(((q && c.falta) || m.custo.falta) && { falta: true }) };
      }
      e.lotes.push({ qtd: m.qtd, data: m.feitoEm || m.data, vence: m.vence || '' });
    } else {
      let sai = -m.qtd;
      e.lotes.sort((a, b) => (a.vence || '9').localeCompare(b.vence || '9') || a.data.localeCompare(b.data));
      for (const x of e.lotes) { const q = Math.min(x.qtd, sai); x.qtd = limpa(x.qtd - q); sai = limpa(sai - q); }
      e.lotes = e.lotes.filter((x) => x.qtd > 1e-6);
    }
    e.qtd = limpa(e.qtd + m.qtd);
  }
  for (const e of Object.values(r)) { // venda anotada com data anterior à produção
    let sobra = limpa(e.lotes.reduce((s, x) => s + x.qtd, 0) - Math.max(0, e.qtd));
    for (const x of e.lotes) { const q = Math.min(x.qtd, Math.max(0, sobra)); x.qtd = limpa(x.qtd - q); sobra = limpa(sobra - q); }
    e.lotes = e.lotes.filter((x) => x.qtd > 1e-6);
  }
  for (const e of Object.values(r)) e.lotes.sort((a, b) => (a.vence || '9').localeCompare(b.vence || '9') || a.data.localeCompare(b.data));
  return r;
}
// Registra o que foi feito para vender: entra nos prontos e, se `tirar`, os ingredientes saem do estoque. Devolve o código da produção.
export function fazerPronto(db, { itens, dia, vale, tirar = true, plano = null }) {
  const id = novoId(), gasto = consumo(db, itens), est = estoque(db), novos = [];
  for (const it of itens) {
    const p = porId(db.produtos, it.produto), c = custoProduto(db, p, it.qtd + juntos(db, dia, it.produto, plano), est);
    novos.push({ id: novoId(), fornada: id, data: dia, produto: it.produto, qtd: it.qtd, tipo: 'feito', ...(vale > 0 && { vence: somaDias(dia, vale) }),
      custo: { ingredientes: c.ingredientes, tempo: c.tempo, fixos: c.fixos + c.forno, ...((c.semPreco.length || c.semForno.length || !p.receita.length) && { falta: true }) } });
  }
  db.prontos.push(...novos);
  if (tirar) for (const k in gasto) db.movs.push({ id: novoId(), data: dia, insumo: k, qtd: -gasto[k], tipo: 'producao', fornada: id });
  db.planos = db.planos.filter((p) => p.id !== plano);
  return id;
}
// A produção programada na agenda foi feita.
export function fazerPlano(db, id, dia) {
  const p = porId(db.planos, id);
  return p ? fazerPronto(db, { itens: p.itens, dia, vale: p.vale, plano: id }) : false;
}
const faltaPronto = (db, itens) => { const e = estoqueProntos(db), q = {}; for (const i of itens) q[i.produto] = (q[i.produto] || 0) + i.qtd; return Object.keys(q).filter((k) => q[k] > (e[k]?.qtd || 0) + 1e-6); };
export const temPronto = (db, itens) => itens.length > 0 && !faltaPronto(db, itens).length;
function sairPronto(db, p, dia) {
  const e = estoqueProntos(db);
  for (const it of p.itens) {
    it.custo = { ...(e[it.produto].custo || { ingredientes: 0, tempo: 0, fixos: 0, falta: true }) };
    db.prontos.push({ id: novoId(), data: dia, produto: it.produto, qtd: -it.qtd, tipo: 'venda', pedido: p.id });
  }
  p.pronto = true;
}
// Venda do dia a dia: já nasce entregue. Sem `forma`, fica a receber.
export function venderPronto(db, { itens, dia, hora, cliente = null, forma = '' }) {
  if (!temPronto(db, itens)) return null;
  const p = { id: novoId(), balcao: true, feitoEm: dia, ...(cliente && { clienteId: cliente.id }), cliente: cliente?.nome || '', fone: cliente?.fone || '', entrega: `${dia}T${hora}`, produzir: dia, horaProduzir: '', itens, extras: [], obs: '', status: 'entregue', produzidoEm: dia, entregueEm: dia, pagamentos: [] };
  if (forma) p.pagamentos.push({ data: dia, valor: totalPedido(p), forma });
  sairPronto(db, p, dia);
  db.pedidos.push(p);
  return p.id;
}
// Encomenda atendida com o que já está pronto: só a embalagem própria do pedido sai do estoque.
export function usarPronto(db, id, dia) {
  const p = porId(db.pedidos, id);
  if (!p || p.status !== 'aberto' || !temPronto(db, p.itens)) return false;
  const est = estoque(db);
  for (const x of p.extras || []) { x.custo = est[x.insumo]?.custo || 0; db.movs.push({ id: novoId(), data: dia, insumo: x.insumo, qtd: -x.qtd, tipo: 'producao', pedido: id }); }
  sairPronto(db, p, dia);
  p.status = 'produzido'; p.produzidoEm = dia;
  return true;
}
const saldoPronto = (db, produto) => (db.prontos || []).filter((m) => m.tipo === 'saldo' && m.produto === produto).reduce((a, m) => (m.data > a ? m.data : a), '');
function devolverProntos(db, id) {
  const l = (db.prontos || []).filter((m) => m.pedido === id);
  for (const m of l) { const d = saldoPronto(db, m.produto); if (d >= m.data) db.prontos.push({ id: novoId(), data: d, produto: m.produto, qtd: -m.qtd, tipo: 'contagem' }); }
  if (l.length) db.prontos = db.prontos.filter((m) => m.pedido !== id);
}
// Último dia já resumido na limpeza: data igual ou anterior a ele não entraria na conta.
export const cortePronto = (db, itens) => [...itens.map((i) => saldoPronto(db, i.produto)), ...Object.keys(consumo(db, itens)).map((k) => saldoAte(db, k))].reduce((a, d) => (d > a ? d : a), '');
export function cancelarVenda(db, id) { devolverProntos(db, id); db.pedidos = db.pedidos.filter((p) => p.id !== id); }
// Desfaz uma produção registrada por engano. Recusa se parte dela já saiu.
export function desfazerPronto(db, fornada) {
  const l = db.prontos.filter((m) => m.fornada === fornada), e = estoqueProntos(db), q = {};
  for (const m of l) q[m.produto] = (q[m.produto] || 0) + m.qtd;
  if (!l.length || Object.keys(q).some((k) => q[k] > e[k].qtd + 1e-6)) return false;
  for (const m of db.movs.filter((x) => x.fornada === fornada && saldoAte(db, x.insumo) >= x.data)) db.movs.push({ id: novoId(), data: saldoAte(db, m.insumo), insumo: m.insumo, qtd: -m.qtd, tipo: 'contagem' });
  db.movs = db.movs.filter((m) => m.fornada !== fornada);
  db.prontos = db.prontos.filter((m) => m.fornada !== fornada);
  return true;
}
// Perda ou contagem de um produto pronto.
export function acertarPronto(db, produto, tipo, qtd, dia) {
  const e = estoqueProntos(db)[produto] || { qtd: 0, custo: null };
  if (tipo === 'perda' && qtd > e.qtd + 1e-6) return false;
  const q = limpa(tipo === 'perda' ? -qtd : qtd - e.qtd);
  if (q) db.prontos.push({ id: novoId(), data: dia, produto, qtd: q, tipo, ...(tipo === 'perda' && { valor: qtd * (e.custo?.ingredientes || 0) }) });
  return true;
}

// ---------- Preço ----------
const valeNoMes = (c, mes) => (c.tipo === 'mensal' ? c.desde <= mes && (!c.ate || c.ate >= mes) : c.data.slice(0, 7) === mes);
const somaCustos = (db, tipo, mes) => db.custos.filter((c) => c.tipo === tipo && valeNoMes(c, mes)).reduce((s, c) => s + c.valor, 0);

// Custo de uma hora ligado. Gás: preço do botijão por quilo vezes o consumo; elétrico: potência vezes a tarifa. Sem os dados, null.
export const EQUIP = { gas: 'Forno a gás', eletrico: 'Forno elétrico', fogao: 'Boca do fogão' };
export function custoHora(db) {
  const f = db.forno || {}, kg = f.botijao > 0 && f.quilos > 0 ? f.botijao / f.quilos : 0;
  return { gas: kg * f.gasForno || null, fogao: kg * f.gasFogao || null, eletrico: ((f.potencia || 0) / 1000) * f.tarifa || null };
}

// Contas mensais divididas pelas horas que ela trabalha no mês. As marcadas como do forno ficam fora: já entram pelo tempo ligado.
export function fixoPorHora(db, mes = iso(new Date()).slice(0, 7)) {
  return db.config.horasMes > 0 ? db.custos.filter((c) => c.tipo === 'mensal' && !c.forno && valeNoMes(c, mes)).reduce((s, c) => s + c.valor, 0) / db.config.horasMes : 0;
}

// Custo de uma unidade vendida (um bolo, um litro, um cento).
// Etapas da receita (massa, recheio, embalagem…). As linhas ficam todas em `receita`, cada uma com o número da sua etapa;
// produto antigo, sem etapas, aparece como uma etapa só, sem nome.
export function etapasDe(p) {
  const e = Array.isArray(p.etapas) && p.etapas.length ? p.etapas : [{ nome: '', minutos: p.minutos || 0, preparo: '' }];
  return e.map((x, n) => ({ nome: x.nome || '', minutos: x.minutos || 0, preparo: x.preparo || '', lote: x.lote > 0 ? x.lote : 0, equip: EQUIP[x.equip] ? x.equip : '', forno: EQUIP[x.equip] ? x.forno || 0 : 0, linhas: p.receita.filter((l) => (e[l.etapa] ? l.etapa : 0) === n) }));
}

// Quantas vezes cada etapa é feita para `qtd` unidades. Em lote, conta por leva (até `lote` unidades de uma vez, com o mesmo tempo);
// sem lote, é proporcional à receita.
export const vezesDe = (p, e, qtd) => (e.lote ? Math.ceil(qtd / e.lote - 1e-9) : qtd / p.rende);
export const minutosProduto = (p, qtd) => etapasDe(p).reduce((s, e) => s + e.minutos * vezesDe(p, e, qtd), 0);

// Minutos de cada equipamento ligado para fazer `qtd`.
export function ligado(p, qtd) {
  const r = {};
  for (const e of etapasDe(p)) if (e.forno) r[e.equip] = (r[e.equip] || 0) + e.forno * vezesDe(p, e, qtd);
  return r;
}

// Quanto desse produto será feito no mesmo dia, somando os pedidos: é o que divide o tempo das levas.
export const juntos = (db, dia, produto, menos = null) => [...db.pedidos.filter((p) => !p.pronto), ...(db.planos || [])].filter((p) => p.produzir === dia && p.id !== menos).flatMap((p) => p.itens).filter((i) => i.produto === produto).reduce((s, i) => s + i.qtd, 0);

// Custo de cada unidade quando se fazem `qtd` de uma vez. Sem dizer, vale uma receita.
export function custoProduto(db, p, qtd = p.rende, est = estoque(db)) {
  let ingredientes = 0, embalagem = 0; // `ingredientes` é o total de materiais; `embalagem` é a parte dele que serve para entregar
  const semPreco = [];
  for (const x of p.receita) {
    const c = est[x.insumo]?.custo;
    if (c == null) { if (!semPreco.includes(x.insumo)) semPreco.push(x.insumo); continue; }
    ingredientes += (x.qtd * c) / p.rende;
    if (porId(db.insumos, x.insumo)?.tipo === 'emb') embalagem += (x.qtd * c) / p.rende;
  }
  const horas = minutosProduto(p, qtd) / 60 / qtd;
  const tempo = horas * db.config.valorHora, fixos = horas * fixoPorHora(db);
  const hora = custoHora(db), usa = ligado(p, qtd), semForno = Object.keys(usa).filter((k) => hora[k] === null);
  const forno = Object.entries(usa).reduce((s, [k, m]) => s + (m / 60) * (hora[k] || 0), 0) / qtd;
  const total = ingredientes + tempo + fixos + forno;
  const m = Math.min(95, Math.max(0, db.config.margem)) / 100;
  const etapas = etapasDe(p).map((e) => ({ nome: e.nome, valor: e.linhas.reduce((s, x) => s + (x.qtd * (est[x.insumo]?.custo || 0)) / p.rende, 0) }));
  return { ingredientes, embalagem, etapas, tempo, fixos, forno, semForno, total, lucro: p.preco - total, margem: p.preco ? (p.preco - total) / p.preco : null, sugerido: total / (1 - m), semPreco };
}

// ---------- Encontro de contas do mês ----------
export function financeiro(db, mes) {
  const no = (d) => (d || '').slice(0, 7) === mes;
  const entregues = db.pedidos.filter((p) => p.status === 'entregue' && no(p.entregueEm));
  const r = { vendas: 0, ingredientes: 0, tempo: 0, pedidos: entregues.length, produtos: [] };
  for (const p of entregues) for (const x of p.extras || []) r.ingredientes += x.qtd * (x.custo || 0);
  const mapa = {};
  for (const p of entregues) for (const it of p.itens) {
    const c = it.custo || { ingredientes: 0, tempo: 0, fixos: 0 };
    const x = mapa[it.produto] ||= { produto: it.produto, qtd: 0, vendas: 0, custo: 0 };
    r.vendas += it.qtd * it.preco;
    r.ingredientes += it.qtd * c.ingredientes;
    r.tempo += it.qtd * c.tempo;
    x.qtd += it.qtd; x.vendas += it.qtd * it.preco; x.custo += it.qtd * (c.ingredientes + c.tempo + c.fixos);
  }
  r.produtos = Object.values(mapa).map((x) => ({ ...x, lucro: x.vendas - x.custo })).sort((a, b) => b.lucro - a.lucro);
  const movs = db.movs.filter((m) => no(m.data));
  r.perdas = movs.filter((m) => m.tipo === 'perda').reduce((s, m) => s - m.qtd * (m.custo || 0), 0);
  r.perdas += (db.prontos || []).filter((m) => m.tipo === 'perda' && no(m.data)).reduce((s, m) => s + (m.valor || 0), 0); // o que estragou depois de pronto
  r.balcao = entregues.filter((p) => p.balcao).length;
  r.vendasBalcao = entregues.filter((p) => p.balcao).reduce((s, p) => s + totalPedido(p), 0);
  r.mensais = somaCustos(db, 'mensal', mes);
  r.avulsos = somaCustos(db, 'avulso', mes);
  r.sobra = r.vendas - r.ingredientes - r.perdas - r.mensais - r.avulsos;
  r.lucro = r.sobra - r.tempo;
  // Caixa: dinheiro que de fato entrou e saiu, mesmo que o ingrediente ainda esteja na prateleira.
  r.entrou = db.pedidos.flatMap((p) => p.pagamentos).filter((x) => no(x.data)).reduce((s, x) => s + x.valor, 0);
  r.compras = movs.filter((m) => m.tipo === 'compra').reduce((s, m) => s + m.qtd * m.preco, 0);
  r.caixa = r.entrou - r.compras - r.mensais - r.avulsos;
  return r;
}

// Resultado de cada um dos últimos meses, do mais antigo ao pedido. Os meses anteriores à primeira venda ficam de fora.
export function ultimosMeses(db, mes, n = 6) {
  const [a, m] = mes.split('-').map(Number), l = [];
  for (let k = n - 1; k >= 0; k--) { const x = iso(new Date(a, m - 1 - k, 1)).slice(0, 7); l.push({ mes: x, ...financeiro(db, x) }); }
  const i = l.findIndex((x) => x.vendas > 0);
  return l.slice(i < 0 ? -1 : i);
}

// ---------- Histórico e relatório ----------
// Quando o pedido foi feito. Os de antes deste registro contam pelo primeiro pagamento ou pelo dia de produzir, o que vier antes.
export const feitoEm = (p) => p.feitoEm || [...p.pagamentos.map((x) => x.data), p.produzir, p.entrega?.slice(0, 10)].filter(Boolean).sort()[0] || '';
export const dataPedido = (p) => p.entregueEm || p.entrega.slice(0, 10);

// Quem fez o pedido: o cadastro ou, se ele foi excluído, o nome que ficou no pedido.
const quemComprou = (p) => p.clienteId || (p.cliente?.trim() ? `n:${chave(p.cliente)}` : '');
// Tudo de um mês, para o relatório: pedidos, produção, resultado e caixa.
export function relatorio(db, mes) {
  const f = financeiro(db, mes), no = (d) => (d || '').slice(0, 7) === mes;
  const entregues = db.pedidos.filter((p) => p.status === 'entregue' && no(p.entregueEm)).sort((a, b) => a.entregueEm.localeCompare(b.entregueEm) || a.entrega.localeCompare(b.entrega));
  const produzidos = db.pedidos.filter((p) => p.status !== 'aberto' && !p.pronto && no(p.produzidoEm)), prod = {};
  for (const i of produzidos.flatMap((p) => p.itens)) prod[i.produto] = limpa((prod[i.produto] || 0) + i.qtd);
  for (const m of db.prontos || []) if (m.tipo === 'feito' && no(m.data)) prod[m.produto] = limpa((prod[m.produto] || 0) + m.qtd);
  const primeiro = {};
  for (const p of db.pedidos) { const k = quemComprou(p); if (p.status === 'entregue' && k && (!primeiro[k] || p.entregueEm < primeiro[k])) primeiro[k] = p.entregueEm; }
  const cli = [...new Set(entregues.map(quemComprou).filter(Boolean))];
  return { ...f, mes, feitos: db.pedidos.filter((p) => no(feitoEm(p))).length, produzidos: produzidos.length, entregues, clientes: cli.length, novos: cli.filter((c) => no(primeiro[c])).length,
    medio: f.pedidos ? f.vendas / f.pedidos : 0, contas: f.mensais + f.avulsos, pagou: f.compras + f.mensais + f.avulsos,
    producao: Object.entries(prod).map(([produto, qtd]) => ({ produto, qtd })).sort((a, b) => b.qtd - a.qtd),
    incompletos: entregues.filter((p) => p.itens.some((i) => !i.custo || i.custo.falta)).length };
}
// Linhas do relatório: nome, campo, se é dinheiro e se aumentar é bom (1) ou ruim (-1).
export const LINHAS = [
  ['Pedidos', [['Pedidos feitos', 'feitos', 0, 1], ['Pedidos produzidos', 'produzidos', 0, 1], ['Pedidos entregues', 'pedidos', 0, 1], ['Vendas de pronta entrega, entre eles', 'balcao', 0, 1], ['Clientes atendidos', 'clientes', 0, 1], ['Clientes novos', 'novos', 0, 1]]],
  ['Resultado das entregas', [['Faturou', 'vendas', 1, 1], ['Só com pronta entrega', 'vendasBalcao', 1, 1], ['Valor médio por pedido', 'medio', 1, 1], ['Ingredientes e embalagens usados', 'ingredientes', 1, -1], ['Perdas', 'perdas', 1, -1], ['Contas e gastos', 'contas', 1, -1], ['Sobrou para você', 'sobra', 1, 1], ['Valor do seu tempo', 'tempo', 1, 0], ['Lucro depois de pagar seu tempo', 'lucro', 1, 1]]],
  ['Dinheiro no caixa', [['Recebeu dos clientes', 'entrou', 1, 1], ['Pagou em compras', 'compras', 1, -1], ['Pagou em contas e gastos', 'contas', 1, -1], ['Saldo do mês', 'caixa', 1, 1]]],
];
// ---------- Números dos gráficos ----------
export const POR_MES = { resumo: 'Faturamento, custos e lucro', vendas: 'Faturamento', custos: 'Custos', contas: 'Contas e gastos', compras: 'Compras', lucro: 'Lucro depois do seu tempo', sobra: 'Sobrou para você', pedidos: 'Pedidos entregues' };
export const DIVISAO = { custos: 'Custos por tipo', vendas: 'Faturamento por produto', clientes: 'Faturamento por cliente', lucro: 'Lucro por produto', contas: 'Contas e gastos, um por um', compras: 'Compras por item', formas: 'Recebido por forma de pagamento' };
// Em que se divide a medida no mês: [{ id, nome, v }], do maior para o menor.
export function partesMes(db, mes, med) {
  const no = (d) => (d || '').slice(0, 7) === mes, m = {}, soma = (id, nome, v) => { (m[id] ||= { id, nome, v: 0 }).v += v; };
  if (med === 'custos') { const f = financeiro(db, mes); soma('ing', 'Ingredientes e embalagens', f.ingredientes); soma('contas', 'Contas e gastos', f.mensais + f.avulsos); soma('tempo', 'Seu tempo', f.tempo); soma('perdas', 'Perdas', f.perdas); }
  if (med === 'vendas' || med === 'lucro') for (const x of financeiro(db, mes).produtos) soma(x.produto, porId(db.produtos, x.produto)?.nome || 'Produto', x[med]);
  if (med === 'clientes') for (const p of db.pedidos) if (p.status === 'entregue' && no(p.entregueEm)) soma(quemComprou(p) || 'sem', porId(db.clientes, p.clienteId)?.nome || p.cliente || (p.balcao ? 'Pronta entrega' : 'Sem nome'), totalPedido(p));
  if (med === 'contas') for (const c of db.custos) if (valeNoMes(c, mes)) soma(chave(c.nome), c.nome, c.valor);
  if (med === 'formas') for (const x of db.pedidos.flatMap((p) => p.pagamentos)) if (no(x.data)) soma(x.forma || 'sem', FORMAS[x.forma] || 'Não informada', x.valor);
  if (med === 'compras') for (const x of db.movs) if (x.tipo === 'compra' && no(x.data)) soma(x.insumo, porId(db.insumos, x.insumo)?.nome || 'Item', x.qtd * x.preco);
  return Object.values(m).filter((x) => Math.abs(x.v) > 0.004).sort((a, b) => b.v - a.v);
}
// Valor da medida no mês inteiro ou, com "so", de uma parte apenas (uma conta, um produto, um item).
export function valorMes(db, mes, med, so) {
  if (so) return partesMes(db, mes, med).find((x) => x.id === so)?.v || 0;
  const f = financeiro(db, mes);
  return { custos: f.vendas - f.lucro, contas: f.mensais + f.avulsos }[med] ?? f[med];
}

// ---------- Evolução de preços ----------
// Preço de cada item no mês: a média do que pagou nele ou, sem compra, o último preço de antes.
export function precosMes(db, mes) {
  const r = {};
  for (const i of db.insumos) {
    const l = db.movs.filter((m) => m.insumo === i.id && m.preco > 0 && (m.tipo === 'compra' || m.tipo === 'saldo') && m.data.slice(0, 7) <= mes), no = l.filter((m) => m.tipo === 'compra' && m.data.slice(0, 7) === mes), q = no.reduce((s, m) => s + m.qtd, 0);
    const ult = l.reduce((a, m) => (!a || m.data >= a.data ? m : a), null);
    r[i.id] = { v: q > 0 ? no.reduce((s, m) => s + m.qtd * m.preco, 0) / q : ult ? ult.preco : db.movs.some((m) => m.insumo === i.id && m.tipo === 'compra') ? null : i.preco || null, comprou: q > 0 };
    // Antes da primeira compra não se sabe o preço; no custo da receita vale o primeiro que houver.
    r[i.id].custo = r[i.id].v ?? db.movs.filter((m) => m.insumo === i.id && m.preco > 0 && (m.tipo === 'compra' || m.tipo === 'saldo')).reduce((a, m) => (!a || m.data < a.data ? m : a), null)?.preco ?? null;
  }
  return r;
}
// Quanto custaria no mês fazer a receita de hoje, com os preços e as contas daquele mês.
export function custoNoMes(db, p, mes, precos = precosMes(db, mes)) {
  if (!p.receita.length) return null;
  const est = Object.fromEntries(Object.entries(precos).map(([k, x]) => [k, { custo: x.custo }])), c = custoProduto({ ...db, custos: db.custos.filter((x) => x.tipo === 'mensal' && valeNoMes(x, mes)).map((x) => ({ ...x, desde: '', ate: '' })) }, p, undefined, est);
  return c.semPreco.length ? null : c.total;
}
// Mês a mês: preço de cada item; custo e preço médio de venda de cada produto.
export function evolucao(db, meses) {
  const ps = meses.map((m) => precosMes(db, m)), fs = meses.map((m) => financeiro(db, m).produtos), dif = (l) => { const c = l.filter((x) => x != null); return c.length > 1 && c[0] > 0 ? (100 * (c.at(-1) - c[0])) / c[0] : null; };
  const itens = db.insumos.filter((i) => !i.arquivado).map((i) => { const l = ps.map((x) => x[i.id].v); return { id: i.id, nome: i.nome, un: i.un, v: l, comprou: ps.map((x) => x[i.id].comprou), dif: dif(l) }; }).filter((x) => x.v.some((k) => k != null));
  const produtos = db.produtos.filter((p) => !p.arquivado && p.receita.length).map((p) => { const custo = meses.map((m, k) => custoNoMes(db, p, m, ps[k])), v = fs.map((f) => { const x = f.find((k) => k.produto === p.id); return x ? x.vendas / x.qtd : null; }); return { id: p.id, nome: p.nome, un: p.un, custo, vendido: v, dif: dif(custo) }; });
  return { itens, produtos };
}

// Meses com algum movimento, do atual para trás.
export function mesesComDados(db, hoje) {
  const d = [...db.pedidos.flatMap((p) => [feitoEm(p), p.entregueEm, ...p.pagamentos.map((x) => x.data)]), ...db.movs.map((m) => m.data), ...(db.prontos || []).map((m) => m.data), ...db.custos.map((c) => c.desde || c.data)].filter(Boolean).map((x) => x.slice(0, 7)).sort()[0] || hoje.slice(0, 7), l = [];
  for (let [a, m] = hoje.split('-').map(Number), x; (x = `${a}-${pad(m)}`) >= d && l.length < 120;) { l.push(x); if (!--m) { m = 12; a--; } }
  return l.length ? l : [hoje.slice(0, 7)];
}

// Com que frequência a pessoa compra, só com pedidos entregues.
// Recorrente: 3 ou mais nos últimos 6 meses. Um pedido só: comprou uma vez. O resto é esporádico.
export function perfilCliente(db, id, hoje) {
  const todos = db.pedidos.filter((p) => p.clienteId === id), l = todos.filter((p) => p.status === 'entregue').sort((a, b) => a.entregueEm.localeCompare(b.entregueEm)), n = l.length;
  const recentes = l.filter((p) => p.entregueEm > somaDias(hoje, -183)).length, dias = n > 1 ? Math.round((dataDe(l[n - 1].entregueEm) - dataDe(l[0].entregueEm)) / 864e5) : 0, q = {};
  for (const i of l.flatMap((p) => p.itens)) q[i.produto] = (q[i.produto] || 0) + 1;
  return { tipo: recentes >= 3 ? 'recorrente' : n > 1 ? 'esporadico' : n ? 'um' : 'nenhum', entregues: n, abertos: todos.length - n, total: l.reduce((s, p) => s + totalPedido(p), 0),
    primeiro: l[0]?.entregueEm, ultimo: l[n - 1]?.entregueEm, cada: dias ? Math.round(dias / (n - 1)) : 0, favorito: Object.entries(q).sort((a, b) => b[1] - a[1])[0]?.[0] };
}

// Custo guardado quando o pedido foi produzido; null se ainda não foi.
export const custoPedido = (p) => (p.itens.every((i) => i.custo) ? p.itens.reduce((s, i) => s + i.qtd * (i.custo.ingredientes + i.custo.tempo + i.custo.fixos), 0) + (p.extras || []).reduce((s, x) => s + x.qtd * (x.custo || 0), 0) : null);

export const aReceber = (db) => db.pedidos.map((p) => ({ p, falta: limpa(totalPedido(p) - recebido(p)) })).filter((x) => x.falta > 0.005).sort((a, b) => a.p.entrega.localeCompare(b.p.entrega));

// ---------- Agenda de trabalho ----------
// Tempo de fogão e bancada de uma lista de itens, pelo tempo cadastrado em cada receita.
export function minutosDe(db, itens) {
  const q = {};
  for (const it of itens) q[it.produto] = (q[it.produto] || 0) + it.qtd;
  return Object.entries(q).reduce((s, [id, n]) => { const p = porId(db.produtos, id); return s + (p && n ? minutosProduto(p, n) : 0); }, 0);
}

// Tudo o que há entre duas datas, separado por dia: produzir, entregar e tarefas.
export function agenda(db, de, ate) {
  const dias = {};
  const dia = (d) => (dias[d] ||= { data: d, produzir: [], entregar: [], tarefas: [], minutos: 0 });
  const dentro = (d) => d >= de && d <= ate;
  for (const p of db.pedidos) {
    const e = p.entrega.slice(0, 10);
    if (!p.balcao && dentro(e)) dia(e).entregar.push(p);
  }
  for (const p of aProduzir(db)) if (dentro(p.produzir)) dia(p.produzir).produzir.push(p);
  for (const t of db.tarefas) if (dentro(t.data)) dia(t.data).tarefas.push(t);
  for (const d of Object.values(dias)) {
    d.minutos = minutosDe(db, d.produzir.flatMap((p) => p.itens)); // pedidos do mesmo dia dividem as levas
    d.entregar.sort((a, b) => a.entrega.localeCompare(b.entrega));
    d.produzir.sort((a, b) => (a.horaProduzir || '99').localeCompare(b.horaProduzir || '99') || a.entrega.localeCompare(b.entrega));
    d.tarefas.sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99'));
  }
  return Object.values(dias).sort((a, b) => a.data.localeCompare(b.data));
}

// Conclui a tarefa. Se ela se repete, já marca a próxima, sempre depois de hoje.
export function concluirTarefa(db, id, hoje) {
  const t = porId(db.tarefas, id);
  if (!t || t.feita) return null;
  t.feita = true;
  if (!t.repetir) return null;
  let n = 0, data;
  do {
    n++;
    if (t.repetir === 'mensal') {
      const d = dataDe(t.data), dia = d.getDate();
      d.setDate(1); d.setMonth(d.getMonth() + n);
      d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
      data = iso(d);
    } else data = somaDias(t.data, 7 * n);
  } while (data <= hoje);
  const nova = { ...t, id: novoId(), data, feita: false };
  if (t.cobrir) nova.cobrir = somaDias(data, Math.round((dataDe(t.cobrir) - dataDe(t.data)) / 864e5));
  db.tarefas.push(nova);
  return nova;
}

// Total de cada produto a fazer no período e quantas vezes a receita precisa ser feita.
export function producao(db, de, ate) {
  const r = {};
  for (const p of aProduzir(db)) if (p.produzir >= de && p.produzir <= ate) for (const i of p.itens) r[i.produto] = limpa((r[i.produto] || 0) + i.qtd);
  return Object.entries(r).map(([id, qtd]) => ({ produto: porId(db.produtos, id), qtd })).filter((x) => x.produto).map((x) => ({ ...x, receitas: limpa(x.qtd / x.produto.rende) }));
}

// ---------- Clientes ----------
// Aceita "@fulana", "fulana" ou o endereço do perfil. Vazio vira ''; o que não serve vira null.
export function insta(v) {
  const s = String(v ?? '').trim().replace(/^(https?:\/\/)?(www\.|m\.)?instagram\.com\//i, '').replace(/[/?#].*$/, '').replace(/^@\s*/, '');
  return !s ? '' : /^[A-Za-z0-9._]{1,30}$/.test(s) ? s.toLowerCase() : null;
}
// Número para o link do WhatsApp; '' se não parece celular. Sem o código do país, supõe Brasil.
export function whats(v) {
  const n = String(v ?? '').replace(/\D/g, '').replace(/^0+/, '');
  return /^\s*\+(?!55)/.test(String(v ?? '')) ? n : /^[1-9]\d9\d{8}$/.test(n) ? `55${n}` : /^55[1-9]\d9\d{8}$/.test(n) ? n : '';
}
const igual = (a, b) => { const c = (x) => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' '); return c(a) === c(b) && c(a) !== ''; };
export const clientesDe = (db, nome) => db.clientes.filter((c) => igual(c.nome, nome));
export const contatoDe = (db, p) => { const c = porId(db.clientes, p.clienteId); return [c?.fone || p.fone, c?.insta && `@${c.insta}`].filter(Boolean).join(', '); };
// Pedidos de antes do cadastro de clientes ganham um, a partir do nome e do telefone que já tinham.
// Exclui o cadastro. Os pedidos ficam só com o nome, para as contas não mudarem; com "tudo", saem também os entregues e pagos.
export function excluirCliente(db, id, tudo) {
  const pago = (p) => p.status === 'entregue' && recebido(p) >= totalPedido(p) - 0.005, saem = new Set(tudo ? db.pedidos.filter((p) => p.clienteId === id && pago(p)).map((p) => p.id) : []);
  db.pedidos = db.pedidos.filter((p) => !saem.has(p.id));
  for (const m of [...db.movs, ...(db.prontos || [])]) if (saem.has(m.pedido)) delete m.pedido; // o ingrediente foi gasto de verdade: o estoque não muda
  for (const p of db.pedidos) if (p.clienteId === id) { delete p.clienteId; p.semCadastro = true; if (p.status === 'entregue') p.fone = ''; }
  db.clientes = db.clientes.filter((c) => c.id !== id);
}
export function juntarClientes(db) {
  const n = (f) => String(f ?? '').replace(/\D/g, '');
  for (const p of db.pedidos) {
    if (!p.cliente?.trim() || p.semCadastro || porId(db.clientes, p.clienteId)) continue;
    let c = clientesDe(db, p.cliente).find((x) => !n(p.fone) || !n(x.fone) || n(x.fone) === n(p.fone));
    if (!c) db.clientes.push(c = { id: novoId(), nome: p.cliente.trim(), fone: '', insta: '' });
    c.fone ||= p.fone || ''; p.clienteId = c.id;
  }
  return db;
}

// ---------- Cópia de segurança ----------
export const APP_ID = 'caderno-confeitaria';
export const copiaTexto = (db) => JSON.stringify({ app: APP_ID, criadoEm: new Date().toISOString(), db });

// ---------- Memória ----------
const letras = (x) => JSON.stringify(x ?? '').length;
// Quanto cada parte ocupa, em caracteres.
export function tamanhos(db) {
  const fotos = db.produtos.reduce((s, p) => s + (p.foto || '').length, 0) + (db.marca.logo || '').length, pedidos = letras(db.pedidos), movs = letras(db.movs) + letras(db.prontos || []), total = letras(db);
  return { total, fotos, pedidos, movs, resto: total - fotos - pedidos - movs };
}
// Até que dia o histórico deste item já virou saldo.
export const saldoAte = (db, insumo) => db.movs.filter((m) => m.tipo === 'saldo' && m.insumo === insumo).reduce((a, m) => (m.data > a ? m.data : a), '');
// O que sai do histórico entre duas datas. Pedido por entregar ou com valor a receber nunca sai.
export function aLimpar(db, de, ate, o) {
  const no = (d) => !!d && d.slice(0, 10) >= de && d.slice(0, 10) <= ate;
  const entregues = o.pedidos ? db.pedidos.filter((p) => p.status === 'entregue' && no(p.entregueEm)) : [], pedidos = entregues.filter((p) => recebido(p) >= totalPedido(p) - 0.005), saem = new Set(pedidos.map((p) => p.id)), ficam = new Set(db.pedidos.map((p) => p.id).filter((id) => !saem.has(id)));
  const r = { pedidos, devendo: entregues.length - pedidos.length, movs: o.estoque ? db.movs.filter((m) => no(m.data) && !ficam.has(m.pedido)) : [], prontos: o.estoque ? (db.prontos || []).filter((m) => no(m.data) && !ficam.has(m.pedido)) : [], tarefas: o.tarefas ? db.tarefas.filter((t) => t.feita && no(t.data)) : [], custos: o.gastos ? db.custos.filter((c) => c.tipo === 'avulso' && no(c.data)) : [] };
  return { ...r, letras: [...r.pedidos, ...r.movs, ...r.prontos, ...r.tarefas, ...r.custos].reduce((s, x) => s + letras(x) + 1, 0) };
}
// Apaga e deixa um saldo por item no último dia, para o estoque e o preço médio continuarem iguais.
export function limpar(db, de, ate, o) {
  const l = aLimpar(db, de, ate, o), fora = new Set([...l.pedidos, ...l.movs, ...l.prontos, ...l.tarefas, ...l.custos]), antes = db.movs.filter((m) => m.data <= ate), est = estoque({ insumos: db.insumos.map((i) => ({ id: i.id })), movs: antes });
  const itens = [...new Set(l.movs.map((m) => m.insumo))].filter((id) => est[id] && antes.some((m) => m.insumo === id && ['compra', 'contagem', 'saldo'].includes(m.tipo)));
  const pr = estoqueProntos({ prontos: (db.prontos || []).filter((m) => m.data <= ate) }), feitos = [...new Set(l.prontos.map((m) => m.produto))];
  for (const k of ['pedidos', 'movs', 'prontos', 'tarefas', 'custos']) if (db[k]) db[k] = db[k].filter((x) => !fora.has(x));
  for (const id of itens) db.movs.push({ id: novoId(), data: ate, insumo: id, qtd: est[id].qtd, preco: est[id].custo, tipo: 'saldo' });
  // Um registro por sobra, para a validade de cada uma continuar valendo. O primeiro zera o que veio antes.
  for (const id of feitos) { const e = pr[id]; db.prontos.push({ id: novoId(), data: ate, produto: id, qtd: 0, tipo: 'saldo' }, ...e.lotes.map((x) => ({ id: novoId(), data: ate, produto: id, qtd: x.qtd, tipo: 'sobra', feitoEm: x.data, ...(x.vence && { vence: x.vence }), ...(e.custo && { custo: e.custo }) }))); }
  return l;
}
export function lerCopia(texto) {
  let d;
  try { d = JSON.parse(texto); } catch { throw new Error('Não consegui ler este arquivo. Escolha a cópia salva por este app (.json).'); }
  const listas = ['insumos', 'produtos', 'pedidos', 'tarefas', 'movs', 'custos'];
  if (d?.app !== APP_ID || !d.db || !listas.every((l) => Array.isArray(d.db[l])) || ['clientes', 'prontos', 'planos'].some((l) => d.db[l] && !Array.isArray(d.db[l])) || !d.db.config) throw new Error('Este arquivo não é uma cópia deste app.');
  // Fora dos textos livres, só passam códigos, datas e números. Isso barra arquivo adulterado.
  const LIVRES = ['nome', 'cliente', 'fone', 'obs', 'titulo', 'foto', 'contato', 'logo', 'pessoa', 'preparo'];
  const certo = (v, k) => (Array.isArray(v) ? v.every((x) => certo(x, k)) : v && typeof v === 'object' ? Object.entries(v).every(([n, x]) => certo(x, n)) : typeof v !== 'string' || LIVRES.includes(k) || /^[\p{L}\p{N} _:.@-]*$/u.test(v));
  if (!certo(d.db) || !d.db.insumos.every((i) => UNIDADES[i.un])) throw new Error('Este arquivo está danificado ou foi alterado.');
  for (const p of d.db.produtos) if (p.foto && !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p.foto)) p.foto = '';
  // O logotipo só entra se for mesmo uma imagem embutida.
  const m = d.db.marca || {};
  d.db.marca = { nome: String(m.nome || ''), pessoa: String(m.pessoa || ''), contato: String(m.contato || ''), cor: String(m.cor || 'rosa'), moldura: String(m.moldura || 'renda'), logo: /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(m.logo || '') ? m.logo : '' };
  return d.db;
}
