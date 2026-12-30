// O mundo do Rota dos Portos, sem 3D: o relevo das ilhas (uma função de altura que vale em qualquer
// ponto), os portos e as ondas do mar. O navio e o desenho usam as mesmas contas, então a onda que
// aparece na tela é a onda que balança o navio, e o raso que se vê é o raso que encalha.
// Coordenadas em metros: x para o leste, y para cima, z para o sul (o norte é -z).
import { cristas, ondas as ondulacao, semente } from './voo-mundo.js';

export { semente };
const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const misturar = (a, b, t) => a + (b - a) * t;

export const MAPA = { x0: -1900, x1: 8400, z0: -3900, z1: 3900 };
export const FUNDO = -26;
// pico: onde fica a montanha, seu raio e a altura
export const ILHAS = [
  { id: 'azul', nome: 'Ilha Azul', x: -300, z: 0, raio: 1000, fase: 0.7, pico: { x: -620, z: -230, raio: 760, topo: 300 } },
  { id: 'serrano', nome: 'Ilha Serrano', x: 4300, z: -700, raio: 1250, fase: 2.9, pico: { x: 4560, z: -900, raio: 980, topo: 820 } },
  { id: 'coqueiral', nome: 'Coqueiral', x: 300, z: -2650, raio: 800, fase: 5.2, pico: { x: 60, z: -2760, raio: 480, topo: 70 } },
  { id: 'dunas', nome: 'Ilha das Dunas', x: 1300, z: 2750, raio: 880, fase: 1.9, pico: { x: 1050, z: 2750, raio: 760, topo: 34 } },
  { id: 'farol', nome: 'Ilha do Farol', x: 3050, z: -3050, raio: 660, fase: 0.4, pico: { x: 3260, z: -3080, raio: 430, topo: 190 } },
  { id: 'vulcao', nome: 'Ilha do Vulcão', x: 6900, z: 1650, raio: 1050, fase: 3.6, pico: { x: 7130, z: 1650, raio: 900, topo: 620 } },
  { id: 'verde', nome: 'Ilhota Verde', x: 1750, z: 620, raio: 270, fase: 1.2, pico: { x: 1790, z: 640, raio: 210, topo: 34 } },
  { id: 'tartaruga', nome: 'Ilha Tartaruga', x: 3750, z: 2450, raio: 240, fase: 2.2, pico: { x: 3750, z: 2450, raio: 230, topo: 62 } },
  { id: 'pinheiros', nome: 'Ilha dos Pinheiros', x: 6500, z: -2300, raio: 420, fase: 0.9, pico: { x: 6540, z: -2320, raio: 360, topo: 150 } },
  { id: 'pedras', nome: 'Pedra da Gaivota', x: 1500, z: -1250, raio: 120, fase: 4.1, pico: { x: 1500, z: -1250, raio: 120, topo: 60 } },
];

// Cada porto tem o seu sistema: f = metros para fora do cais (mar) e a = metros ao longo do cais.
// s diz para que lado fica o mar (1 = leste, -1 = oeste).
export const PORTOS = [
  { id: 'azul', nome: 'Porto Azul', ilha: 'azul', x: 700, z: 0, s: 1, cor: '#2f77c9' },
  { id: 'serrano', nome: 'Porto Serrano', ilha: 'serrano', x: 3130, z: -700, s: -1, cor: '#c9564a' },
  { id: 'coqueiral', nome: 'Porto Coqueiral', ilha: 'coqueiral', x: 960, z: -2650, s: 1, cor: '#2c8c5e' },
  { id: 'dunas', nome: 'Porto das Dunas', ilha: 'dunas', x: 2080, z: 2750, s: 1, cor: '#d9952a' },
  { id: 'farol', nome: 'Baía do Farol', ilha: 'farol', x: 2520, z: -3050, s: -1, cor: '#8a5fb8' },
  { id: 'vulcao', nome: 'Porto do Vulcão', ilha: 'vulcao', x: 5990, z: 1650, s: -1, cor: '#d2572f' },
];
// a cratera do vulcão: raio do fundo e altura do lago de lava
export const CRATERA = { x: 7130, z: 1650, raio: 62, fundo: 432 };
export const CAIS = { meio: 230, fundo: 250, alto: 3.2 }; // meia largura, profundidade da área plana e altura do piso
export const MOLHE = { a: 330, f0: -90, f1: 250, meia: 11 }; // o quebra-mar, com o farol na ponta
export const porto = (id) => PORTOS.find((p) => p.id === id);
export const noPorto = (p, x, z) => ({ f: p.s * (x - p.x), a: p.s * (z - p.z) });
export const doPorto = (p, f, a) => ({ x: p.x + p.s * f, z: p.z + p.s * a });
// lugar do navio encostado no cais, com a proa para longe do quebra-mar
export const vaga = (p, boca = 14) => ({ ...doPorto(p, boca / 2 + 2.2, 0), rumo: p.s > 0 ? 0 : Math.PI });

export function altura(x, z) {
  let h = FUNDO;
  for (const i of ILHAS) {
    const dx = x - i.x; const dz = z - i.z; const d = Math.hypot(dx, dz);
    if (d > i.raio * 1.9) continue;
    const a = Math.atan2(dz, dx);
    const r = i.raio * (1 + 0.1 * Math.sin(2 * a + i.fase) + 0.07 * Math.sin(5 * a + i.fase * 2) + 0.03 * Math.sin(11 * a + i.fase * 3));
    const t = 1 - d / r; let hi;
    if (t < 0) hi = Math.max(FUNDO, t * r * 0.11);
    else {
      hi = 3 * suave(0, 0.07, t) + suave(0.06, 0.3, t) * (6 + 4 * ondulacao(x * 2, z * 2)) * Math.min(1, i.raio / 700);
      const pk = i.pico; const q = 1 - Math.hypot(x - pk.x, z - pk.z) / pk.raio;
      if (i.id === 'dunas') { if (q > 0) hi += pk.topo * suave(0, 0.5, q) * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(x * 0.021 + z * 0.006 + ondulacao(x, z) * 2.4))) * suave(0.02, 0.2, t); }
      else if (i.id === 'vulcao') { if (q > 0) { const rc = (1 - q) * pk.raio; hi += Math.min(pk.topo * (0.7 * q + 0.3 * q * q) * (0.84 + 0.24 * cristas(x * 1.5, z * 1.5)) * suave(0.02, 0.2, t), CRATERA.fundo + Math.max(0, rc - CRATERA.raio) * 1.1); } }
      else if (q > 0) hi += pk.topo * suave(0, 1, q) * (0.3 + 0.95 * cristas(x * 1.7 + pk.topo, z * 1.7)) * suave(0.02, 0.2, t);
    }
    if (hi > h) h = hi;
  }
  for (const p of PORTOS) {
    const { f, a } = noPorto(p, x, z); const la = Math.abs(a);
    if (la > 520 || f < -420 || f > 800) continue;
    if (f <= -24) h = misturar(h, CAIS.alto - 0.35, (1 - suave(CAIS.meio, CAIS.meio + 90, la)) * (1 - suave(CAIS.fundo - 24, CAIS.fundo + 110, -f)));
    // na frente do cais o fundo foi dragado (a laje do cais esconde o degrau)
    const w = suave(-40, -24, f) * (1 - suave(CAIS.meio + 60, 500, la)) * (1 - suave(450, 800, f));
    if (w > 0) h = Math.min(h, misturar(h, -17, w));
  }
  return h;
}

// Coisas duras que não são relevo: o muro do cais e o quebra-mar. Devolve quantos metros o ponto entrou.
export function dentroDoMuro(x, z) {
  for (const p of PORTOS) {
    const { f, a } = noPorto(p, x, z);
    if (f < 0 && f > -60 && Math.abs(a) < CAIS.meio) return -f;
    if (f > MOLHE.f0 && f < MOLHE.f1 + MOLHE.meia) { const d = MOLHE.meia - Math.abs(a - MOLHE.a); if (d > 0) return Math.min(d, MOLHE.f1 + MOLHE.meia - f); }
  }
  return 0;
}

// ---------- Ondas ----------
// Um pequeno "espectro": ondas longas e curtas, vindas de lados parecidos, cada uma na velocidade que a
// física manda para o seu comprimento. [comprimento, direção em graus, peso]
export const ESPECTRO = [[118, 20, 0.44], [71, -12, 0.27], [43, 48, 0.16], [27, -38, 0.09], [17, 5, 0.05]].map(([L, g, peso]) => {
  const k = (2 * Math.PI) / L; const r = (g * Math.PI) / 180;
  return { kx: Math.cos(r) * k, kz: Math.sin(r) * k, w: Math.sqrt(9.81 * k), peso, k };
});
// perto da praia e dentro dos portos o mar fica manso
export function abrigo(x, z, h = altura(x, z)) {
  let c = suave(-0.5, -15, h) || 0;
  for (const p of PORTOS) c *= misturar(0.22, 1, suave(260, 700, Math.hypot(x - p.x, z - p.z)));
  return c;
}
export function alturaDaOnda(x, z, t, forca) {
  let y = 0;
  for (const o of ESPECTRO) y += o.peso * (1.6 * Math.exp(Math.sin(o.kx * x + o.kz * z - o.w * t) - 1) - 0.75);
  return y * forca;
}

// ---------- Tempo e hora ----------
export const HORAS = [{ id: 'manha', nome: 'Manhã', icone: '🌅' }, { id: 'tarde', nome: 'Meio-dia', icone: '☀️' }, { id: 'por', nome: 'Pôr do sol', icone: '🌇' }, { id: 'noite', nome: 'Noite', icone: '🌙' }];
export const TEMPOS = [
  { id: 'sol', nome: 'Aberto', icone: '🌤️', onda: 1.1 }, { id: 'nuvens', nome: 'Nuvens', icone: '⛅', onda: 1.7 },
  { id: 'chuva', nome: 'Chuva', icone: '🌧️', onda: 2.4 }, { id: 'tempestade', nome: 'Tempestade', icone: '⛈️', onda: 4.2 },
];

// Onde nascem as árvores: longe do cais, fora das ladeiras e das praias molhadas.
export function arvores() {
  const r = semente(41); const lista = [];
  for (const i of ILHAS) {
    const n = { pedras: 6, dunas: 170, coqueiral: 1100, farol: 600, vulcao: 900, verde: 130, tartaruga: 90, pinheiros: 320 }[i.id] ?? 1500;
    for (let k = 0; k < n; k++) {
      const a = r() * 6.283; const d = Math.sqrt(r()) * i.raio; const x = i.x + Math.cos(a) * d; const z = i.z + Math.sin(a) * d; const h = altura(x, z); const s = r(); const g = r() * 6.283; const c = r();
      if (h < 2.2 || h > (i.id === 'vulcao' ? 190 : 420)) continue;
      if (Math.hypot(altura(x + 6, z) - h, altura(x, z + 6) - h) > 4.2) continue;
      if (PORTOS.some((p) => { const q = noPorto(p, x, z); return q.f > -CAIS.fundo - 130 && Math.abs(q.a) < CAIS.meio + 30; })) continue;
      lista.push({ x, y: h - 0.3, z, tipo: h < 7 || i.id === 'coqueiral' || i.id === 'dunas' ? 'coqueiro' : (i.id === 'serrano' && h > 90 - s * 50) || i.id === 'pinheiros' || (i.id === 'farol' && s > 0.45) ? 'pinheiro' : 'copa', escala: 0.85 + s * 0.7, giro: g, cor: c });
    }
  }
  return lista;
}
// As casinhas da vila atrás de cada porto.
export function casas() {
  const r = semente(12); const lista = [];
  for (const p of PORTOS) for (let k = 0; k < 46; k++) {
    const f = -CAIS.fundo - 14 - r() * 120; const a = (r() - 0.5) * 2 * (CAIS.meio - 10); const q = doPorto(p, f, a); const h = altura(q.x, q.z);
    const c = { x: q.x, y: h, z: q.z, larg: 8 + r() * 5, fundo: 7 + r() * 3, alto: 4 + r() * 4, giro: (r() - 0.5) * 0.5, cor: Math.floor(r() * 6) };
    if (h < 2 || h > 70 || lista.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 15)) continue;
    lista.push(c);
  }
  return lista;
}
