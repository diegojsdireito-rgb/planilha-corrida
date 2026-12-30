// Corrida dos Cachinhos em 3D: liga a menina, o cenário escolhido e os objetos da pista.
// Usa as mesmas coordenadas da lógica (corrida.js): faixa 0..2, z = distância à frente dela, y = altura.
import { THREE, xDe, COMP_CENA, INICIO, textura, descartar } from './3d/base.js';
import { criarMenina, criarMochilaJato, criarNave } from './3d/menina.js';
import { texBrilho } from './3d/base.js';
import { U, criarCupula } from './3d/capricho.js';
import { recursosDosCenarios } from './3d/cenarios.js';
import { montarCenario, criarObstaculo } from './3d/cenarios.js';
import { criarPerseguidor, quemPersegue } from './3d/perseguidores.js';
import { LONGE, tunelPerto, dentroDoTunel, natalAtivo } from './corrida.js';
import { criarItem, temItem3D, recursosDosItens } from './3d/itens.js';
import { criarMovel, recursosDosMoveis } from './3d/moveis.js';
import { criarVagao3D, recursosDosVagoes } from './3d/vagoes.js';
import { criarTunel, ALTURA_TUNEL } from './3d/tuneis.js';
import { tamanhoDe } from './personagens.js';
import { recursosDoNatal } from './3d/natal.js';

// Natal: de 1º de dezembro a 6 de janeiro (?natal=1 ou ?natal=0 no endereço força, para testar)
function natalAgora() {
  const forca = new URLSearchParams(globalThis.location?.search ?? '').get('natal');
  return forca === '1' ? true : forca === '0' ? false : natalAtivo(new Date());
}

let GEO_MOEDA; let MAT_MOEDA;

function prepararComuns() {
  if (GEO_MOEDA) return;
  const texMoeda = textura(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(44, 40, 6, 64, 64, 64); g.addColorStop(0, '#fff6b8'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#e09a00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(64, 64, 64, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c98500'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(64, 64, 46, 0, 7); ctx.stroke();
    ctx.fillStyle = '#e8a400'; ctx.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5; const r = k % 2 ? 15 : 34; ctx.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
    ctx.fill();
  });
  GEO_MOEDA = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 24);
  const ouro = { metalness: 0.25, roughness: 0.35, emissive: 0x6a4500, emissiveIntensity: 0.35 };
  MAT_MOEDA = [
    new THREE.MeshStandardMaterial({ color: 0xe0a000, ...ouro }),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: texMoeda, ...ouro }),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: texMoeda, ...ouro }),
  ];
}

const suave = (x) => x * x * (3 - 2 * x);
const COMUNS = () => new Set([GEO_MOEDA, ...MAT_MOEDA, ...recursosDosItens(), ...recursosDosMoveis(), ...recursosDosVagoes(), ...recursosDoNatal(), ...recursosDosCenarios(), texBrilho()]);

function criarObjeto(o, tema, natal) {
  if (o.tipo === 'vagao') return criarVagao3D(o, tema, natal);
  if (o.tipo === 'maleta') {
    // a mochila a jato aparece em 3D na pista, girando e brilhando
    const g = new THREE.Group();
    const { grupo, chamas } = criarMochilaJato();
    chamas.forEach((c) => { c.visible = false; });
    grupo.scale.setScalar(2.2);
    g.add(grupo);
    const brilho = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho(), color: 0x7fb2ff, transparent: true, depthWrite: false, opacity: 0.8 }));
    brilho.scale.set(0.9, 0.9, 1); g.add(brilho);
    g.userData.flutua = true;
    g.userData.gira = true;
    return g;
  }
  if (o.tipo === 'nave') {
    // um disco voador pequeno pairando na pista, com as luzes acesas
    const g = new THREE.Group();
    const { grupo, feixe } = criarNave();
    feixe.visible = false;
    grupo.scale.setScalar(0.45); grupo.rotation.x = 0.25;
    g.add(grupo);
    const brilho = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho(), color: 0x7dffb5, transparent: true, depthWrite: false, opacity: 0.8 }));
    brilho.scale.set(1.0, 1.0, 1); g.add(brilho);
    g.userData.flutua = true;
    g.userData.gira = true;
    return g;
  }
  if (o.movel) return criarMovel(o);
  if (temItem3D(o.tipo)) return criarItem(o.tipo);
  return criarObstaculo(o, tema);
}

export function criarMundo(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  prepararComuns();
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; // mantém as cores vivas
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const cena = new THREE.Scene();
  cena.fog = new THREE.Fog(0xcfe9ff, 38, LONGE + 18);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 220);
  let fovBase = 62;
  const hemi = new THREE.HemisphereLight(0xdff1ff, 0x7a8a6a, 1.2);
  cena.add(hemi);
  const sol = new THREE.DirectionalLight(0xfff8ec, 2.0);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 22, bottom: -6, near: 1, far: 40 });
  sol.shadow.bias = -0.0005;
  sol.shadow.normalBias = 0.02;
  cena.add(sol, sol.target);
  // luz de recorte vinda da frente: contorna a menina e dá volume
  const recorte = new THREE.DirectionalLight(0xfff0e0, 0.6);
  cena.add(recorte, recorte.target);
  // luz de preenchimento vinda da câmera: ilumina as costas da menina sem sombra dura
  const preenche = new THREE.DirectionalLight(0xffffff, 0.9);
  cena.add(preenche, preenche.target);

  const cupula = criarCupula(); cena.add(cupula);
  const corSol = new THREE.Color();

  const menina = criarMenina();
  cena.add(menina.raiz);
  const natal = natalAgora();
  // moedas: todas numa malha de instâncias (três chamadas de desenho para todas, em vez de três por moeda)
  const MAX_MOEDAS = 320;
  const moedas = new THREE.InstancedMesh(GEO_MOEDA, MAT_MOEDA, MAX_MOEDAS);
  moedas.castShadow = true; moedas.frustumCulled = false; moedas.count = 0;
  cena.add(moedas);
  const molde = new THREE.Object3D();
  const deitar = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
  const girar = new THREE.Quaternion(); const eixoY = new THREE.Vector3(0, 1, 0);
  const neblinaBase = new THREE.Color(); const neblinaTunel = new THREE.Color(0x1d2233);

  let cenario = null; let temaAtual = null;
  let perseguidor = null; let perseguidorId = null; let perX = 0;
  const objetos = new Map();
  // câmera da corrida: bem atrás e acima dela, mirando longe na pista. A menina fica pequena, embaixo
  // na tela, e os obstáculos (e o aviso deles) aparecem com bastante antecedência.
  // (um pouco mais baixa e mais perto que antes, para dar mais sensação de velocidade, mirando um
  // pouco mais longe para continuar vendo os obstáculos com antecedência)
  const CAM = { atras: 3.75, alto: 3.7, miraY: 0.6, miraZ: 7.2 };
  // Na pista, a menina tem tamanho de criança (cerca de 1,2 m) perto das faixas, cercas e prédios;
  // quem a persegue diminui na mesma proporção. No saguão e na tela de fim ela aparece inteira, no tamanho normal.
  const ESCALA_MENINA = 0.74;
  const ESCALA_PERSEGUIDOR = 0.8 * 0.82;
  let camX = 0; let camY = CAM.alto; let ultimoT = 0; let afastar = 0; let altoVoo = 0; let chaoCam = 0;

  function limparObjetos() {
    const manter = COMUNS();
    for (const m of objetos.values()) { cena.remove(m); descartar(m, manter); }
    objetos.clear();
  }

  // Cenários já montados ficam guardados: no Passeio, o próximo é montado antes da troca e as
  // peças vão para a placa de vídeo com antecedência, para a troca não travar a corrida.
  const montados = new Map();
  function montado(id) {
    let m = montados.get(id);
    if (!m) {
      const c = montarCenario(id, { natal });
      m = { cenario: c };
      montados.set(id, m);
    }
    return m;
  }
  // Desenha o cenário uma vez, no mesmo quadro e logo antes do desenho de verdade (que cobre
  // tudo), sem cortar o que está fora da câmera: assim as peças, as texturas e os sombreadores
  // já estão na placa de vídeo na hora da troca.
  let aquecerNoQuadro = null;
  function aquecer(m) {
    if (!m.aquecido) aquecerNoQuadro = m;
  }
  function aquecerAgora() {
    const m = aquecerNoQuadro; aquecerNoQuadro = null;
    if (!m || m.aquecido || m.cenario === cenario) return;
    m.aquecido = true;
    const g = m.cenario.grupo;
    const soltos = [];
    g.traverse((x) => { if (x.isMesh && x.frustumCulled) { x.frustumCulled = false; soltos.push(x); } });
    cena.add(g);
    try {
      renderer.render(cena, camera);
    } catch { /* sem pré-aquecimento: a troca só fica um pouco mais lenta */ } finally {
      cena.remove(g);
      for (const x of soltos) x.frustumCulled = true;
    }
  }
  // Monta e aquece um cenário que vai entrar logo (chamado fora do quadro, sem pressa).
  function preparar(id) {
    if (!id || id === temaAtual) return;
    aquecer(montado(id));
    // guarda só o atual e os que estão para chegar: os outros saem da memória
    if (montados.size > 3) {
      for (const [k, m] of montados) {
        if (montados.size <= 3) break;
        if (k !== temaAtual && k !== id) { descartar(m.cenario.grupo, COMUNS()); if (m.tunel) descartar(m.tunel.grupo, COMUNS()); montados.delete(k); }
      }
    }
  }

  function trocarCenario(id) {
    if (id === temaAtual) return;
    if (cenario) cena.remove(cenario.grupo);
    limparObjetos();
    temaAtual = id;
    const m = montado(id);
    cenario = m.cenario;
    cena.add(cenario.grupo);
    U.uTopo.value.set(cenario.ceu[0]); U.uMeio.value.set(cenario.ceu[1]); U.uHor.value.set(cenario.ceu[2]);
    U.uNuvens.value = id === 'lua' ? 0 : 1; U.uSolCeu.value = id === 'lua' ? 0 : 1;
    corSol.setHex(cenario.sol); sol.color.copy(corSol);
    cena.fog.color.setHex(cenario.neblina);
    neblinaBase.setHex(cenario.neblina);
    hemi.color.setHex(cenario.hemi[0]);
    hemi.groundColor.setHex(cenario.hemi[1]);
  }

  // Se o aparelho não está dando conta, a imagem perde um pouco de definição sozinha (em até 3 passos).
  const LIMITES = [2, 1.6, 1.3, 1]; let qualidade = 0; let tela = null; let antes = 0; let soma = 0; let conta = 0;
  function vigiarVelocidade() {
    const agora = performance.now(); const d = agora - antes; antes = agora;
    if (d > 180) { soma = 0; conta = 0; return; } // voltou de uma pausa ou de uma troca de cenário
    soma += d; conta++;
    if (conta < 90) return;
    const media = soma / conta; soma = 0; conta = 0;
    if (media > 23 && qualidade < LIMITES.length - 1 && tela) {
      qualidade++;
      redimensionar(...tela);
      if (qualidade === 2) { sol.shadow.mapSize.set(512, 512); sol.shadow.map?.dispose(); sol.shadow.map = null; }
    }
  }

  function redimensionar(w, h, dpr) {
    tela = [w, h, dpr];
    renderer.setPixelRatio(Math.min(LIMITES[qualidade], dpr));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    fovBase = w / h < 0.7 ? 66 : 58;
    camera.fov = fovBase;
    camera.updateProjectionMatrix();
  }

  function trocarPerseguidor(id) {
    if (id === perseguidorId) return;
    if (perseguidor) { cena.remove(perseguidor.raiz); descartar(perseguidor.raiz); }
    perseguidorId = id;
    perseguidor = criarPerseguidor(id);
    cena.add(perseguidor.raiz);
  }

  // vitrine: no saguão e na tela de fim ela fica de frente para a câmera, à esquerda da tela,
  // com a rua do cenário ao fundo ('vitrine', 'comemora' ou 'triste')
  // captura: segundos desde que quem persegue a alcançou; ela se vira para a tela, triste, e ele a segura
  function desenhar(s, t, visual, tema = 'cidade', escolhaFloresta = 'leao', vitrine = null, captura = null) {
    trocarCenario(tema);
    trocarPerseguidor(quemPersegue(tema, escolhaFloresta));
    const dt = Math.min(0.05, Math.max(0, t - ultimoT));
    ultimoT = t;
    const dist = s.dist;
    menina.vestir(visual.pele, visual.roupa, visual.estilo, visual.personagem);
    const kc = captura === null ? 0 : suave(Math.min(1, captura / 0.8)); // vira para a tela aos poucos
    // na Lua o pulo parece mais flutuante: só no desenho ela sobe um tiquinho mais e desce devagar
    // (a física e as batidas continuam as mesmas da corrida)
    // em cima de um veículo, a pose usa a altura acima do teto (correndo, pulando...) e o corpo sobe junto
    const ch = vitrine ? 0 : (s.chao ?? 0);
    const yRel = s.y - ch;
    const s0 = ch ? { ...s, y: yRel } : s;
    const sv = tema === 'lua' && yRel > 0.05 && s.voo <= 0 ? { ...s0, y: yRel * 1.12 + Math.sin(Math.min(1, yRel / 1.9) * Math.PI) * 0.06 } : s0;
    menina.raiz.scale.setScalar(vitrine ? 1 : ESCALA_MENINA);
    menina.posar(sv, t, vitrine ?? (captura !== null ? 'capturada' : null));
    menina.raiz.position.y += ch;
    if (vitrine) menina.raiz.rotation.set(0, Math.PI + (visual.palco === 'galeria' ? 0.12 + Math.sin(t * 0.7) * 0.3 : 0.28 + Math.sin(t * 0.4) * 0.05), 0);
    else if (captura !== null) menina.raiz.rotation.set(0, Math.PI * kc - 0.12 * kc, 0);

    // quem persegue: logo atrás dela, um pouco de lado para não tapar a menina
    const dp = s.perseguidor?.dist ?? 99;
    // mais longe que isso ele já estaria em cima da câmera: some de vista
    perseguidor.raiz.visible = (dp < CAM.atras - 1 || captura !== null) && !vitrine;
    if (captura !== null) {
      // ele dá a volta e fica ao lado dela, de frente para a tela, segurando-a
      const quadrupede = ['leao', 'panda', 'urso', 'raposa'].includes(perseguidorId);
      const alvoX = xDe(s.x) + (quadrupede ? 0.45 : 0.5); const alvoZ = quadrupede ? 0.5 : 0.18;
      const de = { x: perX + 0.18, z: -dp };
      perseguidor.raiz.position.set(de.x + (alvoX - de.x) * kc, ch * kc, de.z + (alvoZ - de.z) * kc);
      perseguidor.raiz.rotation.y = Math.PI * kc;
      perseguidor.raiz.scale.setScalar(ESCALA_PERSEGUIDOR);
      if (kc < 1) perseguidor.animar(t * 9); else perseguidor.segurar(t);
    } else if (perseguidor.raiz.visible) {
      perseguidor.raiz.rotation.y = 0;
      perX += (xDe(s.x) - perX) * 0.08;
      const lado = s.faixa === 0 ? -1 : 1; // fica do lado de dentro da pista
      perseguidor.raiz.position.set(perX + lado * (dp > 0.5 ? 0.32 : 0.18), 0, -dp);
      perseguidor.raiz.scale.setScalar(ESCALA_PERSEGUIDOR);
      perseguidor.animar(s.vivo ? s.dist * 1.4 : t * 9);
    }

    for (const { t: tex, escala } of cenario.rolar) tex.offset.y = 1 - ((dist / escala) % 1); // o desenho do chão vem na direção de quem corre
    U.uDist.value = dist % 1024; U.uTempo.value = t % 4096;
    for (const it of cenario.itens) it.mesh.position.z = ((it.z0 - INICIO - dist) % COMP_CENA + COMP_CENA) % COMP_CENA + INICIO;
    for (const { mesh, passo } of cenario.periodicos ?? []) mesh.position.z = -(((dist % passo) + passo) % passo);
    cenario.atualizar(t, dt, s.vel ?? 0);

    // túnel: aparece quando está perto, e lá dentro a luz do dia diminui um pouco (as luzinhas acendem)
    const tun = vitrine ? null : tunelPerto(dist);
    const mont = montados.get(temaAtual);
    if (tun && mont) {
      mont.tunel ??= criarTunel(temaAtual, tun.comp);
      if (!mont.tunel.grupo.parent) cena.add(mont.tunel.grupo);
      mont.tunel.grupo.position.z = tun.z;
    }
    for (const m of montados.values()) if (m.tunel?.grupo.parent && (!tun || m !== mont)) cena.remove(m.tunel.grupo);
    const escuro = vitrine ? 0 : dentroDoTunel(dist);
    hemi.intensity = 1.2 * (1 - 0.35 * escuro);
    sol.intensity = 2.0 * (1 - 0.55 * escuro);
    cena.fog.color.copy(neblinaBase).lerp(neblinaTunel, 0.4 * escuro);

    const vistos = new Set();
    let nm = 0;
    for (const o of s.objetos) {
      if (o.pego || o.quebrado || o.z > LONGE + 2) continue;
      if (captura !== null && kc > 0.5 && o.z < 4) continue; // na cena da captura, nada na frente deles
      if (o.tipo === 'moeda') {
        if (nm >= MAX_MOEDAS) continue;
        molde.position.set(xDe(o.faixa), o.h ?? 0, o.z);
        molde.quaternion.setFromAxisAngle(eixoY, t * 2 + o.z * 0.3).multiply(deitar);
        molde.updateMatrix();
        moedas.setMatrixAt(nm++, molde.matrix);
        continue;
      }
      let m = objetos.get(o);
      if (!m) { m = criarObjeto(o, tema, natal); objetos.set(o, m); cena.add(m); }
      vistos.add(o);
      m.position.set(xDe(o.faixa), o.movel ? 0 : o.h ?? 0, o.z);
      m.userData.animar?.(o, t);
      if (m.userData.gira) m.rotation.y = t * 2 + o.z * 0.3;
      if (m.userData.flutua) m.position.y = (o.h ?? 0.7) + Math.sin(t * 4 + o.z) * 0.08;
    }
    moedas.count = nm;
    moedas.instanceMatrix.needsUpdate = true;
    const manter = COMUNS();
    for (const [o, m] of objetos) {
      if (vistos.has(o)) continue;
      cena.remove(m);
      descartar(m, manter);
      objetos.delete(o);
    }

    const px = xDe(s.x);
    if (captura !== null && !vitrine) {
      // a câmera desce e chega perto, com os dois no meio da tela
      const cx = px + 0.22; const k2 = kc;
      camera.position.set(camX + (cx - camX) * k2, camY + (1.2 + ch - camY) * k2, -CAM.atras + (CAM.atras - 2.4) * k2);
      camera.lookAt((px * 0.85) + (cx - px * 0.85) * k2, (CAM.miraY + s.y * 0.6) + (0.82 + ch - CAM.miraY - s.y * 0.6) * k2, CAM.miraZ - CAM.miraZ * k2);
    } else if (vitrine) {
      // de frente para ela; olhando um pouco para a direita da tela (−x), ela fica à esquerda
      const tam = tamanhoDe(visual.personagem); // quem é mais alto que a turma é visto de mais longe
      camX = px - 0.62; camY = 2.35;
      if (camera.fov !== fovBase) { camera.fov = fovBase; camera.updateProjectionMatrix(); }
      if (visual.palco === 'galeria') {
        // galeria de personagens: de corpo inteiro, no meio, na metade de cima da tela
        camera.position.set(px, 1.1 * tam, -3.9 * tam);
        camera.lookAt(px, -0.02 * tam, 0);
      } else {
        camera.position.set(px - 0.5 * tam, 1.05 * tam, -2.75 * tam);
        camera.lookAt(px - 0.5 * tam, 0.84 * tam, 0);
      }
    } else {
      // na nave a câmera se afasta um pouco, para caber o disco voador inteiro
      afastar += ((s.voo > 0 && s.vooTipo === 'nave' ? 1 : 0) - afastar) * 0.06;
      camX += (px * 0.75 - camX) * 0.12;
      // voando de mochila ou de capa: a câmera sobe acima dela e se afasta, e mira longe na pista.
      // Assim a menina fica embaixo na tela, menor, e dá para ver as moedas que vêm pela frente.
      altoVoo += ((s.voo > 0 && s.vooTipo !== 'nave' ? 1 : 0) - altoVoo) * 0.06;
      // em cima dos veículos a câmera sobe junto, devagar (chaoCam segue o chão dela, suavizado)
      chaoCam += ((s.voo > 0 ? 0 : ch) - chaoCam) * 0.08;
      const yAcima = s.y - chaoCam;
      const alvoY = (CAM.alto + chaoCam * 0.85 + Math.max(0, yAcima - 0.4) * 0.8) * (1 - altoVoo) + (s.y + 2.7) * altoVoo;
      camY += (alvoY + afastar * 0.9 - camY) * 0.1;
      if (escuro > 0) camY = Math.min(camY, ALTURA_TUNEL - 1.1); // não atravessa o teto do túnel
      camera.position.set(camX, camY, -CAM.atras - afastar * 1.6 - altoVoo * 1.2);
      camera.lookAt(px * 0.85, (CAM.miraY + chaoCam * 0.9 + yAcima * 0.6) * (1 - altoVoo) + (s.y - 0.35) * altoVoo, CAM.miraZ + altoVoo * 8);
      // sensação de velocidade: o campo de visão abre um pouquinho quando ela está bem rápida
      const fov = fovBase + Math.min(5, Math.max(0, ((s.vel ?? 0) - 16) * 0.2));
      if (Math.abs(fov - camera.fov) > 0.05) { camera.fov += (fov - camera.fov) * 0.1; camera.updateProjectionMatrix(); }
    }
    sol.position.set(px - 4, 9, -2);
    sol.target.position.set(px, 0, 6);
    preenche.position.set(camX, camY + 1, -6);
    preenche.target.position.set(px, 0.8, 0);
    recorte.position.set(px + 2, 3, 8);
    recorte.target.position.set(px, 1, 0);
    cupula.position.copy(camera.position);
    aquecerAgora();
    vigiarVelocidade();
    renderer.render(cena, camera);
  }

  function destruir() {
    limparObjetos();
    for (const m of montados.values()) { descartar(m.cenario.grupo); if (m.tunel) descartar(m.tunel.grupo); }
    moedas.dispose();
    montados.clear();
    if (perseguidor) descartar(perseguidor.raiz);
    renderer.dispose();
    renderer.forceContextLoss?.();
  }

  // só para medir o desempenho (?demo): chamadas de desenho e triângulos do último quadro
  const info = () => ({ chamadas: renderer.info.render.calls, triangulos: renderer.info.render.triangles, geometrias: renderer.info.memory.geometries, texturas: renderer.info.memory.textures });
  return { redimensionar, desenhar, destruir, preparar, info };
}

export { LISTA as CENARIOS } from './3d/cenarios.js';
