// Peças comuns do 3D: medidas da pista, texturas desenhadas na hora e materiais.
import * as THREE from '../../vendor/three.module.min.js';

export { THREE };
export const FAIXA = 1.6; // largura de cada faixa, em metros
// Com a câmera olhando para a frente (+z), a esquerda da tela é +x: a faixa 0 fica em +x.
export const xDe = (f) => (1 - f) * FAIXA;
export const LARG_RUA = FAIXA * 3 + 0.4;
export const CALCADA = 2.2;
export const COMP_CENA = 130;
export const INICIO = -12; // onde o cenário começa, atrás da câmera

export function textura(w, h, desenhar, repetir = false) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  desenhar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repetir) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
  return t;
}

export function ruido(ctx, w, h, n, cor, tam = 2) {
  ctx.fillStyle = cor;
  for (let k = 0; k < n; k++) ctx.fillRect(Math.random() * w, Math.random() * h, tam, tam);
}

// Material "desenho animado" para o cenário: poucas faixas de luz.
let GRADIENTE = null;
export function toon(cor, extra = {}) {
  if (!GRADIENTE) {
    GRADIENTE = new THREE.DataTexture(new Uint8Array([84, 118, 160, 200, 234, 255]), 6, 1, THREE.RedFormat); // passagem suave da sombra para a luz
    GRADIENTE.minFilter = THREE.LinearFilter; GRADIENTE.magFilter = THREE.LinearFilter; GRADIENTE.needsUpdate = true;
  }
  return new THREE.MeshToonMaterial({ color: cor, gradientMap: GRADIENTE, ...extra });
}

// Mesmo material, mas reaproveitado entre todas as peças da mesma cor: os cenários têm milhares
// de peças, e um material para cada uma deixava a troca de cenário travando. Só para quem não
// muda o material depois (cor, transparência...) e não usa textura própria.
const TOONS = new Map();
export function toonFixo(cor, extra = {}) {
  if (extra.map || extra.alphaMap || extra.emissiveMap) return toon(cor, extra);
  const chave = `${cor}|${JSON.stringify(extra)}`;
  let m = TOONS.get(chave);
  if (!m) { m = toon(cor, extra); m.userData.compartilhado = true; TOONS.set(chave, m); }
  return m;
}

// Material dos personagens: desenho animado de cores chapadas, com luz e sombra em três faixas suaves.
let GRADIENTE_P = null;
export function desenho({ roughness, metalness, ...params } = {}) {
  if (!GRADIENTE_P) {
    // rampa suave (sem degraus duros): sombra quente, meio-tom e luz, como numa ilustração de animação
    GRADIENTE_P = new THREE.DataTexture(new Uint8Array([118, 150, 190, 225, 246, 255]), 6, 1, THREE.RedFormat);
    GRADIENTE_P.minFilter = THREE.LinearFilter; GRADIENTE_P.magFilter = THREE.LinearFilter; GRADIENTE_P.needsUpdate = true;
  }
  return new THREE.MeshToonMaterial({ gradientMap: GRADIENTE_P, ...params });
}

export const sombrear = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

let BRILHO = null;
// Textura calculada ponto a ponto, sem passar por um canvas: o Safari do iPhone suja o que sai do canvas
// com pontinhos (proteção contra rastreamento), e nos brilhos macios isso aparece como confete.
// cor(x, y) recebe de -1 a 1 (y para cima) e devolve [r, g, b, a] de 0 a 1.
export function texturaPura(n, cor) {
  const px = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = cor(((i + 0.5) / n) * 2 - 1, ((j + 0.5) / n) * 2 - 1); for (let q = 0; q < 4; q++) px[(j * n + i) * 4 + q] = Math.round(Math.max(0, Math.min(1, c[q])) * 255); }
  const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export function texBrilho() {
  BRILHO ??= texturaPura(128, (x, y) => [1, 1, 1, 1 - Math.hypot(x, y)]);
  return BRILHO;
}

// Libera a memória de um grupo inteiro (geometrias, materiais e texturas próprias).
export function descartar(obj, manter = new Set()) {
  obj.traverse((x) => {
    if (x.geometry && !manter.has(x.geometry)) x.geometry.dispose();
    const mats = Array.isArray(x.material) ? x.material : x.material ? [x.material] : [];
    for (const m of mats) {
      if (manter.has(m) || m.userData.compartilhado) continue;
      if (m.map && !manter.has(m.map)) m.map.dispose();
      m.dispose();
    }
  });
}

// Junta várias peças numa geometria só, com a cor de cada peça nos vértices: o veículo, o túnel ou a
// árvore de Natal inteiros viram uma única chamada de desenho (bom para o celular).
// partes: [{ g: geometria, c: cor, p: [x, y, z], r: [x, y, z], s: [x, y, z] }]. As geometrias de
// entrada são liberadas depois.
export function fundir(partes) {
  const pos = []; const nor = []; const cor = [];
  const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler();
  const v = new THREE.Vector3(); const sc = new THREE.Vector3(); const c = new THREE.Color();
  for (const pt of partes) {
    const base = pt.g.index ? pt.g.toNonIndexed() : pt.g.clone();
    e.set(...(pt.r ?? [0, 0, 0])); q.setFromEuler(e);
    m.compose(v.set(...(pt.p ?? [0, 0, 0])), q, sc.set(...(pt.s ?? [1, 1, 1])));
    base.applyMatrix4(m);
    if (!base.attributes.normal) base.computeVertexNormals();
    const P = base.attributes.position; const N = base.attributes.normal;
    c.setHex(pt.c);
    for (let k = 0; k < P.count; k++) {
      pos.push(P.getX(k), P.getY(k), P.getZ(k));
      nor.push(N.getX(k), N.getY(k), N.getZ(k));
      cor.push(c.r, c.g, c.b);
    }
    base.dispose(); pt.g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  g.computeBoundingSphere();
  return g;
}

// Atalhos para as peças de fundir().
export const pBox = (w, h, d, c, p, r, s) => ({ g: new THREE.BoxGeometry(w, h, d), c, p, r, s });
export const pCil = (r1, r2, h, c, p, r, seg = 12, s) => ({ g: new THREE.CylinderGeometry(r1, r2, h, seg), c, p, r, s });
export const pBola = (raio, c, p, s, seg = 10) => ({ g: new THREE.SphereGeometry(raio, seg, Math.max(6, Math.round(seg * 0.7))), c, p, s });
export const pCone = (raio, h, c, p, r, seg = 10, s) => ({ g: new THREE.ConeGeometry(raio, h, seg), c, p, r, s });
export const pAnel = (raio, tubo, c, p, r, arco = Math.PI * 2, s) => ({ g: new THREE.TorusGeometry(raio, tubo, 6, 18, arco), c, p, r, s });
// material de cores nos vértices: um só para todas as peças fundidas
export const matVertices = () => toonFixo(0xffffff, { vertexColors: true });
const BRILHA = new Map();
export function matLuzes() {
  let m = BRILHA.get('luzes');
  if (!m) { m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); m.userData.compartilhado = true; BRILHA.set('luzes', m); }
  return m;
}
