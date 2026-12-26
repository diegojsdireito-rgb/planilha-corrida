// Avisos: o que lembrar, quando, e o arquivo de agenda com alarme. Só funções puras.
// Com o app fechado, um site sem servidor não mostra pop-up. Por isso os mesmos avisos vão para a agenda do celular.
import { agenda, necessidade, minutosDe, iso, somaDias } from './motor.js';

export const PADRAO = { amanha: true, horaAmanha: '20:00', tarefas: true, antesTarefa: 60, pedidos: true, antesPedido: 120, estoque: true, diaEstoque: 1, horaEstoque: '09:00' };
export const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const SEM_HORA = '08:00'; // tarefa sem horário avisa de manhã

const local = (d, h) => new Date(`${d}T${h}`);
const n = (q, um, mais) => (q ? `${q} ${q > 1 ? mais : um}` : '');
const junta = (l) => l.filter(Boolean).join(', ');

// Compromissos de um dia, com início, duração em minutos e quantos minutos antes avisar (null = sem alarme).
export function compromissos(db, conf, dia, fmt) {
  const l = [], d = agenda(db, dia, dia)[0] || { produzir: [], entregar: [], tarefas: [] };
  for (const t of d.tarefas) if (!t.feita) {
    const falta = t.tipo === 'mercado' && t.cobrir ? necessidade(db, iso(new Date()), t.cobrir).filter((x) => x.comprar > 0) : [];
    l.push({ id: `tarefa-${t.id}`, inicio: local(dia, t.hora || SEM_HORA), dura: 60, antes: conf.tarefas ? (t.hora ? conf.antesTarefa : 0) : null, titulo: t.titulo, texto: [falta.length ? `Comprar: ${falta.map((x) => `${x.insumo.nome.toLowerCase()} ${fmt.Q(x.comprar, x.insumo.un)}`).join(', ')}` : '', t.obs].filter(Boolean).join('\n') });
  }
  for (const p of d.produzir) l.push({ id: `fazer-${p.id}`, inicio: local(dia, p.horaProduzir || SEM_HORA), dura: Math.max(15, Math.round(minutosDe(db, p.itens))), antes: conf.pedidos ? (p.horaProduzir ? conf.antesPedido : 0) : null, titulo: `Fazer ${fmt.nomes(p)}`, texto: `${p.plano ? 'Para vender, sem encomenda' : `Para ${p.cliente || 'cliente sem nome'}, entrega em ${p.entrega.slice(8, 10)}/${p.entrega.slice(5, 7)} às ${p.entrega.slice(11, 16)}`}${p.obs ? `\n${p.obs}` : ''}` });
  for (const p of d.entregar) if (p.status !== 'entregue') l.push({ id: `entregar-${p.id}`, inicio: local(dia, p.entrega.slice(11, 16)), dura: 30, antes: conf.pedidos ? conf.antesPedido : null, titulo: `Entregar para ${p.cliente || 'cliente sem nome'}`, texto: `${fmt.nomes(p)}${p.obs ? `\n${p.obs}` : ''}` });
  if (conf.amanha) {
    const a = agenda(db, somaDias(dia, 1), somaDias(dia, 1))[0], tf = a?.tarefas.filter((t) => !t.feita) || [], en = a?.entregar.filter((p) => p.status !== 'entregue') || [];
    if (a && (tf.length || en.length || a.produzir.length)) l.push({ id: `amanha-${dia}`, inicio: local(dia, conf.horaAmanha), dura: 10, antes: 0, titulo: `Amanhã: ${junta([n(a.produzir.length, 'produção', 'produções'), n(en.length, 'entrega', 'entregas'), n(tf.length, 'tarefa', 'tarefas')])}`, texto: [...tf.map((t) => `${t.hora ? `${t.hora} ` : ''}${t.titulo}`), ...a.produzir.map((p) => `Fazer ${fmt.nomes(p)}`), ...en.map((p) => `${p.entrega.slice(11, 16)} Entregar para ${p.cliente || 'sem nome'}`)].join('\n') });
  }
  if (conf.estoque && local(dia, '12:00').getDay() === +conf.diaEstoque) {
    const f = necessidade(db, iso(new Date()), somaDias(dia, 7)).filter((x) => x.comprar > 0);
    l.push({ id: `estoque-${dia}`, inicio: local(dia, conf.horaEstoque), dura: 15, antes: 0, titulo: 'Conferir o estoque', texto: f.length ? `Falta para os próximos pedidos: ${f.map((x) => x.insumo.nome.toLowerCase()).join(', ')}` : 'Conte o que tem e acerte no app o que estiver diferente.' });
  }
  return l;
}

// Pop-ups que deveriam ter aparecido depois de `de` e até `ate`. Mudou o horário, muda o id, e avisa de novo.
export function popups(db, conf, de, ate, fmt) {
  const l = [];
  // Um aviso pode sair na véspera do compromisso: olha até dois dias à frente.
  for (let d = iso(de), fim = somaDias(iso(ate), 2); d <= fim; d = somaDias(d, 1)) for (const c of compromissos(db, conf, d, fmt)) {
    if (c.antes === null) continue;
    const hora = new Date(c.inicio - c.antes * 6e4);
    if (hora > de && hora <= ate) l.push({ id: `${c.id}@${+hora}`, hora, titulo: c.titulo, texto: c.texto });
  }
  return l.sort((a, b) => a.hora - b.hora);
}

// ---------- Agenda do celular ----------
const utc = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
const esc = (s) => String(s).replace(/\r/g, '').replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
// A norma pede linhas de até 75 bytes; as seguintes começam com espaço.
function dobra(l) {
  const cod = new TextEncoder(), r = [];
  let a = '', b = 0;
  for (const c of l) { const t = cod.encode(c).length; if (b + t > 74) { r.push(a); a = ' '; b = 1; } a += c; b += t; }
  return [...r, a].join('\r\n');
}
export function eventos(db, conf, hoje, dias, fmt) {
  const l = [], agora = new Date();
  for (let k = 0; k < dias; k++) l.push(...compromissos(db, conf, somaDias(hoje, k), fmt));
  return l.filter((c) => c.inicio > agora);
}
export function ics(l, nome, agora = new Date()) {
  const s = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Caderno da confeitaria//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${esc(nome)}`];
  for (const c of l) {
    s.push('BEGIN:VEVENT', `UID:${c.id}@caderno-confeitaria`, `DTSTAMP:${utc(agora)}`, `SEQUENCE:${Math.floor(agora / 6e4) % 1e9}`, `DTSTART:${utc(c.inicio)}`, `DTEND:${utc(new Date(+c.inicio + c.dura * 6e4))}`, `SUMMARY:${esc(c.titulo)}`);
    if (c.texto) s.push(`DESCRIPTION:${esc(c.texto)}`);
    if (c.antes !== null) s.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(c.titulo)}`, `TRIGGER:-PT${c.antes}M`, 'END:VALARM');
    s.push('END:VEVENT');
  }
  return `${[...s, 'END:VCALENDAR'].map(dobra).join('\r\n')}\r\n`;
}
// Abre o Google Agenda com o compromisso preenchido; a pessoa só confirma.
export const linkGoogle = (c) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: c.titulo, dates: `${utc(c.inicio)}/${utc(new Date(+c.inicio + c.dura * 6e4))}`, details: c.texto })}`;
