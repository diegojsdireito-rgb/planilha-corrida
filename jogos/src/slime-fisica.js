// A massa do slime simulada de verdade: um monte de bolinhas ligadas por molas que esticam, cedem
// (a massa "aceita" a forma nova), partem quando puxadas demais e grudam de novo quando os pedaços
// se encostam. Visto de cima, sobre a mesa: o dedo afunda a massa (z) e ela volta devagar.
// Sem DOM: dá para rodar nos testes.

const MAX_LIG = 8; // ligações por bolinha

export function criarMassa({ cap = 260, h = 16, fis, limites } = {}) {
  const m = {
    cap, h, n: 0,
    x: new Float32Array(cap), y: new Float32Array(cap), vx: new Float32Array(cap), vy: new Float32Array(cap),
    z: new Float32Array(cap), zv: new Float32Array(cap), calor: new Float32Array(cap), solto: new Float32Array(cap),
    ax: new Float32Array(cap), ay: new Float32Array(cap), preso: new Uint8Array(cap),
    r: new Float32Array(cap), g: new Float32Array(cap), b: new Float32Array(cap),
    // ligações
    nl: 0, la: new Uint16Array(cap * 4), lb: new Uint16Array(cap * 4), lr: new Float32Array(cap * 4),
    adj: new Int16Array(cap * MAX_LIG), adjN: new Uint8Array(cap),
    fis: { k: 400, visc: 2.5, plast: 0.7, volta: 0.4, rasgo: 2.2, junta: 1, afunda: 0.5, zVolta: 1.5, gruda: 0, ...fis },
    limites: limites ?? { tipo: 'caixa', x0: 0, y0: 0, x1: 400, y1: 400 },
    dedos: new Map(),
    mistura: 0, // quanto as cores se misturam entre vizinhos (na tigela, mexendo)
    atrito: 1, // a massa gruda um pouco na mesa (0 na tigela, onde ela escorre)
    eventos: { rasgos: 0, juntas: 0, quebras: 0 },
    // grade para achar vizinhos
    _cel: null, _ini: null, _ord: null, _gw: 0, _gh: 0, _gx0: 0, _gy0: 0, _cs: 1,
  };
  return m;
}

export function adicionarBolinha(m, x, y, cor = [255, 255, 255], vx = 0, vy = 0) {
  if (m.n >= m.cap) return -1;
  const i = m.n++;
  m.x[i] = x; m.y[i] = y; m.ax[i] = x; m.ay[i] = y; m.vx[i] = vx; m.vy[i] = vy; m.z[i] = 1; m.zv[i] = 0; m.calor[i] = 0; m.solto[i] = 0;
  m.r[i] = cor[0]; m.g[i] = cor[1]; m.b[i] = cor[2]; m.adjN[i] = 0;
  return i;
}

// uma bola de massa em anéis (o contorno sai redondo), já ligada
export function bolaDeMassa(m, cx, cy, raio, cor = [255, 255, 255]) {
  const h = m.h;
  const ini = m.n;
  const aneis = Math.max(0, Math.floor(raio / (h * 0.95)));
  adicionarBolinha(m, cx, cy, cor);
  for (let k = 1; k <= aneis; k++) {
    const r = k * h * 0.95; const q = Math.max(6, Math.round((2 * Math.PI * r) / h));
    const giro = k * 0.37;
    for (let j = 0; j < q; j++) { const a = giro + (j / q) * Math.PI * 2; adicionarBolinha(m, cx + Math.cos(a) * r, cy + Math.sin(a) * r, cor); }
  }
  for (let i = ini; i < m.n; i++) for (let j = i + 1; j < m.n; j++) {
    const d = Math.hypot(m.x[i] - m.x[j], m.y[i] - m.y[j]);
    if (d < h * 1.25) ligar(m, i, j, d);
  }
  return m.n - ini;
}

export function ligados(m, i, j) {
  const o = i * MAX_LIG;
  for (let k = 0; k < m.adjN[i]; k++) if (m.adj[o + k] === j) return true;
  return false;
}

export function ligar(m, i, j, rest) {
  if (i === j || m.adjN[i] >= MAX_LIG || m.adjN[j] >= MAX_LIG || m.nl >= m.la.length || ligados(m, i, j)) return false;
  const k = m.nl++;
  m.la[k] = i; m.lb[k] = j; m.lr[k] = rest;
  m.adj[i * MAX_LIG + m.adjN[i]++] = j;
  m.adj[j * MAX_LIG + m.adjN[j]++] = i;
  return true;
}

function tirarAdj(m, i, j) {
  const o = i * MAX_LIG; const n = m.adjN[i];
  for (let k = 0; k < n; k++) if (m.adj[o + k] === j) { m.adj[o + k] = m.adj[o + n - 1]; m.adjN[i]--; return; }
}

function desligar(m, k) {
  const i = m.la[k]; const j = m.lb[k];
  tirarAdj(m, i, j); tirarAdj(m, j, i);
  const u = --m.nl;
  m.la[k] = m.la[u]; m.lb[k] = m.lb[u]; m.lr[k] = m.lr[u];
}

// grade de vizinhança (ordenação por contagem): bolinhas da célula c ficam em ord[ini[c] .. ini[c+1])
function montarGrade(m, alcance = 1.2) {
  const cs = m.h * Math.max(1.2, alcance);
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (let i = 0; i < m.n; i++) { if (m.x[i] < x0) x0 = m.x[i]; if (m.x[i] > x1) x1 = m.x[i]; if (m.y[i] < y0) y0 = m.y[i]; if (m.y[i] > y1) y1 = m.y[i]; }
  const gw = Math.max(1, Math.min(200, Math.floor((x1 - x0) / cs) + 1)); const gh = Math.max(1, Math.min(200, Math.floor((y1 - y0) / cs) + 1));
  const csx = Math.max(cs, (x1 - x0) / (gw - 0.0001 || 1)); const csy = Math.max(cs, (y1 - y0) / (gh - 0.0001 || 1));
  const tot = gw * gh;
  if (!m._ini || m._ini.length < tot + 1) m._ini = new Int32Array(Math.max(tot + 1, 1024));
  if (!m._cel) { m._cel = new Int32Array(m.cap); m._ord = new Int32Array(m.cap); }
  const ini = m._ini; ini.fill(0, 0, tot + 1);
  for (let i = 0; i < m.n; i++) {
    const cx = Math.min(gw - 1, Math.floor((m.x[i] - x0) / csx)); const cy = Math.min(gh - 1, Math.floor((m.y[i] - y0) / csy));
    const c = cy * gw + cx; m._cel[i] = c; ini[c + 1]++;
  }
  for (let c = 0; c < tot; c++) ini[c + 1] += ini[c];
  const pos = m._pos && m._pos.length >= tot ? m._pos : (m._pos = new Int32Array(Math.max(tot, 1024)));
  for (let c = 0; c < tot; c++) pos[c] = ini[c];
  for (let i = 0; i < m.n; i++) m._ord[pos[m._cel[i]]++] = i;
  m._gw = gw; m._gh = gh;
}

// passa por todos os pares perto (distância < raio), chamando fn(i, j, dx, dy, d)
function paresPerto(m, raio, fn) {
  const gw = m._gw; const gh = m._gh; const ini = m._ini; const ord = m._ord; const r2 = raio * raio;
  for (let c = 0; c < gw * gh; c++) {
    const cx = c % gw; const cy = (c - cx) / gw;
    for (let a = ini[c]; a < ini[c + 1]; a++) {
      const i = ord[a];
      for (let ny = cy; ny <= Math.min(gh - 1, cy + 1); ny++) {
        for (let nx = cx - 1; nx <= Math.min(gw - 1, cx + 1); nx++) {
          if (nx < 0 || (ny === cy && nx < cx)) continue;
          const c2 = ny * gw + nx;
          for (let b = ini[c2]; b < ini[c2 + 1]; b++) {
            const j = ord[b];
            if (c2 === c && j <= i) continue;
            const dx = m.x[j] - m.x[i]; const dy = m.y[j] - m.y[i]; const d2 = dx * dx + dy * dy;
            if (d2 < r2 && d2 > 1e-6) fn(i, j, dx, dy, Math.sqrt(d2));
          }
        }
      }
    }
  }
}

// ---------- dedos ----------
// modo 'puxa': pega as bolinhas perto e arrasta; 'aperta': afunda e empurra para os lados;
// 'mexe': a colher (empurra e arrasta junto, na tigela)
export function dedoDescer(m, id, x, y, modo = 'aperta', raio = 26) {
  const d = { x, y, px: x, py: y, vx: 0, vy: 0, modo, raio, pegas: [], offs: [], forca: 1, solto: false };
  if (modo === 'puxa') pegar(m, d);
  m.dedos.set(id, d);
  return d;
}

function pegar(m, d) {
  // pega com força que diminui com a distância: perto do dedo segura firme, mais longe só um pouco,
  // e assim a massa estica aos poucos (vira um "pescoço") em vez de arrancar um pedacinho
  d.pegas = []; d.offs = []; d.pesos = [];
  const R = d.raio * 1.7; const r2 = R * R;
  for (let i = 0; i < m.n; i++) {
    const dx = m.x[i] - d.x; const dy = m.y[i] - d.y; const q = dx * dx + dy * dy;
    if (q >= r2) continue;
    const w = (1 - Math.sqrt(q) / R) ** 1.4;
    if (w < 0.06) continue;
    d.pegas.push(i); d.offs.push(dx * (1 - 0.35 * w), dy * (1 - 0.35 * w)); d.pesos.push(Math.min(1, w * 1.6));
  }
  if (!d.pegas.length) {
    // pega a mais perto, se estiver encostando
    let melhor = -1; let md = (d.raio * 1.6) ** 2;
    for (let i = 0; i < m.n; i++) { const q = (m.x[i] - d.x) ** 2 + (m.y[i] - d.y) ** 2; if (q < md) { md = q; melhor = i; } }
    if (melhor >= 0) { d.pegas.push(melhor); d.offs.push(0, 0); d.pesos.push(1); }
  }
  return d.pegas.length;
}

export function dedoMover(m, id, x, y) {
  const d = m.dedos.get(id);
  if (!d) return;
  d.x = x; d.y = y;
}

export function trocarModo(m, id, modo) {
  const d = m.dedos.get(id);
  if (!d || d.modo === modo) return 0;
  d.modo = modo;
  return modo === 'puxa' ? pegar(m, d) : 0;
}

// solta o dedo; se a massa gruda, ela vai soltando aos poucos (fios de meleca)
export function dedoSubir(m, id) {
  const d = m.dedos.get(id);
  if (!d) return;
  if (m.fis.gruda > 0.05 && d.pegas.length && d.modo === 'puxa') { d.solto = true; d.forca = m.fis.gruda; }
  else m.dedos.delete(id);
}

export function soltarTudo(m) { m.dedos.clear(); }

// a quantidade de bolinhas embaixo do dedo (para saber se o toque foi no slime)
export function bolinhasPerto(m, x, y, raio) {
  let n = 0; const r2 = raio * raio;
  for (let i = 0; i < m.n; i++) if ((m.x[i] - x) ** 2 + (m.y[i] - y) ** 2 < r2) n++;
  return n;
}
export function maisPerto(m, x, y) {
  let melhor = -1; let md = Infinity;
  for (let i = 0; i < m.n; i++) { const q = (m.x[i] - x) ** 2 + (m.y[i] - y) ** 2; if (q < md) { md = q; melhor = i; } }
  return { i: melhor, d: Math.sqrt(md) };
}

// ---------- um passo ----------
export function passo(m, dt, juntar = 0) {
  const sub = dt > 1 / 70 ? 3 : 2;
  const h = dt / sub;
  for (let s = 0; s < sub; s++) subpasso(m, h, juntar);
}

function subpasso(m, dt, juntar) {
  const f = m.fis; const n = m.n; const h = m.h;
  if (!n) return;
  const { x, y, vx, vy } = m;
  const coesao = f.coesao ?? 0;
  const alcance = coesao > 0 ? 1.9 : 1;
  montarGrade(m, alcance);
  // 1) empurrão entre vizinhos (a massa não se amassa num ponto) e ligações novas quando encostam
  const krep = f.k * 1.4 + 300;
  const chanceJunta = f.junta * dt * 9;
  const katr = coesao * 520 * dt;
  paresPerto(m, h * alcance, (i, j, dx, dy, d) => {
    if (d >= h) {
      // coesão: a massa puxa os vizinhos que estão quase encostando (é o que deixa ela redondinha e junta os pedaços)
      const a = (katr * (1 - (d - h) / (h * (alcance - 1)))) / d;
      vx[i] += dx * a; vy[i] += dy * a; vx[j] -= dx * a; vy[j] -= dy * a;
      return;
    }
    const p = (krep * (h - d)) / d * dt;
    vx[i] -= dx * p; vy[i] -= dy * p; vx[j] += dx * p; vy[j] += dy * p;
    if (d < h * 1.02 && Math.random() < chanceJunta && !ligados(m, i, j)) {
      if (ligar(m, i, j, Math.max(d, h * 0.92)) && (m.solto[i] > 0 || m.solto[j] > 0)) m.eventos.juntas++;
    }
  });
  // 2) as molas
  const k = f.k; const amort = Math.sqrt(k) * 0.55;
  const plast = f.plast * dt; const volta = f.volta * dt;
  const limLen = f.rasgo * h; const tranco = f.tranco ?? 3; const mist = m.mistura * dt;
  for (let q = m.nl - 1; q >= 0; q--) {
    const i = m.la[q]; const j = m.lb[q];
    const dx = x[j] - x[i]; const dy = y[j] - y[i];
    const d = Math.sqrt(dx * dx + dy * dy) || 1e-4;
    let rest = m.lr[q];
    // rasga: esticou demais (mais comprido que o tipo aguenta) ou puxou de um tranco
    if (d > limLen || d > rest * tranco) {
      desligar(m, q);
      m.solto[i] = 1.2; m.solto[j] = 1.2;
      m.eventos.quebras++;
      continue;
    }
    const ux = dx / d; const uy = dy / d;
    const rv = (vx[j] - vx[i]) * ux + (vy[j] - vy[i]) * uy;
    const F = (k * (d - rest) + amort * rv) * dt * 0.5;
    vx[i] += ux * F; vy[i] += uy * F; vx[j] -= ux * F; vy[j] -= uy * F;
    rest += (d - rest) * plast + (h - rest) * volta;
    m.lr[q] = rest < h * 0.6 ? h * 0.6 : rest;
    if (mist > 0) {
      const t = Math.min(0.5, mist);
      const dr = (m.r[j] - m.r[i]) * t; const dg = (m.g[j] - m.g[i]) * t; const db = (m.b[j] - m.b[i]) * t;
      m.r[i] += dr; m.g[i] += dg; m.b[i] += db; m.r[j] -= dr; m.g[j] -= dg; m.b[j] -= db;
    }
  }
  // 3) dedos
  m.preso.fill(0, 0, n);
  for (const [id, d] of m.dedos) {
    d.vx = (d.x - d.px) / dt; d.vy = (d.y - d.py) / dt;
    if (d.modo === 'puxa') {
      if (d.solto) { d.forca -= dt * 1.4; if (d.forca <= 0) { m.dedos.delete(id); continue; } }
      const kg0 = 700 * d.forca; const cg0 = 36 * Math.min(1, d.forca * 2);
      for (let a = 0; a < d.pegas.length; a++) {
        const i = d.pegas[a]; const w = d.pesos[a];
        if (w > 0.35) m.preso[i] = 1;
        const kg = kg0 * w; const cg = cg0 * w;
        const tx = d.x + d.offs[a * 2]; const ty = d.y + d.offs[a * 2 + 1];
        vx[i] += ((tx - x[i]) * kg - (vx[i] - d.vx * 0.3) * cg) * dt;
        vy[i] += ((ty - y[i]) * kg - (vy[i] - d.vy * 0.3) * cg) * dt;
      }
    } else {
      const R = d.raio; const R2 = R * R;
      for (let i = 0; i < n; i++) {
        const dx = x[i] - d.x; const dy = y[i] - d.y; const d2 = dx * dx + dy * dy;
        if (d2 >= R2) continue;
        const dd = Math.sqrt(d2) || 1e-3; const t = 1 - dd / R;
        if (d.modo === 'aperta') {
          const alvo = 1 - f.afunda * t;
          if (m.z[i] > alvo) m.z[i] += (alvo - m.z[i]) * Math.min(1, dt * 14);
          const p = t * 260 * dt * (0.4 + f.afunda);
          vx[i] += (dx / dd) * p; vy[i] += (dy / dd) * p;
          m.calor[i] = Math.min(1, m.calor[i] + dt * 1.6 * t);
        } else {
          // colher: arrasta junto e empurra para fora da cabeça dela
          vx[i] += (d.vx - vx[i]) * Math.min(1, dt * 10 * t);
          vy[i] += (d.vy - vy[i]) * Math.min(1, dt * 10 * t);
          const p = t * 260 * dt;
          vx[i] += (dx / dd) * p; vy[i] += (dy / dd) * p;
        }
      }
    }
    d.px = d.x; d.py = d.y;
  }
  // 4) juntar tudo numa bola (botão)
  if (juntar > 0) {
    let cx = 0; let cy = 0;
    for (let i = 0; i < n; i++) { cx += x[i]; cy += y[i]; }
    cx /= n; cy /= n;
    for (let i = 0; i < n; i++) { vx[i] += (cx - x[i]) * juntar * dt; vy[i] += (cy - y[i]) * juntar * dt; }
  }
  // 5) anda, freia, bate nas bordas, desafunda
  const freio = Math.exp(-f.visc * dt);
  // atrito com a mesa: cada bolinha tem uma "âncora" que a segura e que vem arrastada quando ela vai longe
  const kat = 150 * m.atrito * (f.atrito ?? 1); const folga = h * 0.25; const usaAtrito = kat > 0 && juntar <= 0;
  const L = m.limites;
  const zk = f.zVolta;
  const mola = zk > 3; // geleia: o buraco volta balançando
  for (let i = 0; i < n; i++) {
    if (usaAtrito && !m.preso[i]) {
      let ex = m.ax[i] - x[i]; let ey = m.ay[i] - y[i]; const e = Math.sqrt(ex * ex + ey * ey);
      if (e > folga) { const s2 = folga / e; m.ax[i] = x[i] + ex * s2; m.ay[i] = y[i] + ey * s2; ex *= s2; ey *= s2; }
      vx[i] += ex * kat * dt; vy[i] += ey * kat * dt;
    } else { m.ax[i] = x[i]; m.ay[i] = y[i]; }
    vx[i] *= freio; vy[i] *= freio;
    const sp2 = vx[i] * vx[i] + vy[i] * vy[i];
    if (sp2 > 2.5e6) { const s = 1600 / Math.sqrt(sp2); vx[i] *= s; vy[i] *= s; }
    x[i] += vx[i] * dt; y[i] += vy[i] * dt;
    if (L.tipo === 'circulo') {
      const dx = x[i] - L.cx; const dy = y[i] - L.cy; const d = Math.hypot(dx, dy); const lim = L.r - h * 0.45;
      if (d > lim) {
        x[i] = L.cx + (dx / d) * lim; y[i] = L.cy + (dy / d) * lim;
        const vn = (vx[i] * dx + vy[i] * dy) / d;
        if (vn > 0) { vx[i] -= (dx / d) * vn * 1.3; vy[i] -= (dy / d) * vn * 1.3; }
        if (f.gruda > 0.2) { vx[i] *= 0.9; vy[i] *= 0.9; }
      }
    } else {
      const mg = h * 0.5;
      if (x[i] < L.x0 + mg) { x[i] = L.x0 + mg; if (vx[i] < 0) vx[i] *= -0.3; }
      if (x[i] > L.x1 - mg) { x[i] = L.x1 - mg; if (vx[i] > 0) vx[i] *= -0.3; }
      if (y[i] < L.y0 + mg) { y[i] = L.y0 + mg; if (vy[i] < 0) vy[i] *= -0.3; }
      if (y[i] > L.y1 - mg) { y[i] = L.y1 - mg; if (vy[i] > 0) vy[i] *= -0.3; }
    }
    if (mola) {
      m.zv[i] += ((1 - m.z[i]) * zk * zk * 1.4 - m.zv[i] * zk * 0.5) * dt;
      m.z[i] += m.zv[i] * dt;
      if (m.z[i] > 1.18) { m.z[i] = 1.18; m.zv[i] = 0; }
    } else m.z[i] += (1 - m.z[i]) * Math.min(1, zk * dt);
    if (m.z[i] < 0.25) m.z[i] = 0.25;
    if (m.calor[i] > 0) m.calor[i] = Math.max(0, m.calor[i] - dt * 0.12);
    if (m.solto[i] > 0) m.solto[i] -= dt;
  }
}

// ---------- medidas ----------
// pedaços da massa (ligações vivas): id do pedaço de cada bolinha e o tamanho de cada um
export function pedacos(m) {
  const pai = new Int32Array(m.n);
  for (let i = 0; i < m.n; i++) pai[i] = i;
  const raiz = (i) => { while (pai[i] !== i) { pai[i] = pai[pai[i]]; i = pai[i]; } return i; };
  for (let q = 0; q < m.nl; q++) { const a = raiz(m.la[q]); const b = raiz(m.lb[q]); if (a !== b) pai[a] = b; }
  const id = new Int32Array(m.n); const tam = new Map();
  for (let i = 0; i < m.n; i++) { const r = raiz(i); id[i] = r; tam.set(r, (tam.get(r) ?? 0) + 1); }
  return { id, tam };
}

// quantos pedaços "de verdade" (com pelo menos mín bolinhas)
export function pedacosGrandes(m, min = 8) {
  const { tam } = pedacos(m);
  let k = 0;
  for (const t of tam.values()) if (t >= min) k++;
  return k;
}

// quanto a massa está esticada: a bolinha mais longe do centro, em relação ao raio da bola inicial
export function esticamento(m, raio0) {
  if (!m.n) return 0;
  let cx = 0; let cy = 0;
  for (let i = 0; i < m.n; i++) { cx += m.x[i]; cy += m.y[i]; }
  cx /= m.n; cy /= m.n;
  // usa o 2º mais longe da média de dois extremos opostos: a distância entre os extremos
  let a = 0; let ad = -1;
  for (let i = 0; i < m.n; i++) { const d = (m.x[i] - cx) ** 2 + (m.y[i] - cy) ** 2; if (d > ad) { ad = d; a = i; } }
  let bd = -1;
  for (let i = 0; i < m.n; i++) { const d = (m.x[i] - m.x[a]) ** 2 + (m.y[i] - m.y[a]) ** 2; if (d > bd) bd = d; }
  return Math.sqrt(bd) / (2 * raio0);
}

export function centro(m) {
  let cx = 0; let cy = 0;
  for (let i = 0; i < m.n; i++) { cx += m.x[i]; cy += m.y[i]; }
  return m.n ? [cx / m.n, cy / m.n] : [0, 0];
}
