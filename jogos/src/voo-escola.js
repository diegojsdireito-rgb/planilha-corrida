// Céu Aberto: a Escola de Aviação. As 12 lições do Sabiá na Ilha Azul, sem 3D e sem tela: onde cada
// lição começa, o que o instrutor fala, as metas (o checklist da tela), os critérios e a nota de 1 a 3
// estrelas. A tela (telas/voo.js) chama acompanharLicao() algumas vezes por segundo com o estado do
// avião e mostra o que sai daqui; os testes fazem o mesmo com um piloto automático simples.
import * as V from './voo.js';
import * as mundo from './voo-mundo.js';

const RAD = Math.PI / 180;
const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
const difAng = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;
const fmt = (n) => Math.round(n).toLocaleString('pt-BR');

const AP = mundo.ILHA_AZUL;
const E = AP.elevacao; // metros
const E_PES = E * V.PES;
const CAB09 = mundo.cabeceiras(AP)[0]; // x = -450, rumo 090
const MIRA09 = -150; // onde o PAPI manda tocar na 09

// ---------- Moedas e progresso ----------
export const MOEDAS_POR_ESTRELA = 10;
// 10 moedas por estrela nova (refazer só paga as estrelas que faltavam), como nos Desafios dos Castelos.
export const moedasLicao = (antes, estrelas) => Math.max(0, estrelas - (antes ?? 0)) * MOEDAS_POR_ESTRELA;
export function registrarLicao(licoes, n, estrelas) {
  const l = V.normalizarLicoes(licoes);
  const antes = l[n] ?? 0;
  if (estrelas > antes) l[n] = estrelas;
  return { licoes: l, moedas: moedasLicao(antes, estrelas), antes };
}
// A primeira está sempre aberta; cada outra abre quando a anterior tem pelo menos 1 estrela.
export const liberada = (licoes, n) => n === 1 || (licoes?.[n - 1] ?? 0) >= 1;
export function resumoEscola(licoes) {
  const l = V.normalizarLicoes(licoes);
  const feitas = Object.keys(l).length;
  const estrelas = Object.values(l).reduce((s, e) => s + e, 0);
  return { feitas, estrelas, total: LICOES.length, maximo: LICOES.length * 3, completa: feitas >= LICOES.length };
}

// Até onde o Sabiá chega planando sem motor (metros), a ~65 nós: perde 1 m de altura a cada ~9 m.
export const PLANEIO = 9;
export const alcanceDePlaneio = (alturaSoloM) => Math.max(0, alturaSoloM) * PLANEIO;

// ---------- O caminho do táxi (lição 2) ----------
// Do pátio até o ponto de espera da 09: pela linha amarela do pátio, pelo meio do táxi e pela
// ligação da cabeceira. Coordenadas do mundo (x leste, z sul); o ponto de espera fica em z ≈ 37.
// Nas esquinas a linha faz uma curva larga: no chão o avião vira aos poucos, não em canto vivo.
const RAIO_TAXI = 28;
function comCurvas(cantos, raio) {
  const rota = [cantos[0]]; const curvas = []; let s = 0;
  const por = (p) => { const u = rota[rota.length - 1]; s += Math.hypot(p[0] - u[0], p[1] - u[1]); rota.push(p); };
  for (let k = 1; k < cantos.length - 1; k++) {
    const [a, c, b] = [cantos[k - 1], cantos[k], cantos[k + 1]];
    const dir = (p) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); return [(p[0] - c[0]) / d, (p[1] - c[1]) / d]; };
    const [ux, uz] = dir(a); const [wx, wz] = dir(b);
    const cx = c[0] + (ux + wx) * raio; const cz = c[1] + (uz + wz) * raio; // centro (esquinas de 90°)
    const N = 12; let ini = 0;
    for (let j = 0; j <= N; j++) {
      const t = (j / N) * Math.PI / 2;
      por([cx - (wx * Math.cos(t) + ux * Math.sin(t)) * raio, cz - (wz * Math.cos(t) + uz * Math.sin(t)) * raio]);
      if (j === 0) ini = s;
    }
    curvas.push({ ini, fim: s });
  }
  por(cantos[cantos.length - 1]);
  return { rota, curvas };
}
const TAXI = comCurvas([[-90, 182], [0, 182], [0, 120], [-430, 120], [-430, 41]], RAIO_TAXI);
export const ROTA_TAXI = TAXI.rota;
export const CURVAS_TAXI = TAXI.curvas; // onde começa e termina cada curva, em metros andados na linha
export const ESPERA = { x: -430, z: 37.5, nome: 'ponto de espera da pista 09' };
// Distância até a linha, quanto já andou nela (metros) e em qual pedaço está.
export function naRota(x, z, rota = ROTA_TAXI) {
  let melhor = { d: Infinity, s: 0, i: 0 };
  let acum = 0;
  for (let i = 0; i < rota.length - 1; i++) {
    const [ax, az] = rota[i]; const [bx, bz] = rota[i + 1];
    const vx = bx - ax; const vz = bz - az; const L = Math.hypot(vx, vz);
    const t = limitar(((x - ax) * vx + (z - az) * vz) / (L * L), 0, 1);
    const d = Math.hypot(x - ax - vx * t, z - az - vz * t);
    if (d < melhor.d - 1e-6) melhor = { d, s: acum + t * L, i };
    acum += L;
  }
  melhor.total = acum;
  return melhor;
}

// ---------- Os portões do circuito (lição 7) ----------
// Circuito pela direita da pista 09, sobre o sul da ilha: subida, perna de través, perna do vento
// (a 800 pés: dá para chegar lá subindo com o Sabiá) e perna base, terminando na final a ~450 pés.
// Altitudes em metros acima do mar; dir = rumo de quem passa.
const PE = (pes) => pes / V.PES;
export const ALTURA_CIRCUITO = 800; // pés
export const AROS = [
  { x: 700, z: 0, y: PE(300), dir: 90, perna: 'subida', nome: 'Subida' },
  { x: 1750, z: 650, y: PE(600), dir: 180, perna: 'traves', nome: 'Perna de través' },
  { x: 600, z: 1300, y: PE(ALTURA_CIRCUITO), dir: 270, perna: 'vento', nome: 'Perna do vento' },
  { x: -700, z: 1300, y: PE(ALTURA_CIRCUITO), dir: 270, perna: 'vento', nome: 'Perna do vento' },
  { x: -2100, z: 650, y: PE(650), dir: 0, perna: 'base', nome: 'Perna base' },
  { x: -1500, z: 0, y: PE(450), dir: 90, perna: 'final', nome: 'Final' },
];
export const RAIO_ARO = 32; // o tamanho do aro desenhado (m); vale passar um pouco fora dele
const TOL_ARO = { lado: 75, alto: 50 };
// Onde o avião está em relação a um aro: ao longo (+ = já passou), de lado e acima.
export function relativoAoAro(a, p) {
  const d = mundo.direcao(a.dir);
  const dx = p.x - a.x; const dz = p.z - a.z;
  return { ao: dx * d.x + dz * d.z, lado: -dx * d.z + dz * d.x, alto: p.y - a.y };
}

// ---------- O caminhão na pista (lição 9) ----------
export const CAMINHAO = { x: -120, z: 2, rumo: 20, comprimento: 14, alto: 5.4, escala: 1.6 };

// ---------- Lição 1: o que tem na cabine ----------
export const CABINE = [
  { id: 'velocimetro', nome: 'velocímetro', fala: 'Este é o velocímetro: mostra a velocidade em nós. Toque nele!' },
  { id: 'altimetro', nome: 'altímetro', fala: 'O altímetro mostra a altura em pés, acima do mar. Toque nele!' },
  { id: 'horizonte', nome: 'horizonte artificial', fala: 'O horizonte artificial: azul é o céu, marrom é a terra. O aviãozinho laranja é você. Toque nele!' },
  { id: 'bussola', nome: 'bússola', fala: 'A bússola mostra para onde o nariz aponta: N norte, L leste, S sul e O oeste. Toque nela!' },
  { id: 'potencia', nome: 'potência', fala: 'A potência: para cima o motor ronca forte e o Sabiá acelera. Toque nela!' },
  { id: 'manche', nome: 'manche', fala: 'O manche: para os lados inclina as asas; puxar (para baixo) levanta o nariz. Toque nele!' },
  { id: 'flaps', nome: 'flaps', fala: 'Os flaps são abas nas asas que ajudam a voar devagar, na decolagem e no pouso. Toque neles!' },
  { id: 'freio', nome: 'freio', fala: 'O freio: segure para parar o Sabiá no chão. Toque nele!' },
];
export const NOMES_CABINE = { ...Object.fromEntries(CABINE.map((c) => [c.id, c.nome])), coordenador: 'coordenador de curva (a bolinha)', variometro: 'variômetro (sobe e desce)' };
// "o velocímetro", "a bússola"
export const comArtigo = (id) => { const n = (NOMES_CABINE[id] ?? 'outro comando').replace(/ \(.*\)/, ''); return `${n === 'outro comando' ? '' : n === 'flaps' ? 'os ' : /^(bússola|potência)/.test(n) ? 'a ' : 'o '}${n}`; };
export const PERGUNTAS = ['altimetro', 'potencia', 'bussola', 'velocimetro', 'freio'];

// ---------- As lições ----------
// cada uma: título, ícone, objetivo, o que vai aprender, como ganhar estrelas e as metas.
export const LICOES = [
  {
    n: 1, id: 'cabine', titulo: 'Conhecendo a cabine', sub: 'instrumentos e comandos', icone: '🧑‍✈️',
    objetivo: 'Conhecer os instrumentos e os comandos do Sabiá, com o avião parado na pista.',
    aprende: ['Velocímetro, altímetro, horizonte artificial e bússola', 'Potência, manche, flaps e freio'],
    estrelas: ['Achar tudo no teste do fim', 'Sem errar nenhuma vez = 3 estrelas'],
    metas: [['conhecer', 'Toque em cada coisa que piscar'], ['teste', 'Teste: ache sem ajuda']],
  },
  {
    n: 2, id: 'taxi', titulo: 'Taxiar até a pista', sub: 'seguir a linha amarela', icone: '🚕',
    objetivo: 'Sair do pátio seguindo a linha amarela e parar no ponto de espera, antes da pista 09.',
    aprende: ['Andar no chão com pouca potência', 'Virar com o leme (ou o manche para os lados)', 'Frear e parar na marca'],
    estrelas: ['Perto da linha amarela', 'Devagar: até 20 nós', 'Parar antes das faixas do ponto de espera'],
    metas: [['andar', 'Solte o freio e dê um pouquinho de potência'], ['norte', 'Vire à esquerda na linha amarela'], ['taxi', 'Siga pela pista de táxi'], ['ligacao', 'Vire à direita para a pista 09'], ['parar', 'Pare antes das faixas amarelas']],
  },
  {
    n: 3, id: 'decolagem', titulo: 'Primeira decolagem', sub: 'rodar a 55 nós', icone: '🛫',
    objetivo: 'Decolar da pista 09 e subir até 500 pés acima da pista, sem sair da reta.',
    aprende: ['Potência total e correr na pista', 'Rodar (levantar o nariz) a uns 55 nós', 'Subir sem estolar'],
    estrelas: ['Rodar entre 48 e 63 nós', 'Ficar alinhado com a pista', 'Não estolar'],
    metas: [['potencia', 'Potência toda (100%)'], ['rodar', 'A 55 nós, puxe o manche de leve'], ['subir', 'Suba até 500 pés acima da pista'], ['reta', 'Mantenha o rumo 090']],
  },
  {
    n: 4, id: 'nivelar', titulo: 'Subir e nivelar', sub: 'manter 3.000 pés', icone: '📏',
    objetivo: 'Já no ar, subir até 3.000 pés e ficar lá (100 pés para cima ou para baixo) por 20 segundos.',
    aprende: ['Subir com potência e o nariz para cima', 'Nivelar: baixar o nariz e reduzir a potência', 'Segurar a altitude olhando o altímetro'],
    estrelas: ['Ficar 20 s entre 2.900 e 3.100 pés', 'Velocidade estável (variar até 8 nós)', 'Bem no alvo (até 50 pés)'],
    metas: [['subir', 'Suba até 3.000 pés'], ['nivelar', 'Nivele: nariz no horizonte, potência uns 65%'], ['manter', 'Fique em 3.000 pés por 20 s']],
  },
  {
    n: 5, id: 'curvas', titulo: 'Curvas coordenadas', sub: 'bolinha no meio', icone: '↪️',
    objetivo: 'Fazer meia-volta para a esquerda e depois para a direita, inclinando 20° a 30°, sem perder altitude.',
    aprende: ['Inclinar as asas e segurar a curva', 'Puxar um pouco para não perder altitude', 'A bolinha do coordenador: no meio = curva certinha'],
    estrelas: ['Inclinação de 20° a 30°', 'Altitude: até 150 pés para cima ou para baixo', 'Bolinha no meio'],
    metas: [['esquerda', 'Curva de 180° para a esquerda'], ['nivelar1', 'Asas niveladas'], ['direita', 'Curva de 180° para a direita'], ['nivelar2', 'Asas niveladas de novo']],
  },
  {
    n: 6, id: 'estol', titulo: 'Estol e recuperação', sub: 'ouvir o alarme', icone: '⚠️',
    objetivo: 'Sentir o estol de propósito, bem alto, e recuperar: nariz para baixo e potência toda.',
    aprende: ['O que é o estol (a asa para de sustentar)', 'O alarme de estol', 'Recuperar perdendo pouca altitude'],
    estrelas: ['Ouvir o alarme de estol', 'Perder pouca altitude (até 300 pés)', 'Recuperar rápido (até 10 s)'],
    metas: [['reduzir', 'Tire toda a potência'], ['puxar', 'Levante o nariz devagar até o alarme'], ['recuperar', 'Nariz para baixo e potência toda'], ['nivelado', 'Volte a voar nivelado']],
  },
  {
    n: 7, id: 'circuito', titulo: 'Circuito de tráfego', sub: 'perna do vento e base', icone: '🔲',
    objetivo: 'Decolar e dar a volta na pista pelo caminho de aros: subida, través, vento, base e final.',
    aprende: ['As pernas do circuito em volta da pista', 'Curvas de 90° com altitude certa', 'Chegar alinhado na final'],
    estrelas: ['Passar pelos aros', 'Perna do vento a 800 pés', 'Alinhado na final'],
    metas: [['subida', 'Decole e suba reto (aro 1)'], ['traves', 'Curva à direita: perna de través'], ['vento', 'Perna do vento a 800 pés'], ['base', 'Curva à direita: perna base'], ['final', 'Final: alinhado com a pista']],
  },
  {
    n: 8, id: 'pouso', titulo: 'Primeiro pouso', sub: 'PAPI branco e vermelho', icone: '🛬',
    objetivo: 'Começando na final, a 3 km e 1.000 pés, pousar na pista 09 seguindo as luzes do PAPI.',
    aprende: ['PAPI: 2 brancas e 2 vermelhas = rampa certa', 'Velocidade de aproximação e flaps', 'Arredondar e tocar suave'],
    estrelas: ['Velocidade no toque (42 a 66 nós)', 'Centro da pista', 'Toque suave'],
    metas: [['alinhar', 'Fique alinhado com a pista'], ['papi', 'Na rampa: 2 brancas e 2 vermelhas'], ['flaps', 'Flaps 30° na final'], ['tocar', 'Toque na pista'], ['parar', 'Pare na pista (FREIO)']],
  },
  {
    n: 9, id: 'arremeter', titulo: 'Arremeter!', sub: 'pista ocupada', icone: '🚚',
    objetivo: 'Na final, a torre avisa que a pista está ocupada: arremeter e subir de novo.',
    aprende: ['Arremeter: potência toda e nariz para cima', 'Recolher os flaps aos poucos', 'Nunca pousar numa pista ocupada'],
    estrelas: ['Arremeter logo (em até 4 s)', 'Não descer abaixo de 150 pés', 'Flaps aos poucos até 0°'],
    metas: [['aproximar', 'Aproxime para a pista 09'], ['potencia', 'Potência toda!'], ['subir', 'Nariz para cima: suba'], ['flaps', 'Recolha os flaps aos poucos'], ['altura', 'Passe de 500 pés acima da pista']],
  },
  {
    n: 10, id: 'cruzado', titulo: 'Vento cruzado', sub: 'pousar de lado', icone: '🌬️',
    objetivo: 'Pousar com vento forte soprando de lado na pista: o caranguejo e o leme na hora do toque.',
    aprende: ['O caranguejo: nariz um pouco para o vento', 'Alinhar com o leme antes do toque', 'Segurar o avião no centro da pista'],
    estrelas: ['Velocidade no toque', 'Centro da pista', 'Toque suave', 'Nariz alinhado com a pista no toque'],
    metas: [['caranguejo', 'Faça o caranguejo: nariz para o vento'], ['alinhar', 'Fique na linha da pista'], ['leme', 'Pertinho do chão: alinhe com o leme'], ['tocar', 'Toque na pista'], ['parar', 'Pare na pista (FREIO)']],
  },
  {
    n: 11, id: 'noite', titulo: 'Voo noturno', sub: 'luzes da pista', icone: '🌙',
    objetivo: 'Pousar à noite, guiado pelas luzes da pista, de aproximação e do PAPI.',
    aprende: ['Luzes brancas na borda da pista, verdes na cabeceira', 'Luzes de aproximação e PAPI aceso', 'Confiar nos instrumentos iluminados'],
    estrelas: ['Velocidade no toque (42 a 66 nós)', 'Centro da pista', 'Toque suave'],
    metas: [['alinhar', 'Ache as luzes e alinhe com a pista'], ['papi', 'Na rampa: 2 brancas e 2 vermelhas'], ['flaps', 'Flaps 30° na final'], ['tocar', 'Toque na pista'], ['parar', 'Pare na pista (FREIO)']],
  },
  {
    n: 12, id: 'pane', titulo: 'Pane no motor', sub: 'planar até a pista', icone: '🪂',
    objetivo: 'Voando a 2.500 pés, o motor para. Planar a uns 65 nós até a pista e pousar.',
    aprende: ['Melhor velocidade de planeio: uns 65 nós', 'Até onde dá para chegar (o círculo no minimapa)', 'Pousar sem motor'],
    estrelas: ['Planar a 58–74 nós', 'Pousar na pista (fora dela, num campo, vale 1 estrela)', 'Toque suave'],
    metas: [['planar', 'Baixe o nariz: 65 nós'], ['escolher', 'Aponte para a pista da Ilha Azul'], ['tocar', 'Pouse planando'], ['parar', 'Pare (FREIO)']],
  },
];
export const licao = (n) => LICOES.find((l) => l.n === n) ?? LICOES[0];

// ---------- Onde cada lição começa ----------
// tipo 'chao' ou 'ar'; vento como o de sortearVento; hora; câmera sugerida; proteção de estol.
const ventoDe = (direcao, nos, rajadas = 0, turbulencia = 0) => (nos ? { tipo: 'licao', direcao, nos, velocidade: nos / V.KT, rajadas, turbulencia, semente: 4242 } : { tipo: 'calmo', direcao: 0, nos: 0, velocidade: 0, rajadas: 0, turbulencia: 0, semente: 4242 });
export function preparoDaLicao(n) {
  const base = { n, hora: 'manha', tempo: 'sol', vento: ventoDe(0, 0), camera: null, protecaoEstol: true, obstaculo: null, aros: null, rota: null, motorPara: null };
  const noAr = (x, z, pes, rumo, nos, flaps = 0) => {
    const { av, potencia } = V.aviaoEmVoo({ x, z, altitude: pes / V.PES, rumo, velocidade: nos / V.KT, flaps });
    return { av, cmd: { potencia: Math.round(potencia * 100) / 100, flaps, freio: 0 } };
  };
  const naFinal = (vento) => {
    const r = V.comecarVoo('ar', 'ilha-azul', V.ambienteDoVoo(vento));
    return { av: r.av, cmd: { potencia: r.cmd.potencia, flaps: r.cmd.flaps, freio: 0 } };
  };
  switch (n) {
    case 1: {
      const r = V.comecarVoo('pista');
      return { ...base, ...r, cmd: { potencia: 0, flaps: 0, freio: 1 }, camera: 'cabine', parado: true };
    }
    case 2: {
      const [x, z] = ROTA_TAXI[0];
      const av = V.novoAviao({ x, z, rumo: 90, noChao: true, flaps: 0 });
      return { ...base, av, cmd: { potencia: 0, flaps: 0, freio: 0 }, camera: 'fora', rota: ROTA_TAXI };
    }
    case 3: case 7: {
      const r = V.comecarVoo('pista');
      return { ...base, av: r.av, cmd: { potencia: 0, flaps: 1, freio: 0 }, aros: n === 7 ? AROS : null };
    }
    case 4: return { ...base, ...noAr(-3000, 2500, 2000, 270, 75) };
    case 5: return { ...base, ...noAr(-4000, 3000, 2500, 270, 85) };
    case 6: return { ...base, ...noAr(-4000, 3000, 3000, 270, 80), protecaoEstol: false };
    case 8: return { ...base, ...naFinal(base.vento) };
    case 9: return { ...base, ...naFinal(base.vento), obstaculo: CAMINHAO };
    case 10: { const vento = ventoDe(360, 12, 0.12, 0.1); return { ...base, vento, ...naFinal(vento) }; }
    case 11: return { ...base, hora: 'noite', ...naFinal(base.vento), camera: 'cabine' };
    case 12: return { ...base, ...noAr(3600, 2600, 2500, 270, 85), motorPara: 5 };
    default: return preparoDaLicao(1);
  }
}

// ---------- O estado de uma lição ----------
export function novaLicao(n) {
  const def = licao(n);
  return {
    n, t: 0, fase: 'inicio', versao: 0,
    metas: def.metas.map(([id, texto]) => ({ id, texto, feito: false })),
    fim: null, m: {}, alvo: null, destaque: false, extra: null,
  };
}

const falar = (s, texto) => s.push({ fala: texto });
function marcar(L, id, s, texto = null) {
  const m = L.metas.find((x) => x.id === id);
  if (!m || m.feito) return false;
  m.feito = true; L.versao++;
  s.push({ meta: id });
  if (texto) falar(s, texto);
  return true;
}
const feito = (L, id) => !!L.metas.find((x) => x.id === id)?.feito;
function textoMeta(L, id, texto) { const m = L.metas.find((x) => x.id === id); if (m && m.texto !== texto) { m.texto = texto; L.versao++; } }
// critérios: [[texto, ok, detalhe]]
function terminar(L, s, { ok = true, estrelas = 1, criterios = [], titulo = null, texto = '' }) {
  if (L.fim) return;
  L.fim = { ok, estrelas: ok ? limitar(Math.round(estrelas), 1, 3) : 0, criterios: criterios.map(([t, c, d]) => ({ texto: t, ok: !!c, detalhe: d ?? '' })), titulo, texto };
  L.versao++;
  s.push({ fim: L.fim });
}
const falhar = (L, s, titulo, texto, criterios = []) => terminar(L, s, { ok: false, titulo, texto, criterios });
const contar = (criterios) => criterios.filter((c) => c[1]).length;

// Toque na cabine (lição 1): id do instrumento ou comando tocado.
export function tocarNaCabine(L, id) {
  const s = [];
  if (L.n !== 1 || L.fim || !L.alvo) return s;
  const m = L.m;
  if (id === L.alvo) {
    if (L.fase === 'conhecer') {
      m.i++;
      if (m.i < CABINE.length) { L.alvo = CABINE[m.i].id; falar(s, ['Isso!', 'Muito bem!', 'Certinho!', 'Ótimo!'][m.i % 4]); falar(s, CABINE[m.i].fala); }
      else {
        marcar(L, 'conhecer', s, 'Você conheceu tudo! Agora um teste rapidinho, sem o pisca-pisca.');
        L.fase = 'teste'; L.destaque = false; m.q = 0; L.alvo = PERGUNTAS[0];
        falar(s, `Onde fica ${comArtigo(L.alvo)}? Toque nele!`);
      }
    } else {
      m.q++;
      if (m.q < PERGUNTAS.length) { L.alvo = PERGUNTAS[m.q]; falar(s, `Acertou! E ${comArtigo(L.alvo)}?`); }
      else {
        marcar(L, 'teste', s, 'Parabéns! Você já conhece a cabine do Sabiá.');
        L.alvo = null;
        const e = m.erros;
        terminar(L, s, {
          estrelas: e === 0 ? 3 : e <= 2 ? 2 : 1,
          criterios: [['Conheceu os 8 comandos', true], ['Achou tudo no teste', true], ['Sem errar nenhuma vez', e === 0, e ? `${e} ${e === 1 ? 'erro' : 'erros'}` : '']],
        });
      }
    }
  } else if (L.fase === 'conhecer') {
    falar(s, `Você achou ${comArtigo(id)}. Toque no que está piscando!`);
  } else {
    m.erros++;
    falar(s, `Ops, você tocou em outro lugar. Procure ${comArtigo(L.alvo)}!`);
  }
  L.versao++;
  return s;
}

// ---------- Acompanhar a lição ----------
// ctx: { av, info (leitura), eventos (da física, desde a última vez), dt, cmd (potência, flaps e freio pedidos) }
// Devolve: { fala }, { meta }, { torre }, { fim }. Pode mexer no avião (a pane do motor da lição 12).
export function acompanharLicao(L, ctx) {
  const s = [];
  if (L.fim) return s;
  const { av, eventos = [], dt = 0.1 } = ctx;
  L.t += dt;
  const pane = eventos.find((e) => e.tipo === 'pane') ?? (av.pane ? { motivo: av.pane.motivo } : null);
  if (pane) {
    const taxi = L.n === 2 && pane.motivo === 'terreno';
    falhar(L, s, taxi ? 'A asa raspou no chão!' : 'Ops! O Sabiá bateu', taxi ? 'Curva rápida demais: o Sabiá inclinou e a ponta da asa encostou no chão. No chão, devagar!' : TEXTO_PANE[pane.motivo] ?? TEXTO_PANE.terreno);
    return s;
  }
  const f = ACOMPANHAR[L.n];
  if (f) f(L, ctx, s);
  return s;
}
export const TEXTO_PANE = {
  agua: 'O Sabiá encostou na água. Avião de rodas não pousa no mar!',
  terreno: 'O Sabiá encostou no chão fora da hora. Vamos tentar de novo!',
  'pouso-duro': 'O pouso foi forte demais para o trem de pouso. Desça mais devagar e puxe de leve pouco antes de encostar.',
  predio: 'O Sabiá chegou perto demais de um prédio.',
  arvore: 'O Sabiá raspou nas árvores.',
};

const ACOMPANHAR = {
  // 1. Conhecendo a cabine: o resto é com tocarNaCabine()
  1(L, ctx, s) {
    if (L.fase === 'inicio') {
      L.fase = 'conhecer'; L.m = { i: 0, q: 0, erros: 0 }; L.alvo = CABINE[0].id; L.destaque = true; L.versao++;
      falar(s, 'Oi! Eu sou o instrutor. Bem-vindo à cabine do Sabiá! 🧑‍✈️');
      falar(s, 'O avião está parado e freado. Hoje é só conhecer as coisas.');
      falar(s, CABINE[0].fala);
    }
  },

  // 2. Taxiar até a pista
  2(L, ctx, s) {
    const { av, info } = ctx;
    const m = L.m;
    if (L.fase === 'inicio') {
      L.fase = 'taxi'; Object.assign(m, { maxKt: 0, maxD: 0, avisoRapido: 0, parado: 0 });
      falar(s, 'Lição 2: vamos taxiar, que é andar com o avião no chão.');
      falar(s, 'Siga a linha amarela até a pista. Para virar, use o LEME, ou o manche para os lados.');
      falar(s, 'Um pouquinho de potência (uns 15%) e o Sabiá anda. Para frear, segure FREIO.');
    }
    const kt = info.velocidadeSolo;
    const r = naRota(av.p.x, av.p.z);
    const seg = r.s;
    const [c1, c2, c3] = CURVAS_TAXI;
    if (kt > 1) { m.maxKt = Math.max(m.maxKt, kt); m.maxD = Math.max(m.maxD, r.d); }
    m.avisoRapido -= ctx.dt;
    if (kt > 17 && m.avisoRapido <= 0) { m.avisoRapido = 8; falar(s, 'Devagar! Tire a potência e use o freio: no chão, no máximo 20 nós.'); }
    if (kt > 2) marcar(L, 'andar', s, 'Isso! Agora siga a linha. Lá na frente, ela faz uma curva larga para a esquerda.');
    if (seg > c1.fim - 4) marcar(L, 'norte', s, 'Boa curva! Siga em frente até a pista de táxi e vire à esquerda de novo.');
    if (seg > c2.fim + 5) marcar(L, 'taxi', s, 'Agora é uma reta comprida. No fim dela, vire à direita, para a pista.');
    if (seg > c3.fim - 4) marcar(L, 'ligacao', s, 'Olhe as faixas amarelas lá na frente: pare antes delas!');
    // antes da primeira e da última curva, lembra de chegar devagar
    for (const [k, c] of [[1, c1], [3, c3]]) {
      if (seg > c.ini - 32 && seg < c.ini && kt > 9 && !m[`curva${k}`]) { m[`curva${k}`] = 1; falar(s, 'Curva chegando! Tire a potência, deixe em uns 8 nós e vire aos poucos, junto com a linha.'); }
    }
    if (r.d > 25) { falhar(L, s, 'Saiu da linha!', 'O Sabiá saiu de perto da linha amarela. No chão, ande devagar e vire com o leme.', critTaxi(m, false)); return; }
    // passou do ponto de espera e entrou na pista
    if (Math.abs(av.p.x - ESPERA.x) < 30 && av.p.z < 15) { falhar(L, s, 'Entrou na pista!', 'Passou do ponto de espera sem autorização. As faixas amarelas são o lugar de parar!', critTaxi(m, false)); return; }
    if (feito(L, 'ligacao') && kt < 0.6 && !av.pane) {
      m.parado += ctx.dt;
      if (m.parado > 1) {
        marcar(L, 'parar', s);
        const naMarca = av.p.z >= 40.5 && av.p.z <= 58;
        const crit = critTaxi(m, naMarca, av.p.z);
        falar(s, naMarca ? 'Parou certinho no ponto de espera! 👏' : av.p.z < 40.5 ? 'Parou, mas passou das faixas: o nariz ficou em cima da marca.' : 'Parou um pouco antes: dava para chegar mais perto das faixas.');
        terminar(L, s, { estrelas: contar(crit), criterios: crit });
      }
    } else m.parado = 0;
  },

  // 3. Primeira decolagem
  3(L, ctx, s) {
    const { av, info, cmd } = ctx;
    const m = L.m;
    if (L.fase === 'inicio') {
      L.fase = 'corrida'; Object.assign(m, { rotacao: null, maxDesvio: 0, maxRumo: 0, estolou: false, avisos: {} });
      falar(s, 'Lição 3: a primeira decolagem! Estamos alinhados na cabeceira da pista 09.');
      falar(s, 'Ponha a potência toda (100%) e deixe o Sabiá correr bem no meio da pista.');
      s.push({ torre: 'Sabiá, vento calmo, livre decolagem pista 09.' });
    }
    if (cmd.potencia >= 0.95) marcar(L, 'potencia', s, 'Isso, motor cheio! Olho no velocímetro…');
    if (av.estol || info.estol) m.estolou = true;
    if (av.noChao && !av.decolou) {
      const pos = mundo.naPista(AP, av.p.x, av.p.z);
      if (info.velocidade > 20) m.maxDesvio = Math.max(m.maxDesvio, Math.abs(pos.desvio));
      if (Math.abs(pos.desvio) > 16) { falhar(L, s, 'Saiu da pista!', 'O Sabiá saiu da pista na corrida. Use o leme (ou o manche para os lados) para ficar no meio.', critDecolagem(m)); return; }
      if (info.velocidade > 40 && !m.avisos.v40) { m.avisos.v40 = true; falar(s, 'Quase lá… quando chegar a 55 nós, puxe o manche de leve.'); }
      if (info.velocidade > 52 && !m.avisos.v52) { m.avisos.v52 = true; falar(s, 'Agora! Puxe de leve: o nariz sobe um pouco.'); }
    }
    // a rotação: a roda do nariz sai do chão com as outras ainda nele
    if (m.rotacao === null && info.velocidade > 30 && !av.rodas[0] && (av.rodas[1] || av.rodas[2])) m.rotacao = info.velocidade;
    if (!av.noChao) {
      if (m.rotacao === null) m.rotacao = info.velocidade;
      marcar(L, 'rodar', s, 'Decolamos! 🎉 Nariz um pouco acima do horizonte, a uns 65 a 75 nós.');
      m.maxRumo = Math.max(m.maxRumo, Math.abs(difAng(info.rumo, 90)));
      if (info.altitude > E_PES + 250 && !m.avisos.flaps && cmd.flaps > 0) { m.avisos.flaps = true; falar(s, 'Pode recolher os flaps: FLAPS em 0°.'); }
    }
    if (m.estolou && !av.noChao) { falhar(L, s, 'Estolou!', 'O nariz subiu demais e o Sabiá perdeu a sustentação. Na subida, nariz só um pouco acima do horizonte!', critDecolagem(m)); return; }
    if (info.altitude >= E_PES + 500 && !av.noChao) {
      marcar(L, 'subir', s);
      const crit = critDecolagem(m);
      if (crit[1][1]) marcar(L, 'reta', s);
      falar(s, '500 pés! Primeira decolagem feita. 👏');
      terminar(L, s, { estrelas: contar(crit), criterios: crit });
    }
    if (L.t > 180) falhar(L, s, 'O tempo acabou', 'Ponha a potência toda e decole antes do fim da pista!', critDecolagem(m));
  },

  // 4. Subir e nivelar
  4(L, ctx, s) {
    const { info } = ctx;
    const m = L.m;
    const alvo = 3000;
    if (L.fase === 'inicio') {
      L.fase = 'subir'; Object.assign(m, { naFaixa: 0, vMin: Infinity, vMax: -Infinity, maxDev: 0, avisoSaiu: 0 });
      falar(s, 'Lição 4: estamos a 2.000 pés, sobre o mar. O alvo é 3.000 pés.');
      falar(s, 'Potência toda e nariz um pouco para cima. Olhe o altímetro subindo!');
    }
    const alt = info.altitude;
    if (alt > alvo - 200) marcar(L, 'subir', s, 'Chegando! Baixe o nariz até o horizonte e reduza a potência para uns 65%.');
    const dev = alt - alvo;
    if (Math.abs(dev) <= 100) {
      if (m.naFaixa === 0) { m.vMin = Infinity; m.vMax = -Infinity; m.maxDev = 0; }
      m.naFaixa += ctx.dt;
      m.vMin = Math.min(m.vMin, info.velocidade); m.vMax = Math.max(m.vMax, info.velocidade); m.maxDev = Math.max(m.maxDev, Math.abs(dev));
      if (m.naFaixa > 3 && Math.abs(info.vs) < 300) marcar(L, 'nivelar', s, 'Nivelado! Segure assim: olho no altímetro.');
      textoMeta(L, 'manter', `Fique em 3.000 pés por 20 s (${Math.min(20, Math.floor(m.naFaixa))} de 20)`);
      if (m.naFaixa >= 20) {
        marcar(L, 'manter', s);
        const crit = [['Ficou 20 s entre 2.900 e 3.100 pés', true], ['Velocidade estável', m.vMax - m.vMin <= 8, `${fmt(m.vMin)} a ${fmt(m.vMax)} nós`], ['Bem no alvo (até 50 pés)', m.maxDev <= 50, `${fmt(m.maxDev)} pés`]];
        falar(s, 'Muito bem! Subir e nivelar é o que mais se faz num voo.');
        terminar(L, s, { estrelas: contar(crit), criterios: crit });
      }
    } else {
      if (m.naFaixa > 3 && m.avisoSaiu <= 0) { m.avisoSaiu = 6; falar(s, dev > 0 ? 'Subiu demais! Nariz um pouquinho para baixo, menos potência.' : 'Desceu demais! Nariz um pouquinho para cima.'); }
      m.naFaixa = 0;
      textoMeta(L, 'manter', 'Fique em 3.000 pés por 20 s');
    }
    m.avisoSaiu -= ctx.dt;
    if (alt < 800) falhar(L, s, 'Baixo demais!', 'O Sabiá desceu muito. Para subir: potência toda e nariz um pouco para cima.');
    else if (L.t > 300) falhar(L, s, 'O tempo acabou', 'Tente subir com a potência toda e o nariz uns 8° acima do horizonte.');
  },

  // 5. Curvas coordenadas
  5(L, ctx, s) {
    const { info } = ctx;
    const m = L.m;
    if (L.fase === 'inicio') {
      L.fase = 'esquerda'; Object.assign(m, { alt0: info.altitude, rumoAnt: info.rumo, giro: 0, tCurva: 0, tBoa: 0, somaBola: 0, maxDev: 0, nivel: 0, avisoInc: 0, avisoAlt: 0 });
      falar(s, 'Lição 5: curvas! Estamos a 2.500 pés. Mantenha essa altitude nas curvas.');
      falar(s, 'Incline o manche para a esquerda até uns 25° (olhe o horizonte artificial) e segure.');
      falar(s, 'Na curva, puxe um pouquinho o manche para não descer.');
      falar(s, 'A bolinha do coordenador precisa ficar no meio. No Fácil e no Médio, o leme automático ajuda; no Realista, use os botões de LEME.');
    }
    const d = difAng(info.rumo, m.rumoAnt); m.rumoAnt = info.rumo;
    const inc = Math.abs(info.inclinacao);
    const dev = Math.abs(info.altitude - m.alt0);
    m.maxDev = Math.max(m.maxDev, dev);
    m.avisoInc -= ctx.dt; m.avisoAlt -= ctx.dt;
    if (inc > 45 && m.avisoInc <= 0) { m.avisoInc = 8; falar(s, 'Inclinou demais! Volte para uns 25°.'); }
    if (dev > 120 && m.avisoAlt <= 0) { m.avisoAlt = 8; falar(s, info.altitude > m.alt0 ? 'Está subindo: alivie o manche.' : 'Está descendo: puxe um pouquinho mais.'); }
    if (inc > 8) { m.tCurva += ctx.dt; if (inc >= 15 && inc <= 35) m.tBoa += ctx.dt; m.somaBola += Math.abs(info.bola) * ctx.dt; }
    if (L.fase === 'esquerda') {
      m.giro += d;
      textoMeta(L, 'esquerda', `Curva de 180° para a esquerda (${Math.min(180, Math.max(0, Math.round(-m.giro)))}°)`);
      if (m.giro <= -165) { L.fase = 'nivelar1'; marcar(L, 'esquerda', s, 'Meia-volta! Agora nivele as asas: manche para o meio.'); }
    } else if (L.fase === 'nivelar1' || L.fase === 'nivelar2') {
      m.nivel = inc < 7 ? m.nivel + ctx.dt : 0;
      if (m.nivel > 1.2) {
        if (L.fase === 'nivelar1') {
          L.fase = 'direita'; m.giro = 0;
          marcar(L, 'nivelar1', s, 'Isso! Agora a mesma coisa para a direita: incline uns 25° e segure.');
        } else {
          marcar(L, 'nivelar2', s);
          const crit = critCurvas(m);
          falar(s, 'Duas curvas coordenadas! Você já sabe virar o Sabiá. 👏');
          terminar(L, s, { estrelas: contar(crit), criterios: crit });
          return;
        }
      }
    } else if (L.fase === 'direita') {
      m.giro += d;
      textoMeta(L, 'direita', `Curva de 180° para a direita (${Math.min(180, Math.max(0, Math.round(m.giro)))}°)`);
      if (m.giro >= 165) { L.fase = 'nivelar2'; marcar(L, 'direita', s, 'Meia-volta de novo! Nivele as asas.'); }
    }
    if (info.altitude < 1000) falhar(L, s, 'Baixo demais!', 'Nas curvas o avião tende a descer: puxe um pouquinho o manche enquanto estiver inclinado.', critCurvas(m));
    else if (L.t > 300) falhar(L, s, 'O tempo acabou', 'Incline uns 25° e segure o manche até dar a meia-volta.', critCurvas(m));
  },

  // 6. Estol e recuperação
  6(L, ctx, s) {
    const { av, info, cmd } = ctx;
    const m = L.m;
    if (L.fase === 'inicio') {
      L.fase = 'reduzir'; Object.assign(m, { altAlarme: null, minAlt: Infinity, tAlarme: 0, tRec: null, semEstol: 0 });
      falar(s, 'Lição 6: o estol. Estamos bem alto (3.000 pés), sobre o mar, para treinar com segurança.');
      falar(s, 'Atenção: nesta lição a proteção contra estol fica DESLIGADA, mesmo no Fácil.');
      falar(s, 'Primeiro, tire toda a potência (0%).');
    }
    if (L.fase === 'reduzir' && cmd.potencia <= 0.1) {
      L.fase = 'puxar';
      marcar(L, 'reduzir', s, 'Agora puxe o manche devagar e segure: o nariz sobe e a velocidade cai…');
      falar(s, 'Quando a asa não aguenta mais, toca o alarme de estol. Escute!');
    }
    if (L.fase === 'puxar' && av.estol) {
      L.fase = 'recuperar'; m.altAlarme = info.altitude; m.minAlt = info.altitude; m.tAlarme = L.t;
      marcar(L, 'puxar', s, 'Esse é o alarme de estol! 🔊 Agora: nariz para baixo e potência toda!');
    }
    if (L.fase === 'recuperar' || L.fase === 'nivelar') {
      m.minAlt = Math.min(m.minAlt, info.altitude);
      m.semEstol = av.estol ? 0 : m.semEstol + ctx.dt;
      if (L.fase === 'recuperar' && m.semEstol > 0.5 && cmd.potencia >= 0.85) { L.fase = 'nivelar'; marcar(L, 'recuperar', s, 'Isso! A asa voltou a sustentar. Agora puxe de leve para voltar ao voo nivelado.'); }
      if (L.fase === 'nivelar' && m.semEstol > 1 && info.velocidade > 58 && info.vs > -200 && cmd.potencia >= 0.6) {
        m.tRec = L.t - m.tAlarme;
        marcar(L, 'nivelado', s);
        const crit = critEstol(m);
        falar(s, `Recuperado! Você perdeu ${fmt(Math.max(0, m.altAlarme - m.minAlt))} pés. Agora você sabe o que fazer se o alarme tocar.`);
        terminar(L, s, { estrelas: contar(crit), criterios: crit });
        return;
      }
    }
    if (info.altitude < 1200) falhar(L, s, 'Baixo demais!', 'Para sair do estol: nariz para baixo logo que o alarme tocar, potência toda e depois puxe devagar.', critEstol(m));
    else if (L.t > 240) falhar(L, s, 'O tempo acabou', 'Tire a potência e puxe o manche devagar até o alarme tocar.', critEstol(m));
  },

  // 7. Circuito de tráfego
  7(L, ctx, s) {
    const { av, info } = ctx;
    const m = L.m;
    if (L.fase === 'inicio') {
      L.fase = 'circuito'; Object.assign(m, { k: 0, passou: AROS.map(() => null), maxDevVento: 0, naVento: false, final: null, rel: AROS.map(() => null) });
      falar(s, 'Lição 7: o circuito de tráfego, a volta em retângulo em torno da pista.');
      falar(s, 'Decole e passe pelos aros amarelos: eles mostram o caminho no céu.');
      falar(s, 'Todas as curvas são para a DIREITA. Na perna do vento, fique a 800 pés.');
      s.push({ torre: 'Sabiá, circuito pela direita, livre decolagem pista 09.' });
    }
    if (ctx.eventos.some((e) => e.tipo === 'toque') && av.decolou) { falhar(L, s, 'Pousou cedo!', 'Hoje não é para pousar: dê a volta na pista pelos aros e termine na final.', critCircuito(m)); return; }
    // cruzou o plano de algum aro (o atual ou um dos próximos)?
    for (let j = m.k; j < AROS.length; j++) {
      const r = relativoAoAro(AROS[j], av.p);
      const antes = m.rel[j];
      m.rel[j] = r;
      if (antes && antes.ao < 0 && r.ao >= 0 && Math.abs(r.lado) < 600 && Math.abs(r.alto) < 400) {
        const bom = Math.abs(r.lado) <= TOL_ARO.lado && Math.abs(r.alto) <= TOL_ARO.alto;
        for (let k = m.k; k < j; k++) if (m.passou[k] === null) m.passou[k] = false;
        m.passou[j] = bom;
        m.k = j + 1; L.versao++;
        s.push({ aro: j, bom });
        const a = AROS[j];
        if (j === 0) marcar(L, 'subida', s, bom ? 'Aro 1! Continue subindo e, a uns 500 pés, faça a curva à direita.' : 'Passou perto do aro 1. Agora curva à direita, para o próximo.');
        if (j === 1) marcar(L, 'traves', s, 'Perna de través! Mais uma curva à direita e você está na perna do vento.');
        if (j === 2) { m.naVento = true; falar(s, 'Perna do vento: a pista fica do seu lado direito. Segure 800 pés.'); }
        if (j === 3) { m.naVento = false; marcar(L, 'vento', s, 'Passando a cabeceira: reduza um pouco a potência e faça a curva à direita para a base.'); }
        if (j === 4) marcar(L, 'base', s, 'Perna base! Última curva à direita: alinhe com a pista.');
        if (j === 5) {
          m.final = { lado: r.lado, rumo: difAng(info.rumo, 90) };
          if (Math.abs(r.lado) <= 40 && Math.abs(m.final.rumo) <= 10) marcar(L, 'final', s);
          const crit = critCircuito(m);
          falar(s, 'Na final, alinhado com a pista! Circuito completo. 👏');
          terminar(L, s, { estrelas: contar(crit), criterios: crit });
          return;
        }
        if (!bom) falar(s, Math.abs(r.alto) > TOL_ARO.alto ? (r.alto > 0 ? 'Passou alto demais desse aro.' : 'Passou baixo demais desse aro.') : 'Passou do lado do aro.');
        void a;
        break;
      }
    }
    if (m.naVento) m.maxDevVento = Math.max(m.maxDevVento, Math.abs(info.altitude - ALTURA_CIRCUITO));
    if (!av.noChao && info.alturaSolo < 150 && av.decolou && m.k >= 2) falhar(L, s, 'Baixo demais!', 'No circuito, fique alto: 800 pés na perna do vento.', critCircuito(m));
    else if (L.t > 480) falhar(L, s, 'O tempo acabou', 'Siga os aros: depois de cada um, olhe onde está o próximo (a seta amarela na fita do alto).', critCircuito(m));
  },

  // 8, 10 e 11. Pousos
  8: (L, ctx, s) => pouso(L, ctx, s, 'normal'),
  10: (L, ctx, s) => pouso(L, ctx, s, 'cruzado'),
  11: (L, ctx, s) => pouso(L, ctx, s, 'noite'),

  // 9. Arremeter
  9(L, ctx, s) {
    const { av, info, cmd } = ctx;
    const m = L.m;
    if (L.fase === 'inicio') {
      L.fase = 'aproximar'; Object.assign(m, { tAviso: null, tPot: null, minAgl: Infinity, flapsAnt: cmd.flaps, tFlaps: -10, aosPoucos: true });
      falar(s, 'Lição 9: vamos aproximar para pousar na pista 09, como na lição 8.');
      falar(s, 'Mas fique atento ao rádio: um bom piloto está sempre pronto para arremeter!');
      s.push({ torre: 'Sabiá, continue a aproximação para a pista 09.' });
    }
    const agl = info.altitude - E_PES;
    if (ctx.eventos.some((e) => e.tipo === 'toque')) { falhar(L, s, 'Pousou na pista ocupada!', 'Quando a torre manda arremeter, não pode pousar: potência toda, nariz para cima e suba de novo!', critArremeter(m)); return; }
    if (Math.hypot(av.p.x - CAMINHAO.x, av.p.z - CAMINHAO.z) < 25 && av.p.y - E < CAMINHAO.alto + 3) { falhar(L, s, 'Quase bateu no caminhão!', 'A pista estava ocupada: era para arremeter.', critArremeter(m)); return; }
    if (L.fase === 'aproximar') {
      if (agl < 300 || av.p.x > -1850) {
        L.fase = 'arremeter'; m.tAviso = L.t; m.minAgl = agl;
        marcar(L, 'aproximar', s);
        s.push({ torre: 'Sabiá, ARREMETA! Pista ocupada por um caminhão!' });
        falar(s, 'Arremeter! Potência toda e nariz para cima, agora!');
        falar(s, 'Depois que estiver subindo, recolha os flaps um passo de cada vez (30 → 20 → 10 → 0).');
      }
      return;
    }
    m.minAgl = Math.min(m.minAgl, agl);
    if (cmd.potencia >= 0.9 && m.tPot === null) { m.tPot = L.t - m.tAviso; marcar(L, 'potencia', s, 'Isso, motor cheio!'); }
    if (info.vs > 300 && feito(L, 'potencia')) marcar(L, 'subir', s, 'Subindo! Agora recolha os flaps aos poucos.');
    // flaps: um passo de cada vez, com pelo menos 1,5 s entre eles
    if (cmd.flaps < m.flapsAnt) {
      if (m.flapsAnt - cmd.flaps > 1 || L.t - m.tFlaps < 1.5) { m.aosPoucos = false; falar(s, 'Opa, flaps rápido demais! Um passo de cada vez, senão o avião afunda.'); }
      m.tFlaps = L.t;
    }
    m.flapsAnt = cmd.flaps;
    if (cmd.flaps === 0 && feito(L, 'subir')) marcar(L, 'flaps', s, 'Flaps recolhidos!');
    if (agl >= 500 && (cmd.flaps === 0 || agl >= 900) && info.vs > 0) {
      marcar(L, 'altura', s);
      const crit = critArremeter(m, cmd.flaps === 0);
      falar(s, 'Arremetida perfeita! A pista estava ocupada e você agiu certinho. 👏');
      terminar(L, s, { estrelas: contar(crit), criterios: crit });
      return;
    }
    if (L.t - m.tAviso > 120) falhar(L, s, 'O tempo acabou', 'Arremeter: potência toda, nariz para cima e suba até passar de 500 pés.', critArremeter(m));
  },

  // 12. Pane no motor
  12(L, ctx, s) {
    const { av, info } = ctx;
    const m = L.m;
    if (L.fase === 'inicio') {
      L.fase = 'voando'; Object.assign(m, { tPlaneio: 0, tBom: 0, nota: null, toque: null, parado: 0, avisoVel: 0 });
      falar(s, 'Lição 12: um voo tranquilo a 2.500 pés, perto da Ilha Azul…');
    }
    if (L.fase === 'voando' && L.t >= 5) {
      L.fase = 'planando'; av.motorParado = true; L.versao++;
      s.push({ pane: 'motor' });
      falar(s, 'Ih! O motor parou! 😮 Calma: o Sabiá plana como um planador.');
      falar(s, 'Baixe o nariz e segure uns 65 nós: é a melhor velocidade de planeio.');
      falar(s, 'O círculo no minimapa mostra até onde dá para chegar. A pista da Ilha Azul está dentro!');
      falar(s, 'Aponte para a pista (09 ou 27). Flaps só quando tiver certeza de que chega.');
      s.push({ torre: 'Sabiá, entendido, pane no motor. Pista 09 e 27 livres para você!' });
    }
    if (L.fase !== 'planando' && L.fase !== 'rolando') return;
    const pista = mundo.naPista(AP, av.p.x, av.p.z);
    const dPista = Math.hypot(av.p.x - AP.pista.x, av.p.z - AP.pista.z);
    if (!av.noChao && info.alturaSolo > 200) {
      m.tPlaneio += ctx.dt;
      if (info.velocidade >= 58 && info.velocidade <= 74) m.tBom += ctx.dt;
      m.avisoVel -= ctx.dt;
      if (m.tPlaneio > 6 && m.avisoVel <= 0 && (info.velocidade < 55 || info.velocidade > 80)) { m.avisoVel = 8; falar(s, info.velocidade < 55 ? 'Devagar demais! Baixe o nariz: 65 nós.' : 'Rápido demais: levante um pouco o nariz, 65 nós.'); }
    }
    if (m.tPlaneio > 3 && Math.abs(info.velocidade - 65) < 8) marcar(L, 'planar', s, 'Isso, 65 nós! Agora olhe para onde está a pista.');
    const rumoPista = mundo.rumoAte(av.p, AP.pista);
    if (feito(L, 'planar') && (Math.abs(difAng(info.rumo, rumoPista)) < 25 || dPista < 900)) marcar(L, 'escolher', s, 'Indo para a pista! Chegue alto: é melhor sobrar altura que faltar.');
    for (const ev of ctx.eventos) {
      if (ev.tipo === 'toque' && !m.toque) {
        const pos = mundo.naPista(AP, ev.x, ev.z);
        m.toque = ev;
        m.nota = V.notaDoPouso({ vs: ev.vs, desvio: pos.desvio, naPista: pos.naPista, inclinacao: ev.inclinacao });
        L.fase = 'rolando';
        marcar(L, 'tocar', s, pos.naPista ? 'Pousou na pista sem motor! Segure o FREIO.' : 'Pousou fora da pista, mas inteirinho! Segure o FREIO.');
      }
    }
    if (L.fase === 'rolando' && av.noChao && info.velocidadeSolo < 3) {
      m.parado += ctx.dt;
      if (m.parado > 0.5) {
        marcar(L, 'parar', s);
        const crit = critPane(m);
        const naPista = m.nota.naPista;
        const est = !naPista ? 1 : 2 + (crit[0][1] && crit[2][1] ? 1 : 0);
        falar(s, naPista ? 'Pouso sem motor na pista: isso é coisa de piloto de verdade! 👏' : 'Num campo, sem motor e sem bater: muito bem! Na pista seria ainda melhor.');
        terminar(L, s, { estrelas: est, criterios: crit });
      }
    }
    void pista;
    if (L.t > 420) falhar(L, s, 'O tempo acabou', 'Sem motor o Sabiá sempre desce: aponte para a pista e segure 65 nós.', critPane(m));
  },
};

// ---------- Critérios ----------
function critTaxi(m, naMarca, z = null) {
  return [
    ['Perto da linha amarela', m.maxD <= 10, `até ${fmt(m.maxD)} m dela`],
    ['Devagar (até 20 nós)', m.maxKt <= 20.5, `máximo ${fmt(m.maxKt)} nós`],
    ['Parou na marca', naMarca, z === null ? '' : naMarca ? 'antes das faixas' : z < 40.5 ? 'passou das faixas' : 'longe das faixas'],
  ];
}
function critDecolagem(m) {
  const r = m.rotacao;
  return [
    ['Velocidade na rotação', r !== null && r >= 48 && r <= 63, r === null ? 'não rodou' : `${fmt(r)} nós`],
    ['Alinhado com a pista', m.maxDesvio <= 5 && m.maxRumo <= 12, `${fmt(m.maxDesvio)} m do centro`],
    ['Sem estolar', !m.estolou],
  ];
}
function critCurvas(m) {
  const boa = m.tCurva > 0 ? m.tBoa / m.tCurva : 0;
  const bola = m.tCurva > 0 ? m.somaBola / m.tCurva : 1;
  return [
    ['Inclinação de 20° a 30°', boa >= 0.6, `${Math.round(boa * 100)}% do tempo`],
    ['Altitude (±150 pés)', m.maxDev <= 150, `variou ${fmt(m.maxDev)} pés`],
    ['Bolinha no meio', bola <= 0.25],
  ];
}
function critEstol(m) {
  const perda = m.altAlarme === null ? null : Math.max(0, m.altAlarme - m.minAlt);
  return [
    ['Ouviu o alarme de estol', m.altAlarme !== null],
    ['Perdeu pouca altitude (até 300 pés)', perda !== null && perda <= 300, perda === null ? '' : `perdeu ${fmt(perda)} pés`],
    ['Recuperou rápido (até 10 s)', m.tRec !== null && m.tRec <= 10, m.tRec === null ? '' : `${Math.round(m.tRec)} s`],
  ];
}
function critCircuito(m) {
  const bons = m.passou.filter((p) => p === true).length;
  return [
    ['Passou pelos aros', bons >= 5, `${bons} de ${AROS.length}`],
    ['Perna do vento a 800 pés (±150)', m.passou[2] !== null && m.passou[3] !== null && m.maxDevVento <= 150, m.passou[3] !== null ? `variou ${fmt(m.maxDevVento)} pés` : ''],
    ['Alinhado na final', !!m.final && Math.abs(m.final.lado) <= 40 && Math.abs(m.final.rumo) <= 10, m.final ? `${fmt(Math.abs(m.final.lado))} m da linha` : ''],
  ];
}
function critArremeter(m, flapsZero = false) {
  return [
    ['Arremeteu logo (até 4 s)', m.tPot !== null && m.tPot <= 4, m.tPot === null ? '' : `${Math.round(m.tPot)} s`],
    ['Ficou acima de 150 pés', m.minAgl >= 150 && Number.isFinite(m.minAgl), Number.isFinite(m.minAgl) ? `mínimo ${fmt(Math.max(0, m.minAgl))} pés` : ''],
    ['Flaps aos poucos até 0°', m.aosPoucos && flapsZero],
  ];
}
function critPane(m) {
  const boa = m.tPlaneio > 0 ? m.tBom / m.tPlaneio : 0;
  const n = m.nota;
  return [
    ['Planou a 58–74 nós', boa >= 0.6, `${Math.round(boa * 100)}% do tempo`],
    ['Pousou na pista', !!n?.naPista],
    ['Toque suave', !!n && n.toque === 'suave', n ? `${fmt(n.fpm)} pés/min` : ''],
  ];
}
function critPouso(m, cruzado) {
  const n = m.nota; const kt = m.toque ? m.toque.velocidade * V.KT : null;
  const c = [
    ['Velocidade no toque', kt !== null && kt >= 42 && kt <= 66, kt === null ? '' : `${fmt(kt)} nós`],
    ['Centro da pista', !!n?.centralizado, n ? `${Math.abs(n.desvio).toFixed(0)} m do centro` : ''],
    ['Toque suave', !!n && n.toque === 'suave', n ? `${fmt(n.fpm)} pés/min` : ''],
  ];
  if (cruzado) {
    const r = m.toque ? Math.abs(difAng(m.toque.rumo, 90)) : null;
    c.push(['Nariz alinhado no toque', r !== null && r <= 6, r === null ? '' : `${Math.round(r)}° de lado`]);
  }
  return c;
}
const estrelasDoPouso = (crit, nota) => {
  let e = crit.length === 4 ? contar(crit) - 1 : contar(crit);
  if (nota?.toque === 'duro') e = Math.min(e, 1);
  return limitar(e, 1, 3);
};

// Pousos (8, 10 e 11): começa na final da 09, a 3,2 km e 1.000 pés.
function pouso(L, ctx, s, tipo) {
  const { av, info, cmd } = ctx;
  const m = L.m;
  const cruzado = tipo === 'cruzado';
  if (L.fase === 'inicio') {
    L.fase = 'final'; Object.assign(m, { alinhado: 0, papiBom: 0, avisoPapi: 6, toque: null, nota: null, parado: 0, caranguejo: 0, avisos: {} });
    if (tipo === 'normal') {
      falar(s, 'Lição 8: o primeiro pouso! Lá na frente está a pista 09.');
      falar(s, 'Mantenha o nariz apontado para a pista e desça devagar, a uns 60 a 65 nós.');
      falar(s, 'As 4 luzes do PAPI, à esquerda da pista, mostram a rampa: 2 brancas e 2 vermelhas = certo!');
      falar(s, 'Tudo branco: alto demais (menos potência). Tudo vermelho: baixo demais (mais potência).');
    } else if (cruzado) {
      falar(s, 'Lição 10: hoje o vento sopra do norte, de lado na pista. É vento cruzado!');
      falar(s, 'Se apontar o nariz direto para a pista, o vento empurra o Sabiá para o lado (para a direita).');
      falar(s, 'Faça o caranguejo: vire o nariz um pouco para o vento, para a esquerda, e o avião anda reto na linha da pista.');
      falar(s, 'Pertinho do chão, use o LEME para alinhar o nariz com a pista antes de encostar.');
    } else {
      falar(s, 'Lição 11: voo noturno! 🌙 Ache as luzes da pista lá na frente.');
      falar(s, 'Luzes brancas marcam as bordas da pista; as verdes, a cabeceira. As luzes de aproximação apontam o caminho.');
      falar(s, 'O PAPI funciona igual de noite: 2 brancas e 2 vermelhas. E o painel tem luz: confira velocidade e altura.');
    }
    s.push({ torre: `Sabiá, ${cruzado ? 'vento 360° 12 nós' : 'vento calmo'}, livre pouso pista 09.` });
  }
  const loc = mundo.paraLocal(AP, av.p.x, av.p.z);
  const rumoErr = difAng(info.rumo, 90);
  if (L.fase === 'final') {
    if (!av.noChao) {
      // alinhado: perto da linha da pista e voando na direção dela
      const trilha = Math.atan2(av.v.x, -av.v.z) / RAD;
      const alinhado = Math.abs(loc.lado) < 60 && Math.abs(difAng(trilha, 90)) < 10;
      m.alinhado = alinhado ? m.alinhado + ctx.dt : 0;
      if (m.alinhado > 2) marcar(L, 'alinhar', s, cruzado ? null : 'Alinhado com a pista!');
      // caranguejo: o nariz virado para o vento (para a esquerda) e a trilha reta na pista
      if (cruzado) {
        m.caranguejo = rumoErr < -3 && rumoErr > -22 && alinhado ? m.caranguejo + ctx.dt : 0;
        if (m.caranguejo > 2) { marcar(L, 'caranguejo', s, 'Isso é o caranguejo! O nariz aponta para o vento e o avião anda na linha da pista.'); marcar(L, 'alinhar', s); }
        if (info.alturaSolo < 120 && !m.avisos.leme) { m.avisos.leme = true; falar(s, 'Agora! Pise no LEME para a direita até o nariz apontar para a pista.'); }
        if (info.alturaSolo < 40 && Math.abs(rumoErr) < 5) marcar(L, 'leme', s);
      }
      const papi = V.papiParaAviao(av);
      if (papi && loc.ao < -300) {
        const brancas = papi.filter(Boolean).length;
        if (brancas === 2) { m.papiBom += ctx.dt; if (m.papiBom > 2) marcar(L, 'papi', s, tipo === 'normal' ? '2 brancas e 2 vermelhas: na rampa certinha!' : null); }
        m.avisoPapi -= ctx.dt;
        if (m.avisoPapi <= 0 && brancas !== 2 && info.alturaSolo > 80) { m.avisoPapi = 9; falar(s, brancas > 2 ? 'PAPI quase todo branco: está alto, tire um pouco de potência.' : 'PAPI vermelho: está baixo, ponha um pouco de potência.'); }
      }
      if (cmd.flaps >= 3) marcar(L, 'flaps', s);
      else if (loc.ao > -1700 && !m.avisos.flaps) { m.avisos.flaps = true; falar(s, 'Baixe os flaps até 30° (o botão FLAPS).'); }
      if (info.alturaSolo < 90 && !m.avisos.arredondar) { m.avisos.arredondar = true; falar(s, 'Quase lá: tire a potência e, pertinho do chão, puxe de leve para tocar suave.'); }
      if (loc.ao > AP.pista.comprimento / 2 - 50 && !av.noChao) { falhar(L, s, 'Passou da pista!', 'O Sabiá passou da pista sem pousar. Desça mais cedo: siga o PAPI.', critPouso(m, cruzado)); return; }
    }
    for (const ev of ctx.eventos) {
      if (ev.tipo !== 'toque') continue;
      const pos = mundo.naPista(AP, ev.x, ev.z);
      m.toque = ev;
      m.nota = V.notaDoPouso({ vs: ev.vs, desvio: pos.desvio, naPista: pos.naPista, inclinacao: ev.inclinacao });
      if (!pos.naPista) { falhar(L, s, 'Pousou fora da pista!', 'O Sabiá encostou fora da pista. Alinhe cedo e siga o PAPI até o chão.', critPouso(m, cruzado)); return; }
      L.fase = 'rolando';
      marcar(L, 'tocar', s, `Pousou! Toque ${m.nota.toque} (${fmt(m.nota.fpm)} pés/min). Segure o FREIO.`);
      if (cmd.flaps >= 3) marcar(L, 'flaps', s);
      break;
    }
  }
  if (L.fase === 'rolando') {
    if (!av.noChao && av.tempoNoAr > 3) { L.fase = 'final'; m.toque = null; m.nota = null; falar(s, 'Quicou e voltou a voar! Desça de novo devagar.'); return; }
    if (info.velocidadeSolo < 3) {
      m.parado += ctx.dt;
      if (m.parado > 0.5) {
        marcar(L, 'parar', s);
        const crit = critPouso(m, cruzado);
        falar(s, cruzado ? 'Pouso com vento cruzado: isso é difícil, e você conseguiu! 👏' : tipo === 'noite' ? 'Pouso noturno feito! As luzes da pista guiaram você. 🌙' : 'Primeiro pouso feito! Parabéns, piloto! 👏');
        terminar(L, s, { estrelas: estrelasDoPouso(crit, m.nota), criterios: crit });
      }
    } else m.parado = 0;
  }
  if (L.t > 360) falhar(L, s, 'O tempo acabou', 'Siga para a pista e pouse: potência baixa, flaps e o PAPI.', critPouso(m, cruzado));
}

// ---------- Para a tela ----------
// O alvo da fita de cima (o próximo aro, na lição 7).
export function alvoDaLicao(L, av) {
  if (L?.n === 7 && L.m.k !== undefined && L.m.k < AROS.length) {
    const a = AROS[L.m.k];
    return { rumo: mundo.rumoAte(av.p, a), d: Math.hypot(a.x - av.p.x, a.z - av.p.z), texto: `Aro ${L.m.k + 1}`, aro: L.m.k };
  }
  return null;
}
// A distância e o rumo do caminhão para o 3D não são precisos; aqui só a posição usada na física.
export const DADOS = { E, CAB09, MIRA09 };
// As ferramentas das lições, para as missões especiais (voo-missoes.js) funcionarem do mesmo jeito.
export const ferramentas = { falar, marcar, feito, textoMeta, terminar, falhar, contar };
