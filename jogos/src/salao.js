// Salão de Beleza: a parte sem tela do jogo. Clientes, catálogos (tintas, esmaltes, sombras,
// batons, máscaras, penteados, acessórios, desenhos, adesivos, decoração), estações e etapas,
// o "look" de cada cliente, pedidos e avaliação (pedido + capricho), dias de salão, moedas,
// loja, conquistas e o que fica guardado em prefs.salao. Tudo puro: nada aqui mexe em tela.

export const TOTAL_DIAS = 30;
export const POR_LUGAR = 10;
export const MAX_MURAL = 40;
export const LIMITE_GORJETAS_DIA = 40;

// ---------- Cores de pele e de cabelo ----------
export const TONS_PELE = ['#ffe3d0', '#f6cfae', '#e7b088', '#c98d62', '#9a6342', '#6b432b'];
export const CORES_NATURAIS = {
  loiro: '#f1cf7a', ruivo: '#d8642e', castanho: '#7a4a2c', preto: '#2b2026', grisalho: '#b9b6b8', branco: '#efece6',
  cinza: '#a9a7b4', creme: '#f7ead8', panda: '#f6f4f0',
};

// ---------- Clientes ----------
// tipo: 'pessoa' ou um bichinho ('gato', 'coelho', 'panda'). cabelo.tipo: liso, ondulado, cacheado ou crespo.
const C = (id, nome, o) => ({ id, nome, tipo: 'pessoa', preco: 0, extras: [], olhos: '#4a3326', idade: 'crianca', ...o });
export const CLIENTES = [
  C('lia', 'Lia', { pele: 1, cabelo: { tipo: 'liso', cor: 'loiro', comp: 'longo' }, olhos: '#3b7fc4' }),
  C('davi', 'Davi', { pele: 4, cabelo: { tipo: 'crespo', cor: 'preto', comp: 'curto' } }),
  C('yumi', 'Yumi', { pele: 0, cabelo: { tipo: 'liso', cor: 'preto', comp: 'medio' }, olhos: '#3a2a22' }),
  C('malu', 'Malu', { pele: 4, cabelo: { tipo: 'cacheado', cor: 'castanho', comp: 'longo' } }),
  C('ana', 'Dona Ana', { pele: 2, cabelo: { tipo: 'ondulado', cor: 'grisalho', comp: 'curto' }, idade: 'idoso', extras: ['oculos'] }),
  C('tom', 'Tomás', { pele: 1, cabelo: { tipo: 'cacheado', cor: 'ruivo', comp: 'curto' }, extras: ['sardas'], olhos: '#3f8a4f' }),
  C('zara', 'Zara', { pele: 5, cabelo: { tipo: 'crespo', cor: 'preto', comp: 'medio' }, idade: 'adulto' }),
  C('iara', 'Iara', { pele: 3, cabelo: { tipo: 'liso', cor: 'preto', comp: 'longo' } }),
  C('beto', 'Beto', { pele: 3, cabelo: { tipo: 'ondulado', cor: 'castanho', comp: 'curto' }, idade: 'adulto', extras: ['barba'] }),
  C('nina', 'Gatinha Nina', { tipo: 'gato', pele: 'cinza', cabelo: { tipo: 'ondulado', cor: 'cinza', comp: 'curto' }, olhos: '#5aa84a' }),
  C('luna', 'Luna', { pele: 2, cabelo: { tipo: 'ondulado', cor: 'ruivo', comp: 'longo' }, idade: 'adulto', olhos: '#4f8a6a', preco: 80 }),
  C('ze', 'Vô Zé', { pele: 5, cabelo: { tipo: 'crespo', cor: 'branco', comp: 'curto' }, idade: 'idoso', extras: ['bigode'], preco: 80 }),
  C('sofia', 'Sofia', { pele: 0, cabelo: { tipo: 'cacheado', cor: 'loiro', comp: 'medio' }, olhos: '#6a8fc9', preco: 100 }),
  C('bel', 'Coelha Bel', { tipo: 'coelho', pele: 'creme', cabelo: { tipo: 'liso', cor: 'creme', comp: 'curto' }, olhos: '#c2506f', preco: 120 }),
  C('pipo', 'Panda Pipo', { tipo: 'panda', pele: 'panda', cabelo: { tipo: 'liso', cor: 'preto', comp: 'curto' }, olhos: '#2a2026', preco: 150 }),
];
export const clientePorId = (id) => CLIENTES.find((c) => c.id === id) ?? CLIENTES[0];
export const ehBichinho = (c) => clientePorId(c?.id ?? c).tipo !== 'pessoa';
export const corDaPele = (c) => { const x = clientePorId(c?.id ?? c); return typeof x.pele === 'number' ? TONS_PELE[x.pele] : CORES_NATURAIS[x.pele]; };

// ---------- Catálogos ----------
// efeito: 'arcoiris', 'galaxia', 'pordosol', 'glitter', 'metal', 'perola', 'neon', 'holo'
const I = (id, nome, cor, preco = 0, efeito) => ({ id, nome, cor, preco, ...(efeito ? { efeito } : {}) });

export const TINTAS = [
  I('loiro', 'Loiro', '#f1cf7a'), I('ruivo', 'Ruivo', '#d8642e'), I('castanho', 'Castanho', '#7a4a2c'), I('preto', 'Preto', '#2b2026'),
  I('rosa', 'Rosa', '#ff7eb6'), I('azul', 'Azul', '#4d9cff'), I('roxo', 'Roxo', '#9a5cf0'), I('verde-agua', 'Verde-água', '#47d6c4'),
  I('arcoiris', 'Arco-íris', '#ff7ad1', 0, 'arcoiris'),
  I('lilas', 'Lilás pastel', '#c8a8ff', 40), I('coral', 'Coral', '#ff8a6e', 40), I('prata', 'Prata', '#c9cfdb', 60, 'metal'),
  I('pordosol', 'Pôr do sol', '#ff9b54', 90, 'pordosol'), I('galaxia', 'Galáxia', '#5b3bb8', 120, 'galaxia'), I('glitter-ouro', 'Dourado com glitter', '#f0c24b', 100, 'glitter'),
];
export const ESMALTES = [
  I('vermelho', 'Vermelho', '#e8344a'), I('rosa', 'Rosa', '#ff7eb6'), I('roxo', 'Roxo', '#9a5cf0'), I('azul', 'Azul', '#3f8cff'),
  I('verde', 'Verde', '#3fc879'), I('amarelo', 'Amarelo', '#ffd23f'), I('laranja', 'Laranja', '#ff8c2e'), I('branco', 'Branco', '#fbf8f4'),
  I('preto', 'Preto', '#2a2430'), I('nude', 'Nude', '#e8b9a0'), I('glitter-rosa', 'Glitter rosa', '#ff9ccc', 0, 'glitter'), I('perolado', 'Perolado', '#f6eef6', 0, 'perola'),
  I('glitter-ouro', 'Glitter dourado', '#f0c24b', 50, 'glitter'), I('glitter-prata', 'Glitter prata', '#cfd6e2', 50, 'glitter'), I('metal-rosa', 'Metálico rosa', '#e88fb4', 60, 'metal'),
  I('metal-azul', 'Metálico azul', '#6aa2e8', 60, 'metal'), I('neon-rosa', 'Neon rosa', '#ff2fa8', 70, 'neon'), I('neon-verde', 'Neon verde', '#59ff4f', 70, 'neon'),
  I('neon-laranja', 'Neon laranja', '#ff7a1a', 70, 'neon'), I('holo', 'Holográfico', '#d8c8ff', 120, 'holo'),
];
export const PALETAS = [
  { id: 'doce', nome: 'Paleta Doce', preco: 0 },
  { id: 'arcoiris', nome: 'Paleta Arco-íris', preco: 80 },
  { id: 'galaxia', nome: 'Paleta Galáxia', preco: 100 },
  { id: 'praia', nome: 'Paleta Praia', preco: 80 },
];
export const SOMBRAS = [
  I('rosa', 'Rosa', '#ff9cc8'), I('lilas', 'Lilás', '#b99cff'), I('ceu', 'Azul-céu', '#8fd0ff'), I('pessego', 'Pêssego', '#ffbe98'), I('ouro', 'Dourado', '#f2c94c', 0, 'glitter'),
  I('vermelho', 'Vermelho', '#ff5a5f'), I('laranja', 'Laranja', '#ffa045'), I('amarelo', 'Amarelo', '#ffe066'), I('verde', 'Verde', '#6fdc8c'), I('azul', 'Azul', '#5b8cff'),
  I('uva', 'Uva', '#7a4fd8'), I('noite', 'Azul-noite', '#2f4a9e'), I('prata', 'Prata', '#d6dce8', 0, 'glitter'), I('neon', 'Rosa neon', '#ff3fb4', 0, 'neon'),
  I('turquesa', 'Turquesa', '#3fd6d0'), I('coral', 'Coral', '#ff8a70'), I('areia', 'Areia', '#e9cf9e'), I('mar', 'Verde-mar', '#3fb59a'),
];
// cada paleta tem as suas cores: 5, 5, 4 e 4
SOMBRAS.forEach((s, k) => { s.paleta = k < 5 ? 'doce' : k < 10 ? 'arcoiris' : k < 14 ? 'galaxia' : 'praia'; });

export const BATONS = [
  I('rosinha', 'Rosinha', '#ff9fbf'), I('morango', 'Morango', '#ee3f5c'), I('coral', 'Coral', '#ff7f66'), I('lilas', 'Lilás', '#c08cf0'), I('pessego', 'Pêssego', '#ffb08a'),
  I('uva', 'Uva', '#8e3fbf', 50), I('azul', 'Azul fantasia', '#4d8cff', 60), I('glitter', 'Glitter dourado', '#f0c24b', 80, 'glitter'), I('cereja', 'Cereja brilhante', '#c81d4a', 50),
];
export const BLUSHES = [I('rosa', 'Rosa', '#ff8fb0'), I('pessego', 'Pêssego', '#ffa889'), I('coral', 'Coral', '#ff7a6a')];
export const BASES = TONS_PELE.map((cor, k) => ({ id: `t${k}`, nome: ['Clarinha', 'Clara', 'Média clara', 'Média', 'Morena', 'Retinta'][k], cor, tom: k }));
export const MASCARAS = [
  I('argila', 'Argila verde', '#9cc98a'), I('pepino', 'Pepino', '#cfe8a6'), I('morango', 'Morango', '#ff9fb2'), I('mel', 'Mel', '#f4bd3f'),
];
export const COMPRIMENTOS = ['curto', 'medio', 'longo'];
export const NOMES_COMP = { curto: 'curto', medio: 'médio', longo: 'longo' };
export const PENTEADOS = [
  { id: 'solto', nome: 'Solto' }, { id: 'liso', nome: 'Liso de chapinha' }, { id: 'cachos', nome: 'Cachos de babyliss' },
  { id: 'rabo', nome: 'Rabo de cavalo', min: 'medio' }, { id: 'tranca', nome: 'Trança', min: 'medio' }, { id: 'coque', nome: 'Coque' },
  { id: 'marias', nome: 'Marias-chiquinhas', min: 'medio' },
];
export const ACESSORIOS = [
  I('laco', 'Laço', '#ff5d8f'), I('presilha', 'Presilhas', '#ffd23f'), I('tiara', 'Tiara', '#9a5cf0'), I('flores', 'Flores', '#ff8fb8'),
  I('coroa', 'Coroa', '#f2c23c', 90), I('orelhas', 'Orelhinhas de gato', '#ffb3d1', 70), I('estrelas', 'Presilhas de estrela', '#ffe066', 60), I('perolas', 'Fio de pérolas', '#f6eef6', 80),
];
export const FORMATOS = [{ id: 'redondo', nome: 'Redondo' }, { id: 'quadrado', nome: 'Quadrado' }, { id: 'amendoado', nome: 'Amendoado' }];
export const DESENHOS = [
  I('bolinhas', 'Bolinhas', '#fff'), I('listras', 'Listras', '#fff'), I('coracoes', 'Corações', '#ff4f7a'), I('estrelas', 'Estrelas', '#ffd23f'), I('flores', 'Flores', '#ff8fb8'),
  I('nuvens', 'Nuvens', '#fff', 40), I('arcoiris', 'Arco-íris', '#ff7ad1', 60), I('borboletas', 'Borboletas', '#8fd0ff', 60),
];
export const ADESIVOS = [
  I('pedrinha', 'Pedrinha brilhante', '#e9f6ff'), I('perola', 'Pérola', '#fbf6f0'), I('estrela', 'Estrelinha', '#ffd23f'), I('coracao', 'Coraçãozinho', '#ff4f7a'),
  I('unicornio', 'Unicórnio', '#ffffff', 60), I('cereja', 'Cereja', '#e8344a', 50), I('borboleta', 'Borboleta', '#8fb8ff', 50), I('diamante', 'Diamante', '#bfe8ff', 80),
];
export const PINTURINHAS = [
  I('coracao', 'Coraçãozinho', '#ff4f7a'), I('estrela', 'Estrela', '#ffcf3f'), I('sardinhas', 'Sardinhas', '#a8673e'),
  I('arcoiris', 'Arco-íris', '#ff7ad1', 50), I('lua', 'Lua', '#ffe27a', 40), I('borboleta', 'Borboleta', '#7fb8ff', 60),
];
export const DECOR = {
  parede: [I('listras', 'Listras rosa', '#ffd9e8'), I('bolinhas', 'Bolinhas', '#e6f1ff', 60), I('estrelas', 'Estrelinhas', '#efe6ff', 80), I('nuvens', 'Nuvens', '#e3f6ff', 80), I('floral', 'Flores', '#fff1dc', 100)],
  cadeira: [I('rosa', 'Cadeira rosa', '#ff8fbd'), I('azul', 'Cadeira azul de veludo', '#5b8cff', 70), I('dourada', 'Cadeira dourada', '#f0c24b', 120)],
  espelho: [I('redondo', 'Espelho redondo', '#f0d7a0'), I('luzes', 'Espelho com luzes', '#fff2c6', 100), I('coracao', 'Espelho de coração', '#ff9fc4', 90)],
  planta: [I('nenhuma', 'Sem planta', '#ccc'), I('samambaia', 'Samambaia', '#4caf6a', 40), I('flores', 'Vaso de flores', '#ff8fb8', 50), I('cacto', 'Cactinho', '#6fbf73', 40)],
};
export const NOMES_DECOR = { parede: 'Papel de parede', cadeira: 'Cadeira', espelho: 'Espelho', planta: 'Planta' };

// catálogos por chave da loja ("tinta:galaxia", "cliente:luna", "decor-parede:bolinhas"...)
const CATALOGOS = {
  tinta: TINTAS, esmalte: ESMALTES, paleta: PALETAS, batom: BATONS, acessorio: ACESSORIOS, desenho: DESENHOS,
  adesivo: ADESIVOS, pinturinha: PINTURINHAS, cliente: CLIENTES,
  'decor-parede': DECOR.parede, 'decor-cadeira': DECOR.cadeira, 'decor-espelho': DECOR.espelho, 'decor-planta': DECOR.planta,
};
export const NOMES_CATALOGO = {
  tinta: 'Tintas de cabelo', esmalte: 'Esmaltes', paleta: 'Paletas de sombra', batom: 'Batons', acessorio: 'Acessórios de cabelo',
  desenho: 'Desenhos de unha', adesivo: 'Adesivos de unha', pinturinha: 'Pinturinhas', cliente: 'Clientes novos',
  'decor-parede': 'Papel de parede', 'decor-cadeira': 'Cadeiras', 'decor-espelho': 'Espelhos', 'decor-planta': 'Plantas',
};
export function itemDaLoja(chave) {
  const [cat, id] = String(chave).split(':');
  const item = CATALOGOS[cat]?.find((x) => x.id === id);
  return item ? { cat, id, item } : null;
}
export const LOJA = Object.entries(CATALOGOS).flatMap(([cat, lst]) => lst.filter((x) => x.preco > 0).map((x) => `${cat}:${x.id}`));
export const porId = (lista, id) => lista.find((x) => x.id === id) ?? null;

// ---------- Estações e etapas ----------
// tipo da ferramenta: 'esfregar' (pinta onde passa), 'tocar' (um toque), 'segurar' (segura o dedo)
export const ESTACOES = [
  { id: 'pele', nome: 'Limpeza de pele', curto: 'Pele', icone: '🧖', cor: '#9fe0c8' },
  { id: 'cabelo', nome: 'Cabelo', curto: 'Cabelo', icone: '💇', cor: '#ffc2dc' },
  { id: 'unhas', nome: 'Unhas', curto: 'Unhas', icone: '💅', cor: '#d6c4ff' },
  { id: 'maq', nome: 'Maquiagem', curto: 'Maquiagem', icone: '💄', cor: '#ffd6a8' },
];
const E = (id, nome, tipo, peso = 1) => ({ id, nome, tipo, peso });
export const ETAPAS = {
  pele: [
    E('p.espuma', 'Espuma', 'esfregar', 2), E('p.enxaguar', 'Enxaguar', 'esfregar', 2), E('p.esfoliar', 'Esfoliar', 'esfregar'),
    E('p.cravos', 'Cravinhos', 'tocar'), E('p.vapor', 'Vapor', 'segurar'), E('p.mascara', 'Máscara', 'esfregar', 2),
    E('p.tirarMascara', 'Tirar a máscara', 'esfregar', 2), E('p.tonico', 'Tônico', 'tocar'), E('p.hidratante', 'Hidratante', 'esfregar', 2),
  ],
  cabelo: [
    E('c.xampu', 'Xampu', 'esfregar'), E('c.enxaguar', 'Enxaguar', 'esfregar'), E('c.condicionador', 'Tratamento', 'esfregar'),
    E('c.toalha', 'Toalha quente', 'tocar'), E('c.secar', 'Secador', 'esfregar'), E('c.escovar', 'Escovar', 'esfregar'),
    E('c.cortar', 'Cortar', 'tocar'), E('c.pintar', 'Pintar', 'esfregar'), E('c.esperar', 'Esperar a tinta', 'tocar'),
    E('c.enxaguarTinta', 'Enxaguar a tinta', 'esfregar'), E('c.penteado', 'Penteado', 'tocar'), E('c.acessorio', 'Acessório', 'tocar'),
  ],
  unhas: [
    E('u.molhar', 'Molhar', 'tocar'), E('u.lixar', 'Lixar', 'esfregar'), E('u.cuticula', 'Cutícula', 'esfregar'), E('u.base', 'Base', 'esfregar'),
    E('u.esmalte', 'Esmalte', 'esfregar', 2), E('u.segunda', 'Segunda camada', 'esfregar'), E('u.decoracao', 'Degradê ou francesinha', 'tocar'),
    E('u.desenho', 'Desenhos', 'tocar'), E('u.adesivo', 'Adesivos', 'tocar'), E('u.topcoat', 'Top coat', 'esfregar'), E('u.secar', 'Secar', 'segurar'),
  ],
  maq: [
    E('m.primer', 'Primer', 'esfregar'), E('m.base', 'Base', 'esfregar', 2), E('m.corretivo', 'Corretivo', 'esfregar'), E('m.blush', 'Blush', 'esfregar'),
    E('m.sombra', 'Sombra', 'esfregar', 2), E('m.delineador', 'Delineador', 'tocar'), E('m.rimel', 'Rímel', 'tocar'), E('m.cilios', 'Cílios', 'tocar'),
    E('m.iluminador', 'Iluminador', 'esfregar'), E('m.batom', 'Batom', 'esfregar', 2), E('m.gloss', 'Gloss', 'tocar'), E('m.brilho', 'Brilho', 'tocar'),
    E('m.pinturinha', 'Pinturinha', 'tocar'),
  ],
};
export const TODAS_ETAPAS = Object.values(ETAPAS).flat();
export const etapaPorId = (id) => TODAS_ETAPAS.find((e) => e.id === id) ?? null;
export const estacaoDaEtapa = (id) => ({ p: 'pele', c: 'cabelo', u: 'unhas', m: 'maq' }[String(id)[0]] ?? null);

// fração de 0 a 1 de uma estação (pelo peso das etapas feitas)
export function progressoDaEstacao(estacao, log) {
  const feitas = new Set(log);
  const lst = ETAPAS[estacao] ?? [];
  const total = lst.reduce((t, e) => t + e.peso, 0) || 1;
  return lst.reduce((t, e) => t + (feitas.has(e.id) ? e.peso : 0), 0) / total;
}

// Pele radiante: só as etapas de cuidado contam, e a máscara precisa ter saído.
export function brilhoDaPele(log) {
  const f = new Set(log);
  let v = 0;
  if (f.has('p.espuma')) v += 0.15;
  if (f.has('p.espuma') && f.has('p.enxaguar')) v += 0.15;
  if (f.has('p.esfoliar')) v += 0.1;
  if (f.has('p.cravos')) v += 0.1;
  if (f.has('p.vapor')) v += 0.1;
  if (f.has('p.mascara') && f.has('p.tirarMascara')) v += 0.2;
  if (f.has('p.tonico')) v += 0.08;
  if (f.has('p.hidratante')) v += 0.12;
  return Math.min(1, +v.toFixed(2));
}

// ---------- O look ----------
export function novoLook(clienteId) {
  const c = clientePorId(clienteId);
  return {
    c: c.id,
    pele: { limpa: false, radiante: 0, mascaras: [] },
    cabelo: { cor: null, mechas: [], ombre: null, penteado: 'solto', comp: c.cabelo.comp, acessorio: null },
    unhas: { formato: 'redondo', cor: null, desenhos: [], franc: false, adesivos: [], brilho: false, degrade: null },
    maq: { base: null, batom: null, sombras: [], blush: null, delineador: false, cilios: false, rimel: false, pinturinhas: [], brilho: false, gloss: false },
  };
}

// cor do cabelo que aparece (natural, se não pintou)
export function corDoCabelo(look) {
  if (look.cabelo.cor) return porId(TINTAS, look.cabelo.cor)?.cor ?? '#000';
  return CORES_NATURAIS[clientePorId(look.c).cabelo.cor];
}
export const pinturaDoCabelo = (look) => (look.cabelo.cor ? porId(TINTAS, look.cabelo.cor) : null);

export const podeComprimento = (atual, novo) => COMPRIMENTOS.indexOf(novo) <= COMPRIMENTOS.indexOf(atual);
export function penteadoCabe(penteado, comp) {
  const p = porId(PENTEADOS, penteado);
  return !!p && (!p.min || COMPRIMENTOS.indexOf(comp) >= COMPRIMENTOS.indexOf(p.min));
}

const lista = (x, validos, max = 12) => [...new Set((Array.isArray(x) ? x : []).filter((v) => validos.includes(v)))].slice(0, max);
const ids = (lst) => lst.map((x) => x.id);
const idOuNull = (v, lst) => (ids(lst).includes(v) ? v : null);

export function lookValido(x) {
  if (!x || typeof x !== 'object' || !CLIENTES.some((c) => c.id === x.c)) return null;
  const base = novoLook(x.c);
  const p = x.pele ?? {}; const h = x.cabelo ?? {}; const u = x.unhas ?? {}; const m = x.maq ?? {};
  const comp = COMPRIMENTOS.includes(h.comp) && podeComprimento(base.cabelo.comp, h.comp) ? h.comp : base.cabelo.comp;
  return {
    c: x.c,
    pele: { limpa: !!p.limpa, radiante: Number.isFinite(p.radiante) ? Math.max(0, Math.min(1, p.radiante)) : 0, mascaras: lista(p.mascaras, ids(MASCARAS)) },
    cabelo: {
      cor: idOuNull(h.cor, TINTAS),
      mechas: (Array.isArray(h.mechas) ? h.mechas : []).filter((k) => k && ids(TINTAS).includes(k.cor) && Number.isFinite(k.x)).slice(0, 12).map((k) => ({ x: Math.max(-1, Math.min(1, +k.x.toFixed(3))), cor: k.cor })),
      ombre: idOuNull(h.ombre, TINTAS),
      penteado: penteadoCabe(h.penteado, comp) ? h.penteado : 'solto',
      comp,
      acessorio: idOuNull(h.acessorio, ACESSORIOS),
    },
    unhas: {
      formato: ids(FORMATOS).includes(u.formato) ? u.formato : 'redondo',
      cor: idOuNull(u.cor, ESMALTES),
      desenhos: lista(u.desenhos, ids(DESENHOS)),
      franc: !!u.franc,
      adesivos: lista(u.adesivos, ids(ADESIVOS)),
      brilho: !!u.brilho,
      degrade: Array.isArray(u.degrade) && u.degrade.length === 2 && u.degrade.every((v) => ids(ESMALTES).includes(v)) ? [...u.degrade] : null,
    },
    maq: {
      base: idOuNull(m.base, BASES), batom: idOuNull(m.batom, BATONS), sombras: lista(m.sombras, ids(SOMBRAS), 6), blush: idOuNull(m.blush, BLUSHES),
      delineador: !!m.delineador, cilios: !!m.cilios, rimel: !!m.rimel, pinturinhas: lista(m.pinturinhas, ids(PINTURINHAS), 6), brilho: !!m.brilho, gloss: !!m.gloss,
    },
  };
}

// ---------- Pedidos ----------
// Um item de pedido é { t: tipo, v: valor }. Cada tipo sabe dizer se o look cumpriu.
export const TIPOS_PEDIDO = {
  cabeloCor: { estacao: 'cabelo', ok: (l, v) => l.cabelo.cor === v, texto: (v) => `cabelo ${nomeCor(TINTAS, v)}` },
  mechas: { estacao: 'cabelo', ok: (l, v) => l.cabelo.mechas.some((m) => m.cor === v), texto: (v) => `mechas ${corFem(TINTAS, v, true)}` },
  ombre: { estacao: 'cabelo', ok: (l, v) => l.cabelo.ombre === v, texto: (v) => `pontas ${corFem(TINTAS, v, true)} (degradê)` },
  penteado: { estacao: 'cabelo', ok: (l, v) => l.cabelo.penteado === v, texto: (v) => minuscula(porId(PENTEADOS, v)?.nome) },
  acessorio: { estacao: 'cabelo', ok: (l, v) => l.cabelo.acessorio === v, texto: (v) => `${minuscula(porId(ACESSORIOS, v)?.nome)} no cabelo` },
  corte: { estacao: 'cabelo', ok: (l, v) => l.cabelo.comp === v, texto: (v) => `cabelo ${NOMES_COMP[v]}` },
  unhaCor: { estacao: 'unhas', ok: (l, v) => l.unhas.cor === v, texto: (v) => `unhas ${corFem(ESMALTES, v, true)}` },
  unhaDesenho: { estacao: 'unhas', ok: (l, v) => l.unhas.desenhos.includes(v), texto: (v) => `unhas com ${minuscula(porId(DESENHOS, v)?.nome)}` },
  unhaFormato: { estacao: 'unhas', ok: (l, v) => l.unhas.formato === v, texto: (v) => `unhas de formato ${minuscula(porId(FORMATOS, v)?.nome)}` },
  francesinha: { estacao: 'unhas', ok: (l) => l.unhas.franc, texto: () => 'francesinha' },
  adesivo: { estacao: 'unhas', ok: (l, v) => l.unhas.adesivos.includes(v), texto: (v) => `adesivo de ${minuscula(porId(ADESIVOS, v)?.nome)}` },
  batom: { estacao: 'maq', ok: (l, v) => l.maq.batom === v, texto: (v) => `batom ${minuscula(porId(BATONS, v)?.nome)}` },
  sombra: { estacao: 'maq', ok: (l, v) => l.maq.sombras.includes(v), texto: (v) => `sombra ${corFem(SOMBRAS, v, false)}` },
  blush: { estacao: 'maq', ok: (l) => !!l.maq.blush, texto: () => 'blush nas bochechas' },
  cilios: { estacao: 'maq', ok: (l) => l.maq.cilios, texto: () => 'cílios bem grandes' },
  pinturinha: { estacao: 'maq', ok: (l, v) => l.maq.pinturinhas.includes(v), texto: (v) => `pinturinha de ${minuscula(porId(PINTURINHAS, v)?.nome)}` },
  mascara: { estacao: 'pele', ok: (l, v) => l.pele.mascaras.includes(v), texto: (v) => `máscara de ${minuscula(porId(MASCARAS, v)?.nome)}` },
  pele: { estacao: 'pele', ok: (l) => l.pele.radiante >= 0.8, texto: () => 'pele radiante' },
};
function minuscula(t = '') { return t.charAt(0).toLowerCase() + t.slice(1); }
function nomeCor(lst, v) { return minuscula(porId(lst, v)?.nome ?? v); }
// concordância das cores: "mechas roxas", "unhas azuis", "sombra dourada"
const FEM = { loiro: 'loira', ruivo: 'ruiva', castanho: 'castanha', preto: 'preta', roxo: 'roxa', vermelho: 'vermelha', amarelo: 'amarela', branco: 'branca', perolado: 'perolada', dourado: 'dourada', metálico: 'metálica', holográfico: 'holográfica' };
const PLURAL = { azul: 'azuis', verde: 'verdes', coral: 'corais' };
function concordar(nome, plural) {
  return nome.split(' ').map((p, k) => {
    if (k > 0 && !FEM[p] && !PLURAL[p]) return p;
    const f = FEM[p] ?? p;
    if (!plural) return f;
    if (FEM[p]) return `${f}s`;
    return PLURAL[p] ?? p;
  }).join(' ');
}
const corFem = (lst, v, plural) => concordar(nomeCor(lst, v), plural);

export function textoDoItem(item) { return TIPOS_PEDIDO[item.t]?.texto(item.v) ?? ''; }
export function textoDoPedido(itens) {
  const p = itens.map(textoDoItem);
  if (!p.length) return 'Pode escolher o que quiser!';
  const lst = p.length > 1 ? `${p.slice(0, -1).join(', ')} e ${p[p.length - 1]}` : p[0];
  return `${lst.charAt(0).toUpperCase()}${lst.slice(1)}.`;
}
export const itemCumprido = (look, item) => !!TIPOS_PEDIDO[item.t]?.ok(look, item.v);

// ---------- Capricho ----------
// Regras de ordem: se a etapa "depois" foi feita, a "antes" precisa ter vindo antes dela.
const primeira = (log, id) => log.indexOf(id);
const ultima = (log, id) => log.lastIndexOf(id);
const algum = (log, pref) => log.findIndex((x) => x.startsWith(pref));
export const REGRAS = [
  { id: 'lavar-mascara', texto: 'Lavar o rosto antes da máscara', quebrou: (l) => primeira(l, 'p.mascara') >= 0 && !(primeira(l, 'p.espuma') >= 0 && primeira(l, 'p.espuma') < primeira(l, 'p.mascara')) },
  { id: 'tirar-espuma', texto: 'Enxaguar toda a espuma do rosto', quebrou: (l) => primeira(l, 'p.espuma') >= 0 && !(ultima(l, 'p.enxaguar') > ultima(l, 'p.espuma')) },
  { id: 'tirar-mascara', texto: 'Tirar a máscara no final', quebrou: (l) => primeira(l, 'p.mascara') >= 0 && !(ultima(l, 'p.tirarMascara') > ultima(l, 'p.mascara')) },
  { id: 'pele-maquiagem', texto: 'Pele limpinha antes da maquiagem', quebrou: (l) => primeira(l, 'm.base') >= 0 && !(primeira(l, 'p.enxaguar') >= 0 && primeira(l, 'p.enxaguar') < primeira(l, 'm.base')) },
  { id: 'primer-base', texto: 'Primer antes da base', quebrou: (l) => primeira(l, 'm.base') >= 0 && !(primeira(l, 'm.primer') >= 0 && primeira(l, 'm.primer') < primeira(l, 'm.base')) },
  { id: 'base-tom', texto: 'Base da cor da pele', quebrou: (l, look) => !!look?.maq.base && !ehBichinho(look.c) && Math.abs(porId(BASES, look.maq.base).tom - clientePorId(look.c).pele) > 0 },
  { id: 'xampu-condicionador', texto: 'Xampu antes do tratamento', quebrou: (l) => primeira(l, 'c.condicionador') >= 0 && !(primeira(l, 'c.xampu') >= 0 && primeira(l, 'c.xampu') < primeira(l, 'c.condicionador')) },
  { id: 'tirar-xampu', texto: 'Enxaguar toda a espuma do cabelo', quebrou: (l) => primeira(l, 'c.xampu') >= 0 && !(ultima(l, 'c.enxaguar') > ultima(l, 'c.xampu')) },
  { id: 'secar-pentear', texto: 'Secar o cabelo antes do penteado', quebrou: (l) => { const p = primeira(l, 'c.penteado'); const m = Math.max(ultima(l.slice(0, p < 0 ? 0 : p), 'c.enxaguar'), ultima(l.slice(0, p < 0 ? 0 : p), 'c.enxaguarTinta')); return p >= 0 && m >= 0 && !(ultima(l.slice(0, p), 'c.secar') > m); } },
  { id: 'base-esmalte', texto: 'Base antes do esmalte', quebrou: (l) => primeira(l, 'u.esmalte') >= 0 && !(primeira(l, 'u.base') >= 0 && primeira(l, 'u.base') < primeira(l, 'u.esmalte')) },
  { id: 'secar-adesivo', texto: 'Esperar o esmalte secar antes dos adesivos', quebrou: (l) => { const a = primeira(l, 'u.adesivo'); if (a < 0 || primeira(l, 'u.esmalte') < 0) return false; const antes = l.slice(0, a); return !(ultima(antes, 'u.secar') > Math.max(ultima(antes, 'u.esmalte'), ultima(antes, 'u.segunda'))); } },
  { id: 'topcoat-fim', texto: 'Top coat por último, para proteger', quebrou: (l) => { const t = ultima(l, 'u.topcoat'); return t >= 0 && (ultima(l, 'u.desenho') > t || ultima(l, 'u.adesivo') > t || ultima(l, 'u.esmalte') > t); } },
];
export function conferirCapricho(log, look) {
  const quebradas = REGRAS.filter((r) => r.quebrou(log, look));
  return { quebradas: quebradas.map((r) => r.id), textos: quebradas.map((r) => r.texto), ok: quebradas.length === 0 };
}
export const dicaDaRegra = (id) => REGRAS.find((r) => r.id === id)?.texto ?? '';

// ---------- Avaliação ----------
// Estrelas de um cliente: pedido todo certo = 2, metade ou mais = 1; +1 pelo capricho (se teve pedido
// e ele saiu pelo menos pela metade). No modo livre (sem pedido), vale o quanto foi caprichado.
export function avaliar(pedido, look, log) {
  const itens = pedido.map((it) => ({ ...it, ok: itemCumprido(look, it) }));
  const certos = itens.filter((i) => i.ok).length;
  const fr = pedido.length ? certos / pedido.length : 1;
  const cap = conferirCapricho(log, look);
  const fezAlgo = new Set(log).size;
  let estrelas;
  if (pedido.length) estrelas = (fr === 1 ? 2 : fr >= 0.5 ? 1 : 0) + (cap.ok && fr >= 0.5 ? 1 : 0);
  else estrelas = fezAlgo === 0 ? 0 : Math.min(3, (fezAlgo >= 4 ? 1 : 0) + (fezAlgo >= 10 ? 1 : 0) + (cap.ok ? 1 : 0));
  const pontos = certos * 100 + new Set(log).size * 10 + (cap.ok ? 50 : 0);
  const reacao = ['hmm', 'ok', 'feliz', 'uau'][estrelas];
  return { itens, certos, fracao: fr, capricho: cap, estrelas, pontos, reacao };
}

// gorjeta de um cliente: 2 por estrela e mais 3 se foi rapidinho (sem pressa nenhuma: só um bônus)
export const gorjeta = (estrelas, rapido = false) => estrelas * 2 + (rapido && estrelas > 0 ? 3 : 0);
export const TEMPO_POR_CLIENTE = 300; // segundos, para o bônus de rapidez

// ---------- Dias de salão ----------
export const LUGARES = [
  { id: 'flores', nome: 'Rua das Flores', icone: '🌷', cor: ['#ffe3ef', '#ffc6dd'] },
  { id: 'shopping', nome: 'Shopping Brilho', icone: '🛍️', cor: ['#e5f0ff', '#c2dbff'] },
  { id: 'palacio', nome: 'Palácio da Moda', icone: '👑', cor: ['#f1e6ff', '#d9c3ff'] },
];
function rngDe(s) { let x = s >>> 0 || 1; return () => { x = (x * 1103515245 + 12345) >>> 0; return ((x >>> 8) & 0xffff) / 0x10000; }; }
const gratis = (lst) => lst.filter((x) => !x.preco).map((x) => x.id);
const CLIENTES_DIAS = CLIENTES.filter((c) => !c.preco).map((c) => c.id);

// itens possíveis para um cliente (sem pedir coisas que brigam entre si)
function sortearItens(cliente, qtd, rng, n) {
  const pick = (lst) => lst[Math.floor(rng() * lst.length)];
  const cl = clientePorId(cliente);
  const tiposBase = ['cabeloCor', 'unhaCor', 'batom', 'penteado', 'mascara', 'acessorio', 'unhaDesenho', 'sombra', 'pinturinha'];
  const tiposMais = n >= 8 ? ['mechas', 'francesinha', 'unhaFormato', 'blush', 'adesivo', 'cilios', 'pele'] : [];
  const tiposDificeis = n >= 15 ? ['ombre', 'corte'] : [];
  const todos = [...tiposBase, ...tiposMais, ...tiposDificeis];
  const itens = [];
  const usados = new Set();
  const comp = cl.cabelo.comp;
  for (let tent = 0; itens.length < qtd && tent < 60; tent++) {
    const t = pick(todos);
    if (usados.has(t)) continue;
    // só um jeito de pintar o cabelo; corte só encurta e não briga com penteado
    if (['cabeloCor', 'mechas', 'ombre'].includes(t) && ['cabeloCor', 'mechas', 'ombre'].some((x) => usados.has(x))) continue;
    if (t === 'francesinha' && usados.has('unhaCor')) continue;
    if (t === 'unhaCor' && usados.has('francesinha')) continue;
    if (t === 'corte' && (comp === 'curto' || usados.has('penteado'))) continue;
    if (t === 'penteado' && usados.has('corte')) continue;
    let v;
    const tintas = gratis(TINTAS).filter((x) => x !== cl.cabelo.cor);
    if (t === 'cabeloCor' || t === 'mechas' || t === 'ombre') v = pick(t === 'cabeloCor' ? tintas : tintas.filter((x) => x !== 'arcoiris'));
    else if (t === 'unhaCor') v = pick(gratis(ESMALTES));
    else if (t === 'batom') v = pick(gratis(BATONS));
    else if (t === 'penteado') v = pick(PENTEADOS.filter((p) => p.id !== 'solto' && penteadoCabe(p.id, comp)).map((p) => p.id));
    else if (t === 'mascara') v = pick(ids(MASCARAS));
    else if (t === 'acessorio') v = pick(gratis(ACESSORIOS));
    else if (t === 'unhaDesenho') v = pick(gratis(DESENHOS));
    else if (t === 'sombra') v = pick(SOMBRAS.filter((s) => s.paleta === 'doce').map((s) => s.id));
    else if (t === 'pinturinha') v = pick(gratis(PINTURINHAS));
    else if (t === 'unhaFormato') v = pick(['quadrado', 'amendoado']);
    else if (t === 'adesivo') v = pick(gratis(ADESIVOS));
    else if (t === 'corte') v = pick(COMPRIMENTOS.filter((c) => COMPRIMENTOS.indexOf(c) < COMPRIMENTOS.indexOf(comp)));
    usados.add(t);
    itens.push(v === undefined ? { t } : { t, v });
  }
  return itens;
}

function gerarDias() {
  const fixos = [
    [{ c: 'lia', itens: [{ t: 'unhaCor', v: 'rosa' }] }],
    [{ c: 'davi', itens: [{ t: 'mascara', v: 'pepino' }] }],
    [{ c: 'malu', itens: [{ t: 'cabeloCor', v: 'roxo' }, { t: 'penteado', v: 'tranca' }] }],
  ];
  const dias = [];
  for (let n = 1; n <= TOTAL_DIAS; n++) {
    const rng = rngDe(n * 7919 + 17);
    let clientes;
    if (n <= fixos.length) clientes = fixos[n - 1];
    else {
      const qtdClientes = n < 8 ? 1 + (rng() < 0.4 ? 1 : 0) : n < 18 ? 2 : 2 + (rng() < 0.5 ? 1 : 0);
      const qtdItens = Math.min(4, 1 + Math.floor((n + 2) / 7));
      const fila = [];
      const pool = [...CLIENTES_DIAS];
      for (let k = 0; k < qtdClientes; k++) {
        const c = pool.splice(Math.floor(rng() * pool.length), 1)[0];
        fila.push({ c, itens: sortearItens(c, Math.max(1, qtdItens - (k > 0 && rng() < 0.4 ? 1 : 0)), rng, n) });
      }
      clientes = fila;
    }
    dias.push({ n, lugar: LUGARES[Math.floor((n - 1) / POR_LUGAR)].id, clientes });
  }
  return dias;
}
export const DIAS = gerarDias();
export const diaPorNumero = (n) => DIAS[n - 1] ?? null;
// estrelas do dia: a média (para baixo) das estrelas dos clientes
export const estrelasDoDia = (lst) => (lst.length ? Math.floor(lst.reduce((t, e) => t + e, 0) / lst.length) : 0);
export function moedasDoDia(antes, depois) {
  if (depois <= antes) return 0;
  return antes === 0 ? depois * 10 : (depois - antes) * 5;
}

// ---------- Conquistas ----------
export const CONQUISTAS = [
  { id: 'primeiro', nome: 'Primeira cliente', icone: '💖', texto: 'Atender a primeira cliente' },
  { id: 'dez', nome: '10 clientes felizes', icone: '😊', texto: 'Deixar 10 clientes felizes (2 estrelas ou mais)' },
  { id: 'cinquenta', nome: 'Salão famoso', icone: '🌟', texto: 'Deixar 50 clientes felizes' },
  { id: 'arcoiris', nome: 'Arco-íris!', icone: '🌈', texto: 'Fazer a primeira coloração arco-íris' },
  { id: 'unhas', nome: 'Unhas perfeitas', icone: '💅', texto: 'Base, esmalte, segunda camada, desenho, top coat e secar, sem pular nada' },
  { id: 'pele', nome: 'Pele radiante', icone: '✨', texto: 'Deixar a pele 100% radiante' },
  { id: 'maquiagem', nome: 'Maquiadora', icone: '💄', texto: 'Fazer 10 etapas da maquiagem numa cliente só' },
  { id: 'completo', nome: 'Dia de princesa', icone: '👑', texto: 'Passar pelas 4 estações com a mesma cliente' },
  { id: 'bichinho', nome: 'Pet chique', icone: '🐾', texto: 'Atender um cliente bichinho' },
  { id: 'dia3', nome: 'Dia perfeito', icone: '🏆', texto: 'Ganhar 3 estrelas num dia de salão' },
  { id: 'dez-dias', nome: '10 dias de salão', icone: '📅', texto: 'Terminar 10 dias de salão' },
  { id: 'todos-dias', nome: 'Rainha da moda', icone: '👸', texto: 'Terminar os 30 dias de salão' },
  { id: 'compras', nome: 'Colecionadora', icone: '🛍️', texto: 'Comprar 5 coisas na loja' },
  { id: 'decorado', nome: 'Salão decorado', icone: '🪴', texto: 'Trocar o papel de parede, a cadeira, o espelho e a planta' },
];

// Confere as conquistas depois de um atendimento (ou de uma compra) e devolve as novas.
export function novasConquistas(dados, evento = {}) {
  const d = normalizarDados(dados);
  const ja = new Set(Object.keys(d.conquistas));
  const ganhou = [];
  const marca = (id, cond) => { if (cond && !ja.has(id)) { ganhou.push(id); ja.add(id); } };
  const log = evento.log ?? [];
  const look = evento.look ?? null;
  marca('primeiro', d.atendidos >= 1);
  marca('dez', d.felizes >= 10);
  marca('cinquenta', d.felizes >= 50);
  marca('arcoiris', !!look && (look.cabelo.cor === 'arcoiris'));
  marca('unhas', ['u.base', 'u.esmalte', 'u.segunda', 'u.desenho', 'u.topcoat', 'u.secar'].every((e) => log.includes(e)) && conferirCapricho(log, look).ok);
  marca('pele', brilhoDaPele(log) >= 1);
  marca('maquiagem', new Set(log.filter((x) => x.startsWith('m.'))).size >= 10);
  marca('completo', ['p.', 'c.', 'u.', 'm.'].every((p) => algum(log, p) >= 0));
  marca('bichinho', !!look && ehBichinho(look.c));
  marca('dia3', Object.values(d.dias).some((e) => e >= 3));
  marca('dez-dias', Object.keys(d.dias).length >= 10);
  marca('todos-dias', Object.keys(d.dias).length >= TOTAL_DIAS);
  marca('compras', d.comprados.length >= 5);
  marca('decorado', d.decor.parede !== 'listras' && d.decor.cadeira !== 'rosa' && d.decor.espelho !== 'redondo' && d.decor.planta !== 'nenhuma');
  return ganhou;
}

// ---------- prefs.salao ----------
export const diaDe = (agora = Date.now()) => {
  const d = new Date(agora);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const inteiro = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

export function normalizarDados(x0) {
  const x = x0 && typeof x0 === 'object' ? x0 : {};
  const dias = {};
  for (const [k, v] of Object.entries(x.dias ?? {})) {
    const n = Number(k); const e = Math.round(Number(v));
    if (Number.isInteger(n) && n >= 1 && n <= TOTAL_DIAS && e >= 1) dias[n] = Math.min(3, e);
  }
  const comprados = lista(x.comprados, LOJA, LOJA.length);
  const temDecor = (cat, id) => { const it = porId(DECOR[cat], id); return it && (!it.preco || comprados.includes(`decor-${cat}:${id}`)); };
  const decor = {};
  for (const cat of Object.keys(DECOR)) decor[cat] = temDecor(cat, x.decor?.[cat]) ? x.decor[cat] : DECOR[cat][0].id;
  const mural = (Array.isArray(x.mural) ? x.mural : []).map((m) => {
    const look = lookValido(m?.look);
    return look ? { t: Number.isFinite(m.t) ? m.t : 0, look, e: Math.max(0, Math.min(3, Math.round(Number(m.e) || 0))) } : null;
  }).filter(Boolean).slice(-MAX_MURAL);
  const conquistas = {};
  for (const [k, v] of Object.entries(x.conquistas ?? {})) if (CONQUISTAS.some((c) => c.id === k)) conquistas[k] = Number.isFinite(v) ? v : 0;
  const g = x.gorjetas;
  return {
    comprados, decor, dias, mural, conquistas,
    atendidos: inteiro(x.atendidos),
    felizes: inteiro(x.felizes),
    gorjetas: g && typeof g.dia === 'string' ? { dia: g.dia, ganhas: Math.min(LIMITE_GORJETAS_DIA, inteiro(g.ganhas)) } : { dia: '', ganhas: 0 },
    ultimo: CLIENTES.some((c) => c.id === x.ultimo) ? x.ultimo : 'lia',
  };
}

// Junta os dados de uma cópia de segurança com os do aparelho, sem perder nada.
export function mesclarDados(a, b) {
  const x = normalizarDados(a); const y = normalizarDados(b);
  const dias = { ...y.dias };
  for (const [k, v] of Object.entries(x.dias)) dias[k] = Math.max(v, dias[k] ?? 0);
  const vistos = new Set(x.mural.map((m) => `${m.t}|${m.look.c}`));
  const mural = [...x.mural, ...y.mural.filter((m) => !vistos.has(`${m.t}|${m.look.c}`))].sort((p, q) => p.t - q.t).slice(-MAX_MURAL);
  const conquistas = { ...y.conquistas, ...x.conquistas };
  return normalizarDados({
    comprados: [...new Set([...x.comprados, ...y.comprados])],
    decor: x.decor, dias, mural, conquistas,
    atendidos: Math.max(x.atendidos, y.atendidos),
    felizes: Math.max(x.felizes, y.felizes),
    gorjetas: x.gorjetas.dia >= y.gorjetas.dia ? x.gorjetas : y.gorjetas,
    ultimo: x.ultimo,
  });
}

export function tem(dados, chave) {
  const r = itemDaLoja(chave);
  if (!r) return false;
  return !r.item.preco || normalizarDados(dados).comprados.includes(chave);
}
export const paletaLiberada = (dados, paleta) => tem(dados, `paleta:${paleta}`);
export const sombraLiberada = (dados, id) => { const s = porId(SOMBRAS, id); return !!s && paletaLiberada(dados, s.paleta); };

export function comprar(carteira, dados, chave) {
  const r = itemDaLoja(chave);
  if (!r || !r.item.preco) return { erro: 'Isso não está à venda.' };
  const d = normalizarDados(dados);
  if (d.comprados.includes(chave)) return { erro: 'Você já tem.' };
  const moedas = carteira?.moedas ?? 0;
  if (moedas < r.item.preco) return { erro: `Faltam ${r.item.preco - moedas} moedas.` };
  d.comprados.push(chave);
  if (r.cat.startsWith('decor-')) d.decor[r.cat.slice(6)] = r.id;
  return { carteira: { ...carteira, moedas: moedas - r.item.preco }, dados: d };
}

export function usarDecor(dados, cat, id) {
  const d = normalizarDados(dados);
  if (!DECOR[cat] || !tem(d, `decor-${cat}:${id}`)) return d;
  d.decor[cat] = id;
  return d;
}

// Registra um cliente atendido: contagem, mural e (se for o caso) a gorjeta com o limite do dia.
export function registrarAtendimento(dados, { look, estrelas, gorjeta: g = 0 }, agora = Date.now()) {
  const d = normalizarDados(dados);
  const l = lookValido(look);
  if (!l) return { dados: d, ganhas: 0 };
  d.atendidos += 1;
  if (estrelas >= 2) d.felizes += 1;
  d.mural = [...d.mural, { t: agora, look: l, e: Math.max(0, Math.min(3, estrelas)) }].slice(-MAX_MURAL);
  const hoje = diaDe(agora);
  const ja = d.gorjetas.dia === hoje ? d.gorjetas.ganhas : 0;
  const ganhas = Math.max(0, Math.min(g, LIMITE_GORJETAS_DIA - ja));
  d.gorjetas = { dia: hoje, ganhas: ja + ganhas };
  return { dados: d, ganhas };
}
export function gorjetasRestantesHoje(dados, agora = Date.now()) {
  const d = normalizarDados(dados);
  return LIMITE_GORJETAS_DIA - (d.gorjetas.dia === diaDe(agora) ? d.gorjetas.ganhas : 0);
}

export function registrarDia(dados, n, estrelas) {
  const d = normalizarDados(dados);
  const antes = d.dias[n] ?? 0;
  if (estrelas > antes) d.dias[n] = Math.min(3, estrelas);
  return { dados: d, antes, moedas: moedasDoDia(antes, estrelas) };
}
export function marcarConquistas(dados, novas, agora = Date.now()) {
  const d = normalizarDados(dados);
  for (const id of novas) d.conquistas[id] ??= agora;
  return d;
}
export function apagarDoMural(dados, t) {
  const d = normalizarDados(dados);
  d.mural = d.mural.filter((m) => m.t !== t);
  return d;
}

export const diaLiberado = (dados, n) => n === 1 || (normalizarDados(dados).dias[n - 1] ?? 0) >= 1;
export function proximoDia(dados) {
  const d = normalizarDados(dados);
  for (let n = 1; n <= TOTAL_DIAS; n++) if (!d.dias[n]) return n;
  return TOTAL_DIAS;
}
export const totalEstrelas = (dados) => Object.values(normalizarDados(dados).dias).reduce((t, n) => t + n, 0);
