// As árvores do Céu Aberto: folhagem desenhada na hora (tufos de folhas, galhos de pinheiro e palmas de
// coqueiro) em cartões recortados em volta de um tronco. Cada cartão é iluminado como parte da copa
// inteira, e a copa balança com o vento. De longe entra uma forma simples, porque são milhares.
import { THREE } from './3d/base.js';
import { naturalizar, pbr } from './3d/natureza.js';
import { semente } from './voo-mundo.js';

// Um desenho com quatro partes: folhas (0,0), galho de pinheiro (1,0), palma (0,1) e casca (1,1).
function texFolhagem() {
  const N = 256; const c = document.createElement('canvas'); c.width = N * 2; c.height = N * 2; const x = c.getContext('2d'); const r = semente(77);
  const folha = (cx, cy, comp, larg, ang, luz) => { x.save(); x.translate(cx, cy); x.rotate(ang); const v = Math.round(255 * luz); x.fillStyle = `rgb(${v},${v},${Math.round(v * 0.82)})`; x.beginPath(); x.ellipse(0, 0, comp, larg, 0, 0, 7); x.fill(); x.restore(); };
  for (let k = 0; k < 620; k++) { // tufo: as folhas de trás são escuras; as da frente, claras
    const a = r() * 6.283; const d = Math.sqrt(r()) * N * 0.43 * (0.8 + 0.2 * Math.sin(a * 5 + 1)); const f = k / 620;
    folha(N / 2 + Math.cos(a) * d, N / 2 + Math.sin(a) * d, 7 + r() * 5, 4 + r() * 2.5, r() * 6.283, 0.3 + 0.55 * f + r() * 0.15);
  }
  x.lineCap = 'round';
  for (let k = 0; k < 9; k++) { // galho: haste com raminhos cheios de agulhas
    const lado = k % 2 ? 1 : -1; const t = k / 9; const bx = N + 14 + t * (N - 60); const comp = (1 - t) * 86 + 22;
    for (let n = 0; n < 60; n++) { const q = r(); const px = bx + q * comp * 0.75; const py = N / 2 + lado * q * comp; const v = Math.round(70 + r() * 150); x.strokeStyle = `rgb(${v},${v},${Math.round(v * 0.9)})`; x.lineWidth = 2.4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 8 + r() * 12, py + (r() - 0.5) * 34); x.stroke(); }
  }
  for (let n = 0; n < 220; n++) { const q = r(); const px = N + 6 + q * (N - 24); const v = Math.round(60 + r() * 160); x.strokeStyle = `rgb(${v},${v},${Math.round(v * 0.9)})`; x.lineWidth = 2.6; x.beginPath(); x.moveTo(px, N / 2); x.lineTo(px + 12, N / 2 + (r() - 0.5) * (44 * (1 - q) + 16)); x.stroke(); }
  for (let k = 0; k < 74; k++) { // palma: folíolos dos dois lados da nervura
    const t = (k >> 1) / 37; const lado = k % 2 ? 1 : -1; const px = 8 + t * (N - 40); const comp = 96 * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.8)) + 6; const v = Math.round(110 + r() * 130);
    x.strokeStyle = `rgb(${v},${v},${Math.round(v * 0.75)})`; x.lineWidth = 6.5; x.beginPath(); x.moveTo(px, N * 1.5); x.lineTo(px + 26, N * 1.5 + lado * comp); x.stroke();
  }
  x.strokeStyle = '#d8d0a0'; x.lineWidth = 5; x.beginPath(); x.moveTo(2, N * 1.5); x.lineTo(N - 30, N * 1.5); x.stroke();
  x.fillStyle = '#8d8d8d'; x.fillRect(N, N, N, N);
  for (let k = 0; k < 300; k++) { const v = Math.round(60 + r() * 150); x.strokeStyle = `rgba(${v},${v},${v},.6)`; x.lineWidth = 1 + r() * 4; const px = N + r() * N; const py = N + r() * N; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 8, Math.min(N * 2, py + 20 + r() * 50)); x.stroke(); }
  // o fundo transparente recebe verde-cinza médio: sem isso a borda das folhas fica preta de longe
  const d = x.getImageData(0, 0, N * 2, N * 2); for (let k = 0; k < d.data.length; k += 4) if (d.data[k + 3] < 8) { d.data[k] = 120; d.data[k + 1] = 120; d.data[k + 2] = 100; d.data[k + 3] = 1; } x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const PARTE = { folhas: [0, 0.5], galho: [0.5, 0.5], palma: [0, 0], casca: [0.5, 0] };

// Montador: cartões e troncos numa geometria só. A cor do vértice é o quanto a folha pega de luz
// (dentro e embaixo da copa é mais escuro); o vermelho-marrom do tronco vem da própria cor.
function montador() {
  const pos = []; const nor = []; const uv = []; const cor = []; const idx = [];
  const ponto = (p, n, u, v, c) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(u, v); cor.push(c[0], c[1], c[2]); };
  return {
    // origem, eixo do comprimento, eixo da largura (com tamanho); copa: centro e raio, para a normal
    cartao(o, comp, larg, parte, copa, luz = 1) {
      const [u0, v0] = PARTE[parte]; const b = pos.length / 3; const m = 0.008;
      for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const p = o.clone().addScaledVector(comp, s).addScaledVector(larg, t - 0.5); const n = p.clone().sub(copa.c); const d = n.length() / copa.r; n.normalize(); n.y += 0.25; n.normalize();
        const l = luz * Math.min(1.15, 0.5 + 0.5 * Math.min(1.2, d) + 0.16 * n.y); ponto(p, n, u0 + m + s * (0.5 - 2 * m), v0 + m + t * (0.5 - 2 * m), [l, l, l]);
      }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    },
    tronco(a, bb, ra, rb, c = [0.5, 0.36, 0.26], lados = 6) {
      const e = bb.clone().sub(a).normalize(); const s = new THREE.Vector3(0.31, 0.2, 0.93).cross(e).normalize(); const w = e.clone().cross(s); const b = pos.length / 3; const [u0, v0] = PARTE.casca;
      for (let k = 0; k <= lados; k++) { const t = (k / lados) * Math.PI * 2; const n = s.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)); ponto(a.clone().addScaledVector(n, ra), n, u0 + 0.02 + (k / lados) * 0.46, v0 + 0.02, c); ponto(bb.clone().addScaledVector(n, rb), n, u0 + 0.02 + (k / lados) * 0.46, v0 + 0.48, c); }
      for (let k = 0; k < lados; k++) { const q = b + k * 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
    },
    fim() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.setIndex(idx); return g; },
  };
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function arvoreDeCopa(cartoes, tam) {
  const m = montador(); const r = semente(5); const c = { c: V(0, 5.6, 0), r: 3.3 };
  m.tronco(V(0, 0, 0), V(0.1, 4.2, 0), 0.42, 0.24); m.tronco(V(0.05, 2.6, 0), V(1.5, 5, 0.6), 0.2, 0.08, undefined, 4); m.tronco(V(0, 2.9, 0), V(-1.3, 5.2, -0.8), 0.2, 0.08, undefined, 4);
  for (let k = 0; k < cartoes; k++) {
    // espalha pela casca da copa (espiral de Fibonacci), virado para fora e meio torto
    const y = 1 - (2 * (k + 0.5)) / cartoes; const a = k * 2.39996; const q = Math.sqrt(1 - y * y); const d = V(Math.cos(a) * q, y, Math.sin(a) * q); const raio = k % 4 === 3 ? 0.8 : 1.75 + r() * 0.7;
    const centro = V(d.x * raio * 1.15, c.c.y + d.y * raio * 0.95, d.z * raio * 1.15); const f = d.clone().add(V(r() - 0.5, r() - 0.3, r() - 0.5).multiplyScalar(0.9)).normalize();
    const e1 = V(0.2, 1, 0.1).cross(f).normalize(); const e2 = f.clone().cross(e1); const g = r() * 6.28; const s = tam * (0.85 + r() * 0.4); const comp = e1.clone().multiplyScalar(Math.cos(g)).addScaledVector(e2, Math.sin(g)).multiplyScalar(s); const larg = e2.clone().multiplyScalar(Math.cos(g)).addScaledVector(e1, -Math.sin(g)).multiplyScalar(s);
    m.cartao(centro.addScaledVector(comp, -0.5), comp, larg, 'folhas', c);
  }
  return m.fim();
}
function pinheiro(andares, porAndar) {
  const m = montador(); const r = semente(9);
  m.tronco(V(0, 0, 0), V(0, 9.5, 0), 0.32, 0.05, [0.42, 0.29, 0.21], 5);
  for (let k = 0; k < andares; k++) {
    const t = k / (andares - 1); const y = 1.7 + t * 8.6; const comp = 3.2 * (1 - t) ** 0.8 + 0.7;
    for (let j = 0; j < porAndar; j++) { const a = (j / porAndar) * 6.283 + k * 1.1 + r() * 0.3; const e = V(Math.cos(a), -0.32 + 0.5 * t * t, Math.sin(a)).normalize(); const l = V(-Math.sin(a), 0.18 * (r() - 0.5), Math.cos(a)); m.cartao(V(0, y, 0), e.multiplyScalar(comp * (0.88 + r() * 0.24)), l.multiplyScalar(comp * 0.95), 'galho', { c: V(0, y - 1.2, 0), r: comp + 0.6 }, 0.95); }
  }
  for (const a of [0, 1.57]) m.cartao(V(0, 8.7, 0), V(0, 2.3, 0), V(Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1), 'galho', { c: V(0, 8.5, 0), r: 1.6 });
  return m.fim();
}
function coqueiro() {
  const m = montador(); const r = semente(3); const pts = [V(0, 0, 0), V(0.25, 2.6, 0), V(0.75, 5.2, 0.1), V(1.5, 7.8, 0.15)];
  for (let k = 0; k < 3; k++) m.tronco(pts[k], pts[k + 1], 0.3 - k * 0.04, 0.26 - k * 0.04, [0.62, 0.52, 0.4], 6);
  for (let k = 0; k < 11; k++) { // cada palma dobra no meio e cai na ponta
    const a = k * 2.39996; const sobe = k < 4 ? 0.75 : 0.28 - (k % 3) * 0.22; const d = V(Math.cos(a), sobe, Math.sin(a)).normalize(); const l = V(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(1.7); const comp = 3.1 + r() * 0.8;
    m.cartao(pts[3].clone(), d.clone().multiplyScalar(comp).add(V(0, -0.5, 0)), l, 'palma', { c: V(1.5, 6.4, 0.15), r: 3 }, 1.05);
    m.cartao(pts[3].clone(), d.clone().multiplyScalar(comp).add(V(0, -1.1, 0)), V(0, 1.1, 0), 'palma', { c: V(1.5, 6.4, 0.15), r: 3 }, 0.85);
  }
  return m.fim();
}

export function modelosDeArvore(guardar, u) {
  const tex = guardar(texFolhagem());
  const mat = guardar(naturalizar(pbr('#ffffff', { vertexColors: true, map: tex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.8 }), u, 'folhagem', {
    // o vento: a copa inteira balança devagar e as folhas tremem um pouco
    vertice: 'float vf = instanceMatrix[3].x * 0.05 + instanceMatrix[3].z * 0.07; float alt = max(0.0, transformed.y - 1.5); transformed.x += (sin(uTempo * 1.3 + vf) * 0.012 + sin(uTempo * 3.1 + vf * 2.0 + transformed.z) * 0.006) * alt * alt * 0.4; transformed.z += cos(uTempo * 1.1 + vf) * 0.008 * alt * alt * 0.4;',
    normal: 'normal = normalize((viewMatrix * vec4(normalize(vNormalMundo), 0.0)).xyz);',
    // folha fina: contra o sol, ela acende
    fim: 'outgoingLight += diffuseColor.rgb * uHalo * uSol * solAqui * 0.5 * pow(max(dot(normalize(vMundo - cameraPosition), uSolDir), 0.0), 4.0);',
  }));
  return {
    mat,
    copa: { perto: guardar(arvoreDeCopa(26, 2.9)), longe: guardar(arvoreDeCopa(7, 4.6)), cores: ['#7f9e52', '#6d8f48', '#94a85a', '#5f8542', '#a3a552'] },
    pinheiro: { perto: guardar(pinheiro(8, 6)), longe: guardar(pinheiro(4, 3)), cores: ['#5d8060', '#688a63', '#4f7355'] },
    coqueiro: { perto: guardar(coqueiro()), longe: guardar(coqueiro()), cores: ['#90ad58', '#9fb865', '#7fa04e'] },
  };
}
