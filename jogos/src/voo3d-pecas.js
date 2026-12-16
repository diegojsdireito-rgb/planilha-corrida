// Peças comuns do 3D do Céu Aberto: juntar várias formas num desenho só (com a cor em cada vértice,
// para gastar um único "desenho" da placa de vídeo), montar matrizes e algumas texturas.
import { THREE, textura } from './3d/base.js';

export const UP = new THREE.Vector3(0, 1, 0);

// Junta peças { geo, matriz, cor } numa geometria só, com as cores nos vértices.
export function juntar(pecas) {
  let total = 0;
  const partes = pecas.map(({ geo, matriz, cor }) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matriz) g.applyMatrix4(matriz);
    total += g.attributes.position.count;
    return { g, c: new THREE.Color(cor) };
  });
  const pos = new Float32Array(total * 3); const nor = new Float32Array(total * 3); const col = new Float32Array(total * 3);
  let o = 0;
  for (const { g, c } of partes) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    if (!g.attributes.normal) g.computeVertexNormals();
    nor.set(g.attributes.normal.array, o * 3);
    for (let k = 0; k < n; k++) { col[(o + k) * 3] = c.r; col[(o + k) * 3 + 1] = c.g; col[(o + k) * 3 + 2] = c.b; }
    o += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}

// Matriz de posição, giro (em radianos, x/y/z) e escala.
export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

// Formas básicas (de tamanho 1) para montar prédios, bichos e enfeites.
export const FORMAS = {
  caixa: new THREE.BoxGeometry(1, 1, 1),
  cilindro: new THREE.CylinderGeometry(1, 1, 1, 10),
  cilindro6: new THREE.CylinderGeometry(1, 1, 1, 6),
  esfera: new THREE.SphereGeometry(1, 10, 7),
  cone: new THREE.ConeGeometry(1, 1, 8),
  // telhado de duas águas: um prisma de base 1×1 e altura 1, com a cumeeira ao longo de x
  telhado: (() => {
    const g = new THREE.BufferGeometry();
    const p = [
      -0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 1, 0, -0.5, 0, -0.5, 0.5, 1, 0, -0.5, 1, 0, // água norte
      -0.5, 0, 0.5, -0.5, 1, 0, 0.5, 1, 0, -0.5, 0, 0.5, 0.5, 1, 0, 0.5, 0, 0.5, // água sul
      -0.5, 0, -0.5, -0.5, 1, 0, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 1, 0, // oitões
    ];
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    return g;
  })(),
};

// Textura de brilho (luzes): miolo forte e borda suave.
let LUZ = null;
export function texLuz() {
  LUZ ??= textura(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.28, 'rgba(255,255,255,.95)'); g.addColorStop(0.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  });
  return LUZ;
}
