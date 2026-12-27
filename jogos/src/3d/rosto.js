// Rosto vivo dos personagens em GLB: pisca e muda de expressão. O rosto do modelo é pintado na
// textura, então as variações (jogos/modelos/rosto-*.webp, feitas por scripts/tripo/rosto/montar.py)
// são projetadas de frente por cima dele, com o alfa dizendo onde cada uma cobre.
import * as THREE from '../../vendor/three.module.min.js';

export const OLHOS = { normal: -1, fechados: 1, felizes: 2, susto: 3, tristes: 4 };
export const BOCAS = { normal: -1, sorriso: 5, susto: 6, triste: 7 };
// altura do centro do rosto e até onde vai a frente da cabeça, na pose de ligação do arquivo
const MEDIDAS = { 'antonella.glb': { cy: 1.02, frente: -0.03 }, 'dj.glb': { cy: 1.62, frente: -0.03 }, 'ness.glb': { cy: 1.4756, frente: -0.03 } };
const PISCADA = 0.2;

export function criarRosto(arquivo) {
  const med = MEDIDAS[arquivo]; if (!med) return null;
  const u = { rFolha: { value: null }, rOlho: { value: new THREE.Vector2(-1, 0) }, rBoca: { value: new THREE.Vector2(-1, 0) }, rPisca: { value: new THREE.Vector2(0, 0) } };
  new THREE.TextureLoader().load(new URL(`../../modelos/rosto-${arquivo.replace('.glb', '.webp')}`, import.meta.url).href, (tx) => {
    tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; u.rFolha.value = tx;
  });
  let olho = -1; let boca = -1; let pisca = 0; let proxima = 1.2;
  // a boca volta ao rosto normal antes de ir para outra expressão
  const levar = (v, alvo, dt) => {
    if (v.x !== alvo && v.y > 0) v.y = Math.max(0, v.y - dt * 14);
    if (v.x !== alvo && v.y === 0) v.x = alvo;
    if (v.x === alvo && alvo >= 0) v.y = Math.min(1, v.y + dt * 9);
  };
  return {
    /** acrescenta o rosto ao shader de um material com textura, logo depois da cor do mapa */
    noShader(sh) {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRosto;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRosto = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRosto; uniform sampler2D rFolha; uniform vec2 rOlho; uniform vec2 rBoca; uniform vec2 rPisca;
void porRosto(inout vec3 cor, vec2 p, float celula, float peso) {
  vec4 c = texture2D(rFolha, (vec2(mod(celula, 4.0), floor(celula / 4.0)) + p) / vec2(4.0, 2.0));
  cor = mix(cor, c.rgb, c.a * peso);
}`).replace('#include <map_fragment>', `#include <map_fragment>
  vec2 pRosto = vec2(0.16 - vRosto.x, ${(med.cy + 0.16).toFixed(3)} - vRosto.y) * (900.0 / 0.32 / 600.0) - vec2(0.25, 0.5);
  if (vRosto.z < ${med.frente.toFixed(3)} && pRosto.x > 0.01 && pRosto.x < 0.99 && pRosto.y > 0.01 && pRosto.y < 0.99) {
    if (rOlho.y > 0.0) porRosto(diffuseColor.rgb, pRosto, rOlho.x, rOlho.y);
    if (rBoca.y > 0.0) porRosto(diffuseColor.rgb, pRosto, rBoca.x, rBoca.y);
    if (rPisca.x > 0.0) porRosto(diffuseColor.rgb, pRosto, 0.0, rPisca.x);
    if (rPisca.y > 0.0) porRosto(diffuseColor.rgb, pRosto, 1.0, rPisca.y);
  }`);
    },
    expressao(o = 'normal', b = 'normal') { olho = OLHOS[o]; boca = BOCAS[b]; },
    piscar() { pisca = PISCADA; },
    passo(t, dt) {
      if (!u.rFolha.value) return; // ainda sem a folha: o rosto do modelo, parado
      // os olhos trocam de expressão no meio de uma piscada: sobrepostos, ficariam transparentes
      const de = u.rOlho.value; if (de.x !== olho && pisca === 0) pisca = PISCADA;
      levar(u.rBoca.value, boca, dt);
      if (t >= proxima || proxima > t + 9) { pisca = PISCADA; proxima = t + (Math.random() < 0.2 ? 0.35 : 2 + Math.random() * 3); } // às vezes duas seguidas
      pisca = Math.max(0, pisca - dt);
      if (de.x !== olho && pisca <= PISCADA / 2) de.set(olho, olho < 0 ? 0 : 1);
      const f = Math.sin((pisca / PISCADA) * Math.PI); const jaFechado = de.x === OLHOS.felizes || de.x === OLHOS.fechados; // 0 aberto, 1 fechado
      u.rPisca.value.set(!jaFechado && f > 0.3 ? 1 : 0, !jaFechado && f > 0.72 ? 1 : 0);
    },
    /** põe tudo no lugar de uma vez, para fotografar */
    fixar(fechado = 0) { u.rOlho.value.set(olho, olho < 0 ? 0 : 1); u.rBoca.value.set(boca, boca < 0 ? 0 : 1); u.rPisca.value.set(fechado > 0 ? 1 : 0, fechado > 0.7 ? 1 : 0); },
    pronto: () => Boolean(u.rFolha.value),
  };
}
