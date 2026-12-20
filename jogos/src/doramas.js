// Quiz de Doramas: só lógica pura (sorteio, episódios, pontuação, estrelas, conquistas, figurinhas,
// ajudas, loja, desafio do dia e os dados guardados em prefs.doramas). A tela fica em telas/doramas.js.
import { PERGUNTAS, CATEGORIAS, DIFICULDADES } from './doramas-perguntas.js';

export { PERGUNTAS, CATEGORIAS, DIFICULDADES };
export const NIVEIS = ['facil', 'medio', 'dificil', 'expert'];
export const POR_EPISODIO = 10;
export const TEMPO_PERGUNTA = 20; // segundos, quando o relógio está ligado
export const TEMPO_RELOGIO = 60; // modo Contra o relógio
export const VIDAS = 3; // modo Sobrevivência
export const POR_DIA = 5; // Desafio do dia
export const LIMITE_MOEDAS_DIA = 60;
const MAX_RECENTES = 150;

// ---------- Sorteio ----------

// Gerador previsível (mulberry32): o mesmo número de partida dá sempre a mesma sequência.
export function gerador(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function sementeDe(texto) {
  let h = 2166136261;
  for (const ch of String(texto)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function embaralhar(lista, rng = Math.random) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const porId = new Map(PERGUNTAS.map((q) => [q.id, q]));
export const doNivel = (dif) => PERGUNTAS.filter((q) => q.dif === dif);
export const daCategoria = (cat) => PERGUNTAS.filter((q) => q.cat === cat);

// Escolhe n perguntas sem repetir, evitando as vistas há pouco (só usa repetidas se faltar).
export function sortear(lista, n, { rng = Math.random, recentes = [], evitar = [] } = {}) {
  const fora = new Set(evitar);
  const rec = new Set(recentes);
  const base = lista.filter((q) => !fora.has(q.id));
  const novas = embaralhar(base.filter((q) => !rec.has(q.id)), rng);
  // as repetidas entram das mais antigas para as mais novas
  const ordem = new Map(recentes.map((id, k) => [id, k]));
  const velhas = base.filter((q) => rec.has(q.id)).sort((a, b) => ordem.get(a.id) - ordem.get(b.id));
  return [...novas, ...velhas].slice(0, n);
}

// As alternativas aparecem em ordem sorteada; devolve a posição da certa.
export function alternativas(q, rng = Math.random) {
  const opcoes = embaralhar([q.c, ...q.e], rng);
  return { opcoes, certa: opcoes.indexOf(q.c) };
}

// ---------- Episódios (o mapa de temporadas) ----------
// Cada nível é uma temporada; as perguntas do nível são repartidas em episódios fixos de 10
// (sorteio com semente fixa: o mesmo episódio tem sempre as mesmas perguntas).
export const TEMPORADAS = NIVEIS.map((dif, k) => ({ n: k + 1, dif, ...DIFICULDADES[dif] }));
export const EPISODIOS = (() => {
  const lista = [];
  for (const t of TEMPORADAS) {
    const pool = embaralhar(doNivel(t.dif), gerador(sementeDe(`temporada-${t.dif}`)));
    const total = Math.floor(pool.length / POR_EPISODIO);
    for (let e = 0; e < total; e++) {
      lista.push({ n: lista.length + 1, temporada: t.n, dif: t.dif, ep: e + 1, ids: pool.slice(e * POR_EPISODIO, (e + 1) * POR_EPISODIO).map((q) => q.id) });
    }
  }
  return lista;
})();
export const episodio = (n) => EPISODIOS[n - 1];

// 10 de 10 = 3 estrelas; 8 ou 9 = 2; 6 ou 7 = 1; menos que isso não passa.
export function estrelasDe(acertos, total = POR_EPISODIO) {
  const f = total ? acertos / total : 0;
  return f >= 1 ? 3 : f >= 0.8 ? 2 : f >= 0.6 ? 1 : 0;
}
// O episódio n abre quando o anterior tem pelo menos uma estrela.
export const liberado = (dados, n) => n === 1 || (dados.episodios[n - 1] ?? 0) >= 1;
export function proximoEpisodio(dados) {
  for (const ep of EPISODIOS) if (!(dados.episodios[ep.n] >= 1)) return ep.n;
  return EPISODIOS.length;
}
export const totalEstrelas = (dados) => Object.values(dados.episodios).reduce((s, v) => s + v, 0);

// ---------- Pontos ----------
export const BASE_PONTOS = { facil: 100, medio: 150, dificil: 200, expert: 300 };
// combo: acertos seguidos (contando este). A cada 3 seguidos o multiplicador sobe 0,5 (até 3×).
export const multiplicador = (combo) => Math.min(3, 1 + Math.floor(Math.max(0, combo - 1) / 3) * 0.5);
export function pontosDaResposta(dif, combo, segundosSobrando = 0, tempoTotal = TEMPO_PERGUNTA) {
  const base = BASE_PONTOS[dif] ?? 100;
  const rapidez = tempoTotal > 0 ? Math.round(base * 0.5 * Math.max(0, Math.min(1, segundosSobrando / tempoTotal))) : 0;
  return Math.round((base + rapidez) * multiplicador(combo));
}

// ---------- Moedas ----------
export const diaDe = (agora = Date.now()) => {
  const d = new Date(agora);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
// Moedas de um episódio: 5 por estrela na primeira vez; jogando de novo, 3 por estrela nova.
export function moedasDoEpisodio(antes, depois) {
  if (depois <= antes) return 0;
  return antes === 0 ? depois * 5 : (depois - antes) * 3;
}
// Nos outros modos: 1 moeda a cada 2 acertos (no desafio do dia, 3 por acerto, só na primeira vez do dia).
export const moedasDoModo = (modo, acertos) => (modo === 'dia' ? acertos * 3 : modo === 'diaRepetido' ? 0 : Math.floor(acertos / 2));
// Aplica o limite do dia; devolve quantas moedas entram de fato e os dados atualizados.
export function receberMoedas(dados, n, agora = Date.now()) {
  const hoje = diaDe(agora);
  const ja = dados.moedasDia.dia === hoje ? dados.moedasDia.ganhas : 0;
  const ganhas = Math.max(0, Math.min(n, LIMITE_MOEDAS_DIA - ja));
  return { ganhas, dados: { ...dados, moedasDia: { dia: hoje, ganhas: ja + ganhas } } };
}
export function moedasRestantesHoje(dados, agora = Date.now()) {
  return LIMITE_MOEDAS_DIA - (dados.moedasDia.dia === diaDe(agora) ? dados.moedasDia.ganhas : 0);
}

// ---------- Ajudas e loja ----------
export const AJUDAS = {
  cinquenta: { nome: 'Eliminar 2', icone: '✂️', preco: 30, texto: 'Tira duas alternativas erradas.' },
  pular: { nome: 'Pular', icone: '⏭️', preco: 25, texto: 'Passa para outra pergunta sem perder vida nem combo.' },
  tempo: { nome: '+10 s', icone: '⏳', preco: 15, texto: 'Mais 10 segundos no relógio.' },
  dica: { nome: 'Dica da Raposinha', icone: '🦊', preco: 20, texto: 'A Raposinha conta como a resposta começa.' },
};
export const TEMAS = [
  { id: 'classico', nome: 'Clássico', preco: 0, cores: ['#ffe3ec', '#ffd1dc', '#e85d8a'] },
  { id: 'cerejeira', nome: 'Cerejeiras', preco: 150, cores: ['#fff0f5', '#ffc2d6', '#d94f84'] },
  { id: 'seul', nome: 'Noite em Seul', preco: 200, cores: ['#1d2147', '#3a2f6b', '#ffb84d'] },
  { id: 'jeju', nome: 'Tangerinas de Jeju', preco: 200, cores: ['#fff4e0', '#ffc98a', '#f07b1d'] },
  { id: 'palacio', nome: 'Palácio', preco: 250, cores: ['#eef7f1', '#b9e2c8', '#2f8f5b'] },
];
const erro = (texto) => ({ erro: texto });

export function comprarAjuda(carteira, dados, tipo, qtd = 1) {
  const a = AJUDAS[tipo];
  if (!a) return erro('Ajuda desconhecida.');
  const custo = a.preco * qtd;
  const moedas = carteira?.moedas ?? 0;
  if (moedas < custo) return erro(`Faltam ${custo - moedas} moedas.`);
  if (dados.ajudas[tipo] + qtd > 99) return erro('Você já tem ajudas demais desse tipo.');
  return { carteira: { ...carteira, moedas: moedas - custo }, dados: { ...dados, ajudas: { ...dados.ajudas, [tipo]: dados.ajudas[tipo] + qtd } } };
}
export function comprarTema(carteira, dados, id) {
  const t = TEMAS.find((x) => x.id === id);
  if (!t) return erro('Tema desconhecido.');
  if (dados.temas.includes(id)) return erro('Você já tem este tema.');
  const moedas = carteira?.moedas ?? 0;
  if (moedas < t.preco) return erro(`Faltam ${t.preco - moedas} moedas.`);
  return { carteira: { ...carteira, moedas: moedas - t.preco }, dados: { ...dados, temas: [...dados.temas, id], tema: id } };
}
export function usarAjuda(dados, tipo) {
  if (!(dados.ajudas[tipo] > 0)) return erro('Você não tem essa ajuda.');
  return { dados: { ...dados, ajudas: { ...dados.ajudas, [tipo]: dados.ajudas[tipo] - 1 } } };
}
// Duas erradas para esconder (sempre erradas, nunca a certa).
export function eliminarDuas(opcoes, certa, rng = Math.random) {
  return embaralhar(opcoes.map((_, i) => i).filter((i) => i !== certa), rng).slice(0, 2);
}
export function textoDica(q) {
  const limpa = q.c.replace(/^[^0-9A-Za-zÀ-ÿ]+/, '');
  const letras = limpa.replace(/[^0-9A-Za-zÀ-ÿ]/g, '').length;
  return `Hmm… acho que a resposta começa com “${limpa[0].toUpperCase()}” e tem ${letras} ${letras === 1 ? 'letra' : 'letras'}.`;
}

// ---------- Títulos ----------
export const TITULOS = [
  { min: 0, nome: 'Iniciante', icone: '🌱' },
  { min: 25, nome: 'Dorameira(o)', icone: '📺' },
  { min: 75, nome: 'Maratonista de Doramas', icone: '🍿' },
  { min: 150, nome: 'Oppa/Unnie dos Doramas', icone: '💖' },
  { min: 300, nome: 'Lenda da Hallyu', icone: '👑' },
];
export function tituloDe(acertos) {
  let t = TITULOS[0];
  for (const x of TITULOS) if (acertos >= x.min) t = x;
  const prox = TITULOS.find((x) => x.min > acertos) ?? null;
  return { ...t, proximo: prox };
}

// ---------- Conquistas e figurinhas ----------
const episodiosDoNivel = (dif) => EPISODIOS.filter((e) => e.dif === dif);
const todosComEstrela = (d, dif) => episodiosDoNivel(dif).every((e) => (d.episodios[e.n] ?? 0) >= 1);

export const CONQUISTAS = [
  { id: 'primeira', nome: 'Primeiro episódio', icone: '🎬', texto: 'Termine o primeiro episódio.', ok: (d) => (d.episodios[1] ?? 0) >= 1 },
  { id: 'combo5', nome: 'Embalada(o)', icone: '🔥', texto: 'Acerte 5 seguidas.', ok: (d) => d.stats.melhorCombo >= 5 },
  { id: 'combo10', nome: 'Maratona sem pausa', icone: '⚡', texto: 'Acerte 10 seguidas.', ok: (d) => d.stats.melhorCombo >= 10 },
  { id: 'perfeito', nome: 'Episódio perfeito', icone: '💯', texto: 'Termine um episódio sem errar nada.', ok: (d) => d.stats.perfeitos >= 1 },
  { id: 'cem', nome: '100 acertos', icone: '🎯', texto: 'Acerte 100 perguntas.', ok: (d) => d.stats.acertos >= 100 },
  { id: 'trezentos', nome: '300 acertos', icone: '🏅', texto: 'Acerte 300 perguntas.', ok: (d) => d.stats.acertos >= 300 },
  { id: 'facil', nome: 'Temporada Fácil completa', icone: '🌱', texto: 'Passe em todos os episódios do Fácil.', ok: (d) => todosComEstrela(d, 'facil') },
  { id: 'medio', nome: 'Temporada Média completa', icone: '🌸', texto: 'Passe em todos os episódios do Médio.', ok: (d) => todosComEstrela(d, 'medio') },
  { id: 'dificil', nome: 'Temporada Difícil completa', icone: '🔥', texto: 'Passe em todos os episódios do Difícil.', ok: (d) => todosComEstrela(d, 'dificil') },
  { id: 'expert', nome: 'Fã de Carteirinha', icone: '👑', texto: 'Passe em todos os episódios do nível Fã de Carteirinha.', ok: (d) => todosComEstrela(d, 'expert') },
  { id: 'categorias', nome: 'Sabe de tudo', icone: '🌈', texto: 'Acerte pelo menos uma pergunta de cada categoria.', ok: (d) => Object.keys(CATEGORIAS).every((c) => (d.stats.porCat[c] ?? 0) >= 1) },
  { id: 'relogio', nome: 'Mais rápida(o) que o relógio', icone: '⏱️', texto: 'Acerte 10 no Contra o relógio.', ok: (d) => d.stats.melhorRelogio >= 10 },
  { id: 'sobrevivente', nome: 'Sobrevivente', icone: '❤️', texto: 'Acerte 15 na Sobrevivência.', ok: (d) => d.stats.melhorSobrevivencia >= 15 },
  { id: 'diario', nome: 'Encontro marcado', icone: '📅', texto: 'Faça o Desafio do dia 3 vezes.', ok: (d) => d.stats.dias >= 3 },
  { id: 'estrelas', nome: 'Chuva de estrelas', icone: '⭐', texto: 'Junte 50 estrelas no mapa.', ok: (d) => totalEstrelas(d) >= 50 },
  { id: 'compras', nome: 'Compras no K-mercado', icone: '🛍️', texto: 'Compre algo na loja do quiz.', ok: (d) => d.stats.compras >= 1 },
];

// Figurinhas originais do álbum (a arte fica na tela). Cada uma pede acertos numa categoria ou um feito.
export const FIGURINHAS = [
  { id: 'romance', nome: 'Fã de Romance', cat: 'famosos', meta: 10 },
  { id: 'estrela', nome: 'Caçadora(or) de Estrelas', cat: 'atores', meta: 15 },
  { id: 'mascara', nome: 'Mil Personagens', cat: 'personagens', meta: 10 },
  { id: 'lupa', nome: 'Detetive de Sinopses', cat: 'sinopse', meta: 10 },
  { id: 'claquete', nome: 'Maratonista de Episódios', cat: 'episodios', meta: 15 },
  { id: 'cabide', nome: 'Figurinista', cat: 'figurinos', meta: 10 },
  { id: 'tteokbokki', nome: 'Chef de Tteokbokki', cat: 'cultura', meta: 10 },
  { id: 'balao', nome: 'Fala Coreano', cat: 'coreano', meta: 10 },
  { id: 'torre', nome: 'Turista em Seul', cat: 'lugares', meta: 6 },
  { id: 'microfone', nome: 'Rainha(Rei) das OSTs', cat: 'musica', meta: 6 },
  { id: 'trofeu', nome: 'Noite de Gala', cat: 'premios', meta: 8 },
  { id: 'guardachuva', nome: 'Guarda-chuva a Dois', cat: 'cliches', meta: 6 },
  { id: 'hanbok', nome: 'Mestre do Sageuk', feito: 'expert', texto: 'Passe em um episódio Fã de Carteirinha.' },
  { id: 'coroa', nome: 'Lenda da Hallyu', feito: 'lenda', texto: 'Chegue ao título Lenda da Hallyu.' },
];
export function figurinhaOk(f, d) {
  if (f.cat) return (d.stats.porCat[f.cat] ?? 0) >= f.meta;
  if (f.feito === 'expert') return episodiosDoNivel('expert').some((e) => (d.episodios[e.n] ?? 0) >= 1);
  if (f.feito === 'lenda') return d.stats.acertos >= TITULOS[TITULOS.length - 1].min;
  return false;
}
export const textoFigurinha = (f) => f.texto ?? `Acerte ${f.meta} perguntas de ${CATEGORIAS[f.cat].nome}.`;

// Marca o que acabou de ser ganho; devolve os dados e as listas de novidades.
export function verificarPremios(dados, agora = Date.now()) {
  const conquistas = { ...dados.conquistas };
  const figurinhas = { ...dados.figurinhas };
  const novasConquistas = [];
  const novasFigurinhas = [];
  for (const c of CONQUISTAS) if (!conquistas[c.id] && c.ok(dados)) { conquistas[c.id] = agora; novasConquistas.push(c); }
  for (const f of FIGURINHAS) if (!figurinhas[f.id] && figurinhaOk(f, dados)) { figurinhas[f.id] = agora; novasFigurinhas.push(f); }
  return { dados: { ...dados, conquistas, figurinhas }, novasConquistas, novasFigurinhas };
}

// ---------- Registro das respostas ----------
export function registrarResposta(dados, q, acertou, combo) {
  const s = dados.stats;
  const stats = {
    ...s,
    respondidas: s.respondidas + 1,
    acertos: s.acertos + (acertou ? 1 : 0),
    porCat: acertou ? { ...s.porCat, [q.cat]: (s.porCat[q.cat] ?? 0) + 1 } : s.porCat,
    porDif: acertou ? { ...s.porDif, [q.dif]: (s.porDif[q.dif] ?? 0) + 1 } : s.porDif,
    melhorCombo: Math.max(s.melhorCombo, acertou ? combo : 0),
  };
  const recentes = [...dados.recentes.filter((id) => id !== q.id), q.id].slice(-MAX_RECENTES);
  return { ...dados, stats, recentes };
}

// Fecha uma partida: estrelas e moedas do episódio, recordes, estatísticas e ajudas ganhas.
// partida = { modo, dif?, episodio?, acertos, total, pontos, erros }
export function fecharPartida(dados, partida, { agora = Date.now(), rng = Math.random } = {}) {
  let d = { ...dados, stats: { ...dados.stats, partidas: dados.stats.partidas + 1 } };
  let moedas = 0;
  let estrelas = 0;
  let antes = 0;
  const ajudasGanhas = [];
  if (partida.modo === 'episodio') {
    antes = d.episodios[partida.episodio] ?? 0;
    estrelas = estrelasDe(partida.acertos, partida.total);
    d.episodios = { ...d.episodios, [partida.episodio]: Math.max(antes, estrelas) };
    moedas = moedasDoEpisodio(antes, estrelas);
    if (estrelas === 3) d.stats.perfeitos += 1;
    if (estrelas === 3 && antes < 3) {
      const tipo = Object.keys(AJUDAS)[Math.floor(rng() * 4)];
      ajudasGanhas.push(tipo);
    }
  } else {
    moedas = moedasDoModo(partida.modo, partida.acertos);
  }
  if (partida.modo === 'relogio') d.stats.melhorRelogio = Math.max(d.stats.melhorRelogio, partida.acertos);
  if (partida.modo === 'sobrevivencia') d.stats.melhorSobrevivencia = Math.max(d.stats.melhorSobrevivencia, partida.acertos);
  if (partida.modo === 'dia') { d.stats.dias += 1; d.dia = { data: diaDe(agora), acertos: partida.acertos }; }
  // a cada 10 acertos numa partida, uma ajuda de presente
  for (let k = 10; k <= partida.acertos; k += 10) ajudasGanhas.push(Object.keys(AJUDAS)[Math.floor(rng() * 4)]);
  if (ajudasGanhas.length) {
    const ajudas = { ...d.ajudas };
    for (const t of ajudasGanhas) ajudas[t] = Math.min(99, ajudas[t] + 1);
    d.ajudas = ajudas;
  }
  const chave = chaveRecorde(partida);
  const recordeAntes = d.recordes[chave] ?? 0;
  const recorde = partida.pontos > recordeAntes;
  if (recorde) d.recordes = { ...d.recordes, [chave]: partida.pontos };
  const r = receberMoedas(d, moedas, agora);
  d = r.dados;
  const p = verificarPremios(d, agora);
  return { dados: p.dados, estrelas, estrelasAntes: antes, moedas: r.ganhas, moedasPrevistas: moedas, recorde, recordeAntes, ajudasGanhas, novasConquistas: p.novasConquistas, novasFigurinhas: p.novasFigurinhas };
}
export function chaveRecorde(p) {
  if (p.modo === 'rapida' || p.modo === 'relogio' || p.modo === 'sobrevivencia') return `${p.modo}-${p.dif}`;
  if (p.modo === 'treino') return `treino-${p.cat}`;
  if (p.modo === 'episodio') return 'episodio';
  return p.modo;
}

// ---------- Desafio do dia ----------
// Cinco perguntas iguais para todo mundo no mesmo dia: 2 fáceis, 1 média, 1 difícil e 1 de fã.
export function perguntasDoDia(dia) {
  const rng = gerador(sementeDe(`dia-${dia}`));
  const plano = ['facil', 'facil', 'medio', 'dificil', 'expert'];
  const escolhidas = [];
  for (const dif of plano) escolhidas.push(...sortear(doNivel(dif), 1, { rng, evitar: escolhidas.map((q) => q.id) }));
  return escolhidas;
}
export const fezDesafioHoje = (dados, agora = Date.now()) => dados.dia?.data === diaDe(agora);

// ---------- Dados guardados (prefs.doramas) ----------
const inteiro = (v, max = 1e9) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(max, n) : 0; };
export function dadosNovos() {
  return normalizarDados(null);
}
export function normalizarDados(x) {
  const d = x && typeof x === 'object' ? x : {};
  const episodios = {};
  for (const [k, v] of Object.entries(d.episodios ?? {})) {
    const n = Number(k);
    const e = inteiro(v, 3);
    if (Number.isInteger(n) && n >= 1 && n <= EPISODIOS.length && e >= 1) episodios[n] = e;
  }
  const ajudas = {};
  for (const t of Object.keys(AJUDAS)) ajudas[t] = d.ajudas && t in d.ajudas ? inteiro(d.ajudas[t], 99) : 2; // começa com 2 de cada
  const temas = Array.from(new Set(['classico', ...(Array.isArray(d.temas) ? d.temas : [])])).filter((t) => TEMAS.some((x) => x.id === t));
  const s = d.stats ?? {};
  const porCat = {};
  for (const c of Object.keys(CATEGORIAS)) if (inteiro(s.porCat?.[c])) porCat[c] = inteiro(s.porCat[c]);
  const porDif = {};
  for (const n of NIVEIS) if (inteiro(s.porDif?.[n])) porDif[n] = inteiro(s.porDif[n]);
  const stats = {
    respondidas: inteiro(s.respondidas), acertos: inteiro(s.acertos), porCat, porDif,
    melhorCombo: inteiro(s.melhorCombo), partidas: inteiro(s.partidas), perfeitos: inteiro(s.perfeitos),
    melhorRelogio: inteiro(s.melhorRelogio), melhorSobrevivencia: inteiro(s.melhorSobrevivencia), dias: inteiro(s.dias), compras: inteiro(s.compras),
  };
  const marcas = (o, lista) => { const r = {}; for (const it of lista) if (o && Number(o[it.id]) > 0) r[it.id] = Number(o[it.id]); return r; };
  const recordes = {};
  for (const [k, v] of Object.entries(d.recordes ?? {})) if (typeof k === 'string' && k.length < 40 && inteiro(v)) recordes[k] = inteiro(v);
  return {
    episodios,
    ajudas,
    temas,
    tema: temas.includes(d.tema) ? d.tema : 'classico',
    relogio: d.relogio !== false, // relógio de 20 s por pergunta (pode desligar)
    stats,
    conquistas: marcas(d.conquistas, CONQUISTAS),
    figurinhas: marcas(d.figurinhas, FIGURINHAS),
    recordes,
    recentes: Array.isArray(d.recentes) ? d.recentes.filter((id) => porId.has(id)).slice(-MAX_RECENTES) : [],
    dia: d.dia && typeof d.dia.data === 'string' ? { data: d.dia.data, acertos: inteiro(d.dia.acertos, POR_DIA) } : null,
    moedasDia: d.moedasDia && typeof d.moedasDia.dia === 'string' ? { dia: d.moedasDia.dia, ganhas: inteiro(d.moedasDia.ganhas, LIMITE_MOEDAS_DIA) } : { dia: '', ganhas: 0 },
  };
}
// Junta a cópia de segurança com o aparelho: vale o melhor de cada lado; as escolhas do aparelho ficam.
export function mesclarDados(a, b) {
  const x = normalizarDados(a); const y = normalizarDados(b);
  const maior = (p, q) => { const r = { ...q }; for (const [k, v] of Object.entries(p)) r[k] = Math.max(v, r[k] ?? 0); return r; };
  const menorData = (p, q) => { const r = { ...q }; for (const [k, v] of Object.entries(p)) r[k] = r[k] ? Math.min(v, r[k]) : v; return r; };
  const stats = {};
  for (const [k, v] of Object.entries(x.stats)) stats[k] = typeof v === 'object' ? maior(v, y.stats[k]) : Math.max(v, y.stats[k]);
  const ajudas = {};
  for (const t of Object.keys(AJUDAS)) ajudas[t] = Math.max(x.ajudas[t], y.ajudas[t]);
  const temas = Array.from(new Set([...x.temas, ...y.temas]));
  return {
    ...x,
    episodios: maior(x.episodios, y.episodios),
    ajudas,
    temas,
    stats,
    conquistas: menorData(x.conquistas, y.conquistas),
    figurinhas: menorData(x.figurinhas, y.figurinhas),
    recordes: maior(x.recordes, y.recordes),
  };
}
