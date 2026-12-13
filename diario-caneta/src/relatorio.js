// Relatório em PDF, tamanho A4, para imprimir e entregar ao médico.
import { fmtN, num, shortMed, LV, EVENT_TYPES, ALERTS, MOOD, APPETITE, ENERGY, ageFrom } from './dados.js';
import { SITES, REGIONS, siteName } from './mapa.js';

const TEAL = [29, 63, 148], CORAL = [214, 64, 52], INK = [14, 27, 61], MUTE = [83, 97, 138], LINE = [212, 220, 235], SAND = [236, 241, 250];
const fd = (x) => new Date(x).toLocaleDateString('pt-BR');
const hm = (iso) => iso.slice(11, 16);
const sgn = (v, d = 1) => (v > 0 ? '+' : '') + fmtN(v, d);

// lib: {jsPDF, autoTable(doc, opts)}; d: reportData(); ctx: {name, questions, profile, freq, mapImage}
export function buildPdf(lib, d, ctx) {
  const doc = new lib.jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, M = 15, BOTTOM = 280;
  const AT = (o) => lib.autoTable(doc, o);
  const p = ctx.profile || {};
  let y;
  const need = (h) => { if (y + h > BOTTOM) { doc.addPage(); y = 22; } };
  const title = (t, h = 14) => { need(h + 10); doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...TEAL); doc.text(t, M, y); y += 3.5; };
  const tbl = {
    theme: 'grid', margin: { left: M, right: M, top: 22, bottom: 18 },
    styles: { fontSize: 8.5, cellPadding: 1.6, textColor: INK, lineColor: LINE, lineWidth: 0.2, overflow: 'linebreak' },
    headStyles: { fillColor: TEAL, textColor: 255, fontStyle: 'bold' },
  };
  const table = (o) => { AT({ ...tbl, startY: y, ...o }); y = doc.lastAutoTable.finalY + 8; };
  const text = (t, size = 9.5, color = INK) => { doc.setFont('helvetica', 'normal'); doc.setFontSize(size); doc.setTextColor(...color); doc.splitTextToSize(t, W - 2 * M).forEach((l) => { need(5); doc.text(l, M, y); y += 4.6; }); };

  // Capa
  doc.setFillColor(...TEAL); doc.rect(0, 0, W, 30, 'F');
  if (ctx.logo) { doc.addImage(ctx.logo, 'PNG', W - M - 21, 4.5, 21, 21); }
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.text('Relatório de acompanhamento do tratamento', M, 13);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
  const age = ageFrom(p.birth);
  doc.text(`Paciente: ${ctx.name || '________________________________'}${age !== null ? `, ${age} anos` : ''}${p.sex && p.sex !== 'Prefiro não dizer' ? `, ${p.sex.toLowerCase()}` : ''}`, M, 20.5);
  doc.text(`Período: ${fd(d.from)} a ${fd(d.to)}     Gerado em ${fd(new Date())}`, M, 26);
  y = 40;

  title('Dados do tratamento');
  const kv = [
    ['Data de nascimento', p.birth ? `${fd(`${p.birth}T12:00`)}${age !== null ? ` (${age} anos)` : ''}` : '—'],
    ['Sexo', p.sex || '—'],
    ['Objetivo do tratamento', (p.reason || []).join(', ') || '—'],
    ['Início do tratamento', p.startDate ? fd(`${p.startDate}T12:00`) : d.firstDose ? `${fd(d.firstDose.at)} (1ª aplicação registrada)` : '—'],
    ['Tempo de tratamento', d.weeksOnTreatment !== null ? `${d.weeksOnTreatment} semanas` : '—'],
    ['Medicamento e dose atual', d.cur ? `${d.cur.med}, ${fmtN(d.cur.dose)} mg` : '—'],
    ['Frequência prevista', ctx.freq === 1 ? 'diária' : `a cada ${ctx.freq} dias`],
    ['Altura', num(p.height) ? `${fmtN(num(p.height))} cm` : '—'],
    ['Peso inicial / atual', d.startW !== null ? `${fmtN(d.startW)} kg / ${d.curW !== null ? fmtN(d.curW) + ' kg' : '—'}` : '—'],
    ['Variação de peso desde o início', d.lossKg !== null ? `${sgn(d.lossKg)} kg (${sgn(d.lossPct)}%)` : '—'],
    ['IMC inicial / atual', d.bmiStart ? `${fmtN(d.bmiStart, 1)} / ${d.bmiNow ? fmtN(d.bmiNow, 1) : '—'}` : 'informe a altura no app'],
    ['Cintura no período', d.waist.length ? `${fmtN(num(d.waist[0].waist))} cm em ${fd(d.waist[0].at)} / ${fmtN(num(d.waist[d.waist.length - 1].waist))} cm em ${fd(d.waist[d.waist.length - 1].at)}` : '—'],
    ['Meta de peso', num(p.goal) ? `${fmtN(num(p.goal))} kg` : '—'],
    ['Médico responsável', p.doctor || '—'],
    ['Outros medicamentos', p.otherMeds || '—'],
    ['Condições de saúde e alergias', p.conditions || '—'],
  ];
  table({ body: kv, theme: 'plain', styles: { ...tbl.styles, lineWidth: 0 }, columnStyles: { 0: { cellWidth: 58, textColor: MUTE }, 1: { fontStyle: 'bold' } },
    didDrawCell: (h) => { if (h.column.index === 0) { doc.setDrawColor(...LINE); doc.line(M, h.cell.y + h.cell.height, W - M, h.cell.y + h.cell.height); } } });

  // Números do período
  need(26);
  const boxes = [
    ['Aplicações no período', String(d.ds.length)],
    ['Aplicações no prazo', d.onTime !== null ? `${Math.round(d.onTime * 100)}%` : '—'],
    ['Intervalo médio', d.avg !== null ? `${fmtN(d.avg, 1)} dias` : '—'],
    ['Com atraso', String(d.late)],
    ['Sinais de alerta', String(d.alerts.length)],
  ];
  const bw = (W - 2 * M - 4 * 3) / 5;
  boxes.forEach(([k, v], i) => {
    const x = M + i * (bw + 3), alert = i === 4 && d.alerts.length;
    doc.setFillColor(...(alert ? [253, 228, 225] : SAND)); doc.roundedRect(x, y, bw, 18, 2, 2, 'F');
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...MUTE); doc.text(k, x + 2.5, y + 5.5);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(...(alert ? CORAL : INK)); doc.text(v, x + 2.5, y + 13.5);
  });
  y += 26;

  if (d.alerts.length) {
    title('Sinais de alerta registrados');
    table({ head: [['Data', 'Sinal', 'Intensidade', 'Observações']], headStyles: { ...tbl.headStyles, fillColor: CORAL },
      body: d.alerts.flatMap((e) => Object.entries(e.symptoms).filter(([k, l]) => l && ALERTS.includes(k)).map(([k, l]) => [`${fd(e.at)} ${hm(e.at)}`, k, LV[l], e.notes || ''])),
      columnStyles: { 0: { cellWidth: 26 }, 2: { cellWidth: 22 } } });
  }

  title('Evolução da dose');
  const prescr = d.events.filter((e) => e.evType === 'prescricao');
  table({ head: [['Desde', 'Medicamento', 'Dose']], body: d.changes.length ? d.changes.map((e) => [fd(e.at), e.med, `${fmtN(e.dose)} mg`]) : [['—', 'Nenhuma aplicação registrada', '—']], columnStyles: { 0: { cellWidth: 26 }, 2: { cellWidth: 24 } } });
  if (prescr.length) { text(`Mudanças indicadas pelo médico: ${prescr.map((e) => `${fd(e.at)}: ${e.notes || 'sem detalhes'}`).join('; ')}.`, 8.5, MUTE); y += 3; }

  if (d.w.length > 1 || d.waist.length > 1) {
    title('Peso e cintura');
    need(52);
    const series = [[d.w.map((e) => [new Date(e.at).getTime(), num(e.weight)]), CORAL, 'peso (kg)'], [d.waist.map((e) => [new Date(e.at).getTime(), num(e.waist)]), TEAL, 'cintura (cm)']].filter((s) => s[0].length > 1);
    const ts = series.flatMap((s) => s[0].map((v) => v[0])), t0 = Math.min(...ts), t1 = Math.max(...ts);
    const cw = (W - 2 * M - 8) / series.length;
    series.forEach(([pts, color, label], i) => {
      const cx = M + i * (cw + 8), cy = y + 3, ch = 36, vs = pts.map((v) => v[1]), v0 = Math.min(...vs) - 0.5, v1 = Math.max(...vs) + 0.5;
      const px = (t) => cx + 12 + (t1 > t0 ? (t - t0) / (t1 - t0) : 0.5) * (cw - 16), py = (v) => cy + ch - ((v - v0) / (v1 - v0)) * ch;
      doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(cx + 10, cy, cx + 10, cy + ch); doc.line(cx + 10, cy + ch, cx + cw, cy + ch);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...MUTE);
      doc.text(fmtN(Math.max(...vs), 1), cx + 8.5, py(Math.max(...vs)) + 1, { align: 'right' }); doc.text(fmtN(Math.min(...vs), 1), cx + 8.5, py(Math.min(...vs)) + 1, { align: 'right' });
      doc.text(label, cx + 12, cy - 1);
      doc.setDrawColor(...color); doc.setLineWidth(0.6);
      for (let k = 1; k < pts.length; k++) doc.line(px(pts[k - 1][0]), py(pts[k - 1][1]), px(pts[k][0]), py(pts[k][1]));
      doc.setFillColor(...color); pts.forEach(([t, v]) => doc.circle(px(t), py(v), 0.8, 'F'));
      doc.text(fd(t0), cx + 12, cy + ch + 4); doc.text(fd(t1), cx + cw, cy + ch + 4, { align: 'right' });
    });
    y += 50;
  }

  if (d.weekly.length) {
    title('Resumo semanal');
    const avg = (v, dd = 1) => (v === null ? '' : fmtN(v, dd));
    table({ head: [['Semana de', 'Dose', 'Local da aplicação', 'Peso', 'Cintura', 'Humor', 'Fome', 'Energia', 'Refei- ções', 'Água', 'Principais sintomas']],
      body: d.weekly.map((w) => [fd(`${w.start}T12:00`), w.dose, w.sites.map(siteName).join('\n'), avg(w.weight), avg(w.waist), avg(w.mood), avg(w.appetite), avg(w.energy), avg(w.meals), avg(w.water, 0), w.symptoms.join(', ')]),
      styles: { ...tbl.styles, fontSize: 7, cellPadding: 1.3 }, columnStyles: { 0: { cellWidth: 15 }, 1: { cellWidth: 20 }, 2: { cellWidth: 30 }, 3: { cellWidth: 11 }, 4: { cellWidth: 11 }, 5: { cellWidth: 11 }, 6: { cellWidth: 10 }, 7: { cellWidth: 11 }, 8: { cellWidth: 11 }, 9: { cellWidth: 9 } } });
    text('Humor, fome e energia: média da escala de 1 a 5 (1 = muito baixo, 5 = muito alto). Refeições por dia. Água em copos de 250 ml por dia.', 7.5, MUTE); y += 3;
  }

  const r = d.routine;
  if (r && r.days) {
    title('Rotina alimentar e bem-estar');
    text(`Perguntas do dia respondidas em ${r.days} de ${r.periodDays} dias do período.`, 9, MUTE); y += 1;
    const m = (v, labels) => (v === null ? '—' : `${fmtN(v, 1)} (${labels[Math.round(v)] || ''})`);
    table({ body: [
      ['Humor médio', m(r.mood, MOOD)], ['Fome média', m(r.appetite, APPETITE)], ['Energia média', m(r.energy, ENERGY)],
      ['Refeições por dia', r.meals === null ? '—' : fmtN(r.meals, 1)], ['Água por dia', r.water === null ? '—' : `${fmtN(r.water, 1)} copos (cerca de ${fmtN(r.water * 0.25, 1)} litros)`],
      ['Intestino funcionou', r.bowelAns ? `${r.bowelYes} de ${r.bowelAns} dias respondidos` : '—'],
      ['Como foi a fome', r.appetiteDist.filter(([, n]) => n).map(([l, n]) => `${l}: ${n} dia${n > 1 ? 's' : ''}`).join('; ') || '—'],
      ['Como comeu', r.foodQ.map(([l, n]) => `${l}: ${n}`).join('; ') || '—'],
      ['O que mais comeu', r.foods.map(([l, n]) => `${l}: ${n}`).join('; ') || '—'],
    ], theme: 'plain', styles: { ...tbl.styles, lineWidth: 0 }, columnStyles: { 0: { cellWidth: 44, textColor: MUTE }, 1: { fontStyle: 'bold' } },
      didDrawCell: (h) => { if (h.column.index === 0) { doc.setDrawColor(...LINE); doc.line(M, h.cell.y + h.cell.height, W - M, h.cell.y + h.cell.height); } } });
  }

  title('Sintomas');
  const sy = Object.entries(d.sym).sort((a, b) => (b[1].alert - a[1].alert) || (b[1].n - a[1].n));
  table({ head: [['Sintoma', 'Vezes', 'Leve', 'Moderado', 'Forte', 'Último registro']],
    body: sy.length ? sy.map(([k, s]) => [k + (s.alert ? ' (alerta)' : ''), s.n, s.l[1], s.l[2], s.l[3], fd(s.last)]) : [['Nenhum sintoma anotado', '', '', '', '', '']],
    columnStyles: { 1: { halign: 'center', cellWidth: 16 }, 2: { halign: 'center', cellWidth: 16 }, 3: { halign: 'center', cellWidth: 20 }, 4: { halign: 'center', cellWidth: 16 }, 5: { cellWidth: 28 } },
    didParseCell: (h) => { if (h.section === 'body' && sy[h.row.index]?.[1].alert) h.cell.styles.textColor = CORAL; } });

  title('Locais de aplicação', 110);
  if (ctx.mapImage) { const iw = 120, ih = iw * ctx.mapImage.ratio; need(ih + 6); doc.addImage(ctx.mapImage.data, 'JPEG', (W - iw) / 2, y, iw, ih); y += ih + 3; }
  const byRegion = REGIONS.map((g) => [g, SITES.filter((s) => s.r === g.id && d.sites[s.id])]).filter(([, s]) => s.length);
  table({ head: [['Região', 'Local', 'Aplicações', 'Última']],
    body: byRegion.length ? byRegion.flatMap(([g, ss]) => ss.map((s) => [g.n, s.n, d.sites[s.id], fd(d.ds.filter((e) => e.site === s.id).pop().at)])) : [['—', 'Nenhum local registrado', '', '']],
    columnStyles: { 0: { cellWidth: 42 }, 2: { halign: 'center', cellWidth: 22 }, 3: { cellWidth: 24 } } });

  if (d.measures.length) {
    title('Pressão arterial e glicemia');
    table({ head: [['Data', 'Pressão (mmHg)', 'Glicemia (mg/dL)']], body: d.measures.map((e) => [`${fd(e.at)} ${hm(e.at)}`, num(e.bpS) !== null ? `${fmtN(num(e.bpS))} x ${fmtN(num(e.bpD)) || '?'}` : '', num(e.glucose) !== null ? fmtN(num(e.glucose)) : '']) });
  }

  if (d.events.length) {
    title('Consultas, exames e orientações');
    table({ head: [['Data', 'Tipo', 'Descrição']], body: d.events.map((e) => [fd(e.at), EVENT_TYPES[e.evType] || 'Outro', [e.title, e.notes].filter(Boolean).join(': ')]), columnStyles: { 0: { cellWidth: 24 }, 1: { cellWidth: 44 } } });
  }

  title('Registro completo do período');
  const lbl = { mood: MOOD, appetite: APPETITE, energy: ENERGY };
  const extra = (e) => [
    ...[['mood', 'humor'], ['appetite', 'fome'], ['energy', 'energia']].filter(([k]) => num(e[k]) !== null).map(([k, l]) => `${l}: ${lbl[k][Math.round(num(e[k]))]}`),
    ...[['meals', 'refeições', ''], ['water', 'água', 'copos'], ['waist', 'cintura', 'cm'], ['sleep', 'sono', 'h'], ['activity', 'atividade', 'min']].filter(([k]) => num(e[k]) !== null).map(([k, l, u]) => `${l} ${fmtN(num(e[k]))}${u ? ' ' + u : ''}`),
    e.bowel === 'sim' ? 'intestino funcionou' : e.bowel === 'nao' ? 'intestino não funcionou' : '',
  ].filter(Boolean).join(', ');
  const food = (e) => [...(e.foodQ || []), ...(e.foods || []).map((f) => f.split(' (')[0])].join(', ');
  table({ head: [['Data', 'Tipo', 'Aplicação', 'Sintomas', 'Peso, medidas e rotina', 'Alimentação e observações']],
    body: d.list.map((e) => [`${fd(e.at)}\n${hm(e.at)}`, e.kind === 'dose' ? 'Aplicação' : e.kind === 'event' ? (EVENT_TYPES[e.evType] || 'Evento') : 'Diário',
      e.kind === 'dose' ? `${shortMed(e.med)} ${fmtN(e.dose)} mg\n${siteName(e.site)}${e.lot ? `\nlote ${e.lot}` : ''}` : '',
      Object.entries(e.symptoms || {}).filter(([, l]) => l).map(([k, l]) => `${k} (${LV[l]})`).join('\n'),
      [num(e.weight) !== null ? `${fmtN(num(e.weight))} kg` : '', extra(e)].filter(Boolean).join('\n'),
      [e.title, food(e), e.notes].filter(Boolean).join('\n')]),
    styles: { ...tbl.styles, fontSize: 7.3 }, columnStyles: { 0: { cellWidth: 16 }, 1: { cellWidth: 16 }, 2: { cellWidth: 32 }, 3: { cellWidth: 32 }, 4: { cellWidth: 36 } } });

  if (ctx.questions) { title('Dúvidas do paciente para a consulta'); text(ctx.questions); y += 4; }

  // Espaço para o médico escrever na via impressa.
  title('Anotações do médico', 70);
  doc.setDrawColor(...LINE); doc.setLineWidth(0.3);
  for (let i = 0; i < 9; i++) { y += 7; doc.line(M, y, W - M, y); }
  y += 14; doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...MUTE);
  doc.text('Data: ____/____/________', M, y); doc.text('Assinatura e carimbo: ________________________________', W - M, y, { align: 'right' });

  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    if (i > 1) {
      doc.setFillColor(...TEAL); doc.rect(0, 0, W, 12, 'F');
      if (ctx.logo) doc.addImage(ctx.logo, 'PNG', M, 2.5, 7, 7);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(255);
      doc.text(`Relatório de acompanhamento${ctx.name ? '  ·  ' + ctx.name : ''}`, ctx.logo ? M + 9.5 : M, 8);
      doc.setFont('helvetica', 'normal'); doc.text(`${fd(d.from)} a ${fd(d.to)}`, W - M, 8, { align: 'right' });
    }
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...MUTE);
    doc.text('Informações registradas pelo próprio paciente no Diário da caneta. Não substituem a avaliação médica.', M, 290);
    doc.text(`Página ${i} de ${n}`, W - M, 290, { align: 'right' });
  }
  return doc;
}
