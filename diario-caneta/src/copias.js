// Cópias automáticas guardadas no próprio aparelho (IndexedDB): uma por dia com mudanças, as dos últimos 30 dias.
// Servem para recuperar registros apagados ou estragados por engano. Não protegem contra apagar o app do aparelho:
// para isso existe a cópia em arquivo (iCloud Drive ou Google Drive).
const DB = 'diario-caneta-copias', STORE = 'copias', CONF = 'config', KEEP = 30;

function open() {
  return new Promise((ok, no) => {
    if (!('indexedDB' in globalThis)) { no(new Error('sem indexedDB')); return; }
    const r = indexedDB.open(DB, 2);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: 'dia' });
      if (!r.result.objectStoreNames.contains(CONF)) r.result.createObjectStore(CONF);
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
function tx(db, mode, fn, store = STORE) {
  return new Promise((ok, no) => {
    const t = db.transaction(store, mode), s = t.objectStore(store);
    const out = fn(s);
    t.oncomplete = () => ok(out && 'result' in out ? out.result : undefined);
    t.onerror = () => no(t.error);
  });
}

// Guarda a cópia do dia (substitui a do mesmo dia) e apaga as mais antigas que 30 dias.
export async function guardar(dia, texto, registros) {
  const db = await open();
  await tx(db, 'readwrite', (s) => s.put({ dia, texto, registros, em: Date.now() }));
  const dias = (await tx(db, 'readonly', (s) => s.getAllKeys())).sort();
  const sobra = dias.slice(0, Math.max(0, dias.length - KEEP));
  if (sobra.length) await tx(db, 'readwrite', (s) => { sobra.forEach((d) => s.delete(d)); });
  db.close();
}

// Lista as cópias, da mais nova para a mais antiga, sem o conteúdo.
export async function listar() {
  const db = await open();
  const todas = await tx(db, 'readonly', (s) => s.getAll());
  db.close();
  return todas.map(({ dia, registros, em }) => ({ dia, registros, em })).sort((a, b) => (a.dia < b.dia ? 1 : -1));
}

export async function ler(dia) {
  const db = await open();
  const c = await tx(db, 'readonly', (s) => s.get(dia));
  db.close();
  return c ? c.texto : null;
}

/* ---------- pasta no computador (Chrome e Edge) ---------- */
// O navegador deixa guardar a pasta escolhida; depois o app grava nela sozinho, uma cópia por dia.
export const pastaPossivel = () => typeof globalThis.showDirectoryPicker === 'function';

export async function escolherPasta() {
  const h = await globalThis.showDirectoryPicker({ id: 'diario-caneta', mode: 'readwrite', startIn: 'documents' });
  const db = await open(); await tx(db, 'readwrite', (s) => s.put(h, 'pasta'), CONF); db.close();
  return h;
}
export async function lerPasta() {
  const db = await open(); const h = await tx(db, 'readonly', (s) => s.get('pasta'), CONF); db.close();
  return h || null;
}
export async function esquecerPasta() {
  const db = await open(); await tx(db, 'readwrite', (s) => s.delete('pasta'), CONF); db.close();
}
// 'granted' grava sem perguntar; 'prompt' precisa de um toque da pessoa (pedir = true só dentro de um clique).
export async function permissao(h, pedir) {
  const o = { mode: 'readwrite' };
  if ((await h.queryPermission(o)) === 'granted') return 'granted';
  return pedir ? h.requestPermission(o) : 'prompt';
}
// Grava o arquivo do dia e deixa só os 30 mais novos do diário nessa pasta.
export async function gravarNaPasta(h, nome, texto) {
  const f = await h.getFileHandle(nome, { create: true });
  const w = await f.createWritable(); await w.write(texto); await w.close();
  const nomes = [];
  for await (const [n, x] of h.entries()) if (x.kind === 'file' && /^diario-caneta-copia-\d{4}-\d{2}-\d{2}\.json$/.test(n)) nomes.push(n);
  nomes.sort();
  for (const n of nomes.slice(0, Math.max(0, nomes.length - KEEP))) await h.removeEntry(n);
}
