// Guerra dos Castelos: a lógica sem tela (castelos como lista de blocos, vento, munições,
// mira do robô, regra da coroa, desafios e moedas). A física de verdade fica no 3D;
// aqui a trajetória é a mesma conta que o motor faz (Euler semi-implícito, passo fixo).

export const G = 9.8; // gravidade, m/s²
export const DT = 1 / 60; // passo fixo da física
export const CENTRO = 13; // distância do centro de cada castelo ao meio do vale
export const CANHAO_U = 5.4; // o canhão fica à frente do castelo
export const CANHAO_ALTURA = 1.05; // altura do eixo do cano
export const CANO = 1.15; // comprimento do cano (a bola sai da boca)
export const VMIN = 5;
export const VMAX = 21;
export const ANG_MIN = 5;
export const ANG_MAX = 85;
export const TIJOLO = 0.5; // altura de uma fileira
export const FUNDO = 1.4; // profundidade dos blocos (eixo z)
export const DENSIDADE = 1.8;
export const LIMITE_BLOCOS = 125; // por castelo, para rodar liso no celular
export const LIMITE_TURNOS = 40; // 20 tiros para cada lado; depois disso é empate
export const PARTE_DA_ALTURA = 0.55; // a coroa "caiu" quando fica abaixo disto da altura inicial
export const SAIDA_LATERAL = 4.2; // ...ou quando sai de cima do castelo para o lado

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
];
export const BORDA = CENTRO - 7.2; // onde acaba o platô da frente de cada castelo (o canhão cabe antes disso)
export const FIM_TERRENO = 40; // até onde o perfil vai para cada lado
export const ALTURA_MONTANHA = 7; // platô dos castelos nas Montanhas
export const ALTURA_ALTO = 8; // o castelo de cima no Montanha × Vale
export const FUNDO_ABISMO = -14; // o fundo do Desfiladeiro
export const BONUS_VALE = { fogo: 1, gigante: 1 }; // quem fica embaixo no Montanha × Vale

// Atrás do platô a montanha desce um pouco (os blocos que caem para trás rolam morro abaixo).
const ATRAS = (B) => [[21.8, B], [24.5, B - 1.6], [28, B - 2.8], [FIM_TERRENO, B - 3.2]];
// Perfil de um lado, do meio do vale (s = 0) para fora: pares [s, y].
function perfilDoLado(forma, B) {
  switch (forma) {
    case 'penhasco': // rochedo com degraus, do rio até o platô
      return [[0, 0], [1.4, 0], [1.9, B * 0.16], [2.4, B * 0.24], [2.9, B * 0.47], [3.5, B * 0.55], [4.1, B * 0.76], [4.8, B * 0.86], [5.3, B * 0.97], [BORDA, B], ...ATRAS(B)];
    case 'paredao': // do lado de lá do rio nas Montanhas: o vale chega mais perto e a parede é quase reta
      return [[0, 0], [3.4, 0], [3.75, B * 0.3], [4.15, B * 0.42], [4.55, B * 0.7], [4.95, B * 0.8], [5.4, B * 0.96], [BORDA, B], ...ATRAS(B)];
    case 'colina': { // morro arredondado, com um vale fundo no meio e a encosta de trás mais suave
      const F = -1.6; const pts = [[0, F], [0.7, F]];
      for (let k = 1; k <= 6; k++) { const f = k / 6; pts.push([0.7 + (BORDA - 0.7) * f, F + (B - F) * (1 - Math.cos(Math.PI * f)) / 2]); }
      pts.push([21.6, B], [24, B - 0.4], [27, B - 1.6], [30, B - 2.8], [33, 0], [FIM_TERRENO, 0]);
      return pts;
    }
    case 'abismo': // paredes quase retas até lá embaixo
      return [[0, FUNDO_ABISMO], [4.5, FUNDO_ABISMO], [4.75, -10.5], [4.95, -9.6], [5.15, -6], [5.4, -5.2], [5.55, -2], [5.7, -0.9], [BORDA, 0], [FIM_TERRENO, 0]];
    default:
      return [[0, 0], [FIM_TERRENO, 0]];
  }
}

const FORMAS = {
  planicie: { voce: ['plano', 0], robo: ['plano', 0], rio: 4.2 },
  montanhas: { voce: ['penhasco', ALTURA_MONTANHA], robo: ['paredao', ALTURA_MONTANHA], rio: 2.2, rioX: 1.2 },
  colinas: { voce: ['colina', 3.4], robo: ['colina', 3.4], rio: 1.3 },
  desfiladeiro: { voce: ['abismo', 0], robo: ['abismo', 0], rio: 3.6 },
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
export const VARIANTES = {
  pequeno: { nome: 'Fortinho', torreTras: 8, torre: 0, salao: 6, muralha: 0 },
  classico: { nome: 'Castelo', torreTras: 12, torre: 10, salao: 8, muralha: 0 },
  muralha: { nome: 'Castelo com muralha', torreTras: 12, torre: 10, salao: 8, muralha: 4 },
  alto: { nome: 'Castelo alto', torreTras: 14, torre: 12, salao: 10, muralha: 0 },
  fortaleza: { nome: 'Fortaleza', torreTras: 14, torre: 12, salao: 10, muralha: 5 },
};
const FOLGA = 0.006; // um fio de espaço entre blocos vizinhos, para a física não começar com eles se empurrando

// Gera o castelo de um lado como uma lista de blocos (centro x,y,z e medidas w,h,d).
// forma 'caixa' ou 'cone' (telhado); tipo diz a cor e o enfeite.
// Com um terreno, o castelo fica em cima do platô do seu lado (tudo sobe "base").
export function gerarCastelo(lado, variante = 'classico', terreno = null) {
  const v = VARIANTES[variante] ?? VARIANTES.classico;
  const base = baseDe(terreno, lado);
  const blocos = [];
  const add = (tipo, u, y, w, h, extra = {}) => {
    blocos.push({ id: blocos.length, lado, tipo, forma: 'caixa', x: xDe(lado, u), y, z: 0, w: Math.max(0.05, w - FOLGA), h, d: extra.d ?? FUNDO, ...extra });
  };
  // torre quadrada: fileiras alternando uma pedra inteira e dois tijolos
  const torre = (u0, fileiras, janelas = []) => {
    const L = 1.4;
    for (let f = 0; f < fileiras; f++) {
      const y = f * TIJOLO + TIJOLO / 2;
      if (f % 2 === 0) add(janelas.includes(f) ? 'janela' : 'pedra', u0 + L / 2, y, L, TIJOLO);
      else { add('tijolo', u0 + L / 4, y, L / 2, TIJOLO); add('tijolo', u0 + (3 * L) / 4, y, L / 2, TIJOLO); }
    }
    const topo = fileiras * TIJOLO;
    blocos.push({ id: blocos.length, lado, tipo: 'telhado', forma: 'cone', x: xDe(lado, u0 + L / 2), y: topo + 0.75, z: 0, w: 1.9, h: 1.5, d: 1.9 });
    return topo;
  };
  if (v.torreTras) torre(-3.0, v.torreTras, [Math.round(v.torreTras * 0.6) & ~1]);
  // salão: parede em amarração (fileiras desencontradas), com porta e janelas
  const S = 3.2; const u0 = -1.6;
  for (let f = 0; f < v.salao; f++) {
    const y = f * TIJOLO + TIJOLO / 2;
    const pedacos = f % 2 === 0 ? [0.8, 0.8, 0.8, 0.8] : [0.4, 0.8, 0.8, 0.8, 0.4];
    let u = u0;
    pedacos.forEach((w, k) => {
      let tipo = w < 0.8 ? 'meio' : 'tijolo';
      const meio = u + w / 2;
      if (f === 1 && Math.abs(meio) < 0.05) tipo = 'porta';
      if (f === 0 && (k === 1 || k === 2)) tipo = 'porta';
      if ((f === v.salao - 3 || f === v.salao - 4) && Math.abs(Math.abs(meio) - 0.8) < 0.05) tipo = 'janela';
      add(tipo, meio, y, w, TIJOLO);
      u += w;
    });
  }
  const alturaSalao = v.salao * TIJOLO;
  add('laje', 0, alturaSalao + 0.15, S, 0.3);
  add('ameia', -1.3, alturaSalao + 0.3 + 0.25, 0.5, 0.5, { d: 0.9 });
  add('ameia', 1.3, alturaSalao + 0.3 + 0.25, 0.5, 0.5, { d: 0.9 });
  add('almofada', 0, alturaSalao + 0.3 + 0.15, 0.9, 0.3, { d: 0.9 });
  if (v.torre) torre(1.6, v.torre, [Math.round(v.torre * 0.5) & ~1]);
  if (v.muralha) {
    for (let f = 0; f < v.muralha; f++) add(f % 2 ? 'tijolo' : 'pedra', 3.8, f * TIJOLO + TIJOLO / 2, 0.8, TIJOLO);
    add('ameia', 3.8, v.muralha * TIJOLO + 0.25, 0.5, 0.5, { d: 0.9 });
  }
  for (const b of blocos) { b.massa = massaDe(b); b.y += base; }
  const coroa = { lado, x: xDe(lado, 0), y: base + alturaSalao + 0.6 + 0.25, z: 0, w: 0.7, h: 0.5, d: 0.7, base };
  return { lado, variante, blocos, coroa, base };
}

export function massaDe(b) {
  const vol = b.forma === 'cone' ? (Math.PI * (b.w / 2) ** 2 * b.h) / 3 : b.w * b.h * b.d;
  return Math.max(0.15, vol * DENSIDADE);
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

// Quanto o robô erra e quanto ele presta atenção no vento, por nível.
export const MIRA = {
  facil: { angulo: [25, 65], ruidoAng: 10, ruidoV: 0.16, vento: 0 },
  medio: { angulo: [35, 62], ruidoAng: 3.6, ruidoV: 0.065, vento: 0.6 },
  dificil: { angulo: [52, 66], ruidoAng: 1.3, ruidoV: 0.022, vento: 1 },
};

// O voo passa por cima dos morros até chegar perto do castelo do alvo? (bater no castelo vale)
export function caminhoLivre(lado, angulo, v, alvo, ax, terreno = null) {
  if (!terreno) return true;
  const o = origemDoTiro(lado, angulo, terreno); const vel = velocidadeDe(lado, angulo, v);
  let { x, y } = o; let { vx, vy } = vel;
  const sentido = Math.sign(alvo.x - x) || 1;
  for (let k = 0; k < 900; k++) {
    vx += ax * DT; vy -= G * DT;
    x += vx * DT; y += vy * DT;
    if ((alvo.x - x) * sentido < 3.2) return true;
    if (y < alturaDoChao(terreno, x) + 0.3) return false;
  }
  return false;
}

// O robô calcula o tiro que acerta o alvo (por cima dos morros) e depois "treme a mão" conforme o nível.
export function mirarRobo({ alvo, ax = 0, nivel = 'medio', rng = Math.random, lado = 'robo', terreno = null }) {
  const cfg = MIRA[nivel] ?? MIRA.medio;
  const axVisto = ax * cfg.vento;
  const tentar = (ang) => {
    const vv = velocidadePara(lado, ang, alvo, axVisto, terreno);
    return vv !== null && caminhoLivre(lado, ang, vv, alvo, axVisto, terreno) ? vv : null;
  };
  let angulo; let v = null;
  for (let tent = 0; tent < 12 && v === null; tent++) {
    angulo = cfg.angulo[0] + rng() * (cfg.angulo[1] - cfg.angulo[0]);
    v = tentar(angulo);
  }
  if (v === null) {
    // nenhum ângulo do jeito dele serve (morro alto, vento contra): procura o tiro mais fraco que passa
    let melhor = null;
    for (let a = 15; a <= 80; a += 2.5) { const vv = tentar(a); if (vv !== null && (!melhor || vv < melhor.v)) melhor = { a, v: vv }; }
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

// Ajuda da linha pontilhada: quantos segundos de voo aparecem e se o vento entra na conta.
export const AJUDA = { facil: { tempo: 1.3, vento: true }, medio: { tempo: 0.65, vento: true }, dificil: { tempo: 0.32, vento: false } };
export function pontosDeMira(nivel, angulo, v, ax, lado = 'voce', terreno = null) {
  const aj = AJUDA[nivel] ?? AJUDA.medio;
  const pts = trajetoria(origemDoTiro(lado, angulo, terreno), velocidadeDe(lado, angulo, v), aj.vento ? ax : 0, { tMax: aj.tempo, chao: terreno ?? 0, cada: 4 });
  return pts.slice(1);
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
  const ops = ['classico', 'classico', 'muralha', 'alto'];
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
