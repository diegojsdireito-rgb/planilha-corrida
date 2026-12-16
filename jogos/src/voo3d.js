// Céu Aberto em 3D: a Ilha Azul (relevo, mar, praias, aeroporto, vila, árvores e nuvens), o Sabiá
// e as câmeras. A física fica em voo.js; aqui só se desenha o estado que ela calcula.
// Os eixos são os mesmos da física: x leste, y para cima, z sul; o avião aponta o nariz para -z.
import { THREE, textura, toon, toonFixo, texBrilho, descartar } from './3d/base.js';
import * as mundo from './voo-mundo.js';

const HORAS = {
  manha: { ceu: ['#3f8fe0', '#9fd0ff', '#ffe6c8'], nevoa: '#d4e6f5', sol: { az: 75, el: 20 }, luz: 0xfff0dc, luzI: 2.3, hemi: [0xe4f1ff, 0x6d8a55, 1.05], mar: '#2f86d6', fundo: '#1a5c95', halo: '#fff1c9' },
  tarde: { ceu: ['#2f7fe0', '#8cc7ff', '#d8efff'], nevoa: '#cfe4f7', sol: { az: 210, el: 55 }, luz: 0xffffff, luzI: 2.5, hemi: [0xe2f3ff, 0x6f8a55, 1.1], mar: '#2a82d4', fundo: '#185a93', halo: '#ffffff' },
  por: { ceu: ['#3b4f9e', '#ff9a6a', '#ffd6a6'], nevoa: '#f0b996', sol: { az: 272, el: 5 }, luz: 0xffb27a, luzI: 2.0, hemi: [0xffcaa6, 0x5c4a5e, 1.0], mar: '#3d6fb8', fundo: '#22406e', halo: '#ffcf8a' },
};

const tmpM = new THREE.Matrix4(); const tmpQ = new THREE.Quaternion(); const tmpP = new THREE.Vector3(); const tmpS = new THREE.Vector3();
const tmpC = new THREE.Color(); const tmpE = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0);
const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- Juntar peças num desenho só (cores nos vértices) ----------
function juntar(pecas) {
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
    nor.set(g.attributes.normal.array, o * 3);
    for (let k = 0; k < n; k++) { col[(o + k) * 3] = c.r; col[(o + k) * 3 + 1] = c.g; col[(o + k) * 3 + 2] = c.b; }
    o += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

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

// ---------- Texturas ----------
function texPista(ap) {
  const p = ap.pista;
  const W = 128; const H = 4096;
  const pm = W / p.largura; const pl = H / p.comprimento; // pixels por metro (largura, comprimento)
  return textura(W, H, (ctx) => {
    ctx.fillStyle = '#4b4e56'; ctx.fillRect(0, 0, W, H);
    for (let k = 0; k < 9000; k++) { ctx.fillStyle = k % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; ctx.fillRect(Math.random() * W, Math.random() * H, 2, 3); }
    // marcas de pneu perto das cabeceiras
    ctx.fillStyle = 'rgba(20,20,24,.28)';
    for (const y0 of [H - 360 * pl, 140 * pl]) for (let k = 0; k < 50; k++) ctx.fillRect(W / 2 - 18 + Math.random() * 36, y0 + Math.random() * 220 * pl, 3, 20 + Math.random() * 60);
    ctx.fillStyle = '#f4f4f0';
    const larg = (m) => m * pm; const comp = (m) => m * pl;
    // bordas
    ctx.fillRect(larg(0.5), 0, larg(0.9), H); ctx.fillRect(W - larg(1.4), 0, larg(0.9), H);
    // as duas pontas: piano, número, zona de toque e ponto de mira (y = metros a partir da cabeceira)
    const ponta = (deCima) => {
      const Y = (m, h) => (deCima ? comp(m) : H - comp(m) - comp(h));
      for (let k = 0; k < 8; k++) {
        const x = larg(2) + k * larg(2.45) + (k >= 4 ? larg(1.2) : 0);
        ctx.fillRect(x, Y(6, 30), larg(1.7), comp(30));
      }
      // número
      ctx.save();
      const yNum = deCima ? comp(48) : H - comp(48);
      ctx.translate(W / 2, yNum);
      if (deCima) ctx.rotate(Math.PI);
      ctx.scale(1, pl / pm);
      ctx.font = `900 ${Math.round(larg(8.5))}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(deCima ? '27' : '09', 0, 0);
      ctx.restore();
      // zona de toque (barras em pares) e ponto de mira
      for (const [m, n] of [[150, 3], [450, 2], [600, 1]]) {
        if (m > 420) continue;
        for (let k = 0; k < n; k++) for (const s of [-1, 1]) ctx.fillRect(W / 2 + s * larg(3.5) - (s < 0 ? larg(1.2) + k * larg(1.8) : -k * larg(1.8)), Y(m, 22), larg(1.2), comp(22));
      }
      for (const s of [-1, 1]) ctx.fillRect(W / 2 + s * larg(3.2) - (s < 0 ? larg(3.4) : 0), Y(300, 45), larg(3.4), comp(45));
    };
    ponta(false); ponta(true);
    // linha do meio, tracejada
    for (let m = 80; m < p.comprimento - 100; m += 50) ctx.fillRect(W / 2 - larg(0.45), H - comp(m) - comp(30), larg(0.9), comp(30));
  });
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

function texBiruta() {
  return textura(64, 16, (ctx) => {
    for (let k = 0; k < 5; k++) { ctx.fillStyle = k % 2 ? '#ffffff' : '#ff7a1a'; ctx.fillRect(k * 12.8, 0, 12.8, 16); }
  });
}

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
  const camera = new THREE.PerspectiveCamera(55, 1, 1, 32000);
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

  // mar: uma superfície quase transparente sobre um fundo azul, para as praias rasas aparecerem
  const matMar = guardar(new THREE.MeshLambertMaterial({ color: '#2f86d6', transparent: true, opacity: 0.8, depthWrite: true }));
  const mar = new THREE.Mesh(guardar(new THREE.PlaneGeometry(90000, 90000)), matMar);
  mar.rotation.x = -Math.PI / 2;
  cena.add(mar);
  const matFundo = guardar(new THREE.MeshBasicMaterial({ color: '#1a5c95' }));
  const fundoMar = new THREE.Mesh(guardar(new THREE.PlaneGeometry(90000, 90000)), matFundo);
  fundoMar.rotation.x = -Math.PI / 2; fundoMar.position.y = -60;
  cena.add(fundoMar);

  // relevo de todas as ilhas
  const matRelevo = guardar(toon('#ffffff', { vertexColors: true }));
  for (const I of mundo.ILHAS) cena.add(new THREE.Mesh(guardar(malhaDaIlha(I, I.id === 'azul' ? 210 : 56)), matRelevo));

  const ap = mundo.ILHA_AZUL;
  const E = ap.elevacao;
  const aeroporto = montarAeroporto(ap, guardar, renderer);
  cena.add(aeroporto.grupo);
  cena.add(montarEnfeites(guardar));
  const nuvens = montarNuvens(guardar);
  cena.add(nuvens);

  // o avião, a sombra embaixo dele e dois Sabiás estacionados no pátio
  const aviao = criarSabia();
  cena.add(aviao);
  const estacionados = [
    criarSabia({ corpo: '#f6f3ec', faixa: '#2f6fd6', detalhe: '#2f6fd6', vidro: '#2f4f73' }),
    criarSabia({ corpo: '#fff4cf', faixa: '#2a9d5c', detalhe: '#f2b100', vidro: '#2f4f73' }),
  ];
  estacionados.forEach((e, k) => {
    e.position.set(-60 + k * 30, E + 1.2, 200);
    // nariz para o norte, virado para a pista de táxi
    cena.add(e);
  });
  const sombra = new THREE.Mesh(guardar(new THREE.PlaneGeometry(10, 8)), guardar(new THREE.MeshBasicMaterial({ map: guardar(texSombra()), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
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

  let hora = HORAS.manha;
  let largura = 1; let altura = 1; let razaoPixel = 1; let dprMax = 1;
  let somaQuadros = 0; let nQuadros = 0; let ultimoAjuste = 0; let tempo = 0;
  const cam = { pos: new THREE.Vector3(), olhar: new THREE.Vector3(), iniciada: false, modo: 'fora' };

  function montar({ hora: h = 'manha' } = {}) {
    hora = HORAS[h] ?? HORAS.manha;
    // cores do céu: topo, horizonte e um halo em volta do sol
    const dirSol = new THREE.Vector3().setFromSphericalCoords(1, (90 - hora.sol.el) * (Math.PI / 180), Math.PI - hora.sol.az * (Math.PI / 180));
    // azimute: 0 = norte (-z), 90 = leste (+x)
    dirSol.set(Math.sin(hora.sol.az * Math.PI / 180) * Math.cos(hora.sol.el * Math.PI / 180), Math.sin(hora.sol.el * Math.PI / 180), -Math.cos(hora.sol.az * Math.PI / 180) * Math.cos(hora.sol.el * Math.PI / 180));
    const topo = new THREE.Color(hora.ceu[0]); const meio = new THREE.Color(hora.ceu[1]); const hor = new THREE.Color(hora.ceu[2]);
    const nev = new THREE.Color(hora.nevoa); const halo = new THREE.Color(hora.halo);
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
      tmpC.lerp(halo, perto ** 12 * 0.8);
      cor.setXYZ(k, tmpC.r, tmpC.g, tmpC.b);
    }
    cor.needsUpdate = true;
    cena.fog = new THREE.Fog(hora.nevoa, 2500, 19000);
    renderer.setClearColor(hora.nevoa);
    sol.color.set(hora.luz); sol.intensity = hora.luzI;
    sol.position.copy(dirSol).multiplyScalar(1000);
    hemi.color.set(hora.hemi[0]); hemi.groundColor.set(hora.hemi[1]); hemi.intensity = hora.hemi[2];
    dirAstro.copy(dirSol);
    astro.material.color.set(hora.halo);
    matMar.color.set(hora.mar); matFundo.color.set(hora.fundo);
    cam.iniciada = false;
  }

  // ---------- Quadro ----------
  // estado: { av, camera: 'fora' | 'cabine', painel (fração da tela coberta embaixo), trajetoria, controles, vento }
  function quadro(dtReal, estado) {
    const dt = Math.min(0.1, dtReal);
    tempo += dt;
    const av = estado.av;
    aviao.position.set(av.p.x, av.p.y, av.p.z);
    aviao.quaternion.set(av.q.x, av.q.y, av.q.z, av.q.w);
    animarSabia(aviao, { ...estado.controles, flaps: av.flapsGraus, rpm: av.rpm }, dt);
    const cabine = estado.camera === 'cabine';
    aviao.visible = !cabine;

    // sombra no chão (ou na água), mais fraca quanto mais alto
    const hc = mundo.alturaDoChao(av.p.x, av.p.z);
    const alto = av.p.y - hc;
    sombra.visible = alto < 120;
    if (sombra.visible) {
      sombra.position.set(av.p.x, hc + 0.12, av.p.z);
      const fr = new THREE.Vector3(0, 0, -1).applyQuaternion(aviao.quaternion);
      sombra.rotation.z = Math.atan2(fr.x, -fr.z) * -1;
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

    // biruta acompanha o vento; nuvens andam devagar
    aeroporto.biruta(estado.vento, tempo);
    if (!reduzirMovimento && estado.vento) { nuvens.position.x += estado.vento.x * dt * 0.6; nuvens.position.z += estado.vento.z * dt * 0.6; }

    posicionarCamera(av, cabine, estado.painel ?? 0, dt);
    aeroporto.papi(camera.position);
    ceu.position.copy(camera.position);
    astro.position.copy(dirAstro).multiplyScalar(9000).add(camera.position);
    renderer.render(cena, camera);

    // aparelho sofrendo: baixa a resolução aos poucos
    somaQuadros += dtReal; nQuadros++;
    if (tempo - ultimoAjuste > 3 && nQuadros > 45) {
      const media = somaQuadros / nQuadros;
      if (media > 0.036 && razaoPixel > 0.75) { razaoPixel = Math.max(0.75, razaoPixel - 0.25); renderer.setPixelRatio(razaoPixel); }
      else if (media < 0.02 && razaoPixel < dprMax) { razaoPixel = Math.min(dprMax, razaoPixel + 0.25); renderer.setPixelRatio(razaoPixel); }
      somaQuadros = 0; nQuadros = 0; ultimoAjuste = tempo;
    }
  }

  const tmpFr = new THREE.Vector3(); const tmpQ2 = new THREE.Quaternion();
  const olhoCabine = new THREE.Vector3(-0.26, 0.66, -0.3);
  const inclinaOlhar = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -4 * Math.PI / 180);
  function posicionarCamera(av, cabine, painel, dt) {
    if (cabine) {
      camera.position.copy(olhoCabine).applyQuaternion(aviao.quaternion).add(aviao.position);
      camera.quaternion.copy(aviao.quaternion).multiply(inclinaOlhar);
      camera.near = 0.3;
      camera.fov = largura / altura < 1 ? 70 : 58;
      camera.updateProjectionMatrix();
      // o painel cobre a parte de baixo: sobe o centro da imagem para o meio da janela
      camera.projectionMatrix.elements[9] = -painel * 0.9;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      cam.iniciada = false;
      return;
    }
    camera.near = 1.2;
    camera.fov = largura / altura < 1 ? 66 : 55;
    camera.updateProjectionMatrix();
    // atrás e um pouco acima, só girando com a proa (sem rolar junto), com atraso suave
    tmpFr.set(0, 0, -1).applyQuaternion(aviao.quaternion);
    const h = Math.hypot(tmpFr.x, tmpFr.z) || 1;
    const fx = tmpFr.x / h; const fz = tmpFr.z / h;
    const subida = Math.max(-0.5, Math.min(0.5, tmpFr.y));
    const dist = 14; const cima = 3.4;
    const alvo = tmpP.set(av.p.x - fx * dist, av.p.y + cima - subida * dist * 0.7, av.p.z - fz * dist);
    const chao = mundo.alturaDoChao(alvo.x, alvo.z) + 1.5;
    if (alvo.y < chao) alvo.y = chao;
    const olhar = tmpS.set(av.p.x + fx * 6, av.p.y + 1.2 + tmpFr.y * 6, av.p.z + fz * 6);
    if (!cam.iniciada) { cam.pos.copy(alvo); cam.olhar.copy(olhar); cam.iniciada = true; }
    const k = 1 - Math.exp(-dt * 3.2);
    cam.pos.lerp(alvo, k);
    // não deixa a câmera ficar longe demais quando o avião corre
    const longe = cam.pos.distanceTo(aviao.position);
    if (longe > dist * 1.6) cam.pos.lerp(alvo, 1 - (dist * 1.6) / longe);
    cam.olhar.lerp(olhar, 1 - Math.exp(-dt * 8));
    camera.position.copy(cam.pos);
    camera.up.copy(UP);
    camera.lookAt(cam.olhar);
    void tmpQ2;
  }

  function redimensionar(w, h, dpr) {
    largura = Math.max(1, w); altura = Math.max(1, h);
    dprMax = Math.min(2, dpr || 1);
    razaoPixel = dprMax;
    renderer.setPixelRatio(razaoPixel);
    renderer.setSize(largura, altura, false);
    camera.aspect = largura / altura;
    camera.updateProjectionMatrix();
  }

  function destruir() {
    descartar(cena);
    for (const x of descartaveis) x.dispose?.();
    renderer.dispose();
    renderer.forceContextLoss?.();
  }

  return {
    montar,
    quadro,
    redimensionar,
    destruir,
    info: () => ({ pixel: renderer.getPixelRatio(), desenhos: renderer.info.render.calls, triangulos: renderer.info.render.triangles }),
    naTela(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * largura, y: (1 - v.y) / 2 * altura, frente: v.z < 1 }; },
  };
}

// ---------- Relevo ----------
// Grade mais fina no meio (perto do aeroporto) e mais grossa nas bordas.
function malhaDaIlha(I, N) {
  const cx = I.id === 'azul' ? 400 : I.cx; const cz = I.id === 'azul' ? -700 : I.cz;
  const mx = I.rx * 1.35 + 300; const mz = I.rz * 1.35 + 300;
  const pos = new Float32Array(N * N * 3); const cor = new Float32Array(N * N * 3);
  const warp = (u) => 0.5 * u + 0.5 * u * u * u;
  const c = new THREE.Color();
  const areia = new THREE.Color('#ecd9a0'); const raso = new THREE.Color('#62d2c6'); const fundo = new THREE.Color('#1f6aa0');
  const grama = [new THREE.Color('#7cc05a'), new THREE.Color('#5ea847'), new THREE.Color('#94cc66')];
  const mata = new THREE.Color('#3f8a3e'); const rocha = new THREE.Color('#9b9084'); const neve = new THREE.Color('#f4f6fb');
  const campo = new THREE.Color('#a7d46e');
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const u = (i / (N - 1)) * 2 - 1; const v = (j / (N - 1)) * 2 - 1;
      const x = cx + warp(u) * mx; const z = cz + warp(v) * mz;
      const h = mundo.altura(x, z);
      const k = (j * N + i) * 3;
      pos[k] = x; pos[k + 1] = h; pos[k + 2] = z;
      if (h < 0) c.copy(raso).lerp(fundo, Math.min(1, -h / 14));
      else if (h < 2.4) c.copy(areia);
      else {
        const n = 0.5 + 0.5 * Math.sin(x * 0.013 + Math.cos(z * 0.009) * 2) * Math.cos(z * 0.011);
        c.copy(grama[0]).lerp(n > 0.5 ? grama[1] : grama[2], Math.abs(n - 0.5) * 1.6);
        if (h < 4) c.lerp(areia, (4 - h) / 1.6 * 0.6);
        // plantações perto do aeroporto, em faixas
        if (Math.abs(z) < 900 && Math.abs(x) < 2600 && Math.sin(x * 0.02) * Math.sin(z * 0.017) > 0.55) c.lerp(campo, 0.5);
        c.lerp(mata, suave(60, 200, h) * 0.7);
        c.lerp(rocha, suave(260, 380, h));
        c.lerp(neve, suave(430, 480, h));
      }
      cor[k] = c.r; cor[k + 1] = c.g; cor[k + 2] = c.b;
    }
  }
  const idx = new Uint32Array((N - 1) * (N - 1) * 6);
  let o = 0;
  for (let j = 0; j < N - 1; j++) {
    for (let i = 0; i < N - 1; i++) {
      const a = j * N + i; const b = a + 1; const cc = a + N; const d = cc + 1;
      idx[o++] = a; idx[o++] = cc; idx[o++] = b; idx[o++] = b; idx[o++] = cc; idx[o++] = d;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

// ---------- Aeroporto ----------
function montarAeroporto(ap, guardar, renderer) {
  const grupo = new THREE.Group();
  const E = ap.elevacao;
  const p = ap.pista;
  const chao = (cor, extra = {}) => guardar(new THREE.MeshLambertMaterial({ color: cor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...extra }));
  // pista com as marcas pintadas
  const tex = guardar(texPista(ap));
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const geoPista = guardar(new THREE.BufferGeometry());
  const m = p.comprimento / 2; const l = p.largura / 2;
  geoPista.setAttribute('position', new THREE.Float32BufferAttribute([-m, 0, -l, -m, 0, l, m, 0, -l, m, 0, l], 3));
  geoPista.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
  geoPista.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  geoPista.setIndex([0, 1, 2, 2, 1, 3]);
  const pista = new THREE.Mesh(geoPista, chao('#ffffff', { map: tex, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  pista.position.set(p.x, E + 0.05, p.z);
  pista.renderOrder = 1;
  grupo.add(pista);
  // pista de táxi, ligações e pátio (asfalto mais claro) com a linha amarela
  const asfalto = chao('#6b6e76');
  const amarelo = chao('#f2c230', { polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  const plano = guardar(new THREE.PlaneGeometry(1, 1)); plano.rotateX(-Math.PI / 2);
  const ret = (mat, x0, x1, z0, z1, y = 0.03) => { const r = new THREE.Mesh(plano, mat); r.scale.set(x1 - x0, 1, z1 - z0); r.position.set((x0 + x1) / 2, E + y, (z0 + z1) / 2); grupo.add(r); };
  const t = ap.taxi;
  ret(asfalto, -m + 20, m - 20, t.z - t.largura / 2, t.z + t.largura / 2);
  ret(amarelo, -m + 20, m - 20, t.z - 0.2, t.z + 0.2, 0.06);
  for (const x of t.ligacoes) { ret(asfalto, x - t.largura / 2, x + t.largura / 2, l, t.z); ret(amarelo, x - 0.2, x + 0.2, l + 2, t.z, 0.06); }
  const pt = ap.patio;
  ret(asfalto, pt.x0, pt.x1, pt.z0, pt.z1);
  ret(asfalto, -t.largura / 2, t.largura / 2, t.z, pt.z0);
  for (let k = 0; k < 4; k++) ret(amarelo, -80 + k * 30 - 0.2, -80 + k * 30 + 0.2, pt.z0 + 20, pt.z1 - 8, 0.06);

  // luzes de borda da pista (dia: só os postinhos)
  const geoLuz = guardar(new THREE.BoxGeometry(0.35, 0.5, 0.35));
  const luzes = new THREE.InstancedMesh(geoLuz, toonFixo('#ffffff'), 2 * Math.ceil(p.comprimento / 60 + 1) + 16);
  let n = 0;
  for (let x = -m; x <= m + 0.1; x += 60) for (const s of [-1, 1]) luzes.setMatrixAt(n++, tmpM.makeTranslation(x, E + 0.25, s * (l + 1.5)));
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { luzes.setMatrixAt(n, tmpM.makeTranslation(s * (m + 2), E + 0.25, -l + 3 + k * 5.5)); luzes.setColorAt(n++, tmpC.set(s < 0 ? '#3ce07a' : '#ff5a5a')); }
  for (let k = 0; k < n; k++) if (!luzes.instanceColor || k < n - 8) luzes.setColorAt(k, tmpC.set(k >= n - 8 ? '#3ce07a' : '#fffbe6'));
  luzes.count = n;
  grupo.add(luzes);

  // torre de controle
  const torre = new THREE.Group();
  const base = new THREE.Mesh(guardar(new THREE.CylinderGeometry(2.2, 3, 19, 10)), toonFixo('#efe9dc'));
  base.position.y = 9.5;
  const cabine = new THREE.Mesh(guardar(new THREE.CylinderGeometry(4.4, 3.6, 3.6, 8)), toonFixo('#5fb7e8'));
  cabine.position.y = 20.8;
  const teto = new THREE.Mesh(guardar(new THREE.CylinderGeometry(4.9, 4.9, 0.8, 8)), toonFixo('#3d4552'));
  teto.position.y = 23;
  const antena = new THREE.Mesh(guardar(new THREE.CylinderGeometry(0.12, 0.12, 4, 6)), toonFixo('#e8453c'));
  antena.position.y = 25.4;
  const faixa = new THREE.Mesh(guardar(new THREE.CylinderGeometry(3.7, 3.7, 1.2, 10)), toonFixo('#e8453c'));
  faixa.position.y = 18.6;
  torre.add(base, cabine, teto, antena, faixa);
  torre.position.set(ap.torre.x, E, ap.torre.z);
  grupo.add(torre);
  // prédio do terminal ao lado da torre
  const terminal = new THREE.Mesh(guardar(new THREE.BoxGeometry(46, 7, 16)), toonFixo('#f4efe4'));
  terminal.position.set(ap.torre.x - 45, E + 3.5, ap.torre.z + 30);
  const telhado = new THREE.Mesh(guardar(new THREE.BoxGeometry(48, 1, 18)), toonFixo('#4c86c9'));
  telhado.position.set(ap.torre.x - 45, E + 7.4, ap.torre.z + 30);
  const vidros = new THREE.Mesh(guardar(new THREE.BoxGeometry(40, 2.2, 0.3)), toonFixo('#3b6fa0'));
  vidros.position.set(ap.torre.x - 45, E + 4, ap.torre.z + 21.9);
  grupo.add(terminal, telhado, vidros);
  // hangar com teto redondo e porta para a pista de táxi
  const hangar = new THREE.Group();
  const corpoH = new THREE.Mesh(guardar(new THREE.BoxGeometry(44, 7, 30)), toonFixo('#c9cfd8'));
  corpoH.position.y = 3.5;
  const tetoGeo = guardar(new THREE.CylinderGeometry(15, 15, 44, 16, 1, false, -Math.PI / 2, Math.PI));
  tetoGeo.rotateZ(Math.PI / 2);
  const tetoH = new THREE.Mesh(tetoGeo, toonFixo('#9aa5b4'));
  tetoH.scale.set(1, 0.33, 1); tetoH.position.y = 7;
  const porta = new THREE.Mesh(guardar(new THREE.BoxGeometry(30, 6.4, 0.4)), toonFixo('#5b6472'));
  porta.position.set(0, 3.2, -15.1);
  hangar.add(corpoH, tetoH, porta);
  hangar.position.set(ap.hangar.x, E, ap.hangar.z);
  grupo.add(hangar);

  // biruta: mastro e o cone listrado que aponta para onde o vento vai
  const biruta = new THREE.Group();
  const mastro = new THREE.Mesh(guardar(new THREE.CylinderGeometry(0.12, 0.15, 7, 6)), toonFixo('#d8d8d8'));
  mastro.position.y = 3.5;
  const geoSaco = guardar(new THREE.CylinderGeometry(0.7, 0.3, 4, 10, 1, true));
  geoSaco.rotateX(Math.PI / 2); geoSaco.translate(0, 0, 2);
  const saco = new THREE.Mesh(geoSaco, guardar(toon('#ffffff', { map: guardar(texBiruta()), side: THREE.DoubleSide })));
  const pivo = new THREE.Group(); pivo.position.y = 6.8; pivo.add(saco);
  biruta.add(mastro, pivo);
  biruta.position.set(ap.biruta.x, E, ap.biruta.z);
  grupo.add(biruta);

  // PAPI: caixinhas com uma luz que brilha de longe (branca ou vermelha)
  const lista = mundo.papis(ap);
  const spritesPapi = [];
  const matCaixa = toonFixo('#3c4048');
  const geoCaixa = guardar(new THREE.BoxGeometry(1.6, 0.9, 1.0));
  for (const pp of lista) {
    const luzesPapi = [];
    spritesPapi.push(luzesPapi);
    for (const lz of pp.luzes) {
      const caixa = new THREE.Mesh(geoCaixa, matCaixa);
      caixa.position.set(lz.x, E + 0.45, lz.z);
      grupo.add(caixa);
      const brilho = new THREE.Sprite(guardar(new THREE.SpriteMaterial({ map: texBrilho(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
      brilho.position.set(lz.x - (pp.pista === '09' ? 0.9 : -0.9), lz.y + 0.1, lz.z);
      brilho.renderOrder = 6;
      grupo.add(brilho);
      luzesPapi.push(brilho);
    }
  }
  const branco = new THREE.Color('#fffdf2'); const vermelho = new THREE.Color('#ff2a2a');
  return {
    grupo,
    biruta(vento, t) {
      const vx = vento?.x ?? 0; const vz = vento?.z ?? 0;
      const v = Math.hypot(vx, vz);
      if (v > 0.2) pivo.rotation.y = Math.atan2(-vx, -vz) + Math.PI + Math.sin(t * 2.3) * 0.05;
      saco.rotation.x = -(1 - Math.min(1, v / 8)) * 1.1 + Math.sin(t * 5) * 0.03 * Math.min(1, v / 4);
    },
    papi(olho) {
      lista.forEach((pp, i) => {
        const cores = mundo.luzesPapi(pp, olho);
        const d = Math.hypot(olho.x - pp.x, olho.z - pp.z);
        const tam = Math.max(1.6, Math.min(40, d * 0.0055));
        // de trás da pista as luzes não aparecem (elas apontam para quem chega)
        const daFrente = (pp.pista === '09' ? olho.x < pp.x + 50 : olho.x > pp.x - 50);
        spritesPapi[i].forEach((s, k) => {
          s.material.color.copy(cores[k] ? branco : vermelho);
          s.scale.set(tam, tam, 1);
          s.visible = daFrente;
        });
      });
    },
  };
}

// ---------- Árvores, vila, farol ----------
function montarEnfeites(guardar) {
  const grupo = new THREE.Group();
  const mat = toon('#ffffff', { vertexColors: true });
  guardar(mat);
  // árvore de copa redonda e pinheiro, cada uma um desenho só (tronco + copa), repetidas por instâncias
  const tronco = new THREE.CylinderGeometry(0.35, 0.5, 3.2, 6);
  const copa = new THREE.IcosahedronGeometry(3.4, 0);
  const cone = new THREE.ConeGeometry(3, 9, 7);
  const geoCopa = guardar(juntar([{ geo: tronco, matriz: M(0, 1.6, 0), cor: '#8a5a34' }, { geo: copa, matriz: M(0, 5.6, 0, 0, 0, 0, 1, 0.9, 1), cor: '#ffffff' }]));
  const geoPinheiro = guardar(juntar([{ geo: tronco, matriz: M(0, 1.2, 0, 0, 0, 0, 0.8, 0.8, 0.8), cor: '#7a4a2c' }, { geo: cone, matriz: M(0, 7, 0), cor: '#ffffff' }]));
  // coqueiro: tronco fino e folhas em estrela
  const troncoC = new THREE.CylinderGeometry(0.22, 0.32, 8, 6);
  const folha = new THREE.BoxGeometry(0.9, 0.12, 4.2);
  const pecasC = [{ geo: troncoC, matriz: M(0.4, 4, 0, 0, 0, -0.1), cor: '#9a7448' }];
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; pecasC.push({ geo: folha, matriz: M(0.8 + Math.sin(a) * 1.7, 7.6, Math.cos(a) * 1.7, 0.35, a, 0), cor: '#ffffff' }); }
  const geoCoqueiro = guardar(juntar(pecasC));
  tronco.dispose(); copa.dispose(); cone.dispose(); troncoC.dispose(); folha.dispose();
  const lista = mundo.arvores();
  const copas = lista.filter((a) => a.tipo === 'copa'); const pinheiros = lista.filter((a) => a.tipo === 'pinheiro');
  const verdes = ['#4fae4a', '#3f9b45', '#62b84f', '#3b8f3e', '#7cbf4a'];
  const plantar = (geo, itens, cores) => {
    const im = new THREE.InstancedMesh(geo, mat, itens.length);
    itens.forEach((a, k) => {
      im.setMatrixAt(k, tmpM.compose(tmpP.set(a.x, a.y - 0.3, a.z), tmpQ.setFromAxisAngle(UP, a.giro), tmpS.setScalar(a.tam)));
      im.setColorAt(k, tmpC.set(cores[k % cores.length]));
    });
    im.computeBoundingSphere();
    grupo.add(im);
  };
  plantar(geoCopa, copas, verdes);
  plantar(geoPinheiro, pinheiros, ['#2f7d4a', '#3a8c52', '#2a6e44']);
  plantar(geoCoqueiro, mundo.coqueiros(), ['#4fb35a', '#5cc062', '#45a650']);

  // casas: paredes e telhados em duas instâncias
  const casas = mundo.casas();
  const geoParede = guardar(new THREE.BoxGeometry(1, 1, 1)); geoParede.translate(0, 0.5, 0);
  const geoTelhado = guardar(new THREE.CylinderGeometry(0.72, 0.72, 1, 3, 1)); geoTelhado.rotateX(Math.PI / 2); geoTelhado.rotateZ(Math.PI / 2); geoTelhado.rotateY(Math.PI / 2); geoTelhado.translate(0, 0.36, 0);
  const paredes = new THREE.InstancedMesh(geoParede, toonFixo('#ffffff'), casas.length + 2);
  const telhados = new THREE.InstancedMesh(geoTelhado, toonFixo('#ffffff'), casas.length + 2);
  const CORES = ['#fffaf0', '#ffe3c4', '#ffd0d6', '#cfe6ff', '#fff0a8', '#d8f2d0'];
  const TELHAS = ['#d0553c', '#b8452f', '#c96a3a', '#a94a3a'];
  casas.forEach((c, k) => {
    tmpQ.setFromAxisAngle(UP, c.giro);
    paredes.setMatrixAt(k, tmpM.compose(tmpP.set(c.x, c.y - 0.5, c.z), tmpQ, tmpS.set(c.larg, c.alto + 0.5, c.fundo)));
    paredes.setColorAt(k, tmpC.set(CORES[c.cor]));
    telhados.setMatrixAt(k, tmpM.compose(tmpP.set(c.x, c.y + c.alto, c.z), tmpQ, tmpS.set(c.larg * 1.08, c.fundo * 0.75, c.fundo * 1.08)));
    telhados.setColorAt(k, tmpC.set(TELHAS[k % TELHAS.length]));
  });
  // igrejinha no meio da vila
  const V = mundo.VILA; const hv = mundo.altura(V.x, V.z);
  paredes.setMatrixAt(casas.length, tmpM.compose(tmpP.set(V.x, hv - 0.5, V.z), tmpQ.identity(), tmpS.set(10, 11, 18)));
  paredes.setColorAt(casas.length, tmpC.set('#ffffff'));
  paredes.setMatrixAt(casas.length + 1, tmpM.compose(tmpP.set(V.x, hv - 0.5, V.z - 10), tmpQ.identity(), tmpS.set(5, 22, 5)));
  paredes.setColorAt(casas.length + 1, tmpC.set('#ffffff'));
  telhados.setMatrixAt(casas.length, tmpM.compose(tmpP.set(V.x, hv + 10.5, V.z), tmpQ.identity(), tmpS.set(11, 7, 19)));
  telhados.setColorAt(casas.length, tmpC.set('#3d6fb8'));
  telhados.setMatrixAt(casas.length + 1, tmpM.compose(tmpP.set(V.x, hv + 21.5, V.z - 10), tmpQ.identity(), tmpS.set(5.5, 4, 5.5)));
  telhados.setColorAt(casas.length + 1, tmpC.set('#3d6fb8'));
  paredes.computeBoundingSphere(); telhados.computeBoundingSphere();
  grupo.add(paredes, telhados);

  // farol listrado na ponta oeste
  const F = mundo.FAROL; const hf = Math.max(2, mundo.altura(F.x, F.z));
  const pecasF = [];
  const cilF = new THREE.CylinderGeometry(1, 1, 1, 12);
  for (let k = 0; k < 5; k++) pecasF.push({ geo: cilF, matriz: M(0, 2 + k * 4, 0, 0, 0, 0, 2.4 - k * 0.2, 4, 2.4 - k * 0.2), cor: k % 2 ? '#e8453c' : '#ffffff' });
  pecasF.push({ geo: cilF, matriz: M(0, 21.5, 0, 0, 0, 0, 1.7, 3, 1.7), cor: '#ffe27a' });
  pecasF.push({ geo: cilF, matriz: M(0, 23.5, 0, 0, 0, 0, 2.1, 1, 2.1), cor: '#3d4552' });
  const farol = new THREE.Mesh(guardar(juntar(pecasF)), mat);
  farol.position.set(F.x, hf, F.z);
  cilF.dispose();
  grupo.add(farol);
  return grupo;
}

// ---------- Nuvens ----------
function montarNuvens(guardar) {
  const rnd = mundo.semente(21);
  const geo = guardar(new THREE.IcosahedronGeometry(1, 1));
  // nuvens bem brancas: um pouco de luz própria para a sombra embaixo ficar azulada e clarinha
  const mat = guardar(toon('#ffffff', { emissive: 0x8899aa, emissiveIntensity: 0.55 }));
  const N = 46; const PUFFS = 7;
  const im = new THREE.InstancedMesh(geo, mat, N * PUFFS);
  let k = 0;
  for (let c = 0; c < N; c++) {
    const ang = rnd() * Math.PI * 2; const r = 1500 + rnd() * 13000;
    const cx = Math.cos(ang) * r; const cz = -1500 + Math.sin(ang) * r; const cy = 1050 + rnd() * 600;
    const tam = 70 + rnd() * 90;
    for (let p = 0; p < PUFFS; p++) {
      const s = tam * (0.6 + rnd() * 0.6) * (p === 0 ? 1.4 : 1);
      im.setMatrixAt(k++, tmpM.compose(tmpP.set(cx + (rnd() - 0.5) * tam * 3.2, cy + rnd() * tam * 0.5, cz + (rnd() - 0.5) * tam * 2), tmpQ.setFromEuler(tmpE.set(0, rnd() * 6, 0)), tmpS.set(s * 1.2, s * 0.75, s)));
    }
  }
  im.count = k;
  im.computeBoundingSphere();
  const g = new THREE.Group(); g.add(im);
  return g;
}
