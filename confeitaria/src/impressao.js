// PDF para o mural, em A4: agenda do período, ingredientes que serão gastos e receitas já multiplicadas.
import { pdfMeses, pdfPizza } from './graficos.js';
import { agenda, necessidade, producao, minutosDe, somaDias, dataDe, iso, etapasDe, EQUIP, semReceita, contatoDe, relatorio, LINHAS, partesMes, DIVISAO, evolucao, custoProduto, aProduzir } from './motor.js';

// Matiz, força da cor, tom forte (botões e destaques), nome, tom claro (faixa do topo).
export const CORES = { rosa: [0, 1, '#b8446f', 'Rosa', '#ffd3df'], pessego: [45, 0.8, '#a8532c', 'Pêssego', '#ffdcc8'], lilas: [305, 0.85, '#8455a8', 'Lilás', '#ead8f8'], azul: [240, 0.7, '#2f70a0', 'Azul-claro', '#cfe6f8'], menta: [165, 0.6, '#2b7a5c', 'Menta', '#cdeedd'], baunilha: [80, 0.6, '#87621f', 'Baunilha', '#f8e6bf'] };

// Datas de cada tipo de impressão, a partir de um dia de referência. A semana vai de segunda a domingo.
export function intervalo(tipo, ref, ate) {
  if (tipo === 'semana') { const s = somaDias(ref, -((dataDe(ref).getDay() + 6) % 7)); return [s, somaDias(s, 6)]; }
  if (tipo === 'mes') { const d = dataDe(ref); return [`${ref.slice(0, 7)}-01`, iso(new Date(d.getFullYear(), d.getMonth() + 1, 0))]; }
  if (tipo === 'livre') return ref <= ate ? [ref, ate] : [ate, ref];
  return [ref, ref];
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const TINTA = [40, 24, 20], LINHA = [205, 190, 188], CLARO = [250, 243, 243];
const maiuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// A fonte do PDF só tem as letras do português e sinais comuns: emoji e outros sairiam trocados.
const t = (s) => String(s ?? '').replace(/−/g, '-').replace(/[^\n\u0020-\u007e\u00a0-\u00ff–—‘’“”•…€]/gu, '').replace(/ +/g, ' ').trim();

export const MOLDURAS = { renda: 'Renda', coracoes: 'Corações', flores: 'Flores', nenhuma: 'Sem moldura' };
// Moldura de cada folha. Fica entre 4 e 8 mm da beirada, onde a impressora de casa ainda alcança e o texto não chega.
function moldura(doc, estilo, cor, claro) {
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), linha = (d, l) => { doc.setDrawColor(...cor); doc.setLineWidth(l); doc.rect(d, d, W - 2 * d, H - 2 * d); };
  // Pontos à volta da folha, a "d" da beirada, com espaço igual e um em cada canto.
  const volta = (d, passo) => { const p = [], w = W - 2 * d, h = H - 2 * d, nx = Math.round(w / passo), ny = Math.round(h / passo); for (let i = 0; i < nx; i++) p.push([d + (w * i) / nx, d], [W - d - (w * i) / nx, H - d]); for (let i = 0; i < ny; i++) p.push([W - d, d + (h * i) / ny], [d, H - d - (h * i) / ny]); return p; };
  const coracao = (x, y, r) => { doc.setFillColor(...cor); doc.lines([[-1.1 * r, -1.1 * r, -1.9 * r, -0.4 * r, -1.2 * r, 0.5 * r], [0.3 * r, 0.6 * r, 0.8 * r, r, 1.2 * r, 1.4 * r], [0.4 * r, -0.4 * r, 0.9 * r, -0.8 * r, 1.2 * r, -1.4 * r], [0.7 * r, -0.9 * r, -0.1 * r, -1.6 * r, -1.2 * r, -0.5 * r]], x, y - 0.6 * r, [1, 1], 'F', true); };
  const flor = (x, y, r) => { doc.setFillColor(...claro); doc.setDrawColor(...cor); doc.setLineWidth(0.2); for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5 - Math.PI / 2; doc.circle(x + r * 0.62 * Math.cos(a), y + r * 0.62 * Math.sin(a), r * 0.46, 'FD'); } doc.setFillColor(...cor); doc.circle(x, y, r * 0.3, 'F'); };
  if (estilo === 'renda') {
    doc.setLineWidth(0.25); doc.setDrawColor(...cor); doc.setFillColor(...claro);
    const p = volta(6.4, 4.6); for (const [x, y] of p) doc.circle(x, y, 2.3, 'FD');
    doc.setFillColor(255, 255, 255); doc.rect(6.6, 6.6, W - 13.2, H - 13.2, 'F');
    for (const [x, y] of p) { const k = (v, m) => (v < 7 ? -1 : v > m - 7 ? 1 : 0); doc.circle(x + k(x, W) * 1.05, y + k(y, H) * 1.05, 0.5, 'F'); }
    linha(6.6, 0.45); linha(7.7, 0.15);
  } else if (estilo === 'coracoes') {
    linha(6.2, 0.2);
    for (const [x, y] of volta(6.2, 15)) { doc.setFillColor(255, 255, 255); doc.circle(x, y, 2.2, 'F'); coracao(x, y, 1.15); }
  } else if (estilo === 'flores') {
    linha(6.6, 0.3); linha(7.6, 0.12);
    doc.setFillColor(...cor); for (const [x, y] of volta(6.6, 12)) doc.circle(x, y, 0.55, 'F');
    for (const [x, sx] of [[7.4, 1], [W - 7.4, -1]]) for (const [y, sy] of [[7.4, 1], [H - 7.4, -1]]) { flor(x, y, 3.2); flor(x + sx * 6.2, y - sy * 0.8, 1.9); flor(x - sx * 0.8, y + sy * 6.2, 1.9); }
    for (const [x, y] of [[W / 2, 7], [W / 2, H - 7], [7, H / 2], [W - 7, H / 2]]) flor(x, y, 2);
  }
}

// lib: { jsPDF, autoTable(doc, opções) }; op: { tipo, de, ate, partes: { agenda, ingredientes, receitas } }; fmt: { Q, N, nomes, horas }
export function montarPdf(lib, db, { tipo, de, ate, partes, nomeImg }, fmt) {
  const paleta = CORES[db.marca.cor] || CORES.rosa, cor = rgb(paleta[2]), claro = rgb(paleta[4]), M = 12;
  const dias = agenda(db, de, ate), larga = partes.agenda && (tipo === 'semana' || tipo === 'mes');
  const doc = new lib.jsPDF({ unit: 'mm', format: 'a4', orientation: larga ? 'landscape' : 'portrait', compress: true });
  const borda = MOLDURAS[db.marca.moldura] ? db.marca.moldura : 'renda', emoldurar = () => moldura(doc, borda, cor, claro);
  const dt = (d, o) => dataDe(d).toLocaleDateString('pt-BR', o);
  const curta = (d) => dt(d, { day: '2-digit', month: '2-digit' });
  const nome = db.marca.nome || 'Caderno da confeitaria';
  const per = tipo === 'dia' || de === ate ? maiuscula(dt(de, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) : tipo === 'mes' ? maiuscula(dt(de, { month: 'long', year: 'numeric' })) : `De ${curta(de)} a ${dt(ate, { day: '2-digit', month: '2-digit', year: 'numeric' })}`;
  let primeira = true; const feitas = new Set();

  function folha(titulo, orient) {
    if (!primeira) doc.addPage('a4', orient);
    primeira = false;
    const W = doc.internal.pageSize.getWidth();
    emoldurar();
    // Faixa do topo com a barra em ondas, igual à do app: logotipo, nome do negócio e, à direita, o que é a folha.
    const B = 8.6, n = Math.round((W - 2 * B) / 5.5), o = (W - 2 * B) / n;
    doc.setFillColor(...claro); doc.rect(B, B, W - 2 * B, 23.4, 'F'); for (let i = 0; i < n; i++) doc.ellipse(B + o * (i + 0.5), 32, o / 2, 2.2, 'F');
    let x = M + 1;
    if (db.marca.logo) {
      const p = doc.getImageProperties(db.marca.logo), k = Math.min(38 / p.width, 18.4 / p.height), w = p.width * k, a = p.height * k;
      doc.setFillColor(255, 255, 255); doc.setDrawColor(...cor); doc.setLineWidth(0.3); doc.roundedRect(x, 10.6, w + 2, 20.4, 2.5, 2.5, 'FD');
      doc.addImage(db.marca.logo, 'PNG', x + 1, 10.6 + (20.4 - a) / 2, w, a);
      x += w + 6;
    }
    doc.setTextColor(...TINTA); doc.setFont('helvetica', 'bold'); doc.setFontSize(15);
    const lt = doc.getTextWidth(titulo); doc.text(titulo, W - M - 1, 19, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
    const espaco = W - M - 1 - Math.max(lt, doc.getTextWidth(per)) - 6 - x, contato = t(db.marca.contato); doc.text(per, W - M - 1, 25, { align: 'right' });
    const meio = contato ? 18.4 : 21;
    if (nomeImg) { const k = Math.min(espaco / nomeImg.w, 13 / nomeImg.h); doc.addImage(nomeImg.png, 'PNG', x, meio - (nomeImg.h * k) / 2, nomeImg.w * k, nomeImg.h * k); } else { doc.setTextColor(...cor); doc.setFont('times', 'bolditalic'); doc.setFontSize(20); doc.text(doc.splitTextToSize(t(nome), espaco)[0] || '', x, meio + 2); }
    if (contato) { doc.setTextColor(...TINTA); doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.text(doc.splitTextToSize(contato, espaco)[0], x, 28.6); }
    doc.setTextColor(...TINTA); doc.setFont('helvetica', 'normal'); doc.setFontSize(12);
    feitas.add(doc.getNumberOfPages());
    return 39;
  }
  const quadro = (cell) => { const s = 4.2, { x, y, height } = cell; doc.setDrawColor(...TINTA); doc.setLineWidth(0.4); doc.rect(x + 2, y + (height - s) / 2, s, s); };
  const tabela = (o) => lib.autoTable(doc, {
    theme: 'grid', margin: { left: M, right: M, top: 14, bottom: 14 },
    ...o,
    styles: { font: 'helvetica', fontSize: 11.5, cellPadding: 2.4, textColor: TINTA, lineColor: LINHA, lineWidth: 0.25, overflow: 'linebreak', valign: 'middle', ...o.styles },
    headStyles: { fillColor: claro, textColor: TINTA, fontStyle: 'bold', ...o.headStyles },
    willDrawPage: () => { const k = doc.getNumberOfPages(); if (!feitas.has(k)) { feitas.add(k); emoldurar(); } },
  });
  const itens = (p) => t(fmt.nomes(p));
  const obs = (p) => (p.extras?.length ? `\nEmbalagem: ${p.extras.map((x) => { const i = db.insumos.find((k) => k.id === x.insumo); return `${t(i.nome)} ${fmt.Q(x.qtd, i.un)}`; }).join(', ')}` : '') + (p.obs ? `\nObs.: ${t(p.obs)}` : '');

  if (partes.agenda && larga) {
    // Quadro de parede: uma coluna por dia da semana.
    const y = folha(tipo === 'mes' ? 'Agenda do mês' : 'Agenda da semana', 'landscape');
    const mapa = Object.fromEntries(dias.map((d) => [d.data, d]));
    const celula = (d) => {
      if (d < de || d > ate) return '';
      const x = mapa[d], l = [];
      if (x) {
        x.tarefas.filter((k) => !k.feita).forEach((k) => l.push(`[  ] ${k.hora ? `${k.hora} ` : ''}${t(k.titulo)}`));
        x.produzir.forEach((p) => l.push(`[  ] FAZER ${p.horaProduzir ? `${p.horaProduzir} ` : ''}${itens(p)} (${p.plano ? 'para vender' : t(p.cliente) || 'sem nome'})${tipo === 'semana' ? obs(p) : ''}`));
        x.entregar.filter((p) => p.status !== 'entregue').forEach((p) => l.push(`[  ] ENTREGAR ${p.entrega.slice(11, 16)} ${t(p.cliente) || 'sem nome'}${tipo === 'semana' ? `: ${itens(p)}` : ''}`));
      }
      const cab = tipo === 'mes' ? `${+d.slice(8)}\n` : '';
      return cab + l.join(tipo === 'mes' ? '\n' : '\n\n');
    };
    const ini = intervalo('semana', de)[0], linhas = [];
    for (let s = ini; s <= ate; s = somaDias(s, 7)) linhas.push([0, 1, 2, 3, 4, 5, 6].map((n) => celula(somaDias(s, n))));
    const alt = (190 - y - 8) / linhas.length;
    tabela({ startY: y, head: [[0, 1, 2, 3, 4, 5, 6].map((n) => { const d = somaDias(ini, n), s = dt(d, { weekday: 'long' }).replace('-feira', ''); return maiuscula(tipo === 'mes' ? s : `${s} ${curta(d)}`); })], body: linhas,
      styles: { fontSize: tipo === 'mes' ? 8.5 : 11.5, valign: 'top', cellPadding: 1.6, minCellHeight: alt }, headStyles: { minCellHeight: 7, fontSize: 10.5, halign: 'center' },
      columnStyles: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((n) => [n, { cellWidth: 273 / 7 }])), rowPageBreak: 'auto' });
  } else if (partes.agenda) {
    let y = folha('Agenda', 'portrait');
    const vistos = dias.map((d) => ({ d, l: [
      ...d.tarefas.filter((k) => !k.feita).map((k) => [k.hora || '', 'Tarefa', t(k.titulo) + obs(k)]),
      ...d.produzir.map((p) => [p.horaProduzir || '', 'Fazer', `${itens(p)}\n${p.plano ? 'Para vender' : `Para ${t(p.cliente) || 'sem nome'}, ${curta(p.entrega.slice(0, 10))} às ${p.entrega.slice(11, 16)}`}. ${fmt.horas(minutosDe(db, p.itens))} de trabalho${obs(p)}`]),
      ...d.entregar.filter((p) => p.status !== 'entregue').map((p) => [p.entrega.slice(11, 16), 'Entregar', `${t(p.cliente) || 'Sem nome'}${contatoDe(db, p) ? ` (${t(contatoDe(db, p))})` : ''}\n${itens(p)}`]),
    ].sort((a, b) => (a[0] || '00').localeCompare(b[0] || '00')) })).filter((x) => x.l.length);
    if (!vistos.length) { doc.setTextColor(...TINTA); doc.text('Nada marcado neste período.', M, y + 6); }
    for (const { d, l } of vistos) {
      if (y > 262) { doc.addPage('a4', 'portrait'); feitas.add(doc.getNumberOfPages()); emoldurar(); y = 14; }
      tabela({ startY: y, head: [['', de === ate ? 'Hora' : { content: maiuscula(dt(d.data, { weekday: 'long', day: 'numeric', month: 'long' })), colSpan: 3 }, ...(de === ate ? ['O quê', 'Detalhes'] : [])]], body: l.map((x) => ['', ...x]), rowPageBreak: 'avoid',
        columnStyles: { 0: { cellWidth: 9 }, 1: { cellWidth: 17, fontStyle: 'bold' }, 2: { cellWidth: 24, fontStyle: 'bold' } }, didDrawCell: (c) => { if (c.section === 'body' && c.column.index === 0) quadro(c.cell); } });
      y = doc.lastAutoTable.finalY + 6;
    }
  }

  if (partes.ingredientes) {
    const y = folha('Ingredientes para o período', 'portrait'), l = necessidade(db, de, ate).filter((x) => x.usar > 0), antes = l.some((x) => x.antes);
    tabela({ startY: y, head: [['', 'Ingrediente', 'Vai gastar', ...(antes ? ['Reservado antes'] : []), 'Tem', 'Comprar']],
      body: l.length ? l.sort((a, b) => a.insumo.nome.localeCompare(b.insumo.nome, 'pt-BR')).map((x) => ['', t(x.insumo.nome), fmt.Q(x.usar, x.insumo.un), ...(antes ? [x.antes ? fmt.Q(x.antes, x.insumo.un) : '-'] : []), fmt.Q(x.tem, x.insumo.un), x.comprar ? fmt.Q(x.comprar, x.insumo.un) : 'Já tem']) : [['', { content: 'Nenhuma produção em aberto neste período.', colSpan: antes ? 5 : 4 }]],
      columnStyles: { 0: { cellWidth: 9 } }, didParseCell: (c) => { if (c.section === 'body' && l.length && c.column.index === (antes ? 5 : 4) && c.cell.raw !== 'Já tem') { c.cell.styles.fontStyle = 'bold'; c.cell.styles.textColor = cor; } if (c.column.index === 2) c.cell.styles.fontStyle = 'bold'; },
      didDrawCell: (c) => { if (l.length && c.section === 'body' && c.column.index === 0) quadro(c.cell); } });
    const semR = semReceita(db, aProduzir(db).filter((p) => p.produzir >= de && p.produzir <= ate).flatMap((p) => p.itens));
    let f = doc.lastAutoTable.finalY + 7;
    if (f > 274) { doc.addPage('a4', 'portrait'); feitas.add(doc.getNumberOfPages()); emoldurar(); f = 18; }
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...TINTA);
    doc.text(doc.splitTextToSize(`Conta só o que ainda vai ser produzido.${antes ? ' "Reservado antes" é o que pedidos anteriores a este período vão usar primeiro.' : ''} Estoque de ${new Date().toLocaleDateString('pt-BR')}.${semR.length ? ` Sem receita, fora da conta: ${semR.map((p) => t(p.nome)).join(', ')}.` : ''}`, 186), M, f);
  }

  if (partes.receitas) {
    let y = folha('Receitas do período', 'portrait');
    const l = producao(db, de, ate);
    if (!l.length) { doc.setTextColor(...TINTA); doc.text('Nenhuma produção em aberto neste período.', M, y + 6); }
    for (const { produto: p, qtd, receitas } of l) {
      if (y > 255) { doc.addPage('a4', 'portrait'); feitas.add(doc.getNumberOfPages()); emoldurar(); y = 14; }
      tabela({ startY: y, pageBreak: 'avoid', head: [[{ content: `${t(p.nome)}: fazer ${fmt.N(qtd)} ${t(p.un)}${qtd >= 2 && p.un !== 'kg' ? 's' : ''}`, styles: { fontSize: 13 } }, `1 receita (rende ${fmt.N(p.rende)})`, `Total (${fmt.N(receitas)}x)`]],
        body: [...(p.foto ? [[{ content: '', colSpan: 3, styles: { minCellHeight: 46 } }]] : []), ...etapasDe(p).flatMap((e) => [
          ...(e.nome ? [[{ content: t(e.nome) + (e.minutos ? `  (${fmt.horas(e.minutos)} ${e.lote ? `por leva de até ${fmt.N(e.lote)}; fazer ${Math.ceil(qtd / e.lote - 1e-9)}` : 'por receita'})` : '') + (e.forno ? `  ${EQUIP[e.equip]}: ${fmt.horas(e.forno)}` : ''), colSpan: 3, styles: { fontStyle: 'bold', fillColor: CLARO } }]] : []),
          ...e.linhas.map((x) => { const i = db.insumos.find((k) => k.id === x.insumo); return [t(i.nome), fmt.Q(x.qtd, i.un), fmt.Q(x.qtd * receitas, i.un)]; }),
          ...(t(e.preparo) ? [[{ content: t(e.preparo), colSpan: 3, styles: { fontStyle: 'normal' } }]] : []),
        ])],
        didDrawCell: (c) => { if (!p.foto || c.section !== 'body' || c.row.index || c.column.index) return; const f = doc.getImageProperties(p.foto), k = Math.min(80 / f.width, 42 / f.height); doc.addImage(p.foto, f.fileType, c.cell.x + 2, c.cell.y + (c.cell.height - f.height * k) / 2, f.width * k, f.height * k); }, columnStyles: { 1: { cellWidth: 42 }, 2: { cellWidth: 42, fontStyle: 'bold' } } });
      y = doc.lastAutoTable.finalY + 7;
    }
  }
  if (partes.relatorio) {
    const { mes, com } = partes.relatorio, a = relatorio(db, mes), b = com && relatorio(db, com), nm = (m) => maiuscula(dt(`${m}-15`, { month: 'long', year: 'numeric' })), v = (x, d) => (d ? fmt.R(x) : fmt.N(x)), nomeP = (id) => t(db.produtos.find((p) => p.id === id)?.nome || 'Produto');
    let y = folha(b ? 'Relatório comparativo' : 'Relatório do mês', 'portrait');
    for (const [titulo, linhas] of LINHAS) {
      tabela({ startY: y, pageBreak: 'avoid', head: [[titulo, nm(mes), ...(b ? [nm(com), 'Diferença'] : [])]], body: linhas.map(([r, k, d]) => [r, t(v(a[k], d)), ...(b ? [t(v(b[k], d)), t(`${a[k] - b[k] > 0.005 ? '+' : ''}${v(a[k] - b[k], d)}`)] : [])]), styles: { fontSize: 10.5, cellPadding: 1.9 }, columnStyles: { 1: { halign: 'right', cellWidth: 38 }, 2: { halign: 'right', cellWidth: 38 }, 3: { halign: 'right', cellWidth: 34 } } });
      y = doc.lastAutoTable.finalY + 5;
    }
    if (a.incompletos) { doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...TINTA); doc.text(doc.splitTextToSize(`Atenção: ${a.incompletos} ${a.incompletos > 1 ? 'pedidos entregues estão' : 'pedido entregue está'} sem o custo completo em ${nm(mes)}, então o lucro real é menor.`, 186), M, y); y += 9; }
    if (a.producao.length) { tabela({ startY: y, head: [[`Produzido em ${nm(mes)}`, 'Quantidade', 'Vendas entregues', 'Lucro']], body: a.producao.map((x) => { const f = a.produtos.find((k) => k.produto === x.produto), p = db.produtos.find((k) => k.id === x.produto); return [nomeP(x.produto), `${fmt.N(x.qtd)} ${t(p?.un)}${x.qtd >= 2 && p?.un !== 'kg' ? 's' : ''}`, f ? t(fmt.R(f.vendas)) : '-', f ? t(fmt.R(f.lucro)) : '-']; }), styles: { fontSize: 10.5, cellPadding: 1.9 } }); y = doc.lastAutoTable.finalY + 5; }
    if (a.entregues.length) tabela({ startY: y, head: [[`Entregas de ${nm(mes)}`, 'Cliente', 'Pedido', 'Valor']], body: a.entregues.map((p) => [curta(p.entregueEm), t(p.cliente) || (p.balcao ? 'Pronta entrega' : 'Sem nome'), itens(p), t(fmt.R(p.itens.reduce((s, i) => s + i.qtd * i.preco, 0)))]), styles: { fontSize: 10.5, cellPadding: 1.9 }, columnStyles: { 3: { halign: 'right', cellWidth: 30 } } });
    const g = partes.relatorio.graf;
    if (g) {
      y = folha('Gráficos', 'portrait') + 2;
      for (const x of g.meses) { pdfMeses(doc, { x: M, y, larg: 186, alt: 56, tinta: TINTA, ...x, titulo: t(x.titulo), curto: (v) => t(x.curto(v)) }); y += 62; }
      ['custos', 'vendas', 'contas', 'compras', 'clientes', 'lucro'].slice(0, g.meses.length > 1 ? 4 : 6).forEach((d, i) => pdfPizza(doc, { x: M + (i % 2) * 96, y: y + Math.floor(i / 2) * 58, larg: 90, titulo: `${t(DIVISAO[d])}`, partes: partesMes(db, mes, d).map((p) => ({ ...p, nome: t(p.nome) })), valor: (v) => t(fmt.R(v)), tinta: TINTA }));
      if (g.precos.length > 1) {
        const e = evolucao(db, g.precos), mc = g.precos.map((m) => maiuscula(dt(`${m}-15`, { month: 'short', year: '2-digit' }).replace('.', '').replace(' de ', '/'))), pct = (x) => (x == null ? '-' : Math.abs(x) < 0.05 ? 'igual' : `${x > 0 ? '+' : ''}${fmt.N(Math.round(x * 10) / 10)}%`), val = (x) => (x == null ? '-' : t(fmt.R(x)));
        const alta = (c, n) => { if (c.section === 'body' && c.column.index === n && String(c.cell.raw).startsWith('+')) { c.cell.styles.textColor = cor; c.cell.styles.fontStyle = 'bold'; } };
        y = folha('Preços e custos', 'portrait');
        if (e.produtos.length) { tabela({ startY: y, head: [['Custo de cada produto', ...mc, 'Mudou', 'Vende por', 'Sugerido']], body: e.produtos.map((x) => { const p = db.produtos.find((q) => q.id === x.id), c = custoProduto(db, p); return [`${t(x.nome)} (${t(x.un)})`, ...x.custo.map(val), pct(x.dif), val(p.preco || null), c.semPreco.length ? '-' : val(c.sugerido)]; }), styles: { fontSize: mc.length > 3 ? 8.5 : 10, cellPadding: 1.8 }, didParseCell: (c) => alta(c, mc.length + 1) }); y = doc.lastAutoTable.finalY + 6; }
        tabela({ startY: y, head: [['Preço de cada item', ...mc, 'Mudou']], body: e.itens.map((x) => [`${t(x.nome)} (${x.un})`, ...x.v.map(val), pct(x.dif)]), styles: { fontSize: mc.length > 3 ? 8.5 : 10, cellPadding: 1.5 }, didParseCell: (c) => alta(c, mc.length + 1) });
        let f = doc.lastAutoTable.finalY + 6; if (f > 272) { doc.addPage('a4', 'portrait'); feitas.add(doc.getNumberOfPages()); emoldurar(); f = 18; }
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...TINTA); doc.text(doc.splitTextToSize('O custo usa a receita de hoje com os preços e as contas de cada mês, e inclui o seu tempo. Em mês sem compra, vale o último preço pago; antes da primeira compra, o custo usa o primeiro.', 186), M, f);
      }
    }
  }
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); const { width: w, height: a } = { width: doc.internal.pageSize.getWidth(), height: doc.internal.pageSize.getHeight() }; doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(120); doc.text(`Página ${i} de ${n}`, w - M, a - 9.6, { align: 'right' }); }
  return doc;
}
