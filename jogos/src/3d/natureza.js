// Natureza realista, usada pelos jogos 3D de paisagem: textura de ruído, céu com espalhamento em volta
// do sol, luz de ambiente vinda do próprio céu (PBR), água que reflete, sombras que o relevo faz sobre
// ele mesmo e a "cor de filme". Tudo é calculado aqui, sem baixar imagens.
import { THREE, texturaPura } from './base.js';

// ---------- Ruído ----------
const bate = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// ruído suave que se repete a cada `p` casas (para a textura emendar)
function valor(x, y, p, s) {
  const i = Math.floor(x); const j = Math.floor(y); const u = x - i; const v = y - j;
  const m = (a) => ((a % p) + p) % p;
  const a = u * u * u * (u * (u * 6 - 15) + 10); const b = v * v * v * (v * (v * 6 - 15) + 10);
  const n00 = bate(m(i), m(j), s); const n10 = bate(m(i + 1), m(j), s); const n01 = bate(m(i), m(j + 1), s); const n11 = bate(m(i + 1), m(j + 1), s);
  return n00 + (n10 - n00) * a + (n01 - n00) * b + (n00 - n10 - n01 + n11) * a * b;
}
// r: altura; g e b: inclinação (mapa de normais); a: outra mancha, para variar as cores
let RUIDO = null;
export function texRuido() {
  if (RUIDO) return RUIDO;
  const N = 256; const alt = new Float32Array(N * N); const outra = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let h = 0; let o = 0; let amp = 0.5;
      for (let k = 0; k < 6; k++) { const f = 4 << k; h += amp * valor((x / N) * f, (y / N) * f, f, 11 + k); if (k < 4) o += amp * valor((x / N) * f, (y / N) * f, f, 71 + k); amp *= 0.55; }
      alt[y * N + x] = h; outra[y * N + x] = o;
    }
  }
  const px = new Uint8Array(N * N * 4); const c = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const e = (a, b) => alt[(((b % N) + N) % N) * N + (((a % N) + N) % N)];
      const k = (y * N + x) * 4;
      px[k] = c((alt[y * N + x] - 0.56) * 1.5 + 0.5); px[k + 1] = c((e(x - 1, y) - e(x + 1, y)) * 5 + 0.5); px[k + 2] = c((e(x, y - 1) - e(x, y + 1)) * 5 + 0.5); px[k + 3] = c((outra[y * N + x] - 0.5) * 1.8 + 0.5);
    }
  }
  const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  RUIDO = t;
  return t;
}

// ---------- Céu ----------
// As mesmas contas servem para o céu, o reflexo na água e a névoa ao longe: por isso tudo combina.
export const GLSL_CEU = `
uniform vec3 uTopo, uMeio, uHor, uNevoa, uHalo, uSolDir, uAmbCeu, uAmbChao, uAmbSol; uniform float uSol;
vec3 corDoCeu(vec3 d) {
  float y = max(d.y, 0.0);
  vec3 c = mix(uHor, uMeio, smoothstep(0.0, 0.16, y));
  c = mix(c, uTopo, smoothstep(0.12, 0.85, y));
  c = mix(uNevoa, c, smoothstep(0.0, 0.07, y));
  float s = max(dot(d, uSolDir), 0.0);
  return c + uHalo * uSol * (0.16 * pow(s, 6.0) + 0.4 * pow(s, 64.0));
}
vec3 corDaNevoa(vec3 d) {
  float s = max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uSolDir.x, 0.0001, uSolDir.z))), 0.0);
  return uNevoa + uHalo * uSol * 0.16 * pow(s, 6.0) * (1.0 - uSolDir.y);
}`;
export const uniformesDoCeu = () => ({
  uTopo: { value: new THREE.Color() }, uMeio: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uNevoa: { value: new THREE.Color() }, uHalo: { value: new THREE.Color() },
  uSolDir: { value: new THREE.Vector3(0, 1, 0) }, uSol: { value: 1 }, uRuido: { value: texRuido() }, uTempo: { value: 0 }, uVeu: { value: 0.5 },
  uAmbCeu: { value: new THREE.Color() }, uAmbChao: { value: new THREE.Color() }, uAmbSol: { value: new THREE.Color() },
});
// uma cúpula com o degradê, o clarão do sol e fiapos de nuvem bem altos
export function criarCeu(u, raio) {
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
#include <logdepthbuf_vertex>
}`,
    fragmentShader: `varying vec3 vD; uniform sampler2D uRuido; uniform float uTempo, uVeu;
#include <common>
#include <logdepthbuf_pars_fragment>
${GLSL_CEU}
void main() {
#include <logdepthbuf_fragment>
  vec3 d = normalize(vD); vec3 c = corDoCeu(d);
  float ao = length(cross(d, uSolDir)) + step(dot(d, uSolDir), 0.0); // seno do ângulo até o sol: preciso mesmo pertinho dele
  c += uHalo * uSol * (smoothstep(0.0165, 0.0135, ao) * 5.0 + 0.9 * exp(-ao * 26.0) + 0.5 * exp(-ao * 95.0));
  if (d.y > 0.03 && uVeu > 0.0) {
    vec2 p = d.xz / (d.y + 0.12) * 0.09 + uTempo * 0.00025;
    float n = texture2D(uRuido, p * vec2(1.0, 2.6)).r * 0.6 + texture2D(uRuido, p * vec2(3.1, 5.2) + 0.37).r * 0.4;
    float v = smoothstep(0.5, 0.85, n) * smoothstep(0.03, 0.3, d.y) * uVeu;
    c = mix(c, mix(uHor, vec3(1.0), 0.45) + uHalo * uSol * 0.35 * pow(max(dot(d, uSolDir), 0.0), 8.0), v * 0.6);
  }
  gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(raio, 32, 20), m);
  ceu.renderOrder = -10; ceu.frustumCulled = false;
  return ceu;
}
// A luz de ambiente dos materiais PBR: uma foto do céu (e de um chão escuro), já borrada para cada aspereza.
export function criarAmbiente(renderer, cena, u) {
  const pm = new THREE.PMREMGenerator(renderer);
  const sala = new THREE.Scene(); const chao = { value: new THREE.Color() };
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...u, uChao: chao }, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; uniform vec3 uChao; ${GLSL_CEU}
void main() { vec3 d = normalize(vD); gl_FragColor = vec4(d.y > 0.0 ? corDoCeu(d) : mix(uNevoa, uChao, smoothstep(0.0, 0.25, -d.y)), 1.0); }`,
  });
  const bola = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), mat); sala.add(bola);
  let alvo = null;
  return {
    atualizar(corChao, forca = 1) { chao.value.copy(corChao); const novo = pm.fromScene(sala, 0, 0.1, 50); alvo?.dispose(); alvo = novo; cena.environment = novo.texture; cena.environmentIntensity = forca;
      const k = Math.PI * forca; // a mesma luz, resumida em três cores: de cima, do chão e do lado do sol
      u.uAmbCeu.value.copy(u.uMeio.value).lerp(u.uTopo.value, 0.4).lerp(u.uHor.value, 0.25).multiplyScalar(k); u.uAmbChao.value.copy(corChao).lerp(u.uNevoa.value, 0.3).multiplyScalar(k); u.uAmbSol.value.copy(u.uHalo.value).multiplyScalar(0.3 * k * u.uSol.value); },
    destruir() { alvo?.dispose(); pm.dispose(); mat.dispose(); bola.geometry.dispose(); },
  };
}

// ---------- Cor de filme ----------
// Curva de contraste com ombro suave, sombras puxando para o azul e luzes para o quente. Só vale para
// quem escolhe THREE.CustomToneMapping; os outros jogos não mudam.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure;
  vec3 c = clamp((color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14), 0.0, 1.0);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 1.06);
  c += mix(vec3(-0.004, 0.0, 0.014), vec3(0.014, 0.004, -0.014), smoothstep(0.05, 0.7, l)) * (1.0 - l);
  return clamp(c, 0.0, 1.0);
}`);

// ---------- Sombra do relevo ----------
// Uma textura com o mapa inteiro visto de cima: r = altura do chão; g = altura até onde vai a sombra
// das montanhas; b = quanto o lugar é aberto (vales e cantos ficam mais escuros).
export function criarSombraDoRelevo({ x0, x1, z0, z1 }, passo, altura) {
  const nx = Math.ceil((x1 - x0) / passo) + 1; const nz = Math.ceil((z1 - z0) / passo) + 1;
  let H = null; let aberto = null;
  const dados = new Uint16Array(nx * nz * 4); const meio = THREE.DataUtils.toHalfFloat;
  const tex = new THREE.DataTexture(dados, nx, nz, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter;
  const u = { uRelevo: { value: tex }, uRelevoCaixa: { value: new THREE.Vector4(x0 - passo / 2, z0 - passo / 2, 1 / (nx * passo), 1 / (nz * passo)) }, uSombra: { value: 1 }, uMacio: { value: passo / 80 } }; // uMacio: penumbra na escala do mapa
  function medir() {
    H = new Float32Array(nx * nz); aberto = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) H[j * nx + i] = altura(x0 + i * passo, z0 + j * passo);
    const R = 3; const h = (i, j) => Math.max(0, H[Math.min(nz - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))]);
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const c = h(i, j); if (c <= 0) { aberto[j * nx + i] = 1; continue; }
        const viz = (h(i - R, j) + h(i + R, j) + h(i, j - R) + h(i, j + R) + h(i - 1, j - 1) + h(i + 1, j - 1) + h(i - 1, j + 1) + h(i + 1, j + 1)) / 8;
        aberto[j * nx + i] = Math.max(0.45, Math.min(1.12, 1 - (viz - c) / (passo * 0.9)));
      }
    }
  }
  return {
    u,
    // varre o mapa a partir do lado do sol: cada ponto herda a sombra do vizinho, que desce com a inclinação da luz
    iluminar(dir, forca = 1) {
      if (!H) medir();
      u.uSombra.value = forca;
      const S = new Float32Array(nx * nz).fill(-1000); const hor = Math.hypot(dir.x, dir.z);
      if (forca > 0 && hor > 0.05 && dir.y > 0.01) {
        const emX = Math.abs(dir.x) >= Math.abs(dir.z); const n1 = emX ? nx : nz; const n2 = emX ? nz : nx;
        const d1 = emX ? dir.x : dir.z; const d2 = emX ? dir.z : dir.x; const s = Math.sign(d1); const desvio = d2 / Math.abs(d1);
        const cai = (passo * Math.hypot(1, desvio) * dir.y) / hor;
        const id = (a, b) => (emX ? b * nx + a : a * nx + b);
        for (let k = 1; k < n1; k++) {
          const a = s > 0 ? n1 - 1 - k : k; const q = a + s;
          for (let b = 0; b < n2; b++) {
            const p = Math.min(n2 - 1.001, Math.max(0, b + desvio)); const f = Math.floor(p); const t = p - f;
            const A = id(q, f); const B = id(q, f + 1);
            S[id(a, b)] = Math.max(H[A], S[A]) * (1 - t) + Math.max(H[B], S[B]) * t - cai;
          }
        }
      }
      for (let k = 0; k < nx * nz; k++) { dados[k * 4] = meio(H[k]); dados[k * 4 + 1] = meio(Math.max(-1000, S[k])); dados[k * 4 + 2] = meio(aberto[k]); dados[k * 4 + 3] = meio(1); }
      tex.needsUpdate = true;
    },
    destruir() { tex.dispose(); },
  };
}
export const GLSL_RELEVO = `
uniform sampler2D uRelevo; uniform vec4 uRelevoCaixa; uniform float uSombra, uMacio;
vec4 relevoEm(vec2 p) { return texture2D(uRelevo, clamp((p - uRelevoCaixa.xy) * uRelevoCaixa.zw, 0.0, 1.0)); }
float solDe(float s, vec3 p) { return mix(1.0, smoothstep(-10.0 * uMacio, 14.0 * uMacio, p.y - s), uSombra); }
float solEm(vec3 p) { return solDe(relevoEm(p.xz).g, p); }`;

// ---------- Materiais PBR ----------
// Acrescenta a um material do three.js a posição no mundo, a sombra das montanhas e a névoa que pega
// a cor do sol. `extra` recebe trechos: decl, cor (muda diffuseColor), aspero (roughnessFactor), normal, fim.
export function naturalizar(mat, u, nome, extra = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo; varying vec3 vNormalMundo; uniform float uTempo;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
${extra.vertice ? `{ ${extra.vertice} }` : ''}
{ vec4 pm = vec4(transformed, 1.0); vec3 nm = objectNormal;
#ifdef USE_INSTANCING
  pm = instanceMatrix * pm; nm = mat3(instanceMatrix) * nm;
#endif
  vMundo = (modelMatrix * pm).xyz; vNormalMundo = mat3(modelMatrix) * nm; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vMundo; varying vec3 vNormalMundo; uniform sampler2D uRuido; uniform float uTempo;\n${GLSL_CEU}\n${GLSL_RELEVO}\n${extra.decl ?? ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat solAqui = 1.0; float abertoAqui = 1.0; { vec4 rl = relevoEm(vMundo.xz); abertoAqui = mix(1.0, rl.b, 0.85); solAqui = solDe(rl.g, vMundo); }\n${extra.cor ?? ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${extra.aspero ?? ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${extra.normal ?? ''}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= solAqui; reflectedLight.directSpecular *= solAqui; reflectedLight.indirectDiffuse *= abertoAqui; reflectedLight.indirectSpecular *= abertoAqui;')
      .replace('#include <opaque_fragment>', `${extra.fim ?? ''}\n#include <opaque_fragment>`)
      .replace('#include <fog_fragment>', `#ifdef USE_FOG
{ float nv = smoothstep(fogNear, fogFar, vFogDepth); nv *= mix(1.0, nv, step(9000.0, fogFar)); float longe = fogFar > 9000.0 ? 1.0 - exp(-max(0.0, vFogDepth - 1500.0) / 42000.0) : 0.0;
  vec3 dirN = normalize(vMundo - cameraPosition); vec3 corN = fogFar > 9000.0 ? corDaNevoa(dirN) : fogColor;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(corN, uMeio, 0.45 * (1.0 - nv)), max(nv, longe)); }
#endif`);
    // superfícies ásperas não precisam da foto do céu: a luz de ambiente delas sai de uma conta curta
    if (!extra.espelha) s.fragmentShader = `#undef USE_ENVMAP\n${s.fragmentShader}`.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
{ vec3 nw = inverseTransformDirection(normal, viewMatrix); irradiance += mix(uAmbChao, uAmbCeu, nw.y * 0.5 + 0.5) + uAmbSol * max(0.0, dot(nw, uSolDir)) * 0.35; }`);
    // a névoa entra antes da cor de filme, para o mar e a montanha chegarem na mesma cor do horizonte
    s.fragmentShader = s.fragmentShader.replace(/#include <tonemapping_fragment>\s*#include <colorspace_fragment>\s*(#ifdef USE_FOG[\s\S]*?#endif)/, '$1\n#include <tonemapping_fragment>\n#include <colorspace_fragment>');
  };
  mat.customProgramCacheKey = () => `natureza-${nome}`;
  return mat;
}
// Liga ou desliga a versão leve de um material (sem o detalhe mais caro).
export function aliviar(mat, sim) { const d = (mat.defines ??= {}); if (Boolean(d.LEVE) === sim) return; if (sim) d.LEVE = 1; else delete d.LEVE; mat.needsUpdate = true; }
export const pbr = (cor, extra = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, metalness: 0, ...extra });

// Água: ondas em movimento, reflexo do céu e das montanhas (o raio refletido anda sobre o mapa de
// alturas), brilho do sol e transparência no raso.
export function materialDaAgua(u, nome, { cor = '#1f6fa8', ondas = 1, opacidade = 0.8, reflexo = 8, escala = 1 } = {}) {
  const e = (v) => (v * escala).toFixed(4); const f = (v) => (v / escala).toFixed(4); // escala: 1 = mundo do Céu Aberto; menor = cena pequena
  const m = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.16, metalness: 0, transparent: true, opacity: opacidade, });
  return naturalizar(m, u, `agua-${nome}`, {
    decl: `vec3 ondaN = vec3(0.0, 1.0, 0.0);
vec3 refletido(vec3 p, vec3 r) {
  vec3 c = corDoCeu(r); float t = ${e(30)};
#ifndef LEVE
  for (int i = 0; i < ${reflexo}; i++) { vec3 q = p + r * t; float h = relevoEm(q.xz).r; if (h > max(q.y, ${e(3)})) { vec3 mo = mix(vec3(0.05, 0.085, 0.035), vec3(0.16, 0.15, 0.14), smoothstep(${e(300)}, ${e(700)}, q.y)) * (0.5 + 0.8 * solEm(q)); return mix(mo, corDaNevoa(r), 1.0 - exp(-t / ${e(14000)})); } t *= 1.75; }
#endif
  return c; }`,
    normal: `{ float dist = length(vMundo - cameraPosition); float perto = 1.0 / (1.0 + dist / ${e(900)});
  vec2 a = texture2D(uRuido, vMundo.xz * ${f(0.011)} + uTempo * vec2(0.012, 0.007)).gb - 0.5;
  vec2 b = texture2D(uRuido, vMundo.zx * ${f(0.0043)} - uTempo * vec2(0.004, 0.006)).gb - 0.5;
  vec2 g = texture2D(uRuido, vMundo.xz * ${f(0.043)} + uTempo * vec2(-0.03, 0.022)).gb - 0.5;
  vec2 o = (a * 0.3 + b * 0.32 + g * 0.22 * perto) * ${ondas.toFixed(2)} * mix(0.35, 1.0, perto);
  ondaN = normalize(vec3(o.x, 1.0, o.y)); normal = normalize((viewMatrix * vec4(ondaN, 0.0)).xyz); }`,
    fim: `{ vec3 v = normalize(vMundo - cameraPosition); vec3 r = reflect(v, ondaN); r.y = abs(r.y) + 0.01; r = normalize(r);
  float f = 0.03 + 0.97 * pow(1.0 - max(dot(-v, ondaN), 0.0), 5.0); f = min(f, 0.82);
  outgoingLight = mix(outgoingLight, f > 0.07 ? refletido(vMundo, r) : corDoCeu(r), f); diffuseColor.a = mix(diffuseColor.a, 1.0, f); }`,
  });
}

// ---------- Nuvens e fumaça ----------
// Cada nuvem é um cacho de "tufos": quadrados virados para a câmera, com a borda desfiada pelo ruído e
// iluminados como bolas (topo claro, base escura, contorno aceso quando o sol está atrás).
export function criarTufos(u, MAX, escala = 1) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const lugar = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); const jeito = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2);
  lugar.setUsage(THREE.DynamicDrawUsage); jeito.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('lugar', lugar); geo.setAttribute('jeito', jeito); geo.instanceCount = 0;
  const cores = { uClara: { value: new THREE.Color() }, uEscura: { value: new THREE.Color() }, uPerto: { value: 1 }, uLonge: { value: 26000 }, uFogo: { value: new THREE.Color() } };
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...u, ...cores }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 lugar; attribute vec2 jeito; varying vec2 vQ; varying vec2 vJ; varying vec3 vP; varying vec3 vR; varying vec3 vU; varying float vD;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() { vQ = position.xy; vJ = jeito;
  vec3 f = normalize(cameraPosition - lugar.xyz); vR = normalize(cross(vec3(0.0, 1.0, 0.0), f) + vec3(1e-4, 0.0, 0.0)); vU = cross(f, vR);
  vP = lugar.xyz + (vR * position.x + vU * position.y * mix(0.62, 1.0, abs(f.y))) * lugar.w;
  vec4 mv = viewMatrix * vec4(vP, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv;
#include <logdepthbuf_vertex>
}`,
    fragmentShader: `varying vec2 vQ; varying vec2 vJ; varying vec3 vP; varying vec3 vR; varying vec3 vU; varying float vD; uniform vec3 uClara, uEscura, uFogo; uniform float uPerto, uLonge; uniform sampler2D uRuido; uniform float uTempo;
#include <common>
#include <logdepthbuf_pars_fragment>
${GLSL_CEU}
void main() {
  float r = length(vQ); if (r > 1.0) discard;
#include <logdepthbuf_fragment>
  vec4 n1 = texture2D(uRuido, vQ * 0.17 + vJ); vec4 n2 = texture2D(uRuido, vQ * 0.5 + vJ.yx + uTempo * 0.0012);
  float n = n1.r * 0.62 + n2.r * 0.38;
  float a = smoothstep(0.05, 0.5, (1.0 - r) * 1.15 + (n - 0.5) * 1.1 - 0.12) * smoothstep(1.0, 0.8, r);
  a *= smoothstep(${(25 * escala).toFixed(2)}, ${(260 * escala).toFixed(2)}, vD); // perto da câmera ela se desfaz (por dentro, quem manda é a névoa)
  if (a < 0.01) discard;
  vec3 f = normalize(cameraPosition - vP); float z = sqrt(max(0.0, 1.0 - r * r));
  vec3 nn = normalize(vR * (vQ.x + (n1.g - 0.5) * 1.6 + (n2.g - 0.5)) + vU * (vQ.y + (n1.b - 0.5) * 1.6 + (n2.b - 0.5)) + f * (z + 0.25));
  float luz = clamp(dot(nn, uSolDir) * 0.5 + 0.5, 0.0, 1.0); float topo = clamp(nn.y * 0.5 + 0.55, 0.0, 1.0);
  vec3 c = mix(uEscura, uClara, smoothstep(0.12, 0.9, luz * 0.6 + topo * 0.42 + (n - 0.5) * 0.35));
  c += uHalo * uSol * pow(max(dot(-f, uSolDir), 0.0), 10.0) * (1.0 - a) * 1.2;
  float nv = smoothstep(uPerto, uLonge, vD); nv *= mix(1.0, nv, step(9000.0, uLonge));
  c = mix(c, uFogo, uLonge > 9000.0 ? 0.0 : 0.35 * smoothstep(0.0, uLonge * 0.5, vD));
  c = mix(c, uLonge > 9000.0 ? corDaNevoa(-f) : uFogo, max(nv, uLonge > 9000.0 ? 1.0 - exp(-max(0.0, vD - 1500.0) / 38000.0) : 0.0));
  gl_FragColor = vec4(c, a * 0.93 * (1.0 - smoothstep(0.75, 1.0, nv)));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const malha = new THREE.Mesh(geo, mat); malha.frustumCulled = false; malha.renderOrder = 3.2;
  return { geo, mat, malha, lugar, jeito, cores };
}

// Um puf de fumaça: bolotas suaves sobrepostas, desmanchando nas bordas.
export function texFumaca() {
  const bolas = Array.from({ length: 34 }, (_, k) => { const a = k * 2.4; const d = Math.sqrt(k / 34) * 34; const py = 64 + Math.sin(a) * d; return [64 + Math.cos(a) * d, py, 27 - (k / 34) * 9, 1 - ((py - 30) / 68) * 0.235]; });
  return texturaPura(128, (x, y) => {
    const px = (x + 1) * 64; const py = (1 - y) * 64; let cor = 0; let al = 0;
    for (const [bx, by, r, v] of bolas) { const a = 0.3 * Math.max(0, 1 - Math.hypot(px - bx, py - by + 2) / r); cor = cor * (1 - a) + v * a; al += a * (1 - al); }
    const v = al > 0.001 ? cor / al : 0.9; return [v, v, v, al];
  });
}
