// Laboratório de Slime: a parte sem tela do jogo. Tipos de slime (com o jeito de cada um se mexer),
// ingredientes e receitas, o "ponto do slime", corantes e enfeites, encomendas da lojinha e a
// avaliação delas, conquistas, loja, moedas com limite do dia e o que fica guardado em prefs.slime.
// Tudo puro: nada aqui mexe em tela nem em localStorage.

export const MAX_CORES = 3;
export const MAX_ENFEITES = 40;
export const MAX_ESTANTE = 24;
export const LIMITE_MOEDAS_DIA = 90;

// ---------- Ingredientes ----------
// cor: a cor do frasco e da porção na tigela; unidade: como a criança despeja (colherada ou gotinha)
export const INGREDIENTES = [
  { id: 'cola-branca', nome: 'Cola branca', cor: '#f4f1ea', unidade: 'colher' },
  { id: 'cola-transparente', nome: 'Cola transparente', cor: '#dff3ff', unidade: 'colher', transparente: true },
  { id: 'espuma', nome: 'Espuma de barbear', cor: '#ffffff', unidade: 'colher', fofa: true },
  { id: 'amido', nome: 'Amido de milho', cor: '#fbf6e4', unidade: 'colher' },
  { id: 'agua', nome: 'Água', cor: '#bfe6ff', unidade: 'colher', transparente: true },
  { id: 'massinha', nome: 'Massinha macia', cor: '#ffe7c2', unidade: 'colher' },
  { id: 'isopor', nome: 'Bolinhas de isopor', cor: '#ffffff', unidade: 'colher' },
  { id: 'gel', nome: 'Gelzinho', cor: '#d7f7ec', unidade: 'colher', transparente: true },
  { id: 'po-glitter', nome: 'Glitter fininho', cor: '#e6d4ff', unidade: 'colher' },
  { id: 'tinta-metal', nome: 'Tinta metálica', cor: '#d9dde6', unidade: 'colher' },
  { id: 'po-magico', nome: 'Pó que muda de cor', cor: '#d6b8ff', unidade: 'colher' },
  { id: 'po-brilha', nome: 'Pó que brilha no escuro', cor: '#e9ffc9', unidade: 'colher' },
  { id: 'po-holo', nome: 'Pó holográfico', cor: '#f1e6ff', unidade: 'colher' },
  { id: 'ativador', nome: 'Ativador', cor: '#8fd0ff', unidade: 'gotinha' },
];
export const ingredientePorId = (id) => INGREDIENTES.find((i) => i.id === id);

// ---------- Tipos de slime ----------
// fis: como a massa se mexe na simulação (molas entre as bolinhas da massa):
//   k rigidez das molas, visc quanto a massa freia, plast quanto ela "aceita" a forma nova ao esticar,
//   volta a vontade de voltar a ficar redonda, rasgo o comprimento máximo de uma mola antes de partir
//   (em tamanhos de bolinha; tranco: partir de um puxão rápido, vezes o comprimento de descanso), junta quanto os pedaços grudam de novo, afunda quanto o dedo afunda e zVolta a
//   rapidez com que o buraco do dedo volta.
// look: brilho (reflexo), transp (0 opaco, 1 vidro), textura e efeito especial.
export const TIPOS = [
  {
    id: 'fofinho', nome: 'Fofinho', preco: 0, frase: 'Macio como nuvem e afunda devagar', cor: '#fff4fb',
    receita: { 'cola-branca': 4, espuma: 4, agua: 1 },
    fis: { k: 380, visc: 3.2, plast: 0.9, volta: 0.25, rasgo: 2.8, junta: 0.9, afunda: 0.75, zVolta: 0.7 },
    look: { brilho: 0.12, transp: 0, textura: 'fofa' }, som: 'fofo',
  },
  {
    id: 'transparente', nome: 'Transparente', preco: 0, frase: 'Estica muito e faz bolhas', cor: '#d8f1ff',
    receita: { 'cola-transparente': 4, agua: 2 },
    fis: { k: 520, visc: 1.6, plast: 0.6, volta: 0.45, rasgo: 3.2, junta: 1, afunda: 0.45, zVolta: 2.2, atrito: 2.4 },
    look: { brilho: 0.95, transp: 0.62, textura: 'lisa' }, som: 'vidro', bolhas: 9,
  },
  {
    id: 'manteiga', nome: 'Manteiga', preco: 0, frase: 'Espalha macio, cremoso', cor: '#fff0c9',
    receita: { 'cola-branca': 4, massinha: 2, amido: 1 },
    fis: { k: 300, visc: 3.6, plast: 1.5, volta: 0.12, rasgo: 2.7, junta: 1, afunda: 0.55, zVolta: 1.1 },
    look: { brilho: 0.3, transp: 0, textura: 'cetim' }, som: 'manteiga',
  },
  {
    id: 'crocante', nome: 'Crocante', preco: 0, frase: 'Cheio de bolinhas que estalam', cor: '#eaf7ff',
    receita: { 'cola-transparente': 4, isopor: 3 },
    fis: { k: 560, visc: 2.4, plast: 0.7, volta: 0.35, rasgo: 2.5, junta: 0.75, afunda: 0.4, zVolta: 1.6, atrito: 1.3 },
    look: { brilho: 0.7, transp: 0.35, textura: 'crocante' }, som: 'crocante',
  },
  {
    id: 'glitter', nome: 'Glitter', preco: 60, frase: 'Cheio de brilhinhos', cor: '#e9dcff',
    receita: { 'cola-transparente': 4, 'po-glitter': 2 },
    fis: { k: 500, visc: 1.8, plast: 0.6, volta: 0.4, rasgo: 3.2, junta: 1, afunda: 0.45, zVolta: 2, atrito: 2 },
    look: { brilho: 0.85, transp: 0.4, textura: 'lisa', efeito: 'glitter' }, som: 'glitter',
  },
  {
    id: 'metalico', nome: 'Metálico', preco: 90, frase: 'Brilha como metal líquido', cor: '#c9cfdb',
    receita: { 'cola-branca': 4, 'tinta-metal': 1 },
    fis: { k: 460, visc: 2.2, plast: 0.7, volta: 0.4, rasgo: 3.0, junta: 1, afunda: 0.5, zVolta: 1.6, atrito: 1.4 },
    look: { brilho: 1, transp: 0, textura: 'lisa', efeito: 'metal' }, som: 'metal',
  },
  {
    id: 'termo', nome: 'Muda de cor', preco: 120, frase: 'Muda de cor com o calor do dedo', cor: '#b892ff',
    receita: { 'cola-branca': 4, 'po-magico': 1 },
    fis: { k: 420, visc: 2.6, plast: 0.8, volta: 0.35, rasgo: 3.0, junta: 1, afunda: 0.6, zVolta: 1.2 },
    look: { brilho: 0.35, transp: 0, textura: 'cetim', efeito: 'termo' }, som: 'termo',
  },
  {
    id: 'brilha', nome: 'Brilha no escuro', preco: 120, frase: 'Acende quando a luz apaga', cor: '#e4ffc4',
    receita: { 'cola-branca': 4, 'po-brilha': 1 },
    fis: { k: 440, visc: 2.4, plast: 0.7, volta: 0.4, rasgo: 3.0, junta: 1, afunda: 0.55, zVolta: 1.4 },
    look: { brilho: 0.5, transp: 0.1, textura: 'lisa', efeito: 'brilha' }, som: 'brilha',
  },
  {
    id: 'geleia', nome: 'Geleia', preco: 80, frase: 'Balança todinho, tipo gelatina', cor: '#ffc2d6',
    receita: { 'cola-transparente': 4, gel: 2 },
    fis: { k: 900, visc: 0.7, plast: 0.15, volta: 1.2, rasgo: 2.8, junta: 1, afunda: 0.35, zVolta: 4.5, atrito: 2.6 },
    look: { brilho: 1, transp: 0.45, textura: 'lisa', efeito: 'geleia' }, som: 'geleia',
  },
  {
    id: 'argila', nome: 'Argila', preco: 60, frase: 'Fica na forma que você deixar', cor: '#ffd9b8',
    receita: { 'cola-branca': 3, massinha: 3, amido: 1 },
    fis: { k: 340, visc: 4.5, plast: 2.6, volta: 0.03, rasgo: 2.5, junta: 1, afunda: 0.7, zVolta: 0.25 },
    look: { brilho: 0.08, transp: 0, textura: 'fosca' }, som: 'argila',
  },
  {
    id: 'holo', nome: 'Holográfico', preco: 150, frase: 'Espelhado, com todas as cores', cor: '#eadcff',
    receita: { 'cola-transparente': 4, 'po-holo': 1 },
    fis: { k: 480, visc: 2, plast: 0.6, volta: 0.45, rasgo: 3.1, junta: 1, afunda: 0.5, zVolta: 1.8, atrito: 1.7 },
    look: { brilho: 1, transp: 0.1, textura: 'lisa', efeito: 'holo' }, som: 'holo',
  },
];
export const tipoPorId = (id) => TIPOS.find((t) => t.id === id) ?? TIPOS[0];
export const TIPOS_GRATIS = TIPOS.filter((t) => !t.preco).map((t) => t.id);

// ---------- A receita e o ponto do slime ----------
export const novaReceita = () => ({ ing: {}, mexido: 0 });
export const MEXIDO_PRONTO = 1; // 1 = mexeu o bastante para o ativador agir todo
export const MAX_POR_INGREDIENTE = 12;

export function adicionar(receita, id, qtd = 1) {
  if (!ingredientePorId(id)) return receita;
  const atual = receita.ing[id] ?? 0;
  const novo = Math.min(MAX_POR_INGREDIENTE, atual + qtd);
  // cada ingrediente novo "desmistura" um pouco: precisa mexer de novo
  const mexido = id === 'ativador' ? Math.min(receita.mexido, 0.55) : receita.mexido * 0.8;
  return { ing: { ...receita.ing, [id]: novo }, mexido: +mexido.toFixed(4) };
}

export function mexer(receita, voltas) {
  return { ...receita, mexido: +Math.min(1.5, receita.mexido + Math.max(0, voltas)).toFixed(4) };
}

const cola = (ing) => (ing['cola-branca'] ?? 0) + (ing['cola-transparente'] ?? 0);

// quantas gotinhas de ativador a massa pede
export function ativadorNecessario(ing) {
  return cola(ing) * 1 + (ing.agua ?? 0) * 0.25 + (ing.espuma ?? 0) * 0.15 + (ing.gel ?? 0) * 0.25 + (ing.massinha ?? 0) * 0.1;
}

// ponto: 0 = sem ativador agindo, 1 = perfeito, 2 = o dobro do que precisava
export function pontoDe(receita) {
  const ing = receita.ing;
  const nec = ativadorNecessario(ing);
  if (!cola(ing) || !nec) return 0;
  const ef = (ing.ativador ?? 0) * Math.min(1, receita.mexido / MEXIDO_PRONTO);
  return +(ef / nec).toFixed(4);
}

export const FAIXAS = [
  { id: 'liquido', nome: 'Ainda mole', ate: 0.4 },
  { id: 'grudento', nome: 'Grudento', ate: 0.82 },
  { id: 'perfeito', nome: 'Perfeito!', ate: 1.22 },
  { id: 'duro', nome: 'Duro', ate: Infinity },
];
export const faixaDe = (ponto) => FAIXAS.find((f) => ponto < f.ate).id;
export const nomeDaFaixa = (id) => FAIXAS.find((f) => f.id === id)?.nome ?? '';

// 0..100: 100 no ponto exato, caindo dos dois lados
export function qualidadeDe(ponto) {
  if (ponto <= 0) return 0;
  return Math.round(Math.max(0, Math.min(100, 100 - Math.abs(Math.log(ponto)) * 160)));
}

// posição na barrinha do ponto (0 a 1), em escala que deixa o "perfeito" bem no meio
export const posicaoNaBarra = (ponto) => Math.max(0, Math.min(1, ponto / 2));

export function faltaNaReceita(tipoId, receita) {
  const r = tipoPorId(tipoId).receita;
  return Object.entries(r).filter(([id, q]) => (receita.ing[id] ?? 0) < Math.ceil(q * 0.5)).map(([id]) => id);
}

// tudo sobre a massa de uma vez, para a tela e para a avaliação
export function estadoDaMassa(tipoId, receita) {
  const ponto = pontoDe(receita);
  const faixa = cola(receita.ing) ? faixaDe(ponto) : 'liquido';
  const falta = faltaNaReceita(tipoId, receita);
  let dica;
  if (!cola(receita.ing)) dica = 'Comece pela cola!';
  else if (falta.length) dica = `Falta ${falta.map((id) => ingredientePorId(id).nome.toLowerCase()).join(' e ')}.`;
  else if (!(receita.ing.ativador > 0)) dica = 'Agora pingue o ativador, aos pouquinhos.';
  else if (receita.mexido < MEXIDO_PRONTO) dica = 'Mexa com a colher, fazendo rodinhas!';
  else if (faixa === 'liquido') dica = 'Ainda está mole: pingue mais ativador e mexa.';
  else if (faixa === 'grudento') dica = 'Está grudando! Mais uma gotinha de ativador e mexa.';
  else if (faixa === 'duro') dica = 'Ficou duro! Uma colher de água amolece um pouco.';
  else dica = 'No ponto! Pode tirar da tigela.';
  return { ponto, faixa, qualidade: faixa === 'liquido' ? 0 : qualidadeDe(ponto), falta, dica, pronto: faixa !== 'liquido' && receita.mexido >= MEXIDO_PRONTO };
}

// Os parâmetros da simulação para um tipo num certo ponto: grudento estica e gruda; duro é
// rígido e quebra; no ponto, fica do jeito do tipo.
export function fisicaDe(tipoId, ponto) {
  const f = { coesao: 0.6, ...tipoPorId(tipoId).fis };
  const faixa = faixaDe(ponto);
  f.gruda = 0;
  if (faixa === 'liquido') {
    Object.assign(f, { k: f.k * 0.12, visc: f.visc * 0.7, rasgo: 1.8, tranco: 1.6, plast: f.plast * 3, volta: 0, gruda: 0.9, coesao: 0.35 });
  } else if (faixa === 'grudento') {
    const t = (0.82 - ponto) / 0.42; // 0 quase no ponto, 1 bem grudento
    Object.assign(f, { k: f.k * (1 - 0.55 * t), rasgo: f.rasgo * (1 + 0.4 * t), plast: f.plast * (1 + t), gruda: 0.3 + 0.6 * t, coesao: 0.7 });
  } else if (faixa === 'duro') {
    const t = Math.min(1, (ponto - 1.22) / 0.6);
    Object.assign(f, { k: f.k * (1.6 + 1.6 * t), rasgo: Math.max(1.4, f.rasgo * (0.6 - 0.2 * t)), tranco: 1.8 - 0.3 * t, plast: f.plast * 0.3, junta: f.junta * (0.5 - 0.3 * t), visc: f.visc * 1.2, coesao: 0.3 });
  }
  return f;
}

// ---------- Corantes ----------
export const CORES = [
  { id: 'natural', nome: 'Sem cor', cor: null, sabor: 'Leite' },
  { id: 'rosa', nome: 'Rosa', cor: '#ff8cc6', sabor: 'Morango' },
  { id: 'vermelho', nome: 'Vermelho', cor: '#ff5468', sabor: 'Cereja' },
  { id: 'laranja', nome: 'Laranja', cor: '#ffa64d', sabor: 'Laranja' },
  { id: 'amarelo', nome: 'Amarelo', cor: '#ffdc4d', sabor: 'Banana' },
  { id: 'verde', nome: 'Verde', cor: '#6ee08f', sabor: 'Menta' },
  { id: 'turquesa', nome: 'Turquesa', cor: '#3fd9d0', sabor: 'Oceano' },
  { id: 'azul', nome: 'Azul', cor: '#5fb4ff', sabor: 'Mirtilo' },
  { id: 'roxo', nome: 'Roxo', cor: '#b084ff', sabor: 'Uva' },
];
export const corPorId = (id) => CORES.find((c) => c.id === id) ?? CORES[0];
const IDS_COR = CORES.filter((c) => c.cor).map((c) => c.id);

// escolhe/desescolhe um corante, até 3 (2 ou 3 viram marmorizado)
export function alternarCor(cores, id) {
  if (!IDS_COR.includes(id)) return [...cores];
  if (cores.includes(id)) return cores.filter((c) => c !== id);
  return cores.length >= MAX_CORES ? [...cores.slice(1), id] : [...cores, id];
}

// ---------- Enfeites ----------
// por: quantas peças cada toque põe; forma: como desenhar
export const ENFEITES = [
  { id: 'glitter-prata', nome: 'Glitter prata', forma: 'glitter', cor: '#eef3ff', por: 1, preco: 0 },
  { id: 'confeitos', nome: 'Confeitos', forma: 'confeito', por: 1, preco: 0 },
  { id: 'micangas', nome: 'Miçangas', forma: 'perola', cor: '#fff6fb', por: 1, preco: 0 },
  { id: 'bolinhas', nome: 'Bolinhas', forma: 'bolinha', por: 1, preco: 0 },
  { id: 'estrelas', nome: 'Estrelas', forma: 'estrela', cor: '#ffd23f', por: 1, preco: 0 },
  { id: 'coracoes', nome: 'Coraçõezinhos', forma: 'coracao', cor: '#ff5f8f', por: 1, preco: 0 },
  { id: 'glitter-ouro', nome: 'Glitter dourado', forma: 'glitter', cor: '#ffd35c', por: 1, preco: 30 },
  { id: 'glitter-arcoiris', nome: 'Glitter arco-íris', forma: 'glitter', cor: 'arcoiris', por: 1, preco: 40 },
  { id: 'morango', nome: 'Moranguinho de biscuit', forma: 'fruta', cor: '#ff5468', por: 1, preco: 40 },
  { id: 'laranjinha', nome: 'Laranjinha de biscuit', forma: 'fruta', cor: '#ffa64d', por: 1, preco: 40 },
  { id: 'kiwi', nome: 'Kiwi de biscuit', forma: 'fruta', cor: '#7ccf4a', por: 1, preco: 40 },
  { id: 'unicornio', nome: 'Charm de unicórnio', forma: 'charm', por: 1, preco: 80 },
  { id: 'docinho', nome: 'Charm de docinho', forma: 'charm', por: 1, preco: 60 },
  { id: 'ursinho', nome: 'Charm de ursinho', forma: 'charm', por: 1, preco: 60 },
  { id: 'gatinho', nome: 'Charm de gatinho', forma: 'charm', por: 1, preco: 60 },
  { id: 'patinho', nome: 'Charm de patinho', forma: 'charm', por: 1, preco: 60 },
];
export const enfeitePorId = (id) => ENFEITES.find((e) => e.id === id);
export const ENFEITES_GRATIS = ENFEITES.filter((e) => !e.preco).map((e) => e.id);

// soma os enfeites colocados: [{id}, ...] -> { estrelas: 3, ... }
export function contarEnfeites(lista) {
  const r = {};
  for (const e of lista ?? []) if (enfeitePorId(e.id)) r[e.id] = (r[e.id] ?? 0) + 1;
  return r;
}
export const totalEnfeites = (contagem) => Object.values(contagem ?? {}).reduce((t, n) => t + n, 0);

// ---------- Potinhos da estante ----------
export const POTES = [
  { id: 'classico', nome: 'Potinho clássico', tampa: '#ff8cc6', preco: 0 },
  { id: 'menta', nome: 'Tampa de menta', tampa: '#6ee08f', preco: 0 },
  { id: 'estrela', nome: 'Potinho de estrelas', tampa: '#ffd23f', adesivo: 'estrela', preco: 30 },
  { id: 'coracao', nome: 'Potinho de coração', tampa: '#ff5f8f', adesivo: 'coracao', preco: 40 },
  { id: 'nuvem', nome: 'Potinho de nuvem', tampa: '#8fd0ff', adesivo: 'nuvem', preco: 40 },
  { id: 'urso', nome: 'Potinho de ursinho', tampa: '#c98a5a', adesivo: 'urso', preco: 60 },
  { id: 'coroa', nome: 'Potinho de princesa', tampa: '#b084ff', adesivo: 'coroa', preco: 80 },
  { id: 'arcoiris', nome: 'Potinho arco-íris', tampa: 'arcoiris', adesivo: 'arcoiris', preco: 100 },
];
export const potePorId = (id) => POTES.find((p) => p.id === id) ?? POTES[0];

// ---------- Nome do slime ----------
const NOME_DO_TIPO = { fofinho: 'Nuvem', transparente: 'Cristal', manteiga: 'Manteiga', crocante: 'Crocante', glitter: 'Galáxia', metalico: 'Prata', termo: 'Mágico', brilha: 'Vaga-lume', geleia: 'Gelatina', argila: 'Argila', holo: 'Espelho' };
export function nomeSugerido(slime) {
  const base = NOME_DO_TIPO[slime.tipo] ?? 'Slime';
  const cores = (slime.cores ?? []).filter((c) => IDS_COR.includes(c));
  if (!cores.length) return `${base} de ${corPorId('natural').sabor}`;
  if (cores.length >= 3) return `${base} Arco-íris`;
  if (cores.length === 2) return `${base} de ${corPorId(cores[0]).sabor} e ${corPorId(cores[1]).sabor}`;
  return `${base} de ${corPorId(cores[0]).sabor}`;
}
export function limparNome(nome, slime) {
  const n = String(nome ?? '').replace(/\s+/g, ' ').trim().slice(0, 24);
  return n || nomeSugerido(slime);
}

// ---------- Encomendas ----------
const CLIENTES = [
  ['🐰', 'Coelha Lili'], ['🐻', 'Urso Bento'], ['🦊', 'Raposa Fifi'], ['🐼', 'Panda Pipo'], ['🐨', 'Coala Nina'],
  ['🐸', 'Sapo Zeca'], ['🦄', 'Unicórnio Lua'], ['🐯', 'Tigre Tito'], ['🐷', 'Porquinha Bia'], ['🐹', 'Hamster Gugu'],
  ['🐧', 'Pinguim Popó'], ['🐶', 'Cachorro Max'], ['🐱', 'Gata Mimi'], ['🦁', 'Leão Leo'], ['🐮', 'Vaca Malhada'],
];
export const LUGARES = [
  { id: 'praca', nome: 'Lojinha da Praça', icone: '🏪', cor: ['#ffe3f1', '#ffc6e2'] },
  { id: 'feira', nome: 'Feira do Bairro', icone: '🎪', cor: ['#e2f6ff', '#b9e4ff'] },
  { id: 'castelo', nome: 'Castelo Doce', icone: '🏰', cor: ['#efe6ff', '#d4c1ff'] },
];
export const TOTAL_FASES = 30;
export const POR_LUGAR = 10;

function rngDe(s) { let x = s >>> 0 || 1; return () => { x = (x * 1103515245 + 12345) >>> 0; return ((x >>> 8) & 0xffff) / 0x10000; }; }

export const DESAFIOS = ['apertos', 'bolhas', 'esticar', 'rasgar', 'perfeito'];

function gerarFases() {
  const fixas = [
    { tipo: 'fofinho', cores: ['rosa'], enfeites: [], desafio: { tipo: 'apertos', alvo: 5 } },
    { tipo: 'transparente', cores: ['azul'], enfeites: [{ id: 'estrelas', min: 2 }], desafio: { tipo: 'bolhas', alvo: 3 } },
    { tipo: 'crocante', cores: ['rosa'], enfeites: [{ id: 'estrelas', min: 3 }], desafio: { tipo: 'apertos', alvo: 8 } },
  ];
  const pagos = TIPOS.filter((t) => t.preco).map((t) => t.id);
  const enfeitesPedido = ENFEITES_GRATIS;
  const fases = [];
  for (let n = 1; n <= TOTAL_FASES; n++) {
    const rng = rngDe(n * 7919 + 17);
    const cliente = CLIENTES[(n - 1) % CLIENTES.length];
    let f;
    if (n <= fixas.length) f = JSON.parse(JSON.stringify(fixas[n - 1]));
    else {
      // tipos: os grátis; a partir da fase 16, de vez em quando um especial (a cliente traz o ingrediente)
      const especial = n >= 16 && (n % 3 === 1 || rng() < 0.2);
      const tipo = especial ? pagos[Math.floor(rng() * pagos.length)] : TIPOS_GRATIS[Math.floor(rng() * TIPOS_GRATIS.length)];
      const qCores = n < 7 ? 1 : n < 14 ? (rng() < 0.5 ? 1 : 2) : n < 22 ? 2 : (rng() < 0.5 ? 2 : 3);
      const cores = [];
      while (cores.length < qCores) { const c = IDS_COR[Math.floor(rng() * IDS_COR.length)]; if (!cores.includes(c)) cores.push(c); }
      const qEnf = n < 6 ? 1 : n < 14 ? 1 + Math.floor(rng() * 2) : 2 + Math.floor(rng() * 2);
      const enfeites = [];
      while (enfeites.length < qEnf) {
        const id = enfeitesPedido[Math.floor(rng() * enfeitesPedido.length)];
        if (enfeites.some((e) => e.id === id)) continue;
        enfeites.push({ id, min: Math.min(6, 1 + Math.floor(rng() * (2 + n / 8))) });
      }
      const pool = n < 6 ? ['apertos', 'bolhas'] : n < 12 ? ['apertos', 'bolhas', 'esticar'] : DESAFIOS;
      const d = pool[Math.floor(rng() * pool.length)];
      const desafio = d === 'apertos' ? { tipo: d, alvo: 6 + Math.floor(n / 2) }
        : d === 'bolhas' ? { tipo: d, alvo: 3 + Math.floor(n / 4) }
          : d === 'esticar' ? { tipo: d, alvo: +(1.8 + n * 0.03).toFixed(2) }
            : { tipo: d };
      f = { tipo, cores, enfeites, desafio };
      if (especial) f.emprestado = true;
    }
    f.n = n;
    f.cliente = { icone: cliente[0], nome: cliente[1] };
    f.lugar = LUGARES[Math.floor((n - 1) / POR_LUGAR)].id;
    fases.push(f);
  }
  return fases;
}
export const FASES = gerarFases();
export const fasePorNumero = (n) => FASES[n - 1];

const listaBonita = (partes) => (partes.length > 1 ? `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}` : partes[0] ?? '');

export function textoCores(cores) {
  const nomes = cores.map((c) => corPorId(c).nome.toLowerCase());
  if (!nomes.length) return 'sem cor';
  return cores.length > 1 ? `${listaBonita(nomes)} (marmorizado)` : nomes[0];
}

export function textoEnfeite(e) {
  const nome = enfeitePorId(e.id).nome.toLowerCase();
  return e.min > 1 ? `${e.min} ${nome.replace('glitter', 'pitadas de glitter')}` : nome;
}

export function textoPedido(f) {
  const t = tipoPorId(f.tipo).nome.toLowerCase();
  const enf = f.enfeites.length ? ` com ${listaBonita(f.enfeites.map(textoEnfeite))}` : '';
  return `Um slime ${t} ${textoCores(f.cores)}${enf}.`;
}

export function textoDesafio(d) {
  if (d.tipo === 'apertos') return `Aperte o slime ${d.alvo} vezes`;
  if (d.tipo === 'bolhas') return `Estoure ${d.alvo} bolhas`;
  if (d.tipo === 'esticar') return `Estique bem comprido (${Math.round(d.alvo * 100)}% do tamanho)`;
  if (d.tipo === 'rasgar') return 'Estique até rasgar e junte de novo';
  return 'Acerte o ponto bem perfeito (90 ou mais)';
}

// slime: { tipo, cores, enfeites: {id: n}, qualidade, faixa }
export function conferirPedido(f, slime) {
  const cont = slime.enfeites ?? {};
  const tipo = slime.tipo === f.tipo;
  const s = [...new Set(slime.cores ?? [])].sort().join(',');
  const cores = s === [...f.cores].sort().join(',');
  const enfeites = f.enfeites.map((e) => ({ id: e.id, min: e.min, tem: cont[e.id] ?? 0, ok: (cont[e.id] ?? 0) >= e.min }));
  const massa = slime.faixa !== 'liquido';
  return { tipo, cores, enfeites, massa, certo: tipo && cores && massa && enfeites.every((e) => e.ok) };
}

// brinc: { apertos, bolhas, esticou (máximo, 1 = tamanho normal), rasgos, juntou }
export function cumpriuDesafio(d, slime, brinc = {}) {
  if (d.tipo === 'apertos') return (brinc.apertos ?? 0) >= d.alvo;
  if (d.tipo === 'bolhas') return (brinc.bolhas ?? 0) >= d.alvo;
  if (d.tipo === 'esticar') return (brinc.esticou ?? 0) >= d.alvo;
  if (d.tipo === 'rasgar') return (brinc.rasgos ?? 0) >= 1 && !!brinc.juntou;
  return (slime.qualidade ?? 0) >= 90;
}

// estrelas: 1 pelo pedido certo, mais 1 pelo ponto perfeito e mais 1 pelo desafio
export function estrelasDaEncomenda(f, slime, brinc) {
  const conf = conferirPedido(f, slime);
  if (!conf.certo) return { estrelas: 0, conf, ponto: false, desafio: false };
  const ponto = slime.faixa === 'perfeito';
  const desafio = cumpriuDesafio(f.desafio, slime, brinc);
  return { estrelas: 1 + (ponto ? 1 : 0) + (desafio ? 1 : 0), conf, ponto, desafio };
}

// moedas: na primeira vez, 10 por estrela; jogando de novo, 5 por estrela nova
export function moedasGanhas(antes, depois) {
  if (depois <= antes) return 0;
  return antes === 0 ? depois * 10 : (depois - antes) * 5;
}

// ---------- Moedas do dia ----------
export const diaDe = (agora = Date.now()) => {
  const d = new Date(agora);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export function receberMoedas(dados, n, agora = Date.now()) {
  const d = normalizarDados(dados);
  const hoje = diaDe(agora);
  const ja = d.moedasDia.dia === hoje ? d.moedasDia.ganhas : 0;
  const ganhas = Math.max(0, Math.min(Math.floor(n), LIMITE_MOEDAS_DIA - ja));
  d.moedasDia = { dia: hoje, ganhas: ja + ganhas };
  return { ganhas, dados: d };
}
export function moedasRestantesHoje(dados, agora = Date.now()) {
  const d = normalizarDados(dados);
  return LIMITE_MOEDAS_DIA - (d.moedasDia.dia === diaDe(agora) ? d.moedasDia.ganhas : 0);
}

// ---------- Conquistas ----------
// cada uma confere os números guardados; as moedas são um presente de uma vez só
export const CONQUISTAS = [
  { id: 'primeiro', nome: 'Primeiro slime', texto: 'Fez o primeiro slime', icone: '🧪', moedas: 10, ok: (d) => d.stats.feitos >= 1 },
  { id: 'perfeito', nome: 'No ponto!', texto: 'Acertou o ponto perfeito', icone: '🎯', moedas: 15, ok: (d) => d.stats.perfeitos >= 1 },
  { id: 'meleca', nome: 'Que meleca!', texto: 'Fez um slime grudento', icone: '🫠', moedas: 5, ok: (d) => d.stats.grudentos >= 1 },
  { id: 'borracha', nome: 'Virou borracha', texto: 'Pôs ativador demais', icone: '🧱', moedas: 5, ok: (d) => d.stats.duros >= 1 },
  { id: 'esticou', nome: 'Esticou até o fim', texto: 'Esticou o slime até rasgar', icone: '↔️', moedas: 10, ok: (d) => d.stats.rasgos >= 1 },
  { id: 'bolhas', nome: 'Estoura-bolhas', texto: 'Estourou 50 bolhas', icone: '🫧', moedas: 15, ok: (d) => d.stats.bolhas >= 50 },
  { id: 'apertos', nome: 'Mãozinha de ouro', texto: 'Apertou slime 300 vezes', icone: '✋', moedas: 15, ok: (d) => d.stats.apertos >= 300 },
  { id: 'marmore', nome: 'Redemoinho', texto: 'Misturou 3 cores', icone: '🌀', moedas: 10, ok: (d) => d.stats.maxCores >= 3 },
  { id: 'enfeitado', nome: 'Cheio de enfeites', texto: 'Pôs 15 enfeites num slime só', icone: '✨', moedas: 10, ok: (d) => d.stats.maxEnfeites >= 15 },
  { id: 'colecao', nome: 'Colecionador', texto: 'Fez os 4 tipos grátis', icone: '🧺', moedas: 20, ok: (d) => TIPOS_GRATIS.every((t) => d.stats.tipos.includes(t)) },
  { id: 'mestre', nome: 'Mestre do slime', texto: 'Fez todos os tipos de slime', icone: '👑', moedas: 50, ok: (d) => TIPOS.every((t) => d.stats.tipos.includes(t.id)) },
  { id: 'estante', nome: 'Estante cheia', texto: 'Guardou 10 potinhos', icone: '🫙', moedas: 20, ok: (d) => d.estante.length >= 10 },
  { id: 'escuro', nome: 'Brilha, brilha', texto: 'Brincou com o slime que brilha no escuro', icone: '🌙', moedas: 10, ok: (d) => !!d.stats.escuro },
  { id: 'encomendas10', nome: 'Lojinha aberta', texto: 'Entregou 10 encomendas', icone: '📦', moedas: 20, ok: (d) => Object.keys(d.fases).length >= 10 },
  { id: 'encomendas30', nome: 'Lojinha famosa', texto: 'Entregou as 30 encomendas', icone: '🏆', moedas: 60, ok: (d) => Object.keys(d.fases).length >= TOTAL_FASES },
  { id: 'estrelas', nome: 'Cinco estrelas', texto: 'Ganhou 3 estrelas em 10 encomendas', icone: '⭐', moedas: 30, ok: (d) => Object.values(d.fases).filter((e) => e >= 3).length >= 10 },
];

// marca as conquistas novas; devolve a lista delas e as moedas de presente
export function novasConquistas(dados, agora = Date.now()) {
  const d = normalizarDados(dados);
  const novas = CONQUISTAS.filter((c) => !d.conquistas[c.id] && c.ok(d));
  for (const c of novas) d.conquistas[c.id] = agora;
  return { dados: d, novas, moedas: novas.reduce((t, c) => t + c.moedas, 0) };
}

// soma os números de um slime feito (ao sair da tigela) e de uma brincadeira
export function registrarSlime(dados, slime) {
  const d = normalizarDados(dados);
  const s = d.stats;
  s.feitos++;
  if (slime.faixa === 'perfeito') s.perfeitos++;
  if (slime.faixa === 'grudento') s.grudentos++;
  if (slime.faixa === 'duro') s.duros++;
  if (TIPOS.some((t) => t.id === slime.tipo) && !s.tipos.includes(slime.tipo)) s.tipos.push(slime.tipo);
  d.ultimo = tipoPorId(slime.tipo).id;
  return d;
}
export function registrarBrincadeira(dados, b = {}) {
  const d = normalizarDados(dados);
  const s = d.stats;
  s.apertos += Math.max(0, Math.floor(b.apertos ?? 0));
  s.bolhas += Math.max(0, Math.floor(b.bolhas ?? 0));
  s.rasgos += Math.max(0, Math.floor(b.rasgos ?? 0));
  s.maxCores = Math.max(s.maxCores, Math.min(MAX_CORES, b.cores ?? 0));
  s.maxEnfeites = Math.max(s.maxEnfeites, Math.min(MAX_ENFEITES, b.enfeites ?? 0));
  if (b.escuro) s.escuro = true;
  return d;
}

// ---------- prefs.slime ----------
const lista = (x, validos) => [...new Set((Array.isArray(x) ? x : []).filter((v) => validos.includes(v)))];
const inteiro = (x, max = 1e9) => (Number.isFinite(x) && x > 0 ? Math.min(max, Math.floor(x)) : 0);
const IDS_TIPO = TIPOS.map((t) => t.id);
const IDS_ENF = ENFEITES.map((e) => e.id);
const IDS_POTE = POTES.map((p) => p.id);

export function contagemValida(x) {
  const r = {};
  let total = 0;
  if (x && typeof x === 'object') {
    for (const [k, v] of Object.entries(x)) {
      const n = inteiro(v, MAX_ENFEITES);
      if (IDS_ENF.includes(k) && n && total + n <= MAX_ENFEITES) { r[k] = n; total += n; }
    }
  }
  return r;
}

// um slime guardado na estante
export function slimeValido(x) {
  if (!x || typeof x !== 'object' || !IDS_TIPO.includes(x.tipo)) return null;
  const s = {
    tipo: x.tipo,
    cores: lista(x.cores, IDS_COR).slice(0, MAX_CORES),
    enfeites: contagemValida(x.enfeites),
    qualidade: Math.max(0, Math.min(100, Math.round(Number(x.qualidade) || 0))),
    faixa: FAIXAS.some((f) => f.id === x.faixa) ? x.faixa : 'perfeito',
    pote: IDS_POTE.includes(x.pote) ? x.pote : 'classico',
    t: Number.isFinite(x.t) ? x.t : 0,
  };
  s.nome = limparNome(x.nome, s);
  return s;
}

function statsValidas(x) {
  const s = x && typeof x === 'object' ? x : {};
  return {
    feitos: inteiro(s.feitos), perfeitos: inteiro(s.perfeitos), grudentos: inteiro(s.grudentos), duros: inteiro(s.duros),
    apertos: inteiro(s.apertos), bolhas: inteiro(s.bolhas), rasgos: inteiro(s.rasgos),
    maxCores: inteiro(s.maxCores, MAX_CORES), maxEnfeites: inteiro(s.maxEnfeites, MAX_ENFEITES),
    tipos: lista(s.tipos, IDS_TIPO), escuro: s.escuro === true,
  };
}

export function normalizarDados(dados) {
  const x = dados && typeof dados === 'object' ? dados : {};
  const fases = {};
  for (const [k, v] of Object.entries(x.fases ?? {})) {
    const n = Number(k); const e = Math.round(Number(v));
    if (Number.isInteger(n) && n >= 1 && n <= TOTAL_FASES && e >= 1) fases[n] = Math.min(3, e);
  }
  const conquistas = {};
  for (const [k, v] of Object.entries(x.conquistas ?? {})) if (CONQUISTAS.some((c) => c.id === k)) conquistas[k] = Number.isFinite(v) ? v : 0;
  const md = x.moedasDia;
  return {
    tipos: lista(x.tipos, IDS_TIPO.filter((id) => tipoPorId(id).preco > 0)),
    enfeites: lista(x.enfeites, IDS_ENF.filter((id) => enfeitePorId(id).preco > 0)),
    potes: lista(x.potes, IDS_POTE.filter((id) => potePorId(id).preco > 0)),
    fases,
    estante: (Array.isArray(x.estante) ? x.estante : []).map(slimeValido).filter(Boolean).slice(-MAX_ESTANTE),
    conquistas,
    stats: statsValidas(x.stats),
    moedasDia: md && typeof md.dia === 'string' ? { dia: md.dia, ganhas: inteiro(md.ganhas, LIMITE_MOEDAS_DIA) } : { dia: '', ganhas: 0 },
    ultimo: IDS_TIPO.includes(x.ultimo) ? x.ultimo : 'fofinho',
  };
}

// Junta os dados de uma cópia de segurança com os do aparelho, sem perder nada.
export function mesclarDados(a, b) {
  if (!a && !b) return null;
  const x = normalizarDados(a); const y = normalizarDados(b);
  const fases = { ...y.fases };
  for (const [k, v] of Object.entries(x.fases)) fases[k] = Math.max(v, fases[k] ?? 0);
  const vistos = new Set(x.estante.map((e) => `${e.t}|${e.tipo}`));
  const estante = [...x.estante, ...y.estante.filter((e) => !vistos.has(`${e.t}|${e.tipo}`))].sort((p, q) => p.t - q.t).slice(-MAX_ESTANTE);
  const sx = x.stats; const sy = y.stats;
  const stats = {};
  for (const k of Object.keys(sx)) stats[k] = k === 'tipos' ? [...new Set([...sx.tipos, ...sy.tipos])] : k === 'escuro' ? sx.escuro || sy.escuro : Math.max(sx[k], sy[k]);
  const conquistas = { ...y.conquistas, ...x.conquistas };
  const moedasDia = x.moedasDia.dia === y.moedasDia.dia ? { dia: x.moedasDia.dia, ganhas: Math.max(x.moedasDia.ganhas, y.moedasDia.ganhas) } : x.moedasDia.dia > y.moedasDia.dia ? x.moedasDia : y.moedasDia;
  return {
    tipos: [...new Set([...x.tipos, ...y.tipos])],
    enfeites: [...new Set([...x.enfeites, ...y.enfeites])],
    potes: [...new Set([...x.potes, ...y.potes])],
    fases, estante, conquistas, stats, moedasDia,
    ultimo: x.ultimo,
  };
}

export const temTipo = (dados, id) => tipoPorId(id).preco === 0 || normalizarDados(dados).tipos.includes(id);
export const temEnfeite = (dados, id) => (enfeitePorId(id)?.preco ?? 1) === 0 || normalizarDados(dados).enfeites.includes(id);
export const temPote = (dados, id) => potePorId(id).preco === 0 || normalizarDados(dados).potes.includes(id);

// categoria: 'tipo', 'enfeite' ou 'pote'
const CATALOGO = { tipo: [TIPOS, 'tipos'], enfeite: [ENFEITES, 'enfeites'], pote: [POTES, 'potes'] };
export function comprar(carteira, dados, categoria, id) {
  const [itens, campo] = CATALOGO[categoria] ?? [];
  const item = itens?.find((i) => i.id === id);
  if (!item || !item.preco) return { erro: 'Isso não está à venda.' };
  const d = normalizarDados(dados);
  if (d[campo].includes(id)) return { erro: 'Você já tem.' };
  const moedas = carteira?.moedas ?? 0;
  if (moedas < item.preco) return { erro: `Faltam ${item.preco - moedas} moedas.` };
  d[campo].push(id);
  return { carteira: { ...carteira, moedas: moedas - item.preco }, dados: d };
}

export function guardarNaEstante(dados, slime, agora = Date.now()) {
  const d = normalizarDados(dados);
  const s = slimeValido({ ...slime, t: agora });
  if (!s) return d;
  d.estante = [...d.estante, s].slice(-MAX_ESTANTE);
  return d;
}
export function apagarDaEstante(dados, t) {
  const d = normalizarDados(dados);
  d.estante = d.estante.filter((e) => e.t !== t);
  return d;
}

export function registrarFase(dados, n, estrelas) {
  const d = normalizarDados(dados);
  const antes = d.fases[n] ?? 0;
  if (estrelas > antes) d.fases[n] = Math.min(3, estrelas);
  return { dados: d, antes, moedas: moedasGanhas(antes, estrelas) };
}
export const faseLiberada = (dados, n) => n === 1 || (normalizarDados(dados).fases[n - 1] ?? 0) >= 1;
export function proximaFase(dados) {
  const d = normalizarDados(dados);
  for (let n = 1; n <= TOTAL_FASES; n++) if (!d.fases[n]) return n;
  return TOTAL_FASES;
}
export const totalEstrelas = (dados) => Object.values(normalizarDados(dados).fases).reduce((t, n) => t + n, 0);

// ---------- Cores (contas de cor usadas no desenho e no termocrômico) ----------
export function hexParaRgb(hex) {
  const h = String(hex).replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function misturar(a, b, t) { return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t); }
// a cor quente do slime que muda de cor: gira o tom e clareia
export function corQuente(rgb) {
  const [r, g, b] = rgb.map((v) => v / 255);
  const mx = Math.max(r, g, b); const mn = Math.min(r, g, b);
  let h = 0; const l = (mx + mn) / 2; const dl = mx - mn;
  const s = dl ? dl / (1 - Math.abs(2 * l - 1)) : 0;
  if (dl) h = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4;
  h = (h * 60 + 360 + 70) % 360;
  return hslParaRgb(h, Math.max(0.65, s), Math.min(0.8, l + 0.1));
}
export function hslParaRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s; const x = c * (1 - Math.abs(((h / 60) % 2) - 1)); const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}
