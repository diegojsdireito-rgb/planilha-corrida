// Céu Aberto em 3D: os quatro aviões (Sabiá, Gavião, Albatroz e Condor), com as partes que mexem
// (hélices, ailerons, flaps, profundor, leme e o trem do Condor), e os efeitos de cada um: a fumaça
// colorida do Gavião e os respingos e a espuma do Albatroz na água (partículas instanciadas, um
// desenho só para cada efeito). Mesmos eixos da física: x direita, y para cima, nariz para -z; as
// rodas (e os flutuadores) ficam onde voo.js põe os pontos de contato.
import { THREE, toon } from './3d/base.js';
import { juntar, M, UP } from './voo3d-pecas.js';

const RAD = Math.PI / 180;

// Tubo de seções (para fuselagens, flutuadores e naceles): cada seção é [z, largura, altura, centro y].
export function fuselagem(secoes, n = 12) {
  const pos = []; const idx = [];
  for (const [z, w, h, yc] of secoes) {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const c = Math.cos(a); const s = Math.sin(a);
      // "quadrado arredondado": superelipse
      const e = 0.6;
      const x = Math.sign(c) * Math.abs(c) ** e * w / 2; const y = Math.sign(s) * Math.abs(s) ** e * h / 2 + yc;
      pos.push(x, y, z);
    }
  }
  for (let i = 0; i < secoes.length - 1; i++) {
    for (let k = 0; k < n; k++) {
      const a = i * n + k; const b = i * n + ((k + 1) % n); const c = a + n; const d = b + n;
      idx.push(a, c, b, b, c, d);
    }
  }
  // tampas
  for (const [i, sinal] of [[0, -1], [secoes.length - 1, 1]]) {
    const [z, , , yc] = secoes[i];
    const centro = pos.length / 3; pos.push(0, yc, z);
    for (let k = 0; k < n; k++) {
      const a = i * n + k; const b = i * n + ((k + 1) % n);
      if (sinal < 0) idx.push(centro, a, b); else idx.push(centro, b, a);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// As ferramentas de montar um avião: peças juntas num desenho só, superfícies que giram na
// dobradiça, hélices com o disco borrado e pernas de trem.
function kit() {
  const mat = toon('#ffffff', { vertexColors: true });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const cil = new THREE.CylinderGeometry(1, 1, 1, 10);
  const esf = new THREE.SphereGeometry(1, 10, 8);
  const pecas = [];
  const add = (geo, matriz, cor) => pecas.push({ geo, matriz, cor });
  const descartaveis = [];
  const fus = (secoes, cor, n, matriz = null) => { const f = fuselagem(secoes, n); descartaveis.push(f); add(f, matriz, cor); };
  // barra entre dois pontos (montantes)
  const barra = (a, b, grossura, cor) => {
    const va = new THREE.Vector3(...a); const vb = new THREE.Vector3(...b);
    const meio = va.clone().add(vb).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, vb.clone().sub(va).normalize());
    add(cil, new THREE.Matrix4().compose(meio, q, new THREE.Vector3(grossura, va.distanceTo(vb), grossura * 1.6)), cor);
  };
  const sup = (cor, w, d, h = 0.1, extra = null) => {
    const l = [{ geo: box, matriz: M(0, 0, d / 2, 0, 0, 0, w, h, d), cor }];
    if (extra) l.push(...extra);
    const grupo = new THREE.Group(); grupo.add(new THREE.Mesh(juntar(l), mat)); return grupo;
  };
  const helices = [];
  const helice = (x, y, z, raio, corCubo, pas = 2) => {
    const h = new THREE.Group(); h.position.set(x, y, z);
    const cone = new THREE.ConeGeometry(raio * 0.21, raio * 0.48, 10);
    const l = [{ geo: cone, matriz: M(0, 0, -raio * 0.19, -Math.PI / 2, 0, 0), cor: corCubo }];
    for (let k = 0; k < pas; k++) {
      const a = (k / pas) * Math.PI * 2;
      l.push({ geo: box, matriz: M(Math.sin(a) * raio * 0.5, Math.cos(a) * raio * 0.5, -0.05, 0, 0.08, -a, 0.14, raio * 0.98, 0.04), cor: '#3a3d44' });
    }
    h.add(new THREE.Mesh(juntar(l), mat));
    cone.dispose();
    const discoMat = new THREE.MeshBasicMaterial({ color: 0x40444c, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const disco = new THREE.Mesh(new THREE.CircleGeometry(raio * 1.03, 24), discoMat);
    disco.position.z = -0.06;
    h.add(disco);
    helices.push({ grupo: h, discoMat, disco });
    return h;
  };
  const corpo = () => {
    const m = new THREE.Mesh(juntar(pecas), mat);
    for (const d of descartaveis) d.dispose();
    return m;
  };
  const fim = () => { box.dispose(); cil.dispose(); esf.dispose(); };
  return { mat, box, cil, esf, add, fus, barra, sup, helice, helices, corpo, fim };
}

function deriva(pontos, cor, add, extra = []) {
  const s = new THREE.Shape();
  s.moveTo(...pontos[0]); for (const p of pontos.slice(1)) s.lineTo(...p); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false });
  add(g, new THREE.Matrix4().makeRotationY(-Math.PI / 2).premultiply(M(0.035, 0, 0)), cor);
  extra.push(g);
  return g;
}

// ---------- O Sabiá ----------
// Monomotor de asa alta, branco com vermelho. Partes que mexem: hélice, ailerons, flaps, profundor e leme.
export function criarSabia(cores = { corpo: '#f6f3ec', faixa: '#e8453c', detalhe: '#e8453c', vidro: '#2f4f73' }) {
  const g = new THREE.Group();
  const K = kit();
  const { add, box, cil, esf } = K;
  K.fus([
    [-2.32, 0.62, 0.62, 0.02], [-2.2, 0.92, 0.9, 0.04], [-1.5, 1.05, 1.12, 0.08], [-0.95, 1.12, 1.5, 0.27],
    [0.9, 1.1, 1.52, 0.27], [2.0, 0.72, 1.0, 0.32], [3.6, 0.34, 0.6, 0.42], [4.75, 0.12, 0.34, 0.5],
  ], cores.corpo);
  // faixa vermelha dos lados e capô
  add(box, M(0, -0.05, 1.4, 0, 0, 0, 0.98, 0.14, 4.4), cores.faixa);
  K.fus([[-2.33, 0.64, 0.64, 0.02], [-2.2, 0.94, 0.92, 0.04], [-1.6, 1.07, 1.14, 0.08]], cores.detalhe);
  // janelas: para-brisa inclinado, laterais e traseira
  add(box, M(0, 0.78, -1.05, -0.95, 0, 0, 1.02, 0.06, 0.78), cores.vidro);
  for (const s of [-1, 1]) {
    add(box, M(s * 0.56, 0.62, -0.25, 0, 0, 0, 0.04, 0.5, 1.15), cores.vidro);
    add(box, M(s * 0.5, 0.62, 0.65, 0, s * 0.12, 0, 0.04, 0.42, 0.55), cores.vidro);
  }
  // asa (o meio, sem as partes que mexem)
  add(box, M(0, 1.06, 0.02, 0, 0, 0, 10, 0.16, 1.15), cores.corpo);
  for (const s of [-1, 1]) {
    add(box, M(s * 4.72, 1.06, 0.2, 0, 0, 0, 0.56, 0.17, 1.5), cores.faixa); // ponta vermelha
    add(box, M(s * 0.3, 1.06, 0.77, 0, 0, 0, 0.6, 0.16, 0.36), cores.corpo); // emenda no meio
    K.barra([s * 0.52, -0.38, 0.05], [s * 2.6, 0.98, 0.1], 0.04, '#d9d6cf'); // montante
    add(esf, M(s * 5.02, 1.06, -0.1, 0, 0, 0, 0.08, 0.08, 0.08), s < 0 ? '#ff3b3b' : '#34d058'); // luzes de navegação
    // trem principal: perna, roda e carenagem
    add(box, M(s * 0.78, -0.78, 0.3, 0, 0, s * 0.62, 0.08, 0.7, 0.14), '#9aa0a8');
    add(cil, M(s * 1.0, -1.0, 0.3, 0, 0, Math.PI / 2, 0.25, 0.16, 0.25), '#2b2e35');
    add(esf, M(s * 1.0, -0.95, 0.26, 0, 0, 0, 0.13, 0.3, 0.48), cores.detalhe);
  }
  // trem do nariz
  add(box, M(0, -0.72, -1.7, 0, 0, 0, 0.07, 0.62, 0.07), '#9aa0a8');
  add(cil, M(0, -1.05, -1.7, 0, 0, Math.PI / 2, 0.2, 0.13, 0.2), '#2b2e35');
  add(esf, M(0, -0.98, -1.7, 0, 0, 0, 0.1, 0.24, 0.36), cores.detalhe);
  // estabilizador e deriva
  add(box, M(0, 0.45, 4.1, 0, 0, 0, 3.4, 0.07, 0.62), cores.corpo);
  const extra = [];
  deriva([[3.55, 0.45], [4.55, 0.45], [4.55, 1.75], [4.25, 1.78]], cores.faixa, add, extra);
  g.add(K.corpo());
  for (const e of extra) e.dispose();

  const partes = {};
  partes.aileronE = K.sup(cores.corpo, 1.8, 0.36); partes.aileronE.position.set(-3.5, 1.04, 0.6);
  partes.aileronD = K.sup(cores.corpo, 1.8, 0.36); partes.aileronD.position.set(3.5, 1.04, 0.6);
  partes.flapE = K.sup(cores.corpo, 1.9, 0.36); partes.flapE.position.set(-1.55, 1.04, 0.6);
  partes.flapD = K.sup(cores.corpo, 1.9, 0.36); partes.flapD.position.set(1.55, 1.04, 0.6);
  partes.profundor = K.sup(cores.corpo, 3.4, 0.42, 0.06); partes.profundor.position.set(0, 0.45, 4.41);
  partes.leme = K.sup(cores.corpo, 0.06, 0.34, 1.25, [{ geo: box, matriz: M(0, 0.43, 0.17, 0, 0, 0, 0.065, 0.36, 0.34), cor: cores.faixa }]);
  partes.leme.children[0].position.y = 0.62; partes.leme.position.set(0, 0.45, 4.55);
  partes.helice = K.helice(0, 0.02, -2.38, 0.95, cores.detalhe);
  for (const p of Object.values(partes)) g.add(p);
  K.fim();
  g.userData = { tipo: 'sabia', partes, helices: K.helices, discoMat: K.helices[0].discoMat, trem: [], ...EXTRAS.sabia };
  return g;
}

// ---------- O Gavião ----------
// Acrobático de asa baixa, vermelho com raios brancos e amarelos e capota em bolha. O bico da fumaça
// fica na cauda.
export function criarGaviao(cores = { corpo: '#e8453c', faixa: '#ffffff', detalhe: '#ffd84a', vidro: '#2f4f73' }) {
  const g = new THREE.Group();
  const K = kit();
  const { add, box, cil, esf } = K;
  K.fus([
    [-2.25, 0.56, 0.56, 0.0], [-2.1, 0.86, 0.84, 0.0], [-1.3, 0.94, 0.96, 0.04], [0.5, 0.88, 0.96, 0.1],
    [1.9, 0.5, 0.62, 0.22], [3.75, 0.14, 0.3, 0.36],
  ], cores.corpo);
  K.fus([[-2.26, 0.58, 0.58, 0.0], [-2.1, 0.88, 0.86, 0.0], [-1.55, 0.95, 0.97, 0.02]], cores.detalhe);
  // capota em bolha (com a moldura) e faixa branca por cima
  add(esf, M(0, 0.55, -0.1, 0, 0, 0, 0.38, 0.38, 1.0), cores.vidro);
  add(box, M(0, 0.62, 0.62, 0.35, 0, 0, 0.3, 0.06, 0.7), cores.faixa);
  add(box, M(0, 0.5, 1.9, -0.08, 0, 0, 0.14, 0.05, 2.0), cores.faixa);
  // asa baixa: o meio, as pontas e os raios brancos e amarelos
  add(box, M(0, -0.22, 0.15, 0, 0, 0, 8.0, 0.14, 1.4), cores.corpo);
  for (const s of [-1, 1]) {
    add(box, M(s * 2.4, -0.14, 0.1, 0, s * 0.35, 0, 0.32, 0.03, 1.35), cores.faixa);
    add(box, M(s * 1.6, -0.14, 0.1, 0, -s * 0.35, 0, 0.26, 0.03, 1.3), cores.detalhe);
    add(box, M(s * 3.85, -0.22, 0.15, 0, 0, 0, 0.3, 0.15, 1.42), cores.faixa);
    add(esf, M(s * 4.02, -0.22, -0.05, 0, 0, 0, 0.07, 0.07, 0.07), s < 0 ? '#ff3b3b' : '#34d058');
    // trem principal com carenagem (rodas a ±0,95 m, embaixo da asa)
    add(box, M(s * 0.85, -0.62, 0.25, 0, 0, s * 0.25, 0.08, 0.7, 0.16), '#c9ccd2');
    add(cil, M(s * 0.95, -0.88, 0.25, 0, 0, Math.PI / 2, 0.22, 0.14, 0.22), '#2b2e35');
    add(esf, M(s * 0.95, -0.85, 0.22, 0, 0, 0, 0.12, 0.27, 0.44), cores.detalhe);
  }
  // trem do nariz
  add(box, M(0, -0.7, -1.5, 0, 0, 0, 0.07, 0.55, 0.07), '#c9ccd2');
  add(cil, M(0, -0.92, -1.5, 0, 0, Math.PI / 2, 0.18, 0.12, 0.18), '#2b2e35');
  // estabilizador, deriva e o bico da fumaça
  add(box, M(0, 0.36, 3.4, 0, 0, 0, 2.8, 0.06, 0.55), cores.corpo);
  for (const s of [-1, 1]) add(box, M(s * 1.25, 0.37, 3.4, 0, 0, 0, 0.3, 0.07, 0.56), cores.faixa);
  add(cil, M(0, 0.12, 3.82, Math.PI / 2, 0, 0, 0.06, 0.2, 0.06), '#3a3d44');
  const extra = [];
  deriva([[3.05, 0.36], [3.75, 0.36], [3.75, 1.35], [3.5, 1.38]], cores.corpo, add, extra);
  g.add(K.corpo());
  for (const e of extra) e.dispose();

  const partes = {};
  partes.aileronE = K.sup(cores.corpo, 1.7, 0.34); partes.aileronE.position.set(-2.95, -0.23, 0.68);
  partes.aileronD = K.sup(cores.corpo, 1.7, 0.34); partes.aileronD.position.set(2.95, -0.23, 0.68);
  partes.flapE = K.sup(cores.corpo, 1.4, 0.34); partes.flapE.position.set(-1.25, -0.23, 0.68);
  partes.flapD = K.sup(cores.corpo, 1.4, 0.34); partes.flapD.position.set(1.25, -0.23, 0.68);
  partes.profundor = K.sup(cores.corpo, 2.8, 0.36, 0.05); partes.profundor.position.set(0, 0.36, 3.67);
  partes.leme = K.sup(cores.faixa, 0.06, 0.3, 1.0, [{ geo: box, matriz: M(0, 0.32, 0.15, 0, 0, 0, 0.065, 0.3, 0.3), cor: cores.corpo }]);
  partes.leme.children[0].position.y = 0.5; partes.leme.position.set(0, 0.36, 3.75);
  partes.helice = K.helice(0, 0.0, -2.3, 0.86, cores.detalhe, 3);
  for (const p of Object.values(partes)) g.add(p);
  K.fim();
  g.userData = { tipo: 'gaviao', partes, helices: K.helices, discoMat: K.helices[0].discoMat, trem: [], ...EXTRAS.gaviao };
  return g;
}

// ---------- O Albatroz ----------
// Hidroavião de asa alta, branco com azul, em dois flutuadores compridos (com o "degrau" embaixo).
export function criarAlbatroz(cores = { corpo: '#f6f3ec', faixa: '#2f7fd8', detalhe: '#ffd84a', vidro: '#2f4f73' }) {
  const g = new THREE.Group();
  const K = kit();
  const { add, box, esf } = K;
  K.fus([
    [-2.95, 0.62, 0.62, 0.12], [-2.8, 0.96, 0.94, 0.12], [-2.0, 1.15, 1.2, 0.18], [-1.3, 1.2, 1.78, 0.36],
    [0.9, 1.16, 1.78, 0.36], [2.2, 0.76, 1.08, 0.46], [4.2, 0.36, 0.62, 0.6], [5.4, 0.14, 0.36, 0.7],
  ], cores.corpo);
  K.fus([[-2.96, 0.64, 0.64, 0.12], [-2.8, 0.98, 0.96, 0.12], [-2.15, 1.14, 1.16, 0.16]], cores.faixa);
  add(box, M(0, -0.12, 1.6, 0, 0, 0, 1.02, 0.16, 5.0), cores.faixa);
  // janelas
  add(box, M(0, 0.95, -1.2, -0.95, 0, 0, 1.04, 0.06, 0.8), cores.vidro);
  for (const s of [-1, 1]) {
    add(box, M(s * 0.6, 0.72, -0.4, 0, 0, 0, 0.04, 0.55, 1.3), cores.vidro);
    add(box, M(s * 0.55, 0.72, 0.65, 0, s * 0.1, 0, 0.04, 0.45, 0.6), cores.vidro);
  }
  // asa alta com pontas azuis e os montantes
  add(box, M(0, 1.32, 0.1, 0, 0, 0, 13, 0.17, 1.2), cores.corpo);
  for (const s of [-1, 1]) {
    add(box, M(s * 6.2, 1.32, 0.25, 0, 0, 0, 0.6, 0.18, 1.55), cores.faixa);
    add(box, M(s * 0.3, 1.32, 0.85, 0, 0, 0, 0.6, 0.17, 0.36), cores.corpo);
    K.barra([s * 0.58, -0.3, 0.1], [s * 3.0, 1.24, 0.15], 0.045, '#d9d6cf');
    add(esf, M(s * 6.52, 1.32, -0.05, 0, 0, 0, 0.08, 0.08, 0.08), s < 0 ? '#ff3b3b' : '#34d058');
    // flutuador: comprido, com a proa levantada; o fundo fica em y = -2,0 (onde a física encosta)
    const fx = s * 1.55;
    K.fus([
      [-3.5, 0.16, 0.16, -1.42], [-3.25, 0.42, 0.36, -1.55], [-2.6, 0.62, 0.52, -1.72], [-1.4, 0.68, 0.58, -1.71],
      [0.35, 0.66, 0.56, -1.72], [0.4, 0.6, 0.48, -1.68], [2.3, 0.36, 0.32, -1.6], [3.1, 0.1, 0.1, -1.58],
    ], '#e8e4da', 8, M(fx, 0, 0));
    add(box, M(fx, -1.42, -1.2, 0, 0, 0, 0.7, 0.05, 2.6), cores.faixa); // faixa azul em cima
    // montantes do flutuador à fuselagem
    K.barra([fx, -1.45, -1.3], [s * 0.45, -0.4, -1.4], 0.05, '#9aa0a8');
    K.barra([fx, -1.45, 0.6], [s * 0.45, -0.4, 0.5], 0.05, '#9aa0a8');
    K.barra([fx, -1.45, -1.3], [fx, -1.45, 0.6], 0.04, '#9aa0a8');
    add(box, M(fx, -1.75, 3.15, 0, 0, 0, 0.04, 0.3, 0.22), '#3a3d44'); // leme d'água
  }
  // estabilizador e deriva (com barbatana embaixo)
  add(box, M(0, 0.72, 4.75, 0, 0, 0, 4.0, 0.07, 0.7), cores.corpo);
  add(box, M(0, 0.2, 5.0, 0.5, 0, 0, 0.06, 0.5, 0.6), cores.faixa);
  const extra = [];
  deriva([[4.15, 0.7], [5.3, 0.7], [5.3, 2.05], [4.95, 2.08]], cores.faixa, add, extra);
  g.add(K.corpo());
  for (const e of extra) e.dispose();

  const partes = {};
  partes.aileronE = K.sup(cores.corpo, 2.2, 0.36); partes.aileronE.position.set(-4.6, 1.3, 0.7);
  partes.aileronD = K.sup(cores.corpo, 2.2, 0.36); partes.aileronD.position.set(4.6, 1.3, 0.7);
  partes.flapE = K.sup(cores.corpo, 2.6, 0.36); partes.flapE.position.set(-2.0, 1.3, 0.7);
  partes.flapD = K.sup(cores.corpo, 2.6, 0.36); partes.flapD.position.set(2.0, 1.3, 0.7);
  partes.profundor = K.sup(cores.corpo, 4.0, 0.45, 0.06); partes.profundor.position.set(0, 0.72, 5.1);
  partes.leme = K.sup(cores.corpo, 0.06, 0.36, 1.3, [{ geo: box, matriz: M(0, 0.45, 0.18, 0, 0, 0, 0.065, 0.4, 0.36), cor: cores.faixa }]);
  partes.leme.children[0].position.y = 0.66; partes.leme.position.set(0, 0.7, 5.3);
  partes.helice = K.helice(0, 0.12, -3.02, 0.98, cores.detalhe);
  for (const p of Object.values(partes)) g.add(p);
  K.fim();
  g.userData = { tipo: 'albatroz', partes, helices: K.helices, discoMat: K.helices[0].discoMat, trem: [], ...EXTRAS.albatroz };
  return g;
}
// ---------- O Condor ----------
// Bimotor de asa baixa, branco com azul-marinho, com trem retrátil (as pernas giram para dentro).
export function criarCondor(cores = { corpo: '#f6f3ec', faixa: '#1f4e8c', detalhe: '#e8453c', vidro: '#2f4f73' }) {
  const g = new THREE.Group();
  const K = kit();
  const { add, box, cil, esf } = K;
  K.fus([
    [-3.6, 0.46, 0.46, -0.1], [-3.4, 0.86, 0.8, -0.06], [-2.5, 1.24, 1.22, -0.02], [-1.6, 1.36, 1.5, -0.05],
    [1.6, 1.36, 1.5, -0.05], [3.1, 0.9, 1.02, 0.12], [5.2, 0.36, 0.52, 0.42], [6.1, 0.15, 0.3, 0.5],
  ], cores.corpo);
  add(box, M(0, -0.2, 1.0, 0, 0, 0, 1.38, 0.16, 6.6), cores.faixa);
  add(box, M(0, 0.1, 1.0, 0, 0, 0, 1.37, 0.05, 6.4), cores.detalhe);
  // para-brisa e janelas da cabine de passageiros
  add(box, M(0, 0.42, -2.35, -1.0, 0, 0, 1.1, 0.06, 0.8), cores.vidro);
  for (const s of [-1, 1]) {
    add(box, M(s * 0.68, 0.3, -1.65, 0, 0, 0, 0.04, 0.34, 0.7), cores.vidro);
    for (const z of [-0.5, 0.4, 1.3]) add(box, M(s * 0.68, 0.32, z, 0, 0, 0, 0.04, 0.26, 0.42), cores.vidro);
  }
  // asa baixa e pontas
  add(box, M(0, -0.32, 0.15, 0, 0, 0, 11.6, 0.2, 1.75), cores.corpo);
  for (const s of [-1, 1]) {
    add(box, M(s * 5.5, -0.3, 0.3, 0, 0, 0, 0.6, 0.21, 1.9), cores.faixa);
    add(esf, M(s * 5.82, -0.3, 0.0, 0, 0, 0, 0.08, 0.08, 0.08), s < 0 ? '#ff3b3b' : '#34d058');
    // nacele do motor (em cima da asa, com a entrada de ar)
    const ns = s * 2.5;
    K.fus([[-2.2, 0.36, 0.36, -0.4], [-2.0, 0.7, 0.7, -0.4], [-1.2, 0.8, 0.82, -0.38], [0.5, 0.66, 0.66, -0.32], [1.3, 0.16, 0.16, -0.26]], cores.corpo, 8, M(ns, 0, 0));
    add(cil, M(ns, -0.4, -1.95, Math.PI / 2, 0, 0, 0.36, 0.3, 0.36), cores.faixa);
    add(box, M(ns, -0.1, -0.8, 0, 0, 0, 0.06, 0.05, 1.6), cores.faixa);
  }
  // estabilizador e deriva
  add(box, M(0, 0.5, 5.35, 0, 0, 0, 4.4, 0.08, 0.8), cores.corpo);
  const extra = [];
  deriva([[4.6, 0.55], [6.05, 0.55], [6.05, 2.25], [5.6, 2.28]], cores.faixa, add, extra);
  g.add(K.corpo());
  for (const e of extra) e.dispose();

  // trem retrátil: cada perna gira em torno de uma dobradiça em cima e some na asa (ou no nariz)
  const mat = K.mat;
  const perna = (comprimento, raio, cor) => {
    const grupo = new THREE.Group();
    grupo.add(new THREE.Mesh(juntar([
      { geo: box, matriz: M(0, -comprimento / 2, 0, 0, 0, 0, 0.09, comprimento, 0.09), cor: '#9aa0a8' },
      { geo: cil, matriz: M(0, -comprimento, 0, 0, 0, Math.PI / 2, raio, 0.16, raio), cor: '#2b2e35' },
      { geo: cil, matriz: M(0, -comprimento, 0, 0, 0, Math.PI / 2, raio * 0.45, 0.17, raio * 0.45), cor: cor },
    ]), mat));
    return grupo;
  };
  const nariz = perna(0.55, 0.2, '#c9ccd2'); nariz.position.set(0, -0.7, -2.6); nariz.userData = { eixo: 'x', sinal: -1 };
  const tremE = perna(0.92, 0.27, '#c9ccd2'); tremE.position.set(-1.7, -0.27, 0.25); tremE.userData = { eixo: 'z', sinal: -1 };
  const tremD = perna(0.92, 0.27, '#c9ccd2'); tremD.position.set(1.7, -0.27, 0.25); tremD.userData = { eixo: 'z', sinal: 1 };
  const trem = [nariz, tremE, tremD];
  for (const t of trem) g.add(t);

  const partes = {};
  partes.aileronE = K.sup(cores.corpo, 2.0, 0.42, 0.12); partes.aileronE.position.set(-4.3, -0.32, 0.95);
  partes.aileronD = K.sup(cores.corpo, 2.0, 0.42, 0.12); partes.aileronD.position.set(4.3, -0.32, 0.95);
  partes.flapE = K.sup(cores.corpo, 2.4, 0.42, 0.12); partes.flapE.position.set(-1.9, -0.32, 0.95);
  partes.flapD = K.sup(cores.corpo, 2.4, 0.42, 0.12); partes.flapD.position.set(1.9, -0.32, 0.95);
  partes.profundor = K.sup(cores.corpo, 4.4, 0.45, 0.06); partes.profundor.position.set(0, 0.5, 5.75);
  partes.leme = K.sup(cores.corpo, 0.06, 0.4, 1.6, [{ geo: box, matriz: M(0, 0.55, 0.2, 0, 0, 0, 0.065, 0.5, 0.4), cor: cores.faixa }]);
  partes.leme.children[0].position.y = 0.8; partes.leme.position.set(0, 0.55, 6.05);
  partes.heliceE = K.helice(-2.5, -0.4, -2.35, 0.85, cores.detalhe, 3);
  partes.heliceD = K.helice(2.5, -0.4, -2.35, 0.85, cores.detalhe, 3);
  for (const p of Object.values(partes)) g.add(p);
  K.fim();
  g.userData = { tipo: 'condor', partes, helices: K.helices, discoMat: K.helices[0].discoMat, trem, ...EXTRAS.condor };
  return g;
}

// Onde ficam o olho na cabine, a câmera de cauda, as luzes de navegação e os bicos dos efeitos.
const EXTRAS = {
  sabia: { olho: [-0.26, 0.66, -0.3], cauda: [0, 2.15, 5.2], luzes: [[-5.1, 1.06, -0.1], [5.1, 1.06, -0.1], [0, 1.85, 4.6]], sombra: 1 },
  gaviao: { olho: [0, 0.62, -0.05], cauda: [0, 1.9, 4.6], luzes: [[-4.1, -0.22, -0.05], [4.1, -0.22, -0.05], [0, 1.42, 3.75]], sombra: 0.85, fumaca: [0, 0.12, 3.95] },
  albatroz: { olho: [-0.3, 0.86, -0.55], cauda: [0, 2.6, 6.4], luzes: [[-6.6, 1.32, -0.05], [6.6, 1.32, -0.05], [0, 2.12, 5.3]], sombra: 1.3, respingos: [[-1.55, -1.95, -2.5], [1.55, -1.95, -2.5], [-1.55, -2.0, 0.4], [1.55, -2.0, 0.4]] },
  condor: { olho: [-0.32, 0.38, -1.75], cauda: [0, 2.6, 7.2], luzes: [[-5.9, -0.3, 0.0], [5.9, -0.3, 0.0], [0, 2.32, 6.05]], sombra: 1.25 },
};

export const CRIAR = { sabia: criarSabia, gaviao: criarGaviao, albatroz: criarAlbatroz, condor: criarCondor };
export const criarAviao = (tipo = 'sabia') => (CRIAR[tipo] ?? criarSabia)();

// Mexe as partes do avião. rpms: um por hélice (a do motor parado fica parada, com as pás à vista).
export function animarAviao(aviao, { aileron = 0, profundor = 0, leme = 0, flaps = 0, rpms = [0], trem = 1 }, dt) {
  const u = aviao.userData; const p = u.partes;
  // rolar para a direita: aileron direito sobe, esquerdo desce
  p.aileronE.rotation.x = aileron * 0.35; p.aileronD.rotation.x = -aileron * 0.35;
  p.flapE.rotation.x = flaps * RAD; p.flapD.rotation.x = flaps * RAD;
  p.profundor.rotation.x = -profundor * 0.4; // puxar: o profundor sobe
  p.leme.rotation.y = leme * 0.4;
  u.helices.forEach((h, k) => {
    const rpm = rpms[k] ?? rpms[0] ?? 0;
    const giros = (rpm / 60) * Math.PI * 2;
    h.grupo.rotation.z -= Math.min(giros * dt, 1.1 + (rpm / 2700) * 0.6); // passos menores enganam o olho como num filme
    h.discoMat.opacity = Math.min(0.28, Math.max(0, (rpm - 600) / 3000));
  });
  // trem: embaixo (1) ou recolhido (0); as pernas giram para dentro da asa e do nariz
  for (const t of u.trem) {
    const a = (1 - trem) * (Math.PI / 2) * t.userData.sinal;
    if (t.userData.eixo === 'x') t.rotation.x = a; else t.rotation.z = a;
    t.visible = trem > 0.03;
  }
}
// compatibilidade com quem ainda chama o do Sabiá
export const animarSabia = (aviao, e, dt) => animarAviao(aviao, { ...e, rpms: [e.rpm ?? 0] }, dt);

// ---------- Efeitos ----------
// Partículas instanciadas que nascem num ponto, sobem (ou caem) e somem diminuindo. Um desenho só.
function criarParticulas(guardar, { n, geo, cor, opacidade = 0.8, vida = 3, achatada = false }) {
  const mat = guardar(new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: opacidade, depthWrite: false, fog: true }));
  const malha = new THREE.InstancedMesh(guardar(geo), mat, n);
  malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  malha.frustumCulled = false;
  malha.count = 0;
  malha.renderOrder = 4;
  const ps = Array.from({ length: n }, () => ({ vivo: false, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, vida, tam: 1, cresce: 1, gravidade: 0 }));
  let prox = 0;
  const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const s = new THREE.Vector3();
  if (achatada) q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  return {
    malha,
    soltar(p, v, { tam = 1, cresce = 1, vida: vd = vida, gravidade = 0 } = {}) {
      const a = ps[prox]; prox = (prox + 1) % n;
      a.vivo = true; a.p.copy(p); a.v.copy(v); a.t = 0; a.vida = vd; a.tam = tam; a.cresce = cresce; a.gravidade = gravidade;
    },
    atualizar(dt, chao = null) {
      let k = 0;
      for (const a of ps) {
        if (!a.vivo) continue;
        a.t += dt;
        if (a.t >= a.vida) { a.vivo = false; continue; }
        a.v.y -= a.gravidade * dt;
        a.v.multiplyScalar(1 - Math.min(0.9, dt * 0.6));
        a.p.addScaledVector(a.v, dt);
        if (chao !== null && a.gravidade && a.p.y < chao(a.p)) { a.vivo = false; continue; }
        const f = a.t / a.vida;
        const tam = a.tam * (1 + a.cresce * f) * (f > 0.7 ? 1 - (f - 0.7) / 0.3 : 1);
        s.setScalar(Math.max(0.01, tam));
        m4.compose(a.p, q, s);
        malha.setMatrixAt(k, m4);
        k++;
      }
      malha.count = k;
      malha.instanceMatrix.needsUpdate = true;
    },
    limpar() { for (const a of ps) a.vivo = false; malha.count = 0; },
    vivas: () => ps.filter((a) => a.vivo).length,
  };
}

// A fumaça do Gavião (colorida, mudando de cor devagar) e os respingos e a espuma do Albatroz.
export function criarEfeitos(guardar) {
  const grupo = new THREE.Group();
  const fumaca = criarParticulasCor(guardar, 360);
  const respingo = criarParticulas(guardar, { n: 220, geo: new THREE.IcosahedronGeometry(1, 0), cor: '#f4fbff', opacidade: 0.85, vida: 1.1 });
  const espuma = criarParticulas(guardar, { n: 260, geo: new THREE.CircleGeometry(1, 10), cor: '#f2fbff', opacidade: 0.55, vida: 6, achatada: true });
  grupo.add(fumaca.malha, respingo.malha, espuma.malha);
  const tmp = new THREE.Vector3(); const tmpV = new THREE.Vector3(); const cor = new THREE.Color();
  let acumF = 0; let acumR = 0; let acumE = 0; let matiz = 0;
  return {
    grupo,
    // aviao: o grupo 3D (já posicionado); av: o estado da física; estado: { fumaca }
    atualizar(dt, aviao, av, { fumaca: ligada = false, agua = 0, reduzir = false, camera = null } = {}) {
      const u = aviao.userData;
      // fumaça: um "puf" a cada 30 ms, saindo do bico da cauda, com a cor do arco-íris passando
      if (ligada && u.fumaca && !av.noChao) {
        acumF += dt;
        matiz = (matiz + dt * 0.05) % 1;
        while (acumF > 0.03) {
          acumF -= 0.03;
          tmp.set(...u.fumaca).applyQuaternion(aviao.quaternion).add(aviao.position);
          tmpV.set(av.v.x, av.v.y, av.v.z).multiplyScalar(0.05);
          cor.setHSL(matiz, 0.85, 0.6);
          fumaca.soltar(tmp, tmpV, { tam: 0.7, cresce: 3.5, vida: reduzir ? 3 : 7, cor });
        }
      } else acumF = 0;
      // respingos dos flutuadores (mais rápido, mais água) e espuma atrás
      const vel = Math.hypot(av.v.x, av.v.z);
      if (u.respingos && av.naAgua && vel > 1.5) {
        acumR += dt * Math.min(80, vel * 4) * (reduzir ? 0.4 : 1);
        while (acumR > 1) {
          acumR -= 1;
          const pt = u.respingos[Math.floor(Math.random() * u.respingos.length)];
          tmp.set(...pt).applyQuaternion(aviao.quaternion).add(aviao.position);
          tmp.y = agua + 0.15;
          const lado = Math.sign(pt[0]);
          tmpV.set(lado * (1 + Math.random() * 2) * Math.min(1, vel / 12), 1.5 + Math.random() * vel * 0.25, 0).applyQuaternion(aviao.quaternion);
          tmpV.y = Math.abs(tmpV.y) + 1 + Math.random() * vel * 0.2;
          respingo.soltar(tmp, tmpV, { tam: 0.12 + Math.random() * 0.12 + vel * 0.006, cresce: 0.6, vida: 0.7 + Math.random() * 0.5, gravidade: 9.8 });
        }
        acumE += dt * Math.min(14, 2 + vel * 0.6);
        while (acumE > 1) {
          acumE -= 1;
          const pt = u.respingos[2 + Math.floor(Math.random() * 2)];
          tmp.set(pt[0], pt[1], pt[2] + 1.5).applyQuaternion(aviao.quaternion).add(aviao.position);
          tmp.y = agua + 0.06;
          espuma.soltar(tmp, tmpV.set(0, 0, 0), { tam: 0.5 + Math.random() * 0.4, cresce: 2.5, vida: 4 + Math.random() * 3 });
        }
      } else { acumR = 0; acumE = 0; }
      fumaca.atualizar(dt, camera);
      respingo.atualizar(dt, () => agua);
      espuma.atualizar(dt);
    },
    limpar() { fumaca.limpar(); respingo.limpar(); espuma.limpar(); },
    info: () => ({ fumaca: fumaca.vivas(), respingos: respingo.vivas(), espuma: espuma.vivas() }),
  };
}
// A fumaça tem cor por partícula: guarda a cor junto e escreve na ordem das vivas.
function criarParticulasCor(guardar, n) {
  const mat = guardar(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }));
  const malha = new THREE.InstancedMesh(guardar(new THREE.IcosahedronGeometry(1, 1)), mat, n);
  malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  malha.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
  malha.instanceColor.setUsage(THREE.DynamicDrawUsage);
  malha.frustumCulled = false; malha.count = 0; malha.renderOrder = 4;
  const ps = Array.from({ length: n }, () => ({ vivo: false, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, vida: 6, tam: 1, cresce: 4, c: new THREE.Color() }));
  let prox = 0;
  const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const s = new THREE.Vector3(); const branco = new THREE.Color('#f4f4f4'); const c = new THREE.Color();
  return {
    malha,
    soltar(p, v, { tam = 1, cresce = 4, vida = 6, cor }) {
      const a = ps[prox]; prox = (prox + 1) % n;
      a.vivo = true; a.p.copy(p); a.v.copy(v); a.t = 0; a.vida = vida; a.tam = tam; a.cresce = cresce; a.c.copy(cor);
    },
    // cam: a posição da câmera; os "pufs" muito perto dela encolhem, para não taparem a tela
    atualizar(dt, cam = null) {
      let k = 0;
      for (const a of ps) {
        if (!a.vivo) continue;
        a.t += dt;
        if (a.t >= a.vida) { a.vivo = false; continue; }
        a.v.multiplyScalar(1 - Math.min(0.9, dt * 0.8));
        a.p.addScaledVector(a.v, dt); a.p.y += dt * 0.25;
        const f = a.t / a.vida;
        const perto = cam ? Math.min(1, Math.max(0.1, (a.p.distanceTo(cam) - 4) / 16)) : 1;
        s.setScalar(a.tam * (1 + a.cresce * Math.sqrt(f)) * (f > 0.75 ? 1 - (f - 0.75) / 0.25 : 1) * perto);
        m4.compose(a.p, q, s);
        malha.setMatrixAt(k, m4);
        c.copy(a.c).lerp(branco, f * 0.7);
        malha.setColorAt(k, c);
        k++;
      }
      malha.count = k;
      malha.instanceMatrix.needsUpdate = true;
      malha.instanceColor.needsUpdate = true;
    },
    limpar() { for (const a of ps) a.vivo = false; malha.count = 0; },
    vivas: () => ps.filter((a) => a.vivo).length,
  };
}
