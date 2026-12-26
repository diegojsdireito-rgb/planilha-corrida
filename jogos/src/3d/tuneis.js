// Túneis da corrida, um jeito para cada cenário: túnel de concreto com luzes amarelas (Cidade),
// túnel de pedra com conchas (Praia), ponte coberta de madeira com lampiões (Floresta), túnel de
// gelo com luzes azuis (Neve), túnel de chocolate com balas (Doces), túnel do trem-fantasma com
// luzes coloridas (Parque), arco de pedra com tochas (Deserto) e tubo de vidro da base (Lua).
// Só enfeite: alto o bastante para ela correr em cima dos veículos e pular lá dentro.
// Paredes, arcos e portais fundidos numa geometria só; as luzinhas, em outra (sem sombra, brilhando).
import { THREE, LARG_RUA, fundir, pBox, pBola, pCil, matVertices, matLuzes } from './base.js';

const X = LARG_RUA / 2 + 0.35; // parede (por fora da calçada da rua)
export const ALTURA_TUNEL = 6.8;
const ESTILOS = {
  cidade: { parede: 0x9aa0a8, arco: 0x6f757e, teto: 0x868c95, portal: 0xc9a98a, luz: [0xffd36b] },
  praia: { parede: 0xe0c08a, arco: 0xc99a5a, teto: 0xd6b47c, portal: 0xf2dca8, luz: [0xff8fb1, 0x5ae6ff, 0xffd34d] },
  floresta: { parede: 0x8a5a34, arco: 0x5e3a1e, teto: 0xa83a2a, portal: 0x6e4426, luz: [0xffc45a] },
  neve: { parede: 0xcfe6f7, arco: 0x9fcbea, teto: 0xe8f4fc, portal: 0xffffff, luz: [0x7fd8ff, 0xffffff, 0x4f8bff] },
  doces: { parede: 0x7a4424, arco: 0xff8fcf, teto: 0x6b3a1f, portal: 0xffb3d4, luz: [0xff3b5c, 0xffd21f, 0x35c46a, 0x3fb6ff] },
  parque: { parede: 0x4a3590, arco: 0xffc531, teto: 0x3a2a70, portal: 0x7b4fd0, luz: [0xff3b5c, 0xffd21f, 0x35e06a, 0x3fb6ff, 0xff7af0] },
  deserto: { parede: 0xc98a4e, arco: 0xa86b38, teto: 0xb97c44, portal: 0xd9a35c, luz: [0xff8a1f] },
  lua: { parede: 0xd8dce6, arco: 0x5a6170, teto: 0xb8c0cc, portal: 0x9aa3b5, luz: [0x5ae6ff] },
};

// Monta o túnel com o comprimento dado (o começo em z = 0).
export function criarTunel(tema, comp) {
  const e = ESTILOS[tema] ?? ESTILOS.cidade;
  const p = []; const luzes = [];
  const H = ALTURA_TUNEL;
  // paredes e teto (o teto é aberto em cima do meio: dá para ver um pouco do céu e não fica escuro demais)
  for (const lado of [-1, 1]) {
    p.push(pBox(0.4, H - 1.2, comp, e.parede, [lado * (X + 0.2), (H - 1.2) / 2, comp / 2]));
    p.push(pBox(1.6, 0.3, comp, e.teto, [lado * (X - 0.5), H - 0.6, comp / 2], [0, 0, lado * -0.5]));
    p.push(pBox(1.8, 0.3, comp, e.teto, [lado * 1.3, H - 0.15, comp / 2], [0, 0, lado * -0.12]));
  }
  // arcos a cada 5 m e luzinhas nas paredes
  for (let z = 0; z <= comp; z += 5) {
    for (const lado of [-1, 1]) {
      p.push(pBox(0.5, H - 1.1, 0.5, e.arco, [lado * (X + 0.05), (H - 1.1) / 2, z]));
      p.push(pBox(1.9, 0.45, 0.5, e.arco, [lado * (X - 0.55), H - 0.55, z], [0, 0, lado * -0.5]));
      p.push(pBox(1.95, 0.4, 0.5, e.arco, [lado * 1.25, H - 0.05, z], [0, 0, lado * -0.12]));
      const cor = e.luz[(Math.round(z / 5) + (lado > 0 ? 1 : 0)) % e.luz.length];
      if (z < comp) luzes.push(pBola(0.12, cor, [lado * (X - 0.05), 2.6, z + 2.5], [1, 1, 1], 8));
      if (z < comp && e.luz.length > 1) for (let k = 0; k < 4; k++) luzes.push(pBola(0.06, e.luz[(k + Math.round(z / 5)) % e.luz.length], [lado * (X - 0.08), 3.7, z + 0.8 + k * 1.1], [1, 1, 1], 6));
    }
    if (z < comp) luzes.push(pBox(0.9, 0.06, 0.18, e.luz[0], [0, H - 0.32, z + 2.5]));
  }
  // portais nas duas bocas, mais largos e enfeitados
  for (const z of [-0.2, comp + 0.2]) {
    for (const lado of [-1, 1]) p.push(pBox(1.0, H + 0.4, 0.7, e.portal, [lado * (X + 0.4), (H + 0.4) / 2, z]));
    p.push(pBox(2 * X + 1.8, 1.0, 0.7, e.portal, [0, H + 0.2, z]));
    for (let k = 0; k < 7; k++) luzes.push(pBola(0.11, e.luz[k % e.luz.length], [-X + (k * 2 * X) / 6, H - 0.35, z - 0.4 * Math.sign(z + 0.1)], [1, 1, 1], 8));
  }
  if (tema === 'floresta' || tema === 'deserto') {
    // lampiões e tochas: um suporte escuro embaixo de cada luz
    for (let z = 2.5; z < comp; z += 5) for (const lado of [-1, 1]) luzes.push(pCil(0.05, 0.05, 0.3, 0x3a2a1a, [lado * (X - 0.05), 2.35, z]));
  }
  const grupo = new THREE.Group();
  const casca = new THREE.Mesh(fundir(p), matVertices());
  casca.receiveShadow = true;
  const brilho = new THREE.Mesh(fundir(luzes), matLuzes());
  grupo.add(casca, brilho);
  return { grupo, casca, brilho };
}
