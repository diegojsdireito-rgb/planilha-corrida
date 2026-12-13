// Telas do Diário da caneta. Funciona como app instalado (dados no aparelho) e como artefato no Claude (dados na conta).
import { DAY, MEDS, SYM, ALERTS, LV, EVENT_TYPES, MEASURES, MOOD, APPETITE, ENERGY, FOOD_Q, FOODS, ROUTINE_KEYS, REASONS, ageFrom,
  pad, localStr, num, fmtN, byDate, doses, shortMed, lastUseBySite, backupText, parseBackup, mergeEntries, reportData } from './dados.js';
import { REGIONS, regionById, SITES, siteById, siteName, siteStatus, suggest, toOverview, overviewSvg, zoomSvg } from './mapa.js';
import { at, plan, ics } from './lembretes.js';
import { buildPdf } from './relatorio.js';
import { guardar, listar, ler, pastaPossivel, escolherPasta, lerPasta, esquecerPasta, permissao, gravarNaPasta } from './copias.js';

// Mesmo número da VERSAO em sw.js, para conferir qual versão o aparelho abriu.
const VERSION = '1.3';
const LS = 'diario-caneta-v1';
const REST_DAYS = 28;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (s) => new Date(s).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
const fmtTime = (s) => new Date(s).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const today0 = () => new Date(new Date().toDateString());
const dayDiff = (iso) => Math.round((new Date(new Date(iso).toDateString()) - today0()) / DAY);
const inClaude = !!(window.claude && window.claude.use);

let entries = [];
let settings = { freq: 7, med: Object.keys(MEDS)[0], rem: null, rep: { name: '', q: '' }, profile: {}, lastBackup: 0, welcomed: 0 };
let mode = 'local', col = null, dl = null, mcp = null;
let S = { kind: 'dose', site: null, region: null, sym: {}, routine: {}, editing: null };
let filter = 'all', shown = 30, lastDeleted = null, toastT = 0;

/* ---------- armazenamento ---------- */
function loadLocal() {
  try {
    const d = JSON.parse(localStorage.getItem(LS) || '{}');
    entries = Array.isArray(d.entries) ? d.entries : [];
    settings = { ...settings, ...(d.settings || {}) };
  } catch { /* sem armazenamento: começa vazio */ }
}
function saveLocal() { try { localStorage.setItem(LS, JSON.stringify({ entries, settings })); return true; } catch { return false; } }
function setStatus(t) { $('status').textContent = t; }
async function put(e, quiet) {
  const i = entries.findIndex((x) => x.id === e.id);
  if (i >= 0) entries[i] = e; else entries.push(e);
  if (!quiet) render();
  snapSoon();
  if (mode === 'db') { try { await col.doc(e.id).set(e); } catch { setStatus('Não foi possível salvar na sua conta agora. Tente de novo.'); } }
  else if (!saveLocal()) setStatus('O aparelho não deixou salvar. Libere espaço e salve uma cópia de segurança.');
}
async function del(id) {
  entries = entries.filter((x) => x.id !== id); render(); snapSoon();
  if (mode === 'db') { try { await col.doc(id).delete(); } catch { setStatus('Não foi possível apagar na sua conta agora.'); } }
  else saveLocal();
}
async function putSettings() {
  if (mode === 'db') { try { await col.doc('settings').set({ ...settings, id: 'settings' }); } catch { /* tenta de novo na próxima mudança */ } }
  else saveLocal();
}

// No Claude, os registros ficam na conta da pessoa, visíveis só para ela.
async function connect() {
  if (!inClaude) return;
  const timer = setTimeout(() => { if (mode !== 'db') setStatus('Salvando neste navegador (sua conta não respondeu).'); }, 10000);
  try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) { clearTimeout(timer); return; }
    col = db.collection(`data/users/${await user.id()}`);
    setStatus('Conectando à sua conta…');
    col.onSnapshot((snap) => {
      clearTimeout(timer);
      const cached = snap.metadata && snap.metadata.fromCache;
      const remote = []; let rs = null;
      snap.docs.forEach((d) => { const v = d.data(); if (!v) return; if (v.id === 'settings') rs = v; else if (v.id) remote.push(JSON.parse(JSON.stringify(v))); });
      const first = mode !== 'db';
      if (first) {
        if (cached) return;
        const ids = new Set(remote.map((r) => r.id));
        const pend = entries.filter((e) => !ids.has(e.id));
        mode = 'db';
        pend.forEach((e) => { remote.push(e); col.doc(e.id).set(e).catch(() => {}); });
        if (!rs && pend.length) col.doc('settings').set({ ...settings, id: 'settings' }).catch(() => {});
        try { localStorage.removeItem(LS); } catch { /* nada */ }
      }
      entries = remote;
      if (rs) { const { id, ...r } = rs; settings = { ...settings, ...r }; }
      setStatus('Salvo na sua conta Claude, visível só para você e em qualquer aparelho.');
      render();
      if (first) { fillSettingsForms(); renderAutoDrive(); if (!maybeWelcome()) maybeCheckin(); autoDriveRun(); }
    }, () => { clearTimeout(timer); setStatus('Salvando neste navegador (não foi possível ler sua conta).'); });
  } catch { clearTimeout(timer); }
}

/* ---------- exemplos (só aparecem com o diário vazio) ---------- */
function samples() {
  const t = new Date(); t.setHours(20, 0, 0, 0);
  const d = (n) => localStr(new Date(t.getTime() - n * DAY));
  const m = Object.keys(MEDS)[0];
  return [
    { id: 's1', kind: 'dose', at: d(23), med: m, dose: 0.25, site: 'abd-sd', symptoms: { 'Náusea': 1 }, weight: 94.2, notes: 'Primeira aplicação.' },
    { id: 's2', kind: 'dose', at: d(16), med: m, dose: 0.25, site: 'coxa-e-3', symptoms: {}, weight: 93.1 },
    { id: 's3', kind: 'diary', at: d(15), symptoms: { 'Náusea': 2 }, mood: 3, appetite: 2, meals: 3, water: 6, foodQ: ['Comi pouco'], foods: ['Proteína (carne, frango, peixe, ovo)', 'Frutas'], notes: 'Enjoo pela manhã, melhorou com chá de gengibre.' },
    { id: 's4', kind: 'dose', at: d(9), med: m, dose: 0.5, site: 'braco-d-2', symptoms: { 'Prisão de ventre': 1 }, weight: 92.0, notes: 'Subi a dose.' },
    { id: 's5', kind: 'event', at: d(9), evType: 'prescricao', title: 'Endocrinologista', notes: 'Subir para 0,5 mg por 4 semanas.' },
    { id: 's6', kind: 'dose', at: d(2), med: m, dose: 0.5, site: 'abd-ie', symptoms: {}, weight: 91.4 },
    { id: 's7', kind: 'diary', at: d(1), symptoms: { 'Prisão de ventre': 2 }, mood: 4, appetite: 2, meals: 4, water: 8, bowel: 'nao', foodQ: ['Comi bem e equilibrado'], foods: ['Verduras e legumes'] },
  ];
}
const view = () => (entries.length ? entries : samples());

/* ---------- topo ---------- */
function renderStats(list) {
  const ds = doses(list), f = settings.freq;
  let next = 'a definir', nextSub = 'Registre a primeira aplicação', alert = false;
  if (ds[0]) {
    const nt = new Date(new Date(ds[0].at).getTime() + f * DAY);
    const days = dayDiff(nt);
    next = days > 1 ? `em ${days} dias` : days === 1 ? 'amanhã' : days === 0 ? 'hoje' : `atrasada ${-days} ${days === -1 ? 'dia' : 'dias'}`;
    alert = days < 0;
    nextSub = nt.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
  }
  const last = ds[0];
  const w = byDate(list.filter((e) => num(e.weight) !== null));
  const startW = num(settings.profile?.startWeight) ?? (w.length ? num(w[w.length - 1].weight) : null);
  let wTxt = '—', wSub = 'Anote o peso quando quiser';
  if (w[0]) { wTxt = `${fmtN(num(w[0].weight))} kg`; if (startW !== null && startW !== num(w[0].weight)) { const dl2 = num(w[0].weight) - startW; wSub = `${dl2 > 0 ? '+' : ''}${fmtN(dl2, 1)} kg (${dl2 > 0 ? '+' : ''}${fmtN((dl2 / startW) * 100, 1)}%) desde o início`; } else wSub = 'primeiro registro'; }
  const fTxt = f === 1 ? 'aplicação diária' : f === 14 ? 'a cada 14 dias' : 'aplicação semanal';
  $('stats').innerHTML = `
    <div class="stat main${alert ? ' alert' : ''}"><small>Próxima aplicação</small><b>${esc(next)}</b><span>${esc(nextSub)} · ${fTxt}</span></div>
    <div class="stat"><small>Última aplicação</small><b>${last ? esc(`${fmtN(last.dose)} mg`) : '—'}</b><span>${last ? esc(`${fmtDate(last.at)} · ${siteName(last.site)}`) : 'Nenhuma ainda'}</span></div>
    <div class="stat"><small>Peso</small><b>${esc(wTxt)}</b><span>${esc(wSub)}</span></div>
    <div class="stat"><small>Aplicações</small><b>${ds.length}</b><span>${ds.length === 1 ? 'registrada' : 'registradas'}</span></div>`;
  renderGreet(); renderGoal(list, w[0] ? num(w[0].weight) : null, startW);
}

/* ---------- tela inicial ---------- */
const firstName = () => (settings.profile?.name || '').trim().split(/\s+/)[0] || '';
function renderGreet() {
  const h = new Date().getHours(), n = firstName();
  $('greet').textContent = `${h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}${n ? `, ${n}` : ''}!`;
  const ds = doses(entries), start = settings.profile?.startDate || ds[ds.length - 1]?.at;
  const wk = start ? Math.floor((Date.now() - new Date(start.length === 10 ? `${start}T12:00` : start)) / (7 * DAY)) + 1 : 0;
  $('greetSub').textContent = !entries.length ? 'Vamos começar? Registre sua primeira aplicação ou conte como você está hoje.'
    : checkinToday() ? `Semana ${wk} do tratamento. Obrigado por contar como foi o seu dia.` : `Semana ${wk} do tratamento. Como você está hoje?`;
}
function renderGoal(list, cur, startW) {
  const goal = num(settings.profile?.goal), el = $('goalBox');
  if (startW === null || cur === null) {
    el.innerHTML = '<div class="goal"><h3>Sua evolução</h3><p class="hint">Anote seu peso num registro ou nas perguntas do dia para acompanhar a evolução aqui.</p></div>'; return;
  }
  const lost = startW - cur;
  if (goal === null || goal >= startW) {
    el.innerHTML = `<div class="goal"><h3>Sua evolução</h3><p class="big">${lost >= 0 ? '−' : '+'}${esc(fmtN(Math.abs(lost), 1))} kg</p><p class="hint">desde o início (${esc(fmtN(startW))} kg). Informe uma meta de peso no Perfil para ver o caminho até ela.</p></div>`; return;
  }
  const pct = Math.max(0, Math.min(1, lost / (startW - goal)));
  el.innerHTML = `<div class="goal"><h3>Rumo à meta</h3><p class="big">${Math.round(pct * 100)}%</p>
    <div class="track" role="img" aria-label="${Math.round(pct * 100)}% do caminho até a meta"><span style="width:${(pct * 100).toFixed(1)}%"></span></div>
    <div class="ends"><span>início ${esc(fmtN(startW))} kg</span><span>hoje ${esc(fmtN(cur))} kg</span><span>meta ${esc(fmtN(goal))} kg</span></div>
    <p class="hint">${lost > 0 ? `Você já perdeu ${esc(fmtN(lost, 1))} kg. ` : ''}Faltam ${esc(fmtN(Math.max(0, cur - goal), 1))} kg.</p></div>`;
}

function remDefaults() {
  if (settings.rem) return settings.rem;
  const l = doses(entries)[0], d = l ? new Date(l.at) : new Date();
  return { day: d.getDay(), time: l ? l.at.slice(11, 16) : '09:00', before: 30, cOn: true, cTime: '20:00', cWhen: 'daily', gcalAt: 0 };
}
const checkinToday = () => entries.find((e) => e.kind === 'diary' && e.checkin && dayDiff(e.at) === 0);
function checkinDue() {
  const r = remDefaults(), now = new Date();
  if (!r.cOn || now < at(now, r.cTime) || checkinToday()) return false;
  if (r.cWhen === 'after' && settings.freq !== 1) { const ds = doses(entries); const dd = ds[0] ? -dayDiff(ds[0].at) : 0; return dd >= 1 && dd <= 3; }
  return true;
}
const folderAuto = () => folderState === 'granted' && settings.lastFolder && Date.now() - settings.lastFolder < 3 * DAY;
const backupDue = () => mode !== 'db' && entries.length >= 3 && !folderAuto() && (!settings.lastBackup || Date.now() - settings.lastBackup > 7 * DAY);

function renderToday() {
  const el = $('today');
  if (!entries.length) { el.innerHTML = ''; return; }
  const out = [], ds = doses(entries);
  if (ds[0]) {
    const days = dayDiff(new Date(new Date(ds[0].at).getTime() + settings.freq * DAY));
    if (days <= 0 && dayDiff(ds[0].at) !== 0) out.push(['', 'dose', days < 0 ? `Aplicação atrasada há ${-days} ${days === -1 ? 'dia' : 'dias'}.` : 'Hoje é dia de aplicação.', 'Registrar aplicação']);
  }
  const al = entries.find((e) => dayDiff(e.at) >= -3 && Object.keys(e.symptoms || {}).some((k) => e.symptoms[k] && ALERTS.includes(k)));
  if (al) out.push(['', 'none', `Você registrou um sinal de alerta em ${fmtDate(al.at)}. Fale com seu médico; em emergência, ligue 192.`, '']);
  if (checkinDue()) out.push(['soft', 'checkin', 'Como você está hoje? Responda as perguntas do dia.', 'Responder']);
  if (folderState === 'prompt') out.push(['soft', 'folder', 'Confirme a pasta das cópias automáticas.', 'Confirmar']);
  else if (backupDue()) out.push(['soft', 'backup', `Hora da cópia da semana ${cloud().em}.`, 'Salvar agora']);
  el.innerHTML = out.map(([c, k, t, b]) => `<div class="${c}"><span>${esc(t)}</span>${b ? `<button type="button" data-go="${k}">${b}</button>` : ''}</div>`).join('');
}
function quickGo(e) {
  const b = e.target.closest('[data-go]'); if (!b) return;
  const go = b.dataset.go;
  if (go === 'checkin') { openCheckin(); return; }
  if (go === 'backup') { $('bkSave').click(); return; }
  if (go === 'folder') { $('folderOk').click(); return; }
  if (S.editing) resetForm();
  setKind(go); $('fAt').value = localStr(new Date());
  if (go === 'dose' && !S.site) { S.site = S.sug; S.region = siteById[S.sug]?.r; renderMap(view()); }
  tab('registrar');
}
$('today').addEventListener('click', quickGo);
document.querySelector('.quick').addEventListener('click', quickGo);

/* ---------- abas ---------- */
const TABS = ['hoje', 'registrar', 'diario', 'relatorio', 'perfil'];
function tab(t, push = true) {
  if (!TABS.includes(t)) t = 'hoje';
  TABS.forEach((id) => { $(id).hidden = id !== t; });
  if (t === 'registrar' && S.kind === 'dose' && !S.site && !S.editing && S.sug) { S.site = S.sug; S.region = siteById[S.sug].r; renderMap(view()); }
  document.querySelectorAll('.tabs a').forEach((a) => { if (a.dataset.tab === t) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (push && location.hash !== `#${t}`) history.pushState(null, '', `#${t}`);
  window.scrollTo(0, 0);
}
document.querySelector('.tabs').addEventListener('click', (e) => { const a = e.target.closest('[data-tab]'); if (!a) return; e.preventDefault(); tab(a.dataset.tab); });
window.addEventListener('popstate', () => tab(location.hash.slice(1), false));

/* ---------- mapa ---------- */
const agoTxt = (iso) => { const d = -dayDiff(iso); return d === 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} d`; };
const weeksTxt = (iso) => { const w = Math.floor(-dayDiff(iso) / 7); return w === 0 ? 'nesta semana' : w === 1 ? 'semana passada' : w === 2 ? 'semana retrasada' : `há ${w} semanas`; };

// Local escolhido pela pessoa para a próxima aplicação; vale até registrar uma aplicação depois da escolha.
function planned(ds) {
  const id = settings.nextSite;
  if (!id || !siteById[id]) return null;
  if (ds[0] && new Date(ds[0].at).getTime() > (settings.nextSiteAt || 0)) return null;
  return id;
}
function mapState(list) {
  const last = lastUseBySite(list), ds = doses(list), lastSite = ds[0]?.site, auto = suggest(last, lastSite), now = Date.now();
  const plan = entries.length ? planned(ds) : null, sug = plan || auto;
  const st = (id) => { const s = siteStatus(id, last, lastSite, now, REST_DAYS); return s === 'available' && id === sug ? 'next' : s; };
  return { last, ds, lastSite, sug, auto, plan, st };
}
// Desenha o corpo (visão geral) e a região ampliada com os pontos numerados.
function bodyHtml(region, sel, sug, st) {
  return overviewSvg({
    zoneClass: (r) => `${r.id === region ? 'cur' : ''} ${siteById[sug].r === r.id ? 'next' : ''}`,
    dot: (s) => { const [x, y] = toOverview(s); return `<circle class="mini st-${st(s.id)}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${sel === s.id ? 3.6 : 2.6}"${sel === s.id ? ' stroke-width="1.8"' : ''} pointer-events="none"/>`; },
  });
}
function zoomHtml(g, sel, sug, st, last) {
  return zoomSvg(g.id) + SITES.filter((s) => s.r === g.id).map((s) => {
    const cls = st(s.id), on = sel === s.id, lu = last[s.id];
    return `<g class="spot ${cls}" data-site="${s.id}" tabindex="0" role="button" aria-pressed="${on}" aria-label="${esc(s.n)}${lu ? `, usado ${agoTxt(lu)}` : ', disponível'}${s.id === sug ? ', recomendado' : ''}">
      <title>${esc(s.n)}${lu ? ` · último uso ${esc(fmtDate(lu))}` : ''}</title>
      <circle cx="${s.x}" cy="${s.y}" r="21" fill="transparent"/>
      ${on ? `<circle class="selring" cx="${s.x}" cy="${s.y}" r="18"/>` : ''}
      <circle class="c st-${cls}" cx="${s.x}" cy="${s.y}" r="13"/>
      <text class="code" x="${s.x}" y="${s.y}">${cls === 'last' ? '✓' : esc(s.code)}</text>
      ${lu && -dayDiff(lu) <= 90 ? `<text class="ago" x="${s.x}" y="${s.y + 25}">${esc(agoTxt(lu))}</text>` : ''}</g>`;
  }).join('');
}
let homeRegion = null;
function renderMap(list) {
  const { last, ds, sug, plan, auto, st } = mapState(list);
  S.sug = sug;
  if (!S.region || !regionById[S.region]) S.region = siteById[S.site]?.r || siteById[sug].r;
  const g = regionById[S.region];
  $('body').innerHTML = bodyHtml(S.region, S.site, sug, st);
  const z = $('zoom');
  z.setAttribute('viewBox', `0 0 ${g.w} ${g.h}`);
  z.innerHTML = zoomHtml(g, S.site, sug, st, last);
  $('zoomTitle').textContent = g.n + (g.bula ? '' : ' (só com orientação médica)');
  $('siteName').textContent = S.site ? siteName(S.site) : 'escolha a região e toque no ponto';
  $('useSug').textContent = `${plan ? 'Usar o local escolhido' : 'Usar sugestão'}: ${siteName(sug)}`;
  $('useSug').hidden = S.site === sug;
  const recent = ds.slice(0, 6);
  $('hist').innerHTML = recent.length ? `<h3>Onde você aplicou nas últimas semanas</h3><ol>${recent.map((e) => `<li><button type="button" data-region="${esc(siteById[e.site]?.r || '')}">
      <i class="st-${st(e.site)}" style="background:var(--${{ last: 'last', rest: 'rest', next: 'next' }[st(e.site)] || 'avail'});border-color:var(--${{ last: 'lastst', rest: 'restst', next: 'nextst' }[st(e.site)] || 'availst'})"></i>
      <span>${esc(siteName(e.site))}<br><small>${esc(fmtDate(e.at))} · ${esc(fmtN(e.dose))} mg</small></span><small>${esc(weeksTxt(e.at))}</small></button></li>`).join('')}</ol>` : '';
  // Tela inicial: o próximo local, o corpo para trocar e o histórico.
  if (!homeRegion || !regionById[homeRegion]) homeRegion = siteById[sug].r;
  const hg = regionById[homeRegion], stp = st(sug);
  const warn = stp === 'last' ? 'Foi o local da última aplicação. Prefira outro.' : stp === 'rest' ? `Usado ${agoTxt(last[sug])}. O ideal é esperar 4 semanas no mesmo ponto.` : '';
  $('homeHist').innerHTML = `<div class="homehist"><h3>Rodízio dos locais</h3>
    <div class="sugline"><i></i><span>Próximo local: <b>${esc(siteName(sug))}</b><br><small>${plan ? 'escolhido por você' : 'sugestão do app'}</small></span></div>
    ${warn ? `<p class="hint warn">${esc(warn)}</p>` : ''}
    ${plan && plan !== auto ? `<button type="button" class="linkbtn" data-act="auto">Voltar à sugestão do app (${esc(siteName(auto))})</button>` : ''}
    <p class="hint" style="margin-top:8px">Quer outro lugar? Toque na região do corpo e depois no ponto.</p>
    <div class="maps hmap"><svg viewBox="0 0 430 456" role="group" aria-label="Corpo de frente e de costas. Toque numa região para ampliar">${bodyHtml(homeRegion, sug, sug, st)}</svg>
      <div><div class="zoomhead"><span>${esc(hg.n)}${hg.bula ? '' : ' (só com orientação médica)'}</span><small>toque no ponto</small></div>
      <svg viewBox="0 0 ${hg.w} ${hg.h}" role="group" aria-label="Pontos da região">${zoomHtml(hg, sug, sug, st, last)}</svg></div></div>
    ${KEY}
    ${recent.length ? `<div class="hist">${$('hist').innerHTML.replace('<h3>Onde você aplicou nas últimas semanas</h3>', '<p class="hint" style="margin:0 0 6px">Onde você aplicou nas últimas semanas</p>')}</div>` : '<p class="hint">Suas aplicações vão aparecer aqui, semana a semana.</p>'}</div>`;
}
const KEY = document.querySelector('.map .key').outerHTML;
function choosePlan(id) {
  if (id) { settings.nextSite = id; settings.nextSiteAt = Date.now(); } else { delete settings.nextSite; delete settings.nextSiteAt; }
  putSettings();
  if (!S.editing && S.kind === 'dose') { S.site = null; S.region = null; }
  renderMap(view());
  if (id) showToast(`Próximo local: ${siteName(id)}.`);
}
function homePick(e) {
  const t = e.target;
  if (t.closest('[data-act="auto"]')) { choosePlan(null); return; }
  const h = t.closest('.hist [data-region]');
  if (h) { if (h.dataset.region) S.region = h.dataset.region; renderMap(view()); tab('registrar'); return; }
  const spot = t.closest('[data-site]');
  if (spot) { choosePlan(spot.dataset.site); $('homeHist').querySelector(`[data-site="${spot.dataset.site}"]`)?.focus(); return; }
  const zone = t.closest('[data-region]');
  if (zone && zone.dataset.region) { homeRegion = zone.dataset.region; renderMap(view()); }
}
$('homeHist').addEventListener('click', homePick);
$('homeHist').addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-site],[data-region]') && e.target.tagName !== 'BUTTON') { e.preventDefault(); homePick(e); } });
function pick(t) {
  const spot = t.closest('[data-site]');
  if (spot) { S.site = S.site === spot.dataset.site ? null : spot.dataset.site; renderMap(view()); $('zoom').querySelector(`[data-site="${spot.dataset.site}"]`)?.focus(); return; }
  const zone = t.closest('[data-region]');
  if (zone && zone.dataset.region) { S.region = zone.dataset.region; renderMap(view()); }
}
['body', 'zoom', 'hist'].forEach((id) => {
  $(id).addEventListener('click', (e) => pick(e.target));
  $(id).addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-site],[data-region]') && e.target.tagName !== 'BUTTON') { e.preventDefault(); pick(e.target); } });
});
$('useSug').onclick = () => { S.site = S.sug; S.region = siteById[S.sug].r; renderMap(view()); };

/* ---------- sintomas e rotina ---------- */
function chipsHtml(names, state) {
  return names.map((n) => { const l = state[n] || 0; return `<button type="button" class="chip" data-s="${esc(n)}" data-l="${l}" aria-pressed="${l > 0}">${esc(n)}${l ? `<em>${LV[l]}</em>` : ''}</button>`; }).join('');
}
function bindChips(el, getState, after) {
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    const st = getState(), n = b.dataset.s, l = ((st[n] || 0) + 1) % 4;
    if (l) st[n] = l; else delete st[n];
    b.dataset.l = l; b.setAttribute('aria-pressed', l > 0); b.innerHTML = esc(n) + (l ? `<em>${LV[l]}</em>` : '');
    after && after();
  });
}
function renderChips() {
  $('chips').innerHTML = chipsHtml(SYM, S.sym);
  $('alerts').innerHTML = chipsHtml(ALERTS, S.sym);
  showAlertBox();
}
const showAlertBox = () => { $('alertBox').hidden = !ALERTS.some((a) => S.sym[a]); };
bindChips($('chips'), () => S.sym);
bindChips($('alerts'), () => S.sym, showAlertBox);

// Perguntas do dia: o mesmo bloco aparece no formulário e na janela do check-in.
function routineHtml(v) {
  const scale = (key, q, labels) => `<div class="q"><span>${q}</span><div class="scale" role="group" aria-label="${esc(q)}">${labels.slice(1).map((l, i) =>
    `<button type="button" data-k="${key}" data-v="${i + 1}" aria-pressed="${num(v[key]) === i + 1}"><b>${i + 1}</b>${esc(l)}</button>`).join('')}</div></div>`;
  const step = (key, q, max) => `<div class="q"><span>${q}</span><div class="step"><button type="button" data-k="${key}" data-d="-1" aria-label="menos">−</button><output>${num(v[key]) ?? '—'}</output><button type="button" data-k="${key}" data-d="1" data-max="${max}" aria-label="mais">+</button></div></div>`;
  const multi = (key, q, opts) => `<div class="q"><span>${q}</span><div class="chips">${opts.map((o) => `<button type="button" class="chip opt" data-k="${key}" data-o="${esc(o)}" aria-pressed="${(v[key] || []).includes(o)}">${esc(o)}</button>`).join('')}</div></div>`;
  return scale('mood', 'Como você está se sentindo?', MOOD) + scale('appetite', 'Como foi a fome hoje?', APPETITE) + scale('energy', 'E a energia?', ENERGY) +
    step('meals', 'Quantas refeições você fez?', 8) + step('water', 'Quantos copos de água (250 ml)?', 20) +
    `<div class="q"><span>O intestino funcionou hoje?</span><div class="chips">${[['sim', 'Sim'], ['nao', 'Não']].map(([k, l]) => `<button type="button" class="chip opt" data-k="bowel" data-o1="${k}" aria-pressed="${v.bowel === k}">${l}</button>`).join('')}</div></div>` +
    multi('foodQ', 'Como você comeu?', FOOD_Q) + multi('foods', 'O que mais apareceu no prato?', FOODS);
}
function bindRoutine(el, getV) {
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const v = getV(), k = b.dataset.k;
    if (b.dataset.v) v[k] = num(v[k]) === +b.dataset.v ? null : +b.dataset.v;
    else if (b.dataset.d) { const cur = num(v[k]); v[k] = cur === null ? (+b.dataset.d > 0 ? 1 : null) : Math.max(0, Math.min(+(b.dataset.max || 99), cur + +b.dataset.d)); }
    else if (b.dataset.o1) v[k] = v[k] === b.dataset.o1 ? null : b.dataset.o1;
    else { const a = new Set(v[k] || []); a.has(b.dataset.o) ? a.delete(b.dataset.o) : a.add(b.dataset.o); v[k] = [...a]; }
    el.innerHTML = routineHtml(v);
    el.querySelector(`[data-k="${k}"]${b.dataset.v ? `[data-v="${b.dataset.v}"]` : b.dataset.d ? `[data-d="${b.dataset.d}"]` : ''}`)?.focus();
  });
}
bindRoutine($('routine'), () => S.routine);
const routineValues = (v) => Object.fromEntries(ROUTINE_KEYS.map((k) => [k, Array.isArray(v[k]) ? (v[k].length ? v[k] : null) : (v[k] ?? null)]).filter(([, x]) => x !== null));
$('measures').innerHTML = MEASURES.map(([k, l, u]) => `<label>${l} (${u})<input id="m-${k}" inputmode="decimal"></label>`).join('');

/* ---------- formulário ---------- */
function fillDoses(med, val) {
  const opts = MEDS[med] || [];
  $('fDose').innerHTML = opts.map((d) => `<option value="${d}">${fmtN(d)} mg</option>`).join('') + '<option value="c">Outra dose…</option>';
  if (val !== undefined && val !== null && opts.includes(+val)) $('fDose').value = String(val);
  else if (val !== undefined && val !== null) { $('fDose').value = 'c'; $('fDoseC').value = fmtN(val); }
  else {
    const lastSame = doses(entries).find((e) => e.med === med);
    if (lastSame && opts.includes(+lastSame.dose)) $('fDose').value = String(lastSame.dose);
    else if (!opts.length) $('fDose').value = 'c';
  }
  $('customWrap').hidden = S.kind !== 'dose' || $('fDose').value !== 'c';
}
function setKind(k) {
  S.kind = k;
  document.querySelectorAll('[data-kind]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.kind === k));
  document.querySelectorAll('.k-dose').forEach((el) => { el.hidden = k !== 'dose'; });
  document.querySelectorAll('.k-event').forEach((el) => { el.hidden = k !== 'event'; });
  document.querySelectorAll('.k-sym').forEach((el) => { el.hidden = k === 'event'; });
  $('customWrap').hidden = k !== 'dose' || $('fDose').value !== 'c';
  $('routineBox').open = k === 'diary' || $('routineBox').open;
  if (k === 'dose') renderMap(view());
}
function resetForm() {
  S = { kind: S.kind, site: null, region: null, sym: {}, routine: {}, editing: null, sug: S.sug };
  $('form').reset(); $('fAt').value = localStr(new Date());
  $('fMed').value = settings.med in MEDS ? settings.med : Object.keys(MEDS)[0];
  fillDoses($('fMed').value);
  $('routine').innerHTML = routineHtml(S.routine);
  $('fTitle').textContent = 'Novo registro'; $('saveBtn').textContent = 'Salvar registro'; $('cancelBtn').hidden = true; $('err').textContent = '';
  setKind(S.kind); renderChips();
}
function editEntry(id) {
  const e = entries.find((x) => x.id === id); if (!e) return;
  S = { kind: e.kind, site: e.site || null, region: siteById[e.site]?.r || null, sym: { ...(e.symptoms || {}) }, routine: Object.fromEntries(ROUTINE_KEYS.map((k) => [k, e[k]])), editing: id, sug: S.sug };
  $('fAt').value = e.at; $('fW').value = num(e.weight) !== null ? fmtN(num(e.weight)) : ''; $('fNotes').value = e.notes || '';
  $('fLot').value = e.lot || ''; $('fEvType').value = e.evType || 'consulta'; $('fTitleEv').value = e.title || '';
  MEASURES.forEach(([k]) => { $(`m-${k}`).value = num(e[k]) !== null ? fmtN(num(e[k])) : ''; });
  if (e.kind === 'dose') { $('fMed').value = e.med in MEDS ? e.med : 'Outro'; fillDoses($('fMed').value, e.dose); }
  $('routine').innerHTML = routineHtml(S.routine);
  $('fTitle').textContent = 'Editar registro'; $('saveBtn').textContent = 'Salvar alterações'; $('cancelBtn').hidden = false; $('err').textContent = '';
  setKind(e.kind); renderChips();
  tab('registrar');
}
$('fMed').innerHTML = Object.keys(MEDS).map((m) => `<option>${esc(m)}</option>`).join('');
$('fMed').onchange = (e) => fillDoses(e.target.value);
$('fDose').onchange = (e) => { $('customWrap').hidden = e.target.value !== 'c'; };
document.querySelectorAll('[data-kind]').forEach((b) => { b.onclick = () => setKind(b.dataset.kind); });
$('cancelBtn').onclick = resetForm;

$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const err = $('err'), atv = $('fAt').value;
  if (!atv) { err.textContent = 'Informe a data e a hora.'; return; }
  const prev = entries.find((x) => x.id === S.editing);
  const rec = { id: S.editing || uid(), kind: S.kind, at: atv, notes: $('fNotes').value.trim(), created: prev?.created || Date.now(), updated: Date.now() };
  if (prev?.checkin) rec.checkin = true;
  if (S.kind !== 'event') {
    const w = $('fW').value.trim();
    if (w && num(w) === null) { err.textContent = 'Peso inválido.'; return; }
    for (const [k, l] of MEASURES) { const v = $(`m-${k}`).value.trim(); if (v && num(v) === null) { err.textContent = `${l}: valor inválido.`; return; } if (v) rec[k] = num(v); }
    Object.assign(rec, { symptoms: { ...S.sym }, weight: w ? num(w) : null, ...routineValues(S.routine) });
  }
  if (S.kind === 'dose') {
    const dose = $('fDose').value === 'c' ? num($('fDoseC').value) : num($('fDose').value);
    if (dose === null) { err.textContent = 'Informe a dose.'; return; }
    if (!S.site) { err.textContent = 'Toque no mapa para marcar o local da aplicação.'; return; }
    Object.assign(rec, { med: $('fMed').value, dose, site: S.site, lot: $('fLot').value.trim() || undefined });
    if (!rec.lot) delete rec.lot;
    if (settings.med !== rec.med) settings.med = rec.med;
    delete settings.nextSite; delete settings.nextSiteAt; putSettings();
  } else if (S.kind === 'event') {
    Object.assign(rec, { evType: $('fEvType').value, title: $('fTitleEv').value.trim() });
    if (!rec.title && !rec.notes) { err.textContent = 'Escreva um título ou uma observação.'; return; }
  } else if (!Object.keys(rec.symptoms).length && !rec.notes && rec.weight === null && !ROUTINE_KEYS.some((k) => rec[k] !== undefined) && !MEASURES.some(([k]) => rec[k] !== undefined)) {
    err.textContent = 'Responda alguma pergunta, marque um sintoma ou escreva uma observação.'; return;
  }
  put(rec); resetForm(); showToast(prev ? 'Registro atualizado.' : 'Registro salvo.');
});

/* ---------- check-in diário ---------- */
let CI = { routine: {}, sym: {}, id: null };
const QUICK = ['Náusea', 'Vômito', 'Prisão de ventre', 'Diarreia', 'Azia / refluxo', 'Dor abdominal', 'Cansaço', 'Dor de cabeça'];
function openCheckin() {
  const t = checkinToday();
  CI = t ? { routine: Object.fromEntries(ROUTINE_KEYS.map((k) => [k, t[k]])), sym: { ...(t.symptoms || {}) }, id: t.id } : { routine: {}, sym: {}, id: null };
  $('ciSub').textContent = `${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}. Leva menos de um minuto.`;
  $('ciBody').innerHTML = routineHtml(CI.routine);
  $('ciSym').innerHTML = chipsHtml(QUICK, CI.sym);
  $('ciW').value = t && num(t.weight) !== null ? fmtN(num(t.weight)) : '';
  $('ciNotes').value = t?.notes || ''; $('ciErr').textContent = '';
  $('ci').hidden = false;
  $('ciBody').querySelector('button')?.focus();
}
const closeCheckin = () => { $('ci').hidden = true; };
bindRoutine($('ciBody'), () => CI.routine);
bindChips($('ciSym'), () => CI.sym);
$('ciLater').onclick = () => { try { localStorage.setItem('caneta-ci-adiado', new Date().toDateString()); } catch { /* nada */ } closeCheckin(); };
$('ci').addEventListener('keydown', (e) => { if (e.key === 'Escape') $('ciLater').click(); });
$('ciNow').onclick = openCheckin;
$('ciSave').onclick = () => {
  const w = $('ciW').value.trim();
  if (w && num(w) === null) { $('ciErr').textContent = 'Peso inválido.'; return; }
  const vals = routineValues(CI.routine), notes = $('ciNotes').value.trim();
  if (!Object.keys(vals).length && !Object.keys(CI.sym).length && !notes && !w) { $('ciErr').textContent = 'Responda pelo menos uma pergunta.'; return; }
  const prev = entries.find((x) => x.id === CI.id);
  const rec = { ...(prev || {}), id: CI.id || uid(), kind: 'diary', checkin: true, at: prev?.at || localStr(new Date()), symptoms: { ...CI.sym }, notes, weight: w ? num(w) : (prev?.weight ?? null), created: prev?.created || Date.now(), updated: Date.now() };
  ROUTINE_KEYS.forEach((k) => { delete rec[k]; });
  Object.assign(rec, vals);
  put(rec); closeCheckin(); showToast('Obrigado! Registro do dia salvo.');
};
function maybeCheckin() {
  let adiado = '';
  try { adiado = localStorage.getItem('caneta-ci-adiado') || ''; } catch { /* nada */ }
  if ((entries.length || settings.welcomed) && $('wel').hidden && checkinDue() && adiado !== new Date().toDateString() && $('ci').hidden) openCheckin();
}

/* ---------- diário ---------- */
function renderBars(list) {
  const since = Date.now() - 30 * DAY, c = {};
  list.forEach((e) => { if (new Date(e.at) >= since) Object.keys(e.symptoms || {}).forEach((k) => { if (e.symptoms[k]) c[k] = (c[k] || 0) + 1; }); });
  const top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (!top.length) { $('bars').innerHTML = ''; return; }
  const max = top[0][1];
  $('bars').innerHTML = `<h3>Sintomas mais frequentes nos últimos 30 dias</h3>${top.map(([k, v]) => `<div class="bar"><span>${esc(k)}</span><div><span style="width:${(v / max) * 100}%"></span></div><b>${v}×</b></div>`).join('')}`;
}
function renderList(list) {
  const all = byDate(list), ds = doses(list), f = settings.freq;
  const items = all.filter((e) => filter === 'all' || e.kind === filter);
  const isSample = !entries.length;
  let h = isSample ? '<p class="sample">Registros de exemplo para você ver como fica. Eles somem quando você salvar o primeiro registro.</p>' : '';
  if (!items.length) h += '<p class="empty">Nenhum registro neste filtro.</p>';
  h += items.slice(0, shown).map((e) => {
    const sym = Object.entries(e.symptoms || {}).filter(([, l]) => l);
    let interval = '';
    if (e.kind === 'dose') {
      const i = ds.findIndex((x) => x.id === e.id), p = ds[i + 1];
      if (p) { const d = Math.round((new Date(e.at) - new Date(p.at)) / DAY), late = d - f; interval = late > 0 ? `<span class="badge late">${d} dias após a anterior · ${late} de atraso</span>` : `<span class="badge">${d} ${d === 1 ? 'dia' : 'dias'} após a anterior</span>`; }
    }
    const routine = [
      num(e.mood) !== null ? `Humor: ${MOOD[e.mood]}` : '', num(e.appetite) !== null ? `Fome: ${APPETITE[e.appetite]}` : '', num(e.energy) !== null ? `Energia: ${ENERGY[e.energy]}` : '',
      num(e.meals) !== null ? `${e.meals} refeições` : '', num(e.water) !== null ? `${e.water} copos de água` : '', e.bowel === 'sim' ? 'intestino funcionou' : e.bowel === 'nao' ? 'intestino não funcionou' : '',
      ...MEASURES.filter(([k]) => num(e[k]) !== null).map(([k, l, u]) => `${l}: ${fmtN(num(e[k]))} ${u}`),
    ].filter(Boolean);
    const food = [...(e.foodQ || []), ...(e.foods || []).map((x) => x.split(' (')[0])];
    const kindTxt = e.kind === 'dose' ? 'Aplicação' : e.kind === 'event' ? (EVENT_TYPES[e.evType] || 'Consulta') : (e.checkin ? 'Perguntas do dia' : 'Diário');
    return `<article class="entry ${e.kind}">
      <div class="e-top"><span class="e-date">${esc(fmtDate(e.at))} <span class="e-kind">${esc(fmtTime(e.at))}</span></span><span class="e-kind">${esc(kindTxt)}</span></div>
      ${e.kind === 'dose' ? `<p class="e-main"><b>${esc(fmtN(e.dose))} mg</b> · ${esc(e.med)} · ${esc(siteName(e.site))}${e.lot ? ` · lote ${esc(e.lot)}` : ''}</p>` : ''}
      ${e.kind === 'event' && e.title ? `<p class="e-main"><b>${esc(e.title)}</b></p>` : ''}
      ${interval ? `<p class="e-main">${interval}</p>` : ''}
      ${num(e.weight) !== null ? `<p class="e-main">Peso: ${esc(fmtN(num(e.weight)))} kg</p>` : ''}
      ${routine.length ? `<p class="e-main">${esc(routine.join(' · '))}</p>` : ''}
      ${sym.length ? `<div class="e-sym">${sym.map(([k, l]) => `<span class="l${l}${ALERTS.includes(k) ? ' al' : ''}">${esc(k)} · ${LV[l]}</span>`).join('')}</div>` : ''}
      ${food.length ? `<div class="e-sym">${food.map((x) => `<span class="food">${esc(x)}</span>`).join('')}</div>` : ''}
      ${e.notes ? `<p class="e-notes">${esc(e.notes)}</p>` : ''}
      ${isSample ? '' : `<div class="e-act"><button type="button" data-edit="${esc(e.id)}">Editar</button><button type="button" class="danger" data-del="${esc(e.id)}">Apagar</button></div>`}
    </article>`;
  }).join('');
  $('list').innerHTML = h;
  $('moreBtn').hidden = items.length <= shown;
}
$('moreBtn').onclick = () => { shown += 30; renderList(view()); };
document.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { filter = b.dataset.f; shown = 30; document.querySelectorAll('[data-f]').forEach((x) => x.setAttribute('aria-pressed', x === b)); renderList(view()); }; });
$('list').addEventListener('click', (e) => {
  const ed = e.target.closest('[data-edit]'), dl2 = e.target.closest('[data-del]');
  if (ed) editEntry(ed.dataset.edit);
  if (dl2) { const rec = entries.find((x) => x.id === dl2.dataset.del); if (!rec) return; lastDeleted = rec; if (S.editing === rec.id) resetForm(); del(rec.id); showToast('Registro apagado.', true); }
});
function showToast(m, undo) {
  $('toastMsg').textContent = m; $('undoBtn').hidden = !undo; $('toast').classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), undo ? 7000 : 2800);
}
$('undoBtn').onclick = () => { if (lastDeleted) { put(lastDeleted); lastDeleted = null; } $('toast').classList.remove('on'); };

$('csvBtn').onclick = async () => {
  if (!entries.length) { showToast('Ainda não há registros seus para copiar.'); return; }
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lab = { mood: MOOD, appetite: APPETITE, energy: ENERGY };
  const cols = ['Data', 'Hora', 'Tipo', 'Medicamento', 'Dose (mg)', 'Local', 'Lote', 'Sintomas', 'Peso (kg)', 'Humor', 'Fome', 'Energia', 'Refeições', 'Água (copos)', 'Intestino', 'Como comeu', 'O que comeu', ...MEASURES.map(([, l, u]) => `${l} (${u})`), 'Consulta/exame', 'Observações'];
  const rows = [cols].concat(byDate(entries).reverse().map((e) => [e.at.slice(0, 10), e.at.slice(11, 16), e.kind === 'dose' ? 'Aplicação' : e.kind === 'event' ? 'Consulta/exame' : 'Diário', e.med || '', e.dose !== undefined ? fmtN(e.dose) : '', e.site ? siteName(e.site) : '', e.lot || '',
    Object.entries(e.symptoms || {}).filter(([, l]) => l).map(([k, l]) => `${k} (${LV[l]})`).join('; '), num(e.weight) !== null ? fmtN(num(e.weight)) : '',
    ...['mood', 'appetite', 'energy'].map((k) => (num(e[k]) !== null ? lab[k][e[k]] : '')), e.meals ?? '', e.water ?? '', e.bowel === 'sim' ? 'sim' : e.bowel === 'nao' ? 'não' : '',
    (e.foodQ || []).join('; '), (e.foods || []).join('; '), ...MEASURES.map(([k]) => (num(e[k]) !== null ? fmtN(num(e[k])) : '')), e.kind === 'event' ? `${EVENT_TYPES[e.evType] || ''} ${e.title || ''}` : '', e.notes || '']));
  const txt = rows.map((r) => r.map(q).join(';')).join('\n');
  try { await navigator.clipboard.writeText(txt); showToast('Copiado. Cole numa planilha.'); }
  catch { const b = $('csvBox'); b.style.display = 'block'; b.value = txt; b.select(); showToast('Selecione o texto abaixo e copie.'); }
};

/* ---------- arquivos: baixar, compartilhar, Google Drive ---------- */
const DLERR = { declined: 'Cancelado.', host_unavailable: 'Este app não salva arquivos. Abra no navegador ou no computador.', rate_limited: 'Já há um arquivo aguardando confirmação.' };
// Fora do Claude: no iPhone abre o menu de compartilhar (Salvar em Arquivos, iCloud Drive, Google Drive, Imprimir); no computador, baixa.
async function saveFile(name, data, type) {
  if (inClaude) { if (!dl) throw { code: 'unavailable' }; await dl.save({ filename: name, data }); return true; }
  const file = new File([data], name, { type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  return true;
}
const blobB64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
const CONNERR = (srv) => ({
  needs_reauth: `Reconecte o ${srv} em Configurações › Conectores do claude.ai e tente de novo.`,
  server_not_connected: `O ${srv} não está conectado à sua conta. Conecte em Configurações › Conectores do claude.ai.`,
  not_in_manifest: `O acesso ao ${srv} não foi permitido para esta página.`,
  approval_required: `É preciso aprovar o acesso ao ${srv} quando o Claude pedir.`,
  selection_required: `Escolha qual conta do ${srv} usar quando o Claude perguntar.`,
  blocked_by_policy: `O ${srv} não está disponível aqui.`,
});
async function driveSave(name, data, mime) {
  const call = (args) => mcp.callTool('Google Drive', 'create_file', args, { cache: false });
  const folder = async () => {
    const r = await call({ title: 'Diário da caneta', contentMimeType: 'application/vnd.google-apps.folder' });
    const id = r.payload?.id || r.payload?.file?.id || null;
    if (id) { settings.driveFolder = id; putSettings(); }
    return id;
  };
  const body = { title: name, contentMimeType: mime, disableConversionToGoogleType: true, ...(typeof data === 'string' ? { textContent: data } : { base64Content: await blobB64(data) }) };
  let parent = settings.driveFolder || await folder();
  try { return await call(parent ? { ...body, parentId: parent } : body); }
  catch (e) {
    if (e?.code !== 'tool_error' || !parent) throw e;
    settings.driveFolder = null; parent = await folder();
    return call(parent ? { ...body, parentId: parent } : body);
  }
}

/* ---------- lembretes ---------- */
function fillSettingsForms() {
  const r = remDefaults();
  $('rDay').value = r.day; $('rTime').value = r.time; $('rBefore').value = r.before; $('cOn').checked = r.cOn; $('cTime').value = r.cTime; $('cWhen').value = r.cWhen;
  $('rDayWrap').hidden = settings.freq === 1;
  $('pQ').value = settings.rep?.q || '';
  const p = settings.profile || {};
  if (!p.name && settings.rep?.name) p.name = settings.rep.name;
  $('tName').value = p.name || ''; $('tBirth').value = p.birth || ''; $('tSex').value = p.sex || ''; $('tFreq').value = String(settings.freq);
  $('tReason').innerHTML = reasonChips(p.reason);
  $('tStart').value = p.startDate || ''; $('tHeight').value = p.height || ''; $('tStartW').value = p.startWeight || ''; $('tGoal').value = p.goal || '';
  renderWho();
  $('tDoctor').value = p.doctor || ''; $('tMeds').value = p.otherMeds || ''; $('tCond').value = p.conditions || '';
  if (settings.rem?.gcalAt) { $('gcalBtn').textContent = 'Criar de novo no Google Agenda'; }
}
const readRem = () => ({ day: +$('rDay').value, time: $('rTime').value || '09:00', before: +$('rBefore').value, cOn: $('cOn').checked, cTime: $('cTime').value || '20:00', cWhen: $('cWhen').value, gcalAt: remDefaults().gcalAt || 0 });
['rDay', 'rTime', 'rBefore', 'cOn', 'cTime', 'cWhen'].forEach((id) => $(id).addEventListener('change', () => { settings.rem = readRem(); putSettings(); renderToday(); }));
let debT = 0;
const debounced = (fn) => { clearTimeout(debT); debT = setTimeout(fn, 700); };
$('pQ').addEventListener('input', () => debounced(() => { settings.rep = { ...(settings.rep || {}), q: $('pQ').value }; putSettings(); }));
const reasonChips = (sel) => REASONS.map((r) => `<button type="button" class="chip opt" data-o="${esc(r)}" aria-pressed="${(sel || []).includes(r)}">${esc(r)}</button>`).join('');
const toggleChip = (e) => { const b = e.target.closest('[data-o]'); if (!b) return false; b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); return true; };
const pickedChips = (el) => [...el.querySelectorAll('[aria-pressed=true]')].map((b) => b.dataset.o);
function saveProfile() {
  settings.profile = { ...settings.profile, name: $('tName').value.trim(), birth: $('tBirth').value, sex: $('tSex').value, reason: pickedChips($('tReason')),
    startDate: $('tStart').value, height: $('tHeight').value.trim(), startWeight: $('tStartW').value.trim(), goal: $('tGoal').value.trim(), doctor: $('tDoctor').value.trim(), otherMeds: $('tMeds').value.trim(), conditions: $('tCond').value.trim() };
  putSettings(); renderStats(view()); renderPrev(); renderWho(); msg('tMsg', 'Salvo.');
}
['tName', 'tBirth', 'tSex', 'tStart', 'tHeight', 'tStartW', 'tGoal', 'tDoctor', 'tMeds', 'tCond'].forEach((id) => $(id).addEventListener('input', () => debounced(saveProfile)));
$('tReason').addEventListener('click', (e) => { if (toggleChip(e)) debounced(saveProfile); });
$('tFreq').onchange = (e) => { settings.freq = +e.target.value; $('rDayWrap').hidden = settings.freq === 1; putSettings(); render(); msg('tMsg', 'Salvo.'); };
function renderWho() {
  const p = settings.profile || {}, a = ageFrom(p.birth);
  $('pWho').textContent = p.name ? `Paciente: ${p.name}${a !== null ? `, ${a} anos` : ''}. Para mudar, vá em Perfil.` : 'Informe seu nome em Perfil para ele aparecer no relatório.';
}
function msg(id, t, bad) { const m = $(id); m.textContent = t; m.classList.toggle('bad', !!bad); }
const whenTxt = (d) => d.toLocaleString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

$('icsBtn').onclick = async () => {
  const ev = plan(readRem(), settings.freq, doses(entries)[0]);
  try {
    if (!await saveFile('lembretes-diario-caneta.ics', ics(ev), 'text/calendar')) return;
    msg('remMsg', `${ev.length} lembrete${ev.length > 1 ? 's' : ''} prontos. Abra o arquivo para pôr na agenda. Primeiro aviso: ${whenTxt(ev[0].start)}.`);
  } catch (e) { msg('remMsg', DLERR[e?.code] || 'Não foi possível criar o arquivo agora.', true); }
};
$('gcalBtn').onclick = async () => {
  const ev = plan(readRem(), settings.freq, doses(entries)[0]), b = $('gcalBtn');
  let ok = 0;
  b.disabled = true; msg('remMsg', 'Criando no Google Agenda…');
  const iso = (d) => `${localStr(d)}:00`;
  try {
    for (const e of ev) {
      await mcp.callTool('Google Calendar', 'create_event', { summary: e.title, description: e.text, startTime: iso(e.start), endTime: iso(new Date(e.start.getTime() + e.dur * 6e4)),
        recurrenceData: [`RRULE:${e.rule}`], overrideReminders: [{ method: 'popup', minutes: e.alarm }], availability: 'AVAILABILITY_FREE' }, { cache: false });
      ok++;
    }
    msg('remMsg', `Pronto: ${ok} lembrete${ok > 1 ? 's' : ''} no seu Google Agenda. O primeiro é ${whenTxt(ev[0].start)}.`);
  } catch (e) {
    msg('remMsg', (ok ? `${ok} de ${ev.length} criados. ` : '') + (CONNERR('Google Agenda')[e?.code] || 'Não deu para confirmar no Google Agenda. Veja lá se os eventos apareceram antes de tentar de novo.'), true);
  }
  if (ok) { settings.rem = { ...readRem(), gcalAt: Date.now() }; putSettings(); b.textContent = 'Criar de novo no Google Agenda'; }
  b.disabled = false;
};

/* ---------- relatório ---------- */
const days = () => +$('pPer').value;
function renderPrev() {
  if (!entries.length) { $('pPrev').innerHTML = '<div><small>Ainda sem registros seus</small><b>—</b></div>'; return; }
  const d = reportData(entries, { days: days(), freq: settings.freq, profile: settings.profile });
  const cells = [['Aplicações', d.ds.length], ['No prazo', d.onTime !== null ? `${Math.round(d.onTime * 100)}%` : '—'],
    ['Peso desde o início', d.lossKg !== null ? `${d.lossKg > 0 ? '+' : ''}${fmtN(d.lossKg, 1)} kg` : '—'], ['Dias com perguntas respondidas', d.routine.days], ['Sinais de alerta', d.alerts.length]];
  $('pPrev').innerHTML = cells.map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('');
}
$('pPer').onchange = renderPrev;

const loadScript = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('lib')); document.head.appendChild(s); });
async function libs() {
  // No app instalado, as bibliotecas vêm da pasta vendor (funciona sem internet); no Claude, do endereço público.
  const src = inClaude ? { pdf: 'https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js', tab: 'https://cdn.jsdelivr.net/npm/jspdf-autotable@5.0.8/dist/jspdf.plugin.autotable.min.js' }
    : { pdf: 'vendor/jspdf.umd.min.js', tab: 'vendor/jspdf.plugin.autotable.min.js' };
  if (!window.jspdf) await loadScript(src.pdf);
  if (!window.jspdf_autotable && !window.jspdf.jsPDF.API.autoTable) await loadScript(src.tab);
  return { jsPDF: window.jspdf.jsPDF, autoTable: (doc, o) => (window.jspdf_autotable?.autoTable ? window.jspdf_autotable.autoTable(doc, o) : doc.autoTable(o)) };
}
// Mapa do relatório: o corpo com a quantidade de aplicações em cada região.
const MAP_STYLE = '<style>.fig{fill:#eef3f6}.fig.body{stroke:#2c4a63;stroke-width:1.6}.ln{fill:none;stroke:#8aa2b5;stroke-width:1.2;stroke-linecap:round}.ln.soft{opacity:.6}.navel{fill:#2c4a63}.figlbl{font:600 13px sans-serif;fill:#4f6a6c}.zfill{fill:#d4e4f1}.cnt{font:700 12px sans-serif;fill:#fff;text-anchor:middle;dominant-baseline:central}</style>';
function mapImage(counts) {
  const byRegion = {};
  Object.entries(counts).forEach(([id, n]) => { const r = siteById[id]?.r; if (r) byRegion[r] = (byRegion[r] || 0) + n; });
  const W = 430, H = 456;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 3}" height="${H * 3}">${MAP_STYLE}<rect width="${W}" height="${H}" fill="#fff"/>` +
    overviewSvg({ dot: (s) => (counts[s.id] ? (() => { const [x, y] = toOverview(s); return `<circle cx="${x}" cy="${y}" r="2.6" fill="#28a745" stroke="#1e7e34" stroke-width=".8"/>`; })() : '') }) +
    REGIONS.filter((g) => byRegion[g.id]).map((g) => `<circle cx="${g.zone.cx}" cy="${g.zone.cy - g.zone.ry - 9}" r="9" fill="#1d3f94"/><text class="cnt" x="${g.zone.cx}" y="${g.zone.cy - g.zone.ry - 9}">${byRegion[g.id]}</text>`).join('') + '</svg>';
  return new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = W * 3; c.height = H * 3; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); try { ok({ data: c.toDataURL('image/jpeg', 0.85), ratio: H / W }); } catch (e) { no(e); } };
    img.onerror = no; img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}
// Logotipo do relatório: o ícone do app com os cantos arredondados.
function logoImage() {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => {
      const S2 = 240, c = document.createElement('canvas'); c.width = c.height = S2;
      const x = c.getContext('2d'); x.beginPath(); x.roundRect(0, 0, S2, S2, S2 * 0.22); x.clip(); x.drawImage(img, 0, 0, S2, S2);
      try { ok(c.toDataURL('image/png')); } catch { ok(null); }
    };
    img.onerror = () => ok(null); img.src = 'icones/icone-512.png';
  });
}
async function makePdf() {
  const lib = await libs();
  const logo = await logoImage();
  const d = reportData(entries, { days: days(), freq: settings.freq, profile: settings.profile });
  let img = null; try { img = await mapImage(d.sites); } catch { /* sem imagem, só a tabela */ }
  return buildPdf(lib, d, { name: (settings.profile?.name || '').trim(), questions: $('pQ').value.trim(), profile: settings.profile, freq: settings.freq, mapImage: img, logo }).output('blob');
}
const pdfName = () => `relatorio-caneta-${localStr(new Date()).slice(0, 10)}.pdf`;
async function withPdf(btn, fn) {
  if (!entries.length) { msg('pdfMsg', 'Ainda não há registros seus para o relatório.', true); return; }
  btn.disabled = true; msg('pdfMsg', 'Montando o relatório…');
  let blob;
  try { blob = await makePdf(); } catch { msg('pdfMsg', 'Não foi possível montar o PDF agora. Tente de novo.', true); btn.disabled = false; return; }
  try { await fn(blob); } catch (e) { msg('pdfMsg', DLERR[e?.code] || CONNERR('Google Drive')[e?.code] || 'Não foi possível concluir agora.', true); }
  btn.disabled = false;
}
$('pdfBtn').onclick = () => withPdf($('pdfBtn'), async (blob) => {
  if (await saveFile(pdfName(), blob, 'application/pdf')) msg('pdfMsg', 'Relatório pronto em A4. Imprima e leve à consulta.'); else msg('pdfMsg', '');
});
$('printBtn').onclick = () => {
  // Abre a janela antes de montar o PDF: depois de esperar, o navegador bloqueia janelas novas.
  const iosShare = matchMedia('(pointer: coarse)').matches && !!navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] });
  const w = iosShare ? null : window.open('', '_blank');
  withPdf($('printBtn'), async (blob) => {
    if (w) { w.location.href = URL.createObjectURL(blob); msg('pdfMsg', 'O relatório abriu em outra aba. Use Imprimir de lá, em papel A4.'); }
    else if (await saveFile(pdfName(), blob, 'application/pdf')) msg('pdfMsg', 'Escolha Imprimir no menu de compartilhar.');
  });
};
$('pdfDrive').onclick = () => withPdf($('pdfDrive'), async (blob) => {
  await driveSave(pdfName(), blob, 'application/pdf');
  msg('pdfMsg', 'Relatório salvo no Google Drive, na pasta Diário da caneta.');
});

/* ---------- cópia de segurança ---------- */
const CLOUDS = {
  icloud: ['iCloud Drive', 'no iCloud Drive', 'No menu que abrir, toque em Salvar em Arquivos e escolha iCloud Drive.'],
  gdrive: ['Google Drive', 'no Google Drive', 'No menu que abrir, toque no Google Drive (precisa do app dele) ou em Salvar em Arquivos.'],
  onedrive: ['OneDrive', 'no OneDrive', 'No menu que abrir, toque no OneDrive (precisa do app dele) ou em Salvar em Arquivos.'],
  dropbox: ['Dropbox', 'no Dropbox', 'No menu que abrir, toque no Dropbox (precisa do app dele) ou em Salvar em Arquivos.'],
  outro: ['', '', 'No menu que abrir, escolha onde guardar o arquivo.'],
};
const isApple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
const cloud = () => { const k = settings.cloud in CLOUDS ? settings.cloud : (isApple ? 'icloud' : 'gdrive'); const [n, em, how] = CLOUDS[k]; return { k, n, em, how }; };
const canShareFiles = () => { try { return !!navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.json', { type: 'application/json' })] }); } catch { return false; } };
const agoDays = (t) => { const d = Math.floor((Date.now() - t) / DAY); return d === 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`; };
function renderBackup() {
  const c = cloud(), t = settings.lastBackup;
  $('bkCloud').value = c.k;
  $('bkSave').textContent = inClaude ? 'Baixar cópia' : c.n ? `Salvar ${c.em}` : 'Salvar cópia';
  $('bkCloud').closest('label').hidden = inClaude;
  $('bkHow').textContent = inClaude ? 'O arquivo vai para os seus downloads. Depois, guarde-o na sua nuvem.'
    : canShareFiles() ? c.how : `O arquivo vai para Downloads. Depois, leve-o para ${c.n ? `a pasta do ${c.n}` : 'onde quiser guardar'}.`;
  $('bkState').textContent = (t ? `Última cópia: ${agoDays(t)}.` : 'Nenhuma cópia ainda.') + (mode === 'db' ? '' : ' A gente lembra uma vez por semana.');
  $('dados').classList.toggle('alert', backupDue());
  $('bkLead').textContent = mode === 'db'
    ? 'Seus registros já ficam salvos na sua conta Claude. As cópias abaixo são um cuidado a mais.'
    : 'Seus registros ficam neste aparelho. Com uma cópia na sua nuvem, nada se perde se o app for apagado.';
}
$('bkCloud').onchange = (e) => { settings.cloud = e.target.value; putSettings(); renderBackup(); renderToday(); };
const bkName = () => `diario-caneta-copia-${localStr(new Date()).slice(0, 10)}.json`;
const markBackup = () => { settings.lastBackup = Date.now(); putSettings(); renderBackup(); renderToday(); };
$('bkSave').onclick = async () => {
  try { if (await saveFile(bkName(), backupText(entries, settings), 'application/json')) { markBackup(); msg('bkMsg', `Pronto! Cópia salva${cloud().em ? ` ${cloud().em}` : ''}.`); } }
  catch (e) { msg('bkMsg', DLERR[e?.code] || 'Não foi possível salvar a cópia agora.', true); }
};

/* ---------- pasta do computador ---------- */
let folderH = null, folderState = 'none';
async function renderFolder() {
  if (!folderH) folderState = 'none';
  else { try { folderState = await permissao(folderH, false); } catch { folderState = 'prompt'; } }
  const n = folderH?.name ? `“${folderH.name}”` : 'escolhida';
  $('folderTxt').textContent = folderState === 'granted' ? `Salvando sozinho na pasta ${n}${settings.lastFolder ? `. Última cópia: ${agoDays(settings.lastFolder)}` : ''}.`
    : folderState === 'prompt' ? `A pasta ${n} está guardada. O navegador pede um toque para voltar a salvar sozinho.`
    : 'Escolha a pasta do iCloud Drive, Google Drive ou OneDrive no computador. A cópia vai sozinha para a nuvem, todo dia.';
  $('folderPick').textContent = folderH ? 'Trocar pasta' : 'Escolher pasta';
  $('folderPick').className = folderH ? 'btn ghost' : 'btn';
  $('folderOk').hidden = folderState !== 'prompt';
  $('folderOff').hidden = !folderH;
  renderToday(); renderBackup();
}
async function writeFolder() {
  if (!folderH || !entries.length) return;
  try {
    if ((await permissao(folderH, false)) !== 'granted') { renderFolder(); return; }
    await gravarNaPasta(folderH, bkName(), backupText(entries, settings));
    settings.lastFolder = Date.now(); settings.lastBackup = Date.now(); putSettings();
  } catch { msg('bkMsg', 'Não consegui gravar na pasta escolhida. Confira se ela ainda existe.', true); }
  renderFolder();
}
$('folderPick').onclick = async () => {
  try { folderH = await escolherPasta(); await writeFolder(); msg('bkMsg', 'Pasta escolhida. A partir de agora, a cópia é automática.'); }
  catch (e) { if (e?.name !== 'AbortError') msg('bkMsg', 'Não foi possível usar essa pasta. Tente outra.', true); }
};
$('folderOk').onclick = async () => { try { if ((await permissao(folderH, true)) === 'granted') await writeFolder(); else renderFolder(); } catch { renderFolder(); } };
$('folderOff').onclick = async () => { try { await esquecerPasta(); } catch { /* nada */ } folderH = null; renderFolder(); msg('bkMsg', 'Cópia na pasta desligada.'); };
async function initFolder() {
  if (inClaude || !pastaPossivel()) return;
  $('folderBox').hidden = false;
  try { folderH = await lerPasta(); } catch { folderH = null; }
  await renderFolder();
  writeFolder();
}

/* ---------- cópias automáticas ---------- */
let snapT = 0, snapOk = true;
const snapSoon = () => { clearTimeout(snapT); snapT = setTimeout(snapNow, 2500); };
async function snapNow() {
  if (!entries.length) return;
  if (!snapOk) { writeFolder(); return; }
  try { await guardar(localStr(new Date()).slice(0, 10), backupText(entries, settings), entries.length); renderSnaps(); }
  catch { snapOk = false; $('snapBox').hidden = true; }
  writeFolder();
}
async function renderSnaps() {
  let list;
  try { list = await listar(); } catch { snapOk = false; $('snapBox').hidden = true; return; }
  $('snapBox').hidden = false;
  const sel = $('snapSel'), keep = sel.value;
  sel.innerHTML = list.length ? list.map((c) => `<option value="${esc(c.dia)}">${esc(new Date(`${c.dia}T12:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }))} · ${c.registros} registro${c.registros === 1 ? '' : 's'}</option>`).join('')
    : '<option value="">nenhuma ainda: a primeira sai com o próximo registro</option>';
  if (list.some((c) => c.dia === keep)) sel.value = keep;
  $('snapRestore').disabled = !list.length;
}
$('snapRestore').onclick = async () => {
  const dia = $('snapSel').value; if (!dia) return;
  try {
    const bk = parseBackup(await ler(dia));
    const r = mergeEntries(entries, bk.entries);
    for (const x of r.changed) await put(x, true);
    render();
    msg('bkMsg', r.novos || r.atualizados ? `Recuperado: ${r.novos} registro${r.novos === 1 ? '' : 's'} que tinha${r.novos === 1 ? '' : 'm'} sumido.` : 'Nada para recuperar: tudo desta cópia já está no diário.');
  } catch { msg('bkMsg', 'Não foi possível ler esta cópia.', true); }
};

// No Claude: uma cópia por semana no Google Drive, sozinha, quando há registros novos.
let autoBusy = false;
async function autoDriveRun(force) {
  if (autoBusy || !settings.autoDrive || !mcp || mode !== 'db' || !entries.length) return;
  const lastChange = Math.max(...entries.map((e) => e.updated || e.created || 0));
  if (!force && settings.lastDrive && (Date.now() - settings.lastDrive < 7 * DAY || lastChange <= settings.lastDrive)) return;
  autoBusy = true;
  try {
    await driveSave(bkName(), backupText(entries, settings), 'application/json');
    settings.lastDrive = Date.now(); markBackup();
  } catch (e) {
    msg('bkMsg', `A cópia automática no Google Drive não foi feita. ${CONNERR('Google Drive')[e?.code] || 'Ela tenta de novo na próxima vez que você abrir o diário.'}`, true);
  }
  autoBusy = false; renderAutoDrive();
}
function renderAutoDrive() {
  $('autoDriveBox').hidden = !mcp || mode !== 'db';
  $('autoDrive').checked = !!settings.autoDrive;
  const t = settings.lastDrive;
  $('autoDriveTxt').textContent = !settings.autoDrive ? 'Desligada. Ao ligar, o Claude pede uma vez a sua autorização para usar o Google Drive.'
    : t ? `Última cópia automática: ${new Date(t).toLocaleDateString('pt-BR')}. Os arquivos ficam na pasta Diário da caneta.` : 'Ligada. A primeira cópia sai agora.';
}
$('autoDrive').onchange = () => { settings.autoDrive = $('autoDrive').checked; putSettings(); renderAutoDrive(); if (settings.autoDrive) autoDriveRun(!settings.lastDrive); };

$('bkDrive').onclick = async () => {
  const b = $('bkDrive'); b.disabled = true; msg('bkMsg', 'Salvando no Google Drive…');
  try { await driveSave(bkName(), backupText(entries, settings), 'application/json'); settings.lastDrive = Date.now(); markBackup(); renderAutoDrive(); msg('bkMsg', 'Cópia salva no Google Drive, na pasta Diário da caneta.'); }
  catch (e) { msg('bkMsg', CONNERR('Google Drive')[e?.code] || 'Não deu para confirmar no Google Drive. Veja lá se o arquivo apareceu antes de tentar de novo.', true); }
  b.disabled = false;
};
$('bkFile').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    const bk = parseBackup(await f.text());
    const wasEmpty = !entries.length;
    const r = mergeEntries(entries, bk.entries);
    for (const x of r.changed) await put(x, true);
    const p = settings.profile || {};
    settings.profile = { ...(bk.settings.profile || {}), ...Object.fromEntries(Object.entries(p).filter(([, v]) => v)) };
    if (!settings.rem && bk.settings.rem) settings.rem = bk.settings.rem;
    if (wasEmpty && bk.settings.freq) settings.freq = bk.settings.freq;
    settings.welcomed = settings.welcomed || bk.settings.welcomed || Date.now();
    putSettings(); fillSettingsForms(); render();
    msg('bkMsg', `Cópia restaurada: ${r.novos} registro${r.novos === 1 ? '' : 's'} novo${r.novos === 1 ? '' : 's'}${r.atualizados ? ` e ${r.atualizados} atualizado${r.atualizados === 1 ? '' : 's'}` : ''}.`);
  } catch (err) { msg('bkMsg', err.message || 'Não foi possível restaurar esta cópia.', true); }
};

/* ---------- boas-vindas e cadastro ---------- */
const WSTEPS = 6;
let wStep = 0;
$('wMed').innerHTML = Object.keys(MEDS).map((m) => `<option>${esc(m)}</option>`).join('');
function openWelcome() {
  const p = settings.profile || {};
  $('wName').value = p.name || ''; $('wBirth').value = p.birth || ''; $('wSex').value = p.sex || '';
  $('wHeight').value = p.height || ''; $('wWeight').value = ''; $('wGoal').value = p.goal || '';
  $('wMed').value = settings.med in MEDS ? settings.med : Object.keys(MEDS)[0]; $('wFreq').value = String(settings.freq); $('wStart').value = p.startDate || '';
  $('wReason').innerHTML = reasonChips(p.reason); $('wDoctor').value = p.doctor || ''; $('wMeds').value = p.otherMeds || ''; $('wCond').value = p.conditions || '';
  const r = remDefaults(); $('wCi').checked = r.cOn; $('wCiTime').value = r.cTime; $('wCloud').value = cloud().k;
  $('wPriv').textContent = mode === 'db' ? 'Seus dados ficam na sua conta Claude, visíveis só para você.' : 'Seus dados ficam neste aparelho, com uma cópia automática por dia. Uma vez por semana, a gente lembra de guardar uma cópia na sua nuvem.';
  wStep = 0; wInfo(); showStep(); $('wel').hidden = false; $('welNext').focus();
}
function showStep() {
  document.querySelectorAll('#wel .wstep').forEach((el) => { el.hidden = +el.dataset.step !== wStep; });
  $('welDots').innerHTML = Array.from({ length: WSTEPS }, (_, i) => `<i class="${i === wStep ? 'on' : ''}"></i>`).join('');
  const last = wStep === WSTEPS - 1, n = $('wName').value.trim().split(/\s+/)[0];
  $('welBack').hidden = wStep === 0;
  $('welNext').textContent = wStep === 0 ? 'Vamos começar' : last ? 'Começar meu diário' : 'Continuar';
  $('welSkip').hidden = last;
  $('welSkip').textContent = wStep === 0 ? 'Agora não, quero só conhecer o app' : 'Pular esta etapa';
  $('wT2').textContent = n ? `${n}, qual é o seu ponto de partida?` : 'Seu ponto de partida';
  $('wDoneT').textContent = n ? `Tudo pronto, ${n}!` : 'Tudo pronto!';
  $('wel').querySelector('.sheet').scrollTop = 0;
  $('wel').setAttribute('aria-labelledby', $('wel').querySelector(`[data-step="${wStep}"] h2`).id || 'welT0');
}
function wInfo() {
  const a = ageFrom($('wBirth').value);
  $('wAge').textContent = a !== null ? `${a} anos.` : '';
  const h = num($('wHeight').value), w = num($('wWeight').value), g = num($('wGoal').value);
  const bad = ['wHeight', 'wWeight', 'wGoal'].some((id) => $(id).value.trim() && num($(id).value) === null);
  $('wBmi').textContent = bad ? 'Confira os números: use só algarismos, como 92,5.'
    : h && w ? `IMC hoje: ${fmtN(w / (h / 100) ** 2, 1)}.${g && g < w ? ` Até a meta faltam ${fmtN(w - g, 1)} kg. Um passo de cada vez.` : ''}` : '';
  $('wBmi').classList.toggle('err', bad);
  return !bad;
}
['wBirth', 'wHeight', 'wWeight', 'wGoal'].forEach((id) => $(id).addEventListener('input', wInfo));
$('wName').addEventListener('input', showStepTitles);
function showStepTitles() { const n = $('wName').value.trim().split(/\s+/)[0]; $('wDoneT').textContent = n ? `Tudo pronto, ${n}!` : 'Tudo pronto!'; }
$('wReason').addEventListener('click', toggleChip);
async function finishWelcome(save) {
  if (save) {
    const p = settings.profile || {}, w = num($('wWeight').value);
    settings.profile = { ...p, name: $('wName').value.trim(), birth: $('wBirth').value, sex: $('wSex').value, height: $('wHeight').value.trim(),
      startWeight: p.startWeight || (w !== null ? fmtN(w) : ''), goal: $('wGoal').value.trim(), startDate: $('wStart').value, doctor: $('wDoctor').value.trim(),
      reason: pickedChips($('wReason')), otherMeds: $('wMeds').value.trim(), conditions: $('wCond').value.trim() };
    settings.med = $('wMed').value; settings.freq = +$('wFreq').value; settings.cloud = $('wCloud').value;
    settings.rem = { ...remDefaults(), cOn: $('wCi').checked, cTime: $('wCiTime').value || '20:00' };
    if (w !== null) await put({ id: uid(), kind: 'diary', at: localStr(new Date()), symptoms: {}, weight: w, notes: 'Peso informado no cadastro.', created: Date.now(), updated: Date.now() });
  }
  settings.welcomed = Date.now(); putSettings();
  $('wel').hidden = true; fillSettingsForms(); resetForm(); render(); tab('hoje');
  if (save) showToast(`Seu diário está pronto${firstName() ? `, ${firstName()}` : ''}!`);
}
$('welNext').onclick = () => {
  if (wStep === 2 && !wInfo()) return;
  if (wStep === WSTEPS - 1) { finishWelcome(true); return; }
  wStep++; showStep();
};
$('welBack').onclick = () => { if (wStep > 0) { wStep--; showStep(); } };
$('welSkip').onclick = () => { if (wStep === 0) finishWelcome(false); else { wStep++; showStep(); } };
$('welAgain').onclick = openWelcome;
const maybeWelcome = () => { if (!settings.welcomed && $('wel').hidden) { openWelcome(); return true; } return false; };

/* ---------- tudo ---------- */
function render() {
  const list = view();
  renderStats(list); renderMap(list); renderBars(list); renderList(list); renderToday(); renderPrev(); renderBackup();
}

// Recursos do Claude (salvar arquivos, Google Agenda e Google Drive). Fora dele, o app usa o compartilhar do aparelho.
async function caps() {
  if (!inClaude) { $('printBtn').hidden = false; return; }
  const [d, m] = await Promise.all([window.claude.use('downloads').catch(() => null), window.claude.use('mcp').catch(() => null)]);
  dl = d; mcp = m;
  ['icsBtn', 'pdfBtn', 'bkSave'].forEach((id) => { $(id).hidden = !dl; });
  ['gcalBtn', 'pdfDrive', 'bkDrive'].forEach((id) => { $(id).hidden = !mcp; });
  renderAutoDrive(); autoDriveRun();
  if (!dl && !mcp) { msg('remMsg', 'Abra este diário no Claude ou instale no celular para criar os lembretes.'); msg('pdfMsg', 'Abra este diário no Claude ou instale no celular para baixar o relatório.'); }
}

// App instalado: abre sem internet, se atualiza sozinho quando há versão nova e aceita puxar para atualizar.
async function pwa() {
  $('verTxt').textContent = `Versão ${VERSION}`;
  if (inClaude) return;
  let seen = null;
  try { seen = localStorage.getItem('caneta-versao'); localStorage.setItem('caneta-versao', VERSION); } catch { /* nada */ }
  if (seen && seen !== VERSION) showToast(`App atualizado para a versão ${VERSION}.`);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  try { await navigator.storage?.persist?.(); } catch { /* nada */ }
  const update = async () => {
    try { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); await fetch(location.pathname, { cache: 'reload' }); } catch { /* sem internet: recarrega o que houver */ }
    location.reload();
  };
  $('updBtn').hidden = false;
  $('updBtn').onclick = () => { $('updBtn').disabled = true; $('updBtn').textContent = 'Atualizando…'; update(); };
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (!standalone) return;
  let y0 = null, ready = false;
  document.addEventListener('touchstart', (e) => { y0 = window.scrollY <= 0 && $('ci').hidden && $('wel').hidden && e.touches.length === 1 && !e.target.closest('svg') ? e.touches[0].clientY : null; }, { passive: true });
  document.addEventListener('touchmove', (e) => { if (y0 === null) return; ready = e.touches[0].clientY - y0 > 90; $('pull').classList.toggle('on', ready); }, { passive: true });
  document.addEventListener('touchend', () => { if (ready) { $('pull').textContent = 'Atualizando…'; update(); } y0 = null; ready = false; $('pull').classList.remove('on'); });
}

document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { renderToday(); maybeCheckin(); } });
setInterval(renderToday, 60000);

loadLocal(); resetForm(); fillSettingsForms(); render(); renderSnaps(); snapSoon(); initFolder(); tab(location.hash.slice(1), false); connect(); caps(); pwa();
if (!inClaude) setTimeout(() => { if (!maybeWelcome()) maybeCheckin(); }, 400);
