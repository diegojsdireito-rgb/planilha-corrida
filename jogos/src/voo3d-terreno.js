// O chão do Arquipélago Azul em 3D, em pedaços de 2 × 2 km com nível de detalhe: perto da câmera a
// grade é fina; longe, grossa. Cada pedaço é montado aos poucos (um ou dois por quadro) e o detalhe
// que não é usado há algum tempo é liberado. Também ficam aqui a água doce (rio e lagoa), as
// estradas, as árvores (só as que estão perto), as casas, o farol, a vila e a fazenda.
import { THREE } from './3d/base.js';
import { naturalizar, pbr, aliviar } from './3d/natureza.js';
import * as mundo from './voo-mundo.js';
import { modelosDeArvore } from './voo3d-arvores.js';
import { juntar, M, FORMAS, UP } from './voo3d-pecas.js';

const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const tmpM = new THREE.Matrix4(); const tmpQ = new THREE.Quaternion(); const tmpP = new THREE.Vector3(); const tmpS = new THREE.Vector3();
const tmpC = new THREE.Color();

// vértices por lado de cada nível (o pedaço tem 2 km): ~21 m, 42 m, 83 m e 167 m entre pontos
const RES = [96, 48, 24, 12];

// ---------- Cores do chão ----------
const C = {
  areia: new THREE.Color('#d9c691'), raso: new THREE.Color('#4fa79a'), fundo: new THREE.Color('#164a6c'),
  grama: [new THREE.Color('#6f8f3f'), new THREE.Color('#567d35'), new THREE.Color('#8a9a4b')],
  mata: new THREE.Color('#3f6430'), bosque: new THREE.Color('#2c4f24'), rocha: new THREE.Color('#9b9084'), neve: new THREE.Color('#f4f6fb'),
  terra: new THREE.Color('#b4895a'), aeroporto: new THREE.Color('#7f9d4c'),
  campos: [new THREE.Color('#c9b252'), new THREE.Color('#86a848'), new THREE.Color('#a47a48'), new THREE.Color('#5b8a3a')],
};
function corDoChao(c, x, z, h) {
  const nv = mundo.nivelAgua(x, z);
  if (h < nv) {
    if (nv > 0.5) return c.copy(C.raso).lerp(C.fundo, Math.min(1, (nv - h) / 5)); // rio e lagoa
    return c.copy(C.raso).lerp(C.fundo, Math.min(1, -h / 14));
  }
  if (h < 2.4 && nv <= 0.5) return c.copy(C.areia);
  const n = 0.5 + 0.5 * Math.sin(x * 0.013 + Math.cos(z * 0.009) * 2) * Math.cos(z * 0.011);
  c.copy(C.grama[0]).lerp(n > 0.5 ? C.grama[1] : C.grama[2], Math.abs(n - 0.5) * 1.6);
  if (h < 4) c.lerp(C.areia, ((4 - h) / 1.6) * 0.6);
  const pl = mundo.plantacao(x, z);
  if (pl >= 0) {
    c.lerp(C.campos[pl], 0.85);
    // sulcos da plantação
    if (Math.sin((x * 0.98 + z * 0.17) * 0.9) > 0.6) c.multiplyScalar(0.9);
    return c;
  }
  // mato: o chão escurece onde há bosques (de longe, as árvores nem precisam aparecer)
  const mt = mundo.mato(x, z) - Math.max(0, (h - 600) / 500);
  if (h > 5) c.lerp(C.bosque, suave(0.45, 0.85, mt) * 0.55);
  c.lerp(C.mata, suave(60, 260, h) * 0.6);
  return c;
}

// O chão em PBR: a cor de cada vértice diz o que é o lugar (areia, grama, plantação, bosque); aqui, em
// cada pontinho da tela, entram a pedra nas ladeiras, a neve nos picos, a textura de perto e as normais.
// neve: a altura (em metros) onde a montanha começa a ficar branca
export function materialDoChao(u, neve = 820) {
  const m = (v) => (neve + v).toFixed(1);
  return naturalizar(pbr('#ffffff', { vertexColors: true, roughness: 0.95 }), u, neve === 820 ? 'chao' : `chao-${neve}`, {
    decl: 'float pedraAqui = 0.0; float neveAqui = 0.0; float asperoAqui = 0.95; vec2 inclina = vec2(0.0); vec3 lascaN = vec3(0.0);',
    cor: `{ vec3 n = normalize(vNormalMundo); float dist = length(vMundo - cameraPosition);
  float fino = 1.0 / (1.0 + dist / 260.0); float medio = 1.0 / (1.0 + dist / 2600.0);
  vec4 g1 = texture2D(uRuido, vMundo.xz * 0.0016); vec4 g2 = texture2D(uRuido, vMundo.xz * 0.013); vec4 g3 = vec4(0.5); if (dist < 1800.0) g3 = texture2D(uRuido, vMundo.xz * 0.11);
  float ladeira = 1.0 - n.y + (g2.r - 0.5) * 0.16 + (g1.r - 0.5) * 0.1;
  pedraAqui = max(smoothstep(0.2, 0.34, ladeira), smoothstep(${m(-200)}, ${m(40)}, vMundo.y + (g1.a - 0.5) * 260.0)) * smoothstep(6.0, 26.0, vMundo.y);
  neveAqui = smoothstep(${m(0)}, ${m(140)}, vMundo.y + (g1.r - 0.5) * 260.0 + (g2.r - 0.5) * 90.0) * (1.0 - smoothstep(0.3, 0.52, ladeira));
  vec3 pedra = vec3(0.0); vec4 pa = vec4(0.5); vec4 pb = vec4(0.5);
  if (pedraAqui > 0.01) {
  // a pedra é pintada pelos lados, para não esticar nos paredões
  vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z;
  pa = texture2D(uRuido, vMundo.zy * vec2(0.0023, 0.0034)) * w.x + texture2D(uRuido, vMundo.xz * 0.0023) * w.y + texture2D(uRuido, vMundo.xy * vec2(0.0023, 0.0034)) * w.z;
#ifdef LEVE
  pb = g2;
#else
  pb = texture2D(uRuido, vMundo.zy * 0.0187) * w.x + texture2D(uRuido, vMundo.xz * 0.0187) * w.y + texture2D(uRuido, vMundo.xy * 0.0187) * w.z;
#endif
  float camadas = texture2D(uRuido, vec2(vMundo.y * 0.013 + g1.r * 0.6, 0.31)).r;
  pedra = mix(vec3(0.06, 0.054, 0.05), vec3(0.27, 0.245, 0.215), clamp((pa.r - 0.5) * 1.1 + 0.35 + camadas * 0.3 + (pb.r - 0.5) * 0.9 * mix(0.35, 1.0, medio), 0.0, 1.0)); }
  vec3 chao = diffuseColor.rgb * (0.36 + 0.4 * g1.a + 0.34 * mix(0.5, g2.r, medio) + 0.5 * (g3.r - 0.5) * fino);
  chao = mix(chao, chao * vec3(1.25, 1.02, 0.7), smoothstep(0.5, 0.85, g2.a) * 0.5);
  chao = mix(chao, pedra, pedraAqui);
  diffuseColor.rgb = mix(chao, vec3(0.86, 0.9, 0.96), neveAqui);
  asperoAqui = mix(mix(0.96, 0.8, pedraAqui), 0.55, neveAqui);
  inclina = ((g3.gb - 0.5) * 0.9 * fino + (g2.gb - 0.5) * 0.55 * medio) * (1.0 - pedraAqui) * (1.0 - neveAqui * 0.6);
  lascaN = vec3((pa.g - 0.5) * 2.4 + (pb.g - 0.5) * 2.0 * mix(0.3, 1.0, medio), (pa.r - 0.5) * 0.5, (pa.b - 0.5) * 2.4 + (pb.b - 0.5) * 2.0 * mix(0.3, 1.0, medio)) * pedraAqui * (1.0 - 0.75 * neveAqui); }`,
    aspero: 'roughnessFactor = asperoAqui;',
    normal: 'normal = normalize((viewMatrix * vec4(normalize(normalize(vNormalMundo) + vec3(inclina.x, 0.0, inclina.y) + lascaN), 0.0)).xyz);',
  });
}

// ---------- Pedaços do chão ----------
export function criarTerreno(guardar, u) {
  const grupo = new THREE.Group();
  const mat = guardar(materialDoChao(u));
  const P = mundo.PEDACO;
  const pedacos = [];
  for (let i = 0; i < mundo.NI; i++) {
    for (let j = 0; j < mundo.NJ; j++) {
      const x0 = mundo.MAPA.x0 + i * P; const z0 = mundo.MAPA.z0 + j * P;
      // só os pedaços com terra (ou fundo raso, que aparece pela água)
      let tem = false;
      for (let a = 0; a <= 12 && !tem; a++) for (let b = 0; b <= 12 && !tem; b++) if (mundo.altura(x0 + (a / 12) * P, z0 + (b / 12) * P) > -14) tem = true;
      if (!tem) continue;
      const mesh = new THREE.Mesh(undefined, mat);
      mesh.visible = false;
      mesh.matrixAutoUpdate = false; mesh.receiveShadow = true;
      grupo.add(mesh);
      pedacos.push({ i, j, x0, z0, geos: [null, null, null, null], uso: [0, 0, 0, 0], nivel: -1, mesh });
    }
  }

  function montarGeo(pd, nivel) {
    const n = RES[nivel]; const passo = P / n;
    const N = n + 1; const E = N + 2; // grade com uma borda a mais para as normais
    const hs = new Float32Array(E * E);
    for (let b = 0; b < E; b++) for (let a = 0; a < E; a++) hs[b * E + a] = mundo.altura(pd.x0 + (a - 1) * passo, pd.z0 + (b - 1) * passo);
    const nv = N * N; const borda = 4 * n; // saia em volta (esconde frestas entre níveis diferentes)
    const pos = new Float32Array((nv + borda) * 3); const nor = new Float32Array((nv + borda) * 3); const cor = new Float32Array((nv + borda) * 3);
    const c = new THREE.Color();
    for (let b = 0; b < N; b++) {
      for (let a = 0; a < N; a++) {
        const x = pd.x0 + a * passo; const z = pd.z0 + b * passo;
        const h = hs[(b + 1) * E + a + 1];
        const k = (b * N + a) * 3;
        pos[k] = x; pos[k + 1] = h; pos[k + 2] = z;
        const dx = (hs[(b + 1) * E + a + 2] - hs[(b + 1) * E + a]) / (2 * passo);
        const dz = (hs[(b + 2) * E + a + 1] - hs[b * E + a + 1]) / (2 * passo);
        const l = Math.hypot(dx, 1, dz);
        nor[k] = -dx / l; nor[k + 1] = 1 / l; nor[k + 2] = -dz / l;
        corDoChao(c, x, z, h);
        cor[k] = c.r; cor[k + 1] = c.g; cor[k + 2] = c.b;
      }
    }
    const idx = [];
    for (let b = 0; b < n; b++) {
      for (let a = 0; a < n; a++) {
        const p0 = b * N + a; const p1 = p0 + 1; const p2 = p0 + N; const p3 = p2 + 1;
        idx.push(p0, p2, p1, p1, p2, p3);
      }
    }
    // saia: a borda repetida uns metros para baixo
    const contorno = [];
    for (let a = 0; a < n; a++) contorno.push(a);
    for (let b = 0; b < n; b++) contorno.push(b * N + n);
    for (let a = n; a > 0; a--) contorno.push(n * N + a);
    for (let b = n; b > 0; b--) contorno.push(b * N);
    const fundo = 6 + passo * 0.25;
    contorno.forEach((v, k) => {
      const o = (nv + k) * 3;
      pos[o] = pos[v * 3]; pos[o + 1] = pos[v * 3 + 1] - fundo; pos[o + 2] = pos[v * 3 + 2];
      nor.set(nor.subarray(v * 3, v * 3 + 3), o); cor.set(cor.subarray(v * 3, v * 3 + 3), o);
    });
    for (let k = 0; k < contorno.length; k++) {
      const a = contorno[k]; const b = contorno[(k + 1) % contorno.length];
      const sa = nv + k; const sb = nv + ((k + 1) % contorno.length);
      idx.push(a, sa, b, b, sa, sb, a, b, sa, b, sb, sa); // dos dois lados
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(cor, 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }

  let fator = 1; // aumenta quando o aparelho está sofrendo (menos detalhe)
  const nivelPara = (d) => (d < 1300 * fator ? 0 : d < 3800 * fator ? 1 : d < 8500 * fator ? 2 : 3);
  let relogio = 0;

  // Escolhe o nível de cada pedaço e monta o que falta, gastando no máximo `orcamento` ms.
  // longe: até onde se enxerga (a neblina); o que passa disso nem é desenhado
  function atualizar(cam, dt = 0, orcamento = 6, longe = Infinity) {
    relogio += dt;
    const t0 = performance.now();
    const pend = [];
    for (const pd of pedacos) {
      const dx = Math.max(pd.x0 - cam.x, 0, cam.x - (pd.x0 + P)); const dz = Math.max(pd.z0 - cam.z, 0, cam.z - (pd.z0 + P));
      const d = Math.hypot(dx, dz, Math.max(0, cam.y - 300) * 0.6);
      if (Math.hypot(dx, dz) > longe + 500) { pd.mesh.visible = false; continue; }
      const quer = nivelPara(d);
      pd.uso[quer] = relogio;
      if (pd.geos[quer]) usar(pd, quer);
      else pend.push({ pd, quer, d });
    }
    // monta primeiro os mais perto; o mais grosso de todos sai na hora (é barato)
    pend.sort((a, b) => a.d - b.d);
    for (const { pd, quer } of pend) {
      if (!pd.geos[3]) { pd.geos[3] = montarGeo(pd, 3); }
      if (performance.now() - t0 < orcamento) { pd.geos[quer] = montarGeo(pd, quer); usar(pd, quer); continue; }
      // enquanto isso, usa o melhor nível já pronto
      let melhor = -1;
      for (let k = quer + 1; k < 4 && melhor < 0; k++) if (pd.geos[k]) melhor = k;
      for (let k = quer - 1; k >= 0 && melhor < 0; k--) if (pd.geos[k]) melhor = k;
      if (melhor >= 0) usar(pd, melhor);
    }
    // libera o detalhe que não é usado há uns segundos
    for (const pd of pedacos) {
      for (let k = 0; k < 3; k++) {
        if (pd.geos[k] && pd.nivel !== k && relogio - pd.uso[k] > 8) { pd.geos[k].dispose(); pd.geos[k] = null; }
      }
    }
  }
  function usar(pd, k) {
    if (pd.nivel === k && pd.mesh.visible) return;
    pd.mesh.geometry = pd.geos[k];
    pd.mesh.visible = true;
    pd.nivel = k;
  }

  // aparelho sofrendo: a pedra perde a camada de detalhe fino
  function destruir() { for (const pd of pedacos) for (const g of pd.geos) g?.dispose(); }
  return {
    grupo, atualizar, destruir,
    detalhe(f) { fator = f; aliviar(mat, f < 0.9); },
    info: () => ({ pedacos: pedacos.length, finos: pedacos.filter((p) => p.nivel === 0).length, montados: pedacos.reduce((s, p) => s + p.geos.filter(Boolean).length, 0) }),
  };
}

// ---------- Água doce ----------
// Fitas que seguem uma linha (rio e estradas): cada ponto vira dois vértices, um de cada lado.
function fita(pontos, largura, alturaDe, cor) {
  const pos = []; const nor = []; const col = []; const idx = [];
  const c = new THREE.Color(cor);
  for (let k = 0; k < pontos.length; k++) {
    const [x, z] = pontos[k];
    const [ax, az] = pontos[Math.max(0, k - 1)]; const [bx, bz] = pontos[Math.min(pontos.length - 1, k + 1)];
    let tx = bx - ax; let tz = bz - az; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const nx = -tz * largura / 2; const nz = tx * largura / 2;
    pos.push(x + nx, alturaDe(x + nx, z + nz, k), z + nz, x - nx, alturaDe(x - nx, z - nz, k), z - nz);
    nor.push(0, 1, 0, 0, 1, 0);
    col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    if (k > 0) { const o = (k - 1) * 2; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}
// redesenha uma linha a cada `passo` metros
function densa(pontos, passo) {
  const out = [];
  for (let i = 0; i < pontos.length - 1; i++) {
    const [ax, az] = pontos[i]; const [bx, bz] = pontos[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / passo));
    for (let k = 0; k < n; k++) out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  out.push(pontos.at(-1));
  return out;
}

export function montarAguaDoce(guardar, matAgua) {
  const grupo = new THREE.Group();
  for (const r of mundo.RIOS) {
    // a fita do rio vai até onde ele encontra o mar (ali a água do mar já cobre)
    const fim = r.niveis.findIndex((v, k) => v <= 0 && mundo.alturaNatural(r.pontos[k][0], r.pontos[k][1]) < -0.5);
    const pts = r.pontos.slice(0, fim > 0 ? fim + 1 : undefined);
    const niveis = r.niveis;
    const g = guardar(fita(pts, r.largura + 6, (x, z, k) => niveis[k] + 0.12, '#ffffff'));
    grupo.add(new THREE.Mesh(g, matAgua));
  }
  for (const l of mundo.LAGOS) {
    const g = guardar(new THREE.CircleGeometry(l.r + 6, 48)); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, matAgua); m.position.set(l.x, l.nivel + 0.12, l.z);
    grupo.add(m);
  }
  return grupo;
}

// ---------- Estradas ----------
export function montarEstradas(guardar, u) {
  const grupo = new THREE.Group();
  const mat = guardar(naturalizar(pbr('#ffffff', { vertexColors: true }), u, 'simples'));
  for (const e of mundo.ESTRADAS) {
    const pts = densa(e.pontos, 18);
    const alt = (x, z) => Math.max(mundo.altura(x, z), mundo.nivelAgua(x, z) + 0.9) + 0.6;
    grupo.add(new THREE.Mesh(guardar(fita(pts, 7, alt, '#9a9184')), mat));
    // a faixa do meio, tracejada de leve
    grupo.add(new THREE.Mesh(guardar(fita(pts.filter((_, k) => k % 2 === 0), 0.35, (x, z) => alt(x, z) + 0.04, '#f2e7c4')), mat));
  }
  return grupo;
}

// ---------- Árvores (só as perto da câmera) ----------
// Longe dos aeroportos, cada árvore de um bosque ganha companheiras (só no desenho: a física só olha as
// que ficam perto das pistas, e essas não mudam).
function comBosques(lista, i, j) {
  const rnd = mundo.semente(311 + i * 97 + j * 1013); const out = [...lista];
  for (const a of lista) {
    if (a.tipo === 'coqueiro' || mundo.mato(a.x, a.z) < 0.52) continue;
    if (mundo.AEROPORTOS.some((ap) => Math.hypot(a.x - ap.pista.x, a.z - ap.pista.z) < ap.pista.comprimento / 2 + 1700)) continue;
    for (let k = 0; k < 3; k++) {
      const g = rnd() * 6.283; const d = 6 + rnd() * 16; const x = a.x + Math.cos(g) * d; const z = a.z + Math.sin(g) * d; const y = mundo.altura(x, z);
      if (Math.abs(y - a.y) > 9 || y < 5 || mundo.nivelAgua(x, z) > y - 0.5 || mundo.distEstrada(x, z) < 14 || mundo.plantacao(x, z) >= 0) continue;
      out.push({ x, y, z, tam: 0.6 + rnd() * 0.8, tipo: a.tipo, giro: rnd() * 6.283 });
    }
  }
  return out;
}

export function criarArvores(guardar, u) {
  const grupo = new THREE.Group();
  const { mat, ...modelos } = modelosDeArvore(guardar, u);
  const TIPOS = Object.fromEntries(Object.entries(modelos).map(([tipo, m]) => [tipo, { geo: m.perto, longe: m.longe, cores: m.cores, max: tipo === 'coqueiro' ? 2500 : 9000 }]));
  for (const t of Object.values(TIPOS)) {
    t.ims = [new THREE.InstancedMesh(t.geo, mat, 1500), new THREE.InstancedMesh(t.longe, mat, t.max)]; // perto e longe
    for (const im of t.ims) { im.count = 0; im.frustumCulled = false; im.setColorAt(0, tmpC.set('#fff')); grupo.add(im); }
  }
  // matrizes prontas de cada pedaço (feitas uma vez só)
  const prontos = new Map();
  function doPedaco(i, j) {
    const k = i * 1000 + j;
    if (prontos.has(k)) return prontos.get(k);
    const lista = comBosques(mundo.arvoresDoPedaco(i, j), i, j);
    const r = {};
    for (const tipo of Object.keys(TIPOS)) {
      const itens = lista.filter((a) => a.tipo === tipo);
      const mats = new Float32Array(itens.length * 16); const cores = new Float32Array(itens.length * 3);
      itens.forEach((a, n) => {
        tmpM.compose(tmpP.set(a.x, a.y - 0.3, a.z), tmpQ.setFromAxisAngle(UP, a.giro), tmpS.setScalar(a.tam));
        tmpM.toArray(mats, n * 16);
        tmpC.set(TIPOS[tipo].cores[n % TIPOS[tipo].cores.length]).toArray(cores, n * 3);
      });
      r[tipo] = { mats, cores, n: itens.length };
    }
    prontos.set(k, r);
    return r;
  }
  let raio = 2400;
  let ultimo = null;
  function atualizar(cam, forcar = false) {
    const alto = cam.y > 2600; // lá do alto, as árvores nem aparecem (o chão já é verde-escuro)
    const chave = alto ? 'alto' : `${Math.round(cam.x / 250)},${Math.round(cam.z / 250)},${Math.round(cam.y / 250)},${raio}`;
    if (!forcar && chave === ultimo) return;
    ultimo = chave;
    for (const t of Object.values(TIPOS)) for (const im of t.ims) im.count = 0;
    if (alto) return;
    const a = mundo.pedacoDe(cam.x - raio, cam.z - raio); const b = mundo.pedacoDe(cam.x + raio, cam.z + raio);
    const P = mundo.PEDACO;
    for (let i = Math.max(0, a.i); i <= Math.min(mundo.NI - 1, b.i); i++) {
      for (let j = Math.max(0, a.j); j <= Math.min(mundo.NJ - 1, b.j); j++) {
        const x0 = mundo.MAPA.x0 + i * P; const z0 = mundo.MAPA.z0 + j * P;
        const dx = Math.max(x0 - cam.x, 0, cam.x - x0 - P); const dz = Math.max(z0 - cam.z, 0, cam.z - z0 - P);
        if (Math.hypot(dx, dz) > raio) continue;
        const r = doPedaco(i, j);
        for (const [tipo, t] of Object.entries(TIPOS)) {
          const d = r[tipo];
          for (let k = 0; k < d.n; k++) {
            const o = k * 16; const c = k * 3; const dist = Math.hypot(d.mats[o + 12] - cam.x, d.mats[o + 14] - cam.z, cam.y - d.mats[o + 13]);
            if (dist > raio + 300) continue;
            let im = t.ims[dist < 420 ? 0 : 1]; if (im.count >= im.instanceMatrix.count) im = t.ims[1];
            if (im.count >= im.instanceMatrix.count) break;
            const m = im.instanceMatrix.array; const w = im.count * 16; for (let e = 0; e < 16; e++) m[w + e] = d.mats[o + e];
            const q = im.instanceColor.array; const v = im.count * 3; q[v] = d.cores[c]; q[v + 1] = d.cores[c + 1]; q[v + 2] = d.cores[c + 2];
            im.count++;
          }
        }
      }
    }
    for (const t of Object.values(TIPOS)) for (const im of t.ims) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
  }
  return {
    grupo, atualizar,
    alcance(r) { if (r !== raio) { raio = r; ultimo = null; } },
    quantas: () => Object.values(TIPOS).reduce((s, t) => s + t.ims[0].count + t.ims[1].count, 0),
  };
}

// ---------- Vila, farol e fazenda ----------
export function montarEnfeites(guardar, u) {
  const grupo = new THREE.Group();
  const mat = guardar(naturalizar(pbr('#ffffff', { vertexColors: true }), u, 'simples'));
  const { caixa, cilindro, telhado: geoTelhado, esfera, cone } = FORMAS;

  // casas: paredes e telhados em instâncias
  const casas = mundo.casas();
  const geoParede = guardar(caixa.clone()); geoParede.translate(0, 0.5, 0);
  const geoTel = guardar(geoTelhado.clone());
  const paredes = new THREE.InstancedMesh(geoParede, guardar(naturalizar(pbr('#ffffff', { roughness: 0.8 }), u, 'simples')), casas.length + 2);
  const telhados = new THREE.InstancedMesh(geoTel, guardar(naturalizar(pbr('#ffffff', { roughness: 0.8 }), u, 'simples')), casas.length + 2);
  const CORES = ['#fffaf0', '#ffe3c4', '#ffd0d6', '#cfe6ff', '#fff0a8', '#d8f2d0'];
  const TELHAS = ['#d0553c', '#b8452f', '#c96a3a', '#a94a3a'];
  casas.forEach((c, k) => {
    tmpQ.setFromAxisAngle(UP, c.giro);
    paredes.setMatrixAt(k, tmpM.compose(tmpP.set(c.x, c.y - 0.5, c.z), tmpQ, tmpS.set(c.larg, c.alto + 0.5, c.fundo)));
    paredes.setColorAt(k, tmpC.set(CORES[c.cor]));
    telhados.setMatrixAt(k, tmpM.compose(tmpP.set(c.x, c.y + c.alto, c.z), tmpQ, tmpS.set(c.larg * 1.1, c.fundo * 0.36, c.fundo * 1.12)));
    telhados.setColorAt(k, tmpC.set(TELHAS[k % TELHAS.length]));
  });
  // igrejinha no meio da Vila do Porto
  const V = mundo.VILA; const ig = { x: V.x - 120, z: V.z + 60 }; const hv = mundo.altura(ig.x, ig.z);
  const n0 = casas.length;
  paredes.setMatrixAt(n0, tmpM.compose(tmpP.set(ig.x, hv - 0.5, ig.z), tmpQ.identity(), tmpS.set(10, 11, 18)));
  paredes.setColorAt(n0, tmpC.set('#ffffff'));
  paredes.setMatrixAt(n0 + 1, tmpM.compose(tmpP.set(ig.x, hv - 0.5, ig.z - 10), tmpQ.identity(), tmpS.set(5, 22, 5)));
  paredes.setColorAt(n0 + 1, tmpC.set('#ffffff'));
  tmpQ.setFromAxisAngle(UP, Math.PI / 2);
  telhados.setMatrixAt(n0, tmpM.compose(tmpP.set(ig.x, hv + 10.5, ig.z), tmpQ, tmpS.set(19, 5, 11)));
  telhados.setColorAt(n0, tmpC.set('#3d6fb8'));
  telhados.setMatrixAt(n0 + 1, tmpM.compose(tmpP.set(ig.x, hv + 21.5, ig.z - 10), tmpQ, tmpS.set(5.5, 4, 5.5)));
  telhados.setColorAt(n0 + 1, tmpC.set('#3d6fb8'));
  paredes.computeBoundingSphere(); telhados.computeBoundingSphere();
  grupo.add(paredes, telhados);

  const pecas = [];
  const add = (geo, matriz, cor) => pecas.push({ geo, matriz, cor });
  // farol listrado na ponta oeste
  const F = mundo.FAROL; const hf = Math.max(2, mundo.altura(F.x, F.z));
  for (let k = 0; k < 5; k++) add(cilindro, M(F.x, hf + 2 + k * 4, F.z, 0, 0, 0, 2.4 - k * 0.2, 4, 2.4 - k * 0.2), k % 2 ? '#e8453c' : '#ffffff');
  add(cilindro, M(F.x, hf + 21.5, F.z, 0, 0, 0, 1.7, 3, 1.7), '#ffe27a');
  add(cone, M(F.x, hf + 24.2, F.z, 0, 0, 0, 2.3, 2.2, 2.3), '#3d4552');
  // cais da Vila do Porto, com barquinhos, na foz do rio
  const foz = { x: 5250, z: -3740 };
  add(caixa, M(foz.x, 1.3, foz.z, 0, 0.5, 0, 90, 0.8, 9), '#a37b52');
  for (let k = 0; k < 6; k++) add(cilindro, M(foz.x - 40 + k * 16 * Math.cos(0.5), 0, foz.z + k * 16 * Math.sin(-0.5) + 3, 0, 0, 0, 0.4, 3, 0.4), '#6e5236');
  const barco = (x, z, giro, cor) => {
    add(caixa, M(x, 0.5, z, 0, giro, 0, 7, 1.2, 2.6), cor);
    add(caixa, M(x, 1.4, z, 0, giro, 0, 2.4, 1, 1.8), '#ffffff');
    add(cilindro, M(x + Math.cos(giro) * 1.5, 4, z - Math.sin(giro) * 1.5, 0, 0, 0, 0.1, 6, 0.1), '#d8d0c0');
  };
  barco(foz.x + 30, foz.z + 30, 0.4, '#e8453c'); barco(foz.x + 60, foz.z + 12, 1.2, '#2f6fd6'); barco(foz.x + 5, foz.z + 40, 2.2, '#f2b100');
  barco(19500, -350, 0.3, '#2a9d5c');
  // fazenda: cerca em volta do pasto e fardos de feno
  const fz = mundo.AEROPORTOS[2]; const ps = fz.pasto;
  const giroFz = (90 - fz.pista.rumo) * Math.PI / 180;
  const canto = (ao, lado) => mundo.paraMundo(fz, ao, lado);
  const lados = [[ps.a0, ps.l0, ps.a1, ps.l0], [ps.a1, ps.l0, ps.a1, ps.l1], [ps.a1, ps.l1, ps.a0, ps.l1], [ps.a0, ps.l1, ps.a0, ps.l0]];
  for (const [a0, l0, a1, l1] of lados) {
    const comp = Math.hypot(a1 - a0, l1 - l0); const n = Math.round(comp / 8);
    for (let k = 0; k <= n; k++) {
      const w = canto(a0 + ((a1 - a0) * k) / n, l0 + ((l1 - l0) * k) / n);
      add(caixa, M(w.x, mundo.altura(w.x, w.z) + 0.6, w.z, 0, giroFz, 0, 0.25, 1.4, 0.25), '#8a6440');
    }
    const meio = canto((a0 + a1) / 2, (l0 + l1) / 2); const hm = mundo.altura(meio.x, meio.z);
    const giro = giroFz + Math.atan2(-(l1 - l0), a1 - a0);
    for (const y of [0.55, 1.05]) add(caixa, M(meio.x, hm + y, meio.z, 0, giro, 0, comp, 0.12, 0.1), '#b08a5c');
  }
  for (let k = 0; k < 8; k++) {
    const w = canto(-560 + k * 37, -170 - (k % 3) * 40);
    add(cilindro, M(w.x, mundo.altura(w.x, w.z) + 0.8, w.z, Math.PI / 2, k, 0, 0.8, 1.4, 0.8), '#e3c25a');
  }
  const fixo = new THREE.Mesh(guardar(juntar(pecas)), mat);
  grupo.add(fixo);

  // bichos da fazenda: vaca (corpo, cabeça, pernas e manchas) e ovelha (bolota de lã)
  const geoVaca = guardar(juntar([
    { geo: caixa, matriz: M(0, 1.3, 0, 0, 0, 0, 2.2, 1.1, 0.95), cor: '#fafafa' },
    { geo: caixa, matriz: M(0.3, 1.5, 0.48, 0, 0, 0, 0.8, 0.6, 0.04), cor: '#2a2a2a' },
    { geo: caixa, matriz: M(-0.5, 1.2, -0.48, 0, 0, 0, 0.7, 0.5, 0.04), cor: '#2a2a2a' },
    { geo: caixa, matriz: M(1.35, 1.65, 0, 0, 0, -0.3, 0.7, 0.6, 0.6), cor: '#fafafa' },
    { geo: caixa, matriz: M(1.7, 1.5, 0, 0, 0, -0.3, 0.25, 0.4, 0.5), cor: '#f2a3a8' },
    ...[[-0.8, -0.3], [-0.8, 0.3], [0.8, -0.3], [0.8, 0.3]].map(([x, z]) => ({ geo: caixa, matriz: M(x, 0.4, z, 0, 0, 0, 0.22, 0.8, 0.22), cor: '#efefef' })),
  ]));
  const geoOvelha = guardar(juntar([
    { geo: esfera, matriz: M(0, 0.95, 0, 0, 0, 0, 0.85, 0.6, 0.55), cor: '#f6f2e8' },
    { geo: caixa, matriz: M(0.75, 1.1, 0, 0, 0, -0.3, 0.4, 0.38, 0.32), cor: '#2a2624' },
    ...[[-0.4, -0.2], [-0.4, 0.2], [0.4, -0.2], [0.4, 0.2]].map(([x, z]) => ({ geo: caixa, matriz: M(x, 0.3, z, 0, 0, 0, 0.12, 0.6, 0.12), cor: '#2a2624' })),
  ]));
  const bichos = mundo.bichos();
  const vacas = bichos.filter((b) => b.tipo === 'vaca'); const ovelhas = bichos.filter((b) => b.tipo === 'ovelha');
  const imV = new THREE.InstancedMesh(geoVaca, mat, vacas.length); const imO = new THREE.InstancedMesh(geoOvelha, mat, ovelhas.length);
  const pousar = (im, lista) => { lista.forEach((b, k) => im.setMatrixAt(k, tmpM.compose(tmpP.set(b.x, b.y, b.z), tmpQ.setFromAxisAngle(UP, b.giro), tmpS.setScalar(1.6)))); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); };
  pousar(imV, vacas); pousar(imO, ovelhas);
  grupo.add(imV, imO);
  return {
    grupo,
    // os bichos andam devagarinho, pastando
    animar(t) {
      const mexe = (im, lista) => {
        lista.forEach((b, k) => { const g = b.giro + Math.sin(t * 0.05 + b.fase) * 0.8; im.setMatrixAt(k, tmpM.compose(tmpP.set(b.x + Math.sin(t * 0.03 + b.fase) * 6, b.y, b.z + Math.cos(t * 0.027 + b.fase) * 6), tmpQ.setFromAxisAngle(UP, g), tmpS.setScalar(1.6))); });
        im.instanceMatrix.needsUpdate = true;
      };
      mexe(imV, vacas); mexe(imO, ovelhas);
    },
  };
}
