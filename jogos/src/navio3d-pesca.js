// As peças 3D da Temporada do Caranguejo: o barco de pesca, os covos com rede, as boias, o cabo, os
// caranguejos dentro do covo, o gelo que boia e a neve.
import { THREE, textura } from './3d/base.js';
import { naturalizar, pbr } from './3d/natureza.js';
import { juntar, M, FORMAS, texLuz } from './voo3d-pecas.js';
import * as mundo from './navio-mundo.js';
import { NAVIO } from './navio.js';
import { casco, nomear, tinta } from './navio3d-pecas.js';
import { GELO, COVOS as BASE, MAIS_COVOS, LOTACAO } from './pesca.js';

const { caixa, cilindro, cilindro6, esfera } = FORMAS; const R90 = Math.PI / 2; const V3 = THREE.Vector3;
const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const CONVES = 4.45; // altura do convés
const RAMPA = { x: 4.3, y: 6.5, z: 1.5 }; // onde o covo fica antes de cair (a boreste)
const MESA = { x: -0.9, y: 7.2, z: 1.5 };
// lugares dos covos no convés, de cima da pilha para baixo (o último a ser guardado é o primeiro a sair)
const COVOS = BASE + MAIS_COVOS; const PILHA = []; for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) for (let x = 0; x < 2; x++) PILHA.push([-2.5 + x * 3.1, CONVES + 0.75 + y * 1.35, 8 + z * 3.1]);

export function criarPesqueiro(u, C = NAVIO.cores, nome = NAVIO.nome) {
  const g = new THREE.Group(); const L2 = NAVIO.comprimento / 2;
  const cx = (x, y, z, sx, sy, sz, cor, rx = 0, ry = 0, rz = 0) => ({ geo: caixa, matriz: M(x, y, z, rx, ry, rz, sx, sy, sz), cor });
  const tb = (x, y, z, r, h, cor, rx = 0, rz = 0, geo = cilindro6) => ({ geo, matriz: M(x, y, z, rx, 0, rz, r, h, r), cor });
  const p = casco({ ...C, conves: '#8a7a66' });
  // casa de comando na proa: dois andares e a ponte com janelas em volta
  const Z = -9.5; p.push(cx(0, 6.4, Z, 8, 3.9, 9.4, '#f5f2ea'), cx(0, 5.2, Z, 8.05, 0.35, 9.45, C.casco), cx(0, 8.45, Z, 8.8, 0.24, 10.2, '#d8d3c6'), cx(0, 9.9, Z + 0.3, 7, 2.7, 6.8, '#fbf9f3'), cx(0, 11.4, Z + 0.1, 8, 0.28, 8.2, C.casco), cx(0, 11.75, Z + 0.1, 5, 0.45, 5, '#f5f2ea'));
  for (const s of [-1, 1]) { for (let q = 0; q < 9; q++) p.push(tb(s * 4.25, 9.05, Z - 4.8 + q * 1.2, 0.045, 1.1, '#f7f5ee')); p.push(tb(s * 4.25, 9.6, Z, 0.055, 9.8, '#f7f5ee', R90), tb(s * 3.1, 11.95, Z + 3.2, 0.42, 1, '#f07a22', R90)); }
  // chaminés, mastro com luzes de pesca e antenas
  p.push({ geo: cilindro, matriz: M(-2.5, 11.4, Z + 4.4, 0, 0, 0, 0.55, 6, 0.55), cor: '#e9e6de' }, tb(-2.5, 14.6, Z + 4.4, 0.42, 0.8, '#22262c'), { geo: cilindro, matriz: M(2.5, 11.4, Z + 4.4, 0, 0, 0, 0.55, 6, 0.55), cor: '#e9e6de' }, tb(2.5, 14.6, Z + 4.4, 0.42, 0.8, '#22262c'), tb(0, 15.2, Z + 1.4, 0.15, 7, '#e9e6de'), tb(0, 16, Z + 1.4, 0.09, 6, '#e9e6de', 0, R90), tb(-1.6, 14.4, Z - 1.5, 0.05, 5, '#e9e6de'), tb(1.9, 14, Z - 1.5, 0.05, 4.2, '#e9e6de'));
  // guindaste do convés: coluna e lança que alcança o mar
  p.push(tb(-3.7, 8.6, 4.6, 0.42, 8.4, '#e8a31f', 0, 0, cilindro), tb(-3.7, 5, 4.6, 0.75, 1.1, '#4a5560', 0, 0, cilindro));
  const de = new V3(-3.7, 12.6, 4.6); const ate = new V3(7.4, 14.6, 1.5); const dir = ate.clone().sub(de); const barra = new THREE.Matrix4().compose(de.clone().addScaledVector(dir, 0.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dir.clone().normalize()), new V3(0.26, dir.length(), 0.26)); p.push({ geo: cilindro, matriz: barra, cor: '#e8a31f' }, { geo: esfera, matriz: M(7.4, 14.5, 1.5, 0, 0, 0, 0.45, 0.45, 0.45), cor: '#33404d' });
  // rampa de lançar, guincho da boia, mesa de separar e a tampa do tanque
  p.push(cx(RAMPA.x, 5.6, RAMPA.z, 2.7, 0.2, 3.1, '#6b7885'), cx(RAMPA.x - 1.1, 5, RAMPA.z - 1.3, 0.2, 1.2, 0.2, '#4a5560'), cx(RAMPA.x - 1.1, 5, RAMPA.z + 1.3, 0.2, 1.2, 0.2, '#4a5560'), { geo: cilindro, matriz: M(4.5, 6.6, -2, 0, 0, R90, 0.8, 0.35, 0.8), cor: '#e8a31f' }, cx(4.5, 5.4, -2, 0.7, 2, 0.7, '#4a5560'));
  p.push(cx(MESA.x, 5.75, MESA.z, 3.4, 0.16, 3, '#cfd6db'), ...[-1, 1].flatMap((s) => [cx(MESA.x + s * 1.65, 5.98, MESA.z, 0.12, 0.4, 3, '#aab4bb'), cx(MESA.x + s * 1.4, 5.1, MESA.z - 1.2, 0.16, 1.2, 0.16, '#7d8890'), cx(MESA.x + s * 1.4, 5.1, MESA.z + 1.2, 0.16, 1.2, 0.16, '#7d8890')]), cx(-0.5, 4.75, -2.6, 3.4, 0.5, 2.2, '#4f6b52'), cx(-0.5, 5.05, -2.6, 2.9, 0.12, 1.7, '#3f5743'));
  for (let q = 0; q < 6; q++) p.push({ geo: esfera, matriz: M(-4.3, 5.2 + (q % 2) * 0.6, -3 + q * 0.75, 0, 0, 0, 0.42, 0.46, 0.42), cor: q % 2 ? '#ff7a2a' : '#f25c86' });
  for (const s of [-1, 1]) p.push(tb(s * 1.6, 7, -L2 + 3.4, 0.3, 1.2, '#3a4149', 0, R90)); p.push(cx(0, 7.4, -L2 + 4.4, 2.4, 0.7, 1.2, '#4a5560'), tb(0, 7.6, L2 - 0.6, 0.07, 4.6, '#e9e6de'));
  for (const [cor, y, h] of [['#2f9d6a', 9.2, 0.8], ['#ffd34d', 9.2, 0.42]]) p.push(cx(0, y, L2 + 0.35, 0.06, h, h === 0.8 ? 1.8 : 0.9, cor));
  const corpo = new THREE.Mesh(juntar(p), tinta(u, 'navio')); g.add(corpo);
  const jan = []; const J = (x, y, z, sx, sy, sz) => jan.push(cx(x, y, z, sx, sy, sz, '#fff'));
  for (let q = -2; q <= 2; q++) { J(q * 1.34, 10.3, Z - 3.13, 1.16, 1.15, 0.08); J(q * 1.34, 10.3, Z + 3.73, 1.16, 1, 0.08); } for (const s of [-1, 1]) { for (let q = 0; q < 4; q++) J(s * 3.52, 10.3, Z - 2.1 + q * 1.6, 0.08, 1.15, 1.35); for (let q = 0; q < 4; q++) J(s * 4.03, 7, Z - 3.3 + q * 2.1, 0.06, 0.8, 0.8); }
  const janelas = new THREE.Mesh(juntar(jan), naturalizar(pbr('#16283a', { roughness: 0.12, metalness: 0.3 }), u, 'vidro-navio', { espelha: true })); g.add(janelas);
  const radar = new THREE.Mesh(juntar([cx(0, 0, 0, 2.6, 0.3, 0.3, '#fbf9f3'), tb(0, -0.4, 0, 0.16, 0.7, '#4a5560')]), corpo.material); radar.position.set(0, 12.8, Z - 0.8); g.add(radar);
  nomear(g, -9, 3, nome); g.traverse((o) => { if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; } }); g.rotation.order = 'YXZ';
  g.userData = { radar, janelas, casa: Z, luzes: [['#ff3b3b', -4.4, 11.4, Z - 2], ['#34d058', 4.4, 11.4, Z - 2], ['#fff6da', 0, 18.8, Z + 1.4], ['#ffe9b8', -2.8, 16, Z + 1.6], ['#ffe9b8', 2.8, 16, Z + 1.6], ['#ffe2a0', 0, 9.6, L2 - 0.6]], ponte: [0, 10.9, Z - 3.4], proa: [0, 9.6, 5 - L2], chamine: [2.5, 15.2, Z + 4.4] };
  return g;
}

// Covo: armação de ferro de verdade, com rede e a boca por onde o caranguejo entra.
function geoDoCovo() {
  const p = []; const a = 1.28; const h = 0.55; const b = (x, y, z, sx, sy, sz, cor = '#3f474e') => p.push({ geo: caixa, matriz: M(x, y, z, 0, 0, 0, sx, sy, sz), cor });
  for (const y of [-h, h]) for (const s of [-1, 1]) { b(0, y, s * a, a * 2, 0.11, 0.11); b(s * a, y, 0, 0.11, 0.11, a * 2); } for (const x of [-a, a]) for (const z of [-a, a]) b(x, 0, z, 0.11, h * 2, 0.11);
  b(0, h, 0, 0.09, 0.09, a * 2); b(0, 0, a, 1.2, 0.08, 0.14, '#e8a31f'); b(0, 0.32, a, 1.2, 0.08, 0.14, '#e8a31f'); return juntar(p);
}
function geoDaRede() {
  const l = []; const a = 1.28; const h = 0.55; for (const s of [-1, 1]) { l.push(new THREE.PlaneGeometry(a * 2, h * 2).translate(0, 0, s * a), new THREE.PlaneGeometry(a * 2, h * 2).rotateY(R90).translate(s * a, 0, 0), new THREE.PlaneGeometry(a * 2, a * 2).rotateX(R90).translate(0, s * h, 0)); }
  const pos = []; const nor = []; const uv = []; for (const g of l) { const q = g.toNonIndexed(); pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); uv.push(...q.attributes.uv.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}
function geoDoCaranguejo() {
  const p = [{ geo: esfera, matriz: M(0, 0.12, 0, 0, 0, 0, 0.27, 0.13, 0.23), cor: '#ffffff' }];
  for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) { const a = -0.55 + k * 0.4; p.push({ geo: caixa, matriz: M(s * 0.38, 0.17, a * 0.45, 0, s * a, s * 0.35, 0.36, 0.055, 0.06), cor: '#e8e0d8' }, { geo: caixa, matriz: M(s * 0.6, 0.1, a * 0.75, 0, s * a, s * -0.75, 0.28, 0.045, 0.05), cor: '#cfc5bc' }); } p.push({ geo: esfera, matriz: M(s * 0.3, 0.13, -0.34, 0, 0, 0, 0.12, 0.07, 0.13), cor: '#ffffff' }); }
  return juntar(p);
}

export function criarPesca3d(guardar, u) {
  const grupo = new THREE.Group(); const m4 = new THREE.Matrix4(); const cor = new THREE.Color(); const q0 = new THREE.Quaternion(); const e0 = new THREE.Euler(); const v0 = new V3(); const v1 = new V3(); const um = new V3(1, 1, 1);
  const inst = (geo, mat, n, sombra = true) => { const m = new THREE.InstancedMesh(guardar(geo), mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = sombra; m.receiveShadow = true; grupo.add(m); return m; };
  const ferro = guardar(naturalizar(pbr('#ffffff', { vertexColors: true, roughness: 0.6, metalness: 0.2 }), u, 'covo-ferro'));
  const malha = guardar(textura(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = '#3e7f86'; c.lineWidth = 5; for (let k = -128; k <= 256; k += 21.33) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 128, 128); c.moveTo(k, 128); c.lineTo(k + 128, 0); c.stroke(); } })); malha.wrapS = malha.wrapT = THREE.RepeatWrapping; malha.repeat.set(2, 2);
  const rede = guardar(new THREE.MeshStandardMaterial({ map: malha, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9 }));
  const covos = inst(geoDoCovo(), ferro, COVOS + 1); const redes = inst(geoDaRede(), rede, COVOS + 1, false);
  const bichos = inst(geoDoCaranguejo(), guardar(naturalizar(pbr('#ffffff', { vertexColors: true, roughness: 0.45 }), u, 'caranguejo')), LOTACAO); bichos.setColorAt(0, cor.set('#fff'));
  const boias = inst(juntar([{ geo: esfera, matriz: M(0, 0.35, 0, 0, 0, 0, 1, 1.05, 1), cor: '#ff6a1f' }, { geo: esfera, matriz: M(1.7, 0.2, 0.4, 0, 0, 0, 0.8, 0.85, 0.8), cor: '#f2487c' }, { geo: cilindro6, matriz: M(0, 2.6, 0, 0, 0, 0, 0.07, 3.6, 0.07), cor: '#f3f0e8' }, { geo: caixa, matriz: M(0.65, 4, 0, 0, 0, 0, 1.3, 0.85, 0.05), cor: '#ffd34d' }]), tinta(u, 'navio'), COVOS);
  const piscas = inst(new THREE.PlaneGeometry(4, 4), guardar(new THREE.MeshBasicMaterial({ map: texLuz(), color: '#ffcf6a', transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })), COVOS, false); piscas.renderOrder = 5;
  const cabo = new THREE.Mesh(guardar(new THREE.CylinderGeometry(0.06, 0.06, 1, 5)), guardar(new THREE.MeshStandardMaterial({ color: '#2d3a42', roughness: 0.9 }))); cabo.visible = false; cabo.frustumCulled = false; grupo.add(cabo);

  // O Vento Sul, o barco rival: igual ao nosso, mas azul, com os próprios covos no convés.
  const rival = criarPesqueiro(u, { casco: '#1f5f9e', fundo: '#26333f', chamine: '#fbf9f3', faixa: '#fff' }, 'Vento Sul'); grupo.add(rival); const covosR = new THREE.InstancedMesh(covos.geometry, ferro, 8); for (let i = 0; i < 8; i++) covosR.setMatrixAt(i, M(...PILHA[i])); covosR.castShadow = true; rival.add(covosR); const luzR = new THREE.Sprite(guardar(new THREE.SpriteMaterial({ map: texLuz(), color: '#fff0c8', transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }))); luzR.position.set(0, 18.8, -8); luzR.scale.setScalar(5); rival.add(luzR); let rumoR = null;

  // Gelo: placas achatadas de borda quebrada e alguns blocos altos.
  const r = mundo.semente(404); const gelo = guardar(naturalizar(pbr('#ffffff', { vertexColors: true, roughness: 0.5, flatShading: true }), u, 'gelo', { cor: '{ vec4 a = texture2D(uRuido, vMundo.xz * 0.05 + vMundo.y * 0.07); diffuseColor.rgb *= 0.86 + 0.22 * a.r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.56, 0.66), smoothstep(0.7, -0.6, vMundo.y) * 0.75); }' }));
  const placa = (lados, alto) => { const p = []; const c = []; const raio = Array.from({ length: lados }, () => 0.78 + r() * 0.26); const ang = (k) => (k / lados) * 6.283; const P = (k, y, f) => [Math.cos(ang(k)) * raio[k % lados] * f, y, Math.sin(ang(k)) * raio[k % lados] * f]; for (let k = 0; k < lados; k++) { p.push(0, alto * 1.06, 0, ...P(k + 1, alto, 0.93), ...P(k, alto, 0.93)); p.push(...P(k, alto, 0.93), ...P(k + 1, alto, 0.93), ...P(k + 1, -0.35, 1.04), ...P(k, alto, 0.93), ...P(k + 1, -0.35, 1.04), ...P(k, -0.35, 1.04)); for (let i = 0; i < 3; i++) c.push(1, 1, 1); for (let i = 0; i < 6; i++) c.push(0.78, 0.9, 0.96); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
  const bloco = () => { const g = new THREE.IcosahedronGeometry(1, 2); const p = g.attributes.position; const cores = []; const vai = new Map(); for (let k = 0; k < p.count; k++) { const ch = `${p.getX(k).toFixed(2)},${p.getY(k).toFixed(2)},${p.getZ(k).toFixed(2)}`; if (!vai.has(ch)) vai.set(ch, 0.8 + r() * 0.35); const f = vai.get(ch); const y = p.getY(k); p.setXYZ(k, p.getX(k) * f * (1 - Math.max(0, y) * 0.35), y * f * (0.75 + 0.35 * Math.sin(p.getX(k) * 3 + 1)), p.getZ(k) * f * (1 - Math.max(0, y) * 0.3)); cores.push(0.93, 0.97, 1); } g.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };
  const formas = [[placa(9, 0.16), GELO.filter((g, k) => !g.grande && k % 2 === 0)], [placa(7, 0.22), GELO.filter((g, k) => !g.grande && k % 2)], [bloco(), GELO.filter((g) => g.grande)]].map(([geo, lista]) => ({ lista, im: inst(geo, gelo, lista.length) }));

  // Neve: flocos que caem em volta da câmera.
  const N = 1500; const L = 48; const base = Array.from({ length: N * 3 }, () => (r() - 0.5) * 2 * L); const pos = new Float32Array(N * 3); const gn = guardar(new THREE.BufferGeometry()); gn.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const matNeve = guardar(new THREE.PointsMaterial({ size: 0.75, map: texLuz(), color: '#fff', transparent: true, opacity: 0.9, depthWrite: false, fog: false })); const neve = new THREE.Points(gn, matNeve); neve.frustumCulled = false; neve.renderOrder = 6; grupo.add(neve); let cai = 0; const w = (a) => ((((a + L) % (2 * L)) + 2 * L) % (2 * L)) - L; let forcaNeve = 0.2; let noiteB = 0;
  let caiu = false; const por = (m, k, x, y, z, rx = 0, ry = 0, rz = 0, s = um) => m.setMatrixAt(k, m4.compose(v0.set(x, y, z), q0.setFromEuler(e0.set(rx, ry, rz)), s));

  function montar(tempo, luz) { forcaNeve = { sol: 0.22, nuvens: 0.45, chuva: 0.75, tempestade: 1 }[tempo] ?? 0.2; matNeve.color.setScalar(Math.min(1, 0.25 + luz)); noiteB = luz < 0.3 ? 1 : 0; }
  // op: { abordo, boias: [{x, z}], cena: null | { tipo: 'lancar' | 'puxar', t, q, cor } }
  function quadro(n, navio, dt, { tempo, forca, frio, olho, op, soltar, dentro }) {
    const P = op ?? { abordo: BASE, boias: [], cena: null }; const a = P.cena; const naPilha = P.abordo; let k = 0; const mat = navio.matrixWorld; const local = (x, y, z, rz = 0, ry = 0) => { m4.compose(v0.set(x, y, z), q0.setFromEuler(e0.set(0, ry, rz)), um).premultiply(mat); covos.setMatrixAt(k, m4); redes.setMatrixAt(k++, m4); };
    for (let i = 0; i < Math.min(naPilha, COVOS); i++) local(...PILHA[i]);
    bichos.count = 0; cabo.visible = false;
    if (a) {
      let x; let y; let z = RAMPA.z; let rz = 0; let ligado = false;
      if (a.tipo === 'lancar') { const f = suave(0.1, 0.45, a.t); rz = -f * 0.95; const cai2 = Math.max(0, a.t - 0.42) / 0.58; x = RAMPA.x + f * 0.9 + cai2 * 4.2; y = RAMPA.y - f * 0.1 - cai2 * cai2 * 17; if (y < -0.5 && !caiu) { caiu = true; respingo(x + 0.5, z, 26, 1); } }
      else { const s1 = suave(0.08, 0.58, a.t); const s2 = suave(0.6, 0.92, a.t); x = 7.4 - s2 * (7.4 - MESA.x); y = -3 + s1 * 13 - suave(0.86, 1, a.t) * 2.6; rz = Math.sin(a.t * 26) * 0.09 * (1 - s2 * 0.6); ligado = true; if (a.t > 0.18 && a.t < 0.62 && Math.random() < dt * 26) respingo(x, z, 1, 0.4, y); }
      if (a.t < 0.42 || a.tipo === 'puxar') caiu = false;
      local(x, y, z, rz);
      if (a.tipo === 'puxar' && a.q) { cor.set(a.cor); for (let i = 0; i < Math.min(a.q, LOTACAO); i++) { m4.compose(v0.set(-0.85 + (i % 4) * 0.56, -0.5 + Math.floor(i / 8) * 0.34 + (i % 3) * 0.06, i % 8 < 4 ? -0.5 : 0.5), q0.setFromEuler(e0.set(0.2 * Math.sin(i * 2), i * 1.9 + Math.sin(tempo * 3 + i) * 0.15, 0.25 * Math.sin(i * 3.1))), v1.set(1.15, 1.15, 1.15)).premultiply(e4(x, y, z, rz)).premultiply(mat); bichos.setMatrixAt(i, m4); bichos.setColorAt(i, cor); } bichos.count = Math.min(a.q, LOTACAO); bichos.instanceMatrix.needsUpdate = bichos.instanceColor.needsUpdate = true; }
      if (ligado) { const topo = v1.set(7.4 - suave(0.6, 0.92, a.t) * (7.4 - MESA.x), 14.3, z).applyMatrix4(mat).clone(); const pe = v0.set(x, y + 0.6, z).applyMatrix4(mat).clone(); cabo.visible = true; cabo.position.copy(topo).lerp(pe, 0.5); cabo.scale.set(1, topo.distanceTo(pe), 1); cabo.quaternion.setFromUnitVectors(v0.set(0, 1, 0), topo.sub(pe).normalize()); }
    }
    function respingo(x, z, q, f, y = 0) { for (let i = 0; i < q; i++) { const p = navio.localToWorld(v0.set(x + (Math.random() - 0.5) * 2.4, Math.max(0.4, y - 0.6), z + (Math.random() - 0.5) * 2.4)); soltar({ x: p.x, y: p.y, z: p.z, vx: (Math.random() - 0.5) * 7 * f, vz: (Math.random() - 0.5) * 7 * f, vy: (3 + Math.random() * 6) * f, g: 9, r0: 0.4, r1: 1.5 * f, vida: 0.9 + Math.random() * 0.5 }); } }
    covos.count = redes.count = k; covos.instanceMatrix.needsUpdate = redes.instanceMatrix.needsUpdate = true;
    boias.count = P.boias.length; piscas.count = noiteB ? P.boias.length : 0; P.boias.forEach((b, i) => { const y = mundo.alturaDaOnda(b.x, b.z, tempo, mundo.abrigo(b.x, b.z) * forca); por(boias, i, b.x, y, b.z, Math.sin(tempo * 1.1 + i) * 0.13, i, Math.cos(tempo * 0.9 + i) * 0.13, v1.set(1.25, 1.25, 1.25)); if (noiteB) { const s = 0.4 + 0.6 * Math.max(0, Math.sin(tempo * 3 + i)); piscas.setMatrixAt(i, m4.compose(v0.set(b.x, y + 5, b.z), q0.setFromAxisAngle(v1.set(0, 1, 0), Math.atan2(olho.x - b.x, olho.z - b.z)), v1.set(s, s, s))); } }); boias.instanceMatrix.needsUpdate = piscas.instanceMatrix.needsUpdate = true;
    const R = P.rival; rival.visible = !!R && !R.noPorto && Math.hypot(R.x - olho.x, R.z - olho.z) < 4200; luzR.visible = noiteB > 0;
    if (rival.visible) { const f = forca * mundo.abrigo(R.x, R.z); const d = rumoR === null ? 0 : Math.atan2(Math.sin(R.rumo - rumoR), Math.cos(R.rumo - rumoR)); rumoR = rumoR === null ? R.rumo : rumoR + d * Math.min(1, dt * 1.5); rival.position.set(R.x, mundo.alturaDaOnda(R.x, R.z, tempo, f) * 0.5, R.z); rival.rotation.set(Math.sin(tempo * 0.8) * 0.02 * (1 + f), -rumoR, Math.sin(tempo * 0.63 + 1) * 0.03 * (1 + f)); rival.userData.radar.rotation.y = tempo * 1.6; rival.userData.janelas.material.emissive.set(noiteB ? '#ffc56a' : '#000'); }
    const perto = frio > 0 || n.z < -2600; for (const f of formas) { f.im.count = 0; if (perto) for (const g of f.lista) { const d = Math.hypot(g.x - olho.x, g.z - olho.z); if (d > (g.grande ? 5000 : 1900)) continue; const y = d < 700 ? mundo.alturaDaOnda(g.x, g.z, tempo, forca * 0.75) * 0.6 : 0; const s = g.grande ? v1.set(g.r, g.r * (0.75 + g.tom * 0.5), g.r * 0.85) : v1.set(g.r, 2.2 + g.r * 0.35, g.r); por(f.im, f.im.count++, g.x, g.grande ? y * 0.3 - 1 : y, g.z, Math.sin(tempo * 0.6 + g.giro) * 0.03, g.giro + tempo * 0.004, Math.cos(tempo * 0.5 + g.giro) * 0.03, s); } f.im.instanceMatrix.needsUpdate = true; }
    neve.visible = frio > 0.15 && !dentro; if (neve.visible) { cai += dt; const q = Math.floor(N * forcaNeve * frio); gn.setDrawRange(0, q); for (let i = 0; i < q; i++) { pos[i * 3] = olho.x + w(base[i * 3] + cai * (3 + forcaNeve * 9) + Math.sin(cai + i) * 0.8 - olho.x); pos[i * 3 + 1] = olho.y + w(base[i * 3 + 1] - cai * (4 + (i % 7) * 0.4) - olho.y); pos[i * 3 + 2] = olho.z + w(base[i * 3 + 2] + Math.cos(cai * 0.8 + i) * 0.8 - olho.z); } gn.attributes.position.needsUpdate = true; }
  }
  const m5 = new THREE.Matrix4(); const e4 = (x, y, z, rz) => m5.makeRotationZ(rz).setPosition(x, y, z);
  return { grupo, montar, quadro };
}
