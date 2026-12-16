// O mundo do Céu Aberto, sem 3D: o relevo das ilhas (uma função de altura que vale em qualquer
// ponto), as pistas, as luzes PAPI e onde ficam árvores e casas. A física e o desenho usam as
// mesmas funções, então o chão que o avião toca é o chão que aparece na tela.
// Coordenadas em metros: x para o leste, y para cima, z para o sul (o norte é -z).
// A origem fica no meio da pista 09/27 da Ilha Azul.

const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const misturar = (a, b, t) => a + (b - a) * t;

// Ondulações suaves (somas de senos): sem tabelas, iguais em qualquer aparelho.
export function ondas(x, z) {
  return Math.sin(x * 0.0021 + 1.3) * Math.cos(z * 0.0017 - 0.4)
    + 0.5 * Math.sin(x * 0.0047 + z * 0.0039 + 2.1)
    + 0.25 * Math.sin(x * 0.011 - z * 0.009 + 0.7);
}

// ---------- Aeroportos ----------
// Por enquanto só um. Cada pista tem as duas cabeceiras (09 olhando para o leste, 27 para o oeste).
export const AEROPORTOS = [
  {
    id: 'ilha-azul',
    nome: 'Ilha Azul',
    elevacao: 10, // metros
    pista: { x: 0, z: 0, comprimento: 900, largura: 23, rumo: 90 },
    // pista de táxi ao sul, paralela, e o pátio com torre e hangar
    taxi: { z: 120, largura: 12, ligacoes: [-430, 0, 430] },
    patio: { x0: -140, x1: 140, z0: 140, z1: 230 },
    torre: { x: 175, z: 205 },
    hangar: { x: -70, z: 250 },
    biruta: { x: -330, z: 40 },
  },
];
export const ILHA_AZUL = AEROPORTOS[0];

// As duas cabeceiras: onde a pista começa para quem pousa em cada sentido.
export function cabeceiras(ap = ILHA_AZUL) {
  const p = ap.pista; const m = p.comprimento / 2;
  return [
    { nome: '09', rumo: 90, x: p.x - m, z: p.z, sentido: 1 },
    { nome: '27', rumo: 270, x: p.x + m, z: p.z, sentido: -1 },
  ];
}

// PAPI: quatro luzes do lado esquerdo de quem pousa, a 300 m da cabeceira. A mais perto da pista
// só fica branca acima de 3,5°; a mais de fora, acima de 2,5°. Na rampa certa (3°): duas brancas
// e duas vermelhas.
export const PAPI_ANGULOS = [2.5, 2.83, 3.17, 3.5]; // de fora para dentro
export function papis(ap = ILHA_AZUL) {
  const p = ap.pista;
  return cabeceiras(ap).map((c) => {
    const x = c.x + c.sentido * 300;
    // esquerda de quem vai para o leste é o norte (-z); de quem vai para o oeste, o sul (+z)
    const lado = -c.sentido;
    const luzes = PAPI_ANGULOS.map((ang, k) => ({ x, z: p.z + lado * (p.largura / 2 + 9 + (3 - k) * 9), y: ap.elevacao + 0.6, angulo: ang }));
    return { pista: c.nome, x, z: p.z, luzes };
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

// ---------- Ilhas ----------
// Cada ilha é uma elipse com a borda ondulada, praia, colinas e morros. Para crescer o mundo,
// basta acrescentar ilhas (e aeroportos) nesta lista.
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
  // ilhas vizinhas, por enquanto só para enfeitar o horizonte
  { id: 'norte', nome: 'Ilha do Norte', cx: 7000, cz: -13500, rx: 2600, rz: 1700, fase: 2.1, colinas: 18, morros: [{ x: 7400, z: -13700, h: 640, r: 1100 }] },
  { id: 'oeste', nome: 'Ilhota do Oeste', cx: -12500, cz: -6500, rx: 1700, rz: 1200, fase: 4.0, colinas: 14, morros: [{ x: -12600, z: -6600, h: 420, r: 700 }] },
  { id: 'leste', nome: 'Ilha Comprida', cx: 15000, cz: 2500, rx: 3000, rz: 1100, fase: 1.2, colinas: 16, morros: [{ x: 15400, z: 2300, h: 300, r: 900 }] },
];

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
  let h = misturar(-1, 1.4, suave(1, 0.965, r)) + dentro * (6 + I.colinas * (0.5 + 0.5 * ondas(x, z) / 1.75));
  for (const m of I.morros) {
    const q = Math.hypot(x - m.x, z - m.z) / m.r;
    if (q < 2.4) h += dentro * m.h * Math.exp(-q * q * 2.2) * (1 + 0.14 * ondas(x * 2.3 + 500, z * 2.3));
  }
  return h;
}

// Distância de um ponto a um retângulo alinhado (0 dentro dele).
const distRet = (x, z, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));

// Aplaina o aeroporto e deixa baixinho o caminho de quem chega para pousar.
function aplainar(h, x, z) {
  for (const ap of AEROPORTOS) {
    const p = ap.pista; const m = p.comprimento / 2;
    const lx = x - p.x; const lz = z - p.z;
    // corredor de aproximação dos dois lados: colinas mais baixas (e sem árvores, veja abaixo)
    if (Math.abs(lz) < 500 && Math.abs(lx) > m && Math.abs(lx) < m + 3500) {
      const c = suave(500, 200, Math.abs(lz)) * suave(m + 3500, m + 1500, Math.abs(lx));
      if (h > 0) h = misturar(h, Math.min(h, 4 + h * 0.2), c);
    }
    const d = distRet(lx, lz, -m - 200, m + 200, -130, 300);
    if (d < 260) h = misturar(h, ap.elevacao, suave(260, 0, d));
  }
  return h;
}

// A altura do chão (ou do fundo do mar, se negativa) em metros.
export function altura(x, z) {
  let h = FUNDO;
  for (const I of ILHAS) {
    if (Math.abs(x - I.cx) > I.rx * 1.7 || Math.abs(z - I.cz) > I.rz * 1.7) continue;
    const a = alturaDaIlha(I, x, z);
    if (a > h) h = a;
  }
  return aplainar(h, x, z);
}

// Altura em que o avião encosta: a água conta como chão em 0.
export const alturaDoChao = (x, z) => Math.max(0, altura(x, z));

// O que tem em cada ponto: pista, asfalto (táxi e pátio), grama, areia ou água.
export function superficie(x, z, h = altura(x, z)) {
  for (const ap of AEROPORTOS) {
    const p = ap.pista; const lx = x - p.x; const lz = z - p.z;
    if (Math.abs(lx) <= p.comprimento / 2 && Math.abs(lz) <= p.largura / 2) return 'pista';
    if (naTaxi(ap, lx, lz)) return 'asfalto';
  }
  if (h < 0) return 'agua';
  if (h < 2.4) return 'areia';
  return 'grama';
}

function naTaxi(ap, lx, lz) {
  const t = ap.taxi; const m = ap.pista.comprimento / 2;
  if (Math.abs(lz - t.z) <= t.largura / 2 && Math.abs(lx) <= m - 20) return true;
  for (const lig of t.ligacoes) if (Math.abs(lx - lig) <= t.largura / 2 && lz > 0 && lz < t.z) return true;
  const pt = ap.patio;
  return lx >= pt.x0 && lx <= pt.x1 && lz >= pt.z0 && lz <= pt.z1;
}

// ---------- Enfeites ----------
// Sorteio com semente: as árvores nascem sempre nos mesmos lugares.
export function semente(s) {
  let a = s >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const VILA = { x: 1850, z: 1250, raio: 420, nome: 'Vila do Porto' };
export const FAROL = { x: -2650, z: 900 };

function longeDoAeroporto(x, z, folga = 0) {
  for (const ap of AEROPORTOS) {
    const p = ap.pista; const m = p.comprimento / 2;
    if (distRet(x - p.x, z - p.z, -m - 260, m + 260, -170, 330) < folga + 1) return false;
    if (Math.abs(z - p.z) < 260 && Math.abs(x - p.x) < m + 3200) return false; // corredor de aproximação livre
  }
  return true;
}

// Árvores: em terra, fora do aeroporto e da vila, mais nas encostas baixas. Devolve {x, y, z, tam, tipo}.
export function arvores(n = 1800, s = 7) {
  const rnd = semente(s);
  const lista = [];
  let tentativas = 0;
  const I = ILHAS[0];
  while (lista.length < n && tentativas < n * 12) {
    tentativas++;
    // mais árvores em bosques: sorteia perto de "manchas"
    const x = I.cx + (rnd() * 2 - 1) * I.rx * 1.05;
    const z = I.cz + (rnd() * 2 - 1) * I.rz * 1.05;
    const h = altura(x, z);
    if (h < 3 || h > 300) continue;
    if (!longeDoAeroporto(x, z, 40)) continue;
    if (Math.hypot(x - VILA.x, z - VILA.z) < VILA.raio * 0.8) continue;
    const mancha = 0.5 + 0.5 * Math.sin(x * 0.006 + 0.5) * Math.cos(z * 0.0055 - 1.1);
    if (rnd() > mancha * 1.25) continue;
    const declive = Math.abs(altura(x + 15, z) - h) + Math.abs(altura(x, z + 15) - h);
    if (declive > 14) continue;
    lista.push({ x, y: h, z, tam: 0.8 + rnd() * 0.7, tipo: h > 120 || rnd() < 0.35 ? 'pinheiro' : 'copa', giro: rnd() * Math.PI * 2 });
  }
  return lista;
}

// Coqueiros na praia.
export function coqueiros(n = 140, s = 3) {
  const rnd = semente(s);
  const lista = [];
  const I = ILHAS[0];
  let tentativas = 0;
  while (lista.length < n && tentativas < n * 60) {
    tentativas++;
    const th = rnd() * Math.PI * 2;
    const r = 0.86 + rnd() * 0.16;
    const x = I.cx + Math.cos(th) * I.rx * r * 1.1;
    const z = I.cz + Math.sin(th) * I.rz * r * 1.1;
    const h = altura(x, z);
    if (h < 1.2 || h > 6) continue;
    if (!longeDoAeroporto(x, z, 20)) continue;
    lista.push({ x, y: h, z, tam: 0.8 + rnd() * 0.5, giro: rnd() * Math.PI * 2 });
  }
  return lista;
}

// Casinhas da vila, em ruas tortinhas, viradas para a rua.
export function casas(n = 70, s = 11) {
  const rnd = semente(s);
  const lista = [];
  let tentativas = 0;
  while (lista.length < n && tentativas < n * 40) {
    tentativas++;
    const a = rnd() * Math.PI * 2; const r = Math.sqrt(rnd()) * VILA.raio;
    const x = VILA.x + Math.cos(a) * r; const z = VILA.z + Math.sin(a) * r;
    const h = altura(x, z);
    if (h < 2.5 || h > 60) continue;
    if (lista.some((c) => Math.hypot(c.x - x, c.z - z) < 24)) continue;
    lista.push({ x, y: h, z, giro: Math.round(a / (Math.PI / 2)) * (Math.PI / 2) + (rnd() - 0.5) * 0.3, larg: 8 + rnd() * 6, fundo: 8 + rnd() * 5, alto: 5 + rnd() * 3, cor: Math.floor(rnd() * 6) });
  }
  return lista;
}

// Onde o voo livre começa: na cabeceira da 09, pronto para decolar, ou no ar, alinhado para pousar.
export function inicioDoVoo(onde, ap = ILHA_AZUL) {
  const c09 = cabeceiras(ap)[0];
  if (onde === 'ar') {
    // 1.500 pés, uns 8 km antes da cabeceira (sobre o mar), voando para o leste a 80 nós
    return { x: c09.x - 8000, z: c09.z, altitude: 457, rumo: 90, velocidade: 41, noChao: false, potencia: 0.45, flaps: 0 };
  }
  return { x: c09.x + 18, z: c09.z, altitude: ap.elevacao, rumo: 90, velocidade: 0, noChao: true, potencia: 0, flaps: 1 };
}
