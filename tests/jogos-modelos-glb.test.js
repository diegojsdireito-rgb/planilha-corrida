// Os personagens em GLB (jogos/modelos/*.glb, gerados por scripts/tripo/gerar.mjs):
// o arquivo é um glTF 2.0 binário de verdade, com esqueleto humanoide, nove animações nomeadas,
// a altura combinada, e recarrega no GLTFLoader do three com as animações tocando no AnimationMixer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { PERSONAGENS } from '../jogos/src/personagens.js';

const OSSOS = ['Hips', 'Spine', 'Chest', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
  'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToes', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToes'];
const CLIPES = ['parada', 'correr', 'pular', 'cambalhota', 'cair', 'acenar', 'dancar', 'skate', 'patinete'];

for (const { modelo } of PERSONAGENS.filter((p) => p.modelo)) {
  const nome = modelo.arquivo; const altura = modelo.altura;
  const arquivo = new URL(`../jogos/modelos/${nome}`, import.meta.url);
  const bytes = readFileSync(arquivo);

  // lê o JSON de dentro do GLB (cabeçalho de 12 bytes, depois o pedaço JSON)
  function json() {
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
    assert.equal(bytes.readUInt32LE(4), 2);
    const tam = bytes.readUInt32LE(12);
    assert.equal(bytes.toString('ascii', 16, 20), 'JSON');
    return JSON.parse(bytes.toString('utf8', 20, 20 + tam));
  }

  test(`${nome}: glTF 2.0 binário de até 5 MB, com materiais PBR e um atlas só`, () => {
    assert.ok(statSync(arquivo).size <= 5 * 1024 * 1024);
    const g = json();
    assert.equal(g.asset.version, '2.0');
    assert.equal(g.images.length, 1, 'um atlas de textura');
    for (const m of g.materials) assert.ok(m.pbrMetallicRoughness, m.name);
  });

  test(`${nome}: esqueleto com os ossos humanoides e malha com pesos (skinning)`, () => {
    const g = json();
    const nomes = g.nodes.map((n) => n.name);
    for (const o of OSSOS) assert.ok(nomes.includes(o), `falta o osso ${o}`);
    assert.ok(g.skins.length >= 1);
    const juntas = new Set(g.skins[0].joints.map((i) => g.nodes[i].name));
    for (const o of OSSOS) assert.ok(juntas.has(o), `${o} fora do esqueleto`);
    for (const malha of g.meshes) for (const p of malha.primitives) { assert.ok('JOINTS_0' in p.attributes); assert.ok('WEIGHTS_0' in p.attributes); }
  });

  test(`${nome}: ${altura} m de altura, pés no chão, até 45 mil triângulos`, () => {
    const g = json();
    let min = [Infinity, Infinity, Infinity]; let max = [-Infinity, -Infinity, -Infinity]; let tri = 0;
    for (const malha of g.meshes) for (const p of malha.primitives) {
      const a = g.accessors[p.attributes.POSITION];
      min = min.map((v, i) => Math.min(v, a.min[i])); max = max.map((v, i) => Math.max(v, a.max[i]));
      tri += g.accessors[p.indices].count / 3;
    }
    assert.ok(Math.abs(max[1] - min[1] - altura) < 0.01, `altura ${max[1] - min[1]}`);
    assert.ok(Math.abs(min[1]) < 0.005, 'sola em y = 0');
    assert.ok(Math.abs((min[0] + max[0]) / 2) < 0.05, 'centrada em x');
    assert.ok(tri <= 45000, `${tri} triângulos`);
  });

  test(`${nome}: as nove animações, sem mover a raiz`, () => {
    const g = json();
    assert.deepEqual(g.animations.map((a) => a.name), CLIPES);
    const raizes = new Set(g.scenes[0].nodes);
    for (const a of g.animations) for (const c of a.channels) assert.ok(!raizes.has(c.target.node), `${a.name} mexe na raiz`);
  });

  test(`${nome}: recarrega no GLTFLoader e as nove animações tocam no AnimationMixer`, async () => {
    globalThis.self ??= globalThis; // o GLTFLoader procura self.URL (no navegador, é a janela)
    const THREE = await import('../jogos/vendor/three.module.min.js');
    const { GLTFLoader } = await import('../jogos/vendor/GLTFLoader.js');
    const erro = console.error; console.error = () => {}; // no node não há como decodificar a imagem do atlas
    let gltf;
    try { gltf = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''); } finally { console.error = erro; }
    assert.deepEqual(gltf.animations.map((a) => a.name), CLIPES);
    const malhas = []; gltf.scene.traverse((o) => { if (o.isSkinnedMesh) malhas.push(o); });
    assert.ok(malhas.length >= 1);
    const mixer = new THREE.AnimationMixer(gltf.scene);
    const osso = (n) => gltf.scene.getObjectByName(n);
    const pose = () => OSSOS.map((n) => osso(n).quaternion.toArray().map((v) => (Math.round(v * 1000) + 0) / 1000).join()).join('|');
    const parada = pose();
    for (const clip of gltf.animations) {
      mixer.stopAllAction();
      const a = mixer.clipAction(clip).play();
      const quadros = [];
      for (const t of [0.1, 0.35, 0.6]) { a.time = t * clip.duration; mixer.update(0); quadros.push(pose()); }
      assert.ok(new Set(quadros).size > 1, `${clip.name} não se mexe`);
      assert.notEqual(quadros[1], parada, clip.name);
    }
    // o cabelo comprido balança na corrida (ossos extras presos à cabeça)
    if (nome === 'antonella.glb') {
      mixer.stopAllAction(); const cor = mixer.clipAction(gltf.animations.find((c) => c.name === 'correr')).play();
      const mecha = () => osso('HairBack2').quaternion.toArray().join();
      cor.time = 0.1; mixer.update(0); const m1 = mecha(); cor.time = 0.3; mixer.update(0); assert.notEqual(mecha(), m1);
    }
    // a mão esquerda sobe para acenar
    const maoY = (nome, t) => { mixer.stopAllAction(); const a = mixer.clipAction(gltf.animations.find((c) => c.name === nome)).play(); a.time = t; mixer.update(0); gltf.scene.updateMatrixWorld(true); return osso('LeftHand').getWorldPosition(new THREE.Vector3()).y; };
    assert.ok(maoY('acenar', 0.5) > maoY('parada', 0.5) + 0.1, 'mão levantada ao acenar');
    // a cambalhota dá uma volta inteira para a frente: no meio do clipe ela está de cabeça para baixo
    mixer.stopAllAction();
    const camb = mixer.clipAction(gltf.animations.find((c) => c.name === 'cambalhota')).play();
    camb.time = 0.45; mixer.update(0); gltf.scene.updateMatrixWorld(true);
    const cabeca = osso('Head').getWorldPosition(new THREE.Vector3()); const quadril = osso('Hips').getWorldPosition(new THREE.Vector3());
    assert.ok(cabeca.y < quadril.y, 'de cabeça para baixo no meio da cambalhota');
    // a corrida é cíclica: o fim é igual ao começo
    mixer.stopAllAction();
    const corr = mixer.clipAction(gltf.animations.find((c) => c.name === 'correr')).play();
    corr.time = 0; mixer.update(0); const ini = pose(); corr.time = corr.getClip().duration - 1e-6; mixer.update(0);
    const nums = (x) => x.split(/[|,]/).map(Number); const a = nums(ini); // com folga: o mesmo ângulo pode cair dos dois lados de um arredondamento
    nums(pose()).forEach((v, i) => assert.ok(Math.abs(v - a[i]) <= 0.002, `emenda da corrida: ${v} e ${a[i]}`));
  });
}
