// Formato dos registros, cópia de segurança e números que vão para o relatório. Só funções puras.

export const DAY = 864e5;
export const APP_ID = 'diario-caneta';

export const MEDS = {
  'Semaglutida (Ozempic / Wegovy)': [0.25, 0.5, 1, 1.7, 2, 2.4],
  'Tirzepatida (Mounjaro)': [2.5, 5, 7.5, 10, 12.5, 15],
  'Liraglutida (Saxenda / Victoza)': [0.6, 1.2, 1.8, 2.4, 3],
  'Outro': [],
};
export const SYM = ['Náusea', 'Vômito', 'Diarreia', 'Prisão de ventre', 'Azia / refluxo', 'Dor abdominal', 'Arroto / gases', 'Estufamento', 'Dor de cabeça', 'Cansaço', 'Tontura', 'Falta de apetite', 'Reação no local', 'Queda de cabelo', 'Mudança de humor'];
// Sinais que pedem contato com o médico. Ficam em destaque no app e no relatório.
export const ALERTS = ['Dor abdominal forte e contínua', 'Vômitos que não param', 'Sinais de desidratação', 'Dor no lado direito, abaixo das costelas', 'Hipoglicemia (tremor, suor frio)', 'Inchaço no rosto ou falta de ar'];
export const LV = ['', 'leve', 'moderado', 'forte'];
export const EVENT_TYPES = { consulta: 'Consulta', exame: 'Exame', prescricao: 'Mudança de dose pelo médico', outro: 'Outro' };
export const SCALE5 = ['', 'muito baixo', 'baixo', 'normal', 'alto', 'muito alto'];
// Perguntas do dia (rotina). Escalas de 1 a 5.
export const MOOD = ['', 'muito mal', 'mal', 'mais ou menos', 'bem', 'muito bem'];
export const APPETITE = ['', 'quase sem fome', 'pouca fome', 'fome normal', 'muita fome', 'fome demais'];
export const ENERGY = ['', 'sem energia', 'pouca', 'normal', 'boa', 'muita'];
export const FOOD_Q = ['Comi bem e equilibrado', 'Comi pouco', 'Pulei refeição', 'Comi demais', 'Belisquei entre as refeições', 'Vontade de doce', 'Enjoei depois de comer'];
export const FOODS = ['Proteína (carne, frango, peixe, ovo)', 'Verduras e legumes', 'Frutas', 'Arroz, pão ou massa', 'Leite e derivados', 'Doces', 'Frituras', 'Ultraprocessados', 'Refrigerante', 'Bebida alcoólica'];
export const ROUTINE_KEYS = ['mood', 'appetite', 'energy', 'meals', 'water', 'bowel', 'foodQ', 'foods'];
// Medidas opcionais do dia: chave, rótulo, unidade.
export const MEASURES = [
  ['waist', 'Cintura', 'cm'], ['sleep', 'Sono', 'h'], ['activity', 'Atividade física', 'min'],
  ['glucose', 'Glicemia', 'mg/dL'], ['bpS', 'Pressão máx.', 'mmHg'], ['bpD', 'Pressão mín.', 'mmHg'],
];

export const pad = (n) => String(n).padStart(2, '0');
export const localStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const num = (v) => { if (v === null || v === undefined || v === '') return null; const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
export const fmtN = (n, d) => (n === null || n === undefined ? '' : String(d === undefined ? n : Number(n).toFixed(d)).replace('.', ','));
export const byDate = (a) => a.slice().sort((x, y) => (y.at < x.at ? -1 : y.at > x.at ? 1 : 0));
export const doses = (a) => byDate(a.filter((e) => e.kind === 'dose'));
export const shortMed = (m) => String(m || '').split(' (')[0];

export function lastUseBySite(list) {
  const last = {};
  doses(list).forEach((e) => { if (e.site && !last[e.site]) last[e.site] = e.at; });
  return last;
}

// ---------- Cópia de segurança ----------
export function backupText(entries, settings, now = new Date()) {
  const { driveFolder, gcalAt, ...rest } = settings || {};
  return JSON.stringify({ app: APP_ID, versao: 1, criadoEm: now.toISOString(), settings: rest, entries }, null, 1);
}

const validEntry = (e) => e && typeof e === 'object' && typeof e.id === 'string' && ['dose', 'diary', 'event'].includes(e.kind) && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(e.at || '');

export function parseBackup(text) {
  let d;
  try { d = JSON.parse(text); } catch { throw new Error('Não consegui ler este arquivo. Escolha a cópia salva pelo Diário da caneta (.json).'); }
  if (!d || d.app !== APP_ID || !Array.isArray(d.entries)) throw new Error('Este arquivo não é uma cópia do Diário da caneta.');
  return { entries: d.entries.filter(validEntry), settings: d.settings && typeof d.settings === 'object' ? d.settings : {}, criadoEm: d.criadoEm };
}

// Junta a cópia ao que já está no aparelho, sem repetir registros. No mesmo registro, fica a versão editada por último.
export function mergeEntries(current, incoming) {
  const map = new Map(current.map((e) => [e.id, e]));
  let novos = 0, atualizados = 0;
  const changed = [];
  for (const e of incoming) {
    const cur = map.get(e.id);
    if (!cur) { map.set(e.id, e); novos++; changed.push(e); }
    else if ((e.updated || 0) > (cur.updated || 0)) { map.set(e.id, e); atualizados++; changed.push(e); }
  }
  return { list: [...map.values()], novos, atualizados, changed };
}

// ---------- Números do relatório ----------
const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
const mondayOf = (iso) => { const d = new Date(iso); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };

export function reportData(entries, { days = 90, freq = 7, profile = {}, now = new Date() } = {}) {
  const asc = byDate(entries).reverse();
  const allD = asc.filter((e) => e.kind === 'dose');
  const from = days ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - days) : (asc[0] ? new Date(asc[0].at) : now);
  const list = asc.filter((e) => new Date(e.at) >= from);
  const ds = list.filter((e) => e.kind === 'dose');
  const ints = [];
  let late = 0;
  ds.forEach((e) => {
    const i = allD.findIndex((x) => x.id === e.id), p = allD[i - 1];
    if (p) { const d = Math.round((new Date(e.at) - new Date(p.at)) / DAY); ints.push(d); if (d > freq) late++; }
  });
  const withW = asc.filter((e) => num(e.weight) !== null);
  const w = list.filter((e) => num(e.weight) !== null);
  const startW = num(profile.startWeight) ?? (withW[0] ? num(withW[0].weight) : null);
  const curW = withW.length ? num(withW[withW.length - 1].weight) : null;
  const h = num(profile.height);
  const bmi = (kg) => (kg && h ? kg / ((h / 100) ** 2) : null);
  const waist = list.filter((e) => num(e.waist) !== null);
  const sym = {};
  list.forEach((e) => Object.entries(e.symptoms || {}).forEach(([k, l]) => {
    if (!l) return;
    const s = sym[k] || (sym[k] = { n: 0, l: [0, 0, 0, 0], last: '', alert: ALERTS.includes(k) });
    s.n++; s.l[l]++; s.last = e.at;
  }));
  const alerts = list.filter((e) => Object.keys(e.symptoms || {}).some((k) => e.symptoms[k] && ALERTS.includes(k)));
  const sites = {};
  ds.forEach((e) => { if (e.site) sites[e.site] = (sites[e.site] || 0) + 1; });
  const changes = allD.filter((e, i) => { const p = allD[i - 1]; return !p || p.dose !== e.dose || p.med !== e.med; });

  // Resumo por semana (segunda a domingo), do mais antigo ao mais recente.
  const weeks = new Map();
  list.forEach((e) => {
    const k = localStr(mondayOf(e.at)).slice(0, 10);
    const wk = weeks.get(k) || { start: k, doses: [], w: [], waist: [], appetite: [], energy: [], water: [], mood: [], meals: [], activity: 0, sym: {} };
    if (e.kind === 'dose') wk.doses.push(e);
    for (const [key, arr] of [['weight', wk.w], ['waist', wk.waist], ['appetite', wk.appetite], ['energy', wk.energy], ['water', wk.water], ['mood', wk.mood], ['meals', wk.meals]]) { const v = num(e[key]); if (v !== null) arr.push(v); }
    wk.activity += num(e.activity) || 0;
    Object.entries(e.symptoms || {}).forEach(([s, l]) => { if (l) wk.sym[s] = Math.max(wk.sym[s] || 0, l); });
    weeks.set(k, wk);
  });
  const weekly = [...weeks.values()].sort((a, b) => (a.start < b.start ? -1 : 1)).map((wk) => ({
    start: wk.start,
    dose: wk.doses.length ? `${shortMed(wk.doses[wk.doses.length - 1].med)} ${fmtN(wk.doses[wk.doses.length - 1].dose)} mg` : '',
    applications: wk.doses.length,
    sites: wk.doses.map((e) => e.site).filter(Boolean),
    weight: mean(wk.w), waist: mean(wk.waist), appetite: mean(wk.appetite), energy: mean(wk.energy), water: mean(wk.water), mood: mean(wk.mood), meals: mean(wk.meals), activity: wk.activity,
    symptoms: Object.entries(wk.sym).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, l]) => `${s} (${LV[l]})`),
  }));

  const measures = list.filter((e) => num(e.glucose) !== null || num(e.bpS) !== null);

  // Rotina: dias com resposta às perguntas do dia e o que mais apareceu.
  const routineDays = new Map();
  list.forEach((e) => { if (ROUTINE_KEYS.some((k) => e[k] !== undefined && e[k] !== null && e[k] !== '' && !(Array.isArray(e[k]) && !e[k].length))) routineDays.set(e.at.slice(0, 10), e); });
  const rd = [...routineDays.values()];
  const count = (key, opts) => opts.map((o) => [o, rd.filter((e) => (e[key] || []).includes(o)).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
  const vals = (key) => rd.map((e) => num(e[key])).filter((v) => v !== null);
  const dist = (key, labels) => labels.slice(1).map((l, i) => [l, vals(key).filter((v) => Math.round(v) === i + 1).length]);
  const bowelAns = rd.filter((e) => e.bowel === 'sim' || e.bowel === 'nao');
  const periodDays = Math.max(1, Math.round((now - from) / DAY));
  const routine = {
    days: rd.length, periodDays, mood: mean(vals('mood')), appetite: mean(vals('appetite')), energy: mean(vals('energy')),
    meals: mean(vals('meals')), water: mean(vals('water')), appetiteDist: dist('appetite', APPETITE), moodDist: dist('mood', MOOD),
    foodQ: count('foodQ', FOOD_Q), foods: count('foods', FOODS),
    bowelYes: bowelAns.filter((e) => e.bowel === 'sim').length, bowelAns: bowelAns.length,
  };
  return {
    from, to: now, list, ds, ints, avg: mean(ints), late, onTime: ints.length ? (ints.length - late) / ints.length : null,
    w, startW, curW, lossKg: startW !== null && curW !== null ? curW - startW : null,
    lossPct: startW && curW !== null ? ((curW - startW) / startW) * 100 : null,
    bmiStart: bmi(startW), bmiNow: bmi(curW), waist, sym, alerts, sites, changes, weekly, measures,
    routine, events: list.filter((e) => e.kind === 'event'), cur: allD[allD.length - 1],
    firstDose: allD[0], weeksOnTreatment: allD[0] ? Math.floor((now - new Date(profile.startDate || allD[0].at)) / (7 * DAY)) : null,
  };
}

// Objetivos do tratamento que a pessoa pode marcar no perfil.
export const REASONS = ['Emagrecimento', 'Controle do diabetes', 'Pressão ou coração', 'Apneia do sono', 'Outro'];

// Idade completa em anos a partir da data de nascimento (AAAA-MM-DD).
export function ageFrom(birth, now = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birth || '');
  if (!m) return null;
  let a = now.getFullYear() - +m[1];
  if (now.getMonth() + 1 < +m[2] || (now.getMonth() + 1 === +m[2] && now.getDate() < +m[3])) a--;
  return a >= 0 && a < 130 ? a : null;
}
