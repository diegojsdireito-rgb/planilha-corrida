// O acabamento da corrida: deixa o cenário mais bonito e com cara de verdade, sem perder o jeito de
// desenho animado. Não troca os materiais: acrescenta relevo, manchas, reflexos e sombra nos cantos
// aos materiais "toon" que já existem, por isso pesa pouco no celular.
import { THREE, LARG_RUA, CALCADA, toonFixo, fundir, pCil } from './base.js';
import { texRuido } from './natureza.js';

// valores usados por todos os materiais (um só objeto: mudou aqui, mudou em todos)
export const U = {
  uRuido: { value: null }, uDist: { value: 0 }, uTempo: { value: 0 },
  uTopo: { value: new THREE.Color() }, uMeio: { value: new THREE.Color() }, uHor: { value: new THREE.Color() },
  uNuvens: { value: 1 }, uSolCeu: { value: 1 },
};

const GLSL_CEU = `
uniform vec3 uTopo, uMeio, uHor; uniform float uNuvens, uSolCeu, uTempo; uniform sampler2D uRuido;
const vec3 SOL = vec3(-0.42, 0.30, 0.857);
vec3 ceuDe(vec3 d) {
  float h = max(d.y, 0.0);
  vec3 c = mix(uHor, uMeio, smoothstep(0.0, 0.17, h)); c = mix(c, uTopo, smoothstep(0.13, 0.5, h));
  float s = max(dot(d, SOL), 0.0);
  c += vec3(1.0, 0.78, 0.5) * (pow(s, 10.0) * 0.22 + pow(s, 90.0) * 0.4) * uSolCeu;
  return c;
}`;

// O que cada superfície ganha. p: posição na pista (acompanha a corrida), vMundo: posição na cena.
const TIPOS = {
  // asfalto: manchas, remendos, brilho molhado aqui e ali e a sombra junto do meio-fio
  asfalto: `
    vec4 a = texture2D(uRuido, p * 0.5); vec4 b = texture2D(uRuido, p * 0.125 + 0.3); vec4 f = texture2D(uRuido, p * 2.0);
    c *= 0.86 + 0.2 * b.a + 0.16 * (a.r - 0.5) + ((f.g + f.b) - 1.0) * 0.34 * perto;
    c *= mix(0.72, 1.0, smoothstep(0.0, 0.55, ${(LARG_RUA / 2).toFixed(2)} - abs(p.x)));
    poca = smoothstep(0.735, 0.8, b.r + (a.r - 0.5) * 0.12) * 0.7; c *= 1.0 - poca * 0.35;`,
  // terra, areia e neve pisada: ondulações
  terra: `
    vec4 a = texture2D(uRuido, p * 0.5); vec4 b = texture2D(uRuido, p * 0.125 + 0.3); vec4 f = texture2D(uRuido, p * 1.5);
    c *= 0.9 + 0.18 * b.a + ((a.g + a.b) - 1.0) * 0.5 + ((f.g + f.b) - 1.0) * 0.3 * perto;
    c *= mix(0.8, 1.0, smoothstep(0.0, 0.5, ${(LARG_RUA / 2).toFixed(2)} - abs(p.x)));`,
  // chocolate, tábuas e lajotas: superfície lisa, com um brilho leve
  liso: `
    vec4 a = texture2D(uRuido, p * 0.5); vec4 b = texture2D(uRuido, p * 0.125 + 0.3);
    c *= 0.92 + 0.14 * b.a + ((a.g + a.b) - 1.0) * 0.2;
    c *= mix(0.78, 1.0, smoothstep(0.0, 0.5, ${(LARG_RUA / 2).toFixed(2)} - abs(p.x)));
    poca = 0.16 + 0.2 * b.r;`,
  calcada: `
    vec4 a = texture2D(uRuido, p * 0.5); vec4 b = texture2D(uRuido, p * 0.125 + 0.6); vec4 f = texture2D(uRuido, p * 2.0);
    c *= 0.88 + 0.2 * b.a + ((f.g + f.b) - 1.0) * 0.3 * perto + (a.r - 0.5) * 0.12;
    c *= mix(0.62, 1.0, smoothstep(0.0, 0.9, ${(LARG_RUA / 2 + CALCADA).toFixed(2)} - abs(p.x)));`,
  terreno: `
    vec4 a = texture2D(uRuido, p * 0.25); vec4 b = texture2D(uRuido, p * 0.0625); vec4 f = texture2D(uRuido, p * vec2(2.0, 1.0));
    c *= 0.78 + 0.34 * b.a + (a.r - 0.5) * 0.3 + ((f.g + f.b) - 1.0) * 0.5 * perto;`,
  // parede com janelas (3 por 6 em cada repetição): reboco, sujeira da chuva e o céu refletido no vidro
  parede: `
    vec2 q = abs(vNor.x) > 0.5 ? vMundo.zy + vec2(uDist, 0.0) : vMundo.xy;
    vec4 a = texture2D(uRuido, q * 0.25); vec4 b = texture2D(uRuido, q * vec2(0.25, 0.03125)); vec4 f = texture2D(uRuido, q);
    vec2 j = fract(vMapUv * vec2(3.0, 6.0)); vec2 m = step(vec2(0.24, 0.24), j) * step(j, vec2(0.76, 0.8)); float vidro = m.x * m.y;
    c *= mix(0.9 + 0.12 * a.a + (b.r - 0.5) * 0.22 + ((f.g + f.b) - 1.0) * 0.3 * perto, 1.0, vidro);
    c *= mix(0.6, 1.0, smoothstep(0.0, 2.6, vMundo.y)); poca = vidro * 0.75;`,
  liso2: `
    vec4 a = texture2D(uRuido, (vMundo.xy + vMundo.zy) * 0.25 + vec2(uDist * 0.25, 0.0)); c *= 0.88 + 0.24 * a.r;
    c *= mix(0.65, 1.0, smoothstep(0.0, 1.6, vMundo.y));`,
  folha: `
    vec3 l = vLocal; vec4 a = texture2D(uRuido, l.xy * 0.55 + l.z * 0.2); vec4 b = texture2D(uRuido, l.zy * 0.55 + 0.4);
    float fo = vNor.y * 0.0 + a.r * abs(vNor.z) + b.r * (1.0 - abs(vNor.z));
    c *= 0.62 + 0.8 * smoothstep(0.25, 0.75, fo);`,
  agua: `
    vec2 o = p * 0.125; vec4 a = texture2D(uRuido, o + uTempo * vec2(0.012, 0.02)); vec4 b = texture2D(uRuido, o * 2.0 - uTempo * vec2(0.02, 0.014));
    vec2 inc = (a.gb + b.gb - 1.0); onda = vec3(inc.x, 0.0, inc.y) * 0.5; c *= 0.82 + 0.5 * (a.r * b.r) * 1.6; poca = 0.8;`,
};

// Acrescenta o acabamento a um material. Os sombreadores são poucos: um para cada tipo.
export function caprichar(mat, tipo) {
  U.uRuido.value ??= texRuido();
  const antes = mat.customProgramCacheKey?.() ?? '';
  mat.customProgramCacheKey = () => `capricho-${tipo}-${antes.length}`;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    const inst = '\n#ifdef USE_INSTANCING\n pm = instanceMatrix * pm;\n#endif\n';
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMundo, vLocal, vNor; uniform float uTempo;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLocal = position; vNor = normal;
        ${tipo === 'folha' ? 'transformed.x += sin(uTempo * 1.7 + modelMatrix[3].x + position.z) * 0.025 * max(position.y - 0.9, 0.0);' : ''}
        vec4 pm = vec4(transformed, 1.0); ${inst} vMundo = (modelMatrix * pm).xyz;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vMundo, vLocal, vNor; uniform float uDist;${GLSL_CEU}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float poca = 0.0; vec3 onda = vec3(0.0);
        { vec2 p = vec2(vMundo.x, vMundo.z + uDist); float perto = 1.0 - smoothstep(12.0, 34.0, vMundo.z); vec3 c = diffuseColor.rgb;
          ${TIPOS[tipo]}
          diffuseColor.rgb = max(c, 0.0); }`)
      .replace('#include <opaque_fragment>', `
        if (poca > 0.01) {
          vec3 olhar = normalize(vMundo - cameraPosition); vec3 nn = normalize(vNorMundo() + onda);
          vec3 r = reflect(olhar, nn); r.y = abs(r.y);
          float fr = 0.08 + 0.92 * pow(1.0 - max(dot(-olhar, nn), 0.0), 3.0);
          outgoingLight = mix(outgoingLight, ceuDe(r), clamp(fr * poca, 0.0, 0.85));
        }
        #include <opaque_fragment>`)
      .replace('void main() {', 'vec3 vNorMundo() { return normalize(vNor); }\nvoid main() {');
    // o chão é um plano deitado: a normal dele no mundo é sempre para cima
    if (['asfalto', 'terra', 'liso', 'agua', 'terreno'].includes(tipo)) s.fragmentShader = s.fragmentShader.replace('return normalize(vNor); }', 'return vec3(0.0, 1.0, 0.0); }');
  };
  return mat;
}

// A cúpula do céu: degradê, clarão do sol, nuvens fofas e, na Lua, estrelas.
export function criarCupula() {
  U.uRuido.value ??= texRuido();
  const mat = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 q = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = q.xyww; }',
    fragmentShader: `varying vec3 vD;${GLSL_CEU}
void main() {
  vec3 d = normalize(vD); vec3 c = ceuDe(d);
  float h = max(d.y, 0.0);
  if (uNuvens > 0.0) {
    vec2 q = d.xz / (h + 0.22);
    float n = texture2D(uRuido, q * 0.16 + vec2(uTempo * 0.0011, 0.0)).r * 0.65 + texture2D(uRuido, q * 0.47 + vec2(uTempo * 0.0017, 0.3)).r * 0.35;
    float luz = texture2D(uRuido, q * 0.16 + vec2(uTempo * 0.0011 + 0.012, 0.018)).r;
    float m = smoothstep(0.5, 0.68, n) * smoothstep(0.015, 0.12, h) * uNuvens;
    c = mix(c, mix(vec3(1.0, 0.985, 0.96), mix(uMeio, vec3(0.8), 0.45), smoothstep(-0.06, 0.12, luz - n + 0.05)), m * 0.88);
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), mat);
  m.frustumCulled = false; m.renderOrder = 10; // por último: só pinta onde não tem nada na frente
  return m;
}

// ---------- Árvores: uma peça só, com a copa irregular e clara em cima ----------
const GUARDADAS = new Map();
let MAT_FOLHA = null;
export const matFolha = () => {
  if (!MAT_FOLHA) { MAT_FOLHA = caprichar(toonFixo(0xffffff, { vertexColors: true, name: 'folha' }), 'folha'); }
  return MAT_FOLHA;
};
const treme = (x, y, z) => Math.sin(x * 7.1 + y * 3.3) * Math.cos(z * 6.3 - y * 5.2) + 0.5 * Math.sin(z * 13 + x * 11 + y * 9);
function amassar(g, r, forca) {
  const p = g.attributes.position;
  for (let k = 0; k < p.count; k++) { const x = p.getX(k); const y = p.getY(k); const z = p.getZ(k); const f = 1 + forca * treme(x / r, y / r, z / r); p.setXYZ(k, x * f, y * f, z * f); }
  return g;
}
// escurece embaixo e por dentro, clareia em cima
function pintar(g, y0, y1, desde = 0) {
  const p = g.attributes.position; const c = g.attributes.color;
  for (let k = 0; k < p.count; k++) { const y = p.getY(k); if (y < desde) continue; const f = 0.6 + 0.62 * Math.min(1, Math.max(0, (y - y0) / (y1 - y0))); c.setXYZ(k, c.getX(k) * f, c.getY(k) * f, c.getZ(k) * f * 0.92); }
  return g;
}
export function geoArvore(cor, variante) {
  const chave = `r${cor}-${variante}`; let g = GUARDADAS.get(chave);
  if (!g) {
    const partes = [pCil(0.075, 0.16, 1.5, 0x7a5236, [0, 0.75, 0], undefined, 8), pCil(0.035, 0.06, 0.7, 0x7a5236, [0.2, 1.35, 0], [0, 0, -0.7], 6), pCil(0.035, 0.06, 0.7, 0x7a5236, [-0.2, 1.3, 0.05], [0, 0, 0.7], 6)];
    const bolas = [[0, 2.0, 0, 0.74, 3], [-0.42, 1.6, 0.1, 0.5, 2], [0.42, 1.66, -0.06, 0.52, 2], [0.05, 1.62, 0.42, 0.46, 2], [-0.05, 1.68, -0.42, 0.48, 2]];
    bolas.forEach(([x, y, z, r, d], k) => partes.push({ g: amassar(new THREE.IcosahedronGeometry(r, d), r, 0.055), c: cor, p: [x, y, z], r: [0, variante * 1.7 + k, 0] }));
    g = pintar(fundir(partes), 1.15, 2.7, 1.12); GUARDADAS.set(chave, g);
  }
  return g;
}
export function geoPinheiro(neve) {
  const chave = `p${neve}`; let g = GUARDADAS.get(chave);
  if (!g) {
    const partes = [pCil(0.09, 0.14, 0.9, 0x644127, [0, 0.45, 0], undefined, 8)]; const N = 6;
    for (let k = 0; k < N; k++) {
      const r = 1.12 - k * 0.165; const y = 0.98 + k * 0.36;
      const cone = new THREE.ConeGeometry(r, 0.86, 18, 2, false); const p = cone.attributes.position;
      // barra das folhas recortada, com as pontas caídas
      for (let v = 0; v < p.count; v++) { const x = p.getX(v); const z = p.getZ(v); const a = Math.atan2(z, x); const ra = Math.hypot(x, z) / r; const f = 1 + 0.13 * Math.sin(a * 9 + k) * ra; p.setXYZ(v, x * f, p.getY(v) - 0.1 * ra * ra * (1 + Math.sin(a * 9 + k)), z * f); }
      partes.push({ g: cone, c: 0x2f7d46, p: [0, y, 0], r: [0, k * 0.7, 0] });
      if (neve) { const n = new THREE.ConeGeometry(r * 0.93, 0.74, 18, 1, true); partes.push({ g: n, c: 0xf6fbff, p: [0, y + 0.13, 0], r: [0, k * 0.7, 0] }); }
    }
    g = pintar(fundir(partes), 0.6, 3.2, 0.6); GUARDADAS.set(chave, g);
  }
  return g;
}
export const recursosDoCapricho = () => new Set(GUARDADAS.values());

// ---------- Montanhas ao fundo: encosta irregular, pedra e neve nos vértices ----------
export function geoMontanha(alt, cor, neve) {
  const g = new THREE.ConeGeometry(alt * 0.9, alt, 40, 16, true); const p = g.attributes.position;
  const cores = new Float32Array(p.count * 3); const base = new THREE.Color(cor); const pedra = new THREE.Color(cor).lerp(new THREE.Color(0x8c8a88), 0.6); const c = new THREE.Color(); const branco = new THREE.Color(0xffffff);
  const giro = Math.random() * 6;
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k); const y = p.getY(k); const z = p.getZ(k); const a = Math.atan2(z, x) + giro; const h = y / alt + 0.5;
    const crista = Math.abs(Math.sin(a * 2.5 + h * 1.3)) * 0.2 + Math.abs(Math.sin(a * 6 - h * 4)) * 0.1; const meio = Math.sin(Math.min(1, h * 1.02) * Math.PI);
    const f = 1 - 0.16 + crista - 0.2 * meio * (1 - crista * 2); p.setXYZ(k, x * f, y + alt * 0.05 * Math.sin(a * 5 + h * 9) * meio, z * f);
    c.copy(base).lerp(pedra, Math.min(1, Math.max(0, (h - 0.35) * 2.2 + crista)));
    if (neve && h > 0.52 + 0.13 * Math.sin(a * 7) + 0.05 * Math.sin(a * 17)) c.lerp(branco, 0.92);
    c.multiplyScalar(0.78 + crista * 1.1); cores.set([c.r, c.g, c.b], k * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cores, 3)); g.computeVertexNormals();
  return g;
}
