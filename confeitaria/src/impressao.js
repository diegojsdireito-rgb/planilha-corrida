// PDF para o mural, em A4: agenda do período, ingredientes que serão gastos e receitas já multiplicadas.
import { agenda, necessidade, producao, minutosDe, somaDias, dataDe, iso, etapasDe, EQUIP, semReceita, contatoDe, relatorio, LINHAS } from './motor.js';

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

// lib: { jsPDF, autoTable(doc, opções) }; op: { tipo, de, ate, partes: { agenda, ingredientes, receitas } }; fmt: { Q, N, nomes, horas }
export function montarPdf(lib, db, { tipo, de, ate, partes }, fmt) {
  const paleta = CORES[db.marca.cor] || CORES.rosa, cor = rgb(paleta[2]), claro = rgb(paleta[4]), M = 12;
  const dias = agenda(db, de, ate), larga = partes.agenda && (tipo === 'semana' || tipo === 'mes');
  const doc = new lib.jsPDF({ unit: 'mm', format: 'a4', orientation: larga ? 'landscape' : 'portrait' });
  const dt = (d, o) => dataDe(d).toLocaleDateString('pt-BR', o);
  const curta = (d) => dt(d, { day: '2-digit', month: '2-digit' });
  const nome = db.marca.nome || 'Caderno da confeitaria';
  const per = tipo === 'dia' || de === ate ? maiuscula(dt(de, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) : tipo === 'mes' ? maiuscula(dt(de, { month: 'long', year: 'numeric' })) : `De ${curta(de)} a ${dt(ate, { day: '2-digit', month: '2-digit', year: 'numeric' })}`;
  let primeira = true;

  function folha(titulo, orient) {
    if (!primeira) doc.addPage('a4', orient);
    primeira = false;
    const W = doc.internal.pageSize.getWidth();
    doc.setFillColor(...claro); doc.rect(0, 0, W, 27, 'F');
    let x = M;
    if (db.marca.logo) {
      const p = doc.getImageProperties(db.marca.logo), k = Math.min(36 / p.width, 19 / p.height), w = p.width * k, a = p.height * k;
      doc.setFillColor(255); doc.roundedRect(M, 3, w + 2, 21, 2, 2, 'F');
      doc.addImage(db.marca.logo, 'PNG', M + 1, 3 + (21 - a) / 2, w, a);
      x += w + 7;
    }
    doc.setTextColor(...TINTA); doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
    doc.text(t([nome, db.marca.contato].filter(Boolean).join('  •  ')), x, 9);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.text(titulo, x, 17);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(12); doc.text(per, x, 23.5);
    return 33;
  }
  const quadro = (cell) => { const s = 4.2, { x, y, height } = cell; doc.setDrawColor(...TINTA); doc.setLineWidth(0.4); doc.rect(x + 2, y + (height - s) / 2, s, s); };
  const tabela = (o) => lib.autoTable(doc, {
    theme: 'grid', margin: { left: M, right: M, top: 14, bottom: 14 },
    ...o,
    styles: { font: 'helvetica', fontSize: 11.5, cellPadding: 2.4, textColor: TINTA, lineColor: LINHA, lineWidth: 0.25, overflow: 'linebreak', valign: 'middle', ...o.styles },
    headStyles: { fillColor: CLARO, textColor: TINTA, fontStyle: 'bold', ...o.headStyles },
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
        x.produzir.forEach((p) => l.push(`[  ] FAZER ${p.horaProduzir ? `${p.horaProduzir} ` : ''}${itens(p)} (${t(p.cliente) || 'sem nome'})${tipo === 'semana' ? obs(p) : ''}`));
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
      ...d.produzir.map((p) => [p.horaProduzir || '', 'Fazer', `${itens(p)}\nPara ${t(p.cliente) || 'sem nome'}, ${curta(p.entrega.slice(0, 10))} às ${p.entrega.slice(11, 16)}. ${fmt.horas(minutosDe(db, p.itens))} de trabalho${obs(p)}`]),
      ...d.entregar.filter((p) => p.status !== 'entregue').map((p) => [p.entrega.slice(11, 16), 'Entregar', `${t(p.cliente) || 'Sem nome'}${contatoDe(db, p) ? ` (${t(contatoDe(db, p))})` : ''}\n${itens(p)}`]),
    ].sort((a, b) => (a[0] || '00').localeCompare(b[0] || '00')) })).filter((x) => x.l.length);
    if (!vistos.length) { doc.setTextColor(...TINTA); doc.text('Nada marcado neste período.', M, y + 6); }
    for (const { d, l } of vistos) {
      if (y > 262) { doc.addPage('a4', 'portrait'); y = 14; }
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
    const semR = semReceita(db, db.pedidos.filter((p) => p.status === 'aberto' && p.produzir >= de && p.produzir <= ate).flatMap((p) => p.itens));
    let f = doc.lastAutoTable.finalY + 7;
    if (f > 280) { doc.addPage('a4', 'portrait'); f = 18; }
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...TINTA);
    doc.text(doc.splitTextToSize(`Conta só o que ainda vai ser produzido.${antes ? ' "Reservado antes" é o que pedidos anteriores a este período vão usar primeiro.' : ''} Estoque de ${new Date().toLocaleDateString('pt-BR')}.${semR.length ? ` Sem receita, fora da conta: ${semR.map((p) => t(p.nome)).join(', ')}.` : ''}`, 186), M, f);
  }

  if (partes.receitas) {
    let y = folha('Receitas do período', 'portrait');
    const l = producao(db, de, ate);
    if (!l.length) { doc.setTextColor(...TINTA); doc.text('Nenhuma produção em aberto neste período.', M, y + 6); }
    for (const { produto: p, qtd, receitas } of l) {
      if (y > 255) { doc.addPage('a4', 'portrait'); y = 14; }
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
    if (a.entregues.length) tabela({ startY: y, head: [[`Entregas de ${nm(mes)}`, 'Cliente', 'Pedido', 'Valor']], body: a.entregues.map((p) => [curta(p.entregueEm), t(p.cliente) || 'Sem nome', itens(p), t(fmt.R(p.itens.reduce((s, i) => s + i.qtd * i.preco, 0)))]), styles: { fontSize: 10.5, cellPadding: 1.9 }, columnStyles: { 3: { halign: 'right', cellWidth: 30 } } });
  }
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); const { width: w, height: a } = { width: doc.internal.pageSize.getWidth(), height: doc.internal.pageSize.getHeight() }; doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(120); doc.text(`Página ${i} de ${n}`, w - M, a - 5, { align: 'right' }); }
  return doc;
}
