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
    indiretas: ['{Ele} ia para a primeira capital do Brasil.', '{Ele} ia para a capital da Bahia.', '{Ele} queria amarrar uma fitinha do Senhor do Bonfim no pulso.'] },
  { id: 'bh', nome: 'Belo Horizonte', uf: 'MG', lon: -43.94, lat: -19.92, cena: 'igreja', cor: '#8e24aa', tesouro: 'a forma de pão de queijo de ouro do Mercado Central',
    diretas: ['{Ele} queria ver a igrejinha da Pampulha, com azulejos azuis.', '{Ele} ia passear na Praça da Liberdade.'],
    indiretas: ['{Ele} ia para a capital de Minas Gerais.', '{Ele} queria comer pão de queijo no Mercado Central da capital mineira.', '{Ele} ia para a capital rodeada pela Serra do Curral.'] },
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
    indiretas: ['{Ele} ia tomar chimarrão na capital dos gaúchos.', '{Ele} ia para a capital mais ao sul do Brasil.', '{Ele} ia para a capital do Rio Grande do Sul.'] },
  { id: 'cgr', nome: 'Campo Grande', uf: 'MS', lon: -54.62, lat: -20.47, cena: 'natureza', cor: '#6d4c41', tesouro: 'a tigela de sobá dourada da Feira Central',
    diretas: ['{Ele} queria comer sobá na Feira Central.', '{Ele} ia visitar o Parque das Nações Indígenas.'],
    indiretas: ['{Ele} ia para a Cidade Morena, de terra vermelha.', '{Ele} ia para a capital de Mato Grosso do Sul.', '{Ele} queria ver as araras-canindé voando no meio da capital sul-mato-grossense.'] },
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
    diretas: ['{Ele} queria ver os casarões cobertos de azulejos portugueses.', '{Ele} ia visitar o Palácio dos Leões, na beira da baía.'],
    indiretas: ['{Ele} ia para a única capital do Brasil fundada por franceses.', '{Ele} queria tomar Guaraná Jesus, o refrigerante cor-de-rosa.', '{Ele} ia para a capital do Maranhão, chamada de Jamaica brasileira por causa do reggae.'] },
  { id: 'the', nome: 'Teresina', uf: 'PI', lon: -42.8, lat: -5.09, cena: 'rio', cor: '#2e7d32', tesouro: 'o vaso de cerâmica gigante do Poti Velho',
    diretas: ['{Ele} ia ver o encontro dos rios Poti e Parnaíba.', '{Ele} queria visitar o Polo Cerâmico do Poti Velho.'],
    indiretas: ['{Ele} ia para a única capital do Nordeste longe do mar.', '{Ele} ia para a Cidade Verde, cheia de árvores.', '{Ele} ia para a capital do Piauí.'] },
  { id: 'for', nome: 'Fortaleza', uf: 'CE', lon: -38.52, lat: -3.73, cena: 'jangada', cor: '#0097a7', tesouro: 'a jangada de ouro da Praia de Iracema',
    diretas: ['{Ele} queria comer caranguejo na Praia do Futuro.', '{Ele} ia visitar o Centro Dragão do Mar.'],
    indiretas: ['{Ele} ia para a capital do Ceará.', '{Ele} queria comer baião de dois na capital cearense.', '{Ele} ia para a capital do Nordeste que tem nome de construção de soldados.'] },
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
  // Cidades famosas que não são capitais.
  { id: 'foz', nome: 'Foz do Iguaçu', uf: 'PR', lon: -54.59, lat: -25.55, cena: 'cataratas', cor: '#0097a7', tesouro: 'o arco-íris de cristal das Cataratas',
    diretas: ['{Ele} ia ver as Cataratas do Iguaçu!', '{Ele} queria visitar a Usina de Itaipu, gigante de concreto.', '{Ele} ia tirar foto no Marco das Três Fronteiras.'],
    indiretas: ['{Ele} ia para a cidade onde o Brasil, a Argentina e o Paraguai se encontram, separados por dois rios.', '{Ele} queria ver mais de 200 quedas-d\'água de uma vez só, com arco-íris no meio.', '{Ele} queria ver os quatis passeando na trilha das quedas-d\'água.'] },
  { id: 'ouropreto', nome: 'Ouro Preto', uf: 'MG', lon: -43.5, lat: -20.39, cena: 'barroca', cor: '#8d6e63', tesouro: 'a lanterna dourada da mina de ouro',
    diretas: ['{Ele} queria subir as ladeiras de pedra até a Praça Tiradentes.', '{Ele} ia ver a Igreja de São Francisco de Assis, enfeitada pelo Aleijadinho.', '{Ele} queria visitar o Museu da Inconfidência.'],
    indiretas: ['{Ele} queria ver as esculturas do Aleijadinho, o grande artista do tempo do ouro.', '{Ele} ia para a cidade histórica que ficou famosa pelo ouro tirado das minas, há mais de 300 anos.', '{Ele} queria descer numa mina de ouro antiga, de capacete e lanterna.'] },
  { id: 'gramado', nome: 'Gramado', uf: 'RS', lon: -50.88, lat: -29.38, cena: 'chale', cor: '#ad1457', tesouro: 'o troféu Kikito de ouro',
    diretas: ['{Ele} queria comer chocolate quentinho na Rua Coberta.', '{Ele} ia andar de pedalinho no Lago Negro.'],
    indiretas: ['{Ele} ia para a cidade da serra de casinhas de estilo europeu e ruas cheias de hortênsias azuis.', '{Ele} queria ver o festival de cinema que dá o troféu Kikito.', '{Ele} queria comer fondue de queijo e de chocolate no friozinho da serra.'] },
  { id: 'paraty', nome: 'Paraty', uf: 'RJ', lon: -44.71, lat: -23.22, cena: 'colonial', cor: '#00897b', tesouro: 'o barquinho de prata da escuna',
    diretas: ['{Ele} queria passear de escuna pelas ilhas da baía de Paraty.', '{Ele} ia andar pelas ruas de pedra do centro histórico de Paraty.'],
    indiretas: ['{Ele} ia para a cidade colonial onde, na lua cheia, a maré alta entra nas ruas de pedra.', '{Ele} queria ir à Flip, uma festa de livros famosa numa cidadezinha colonial na beira do mar.', '{Ele} ia para a cidade de casinhas brancas com portas coloridas, entre a Serra do Mar e o oceano.'] },
  { id: 'bonito', nome: 'Bonito', uf: 'MS', lon: -56.48, lat: -21.13, cena: 'aguaclara', cor: '#039be5', tesouro: 'a lanterna de cristal da Gruta do Lago Azul',
    diretas: ['{Ele} queria flutuar no Rio da Prata, de água transparente.', '{Ele} ia ver a Gruta do Lago Azul.'],
    indiretas: ['{Ele} queria nadar de máscara no meio dos peixinhos, num rio tão transparente que parece aquário.', '{Ele} ia para a cidade com nome de elogio, famosa pelos rios cristalinos.', '{Ele} queria descer de rapel numa caverna funda, com um lago azul lá embaixo.'] },
  { id: 'petropolis', nome: 'Petrópolis', uf: 'RJ', lon: -43.18, lat: -22.5, cena: 'imperial', cor: '#f9a825', tesouro: 'a coroa de brilhantes do imperador',
    diretas: ['{Ele} queria ver a coroa do imperador no Museu Imperial.', '{Ele} ia ver o Palácio de Cristal.'],
    indiretas: ['{Ele} ia para a Cidade Imperial, onde Dom Pedro II passava o verão na serra.', '{Ele} queria visitar a casa do inventor do avião 14-Bis, que tem uma escada em que só cabe um pé de cada vez.', '{Ele} ia para a cidade na serra que tem o nome do imperador Pedro.'] },
  { id: 'noronha', nome: 'Fernando de Noronha', uf: 'PE', lon: -32.42, lat: -3.85, cena: 'doisirmaos', cor: '#00acc1', tesouro: 'a concha dourada da Baía do Sancho',
    diretas: ['{Ele} queria ver o Morro Dois Irmãos saindo do mar.', '{Ele} ia mergulhar na Baía do Sancho.'],
    indiretas: ['{Ele} ia para a ilha no meio do Oceano Atlântico onde os golfinhos-rotadores dão piruetas.', '{Ele} ia para o arquipélago onde as tartarugas-marinhas botam ovos na areia.', '{Ele} ia para a ilha tão protegida que só pode entrar um tanto de visitantes de cada vez.'] },
  { id: 'santos', nome: 'Santos', uf: 'SP', lon: -46.33, lat: -23.96, cena: 'navios', cor: '#2e7d32', tesouro: 'a xícara de café dourada da Bolsa do Café',
    diretas: ['{Ele} queria passear no maior jardim de praia do mundo.', '{Ele} ia visitar o Museu do Café, na Bolsa antiga.', '{Ele} queria ver o Museu Pelé.'],
    indiretas: ['{Ele} ia para a cidade do maior porto do Brasil, cheio de navios e contêineres coloridos.', '{Ele} ia para a cidade onde o Rei Pelé jogou futebol por quase vinte anos.', '{Ele} ia para o porto onde chegou, em 1908, o navio com os primeiros imigrantes japoneses.'] },
  { id: 'campina', nome: 'Campina Grande', uf: 'PB', lon: -35.88, lat: -7.23, cena: 'bandeirinhas', cor: '#e65100', tesouro: 'a sanfona dourada do Parque do Povo',
    diretas: ['{Ele} queria dançar quadrilha no Parque do Povo.', '{Ele} ia passear em volta do Açude Velho.'],
    indiretas: ['{Ele} ia para a cidade do Maior São João do Mundo, com forró o mês inteiro.', '{Ele} queria comer pamonha e canjica na festa junina mais famosa do Nordeste.', '{Ele} ia para a cidade do sertão famosa pelas faculdades de computação e tecnologia.'] },
  { id: 'caruaru', nome: 'Caruaru', uf: 'PE', lon: -35.98, lat: -8.28, cena: 'barro', cor: '#bf360c', tesouro: 'o bonequinho de barro mais antigo do Mestre Vitalino',
    diretas: ['{Ele} queria ver os artesãos do Alto do Moura.', '{Ele} ia passear na Feira de Caruaru.'],
    indiretas: ['{Ele} ia para a cidade do Mestre Vitalino, que fazia bonequinhos contando a vida do sertão.', '{Ele} ia para o maior centro de arte figurativa das Américas, cheio de bonequinhos de artesãos.', '{Ele} ia ver a feira tão grande e famosa que virou música de Luiz Gonzaga.'] },
  { id: 'parintins', nome: 'Parintins', uf: 'AM', lon: -56.74, lat: -2.63, cena: 'bois', cor: '#1565c0', tesouro: 'a estrela da testa do boi Caprichoso',
    diretas: ['{Ele} ia ver o festival no Bumbódromo.', '{Ele} queria torcer pelo boi Garantido ou pelo boi Caprichoso.'],
    indiretas: ['{Ele} ia para a ilha onde a cidade inteira se divide entre o boi vermelho e o boi azul.', '{Ele} queria ver bois-bumbás gigantes que se mexem, com toadas e muita cor.', '{Ele} ia para a cidade numa ilha do maior rio do mundo, famosa pela festa dos bois.'] },
  { id: 'portoseguro', nome: 'Porto Seguro', uf: 'BA', lon: -39.06, lat: -16.45, cena: 'caravela', cor: '#6a1b9a', tesouro: 'a bússola dourada da caravela',
    diretas: ['{Ele} queria ver o marco de pedra que os portugueses trouxeram, no Centro Histórico.', '{Ele} ia ver a réplica da nau de Cabral, no Memorial da Epopeia do Descobrimento.'],
    indiretas: ['{Ele} ia para a cidade onde as caravelas de Pedro Álvares Cabral chegaram em 1500.', '{Ele} queria ver o Monte Pascoal, o primeiro pedaço de terra do Brasil que os portugueses avistaram.', '{Ele} ia para a cidade do descobrimento, onde a história do Brasil começou a ser escrita.'] },
  { id: 'blumenau', nome: 'Blumenau', uf: 'SC', lon: -49.07, lat: -26.92, cena: 'enxaimel', cor: '#c62828', tesouro: 'o chapéu tirolês dourado da Vila Germânica',
    diretas: ['{Ele} ia à Oktoberfest de Blumenau.', '{Ele} queria ver as casas de enxaimel da Vila Germânica.'],
    indiretas: ['{Ele} ia para a cidade fundada por imigrantes alemães, com casas de madeira cruzada.', '{Ele} queria ver a festa alemã de outubro, com bandinha, roupas típicas e muita dança.', '{Ele} queria comer marreco recheado e strudel de maçã no vale do Rio Itajaí.'] },
  { id: 'lencois', nome: 'Lençóis', uf: 'BA', lon: -41.39, lat: -12.56, cena: 'chapada', cor: '#5d4037', tesouro: 'o diamante cor-de-rosa do garimpo',
    diretas: ['{Ele} ia subir o Morro do Pai Inácio para ver a Chapada Diamantina lá de cima.', '{Ele} queria escorregar no Ribeirão do Meio, um tobogã natural de pedra.'],
    indiretas: ['{Ele} ia para a cidade da época dos diamantes, a porta de entrada da Chapada Diamantina.', '{Ele} queria ver a Cachoeira da Fumaça, uma das mais altas do Brasil.', '{Ele} ia para a cidadezinha dos antigos garimpeiros de diamante, cercada de morros de topo reto.'] },
  { id: 'holambra', nome: 'Holambra', uf: 'SP', lon: -47.06, lat: -22.63, cena: 'flores', cor: '#d81b60', tesouro: 'a tulipa de cristal da Expoflora',
    diretas: ['{Ele} ia ver o Moinho Povos Unidos, o maior moinho da América Latina.', '{Ele} queria ir à Expoflora, a maior festa de flores da América Latina.'],
    indiretas: ['{Ele} ia para a Cidade das Flores, fundada por imigrantes holandeses.', '{Ele} queria ver campos de flores coloridas e casinhas de estilo holandês.', '{Ele} queria calçar tamancos de madeira e passear entre as tulipas no interior do Brasil.'] },
];

const MUNDO = [
  { id: 'paris', nome: 'Paris', pais: 'França', bandeira: '🇫🇷', lon: 2.35, lat: 48.86, cena: 'eiffel', cor: '#3949ab', tesouro: 'o laço de fita dourado da Torre Eiffel',
    diretas: ['{Ele} disse que ia subir na Torre Eiffel!', '{Ele} queria ver a Mona Lisa no Museu do Louvre.'],
    indiretas: ['{Ele} ia para o país da bandeira azul, branca e vermelha, com as listras em pé.', '{Ele} queria comer croissant numa padaria francesa.', '{Ele} queria ver uma torre de ferro bem alta, construída há mais de 130 anos.'] },
  { id: 'londres', nome: 'Londres', pais: 'Reino Unido', bandeira: '🇬🇧', lon: -0.13, lat: 51.51, cena: 'bigben', cor: '#c62828', tesouro: 'o chapéu peludo de um guarda real',
    diretas: ['{Ele} queria ouvir o Big Ben tocar!', '{Ele} ia ver a troca da guarda no Palácio de Buckingham.'],
    indiretas: ['{Ele} queria andar na roda-gigante London Eye, na beira do rio.', '{Ele} queria andar num ônibus vermelho de dois andares.', '{Ele} queria tomar chá das cinco perto do rio Tâmisa.'] },
  { id: 'roma', nome: 'Roma', pais: 'Itália', bandeira: '🇮🇹', lon: 12.5, lat: 41.9, cena: 'coliseu', cor: '#2e7d32', tesouro: 'o capacete de gladiador do Coliseu',
    diretas: ['{Ele} ia ver o Coliseu, onde lutavam os gladiadores!', '{Ele} queria jogar uma moeda na Fontana di Trevi.'],
    indiretas: ['{Ele} ia para a capital da Itália, que tem dentro dela o Vaticano, o menor país do mundo.', '{Ele} ia para a cidade que, diz a lenda, foi fundada pelos gêmeos Rômulo e Remo, criados por uma loba.', '{Ele} ia aprender a dizer "ciao" e "grazie" na capital da Itália.'] },
  { id: 'barcelona', nome: 'Barcelona', pais: 'Espanha', bandeira: '🇪🇸', lon: 2.17, lat: 41.39, cena: 'sagrada', cor: '#f9a825', tesouro: 'o lagarto de azulejos do Parque Güell',
    diretas: ['{Ele} queria ver a igreja Sagrada Família, que parece um castelo de areia!', '{Ele} ia passear no Parque Güell, com o lagarto de azulejos.'],
    indiretas: ['{Ele} queria ver uma igreja que está sendo construída há mais de cem anos.', '{Ele} queria ver as obras do arquiteto Gaudí, cheias de curvas e mosaicos coloridos.', '{Ele} queria ver um jogo do Barça, o time azul e grená.'] },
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
    indiretas: ['{Ele} ia para a capital do Japão, a cidade com mais gente do mundo.', '{Ele} queria atravessar o cruzamento de Shibuya, onde milhares de pessoas atravessam a rua juntas.', '{Ele} queria visitar Akihabara, o bairro cheio de lojas de desenho animado e videogame.'] },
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
    indiretas: ['{Ele} queria subir no Empire State, o arranha-céu famoso dos filmes.', '{Ele} ia para a cidade dos táxis amarelos, apelidada de Grande Maçã.', '{Ele} queria ver o desfile de balões gigantes do Dia de Ação de Graças.'] },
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
  { id: 'veneza', nome: 'Veneza', pais: 'Itália', bandeira: '🇮🇹', lon: 12.34, lat: 45.44, cena: 'gondola', cor: '#00897b', tesouro: 'a máscara de ouro do Carnaval',
    diretas: ['{Ele} queria passear de gôndola pelos canais de Veneza!', '{Ele} ia ver a Praça São Marcos e a Ponte de Rialto.'],
    indiretas: ['{Ele} ia para a cidade construída em cima da água, onde as ruas são canais e não passa nenhum carro.', '{Ele} queria comprar máscaras de Carnaval enfeitadas com penas e brilhos.', '{Ele} queria ver os sopradores de vidro colorido da ilha de Murano.'] },
  { id: 'madri', nome: 'Madri', pais: 'Espanha', bandeira: '🇪🇸', lon: -3.7, lat: 40.42, cena: 'urso', cor: '#c62828', tesouro: 'o medronho de ouro da estátua do urso',
    diretas: ['{Ele} queria ver a estátua do urso comendo frutinhas, na Porta do Sol.', '{Ele} ia visitar o Museu do Prado, cheio de quadros famosos.'],
    indiretas: ['{Ele} ia para a capital da Espanha.', '{Ele} queria comer churros com chocolate quente na capital espanhola.', '{Ele} queria ver o Palácio Real, com mais de 3 mil salas.'] },
  { id: 'viena', nome: 'Viena', pais: 'Áustria', bandeira: '🇦🇹', lon: 16.37, lat: 48.21, cena: 'rodagigante', cor: '#e53935', tesouro: 'a batuta dourada da orquestra',
    diretas: ['{Ele} queria andar na roda-gigante antiga do parque Prater.', '{Ele} ia visitar o Palácio de Schönbrunn.'],
    indiretas: ['{Ele} ia para a cidade onde Mozart compôs muitas músicas e todo mundo dança valsa.', '{Ele} queria comer torta Sacher, de chocolate com geleia de damasco.', '{Ele} ia para a capital da Áustria.'] },
  { id: 'praga', nome: 'Praga', pais: 'República Tcheca', bandeira: '🇨🇿', lon: 14.42, lat: 50.08, cena: 'relogio', cor: '#6d4c41', tesouro: 'a marionete de ouro do teatro',
    diretas: ['{Ele} queria ver o Relógio Astronômico, com bonequinhos que aparecem a cada hora.', '{Ele} ia atravessar a Ponte Carlos, cheia de estátuas.'],
    indiretas: ['{Ele} ia para a cidade das cem torres, cheia de telhados vermelhos.', '{Ele} queria assistir a um teatro de marionetes, uma tradição de lá.', '{Ele} ia para a capital da República Tcheca.'] },
  { id: 'bangkok', nome: 'Bangkok', pais: 'Tailândia', bandeira: '🇹🇭', lon: 100.5, lat: 13.76, cena: 'pagode', cor: '#ff8f00', tesouro: 'o elefante de jade do Grande Palácio',
    diretas: ['{Ele} ia ver o Grande Palácio, com telhados dourados.', '{Ele} queria fazer compras de barquinho no mercado flutuante.'],
    indiretas: ['{Ele} queria andar de tuk-tuk, o triciclo-táxi barulhento.', '{Ele} queria comer pad thai, o macarrão de arroz com amendoim.', '{Ele} ia para a capital da Tailândia, o país que tem o elefante como símbolo.'] },
  { id: 'seul', nome: 'Seul', pais: 'Coreia do Sul', bandeira: '🇰🇷', lon: 126.98, lat: 37.57, cena: 'seul', cor: '#3949ab', tesouro: 'o tambor real do palácio',
    diretas: ['{Ele} queria subir na Torre N Seoul, no alto da montanha.', '{Ele} ia visitar o Palácio Gyeongbokgung e ver a troca da guarda colorida.'],
    indiretas: ['{Ele} queria comer kimchi, a conserva apimentada de acelga.', '{Ele} queria vestir hanbok, a roupa tradicional coreana.', '{Ele} ia para a capital do país do K-pop.'] },
  { id: 'singapura', nome: 'Singapura', pais: 'Singapura', bandeira: '🇸🇬', lon: 103.82, lat: 1.35, cena: 'marina', cor: '#e53935', tesouro: 'a pérola do Merlion',
    diretas: ['{Ele} queria ver o Merlion, a estátua de leão com rabo de peixe que solta água.', '{Ele} ia ver as superárvores iluminadas do jardim Gardens by the Bay.'],
    indiretas: ['{Ele} ia para a cidade que também é um país inteiro, numa ilhazinha da Ásia.', '{Ele} queria ver o hotel de três torres com um "navio" lá em cima.', '{Ele} ia para a cidade tão limpinha que lá nem se vende chiclete.'] },
  { id: 'havana', nome: 'Havana', pais: 'Cuba', bandeira: '🇨🇺', lon: -82.37, lat: 23.11, cena: 'carros', cor: '#ec407a', tesouro: 'o maracá dourado da salsa',
    diretas: ['{Ele} queria passear num carro antigo conversível, cor de bala.', '{Ele} ia caminhar no Malecón, o calçadão na beira do mar.'],
    indiretas: ['{Ele} ia para a capital de Cuba, a maior ilha do Caribe.', '{Ele} queria dançar salsa nas ruas cheias de carros dos anos 1950.', '{Ele} ia para a cidade do Caribe onde muitos carros têm mais de 60 anos.'] },
  { id: 'bogota', nome: 'Bogotá', pais: 'Colômbia', bandeira: '🇨🇴', lon: -74.07, lat: 4.71, cena: 'monserrate', cor: '#fbc02d', tesouro: 'a balsa de ouro do El Dorado',
    diretas: ['{Ele} queria visitar o Museu do Ouro, com milhares de peças douradas.', '{Ele} ia subir de teleférico até o morro de Monserrate.'],
    indiretas: ['{Ele} queria conhecer a lenda do El Dorado e a balsa de ouro dos muíscas.', '{Ele} ia para a capital da Colômbia.', '{Ele} queria tomar café colombiano numa capital a 2.600 metros de altura.'] },
  { id: 'saofrancisco', nome: 'São Francisco', pais: 'Estados Unidos', bandeira: '🇺🇸', lon: -122.42, lat: 37.77, cena: 'golden', cor: '#e64a19', tesouro: 'o sino dourado do bondinho',
    diretas: ['{Ele} queria atravessar a ponte Golden Gate, vermelhinha.', '{Ele} ia andar no bondinho que sobe as ladeiras de São Francisco.'],
    indiretas: ['{Ele} queria ver os leões-marinhos tomando sol no Píer 39.', '{Ele} queria ver a ilha de Alcatraz, onde era uma prisão antiga.', '{Ele} ia para a cidade da ponte vermelha que some no meio da neblina.'] },
  { id: 'losangeles', nome: 'Los Angeles', pais: 'Estados Unidos', bandeira: '🇺🇸', lon: -118.24, lat: 34.05, cena: 'letreiro', cor: '#8e24aa', tesouro: 'a estatueta dourada do cinema',
    diretas: ['{Ele} queria tirar foto com o letreiro gigante de Hollywood.', '{Ele} ia procurar as estrelas na Calçada da Fama.'],
    indiretas: ['{Ele} ia para a cidade dos estúdios de cinema, onde fazem filmes e desenhos animados.', '{Ele} ia ver a festa do Oscar, com tapete vermelho.', '{Ele} queria ver o píer de Santa Mônica, com roda-gigante na praia.'] },
  { id: 'marrakech', nome: 'Marrakech', pais: 'Marrocos', bandeira: '🇲🇦', lon: -7.99, lat: 31.63, cena: 'minarete', cor: '#d84315', tesouro: 'a lanterna de cobre do mercado',
    diretas: ['{Ele} queria ver os encantadores de serpentes na praça Jemaa el-Fna.', '{Ele} ia visitar o Jardim Majorelle, todo pintado de azul.'],
    indiretas: ['{Ele} queria comer tagine, o ensopado feito numa panela com tampa de chapéu pontudo.', '{Ele} ia para a cidade vermelha do Marrocos, aos pés das montanhas Atlas.', '{Ele} queria comprar babuchas, os chinelinhos de bico fino, nos mercados chamados souks.'] },
  { id: 'panama', nome: 'Cidade do Panamá', pais: 'Panamá', bandeira: '🇵🇦', lon: -79.52, lat: 8.98, cena: 'canal', cor: '#1e88e5', tesouro: 'o leme dourado do canal',
    diretas: ['{Ele} queria ver os navios passando no Canal do Panamá.', '{Ele} ia passear no Casco Viejo, o bairro antigo.'],
    indiretas: ['{Ele} ia para a cidade do canal que liga o Oceano Atlântico ao Oceano Pacífico.', '{Ele} queria ver navios subindo e descendo como num elevador de água, nas eclusas.', '{Ele} queria ver o Biomuseo, o museu colorido de telhados tortos.'] },
  { id: 'edimburgo', nome: 'Edimburgo', pais: 'Escócia', bandeira: '🇬🇧', lon: -3.19, lat: 55.95, cena: 'castelo', cor: '#283593', tesouro: 'a gaita de foles de prata',
    diretas: ['{Ele} ia visitar o castelo construído em cima de um vulcão apagado.', '{Ele} queria ouvir gaita de foles na rua Royal Mile.'],
    indiretas: ['{Ele} queria ver homens de kilt, a saia xadrez escocesa.', '{Ele} ia para o país que tem o unicórnio como animal símbolo.', '{Ele} ia ver o maior festival de teatro de rua do mundo, que acontece todo mês de agosto.'] },
  { id: 'dublin', nome: 'Dublin', pais: 'Irlanda', bandeira: '🇮🇪', lon: -6.26, lat: 53.35, cena: 'portas', cor: '#2e7d32', tesouro: 'a harpa dourada',
    diretas: ['{Ele} queria atravessar a ponte Ha\'penny, sobre o rio Liffey.', '{Ele} ia ver a biblioteca antiga do Trinity College, com estantes até o teto.'],
    indiretas: ['{Ele} ia para o país do trevo de três folhas, todo verdinho.', '{Ele} queria procurar um duende com um pote de ouro no fim do arco-íris.', '{Ele} ia para a capital da Irlanda, que tem uma harpa como símbolo.'] },
  { id: 'copenhague', nome: 'Copenhague', pais: 'Dinamarca', bandeira: '🇩🇰', lon: 12.57, lat: 55.68, cena: 'nyhavn', cor: '#ef6c00', tesouro: 'a cauda de ouro da Pequena Sereia',
    diretas: ['{Ele} queria ver a estátua da Pequena Sereia, sentada numa pedra.', '{Ele} ia andar na montanha-russa antiga do parque Tivoli.'],
    indiretas: ['{Ele} ia para a cidade do escritor Hans Christian Andersen, que escreveu A Pequena Sereia.', '{Ele} ia para o país onde inventaram as pecinhas de montar LEGO.', '{Ele} queria ver as casinhas coloridas do canal de Nyhavn.'] },
  { id: 'oslo', nome: 'Oslo', pais: 'Noruega', bandeira: '🇳🇴', lon: 10.75, lat: 59.91, cena: 'viking', cor: '#5e35b1', tesouro: 'o escudo viking de bronze',
    diretas: ['{Ele} queria ver navios vikings de verdade no museu.', '{Ele} ia subir na rampa de salto de esqui de Holmenkollen.'],
    indiretas: ['{Ele} ia para a cidade onde é entregue o Prêmio Nobel da Paz.', '{Ele} queria ver o quadro O Grito, do pintor Edvard Munch.', '{Ele} queria navegar pelos fiordes, entre montanhas e água geladinha.'] },
  { id: 'kyoto', nome: 'Kyoto', pais: 'Japão', bandeira: '🇯🇵', lon: 135.77, lat: 35.01, cena: 'torii', cor: '#d32f2f', tesouro: 'a lanterna de pedra do jardim',
    diretas: ['{Ele} queria passar pelo túnel de mil portões vermelhos de Fushimi Inari.', '{Ele} ia ver o Pavilhão Dourado, que brilha no lago.'],
    indiretas: ['{Ele} ia para a cidade que foi a casa dos imperadores japoneses por mais de mil anos.', '{Ele} queria andar na floresta de bambus gigantes de Arashiyama.', '{Ele} queria ver o jardim de pedrinhas penteadas do templo Ryoan-ji.'] },
  { id: 'kualalumpur', nome: 'Kuala Lumpur', pais: 'Malásia', bandeira: '🇲🇾', lon: 101.69, lat: 3.14, cena: 'petronas', cor: '#0277bd', tesouro: 'a ponte de prata das torres gêmeas',
    diretas: ['{Ele} queria subir nas Torres Petronas, as torres gêmeas mais altas do mundo.', '{Ele} ia atravessar a ponte que liga as duas Torres Petronas, lá no alto.'],
    indiretas: ['{Ele} ia para a capital da Malásia.', '{Ele} queria comer nasi lemak, o arroz cozido no leite de coco.', '{Ele} ia para a cidade cujo nome quer dizer "encontro de rios barrentos".'] },
  { id: 'quito', nome: 'Quito', pais: 'Equador', bandeira: '🇪🇨', lon: -78.47, lat: -0.18, cena: 'equador', cor: '#00838f', tesouro: 'a bússola de ouro da Metade do Mundo',
    diretas: ['{Ele} queria pular de um lado para o outro da Terra no monumento Metade do Mundo.', '{Ele} ia subir de teleférico no vulcão Pichincha.'],
    indiretas: ['{Ele} ia para o país das tartarugas gigantes das Ilhas Galápagos.', '{Ele} ia para a capital que fica quase em cima da Linha do Equador, no meio dos Andes.', '{Ele} ia para o país que tem o nome da linha que divide a Terra ao meio.'] },
];

export const CIDADES = { brasil: BRASIL, mundo: MUNDO };
export const MODOS = {
  brasil: { id: 'brasil', nome: 'Brasil', icone: '🇧🇷', descricao: `As 27 capitais e mais ${BRASIL.length - 27} cidades famosas` },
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

// ---------- Mais cenas da novelinha ----------
// Além do trapalhão correndo e dos capangas, outras cenas curtas: a decolagem, a cidade errada,
// as chamadas da Dona Coruja no relógio-comunicador, a noite no hotel, o bilhete provocador e o
// mandado de prisão. `est.cenas` guarda o que já apareceu, para não repetir:
// { visita, decolou, errada, bilhete, noite, meio, pressa, mandados: [] }.
// Salvamentos antigos não têm `est.cenas`: começa vazio e tudo continua funcionando.
// As cenas não mudam as horas nem as regras: só contam o que já aconteceu.

export const HORAS_PRESSA = 12; // a chamada “Corra, detetive!” vem quando faltam 12 h ou menos
export const MAX_MANDADOS = 2; // cena do mandado: uma por suspeito, no máximo duas por caso
export const PLANTOES = ['tv', 'camera', 'reporter'];

const cenasDe = (est) => (est.cenas ??= {});
const baseDoCaso = (caso) => caso.semente ?? hashTexto(`${caso.rota.join(',')}|${caso.vilao}`);
// Sorteios separados dos da novelinha (o plano antigo continua igual).
const sorteioExtra = (caso, sal) => semente((baseDoCaso(caso) ^ Math.imul(sal, 2654435761)) >>> 0);

// Onde aparece o bilhete do trapalhão: uma cidade certa do meio da rota (nem a do roubo nem a
// final), de preferência uma sem outra cena ao investigar, e em qual investigação nova (1ª a 3ª).
export function planoExtra(caso) {
  const r = sorteioExtra(caso, 7);
  const plano = planoDaNovela(caso);
  const meio = [...Array(n(caso)).keys()].slice(1);
  const livres = meio.filter((i) => plano[i]?.quando !== 'investigar');
  const cidade = sortear(livres.length ? livres : meio, r);
  const ocupada = plano[cidade]?.quando === 'investigar' ? plano[cidade].vez : 0;
  const vezes = [1, 2, 3].filter((v) => v !== ocupada);
  return { bilhete: { cidade, vez: sortear(vezes, r) }, plantao: sortear(PLANTOES, r), chefe: Math.floor(r() * 3) };
}

// A decolagem: na primeira viagem do caso sempre; depois, mais ou menos uma viagem sim, outra não
// (sorteado pela semente e pelo número da viagem). Chame antes de `viajar`; só aparece uma vez por viagem.
export function decolagem(caso, est) {
  if (est.fim) return false;
  const c = cenasDe(est);
  const viagem = c.visita ?? 0;
  if (c.decolou === viagem) return false;
  c.decolou = viagem;
  return viagem === 0 || sorteioExtra(caso, 100 + viagem)() < 0.5;
}

// O relógio passou da meia-noite (só a primeira vez no caso), da metade do prazo ou está no fim.
function cenasDoRelogio(caso, est, antes) {
  if (est.fim) return [];
  const c = cenasDe(est);
  const r = [];
  if (!c.noite && horario(est.tempo).dia > horario(antes).dia) {
    c.noite = true;
    r.push({ tipo: 'noite', dia: horario(est.tempo).nomeDia });
  }
  const resta = caso.prazo - est.tempo;
  if (!c.pressa && resta <= HORAS_PRESSA) {
    c.pressa = true; c.meio = true; // se as duas chegam juntas, só a mais urgente aparece
    r.push({ tipo: 'chamada', quando: 'pressa', resta });
  } else if (!c.meio && est.tempo * 2 >= caso.prazo) {
    c.meio = true;
    r.push({ tipo: 'chamada', quando: 'meio', resta });
  }
  return r;
}

// Cenas extras ao investigar: a cidade errada (uma vez por visita, quando já há dois lugares
// vistos lá) e o bilhete provocador (uma vez por caso, na cidade e na vez sorteadas).
function cenasAoInvestigar(caso, est, nova) {
  if (est.fim) return [];
  const c = cenasDe(est);
  const i = indiceNaRota(caso, est);
  const vistos = [0, 1, 2].filter((k) => jaViu(est, k)).length;
  if (i < 0) {
    const visita = c.visita ?? 0;
    if (vistos >= 2 && c.errada !== visita) { c.errada = visita; return [{ tipo: 'errada', cidade: est.onde }]; }
    return [];
  }
  const b = planoExtra(caso).bilhete;
  if (nova && !c.bilhete && i === b.cidade && vistos === b.vez) { c.bilhete = true; return [{ tipo: 'bilhete', cidade: est.onde }]; }
  return [];
}

// O caderno chegou a um suspeito só: a cena do mandado (uma vez por suspeito, no máximo duas
// por caso). Devolve o suspeito do mandado novo, ou null.
export function mandadoNovo(est) {
  const m = mandado(est.marcas);
  if (!m || est.fim) return null;
  const c = cenasDe(est);
  if (!Array.isArray(c.mandados)) c.mandados = [];
  if (c.mandados.includes(m) || c.mandados.length >= MAX_MANDADOS) return null;
  c.mandados.push(m);
  return m;
}

// ---------- Postos da detetive e medalhas ----------
// Calculados pelos casos resolvidos do histórico (sem guardar nada a mais).

export const POSTOS = [
  { id: 'aprendiz', nome: 'Detetive Aprendiz', casos: 0, icone: '🔍', estrelas: 0 },
  { id: 'junior', nome: 'Detetive Júnior', casos: 3, icone: '🎖️', estrelas: 1 },
  { id: 'detetive', nome: 'Detetive', casos: 7, icone: '🏅', estrelas: 2 },
  { id: 'super', nome: 'Super Detetive', casos: 15, icone: '🌟', estrelas: 3 },
  { id: 'lendaria', nome: 'Detetive Lendária', casos: 30, icone: '👑', estrelas: 4 },
];
export function posto(casos = 0) {
  let p = POSTOS[0];
  for (const x of POSTOS) if (casos >= x.casos) p = x;
  return p;
}
export const proximoPosto = (casos = 0) => POSTOS.find((x) => x.casos > casos) ?? null;
// O posto novo, se resolver mais um caso (com `antes` casos já resolvidos) dá promoção.
export function promocao(antes = 0) {
  const a = posto(antes); const d = posto(antes + 1);
  return a.id === d.id ? null : d;
}
export const MEDALHAS = {
  facil: { id: 'bronze', nome: 'medalha de bronze', cor: '#cd7f32', claro: '#f0b27a' },
  medio: { id: 'prata', nome: 'medalha de prata', cor: '#9ea7b3', claro: '#e9eef3' },
  dificil: { id: 'ouro', nome: 'medalha de ouro', cor: '#e0a800', claro: '#ffe680' },
};
export const medalha = (nivel) => MEDALHAS[nivel] ?? MEDALHAS.medio;

// ---------- Andamento da investigação ----------

export function novoEstado(caso) {
  return { onde: caso.rota[0], veioDe: null, passo: 0, tempo: 0, vistos: {}, marcas: {}, novela: {}, cenas: {}, fim: null };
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
  const antes = est.tempo;
  if (nova) {
    est.vistos[chave(est, k)] = true;
    // A conversa começa do zero: as perguntas feitas aqui vão para `ouvidas`.
    if (!est.ouvidas) est.ouvidas = {};
    est.ouvidas[chave(est, k)] = [];
    gastar(caso, est, HORAS.investigar);
  }
  if (est.fim) return f;
  if (f.tipo === 'achou') {
    const m = mandado(est.marcas);
    est.fim = m === caso.vilao ? 'preso' : m ? 'mandadoErrado' : 'semMandado';
    return f;
  }
  const ev = nova ? novela(caso, est, 'investigar') : null;
  if (ev) f.evento = ev;
  // As outras cenas (noite, chamadas da chefe, cidade errada, bilhete) vêm em `extras`, em ordem.
  const extras = [...cenasDoRelogio(caso, est, antes), ...cenasAoInvestigar(caso, est, nova)];
  if (extras.length) f.extras = extras;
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
  const antes = est.tempo;
  const c = cenasDe(est);
  c.visita = (c.visita ?? 0) + 1;
  est.veioDe = est.onde;
  est.onde = destino;
  if (destino === caso.rota[est.passo + 1]) est.passo++;
  gastar(caso, est, HORAS.viajar);
  // A cena da chegada, se houver (só nas cidades certas).
  est.evento = novela(caso, est, 'chegar');
  if (!est.evento) delete est.evento;
  // Noite no hotel e chamadas da chefe, se o relógio passou da hora delas.
  const extras = cenasDoRelogio(caso, est, antes);
  if (extras.length) est.extras = extras; else delete est.extras;
  return est;
}

export function anotar(est, cat, v) {
  if (est.marcas[cat] === v) delete est.marcas[cat]; else est.marcas[cat] = v;
  return est.marcas;
}

// Características que as testemunhas já contaram nesta partida (quem perguntou “Como era?”).
// Salvamentos antigos não têm `ouvidas`: lá, investigar o lugar já bastava.
export function tracosDescobertos(caso, est) {
  const r = [];
  caso.paradas.forEach((p, i) => p.lugares.forEach((l, k) => {
    const ch = `${caso.rota[i]}:${k}`;
    const ouviu = est.ouvidas?.[ch];
    if (l.tipo === 'traco' && est.vistos[ch] && (!ouviu || ouviu.includes('como'))) r.push({ cat: l.cat, valor: l.valor, texto: l.texto });
  }));
  return r;
}

// ---------- A conversa com a testemunha ----------
// Em vez de uma resposta só, a detetive cumprimenta e escolhe perguntas. Cada pergunta revela
// no máximo uma parte do que o lugar entrega (`fala`): “Para onde?” revela a pista do destino,
// “Como era?” revela a característica. Na cidade errada ninguém revela nada. As frases variam
// conforme a semente do caso, a cidade e o lugar, sempre iguais para a mesma partida.

export const PERGUNTAS = [
  { id: 'viu', texto: 'Você viu alguém estranho por aqui?', icone: '👀' },
  { id: 'destino', texto: 'Para onde o trapalhão foi?', icone: '🧭' },
  { id: 'como', texto: 'Como era o trapalhão?', icone: '🔎' },
  { id: 'tchau', texto: 'Obrigada pela ajuda!', icone: '👋' },
];

const ABERTURAS = [
  'Oi! Eu sou detetive da Agência Lupa Mirim. 🔎',
  'Olá! Estou investigando um caso. Posso fazer umas perguntas?',
  'Com licença! Sou detetive e estou atrás de um trapalhão.',
  'Bom dia! Agência Lupa Mirim. Você pode me ajudar?',
];
const SAUDACOES = {
  mercado: ['Olá, detetive! Quer uma fruta fresquinha? Pode perguntar!', 'Oi, freguesa! Aqui no mercado eu vejo todo mundo passar.'],
  museu: ['Bem-vinda ao museu! Fale baixinho, por favor. 🤫', 'Olá! Eu conheço cada quadro daqui. Em que posso ajudar?'],
  aeroporto: ['Olá, detetive! Estou quase decolando, mas tenho um minutinho.', 'Oi! Do meu avião eu vejo a cidade inteira. Pode perguntar!'],
  porto: ['Ahoy, detetive! O que traz você ao porto?', 'Olá! Daqui do cais eu vejo todo mundo que embarca.'],
  biblioteca: ['Psiu… olá, detetive! Pode perguntar, mas bem baixinho.', 'Olá! Aqui chega muita gente procurando mapas e guias de viagem.'],
  hotel: ['Bem-vinda ao hotel! Em que posso ajudar, detetive?', 'Olá! Na recepção a gente vê quem chega e quem vai embora.'],
  praca: ['Olá, mocinha! Daqui do meu banquinho eu vejo tudo.', 'Oi, detetive! Senta aqui do meu lado e pergunta.'],
  sorveteria: ['Olá! Quer provar um sabor? Pode perguntar o que quiser!', 'Oi, detetive! Hoje a sorveteria está cheia de clientes.'],
  estacao: ['Olá, detetive! O próximo trem já vai sair, pergunte rapidinho!', 'Bom dia! Daqui da bilheteria eu vejo quem viaja.'],
};
const VIU_SIM = [
  'Vi sim! {Ele} passou por aqui agora há pouco, todo apressado.',
  'Sim, sim! {Ele} esteve aqui, carregando um pacote embrulhado.',
  'Ah, vi! Um tipo disfarçado, de chapéu e capa, olhando para todo lado.',
  'Esteve aqui, sim! Quase derrubou tudo de tanta pressa.',
  'Vi, vi! {Ele} chegou correndo, cochichando sozinho.',
];
const VIU_PERTO = ['Vi, sim… e acho que ainda está aqui na cidade!', 'Passou por aqui faz pouquinho. Está bem pertinho, detetive!'];
const INTRO_DESTINO = ['Deixa eu lembrar… Ah, já sei!', 'Hum… eu ouvi direitinho!', 'Isso eu sei! Presta atenção:', 'Foi bem rápido, mas eu escutei:'];
const SEM_DESTINO = ['Para onde? Ah, isso {ele} não contou…', 'Hum, não sei não. {Ele} saiu sem dizer nada.', 'Essa eu não sei! Mas reparei em outra coisa…'];
const INTRO_COMO = ['Reparei, sim! Olha só:', 'Ah, isso eu vi bem de pertinho!', 'Não esqueço nunca! Era assim:'];
const SEM_COMO = ['Usava um disfarce de chapéu e capa… não deu para ver direito.', 'Hum, passou tão rápido que não reparei.', 'Só vi a capa e o chapéu. O resto, não sei!'];
const PERTO_DESTINO = ['Acho que {ele} não saiu da cidade! Procure nos outros lugares daqui.', 'Ir embora? Não, não! {Ele} ainda está por aqui, num esconderijo.'];
const PERTO_COMO = ['Só vi um disfarce de chapéu e capa, e uns olhinhos amarelos brilhando!', 'Estava todo encapuzado… mas parecia nervoso!'];
const BECO_DESTINO = ['Não vi ninguém assim, então não sei dizer…', 'Hum… não vi ninguém assim por aqui. Será que é a cidade certa?', 'Trapalhão? Por aqui, não. Não sei de nada!'];
const BECO_COMO = ['Não reparei em ninguém diferente hoje.', 'Hum… não vi ninguém assim por aqui.', 'Ninguém com chapéu e capa passou aqui, detetive.'];
const TCHAU_SIM = ['De nada! Boa sorte, detetive!', 'Foi um prazer ajudar! Pega esse trapalhão!', 'Volte sempre! E cuidado com o Bando da Bagunça!'];
const TCHAU_NAO = ['De nada! Pena que não pude ajudar…', 'Boa sorte! Talvez em outra cidade alguém tenha visto.', 'Tchau, detetive! Espero que você ache a pista certa.'];

// Todas as frases da conversa, para a gravação das vozes.
export const FRASES_DA_CONVERSA = { detetive: ABERTURAS, saudacoes: SAUDACOES, testemunha: [...BECO, ...PERTO, 'É ele! Achei o esconderijo!', ...VIU_SIM, ...VIU_PERTO, ...INTRO_DESTINO, ...SEM_DESTINO, ...INTRO_COMO, ...SEM_COMO, ...PERTO_DESTINO, ...PERTO_COMO, ...BECO_DESTINO, ...BECO_COMO, ...TCHAU_SIM, ...TCHAU_NAO] };

// Escolhe uma frase da lista, sempre a mesma para a mesma partida, cidade, lugar e pergunta.
function variar(lista, caso, est, k, id) {
  const base = caso.semente ?? hashTexto(`${caso.rota.join(',')}|${caso.vilao}`);
  return lista[hashTexto(`${base}|${est.onde}|${k}|${id}`) % lista.length];
}
const doVilao = (caso, t) => comPronome(t, suspeito(caso.vilao)?.pronome ?? 'ele');

// O começo da conversa: a detetive se apresenta e a testemunha cumprimenta.
export function abertura(caso, est, k) {
  const id = lugaresAqui(caso, est)[k];
  return { eu: variar(ABERTURAS, caso, est, k, 'oi'), testemunha: variar(SAUDACOES[id] ?? SAUDACOES.praca, caso, est, k, 'ola') };
}

// A resposta da testemunha do lugar k para a pergunta `id`.
// { falas: [texto…], revela: null | { tipo: 'destino' | 'traco', texto, cat?, valor? }, humor: 'sim' | 'perto' | 'nada' }
export function resposta(caso, est, k, id) {
  const f = fala(caso, est, k);
  const v = (lista) => doVilao(caso, variar(lista, caso, est, k, id));
  const certo = f.tipo === 'destino' || f.tipo === 'traco';
  if (id === 'tchau') return { falas: [v(f.tipo === 'beco' ? TCHAU_NAO : TCHAU_SIM)], revela: null, humor: f.tipo === 'beco' ? 'nada' : 'sim' };
  if (f.tipo === 'beco') {
    const falas = id === 'viu' ? [f.texto] : [v(id === 'destino' ? BECO_DESTINO : BECO_COMO)];
    return { falas, revela: null, humor: 'nada' };
  }
  if (f.tipo === 'perto' || f.tipo === 'achou') {
    const falas = id === 'viu' ? [v(VIU_PERTO), f.texto] : [v(id === 'destino' ? PERTO_DESTINO : PERTO_COMO)];
    return { falas, revela: null, humor: 'perto' };
  }
  if (!certo || id === 'viu') return { falas: [v(VIU_SIM)], revela: null, humor: 'sim' };
  const pista = { tipo: f.tipo, texto: f.texto, ...(f.tipo === 'traco' ? { cat: f.cat, valor: f.valor } : {}) };
  if (id === 'destino') return f.tipo === 'destino' ? { falas: [v(INTRO_DESTINO), f.texto], revela: pista, humor: 'sim' } : { falas: [v(SEM_DESTINO)], revela: null, humor: 'sim' };
  if (id === 'como') return f.tipo === 'traco' ? { falas: [v(INTRO_COMO), f.texto], revela: pista, humor: 'sim' } : { falas: [v(SEM_COMO)], revela: null, humor: 'sim' };
  return { falas: [], revela: null, humor: 'sim' };
}

// Faz a pergunta (sem gastar tempo: o tempo já foi gasto ao chegar no lugar) e guarda
// que ela foi feita, para o caderno e para mostrar a conversa de novo.
export function perguntar(caso, est, k, id) {
  if (!jaViu(est, k) || !PERGUNTAS.some((p) => p.id === id)) return null;
  if (!est.ouvidas) est.ouvidas = {};
  const ch = chave(est, k);
  // Salvamento antigo (lugar visto sem `ouvidas`): a conversa começa agora.
  if (!est.ouvidas[ch]) est.ouvidas[ch] = [];
  if (!est.ouvidas[ch].includes(id)) est.ouvidas[ch].push(id);
  return resposta(caso, est, k, id);
}
export const perguntasFeitas = (est, k) => est.ouvidas?.[chave(est, k)] ?? [];

// O que já foi revelado nos lugares da cidade em que a detetive está.
export function revelacoesAqui(caso, est) {
  const r = [];
  for (let k = 0; k < 3; k++) {
    if (!jaViu(est, k)) continue;
    const feitas = est.ouvidas?.[chave(est, k)];
    // Salvamento antigo: o lugar visto já contava tudo.
    const ids = feitas ?? ['destino', 'como'];
    for (const id of ids) { const res = resposta(caso, est, k, id); if (res.revela) r.push({ k, ...res.revela }); }
  }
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
