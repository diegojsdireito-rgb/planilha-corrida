// Desenho dos gráficos do relatório, na tela (SVG) e no PDF.
// Cores na ordem conferida para daltonismo; o cinza fica para "Outros".
export const CORES_G = ['#c93b76', '#257de0', '#f2a600', '#6a4ce2', '#00b894', '#a39a98'];
const CLARAS = [2, 4, 5]; // fatias que pedem texto escuro
const f1 = (v) => v.toFixed(1);

// Marcas do eixo em números redondos, com o zero sempre dentro.
export function escala(valores, partes = 3, menor = 1) {
  const max = Math.max(0, ...valores), min = Math.min(0, ...valores), bruto = (max - min || 1) / partes, p = 10 ** Math.floor(Math.log10(bruto)), passo = Math.max([1, 2, 2.5, 5, 10].find((x) => x * p >= bruto - 1e-9) * p, menor);
  const de = Math.floor(min / passo + 1e-9) * passo, ate = Math.max(Math.ceil(max / passo - 1e-9) * passo, de + passo), marcas = [];
  for (let x = de; x <= ate + passo / 1e3; x += passo) marcas.push(Math.round(x * 100) / 100);
  return { de, ate, marcas };
}

// As maiores partes e o resto somado em "Outros".
export function maiores(partes, n = 5) {
  return partes.length <= n + 1 ? partes : [...partes.slice(0, n), { id: '', nome: `Outros (${partes.length - n})`, v: partes.slice(n).reduce((s, x) => s + x.v, 0), outros: true }];
}
export const corDe = (x, i) => (x.outros ? 5 : Math.min(i, 5));

// Fatias em ângulos, a partir do topo, no sentido do relógio.
export function fatias(partes) {
  const total = partes.reduce((s, x) => s + x.v, 0); let a = 0;
  return partes.map((x, i) => ({ ...x, i })).filter((x) => x.v > 0).map((x) => { const de = a; a += (2 * Math.PI * x.v) / total; return { ...x, de, ate: a, pct: (100 * x.v) / total }; });
}

// series: [{ nome, cor, v: [um valor por mês] }]; meses: [{ rot, on }]. Um botão por mês fica por cima, na tela.
export function graficoMeses({ series, meses, tipo, larg, curto, menor }) {
  const A = 196, E = 44, T = 20, B = 24, W = larg, { de, ate, marcas } = escala(series.flatMap((s) => s.v), 3, menor), y = (v) => T + ((A - T - B) * (ate - v)) / (ate - de), g = (W - E) / meses.length, cx = (i) => E + g * (i + 0.5);
  const rotulos = series.length === 1 && meses.length <= 6;
  let s = meses.map((m, i) => (m.on ? `<rect class="g-on" x="${f1(E + g * i + 1)}" y="2" width="${f1(g - 2)}" height="${A - 4}" rx="8"/>` : '')).join('');
  s += marcas.map((v) => `<line class="${v ? 'g-l' : 'g-0'}" x1="${E}" x2="${W}" y1="${f1(y(v))}" y2="${f1(y(v))}"/><text class="g-t" x="${E - 6}" y="${f1(y(v) + 4)}" text-anchor="end">${curto(v)}</text>`).join('');
  s += meses.map((m, i) => `<text class="g-m${m.on ? ' on' : ''}" x="${f1(cx(i))}" y="${A - 7}" text-anchor="middle">${m.rot}</text>`).join('');
  if (tipo === 'linha') {
    for (const l of series) s += `<polyline points="${l.v.map((v, i) => (v == null ? '' : `${f1(cx(i))},${f1(y(v))}`)).join(' ')}" fill="none" stroke="var(--g${l.cor + 1})" stroke-width="2" stroke-linejoin="round"/>${l.v.map((v, i) => v == null ? '' : `<circle class="g-p" cx="${f1(cx(i))}" cy="${f1(y(v))}" r="4.5" fill="var(--g${l.cor + 1})"/>`).join('')}`;
  } else {
    const n = series.length, vao = g > 40 ? 2 : 1, w = Math.min(24, (g - 6) / n - vao);
    series.forEach((l, k) => l.v.forEach((v, i) => {
      if (Math.abs(v) < 0.005) return;
      const x = cx(i) - (n * (w + vao) - vao) / 2 + k * (w + vao), y0 = y(0), d = v > 0 ? -1 : 1, h = Math.max(2, Math.abs(y(v) - y0)), r = Math.min(4, w / 2, h);
      s += `<path fill="var(--g${l.cor + 1})" d="M${f1(x)} ${f1(y0)}v${f1(d * (h - r))}q0 ${f1(d * r)} ${f1(r)} ${f1(d * r)}h${f1(w - 2 * r)}q${f1(r)} 0 ${f1(r)} ${f1(-d * r)}v${f1(-d * (h - r))}z"/>`;
    }));
  }
  if (rotulos) s += series[0].v.map((v, i) => v == null ? '' : `<text class="g-v" x="${f1(cx(i))}" y="${f1(v < 0 && tipo !== 'linha' ? y(v) + 14 : y(v) - (tipo === 'linha' ? 10 : 5))}" text-anchor="middle">${curto(v)}</text>`).join('');
  return { svg: `<svg viewBox="0 0 ${W} ${A}" aria-hidden="true">${s}</svg>`, esq: (100 * E) / W, cada: (100 * g) / W };
}

export function pizza(partes) {
  const p = (a, r) => `${f1(100 + r * Math.sin(a))} ${f1(100 - r * Math.cos(a))}`, l = fatias(partes);
  return `<svg class="pizza" viewBox="0 0 200 200" aria-hidden="true">${l.map((x) => { const c = corDe(x, x.i); return l.length === 1 ? `<circle cx="100" cy="100" r="96" fill="var(--g${c + 1})"/>` : `<path class="fatia" fill="var(--g${c + 1})" d="M100 100L${p(x.de, 96)}A96 96 0 ${x.ate - x.de > Math.PI ? 1 : 0} 1 ${p(x.ate, 96)}z"/>`; }).join('')}${l.filter((x) => x.pct >= 7).map((x) => { const m = (x.de + x.ate) / 2, r = l.length === 1 ? 0 : 64; return `<text class="${CLARAS.includes(corDe(x, x.i)) ? 'esc' : ''}" x="${f1(100 + r * Math.sin(m))}" y="${f1(105 - r * Math.cos(m))}" text-anchor="middle">${Math.round(x.pct)}%</text>`; }).join('')}</svg>`;
}

// ---------- PDF ----------
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function pdfMeses(doc, { x, y, larg, alt, titulo, series, meses, curto, tinta }) {
  const { de, ate, marcas } = escala(series.flatMap((s) => s.v), 4), E = 16, T = y + 13, B = y + alt - 7, py = (v) => T + ((B - T) * (ate - v)) / (ate - de), g = (larg - E) / meses.length, n = series.length, w = Math.min(9, (g - 3) / n - 0.6);
  doc.setTextColor(...tinta); doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text(titulo, x, y + 3);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
  if (n > 1) { let lx = x; for (const s of series) { doc.setFillColor(...rgb(CORES_G[s.cor])); doc.rect(lx, y + 6, 3, 3, 'F'); doc.text(s.nome, lx + 4.5, y + 8.6); lx += doc.getTextWidth(s.nome) + 11; } }
  for (const v of marcas) { doc.setDrawColor(...(v ? [225, 215, 215] : tinta)); doc.setLineWidth(0.2); doc.line(x + E, py(v), x + larg, py(v)); doc.text(curto(v), x + E - 2, py(v) + 1.2, { align: 'right' }); }
  meses.forEach((m, i) => {
    const cx = x + E + g * (i + 0.5); doc.text(m.rot, cx, y + alt - 2, { align: 'center' });
    series.forEach((s, k) => { const v = s.v[i]; if (Math.abs(v) < 0.005) return; const a = Math.max(0.4, Math.abs(py(v) - py(0))); doc.setFillColor(...rgb(CORES_G[s.cor])); doc.rect(cx - (n * (w + 0.6) - 0.6) / 2 + k * (w + 0.6), v > 0 ? py(0) - a : py(0), w, a, 'F'); if (n === 1) doc.text(curto(v), cx, v > 0 ? py(0) - a - 1.2 : py(0) + a + 3.6, { align: 'center' }); });
  });
}
// valor: como escrever cada número; sem fatia possível (prejuízo ou nada), fica só a lista.
export function pdfPizza(doc, { x, y, larg, titulo, partes, valor, tinta }) {
  const R = 18, cx = x + R, cy = y + 7 + R, l = maiores(partes), pode = l.length && l.every((p) => p.v >= 0) && l.some((p) => p.v > 0), total = l.reduce((s, p) => s + p.v, 0), tx = pode ? x + 2 * R + 6 : x;
  doc.setTextColor(...tinta); doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text(titulo, x, y + 3); doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
  if (!l.length) { doc.text('Nada registrado no mês.', x, y + 11); return; }
  if (pode) for (const f of fatias(l)) {
    const pts = [[cx, cy]], k = Math.max(2, Math.ceil((f.ate - f.de) / 0.05)); for (let i = 0; i <= k; i++) { const a = f.de + ((f.ate - f.de) * i) / k; pts.push([cx + R * Math.sin(a), cy - R * Math.cos(a)]); }
    doc.setFillColor(...rgb(CORES_G[corDe(f, f.i)])); doc.setDrawColor(255, 255, 255); doc.setLineWidth(0.5);
    doc.lines(pts.slice(1).map((q, i) => [q[0] - pts[i][0], q[1] - pts[i][1]]), cx, cy, [1, 1], 'FD', true);
  }
  // Nome em cima e valor embaixo, para o nome caber inteiro.
  l.forEach((p, i) => {
    const ly = y + 9.5 + i * 7.8; if (pode) { doc.setFillColor(...rgb(CORES_G[corDe(p, i)])); doc.rect(tx, ly - 2.5, 3, 3, 'F'); }
    let n = p.nome; while (n.length > 4 && doc.getTextWidth(n) > x + larg - tx - 5) n = `${n.slice(0, -4)}...`;
    doc.setFont('helvetica', 'bold'); doc.text(n, tx + 4.5, ly); doc.setFont('helvetica', 'normal'); doc.text(`${valor(p.v)}${pode ? ` (${Math.round((100 * p.v) / total)}%)` : ''}`, tx + 4.5, ly + 3.6);
  });
}
