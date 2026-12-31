// Céu Aberto em 3D: os cinco aviões (Sabiá, Gavião, Albatroz, Condor e o jato Falcão), com as partes que mexem
// (hélices, ailerons, flaps, profundor, leme e o trem do Condor), e os efeitos de cada um: a fumaça
// colorida do Gavião e os respingos e a espuma do Albatroz na água (partículas instanciadas, um
// desenho só para cada efeito). Mesmos eixos da física: x direita, y para cima, nariz para -z; as
// rodas (e os flutuadores) ficam onde voo.js põe os pontos de contato.
import { THREE } from './3d/base.js';
import { pbr, texFumaca } from './3d/natureza.js';
import { juntar, M, UP } from './voo3d-pecas.js';
import { criarClarao } from './voo3d-efeitos.js';

const RAD = Math.PI / 180;

// Tubo de seções (para fuselagens, flutuadores e naceles): cada seção é [z, largura, altura, centro y].
// Entre as seções dadas entram outras, numa curva suave: sem isso a fuselagem parece dobrada em papelão.
function alisar(secoes, partes = 4) {
  const out = []; const ult = secoes.length - 1;
  for (let i = 0; i < ult; i++) {
    const [a, b, c, d] = [secoes[Math.max(0, i - 1)], secoes[i], secoes[i + 1], secoes[Math.min(ult, i + 2)]];
    for (let k = 0; k < partes; k++) {
      const t = k / partes; const h = c[0] - b[0];
      out.push(b.map((v, e) => {
        if (e === 0) return v + (c[0] - v) * t;
        // Hermite com a inclinação limitada (não passa do ponto nas seções retas)
        const s0 = (v - a[e]) / (b[0] - a[0] || 1); const s1 = (c[e] - v) / h; const s2 = (d[e] - c[e]) / (d[0] - c[0] || 1);
        const lim = (p, q) => (p * q <= 0 ? 0 : (2 * p * q) / (p + q)); const m0 = i === 0 ? s1 : lim(s0, s1); const m1 = i === ult - 1 ? s1 : lim(s1, s2);
        return (2 * t ** 3 - 3 * t * t + 1) * v + (t ** 3 - 2 * t * t + t) * h * m0 + (3 * t * t - 2 * t ** 3) * c[e] + (t ** 3 - t * t) * h * m1;
      }));
    }
  }
  out.push(secoes[ult]); return out;
}
// Asa de tamanho 1 (largura em x, corda em z): bordo de ataque redondo, atrás mais fina. afina = 1 fecha a
// ponta do lado de fora (sinal diz qual lado é o de fora).
function perfilDeAsa({ afina = 0, sinal = 1 } = {}) {
  const corda = [[-0.5, 0], [-0.485, 0.2], [-0.44, 0.36], [-0.36, 0.47], [-0.22, 0.5], [0, 0.46], [0.25, 0.37], [0.5, 0.25]];
  const volta = [...corda.map(([z, y]) => [z, y]), ...corda.slice(1).reverse().map(([z, y]) => [z, -y * 0.8])]; const n = volta.length;
  const cortes = afina ? [0, 0.35, 0.6, 0.8, 0.92, 1] : [0, 1]; const pos = []; const idx = [];
  for (const t of cortes) { const f = afina ? Math.sqrt(Math.max(0, 1 - (t * 0.985) ** 2)) : 1; const c = afina ? 0.45 + 0.55 * f : 1; for (const [z, y] of volta) pos.push(sinal * (t - 0.5), y * f, (z - 0.12) * c + 0.12); }
  for (let i = 0; i < cortes.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k; const b = i * n + ((k + 1) % n); if (sinal > 0) idx.push(a, a + n, b, b, a + n, b + n); else idx.push(a, b, a + n, b, b + n, a + n); }
  const fim = (cortes.length - 1) * n; for (let k = 1; k < n - 1; k++) { if (sinal > 0) idx.push(fim, fim + k + 1, fim + k, 0, k, k + 1); else idx.push(fim, fim + k, fim + k + 1, 0, k + 1, k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// A pintura: verniz que reflete o céu, emendas das chapas e um pouco de fuligem atrás do motor. Vidro,
// pneu e metal são reconhecidos pela cor da peça.
function pinturaDeAviao() {
  const mat = pbr('#ffffff', { vertexColors: true, roughness: 0.3, metalness: 0, envMapIntensity: 1.25 });
  const cor = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(5)}, ${c.g.toFixed(5)}, ${c.b.toFixed(5)})`; };
  const eh = (...hs) => `max(0.0, ${hs.map((h) => `step(distance(vColor.rgb, ${cor(h)}), 0.004)`).join(' + ')})`;
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vLocal; float eVidro, eMetal, ePneu;
float emenda(float v, float passo) { float f = abs(fract(v / passo + 0.5) - 0.5) * passo; float w = max(fwidth(v), 0.004); return (1.0 - smoothstep(0.0, w * 1.4, f)) * clamp(0.012 / w, 0.0, 1.0); }`)
      .replace('#include <color_fragment>', `eVidro = ${eh('#2f4f73')}; eMetal = ${eh('#9aa0a8', '#c9ccd2', '#d9d6cf')}; ePneu = ${eh('#2b2e35', '#3a3d44')};
#include <color_fragment>
{ float asa = step(0.75, abs(vLocal.x)); float l = mix(emenda(vLocal.z, 0.8), max(emenda(vLocal.x, 0.9), emenda(vLocal.z - 0.2, 0.7)), asa); l *= 1.0 - max(eVidro, max(eMetal, ePneu)); diffuseColor.rgb *= 1.0 - 0.5 * l;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.022, 0.034), eVidro); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(mix(roughnessFactor, 0.06, eVidro), 0.34, eMetal), 0.92, ePneu);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(eMetal * 0.85, eVidro * 0.15);');
  };
  mat.customProgramCacheKey = () => 'pintura-aviao';
  return mat;
}

export function fuselagem(secoesBase, nBase = 12) {
  const secoes = alisar(secoesBase); const n = nBase * 2;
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
  const mat = pinturaDeAviao();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const cil = new THREE.CylinderGeometry(1, 1, 1, 18);
  const esf = new THREE.SphereGeometry(1, 20, 14);
  const asa = perfilDeAsa(); const pontaE = perfilDeAsa({ afina: 1, sinal: -1 }); const pontaD = perfilDeAsa({ afina: 1 });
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
    const l = [{ geo: w > 1 ? asa : box, matriz: M(0, 0, d / 2, 0, 0, 0, w, h * (w > 1 ? 0.8 : 1), d), cor }];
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
  const fim = () => { asa.dispose(); pontaE.dispose(); pontaD.dispose(); box.dispose(); cil.dispose(); esf.dispose(); };
  return { asa, pontaE, pontaD, mat, box, cil, esf, add, fus, barra, sup, helice, helices, corpo, fim };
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
  add(K.asa, M(0, 1.06, 0.02, 0, 0, 0, 10, 0.16, 1.15), cores.corpo);
  for (const s of [-1, 1]) {
    add(s < 0 ? K.pontaE : K.pontaD, M(s * 4.72, 1.06, 0.2, 0, 0, 0, 0.56, 0.17, 1.5), cores.faixa); // ponta vermelha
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
  add(K.asa, M(0, 0.45, 4.1, 0, 0, 0, 3.4, 0.07, 0.62), cores.corpo);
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
  add(K.asa, M(0, -0.22, 0.15, 0, 0, 0, 8.0, 0.14, 1.4), cores.corpo);
  for (const s of [-1, 1]) {
    add(box, M(s * 2.4, -0.14, 0.1, 0, s * 0.35, 0, 0.32, 0.03, 1.35), cores.faixa);
    add(box, M(s * 1.6, -0.14, 0.1, 0, -s * 0.35, 0, 0.26, 0.03, 1.3), cores.detalhe);
    add(s < 0 ? K.pontaE : K.pontaD, M(s * 3.85, -0.22, 0.15, 0, 0, 0, 0.3, 0.15, 1.42), cores.faixa);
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
  add(K.asa, M(0, 0.36, 3.4, 0, 0, 0, 2.8, 0.06, 0.55), cores.corpo);
  for (const s of [-1, 1]) add(s < 0 ? K.pontaE : K.pontaD, M(s * 1.25, 0.37, 3.4, 0, 0, 0, 0.3, 0.07, 0.56), cores.faixa);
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
  add(K.asa, M(0, 1.32, 0.1, 0, 0, 0, 13, 0.17, 1.2), cores.corpo);
  for (const s of [-1, 1]) {
    add(s < 0 ? K.pontaE : K.pontaD, M(s * 6.2, 1.32, 0.25, 0, 0, 0, 0.6, 0.18, 1.55), cores.faixa);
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
  add(K.asa, M(0, 0.72, 4.75, 0, 0, 0, 4.0, 0.07, 0.7), cores.corpo);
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
  add(K.asa, M(0, -0.32, 0.15, 0, 0, 0, 11.6, 0.2, 1.75), cores.corpo);
  for (const s of [-1, 1]) {
    add(s < 0 ? K.pontaE : K.pontaD, M(s * 5.5, -0.3, 0.3, 0, 0, 0, 0.6, 0.21, 1.9), cores.faixa);
    add(esf, M(s * 5.82, -0.3, 0.0, 0, 0, 0, 0.08, 0.08, 0.08), s < 0 ? '#ff3b3b' : '#34d058');
    // nacele do motor (em cima da asa, com a entrada de ar)
    const ns = s * 2.5;
    K.fus([[-2.2, 0.36, 0.36, -0.4], [-2.0, 0.7, 0.7, -0.4], [-1.2, 0.8, 0.82, -0.38], [0.5, 0.66, 0.66, -0.32], [1.3, 0.16, 0.16, -0.26]], cores.corpo, 8, M(ns, 0, 0));
    add(cil, M(ns, -0.4, -1.95, Math.PI / 2, 0, 0, 0.36, 0.3, 0.36), cores.faixa);
    add(box, M(ns, -0.1, -0.8, 0, 0, 0, 0.06, 0.05, 1.6), cores.faixa);
  }
  // estabilizador e deriva
  add(K.asa, M(0, 0.5, 5.35, 0, 0, 0, 4.4, 0.08, 0.8), cores.corpo);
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

// ---------- O Falcão ----------
// Jato esportivo: nariz fino, capota comprida, asas enflechadas, tomadas de ar dos lados e o bocal
// atrás, de onde sai o fogo quando a potência é toda.
function asaEnflechada(raizC, pontaC, meia, flecha, grossura, sinal, raizX = 0) {
  const cortes = 5; const volta = [[-0.5, 0], [-0.46, 0.34], [-0.3, 0.5], [0, 0.44], [0.5, 0.05], [0.5, -0.05], [0, -0.34], [-0.3, -0.42], [-0.46, -0.3]];
  const pos = []; const idx = []; const n = volta.length;
  for (let k = 0; k <= cortes; k++) {
    const t = k / cortes; const c = raizC + (pontaC - raizC) * t; const g = grossura * (1 - 0.65 * t) * (k === cortes ? 0.35 : 1);
    for (const [z, y] of volta) pos.push(sinal * (raizX + (meia - raizX) * t), y * g, z * c + flecha * t);
  }
  for (let i = 0; i < cortes; i++) for (let k = 0; k < n; k++) { const a = i * n + k; const b = i * n + ((k + 1) % n); if (sinal > 0) idx.push(a, a + n, b, b, a + n, b + n); else idx.push(a, b, a + n, b, b + n, a + n); }
  const f = cortes * n; for (let k = 1; k < n - 1; k++) if (sinal > 0) idx.push(f, f + k + 1, f + k); else idx.push(f, f + k, f + k + 1);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
}
export function criarFalcao(cores = { corpo: '#f4f3ee', faixa: '#1c3f94', detalhe: '#ff8a1f', vidro: '#22405f' }) {
  const g = new THREE.Group();
  const K = kit(); const { add, box, cil, esf } = K; const extra = [];
  const asa = (cor, m, ...a) => { const f = asaEnflechada(...a); extra.push(f); add(f, m, cor); };
  K.fus([
    [-5.2, 0.05, 0.05, -0.2], [-4.6, 0.36, 0.34, -0.16], [-3.4, 0.78, 0.76, -0.08], [-1.8, 1.04, 1.06, 0.0], [0, 1.2, 1.12, 0.0],
    [2.0, 1.16, 1.06, 0.02], [3.6, 0.96, 0.94, 0.06], [4.3, 0.84, 0.84, 0.08],
  ], cores.corpo);
  K.fus([[-5.22, 0.05, 0.05, -0.2], [-4.6, 0.375, 0.355, -0.16], [-4.2, 0.52, 0.5, -0.135]], cores.faixa);
  // capota comprida de dois lugares, com a moldura no meio
  add(esf, M(0, 0.46, -1.9, 0.05, 0, 0, 0.4, 0.46, 1.65), cores.vidro);
  add(box, M(0, 0.68, -1.75, 0, 0, 0, 0.62, 0.42, 0.06), cores.corpo);
  add(esf, M(0, 0.42, 0.2, 0, 0, 0, 0.36, 0.3, 1.9), cores.corpo);
  // tomadas de ar e a faixa laranja
  for (const s of [-1, 1]) {
    K.fus([[-1.3, 0.34, 0.66, 0.04], [-1.2, 0.42, 0.74, 0.04], [0.4, 0.44, 0.72, 0.02], [2.6, 0.12, 0.4, 0.04]], cores.corpo, 8, M(s * 0.68, 0, 0));
    add(box, M(s * 0.68, 0.04, -1.31, 0, 0, 0, 0.24, 0.5, 0.03), '#15181d');
    add(box, M(s * 0.905, 0.04, 0.0, 0, 0, 0, 0.03, 0.12, 2.0), cores.detalhe);
    asa(cores.corpo, M(0, -0.12, 0.35), 3.0, 1.25, 4.3, 1.45, 0.17, s, 0.45);
    asa(cores.faixa, M(0, -0.115, 0.35 + 1.45 * 0.8), 1.62, 1.26, 4.33, 0.3, 0.085, s, 3.6);
    add(esf, M(s * 4.32, -0.12, 1.5, 0, 0, 0, 0.06, 0.06, 0.12), s < 0 ? '#ff3b3b' : '#34d058');
    asa(cores.corpo, M(0, 0.12, 3.75), 1.15, 0.6, 1.95, 0.7, 0.09, s, 0.35);
  }
  // deriva e o bocal do motor
  deriva([[2.5, 0.5], [4.35, 0.5], [4.75, 2.1], [4.05, 2.12]], cores.faixa, add, extra);
  deriva([[3.62, 1.55], [4.62, 1.55], [4.68, 1.78], [3.8, 1.78]], cores.detalhe, (geo, m, cor) => add(geo, new THREE.Matrix4().makeScale(1.3, 1, 1).multiply(m), cor), extra);
  add(cil, M(0, 0.08, 4.5, Math.PI / 2, 0, 0, 0.4, 0.5, 0.4), '#4a4e57');
  add(cil, M(0, 0.08, 4.62, Math.PI / 2, 0, 0, 0.34, 0.3, 0.34), '#1a1c21');
  g.add(K.corpo());
  for (const e of extra) e.dispose();

  const mat = K.mat;
  const perna = (comprimento, raio) => { const p = new THREE.Group(); p.add(new THREE.Mesh(juntar([
    { geo: box, matriz: M(0, -comprimento / 2, 0, 0, 0, 0, 0.09, comprimento, 0.1), cor: '#d5d8dd' },
    { geo: cil, matriz: M(0, -comprimento, 0, 0, 0, Math.PI / 2, raio, 0.15, raio), cor: '#24272d' },
    { geo: cil, matriz: M(0, -comprimento, 0, 0, 0, Math.PI / 2, raio * 0.5, 0.16, raio * 0.5), cor: '#c9ccd2' },
  ]), mat)); return p; };
  const nariz = perna(0.75, 0.19); nariz.position.set(0, -0.36, -2.9); nariz.userData = { eixo: 'x', sinal: -1 };
  const tremE = perna(0.9, 0.25); tremE.position.set(-1.25, -0.16, 0.45); tremE.userData = { eixo: 'z', sinal: -1 };
  const tremD = perna(0.9, 0.25); tremD.position.set(1.25, -0.16, 0.45); tremD.userData = { eixo: 'z', sinal: 1 };
  const trem = [nariz, tremE, tremD]; for (const t of trem) g.add(t);

  // superfícies que mexem, acompanhando a borda de trás da asa
  const partes = {}; const sup = (nome, w, d, x, y, z, giro) => { const grupo = new THREE.Group(); const p = K.sup(cores.corpo, w, d, 0.07); grupo.position.set(x, y, z); grupo.rotation.y = giro; grupo.add(p); g.add(grupo); partes[nome] = p; };
  sup('aileronE', 1.3, 0.34, -3.1, -0.12, 2.12, 0.14); sup('aileronD', 1.3, 0.34, 3.1, -0.12, 2.12, -0.14);
  sup('flapE', 1.5, 0.4, -1.55, -0.12, 1.92, 0.14); sup('flapD', 1.5, 0.4, 1.55, -0.12, 1.92, -0.14);
  partes.profundor = new THREE.Group(); partes.profundor.position.set(0, 0.12, 4.35); g.add(partes.profundor);
  for (const s of [-1, 1]) { const p = K.sup(cores.faixa, 1.3, 0.3, 0.05); p.position.set(s * 1.2, 0, 0.18); p.rotation.y = -s * 0.28; partes.profundor.add(p); }
  partes.leme = K.sup(cores.faixa, 0.07, 0.3, 1.1); partes.leme.children[0].position.y = 0.55; partes.leme.position.set(0, 0.75, 4.42); partes.leme.rotation.x = 0; g.add(partes.leme);
  K.fim();

  // o fogo: três cones de luz um dentro do outro (azul por fora, laranja, miolo claro) e um clarão
  const fogo = new THREE.Group(); fogo.position.set(0, 0.08, 4.7); fogo.visible = false;
  for (const [r, c, cor, op, soma] of [[0.36, 5.2, '#4a86ff', 0.6, 1], [0.32, 4.2, '#ff6a10', 0.95], [0.2, 2.6, '#ffc860', 1]]) {
    const geo = new THREE.ConeGeometry(r, c, 18, 6, true); geo.rotateX(Math.PI / 2); geo.translate(0, 0, c / 2);
    const cores4 = []; const p = geo.attributes.position; const k = new THREE.Color(cor); for (let i = 0; i < p.count; i++) { const f = Math.max(0, 1 - p.getZ(i) / c) ** 1.2; cores4.push(k.r, k.g, k.b, f); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cores4, 4));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: op, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: soma ? THREE.AdditiveBlending : THREE.NormalBlending })); m.renderOrder = 6; fogo.add(m);
  }
  const brilho = criarClarao('#ff9a3c', 5, { opacidade: 0.7 }); fogo.add(brilho);
  const boca = new THREE.Mesh(new THREE.CircleGeometry(0.31, 20), new THREE.MeshBasicMaterial({ color: '#2a1208' })); boca.position.set(0, 0.08, 4.775); g.add(boca);
  g.add(fogo);
  g.userData = { tipo: 'falcao', partes, helices: [], trem, fogo, brilho, boca, ...EXTRAS.falcao };
  return g;
}

// Onde ficam o olho na cabine, a câmera de cauda, as luzes de navegação e os bicos dos efeitos.
const EXTRAS = {
  sabia: { olho: [-0.26, 0.66, -0.3], cauda: [0, 2.15, 5.2], luzes: [[-5.1, 1.06, -0.1], [5.1, 1.06, -0.1], [0, 1.85, 4.6]], sombra: 1 },
  gaviao: { olho: [0, 0.62, -0.05], cauda: [0, 1.9, 4.6], luzes: [[-4.1, -0.22, -0.05], [4.1, -0.22, -0.05], [0, 1.42, 3.75]], sombra: 0.85, fumaca: [0, 0.12, 3.95] },
  albatroz: { olho: [-0.3, 0.86, -0.55], cauda: [0, 2.6, 6.4], luzes: [[-6.6, 1.32, -0.05], [6.6, 1.32, -0.05], [0, 2.12, 5.3]], sombra: 1.3, respingos: [[-1.55, -1.95, -2.5], [1.55, -1.95, -2.5], [-1.55, -2.0, 0.4], [1.55, -2.0, 0.4]] },
  condor: { olho: [-0.32, 0.38, -1.75], cauda: [0, 2.6, 7.2], luzes: [[-5.9, -0.3, 0.0], [5.9, -0.3, 0.0], [0, 2.32, 6.05]], sombra: 1.25 },
  falcao: { olho: [0, 0.72, -2.4], cauda: [0, 2.7, 6.2], luzes: [[-4.36, -0.12, 1.5], [4.36, -0.12, 1.5], [0, 2.15, 4.6]], sombra: 1.05, rastros: [[-4.3, -0.12, 2.2], [4.3, -0.12, 2.2], [0, 0.08, 6.4]] },
};

export const CRIAR = { sabia: criarSabia, gaviao: criarGaviao, albatroz: criarAlbatroz, condor: criarCondor, falcao: criarFalcao };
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
  if (u.fogo) {
    // o fogo do jato só aparece com bastante potência, e treme
    const k = Math.max(0, Math.min(1, ((rpms[0] ?? 0) / 15000 - 0.72) / 0.28)); u.tempo = (u.tempo ?? 0) + dt; u.quente = k;
    const treme = 1 + 0.08 * Math.sin(u.tempo * 61) + 0.06 * Math.sin(u.tempo * 97 + 1);
    u.fogo.visible = k > 0.02; u.fogo.scale.set(0.8 + 0.2 * k, 0.8 + 0.2 * k, Math.max(0.01, k * treme));
    u.brilho.material.opacity = 0.75 * k * treme; u.brilho.scale.set(5, 5, 1);
    u.boca.material.color.setRGB(0.12 + 1.1 * k, 0.04 + 0.42 * k * k, 0.02 + 0.08 * k * k);
  }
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
  let acumF = 0; let acumR = 0; let acumE = 0; let matiz = 0; let acumV = 0; let carga = 1; const vAntes = new THREE.Vector3(); let temAntes = false;
  const MEIA_ASA = { sabia: [5, 1.06], gaviao: [4, -0.22], albatroz: [6.5, 1.32], condor: [5.8, -0.3], falcao: [4.3, -0.12] };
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
          tmpV.set(av.v.x, av.v.y, av.v.z); tmp.addScaledVector(tmpV, -acumF); tmpV.multiplyScalar(0.05); // espalha pelo caminho andado no quadro
          cor.setHSL(matiz, 0.85, 0.6);
          fumaca.soltar(tmp, tmpV, { tam: 0.7, cresce: 3.5, vida: reduzir ? 3 : 7, cor });
        }
      } else acumF = 0;
      // vapor nas pontas das asas quando a curva aperta (mais de umas duas vezes o peso)
      if (temAntes && dt > 0.001) { tmpV.set(av.v.x, av.v.y, av.v.z).sub(vAntes).divideScalar(dt); tmpV.y += 9.8; const g = tmpV.length() / 9.8; if (g < 12) carga += (g - carga) * Math.min(1, dt * 5); }
      vAntes.set(av.v.x, av.v.y, av.v.z); temAntes = true;
      if (carga > 2 && !av.noChao && !reduzir && MEIA_ASA[u.tipo]) {
        acumV += dt;
        while (acumV > 0.025) { acumV -= 0.025; for (const lado of [-1, 1]) { tmp.set(lado * MEIA_ASA[u.tipo][0], MEIA_ASA[u.tipo][1], 0.6).applyQuaternion(aviao.quaternion).add(aviao.position); fumaca.soltar(tmp, tmpV.set(0, 0, 0), { tam: 0.12, cresce: 2, vida: 0.9, cor: cor.set('#ffffff') }); } }
      } else acumV = 0;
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
  const mat = guardar(new THREE.MeshBasicMaterial({ color: '#ffffff', map: guardar(texFumaca()), transparent: true, opacity: 0.62, depthWrite: false }));
  const malha = new THREE.InstancedMesh(guardar(new THREE.PlaneGeometry(3, 3)), mat, n);
  malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  malha.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
  malha.instanceColor.setUsage(THREE.DynamicDrawUsage);
  malha.frustumCulled = false; malha.count = 0; malha.renderOrder = 4;
  const ps = Array.from({ length: n }, () => ({ vivo: false, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, vida: 6, tam: 1, cresce: 4, c: new THREE.Color() }));
  let prox = 0;
  const giro = new THREE.Quaternion(); const frente = new THREE.Vector3(0, 0, 1);
  const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const s = new THREE.Vector3(); const branco = new THREE.Color('#f4f4f4'); const c = new THREE.Color();
  return {
    malha,
    soltar(p, v, { tam = 1, cresce = 4, vida = 6, cor }) {
      const a = ps[prox]; prox = (prox + 1) % n;
      a.vivo = true; a.p.copy(p); a.v.copy(v); a.t = 0; a.vida = vida; a.tam = tam; a.cresce = cresce; a.c.copy(cor); a.giro = Math.random() * 6.283;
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
        if (cam) { m4.lookAt(cam, a.p, UP); q.setFromRotationMatrix(m4); q.multiply(giro.setFromAxisAngle(frente, a.giro)); }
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
