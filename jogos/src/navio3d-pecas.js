// As peças do Rota dos Portos: o navio, os contêineres, o guindaste e o porto inteiro (cais, galpões,
// caminhões, postes, quebra-mar e farol). Tudo é montado aqui com geometria e materiais PBR.
import { THREE, textura } from './3d/base.js';
import { naturalizar, pbr } from './3d/natureza.js';
import { juntar, M, FORMAS } from './voo3d-pecas.js';
import * as mundo from './navio-mundo.js';
import { NAVIO, CAIXA, EMPRESAS, filaZ } from './navio.js';

const { caixa, cilindro, cilindro6, esfera, cone, telhado } = FORMAS;
const R90 = Math.PI / 2;
const mudar = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));

// Tinta de navio e de galpão: manchas de sal, escorridos de ferrugem e desgaste de verdade.
export const tinta = (u, nome, extra = {}, sujo = 1) => naturalizar(pbr('#ffffff', { vertexColors: true, roughness: 0.55, ...extra }), u, `tinta-${nome}`, {
  espelha: true,
  cor: `{ float lado = vMundo.x + vMundo.z; vec4 s1 = texture2D(uRuido, vec2(lado * 0.045, vMundo.y * 0.02)); vec4 s2 = texture2D(uRuido, vec2(lado * 0.21, vMundo.y * 0.035));
  float esc = smoothstep(0.56, 0.86, s1.r * 0.5 + s2.r * 0.5) * (1.0 - abs(normalize(vNormalMundo).y));
  diffuseColor.rgb *= 0.86 + 0.26 * s2.a; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.45, 0.34), esc * ${(0.55 * sujo).toFixed(2)}); }`,
  aspero: 'roughnessFactor = clamp(roughnessFactor + (texture2D(uRuido, vMundo.xy * 0.13 + vMundo.z * 0.07).r - 0.5) * 0.4, 0.2, 1.0);',
});
export const concreto = (u) => naturalizar(pbr('#ffffff', { vertexColors: true, roughness: 0.92 }), u, 'concreto', {
  decl: 'vec2 conc = vec2(0.0);',
  cor: `{ vec4 a = texture2D(uRuido, vMundo.xz * 0.013 + vMundo.y * 0.01); vec4 b = texture2D(uRuido, vMundo.xz * 0.12 + vMundo.y * 0.09); vec4 c = texture2D(uRuido, vMundo.xz * 0.7);
  float junta = 1.0 - smoothstep(0.02, 0.07, min(abs(fract(vMundo.x / 9.0) - 0.5), abs(fract(vMundo.z / 9.0) - 0.5)) * 9.0 * 0.4);
  diffuseColor.rgb *= (0.7 + 0.3 * a.r + 0.32 * b.r * 1.0 + 0.16 * (c.r - 0.5)) * (1.0 - 0.32 * junta * step(0.6, normalize(vNormalMundo).y)); diffuseColor.rgb *= mix(1.0, 0.72, smoothstep(0.62, 0.8, a.a));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.075, 0.045), smoothstep(1.4, -0.4, vMundo.y + (b.r - 0.5) * 1.6) * 0.8); conc = (b.gb - 0.5) * 0.5 + (c.gb - 0.5) * 0.4; }`,
  normal: 'normal = normalize(normal + (viewMatrix * vec4(conc.x, 0.0, conc.y, 0.0)).xyz * 0.6);',
});
const vidro = (u) => naturalizar(pbr('#16283a', { roughness: 0.12, metalness: 0.3 }), u, 'vidro-navio', { espelha: true });

// ---------- Casco ----------
// Seções ao longo do comprimento; cada faixa de cor é uma tira lisa entre duas alturas.
let L2 = NAVIO.comprimento / 2; // muda com o navio que está sendo montado
const meiaBoca = (t, y) => { // t: 0 na proa, 1 na popa; y: altura (0 = linha d'água)
  const cheio = 1 - (1 - Math.min(1, t / 0.3)) ** 2.2; const popa = 1 - 0.16 * mudar(t, 0.82, 1) ** 2; const abre = 0.7 + 0.3 * mudar(y, -3.6, 5);
  const f = t < 0.3 ? cheio * (1 - (1 - t / 0.3) * 0.55 * (1 - mudar(y, -1, 7))) : 1; return Math.max(0.02, (NAVIO.boca / 2) * f * popa * (t > 0.86 ? 0.55 + 0.45 * mudar(y, -2.5, 2) : 1) * (0.94 + 0.06 * abre));
};
const conves = (t) => 4.4 + 2.6 * (1 - mudar(t, 0, 0.2)) ** 1.4 + 0.5 * mudar(t, 0.84, 1);
function tira(y0, y1, n = 48) { // y0 e y1 são funções de t
  const pos = []; const idx = [];
  for (const lado of [-1, 1]) {
    const b = pos.length / 3;
    for (let k = 0; k <= n; k++) { const t = k / n; for (let j = 0; j <= 3; j++) { const y = y0(t) + ((y1(t) - y0(t)) * j) / 3; const z = -L2 + t * NAVIO.comprimento - (1 - t) ** 6 * mudar(y, 0, 7) * 4.5; pos.push(lado * meiaBoca(t, y), y, z); } }
    for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) { const q = b + k * 4 + j; const w = q + 4; if (lado > 0) idx.push(q, q + 1, w, w, q + 1, w + 1); else idx.push(q, w, q + 1, q + 1, w, w + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function tampa(alt, recuo = 0, n = 48) { // convés (de cima)
  const pos = []; const idx = [];
  for (let k = 0; k <= n; k++) { const t = k / n; const y = alt(t); const z = -L2 + t * NAVIO.comprimento - (1 - t) ** 6 * mudar(y, 0, 7) * 4.5; const m = Math.max(0.01, meiaBoca(t, y) - recuo); pos.push(-m, y, z, m, y, z); }
  for (let k = 0; k < n; k++) { const q = k * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function espelhoDePopa(y0, y1) { const z = L2; const p = []; const a = meiaBoca(1, y0); const m = (y0 + y1) / 2; const b = meiaBoca(1, y1); const c = meiaBoca(1, m); p.push(-a, y0, z, a, y0, z, c, m, z, -a, y0, z, c, m, z, -c, m, z, -c, m, z, c, m, z, b, y1, z, -c, m, z, b, y1, z, -b, y1, z); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }

// O casco pronto (com convés, borda falsa e popa), do tamanho do navio em uso.
export function casco(C) {
  L2 = NAVIO.comprimento / 2; const k = (v) => () => v;
  const p = [
    { geo: tira(k(-3.6), k(0.55)), cor: C.fundo }, { geo: tira(k(0.55), k(0.95)), cor: '#e9e6de' }, { geo: tira(k(0.95), conves), cor: C.casco },
    { geo: tira(conves, (t) => conves(t) + 0.95), cor: C.casco }, { geo: tira((t) => conves(t) + 0.95, (t) => conves(t) + 1.12), cor: '#f1eee6' },
    { geo: tampa(conves), cor: C.conves ?? '#7d4a3c' }, { geo: espelhoDePopa(-3.6, 0.55), cor: C.fundo }, { geo: espelhoDePopa(0.55, 0.95), cor: '#e9e6de' }, { geo: espelhoDePopa(0.95, conves(1) + 1.1), cor: C.casco },
  ];
  const dentro = tira(conves, (t) => conves(t) + 0.95); dentro.index.array.reverse(); dentro.computeVertexNormals(); p.push({ geo: dentro, matriz: M(0, 0, 0, 0, 0, 0, 0.985, 1, 0.997), cor: '#d9d5ca' }); return p;
}
// O nome do navio pintado nos dois lados da proa e na popa.
export function nomear(g, z, y = 3.3, escrito = NAVIO.nome) {
  const nome = textura(512, 96, (c) => { c.clearRect(0, 0, 512, 96); c.fillStyle = '#fff'; c.font = `800 ${escrito.length > 10 ? 46 : 78}px "Baloo 2", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(escrito.toUpperCase(), 256, 52); });
  const mn = new THREE.MeshStandardMaterial({ map: nome, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.FrontSide });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.5), mn); m.position.set(s * (NAVIO.boca / 2 - 0.02), y, z); m.rotation.y = s * R90; g.add(m); }
  const pp = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.3), mn); pp.position.set(0, 3.2, NAVIO.comprimento / 2 + 0.06); g.add(pp);
}
export function criarNavio(u) {
  L2 = NAVIO.comprimento / 2; const C = NAVIO.cores; const X = NAVIO.boca / 14; const dz = L2 - 31; // X alarga tudo com a boca; dz leva a proa e a popa para o lugar
  const g = new THREE.Group();
  const cx = (x, y, z, sx, sy, sz, cor, rx = 0, ry = 0, rz = 0) => ({ geo: caixa, matriz: M(x * X, y, z, rx, ry, rz, sx * X, sy, sz), cor });
  const tb = (x, y, z, r, h, cor, rx = 0, rz = 0, geo = cilindro6) => ({ geo, matriz: M(x * X, y, z, rx, 0, rz, r, h, r), cor });
  const p = casco(C);
  // tampas do porão com reforços, onde as caixas pousam
  for (let b = 0; b < NAVIO.fila; b++) { const z = filaZ(NAVIO, b); p.push(cx(0, 4.45, z, 11.4, 0.6, 8.2, '#4f6b52')); for (let q = -2; q <= 2; q++) p.push(cx(0, 4.72, z + q * 1.7, 11.5, 0.12, 0.18, '#3f5743')); for (const s of [-1, 1]) p.push(cx(s * 5.75, 6.2, z + 4.3, 0.3, 4, 0.3, '#c98a2b')); }
  // castelo de popa: três andares e a ponte de comando com asas
  const Z = L2 - 11; p.push(cx(0, 6.4, Z, 12, 3.6, 13, '#f3f0e8'), cx(0, 8.3, Z, 12.8, 0.25, 13.8, '#d8d3c6'), cx(0, 9.7, Z - 0.4, 10.6, 2.6, 10.6, '#f3f0e8'), cx(0, 11.1, Z - 0.4, 11.6, 0.22, 11.6, '#d8d3c6'), cx(0, 12.4, Z - 1.2, 10, 2.5, 8.4, '#f3f0e8'), cx(0, 13.75, Z - 1.4, 14.4, 0.25, 9, '#d8d3c6'), cx(0, 15.1, Z - 2.2, 10.4, 2.6, 5.8, '#fbf9f3'), cx(0, 16.5, Z - 2.2, 11.4, 0.28, 6.9, '#c9382c'));
  for (const s of [-1, 1]) {
    p.push(cx(s * 6.6, 14.4, Z - 3.4, 1.4, 1.1, 3, '#fbf9f3'));
    // baleeiras laranja nos turcos
    p.push({ geo: esfera, matriz: M(s * 6.4 * X, 10.2, Z + 2.6, 0, 0, 0, 1.05, 0.95, 2.9), cor: '#f07a22' }, cx(s * 6.4, 10.75, Z + 2.6, 1.3, 0.5, 3.4, '#f7a35c'), tb(s * 6.1, 9.8, Z + 0.4, 0.13, 3, '#e9e6de'), tb(s * 6.1, 9.8, Z + 4.8, 0.13, 3, '#e9e6de'));
    for (let q = 0; q < 14; q++) p.push(tb(s * 6.3, 8.9, Z - 6.6 + q * 1.02, 0.045, 1.1, '#f7f5ee')); p.push(tb(s * 6.3, 9.45, Z, 0.05, 13.4, '#f7f5ee', R90), tb(s * 6.3, 9.05, Z, 0.04, 13.4, '#f7f5ee', R90));
    p.push(tb(s * 4.6, 7.6, -27 - dz, 0.28, 0.9, '#2b2f36'), tb(s * 2.4, conves(0.08) + 0.4, -25.8 - dz, 0.55, 1.2, '#3a4149', 0, R90), cx(s * 5.2, 2.6, -27.2 - dz, 0.7, 1.3, 1.1, '#2b2f36', 0, s * 0.45));
  }
  // chaminé, mastros, radar, guincho e bandeira
  p.push({ geo: cilindro, matriz: M(0, 13.6, Z + 4, 0.08, 0, 0, 1.75, 5, 2.2), cor: C.chamine }, { geo: cilindro, matriz: M(0, 15.7, Z + 4.17, 0.08, 0, 0, 1.8, 0.9, 2.25), cor: C.faixa }, { geo: cilindro, matriz: M(0, 14.2, Z + 4.05, 0.08, 0, 0, 1.79, 0.7, 2.24), cor: '#fbf9f3' }, tb(-0.5, 16.6, Z + 4.2, 0.35, 1.2, '#22262c'), tb(0.6, 16.5, Z + 4.4, 0.28, 1, '#22262c'));
  p.push(tb(0, 19.4, Z - 1.6, 0.16, 5.6, '#e9e6de'), tb(0, 20.2, Z - 1.6, 0.09, 4, '#e9e6de', 0, R90), tb(0, 11, -27.6 - dz, 0.18, 9, '#e9e6de'), tb(0, 12.6, -27.6 - dz, 0.09, 2.6, '#e9e6de', 0, R90), cx(0, 5.6, -24.8 - dz, 4.6, 0.9, 1.6, '#4a5560'), tb(0, 7.5, 30.4 + dz, 0.08, 4.4, '#e9e6de'));
  for (const [cor, y, h] of [['#2f9d6a', 8.95, 0.8], ['#ffd34d', 8.95, 0.42]]) p.push(cx(0, y, 31.4 + dz, 0.06, h, h === 0.8 ? 1.9 : 0.9, cor));
  const corpo = new THREE.Mesh(juntar(p), tinta(u, 'navio')); g.add(corpo);
  const jan = []; const J = (x, y, z, sx, sy, sz) => jan.push(cx(x, y, z, sx, sy, sz, '#fff'));
  for (let q = -3; q <= 3; q++) J(q * 1.42, 15.35, Z - 5.12, 1.2, 1.15, 0.08); for (const s of [-1, 1]) { for (let q = 0; q < 4; q++) J(s * 5.22, 15.35, Z - 4.4 + q * 1.4, 0.08, 1.1, 1.15); for (let q = 0; q < 6; q++) J(s * 6.02, 6.9, Z - 5 + q * 2, 0.06, 0.85, 0.85); for (let q = 0; q < 4; q++) { J(s * 5.32, 9.9, Z - 4.2 + q * 2.4, 0.06, 0.9, 1); J(s * 5.02, 12.6, Z - 4 + q * 2, 0.06, 0.9, 1); } }
  for (let q = -2; q <= 2; q++) { J(q * 1.9, 9.9, Z - 5.73, 1, 0.9, 0.06); J(q * 1.8, 12.6, Z - 5.43, 1, 0.9, 0.06); }
  const janelas = new THREE.Mesh(juntar(jan), vidro(u)); g.add(janelas);
  const radar = new THREE.Mesh(juntar([cx(0, 0, 0, 3.4, 0.35, 0.35, '#fbf9f3'), tb(0, -0.4, 0, 0.2, 0.7, '#4a5560')]), corpo.material); radar.position.set(0, 21, Z - 1.6); g.add(radar);
  // nome na proa e na popa
  nomear(g, -8);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; } });
  g.rotation.order = 'YXZ';
  g.userData = { radar, janelas, luzes: [['#ff3b3b', -7.2 * X, 15.6, Z - 3], ['#34d058', 7.2 * X, 15.6, Z - 3], ['#fff6da', 0, 22.6, Z - 1.6], ['#fff6da', 0, 15.6, -27.6 - dz], ['#ffe2a0', 0, 9, L2 - 1]], ponte: [0, 16.2, Z - 5.6], chamine: [0, 17.6, Z + 4.4] };
  return g;
}

// ---------- Contêineres ----------
// Chapa ondulada, moldura, travas e portas; a cor vem da instância.
export function criarCaixas(u, max) {
  const t = textura(256, 128, (c) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 128);
    for (let x = 0; x < 256; x += 10) { const g = c.createLinearGradient(x, 0, x + 10, 0); g.addColorStop(0, '#8e8e8e'); g.addColorStop(0.3, '#fff'); g.addColorStop(0.6, '#f2f2f2'); g.addColorStop(1, '#9a9a9a'); c.fillStyle = g; c.fillRect(x, 0, 10, 128); }
    c.fillStyle = '#c9c9c9'; c.fillRect(0, 0, 256, 7); c.fillRect(0, 121, 256, 7); c.fillRect(0, 0, 6, 128); c.fillRect(250, 0, 6, 128); c.fillStyle = 'rgba(255,255,255,.95)'; c.fillRect(150, 30, 74, 26); c.fillStyle = 'rgba(70,70,70,.8)'; for (let k = 0; k < 8; k++) c.fillRect(156 + k * 8, 38, 5, 10);
  });
  const m = naturalizar(pbr('#ffffff', { map: t, roughness: 0.6 }), u, 'caixa-navio', { cor: '{ vec4 r1 = texture2D(uRuido, vec2((vMundo.x + vMundo.z) * 0.09, vMundo.y * 0.05)); diffuseColor.rgb *= 0.85 + 0.3 * r1.a; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.075, 0.035), smoothstep(0.68, 0.9, r1.r) * 0.55); }' });
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(CAIXA.larg, CAIXA.alto, CAIXA.comp), m, max); im.castShadow = true; im.receiveShadow = true; im.count = 0; im.frustumCulled = false; im.setColorAt(0, new THREE.Color('#fff')); return im;
}
export const CORES_CAIXA = ['#c9402f', '#2b6cb5', '#d9952a', '#2c8c5e', '#d8d3c5', '#6f4aa3', '#3d8f9c'];

// ---------- Guindaste ----------
export function criarGuindaste(u) {
  const g = new THREE.Group(); const am = '#e8a31f'; const p = []; const v = (x, y, z, sx, sy, sz, cor = am, rx = 0, rz = 0) => p.push({ geo: caixa, matriz: M(x, y, z, rx, 0, rz, sx, sy, sz), cor });
  // pernas sobre o cais (f de -20 a -5) e a lança por cima do navio
  for (const a of [-9, 9]) { for (const f of [-20, -4]) { v(f, 15, a, 1.3, 30, 1.3); v(f, 0.9, a, 2.6, 1.6, 4.4, '#3a4149'); for (const q of [-1.3, 1.3]) p.push({ geo: cilindro, matriz: M(f, 0.5, a + q, R90, 0, 0, 0.55, 1, 0.55), cor: '#1d2126' }); } v(-12, 10, a, 16, 1.1, 1.1); v(-12, 29.6, a, 16, 1.4, 1.4); v(-12, 20, a, 25, 0.7, 0.7, am, 0, 0.9); }
  for (const f of [-20, -4]) { v(f, 10, 0, 1.1, 1.1, 18); v(f, 29.6, 0, 1.3, 1.3, 18); v(f, 20, 0, 0.7, 0.7, 25.5, am, 0.86); }
  for (const a of [-2, 2]) { v(4, 31.2, a, 66, 1.5, 0.8); for (let k = 0; k < 15; k++) v(-26 + k * 4.3, 32.9, a, 0.22, 3.4, 0.22, am, 0, k % 2 ? 0.7 : -0.7); v(4, 34.3, a, 62, 0.4, 0.4); }
  for (let k = 0; k < 9; k++) v(-28 + k * 8, 31.2, 0, 0.5, 0.8, 4);
  v(-4, 39, -2, 1, 16, 1); v(-4, 39, 2, 1, 16, 1); v(-4, 46.6, 0, 1.6, 1.2, 5); for (const a of [-2, 2]) { v(12.5, 40.6, a, 36, 0.3, 0.3, '#5b636d', 0, -0.36); v(-15, 40.6, a, 25, 0.3, 0.3, '#5b636d', 0, 0.52); }
  v(-20, 34.6, 0, 9, 5, 6.4, '#f3f0e8'); v(-20, 37.3, 0, 9.6, 0.4, 7, '#c9382c');
  const m = tinta(u, 'guindaste', {}, 0.7); g.add(new THREE.Mesh(juntar(p), m));
  const carro = new THREE.Mesh(juntar([{ geo: caixa, matriz: M(0, 30, 0, 0, 0, 0, 4.4, 1, 5), cor: '#c9382c' }, { geo: caixa, matriz: M(-3.4, 28.2, 2.2, 0, 0, 0, 2.4, 2.6, 2.4), cor: '#f3f0e8' }, { geo: caixa, matriz: M(-2.6, 28, 2.2, 0, 0, 0, 1.2, 1.5, 2.1), cor: '#20384d' }]), m); g.add(carro);
  const garra = new THREE.Mesh(juntar([{ geo: caixa, matriz: M(0, 0.45, 0, 0, 0, 0, 2.6, 0.5, 7.6), cor: am }, { geo: caixa, matriz: M(0, 1, 0, 0, 0, 0, 1.6, 0.8, 2.4), cor: '#3a4149' }, ...[-3.7, 3.7].map((z) => ({ geo: caixa, matriz: M(0, 0.3, z, 0, 0, 0, 3.2, 0.5, 0.5), cor: '#3a4149' }))]), m); g.add(garra);
  const cabos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 5), pbr('#23272d', { metalness: 0.6, roughness: 0.5 }), 4); cabos.frustumCulled = false; g.add(cabos);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // posição da garra: f para fora do cais e y; `a` move o guindaste inteiro no trilho
  function por({ f, y, a }, balanco = 0) {
    g.position.z = a; carro.position.x = f; garra.position.set(f + balanco, y - mundo.CAIS.alto, 0);
    for (let k = 0; k < 4; k++) { const dx = k < 2 ? -0.9 : 0.9; const dz = k % 2 ? 1.6 : -1.6; const topo = 29.6; const base = y - mundo.CAIS.alto + 1.2; const h = Math.max(0.1, topo - base); cabos.setMatrixAt(k, M(f + dx + balanco / 2, base + h / 2, dz, 0, 0, Math.atan2(-balanco, h) * -1, 1, h, 1)); }
    cabos.instanceMatrix.needsUpdate = true;
  }
  por({ f: -12, y: 24, a: 0 });
  return { grupo: g, por };
}

// ---------- O porto ----------
const PAREDE = ['#f0dcc0', '#e8c9a8', '#dfe3e0', '#f2e6b8', '#d9b8a8', '#c8d8de'];
export function montarPorto(P, { guardar, u }) {
  const g = new THREE.Group(); g.position.set(P.x, mundo.CAIS.alto, P.z); if (P.s < 0) g.rotation.y = Math.PI; // eixos locais: x = f (mar), z = a
  const C = mundo.CAIS; const chao = []; const p = []; const vid = []; const luzes = []; const r = mundo.semente(P.x | 0);
  const cx = (lista, x, y, z, sx, sy, sz, cor, ry = 0, rz = 0, rx = 0) => lista.push({ geo: caixa, matriz: M(x, y, z, rx, ry, rz, sx, sy, sz), cor });
  const cl = (x, y, z, ra, h, cor, geo = cilindro, rx = 0, rz = 0) => p.push({ geo, matriz: M(x, y, z, rx, 0, rz, ra, h, ra), cor });
  // laje do cais, muro com pneus, cabeços e a faixa amarela
  cx(chao, -28, -9, 0, 56, 18, C.meio * 2, '#b9b6ad'); cx(chao, -C.fundo / 2 - 10, -0.42, 0, C.fundo - 20, 0.9, C.meio * 2 - 6, '#a5a39c'); cx(chao, -0.6, 0.12, 0, 1.2, 0.26, C.meio * 2, '#e0b32a');
  for (const f of [-4, -20]) cx(p, f, 0.04, 0, 0.3, 0.14, 330, '#5d646c');
  for (let a = -C.meio + 8; a < C.meio; a += 13) { p.push({ geo: new THREE.TorusGeometry(1.05, 0.42, 7, 14), matriz: M(0.4, -1.5, a, 0, R90), cor: '#1b1d20' }); if (((a + 222) / 13) % 2 < 1) { cl(-1.9, 0.6, a, 0.42, 1.1, '#2b3037'); cl(-1.9, 1.15, a, 0.66, 0.3, '#2b3037'); } }
  // galpões das empresas: chapa ondulada, telhado, portões, lanternim e a placa
  EMPRESAS.forEach((e, k) => {
    const a = -159 + k * 106; const f = -122; const L = 74; const H = 15; const Pf = 46;
    cx(p, f, H / 2, a, Pf, H, L, e.cor); p.push({ geo: telhado, matriz: M(f, H, a, 0, R90, 0, L + 3, 8, Pf + 3), cor: '#9aa2a8' }); cx(p, f, H + 7.8, a, 5, 1.8, L - 14, '#7f888f'); cx(p, f, 0.7, a, Pf + 0.5, 1.5, L + 0.5, '#8b8d8a');
    for (let q = 0; q <= 36; q++) cx(p, f + Pf / 2 + 0.12, H / 2, a - L / 2 + (q * L) / 36, 0.22, H, 0.5, e.cor);
    for (const q of [-22, 0, 22]) { cx(p, f + Pf / 2 + 0.2, 4.4, a + q, 0.5, 8.8, 11, '#d7d9d6'); for (let w = 0; w < 7; w++) cx(p, f + Pf / 2 + 0.5, 0.9 + w * 1.25, a + q, 0.12, 0.1, 10.6, '#9ea3a4'); cx(p, f + Pf / 2 + 1.6, 9.4, a + q, 3, 0.25, 12.4, '#5b636d'); luzes.push([f + Pf / 2 + 2, 9, a + q, '#ffd9a0']); }
    const tx = guardar(textura(768, 128, (c) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, 768, 128); c.fillStyle = e.cor; c.fillRect(0, 0, 768, 9); c.fillRect(0, 119, 768, 9); c.fillStyle = '#26313f'; c.font = '800 84px "Baloo 2", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${e.icone} ${e.nome}`, 384, 68, 730); }));
    const placa = new THREE.Mesh(guardar(new THREE.PlaneGeometry(36, 6)), guardar(new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 }))); placa.position.set(f + Pf / 2 + 0.7, 12.6, a); placa.rotation.y = R90; g.add(placa);
  });
  // prédio da administração com torre de controle do porto
  cx(p, -66, 6, 196, 22, 12, 26, '#e9e4d8'); cx(p, -66, 12.3, 196, 23, 0.7, 27, '#8a8f95'); cx(p, -66, 18, 196, 8, 12, 8, '#e9e4d8'); cx(p, -66, 27.8, 196, 13.5, 0.6, 13.5, '#c9382c'); cx(vid, -66, 25.6, 196, 11.5, 3.6, 11.5, '#fff'); for (let y = 3; y < 11; y += 3.6) for (let q = -4; q <= 4; q++) cx(vid, -54.95, y, 196 + q * 2.7, 0.12, 1.7, 1.7, '#fff'); luzes.push([-54, 9, 196, '#ffe7b0'], [-66, 29.5, 196, '#ff5a4a']);
  // postes altos de luz
  for (let a = -200; a <= 200; a += 80) for (const f of [-32, -84]) { cl(f, 9, a, 0.22, 18, '#8b939a', cilindro6); cx(p, f, 18, a, 3.6, 0.3, 0.8, '#5b636d'); luzes.push([f, 17.6, a, '#fff0c8']); }
  // caminhões, empilhadeiras e trabalhadores (de capacete)
  const roda = (x, z, q = 0.62) => cl(x, q, z, q, 0.5, '#17191c', cilindro, 0, R90);
  const caminhao = (f, a, cor, carreta = true) => { cx(p, f, 2, a + 6.6, 2.9, 2.9, 2.7, cor); cx(vid, f, 2.7, a + 8, 2.6, 1, 0.12, '#fff'); cx(p, f, 1.15, a, 2.7, 0.4, 12, '#3a4149'); if (carreta) cx(p, f, 3, a - 1, 3, 3.1, 9.6, CORES_CAIXA[Math.floor(r() * 7)]); for (const z of [6.8, 1, -2.6, -4.6]) for (const s of [-1.2, 1.2]) roda(f + s, a + z); };
  caminhao(-40, -70, '#e9e6de'); caminhao(-47, 40, '#c9382c'); caminhao(-40, 118, '#2b6cb5'); caminhao(-54, -150, '#d9952a', false);
  for (const [f, a] of [[-60, -26], [-74, 74], [-28, 60]]) { cx(p, f, 1.3, a, 1.7, 1.2, 2.8, '#e8a31f'); cx(p, f, 2.9, a - 0.3, 1.6, 0.15, 1.8, '#2b3037'); for (const s of [-0.7, 0.7]) { cx(p, f + s, 2.2, a + 1.6, 0.16, 4, 0.2, '#3a4149'); cx(p, f + s * 0.7, 0.4, a + 2.6, 0.22, 0.12, 2, '#3a4149'); roda(f + s, a + 1, 0.45); roda(f + s, a - 1, 0.45); cx(p, f + s, 2.2, a + 0.4, 0.1, 1.4, 0.1, '#2b3037'); } }
  for (let k = 0; k < 14; k++) { const f = -8 - r() * 60; const a = (r() - 0.5) * 300; cx(p, f, 0.45, a, 0.5, 0.9, 0.32, '#2c3a52'); cx(p, f, 1.25, a, 0.62, 0.8, 0.4, k % 3 ? '#f07a22' : '#d8e04a'); p.push({ geo: esfera, matriz: M(f, 1.86, a, 0, 0, 0, 0.2, 0.22, 0.2), cor: ['#8a5a3c', '#e0ac84', '#5f3d28'][k % 3] }, { geo: esfera, matriz: M(f, 1.97, a, 0, 0, 0, 0.25, 0.17, 0.27), cor: k % 2 ? '#ffffff' : '#ffd34d' }); }
  // quebra-mar de pedras com o farol na ponta
  const Q = mundo.MOLHE; const comp = Q.f1 - Q.f0; const meio = (Q.f1 + Q.f0) / 2; cx(chao, meio, -7, Q.a, comp, 14.6, 9, '#a8a59c');
  const pedras = new THREE.InstancedMesh(guardar(new THREE.DodecahedronGeometry(1, 0)), guardar(concreto(u)), 420); const co = new THREE.Color(); pedras.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pedras.geometry.attributes.position.count * 3).fill(1), 3));
  for (let k = 0; k < 420; k++) { const s = k % 2 ? 1 : -1; const q = r(); const e = 1.8 + r() * 2; const ponta = k > 385; const an = r() * Math.PI - R90; pedras.setMatrixAt(k, M(ponta ? Q.f1 + Math.cos(an) * (4 + q * 6) : Q.f0 + r() * comp, -1 - q * 5.5 + (1 - q) * 0.9, ponta ? Q.a + Math.sin(an) * (4 + q * 6) : Q.a + s * (4.6 + q * 6), r() * 6, r() * 6, r() * 6, e, e * 0.8, e)); pedras.setColorAt(k, co.set('#7d776e').multiplyScalar(0.7 + r() * 0.5)); }
  pedras.castShadow = pedras.receiveShadow = true; pedras.frustumCulled = false; g.add(pedras);
  const F = Q.f1 - 6; for (let k = 0; k < 6; k++) p.push({ geo: new THREE.CylinderGeometry(3.4 - (k + 1) * 0.2, 3.4 - k * 0.2, 4, 18), matriz: M(F, 2.4 + k * 4, Q.a), cor: k % 2 ? '#fbf9f3' : '#c9382c' }); cl(F, 26.6, Q.a, 3.1, 0.5, '#3a4149'); cl(F, 28.4, Q.a, 0.9, 3.2, '#fff3c0'); p.push({ geo: cone, matriz: M(F, 31.3, Q.a, 0, 0, 0, 2.6, 2.6, 2.6), cor: '#c9382c' }); for (let k = 0; k < 8; k++) cl(F + Math.cos(k * 0.785) * 2, 28.4, Q.a + Math.sin(k * 0.785) * 2, 0.09, 3.2, '#3a4149', cilindro6);
  g.add(new THREE.Mesh(guardar(juntar(chao)), guardar(concreto(u))), new THREE.Mesh(guardar(juntar(p)), guardar(tinta(u, 'porto', {}, 0.6))));
  const janelas = new THREE.Mesh(guardar(juntar(vid)), guardar(vidro(u))); g.add(janelas);
  // pilhas de contêineres no pátio
  const pilha = criarCaixas(u, 230); guardar(pilha.geometry); guardar(pilha.material); let n = 0;
  for (let b = 0; b < 12; b++) for (let c = 0; c < 5; c++) { const alt = Math.floor(r() * 4.2); const a = -196 + b * 32.5 + (b > 5 ? 8 : 0); for (let h = 0; h < alt && n < 230; h++) { pilha.setMatrixAt(n, M(-62 - c * 3.6, CAIXA.alto * (h + 0.5) + 0.05, a)); pilha.setColorAt(n, co.set(CORES_CAIXA[Math.floor(r() * 7)])); n++; } }
  pilha.count = n; g.add(pilha);
  const gu = criarGuindaste(u); g.add(gu.grupo); const parado = criarGuindaste(u); parado.por({ f: -12, y: 26, a: 128 }); g.add(parado.grupo);
  g.traverse((o) => { if (o.isMesh) { if (o.geometry !== pedras.geometry) o.castShadow = true; o.receiveShadow = true; } });
  const w = (f, y, a) => { const q = mundo.doPorto(P, f, a); return [q.x, y + C.alto, q.z]; };
  return { grupo: g, guindaste: gu, janelas, farol: w(F, 28.4, Q.a), luzes: luzes.map(([f, y, a, cor]) => [...w(f, y, a), cor]) };
}
export function montarVila({ guardar, u }) {
  const p = []; const v = []; const luzes = [];
  for (const c of mundo.casas()) {
    const b = M(c.x, c.y, c.z, 0, c.giro); const em = (m) => b.clone().multiply(m);
    p.push({ geo: caixa, matriz: em(M(0, c.alto / 2 - 1, 0, 0, 0, 0, c.larg, c.alto + 2, c.fundo)), cor: PAREDE[c.cor] }, { geo: telhado, matriz: em(M(0, c.alto, 0, 0, 0, 0, c.larg + 1.2, 2.8, c.fundo + 1.4)), cor: c.cor % 2 ? '#a8492f' : '#8f3f2c' }, { geo: caixa, matriz: em(M(c.larg * 0.28, c.alto + 2.2, 0, 0, 0, 0, 0.9, 2.2, 0.9)), cor: '#b9a08c' });
    for (const s of [-1, 1]) for (const q of [-0.28, 0.28]) for (let y = 1.7; y < c.alto - 0.6; y += 2.8) v.push({ geo: caixa, matriz: em(M(q * c.larg, y, (s * c.fundo) / 2, 0, 0, 0, 1.3, 1.3, 0.14)), cor: '#fff' }); for (const s of [-1, 1]) v.push({ geo: caixa, matriz: em(M((s * c.larg) / 2, 1.8, 0, 0, 0, 0, 0.14, 1.3, 1.4)), cor: '#fff' });
    luzes.push([c.x, c.y + 3, c.z, '#ffd27a']);
  }
  const g = new THREE.Group(); g.add(new THREE.Mesh(guardar(juntar(p)), guardar(tinta(u, 'vila', { roughness: 0.85 }, 0.4)))); const j = new THREE.Mesh(guardar(juntar(v)), guardar(vidro(u))); g.add(j);
  return { grupo: g, janelas: j, luzes };
}
export function criarBoia(u, cor) {
  const m = new THREE.Mesh(juntar([{ geo: cilindro, matriz: M(0, 0.4, 0, 0, 0, 0, 2.1, 1.8, 2.1), cor }, { geo: cilindro, matriz: M(0, 1.4, 0, 0, 0, 0, 2.2, 0.3, 2.2), cor: '#f3f0e8' }, ...[0, 1, 2, 3].map((k) => ({ geo: cilindro6, matriz: M(Math.cos(k * 1.57) * 0.95, 3.2, Math.sin(k * 1.57) * 0.95, Math.sin(k * 1.57) * -0.2, 0, Math.cos(k * 1.57) * 0.2, 0.12, 3.6, 0.12), cor })), { geo: cone, matriz: M(0, 5.7, 0, 0, 0, 0, 0.8, 1.4, 0.8), cor }]), tinta(u, 'navio')); m.castShadow = true; return m;
}

// O farol grande da Ilha do Farol: torre listrada, varanda, sala da luz e a casinha do faroleiro.
export function criarFarol(u, alto) {
  const p = []; const n = 7; const h = alto / n; for (let k = 0; k < n; k++) p.push({ geo: new THREE.CylinderGeometry(6.4 - (k + 1) * 0.42, 6.4 - k * 0.42, h, 22), matriz: M(0, h * (k + 0.5), 0), cor: k % 2 ? '#c9382c' : '#fbf9f3' });
  const cil = (x, y, z, r, a, cor) => p.push({ geo: cilindro, matriz: M(x, y, z, 0, 0, 0, r, a, r), cor }); cil(0, alto + 0.3, 0, 5, 0.7, '#3a4149'); cil(0, alto + 3, 0, 2, 5, '#fff3c0'); for (let k = 0; k < 10; k++) cil(Math.cos(k * 0.628) * 3.2, alto + 3, Math.sin(k * 0.628) * 3.2, 0.14, 5, '#3a4149');
  p.push({ geo: cone, matriz: M(0, alto + 7.4, 0, 0, 0, 0, 4.4, 4, 4.4), cor: '#c9382c' }, { geo: caixa, matriz: M(13, 3, 0, 0, 0, 0, 12, 8, 9), cor: '#fbf9f3' }, { geo: caixa, matriz: M(13, 7.4, 0, 0, 0, 0, 13.4, 1, 10.4), cor: '#a8492f' }, { geo: caixa, matriz: M(13, 1.6, 4.55, 0, 0, 0, 1.6, 3.6, 0.2), cor: '#2f5c7d' }, { geo: caixa, matriz: M(9.5, 3, 4.55, 0, 0, 0, 1.8, 1.8, 0.2), cor: '#33506e' }, { geo: caixa, matriz: M(16.5, 3, 4.55, 0, 0, 0, 1.8, 1.8, 0.2), cor: '#33506e' });
  return new THREE.Mesh(juntar(p), tinta(u, 'farolao', {}, 0.6));
}
