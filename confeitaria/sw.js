// Caderno da confeitaria sem internet: guarda no aparelho os arquivos do app e usa a internet só para buscar a versão nova.
// Pedidos, estoque e logotipo não passam por aqui: ficam no localStorage do aparelho.
// Ao mudar arquivos do app, troque a VERSAO aqui e em src/app.js.

const VERSAO = 'confeitaria-v2.4.2';
const ARQUIVOS = [
  './',
  'icones/app-180.png',
  'icones/app-192.png',
  'icones/app-512.png',
  'icones/app-mascara-512.png',
  'index.html',
  'manifest.webmanifest',
  'src/app.js',
  'src/avisos.js',
  'src/chave-google.js',
  'src/copias.js',
  'src/estilos.css',
  'src/exemplo.js',
  'src/google.js',
  'src/impressao.js', 'src/graficos.js',
  'src/motor.js',
  'vendor/pacifico.woff2',
  'vendor/jspdf.plugin.autotable.min.js',
  'vendor/jspdf.umd.min.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSAO)
      .then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('confeitaria-') && n !== VERSAO).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // O próprio sw.js vem sempre da internet: é por ele que o app sabe se conseguiu atualizar.
  if (url.pathname.endsWith('/sw.js')) return;
  // O GitHub Pages permite reaproveitar arquivos por 10 minutos: "no-cache" sempre confere a versão.
  e.respondWith(
    fetch(e.request.url, { cache: 'no-cache' })
      .then((resposta) => {
        if (resposta.ok) {
          const copia = resposta.clone();
          caches.open(VERSAO).then((c) => c.put(e.request, copia));
        }
        return resposta;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((guardado) => guardado ?? caches.match('index.html'))),
  );
});

// Tocar no pop-up abre o app.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => (l[0] ? l[0].focus() : self.clients.openWindow('./index.html'))));
});
