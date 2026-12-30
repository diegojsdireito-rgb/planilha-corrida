// Squishy de Cera: a parte sem tela do jogo. Formatos dos squishies (polígonos em coordenadas
// de 1 unidade), cores de cera, camadas, como a casca racha em placas, pontuação, encomendas,
// loja e o que fica guardado em prefs.cera. Tudo puro: nada aqui mexe em tela nem em localStorage.

export const MAX_CAMADAS = 8;
export const MAX_ESTANTE = 30;

// ---------- Squishies ----------
// Cada formato é a união de figuras simples (elipses e polígonos). O contorno sai de "raios"
// disparados do centro: em cada ângulo vale o ponto mais longe que ainda está dentro da união.
const E = (cx, cy, rx, ry = rx) => ({ tipo: 'elipse', cx, cy, rx, ry });
const P = (...pts) => ({ tipo: 'poli', pts });

export const SQUISHIES = [
  { id: 'pao', nome: 'Pãozinho', preco: 0, cor: '#f6c98b', cor2: '#d9924a', figuras: [E(0, -0.05, 0.95, 0.72), P([-0.98, 0.1], [0.98, 0.1], [0.92, 0.55], [-0.92, 0.55])] },
  { id: 'gato', nome: 'Gatinho', preco: 0, cor: '#ffd9e6', cor2: '#f29bbb', figuras: [E(0, 0.1, 0.9, 0.78), P([-0.86, -0.12], [-0.66, -1.0], [-0.18, -0.6]), P([0.86, -0.12], [0.66, -1.0], [0.18, -0.6])] },
  { id: 'morango', nome: 'Morango', preco: 0, cor: '#ff6b7f', cor2: '#d63350', figuras: [E(0, -0.12, 0.9, 0.72), P([-0.86, -0.05], [0.86, -0.05], [0.1, 1.0], [-0.1, 1.0])] },
  { id: 'nuvem', nome: 'Nuvem', preco: 0, cor: '#eaf4ff', cor2: '#b9d3f2', figuras: [E(-0.56, 0.16, 0.48, 0.44), E(0, -0.12, 0.6, 0.58), E(0.56, 0.14, 0.48, 0.44), E(-0.25, 0.3, 0.55, 0.36), E(0.28, 0.3, 0.55, 0.36)] },
  { id: 'urso', nome: 'Ursinho', preco: 60, cor: '#d9a074', cor2: '#a8683e', figuras: [E(0, 0.1, 0.88, 0.8), E(-0.62, -0.6, 0.3), E(0.62, -0.6, 0.3)] },
  { id: 'sorvete', nome: 'Sorvete', preco: 80, cor: '#ffb3d1', cor2: '#e57aa8', figuras: [E(0, -0.28, 0.86, 0.66), P([-0.62, 0.12], [0.62, 0.12], [0.06, 1.1], [-0.06, 1.1])] },
  { id: 'coracao', nome: 'Coração', preco: 80, cor: '#ff8fb8', cor2: '#e0457d', pontos: coracaoPts() },
  { id: 'donut', nome: 'Rosquinha', preco: 100, cor: '#f1c27d', cor2: '#c98a42', figuras: [E(0, 0, 1, 0.84)] },
  { id: 'abacate', nome: 'Abacate', preco: 120, cor: '#b9e07a', cor2: '#5c9b3a', figuras: [E(0, 0.22, 0.78, 0.74), E(0, -0.4, 0.5, 0.56)] },
  { id: 'coelho', nome: 'Coelhinho', preco: 150, cor: '#f8f3ff', cor2: '#cbbbe6', figuras: [E(0, 0.28, 0.86, 0.7), E(-0.36, -0.62, 0.2, 0.48), E(0.36, -0.62, 0.2, 0.48)] },
];
export const squishyPorId = (id) => SQUISHIES.find((s) => s.id === id) ?? SQUISHIES[0];

function coracaoPts() {
  const pts = [];
  for (let k = 0; k < 120; k++) {
    const t = (k / 120) * Math.PI * 2;
    pts.push([16 * Math.sin(t) ** 3 / 17, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17]);
  }
  return pts;
}

// distância do centro até a saída do raio (dx, dy) numa figura; 0 se não cruza
function saidaDoRaio(f, dx, dy) {
  if (f.tipo === 'elipse') {
    const a = (dx * dx) / (f.rx * f.rx) + (dy * dy) / (f.ry * f.ry);
    const b = -2 * ((dx * f.cx) / (f.rx * f.rx) + (dy * f.cy) / (f.ry * f.ry));
    const c = (f.cx * f.cx) / (f.rx * f.rx) + (f.cy * f.cy) / (f.ry * f.ry) - 1;
    const d = b * b - 4 * a * c;
    if (d < 0) return 0;
    return Math.max(0, (-b + Math.sqrt(d)) / (2 * a));
  }
  let melhor = 0;
  const p = f.pts;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i]; const [x2, y2] = p[(i + 1) % p.length];
    const ex = x2 - x1; const ey = y2 - y1;
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = (x1 * ey - y1 * ex) / den;
    const u = (x1 * dy - y1 * dx) / den;
    if (t > 0 && u >= 0 && u <= 1) melhor = Math.max(melhor, t);
  }
  return melhor;
}

const cache = new Map();
// Polígono do contorno (sentido horário na tela), cabendo no quadrado de -1 a 1, e a transformação
// usada para desenhar os detalhes (olhos, sementes) nas coordenadas originais das figuras.
export function forma(id, n = 144) {
  const chave = `${id}:${n}`;
  if (cache.has(chave)) return cache.get(chave);
  const s = squishyPorId(id);
  let pts;
  if (s.pontos) pts = s.pontos.map((p) => [...p]);
  else {
    let r = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const dx = Math.cos(a); const dy = Math.sin(a);
      r.push(Math.max(...s.figuras.map((f) => saidaDoRaio(f, dx, dy))));
    }
    // arredonda as emendas entre as figuras (orelhas, casquinha): fica mais fofo
    for (let passo = 0; passo < 2; passo++) r = r.map((v, k) => (r[(k + n - 1) % n] + 2 * v + r[(k + 1) % n]) / 4);
    pts = r.map((v, k) => { const a = (k / n) * Math.PI * 2; return [Math.cos(a) * v, Math.sin(a) * v]; });
  }
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2; const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const esc = 1 / Math.max((Math.max(...xs) - Math.min(...xs)) / 2, (Math.max(...ys) - Math.min(...ys)) / 2);
  const f = { id, pts: pts.map(([x, y]) => [(x - cx) * esc, (y - cy) * esc]), escala: esc, desloc: [-cx, -cy] };
  f.caixa = caixaDe(f.pts);
  cache.set(chave, f);
  return f;
}

export function caixaDe(pts) {
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1 };
}

export function dentroDoPoligono(pts, x, y) {
  let dentro = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]; const [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

export function area(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i]; const [x2, y2] = pts[(i + 1) % pts.length]; s += x1 * y2 - x2 * y1; }
  return Math.abs(s) / 2;
}

export function centroide(pts) {
  let sx = 0; let sy = 0;
  for (const [x, y] of pts) { sx += x; sy += y; }
  return [sx / pts.length, sy / pts.length];
}

// distância de um ponto até o contorno (para saber se ele está dentro da casca engrossada)
export function distanciaAoContorno(pts, x, y) {
  let m = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i]; const [x2, y2] = pts[(i + 1) % pts.length];
    const ex = x2 - x1; const ey = y2 - y1;
    const t = Math.max(0, Math.min(1, ((x - x1) * ex + (y - y1) * ey) / (ex * ex + ey * ey || 1)));
    m = Math.min(m, Math.hypot(x - (x1 + t * ex), y - (y1 + t * ey)));
  }
  return m;
}

// ---------- Ceras ----------
export const CERAS = [
  { id: 'rosa', nome: 'Rosa', cor: '#ff8fbd', preco: 0 },
  { id: 'branca', nome: 'Branca', cor: '#fbf6ee', preco: 0 },
  { id: 'vermelha', nome: 'Vermelha', cor: '#ee3b4b', preco: 0 },
  { id: 'laranja', nome: 'Laranja', cor: '#ff9a3c', preco: 0 },
  { id: 'amarela', nome: 'Amarela', cor: '#ffd84a', preco: 0 },
  { id: 'verde', nome: 'Verde', cor: '#5fd38a', preco: 0 },
  { id: 'azul', nome: 'Azul', cor: '#4aa8ff', preco: 0 },
  { id: 'roxa', nome: 'Roxa', cor: '#a477f2', preco: 0 },
  { id: 'menta', nome: 'Menta', cor: '#9ff0d6', preco: 40 },
  { id: 'chocolate', nome: 'Chocolate', cor: '#8a5a3c', preco: 40 },
  { id: 'preta', nome: 'Preta', cor: '#2f2b3a', preco: 40 },
  { id: 'dourada', nome: 'Glitter dourado', cor: '#f0bf3c', efeito: 'glitter', preco: 80 },
  { id: 'prata', nome: 'Glitter prata', cor: '#c9d2e0', efeito: 'glitter', preco: 80 },
  { id: 'perola', nome: 'Perolada', cor: '#f4ecf7', efeito: 'perola', preco: 90 },
  { id: 'neon-rosa', nome: 'Neon rosa', cor: '#ff2fa8', efeito: 'neon', preco: 100 },
  { id: 'neon-verde', nome: 'Neon verde', cor: '#59ff4f', efeito: 'neon', preco: 100 },
  { id: 'brilha', nome: 'Brilha no escuro', cor: '#dfffb8', efeito: 'brilha', preco: 120 },
  { id: 'arcoiris', nome: 'Arco-íris', cor: '#ff7ad1', efeito: 'arcoiris', preco: 150 },
];
export const ceraPorId = (id) => CERAS.find((c) => c.id === id) ?? CERAS[0];
// ordem das cores do arco-íris, para o combo
const ORDEM_ARCOIRIS = ['vermelha', 'laranja', 'amarela', 'verde', 'azul', 'roxa'];

// ---------- Camadas ----------
// Uma camada é { c: cera, e: espessura (fração do raio), m: 'p' | 'g', ... }.
// m 'p' (meio-plano): o squishy entrou na cera inclinado de a graus; cobre os pontos q com
//   q·(sen a, cos a) >= h (h em unidades do formato).
// m 'g' (girando): cobre o que está a mais de r do centro (uma borda em volta).
// gt: os pingos que endureceram, [índice do ponto do contorno, comprimento].
export const ESPESSURA_MIN = 0.018;
export const ESPESSURA_MAX = 0.06;
export function espessuraDoTempo(ms) {
  const t = Math.max(0, Math.min(1, ms / 1800));
  return +(ESPESSURA_MIN + (ESPESSURA_MAX - ESPESSURA_MIN) * Math.sqrt(t)).toFixed(4);
}

export function direcao(a) {
  const r = (a * Math.PI) / 180;
  return [Math.sin(r), Math.cos(r)];
}

// quanto do formato fica para baixo (maior) e para cima (menor) na direção d
export function extensao(f, d) {
  let M = -Infinity; let m = Infinity;
  for (const [x, y] of f.pts) { const v = x * d[0] + y * d[1]; M = Math.max(M, v); m = Math.min(m, v); }
  return { M, m };
}

export function cobre(camada, x, y) {
  if (camada.m === 'g') return Math.hypot(x, y) >= (camada.r ?? 0);
  const d = direcao(camada.a ?? 0);
  return x * d[0] + y * d[1] >= (camada.h ?? -9);
}

// fração do formato coberta na direção do mergulho (1 = inteiro)
export function fracaoCoberta(f, camada) {
  if (camada.m === 'g') {
    const r = camada.r ?? 0;
    if (r <= 0.02) return 1;
    let dentro = 0; let total = 0;
    for (let y = -1; y <= 1; y += 0.08) for (let x = -1; x <= 1; x += 0.08) {
      if (!dentroDoPoligono(f.pts, x, y)) continue;
      total++; if (Math.hypot(x, y) >= r) dentro++;
    }
    return total ? dentro / total : 1;
  }
  const { M, m } = extensao(f, direcao(camada.a ?? 0));
  return Math.max(0, Math.min(1, (M - (camada.h ?? -9)) / (M - m)));
}

// 'inteiro', 'metade' (de pé, só a parte de baixo), 'lado' (inclinado ou deitado), 'borda' (girando)
// ou 'pontinha' (molhou muito pouco)
export function modoDaCamada(f, camada) {
  const fr = fracaoCoberta(f, camada);
  if (fr >= 0.97) return 'inteiro';
  if (camada.m === 'g') return fr >= 0.2 ? 'borda' : 'pontinha';
  if (fr < 0.22) return 'pontinha';
  return (camada.a ?? 0) === 0 ? 'metade' : 'lado';
}
export const NOMES_MODO = { inteiro: 'inteiro', metade: 'só a metade de baixo', lado: 'de lado', borda: 'girando (só a borda)', pontinha: 'só a pontinha' };

export function novaCriacao(squishy) {
  return { s: squishyPorId(squishy).id, camadas: [] };
}

export function mergulhar(criacao, camada) {
  if (criacao.camadas.length >= MAX_CAMADAS) return criacao;
  const c = { c: ceraPorId(camada.c).id, e: Math.max(ESPESSURA_MIN, Math.min(ESPESSURA_MAX, camada.e ?? ESPESSURA_MIN)), m: camada.m === 'g' ? 'g' : 'p' };
  if (c.m === 'g') c.r = +Math.max(0, camada.r ?? 0).toFixed(3);
  else { c.a = [0, 45, 90].includes(camada.a) ? camada.a : 0; c.h = +(camada.h ?? -9).toFixed(3); }
  if (Array.isArray(camada.gt)) c.gt = camada.gt.slice(0, 8).map(([i, l]) => [Math.round(i), +(+l).toFixed(3)]);
  return { ...criacao, camadas: [...criacao.camadas, c] };
}

export const desfazer = (criacao) => ({ ...criacao, camadas: criacao.camadas.slice(0, -1) });
export const espessuraTotal = (camadas) => camadas.reduce((t, c) => t + c.e, 0);

// Pingos: os pontos do contorno que ficam mais para baixo na direção do mergulho.
export function pontosDePingo(f, a, qtd, rng = Math.random) {
  const d = direcao(a);
  const vals = f.pts.map(([x, y], i) => ({ i, v: x * d[0] + y * d[1] }));
  const max = Math.max(...vals.map((p) => p.v));
  const baixo = vals.filter((p) => p.v >= max - 0.22);
  const usados = new Set();
  const r = [];
  for (let k = 0; k < qtd * 4 && r.length < qtd; k++) {
    const p = baixo[Math.floor(rng() * baixo.length)];
    if ([...usados].some((u) => Math.abs(u - p.i) < 4)) continue;
    usados.add(p.i);
    r.push(p.i);
  }
  return r.sort((x, y) => x - y);
}

// ---------- A casca racha em placas ----------
// Diagrama de Voronoi simples: cada semente fica com a região mais perto dela, recortada da caixa.
// Cada aresta guarda o vizinho que a criou (-1 = borda da caixa), para saber quem encosta em quem.
function cortar(poli, nx, ny, c, viz) {
  // mantém nx*x + ny*y <= c
  const r = [];
  for (let i = 0; i < poli.length; i++) {
    const a = poli[i]; const b = poli[(i + 1) % poli.length];
    const da = nx * a.x + ny * a.y - c; const db = nx * b.x + ny * b.y - c;
    if (da <= 0) r.push(a);
    if ((da <= 0) !== (db <= 0)) {
      const t = da / (da - db);
      // a aresta que sai do ponto de corte: se entramos na região, é a aresta original de a->b; se saímos, é a nova aresta (viz)
      r.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, v: da <= 0 ? viz : a.v });
    }
  }
  return r;
}

export function voronoi(sementes, caixa) {
  return sementes.map(([sx, sy], i) => {
    let poli = [
      { x: caixa.x0, y: caixa.y0, v: -1 }, { x: caixa.x1, y: caixa.y0, v: -1 },
      { x: caixa.x1, y: caixa.y1, v: -1 }, { x: caixa.x0, y: caixa.y1, v: -1 },
    ];
    for (let j = 0; j < sementes.length && poli.length; j++) {
      if (j === i) continue;
      const [tx, ty] = sementes[j];
      const nx = tx - sx; const ny = ty - sy;
      const c = (tx * tx + ty * ty - sx * sx - sy * sy) / 2;
      poli = cortar(poli, nx, ny, c, j);
    }
    // o ponto k começa a aresta k -> k+1, que pertence ao vizinho v
    const pts = poli.map((p) => [p.x, p.y]);
    const arestas = poli.map((p) => p.v);
    return { pts, arestas, vizinhos: [...new Set(arestas.filter((v) => v >= 0))] };
  });
}

// Sementes espalhadas numa grade torta: placas de tamanhos parecidos, cada vez diferentes.
export function sementes(caixa, qtd, rng = Math.random) {
  const w = caixa.x1 - caixa.x0; const h = caixa.y1 - caixa.y0;
  const col = Math.max(2, Math.round(Math.sqrt((qtd * w) / h)));
  const lin = Math.max(2, Math.round(qtd / col));
  const r = [];
  for (let j = 0; j < lin; j++) for (let i = 0; i < col; i++) {
    r.push([caixa.x0 + ((i + 0.15 + rng() * 0.7) / col) * w, caixa.y0 + ((j + 0.15 + rng() * 0.7) / lin) * h]);
  }
  return r;
}

// Peso de cada placa: quanto dela cai dentro da casca (amostrando pontos numa grade).
export function pesosDasPlacas(placas, dentro, caixa, passo = 0.04) {
  const pesos = placas.map(() => 0);
  for (let y = caixa.y0 + passo / 2; y < caixa.y1; y += passo) {
    for (let x = caixa.x0 + passo / 2; x < caixa.x1; x += passo) {
      if (!dentro(x, y)) continue;
      for (let k = 0; k < placas.length; k++) if (dentroDoPoligono(placas[k].pts, x, y)) { pesos[k]++; break; }
    }
  }
  const total = pesos.reduce((t, n) => t + n, 0) || 1;
  return pesos.map((n) => n / total);
}

// Grupos de placas rachadas que se tocam: cada grupo sai inteiro, como uma lasca só.
export function gruposLigados(placas, ids) {
  const resto = new Set(ids);
  const grupos = [];
  while (resto.size) {
    const [ini] = resto;
    resto.delete(ini);
    const g = [ini]; const fila = [ini];
    while (fila.length) {
      const k = fila.pop();
      for (const v of placas[k].vizinhos) if (resto.has(v)) { resto.delete(v); g.push(v); fila.push(v); }
    }
    grupos.push(g.sort((a, b) => a - b));
  }
  return grupos;
}

// ---------- Pontuação ----------
// resultado: { camadas: [...], lascas, maior (fração da casca na maior lasca), descascado (0..1) }
export function pontuar({ camadas = [], lascas = 0, maior = 0, descascado = 0 }) {
  const itens = [];
  const n = camadas.length;
  const cores = new Set(camadas.map((c) => c.c));
  itens.push({ id: 'camadas', nome: `${n} ${n === 1 ? 'camada' : 'camadas'}`, pontos: 35 * n });
  if (cores.size > 1) itens.push({ id: 'cores', nome: `${cores.size} cores diferentes`, pontos: 15 * cores.size });
  const grossura = Math.round(espessuraTotal(camadas) * 400);
  if (grossura) itens.push({ id: 'grossura', nome: 'Casca caprichada', pontos: grossura });
  const ls = Math.min(40, lascas);
  if (ls) itens.push({ id: 'lascas', nome: `${lascas} ${lascas === 1 ? 'lasca' : 'lascas'}`, pontos: 8 * ls });
  if (maior >= 0.2) itens.push({ id: 'perfeita', nome: 'Descascada perfeita!', pontos: 150 });
  else if (maior >= 0.1) itens.push({ id: 'lascona', nome: 'Lascona!', pontos: 50 });
  if (descascado > 0) itens.push({ id: 'limpo', nome: `Descascou ${Math.round(descascado * 100)}%`, pontos: Math.round(descascado * 100) });
  for (const c of combos(camadas)) itens.push(c);
  const total = itens.reduce((t, i) => t + i.pontos, 0);
  return { total, itens, estrelas: estrelasLivre(total) };
}

export function combos(camadas) {
  const r = [];
  const ids = camadas.map((c) => c.c);
  // arco-íris: pelo menos 4 cores do arco-íris em ordem (de dentro para fora, ou ao contrário)
  const seq = ids.map((id) => ORDEM_ARCOIRIS.indexOf(id)).filter((k) => k >= 0);
  const crescente = (s) => { let melhor = 0; const dp = s.map(() => 1); for (let i = 0; i < s.length; i++) { for (let j = 0; j < i; j++) if (s[j] < s[i]) dp[i] = Math.max(dp[i], dp[j] + 1); melhor = Math.max(melhor, dp[i]); } return melhor; };
  if (Math.max(crescente(seq), crescente(seq.map((k) => -k))) >= 4) r.push({ id: 'arcoiris', nome: 'Combo arco-íris!', pontos: 120 });
  if (ids.length >= 5 && new Set(ids).size === ids.length) r.push({ id: 'festa', nome: 'Todas diferentes!', pontos: 80 });
  if (camadas.filter((c) => ceraPorId(c.c).efeito).length >= 2) r.push({ id: 'brilho', nome: 'Cheio de brilho!', pontos: 60 });
  const f = (c) => (c.m === 'g' ? (c.r ?? 0) > 0.02 : (c.h ?? -9) > -0.95);
  let seguidas = 0; let maxSeg = 0;
  for (const c of camadas) { seguidas = f(c) ? seguidas + 1 : 0; maxSeg = Math.max(maxSeg, seguidas); }
  if (maxSeg >= 3) r.push({ id: 'degrade', nome: 'Degradê!', pontos: 60 });
  if (camadas.length >= MAX_CAMADAS) r.push({ id: 'oito', nome: 'Oito camadas!', pontos: 100 });
  return r;
}

export const ESTRELAS_LIVRE = [200, 450, 750];
export const estrelasLivre = (total) => ESTRELAS_LIVRE.filter((p) => total >= p).length;

// ---------- Encomendas ----------
const CLIENTES = [
  ['🐰', 'Coelha Lili'], ['🐻', 'Urso Bento'], ['🦊', 'Raposa Fifi'], ['🐼', 'Panda Pipo'], ['🐨', 'Coala Nina'],
  ['🐸', 'Sapo Zeca'], ['🦄', 'Unicórnio Lua'], ['🐯', 'Tigre Tito'], ['🐷', 'Porquinha Bia'], ['🐹', 'Hamster Gugu'],
  ['🐧', 'Pinguim Popó'], ['🐶', 'Cachorro Max'], ['🐱', 'Gata Mimi'], ['🦁', 'Leão Leo'], ['🐮', 'Vaca Malhada'],
];
export const LUGARES = [
  { id: 'vila', nome: 'Lojinha da Vila', icone: '🏡', cor: ['#ffe3ef', '#ffc2da'] },
  { id: 'feira', nome: 'Feira das Velas', icone: '🎪', cor: ['#e6f1ff', '#bcd8ff'] },
  { id: 'castelo', nome: 'Castelo de Cera', icone: '🏰', cor: ['#efe6ff', '#d2bdff'] },
];
export const TOTAL_FASES = 30;
export const POR_LUGAR = 10;

function rngDe(s) { let x = s >>> 0 || 1; return () => { x = (x * 1103515245 + 12345) >>> 0; return ((x >>> 8) & 0xffff) / 0x10000; }; }

// as três primeiras são fixas, para começar devagar; o resto sai de uma semente
function gerarFases() {
  const fixas = [
    { s: 'pao', pedido: [{ c: 'amarela' }, { c: 'branca' }], desafio: { tipo: 'lascas', alvo: 4 } },
    { s: 'gato', pedido: [{ c: 'azul' }, { c: 'rosa' }], desafio: { tipo: 'lascas', alvo: 5 } },
    { s: 'morango', pedido: [{ c: 'rosa' }, { c: 'branca' }, { c: 'vermelha' }], desafio: { tipo: 'lascas', alvo: 6 } },
  ];
  const basicas = CERAS.filter((c) => !c.preco).map((c) => c.id);
  const comuns = CERAS.filter((c) => !c.efeito).map((c) => c.id);
  const especiais = CERAS.filter((c) => c.efeito).map((c) => c.id);
  const fases = [];
  for (let n = 1; n <= TOTAL_FASES; n++) {
    const rng = rngDe(n * 7919);
    const cliente = CLIENTES[(n - 1) % CLIENTES.length];
    let f;
    if (n <= fixas.length) f = { ...fixas[n - 1] };
    else {
      const qtd = Math.min(MAX_CAMADAS, 2 + Math.floor((n + 1) / 5) + (rng() < 0.3 ? 1 : 0));
      const s = SQUISHIES[Math.floor(rng() * SQUISHIES.length)].id;
      const pool = n < 8 ? basicas : n < 14 ? comuns : [...comuns, ...especiais];
      const pedido = [];
      for (let k = 0; k < qtd; k++) {
        let c;
        do { c = pool[Math.floor(rng() * pool.length)]; } while (pedido.length && pedido[pedido.length - 1].c === c);
        const item = { c };
        // a partir da fase 6, algumas camadas são só de um jeito (nunca a primeira, que cobre tudo)
        if (k > 0 && n >= 6) {
          const sorte = rng();
          const modos = n < 11 ? ['metade'] : n < 16 ? ['metade', 'lado'] : ['metade', 'lado', 'borda'];
          if (sorte < Math.min(0.55, 0.2 + n * 0.015)) item.modo = modos[Math.floor(rng() * modos.length)];
        }
        pedido.push(item);
      }
      // a última camada inteira garante que a casca toda fique fechada
      if (n % 3 !== 0) delete pedido[pedido.length - 1].modo;
      const desafios = [
        { tipo: 'lascas', alvo: 6 + Math.floor(n / 3) },
        { tipo: 'perfeita' },
        { tipo: 'grossa' },
        { tipo: 'pontos', alvo: 0 },
      ];
      const desafio = n < 6 ? desafios[0] : desafios[Math.floor(rng() * desafios.length)];
      f = { s, pedido, desafio };
    }
    f.n = n;
    f.cliente = { icone: cliente[0], nome: cliente[1] };
    f.lugar = LUGARES[Math.floor((n - 1) / POR_LUGAR)].id;
    f.meta = 50 * f.pedido.length + 120;
    if (f.desafio.tipo === 'pontos') f.desafio = { tipo: 'pontos', alvo: f.meta + 150 + 10 * n };
    // as panelas da fase: as cores do pedido e mais uma ou duas para confundir
    const extras = basicas.filter((c) => !f.pedido.some((p) => p.c === c));
    const r2 = rngDe(n * 104729);
    const panelas = [...new Set(f.pedido.map((p) => p.c))];
    for (let k = 0; k < (n < 4 ? 1 : 2) && extras.length; k++) panelas.push(extras.splice(Math.floor(r2() * extras.length), 1)[0]);
    f.panelas = panelas.sort((a, b) => CERAS.findIndex((c) => c.id === a) - CERAS.findIndex((c) => c.id === b));
    fases.push(f);
  }
  return fases;
}
export const FASES = gerarFases();
export const fasePorNumero = (n) => FASES[n - 1];

export function textoDesafio(d) {
  if (d.tipo === 'lascas') return `Solte pelo menos ${d.alvo} lascas`;
  if (d.tipo === 'perfeita') return 'Tire uma lasca bem grande (descascada perfeita)';
  if (d.tipo === 'grossa') return 'Camadas grossas: segure cada mergulho um tempinho na cera';
  return `Faça ${d.alvo} pontos`;
}

export function textoPedido(f) {
  const sq = squishyPorId(f.s).nome.toLowerCase();
  const partes = f.pedido.map((p) => `${ceraPorId(p.c).nome.toLowerCase()}${p.modo ? ` (${NOMES_MODO[p.modo]})` : ''}`);
  const lista = partes.length > 1 ? `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}` : partes[0];
  return `${/^(nuvem|rosquinha)$/.test(sq) ? 'Uma' : 'Um'} ${sq} com ${f.pedido.length} camadas: ${lista}.`;
}

// Confere camada por camada: para cada pedido, 'ok', 'errada' ou 'falta'.
export function conferirPedido(fase, criacao) {
  const fm = forma(fase.s);
  const itens = fase.pedido.map((p, k) => {
    const c = criacao.camadas[k];
    if (!c) return 'falta';
    if (c.c !== p.c) return 'errada';
    const modo = modoDaCamada(fm, c);
    return modo === (p.modo ?? 'inteiro') ? 'ok' : 'errada';
  });
  const sobra = Math.max(0, criacao.camadas.length - fase.pedido.length);
  return { itens, sobra, certo: criacao.s === fase.s && sobra === 0 && itens.every((i) => i === 'ok') };
}

export function cumpriuDesafio(fase, criacao, resultado, pontos) {
  const d = fase.desafio;
  if (d.tipo === 'lascas') return resultado.lascas >= d.alvo;
  if (d.tipo === 'perfeita') return resultado.maior >= 0.2;
  if (d.tipo === 'grossa') return criacao.camadas.length > 0 && criacao.camadas.every((c) => c.e >= 0.04);
  return pontos >= d.alvo;
}

// estrelas: 1 pelo pedido certo, mais 1 pela meta de pontos e mais 1 pelo desafio
export function estrelasDaEncomenda(fase, criacao, resultado) {
  if (!conferirPedido(fase, criacao).certo) return { estrelas: 0, pontos: 0, meta: false, desafio: false };
  const p = pontuar({ camadas: criacao.camadas, ...resultado }).total;
  const meta = p >= fase.meta;
  const desafio = cumpriuDesafio(fase, criacao, resultado, p);
  return { estrelas: 1 + (meta ? 1 : 0) + (desafio ? 1 : 0), pontos: p, meta, desafio };
}

// moedas: na primeira vez, 10 por estrela; jogando de novo, 5 por estrela nova
export function moedasGanhas(antes, depois) {
  if (depois <= antes) return 0;
  return antes === 0 ? depois * 10 : (depois - antes) * 5;
}

// ---------- prefs.cera ----------
const lista = (x, validos) => [...new Set((Array.isArray(x) ? x : []).filter((v) => validos.includes(v)))];
const IDS_SQ = SQUISHIES.map((s) => s.id);
const IDS_CERA = CERAS.map((c) => c.id);

function camadaValida(c) {
  if (!c || typeof c !== 'object' || !IDS_CERA.includes(c.c) || !Number.isFinite(c.e)) return null;
  return mergulhar({ s: 'pao', camadas: [] }, c).camadas[0];
}

export function criacaoValida(x) {
  if (!x || typeof x !== 'object' || !IDS_SQ.includes(x.s) || !Array.isArray(x.camadas)) return null;
  const camadas = x.camadas.map(camadaValida).filter(Boolean).slice(0, MAX_CAMADAS);
  return { s: x.s, camadas };
}

export function normalizarDados(d) {
  const x = d && typeof d === 'object' ? d : {};
  const fases = {};
  for (const [k, v] of Object.entries(x.fases ?? {})) {
    const n = Number(k); const e = Math.round(Number(v));
    if (Number.isInteger(n) && n >= 1 && n <= TOTAL_FASES && e >= 1) fases[n] = Math.min(3, e);
  }
  const estante = (Array.isArray(x.estante) ? x.estante : []).map((e) => {
    const c = criacaoValida(e);
    return c && c.camadas.length ? { ...c, t: Number.isFinite(e.t) ? e.t : 0, p: Number.isFinite(e.p) ? e.p : 0 } : null;
  }).filter(Boolean).slice(-MAX_ESTANTE);
  return {
    squishies: lista(x.squishies, IDS_SQ.filter((id) => squishyPorId(id).preco > 0)),
    ceras: lista(x.ceras, IDS_CERA.filter((id) => ceraPorId(id).preco > 0)),
    fases,
    estante,
    criados: Number.isFinite(x.criados) && x.criados > 0 ? Math.floor(x.criados) : 0,
    recorde: Number.isFinite(x.recorde) && x.recorde > 0 ? Math.floor(x.recorde) : 0,
    ultimo: IDS_SQ.includes(x.ultimo) ? x.ultimo : 'pao',
  };
}

// Junta os dados de uma cópia de segurança com os do aparelho, sem perder nada.
export function mesclarDados(a, b) {
  const x = normalizarDados(a); const y = normalizarDados(b);
  const fases = { ...y.fases };
  for (const [k, v] of Object.entries(x.fases)) fases[k] = Math.max(v, fases[k] ?? 0);
  const vistos = new Set(x.estante.map((e) => `${e.t}|${e.s}`));
  const estante = [...x.estante, ...y.estante.filter((e) => !vistos.has(`${e.t}|${e.s}`))].sort((p, q) => p.t - q.t).slice(-MAX_ESTANTE);
  return {
    squishies: [...new Set([...x.squishies, ...y.squishies])],
    ceras: [...new Set([...x.ceras, ...y.ceras])],
    fases, estante,
    criados: Math.max(x.criados, y.criados),
    recorde: Math.max(x.recorde, y.recorde),
    ultimo: x.ultimo,
  };
}

export const temSquishy = (dados, id) => squishyPorId(id).preco === 0 || normalizarDados(dados).squishies.includes(id);
export const temCera = (dados, id) => ceraPorId(id).preco === 0 || normalizarDados(dados).ceras.includes(id);

// tipo: 'squishy' ou 'cera'
export function comprar(carteira, dados, tipo, id) {
  const item = tipo === 'squishy' ? SQUISHIES.find((s) => s.id === id) : CERAS.find((c) => c.id === id);
  if (!item || !item.preco) return { erro: 'Isso não está à venda.' };
  const d = normalizarDados(dados);
  const lst = tipo === 'squishy' ? d.squishies : d.ceras;
  if (lst.includes(id)) return { erro: 'Você já tem.' };
  const moedas = carteira?.moedas ?? 0;
  if (moedas < item.preco) return { erro: `Faltam ${item.preco - moedas} moedas.` };
  lst.push(id);
  return { carteira: { ...carteira, moedas: moedas - item.preco }, dados: d };
}

export function guardarNaEstante(dados, criacao, pontos = 0, agora = Date.now()) {
  const d = normalizarDados(dados);
  const c = criacaoValida(criacao);
  if (!c || !c.camadas.length) return d;
  d.estante = [...d.estante, { ...c, t: agora, p: pontos }].slice(-MAX_ESTANTE);
  return d;
}

export function apagarDaEstante(dados, t) {
  const d = normalizarDados(dados);
  d.estante = d.estante.filter((e) => e.t !== t);
  return d;
}

export function registrarFase(dados, n, estrelas) {
  const d = normalizarDados(dados);
  const antes = d.fases[n] ?? 0;
  if (estrelas > antes) d.fases[n] = Math.min(3, estrelas);
  return { dados: d, antes, moedas: moedasGanhas(antes, estrelas) };
}

export const faseLiberada = (dados, n) => n === 1 || (normalizarDados(dados).fases[n - 1] ?? 0) >= 1;
export function proximaFase(dados) {
  const d = normalizarDados(dados);
  for (let n = 1; n <= TOTAL_FASES; n++) if (!d.fases[n]) return n;
  return TOTAL_FASES;
}
export const totalEstrelas = (dados) => Object.values(normalizarDados(dados).fases).reduce((t, n) => t + n, 0);
