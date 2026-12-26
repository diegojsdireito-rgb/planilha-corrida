// Corrida dos Cachinhos: veículos compridos (um por cenário) em que dá para subir e correr por cima.
// Os parados com rampa na frente: a menina sobe correndo pela rampa e anda em cima; de um para o outro
// passa trocando de faixa (todos têm a mesma altura) e no fim desce pulando (cai de volta no chão).
// Bater na frente de um veículo sem rampa, ou de lado num deles, é batida. Alguns vêm de frente
// (contramão), mais rápido que a corrida, sem rampa e sempre com aviso antes.
// Aparecem em "trechos": cada trecho é um padrão pronto, conferido para sempre ter um caminho
// (pelo chão ou por cima), e nada mais entra na pista enquanto ele passa.
// Só funções puras (nada de tela): z é a distância à frente da menina, como em corrida.js.

export const ALTURA_VAGAO = 1.7; // altura do teto (onde ela corre por cima)
export const RAMPA = 5; // comprimento da rampa na frente
export const COMP_CARRO = 6; // cada vagão (ou cada parte do ônibus sanfonado)
export const DEGRAU = 0.45; // o quanto ela sobe sozinha sem pular (o começo da rampa)
export const INICIO_VAGOES = 150; // metros de corrida antes do primeiro trecho de veículos
export const INICIO_CONTRAMAO_VAGAO = 300;
const LARGURA = 0.5; // meia largura (em faixas) para bater de lado
const APOIO = 0.52; // meia largura (em faixas) em que o teto ainda a segura
const CENTRO = 0.2; // já está na faixa (para entrar de frente na rampa)

// O veículo comprido de cada cenário (nome e figurinha para o aviso e a ajuda).
export const VAGOES = {
  cidade: { nome: 'Ônibus sanfonado', fig: '🚌' },
  praia: { nome: 'Trenzinho da praia', fig: '🚃' },
  floresta: { nome: 'Vagão de madeira', fig: '🚋' },
  neve: { nome: 'Trem enfeitado', fig: '🚂' },
  doces: { nome: 'Vagão de biscoito', fig: '🍪' },
  parque: { nome: 'Carrinho da montanha-russa', fig: '🎢' },
  deserto: { nome: 'Carroção', fig: '🛻' },
  lua: { nome: 'Módulo lunar', fig: '🚀' },
};

export function criarVagao(faixa, z, carros, rampa = false, vz = 0) {
  const r = rampa ? RAMPA : 0;
  return { tipo: 'vagao', faixa, z, carros, rampa: r, altura: ALTURA_VAGAO, comp: r + carros * COMP_CARRO, vz, nasceu: z };
}

// Altura do chão do veículo (rampa ou teto) no ponto (x, z), ou -1 se o ponto não está sobre ele.
export function superficie(o, x, z = 0) {
  if (o.quebrado || Math.abs(o.faixa - x) > APOIO) return -1;
  const u = z - o.z;
  if (u < -0.05 || u > o.comp + 0.05) return -1;
  if (u < o.rampa) return (o.altura * Math.max(0, u)) / o.rampa;
  return o.altura;
}

// O chão debaixo dela: o mais alto entre a rua (0) e os veículos que ela alcança sem pular
// (até um degrau acima dos pés, mais o tanto que a rampa sobe neste quadro). livre: qualquer altura
// (para quem desce do alto, como no fim da nave).
// Quem entra de frente na rampa (já na faixa dela) sempre sobe, mesmo que esteja no meio de um pulo
// e mais baixa que a rampa: só bate de lado.
export function chaoSob(objetos, x, y, passo = 0, livre = false) {
  let h = 0;
  const subida = DEGRAU + (ALTURA_VAGAO / RAMPA) * passo;
  for (const o of objetos) {
    if (o.tipo !== 'vagao') continue;
    const a = superficie(o, x);
    if (a <= h) continue;
    if (livre || a <= y + subida || (-o.z < o.rampa && Math.abs(o.faixa - x) <= CENTRO)) h = a;
  }
  return h;
}

// Bate quando o corpo dela está dentro do veículo: na frente (sem rampa), de lado, ou de lado na rampa
// onde ela já é mais alta que um degrau.
export function colideVagao(s, o) {
  if (Math.abs(o.faixa - s.x) > LARGURA) return false;
  const u = -o.z;
  if (u < -0.45 || u > o.comp) return false;
  if (u < o.rampa) {
    if (Math.abs(o.faixa - s.x) <= CENTRO) return false; // de frente na rampa: sobe
    const h = (o.altura * Math.max(0, u)) / o.rampa;
    return s.y < h - DEGRAU - (ALTURA_VAGAO / RAMPA) * (s.passoZ ?? 0);
  }
  return s.y < o.altura - 0.08;
}

// ---------- Moedas em trilhas ----------
const moeda = (faixa, z, h) => ({ tipo: 'moeda', faixa, z, h });
// subindo a rampa e por cima do veículo (até "ate" metros do começo dele)
export function moedasPorCima(o, passo = 1.6, ate = o.comp) {
  const lista = [];
  for (let u = 1; u < Math.min(ate, o.comp) - 0.4; u += passo) lista.push(moeda(o.faixa, o.z + u, superficie(o, o.faixa, o.z + u) + 0.5));
  return lista;
}
export const filaDeMoedas = (faixa, z, n, h = 0.5, passo = 1.6) => Array.from({ length: n }, (_, k) => moeda(faixa, z + k * passo, h));

// ---------- Trechos ----------
// Cada padrão devolve os veículos, obstáculos e moedas (z a partir do começo do trecho) e o
// comprimento. espelho troca as faixas 0 e 2 (os padrões continuam valendo espelhados).
const PADROES = {
  // um veículo com rampa numa faixa qualquer; moedas subindo a rampa e por cima
  rampa(r) {
    const f = Math.floor(r() * 3);
    const v = criarVagao(f, 0, 2 + Math.floor(r() * 3), true);
    return [v, ...moedasPorCima(v)];
  },
  // um com rampa na beirada e, ao lado, um sem rampa que começa depois: por cima, passa de um para
  // o outro; pelo chão, a outra beirada fica livre
  vizinhos(r) {
    const a = criarVagao(0, 0, 3, true);
    const b = criarVagao(1, 11 + Math.floor(r() * 4), 2 + Math.floor(r() * 2));
    const troca = b.z + 2;
    return [a, b, ...moedasPorCima(a, 1.6, troca - a.z), ...filaDeMoedas(1, troca + 1.5, Math.floor((b.comp - 3.5) / 1.6), ALTURA_VAGAO + 0.5)];
  },
  // corredor: veículos nas duas beiradas e a faixa do meio livre, com uma cerca ou bandeirinhas no meio
  corredor(r) {
    const n = 2 + Math.floor(r() * 2);
    const rampaNum = r() < 0.5 ? (r() < 0.5 ? 0 : 2) : -1; // às vezes um deles tem rampa
    const a = criarVagao(0, 0, n, rampaNum === 0);
    const b = criarVagao(2, 0, n, rampaNum === 2);
    const comp = Math.max(a.comp, b.comp);
    const meio = { tipo: r() < 0.55 ? 'cerca' : 'faixa', faixa: 1, z: Math.round(comp * 0.55), comp: 0.4 };
    const moedas = meio.tipo === 'cerca'
      ? [...filaDeMoedas(1, 2, Math.max(2, Math.floor((meio.z - 5) / 1.6))), ...arcoSimples(1, meio.z)]
      : filaDeMoedas(1, 2, Math.floor((comp - 3) / 1.6), 0.45);
    const extra = rampaNum >= 0 ? moedasPorCima(rampaNum === 0 ? a : b) : [];
    return [a, b, meio, ...moedas, ...extra];
  },
  // escada: sobe pela rampa da beirada, passa para o do meio e depois para o da outra beirada
  // (que também tem rampa, para quem vem pelo chão)
  escada(r) {
    const a = criarVagao(0, 0, 3, true); // 0 a 23
    const b = criarVagao(1, 12, 2); // 12 a 24
    const c = criarVagao(2, 21, 2 + Math.floor(r() * 2), true); // 21 em diante
    return [a, b, c, ...moedasPorCima(a, 1.6, 14), ...filaDeMoedas(1, 14.5, 5, ALTURA_VAGAO + 0.5), ...moedasPorCima(c, 1.6).filter((m) => m.z > 25)];
  },
  // dois com rampa lado a lado: corre por cima trocando de um para o outro
  dupla(r) {
    const f = r() < 0.5 ? 0 : 1;
    const a = criarVagao(f, 0, 3, true);
    const b = criarVagao(f + 1, 4 + Math.floor(r() * 6), 3, true);
    const outra = f === 0 ? 2 : 0;
    return [a, b, ...moedasPorCima(a, 1.6, 14), ...filaDeMoedas(f + 1, 15, 8, ALTURA_VAGAO + 0.5), ...filaDeMoedas(outra, 3, 6)];
  },
};

// arco de moedas por cima de uma cerca, para pegar no pulo (o mesmo desenho do arco da corrida)
export function arcoSimples(faixa, z, alto = 1.75, meio = 4.2, n = 7) {
  return Array.from({ length: n }, (_, k) => {
    const u = -0.8 + (1.6 * k) / (n - 1);
    return moeda(faixa, z + u * meio, 0.6 + alto * (1 - u * u));
  });
}

export const TIPOS_TRECHO = Object.keys(PADROES);

// Monta um trecho a partir de z0. contramao: em vez de um padrão parado, um veículo vindo de frente
// (com um parado e com rampa na outra beirada, às vezes). Devolve { objetos, comp }.
export function gerarTrecho(z0, aleatorio = Math.random, opcoes = {}) {
  const r = aleatorio;
  const espelho = r() < 0.5;
  let objetos;
  if (opcoes.contramao) {
    const f = opcoes.faixa ?? Math.floor(r() * 3);
    objetos = [criarVagao(f, 0, 1 + Math.floor(r() * 2), false, opcoes.vz ?? 8)];
    if (f !== 1 && r() < 0.5) {
      const p = criarVagao(2 - f, 6, 2 + Math.floor(r() * 2), true);
      objetos.push(p, ...moedasPorCima(p));
    }
    objetos.push(...filaDeMoedas(1 === f ? (r() < 0.5 ? 0 : 2) : 1, 6, 8));
  } else {
    const nome = opcoes.padrao ?? TIPOS_TRECHO[Math.floor(r() * TIPOS_TRECHO.length)];
    objetos = PADROES[nome](r);
  }
  for (const o of objetos) {
    o.z += z0;
    if (o.tipo === 'vagao') o.nasceu = o.z;
    if (espelho) o.faixa = 2 - o.faixa;
  }
  const parados = objetos.filter((o) => !o.vz);
  const comp = Math.max(...parados.map((o) => o.z + (o.comp ?? 0.4))) - z0;
  return { objetos, comp };
}

// Confere um trecho (para os testes e para garantir os padrões): toda frente sem rampa tem, ao lado,
// uma faixa sem veículo nenhum perto dela, para quem vem pelo chão desviar; e em nenhum ponto as três
// faixas ficam fechadas sem uma rampa por onde subir.
export function trechoJusto(objetos) {
  const vagoes = objetos.filter((o) => o.tipo === 'vagao' && !o.vz);
  const ocupa = (f, a, b) => vagoes.some((v) => v.faixa === f && v.z < b && v.z + v.comp > a);
  for (const v of vagoes) {
    if (v.rampa) continue;
    const vizinhas = [v.faixa - 1, v.faixa + 1].filter((f) => f >= 0 && f <= 2);
    if (!vizinhas.some((f) => !ocupa(f, v.z - 5, v.z + 1.5))) return false;
  }
  for (let z = Math.min(...vagoes.map((v) => v.z)); z < Math.max(...vagoes.map((v) => v.z + v.comp)); z += 0.5) {
    const cobertas = [0, 1, 2].filter((f) => ocupa(f, z, z + 0.01));
    if (cobertas.length === 3 && !vagoes.some((v) => v.rampa && v.z <= z && v.z + v.rampa > z - 25)) return false;
  }
  // obstáculos no chão só onde não há veículo
  for (const o of objetos) if ((o.tipo === 'cerca' || o.tipo === 'faixa' || o.tipo === 'carrinho') && ocupa(o.faixa, o.z - 2, o.z + 2)) return false;
  return true;
}
