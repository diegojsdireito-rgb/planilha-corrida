// Rota dos Portos em 3D: o mar com ondas de verdade, as ilhas, os portos, o navio, o céu e o tempo.
// As contas do navio ficam em navio.js e as das ondas e do relevo em navio-mundo.js; aqui só se desenha.
import { THREE, texturaPura, descartar } from './3d/base.js';
import { uniformesDoCeu, criarCeu, criarAmbiente, criarSombraDoRelevo, aliviar, naturalizar, pbr, criarTufos } from './3d/natureza.js';
import { modelosDeArvore } from './voo3d-arvores.js';
import { materialDoChao } from './voo3d-terreno.js';
import { M, texLuz } from './voo3d-pecas.js';
import * as mundo from './navio-mundo.js';
import { criarNavio, criarCaixas, montarPorto, montarVila, criarBoia, criarFarol, CORES_CAIXA } from './navio3d-pecas.js';
import { LUGARES, NAVIO } from './navio.js';
import { criarPesqueiro, criarPesca3d } from './navio3d-pesca.js';
import { noFrio } from './pesca.js';
import { criarFluidez } from './3d/fluidez.js';

const RAD = Math.PI / 180; const V3 = THREE.Vector3; const tmp = new V3(); const tmpC = new THREE.Color();
const num = (v) => v.toFixed(5);
const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const HORAS = {
  manha: { amb: 0.6, ceu: ['#2a62ae', '#86b4e2', '#f4cfa0'], nevoa: '#e8dcc8', sol: { az: 98, el: 17 }, luz: 0xffd8a6, luzI: 4.2, mar: '#0f5a74', raso: '#3fa79c', halo: '#ffe2a8', raios: 0.5 },
  tarde: { amb: 0.5, ceu: ['#1450b0', '#4f93dc', '#a9cbea'], nevoa: '#b4cde4', sol: { az: 200, el: 58 }, luz: 0xffffff, luzI: 4.6, mar: '#0a5478', raso: '#37b3ae', halo: '#ffffff', raios: 0.15 },
  por: { amb: 1.15, ceu: ['#253c7a', '#a57f8f', '#f2a063'], nevoa: '#d99873', sol: { az: 282, el: 6 }, luz: 0xffb27a, luzI: 4.2, mar: '#1d4460', raso: '#5f8f88', halo: '#ffcf8a', raios: 0.8 },
  noite: { amb: 2.6, ceu: ['#03060f', '#0a1430', '#1a2a52'], nevoa: '#0e1832', sol: { az: 135, el: 34 }, luz: 0xa9bcff, luzI: 1.5, mar: '#0b2436', raso: '#143c48', halo: '#e8eeff', noite: true, raios: 0 },
};
const CLIMA = {
  sol: { mistura: 0, luz: 1, perto: 3000, longe: 26000, sol: true, nuvens: 0.3 },
  nuvens: { cinza: '#c3cbd5', mistura: 0.4, luz: 0.78, perto: 2200, longe: 16000, sol: true, nuvens: 0.75 },
  chuva: { cinza: '#8e98a4', mistura: 0.8, luz: 0.5, perto: 250, longe: 5200, nuvens: 1, chuva: 0.6 },
  tempestade: { cinza: '#4c5663', mistura: 0.88, luz: 0.36, perto: 150, longe: 3600, nuvens: 1, chuva: 1, raio: true },
};
export const CAMERAS = [
  { id: 'perto', nome: 'Atrás', icone: '🎥' }, { id: 'longe', nome: 'De longe', icone: '🔭' }, { id: 'ponte', nome: 'Ponte de comando', icone: '🧭' },
  { id: 'lado', nome: 'De lado', icone: '↔️' }, { id: 'proa', nome: 'Na proa', icone: '⚓' }, { id: 'cima', nome: 'De cima', icone: '🦅' },
];

// ---------- O mar ----------
const SOMA = (saida) => mundo.ESPECTRO.map((o) => saida(`(${num(o.kx)} * qx + ${num(o.kz)} * qz - ${num(o.w)} * uTempo)`, o)).join('\n');
function materialDoMar(u, ux) {
  const m = new THREE.MeshStandardMaterial({ color: '#0f5a74', roughness: 0.2, metalness: 0, transparent: true, opacity: 0.93 });
  const abrigo = `float hR = texture2D(uRelevo, clamp((vec2(qx, qz) - uRelevoCaixa.xy) * uRelevoCaixa.zw, 0.0, 1.0)).r; float ab = smoothstep(-0.5, -15.0, hR);
  for (int i = 0; i < ${mundo.PORTOS.length}; i++) ab *= mix(0.22, 1.0, smoothstep(260.0, 700.0, distance(vec2(qx, qz), uPortos[i])));`.replace('smoothstep(-0.5, -15.0, hR)', '(1.0 - smoothstep(-15.0, -0.5, hR))');
  naturalizar(m, u, 'mar-navio', {
    vertice: `vec3 q0 = (modelMatrix * vec4(transformed, 1.0)).xyz; float qx = q0.x; float qz = q0.z; ${abrigo}
  float y = 0.0; ${SOMA((f, o) => `y += ${num(o.peso)} * (1.6 * exp(sin${f} - 1.0) - 0.75);`)}
  float longe = 1.0 - smoothstep(500.0, 1500.0, distance(q0.xz, uNavio.xy)); vOnda = ab * uForca; transformed.y += y * vOnda * longe; vAlto = y;`,
    decl: `varying float vOnda, vAlto; uniform vec4 uNavio, uTam; uniform float uForca, uAndando, uCarga, uChuva, uCasa; uniform vec3 uRaso, uEspuma, uCasco; vec3 ondaN = vec3(0.0, 1.0, 0.0); float espuma = 0.0;
float caixaEm(vec3 p, vec3 r, vec3 c, vec3 m) { vec3 i = 1.0 / (r + vec3(1e-5)); vec3 a = (c - m - p) * i; vec3 b = (c + m - p) * i; vec3 lo = min(a, b); vec3 hi = max(a, b); float t0 = max(max(lo.x, lo.y), lo.z); float t1 = min(min(hi.x, hi.y), hi.z); return t1 > max(t0, 0.0) ? max(t0, 0.0) : -1.0; }
vec3 refletido(vec3 p, vec3 r) {
  vec3 c = corDoCeu(r); float t = 25.0;
  vec2 d = p.xz - uNavio.xy;
  if (dot(d, d) < 14000.0) { // o navio espelhado na água: um raio de luz seguido até o casco, a carga e a ponte
    vec3 pl = vec3(dot(d, vec2(uNavio.w, uNavio.z)), p.y, dot(d, vec2(-uNavio.z, uNavio.w))); vec3 rl = vec3(dot(r.xz, vec2(uNavio.w, uNavio.z)), r.y, dot(r.xz, vec2(-uNavio.z, uNavio.w)));
    float luz = 0.35 + 0.65 * max(0.0, dot(uSolDir, -r) * 0.5 + 0.5);
    if (caixaEm(pl, rl, vec3(0.0, 1.0, 2.0), vec3(uTam.x * 0.943, 4.6, uTam.y * 0.903)) > 0.0) return uCasco * vec3(0.1, 0.16, 0.26) * luz;
    if (caixaEm(pl, rl, vec3(0.0, 10.5, uCasa), vec3(uTam.x * 0.8, 6.0, 6.0)) > 0.0) return uCasco * vec3(0.8, 0.78, 0.72) * luz;
    if (uCarga > 0.0 && caixaEm(pl, rl, vec3(0.0, 4.6 + uCarga * 0.5, uTam.z), vec3(uTam.x * 0.743, uCarga * 0.5, uTam.w)) > 0.0) return uCasco * vec3(0.55, 0.3, 0.2) * luz;
  }
#ifndef LEVE
  for (int i = 0; i < 7; i++) { vec3 q = p + r * t; float h = relevoEm(q.xz).r; if (h > max(q.y, 3.0)) { vec3 mo = mix(vec3(0.05, 0.085, 0.035), vec3(0.16, 0.15, 0.14), smoothstep(200.0, 420.0, q.y)) * (0.5 + 0.8 * solEm(q)) * uEspuma; return mix(mo, corDaNevoa(r), 1.0 - exp(-t / 9000.0)); } t *= 1.8; }
#endif
  return c; }`,
    cor: `{ float h = relevoEm(vMundo.xz).r; float raso = smoothstep(-15.0, -1.0, h); diffuseColor.rgb = mix(diffuseColor.rgb, uRaso, raso * 0.9); diffuseColor.a = mix(diffuseColor.a, 0.5, raso);
  float dist = length(vMundo - cameraPosition); vec4 n1 = texture2D(uRuido, vMundo.xz * 0.021 + uTempo * vec2(0.006, -0.004)); vec4 n2 = texture2D(uRuido, vMundo.xz * 0.13 - uTempo * vec2(0.012, 0.009));
  float renda = smoothstep(0.42, 0.75, n1.r * 0.45 + n2.r * 0.55);
  // crista que quebra: só quando a onda é grande
  espuma = smoothstep(0.16, 0.62, vAlto) * smoothstep(1.3, 3.6, vOnda) * smoothstep(0.38, 0.7, n1.r * 0.5 + n2.r * 0.5) * 0.95;
  // beira da praia: faixas que chegam e voltam
  float beira = h + 1.1 + sin(uTempo * 0.55 + n1.a * 7.0) * 0.55; espuma = max(espuma, smoothstep(-1.5, 0.1, beira) * renda * (1.0 - smoothstep(1.5, 2.6, beira)));
  // água batendo no casco
  vec2 d = vMundo.xz - uNavio.xy; if (dot(d, d) < 3600.0) { vec2 l = vec2(dot(d, vec2(uNavio.w, uNavio.z)), dot(d, vec2(-uNavio.z, uNavio.w))); float proa = clamp((l.y + uTam.y) / (uTam.y * 0.613), 0.0, 1.0); float meia = uTam.x * 0.943 * sqrt(proa); float fora = abs(l.x) - meia + max(0.0, abs(l.y) - uTam.y + 1.0);
    float larg = 0.7 + uAndando * (2.6 * (1.0 - proa) + 1.7); espuma = max(espuma, (1.0 - smoothstep(0.0, larg, fora)) * mix(0.35, 1.0, uAndando) * (0.35 + 0.75 * renda)); }
  espuma *= 1.0 - smoothstep(1800.0, 4000.0, dist); espuma = clamp(espuma, 0.0, 1.0); }`,
    aspero: 'roughnessFactor = mix(roughnessFactor, 0.9, espuma);',
    normal: `{ float dist = length(vMundo - cameraPosition); float perto = 1.0 / (1.0 + dist / 420.0); float qx = vMundo.x; float qz = vMundo.z; vec2 g = vec2(0.0);
  ${SOMA((f, o) => `{ float f = ${f}; g += vec2(${num(o.kx)}, ${num(o.kz)}) * ${num(o.peso * 1.6)} * exp(sin(f) - 1.0) * cos(f); }`)}
  g *= vOnda * (1.0 - smoothstep(1400.0, 4200.0, dist));
  vec2 a = texture2D(uRuido, vMundo.xz * 0.017 + uTempo * vec2(0.012, 0.007)).gb - 0.5; vec2 b = texture2D(uRuido, vMundo.zx * 0.0063 - uTempo * vec2(0.004, 0.006)).gb - 0.5; vec2 e = texture2D(uRuido, vMundo.xz * 0.071 + uTempo * vec2(-0.03, 0.022)).gb - 0.5;
  vec2 o = (a * 0.34 + b * 0.2 * (1.0 - perto) + e * 0.3 * perto) * (0.45 + 0.4 * min(1.6, uForca * 0.45));
  if (uChuva > 0.0) o += (texture2D(uRuido, vMundo.xz * 0.31 + fract(uTempo * 2.3) * vec2(0.37, 0.71)).gb - 0.5) * uChuva * 0.3 * perto;
  ondaN = normalize(vec3(-g.x + o.x, 1.0, -g.y + o.y)); normal = normalize((viewMatrix * vec4(ondaN, 0.0)).xyz); }`,
    fim: `{ vec3 v = normalize(vMundo - cameraPosition); vec3 r = reflect(v, ondaN); r.y = abs(r.y) + 0.015; r = normalize(r);
  float f = 0.03 + 0.97 * pow(1.0 - max(dot(-v, ondaN), 0.0), 5.0); f = min(f, 0.8) * (1.0 - espuma);
  // luz que atravessa a crista, contra o sol
  outgoingLight += uRaso * uSol * solAqui * max(0.0, vAlto + 0.1) * min(1.0, vOnda * 0.35) * pow(max(dot(v, uSolDir), 0.0), 3.0) * 0.8;
  outgoingLight = mix(outgoingLight, f > 0.05 ? refletido(vMundo, r) : corDoCeu(r), f); outgoingLight = mix(outgoingLight, uEspuma * mix(0.55, 1.0, solAqui), espuma * 0.92); diffuseColor.a = mix(diffuseColor.a, 1.0, max(f, espuma)); }`,
  });
  const antes = m.onBeforeCompile;
  m.onBeforeCompile = (s) => { antes(s); Object.assign(s.uniforms, ux); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying float vOnda, vAlto; uniform sampler2D uRelevo; uniform vec4 uRelevoCaixa, uNavio; uniform float uForca; uniform vec2 uPortos[${mundo.PORTOS.length}];`); };
  return m;
}
// grade mais fina perto do navio e cada vez mais larga até o horizonte
function gradeDoMar(n = 170) {
  const c = []; for (let k = 0; k <= n; k++) { const v = (k / n) * 2 - 1; const a = Math.abs(v); c.push(Math.sign(v) * (a * 210 + a ** 4 * 1300 + a ** 14 * 26000)); }
  const pos = []; const nor = []; const idx = []; const N = n + 1;
  for (const z of c) for (const x of c) { pos.push(x, 0, z); nor.push(0, 1, 0); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * N + i; idx.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}

// ---------- As ilhas ----------
const COR = Object.fromEntries(Object.entries({ areia: '#e2cf9d', molhada: '#a8946a', raso: '#7f9a86', fundo: '#0d3344', grama: '#7f9b4a', seca: '#a3a456', mata: '#4c6e38' }).map(([k, v]) => [k, new THREE.Color(v)]));
// cada ilha com a sua cor: areia clara nas dunas, terra escura no vulcão
const DA_ILHA = Object.fromEntries(Object.entries({ dunas: { grama: '#e6c586', seca: '#efd59a', mata: '#d9b474' }, vulcao: { grama: '#6d8748', seca: '#7a7a4a', mata: '#37322f', areia: '#6b6258', molhada: '#453f3a' }, coqueiral: { grama: '#8db052', seca: '#b0b35e' }, farol: { grama: '#86a35a', seca: '#9aa368' } }).map(([k, v]) => [k, { ...COR, ...Object.fromEntries(Object.entries(v).map(([a, b]) => [a, new THREE.Color(b)])) }]));
function geoDaIlha(i, passo) {
  const COR_ = DA_ILHA[i.id] ?? COR;
  const R = i.raio * 1.28; const n = Math.ceil((2 * R) / passo); const N = n + 1; const x0 = Math.round((i.x - R) / passo) * passo; const z0 = Math.round((i.z - R) / passo) * passo;
  const E = N + 2; const H = new Float32Array(E * E); for (let b = 0; b < E; b++) for (let a = 0; a < E; a++) H[b * E + a] = mundo.altura(x0 + (a - 1) * passo, z0 + (b - 1) * passo);
  const pos = new Float32Array(N * N * 3); const nor = new Float32Array(N * N * 3); const cor = new Float32Array(N * N * 3); const idx = []; const c = new THREE.Color();
  for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
    const k = (b * N + a) * 3; const o = (b + 1) * E + a + 1; const h = H[o]; const x = x0 + a * passo; const z = z0 + b * passo; const dx = (H[o + 1] - H[o - 1]) / (2 * passo); const dz = (H[o + E] - H[o - E]) / (2 * passo); const l = Math.hypot(dx, 1, dz);
    pos[k] = x; pos[k + 1] = h; pos[k + 2] = z; nor[k] = -dx / l; nor[k + 1] = 1 / l; nor[k + 2] = -dz / l;
    if (h < 0) c.copy(COR.raso).lerp(COR.fundo, Math.min(1, -h / 14)); else { const q = 0.5 + 0.5 * Math.sin(x * 0.013 + Math.cos(z * 0.011) * 2); c.copy(COR_.molhada).lerp(COR_.areia, suave(0.2, 1.1, h)).lerp(tmpC.copy(COR_.grama).lerp(COR_.seca, q * 0.6), suave(2.6, 5, h)).lerp(COR_.mata, suave(25, 160, h) * 0.75); }
    cor[k] = c.r; cor[k + 1] = c.g; cor[k + 2] = c.b;
    if (a < n && b < n) { const p = b * N + a; if (Math.max(h, H[o + 1], H[o + E], H[o + E + 1]) > -20) idx.push(p, p + N, p + 1, p + 1, p + N, p + N + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(cor, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}

function criarArvores(guardar, u) {
  const { mat, ...mod } = modelosDeArvore(guardar, u); const lista = mundo.arvores(); const g = new THREE.Group(); const T = {}; const q = new THREE.Quaternion(); const eixo = new V3(0, 1, 0);
  for (const [tipo, m] of Object.entries(mod)) {
    const itens = lista.filter((a) => a.tipo === tipo).map((a) => ({ ...a, m: new THREE.Matrix4().compose(new V3(a.x, a.y, a.z), q.setFromAxisAngle(eixo, a.giro).clone(), new V3(1, 1, 1).multiplyScalar(a.escala * 1.35)), c: new THREE.Color(m.cores[Math.floor(a.cor * m.cores.length)]) }));
    const ims = [m.perto, m.longe].map((geo, k) => { const im = new THREE.InstancedMesh(geo, mat, Math.max(1, k ? itens.length : Math.min(220, itens.length))); im.setColorAt(0, tmpC.set('#fff')); im.count = 0; im.frustumCulled = false; im.receiveShadow = false; g.add(im); return im; }); T[tipo] = { itens, ims };
  }
  let ultimo = ''; let alcance = 1;
  return { grupo: g, total: lista.length, alcance(v) { alcance = v; ultimo = ''; }, atualizar(c) {
    const chave = `${Math.round(c.x / 60)},${Math.round(c.z / 60)}`; if (chave === ultimo) return; ultimo = chave;
    for (const { itens, ims } of Object.values(T)) { ims[0].count = ims[1].count = 0; for (const a of itens) { const d = Math.hypot(a.x - c.x, a.z - c.z); if (d > 3300 * alcance) continue; const im = d < 330 * alcance && ims[0].count < ims[0].instanceMatrix.count ? ims[0] : ims[1]; im.setMatrixAt(im.count, a.m); im.setColorAt(im.count++, a.c); } for (const im of ims) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; } }
  } };
}

function criarNuvens(guardar, u) {
  const MAX = 1300; const t = criarTufos(u, MAX); guardar(t.geo); guardar(t.mat); let todas = []; let ultimo = '';
  return { malha: t.malha, cores: t.cores,
    montar(clima, cinza, noite, r) {
      todas = []; const passo = 1700;
      for (let x = -9000; x < 13000; x += passo) for (let z = -10000; z < 9500; z += passo) { if (r() > clima.nuvens) continue; const cx = x + (r() - 0.5) * passo; const cz = z + (r() - 0.5) * passo; const n = 13 + Math.floor(r() * 8); const g = 0.7 + r() * 0.7; const base = clima.nuvens > 0.9 ? 620 : 900 + r() * 350;
        for (let k = 0; k < n; k++) { const a = r() * 6.283; const d = Math.sqrt(r()); const ra = (clima.nuvens > 0.9 ? 390 : 250) * g * (1.2 - d * 0.6); todas.push([cx + Math.cos(a) * d * 560 * g, base + ra * 0.4 + (1 - d) * r() * 210 * g, cz + Math.sin(a) * d * 360 * g, ra, r(), r()]); } }
      t.cores.uClara.value.set('#ffffff').lerp(u.uHalo.value, 0.3).multiplyScalar(1.25); t.cores.uEscura.value.copy(u.uMeio.value).lerp(tmpC.set('#77808e'), 0.55).multiplyScalar(0.75);
      if (cinza) { t.cores.uClara.value.lerp(cinza, clima.mistura * 0.9).multiplyScalar(clima.sol ? 1 : 0.85); t.cores.uEscura.value.lerp(cinza, 0.5).multiplyScalar(clima.sol ? 0.72 : 0.55); } if (noite) { t.cores.uClara.value.multiplyScalar(clima.sol ? 0.035 : 0.3); t.cores.uEscura.value.multiplyScalar(clima.sol ? 0.25 : 0.5); } ultimo = '';
    },
    atualizar(c) { const chave = `${Math.round(c.x / 200)},${Math.round(c.z / 200)}`; if (chave === ultimo) return; ultimo = chave; const o = todas.map((q) => [(q[0] - c.x) ** 2 + (q[2] - c.z) ** 2, q]).sort((a, b) => a[0] - b[0]).slice(0, MAX).reverse(); o.forEach(([, q], k) => { t.lugar.setXYZW(k, q[0], q[1], q[2], q[3]); t.jeito.setXY(k, q[4], q[5]); }); t.geo.instanceCount = o.length; t.lugar.needsUpdate = t.jeito.needsUpdate = true; },
  };
}
// Partículas (fumaça da chaminé e borrifo da proa): nascem, andam, crescem e somem.
function criarParticulas(guardar, u, MAX) {
  const t = criarTufos(u, MAX, 0.02); guardar(t.geo); guardar(t.mat); t.malha.renderOrder = 6; const vivas = [];
  return { malha: t.malha, cores: t.cores, soltar(p) { if (vivas.length < MAX) vivas.push({ ...p, t: 0, a: Math.random(), b: Math.random() }); }, limpar() { vivas.length = 0; },
    atualizar(dt, c) { for (let k = vivas.length - 1; k >= 0; k--) { const p = vivas[k]; p.t += dt; if (p.t > p.vida) { vivas.splice(k, 1); continue; } p.vy -= (p.g ?? 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.d = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; } vivas.sort((a, b) => b.d - a.d); vivas.forEach((p, k) => { const f = p.t / p.vida; t.lugar.setXYZW(k, p.x, p.y, p.z, (p.r0 + (p.r1 - p.r0) * Math.sqrt(f)) * Math.min(1, (1 - f) * 2.6)); t.jeito.setXY(k, p.a, p.b); }); t.geo.instanceCount = vivas.length; t.lugar.needsUpdate = t.jeito.needsUpdate = true; } };
}
// Rastro: uma fita de espuma que fica no mar por onde o navio passou.
function criarRastro(guardar, u) {
  const N = 110; const col = 5; const pos = new Float32Array(N * col * 3); const cor = new Float32Array(N * col * 4).fill(1); const idx = []; const nor = new Float32Array(N * col * 3).map((_, k) => (k % 3 === 1 ? 1 : 0));
  for (let k = 0; k < N - 1; k++) for (let j = 0; j < col - 1; j++) { const a = k * col + j; idx.push(a, a + col, a + 1, a + 1, a + col, a + col + 1); }
  const g = guardar(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cor, 4)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
  const m = guardar(naturalizar(pbr('#ffffff', { vertexColors: true, transparent: true, depthWrite: false, roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), u, 'rastro', { cor: '{ float n = texture2D(uRuido, vMundo.xz * 0.11 + uTempo * 0.004).r * 0.6 + texture2D(uRuido, vMundo.xz * 0.034).r * 0.4; diffuseColor.a *= smoothstep(0.6 - diffuseColor.a * 0.5, 0.8 - diffuseColor.a * 0.25, n); }' }));
  const malha = new THREE.Mesh(g, m); malha.frustumCulled = false; malha.renderOrder = 2; let pts = [];
  return { malha, limpar() { pts = []; }, atualizar(n, dt, t, forca) {
    for (const p of pts) p.idade += dt; while (pts.length && (pts.at(-1).idade > 34 || pts.length > N - 1)) pts.pop();
    const s = Math.sin(n.rumo); const c = Math.cos(n.rumo); const at = { x: n.x - s * (NAVIO.comprimento / 2 - 4), z: n.z + c * (NAVIO.comprimento / 2 - 4), sx: c, sz: s, idade: 0, f: Math.min(1, Math.abs(n.vel) / 9) };
    if (!pts.length || Math.hypot(pts[0].x - at.x, pts[0].z - at.z) > 3.4) pts.unshift(at); const L = [at, ...pts];
    for (let k = 0; k < N; k++) { const p = L[Math.min(k, L.length - 1)]; const larg = NAVIO.boca * 0.33 + p.idade * 1.15; const some = Math.max(0, 1 - p.idade / 32) ** 1.4 * p.f * (k >= L.length - 1 ? 0 : 1); const ab = k % 6 === 0 || p.ab === undefined ? (p.ab = mundo.abrigo(p.x, p.z)) : p.ab; for (let j = 0; j < col; j++) { const w = (j / (col - 1)) * 2 - 1; const o = (k * col + j) * 3; const x = p.x + p.sx * w * larg; const z = p.z + p.sz * w * larg; pos[o] = x; pos[o + 1] = mundo.alturaDaOnda(x, z, t, forca * ab) + 0.12; pos[o + 2] = z; cor[(k * col + j) * 4 + 3] = some * (j === 0 || j === col - 1 ? 0.05 : j === 2 ? 0.9 : 1); } }
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
  } };
}
function criarChuva(guardar, r) {
  const N = 1500; const L = 55; const base = Array.from({ length: N * 3 }, () => (r() - 0.5) * 2 * L); const pos = new Float32Array(N * 6); const g = guardar(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const linhas = new THREE.LineSegments(g, guardar(new THREE.LineBasicMaterial({ color: 0xd6dde8, transparent: true, opacity: 0.42, depthWrite: false }))); linhas.frustumCulled = false; linhas.visible = false; let q = 0; const w = (a) => ((((a + L) % (2 * L)) + 2 * L) % (2 * L)) - L;
  return { linhas, animar(c, dt, f) { q += dt * 34; g.setDrawRange(0, Math.floor(N * f) * 2); for (let i = 0; i < N * f; i++) { const x = c.x + w(base[i * 3] + q * 0.25 - c.x); const y = c.y + w(base[i * 3 + 1] - q - c.y); const z = c.z + w(base[i * 3 + 2] - c.z); const o = i * 6; pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; pos[o + 3] = x - 0.28; pos[o + 4] = y + 1.15; pos[o + 5] = z; } g.attributes.position.needsUpdate = true; } };
}

// ---------- Cena ----------
export function criarCena(canvas, { reduzirMovimento = false } = {}) {
  let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); if (!renderer.getContext()) throw new Error('sem contexto'); } catch { return null; }
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 0.8; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const cena = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(50, 1, 0.6, 42000); const desc = []; const guardar = (x) => { desc.push(x); return x; };
  const sol = new THREE.DirectionalLight(0xffffff, 3); cena.add(sol, sol.target); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.12; Object.assign(sol.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 700 });
  const relevo = criarSombraDoRelevo(mundo.MAPA, 26, mundo.altura); const u = { ...uniformesDoCeu(), ...relevo.u };
  const ux = { uNavio: { value: new THREE.Vector4() }, uTam: { value: new THREE.Vector4(7, 31, -7.5, 17) }, uForca: { value: 1 }, uAndando: { value: 0 }, uCarga: { value: 0 }, uCasa: { value: 19 }, uChuva: { value: 0 }, uRaso: { value: new THREE.Color() }, uEspuma: { value: new THREE.Color() }, uCasco: { value: new THREE.Color() }, uPortos: { value: mundo.PORTOS.map((p) => new THREE.Vector2(p.x, p.z)) } };
  const ceu = criarCeu(u, 20000); guardar(ceu.geometry); guardar(ceu.material); cena.add(ceu); const ambiente = criarAmbiente(renderer, cena, u);
  const sprite = (tex, opac = 1) => { const s = new THREE.Sprite(guardar(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: opac, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }))); cena.add(s); return s; };
  // lua, raios de sol e o risco horizontal das lentes de cinema
  const lua = sprite(guardar(texturaPura(128, (x, y) => { const r = Math.hypot(x, y); const d = 1 - suave(0.3, 0.33, r); return [1, 1, 1, d + 0.45 * Math.max(0, 1 - r) ** 2.6 * (1 - d)]; }))); lua.scale.set(1100, 1100, 1); lua.renderOrder = -9;
  const raios = sprite(guardar(texturaPura(256, (x, y) => { const r = Math.hypot(x, y); const a = Math.atan2(y, x); const f = 0.5 + 0.25 * Math.sin(a * 11 + 1) + 0.16 * Math.sin(a * 23 + 2.2) + 0.12 * Math.sin(a * 37); return [1, 0.9, 0.72, Math.max(0, 1 - r) ** 1.6 * Math.max(0, f) * 0.8]; }))); raios.renderOrder = 7;
  const risco = sprite(guardar(texturaPura(128, (x, y) => [0.75, 0.88, 1, Math.max(0, 1 - Math.abs(x)) ** 2.2 * Math.max(0, 1 - Math.abs(y) * 1.05) ** 7]))); risco.scale.set(13000, 520, 1); risco.renderOrder = 7;
  const r0 = mundo.semente(31); const pe = []; for (let k = 0; k < 900; k++) { const y = 0.05 + r0() * 0.95; const a = r0() * 6.283; const q = Math.sqrt(1 - y * y); pe.push(Math.cos(a) * q * 15000, y * 15000, Math.sin(a) * q * 15000); }
  const ge = guardar(new THREE.BufferGeometry()); ge.setAttribute('position', new THREE.Float32BufferAttribute(pe, 3)); const estrelas = new THREE.Points(ge, guardar(new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, color: '#dfe7ff', fog: false, depthWrite: false, transparent: true, opacity: 0.85 }))); estrelas.frustumCulled = false; estrelas.renderOrder = -9; cena.add(estrelas);

  const matMar = guardar(materialDoMar(u, ux)); const mar = new THREE.Mesh(guardar(gradeDoMar()), matMar); mar.frustumCulled = false; mar.receiveShadow = true; mar.renderOrder = 1; cena.add(mar);
  const matFundo = guardar(naturalizar(pbr('#0a3346', { roughness: 1 }), u, 'fundo-navio')); const fundo = new THREE.Mesh(guardar(new THREE.PlaneGeometry(60000, 60000)), matFundo); fundo.rotation.x = -Math.PI / 2; fundo.position.y = mundo.FUNDO - 0.5; cena.add(fundo);
  const matChao = guardar(materialDoChao(u, 430)); const semNeve = guardar(materialDoChao(u, 3000));
  // de longe, cada ilha grande usa um desenho mais leve
  const ilhas = mundo.ILHAS.map((i) => { const mat = i.id === 'vulcao' ? semNeve : matChao; const [perto, longe] = (i.raio > 500 ? [15, 38] : [9]).map((p) => { const m = new THREE.Mesh(guardar(geoDaIlha(i, p)), mat); m.receiveShadow = true; cena.add(m); return m; }); return { i, perto, longe }; });
  const arvores = criarArvores(guardar, u); cena.add(arvores.grupo); const portos = Object.fromEntries(mundo.PORTOS.map((p) => { const q = montarPorto(p, { guardar, u }); cena.add(q.grupo); return [p.id, q]; })); const vila = montarVila({ guardar, u }); cena.add(vila.grupo);
  const boias = mundo.PORTOS.flatMap((p) => [[330, -210, '#c9402f'], [330, 130, '#2c8c5e'], [560, -230, '#c9402f'], [560, 110, '#2c8c5e']].map(([f, a, cor]) => { const m = criarBoia(u, cor); const q = mundo.doPorto(p, f, a); m.position.set(q.x, 0, q.z); cena.add(m); return m; }));
  const nuvens = criarNuvens(guardar, u); cena.add(nuvens.malha); const chuva = criarChuva(guardar, mundo.semente(5)); cena.add(chuva.linhas);
  let navio = null; let carga = null; let luzNavio = []; vestir(); const solta = criarCaixas(u, 1); cena.add(solta);
  const fumaca = criarParticulas(guardar, u, 70); const borrifo = criarParticulas(guardar, u, 130); cena.add(fumaca.malha, borrifo.malha); const rastro = criarRastro(guardar, u); cena.add(rastro.malha);
  // luzes da noite: pontos brilhantes no porto e na vila, faróis e as do navio
  const lz = [...Object.values(portos).flatMap((p) => p.luzes), ...vila.luzes, ...boias.map((b, k) => [b.position.x, 7, b.position.z, k % 2 ? '#4dffa0' : '#ff5a4a'])]; const gl = guardar(new THREE.BufferGeometry()); gl.setAttribute('position', new THREE.Float32BufferAttribute(lz.flatMap((l) => l.slice(0, 3)), 3)); gl.setAttribute('color', new THREE.Float32BufferAttribute(lz.flatMap((l) => tmpC.set(l[3]).toArray()), 3));
  const luzes = new THREE.Points(gl, guardar(new THREE.PointsMaterial({ size: 7, map: texLuz(), sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))); luzes.renderOrder = 5; luzes.frustumCulled = false; cena.add(luzes);
  // o vulcão (calmo: só fumacinha e o brilho da lava) e o farol grande da ilha
  const CR = mundo.CRATERA; const lava = new THREE.Mesh(guardar(new THREE.CircleGeometry(CR.raio + 6, 32)), guardar(new THREE.MeshBasicMaterial({ color: '#ff5a14' }))); lava.rotation.x = -Math.PI / 2; lava.position.set(CR.x, mundo.altura(CR.x, CR.z) + 5, CR.z); cena.add(lava);
  const brasa = new THREE.Sprite(guardar(new THREE.SpriteMaterial({ map: texLuz(), color: '#ff5a1e', transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0.8 }))); brasa.position.set(CR.x, lava.position.y + 70, CR.z); brasa.scale.setScalar(620); brasa.renderOrder = 5; cena.add(brasa);
  const vapor = criarParticulas(guardar, u, 46); cena.add(vapor.malha); const soprar = () => { const a = Math.random() * 6.283; vapor.soltar({ x: CR.x + Math.cos(a) * 26, y: lava.position.y + 40, z: CR.z + Math.sin(a) * 26, vx: 7 + Math.random() * 4, vz: 2 + Math.random() * 2, vy: 13 + Math.random() * 5, g: 0.2, r0: 34, r1: 150, vida: 34 }); };
  const pf = mundo.ILHAS.find((i) => i.id === 'farol').pico; const farolao = criarFarol(u, 46); guardar(farolao.geometry); guardar(farolao.material); farolao.position.set(pf.x, mundo.altura(pf.x, pf.z) - 2, pf.z); cena.add(farolao);
  // monta o navio em uso (e tira o anterior, se a pessoa trocou)
  function vestir() {
    if (navio?.userData.id === NAVIO.id) return; if (navio) { cena.remove(navio); navio.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose?.(); o.material?.dispose?.(); }); }
    navio = NAVIO.id === 'pesqueiro' ? criarPesqueiro(u) : criarNavio(u); ux.uCasa.value = navio.userData.casa ?? NAVIO.comprimento / 2 - 12; navio.userData.id = NAVIO.id; carga = criarCaixas(u, LUGARES.length); navio.add(carga); cena.add(navio); const zs = LUGARES.map((l) => l.z); const a = Math.min(...zs); const b = Math.max(...zs); ux.uTam.value.set(NAVIO.boca / 2, NAVIO.comprimento / 2, (a + b) / 2, (b - a) / 2 + 4);
    luzNavio = navio.userData.luzes.map(([cor, ...p]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLuz(), color: cor, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); s.position.set(...p); s.scale.setScalar(2.2); s.renderOrder = 6; navio.add(s); return s; });
  }
  // onde a caixa deve pousar, quando é a pessoa que controla o guindaste
  const alvoM = new THREE.Mesh(guardar(new THREE.BoxGeometry(3.3, 3.4, 8.1)), guardar(new THREE.MeshBasicMaterial({ color: '#4dff9a', transparent: true, opacity: 0.45, depthWrite: false, fog: false, toneMapped: false }))); alvoM.visible = false; alvoM.renderOrder = 7; cena.add(alvoM);
  function porAlvo(portoId, g) { alvoM.visible = !!g; if (!g) return; const p = mundo.porto(portoId); const q = mundo.doPorto(p, g.alvo, g.a); alvoM.position.set(q.x, g.base - 1.65, q.z); alvoM.rotation.y = p.s > 0 ? 0 : Math.PI; }
  const holofote = new THREE.SpotLight('#ffe9c0', 0, 260, 0.75, 0.7, 1.1); cena.add(holofote, holofote.target);
  // os refletores do cais: só dois, no porto mais perto do navio
  const refletores = [-70, 60].map((a) => { const l = new THREE.PointLight('#ffdca6', 0, 260, 1.35); l.userData.a = a; cena.add(l); return l; });
  const geoFacho = guardar(new THREE.CylinderGeometry(34, 1.2, 620, 20, 1, true)); geoFacho.translate(0, 310, 0); geoFacho.rotateX(Math.PI / 2);
  const matFacho = guardar(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { f: { value: 0.3 } }, vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying float vL, vB; void main() { vL = position.z / 620.0; vec3 nv = normalize(normalMatrix * normal); vec3 pv = normalize((modelViewMatrix * vec4(position, 1.0)).xyz); vB = dot(nv, pv); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n#include <logdepthbuf_vertex>\n}', fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying float vL, vB; uniform float f; void main() {\n#include <logdepthbuf_fragment>\n gl_FragColor = vec4(vec3(1.0, 0.93, 0.7), f * pow(1.0 - vL, 1.7)); float macio = smoothstep(0.0, 0.9, abs(vB)); gl_FragColor.a *= macio * macio * 0.75; }' }));
  const fachos = [...Object.values(portos).map((p) => p.farol), [pf.x, farolao.position.y + 48, pf.z]].map((p, k, l) => { const m = new THREE.Mesh(geoFacho, matFacho); m.position.set(...p); if (k === l.length - 1) m.scale.setScalar(2.2); m.renderOrder = 5; cena.add(m); return m; });

  let pesca = null; let frio = false; // o gelo, os covos e a neve só existem na temporada de pesca
  let hora = HORAS.manha; let clima = CLIMA.sol; let tempo = 0; let forca = 1; let raioEm = 6; let clarao = 0; let trovao = null; let expo = 0.8; const olho = new V3(); const alvo = new V3(); let camPronta = false; let modoAnt = ''; let qual = 1; let W = 1; let H = 1; let pr = 1; let caixasAbordo = 0;
  function montar({ hora: h = 'manha', tempo: tp = 'sol', semente: s = 1, frio: fr = false } = {}) {
    vestir(); frio = fr; if (frio && !pesca) { pesca = criarPesca3d(guardar, u); cena.add(pesca.grupo); } if (pesca) pesca.grupo.visible = frio;
    hora = HORAS[h] ?? HORAS.manha; clima = CLIMA[tp] ?? CLIMA.sol; forca = mundo.TEMPOS.find((t) => t.id === tp)?.onda ?? 1; const { az, el } = hora.sol; const dir = new V3(Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), -Math.cos(az * RAD) * Math.cos(el * RAD)); const noite = !!hora.noite;
    const cz = clima.cinza ? new THREE.Color(clima.cinza).multiplyScalar(noite ? 0.12 : 1) : null; const mx = (c) => { const q = new THREE.Color(c); return cz ? q.lerp(cz, clima.mistura) : q; }; const topo = mx(hora.ceu[0]); const meio = mx(hora.ceu[1]); const hor = mx(hora.ceu[2]); const nev = mx(hora.nevoa);
    if (frio) { const gelo = new THREE.Color('#c4d6e2').multiplyScalar(noite ? 0.12 : 1); hor.lerp(gelo, 0.3); nev.lerp(gelo, 0.45); meio.lerp(gelo, 0.15); }
    if (!clima.sol) { hor.copy(nev); meio.lerp(nev, 0.7); topo.lerp(nev, 0.3); }
    u.uTopo.value.copy(topo); u.uMeio.value.copy(meio); u.uHor.value.copy(hor); u.uNevoa.value.copy(nev); u.uHalo.value.set(hora.halo); u.uSolDir.value.copy(dir); u.uSol.value = clima.sol ? (noite ? 0.12 : 1) : 0; u.uVeu.value = noite || !clima.sol ? 0 : 1;
    relevo.iluminar(dir, clima.sol ? (noite ? 0.3 : 0.9) : 0); ambiente.atualizar(new THREE.Color(noite ? '#05070a' : '#2f4650').multiplyScalar(0.8), hora.amb * (0.7 + 0.3 * clima.luz));
    cena.fog = new THREE.Fog(nev, clima.perto, clima.longe); sol.color.set(hora.luz); sol.intensity = hora.luzI * clima.luz * (clima.sol ? 1 : 0.55); sol.userData.dir = dir; expo = noite ? 0.95 : 0.8;
    const lz = (noite ? 0.13 : 1) * (0.45 + 0.55 * clima.luz); ux.uEspuma.value.set('#eef6f8').lerp(tmpC.set(hora.halo), noite ? 0 : 0.28).multiplyScalar(lz * (hora === HORAS.por ? 0.78 : 1)); ux.uCasco.value.set(hora.luz).multiplyScalar(lz * 0.9); ux.uForca.value = forca; ux.uChuva.value = clima.chuva ?? 0;
    matMar.color.set(hora.mar); ux.uRaso.value.set(hora.raso); if (cz) { matMar.color.lerp(cz, clima.mistura * 0.3); ux.uRaso.value.lerp(cz, clima.mistura * 0.5); } if (frio) { matMar.color.lerp(tmpC.set('#2b4a58').multiplyScalar(noite ? 0.4 : 1), 0.45); pesca.montar(tp, lz); } matFundo.color.copy(matMar.color).multiplyScalar(0.55);
    nuvens.montar(clima, cz, noite, mundo.semente(21 + s)); nuvens.cores.uPerto.value = clima.perto; nuvens.cores.uLonge.value = Math.max(clima.longe, 9500); nuvens.cores.uFogo.value.copy(nev);
    for (const [p, cl, es] of [[fumaca, '#6f7176', '#34363a'], [borrifo, '#ffffff', '#b9d3de'], [vapor, '#e4e1dd', '#8b8784']]) { p.cores.uClara.value.set(cl).multiplyScalar(lz * 1.1); p.cores.uEscura.value.set(es).multiplyScalar(lz); p.cores.uPerto.value = clima.perto; p.cores.uLonge.value = clima.longe; p.cores.uFogo.value.copy(nev); p.limpar(); }
    lua.visible = noite && clima.sol; estrelas.visible = lua.visible; const vS = clima.sol && !noite; raios.visible = vS && hora.raios > 0; raios.material.opacity = hora.raios * 0.42 * clima.luz; risco.visible = vS; risco.material.opacity = 0.32 * clima.luz; for (const q of [raios, risco]) q.material.color.set(hora.halo); raios.scale.setScalar(hora === HORAS.por ? 13000 : 10000);
    const acesa = noite || !!clima.raio; luzes.visible = acesa; for (const l of luzNavio) l.visible = acesa; for (const f of fachos) f.visible = acesa; matFacho.uniforms.f.value = noite ? 0.32 : 0.16; for (const j of [navio.userData.janelas, vila.janelas, ...Object.values(portos).map((p) => p.janelas)]) { j.material.emissive.set(acesa ? '#ffc56a' : '#000'); j.material.emissiveIntensity = noite ? 1.5 : 0.8; } holofote.intensity = acesa ? 900 : 0; for (const l of refletores) { l.visible = acesa; l.userData.i = noite ? 620 : 260; } holofote.visible = acesa;
    brasa.visible = acesa; vapor.limpar(); for (let k = 0; k < 68; k++) { if (k % 2) soprar(); vapor.atualizar(0.5, CR); }
    chuva.linhas.visible = false; rastro.limpar(); camPronta = false; clarao = 0; raioEm = 5;
  }
  const corDe = (sem, k) => CORES_CAIXA[Math.floor(mundo.semente(sem * 31 + k)() * CORES_CAIXA.length)];
  // Quantas caixas estão no navio (e a que está no ar, presa no guindaste).
  function porCarga(n, sem, cores) { caixasAbordo = n; for (let k = 0; k < n; k++) { const l = LUGARES[k]; carga.setMatrixAt(k, M(l.x, l.y, l.z)); carga.setColorAt(k, tmpC.set(k % 3 ? cores : corDe(sem, k))); } carga.count = n; carga.instanceMatrix.needsUpdate = true; carga.instanceColor.needsUpdate = true; ux.uCarga.value = n > LUGARES.length / 2 ? 6.8 : n > 0 ? 3.6 : 0; }
  function porGuindaste(portoId, g, k, sem, cores) {
    const p = mundo.porto(portoId); const bal = g && !reduzirMovimento ? Math.sin(tempo * 1.7) * 0.16 : 0; if (g) portos[portoId].guindaste.por(g, bal); solta.count = g?.leva ? 1 : 0;
    if (g?.leva) { const q = mundo.doPorto(p, g.f + bal, g.a); solta.setMatrixAt(0, M(q.x, g.y - 1.65, q.z, 0, p.s > 0 ? 0 : Math.PI)); solta.setColorAt(0, tmpC.set(k % 3 ? cores : corDe(sem, k))); solta.instanceMatrix.needsUpdate = true; solta.instanceColor.needsUpdate = true; }
  }
  function mudarQualidade(q) { qual = q; arvores.alcance(0.45 + 0.55 * q); aliviar(matMar, q < 0.9); aliviar(matChao, q < 0.7); const m = q < 0.6 ? 1024 : 2048; if (sol.shadow.mapSize.x !== m) { sol.shadow.mapSize.set(m, m); sol.shadow.map?.dispose(); sol.shadow.map = null; } }

  const fluidez = criarFluidez('navio', (p, q) => { if (pr !== p || renderer.getPixelRatio() !== p) { pr = p; renderer.setPixelRatio(p); } if (qual !== q) mudarQualidade(q); });

  // n: navio; op: { camera, porto (câmera do cais), giro e alto (arrastar o dedo), t }
  function quadro(n, dtReal, op = {}) {
    const dt = Math.min(0.1, dtReal); tempo = op.t ?? tempo + dt; u.uTempo.value = tempo; const s = Math.sin(n.rumo); const c = Math.cos(n.rumo);
    navio.position.set(n.x, n.y, n.z); navio.rotation.set(n.arfa, -n.rumo, -n.joga); navio.userData.radar.rotation.y = tempo * 1.6; navio.updateMatrixWorld(true);
    ux.uNavio.value.set(n.x, n.z, s, c); ux.uAndando.value = Math.min(1, Math.abs(n.vel) / 10); mar.position.set(Math.round(n.x / 4) * 4, 0, Math.round(n.z / 4) * 4); fundo.position.x = n.x; fundo.position.z = n.z;
    // borrifo na proa e fumaça da chaminé
    const an = Math.abs(n.vel) / 13; if (dt > 0) { if (n.vel > 3 && Math.random() < dt * 60 * (0.3 + an * 0.7)) for (const l of [-1, 1]) { const q = navio.localToWorld(tmp.set(l * (1 + Math.random() * 1.6), 0.2, 2 - NAVIO.comprimento / 2 + Math.random() * 4)); const f = 1 + forca * 0.35 * Math.max(0, -n.arfa * 9); borrifo.soltar({ x: q.x, y: q.y + 0.2, z: q.z, vx: c * l * (2.6 + Math.random() * 2) * an + s * n.vel * 0.45, vz: s * l * (2.6 + Math.random() * 2) * an - c * n.vel * 0.45, vy: (1.6 + Math.random() * 2.4) * f * an, g: 5.5, r0: 0.35, r1: 1.5 * f, vida: 1.1 + Math.random() * 0.5 }); } if (Math.random() < dt * (3 + an * 9)) { const q = navio.localToWorld(tmp.set(...navio.userData.chamine)); fumaca.soltar({ x: q.x, y: q.y, z: q.z, vx: 1.4 + Math.random(), vz: 0.5, vy: 2.2 + Math.random(), g: 0.12, r0: 0.45, r1: 3.6, vida: 3.6 }); } }
    rastro.atualizar(n, dt, tempo, forca); boias.forEach((b, k) => { const a = mundo.abrigo(b.position.x, b.position.z) * forca; b.position.y = mundo.alturaDaOnda(b.position.x, b.position.z, tempo, a); b.rotation.set(Math.sin(tempo * 0.9 + k) * 0.07 * (1 + a), 0, Math.cos(tempo * 0.7 + k) * 0.07 * (1 + a)); });

    // câmera
    const modo = op.porto ? 'porto' : op.camera ?? 'perto'; const g = op.giro ?? 0; const al = op.alto ?? 0; let duro = false; let fov = 50; const alta = H > W; const D = new V3(); const A = new V3();
    const porte = (NAVIO.comprimento / 62) ** 0.8; const emVolta = (dist0, el, az, ay) => { const dist = dist0 * porte; const a = n.rumo + az + g; const e = Math.max(0.04, Math.min(1.45, el + al)); D.set(n.x - Math.sin(a) * Math.cos(e) * dist, ay + Math.sin(e) * dist, n.z + Math.cos(a) * Math.cos(e) * dist); A.set(n.x, ay, n.z); };
    if (modo === 'porto' && op.mao) { const p = mundo.porto(op.porto); const q = mundo.doPorto(p, 8 - g * 20, op.mao.a + (alta ? 78 : 52)); D.set(q.x, (alta ? 44 : 38) + al * 60, q.z); const w = mundo.doPorto(p, alta ? 1 : 2, op.mao.a); A.set(w.x, alta ? 6 : -5, w.z); }
    else if (modo === 'porto') { const p = mundo.porto(op.porto); const k = op.giroPorto ?? 0; const q = mundo.doPorto(p, (alta ? 92 : 62) * Math.cos(k + g), -(alta ? 72 : 60) + 82 * Math.sin(k + g)); D.set(q.x, (alta ? 44 : 27) + al * 60, q.z); const w = mundo.doPorto(p, -6, 2); A.set(w.x, alta ? 15 : 12, w.z); }
    else if (modo === 'pote') { navio.localToWorld(D.set(alta ? 24 : 21, (alta ? 17 : 12) + al * 30, alta ? 25 : 20)); navio.localToWorld(A.set(3.5, alta ? 3.5 : 7.5, alta ? 3 : 2)); }
    else if (modo === 'longe') emVolta(alta ? 230 : 180, 0.27, 0, 12); else if (modo === 'lado') emVolta(alta ? 130 : 84, 0.1, -1.45, 8); else if (modo === 'cima') emVolta(alta ? 300 : 230, 1.25, 0, 0);
    else if (modo === 'ponte' || modo === 'proa') { duro = true; const q = modo === 'ponte' ? navio.userData.ponte : navio.userData.proa ?? [0, 10.5, 9 - NAVIO.comprimento / 2]; navio.localToWorld(D.set(...q)); const a = n.rumo + g; A.set(D.x + Math.sin(a) * 100, D.y - (modo === 'ponte' ? 9 : 5) + al * 80 + n.arfa * 60, D.z - Math.cos(a) * 100); fov = 62; }
    else emVolta(alta ? 128 : 96, 0.2, 0, 11);
    if (!duro) { const chao = Math.max(mundo.altura(D.x, D.z), 0) + 3 + mundo.alturaDaOnda(D.x, D.z, tempo, forca * 0.7); if (D.y < chao) D.y = chao; }
    if (!camPronta || modo !== modoAnt || duro) { olho.copy(D); alvo.copy(A); camPronta = true; modoAnt = modo; } else { const k = 1 - Math.exp(-dt * (Math.abs(g) + Math.abs(al) > 0.001 ? 9 : 2.6)); olho.lerp(D, k); alvo.lerp(A, 1 - Math.exp(-dt * 6)); }
    camera.near = duro ? 2.5 : 9; camera.fov = alta ? fov + 12 : fov; camera.position.copy(olho); camera.up.set(0, 1, 0); camera.lookAt(alvo); if (duro) camera.rotateZ(n.joga * 0.7); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    navio.userData.janelas.visible = modo !== 'ponte';

    const cp = camera.position; ceu.position.copy(cp); estrelas.position.copy(cp); const dir = sol.userData.dir; for (const q of [lua, raios, risco]) q.position.copy(cp).addScaledVector(dir, 15000); raios.material.rotation = tempo * 0.012;
    const f = modo === 'porto' ? mundo.doPorto(mundo.porto(op.porto), 0, 0) : n; sol.target.position.set(f.x, 6, f.z); sol.position.copy(sol.target.position).addScaledVector(dir, 330); sol.target.updateMatrixWorld();
    nuvens.atualizar(cp); arvores.atualizar(cp); fumaca.atualizar(dt, cp); borrifo.atualizar(dt, cp); if (Math.random() < dt) soprar(); vapor.atualizar(dt, cp);
    for (const q of ilhas) if (q.longe) { const p = Math.hypot(q.i.x - cp.x, q.i.z - cp.z) < q.i.raio + 1500 * qual + 300; q.perto.visible = p; q.longe.visible = !p; }
    for (const p of mundo.PORTOS) portos[p.id].grupo.visible = Math.hypot(p.x - cp.x, p.z - cp.z) < 3600; for (const b of boias) b.visible = Math.hypot(b.position.x - cp.x, b.position.z - cp.z) < 1800;
    const gelado = frio ? noFrio(n.z) : 0; if (frio) pesca.quadro(n, navio, dt, { tempo, forca, frio: gelado, olho: cp, op: op.pesca, soltar: (p) => borrifo.soltar(p), dentro: modo === 'ponte' });
    if (clima.chuva && gelado < 0.5 && modo !== 'ponte') { chuva.linhas.visible = true; chuva.animar(cp, dt, clima.chuva); } else chuva.linhas.visible = false;
    fachos.forEach((q, k) => { q.rotation.y = tempo * 0.55 + k * 2; }); if (holofote.intensity) { holofote.position.set(n.x - s * 10, 24, n.z + c * 10); holofote.target.position.set(n.x + s * 40, 2, n.z - c * 40); holofote.target.updateMatrixWorld(); }
    if (refletores[0].visible) { const p = mundo.PORTOS.reduce((a, b) => (Math.hypot(a.x - n.x, a.z - n.z) < Math.hypot(b.x - n.x, b.z - n.z) ? a : b)); for (const l of refletores) { const q = mundo.doPorto(p, -26, l.userData.a); l.position.set(q.x, 25, q.z); l.intensity = l.userData.i; } }
    // relâmpago: um clarão rápido e, depois, o trovão
    let ev = null; if (clima.raio) { raioEm -= dt; if (raioEm < 0) { raioEm = 6 + Math.random() * 9; clarao = reduzirMovimento ? 0.25 : 1; trovao = 0.6 + Math.random() * 1.6; } if (trovao !== null && (trovao -= dt) < 0) { trovao = null; ev = 'trovao'; } } clarao = Math.max(0, clarao - dt * 2.2); renderer.toneMappingExposure = expo * (1 + clarao * 0.9 * (0.75 + 0.25 * Math.sin(clarao * 26)));
    renderer.render(cena, camera);
    // aparelho sofrendo: baixa a resolução e o detalhe aos poucos
    fluidez.medir(dtReal);
    const cd = camera.getWorldDirection(tmp); return { evento: ev, rumoCamera: ((Math.atan2(cd.x, -cd.z) / RAD) + 360) % 360 };
  }
  return {
    montar, quadro, porCarga, porGuindaste, porAlvo, mudarQualidade, soltarCamera() { camPronta = false; },
    redimensionar(w, h, dpr) { W = Math.max(1, w); H = Math.max(1, h); renderer.setSize(W, H, false); fluidez.tamanho(W, H, dpr); camera.aspect = W / H; camera.updateProjectionMatrix(); },
    info: () => ({ desenhos: renderer.info.render.calls, triangulos: renderer.info.render.triangles, qual, pr, arvores: arvores.total, caixasAbordo }),
    destruir() { ambiente.destruir(); relevo.destruir(); descartar(cena); for (const x of desc) x.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}
