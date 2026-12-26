// Os veículos compridos da corrida em 3D, um por cenário: ônibus sanfonado (Cidade), trenzinho da
// praia, vagão de madeira (Floresta), trem enfeitado (Neve), vagão de biscoito (Doces), carrinhos da
// montanha-russa (Parque), carroção (Deserto) e módulo lunar (Lua), com a rampa de cada um.
// Cada vagão é uma geometria só (peças fundidas, cores nos vértices), guardada e reaproveitada:
// um veículo de três vagões são quatro chamadas de desenho, com a rampa. No Natal ganham guirlanda,
// laço e luzinhas no teto. Os que vêm de frente trazem o aviso ⚠️ e a faixa laranja no chão.
import { THREE, FAIXA, textura, toon, fundir, pBox, pCil, pBola, pCone, pAnel, matVertices, matLuzes } from './base.js';
import { ALTURA_VAGAO as H, RAMPA, COMP_CARRO } from '../corrida-vagoes.js';
import { avisos, faixaComprida } from './moveis.js';

const L = FAIXA * 0.86;
// anel com poucos lados (para os arcos e as rodas de madeira: menos triângulos)
const anelSimples = (raio, tubo, c, p, r, arco = Math.PI * 2, s) => ({ g: new THREE.TorusGeometry(raio, tubo, 4, 12, arco), c, p, r, s });
const C = COMP_CARRO;
const R90 = Math.PI / 2;

// rodas dos dois lados, em z0 e z1
function rodas(lista, raio, cor, cubo, zs, y = raio) {
  for (const z of zs) for (const lado of [-1, 1]) {
    lista.push(pCil(raio, raio, 0.16, cor, [lado * (L / 2 - 0.02), y, z], [0, 0, R90], 14));
    lista.push(pCil(raio * 0.45, raio * 0.45, 0.18, cubo, [lado * (L / 2 - 0.01), y, z], [0, 0, R90], 10));
  }
}
// faixa de janelas dos dois lados
function janelas(lista, n, y, alt, cor, z0 = 0.5, z1 = C - 0.5) {
  const passo = (z1 - z0) / n;
  for (let k = 0; k < n; k++) for (const lado of [-1, 1]) lista.push(pBox(0.04, alt, passo * 0.78, cor, [lado * (L / 2 + 0.005), y, z0 + passo * (k + 0.5)]));
}

// ---------- Os vagões de cada cenário (primeiro: o da frente, com a "cara") ----------
const DESENHOS = {
  cidade(primeiro) {
    const p = [];
    const azul = 0x2f8fff; const branco = 0xf4f6fb;
    p.push(pBox(L, 0.8, C - 0.4, azul, [0, 0.7, (C - 0.4) / 2]));
    p.push(pBox(L, 0.52, C - 0.4, branco, [0, 1.36, (C - 0.4) / 2]));
    p.push(pBox(L - 0.06, 0.08, C - 0.4, branco, [0, H - 0.04, (C - 0.4) / 2])); // teto (onde ela corre)
    p.push(pBox(L + 0.01, 0.07, C - 0.4, 0xffd34d, [0, 0.98, (C - 0.4) / 2]));
    janelas(p, 4, 1.34, 0.4, 0x223a55, 0.3, C - 0.7);
    // sanfona entre as partes
    for (let k = 0; k < 4; k++) p.push(pBox(L - 0.14, 1.32, 0.08, k % 2 ? 0x2b2f3a : 0x4a505c, [0, 0.98, C - 0.36 + k * 0.1]));
    rodas(p, 0.3, 0x2b2e38, 0xd4d9e2, [1.1, C - 1.4]);
    if (primeiro) {
      p.push(pBox(L - 0.12, 0.62, 0.04, 0x8fd3ff, [0, 1.22, -0.01])); // para-brisa
      p.push(pBox(L - 0.4, 0.14, 0.05, 0x111111, [0, 1.6, -0.02])); // letreiro
      p.push(pBox(L - 0.6, 0.08, 0.06, 0xff9a1f, [0, 1.6, -0.03]));
      for (const lado of [-1, 1]) p.push(pBox(0.2, 0.1, 0.05, 0xfff6c0, [lado * (L / 2 - 0.2), 0.62, -0.02]));
      p.push(pBox(L + 0.04, 0.16, 0.12, 0x5a6170, [0, 0.36, 0]));
    }
    return p;
  },
  praia(primeiro) {
    const p = [];
    p.push(pBox(L, 0.36, C - 0.3, 0xff5a5a, [0, 0.55, C / 2]));
    p.push(pBox(L + 0.02, 0.06, C - 0.3, 0xffffff, [0, 0.75, C / 2]));
    // bancos e encostos
    for (let k = 0; k < 3; k++) {
      p.push(pBox(L - 0.2, 0.12, 0.5, 0x3fb6a8, [0, 0.86, 1 + k * 1.7]));
      p.push(pBox(L - 0.2, 0.42, 0.08, 0x3fb6a8, [0, 1.06, 1.24 + k * 1.7]));
    }
    for (const z of [0.2, C - 0.2]) for (const lado of [-1, 1]) p.push(pCil(0.04, 0.04, 0.95, 0xffffff, [lado * (L / 2 - 0.06), 1.17, z], undefined, 8));
    // toldo listrado (o teto)
    for (let k = 0; k < 10; k++) p.push(pBox(L + 0.12, 0.1, (C - 0.1) / 10, k % 2 ? 0xffffff : 0x3fb6a8, [0, H - 0.05, 0.05 + ((k + 0.5) * (C - 0.1)) / 10]));
    for (let k = 0; k < 10; k++) for (const lado of [-1, 1]) p.push(pCone(0.1, 0.18, k % 2 ? 0x3fb6a8 : 0xffffff, [lado * (L / 2 + 0.06), H - 0.17, 0.35 + k * 0.58], [Math.PI, 0, 0], 3));
    rodas(p, 0.26, 0x2b2e38, 0xffd34d, [0.9, C - 0.9]);
    if (primeiro) {
      // carinha do trenzinho: frente amarela com olhos e sorriso
      p.push(pBox(L, 0.62, 0.3, 0xffd34d, [0, 0.98, 0.15]));
      for (const lado of [-1, 1]) {
        p.push(pBola(0.12, 0xffffff, [lado * 0.3, 1.12, -0.02], [1, 1, 0.4]));
        p.push(pBola(0.06, 0x2b2118, [lado * 0.3, 1.1, -0.06], [1, 1, 0.4]));
      }
      p.push(pAnel(0.16, 0.03, 0xe8452c, [0, 0.9, -0.02], [0, 0, Math.PI], Math.PI));
      p.push(pCil(0.09, 0.12, 0.2, 0xe8452c, [0.4, H + 0.1, 0.5]));
    }
    return p;
  },
  floresta(primeiro) {
    const p = [];
    p.push(pBox(L, 1.1, C - 0.3, 0x9a6b3e, [0, 0.95, C / 2]));
    for (let k = 0; k < 5; k++) p.push(pBox(L + 0.02, 0.04, C - 0.3, 0x7a4f2c, [0, 0.5 + k * 0.22, C / 2]));
    for (const z of [0.4, C / 2, C - 0.4]) for (const lado of [-1, 1]) p.push(pBox(0.04, 1.1, 0.12, 0x5a3a22, [lado * (L / 2 + 0.02), 0.95, z]));
    p.push(pBox(L + 0.1, 0.18, C - 0.1, 0x6e4426, [0, H - 0.09, C / 2])); // teto de tábuas
    p.push(pBox(L - 0.3, 0.04, C - 0.6, 0x7f5634, [0, H + 0.005, C / 2]));
    janelas(p, 3, 1.15, 0.3, 0xffd98a, 0.6, C - 0.6);
    rodas(p, 0.3, 0x3a3a40, 0x9aa0ad, [1, C - 1]);
    if (primeiro) {
      p.push(pBox(L - 0.2, 0.08, 0.04, 0x5a3a22, [0, 1.1, -0.01], [0, 0, 0.7]));
      p.push(pBox(L - 0.2, 0.08, 0.04, 0x5a3a22, [0, 1.1, -0.01], [0, 0, -0.7]));
      p.push(pBox(0.18, 0.26, 0.18, 0x2b2b30, [0, 1.52, -0.08])); // lampião
      p.push(pBox(0.12, 0.16, 0.2, 0xffd36b, [0, 1.52, -0.08]));
    }
    return p;
  },
  neve(primeiro) {
    const p = [];
    p.push(pBox(L, 1.18, C - 0.3, 0xc8352a, [0, 0.92, C / 2]));
    for (const y of [0.42, 1.3]) p.push(pBox(L + 0.02, 0.06, C - 0.3, 0xffd34d, [0, y, C / 2]));
    p.push(pBox(L + 0.1, 0.14, C - 0.1, 0x2f7d46, [0, H - 0.13, C / 2]));
    p.push(pBox(L - 0.05, 0.08, C - 0.3, 0xffffff, [0, H - 0.03, C / 2])); // neve no teto
    for (let k = 0; k < 6; k++) p.push(pBola(0.1, 0xffffff, [((k % 3) - 1) * 0.4, H - 0.02, 0.6 + k * 0.9], [1.4, 0.45, 1.4], 8));
    janelas(p, 3, 1.0, 0.36, 0xffe9a0, 0.6, C - 0.6);
    rodas(p, 0.28, 0x2b2e38, 0xffd34d, [1, C - 1]);
    if (primeiro) {
      // locomotiva: caldeira redonda na frente, chaminé e sino dourado
      p.push(pCil(0.5, 0.5, 1.6, 0x2b2e38, [0, 0.95, 0.4], [R90, 0, 0], 16));
      p.push(pCil(0.52, 0.52, 0.08, 0xffd34d, [0, 0.95, -0.38], [R90, 0, 0], 16));
      p.push(pBola(0.16, 0xfff6c0, [0, 1.05, -0.42], [1, 1, 0.5]));
      p.push(pBox(L - 0.2, 0.18, 0.2, 0xffd34d, [0, 0.3, -0.25]));
    }
    return p;
  },
  doces(primeiro) {
    const p = [];
    p.push(pBox(L, 1.16, C - 0.3, 0xd89a5b, [0, 0.92, C / 2]));
    // furinhos do biscoito
    for (let k = 0; k < 8; k++) for (const lado of [-1, 1]) p.push(pBox(0.03, 0.07, 0.07, 0x9a5f2c, [lado * (L / 2 + 0.005), 0.6 + (k % 3) * 0.32, 0.5 + k * 0.65]));
    // cobertura rosa escorrendo e o teto de glacê
    p.push(pBox(L + 0.08, 0.16, C - 0.2, 0xff9fcf, [0, H - 0.08, C / 2]));
    for (let k = 0; k < 9; k++) for (const lado of [-1, 1]) p.push(pBola(0.08, 0xff9fcf, [lado * (L / 2 + 0.03), H - 0.2 - (k % 2) * 0.08, 0.4 + k * 0.65], [0.6, 1.4, 1], 5));
    const cores = [0xff3b5c, 0x35c46a, 0xffd21f, 0x3fb6ff, 0x9b5cff];
    for (let k = 0; k < 10; k++) p.push(pBox(0.05, 0.12, 0.04, cores[k % 5], [((k % 3) - 1) * 0.42, H + 0.01, 0.4 + k * 0.55], [0, k, R90]));
    rodas(p, 0.28, 0xffffff, 0xff4f8b, [1, C - 1]);
    if (primeiro) {
      p.push(pBox(L - 0.1, 0.9, 0.04, 0xfff2fb, [0, 0.95, -0.01]));
      for (const lado of [-1, 1]) p.push(pBola(0.13, cores[lado > 0 ? 0 : 3], [lado * 0.32, 1.1, -0.03], [1, 1, 0.4]));
      p.push(pAnel(0.14, 0.03, 0xff4f8b, [0, 0.85, -0.04], [0, 0, Math.PI], Math.PI));
    }
    return p;
  },
  parque(primeiro, k = 0) {
    const p = [];
    const cor = [0xe5233a, 0x3e8bff, 0xffc531, 0x35c46a][k % 4];
    p.push(pBox(L - 0.2, 0.25, C - 0.2, 0x5a6170, [0, 0.3, C / 2])); // chassi nos trilhos
    p.push(pBox(L, 1.0, C - 0.6, cor, [0, 0.92, C / 2]));
    p.push(pBox(L + 0.02, 0.08, C - 0.6, 0xffffff, [0, 1.2, C / 2]));
    for (let j = 0; j < 4; j++) for (const lado of [-1, 1]) p.push(pBox(0.03, 0.14, 0.14, 0xffffff, [lado * (L / 2 + 0.01), 0.85, 0.8 + j * 1.45], [0, 0, R90 / 2]));
    p.push(pBox(L - 0.02, 0.24, C - 0.5, 0x2b2b3a, [0, H - 0.12, C / 2])); // capota acolchoada (o teto)
    for (let j = 0; j < 5; j++) p.push(pBox(L - 0.1, 0.03, 0.06, cor, [0, H + 0.005, 0.7 + j * 1.15]));
    rodas(p, 0.18, 0x9aa0ad, 0x2b2e38, [0.8, C - 0.8], 0.2);
    if (primeiro) {
      p.push(pBox(L - 0.1, 0.5, 0.3, 0xffc531, [0, 0.8, 0.1]));
      for (const lado of [-1, 1]) p.push(pBola(0.12, 0xfff6c0, [lado * 0.4, 0.95, -0.06], [1, 1, 0.5]));
      p.push(pCone(0.18, 0.3, 0xffffff, [0, 1.05, -0.08], [-R90, 0, 0], 5));
    }
    return p;
  },
  deserto(primeiro) {
    const p = [];
    p.push(pBox(L, 0.42, C - 0.3, 0x8a5a34, [0, 0.72, C / 2]));
    for (let k = 0; k < 3; k++) p.push(pBox(L + 0.02, 0.04, C - 0.3, 0x6e4426, [0, 0.58 + k * 0.13, C / 2]));
    // lona em arco (o alto dela fica em 1,7)
    p.push({ g: new THREE.CylinderGeometry(0.78, 0.78, C - 0.5, 10, 1, false, -R90, Math.PI), c: 0xf2e3c4, p: [0, 0.92, C / 2], r: [R90, 0, 0], s: [L / 2 / 0.78, 1, 1] });
    for (let k = 0; k < 5; k++) p.push(anelSimples(0.79, 0.03, 0x8a5a34, [0, 0.92, 0.4 + k * 1.3], [0, 0, 0], Math.PI, [L / 2 / 0.78, 1, 1]));
    p.push(pBox(0.3, 0.02, C - 0.6, 0xe9d4ac, [0, H - 0.01, C / 2]));
    // rodas grandes de madeira com raios
    for (const z of [1, C - 1]) for (const lado of [-1, 1]) {
      p.push(anelSimples(0.36, 0.05, 0x5e3a1e, [lado * (L / 2 + 0.04), 0.38, z], [0, R90, 0]));
      for (let j = 0; j < 3; j++) p.push(pBox(0.04, 0.7, 0.04, 0x5e3a1e, [lado * (L / 2 + 0.04), 0.38, z], [(j * Math.PI) / 3, 0, 0]));
    }
    if (primeiro) {
      p.push(pBox(L, 0.42, 0.06, 0x6e4426, [0, 1.05, 0.04]));
      p.push(pBox(0.08, 0.08, 0.9, 0x5e3a1e, [0, 0.5, -0.4]));
      p.push(pBola(0.12, 0xffd34d, [0, 1.35, 0.0], [1, 1, 0.5]));
    }
    return p;
  },
  lua(primeiro) {
    const p = [];
    // módulo: cilindro branco deitado, com a faixa de janelas azuis
    p.push({ g: new THREE.CylinderGeometry(0.8, 0.8, C - 0.4, 18), c: 0xf4f6fb, p: [0, 0.9, C / 2], r: [R90, 0, 0], s: [L / 2 / 0.8, 1, 1] });
    for (let k = 0; k < 4; k++) p.push(pCil(0.81, 0.81, 0.08, 0x9aa3b5, [0, 0.9, 0.5 + k * 1.65], [R90, 0, 0], 18, [L / 2 / 0.8, 1, 1]));
    for (let k = 0; k < 4; k++) for (const lado of [-1, 1]) p.push(pBox(0.05, 0.22, 0.6, 0x5ae6ff, [lado * (L / 2 - 0.02), 1.05, 1.2 + k * 1.3]));
    p.push(pBox(0.5, 0.05, C - 0.8, 0xd8dce6, [0, H - 0.02, C / 2])); // passarela no alto
    p.push(pBox(L - 0.3, 0.2, C - 0.6, 0xd9a83a, [0, 0.2, C / 2])); // base dourada
    rodas(p, 0.22, 0x5a6170, 0x5ae6ff, [0.9, C - 0.9]);
    if (primeiro) {
      p.push({ g: new THREE.SphereGeometry(0.8, 16, 10, 0, Math.PI * 2, 0, R90), c: 0xf4f6fb, p: [0, 0.9, 0.2], r: [-R90, 0, 0], s: [L / 2 / 0.8, 1, 0.5] });
      p.push(pBola(0.32, 0x1c3f8f, [0, 1.0, -0.15], [1.2, 0.8, 0.5]));
      p.push(pCil(0.02, 0.02, 0.5, 0x9aa3b5, [0.35, H + 0.2, 0.8], undefined, 6));
      p.push(pBola(0.06, 0xff4f5e, [0.35, H + 0.47, 0.8]));
    }
    return p;
  },
};

// Natal: guirlanda com laço na frente e luzinhas nas beiradas do teto
const CORES_LUZ = [0xff3b3b, 0xffd21f, 0x35e06a, 0x3fb6ff, 0xff7af0];
function enfeiteNatal(p, primeiro) {
  if (!primeiro) return;
  p.push(pAnel(0.28, 0.08, 0x2f7d46, [0, 1.15, -0.1]));
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; p.push(pBola(0.04, k % 2 ? 0xff3b3b : 0xffd21f, [Math.cos(a) * 0.28, 1.15 + Math.sin(a) * 0.28, -0.17])); }
  p.push(pBola(0.09, 0xe5233a, [0, 0.86, -0.14], [1.6, 1, 0.6]));
  for (const lado of [-1, 1]) p.push(pCone(0.07, 0.22, 0xe5233a, [lado * 0.12, 0.74, -0.14], [0, 0, lado * 0.4], 6));
}
function luzesNatal() {
  const p = [];
  for (let k = 0; k < 9; k++) for (const lado of [-1, 1]) p.push(pBola(0.045, CORES_LUZ[(k + (lado > 0 ? 2 : 0)) % 5], [lado * (L / 2 + 0.02), H - 0.06, 0.3 + k * 0.68], undefined, 6));
  return fundir(p);
}

// geometrias guardadas (não são liberadas quando o veículo sai da pista)
const CACHE = new Map();
const recursos = new Set();
export const recursosDosVagoes = () => recursos;
function guardar(chave, fazer) {
  let g = CACHE.get(chave);
  if (!g) { g = fazer(); CACHE.set(chave, g); recursos.add(g); if (g.isTexture) recursos.add(g); }
  return g;
}
function geoCarro(tema, primeiro, k, natal) {
  const d = DESENHOS[tema] ? tema : 'cidade';
  const variante = d === 'parque' ? k % 4 : 0;
  return guardar(`${d}|${primeiro}|${variante}|${natal}`, () => {
    const p = DESENHOS[d](primeiro, variante);
    if (natal) enfeiteNatal(p, primeiro);
    return fundir(p);
  });
}

// ---------- Rampa: cunha com o desenho de cada cenário ----------
const DESENHO_RAMPA = {
  cidade: (ctx, w, h) => { ctx.fillStyle = '#ffd21f'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#2b2b30'; for (let y = -64; y < h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w / 2, y + 40); ctx.lineTo(w, y); ctx.lineTo(w, y + 24); ctx.lineTo(w / 2, y + 64); ctx.lineTo(0, y + 24); ctx.fill(); } },
  praia: (ctx, w, h) => { for (let y = 0; y < h; y += 32) { ctx.fillStyle = (y / 32) % 2 ? '#e0b07a' : '#d49a5e'; ctx.fillRect(0, y, w, 30); ctx.fillStyle = '#8a5a2b'; ctx.fillRect(0, y + 30, w, 2); } ctx.fillStyle = '#3fb6a8'; ctx.fillRect(0, 0, 10, h); ctx.fillRect(w - 10, 0, 10, h); },
  floresta: (ctx, w, h) => { for (let y = 0; y < h; y += 28) { ctx.fillStyle = (y / 28) % 2 ? '#9a6b3e' : '#86592f'; ctx.fillRect(0, y, w, 26); ctx.fillStyle = '#5a3a22'; ctx.fillRect(0, y + 26, w, 2); ctx.fillRect(14, y + 10, 4, 4); ctx.fillRect(w - 18, y + 10, 4, 4); } },
  neve: (ctx, w, h) => { ctx.fillStyle = '#d8ecfa'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#e5484d'; for (let y = 0; y < h; y += 48) ctx.fillRect(0, y, w, 14); ctx.fillStyle = '#ffffff'; for (let y = 14; y < h; y += 48) ctx.fillRect(0, y, w, 6); },
  doces: (ctx, w, h) => { ctx.fillStyle = '#6b3a1f'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#8a4e2a'; for (let y = 4; y < h; y += 40) for (let x = 4; x < w; x += 64) ctx.fillRect(x, y, 56, 32); ctx.fillStyle = '#ff9fcf'; ctx.fillRect(0, 0, w, 10); },
  parque: (ctx, w, h) => { const c = ['#e5233a', '#ff9a1f', '#ffd21f', '#35c46a', '#3e8bff', '#9b5cff']; for (let y = 0; y < h; y += 24) { ctx.fillStyle = c[(y / 24) % 6]; ctx.fillRect(0, y, w, 24); } },
  deserto: (ctx, w, h) => { for (let y = 0; y < h; y += 30) { ctx.fillStyle = (y / 30) % 2 ? '#b07a42' : '#a06c38'; ctx.fillRect(0, y, w, 28); ctx.fillStyle = '#5e3a1e'; ctx.fillRect(0, y + 28, w, 2); } ctx.fillStyle = 'rgba(240,200,130,.5)'; ctx.fillRect(0, h - 40, w, 40); },
  lua: (ctx, w, h) => { ctx.fillStyle = '#9aa3b5'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#6c7486'; ctx.lineWidth = 3; for (let y = 0; y < h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); } ctx.fillStyle = '#5ae6ff'; for (let y = 20; y < h; y += 64) { ctx.beginPath(); ctx.moveTo(w / 2, y); ctx.lineTo(w / 2 + 22, y + 22); ctx.lineTo(w / 2 - 22, y + 22); ctx.fill(); } },
};
function geoRampa() {
  return guardar('rampa', () => {
    const w = L / 2;
    // cunha: rampa (com textura), fundo, lados e as costas (escondidas pelo vagão)
    const P = [
      [-w, 0, 0], [w, 0, 0], [w, H, RAMPA], [-w, 0, 0], [w, H, RAMPA], [-w, H, RAMPA], // rampa
      [-w, 0, 0], [-w, H, RAMPA], [-w, 0, RAMPA], // lado esquerdo
      [w, 0, 0], [w, 0, RAMPA], [w, H, RAMPA], // lado direito
    ];
    const UV = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1], [0, 0], [0.3, 1], [0, 1], [0, 0], [0, 1], [0.3, 1]];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(UV.flat(), 2));
    g.computeVertexNormals();
    return g;
  });
}
function matRampa(tema) {
  const d = DESENHO_RAMPA[tema] ? tema : 'cidade';
  return guardar(`mat-rampa-${d}`, () => {
    const t = textura(128, 256, DESENHO_RAMPA[d]);
    recursos.add(t);
    const m = toon(0xffffff, { map: t, side: THREE.DoubleSide });
    return m;
  });
}

// Monta o veículo inteiro: rampa (se tiver) e os vagões em fila. A origem fica na frente (z = 0).
export function criarVagao3D(o, tema, natal = false) {
  const g = new THREE.Group();
  const mat = matVertices();
  if (o.rampa) {
    const r = new THREE.Mesh(geoRampa(), matRampa(tema));
    r.receiveShadow = true; r.castShadow = true;
    g.add(r);
  }
  const luzes = natal ? guardar('luzes-natal', luzesNatal) : null;
  for (let k = 0; k < o.carros; k++) {
    const m = new THREE.Mesh(geoCarro(tema, k === 0, k, natal), mat);
    m.position.z = o.rampa + k * C;
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
    if (luzes) { const l = new THREE.Mesh(luzes, matLuzes()); l.position.z = m.position.z; g.add(l); }
  }
  if (o.vz) {
    // vem de frente: ⚠️ pequeno no alto e a faixa laranja no chão até perto da menina
    const av = avisos(g, H + 0.5);
    const esticar = faixaComprida(av);
    g.userData.animar = (ob, t) => {
      const longe = ob.z > 1.5;
      av.placa.visible = longe; av.marca.visible = longe;
      const pulso = 0.5 + 0.5 * Math.sin(t * 10);
      av.placa.material.opacity = 0.65 + 0.35 * pulso;
      av.marca.material.opacity = 0.5 + 0.4 * pulso;
      esticar(ob);
      g.position.y = Math.abs(Math.sin(t * 9)) * 0.015;
    };
  }
  return g;
}
