// Guerra dos Castelos em 3D: three.js desenha, cannon-es faz os blocos caírem de verdade.
// As coordenadas são as da lógica (castelos.js): x de um castelo ao outro, y para cima, z para a tela.
import { THREE, textura, texBrilho, descartar } from './3d/base.js';
import { uniformesDoCeu, criarCeu, criarAmbiente, criarSombraDoRelevo, materialDaAgua, naturalizar, aliviar, pbr, criarTufos, texFumaca } from './3d/natureza.js';
import { modelosDeArvore } from './voo3d-arvores.js';
import { cristas } from './voo-mundo.js';
import * as CANNON from '../vendor/cannon-es.js';
import * as cs from './castelos.js';

// ---------- Cores ----------
const CORES = {
  voce: { pedra: '#848b9d', tijolo: '#9da5b7', claro: '#b9c0ce', laje: '#767d90', ponte: '#8d94a6', almofada: '#ef4f5f', telhado: '#25b39e', telhados: ['#25b39e', '#3e7bfa', '#8a5cff', '#ff5c8a'], bandeira: '#ffd84d', guarda: '#3e7bfa', pluma: '#ff5c8a' },
  robo: { pedra: '#b98f5e', tijolo: '#cda673', claro: '#dcbd8c', laje: '#a8804f', ponte: '#b8905c', almofada: '#8a5cff', telhado: '#ec6a3c', telhados: ['#ec6a3c', '#e8455a', '#ffb02a', '#c2453a'], bandeira: '#5ae6ff', guarda: '#f0803c', pluma: '#7cf06a' },
};
const TINTAS = ['#ff4f9a', '#ffd21f', '#35d07f', '#3fa9ff', '#a66bff', '#ff8a2a', '#ff5252', '#00d2c8'];

const CENAS = {
  dia: { ceu: ['#1450b0', '#4f93dc', '#a9cbea'], nevoa: '#b4cde4', halo: '#fff0d0', brilho: 1, veu: 1, amb: 0.62, exp: 0.86, chao: '#6f9a3c', chao2: '#5f8a36', rio: '#124a58', luz: 0xfff1dc, luzI: 4.3, hemi: [0xe2f3ff, 0x6f8a55, 0.2], sol: [-20, 25, 21], arvore: ['#7f9e52', '#6d8f48', '#94a85a'], pinho: ['#5d8060', '#688a63'], fumo: '#f4f1ea', terra: '#8d6a45', margem: '#b7a27a' },
  tarde: { ceu: ['#253c7a', '#a57f8f', '#f2a063'], nevoa: '#d99873', halo: '#ffb070', brilho: 1, veu: 1, amb: 1.9, exp: 1.0, chao: '#76994a', chao2: '#678a42', rio: '#3a5a72', luz: 0xffc79a, luzI: 4.6, hemi: [0xdfe4ff, 0x7a6a5a, 0.7], sol: [26, 13, -20], arvore: ['#8f9e4c', '#7f8f44', '#a8a04e'], pinho: ['#66805a', '#6f8a5c'], fumo: '#f0cdb0', terra: '#8a5f42', margem: '#b8936a' },
  noite: { ceu: ['#0a1433', '#1a2b58', '#3d578a'], nevoa: '#30466f', halo: '#a9c0ff', brilho: 0.25, veu: 0.25, amb: 1.7, exp: 1.05, chao: '#e6edf8', chao2: '#d8e2f2', rio: '#16293c', luz: 0xaecbff, luzI: 2.3, hemi: [0x9ab8ff, 0x34405e, 0.4], sol: [-20, 26, 22], arvore: ['#b9c8dc', '#a5b8cf', '#cdd9e8'], pinho: ['#9fb6c4', '#8ea8ba'], fumo: '#8fa2c8', astro: 'lua', neve: true, terra: '#8b96ad', margem: '#c3d2e8' },
};

// Materiais PBR das peças: cada cor sabe se é metal (ferro, ouro, aço) ou não.
const FERRO = ['#3a3f4c', '#3b4150', '#59627a', '#5a6478', '#4a4f5c', '#3b3f4a']; const ACO = ['#c3cad6', '#aab2c0']; const OURO = ['#ffc83d', '#ffcf3a', '#ffe27a'];
const toon = (cor, extra = {}) => pbr(cor, { roughness: OURO.includes(cor) ? 0.24 : FERRO.includes(cor) ? 0.42 : ACO.includes(cor) ? 0.28 : 0.72, metalness: OURO.includes(cor) || ACO.includes(cor) ? 0.95 : FERRO.includes(cor) ? 0.75 : 0, ...extra });
const FIXOS = new Map();
function toonFixo(cor, extra = {}) {
  const chave = `${cor}|${JSON.stringify(extra)}`; let m = FIXOS.get(chave);
  if (!m) { m = toon(cor, extra); m.userData.compartilhado = true; FIXOS.set(chave, m); }
  return m;
}
// Peças fundidas num desenho só guardam a cor nos vértices: o sombreador reconhece os metais por ela.
function pbrFundido(extra) {
  const m = pbr('#ffffff', { vertexColors: true, roughness: 0.68, ...extra });
  const eh = (l) => `min(1.0, ${l.map((h) => { const c = new THREE.Color(h); return `step(distance(vColor.rgb, vec3(${c.r.toFixed(5)}, ${c.g.toFixed(5)}, ${c.b.toFixed(5)})), 0.004)`; }).join(' + ')})`;
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nfloat eFerro = ${eh(FERRO)}; float eBrilho = ${eh([...ACO, ...OURO])}; roughnessFactor = mix(mix(roughnessFactor, 0.42, eFerro), 0.26, eBrilho);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(eFerro * 0.75, eBrilho * 0.95);');
  };
  m.customProgramCacheKey = () => 'castelo-fundido';
  return m;
}

const tmpM = new THREE.Matrix4(); const tmpQ = new THREE.Quaternion(); const tmpP = new THREE.Vector3(); const tmpS = new THREE.Vector3();
const tmpC = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0); const FRENTE = new THREE.Vector3(0, 0, 1);

// Pedras do castelo: um "azulejo" de 1,2 m × 0,9 m com duas fileiras desencontradas de pedras de
// tamanhos diferentes. O sombreador espalha o azulejo pelo tamanho de verdade de cada bloco (e não esticado).
function texPedras() {
  return textura(512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#6f6c68'; ctx.fillRect(0, 0, w, h); // argamassa funda
    const fileiras = [[0, [0, 0.42, 1]], [0.5, [0.18, 0.66]]];
    fileiras.forEach(([y0, cortes], f) => {
      const ys = y0 * h + 5; const hs = h / 2 - 10;
      const xs = [...cortes]; if (f === 1) { xs.unshift(-0.34); xs.push(1.18); }
      for (let k = 0; k < xs.length - 1; k++) {
        const x = xs[k] * w + 5; const ww = (xs[k + 1] - xs[k]) * w - 10; const tom = 205 + ((k * 53 + f * 31) % 45);
        // contorno talhado à mão: a borda sobe em três degraus até a face da pedra
        for (const [d, t] of [[0, 0.72], [4, 0.88], [9, 1]]) {
          ctx.fillStyle = `rgb(${tom * t},${tom * t},${(tom - 4) * t})`; ctx.beginPath();
          for (let q = 0; q <= 40; q++) { const v = (q / 40) * 4; const l = Math.floor(v) % 4; const a = v - Math.floor(v); const px = l === 0 ? a : l === 1 ? 1 : l === 2 ? 1 - a : 0; const py = l === 0 ? 0 : l === 1 ? a : l === 2 ? 1 : 1 - a; const j = Math.sin(q * 2.7 + k * 3 + f) * 2.5; ctx.lineTo(x + d + px * (ww - 2 * d) + (l % 2 ? j : 0), ys + d + py * (hs - 2 * d) + (l % 2 ? 0 : j)); }
          ctx.closePath(); ctx.fill();
        }
      }
    });
    for (let k = 0; k < 900; k++) { const c = Math.random() < 0.6 ? '40,36,34' : '255,252,240'; ctx.fillStyle = `rgba(${c},${0.05 + Math.random() * 0.13})`; ctx.beginPath(); ctx.ellipse(Math.random() * w, Math.random() * h, 1 + Math.random() * 4, 1 + Math.random() * 2, Math.random() * 3, 0, 7); ctx.fill(); }
    ctx.strokeStyle = 'rgba(30,26,24,.35)'; ctx.lineWidth = 1.5;
    for (let k = 0; k < 14; k++) { let x = Math.random() * w; let y = Math.random() * h; ctx.beginPath(); ctx.moveTo(x, y); for (let q = 0; q < 5; q++) { x += (Math.random() - 0.5) * 26; y += Math.random() * 16; ctx.lineTo(x, y); } ctx.stroke(); }
  }, true);
}

// Telhas em escama para os telhados pontudos (a cor vem de cada telhado).
function texTelhas() {
  const t = textura(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#5a5a5a'; ctx.fillRect(0, 0, w, h);
    for (let f = 3; f >= 0; f--) {
      for (let k = -1; k < 5; k++) {
        const x = k * 32 + (f % 2 ? 16 : 0); const y = f * 32;
        { const g = ctx.createLinearGradient(0, y, 0, y + 34); const v = 178 + ((f * 37 + ((k + 4) % 4) * 23) % 5) * 14; g.addColorStop(0, `rgb(${v * 0.45},${v * 0.45},${v * 0.45})`); g.addColorStop(0.55, `rgb(${v},${v},${v})`); g.addColorStop(1, '#ffffff'); ctx.fillStyle = g; }
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 32, y); ctx.lineTo(x + 32, y + 18); ctx.arc(x + 16, y + 18, 16, 0, Math.PI); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(20,16,20,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 16, y + 18, 16, 0.15, Math.PI - 0.15); ctx.stroke();
      }
    }
  }, true);
  t.repeat.set(5, 2.5);
  return t;
}

// Janela em arco com caixilho (e o mapa do vidro, que acende à noite).
function arcoJanela(ctx, x0, x1, yTopo, yBase) {
  const r = (x1 - x0) / 2;
  ctx.beginPath(); ctx.moveTo(x0, yBase); ctx.lineTo(x0, yTopo + r); ctx.arc(x0 + r, yTopo + r, r, Math.PI, 0); ctx.lineTo(x1, yBase); ctx.closePath();
}
function texJanela(acesa) {
  return textura(64, 96, (ctx) => {
    ctx.clearRect(0, 0, 64, 96);
    if (!acesa) {
      ctx.fillStyle = '#fff1d2'; arcoJanela(ctx, 6, 58, 4, 90); ctx.fill();
      ctx.strokeStyle = 'rgba(120,90,60,.55)'; ctx.lineWidth = 3; ctx.stroke();
      const g = ctx.createLinearGradient(0, 14, 0, 84); g.addColorStop(0, '#4a5f9e'); g.addColorStop(1, '#25305a');
      ctx.fillStyle = g; arcoJanela(ctx, 14, 50, 12, 84); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(18, 60); ctx.lineTo(28, 26); ctx.lineTo(33, 26); ctx.lineTo(23, 60); ctx.fill();
      ctx.fillStyle = '#fff1d2'; ctx.fillRect(30, 14, 4, 70); ctx.fillRect(14, 50, 36, 4);
      ctx.fillRect(2, 84, 60, 9);
    } else {
      ctx.fillStyle = '#000000'; arcoJanela(ctx, 6, 58, 4, 90); ctx.fill(); ctx.fillRect(2, 84, 60, 9);
      ctx.fillStyle = '#ffffff'; arcoJanela(ctx, 14, 50, 12, 84); ctx.fill();
      ctx.fillStyle = '#000000'; ctx.fillRect(30, 14, 4, 70); ctx.fillRect(14, 50, 36, 4);
    }
  });
}

// Portão em arco: pedras em leque, portas de madeira e a grade levadiça na frente.
function texPortao() {
  return textura(128, 176, (ctx) => {
    ctx.clearRect(0, 0, 128, 176);
    ctx.fillStyle = '#e9dcc2'; arcoJanela(ctx, 4, 124, 4, 176); ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,50,.45)'; ctx.lineWidth = 3;
    for (let k = 0; k <= 8; k++) { const a = Math.PI + (k / 8) * Math.PI; ctx.beginPath(); ctx.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44); ctx.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); ctx.stroke(); }
    ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.moveTo(56, 2); ctx.lineTo(72, 2); ctx.lineTo(69, 20); ctx.lineTo(59, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a5a30'; arcoJanela(ctx, 20, 108, 20, 176); ctx.fill();
    ctx.strokeStyle = '#6a4222'; ctx.lineWidth = 3;
    for (let x = 31; x < 108; x += 11) { ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, 176); ctx.stroke(); }
    ctx.fillStyle = '#4a3020'; ctx.fillRect(62, 60, 4, 116);
    ctx.save(); arcoJanela(ctx, 20, 108, 20, 176); ctx.clip();
    ctx.strokeStyle = '#2f333d'; ctx.lineWidth = 5;
    for (let x = 26; x < 108; x += 14) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke(); }
    for (let y = 30; y < 128; y += 16) { ctx.beginPath(); ctx.moveTo(18, y); ctx.lineTo(110, y); ctx.stroke(); }
    ctx.fillStyle = '#2f333d'; for (let x = 26; x < 108; x += 14) { ctx.beginPath(); ctx.moveTo(x - 4, 128); ctx.lineTo(x + 4, 128); ctx.lineTo(x, 138); ctx.fill(); }
    ctx.restore();
  });
}

// Os oito brasões, lado a lado numa textura só (os 4 primeiros são do seu castelo).
const BRASOES = [
  ['estrela', '#25b39e', '#ffe14d'], ['coracao', '#3e7bfa', '#ff7aa8'], ['lua', '#8a5cff', '#fff3b0'], ['trevo', '#1f9a6a', '#b6f58a'],
  ['raio', '#e8455a', '#ffe14d'], ['sol', '#ff7a2a', '#fff3b0'], ['flor', '#c2408a', '#ffd2ea'], ['gota', '#6a3fb0', '#5ae6ff'],
];
function emblema(ctx, tipo, cx, cy, r, cor, fundo) {
  ctx.fillStyle = cor; ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 2;
  ctx.beginPath();
  if (tipo === 'estrela') for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5; const q = k % 2 ? r * 0.42 : r; ctx.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
  else if (tipo === 'coracao') { ctx.moveTo(cx, cy + r * 0.85); ctx.bezierCurveTo(cx - r * 1.3, cy - r * 0.1, cx - r * 0.6, cy - r * 1.1, cx, cy - r * 0.35); ctx.bezierCurveTo(cx + r * 0.6, cy - r * 1.1, cx + r * 1.3, cy - r * 0.1, cx, cy + r * 0.85); }
  else if (tipo === 'lua') { ctx.arc(cx, cy, r * 0.85, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = fundo; ctx.beginPath(); ctx.arc(cx + r * 0.42, cy - r * 0.2, r * 0.72, 0, 7); }
  else if (tipo === 'trevo') { for (const [dx, dy] of [[0, -0.45], [0.45, 0], [0, 0.45], [-0.45, 0]]) { ctx.moveTo(cx + dx * r + r * 0.42, cy + dy * r); ctx.arc(cx + dx * r, cy + dy * r, r * 0.42, 0, 7); } ctx.fill(); ctx.beginPath(); ctx.fillRect(cx - 1.5, cy, 3, r * 1.05); }
  else if (tipo === 'raio') { const s = r / 20; [[4, -22], [-12, 4], [0, 4], [-6, 22], [14, -4], [2, -4], [10, -22]].forEach(([x, y]) => ctx.lineTo(cx + x * s, cy + y * s)); }
  else if (tipo === 'sol') { for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8; const q = k % 2 ? r * 0.62 : r; ctx.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } }
  else if (tipo === 'flor') { for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5; ctx.moveTo(cx + Math.cos(a) * r * 0.55 + r * 0.4, cy + Math.sin(a) * r * 0.55); ctx.arc(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.4, 0, 7); } ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.32, 0, 7); }
  else { ctx.moveTo(cx, cy - r); ctx.bezierCurveTo(cx + r * 0.2, cy - r * 0.4, cx + r * 0.8, cy, cx + r * 0.8, cy + r * 0.35); ctx.arc(cx, cy + r * 0.35, r * 0.8, 0, Math.PI); ctx.bezierCurveTo(cx - r * 0.8, cy, cx - r * 0.2, cy - r * 0.4, cx, cy - r); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
}
function texBrasoes() {
  const t = textura(512, 128, (ctx) => {
    ctx.clearRect(0, 0, 512, 128);
    BRASOES.forEach(([tipo, fundo, cor], k) => {
      const x = k * 64;
      ctx.fillStyle = fundo;
      ctx.beginPath(); ctx.moveTo(x + 4, 6); ctx.lineTo(x + 60, 6); ctx.lineTo(x + 60, 122); ctx.lineTo(x + 32, 102); ctx.lineTo(x + 4, 122); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x + 4, 6, 56, 14);
      ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 9, 16); ctx.lineTo(x + 9, 110); ctx.moveTo(x + 55, 16); ctx.lineTo(x + 55, 110); ctx.stroke();
      ctx.fillStyle = '#7a5030'; ctx.fillRect(x + 1, 0, 62, 7);
      emblema(ctx, tipo, x + 32, 56, 17, cor, fundo);
    });
  });
  t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  return t;
}

// Trepadeira: um galho que sobe com folhas e umas florzinhas.
function texTrepadeira() {
  return textura(64, 128, (ctx) => {
    ctx.clearRect(0, 0, 64, 128);
    const verdes = ['#3f9e4a', '#56b85a', '#2f8a44', '#6cc86a'];
    for (let ramo = 0; ramo < 3; ramo++) {
      let x = 18 + ramo * 14; ctx.strokeStyle = '#3d6a2e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, 128);
      const pts = [];
      for (let y = 128; y > 10 + ramo * 18; y -= 8) { x += Math.sin(y * 0.09 + ramo * 2) * 3; ctx.lineTo(x, y); pts.push([x, y]); }
      ctx.stroke();
      pts.forEach(([px, py], k) => {
        ctx.fillStyle = verdes[(k + ramo) % 4];
        const s = k % 2 ? 1 : -1;
        ctx.beginPath(); ctx.ellipse(px + s * 6, py, 7, 4.5, s * 0.6, 0, 7); ctx.fill();
        if ((k + ramo) % 5 === 2) { ctx.fillStyle = ramo % 2 ? '#ff8ac0' : '#fff0a0'; ctx.beginPath(); ctx.arc(px - s * 5, py - 3, 3.2, 0, 7); ctx.fill(); }
      });
    }
  });
}

// Material das pedras: espalha a textura pelo tamanho do bloco e escurece as quinas (cada pedra fica com contorno).
function materialPedras(tex, u) {
  const m = naturalizar(pbr('#ffffff', { map: tex, bumpMap: tex, bumpScale: 2.2, roughness: 0.9 }), u, 'castelo-pedras', {
    decl: 'varying float vSem; float musgoAqui = 0.0;',
    // desgaste: manchas, escorridos e musgo perto do chão e em cima (com neve, vira gelo)
    cor: `{ vec3 aN = abs(normalize(vNormalLocal)); vec2 q = (aN.x > 0.5 ? vLocalP.zy : aN.y > 0.5 ? vLocalP.xz : vLocalP.xy) + vSem * 7.0;
  vec4 a = texture2D(uRuido, q * 0.11); vec4 b = texture2D(uRuido, q * 0.47);
  diffuseColor.rgb *= 0.72 + 0.5 * a.r + 0.5 * (b.r - 0.5);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.93, 0.98, 1.07), a.a);
  musgoAqui = smoothstep(0.5, 0.8, b.a + 0.22 * smoothstep(0.2, 0.9, vNormalMundo.y)) * smoothstep(0.45, 0.75, a.r) * 0.55;
  diffuseColor.rgb = mix(diffuseColor.rgb, uMusgo * (0.6 + 0.8 * b.r), musgoAqui); }`,
    aspero: 'roughnessFactor = mix(0.94, 0.8, texture2D(uRuido, vLocalP.xy * 0.3 + vSem).r);',
  });
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => {
    base(sh);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocalP;\nvarying vec3 vEscP; varying vec3 vNormalLocal; varying float vSem;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>
        vec3 escP = vec3(1.0);
        #ifdef USE_INSTANCING
        escP = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        #endif
        vec3 plP = position * escP;
        vec3 anP = abs(normal);
        vec2 tP = anP.x > 0.5 ? plP.zy : (anP.y > 0.5 ? plP.xz : plP.xy);
        vMapUv = vec2(tP.x / 1.2 + 0.25, tP.y / 0.9 + 0.5);
        vLocalP = plP; vEscP = escP; vNormalLocal = normal; vSem = 0.0;
        #ifdef USE_INSTANCING
        vSem = fract(float(gl_InstanceID) * 0.618);
        #endif
        #ifdef USE_BUMPMAP
        vBumpMapUv = vMapUv;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocalP;\nvarying vec3 vEscP; varying vec3 vNormalLocal; uniform vec3 uMusgo;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 eP = vEscP * 0.5 - abs(vLocalP);
        float dP = eP.x + eP.y + eP.z - min(eP.x, min(eP.y, eP.z)) - max(eP.x, max(eP.y, eP.z));
        diffuseColor.rgb *= mix(0.55, 1.0, smoothstep(0.008, 0.055, dP));`);
  };
  return m;
}

// Estandartes e flâmulas balançando ao vento (no sombreador: nada de recalcular malha no processador).
function materialOndulante(tex, tipo) {
  const m = toon('#ffffff', { map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  m.userData.tempo = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTempo = m.userData.tempo;
    const onda = tipo === 'estandarte'
      ? 'transformed.z += sin(uTempo * 2.2 + faseO + position.y * 3.0) * 0.09 * (-position.y);'
      : 'transformed.z += sin(uTempo * 5.0 + faseO - position.x * 4.0) * 0.14 * position.x; transformed.y += sin(uTempo * 3.0 + faseO - position.x * 3.0) * 0.05 * position.x;';
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float celula;\nuniform float uTempo;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = vec2((uv.x + celula) / 8.0, uv.y);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float faseO = 0.0;
        #ifdef USE_INSTANCING
        faseO = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3 + instanceMatrix[3].y;
        #endif
        ${onda}`);
  };
  m.customProgramCacheKey = () => `castelo-${tipo}`;
  return m;
}

// Flâmula: um triângulo comprido saindo do mastro (x de 0 a 1), com pedaços para poder ondular.
function geoFlamula() {
  const pos = []; const uv = []; const idx = [];
  const N = 6;
  for (let i = 0; i <= N; i++) {
    const x = i / N; const hh = 0.5 * (1 - x * 0.9);
    pos.push(x, hh, 0, x, -hh, 0);
    uv.push(0.12 + x * 0.76, 0.62 + hh * 0.5, 0.12 + x * 0.76, 0.62 - hh * 0.5);
    if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// Lampião de parede (um desenho só, com as cores nos vértices).
function geoLampiao() {
  const g = new THREE.Group();
  const escuro = toonFixo('#3b3f4a'); const vidro = toonFixo('#ffe08a');
  const braco = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.2), escuro); braco.position.set(0, 0.2, -0.04); g.add(braco);
  const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.22, 0.17), vidro); corpo.position.set(0, 0, 0.06); g.add(corpo);
  const teto = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.14, 4), escuro); teto.position.set(0, 0.18, 0.06); teto.rotation.y = Math.PI / 4; g.add(teto);
  const fundo = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.2), escuro); fundo.position.set(0, -0.12, 0.06); g.add(fundo);
  const m = fundir(g, malhasDe(g));
  const geo = m.geometry; m.material.dispose();
  return geo;
}

const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// A altura do chão em qualquer ponto (x, z). Na faixa da batalha (|z| até 10) é exatamente o perfil
// da lógica, que é o que a física usa; mais para trás o relevo sobe em montanhas e nas bordas desce
// até o chão plano lá de longe.
function relevo(T) {
  const B = cs.BORDA;
  return (x, z) => {
    let y = cs.alturaDoChao(T, x);
    const ax = Math.abs(x);
    const fora = suave(B + 0.5, B + 7, ax);
    const atras = suave(-10, -28, z);
    const ondas = Math.sin(x * 0.23 + 1.3) * 0.5 + Math.sin(x * 0.61 + z * 0.37) * 0.3 + Math.sin(z * 0.19) * 0.2;
    if (T.id === 'montanhas') y += suave(-27.2, -28.8, z) * 6 + atras * fora * (3 + 4.5 * ondas);
    else if (T.id === 'montanha-vale') y += atras * fora * (3 + 2.5 * ondas) + atras * suave(B, B + 6, x * Math.sign(cs.centroDe(T.alto))) * 6;
    else if (T.id === 'colinas') y += atras * fora * (2.2 + 2 * ondas);
    else if (T.id === 'pico') {
      // a montanha é um pico só: na faixa da batalha é o perfil; para a frente e para trás ela desce aos poucos
      const isolado = z > 0 ? suave(11, 4.5, z) : suave(-13, -5.5, z);
      y = y * isolado + atras * fora * (2.5 + 2.5 * ondas);
    } else if (T.id === 'desfiladeiro') { if (y < 0) y *= suave(-42, -36, z) * suave(34, 28, z); y += atras * fora * (2.5 + 2.5 * ondas); }
    else if (T.id === 'planicie') y += suave(-14, -34, z) * suave(5, 14, ax) * (1.2 + 1.3 * ondas);
    return y * suave(70, 58, ax) * suave(-60, -50, z) * suave(45, 36, z);
  };
}

// As montanhas em volta, que começam onde o relevo da batalha acaba.
function serra(x, z) {
  const f = Math.max(suave(-60, -150, z), suave(70, 135, Math.abs(x)) * suave(60, -20, z) * 0.8);
  if (f <= 0) return 0;
  const c = cristas(x * 34 + 900, z * 34 + 300); const larga = 0.5 + 0.5 * Math.sin(x * 0.041 + 0.8) * Math.cos(z * 0.03 + x * 0.013);
  return f * (4 + 9 * larga + 50 * Math.max(0, c - 0.12) * (0.55 + 0.6 * larga));
}

// O chão: grama com falhas, terra na encosta, rocha pintada pelos lados e neve no alto.
function materialDoChao(u, neve) {
  return naturalizar(pbr('#ffffff', { vertexColors: true }), u, `castelo-chao-${neve ? 'neve' : 'verde'}`, {
    decl: 'uniform float uNeve; float pedraAqui = 0.0; float neveAqui = 0.0; float asperoAqui = 0.95; vec3 relevoN = vec3(0.0);',
    cor: `{ vec3 n = normalize(vNormalMundo); float dist = length(vMundo - cameraPosition); float fino = 1.0 - smoothstep(8.0, 42.0, dist); float medio = 1.0 - 0.75 * smoothstep(20.0, 90.0, dist);
  vec4 g1 = texture2D(uRuido, vMundo.xz * 0.021); vec4 g2 = mix(texture2D(uRuido, mat2(0.8, 0.6, -0.6, 0.8) * vMundo.xz * 0.117), texture2D(uRuido, mat2(0.5, -0.866, 0.866, 0.5) * vMundo.xz * 0.043), 0.5); vec4 g3 = texture2D(uRuido, mat2(0.26, 0.966, -0.966, 0.26) * vMundo.zx * 0.53);
  float ladeira = 1.0 - n.y + (g2.r - 0.5) * 0.18 + (g1.r - 0.5) * 0.1;
  pedraAqui = smoothstep(0.24, 0.4, ladeira);
  neveAqui = smoothstep(uNeve, uNeve + 5.0, vMundo.y + (g1.r - 0.5) * 12.0 + (g2.r - 0.5) * 3.0) * (1.0 - smoothstep(0.42, 0.62, ladeira));
  vec3 pedra = vec3(0.0); vec4 pa = vec4(0.5); vec4 pb = vec4(0.5);
  if (pedraAqui > 0.01) { vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z;
    pa = texture2D(uRuido, vMundo.zy * vec2(0.045, 0.1)) * w.x + texture2D(uRuido, vMundo.xz * 0.05) * w.y + texture2D(uRuido, vMundo.xy * vec2(0.045, 0.1)) * w.z;
#ifdef LEVE
    pb = g2;
#else
    pb = texture2D(uRuido, vMundo.zy * vec2(0.37, 0.53)) * w.x + texture2D(uRuido, vMundo.xz * 0.45) * w.y + texture2D(uRuido, vMundo.xy * vec2(0.37, 0.53)) * w.z;
#endif
    float camadas = texture2D(uRuido, vec2(vMundo.y * 0.11 + g1.r * 0.5, 0.31)).r;
    pedra = mix(vec3(0.085, 0.074, 0.064), vec3(0.3, 0.265, 0.225), clamp((pa.r - 0.5) * 0.65 + 0.42 + (camadas - 0.4) * 0.6 + (pb.r - 0.5) * 0.7 * medio, 0.0, 1.0)); }
  vec3 chao = diffuseColor.rgb * ${neve ? '(0.86 + 0.16 * g1.r + 0.14 * (g2.r - 0.5))' : '(0.5 + 0.36 * g1.a + 0.4 * g2.r + 0.9 * (g3.r - 0.5) * fino)'};
  ${neve ? '' : 'chao = mix(chao, chao * vec3(1.3, 1.03, 0.68), smoothstep(0.45, 0.8, g2.a) * 0.55); chao = mix(chao, vec3(0.2, 0.135, 0.08) * (0.7 + 0.6 * g3.r), smoothstep(0.1, 0.2, ladeira) * 0.6 * (1.0 - pedraAqui));'}
  chao = mix(chao, pedra, pedraAqui); diffuseColor.rgb = mix(chao, vec3(0.84, 0.88, 0.95), neveAqui);
  asperoAqui = mix(mix(${neve ? '0.6' : '0.96'}, 0.84, pedraAqui), 0.55, neveAqui);
  relevoN = vec3((g3.g - 0.5) * 0.9 * fino + (g2.g - 0.5) * 0.4, 0.0, (g3.b - 0.5) * 0.9 * fino + (g2.b - 0.5) * 0.4) * (1.0 - pedraAqui) * ${neve ? '0.6' : '1.0'}
    + vec3((pa.g - 0.5) * 2.2 + (pb.g - 0.5) * 1.6 * medio, (pa.r - 0.5) * 0.5, (pa.b - 0.5) * 2.2 + (pb.b - 0.5) * 1.6 * medio) * pedraAqui * (1.0 - 0.7 * neveAqui); }`,
    aspero: 'roughnessFactor = asperoAqui;',
    normal: 'normal = normalize((viewMatrix * vec4(normalize(normalize(vNormalMundo) + relevoN), 0.0)).xyz);',
  });
}

// Touceiras de capim em cartões cruzados.
function texCapim() {
  const t = textura(128, 64, (ctx) => {
    ctx.fillStyle = 'rgba(110,130,70,.01)'; ctx.fillRect(0, 0, 128, 64);
    for (let k = 0; k < 90; k++) { const x = 8 + Math.random() * 112; const alt = 22 + Math.random() * 38; const v = 110 + Math.random() * 145; ctx.fillStyle = `rgb(${v},${v},${v * 0.75})`; const d = (Math.random() - 0.5) * 26; ctx.beginPath(); ctx.moveTo(x - 2.2, 64); ctx.quadraticCurveTo(x, 64 - alt * 0.6, x + d, 64 - alt); ctx.quadraticCurveTo(x + 2, 64 - alt * 0.5, x + 2.2, 64); ctx.fill(); }
  });
  return t;
}

function texExclamacao() {
  return textura(64, 64, (ctx) => {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2b2230'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(32, 30, 24, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, 50); ctx.lineTo(22, 62); ctx.lineTo(36, 52); ctx.fill();
    ctx.fillStyle = '#ff4f5f'; ctx.font = 'bold 36px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', 32, 43);
  });
}

// Junta várias peças paradas umas em relação às outras num desenho só, com a cor de cada uma
// guardada nos vértices: os guardinhas, as coroas e os canhões passam de dezenas para poucos desenhos.
function fundir(raiz, meshes, extra = {}) {
  raiz.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(raiz.matrixWorld).invert();
  const partes = [];
  let total = 0;
  for (const m of meshes) {
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    partes.push({ g, cor: m.material.color });
    total += g.attributes.position.count;
    m.parent.remove(m);
  }
  const pos = new Float32Array(total * 3); const nor = new Float32Array(total * 3); const cor = new Float32Array(total * 3);
  let o = 0;
  for (const { g, cor: c } of partes) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    for (let k = 0; k < n; k++) { cor[(o + k) * 3] = c.r; cor[(o + k) * 3 + 1] = c.g; cor[(o + k) * 3 + 2] = c.b; }
    o += n;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  const malha = new THREE.Mesh(geo, pbrFundido(extra));
  malha.castShadow = true;
  raiz.add(malha);
  return malha;
}
const malhasDe = (g) => g.children.filter((x) => x.isMesh);

// ---------- Peças ----------
function criarCanhao(lado) {
  const c = CORES[lado];
  const g = new THREE.Group();
  const madeira = toonFixo('#9a6236'); const ferro = toonFixo('#3b4150'); const ferroClaro = toonFixo('#59627a');
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 0.9), madeira); base.position.y = 0.55; base.castShadow = true; g.add(base);
  const lateral = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.12), madeira);
  for (const z of [-0.38, 0.38]) { const l = lateral.clone(); l.position.set(0.1, 0.95, z); g.add(l); }
  const rodaG = new THREE.CylinderGeometry(0.42, 0.42, 0.16, 14); rodaG.rotateX(Math.PI / 2);
  const raioG = new THREE.BoxGeometry(0.72, 0.08, 0.17);
  for (const x of [-0.45, 0.5]) {
    for (const z of [-0.56, 0.56]) {
      const r = new THREE.Mesh(rodaG, toonFixo('#7a4a28')); r.position.set(x, 0.42, z); r.castShadow = true; g.add(r);
      const cubo = new THREE.Mesh(raioG, toonFixo('#5a3418')); cubo.position.copy(r.position); g.add(cubo);
      const cubo2 = cubo.clone(); cubo2.rotation.z = Math.PI / 2; g.add(cubo2);
    }
  }
  // o cano gira em torno do eixo (altura CANHAO_ALTURA)
  const pivo = new THREE.Group(); pivo.position.set(0, cs.CANHAO_ALTURA, 0); g.add(pivo);
  const recuo = new THREE.Group(); pivo.add(recuo);
  const canoG = new THREE.CylinderGeometry(0.25, 0.33, 1.5, 16); canoG.rotateZ(-Math.PI / 2); canoG.translate(0.4, 0, 0);
  const cano = new THREE.Mesh(canoG, ferro); cano.castShadow = true; recuo.add(cano);
  const anelG = new THREE.TorusGeometry(0.28, 0.06, 8, 18); anelG.rotateY(Math.PI / 2);
  const boca = new THREE.Mesh(anelG, ferroClaro); boca.position.x = cs.CANO; recuo.add(boca);
  const faixa = new THREE.Mesh(anelG, toonFixo(c.telhado)); faixa.position.x = 0.1; faixa.scale.setScalar(1.12); recuo.add(faixa);
  const traseira = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), ferro); traseira.position.x = -0.35; recuo.add(traseira);
  fundir(g, malhasDe(g));
  fundir(recuo, malhasDe(recuo));
  g.position.set(cs.xDe(lado, cs.CANHAO_U), 0, 0);
  if (lado === 'robo') g.rotation.y = Math.PI;
  return { grupo: g, pivo, recuo, angulo: 40, alvo: 40, kick: 0 };
}

function criarCoroa() {
  const g = new THREE.Group();
  const ouro = toon('#ffc83d', { emissive: 0x7a4a00, emissiveIntensity: 0.35 });
  const aro = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.27, 0.26, 18, 1, true), ouro);
  aro.material.side = THREE.DoubleSide; aro.position.y = -0.08; aro.castShadow = true; g.add(aro);
  const fundo = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 16), toonFixo('#b8232f')); fundo.position.y = -0.2; g.add(fundo);
  const veludo = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), toonFixo('#d8343f')); veludo.position.y = -0.04; g.add(veludo);
  const pontaG = new THREE.ConeGeometry(0.07, 0.2, 6);
  const bolaG = new THREE.SphereGeometry(0.045, 8, 6);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const p = new THREE.Mesh(pontaG, ouro); p.position.set(Math.cos(a) * 0.27, 0.13, Math.sin(a) * 0.27); g.add(p);
    const b = new THREE.Mesh(bolaG, toonFixo('#fff6c0')); b.position.set(Math.cos(a) * 0.27, 0.25, Math.sin(a) * 0.27); g.add(b);
  }
  const gemaG = new THREE.SphereGeometry(0.055, 10, 8);
  ['#ff3f6a', '#3fa9ff', '#35d07f', '#ff3f6a', '#3fa9ff', '#35d07f'].forEach((cor, k) => {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
    const gm = new THREE.Mesh(gemaG, toonFixo(cor, { emissive: cor, emissiveIntensity: 0.3 })); gm.position.set(Math.cos(a) * 0.295, -0.08, Math.sin(a) * 0.295); g.add(gm);
  });
  const cruz = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), ouro); cruz.position.y = 0.22; g.add(cruz);
  fundir(g, malhasDe(g), { side: THREE.DoubleSide, emissive: 0x3a2400, emissiveIntensity: 0.6 });
  ouro.dispose();
  const brilho = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho(), color: 0xffe27a, transparent: true, depthWrite: false, opacity: 0.55 }));
  brilho.scale.set(1.6, 1.6, 1); g.add(brilho);
  return { grupo: g, brilho };
}

function criarGuarda(lado, balao) {
  const c = CORES[lado];
  const g = new THREE.Group();
  const corpo = new THREE.Group(); g.add(corpo);
  const tronco = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.26, 4, 10), toonFixo(c.guarda)); tronco.position.y = 0.42; tronco.castShadow = true; corpo.add(tronco);
  const cinto = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.06, 12), toonFixo('#5a3a22')); cinto.position.y = 0.36; corpo.add(cinto);
  const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), toonFixo('#ffd6b0')); cabeca.position.y = 0.86; cabeca.castShadow = true; corpo.add(cabeca);
  const olhoG = new THREE.SphereGeometry(0.036, 8, 6); const pretoM = toonFixo('#2b2230'); const brancoM = toonFixo('#ffffff');
  for (const x of [-0.07, 0.07]) {
    const o = new THREE.Mesh(olhoG, pretoM); o.position.set(x, 0.88, 0.175); corpo.add(o);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), brancoM); b.position.set(x + 0.012, 0.9, 0.205); corpo.add(b);
    const boch = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), toonFixo('#ff9db4')); boch.position.set(x * 1.6, 0.83, 0.16); boch.scale.z = 0.4; corpo.add(boch);
  }
  const capacete = new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), toonFixo('#c3cad6')); capacete.position.y = 0.9; corpo.add(capacete);
  const aba = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 16), toonFixo('#aab2c0')); aba.position.y = 0.9; corpo.add(aba);
  const pluma = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), toonFixo(c.pluma)); pluma.position.set(0, 1.14, -0.02); pluma.scale.set(0.8, 1.4, 1.6); corpo.add(pluma);
  const peG = new THREE.SphereGeometry(0.07, 8, 6); const peM = toonFixo('#4a3426');
  const pes = [-0.09, 0.09].map((x) => { const p = new THREE.Mesh(peG, peM); p.position.set(x, 0.06, 0.04); p.scale.set(1, 0.7, 1.3); g.add(p); return p; });
  // escudo redondo com o emblema do castelo (nada de armas)
  const escudo = new THREE.Group(); escudo.position.set(0.22, 0.45, 0.12); corpo.add(escudo);
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 18), toonFixo(c.telhado)); disco.rotation.x = Math.PI / 2; escudo.add(disco);
  const borda = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 6, 18), toonFixo('#ffe27a')); borda.position.z = 0.02; escudo.add(borda);
  const centro = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), toonFixo(c.bandeira)); centro.position.z = 0.03; centro.scale.z = 0.5; escudo.add(centro);
  fundir(corpo, malhasDe(corpo));
  fundir(escudo, malhasDe(escudo));
  const aviso = new THREE.Sprite(new THREE.SpriteMaterial({ map: balao, transparent: true, depthWrite: false }));
  aviso.scale.set(0.45, 0.45, 1); aviso.position.y = 1.5; aviso.visible = false; g.add(aviso);
  return { grupo: g, corpo, escudo, pes, aviso, lado, estado: 'passeando', t: 0, alvoX: 0, dir: 1, fase: Math.random() * 10 };
}

// O rei de cada castelo, montado no seu cavalo, passeia na frente do castelo. Quando uma bola cai perto,
// o cavalo empina e o rei segura a coroa. Ele fica fora da faixa do tiro (não atrapalha a física).
function criarRei(lado) {
  const c = CORES[lado];
  const g = new THREE.Group();
  const pivo = new THREE.Group(); pivo.position.z = -0.5; g.add(pivo); // gira nas patas de trás para empinar
  const cav = new THREE.Group(); cav.position.z = 0.5; pivo.add(cav);
  const branco = lado === 'voce';
  const pelo = toonFixo(branco ? '#fbf7f0' : '#b07a4f'); const pelo2 = toonFixo(branco ? '#efe6d8' : '#9a6741');
  const crina = toonFixo(branco ? '#ffc6dc' : '#5a3826'); const focinho = toonFixo(branco ? '#ffd9d6' : '#8a5a3a');
  const casco = toonFixo('#5b4636'); const preto = toonFixo('#2b2230'); const brilhoM = toonFixo('#ffffff');
  const ouro = toonFixo('#ffcf3a', { emissive: '#ffb000', emissiveIntensity: 0.25 });
  const esf = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
  const add = (pai, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); m.castShadow = true; pai.add(m); return m; };
  // ---- cavalo: corpo redondinho, pescoço curvo, cabeça grande e fofa ----
  add(cav, esf(0.3, 24, 16), pelo, 0, 0.72, 0, 0, 0, 0, 0.95, 0.92, 1.5); // barriga
  add(cav, esf(0.27, 20, 14), pelo, 0, 0.75, -0.3, 0, 0, 0, 1, 0.95, 1); // anca
  add(cav, esf(0.26, 20, 14), pelo, 0, 0.77, 0.3); // peito
  const pescoco = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.82, 0.36), new THREE.Vector3(0, 1.0, 0.48), new THREE.Vector3(0, 1.14, 0.56)]);
  add(cav, new THREE.TubeGeometry(pescoco, 12, 0.15, 14), pelo, 0, 0, 0);
  add(cav, esf(0.23, 22, 16), pelo, 0, 1.26, 0.62, 0, 0, 0, 0.88, 0.92, 1); // cabeça
  add(cav, esf(0.15, 20, 14), focinho, 0, 1.16, 0.82, 0, 0, 0, 0.95, 0.8, 1); // focinho
  for (const x of [-0.05, 0.05]) add(cav, esf(0.022, 8, 6), preto, x, 1.18, 0.96); // narinas
  for (const x of [-1, 1]) {
    add(cav, esf(0.05, 12, 10), preto, x * 0.13, 1.31, 0.75, 0, 0, 0, 0.8, 1.1, 0.8); // olhos grandes
    add(cav, esf(0.016, 6, 4), brilhoM, x * 0.135 + 0.01, 1.335, 0.79);
    add(cav, esf(0.035, 8, 6), toonFixo('#ffa8c0'), x * 0.15, 1.2, 0.77, 0, 0, 0, 1, 0.7, 0.5); // bochecha
    add(cav, new THREE.ConeGeometry(0.055, 0.12, 10), pelo, x * 0.1, 1.46, 0.56, -0.25, 0, x * 0.35); // orelhas
    add(cav, new THREE.ConeGeometry(0.03, 0.07, 8), crina, x * 0.1, 1.455, 0.575, -0.25, 0, x * 0.35);
  }
  // crina em cachinhos ao longo do pescoço e um topete
  for (let k = 0; k <= 6; k++) { const q = pescoco.getPoint(0.05 + k * 0.15); add(cav, esf(0.085 - k * 0.003, 12, 10), crina, 0, q.y + 0.11, q.z - 0.08); }
  add(cav, esf(0.075, 12, 10), crina, 0.03, 1.45, 0.7, 0, 0, 0.3, 1.2, 0.8, 1.1); // topete
  add(cav, esf(0.06, 12, 10), crina, -0.04, 1.43, 0.74, 0, 0, -0.3, 1.1, 0.8, 1);
  const cauda = new THREE.Group(); cauda.position.set(0, 0.86, -0.6); cav.add(cauda);
  for (let k = 0; k < 4; k++) add(cauda, esf(0.08 - k * 0.008, 12, 10), crina, 0, -0.06 - k * 0.11, -0.05 - k * 0.04);
  const pernas = [];
  for (const [x, z] of [[-0.14, 0.3], [0.14, 0.3], [-0.14, -0.34], [0.14, -0.34]]) {
    const pe = new THREE.Group(); pe.position.set(x, 0.6, z); cav.add(pe);
    add(pe, new THREE.CapsuleGeometry(0.085, 0.18, 6, 12), pelo, 0, -0.14, 0);
    add(pe, new THREE.CapsuleGeometry(0.07, 0.14, 6, 12), pelo2, 0, -0.35, 0);
    add(pe, new THREE.CylinderGeometry(0.08, 0.095, 0.09, 14), casco, 0, -0.52, 0.01);
    pernas.push(pe);
  }
  // manta arredondada e sela nas cores do castelo, com franja dourada
  const manta = new THREE.Group(); manta.position.set(0, 0.73, -0.02); manta.scale.set(1.02, 0.98, 1.08); cav.add(manta);
  const th = 1.3; const R = 0.31;
  add(manta, new THREE.SphereGeometry(R, 28, 10, 0, Math.PI * 2, 0, th), toonFixo(c.almofada), 0, 0, 0, 0, 0, 0, 0.95, 0.92, 1.5);
  add(manta, new THREE.TorusGeometry(R * Math.sin(th), 0.022, 8, 32), ouro, 0, R * Math.cos(th) * 0.92, 0, Math.PI / 2, 0, 0, 0.95, 1.5, 1);
  add(cav, esf(0.19, 18, 12), toonFixo('#8a5a3a'), 0, 1.0, -0.04, 0, 0, 0, 1.1, 0.3, 1.25); // sela
  // ---- rei: fofinho, cabeça grande, barba de nuvem, capa e coroa ----
  const rei = new THREE.Group(); rei.position.set(0, 1.05, -0.04); cav.add(rei);
  const roupa = toonFixo(c.telhado); const pele = toonFixo('#ffd6b0');
  add(rei, esf(0.2, 20, 14), roupa, 0, 0.22, 0, 0, 0, 0, 1, 1.15, 0.95); // corpo
  add(rei, new THREE.TorusGeometry(0.14, 0.04, 10, 22), toonFixo('#fffaf0'), 0, 0.43, 0, Math.PI / 2); // gola de arminho
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; add(rei, esf(0.012, 6, 4), preto, Math.cos(a) * 0.15, 0.46, Math.sin(a) * 0.15); }
  add(rei, new THREE.TorusGeometry(0.19, 0.025, 8, 22), ouro, 0, 0.16, 0, Math.PI / 2); // cinto
  for (const x of [-0.13, 0.13]) add(rei, new THREE.CapsuleGeometry(0.06, 0.16, 6, 10), roupa, x, 0.0, 0.13, 1.4); // pernas sentadas
  const capa = add(rei, new THREE.CylinderGeometry(0.2, 0.32, 0.55, 20, 1, true, Math.PI * 0.55, Math.PI * 0.9), toonFixo('#d9304a'), 0, 0.17, -0.02);
  capa.material.side = THREE.DoubleSide;
  add(rei, esf(0.2, 22, 16), pele, 0, 0.66, 0.02); // cabeça
  for (const [x, y, z, r] of [[0, 0.53, 0.14, 0.09], [-0.09, 0.56, 0.12, 0.07], [0.09, 0.56, 0.12, 0.07], [-0.05, 0.47, 0.12, 0.07], [0.05, 0.47, 0.12, 0.07], [0, 0.43, 0.11, 0.06]]) add(rei, esf(r, 12, 10), toonFixo('#f6f3ee'), x, y, z); // barba
  for (const x of [-1, 1]) {
    add(rei, esf(0.05, 10, 8), toonFixo('#f6f3ee'), x * 0.06, 0.6, 0.17, 0, 0, x * 0.4, 1.3, 0.6, 0.7); // bigode
    add(rei, esf(0.03, 10, 8), preto, x * 0.07, 0.7, 0.18, 0, 0, 0, 0.9, 1.15, 0.6); // olhos
    add(rei, esf(0.01, 6, 4), brilhoM, x * 0.07 + 0.01, 0.712, 0.2);
    add(rei, esf(0.035, 10, 8), toonFixo('#ff9db4'), x * 0.12, 0.63, 0.15, 0, 0, 0, 1, 0.8, 0.4);
    add(rei, esf(0.045, 10, 8), pele, x * 0.195, 0.66, 0.02, 0, 0, 0, 0.6, 1, 0.8); // orelhas
  }
  for (const [x, y, z, r] of [[-0.17, 0.62, -0.06, 0.07], [0.17, 0.62, -0.06, 0.07], [-0.12, 0.6, -0.14, 0.075], [0.12, 0.6, -0.14, 0.075], [0, 0.6, -0.17, 0.08]]) add(rei, esf(r, 12, 10), toonFixo('#f6f3ee'), x, y, z); // cabelo branco
  add(rei, esf(0.035, 10, 8), toonFixo('#ffb59a'), 0, 0.65, 0.2); // nariz
  add(rei, new THREE.TorusGeometry(0.035, 0.009, 6, 12, Math.PI), toonFixo('#c0485a'), 0, 0.585, 0.205, 0, 0, Math.PI); // sorriso
  const braco = new THREE.Group(); braco.position.set(0.19, 0.36, 0.02); rei.add(braco); // o braço que acena
  add(braco, new THREE.CapsuleGeometry(0.055, 0.16, 6, 10), roupa, 0, -0.1, 0.02);
  add(braco, esf(0.055, 12, 10), pele, 0, -0.22, 0.03);
  add(rei, new THREE.CapsuleGeometry(0.055, 0.16, 6, 10), roupa, -0.19, 0.27, 0.07, 0.9);
  add(rei, esf(0.055, 12, 10), pele, -0.19, 0.2, 0.17);
  const coroa = new THREE.Group(); coroa.position.y = 0.84; rei.add(coroa);
  add(coroa, new THREE.CylinderGeometry(0.135, 0.125, 0.09, 22, 1, true), ouro, 0, 0, 0).material.side = THREE.DoubleSide;
  add(coroa, new THREE.CylinderGeometry(0.12, 0.12, 0.03, 18), toonFixo('#d9304a'), 0, -0.01, 0);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    add(coroa, new THREE.ConeGeometry(0.035, 0.09, 10), ouro, Math.cos(a) * 0.125, 0.085, Math.sin(a) * 0.125);
    add(coroa, esf(0.02, 8, 6), ouro, Math.cos(a) * 0.125, 0.135, Math.sin(a) * 0.125);
  }
  for (const [a, cor] of [[Math.PI / 2, c.bandeira], [Math.PI / 2 + 1.2, '#ff5c8a'], [Math.PI / 2 - 1.2, '#35d07f']]) add(coroa, esf(0.022, 10, 8), toonFixo(cor), Math.cos(a) * 0.132, 0, Math.sin(a) * 0.132);
  // junta as peças paradas em poucos desenhos
  for (const pe of pernas) fundir(pe, malhasDe(pe));
  fundir(cauda, malhasDe(cauda)); fundir(braco, malhasDe(braco)); fundir(coroa, malhasDe(coroa), { side: THREE.DoubleSide });
  fundir(manta, malhasDe(manta));
  fundir(rei, malhasDe(rei), { side: THREE.DoubleSide });
  fundir(cav, malhasDe(cav), { side: THREE.DoubleSide });
  g.scale.setScalar(1.7);
  return { grupo: g, pivo, cav, pernas, cauda, braco, coroa, lado, fase: Math.random() * 10, empina: 0, x: 0, alvoX: 0, espera: 1 };
}

// ---------- Mundo ----------
export function criarBatalha(canvas, { som = () => {}, reduzirMovimento = false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    if (!renderer.getContext()) throw new Error('sem contexto');
  } catch {
    return null;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.CustomToneMapping; // a "cor de filme" de natureza.js
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // quem manda é o quadro(): a sombra é refeita a cada 2 quadros (3 no aparelho lento)

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.2, 520);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x666666, 1); cena.add(hemi);
  const sol = new THREE.DirectionalLight(0xffffff, 2);
  sol.castShadow = true; sol.shadow.mapSize.set(1536, 1536);
  Object.assign(sol.shadow.camera, { left: -30, right: 30, top: 16, bottom: -6, near: 1, far: 90 });
  sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.03;
  cena.add(sol, sol.target);
  const preenche = new THREE.DirectionalLight(0xffffff, 0.55); cena.add(preenche, preenche.target);

  // céu, luz de ambiente e materiais da natureza (os mesmos do Céu Aberto, numa escala menor)
  const u = { ...uniformesDoCeu(), uRelevo: { value: null }, uRelevoCaixa: { value: new THREE.Vector4() }, uSombra: { value: 1 }, uMacio: { value: 0.03 }, uNeve: { value: 30 }, uMusgo: { value: new THREE.Color() } };
  const meus = []; const guardar = (x) => { meus.push(x); return x; };
  const ceu = criarCeu(u, 400); guardar(ceu.geometry); guardar(ceu.material); cena.add(ceu);
  const ambiente = criarAmbiente(renderer, cena, u);
  const ARVORES = modelosDeArvore(guardar, u);
  const matsChao = { verde: guardar(materialDoChao(u, false)), neve: guardar(materialDoChao(u, true)) };
  const matRio = guardar(materialDaAgua(u, 'castelo', { escala: 0.05, ondas: 1.3, opacidade: 0.84, reflexo: 6 }));
  const matCapim = guardar(naturalizar(pbr('#ffffff', { map: guardar(texCapim()), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 }), u, 'castelo-capim', {
    vertice: 'transformed.x += sin(uTempo * 1.8 + instanceMatrix[3].x * 0.7 + instanceMatrix[3].z) * 0.12 * position.y;',
    normal: 'normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.15, 0.0)).xyz);',
    cor: 'diffuseColor.rgb *= 0.55 + 0.6 * vMapUv.y;',
  }));
  const TEX_PEDRAS = texPedras();
  const TEX_TELHAS = texTelhas();
  const TEX_JANELA = texJanela(false); const TEX_JANELA_LUZ = texJanela(true);
  const TEX_PORTAO = texPortao(); const TEX_BRASOES = texBrasoes(); const TEX_TREPA = texTrepadeira();
  const BALAO = texExclamacao();
  const geoCaixa = new THREE.BoxGeometry(1, 1, 1);
  const geoCone = new THREE.ConeGeometry(0.5, 1, 20);
  const geoPlaca = new THREE.PlaneGeometry(1, 1);
  const geoFaixa = new THREE.PlaneGeometry(1, 1, 1, 6); geoFaixa.translate(0, -0.5, 0);
  const geoFlam = geoFlamula();
  const geoMastro = new THREE.CylinderGeometry(0.035, 0.04, 1, 5); geoMastro.translate(0, 0.5, 0);
  const geoLamp = geoLampiao();
  const geoBola = new THREE.SphereGeometry(1, 18, 14);
  const geoPuff = new THREE.PlaneGeometry(2.9, 2.9); // cartão virado para a câmera
  const geoLasca = new THREE.BoxGeometry(1, 1, 1);
  const geoPonto = new THREE.SphereGeometry(0.1, 8, 6);

  // fixos entre partidas
  const matBlocos = materialPedras(TEX_PEDRAS, u);
  const matCones = naturalizar(toon('#ffffff', { map: TEX_TELHAS, bumpMap: TEX_TELHAS, bumpScale: 2.5, roughness: 0.62 }), u, 'castelo-telha', { cor: 'diffuseColor.rgb *= 0.78 + 0.45 * texture2D(uRuido, vMapUv * 0.13).r;' });
  const matJanela = toon('#ffffff', { map: TEX_JANELA, emissiveMap: TEX_JANELA_LUZ, emissive: 0xffb43a, emissiveIntensity: 0, alphaTest: 0.5 });
  const matPortao = toon('#ffffff', { map: TEX_PORTAO, alphaTest: 0.5 });
  const matTrepa = toon('#ffffff', { map: TEX_TREPA, alphaTest: 0.5, side: THREE.DoubleSide });
  const matEstandarte = materialOndulante(TEX_BRASOES, 'estandarte');
  const matFlamula = materialOndulante(TEX_BRASOES, 'flamula');
  const matMastro = toonFixo('#6b4a2a');
  const matLampiao = toon('#ffffff', { vertexColors: true, emissive: 0xffb43a, emissiveIntensity: 0 });
  const matLuz = new THREE.PointsMaterial({ map: texBrilho(), color: 0xffc46a, size: 2.1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
  // os enfeites presos aos blocos: um desenho para cada tipo, com todas as peças dos dois castelos
  const ENFEITES = {
    pedrinha: { geo: geoCaixa, mat: matBlocos, sombra: true, cor: (body, e) => (e.tipo === 'merlao' ? body.userData.cor.clone().offsetHSL(0, 0.02, 0.05) : new THREE.Color(CORES[body.userData.bloco.lado].pedra)) },
    janela: { geo: geoPlaca, mat: matJanela, placa: true },
    portao: { geo: geoPlaca, mat: matPortao, placa: true },
    trepadeira: { geo: geoPlaca, mat: matTrepa, placa: true, cor: () => new THREE.Color().setHSL(0.28 + Math.random() * 0.08, 0.35, 0.82 + Math.random() * 0.18) },
    estandarte: { geo: geoFaixa, mat: matEstandarte, placa: true, celula: true },
    flamula: { geo: geoFlam, mat: matFlamula, placa: true, celula: true },
    mastro: { geo: geoMastro, mat: matMastro },
    lampiao: { geo: geoLamp, mat: matLampiao, placa: true },
  };
  const GRUPO = { merlao: 'pedrinha', degrau: 'pedrinha' };
  const matPuff = new THREE.MeshBasicMaterial({ map: guardar(texFumaca()), transparent: true, opacity: 0.8, depthWrite: false });
  const matLasca = toon('#ffffff');
  // a mira fica sempre por cima de tudo, para não sumir atrás das torres
  const matPonto = new THREE.MeshBasicMaterial({ color: 0xfff6c2, depthTest: false, depthWrite: false, transparent: true });
  const matPontoBorda = new THREE.MeshBasicMaterial({ color: 0x2a2233, depthTest: false, depthWrite: false, transparent: true, opacity: 0.75 });
  const matAlvo = new THREE.MeshBasicMaterial({ color: 0xff3b3b, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide });
  const matAlvoBorda = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide });
  const matBola = { normal: toonFixo('#3a3f4c'), fogo: toon('#ff7a1a', { emissive: 0xff5a00, emissiveIntensity: 0.8 }), tripla: toonFixo('#5a6478'), gigante: toonFixo('#4a4f5c'), tinta: toon('#ff4f9a', { emissive: 0x551133, emissiveIntensity: 0.3 }) };

  // partículas: puffs (poeira, fumaça, fogo, tinta) e lascas de tijolo, em dois desenhos só
  const NPUFF = 90; const NLASCA = 70;
  const puffs = new THREE.InstancedMesh(geoPuff, matPuff, NPUFF); puffs.frustumCulled = false;
  const lascas = new THREE.InstancedMesh(geoLasca, matLasca, NLASCA); lascas.frustumCulled = false; lascas.castShadow = true;
  const P = Array.from({ length: NPUFF }, () => ({ vida: 0 }));
  const L = Array.from({ length: NLASCA }, () => ({ vida: 0 }));
  for (let k = 0; k < NPUFF; k++) { puffs.setMatrixAt(k, tmpM.makeScale(0, 0, 0)); puffs.setColorAt(k, tmpC.set('#ffffff')); }
  for (let k = 0; k < NLASCA; k++) { lascas.setMatrixAt(k, tmpM.makeScale(0, 0, 0)); lascas.setColorAt(k, tmpC.set('#ffffff')); }
  cena.add(puffs, lascas);
  let pk = 0; let lk = 0;
  function puff(x, y, z, cor, { tam = 0.5, vel = 1.5, sobe = 0.8, vida = 0.9 } = {}) {
    const p = P[pk]; pk = (pk + 1) % NPUFF;
    const a = Math.random() * Math.PI * 2; const b = Math.random() * 0.8;
    Object.assign(p, { x, y, z, vx: Math.cos(a) * vel * (0.4 + Math.random()), vy: sobe * (0.5 + Math.random()), vz: Math.sin(a) * vel * b, vida, total: vida, tam: tam * (0.7 + Math.random() * 0.6) });
    puffs.setColorAt(pk === 0 ? NPUFF - 1 : pk - 1, tmpC.set(cor));
    puffs.instanceColor.needsUpdate = true;
  }
  function lasca(x, y, z, cor, forca = 4) {
    const l = L[lk]; const idx = lk; lk = (lk + 1) % NLASCA;
    Object.assign(l, { x, y, z, vx: (Math.random() - 0.5) * forca * 1.6, vy: Math.random() * forca + 1, vz: (Math.random() - 0.3) * forca, rx: Math.random() * 6, ry: Math.random() * 6, vida: 1.3 + Math.random() * 0.6, tam: 0.1 + Math.random() * 0.12 });
    lascas.setColorAt(idx, tmpC.set(cor)); lascas.instanceColor.needsUpdate = true;
  }
  function animarParticulas(dt) {
    for (let k = 0; k < NPUFF; k++) {
      const p = P[k];
      if (p.vida <= 0) continue;
      p.vida -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 0.96; p.vy *= 0.97;
      const f = Math.max(0, p.vida / p.total);
      const s = p.vida <= 0 ? 0 : p.tam * (0.6 + (1 - f) * 0.9) * Math.min(1, f * 3);
      puffs.setMatrixAt(k, tmpM.compose(tmpP.set(p.x, p.y, p.z), tmpQ.setFromAxisAngle(FRENTE, k * 1.9 + f).premultiply(camera.quaternion), tmpS.set(s, s, s)));
    }
    puffs.instanceMatrix.needsUpdate = true;
    for (let k = 0; k < NLASCA; k++) {
      const l = L[k];
      if (l.vida <= 0) continue;
      l.vida -= dt;
      l.vy -= cs.G * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.z += l.vz * dt; l.rx += dt * 8; l.ry += dt * 6;
      const piso = chaoEm(l.x) + l.tam / 2;
      if (l.y < piso) { l.y = piso; l.vy *= -0.3; l.vx *= 0.6; l.vz *= 0.6; }
      const s = l.vida <= 0 ? 0 : l.tam * Math.min(1, l.vida * 2);
      tmpQ.setFromEuler(new THREE.Euler(l.rx, l.ry, 0));
      lascas.setMatrixAt(k, tmpM.compose(tmpP.set(l.x, l.y, l.z), tmpQ, tmpS.set(s, s * 0.7, s)));
    }
    lascas.instanceMatrix.needsUpdate = true;
  }

  // pontinhos da mira
  const NPONTOS = 120;
  const pontos = new THREE.InstancedMesh(geoPonto, matPonto, NPONTOS); pontos.frustumCulled = false; pontos.count = 0; pontos.renderOrder = 21;
  const pontosBorda = new THREE.InstancedMesh(geoPonto, matPontoBorda, NPONTOS); pontosBorda.frustumCulled = false; pontosBorda.count = 0; pontosBorda.renderOrder = 20;
  cena.add(pontosBorda, pontos);
  // alvo: onde a bola vai bater (fácil e médio). Um anel vermelho com borda branca e um ponto no meio,
  // sempre virado para a câmera.
  const geoAnel = new THREE.RingGeometry(0.42, 0.62, 32); const geoAnelBorda = new THREE.RingGeometry(0.34, 0.72, 32);
  const geoMiolo = new THREE.CircleGeometry(0.13, 16);
  const alvoMira = new THREE.Group();
  for (const [g, m, o] of [[geoAnelBorda, matAlvoBorda, 22], [geoAnel, matAlvo, 23], [geoMiolo, matAlvo, 23]]) { const x = new THREE.Mesh(g, m); x.renderOrder = o; alvoMira.add(x); }
  alvoMira.visible = false;
  cena.add(alvoMira);
  let mira = null; // { pts, impacto } enquanto você está mirando
  // tamanho da mira: acompanha a distância da câmera, para aparecer do mesmo tamanho na tela
  const escalaMira = () => Math.max(1, cam.dist / 19);
  function desenharMira() {
    const n = mira?.pts ? Math.min(NPONTOS, mira.pts.length) : 0;
    const e = escalaMira();
    for (let k = 0; k < n; k++) {
      const s = e * (1.25 - (k / Math.max(1, n)) * 0.35);
      tmpP.set(mira.pts[k].x, mira.pts[k].y, 0);
      pontos.setMatrixAt(k, tmpM.compose(tmpP, tmpQ.identity(), tmpS.set(s, s, s)));
      pontosBorda.setMatrixAt(k, tmpM.compose(tmpP, tmpQ, tmpS.set(s * 1.5, s * 1.5, s * 1.5)));
    }
    pontos.count = n; pontosBorda.count = n;
    pontos.instanceMatrix.needsUpdate = true; pontosBorda.instanceMatrix.needsUpdate = true;
    if (mira?.impacto) {
      alvoMira.visible = true;
      alvoMira.position.set(mira.impacto.x, mira.impacto.y, 0);
      alvoMira.quaternion.copy(camera.quaternion);
      const pulso = reduzirMovimento ? 1 : 1 + Math.sin(tempo * 7) * 0.08;
      alvoMira.scale.setScalar(e * pulso);
    } else alvoMira.visible = false;
  }

  // Enfeites: para cada tipo, um InstancedMesh com as peças dos dois castelos. Cada peça guarda a sua
  // posição em relação ao bloco que a carrega e anda junto com ele (sem física própria).
  function montarEnfeites(corpos) {
    const grupos = new Map();
    for (const body of corpos) {
      for (const e of body.userData.bloco.enfeites) {
        const g = GRUPO[e.tipo] ?? e.tipo;
        if (!grupos.has(g)) grupos.set(g, []);
        grupos.get(g).push({ e, body });
      }
    }
    const malhas = []; const luzes = [];
    for (const [g, itens] of grupos) {
      const def = ENFEITES[g];
      if (!def) continue;
      let geo = def.geo;
      if (def.celula) {
        geo = def.geo.clone();
        geo.setAttribute('celula', new THREE.InstancedBufferAttribute(new Float32Array(itens.map(({ e }) => e.celula ?? 0)), 1));
      }
      const m = new THREE.InstancedMesh(geo, def.mat, itens.length);
      m.frustumCulled = false; m.castShadow = !!def.sombra; m.receiveShadow = !!def.sombra;
      m.userData.proprio = geo !== def.geo;
      itens.forEach(({ e, body }, i) => {
        const local = new THREE.Matrix4().compose(tmpP.set(e.dx, e.dy, e.dz), tmpQ.setFromAxisAngle(UP, e.rot ?? 0), tmpS.set(e.w ?? 1, e.h ?? 1, def.placa ? 1 : e.d ?? 1));
        const item = { malha: m, i, local, tipo: e.tipo };
        if (e.tipo === 'lampiao') { item.luz = luzes.length; luzes.push(item); }
        body.userData.enfeites.push(item);
        if (def.cor) m.setColorAt(i, def.cor(body, e));
      });
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      cena.add(m); malhas.push(m);
    }
    // o brilho dos lampiões à noite: um desenho só de pontinhos
    const geoLuz = new THREE.BufferGeometry();
    geoLuz.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(1, luzes.length) * 3), 3));
    const pontosLuz = new THREE.Points(geoLuz, matLuz);
    pontosLuz.frustumCulled = false; pontosLuz.visible = matLuz.opacity > 0 && luzes.length > 0;
    cena.add(pontosLuz);
    return { malhas, luzes, pontosLuz, total: [...grupos.values()].reduce((t, x) => t + x.length, 0) };
  }
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const tmpM2 = new THREE.Matrix4(); const tmpM3 = new THREE.Matrix4(); const UM = new THREE.Vector3(1, 1, 1);
  const enfeitesMudaram = new Set();
  function moverEnfeites(body) {
    const lista = body.userData.enfeites;
    if (!lista.length) return;
    const vivo = !!body.world;
    if (vivo) tmpM2.compose(tmpP.copy(body.position), tmpQ.copy(body.quaternion), UM);
    for (const e of lista) {
      if (vivo) e.malha.setMatrixAt(e.i, tmpM3.multiplyMatrices(tmpM2, e.local)); else e.malha.setMatrixAt(e.i, ZERO);
      enfeitesMudaram.add(e.malha);
      if (e.luz !== undefined) {
        const a = p.enfeites.pontosLuz.geometry.attributes.position; const m = tmpM3.elements;
        if (vivo) a.setXYZ(e.luz, m[12] + m[8] * 0.12, m[13] + m[9] * 0.12, m[14] + m[10] * 0.12); else a.setXYZ(e.luz, 0, -999, 0);
        a.needsUpdate = true;
      }
    }
  }

  let p = null; // a partida montada (corpos, malhas, cenário)
  const chaoEm = (x) => (p ? cs.alturaDoChao(p.T, x) : 0);
  let largura = 1; let altura = 1;
  let tempo = 0;
  let tremor = 0;
  const cam = { dir: new THREE.Vector3(0, 0.25, 1).normalize(), alvo: new THREE.Vector3(0, 3, 0), dist: 40, alvoQuer: new THREE.Vector3(0, 3, 0), distQuer: 40, modo: 'geral', ate: 0, foco: null };
  const geral = { alvo: new THREE.Vector3(0, 3, 0), dist: 40, dir: new THREE.Vector3(0, 0.25, 1).normalize(), dirAlta: new THREE.Vector3(0, 0.4, 1).normalize() };

  let relevoLuz = null; let leve = false; let quadroN = 0;
  function montar({ cenario = 'dia', varianteVoce = 'classico', varianteRobo = 'classico', terreno = null } = {}) {
    desmontar();
    const C = CENAS[cenario] ?? CENAS.dia;
    const T = terreno ?? cs.PLANO;
    const plano = T.id === 'planicie';
    const altoMax = Math.max(T.base.voce, T.base.robo);
    Object.assign(sol.shadow.camera, { left: -27, right: 27, top: 21 + altoMax, bottom: -6 + Math.min(0, Math.max(T.fundo, -6)) });
    sol.shadow.camera.updateProjectionMatrix();
    const decor = new THREE.Group(); cena.add(decor);
    cena.fog = new THREE.Fog(C.nevoa, 75, 420);
    renderer.toneMappingExposure = C.exp;
    u.uTopo.value.set(C.ceu[0]); u.uMeio.value.set(C.ceu[1]); u.uHor.value.set(C.ceu[2]); u.uNevoa.value.set(C.nevoa); u.uHalo.value.set(C.halo); u.uSol.value = C.brilho; u.uVeu.value = C.veu;
    u.uSolDir.value.set(...C.sol).normalize(); u.uMusgo.value.set(C.neve ? '#dfe8f5' : '#5d6b34'); u.uNeve.value = C.neve ? 12 : T.id === 'pico' ? 7 : 21;
    matRio.color.set(C.rio); matPuff.color.set(C.fumo);
    ambiente.atualizar(tmpC.set(C.neve ? '#8c9ab5' : '#4c5a34').multiplyScalar(0.8), C.amb);
    hemi.color.set(C.hemi[0]); hemi.groundColor.set(C.hemi[1]); hemi.intensity = C.hemi[2];
    sol.color.set(C.luz); sol.intensity = C.luzI; sol.position.set(...C.sol); sol.target.position.set(0, 0, 0);
    preenche.position.set(-10, 8, 30); preenche.intensity = cenario === 'noite' ? 0.35 : 0.55;
    const noite = cenario === 'noite';
    matJanela.emissiveIntensity = noite ? 1.25 : cenario === 'tarde' ? 0.25 : 0;
    matLampiao.emissiveIntensity = noite ? 0.9 : cenario === 'tarde' ? 0.3 : 0;
    matLuz.opacity = noite ? 0.95 : 0;

    // chão, rio e cenário de fundo
    const hV = relevo(T);
    relevoLuz?.destruir();
    relevoLuz = criarSombraDoRelevo({ x0: -210, x1: 210, z0: -210, z1: 60 }, 3, (x, z) => hV(x, z) + serra(x, z));
    for (const k of ['uRelevo', 'uRelevoCaixa', 'uSombra', 'uMacio']) u[k].value = relevoLuz.u[k].value;
    relevoLuz.iluminar(u.uSolDir.value, cenario === 'tarde' ? 0.75 : 0.85);
    const agua = criarRelevo(decor, C, T, hV);
    decorar(decor, C, cenario, hV, T);

    // física
    const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -cs.G, 0), allowSleep: true });
    world.broadphase = new CANNON.SAPBroadphase(world);
    const F = cs.FISICA;
    world.solver.iterations = F.iteracoes;
    world.solver.tolerance = 0.001;
    world.defaultContactMaterial.friction = F.atrito;
    world.defaultContactMaterial.restitution = F.quique;
    world.defaultContactMaterial.contactEquationStiffness = F.rigidez;
    world.defaultContactMaterial.contactEquationRelaxation = F.relaxa;
    world.quatNormalizeFast = true; world.quatNormalizeSkip = 2;
    const solo = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane(), position: new CANNON.Vec3(0, plano ? 0 : T.fundo, 0) });
    solo.quaternion.setFromEuler(-Math.PI / 2, 0, 0); solo.userData = { chao: true };
    world.addBody(solo);
    if (!plano) for (const body of prismasDoTerreno(T)) world.addBody(body);

    const castelos = { voce: cs.gerarCastelo('voce', varianteVoce, T), robo: cs.gerarCastelo('robo', varianteRobo, T) };
    const todos = [...castelos.voce.blocos, ...castelos.robo.blocos];
    const caixas = todos.filter((b) => b.forma === 'caixa');
    const cones = todos.filter((b) => b.forma === 'cone');
    const mBlocos = new THREE.InstancedMesh(geoCaixa, matBlocos, caixas.length);
    const mCones = new THREE.InstancedMesh(geoCone, matCones, Math.max(1, cones.length));
    for (const m of [mBlocos, mCones]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; cena.add(m); }
    const corpos = [];
    const ponha = (lista, malha) => lista.forEach((b, i) => {
      const pal = CORES[b.lado];
      const cor = new THREE.Color(b.forma === 'cone' ? pal.telhados[(b.cor ?? 0) % pal.telhados.length] : pal[b.tipo] ?? pal.tijolo);
      if (b.tipo !== 'almofada') cor.offsetHSL(0, 0, (Math.random() - 0.5) * 0.05);
      malha.setColorAt(i, cor);
      const shape = b.forma === 'cone' ? new CANNON.Cylinder(0.04, b.w / 2, b.h, 8) : new CANNON.Box(new CANNON.Vec3(b.w / 2, b.h / 2, b.d / 2));
      const body = new CANNON.Body({ mass: b.massa, shape, position: new CANNON.Vec3(b.x, b.y, b.z) });
      Object.assign(body, { allowSleep: true, sleepSpeedLimit: F.sonoVel, sleepTimeLimit: F.sonoTempo, linearDamping: F.amortece, angularDamping: F.amorteceGiro });
      body.userData = { bloco: b, malha, i, cor: cor.clone(), raio: 0.5 * Math.hypot(b.w, b.h, b.d), enfeites: [] };
      body.sleep();
      world.addBody(body);
      corpos.push(body);
    });
    ponha(caixas, mBlocos); ponha(cones, mCones);
    for (const m of [mBlocos, mCones]) if (m.instanceColor) m.instanceColor.needsUpdate = true;
    const enfeites = montarEnfeites(corpos);
    // barulho e poeira quando um bloco bate forte
    for (const body of corpos) body.addEventListener('collide', (e) => batida(body, e));

    // as coroas
    const coroas = {};
    for (const lado of ['voce', 'robo']) {
      const k = castelos[lado].coroa;
      const body = new CANNON.Body({ mass: F.massaCoroa, shape: new CANNON.Box(new CANNON.Vec3(k.w / 2, k.h / 2, k.d / 2)), position: new CANNON.Vec3(k.x, k.y, k.z) });
      Object.assign(body, { allowSleep: true, sleepSpeedLimit: 0.2, sleepTimeLimit: 0.5, linearDamping: 0.05, angularDamping: 0.1 });
      body.userData = { coroa: lado };
      body.sleep();
      world.addBody(body);
      body.addEventListener('collide', (e) => batida(body, e));
      const vis = criarCoroa(); cena.add(vis.grupo);
      coroas[lado] = { body, vis, inicial: { ...k }, caiu: false };
    }

    const canhoes = { voce: criarCanhao('voce'), robo: criarCanhao('robo') };
    for (const lado of ['voce', 'robo']) canhoes[lado].grupo.position.y = T.base[lado];
    cena.add(canhoes.voce.grupo, canhoes.robo.grupo);

    // guardinhas: dois em cada castelo, passeando na frente
    const guardas = [];
    for (const lado of ['voce', 'robo']) {
      for (let k = 0; k < 2; k++) {
        const gd = criarGuarda(lado, BALAO);
        const med = cs.medidasDoCastelo(castelos[lado]);
        gd.casa = cs.centroDe(lado); gd.med = med;
        gd.min = cs.xDe(lado, med.u0 + 0.6); gd.max = cs.xDe(lado, med.u1 - 0.3);
        if (gd.min > gd.max) [gd.min, gd.max] = [gd.max, gd.min];
        gd.x = gd.min + (gd.max - gd.min) * (k ? 0.75 : 0.25); gd.z = med.z1 + 0.65 + k * 0.3;
        gd.alvoX = gd.x; gd.espera = Math.random() * 2; gd.base = T.base[lado];
        gd.grupo.position.set(gd.x, gd.base, gd.z);
        cena.add(gd.grupo);
        guardas.push(gd);
      }
    }

    // o rei a cavalo, na frente de cada castelo
    const reis = [];
    for (const lado of ['voce', 'robo']) {
      const r = criarRei(lado);
      const med = cs.medidasDoCastelo(castelos[lado]);
      const ua = Math.max(med.u0 + 1, med.u1 - 3.2); const ub = med.u1 - 0.4;
      r.min = Math.min(cs.xDe(lado, ua), cs.xDe(lado, ub)); r.max = Math.max(cs.xDe(lado, ua), cs.xDe(lado, ub));
      r.x = r.alvoX = (r.min + r.max) / 2; r.z = med.z1 + 2.4; r.dir = cs.direcaoDe(lado);
      r.grupo.position.set(r.x, cs.alturaDoChao(T, r.x), r.z);
      r.grupo.rotation.y = r.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      cena.add(r.grupo);
      reis.push(r);
    }

    // neve caindo
    let neve = null;
    if (C.neve) {
      const n = 600; const pos = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) { pos[k * 3] = (Math.random() - 0.5) * 80; pos[k * 3 + 1] = Math.random() * (30 + altoMax); pos[k * 3 + 2] = -20 + Math.random() * 40; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const floco = textura(32, 32, (ctx) => { const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32); });
      neve = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.35, map: floco, transparent: true, depthWrite: false, color: 0xffffff }));
      neve.frustumCulled = false;
      cena.add(neve);
    }

    p = { world, castelos, corpos, mBlocos, mCones, enfeites, coroas, canhoes, guardas, reis, decor, neve, agua, T, hV, altoMax, ref: (T.base.voce + T.base.robo) / 2, bolas: [], vento: 0, acum: 0, cenario, passos: 0, ultimoSom: 0, ultimoDesmorona: 0, removidos: 0, impactos: 0 };
    sincronizar(true);
    enquadrar();
    cam.alvo.copy(geral.alvo); cam.dist = geral.dist; cam.alvoQuer.copy(geral.alvo); cam.distQuer = geral.dist; cam.modo = 'geral';
    posicionarCamera(0); camera.updateMatrixWorld();
    mira = null; desenharMira();
    for (const x of P) x.vida = 0;
    for (const x of L) x.vida = 0;
  }

  // O chão com relevo: um desenho só (a grade de alturas e o chão plano em volta, com buraco no meio),
  // cores nos vértices, mais o rio, a cachoeira ou a ponte de cordas.
  function criarRelevo(decor, C, T, hV) {
    const R = { x0: -70, x1: 70, z0: -60, z1: 45 };
    const xs = new Set();
    for (let x = R.x0; x <= R.x1 + 1e-6; x += 2.5) xs.add(+x.toFixed(3));
    if (T.rio.largura > 0) for (const s of [-1, 1]) for (const d of [0.1, 0.9]) xs.add(+(T.rio.x + s * (T.rio.largura / 2 + d)).toFixed(3));
    for (const [x] of T.perfil) if (x > R.x0 && x < R.x1) xs.add(+x.toFixed(3));
    for (const x of [-cs.BORDA - 0.3, cs.BORDA + 0.3]) xs.add(x);
    const zs = new Set();
    for (let z = R.z0; z < -30; z += 3.5) zs.add(+z.toFixed(3));
    for (let z = -30; z < 14; z += 1.6) zs.add(+z.toFixed(3));
    for (let z = 14; z < R.z1; z += 3.5) zs.add(+z.toFixed(3));
    zs.add(R.z1); zs.add(-27.2); zs.add(-28.8); zs.add(-10); zs.add(10);
    const X = [...xs].sort((a, b) => a - b); const Z = [...zs].sort((a, b) => a - b);
    const nx = X.length; const nz = Z.length;
    const pos = []; const uv = []; const idx = []; const idxSombra = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { pos.push(X[i], hV(X[i], Z[j]), Z[j]); uv.push(X[i] / 10.5, -Z[j] / 10.5); }
    // da frente (perto da câmera) para o fundo e da esquerda para a direita: o que está na frente é
    // desenhado primeiro e o resto, escondido atrás, nem chega a ser pintado (menos trabalho no celular)
    for (let j = nz - 2; j >= 0; j--) {
      for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i; const b = a + 1; const c = a + nx; const d = c + 1;
        // só perto da batalha o chão recebe sombra (é onde os castelos fazem sombra); o resto sai mais barato
        const perto = X[i] > -24 && X[i] < 26 && Z[j] > -10 && Z[j] < 5;
        (perto ? idxSombra : idx).push(a, c, b, b, c, d);
      }
    }
    // em volta, as montanhas (quatro grades mais largas)
    const L = 210;
    for (const [x0, x1, z0, z1, px, pz] of [[-L, L, -L, R.z0, 84, 40], [-L, R.x0, R.z0, 120, 28, 36], [R.x1, L, R.z0, 120, 28, 36], [R.x0, R.x1, R.z1, 120, 6, 3]]) {
      const o = pos.length / 3;
      for (let j = 0; j <= pz; j++) for (let i = 0; i <= px; i++) { const x = x0 + ((x1 - x0) * i) / px; const z = z0 + ((z1 - z0) * j) / pz; pos.push(x, serra(x, z), z); uv.push(0, 0); }
      for (let j = pz - 1; j >= 0; j--) for (let i = 0; i < px; i++) { const a = o + j * (px + 1) + i; idx.push(a, a + px + 1, a + 1, a + 1, a + px + 1, a + px + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex([...idxSombra, ...idx]);
    geo.computeVertexNormals();
    // cores: grama no plano e areia na beira do rio (rocha, terra e neve saem do sombreador)
    const cores = new Float32Array(pos.length); const grama = [new THREE.Color(C.chao), new THREE.Color(C.chao2)]; const areia = new THREE.Color(C.margem); const c = new THREE.Color();
    for (let k = 0; k < pos.length / 3; k++) {
      const x = pos[k * 3]; const y = pos[k * 3 + 1]; const z = pos[k * 3 + 2];
      c.copy(grama[0]).lerp(grama[1], 0.5 + 0.5 * Math.sin(x * 0.31 + z * 0.17));
      if (T.rio.largura > 0 && Math.abs(x - T.rio.x) < T.rio.largura / 2 + 0.9 && Math.abs(y - hV(T.rio.x, z)) < 0.4 && z > -60) c.lerp(areia, 0.85);
      cores[k * 3] = c.r; cores[k * 3 + 1] = c.g; cores[k * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    const matChao = C.neve ? matsChao.neve : matsChao.verde;
    const geoSombra = new THREE.BufferGeometry();
    for (const nome of ['position', 'normal', 'uv', 'color']) geoSombra.setAttribute(nome, geo.attributes[nome]);
    geoSombra.setIndex(idxSombra);
    geo.setIndex(idx);
    const chaoPerto = new THREE.Mesh(geoSombra, matChao); chaoPerto.receiveShadow = true;
    const chao = new THREE.Mesh(geo, matChao);
    decor.add(chaoPerto, chao);

    // rio lá embaixo (nas Montanhas ele cai numa cachoeira lá atrás)
    const trechos = T.id === 'montanhas' ? [[-28.4, -52, 6], [-27.6, 40, 0]] : T.id === 'desfiladeiro' ? [[-36, 28, 0]] : T.id === 'planicie' ? [[-60, 45, 0], [45, 120, 0]] : [[-52, 40, 0]];
    for (const [za, zb, dy] of T.rio.largura > 0 ? trechos : []) {
      const rio = new THREE.Mesh(new THREE.PlaneGeometry(T.rio.largura, Math.abs(zb - za)), matRio);
      rio.rotation.x = -Math.PI / 2; rio.position.set(T.rio.x, T.rio.y + dy + 0.04, (za + zb) / 2); decor.add(rio);
    }
    let cachoeira = null;
    if (T.id === 'montanhas') {
      const tex = textura(64, 128, (ctx, w, h) => {
        ctx.fillStyle = C.neve ? '#cfe2f6' : '#bfe9ff'; ctx.fillRect(0, 0, w, h);
        for (let k = 0; k < 26; k++) { ctx.fillStyle = `rgba(255,255,255,${0.4 + Math.random() * 0.5})`; ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 14 + Math.random() * 30); }
      }, true);
      tex.repeat.set(1, 2);
      cachoeira = new THREE.Mesh(new THREE.PlaneGeometry(T.rio.largura + 0.4, 6.4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.85, color: C.fumo }));
      cachoeira.position.set(T.rio.x, 3.1, -27.6); cachoeira.rotation.x = -0.35; decor.add(cachoeira);
      // a névoa d'água no pé da cachoeira
      for (let k = 0; k < 7; k++) { const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFumaca(), color: C.fumo, transparent: true, opacity: 0.6, depthWrite: false })); b.position.set(T.rio.x - 1.4 + k * 0.46, 0.5 + (k % 3) * 0.25, -26.4 + (k % 2) * 0.5); b.scale.setScalar(1.7 + (k % 3) * 0.6); decor.add(b); }
    }
    if (T.id === 'desfiladeiro') pontes(decor);
    return { cachoeira };
  }

  // Ponte de cordas atrás da linha dos tiros, de um lado do abismo ao outro.
  function pontes(decor) {
    const z = -4.6; const meia = cs.BORDA + 0.2; const curva = 1.1;
    const yDe = (x) => -0.12 - curva * (1 - (x / meia) ** 2);
    const N = 26;
    const tabuas = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), toon('#ffffff'), N);
    for (let k = 0; k < N; k++) {
      const x = -meia + ((k + 0.5) / N) * meia * 2;
      const incl = Math.atan((2 * curva * x) / meia ** 2);
      tabuas.setMatrixAt(k, tmpM.compose(tmpP.set(x, yDe(x), z), tmpQ.setFromEuler(new THREE.Euler(0, 0, incl)), tmpS.set(0.34, 0.07, 1.25)));
      tabuas.setColorAt(k, tmpC.set(k % 3 ? '#a0703e' : '#8a5a30'));
    }
    tabuas.castShadow = true; decor.add(tabuas);
    const cordas = [];
    for (const dz of [-0.62, 0.62]) {
      for (const alto of [0, 0.75]) {
        const pts = [];
        for (let k = 0; k <= 16; k++) { const x = -meia - 0.3 + (k / 16) * (meia + 0.3) * 2; pts.push(new THREE.Vector3(x, yDe(Math.max(-meia, Math.min(meia, x))) + alto, z + dz)); }
        cordas.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.035, 4));
      }
    }
    const matCorda = toonFixo('#d9b77a');
    for (const g of cordas) decor.add(new THREE.Mesh(g, matCorda));
    const postes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.12, 1.3, 6), toonFixo('#6b4a2a'), 4);
    let k = 0;
    for (const x of [-meia - 0.3, meia + 0.3]) for (const dz of [-0.62, 0.62]) postes.setMatrixAt(k++, tmpM.compose(tmpP.set(x, 0.55, z + dz), tmpQ.identity(), tmpS.set(1, 1, 1)));
    decor.add(postes);
  }

  // Corpos parados da física seguindo o perfil: um prisma (fatia funda) por trecho reto.
  function prismasDoTerreno(T) {
    const pts = T.perfil;
    const trechos = [];
    for (let k = 1; k < pts.length; k++) {
      const [x0, y0] = pts[k - 1]; const [x1, y1] = pts[k];
      if (x1 - x0 < 1e-6) continue;
      const ult = trechos[trechos.length - 1];
      const incl = (y1 - y0) / (x1 - x0);
      if (ult && Math.abs(ult.incl - incl) < 1e-6) { ult.x1 = x1; ult.y1 = y1; } else trechos.push({ x0, y0, x1, y1, incl });
    }
    const Zp = 10;
    return trechos.map(({ x0, y0, x1, y1, incl }) => {
      const yb = Math.min(y0, y1) - 3;
      const v = [[x0, yb, -Zp], [x1, yb, -Zp], [x1, y1, -Zp], [x0, y0, -Zp], [x0, yb, Zp], [x1, yb, Zp], [x1, y1, Zp], [x0, y0, Zp]];
      const cx = v.reduce((t, q) => t + q[0], 0) / 8; const cy = v.reduce((t, q) => t + q[1], 0) / 8;
      const shape = new CANNON.ConvexPolyhedron({
        vertices: v.map(([x, y, z]) => new CANNON.Vec3(x - cx, y - cy, z)),
        faces: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]],
      });
      const body = new CANNON.Body({ type: CANNON.Body.STATIC, shape, position: new CANNON.Vec3(cx, cy, 0) });
      body.userData = { chao: true, encosta: Math.abs(incl) > 0.35 };
      return body;
    });
  }

  function decorar(decor, C, cenario, hV = () => 0, T = cs.PLANO) {
    const plano = T.id === 'planicie';
    const ingreme = (x, z) => Math.abs(hV(x + 0.6, z) - hV(x - 0.6, z)) + Math.abs(hV(x, z + 0.6) - hV(x, z - 0.6)) > 0.9;
    // árvores (pinheiros e redondas), atrás dos castelos e dos lados
    const arvores = [];
    for (let k = 0; k < 46; k++) {
      const x = -60 + ((k * 53.7) % 120);
      const z = -7 - ((k * 17.3) % 26);
      if (Math.abs(x) < (plano ? 4.5 : cs.BORDA + 1.2)) continue;
      arvores.push({ x, z, s: 0.8 + ((k * 7) % 5) * 0.15, pinheiro: k % 3 !== 0 });
    }
    for (let k = 0; k < 10; k++) { const x = (k % 2 ? 1 : -1) * (21 + k * 2.3); arvores.push({ x, z: -1 - (k % 4) * 2.5, s: 0.9 + (k % 3) * 0.15, pinheiro: k % 2 === 0 }); }
    const sorte = (k) => Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1;
    // o bosque no pé das montanhas
    const chao = (x, z) => hV(x, z) + serra(x, z);
    for (let k = 0; k < 150; k++) {
      const lado = k % 3 === 0; const x = lado ? (k % 2 ? 1 : -1) * (58 + sorte(k) * 50) : -95 + sorte(k + 50) * 190; const z = lado ? 12 - sorte(k * 3 + 1) * 70 : -34 - sorte(k * 2 + 9) * 60;
      if (Math.abs(x - T.rio.x) < 5) continue;
      arvores.push({ x, z, s: 0.85 + ((k * 7) % 6) * 0.12, pinheiro: k % 4 !== 0, longe: true });
    }
    for (let k = arvores.length - 1; k >= 0; k--) {
      const a = arvores[k]; const inclina = Math.abs(chao(a.x + 0.8, a.z) - chao(a.x - 0.8, a.z)) + Math.abs(chao(a.x, a.z + 0.8) - chao(a.x, a.z - 0.8));
      if (inclina > (a.longe ? 2 : 1.2)) arvores.splice(k, 1); else a.y = chao(a.x, a.z) - 0.12;
    }
    const plantar = (lista, geo, cores, tam) => {
      if (!lista.length) return;
      const m = new THREE.InstancedMesh(geo, ARVORES.mat, lista.length); m.frustumCulled = false; m.castShadow = !lista[0].longe; m.receiveShadow = !lista[0].longe;
      lista.forEach((a, i) => { m.setMatrixAt(i, tmpM.compose(tmpP.set(a.x, a.y, a.z), tmpQ.setFromAxisAngle(UP, i * 2.4), tmpS.set(1, 0.92 + (i % 4) * 0.07, 1).multiplyScalar(a.s * tam))); m.setColorAt(i, tmpC.set(cores[i % cores.length])); });
      decor.add(m);
    };
    for (const longe of [false, true]) {
      const q = arvores.filter((a) => !!a.longe === longe);
      plantar(q.filter((a) => a.pinheiro), ARVORES.pinheiro.perto, C.pinho, 0.46);
      plantar(q.filter((a) => !a.pinheiro), ARVORES.copa.perto, C.arvore, 0.46);
    }
    // capim em volta da batalha
    if (!C.neve) {
      const lista = [];
      for (let k = 0; k < 3600 && lista.length < 1700; k++) {
        const x = -36 + sorte(k * 1.37 + 2) * 72; const z = 14 - sorte(k * 2.11 + 5) * 30;
        if (Math.abs(x - T.rio.x) < T.rio.largura / 2 + 1.2 || ingreme(x, z)) continue;
        if (['voce', 'robo'].some((l) => Math.abs(x - cs.centroDe(l)) < 7.5 && z > -4.5 && z < 4)) continue;
        lista.push([x, z]);
      }
      const cartao = (giro) => { const g = new THREE.PlaneGeometry(1, 0.5); g.translate(0, 0.24, 0); g.rotateY(giro); return g; };
      const g1 = cartao(0.4); const g2 = cartao(1.97); const geo = new THREE.BufferGeometry();
      for (const [n, t] of [['position', 3], ['normal', 3], ['uv', 2]]) geo.setAttribute(n, new THREE.Float32BufferAttribute([...g1.attributes[n].array, ...g2.attributes[n].array], t));
      geo.setIndex([...g1.index.array, ...[...g2.index.array].map((v) => v + 4)]); g1.dispose(); g2.dispose();
      const m = new THREE.InstancedMesh(geo, matCapim, lista.length); m.receiveShadow = true; m.frustumCulled = false;
      lista.forEach(([x, z], i) => { m.setMatrixAt(i, tmpM.compose(tmpP.set(x, hV(x, z) - 0.02, z), tmpQ.setFromAxisAngle(UP, i * 1.7), tmpS.setScalar(0.6 + (i % 7) * 0.09))); m.setColorAt(i, tmpC.set(i % 3 ? C.chao : C.chao2).offsetHSL((i % 5) * 0.008 - 0.02, 0, 0.06)); });
      decor.add(m); decor.userData.capim = m;
    }
    // pedrinhas na beira do rio
    if (T.rio.largura > 0) {
    const pedraG = new THREE.IcosahedronGeometry(1, 2); { const q = pedraG.attributes.position; for (let k = 0; k < q.count; k++) { const f = 1 + 0.2 * Math.sin(q.getX(k) * 3.1 + 1) * Math.cos(q.getZ(k) * 2.7) + 0.1 * Math.sin(q.getY(k) * 6); q.setXYZ(k, q.getX(k) * f, q.getY(k) * f, q.getZ(k) * f); } pedraG.computeVertexNormals(); }
    const mPedra = new THREE.InstancedMesh(pedraG, naturalizar(pbr(C.neve ? '#aab6ca' : '#8a857c', { roughness: 0.85 }), u, 'castelo-pedrinha', { cor: 'diffuseColor.rgb *= 0.6 + 0.8 * texture2D(uRuido, vMundo.xy * 0.4 + vMundo.z * 0.2).r;' }), 16); mPedra.castShadow = mPedra.receiveShadow = true;
    for (let k = 0; k < 16; k++) {
      const s = 0.25 + (k % 4) * 0.12;
      const px = T.rio.x + (k % 2 ? 1 : -1) * (T.rio.largura / 2 + 0.3 + (k % 3) * 0.3); const pz = 6 - k * 3.2;
      mPedra.setMatrixAt(k, tmpM.compose(tmpP.set(px, hV(px, pz) + s * 0.3, pz), tmpQ.setFromEuler(new THREE.Euler(k, k * 2, 0)), tmpS.set(s, s * 0.7, s)));
    }
    decor.add(mPedra);
    }
    // nuvens: cachos de tufos macios, que o vento leva devagar
    const tufos = criarTufos(u, 90, 0.04); const lista = [];
    for (let k = 0; k < 10; k++) {
      const cx = -190 + k * 42; const cy = 62 + (k % 3) * 11; const cz = -165 - (k % 2) * 30 + (k % 5) * 8; const tam = 10 + (k % 3) * 4;
      for (let j = 0; j < 9; j++) { const a = sorte(k * 9 + j) * 6.283; const d = Math.sqrt(sorte(k * 5 + j * 3)) * tam * 1.7; const alto = 1 - d / (tam * 1.7); lista.push({ x: cx + Math.cos(a) * d * 1.5, y: cy + alto * tam * 0.6 * sorte(j + k), z: cz + Math.sin(a) * d * 0.5, r: tam * (0.5 + 0.55 * alto), a: sorte(j * 7 + k), b: sorte(j * 3 + k * 11) }); }
    }
    lista.sort((a, b) => a.z - b.z); tufos.geo.instanceCount = lista.length;
    const { cores } = tufos; cores.uPerto.value = 420; cores.uLonge.value = 1400; cores.uFogo.value.set(C.nevoa);
    cores.uClara.value.set('#ffffff').lerp(tmpC.set(C.halo), 0.3).multiplyScalar(C.astro === 'lua' ? 0.12 : 1.2); cores.uEscura.value.set(C.ceu[1]).lerp(tmpC.set('#77808e'), 0.5).multiplyScalar(C.astro === 'lua' ? 0.35 : 0.75);
    tufos.malha.renderOrder = -5; tufos.lista = lista; decor.add(tufos.malha); decor.userData.nuvem = tufos; posicionarNuvens(tufos, 0);
    // de noite: lua e estrelas (de dia e à tarde o sol é o do próprio céu)
    if (C.astro === 'lua') {
      const n = 420; const q = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) { const a = sorte(k + 3) * 6.283; const y = 0.08 + 0.92 * sorte(k * 2 + 7); const h = Math.sqrt(1 - y * y); q[k * 3] = Math.cos(a) * h * 390; q[k * 3 + 1] = y * 390; q[k * 3 + 2] = Math.sin(a) * h * 390; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q, 3));
      const estrelas = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0.8, fog: false, depthWrite: false })); estrelas.renderOrder = -9; estrelas.frustumCulled = false; decor.add(estrelas);
      const lua = new THREE.Mesh(new THREE.SphereGeometry(7, 28, 20), new THREE.MeshBasicMaterial({ fog: false, map: textura(256, 128, (ctx, w, h) => { ctx.fillStyle = '#f2efdf'; ctx.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { ctx.fillStyle = `rgba(120,118,120,${0.08 + Math.random() * 0.16})`; ctx.beginPath(); ctx.ellipse(Math.random() * w, Math.random() * h, 3 + Math.random() * 16, 3 + Math.random() * 11, 0, 0, 7); ctx.fill(); } }) }));
      lua.position.set(90, 95, -330); decor.add(lua);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho(), color: '#c9d6ff', transparent: true, depthWrite: false, opacity: 0.5, fog: false })); halo.scale.set(62, 62, 1); halo.position.copy(lua.position); decor.add(halo);
    }
  }

  function posicionarNuvens(t, agora) {
    t.lista.forEach((n, i) => { t.lugar.setXYZW(i, ((n.x + agora * 0.7 + 230) % 460) - 230, n.y, n.z, n.r); t.jeito.setXY(i, n.a, n.b); });
    t.lugar.needsUpdate = true; t.jeito.needsUpdate = true;
  }

  function desmontar() {
    pendentes.length = 0;
    if (!p) return;
    descartar(p.decor); cena.remove(p.decor);
    for (const m of [p.mBlocos, p.mCones, ...p.enfeites.malhas]) { cena.remove(m); if (m.userData.proprio) m.geometry.dispose(); m.dispose(); }
    cena.remove(p.enfeites.pontosLuz); p.enfeites.pontosLuz.geometry.dispose();
    for (const lado of ['voce', 'robo']) {
      descartar(p.coroas[lado].vis.grupo); cena.remove(p.coroas[lado].vis.grupo);
      descartar(p.canhoes[lado].grupo); cena.remove(p.canhoes[lado].grupo);
    }
    for (const g of p.guardas) { descartar(g.grupo); cena.remove(g.grupo); }
    for (const r of p.reis) { descartar(r.grupo); cena.remove(r.grupo); }
    for (const b of p.bolas) { cena.remove(b.mesh); }
    if (p.neve) { p.neve.geometry.dispose(); p.neve.material.map?.dispose(); p.neve.material.dispose(); cena.remove(p.neve); }
    p = null;
  }

  // ---------- Câmera ----------
  // Enquadra os dois castelos (e o vale entre eles). No celular em pé a câmera fica atrás do seu castelo,
  // olhando em diagonal; ela testa alguns giros e fica com o que mostra a cena maior.
  function direcaoDaCamera(yaw, pitch) {
    const a = (yaw * Math.PI) / 180; const b = (pitch * Math.PI) / 180;
    return new THREE.Vector3(-Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
  }
  function pontosDaCena() {
    const T = p?.T ?? cs.PLANO;
    const pts = [];
    for (const lado of ['voce', 'robo']) {
      const y0 = T.base[lado];
      const m = p ? cs.medidasDoCastelo(p.castelos[lado]) : { u0: -5.9, u1: 4.1, z0: -3.2, z1: 3.2, altura: 8.6 };
      // a caixa do castelo (o fundo de trás conta só até a metade da altura: é o que fica escondido atrás)
      for (const u of [m.u0, m.u1]) for (const z of [m.z0, m.z1]) for (const y of [0, u === m.u1 ? m.altura * 0.75 : m.altura]) pts.push(new THREE.Vector3(cs.xDe(lado, u), y0 + y, z));
      pts.push(new THREE.Vector3(cs.xDe(lado, cs.CANHAO_U + 0.9), y0, 0));
    }
    // um pedaço do vale, para ver o rio lá embaixo (no abismo, só a beirada)
    const fundoVisto = Math.max(T.rio.y, Math.min(T.base.voce, T.base.robo) - 5);
    pts.push(new THREE.Vector3(T.rio.x, fundoVisto, 1.5), new THREE.Vector3(T.rio.x, fundoVisto, -1));
    return pts;
  }
  // Para uma direção: o ponto olhado e a distância em que tudo cabe entre as faixas da tela
  // (em cima fica o placar; embaixo, as munições).
  function enquadrarNaDirecao(dir, pts) {
    const vfov = (camera.fov * Math.PI) / 180;
    const tv = Math.tan(vfov / 2);
    const cima = tv * 0.8; const baixo = -tv * (largura / altura < 0.8 ? 0.68 : 0.74);
    // se sobrar altura, a cena desce até aqui (o céu fica com a sobra, não a grama da frente),
    // deixando embaixo do canhão espaço para puxar o estilingue
    const baixoPreferido = -tv * (largura / altura < 0.8 ? 0.6 : 0.62);
    const tanH = tv * (largura / altura) * 0.92;
    const fwd = dir.clone().negate();
    const right = new THREE.Vector3().crossVectors(fwd, UP).normalize();
    const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
    const alvo = new THREE.Vector3();
    for (const q of pts) alvo.add(q);
    alvo.multiplyScalar(1 / pts.length);
    const d = new THREE.Vector3();
    const medir = (dist) => {
      let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity;
      for (const q of pts) {
        d.copy(q).sub(alvo);
        const prof = dist + d.dot(fwd);
        if (prof < 1) return null;
        const sx = d.dot(right) / prof; const sy = d.dot(up) / prof;
        minX = Math.min(minX, sx); maxX = Math.max(maxX, sx); minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
      }
      return { minX, maxX, minY, maxY };
    };
    const cabe = (dist) => {
      // centraliza na horizontal e encaixa na faixa vertical, depois confere
      for (let it = 0; it < 4; it++) {
        const m = medir(dist); if (!m) return false;
        const alto = m.maxY - m.minY;
        const minQuer = alto <= cima - baixoPreferido ? baixoPreferido : Math.max(baixo, cima - alto);
        alvo.addScaledVector(right, ((m.minX + m.maxX) / 2) * dist).addScaledVector(up, (m.minY - minQuer) * dist);
      }
      const m = medir(dist);
      return !!m && m.maxX - m.minX <= tanH * 2 && m.maxY - m.minY <= cima - baixo;
    };
    let lo = 8; let hi = 160;
    for (let k = 0; k < 22; k++) { const mid = (lo + hi) / 2; if (cabe(mid)) hi = mid; else lo = mid; }
    cabe(hi);
    return { alvo: alvo.clone(), dist: hi };
  }
  function pontosDaMira() {
    const T = p?.T ?? cs.PLANO;
    const pts = [];
    const mv = p ? cs.medidasDoCastelo(p.castelos.voce) : { u0: -5.9, u1: 4.1, z0: -3.2, z1: 3.2, altura: 8.6 };
    const yv = T.base.voce;
    // o canhão e uns 6 m atrás dele (o espaço para puxar o estilingue)
    pts.push(new THREE.Vector3(cs.xDe('voce', cs.CANHAO_U + 0.9), yv - 1.5, 0), new THREE.Vector3(cs.xDe('voce', cs.CANHAO_U - 6.5), yv - 1, 0), new THREE.Vector3(cs.xDe('voce', cs.CANHAO_U - 6.5), yv + mv.altura * 0.7, 0));
    // o castelo do robô inteiro, na faixa do meio
    const mr = p ? cs.medidasDoCastelo(p.castelos.robo) : mv;
    const yr = T.base.robo;
    for (const u of [mr.u0, mr.u1]) for (const y of [0, mr.altura]) pts.push(new THREE.Vector3(cs.xDe('robo', u), yr + y, 0));
    // o topo do caminho (o cume da montanha, quando houver)
    pts.push(new THREE.Vector3(T.rio.x, Math.max(T.rio.y, yv, yr) + 1, 0));
    return pts;
  }
  function enquadrar() {
    const aspecto = largura / altura;
    // com vale fundo, a câmera fica um pouco mais alta para ver o rio lá embaixo
    const id = p?.T.id ?? 'planicie';
    const extra = { planicie: 0, colinas: 4, montanhas: 12, 'montanha-vale': 8, desfiladeiro: 6, pico: aspecto < 0.8 ? 14 : 3 }[id] ?? 0;
    const pitches = (aspecto < 0.8 ? [34] : aspecto < 1.3 ? [19] : [12]).map((x) => x + extra * (aspecto < 0.8 ? 1 : 0.6));
    // com a montanha no meio, a câmera fica mais de lado (de diagonal, a montanha esconderia o outro castelo)
    const giros = id === 'pico' ? (aspecto < 0.8 ? [40, 46] : aspecto < 1.3 ? [8, 12] : [0, 4])
      : aspecto < 0.8 ? [58, 62, 66] : aspecto < 1.3 ? [26, 32, 38] : [10, 14, 18];
    const pts = pontosDaCena();
    let melhor = null;
    for (const pitch of pitches) {
      for (const yaw of giros) {
        const dir = direcaoDaCamera(yaw, pitch);
        const r = enquadrarNaDirecao(dir, pts);
        // prefere a cena maior; em empate, o ângulo mais baixo (vê mais o céu e as montanhas)
        if (!melhor || r.dist < melhor.dist * 0.97) melhor = { ...r, yaw, pitch, dir };
      }
    }
    geral.dir.copy(melhor.dir);
    geral.dirAlta = direcaoDaCamera(melhor.yaw, Math.max(melhor.pitch + 4, Math.min(melhor.pitch + 14, 44)));
    if (!cam.dir) cam.dir = melhor.dir.clone();
    geral.alvo.copy(melhor.alvo); geral.dist = melhor.dist * 1.02;
    geral.yaw = melhor.yaw; geral.pitch = melhor.pitch;
    // câmera da mira: mais de lado e mais baixa, para a curva do tiro não ficar achatada
    // ela enquadra só o canhão, a frente do seu castelo, o caminho e o castelo do robô (o fundo do seu
    // castelo pode sair da tela), para ficar mais perto
    const yawMira = aspecto < 0.8 ? 38 : aspecto < 1.3 ? 12 : 4;
    const pitchMira = Math.max(8, melhor.pitch * (aspecto < 0.8 ? 0.75 : 0.8));
    const dirMira = direcaoDaCamera(yawMira, pitchMira);
    const rm = enquadrarNaDirecao(dirMira, pontosDaMira());
    geral.dirMira = dirMira; geral.alvoMira = rm.alvo; geral.distMira = rm.dist * 1.02;
  }

  function posicionarCamera(dt) {
    const k = 1 - Math.exp(-dt * (cam.modo === 'seguir' ? 4.5 : 2.6));
    cam.alvo.lerp(cam.alvoQuer, k);
    cam.dist += (cam.distQuer - cam.dist) * k;
    cam.dir.lerp(cam.modo === 'impacto' && !cam.distFoco ? geral.dirAlta : cam.modo === 'mira' ? geral.dirMira : geral.dir, k).normalize();
    camera.position.copy(cam.alvo).addScaledVector(cam.dir, cam.dist);
    if (tremor > 0.001 && !reduzirMovimento) {
      camera.position.x += (Math.random() - 0.5) * tremor;
      camera.position.y += (Math.random() - 0.5) * tremor;
      tremor *= Math.exp(-dt * 7);
    } else tremor = 0;
    camera.lookAt(cam.alvo);
  }

  function atualizarFoco() {
    if (!p) return;
    const agora = tempo;
    const bola = p.bolas.find((b) => b.viva);
    if (cam.modo === 'impacto' && agora < cam.ate) {
      cam.alvoQuer.copy(cam.foco); cam.distQuer = cam.distFoco ?? Math.min(geral.dist * 0.5, 26);
      return;
    }
    if (bola) {
      cam.modo = 'seguir';
      const bx = bola.body.position.x * 0.85;
      cam.alvoQuer.set(bx, Math.max(Math.max(chaoEm(bx), p.ref - 3) + 2.5, p.ref + (bola.body.position.y - p.ref) * 0.8), 0);
      cam.distQuer = geral.dist * 0.62;
      return;
    }
    if (cam.modo === 'mira' && (mira || agora < cam.ate)) { cam.alvoQuer.copy(geral.alvoMira); cam.distQuer = geral.distMira; return; }
    if (cam.modo !== 'geral' && agora < cam.ate) return;
    cam.modo = 'geral';
    cam.alvoQuer.copy(geral.alvo); cam.distQuer = geral.dist;
  }

  // ---------- Física e efeitos ----------
  function ladoDoPonto(x) { return x < 0 ? 'voce' : 'robo'; }
  function corDoBloco(body) { return '#' + (body.userData.cor?.getHexString?.() ?? 'cccccc'); }

  function batida(body, e) {
    if (!p) return;
    const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
    if (v < 2.6) return;
    const x = body.position.x; const y = body.position.y; const z = body.position.z;
    if (body.userData.bloco && Math.random() < 0.5) {
      puff(x, Math.max(chaoEm(x) + 0.2, y - 0.2), z + 0.4, poeiraCor(), { tam: 0.35 + Math.min(0.5, v / 20), vel: 1, sobe: 0.6 });
      if (v > 5) for (let k = 0; k < 2; k++) lasca(x, y, z + 0.3, corDoBloco(body), 3);
    }
    if (tempo - p.ultimoSom > 0.13) { p.ultimoSom = tempo; som(v > 7 ? 'tijolos' : 'tijolinho'); }
  }
  const poeiraCor = () => (p?.cenario === 'noite' ? '#e8eef9' : p?.cenario === 'tarde' ? '#f2d2b8' : '#efe6d6');

  // Acorda só os blocos perto da batida; depois, a cada pouco, quem está dormindo encostado em algo que
  // se mexe também acorda (assim um bloco nunca fica flutuando no ar, e o resto do castelo segue dormindo).
  function acordarPerto(pos, raio) {
    for (const b of p.corpos) if (b.world && b.sleepState === CANNON.Body.SLEEPING && b.position.distanceTo(pos) < raio + b.userData.raio) b.wakeUp();
    for (const lado of ['voce', 'robo']) { const c = p.coroas[lado].body; if (c.position.distanceTo(pos) < raio + 0.5) c.wakeUp(); }
  }
  const moveis = [];
  function propagar() {
    moveis.length = 0;
    for (const b of p.corpos) if (b.world && b.sleepState !== CANNON.Body.SLEEPING && b.velocity.lengthSquared() + 0.3 * b.angularVelocity.lengthSquared() > 0.05) moveis.push(b);
    if (!moveis.length) return;
    const perto = (b, hx, hy, hz) => moveis.some((q) => q !== b && Math.abs(q.position.x - b.position.x) < hx + q.userData.raio && Math.abs(q.position.y - b.position.y) < hy + q.userData.raio && Math.abs(q.position.z - b.position.z) < hz + q.userData.raio);
    for (const b of p.corpos) {
      if (!b.world || b.sleepState !== CANNON.Body.SLEEPING) continue;
      const k = b.userData.bloco;
      if (perto(b, k.w / 2 + 0.2, k.h / 2 + 0.2, k.d / 2 + 0.2)) b.wakeUp();
    }
    for (const lado of ['voce', 'robo']) { const c = p.coroas[lado].body; if (c.sleepState === CANNON.Body.SLEEPING && perto(c, 0.55, 0.45, 0.55)) c.wakeUp(); }
  }

  function sincronizar(todos = false) {
    for (const body of p.corpos) {
      if (!todos && body.sleepState === CANNON.Body.SLEEPING && !body.userData.mudou) continue;
      body.userData.mudou = false;
      const { malha, i, bloco } = body.userData;
      if (!body.world) malha.setMatrixAt(i, ZERO);
      else malha.setMatrixAt(i, tmpM.compose(tmpP.copy(body.position), tmpQ.copy(body.quaternion), tmpS.set(bloco.w, bloco.h, bloco.d)));
      moverEnfeites(body);
    }
    p.mBlocos.instanceMatrix.needsUpdate = true; p.mCones.instanceMatrix.needsUpdate = true;
    for (const m of enfeitesMudaram) m.instanceMatrix.needsUpdate = true;
    enfeitesMudaram.clear();
    for (const lado of ['voce', 'robo']) {
      const c = p.coroas[lado];
      c.vis.grupo.position.copy(c.body.position); c.vis.grupo.quaternion.copy(c.body.quaternion);
    }
  }

  function tiro(lado, tipo, angulo, v) {
    if (!p) return;
    const m = cs.MUNICOES[tipo] ?? cs.MUNICOES.normal;
    const o = cs.origemDoTiro(lado, angulo, p.T);
    const vel = cs.velocidadeDe(lado, angulo, v);
    criarBola(lado, tipo, o.x, o.y, 0, vel.vx, vel.vy, 0, m);
    const can = p.canhoes[lado];
    can.alvo = angulo; can.angulo = angulo; can.kick = 1;
    for (let k = 0; k < 6; k++) puff(o.x, o.y, 0.1, k < 2 ? '#ffe27a' : '#f4f4f4', { tam: 0.45, vel: 1.2, sobe: 0.9, vida: 1.1 });
    tremor = Math.max(tremor, 0.12);
    som('canhao');
    som('assobio');
    mira = null; desenharMira();
  }

  function criarBola(lado, tipo, x, y, z, vx, vy, vz, m) {
    const body = new CANNON.Body({ mass: m.massa, shape: new CANNON.Sphere(m.raio), position: new CANNON.Vec3(x, y, z), velocity: new CANNON.Vec3(vx, vy, vz) });
    body.linearDamping = 0; body.angularDamping = 0.2; body.allowSleep = false;
    body.userData = { bola: true };
    p.world.addBody(body);
    const mesh = new THREE.Mesh(geoBola, matBola[tipo] ?? matBola.normal);
    mesh.scale.setScalar(m.raio); mesh.castShadow = true;
    cena.add(mesh);
    const bola = { lado, tipo, body, mesh, viva: true, bateu: false, desde: tempo, batida: 0, dividida: tipo !== 'tripla', parada: 0 };
    // a física não deixa tirar corpos no meio do passo: o efeito da batida fica para depois dele
    body.addEventListener('collide', (e) => {
      if (bola.viva && !bola.bateu) { bola.bateu = true; pendentes.push({ bola, v: Math.abs(e.contact.getImpactVelocityAlongNormal()), outro: e.body }); }
    });
    p.bolas.push(bola);
    return bola;
  }

  const pendentes = [];
  function impacto({ bola, v, outro }) {
    if (!bola.viva) return;
    const pos = bola.body.position;
    bola.batida = tempo;
    const ladoAlvo = ladoDoPonto(pos.x);
    acordarPerto(pos, bola.tipo === 'gigante' ? 3.2 : 2.6);
    p.alvoDoTiro = ladoAlvo;
    p.impactos++;
    p.ultimo = { x: +pos.x.toFixed(2), y: +pos.y.toFixed(2), z: +pos.z.toFixed(2), em: outro.userData?.bloco ? outro.userData.bloco.tipo : outro.userData?.coroa ? 'coroa' : outro.userData?.encosta ? 'encosta' : outro.userData?.chao ? 'chão' : 'outro', lado: bola.lado };
    const fx = pos.x * 0.7 + cs.centroDe(ladoAlvo) * 0.3;
    cam.modo = 'impacto'; cam.distFoco = null; cam.foco = new THREE.Vector3(fx, Math.max(Math.max(chaoEm(fx), p.T.base[ladoAlvo] - 4) + 2.6, p.T.base[ladoAlvo] + (pos.y - p.T.base[ladoAlvo]) * 0.6 + 1.4), 0); cam.ate = tempo + 2.2;
    guardasSeAssustam(ladoAlvo, pos.x);
    const forte = Math.min(1, v / 18) * (bola.tipo === 'gigante' ? 1.6 : 1);
    tremor = Math.max(tremor, 0.25 + forte * 0.45);
    const corOutro = outro.userData?.bloco ? corDoBloco(outro) : poeiraCor();
    if (bola.tipo === 'fogo') return explodir(bola);
    if (bola.tipo === 'tinta') return pintar(bola);
    if (outro.userData?.encosta) {
      // bateu no morro: levanta terra, solta umas pedrinhas e a bola fica ali
      const C = CENAS[p.cenario] ?? CENAS.dia;
      for (let k = 0; k < 10 + forte * 8; k++) puff(pos.x, pos.y, pos.z + 0.3, k % 3 ? poeiraCor() : C.terra, { tam: 0.55 + forte * 0.5, vel: 1.6 + forte * 2, sobe: 1.1 });
      for (let k = 0; k < 6; k++) lasca(pos.x, pos.y + 0.2, pos.z, C.rocha[k % 2], 3.5);
      bola.body.velocity.scale(0.06, bola.body.velocity);
      bola.body.angularVelocity.scale(0.1, bola.body.angularVelocity);
      bola.body.linearDamping = 0.95; bola.body.angularDamping = 0.95;
      bola.encosta = true;
      som('baque');
      return;
    }
    for (let k = 0; k < 6 + forte * 8; k++) puff(pos.x, Math.max(chaoEm(pos.x) + 0.2, pos.y), pos.z + 0.3, k % 3 ? poeiraCor() : corOutro, { tam: 0.5 + forte * 0.5, vel: 2 + forte * 2 });
    if (outro.userData?.bloco) for (let k = 0; k < 5 + forte * 6; k++) lasca(pos.x, pos.y, pos.z, corOutro, 4 + forte * 3);
    som(outro.userData?.chao ? 'baque' : 'impacto');
  }

  function explodir(bola) {
    const c = bola.body.position.clone();
    som('fogo');
    for (let k = 0; k < 18; k++) puff(c.x, Math.max(chaoEm(c.x) + 0.3, c.y), c.z + 0.2, ['#ffd23f', '#ff8a2a', '#ff4f2a', '#5a4a4a'][k % 4], { tam: 0.7, vel: 4, sobe: 2, vida: 1.0 });
    // quebra até 4 blocos bem perto
    const perto = p.corpos.filter((b) => b.world && b.position.distanceTo(c) < 1.5).sort((a, b) => a.position.distanceTo(c) - b.position.distanceTo(c)).slice(0, 4);
    for (const b of perto) quebrar(b);
    // e empurra o resto para longe
    for (const b of [...p.corpos, p.coroas.voce.body, p.coroas.robo.body]) {
      if (!b.world) continue;
      const d = b.position.vsub(c); const dist = d.length();
      if (dist > 3.4 || dist < 1e-3) continue;
      d.normalize();
      const f = (1 - dist / 3.4) * 9 * b.mass;
      b.wakeUp();
      b.applyImpulse(new CANNON.Vec3(d.x * f, d.y * f + f * 0.35, d.z * f * 0.5));
    }
    tremor = Math.max(tremor, 0.8);
    removerBola(bola);
  }

  function quebrar(body) {
    const cor = corDoBloco(body); const pos = body.position;
    for (let k = 0; k < 6; k++) lasca(pos.x, pos.y, pos.z, cor, 6);
    puff(pos.x, pos.y, pos.z + 0.2, '#7a6a5a', { tam: 0.6 });
    p.world.removeBody(body);
    body.userData.mudou = true;
    p.removidos++;
  }

  function pintar(bola) {
    const c = bola.body.position.clone();
    som('tinta');
    const mudadas = new Set();
    for (const b of p.corpos) {
      if (!b.world || b.position.distanceTo(c) > 2.8) continue;
      const cor = new THREE.Color(TINTAS[Math.floor(Math.random() * TINTAS.length)]);
      b.userData.malha.setColorAt(b.userData.i, cor);
      b.userData.cor = cor;
      mudadas.add(b.userData.malha);
      for (const e of b.userData.enfeites) if (e.tipo === 'merlao') { e.malha.setColorAt(e.i, tmpC.copy(cor).offsetHSL(0, 0, 0.05)); mudadas.add(e.malha); }
    }
    for (const m of mudadas) m.instanceColor.needsUpdate = true;
    for (let k = 0; k < 22; k++) puff(c.x, Math.max(chaoEm(c.x) + 0.3, c.y), c.z + 0.3, TINTAS[k % TINTAS.length], { tam: 0.45, vel: 4, sobe: 1.5, vida: 1.2 });
    for (let k = 0; k < 10; k++) lasca(c.x, c.y, c.z, TINTAS[k % TINTAS.length], 5);
    removerBola(bola);
  }

  function dividir(bola) {
    bola.dividida = true;
    const b = bola.body; const m = cs.MUNICOES.tripla;
    som('dividir');
    for (const [fx, dy] of [[0.86, 1.6], [1.14, -1.4]]) {
      criarBola(bola.lado, 'tripla', b.position.x, b.position.y, b.position.z, b.velocity.x * fx, b.velocity.y + dy, 0, m).dividida = true;
    }
    for (let k = 0; k < 5; k++) puff(b.position.x, b.position.y, 0, '#fff6c0', { tam: 0.3, vel: 2, sobe: 0.2, vida: 0.6 });
  }

  function removerBola(bola) {
    bola.viva = false;
    if (bola.body.world) p.world.removeBody(bola.body);
    cena.remove(bola.mesh);
  }

  function passoFisico() {
    for (const bola of p.bolas) {
      if (!bola.viva) continue;
      if (!bola.bateu) bola.body.velocity.x += p.vento * cs.DT; // o vento empurra só enquanto voa
    }
    p.world.step(cs.DT);
    while (pendentes.length) impacto(pendentes.shift());
    for (const bola of p.bolas) {
      if (!bola.viva) continue;
      const b = bola.body;
      if (!bola.dividida && b.velocity.y < 0) dividir(bola);
      if (Math.abs(b.position.x) > 60 || b.position.y < p.T.fundo - 5) { removerBola(bola); continue; }
      if (bola.bateu) {
        if (b.velocity.lengthSquared() < 0.3) bola.parada += cs.DT; else bola.parada = 0;
        if (bola.parada > 0.4 || tempo - bola.batida > (bola.encosta ? 1.2 : 3.2)) removerBola(bola);
      } else if (tempo - bola.desde > 12) removerBola(bola);
    }
    // a cada 12 passos, quem dorme encostado em algo que se mexe acorda
    if (++p.passos % 12 === 0) propagar();
  }

  let rapidos = 0;
  function medirMovimento() {
    rapidos = 0; let acordados = 0;
    for (const b of p.corpos) {
      if (!b.world || b.sleepState === CANNON.Body.SLEEPING) continue;
      acordados++;
      if (b.velocity.lengthSquared() > 1) rapidos++;
    }
    if (rapidos > 10 && tempo - p.ultimoDesmorona > 1.6) { p.ultimoDesmorona = tempo; som('desmorona'); }
    return acordados;
  }

  function guardasSeAssustam(lado, x) {
    for (const g of p.guardas) {
      if (g.lado !== lado) continue;
      if (Math.random() < 0.5) { g.estado = 'escondido'; g.t = 2.6 + Math.random(); } else {
        g.estado = 'correndo'; g.t = 3.5 + Math.random();
        g.alvoX = cs.xDe(lado, Math.max(-8.3, g.med.u0 - 0.8 - Math.random()));
      }
      g.aviso.visible = true;
    }
    if (p.guardas.some((g) => g.lado === lado)) setTimeout(() => som('esconder'), 120);
    for (const r of p.reis) if (r.lado === lado) r.empina = 1.3;
  }

  function animarReis(dt) {
    for (const r of p.reis) {
      r.fase += dt;
      let andando = false;
      if (r.empina > 0) {
        r.empina -= dt;
        const k = Math.sin(Math.min(1, (1.3 - r.empina) / 1.3) * Math.PI);
        r.pivo.rotation.x = -0.6 * k;
        r.pernas[0].rotation.x = r.pernas[1].rotation.x = -1.1 * k + Math.sin(r.fase * 14) * 0.3 * k;
        r.braco.rotation.x = -2.6 * k; // segura a coroa
        r.coroa.position.y = 0.8 + Math.abs(Math.sin(r.fase * 12)) * 0.06 * k;
      } else {
        r.pivo.rotation.x *= Math.max(0, 1 - dt * 6);
        r.coroa.position.y = 0.8;
        r.espera -= dt;
        if (r.espera <= 0 && Math.abs(r.alvoX - r.x) < 0.05) { r.alvoX = r.min + Math.random() * (r.max - r.min); r.espera = 2 + Math.random() * 3; }
        andando = !reduzirMovimento && r.espera <= 0 && Math.abs(r.alvoX - r.x) > 0.05;
        if (andando) {
          const d = Math.sign(r.alvoX - r.x);
          r.x += d * Math.min(Math.abs(r.alvoX - r.x), 1.1 * dt);
          const quer = d > 0 ? Math.PI / 2 : -Math.PI / 2;
          r.grupo.rotation.y += (quer - r.grupo.rotation.y) * Math.min(1, dt * 6);
        } else {
          const quer = r.dir > 0 ? Math.PI / 2 : -Math.PI / 2; // parado, olha para o castelo inimigo
          r.grupo.rotation.y += (quer - r.grupo.rotation.y) * Math.min(1, dt * 3);
        }
        const trote = andando ? Math.sin(r.fase * 11) : 0;
        r.pernas.forEach((pe, k) => { pe.rotation.x = trote * 0.55 * (k === 0 || k === 3 ? 1 : -1); });
        const acena = !andando && Math.sin(r.fase * 0.45) > 0.6; // de vez em quando o rei acena
        const querBraco = acena ? -2.4 + Math.sin(r.fase * 9) * 0.3 : -0.3;
        r.braco.rotation.x += (querBraco - r.braco.rotation.x) * Math.min(1, dt * 8);
        r.cav.position.y = Math.abs(trote) * 0.07 + Math.sin(r.fase * 2) * 0.008;
      }
      r.cauda.rotation.y = Math.sin(r.fase * 3.1) * 0.35;
      r.grupo.position.set(r.x, chaoEm(r.x), r.z);
    }
  }

  function animarGuardas(dt) {
    for (const g of p.guardas) {
      g.fase += dt;
      const corpo = g.corpo;
      let andando = false; let vel = 0.7;
      if (g.estado === 'escondido') {
        g.t -= dt;
        corpo.scale.y += (0.72 - corpo.scale.y) * Math.min(1, dt * 10);
        g.escudo.position.lerp(tmpP.set(0, 0.55, 0.32), Math.min(1, dt * 10));
        g.escudo.scale.setScalar(1.5);
        corpo.rotation.z = Math.sin(g.fase * 40) * 0.03;
        g.grupo.rotation.y += (0 - g.grupo.rotation.y) * Math.min(1, dt * 8);
        if (g.t <= 0) { g.estado = 'passeando'; g.aviso.visible = false; g.espera = 1; }
      } else {
        corpo.scale.y += (1 - corpo.scale.y) * Math.min(1, dt * 6);
        g.escudo.position.lerp(tmpP.set(0.22, 0.45, 0.12), Math.min(1, dt * 6));
        g.escudo.scale.setScalar(1);
        corpo.rotation.z = 0;
        if (g.estado === 'correndo') {
          vel = 3.2; andando = true;
          g.t -= dt;
          if (Math.abs(g.alvoX - g.x) < 0.1) { andando = false; if (g.t <= 0) { g.estado = 'passeando'; g.aviso.visible = false; g.alvoX = g.min + Math.random() * (g.max - g.min); } }
        } else {
          g.espera -= dt;
          if (g.espera <= 0 && Math.abs(g.alvoX - g.x) < 0.05) { g.alvoX = g.min + Math.random() * (g.max - g.min); g.espera = 1.5 + Math.random() * 3; }
          andando = Math.abs(g.alvoX - g.x) > 0.05 && g.espera <= 0;
        }
        if (andando) {
          const d = Math.sign(g.alvoX - g.x);
          g.x += d * Math.min(Math.abs(g.alvoX - g.x), vel * dt);
          const quer = d > 0 ? Math.PI / 2 : -Math.PI / 2;
          g.grupo.rotation.y += (quer - g.grupo.rotation.y) * Math.min(1, dt * 10);
        } else g.grupo.rotation.y += (0 - g.grupo.rotation.y) * Math.min(1, dt * 5);
      }
      const passo = andando ? Math.sin(g.fase * (vel > 1 ? 18 : 9)) : 0;
      g.grupo.position.set(g.x, g.base + Math.abs(passo) * 0.06, g.z);
      g.pes[0].position.z = 0.04 + passo * 0.08; g.pes[1].position.z = 0.04 - passo * 0.08;
      g.aviso.position.y = 1.5 + Math.sin(g.fase * 8) * 0.05;
    }
  }

  function animarCanhoes(dt) {
    for (const lado of ['voce', 'robo']) {
      const c = p.canhoes[lado];
      c.angulo += (c.alvo - c.angulo) * Math.min(1, dt * 8);
      c.pivo.rotation.z = (c.angulo * Math.PI) / 180;
      c.kick = Math.max(0, c.kick - dt * 3);
      c.recuo.position.x = -Math.sin(c.kick * Math.PI) * 0.35;
    }
  }

  // ---------- Quadro ----------
  let ultimoAjuste = 0; let somaQuadros = 0; let nQuadros = 0; let razaoPixel = 1; let dprMax = 2;
  // aparelho lento: menos detalhe na pedra, rio sem reflexo das montanhas, sombra menor e pouco capim
  function aliviarCena(sim) {
    leve = sim;
    for (const m of [matsChao.verde, matsChao.neve, matRio]) aliviar(m, sim);
    sol.shadow.mapSize.setScalar(sim ? 1024 : 1536); sol.shadow.map?.dispose(); sol.shadow.map = null;
    const capim = p?.decor.userData.capim; if (capim) { capim.userData.todos ??= capim.count; capim.count = sim ? capim.userData.todos >> 1 : capim.userData.todos; }
  }

  function quadro(dtReal, pausado = false) {
    if (!p) return;
    const dt = Math.min(0.1, dtReal);
    if (!pausado) {
      tempo += dt;
      p.acum += dt;
      let n = 0;
      while (p.acum >= cs.DT && n < 3) { passoFisico(); p.acum -= cs.DT; n++; }
      if (n === 3) p.acum = 0; // aparelho lento: a física fica mais devagar em vez de travar
      sincronizar();
      medirMovimento();
      for (const lado of ['voce', 'robo']) {
        const c = p.coroas[lado];
        if (!c.caiu && cs.coroaCaiu(c.body.position, c.inicial, lado)) { c.caiu = true; som('coroa'); for (let k = 0; k < 10; k++) puff(c.body.position.x, c.body.position.y, 0.3, '#ffe27a', { tam: 0.3, vel: 2, sobe: 1.5 }); }
        c.vis.brilho.material.opacity = 0.4 + Math.sin(tempo * 3) * 0.15;
      }
      for (const bola of p.bolas) {
        if (!bola.viva) continue;
        bola.mesh.position.copy(bola.body.position); bola.mesh.quaternion.copy(bola.body.quaternion);
        if (!bola.bateu && Math.random() < 0.6) {
          const cor = bola.tipo === 'fogo' ? (Math.random() < 0.5 ? '#ffb02a' : '#ff5a1a') : bola.tipo === 'tinta' ? TINTAS[Math.floor(Math.random() * TINTAS.length)] : '#ffffff';
          puff(bola.body.position.x, bola.body.position.y, bola.body.position.z, cor, { tam: bola.tipo === 'fogo' ? 0.35 : 0.18, vel: 0.2, sobe: 0.2, vida: bola.tipo === 'fogo' ? 0.5 : 0.7 });
        }
      }
      p.bolas = p.bolas.filter((b) => b.viva);
      animarParticulas(dt);
      animarGuardas(dt);
      animarReis(dt);
      animarCanhoes(dt);
      if (!reduzirMovimento) { u.uTempo.value = tempo; matEstandarte.userData.tempo.value = tempo; matFlamula.userData.tempo.value = tempo; }
      if (p.decor.userData.nuvem) posicionarNuvens(p.decor.userData.nuvem, tempo);
      if (p.agua?.cachoeira && !reduzirMovimento) p.agua.cachoeira.material.map.offset.y = (tempo * 1.4) % 1;
      if (p.neve) {
        const a = p.neve.geometry.attributes.position; const arr = a.array;
        for (let k = 0; k < arr.length; k += 3) {
          arr[k + 1] -= dt * (1.2 + (k % 7) * 0.12);
          arr[k] += dt * (p.vento * 0.6 + Math.sin(tempo + k) * 0.3);
          if (arr[k + 1] < -1) { arr[k + 1] = 28 + p.altoMax; arr[k] = (Math.random() - 0.5) * 80; }
          if (arr[k] > 40) arr[k] -= 80; else if (arr[k] < -40) arr[k] += 80;
        }
        a.needsUpdate = true;
      }
      atualizarFoco();
    }
    posicionarCamera(dt);
    if (mira) desenharMira();
    quadroN++; if (quadroN % (leve ? 3 : 2) === 1) renderer.shadowMap.needsUpdate = true;
    renderer.render(cena, camera);
    // se o aparelho estiver sofrendo, diminui a resolução
    somaQuadros += dtReal; nQuadros++;
    if (nQuadros > 20 && tempo - ultimoAjuste > (somaQuadros / nQuadros > 0.05 ? 1 : 3)) {
      const media = somaQuadros / nQuadros;
      if (media > 0.034) {
        if (razaoPixel > 1) { razaoPixel = Math.max(1, razaoPixel - 0.25); renderer.setPixelRatio(razaoPixel); }
        else if (!leve) aliviarCena(true);
        else if (razaoPixel > 0.75) { razaoPixel = 0.75; renderer.setPixelRatio(razaoPixel); }
      }
      somaQuadros = 0; nQuadros = 0; ultimoAjuste = tempo;
    }
  }

  function redimensionar(w, h, dpr) {
    largura = Math.max(1, w); altura = Math.max(1, h);
    dprMax = Math.min(2, dpr || 1);
    razaoPixel = dprMax;
    renderer.setPixelRatio(razaoPixel);
    renderer.setSize(largura, altura, false);
    camera.aspect = largura / altura;
    camera.fov = largura / altura < 0.8 ? 52 : 45;
    camera.updateProjectionMatrix();
    if (p) { enquadrar(); if (cam.modo === 'geral') { cam.alvoQuer.copy(geral.alvo); cam.distQuer = geral.dist; } }
    posicionarCamera(0); camera.updateMatrixWorld();
  }

  // ---------- Para a tela ----------
  function mirar(lado, angulo, pts, impacto = null) {
    if (!p) return;
    p.canhoes[lado].alvo = angulo;
    if (!pts) { mira = null; desenharMira(); return; }
    mira = { pts, impacto };
    // enquanto mira, a câmera vai para o lado, para a curva do tiro aparecer como ela é
    if (lado === 'voce' && cam.modo !== 'seguir' && cam.modo !== 'impacto') { cam.modo = 'mira'; cam.ate = tempo + 0.6; }
    desenharMira();
  }

  function naTela(x, y, z = 0) {
    const v = new THREE.Vector3(x, y, z).project(camera);
    return { x: (v.x + 1) / 2 * largura, y: (1 - v.y) / 2 * altura };
  }

  function destruir() {
    desmontar();
    for (const g of [geoCaixa, geoCone, geoBola, geoPuff, geoLasca, geoPonto, geoPlaca, geoFaixa, geoFlam, geoMastro, geoLamp]) g.dispose();
    for (const m of [matBlocos, matCones, matJanela, matPortao, matTrepa, matEstandarte, matFlamula, matLampiao, matLuz, matPuff, matLasca, matPonto, matBola.fogo, matBola.tinta]) m.dispose();
    for (const t of [TEX_PEDRAS, TEX_TELHAS, TEX_JANELA, TEX_JANELA_LUZ, TEX_PORTAO, TEX_BRASOES, TEX_TREPA, BALAO]) t.dispose();
    puffs.dispose(); lascas.dispose(); pontos.dispose(); pontosBorda.dispose();
    for (const g of [geoAnel, geoAnelBorda, geoMiolo]) g.dispose();
    for (const m of [matPontoBorda, matAlvo, matAlvoBorda]) m.dispose();
    for (const x of meus) x.dispose(); relevoLuz?.destruir(); ambiente.destruir();
    renderer.dispose();
    renderer.forceContextLoss?.();
  }

  return {
    montar,
    aliviarCena,
    redimensionar,
    quadro,
    mirar,
    tiro,
    naTela,
    destruir,
    definirVento(ax) { if (p) p.vento = ax; },
    emVoo: () => !!p && p.bolas.some((b) => b.viva),
    movimento: () => (p ? rapidos : 0),
    coroas: () => (p ? { voce: p.coroas.voce.body.position.clone(), robo: p.coroas.robo.body.position.clone() } : null),
    coroaInicial: (lado) => p?.coroas[lado].inicial,
    caiu: (lado) => !!p?.coroas[lado].caiu,
    canhao: (lado) => naTela(cs.xDe(lado, cs.CANHAO_U), (p?.T.base[lado] ?? 0) + cs.CANHAO_ALTURA),
    voltarCamera() { if (p) { cam.modo = 'geral'; cam.ate = 0; } },
    focoEm(lado, segundos = 1.2, dist = null) {
      if (!p) return;
      const m = cs.medidasDoCastelo(p.castelos[lado]);
      cam.modo = 'impacto'; cam.ate = tempo + segundos; cam.distFoco = dist;
      cam.foco = new THREE.Vector3(cs.xDe(lado, (m.u0 + m.u1) / 2), p.T.base[lado] + m.altura * 0.42, (m.z0 + m.z1) / 2);
    },
    terreno: () => p?.T ?? null,
    // posição de cada bloco (para conferir que o castelo não se mexe sozinho)
    posicoes: () => (p ? p.corpos.map((b) => (b.world ? [+b.position.x.toFixed(3), +b.position.y.toFixed(3), +b.position.z.toFixed(3)] : null)) : []),
    // os blocos que estão na faixa do tiro agora (para o robô não mirar através de uma parede)
    obstaculos(lado, raio = 0.32) {
      if (!p) return [];
      const r = [];
      for (const b of p.corpos) {
        const k = b.userData.bloco;
        if (!b.world || k.lado !== lado) continue;
        const m = tmpM.makeRotationFromQuaternion(tmpQ.copy(b.quaternion)).elements;
        const [hx, hy, hz] = [k.w / 2, k.h / 2, k.d / 2];
        const e = [0, 1, 2].map((c) => Math.abs(m[c]) * hx + Math.abs(m[c + 4]) * hy + Math.abs(m[c + 8]) * hz);
        if (Math.abs(b.position.z) > e[2] + raio) continue;
        r.push({ x0: b.position.x - e[0] - raio, x1: b.position.x + e[0] + raio, y0: b.position.y - e[1] - raio, y1: b.position.y + e[1] + raio });
      }
      return r;
    },
    info: () => (p ? { corpos: p.world.bodies.length, blocos: p.corpos.length, enfeites: p.enfeites.total, acordados: p.corpos.filter((b) => b.world && b.sleepState !== CANNON.Body.SLEEPING).length, removidos: p.removidos, impactos: p.impactos, ultimo: p.ultimo, pixel: renderer.getPixelRatio(), desenhos: renderer.info.render.calls, triangulos: renderer.info.render.triangles, camera: { yaw: geral.yaw, pitch: geral.pitch, dist: +geral.dist.toFixed(1) } } : null),
  };
}
