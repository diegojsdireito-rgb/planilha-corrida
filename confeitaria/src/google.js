// Ligação direta com o Google Agenda, sem servidor: o app cria duas agendas na conta da pessoa (Pedidos e Tarefas)
// e só enxerga essas duas. A permissão do Google vale por pouco tempo e fica só na memória da página.
const ESCOPO = 'https://www.googleapis.com/auth/calendar.app.created';
const API = 'https://www.googleapis.com/calendar/v3/calendars';

// Pedidos: produzir e entregar. Tarefas: o resto (tarefas, resumo da véspera e conferência do estoque).
export const agendaDe = (id) => (/^(fazer|entregar)-/.test(id) ? 'pedidos' : 'tarefas');
// O Google só aceita letras de a até v e números no código do evento: hexadecimal serve.
export const codigo = (id) => `c${[...new TextEncoder().encode(id)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
export function marca(s) { let x = 5381; for (const c of s) x = ((x * 33) ^ c.codePointAt(0)) >>> 0; return x.toString(36); }
export function evento(c) {
  const e = {
    summary: c.titulo, description: c.texto || '',
    start: { dateTime: c.inicio.toISOString() }, end: { dateTime: new Date(+c.inicio + c.dura * 6e4).toISOString() },
    reminders: { useDefault: false, overrides: c.antes === null ? [] : [{ method: 'popup', minutes: c.antes }] },
  };
  return { ...e, id: codigo(c.id), status: 'confirmed', extendedProperties: { private: { app: 'confeitaria', m: marca(JSON.stringify(e)) } } };
}
// O que criar, trocar e apagar para a agenda ficar igual à lista. O que já começou não é mexido.
export function diferenca(querem, tem, agora) {
  const la = new Map(tem.map((e) => [e.id, e])), quer = new Set(querem.map((e) => e.id));
  return {
    criar: querem.filter((e) => !la.has(e.id)),
    trocar: querem.filter((e) => la.has(e.id) && la.get(e.id).extendedProperties?.private?.m !== e.extendedProperties.private.m),
    apagar: tem.filter((e) => !quer.has(e.id) && new Date(e.start?.dateTime || e.start?.date) > agora),
  };
}

let passe = null; // { valor, ate }
export const temPasse = () => !!passe && passe.ate > Date.now() + 6e4;
export const esquecerPasse = () => { const v = passe?.valor; passe = null; if (v) globalThis.google?.accounts?.oauth2?.revoke(v, () => {}); };

let carga;
// Chamar ao abrir a tela, antes do toque: a janela do Google só abre se for pedida dentro do toque.
export const preparar = () => (carga ||= new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
  s.onload = ok; s.onerror = () => { carga = null; s.remove(); no(new Error('sem internet')); };
  document.head.append(s);
}));
export const pronto = () => !!globalThis.google?.accounts?.oauth2;
export function entrar(chave) {
  return new Promise((ok, no) => {
    google.accounts.oauth2.initTokenClient({
      client_id: chave, scope: ESCOPO, prompt: '',
      callback: (r) => {
        if (r.error || !r.access_token) { no(new Error(r.error || 'negado')); return; }
        if (!google.accounts.oauth2.hasGrantedAllScopes(r, ESCOPO)) { no(new Error('sem_escopo')); return; }
        passe = { valor: r.access_token, ate: Date.now() + Number(r.expires_in) * 1e3 }; ok();
      },
      error_callback: (e) => no(new Error(e?.type || 'negado')),
    }).requestAccessToken();
  });
}

async function pedir(metodo, caminho, corpo) {
  const r = await fetch(`${API}${caminho}`, { method: metodo, headers: { Authorization: `Bearer ${passe?.valor}`, ...(corpo ? { 'Content-Type': 'application/json' } : {}) }, body: corpo && JSON.stringify(corpo) });
  if (r.ok) return r.status === 204 ? null : r.json();
  if (r.status === 401) passe = null;
  throw Object.assign(new Error(`google ${r.status}`), { status: r.status });
}
const vai = (id) => `/${encodeURIComponent(id)}`;

// ids = { pedidos, tarefas } já criadas; devolve os ids em uso. `aoCriar` guarda cada agenda assim que ela nasce.
export async function sincronizar(ids, nome, lista, aoCriar) {
  const uso = { ...ids }, agora = new Date();
  for (const [qual, rotulo] of [['pedidos', 'Pedidos'], ['tarefas', 'Tarefas']]) {
    if (uso[qual]) { try { await pedir('GET', vai(uso[qual])); } catch (e) { if (e.status !== 404 && e.status !== 410) throw e; uso[qual] = ''; } }
    if (!uso[qual]) { uso[qual] = (await pedir('POST', '', { summary: nome ? `${rotulo} (${nome})` : rotulo, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone })).id; aoCriar(uso); }
    const cal = `${vai(uso[qual])}/events`, tem = [];
    let pag = '';
    do {
      const r = await pedir('GET', `${cal}?${new URLSearchParams({ timeMin: agora.toISOString(), maxResults: 250, privateExtendedProperty: 'app=confeitaria', ...(pag && { pageToken: pag }) })}`);
      tem.push(...(r.items || [])); pag = r.nextPageToken || '';
    } while (pag);
    const d = diferenca(lista.filter((c) => agendaDe(c.id) === qual).map(evento), tem, agora);
    for (const e of d.criar) {
      // 409: o código já existiu e foi apagado. Trocar o evento o traz de volta.
      try { await pedir('POST', cal, e); } catch (x) { if (x.status !== 409) throw x; await pedir('PUT', `${cal}/${e.id}`, e); }
    }
    for (const e of d.trocar) await pedir('PUT', `${cal}/${e.id}`, e);
    for (const e of d.apagar) { try { await pedir('DELETE', `${cal}/${e.id}`); } catch (x) { if (x.status !== 404 && x.status !== 410) throw x; } }
  }
  return uso;
}
