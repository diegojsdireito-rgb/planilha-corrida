// O mundo do Céu Aberto, sem 3D: o Arquipélago Azul (o relevo de todas as ilhas como uma função de
// altura que vale em qualquer ponto), os quatro aeroportos, as luzes PAPI, o rio, a lagoa, as
// estradas, a vila, onde ficam árvores e casas, os obstáculos e o tempo (nuvens, chuva, neblina e
// turbulência). A física e o desenho usam as mesmas funções, então o chão que o avião toca é o chão
// que aparece na tela.
// Coordenadas em metros: x para o leste, y para cima, z para o sul (o norte é -z).
// A origem fica no meio da pista 09/27 da Ilha Azul.

const RAD = Math.PI / 180;
const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const misturar = (a, b, t) => a + (b - a) * t;
const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);

// Ondulações suaves (somas de senos): sem tabelas, iguais em qualquer aparelho.
export function ondas(x, z) {
  return Math.sin(x * 0.0021 + 1.3) * Math.cos(z * 0.0017 - 0.4)
    + 0.5 * Math.sin(x * 0.0047 + z * 0.0039 + 2.1)
    + 0.25 * Math.sin(x * 0.011 - z * 0.009 + 0.7);
}

// Cristas e vales das montanhas: ruído em camadas em que as mais finas somem nas ladeiras, como faz a
// água quando esculpe a pedra (a conta conhecida como "erosão por derivada"). Vai de 0 a 1.
const casa = (i, j) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function cristas(x, z) {
  let px = x / 1050; let pz = z / 1050; let soma = 0; let amp = 0.56; let ix = 0; let iz = 0;
  for (let k = 0; k < 6; k++) {
    const i = Math.floor(px); const j = Math.floor(pz); const u = px - i; const v = pz - j;
    const a = u * u * u * (u * (u * 6 - 15) + 10); const b = v * v * v * (v * (v * 6 - 15) + 10);
    const da = 30 * u * u * (u * (u - 2) + 1); const db = 30 * v * v * (v * (v - 2) + 1);
    const n0 = casa(i, j); const kx = casa(i + 1, j) - n0; const kz = casa(i, j + 1) - n0; const kxz = casa(i + 1, j + 1) - n0 - kx - kz;
    const n = 2 * (n0 + kx * a + kz * b + kxz * a * b) - 1; const s = n < 0 ? -1 : 1;
    const crista = 1 - Math.sqrt(n * n + 0.004); // dobra o ruído: o meio vira a quina da serra
    ix += -s * 2 * da * (kx + kxz * b) * 0.55; iz += -s * 2 * db * (kz + kxz * a) * 0.55;
    soma += (amp * crista * crista) / (1 + 0.55 * (ix * ix + iz * iz));
    amp *= 0.52; const t = px * 1.62 - pz * 1.18 + 7.3; pz = px * 1.18 + pz * 1.62 + 3.1; px = t;
  }
  return soma;
}

// Sorteio com semente: as árvores nascem sempre nos mesmos lugares.
export function semente(s) {
  let a = s >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// O mapa inteiro: uns 40 × 25 km.
export const MAPA = { x0: -10500, x1: 29500, z0: -17500, z1: 7500, nome: 'Arquipélago Azul' };

// ---------- Aeroportos ----------
// Cada aeroporto descreve as suas coisas no referencial da pista: "ao" ao longo dela (no sentido do
// rumo) e "lado" para a direita de quem anda nesse rumo, em metros a partir do meio da pista.
// Retângulos são { a0, a1, l0, l1 }; prédios têm meia-largura (ma ao longo, ml de lado) e altura.
export const AEROPORTOS = [
  {
    id: 'ilha-azul', nome: 'Ilha Azul', curto: 'Ilha Azul', chegada: 'à Ilha Azul', radio: 'Torre Ilha Azul', descricao: 'pista grande de asfalto, com torre e hangar',
    elevacao: 10,
    pista: { x: 0, z: 0, comprimento: 900, largura: 23, rumo: 90, piso: 'asfalto' },
    papi: true, luzes: true,
    plano: { a0: -650, a1: 650, l0: -130, l1: 300, borda: 260 },
    caminhos: [
      { a0: -430, a1: 430, l0: 114, l1: 126 },
      { a0: -436, a1: -424, l0: 11.5, l1: 120 }, { a0: -6, a1: 6, l0: 11.5, l1: 120 }, { a0: 424, a1: 436, l0: 11.5, l1: 120 },
      { a0: -6, a1: 6, l0: 126, l1: 140 },
      { a0: -140, a1: 140, l0: 140, l1: 230 },
    ],
    faixas: [
      { a0: -402, a1: 402, l0: 119.8, l1: 120.2 },
      { a0: -430.2, a1: -429.8, l0: 13.5, l1: 92 }, { a0: -0.2, a1: 0.2, l0: 13.5, l1: 120 }, { a0: 429.8, a1: 430.2, l0: 13.5, l1: 92 },
      { a0: -80.2, a1: -79.8, l0: 190, l1: 222 }, { a0: -50.2, a1: -49.8, l0: 190, l1: 222 }, { a0: -20.2, a1: -19.8, l0: 190, l1: 222 }, { a0: 9.8, a1: 10.2, l0: 190, l1: 222 },
      // (as vagas param antes, para não cruzar com ela) a linha do pátio até o táxi (o caminho da lição de táxi) e o ponto de espera da 09:
      // duas faixas contínuas do lado do táxi e duas tracejadas do lado da pista
      { a0: -90, a1: -28, l0: 181.8, l1: 182.2 }, { a0: -0.2, a1: 0.2, l0: 148, l1: 154 },
      { a0: -436, a1: -424, l0: 37.3, l1: 37.7 }, { a0: -436, a1: -424, l0: 36.4, l1: 36.8 },
      ...[-436, -433.4, -430.8, -428.2, -425.6].flatMap((a) => [{ a0: a, a1: a + 1.6, l0: 35.3, l1: 35.7 }, { a0: a, a1: a + 1.6, l0: 34.4, l1: 34.8 }]),
    ],
    // as linhas amarelas viram em curva larga (28 m de raio), porque o avião não vira em canto vivo.
    // ca, cl: centro da curva; g0: de que ângulo sai (graus, 0 = leste, 90 = sul), sempre um quarto de volta
    curvas: [{ ca: -28, cl: 154, raio: 28, g0: 0 }, { ca: -28, cl: 148, raio: 28, g0: 270 }, { ca: -402, cl: 92, raio: 28, g0: 90 }, { ca: 402, cl: 92, raio: 28, g0: 0 }],
    // e o asfalto acompanha: o canto de dentro é arredondado (a, l: canto; ca, cl: centro da curva)
    cantos: [{ a: -6, l: 126, ca: -28, cl: 148 }, { a: -424, l: 114, ca: -402, cl: 92 }, { a: 424, l: 114, ca: 402, cl: 92 }],
    // placa vermelha do ponto de espera, do lado esquerdo de quem chega pelo táxi
    placas: [{ ao: -444, lado: 38.5, texto: '09-27' }],
    predios: [
      { tipo: 'torre', ao: 175, lado: 205, ma: 4, ml: 4, alto: 24 },
      { tipo: 'terminal', ao: 130, lado: 235, ma: 23, ml: 8, alto: 8 },
      { tipo: 'hangar', ao: -70, lado: 250, ma: 22, ml: 15, alto: 12 },
    ],
    biruta: { ao: -300, lado: -45 },
    estacionados: [{ ao: -60, lado: 200 }, { ao: -30, lado: 200 }],
    camera: { ao: 175, lado: 205, alto: 23 },
  },
  {
    id: 'serra', nome: 'Aeroporto da Serra', curto: 'Serra', chegada: 'ao Aeroporto da Serra', radio: 'Torre da Serra', descricao: 'pista curta num platô entre montanhas',
    elevacao: 388,
    pista: { x: 18000, z: -9200, comprimento: 600, largura: 18, rumo: 110, piso: 'asfalto' },
    papi: true, luzes: true,
    plano: { a0: -430, a1: 430, l0: -90, l1: 170, borda: 340 },
    caminhos: [
      { a0: -6, a1: 6, l0: 9, l1: 60 },
      { a0: -70, a1: 70, l0: 60, l1: 120 },
    ],
    faixas: [{ a0: -0.2, a1: 0.2, l0: 11, l1: 60 }, { a0: -40.2, a1: -39.8, l0: 75, l1: 112 }, { a0: 19.8, a1: 20.2, l0: 75, l1: 112 }],
    predios: [
      { tipo: 'torre-pequena', ao: 95, lado: 105, ma: 3, ml: 3, alto: 14 },
      { tipo: 'terminal-serra', ao: 40, lado: 140, ma: 16, ml: 7, alto: 7 },
      { tipo: 'hangar-pequeno', ao: -60, lado: 145, ma: 14, ml: 10, alto: 9 },
      { tipo: 'chale', ao: 150, lado: 155, ma: 5, ml: 4, alto: 7 },
    ],
    biruta: { ao: -200, lado: -32 },
    estacionados: [{ ao: -30, lado: 95 }],
    camera: { ao: 95, lado: 105, alto: 13 },
    montanha: true,
  },
  {
    id: 'fazenda', nome: 'Fazenda', curto: 'Fazenda', chegada: 'à Fazenda', radio: 'Rádio Fazenda', descricao: 'pista de terra e grama, com celeiro e vacas',
    elevacao: 19,
    pista: { x: 5300, z: -5900, comprimento: 650, largura: 20, rumo: 80, piso: 'terra' },
    papi: false, luzes: false,
    plano: { a0: -460, a1: 460, l0: -80, l1: 150, borda: 300 },
    caminhos: [{ a0: 120, a1: 200, l0: 10, l1: 120, piso: 'terra' }],
    faixas: [],
    predios: [
      { tipo: 'celeiro', ao: 170, lado: 150, ma: 14, ml: 10, alto: 13 },
      { tipo: 'silo', ao: 200, lado: 135, ma: 4, ml: 4, alto: 17 },
      { tipo: 'casa-fazenda', ao: 100, lado: 175, ma: 9, ml: 7, alto: 8 },
      { tipo: 'galpao-fazenda', ao: 235, lado: 175, ma: 12, ml: 8, alto: 7 },
    ],
    biruta: { ao: -260, lado: -30 },
    estacionados: [{ ao: 150, lado: 100 }],
    camera: { ao: 170, lado: 150, alto: 15 },
    // pasto com cerca, de um lado da pista, e plantações em faixas dos dois lados
    pasto: { a0: -300, a1: 40, l0: 70, l1: 260 },
    plantacoes: { a0: -700, a1: 700, l0: -520, l1: 560, folga: 60 },
  },
  {
    id: 'hidro', nome: 'Base de Hidroavião', curto: 'Hidrobase', chegada: 'à Base de Hidroavião', radio: 'Rádio Hidrobase', descricao: 'baía calma, com píer, boias e uma pista curta de terra',
    elevacao: 8,
    pista: { x: 19960, z: 420, comprimento: 520, largura: 16, rumo: 60, piso: 'terra' },
    papi: false, luzes: false,
    plano: { a0: -380, a1: 380, l0: -170, l1: 90, borda: 220 },
    caminhos: [{ a0: -40, a1: -28, l0: -150, l1: -8, piso: 'terra' }],
    faixas: [],
    predios: [
      { tipo: 'galpao-hidro', ao: -10, lado: -190, ma: 15, ml: 11, alto: 10 },
      { tipo: 'casinha-radio', ao: 40, lado: -175, ma: 4, ml: 4, alto: 6 },
    ],
    biruta: { ao: 150, lado: -30 },
    estacionados: [],
    camera: { ao: 40, lado: -175, alto: 9 },
    // a "pista d'água" na baía (para o hidroavião, que chega numa próxima versão), o píer e a rampa
    agua: { x: 19500, z: -560, comprimento: 900, largura: 60, rumo: 60 },
    pier: { x: 19620, z: -150, comprimento: 120, rumo: 330 },
    rampa: { x: 19760, z: -110, comprimento: 40, largura: 12, rumo: 330 },
  },
];
export const ILHA_AZUL = AEROPORTOS[0];
export const aeroporto = (id) => AEROPORTOS.find((a) => a.id === id) ?? ILHA_AZUL;

// Direção de um rumo (0 = norte, 90 = leste) no plano x/z.
export const direcao = (rumo) => ({ x: Math.sin(rumo * RAD), z: -Math.cos(rumo * RAD) });
// Do referencial da pista para o mundo e de volta.
export function paraMundo(ap, ao, lado, pista = ap.pista) {
  const d = direcao(pista.rumo);
  return { x: pista.x + d.x * ao - d.z * lado, z: pista.z + d.z * ao + d.x * lado };
}
export function paraLocal(ap, x, z, pista = ap.pista) {
  const d = direcao(pista.rumo);
  const dx = x - pista.x; const dz = z - pista.z;
  return { ao: dx * d.x + dz * d.z, lado: -dx * d.z + dz * d.x };
}
// O número de uma cabeceira é o rumo dividido por 10: 090 → "09", 270 → "27".
export const numeroPista = (rumo) => String(Math.round((((rumo % 360) + 360) % 360) / 10) || 36).padStart(2, '0');

// As duas cabeceiras: onde a pista começa para quem pousa em cada sentido.
export function cabeceiras(ap = ILHA_AZUL) {
  const p = ap.pista; const m = p.comprimento / 2;
  const a = paraMundo(ap, -m, 0); const b = paraMundo(ap, m, 0);
  const r2 = (p.rumo + 180) % 360;
  return [
    { nome: numeroPista(p.rumo), rumo: p.rumo, x: a.x, z: a.z, sentido: 1, ap: ap.id },
    { nome: numeroPista(r2), rumo: r2, x: b.x, z: b.z, sentido: -1, ap: ap.id },
  ];
}
export const nomePista = (ap) => cabeceiras(ap).map((c) => c.nome).join('/');

// PAPI: quatro luzes do lado esquerdo de quem pousa, a 300 m da cabeceira (menos numa pista curta).
// A mais perto da pista só fica branca acima de 3,5°; a mais de fora, acima de 2,5°. Na rampa certa
// (3°): duas brancas e duas vermelhas.
export const PAPI_ANGULOS = [2.5, 2.83, 3.17, 3.5]; // de fora para dentro
export function distanciaPapi(ap) { return Math.min(300, ap.pista.comprimento * 0.3); }
export function papis(ap = ILHA_AZUL) {
  if (!ap.papi) return [];
  const p = ap.pista; const m = p.comprimento / 2; const dp = distanciaPapi(ap);
  return cabeceiras(ap).map((c) => {
    const s = c.sentido;
    const ao = -s * m + s * dp;
    const meio = paraMundo(ap, ao, 0);
    const luzes = PAPI_ANGULOS.map((ang, k) => { const w = paraMundo(ap, ao, -s * (p.largura / 2 + 9 + (3 - k) * 9)); return { x: w.x, z: w.z, y: ap.elevacao + 0.6, angulo: ang }; });
    return { pista: c.nome, rumo: c.rumo, x: meio.x, z: meio.z, luzes, ap: ap.id };
  });
}

// Cor de cada luz (de fora para dentro) vista de um ponto: true = branca, false = vermelha.
export function luzesPapi(papi, olho) {
  return papi.luzes.map((l) => {
    const dist = Math.hypot(olho.x - l.x, olho.z - l.z);
    const ang = (Math.atan2(olho.y - l.y, Math.max(1, dist)) * 180) / Math.PI;
    return ang > l.angulo;
  });
}

// O aeroporto mais perto de um ponto, e a distância até o meio da pista.
export function aeroportoMaisPerto(x, z) {
  let melhor = ILHA_AZUL; let dmin = Infinity;
  for (const ap of AEROPORTOS) { const d = Math.hypot(x - ap.pista.x, z - ap.pista.z); if (d < dmin) { dmin = d; melhor = ap; } }
  return { ap: melhor, d: dmin };
}

// Rumo (0 a 360) de um ponto a outro.
export function rumoAte(de, para) {
  const r = Math.atan2(para.x - de.x, -(para.z - de.z)) / RAD;
  return (r + 360) % 360;
}

// ---------- Ilhas ----------
// Cada ilha é uma elipse com a borda ondulada, praia, colinas e morros. A Ilha Azul tem duas partes
// (o sul, com o aeroporto, e o norte, com o Pico do Condor e a fazenda) que se juntam numa só.
export const ILHAS = [
  {
    id: 'azul', nome: 'Ilha Azul', cx: 800, cz: -900, rx: 4000, rz: 2900, fase: 0.7, colinas: 22,
    morros: [
      { x: 2700, z: -2350, h: 520, r: 900, nome: 'Pico do Sabiá' },
      { x: 1100, z: -2950, h: 380, r: 720 },
      { x: 3900, z: -1300, h: 250, r: 620 },
      { x: -1500, z: -2400, h: 210, r: 700 },
      { x: 1900, z: -1500, h: 140, r: 500 },
    ],
  },
  {
    id: 'azul-norte', nome: 'Ilha Azul', cx: 3400, cz: -7400, rx: 5000, rz: 4300, fase: 1.9, colinas: 26,
    morros: [
      { x: 2000, z: -8900, h: 1380, r: 1500, nome: 'Pico do Condor' },
      { x: 3900, z: -10200, h: 640, r: 1000 },
      { x: 200, z: -7400, h: 380, r: 900 },
      { x: 6600, z: -8900, h: 470, r: 1000 },
      { x: 600, z: -5000, h: 160, r: 800 },
    ],
  },
  {
    id: 'serra', nome: 'Ilha da Serra', cx: 19300, cz: -8300, rx: 5200, rz: 4300, fase: 3.3, colinas: 30,
    morros: [
      { x: 18000, z: -9200, h: 372, r: 2700, plato: true },
      { x: 18600, z: -10900, h: 520, r: 950, nome: 'Serra Alta' },
      { x: 17300, z: -7600, h: 430, r: 850 },
      { x: 21600, z: -9900, h: 420, r: 1100 },
      { x: 21200, z: -6600, h: 330, r: 950 },
      { x: 16100, z: -10200, h: 260, r: 800 },
    ],
  },
  {
    id: 'baia', nome: 'Ilha da Baía', cx: 20000, cz: 700, rx: 1900, rz: 1400, fase: 5.1, colinas: 14,
    morros: [{ x: 20700, z: 1350, h: 110, r: 520 }],
  },
  { id: 'gaivotas', nome: 'Ilhota das Gaivotas', cx: 11200, cz: -1200, rx: 700, rz: 480, fase: 2.6, colinas: 10, morros: [{ x: 11250, z: -1250, h: 45, r: 300 }] },
  { id: 'rochedo', nome: 'Rochedo do Oeste', cx: -7200, cz: -6800, rx: 900, rz: 650, fase: 4.4, colinas: 12, morros: [{ x: -7200, z: -6850, h: 150, r: 420 }] },
];

// Baías: o mar entra na ilha (a da base de hidroavião, calma e protegida).
export const BAIAS = [{ x: 19620, z: -720, r: 720, fundo: -8, nome: 'Baía Mansa' }];

const FUNDO = -60;

function alturaDaIlha(I, x, z) {
  const dx = (x - I.cx) / I.rx; const dz = (z - I.cz) / I.rz;
  const d = Math.hypot(dx, dz);
  if (d > 1.6) return FUNDO;
  const th = Math.atan2(dz, dx);
  const borda = 1 + 0.1 * Math.sin(3 * th + I.fase) + 0.06 * Math.sin(5 * th + 2 * I.fase) + 0.03 * Math.sin(11 * th + 1);
  const r = d / borda;
  if (r >= 1) return Math.max(FUNDO, -1 - 55 * suave(1, 1.3, r));
  const dentro = suave(1, 0.8, r); // 0 na praia, 1 no meio da ilha
  let massa = 0;
  let h = misturar(-1, 1.4, suave(1, 0.965, r)) + dentro * (6 + I.colinas * (0.5 + 0.5 * ondas(x, z) / 1.75));
  for (const m of I.morros) {
    const q = Math.hypot(x - m.x, z - m.z) / m.r;
    if (q < 2.4) {
      const parte = m.h * Math.exp(-q * q * 2.2);
      h += dentro * parte * (1 + (m.plato ? 0.04 : 0.14) * ondas(x * 2.3 + 500, z * 2.3));
      if (!m.plato) massa += parte;
    }
  }
  // quanto maior a montanha, mais fundos os vales que descem dela; as colinas baixas continuam lisas
  if (massa > 45) h += dentro * massa * 1.15 * suave(45, 260, massa) * (cristas(x + 370, z - 910) - 0.5);
  return h;
}

// Distância de um ponto a um retângulo alinhado (0 dentro dele).
const distRet = (x, z, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
const dentroRet = (a, l, r, folga = 0) => a >= r.a0 - folga && a <= r.a1 + folga && l >= r.l0 - folga && l <= r.l1 + folga;

// ---------- Água doce: o rio e a lagoa ----------
// O rio desce do Pico do Condor, passa pela Lagoa Verde e chega ao mar na Vila do Porto.
export const LAGOS = [{ nome: 'Lagoa Verde', x: 2500, z: -5300, r: 330, nivel: 0 }];
export const RIOS = [{
  nome: 'Rio do Condor', largura: 26,
  // o desenho do rio (de cima para baixo); os pontos e os níveis da água saem daqui, mais abaixo
  tracado: [[2050, -7350], [2250, -6800], [2350, -6000], [2500, -5300], [3100, -4700], [3800, -4350], [4400, -4000], [4900, -3800], [5400, -3650], [5900, -3500]],
}];

// Distância de um ponto a uma linha de vários pedaços: { d, i (pedaço), t (0 a 1 no pedaço) }.
function pertoDaLinha(pontos, x, z) {
  let melhor = { d: Infinity, i: 0, t: 0 };
  for (let i = 0; i < pontos.length - 1; i++) {
    const [ax, az] = pontos[i]; const [bx, bz] = pontos[i + 1];
    const vx = bx - ax; const vz = bz - az;
    const t = limitar(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1);
    const d = Math.hypot(x - ax - vx * t, z - az - vz * t);
    if (d < melhor.d) melhor = { d, i, t };
  }
  return melhor;
}
const caixaDe = (pontos, folga) => {
  let x0 = Infinity; let x1 = -Infinity; let z0 = Infinity; let z1 = -Infinity;
  for (const [x, z] of pontos) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  return { x0: x0 - folga, x1: x1 + folga, z0: z0 - folga, z1: z1 + folga };
};

function rioEm(x, z) {
  for (const r of RIOS) {
    const c = r.caixa;
    if (x < c.x0 || x > c.x1 || z < c.z0 || z > c.z1) continue;
    const p = pertoDaLinha(r.pontos, x, z);
    if (p.d < 140) return { rio: r, d: p.d, nivel: misturar(r.niveis[p.i], r.niveis[p.i + 1], p.t) };
  }
  return null;
}

// O nível da água num ponto: 0 no mar; no rio e na lagoa, o nível deles; -Infinity em terra seca.
export function nivelAgua(x, z) {
  for (const l of LAGOS) if (Math.hypot(x - l.x, z - l.z) < l.r) return l.nivel;
  const r = rioEm(x, z);
  if (r && r.d < r.rio.largura / 2) return r.nivel;
  return 0;
}

function cavarAgua(h, x, z) {
  for (const l of LAGOS) {
    const d = Math.hypot(x - l.x, z - l.z);
    if (d < l.r * 1.7) {
      const fundo = l.nivel - 1.2 - 6 * (1 - Math.min(1, d / l.r) ** 2);
      const margem = Math.max(h, l.nivel + 0.7);
      h = d < l.r ? Math.min(fundo, h) : misturar(l.nivel - 1.2, margem, suave(l.r, l.r * 1.7, d));
      // dentro da lagoa o rio não levanta margens: a água fica toda aberta (o hidroavião pousa nela)
      if (d < l.r) return h;
    }
  }
  const r = h > 0.5 ? rioEm(x, z) : null; // no mar, o rio já acabou
  if (r) {
    const w = r.rio.largura / 2;
    const margem = Math.max(h, r.nivel + 0.8);
    if (r.d < w) h = Math.min(h, r.nivel - 0.4 - 2.2 * (1 - (r.d / w) ** 2));
    else h = misturar(r.nivel - 0.4, margem, suave(w, w + 90, r.d));
  }
  return h;
}

// ---------- Estradas ----------
export const ESTRADAS = [
  { nome: 'Estrada do Porto', pontos: [[0, 262], [700, 250], [1300, -500], [1300, -1700], [800, -2600], [600, -3300], [1100, -3950], [2200, -4150], [3300, -4200], [4300, -4250], [4750, -4150]] },
  { nome: 'Estrada da Fazenda', pontos: [[4750, -4150], [4950, -4700], [5150, -5250], [5450, -5700]] },
  { nome: 'Estrada da Serra', pontos: [[18050, -8980], [18300, -8400], [18900, -7900], [19700, -7400], [20500, -7300]] },
  { nome: 'Estradinha da Baía', pontos: [[19870, 230], [20250, 650], [20700, 900]] },
];
for (const e of ESTRADAS) e.caixa = caixaDe(e.pontos, 60);
export function distEstrada(x, z) {
  let d = Infinity;
  for (const e of ESTRADAS) {
    const c = e.caixa;
    if (x < c.x0 || x > c.x1 || z < c.z0 || z > c.z1) continue;
    d = Math.min(d, pertoDaLinha(e.pontos, x, z).d);
  }
  return d;
}

// ---------- Altura ----------
// Aplaina os aeroportos e abre o caminho de quem chega para pousar (uma rampa livre de 3°).
function aplainar(h, x, z) {
  for (const ap of AEROPORTOS) {
    const p = ap.pista; const m = p.comprimento / 2;
    if (Math.abs(x - p.x) > m + 4500 && Math.abs(z - p.z) > m + 4500) continue;
    const { ao, lado } = paraLocal(ap, x, z);
    const al = Math.abs(ao); const ll = Math.abs(lado);
    // corredor de aproximação dos dois lados: o chão fica abaixo de uma rampa de 3° (com folga)
    if (ll < 500 && al > m && al < m + 4500) {
      const c = suave(500, 220, ll) * suave(m + 4500, m + 2500, al);
      const teto = ap.elevacao - 3 + (al - m) * 0.03;
      if (h > teto) h = misturar(h, teto, c);
    }
    const pl = ap.plano;
    const d = distRet(ao, lado, pl.a0, pl.a1, pl.l0, pl.l1);
    if (d < pl.borda) h = misturar(h, ap.elevacao, suave(pl.borda, 0, d));
  }
  return h;
}

// A altura natural (sem rio, lagoa nem aeroportos).
export function alturaNatural(x, z) {
  let h = FUNDO;
  for (const I of ILHAS) {
    if (Math.abs(x - I.cx) > I.rx * 1.7 || Math.abs(z - I.cz) > I.rz * 1.7) continue;
    const a = alturaDaIlha(I, x, z);
    if (a > h) h = a;
  }
  for (const b of BAIAS) {
    const d = Math.hypot(x - b.x, z - b.z);
    if (d < b.r) h = Math.min(h, misturar(b.fundo, h, suave(b.r * 0.55, b.r, d)));
  }
  return h;
}

// O rio é redesenhado a cada ~80 m e a água sempre desce: um pouco abaixo do chão natural, até o mar.
for (const r of RIOS) {
  const pts = [];
  for (let i = 0; i < r.tracado.length - 1; i++) {
    const [ax, az] = r.tracado[i]; const [bx, bz] = r.tracado[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 80));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      // uma curvinha para o rio não ficar reto
      const curva = Math.sin(t * Math.PI) * 30 * (i % 2 ? 1 : -1);
      const nx = -(bz - az); const nz = bx - ax; const nl = Math.hypot(nx, nz);
      pts.push([ax + (bx - ax) * t + (nx / nl) * curva, az + (bz - az) * t + (nz / nl) * curva]);
    }
  }
  pts.push(r.tracado.at(-1));
  r.pontos = pts;
  let nivel = Infinity;
  r.niveis = pts.map(([x, z]) => { nivel = Math.max(0, Math.min(nivel, alturaNatural(x, z) - 1.4)); return nivel; });
  r.niveis[r.niveis.length - 1] = 0;
  r.caixa = caixaDe(pts, 200);
  // a lagoa fica no nível do rio que passa por ela
  for (const l of LAGOS) {
    const p = pertoDaLinha(pts, l.x, l.z);
    if (p.d < l.r) l.nivel = misturar(r.niveis[p.i], r.niveis[p.i + 1], p.t);
  }
}

// A altura do chão (ou do fundo do mar, do rio ou da lagoa, se estiver embaixo d'água) em metros.
export function altura(x, z) {
  return aplainar(cavarAgua(alturaNatural(x, z), x, z), x, z);
}

// Altura em que o avião encosta: a água conta como chão no nível dela.
export const alturaDoChao = (x, z) => Math.max(nivelAgua(x, z), altura(x, z));

// O canto arredondado do asfalto: o quadrado entre o canto e o centro da curva, menos o círculo de grama.
const dentroCanto = (ao, lado, c) => (ao - c.a) * (ao - c.ca) <= 0 && (lado - c.l) * (lado - c.cl) <= 0 && Math.hypot(ao - c.ca, lado - c.cl) >= Math.abs(c.a - c.ca);

// O que tem em cada ponto: pista, terra (pista de terra), asfalto (táxi e pátio), grama, areia ou água.
export function superficie(x, z, h = altura(x, z)) {
  for (const ap of AEROPORTOS) {
    const p = ap.pista;
    if (Math.abs(x - p.x) > p.comprimento && Math.abs(z - p.z) > p.comprimento) continue;
    const { ao, lado } = paraLocal(ap, x, z);
    if (Math.abs(ao) <= p.comprimento / 2 && Math.abs(lado) <= p.largura / 2) return p.piso === 'terra' ? 'terra' : 'pista';
    for (const c of ap.caminhos) if (dentroRet(ao, lado, c)) return (c.piso ?? 'asfalto') === 'terra' ? 'terra' : 'asfalto';
    for (const c of ap.cantos ?? []) if (dentroCanto(ao, lado, c)) return 'asfalto';
  }
  if (h < nivelAgua(x, z)) return 'agua';
  if (h < 2.4) return 'areia';
  return 'grama';
}

// Onde o avião está em relação à pista de um aeroporto: distância da linha central (desvio),
// posição ao longo dela (ao) e se está dentro.
export function naPista(ap, x, z) {
  const p = ap.pista; const { ao, lado } = paraLocal(ap, x, z);
  return { desvio: lado, ao, naPista: Math.abs(ao) <= p.comprimento / 2 && Math.abs(lado) <= p.largura / 2 + 1 };
}

// ---------- Lugares ----------
export const VILA = { x: 4750, z: -4150, raio: 400, nome: 'Vila do Porto' };
export const FAROL = { x: -2650, z: 900, nome: 'Farol' };
export const CONDOR = ILHAS[1].morros[0];
export const VILAREJO_SERRA = { x: 20400, z: -7150, raio: 170, nome: 'Vilarejo da Serra' };
export const LUGARES = [
  { nome: 'Pico do Condor', x: CONDOR.x, z: CONDOR.z, tipo: 'pico' },
  { nome: 'Pico do Sabiá', x: 2700, z: -2350, tipo: 'pico' },
  { nome: 'Serra Alta', x: 18600, z: -10900, tipo: 'pico' },
  { nome: VILA.nome, x: VILA.x, z: VILA.z, tipo: 'vila' },
  { nome: 'Farol', x: FAROL.x, z: FAROL.z, tipo: 'farol' },
  { nome: 'Lagoa Verde', x: LAGOS[0].x, z: LAGOS[0].z, tipo: 'lagoa' },
];

// ---------- Plantações e mato ----------
// Faixas de plantação em volta da Fazenda: devolve o tipo (0 a 3) ou -1.
export function plantacao(x, z) {
  const ap = AEROPORTOS[2]; const pl = ap.plantacoes;
  if (Math.abs(x - ap.pista.x) > 900 || Math.abs(z - ap.pista.z) > 900) return -1;
  const { ao, lado } = paraLocal(ap, x, z);
  if (!dentroRet(ao, lado, pl)) return -1;
  if (Math.abs(lado) < ap.pista.largura / 2 + pl.folga) return -1;
  if (dentroRet(ao, lado, ap.pasto, 12)) return -1;
  if (ao > 60 && ao < 300 && lado > 60 && lado < 240) return -1; // sede da fazenda
  const faixa = Math.floor((ao - pl.a0) / 110) + (lado > 0 ? 7 : 0);
  return ((faixa * 7) % 5) % 4;
}

// Manchas de mato (0 a 1): onde as árvores nascem e o chão fica verde-escuro.
export function mato(x, z) {
  const a = 0.5 + 0.5 * Math.sin(x * 0.006 + 0.5) * Math.cos(z * 0.0055 - 1.1);
  const b = 0.5 + 0.5 * Math.sin(x * 0.0023 - z * 0.0019 + 2.4);
  return a * 0.7 + b * 0.45 - 0.1;
}

// ---------- Enfeites ----------
function longeDoAeroporto(x, z, folga = 0) {
  for (const ap of AEROPORTOS) {
    const p = ap.pista; const m = p.comprimento / 2;
    if (Math.abs(x - p.x) > m + 4000 && Math.abs(z - p.z) > m + 4000) continue;
    const { ao, lado } = paraLocal(ap, x, z);
    const pl = ap.plano;
    if (distRet(ao, lado, pl.a0, pl.a1, pl.l0, pl.l1) < folga + 40) return false;
    if (Math.abs(lado) < 260 && Math.abs(ao) < m + 3200) return false; // corredor de aproximação livre
  }
  return true;
}
function longeDaAgua(x, z, folga) {
  for (const l of LAGOS) if (Math.hypot(x - l.x, z - l.z) < l.r + folga) return false;
  const r = rioEm(x, z);
  return !(r && r.d < r.rio.largura / 2 + folga);
}
function longeDasCasas(x, z) {
  if (Math.hypot(x - VILA.x, z - VILA.z) < VILA.raio * 0.85) return false;
  if (Math.hypot(x - VILAREJO_SERRA.x, z - VILAREJO_SERRA.z) < VILAREJO_SERRA.raio * 1.2) return false;
  return plantacao(x, z) < 0;
}

// O mundo é dividido em pedaços quadrados (para desenhar só o que está perto).
export const PEDACO = 2000;
export const pedacoDe = (x, z) => ({ i: Math.floor((x - MAPA.x0) / PEDACO), j: Math.floor((z - MAPA.z0) / PEDACO) });
export const NI = Math.ceil((MAPA.x1 - MAPA.x0) / PEDACO); export const NJ = Math.ceil((MAPA.z1 - MAPA.z0) / PEDACO);

// Árvores de um pedaço: em terra, fora dos aeroportos, da água, das estradas e da vila, mais nas
// manchas de mato. Devolve [{ x, y, z, tam, tipo: 'copa' | 'pinheiro' | 'coqueiro', giro }].
const CACHE_ARVORES = new Map();
export function arvoresDoPedaco(i, j) {
  const chave = i * 1000 + j;
  if (CACHE_ARVORES.has(chave)) return CACHE_ARVORES.get(chave);
  const rnd = semente(9001 + i * 7919 + j * 104729);
  const x0 = MAPA.x0 + i * PEDACO; const z0 = MAPA.z0 + j * PEDACO;
  const lista = [];
  // um sorteio a cada ~55 m; os bosques ficam nas manchas
  const N = 1000;
  for (let k = 0; k < N; k++) {
    const x = x0 + rnd() * PEDACO; const z = z0 + rnd() * PEDACO;
    const r1 = rnd(); const r2 = rnd(); const r3 = rnd();
    const h = altura(x, z);
    if (h < 1.2 || h > 980) continue;
    const praia = h < 5;
    if (praia) {
      // coqueiros na praia
      if (r1 > 0.55) continue;
    } else {
      const mt = mato(x, z) - Math.max(0, (h - 600) / 500);
      if (r1 > mt * 1.1 || h < 3) continue;
    }
    if (!longeDoAeroporto(x, z, praia ? 20 : 40)) continue;
    if (!longeDaAgua(x, z, 14)) continue;
    if (distEstrada(x, z) < 14) continue;
    if (!longeDasCasas(x, z)) continue;
    const declive = Math.abs(altura(x + 15, z) - h) + Math.abs(altura(x, z + 15) - h);
    if (declive > 14) continue;
    const tipo = praia ? 'coqueiro' : h > 140 || r2 < 0.35 ? 'pinheiro' : 'copa';
    lista.push({ x, y: h, z, tam: (praia ? 0.8 : 0.8) + r3 * (praia ? 0.5 : 0.7), tipo, giro: r2 * Math.PI * 2 });
  }
  CACHE_ARVORES.set(chave, lista);
  return lista;
}

// Todas as árvores numa área (para os testes e para os obstáculos).
export function arvoresPerto(x, z, raio) {
  const a = pedacoDe(x - raio, z - raio); const b = pedacoDe(x + raio, z + raio);
  const out = [];
  for (let i = Math.max(0, a.i); i <= Math.min(NI - 1, b.i); i++) for (let j = Math.max(0, a.j); j <= Math.min(NJ - 1, b.j); j++) {
    for (const t of arvoresDoPedaco(i, j)) if (Math.hypot(t.x - x, t.z - z) < raio) out.push(t);
  }
  return out;
}

// Casinhas da Vila do Porto e do vilarejo da Serra, viradas para as ruas.
let CASAS = null;
export function casas() {
  if (CASAS) return CASAS;
  const lista = [];
  const lugar = (L, n, s, alturaMax) => {
    const rnd = semente(s);
    let tentativas = 0; let feitas = 0;
    while (feitas < n && tentativas < n * 50) {
      tentativas++;
      const a = rnd() * Math.PI * 2; const r = Math.sqrt(rnd()) * L.raio;
      const x = L.x + Math.cos(a) * r; const z = L.z + Math.sin(a) * r;
      const h = altura(x, z);
      const r4 = rnd(); const r5 = rnd(); const r6 = rnd(); const r7 = rnd(); const r8 = rnd();
      if (h < 2.5 || h > alturaMax) continue;
      if (!longeDaAgua(x, z, 12) || distEstrada(x, z) < 10) continue;
      if (lista.some((c) => Math.hypot(c.x - x, c.z - z) < 24)) continue;
      const declive = Math.abs(altura(x + 10, z) - h) + Math.abs(altura(x, z + 10) - h);
      if (declive > 6) continue;
      lista.push({ x, y: h, z, giro: Math.round(a / (Math.PI / 2)) * (Math.PI / 2) + (r4 - 0.5) * 0.3, larg: 8 + r5 * 6, fundo: 8 + r6 * 5, alto: 5 + r7 * 3, cor: Math.floor(r8 * 6) });
      feitas++;
    }
  };
  lugar(VILA, 80, 11, 70);
  lugar(VILAREJO_SERRA, 14, 13, 600);
  CASAS = lista;
  return lista;
}

// Bichos da fazenda: vacas e ovelhas no pasto (posições fixas, cada um com um jeito).
export function bichos(n = 16) {
  const ap = AEROPORTOS[2]; const ps = ap.pasto;
  const rnd = semente(77);
  const lista = [];
  for (let k = 0; k < n; k++) {
    const ao = misturar(ps.a0 + 20, ps.a1 - 20, rnd()); const lado = misturar(ps.l0 + 20, ps.l1 - 20, rnd());
    const w = paraMundo(ap, ao, lado);
    lista.push({ x: w.x, z: w.z, y: altura(w.x, w.z), giro: rnd() * Math.PI * 2, tipo: k % 4 === 3 ? 'ovelha' : 'vaca', fase: rnd() * 10 });
  }
  return lista;
}

// ---------- Obstáculos (para a física) ----------
// Prédios dos aeroportos, casas e o farol (caixas) e as árvores perto das pistas (cilindros).
// Ficam numa grade para a física olhar só os que estão perto do avião.
const CELULA = 250;
let GRADE = null;
function montarObstaculos() {
  GRADE = new Map();
  const por = (o) => {
    const r = o.raio;
    for (let i = Math.floor((o.x - r) / CELULA); i <= Math.floor((o.x + r) / CELULA); i++) {
      for (let j = Math.floor((o.z - r) / CELULA); j <= Math.floor((o.z + r) / CELULA); j++) {
        const k = `${i},${j}`;
        if (!GRADE.has(k)) GRADE.set(k, []);
        GRADE.get(k).push(o);
      }
    }
  };
  for (const ap of AEROPORTOS) {
    const ang = (90 - ap.pista.rumo) * RAD; // giro do referencial da pista
    for (const pr of ap.predios) {
      const w = paraMundo(ap, pr.ao, pr.lado);
      por({ tipo: 'predio', x: w.x, z: w.z, mx: pr.ma, mz: pr.ml, giro: ang, topo: ap.elevacao + pr.alto, raio: Math.hypot(pr.ma, pr.ml) + 4 });
    }
    // as árvores perto da pista
    for (const t of arvoresPerto(ap.pista.x, ap.pista.z, ap.pista.comprimento / 2 + 1500)) {
      const alto = (t.tipo === 'pinheiro' ? 10.5 : t.tipo === 'coqueiro' ? 9 : 9) * t.tam;
      por({ tipo: 'arvore', x: t.x, z: t.z, r: (t.tipo === 'coqueiro' ? 2.5 : 3.2) * t.tam, topo: t.y + alto, raio: 8 });
    }
  }
  for (const c of casas()) por({ tipo: 'predio', x: c.x, z: c.z, mx: c.larg / 2, mz: c.fundo / 2, giro: c.giro, topo: c.y + c.alto + c.fundo * 0.36, raio: Math.hypot(c.larg, c.fundo) / 2 + 4 });
  const hf = Math.max(2, altura(FAROL.x, FAROL.z));
  por({ tipo: 'predio', x: FAROL.x, z: FAROL.z, mx: 2.4, mz: 2.4, giro: 0, topo: hf + 24, raio: 6 });
}
export function obstaculosPerto(x, z) {
  if (!GRADE) montarObstaculos();
  return GRADE.get(`${Math.floor(x / CELULA)},${Math.floor(z / CELULA)}`) ?? [];
}
// Bate em algum obstáculo? Devolve o tipo ('predio' ou 'arvore') ou null. folga: o tamanho do avião.
export function bateu(x, y, z, folga = 3) {
  for (const o of obstaculosPerto(x, z)) {
    if (y > o.topo + 0.8) continue;
    if (o.tipo === 'arvore') { if (Math.hypot(x - o.x, z - o.z) < o.r + folga - 0.5) return 'arvore'; continue; }
    const dx = x - o.x; const dz = z - o.z;
    const c = Math.cos(o.giro); const s = Math.sin(o.giro);
    // o giro é em torno de y (como no three.js): local = R(-giro) · mundo
    const lx = c * dx - s * dz; const lz = s * dx + c * dz;
    if (Math.abs(lx) < o.mx + folga && Math.abs(lz) < o.mz + folga) return 'predio';
  }
  return null;
}

// ---------- Tempo ----------
// Sol (poucas nuvens altas), Nuvens (uma camada mais baixa e fechada), Chuva (céu cinza, nuvens
// baixas e menos visibilidade) e Neblina (visibilidade baixa). Base e topo das nuvens em metros.
export const TEMPOS = {
  sol: { nome: 'Sol', visibilidade: 26000, base: 1050, espessura: 420, cobertura: 0.2, chuva: 0 },
  nuvens: { nome: 'Nuvens', visibilidade: 16000, base: 560, espessura: 340, cobertura: 0.62, chuva: 0 },
  // mar de nuvens: uma camada fina e fechada; por cima, sol, os picos e até o Aeroporto da Serra de fora
  mar: { nome: 'Mar de nuvens', visibilidade: 26000, base: 230, espessura: 120, cobertura: 1.3, chuva: 0, fechado: true },
  chuva: { nome: 'Chuva', visibilidade: 4500, base: 480, espessura: 900, cobertura: 0.86, chuva: 1 },
  neblina: { nome: 'Neblina', visibilidade: 1300, base: 1200, espessura: 300, cobertura: 0.12, chuva: 0, neblina: true },
};
export const tempoDe = (id) => TEMPOS[id] ?? TEMPOS.sol;

// Quanto de nuvem há em cima de um ponto (0 a 1), sempre igual para a mesma semente.
export function coberturaEm(tempo, x, z, s = 0) {
  const T = tempoDe(tempo);
  if (T.fechado) return 1;
  const f = s * 1.618;
  const n = 0.5 + 0.22 * Math.sin(x * 0.00061 + f) * Math.cos(z * 0.00073 - f * 0.7)
    + 0.16 * Math.sin(x * 0.0017 - z * 0.0013 + f * 2.1) + 0.12 * Math.sin(x * 0.0041 + z * 0.0037 + f * 3.3);
  // n vai mais ou menos de 0 a 1; a cobertura do tempo decide quanto vira nuvem
  return limitar((n - (1 - T.cobertura)) / 0.12, 0, 1);
}
// Densidade de nuvem num ponto do espaço (0 = céu limpo, 1 = dentro da nuvem).
export function nuvemEm(tempo, x, y, z, s = 0) {
  const T = tempoDe(tempo);
  const c = coberturaEm(tempo, x, z, s);
  if (c <= 0) return 0;
  const meio = T.base + T.espessura / 2;
  const meia = (T.espessura / 2) * (0.55 + 0.45 * c);
  const dy = Math.abs(y - meio) / meia;
  return limitar((1 - dy) * 4, 0, 1) * limitar(c * 1.6, 0, 1);
}

// Turbulência (rajadas em m/s, x/y/z): leve perto das montanhas e mais forte no vento forte.
// Somas de senos com fases da semente: a mesma semente dá sempre a mesma turbulência.
export function relevoPerto(x, z) {
  let m = 0;
  for (const I of ILHAS) {
    if (Math.abs(x - I.cx) > I.rx * 1.8 || Math.abs(z - I.cz) > I.rz * 1.8) continue;
    for (const mo of I.morros) {
      if (mo.plato || mo.h < 300) continue;
      const q = Math.hypot(x - mo.x, z - mo.z) / (mo.r * 1.7);
      if (q < 2) m = Math.max(m, mo.h * Math.exp(-q * q));
    }
  }
  return m;
}
export function turbulenciaEm(x, y, z, t, { semente: s = 1, forca = 0 } = {}) {
  // montanha: até ~1,5 m/s perto dos picos, sumindo uns 900 m acima deles
  const rel = relevoPerto(x, z);
  const montanha = rel > 0 ? limitar(rel / 700, 0, 1) * limitar(1 - (y - rel) / 900, 0, 1) : 0;
  const k = montanha * 1.5 + forca;
  if (k <= 0) return { x: 0, y: 0, z: 0 };
  const f = (s % 97) * 0.731;
  const a = (w, ph) => Math.sin(t * w + ph + f) * Math.sin(t * w * 0.37 + ph * 1.7 + f * 0.5);
  return {
    x: k * 0.6 * (a(1.3, 0.2) + 0.5 * a(3.1, 1.1)),
    y: k * (a(1.7, 2.3) + 0.6 * a(4.3, 0.4) + 0.3 * Math.sin(x * 0.01 + z * 0.012 + f)),
    z: k * 0.6 * (a(1.1, 4.1) + 0.5 * a(2.7, 3.3)),
  };
}

// ---------- A Base de Hidroavião: a raia de boias e o píer ----------
export const HIDRO = AEROPORTOS[3];
export const RAIA = HIDRO.agua;
// Onde um ponto está em relação à raia: ao longo dela, de lado e se está entre as boias.
export function naRaia(x, z) {
  const { ao, lado } = paraLocal(HIDRO, x, z, RAIA);
  return { ao, lado, desvio: lado, naRaia: Math.abs(ao) <= RAIA.comprimento / 2 && Math.abs(lado) <= RAIA.largura / 2 };
}
// A ponta do píer (na água funda), onde o hidroavião encosta.
export const PONTA_PIER = (() => { const d = direcao(HIDRO.pier.rumo); return { x: HIDRO.pier.x + d.x * HIDRO.pier.comprimento, z: HIDRO.pier.z + d.z * HIDRO.pier.comprimento }; })();
// O hidroavião começa na água: no começo da raia (virado para o 060) ou no ar, alinhado com ela.
export function inicioNaAgua(onde) {
  const d = direcao(RAIA.rumo);
  const a0 = -RAIA.comprimento / 2 + 70;
  if (onde === 'ar') {
    const dist = 3200 - a0;
    return { x: RAIA.x - d.x * dist, z: RAIA.z - d.z * dist, altitude: 305, rumo: RAIA.rumo, velocidade: 33, noChao: false, potencia: 0.4, flaps: 1, ap: HIDRO.id, pista: 'raia 06' };
  }
  return { x: RAIA.x + d.x * a0, z: RAIA.z + d.z * a0, altitude: 0, rumo: RAIA.rumo, velocidade: 0, noChao: true, potencia: 0, flaps: 1, ap: HIDRO.id, pista: 'raia 06' };
}

// Onde o voo livre começa: na cabeceira, pronto para decolar, ou no ar, alinhado para pousar a uns
// 3 km da pista e 1.000 pés acima dela.
export function inicioDoVoo(onde, ap = ILHA_AZUL) {
  if (typeof ap === 'string') ap = aeroporto(ap);
  const c = cabeceiras(ap)[0];
  const d = direcao(c.rumo);
  if (onde === 'ar') {
    const dist = 3200;
    return { x: c.x - d.x * dist, z: c.z - d.z * dist, altitude: ap.elevacao + 305, rumo: c.rumo, velocidade: 36, noChao: false, potencia: 0.4, flaps: 1, ap: ap.id, pista: c.nome };
  }
  return { x: c.x + d.x * 18, z: c.z + d.z * 18, altitude: ap.elevacao, rumo: c.rumo, velocidade: 0, noChao: true, potencia: 0, flaps: 1, ap: ap.id, pista: c.nome };
}
