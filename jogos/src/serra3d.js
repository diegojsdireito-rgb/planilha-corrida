// O desenho do Guardiões da Serra: a serra nevada, a vila, os robôs, as bolas de neve e a luneta.
// As regras estão em serra.js; aqui só se mostra o que aconteceu.
import { THREE, texturaPura } from './3d/base.js';
import { uniformesDoCeu, criarCeu, criarAmbiente, criarSombraDoRelevo, naturalizar, aliviar, pbr, criarTufos } from './3d/natureza.js';
import { criarFluidez } from './3d/fluidez.js';
import { juntar, M, FORMAS } from './voo3d-pecas.js';
import { modelosDeArvore } from './voo3d-arvores.js';
import * as S from './serra.js';

const HORAS = {
  manha: { sol: [-0.62, 0.36, -0.3], cor: '#ffe2b8', forca: 2.5, topo: '#2f6fb8', meio: '#86b8e2', hor: '#e6e3da', nevoa: '#b4c3d6', halo: '#ffd9a0', amb: 0.62 },
  dia: { sol: [0.5, 0.72, 0.25], cor: '#fff4e2', forca: 2.25, topo: '#1f62b4', meio: '#6fabe0', hor: '#cfe2f0', nevoa: '#a9bdd2', halo: '#fff0d0', amb: 0.5 },
  tarde: { sol: [0.72, 0.36, -0.12], cor: '#ffd79a', forca: 2.8, topo: '#2c62a8', meio: '#8db4d8', hor: '#f0dcc0', nevoa: '#b6bccb', halo: '#ffca80', amb: 0.58 },
  por: { sol: [-0.8, 0.17, -0.42], cor: '#ff9d58', forca: 2.9, topo: '#2a3f80', meio: '#8a7fb4', hor: '#ffb27a', nevoa: '#c39fae', halo: '#ff9a50', amb: 0.52 },
};
// Névoa que fica no fundo do vale: conta quanto dela existe entre a câmera e o ponto.
const NEVOA = 'uniform float uVale; float noVale(vec3 p) { float a = cameraPosition.y; float b = p.y; float d = length(p - cameraPosition); float H = 24.0; float q = (b - a) / H; float m = abs(q) < 0.01 ? exp(-a / H) : exp(-a / H) * (1.0 - exp(-q)) / q; float o = texture2D(uRuido, p.xz * 0.0021 + uTempo * vec2(0.0016, 0.0007)).r; return 1.0 - exp(-m * d * uVale * 0.016 * (0.45 + 1.1 * o)); }';
const FIM = 'outgoingLight = mix(outgoingLight, corDaNevoa(normalize(vMundo - cameraPosition)), noVale(vMundo));';

// ---------- Robôs ----------
const { caixa, cilindro } = FORMAS; const bola = new THREE.SphereGeometry(1, 18, 12); const tubo = new THREE.CylinderGeometry(1, 1, 1, 18); const cone = new THREE.ConeGeometry(1, 1, 14); const aro = new THREE.TorusGeometry(1, 0.12, 8, 22);
const PINTURA = { comum: ['#3f8fb5', '#e9eef0', '#2b3640'], rapido: ['#f0b21e', '#fff3cf', '#3a3022'], blindado: ['#8b4a2f', '#c9b9a4', '#2e2c30'] };
function pecasDoRobo(tipo) { // medidas para um robô de 1 de altura; a frente é +z
  const [A, B, C] = PINTURA[tipo]; const g = tipo === 'blindado' ? 1.18 : tipo === 'rapido' ? 0.86 : 1; const p = (geo, matriz, cor) => ({ geo, matriz, cor });
  const corpo = [p(bola, M(0, 0.47, 0, 0, 0, 0, 0.235 * g, 0.2, 0.2 * g), A), p(tubo, M(0, 0.44, 0, 0, 0, 0, 0.238 * g, 0.05, 0.203 * g), C), p(bola, M(0, 0.76, 0.01, 0, 0, 0, 0.185 * g, 0.15, 0.17 * g), A), p(tubo, M(0, 0.625, 0, 0, 0, 0, 0.11, 0.06, 0.11), C),
    p(bola, M(0, 0.755, 0.075 * g, 0, 0, 0, 0.15 * g, 0.105, 0.12 * g), C), ...[-1, 1].flatMap((l) => [p(bola, M(l * 0.06 * g, 0.765, 0.175 * g, 0, 0, 0, 0.036, 0.042, 0.03), '#f4fbff'), p(bola, M(l * 0.057 * g, 0.763, 0.2 * g, 0, 0, 0, 0.017, 0.021, 0.013), '#15191d'), p(tubo, M(l * 0.19 * g, 0.76, 0, 0, 0, Math.PI / 2, 0.05, 0.05, 0.05), B)]),
    p(tubo, M(0, 0.9, 0.06, 0.25, 0, 0, 0.018, 0.07, 0.018), C), p(caixa, M(0, 0.5, 0.185 * g, -0.1, 0, 0, 0.15, 0.09, 0.04), B), p(tubo, M(0.035, 0.5, 0.21 * g, Math.PI / 2 - 0.1, 0, 0, 0.022, 0.02, 0.022), C), p(caixa, M(-0.035, 0.5, 0.21 * g, 0, 0, 0, 0.04, 0.012, 0.012), C)];
  if (tipo === 'blindado') corpo.push(p(bola, M(0, 0.52, -0.02, 0, 0, 0, 0.3, 0.17, 0.25), B), p(tubo, M(0, 0.6, 0, 0, 0, 0, 0.26, 0.035, 0.22), C), p(bola, M(0, 0.83, -0.02, 0, 0, 0, 0.225, 0.1, 0.205), B), ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => p(bola, M(Math.cos(k * 0.785) * 0.262, 0.6, Math.sin(k * 0.785) * 0.222, 0, 0, 0, 0.017, 0.017, 0.017), '#e8ddca')));
  if (tipo === 'rapido') corpo.push(p(cone, M(0, 0.83, -0.17, -1.9, 0, 0, 0.05, 0.22, 0.03), C), p(tubo, M(0, 0.76, 0, 0.12, 0, 0, 0.164, 0.03, 0.152), '#c8372d'));
  if (tipo === 'comum') corpo.push(p(tubo, M(0, 0.665, 0, 0, 0, 0, 0.15, 0.05, 0.14), '#d8572e'), p(caixa, M(0.09, 0.57, 0.17, -0.15, 0, 0.1, 0.055, 0.16, 0.025), '#d8572e'));
  const perna = [p(tubo, M(0, -0.13, 0, 0, 0, 0, 0.04 * g, 0.26, 0.04 * g), C), p(bola, M(0, -0.12, 0, 0, 0, 0, 0.052 * g, 0.05, 0.052 * g), B), p(bola, M(0, -0.275, 0.03, 0, 0, 0, 0.088 * g, 0.045, 0.125 * g), A)];
  const braco = [p(bola, M(0, 0, 0, 0, 0, 0, 0.06 * g, 0.06, 0.06 * g), B), p(tubo, M(0, -0.1, 0, 0, 0, 0, 0.03 * g, 0.2, 0.03 * g), C), p(bola, M(0, -0.21, 0, 0, 0, 0, 0.05 * g, 0.055, 0.05 * g), A)];
  return { corpo: juntar(corpo), perna: juntar(perna), braco: juntar(braco), g };
}
const geoBoneco = () => juntar([{ geo: bola, matriz: M(0, 0.2, 0, 0, 0, 0, 0.36, 0.29, 0.36), cor: '#f4f8ff' }, { geo: bola, matriz: M(0, 0.55, 0, 0, 0, 0, 0.26, 0.23, 0.26), cor: '#f4f8ff' }, { geo: bola, matriz: M(0, 0.84, 0, 0, 0, 0, 0.18, 0.17, 0.18), cor: '#f4f8ff' }, { geo: cone, matriz: M(0, 0.84, 0.26, Math.PI / 2, 0, 0, 0.035, 0.2, 0.035), cor: '#e8772a' },
  ...[-1, 1].map((l) => ({ geo: bola, matriz: M(l * 0.065, 0.89, 0.155, 0, 0, 0, 0.02, 0.02, 0.02), cor: '#1c2026' })), ...[0.47, 0.58].map((y) => ({ geo: bola, matriz: M(0, y, 0.25, 0, 0, 0, 0.02, 0.02, 0.02), cor: '#1c2026' })), { geo: aro, matriz: M(0, 0.71, 0, Math.PI / 2, 0, 0, 0.17, 0.17, 0.32), cor: '#c8372d' }]);

export function criarCena(canvas, { reduzirMovimento = false } = {}) {
  let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); if (!renderer.getContext()) throw new Error('sem contexto'); } catch { return null; }
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.CustomToneMapping; const lixo = []; const guardar = (x) => { lixo.push(x); return x; };
  const cena = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 4000); camera.rotation.order = 'YXZ'; cena.add(camera); const sol = new THREE.DirectionalLight(0xffffff, 2.6); cena.add(sol, sol.target);
  const relevo = criarSombraDoRelevo({ x0: -760, x1: 760, z0: -1260, z1: 140 }, 10, S.altura); const u = { ...uniformesDoCeu(), ...relevo.u, uVale: { value: 0.2 } };
  const ceu = criarCeu(u, 3000); guardar(ceu.geometry); guardar(ceu.material); cena.add(ceu); const ambiente = criarAmbiente(renderer, cena, u);

  // ---------- O chão: neve em camadas em cima da pedra ----------
  const matChao = guardar(naturalizar(pbr('#ffffff'), u, 'serra-chao', { decl: `${NEVOA} float pedraA = 0.0; vec3 rel = vec3(0.0);`,
    cor: `{ vec3 n = normalize(vNormalMundo); float dist = length(vMundo - cameraPosition);
  vec4 g1 = texture2D(uRuido, vMundo.xz * 0.0043); vec4 g2 = texture2D(uRuido, mat2(0.8, 0.6, -0.6, 0.8) * vMundo.xz * 0.023); vec4 g3 = texture2D(uRuido, mat2(0.26, 0.966, -0.966, 0.26) * vMundo.zx * 0.13);
  float lad = 1.0 - n.y + (g2.r - 0.5) * 0.2 + (g1.r - 0.5) * 0.14 + (g3.r - 0.5) * 0.08; pedraA = smoothstep(0.21, 0.33, lad);
  vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z; vec2 tz = mat2(0.94, 0.34, -0.34, 0.94) * vMundo.zy + (g1.gb - 0.5) * 60.0; vec2 tx = mat2(0.9, -0.43, 0.43, 0.9) * vMundo.xy + (g1.gb - 0.5) * 60.0; vec4 pa = texture2D(uRuido, tz * vec2(0.0037, 0.0083)) * w.x + g2 * w.y + texture2D(uRuido, tx * vec2(0.0037, 0.0083)) * w.z;
#ifdef LEVE
  vec4 pb = g3;
#else
  vec4 pb = texture2D(uRuido, tz * vec2(0.019, 0.034)) * w.x + g3 * w.y + texture2D(uRuido, tx * vec2(0.019, 0.034)) * w.z;
#endif
  vec3 pedra = mix(vec3(0.05, 0.052, 0.062), vec3(0.27, 0.255, 0.25), clamp(0.4 + (pa.r - 0.5) * 0.9 + (pb.r - 0.5) * 0.8, 0.0, 1.0));
  pedra = mix(pedra, vec3(0.8, 0.85, 0.93), smoothstep(0.52, 0.66, pb.a * 0.5 + pa.r * 0.3 + n.y * 0.35) * 0.75);
  vec3 neve = mix(vec3(0.74, 0.8, 0.9), vec3(0.9, 0.92, 0.95), clamp(0.5 + (g2.r - 0.5) * 1.3 + (g3.r - 0.5) * 0.5, 0.0, 1.0));
  diffuseColor.rgb = mix(neve, pedra, pedraA); float fino = 1.0 - smoothstep(60.0, 520.0, dist);
  rel = vec3((g3.g - 0.5) * 0.5 * fino + (g2.g - 0.5) * 0.45, 0.0, (g3.b - 0.5) * 0.5 * fino + (g2.b - 0.5) * 0.45) * (1.0 - pedraA) + vec3((pb.g - 0.5) * 1.2, (pa.b - 0.5) * 0.9, (pb.b - 0.5) * 1.2) * pedraA; }`,
    aspero: 'roughnessFactor = mix(0.62, 0.88, pedraA);', normal: 'normal = normalize((viewMatrix * vec4(normalize(normalize(vNormalMundo) + rel), 0.0)).xyz);', fim: FIM }));
  { // malha em leque: pertinho os pontos são juntos; longe, afastados
    const NA = 300; const NR = 190; const pos = new Float32Array((NA + 1) * (NR + 1) * 3); const idx = [];
    for (let j = 0; j <= NR; j++) { const r = 1.2 * (1500 / 1.2) ** (j / NR); for (let i = 0; i <= NA; i++) { const a = (i / NA - 0.5) * 3.7; const x = Math.sin(a) * r; const z = -Math.cos(a) * r; pos.set([x, S.altura(x, z), z], (j * (NA + 1) + i) * 3); } }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i; const b = a + NA + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = guardar(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const chao = new THREE.Mesh(g, matChao); chao.frustumCulled = false; cena.add(chao);
  }
  const texSombra = guardar(texturaPura(48, (x, y) => [0.1, 0.16, 0.3, 0.5 * Math.max(0, 1 - Math.hypot(x, y)) ** 1.1])); const matSombra = guardar(new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: false })); const geoSombra = guardar(new THREE.PlaneGeometry(2, 2)); geoSombra.rotateX(-Math.PI / 2);
  const Y = new THREE.Vector3(0, 1, 0); const vn = new THREE.Vector3(); const q1 = new THREE.Quaternion(); const m4 = new THREE.Matrix4(); const v1 = new THREE.Vector3(); const v2 = new THREE.Vector3();
  const encosta = (x, z) => vn.set(S.altura(x - 1.5, z) - S.altura(x + 1.5, z), 3, S.altura(x, z - 1.5) - S.altura(x, z + 1.5)).normalize();

  // ---------- Pinheiros com neve nos galhos ----------
  const ARV = modelosDeArvore(guardar, u); const matPinho = guardar(naturalizar(pbr('#ffffff', { vertexColors: true, map: ARV.mat.map, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85 }), u, 'serra-pinho', { decl: NEVOA,
    cor: 'diffuseColor.rgb = mix(diffuseColor.rgb * 0.75, vec3(0.86, 0.9, 0.96), smoothstep(0.42, 0.68, diffuseColor.g * 0.75 + normalize(vNormalMundo).y * 0.4 + (texture2D(uRuido, vMundo.xy * 0.11 + vMundo.z * 0.07).r - 0.5) * 0.5) * 0.85);', normal: 'normal = normalize((viewMatrix * vec4(normalize(vNormalMundo), 0.0)).xyz);', fim: FIM }));
  const pinhoLonge = guardar((() => { const partes = [{ geo: cilindro, matriz: M(0, 1, 0, 0, 0, 0, 0.28, 2, 0.28), cor: '#4a382e' }];
    for (let k = 0; k < 5; k++) { const g = new THREE.ConeGeometry(1, 1, 14, 1, true); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const f = i % 2 ? 1 : 0.68; p.setXYZ(i, p.getX(i) * f, p.getY(i) + (i % 2 ? -0.06 : 0.1), p.getZ(i) * f); } g.computeVertexNormals(); const q = 1 - k * 0.17; partes.push({ geo: g, matriz: M(0, 2.7 + k * 1.75, 0, 0, k * 1.3, 0, 2.9 * q, 3 - k * 0.12, 2.9 * q), cor: '#ffffff' }); }
    return juntar(partes); })());
  const matLonge = guardar(naturalizar(pbr('#ffffff', { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), u, 'serra-pinho-longe', { decl: NEVOA, cor: `{ float n = texture2D(uRuido, vMundo.xz * 0.16 + vMundo.y * 0.09).r; float f = texture2D(uRuido, vec2(vMundo.x + vMundo.z, vMundo.y * 0.35) * 0.4).r; diffuseColor.rgb = mix(diffuseColor.rgb * 0.34 * (0.45 + f), vec3(0.84, 0.89, 0.96), smoothstep(0.52, 0.66, n * 0.62 + f * 0.24 + normalize(vNormalMundo).y * 0.28) * 0.92); }`, fim: FIM }));
  const matas = []; {
    const r = S.semente(41); const LP = S.CAMINHOS.flatMap((c) => c.filter((_, k) => k % 5 === 0).map(([x, z]) => [Math.atan2(x, -z), Math.hypot(x, z)])); const perto = []; const longe = [];
    for (let k = 0; k < 9000 && perto.length + longe.length < 1150; k++) {
      const a = (r() - 0.5) * 2.7; const d = 95 + r() ** 0.8 * 620; const x = Math.sin(a) * d; const z = -Math.cos(a) * d; const y = S.altura(x, z); if (y > 235 || encosta(x, z).y < 0.8) continue; if (Math.sin(x * 0.021 + 2) * Math.cos(z * 0.017) + r() * 1.1 < 0.35) continue;
      if (S.LUZES.concat(S.CASAS.map(([cx, cz]) => ({ x: cx, z: cz }))).some((l) => Math.hypot(l.x - x, l.z - z) < 13) || !S.longeDosCaminhos(x, z, 8)) continue; if (LP.some(([b, e]) => Math.abs(b - a) < 0.012 + 4 / d && e > d - 6 && e < d + 75)) continue; // nunca na frente de um caminho
      if (d < 210 && Math.abs(a) < 0.33 && d < 150) continue; (d < 190 ? perto : longe).push([x, y, z, 0.75 + r() * 0.65, r() * 6.28]);
    }
    const todas = [...perto, ...longe]; const cor = new THREE.Color(); const cores = ['#6d8f78', '#7d9a80', '#5d8070'];
    for (const [lista, geo, mat] of [[perto, ARV.pinheiro.perto, matPinho], [longe, pinhoLonge, matLonge]]) { const im = new THREE.InstancedMesh(geo, mat, Math.max(1, lista.length)); lista.forEach(([x, y, z, s, g], k) => { im.setMatrixAt(k, m4.compose(v1.set(x, y - 0.3, z), q1.setFromAxisAngle(Y, g), v2.set(s, s * 1.1, s))); im.setColorAt(k, cor.set(cores[k % 3])); }); im.count = lista.length; im.frustumCulled = false; im.userData.total = lista.length; cena.add(im); matas.push(im); }
    const so = new THREE.InstancedMesh(geoSombra, matSombra, todas.length); todas.forEach(([x, y, z, s], k) => { const n = encosta(x, z).clone(); so.setMatrixAt(k, m4.compose(v1.set(x, y + 0.12, z), q1.setFromUnitVectors(Y, n), v2.set(4.6 * s, 1, 4.6 * s))); }); so.frustumCulled = false; so.renderOrder = 1; cena.add(so); matas.push(so); so.userData.total = todas.length;
  }

  // ---------- A vila ----------
  const matPeca = guardar(naturalizar(pbr('#ffffff', { vertexColors: true, roughness: 0.8 }), u, 'serra-peca', { decl: NEVOA, fim: FIM })); const matLuz = guardar(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc466').multiplyScalar(1.7), fog: false }));
  { const p = []; const jan = []; const parede = ['#a8674a', '#c79a62', '#8a5a44', '#b5b0a4']; const telhado = new THREE.CylinderGeometry(1, 1, 1, 3);
    for (const [x, z, g, c] of S.CASAS) { const b = new THREE.Matrix4().makeTranslation(x, S.altura(x, z) - 0.6, z).multiply(new THREE.Matrix4().makeRotationY(g)); const em = (m) => b.clone().multiply(m); const L = 7.5 + c; const add = (geo, m, cor) => p.push({ geo, matriz: em(m), cor });
      add(caixa, M(0, 2.6, 0, 0, 0, 0, L, 5.2, 6.5), parede[c]); add(caixa, M(0, 0.7, 0, 0, 0, 0, L + 0.5, 1.4, 7), '#7d7a78'); for (const s of [-1, 1]) { add(caixa, M(0, 6.6, s * 2.05, s * 0.76, 0, 0, L + 1.6, 0.32, 5.9), '#5a3b2e'); add(caixa, M(0, 6.86, s * 2.1, s * 0.76, 0, 0, L + 1.7, 0.42, 5.9), '#eef3fb'); } add(telhado, M(0, 6.15, 0, 0, 0, Math.PI / 2, 3.6, L - 0.1, 3.6), parede[c]);
      add(caixa, M(L * 0.28, 8.3, -1, 0, 0, 0, 1.1, 3, 1.1), '#86604f'); add(caixa, M(L * 0.28, 9.9, -1, 0, 0, 0, 1.3, 0.3, 1.3), '#eef3fb'); add(caixa, M(0, 1.9, 3.3, 0, 0, 0, 1.4, 2.8, 0.2), '#5b3826'); for (const q of [-1, 1]) { add(caixa, M(q * L * 0.31, 3, 3.27, 0, 0, 0, 1.9, 1.9, 0.12), '#f2ead8'); jan.push({ geo: caixa, matriz: em(M(q * L * 0.31, 3, 3.36, 0, 0, 0, 1.4, 1.4, 0.1)), cor: '#ffffff' }); } }
    { const b = M(-1, S.altura(-1, -152) - 0.5, -152); const add = (geo, m, cor) => p.push({ geo, matriz: b.clone().multiply(m), cor }); add(caixa, M(0, 6, 0, 0, 0, 0, 4.6, 12, 4.6), '#d8d0c0'); add(cone, M(0, 15, 0, 0, Math.PI / 4, 0, 3.8, 6, 3.8), '#e9eff8'); add(caixa, M(0, 9.6, 2.3, 0, 0, 0, 1.8, 2.4, 0.3), '#3f3530'); add(bola, M(0, 9.4, 2.5, 0, 0, 0, 0.6, 0.7, 0.5), '#d6a53c'); add(bola, M(0, 18.3, 0, 0, 0, 0, 0.35, 0.35, 0.35), '#d6a53c'); }
    for (const l of S.LUZES) p.push({ geo: cilindro, matriz: M(l.x, l.y + 2, l.z, 0, 0, 0, 0.16, 5, 0.16), cor: '#2f3339' }, { geo: cilindro, matriz: M(l.x, l.y + 0.3, l.z, 0, 0, 0, 0.45, 0.7, 0.45), cor: '#2f3339' }, { geo: cone, matriz: M(l.x, l.y + 5.75, l.z, 0, 0, 0, 0.75, 0.55, 0.75), cor: '#eef3fb' });
    // o mirante: tábuas e corrimão com neve
    for (const s of [-1.6, 1.6]) p.push({ geo: caixa, matriz: M(s, S.OLHO.y - 2, -2.2, 0, 0, 0, 0.16, 1.4, 0.16), cor: '#6b4a34' }); p.push({ geo: caixa, matriz: M(0, S.OLHO.y - 1.5, -2.2, 0, 0, 0, 7, 0.13, 0.2), cor: '#7a5439' }, { geo: caixa, matriz: M(0, S.OLHO.y - 1.41, -2.2, 0, 0, 0, 7, 0.07, 0.24), cor: '#f2f6fc' });
    const casas = new THREE.Mesh(guardar(juntar(p)), matPeca); casas.frustumCulled = false; cena.add(casas); cena.add(new THREE.Mesh(guardar(juntar(jan)), matLuz)); telhado.dispose(); }
  const brilho = guardar(texturaPura(64, (x, y) => { const d = Math.max(0, 1 - Math.hypot(x, y)); return [1, 1, 1, d ** 3 * 0.75 + d ** 14]; })); const halo = (cor, op = 1, soma = true) => { const s = new THREE.Sprite(guardar(new THREE.SpriteMaterial({ map: brilho, color: cor, blending: soma ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, transparent: true, opacity: op, fog: false, toneMapped: false }))); s.renderOrder = 6; return s; };
  const geoBolinha = guardar(new THREE.SphereGeometry(1, 14, 10)); const matApagada = guardar(new THREE.MeshStandardMaterial({ color: '#3a3d42', roughness: 0.4 }));
  const postes = S.LUZES.map((l) => { const b = new THREE.Mesh(geoBolinha, matLuz); b.position.set(l.x, l.y + 5, l.z); b.scale.setScalar(0.55); const h = halo('#ffb04a'); h.position.copy(b.position); h.scale.setScalar(9); cena.add(b, h); return { b, h }; });

  // ---------- Robôs ----------
  const matRobo = guardar(naturalizar(pbr('#ffffff', { vertexColors: true, roughness: 0.42, metalness: 0.25 }), u, 'serra-robo', { decl: `${NEVOA} varying vec3 vLoc; float gasto = 0.0;`,
    cor: `{ vec4 a = texture2D(uRuido, vLoc.xy * 1.7 + vLoc.z); vec4 b = texture2D(uRuido, vec2(vLoc.y * 9.0 + vLoc.x * 2.0, vLoc.z * 1.4 + vLoc.x)); gasto = smoothstep(0.66, 0.74, a.r * 0.55 + b.r * 0.5); diffuseColor.rgb = mix(diffuseColor.rgb * (0.8 + 0.4 * a.a), vec3(0.42, 0.4, 0.38), gasto * 0.8);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.12, 0.06), smoothstep(0.6, 0.8, b.a) * smoothstep(0.45, 0.1, vLoc.y + 0.1) * 0.35); float nv = smoothstep(0.72, 0.9, normalize(vNormalMundo).y + (a.r - 0.5) * 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.92, 0.97), nv); gasto -= nv; }`,
    aspero: 'roughnessFactor = mix(roughnessFactor, 0.3, max(0.0, gasto)); roughnessFactor = mix(roughnessFactor, 0.8, max(0.0, -gasto));', fim: FIM })); { const antes = matRobo.onBeforeCompile; matRobo.onBeforeCompile = (s) => { antes(s); s.vertexShader = s.vertexShader.replace('varying vec3 vMundo;', 'varying vec3 vMundo; varying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;'); }; }
  const GEO = Object.fromEntries(Object.keys(S.TIPOS).map((t) => [t, pecasDoRobo(t)])); for (const g of Object.values(GEO)) { guardar(g.corpo); guardar(g.perna); guardar(g.braco); } const GB = guardar(geoBoneco()); const matVermelha = guardar(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2a1a').multiplyScalar(1.6), fog: false }));
  let robos = [];
  function fazerRobo(r) {
    const G = GEO[r.tipo]; const g = new THREE.Group(); const c = new THREE.Group(); g.add(c); const malha = (geo, x, y, z, pai = c) => { const m = new THREE.Mesh(geo, matRobo); m.position.set(x, y, z); pai.add(m); return m; };
    malha(G.corpo, 0, 0, 0); const pernas = [-1, 1].map((l) => malha(G.perna, l * 0.105 * G.g, 0.315, 0)); const bracos = [-1, 1].map((l) => malha(G.braco, l * 0.255 * G.g, 0.55, 0)); const lampada = new THREE.Mesh(geoBolinha, matVermelha); lampada.position.set(0, 0.945, 0.07); lampada.scale.setScalar(0.042); c.add(lampada); g.scale.setScalar(r.T.alto);
    const boneco = new THREE.Mesh(GB, matPeca); boneco.visible = false; boneco.scale.setScalar(0.01); const h = halo('#ff2414', 1, false); const sombra = new THREE.Mesh(geoSombra, matSombra); sombra.renderOrder = 1; cena.add(g, boneco, h, sombra); g.visible = h.visible = sombra.visible = false; return { r, g, c, pernas, bracos, boneco, h, sombra, lampada, tomba: 0 };
  }
  const largar = () => { for (const q of robos) { cena.remove(q.g, q.boneco, q.h, q.sombra); q.h.material.dispose(); } robos = []; };

  // ---------- Bolas de neve, fumaça de neve e flocos ----------
  const matNeve = guardar(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, emissive: '#8fa4c0', emissiveIntensity: 0.35 })); const bolas = Array.from({ length: 6 }, () => { const b = new THREE.Mesh(geoBolinha, matNeve); b.visible = false; cena.add(b); return b; });
  const MAX = 150; const tufos = criarTufos(u, MAX, 0.02); guardar(tufos.geo); guardar(tufos.mat); cena.add(tufos.malha); tufos.cores.uClara.value.set('#ffffff'); tufos.cores.uEscura.value.set('#9fb4d2'); let po = []; const jogar = (x, y, z, vx, vy, vz, tam, vida) => { if (po.length < MAX) po.push({ x, y, z, vx, vy, vz, tam, vida, t: 0, a: Math.random(), b: Math.random() }); };
  const texFloco = guardar(texturaPura(32, (x, y) => [1, 1, 1, Math.max(0, 1 - Math.hypot(x, y)) ** 0.8])); const NF = 900; const flo = new Float32Array(NF * 3); for (let k = 0; k < NF * 3; k++) flo[k] = Math.random(); const gf = guardar(new THREE.BufferGeometry()); gf.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NF * 3), 3)); const matFlo = guardar(new THREE.PointsMaterial({ map: texFloco, size: 0.16, transparent: true, opacity: 0.85, depthWrite: false, fog: false })); const flocos = new THREE.Points(gf, matFlo); flocos.frustumCulled = false; flocos.renderOrder = 8; cena.add(flocos);

  // ---------- O lançador (na mão do guardião) ----------
  const matLanca = guardar(naturalizar(pbr('#ffffff', { vertexColors: true, roughness: 0.38, metalness: 0.3 }), u, 'serra-lanca', { decl: 'varying vec3 vLoc;', cor: '{ vec4 a = texture2D(uRuido, vLoc.zy * vec2(1.6, 4.0) + vLoc.x); float g = smoothstep(0.76, 0.8, a.r * 0.6 + texture2D(uRuido, vLoc.zx * vec2(1.8, 11.0)).r * 0.45); diffuseColor.rgb = mix(diffuseColor.rgb * (0.85 + 0.3 * a.a), vec3(0.5, 0.48, 0.45), g * 0.75); }' })); matLanca.onBeforeCompile = ((antes) => (s) => { antes(s); s.vertexShader = s.vertexShader.replace('varying vec3 vMundo;', 'varying vec3 vMundo; varying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;'); })(matLanca.onBeforeCompile);
  const deitado = (y, z, r, c) => M(0, y, z, Math.PI / 2, 0, 0, r, c, r); const lanca = new THREE.Mesh(guardar(juntar([{ geo: tubo, matriz: deitado(0, -0.55, 0.1, 1.1), cor: '#2f7fae' }, { geo: tubo, matriz: deitado(0, -1.08, 0.125, 0.1), cor: '#f0b21e' }, { geo: tubo, matriz: deitado(0, -1.135, 0.1, 0.01), cor: '#11161b' }, { geo: tubo, matriz: deitado(0, -0.3, 0.118, 0.06), cor: '#e9eef0' }, { geo: tubo, matriz: deitado(0, -0.72, 0.113, 0.05), cor: '#e9eef0' }, { geo: bola, matriz: M(0, 0.02, 0.02, 0, 0, 0, 0.15, 0.15, 0.2), cor: '#2f7fae' },
    { geo: tubo, matriz: deitado(0.17, -0.42, 0.036, 0.42), cor: '#2b3640' }, { geo: tubo, matriz: deitado(0.17, -0.64, 0.046, 0.05), cor: '#c9a04a' }, { geo: cone, matriz: M(0, 0.24, -0.02, Math.PI, 0, 0, 0.15, 0.2, 0.15), cor: '#c9d3da' }, { geo: bola, matriz: M(0, 0.33, -0.02, 0, 0, 0, 0.13, 0.1, 0.13), cor: '#f6faff' }, { geo: caixa, matriz: M(0, -0.2, 0, 0.35, 0, 0, 0.08, 0.3, 0.1), cor: '#5b3826' }])), matLanca); lanca.position.set(0.42, -0.5, -0.75); lanca.rotation.set(0.05, 0.12, 0); lanca.frustumCulled = false; camera.add(lanca);

  let W = 1; let H = 1; let pr = 0; let qual = 1; let hora = null; let t = 0; let coice = 0; let fov = 50; let quantosFlocos = 0; let E = null;
  const fluidez = criarFluidez('serra', (p, q) => { if (pr !== p) { pr = p; renderer.setPixelRatio(p); } if (q !== qual) { qual = q; for (const m of matas) m.count = Math.round(m.userData.total * (0.45 + 0.55 * q)); aliviar(matChao, q < 0.7); } });
  // quanto de altura a câmera enxerga em cada aumento; a luneta é um círculo no lado menor da tela
  const abertura = (zoom) => { const lado = Math.min(W, H); if (zoom <= 1) return H > W ? 62 : 46; return 2 * Math.atan(Math.tan((zoom > 5 ? 4.6 : 11.5) * Math.PI / 360) * (H / (lado * 0.86))) * 180 / Math.PI; };
  function por(p, x, y, z) { return p.set(x, y, z).project(camera); }
  return {
    montar(partida) {
      E = partida; const F = E.F; t = 0; po = []; coice = 0; largar(); robos = E.robos.map(fazerRobo); for (const p of postes) { p.b.material = matLuz; p.h.visible = true; }
      u.uVale.value = F.nevoa; quantosFlocos = Math.round(NF * F.neve * (reduzirMovimento ? 0.4 : 1)); flocos.visible = quantosFlocos > 0; if (hora === F.hora) return; hora = F.hora; const h = HORAS[hora];
      u.uTopo.value.set(h.topo); u.uMeio.value.set(h.meio); u.uHor.value.set(h.hor); u.uNevoa.value.set(h.nevoa); u.uHalo.value.set(h.halo); u.uSolDir.value.set(...h.sol).normalize(); u.uSol.value = 1; sol.color.set(h.cor); sol.intensity = h.forca; sol.position.copy(u.uSolDir.value).multiplyScalar(100); relevo.iluminar(u.uSolDir.value, 0.92); ambiente.atualizar(new THREE.Color('#b9c6dc'), h.amb);
    },
    lancou() { coice = 1; const c = camera; v1.set(0.2, -0.3, -2).applyQuaternion(c.quaternion).add(c.position); for (let k = 0; k < 5; k++) jogar(v1.x, v1.y, v1.z, (Math.random() - 0.5) * 2, Math.random(), -3 - Math.random() * 4, 0.3, 0.5); },
    estouro(x, y, z, forte) { for (let k = 0; k < (forte ? 16 : 9); k++) { const a = Math.random() * 6.28; const v = (forte ? 5 : 3.4) * Math.random(); jogar(x, y + 0.4, z, Math.cos(a) * v, 1.5 + Math.random() * 4, Math.sin(a) * v, 0.8 + Math.random() * (forte ? 1.5 : 1), 0.9 + Math.random() * 0.8); } },
    apagar(i) { postes[i].b.material = matApagada; postes[i].h.visible = false; },
    abertura,
    // giro e inclinação da câmera em radianos; devolve onde cada coisa aparece na tela
    quadro(dt, dtReal, { giro, alto, zoom, ponto }) {
      t += dt; u.uTempo.value += dt; const alvo = abertura(zoom); fov += (alvo - fov) * Math.min(1, dtReal * 14); if (Math.abs(fov - alvo) < 0.02) fov = alvo; coice = Math.max(0, coice - dtReal * 3.2);
      camera.fov = fov; camera.position.set(S.OLHO.x, S.OLHO.y, S.OLHO.z); camera.rotation.set(alto + coice * coice * 0.0035 * Math.min(4, fov / 8), giro, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); ceu.position.copy(camera.position);
      lanca.visible = zoom <= 1 && fov > 25; lanca.scale.setScalar(0.62); lanca.position.set(H > W ? 0.27 : 0.5, (H > W ? -0.56 : -0.4) - Math.sin(t * 1.3) * 0.004, -0.75 + coice * 0.16); lanca.rotation.x = 0.05 + coice * 0.12;
      const meia = Math.tan(fov * Math.PI / 360);
      for (const q of robos) { const { r } = q; const vivo = S.ativo(r); const dorme = r.estado === 'dorme'; q.g.visible = q.sombra.visible = vivo || dorme; const d = Math.hypot(r.x, r.y - S.OLHO.y, r.z); q.h.visible = vivo; if (!q.g.visible) continue;
        const A = r.T.alto; q.g.position.set(r.x, r.y, r.z); q.g.rotation.y = r.rumo; q.sombra.position.set(r.x - u.uSolDir.value.x * A * 0.3, r.y + 0.12, r.z - u.uSolDir.value.z * A * 0.3); q.sombra.quaternion.setFromUnitVectors(Y, encosta(r.x, r.z)); q.sombra.scale.set(A * 0.42, 1, A * 0.42);
        const passada = r.passo * (4.4 / A) * 1.15; const anda = vivo && Math.hypot(r.vx, r.vz) > 0.6 ? 1 : 0; q.anda = (q.anda ?? 0) + (anda - (q.anda ?? 0)) * Math.min(1, dt * 7); const s = Math.sin(passada) * q.anda; q.pernas[0].rotation.x = s * 0.75; q.pernas[1].rotation.x = -s * 0.75; q.bracos[0].rotation.x = -s * 0.7; q.bracos[1].rotation.x = s * 0.7;
        q.c.position.y = Math.abs(Math.cos(passada)) * 0.028 * q.anda; q.c.rotation.z = Math.sin(passada) * 0.07 * q.anda; q.c.rotation.y = r.para > 0 ? Math.sin(t * 2.2 + r.id) * 0.5 : 0; q.c.rotation.x = r.susto > 0 ? -0.25 * Math.sin(r.susto * 9) * r.susto : r.tipo === 'rapido' ? 0.16 * q.anda : 0.05 * q.anda; if (r.apaga > 0) { q.bracos[1].rotation.x = -2.4 + Math.sin(t * 9) * 0.3; }
        q.bracos[0].rotation.z = -0.18; q.bracos[1].rotation.z = 0.18;
        if (dorme) { const k = Math.min(1, r.desde / 0.7); const e = k * k * (3 - 2 * k); q.c.rotation.x = 0.5 * e; q.c.position.y = -0.55 * e; q.lampada.visible = false; q.boneco.visible = true; q.boneco.position.set(r.x, r.y - 0.2, r.z); q.boneco.rotation.y = Math.atan2(-r.x, -r.z); const z = A * 0.95 * (e + Math.sin(k * Math.PI) * 0.18); q.boneco.scale.set(z * (1 + 0.15 * Math.sin(k * 3.14)), z, z * (1 + 0.15 * Math.sin(k * 3.14))); if (k >= 1) q.g.visible = false; continue; }
        const l = S.luzDo(r); q.h.position.set(l.x, l.y, l.z); q.h.scale.setScalar(Math.max(1.9, d * meia * 0.12) * (0.9 + 0.1 * Math.sin(t * 6 + r.id * 2))); }
      bolas.forEach((b, k) => { const o = E.bolas[k]; b.visible = !!o; if (!o) return; b.position.set(o.x, o.y, o.z); b.scale.setScalar(Math.max(0.42, Math.min(1.2, o.t * 180 * meia * 0.012))); if (dt > 0) jogar(o.x, o.y, o.z, 0, 0.3, 0, 0.45, 0.35); });
      po = po.filter((p) => (p.t += dt) < p.vida); po.forEach((p, k) => { p.x += (p.vx + E.F.vento) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 4 * dt; const c = p.t / p.vida; tufos.lugar.setXYZW(k, p.x, p.y, p.z, p.tam * (0.6 + 1.3 * c) * (1 - c * c * 0.75)); tufos.jeito.setXY(k, p.a, p.b); }); tufos.geo.instanceCount = po.length; tufos.lugar.needsUpdate = tufos.jeito.needsUpdate = true;
      if (flocos.visible) { const n = Math.round(quantosFlocos * qual); const p = gf.attributes.position; const vx = E.F.vento * 1.4; const fundo = zoom > 1 ? 60 : 24; const larg = Math.max(8, fundo * meia * 2.6); matFlo.size = zoom > 1 ? 0.12 : 0.13; for (let k = 0; k < n; k++) { const i = k * 3; flo[i] = (flo[i] + ((vx + Math.sin(t + k)) * dt) / larg + 1) % 1; flo[i + 1] = (flo[i + 1] - ((1.6 + (k % 7) * 0.22) * dt) / larg + 1) % 1; const z = 3 + flo[i + 2] * fundo; const e = zoom > 1 ? 1 : 0.25 + z / fundo; v1.set((flo[i] - 0.5) * larg * e * (camera.aspect > 1 ? camera.aspect : 1), (flo[i + 1] - 0.5) * larg * e, -z).applyQuaternion(camera.quaternion).add(camera.position); p.setXYZ(k, v1.x, v1.y, v1.z); } gf.setDrawRange(0, n); p.needsUpdate = true; }
      renderer.render(cena, camera); fluidez.medir(dtReal);
      const tela = (p) => { por(v1, p.x, p.y, p.z); return { x: (v1.x + 1) / 2 * W, y: (1 - v1.y) / 2 * H, tras: v1.z > 1 }; };
      return { fov, robos: robos.filter((q) => S.ativo(q.r)).map((q) => ({ r: q.r, ...tela({ x: q.r.x, y: q.r.y + q.r.T.alto * 1.12, z: q.r.z }) })), ponto: ponto ? tela(ponto) : null, porMetro: (d) => H / (2 * meia * d) };
    },
    redimensionar(w, h, dpr) { W = Math.max(1, w); H = Math.max(1, h); renderer.setSize(W, H, false); fluidez.tamanho(W, H, dpr); camera.aspect = W / H; fov = abertura(1); },
    info: () => ({ tri: renderer.info.render.triangles, desenhos: renderer.info.render.calls, arvores: matas[0].count + matas[1].count, grau: fluidez.grau() }),
    destruir() { largar(); for (const x of lixo) x.dispose?.(); relevo.destruir(); ambiente.destruir(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}
