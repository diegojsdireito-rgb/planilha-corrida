import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { SITES, REGIONS, siteById, suggest, siteStatus, toOverview } from '../diario-caneta/src/mapa.js';
import { backupText, parseBackup, mergeEntries, reportData, lastUseBySite, ageFrom } from '../diario-caneta/src/dados.js';
import { plan, ics, firstDose } from '../diario-caneta/src/lembretes.js';

test('mapa: ids únicos e os locais antigos continuam existindo', () => {
  assert.equal(new Set(SITES.map((s) => s.id)).size, SITES.length);
  for (const id of ['abd-sd', 'abd-se', 'abd-id', 'abd-ie', 'coxa-d', 'coxa-e', 'braco-d', 'braco-e']) assert.ok(siteById[id], id);
  assert.equal(SITES.filter((s) => s.r === 'abd').length, 12);
  for (const g of REGIONS) assert.ok(SITES.some((s) => s.r === g.id), g.id);
});

test('mapa: cada ponto cai dentro da mancha da sua região', () => {
  for (const s of SITES) {
    const z = REGIONS.find((g) => g.id === s.r).zone, [x, y] = toOverview(s);
    assert.ok(((x - z.cx) / z.rx) ** 2 + ((y - z.cy) / z.ry) ** 2 <= 1.05, s.id);
  }
});

test('mapa: sugestão troca de região e prefere ponto nunca usado', () => {
  const last = { 'abd-sd': '2026-12-06T09:00', 'coxa-d': '2026-11-29T09:00' };
  const s = suggest(last, 'abd-sd');
  assert.notEqual(siteById[s].r, 'abd');
  assert.equal(last[s], undefined);
  assert.ok(REGIONS.find((g) => g.id === siteById[s].r).bula, 'só sugere locais da bula');
});

test('mapa: situação do ponto (última, em repouso, disponível)', () => {
  const now = new Date('2026-12-13T12:00').getTime();
  const last = { a: '2026-12-06T09:00', b: '2026-11-01T09:00', c: '2026-12-10T09:00' };
  assert.equal(siteStatus('c', last, 'c', now, 28), 'last');
  assert.equal(siteStatus('a', last, 'c', now, 28), 'rest');
  assert.equal(siteStatus('b', last, 'c', now, 28), 'available');
  assert.equal(siteStatus('x', last, 'c', now, 28), 'available');
});

const E = [
  { id: '1', kind: 'dose', at: '2026-11-01T09:00', med: 'Semaglutida (Ozempic / Wegovy)', dose: 0.25, site: 'abd-sd', weight: 100, symptoms: { 'Náusea': 2 } },
  { id: '2', kind: 'dose', at: '2026-11-08T09:00', med: 'Semaglutida (Ozempic / Wegovy)', dose: 0.25, site: 'coxa-e-3', symptoms: {} },
  { id: '3', kind: 'diary', at: '2026-11-09T20:00', checkin: true, mood: 4, appetite: 2, meals: 3, water: 6, bowel: 'nao', foodQ: ['Comi pouco'], foods: ['Frutas'], symptoms: { 'Vômitos que não param': 3 } },
  { id: '4', kind: 'dose', at: '2026-11-17T09:00', med: 'Semaglutida (Ozempic / Wegovy)', dose: 0.5, site: 'braco-d', weight: 97, symptoms: {} },
  { id: '5', kind: 'event', at: '2026-11-17T15:00', evType: 'prescricao', title: 'Endócrino', notes: 'subir para 0,5' },
];

test('dados: relatório calcula atraso, perda de peso, alertas, locais por semana e rotina', () => {
  const d = reportData(E, { days: 0, freq: 7, profile: { height: '170' }, now: new Date('2026-11-20T12:00') });
  assert.equal(d.ds.length, 3);
  assert.equal(d.late, 1);
  assert.equal(d.lossKg, -3);
  assert.ok(Math.abs(d.lossPct + 3) < 1e-9);
  assert.equal(d.alerts.length, 1);
  assert.equal(d.changes.length, 2);
  assert.deepEqual(d.weekly.flatMap((w) => w.sites), ['abd-sd', 'coxa-e-3', 'braco-d']);
  assert.equal(d.routine.days, 1);
  assert.equal(d.routine.water, 6);
  assert.deepEqual(d.routine.foodQ, [['Comi pouco', 1]]);
  assert.equal(d.events.length, 1);
  assert.equal(lastUseBySite(E)['coxa-e-3'], '2026-11-08T09:00');
});

test('cópia: ida e volta, sem repetir registros e ficando com a versão editada por último', () => {
  const bk = parseBackup(backupText(E, { freq: 7, driveFolder: 'x' }));
  assert.equal(bk.entries.length, E.length);
  assert.equal(bk.settings.driveFolder, undefined);
  const mine = [{ ...E[0], notes: 'antigo', updated: 1 }];
  const r = mergeEntries(mine, [...bk.entries.map((e) => ({ ...e, updated: 2 }))]);
  assert.equal(r.list.length, E.length);
  assert.equal(r.novos, E.length - 1);
  assert.equal(r.atualizados, 1);
  assert.throws(() => parseBackup('{"app":"outro","entries":[]}'), /não é uma cópia/);
  assert.throws(() => parseBackup('xx'), /Não consegui ler/);
});

test('lembretes: próxima aplicação, repetição e alarme no arquivo de agenda', () => {
  const now = new Date('2026-12-13T10:00'); // domingo
  const rem = { day: 1, time: '09:00', before: 30, cOn: true, cTime: '20:00', cWhen: 'after' };
  assert.equal(firstDose(rem, 7, null, now).getDay(), 1);
  const ev = plan(rem, 7, null, now);
  assert.equal(ev.length, 4);
  const txt = ics(ev, now, () => 'u');
  assert.match(txt, /RRULE:FREQ=WEEKLY;BYDAY=MO/);
  assert.match(txt, /TRIGGER:-PT30M/);
  assert.ok(txt.includes('\r\n'));
  assert.equal((txt.match(/BEGIN:VEVENT/g) || []).length, 4);
});

const raiz = new URL('../diario-caneta/', import.meta.url).pathname;
const lista = [...readFileSync(join(raiz, 'sw.js'), 'utf8').matchAll(/^\s*'([^']+)',$/gm)].map((m) => m[1]);
const arquivos = (pasta) => readdirSync(pasta).flatMap((n) => { const p = join(pasta, n); return statSync(p).isDirectory() ? arquivos(p) : [relative(raiz, p)]; });

test('sem internet: todo arquivo do diário está na lista guardada no aparelho', () => {
  const faltando = arquivos(raiz).filter((a) => a !== 'sw.js' && !/LICENSE|\.md$/.test(a) && !lista.includes(a));
  assert.deepEqual(faltando, [], 'acrescente estes arquivos em diario-caneta/sw.js');
  for (const a of lista) if (a !== './') assert.ok(statSync(join(raiz, a)).isFile(), a);
});

test('versão do app igual nos dois lugares', () => {
  const sw = readFileSync(join(raiz, 'sw.js'), 'utf8').match(/VERSAO = 'caneta-v([^']+)'/)[1];
  const app = readFileSync(join(raiz, 'src/app.js'), 'utf8').match(/const VERSION = '([^']+)'/)[1];
  assert.equal(sw, app);
});

test('perfil: idade completa conta o aniversário', () => {
  const now = new Date('2026-12-13T12:00');
  assert.equal(ageFrom('1988-03-15', now), 38);
  assert.equal(ageFrom('1988-12-13', now), 38);
  assert.equal(ageFrom('1988-12-14', now), 37);
  assert.equal(ageFrom('', now), null);
  assert.equal(ageFrom('2030-01-01', now), null);
});
