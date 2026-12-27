// Antonella em 3D, montada só com código: malha com esqueleto (SkinnedMesh), um atlas de textura
// desenhado num canvas e sete animações. Roda no navegador (usa canvas); scripts/gerar-antonella.mjs
// abre esta montagem no Chromium e exporta o GLB em jogos/modelos/antonella.glb.
//
// Convenções do arquivo final: 1 unidade = 1 m, altura 1,20, Y para cima, frente para -Z, origem
// no chão entre os pés, pose de amarração em A. Aqui dentro tudo é montado olhando para +Z (como a
// menina procedural do jogo) e, no fim, girado meia volta.
import * as THREE from '../../jogos/vendor/three.module.min.js';
import { mergeVertices } from '../../jogos/vendor/BufferGeometryUtils.js';
import { geoCabeca, superficieDe, tuboAfinado, geoCabelo, geoCorpo, vPorTrechos, texIris } from '../../jogos/src/3d/anatomia.js';

const T = THREE;
const V = (x, y, z) => new T.Vector3(x, y, z);
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sino = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));

export const ALTURA = 1.2;
const LADOS = { Left: 1, Right: -1 }; // olhando para +Z, a esquerda dela fica em +X

// ---------- esqueleto (posições no espaço de montagem, em metros) ----------
const A45 = Math.SQRT1_2;
const BRACO = 0.165; const ANTEBRACO = 0.145;
function definirOssos() {
  const d = [
    ['Hips', null, [0, 0.56, 0]],
    ['Spine', 'Hips', [0, 0.63, 0]],
    ['Chest', 'Spine', [0, 0.72, 0]],
    ['Neck', 'Chest', [0, 0.835, 0]],
    ['Head', 'Neck', [0, 0.875, 0]],
    ['HairBack1', 'Head', [0, 0.9, -0.12]],
    ['HairBack2', 'HairBack1', [0, 0.77, -0.16]],
  ];
  for (const [n, l] of Object.entries(LADOS)) {
    const ombro = [l * 0.115, 0.795, 0];
    const cot = [ombro[0] + l * BRACO * A45, ombro[1] - BRACO * A45, 0];
    const pulso = [cot[0] + l * ANTEBRACO * A45, cot[1] - ANTEBRACO * A45, 0];
    d.push([`${n}Shoulder`, 'Chest', [l * 0.035, 0.8, 0]], [`${n}Arm`, `${n}Shoulder`, ombro], [`${n}ForeArm`, `${n}Arm`, cot], [`${n}Hand`, `${n}ForeArm`, pulso]);
    d.push([`${n}UpLeg`, 'Hips', [l * 0.068, 0.53, 0]], [`${n}Leg`, `${n}UpLeg`, [l * 0.068, 0.3, 0.004]], [`${n}Foot`, `${n}Leg`, [l * 0.068, 0.078, -0.004]], [`${n}Toes`, `${n}Foot`, [l * 0.068, 0.02, 0.085]]);
    d.push([`${n}Eyelid`, 'Head', null]); // posição vem do olho
  }
  return d;
}

// ---------- atlas ----------
const ATLAS = 1024;
const REG = {
  camiseta: { x: 0, y: 0, w: 512, h: 512 },
  rosto: { x: 512, y: 0, w: 512, h: 512 },
  manga: { x: 0, y: 512, w: 256, h: 256 },
  calca: { x: 256, y: 512, w: 256, h: 256 },
  cabelo: { x: 512, y: 512, w: 256, h: 512 },
  iris: { x: 768, y: 512, w: 128, h: 128 },
  bone: { x: 896, y: 512, w: 128, h: 128 },
};
const CORES = {
  pele: '#e8b68c', marinho: '#1f2a52', branco: '#f7f7f5', creme: '#f1ece0', vinho: '#7a2338', vinhoEsc: '#5c1828',
  ouro: '#e6b84a', boca: '#d8707a', bocaLinha: '#7a2c30', narina: '#b9785c', preto: '#160d08', sobrancelha: '#2e1b10',
  olho: '#f6f3ee', sola: '#f3f3f3', cinza: '#d3d6de', cabeloEsc: '#1c0f08', dentes: '#fbfaf5', bocaDentro: '#6a2128',
};
Object.entries(CORES).forEach(([nome], k) => { REG[nome] = { x: 0 + (k % 16) * 32, y: 768 + Math.floor(k / 16) * 32, w: 32, h: 32, solido: true }; });

function desenharAtlas() {
  const c = document.createElement('canvas'); c.width = c.height = ATLAS;
  const ctx = c.getContext('2d');
  const em = (r, f) => { ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip(); ctx.translate(r.x, r.y); f(r.w, r.h); ctx.restore(); };
  ctx.fillStyle = CORES.pele; ctx.fillRect(0, 0, ATLAS, ATLAS);
  for (const [nome, cor] of Object.entries(CORES)) { const r = REG[nome]; ctx.fillStyle = cor; ctx.fillRect(r.x, r.y, r.w, r.h); }
  const fios = (w, h, n, escuro, claro, sem = 7) => {
    let s = sem; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let k = 0; k < n; k++) { const x = r() * w; ctx.strokeStyle = r() < 0.5 ? escuro : claro; ctx.lineWidth = 0.6 + r() * 1.4; ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 5, h * 0.3, x - 5, h * 0.7, x + (r() - 0.5) * 8, h); ctx.stroke(); }
  };
  const numero = (txt, x, y, tam, cor) => {
    ctx.font = `bold ${tam}px Georgia, "Times New Roman", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = tam * 0.07; ctx.strokeStyle = cor; ctx.strokeText(txt, x, y); ctx.fillStyle = cor; ctx.fillText(txt, x, y);
  };
  const estrela = (x, y, r, cor) => { ctx.fillStyle = cor; ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5; const rr = k % 2 ? r * 0.42 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.fill(); };
  // moletom: corpo creme, raglan marinho (do pescoço para as axilas), barra canelada, 91 na frente
  // (u = 0 é a frente: o número é desenhado nas duas bordas) e um 91 pequeno nas costas
  em(REG.camiseta, (w, h) => {
    ctx.fillStyle = CORES.creme; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = CORES.marinho;
    for (const u of [0.25, 0.75]) { ctx.beginPath(); ctx.moveTo(w * u - 92, 0); ctx.lineTo(w * u + 92, 0); ctx.lineTo(w * u + 30, h * 0.34); ctx.lineTo(w * u - 30, h * 0.34); ctx.fill(); }
    ctx.fillRect(0, 0, w, h * 0.045); // por dentro da gola
    ctx.fillStyle = '#e4ded0'; ctx.fillRect(0, h - 34, w, 34);
    ctx.fillStyle = 'rgba(0,0,0,.07)'; for (let x = 0; x < w; x += 6) ctx.fillRect(x, h - 34, 2, 34);
    for (const x of [0, w]) numero('91', x, h * 0.52, 172, CORES.marinho);
    numero('91', w * 0.5, h * 0.62, 70, CORES.marinho);
    ctx.strokeStyle = 'rgba(0,0,0,.035)'; for (let y = 0; y < h; y += 3) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  });
  em(REG.manga, (w, h) => {
    ctx.fillStyle = CORES.marinho; ctx.fillRect(0, 0, w, h);
    estrela(w * 0.25, h * 0.22, 15, '#ffffff'); estrela(w * 0.75, h * 0.22, 15, '#ffffff');
    estrela(w * 0.3, h * 0.42, 9, '#ffffff'); estrela(w * 0.8, h * 0.42, 9, '#ffffff');
    ctx.fillStyle = 'rgba(0,0,0,.12)'; for (let x = 0; x < w; x += 5) ctx.fillRect(x, h * 0.88, 2, h * 0.12); // punho canelado
  });
  // calça jogger: listra branca larga + fina na lateral de fora (u = 0,25)
  em(REG.calca, (w, h) => {
    ctx.fillStyle = CORES.marinho; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(w * 0.25 - 9, 0, 12, h * 0.9); ctx.fillRect(w * 0.25 + 7, 0, 4, h * 0.9);
    ctx.fillStyle = 'rgba(0,0,0,.14)'; for (let x = 0; x < w; x += 5) ctx.fillRect(x, h * 0.9, 2, h * 0.1);
    ctx.fillStyle = 'rgba(255,255,255,.04)'; for (let k = 0; k < 400; k++) ctx.fillRect((k * 53) % w, (k * 97) % h, 1, 1);
  });
  // rosto (projeção de frente: u = x, v = y): bochechas rosadas suaves e um leve brilho na testa e no nariz
  em(REG.rosto, (w, h) => {
    ctx.fillStyle = CORES.pele; ctx.fillRect(0, 0, w, h);
    const px = (x) => (0.5 + x / 0.34) * w; const py = (y) => (0.5 - y / 0.34) * h;
    const mancha = (x, y, r, cor, a, sx = 1) => {
      ctx.save(); ctx.translate(px(x), py(y)); ctx.scale(sx, 1);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${cor},${a})`); g.addColorStop(1, `rgba(${cor},0)`);
      ctx.fillStyle = g; ctx.fillRect(-r, -r, 2 * r, 2 * r); ctx.restore();
    };
    for (const l of [-1, 1]) mancha(l * 0.074, -0.056, 46, '246,128,140', 0.38, 1.25);
    mancha(0, 0.045, 90, '255,226,200', 0.35, 1.4); // testa
    mancha(0, -0.04, 22, '255,226,200', 0.3); // ponta do nariz
    mancha(0, -0.118, 40, '255,220,196', 0.22, 1.3); // queixo
  });
  // íris em coordenadas polares (o alto é o centro): a mesma pintura da menina procedural
  em(REG.iris, (w, h) => { const t = texIris('#5a3418'); ctx.drawImage(t.image, 0, 0, w, h); t.dispose(); });
  // cabelo liso e macio: castanho-escuro, poucos fios bem suaves (borrados) e uma faixa de brilho
  em(REG.cabelo, (w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f1c11'); g.addColorStop(0.5, '#3a2315'); g.addColorStop(1, '#4a2d1c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.filter = 'blur(3px)'; fios(w, h, 40, 'rgba(15,6,2,.22)', 'rgba(255,215,180,.10)'); ctx.filter = 'none';
    fios(w, h, 50, 'rgba(15,6,2,.07)', 'rgba(255,215,180,.05)', 13);
    const brilho = ctx.createLinearGradient(0, h * 0.1, 0, h * 0.34); brilho.addColorStop(0, 'rgba(255,214,180,0)'); brilho.addColorStop(0.5, 'rgba(255,214,180,.20)'); brilho.addColorStop(1, 'rgba(255,214,180,0)');
    ctx.fillStyle = brilho; ctx.fillRect(0, 0, w, h);
  });
  em(REG.bone, (w, h) => {
    ctx.fillStyle = '#fbfbfa'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(40,50,80,.25)'; ctx.lineWidth = 2;
    for (let k = 0; k < 6; k++) { const x = (k / 6) * w + 1; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    ctx.fillStyle = 'rgba(40,50,80,.25)'; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(((k + 0.5) / 6) * w, h * 0.2, 2, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,.05)'; ctx.fillRect(0, h * 0.9, w, h * 0.1);
  });
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

// ---------- montagem das peças ----------
// Cada peça: geometria (com uv próprio de 0 a 1), região do atlas, material e regra de pesos.
function criarMontagem() {
  const pecas = [];
  function add(geo, reg, pesos, mat = 'corpo', morfos = null) {
    const g = geo.index ? geo : geo; // mantém o índice
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    pecas.push({ geo: g, reg: REG[reg] ?? reg, pesos, mat, morfos });
  }
  return { pecas, add };
}

// regras de pesos: cada uma devolve [[osso, peso], ...] para um ponto (no espaço de montagem)
const rigido = (osso) => () => [[osso, 1]];
// transição ao longo de um valor (altura, distância no membro...): ossos do começo para o fim
function transicao(valor, ossos, limites) {
  return (p) => {
    const v = valor(p);
    for (let k = 0; k < limites.length; k++) {
      const { v: c, h } = limites[k];
      if (v < c - h) return [[ossos[k], 1]];
      if (v <= c + h) { const w = suave(c - h, c + h, v); return [[ossos[k], 1 - w], [ossos[k + 1], w]]; }
    }
    return [[ossos[ossos.length - 1], 1]];
  };
}

// fita: tubo achatado que segue uma curva, com a face larga virada para fora (cabelo, alças)
function fita(pts, larg, esp, segs, lados, centro) {
  const curva = new T.CatmullRomCurve3(pts);
  const pos = []; const uv = []; const ind = [];
  const p = V(); const tg = V(); const fora = V(); const lado = V(); const c = V();
  for (let j = 0; j <= segs; j++) {
    const t = j / segs;
    curva.getPointAt(t, p); curva.getTangentAt(t, tg);
    fora.copy(p).sub(centro(p, c)); fora.addScaledVector(tg, -fora.dot(tg)).normalize();
    lado.crossVectors(tg, fora).normalize();
    const w = larg(t); const e = esp(t);
    for (let k = 0; k <= lados; k++) {
      const a = (k / lados) * Math.PI * 2;
      pos.push(p.x + lado.x * Math.cos(a) * w + fora.x * Math.sin(a) * e, p.y + lado.y * Math.cos(a) * w + fora.y * Math.sin(a) * e, p.z + lado.z * Math.cos(a) * w + fora.z * Math.sin(a) * e);
      uv.push(k / lados, 1 - t);
    }
  }
  const L = lados + 1;
  for (let j = 0; j < segs; j++) for (let k = 0; k < lados; k++) { const i = j * L + k; ind.push(i, i + L, i + 1, i + 1, i + L, i + L + 1); }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(ind); geo.computeVertexNormals();
  return geo;
}

// membro torneado: perfil [[raio, distância]] girado e deitado na direção do osso
function membro(ini, dir, perfil, lados, giro = 0) {
  const geo = new T.LatheGeometry(perfil.map(([r, d]) => new T.Vector2(r, -d)), lados);
  geo.rotateY(giro);
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, -1, 0), dir.clone().normalize()));
  geo.translate(ini.x, ini.y, ini.z);
  return geo;
}

// assa um grupo de malhas (montado com Object3D) em peças: material → região, e pesos por malha
function assar(add, grupo, regiao, pesosDe) {
  grupo.updateMatrixWorld(true);
  grupo.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const info = o.material.userData;
    let morfos = null;
    if (o.userData.morfo) { // expressões: deslocamentos calculados no espaço da peça e levados para o mundo
      const inv = o.matrixWorld.clone().invert(); const lin = new T.Matrix3().setFromMatrix4(o.matrixWorld); const loc = V();
      morfos = (p) => Object.fromEntries(Object.entries(o.userData.morfo(loc.copy(p).applyMatrix4(inv))).map(([n, d]) => [n, d.applyMatrix3(lin)]));
    }
    add(g, info.reg ?? regiao, pesosDe(o), morfos ? 'boca' : info.mat ?? 'corpo', morfos);
  });
}
const etiqueta = (reg, mat = 'corpo') => { const m = new T.MeshBasicMaterial(); m.userData = { reg, mat }; return m; };

export function montarAntonella() {
  const { pecas, add } = criarMontagem();
  const defs = definirOssos();
  const posOsso = Object.fromEntries(defs.filter((d) => d[2]).map(([n, , p]) => [n, V(...p)]));

  // ---------- cabeça (em unidades de cabeça: raio 0,142; depois vai para o lugar) ----------
  const K = 0.95; const CENTRO = V(0, 1.0, 0.0);
  const mCab = new T.Matrix4().compose(CENTRO, new T.Quaternion(), V(K, K, K));
  const cab = new T.Group(); cab.position.copy(CENTRO); cab.scale.setScalar(K);
  const geoCr = geoCabeca(0.142, 40);
  { // rosto mais largo nas bochechas e queixo mais curto e redondo, como no desenho
    const pos = geoCr.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); const y = pos.getY(i); const z = pos.getZ(i); const f = suave(-0.03, 0.07, z);
      const larga = 1 + f * (0.05 * Math.exp(-(((y + 0.05) / 0.055) ** 2)) + 0.03 * suave(-0.06, -0.12, y));
      pos.setXYZ(i, x * larga, y + f * 0.012 * suave(-0.08, -0.14, y), z);
    }
    geoCr.computeVertexNormals();
  }
  const superficie = superficieDe(geoCr);
  { // projeção de frente para o rosto; atrás da cabeça, só pele
    const g = geoCr.clone(); const pos = g.attributes.position; const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getZ(i) > -0.02) uv.setXY(i, 0.5 + pos.getX(i) / 0.34, 0.5 + pos.getY(i) / 0.34);
      else uv.setXY(i, 0.02, 0.02);
    }
    g.applyMatrix4(mCab);
    add(g, 'rosto', rigido('Head'));
  }
  // pescoço
  add(membro(V(0, 0.93, -0.005), V(0, -1, 0), [[0, -0.001], [0.03, 0], [0.036, 0.03], [0.035, 0.08], [0.038, 0.105], [0.044, 0.125], [0, 0.126]], 14),
    'pele', transicao((p) => p.y, ['Chest', 'Neck', 'Head'], [{ v: 0.812, h: 0.012 }, { v: 0.87, h: 0.02 }]));

  // olhos: globo, íris, brilhos (material que acende) e pálpebras que fecham com o osso
  const X_OLHO = 0.057; const Y_OLHO = -0.014; const R_OLHO = 0.037;
  for (const [n, l] of Object.entries(LADOS)) {
    const x = l * X_OLHO;
    const olho = new T.Group(); olho.position.set(x, Y_OLHO, superficie(x, Y_OLHO) - 0.02); olho.rotation.y = l * 0.1; cab.add(olho);
    const globo = new T.Mesh(new T.SphereGeometry(R_OLHO, 16, 10), etiqueta('olho', 'brilho')); olho.add(globo);
    const iris = new T.Mesh(new T.SphereGeometry(R_OLHO * 1.012, 18, 6, 0, Math.PI * 2, 0, 1.0), etiqueta('iris', 'brilho')); iris.rotation.x = Math.PI / 2; olho.add(iris);
    const b1 = new T.Mesh(new T.SphereGeometry(R_OLHO * 0.24, 8, 6), etiqueta('branco', 'luz')); b1.position.set(R_OLHO * 0.28, R_OLHO * 0.32, R_OLHO * 0.92); olho.add(b1);
    const b2 = new T.Mesh(new T.SphereGeometry(R_OLHO * 0.1, 6, 4), etiqueta('branco', 'luz')); b2.position.set(-R_OLHO * 0.3, -R_OLHO * 0.3, R_OLHO * 0.93); olho.add(b2);
    const RL = R_OLHO * 1.075;
    const sup = new T.Group(); sup.rotation.x = -0.6; olho.add(sup); sup.userData.palpebra = n;
    sup.add(new T.Mesh(new T.SphereGeometry(RL, 14, 5, 0, Math.PI * 2, 0, 1.0), etiqueta('pele')));
    const cilio = new T.Mesh(new T.TorusGeometry(RL * Math.sin(1.0), R_OLHO * 0.12, 4, 16, Math.PI * 0.9), etiqueta('preto'));
    cilio.rotation.set(Math.PI / 2, 0, Math.PI * 0.05); cilio.position.y = RL * Math.cos(1.0); sup.add(cilio);
    for (let k = 0; k < 3; k++) {
      const p = new T.Mesh(new T.ConeGeometry(R_OLHO * 0.06, R_OLHO * 0.36, 4), etiqueta('preto'));
      const a = Math.PI / 2 - l * (0.75 + k * 0.28);
      p.position.set(Math.cos(a) * RL * Math.sin(1.0) * 1.05, RL * Math.cos(1.0) + R_OLHO * 0.04, Math.sin(a) * RL * Math.sin(1.0) * 1.05);
      p.rotation.set(Math.PI / 2 - 0.5, 0, -l * (0.5 + k * 0.25)); sup.add(p);
    }
    olho.add(new T.Mesh(new T.SphereGeometry(RL, 14, 3, 0, Math.PI * 2, Math.PI - 0.78, 0.78), etiqueta('pele')));
    // o osso da pálpebra fica no centro do olho
    cab.updateMatrixWorld(true); posOsso[`${n}Eyelid`] = olho.getWorldPosition(V());
  }
  // sobrancelhas, nariz e boca sorrindo (tubos que acompanham a curva do rosto)
  const noRosto = (yDe, x0, x1, raio, reg, { n = 9, folga = 0.0012, achatar = 1, morfo = null } = {}) => {
    const pts = Array.from({ length: n + 1 }, (_, k) => { const x = x0 + ((x1 - x0) * k) / n; const y = yDe(x); return V(x, y, superficie(x, y) + folga); });
    const m = new T.Mesh(tuboAfinado(new T.CatmullRomCurve3(pts), Math.round(n * 1.6), raio, 5, achatar), etiqueta(reg));
    m.userData.morfo = morfo; cab.add(m);
  };
  for (const l of [-1, 1]) {
    const x = l * X_OLHO;
    noRosto((xx) => 0.046 + 0.013 * (1 - ((xx - x) / 0.036) ** 2) - 0.005 * l * ((xx - x) / 0.034), x - l * 0.034, x + l * 0.04, (t) => 0.0044 * (1 - 0.7 * t * t) * (0.7 + 0.3 * Math.min(1, t * 6)), 'sobrancelha', { achatar: 0.5 });
  }
  const Y_NARIZ = -0.052;
  const nariz = new T.Group(); nariz.position.set(0, Y_NARIZ, superficie(0, Y_NARIZ)); nariz.scale.setScalar(0.62); cab.add(nariz);
  { const m = new T.Mesh(new T.SphereGeometry(0.0118, 12, 8), etiqueta('pele')); m.scale.set(1.1, 0.82, 0.95); m.position.z = -0.0045; nariz.add(m); }
  { const m = new T.Mesh(new T.SphereGeometry(0.012, 10, 6), etiqueta('pele')); m.scale.set(1.45, 0.62, 0.8); m.position.set(0, -0.0015, -0.0095); nariz.add(m); }
  for (const l of [-1, 1]) {
    const a = new T.Mesh(new T.SphereGeometry(0.0066, 8, 6), etiqueta('pele')); a.position.set(l * 0.0108, -0.0022, -0.0118); a.scale.setScalar(0.85); nariz.add(a);
    const nn = new T.Mesh(new T.SphereGeometry(0.003, 6, 4), etiqueta('narina')); nn.scale.set(1.25, 0.5, 0.8); nn.position.set(l * 0.006, -0.0092, -0.0075); nariz.add(nn);
  }
  const Y_BOCA = -0.09; const L_BOCA = 0.036;
  const cima = (x) => Y_BOCA + 0.0025 + 0.0135 * (x / L_BOCA) ** 2 - 0.0015 * Math.exp(-((x / 0.007) ** 2));
  const baixo = (x) => Y_BOCA - 0.0035 + 0.0195 * (x / L_BOCA) ** 2;
  // expressões (morph targets): 'surpresa' faz a boca em O; 'riso' abre um sorriso com dentinhos.
  // Por dentro da boca há uma peça escura e os dentes, escondidos sob a pele até a expressão abrir.
  const O = { yc: Y_BOCA - 0.008, ax: 0.016, ay: 0.017 };
  const cimaR = (x) => Y_BOCA + 0.004 + 0.012 * Math.min(1, (x / L_BOCA) ** 2);
  const baixoR = (x) => cimaR(x) - 0.021 * Math.max(0, 1 - (x / L_BOCA) ** 2) ** 0.85;
  const para = (x, y, X, Y) => V(X - x, Y - y, superficie(X, Y) - superficie(x, y));
  const anel = (s, sinal) => { const a = Math.max(-1, Math.min(1, s)) * Math.PI * 0.45; return [O.ax * Math.sin(a), O.yc + sinal * O.ay * Math.cos(a)]; };
  const morfoLabio = (curva, sinal, curvaR) => (p) => {
    const s = p.x / L_BOCA; const y0 = curva(p.x); const [X, Y] = anel(s, sinal); const Xr = p.x * 1.04;
    return { surpresa: para(p.x, y0, X, Y), riso: para(p.x, y0, Xr, curvaR(Xr)) };
  };
  noRosto(cima, -L_BOCA, L_BOCA, (t) => 0.0022 * Math.sin(t * Math.PI) ** 0.6 + 0.0006, 'boca', { n: 11, folga: 0.0002, morfo: morfoLabio(cima, 1, cimaR) });
  noRosto((x) => (cima(x) + baixo(x)) / 2 + 0.0004, -L_BOCA * 1.04, L_BOCA * 1.04, (t) => 0.0013 * Math.sin(t * Math.PI) ** 0.4 + 0.0007, 'bocaLinha', { n: 11, folga: 0.0026, morfo: morfoLabio((x) => (cima(x) + baixo(x)) / 2 + 0.0004, 1, (x) => cimaR(x) - 0.0005) });
  noRosto(baixo, -L_BOCA, L_BOCA, (t) => 0.0034 * Math.sin(t * Math.PI) ** 0.8 + 0.0006, 'boca', { n: 11, folga: 0, morfo: morfoLabio(baixo, -1, baixoR) });
  { // por dentro da boca: elipse achatada 4 mm abaixo da pele
    const g = new T.RingGeometry(0.02, 1, 20, 5); const pos = g.attributes.position; const RX = L_BOCA * 0.8; const RY = 0.003;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) * RX; const y = Y_BOCA + pos.getY(i) * RY; pos.setXYZ(i, x, y, superficie(x, y) - 0.004); }
    g.computeVertexNormals();
    const m = new T.Mesh(g, etiqueta('bocaDentro')); cab.add(m);
    m.userData.morfo = (p) => {
      const u = p.x / RX; const v = (p.y - Y_BOCA) / RY; const X = u * L_BOCA * 0.95;
      const Xo = u * O.ax * 0.96; const Yo = O.yc + v * O.ay * 0.96;
      const Yr = baixoR(X) + ((v + 1) / 2) * (cimaR(X) - 0.001 - baixoR(X));
      return { surpresa: V(Xo - p.x, Yo - p.y, superficie(Xo, Yo) + 0.0007 - p.z), riso: V(X - p.x, Yr - p.y, superficie(X, Yr) + 0.0007 - p.z) };
    };
  }
  { // dentinhos de cima
    const g = new T.PlaneGeometry(2, 2, 10, 2); const pos = g.attributes.position; const RX = L_BOCA * 0.7; const RY = 0.002;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) * RX; const y = Y_BOCA + pos.getY(i) * RY; pos.setXYZ(i, x, y, superficie(x, y) - 0.0045); }
    g.computeVertexNormals();
    const m = new T.Mesh(g, etiqueta('dentes')); cab.add(m);
    m.userData.morfo = (p) => {
      const u = p.x / RX; const v = (p.y - Y_BOCA) / RY; const X = u * L_BOCA * 0.72; const Y = cimaR(X) - 0.0012 - ((1 - v) / 2) * 0.0055;
      return { surpresa: V(0, 0, 0), riso: V(X - p.x, Y - p.y, superficie(X, Y) + 0.0012 - p.z) };
    };
  }
  // orelhas com brinquinhos dourados
  for (const l of [-1, 1]) {
    const o = new T.Group(); o.position.set(l * 0.136, -0.018, -0.006); o.scale.setScalar(1.15); o.rotation.set(0, l * 0.45, l * 0.08); cab.add(o);
    const pav = new T.Mesh(new T.SphereGeometry(0.03, 12, 8), etiqueta('pele')); pav.scale.set(0.3, 1, 0.66); o.add(pav);
    const lob = new T.Mesh(new T.SphereGeometry(0.01, 8, 6), etiqueta('pele')); lob.scale.set(0.5, 1, 0.85); lob.position.set(l * 0.002, -0.027, 0.003); o.add(lob);
    const arg = new T.Mesh(new T.TorusGeometry(0.011, 0.0035, 5, 12), etiqueta('ouro', 'brilho')); arg.position.set(l * 0.006, -0.04, 0.004); arg.rotation.y = Math.PI / 2; o.add(arg);
  }

  // ---------- cabelo: casca colada na cabeça, massa comprida ondulada e mechas por cima ----------
  const R = 0.142;
  const casca = new T.Mesh(geoCabelo(R, 1.05, 32, 8), etiqueta('cabelo', 'cabelo')); cab.add(casca);
  // raio da massa (az = 0 é o meio da nuca): colada na cabeça em cima; embaixo abre por cima dos
  // ombros e da mochila
  const raioMassa = (az, y) => {
    const topo = Math.sqrt(Math.max(1e-4, R * R - y * y * 0.85)) + 0.004 + 0.02 * suave(0.03, -0.05, y); // em cima, fica por baixo do boné
    const d = Math.max(0, -0.1 - y);
    const baixoR = 0.136 + d * (0.2 + 0.05 * Math.abs(Math.sin(az)));
    return topo + (baixoR - topo) * suave(-0.04, -0.15, y);
  };
  const ABRE = 1.85; const GOMOS = 9;
  const fimDe = (az) => -0.37 + 0.09 * (az / ABRE) ** 2 + 0.01 * Math.sin(az * 5);
  {
    const COL = 34; const LIN = 14; const pos = []; const uv = []; const ind = [];
    for (let c = 0; c <= COL; c++) {
      const az = (c / COL - 0.5) * 2 * ABRE;
      const q = ((az + ABRE) / (2 * ABRE)) * GOMOS; const gomo = Math.sin(Math.PI * (q - Math.floor(q)));
      for (let l = 0; l <= LIN; l++) {
        const t = l / LIN; const y = 0.05 - t * (0.05 - fimDe(az) + 0.03 * gomo);
        const r = raioMassa(az, y) + 0.016 * (gomo ** 0.5 - 0.7) * suave(0.25, 0.6, t) + 0.012 * Math.sin(Math.PI * Math.min(1, t * 1.2)) - 0.025 * suave(0.88, 1, t);
        const a = az + 0.09 * Math.sin(t * 7 + az * 0.8) * suave(0.3, 0.8, t);
        pos.push(Math.sin(a) * r, y, -Math.cos(a) * r); uv.push(c / COL, 1 - t);
      }
    }
    const L = LIN + 1;
    for (let c = 0; c < COL; c++) for (let l = 0; l < LIN; l++) { const i = c * L + l; ind.push(i, i + L, i + 1, i + 1, i + L, i + L + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals();
    cab.add(new T.Mesh(g, etiqueta('cabelo', 'cabelo')));
  }
  // mechas largas e lisas por cima da massa: lâminas curvas que abraçam o volume (não tubos),
  // com onda suave para dentro e para fora, sobrepostas como cabelo de desenho animado
  const lamina = (caminho, raio, larg, esp, S = 14, N = 5) => {
    const P = []; const pos = []; const uv = []; const ind = [];
    const pt = (az, y, t) => { const r = raio(az, y, t); return V(Math.sin(az) * r, y, -Math.cos(az) * r); };
    for (let j = 0; j <= S; j++) { const t = j / S; const c = caminho(t); P.push(pt(c.az, c.y, t)); }
    const tg = V(); const fora = V(); const lado = V(); const q = V(); const M = 2 * N;
    for (let j = 0; j <= S; j++) {
      const t = j / S; const p = P[j];
      tg.copy(P[Math.min(S, j + 1)]).sub(P[Math.max(0, j - 1)]).normalize();
      fora.set(p.x, p.y - Math.min(p.y, 0), p.z).addScaledVector(tg, -fora.dot(tg)).normalize();
      lado.crossVectors(tg, fora).normalize();
      const w = larg(t); const e = esp(t);
      for (let k = 0; k < M; k++) {
        const s = k <= N ? -1 + (2 * k) / N : 1 - (2 * (k - N)) / N; // volta pela face de fora e pela de dentro
        const dentro = k > N || (k === N && false);
        q.copy(p).addScaledVector(lado, s * w);
        const az = Math.atan2(q.x, -q.z); const cheio = Math.sqrt(Math.max(0, 1 - s * s));
        const r = raio(az, q.y, t) + (dentro ? -0.35 : 0.65) * e * cheio;
        pos.push(Math.sin(az) * r, q.y, -Math.cos(az) * r); uv.push(0.5 + 0.5 * s * (dentro ? -1 : 1) * 0.98, 1 - t);
      }
    }
    for (let j = 0; j < S; j++) for (let k = 0; k < M; k++) { const i = j * M + k; const i1 = j * M + ((k + 1) % M); ind.push(i, i + M, i1, i1, i + M, i1 + M); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ind); g.computeVertexNormals(); return g;
  };
  const ponta = (t) => Math.sqrt(1 - 0.6 * suave(0.84, 1, t)); // termina arredondada
  // costas: oito mechas largas lado a lado, alternando a altura para sobrepor
  for (let k = 0; k < 9; k++) {
    const az0 = (k / 8 - 0.5) * 2 * (ABRE - 0.2); const fase = k * 2.3; const fim = fimDe(az0) - 0.012;
    const sobe = k % 2 ? 0.012 : 0.005;
    const m = new T.Mesh(lamina(
      (t) => ({ az: az0 + 0.07 * Math.sin(t * 6 + fase) * suave(0.25, 0.8, t), y: 0.04 - t * (0.04 - fim) }),
      (az, y, t) => raioMassa(az, y) + sobe + 0.012 * suave(0.02, -0.06, y) + 0.012 * Math.sin(t * 7 + fase) * suave(0.25, 0.75, t) + 0.005 * suave(0.85, 1, t),
      (t) => 0.058 * (1 + 0.35 * suave(0.1, 0.5, t)) * ponta(t), (t) => 0.02 * (1 - 0.4 * t), 14, 4), etiqueta('cabelo', 'cabelo'));
    cab.add(m);
  }
  // frente: risca no meio, franja de lado emoldurando o rosto e caindo na frente dos ombros
  const frente = [];
  const raioFrente = (lift) => (az, y, t) => {
    const ab = suave(-0.04, -0.17, y); // depois do queixo, vai para a frente dos ombros
    return (Math.sqrt(Math.max(1e-4, R * R - y * y * 0.8)) + lift + 0.012 * suave(0.03, -0.05, y)) * (1 - ab) + (0.168 + lift + 0.01 * Math.sin(t * 8 + az * 3)) * ab;
  };
  for (const l of [-1, 1]) {
    const mechas = [
      // franja: sai da risca (debaixo do boné), cobre o canto da testa e desce rente à bochecha
      { cam: (t) => { const u = suave(0, 0.3, t); return { az: l * (Math.PI - 0.1 - 1.0 * u - 0.12 * suave(0.3, 0.6, t) + 0.05 * Math.sin(t * 6) * suave(0.5, 0.9, t)), y: 0.085 - 0.06 * u - (t > 0.3 ? 0 : 0) - Math.max(0, t - 0.22) * 0.5 }; }, w: 0.034, lift: 0.009, fim: 1 },
      { cam: (t) => ({ az: l * (2.0 + 0.3 * suave(0.45, 0.7, t) + 0.05 * Math.sin(t * 7 + 1)), y: 0.06 - t * 0.42 }), w: 0.04, lift: 0.006 },
    ];
    for (const { cam, w, lift } of mechas) {
      const m = new T.Mesh(lamina(cam, raioFrente(lift), (t) => w * (1 + 0.2 * suave(0.2, 0.6, t)) * ponta(t), (t) => 0.016 * (1 - 0.4 * t), 15, 4), etiqueta('cabelo', 'cabelo'));
      m.userData.frente = true; cab.add(m); frente.push(m);
    }
  }

  // ---------- boné branco: copa de seis gomos, aba na frente e botão ----------
  const bone = new T.Group(); bone.position.set(0, 0.052, -0.008); bone.rotation.x = -0.26; cab.add(bone);
  { const copa = new T.Mesh(new T.SphereGeometry(0.16, 32, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), etiqueta('bone')); copa.scale.set(1.0, 0.74, 1.05); bone.add(copa); }
    {
    const forma = new T.Shape(); forma.moveTo(-0.13, 0); forma.quadraticCurveTo(-0.125, 0.12, 0, 0.135); forma.quadraticCurveTo(0.125, 0.12, 0.13, 0); forma.lineTo(-0.13, 0);
    const aba = new T.ExtrudeGeometry(forma, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1, curveSegments: 10 });
    aba.rotateX(Math.PI / 2); // deita: a curva vai para +z
    const m = new T.Mesh(aba, etiqueta('branco')); m.position.set(0, 0.008, 0.115); m.rotation.x = 0.26; bone.add(m);
    const baixo2 = new T.Mesh(new T.ShapeGeometry(forma, 10), etiqueta('cinza')); baixo2.rotation.x = Math.PI / 2; baixo2.position.set(0, -0.0035, 0.115); baixo2.rotation.x += 0.26; // por baixo da aba, um cinza claro
    baixo2.position.y += 0.0; bone.add(baixo2);
  }
  { const b = new T.Mesh(new T.SphereGeometry(0.016, 10, 6), etiqueta('branco')); b.scale.y = 0.55; b.position.y = 0.123; bone.add(b); }

  // assa a cabeça: pálpebras no osso delas, mechas da frente passam da cabeça para o peito,
  // cabelo de trás no rabo de ossos, o resto na cabeça
  const daPalpebra = (o) => { let p = o; while (p) { if (p.userData.palpebra) return p.userData.palpebra; p = p.parent; } return null; };
  const pesoCabeloTras = transicao((p) => -p.y, ['Head', 'HairBack1', 'HairBack2'], [{ v: -0.9, h: 0.03 }, { v: -0.78, h: 0.05 }]);
  const pesoCabeloFrente = transicao((p) => -p.y, ['Head', 'Chest'], [{ v: -0.84, h: 0.05 }]);
  assar(add, cab, 'pele', (o) => {
    const p = daPalpebra(o); if (p) return rigido(`${p}Eyelid`);
    if (o.userData.frente) return pesoCabeloFrente;
    if (o.material.userData.reg === 'cabelo' && o !== casca) return pesoCabeloTras;
    return rigido('Head');
  });

  // ---------- moletom ----------
  const FATIAS = [[0.495, 0.124, 0.095, 0.002, 2.3], [0.55, 0.121, 0.092, 0.003, 2.4], [0.62, 0.116, 0.087, 0.004, 2.4], [0.69, 0.126, 0.092, 0.006, 2.5], [0.75, 0.134, 0.093, 0.005, 2.6], [0.795, 0.128, 0.083, 0.0, 2.4], [0.82, 0.095, 0.066, -0.004, 2.2], [0.842, 0.036, 0.033, -0.004, 2.0]];
  const vTronco = vPorTrechos([[0.495, 0], [0.84, 1]]);
  const pesoTronco = transicao((p) => p.y, ['Hips', 'Spine', 'Chest', 'Neck'], [{ v: 0.6, h: 0.03 }, { v: 0.68, h: 0.035 }, { v: 0.832, h: 0.008 }]);
  add(geoCorpo(FATIAS, vTronco, 30), 'camiseta', pesoTronco);
  { const g = new T.TorusGeometry(0.045, 0.009, 6, 24); g.rotateX(Math.PI / 2 + 0.1); g.scale(1, 1, 0.98); g.translate(0, 0.84, -0.004); add(g, 'marinho', transicao((p) => p.y, ['Chest', 'Neck'], [{ v: 0.84, h: 0.01 }])); } // gola marinho
    // calça: bacia e pernas com listra branca do lado de fora e punho
  const BACIA = [[0.455, 0.108, 0.082, -0.004, 2.3], [0.5, 0.119, 0.09, -0.006, 2.4], [0.545, 0.12, 0.09, -0.004, 2.4], [0.57, 0.117, 0.088, 0.0, 2.4]];
  { const g = geoCorpo(BACIA, () => 0.5, 24); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.62, 0.5); add(g, 'calca', rigido('Hips')); }
  for (const [n, l] of Object.entries(LADOS)) {
    const ini = posOsso[`${n}UpLeg`]; const dir = V(0, -1, 0);
    const perfil = [[0.0, -0.045], [0.06, -0.044], [0.075, -0.02], [0.077, 0.03], [0.071, 0.1], [0.063, 0.18], [0.057, 0.23], [0.057, 0.28], [0.053, 0.33], [0.047, 0.357], [0.043, 0.362], [0.046, 0.368], [0.047, 0.392], [0.041, 0.398], [0.0, 0.399]];
    const g = membro(ini, dir, perfil, 14, l > 0 ? 0 : Math.PI);
    const uv = g.attributes.uv; const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) uv.setY(i, 1 - Math.min(1, (ini.y - pos.getY(i)) / 0.4));
    add(g, 'calca', transicao((p) => ini.y - p.y, ['Hips', `${n}UpLeg`, `${n}Leg`], [{ v: 0.0, h: 0.05 }, { v: 0.23, h: 0.045 }]));
    // meia branca aparecendo entre o punho e o tênis
    add(membro(V(l * 0.068, 0.15, -0.004), V(0, -1, 0), [[0.0, 0], [0.035, 0.001], [0.036, 0.03], [0.035, 0.07], [0.0, 0.071]], 12), 'branco', rigido(`${n}Leg`));
  }
  // mangas raglan com estrelas, punho canelado, e as mãos com cinco dedos
  for (const [n, l] of Object.entries(LADOS)) {
    const ini = posOsso[`${n}Arm`]; const dir = V(l * A45, -A45, 0);
    const perfil = [[0.0, -0.05], [0.03, -0.049], [0.047, -0.03], [0.049, 0.0], [0.047, 0.05], [0.043, 0.12], [0.041, 0.165], [0.039, 0.2], [0.036, 0.25], [0.034, 0.268], [0.036, 0.272], [0.037, 0.298], [0.032, 0.303], [0.0, 0.304]];
    const g = membro(ini, dir, perfil, 12, l > 0 ? 0 : Math.PI);
    const uv = g.attributes.uv; const pos = g.attributes.position; const tmp = V();
    for (let i = 0; i < pos.count; i++) { tmp.fromBufferAttribute(pos, i).sub(ini); uv.setY(i, 1 - Math.min(1, Math.max(0, tmp.dot(dir) / 0.305))); }
    add(g, 'manga', transicao((p) => tmp.copy(p).sub(ini).dot(dir), [`${n}Shoulder`, `${n}Arm`, `${n}ForeArm`], [{ v: -0.01, h: 0.03 }, { v: BRACO, h: 0.035 }]));
    // mão: palma, quatro dedos e polegar, pendurada na direção do antebraço, palma para dentro
    const mao = new T.Group(); mao.position.copy(posOsso[`${n}Hand`]).addScaledVector(dir, -0.006); mao.rotation.z = l * Math.PI / 4;
    const palma = new T.Mesh(new T.SphereGeometry(0.03, 10, 8), etiqueta('pele')); palma.scale.set(0.5, 1.05, 0.92); palma.position.y = -0.026; mao.add(palma);
    const pulso = new T.Mesh(new T.CylinderGeometry(0.026, 0.027, 0.03, 10), etiqueta('pele')); pulso.position.y = 0.0; mao.add(pulso);
    // dedos relaxados, levemente dobrados (o mindinho dobra mais que o indicador)
    [[-0.016, 0.03, 1.25], [-0.005, 0.035, 1.1], [0.006, 0.033, 1.0], [0.016, 0.03, 0.85]].forEach(([z, comp, dobra]) => {
      const base = new T.Group(); base.position.set(-l * 0.002, -0.05, z); base.rotation.z = -l * 0.3 * dobra; mao.add(base);
      const c1 = comp * 0.55; const c2 = comp * 0.5;
      const d1 = new T.Mesh(new T.CapsuleGeometry(0.0064, c1, 1, 5), etiqueta('pele')); d1.position.y = -c1 * 0.5; base.add(d1);
      const meio = new T.Group(); meio.position.y = -c1; meio.rotation.z = -l * 0.55 * dobra; base.add(meio);
      const d2 = new T.Mesh(new T.CapsuleGeometry(0.0058, c2, 1, 5), etiqueta('pele')); d2.position.y = -c2 * 0.5; meio.add(d2);
    });
    const pol = new T.Mesh(new T.CapsuleGeometry(0.0075, 0.026, 2, 6), etiqueta('pele'));
    const bp = new T.Group(); bp.position.set(-l * 0.006, -0.018, 0.022); bp.rotation.set(0.7, 0, -l * 0.3); mao.add(bp); pol.position.y = -0.016; bp.add(pol);
    const gm = new T.Group(); gm.add(mao); assar(add, gm, 'pele', () => rigido(`${n}Hand`));
  }

  // ---------- tênis marinho com sola e biqueira brancas e cadarço branco ----------
  for (const [n, l] of Object.entries(LADOS)) {
    const t = new T.Group(); t.position.set(l * 0.068, 0, 0.028); t.scale.setScalar(0.92);
    const pegada = new T.Shape();
    pegada.moveTo(0, -0.108); pegada.bezierCurveTo(0.036, -0.108, 0.036, -0.05, 0.033, -0.02); pegada.bezierCurveTo(0.032, 0.02, 0.048, 0.05, 0.042, 0.085);
    pegada.bezierCurveTo(0.038, 0.112, 0.014, 0.12, 0, 0.12); pegada.bezierCurveTo(-0.014, 0.12, -0.038, 0.112, -0.042, 0.085); pegada.bezierCurveTo(-0.048, 0.05, -0.032, 0.02, -0.033, -0.02); pegada.bezierCurveTo(-0.036, -0.05, -0.036, -0.108, 0, -0.108);
    const sola = new T.ExtrudeGeometry(pegada, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 1, curveSegments: 5 });
    sola.rotateX(Math.PI / 2); sola.translate(0, 0.038, 0); // a curva da forma (y) vira +z
    t.add(new T.Mesh(sola, etiqueta('sola')));
    const geo = new T.SphereGeometry(1, 16, 10); const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const nx = pos.getX(i); const ny = pos.getY(i); const nz = pos.getZ(i);
      const larg = 0.037 + 0.006 * sino(nz, 0.45, 0.4) - 0.004 * suave(-0.2, -1, nz);
      const topo = 0.024 + 0.07 * suave(0.5, -0.3, nz) - 0.012 * suave(-0.55, -1, nz);
      pos.setXYZ(i, nx * larg, (ny > 0 ? ny * topo : ny * 0.01) + 0.04, nz * 0.106 + 0.006);
    }
    geo.computeVertexNormals(); t.add(new T.Mesh(geo, etiqueta('marinho')));
    const bico = new T.Mesh(new T.SphereGeometry(0.037, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), etiqueta('branco')); bico.scale.set(1.14, 0.9, 1.05); bico.position.set(0, 0.034, 0.08); bico.rotation.x = 0.35; t.add(bico);
    const colar = new T.Mesh(new T.TorusGeometry(0.035, 0.011, 6, 14), etiqueta('marinho')); colar.rotation.x = Math.PI / 2 + 0.12; colar.scale.set(1, 1.18, 1); colar.position.set(0, 0.108, -0.04); t.add(colar);
    const lingua = new T.Mesh(new T.SphereGeometry(0.025, 8, 6), etiqueta('marinho')); lingua.scale.set(0.95, 1.25, 0.42); lingua.position.set(0, 0.105, 0.004); lingua.rotation.x = -0.5; t.add(lingua);
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
      const c = new T.Mesh(new T.BoxGeometry(0.044, 0.006, 0.007), etiqueta('branco')); c.position.set(0, 0.074 + k * 0.011, 0.062 - k * 0.019); c.rotation.set(-0.55, 0, s * 0.42); t.add(c);
    }
    const puxa = new T.Mesh(new T.BoxGeometry(0.02, 0.03, 0.006), etiqueta('branco')); puxa.position.set(0, 0.1, -0.1); puxa.rotation.x = 0.12; t.add(puxa);
    for (const s of [-1, 1]) { const f = new T.Mesh(new T.BoxGeometry(0.003, 0.012, 0.07), etiqueta('branco')); f.position.set(s * 0.04, 0.05, 0.01); f.rotation.x = -0.25; t.add(f); }
    const gt = new T.Group(); gt.add(t);
    assar(add, gt, 'marinho', () => transicao((p) => p.z, [`${n}Foot`, `${n}Toes`], [{ v: 0.07, h: 0.025 }]));
  }

  // ---------- mochila vinho nas costas, alças passando pelos ombros até o peito ----------
  {
    const bolsa = new T.CapsuleGeometry(0.075, 0.1, 4, 12); bolsa.scale(1.3, 1, 0.52); bolsa.translate(0, 0.685, -0.128); add(bolsa, 'vinho', rigido('Chest'));
    const bolso = new T.CapsuleGeometry(0.05, 0.03, 3, 10); bolso.scale(1.35, 1, 0.42); bolso.translate(0, 0.645, -0.162); add(bolso, 'vinhoEsc', rigido('Chest'));
    const centro = (p, c) => c.set(0, 0.71, 0);
    for (const l of [-1, 1]) {
      const pts = [[0.06, 0.762, -0.13], [0.078, 0.818, -0.072], [0.088, 0.833, -0.005], [0.095, 0.812, 0.058], [0.1, 0.755, 0.093], [0.106, 0.69, 0.098], [0.115, 0.635, 0.085], [0.128, 0.615, 0.03], [0.124, 0.62, -0.06], [0.085, 0.625, -0.112]].map(([x, y, z]) => V(l * x, y, z));
      add(fita(pts, () => 0.017, () => 0.0055, 26, 4, centro), 'vinho', rigido('Chest'));
    }
  }

  return { pecas, posOsso, defs };
}

// ---------- animações ----------
// Cada clipe é uma função do tempo que devolve a rotação (Euler XYZ, espaço de montagem) de cada
// osso e um deslocamento do quadril; é amostrada a 30 quadros por segundo.
const lerpPose = (a, b, w) => { const r = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k] ?? [0, 0, 0]; const y = b[k] ?? [0, 0, 0]; r[k] = x.map((v, i) => v + (y[i] - v) * w); } return r; };
function chaves(lista) { // [[t, pose], ...] com transição suave entre uma e outra
  return (t) => {
    for (let k = 1; k < lista.length; k++) if (t <= lista[k][0]) { const [t0, a] = lista[k - 1]; const [t1, b] = lista[k]; return lerpPose(a, b, suave(t0, t1, t)); }
    return lista[lista.length - 1][1];
  };
}
// braços abaixados a partir da pose em A
const BAIXO = 0.66;
const bracos = (abre = 0, frente = 0, cot = -0.25) => ({ LeftArm: [frente, 0, -BAIXO + abre], RightArm: [frente, 0, BAIXO - abre], LeftForeArm: [cot, 0, 0], RightForeArm: [cot, 0, 0] });
const piscar = (t, t0) => { const u = (t - t0) / 0.16; const f = u > 0 && u < 1 ? 1.75 * Math.sin(Math.PI * u) : 0; return { LeftEyelid: [f, 0, 0], RightEyelid: [f, 0, 0] }; };
const DE_PE = { ...bracos(), LeftLeg: [0.04, 0, 0], RightLeg: [0.04, 0, 0], LeftUpLeg: [-0.02, 0, 0.015], RightUpLeg: [-0.02, 0, -0.015], Spine: [0.02, 0, 0], HairBack1: [0.04, 0, 0] };

const CLIPES = {
  parada: { dur: 3, ciclo: true, pose: (t) => {
    const w = Math.sin((2 * Math.PI * t) / 3); const b = Math.sin((4 * Math.PI * t) / 3);
    return {
      ...DE_PE, Hips: [0, 0, 0.03 * w], hips: [0.006 * w, -0.003 + 0.002 * b, 0],
      Spine: [0.02 + 0.012 * b, 0, -0.018 * w], Chest: [0.01 * b, 0, -0.012 * w], Head: [-0.03, 0.12 * Math.sin((2 * Math.PI * t) / 3 + 0.8), 0.03 * w],
      LeftUpLeg: [-0.02, 0, 0.015 - 0.03 * w], RightUpLeg: [-0.02, 0, -0.015 - 0.03 * w],
      LeftLeg: [0.04 + 0.07 * Math.max(0, w), 0, 0], RightLeg: [0.04 + 0.07 * Math.max(0, -w), 0, 0],
      // mãos na cintura, como no desenho: cotovelos para fora, antebraços voltando para o quadril
      LeftArm: [0.05 + 0.02 * b, 0.45, -0.1 + 0.02 * w], RightArm: [0.05 + 0.02 * b, -0.45, 0.1 + 0.02 * w],
      LeftForeArm: [-0.3, 0, -1.5], RightForeArm: [-0.3, 0, 1.5], LeftHand: [0, 0.3, -0.35], RightHand: [0, -0.3, 0.35],
      HairBack1: [0.04 + 0.02 * w, 0, 0.03 * w], HairBack2: [0.02 * b, 0, 0.03 * w], ...piscar(t, 1.9),
    };
  } },
  correr: { dur: 0.64, ciclo: true, pose: (t) => {
    const f = (2 * Math.PI * t) / 0.64; const r = {
      hips: [0, 0.02 - 0.035 * Math.cos(2 * f - 0.9), 0], Hips: [0, 0.2 * Math.sin(f), 0.06 * Math.cos(f)],
      Spine: [0.16, -0.14 * Math.sin(f), -0.03 * Math.cos(f)], Chest: [0.06 + 0.02 * Math.cos(2 * f), -0.16 * Math.sin(f), -0.02 * Math.cos(f)],
      Neck: [-0.05, 0.05 * Math.sin(f), 0], Head: [-0.12 + 0.025 * Math.sin(2 * f), 0.08 * Math.sin(f), 0],
      HairBack1: [0.32 + 0.12 * Math.cos(2 * f - 1.6), 0, 0.08 * Math.sin(f - 0.7)], HairBack2: [0.14 + 0.12 * Math.cos(2 * f - 2.4), 0, 0.06 * Math.sin(f - 1.4)],
    };
    for (const [n, ph, l] of [['Left', 0, 1], ['Right', Math.PI, -1]]) {
      const sw = Math.sin(f + ph); const cw = Math.cos(f + ph);
      r[`${n}UpLeg`] = [-0.22 - 0.62 * sw - 0.2 * Math.max(0, sw) ** 2 + 0.12 * Math.max(0, -sw) ** 2, 0, l * 0.02];
      r[`${n}Leg`] = [0.18 + 1.65 * Math.max(0, cw) ** 1.25 + 0.3 * Math.max(0, -sw) * Math.max(0, -cw) + 0.35 * Math.max(0, sw) ** 3, 0, 0];
      r[`${n}Foot`] = [0.5 * Math.max(0, -sw) ** 1.5 - 0.3 * Math.max(0, sw) ** 2 + 0.2 * Math.max(0, cw), 0, 0];
      r[`${n}Toes`] = [-0.3 * Math.max(0, -sw) ** 2, 0, 0];
      const aw = Math.sin(f + ph + Math.PI - 0.15);
      r[`${n}Arm`] = [-0.1 - 0.85 * aw, l * 0.2 * Math.max(0, aw), l * (-BAIXO + 0.14 + 0.08 * Math.max(0, -aw))];
      r[`${n}ForeArm`] = [-1.4 - 0.35 * Math.max(0, aw) + 0.3 * Math.max(0, -aw), 0, 0];
      r[`${n}Hand`] = [0.15, 0, 0];
    }
    return r;
  } },
  pular: { dur: 1.0, ciclo: false, pose: chaves([
    [0, DE_PE],
    [0.14, { ...bracos(0.05, 0.6, -0.3), hips: [0, -0.1, 0], Spine: [0.35, 0, 0], Head: [-0.22, 0, 0], LeftUpLeg: [-0.75, 0, 0.03], RightUpLeg: [-0.75, 0, -0.03], LeftLeg: [1.35, 0, 0], RightLeg: [1.35, 0, 0], LeftFoot: [-0.55, 0, 0], RightFoot: [-0.55, 0, 0], HairBack1: [0.05, 0, 0] }],
    [0.24, { ...bracos(0.15, -2.4, -0.3), hips: [0, 0.07, 0], Spine: [0.05, 0, 0], Head: [-0.2, 0, 0], LeftUpLeg: [0.12, 0, 0.02], RightUpLeg: [0.05, 0, -0.02], LeftLeg: [0.05, 0, 0], RightLeg: [0.1, 0, 0], LeftFoot: [0.65, 0, 0], RightFoot: [0.6, 0, 0], HairBack1: [-0.2, 0, 0], HairBack2: [-0.15, 0, 0] }],
    [0.48, { ...bracos(0.25, -1.5, -0.9), hips: [0, 0.36, 0], Spine: [0.25, 0, 0], Head: [-0.1, 0, 0], LeftUpLeg: [-1.25, 0, 0.06], RightUpLeg: [-0.95, 0, -0.06], LeftLeg: [1.65, 0, 0], RightLeg: [1.45, 0, 0], LeftFoot: [0.25, 0, 0], RightFoot: [0.2, 0, 0], HairBack1: [0.1, 0, 0], HairBack2: [0.1, 0, 0] }],
    [0.68, { ...bracos(0.85, -0.5, -0.4), hips: [0, 0.17, 0], Spine: [0.08, 0, 0], Head: [-0.08, 0, 0], LeftUpLeg: [-0.5, 0, 0.05], RightUpLeg: [-0.45, 0, -0.05], LeftLeg: [0.5, 0, 0], RightLeg: [0.45, 0, 0], LeftFoot: [0.15, 0, 0], RightFoot: [0.15, 0, 0], HairBack1: [0.55, 0, 0], HairBack2: [0.3, 0, 0] }],
    [0.76, { ...bracos(0.6, -0.4, -0.4), hips: [0, 0.0, 0], Spine: [0.15, 0, 0], LeftUpLeg: [-0.35, 0, 0.05], RightUpLeg: [-0.35, 0, -0.05], LeftLeg: [0.35, 0, 0], RightLeg: [0.35, 0, 0], LeftFoot: [-0.05, 0, 0], RightFoot: [-0.05, 0, 0], HairBack1: [0.45, 0, 0], HairBack2: [0.3, 0, 0] }],
    [0.86, { ...bracos(0.4, -0.35, -0.5), hips: [0, -0.12, 0], Spine: [0.45, 0, 0], Head: [-0.28, 0, 0], LeftUpLeg: [-0.85, 0, 0.06], RightUpLeg: [-0.85, 0, -0.06], LeftLeg: [1.4, 0, 0], RightLeg: [1.4, 0, 0], LeftFoot: [-0.5, 0, 0], RightFoot: [-0.5, 0, 0], HairBack1: [-0.1, 0, 0], HairBack2: [-0.1, 0, 0] }],
    [1.0, DE_PE],
  ]) },
  cambalhota: { dur: 0.9, ciclo: false, pose: (t) => {
    const g = suave(0, 0.13, t) * (1 - suave(0.76, 0.9, t)); // quanto ela está encolhida
    const u = Math.min(1, Math.max(0, (t - 0.1) / 0.68)); const ang = Math.PI * 2 * (0.5 - 0.5 * Math.cos(Math.PI * u));
    const bola = { ...bracos(0.1, -1.25, -1.45), Spine: [0.6, 0, 0], Chest: [0.3, 0, 0], Neck: [0.25, 0, 0], Head: [0.2, 0, 0], LeftUpLeg: [-2.05, 0, 0.08], RightUpLeg: [-2.05, 0, -0.08], LeftLeg: [2.45, 0, 0], RightLeg: [2.45, 0, 0], LeftFoot: [0.3, 0, 0], RightFoot: [0.3, 0, 0], LeftEyelid: [1.4, 0, 0], RightEyelid: [1.4, 0, 0], HairBack1: [0.5, 0, 0] };
    const r = lerpPose(DE_PE, bola, g);
    // gira em volta do meio da bolinha, para a frente
    const pivo = V(0, 0.3, 0.05); const q0 = V(0, 0.56 - 0.2 * g, -0.03 * g).sub(pivo).applyAxisAngle(V(1, 0, 0), ang).add(pivo);
    r.Hips = [ang, 0, 0]; r.hips = [q0.x, q0.y - 0.56, q0.z];
    return r;
  } },
  cair: { dur: 1.3, ciclo: false, rosto: (t) => ({ surpresa: suave(0.02, 0.16, t) * (1 - 0.25 * suave(0.9, 1.3, t)) }), pose: chaves([
    [0, DE_PE],
    [0.12, { ...bracos(0.4, -2.5, -0.4), hips: [0, 0.02, 0], Spine: [-0.4, 0, 0], Chest: [-0.1, 0, 0], Head: [-0.3, 0, 0], LeftUpLeg: [-0.45, 0, 0.04], RightUpLeg: [0.05, 0, -0.04], LeftLeg: [0.55, 0, 0], RightLeg: [0.2, 0, 0], HairBack1: [-0.3, 0, 0], HairBack2: [-0.2, 0, 0], LeftEyelid: [-0.15, 0, 0], RightEyelid: [-0.15, 0, 0] }],
    [0.45, { ...bracos(1.2, -1.2, -0.3), hips: [0, -0.24, 0], Hips: [-0.3, 0, 0], Spine: [-0.15, 0, 0], Head: [0.15, 0, 0], LeftUpLeg: [-1.0, 0, 0.08], RightUpLeg: [-0.8, 0, -0.08], LeftLeg: [0.6, 0, 0], RightLeg: [0.5, 0, 0], HairBack1: [0.4, 0, 0], HairBack2: [0.3, 0, 0], LeftEyelid: [-0.15, 0, 0], RightEyelid: [-0.15, 0, 0] }],
    [0.7, { ...bracos(0.45, 0.75, -0.15), hips: [0, -0.44, 0.0], Hips: [-0.12, 0, 0], Spine: [-0.25, 0, 0], Head: [0.12, 0, 0], LeftUpLeg: [-1.5, 0, 0.1], RightUpLeg: [-1.45, 0, -0.12], LeftLeg: [0.2, 0, 0], RightLeg: [0.3, 0, 0], LeftFoot: [-0.15, 0, 0], RightFoot: [-0.1, 0, 0], HairBack1: [-0.1, 0, 0], HairBack2: [-0.1, 0, 0] }],
    [0.84, { ...bracos(0.45, 0.65, -0.2), hips: [0, -0.4, 0.0], Hips: [-0.1, 0, 0], Spine: [-0.1, 0, 0], Head: [0.3, 0, 0], LeftUpLeg: [-1.45, 0, 0.1], RightUpLeg: [-1.4, 0, -0.12], LeftLeg: [0.25, 0, 0], RightLeg: [0.35, 0, 0], HairBack1: [0.2, 0, 0] }],
    [1.3, { ...bracos(0.45, 0.7, -0.15), hips: [0, -0.44, 0.0], Hips: [-0.12, 0, 0], Spine: [-0.2, 0, 0], Head: [0.12, 0.1, 0.18], LeftUpLeg: [-1.5, 0, 0.1], RightUpLeg: [-1.45, 0, -0.12], LeftLeg: [0.2, 0, 0], RightLeg: [0.3, 0, 0], LeftFoot: [-0.15, 0, 0], RightFoot: [-0.1, 0, 0], LeftEyelid: [0.6, 0, 0], RightEyelid: [0.6, 0, 0] }],
  ]) },
  acenar: { dur: 2, ciclo: true, pose: (t) => {
    const w = Math.sin(Math.PI * t); const a = Math.sin(2 * Math.PI * 3 * t);
    return {
      ...DE_PE, Hips: [0, 0.05, 0.03 * w], Spine: [0.02, 0.06, -0.02 * w], Head: [-0.04, -0.12, 0.12 + 0.03 * w],
      RightArm: [-0.25, 0, -1.3], RightForeArm: [0, 0, -1.0 + 0.38 * a], RightHand: [0, 0, 0.25 * Math.sin(2 * Math.PI * 3 * t - 0.6)],
      LeftArm: [0.02, 0, -BAIXO + 0.05], LeftForeArm: [-0.3, 0, 0],
      LeftLeg: [0.04 + 0.05 * Math.max(0, w), 0, 0], RightLeg: [0.04 + 0.05 * Math.max(0, -w), 0, 0],
      HairBack1: [0.05, 0, 0.04 * w], HairBack2: [0.03, 0, 0.04 * Math.sin(Math.PI * t - 0.7)], ...piscar(t, 1.1),
    };
  } },
  dancar: { dur: 2.4, ciclo: true, rosto: (t) => ({ riso: 0.9 + 0.1 * Math.sin((2 * Math.PI * t) / 0.6) }), pose: (t) => {
    const b = (2 * Math.PI * t) / 0.6; const s = Math.sin(b / 2); const s2 = Math.sin(b / 2 + Math.PI);
    return {
      hips: [0, -0.035 * (0.5 + 0.5 * Math.cos(b)), 0], Hips: [0, 0.15 * Math.sin(b / 4), 0.12 * s],
      Spine: [0.04, -0.1 * Math.sin(b / 4), -0.1 * s], Chest: [0, -0.1 * Math.sin(b / 4), -0.04 * s], Head: [-0.04 + 0.06 * Math.cos(b), 0.2 * s, 0.12 * s],
      LeftUpLeg: [-0.12 - 0.22 * Math.max(0, s), 0, 0.04 - 0.12 * s], RightUpLeg: [-0.12 - 0.22 * Math.max(0, s2), 0, -0.04 - 0.12 * s],
      LeftLeg: [0.2 + 0.4 * Math.max(0, s), 0, 0], RightLeg: [0.2 + 0.4 * Math.max(0, s2), 0, 0],
      LeftFoot: [-0.1 - 0.15 * Math.max(0, s), 0, 0], RightFoot: [-0.1 - 0.15 * Math.max(0, s2), 0, 0],
      LeftArm: [-0.25, 0, 1.75 + 0.3 * s], RightArm: [-0.25, 0, -(1.75 + 0.3 * s2)],
      LeftForeArm: [-0.4, 0, 0.5 + 0.35 * Math.sin(b / 2 + 1.2)], RightForeArm: [-0.4, 0, -(0.5 + 0.35 * Math.sin(b / 2 + 1.2 + Math.PI))],
      LeftHand: [0, 0, 0.3 * Math.sin(b)], RightHand: [0, 0, -0.3 * Math.sin(b)],
      HairBack1: [0.12, 0, -0.18 * Math.sin(b / 2 - 0.7)], HairBack2: [0.06, 0, -0.14 * Math.sin(b / 2 - 1.4)], ...piscar(t, 1.3),
    };
  } },
};
export const NOMES_CLIPES = Object.keys(CLIPES);

// ---------- junta tudo: malhas com esqueleto, materiais, clipes ----------
export function construirAntonella() {
  const { pecas, posOsso, defs } = montarAntonella();
  // altura: põe a sola no chão e ajusta para 1,20 m exatos
  const caixa = new T.Box3();
  for (const p of pecas) { p.geo.computeBoundingBox(); caixa.union(p.geo.boundingBox); }
  const k = ALTURA / (caixa.max.y - Math.min(0, caixa.min.y));
  const giro = new T.Matrix4().makeRotationY(Math.PI).premultiply(new T.Matrix4().makeScale(k, k, k));
  // virar para -Z: (x, y, z) -> (-x, y, -z)
  const virar = (v) => v.set(-v.x * k, v.y * k, -v.z * k);

  // ossos
  const ossos = {}; const lista = [];
  for (const [nome, pai] of defs) {
    const b = new T.Bone(); b.name = nome; ossos[nome] = b; lista.push(b);
    const p = virar(posOsso[nome].clone()); const pp = pai ? virar(posOsso[pai].clone()) : V(0, 0, 0);
    b.position.copy(p).sub(pp);
    if (pai) ossos[pai].add(b);
  }
  const idx = Object.fromEntries(lista.map((b, i) => [b.name, i]));

  // geometria por material
  const porMat = {};
  const tmp = V();
  for (const p of pecas) {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo; // sem índice: simples de juntar
    const pos = g.attributes.position; const uv = g.attributes.uv;
    const m = (porMat[p.mat] ??= { pos: [], nor: [], uv: [], si: [], sw: [], mo: {} });
    const r = p.reg;
    const nor = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      tmp.fromBufferAttribute(pos, i);
      const pesos = p.pesos(tmp).filter(([, w]) => w > 1e-4).slice(0, 4);
      const soma = pesos.reduce((a, [, w]) => a + w, 0);
      const si = [0, 0, 0, 0]; const sw = [0, 0, 0, 0];
      pesos.forEach(([o, w], j) => { if (idx[o] === undefined) throw new Error(`osso ${o}?`); si[j] = idx[o]; sw[j] = w / soma; });
      m.si.push(...si); m.sw.push(...sw);
      const u = r.solido ? 0.5 : Math.min(1, Math.max(0, uv.getX(i))); const v = r.solido ? 0.5 : Math.min(1, Math.max(0, uv.getY(i)));
      m.uv.push((r.x + 2 + u * (r.w - 4)) / ATLAS, 1 - (r.y + 2 + (1 - v) * (r.h - 4)) / ATLAS); // 2 px de margem: sem vazar a região vizinha
      if (p.morfos) for (const [nome, d] of Object.entries(p.morfos(tmp))) (m.mo[nome] ??= []).push(-d.x * k, d.y * k, -d.z * k);
      m.pos.push(tmp.x, tmp.y, tmp.z); m.nor.push(nor.getX(i), nor.getY(i), nor.getZ(i));
    }
  }
  const raiz = new T.Group(); raiz.name = 'Antonella';
  const armacao = new T.Group(); armacao.name = 'Armature'; raiz.add(armacao); armacao.add(ossos.Hips);
  raiz.updateMatrixWorld(true);
  const esqueleto = new T.Skeleton(lista);
  const atlas = desenharAtlas();
  const MATS = {
    // um pouco de emissão com a própria textura clareia as sombras (a pele não fica marrom-escura)
    corpo: new T.MeshStandardMaterial({ name: 'Corpo', map: atlas, roughness: 0.6, metalness: 0, emissiveMap: atlas, emissive: 0x3a3a3a }),
    cabelo: new T.MeshStandardMaterial({ name: 'Cabelo', map: atlas, roughness: 0.42, metalness: 0, side: T.DoubleSide, emissiveMap: atlas, emissive: 0x2a2a2a }),
    brilho: new T.MeshStandardMaterial({ name: 'Brilho', map: atlas, roughness: 0.22, metalness: 0.1 }),
    boca: null, // a boca usa o mesmo material do corpo, numa malha à parte que tem as expressões
    luz: new T.MeshStandardMaterial({ name: 'Brilho dos olhos', color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1, roughness: 0.2 }),
  };
  let triangulos = 0;
  for (const [nome, m] of Object.entries(porMat)) {
    const g = new T.BufferGeometry();
    const p = new Float32Array(m.pos); const n = new Float32Array(m.nor);
    for (let i = 0; i < p.length; i += 3) { tmp.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(giro); p[i] = tmp.x; p[i + 1] = tmp.y; p[i + 2] = tmp.z; n[i] = -n[i]; n[i + 2] = -n[i + 2]; }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(m.uv, 2));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(m.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(m.sw, 4));
    const morfos = Object.entries(m.mo);
    if (morfos.length) {
      g.morphTargetsRelative = true;
      g.morphAttributes.position = morfos.map(([nome, d]) => { if (d.length !== p.length) throw new Error(`expressão ${nome} incompleta`); const a = new T.Float32BufferAttribute(d, 3); a.name = nome; return a; });
    }
    const gi = mergeVertices(g, 1e-5); // vértices repetidos viram um só: arquivo bem menor
    gi.boundingBox = null;
    const malha = new T.SkinnedMesh(gi, MATS[nome] ?? MATS.corpo); malha.name = `Antonella_${nome}`;
    if (morfos.length) { gi.morphAttributes.position.forEach((at, i) => { at.name = morfos[i][0]; }); malha.updateMorphTargets(); }
    malha.castShadow = true; malha.frustumCulled = false;
    raiz.add(malha); malha.bind(esqueleto, new T.Matrix4());
    triangulos += p.length / 9;
  }

  // clipes: quaternions no espaço de montagem, virados para -Z (eixo (x, y, z) -> (-x, y, -z))
  const clipes = [];
  const q = new T.Quaternion(); const e = new T.Euler();
  for (const [nome, c] of Object.entries(CLIPES)) {
    const n = Math.round(c.dur * 30); const tempos = []; const rot = Object.fromEntries(lista.map((b) => [b.name, []])); const quadril = [];
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * c.dur; tempos.push(t);
      const pose = c.pose(c.ciclo && i === n ? 0 : t);
      for (const b of lista) {
        const r = pose[b.name] ?? [0, 0, 0];
        q.setFromEuler(e.set(r[0], r[1], r[2], 'XYZ'));
        rot[b.name].push(-q.x, q.y, -q.z, q.w);
      }
      const h = pose.hips ?? [0, 0, 0];
      quadril.push(-h[0] * k + ossos.Hips.position.x, h[1] * k + ossos.Hips.position.y, -h[2] * k + ossos.Hips.position.z);
    }
    const trilhas = [new T.VectorKeyframeTrack('Hips.position', tempos, quadril)];
    if (c.rosto) for (const exp of ['surpresa', 'riso']) {
      const v = tempos.map((t, i) => (c.rosto(c.ciclo && i === n ? 0 : t)[exp] ?? 0));
      if (v.some((x) => x > 0)) trilhas.push(new T.NumberKeyframeTrack(`Antonella_boca.morphTargetInfluences[${exp}]`, tempos, v));
    }
    for (const b of lista) {
      const v = rot[b.name]; // mantém o mesmo hemisfério entre quadros seguidos (sem voltas pelo caminho longo)
      for (let i = 4; i < v.length; i += 4) if (v[i] * v[i - 4] + v[i + 1] * v[i - 3] + v[i + 2] * v[i - 2] + v[i + 3] * v[i - 1] < 0) for (let j = 0; j < 4; j++) v[i + j] = -v[i + j];
      trilhas.push(new T.QuaternionKeyframeTrack(`${b.name}.quaternion`, tempos, v));
    }
    clipes.push(new T.AnimationClip(nome, c.dur, trilhas));
  }
  return { raiz, clipes, triangulos, esqueleto, atlas };
}
