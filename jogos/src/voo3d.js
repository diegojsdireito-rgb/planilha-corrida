// Céu Aberto em 3D: monta a cena do Arquipélago Azul (céu, mar, chão em pedaços, rio, estradas,
// árvores, vila, os quatro aeroportos, nuvens e chuva), o Sabiá e as câmeras. A física fica em voo.js;
// aqui só se desenha o estado que ela calcula. O chão está em voo3d-terreno.js e os aeroportos em
// voo3d-aeroportos.js. Os eixos são os mesmos da física: x leste, y para cima, z sul; o avião aponta
// o nariz para -z.
import { criarMarDeNuvens, criarRiscos, criarRastro, criarClarao, haloDosPontos } from './voo3d-efeitos.js';
import { THREE, textura, texturaPura, toon, descartar } from './3d/base.js';
import { uniformesDoCeu, criarCeu, criarAmbiente, criarSombraDoRelevo, materialDaAgua, aliviar, naturalizar, pbr, criarTufos } from './3d/natureza.js';
import { criarFluidez } from './3d/fluidez.js';
import * as mundo from './voo-mundo.js';
import { juntar, M, UP, FORMAS, texLuz } from './voo3d-pecas.js';
import { criarTerreno, montarAguaDoce, montarEstradas, criarArvores, montarEnfeites } from './voo3d-terreno.js';
import { montarAeroporto } from './voo3d-aeroportos.js';
import { criarSabia, criarAviao, animarAviao, criarEfeitos } from './voo3d-avioes.js';

export { criarSabia };

const RAD = Math.PI / 180;
const tmpM = new THREE.Matrix4(); const tmpQ = new THREE.Quaternion(); const tmpP = new THREE.Vector3(); const tmpS = new THREE.Vector3();
const tmpC = new THREE.Color(); const tmpE = new THREE.Euler(); const tmpEixo = new THREE.Vector3();

function texSombra() {
  return textura(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.55, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  });
}

// A lua: um disco claro com manchas.
function texLua() {
  const s = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  return texturaPura(256, (x, y) => {
    const r = Math.hypot(x, y); const disco = 1 - s(0.3, 0.315, r); const halo = 0.55 * Math.max(0, 1 - r) ** 2.6;
    let m = 0; for (const [a, b, q] of [[-0.09, 0.09, 0.09], [0.11, -0.03, 0.07], [-0.03, -0.14, 0.055], [0.09, 0.14, 0.045], [-0.17, -0.05, 0.04]]) m = Math.max(m, 1 - s(q * 0.6, q * 1.15, Math.hypot(x - a, y - b)));
    const v = (1 - 0.16 * m) * (1 - 0.1 * (r / 0.31) ** 4); const mis = (l, h) => l * disco + h * (1 - disco);
    return [mis(0.957 * v, 0.82), mis(0.95 * v, 0.88), mis(0.9 * v, 1), disco + halo * (1 - disco)];
  });
}

// ---------- Horas do dia ----------
// manhã: sol baixo e luz dourada; meio-dia: sol alto, luz branca e céu bem azul; pôr do sol: laranja.
const HORAS = {
  manha: { amb: 0.6, ceu: ['#2a62ae', '#86b4e2', '#f4cfa0'], nevoa: '#e8dcc8', sol: { az: 78, el: 14 }, luz: 0xffd29a, luzI: 4.2, hemi: [0xffe9cf, 0x6d7a50, 0.95], mar: '#1d567e', fundo: '#0f3c5f', halo: '#ffe2a8' },
  tarde: { amb: 0.5, ceu: ['#1450b0', '#4f93dc', '#a9cbea'], nevoa: '#b4cde4', sol: { az: 200, el: 72 }, luz: 0xffffff, luzI: 4.6, hemi: [0xeaf6ff, 0x6f8a55, 1.2], mar: '#15557f', fundo: '#0b3a5e', halo: '#ffffff' },
  por: { amb: 1.25, ceu: ['#253c7a', '#a57f8f', '#f2a063'], nevoa: '#d99873', sol: { az: 272, el: 5 }, luz: 0xffb27a, luzI: 4.2, hemi: [0xffcaa6, 0x5c4a5e, 1.0], mar: '#2b4a70', fundo: '#162b4a', halo: '#ffcf8a' },
  // noite: o "sol" é a lua (luz azulada e fraca), céu escuro com estrelas e as luzes acesas
  noite: { amb: 2.6, ceu: ['#03060f', '#0a1430', '#1a2a52'], nevoa: '#0e1832', sol: { az: 135, el: 34 }, luz: 0xa9bcff, luzI: 1.5, hemi: [0x4a5a88, 0x05080e, 0.3], mar: '#0c2242', fundo: '#061327', halo: '#e8eeff', noite: true },
};
// o tempo puxa as cores para o cinza, escurece a luz e fecha a neblina
const CLIMA = {
  sol: { cinza: null, mistura: 0, luz: 1, perto: 3000, longe: 26000, sol: true },
  nuvens: { cinza: '#c3cbd5', mistura: 0.4, luz: 0.78, perto: 2200, longe: 16000, sol: true },
  chuva: { cinza: '#8e98a4', mistura: 0.8, luz: 0.5, perto: 250, longe: 4500, sol: false },
  neblina: { cinza: '#d9dee3', mistura: 0.85, luz: 0.62, perto: 40, longe: 1300, sol: false },
  // por cima das nuvens é um dia de sol; embaixo delas (abaixo), luz fraca e névoa cinza
  mar: { cinza: null, mistura: 0, luz: 1, perto: 3000, longe: 26000, sol: true, abaixo: { luz: 0.16, perto: 700, longe: 9000 } },
};

// As câmeras: nome que aparece na tela e se é "de fora" (mostra a bússola em fita).
export const CAMERAS = [
  { id: 'cabine', nome: 'Cabine', icone: '🧑‍✈️' },
  { id: 'fora', nome: 'Perseguição', icone: '🎥' },
  { id: 'longe', nome: 'Perseguição longe', icone: '🔭' },
  { id: 'lateral', nome: 'Lateral', icone: '↔️' },
  { id: 'frente', nome: 'De frente', icone: '👀' },
  { id: 'cauda', nome: 'Na cauda', icone: '🛩️' },
  { id: 'torre', nome: 'Torre', icone: '🗼' },
  { id: 'cima', nome: 'De cima', icone: '⬇️' },
  { id: 'livre', nome: 'Livre (arraste)', icone: '🔄' },
];

// ---------- Cena ----------
export function criarCena(canvas, { reduzirMovimento = false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', logarithmicDepthBuffer: true });
    if (!renderer.getContext()) throw new Error('sem contexto');
  } catch {
    return null;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.CustomToneMapping; // a "cor de filme" de natureza.js
  renderer.toneMappingExposure = 0.8;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; // só o avião faz esta sombra

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 1, 48000);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x666666, 1); cena.add(hemi);
  const sol = new THREE.DirectionalLight(0xffffff, 2); cena.add(sol, sol.target);
  const descartaveis = [];
  const guardar = (x) => { descartaveis.push(x); return x; };

  // céu, luz de ambiente e o mapa de sombras das montanhas (tudo em natureza.js)
  const relevo = criarSombraDoRelevo(mundo.MAPA, 80, mundo.altura);
  const u = { ...uniformesDoCeu(), ...relevo.u };
  const ceu = criarCeu(u, 20000); guardar(ceu.geometry); guardar(ceu.material);
  cena.add(ceu);
  const ambiente = criarAmbiente(renderer, cena, u);
  const astro = new THREE.Sprite(guardar(new THREE.SpriteMaterial({ map: guardar(texLua()), color: 0xfff6d6, fog: false, depthWrite: false, transparent: true })));
  astro.scale.set(1300, 1300, 1);
  astro.renderOrder = -9;
  cena.add(astro);
  const dirAstro = new THREE.Vector3(0, 1, 0);

  // estrelas (só à noite): pontinhos numa esfera que acompanha a câmera
  const estrelas = (() => {
    const rnd = mundo.semente(31); const pos = []; const cor = [];
    for (let k = 0; k < 900; k++) {
      const y = 0.06 + rnd() * 0.94; const a = rnd() * Math.PI * 2; const r = Math.sqrt(1 - y * y);
      pos.push(Math.cos(a) * r * 15000, y * 15000, Math.sin(a) * r * 15000);
      const b = 0.55 + rnd() * 0.45; tmpC.setRGB(b, b, Math.min(1, b + 0.08)); cor.push(tmpC.r, tmpC.g, tmpC.b);
    }
    const g = guardar(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
    const p = new THREE.Points(g, guardar(new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, transparent: true })));
    p.renderOrder = -9; p.frustumCulled = false; p.visible = false;
    return p;
  })();
  cena.add(estrelas);
  // luzinhas da vila, do vilarejo, do farol e dos prédios dos aeroportos (só à noite)
  const luzesVila = (() => {
    const pos = []; const cor = []; const rnd = mundo.semente(17);
    const quentes = ['#ffd27a', '#ffe3a3', '#ffc46b', '#fff0c8'];
    for (const c of mundo.casas()) {
      if (rnd() < 0.15) continue; // algumas casas já dormiram
      pos.push(c.x, c.y + c.alto * 0.55, c.z); tmpC.set(quentes[Math.floor(rnd() * 4)]); cor.push(tmpC.r, tmpC.g, tmpC.b);
    }
    // postes ao longo da Estrada do Porto
    const e = mundo.ESTRADAS[0].pontos;
    for (let i = 0; i < e.length - 1; i++) {
      const n = Math.round(Math.hypot(e[i + 1][0] - e[i][0], e[i + 1][1] - e[i][1]) / 160);
      for (let k = 0; k < n; k++) {
        const x = e[i][0] + (e[i + 1][0] - e[i][0]) * (k / n); const z = e[i][1] + (e[i + 1][1] - e[i][1]) * (k / n);
        pos.push(x, Math.max(0, mundo.altura(x, z)) + 6, z); tmpC.set('#ffcf8a'); cor.push(tmpC.r, tmpC.g, tmpC.b);
      }
    }
    const F = mundo.FAROL; pos.push(F.x, Math.max(2, mundo.altura(F.x, F.z)) + 22, F.z); tmpC.set('#fff4c0'); cor.push(tmpC.r, tmpC.g, tmpC.b);
    for (const ap of mundo.AEROPORTOS) for (const pr of ap.predios) {
      const w = mundo.paraMundo(ap, pr.ao, pr.lado);
      for (const d of [-0.5, 0, 0.5]) { pos.push(w.x + d * pr.ma, ap.elevacao + pr.alto * 0.6, w.z + d * pr.ml); tmpC.set('#ffe7b0'); cor.push(tmpC.r, tmpC.g, tmpC.b); }
    }
    const g = guardar(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
    const p = new THREE.Points(g, guardar(new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, vertexColors: true, map: texLuz(), transparent: true, depthWrite: false, alphaTest: 0.05 })));
    p.renderOrder = 4; p.visible = false;
    return p;
  })();
  cena.add(luzesVila);

  // mar: uma superfície quase transparente sobre um fundo azul, para as praias rasas aparecerem.
  // Os dois acompanham a câmera (o mundo é grande).
  // A malha é mais fina perto do centro: com triângulos de dezenas de km, a profundidade interpolada
  // perde precisão bem perto da câmera e a água "passava por cima" do hidroavião parado nela.
  const matMar = guardar(materialDaAgua(u, 'mar', { opacidade: 0.72 }));
  const mar = new THREE.Mesh(guardar(gradeDoMar()), matMar);
  mar.rotation.x = -Math.PI / 2; mar.receiveShadow = true;
  cena.add(mar);
  const matFundo = guardar(naturalizar(pbr('#0d3a5c', { roughness: 1 }), u, 'fundo'));
  const fundoMar = new THREE.Mesh(guardar(new THREE.PlaneGeometry(120000, 120000)), matFundo);
  fundoMar.rotation.x = -Math.PI / 2; fundoMar.position.y = -60;
  cena.add(fundoMar);

  // chão, água doce, estradas, árvores, vila e fazenda
  const terreno = criarTerreno(guardar, u);
  cena.add(terreno.grupo);
  const matAgua = guardar(materialDaAgua(u, 'doce', { cor: '#1c5a6e', ondas: 0.35, opacidade: 0.78 }));
  cena.add(montarAguaDoce(guardar, matAgua));
  cena.add(montarEstradas(guardar, u));
  const arvores = criarArvores(guardar, u);
  cena.add(arvores.grupo);
  const enfeites = montarEnfeites(guardar, u);
  cena.add(enfeites.grupo);

  // os quatro aeroportos
  const aeroportos = mundo.AEROPORTOS.map((ap) => montarAeroporto(ap, { guardar, u, renderer, criarSabia }));
  for (const a of aeroportos) { cena.add(a.grupo, a.fora); a.grupo.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); }
  for (const o of enfeites.grupo.children) o.receiveShadow = true;

  // nuvens (só as perto da câmera) e chuva
  const nuvens = criarNuvens(guardar, u);
  cena.add(nuvens.grupo);
  const chuva = criarChuva(guardar);
  cena.add(chuva.linhas);

  const marNuvens = criarMarDeNuvens(guardar, u); cena.add(marNuvens.malha);
  const riscos = criarRiscos(guardar); cena.add(riscos.malha);
  const rastros = [0, 1, 2].map((k) => criarRastro(guardar, k === 2 ? { largura: 0.3, cresce: 6, opacidade: 0.4 } : { largura: 0.14, cresce: 5, opacidade: 0.55 }));
  for (const r of rastros) cena.add(r.malha);
  // o clarão do sol (ou da lua) transborda por cima do que está na frente; some atrás da montanha
  const claraoSol = criarClarao('#ffffff', 1, { porCima: true, ordem: 19 }); cena.add(claraoSol); let solVisto = 0;
  const haloVila = haloDosPontos(luzesVila, guardar, 0.16); haloVila.material.size = 34; cena.add(haloVila);
  // o avião (troca quando o jogador escolhe outro) e a sombra embaixo dele
  let aviao = criarAviao('sabia');
  cena.add(aviao);
  // luzes de navegação à noite: vermelha na asa esquerda, verde na direita e o pisca branco na cauda
  const luzesAviao = ['#ff3b3b', '#34d058', '#ffffff'].map((cor) => {
    const sp = new THREE.Sprite(guardar(new THREE.SpriteMaterial({ map: texLuz(), color: cor, transparent: true, depthWrite: false, fog: false })));
    sp.scale.setScalar(1.1); sp.visible = false; sp.renderOrder = 6;
    const h = criarClarao(cor, 5, { opacidade: 0.85 }); sp.add(h);
    return sp;
  });
  const olhoCabine = new THREE.Vector3(); const olhoCauda = new THREE.Vector3();
  function vestirAviao() {
    aviao.traverse((o) => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });
    const u = aviao.userData;
    luzesAviao.forEach((sp, k) => { sp.position.set(...u.luzes[k]); aviao.add(sp); });
    olhoCabine.set(...u.olho); olhoCauda.set(...u.cauda);
  }
  vestirAviao();
  // troca o modelo do avião (Sabiá, Gavião, Albatroz ou Condor)
  function trocarAviao(tipo) {
    if (aviao.userData.tipo === tipo) return;
    for (const sp of luzesAviao) aviao.remove(sp);
    cena.remove(aviao);
    descartar(aviao);
    aviao = criarAviao(tipo);
    cena.add(aviao);
    vestirAviao();
    efeitos.limpar(); for (const r of rastros) r.limpar();
  }
  // fumaça do Gavião e respingos/espuma do Albatroz
  const efeitos = criarEfeitos(guardar);
  cena.add(efeitos.grupo);
  // a sombra verdadeira: a "câmera" do sol acompanha só o avião, então ela é nítida e barata
  sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.05;
  Object.assign(sol.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 400 });
  let sombraDoSol = false;
  const sombra = new THREE.Mesh(guardar(new THREE.PlaneGeometry(10, 8)), guardar(new THREE.MeshBasicMaterial({ map: guardar(texSombra()), transparent: true, depthWrite: false })));
  sombra.rotation.x = -Math.PI / 2;
  sombra.renderOrder = 2;
  cena.add(sombra);

  // coisas das lições: os aros do circuito (com um caminho tracejado discreto entre eles) e o caminhão na pista
  const licao = { grupo: new THREE.Group(), aros: [], linha: null, caminhao: null, giroflex: null, atual: -1 };
  cena.add(licao.grupo);
  const geoAro = guardar(new THREE.TorusGeometry(1, 0.09, 8, 48));
  function montarLicao({ aros = null, obstaculo = null } = {}) {
    for (const o of [...licao.grupo.children]) { licao.grupo.remove(o); o.traverse?.((x) => { if (x.isMesh || x.isLine || x.isSprite) { if (x.geometry !== geoAro) x.geometry?.dispose?.(); x.material?.dispose?.(); } }); }
    licao.aros = []; licao.linha = null; licao.caminhao = null; licao.giroflex = null; licao.atual = -1;
    if (aros) {
      for (const a of aros) {
        const m = new THREE.Mesh(geoAro, new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: 0.5, depthWrite: false, fog: false }));
        m.position.set(a.x, a.y, a.z);
        m.rotation.set(((a.incl ?? 0) * Math.PI) / 180, (-a.dir * Math.PI) / 180, 0, 'YXZ'); // o furo do aro fica de frente para quem passa
        m.scale.setScalar(a.raio ?? 32);
        m.renderOrder = 5;
        licao.grupo.add(m);
        licao.aros.push(m);
      }
      const g = new THREE.BufferGeometry().setFromPoints(aros.map((a) => new THREE.Vector3(a.x, a.y, a.z)));
      licao.linha = new THREE.Line(g, new THREE.LineDashedMaterial({ color: '#ffe680', dashSize: 40, gapSize: 30, transparent: true, opacity: 0.45, depthWrite: false }));
      licao.linha.computeLineDistances();
      licao.linha.frustumCulled = false;
      licao.grupo.add(licao.linha);
      aroAtual(0);
    }
    if (obstaculo) {
      const { caixa, cilindro } = FORMAS;
      const c = new THREE.Group();
      const pecas = [
        { geo: caixa, matriz: M(0, 1.0, 0, 0, 0, 0, 2.5, 0.5, 9), cor: '#3a3d44' },
        { geo: caixa, matriz: M(0, 1.9, -3.4, 0, 0, 0, 2.5, 2.1, 2.2), cor: '#e8453c' },
        { geo: caixa, matriz: M(0, 2.35, -4.52, 0, 0, 0, 2.2, 0.8, 0.05), cor: '#2f4f73' },
        { geo: cilindro, matriz: M(0, 2.2, 1.1, Math.PI / 2, 0, 0, 1.2, 6.2, 1.2), cor: '#ffd84a' },
        { geo: caixa, matriz: M(0, 2.2, 1.1, 0, 0, 0, 2.46, 0.3, 6.2), cor: '#ffffff' },
      ];
      for (const [x, z] of [[-1.2, -3.4], [1.2, -3.4], [-1.2, 2.2], [1.2, 2.2], [-1.2, 3.6], [1.2, 3.6]]) pecas.push({ geo: cilindro, matriz: M(x, 0.55, z, 0, 0, Math.PI / 2, 0.55, 0.4, 0.55), cor: '#1d1f24' });
      const corpo = new THREE.Mesh(juntar(pecas), toon('#ffffff', { vertexColors: true }));
      c.add(corpo);
      const gf = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLuz(), color: '#ffa020', transparent: true, depthWrite: false, fog: false }));
      gf.position.set(0, 3.3, -3.4); gf.renderOrder = 6;
      c.add(gf);
      const h = mundo.altura(obstaculo.x, obstaculo.z);
      c.position.set(obstaculo.x, Math.max(h, mundo.ILHA_AZUL.elevacao) + 0.08, obstaculo.z);
      c.rotation.y = (-obstaculo.rumo * Math.PI) / 180;
      c.scale.setScalar(obstaculo.escala ?? 1); // um caminhão-tanque grande, para ver de longe
      licao.grupo.add(c);
      licao.caminhao = c; licao.giroflex = gf;
    }
  }
  // o próximo aro brilha amarelo; os seguintes ficam claros e fracos; os já passados somem
  function aroAtual(k) {
    licao.atual = k;
    licao.aros.forEach((m, j) => {
      m.visible = j >= k;
      m.material.color.set(j === k ? '#ffd84a' : '#ffffff');
      m.material.opacity = j === k ? 0.95 : 0.6;
    });
  }

  let hora = HORAS.manha; let clima = CLIMA.sol; let tempoId = 'sol'; let semente = 1;
  const corNevoa = new THREE.Color(); const corLimpa = new THREE.Color(); let rapidez = 0; const branco = new THREE.Color('#eef2f6');
  let largura = 1; let altura = 1; let razaoPixel = 1;
  let tempo = 0; let qualidade = 1;
  // cada degrau tira o que mais pesa: detalhe fino da pedra e montanhas refletidas na água, depois árvores e nuvens
  function mudarQualidade(q) {
    qualidade = q; terreno.detalhe(q); arvores.alcance(2400 * q); nuvens.alcance(q); marNuvens.fino(q > 0.7); aliviar(matMar, q < 0.9);
  }
  const fluidez = criarFluidez('voo', (p, q) => { if (p !== razaoPixel || renderer.getPixelRatio() !== p) { razaoPixel = p; renderer.setPixelRatio(p); aplicarPixel(); } if (q !== qualidade) mudarQualidade(q); });
  let dentroNuvem = 0;
  let ehNoite = false; let escuro = false; let impulso = 0; let velAntes = null;

  function montar({ hora: h = 'manha', tempo: tp = 'sol', semente: s = 1 } = {}) {
    hora = HORAS[h] ?? HORAS.manha; tempoId = CLIMA[tp] ? tp : 'sol'; clima = CLIMA[tempoId]; semente = s;
    const dirSol = new THREE.Vector3(Math.sin(hora.sol.az * RAD) * Math.cos(hora.sol.el * RAD), Math.sin(hora.sol.el * RAD), -Math.cos(hora.sol.az * RAD) * Math.cos(hora.sol.el * RAD));
    const cinza = clima.cinza ? new THREE.Color(clima.cinza) : null;
    const mix = (c) => (cinza ? c.lerp(cinza, clima.mistura) : c);
    const topo = mix(new THREE.Color(hora.ceu[0])); const meio = mix(new THREE.Color(hora.ceu[1])); const hor = mix(new THREE.Color(hora.ceu[2]));
    const nev = mix(new THREE.Color(hora.nevoa)); const halo = new THREE.Color(hora.halo);
    corNevoa.copy(nev); corLimpa.copy(nev);
    if (!clima.sol) { hor.copy(nev); meio.lerp(nev, 0.7); topo.lerp(nev, 0.3); } // tempo fechado: o horizonte some na névoa
    u.uTopo.value.copy(topo); u.uMeio.value.copy(meio); u.uHor.value.copy(hor); u.uNevoa.value.copy(nev); u.uHalo.value.copy(halo);
    u.uSolDir.value.copy(dirSol); u.uSol.value = clima.sol ? (hora.noite ? 0.12 : 1) : 0; u.uVeu.value = hora.noite ? 0 : clima.sol ? 1 : 0;
    relevo.iluminar(dirSol, clima.sol ? (hora.sol.el < 10 ? 0.8 : 0.92) : 0);
    ambiente.atualizar(new THREE.Color(hora.noite ? '#05070a' : '#3c4a2c').multiplyScalar(0.8), hora.amb * (0.7 + 0.3 * clima.luz));
    sombraDoSol = clima.sol; sol.castShadow = sombraDoSol;
    cena.fog = new THREE.Fog(nev, clima.perto, clima.longe);
    renderer.setClearColor(nev);
    sol.color.set(hora.luz); sol.intensity = hora.luzI * clima.luz;
    hemi.color.set(hora.hemi[0]); hemi.groundColor.set(hora.hemi[1]); hemi.intensity = hora.hemi[2] * 0.25 * (0.75 + 0.25 * clima.luz); // o resto da luz de ambiente vem do céu
    dirAstro.copy(dirSol);
    astro.material.color.set(hora.halo);
    // à noite: lua no lugar do sol, estrelas, luzes da vila, da pista e do avião
    const noite = !!hora.noite;
    astro.visible = clima.sol && noite; // a lua; de dia o sol é desenhado pelo próprio céu
    estrelas.visible = noite && clima.sol;
    luzesVila.visible = noite; haloVila.visible = noite;
    escuro = noite || hora.sol.el < 20 || !clima.sol || !!clima.abaixo;
    for (const l of luzesAviao) { l.visible = escuro; l.children[0].material.opacity = noite ? 0.85 : 0.5; }
    for (const a of aeroportos) a.noite(noite, escuro);
    claraoSol.material.color.set(hora.halo); solVisto = 0;
    ehNoite = noite;
    matMar.color.set(hora.mar); matFundo.color.set(hora.fundo);
    if (cinza) { matMar.color.lerp(cinza, clima.mistura * 0.35); matFundo.color.lerp(cinza, clima.mistura * 0.3); }
    nuvens.montar(tempoId, semente, cinza, hora.noite);
    marNuvens.malha.visible = !!clima.abaixo; if (clima.abaixo) { const T = mundo.tempoDe(tempoId); marNuvens.montar({ base: T.base, topo: T.base + T.espessura * 0.82, semente, noite }); nuvens.pintar(marNuvens.clara, marNuvens.escura); }
    for (const r of rastros) { r.limpar(); r.cor.set(noite ? '#2a3044' : hora.halo).lerp(new THREE.Color(noite ? '#39415a' : '#ffffff'), 0.6); }
    chuva.linhas.visible = false;
    cam.iniciada = false;
  }

  // Monta o chão perto de um ponto antes do primeiro quadro (sem pressa, ainda na tela de espera).
  function preparar(x, y, z) {
    terreno.atualizar({ x, y, z }, 0, 4000);
    arvores.atualizar({ x, y, z }, true);
    nuvens.atualizar({ x, y, z }, true);
  }

  // ---------- Quadro ----------
  // estado: { av, camera, orbita, painel (fração da tela coberta embaixo), controles, vento }
  function quadro(dtReal, estado) {
    const dt = Math.min(0.1, dtReal);
    tempo += dt;
    const av = estado.av;
    aviao.position.set(av.p.x, av.p.y, av.p.z);
    aviao.quaternion.set(av.q.x, av.q.y, av.q.z, av.q.w);
    // na água, balança de leve com as ondas (só o desenho; a física já flutua)
    if (av.naAgua && !reduzirMovimento) {
      const lento = Math.max(0, 1 - Math.hypot(av.v.x, av.v.z) / 12);
      aviao.position.y += Math.sin(tempo * 1.7) * 0.06 * lento;
      tmpQ.setFromAxisAngle(tmpEixo.set(0, 0, 1), Math.sin(tempo * 1.3 + 0.7) * 0.018 * lento);
      aviao.quaternion.multiply(tmpQ);
    }
    animarAviao(aviao, { ...estado.controles, flaps: av.flapsGraus, rpms: av.rpms ?? [av.rpm], trem: av.trem ?? 1 }, dt);
    efeitos.atualizar(dt, aviao, av, { fumaca: !!estado.fumaca, agua: av.naAgua ? mundo.nivelAgua(av.p.x, av.p.z) : 0, reduzir: reduzirMovimento, camera: camera.position });
    const bicos = aviao.userData.rastros;
    if (bicos) {
      const q = aviao.userData.quente ?? 0; const corre = av.noChao ? 0 : Math.min(1, Math.max(0, (av.ias - 55) / 60));
      rastros.forEach((r, k) => r.atualizar(dt, tmpFr.set(...bicos[k]).applyQuaternion(aviao.quaternion).add(aviao.position), corre * (k === 2 ? 0.25 + 0.75 * q : 1), camera.position));
    }
    const modo = estado.camera;
    aviao.visible = modo !== 'cabine' || trans.t < 0.5;

    // sombra no chão (ou na água), mais fraca quanto mais alto
    const hc = mundo.alturaDoChao(av.p.x, av.p.z);
    const alto = av.p.y - hc;
    // (com sol, a sombra é a de verdade; na cabine o avião não aparece, então fica a mancha simples)
    const sob = clima.abaixo ? 1 - Math.min(1, Math.max(0, (camera.position.y - mundo.tempoDe(tempoId).base) / 90)) : 0; // 1 = embaixo do mar de nuvens
    const real = sombraDoSol && aviao.visible && alto < 500 && sob < 0.5;
    sol.castShadow = real;
    sol.target.position.copy(aviao.position); sol.position.copy(dirAstro).multiplyScalar(60).add(aviao.position);
    if (real) { sol.shadow.camera.far = 70 + Math.min(2500, (alto + 25) / Math.max(0.05, dirAstro.y)); sol.shadow.camera.updateProjectionMatrix(); }
    sombra.visible = alto < 120 && !real;
    if (sombra.visible) {
      sombra.position.set(av.p.x, hc + 0.15, av.p.z);
      const fr = tmpFr.set(0, 0, -1).applyQuaternion(aviao.quaternion);
      sombra.rotation.z = -Math.atan2(fr.x, -fr.z);
      sombra.material.opacity = Math.max(0, 1 - alto / 120) * 0.9;
      const s = (1 + alto / 200) * (aviao.userData.sombra ?? 1);
      sombra.scale.set(s, s, 1);
    }

    for (const a of aeroportos) a.biruta(estado.vento, tempo);
    if (!reduzirMovimento) enfeites.animar(tempo);

    posicionarCamera(av, modo, estado, dt);
    const cp = camera.position;
    const pixel = (2 * Math.tan((camera.fov * RAD) / 2)) / altura;
    for (const a of aeroportos) a.papi(cp, pixel, cena.fog.far);
    ceu.position.copy(cp); if (!reduzirMovimento) u.uTempo.value = tempo;
    astro.position.copy(dirAstro).multiplyScalar(9000).add(cp);
    if (estrelas.visible) estrelas.position.copy(cp);
    if (escuro) luzesAviao[2].visible = (tempo % 1.2) < 0.12; // o pisca da cauda
    if (licao.giroflex) {
      // o giroflex do caminhão pisca e, de longe, fica com uns pixels de tamanho
      const d = licao.caminhao.position.distanceTo(cp);
      licao.giroflex.scale.setScalar((Math.max(3, d * pixel * 16) / licao.caminhao.scale.x) * (0.55 + 0.45 * Math.abs(Math.sin(tempo * 5))));
    }
    mar.position.set(Math.round(cp.x / 2000) * 2000, 0, Math.round(cp.z / 2000) * 2000);
    fundoMar.position.set(mar.position.x, -60, mar.position.z);

    // chão, árvores e nuvens perto da câmera
    terreno.atualizar(cp, dt, 5, cena.fog.far);
    arvores.atualizar(cp);
    nuvens.atualizar(cp);
    nuvens.nevoa(cena.fog);
    if (clima.abaixo) {
      marNuvens.atualizar(cp, sob > 0.5 ? 1 : 0); nuvens.grupo.visible = sob < 0.5;
      sol.intensity = hora.luzI * (1 + (clima.abaixo.luz - 1) * sob); hemi.intensity = hora.hemi[2] * 0.25 * (1 + 1.2 * sob);
      u.uSombra.value = clima.sol ? 0.9 * (1 - sob) : 0; u.uSol.value = (hora.noite ? 0.12 : 1) * (1 - sob);
      u.uNevoa.value.copy(corLimpa).lerp(marNuvens.teto, sob); corNevoa.copy(u.uNevoa.value);
    }
    // o sol aparece? anda na direção dele e vê se tem montanha (ou nuvem) no caminho
    if (dirAstro.y > 0 && clima.sol && sob < 0.5) {
      let livre = 1; for (let d = 120; d < 9000 && livre; d *= 1.45) if (cp.y + dirAstro.y * d < mundo.altura(cp.x + dirAstro.x * d, cp.z + dirAstro.z * d)) livre = 0;
      camera.getWorldDirection(tmpFr); const f = Math.max(0, tmpFr.dot(dirAstro));
      solVisto += (livre * (1 - dentroNuvem) - solVisto) * Math.min(1, dt * 6);
      claraoSol.visible = solVisto > 0.02 && f > 0.2; claraoSol.position.copy(dirAstro).multiplyScalar(900).add(cp);
      claraoSol.scale.setScalar(ehNoite ? 420 : 850 + 450 * f); claraoSol.material.opacity = solVisto * (ehNoite ? 0.35 : 0.3 + 0.4 * f * f);
    } else claraoSol.visible = false;

    // dentro da nuvem tudo fica branco; na chuva, as gotas passam pela câmera
    const dn = mundo.nuvemEm(tempoId, cp.x, cp.y, cp.z, semente);
    dentroNuvem += (dn - dentroNuvem) * Math.min(1, dt * 4);
    const f = cena.fog;
    f.color.copy(corNevoa).lerp(branco, dentroNuvem);
    const perto = clima.abaixo ? clima.perto + (clima.abaixo.perto - clima.perto) * sob : clima.perto; const longe = clima.abaixo ? clima.longe + (clima.abaixo.longe - clima.longe) * sob : clima.longe;
    f.near = perto * (1 - dentroNuvem) + 2 * dentroNuvem;
    f.far = longe * (1 - dentroNuvem) + 90 * dentroNuvem;
    renderer.setClearColor(f.color);
    const chovendo = tempoId === 'chuva' && cp.y < mundo.TEMPOS.chuva.base + 200;
    chuva.linhas.visible = chovendo && modo !== 'cabine';
    if (chuva.linhas.visible) chuva.animar(cp, av.v, dt, reduzirMovimento);

    // riscos de vento: saem do ponto para onde o avião está indo (só nas câmeras que olham para a frente)
    const frente = ['cabine', 'fora', 'longe', 'cauda'].includes(modo) && !reduzirMovimento && trans.t >= 1;
    tmpFr.set(av.v.x, av.v.y, av.v.z); const vai = frente && tmpFr.lengthSq() > 100 && camera.getWorldDirection(tmpOl).dot(tmpAl.copy(tmpFr).normalize()) > 0.6;
    if (vai) tmpFr.normalize().multiplyScalar(2000).add(cp).project(camera);
    riscos.atualizar(dt, vai ? Math.min(1, rapidez * 0.85 + impulso * 0.35) : 0, vai ? tmpFr.x : 0, vai ? tmpFr.y : 0, largura / altura);

    renderer.render(cena, camera);

    // aparelho sofrendo: baixa a resolução e o detalhe aos poucos
    fluidez.medir(dtReal);
    return { nuvem: dentroNuvem, chovendo: tempoId === 'chuva' && cp.y < mundo.TEMPOS.chuva.base + 200, proaCamera: proaDaCamera() };
  }
  function aplicarPixel() { for (const a of aeroportos) a.tamanhoLuzes(5.5 * renderer.getPixelRatio()); }

  // ---------- Câmeras ----------
  const tmpFr = new THREE.Vector3(); const tmpOl = new THREE.Vector3(); const tmpAl = new THREE.Vector3(); const tmpUp = new THREE.Vector3();
  const inclinaOlhar = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -4 * RAD);
  const inclinaCauda = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -6 * RAD);
  const cam = { pos: new THREE.Vector3(), olhar: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), proa: 0, iniciada: false, modo: null };
  // transição suave entre câmeras: parte da pose antiga e chega à nova
  const trans = { t: 1, pos: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 55 };
  const tmpE = new THREE.Euler(); const alvoQ = new THREE.Quaternion(); const m4 = new THREE.Matrix4();

  function aeroportoDaTorre(p) {
    let melhor = aeroportos[0]; let dmin = Infinity;
    for (const a of aeroportos) { const d = a.cameraTorre.distanceTo(p); if (d < dmin) { dmin = d; melhor = a; } }
    return melhor;
  }

  function posicionarCamera(av, modo, estado, dt) {
    if (modo !== cam.modo) {
      if (cam.modo && !reduzirMovimento) { trans.t = 0; trans.pos.copy(camera.position); trans.q.copy(camera.quaternion); trans.fov = camera.fov; }
      cam.modo = modo; cam.iniciada = false;
    }
    const deitado = largura / altura >= 1;
    tmpFr.set(0, 0, -1).applyQuaternion(aviao.quaternion);
    const h = Math.hypot(tmpFr.x, tmpFr.z) || 1;
    const fx = tmpFr.x / h; const fz = tmpFr.z / h;
    if (!cam.iniciada) cam.proa = Math.atan2(fx, -fz);
    // proa suavizada (as câmeras de fora não giram com cada tremidinha)
    const proaAv = Math.atan2(fx, -fz);
    let dp = proaAv - cam.proa; dp = Math.atan2(Math.sin(dp), Math.cos(dp));
    cam.proa += dp * (1 - Math.exp(-dt * 3));
    const sx = Math.sin(cam.proa); const sz = -Math.cos(cam.proa);
    let fov = deitado ? 55 : 66; let near = 1.2;
    let fixa = false; // câmera presa ao avião (sem atraso)
    const P = aviao.position;
    let alvo = tmpAl; let olhar = tmpOl; tmpUp.copy(UP);
    switch (modo) {
      case 'cabine':
        camera.position.copy(olhoCabine).applyQuaternion(aviao.quaternion).add(P);
        alvoQ.copy(aviao.quaternion).multiply(inclinaOlhar);
        fov = deitado ? 58 : 70; near = 0.3; fixa = true;
        break;
      case 'cauda':
        camera.position.copy(olhoCauda).applyQuaternion(aviao.quaternion).add(P);
        alvoQ.copy(aviao.quaternion).multiply(inclinaCauda);
        fov = deitado ? 62 : 74; near = 0.3; fixa = true;
        break;
      case 'longe': {
        const subida = Math.max(-0.5, Math.min(0.5, tmpFr.y));
        alvo.set(P.x - fx * 48, P.y + 13 - subida * 30, P.z - fz * 48);
        olhar.set(P.x + fx * 30, P.y + tmpFr.y * 30, P.z + fz * 30);
        break;
      }
      case 'lateral':
        // ao lado da asa direita, um pouco acima
        alvo.set(P.x - sz * 22 + sx * 2, P.y + 3, P.z + sx * 22 + sz * 2);
        olhar.copy(P);
        fov = deitado ? 50 : 62;
        break;
      case 'frente':
        // à frente e acima do nariz, olhando o avião de frente
        alvo.set(P.x + sx * 17, P.y + 4.5, P.z + sz * 17);
        olhar.set(P.x, P.y + 0.6, P.z);
        break;
      case 'torre': {
        const a = aeroportoDaTorre(P);
        alvo.copy(a.cameraTorre);
        olhar.copy(P);
        const d = Math.max(5, alvo.distanceTo(P));
        // zoom: o avião fica mais ou menos do mesmo tamanho, até um limite
        fov = Math.max(1.5, Math.min(deitado ? 60 : 70, (2 * Math.atan(18 / d)) / RAD * 1.4));
        fixa = true;
        camera.position.copy(alvo);
        camera.up.copy(UP);
        camera.lookAt(olhar);
        alvoQ.copy(camera.quaternion);
        break;
      }
      case 'cima': {
        const hc = 95 + Math.min(120, av.ias * 0.8);
        alvo.set(P.x - sx * 6, P.y + hc, P.z - sz * 6);
        olhar.copy(P);
        tmpUp.set(sx, 0, sz); // a proa fica para cima na tela
        fov = deitado ? 50 : 60;
        break;
      }
      case 'livre': {
        const o = estado.orbita ?? { az: 0, el: 0.25, dist: 18 };
        const az = cam.proa + Math.PI + o.az;
        const r = o.dist * Math.cos(o.el);
        alvo.set(P.x + Math.sin(az) * r, P.y + 1 + o.dist * Math.sin(o.el), P.z - Math.cos(az) * r);
        olhar.set(P.x, P.y + 0.8, P.z);
        break;
      }
      default: { // 'fora': atrás e um pouco acima, só girando com a proa, com atraso suave
        const subida = Math.max(-0.5, Math.min(0.5, tmpFr.y));
        alvo.set(P.x - fx * 14, P.y + 3.4 - subida * 14 * 0.7, P.z - fz * 14);
        olhar.set(P.x + fx * 6, P.y + 1.2 + tmpFr.y * 6, P.z + fz * 6);
      }
    }
    if (!fixa) {
      const chao = mundo.alturaDoChao(alvo.x, alvo.z) + 1.5;
      if (alvo.y < chao) alvo.y = chao;
      if (!cam.iniciada) { cam.pos.copy(alvo); cam.olhar.copy(olhar); cam.up.copy(tmpUp); cam.iniciada = true; }
      const segue = modo === 'cima' || modo === 'livre' ? 6 : 3.2;
      cam.pos.lerp(alvo, 1 - Math.exp(-dt * segue));
      // não deixa a câmera ficar longe demais quando o avião corre
      const dAlvo = cam.pos.distanceTo(alvo);
      if (dAlvo > 8) cam.pos.lerp(alvo, 1 - 8 / dAlvo);
      cam.olhar.lerp(olhar, 1 - Math.exp(-dt * 8));
      cam.up.lerp(tmpUp, 1 - Math.exp(-dt * 6)).normalize();
      camera.position.copy(cam.pos);
      camera.up.copy(cam.up);
      camera.lookAt(cam.olhar);
      alvoQ.copy(camera.quaternion);
    }
    // velocidade: a câmera abre um pouco e treme de leve quando o avião corre ou acelera forte
    // (absoluta, em nós: o Sabiá sente pouco, o jato bastante; no chão conta o empurrão da decolagem)
    const vel = Math.hypot(av.v.x, av.v.y, av.v.z);
    if (dt > 0) { const a = velAntes === null ? 0 : (vel - velAntes) / dt; velAntes = vel; if (Math.abs(a) < 40) impulso += (Math.min(1, Math.max(0, (a - 0.8) / 5)) - impulso) * Math.min(1, dt * 2.5); }
    rapidez += (Math.min(1, Math.max(0, (av.ias - 38) / 130)) - rapidez) * Math.min(1, dt * 2);
    if (modo !== 'torre' && modo !== 'cima' && !reduzirMovimento) {
      fov += (deitado ? 13 : 9) * rapidez + 5 * impulso;
      const tr = (rapidez * rapidez * 0.0016 + impulso * 0.0022 + (aviao.userData.quente ?? 0) * 0.0008) * (modo === 'cabine' ? 0.7 : 1);
      if (tr > 1e-4 && dt > 0) { tmpQ.setFromEuler(tmpE.set(tr * (Math.sin(tempo * 47) + Math.sin(tempo * 71 + 2)), tr * (Math.sin(tempo * 53 + 1) + Math.sin(tempo * 83)), tr * 0.8 * Math.sin(tempo * 39))); alvoQ.multiply(tmpQ); }
    }
    camera.near = near;
    // transição: mistura a pose antiga com a nova
    if (trans.t < 1) {
      trans.t = Math.min(1, trans.t + dt / 0.6); trans.pos.x += av.v.x * dt; trans.pos.y += av.v.y * dt; trans.pos.z += av.v.z * dt; // a pose antiga vai junto com o avião
      const e = trans.t * trans.t * (3 - 2 * trans.t);
      camera.position.lerpVectors(trans.pos, camera.position, e);
      camera.quaternion.slerpQuaternions(trans.q, alvoQ, e);
      camera.fov = trans.fov + (fov - trans.fov) * e;
    } else {
      camera.quaternion.copy(alvoQ);
      camera.fov = fov;
    }
    camera.updateProjectionMatrix();
    if (modo === 'cabine') {
      // o painel cobre a parte de baixo: sobe o centro da imagem para o meio da janela
      camera.projectionMatrix.elements[9] = -(estado.painel ?? 0) * 0.9 * (trans.t < 1 ? trans.t : 1);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    void m4;
  }
  // Para onde a câmera olha (0 = norte, graus): gira a rosa dos ventos.
  function proaDaCamera() {
    camera.getWorldDirection(tmpFr);
    if (Math.hypot(tmpFr.x, tmpFr.z) < 0.05) tmpFr.copy(cam.up); // olhando para baixo: vale o "para cima" da tela
    return ((Math.atan2(tmpFr.x, -tmpFr.z) / RAD) + 360) % 360;
  }

  function redimensionar(w, h, dpr) {
    largura = Math.max(1, w); altura = Math.max(1, h);
    renderer.setSize(largura, altura, false); fluidez.tamanho(largura, altura, dpr);
    camera.aspect = largura / altura;
    camera.updateProjectionMatrix();
    aplicarPixel();
  }

  function destruir() {
    terreno.destruir(); ambiente.destruir(); relevo.destruir();
    descartar(cena);
    for (const x of descartaveis) x.dispose?.();
    renderer.dispose();
    renderer.forceContextLoss?.();
  }

  return {
    montar,
    preparar,
    licao: montarLicao,
    aroAtual,
    trocarAviao,
    efeitos: () => efeitos.info(),
    quadro,
    redimensionar,
    destruir,
    mudarQualidade,
    info: () => ({ pixel: renderer.getPixelRatio(), desenhos: renderer.info.render.calls, triangulos: renderer.info.render.triangles, qualidade, arvores: arvores.quantas(), aros: licao.aros.filter((m) => m.visible).length, caminhao: !!licao.caminhao, ...terreno.info() }),
    naTela(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * largura, y: (1 - v.y) / 2 * altura, frente: v.z < 1 }; },
  };
}

// ---------- Nuvens ----------
// Montadas a partir da cobertura do tempo (a mesma função que diz se o avião está dentro da nuvem).
// Só as que estão a uns 14 km da câmera entram no desenho.
// As nuvens do mundo, com os tufos de natureza.js nos lugares que a física conhece.
function criarNuvens(guardar, u) {
  const grupo = new THREE.Group();
  const MAX = 3000; const RAIO = 14000;
  const { geo, mat, malha, lugar, jeito, cores } = criarTufos(u, MAX); guardar(geo); guardar(mat);
  grupo.add(malha);
  let todas = new Float32Array(0); let n = 0; let ultimo = null;
  function montar(tempoId, s, cinza, noite = false) {
    const T = mundo.tempoDe(tempoId); const rnd = mundo.semente(21 + s); const lista = []; const passo = T.fechado ? 1000 : 900;
    if (T.fechado) {
      // mar de nuvens: calombos fofos que saem da camada, para ela ter volume de verdade
      for (let x = mundo.MAPA.x0 - 9000; x < mundo.MAPA.x1 + 9000; x += passo) for (let z = mundo.MAPA.z0 - 9000; z < mundo.MAPA.z1 + 9000; z += passo) {
        if (rnd() < 0.45) continue;
        const cx = x + (rnd() - 0.5) * passo; const cz = z + (rnd() - 0.5) * passo; const grande = 0.6 + rnd() * 0.9; const m = 2 + Math.floor(rnd() * 3);
        for (let p = 0; p < m; p++) { const px = cx + (rnd() - 0.5) * 520 * grande; const pz = cz + (rnd() - 0.5) * 520 * grande; const r = (120 + rnd() * 130) * grande; if (mundo.altura(px, pz) > T.base + 60) continue; lista.push(px, T.base + T.espessura * 0.72 - r * 0.12 + rnd() * 18, pz, r, rnd(), rnd()); }
      }
    } else
    for (let x = mundo.MAPA.x0 - 6000; x < mundo.MAPA.x1 + 6000; x += passo) {
      for (let z = mundo.MAPA.z0 - 6000; z < mundo.MAPA.z1 + 6000; z += passo) {
        const cx = x + (rnd() - 0.5) * passo * 0.6; const cz = z + (rnd() - 0.5) * passo * 0.6;
        const c = mundo.coberturaEm(tempoId, cx, cz, s);
        if (c < 0.15) continue;
        // a base é reta e os tufos do meio sobem mais, como num cúmulo
        const tufos = 5 + Math.round(c * 5); const tam = Math.min(300, T.espessura * 0.75) * (0.5 + 0.5 * c); const giro = rnd() * 6; const alongada = 1 + rnd() * 0.8;
        for (let p = 0; p < tufos; p++) {
          const a = rnd() * 6.283; const d = Math.sqrt(rnd()) * passo * 0.42; const lx = Math.cos(a) * d * alongada; const lz = Math.sin(a) * d;
          const alto = 1 - d / (passo * 0.42); const r = tam * (0.6 + 0.55 * alto + rnd() * 0.25);
          lista.push(cx + lx * Math.cos(giro) - lz * Math.sin(giro), T.base + T.espessura * 0.16 + r * 0.5 + alto * rnd() * T.espessura * 0.34, cz + lx * Math.sin(giro) + lz * Math.cos(giro), r, rnd(), rnd());
        }
      }
    }
    todas = new Float32Array(lista); n = lista.length / 6; ultimo = null;
    const lz = u.uHalo.value;
    cores.uClara.value.set('#ffffff').lerp(lz, 0.3).multiplyScalar(1.25); cores.uEscura.value.copy(u.uMeio.value).lerp(new THREE.Color('#77808e'), 0.55).multiplyScalar(0.75);
    if (cinza) { cores.uClara.value.lerp(cinza, 0.5); cores.uEscura.value.lerp(cinza, 0.4).multiplyScalar(0.85); }
    if (noite) { cores.uClara.value.multiplyScalar(0.07); cores.uEscura.value.multiplyScalar(0.35); }
  }
  const ordem = []; let fracao = 1;
  function atualizar(cam, forcar = false) {
    // de trás para a frente; refaz quando a câmera anda um pouco
    const chave = `${Math.round(cam.x / 200)},${Math.round(cam.y / 200)},${Math.round(cam.z / 200)}`;
    if (!forcar && chave === ultimo) return;
    ultimo = chave; ordem.length = 0;
    for (let i = 0; i < n; i++) { const o = i * 6; const dx = todas[o] - cam.x; const dz = todas[o + 2] - cam.z; if (Math.abs(dx) > RAIO * fracao || Math.abs(dz) > RAIO * fracao) continue; const dy = todas[o + 1] - cam.y; ordem.push([dx * dx + dy * dy + dz * dz, o]); }
    ordem.sort((a, b) => a[0] - b[0]); const k = Math.min(MAX, ordem.length);
    for (let i = 0; i < k; i++) { const o = ordem[k - 1 - i][1]; lugar.setXYZW(i, todas[o], todas[o + 1], todas[o + 2], todas[o + 3]); jeito.setXY(i, todas[o + 4], todas[o + 5]); }
    geo.instanceCount = k; lugar.needsUpdate = true; jeito.needsUpdate = true;
  }
  return { grupo, montar, atualizar, pintar(a, b) { cores.uClara.value.copy(a); cores.uEscura.value.copy(b); }, alcance(q) { fracao = q; ultimo = null; }, nevoa(f) { cores.uPerto.value = f.near; cores.uLonge.value = f.far; cores.uFogo.value.copy(f.color); } };
}

// ---------- Chuva ----------
// Riscos que caem em volta da câmera; voando, eles vêm na direção do vidro.
function criarChuva(guardar) {
  const N = 1400; const L = 60;
  const base = new Float32Array(N * 3);
  const rnd = mundo.semente(5);
  for (let k = 0; k < N; k++) { base[k * 3] = (rnd() - 0.5) * 2 * L; base[k * 3 + 1] = (rnd() - 0.5) * 2 * L; base[k * 3 + 2] = (rnd() - 0.5) * 2 * L; }
  const g = guardar(new THREE.BufferGeometry());
  const pos = new Float32Array(N * 6);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const linhas = new THREE.LineSegments(g, guardar(new THREE.LineBasicMaterial({ color: 0xd6dde8, transparent: true, opacity: 0.55, depthWrite: false })));
  linhas.frustumCulled = false;
  linhas.visible = false;
  let queda = 0;
  return {
    linhas,
    animar(cp, v, dt, reduzir) {
      // as gotas ficam paradas no mundo (só caem); a caixa em volta da câmera dá a volta
      queda += dt * (reduzir ? 4 : 9);
      const rx = -v.x; const ry = -9 - v.y; const rz = -v.z; // velocidade da gota vista do avião
      const k = 0.035;
      const wrap = (a) => ((((a + L) % (2 * L)) + 2 * L) % (2 * L)) - L;
      for (let i = 0; i < N; i++) {
        const x = cp.x + wrap(base[i * 3] - cp.x); const y = cp.y + wrap(base[i * 3 + 1] - queda - cp.y); const z = cp.z + wrap(base[i * 3 + 2] - cp.z);
        pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z;
        pos[i * 6 + 3] = x + rx * k; pos[i * 6 + 4] = y + ry * k; pos[i * 6 + 5] = z + rz * k;
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}

// Um plano de 120 km para o mar, com quadrados de 250 m perto do meio e cada vez maiores para fora.
function gradeDoMar() {
  const m = [250, 500, 750, 1000, 1250, 1500, 2000, 3000, 5000, 8000, 15000, 30000, 60000];
  const c = [...m.map((v) => -v).reverse(), 0, ...m];
  const n = c.length;
  const pos = []; const nor = []; const idx = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { pos.push(c[i], -c[j], 0); nor.push(0, 0, 1); }
  for (let j = 0; j < n - 1; j++) {
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i; const b = a + 1; const d = a + n; const e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
