// Lembretes de aplicação e de registro, em formato de agenda (.ics) ou de eventos do Google Agenda. Só funções puras.
import { DAY, pad, fmtN, shortMed } from './dados.js';

const WD = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
export const at = (d, hm) => { const [h, m] = (hm || '09:00').split(':').map(Number); const x = new Date(d); x.setHours(h, m, 0, 0); return x; };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

// rem: {day, time, before, cOn, cTime, cWhen}; freq em dias (1, 7 ou 14); lastDose: registro mais recente ou null.
export function firstDose(rem, freq, lastDose, now = new Date()) {
  if (freq === 1) { const x = at(now, rem.time); return x > now ? x : addDays(x, 1); }
  if (freq === 14 && lastDose) { let x = at(addDays(new Date(lastDose.at), 14), rem.time); while (x <= now) x = addDays(x, 14); return x; }
  const x = at(addDays(now, (rem.day - now.getDay() + 7) % 7), rem.time);
  return x > now ? x : addDays(x, 7);
}
export const ruleFor = (d, freq) => (freq === 1 ? 'FREQ=DAILY' : `FREQ=WEEKLY;${freq === 14 ? 'INTERVAL=2;' : ''}BYDAY=${WD[d.getDay()]}`);

export function plan(rem, freq, lastDose, now = new Date()) {
  const s = firstDose(rem, freq, lastDose, now);
  const what = lastDose ? ` · ${shortMed(lastDose.med)} ${fmtN(lastDose.dose)} mg` : '';
  const ev = [{ title: `Aplicar a caneta${what}`, start: s, dur: 15, rule: ruleFor(s, freq), alarm: rem.before,
    text: 'Hora da aplicação. Depois registre no Diário da caneta a dose, o local e como você está.' }];
  if (rem.cOn) {
    if (rem.cWhen === 'after' && freq !== 1) {
      for (let k = 1; k <= 3; k++) {
        const t = at(addDays(s, k), rem.cTime);
        ev.push({ title: 'Diário: como você está?', start: t, dur: 5, rule: ruleFor(t, freq), alarm: 0, text: `${k}º dia após a aplicação. Registre sintomas, peso e observações no Diário da caneta.` });
      }
    } else {
      let t = at(now, rem.cTime);
      if (t <= now) t = new Date(t.getTime() + DAY);
      ev.push({ title: 'Diário: como você está hoje?', start: t, dur: 5, rule: 'FREQ=DAILY', alarm: 0, text: 'Registre sintomas, peso e observações no Diário da caneta.' });
    }
  }
  return ev;
}

const icsDate = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const icsText = (s) => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');

export function ics(ev, now = new Date(), uid = () => Math.random().toString(36).slice(2)) {
  const stamp = now.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Diario da caneta//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    ...ev.flatMap((e, i) => ['BEGIN:VEVENT', `UID:${uid()}-${i}@diario-caneta`, `DTSTAMP:${stamp}`, `DTSTART:${icsDate(e.start)}`, `DURATION:PT${e.dur}M`, `RRULE:${e.rule}`,
      `SUMMARY:${icsText(e.title)}`, `DESCRIPTION:${icsText(e.text)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(e.title)}`, `TRIGGER:-PT${e.alarm}M`, 'END:VALARM', 'END:VEVENT']),
    'END:VCALENDAR'].join('\r\n') + '\r\n';
}
