// Os quatro aeroportos do Céu Aberto em 3D: pista (de asfalto com as marcas pintadas ou de terra),
// táxi e pátio, luzes de borda e de cabeceira, PAPI, biruta, torre ou casinha e a decoração de cada
// um (terminal e hangar na Ilha Azul, chalé na Serra, celeiro e silo na Fazenda, galpão, píer,
// rampa e boias na Base de Hidroavião). Tudo é montado no referencial da pista e girado no rumo dela.
import { haloDosPontos } from './voo3d-efeitos.js';
import { THREE, textura, texBrilho } from './3d/base.js';
import { naturalizar, pbr } from './3d/natureza.js';
import * as mundo from './voo-mundo.js';
import { juntar, M, FORMAS, texLuz } from './voo3d-pecas.js';

const tmpM = new THREE.Matrix4(); const tmpC = new THREE.Color(); const tmpV = new THREE.Vector3();

// ---------- Texturas da pista ----------
function texPista(ap) {
  const p = ap.pista;
  const [c1, c2] = mundo.cabeceiras(ap);
  const W = 256; const H = 4096;
  const pm = W / p.largura; const pl = H / p.comprimento; // pixels por metro (largura, comprimento)
  const larg = (m) => m * pm; const comp = (m) => m * pl;
  if (p.piso === 'terra') {
    // a terra em si (grãos, pedrinhas, sulcos) é feita no material; aqui vão as manchas grandes, as
    // trilhas de pneu, a cal das cabeceiras e a beirada roída pelo capim (transparente)
    return textura(W, H, (ctx) => {
      const rnd = mundo.semente(17);
      ctx.fillStyle = '#a88a66'; ctx.fillRect(0, 0, W, H);
      for (let k = 0; k < 260; k++) { // manchas de terra seca e de terra úmida
        const x = rnd() * W; const y = rnd() * H; const raio = 14 + rnd() * 44; const g = ctx.createRadialGradient(0, 0, 0, 0, 0, raio);
        const cor = k % 2 ? '214,176,126' : '92,58,34'; g.addColorStop(0, `rgba(${cor},${0.12 + rnd() * 0.16})`); g.addColorStop(1, `rgba(${cor},0)`);
        ctx.save(); ctx.translate(x, y); ctx.scale(1, 2.4); ctx.fillStyle = g; ctx.fillRect(-raio, -raio, raio * 2, raio * 2); ctx.restore();
      }
      // trilhas de pneu: vários rastros quase paralelos, cada um com a sua curva
      for (let k = 0; k < 26; k++) {
        const base = W / 2 + (k % 2 ? 1 : -1) * larg(1.3 + rnd() * 1.1) + (rnd() - 0.5) * larg(k < 14 ? 0.6 : 4); const f = rnd() * 6; const amp = larg(0.15 + rnd() * 0.45); const y0 = rnd() * H * 0.3; const y1 = H - rnd() * H * 0.3;
        ctx.strokeStyle = `rgba(70,43,24,${0.1 + rnd() * 0.14})`; ctx.lineWidth = larg(0.28 + rnd() * 0.3); ctx.beginPath();
        for (let y = y0; y < y1; y += 24) ctx.lineTo(base + Math.sin(y * 0.0016 + f) * amp, y); ctx.stroke();
      }
      // a grama que nasce no meio das trilhas e perto das beiras
      for (let k = 0; k < 2600; k++) { const beira = k % 5 !== 0; const x = beira ? (rnd() < 0.5 ? 1 : -1) * (W / 2 - larg(1 + rnd() * rnd() * 4)) + W / 2 : W / 2 + (rnd() - 0.5) * larg(1.4); ctx.fillStyle = `rgba(${70 + rnd() * 40},${96 + rnd() * 40},44,${0.25 + rnd() * 0.4})`; ctx.fillRect(x, rnd() * H, 1 + rnd() * 2, 2 + rnd() * 8); }
      // faixas de cal nas cabeceiras, gastas
      for (const y of [comp(4), H - comp(6)]) for (let k = 0; k < 5; k++) { ctx.fillStyle = 'rgba(244,240,228,.86)'; ctx.fillRect(larg(2.6) + k * larg((p.largura - 6) / 4.6), y, larg(1.6), comp(2)); for (let q = 0; q < 26; q++) { ctx.fillStyle = 'rgba(150,108,68,.5)'; ctx.fillRect(larg(2.6) + k * larg((p.largura - 6) / 4.6) + rnd() * larg(1.6), y + rnd() * comp(2), 2, 2); } }
      // a beirada irregular
      ctx.globalCompositeOperation = 'destination-out';
      for (const lado of [0, 1]) for (let k = 0; k < 1500; k++) { const y = rnd() * H; const onda = larg(0.7) * (1 + Math.sin(y * 0.021 + lado * 2) * 0.5 + Math.sin(y * 0.0063) * 0.5); const d = rnd() * onda; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(lado ? W - d : d, y, 2 + rnd() * 4, 3 + rnd() * 9, 0, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
      for (const y of [0, H]) for (let k = 0; k < 220; k++) { ctx.beginPath(); ctx.ellipse(rnd() * W, y + (y ? -1 : 1) * rnd() * comp(1.5), 5, 6, 0, 0, 7); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over';
    });
  }
  return textura(W, H, (ctx) => {
    ctx.fillStyle = '#45474c'; ctx.fillRect(0, 0, W, H);
    { const rnd = mundo.semente(29); // remendos e juntas do asfalto
      for (let k = 0; k < 34; k++) { ctx.fillStyle = k % 3 ? 'rgba(20,21,24,.2)' : 'rgba(150,150,150,.12)'; ctx.fillRect(rnd() * W * 0.8, rnd() * H, larg(2 + rnd() * 6), comp(3 + rnd() * 16)); }
      ctx.fillStyle = 'rgba(14,14,16,.4)'; for (let x = 1; x < 4; x++) ctx.fillRect((W * x) / 4, 0, 1, H); }
    for (let k = 0; k < 9000; k++) { ctx.fillStyle = k % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; ctx.fillRect(Math.random() * W, Math.random() * H, 2, 3); }
    ctx.fillStyle = 'rgba(20,20,24,.28)';
    for (const y0 of [H - comp(Math.min(360, p.comprimento * 0.4)), comp(140)]) for (let k = 0; k < 50; k++) ctx.fillRect(W / 2 - 18 + Math.random() * 36, y0 + Math.random() * comp(220), 3, 20 + Math.random() * 60);
    ctx.fillStyle = '#f4f4f0';
    // bordas largas e claras: de longe, a pista aparece bem
    ctx.fillRect(larg(0.4), 0, larg(1.3), H); ctx.fillRect(W - larg(1.7), 0, larg(1.3), H);
    const ponta = (deCima) => {
      const Y = (m, h) => (deCima ? comp(m) : H - comp(m) - comp(h));
      for (let k = 0; k < 8; k++) {
        const x = larg(2) + k * larg((p.largura - 5) / 8.6) + (k >= 4 ? larg(1.2) : 0);
        ctx.fillRect(x, Y(6, 30), larg(1.5), comp(30));
      }
      ctx.save();
      const yNum = deCima ? comp(48) : H - comp(48);
      ctx.translate(W / 2, yNum);
      if (deCima) ctx.rotate(Math.PI);
      ctx.scale(1, pl / pm);
      ctx.font = `900 ${Math.round(larg(Math.min(8.5, p.largura * 0.37)))}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(deCima ? c2.nome : c1.nome, 0, 0);
      ctx.restore();
      const zona = p.comprimento > 800 ? [[150, 3]] : [[110, 2]];
      for (const [m, n] of zona) for (let k = 0; k < n; k++) for (const s of [-1, 1]) ctx.fillRect(W / 2 + s * larg(3.5) - (s < 0 ? larg(1.2) + k * larg(1.8) : -k * larg(1.8)), Y(m, 22), larg(1.2), comp(22));
      const mira = mundo.distanciaPapi(ap);
      for (const s of [-1, 1]) ctx.fillRect(W / 2 + s * larg(3.2) - (s < 0 ? larg(3.4) : 0), Y(mira, 45), larg(3.4), comp(45));
    };
    ponta(false); ponta(true);
    for (let m = 80; m < p.comprimento - 100; m += 50) ctx.fillRect(W / 2 - larg(0.45), H - comp(m) - comp(30), larg(0.9), comp(30));
  });
}

function texBiruta() {
  return textura(64, 16, (ctx) => {
    for (let k = 0; k < 5; k++) { ctx.fillStyle = k % 2 ? '#ffffff' : '#ff7a1a'; ctx.fillRect(k * 12.8, 0, 12.8, 16); }
  });
}

// ---------- Prédios (cada tipo é uma lista de peças, no referencial do prédio) ----------
function predio(tipo, add) {
  const { caixa, cilindro, cone, telhado, esfera } = FORMAS;
  switch (tipo) {
    case 'torre':
      add(cilindro, M(0, 9.5, 0, 0, 0, 0, 2.6, 19, 2.6), '#efe9dc');
      add(cilindro, M(0, 18.6, 0, 0, 0, 0, 3.7, 1.2, 3.7), '#e8453c');
      add(FORMAS.cilindro6, M(0, 20.8, 0, 0, 0, 0, 4.2, 3.6, 4.2), '#5fb7e8');
      add(FORMAS.cilindro6, M(0, 23, 0, 0, 0, 0, 4.9, 0.8, 4.9), '#3d4552');
      add(cilindro, M(0, 25.4, 0, 0, 0, 0, 0.12, 4, 0.12), '#e8453c');
      break;
    case 'torre-pequena':
      add(caixa, M(0, 5.5, 0, 0, 0, 0, 4, 11, 4), '#f1ebdd');
      add(caixa, M(0, 11.8, 0, 0, 0, 0, 5.4, 2.6, 5.4), '#5fb7e8');
      add(caixa, M(0, 13.3, 0, 0, 0, 0, 6.2, 0.5, 6.2), '#3d4552');
      add(cilindro, M(0, 15, 0, 0, 0, 0, 0.1, 3, 0.1), '#e8453c');
      break;
    case 'terminal':
      add(caixa, M(0, 3.5, 0, 0, 0, 0, 46, 7, 16), '#f4efe4');
      add(caixa, M(0, 7.4, 0, 0, 0, 0, 48, 1, 18), '#4c86c9');
      add(caixa, M(0, 4, -8.1, 0, 0, 0, 40, 2.2, 0.3), '#3b6fa0');
      break;
    case 'terminal-serra': // chalé de madeira com telhado bem inclinado
      add(caixa, M(0, 2.5, 0, 0, 0, 0, 30, 5, 13), '#c8925a');
      add(caixa, M(0, 2.6, -6.6, 0, 0, 0, 24, 1.8, 0.3), '#3b6fa0');
      add(telhado, M(0, 5, 0, 0, 0, 0, 32, 5, 15), '#7a3b2e');
      add(caixa, M(10, 7, 3, 0, 0, 0, 1.2, 4, 1.2), '#8b8f96');
      break;
    case 'hangar':
      add(caixa, M(0, 3.5, 0, 0, 0, 0, 44, 7, 30), '#c9cfd8');
      add(cilindro, M(0, 7, 0, 0, 0, Math.PI / 2, 15, 44, 5), '#9aa5b4');
      add(caixa, M(0, 3.2, -15.1, 0, 0, 0, 30, 6.4, 0.4), '#5b6472');
      break;
    case 'hangar-pequeno':
      add(caixa, M(0, 3, 0, 0, 0, 0, 28, 6, 20), '#d5d9df');
      add(cilindro, M(0, 6, 0, 0, 0, Math.PI / 2, 10, 28, 3.2), '#8e99a8');
      add(caixa, M(0, 2.8, -10.1, 0, 0, 0, 20, 5.4, 0.3), '#5b6472');
      break;
    case 'chale':
      add(caixa, M(0, 2.2, 0, 0, 0, 0, 9, 4.4, 7), '#e9dcc2');
      add(telhado, M(0, 4.4, 0, 0, 0, 0, 10, 3.5, 8.5), '#3f6b4a');
      add(caixa, M(-2.5, 6, 1.5, 0, 0, 0, 0.9, 3, 0.9), '#8b8f96');
      break;
    case 'celeiro': // vermelho, com as quinas brancas e o "X" na porta
      add(caixa, M(0, 4, 0, 0, 0, 0, 28, 8, 20), '#c0392b');
      add(telhado, M(0, 8, 0, 0, 0, 0, 29, 5.5, 20.6), '#5a5f68');
      for (const s of [-1, 1]) for (const t of [-1, 1]) add(caixa, M(s * 14, 4, t * 10, 0, 0, 0, 0.5, 8, 0.5), '#ffffff');
      add(caixa, M(0, 3, -10.05, 0, 0, 0, 8, 6, 0.2), '#a93226');
      add(caixa, M(0, 3, -10.2, 0, 0, 0.64, 0.4, 10, 0.1), '#ffffff');
      add(caixa, M(0, 3, -10.2, 0, 0, -0.64, 0.4, 10, 0.1), '#ffffff');
      add(caixa, M(0, 3, -10.2, 0, 0, 0, 8.2, 0.4, 0.1), '#ffffff');
      break;
    case 'silo':
      add(cilindro, M(0, 7, 0, 0, 0, 0, 3.6, 14, 3.6), '#d7dde3');
      add(esfera, M(0, 14, 0, 0, 0, 0, 3.6, 2.6, 3.6), '#a9b2bc');
      for (let k = 1; k < 5; k++) add(cilindro, M(0, k * 2.8, 0, 0, 0, 0, 3.65, 0.2, 3.65), '#b9c1ca');
      break;
    case 'casa-fazenda':
      add(caixa, M(0, 2.4, 0, 0, 0, 0, 18, 4.8, 14), '#fff6e0');
      add(telhado, M(0, 4.8, 0, 0, 0, 0, 19.5, 3.4, 15.5), '#c4553b');
      add(caixa, M(0, 1.4, -7.6, 0, 0, 0, 12, 0.2, 2.2), '#8a6440');
      add(caixa, M(0, 2, -7.05, 0, 0, 0, 2, 3, 0.15), '#7a4a2c');
      break;
    case 'galpao-fazenda':
      add(caixa, M(0, 3, 0, 0, 0, 0, 24, 6, 16), '#d9c7a0');
      add(telhado, M(0, 6, 0, 0, 0, 0, 25, 2.2, 17), '#8f979e');
      add(caixa, M(-4, 2.4, -8.05, 0, 0, 0, 9, 4.8, 0.2), '#6b4a2e');
      break;
    case 'galpao-hidro':
      add(caixa, M(0, 4, 0, 0, 0, 0, 30, 8, 22), '#e6edf2');
      add(cilindro, M(0, 8, 0, 0, 0, Math.PI / 2, 11, 30, 3.5), '#2f7fb8');
      add(caixa, M(0, 3.6, -11.05, 0, 0, 0, 20, 7, 0.3), '#4a6a85');
      add(caixa, M(0, 9.6, -11.2, 0, 0, 0, 12, 1.6, 0.2), '#ffffff');
      break;
    case 'casinha-radio':
      add(caixa, M(0, 2, 0, 0, 0, 0, 7, 4, 7), '#fffaf0');
      add(telhado, M(0, 4, 0, 0, 0, 0, 7.8, 2.4, 7.8), '#e8453c');
      add(cilindro, M(2.5, 7, 2.5, 0, 0, 0, 0.1, 7, 0.1), '#c9ccd2');
      add(esfera, M(2.5, 10.5, 2.5, 0, 0, 0, 0.25, 0.25, 0.25), '#e8453c');
      break;
    default:
      add(caixa, M(0, 3, 0, 0, 0, 0, 8, 6, 8), '#eeeeee');
  }
  void cone;
}

// O piso de perto: terra batida com grão, pedrinhas e sulcos em relevo, ou asfalto granulado. Tudo em
// metros do mundo, para não esticar com o comprimento da pista.
// Peças planas em curva: a linha amarela do táxi (um quarto de volta) e o canto arredondado do asfalto.
function geoPlana(pontos) { // pontos: [x, z] de dois em dois, um de cada lado da tira
  const pos = []; const idx = [];
  for (const [x, z] of pontos) pos.push(x, 0, z);
  for (let k = 0; k + 3 < pontos.length; k += 2) idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  // a tira tem de ficar virada para cima
  const [a, b, c0, d0] = pontos; const c = c0[0] === a[0] && c0[1] === a[1] ? d0 : c0; 
  if (((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1])) * (c === d0 ? -1 : 1) < 0) for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pontos.flatMap(() => [0, 1, 0]), 3));
  g.setIndex(idx);
  return g;
}
function geoCurva({ ca, cl, raio, g0 }) {
  const p = [];
  for (let k = 0; k <= 20; k++) { const t = ((g0 + k * 4.5) * Math.PI) / 180; for (const r of [raio - 0.2, raio + 0.2]) p.push([ca + Math.cos(t) * r, cl + Math.sin(t) * r]); }
  return geoPlana(p);
}
function geoCanto({ a, l, ca, cl }) {
  const p = []; const r = Math.abs(a - ca); const sx = Math.sign(a - ca); const sz = Math.sign(l - cl);
  for (let k = 0; k <= 20; k++) { const t = (k / 20) * Math.PI / 2; p.push([a, l], [ca + sx * Math.cos(t) * r, cl + sz * Math.sin(t) * r]); }
  return geoPlana(p);
}

function materialDoPiso(u, terra, extra) {
  const comMapa = Boolean(extra.map);
  return naturalizar(pbr('#ffffff', { roughness: 0.95, ...extra, ...(terra && comMapa ? { transparent: true, depthWrite: false } : {}) }), u, `piso-${terra ? 'terra' : 'asfalto'}-${comMapa ? 'mapa' : 'cor'}`, {
    decl: 'vec2 pisoN = vec2(0.0); float pisoR = 0.95;',
    cor: terra ? `{ float d = length(vMundo - cameraPosition); float f1 = 1.0 / (1.0 + d / 45.0); float f2 = 1.0 / (1.0 + d / 260.0); mat2 gira = mat2(0.8, 0.6, -0.6, 0.8);
  vec4 a = texture2D(uRuido, vMundo.xz * 0.021); vec4 b = texture2D(uRuido, gira * vMundo.xz * 0.13); vec4 c = texture2D(uRuido, vMundo.zx * 0.71);
  float umida = smoothstep(0.52, 0.82, a.a);
  float pedrinha = smoothstep(0.7, 0.82, c.r) * smoothstep(0.35, 0.6, b.a) * f1;
  vec3 k = diffuseColor.rgb * (0.92 + 0.3 * (a.r - 0.5) + 0.3 * (b.r - 0.5) * f2 + 0.42 * (c.r - 0.5) * f1);
  k = mix(k, k * vec3(0.7, 0.65, 0.6), umida * 0.45); k = mix(k, vec3(0.42, 0.37, 0.31), pedrinha * 0.75);
  diffuseColor.rgb = k; pisoR = mix(0.97, 0.74, umida);
  pisoN = (b.gb - 0.5) * 0.55 * f2 + (c.gb - 0.5) * 0.8 * f1; }` : `{ float d = length(vMundo - cameraPosition); float f1 = 1.0 / (1.0 + d / 40.0);
  vec4 a = texture2D(uRuido, vMundo.xz * 0.017); vec4 c = texture2D(uRuido, vMundo.zx * 0.83);
  diffuseColor.rgb *= 0.86 + 0.34 * (a.r - 0.5) + 0.75 * (c.r - 0.5) * f1 + 0.08; pisoR = 0.9 - 0.12 * a.a; pisoN = (c.gb - 0.5) * 0.9 * f1; }`,
    aspero: 'roughnessFactor = pisoR;',
    normal: 'normal = normalize((viewMatrix * vec4(normalize(vNormalMundo + vec3(pisoN.x, 0.0, pisoN.y)), 0.0)).xyz);',
  });
}

// ---------- Um aeroporto ----------
export function montarAeroporto(ap, { guardar, u, renderer, criarSabia }) {
  const toon = (cor, extra = {}) => naturalizar(pbr(cor, { roughness: 0.82, ...extra }), u, extra.map ? 'mapa' : 'simples');
  const toonFixo = (cor) => guardar(toon(cor));
  const grupo = new THREE.Group();
  const E = ap.elevacao; const p = ap.pista;
  const giro = ((90 - p.rumo) * Math.PI) / 180;
  grupo.position.set(p.x, E, p.z);
  grupo.rotation.y = giro;
  const m = p.comprimento / 2; const l = p.largura / 2;
  const terra = p.piso === 'terra';
  // o que só aparece de perto (aviões estacionados, postinhos, lentes do PAPI): some de longe
  const detalhe = new THREE.Group();
  grupo.add(detalhe);

  // pista
  const tex = guardar(texPista(ap));
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const geoPista = guardar(new THREE.BufferGeometry());
  geoPista.setAttribute('position', new THREE.Float32BufferAttribute([-m, 0, -l, -m, 0, l, m, 0, -l, m, 0, l], 3));
  geoPista.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
  geoPista.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  geoPista.setIndex([0, 1, 2, 2, 1, 3]);
  const pista = new THREE.Mesh(geoPista, guardar(materialDoPiso(u, terra, { map: tex })));
  if (terra) pista.renderOrder = 1; // a beirada transparente vem depois do chão
  pista.position.y = 0.08;
  grupo.add(pista);

  // táxi e pátio (asfalto ou terra) e as linhas amarelas: retângulos com a cor nos vértices
  const ret = (lista, y, corPadrao, extras = []) => {
    if (!lista.length) return null;
    const pecas = extras.concat(lista.map((r) => ({ geo: FORMAS.caixa, matriz: M((r.a0 + r.a1) / 2, y, (r.l0 + r.l1) / 2, 0, 0, 0, r.a1 - r.a0, 0.02, r.l1 - r.l0), cor: r.piso === 'terra' ? '#a88a66' : corPadrao })));
    return new THREE.Mesh(guardar(juntar(pecas)), guardar(materialDoPiso(u, lista[0].piso === 'terra', { vertexColors: true })));
  };
  const cam = ret(ap.caminhos, 0.04, '#55575c', (ap.cantos ?? []).map((c) => ({ geo: guardar(geoCanto(c)), matriz: M(0, 0.05, 0), cor: '#55575c' }))); if (cam) grupo.add(cam);
  const fx = ret(ap.faixas, 0.07, '#f2c230', (ap.curvas ?? []).map((c) => ({ geo: guardar(geoCurva(c)), matriz: M(0, 0.08, 0), cor: '#f2c230' }))); if (fx) grupo.add(fx);

  // prédios: tudo num desenho só
  const pecas = [];
  for (const pr of ap.predios) {
    const base = M(pr.ao, 0, pr.lado);
    predio(pr.tipo, (geo, matriz, cor) => pecas.push({ geo, matriz: matriz.clone().premultiply(base), cor }));
  }
  // decoração própria
  if (ap.id === 'fazenda') {
    // trator e cones de borda na pista de terra
    pecas.push({ geo: FORMAS.caixa, matriz: M(140, 1.4, 120, 0, 0.4, 0, 3.6, 1.6, 2), cor: '#2a9d5c' });
    pecas.push({ geo: FORMAS.cilindro, matriz: M(141, 1.2, 121.2, Math.PI / 2, 0.4, 0, 1.1, 0.6, 1.1), cor: '#2b2e35' });
  }
  if (terra) {
    // marcos de borda: pequenos cones laranja e brancos a cada 50 m
    for (let a = -m; a <= m + 0.1; a += 50) for (const s of [-1, 1]) pecas.push({ geo: FORMAS.cone, matriz: M(a, 0.4, s * (l + 1.5), 0, 0, 0, 0.35, 0.8, 0.35), cor: (Math.round((a + m) / 50) % 2) ? '#ffffff' : '#ff7a1a' });
  }
  const matPredios = guardar(toon('#ffffff', { vertexColors: true }));
  if (pecas.length) grupo.add(new THREE.Mesh(guardar(juntar(pecas)), matPredios));

  // Sabiás estacionados (nariz virado para a pista)
  for (const [k, e] of (ap.estacionados ?? []).entries()) {
    const cores = [{ corpo: '#f6f3ec', faixa: '#2f6fd6', detalhe: '#2f6fd6', vidro: '#2f4f73' }, { corpo: '#fff4cf', faixa: '#2a9d5c', detalhe: '#f2b100', vidro: '#2f4f73' }][k % 2];
    const s = criarSabia(cores);
    s.position.set(e.ao, 1.2, e.lado);
    s.rotation.y = e.lado > 0 ? 0 : Math.PI; // o nariz (-z) virado para a pista
    detalhe.add(s);
  }

  // luzes de borda e de cabeceira: postinhos (de perto) e pontos que brilham com tamanho mínimo na tela
  const posLuzes = []; const corLuzes = [];
  const passoLuz = p.comprimento > 700 ? 60 : 50;
  if (ap.luzes) {
    const geoPoste = guardar(new THREE.BoxGeometry(0.35, 0.5, 0.35));
    const n = 2 * Math.ceil(p.comprimento / passoLuz + 1) + 16;
    const postes = new THREE.InstancedMesh(geoPoste, toonFixo('#f4f1e6'), n);
    let k = 0;
    const luz = (a, s, cor) => { postes.setMatrixAt(k++, tmpM.makeTranslation(a, 0.25, s)); posLuzes.push(a, 0.65, s); tmpC.set(cor); corLuzes.push(tmpC.r, tmpC.g, tmpC.b); };
    for (let a = -m; a <= m + 0.1; a += passoLuz) for (const s of [-1, 1]) luz(a, s * (l + 1.5), '#fff3c4');
    for (const sa of [-1, 1]) for (let j = 0; j < 4; j++) luz(sa * (m + 2), -l + 3 + j * ((p.largura - 6) / 3), sa < 0 ? '#3ce07a' : '#ff5a5a');
    for (const sa of [-1, 1]) for (let j = 0; j < 4; j++) luz(-sa * (m + 3.2), -l + 3 + j * ((p.largura - 6) / 3), sa < 0 ? '#3ce07a' : '#ff5a5a');
    postes.count = k;
    detalhe.add(postes);
  }
  // luzes de aproximação (acesas à noite): uma fileira branca antes de cada cabeceira, a cada 30 m,
  // com uma barra a 300 m; ficam no chão de verdade (ou um pouco acima da água)
  let luzesAprox = null; let haloAprox = null; let haloPista = null;
  if (ap.luzes) {
    const pos = []; const cor = [];
    const d = mundo.direcao(p.rumo);
    for (const sa of [-1, 1]) {
      for (let k = 1; k <= 14; k++) {
        const a = sa * (m + k * 30);
        const barra = k === 10 ? [-12, -6, 0, 6, 12] : k % 5 === 0 ? [-4, 0, 4] : [0];
        for (const b of barra) {
          const w = mundo.paraMundo(ap, a, b);
          const h = Math.max(0.3, mundo.alturaDoChao(w.x, w.z)) + 0.8;
          pos.push(a, h - E, b);
          tmpC.set(k <= 2 ? '#ffe9a8' : '#fff7dd'); cor.push(tmpC.r, tmpC.g, tmpC.b);
        }
      }
    }
    void d;
    const g = guardar(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
    luzesAprox = new THREE.Points(g, guardar(new THREE.PointsMaterial({ size: 6, sizeAttenuation: false, vertexColors: true, map: texLuz(), transparent: true, depthWrite: false, alphaTest: 0.05 })));
    luzesAprox.renderOrder = 4;
    luzesAprox.visible = false;
    grupo.add(luzesAprox); haloAprox = haloDosPontos(luzesAprox, guardar, 0.4); grupo.add(haloAprox);
  }
  // placas (o ponto de espera): poste e tabuleta vermelha com o número da pista em branco
  for (const pl of ap.placas ?? []) {
    const tex = guardar(textura(256, 96, (ctx) => {
      ctx.fillStyle = '#d42a24'; ctx.fillRect(0, 0, 256, 96);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.strokeRect(6, 6, 244, 84);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 62px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pl.texto, 128, 52);
    }));
    const placa = new THREE.Group();
    const tabua = new THREE.Mesh(guardar(new THREE.PlaneGeometry(3.2, 1.2)), guardar(toon('#ffffff', { map: tex, side: THREE.DoubleSide })));
    tabua.position.y = 1.5;
    const pes = new THREE.Mesh(guardar(juntar([{ geo: FORMAS.caixa, matriz: M(-1.2, 0.5, 0, 0, 0, 0, 0.12, 1, 0.12), cor: '#cfd2d6' }, { geo: FORMAS.caixa, matriz: M(1.2, 0.5, 0, 0, 0, 0, 0.12, 1, 0.12), cor: '#cfd2d6' }, { geo: FORMAS.caixa, matriz: M(0, 1.5, -0.06, 0, 0, 0, 3.4, 1.4, 0.1), cor: '#3a3d44' }])), matPredios);
    placa.add(tabua, pes);
    placa.position.set(pl.ao, 0, pl.lado);
    detalhe.add(placa);
  }

  // de longe, a pista fica do tamanho de um risquinho: uma faixa clara por cima, com largura mínima na tela,
  // aparece aos poucos depois de 1,2 km (perto, some e fica só a pista de verdade)
  const realce = new THREE.Mesh(guardar(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
    guardar(new THREE.MeshBasicMaterial({ color: terra ? '#efd9b0' : '#f3f1ea', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })));
  realce.position.y = 0.4;
  realce.renderOrder = 3;
  realce.visible = false;
  grupo.add(realce);

  let pontosLuz = null;
  if (posLuzes.length) {
    const g = guardar(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(posLuzes, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(corLuzes, 3));
    pontosLuz = new THREE.Points(g, guardar(new THREE.PointsMaterial({ size: 6, sizeAttenuation: false, vertexColors: true, map: texLuz(), transparent: true, depthWrite: false, alphaTest: 0.05 })));
    pontosLuz.renderOrder = 4;
    grupo.add(pontosLuz); haloPista = haloDosPontos(pontosLuz, guardar, 0.32); grupo.add(haloPista);
  }

  // biruta: mastro e o cone listrado que aponta para onde o vento vai (no mundo, fora do grupo girado)
  const biruta = new THREE.Group();
  const mastro = new THREE.Mesh(guardar(new THREE.CylinderGeometry(0.12, 0.15, 7, 6)), toonFixo('#d8d8d8'));
  mastro.position.y = 3.5;
  const geoSaco = guardar(new THREE.CylinderGeometry(0.7, 0.3, 4, 10, 1, true));
  geoSaco.rotateX(Math.PI / 2); geoSaco.translate(0, 0, 2);
  const saco = new THREE.Mesh(geoSaco, guardar(toon('#ffffff', { map: guardar(texBiruta()), side: THREE.DoubleSide })));
  const pivo = new THREE.Group(); pivo.position.y = 6.8; pivo.add(saco);
  biruta.add(mastro, pivo);
  const wb = mundo.paraMundo(ap, ap.biruta.ao, ap.biruta.lado);
  biruta.position.set(wb.x, E, wb.z);
  const fora = new THREE.Group();
  fora.add(biruta);

  // PAPI: caixinhas claras com a lente virada para quem chega e o brilho (branco ou vermelho)
  const lista = mundo.papis(ap);
  const papis = [];
  const lentes = []; let imLentes = null;
  if (lista.length) {
    const pecasP = [];
    for (const pp of lista) {
      const landa = pp.pista === mundo.cabeceiras(ap)[0].nome ? 1 : -1; // sentido de quem pousa
      const luzes = [];
      for (const lz of pp.luzes) {
        const loc = mundo.paraLocal(ap, lz.x, lz.z);
        // pés, caixa com a frente escura e um capuz em cima
        const b = (geo, x, y, z, sx, sy, sz, cor) => pecasP.push({ geo, matriz: M(loc.ao + x * landa, y, loc.lado + z, 0, 0, 0, sx, sy, sz), cor });
        b(FORMAS.caixa, 0, 0.05, 0, 1.8, 0.1, 1.2, '#9aa0a8');
        for (const s of [-1, 1]) b(FORMAS.caixa, 0, 0.28, s * 0.4, 0.12, 0.45, 0.12, '#6c727c');
        b(FORMAS.caixa, 0, 0.75, 0, 1.3, 0.62, 1.05, '#e6e9ee');
        b(FORMAS.caixa, -0.66, 0.75, 0, 0.04, 0.5, 0.92, '#2c3038');
        b(FORMAS.caixa, -0.75, 1.1, 0, 0.3, 0.06, 1.1, '#e6e9ee');
        // a lente: três discos que mudam de cor (instâncias de um desenho só)
        lentes.push({ ao: loc.ao - 0.69 * landa, lado: loc.lado, landa });
        const brilho = new THREE.Sprite(guardar(new THREE.SpriteMaterial({ map: texBrilho(), color: 0xffffff, transparent: true, depthWrite: false, fog: false })));
        brilho.position.set(lz.x - (landa * mundo.direcao(p.rumo).x) * 1.2, lz.y + 0.2, lz.z - (landa * mundo.direcao(p.rumo).z) * 1.2);
        brilho.renderOrder = 6;
        fora.add(brilho);
        luzes.push({ brilho, lente: lentes.length - 1, base: brilho.position.clone() });
      }
      papis.push({ pp, luzes });
    }
    detalhe.add(new THREE.Mesh(guardar(juntar(pecasP)), matPredios));
    const geoLente = guardar(new THREE.CircleGeometry(0.2, 14));
    imLentes = new THREE.InstancedMesh(geoLente, guardar(new THREE.MeshBasicMaterial({ color: '#ffffff' })), lentes.length * 3);
    lentes.forEach((le, k) => {
      for (let j = 0; j < 3; j++) {
        imLentes.setMatrixAt(k * 3 + j, M(le.ao, 0.75, le.lado + (j - 1) * 0.25, 0, le.landa > 0 ? -Math.PI / 2 : Math.PI / 2, 0));
        imLentes.setColorAt(k * 3 + j, tmpC.set('#ffffff'));
      }
    });
    detalhe.add(imLentes);
  }

  // Base de hidroavião: píer, rampa e boias da "pista d'água" (no mundo)
  if (ap.agua) {
    const pc = [];
    const pi = ap.pier; const dp = mundo.direcao(pi.rumo);
    const gp = ((90 - pi.rumo) * Math.PI) / 180;
    const cp = { x: pi.x + dp.x * pi.comprimento / 2, z: pi.z + dp.z * pi.comprimento / 2 };
    pc.push({ geo: FORMAS.caixa, matriz: M(cp.x, 1.2, cp.z, 0, gp, 0, pi.comprimento, 0.35, 4), cor: '#a37b52' });
    for (let k = 0; k <= pi.comprimento; k += 10) for (const s of [-1, 1]) {
      const x = pi.x + dp.x * k - dp.z * s * 1.8; const z = pi.z + dp.z * k + dp.x * s * 1.8;
      pc.push({ geo: FORMAS.cilindro, matriz: M(x, -1, z, 0, 0, 0, 0.22, 5, 0.22), cor: '#6e5236' });
    }
    const ra = ap.rampa; const dr = mundo.direcao(ra.rumo);
    const cr = { x: ra.x + dr.x * ra.comprimento / 2, z: ra.z + dr.z * ra.comprimento / 2 };
    const hr = Math.max(0, mundo.altura(ra.x, ra.z));
    pc.push({ geo: FORMAS.caixa, matriz: M(cr.x, hr / 2 - 0.9, cr.z, 0, ((90 - ra.rumo) * Math.PI) / 180, -Math.atan2(hr + 1.5, ra.comprimento), ra.comprimento, 0.6, ra.largura), cor: '#b9b5ab' });
    // boias: laranja e brancas dos dois lados da pista d'água, a cada 100 m
    const ag = ap.agua; const da = mundo.direcao(ag.rumo);
    for (let a = -ag.comprimento / 2; a <= ag.comprimento / 2 + 0.1; a += 100) for (const s of [-1, 1]) {
      const x = ag.x + da.x * a - da.z * s * ag.largura / 2; const z = ag.z + da.z * a + da.x * s * ag.largura / 2;
      pc.push({ geo: FORMAS.esfera, matriz: M(x, 0.25, z, 0, 0, 0, 0.9, 0.7, 0.9), cor: Math.round(a / 100) % 2 ? '#ffffff' : '#ff7a1a' });
    }
    fora.add(new THREE.Mesh(guardar(juntar(pc)), matPredios));
  }

  let noite = false; let tamLuz = 6;
  const ajustarLuzes = () => {
    if (pontosLuz) pontosLuz.material.size = tamLuz * (noite ? 1.5 : 1);
    if (luzesAprox) luzesAprox.material.size = tamLuz * 1.4;
  };
  const branco = new THREE.Color('#fffdf2'); const vermelho = new THREE.Color('#ff2a2a');
  const wc = mundo.paraMundo(ap, ap.camera.ao, ap.camera.lado);
  return {
    ap,
    grupo, fora,
    cameraTorre: new THREE.Vector3(wc.x, E + ap.camera.alto, wc.z),
    biruta(vento, t) {
      const vx = vento?.x ?? 0; const vz = vento?.z ?? 0;
      const v = Math.hypot(vx, vz);
      if (v > 0.2) pivo.rotation.y = Math.atan2(-vx, -vz) + Math.PI + Math.sin(t * 2.3) * 0.05;
      saco.rotation.x = -(1 - Math.min(1, v / 8)) * 1.1 + Math.sin(t * 5) * 0.03 * Math.min(1, v / 4);
    },
    // olho: posição da câmera; pixel: quantos metros cabem num pixel a 1 m de distância
    // alcance: até onde a névoa deixa ver (de mais longe, as luzes não aparecem)
    papi(olho, pixel, alcance = Infinity) {
      for (const { pp, luzes } of papis) {
        const cores = mundo.luzesPapi(pp, olho);
        const d = Math.hypot(olho.x - pp.x, olho.z - pp.z, olho.y - E);
        // de longe, cada luz tem pelo menos uns 6 pixels
        const tam = Math.max(1.8, Math.min(160, d * pixel * 6));
        const dl = mundo.direcao(pp.rumo);
        const daFrente = (olho.x - pp.x) * dl.x + (olho.z - pp.z) * dl.z < 50; // as luzes apontam para quem chega
        // de longe, as luzes se afastam umas das outras para não virarem uma bolinha só
        // (abrindo para fora, a partir da luz mais perto da pista, para não cobrir a pista)
        const meio = tmpV.copy(luzes.reduce((a, lz) => (Math.abs(mundo.paraLocal(ap, lz.base.x, lz.base.z).lado) < Math.abs(mundo.paraLocal(ap, a.base.x, a.base.z).lado) ? lz : a)).base);
        const vao = luzes.length > 1 ? luzes[0].base.distanceTo(luzes[1].base) : 1;
        const abre = Math.max(1, (tam * 1.15) / vao);
        luzes.forEach((lz, k) => {
          const c = cores[k] ? branco : vermelho;
          lz.brilho.material.color.copy(c);
          lz.brilho.scale.set(tam, tam, 1);
          lz.brilho.position.set(meio.x + (lz.base.x - meio.x) * abre, lz.base.y, meio.z + (lz.base.z - meio.z) * abre);
          lz.brilho.visible = daFrente && d < alcance * 0.85;
          for (let j = 0; j < 3; j++) imLentes.setColorAt(lz.lente * 3 + j, daFrente ? c : tmpC.set('#3a2020'));
        });
      }
      if (imLentes) imLentes.instanceColor.needsUpdate = true;
      // de longe, só a pista, os prédios e as luzes
      const dAp = Math.hypot(olho.x - p.x, olho.z - p.z);
      detalhe.visible = dAp < 5000;
      const op = Math.min(0.85, (dAp - 1200) / 1800, (alcance * 0.8 - dAp) / (alcance * 0.3));
      realce.visible = op > 0;
      if (realce.visible) {
        realce.material.opacity = op;
        // o chão de longe é desenhado com menos detalhe e pode cobrir a pista: a faixa sobe um pouquinho
        realce.position.y = 0.4 + (dAp - 1200) * 0.004;
        realce.scale.set(p.comprimento + Math.max(0, dAp * pixel * 6 - p.comprimento * 0.2), 1, Math.max(p.largura, dAp * pixel * 5));
      }
      void tmpV;
    },
    tamanhoLuzes(px) { tamLuz = px; ajustarLuzes(); },
    // à noite: luzes de aproximação acesas e as da pista maiores
    // escuro: noite, ou amanhecer e pôr do sol (só o clarão das luzes da pista, mais fraco)
    noite(sim, escuro = sim) { noite = sim; if (luzesAprox) { luzesAprox.visible = escuro; haloAprox.visible = escuro; } if (haloPista) { haloPista.visible = escuro; haloPista.material.opacity = sim ? 0.42 : 0.18; } ajustarLuzes(); },
  };
}
