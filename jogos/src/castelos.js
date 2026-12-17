// Guerra dos Castelos: a lógica sem tela (castelos como lista de blocos, vento, munições,
// mira do robô, regra da coroa, desafios e moedas). A física de verdade fica no 3D;
// aqui a trajetória é a mesma conta que o motor faz (Euler semi-implícito, passo fixo).

export const G = 9.8; // gravidade, m/s²
export const DT = 1 / 60; // passo fixo da física
export const CENTRO = 18; // distância do centro de cada castelo ao meio do vale
export const CANHAO_U = 5.4; // o canhão fica à frente do castelo
export const CANHAO_ALTURA = 1.05; // altura do eixo do cano
export const CANO = 1.15; // comprimento do cano (a bola sai da boca)
export const VMIN = 5;
export const VMAX = 26.5; // dá para jogar a bola de baixo do vale até a coroa do castelo mais alto lá em cima
export const ANG_MIN = 5;
export const ANG_MAX = 85;
export const DENSIDADE = 1.8;
export const LIMITE_BLOCOS = 140; // corpos com física por castelo, para rodar liso no celular
export const LIMITE_PARTIDA = 280; // ...e somando os dois castelos de uma partida
export const LIMITE_TURNOS = 40; // 20 tiros para cada lado; depois disso é empate
export const PARTE_DA_ALTURA = 0.72; // a coroa "caiu" quando fica abaixo disto da altura inicial (contada da base)
export const SAIDA_LATERAL = 7.2; // ...ou quando sai de cima do castelo para o lado

// Ajustes da física dos blocos (o 3D e os testes usam os mesmos): firme para não desabar sozinho,
// mas derrubável; cada bloco dorme parado e só acorda perto de uma batida.
export const FISICA = { atrito: 0.6, quique: 0.04, rigidez: 5e6, relaxa: 3, iteracoes: 10, sonoVel: 0.22, sonoTempo: 0.45, amortece: 0.04, amorteceGiro: 0.1, massaCoroa: 0.8 };

export const LADOS = { voce: -1, robo: 1 };
export const centroDe = (lado) => LADOS[lado] * CENTRO;
// u cresce para a frente do castelo (na direção do inimigo)
export const xDe = (lado, u) => centroDe(lado) - LADOS[lado] * u;
export const direcaoDe = (lado) => -LADOS[lado]; // para onde o canhão atira no eixo x

export const NIVEIS = ['facil', 'medio', 'dificil'];
export const MOEDAS_VITORIA = { facil: 20, medio: 35, dificil: 50 };
export const moedasPorVitoria = (nivel) => MOEDAS_VITORIA[nivel] ?? MOEDAS_VITORIA.medio;

export const CENARIOS = [
  { id: 'dia', nome: 'Dia', emoji: '☀️' },
  { id: 'tarde', nome: 'Pôr do sol', emoji: '🌅' },
  { id: 'noite', nome: 'Noite com neve', emoji: '❄️' },
];
export function escolherCenario(pref, rng = Math.random) {
  if (CENARIOS.some((c) => c.id === pref)) return pref;
  return CENARIOS[Math.floor(rng() * CENARIOS.length) % CENARIOS.length].id;
}

// ---------- Terrenos ----------
// O chão é um perfil (x → altura) igual em toda a faixa onde a batalha acontece (o eixo z).
// O vale fica sempre no meio (x = 0); cada castelo fica num platô, na altura "base" do seu lado.
export const TERRENOS = [
  { id: 'planicie', nome: 'Planície', descricao: 'Os dois castelos no chão, com um rio no meio.' },
  { id: 'montanhas', nome: 'Montanhas', descricao: 'Os dois no alto de penhascos, com o vale, o rio e a cachoeira lá embaixo.' },
  { id: 'montanha-vale', nome: 'Montanha × Vale', descricao: 'Um castelo lá no alto e o outro no vale. Quem fica embaixo ganha +1 bola de fogo e +1 gigante.' },
  { id: 'colinas', nome: 'Colinas', descricao: 'Castelos em colinas com um vale fundo no meio: tiro baixo bate no morro.' },
  { id: 'desfiladeiro', nome: 'Desfiladeiro', descricao: 'Um abismo bem fundo entre os castelos, com uma ponte de cordas.' },
  { id: 'pico', nome: 'Montanha no Meio', descricao: 'Uma montanha alta entre os castelos: o tiro tem que passar por cima dela.' },
];
export const BORDA = CENTRO - 7.2; // onde acaba o platô da frente de cada castelo (o canhão cabe antes disso)
export const FIM_TERRENO = 45; // até onde o perfil vai para cada lado
export const ALTURA_MONTANHA = 7; // platô dos castelos nas Montanhas
export const ALTURA_ALTO = 8; // o castelo de cima no Montanha × Vale
export const ALTURA_PICO = 9.2; // o cume da Montanha no Meio
export const FUNDO_ABISMO = -14; // o fundo do Desfiladeiro
export const BONUS_VALE = { fogo: 1, gigante: 1 }; // quem fica embaixo no Montanha × Vale

// Atrás do platô a montanha desce um pouco (os blocos que caem para trás rolam morro abaixo).
const ATRAS = (B) => [[CENTRO + 8.8, B], [CENTRO + 11.5, B - 1.6], [CENTRO + 15, B - 2.8], [FIM_TERRENO, B - 3.2]];
// Perfil de um lado, do meio do vale (s = 0) para fora: pares [s, y].
function perfilDoLado(forma, B) {
  switch (forma) {
    case 'penhasco': // rochedo com degraus, do rio até o platô
      return [[0, 0], [1.4, 0], [1.9, B * 0.16], [2.4, B * 0.24], [2.9, B * 0.47], [3.5, B * 0.55], [4.1, B * 0.76], [4.8, B * 0.86], [5.3, B * 0.97], [BORDA, B], ...ATRAS(B)];
    case 'paredao': // do lado de lá do rio nas Montanhas: o vale chega mais perto e a parede é quase reta
      return [[0, 0], [3.4, 0], [3.75, B * 0.3], [4.15, B * 0.42], [4.55, B * 0.7], [4.95, B * 0.8], [5.4, B * 0.96], [BORDA, B], ...ATRAS(B)];
    case 'colina': { // morro arredondado, com um vale fundo no meio e a encosta de trás mais suave
      const F = -1.6; const pts = [[0, F], [0.7, F]];
      for (let k = 1; k <= 6; k++) { const f = k / 6; pts.push([0.7 + (BORDA - 5 - 0.7) * f, F + (B - F) * (1 - Math.cos(Math.PI * f)) / 2]); }
      pts.push([CENTRO + 8.6, B], [CENTRO + 11, B - 0.4], [CENTRO + 14, B - 1.6], [CENTRO + 17, B - 2.8], [CENTRO + 20, 0], [FIM_TERRENO, 0]);
      return pts;
    }
    case 'abismo': // paredes quase retas até lá embaixo
      return [[0, FUNDO_ABISMO], [4.5, FUNDO_ABISMO], [4.75, -10.5], [4.95, -9.6], [5.15, -6], [5.4, -5.2], [5.55, -2], [5.7, -0.9], [BORDA, 0], [FIM_TERRENO, 0]];
    case 'pico': // a montanha no meio: cume arredondado e encosta descendo até a frente do castelo
      return [[0, ALTURA_PICO], [0.7, ALTURA_PICO - 0.25], [1.5, ALTURA_PICO * 0.88], [2.5, ALTURA_PICO * 0.69], [3.5, ALTURA_PICO * 0.45], [4.4, ALTURA_PICO * 0.24], [5.1, ALTURA_PICO * 0.08], [BORDA, 0], [FIM_TERRENO, 0]];
    default:
      return [[0, 0], [FIM_TERRENO, 0]];
  }
}

const FORMAS = {
  planicie: { voce: ['plano', 0], robo: ['plano', 0], rio: 4.2 },
  montanhas: { voce: ['penhasco', ALTURA_MONTANHA], robo: ['paredao', ALTURA_MONTANHA], rio: 2.2, rioX: 1.2 },
  colinas: { voce: ['colina', 3.4], robo: ['colina', 3.4], rio: 1.3 },
  desfiladeiro: { voce: ['abismo', 0], robo: ['abismo', 0], rio: 3.6 },
  pico: { voce: ['pico', 0], robo: ['pico', 0], rio: 0 }, // sem rio
};

// Monta o terreno de uma partida. No Montanha × Vale, "alto" diz qual lado fica lá em cima.
export function gerarTerreno(id = 'planicie', { alto = 'robo' } = {}) {
  let f = FORMAS[id];
  if (id === 'montanha-vale') {
    const baixo = alto === 'voce' ? 'robo' : 'voce';
    f = { [alto]: ['penhasco', ALTURA_ALTO], [baixo]: ['plano', 0], rio: 2.2 };
  }
  if (!f) { id = 'planicie'; f = FORMAS.planicie; }
  const ladoV = perfilDoLado(...f.voce); const ladoR = perfilDoLado(...f.robo);
  const perfil = [...ladoV.slice().reverse().map(([s, y]) => [-s, y]), ...ladoR.slice(1).map(([s, y]) => [s, y])];
  const base = { voce: f.voce[1], robo: f.robo[1] };
  const fundo = Math.min(...perfil.map((q) => q[1]));
  const rioX = f.rioX ?? 0;
  return { id, base, perfil, fundo, alto: id === 'montanha-vale' ? alto : null, rio: { x: rioX, y: alturaNoPerfil(perfil, rioX), largura: f.rio } };
}
export const PLANO = gerarTerreno('planicie');

function alturaNoPerfil(perfil, x) {
  if (x <= perfil[0][0]) return perfil[0][1];
  for (let k = 1; k < perfil.length; k++) {
    const [x1, y1] = perfil[k];
    if (x <= x1) {
      const [x0, y0] = perfil[k - 1];
      return x1 === x0 ? y1 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return perfil[perfil.length - 1][1];
}
// Altura do chão neste x (na faixa da batalha).
export const alturaDoChao = (t, x) => alturaNoPerfil((t ?? PLANO).perfil, x);
// Inclinação do chão (para saber se a bola bateu numa encosta).
export function inclinacao(t, x) {
  const e = 0.05;
  return (alturaDoChao(t, x + e) - alturaDoChao(t, x - e)) / (2 * e);
}
export const baseDe = (t, lado) => (t ?? PLANO).base[lado] ?? 0;

export function escolherTerreno(pref, rng = Math.random) {
  if (TERRENOS.some((x) => x.id === pref)) return pref;
  return TERRENOS[Math.floor(rng() * TERRENOS.length) % TERRENOS.length].id;
}
// O terreno de uma partida já começada.
export const terrenoDaPartida = (p) => gerarTerreno(p?.terreno ?? 'planicie', { alto: p?.alto ?? 'robo' });

// ---------- Munições ----------
export const MUNICOES = {
  normal: { id: 'normal', nome: 'Bola de ferro', curto: 'Ferro', raio: 0.32, massa: 4, descricao: 'Sem fim. Empurra os blocos.' },
  fogo: { id: 'fogo', nome: 'Bola de fogo', curto: 'Fogo', raio: 0.34, massa: 5, preco: 15, gratis: 1, descricao: 'Estoura ao bater: quebra os blocos de perto e empurra os outros.' },
  tripla: { id: 'tripla', nome: 'Tripla', curto: 'Tripla', raio: 0.28, massa: 3, preco: 20, gratis: 1, descricao: 'Lá no alto, vira três bolas.' },
  gigante: { id: 'gigante', nome: 'Bola gigante', curto: 'Gigante', raio: 0.62, massa: 14, preco: 25, gratis: 1, descricao: 'Enorme e pesada: derruba paredes inteiras.' },
  tinta: { id: 'tinta', nome: 'Bomba de tinta', curto: 'Tinta', raio: 0.34, massa: 2.5, preco: 10, gratis: 1, descricao: 'Pinta o castelo de todas as cores!' },
};
export const ESPECIAIS = ['fogo', 'tripla', 'gigante', 'tinta'];

const inteiro = (n) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);

// O que fica guardado em prefs.castelos: estoque comprado, cenário e terreno preferidos e estrelas dos desafios.
export function normalizarDados(d) {
  const x = d && typeof d === 'object' ? d : {};
  const estoque = {};
  for (const t of ESPECIAIS) estoque[t] = Math.min(99, inteiro(x.estoque?.[t]));
  const desafios = {};
  for (const [k, v] of Object.entries(x.desafios ?? {})) {
    const n = Number(k);
    if (Number.isInteger(n) && n >= 1 && n <= 99) desafios[n] = Math.max(0, Math.min(3, inteiro(v)));
  }
  const cenario = ['sortear', ...CENARIOS.map((c) => c.id)].includes(x.cenario) ? x.cenario : 'sortear';
  const terreno = ['sortear', ...TERRENOS.map((c) => c.id)].includes(x.terreno) ? x.terreno : 'sortear';
  return { estoque, cenario, terreno, desafios };
}

// Junta os dados de uma cópia de segurança com os do aparelho, sem perder nada.
export function mesclarDados(a, b) {
  const x = normalizarDados(a); const y = normalizarDados(b);
  const estoque = {};
  for (const t of ESPECIAIS) estoque[t] = Math.max(x.estoque[t], y.estoque[t]);
  const desafios = { ...y.desafios };
  for (const [k, v] of Object.entries(x.desafios)) desafios[k] = Math.max(v, desafios[k] ?? 0);
  return { estoque, cenario: x.cenario, terreno: x.terreno !== 'sortear' ? x.terreno : y.terreno, desafios };
}

export function comprarMunicao(carteira, dados, tipo, qtd = 1) {
  const m = MUNICOES[tipo];
  if (!m?.preco) return { erro: 'Essa munição não está à venda.' };
  const custo = m.preco * qtd;
  const moedas = carteira?.moedas ?? 0;
  if (moedas < custo) return { erro: `Faltam ${custo - moedas} moedas.` };
  const d = normalizarDados(dados);
  if (d.estoque[tipo] + qtd > 99) return { erro: 'O arsenal já está cheio.' };
  d.estoque[tipo] += qtd;
  return { carteira: { ...carteira, moedas: moedas - custo }, dados: d };
}

// ---------- Castelos ----------
// Cada castelo é uma fortaleza com planta em profundidade (eixo z): portaria com duas torres, portão
// e passarela na frente, torre de menagem com a coroa lá no alto, muralhas, torres de canto e pontes.
// As pedras são grandes (fileiras de CURSO) para o número de corpos com física ficar baixo; janelas,
// ameias, estandartes, trepadeiras, lampiões, escadas e flâmulas são "enfeites" presos ao bloco que
// os carrega (não têm física: caem junto com ele).
export const CURSO = 0.9; // altura de uma fileira de pedras
export const ALMOFADA = 0.8; // a almofada onde a coroa fica: um tiro em cheio derruba quase sempre, um de raspão quase nunca
export const VARIANTES = {
  pequeno: { nome: 'Fortinho' },
  classico: { nome: 'Castelo' },
  muralha: { nome: 'Castelo com muralha' },
  alto: { nome: 'Castelo alto' },
  fortaleza: { nome: 'Fortaleza' },
  palacio: { nome: 'Palácio' },
  torres: { nome: 'Três torres' },
};
const FOLGA = 0.006; // um fio de espaço entre blocos vizinhos, para a física não começar com eles se empurrando
// Emblemas dos estandartes (a ordem é a do atlas desenhado no 3D): os 4 primeiros são do seu castelo.
export const EMBLEMAS = ['estrela', 'coracao', 'lua', 'trevo', 'raio', 'sol', 'flor', 'gota'];
const meusEmblemas = (lado) => (lado === 'voce' ? [0, 1, 2, 3] : [4, 5, 6, 7]);

// Um número "aleatório" fixo para cada posição (o castelo sai sempre igual).
const sorte = (n) => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };

function construtor(lado) {
  const S = -LADOS[lado]; // sinal de u no eixo x
  const blocos = [];
  let coroa = null;
  const ROT = { 'u+': (S * Math.PI) / 2, 'u-': (-S * Math.PI) / 2, 'z+': 0, 'z-': Math.PI };
  const emb = meusEmblemas(lado);
  let nEnfeite = 0;
  const caixa = (tipo, u, y, z, w, h, d, extra = {}) => {
    const b = { id: blocos.length, lado, tipo, forma: 'caixa', u, x: xDe(lado, u), y, z, w: Math.max(0.05, w - FOLGA), h, d: Math.max(0.05, d - FOLGA), enfeites: [], ...extra };
    blocos.push(b);
    return b;
  };
  // enfeite preso a um bloco; (du, dy, dz) no espaço do castelo, a partir do centro do bloco
  const enfeite = (b, tipo, du, dy, dz, extra = {}) => { b.enfeites.push({ tipo, dx: S * du, dy, dz, rot: 0, ...extra }); nEnfeite++; };
  // numa face do bloco: "ao" anda ao longo da face (z nas faces u±, u nas faces z±)
  const naFace = (b, face, tipo, { ao = 0, dy = 0, fora = 0.03, ...extra } = {}) => {
    const s = face[1] === '+' ? 1 : -1;
    if (face[0] === 'u') enfeite(b, tipo, s * (b.w / 2 + fora), dy, ao, { rot: ROT[face], ...extra });
    else enfeite(b, tipo, ao, dy, s * (b.d / 2 + fora), { rot: ROT[face], ...extra });
  };
  // numa face de uma fileira inteira (o bloco certo é o que está naquela face, naquele ponto)
  const naFileira = (fileira, face, tipo, ao, opcoes = {}) => {
    const s = face[1] === '+' ? 1 : -1;
    const borda = (b) => (face[0] === 'u' ? b.u + (s * b.w) / 2 : b.z + (s * b.d) / 2);
    const lim = s > 0 ? Math.max(...fileira.map(borda)) : Math.min(...fileira.map(borda));
    const b = fileira.find((q) => Math.abs(borda(q) - lim) < 0.02 && (face[0] === 'u' ? Math.abs(ao - q.z) <= q.d / 2 + 1e-6 : Math.abs(ao - q.u) <= q.w / 2 + 1e-6));
    if (b) naFace(b, face, tipo, { ...opcoes, ao: face[0] === 'u' ? ao - b.z : ao - b.u });
  };
  // ameias em volta do topo de um bloco (só enfeite)
  const ameias = (b, faces = ['u+', 'u-', 'z+', 'z-']) => {
    const M = 0.3; const E = 0.24; const H = 0.36;
    for (const face of faces) {
      const s = face[1] === '+' ? 1 : -1;
      const ladoU = face[0] === 'u';
      const comp = ladoU ? b.d : b.w;
      const n = Math.max(2, Math.round(comp / 0.62));
      for (let k = 0; k < n; k++) {
        // nas faces z± os cantos já têm ameia das faces u±
        if (!ladoU && (faces.includes('u+') || faces.includes('u-')) && (k === 0 || k === n - 1)) continue;
        const t = -comp / 2 + M / 2 + (k * (comp - M)) / (n - 1);
        if (ladoU) enfeite(b, 'merlao', s * (b.w / 2 - E / 2), b.h / 2 + H / 2, t, { w: E, h: H, d: M });
        else enfeite(b, 'merlao', t, b.h / 2 + H / 2, s * (b.d / 2 - E / 2), { w: M, h: H, d: E });
      }
    }
  };
  // uma fileira de uma torre, inteira ou em duas metades que se cruzam de uma fileira para a outra
  const fileira = (tipo, u, z, L, y, partes, f) => {
    const yc = y + CURSO / 2;
    if (partes === 1) return [caixa(tipo, u, yc, z, L, CURSO, L)];
    if (f % 2 === 0) return [caixa(tipo, u - L / 4, yc, z, L / 2, CURSO, L), caixa(tipo, u + L / 4, yc, z, L / 2, CURSO, L)];
    return [caixa(tipo, u, yc, z - L / 4, L, CURSO, L / 2), caixa(tipo, u, yc, z + L / 4, L, CURSO, L / 2)];
  };
  const telhado = (b, L, cor) => {
    const w = L * 1.32; const h = L * 1.8;
    const t = { id: blocos.length, lado, tipo: 'telhado', forma: 'cone', u: b.u, x: b.x, y: b.y + b.h / 2 + h / 2, z: b.z, w, h, d: w, cor, enfeites: [] };
    blocos.push(t);
    enfeite(t, 'mastro', 0, h / 2 - 0.12, 0, { h: 0.8 });
    enfeite(t, 'flamula', 0, h / 2 + 0.5, 0, { w: 0.8, h: 0.42, rot: S > 0 ? 0 : Math.PI, celula: emb[(t.id + 1) % 4] });
    return t;
  };
  // Torre: trecho de baixo (L, n fileiras) e, se houver, um trecho de cima mais fino (L2, n2) que deixa
  // um patamar em volta (é onde as pontes se apoiam). O topo é um telhado pontudo ou ameias.
  const torre = ({ u, z = 0, L, n, L2 = 0, n2 = 0, y0 = 0, partes = 1, topo = 'telhado', cor = 0, janelas = true, trepadeira = true }) => {
    let y = y0; const fileiras = [];
    for (let f = 0; f < n; f++) { fileiras.push(fileira(f === 0 && y0 === 0 ? 'pedra' : 'tijolo', u, z, L, y, partes, f)); y += CURSO; }
    const patamar = y;
    for (let f = 0; f < n2; f++) { fileiras.push(fileira('claro', u, z, L2, y, 1, f)); y += CURSO; }
    const Lt = n2 ? L2 : L;
    if (janelas) {
      fileiras.forEach((fl, f) => {
        if (f < 1 || (f % 2 === 0 && f !== fileiras.length - 1) || fl[0].w < 1) return;
        const larg = Math.max(...fl.map((b) => (b.d > b.w ? b.d : b.w)));
        for (const face of ['u+', 'u-', 'z+']) {
          if (larg > 2.2) for (const ao of [-larg / 4, larg / 4]) naFileira(fl, face, 'janela', ao + (face[0] === 'u' ? z : u), { w: 0.42, h: 0.62 });
          else naFileira(fl, face, 'janela', face[0] === 'u' ? z : u, { w: 0.42, h: 0.62 });
        }
      });
    }
    if (trepadeira) {
      for (const face of ['z+', 'u-']) {
        if (sorte(u * 7 + z * 3 + (face === 'z+' ? 1 : 2)) < 0.45) naFileira(fileiras[0], face, 'trepadeira', (face[0] === 'u' ? z : u) + (L / 4) * (sorte(u + z) < 0.5 ? -1 : 1), { w: 0.6, h: 1.5, dy: 0.28 });
      }
    }
    const ultimo = fileiras[fileiras.length - 1][0];
    if (topo === 'telhado') telhado(ultimo, Lt, cor);
    else if (topo === 'ameias') ameias(ultimo);
    return { topo: y, patamar, fileiras, u, z, L, Lt };
  };
  // Muralha reta (eixo 'u' ou 'z'), com as pedras desencontradas de uma fileira para a outra.
  const muro = ({ eixo, a0, a1, fixo, esp = 0.75, n = 3, peca = 1.6, y0 = 0, portao = false, enfeitar = true }) => {
    const A = a1 - a0; const np = Math.max(1, Math.round(A / peca)); const p = A / np;
    const fileiras = [];
    for (let f = 0; f < n; f++) {
      let pecas = f % 2 === 0 ? Array(np).fill(p) : [p / 2, ...Array(np - 1).fill(p), p / 2];
      if (portao && f === 0) pecas = [(A - 1.2) / 2, 1.2, (A - 1.2) / 2];
      const yc = y0 + f * CURSO + CURSO / 2;
      let a = a0; const fl = [];
      for (const comp of pecas) {
        const c = a + comp / 2;
        fl.push(eixo === 'u' ? caixa(f === 0 && y0 === 0 ? 'pedra' : 'tijolo', c, yc, fixo, comp, CURSO, esp) : caixa(f === 0 && y0 === 0 ? 'pedra' : 'tijolo', fixo, yc, c, esp, CURSO, comp));
        a += comp;
      }
      fileiras.push(fl);
    }
    const topo = fileiras[n - 1];
    for (const b of topo) ameias(b, eixo === 'u' ? ['z+', 'z-'] : ['u+', 'u-']);
    const meio = (a0 + a1) / 2;
    if (portao) {
      const b = fileiras[0][1];
      for (const face of eixo === 'z' ? ['u+', 'u-'] : ['z+']) naFace(b, face, 'portao', { w: 1.08, h: 1.5, dy: -CURSO / 2 + 0.75 });
      if (n > 1) for (const ao of [-1.0, 1.0]) naFileira(fileiras[1], eixo === 'z' ? 'u+' : 'z+', 'lampiao', meio + ao, { dy: 0.1, fora: 0.1 });
    }
    if (enfeitar) {
      fileiras.forEach((fl, f) => fl.forEach((b, k) => {
        const r = sorte(b.u * 13.1 + b.z * 7.7 + f * 3 + k);
        const face = eixo === 'u' ? 'z+' : 'u-';
        if (f <= 1 && r < 0.3 && !(portao && f === 0 && k === 1)) naFace(b, face, 'trepadeira', { w: 0.6, h: 1.4, dy: f === 0 ? 0.25 : -0.2 });
        else if (f === n - 1 && r > 0.82 && (eixo === 'u' ? b.w : b.d) > 1) naFace(b, face, 'estandarte', { w: 0.46, h: 0.95, dy: CURSO / 2 - 0.06, celula: emb[Math.floor(r * 40) % 4] });
      }));
    }
    return { fileiras, topo: y0 + n * CURSO };
  };
  // Ponte (passarela) de pedra apoiada nos patamares de duas torres.
  const ponte = ({ eixo, a0, a1, fixo, y, larg = 1.2 }) => {
    const A = a1 - a0; const c = (a0 + a1) / 2;
    const b = eixo === 'z' ? caixa('ponte', fixo, y + 0.15, c, larg, 0.3, A) : caixa('ponte', c, y + 0.15, fixo, A, 0.3, larg);
    ameias(b, eixo === 'z' ? ['u+', 'u-'] : ['z+', 'z-']);
    const face = eixo === 'z' ? 'u+' : 'z+';
    for (const ao of A > 2.6 ? [-A / 4, A / 4] : [0]) naFace(b, face, 'estandarte', { ao, w: 0.5, h: 1.05, dy: 0.1, celula: emb[(b.id + (ao > 0 ? 1 : 0)) % 4] });
    naFace(b, eixo === 'z' ? 'u-' : 'z-', 'lampiao', { dy: -0.05, fora: 0.1 });
    return b;
  };
  // Torre de menagem: pedestal com escada, trecho largo (pedras em cruz), trecho de cima, laje com ameias e a coroa.
  const menagem = ({ u, L = 2.8, n = 4, n2 = 3, pedestal = true }) => {
    let y0 = 0;
    if (pedestal) {
      const Lp = L + 0.8;
      const fl = fileira('pedra', u, 0, Lp, 0, 2, 0);
      const frente = fl[1];
      for (let k = 0; k < 3; k++) {
        const h = 0.3 * (k + 1); const prof = 0.36;
        enfeite(frente, 'degrau', frente.w / 2 + prof * (2 - k) + prof / 2, -CURSO / 2 + h / 2, 0, { w: prof, h, d: 1.3 });
      }
      for (const ao of [-Lp / 2 + 0.3, Lp / 2 - 0.3]) naFace(frente, 'u+', 'lampiao', { ao, dy: 0.05, fora: 0.1 });
      naFace(fl[0], 'z+', 'trepadeira', { ao: 0.2, w: 0.7, h: 1.2, dy: 0.15 });
      y0 = CURSO;
    }
    const t = torre({ u, z: 0, L, n, L2: L - 0.8, n2, y0, partes: 2, topo: 'nada', trepadeira: !pedestal });
    // estandartes pendurados no alto do trecho largo
    const alto = t.fileiras[n - 1];
    for (const face of ['u+', 'u-', 'z+']) naFileira(alto, face, 'estandarte', (face[0] === 'u' ? 0 : u) + (alto.length > 1 ? 0.01 : 0) + (face === 'z+' ? -L / 4 : 0), { w: 0.6, h: 1.25, dy: CURSO / 2 - 0.05, celula: emb[face === 'u-' ? 1 : 0] });
    const laje = caixa('laje', u, t.topo + 0.15, 0, t.Lt + 0.4, 0.3, t.Lt + 0.4);
    ameias(laje);
    const almofada = caixa('almofada', u, t.topo + 0.3 + 0.15, 0, ALMOFADA, 0.3, ALMOFADA);
    coroa = { lado, u, x: xDe(lado, u), y: almofada.y + 0.15 + 0.25, z: 0, w: 0.7, h: 0.5, d: 0.7 };
    return t;
  };
  // Portaria: a torre alta da frente fica do lado de trás (z−); do lado da câmera (z+) fica uma guarita
  // baixa, para a câmera enxergar o canhão por cima. Entre as duas, a muralha com o portão.
  const portaria = ({ u, z, L = 1.8, n = 4, n2 = 2, muroN = 2 }) => {
    const alta = torre({ u, z: -z, L, n, L2: L - 0.5, n2, cor: 0 });
    torre({ u, z, L: 1.6, n: 2, topo: 'ameias', janelas: false });
    muro({ eixo: 'z', a0: -(z - L / 2), a1: z - 0.8, fixo: u, esp: 0.8, n: muroN, peca: 1.5, portao: true, enfeitar: false });
    return alta;
  };
  // Fundos: duas torres atrás, a muralha de trás e uma ponte entre elas.
  const fundos = ({ u, z, L = 1.8, n = 4, n2 = 3 }) => {
    const L2 = L - 0.5;
    const ts = [-1, 1].map((s, k) => torre({ u, z: s * z, L, n, L2, n2, cor: 2 + k }));
    muro({ eixo: 'z', a0: -(z - L / 2), a1: z - L / 2, fixo: u, esp: 0.8, n: Math.min(3, n - 1), peca: 1.5 });
    ponte({ eixo: 'z', a0: -(z - L2 / 2), a1: z - L2 / 2, fixo: u, y: ts[0].patamar });
    return ts;
  };
  // Muralhas dos lados: a de trás (z−) mais alta, a da frente (z+) baixa.
  const laterais = ({ de, ate, z, n = 3, nMais = 2 }) => {
    muro({ eixo: 'u', a0: ate, a1: de, fixo: -z, esp: 0.7, n, peca: 2.2 });
    muro({ eixo: 'u', a0: ate, a1: de + 0.1, fixo: z, esp: 0.7, n: nMais, peca: 2.2 });
  };
  return { blocos, torre, muro, ponte, menagem, portaria, fundos, laterais, caixa, ameias, naFace, naFileira, enfeite, telhado, emblema: (k) => emb[k % 4], coroa: () => coroa, enfeites: () => nEnfeite };
}

const PLANTAS = {
  pequeno(k) {
    k.portaria({ u: 2.7, z: 1.9, L: 1.6, n: 3, n2: 1, muroN: 2 });
    k.menagem({ u: -1.0, L: 2.4, n: 3, n2: 2, pedestal: false });
  },
  classico(k) {
    k.portaria({ u: 3.2, z: 2.35 });
    k.menagem({ u: -1.4 });
    k.fundos({ u: -5.0, z: 2.35 });
    k.laterais({ de: 2.3, ate: -4.1, z: 2.35 });
  },
  muralha(k) {
    k.portaria({ u: 3.2, z: 2.35, n2: 3 });
    k.muro({ eixo: 'z', a0: -1.3, a1: 1.3, fixo: 1.95, esp: 0.6, n: 2, peca: 1.3 });
    k.menagem({ u: -1.4 });
    k.fundos({ u: -5.0, z: 2.35 });
    k.laterais({ de: 2.3, ate: -4.1, z: 2.35, n: 4 });
  },
  alto(k) {
    k.portaria({ u: 3.2, z: 2.35 });
    k.menagem({ u: -1.4, n: 5, n2: 4 });
    const lateral = k.torre({ u: -1.4, z: -3.75, L: 1.8, n: 6, L2: 1.3, n2: 2, cor: 2 });
    k.ponte({ eixo: 'z', a0: -3.75 + 0.65, a1: -1.0, fixo: -1.4, y: lateral.patamar });
    k.laterais({ de: 2.3, ate: -5.6, z: 2.35 });
    k.torre({ u: -6.4, z: -2.35, L: 1.6, n: 4, L2: 1.1, n2: 1, cor: 3 });
    k.torre({ u: -6.4, z: 2.35, L: 1.6, n: 3, cor: 1 });
  },
  fortaleza(k) {
    k.portaria({ u: 3.2, z: 2.35, n2: 3 });
    k.muro({ eixo: 'z', a0: -1.3, a1: 1.3, fixo: 1.95, esp: 0.6, n: 2, peca: 1.3 });
    k.menagem({ u: -1.4, n: 4, n2: 4 });
    const lateral = k.torre({ u: -1.4, z: -3.75, L: 1.8, n: 5, L2: 1.3, n2: 3, cor: 2 });
    k.ponte({ eixo: 'z', a0: -3.75 + 0.65, a1: -1.0, fixo: -1.4, y: lateral.patamar });
    k.fundos({ u: -5.0, z: 2.35, n: 5, n2: 3 });
    k.laterais({ de: 2.3, ate: -4.1, z: 2.35, n: 4 });
  },
  palacio(k) {
    k.portaria({ u: 3.2, z: 2.35 });
    // o salão: quatro paredes, o telhado-varanda e a torrinha da coroa em cima
    const frente = k.muro({ eixo: 'z', a0: -2.0, a1: 2.0, fixo: -0.6, esp: 0.6, n: 4, peca: 1.4, portao: true, enfeitar: false });
    k.muro({ eixo: 'z', a0: -2.0, a1: 2.0, fixo: -3.4, esp: 0.6, n: 4, peca: 1.4, enfeitar: false });
    for (const s of [-1, 1]) k.muro({ eixo: 'u', a0: -3.1, a1: -0.9, fixo: s * 1.7, esp: 0.6, n: 4, peca: 2.2, enfeitar: false });
    for (const f of [1, 3]) for (const ao of [-1.3, 1.3]) k.naFileira(frente.fileiras[f], 'u+', 'janela', ao, { w: 0.42, h: 0.62 });
    for (const ao of [-0.75, 0.75]) k.naFileira(frente.fileiras[3], 'u-', 'janela', ao, { w: 0.42, h: 0.62 });
    const y = 4 * CURSO;
    const varanda = k.caixa('laje', -2.0, y + 0.15, 0, 3.6, 0.3, 4.2);
    k.ameias(varanda);
    k.naFace(varanda, 'u+', 'estandarte', { ao: -1.2, w: 0.55, h: 1.15, dy: 0.1, celula: k.emblema(0) });
    k.naFace(varanda, 'u+', 'estandarte', { ao: 1.2, w: 0.55, h: 1.15, dy: 0.1, celula: k.emblema(1) });
    k.naFace(varanda, 'z+', 'estandarte', { ao: 0, w: 0.55, h: 1.15, dy: 0.1, celula: k.emblema(2) });
    const t = k.torre({ u: -2.0, z: 0, L: 1.6, n: 3, y0: y + 0.3, topo: 'nada' });
    const laje = k.caixa('laje', -2.0, t.topo + 0.15, 0, 2.0, 0.3, 2.0);
    k.ameias(laje);
    k.menagemCoroa = laje;
    k.torre({ u: -2.0, z: -2.95, L: 1.6, n: 5, L2: 1.1, n2: 2, cor: 3 });
    k.torre({ u: -2.4, z: 2.95, L: 1.6, n: 3, cor: 2 });
  },
  torres(k) {
    k.portaria({ u: 3.2, z: 2.35 });
    k.menagem({ u: -1.8, L: 2.4, n: 5, n2: 3, pedestal: false });
    const t = k.torre({ u: -1.8, z: -3.1, L: 1.6, n: 5, L2: 1.1, n2: 2, cor: 3 });
    k.ponte({ eixo: 'z', a0: -(3.1 - 0.55), a1: -0.8, fixo: -1.8, y: t.patamar, larg: 1.0 });
    k.torre({ u: -1.8, z: 3.1, L: 1.6, n: 3, cor: 2 });
    k.fundos({ u: -5.4, z: 2.35, n: 3, n2: 2 });
  },
};

// Gera o castelo de um lado como uma lista de blocos (centro x,y,z e medidas w,h,d; u é a posição no eixo
// do castelo, crescendo para a frente). forma 'caixa' ou 'cone' (telhado); tipo diz a cor; enfeites são os
// detalhes sem física presos ao bloco. Com um terreno, o castelo fica em cima do platô do seu lado.
export function gerarCastelo(lado, variante = 'classico', terreno = null) {
  if (!VARIANTES[variante]) variante = 'classico';
  const base = baseDe(terreno, lado);
  const k = construtor(lado);
  PLANTAS[variante](k);
  let coroa = k.coroa();
  if (k.menagemCoroa) {
    const l = k.menagemCoroa;
    const almofada = k.caixa('almofada', l.u, l.y + 0.3, 0, ALMOFADA, 0.3, ALMOFADA);
    coroa = { lado, u: l.u, x: l.x, y: almofada.y + 0.15 + 0.25, z: 0, w: 0.7, h: 0.5, d: 0.7 };
  }
  const blocos = k.blocos;
  for (const b of blocos) { b.massa = massaDe(b); b.y += base; }
  return { lado, variante, blocos, coroa: { ...coroa, y: coroa.y + base, base }, base, enfeites: k.enfeites() };
}

export function massaDe(b) {
  const vol = b.forma === 'cone' ? (Math.PI * (b.w / 2) ** 2 * b.h) / 3 : b.w * b.h * b.d;
  return Math.max(0.15, vol * DENSIDADE);
}

// As medidas de um castelo (para a câmera e para os testes): de onde a onde ele vai em u e em z e a altura.
export function medidasDoCastelo(k) {
  const S = -LADOS[k.lado];
  let u0 = Infinity; let u1 = -Infinity; let z0 = Infinity; let z1 = -Infinity; let topo = 0;
  for (const b of k.blocos) {
    u0 = Math.min(u0, b.u - b.w / 2); u1 = Math.max(u1, b.u + b.w / 2);
    z0 = Math.min(z0, b.z - b.d / 2); z1 = Math.max(z1, b.z + b.d / 2);
    topo = Math.max(topo, b.y + b.h / 2 - k.base);
  }
  return { u0, u1, z0, z1, altura: Math.max(topo, k.coroa.y + k.coroa.h / 2 - k.base), S };
}

// ---------- A coroa ----------
// Caiu quando desceu para baixo de PARTE_DA_ALTURA da altura em que estava, ou saiu de cima do castelo.
// A altura conta a partir da base do castelo (o platô), não do chão do vale.
export function coroaCaiu(pos, inicial, lado) {
  if (!pos) return false;
  const base = inicial.base ?? 0;
  if (pos.y - base < (inicial.y - base) * PARTE_DA_ALTURA) return true;
  if (Math.abs(pos.x - centroDe(lado)) > SAIDA_LATERAL) return true;
  return Math.abs(pos.z) > SAIDA_LATERAL;
}

// Depois de um tiro: as duas coroas no chão dão a vitória a quem atirou.
export function resultadoDoTiro({ caiuVoce, caiuRobo, quem }) {
  if (caiuVoce && caiuRobo) return quem === 'voce' ? 'vitoria' : 'derrota';
  if (caiuRobo) return 'vitoria';
  if (caiuVoce) return 'derrota';
  return null;
}

// ---------- Vento ----------
export const VENTO_MAX = { facil: 2, medio: 3, dificil: 4 };
export const VENTO_PASSO = 0.6; // m/s² de empurrão por tracinho de força
export function sortearVento(nivel, rng = Math.random, max = VENTO_MAX[nivel] ?? 3) {
  const forca = Math.min(max, Math.floor(rng() * (max + 1)));
  const sentido = rng() < 0.5 ? -1 : 1;
  if (!forca) return { forca: 0, sentido: 0, ax: 0 };
  return { forca, sentido, ax: forca * sentido * VENTO_PASSO };
}

// ---------- Tiro ----------
export function origemDoTiro(lado, anguloGraus, terreno = null) {
  const a = (anguloGraus * Math.PI) / 180;
  return { x: xDe(lado, CANHAO_U) + direcaoDe(lado) * Math.cos(a) * CANO, y: baseDe(terreno, lado) + CANHAO_ALTURA + Math.sin(a) * CANO };
}
export function velocidadeDe(lado, anguloGraus, v) {
  const a = (anguloGraus * Math.PI) / 180;
  return { vx: direcaoDe(lado) * Math.cos(a) * v, vy: Math.sin(a) * v };
}

// Estilingue: o puxão na tela (dx, dy em pixels, y para baixo) vira ângulo e força.
// Puxa para trás e para baixo, a bola sai para a frente e para cima.
export function lancamentoDoPuxao(dx, dy, raio = 160) {
  const len = Math.hypot(dx, dy);
  if (len < 12) return null;
  let ang = (Math.atan2(dy, -dx) * 180) / Math.PI;
  if (ang < -90) ang += 360; // puxão para cima e para a direita: fica no limite de cima
  ang = Math.max(ANG_MIN, Math.min(ANG_MAX, ang));
  const forca = Math.min(1, len / raio);
  return { angulo: ang, forca, v: VMIN + (VMAX - VMIN) * forca };
}

// Pontos do voo (mesma conta da física: velocidade antes da posição, passo fixo).
// "chao" é uma altura fixa ou um terreno (aí o voo para onde bate no morro).
export function trajetoria(origem, vel, ax = 0, { tMax = 6, chao = 0, cada = 1 } = {}) {
  let { x, y } = origem; let { vx, vy } = vel;
  const pts = [{ x, y, t: 0 }];
  const n = Math.round(tMax / DT);
  const piso = typeof chao === 'number' ? () => chao : (xx) => alturaDoChao(chao, xx);
  for (let k = 1; k <= n; k++) {
    vx += ax * DT; vy -= G * DT;
    x += vx * DT; y += vy * DT;
    if (k % cada === 0) pts.push({ x, y, t: k * DT });
    if (y < piso(x)) { if (k % cada) pts.push({ x, y, t: k * DT }); break; }
  }
  return pts;
}

// Altura da bola quando ela passa pelo x do alvo (null se não chegar lá).
export function alturaEm(origem, vel, ax, xAlvo) {
  let { x, y } = origem; let { vx, vy } = vel;
  const sentido = Math.sign(xAlvo - x) || 1;
  for (let k = 0; k < 900; k++) {
    const px = x; const py = y;
    vx += ax * DT; vy -= G * DT;
    x += vx * DT; y += vy * DT;
    if ((x - xAlvo) * sentido >= 0) {
      const f = (xAlvo - px) / ((x - px) || 1e-9);
      return py + (y - py) * f;
    }
    if (y < -40) return null;
  }
  return null;
}

// Qual velocidade, com este ângulo, faz a bola passar pelo alvo (busca binária).
export function velocidadePara(lado, angulo, alvo, ax, terreno = null) {
  const origem = origemDoTiro(lado, angulo, terreno);
  const erro = (v) => {
    const h = alturaEm(origem, velocidadeDe(lado, angulo, v), ax, alvo.x);
    return h === null ? -Infinity : h - alvo.y;
  };
  let lo = VMIN; let hi = VMAX;
  if (erro(hi) < 0) return null;
  if (erro(lo) > 0) return null;
  for (let k = 0; k < 40; k++) {
    const m = (lo + hi) / 2;
    if (erro(m) < 0) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}

function gauss(rng) {
  const u = Math.max(1e-9, rng()); const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// Quanto o robô erra e quanto ele presta atenção no vento, por nível (com os castelos a 36 m um do outro).
export const MIRA = {
  facil: { angulo: [25, 65], ruidoAng: 7.5, ruidoV: 0.12, vento: 0 },
  medio: { angulo: [35, 62], ruidoAng: 2.7, ruidoV: 0.048, vento: 0.6 },
  dificil: { angulo: [52, 66], ruidoAng: 0.95, ruidoV: 0.016, vento: 1 },
};

// Os blocos que a bola pode encontrar no caminho: só os da faixa do tiro (z perto de 0), já com o raio
// da bola somado (caixas x0..x1, y0..y1 no plano do tiro).
export function obstaculosDoCastelo(k, raio = MUNICOES.normal.raio) {
  return k.blocos.filter((b) => Math.abs(b.z) < b.d / 2 + raio)
    .map((b) => ({ x0: b.x - b.w / 2 - raio, x1: b.x + b.w / 2 + raio, y0: b.y - b.h / 2 - raio, y1: b.y + b.h / 2 + raio }));
}

// O voo passa por cima dos morros até chegar perto do castelo do alvo? (bater no castelo vale)
// Com obstáculos, também não pode bater num bloco antes de chegar ao alvo (a coroa lá no alto).
export function caminhoLivre(lado, angulo, v, alvo, ax, terreno = null, obstaculos = null) {
  if (!terreno && !obstaculos?.length) return true;
  const o = origemDoTiro(lado, angulo, terreno); const vel = velocidadeDe(lado, angulo, v);
  let { x, y } = o; let { vx, vy } = vel;
  const sentido = Math.sign(alvo.x - x) || 1;
  let morros = !!terreno;
  for (let k = 0; k < 900; k++) {
    vx += ax * DT; vy -= G * DT;
    x += vx * DT; y += vy * DT;
    if (morros && (alvo.x - x) * sentido < 3.2) { morros = false; if (!obstaculos?.length) return true; }
    if (morros && y < alturaDoChao(terreno, x) + 0.3) return false;
    if (obstaculos?.length) {
      if (Math.hypot(alvo.x - x, alvo.y - y) < 0.95) return true;
      if (obstaculos.some((q) => x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1)) return false;
      if ((x - alvo.x) * sentido > 2 || y < -40) return false;
    }
  }
  return false;
}

// O robô calcula o tiro que acerta o alvo (por cima dos morros) e depois "treme a mão" conforme o nível.
// Com obstáculos (os blocos do castelo do alvo na faixa do tiro), ele procura um voo que chegue na coroa
// por cima das torres da frente; se não houver, mira mesmo assim.
export function mirarRobo({ alvo, ax = 0, nivel = 'medio', rng = Math.random, lado = 'robo', terreno = null, obstaculos = null }) {
  const cfg = MIRA[nivel] ?? MIRA.medio;
  const axVisto = ax * cfg.vento;
  let obs = obstaculos;
  const tentar = (ang) => {
    const vv = velocidadePara(lado, ang, alvo, axVisto, terreno);
    return vv !== null && caminhoLivre(lado, ang, vv, alvo, axVisto, terreno, obs) ? vv : null;
  };
  let angulo; let v = null;
  for (let tent = 0; tent < 12 && v === null; tent++) {
    angulo = cfg.angulo[0] + rng() * (cfg.angulo[1] - cfg.angulo[0]);
    v = tentar(angulo);
  }
  if (v === null) {
    // nenhum ângulo do jeito dele serve (morro alto, vento contra, torre na frente): procura o tiro mais fraco que passa
    let melhor = null;
    for (const comObs of obs ? [true, false] : [false]) {
      if (!comObs) obs = null;
      for (let a = 15; a <= 80; a += 2.5) { const vv = tentar(a); if (vv !== null && (!melhor || vv < melhor.v)) melhor = { a, v: vv }; }
      if (melhor) break;
    }
    if (melhor) { angulo = melhor.a; v = melhor.v; } else { angulo = 45; v = velocidadePara(lado, 45, alvo, axVisto, terreno) ?? VMAX * 0.8; }
  }
  const exato = { angulo, v };
  angulo = Math.max(ANG_MIN, Math.min(ANG_MAX, angulo + gauss(rng) * cfg.ruidoAng));
  v = Math.max(VMIN, Math.min(VMAX, v * (1 + gauss(rng) * cfg.ruidoV)));
  return { angulo, v, forca: (v - VMIN) / (VMAX - VMIN), exato };
}

// Menor distância entre o voo e um ponto (para os testes e para avaliar a mira). Com terreno, o voo para no morro.
export function erroDoTiro(lado, angulo, v, alvo, ax, terreno = null) {
  const pts = trajetoria(origemDoTiro(lado, angulo, terreno), velocidadeDe(lado, angulo, v), ax, { tMax: 8, chao: terreno ?? -1 });
  let m = Infinity;
  for (const p of pts) m = Math.min(m, Math.hypot(p.x - alvo.x, p.y - alvo.y));
  return m;
}

// Ajuda da mira: quantos segundos de voo a linha pontilhada mostra, se o vento entra na conta
// e se aparece o alvo no ponto onde a bola vai bater.
export const AJUDA = {
  facil: { tempo: 8, vento: true, alvo: true },
  medio: { tempo: 0.8, vento: true, alvo: false },
  dificil: { tempo: 0.45, vento: false, alvo: false },
};
const PASSO_PONTOS = 0.85; // distância entre os pontinhos, em metros

// O voo completo até bater (num bloco da lista "obstaculos", caixas {x0,x1,y0,y1}, ou no chão).
// Devolve os pontinhos da linha (só os primeiros "tempo" segundos, um a cada PASSO_PONTOS metros)
// e o ponto de impacto (null quando o nível não mostra o alvo).
export function miraCompleta(nivel, angulo, v, ax, lado = 'voce', terreno = null, obstaculos = []) {
  const aj = AJUDA[nivel] ?? AJUDA.medio;
  const o = origemDoTiro(lado, angulo, terreno); const vel = velocidadeDe(lado, angulo, v);
  const axUsado = aj.vento ? ax : 0;
  let x = o.x; let y = o.y; let vx = vel.vx; let vy = vel.vy;
  const piso = (xx) => (terreno ? alturaDoChao(terreno, xx) : 0);
  const pontos = []; let andou = 0; let impacto = null;
  for (let k = 1; k <= Math.round(8 / DT); k++) {
    vx += axUsado * DT; vy -= G * DT;
    const nx = x + vx * DT; const ny = y + vy * DT;
    andou += Math.hypot(nx - x, ny - y);
    x = nx; y = ny;
    const t = k * DT;
    const bateu = y < piso(x) || obstaculos.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1);
    if (t <= aj.tempo && (andou >= PASSO_PONTOS || bateu)) { pontos.push({ x, y, t }); andou = 0; }
    if (bateu) { impacto = { x, y: Math.max(y, piso(x)) }; break; }
  }
  return { pontos, impacto: aj.alvo ? impacto : null };
}
export function pontosDeMira(nivel, angulo, v, ax, lado = 'voce', terreno = null) {
  return miraCompleta(nivel, angulo, v, ax, lado, terreno).pontos;
}

// ---------- Partida ----------
// terreno: o id escolhido (ou 'sortear'). No Montanha × Vale, sorteia quem fica no alto;
// quem fica embaixo ganha BONUS_VALE nas munições grátis.
export function novaPartida({ nivel = 'medio', modo = 'robo', fase = null, roboComeca = false, terreno = 'planicie', rng = Math.random } = {}) {
  const gratis = () => Object.fromEntries(ESPECIAIS.map((t) => [t, MUNICOES[t].gratis ?? 0]));
  const f = modo === 'desafio' ? FASES.find((x) => x.n === fase) ?? FASES[0] : null;
  const ter = f ? f.terreno ?? 'planicie' : escolherTerreno(terreno, rng);
  const alto = ter === 'montanha-vale' ? f?.alto ?? (rng() < 0.5 ? 'voce' : 'robo') : null;
  const p = {
    modo, nivel, fase: f?.n ?? null,
    vez: modo === 'robo' && roboComeca ? 'robo' : 'voce',
    turno: 1,
    terreno: ter, alto,
    variante: f ? f.castelo : sortearVariante(rng),
    gratis: modo === 'desafio' ? { voce: { ...Object.fromEntries(ESPECIAIS.map((t) => [t, 0])), ...(f.extras ?? {}) }, robo: {} } : { voce: gratis(), robo: gratis() },
    bolas: f ? f.bolas : null,
    tiros: { voce: 0, robo: 0 },
    fim: null,
  };
  if (alto && modo === 'robo') {
    const baixo = alto === 'voce' ? 'robo' : 'voce';
    for (const [t, n] of Object.entries(BONUS_VALE)) p.gratis[baixo][t] = (p.gratis[baixo][t] ?? 0) + n;
  }
  p.vento = ventoDoTurno(p, rng);
  return p;
}

export function sortearVariante(rng = Math.random) {
  const ops = ['classico', 'muralha', 'alto', 'fortaleza', 'palacio', 'torres'];
  return ops[Math.floor(rng() * ops.length) % ops.length];
}

function ventoDoTurno(p, rng) {
  if (p.modo === 'desafio') {
    const f = FASES.find((x) => x.n === p.fase);
    return f.vento ? sortearVento(p.nivel, rng, f.vento) : { forca: 0, sentido: 0, ax: 0 };
  }
  return sortearVento(p.nivel, rng);
}

// Quantas desta munição dá para usar agora (as grátis da partida mais as compradas).
export function disponivel(p, dados, quem, tipo) {
  if (tipo === 'normal') return Infinity;
  const g = p.gratis[quem]?.[tipo] ?? 0;
  const comprados = quem === 'voce' && p.modo === 'robo' ? normalizarDados(dados).estoque[tipo] : 0;
  return g + comprados;
}

// Gasta uma munição: primeiro as grátis, depois as compradas. Devolve cópias novas.
export function gastarMunicao(p, dados, quem, tipo) {
  if (tipo === 'normal') return { partida: p, dados, de: 'normal' };
  if (disponivel(p, dados, quem, tipo) <= 0) return { erro: 'Acabou essa munição.' };
  const partida = { ...p, gratis: { ...p.gratis, [quem]: { ...p.gratis[quem] } } };
  if ((partida.gratis[quem][tipo] ?? 0) > 0) { partida.gratis[quem][tipo]--; return { partida, dados, de: 'gratis' }; }
  const d = normalizarDados(dados);
  d.estoque[tipo]--;
  return { partida, dados: d, de: 'estoque' };
}

// Depois de cada tiro: conta o tiro e decide se acabou; senão passa a vez e troca o vento.
export function depoisDoTiro(p, { caiuVoce = false, caiuRobo = false }, rng = Math.random) {
  const q = { ...p, tiros: { ...p.tiros, [p.vez]: p.tiros[p.vez] + 1 } };
  if (p.modo === 'desafio') {
    q.bolas = p.bolas - 1;
    if (caiuRobo) q.fim = { resultado: 'vitoria', estrelas: estrelasDesafio(q.bolas) };
    else if (q.bolas <= 0) q.fim = { resultado: 'derrota', estrelas: 0 };
  } else {
    const r = resultadoDoTiro({ caiuVoce, caiuRobo, quem: p.vez });
    if (r) q.fim = { resultado: r };
    else if (p.turno >= LIMITE_TURNOS) q.fim = { resultado: 'empate' };
  }
  if (q.fim) return q;
  q.turno = p.turno + 1;
  if (p.modo === 'robo') q.vez = p.vez === 'voce' ? 'robo' : 'voce';
  q.vento = ventoDoTurno(q, rng);
  return q;
}

// O robô às vezes usa uma bola especial (mais no difícil).
export function escolherMunicaoRobo(p, rng = Math.random) {
  const chance = { facil: 0.15, medio: 0.3, dificil: 0.45 }[p.nivel] ?? 0.3;
  const tem = ['gigante', 'fogo', 'tripla', 'tinta'].filter((t) => (p.gratis.robo?.[t] ?? 0) > 0);
  if (!tem.length || rng() >= chance) return 'normal';
  return tem[Math.floor(rng() * tem.length) % tem.length];
}

// ---------- Desafios ----------
export const FASES = [
  { n: 1, nome: 'Primeiro tiro', castelo: 'pequeno', bolas: 5, vento: 0 },
  { n: 2, nome: 'Torre de vigia', castelo: 'classico', bolas: 5, vento: 0 },
  { n: 3, nome: 'Brisa', castelo: 'classico', bolas: 5, vento: 1 },
  { n: 4, nome: 'A muralha', castelo: 'muralha', bolas: 5, vento: 1 },
  { n: 5, nome: 'Nas colinas', castelo: 'alto', bolas: 5, vento: 2, terreno: 'colinas', extras: { fogo: 1 } },
  { n: 6, nome: 'Vento forte', castelo: 'classico', bolas: 4, vento: 3 },
  { n: 7, nome: 'Fortaleza', castelo: 'fortaleza', bolas: 5, vento: 2, extras: { gigante: 1 } },
  { n: 8, nome: 'Ventania', castelo: 'fortaleza', bolas: 4, vento: 3, extras: { tripla: 1, fogo: 1 } },
  { n: 9, nome: 'No alto da montanha', castelo: 'classico', bolas: 5, vento: 1, terreno: 'montanhas' },
  { n: 10, nome: 'Lá de baixo', castelo: 'classico', bolas: 5, vento: 1, terreno: 'montanha-vale', alto: 'robo', extras: { fogo: 1 } },
  { n: 11, nome: 'Lá de cima', castelo: 'muralha', bolas: 4, vento: 2, terreno: 'montanha-vale', alto: 'voce' },
  { n: 12, nome: 'Ponte de cordas', castelo: 'fortaleza', bolas: 4, vento: 3, terreno: 'desfiladeiro', extras: { tripla: 1, gigante: 1 } },
  { n: 13, nome: 'Por cima da montanha', castelo: 'classico', bolas: 5, vento: 1, terreno: 'pico', extras: { gigante: 1 } },
];
export const estrelasDesafio = (restantes) => (restantes >= 2 ? 3 : restantes === 1 ? 2 : 1);
export function faseLiberada(dados, n) {
  if (n <= 1) return true;
  return (normalizarDados(dados).desafios[n - 1] ?? 0) > 0;
}
export function totalEstrelas(dados) {
  return Object.values(normalizarDados(dados).desafios).reduce((t, e) => t + e, 0);
}
// 10 moedas por estrela nova (jogar de novo só paga as estrelas que faltavam).
export const moedasDesafio = (antes, estrelas) => Math.max(0, estrelas - (antes ?? 0)) * 10;
export function registrarDesafio(dados, n, estrelas) {
  const d = normalizarDados(dados);
  const antes = d.desafios[n] ?? 0;
  d.desafios[n] = Math.max(antes, estrelas);
  return { dados: d, moedas: moedasDesafio(antes, estrelas), antes };
}

// Gerador de números com semente (para repetir castelos e ventos nos testes).
export function semente(s = 1) {
  let a = s >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
