// Céu Aberto em 3D: monta a cena do Arquipélago Azul (céu, mar, chão em pedaços, rio, estradas,
// árvores, vila, os quatro aeroportos, nuvens e chuva), o Sabiá e as câmeras. A física fica em voo.js;
// aqui só se desenha o estado que ela calcula. O chão está em voo3d-terreno.js e os aeroportos em
// voo3d-aeroportos.js. Os eixos são os mesmos da física: x leste, y para cima, z sul; o avião aponta
// o nariz para -z.
import { THREE, textura, toon, texBrilho, descartar } from './3d/base.js';
import * as mundo from './voo-mundo.js';
import { juntar, M, UP, FORMAS, texLuz } from './voo3d-pecas.js';
import { criarTerreno, montarAguaDoce, montarEstradas, criarArvores, montarEnfeites } from './voo3d-terreno.js';
import { montarAeroporto } from './voo3d-aeroportos.js';

const RAD = Math.PI / 180;
const tmpM = new THREE.Matrix4(); const tmpQ = new THREE.Quaternion(); const tmpP = new THREE.Vector3(); const tmpS = new THREE.Vector3();
const tmpC = new THREE.Color(); const tmpE = new THREE.Euler();

// Tubo de seções (para a fuselagem): cada seção é [z, largura, altura, centro y].
function fuselagem(secoes, n = 12) {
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
  const base = pos.length / 3;
  for (const [i, sinal] of [[0, -1], [secoes.length - 1, 1]]) {
    const [z, , , yc] = secoes[i];
    const centro = pos.length / 3; pos.push(0, yc, z);
    for (let k = 0; k < n; k++) {
      const a = i * n + k; const b = i * n + ((k + 1) % n);
      if (sinal < 0) idx.push(centro, a, b); else idx.push(centro, b, a);
    }
  }
  void base;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------- O Sabiá ----------
// Monomotor de asa alta, branco com vermelho. Partes que mexem: hélice, ailerons, flaps, profundor e leme.
export function criarSabia(cores = { corpo: '#f6f3ec', faixa: '#e8453c', detalhe: '#e8453c', vidro: '#2f4f73' }) {
  const g = new THREE.Group();
  const mat = toon('#ffffff', { vertexColors: true });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const cil = new THREE.CylinderGeometry(1, 1, 1, 10);
  const esf = new THREE.SphereGeometry(1, 10, 8);
  const pecas = [];
  const add = (geo, matriz, cor) => pecas.push({ geo, matriz, cor });
  const fus = fuselagem([
    [-2.32, 0.62, 0.62, 0.02], [-2.2, 0.92, 0.9, 0.04], [-1.5, 1.05, 1.12, 0.08], [-0.95, 1.12, 1.5, 0.27],
    [0.9, 1.1, 1.52, 0.27], [2.0, 0.72, 1.0, 0.32], [3.6, 0.34, 0.6, 0.42], [4.75, 0.12, 0.34, 0.5],
  ]);
  add(fus, null, cores.corpo);
  // faixa vermelha dos lados e capô
  add(box, M(0, -0.05, 1.4, 0, 0, 0, 0.98, 0.14, 4.4), cores.faixa);
  add(fuselagem([[-2.33, 0.64, 0.64, 0.02], [-2.2, 0.94, 0.92, 0.04], [-1.6, 1.07, 1.14, 0.08]]), null, cores.detalhe);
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
    // montante
    const a = new THREE.Vector3(s * 0.52, -0.38, 0.05); const b = new THREE.Vector3(s * 2.6, 0.98, 0.1);
    const meio = a.clone().add(b).multiplyScalar(0.5); const len = a.distanceTo(b);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize());
    add(cil, new THREE.Matrix4().compose(meio, q, new THREE.Vector3(0.04, len, 0.07)), '#d9d6cf');
    // luzes de navegação
    add(esf, M(s * 5.02, 1.06, -0.1, 0, 0, 0, 0.08, 0.08, 0.08), s < 0 ? '#ff3b3b' : '#34d058');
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
  const deriva = new THREE.Shape();
  deriva.moveTo(3.55, 0.45); deriva.lineTo(4.55, 0.45); deriva.lineTo(4.55, 1.75); deriva.lineTo(4.25, 1.78); deriva.closePath();
  const geoDeriva = new THREE.ExtrudeGeometry(deriva, { depth: 0.07, bevelEnabled: false });
  add(geoDeriva, new THREE.Matrix4().makeRotationY(-Math.PI / 2).premultiply(M(0.035, 0, 0)), cores.faixa);
  const corpo = new THREE.Mesh(juntar(pecas), mat);
  g.add(corpo);
  geoDeriva.dispose(); fus.dispose();

  // partes que mexem (cada uma gira na dobradiça)
  const sup = (cor, w, d, h = 0.1) => { const m = new THREE.Mesh(juntar([{ geo: box, matriz: M(0, 0, d / 2, 0, 0, 0, w, h, d), cor }]), mat); const grupo = new THREE.Group(); grupo.add(m); return grupo; };
  const partes = {};
  partes.aileronE = sup(cores.corpo, 1.8, 0.36); partes.aileronE.position.set(-3.5, 1.04, 0.6);
  partes.aileronD = sup(cores.corpo, 1.8, 0.36); partes.aileronD.position.set(3.5, 1.04, 0.6);
  partes.flapE = sup(cores.corpo, 1.9, 0.36); partes.flapE.position.set(-1.55, 1.04, 0.6);
  partes.flapD = sup(cores.corpo, 1.9, 0.36); partes.flapD.position.set(1.55, 1.04, 0.6);
  partes.profundor = sup(cores.corpo, 3.4, 0.42, 0.06); partes.profundor.position.set(0, 0.45, 4.41);
  const lemeG = new THREE.Group();
  lemeG.add(new THREE.Mesh(juntar([{ geo: box, matriz: M(0, 0.62, 0.17, 0, 0, 0, 0.06, 1.25, 0.34), cor: cores.corpo }, { geo: box, matriz: M(0, 1.05, 0.17, 0, 0, 0, 0.065, 0.36, 0.34), cor: cores.faixa }]), mat));
  lemeG.position.set(0, 0.45, 4.55);
  partes.leme = lemeG;
  // hélice: cubo e duas pás; quando gira rápido, aparece um disco
  const helice = new THREE.Group(); helice.position.set(0, 0.02, -2.38);
  const cone = new THREE.ConeGeometry(0.2, 0.45, 10);
  helice.add(new THREE.Mesh(juntar([{ geo: cone, matriz: M(0, 0, -0.18, -Math.PI / 2, 0, 0), cor: cores.detalhe }, { geo: box, matriz: M(0, 0.48, -0.05, 0, 0, 0.08, 0.14, 0.95, 0.04), cor: '#3a3d44' }, { geo: box, matriz: M(0, -0.48, -0.05, 0, 0, 0.08, 0.14, 0.95, 0.04), cor: '#3a3d44' }]), mat));
  cone.dispose();
  const discoMat = new THREE.MeshBasicMaterial({ color: 0x40444c, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const disco = new THREE.Mesh(new THREE.CircleGeometry(0.98, 24), discoMat);
  disco.position.z = -0.06;
  helice.add(disco);
  partes.helice = helice;
  for (const p of Object.values(partes)) g.add(p);
  box.dispose(); cil.dispose(); esf.dispose();
  g.userData = { partes, disco, mat, discoMat };
  return g;
}

function animarSabia(aviao, { aileron = 0, profundor = 0, leme = 0, flaps = 0, rpm = 0 }, dt) {
  const p = aviao.userData.partes;
  // rolar para a direita: aileron direito sobe, esquerdo desce
  p.aileronE.rotation.x = aileron * 0.35; p.aileronD.rotation.x = -aileron * 0.35;
  p.flapE.rotation.x = (flaps * Math.PI) / 180; p.flapD.rotation.x = (flaps * Math.PI) / 180;
  p.profundor.rotation.x = -profundor * 0.4; // puxar: o profundor sobe
  p.leme.rotation.y = leme * 0.4;
  const giros = (rpm / 60) * Math.PI * 2;
  p.helice.rotation.z -= Math.min(giros * dt, 1.1 + (rpm / 2700) * 0.6); // passos menores enganam o olho como num filme
  aviao.userData.discoMat.opacity = Math.min(0.28, Math.max(0, (rpm - 600) / 3000));
}

function texSombra() {
  return textura(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.55, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  });
}

function texPonto() {
  return textura(64, 64, (ctx) => {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(30,40,70,.6)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(32, 32, 22, 0, 7); ctx.stroke(); ctx.fill();
  });
}



// A lua: um disco claro com manchas.
function texLua() {
  return textura(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 64);
    g.addColorStop(0, 'rgba(235,240,255,.55)'); g.addColorStop(0.3, 'rgba(200,215,255,.18)'); g.addColorStop(1, 'rgba(200,215,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#f4f2e6'; ctx.beginPath(); ctx.arc(64, 64, 20, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(150,150,140,.35)';
    for (const [x, y, r] of [[58, 58, 5], [71, 66, 4], [62, 73, 3], [70, 55, 2.5]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  });
}

// ---------- Horas do dia ----------
// manhã: sol baixo e luz dourada; meio-dia: sol alto, luz branca e céu bem azul; pôr do sol: laranja.
const HORAS = {
  manha: { ceu: ['#4a8fd8', '#a9cdf0', '#ffd9a8'], nevoa: '#e8dcc8', sol: { az: 78, el: 14 }, luz: 0xffd29a, luzI: 2.25, hemi: [0xffe9cf, 0x6d7a50, 0.95], mar: '#3184cc', fundo: '#1a5c95', halo: '#ffe2a8' },
  tarde: { ceu: ['#1f6fe0', '#6fb2f5', '#cfe8ff'], nevoa: '#d3e7fa', sol: { az: 200, el: 72 }, luz: 0xffffff, luzI: 2.75, hemi: [0xeaf6ff, 0x6f8a55, 1.2], mar: '#1f86de', fundo: '#14609e', halo: '#ffffff' },
  por: { ceu: ['#3b4f9e', '#ff9a6a', '#ffd6a6'], nevoa: '#f0b996', sol: { az: 272, el: 5 }, luz: 0xffb27a, luzI: 2.0, hemi: [0xffcaa6, 0x5c4a5e, 1.0], mar: '#3d6fb8', fundo: '#22406e', halo: '#ffcf8a' },
  // noite: o "sol" é a lua (luz azulada e fraca), céu escuro com estrelas e as luzes acesas
  noite: { ceu: ['#03060f', '#0a1430', '#1a2a52'], nevoa: '#0e1832', sol: { az: 135, el: 34 }, luz: 0xa9bcff, luzI: 0.3, hemi: [0x4a5a88, 0x05080e, 0.3], mar: '#0c2242', fundo: '#061327', halo: '#e8eeff', noite: true },
};
// o tempo puxa as cores para o cinza, escurece a luz e fecha a neblina
const CLIMA = {
  sol: { cinza: null, mistura: 0, luz: 1, perto: 3000, longe: 26000, sol: true },
  nuvens: { cinza: '#c3cbd5', mistura: 0.4, luz: 0.78, perto: 2200, longe: 16000, sol: true },
  chuva: { cinza: '#8e98a4', mistura: 0.8, luz: 0.5, perto: 250, longe: 4500, sol: false },
  neblina: { cinza: '#d9dee3', mistura: 0.85, luz: 0.62, perto: 40, longe: 1300, sol: false },
};

// As câmeras: nome que aparece na tela e se é "de fora" (mostra a bússola em fita).
export const CAMERAS = [
  { id: 'cabine', nome: 'Cabine', icone: '🧑‍✈️' },
  { id: 'fora', nome: 'Perseguição', icone: '🎥' },
  { id: 'longe', nome: 'Perseguição longe', icone: '🔭' },
  { id: 'lateral', nome: 'Lateral', icone: '↔️' },
  { id: 'frente', nome: 'De frente', icone: '👀' },
  { id: 'cauda', nome: 'Na cauda', icone: '🛩️' },
  { id: 'torre', nome: 'Torre', icone: '🗼' },
  { id: 'cima', nome: 'De cima', icone: '⬇️' },
  { id: 'livre', nome: 'Livre (arraste)', icone: '🔄' },
];

// ---------- Cena ----------
export function criarCena(canvas, { reduzirMovimento = false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', logarithmicDepthBuffer: true });
    if (!renderer.getContext()) throw new Error('sem contexto');
  } catch {
    return null;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 1, 48000);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x666666, 1); cena.add(hemi);
  const sol = new THREE.DirectionalLight(0xffffff, 2); cena.add(sol, sol.target);
  const descartaveis = [];
  const guardar = (x) => { descartaveis.push(x); return x; };

  // céu: uma esfera com degradê nos vértices que acompanha a câmera
  const geoCeu = guardar(new THREE.SphereGeometry(20000, 32, 16));
  geoCeu.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geoCeu.attributes.position.count * 3), 3));
  const ceu = new THREE.Mesh(geoCeu, guardar(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));
  ceu.renderOrder = -10;
  cena.add(ceu);
  const astro = new THREE.Sprite(guardar(new THREE.SpriteMaterial({ map: texBrilho(), color: 0xfff6d6, fog: false, depthWrite: false, transparent: true })));
  astro.scale.set(1600, 1600, 1);
  astro.renderOrder = -9;
  cena.add(astro);
  const dirAstro = new THREE.Vector3(0, 1, 0);
  const matSol = astro.material; const mapaSol = matSol.map; const mapaLua = guardar(texLua());

  // estrelas (só à noite): pontinhos numa esfera que acompanha a câmera
  const estrelas = (() => {
    const rnd = mundo.semente(31); const pos = []; const cor = [];
    for (let k = 0; k < 900; k++) {
      const y = 0.06 + rnd() * 0.94; const a = rnd() * Math.PI * 2; const r = Math.sqrt(1 - y * y);
      pos.push(Math.cos(a) * r * 15000, y * 15000, Math.sin(a) * r * 15000);
      const b = 0.55 + rnd() * 0.45; tmpC.setRGB(b, b, Math.min(1, b + 0.08)); cor.push(tmpC.r, tmpC.g, tmpC.b);
    }
    const g = guardar(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
    const p = new THREE.Points(g, guardar(new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, transparent: true })));
    p.renderOrder = -9; p.frustumCulled = false; p.visible = false;
    return p;
  })();
  cena.add(estrelas);
  // luzinhas da vila, do vilarejo, do farol e dos prédios dos aeroportos (só à noite)
  const luzesVila = (() => {
    const pos = []; const cor = []; const rnd = mundo.semente(17);
    const quentes = ['#ffd27a', '#ffe3a3', '#ffc46b', '#fff0c8'];
    for (const c of mundo.casas()) {
      if (rnd() < 0.15) continue; // algumas casas já dormiram
      pos.push(c.x, c.y + c.alto * 0.55, c.z); tmpC.set(quentes[Math.floor(rnd() * 4)]); cor.push(tmpC.r, tmpC.g, tmpC.b);
    }
    // postes ao longo da Estrada do Porto
    const e = mundo.ESTRADAS[0].pontos;
    for (let i = 0; i < e.length - 1; i++) {
      const n = Math.round(Math.hypot(e[i + 1][0] - e[i][0], e[i + 1][1] - e[i][1]) / 160);
      for (let k = 0; k < n; k++) {
        const x = e[i][0] + (e[i + 1][0] - e[i][0]) * (k / n); const z = e[i][1] + (e[i + 1][1] - e[i][1]) * (k / n);
        pos.push(x, Math.max(0, mundo.altura(x, z)) + 6, z); tmpC.set('#ffcf8a'); cor.push(tmpC.r, tmpC.g, tmpC.b);
      }
    }
    const F = mundo.FAROL; pos.push(F.x, Math.max(2, mundo.altura(F.x, F.z)) + 22, F.z); tmpC.set('#fff4c0'); cor.push(tmpC.r, tmpC.g, tmpC.b);
    for (const ap of mundo.AEROPORTOS) for (const pr of ap.predios) {
      const w = mundo.paraMundo(ap, pr.ao, pr.lado);
      for (const d of [-0.5, 0, 0.5]) { pos.push(w.x + d * pr.ma, ap.elevacao + pr.alto * 0.6, w.z + d * pr.ml); tmpC.set('#ffe7b0'); cor.push(tmpC.r, tmpC.g, tmpC.b); }
    }
    const g = guardar(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
    const p = new THREE.Points(g, guardar(new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, vertexColors: true, map: texLuz(), transparent: true, depthWrite: false, alphaTest: 0.05 })));
    p.renderOrder = 4; p.visible = false;
    return p;
  })();
  cena.add(luzesVila);

  // mar: uma superfície quase transparente sobre um fundo azul, para as praias rasas aparecerem.
  // Os dois acompanham a câmera (o mundo é grande).
  const matMar = guardar(new THREE.MeshLambertMaterial({ color: '#2f86d6', transparent: true, opacity: 0.8, depthWrite: true }));
  const mar = new THREE.Mesh(guardar(new THREE.PlaneGeometry(120000, 120000)), matMar);
  mar.rotation.x = -Math.PI / 2;
  cena.add(mar);
  const matFundo = guardar(new THREE.MeshBasicMaterial({ color: '#1a5c95' }));
  const fundoMar = new THREE.Mesh(guardar(new THREE.PlaneGeometry(120000, 120000)), matFundo);
  fundoMar.rotation.x = -Math.PI / 2; fundoMar.position.y = -60;
  cena.add(fundoMar);

  // chão, água doce, estradas, árvores, vila e fazenda
  const terreno = criarTerreno(guardar);
  cena.add(terreno.grupo);
  const matAgua = guardar(toon('#4aa3e6'));
  cena.add(montarAguaDoce(guardar, matAgua));
  cena.add(montarEstradas(guardar));
  const arvores = criarArvores(guardar);
  cena.add(arvores.grupo);
  const enfeites = montarEnfeites(guardar);
  cena.add(enfeites.grupo);

  // os quatro aeroportos
  const aeroportos = mundo.AEROPORTOS.map((ap) => montarAeroporto(ap, { guardar, renderer, criarSabia }));
  for (const a of aeroportos) cena.add(a.grupo, a.fora);

  // nuvens (só as perto da câmera) e chuva
  const nuvens = criarNuvens(guardar);
  cena.add(nuvens.grupo);
  const chuva = criarChuva(guardar);
  cena.add(chuva.linhas);

  // o avião e a sombra embaixo dele
  const aviao = criarSabia();
  cena.add(aviao);
  // luzes de navegação do Sabiá à noite: vermelha na asa esquerda, verde na direita e o pisca branco na cauda
  const luzesAviao = [['#ff3b3b', -5.1, 1.06, -0.1], ['#34d058', 5.1, 1.06, -0.1], ['#ffffff', 0, 1.85, 4.6]].map(([cor, x, y, z]) => {
    const sp = new THREE.Sprite(guardar(new THREE.SpriteMaterial({ map: texLuz(), color: cor, transparent: true, depthWrite: false, fog: false })));
    sp.position.set(x, y, z); sp.scale.setScalar(1.6); sp.visible = false; sp.renderOrder = 6;
    aviao.add(sp);
    return sp;
  });
  const sombra = new THREE.Mesh(guardar(new THREE.PlaneGeometry(10, 8)), guardar(new THREE.MeshBasicMaterial({ map: guardar(texSombra()), transparent: true, depthWrite: false })));
  sombra.rotation.x = -Math.PI / 2;
  sombra.renderOrder = 2;
  cena.add(sombra);

  // trajetória prevista (nível fácil)
  const NPT = 24;
  const geoPts = guardar(new THREE.BufferGeometry());
  geoPts.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NPT * 3), 3));
  geoPts.setDrawRange(0, 0);
  const pontos = new THREE.Points(geoPts, guardar(new THREE.PointsMaterial({ size: 9, sizeAttenuation: false, map: guardar(texPonto()), transparent: true, depthWrite: false, alphaTest: 0.2 })));
  pontos.frustumCulled = false;
  pontos.renderOrder = 5;
  cena.add(pontos);

  // coisas das lições: os aros do circuito (com um caminho tracejado discreto entre eles) e o caminhão na pista
  const licao = { grupo: new THREE.Group(), aros: [], linha: null, caminhao: null, giroflex: null, atual: -1 };
  cena.add(licao.grupo);
  const geoAro = guardar(new THREE.TorusGeometry(1, 0.09, 8, 48));
  function montarLicao({ aros = null, obstaculo = null } = {}) {
    for (const o of [...licao.grupo.children]) { licao.grupo.remove(o); o.traverse?.((x) => { if (x.isMesh || x.isLine || x.isSprite) { if (x.geometry !== geoAro) x.geometry?.dispose?.(); x.material?.dispose?.(); } }); }
    licao.aros = []; licao.linha = null; licao.caminhao = null; licao.giroflex = null; licao.atual = -1;
    if (aros) {
      for (const a of aros) {
        const m = new THREE.Mesh(geoAro, new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: 0.5, depthWrite: false, fog: false }));
        m.position.set(a.x, a.y, a.z);
        m.rotation.y = (-a.dir * Math.PI) / 180; // o furo do aro fica de frente para quem passa
        m.scale.setScalar(a.raio ?? 32);
        m.renderOrder = 5;
        licao.grupo.add(m);
        licao.aros.push(m);
      }
      const g = new THREE.BufferGeometry().setFromPoints(aros.map((a) => new THREE.Vector3(a.x, a.y, a.z)));
      licao.linha = new THREE.Line(g, new THREE.LineDashedMaterial({ color: '#ffe680', dashSize: 40, gapSize: 30, transparent: true, opacity: 0.45, depthWrite: false }));
      licao.linha.computeLineDistances();
      licao.linha.frustumCulled = false;
      licao.grupo.add(licao.linha);
      aroAtual(0);
    }
    if (obstaculo) {
      const { caixa, cilindro } = FORMAS;
      const c = new THREE.Group();
      const pecas = [
        { geo: caixa, matriz: M(0, 1.0, 0, 0, 0, 0, 2.5, 0.5, 9), cor: '#3a3d44' },
        { geo: caixa, matriz: M(0, 1.9, -3.4, 0, 0, 0, 2.5, 2.1, 2.2), cor: '#e8453c' },
        { geo: caixa, matriz: M(0, 2.35, -4.52, 0, 0, 0, 2.2, 0.8, 0.05), cor: '#2f4f73' },
        { geo: cilindro, matriz: M(0, 2.2, 1.1, Math.PI / 2, 0, 0, 1.2, 6.2, 1.2), cor: '#ffd84a' },
        { geo: caixa, matriz: M(0, 2.2, 1.1, 0, 0, 0, 2.46, 0.3, 6.2), cor: '#ffffff' },
      ];
      for (const [x, z] of [[-1.2, -3.4], [1.2, -3.4], [-1.2, 2.2], [1.2, 2.2], [-1.2, 3.6], [1.2, 3.6]]) pecas.push({ geo: cilindro, matriz: M(x, 0.55, z, 0, 0, Math.PI / 2, 0.55, 0.4, 0.55), cor: '#1d1f24' });
      const corpo = new THREE.Mesh(juntar(pecas), toon('#ffffff', { vertexColors: true }));
      c.add(corpo);
      const gf = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLuz(), color: '#ffa020', transparent: true, depthWrite: false, fog: false }));
      gf.position.set(0, 3.3, -3.4); gf.renderOrder = 6;
      c.add(gf);
      const h = mundo.altura(obstaculo.x, obstaculo.z);
      c.position.set(obstaculo.x, Math.max(h, mundo.ILHA_AZUL.elevacao) + 0.08, obstaculo.z);
      c.rotation.y = (-obstaculo.rumo * Math.PI) / 180;
      c.scale.setScalar(obstaculo.escala ?? 1); // um caminhão-tanque grande, para ver de longe
      licao.grupo.add(c);
      licao.caminhao = c; licao.giroflex = gf;
    }
  }
  // o próximo aro brilha amarelo; os seguintes ficam claros e fracos; os já passados somem
  function aroAtual(k) {
    licao.atual = k;
    licao.aros.forEach((m, j) => {
      m.visible = j >= k;
      m.material.color.set(j === k ? '#ffd84a' : '#ffffff');
      m.material.opacity = j === k ? 0.95 : 0.6;
    });
  }

  let hora = HORAS.manha; let clima = CLIMA.sol; let tempoId = 'sol'; let semente = 1;
  const corNevoa = new THREE.Color(); const branco = new THREE.Color('#eef2f6');
  let largura = 1; let altura = 1; let razaoPixel = 1; let dprMax = 1;
  let somaQuadros = 0; let nQuadros = 0; let ultimoAjuste = 0; let tempo = 0; let qualidade = 1;
  let dentroNuvem = 0;
  let ehNoite = false;

  function montar({ hora: h = 'manha', tempo: tp = 'sol', semente: s = 1 } = {}) {
    hora = HORAS[h] ?? HORAS.manha; tempoId = CLIMA[tp] ? tp : 'sol'; clima = CLIMA[tempoId]; semente = s;
    const dirSol = new THREE.Vector3(Math.sin(hora.sol.az * RAD) * Math.cos(hora.sol.el * RAD), Math.sin(hora.sol.el * RAD), -Math.cos(hora.sol.az * RAD) * Math.cos(hora.sol.el * RAD));
    const cinza = clima.cinza ? new THREE.Color(clima.cinza) : null;
    const mix = (c) => (cinza ? c.lerp(cinza, clima.mistura) : c);
    const topo = mix(new THREE.Color(hora.ceu[0])); const meio = mix(new THREE.Color(hora.ceu[1])); const hor = mix(new THREE.Color(hora.ceu[2]));
    const nev = mix(new THREE.Color(hora.nevoa)); const halo = new THREE.Color(hora.halo);
    corNevoa.copy(nev);
    const pos = geoCeu.attributes.position; const cor = geoCeu.attributes.color;
    const v = new THREE.Vector3();
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k).normalize();
      const y = v.y;
      if (y < 0) tmpC.copy(nev);
      else if (y < 0.18) tmpC.copy(hor).lerp(meio, y / 0.18);
      else tmpC.copy(meio).lerp(topo, Math.min(1, (y - 0.18) / 0.6));
      if (y < 0.06 && y >= 0) tmpC.lerp(nev, 1 - y / 0.06);
      const perto = Math.max(0, v.dot(dirSol));
      if (clima.sol) tmpC.lerp(halo, perto ** 12 * 0.8);
      cor.setXYZ(k, tmpC.r, tmpC.g, tmpC.b);
    }
    cor.needsUpdate = true;
    cena.fog = new THREE.Fog(nev, clima.perto, clima.longe);
    renderer.setClearColor(nev);
    sol.color.set(hora.luz); sol.intensity = hora.luzI * clima.luz;
    sol.position.copy(dirSol).multiplyScalar(1000);
    hemi.color.set(hora.hemi[0]); hemi.groundColor.set(hora.hemi[1]); hemi.intensity = hora.hemi[2] * (0.75 + 0.25 * clima.luz);
    dirAstro.copy(dirSol);
    astro.material.color.set(hora.halo);
    astro.visible = clima.sol;
    // à noite: lua no lugar do sol, estrelas, luzes da vila, da pista e do avião
    const noite = !!hora.noite;
    matSol.map = noite ? mapaLua : mapaSol; matSol.needsUpdate = true;
    astro.scale.setScalar(noite ? 1300 : 1600);
    estrelas.visible = noite && clima.sol;
    luzesVila.visible = noite;
    for (const l of luzesAviao) l.visible = noite;
    for (const a of aeroportos) a.noite(noite);
    ehNoite = noite;
    matMar.color.set(hora.mar); matFundo.color.set(hora.fundo);
    if (cinza) { matMar.color.lerp(cinza, clima.mistura * 0.35); matFundo.color.lerp(cinza, clima.mistura * 0.3); }
    nuvens.montar(tempoId, semente, cinza, hora.noite);
    chuva.linhas.visible = false;
    cam.iniciada = false;
  }

  // Monta o chão perto de um ponto antes do primeiro quadro (sem pressa, ainda na tela de espera).
  function preparar(x, y, z) {
    terreno.atualizar({ x, y, z }, 0, 4000);
    arvores.atualizar({ x, y, z }, true);
    nuvens.atualizar({ x, y, z }, true);
  }

  // ---------- Quadro ----------
  // estado: { av, camera, orbita, painel (fração da tela coberta embaixo), trajetoria, controles, vento }
  function quadro(dtReal, estado) {
    const dt = Math.min(0.1, dtReal);
    tempo += dt;
    const av = estado.av;
    aviao.position.set(av.p.x, av.p.y, av.p.z);
    aviao.quaternion.set(av.q.x, av.q.y, av.q.z, av.q.w);
    animarSabia(aviao, { ...estado.controles, flaps: av.flapsGraus, rpm: av.rpm }, dt);
    const modo = estado.camera;
    aviao.visible = modo !== 'cabine' || trans.t < 0.5;

    // sombra no chão (ou na água), mais fraca quanto mais alto
    const hc = mundo.alturaDoChao(av.p.x, av.p.z);
    const alto = av.p.y - hc;
    sombra.visible = alto < 120;
    if (sombra.visible) {
      sombra.position.set(av.p.x, hc + 0.15, av.p.z);
      const fr = tmpFr.set(0, 0, -1).applyQuaternion(aviao.quaternion);
      sombra.rotation.z = -Math.atan2(fr.x, -fr.z);
      sombra.material.opacity = Math.max(0, 1 - alto / 120) * 0.9;
      const s = 1 + alto / 200;
      sombra.scale.set(s, s, 1);
    }

    // trajetória prevista
    const tr = estado.trajetoria;
    if (tr && tr.length) {
      const a = geoPts.attributes.position;
      const n = Math.min(NPT, tr.length);
      for (let k = 0; k < n; k++) a.setXYZ(k, tr[k].x, tr[k].y, tr[k].z);
      a.needsUpdate = true;
      geoPts.setDrawRange(0, n);
    } else geoPts.setDrawRange(0, 0);

    for (const a of aeroportos) a.biruta(estado.vento, tempo);
    if (!reduzirMovimento) enfeites.animar(tempo);

    posicionarCamera(av, modo, estado, dt);
    const cp = camera.position;
    const pixel = (2 * Math.tan((camera.fov * RAD) / 2)) / altura;
    for (const a of aeroportos) a.papi(cp, pixel, cena.fog.far);
    ceu.position.copy(cp);
    astro.position.copy(dirAstro).multiplyScalar(9000).add(cp);
    if (estrelas.visible) estrelas.position.copy(cp);
    if (ehNoite) luzesAviao[2].visible = (tempo % 1.2) < 0.12; // o pisca da cauda
    if (licao.giroflex) {
      // o giroflex do caminhão pisca e, de longe, fica com uns pixels de tamanho
      const d = licao.caminhao.position.distanceTo(cp);
      licao.giroflex.scale.setScalar((Math.max(3, d * pixel * 16) / licao.caminhao.scale.x) * (0.55 + 0.45 * Math.abs(Math.sin(tempo * 5))));
    }
    mar.position.set(Math.round(cp.x / 2000) * 2000, 0, Math.round(cp.z / 2000) * 2000);
    fundoMar.position.set(mar.position.x, -60, mar.position.z);

    // chão, árvores e nuvens perto da câmera
    terreno.atualizar(cp, dt, 5, cena.fog.far);
    arvores.atualizar(cp);
    nuvens.atualizar(cp);

    // dentro da nuvem tudo fica branco; na chuva, as gotas passam pela câmera
    const dn = mundo.nuvemEm(tempoId, cp.x, cp.y, cp.z, semente);
    dentroNuvem += (dn - dentroNuvem) * Math.min(1, dt * 4);
    const f = cena.fog;
    f.color.copy(corNevoa).lerp(branco, dentroNuvem);
    f.near = clima.perto * (1 - dentroNuvem) + 2 * dentroNuvem;
    f.far = clima.longe * (1 - dentroNuvem) + 90 * dentroNuvem;
    renderer.setClearColor(f.color);
    const chovendo = tempoId === 'chuva' && cp.y < mundo.TEMPOS.chuva.base + 200;
    chuva.linhas.visible = chovendo && modo !== 'cabine';
    if (chuva.linhas.visible) chuva.animar(cp, av.v, dt, reduzirMovimento);

    renderer.render(cena, camera);

    // aparelho sofrendo: baixa a resolução e o detalhe aos poucos
    somaQuadros += dtReal; nQuadros++;
    if (tempo - ultimoAjuste > 3 && nQuadros > 45) {
      const media = somaQuadros / nQuadros;
      if (media > 0.036) {
        if (razaoPixel > 0.75) { razaoPixel = Math.max(0.75, razaoPixel - 0.25); renderer.setPixelRatio(razaoPixel); aplicarPixel(); }
        else if (qualidade > 0.6) { qualidade -= 0.2; terreno.detalhe(qualidade); arvores.alcance(2400 * qualidade); }
      } else if (media < 0.02) {
        if (qualidade < 1) { qualidade = Math.min(1, qualidade + 0.2); terreno.detalhe(qualidade); arvores.alcance(2400 * qualidade); }
        else if (razaoPixel < dprMax) { razaoPixel = Math.min(dprMax, razaoPixel + 0.25); renderer.setPixelRatio(razaoPixel); aplicarPixel(); }
      }
      somaQuadros = 0; nQuadros = 0; ultimoAjuste = tempo;
    }
    return { nuvem: dentroNuvem, chovendo: tempoId === 'chuva' && cp.y < mundo.TEMPOS.chuva.base + 200, proaCamera: proaDaCamera() };
  }
  function aplicarPixel() { for (const a of aeroportos) a.tamanhoLuzes(5.5 * renderer.getPixelRatio()); }

  // ---------- Câmeras ----------
  const tmpFr = new THREE.Vector3(); const tmpOl = new THREE.Vector3(); const tmpAl = new THREE.Vector3(); const tmpUp = new THREE.Vector3();
  const olhoCabine = new THREE.Vector3(-0.26, 0.66, -0.3);
  const olhoCauda = new THREE.Vector3(0, 2.15, 5.2);
  const inclinaOlhar = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -4 * RAD);
  const inclinaCauda = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -6 * RAD);
  const cam = { pos: new THREE.Vector3(), olhar: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), proa: 0, iniciada: false, modo: null };
  // transição suave entre câmeras: parte da pose antiga e chega à nova
  const trans = { t: 1, pos: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 55 };
  const alvoQ = new THREE.Quaternion(); const m4 = new THREE.Matrix4();

  function aeroportoDaTorre(p) {
    let melhor = aeroportos[0]; let dmin = Infinity;
    for (const a of aeroportos) { const d = a.cameraTorre.distanceTo(p); if (d < dmin) { dmin = d; melhor = a; } }
    return melhor;
  }

  function posicionarCamera(av, modo, estado, dt) {
    if (modo !== cam.modo) {
      if (cam.modo && !reduzirMovimento) { trans.t = 0; trans.pos.copy(camera.position); trans.q.copy(camera.quaternion); trans.fov = camera.fov; }
      cam.modo = modo; cam.iniciada = false;
    }
    const deitado = largura / altura >= 1;
    tmpFr.set(0, 0, -1).applyQuaternion(aviao.quaternion);
    const h = Math.hypot(tmpFr.x, tmpFr.z) || 1;
    const fx = tmpFr.x / h; const fz = tmpFr.z / h;
    if (!cam.iniciada) cam.proa = Math.atan2(fx, -fz);
    // proa suavizada (as câmeras de fora não giram com cada tremidinha)
    const proaAv = Math.atan2(fx, -fz);
    let dp = proaAv - cam.proa; dp = Math.atan2(Math.sin(dp), Math.cos(dp));
    cam.proa += dp * (1 - Math.exp(-dt * 3));
    const sx = Math.sin(cam.proa); const sz = -Math.cos(cam.proa);
    let fov = deitado ? 55 : 66; let near = 1.2;
    let fixa = false; // câmera presa ao avião (sem atraso)
    const P = aviao.position;
    let alvo = tmpAl; let olhar = tmpOl; tmpUp.copy(UP);
    switch (modo) {
      case 'cabine':
        camera.position.copy(olhoCabine).applyQuaternion(aviao.quaternion).add(P);
        alvoQ.copy(aviao.quaternion).multiply(inclinaOlhar);
        fov = deitado ? 58 : 70; near = 0.3; fixa = true;
        break;
      case 'cauda':
        camera.position.copy(olhoCauda).applyQuaternion(aviao.quaternion).add(P);
        alvoQ.copy(aviao.quaternion).multiply(inclinaCauda);
        fov = deitado ? 62 : 74; near = 0.3; fixa = true;
        break;
      case 'longe': {
        const subida = Math.max(-0.5, Math.min(0.5, tmpFr.y));
        alvo.set(P.x - fx * 48, P.y + 13 - subida * 30, P.z - fz * 48);
        olhar.set(P.x + fx * 30, P.y + tmpFr.y * 30, P.z + fz * 30);
        break;
      }
      case 'lateral':
        // ao lado da asa direita, um pouco acima
        alvo.set(P.x - sz * 22 + sx * 2, P.y + 3, P.z + sx * 22 + sz * 2);
        olhar.copy(P);
        fov = deitado ? 50 : 62;
        break;
      case 'frente':
        // à frente e acima do nariz, olhando o avião de frente
        alvo.set(P.x + sx * 17, P.y + 4.5, P.z + sz * 17);
        olhar.set(P.x, P.y + 0.6, P.z);
        break;
      case 'torre': {
        const a = aeroportoDaTorre(P);
        alvo.copy(a.cameraTorre);
        olhar.copy(P);
        const d = Math.max(5, alvo.distanceTo(P));
        // zoom: o avião fica mais ou menos do mesmo tamanho, até um limite
        fov = Math.max(1.5, Math.min(deitado ? 60 : 70, (2 * Math.atan(18 / d)) / RAD * 1.4));
        fixa = true;
        camera.position.copy(alvo);
        camera.up.copy(UP);
        camera.lookAt(olhar);
        alvoQ.copy(camera.quaternion);
        break;
      }
      case 'cima': {
        const hc = 95 + Math.min(120, av.ias * 0.8);
        alvo.set(P.x - sx * 6, P.y + hc, P.z - sz * 6);
        olhar.copy(P);
        tmpUp.set(sx, 0, sz); // a proa fica para cima na tela
        fov = deitado ? 50 : 60;
        break;
      }
      case 'livre': {
        const o = estado.orbita ?? { az: 0, el: 0.25, dist: 18 };
        const az = cam.proa + Math.PI + o.az;
        const r = o.dist * Math.cos(o.el);
        alvo.set(P.x + Math.sin(az) * r, P.y + 1 + o.dist * Math.sin(o.el), P.z - Math.cos(az) * r);
        olhar.set(P.x, P.y + 0.8, P.z);
        break;
      }
      default: { // 'fora': atrás e um pouco acima, só girando com a proa, com atraso suave
        const subida = Math.max(-0.5, Math.min(0.5, tmpFr.y));
        alvo.set(P.x - fx * 14, P.y + 3.4 - subida * 14 * 0.7, P.z - fz * 14);
        olhar.set(P.x + fx * 6, P.y + 1.2 + tmpFr.y * 6, P.z + fz * 6);
      }
    }
    if (!fixa) {
      const chao = mundo.alturaDoChao(alvo.x, alvo.z) + 1.5;
      if (alvo.y < chao) alvo.y = chao;
      if (!cam.iniciada) { cam.pos.copy(alvo); cam.olhar.copy(olhar); cam.up.copy(tmpUp); cam.iniciada = true; }
      const segue = modo === 'cima' || modo === 'livre' ? 6 : 3.2;
      cam.pos.lerp(alvo, 1 - Math.exp(-dt * segue));
      // não deixa a câmera ficar longe demais quando o avião corre
      const dAlvo = cam.pos.distanceTo(alvo);
      if (dAlvo > 8) cam.pos.lerp(alvo, 1 - 8 / dAlvo);
      cam.olhar.lerp(olhar, 1 - Math.exp(-dt * 8));
      cam.up.lerp(tmpUp, 1 - Math.exp(-dt * 6)).normalize();
      camera.position.copy(cam.pos);
      camera.up.copy(cam.up);
      camera.lookAt(cam.olhar);
      alvoQ.copy(camera.quaternion);
    }
    camera.near = near;
    // transição: mistura a pose antiga com a nova
    if (trans.t < 1) {
      trans.t = Math.min(1, trans.t + dt / 0.6);
      const e = trans.t * trans.t * (3 - 2 * trans.t);
      camera.position.lerpVectors(trans.pos, camera.position, e);
      camera.quaternion.slerpQuaternions(trans.q, alvoQ, e);
      camera.fov = trans.fov + (fov - trans.fov) * e;
    } else {
      camera.quaternion.copy(alvoQ);
      camera.fov = fov;
    }
    camera.updateProjectionMatrix();
    if (modo === 'cabine') {
      // o painel cobre a parte de baixo: sobe o centro da imagem para o meio da janela
      camera.projectionMatrix.elements[9] = -(estado.painel ?? 0) * 0.9 * (trans.t < 1 ? trans.t : 1);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    void m4;
  }
  // Para onde a câmera olha (0 = norte, graus): gira a rosa dos ventos.
  function proaDaCamera() {
    camera.getWorldDirection(tmpFr);
    if (Math.hypot(tmpFr.x, tmpFr.z) < 0.05) tmpFr.copy(cam.up); // olhando para baixo: vale o "para cima" da tela
    return ((Math.atan2(tmpFr.x, -tmpFr.z) / RAD) + 360) % 360;
  }

  function redimensionar(w, h, dpr) {
    largura = Math.max(1, w); altura = Math.max(1, h);
    dprMax = Math.min(2, dpr || 1);
    razaoPixel = dprMax;
    renderer.setPixelRatio(razaoPixel);
    renderer.setSize(largura, altura, false);
    camera.aspect = largura / altura;
    camera.updateProjectionMatrix();
    aplicarPixel();
  }

  function destruir() {
    terreno.destruir();
    descartar(cena);
    for (const x of descartaveis) x.dispose?.();
    renderer.dispose();
    renderer.forceContextLoss?.();
  }

  return {
    montar,
    preparar,
    licao: montarLicao,
    aroAtual,
    quadro,
    redimensionar,
    destruir,
    info: () => ({ pixel: renderer.getPixelRatio(), desenhos: renderer.info.render.calls, triangulos: renderer.info.render.triangles, qualidade, arvores: arvores.quantas(), aros: licao.aros.filter((m) => m.visible).length, caminhao: !!licao.caminhao, ...terreno.info() }),
    naTela(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * largura, y: (1 - v.y) / 2 * altura, frente: v.z < 1 }; },
  };
}

// ---------- Nuvens ----------
// Montadas a partir da cobertura do tempo (a mesma função que diz se o avião está dentro da nuvem).
// Só as que estão a uns 14 km da câmera entram no desenho.
function criarNuvens(guardar) {
  const grupo = new THREE.Group();
  const geo = guardar(new THREE.IcosahedronGeometry(1, 1));
  const mat = guardar(toon('#ffffff', { emissive: 0x8899aa, emissiveIntensity: 0.55 }));
  const MAX = 2600;
  const im = new THREE.InstancedMesh(geo, mat, MAX);
  im.count = 0; im.frustumCulled = false;
  grupo.add(im);
  let todas = new Float32Array(0); let n = 0; let ultimo = null;
  const RAIO = 14000;
  function montar(tempoId, s, cinza, noite = false) {
    const T = mundo.tempoDe(tempoId);
    const rnd = mundo.semente(21 + s);
    const lista = [];
    const passo = 900;
    for (let x = mundo.MAPA.x0 - 6000; x < mundo.MAPA.x1 + 6000; x += passo) {
      for (let z = mundo.MAPA.z0 - 6000; z < mundo.MAPA.z1 + 6000; z += passo) {
        const cx = x + (rnd() - 0.5) * passo * 0.6; const cz = z + (rnd() - 0.5) * passo * 0.6;
        const c = mundo.coberturaEm(tempoId, cx, cz, s);
        if (c < 0.15) continue;
        const puffs = 2 + Math.round(c * 2);
        const tam = Math.min(300, T.espessura * 0.75) * (0.55 + 0.45 * c);
        for (let p = 0; p < puffs; p++) {
          const sc = tam * (0.6 + rnd() * 0.6) * (p === 0 ? 1.3 : 1);
          lista.push(cx + (rnd() - 0.5) * passo * 0.9, T.base + T.espessura * (0.35 + rnd() * 0.3), cz + (rnd() - 0.5) * passo * 0.7, sc * 1.4, sc * 0.6, sc, rnd() * 6);
        }
      }
    }
    todas = new Float32Array(lista); n = lista.length / 7; ultimo = null;
    if (cinza) { mat.color.set('#ffffff').lerp(cinza, 0.45); mat.emissive.set(0x8899aa).lerp(cinza, 0.5); } else { mat.color.set('#ffffff'); mat.emissive.set(0x8899aa); }
    if (noite) { mat.color.multiplyScalar(0.35); mat.emissive.set('#141c30'); }
  }
  function atualizar(cam, forcar = false) {
    const chave = `${Math.round(cam.x / 1500)},${Math.round(cam.z / 1500)}`;
    if (!forcar && chave === ultimo) return;
    ultimo = chave;
    let k = 0;
    for (let i = 0; i < n && k < MAX; i++) {
      const o = i * 7;
      if (Math.abs(todas[o] - cam.x) > RAIO || Math.abs(todas[o + 2] - cam.z) > RAIO) continue;
      im.setMatrixAt(k++, tmpM.compose(tmpP.set(todas[o], todas[o + 1], todas[o + 2]), tmpQ.setFromEuler(tmpE.set(0, todas[o + 6], 0)), tmpS.set(todas[o + 3], todas[o + 4], todas[o + 5])));
    }
    im.count = k;
    im.instanceMatrix.needsUpdate = true;
  }
  return { grupo, montar, atualizar };
}

// ---------- Chuva ----------
// Riscos que caem em volta da câmera; voando, eles vêm na direção do vidro.
function criarChuva(guardar) {
  const N = 1400; const L = 60;
  const base = new Float32Array(N * 3);
  const rnd = mundo.semente(5);
  for (let k = 0; k < N; k++) { base[k * 3] = (rnd() - 0.5) * 2 * L; base[k * 3 + 1] = (rnd() - 0.5) * 2 * L; base[k * 3 + 2] = (rnd() - 0.5) * 2 * L; }
  const g = guardar(new THREE.BufferGeometry());
  const pos = new Float32Array(N * 6);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const linhas = new THREE.LineSegments(g, guardar(new THREE.LineBasicMaterial({ color: 0xd6dde8, transparent: true, opacity: 0.55, depthWrite: false })));
  linhas.frustumCulled = false;
  linhas.visible = false;
  let queda = 0;
  return {
    linhas,
    animar(cp, v, dt, reduzir) {
      // as gotas ficam paradas no mundo (só caem); a caixa em volta da câmera dá a volta
      queda += dt * (reduzir ? 4 : 9);
      const rx = -v.x; const ry = -9 - v.y; const rz = -v.z; // velocidade da gota vista do avião
      const k = 0.035;
      const wrap = (a) => ((((a + L) % (2 * L)) + 2 * L) % (2 * L)) - L;
      for (let i = 0; i < N; i++) {
        const x = cp.x + wrap(base[i * 3] - cp.x); const y = cp.y + wrap(base[i * 3 + 1] - queda - cp.y); const z = cp.z + wrap(base[i * 3 + 2] - cp.z);
        pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z;
        pos[i * 6 + 3] = x + rx * k; pos[i * 6 + 4] = y + ry * k; pos[i * 6 + 5] = z + rz * k;
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}
