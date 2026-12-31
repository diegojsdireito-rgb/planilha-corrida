// Guardiões da Serra: as regras, sem desenho. O mirante fica em (0, 0) e olha para -z; a vila está no
// vale, e os robôs descem pela encosta da frente. Distâncias em metros, tempo em segundos.
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
const suave = (a, b, v) => { const t = limitar((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function semente(s) { let a = (s * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- O relevo ----------
const casa = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function ruido(x, y) { const i = Math.floor(x); const j = Math.floor(y); let u = x - i; let v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = casa(i, j); const b = casa(i + 1, j); const c = casa(i, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + casa(i + 1, j + 1)) * u * v; }
// cristas: dobras de ruído, uma dentro da outra, que dão picos pontudos e vales em V
function cristas(x, y) { let s = 0; let amp = 0.5; let p = 1; let f = 1; for (let k = 0; k < 5; k++) { const n = 1 - Math.abs(2 * ruido(x * f + k * 17.3, y * f - k * 9.1) - 1); const q = n * n * p; s += q * amp; p = limitar(q * 1.6, 0, 1); amp *= 0.5; f *= 2.03; } return s; }
function alturaSerra(x, z) {
  const frente = -z; const ax = Math.abs(x);
  let y = 2 + 3 * ruido(x / 40 + 3, z / 40) + suave(185, 640, frente) * 150 + suave(130, 470, ax) * 75;
  y += (suave(330, 900, frente) * 270 + suave(200, 620, ax) * 190 * suave(-120, 160, frente)) * Math.max(0, cristas(x / 330 + 5.2, z / 330 + 1.7) - 0.12);
  y += (ruido(x / 19, z / 19) - 0.5) * 3.4 * suave(130, 210, Math.hypot(x, frente - 40)) + (ruido(x / 6, z / 6) - 0.5) * 0.7;
  const r = Math.hypot(x * 0.55, Math.min(0, z)); const m = suave(34, 5, r); // o morro do mirante
  return y * (1 - m) + m * (47 + (ruido(x / 5, z / 5) - 0.5) * 0.5);
}
// O Vale da Neblina: paredões mais juntos e um lago congelado logo atrás da vila, por onde os robôs passam.
const NO_LAGO = { x: 0, z: -174, rx: 74, rz: 27, y: 4 };
function alturaVale(x, z) {
  const frente = -z; const ax = Math.abs(x + 14 * Math.sin(z / 90));
  let y = 3 + 3 * ruido(x / 44 + 31, z / 44 + 8) + suave(200, 620, frente) * 135 + suave(105, 400, ax) * 105;
  y += (suave(340, 900, frente) * 300 + suave(170, 560, ax) * 230 * suave(-120, 160, frente)) * Math.max(0, cristas(x / 290 + 21.4, z / 290 + 13.3) - 0.12);
  y += (ruido(x / 19 + 50, z / 19) - 0.5) * 3 * suave(130, 210, Math.hypot(x, frente - 40)) + (ruido(x / 6, z / 6 + 40) - 0.5) * 0.7;
  const l = Math.hypot((x - NO_LAGO.x) / NO_LAGO.rx, (z - NO_LAGO.z) / NO_LAGO.rz); const q = suave(1.5, 1.02, l); y = y * (1 - q) + (NO_LAGO.y - 0.12) * q;
  const r = Math.hypot(x * 0.55, Math.min(0, z)); const m = suave(34, 5, r);
  return y * (1 - m) + m * (47 + (ruido(x / 5 + 9, z / 5) - 0.5) * 0.5);
}
let relevo = alturaSerra; export const altura = (x, z) => relevo(x, z);
export const OLHO = { x: 0, y: 0, z: 0 };

// ---------- A vila e os caminhos ----------
const LUGARES = {
  serra: { nome: 'Serra nevada', relevo: alturaSerra, lago: null, torre: [-1, -152],
    luzes: [[-24, -112], [-10, -122], [3, -110], [17, -121], [30, -111]],
    casas: [[-38, -100, 0.4, 0], [-17, -99, -0.2, 1], [10, -97, 0.15, 2], [40, -98, -0.4, 3], [-4, -136, 0.1, 1], [26, -135, -0.3, 0], [-34, -128, 0.6, 2]],
    pontos: [
      [[-215, -500], [-150, -430], [-92, -350], [-122, -272], [-60, -196], [-28, -140]],
      [[52, -545], [8, -440], [-14, -372], [58, -296], [14, -205], [4, -140]],
      [[230, -480], [165, -410], [112, -346], [146, -262], [66, -188], [28, -146]],
    ] },
  vale: { nome: 'Vale da Neblina', relevo: alturaVale, lago: NO_LAGO, torre: [58, -128],
    luzes: [[-32, -118], [-15, -112], [1, -123], [17, -111], [33, -119]],
    casas: [[-46, -110, 0.5, 2], [-24, -104, 0.1, 3], [8, -103, -0.1, 0], [44, -106, -0.5, 1], [-12, -139, 0.2, 0], [34, -137, -0.2, 2], [-40, -134, 0.5, 1]],
    pontos: [
      [[-165, -510], [-112, -430], [-140, -345], [-76, -268], [-66, -192], [-26, -144]],
      [[-30, -560], [34, -455], [-26, -370], [30, -286], [-14, -204], [2, -146]],
      [[175, -470], [122, -392], [146, -310], [74, -244], [70, -180], [28, -148]],
    ] },
};
// curva suave pelos pontos, medida de metro em metro
const tracar = (P) => {
  const l = []; const em = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < P.length - 1; i++) { const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; for (let k = 0; k < 160; k++) { const p = [em(a[0], b[0], c[0], d[0], k / 160), em(a[1], b[1], c[1], d[1], k / 160)]; if (!l.length || Math.hypot(p[0] - l.at(-1)[0], p[1] - l.at(-1)[1]) >= 1) l.push(p); } }
  return l;
};
for (const L of Object.values(LUGARES)) { L.caminhos = L.pontos.map(tracar); L.luzes = L.luzes.map(([x, z]) => ({ x, z, y: L.relevo(x, z) })); }
export let LUGAR = ''; export let LUZES = []; export let CASAS = []; export let CAMINHOS = []; export let LAGO = null; export let TORRE = [0, 0];
// Troca o relevo, a vila e os caminhos de todo o jogo.
export function usarLugar(id) { const L = LUGARES[id]; LUGAR = id; relevo = L.relevo; LUZES = L.luzes; CASAS = L.casas; CAMINHOS = L.caminhos; LAGO = L.lago; TORRE = L.torre; OLHO.y = altura(0, 0) + 2.7; }
usarLugar('serra');
function noCaminho(c, s) { const l = CAMINHOS[c]; const k = limitar(s, 0, l.length - 1.001); const i = Math.floor(k); const f = k - i; return [l[i][0] + (l[i + 1][0] - l[i][0]) * f, l[i][1] + (l[i + 1][1] - l[i][1]) * f]; }
export function longeDosCaminhos(x, z, d) { return CAMINHOS.every((l) => l.every(([a, b], k) => k % 4 || Math.hypot(a - x, b - z) > d)); }

// ---------- Robôs e fases ----------
export const TIPOS = {
  comum: { nome: 'Caminhante', vel: 5, vida: 1, alto: 4.6, raio: 1.5, texto: 'Anda e para de vez em quando para olhar em volta.' },
  rapido: { nome: 'Ligeirinho', vel: 8.6, vida: 1, alto: 4, raio: 1.35, texto: 'Corre em zigue-zague e não para.' },
  blindado: { nome: 'Casca-dura', vel: 3.7, vida: 2, alto: 5.6, raio: 1.95, texto: 'Precisa de dois acertos, ou de um só na luz vermelha.' },
  voador: { nome: 'Zumbidinho', vel: 6.2, vida: 1, alto: 3.4, raio: 1.9, voo: 15, texto: 'Vem voando. Quando leva a bolada, desce de paraquedas.' },
  chefe: { nome: 'Trambolhão', vel: 2.5, vida: 10, alto: 13, raio: 3.7, luzR: 2.2, texto: 'O maior de todos. Quando levanta a tampa de panela, só a luz vermelha vale. A luz tira 2.' },
};
// Quem voa segue o relevo de longe, sem copiar cada buraquinho.
const chaoSuave = (x, z) => { let y = 0; for (const [a, b] of VOLTA) y += altura(x + a, z + b); return y / VOLTA.length; };
const VOLTA = [[0, 0], ...Array.from({ length: 16 }, (_, k) => [Math.cos(k * 0.785 + (k > 7 ? 0.39 : 0)) * (k > 7 ? 22 : 11), Math.sin(k * 0.785 + (k > 7 ? 0.39 : 0)) * (k > 7 ? 22 : 11)])];
const f = (nome, hora, vento, nevoa, neve, lista, dica, { lugar = 'serra', rajada = 0, vidaChefe = 0 } = {}) => ({ nome, hora, vento, nevoa, neve, lugar, rajada, vidaChefe, lista: lista.map(([tipo, t, caminho, ini]) => ({ tipo, t, caminho, ini })), dica });
export const FASES = [
  f('Primeira neve', 'manha', 0, 0.12, 0, [['comum', 1, 1, 0.42], ['comum', 14, 0, 0.42], ['comum', 26, 2, 0.42]], 'Ponha o círculo amarelo em cima do robô e lance.'),
  f('Dois caminhos', 'dia', 0, 0.12, 0, [['comum', 1, 0, 0.32], ['comum', 9, 2, 0.32], ['comum', 21, 1, 0.3], ['comum', 32, 0, 0.3], ['comum', 38, 2, 0.3]], 'A bola demora para chegar: mire na frente de quem anda.'),
  f('Ventinho', 'dia', 1.3, 0.14, 0.35, [['comum', 1, 1, 0.3], ['comum', 11, 2, 0.28], ['comum', 20, 0, 0.28], ['comum', 30, 1, 0.25], ['comum', 37, 2, 0.25]], 'O vento empurra a bola. A setinha mostra para que lado.'),
  f('Pernas ligeiras', 'manha', -0.9, 0.14, 0, [['comum', 1, 0, 0.25], ['rapido', 10, 1, 0.12], ['comum', 22, 2, 0.25], ['rapido', 32, 0, 0.1], ['comum', 40, 1, 0.25], ['comum', 48, 2, 0.22]], 'O Ligeirinho é amarelo e corre em zigue-zague.'),
  f('Vale de névoa', 'dia', 0.6, 1.05, 0.3, [['comum', 1, 2, 0.25], ['comum', 11, 0, 0.25], ['rapido', 22, 1, 0.08], ['comum', 32, 2, 0.22], ['comum', 40, 1, 0.22], ['comum', 49, 0, 0.2]], 'Na névoa, procure as luzes vermelhas.'),
  f('Casca-dura', 'tarde', -1.2, 0.2, 0, [['blindado', 1, 1, 0.25], ['comum', 12, 0, 0.2], ['comum', 22, 2, 0.2], ['blindado', 34, 2, 0.22], ['rapido', 46, 0, 0.05], ['comum', 54, 1, 0.2]], 'O Casca-dura aguenta dois acertos. Na luz vermelha, basta um.'),
  f('Fim de tarde', 'por', 1.8, 0.3, 0, [['comum', 1, 0, 0.2], ['rapido', 9, 2, 0.05], ['comum', 18, 1, 0.18], ['blindado', 26, 0, 0.2], ['comum', 38, 2, 0.15], ['rapido', 47, 1, 0.02], ['comum', 56, 0, 0.15], ['comum', 62, 2, 0.15]], 'O sol está baixo, e o vento está forte.'),
  f('A grande descida', 'tarde', -2, 0.65, 0.9, [['comum', 1, 1, 0.18], ['comum', 8, 0, 0.18], ['rapido', 16, 2, 0.03], ['blindado', 22, 1, 0.18], ['comum', 34, 2, 0.12], ['comum', 41, 0, 0.12], ['rapido', 50, 1, 0], ['blindado', 56, 2, 0.15], ['comum', 66, 0, 0.1], ['rapido', 74, 2, 0], ['comum', 80, 1, 0.1]], 'Todos vêm de uma vez. Cuide primeiro de quem está mais perto da vila.'),
  // Vale da Neblina
  f('Lago gelado', 'manha', 0.5, 0.18, 0, [['comum', 1, 1, 0.3], ['comum', 10, 0, 0.28], ['rapido', 20, 2, 0.08], ['comum', 29, 1, 0.25], ['comum', 37, 2, 0.22], ['blindado', 45, 0, 0.25]], 'Outra vila, na beira de um lago congelado. Os caminhos mudaram!', { lugar: 'vale' }),
  f('Zumbido no ar', 'dia', 0, 0.3, 0, [['voador', 1, 1, 0.25], ['comum', 11, 0, 0.25], ['voador', 20, 2, 0.15], ['comum', 30, 1, 0.22], ['voador', 38, 0, 0.1], ['voador', 47, 1, 0.1]], 'O Zumbidinho vem voando: olhe para cima do caminho.', { lugar: 'vale' }),
  f('Neblina fechada', 'cinza', -0.7, 1.5, 0.25, [['comum', 1, 0, 0.22], ['voador', 11, 2, 0.12], ['comum', 20, 1, 0.2], ['rapido', 30, 2, 0.05], ['blindado', 38, 1, 0.2], ['comum', 50, 0, 0.15], ['voador', 58, 1, 0.05]], 'Acerte no alto da serra, antes de eles sumirem na neblina.', { lugar: 'vale' }),
  f('Rajadas', 'cinza', 0, 0.6, 0.5, [['comum', 1, 1, 0.22], ['comum', 10, 2, 0.2], ['voador', 20, 0, 0.1], ['rapido', 30, 1, 0.05], ['comum', 38, 0, 0.18], ['blindado', 46, 2, 0.18], ['voador', 58, 1, 0.05]], 'O vento muda toda hora: olhe a setinha antes de soltar.', { lugar: 'vale', rajada: 2 }),
  f('Por todo lado', 'tarde', 1.1, 0.7, 0, [['comum', 1, 0, 0.18], ['voador', 8, 1, 0.08], ['rapido', 16, 2, 0.03], ['comum', 23, 1, 0.15], ['blindado', 31, 0, 0.18], ['voador', 42, 2, 0.03], ['comum', 49, 2, 0.12], ['rapido', 58, 0, 0], ['voador', 66, 1, 0], ['comum', 73, 1, 0.1]], 'Tem gente no chão e no céu. Escolha quem está mais perto da vila.', { lugar: 'vale', rajada: 0.5 }),
  f('O Trambolhão', 'por', 0.6, 0.2, 0, [['comum', 1, 0, 0.2], ['chefe', 8, 1, 0.3], ['voador', 26, 2, 0.08], ['comum', 44, 0, 0.15], ['rapido', 62, 2, 0.02], ['voador', 80, 0, 0]], 'Ele é enorme! Quando levantar a tampa de panela, acerte a luz vermelha.', { lugar: 'vale', vidaChefe: 10 }),
  // Nevasca à noite
  f('Noite estrelada', 'noite', 0, 0.2, 0, [['comum', 1, 1, 0.26], ['comum', 10, 0, 0.24], ['rapido', 20, 2, 0.05], ['blindado', 29, 1, 0.22], ['comum', 41, 2, 0.18], ['comum', 49, 0, 0.15]], 'No escuro, as luzes vermelhas mostram onde eles estão.'),
  f('Luzinhas no céu', 'noite', -0.8, 0.3, 0.3, [['voador', 1, 0, 0.15], ['comum', 9, 1, 0.2], ['voador', 18, 2, 0.1], ['voador', 26, 1, 0.08], ['comum', 35, 0, 0.18], ['rapido', 44, 2, 0], ['voador', 52, 0, 0.02], ['voador', 58, 2, 0]], 'Nem toda luz no céu é estrela!'),
  f('Nevasca', 'noite', 1.4, 0.8, 1.6, [['comum', 1, 2, 0.2], ['blindado', 10, 0, 0.2], ['comum', 22, 1, 0.18], ['rapido', 31, 1, 0.02], ['voador', 39, 2, 0.05], ['comum', 47, 0, 0.13], ['blindado', 56, 2, 0.15], ['comum', 68, 1, 0.1]], 'Neva muito, e o vento sopra forte.', { rajada: 0.7 }),
  f('O lago à noite', 'noite', 0, 1.15, 0.4, [['comum', 1, 1, 0.18], ['voador', 9, 0, 0.08], ['rapido', 17, 2, 0], ['comum', 24, 0, 0.15], ['blindado', 32, 1, 0.16], ['voador', 44, 2, 0.02], ['comum', 51, 2, 0.12], ['comum', 60, 1, 0.1], ['voador', 68, 0, 0]], 'Neblina e escuro. Confie nas luzes vermelhas.', { lugar: 'vale', rajada: 1 }),
  f('Tempestade branca', 'noite', -1.5, 0.9, 1.6, [['comum', 1, 0, 0.16], ['voador', 7, 1, 0.05], ['rapido', 14, 2, 0], ['blindado', 21, 0, 0.16], ['comum', 32, 1, 0.12], ['voador', 39, 2, 0], ['voador', 46, 0, 0], ['comum', 53, 2, 0.1], ['blindado', 61, 1, 0.12], ['rapido', 73, 0, 0], ['comum', 80, 1, 0.08]], 'A maior turma até agora. Não pare de lançar!', { rajada: 0.9 }),
  f('A volta do Trambolhão', 'noite', 0.5, 0.6, 1.1, [['voador', 1, 0, 0.1], ['chefe', 7, 2, 0.26], ['comum', 22, 1, 0.14], ['rapido', 38, 0, 0], ['voador', 52, 1, 0], ['blindado', 66, 0, 0.15], ['voador', 84, 2, 0], ['comum', 96, 1, 0.1]], 'Ele voltou, mais teimoso. É a última noite: proteja a vila!', { lugar: 'vale', rajada: 0.9, vidaChefe: 14 }),
];
export const CAPITULOS = [{ nome: '🏔️ Serra nevada', de: 0, ate: 8 }, { nome: '🌫️ Vale da Neblina', de: 8, ate: 14 }, { nome: '🌙 Nevasca à noite', de: 14, ate: 20 }];

// ---------- A oficina: melhorias compradas com moedas ----------
export const MELHORIAS = [
  { id: 'rapido', icone: '⚡', nome: 'Lançador ligeiro', precos: [90, 180], textos: ['Fica pronto em 1,1 s, e não em 1,4 s.', 'Fica pronto em 0,85 s.'] },
  { id: 'firme', icone: '🧤', nome: 'Mão firme', precos: [70, 140], textos: ['A mira balança menos, e o fôlego dura mais.', 'A mira quase não balança, e o fôlego dura o dobro.'] },
  { id: 'bolona', icone: '❄️', nome: 'Bolona de neve', precos: [120, 220], textos: ['Bola maior: fica mais fácil acertar.', 'Bola maior ainda.'] },
  { id: 'gerador', icone: '🔋', nome: 'Gerador da vila', precos: [200], textos: ['A primeira luz apagada em cada fase acende de novo.'] },
];
export const efeitos = (m = {}) => ({ recarga: [1.4, 1.1, 0.85][m.rapido ?? 0], raio: [0.95, 1.25, 1.55][m.bolona ?? 0], balanco: [1, 0.65, 0.4][m.firme ?? 0], folego: [4.5, 6.5, 9][m.firme ?? 0], gerador: m.gerador ? 1 : 0 });

// ---------- A partida ----------
export const BOLA = { vel: 240, peso: 8 }; export const SOM = 340; // o som anda 340 m por segundo
export function criarPartida(k, melhorias = {}) {
  const F = FASES[k]; usarLugar(F.lugar); const P = efeitos(melhorias); return { k, F, P, vento: F.vento, reserva: P.gerador, volta: null, t: 0, luzes: LUZES.map(() => true), robos: F.lista.map((q, id) => ({ id, ...q, T: TIPOS[q.tipo], estado: 'espera', s: q.ini * (CAMINHOS[q.caminho].length - 1), vida: q.tipo === 'chefe' ? F.vidaChefe : TIPOS[q.tipo].vida, voo: TIPOS[q.tipo].voo ?? 0, guarda: false, x: 0, y: 0, z: 0, rumo: 0, vx: 0, vz: 0, passo: 0, para: 0, falta: 24 + id * 7, susto: 0, desde: 0 })), bolas: [], carga: 0, tiros: 0, acertos: 0, naLuz: 0, fim: null, eventos: [], nb: 0 };
}
const alvoDaLuz = (E, r) => { let m = -1; let d = 1e9; E.luzes.forEach((v, i) => { const q = Math.hypot(LUZES[i].x - r.x, LUZES[i].z - r.z); if (v && q < d) { d = q; m = i; } }); return m; };
function andarRobo(E, r, dt) {
  if (r.estado === 'espera') { if (E.t < r.t) return; r.estado = 'anda'; [r.x, r.z] = noCaminho(r.caminho, r.s); r.y = r.T.voo ? chaoSuave(r.x, r.z) + r.voo : altura(r.x, r.z); const [a, b] = noCaminho(r.caminho, r.s + 3); r.vx = ((a - r.x) / 3) * r.T.vel; r.vz = ((b - r.z) / 3) * r.T.vel; r.rumo = Math.atan2(r.vx, r.vz); E.eventos.push({ tipo: 'chegou', r }); }
  if (r.estado === 'dorme') { const c = altura(r.x, r.z); if (r.y > c + 0.05) { r.y = Math.max(c, r.y - 7.5 * dt); return; } r.desde += dt; return; } // quem voava desce de paraquedas
  r.susto = Math.max(0, r.susto - dt); const x0 = r.x; const z0 = r.z; if (r.tipo === 'chefe') { const g = r.susto <= 0 && (E.t - r.t) % 8.5 > 5; if (g && !r.guarda) E.eventos.push({ tipo: 'guarda', r }); r.guarda = g; }
  if (r.estado === 'anda') {
    if (r.para > 0) r.para -= dt; else if (r.susto <= 0) {
      r.s += r.T.vel * dt; r.passo += r.T.vel * dt;
      if (r.tipo !== 'rapido' && !r.T.voo && (r.falta -= r.T.vel * dt) < 0) { r.para = 1.8; r.falta = 38 + (r.id % 3) * 9; }
    }
    [r.x, r.z] = noCaminho(r.caminho, r.s);
    if (r.tipo === 'rapido' || r.T.voo) { const [a, b] = noCaminho(r.caminho, r.s + 2); const q = Math.hypot(a - r.x, b - r.z) || 1; const o = Math.sin(r.s * (r.T.voo ? 0.04 : 0.075)) * (r.T.voo ? 5 : 4) * Math.min(1, (CAMINHOS[r.caminho].length - r.s) / 20); const dx = (a - r.x) / q; const dz = (b - r.z) / q; r.x -= dz * o; r.z += dx * o; }
    if (r.s >= CAMINHOS[r.caminho].length - 2) r.estado = 'vila';
  } else if (r.estado === 'vila') {
    const i = alvoDaLuz(E, r); if (i < 0) return; const L = LUZES[i]; const d = Math.hypot(L.x - r.x, L.z - r.z);
    if (r.T.voo) r.voo += (Math.max(6.2, Math.min(15, 6.2 + (d - 4) * 0.45)) - r.voo) * Math.min(1, dt * 2); const perto_ = r.tipo === 'chefe' ? 5 : 2.6;
    if (d > perto_) { const v = r.T.vel * 0.8 * dt; r.x += ((L.x - r.x) / d) * v; r.z += ((L.z - r.z) / d) * v; r.passo += v; r.apaga = 0; } else if ((r.apaga = (r.apaga ?? 0) + dt) > 2.4) { E.luzes[i] = false; r.apaga = 0; if (E.reserva) { E.reserva = 0; E.volta = { i, t: 3 }; } E.eventos.push({ tipo: 'apagou', i, r }); }
  }
  r.y = r.T.voo ? chaoSuave(r.x, r.z) + r.voo + Math.sin(E.t * 1.3 + r.id * 2) * 0.6 : altura(r.x, r.z); const k = Math.min(1, dt * 7); r.vx += ((r.x - x0) / dt - r.vx) * k; r.vz += ((r.z - z0) / dt - r.vz) * k; if (Math.hypot(r.vx, r.vz) > 0.4) { const a = Math.atan2(r.vx, r.vz); r.rumo += Math.atan2(Math.sin(a - r.rumo), Math.cos(a - r.rumo)) * Math.min(1, dt * 6); }
}
export const ativo = (r) => r.estado === 'anda' || r.estado === 'vila';
// A luz vermelha fica no alto, na frente da cabeça.
export const luzDo = (r) => { const d = r.T.voo ? 1.3 : r.T.alto * 0.12; return { x: r.x + Math.sin(r.rumo) * d, y: r.y + r.T.alto * (r.T.voo ? 0.42 : 0.9), z: r.z + Math.cos(r.rumo) * d }; };
export function atirar(E, dir) {
  if (E.carga > 0 || E.fim) return false; const l = Math.hypot(dir.x, dir.y, dir.z); const v = BOLA.vel / l; E.carga = E.P.recarga; E.tiros++;
  E.bolas.push({ id: E.nb++, x: OLHO.x, y: OLHO.y - 0.15, z: OLHO.z, vx: dir.x * v, vy: dir.y * v, vz: dir.z * v, t: 0 }); return true;
}
// ponto do trecho a→b mais perto de p
function perto(a, b, p) { const dx = b.x - a.x; const dy = b.y - a.y; const dz = b.z - a.z; const t = limitar(((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1); return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y, a.z + dz * t - p.z); }
function voar(E, b, dt) {
  const n = Math.max(1, Math.ceil(dt / (1 / 120))); const h = dt / n;
  for (let i = 0; i < n; i++) {
    const a = { x: b.x, y: b.y, z: b.z }; b.vy -= BOLA.peso * h; b.vx += E.vento * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.t += h;
    for (const r of E.robos) {
      if (!ativo(r) || Math.hypot(r.x - b.x, r.z - b.z) > 6 + r.T.raio) continue;
      const luz = perto(a, b, luzDo(r)) < (r.T.luzR ?? 1.35) + E.P.raio - 0.95; let corpo = false; for (let q = 0.2; q < 0.95 && !corpo; q += 0.15) corpo = perto(a, b, { x: r.x, y: r.y + r.T.alto * q, z: r.z }) < r.T.raio * (q < 0.35 ? 0.75 : 1) * 0.8 + E.P.raio;
      if (luz || corpo) { acertar(E, r, luz, b); return true; }
    }
    if (b.y < altura(b.x, b.z)) { E.eventos.push({ tipo: 'chao', x: b.x, y: altura(b.x, b.z), z: b.z, d: distancia(b) }); return true; }
    if (b.t > 6) return true;
  }
  return false;
}
export const distancia = (p) => Math.hypot(p.x - OLHO.x, p.y - OLHO.y, p.z - OLHO.z);
function acertar(E, r, luz, b) {
  if (r.guarda && !luz) { E.eventos.push({ tipo: 'escudo', r, luz, x: b.x, y: b.y, z: b.z, d: distancia(b) }); return; } // bateu na tampa de panela
  E.acertos++; if (luz) E.naLuz++; const v0 = r.vida; r.vida = Math.max(0, r.vida - (luz ? (r.tipo === 'chefe' ? 2 : r.vida) : 1)); const ev = { tipo: r.vida > 0 ? 'casca' : 'desligou', r, luz, x: b.x, y: b.y, z: b.z, d: distancia(b) };
  if (r.vida > 0) { r.susto = 1.1; if (r.tipo === 'chefe') { ev.tonto = Math.ceil(r.vida / 4) < Math.ceil(v0 / 4); r.susto = ev.tonto ? 3.5 : 0.7; } } else { r.estado = 'dorme'; r.desde = 0; r.vx = r.vz = 0; } E.eventos.push(ev);
}
export function passo(E, dt) {
  if (E.fim && E.fim.t > 6) return; E.t += dt; E.carga = Math.max(0, E.carga - dt);
  if (E.F.rajada) E.vento = E.F.vento + E.F.rajada * Math.sin(E.t * 0.3) * Math.cos(E.t * 0.11 + 1);
  if (E.volta && (E.volta.t -= dt) <= 0) { const { i } = E.volta; E.volta = null; E.luzes[i] = true; E.eventos.push({ tipo: 'voltou', i }); }
  // ninguém na serra e ainda falta gente: o próximo vem logo
  if (!E.fim && !E.robos.some(ativo)) { const p = E.robos.find((r) => r.estado === 'espera'); if (p && p.t > E.t + 2) { const pula = p.t - E.t - 2; for (const r of E.robos) if (r.estado === 'espera') r.t -= pula; } }
  for (const r of E.robos) andarRobo(E, r, dt); E.bolas = E.bolas.filter((b) => !voar(E, b, dt));
  if (E.fim) { E.fim.t += dt; return; }
  if (!E.luzes.some(Boolean) && !E.volta) E.fim = { ganhou: false, t: 0 }; else if (E.robos.every((r) => r.estado === 'dorme')) E.fim = { ganhou: true, t: 0 };
}
export const acesas = (E) => E.luzes.filter(Boolean).length;
export const mira = (E) => (E.tiros ? Math.min(1, E.acertos / E.tiros) : 0);
export function estrelas(E) { if (!E.fim?.ganhou) return 0; const n = acesas(E); return n === 5 && mira(E) >= 0.5 ? 3 : n >= 4 ? 2 : 1; }

// Onde a bola vai estar. Devolve o ponto e o tempo quando ela chega à distância `d` (na horizontal), ou ao chão.
export function prever(vento, dir, d = null) {
  const l = Math.hypot(dir.x, dir.y, dir.z); const v = BOLA.vel / l; const p = (t) => ({ x: OLHO.x + dir.x * v * t + vento * t * t / 2, y: OLHO.y - 0.15 + dir.y * v * t - BOLA.peso * t * t / 2, z: OLHO.z + dir.z * v * t, t });
  if (d !== null) return p(d / Math.max(20, Math.hypot(dir.x, dir.z) * v)); let t = 0; while (t < 5) { t += 0.03; const q = p(t); if (q.y < altura(q.x, q.z)) return q; } return p(5);
}
// Quanto o robô desce (ou sobe) a ladeira enquanto a bola voa.
const desce = (r, t) => (r.T.voo ? chaoSuave(r.x + r.vx * t, r.z + r.vz * t) - chaoSuave(r.x, r.z) : altura(r.x + r.vx * t, r.z + r.vz * t) - r.y);
const meio = (r) => (r.guarda ? 0.92 : 0.6);
// O círculo da ajuda: já desconta o peso da bola, o vento e o passo do robô mais perto da mira.
export function ajuda(E, dir) {
  const l = Math.hypot(dir.x, dir.y, dir.z); let m = null; let menor = 0.1;
  for (const r of E.robos) if (ativo(r)) { const dx = r.x - OLHO.x; const dy = r.y + r.T.alto * meio(r) - OLHO.y; const dz = r.z - OLHO.z; const q = Math.hypot(dx, dy, dz); const a = Math.acos(limitar((dx * dir.x + dy * dir.y + dz * dir.z) / (q * l), -1, 1)); if (a < menor) { menor = a; m = r; } }
  if (!m) return { p: prever(E.vento, dir), r: null }; let p = prever(E.vento, dir, Math.hypot(m.x, m.z)); for (let k = 0; k < 3; k++) p = prever(E.vento, dir, Math.hypot(m.x + m.vx * p.t, m.z + m.vz * p.t)); return { p: { x: p.x - m.vx * p.t, y: p.y - desce(m, p.t), z: p.z - m.vz * p.t }, r: m };
}
// A bola que chega em `p` acerta mesmo o robô?
export const vaiAcertar = (r, p) => { if (r.guarda) { const l = luzDo(r); return Math.hypot(p.x - l.x, p.y - l.y) < 2.4; } return Math.hypot(p.x - r.x, (p.z - r.z) * 0.15) < r.T.raio + 0.5 && Math.abs(p.y - r.y - r.T.alto * 0.52) < r.T.alto * 0.5; };
// Direção certa para acertar um robô (usada pelo robô de teste e pela demonstração).
export function mirarEm(E, r, noOlho = false) {
  let t = 1; let d = null; for (let k = 0; k < 8; k++) { const y = noOlho ? luzDo(r).y : r.y + r.T.alto * 0.5; d = { x: r.x + r.vx * t - E.vento * t * t / 2, y: y + desce(r, t) - OLHO.y + 0.15 + BOLA.peso * t * t / 2, z: r.z + r.vz * t }; t = Math.hypot(d.x, d.y, d.z) / BOLA.vel; } return d;
}

// ---------- O que fica guardado ----------
export function normalizarDados(d) { const x = d && typeof d === 'object' ? d : {}; const n = (v, m = 1e9) => limitar(Math.floor(Number(v)) || 0, 0, m); return { estrelas: FASES.map((_, k) => n(x.estrelas?.[k], 3)), robos: n(x.robos), naLuz: n(x.naLuz), ajuda: x.ajuda !== false, melhorias: Object.fromEntries(MELHORIAS.map((m) => [m.id, n(x.melhorias?.[m.id], m.precos.length)])) }; }
export function mesclarDados(a, b) { const x = normalizarDados(a); const y = normalizarDados(b); return { ...x, estrelas: x.estrelas.map((v, k) => Math.max(v, y.estrelas[k])), robos: Math.max(x.robos, y.robos), naLuz: Math.max(x.naLuz, y.naLuz), melhorias: Object.fromEntries(MELHORIAS.map((m) => [m.id, Math.max(x.melhorias[m.id], y.melhorias[m.id])])) }; }
export const precoDe = (d, id) => MELHORIAS.find((m) => m.id === id)?.precos[d.melhorias[id]] ?? null; // null: já está no máximo
export function comprar(d, id, moedas) { const p = precoDe(d, id); if (p === null || moedas < p) return 0; d.melhorias[id]++; return p; }
export const liberada = (d, k) => k === 0 || d.estrelas[k - 1] > 0;
export function fechar(d, E) { const e = estrelas(E); const novas = Math.max(0, e - d.estrelas[E.k]); const chefe = e && E.F.vidaChefe && !d.estrelas[E.k] ? 20 : 0; const semAjuda = e && !d.ajuda ? 5 : 0; d.estrelas[E.k] = Math.max(d.estrelas[E.k], e); d.robos += E.robos.filter((r) => r.estado === 'dorme').length; d.naLuz += E.naLuz; return { estrelas: e, novas, semAjuda, chefe, moedas: e ? 4 + novas * 6 + semAjuda + chefe : 0 }; }

// ---------- O que o vigia fala no rádio ----------
export const FALAS = {
  comeco: ['Guardião, os robôs estão descendo a serra! Não deixe apagarem as luzes da vila.', 'Atenção no mirante! Tem robô descendo a serra.', 'Guardião, eles voltaram! Prepare as bolas de neve.'],
  acerto: ['Boa! Esse virou boneco de neve.', 'Acertou em cheio!', 'Belo lançamento, guardião!', 'Menos um robô na serra.'],
  luz: ['Bem na luz vermelha! Que pontaria!', 'Na luz! Desligou na hora.'],
  casca: ['Esse é casca-dura! Acerte mais uma vez.'], rapido: ['Olha o Ligeirinho! Esse corre em zigue-zague.'], blindado: ['Vem aí um Casca-dura. São dois acertos, ou um na luz vermelha.'],
  voador: ['Tem um Zumbidinho no ar! Olhe para cima.'], chefe: ['Que passos são esses? É o Trambolhão! Ele é enorme!'],
  guarda: ['Ele levantou a tampa de panela! Acerte a luz vermelha.', 'Olha a tampa! Mire na luz.'], escudo: ['Bateu na tampa! Só a luz vermelha vale agora.'], tonto: ['Ele ficou tonto! Aproveite!', 'Balançou! Continue lançando!'], chefeFim: ['O Trambolhão virou o maior boneco de neve da serra!'],
  rajada: ['O vento está mudando toda hora. Fique de olho na setinha.'], noite: ['Está escuro, guardião. Procure as luzes vermelhas.'], voltou: ['O gerador acendeu a luz de novo!'],
  apagou: ['Apagaram uma luz! Cuidado com quem está perto da vila.', 'Mais uma luz apagada, guardião!'], ultima: ['Só falta uma luz acesa! Proteja a vila!'],
  erro: ['Passou perto! Mire um pouco mais na frente.', 'Quase! Olhe para que lado o vento sopra.'],
  venceu: ['A vila está a salvo! Bom trabalho, guardião.', 'Todos os robôs viraram boneco de neve! A vila agradece.'], perdeu: ['Ficou tudo escuro na vila. Vamos acender as luzes e tentar de novo!'],
};
