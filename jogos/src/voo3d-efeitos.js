// Céu Aberto: o mar de nuvens (uma camada fechada com os picos saindo), os clarões em volta das luzes
// e do sol, os riscos de vento da velocidade e o rastro branco do jato. Tudo barato: um desenho cada,
// sem passar a tela inteira por filtros (que é o que mais pesa no celular).
import { THREE } from './3d/base.js';
import { GLSL_CEU } from './3d/natureza.js';

// ---------- Mar de nuvens ----------
// Uma malha que acompanha a câmera, ondulada pelo ruído do mundo (não escorrega quando ela anda). Onde
// a montanha fura a camada, a nuvem se desfaz na encosta. Vista de baixo, vira um teto cinza.
export function criarMarDeNuvens(guardar, u) {
  const n = 96; const R = 42000; const passo = 400;
  const eixo = Array.from({ length: n + 1 }, (_, k) => { const t = (k / n) * 2 - 1; return Math.sign(t) * (Math.abs(t) * 0.12 + 0.88 * Math.abs(t) ** 3.2) * R; });
  const pos = []; const idx = [];
  for (const z of eixo) for (const x of eixo) pos.push(x, 0, z);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; const b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = guardar(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const v = { uTopo2: { value: 330 }, uBase2: { value: 230 }, uCentro: { value: new THREE.Vector2() }, uClara: { value: new THREE.Color() }, uEscura: { value: new THREE.Color() }, uTeto: { value: new THREE.Color() }, uBaixo: { value: 0 }, uSem: { value: new THREE.Vector2() }, uFino: { value: 1 } };
  const mat = guardar(new THREE.ShaderMaterial({
    uniforms: { ...u, ...v }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform vec2 uCentro, uSem; uniform float uTopo2, uBase2, uBaixo, uTempo; uniform sampler2D uRuido; varying vec3 vP; varying float vD;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() { vec3 p = position; p.xz += uCentro;
  vec2 q = p.xz + uSem + uTempo * vec2(3.0, 1.2);
  float longe = smoothstep(9000.0, 24000.0, length(position.xz));
  float h = (texture2D(uRuido, q / 21000.0).r - 0.5) * 60.0 + (texture2D(uRuido, q / 8200.0).a - 0.5) * 50.0 * (1.0 - longe);
  p.y = mix(uTopo2 + h, uBase2 + h * 0.15, uBaixo); vP = p; vec4 mv = viewMatrix * vec4(p, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv;
#include <logdepthbuf_vertex>
}`,
    fragmentShader: `varying vec3 vP; varying float vD; uniform vec3 uClara, uEscura, uTeto; uniform float uBaixo, uTempo, uFino; uniform vec2 uSem; uniform sampler2D uRuido, uRelevo; uniform vec4 uRelevoCaixa;
#include <common>
#include <logdepthbuf_pars_fragment>
${GLSL_CEU}
void main() {
#include <logdepthbuf_fragment>
  vec2 q = vP.xz + uSem + uTempo * vec2(3.0, 1.2); float perto = 1.0 - smoothstep(1500.0, 11000.0, vD);
  vec4 a = texture2D(uRuido, q / 8200.0); vec4 b = texture2D(uRuido, q / 2600.0 + 0.31); vec4 c = uFino > 0.5 ? texture2D(uRuido, q / 760.0 + 0.7) : vec4(0.5);
  vec2 k = (a.gb - 0.5) * 1.5 + (b.gb - 0.5) * 2.2 * mix(0.45, 1.0, perto) + (c.gb - 0.5) * 1.3 * perto;
  vec3 nn = normalize(vec3(k.x, 0.75, k.y)); vec3 f = normalize(cameraPosition - vP);
  float fofo = a.r * 0.35 + b.r * 0.4 + c.r * 0.25;
  float luz = clamp(dot(nn, uSolDir) * 0.62 + 0.38, 0.0, 1.0);
  vec3 cor = mix(uEscura, uClara, smoothstep(0.12, 0.98, luz * 0.8 + (fofo - 0.5) * 1.7 + 0.1 - 0.24 * max(uSolDir.y, 0.0)));
  cor += uHalo * uSol * pow(max(dot(-f, uSolDir), 0.0), 7.0) * 0.45 * (0.4 + fofo); // contra o sol, as bordas acendem
  cor = mix(cor, uTeto * (0.82 + fofo * 0.36), uBaixo);
  // some no horizonte, na mesma cor do céu de lá
  float lj = 1.0 - exp(-max(0.0, vD - 2500.0) / 17000.0); cor = mix(cor, mix(corDaNevoa(-f), uTeto, uBaixo), max(lj, smoothstep(26000.0, 40000.0, vD)));
  float h = texture2D(uRelevo, clamp((vP.xz - uRelevoCaixa.xy) * uRelevoCaixa.zw, 0.0, 1.0)).r;
  float al = smoothstep(-6.0, 46.0, vP.y - h + (fofo - 0.5) * 46.0) * smoothstep(15.0, 130.0, vD);
  if (al < 0.02) discard;
  gl_FragColor = vec4(cor, al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }));
  const malha = new THREE.Mesh(g, mat); malha.frustumCulled = false; malha.renderOrder = 3.1; malha.visible = false;
  // depois dos tufos, a mesma malha só na profundidade: as luzes e a fumaça lá de baixo não atravessam
  const matFundo = guardar(mat.clone()); matFundo.uniforms = mat.uniforms; matFundo.colorWrite = false; matFundo.depthWrite = true;
  const tampa = new THREE.Mesh(g, matFundo); tampa.frustumCulled = false; tampa.renderOrder = 3.4; malha.add(tampa);
  return {
    malha,
    montar({ base, topo, semente = 1, noite = false }) {
      v.uTopo2.value = topo; v.uBase2.value = base; v.uSem.value.set((semente * 7919) % 20000, (semente * 104729) % 20000);
      const br = new THREE.Color('#ffffff');
      v.uClara.value.copy(br).lerp(u.uHalo.value, 0.34).multiplyScalar(noite ? 0.1 : 1.0);
      v.uEscura.value.copy(u.uMeio.value).lerp(new THREE.Color('#7f8aa0'), 0.45).multiplyScalar(noite ? 0.4 : 0.7);
      v.uTeto.value.set('#8b95a1').multiplyScalar(noite ? 0.06 : 0.62);
    },
    teto: v.uTeto.value, clara: v.uClara.value, escura: v.uEscura.value,
    atualizar(cp, baixo) { v.uCentro.value.set(Math.round(cp.x / passo) * passo, Math.round(cp.z / passo) * passo); v.uBaixo.value = baixo; },
    fino(sim) { v.uFino.value = sim ? 1 : 0; },
  };
}

// ---------- Clarões ----------
let CLARAO = null;
// um brilho macio: miolo claro e uma cauda comprida que vai sumindo
export function texClarao() {
  if (CLARAO) return CLARAO;
  const N = 128; const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = Math.min(1, Math.hypot(x - 63.5, y - 63.5) / 63.5);
    const v = Math.max(0, (0.55 * Math.exp(-r * 7) + 0.45 * Math.exp(-r * 3) - 0.0229) * 1.02) * (1 - r * r * r);
    const k = (y * N + x) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = Math.round(Math.min(1, v) * 255);
  }
  CLARAO = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); CLARAO.minFilter = CLARAO.magFilter = THREE.LinearFilter; CLARAO.needsUpdate = true;
  return CLARAO;
}
export function criarClarao(cor, tam, { opacidade = 0.8, ordem = 7, porCima = false } = {}) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texClarao(), color: cor, transparent: true, opacity: opacidade, depthWrite: false, depthTest: !porCima, fog: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(tam); s.renderOrder = ordem;
  return s;
}
// Um halo em volta de cada pontinho de luz (pista, aproximação, vila), com a mesma geometria dele.
export function haloDosPontos(pontos, guardar, opacidade = 0.35) {
  const p = new THREE.Points(pontos.geometry, guardar(new THREE.PointsMaterial({ size: 20, sizeAttenuation: true, // em metros: de longe encolhe, senão os halos se somam e tapam a pista
     vertexColors: true, map: texClarao(), transparent: true, opacity: opacidade, depthWrite: false, blending: THREE.AdditiveBlending })));
  p.renderOrder = 5; p.frustumCulled = pontos.frustumCulled; p.visible = false;
  return p;
}

// ---------- Riscos de vento ----------
// Tracinhos que saem de onde o avião vai e correm para as bordas da tela. O meio fica livre, para a
// pista nunca sumir.
export function criarRiscos(guardar) {
  const N = 64; const pos = []; const dado = []; const idx = [];
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2 + Math.sin(k * 12.9) * 0.05; const f = Math.abs(Math.sin(k * 78.233) * 43758.5) % 1; const r = Math.abs(Math.sin(k * 39.4) * 9871.3) % 1;
    for (const [t, l] of [[0, -1], [0, 1], [1, -1], [1, 1]]) { pos.push(t, l, 0); dado.push(a, f, r); }
    const o = k * 4; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
  }
  const g = guardar(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('dado', new THREE.Float32BufferAttribute(dado, 3)); g.setIndex(idx);
  const v = { uForca: { value: 0 }, uT: { value: 0 }, uCentro: { value: new THREE.Vector2() }, uAsp: { value: 1 } };
  const mat = guardar(new THREE.ShaderMaterial({
    uniforms: v, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 dado; uniform float uForca, uT, uAsp; uniform vec2 uCentro; varying float vA;
void main() { float t = fract(dado.y + uT * (0.8 + dado.z * 0.7)); float r = 0.62 + t * t * 1.5; float c = 0.05 + 0.28 * uForca * (0.4 + t);
  vec2 d = vec2(cos(dado.x), sin(dado.x)); vec2 p = d * (r + position.x * c) + vec2(-d.y, d.x) * position.y * (0.0009 + 0.0032 * t);
  vA = uForca * smoothstep(0.0, 0.25, t) * position.x * step(dado.z, 0.35 + uForca * 0.65);
  float m = max(uAsp, 1.0 / uAsp); vec2 esc = uAsp > 1.0 ? vec2(1.0, uAsp) : vec2(1.0 / uAsp, 1.0); gl_Position = vec4(uCentro * 0.6 + p * mix(vec2(1.0), esc, 0.6) , 0.0, 1.0); if (m < 0.0) gl_Position.x = 0.0; }`,
    fragmentShader: 'varying float vA; void main() { gl_FragColor = vec4(vec3(0.9, 0.96, 1.0), vA * 0.42); }',
  }));
  const malha = new THREE.Mesh(g, mat); malha.frustumCulled = false; malha.renderOrder = 20; malha.visible = false;
  return {
    malha,
    atualizar(dt, forca, cx, cy, aspecto) {
      malha.visible = forca > 0.03; if (!malha.visible) return;
      v.uForca.value = forca; v.uT.value += dt * (0.7 + forca * 1.6); v.uCentro.value.set(cx, cy); v.uAsp.value = aspecto;
    },
  };
}

// ---------- Rastro do jato ----------
// Uma fita de fumaça branca que nasce na ponta da asa (ou no motor), alarga e some.
export function criarRastro(guardar, { n = 90, cada = 0.07, largura = 0.35, cresce = 5, opacidade = 0.5 } = {}) {
  const pos = new Float32Array(n * 6); const alfa = new Float32Array(n * 2); const lado = new Float32Array(n * 2); const idx = [];
  for (let k = 0; k < n; k++) { lado[k * 2] = -1; lado[k * 2 + 1] = 1; if (k < n - 1) { const o = k * 2; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } }
  const g = guardar(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('alfa', new THREE.BufferAttribute(alfa, 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('lado', new THREE.BufferAttribute(lado, 1)); g.setIndex(idx);
  const cor = { value: new THREE.Color('#ffffff') };
  const mat = guardar(new THREE.ShaderMaterial({
    uniforms: { cor }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute float alfa, lado; varying float vA, vL;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() { vA = alfa; vL = lado; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
#include <logdepthbuf_vertex>
}`,
    fragmentShader: `uniform vec3 cor; varying float vA, vL;
#include <common>
#include <logdepthbuf_pars_fragment>
void main() {
#include <logdepthbuf_fragment>
  gl_FragColor = vec4(cor, vA * (1.0 - vL * vL) * (1.0 - 0.3 * vL * vL)); }`,
  }));
  const malha = new THREE.Mesh(g, mat); malha.frustumCulled = false; malha.renderOrder = 4; malha.visible = false;
  const ps = []; let t = 0; const eixo = new THREE.Vector3(); const olho = new THREE.Vector3(); const lat = new THREE.Vector3(); const nada = new THREE.Vector3();
  return {
    malha, cor: cor.value,
    // ponta: de onde sai agora; forca: 0 desliga (o que já saiu continua sumindo)
    atualizar(dt, ponta, forca, cam) {
      for (const p of ps) p.t += dt;
      const vida = n * cada * 0.95;
      while (ps.length && ps[ps.length - 1].t > vida) ps.pop();
      t += dt;
      if (ps.length && ps[0].viva) { ps[0].p.copy(ponta); ps[0].t = 0; ps[0].f = forca; }
      if (t >= cada && dt > 0) { t = 0; if (ps[0]) ps[0].viva = false; if (forca > 0.01 || ps.length) ps.unshift({ p: ponta.clone(), t: 0, f: forca, viva: true }); if (ps.length > n) ps.pop(); }
      if (ps.length > 1 && ps[0].p.distanceTo(ps[1].p) > 400) ps.length = 1; // teletransporte
      if (forca <= 0.01 && ps.every((p) => p.f <= 0.01)) ps.length = 0;
      malha.visible = ps.length > 1; if (!malha.visible) return;
      for (let k = 0; k < n; k++) {
        const p = ps[Math.min(k, ps.length - 1)]; const a = ps[Math.max(0, Math.min(k, ps.length - 1) - 1)]; const b = ps[Math.min(ps.length - 1, k + 1)];
        eixo.copy(a.p).sub(b.p); olho.copy(cam).sub(p.p); lat.crossVectors(eixo, olho); if (lat.lengthSq() < 1e-6) lat.copy(nada).setY(1); lat.normalize();
        const w = largura * (1 + (p.t / vida) * cresce); const o = k * 6;
        pos[o] = p.p.x - lat.x * w; pos[o + 1] = p.p.y - lat.y * w; pos[o + 2] = p.p.z - lat.z * w; pos[o + 3] = p.p.x + lat.x * w; pos[o + 4] = p.p.y + lat.y * w; pos[o + 5] = p.p.z + lat.z * w;
        const d = olho.length(); const al = k >= ps.length ? 0 : opacidade * p.f * (1 - p.t / vida) ** 1.4 * Math.min(1, Math.max(0, (d - 3) / 12));
        alfa[k * 2] = al; alfa[k * 2 + 1] = al;
      }
      g.attributes.position.needsUpdate = true; g.attributes.alfa.needsUpdate = true;
    },
    limpar() { ps.length = 0; malha.visible = false; },
  };
}
