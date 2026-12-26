// Decoração de Natal da corrida (de 1º de dezembro a 6 de janeiro, em todos os cenários): neve caindo,
// varais de luzinhas coloridas piscando nos postes dos dois lados da rua, árvores de Natal com
// presentes e um Papai Noel acenando na calçada. Tudo com poucas chamadas de desenho: as luzinhas e
// os postes são instâncias (uma chamada para cada), e a árvore e o Papai Noel são peças fundidas.
import { THREE, LARG_RUA, CALCADA, COMP_CENA, INICIO, fundir, pBox, pCil, pBola, pCone, matVertices, toonFixo, texBrilho } from './base.js';

export const CORES_LUZINHAS = [0xff3b3b, 0xffd21f, 0x35e06a, 0x3fb6ff, 0xff7af0, 0xff9a1f];
const VAO = 10; // distância entre os postes do varal
const POR_VAO = 9; // luzinhas em cada vão

let GEO_ARVORE = null; let GEO_NOEL = null; let GEO_BRACO = null;
function arvore() {
  GEO_ARVORE ??= fundir([
    pCil(0.1, 0.13, 0.5, 0x6e4426, [0, 0.25, 0]),
    pCone(0.85, 1.0, 0x2f8a4a, [0, 0.95, 0], undefined, 12),
    pCone(0.68, 0.85, 0x34985a, [0, 1.55, 0], undefined, 12),
    pCone(0.48, 0.75, 0x3aa462, [0, 2.1, 0], undefined, 12),
    pCone(0.16, 0.32, 0xffd21f, [0, 2.6, 0], [0, 0, 0], 5), pCone(0.16, 0.32, 0xffd21f, [0, 2.6, 0], [Math.PI, 0, 0], 5),
    ...Array.from({ length: 14 }, (_, k) => {
      const camada = k % 3; const a = k * 2.4; const r = [0.72, 0.55, 0.36][camada]; const y = [0.7, 1.3, 1.85][camada];
      return pBola(0.07, CORES_LUZINHAS[k % CORES_LUZINHAS.length], [Math.cos(a) * r, y, Math.sin(a) * r]);
    }),
    // presentes embaixo
    pBox(0.36, 0.3, 0.36, 0xe5233a, [0.55, 0.15, -0.3], [0, 0.4, 0]), pBox(0.38, 0.06, 0.08, 0xffd21f, [0.55, 0.15, -0.3], [0, 0.4, 0]), pBox(0.08, 0.31, 0.38, 0xffd21f, [0.55, 0.15, -0.3], [0, 0.4, 0]),
    pBox(0.3, 0.26, 0.3, 0x3e8bff, [-0.5, 0.13, 0.2], [0, -0.3, 0]), pBox(0.06, 0.27, 0.32, 0xffffff, [-0.5, 0.13, 0.2], [0, -0.3, 0]),
    pBox(0.26, 0.4, 0.26, 0x35c46a, [0.1, 0.2, -0.6]), pBox(0.28, 0.05, 0.06, 0xff4f8b, [0.1, 0.25, -0.6]),
  ]);
  return GEO_ARVORE;
}
// Papai Noel de desenho, genérico, acenando (o braço é uma peça à parte, que balança)
function noel() {
  GEO_NOEL ??= fundir([
    pCil(0.3, 0.38, 0.7, 0xd8262f, [0, 0.55, 0]), pBox(0.66, 0.1, 0.5, 0x2b2118, [0, 0.55, 0]), pBox(0.14, 0.12, 0.06, 0xffd21f, [0, 0.55, -0.26]),
    pCil(0.1, 0.1, 0.3, 0x2b2118, [-0.13, 0.12, 0]), pCil(0.1, 0.1, 0.3, 0x2b2118, [0.13, 0.12, 0]),
    pBola(0.23, 0xffd2b0, [0, 1.08, 0]), pBola(0.24, 0xffffff, [0, 0.95, -0.06], [1, 0.9, 0.8]),
    pBola(0.04, 0xff8f8f, [0, 1.08, -0.22]), pBola(0.03, 0x2b2118, [-0.08, 1.15, -0.2]), pBola(0.03, 0x2b2118, [0.08, 1.15, -0.2]),
    pCone(0.22, 0.42, 0xd8262f, [0, 1.42, 0], [0.3, 0, 0]), pCil(0.24, 0.24, 0.08, 0xffffff, [0, 1.25, 0]), pBola(0.07, 0xffffff, [0, 1.58, 0.12]),
    pCil(0.08, 0.08, 0.42, 0xd8262f, [-0.36, 0.62, 0], [0, 0, -0.4]), pBola(0.08, 0xffffff, [-0.45, 0.42, 0]),
  ]);
  GEO_BRACO ??= fundir([pCil(0.08, 0.08, 0.42, 0xd8262f, [0, 0.21, 0]), pBola(0.09, 0xffffff, [0, 0.45, 0])]);
  return { corpo: GEO_NOEL, braco: GEO_BRACO };
}
export const recursosDoNatal = () => new Set([GEO_ARVORE, GEO_NOEL, GEO_BRACO].filter(Boolean));

// Enfeita o cenário já montado. ctx: { grupo, add, periodicos } (veja montarCenario).
// Devolve o atualizar (neve caindo e luzinhas piscando).
export function enfeitarNatal(id, { grupo, add, periodicos }) {
  const xPoste = LARG_RUA / 2 + 0.25;
  const vaos = Math.ceil(COMP_CENA / VAO) + 1;
  // postes do varal
  const postes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.06, 2.5, 6), toonFixo(0x5a3a22), vaos * 2);
  const dummy = new THREE.Object3D();
  const cor = new THREE.Color();
  let n = 0;
  for (let k = 0; k < vaos; k++) for (const lado of [-1, 1]) {
    dummy.position.set(lado * xPoste, 1.25, INICIO + k * VAO); dummy.updateMatrix();
    postes.setMatrixAt(n, dummy.matrix); n++;
  }
  // luzinhas penduradas entre os postes, em curva
  const total = vaos * 2 * POR_VAO;
  const luzinhas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ toneMapped: false }), total);
  n = 0;
  for (let k = 0; k < vaos; k++) for (const lado of [-1, 1]) for (let j = 0; j < POR_VAO; j++) {
    const u = (j + 0.5) / POR_VAO;
    dummy.position.set(lado * xPoste, 2.42 - 0.4 * Math.sin(Math.PI * u), INICIO + (k + u) * VAO); dummy.updateMatrix();
    luzinhas.setMatrixAt(n, dummy.matrix); luzinhas.setColorAt(n, cor.setHex(CORES_LUZINHAS[n % CORES_LUZINHAS.length])); n++;
  }
  for (const m of [postes, luzinhas]) { m.frustumCulled = false; grupo.add(m); periodicos.push({ mesh: m, passo: VAO }); }

  // árvores de Natal com presentes nas calçadas e um Papai Noel acenando
  const xArvore = LARG_RUA / 2 + CALCADA * 0.72;
  for (let k = 0; k < 4; k++) for (const lado of [-1, 1]) {
    const a = new THREE.Mesh(arvore(), matVertices()); a.castShadow = true;
    a.position.set(lado * xArvore, 0.15, 0); a.rotation.y = k + lado;
    add(a, INICIO + 14 + k * 32 + (lado > 0 ? 16 : 0));
  }
  const { corpo, braco } = noel();
  const papai = new THREE.Group();
  const c = new THREE.Mesh(corpo, matVertices()); c.castShadow = true;
  const b = new THREE.Mesh(braco, matVertices()); b.position.set(0.32, 0.82, 0);
  papai.add(c, b);
  papai.position.set(-(LARG_RUA / 2 + CALCADA * 0.45), 0.15, 0); papai.rotation.y = Math.PI + 0.5;
  add(papai, INICIO + 60);

  // neve caindo (a Vila da Neve já tem a dela; na Lua não neva)
  let flocos = null; let geo = null; const nf = 320;
  if (id !== 'neve' && id !== 'lua') {
    const pos = new Float32Array(nf * 3);
    for (let k = 0; k < nf; k++) { pos[k * 3] = (Math.random() - 0.5) * 18; pos[k * 3 + 1] = Math.random() * 9; pos[k * 3 + 2] = Math.random() * 30 - 4; }
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    flocos = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, map: texBrilho(), transparent: true, opacity: 0.95, depthWrite: false }));
    flocos.frustumCulled = false;
    grupo.add(flocos);
  }
  let passo = 0; let proxima = 0;
  return (t, dt, vel) => {
    b.rotation.z = -0.4 - 0.5 * (0.5 + 0.5 * Math.sin(t * 6)); // acenando
    if (t >= proxima) {
      // luzinhas piscando: as cores andam pelo varal
      proxima = t + 0.45; passo++;
      for (let k = 0; k < total; k++) luzinhas.setColorAt(k, cor.setHex(CORES_LUZINHAS[(k + passo) % CORES_LUZINHAS.length]));
      luzinhas.instanceColor.needsUpdate = true;
    }
    if (!flocos) return;
    const p = geo.attributes.position;
    for (let k = 0; k < nf; k++) {
      let y = p.getY(k) - dt * (1.1 + (k % 5) * 0.2);
      let z = p.getZ(k) - dt * vel * 0.9;
      if (y < 0) y += 9;
      if (z < -4) z += 30;
      p.setXYZ(k, p.getX(k) + Math.sin(t + k) * dt * 0.3, y, z);
    }
    p.needsUpdate = true;
  };
}
