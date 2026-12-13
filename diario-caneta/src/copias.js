// Cópias automáticas guardadas no próprio aparelho (IndexedDB): uma por dia com mudanças, as dos últimos 30 dias.
// Servem para recuperar registros apagados ou estragados por engano. Não protegem contra apagar o app do aparelho:
// para isso existe a cópia em arquivo (iCloud Drive ou Google Drive).
const DB = 'diario-caneta-copias', STORE = 'copias', KEEP = 30;

function open() {
  return new Promise((ok, no) => {
    if (!('indexedDB' in globalThis)) { no(new Error('sem indexedDB')); return; }
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'dia' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
function tx(db, mode, fn) {
  return new Promise((ok, no) => {
    const t = db.transaction(STORE, mode), s = t.objectStore(STORE);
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
