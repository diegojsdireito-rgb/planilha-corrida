// Detetive pelo Mundo: a lógica pura (sem DOM), testável no Node.
// Um trapalhão do Bando da Bagunça rouba um tesouro e foge por várias cidades. Em cada cidade
// certa, as testemunhas contam para onde ele foi (e às vezes como ele é); nas erradas, ninguém
// viu nada. O caderno de suspeitos filtra a quadrilha até sobrar um, e com o mandado certo a
// detetive prende o trapalhão na última cidade, antes de acabar o prazo.

// ---------- Sorteio com semente ----------

export function semente(n) {
  let a = n >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function embaralhar(lista, aleatorio) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(aleatorio() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const sortear = (lista, aleatorio) => lista[Math.floor(aleatorio() * lista.length)];

// ---------- A quadrilha ----------
// Cada característica é dividida por exatamente dois suspeitos, e nenhum par de suspeitos
// divide duas características: quaisquer duas características diferentes já apontam um só.

export const CATEGORIAS = [
  { id: 'cor', nome: 'Cor', icone: '🎨' },
  { id: 'acessorio', nome: 'Na cabeça ou no pescoço', icone: '🎩' },
  { id: 'comida', nome: 'Comida favorita', icone: '🍽️' },
  { id: 'hobby', nome: 'Mania', icone: '🛴' },
];

export const VALORES = {
  cor: [
    { id: 'laranja', nome: 'Laranja', icone: '🟠', direta: 'Vi {ele} passando correndo: tinha o pelo laranja!', indireta: 'Era da cor de uma cenoura, da cabeça aos pés.' },
    { id: 'pretoebranco', nome: 'Preto e branco', icone: '⚫', direta: 'Era todo preto e branco!', indireta: 'Tinha as cores de uma zebra, mas não era zebra!' },
    { id: 'cinza', nome: 'Cinza', icone: '🩶', direta: 'Tinha o pelo cinza.', indireta: 'Era da cor de uma nuvem de chuva.' },
    { id: 'marrom', nome: 'Marrom', icone: '🟤', direta: 'Tinha o pelo marrom.', indireta: 'Era da cor de chocolate ao leite.' },
  ],
  acessorio: [
    { id: 'boina', nome: 'Boina vermelha', icone: '🔴', direta: 'Usava uma boina vermelha caída de lado.', indireta: 'Tinha na cabeça um chapéu redondo e achatado, vermelho como um tomate.' },
    { id: 'oculos', nome: 'Óculos escuros', icone: '🕶️', direta: 'Usava óculos escuros, mesmo sem sol!', indireta: 'Escondia os olhos atrás de lentes bem pretinhas.' },
    { id: 'cachecol', nome: 'Cachecol listrado', icone: '🧣', direta: 'Usava um cachecol listrado.', indireta: 'Tinha uma faixa de lã listrada enrolada no pescoço.' },
    { id: 'cartola', nome: 'Cartola', icone: '🎩', direta: 'Usava uma cartola preta.', indireta: 'Tinha um chapéu alto e preto, igual ao de mágico.' },
  ],
  comida: [
    { id: 'pastel', nome: 'Pastel', icone: '🥟', direta: 'Comprou um pastel e saiu comendo.', indireta: 'Pediu aquele salgado de massa fininha, frito, com recheio de queijo.' },
    { id: 'brigadeiro', nome: 'Brigadeiro', icone: '🍫', direta: 'Perguntou onde vendia brigadeiro.', indireta: 'Queria um docinho de chocolate enroladinho, coberto de granulado.' },
    { id: 'sorvete', nome: 'Sorvete', icone: '🍦', direta: 'Estava tomando um sorvete de três bolas.', indireta: 'Pediu uma casquinha bem geladinha, de três sabores.' },
    { id: 'pipoca', nome: 'Pipoca', icone: '🍿', direta: 'Comprou um saco enorme de pipoca.', indireta: 'Comia uns floquinhos de milho estourado, um atrás do outro.' },
  ],
  hobby: [
    { id: 'patinete', nome: 'Patinete', icone: '🛴', direta: 'Fugiu num patinete, fazendo zigue-zague!', indireta: 'Saiu deslizando em pé, numa tábua com guidão e rodinhas.' },
    { id: 'sanfona', nome: 'Sanfona', icone: '🪗', direta: 'Estava tocando sanfona na fila.', indireta: 'Carregava um instrumento que abre e fecha, fazendo música.' },
    { id: 'pipa', nome: 'Pipa', icone: '🪁', direta: 'Estava soltando pipa ali na praça.', indireta: 'Levava um papagaio de papel colorido, com rabiola.' },
    { id: 'bicicleta', nome: 'Bicicleta', icone: '🚲', direta: 'Deixou a bicicleta encostada aqui na porta.', indireta: 'Foi embora pedalando em duas rodas, tocando a campainha.' },
  ],
};

export const SUSPEITOS = [
  { id: 'gato', nome: 'Gato Bigodudo', bicho: 'gato', pronome: 'ele', cor: 'laranja', acessorio: 'boina', comida: 'pastel', hobby: 'patinete' },
  { id: 'raposa', nome: 'Raposa Fofoqueira', bicho: 'raposa', pronome: 'ela', cor: 'laranja', acessorio: 'oculos', comida: 'brigadeiro', hobby: 'sanfona' },
  { id: 'pinguim', nome: 'Pinguim Guloso', bicho: 'pinguim', pronome: 'ele', cor: 'pretoebranco', acessorio: 'boina', comida: 'sorvete', hobby: 'pipa' },
  { id: 'panda', nome: 'Panda Soneca', bicho: 'panda', pronome: 'ele', cor: 'pretoebranco', acessorio: 'oculos', comida: 'pipoca', hobby: 'bicicleta' },
  { id: 'coelha', nome: 'Coelha Pula-Pula', bicho: 'coelha', pronome: 'ela', cor: 'cinza', acessorio: 'cachecol', comida: 'pastel', hobby: 'bicicleta' },
  { id: 'lobo', nome: 'Lobo Trapalhão', bicho: 'lobo', pronome: 'ele', cor: 'cinza', acessorio: 'cartola', comida: 'brigadeiro', hobby: 'pipa' },
  { id: 'macaca', nome: 'Macaca Malandrinha', bicho: 'macaca', pronome: 'ela', cor: 'marrom', acessorio: 'cachecol', comida: 'sorvete', hobby: 'sanfona' },
  { id: 'urso', nome: 'Urso Atrapalhado', bicho: 'urso', pronome: 'ele', cor: 'marrom', acessorio: 'cartola', comida: 'pipoca', hobby: 'patinete' },
];

export const suspeito = (id) => SUSPEITOS.find((s) => s.id === id);
export const valor = (cat, id) => VALORES[cat].find((v) => v.id === id);

// Quem combina com tudo o que foi anotado no caderno.
export function filtrar(marcas = {}) {
  return SUSPEITOS.filter((s) => CATEGORIAS.every((c) => !marcas[c.id] || s[c.id] === marcas[c.id]));
}
// O mandado sai quando sobra um suspeito só.
export function mandado(marcas = {}) {
  const r = filtrar(marcas);
  return r.length === 1 ? r[0].id : null;
}

// ---------- Lugares para investigar ----------

export const LUGARES = [
  { id: 'mercado', nome: 'Mercado', em: 'no', icone: '🧺', quem: 'a vendedora de frutas', rosto: '👩‍🌾' },
  { id: 'museu', nome: 'Museu', em: 'no', icone: '🏛️', quem: 'o guia do museu', rosto: '🧑‍🏫' },
  { id: 'aeroporto', nome: 'Aeroporto', em: 'no', icone: '✈️', quem: 'a pilota', rosto: '👩‍✈️' },
  { id: 'porto', nome: 'Porto', em: 'no', icone: '⚓', quem: 'o marinheiro', rosto: '🧔' },
  { id: 'biblioteca', nome: 'Biblioteca', em: 'na', icone: '📚', quem: 'a bibliotecária', rosto: '👩‍🦳' },
  { id: 'hotel', nome: 'Hotel', em: 'no', icone: '🏨', quem: 'o recepcionista', rosto: '💁‍♂️' },
  { id: 'praca', nome: 'Praça', em: 'na', icone: '🌳', quem: 'o vovô do banquinho', rosto: '👴' },
  { id: 'sorveteria', nome: 'Sorveteria', em: 'na', icone: '🍨', quem: 'a sorveteira', rosto: '👩‍🍳' },
  { id: 'estacao', nome: 'Estação de trem', em: 'na', icone: '🚉', quem: 'o bilheteiro', rosto: '👨‍💼' },
];
export const lugar = (id) => LUGARES.find((l) => l.id === id);

const BECO = [
  'Hum… ninguém assim passou por aqui hoje.',
  'Não vi nenhum trapalhão por aqui, detetive. Será que é a cidade certa?',
  'Por aqui está tudo tranquilo. Acho que você pegou o caminho errado!',
  'Trapalhão com tesouro? Não, não vi ninguém assim.',
  'Hoje só passaram turistas comuns por aqui. Ninguém suspeito!',
];
const PERTO = [
  'Psiu, detetive! Vi alguém se escondendo aqui por perto…',
  'Cuidado! Ouvi um barulho de trapalhada logo ali do lado!',
  'Alguém passou correndo com um pacote embrulhado. Está bem pertinho!',
];

// ---------- Tempo e níveis ----------

export const HORAS = { investigar: 2, viajar: 5, capanga: 1 };
export const HORA_INICIAL = 8; // o caso começa segunda-feira, 8 h
export const DIAS = ['segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado', 'domingo'];

// cidades: quantas cidades a mais o trapalhão visita depois da cidade do roubo.
export const NIVEIS = {
  facil: { cidades: 3, tracos: 2, folga: 36, pistas: 'diretas', tracoDireto: true, nome: 'Fácil' },
  medio: { cidades: 5, tracos: 3, folga: 30, pistas: 'mistas', tracoDireto: true, nome: 'Médio' },
  dificil: { cidades: 7, tracos: 4, folga: 20, pistas: 'indiretas', tracoDireto: false, nome: 'Difícil' },
};
export const MOEDAS = { facil: 20, medio: 35, dificil: 50 };

// O pior caso de quem joga certo: investigar os três lugares de cada cidade e só acertar
// o esconderijo no último lugar.
export function prazoMinimo(cidades) {
  return cidades * (3 * HORAS.investigar + HORAS.viajar) + 3 * HORAS.investigar;
}

export function horario(horas) {
  const t = HORA_INICIAL + horas;
  const dia = Math.floor(t / 24);
  const hora = t % 24;
  return { dia, hora, nomeDia: DIAS[dia % 7], texto: `${DIAS[dia % 7].replace('-feira', '')}, ${hora}h` };
}

// ---------- Cidades ----------
// lon/lat aproximados (para o mapa). As pistas falam da cidade em que estão escritas:
// são o que as testemunhas da cidade ANTERIOR contam. Diretas citam um lugar famoso;
// indiretas pedem um pouco de conhecimento (comida, festa, estado, bandeira, moeda…).

const BRASIL = [
  { id: 'rio', nome: 'Rio de Janeiro', uf: 'RJ', lon: -43.17, lat: -22.91, cena: 'cristo', cor: '#1e88e5', tesouro: 'a bola de ouro do Maracanã',
    diretas: ['{Ele} disse que ia subir no bondinho do Pão de Açúcar!', '{Ele} queria dar um abraço no Cristo Redentor.', '{Ele} perguntou o caminho da praia de Copacabana.'],
    indiretas: ['{Ele} ia para a cidade que foi capital do Brasil até 1960, quando Brasília ficou pronta.', '{Ele} falou que ia para a Cidade Maravilhosa.', '{Ele} queria ver um jogo no Maracanã, um dos estádios mais famosos do mundo.'] },
  { id: 'sp', nome: 'São Paulo', uf: 'SP', lon: -46.63, lat: -23.55, cena: 'predios', cor: '#546e7a', tesouro: 'o relógio da torre da Estação da Luz',
    diretas: ['{Ele} queria passear na Avenida Paulista.', '{Ele} disse que ia andar de bicicleta no Parque Ibirapuera.', '{Ele} queria comer sanduíche de mortadela no Mercadão.'],
    indiretas: ['{Ele} ia para a maior cidade do Brasil.', '{Ele} ia para a Terra da Garoa.', '{Ele} ia para a capital do estado com mais gente do país.'] },
  { id: 'bsb', nome: 'Brasília', uf: 'DF', lon: -47.88, lat: -15.79, cena: 'congresso', cor: '#00897b', tesouro: 'a bandeira gigante da Praça dos Três Poderes',
    diretas: ['{Ele} queria ver o Congresso Nacional, com uma cúpula para cima e outra para baixo.', '{Ele} ia visitar a Catedral que parece uma coroa.'],
    indiretas: ['{Ele} ia para a capital do Brasil.', '{Ele} ia para a cidade planejada que, vista de cima, parece um avião.', '{Ele} ia para a cidade inaugurada em 1960, no meio do Cerrado.'] },
  { id: 'ssa', nome: 'Salvador', uf: 'BA', lon: -38.5, lat: -12.97, cena: 'elevador', cor: '#f4511e', tesouro: 'o berimbau de ouro do Pelourinho',
    diretas: ['{Ele} queria andar no Elevador Lacerda!', '{Ele} ia passear no Pelourinho, de casinhas coloridas.'],
    indiretas: ['{Ele} ia para a primeira capital do Brasil.', '{Ele} queria comer acarajé feito pela baiana.', '{Ele} queria amarrar uma fitinha do Senhor do Bonfim no pulso.'] },
  { id: 'bh', nome: 'Belo Horizonte', uf: 'MG', lon: -43.94, lat: -19.92, cena: 'igreja', cor: '#8e24aa', tesouro: 'a forma de pão de queijo de ouro do Mercado Central',
    diretas: ['{Ele} queria ver a igrejinha da Pampulha, com azulejos azuis.', '{Ele} ia passear na Praça da Liberdade.'],
    indiretas: ['{Ele} ia para a capital de Minas Gerais.', '{Ele} queria comer pão de queijo e feijão tropeiro na terra dos mineiros.', '{Ele} ia para a capital rodeada pela Serra do Curral.'] },
  { id: 'vix', nome: 'Vitória', uf: 'ES', lon: -40.34, lat: -20.32, cena: 'ponte', cor: '#3949ab', tesouro: 'a panela de barro mais antiga das paneleiras',
    diretas: ['{Ele} queria atravessar a Terceira Ponte.', '{Ele} queria ver as paneleiras de Goiabeiras fazendo panelas de barro.'],
    indiretas: ['{Ele} ia comer moqueca capixaba, feita na panela de barro.', '{Ele} ia para a capital do Espírito Santo.', '{Ele} ia para a terra dos capixabas.'] },
  { id: 'cwb', nome: 'Curitiba', uf: 'PR', lon: -49.27, lat: -25.43, cena: 'estufa', cor: '#43a047', tesouro: 'a pinha de ouro do Jardim Botânico',
    diretas: ['{Ele} queria ver a estufa de vidro do Jardim Botânico.', '{Ele} ia visitar a Ópera de Arame.'],
    indiretas: ['{Ele} queria andar no ônibus que para nas estações-tubo.', '{Ele} ia para a capital do Paraná.', '{Ele} ia para a capital que tem o pinheiro-araucária como símbolo.'] },
  { id: 'flo', nome: 'Florianópolis', uf: 'SC', lon: -48.55, lat: -27.6, cena: 'pontepenso', cor: '#039be5', tesouro: 'a prancha de surfe dourada da Joaquina',
    diretas: ['{Ele} queria ver a Ponte Hercílio Luz.', '{Ele} queria surfar na praia da Joaquina.'],
    indiretas: ['{Ele} ia para a Ilha da Magia.', '{Ele} ia para a capital de Santa Catarina.', '{Ele} queria comer ostras fresquinhas na capital catarinense.'] },
  { id: 'poa', nome: 'Porto Alegre', uf: 'RS', lon: -51.23, lat: -30.03, cena: 'usina', cor: '#c62828', tesouro: 'a cuia de chimarrão de prata do Mercado Público',
    diretas: ['{Ele} queria ver o pôr do sol no Guaíba.', '{Ele} ia passear na Usina do Gasômetro.'],
    indiretas: ['{Ele} queria tomar chimarrão com os gaúchos.', '{Ele} ia para a capital mais ao sul do Brasil.', '{Ele} ia para a capital do Rio Grande do Sul.'] },
  { id: 'cgr', nome: 'Campo Grande', uf: 'MS', lon: -54.62, lat: -20.47, cena: 'natureza', cor: '#6d4c41', tesouro: 'a tigela de sobá dourada da Feira Central',
    diretas: ['{Ele} queria comer sobá na Feira Central.', '{Ele} ia visitar o Parque das Nações Indígenas.'],
    indiretas: ['{Ele} ia para a Cidade Morena, de terra vermelha.', '{Ele} ia para a capital de Mato Grosso do Sul.', '{Ele} queria tomar tereré, o mate bem geladinho.'] },
  { id: 'cgb', nome: 'Cuiabá', uf: 'MT', lon: -56.1, lat: -15.6, cena: 'obelisco', cor: '#ef6c00', tesouro: 'a viola de cocho dourada',
    diretas: ['{Ele} ia ver o marco do Centro Geodésico da América do Sul.', '{Ele} queria passear na Chapada dos Guimarães, pertinho de lá.'],
    indiretas: ['{Ele} ia para a capital de Mato Grosso.', '{Ele} ia para a cidade bem no meio da América do Sul.', '{Ele} queria comer peixe pintado com farofa de banana.'] },
  { id: 'gyn', nome: 'Goiânia', uf: 'GO', lon: -49.26, lat: -16.69, cena: 'parque', cor: '#7cb342', tesouro: 'a viola caipira dourada da Praça Cívica',
    diretas: ['{Ele} ia passear no Parque Vaca Brava.', '{Ele} queria ver um show sertanejo na Praça Cívica.'],
    indiretas: ['{Ele} ia para a capital de Goiás.', '{Ele} queria comer arroz com pequi e empadão goiano.', '{Ele} ia para a capital famosa pelas duplas de música sertaneja.'] },
  { id: 'pmw', nome: 'Palmas', uf: 'TO', lon: -48.33, lat: -10.18, cena: 'girassol', cor: '#fbc02d', tesouro: 'o girassol de ouro da Praça dos Girassóis',
    diretas: ['{Ele} ia ver a enorme Praça dos Girassóis.', '{Ele} queria nadar na praia da Graciosa, no lago.'],
    indiretas: ['{Ele} ia para a capital mais nova do Brasil.', '{Ele} queria comprar bolsas de capim dourado, o ouro do Jalapão.', '{Ele} ia para a capital do Tocantins.'] },
  { id: 'bel', nome: 'Belém', uf: 'PA', lon: -48.49, lat: -1.46, cena: 'mercado', cor: '#5e35b1', tesouro: 'a balança antiga do Ver-o-Peso',
    diretas: ['{Ele} ia ao mercado Ver-o-Peso!', '{Ele} queria ver a procissão do Círio de Nazaré.'],
    indiretas: ['{Ele} queria provar pato no tucupi.', '{Ele} ia tomar açaí de verdade, com peixe frito.', '{Ele} ia para a capital do Pará.'] },
  { id: 'mao', nome: 'Manaus', uf: 'AM', lon: -60.02, lat: -3.1, cena: 'cupula', cor: '#2e7d32', tesouro: 'o lustre de cristal do Teatro Amazonas',
    diretas: ['{Ele} ia ver o Teatro Amazonas, com a cúpula colorida.', '{Ele} queria ver o Encontro das Águas.'],
    indiretas: ['{Ele} ia ver onde o Rio Negro e o Rio Solimões correm lado a lado sem se misturar.', '{Ele} queria comer o sanduíche x-caboquinho, com tucumã.', '{Ele} ia para a capital do Amazonas, o maior estado do Brasil.'] },
  { id: 'mcp', nome: 'Macapá', uf: 'AP', lon: -51.07, lat: 0.03, cena: 'forte', cor: '#00acc1', tesouro: 'o canhão de bronze do forte de São José',
    diretas: ['{Ele} ia ver o monumento Marco Zero do Equador.', '{Ele} queria visitar o forte de São José de Macapá.'],
    indiretas: ['{Ele} ia para a capital cortada pela Linha do Equador.', '{Ele} queria jogar bola no estádio em que a linha do meio de campo é a Linha do Equador.', '{Ele} ia para a capital do Amapá.'] },
  { id: 'bvb', nome: 'Boa Vista', uf: 'RR', lon: -60.67, lat: 2.82, cena: 'monumento', cor: '#d81b60', tesouro: 'a pepita gigante do Monumento aos Garimpeiros',
    diretas: ['{Ele} ia passear na Orla Taumanan.', '{Ele} queria ver o Monumento aos Garimpeiros.'],
    indiretas: ['{Ele} ia para a única capital que fica inteirinha acima da Linha do Equador.', '{Ele} ia para a cidade planejada com ruas em forma de leque.', '{Ele} ia para a capital de Roraima.'] },
  { id: 'pvh', nome: 'Porto Velho', uf: 'RO', lon: -63.9, lat: -8.76, cena: 'caixas', cor: '#00838f', tesouro: 'o apito da Maria-Fumaça da Madeira-Mamoré',
    diretas: ['{Ele} queria ver a velha Estrada de Ferro Madeira-Mamoré.', '{Ele} ia ver as Três Caixas d\'Água, símbolo da cidade.'],
    indiretas: ['{Ele} ia para a capital na beira do Rio Madeira.', '{Ele} ia para a capital de Rondônia.', '{Ele} queria ver a Maria-Fumaça da ferrovia mais famosa da Amazônia.'] },
  { id: 'rbr', nome: 'Rio Branco', uf: 'AC', lon: -67.81, lat: -9.97, cena: 'palacio', cor: '#558b2f', tesouro: 'a castanha de ouro do Palácio Rio Branco',
    diretas: ['{Ele} ia passear no calçadão da Gameleira.', '{Ele} queria visitar o Palácio Rio Branco.'],
    indiretas: ['{Ele} ia para a capital do Acre.', '{Ele} ia para a capital mais a oeste do Brasil.', '{Ele} queria tomar café da manhã com baixaria, o cuscuz com carne moída e ovo.'] },
  { id: 'slz', nome: 'São Luís', uf: 'MA', lon: -44.3, lat: -2.53, cena: 'casarao', cor: '#1565c0', tesouro: 'o azulejo mais antigo dos casarões',
    diretas: ['{Ele} queria ver os casarões cobertos de azulejos portugueses.', '{Ele} ia dançar Bumba Meu Boi na festa de São João do centro histórico.'],
    indiretas: ['{Ele} ia para a única capital do Brasil fundada por franceses.', '{Ele} queria tomar Guaraná Jesus, o refrigerante cor-de-rosa.', '{Ele} ia para a capital do Maranhão, chamada de Jamaica brasileira por causa do reggae.'] },
  { id: 'the', nome: 'Teresina', uf: 'PI', lon: -42.8, lat: -5.09, cena: 'rio', cor: '#2e7d32', tesouro: 'o vaso de cerâmica gigante do Poti Velho',
    diretas: ['{Ele} ia ver o encontro dos rios Poti e Parnaíba.', '{Ele} queria visitar o Polo Cerâmico do Poti Velho.'],
    indiretas: ['{Ele} ia para a única capital do Nordeste longe do mar.', '{Ele} ia para a Cidade Verde, cheia de árvores.', '{Ele} ia para a capital do Piauí.'] },
  { id: 'for', nome: 'Fortaleza', uf: 'CE', lon: -38.52, lat: -3.73, cena: 'jangada', cor: '#0097a7', tesouro: 'a jangada de ouro da Praia de Iracema',
    diretas: ['{Ele} queria comer caranguejo na Praia do Futuro.', '{Ele} ia visitar o Centro Dragão do Mar.'],
    indiretas: ['{Ele} ia para a capital do Ceará.', '{Ele} queria comer baião de dois e ver um show de humor cearense.', '{Ele} ia para a capital do Nordeste que tem nome de construção de soldados.'] },
  { id: 'nat', nome: 'Natal', uf: 'RN', lon: -35.21, lat: -5.79, cena: 'forte', cor: '#ffa000', tesouro: 'o caju de ouro do maior cajueiro do mundo',
    diretas: ['{Ele} ia ver o Forte dos Reis Magos.', '{Ele} queria andar de buggy nas dunas de Genipabu.'],
    indiretas: ['{Ele} ia para a capital que tem nome de festa de fim de ano.', '{Ele} ia para a capital do Rio Grande do Norte.', '{Ele} queria ver o maior cajueiro do mundo, pertinho dali.'] },
  { id: 'jpa', nome: 'João Pessoa', uf: 'PB', lon: -34.86, lat: -7.12, cena: 'farol', cor: '#e53935', tesouro: 'a lente do farol do Cabo Branco',
    diretas: ['{Ele} ia ver o farol do Cabo Branco.', '{Ele} queria ir à Ponta do Seixas, o ponto mais a leste das Américas.'],
    indiretas: ['{Ele} ia para a cidade onde o sol nasce primeiro nas Américas.', '{Ele} ia para a capital da Paraíba.', '{Ele} queria ouvir o saxofonista que toca no pôr do sol da praia do Jacaré, pertinho dali.'] },
  { id: 'rec', nome: 'Recife', uf: 'PE', lon: -34.88, lat: -8.05, cena: 'pontes', cor: '#fb8c00', tesouro: 'a sombrinha de frevo dourada',
    diretas: ['{Ele} ia ver o Galo da Madrugada no Carnaval!', '{Ele} queria dançar frevo no Marco Zero.'],
    indiretas: ['{Ele} ia para a Veneza brasileira, cheia de rios e pontes.', '{Ele} queria comer bolo de rolo, fininho e enroladinho.', '{Ele} ia para a capital de Pernambuco.'] },
  { id: 'mcz', nome: 'Maceió', uf: 'AL', lon: -35.74, lat: -9.67, cena: 'praia', cor: '#26a69a', tesouro: 'a renda filé mais bonita do Pontal da Barra',
    diretas: ['{Ele} queria ir de jangada até as piscinas naturais da Pajuçara.', '{Ele} ia passear na praia de Ponta Verde.'],
    indiretas: ['{Ele} ia para a capital de Alagoas.', '{Ele} queria comer sururu, o mariscozinho da lagoa Mundaú.', '{Ele} ia comprar renda filé das rendeiras do Pontal da Barra.'] },
  { id: 'aju', nome: 'Aracaju', uf: 'SE', lon: -37.07, lat: -10.91, cena: 'arcos', cor: '#ab47bc', tesouro: 'o caranguejo de ouro da Passarela do Caranguejo',
    diretas: ['{Ele} ia passear na Orla de Atalaia.', '{Ele} queria ver a Passarela do Caranguejo.'],
    indiretas: ['{Ele} ia para a capital do menor estado do Brasil.', '{Ele} ia para a capital de Sergipe.', '{Ele} ia para a capital do estado onde fica o Cânion de Xingó.'] },
];

const MUNDO = [
  { id: 'paris', nome: 'Paris', pais: 'França', bandeira: '🇫🇷', lon: 2.35, lat: 48.86, cena: 'eiffel', cor: '#3949ab', tesouro: 'o laço de fita dourado da Torre Eiffel',
    diretas: ['{Ele} disse que ia subir na Torre Eiffel!', '{Ele} queria ver a Mona Lisa no Museu do Louvre.'],
    indiretas: ['{Ele} ia para o país da bandeira azul, branca e vermelha, com as listras em pé.', '{Ele} queria comer croissant e pagar com euro.', '{Ele} queria ver uma torre de ferro bem alta, construída há mais de 130 anos.'] },
  { id: 'londres', nome: 'Londres', pais: 'Reino Unido', bandeira: '🇬🇧', lon: -0.13, lat: 51.51, cena: 'bigben', cor: '#c62828', tesouro: 'o chapéu peludo de um guarda real',
    diretas: ['{Ele} queria ouvir o Big Ben tocar!', '{Ele} ia ver a troca da guarda no Palácio de Buckingham.'],
    indiretas: ['{Ele} trocou o dinheiro por libras esterlinas.', '{Ele} queria andar num ônibus vermelho de dois andares.', '{Ele} queria tomar chá das cinco perto do rio Tâmisa.'] },
  { id: 'roma', nome: 'Roma', pais: 'Itália', bandeira: '🇮🇹', lon: 12.5, lat: 41.9, cena: 'coliseu', cor: '#2e7d32', tesouro: 'o capacete de gladiador do Coliseu',
    diretas: ['{Ele} ia ver o Coliseu, onde lutavam os gladiadores!', '{Ele} queria jogar uma moeda na Fontana di Trevi.'],
    indiretas: ['{Ele} queria comer pizza e macarrão no país que tem forma de bota.', '{Ele} ia para o país da bandeira verde, branca e vermelha, sem nenhum desenho.', '{Ele} ia aprender a dizer "ciao" e "grazie".'] },
  { id: 'barcelona', nome: 'Barcelona', pais: 'Espanha', bandeira: '🇪🇸', lon: 2.17, lat: 41.39, cena: 'sagrada', cor: '#f9a825', tesouro: 'o lagarto de azulejos do Parque Güell',
    diretas: ['{Ele} queria ver a igreja Sagrada Família, que parece um castelo de areia!', '{Ele} ia passear no Parque Güell, com o lagarto de azulejos.'],
    indiretas: ['{Ele} queria ver uma igreja que está sendo construída há mais de cem anos.', '{Ele} queria comer paella, o arroz amarelinho da Espanha.', '{Ele} ia ver dança flamenca na Espanha.'] },
  { id: 'lisboa', nome: 'Lisboa', pais: 'Portugal', bandeira: '🇵🇹', lon: -9.14, lat: 38.72, cena: 'forte', cor: '#00897b', tesouro: 'a caravela de prata da Torre de Belém',
    diretas: ['{Ele} ia ver a Torre de Belém, na beira do rio Tejo.', '{Ele} queria andar no bondinho amarelo que sobe as ladeiras de Lisboa.'],
    indiretas: ['{Ele} queria comer pastel de nata no país de onde saíram as caravelas de Cabral.', '{Ele} ia para um país da Europa onde todo mundo fala português.', '{Ele} queria ouvir fado, a música mais famosa de Portugal.'] },
  { id: 'berlim', nome: 'Berlim', pais: 'Alemanha', bandeira: '🇩🇪', lon: 13.4, lat: 52.52, cena: 'portao', cor: '#424242', tesouro: 'a carruagem de bronze do Portão de Brandemburgo',
    diretas: ['{Ele} queria passar pelo Portão de Brandemburgo.', '{Ele} ia ver os pedaços que sobraram do Muro de Berlim.'],
    indiretas: ['{Ele} ia para o país da bandeira preta, vermelha e amarela.', '{Ele} queria comer salsicha com pretzel na Alemanha.', '{Ele} ia para a cidade que já foi dividida em duas por um muro.'] },
  { id: 'amsterda', nome: 'Amsterdã', pais: 'Países Baixos', bandeira: '🇳🇱', lon: 4.9, lat: 52.37, cena: 'moinho', cor: '#ef6c00', tesouro: 'a tulipa de ouro do mercado de flores',
    diretas: ['{Ele} ia passear de barco pelos canais de Amsterdã.', '{Ele} queria ver os moinhos de vento e os campos de tulipas.'],
    indiretas: ['{Ele} comprou tamancos de madeira e uma tulipa.', '{Ele} ia para o país que tem mais bicicletas do que gente.', '{Ele} ia para a Holanda, terra dos moinhos.'] },
  { id: 'atenas', nome: 'Atenas', pais: 'Grécia', bandeira: '🇬🇷', lon: 23.73, lat: 37.98, cena: 'templo', cor: '#1e88e5', tesouro: 'a coroa de louros do Partenon',
    diretas: ['{Ele} queria subir até o Partenon, o templo cheio de colunas.', '{Ele} ia visitar a Acrópole.'],
    indiretas: ['{Ele} ia para o país onde nasceram os Jogos Olímpicos.', '{Ele} ia para o país da bandeira de listras azuis e brancas, com uma cruz no cantinho.', '{Ele} queria ouvir as histórias de Zeus e dos deuses do Olimpo.'] },
  { id: 'moscou', nome: 'Moscou', pais: 'Rússia', bandeira: '🇷🇺', lon: 37.62, lat: 55.75, cena: 'catedral', cor: '#d32f2f', tesouro: 'a matriosca de ouro do Kremlin',
    diretas: ['{Ele} queria ver a Catedral de São Basílio, com cúpulas que parecem sorvete!', '{Ele} ia passear na Praça Vermelha.'],
    indiretas: ['{Ele} comprou bonecas matrioscas, que cabem uma dentro da outra.', '{Ele} ia para o maior país do mundo.', '{Ele} ia para a capital da Rússia.'] },
  { id: 'cairo', nome: 'Cairo', pais: 'Egito', bandeira: '🇪🇬', lon: 31.24, lat: 30.04, cena: 'piramide', cor: '#f9a825', tesouro: 'a máscara dourada de um faraó',
    diretas: ['{Ele} ia ver as pirâmides e a Esfinge!', '{Ele} queria passear de barco no rio Nilo.'],
    indiretas: ['{Ele} queria conhecer as múmias dos faraós.', '{Ele} ia aprender a escrever com hieróglifos.', '{Ele} ia para a capital do Egito.'] },
  { id: 'nairobi', nome: 'Nairóbi', pais: 'Quênia', bandeira: '🇰🇪', lon: 36.82, lat: -1.29, cena: 'savana', cor: '#8d6e63', tesouro: 'o tambor de ouro do mercado Maasai',
    diretas: ['{Ele} ia ao Parque Nacional de Nairóbi ver girafas com prédios atrás!', '{Ele} queria dar comida às girafas no Centro das Girafas de Nairóbi.'],
    indiretas: ['{Ele} aprendeu a dizer "jambo", que quer dizer "oi" em suaíli.', '{Ele} ia para a capital do Quênia, na África.', '{Ele} queria ver os guerreiros maasai pulando bem alto.'] },
  { id: 'cabo', nome: 'Cidade do Cabo', pais: 'África do Sul', bandeira: '🇿🇦', lon: 18.42, lat: -33.92, cena: 'mesa', cor: '#00897b', tesouro: 'o diamante azul do porto',
    diretas: ['{Ele} ia subir a Montanha da Mesa, que é retinha em cima!', '{Ele} queria ver os pinguins da praia de Boulders.'],
    indiretas: ['{Ele} ia ver pinguins numa praia da África!', '{Ele} trocou o dinheiro por rands.', '{Ele} ia ver o Cabo da Boa Esperança.'] },
  { id: 'toquio', nome: 'Tóquio', pais: 'Japão', bandeira: '🇯🇵', lon: 139.69, lat: 35.69, cena: 'fuji', cor: '#e53935', tesouro: 'o leque de seda do imperador',
    diretas: ['{Ele} ia subir na Torre de Tóquio, vermelha e branca.', '{Ele} queria ver o Monte Fuji lá de longe.'],
    indiretas: ['{Ele} ia para o país da bandeira branca com uma bola vermelha.', '{Ele} queria comer sushi e pagar com ienes.', '{Ele} queria ver as cerejeiras floridas, as sakuras.'] },
  { id: 'pequim', nome: 'Pequim', pais: 'China', bandeira: '🇨🇳', lon: 116.4, lat: 39.9, cena: 'muralha', cor: '#c62828', tesouro: 'a lanterna de jade da Cidade Proibida',
    diretas: ['{Ele} queria caminhar na Grande Muralha!', '{Ele} ia visitar a Cidade Proibida.'],
    indiretas: ['{Ele} ia ver pandas-gigantes no país deles.', '{Ele} ia para o país da bandeira vermelha com estrelas amarelas.', '{Ele} queria comer pato laqueado e ver a dança do dragão no ano-novo.'] },
  { id: 'agra', nome: 'Agra', pais: 'Índia', bandeira: '🇮🇳', lon: 78.01, lat: 27.18, cena: 'taj', cor: '#ff8f00', tesouro: 'a pedra preciosa do Taj Mahal',
    diretas: ['{Ele} queria ver o Taj Mahal, todo branquinho!', '{Ele} ia visitar o Forte de Agra, feito de pedra vermelha.'],
    indiretas: ['{Ele} ia para o país da bandeira laranja, branca e verde, com uma roda azul no meio.', '{Ele} ia ver tigres-de-bengala e pagar com rúpias.', '{Ele} queria comer curry e ver vacas passeando tranquilas pela rua.'] },
  { id: 'sydney', nome: 'Sydney', pais: 'Austrália', bandeira: '🇦🇺', lon: 151.21, lat: -33.87, cena: 'opera', cor: '#0288d1', tesouro: 'o bumerangue de ouro da Ópera',
    diretas: ['{Ele} ia ver a Ópera de Sydney, que parece um monte de velas de barco!', '{Ele} queria subir na ponte Harbour Bridge.'],
    indiretas: ['{Ele} ia ver cangurus e coalas de pertinho.', '{Ele} trocou o dinheiro por dólares australianos.', '{Ele} queria aprender a jogar bumerangue.'] },
  { id: 'novayork', nome: 'Nova York', pais: 'Estados Unidos', bandeira: '🇺🇸', lon: -74.0, lat: 40.71, cena: 'liberdade', cor: '#26a69a', tesouro: 'a tocha dourada da Estátua da Liberdade',
    diretas: ['{Ele} ia ver a Estátua da Liberdade, com a tocha na mão!', '{Ele} queria passear no Central Park.'],
    indiretas: ['{Ele} ia para o país da bandeira com 50 estrelas e listras vermelhas e brancas.', '{Ele} ia para a cidade apelidada de Grande Maçã.', '{Ele} trocou o dinheiro por dólares americanos.'] },
  { id: 'toronto', nome: 'Toronto', pais: 'Canadá', bandeira: '🇨🇦', lon: -79.38, lat: 43.65, cena: 'torrefina', cor: '#e53935', tesouro: 'o pote de xarope de bordo dourado',
    diretas: ['{Ele} ia subir na Torre CN, bem alta e fininha.', '{Ele} queria ver as Cataratas do Niágara, numa viagem curtinha de lá.'],
    indiretas: ['{Ele} ia para o país da bandeira com uma folha vermelha.', '{Ele} queria comer panqueca com xarope de bordo.', '{Ele} queria ver alces e jogar hóquei no gelo.'] },
  { id: 'mexico', nome: 'Cidade do México', pais: 'México', bandeira: '🇲🇽', lon: -99.13, lat: 19.43, cena: 'degraus', cor: '#43a047', tesouro: 'o sombreiro de ouro dos mariachis',
    diretas: ['{Ele} queria subir na Pirâmide do Sol, pertinho da capital.', '{Ele} ia ouvir os mariachis na Praça Garibaldi.'],
    indiretas: ['{Ele} ia para o país da bandeira com uma águia comendo uma serpente.', '{Ele} queria comer tacos com guacamole.', '{Ele} queria ver as caveirinhas coloridas do Dia dos Mortos.'] },
  { id: 'buenosaires', nome: 'Buenos Aires', pais: 'Argentina', bandeira: '🇦🇷', lon: -58.38, lat: -34.6, cena: 'obelisco', cor: '#4fc3f7', tesouro: 'o sapato de tango dourado do Caminito',
    diretas: ['{Ele} ia tirar foto no Obelisco de Buenos Aires!', '{Ele} queria ver as casinhas coloridas do Caminito.'],
    indiretas: ['{Ele} ia aprender a dançar tango.', '{Ele} ia para o país da bandeira azul-clara e branca com um sol no meio.', '{Ele} queria comer alfajor de doce de leite na Argentina.'] },
  { id: 'cusco', nome: 'Cusco', pais: 'Peru', bandeira: '🇵🇪', lon: -71.97, lat: -13.53, cena: 'machu', cor: '#6d4c41', tesouro: 'o sol de ouro dos incas',
    diretas: ['{Ele} queria visitar as ruínas de Machu Picchu!', '{Ele} ia passear na Praça de Armas de Cusco.'],
    indiretas: ['{Ele} ia para a antiga capital do Império Inca.', '{Ele} ia comprar um gorro de lã de alpaca no Peru.', '{Ele} queria fazer carinho numa lhama no país do Machu Picchu.'] },
  { id: 'santiago', nome: 'Santiago', pais: 'Chile', bandeira: '🇨🇱', lon: -70.67, lat: -33.45, cena: 'montanha', cor: '#1565c0', tesouro: 'a estrela de prata do Cerro San Cristóbal',
    diretas: ['{Ele} queria subir de bondinho no Cerro San Cristóbal.', '{Ele} ia ver a Cordilheira dos Andes cheia de neve, bem do lado da capital do Chile.'],
    indiretas: ['{Ele} ia para o país mais compridinho e fininho do mapa.', '{Ele} ia para o país dono da Ilha de Páscoa, com as estátuas moai.', '{Ele} ia para a capital do Chile.'] },
  { id: 'rio', nome: 'Rio de Janeiro', pais: 'Brasil', bandeira: '🇧🇷', lon: -43.17, lat: -22.91, cena: 'cristo', cor: '#43a047', tesouro: 'a bola de ouro do Maracanã',
    diretas: ['{Ele} queria dar um abraço no Cristo Redentor!', '{Ele} ia subir no bondinho do Pão de Açúcar.'],
    indiretas: ['{Ele} ia para o país do Carnaval e do samba.', '{Ele} ia para o país da bandeira verde e amarela, com um céu estrelado.', '{Ele} trocou o dinheiro por reais.'] },
  { id: 'istambul', nome: 'Istambul', pais: 'Turquia', bandeira: '🇹🇷', lon: 28.98, lat: 41.01, cena: 'mesquita', cor: '#e53935', tesouro: 'o tapete voador do Grande Bazar',
    diretas: ['{Ele} queria ver a Mesquita Azul, com seis torres fininhas.', '{Ele} ia ao Grande Bazar comprar tapetes.'],
    indiretas: ['{Ele} ia para a cidade que fica em dois continentes, na Europa e na Ásia.', '{Ele} ia para o país da bandeira vermelha com uma lua e uma estrela brancas.', '{Ele} queria comer doce de pistache na Turquia.'] },
  { id: 'reykjavik', nome: 'Reykjavík', pais: 'Islândia', bandeira: '🇮🇸', lon: -21.9, lat: 64.15, cena: 'aurora', cor: '#5e35b1', tesouro: 'o capacete viking de prata',
    diretas: ['{Ele} ia ver a igreja Hallgrímskirkja, que parece um foguete!', '{Ele} queria nadar na Lagoa Azul, de água quentinha.'],
    indiretas: ['{Ele} ia ver a aurora boreal e os gêiseres na terra do gelo e do fogo.', '{Ele} ia para uma ilha cheia de vulcões e geleiras, perto do Círculo Polar Ártico.', '{Ele} ia para a capital da Islândia.'] },
  { id: 'dubai', nome: 'Dubai', pais: 'Emirados Árabes', bandeira: '🇦🇪', lon: 55.27, lat: 25.2, cena: 'arranha', cor: '#90a4ae', tesouro: 'a lâmpada mágica de ouro',
    diretas: ['{Ele} queria subir no Burj Khalifa, o prédio mais alto do mundo!', '{Ele} ia ver a ilha artificial em forma de palmeira.'],
    indiretas: ['{Ele} ia passear de camelo no deserto, pertinho do prédio mais alto do mundo.', '{Ele} ia para uma cidade dos Emirados Árabes Unidos.', '{Ele} queria esquiar numa pista de neve dentro de um shopping, no meio do deserto.'] },
];

export const CIDADES = { brasil: BRASIL, mundo: MUNDO };
export const MODOS = {
  brasil: { id: 'brasil', nome: 'Brasil', icone: '🇧🇷', descricao: 'Capitais dos 26 estados e o Distrito Federal' },
  mundo: { id: 'mundo', nome: 'Mundo', icone: '🌎', descricao: `${MUNDO.length} cidades famosas em todos os continentes` },
};
export const cidade = (modo, id) => CIDADES[modo].find((c) => c.id === id);
export const rotuloCidade = (modo, c) => (modo === 'brasil' ? `${c.nome} (${c.uf})` : `${c.nome}, ${c.pais}`);

// Troca {ele}/{Ele} pelo pronome do suspeito.
export function comPronome(texto, pronome) {
  const P = pronome[0].toUpperCase() + pronome.slice(1);
  return texto.replaceAll('{Ele}', P).replaceAll('{ele}', pronome);
}

// ---------- Gerador do caso ----------

function pistasDeDestino(c, nivel, n, aleatorio) {
  const d = embaralhar(c.diretas, aleatorio);
  const i = embaralhar(c.indiretas, aleatorio);
  const tipo = NIVEIS[nivel].pistas;
  const ordem = tipo === 'diretas' ? [...d, ...i] : tipo === 'indiretas' ? [...i, ...d] : [d[0], i[0], ...i.slice(1), ...d.slice(1)];
  return ordem.slice(0, n);
}

export function gerarCaso(modo, nivel = 'medio', aleatorio = Math.random) {
  const cfg = NIVEIS[nivel] ?? NIVEIS.medio;
  const lista = CIDADES[modo];
  const n = cfg.cidades;
  const rota = embaralhar(lista.map((c) => c.id), aleatorio).slice(0, n + 1);
  const vilao = sortear(SUSPEITOS, aleatorio);
  const cats = embaralhar(CATEGORIAS.map((c) => c.id), aleatorio).slice(0, cfg.tracos);
  // As características aparecem em cidades diferentes; a primeira sempre logo no começo.
  const resto = embaralhar([...Array(n).keys()].slice(1), aleatorio).slice(0, cfg.tracos - 1);
  const comTraco = [0, ...resto].sort((a, b) => a - b);
  const fora = lista.map((c) => c.id).filter((id) => !rota.includes(id));

  const paradas = [];
  for (let i = 0; i < n; i++) {
    const prox = cidade(modo, rota[i + 1]);
    const k = comTraco.indexOf(i);
    const itens = pistasDeDestino(prox, nivel, k >= 0 ? 2 : 3, aleatorio).map((t) => ({ tipo: 'destino', texto: comPronome(t, vilao.pronome) }));
    if (k >= 0) {
      const cat = cats[k];
      const v = valor(cat, vilao[cat]);
      itens.push({ tipo: 'traco', cat, valor: v.id, texto: comPronome(cfg.tracoDireto ? v.direta : v.indireta, vilao.pronome) });
    }
    const lugares = embaralhar(LUGARES.map((l) => l.id), aleatorio).slice(0, 3);
    const opcoes = embaralhar([rota[i + 1], ...embaralhar(fora, aleatorio).slice(0, 3)], aleatorio);
    paradas.push({ cidade: rota[i], lugares: embaralhar(itens, aleatorio).map((it, j) => ({ lugar: lugares[j], ...it })), opcoes });
  }
  const final = { cidade: rota[n], lugares: embaralhar(LUGARES.map((l) => l.id), aleatorio).slice(0, 3), escondido: Math.floor(aleatorio() * 3) };
  // A semente do caso decide as cenas da novelinha (sorteada por último, para não mudar o resto).
  const sem = Math.floor(aleatorio() * 4294967296) >>> 0;
  return { modo, nivel, vilao: vilao.id, rota, paradas, final, prazo: prazoMinimo(n) + cfg.folga, tesouro: cidade(modo, rota[0]).tesouro, semente: sem };
}

// ---------- A novelinha ----------
// Nas cidades certas (nunca nas erradas), cerca de uma vez por cidade, o trapalhão disfarçado
// passa correndo e deixa cair alguma coisa; às vezes um capanga tenta atrasar a detetive.
// Tudo decidido pela semente do caso, sempre igual para o mesmo caso.

export const OBJETOS = [
  { id: 'pena', nome: 'uma pena colorida', icone: '🪶' },
  { id: 'pegada', nome: 'pegadas de lama', icone: '🐾' },
  { id: 'bala', nome: 'um papel de bala', icone: '🍬' },
  { id: 'botao', nome: 'um botão do casaco', icone: '🔘' },
];
export const CAPANGAS = [
  { id: 'pato', nome: 'um pato de chapéu', texto: 'Um pato de chapéu tentou atrasar você!' },
  { id: 'sapo', nome: 'um sapo de bigode falso', texto: 'Um sapo de bigode falso ficou pulando na sua frente!' },
];
export const MAX_CAPANGAS = 2;
export const objeto = (id) => OBJETOS.find((o) => o.id === id);
export const capanga = (id) => CAPANGAS.find((c) => c.id === id);

function hashTexto(t) {
  let h = 2166136261;
  for (const ch of t) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

// Uma entrada por cidade da rota com testemunhas (0 … n−1): null (nada acontece) ou
// { tipo: 'correndo' | 'capanga', quando: 'chegar' | 'investigar', vez, objeto | capanga, horas }.
// `vez`: na 1ª ou 2ª investigação nova da cidade. Na cidade do roubo, só ao investigar.
export function planoDaNovela(caso) {
  // Casos salvos antes da novelinha não têm semente: usa a rota e o trapalhão.
  const r = semente(caso.semente ?? hashTexto(`${caso.rota.join(',')}|${caso.vilao}`));
  const plano = [];
  let capangas = 0;
  for (let i = 0; i < n(caso); i++) {
    const aparece = r() < 0.75;
    const chegar = r() < 0.5;
    const vez = r() < 0.5 ? 1 : 2;
    const ehCapanga = r() < 0.3;
    const obj = sortear(OBJETOS, r);
    const cap = sortear(CAPANGAS, r);
    if (!aparece) { plano.push(null); continue; }
    const quando = i > 0 && chegar ? 'chegar' : 'investigar';
    if (ehCapanga && capangas < MAX_CAPANGAS) {
      capangas++;
      plano.push({ tipo: 'capanga', quando, vez, capanga: cap.id, horas: HORAS.capanga });
    } else {
      plano.push({ tipo: 'correndo', quando, vez, objeto: obj.id, horas: 0 });
    }
  }
  // Pelo menos uma vez no caso o trapalhão aparece correndo.
  if (!plano.some((p) => p?.tipo === 'correndo')) {
    const i = plano.findIndex((p) => !p);
    const k = i >= 0 ? i : 0;
    plano[k] = { tipo: 'correndo', quando: k > 0 ? 'chegar' : 'investigar', vez: 1, objeto: sortear(OBJETOS, r).id, horas: 0 };
  }
  return plano;
}

// Horas que os capangas vão tirar de quem passa por todas as cenas.
export const horasDeCapangas = (caso) => planoDaNovela(caso).reduce((t, p) => t + (p?.horas ?? 0), 0);

// Dispara a cena da cidade atual, se for a hora dela (no máximo uma vez por cidade).
function novela(caso, est, momento) {
  const i = indiceNaRota(caso, est);
  if (est.fim || i < 0 || i >= n(caso)) return null;
  if (!est.novela) est.novela = {};
  if (est.novela[est.onde]) return null;
  const ev = planoDaNovela(caso)[i];
  if (!ev || ev.quando !== momento) return null;
  if (momento === 'investigar') {
    const feitas = Object.keys(est.vistos).filter((k) => k.startsWith(`${est.onde}:`)).length;
    if (feitas !== ev.vez) return null;
  }
  est.novela[est.onde] = true;
  if (ev.horas) gastar(caso, est, ev.horas);
  return { ...ev, cidade: est.onde };
}

// ---------- Andamento da investigação ----------

export function novoEstado(caso) {
  return { onde: caso.rota[0], veioDe: null, passo: 0, tempo: 0, vistos: {}, marcas: {}, novela: {}, fim: null };
}

const n = (caso) => caso.rota.length - 1;
// Índice da cidade na rota, se a detetive já chegou nela pelo caminho certo.
export function indiceNaRota(caso, est, id = est.onde) {
  const i = caso.rota.indexOf(id);
  return i >= 0 && i <= est.passo ? i : -1;
}

// Os três lugares da cidade em que a detetive está.
export function lugaresAqui(caso, est) {
  const i = indiceNaRota(caso, est);
  if (i >= 0 && i < n(caso)) return caso.paradas[i].lugares.map((l) => l.lugar);
  if (i === n(caso)) return caso.final.lugares;
  // Cidade errada: lugares sorteados pelo nome, sempre os mesmos para a mesma cidade.
  let h = 0;
  for (const ch of est.onde) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return embaralhar(LUGARES.map((l) => l.id), semente(h)).slice(0, 3);
}

// O que a testemunha do lugar k diz (sem gastar tempo).
export function fala(caso, est, k) {
  const i = indiceNaRota(caso, est);
  if (i >= 0 && i < n(caso)) return { ...caso.paradas[i].lugares[k] };
  if (i === n(caso)) {
    if (k === caso.final.escondido) return { tipo: 'achou', texto: 'É ele! Achei o esconderijo!' };
    return { tipo: 'perto', texto: PERTO[(k + caso.final.escondido) % PERTO.length] };
  }
  let h = 0;
  for (const ch of est.onde) h = (h * 7 + ch.charCodeAt(0)) >>> 0;
  return { tipo: 'beco', texto: BECO[(h + k) % BECO.length] };
}

const chave = (est, k) => `${est.onde}:${k}`;
export const jaViu = (est, k) => Boolean(est.vistos[chave(est, k)]);

function gastar(caso, est, horas) {
  est.tempo += horas;
  if (est.tempo > caso.prazo) est.fim = 'tempo';
}

// Investiga o lugar k. Ver de novo um lugar já investigado não gasta tempo.
// Se a novelinha tiver uma cena aqui, ela vem em `evento` (e o capanga já gastou o tempo dele).
export function investigar(caso, est, k) {
  if (est.fim) return null;
  const f = fala(caso, est, k);
  const nova = !jaViu(est, k);
  if (nova) { est.vistos[chave(est, k)] = true; gastar(caso, est, HORAS.investigar); }
  if (est.fim) return f;
  if (f.tipo === 'achou') {
    const m = mandado(est.marcas);
    est.fim = m === caso.vilao ? 'preso' : m ? 'mandadoErrado' : 'semMandado';
    return f;
  }
  const ev = nova ? novela(caso, est, 'investigar') : null;
  if (ev) f.evento = ev;
  return f;
}

// Para onde dá para voar daqui: destinos (com a certa no meio) e a cidade anterior.
export function opcoesDeViagem(caso, est) {
  const i = indiceNaRota(caso, est);
  if (i < 0) return { destinos: [], anterior: est.veioDe };
  if (i === n(caso)) return { destinos: [], anterior: caso.rota[i - 1] };
  return { destinos: [...caso.paradas[i].opcoes], anterior: i > 0 ? caso.rota[i - 1] : null };
}

export function viajar(caso, est, destino) {
  if (est.fim) return est;
  const { destinos, anterior } = opcoesDeViagem(caso, est);
  if (!destinos.includes(destino) && destino !== anterior) throw new Error('Destino fora do mapa');
  est.veioDe = est.onde;
  est.onde = destino;
  if (destino === caso.rota[est.passo + 1]) est.passo++;
  gastar(caso, est, HORAS.viajar);
  // A cena da chegada, se houver (só nas cidades certas).
  est.evento = novela(caso, est, 'chegar');
  if (!est.evento) delete est.evento;
  return est;
}

export function anotar(est, cat, v) {
  if (est.marcas[cat] === v) delete est.marcas[cat]; else est.marcas[cat] = v;
  return est.marcas;
}

// Características que as testemunhas já contaram nesta partida.
export function tracosDescobertos(caso, est) {
  const r = [];
  caso.paradas.forEach((p, i) => p.lugares.forEach((l, k) => {
    if (l.tipo === 'traco' && est.vistos[`${caso.rota[i]}:${k}`]) r.push({ cat: l.cat, valor: l.valor });
  }));
  return r;
}

export const horasRestantes = (caso, est) => Math.max(0, caso.prazo - est.tempo);
export const naCidadeFinal = (caso, est) => indiceNaRota(caso, est) === n(caso);

// ---------- Álbum de viagens ----------
// As figurinhas vêm dos casos resolvidos, guardados no histórico (campo extra `cidades`).

export function album(historico) {
  const r = { brasil: new Set(), mundo: new Set() };
  for (const h of historico ?? []) {
    if (h.j !== 'detetive' || h.r !== 'vitoria' || !r[h.modo] || !Array.isArray(h.cidades)) continue;
    for (const id of h.cidades) if (cidade(h.modo, id)) r[h.modo].add(id);
  }
  return r;
}

export function casosResolvidos(historico) {
  return (historico ?? []).filter((h) => h.j === 'detetive' && h.r === 'vitoria').length;
}
