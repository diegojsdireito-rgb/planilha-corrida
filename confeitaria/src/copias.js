// Cópias automáticas em horários marcados. O navegador só deixa rodar com o app aberto:
// se o horário passou com ele fechado, a cópia sai na próxima vez que abrir.
// Vão para dois lugares: dentro do aparelho (IndexedDB), sempre; e na pasta escolhida, onde o navegador permite.
const DB = 'confeitaria-copias', COPIAS = 'copias', CONF = 'config';
export const GUARDA = 30;
export const HORARIOS = { 0: [], 1: ['20:00'], 2: ['12:00', '20:00'], 3: ['08:00', '14:00', '20:00'] };

const pad = (n) => String(n).padStart(2, '0');
export const carimbo = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const nomeArquivo = (quando) => `copia-confeitaria-${quando.replace('T', '-').replace(':', 'h')}.json`;
const ARQUIVO = /^copia-confeitaria-\d{4}-\d{2}-\d{2}-\d{2}h\d{2}\.json$/;

// Último horário marcado que já passou (hoje ou ontem). A cópia está vencida se a última for anterior a ele.
export function vencida(horas, ultima, agora = new Date()) {
  if (!horas.length) return false;
  const l = horas.slice().sort(), h = carimbo(agora), ontem = new Date(agora);
  ontem.setDate(ontem.getDate() - 1);
  const passou = l.filter((x) => `${h.slice(0, 10)}T${x}` <= h).at(-1);
  const marco = passou ? `${h.slice(0, 10)}T${passou}` : `${carimbo(ontem).slice(0, 10)}T${l.at(-1)}`;
  return !ultima || ultima < marco;
}

function abrir() {
  return new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore(COPIAS, { keyPath: 'quando' }); r.result.createObjectStore(CONF); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
async function usar(loja, modo, fn) {
  const db = await abrir();
  try {
    return await new Promise((ok, no) => {
      const t = db.transaction(loja, modo), pedido = fn(t.objectStore(loja));
      t.oncomplete = () => ok(pedido?.result);
      t.onerror = t.onabort = () => no(t.error);
    });
  } finally { db.close(); }
}

export async function guardar(quando, texto) {
  await usar(COPIAS, 'readwrite', (s) => s.put({ quando, texto }));
  const ks = (await listar()).slice(GUARDA);
  if (ks.length) await usar(COPIAS, 'readwrite', (s) => { ks.forEach((k) => s.delete(k)); });
}
export async function manter(n) { const ks = (await listar()).slice(n); if (ks.length) await usar(COPIAS, 'readwrite', (s) => { ks.forEach((k) => s.delete(k)); }); }
// Da mais nova para a mais antiga.
export const listar = async () => (await usar(COPIAS, 'readonly', (s) => s.getAllKeys())).sort().reverse();
export const ler = async (quando) => (await usar(COPIAS, 'readonly', (s) => s.get(quando)))?.texto;

// ---------- Pasta ----------
export const pastaPossivel = () => typeof globalThis.showDirectoryPicker === 'function' && globalThis.self === globalThis.top;
export async function escolherPasta() {
  const p = await showDirectoryPicker({ id: 'confeitaria', mode: 'readwrite', startIn: 'documents' });
  await usar(CONF, 'readwrite', (s) => s.put(p, 'pasta'));
  return p;
}
export const lerPasta = () => usar(CONF, 'readonly', (s) => s.get('pasta'));
export const esquecerPasta = () => usar(CONF, 'readwrite', (s) => s.delete('pasta'));
// pedir = true só dentro de um toque: o navegador mostra a pergunta dele.
export async function autorizada(p, pedir) {
  const o = { mode: 'readwrite' };
  return (await p.queryPermission(o)) === 'granted' || (pedir && (await p.requestPermission(o)) === 'granted');
}
// Grava e deixa na pasta só as cópias mais novas deste app. Nenhum outro arquivo é tocado.
export async function gravarNaPasta(p, quando, texto) {
  const w = await (await p.getFileHandle(nomeArquivo(quando), { create: true })).createWritable();
  await w.write(texto); await w.close();
  const nomes = [];
  for await (const [n, x] of p.entries()) if (x.kind === 'file' && ARQUIVO.test(n)) nomes.push(n);
  for (const n of nomes.sort().reverse().slice(GUARDA)) await p.removeEntry(n);
}
